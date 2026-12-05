import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Cloud,
  CloudOff,
  Droplets,
  Home,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Store,
  TrendingUp,
  UserCircle,
  X,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage, WorkspaceTab } from './components/LandingPage';
import { DashboardView, WeatherData } from './components/DashboardView';
import { CropDiagnosisView } from './components/CropDiagnosisView';
import { FarmingAssistantView } from './components/FarmingAssistantView';
import { SmartIrrigationView } from './components/SmartIrrigationView';
import { MarketPricesView } from './components/MarketPricesView';
import { FindBuyersView } from './components/FindBuyersView';
import { ProfileAndCropsView } from './components/ProfileAndCropsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  auth,
  signInWithGoogle,
  signOutFarmer,
  testFirestoreConnection,
} from './lib/firebase';
import {
  createSafeId,
  CropRecord,
  FarmerProfile,
  FarmNote,
  flushSyncQueueToCloud,
  loadLocalFarmState,
  LocalFarmState,
  ProduceListing,
  pullFarmerDataFromCloud,
  saveLocalFarmState,
  SyncActionType,
} from './lib/offlineStore';

const NAV_ITEMS: { id: WorkspaceTab; label: string; shortLabel: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'diagnosis', label: 'Crop Diagnosis', shortLabel: 'Scan', icon: Camera },
  { id: 'assistant', label: 'Ask AI', shortLabel: 'Ask AI', icon: MessageSquare },
  { id: 'irrigation', label: 'Smart Irrigation', shortLabel: 'Water', icon: Droplets },
  { id: 'market', label: 'Market Prices', shortLabel: 'Market', icon: TrendingUp },
  { id: 'buyers', label: 'Find Buyers', shortLabel: 'Buyers', icon: Store },
  { id: 'profile', label: 'Profile & Sync', shortLabel: 'Farm', icon: UserCircle },
];

const MOBILE_BOTTOM_TABS: WorkspaceTab[] = ['dashboard', 'diagnosis', 'assistant', 'market', 'profile'];

