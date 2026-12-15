import type {
  BrandTone,
  BusinessProfile,
  Campaign,
  CampaignObjective,
  CampaignStatus,
  GenerationMode,
} from '../types/campaign';
import { BRAND_TONES, CAMPAIGN_OBJECTIVES } from '../types/campaign';

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function sanitizeId(input: string, fallbackPrefix = 'doc'): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (cleaned.length >= 1 && ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function clampText(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, maxLen);
}

export function ensureMinText(val: unknown, minLen: number, maxLen: number, fallback: string): string {
  const trimmed = clampText(val, maxLen, fallback);
  return trimmed.length >= minLen ? trimmed : fallback.slice(0, maxLen);
}

export function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function clampStringList(
  list: unknown,
  minItems: number,
  maxItems: number,
  maxItemLen: number,
  fallbackItem: string
): string[] {
  const arr = Array.isArray(list)
    ? list
        .map((item) => clampText(item, maxItemLen))
        .filter((item) => item.length > 0)
        .slice(0, maxItems)
    : [];
  if (arr.length < minItems) {
    arr.push(fallbackItem.slice(0, maxItemLen));
  }
  return arr;
}

export function sanitizeBusinessForFirestore(profile: BusinessProfile, ownerId: string) {
  const brandTone: BrandTone = BRAND_TONES.includes(profile.brandTone)
    ? profile.brandTone
    : 'Trustworthy & Academic';

  return {
    ownerId: sanitizeId(ownerId, 'user'),
    businessName: ensureMinText(profile.businessName, 2, 120, 'My Local Business'),
    category: ensureMinText(profile.category, 2, 80, 'Coaching & Education'),
    city: ensureMinText(profile.city, 2, 80, 'Nashik'),
    state: ensureMinText(profile.state, 2, 80, 'Maharashtra'),
    locality: clampText(profile.locality, 120, ''),
    targetAudience: ensureMinText(profile.targetAudience, 2, 300, 'Local customers and families'),
    primaryOffer: ensureMinText(profile.primaryOffer, 2, 300, 'Core services and packages'),
    monthlyBudgetInr: clampNumber(profile.monthlyBudgetInr, 0, 100000000, 15000),
    preferredLanguages: clampStringList(profile.preferredLanguages, 1, 5, 40, 'English'),
    brandTone,
    whatsappOrPhone: clampText(profile.whatsappOrPhone, 40, ''),
    websiteOrInstagram: clampText(profile.websiteOrInstagram, 200, ''),
  };
}

