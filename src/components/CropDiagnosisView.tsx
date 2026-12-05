import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Upload,
  WifiOff,
} from 'lucide-react';
import { BIHAR_CROPS, BIHAR_DISTRICTS } from '../data/biharData';

interface DiagnosisResult {
  identification: string;
  confidenceLevel: string;
  severity: string;
  visibleSymptoms: string;
  preventiveMeasures: string[];
  practicalNextSteps: string[];
  cautionNote: string;
  recommendExpertConsultation: boolean;
  expertReason: string;
}

interface CropDiagnosisViewProps {
  defaultCrop: string;
  defaultDistrict: string;
  defaultLanguage: 'en' | 'hi';
  isOnline: boolean;
  aiConfigured: boolean | null;
}

const SAMPLE_LEAF_URL = '/src/assets/images/crop_diagnosis_sample_1796449272125.jpg';

export const CropDiagnosisView: React.FC<CropDiagnosisViewProps> = ({
  defaultCrop,
  defaultDistrict,
  defaultLanguage,
  isOnline,
  aiConfigured,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropType, setCropType] = useState(defaultCrop);
  const [district, setDistrict] = useState(defaultDistrict);
  const [symptoms, setSymptoms] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi'>(defaultLanguage);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [usingSample, setUsingSample] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [analyzedAt, setAnalyzedAt] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP leaf image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please choose an image smaller than 6 MB for faster upload on mobile networks.');
      return;
    }

    setError(null);
    setResult(null);
    setUsingSample(false);
    setMimeType(file.type);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const loadSampleLeaf = async () => {
    setError(null);
    setResult(null);
    try {
      const response = await fetch(SAMPLE_LEAF_URL);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        setPreviewUrl(dataUrl);
        setMimeType(blob.type || 'image/jpeg');
        setImageBase64(dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl);
        setCropType('Paddy / Rice (धान)');
        setSymptoms('Brown oval spots with yellow edges on middle leaves.');
        setUsingSample(true);
      };
      reader.readAsDataURL(blob);
    } catch {
      setError('Unable to load the sample leaf photo. Please upload a photo from your device.');
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageBase64) {
      setError('Please capture or upload a crop leaf image first.');
      return;
    }
    if (!isOnline) {
      setError('You are currently offline. AI image analysis requires an internet connection.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          cropType,
          district,
          symptoms,
          language,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || 'AI image analysis could not be completed.');
        return;
      }

      setResult(data.analysis as DiagnosisResult);
      setAnalyzedAt(data.analyzedAt || new Date().toISOString());
    } catch {
      setError('Network error while contacting the AI diagnosis service. Please try again when connected.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#2E8B57]">AI Vision Crop Health</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#123D2A]">
            Crop Disease &amp; Pest Detection
          </h1>
          <p className="mt-1 text-sm text-[#4F6056]">
            Upload a clear daylight photo of an affected leaf for cautious agronomic assessment.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E4DFD3] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              language === 'en' ? 'bg-[#123D2A] text-white' : 'text-[#4F6056] hover:text-[#123D2A]'
            }`}
          >
            Simple English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('hi')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              language === 'hi' ? 'bg-[#123D2A] text-white' : 'text-[#4F6056] hover:text-[#123D2A]'
            }`}
          >
            हिन्दी (Hindi)
          </button>
        </div>
      </div>

      {(!isOnline || aiConfigured === false) && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <WifiOff className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-950 space-y-1">
            <p className="font-semibold">
              {!isOnline
                ? 'Offline Mode — AI Leaf Diagnosis Requires Internet'
                : 'AI Vision Service Not Connected'}
            </p>
            <p className="text-xs text-amber-900 leading-relaxed">
              {!isOnline
                ? 'You can still select and preview photos or log crop health observations in your offline Crop Records. Connect to the internet to run AI analysis.'
                : 'GEMINI_API_KEY is not configured on the server yet. KisanMitra AI will never fabricate a fake diagnosis without a connected AI model.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-semibold text-[#123D2A]">1. Leaf Photo</span>
              <button
                type="button"
                onClick={loadSampleLeaf}
                className="text-xs font-semibold text-[#2E8B57] underline underline-offset-4 hover:text-[#123D2A]"
              >
                Load Sample Paddy Leaf (Demo)
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleFileChange}
              className="sr-only"
              id="leaf-upload-input"
            />

            {previewUrl ? (
              <div className="space-y-3">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E4DFD3] bg-[#F8F6EF]">
                  <img
                    src={previewUrl}
                    alt="Uploaded crop leaf preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#4F6056]">
                  <span>{usingSample ? 'Demo Sample Photo (Paddy Leaf)' : 'Uploaded Leaf Photo'}</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-semibold text-[#123D2A] underline"
                  >
                    Change Photo
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[180px] rounded-xl border-2 border-dashed border-[#CFC9B8] bg-[#F8F6EF] hover:border-[#2E8B57] transition-colors p-6 flex flex-col items-center justify-center text-center gap-2"
              >
                <div className="w-11 h-11 rounded-xl bg-[#123D2A] text-[#F4C542] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[#123D2A]">
                  Capture or Upload Crop Leaf Photo
                </p>
                <p className="text-xs text-[#5C6E63]">
                  Hold camera 15–20 cm from a single leaf in clear natural daylight (JPG, PNG, WebP)
                </p>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">Crop Type</span>
              <select
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm text-[#17231C]"
              >
                {BIHAR_CROPS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">Bihar District</span>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm text-[#17231C]"
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-semibold text-[#394A40] mb-1">
              Optional Observed Symptoms
            </span>
            <textarea
              rows={3}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              maxLength={400}
              placeholder="Example: Yellowing started 4 days ago after morning fog on lower leaves..."
              className="w-full rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] p-3 text-sm text-[#17231C] placeholder:text-[#738379] focus:outline-none focus:ring-2 focus:ring-[#2E8B57]"
            />
          </label>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !imageBase64 || !isOnline}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D2A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0E2F20] disabled:opacity-50 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing Leaf Image...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Analyze Crop Leaf</span>
              </>
            )}
          </button>
        </form>

        {/* Results Panel */}
        <section className="lg:col-span-7 bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6">
          {!result && !loading && (
            <div className="py-12 text-center max-w-md mx-auto space-y-3">
              <h2 className="text-lg font-bold text-[#123D2A]">Ready for Crop Inspection</h2>
              <p className="text-sm text-[#4F6056] leading-relaxed">
                Upload a photo of a wheat, paddy, maize, potato, or vegetable leaf on the left, or
                click <strong>Load Sample Paddy Leaf</strong> to test live server-side Gemini
                vision analysis.
              </p>
              <p className="text-xs text-[#6B7B71]">
                Images are analyzed securely via the backend API and are not shared publicly.
              </p>
            </div>
          )}

          {loading && (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#2E8B57] animate-spin" />
              <p className="text-sm font-semibold text-[#123D2A]">
                Examining leaf patterns, spots, and color changes...
              </p>
              <p className="text-xs text-[#5C6E63]">
                Checking context for {cropType} in {district}, Bihar
              </p>
            </div>
          )}

          {result && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E4DFD3]">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6056]">
                  <span>Possible Identification</span>
                  {result.confidenceLevel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        Model Confidence: <strong className="text-[#123D2A]">{result.confidenceLevel}</strong>
                      </span>
                    </>
                  )}
                  {result.severity && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        Visual Severity: <strong className="text-[#123D2A]">{result.severity}</strong>
                      </span>
                    </>
                  )}
                </div>
                <h2 className="mt-1.5 text-2xl font-bold text-[#123D2A]">
                  {result.identification}
                </h2>
                {analyzedAt && (
                  <p className="mt-1 text-xs text-[#6B7B71]">
                    Analyzed via server-side Gemini Vision ·{' '}
                    {new Date(analyzedAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#123D2A]">Visible Symptoms Explained</h3>
                <p className="mt-1.5 text-sm text-[#394A40] leading-relaxed">
                  {result.visibleSymptoms}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-bold text-[#123D2A]">Practical Next Steps</h3>
                  <ul className="mt-2 space-y-2 text-sm text-[#394A40]">
                    {result.practicalNextSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#2E8B57] shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#123D2A]">Preventive Measures</h3>
                  <ul className="mt-2 space-y-2 text-sm text-[#394A40] list-disc pl-4">
                    {result.preventiveMeasures.map((measure, i) => (
                      <li key={i}>{measure}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl bg-[#F8F6EF] border border-[#E4DFD3] p-4 space-y-2">
                <p className="text-xs font-bold text-[#123D2A]">Safe Spray &amp; Fertilizer Caution</p>
                <p className="text-xs text-[#42544A] leading-relaxed">{result.cautionNote}</p>
              </div>

              {result.recommendExpertConsultation && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 space-y-1">
                    <p className="font-bold">Recommended: Verify with Local Agricultural Expert</p>
                    <p className="leading-relaxed">{result.expertReason}</p>
                    <p className="font-medium pt-1">
                      Kisan Call Centre (Free Toll-Free Helpline):{' '}
                      <a href="tel:18001801551" className="underline font-mono">
                        1800-180-1551
                      </a>{' '}
                      or visit your nearest {district} Krishi Vigyan Kendra (KVK).
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
