import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { BIHAR_DISTRICTS, SAMPLE_MARKET_PRICES } from './src/data/biharData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(err: unknown): { status: number; code: string; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      code: 'API_KEY_ERROR',
      message: 'The server Gemini API key was rejected. Please verify the key in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      message: 'AI service quota is temporarily reached. Please retry shortly or check your API plan.',
    };
  }
  return {
    status: 502,
    code: 'UPSTREAM_AI_ERROR',
    message: 'Unable to complete the AI request right now. Please check connectivity and try again.',
  };
}

function weatherCodeToText(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Morning Mist / Fog';
  if (code <= 57) return 'Light Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm Risk';
  return 'Mild Conditions';
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));

  // Health & capability status
  app.get('/api/health', (_req, res) => {
    const aiConfigured = getGeminiClient() !== null;
    const agmarknetConfigured = Boolean(process.env.DATA_GOV_IN_API_KEY?.trim());
    res.json({
      ok: true,
      aiConfigured,
      weatherProvider: 'Open-Meteo (Live)',
      agmarknetConfigured,
      serverTime: new Date().toISOString(),
    });
  });

  // Live Bihar district weather proxy via Open-Meteo (allowlisted districts only — prevents SSRF)
  app.get('/api/weather', async (req, res) => {
    const districtParam = typeof req.query.district === 'string' ? req.query.district.trim() : 'Patna';
    const districtInfo =
      BIHAR_DISTRICTS.find((d) => d.name.toLowerCase() === districtParam.toLowerCase()) ||
      BIHAR_DISTRICTS[0];

    try {
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.searchParams.set('latitude', String(districtInfo.lat));
      url.searchParams.set('longitude', String(districtInfo.lon));
      url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,wind_speed_10m,rain,weather_code');
      url.searchParams.set('daily', 'precipitation_sum,temperature_2m_max,temperature_2m_min');
      url.searchParams.set('forecast_days', '3');
      url.searchParams.set('timezone', 'Asia/Kolkata');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const upstream = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timeout);

      if (!upstream.ok) {
        return res.status(503).json({
          error: 'WEATHER_UNAVAILABLE',
          message: 'Live weather provider is temporarily unavailable.',
        });
      }

      const data = await upstream.json();
      const precipArray: number[] = Array.isArray(data?.daily?.precipitation_sum)
        ? data.daily.precipitation_sum
        : [0, 0, 0];
      const forecastRain3dMm = Number(
        precipArray.reduce((sum: number, val: number) => sum + (Number(val) || 0), 0).toFixed(1)
      );

      return res.json({
        source: 'live',
        provider: 'Open-Meteo Live Forecast',
        district: districtInfo.name,
        temperatureC: Math.round(Number(data?.current?.temperature_2m ?? 28)),
        humidity: Math.round(Number(data?.current?.relative_humidity_2m ?? 60)),
        windKmh: Math.round(Number(data?.current?.wind_speed_10m ?? 8)),
        rainMm24h: Number(Number(data?.current?.rain ?? 0).toFixed(1)),
        forecastRain3dMm,
        maxTempC: Math.round(Number(data?.daily?.temperature_2m_max?.[0] ?? 32)),
        minTempC: Math.round(Number(data?.daily?.temperature_2m_min?.[0] ?? 18)),
        condition: weatherCodeToText(Number(data?.current?.weather_code ?? 0)),
        updatedAt: new Date().toISOString(),
      });
    } catch {
      return res.status(503).json({
        error: 'WEATHER_OFFLINE',
        message: 'Could not reach live weather service. Check internet connectivity.',
      });
    }
  });

  // Market prices endpoint — live Agmarknet when DATA_GOV_IN_API_KEY is configured, else clearly labeled sample data
  app.get('/api/market-prices', async (req, res) => {
    const cropFilter = typeof req.query.crop === 'string' ? req.query.crop.trim() : '';
    const districtFilter = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const apiKey = process.env.DATA_GOV_IN_API_KEY?.trim();

    if (apiKey) {
      try {
        const cleanCrop = cropFilter.split('(')[0].split('/')[0].trim();
        const url = new URL('https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070');
        url.searchParams.set('api-key', apiKey);
        url.searchParams.set('format', 'json');
        url.searchParams.set('limit', '20');
        url.searchParams.set('filters[state.keyword]', 'Bihar');
        if (cleanCrop) {
          url.searchParams.set('filters[commodity]', cleanCrop);
        }
        if (districtFilter && districtFilter !== 'All Districts') {
          url.searchParams.set('filters[district]', districtFilter);
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 7000);
        const upstream = await fetch(url.toString(), { signal: controller.signal });
        clearTimeout(timeout);

        if (upstream.ok) {
          const payload = await upstream.json();
          if (Array.isArray(payload.records) && payload.records.length > 0) {
            const mapped = payload.records.map((rec: Record<string, string>, idx: number) => {
              const modal = Number(rec.modal_price) || 0;
              return {
                id: `live-${idx}-${rec.market || 'mandi'}`,
                crop: rec.commodity || cleanCrop || 'Crop',
                district: rec.district || 'Bihar',
                mandiName: rec.market || 'Bihar Mandi',
                address: `${rec.market || 'Market Yard'}, ${rec.district || 'Bihar'}`,
                minPrice: Number(rec.min_price) || modal,
                modalPrice: modal,
                maxPrice: Number(rec.max_price) || modal,
                unit: '₹ / Quintal',
                trendPercent: 0,
                history7d: [{ day: rec.arrival_date || 'Latest', price: modal }],
                lastUpdated: rec.arrival_date || new Date().toLocaleDateString('en-IN'),
                source: 'Live Agmarknet (data.gov.in)',
                isDemo: false,
              };
            });
            return res.json({
              source: 'live',
              notice: 'Live mandi data fetched from Agmarknet (data.gov.in).',
              lastUpdated: new Date().toISOString(),
              records: mapped,
            });
          }
        }
      } catch {
        // Fall through cleanly to clearly labeled sample prices below
      }
    }

    let records = SAMPLE_MARKET_PRICES;
    if (cropFilter && cropFilter !== 'All Crops') {
      records = records.filter((r) => r.crop === cropFilter);
    }
    if (districtFilter && districtFilter !== 'All Districts') {
      const exactDistrict = records.filter((r) => r.district === districtFilter);
      if (exactDistrict.length > 0) {
        records = exactDistrict;
      }
    }

    return res.json({
      source: 'demo',
      notice:
        'Live Agmarknet API is not connected. Showing clearly labeled Bihar sample mandi prices for comparison and demonstration.',
      lastUpdated: new Date().toISOString(),
      records,
    });
  });

  // Server-side AI Crop Disease Detection (Multimodal Gemini)
  app.post('/api/ai/diagnose', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message:
          'AI vision service is not connected on the server. Configure GEMINI_API_KEY in server environment variables to analyze crop leaf images.',
      });
    }

    const { imageBase64, mimeType, cropType, district, symptoms, language } = req.body ?? {};

    if (typeof imageBase64 !== 'string' || imageBase64.length < 100 || imageBase64.length > 10_000_000) {
      return res.status(400).json({
        error: 'INVALID_IMAGE',
        message: 'Please upload a valid leaf image under 7 MB.',
      });
    }
    if (typeof mimeType !== 'string' || !ALLOWED_IMAGE_MIME.has(mimeType)) {
      return res.status(400).json({
        error: 'INVALID_MIME',
        message: 'Only JPEG, PNG, or WebP images are supported.',
      });
    }

    const safeCrop = typeof cropType === 'string' ? cropType.slice(0, 80) : 'Crop';
    const safeDistrict = typeof district === 'string' ? district.slice(0, 80) : 'Patna, Bihar';
    const safeSymptoms = typeof symptoms === 'string' ? symptoms.slice(0, 400) : '';
    const langInstruction =
      language === 'hi'
        ? 'Respond in simple conversational Hindi (Devanagari script) using everyday farming terms familiar to Bihar farmers.'
        : 'Respond in simple, clear English suitable for Bihar farmers.';

    const promptText = [
      `Analyze this crop leaf photo for a farmer in ${safeDistrict}, Bihar, India.`,
      `Declared crop: ${safeCrop}.`,
      safeSymptoms ? `Farmer observed symptoms: ${safeSymptoms}.` : '',
      langInstruction,
      'Be honest and cautious: if the image is blurry, not a plant leaf, or symptoms are ambiguous, clearly state uncertainty and set recommendExpertConsultation to true.',
      'Provide cautious, safe agronomic guidance. Do not prescribe exact restricted chemical dosages; advise following label directions or consulting the nearest Krishi Vigyan Kendra (KVK) / Block Agriculture Officer.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction:
            'You are KisanMitra AI, an experienced, cautious Bihar agricultural extension agronomist. Analyze leaf photos accurately, never invent certainty when unclear, and always prioritize safe, affordable practices for smallholders in Bihar.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              identification: {
                type: Type.STRING,
                description: 'Most likely disease, pest, nutrient deficiency, healthy status, or Uncertain.',
              },
              confidenceLevel: {
                type: Type.STRING,
                description: 'Model confidence category: High, Moderate, Low, or Not Determinable.',
              },
              severity: {
                type: Type.STRING,
                description: 'Observed visual severity: Healthy, Mild, Moderate, Severe, or Unclear.',
              },
              visibleSymptoms: {
                type: Type.STRING,
                description: 'Plain-language explanation of what is visibly seen on the leaf.',
              },
              preventiveMeasures: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 4 practical preventive actions for the field.',
              },
              practicalNextSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 4 immediate, affordable next steps the farmer can take safely.',
              },
              cautionNote: {
                type: Type.STRING,
                description: 'Cautious note about pesticide/fertilizer safety and verifying before spraying.',
              },
              recommendExpertConsultation: {
                type: Type.BOOLEAN,
                description: 'True if uncertain, severe, or requires local KVK agronomist confirmation.',
              },
              expertReason: {
                type: Type.STRING,
                description: 'Short explanation of when/why to consult local KVK or Krishi Salahkar.',
              },
            },
            required: [
              'identification',
              'confidenceLevel',
              'severity',
              'visibleSymptoms',
              'preventiveMeasures',
              'practicalNextSteps',
              'cautionNote',
              'recommendExpertConsultation',
              'expertReason',
            ],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message: 'AI model returned an empty analysis. Please try with a clearer daylight photo.',
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json({
        analysis: parsed,
        model: MODEL_NAME,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.code, message: mapped.message });
    }
  });

  // Server-side AI Farming Assistant Chat
  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message:
          'AI Farming Assistant is not connected on the server. Configure GEMINI_API_KEY in server environment variables to enable live AI guidance.',
      });
    }

    const { message, history, crop, district, soilType, language } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length === 0 || message.length > 1500) {
      return res.status(400).json({
        error: 'INVALID_MESSAGE',
        message: 'Please enter a farming question (up to 1500 characters).',
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(
            (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
              Boolean(m) &&
              typeof m === 'object' &&
              ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
              typeof (m as { text?: unknown }).text === 'string'
          )
      : [];

    const safeDistrict = typeof district === 'string' ? district.slice(0, 80) : 'Patna';
    const safeCrop = typeof crop === 'string' ? crop.slice(0, 80) : 'Wheat';
    const safeSoil = typeof soilType === 'string' ? soilType.slice(0, 80) : 'Gangetic Alluvial';
    const langStyle =
      language === 'hi'
        ? 'Reply in simple, warm, conversational Hindi (Devanagari script). Keep sentences short and clear for voice reading.'
        : 'Reply in simple, warm English (if the user writes in Hindi, match their language naturally). Keep sentences short and actionable.';

    const systemInstruction = [
      'You are KisanMitra AI, a practical digital farming advisor for smallholder farmers in Bihar, India.',
      `Farmer context: District = ${safeDistrict}, Bihar; Primary Crop = ${safeCrop}; Soil = ${safeSoil}.`,
      langStyle,
      'Formatting rules: Give concise, actionable advice (under 180 words) using short bullet points or numbered steps.',
      'Agricultural safety rules: Never make unsupported yield claims. Be cautious with chemical pesticides and fertilizers—recommend soil testing, safe low-cost cultural/IPM practices first, and consulting the local Krishi Vigyan Kendra (KVK) or Kisan Call Centre (1800-180-1551) before applying strong agrochemicals.',
    ].join(' ');

    const transcript = safeHistory
      .map((item) => `${item.role === 'user' ? 'Farmer' : 'KisanMitra AI'}: ${item.text.slice(0, 600)}`)
      .join('\n');

    const fullPrompt = transcript
      ? `Previous conversation:\n${transcript}\n\nFarmer's new question: ${message.trim()}`
      : `Farmer's question: ${message.trim()}`;

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: fullPrompt,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message: 'No response received from AI assistant. Please try asking again.',
        });
      }

      return res.json({
        reply,
        model: MODEL_NAME,
        answeredAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.code, message: mapped.message });
    }
  });

  // Vite middleware in development, static dist serving in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KisanMitra AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
