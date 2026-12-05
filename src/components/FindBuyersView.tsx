import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { BIHAR_CROPS, BIHAR_DISTRICTS, DEMO_BUYERS } from '../data/biharData';
import { createSafeId, FarmerProfile, ProduceListing } from '../lib/offlineStore';

interface FindBuyersViewProps {
  profile: FarmerProfile;
  listings: ProduceListing[];
  onAddListing: (listing: ProduceListing) => void;
  onMarkSold: (id: string) => void;
  onDeleteListing: (id: string) => void;
}

export const FindBuyersView: React.FC<FindBuyersViewProps> = ({
  profile,
  listings,
  onAddListing,
  onMarkSold,
  onDeleteListing,
}) => {
  const [cropFilter, setCropFilter] = useState<string>('All Crops');
  const [districtFilter, setDistrictFilter] = useState<string>('All Districts');

  // Produce listing form state
  const [cropName, setCropName] = useState<string>(profile.primaryCrop);
  const [quantityQuintals, setQuantityQuintals] = useState<string>('10');
  const [qualityGrade, setQualityGrade] = useState<string>('Grade A (Clean & Dry)');
  const [expectedPrice, setExpectedPrice] = useState<string>('2500');
  const [district, setDistrict] = useState<string>(profile.district);
  const [location, setLocation] = useState<string>(profile.village || profile.district);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSavedMsg, setFormSavedMsg] = useState<string | null>(null);

  const filteredBuyers = useMemo(() => {
    return DEMO_BUYERS.filter((b) => {
      const matchesCrop = cropFilter === 'All Crops' || b.cropsBuying.includes(cropFilter);
      const matchesDistrict = districtFilter === 'All Districts' || b.district === districtFilter;
      return matchesCrop && matchesDistrict;
    });
  }, [cropFilter, districtFilter]);

  const handleSubmitListing = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantityQuintals);
    const price = Number(expectedPrice);

    if (!cropName.trim()) {
      setFormError('Please choose a crop.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0 || qty > 10000) {
      setFormError('Please enter a valid quantity in quintals (greater than 0).');
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 500000) {
      setFormError('Please enter a valid expected price per quintal.');
      return;
    }
    if (!location.trim()) {
      setFormError('Please enter your village or block location.');
      return;
    }

    setFormError(null);
    const newListing: ProduceListing = {
      id: createSafeId('lot'),
      cropName,
      quantityQuintals: qty,
      qualityGrade,
      expectedPricePerQuintal: price,
      district,
      location: location.trim().slice(0, 120),
      status: 'active',
      updatedAtIso: new Date().toISOString(),
    };
    onAddListing(newListing);
    setFormSavedMsg('Produce listing saved locally and queued for cloud sync.');
    setTimeout(() => setFormSavedMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#2E8B57]">
          Direct Selling · Clearly Labeled Demo Buyer Directory
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#123D2A]">
          Find Buyers &amp; List Your Produce
        </h1>
        <p className="mt-1 text-sm text-[#4F6056]">
          Connect with Bihar FPOs, grain mills, and regional aggregators or log your harvest lot.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E4DFD3] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="block text-xs font-semibold text-[#394A40] mb-1">Filter by Crop</span>
          <select
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
          >
            <option value="All Crops">All Crops</option>
            {BIHAR_CROPS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-xs font-semibold text-[#394A40] mb-1">Filter by District</span>
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
          >
            <option value="All Districts">All Bihar Districts</option>
            {BIHAR_DISTRICTS.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Buyer Cards */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#123D2A]">
              Demo Buyer Profiles ({filteredBuyers.length})
            </h2>
            <span className="text-xs text-[#6B7B71]">Prototype sample contacts</span>
          </div>

          {filteredBuyers.length === 0 ? (
            <div className="bg-white border border-[#E4DFD3] rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#123D2A]">
                No demo buyers match this crop and district filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCropFilter('All Crops');
                  setDistrictFilter('All Districts');
                }}
                className="text-sm font-semibold text-[#2E8B57] underline"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBuyers.map((buyer) => {
                const whatsappMessage = encodeURIComponent(
                  `Namaste ${buyer.contactName}, I am a farmer from ${profile.district}, Bihar using KisanMitra AI. I have ${profile.primaryCrop} available for sale.`
                );
                return (
                  <article
                    key={buyer.id}
                    className="bg-white border border-[#E4DFD3] rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#2E8B57] font-medium">
                          {buyer.buyerType} · {buyer.district} · Demo Profile
                        </p>
                        <h3 className="text-lg font-bold text-[#123D2A] mt-0.5">
                          {buyer.organization}
                        </h3>
                        <p className="text-xs text-[#4F6056] mt-0.5">
                          Contact: {buyer.contactName} · Min lot {buyer.minQuantityQuintals} quintals
                        </p>
                      </div>
                      <p className="font-mono text-xs font-semibold text-[#123D2A] tabular-nums">
                        {buyer.indicativeRate}
                      </p>
                    </div>

                    <p className="text-xs text-[#4F6056] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#2E8B57] shrink-0" />
                      <span>{buyer.location}</span>
                    </p>

                    <p className="text-xs text-[#394A40]">
                      <strong>Buying:</strong> {buyer.cropsBuying.join(' · ')}
                    </p>
                    <p className="text-xs text-[#5C6E63]">
                      <strong>Payment:</strong> {buyer.paymentTerms}
                    </p>

                    <div className="pt-3 border-t border-[#EFECE2] flex flex-wrap items-center gap-3">
                      <a
                        href={`tel:${buyer.phone}`}
                        className="inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl bg-[#123D2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F20] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call Buyer</span>
                      </a>
                      <a
                        href={`https://wa.me/${buyer.whatsapp}?text=${whatsappMessage}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl border border-[#2E8B57]/30 bg-[#2E8B57]/10 px-4 py-2 text-xs font-semibold text-[#123D2A] hover:bg-[#2E8B57]/20 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#2E8B57]" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Add Produce Listing & Farmer's Saved Listings */}
        <section className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleSubmitListing}
            className="bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#123D2A]">Add Your Produce Listing</h2>
              <p className="text-xs text-[#5C6E63] mt-0.5">
                Record your harvest lot offline and sync to your account when connected.
              </p>
            </div>

            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">Crop Name</span>
              <select
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
              >
                {BIHAR_CROPS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Quantity (Quintals)
                </span>
                <input
                  type="number"
                  min={0.5}
                  max={10000}
                  step={0.5}
                  value={quantityQuintals}
                  onChange={(e) => setQuantityQuintals(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Expected Price (₹/qtl)
                </span>
                <input
                  type="number"
                  min={100}
                  max={500000}
                  step={10}
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">Quality Grade</span>
              <select
                value={qualityGrade}
                onChange={(e) => setQualityGrade(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
              >
                <option value="Grade A (Clean & Dry)">Grade A (Clean &amp; Dry)</option>
                <option value="FAQ (Fair Average Quality)">FAQ (Fair Average Quality)</option>
                <option value="Organic / Chemical-Free">Organic / Chemical-Free</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">District</span>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                >
                  {BIHAR_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Village / Block
                </span>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={120}
                  placeholder="Village or Block"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                />
              </label>
            </div>

            {formError && <p className="text-xs font-medium text-red-700">{formError}</p>}
            {formSavedMsg && (
              <p className="text-xs font-medium text-[#2E8B57] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {formSavedMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D2A] px-4 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Save Produce Listing</span>
            </button>
          </form>

          {/* Saved Listings */}
          <div className="bg-white border border-[#E4DFD3] rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-[#123D2A]">
              Your Saved Produce Lots ({listings.length})
            </h3>
            {listings.length === 0 ? (
              <p className="text-xs text-[#5C6E63]">
                No produce listings added yet. Use the form above to record your harvest quantity
                and expected price.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE2]">
                {listings.map((item) => (
                  <div key={item.id} className="py-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#123D2A]">{item.cropName}</p>
                        <p className="text-xs text-[#4F6056] font-mono tabular-nums">
                          {item.quantityQuintals} qtl · ₹
                          {item.expectedPricePerQuintal.toLocaleString('en-IN')}/qtl ·{' '}
                          {item.qualityGrade}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#2E8B57] uppercase">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7B71]">
                      {item.location}, {item.district}
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      {item.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onMarkSold(item.id)}
                          className="text-xs font-semibold text-[#123D2A] underline hover:text-[#2E8B57]"
                        >
                          Mark Sold
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteListing(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
