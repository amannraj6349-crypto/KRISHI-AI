import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface FarmerProfile {
  name: string;
  district: string;
  village: string;
  farmSizeAcres: number;
  soilType: string;
  preferredLanguage: 'en' | 'hi';
  primaryCrop: string;
  primaryStage: string;
  crops: string[];
}

export interface CropRecord {
  id: string;
  cropName: string;
  variety: string;
  sowingDate: string;
  stage: string;
  irrigationLog: string;
  fertilizerLog: string;
  healthObservation: string;
  harvestDate: string;
  status: 'active' | 'harvested';
  updatedAtIso: string;
}

export interface FarmNote {
  id: string;
  title: string;
  body: string;
  crop: string;
  updatedAtIso: string;
}

export interface ProduceListing {
  id: string;
  cropName: string;
  quantityQuintals: number;
  qualityGrade: string;
  expectedPricePerQuintal: number;
  district: string;
  location: string;
  status: 'active' | 'sold';
  updatedAtIso: string;
}

export interface FarmingTask {
  id: string;
  title: string;
  crop: string;
  done: boolean;
}

export type SyncActionType =
  | 'SAVE_PROFILE'
  | 'UPSERT_CROP_RECORD'
  | 'DELETE_CROP_RECORD'
  | 'UPSERT_NOTE'
  | 'DELETE_NOTE'
  | 'UPSERT_LISTING'
  | 'DELETE_LISTING';

export interface SyncQueueItem {
  id: string;
  type: SyncActionType;
  entityId: string;
  payload?: unknown;
  queuedAt: string;
}

export interface LocalFarmState {
  profile: FarmerProfile;
  cropRecords: CropRecord[];
  farmNotes: FarmNote[];
  produceListings: ProduceListing[];
  tasks: FarmingTask[];
  syncQueue: SyncQueueItem[];
  lastSyncedAt: string | null;
}

const STORAGE_KEY = 'kisanmitra_bihar_state_v1';

export const DEFAULT_FARM_STATE: LocalFarmState = {
  profile: {
    name: 'Ramesh Kumar (Demo Profile)',
    district: 'Patna',
    village: 'Bihta',
    farmSizeAcres: 2.5,
    soilType: 'Gangetic Alluvial (दोमट / जलोढ़)',
    preferredLanguage: 'en',
    primaryCrop: 'Wheat (गेहूँ)',
    primaryStage: 'Vegetative / Tillering',
    crops: ['Wheat (गेहूँ)', 'Paddy / Rice (धान)', 'Potato (आलू)'],
  },
  cropRecords: [
    {
      id: 'demo-rec-wheat-1',
      cropName: 'Wheat (गेहूँ)',
      variety: 'HD-2967 (Demo)',
      sowingDate: '2026-11-18',
      stage: 'Vegetative / Tillering',
      irrigationLog: 'First CRI irrigation completed 14 days ago',
      fertilizerLog: 'Basal DAP + first Urea top-dressing applied',
      healthObservation: 'Even crop stand; checking lower leaves for yellowing.',
      harvestDate: '2027-04-05',
      status: 'active',
      updatedAtIso: new Date().toISOString(),
    },
    {
      id: 'demo-rec-potato-2',
      cropName: 'Potato (आलू)',
      variety: 'Kufri Pukhraj (Demo)',
      sowingDate: '2026-10-28',
      stage: 'Grain Filling / Fruiting',
      irrigationLog: 'Light furrow irrigation every 10 days',
      fertilizerLog: 'Organic compost + Potash basal dose',
      healthObservation: 'Healthy green canopy; monitoring morning fog for blight.',
      harvestDate: '2027-02-12',
      status: 'active',
      updatedAtIso: new Date().toISOString(),
    },
  ],
  farmNotes: [
    {
      id: 'demo-note-1',
      title: 'Inspect lower wheat plot moisture (Demo Note)',
      body: 'Check soil moisture 3 inches deep in east plot before scheduling second irrigation.',
      crop: 'Wheat (गेहूँ)',
      updatedAtIso: new Date().toISOString(),
    },
  ],
  produceListings: [],
  tasks: [
    { id: 'task-1', title: 'Check soil moisture before afternoon sun', crop: 'Wheat (गेहूँ)', done: false },
    { id: 'task-2', title: 'Inspect paddy/wheat leaves for spots or pests', crop: 'Wheat (गेहूँ)', done: false },
    { id: 'task-3', title: 'Compare Patna & Sasaram mandi prices before dispatch', crop: 'Wheat (गेहूँ)', done: true },
  ],
  syncQueue: [],
  lastSyncedAt: null,
};

