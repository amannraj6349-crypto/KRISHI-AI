import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, MapPin, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import {
  BIHAR_CROPS,
  BIHAR_DISTRICTS,
  MarketPriceRecord,
  SAMPLE_MARKET_PRICES,
} from '../data/biharData';

interface MarketPricesViewProps {
  defaultCrop: string;
  defaultDistrict: string;
  isOnline: boolean;
}

export const MarketPricesView: React.FC<MarketPricesViewProps> = ({
  defaultCrop,
  defaultDistrict,
  isOnline,
}) => {
  const [selectedCrop, setSelectedCrop] = useState<string>(defaultCrop);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All Districts');
  const [records, setRecords] = useState<MarketPriceRecord[]>(SAMPLE_MARKET_PRICES);
  const [selectedRecordId, setSelectedRecordId] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<'demo' | 'live'>('demo');
  const [notice, setNotice] = useState<string>(
    'Live Agmarknet API is not connected. Showing clearly labeled Bihar sample mandi prices.'
  );
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toISOString());
  const [loading, setLoading] = useState(false);

  const fetchMarketData = async (crop: string, district: string) => {
    if (!isOnline) {
      setNotice('Offline mode — showing cached Bihar sample mandi prices. Reconnect to refresh.');
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (crop && crop !== 'All Crops') params.set('crop', crop);
      if (district && district !== 'All Districts') params.set('district', district);
      const res = await fetch(`/api/market-prices?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.records) && data.records.length > 0) {
          setRecords(data.records);
          setSourceMode(data.source === 'live' ? 'live' : 'demo');
          setNotice(data.notice || '');
          setLastRefreshed(data.lastUpdated || new Date().toISOString());
        }
      }
    } catch {
      setNotice('Could not reach market server — showing cached sample mandi prices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketData(selectedCrop, selectedDistrict);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCrop, selectedDistrict]);

  const filteredRecords = useMemo(() => {
    let list = records;
    if (selectedCrop !== 'All Crops') {
      const cropMatches = list.filter((r) => r.crop === selectedCrop);
      if (cropMatches.length > 0) list = cropMatches;
    }
    if (selectedDistrict !== 'All Districts') {
      const distMatches = list.filter((r) => r.district === selectedDistrict);
      if (distMatches.length > 0) list = distMatches;
    }
    return [...list].sort((a, b) => b.modalPrice - a.modalPrice);
  }, [records, selectedCrop, selectedDistrict]);

  const bestMarket = filteredRecords[0] || null;
  const lowestMarket = filteredRecords[filteredRecords.length - 1] || null;
  const spread =
    bestMarket && lowestMarket && filteredRecords.length > 1
      ? bestMarket.modalPrice - lowestMarket.modalPrice
      : 0;

  const activeChartRecord =
    filteredRecords.find((r) => r.id === selectedRecordId) || filteredRecords[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#2E8B57]">
            {sourceMode === 'live' ? 'Live Agmarknet Feed' : 'Clearly Labeled Demo Sample Prices'} ·
            Last checked{' '}
            {new Date(lastRefreshed).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#123D2A]">
            Market Price Intelligence
          </h1>
          <p className="mt-1 text-sm text-[#4F6056]">
            Compare Bihar mandi rates side-by-side before deciding where and when to sell.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchMarketData(selectedCrop, selectedDistrict)}
          disabled={!isOnline || loading}
          className="self-start inline-flex items-center gap-2 min-h-[42px] rounded-xl bg-[#123D2A] px-4 text-xs font-semibold text-white hover:bg-[#0E2F20] disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Market Data</span>
        </button>
      </div>

      {/* Transparent Data Source Notice */}
      <div className="bg-white border border-[#E4DFD3] rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#2E8B57] shrink-0 mt-0.5" />
        <div className="text-xs text-[#394A40] leading-relaxed">
          <strong className="text-[#123D2A]">
            {sourceMode === 'live' ? 'Source: Live Agmarknet (data.gov.in)' : 'Demo Sample Dataset:'}
          </strong>{' '}
          {notice}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E4DFD3] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block">
          <span className="block text-xs font-semibold text-[#394A40] mb-1">Select Crop</span>
          <select
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
          >
            <option value="All Crops">All Bihar Crops</option>
            {BIHAR_CROPS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-xs font-semibold text-[#394A40] mb-1">District Filter</span>
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
          >
            <option value="All Districts">Compare All Districts ({defaultDistrict} + nearby)</option>
            {BIHAR_DISTRICTS.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col justify-end">
          {bestMarket && (
            <div className="min-h-[44px] rounded-xl bg-[#123D2A] text-white px-4 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-[#F4C542]">Highest Modal Price Shown</p>
                <p className="text-xs font-semibold truncate">{bestMarket.mandiName}</p>
              </div>
              <p className="font-mono text-base font-bold tabular-nums shrink-0">
                ₹{bestMarket.modalPrice.toLocaleString('en-IN')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Selling Opportunity Callout */}
      {bestMarket && spread > 0 && (
        <div className="bg-[#F4C542]/20 border border-[#E2B83C] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#123D2A]">
              Potential Selling Opportunity ({bestMarket.isDemo ? 'Based on Sample Rates' : 'Live Rates'})
            </p>
            <p className="mt-1 text-sm text-[#17231C]">
              <strong>{bestMarket.mandiName}</strong> ({bestMarket.district}) is currently{' '}
              <strong className="font-mono tabular-nums">₹{spread.toLocaleString('en-IN')}/qtl</strong>{' '}
              higher than {lowestMarket?.mandiName}. Weigh transport cost per quintal before moving
              your lot.
            </p>
          </div>
        </div>
      )}

      {/* Price Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredRecords.map((rec) => {
          const isSelected = activeChartRecord?.id === rec.id;
          return (
            <button
              key={rec.id}
              type="button"
              onClick={() => setSelectedRecordId(rec.id)}
              className={`text-left bg-white rounded-2xl p-5 border transition-colors space-y-3 ${
                isSelected ? 'border-[#123D2A] ring-1 ring-[#123D2A]' : 'border-[#E4DFD3] hover:border-[#2E8B57]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#2E8B57] font-medium">
                    {rec.district} · {rec.isDemo ? 'Sample' : 'Live'}
                  </p>
                  <h2 className="text-base font-bold text-[#123D2A] mt-0.5">{rec.mandiName}</h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${
                    rec.trendPercent >= 0 ? 'text-[#2E8B57]' : 'text-amber-700'
                  }`}
                >
                  {rec.trendPercent >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  {rec.trendPercent >= 0 ? '+' : ''}
                  {rec.trendPercent}%
                </span>
              </div>

              <div>
                <p className="font-mono text-2xl font-bold text-[#123D2A] tabular-nums">
                  ₹{rec.modalPrice.toLocaleString('en-IN')}
                  <span className="text-xs font-sans font-normal text-[#5C6E63] ml-1.5">
                    {rec.unit}
                  </span>
                </p>
                <p className="text-xs text-[#5C6E63] mt-1 font-mono tabular-nums">
                  Min ₹{rec.minPrice.toLocaleString('en-IN')} · Max ₹
                  {rec.maxPrice.toLocaleString('en-IN')}
                </p>
              </div>

              <div className="pt-3 border-t border-[#EFECE2] space-y-1 text-xs text-[#5C6E63]">
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#2E8B57]" />
                  <span>{rec.address}</span>
                </p>
                <p className="text-[11px] text-[#7A8A80]">
                  {rec.lastUpdated} · {rec.source}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Price Trend Chart */}
      {activeChartRecord && activeChartRecord.history7d.length > 1 && (
        <section className="bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#123D2A]">
                7-Day Price Trend — {activeChartRecord.mandiName}
              </h2>
              <p className="text-xs text-[#5C6E63]">
                {activeChartRecord.crop} · {activeChartRecord.district} ·{' '}
                {activeChartRecord.isDemo ? 'Sample Trend Data' : 'Live Reported Series'}
              </p>
            </div>
            <p className="font-mono text-sm font-semibold text-[#123D2A] tabular-nums">
              Current Modal: ₹{activeChartRecord.modalPrice.toLocaleString('en-IN')} / qtl
            </p>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={activeChartRecord.history7d}
                margin={{ top: 10, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4D8" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#4F6056' }} />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 12, fill: '#4F6056' }}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')} / qtl`, 'Modal Price']}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E4DFD3',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="#123D2A"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#2E8B57', stroke: '#123D2A' }}
                  activeDot={{ r: 6, fill: '#F4C542', stroke: '#123D2A' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
};
