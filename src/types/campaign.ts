export type CampaignStatus = 'draft' | 'approved' | 'published';

export type GenerationMode = 'gemini' | 'demo' | 'sample';

export type BrandTone =
  | 'Trustworthy & Academic'
  | 'Warm & Local'
  | 'Energetic & Youthful'
  | 'Premium & Modern'
  | 'Direct & Offer-Led';

export type CampaignObjective =
  | 'Lead Generation'
  | 'Admissions & Enquiries'
  | 'Walk-in Footfall'
  | 'WhatsApp Enquiries'
  | 'Festival Offer'
  | 'Brand Awareness';

export interface BusinessProfile {
  id: string;
  ownerId: string;
  businessName: string;
  category: string;
  city: string;
  state: string;
  locality: string;
  targetAudience: string;
  primaryOffer: string;
  monthlyBudgetInr: number;
  preferredLanguages: string[];
  brandTone: BrandTone;
  whatsappOrPhone: string;
  websiteOrInstagram: string;
  createdAt?: string;
  updatedAt?: string;
  isSample?: boolean;
}

export interface CampaignStrategy {
  summary: string;
  positioningAngle: string;
  funnelPlan: string;
  budgetSplit: string;
  kpiTargets: string;
}

export interface AudienceAnalysis {
  primaryPersona: string;
  demographics: string;
  painPoints: string[];
  metaTargetingInterests: string[];
  localHooks: string[];
}

export interface FacebookAdVariant {
  variantName: string;
  primaryText: string;
  headline: string;
  description: string;
  cta: string;
  creativeBrief: string;
}

export interface SocialCaption {
  platform: string;
  tone: string;
  caption: string;
  firstComment: string;
}

export interface CalendarDay {
  day: string;
  theme: string;
  format: string;
  bestTimeIst: string;
  hook: string;
  captionIdea: string;
  cta: string;
}

export interface Campaign {
  id: string;
  ownerId: string;
  businessId: string;
  title: string;
  objective: CampaignObjective;
  status: CampaignStatus;
  generationMode: GenerationMode;
  isSample: boolean;
  budgetInr: number;
  durationDays: number;
  locationFocus: string;
  languageStyle: string;
  offerHighlight: string;
  strategy: CampaignStrategy;
  audienceAnalysis: AudienceAnalysis;
  facebookAds: FacebookAdVariant[];
  socialCaptions: SocialCaption[];
  hashtags: string[];
  contentCalendar: CalendarDay[];
  operatorNotes: string;
  externalPublishNote: string;
  previewImageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignBriefForm {
  title: string;
  objective: CampaignObjective;
  budgetInr: number;
  durationDays: number;
  locationFocus: string;
  languageStyle: string;
  offerHighlight: string;
  additionalNotes: string;
}

export interface GeminiApiErrorDetails {
  httpStatus?: number;
  model?: string;
  upstreamStatus?: string;
  sanitizedMessage?: string;
  durationMs?: number;
}

export interface ServerHealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  geminiModel: string;
  geminiFallbackModel?: string;
  metaIntegration: {
    configured: boolean;
    checks: { key: string; label: string; configured: boolean }[];
    missingEnvVars: string[];
    graphApiVersion: string;
  };
  serverTime: string;
}

export type ActiveRoute =
  | 'overview'
  | 'create'
  | 'campaigns'
  | 'calendar'
  | 'onboarding'
  | 'integrations';

export const BUSINESS_CATEGORIES = [
  'Coaching & Education',
  'Retail & Local Store',
  'Healthcare & Clinic',
  'Salon & Wellness',
  'Restaurant & Cafe',
  'Real Estate & Interiors',
  'Fitness & Yoga Studio',
  'Professional Services',
  'Home Services',
  'Other',
] as const;

export const BRAND_TONES: BrandTone[] = [
  'Trustworthy & Academic',
  'Warm & Local',
  'Energetic & Youthful',
  'Premium & Modern',
  'Direct & Offer-Led',
];

export const CAMPAIGN_OBJECTIVES: CampaignObjective[] = [
  'Admissions & Enquiries',
  'Lead Generation',
  'WhatsApp Enquiries',
  'Walk-in Footfall',
  'Festival Offer',
  'Brand Awareness',
];

export const INDIAN_STATES = [
  'Maharashtra',
  'Gujarat',
  'Karnataka',
  'Delhi NCR',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Rajasthan',
  'Madhya Pradesh',
  'West Bengal',
  'Kerala',
  'Punjab',
  'Haryana',
  'Other',
] as const;

export const LANGUAGE_OPTIONS = [
  'English',
  'Hinglish',
  'Marathi',
  'Hindi',
  'Gujarati',
  'Tamil',
  'Kannada',
  'Telugu',
  'Bengali',
] as const;