export function createSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function loadLocalFarmState(): LocalFarmState {
  if (typeof window === 'undefined') return DEFAULT_FARM_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FARM_STATE;
    const parsed = JSON.parse(raw) as Partial<LocalFarmState>;
    return {
      profile: { ...DEFAULT_FARM_STATE.profile, ...(parsed.profile ?? {}) },
      cropRecords: Array.isArray(parsed.cropRecords) ? parsed.cropRecords : DEFAULT_FARM_STATE.cropRecords,
      farmNotes: Array.isArray(parsed.farmNotes) ? parsed.farmNotes : DEFAULT_FARM_STATE.farmNotes,
      produceListings: Array.isArray(parsed.produceListings) ? parsed.produceListings : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_FARM_STATE.tasks,
      syncQueue: Array.isArray(parsed.syncQueue) ? parsed.syncQueue : [],
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return DEFAULT_FARM_STATE;
  }
}

export function saveLocalFarmState(state: LocalFarmState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function sanitizeProfilePayload(profile: FarmerProfile, uid: string) {
  const crops = (profile.crops || [])
    .map((c) => c.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 10);

  return {
    ownerId: uid,
    name: (profile.name || 'Bihar Farmer').trim().slice(0, 100),
    district: (profile.district || 'Patna').trim().slice(0, 60),
    village: (profile.village || '').trim().slice(0, 100),
    farmSizeAcres: Math.min(1000, Math.max(0.1, Number(profile.farmSizeAcres) || 1)),
    soilType: (profile.soilType || 'Gangetic Alluvial (दोमट / जलोढ़)').trim().slice(0, 80),
    preferredLanguage: profile.preferredLanguage === 'hi' ? 'hi' : 'en',
    primaryCrop: (profile.primaryCrop || 'Wheat (गेहूँ)').trim().slice(0, 80),
    primaryStage: (profile.primaryStage || 'Vegetative / Tillering').trim().slice(0, 80),
    crops: crops.length > 0 ? crops : ['Wheat (गेहूँ)'],
  };
}

async function ensureFarmerParent(uid: string, profile: FarmerProfile) {
  const path = `farmers/${uid}`;
  const ref = doc(db, 'farmers', uid);
  try {
    const snap = await getDoc(ref);
    const clean = sanitizeProfilePayload(profile, uid);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clean.name,
        district: clean.district,
        village: clean.village,
        farmSizeAcres: clean.farmSizeAcres,
        soilType: clean.soilType,
        preferredLanguage: clean.preferredLanguage,
        primaryCrop: clean.primaryCrop,
        primaryStage: clean.primaryStage,
        crops: clean.crops,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pullFarmerDataFromCloud(uid: string): Promise<Partial<LocalFarmState> | null> {
  try {
    const farmerSnap = await getDoc(doc(db, 'farmers', uid));
    if (!farmerSnap.exists()) return null;

    const p = farmerSnap.data();
    const profile: FarmerProfile = {
      name: String(p.name || 'Bihar Farmer'),
      district: String(p.district || 'Patna'),
      village: String(p.village || ''),
      farmSizeAcres: Number(p.farmSizeAcres || 1),
      soilType: String(p.soilType || 'Gangetic Alluvial (दोमट / जलोढ़)'),
      preferredLanguage: p.preferredLanguage === 'hi' ? 'hi' : 'en',
      primaryCrop: String(p.primaryCrop || 'Wheat (गेहूँ)'),
      primaryStage: String(p.primaryStage || 'Vegetative / Tillering'),
      crops: Array.isArray(p.crops) ? p.crops.map(String) : ['Wheat (गेहूँ)'],
    };

    const [cropSnap, notesSnap, listingSnap] = await Promise.all([
      getDocs(query(collection(db, `farmers/${uid}/cropRecords`), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, `farmers/${uid}/farmNotes`), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, `farmers/${uid}/produceListings`), where('ownerId', '==', uid), limit(50))),
    ]);

    const cropRecords: CropRecord[] = cropSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        cropName: String(data.cropName || ''),
        variety: String(data.variety || ''),
        sowingDate: String(data.sowingDate || ''),
        stage: String(data.stage || ''),
        irrigationLog: String(data.irrigationLog || ''),
        fertilizerLog: String(data.fertilizerLog || ''),
        healthObservation: String(data.healthObservation || ''),
        harvestDate: String(data.harvestDate || ''),
        status: data.status === 'harvested' ? 'harvested' : 'active',
        updatedAtIso: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      };
    });

    const farmNotes: FarmNote[] = notesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        body: String(data.body || ''),
        crop: String(data.crop || ''),
        updatedAtIso: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      };
    });

    const produceListings: ProduceListing[] = listingSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        cropName: String(data.cropName || ''),
        quantityQuintals: Number(data.quantityQuintals || 1),
        qualityGrade: String(data.qualityGrade || 'Grade A'),
        expectedPricePerQuintal: Number(data.expectedPricePerQuintal || 1000),
        district: String(data.district || 'Patna'),
        location: String(data.location || ''),
        status: data.status === 'sold' ? 'sold' : 'active',
        updatedAtIso: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      };
    });

    return {
      profile,
      cropRecords,
      farmNotes,
      produceListings,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `farmers/${uid}`);
  }
}