export function sanitizeCampaignForFirestore(campaign: Campaign, ownerId: string, businessId: string) {
  const objective: CampaignObjective = CAMPAIGN_OBJECTIVES.includes(campaign.objective)
    ? campaign.objective
    : 'Lead Generation';
  const status: CampaignStatus = ['draft', 'approved', 'published'].includes(campaign.status)
    ? campaign.status
    : 'draft';
  const generationMode: GenerationMode = ['gemini', 'demo', 'sample'].includes(campaign.generationMode)
    ? campaign.generationMode
    : 'gemini';

  const facebookAds = (Array.isArray(campaign.facebookAds) ? campaign.facebookAds : [])
    .slice(0, 5)
    .map((ad, idx) => ({
      variantName: ensureMinText(ad?.variantName, 1, 120, `Variant ${idx + 1}`),
      primaryText: ensureMinText(ad?.primaryText, 1, 2000, 'Campaign ad primary copy'),
      headline: ensureMinText(ad?.headline, 1, 140, 'Special Local Offer'),
      description: clampText(ad?.description, 240, ''),
      cta: ensureMinText(ad?.cta, 1, 60, 'Send WhatsApp Message'),
      creativeBrief: clampText(ad?.creativeBrief, 600, ''),
    }));

  if (facebookAds.length === 0) {
    facebookAds.push({
      variantName: 'Variant A',
      primaryText: 'Discover our local offer today.',
      headline: 'Local Offer',
      description: 'Message us on WhatsApp.',
      cta: 'Send WhatsApp Message',
      creativeBrief: 'Clean photo of business storefront.',
    });
  }

  const socialCaptions = (Array.isArray(campaign.socialCaptions) ? campaign.socialCaptions : [])
    .slice(0, 5)
    .map((item, idx) => ({
      platform: ensureMinText(item?.platform, 1, 80, `Channel ${idx + 1}`),
      tone: ensureMinText(item?.tone, 1, 80, 'Local & Clear'),
      caption: ensureMinText(item?.caption, 1, 2000, 'Local update caption'),
      firstComment: clampText(item?.firstComment, 500, ''),
    }));

  if (socialCaptions.length === 0) {
    socialCaptions.push({
      platform: 'Instagram Feed',
      tone: 'Warm & Local',
      caption: 'Visit us this week for our latest campaign offer.',
      firstComment: 'DM us for location details.',
    });
  }

  const contentCalendar = (Array.isArray(campaign.contentCalendar) ? campaign.contentCalendar : [])
    .slice(0, 14)
    .map((day, idx) => ({
      day: ensureMinText(day?.day, 1, 60, `Day ${idx + 1}`),
      theme: ensureMinText(day?.theme, 1, 160, 'Campaign Highlight'),
      format: ensureMinText(day?.format, 1, 100, 'Reel / Post'),
      bestTimeIst: ensureMinText(day?.bestTimeIst, 1, 60, '7:30 PM IST'),
      hook: ensureMinText(day?.hook, 1, 400, 'Local audience hook'),
      captionIdea: ensureMinText(day?.captionIdea, 1, 1000, 'Share campaign offer details'),
      cta: ensureMinText(day?.cta, 1, 200, 'Send WhatsApp Message'),
    }));

  if (contentCalendar.length === 0) {
    contentCalendar.push({
      day: 'Day 1',
      theme: 'Launch Post',
      format: 'Instagram Reel',
      bestTimeIst: '7:30 PM IST',
      hook: 'Announcing our new local campaign.',
      captionIdea: 'Share your core offer and location.',
      cta: 'Send WhatsApp Message',
    });
  }

  return {
    ownerId: sanitizeId(ownerId, 'user'),
    businessId: sanitizeId(businessId, 'biz'),
    title: ensureMinText(campaign.title, 2, 140, 'Untitled Campaign'),
    objective,
    status,
    generationMode,
    isSample: Boolean(campaign.isSample),
    budgetInr: clampNumber(campaign.budgetInr, 0, 100000000, 10000),
    durationDays: clampNumber(campaign.durationDays, 1, 365, 14),
    locationFocus: ensureMinText(campaign.locationFocus, 2, 140, 'Local Area'),
    languageStyle: ensureMinText(campaign.languageStyle, 2, 60, 'English + Hinglish'),
    offerHighlight: ensureMinText(campaign.offerHighlight, 2, 300, 'Introductory offer'),
    strategy: {
      summary: ensureMinText(campaign.strategy?.summary, 1, 2000, 'Campaign strategy summary.'),
      positioningAngle: ensureMinText(campaign.strategy?.positioningAngle, 1, 1000, 'Local trust positioning.'),
      funnelPlan: ensureMinText(campaign.strategy?.funnelPlan, 1, 2000, 'Awareness to WhatsApp enquiry funnel.'),
      budgetSplit: ensureMinText(campaign.strategy?.budgetSplit, 1, 1000, 'Prospecting and retargeting split.'),
      kpiTargets: ensureMinText(campaign.strategy?.kpiTargets, 1, 1000, 'Planning benchmarks only.'),
    },
    audienceAnalysis: {
      primaryPersona: ensureMinText(campaign.audienceAnalysis?.primaryPersona, 1, 1000, 'Local buyers.'),
      demographics: ensureMinText(campaign.audienceAnalysis?.demographics, 1, 1000, 'Local city radius.'),
      painPoints: clampStringList(campaign.audienceAnalysis?.painPoints, 1, 12, 280, 'Finding reliable local service'),
      metaTargetingInterests: clampStringList(
        campaign.audienceAnalysis?.metaTargetingInterests,
        1,
        15,
        120,
        'Local Services'
      ),
      localHooks: clampStringList(campaign.audienceAnalysis?.localHooks, 1, 12, 280, 'Neighborhood trust hook'),
    },
    facebookAds,
    socialCaptions,
    hashtags: clampStringList(campaign.hashtags, 1, 30, 80, '#LocalIndia'),
    contentCalendar,
    operatorNotes: clampText(campaign.operatorNotes, 2000, ''),
    externalPublishNote: clampText(campaign.externalPublishNote, 500, ''),
  };
}

