import { useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Menu, PlusCircle } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { SAMPLE_NASHIK_BUSINESS, SAMPLE_NASHIK_CAMPAIGN } from './data/sampleNashik';
import {
  createCampaignInCloud,
  deleteCampaignInCloud,
  fetchUserBusinessFromCloud,
  fetchUserCampaignsFromCloud,
  loadLocalBusiness,
  loadLocalCampaigns,
  patchCampaignDraftInCloud,
  saveLocalBusiness,
  saveLocalCampaigns,
  transitionCampaignStatusInCloud,
  upsertUserBusinessInCloud,
} from './lib/storage';
import {
  sanitizeCampaignPatchForFirestore,
  type CampaignDraftPatch,
} from './lib/validation';
import type {
  ActiveRoute,
  BusinessProfile,
  Campaign,
  CampaignStatus,
  ServerHealthStatus,
} from './types/campaign';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { OnboardingView } from './components/OnboardingView';
import { CampaignCreatorView } from './components/CampaignCreatorView';
import { CampaignWorkspaceView } from './components/CampaignWorkspaceView';
import { CalendarBoardView } from './components/CalendarBoardView';
import { FacebookIntegrationView } from './components/FacebookIntegrationView';

const ROUTE_LABELS: Record<ActiveRoute, string> = {
  overview: 'Overview',
  create: 'New Campaign',
  campaigns: 'Campaigns',
  calendar: '7-Day Calendar',
  onboarding: 'Business Profile',
  integrations: 'Facebook Integration',
};

const ACTIVE_ROUTE_KEY = 'adspark_active_route_v1';
const SELECTED_CAMPAIGN_KEY = 'adspark_selected_campaign_v1';

function loadSavedRoute(): ActiveRoute {
  try {
    const raw = localStorage.getItem(ACTIVE_ROUTE_KEY) as ActiveRoute | null;
    if (raw && raw in ROUTE_LABELS) return raw;
  } catch {
    // ignore storage access issues
  }
  return 'overview';
}

