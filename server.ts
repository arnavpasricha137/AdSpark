import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  buildDemoCampaign,
  type BusinessInput,
  type CampaignBriefInput,
  type GeneratedCampaignContent,
} from './server/demoGenerator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function getGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getMetaEnvStatus() {
  const requiredVars = [
    { key: 'META_APP_ID', label: 'Meta App ID', configured: Boolean(process.env.META_APP_ID?.trim()) },
    { key: 'META_PAGE_ID', label: 'Facebook Page ID', configured: Boolean(process.env.META_PAGE_ID?.trim()) },
    { key: 'META_AD_ACCOUNT_ID', label: 'Meta Ad Account ID', configured: Boolean(process.env.META_AD_ACCOUNT_ID?.trim()) },
    { key: 'META_PAGE_ACCESS_TOKEN', label: 'System User / Page Access Token', configured: Boolean(process.env.META_PAGE_ACCESS_TOKEN?.trim()) },
  ];
  const allConfigured = requiredVars.every((item) => item.configured);
  return {
    allConfigured,
    requiredVars,
    missingVars: requiredVars.filter((v) => !v.configured).map((v) => v.key),
  };
}

const campaignResponseSchema = {
  type: Type.OBJECT,
  properties: {
    strategy: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING, description: 'Clear 2-3 sentence campaign executive summary tailored to the Indian SMB.' },
        positioningAngle: { type: Type.STRING, description: 'How the business differentiates locally in its city/neighborhood.' },
        funnelPlan: { type: Type.STRING, description: 'Step-by-step Meta/WhatsApp/local funnel from awareness to enquiry.' },
        budgetSplit: { type: Type.STRING, description: 'Practical INR budget split across prospecting, retargeting, and daily pacing.' },
        kpiTargets: { type: Type.STRING, description: 'Realistic planning benchmarks (explicitly framed as estimates, never fabricated guarantees).' },
      },
      required: ['summary', 'positioningAngle', 'funnelPlan', 'budgetSplit', 'kpiTargets'],
    },
    audienceAnalysis: {
      type: Type.OBJECT,
      properties: {
        primaryPersona: { type: Type.STRING, description: 'Detailed description of the decision maker and buyer persona.' },
        demographics: { type: Type.STRING, description: 'Age range, city/radius, language habits, and active browsing times in IST.' },
        painPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '4 specific local customer objections or pain points.',
        },
        metaTargetingInterests: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '6-8 practical Meta Ads Manager interest/location targeting suggestions.',
        },
        localHooks: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3-4 neighborhood, cultural, or seasonal hooks relevant to this Indian city.',
        },
      },
      required: ['primaryPersona', 'demographics', 'painPoints', 'metaTargetingInterests', 'localHooks'],
    },
    facebookAds: {
      type: Type.ARRAY,
      description: 'Exactly 3 distinct Facebook/Instagram Ad copy variants (Direct Offer, Story/Problem-Solution, Warm Retargeting).',
      items: {
        type: Type.OBJECT,
        properties: {
          variantName: { type: Type.STRING },
          primaryText: { type: Type.STRING },
          headline: { type: Type.STRING },
          description: { type: Type.STRING },
          cta: { type: Type.STRING },
          creativeBrief: { type: Type.STRING },
        },
        required: ['variantName', 'primaryText', 'headline', 'description', 'cta', 'creativeBrief'],
      },
    },
    socialCaptions: {
      type: Type.ARRAY,
      description: 'Exactly 3 ready-to-post social captions: Instagram Feed/Reel, Facebook Local Page, and WhatsApp Broadcast/Status.',
      items: {
        type: Type.OBJECT,
        properties: {
          platform: { type: Type.STRING },
          tone: { type: Type.STRING },
          caption: { type: Type.STRING },
          firstComment: { type: Type.STRING },
        },
        required: ['platform', 'tone', 'caption', 'firstComment'],
      },
    },
    hashtags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '12-16 relevant local city + Indian industry hashtags starting with #.',
    },
    contentCalendar: {
      type: Type.ARRAY,
      description: 'Exactly 7 daily entries (Day 1 to Day 7) for a practical 7-day local content calendar with IST posting times.',
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.STRING },
          theme: { type: Type.STRING },
          format: { type: Type.STRING },
          bestTimeIst: { type: Type.STRING },
          hook: { type: Type.STRING },
          captionIdea: { type: Type.STRING },
          cta: { type: Type.STRING },
        },
        required: ['day', 'theme', 'format', 'bestTimeIst', 'hook', 'captionIdea', 'cta'],
      },
    },
  },
  required: [
    'strategy',
    'audienceAnalysis',
    'facebookAds',
    'socialCaptions',
    'hashtags',
    'contentCalendar',
  ],
};

