import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { BIHAR_CROPS, BIHAR_DISTRICTS, CROP_STAGES, SOIL_TYPES } from '../data/biharData';
import {
  createSafeId,
  CropRecord,
  FarmerProfile,
  FarmNote,
  SyncQueueItem,
} from '../lib/offlineStore';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileAndCropsViewProps {
  profile: FarmerProfile;
  cropRecords: CropRecord[];
  farmNotes: FarmNote[];
  syncQueue: SyncQueueItem[];
  lastSyncedAt: string | null;
  isOnline: boolean;
  user: User | null;
  syncing: boolean;
  syncMessage: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onSaveProfile: (profile: FarmerProfile) => void;
  onAddCropRecord: (record: CropRecord) => void;
  onMarkHarvested: (id: string) => void;
  onDeleteCropRecord: (id: string) => void;
  onAddNote: (note: FarmNote) => void;
  onDeleteNote: (id: string) => void;
}

export const ProfileAndCropsView: React.FC<ProfileAndCropsViewProps> = ({
  profile,
  cropRecords,
  farmNotes,
  syncQueue,
  lastSyncedAt,
  isOnline,
  user,
  syncing,
  syncMessage,
  onSignIn,
  onSignOut,
  onSyncNow,
  onSaveProfile,
  onAddCropRecord,
  onMarkHarvested,
  onDeleteCropRecord,
  onAddNote,
  onDeleteNote,
}) => {
  const [draftProfile, setDraftProfile] = useState<FarmerProfile>(profile);
  const [profileSaved, setProfileSaved] = useState(false);

  // Crop record form
  const [recCrop, setRecCrop] = useState<string>(profile.primaryCrop);
  const [recVariety, setRecVariety] = useState('');
  const [recSowing, setRecSowing] = useState(new Date().toISOString().slice(0, 10));
  const [recStage, setRecStage] = useState<string>(CROP_STAGES[1]);
  const [recIrrigation, setRecIrrigation] = useState('');
  const [recFertilizer, setRecFertilizer] = useState('');
  const [recHealth, setRecHealth] = useState('');
  const [recHarvest, setRecHarvest] = useState('');

  // Offline note form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteCrop, setNoteCrop] = useState<string>(profile.primaryCrop);

  const toggleCropInProfile = (crop: string) => {
    setDraftProfile((prev) => {
      const exists = prev.crops.includes(crop);
      if (exists && prev.crops.length === 1) return prev;
      const nextCrops = exists
        ? prev.crops.filter((c) => c !== crop)
        : [...prev.crops, crop].slice(0, 10);
      return { ...prev, crops: nextCrops };
    });
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...draftProfile,
      name: draftProfile.name.trim() || 'Bihar Farmer',
      village: draftProfile.village.trim(),
      farmSizeAcres: Math.max(0.1, Number(draftProfile.farmSizeAcres) || 1),
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const record: CropRecord = {
      id: createSafeId('crop'),
      cropName: recCrop,
      variety: recVariety.trim().slice(0, 80),
      sowingDate: recSowing,
      stage: recStage,
      irrigationLog: recIrrigation.trim().slice(0, 200) || 'Pending first irrigation',
      fertilizerLog: recFertilizer.trim().slice(0, 200) || 'Basal dose pending',
      healthObservation: recHealth.trim().slice(0, 400) || 'Healthy germination observed',
      harvestDate: recHarvest,
      status: 'active',
      updatedAtIso: new Date().toISOString(),
    };
    onAddCropRecord(record);
    setRecVariety('');
    setRecIrrigation('');
    setRecFertilizer('');
    setRecHealth('');
    setRecHarvest('');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteBody.trim()) return;
    onAddNote({
      id: createSafeId('note'),
      title: noteTitle.trim().slice(0, 120),
      body: noteBody.trim().slice(0, 1000),
      crop: noteCrop,
      updatedAtIso: new Date().toISOString(),
    });
    setNoteTitle('');
    setNoteBody('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#2E8B57]">
          Offline-First Farm Diary · Cloud Backup via Firebase
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#123D2A]">
          Farmer Profile, Crop Records &amp; Sync
        </h1>
      </div>

      {/* Cloud Account + Offline Sync Center */}
      <section className="bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-[#123D2A]">
              {isOnline ? (
                <Cloud className="w-5 h-5 text-[#2E8B57]" />
              ) : (
                <CloudOff className="w-5 h-5 text-amber-700" />
              )}
              <span>
                Status: {isOnline ? 'Online' : 'Offline Mode'} ·{' '}
                {syncQueue.length === 0
                  ? 'All local edits synced or ready'
                  : `${syncQueue.length} queued change(s) waiting to sync`}
              </span>
            </div>
            <p className="text-xs text-[#5C6E63]">
              Last cloud sync:{' '}
              {lastSyncedAt
                ? new Date(lastSyncedAt).toLocaleString('en-IN')
                : 'Not yet synced to cloud (stored locally on this phone)'}
            </p>
            {syncMessage && <p className="text-xs font-medium text-[#2E8B57]">{syncMessage}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton variant="card" />

            {user ? (
              <>
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={!isOnline || syncing}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[#2E8B57] px-4 text-sm font-semibold text-white hover:bg-[#247247] disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-[#D8D2C3] px-4 text-sm font-semibold text-[#17231C] hover:bg-[#F8F6EF]"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out ({user.displayName?.split(' ')[0] || 'Account'})</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={!isOnline}
                className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[#F4C542] px-4 text-sm font-semibold text-[#123D2A] hover:bg-[#e8b832] disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google for Cloud Sync</span>
              </button>
            )}
          </div>
        </div>

        {/* Clear Offline vs Online Availability Breakdown */}
        <div className="pt-4 border-t border-[#E4DFD3] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-[#F8F6EF] p-4 space-y-1">
            <p className="font-bold text-[#123D2A]">Available Offline (No Signal Needed)</p>
            <p className="text-[#42544A] leading-relaxed">
              Farmer profile editing · Crop records tracking · Field notes · Today’s task checklist
              · Smart Irrigation calculator (manual rainfall) · Cached sample mandi rates &amp; demo
              buyers.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F6EF] p-4 space-y-1">
            <p className="font-bold text-[#123D2A]">Requires Internet Connection</p>
            <p className="text-[#42544A] leading-relaxed">
              AI Leaf Disease Detection · New AI Farming Assistant answers · Live Open-Meteo Bihar
              weather refresh · Live mandi refresh · Cloud Firestore backup sync.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Farmer Profile Form */}
        <form
          onSubmit={handleProfileSubmit}
          className="lg:col-span-5 bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#123D2A]">Farmer Profile</h2>

          <label className="block">
            <span className="block text-xs font-semibold text-[#394A40] mb-1">Full Name</span>
            <input
              type="text"
              value={draftProfile.name}
              onChange={(e) => setDraftProfile({ ...draftProfile, name: e.target.value })}
              maxLength={100}
              required
              className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">District</span>
              <select
                value={draftProfile.district}
                onChange={(e) => setDraftProfile({ ...draftProfile, district: e.target.value })}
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
              <span className="block text-xs font-semibold text-[#394A40] mb-1">Village</span>
              <input
                type="text"
                value={draftProfile.village}
                onChange={(e) => setDraftProfile({ ...draftProfile, village: e.target.value })}
                maxLength={100}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">
                Farm Size (Acres)
              </span>
              <input
                type="number"
                min={0.1}
                max={1000}
                step={0.25}
                value={draftProfile.farmSizeAcres}
                onChange={(e) =>
                  setDraftProfile({
                    ...draftProfile,
                    farmSizeAcres: Number(e.target.value) || 1,
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-[#394A40] mb-1">
                Preferred Language
              </span>
              <select
                value={draftProfile.preferredLanguage}
                onChange={(e) =>
                  setDraftProfile({
                    ...draftProfile,
                    preferredLanguage: e.target.value === 'hi' ? 'hi' : 'en',
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
              >
                <option value="en">Simple English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-semibold text-[#394A40] mb-1">Soil Type</span>
            <select
              value={draftProfile.soilType}
              onChange={(e) => setDraftProfile({ ...draftProfile, soilType: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
            >
              {SOIL_TYPES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="block text-xs font-semibold text-[#394A40] mb-2">
              Crops Being Cultivated (Select up to 10)
            </span>
            <div className="flex flex-wrap gap-2">
              {BIHAR_CROPS.map((crop) => {
                const selected = draftProfile.crops.includes(crop);
                return (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => toggleCropInProfile(crop)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-[#123D2A] border-[#123D2A] text-white'
                        : 'bg-[#F8F6EF] border-[#D8D2C3] text-[#394A40]'
                    }`}
                  >
                    {crop.split('(')[0].trim()}
                  </button>
                );
              })}
            </div>
          </div>

          {profileSaved && (
            <p className="text-xs font-semibold text-[#2E8B57] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Profile saved on device
              {user ? ' and queued for cloud sync.' : '.'}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D2A] px-4 text-sm font-semibold text-white hover:bg-[#0E2F20]"
          >
            <Save className="w-4 h-4" />
            <span>Save Farmer Profile</span>
          </button>
        </form>

        {/* Crop Records & Offline Notes */}
        <div className="lg:col-span-7 space-y-6">
          {/* Add Crop Record */}
          <form
            onSubmit={handleAddRecord}
            className="bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#123D2A]">Add Crop Cycle Record</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">Crop</span>
                <select
                  value={recCrop}
                  onChange={(e) => setRecCrop(e.target.value)}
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
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Seed Variety (Optional)
                </span>
                <input
                  type="text"
                  value={recVariety}
                  onChange={(e) => setRecVariety(e.target.value)}
                  maxLength={80}
                  placeholder="e.g., HD-2967, Swarna Sub-1"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">Sowing Date</span>
                <input
                  type="date"
                  value={recSowing}
                  onChange={(e) => setRecSowing(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">Crop Stage</span>
                <select
                  value={recStage}
                  onChange={(e) => setRecStage(e.target.value)}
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
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Irrigation Log
                </span>
                <input
                  type="text"
                  value={recIrrigation}
                  onChange={(e) => setRecIrrigation(e.target.value)}
                  maxLength={200}
                  placeholder="e.g., 1st irrigation on 21st day"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Fertilizer Application
                </span>
                <input
                  type="text"
                  value={recFertilizer}
                  onChange={(e) => setRecFertilizer(e.target.value)}
                  maxLength={200}
                  placeholder="e.g., Compost + basal DAP"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block sm:col-span-2">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Crop Health Observations
                </span>
                <input
                  type="text"
                  value={recHealth}
                  onChange={(e) => setRecHealth(e.target.value)}
                  maxLength={400}
                  placeholder="Leaf color, pests, weeds, or growth vigor"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#394A40] mb-1">
                  Expected Harvest
                </span>
                <input
                  type="date"
                  value={recHarvest}
                  onChange={(e) => setRecHarvest(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm font-mono tabular-nums"
                />
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[#123D2A] px-5 text-sm font-semibold text-white hover:bg-[#0E2F20]"
            >
              <Plus className="w-4 h-4" />
              <span>Save Crop Record</span>
            </button>
          </form>

          {/* Saved Crop Records List */}
          <section className="bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#123D2A]">
              Tracked Crop Records ({cropRecords.length})
            </h3>
            {cropRecords.length === 0 ? (
              <p className="text-xs text-[#5C6E63]">No crop records saved yet.</p>
            ) : (
              <div className="divide-y divide-[#EFECE2]">
                {cropRecords.map((rec) => (
                  <div key={rec.id} className="py-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#123D2A]">
                        {rec.cropName}
                        {rec.variety ? ` · ${rec.variety}` : ''}
                      </p>
                      <span className="text-xs font-semibold text-[#2E8B57]">
                        {rec.stage} · {rec.status === 'harvested' ? 'Harvested' : 'Active'}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C6E63] font-mono tabular-nums">
                      Sown: {rec.sowingDate || '—'} · Harvest Target: {rec.harvestDate || '—'}
                    </p>
                    <p className="text-xs text-[#394A40]">
                      <strong>Irrigation:</strong> {rec.irrigationLog} ·{' '}
                      <strong>Fertilizer:</strong> {rec.fertilizerLog}
                    </p>
                    <p className="text-xs text-[#4F6056]">
                      <strong>Health:</strong> {rec.healthObservation}
                    </p>
                    <div className="flex items-center gap-4 pt-1">
                      {rec.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onMarkHarvested(rec.id)}
                          className="text-xs font-semibold text-[#123D2A] underline hover:text-[#2E8B57]"
                        >
                          Mark Harvested
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteCropRecord(rec.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Offline Farm Notes */}
          <section className="bg-white border border-[#E4DFD3] rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#123D2A]">Offline Field Notes</h3>
              <p className="text-xs text-[#5C6E63]">
                Jot down spray dates, seed dealer receipts, or labor notes even with zero network.
              </p>
            </div>

            <form onSubmit={handleAddNote} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  maxLength={120}
                  placeholder="Note title..."
                  className="min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                />
                <select
                  value={noteCrop}
                  onChange={(e) => setNoteCrop(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-3 text-sm"
                >
                  {BIHAR_CROPS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                maxLength={1000}
                placeholder="Write field observation..."
                className="w-full rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] p-3 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 min-h-[42px] rounded-xl bg-[#2E8B57] px-4 text-xs font-semibold text-white hover:bg-[#247247]"
              >
                <Plus className="w-4 h-4" />
                <span>Save Offline Note</span>
              </button>
            </form>

            <div className="divide-y divide-[#EFECE2]">
              {farmNotes.map((n) => (
                <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#123D2A]">{n.title}</p>
                    <p className="text-xs text-[#42544A] mt-0.5">{n.body}</p>
                    <p className="text-[11px] text-[#7A8A80] mt-1">
                      {n.crop.split('(')[0].trim()} ·{' '}
                      {new Date(n.updatedAtIso).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(n.id)}
                    aria-label="Delete note"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7B71] hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