export type CampaignDraftPatch = Partial<
  Pick<
    Campaign,
    | 'title'
    | 'objective'
    | 'budgetInr'
    | 'durationDays'
    | 'locationFocus'
    | 'languageStyle'
    | 'offerHighlight'
    | 'strategy'
    | 'audienceAnalysis'
    | 'facebookAds'
    | 'socialCaptions'
    | 'hashtags'
    | 'contentCalendar'
    | 'operatorNotes'
  >
>;

export function sanitizeCampaignPatchForFirestore(
  patch: CampaignDraftPatch
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};

  if (patch.title !== undefined) {
    clean.title = ensureMinText(patch.title, 2, 140, 'Untitled Campaign');
  }
  if (patch.objective !== undefined) {
    clean.objective = CAMPAIGN_OBJECTIVES.includes(patch.objective)
      ? patch.objective
      : 'Lead Generation';
  }
  if (patch.budgetInr !== undefined) {
    clean.budgetInr = clampNumber(patch.budgetInr, 0, 100000000, 10000);
  }
  if (patch.durationDays !== undefined) {
    clean.durationDays = clampNumber(patch.durationDays, 1, 365, 14);
  }
  if (patch.locationFocus !== undefined) {
    clean.locationFocus = ensureMinText(patch.locationFocus, 2, 140, 'Local Area');
  }
  if (patch.languageStyle !== undefined) {
    clean.languageStyle = ensureMinText(patch.languageStyle, 2, 60, 'English + Hinglish');
  }
  if (patch.offerHighlight !== undefined) {
    clean.offerHighlight = ensureMinText(patch.offerHighlight, 2, 300, 'Introductory offer');
  }
  if (patch.strategy !== undefined) {
    clean.strategy = {
      summary: ensureMinText(patch.strategy.summary, 1, 2000, 'Campaign strategy summary.'),
      positioningAngle: ensureMinText(
        patch.strategy.positioningAngle,
        1,
        1000,
        'Local trust positioning.'
      ),
      funnelPlan: ensureMinText(
        patch.strategy.funnelPlan,
        1,
        2000,
        'Awareness to WhatsApp enquiry funnel.'
      ),
      budgetSplit: ensureMinText(
        patch.strategy.budgetSplit,
        1,
        1000,
        'Prospecting and retargeting split.'
      ),
      kpiTargets: ensureMinText(patch.strategy.kpiTargets, 1, 1000, 'Planning benchmarks only.'),
    };
  }
  if (patch.audienceAnalysis !== undefined) {
    clean.audienceAnalysis = {
      primaryPersona: ensureMinText(patch.audienceAnalysis.primaryPersona, 1, 1000, 'Local buyers.'),
      demographics: ensureMinText(
        patch.audienceAnalysis.demographics,
        1,
        1000,
        'Local city radius.'
      ),
      painPoints: clampStringList(
        patch.audienceAnalysis.painPoints,
        1,
        12,
        280,
        'Finding reliable local service'
      ),
      metaTargetingInterests: clampStringList(
        patch.audienceAnalysis.metaTargetingInterests,
        1,
        15,
        120,
        'Local Services'
      ),
      localHooks: clampStringList(
        patch.audienceAnalysis.localHooks,
        1,
        12,
        280,
        'Neighborhood trust hook'
      ),
    };
  }
  if (patch.facebookAds !== undefined) {
    const ads = (Array.isArray(patch.facebookAds) ? patch.facebookAds : [])
      .slice(0, 5)
      .map((ad, idx) => ({
        variantName: ensureMinText(ad?.variantName, 1, 120, `Variant ${idx + 1}`),
        primaryText: ensureMinText(ad?.primaryText, 1, 2000, 'Campaign ad primary copy'),
        headline: ensureMinText(ad?.headline, 1, 140, 'Special Local Offer'),
        description: clampText(ad?.description, 240, ''),
        cta: ensureMinText(ad?.cta, 1, 60, 'Send WhatsApp Message'),
        creativeBrief: clampText(ad?.creativeBrief, 600, ''),
      }));
    if (ads.length === 0) {
      ads.push({
        variantName: 'Variant A',
        primaryText: 'Discover our local offer today.',
        headline: 'Local Offer',
        description: 'Message us on WhatsApp.',
        cta: 'Send WhatsApp Message',
        creativeBrief: 'Clean photo of business storefront.',
      });
    }
    clean.facebookAds = ads;
  }
  if (patch.socialCaptions !== undefined) {
    const captions = (Array.isArray(patch.socialCaptions) ? patch.socialCaptions : [])
      .slice(0, 5)
      .map((item, idx) => ({
        platform: ensureMinText(item?.platform, 1, 80, `Channel ${idx + 1}`),
        tone: ensureMinText(item?.tone, 1, 80, 'Local & Clear'),
        caption: ensureMinText(item?.caption, 1, 2000, 'Local update caption'),
        firstComment: clampText(item?.firstComment, 500, ''),
      }));
    if (captions.length === 0) {
      captions.push({
        platform: 'Instagram Feed',
        tone: 'Warm & Local',
        caption: 'Visit us this week for our latest campaign offer.',
        firstComment: 'DM us for location details.',
      });
    }
    clean.socialCaptions = captions;
  }
  if (patch.hashtags !== undefined) {
    clean.hashtags = clampStringList(patch.hashtags, 1, 30, 80, '#LocalIndia');
  }
  if (patch.contentCalendar !== undefined) {
    const days = (Array.isArray(patch.contentCalendar) ? patch.contentCalendar : [])
      .slice(0, 14)
      .map((day, idx) => ({
        day: ensureMinText(day?.day, 1, 60, `Day ${idx + 1}`),
        theme: ensureMinText(day?.theme, 1, 160, 'Campaign Highlight'),
        format: ensureMinText(day?.format, 1, 100, 'Reel / Post'),
        bestTimeIst: ensureMinText(day?.bestTimeIst, 1, 60, '7:30 PM IST'),
        hook: ensureMinText(day?.hook, 1, 400, 'Local audience hook'),
        captionIdea: ensureMinText(day?.captionIdea, 1, 1000, 'Share campaign offer details'),
        cta: ensureMinText(day?.cta, 1, 200, 'Send WhatsApp Message'),
      }));
    if (days.length === 0) {
      days.push({
        day: 'Day 1',
        theme: 'Launch Post',
        format: 'Instagram Reel',
        bestTimeIst: '7:30 PM IST',
        hook: 'Announcing our new local campaign.',
        captionIdea: 'Share your core offer and location.',
        cta: 'Send WhatsApp Message',
      });
    }
    clean.contentCalendar = days;
  }
  if (patch.operatorNotes !== undefined) {
    clean.operatorNotes = clampText(patch.operatorNotes, 2000, '');
  }

  return clean;
}
