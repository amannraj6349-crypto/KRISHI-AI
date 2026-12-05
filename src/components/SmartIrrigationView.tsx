import React, { useState } from 'react';
import { CloudRain, Droplets, Info, RefreshCw } from 'lucide-react';
import { BIHAR_CROPS, CROP_STAGES, SOIL_TYPES } from '../data/biharData';
import { calculateSmartIrrigation, FarmerProfile } from '../lib/offlineStore';
import { WeatherData } from './DashboardView';

interface SmartIrrigationViewProps {
  profile: FarmerProfile;
  weather: WeatherData | null;
  weatherLoading: boolean;
  isOnline: boolean;
  onRefreshWeather: () => void;
}

export const SmartIrrigationView: React.FC<SmartIrrigationViewProps> = ({
  profile,
  weather,
  weatherLoading,
  isOnline,
  onRefreshWeather,
}) => {
  const [crop, setCrop] = useState(profile.primaryCrop);
  const [stage, setStage] = useState(profile.primaryStage);
  const [soilType, setSoilType] = useState(profile.soilType);
  const [fieldSizeAcres, setFieldSizeAcres] = useState(profile.farmSizeAcres);
  const [lastIrrigationDate, setLastIrrigationDate] = useState(
    new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10)
  );
  const [recentRainfallMm, setRecentRainfallMm] = useState<number>(weather?.rainMm24h ?? 0);
  const [manualForecastMm, setManualForecastMm] = useState<number>(0);

  const usingLiveForecast = Boolean(weather);
  const effectiveForecastMm = usingLiveForecast ? weather!.forecastRain3dMm : manualForecastMm;

  const advice = calculateSmartIrrigation({
    crop,
    stage,
    soilType,
    fieldSizeAcres,
    lastIrrigationDate,
    recentRainfallMm,
    forecastRain3dMm: effectiveForecastMm,
  });

  const urgencyStyles =
    advice.urgency === 'high'
      ? 'bg-amber-50 border-amber-300 text-amber-950'
      : advice.urgency === 'moderate'
      ? 'bg-[#F8F6EF] border-[#D8D2C3] text-[#123D2A]'
      : 'bg-emerald-50 border-emerald-200 text-emerald-950';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#2E8B57]">
            Works Offline · Live Weather Enhanced When Connected
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#123D2A]">
            Smart Irrigation Planner
          </h1>
          <p className="mt-1 text-sm text-[#4F6056]">
            Calculate whether to run your tubewell today based on crop stage, soil, and rainfall.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshWeather}
          disabled={!isOnline || weatherLoading}
          className="self-start inline-flex items-center gap-2 min-h-[42px] rounded-xl border border-[#D8D2C3] bg-white px-4 text-xs font-semibold text-[#123D2A] hover:bg-[#F8F6EF] disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} />
          <span>{weather ? `Live Forecast: ${weather.district}` : 'Fetch Live Forecast'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <section className="lg:col-span-5 bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#123D2A]">Field Parameters</h2>

          <label className="block">
            <span className="block text-xs font-semibold text-[#394A40] mb-1">Crop</span>
            <select
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
            >
              {BIHAR_CROPS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-[#394A40] mb-1">Crop Growth Stage</span>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
            >
              {CROP_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-[#394A40] mb-1">Soil Type</span>
            <select
              value={soilType}
              onChange={(e) => setSoilType(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
            >
              {SOIL_TYPES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">
                Field Size (Acres)
              </span>
              <input
                type="number"
                min={0.1}
                max={200}
                step={0.25}
                value={fieldSizeAcres}
                onChange={(e) => setFieldSizeAcres(Math.max(0.1, Number(e.target.value) || 0.5))}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">
                Last Irrigation Date
              </span>
              <input
                type="date"
                value={lastIrrigationDate}
                onChange={(e) => setLastIrrigationDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">
                Recent Rainfall (mm, last 3d)
              </span>
              <input
                type="number"
                min={0}
                max={300}
                value={recentRainfallMm}
                onChange={(e) => setRecentRainfallMm(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
              />
            </label>

            <div className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">
                3-Day Rain Forecast (mm)
              </span>
              {usingLiveForecast ? (
                <div className="min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50 px-3 flex items-center justify-between text-sm">
                  <span className="font-mono font-semibold text-emerald-950 tabular-nums">
                    {weather!.forecastRain3dMm} mm
                  </span>
                  <span className="text-[11px] font-medium text-emerald-800">Live Weather</span>
                </div>
              ) : (
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={manualForecastMm}
                  onChange={(e) => setManualForecastMm(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="Manual estimate"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
                />
              )}
            </div>
          </div>

          <p className="text-xs text-[#5C6E63] flex items-start gap-2 pt-1">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2E8B57]" />
            <span>
              {usingLiveForecast
                ? `Using live Open-Meteo 3-day rainfall forecast for ${weather!.district}, Bihar.`
                : 'Live weather is not connected right now — using your manual rainfall inputs (offline-safe calculation).'}
            </span>
          </p>
        </section>

        {/* Recommendation Output */}
        <section className="lg:col-span-7 space-y-5">
          <div className={`border rounded-2xl p-6 space-y-4 ${urgencyStyles}`}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium opacity-80">Irrigation Recommendation</p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-bold">{advice.action}</h2>
              </div>
              <Droplets className="w-9 h-9 opacity-80 shrink-0" />
            </div>

            <p className="text-sm leading-relaxed">{advice.explanation}</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-current/15">
              <div>
                <p className="text-xs opacity-75">Suggested Timing</p>
                <p className="mt-1 text-sm font-semibold">{advice.suggestedTiming}</p>
              </div>
              <div>
                <p className="text-xs opacity-75">Target Water Depth</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                  {advice.estimatedWaterDepthMm} mm
                </p>
              </div>
              <div>
                <p className="text-xs opacity-75">Est. 5HP Pump Time</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                  {advice.estimatedPumpHours} hrs
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E4DFD3] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <CloudRain className="w-5 h-5 text-[#2E8B57]" />
              <h3 className="text-base font-bold text-[#123D2A]">Practical Water-Saving Tips</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-[#394A40] list-disc pl-5 leading-relaxed">
              {advice.waterSavingTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
            <p className="pt-3 border-t border-[#EFECE2] text-xs text-[#6B7B71]">
              Note: Pump duration assumes a standard ~5 HP Bihar borewell (~35,000 L/hr). Always
              verify soil dampness 3 inches below surface before irrigating.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
