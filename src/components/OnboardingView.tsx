import { useState, useEffect } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Save } from 'lucide-react';
import {
  BRAND_TONES,
  BUSINESS_CATEGORIES,
  INDIAN_STATES,
  LANGUAGE_OPTIONS,
  type BrandTone,
  type BusinessProfile,
} from '../types/campaign';
import { SAMPLE_NASHIK_BUSINESS } from '../data/sampleNashik';

interface OnboardingViewProps {
  business: BusinessProfile;
  saving: boolean;
  isCloudSynced: boolean;
  onSaveBusiness: (updated: BusinessProfile) => Promise<void>;
  onProceedToCampaign: () => void;
}

export function OnboardingView({
  business,
  saving,
  isCloudSynced,
  onSaveBusiness,
  onProceedToCampaign,
}: OnboardingViewProps) {
  const [form, setForm] = useState<BusinessProfile>(business);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    setForm(business);
  }, [business]);

  const toggleLanguage = (lang: string) => {
    setForm((prev) => {
      const exists = prev.preferredLanguages.includes(lang);
      if (exists && prev.preferredLanguages.length === 1) return prev;
      const next = exists
        ? prev.preferredLanguages.filter((l) => l !== lang)
        : prev.preferredLanguages.length < 5
          ? [...prev.preferredLanguages, lang]
          : prev.preferredLanguages;
      return { ...prev, preferredLanguages: next };
    });
  };

  const handleLoadSample = () => {
    setForm({
      ...SAMPLE_NASHIK_BUSINESS,
      id: form.id,
      ownerId: form.ownerId,
      isSample: false,
    });
    setError(null);
    setSavedMessage('Loaded Sahyadri Scholars Academy (Nashik) sample details into the form. Click Save Business Profile to apply.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

    if (form.businessName.trim().length < 2) {
      setError('Please enter your business name (at least 2 characters).');
      return;
    }
    if (form.city.trim().length < 2) {
      setError('Please enter your city.');
      return;
    }
    if (form.targetAudience.trim().length < 2 || form.primaryOffer.trim().length < 2) {
      setError('Please describe your target audience and primary offer.');
      return;
    }

    try {
      await onSaveBusiness({
        ...form,
        isSample: false,
      });
      setSavedMessage(
        isCloudSynced
          ? 'Business profile saved to your cloud workspace. All new AI campaigns will use this context.'
          : 'Business profile saved locally in your browser. Sign in with Google anytime to sync to the cloud.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business profile.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">Business Onboarding</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Configure your Indian SMB profile
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            AdSpark AI tailors every strategy, Meta audience list, Marathi/Hinglish ad variant, and
            7-day content calendar around these business details.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Prefill Nashik Sample</span>
        </button>
      </div>

      {business.isSample && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl px-4 py-3 text-xs text-amber-900">
          <span className="font-semibold">Sample Profile Active:</span> You are currently viewing
          sample onboarding data for a coaching institute in Nashik. Edit the fields below and click{' '}
          <span className="font-semibold">Save Business Profile</span> to personalize your workspace.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {savedMessage && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{savedMessage}</span>
          </p>
          <button
            type="button"
            onClick={onProceedToCampaign}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Create Campaign</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="biz-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Business Name
            </label>
            <input
              id="biz-name"
              type="text"
              required
              maxLength={120}
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              placeholder="e.g., Sahyadri Scholars Academy"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="biz-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Business Category
            </label>
            <select
              id="biz-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            >
              {BUSINESS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="biz-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
              City
            </label>
            <input
              id="biz-city"
              type="text"
              required
              maxLength={80}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g., Nashik, Pune, Surat, Indore"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="biz-state" className="block text-xs font-semibold text-slate-700 mb-1.5">
              State / Region
            </label>
            <select
              id="biz-state"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="biz-locality" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Key Locality / Catchment Area
            </label>
            <input
              id="biz-locality"
              type="text"
              maxLength={120}
              value={form.locality}
              onChange={(e) => setForm({ ...form, locality: e.target.value })}
              placeholder="e.g., College Road & Gangapur Road"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="biz-budget" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Monthly Marketing Budget (INR ₹)
            </label>
            <input
              id="biz-budget"
              type="number"
              min={0}
              max={100000000}
              step={500}
              value={form.monthlyBudgetInr}
              onChange={(e) =>
                setForm({ ...form, monthlyBudgetInr: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>
        </div>

        <div className="space-y-5 pt-2 border-t border-slate-100">
          <div>
            <label htmlFor="biz-audience" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Target Audience
            </label>
            <textarea
              id="biz-audience"
              rows={2}
              required
              maxLength={300}
              value={form.targetAudience}
              onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
              placeholder="Who makes the buying decision? Age group, neighborhood, family context..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="biz-offer" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Core Product, Course, or Service Offer
            </label>
            <textarea
              id="biz-offer"
              rows={2}
              required
              maxLength={300}
              value={form.primaryOffer}
              onChange={(e) => setForm({ ...form, primaryOffer: e.target.value })}
              placeholder="What makes your offering stand out locally?"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
          <div>
            <label htmlFor="biz-tone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Brand Communication Tone
            </label>
            <select
              id="biz-tone"
              value={form.brandTone}
              onChange={(e) => setForm({ ...form, brandTone: e.target.value as BrandTone })}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            >
              {BRAND_TONES.map((tone) => (
                <option key={tone} value={tone}>
                  {tone}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Preferred Languages (select 1–5)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGE_OPTIONS.map((lang) => {
                const active = form.preferredLanguages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="biz-whatsapp" className="block text-xs font-semibold text-slate-700 mb-1.5">
              WhatsApp / Enquiry Phone (optional, private to your account)
            </label>
            <input
              id="biz-whatsapp"
              type="text"
              maxLength={40}
              value={form.whatsappOrPhone}
              onChange={(e) => setForm({ ...form, whatsappOrPhone: e.target.value })}
              placeholder="e.g., +91 98220 XXXXX"
              className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="biz-web" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Website or Instagram Handle (optional)
            </label>
            <input
              id="biz-web"
              type="text"
              maxLength={200}
              value={form.websiteOrInstagram}
              onChange={(e) => setForm({ ...form, websiteOrInstagram: e.target.value })}
              placeholder="e.g., @yourbusiness.in or https://..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-5 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Storage mode:{' '}
            <span className="font-medium text-slate-700">
              {isCloudSynced ? 'Firebase Firestore (private to your account)' : 'Local browser storage'}
            </span>
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Profile...' : 'Save Business Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