export async function flushSyncQueueToCloud(
  uid: string,
  state: LocalFarmState
): Promise<{ syncedCount: number; syncedAt: string }> {
  await ensureFarmerParent(uid, state.profile);
  let syncedCount = 0;

  for (const item of state.syncQueue) {
    if (item.type === 'SAVE_PROFILE') {
      await ensureFarmerParent(uid, state.profile);
      syncedCount += 1;
    } else if (item.type === 'UPSERT_CROP_RECORD') {
      const rec = state.cropRecords.find((r) => r.id === item.entityId);
      if (!rec) continue;
      const docPath = `farmers/${uid}/cropRecords/${rec.id}`;
      const ref = doc(db, 'farmers', uid, 'cropRecords', rec.id);
      try {
        const existingSnap = await getDoc(ref);
        if (!existingSnap.exists()) {
          await setDoc(ref, {
            ownerId: uid,
            cropName: rec.cropName.slice(0, 80),
            variety: rec.variety.slice(0, 80),
            sowingDate: rec.sowingDate.slice(0, 20),
            stage: rec.stage.slice(0, 80),
            irrigationLog: rec.irrigationLog.slice(0, 200),
            fertilizerLog: rec.fertilizerLog.slice(0, 200),
            healthObservation: rec.healthObservation.slice(0, 400),
            harvestDate: rec.harvestDate.slice(0, 20),
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (existingSnap.data()?.status !== 'harvested') {
          if (rec.status === 'harvested') {
            await updateDoc(ref, {
              stage: rec.stage.slice(0, 80),
              harvestDate: rec.harvestDate.slice(0, 20),
              healthObservation: rec.healthObservation.slice(0, 400),
              status: 'harvested',
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(ref, {
              cropName: rec.cropName.slice(0, 80),
              variety: rec.variety.slice(0, 80),
              sowingDate: rec.sowingDate.slice(0, 20),
              stage: rec.stage.slice(0, 80),
              irrigationLog: rec.irrigationLog.slice(0, 200),
              fertilizerLog: rec.fertilizerLog.slice(0, 200),
              healthObservation: rec.healthObservation.slice(0, 400),
              harvestDate: rec.harvestDate.slice(0, 20),
              updatedAt: serverTimestamp(),
            });
          }
        }
        syncedCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    } else if (item.type === 'DELETE_CROP_RECORD') {
      const docPath = `farmers/${uid}/cropRecords/${item.entityId}`;
      try {
        await deleteDoc(doc(db, 'farmers', uid, 'cropRecords', item.entityId));
        syncedCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    } else if (item.type === 'UPSERT_NOTE') {
      const note = state.farmNotes.find((n) => n.id === item.entityId);
      if (!note) continue;
      const docPath = `farmers/${uid}/farmNotes/${note.id}`;
      const ref = doc(db, 'farmers', uid, 'farmNotes', note.id);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ownerId: uid,
            title: note.title.slice(0, 120),
            body: note.body.slice(0, 1000),
            crop: note.crop.slice(0, 80),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            title: note.title.slice(0, 120),
            body: note.body.slice(0, 1000),
            crop: note.crop.slice(0, 80),
            updatedAt: serverTimestamp(),
          });
        }
        syncedCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    } else if (item.type === 'DELETE_NOTE') {
      const docPath = `farmers/${uid}/farmNotes/${item.entityId}`;
      try {
        await deleteDoc(doc(db, 'farmers', uid, 'farmNotes', item.entityId));
        syncedCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    } else if (item.type === 'UPSERT_LISTING') {
      const listing = state.produceListings.find((l) => l.id === item.entityId);
      if (!listing) continue;
      const docPath = `farmers/${uid}/produceListings/${listing.id}`;
      const ref = doc(db, 'farmers', uid, 'produceListings', listing.id);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ownerId: uid,
            cropName: listing.cropName.slice(0, 80),
            quantityQuintals: Math.max(0.5, Number(listing.quantityQuintals) || 1),
            qualityGrade: listing.qualityGrade.slice(0, 40),
            expectedPricePerQuintal: Math.max(100, Number(listing.expectedPricePerQuintal) || 1000),
            district: listing.district.slice(0, 60),
            location: listing.location.slice(0, 120),
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (snap.data()?.status !== 'sold') {
          if (listing.status === 'sold') {
            await updateDoc(ref, {
              status: 'sold',
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(ref, {
              cropName: listing.cropName.slice(0, 80),
              quantityQuintals: Math.max(0.5, Number(listing.quantityQuintals) || 1),
              qualityGrade: listing.qualityGrade.slice(0, 40),
              expectedPricePerQuintal: Math.max(100, Number(listing.expectedPricePerQuintal) || 1000),
              district: listing.district.slice(0, 60),
              location: listing.location.slice(0, 120),
              updatedAt: serverTimestamp(),
            });
          }
        }
        syncedCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    } else if (item.type === 'DELETE_LISTING') {
      const docPath = `farmers/${uid}/produceListings/${item.entityId}`;
      try {
        await deleteDoc(doc(db, 'farmers', uid, 'produceListings', item.entityId));
        syncedCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    }
  }

  return { syncedCount, syncedAt: new Date().toISOString() };
}

export interface IrrigationInput {
  crop: string;
  stage: string;
  soilType: string;
  fieldSizeAcres: number;
  lastIrrigationDate: string;
  recentRainfallMm: number;
  forecastRain3dMm: number;
}

export interface IrrigationAdvice {
  action: 'Irrigate Today' | 'Schedule Light Irrigation' | 'Delay Irrigation';
  urgency: 'high' | 'moderate' | 'low';
  suggestedTiming: string;
  estimatedWaterDepthMm: number;
  estimatedPumpHours: number;
  explanation: string;
  waterSavingTips: string[];
}

export function calculateSmartIrrigation(input: IrrigationInput): IrrigationAdvice {
  const today = new Date();
  const lastDate = input.lastIrrigationDate ? new Date(input.lastIrrigationDate) : null;
  const daysSince =
    lastDate && !Number.isNaN(lastDate.getTime())
      ? Math.max(0, Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)))
      : 10;

  const isPaddy = input.crop.toLowerCase().includes('paddy');
  const isVegetable =
    input.crop.toLowerCase().includes('potato') ||
    input.crop.toLowerCase().includes('onion') ||
    input.crop.toLowerCase().includes('tomato');
  const isCriticalStage =
    input.stage.includes('Flowering') ||
    input.stage.includes('Grain Filling') ||
    input.stage.includes('Vegetative');
  const isMaturity = input.stage.includes('Maturity');
  const isSandy = input.soilType.toLowerCase().includes('sandy');
  const isHeavyClay = input.soilType.toLowerCase().includes('clay') || input.soilType.toLowerCase().includes('tal');

  let baseIntervalDays = isPaddy ? 5 : isVegetable ? 7 : 15;
  if (isSandy) baseIntervalDays = Math.max(3, baseIntervalDays - 3);
  if (isHeavyClay) baseIntervalDays += 3;
  if (isCriticalStage) baseIntervalDays = Math.max(3, baseIntervalDays - 2);

  const effectiveMoistureMm = input.recentRainfallMm + input.forecastRain3dMm * 0.7;

  if (isMaturity) {
    return {
      action: 'Delay Irrigation',
      urgency: 'low',
      suggestedTiming: 'Hold water before harvest',
      estimatedWaterDepthMm: 0,
      estimatedPumpHours: 0,
      explanation: `Your ${input.crop} is at ${input.stage}. Stopping irrigation 10–14 days before harvest improves grain quality, prevents lodging, and makes harvesting easier.`,
      waterSavingTips: [
        'Drain any standing rainwater so mature grains or tubers do not rot.',
        'Check grain moisture by hand before scheduling harvest.',
      ],
    };
  }

  if (effectiveMoistureMm >= 22) {
    return {
      action: 'Delay Irrigation',
      urgency: 'low',
      suggestedTiming: 'Re-check soil moisture in 3 days',
      estimatedWaterDepthMm: 0,
      estimatedPumpHours: 0,
      explanation: `Combined recent rainfall (${input.recentRainfallMm} mm) and 3-day rain outlook (${input.forecastRain3dMm} mm) provide adequate moisture for ${input.crop} in ${input.soilType}. Delaying saves diesel/electricity and avoids root waterlogging.`,
      waterSavingTips: [
        'Keep field bunds repaired to retain useful rainwater naturally.',
        'Walk the field and check 3-inch soil depth before starting the pump.',
        'Ensure drainage channels are clear if rain exceeds 30 mm.',
      ],
    };
  }

  const depthMm = isPaddy ? 50 : isVegetable ? 35 : isSandy ? 40 : 45;
  // Approximate 5 HP Bihar tubewell delivers ~35,000 L/hr (~8.6 mm/hr on 1 acre)
  const estimatedPumpHours = Number(
    Math.max(0.5, ((depthMm * Math.max(0.25, input.fieldSizeAcres)) / 8.6)).toFixed(1)
  );

  if (daysSince >= baseIntervalDays) {
    return {
      action: 'Irrigate Today',
      urgency: 'high',
      suggestedTiming: 'Early morning (5:30 AM – 8:30 AM) or late afternoon (4:30 PM – 6:30 PM)',
      estimatedWaterDepthMm: depthMm,
      estimatedPumpHours,
      explanation: `It has been ${daysSince} days since the last irrigation (recommended interval ~${baseIntervalDays} days for ${input.crop} during ${input.stage} in ${input.soilType}) with low rainfall (${input.recentRainfallMm} mm). Irrigating now protects yield potential.`,
      waterSavingTips: [
        'Irrigate in early morning or evening to cut evaporation losses by up to 25%.',
        isVegetable
          ? 'Use alternate furrow irrigation to save water while keeping root zones moist.'
          : 'Divide the plot into smaller check basins or border strips for even water spread.',
        'Use crop residue mulching between rows to hold soil moisture longer.',
      ],
    };
  }

  return {
    action: 'Schedule Light Irrigation',
    urgency: 'moderate',
    suggestedTiming: `Plan light watering in ${Math.max(1, baseIntervalDays - daysSince)} day(s), morning hours`,
    estimatedWaterDepthMm: Math.round(depthMm * 0.7),
    estimatedPumpHours: Number((estimatedPumpHours * 0.7).toFixed(1)),
    explanation: `Soil moisture from ${daysSince} day(s) ago is still moderate, but ${input.stage} is sensitive to dry stress. Monitor top 3 inches of soil and schedule light irrigation soon if no rain arrives.`,
    waterSavingTips: [
      'Test soil by squeezing a handful — if it still forms a damp ball, wait 24 hours.',
      'Clean field channels before running the pump to reduce seepage loss.',
      'Apply top-dress urea only after light irrigation, never onto standing flooded water.',
    ],
  };
}