function sanitizeString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : fallback;
  return str.slice(0, maxLen);
}

function validateInputs(body: unknown): { business: BusinessInput; brief: CampaignBriefInput; useDemoMode: boolean } | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as Record<string, unknown>;
  const b = raw.business as Record<string, unknown> | undefined;
  const c = raw.brief as Record<string, unknown> | undefined;
  if (!b || !c) return null;

  const business: BusinessInput = {
    businessName: sanitizeString(b.businessName, 120),
    category: sanitizeString(b.category, 80, 'Local Business'),
    city: sanitizeString(b.city, 80, 'Nashik'),
    state: sanitizeString(b.state, 80, 'Maharashtra'),
    locality: sanitizeString(b.locality, 120, ''),
    targetAudience: sanitizeString(b.targetAudience, 300, 'Local customers'),
    primaryOffer: sanitizeString(b.primaryOffer, 300, 'Core service'),
    monthlyBudgetInr: Math.max(0, Math.min(100000000, Number(b.monthlyBudgetInr) || 15000)),
    preferredLanguages: Array.isArray(b.preferredLanguages)
      ? b.preferredLanguages.slice(0, 5).map((l) => sanitizeString(l, 40)).filter(Boolean)
      : ['English'],
    brandTone: sanitizeString(b.brandTone, 60, 'Trustworthy & Academic'),
    whatsappOrPhone: sanitizeString(b.whatsappOrPhone, 40, ''),
    websiteOrInstagram: sanitizeString(b.websiteOrInstagram, 200, ''),
  };

  const brief: CampaignBriefInput = {
    title: sanitizeString(c.title, 140),
    objective: sanitizeString(c.objective, 80, 'Lead Generation'),
    budgetInr: Math.max(500, Math.min(100000000, Number(c.budgetInr) || 10000)),
    durationDays: Math.max(1, Math.min(365, Number(c.durationDays) || 14)),
    locationFocus: sanitizeString(c.locationFocus, 140, `${business.locality || business.city}, ${business.city}`),
    languageStyle: sanitizeString(c.languageStyle, 60, 'English + Hinglish'),
    offerHighlight: sanitizeString(c.offerHighlight, 300, business.primaryOffer),
    additionalNotes: sanitizeString(c.additionalNotes, 500, ''),
  };

  if (business.businessName.length < 2 || brief.title.length < 2) {
    return null;
  }

  return {
    business,
    brief,
    useDemoMode: Boolean(raw.useDemoMode),
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function generateStructuredJson(
  prompt: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<{ text: string; modelUsed: string }> {
  const ai = getGeminiClient();
  const attempts: { model: string; useThinkingLow: boolean; timeoutMs: number }[] = [
    { model: GEMINI_MODEL, useThinkingLow: true, timeoutMs: 12000 },
    { model: GEMINI_FALLBACK_MODEL, useThinkingLow: false, timeoutMs: 25000 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema,
            ...(attempt.useThinkingLow
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        }),
        attempt.timeoutMs,
        attempt.model
      );
      const text = (response.text ?? '').trim();
      if (text) {
        return { text, modelUsed: attempt.model };
      }
      lastError = new Error('Empty response from Gemini');
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('400') || msg.includes('401') || msg.includes('403') || msg.includes('API_KEY')) {
        throw err;
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const meta = getMetaEnvStatus();
    res.json({
      ok: true,
      geminiConfigured: isGeminiConfigured(),
      geminiModel: GEMINI_MODEL,
      geminiFallbackModel: GEMINI_FALLBACK_MODEL,
      metaIntegration: {
        configured: meta.allConfigured,
        checks: meta.requiredVars,
        missingEnvVars: meta.missingVars,
        graphApiVersion: 'v21.0',
      },
      serverTime: new Date().toISOString(),
    });
  });

  app.post('/api/campaigns/generate', async (req, res) => {
    const parsed = validateInputs(req.body);
    if (!parsed) {
      return res.status(400).json({
        error: 'Please provide a valid business profile (name >= 2 chars) and campaign title.',
      });
    }

    const { business, brief, useDemoMode } = parsed;

    if (useDemoMode) {
      const demoData = buildDemoCampaign(business, brief);
      return res.json({
        mode: 'demo',
        model: 'demo-template-engine',
        data: demoData,
      });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'Gemini AI service is not configured in server secrets (GEMINI_API_KEY missing). You can enable Demo Mode to generate a tailored local preview campaign immediately.',
        code: 'AI_SERVICE_UNAVAILABLE',
        demoModeAvailable: true,
      });
    }

    const prompt = `Create a complete, practical marketing campaign plan for an Indian small business.

BUSINESS PROFILE:
- Name: ${business.businessName}
- Category: ${business.category}
- Location: ${business.locality ? `${business.locality}, ` : ''}${business.city}, ${business.state}, India
- Target Audience: ${business.targetAudience}
- Core Offering: ${business.primaryOffer}
- Typical Monthly Marketing Budget: ₹${business.monthlyBudgetInr.toLocaleString('en-IN')}
- Brand Tone: ${business.brandTone}
- Preferred Languages: ${business.preferredLanguages.join(', ')}
- Contact / WhatsApp: ${business.whatsappOrPhone || 'Not provided (use WhatsApp enquiry CTA)'}
- Website / Instagram: ${business.websiteOrInstagram || 'Not provided'}

CAMPAIGN BRIEF:
- Campaign Title: ${brief.title}
- Primary Objective: ${brief.objective}
- Campaign Budget: ₹${brief.budgetInr.toLocaleString('en-IN')}
- Duration: ${brief.durationDays} days
- Geographic Focus: ${brief.locationFocus}
- Copy Language Style: ${brief.languageStyle}
- Offer / Hook Highlight: ${brief.offerHighlight}
${brief.additionalNotes ? `- Operator Notes: ${brief.additionalNotes}` : ''}

REQUIREMENTS:
- Ground every recommendation in realistic Indian Tier-1/Tier-2/Tier-3 local marketing practices (Meta Lead Forms, Click-to-WhatsApp ads, Instagram Reels, local landmark hooks, IST posting times, INR budgeting).
- Match the requested Copy Language Style (${brief.languageStyle}) naturally while keeping strategy labels clear in English.
- Never fabricate guaranteed ROAS, fake testimonials, or fake past ad results. Frame KPI targets strictly as planning benchmarks.
- Keep Facebook ad headlines punchy (under 50 characters where possible) and primary text scannable for Indian mobile feeds.
- Provide exactly 3 Facebook ad variants, 3 social captions (Instagram, Facebook, WhatsApp), 12-16 hashtags, and a 7-day content calendar (Day 1 through Day 7).`;

    try {
      const { text: rawText, modelUsed } = await generateStructuredJson(
        prompt,
        'You are AdSpark AI, a senior performance marketing strategist specializing in Indian small and medium businesses (coaching institutes, clinics, salons, local retail, cafes, real estate). You produce concise, high-converting, culturally grounded Meta Ads and social content plans in strict JSON.',
        campaignResponseSchema
      );

      const generated = JSON.parse(rawText) as GeneratedCampaignContent;
      return res.json({
        mode: 'gemini',
        model: modelUsed,
        data: generated,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const isQuota = message.includes('429') || message.includes('RESOURCE_EXHAUSTED');
      const isAuth = message.includes('403') || message.includes('401') || message.includes('API_KEY');
      return res.status(isQuota ? 429 : isAuth ? 403 : 503).json({
        error: isQuota
          ? 'Gemini API rate limit or quota reached. Please wait a moment or use Demo Mode to continue testing.'
          : isAuth
            ? 'Gemini API key authentication failed on the server. Check your server secret configuration or use Demo Mode.'
            : 'Gemini AI service is temporarily unreachable. You can retry or switch to Demo Mode.',
        code: isQuota ? 'QUOTA_EXHAUSTED' : isAuth ? 'API_KEY_INVALID' : 'UPSTREAM_UNAVAILABLE',
        demoModeAvailable: true,
      });
    }
  });

  app.post('/api/campaigns/regenerate-section', async (req, res) => {
    const body = req.body as {
      section?: string;
      business?: BusinessInput;
      brief?: CampaignBriefInput;
      useDemoMode?: boolean;
      refinementNote?: string;
    };

    const allowedSections = ['facebookAds', 'socialCaptions', 'hashtags', 'contentCalendar'] as const;
    type SectionKey = (typeof allowedSections)[number];

    if (!body?.section || !allowedSections.includes(body.section as SectionKey)) {
      return res.status(400).json({ error: 'Invalid section specified for regeneration.' });
    }

    const parsed = validateInputs({
      business: body.business,
      brief: body.brief,
      useDemoMode: body.useDemoMode,
    });
    if (!parsed) {
      return res.status(400).json({ error: 'Valid business profile and campaign brief are required.' });
    }

    const section = body.section as SectionKey;
    const { business, brief, useDemoMode } = parsed;
    const refinementNote = sanitizeString(body.refinementNote, 300, '');

    if (useDemoMode) {
      const demo = buildDemoCampaign(business, brief);
      return res.json({
        mode: 'demo',
        section,
        data: demo[section],
      });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'Gemini AI service is unavailable (GEMINI_API_KEY not set). Switch to Demo Mode to refresh this section.',
        code: 'AI_SERVICE_UNAVAILABLE',
        demoModeAvailable: true,
      });
    }

    const sectionSchemas = {
      facebookAds: {
        type: Type.OBJECT,
        properties: { items: campaignResponseSchema.properties.facebookAds },
        required: ['items'],
      },
      socialCaptions: {
        type: Type.OBJECT,
        properties: { items: campaignResponseSchema.properties.socialCaptions },
        required: ['items'],
      },
      hashtags: {
        type: Type.OBJECT,
        properties: { items: campaignResponseSchema.properties.hashtags },
        required: ['items'],
      },
      contentCalendar: {
        type: Type.OBJECT,
        properties: { items: campaignResponseSchema.properties.contentCalendar },
        required: ['items'],
      },
    };

    try {
      const { text: rawText } = await generateStructuredJson(
        `Regenerate ONLY the "${section}" section for this Indian SMB marketing campaign with fresh angles.
Business: ${business.businessName} (${business.category}) in ${business.locality ? `${business.locality}, ` : ''}${business.city}, ${business.state}.
Campaign: ${brief.title} | Objective: ${brief.objective} | Offer: ${brief.offerHighlight} | Language: ${brief.languageStyle} | Budget: ₹${brief.budgetInr}.
${refinementNote ? `Specific user refinement request: ${refinementNote}` : 'Produce fresh, sharper variations distinct from generic templates.'}`,
        'You are AdSpark AI. Return strictly valid JSON matching the requested schema for Indian local business marketing.',
        sectionSchemas[section]
      );

      const parsedJson = JSON.parse(rawText) as { items?: unknown };
      if (!parsedJson.items) {
        return res.status(502).json({
          error: 'Could not parse regenerated section from Gemini. Please retry or use Demo Mode.',
          demoModeAvailable: true,
        });
      }

      return res.json({
        mode: 'gemini',
        section,
        data: parsedJson.items,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return res.status(503).json({
        error: msg.includes('429')
          ? 'Gemini quota reached. Wait briefly or switch to Demo Mode.'
          : 'Unable to regenerate right now via Gemini. You can retry or switch to Demo Mode.',
        demoModeAvailable: true,
      });
    }
  });

  app.post('/api/integrations/meta/verify', async (_req, res) => {
    const meta = getMetaEnvStatus();
    if (!meta.allConfigured) {
      return res.json({
        connected: false,
        status: 'not_configured',
        checkedAt: new Date().toISOString(),
        missingEnvVars: meta.missingVars,
        message:
          'Meta Marketing API credentials are not configured in server environment variables. Direct Facebook publishing and live ad insights are disabled; no publishing or analytics are simulated.',
      });
    }

    try {
      const token = process.env.META_PAGE_ACCESS_TOKEN!.trim();
      const pageId = process.env.META_PAGE_ID!.trim();
      const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}?fields=id,name&access_token=${encodeURIComponent(token)}`;
      const graphRes = await fetch(graphUrl);
      const graphJson = (await graphRes.json()) as { id?: string; name?: string; error?: { message?: string } };

      if (!graphRes.ok || graphJson.error) {
        return res.status(502).json({
          connected: false,
          status: 'auth_error',
          checkedAt: new Date().toISOString(),
          message: graphJson.error?.message || 'Meta Graph API rejected the configured Page Access Token.',
        });
      }

      return res.json({
        connected: true,
        status: 'connected',
        checkedAt: new Date().toISOString(),
        pageName: graphJson.name || 'Connected Facebook Page',
        pageId: graphJson.id || pageId,
        message: 'Verified connection with Meta Graph API v21.0.',
      });
    } catch {
      return res.status(502).json({
        connected: false,
        status: 'network_error',
        checkedAt: new Date().toISOString(),
        message: 'Could not reach Meta Graph API (graph.facebook.com) from this server.',
      });
    }
  });

  app.post('/api/integrations/meta/publish', (_req, res) => {
    const meta = getMetaEnvStatus();
    if (!meta.allConfigured) {
      return res.status(501).json({
        published: false,
        status: 'not_configured',
        missingEnvVars: meta.missingVars,
        message:
          'Direct Facebook publishing is unavailable because Meta Marketing API credentials are not configured. Copy or export your approved ad kit to Meta Ads Manager, then mark the campaign as Published manually.',
      });
    }

    return res.status(501).json({
      published: false,
      status: 'review_required',
      message:
        'Live Meta Ads Manager campaign creation requires verified App Review permissions (ads_management, pages_manage_posts). Export your approved campaign pack to publish via Meta Ads Manager.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AdSpark AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AdSpark AI server:', err);
  process.exit(1);
});
