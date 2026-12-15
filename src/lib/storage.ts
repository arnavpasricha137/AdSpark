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
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { BusinessProfile, Campaign, CampaignStatus } from '../types/campaign';
import {
  sanitizeBusinessForFirestore,
  sanitizeCampaignForFirestore,
  sanitizeCampaignPatchForFirestore,
  sanitizeId,
  type CampaignDraftPatch,
} from './validation';

const LOCAL_BUSINESS_KEY = 'adspark_local_business_v1';
const LOCAL_CAMPAIGNS_KEY = 'adspark_local_campaigns_v1';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function loadLocalBusiness(): BusinessProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_BUSINESS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BusinessProfile;
  } catch {
    return null;
  }
}

export function saveLocalBusiness(profile: BusinessProfile): BusinessProfile {
  const next: BusinessProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
    createdAt: profile.createdAt || new Date().toISOString(),
  };
  try {
    localStorage.setItem(LOCAL_BUSINESS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadLocalCampaigns(): Campaign[] {
  try {
    const raw = localStorage.getItem(LOCAL_CAMPAIGNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Campaign[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCampaigns(campaigns: Campaign[]): void {
  try {
    localStorage.setItem(LOCAL_CAMPAIGNS_KEY, JSON.stringify(campaigns));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchUserBusinessFromCloud(uid: string): Promise<BusinessProfile | null> {
  const bizId = sanitizeId(uid, 'biz');
  const path = `businesses/${bizId}`;
  try {
    const snap = await getDoc(doc(db, 'businesses', bizId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      ownerId: String(data.ownerId || uid),
      businessName: String(data.businessName || ''),
      category: String(data.category || ''),
      city: String(data.city || ''),
      state: String(data.state || ''),
      locality: String(data.locality || ''),
      targetAudience: String(data.targetAudience || ''),
      primaryOffer: String(data.primaryOffer || ''),
      monthlyBudgetInr: Number(data.monthlyBudgetInr || 0),
      preferredLanguages: Array.isArray(data.preferredLanguages) ? data.preferredLanguages : ['English'],
      brandTone: data.brandTone || 'Trustworthy & Academic',
      whatsappOrPhone: String(data.whatsappOrPhone || ''),
      websiteOrInstagram: String(data.websiteOrInstagram || ''),
      createdAt: timestampToIso(data.createdAt),
      updatedAt: timestampToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserBusinessInCloud(
  uid: string,
  profile: BusinessProfile
): Promise<BusinessProfile> {
  const bizId = sanitizeId(uid, 'biz');
  const docRef = doc(db, 'businesses', bizId);
  const path = `businesses/${bizId}`;
  const clean = sanitizeBusinessForFirestore(profile, uid);

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, {
        businessName: clean.businessName,
        category: clean.category,
        city: clean.city,
        state: clean.state,
        locality: clean.locality,
        targetAudience: clean.targetAudience,
        primaryOffer: clean.primaryOffer,
        monthlyBudgetInr: clean.monthlyBudgetInr,
        preferredLanguages: clean.preferredLanguages,
        brandTone: clean.brandTone,
        whatsappOrPhone: clean.whatsappOrPhone,
        websiteOrInstagram: clean.websiteOrInstagram,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const now = new Date().toISOString();
    return {
      id: bizId,
      ...clean,
      createdAt: profile.createdAt || now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserCampaignsFromCloud(uid: string): Promise<Campaign[]> {
  const path = 'campaigns';
  try {
    const q = query(collection(db, 'campaigns'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const results: Campaign[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId || uid),
        businessId: String(d.businessId || uid),
        title: String(d.title || 'Untitled Campaign'),
        objective: d.objective || 'Lead Generation',
        status: d.status || 'draft',
        generationMode: d.generationMode || 'gemini',
        isSample: Boolean(d.isSample),
        budgetInr: Number(d.budgetInr || 0),
        durationDays: Number(d.durationDays || 14),
        locationFocus: String(d.locationFocus || ''),
        languageStyle: String(d.languageStyle || 'English'),
        offerHighlight: String(d.offerHighlight || ''),
        strategy: d.strategy,
        audienceAnalysis: d.audienceAnalysis,
        facebookAds: Array.isArray(d.facebookAds) ? d.facebookAds : [],
        socialCaptions: Array.isArray(d.socialCaptions) ? d.socialCaptions : [],
        hashtags: Array.isArray(d.hashtags) ? d.hashtags : [],
        contentCalendar: Array.isArray(d.contentCalendar) ? d.contentCalendar : [],
        operatorNotes: String(d.operatorNotes || ''),
        externalPublishNote: String(d.externalPublishNote || ''),
        createdAt: timestampToIso(d.createdAt),
        updatedAt: timestampToIso(d.updatedAt),
      };
    });

    return results.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCampaignInCloud(
  uid: string,
  businessId: string,
  campaign: Campaign
): Promise<Campaign> {
  const campaignId = sanitizeId(campaign.id, 'camp');
  const path = `campaigns/${campaignId}`;
  const clean = sanitizeCampaignForFirestore({ ...campaign, status: 'draft' }, uid, businessId);

  try {
    await setDoc(doc(db, 'campaigns', campaignId), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      id: campaignId,
      ...clean,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCampaignDraftInCloud(
  uid: string,
  businessId: string,
  campaign: Campaign
): Promise<Campaign> {
  const campaignId = sanitizeId(campaign.id, 'camp');
  const path = `campaigns/${campaignId}`;
  const clean = sanitizeCampaignForFirestore({ ...campaign, status: 'draft' }, uid, businessId);

  try {
    await updateDoc(doc(db, 'campaigns', campaignId), {
      title: clean.title,
      objective: clean.objective,
      budgetInr: clean.budgetInr,
      durationDays: clean.durationDays,
      locationFocus: clean.locationFocus,
      languageStyle: clean.languageStyle,
      offerHighlight: clean.offerHighlight,
      strategy: clean.strategy,
      audienceAnalysis: clean.audienceAnalysis,
      facebookAds: clean.facebookAds,
      socialCaptions: clean.socialCaptions,
      hashtags: clean.hashtags,
      contentCalendar: clean.contentCalendar,
      operatorNotes: clean.operatorNotes,
      updatedAt: serverTimestamp(),
    });

    return {
      ...campaign,
      ...clean,
      id: campaignId,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function patchCampaignDraftInCloud(
  campaignId: string,
  patch: CampaignDraftPatch
): Promise<CampaignDraftPatch & { updatedAt: string }> {
  const safeId = sanitizeId(campaignId, 'camp');
  const path = `campaigns/${safeId}`;
  const cleanPatch = sanitizeCampaignPatchForFirestore(patch);

  if (Object.keys(cleanPatch).length === 0) {
    return { updatedAt: new Date().toISOString() };
  }

  try {
    await updateDoc(doc(db, 'campaigns', safeId), {
      ...cleanPatch,
      updatedAt: serverTimestamp(),
    });

    return {
      ...(cleanPatch as CampaignDraftPatch),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function transitionCampaignStatusInCloud(
  campaignId: string,
  nextStatus: CampaignStatus,
  options?: { operatorNotes?: string; externalPublishNote?: string }
): Promise<void> {
  const safeId = sanitizeId(campaignId, 'camp');
  const path = `campaigns/${safeId}`;
  try {
    if (nextStatus === 'published') {
      await updateDoc(doc(db, 'campaigns', safeId), {
        status: 'published',
        externalPublishNote: (options?.externalPublishNote ?? '').trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'campaigns', safeId), {
        status: nextStatus,
        operatorNotes: (options?.operatorNotes ?? '').trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampaignInCloud(campaignId: string): Promise<void> {
  const safeId = sanitizeId(campaignId, 'camp');
  const path = `campaigns/${safeId}`;
  try {
    await deleteDoc(doc(db, 'campaigns', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
