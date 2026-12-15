import { useState } from 'react';
import { AlertCircle, ArrowRight, Building2, Loader2, Sparkles, Wand2 } from 'lucide-react';
import {
  CAMPAIGN_OBJECTIVES,
  type BusinessProfile,
  type Campaign,
  type CampaignBriefForm,
  type CampaignObjective,
  type ServerHealthStatus,
} from '../types/campaign';

interface CampaignCreatorViewProps {
  business: BusinessProfile;
  health: ServerHealthStatus | null;
  onEditBusiness: () => void;
  onCampaignGenerated: (campaign: Campaign) => Promise<void>;
}

const STARTER_BRIEFS: { label: string; brief: Partial<CampaignBriefForm> }[] = [
  {
    label: 'Coaching Scholarship Batch (Nashik)',
    brief: {
      title: 'NEET & MHT-CET 2027 Foundation Scholarship Drive',
      objective: 'Admissions & Enquiries',
      budgetInr: 15000,
      durationDays: 14,
      languageStyle: 'English + Marathi Touch',
      offerHighlight: 'Free Sunday Diagnostic Scholarship Test + Up to 40% Tuition Waiver',
    },
  },
  {
    label: 'WhatsApp Consultation Sprint',
    brief: {
      title: 'Local WhatsApp Lead Sprint',
      objective: 'WhatsApp Enquiries',
      budgetInr: 10000,
      durationDays: 10,
      languageStyle: 'English + Hinglish',
      offerHighlight: 'Free 15-Minute First Consultation & Transparent Pricing Guide',
    },
  },
  {
    label: 'Festive Walk-in Campaign',
    brief: {
      title: 'Weekend Neighborhood Walk-in Offer',
      objective: 'Walk-in Footfall',
      budgetInr: 12000,
      durationDays: 7,
      languageStyle: 'Hinglish',
      offerHighlight: '20% Introductory Festive Discount for Local Visitors This Weekend',
    },
  },
];