function loadSavedSelectedCampaign(localCampaigns: Campaign[]): string {
  try {
    const savedId = localStorage.getItem(SELECTED_CAMPAIGN_KEY);
    if (savedId) return savedId;
  } catch {
    // ignore
  }
  return localCampaigns[0]?.id || SAMPLE_NASHIK_CAMPAIGN.id;
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>(() => loadSavedRoute());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [business, setBusiness] = useState<BusinessProfile>(
    () => loadLocalBusiness() || SAMPLE_NASHIK_BUSINESS
  );
  const [userCampaigns, setUserCampaigns] = useState<Campaign[]>(() => loadLocalCampaigns());
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(() =>
    loadSavedSelectedCampaign(loadLocalCampaigns())
  );

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_ROUTE_KEY, activeRoute);
    } catch {
      // ignore
    }
  }, [activeRoute]);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTED_CAMPAIGN_KEY, selectedCampaignId);
    } catch {
      // ignore
    }
  }, [selectedCampaignId]);

  const [savingBusiness, setSavingBusiness] = useState(false);
  const [loadingCloudData, setLoadingCloudData] = useState(false);
  const [cloudSyncState, setCloudSyncState] = useState<'local' | 'syncing' | 'connected' | 'error'>(
    'local'
  );
  const [health, setHealth] = useState<ServerHealthStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = (await res.json()) as ServerHealthStatus;
        setHealth(data);
      }
    } catch {
      // keep existing state
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  // Auth readiness listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load Firestore data only when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setCloudSyncState('local');
      setBusiness(loadLocalBusiness() || SAMPLE_NASHIK_BUSINESS);
      const localCamps = loadLocalCampaigns();
      setUserCampaigns(localCamps);
      return;
    }

    let cancelled = false;
    const syncCloud = async () => {
      setLoadingCloudData(true);
      setCloudSyncState('syncing');
      try {
        const [cloudBiz, cloudCamps] = await Promise.all([
          fetchUserBusinessFromCloud(user.uid),
          fetchUserCampaignsFromCloud(user.uid),
        ]);
        if (cancelled) return;

        if (cloudBiz) {
          setBusiness(cloudBiz);
        } else {
          const localBiz = loadLocalBusiness();
          setBusiness(
            localBiz && !localBiz.isSample
              ? { ...localBiz, ownerId: user.uid, id: user.uid }
              : SAMPLE_NASHIK_BUSINESS
          );
        }

        setUserCampaigns(cloudCamps);
        setCloudSyncState('connected');
        setSelectedCampaignId((prevId) => {
          if (prevId === SAMPLE_NASHIK_CAMPAIGN.id && cloudCamps.length > 0) {
            return cloudCamps[0].id;
          }
          if (cloudCamps.some((c) => c.id === prevId)) {
            return prevId;
          }
          return cloudCamps[0]?.id || SAMPLE_NASHIK_CAMPAIGN.id;
        });
      } catch (err) {
        console.error('Error loading cloud workspace:', err);
        if (!cancelled) {
          setCloudSyncState('error');
          showToast('Unable to load cloud data. Check Firestore permissions or network.');
        }
      } finally {
        if (!cancelled) setLoadingCloudData(false);
      }
    };

    syncCloud();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, showToast]);

  // Combined campaigns list: user's saved campaigns + clearly labeled Nashik sample campaign
  const allCampaigns: Campaign[] = [...userCampaigns, SAMPLE_NASHIK_CAMPAIGN];

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google. Cloud sync enabled.');
    } catch (err) {
      console.error('Sign-in cancelled or failed:', err);
      showToast('Google sign-in was cancelled or blocked by popup settings.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSelectedCampaignId(SAMPLE_NASHIK_CAMPAIGN.id);
      showToast('Signed out. Switched back to local browser workspace.');
    } catch (err) {
      console.error('Sign-out failed:', err);
    }
  };

  const ensureCloudBusinessExists = async (uid: string): Promise<BusinessProfile> => {
    if (!business.isSample && business.ownerId === uid) {
      const existing = await fetchUserBusinessFromCloud(uid);
      if (existing) return existing;
    }
    const saved = await upsertUserBusinessInCloud(uid, {
      ...business,
      id: uid,
      ownerId: uid,
      isSample: false,
    });
    setBusiness(saved);
    return saved;
  };

  const handleSaveBusiness = async (updated: BusinessProfile) => {
    setSavingBusiness(true);
    try {
      if (user) {
        const saved = await upsertUserBusinessInCloud(user.uid, updated);
        setBusiness(saved);
        showToast('Business profile saved to cloud.');
      } else {
        const localSaved = saveLocalBusiness({
          ...updated,
          id: 'local-business',
          ownerId: 'local',
          isSample: false,
        });
        setBusiness(localSaved);
        showToast('Business profile saved locally.');
      }
    } finally {
      setSavingBusiness(false);
    }
  };

  const handleCampaignGenerated = async (newCampaign: Campaign) => {
    if (user) {
      const activeBiz = await ensureCloudBusinessExists(user.uid);
      const created = await createCampaignInCloud(user.uid, activeBiz.id, {
        ...newCampaign,
        ownerId: user.uid,
        businessId: activeBiz.id,
        status: 'draft',
      });
      setUserCampaigns((prev) => [created, ...prev]);
      setSelectedCampaignId(created.id);
      setActiveRoute('campaigns');
      showToast('Campaign generated and saved to Firestore as Draft.');
    } else {
      const localCamp: Campaign = {
        ...newCampaign,
        ownerId: 'local',
        businessId: business.id,
        status: 'draft',
      };
      setUserCampaigns((prev) => {
        const next = [localCamp, ...prev];
        saveLocalCampaigns(next);
        return next;
      });
      setSelectedCampaignId(localCamp.id);
      setActiveRoute('campaigns');
      showToast('Campaign generated and saved locally as Draft.');
    }
  };

  const handlePatchCampaign = async (campaignId: string, patch: CampaignDraftPatch) => {
    const existing = userCampaigns.find((c) => c.id === campaignId);
    if (!existing || existing.isSample || existing.status !== 'draft') {
      throw new Error('Only editable Draft campaigns can be modified.');
    }

    if (user) {
      const savedPatch = await patchCampaignDraftInCloud(campaignId, patch);
      setUserCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                ...savedPatch,
              }
            : c
        )
      );
      showToast('Changes saved to Firebase Firestore.');
    } else {
      const cleanPatch = sanitizeCampaignPatchForFirestore(patch) as CampaignDraftPatch;
      const updatedAt = new Date().toISOString();
      setUserCampaigns((prev) => {
        const next = prev.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                ...cleanPatch,
                updatedAt,
              }
            : c
        );
        saveLocalCampaigns(next);
        return next;
      });
      showToast('Changes saved locally. Sign in with Google to sync to Firestore.');
    }
  };

  const handleTransitionStatus = async (
    campaign: Campaign,
    nextStatus: CampaignStatus,
    options?: { operatorNotes?: string; externalPublishNote?: string }
  ) => {
    if (campaign.isSample) return;
    if (user) {
      await transitionCampaignStatusInCloud(campaign.id, nextStatus, options);
    }

    const updated: Campaign = {
      ...campaign,
      status: nextStatus,
      operatorNotes: options?.operatorNotes ?? campaign.operatorNotes,
      externalPublishNote:
        nextStatus === 'published'
          ? options?.externalPublishNote || campaign.externalPublishNote
          : campaign.externalPublishNote,
      updatedAt: new Date().toISOString(),
    };

    setUserCampaigns((prev) => {
      const next = prev.map((c) => (c.id === updated.id ? updated : c));
      if (!user) saveLocalCampaigns(next);
      return next;
    });
  };

  const handleDuplicateCampaign = async (source: Campaign) => {
    const now = new Date().toISOString();
    const clonedTitle = source.title.replace(/\s*\(Sample\)$/i, '').slice(0, 120) + ' (Copy)';
    const draftClone: Campaign = {
      ...structuredClone(source),
      id: `camp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: clonedTitle,
      status: 'draft',
      isSample: false,
      generationMode: source.isSample ? 'demo' : source.generationMode,
      externalPublishNote: '',
      operatorNotes: source.isSample
        ? 'Duplicated from Nashik Coaching Sample — ready for customization.'
        : source.operatorNotes,
      createdAt: now,
      updatedAt: now,
    };

    await handleCampaignGenerated(draftClone);
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    if (campaignId === SAMPLE_NASHIK_CAMPAIGN.id) return;
    if (user) {
      await deleteCampaignInCloud(campaignId);
    }
    setUserCampaigns((prev) => {
      const next = prev.filter((c) => c.id !== campaignId);
      if (!user) saveLocalCampaigns(next);
      return next;
    });
    setSelectedCampaignId(SAMPLE_NASHIK_CAMPAIGN.id);
    showToast('Campaign deleted.');
  };

  const openCampaignInWorkspace = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setActiveRoute('campaigns');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900 flex">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        campaignCount={allCampaigns.length}
        business={business}
        user={user}
        authLoading={authLoading}
        cloudSyncState={cloudSyncState}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Header Bar (Contextual Breadcrumb + 1 Primary Action) */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 font-medium hidden sm:inline whitespace-nowrap">
                AdSpark AI
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {ROUTE_LABELS[activeRoute]}
              </span>
              {loadingCloudData && (
                <span className="text-xs text-slate-400 whitespace-nowrap">· Syncing...</span>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveRoute('create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Campaign</span>
            </button>
          </div>
        </header>

        {/* Subtle Non-Blocking Toast Feedback */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg max-w-sm"
          >
            {toast}
          </div>
        )}

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {activeRoute === 'overview' && (
            <OverviewView
              business={business}
              campaigns={allCampaigns}
              health={health}
              isCloudSynced={Boolean(user)}
              onNavigate={setActiveRoute}
              onOpenCampaign={openCampaignInWorkspace}
              onDuplicateCampaign={handleDuplicateCampaign}
            />
          )}

          {activeRoute === 'onboarding' && (
            <OnboardingView
              business={business}
              saving={savingBusiness}
              isCloudSynced={Boolean(user)}
              onSaveBusiness={handleSaveBusiness}
              onProceedToCampaign={() => setActiveRoute('create')}
            />
          )}

          {activeRoute === 'create' && (
            <CampaignCreatorView
              business={business}
              health={health}
              onEditBusiness={() => setActiveRoute('onboarding')}
              onCampaignGenerated={handleCampaignGenerated}
            />
          )}

          {activeRoute === 'campaigns' && (
            <CampaignWorkspaceView
              business={business}
              campaigns={allCampaigns}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              onPatchCampaign={handlePatchCampaign}
              onTransitionStatus={handleTransitionStatus}
              onDuplicateCampaign={handleDuplicateCampaign}
              onDeleteCampaign={handleDeleteCampaign}
              onCreateNew={() => setActiveRoute('create')}
            />
          )}

          {activeRoute === 'calendar' && (
            <CalendarBoardView
              campaigns={allCampaigns}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              onOpenCampaignWorkspace={openCampaignInWorkspace}
              onPatchCampaign={handlePatchCampaign}
            />
          )}

          {activeRoute === 'integrations' && (
            <FacebookIntegrationView
              health={health}
              campaigns={allCampaigns}
              onRefreshHealth={fetchHealth}
              onOpenCampaign={openCampaignInWorkspace}
            />
          )}
        </main>
      </div>
    </div>
  );
}
