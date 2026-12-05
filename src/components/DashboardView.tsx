import React, { useState } from 'react';
import {
  Camera,
  Check,
  CloudRain,
  Droplets,
  MessageSquare,
  Plus,
  RefreshCw,
  Store,
  Sun,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { BIHAR_CROPS, BIHAR_DISTRICTS, CROP_STAGES, SAMPLE_MARKET_PRICES } from '../data/biharData';
import {
  calculateSmartIrrigation,
  CropRecord,
  FarmerProfile,
  FarmingTask,
} from '../lib/offlineStore';
import { WorkspaceTab } from './LandingPage';

export interface WeatherData {
  source: 'live';
  provider: string;
  district: string;
  temperatureC: number;
  humidity: number;
  windKmh: number;
  rainMm24h: number;
  forecastRain3dMm: number;
  maxTempC: number;
  minTempC: number;
  condition: string;
  updatedAt: string;
}

interface DashboardViewProps {
  profile: FarmerProfile;
  cropRecords: CropRecord[];
  tasks: FarmingTask[];
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  isOnline: boolean;
  onRefreshWeather: () => void;
  onUpdateQuickContext: (patch: Partial<FarmerProfile>) => void;
  onToggleTask: (id: string) => void;
  onAddTask: (title: string) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  cropRecords,
  tasks,
  weather,
  weatherLoading,
  weatherError,
  isOnline,
  onRefreshWeather,
  onUpdateQuickContext,
  onToggleTask,
  onAddTask,
  onNavigate,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const irrigationSummary = calculateSmartIrrigation({
    crop: profile.primaryCrop,
    stage: profile.primaryStage,
    soilType: profile.soilType,
    fieldSizeAcres: profile.farmSizeAcres,
    lastIrrigationDate: new Date(Date.now() - 11 * 86400000).toISOString().slice(0, 10),
    recentRainfallMm: weather?.rainMm24h ?? 0,
    forecastRain3dMm: weather?.forecastRain3dMm ?? 0,
  });

  const marketMatch =
    SAMPLE_MARKET_PRICES.find(
      (m) => m.crop === profile.primaryCrop && m.district === profile.district
    ) ||
    SAMPLE_MARKET_PRICES.find((m) => m.crop === profile.primaryCrop) ||
    SAMPLE_MARKET_PRICES[0];

  const activeRecords = cropRecords.filter((r) => r.status === 'active');
  const completedCount = tasks.filter((t) => t.done).length;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed);
    setNewTaskTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Welcome & Farm Context Selector */}
      <section className="bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#2E8B57]">
              Namaste · {profile.district}, Bihar{profile.village ? ` · ${profile.village}` : ''}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#123D2A]">
              Welcome back, {profile.name.replace(' (Demo Profile)', '')}
            </h1>
            <p className="mt-1 text-sm text-[#4F6056]">
              {profile.farmSizeAcres} acres · {profile.soilType}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full lg:w-auto">
            <label className="block">
              <span className="block text-xs font-medium text-[#4F6056] mb-1">District</span>
              <select
                value={profile.district}
                onChange={(e) => onUpdateQuickContext({ district: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-medium text-[#17231C] focus:outline-none focus:ring-2 focus:ring-[#2E8B57]"
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} ({d.hindiName})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#4F6056] mb-1">Active Crop</span>
              <select
                value={profile.primaryCrop}
                onChange={(e) => onUpdateQuickContext({ primaryCrop: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-medium text-[#17231C] focus:outline-none focus:ring-2 focus:ring-[#2E8B57]"
              >
                {BIHAR_CROPS.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#4F6056] mb-1">Growth Stage</span>
              <select
                value={profile.primaryStage}
                onChange={(e) => onUpdateQuickContext({ primaryStage: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-medium text-[#17231C] focus:outline-none focus:ring-2 focus:ring-[#2E8B57]"
              >
                {CROP_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="mt-6 pt-5 border-t border-[#E4DFD3]">
          <p className="text-xs font-medium text-[#4F6056] mb-3">Quick Actions</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('diagnosis')}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-[#123D2A] px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors whitespace-nowrap"
            >
              <Camera className="w-4 h-4 shrink-0 text-[#F4C542]" />
              <span>Diagnose Crop</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#123D2A]/20 bg-[#F8F6EF] px-3.5 py-2.5 text-sm font-semibold text-[#123D2A] hover:bg-[#EFECE1] transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4 shrink-0 text-[#2E8B57]" />
              <span>Ask AI</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#123D2A]/20 bg-[#F8F6EF] px-3.5 py-2.5 text-sm font-semibold text-[#123D2A] hover:bg-[#EFECE1] transition-colors whitespace-nowrap"
            >
              <TrendingUp className="w-4 h-4 shrink-0 text-[#2E8B57]" />
              <span>Check Market Prices</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('irrigation')}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#123D2A]/20 bg-[#F8F6EF] px-3.5 py-2.5 text-sm font-semibold text-[#123D2A] hover:bg-[#EFECE1] transition-colors whitespace-nowrap"
            >
              <Droplets className="w-4 h-4 shrink-0 text-[#2E8B57]" />
              <span>Plan Irrigation</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('buyers')}
              className="col-span-2 sm:col-span-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#123D2A]/20 bg-[#F8F6EF] px-3.5 py-2.5 text-sm font-semibold text-[#123D2A] hover:bg-[#EFECE1] transition-colors whitespace-nowrap"
            >
              <Store className="w-4 h-4 shrink-0 text-[#2E8B57]" />
              <span>Find Buyers</span>
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid: Weather, Irrigation, Market Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weather Card */}
        <article className="bg-white border border-[#E4DFD3] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#4F6056]">
                District Weather · {profile.district}
              </p>
              <h2 className="mt-1 text-lg font-bold text-[#123D2A]">Field Conditions</h2>
            </div>
            <button
              type="button"
              onClick={onRefreshWeather}
              disabled={!isOnline || weatherLoading}
              aria-label="Refresh live weather"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E4DFD3] text-[#123D2A] hover:bg-[#F8F6EF] disabled:opacity-40 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {weather ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-baseline justify-between">
                <div className="flex items-center gap-3">
                  {weather.rainMm24h > 0 ? (
                    <CloudRain className="w-8 h-8 text-[#2E8B57]" />
                  ) : (
                    <Sun className="w-8 h-8 text-[#D49B1A]" />
                  )}
                  <span className="font-mono text-3xl font-bold text-[#123D2A] tabular-nums">
                    {weather.temperatureC}°C
                  </span>
                </div>
                <span className="text-sm font-medium text-[#394A40]">{weather.condition}</span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E4DFD3] text-xs">
                <div>
                  <p className="text-[#5C6E63]">Humidity</p>
                  <p className="font-mono font-semibold text-[#17231C] mt-0.5 tabular-nums">
                    {weather.humidity}%
                  </p>
                </div>
                <div>
                  <p className="text-[#5C6E63]">Wind</p>
                  <p className="font-mono font-semibold text-[#17231C] mt-0.5 tabular-nums inline-flex items-center gap-1">
                    <Wind className="w-3 h-3" /> {weather.windKmh} km/h
                  </p>
                </div>
                <div>
                  <p className="text-[#5C6E63]">3-Day Rain</p>
                  <p className="font-mono font-semibold text-[#17231C] mt-0.5 tabular-nums">
                    {weather.forecastRain3dMm} mm
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#2E8B57]">
                Live · {weather.provider} · Updated{' '}
                {new Date(weather.updatedAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          ) : (
            <div className="mt-4 py-4 space-y-2">
              <p className="text-sm font-medium text-[#17231C]">
                {weatherLoading
                  ? 'Fetching live Bihar weather...'
                  : !isOnline
                  ? 'Offline — live weather requires internet.'
                  : weatherError || 'Live weather temporarily unavailable.'}
              </p>
              <p className="text-xs text-[#5C6E63]">
                You can still enter local rainfall manually inside Smart Irrigation while offline.
              </p>
            </div>
          )}
        </article>

        {/* Irrigation Summary Card */}
        <article className="bg-white border border-[#E4DFD3] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#4F6056]">
              Irrigation Recommendation · {profile.primaryCrop.split('(')[0].trim()}
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#123D2A]">{irrigationSummary.action}</h2>
            <p className="mt-2 text-sm text-[#42544A] leading-relaxed">
              {irrigationSummary.explanation}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#E4DFD3] flex items-center justify-between gap-2 text-xs">
            <span className="text-[#5C6E63]">
              Timing: <strong className="text-[#17231C]">{irrigationSummary.suggestedTiming.split('(')[0].trim()}</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('irrigation')}
              className="font-semibold text-[#123D2A] underline underline-offset-4 hover:text-[#2E8B57] whitespace-nowrap"
            >
              Adjust Inputs
            </button>
          </div>
        </article>

        {/* Market Price Snapshot */}
        <article className="bg-white border border-[#E4DFD3] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#4F6056]">
              Market Snapshot · {marketMatch.isDemo ? 'Sample Demo Data' : 'Live Agmarknet'}
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#123D2A]">{marketMatch.mandiName}</h2>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-bold text-[#123D2A] tabular-nums">
                ₹{marketMatch.modalPrice.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-[#4F6056]">{marketMatch.unit}</span>
            </div>
            <p className="mt-1 text-xs text-[#4F6056] tabular-nums">
              Range: ₹{marketMatch.minPrice.toLocaleString('en-IN')} – ₹
              {marketMatch.maxPrice.toLocaleString('en-IN')} · 7d trend:{' '}
              <span className={marketMatch.trendPercent >= 0 ? 'text-[#2E8B57] font-semibold' : 'text-amber-700 font-semibold'}>
                {marketMatch.trendPercent >= 0 ? '+' : ''}
                {marketMatch.trendPercent}%
              </span>
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E4DFD3] flex items-center justify-between gap-2 text-xs">
            <span className="text-[#5C6E63] truncate">{marketMatch.lastUpdated}</span>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="font-semibold text-[#123D2A] underline underline-offset-4 hover:text-[#2E8B57] whitespace-nowrap"
            >
              Compare Mandis
            </button>
          </div>
        </article>
      </div>

      {/* Bottom Split: Today's Farming Tasks + Crop Health Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Tasks */}
        <section className="lg:col-span-7 bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#123D2A]">Farming Tasks for Today</h2>
              <p className="text-xs text-[#5C6E63] mt-0.5 tabular-nums">
                {completedCount} of {tasks.length} completed · Stored offline on device
              </p>
            </div>
          </div>

          <form onSubmit={handleTaskSubmit} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a field task (e.g., Check wheat bund drainage)..."
              maxLength={120}
              className="flex-1 min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3.5 text-sm text-[#17231C] placeholder:text-[#738379] focus:outline-none focus:ring-2 focus:ring-[#2E8B57]"
            />
            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#123D2A] px-4 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>

          <ul className="mt-4 divide-y divide-[#EFECE2]">
            {tasks.map((task) => (
              <li key={task.id} className="py-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="flex items-center gap-3 text-left flex-1 min-h-[40px]"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      task.done
                        ? 'bg-[#2E8B57] border-[#2E8B57] text-white'
                        : 'border-[#B9B2A2] bg-white'
                    }`}
                  >
                    {task.done && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span
                    className={`text-sm ${
                      task.done ? 'line-through text-[#7A8A80]' : 'text-[#17231C] font-medium'
                    }`}
                  >
                    {task.title}
                  </span>
                </button>
                <span className="text-xs text-[#5C6E63] shrink-0 hidden sm:inline">
                  {task.crop.split('(')[0].trim()}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Crop Health Summary */}
        <section className="lg:col-span-5 bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#123D2A]">Crop Health Summary</h2>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-xs font-semibold text-[#2E8B57] hover:underline"
              >
                Manage Records
              </button>
            </div>
            <p className="text-xs text-[#5C6E63] mt-0.5 tabular-nums">
              {activeRecords.length} active crop record(s) tracked
            </p>

            {activeRecords.length === 0 ? (
              <div className="mt-6 py-6 text-center space-y-2">
                <p className="text-sm text-[#4F6056]">No active crop records yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="text-sm font-semibold text-[#123D2A] underline"
                >
                  Log Your First Crop
                </button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#EFECE2]">
                {activeRecords.slice(0, 3).map((rec) => (
                  <div key={rec.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#123D2A]">
                        {rec.cropName}
                        {rec.variety ? ` · ${rec.variety}` : ''}
                      </p>
                      <span className="text-xs text-[#2E8B57] font-medium whitespace-nowrap">
                        {rec.stage.split('/')[0].trim()}
                      </span>
                    </div>
                    <p className="text-xs text-[#4F6056] leading-relaxed">
                      {rec.healthObservation || 'No health observations recorded yet.'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[#E4DFD3]">
            <button
              type="button"
              onClick={() => onNavigate('diagnosis')}
              className="w-full min-h-[44px] rounded-xl bg-[#F4C542] px-4 py-2.5 text-sm font-semibold text-[#123D2A] hover:bg-[#e8b832] transition-colors"
            >
              Inspect a Leaf Photo with AI Vision
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