export function CampaignCreatorView({
  business,
  health,
  onEditBusiness,
  onCampaignGenerated,
}: CampaignCreatorViewProps) {
  const [form, setForm] = useState<CampaignBriefForm>({
    title: `${business.city} ${business.category.split('&')[0].trim()} Growth Campaign`,
    objective: 'Admissions & Enquiries',
    budgetInr: Math.min(25000, Math.max(5000, Math.round(business.monthlyBudgetInr * 0.6) || 12000)),
    durationDays: 14,
    locationFocus: `${business.locality ? `${business.locality}, ` : ''}${business.city} (8 km radius)`,
    languageStyle:
      business.preferredLanguages.length > 1
        ? `${business.preferredLanguages[0]} + ${business.preferredLanguages[1]} Touch`
        : business.preferredLanguages[0] || 'English + Hinglish',
    offerHighlight: business.primaryOffer.slice(0, 140),
    additionalNotes: '',
  });

  const [useDemoMode, setUseDemoMode] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);
  const [errorInfo, setErrorInfo] = useState<{
    message: string;
    meta?: string;
    demoAvailable: boolean;
  } | null>(null);

  const dailySpend = Math.round(form.budgetInr / Math.max(1, form.durationDays));

  const runGeneration = async (forceDemo: boolean) => {
    setErrorInfo(null);
    if (form.title.trim().length < 2) {
      setErrorInfo({ message: 'Please enter a campaign title (at least 2 characters).', demoAvailable: false });
      return;
    }
    if (form.offerHighlight.trim().length < 2) {
      setErrorInfo({ message: 'Please describe the main offer or hook for this campaign.', demoAvailable: false });
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch('/api/campaigns/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business,
          brief: form,
          useDemoMode: forceDemo,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        const details = payload?.details as
          | { httpStatus?: number; model?: string; upstreamStatus?: string; durationMs?: number }
          | undefined;
        const metaParts = [
          details?.httpStatus ? `HTTP ${details.httpStatus}` : `HTTP ${response.status}`,
          details?.upstreamStatus,
          details?.model ? `Model: ${details.model}` : undefined,
          typeof details?.durationMs === 'number' ? `${details.durationMs}ms` : undefined,
        ].filter(Boolean);

        setErrorInfo({
          message: payload?.error || `Gemini API request failed (HTTP ${response.status}).`,
          meta: metaParts.length > 0 ? metaParts.join(' · ') : undefined,
          demoAvailable: Boolean(payload?.demoModeAvailable),
        });
        return;
      }

      const now = new Date().toISOString();
      const campaign: Campaign = {
        id: `camp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ownerId: business.ownerId,
        businessId: business.id,
        title: form.title.trim(),
        objective: form.objective,
        status: 'draft',
        generationMode: payload.mode === 'demo' ? 'demo' : 'gemini',
        isSample: false,
        budgetInr: form.budgetInr,
        durationDays: form.durationDays,
        locationFocus: form.locationFocus.trim(),
        languageStyle: form.languageStyle.trim(),
        offerHighlight: form.offerHighlight.trim(),
        strategy: payload.data.strategy,
        audienceAnalysis: payload.data.audienceAnalysis,
        facebookAds: payload.data.facebookAds,
        socialCaptions: payload.data.socialCaptions,
        hashtags: payload.data.hashtags,
        contentCalendar: payload.data.contentCalendar,
        operatorNotes: form.additionalNotes.trim(),
        externalPublishNote: '',
        createdAt: now,
        updatedAt: now,
      };

      await onCampaignGenerated(campaign);
    } catch (err) {
      setErrorInfo({
        message:
          err instanceof Error
            ? `Request failed: ${err.message}`
            : 'Network error communicating with the AdSpark AI backend.',
        demoAvailable: true,
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runGeneration(useDemoMode);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">Campaign Operator</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Create a complete marketing campaign
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Generates campaign strategy, Meta targeting breakdown, 3 Facebook ad variations,
            Instagram/Facebook/WhatsApp captions, local hashtags, and a 7-day IST content calendar.
          </p>
        </div>
      </div>

      {/* Business Context Strip */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Building2 className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {business.businessName}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {business.category} · {business.locality ? `${business.locality}, ` : ''}
              {business.city}, {business.state}
              {business.isSample ? ' · Using Sample Profile' : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onEditBusiness}
          className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Edit Business Profile
        </button>
      </div>

      {/* Quick Starter Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500 mr-1">Quick brief templates:</span>
        {STARTER_BRIEFS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                ...preset.brief,
              }))
            }
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Error + Explicit Demo Mode Fallback */}
      {errorInfo && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-rose-900">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-semibold">Live Gemini Generation Failed</p>
              <p className="text-xs text-rose-800 mt-0.5 leading-relaxed break-words">
                {errorInfo.message}
              </p>
              {errorInfo.meta && (
                <p className="text-[11px] font-mono text-rose-700/90 mt-1">{errorInfo.meta}</p>
              )}
            </div>
          </div>
          {errorInfo.demoAvailable && (
            <div className="flex flex-wrap items-center gap-3 pl-6">
              <button
                type="button"
                disabled={generating}
                onClick={() => {
                  setUseDemoMode(true);
                  runGeneration(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Switch to Demo Mode & Generate Now</span>
              </button>
              <button
                type="button"
                disabled={generating}
                onClick={() => runGeneration(false)}
                className="px-3 py-2 text-xs font-medium text-rose-800 hover:text-rose-950 cursor-pointer"
              >
                Retry Live Gemini AI
              </button>
            </div>
          )}
        </div>
      )}

      {/* Campaign Creation Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="camp-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Campaign Title
            </label>
            <input
              id="camp-title"
              type="text"
              required
              maxLength={140}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., MHT-CET & NEET 2027 Early Batch Admissions"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="camp-obj" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Campaign Objective
            </label>
            <select
              id="camp-obj"
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value as CampaignObjective })}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            >
              {CAMPAIGN_OBJECTIVES.map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="camp-lang" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Copy Language Style
            </label>
            <input
              id="camp-lang"
              type="text"
              required
              maxLength={60}
              value={form.languageStyle}
              onChange={(e) => setForm({ ...form, languageStyle: e.target.value })}
              placeholder="e.g., English + Marathi Touch, Hinglish"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="camp-budget" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Planned Ad Budget (INR ₹)
            </label>
            <input
              id="camp-budget"
              type="number"
              min={500}
              max={100000000}
              step={500}
              required
              value={form.budgetInr}
              onChange={(e) =>
                setForm({ ...form, budgetInr: Math.max(500, Number(e.target.value) || 500) })
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
            <p className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
              Approx. ₹{dailySpend.toLocaleString('en-IN')}/day across {form.durationDays} days
            </p>
          </div>

          <div>
            <label htmlFor="camp-days" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Campaign Duration (Days)
            </label>
            <input
              id="camp-days"
              type="number"
              min={1}
              max={365}
              required
              value={form.durationDays}
              onChange={(e) =>
                setForm({ ...form, durationDays: Math.max(1, Math.min(365, Number(e.target.value) || 7)) })
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="camp-loc" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Geographic Targeting Focus
            </label>
            <input
              id="camp-loc"
              type="text"
              required
              maxLength={140}
              value={form.locationFocus}
              onChange={(e) => setForm({ ...form, locationFocus: e.target.value })}
              placeholder="e.g., College Road, Gangapur Road & Indira Nagar (8 km radius, Nashik)"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="camp-offer" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Core Offer / Hook Highlight
            </label>
            <textarea
              id="camp-offer"
              rows={2}
              required
              maxLength={300}
              value={form.offerHighlight}
              onChange={(e) => setForm({ ...form, offerHighlight: e.target.value })}
              placeholder="e.g., Free Diagnostic Scholarship Test + Up to 40% Tuition Fee Waiver"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="camp-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Additional Instructions (optional)
            </label>
            <textarea
              id="camp-notes"
              rows={2}
              maxLength={500}
              value={form.additionalNotes}
              onChange={(e) => setForm({ ...form, additionalNotes: e.target.value })}
              placeholder="Any specific dates, batch cap, festive angle, or things to avoid..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>
        </div>

        {/* Engine Mode Selection */}
        <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-800">Generation Mode</p>
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setUseDemoMode(false)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  !useDemoMode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live Gemini AI
              </button>
              <button
                type="button"
                onClick={() => setUseDemoMode(true)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  useDemoMode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Demo Mode
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              {useDemoMode
                ? 'Generates a tailored local campaign offline without calling the Gemini API.'
                : health && !health.geminiConfigured
                  ? 'Server Gemini key is not currently configured; Demo Mode is available.'
                  : `Calls ${health?.geminiModel || 'Gemini'} securely via the backend server API.`}
            </p>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{useDemoMode ? 'Building Demo Campaign...' : 'Generating with Gemini...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{useDemoMode ? 'Generate in Demo Mode' : 'Generate Campaign'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