function KisanMitraApp() {
  const isOnline = useOnlineStatus();
  const [viewMode, setViewMode] = useState<'landing' | 'workspace'>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [farmState, setFarmState] = useState<LocalFarmState>(() => loadLocalFarmState());
  const [user, setUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Persist farm state locally whenever updated
  useEffect(() => {
    saveLocalFarmState(farmState);
  }, [farmState]);

  // Startup connection check & server capability health check
  useEffect(() => {
    testFirestoreConnection();
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.aiConfigured === 'boolean') {
          setAiConfigured(data.aiConfigured);
        }
      })
      .catch(() => {
        // Offline or unreachable — leave null
      });
  }, []);

  // Firebase Auth subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser && navigator.onLine) {
        try {
          const cloudData = await pullFarmerDataFromCloud(firebaseUser.uid);
          if (cloudData) {
            setFarmState((prev) => ({
              ...prev,
              profile: cloudData.profile || prev.profile,
              cropRecords:
                cloudData.cropRecords && cloudData.cropRecords.length > 0
                  ? cloudData.cropRecords
                  : prev.cropRecords,
              farmNotes:
                cloudData.farmNotes && cloudData.farmNotes.length > 0
                  ? cloudData.farmNotes
                  : prev.farmNotes,
              produceListings:
                cloudData.produceListings && cloudData.produceListings.length > 0
                  ? cloudData.produceListings
                  : prev.produceListings,
              lastSyncedAt: cloudData.lastSyncedAt || prev.lastSyncedAt,
            }));
          }
        } catch {
          // Non-fatal: keep local offline records active
        }
      }
    });
    return unsubscribe;
  }, []);

  // Fetch live Bihar district weather from Open-Meteo proxy
  const fetchWeather = useCallback(
    async (districtName: string) => {
      if (!isOnline) {
        setWeatherError('Offline — live weather requires internet.');
        return;
      }
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const res = await fetch(`/api/weather?district=${encodeURIComponent(districtName)}`);
        if (!res.ok) {
          setWeatherError('Live weather temporarily unavailable.');
          setWeather(null);
          return;
        }
        const data = (await res.json()) as WeatherData;
        setWeather(data);
      } catch {
        setWeatherError('Could not connect to weather service.');
        setWeather(null);
      } finally {
        setWeatherLoading(false);
      }
    },
    [isOnline]
  );

  useEffect(() => {
    if (viewMode === 'workspace') {
      fetchWeather(farmState.profile.district);
    }
  }, [viewMode, farmState.profile.district, fetchWeather]);

  // Queue helper for offline-first mutations
  const enqueue = (
    prev: LocalFarmState,
    type: SyncActionType,
    entityId: string
  ): LocalFarmState['syncQueue'] => {
    const filtered = prev.syncQueue.filter(
      (item) => !(item.type === type && item.entityId === entityId)
    );
    return [
      ...filtered,
      {
        id: createSafeId('q'),
        type,
        entityId,
        queuedAt: new Date().toISOString(),
      },
    ];
  };

  // Automatic & manual sync to Firestore when online & signed in
  const handleSyncNow = useCallback(async () => {
    if (!user || !isOnline || syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const stateToSync = farmState.syncQueue.length > 0
        ? farmState
        : {
            ...farmState,
            syncQueue: [
              { id: 'profile-sync', type: 'SAVE_PROFILE' as SyncActionType, entityId: user.uid, queuedAt: new Date().toISOString() },
              ...farmState.cropRecords.map((r) => ({
                id: `rec-${r.id}`,
                type: 'UPSERT_CROP_RECORD' as SyncActionType,
                entityId: r.id,
                queuedAt: new Date().toISOString(),
              })),
              ...farmState.farmNotes.map((n) => ({
                id: `note-${n.id}`,
                type: 'UPSERT_NOTE' as SyncActionType,
                entityId: n.id,
                queuedAt: new Date().toISOString(),
              })),
              ...farmState.produceListings.map((l) => ({
                id: `lot-${l.id}`,
                type: 'UPSERT_LISTING' as SyncActionType,
                entityId: l.id,
                queuedAt: new Date().toISOString(),
              })),
            ],
          };

      const res = await flushSyncQueueToCloud(user.uid, stateToSync);
      setFarmState((prev) => ({
        ...prev,
        syncQueue: [],
        lastSyncedAt: res.syncedAt,
      }));
      setSyncMessage(`Synced ${res.syncedCount} item(s) to Cloud Firestore.`);
    } catch {
      setSyncMessage('Sync delayed — your changes remain safely queued on this device.');
    } finally {
      setSyncing(false);
    }
  }, [user, isOnline, syncing, farmState]);

  useEffect(() => {
    if (isOnline && user && farmState.syncQueue.length > 0 && !syncing) {
      handleSyncNow();
    }
  }, [isOnline, user, farmState.syncQueue.length, syncing, handleSyncNow]);

  const handleSignIn = async () => {
    try {
      setSyncMessage(null);
      await signInWithGoogle();
    } catch {
      setSyncMessage('Sign-in popup was closed or blocked. You can keep using offline mode.');
    }
  };

  const handleSignOut = async () => {
    await signOutFarmer();
    setSyncMessage('Signed out. Local records remain saved on this device.');
  };

  // State mutation handlers
  const handleSaveProfile = (profile: FarmerProfile) => {
    setFarmState((prev) => ({
      ...prev,
      profile,
      syncQueue: enqueue(prev, 'SAVE_PROFILE', 'profile'),
    }));
  };

  const handleUpdateQuickContext = (patch: Partial<FarmerProfile>) => {
    setFarmState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
      syncQueue: enqueue(prev, 'SAVE_PROFILE', 'profile'),
    }));
  };

  const handleToggleTask = (id: string) => {
    setFarmState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  };

  const handleAddTask = (title: string) => {
    setFarmState((prev) => ({
      ...prev,
      tasks: [
        { id: createSafeId('task'), title, crop: prev.profile.primaryCrop, done: false },
        ...prev.tasks,
      ],
    }));
  };

  const handleAddCropRecord = (record: CropRecord) => {
    setFarmState((prev) => ({
      ...prev,
      cropRecords: [record, ...prev.cropRecords],
      syncQueue: enqueue(prev, 'UPSERT_CROP_RECORD', record.id),
    }));
  };

  const handleMarkHarvested = (id: string) => {
    setFarmState((prev) => ({
      ...prev,
      cropRecords: prev.cropRecords.map((r) =>
        r.id === id
          ? {
              ...r,
              stage: 'Maturity & Harvest Ready',
              status: 'harvested',
              harvestDate: r.harvestDate || new Date().toISOString().slice(0, 10),
              updatedAtIso: new Date().toISOString(),
            }
          : r
      ),
      syncQueue: enqueue(prev, 'UPSERT_CROP_RECORD', id),
    }));
  };

  const handleDeleteCropRecord = (id: string) => {
    setFarmState((prev) => ({
      ...prev,
      cropRecords: prev.cropRecords.filter((r) => r.id !== id),
      syncQueue: enqueue(prev, 'DELETE_CROP_RECORD', id),
    }));
  };

  const handleAddNote = (note: FarmNote) => {
    setFarmState((prev) => ({
      ...prev,
      farmNotes: [note, ...prev.farmNotes],
      syncQueue: enqueue(prev, 'UPSERT_NOTE', note.id),
    }));
  };

  const handleDeleteNote = (id: string) => {
    setFarmState((prev) => ({
      ...prev,
      farmNotes: prev.farmNotes.filter((n) => n.id !== id),
      syncQueue: enqueue(prev, 'DELETE_NOTE', id),
    }));
  };

  const handleAddListing = (listing: ProduceListing) => {
    setFarmState((prev) => ({
      ...prev,
      produceListings: [listing, ...prev.produceListings],
      syncQueue: enqueue(prev, 'UPSERT_LISTING', listing.id),
    }));
  };

  const handleMarkSold = (id: string) => {
    setFarmState((prev) => ({
      ...prev,
      produceListings: prev.produceListings.map((l) =>
        l.id === id ? { ...l, status: 'sold', updatedAtIso: new Date().toISOString() } : l
      ),
      syncQueue: enqueue(prev, 'UPSERT_LISTING', id),
    }));
  };

  const handleDeleteListing = (id: string) => {
    setFarmState((prev) => ({
      ...prev,
      produceListings: prev.produceListings.filter((l) => l.id !== id),
      syncQueue: enqueue(prev, 'DELETE_LISTING', id),
    }));
  };

  if (viewMode === 'landing') {
    return (
      <LandingPage
        onEnterWorkspace={(tab = 'dashboard') => {
          setActiveTab(tab);
          setViewMode('workspace');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F6EF] text-[#17231C] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#123D2A] text-white">
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => setViewMode('landing')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            KisanMitra AI
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#F4C542] text-[#123D2A] font-semibold'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-white/90">
            {isOnline ? (
              <Cloud className="w-4 h-4 text-[#F4C542] shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span>
              {isOnline ? 'Online' : 'Offline Mode'}
              {farmState.syncQueue.length > 0 ? ` · ${farmState.syncQueue.length} queued` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setViewMode('landing')}
            className="w-full min-h-[38px] flex items-center gap-2 px-3 rounded-lg bg-white/10 text-white/90 hover:bg-white/15 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home Page</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Compact Top Bar (Mobile + Desktop context bar) */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-[#E4DFD3] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#123D2A] hover:bg-[#F8F6EF]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-[#123D2A] truncate">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </span>
            <span className="hidden sm:inline text-xs text-[#6B7B71] truncate">
              / {farmState.profile.district}, Bihar
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#394A40] hover:text-[#123D2A] whitespace-nowrap"
            >
              {isOnline ? (
                <Cloud className="w-4 h-4 text-[#2E8B57]" />
              ) : (
                <CloudOff className="w-4 h-4 text-amber-700" />
              )}
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </button>
            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>
          </div>
        </header>

        {/* Mobile Slide-Over Menu Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/45"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="relative w-72 max-w-[82vw] bg-[#123D2A] text-white h-full flex flex-col p-4 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-lg font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                  KisanMitra AI
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation drawer"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setDrawerOpen(false);
                      }}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium ${
                        active ? 'bg-[#F4C542] text-[#123D2A] font-semibold' : 'text-white/90 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setViewMode('landing');
                }}
                className="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl bg-white/10 text-sm text-white"
              >
                <Home className="w-4 h-4" />
                <span>Landing Page</span>
              </button>
            </div>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView
              profile={farmState.profile}
              cropRecords={farmState.cropRecords}
              tasks={farmState.tasks}
              weather={weather}
              weatherLoading={weatherLoading}
              weatherError={weatherError}
              isOnline={isOnline}
              onRefreshWeather={() => fetchWeather(farmState.profile.district)}
              onUpdateQuickContext={handleUpdateQuickContext}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'diagnosis' && (
            <CropDiagnosisView
              defaultCrop={farmState.profile.primaryCrop}
              defaultDistrict={farmState.profile.district}
              defaultLanguage={farmState.profile.preferredLanguage}
              isOnline={isOnline}
              aiConfigured={aiConfigured}
            />
          )}

          {activeTab === 'assistant' && (
            <FarmingAssistantView
              profile={farmState.profile}
              isOnline={isOnline}
              aiConfigured={aiConfigured}
            />
          )}

          {activeTab === 'irrigation' && (
            <SmartIrrigationView
              profile={farmState.profile}
              weather={weather}
              weatherLoading={weatherLoading}
              isOnline={isOnline}
              onRefreshWeather={() => fetchWeather(farmState.profile.district)}
            />
          )}

          {activeTab === 'market' && (
            <MarketPricesView
              defaultCrop={farmState.profile.primaryCrop}
              defaultDistrict={farmState.profile.district}
              isOnline={isOnline}
            />
          )}

          {activeTab === 'buyers' && (
            <FindBuyersView
              profile={farmState.profile}
              listings={farmState.produceListings}
              onAddListing={handleAddListing}
              onMarkSold={handleMarkSold}
              onDeleteListing={handleDeleteListing}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileAndCropsView
              profile={farmState.profile}
              cropRecords={farmState.cropRecords}
              farmNotes={farmState.farmNotes}
              syncQueue={farmState.syncQueue}
              lastSyncedAt={farmState.lastSyncedAt}
              isOnline={isOnline}
              user={user}
              syncing={syncing}
              syncMessage={syncMessage}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSyncNow={handleSyncNow}
              onSaveProfile={handleSaveProfile}
              onAddCropRecord={handleAddCropRecord}
              onMarkHarvested={handleMarkHarvested}
              onDeleteCropRecord={handleDeleteCropRecord}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar (Compact 56px height to stay cleanly within 15% sticky budget) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-t border-[#E4DFD3] grid grid-cols-5"
        >
          {MOBILE_BOTTOM_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((i) => i.id === tabId)!;
            const Icon = item.icon;
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-[#123D2A]' : 'text-[#6B7B71]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#2E8B57]' : ''}`} />
                <span className="truncate max-w-[60px]">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KisanMitraApp />
    </ErrorBoundary>
  );
}
