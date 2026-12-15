import { useState, useEffect } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CopyPlus,
  Download,
  Edit3,
  Hash,
  Loader2,
  Lock,
  Megaphone,
  MessageSquareText,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Target,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  CAMPAIGN_OBJECTIVES,
  type AudienceAnalysis,
  type BusinessProfile,
  type CalendarDay,
  type Campaign,
  type CampaignObjective,
  type CampaignStatus,
  type CampaignStrategy,
  type FacebookAdVariant,
  type SocialCaption,
} from '../types/campaign';
import type { CampaignDraftPatch } from '../lib/validation';
import { CopyButton } from './CopyButton';

interface CampaignWorkspaceViewProps {
  business: BusinessProfile;
  campaigns: Campaign[];
  selectedCampaignId: string;
  onSelectCampaign: (id: string) => void;
  onPatchCampaign: (campaignId: string, patch: CampaignDraftPatch) => Promise<void>;
  onTransitionStatus: (
    campaign: Campaign,
    nextStatus: CampaignStatus,
    options?: { operatorNotes?: string; externalPublishNote?: string }
  ) => Promise<void>;
  onDuplicateCampaign: (campaign: Campaign) => Promise<void>;
  onDeleteCampaign: (campaignId: string) => Promise<void>;
  onCreateNew: () => void;
}

type DetailTab = 'strategy' | 'audience' | 'ads' | 'social' | 'calendar';

interface DetailsDraft {
  title: string;
  objective: CampaignObjective;
  budgetInr: number;
  durationDays: number;
  locationFocus: string;
  languageStyle: string;
  offerHighlight: string;
}

function formatStatusLabel(status: CampaignStatus): { label: string; className: string } {
  switch (status) {
    case 'approved':
      return { label: 'Approved', className: 'text-amber-700' };
    case 'published':
      return { label: 'Published (Manual Log)', className: 'text-emerald-700' };
    default:
      return { label: 'Draft', className: 'text-slate-600' };
  }
}

function buildFullBriefText(c: Campaign, businessName: string): string {
  return [
    `ADSPARK AI CAMPAIGN BRIEF — ${c.title}`,
    `Business: ${businessName}`,
    `Status: ${c.status.toUpperCase()} | Objective: ${c.objective}`,
    `Budget: ₹${c.budgetInr.toLocaleString('en-IN')} | Duration: ${c.durationDays} days`,
    `Location Focus: ${c.locationFocus} | Language: ${c.languageStyle}`,
    `Offer Highlight: ${c.offerHighlight}`,
    c.isSample ? 'NOTE: Sample Campaign Data (Coaching Institute in Nashik)' : '',
    '',
    '=== 1. STRATEGY & MARKETING ANGLE ===',
    `Summary: ${c.strategy.summary}`,
    `Marketing Angle & Positioning: ${c.strategy.positioningAngle}`,
    `Funnel: ${c.strategy.funnelPlan}`,
    `Budget Split: ${c.strategy.budgetSplit}`,
    `Planning Benchmarks: ${c.strategy.kpiTargets}`,
    '',
    '=== 2. TARGET AUDIENCE ===',
    `Primary Persona: ${c.audienceAnalysis.primaryPersona}`,
    `Demographics: ${c.audienceAnalysis.demographics}`,
    `Pain Points:\n- ${c.audienceAnalysis.painPoints.join('\n- ')}`,
    `Meta Interests: ${c.audienceAnalysis.metaTargetingInterests.join(', ')}`,
    `Local Marketing Angles & Hooks:\n- ${c.audienceAnalysis.localHooks.join('\n- ')}`,
    '',
    '=== 3. FACEBOOK AD VARIATIONS ===',
    ...c.facebookAds.map(
      (ad, i) =>
        `\n[${i + 1}] ${ad.variantName}\nHeadline: ${ad.headline}\nDescription: ${ad.description}\nCTA Button: ${ad.cta}\nPrimary Text:\n${ad.primaryText}\nCreative Suggestion: ${ad.creativeBrief}`
    ),
    '',
    '=== 4. SOCIAL CAPTIONS ===',
    ...c.socialCaptions.map(
      (sc) => `\n[${sc.platform} — ${sc.tone}]\n${sc.caption}\nFirst Comment: ${sc.firstComment}`
    ),
    '',
    '=== 5. HASHTAGS ===',
    c.hashtags.join(' '),
    '',
    '=== 6. 7-DAY CONTENT CALENDAR ===',
    ...c.contentCalendar.map(
      (d) =>
        `${d.day} (${d.bestTimeIst}) — ${d.theme} [${d.format}]\nHook: ${d.hook}\nDirection: ${d.captionIdea}\nCTA: ${d.cta}\n`
    ),
  ]
    .filter(Boolean)
    .join('\n');
}

function normalizeHashtags(raw: string): string[] {
  const parts = raw
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((tag) => (tag.startsWith('#') ? tag : `#${tag.replace(/^#+/, '')}`))
    .slice(0, 30);
  return Array.from(new Set(parts));
}

export function CampaignWorkspaceView({
  business,
  campaigns,
  selectedCampaignId,
  onSelectCampaign,
  onPatchCampaign,
  onTransitionStatus,
  onDuplicateCampaign,
  onDeleteCampaign,
  onCreateNew,
}: CampaignWorkspaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all');
  const [activeTab, setActiveTab] = useState<DetailTab>('strategy');

  // Granular section edit states — each section edits and saves independently
  const [editingDetails, setEditingDetails] = useState<DetailsDraft | null>(null);
  const [editingStrategy, setEditingStrategy] = useState<{
    strategy: CampaignStrategy;
    operatorNotes: string;
  } | null>(null);
  const [editingAudience, setEditingAudience] = useState<AudienceAnalysis | null>(null);
  const [editingAdIndex, setEditingAdIndex] = useState<number | null>(null);
  const [editingAdDraft, setEditingAdDraft] = useState<FacebookAdVariant | null>(null);
  const [editingCaptionIndex, setEditingCaptionIndex] = useState<number | null>(null);
  const [editingCaptionDraft, setEditingCaptionDraft] = useState<SocialCaption | null>(null);
  const [editingHashtagsText, setEditingHashtagsText] = useState<string | null>(null);
  const [editingDayIndex, setEditingDayIndex] = useState<number | null>(null);
  const [editingDayDraft, setEditingDayDraft] = useState<CalendarDay | null>(null);

  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [publishNote, setPublishNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    section?: string;
    demoRetrySection?: 'facebookAds' | 'socialCaptions' | 'hashtags' | 'contentCalendar';
  } | null>(null);
  const [regenSection, setRegenSection] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const filteredCampaigns = campaigns.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.locationFocus.toLowerCase().includes(q) ||
      c.objective.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const selected =
    campaigns.find((c) => c.id === selectedCampaignId) ||
    filteredCampaigns[0] ||
    campaigns[0] ||
    null;

  const resetAllEditors = () => {
    setEditingDetails(null);
    setEditingStrategy(null);
    setEditingAudience(null);
    setEditingAdIndex(null);
    setEditingAdDraft(null);
    setEditingCaptionIndex(null);
    setEditingCaptionDraft(null);
    setEditingHashtagsText(null);
    setEditingDayIndex(null);
    setEditingDayDraft(null);
  };

  useEffect(() => {
    resetAllEditors();
    setShowPublishConfirm(false);
    setPublishNote('');
    setConfirmDeleteId(null);
    setImgFailed(false);
    setFeedback(null);
  }, [selected?.id]);

  const canEdit = Boolean(selected && !selected.isSample && selected.status === 'draft');

  // Helper to run partial patch save cleanly with error/success feedback
  const commitPatch = async (
    sectionKey: string,
    patch: CampaignDraftPatch,
    successText: string,
    onSuccess: () => void
  ) => {
    if (!selected || !canEdit) return;
    setSavingSection(sectionKey);
    setFeedback(null);
    try {
      await onPatchCampaign(selected.id, patch);
      onSuccess();
      setFeedback({ type: 'success', text: successText, section: sectionKey });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save changes. Please try again.',
        section: sectionKey,
      });
    } finally {
      setSavingSection(null);
    }
  };

  // 1. Campaign Details Save (Title, Objective, Budget, Duration, Location, Language, Offer)
  const handleSaveDetails = async () => {
    if (!editingDetails || !selected) return;
    if (editingDetails.title.trim().length < 2) {
      setFeedback({
        type: 'error',
        text: 'Campaign title must be at least 2 characters.',
        section: 'details',
      });
      return;
    }
    if (editingDetails.locationFocus.trim().length < 2) {
      setFeedback({
        type: 'error',
        text: 'Location focus must be at least 2 characters.',
        section: 'details',
      });
      return;
    }
    if (editingDetails.offerHighlight.trim().length < 2) {
      setFeedback({
        type: 'error',
        text: 'Offer highlight must be at least 2 characters.',
        section: 'details',
      });
      return;
    }

    await commitPatch(
      'details',
      {
        title: editingDetails.title.trim(),
        objective: editingDetails.objective,
        budgetInr: Math.max(0, Number(editingDetails.budgetInr) || 0),
        durationDays: Math.max(1, Math.min(365, Number(editingDetails.durationDays) || 7)),
        locationFocus: editingDetails.locationFocus.trim(),
        languageStyle: editingDetails.languageStyle.trim() || 'English',
        offerHighlight: editingDetails.offerHighlight.trim(),
      },
      'Campaign details saved. Other campaign sections remain untouched.',
      () => setEditingDetails(null)
    );
  };

  // 2. Strategy & Marketing Angle Save
  const handleSaveStrategy = async () => {
    if (!editingStrategy) return;
    const s = editingStrategy.strategy;
    if (!s.summary.trim() || !s.positioningAngle.trim() || !s.funnelPlan.trim()) {
      setFeedback({
        type: 'error',
        text: 'Summary, marketing angle, and funnel plan cannot be empty.',
        section: 'strategy',
      });
      return;
    }

    await commitPatch(
      'strategy',
      {
        strategy: {
          summary: s.summary.trim(),
          positioningAngle: s.positioningAngle.trim(),
          funnelPlan: s.funnelPlan.trim(),
          budgetSplit: s.budgetSplit.trim() || 'Planned budget allocation',
          kpiTargets: s.kpiTargets.trim() || 'Planning benchmarks only',
        },
        operatorNotes: editingStrategy.operatorNotes.trim(),
      },
      'Campaign strategy and marketing angle saved.',
      () => setEditingStrategy(null)
    );
  };

  // 3. Target Audience & Local Marketing Angles Save
  const handleSaveAudience = async () => {
    if (!editingAudience) return;
    const painPoints = editingAudience.painPoints.map((p) => p.trim()).filter(Boolean);
    const metaTargetingInterests = editingAudience.metaTargetingInterests
      .map((m) => m.trim())
      .filter(Boolean);
    const localHooks = editingAudience.localHooks.map((h) => h.trim()).filter(Boolean);

    if (!editingAudience.primaryPersona.trim() || !editingAudience.demographics.trim()) {
      setFeedback({
        type: 'error',
        text: 'Primary persona and demographics are required.',
        section: 'audience',
      });
      return;
    }
    if (painPoints.length === 0 || metaTargetingInterests.length === 0 || localHooks.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Keep at least one pain point, Meta interest, and local marketing angle.',
        section: 'audience',
      });
      return;
    }

    await commitPatch(
      'audience',
      {
        audienceAnalysis: {
          primaryPersona: editingAudience.primaryPersona.trim(),
          demographics: editingAudience.demographics.trim(),
          painPoints,
          metaTargetingInterests,
          localHooks,
        },
      },
      'Target audience analysis and local marketing angles saved.',
      () => setEditingAudience(null)
    );
  };

  // 4. Individual Facebook Ad Variant Save
  const handleSaveAdVariant = async () => {
    if (!selected || editingAdIndex === null || !editingAdDraft) return;
    if (
      !editingAdDraft.variantName.trim() ||
      !editingAdDraft.headline.trim() ||
      !editingAdDraft.primaryText.trim() ||
      !editingAdDraft.cta.trim()
    ) {
      setFeedback({
        type: 'error',
        text: 'Variant name, headline, primary text, and call to action are required.',
        section: `ad-${editingAdIndex}`,
      });
      return;
    }

    const nextAds = selected.facebookAds.map((item, idx) =>
      idx === editingAdIndex
        ? {
            variantName: editingAdDraft.variantName.trim(),
            headline: editingAdDraft.headline.trim(),
            primaryText: editingAdDraft.primaryText.trim(),
            description: editingAdDraft.description.trim(),
            cta: editingAdDraft.cta.trim(),
            creativeBrief: editingAdDraft.creativeBrief.trim(),
          }
        : item
    );

    await commitPatch(
      `ad-${editingAdIndex}`,
      { facebookAds: nextAds },
      `Saved updates to "${editingAdDraft.variantName.trim()}".`,
      () => {
        setEditingAdIndex(null);
        setEditingAdDraft(null);
      }
    );
  };

  const handleAddAdVariant = async () => {
    if (!selected || !canEdit || selected.facebookAds.length >= 5) return;
    const newAd: FacebookAdVariant = {
      variantName: `Variant ${String.fromCharCode(65 + selected.facebookAds.length)} — Custom Angle`,
      headline: `${selected.offerHighlight.slice(0, 44)}`,
      primaryText: `Discover ${business.businessName} in ${business.city}. ${selected.offerHighlight}. Message us on WhatsApp for details.`,
      description: `Serving ${selected.locationFocus.slice(0, 60)}.`,
      cta: 'Send WhatsApp Message',
      creativeBrief: `Authentic photo or short reel filmed at ${business.businessName} highlighting "${selected.offerHighlight}".`,
    };
    const nextAds = [...selected.facebookAds, newAd];
    const newIndex = nextAds.length - 1;
    await commitPatch(
      'ads-add',
      { facebookAds: nextAds },
      'Added new Facebook ad variant. You can customize it right below.',
      () => {
        setEditingAdIndex(newIndex);
        setEditingAdDraft(structuredClone(newAd));
      }
    );
  };

  const handleRemoveAdVariant = async (indexToRemove: number) => {
    if (!selected || !canEdit || selected.facebookAds.length <= 1) return;
    const nextAds = selected.facebookAds.filter((_, idx) => idx !== indexToRemove);
    await commitPatch(
      `ad-${indexToRemove}`,
      { facebookAds: nextAds },
      'Removed Facebook ad variant.',
      () => {
        setEditingAdIndex(null);
        setEditingAdDraft(null);
      }
    );
  };

  // 5. Individual Social Caption Save
  const handleSaveCaption = async () => {
    if (!selected || editingCaptionIndex === null || !editingCaptionDraft) return;
    if (!editingCaptionDraft.platform.trim() || !editingCaptionDraft.caption.trim()) {
      setFeedback({
        type: 'error',
        text: 'Platform and caption text are required.',
        section: `caption-${editingCaptionIndex}`,
      });
      return;
    }

    const nextCaptions = selected.socialCaptions.map((item, idx) =>
      idx === editingCaptionIndex
        ? {
            platform: editingCaptionDraft.platform.trim(),
            tone: editingCaptionDraft.tone.trim() || business.brandTone,
            caption: editingCaptionDraft.caption.trim(),
            firstComment: editingCaptionDraft.firstComment.trim(),
          }
        : item
    );

    await commitPatch(
      `caption-${editingCaptionIndex}`,
      { socialCaptions: nextCaptions },
      `Saved ${editingCaptionDraft.platform.trim()} caption.`,
      () => {
        setEditingCaptionIndex(null);
        setEditingCaptionDraft(null);
      }
    );
  };

  const handleAddCaption = async () => {
    if (!selected || !canEdit || selected.socialCaptions.length >= 5) return;
    const newCaption: SocialCaption = {
      platform: 'Instagram Story / Reel',
      tone: business.brandTone,
      caption: `${selected.offerHighlight} — available now at ${business.businessName}, ${business.city}. DM us for details.`,
      firstComment: `Visit us at ${selected.locationFocus}.`,
    };
    const nextCaptions = [...selected.socialCaptions, newCaption];
    const newIndex = nextCaptions.length - 1;
    await commitPatch(
      'captions-add',
      { socialCaptions: nextCaptions },
      'Added new social media caption slot.',
      () => {
        setEditingCaptionIndex(newIndex);
        setEditingCaptionDraft(structuredClone(newCaption));
      }
    );
  };

  const handleRemoveCaption = async (indexToRemove: number) => {
    if (!selected || !canEdit || selected.socialCaptions.length <= 1) return;
    const nextCaptions = selected.socialCaptions.filter((_, idx) => idx !== indexToRemove);
    await commitPatch(
      `caption-${indexToRemove}`,
      { socialCaptions: nextCaptions },
      'Removed social caption.',
      () => {
        setEditingCaptionIndex(null);
        setEditingCaptionDraft(null);
      }
    );
  };

  // 6. Hashtags Save
  const handleSaveHashtags = async () => {
    if (editingHashtagsText === null) return;
    const parsed = normalizeHashtags(editingHashtagsText);
    if (parsed.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Please include at least one hashtag (e.g., #Nashik).',
        section: 'hashtags',
      });
      return;
    }

    await commitPatch(
      'hashtags',
      { hashtags: parsed },
      `Saved ${parsed.length} hashtags.`,
      () => setEditingHashtagsText(null)
    );
  };

  // 7. Individual Content Calendar Day Save
  const handleSaveCalendarDay = async () => {
    if (!selected || editingDayIndex === null || !editingDayDraft) return;
    if (
      !editingDayDraft.day.trim() ||
      !editingDayDraft.theme.trim() ||
      !editingDayDraft.hook.trim() ||
      !editingDayDraft.captionIdea.trim() ||
      !editingDayDraft.cta.trim()
    ) {
      setFeedback({
        type: 'error',
        text: 'Day label, theme, hook, post direction, and call to action are required.',
        section: `day-${editingDayIndex}`,
      });
      return;
    }

    const nextCalendar = selected.contentCalendar.map((item, idx) =>
      idx === editingDayIndex
        ? {
            day: editingDayDraft.day.trim(),
            theme: editingDayDraft.theme.trim(),
            format: editingDayDraft.format.trim() || 'Reel / Post',
            bestTimeIst: editingDayDraft.bestTimeIst.trim() || '7:30 PM IST',
            hook: editingDayDraft.hook.trim(),
            captionIdea: editingDayDraft.captionIdea.trim(),
            cta: editingDayDraft.cta.trim(),
          }
        : item
    );

    await commitPatch(
      `day-${editingDayIndex}`,
      { contentCalendar: nextCalendar },
      `Saved ${editingDayDraft.day.trim()} in the content calendar.`,
      () => {
        setEditingDayIndex(null);
        setEditingDayDraft(null);
      }
    );
  };

  const handleStatusChange = async (nextStatus: CampaignStatus) => {
    if (!selected || selected.isSample) return;
    setStatusBusy(true);
    setFeedback(null);
    try {
      await onTransitionStatus(selected, nextStatus, {
        operatorNotes: selected.operatorNotes,
        externalPublishNote:
          nextStatus === 'published'
            ? publishNote.trim() ||
              `Logged as externally published in Meta Ads Manager on ${new Date().toLocaleDateString('en-IN')}.`
            : undefined,
      });
      resetAllEditors();
      setShowPublishConfirm(false);
      setPublishNote('');
      setFeedback({
        type: 'success',
        text:
          nextStatus === 'approved'
            ? 'Campaign marked as Approved and queued for Meta Ads Manager.'
            : nextStatus === 'published'
              ? 'Campaign marked as Published (external launch logged and archived).'
              : 'Campaign moved back to Draft. All sections are now editable.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update campaign status.',
      });
    } finally {
      setStatusBusy(false);
    }
  };

  const handleRegenerateSection = async (
    section: 'facebookAds' | 'socialCaptions' | 'hashtags' | 'contentCalendar',
    forceDemo = false
  ) => {
    if (!selected || !canEdit) return;
    setRegenSection(section);
    setFeedback(null);
    try {
      const res = await fetch('/api/campaigns/regenerate-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section,
          business,
          brief: {
            title: selected.title,
            objective: selected.objective,
            budgetInr: selected.budgetInr,
            durationDays: selected.durationDays,
            locationFocus: selected.locationFocus,
            languageStyle: selected.languageStyle,
            offerHighlight: selected.offerHighlight,
          },
          useDemoMode: forceDemo,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const details = json?.details as
          | { httpStatus?: number; model?: string; upstreamStatus?: string }
          | undefined;
        const meta = [
          details?.httpStatus ? `HTTP ${details.httpStatus}` : `HTTP ${res.status}`,
          details?.upstreamStatus,
          details?.model ? `model: ${details.model}` : undefined,
        ]
          .filter(Boolean)
          .join(' · ');
        const baseMsg = json?.error || `Section regeneration failed (HTTP ${res.status}).`;
        setFeedback({
          type: 'error',
          text: meta && !baseMsg.includes(meta) ? `${baseMsg} (${meta})` : baseMsg,
          demoRetrySection: json?.demoModeAvailable ? section : undefined,
        });
        return;
      }

      await onPatchCampaign(selected.id, { [section]: json.data } as CampaignDraftPatch);
      resetAllEditors();
      setFeedback({
        type: 'success',
        text: `Refreshed section using ${
          json.mode === 'demo'
            ? 'Demo Mode'
            : `Live Gemini AI${json.model ? ` (${json.model})` : ''}`
        } without modifying other sections.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Section regeneration request failed: ${err.message}`
            : 'Network error while regenerating section.',
        demoRetrySection: section,
      });
    } finally {
      setRegenSection(null);
    }
  };

  const handleDownloadBrief = (c: Campaign) => {
    const content = buildFullBriefText(c, business.businessName);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${c.id}-campaign-pack.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const sectionTabs: { id: DetailTab; label: string; icon: typeof Target }[] = [
    { id: 'strategy', label: 'Strategy & Angles', icon: Target },
    { id: 'audience', label: 'Target Audience', icon: Users },
    { id: 'ads', label: 'Facebook Ads', icon: Megaphone },
    { id: 'social', label: 'Captions & Hashtags', icon: MessageSquareText },
    { id: 'calendar', label: '7-Day Calendar', icon: CalendarDays },
  ];

  const renderSectionFeedback = (sectionKey: string) => {
    if (!feedback || feedback.section !== sectionKey) return null;
    return (
      <div
        role="status"
        className={`px-3.5 py-2.5 rounded-lg text-xs flex items-center gap-2 ${
          feedback.type === 'error'
            ? 'bg-rose-50 text-rose-800 border border-rose-200'
            : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
        }`}
      >
        {feedback.type === 'error' ? (
          <AlertCircle className="w-4 h-4 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        )}
        <span>{feedback.text}</span>
      </div>
    );
  };

  return (
    <div className="max-w-[1360px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left History Column */}
      <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Campaign History</h2>
            <button
              type="button"
              onClick={onCreateNew}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
            >
              + New
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, city, objective..."
              className="w-full pl-8 pr-3 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>

          {/* Interactive Status Filter Controls */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'draft', 'approved', 'published'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`py-1.5 text-[11px] font-medium rounded-md capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
          {filteredCampaigns.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No campaigns match this filter.
            </div>
          ) : (
            filteredCampaigns.map((camp) => {
              const isSelected = selected?.id === camp.id;
              const st = formatStatusLabel(camp.status);
              return (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => onSelectCampaign(camp.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`text-sm font-semibold leading-snug ${
                        isSelected ? 'text-indigo-900' : 'text-slate-900'
                      }`}
                    >
                      {camp.title}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 mt-1.5">
                    <span className={`font-semibold ${st.className}`}>{st.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-700">
                      ₹{camp.budgetInr.toLocaleString('en-IN')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{camp.objective}</span>
                    {camp.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-800">Sample Data</span>
                      </>
                    )}
                    {!camp.isSample && camp.generationMode === 'demo' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">Demo Mode</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Campaign Detail Workspace */}
      <div className="xl:col-span-8 space-y-5">
        {!selected ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Select or create a campaign</h2>
            <p className="text-sm text-slate-600">
              Generate your first campaign to inspect and edit strategy, ads, captions, and calendar.
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 cursor-pointer"
            >
              Create Campaign
            </button>
          </div>
        ) : (
          <>
            {/* Clearly Labeled Sample Data Notice */}
            {selected.isSample && (
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-amber-950 leading-relaxed">
                  <span className="font-semibold">
                    Sample Campaign Data · Nashik Coaching Institute:
                  </span>{' '}
                  Preloaded read-only demonstration for{' '}
                  <span className="font-semibold">Sahyadri Scholars Academy</span>. Duplicate it
                  into your Drafts in one click to edit every section and save to Firestore.
                </div>
                <button
                  type="button"
                  onClick={() => onDuplicateCampaign(selected)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-900 rounded-lg hover:bg-amber-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  <span>Duplicate & Edit as Draft</span>
                </button>
              </div>
            )}

            {/* Header, Campaign Details Editor & Status Workflow Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              {editingDetails ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <p className="text-xs font-semibold text-indigo-700">Editing Section</p>
                      <h2 className="text-base font-bold text-slate-900">
                        Campaign Details & Objective
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingSection === 'details'}
                        onClick={handleSaveDetails}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        {savingSection === 'details' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        <span>{savingSection === 'details' ? 'Saving...' : 'Save Changes'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingDetails(null)}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>

                  {renderSectionFeedback('details')}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Campaign Title
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={editingDetails.title}
                        onChange={(e) =>
                          setEditingDetails({ ...editingDetails, title: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Campaign Objective
                      </label>
                      <select
                        value={editingDetails.objective}
                        onChange={(e) =>
                          setEditingDetails({
                            ...editingDetails,
                            objective: e.target.value as CampaignObjective,
                          })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                      >
                        {CAMPAIGN_OBJECTIVES.map((obj) => (
                          <option key={obj} value={obj}>
                            {obj}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Language Style
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={editingDetails.languageStyle}
                        onChange={(e) =>
                          setEditingDetails({ ...editingDetails, languageStyle: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Planned Budget (INR ₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100000000}
                        step={500}
                        value={editingDetails.budgetInr}
                        onChange={(e) =>
                          setEditingDetails({
                            ...editingDetails,
                            budgetInr: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={editingDetails.durationDays}
                        onChange={(e) =>
                          setEditingDetails({
                            ...editingDetails,
                            durationDays: Math.max(1, Math.min(365, Number(e.target.value) || 7)),
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Location Targeting Focus
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={editingDetails.locationFocus}
                        onChange={(e) =>
                          setEditingDetails({ ...editingDetails, locationFocus: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Offer / Hook Highlight
                      </label>
                      <textarea
                        rows={2}
                        maxLength={300}
                        value={editingDetails.offerHighlight}
                        onChange={(e) =>
                          setEditingDetails({ ...editingDetails, offerHighlight: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                      {selected.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${formatStatusLabel(selected.status).className}`}
                      >
                        Status: {formatStatusLabel(selected.status).label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selected.objective}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        ₹{selected.budgetInr.toLocaleString('en-IN')} / {selected.durationDays} days
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selected.languageStyle}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {selected.generationMode === 'sample'
                          ? 'Sample Data'
                          : selected.generationMode === 'demo'
                            ? 'Demo Mode'
                            : 'Gemini AI'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 pt-1">
                      <span className="font-semibold text-slate-700">Offer:</span>{' '}
                      {selected.offerHighlight} ·{' '}
                      <span className="font-semibold text-slate-700">Area:</span>{' '}
                      {selected.locationFocus}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <CopyButton
                      text={buildFullBriefText(selected, business.businessName)}
                      label="Copy Full Brief"
                    />
                    <button
                      type="button"
                      onClick={() => handleDownloadBrief(selected)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export .txt</span>
                    </button>
                    {!selected.isSample && (
                      <button
                        type="button"
                        onClick={() => onDuplicateCampaign(selected)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <CopyPlus className="w-3.5 h-3.5" />
                        <span>Duplicate</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Action Toolbar: Edit Details / Approve / Revert / Publish / Delete */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {canEdit && !editingDetails && (
                    <button
                      type="button"
                      onClick={() => {
                        setFeedback(null);
                        setEditingDetails({
                          title: selected.title,
                          objective: selected.objective,
                          budgetInr: selected.budgetInr,
                          durationDays: selected.durationDays,
                          locationFocus: selected.locationFocus,
                          languageStyle: selected.languageStyle,
                          offerHighlight: selected.offerHighlight,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Title & Details</span>
                    </button>
                  )}

                  {!selected.isSample && selected.status === 'draft' && (
                    <button
                      type="button"
                      disabled={statusBusy}
                      onClick={() => handleStatusChange('approved')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Campaign</span>
                    </button>
                  )}

                  {!selected.isSample && selected.status === 'approved' && (
                    <>
                      <button
                        type="button"
                        disabled={statusBusy}
                        onClick={() => setShowPublishConfirm((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Published (Manual Log)</span>
                      </button>
                      <button
                        type="button"
                        disabled={statusBusy}
                        onClick={() => handleStatusChange('draft')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Return to Draft to Edit</span>
                      </button>
                    </>
                  )}

                  {!selected.isSample && selected.status === 'published' && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Published archive locked · Duplicate to create a new editable draft</span>
                    </span>
                  )}
                </div>

                {!selected.isSample && (
                  <div>
                    {confirmDeleteId === selected.id ? (
                      <div className="inline-flex items-center gap-2">
                        <span className="text-xs text-rose-700 font-medium">
                          Delete permanently?
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteCampaign(selected.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-md cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(selected.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-700 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Manual External Publish Log Drawer */}
              {showPublishConfirm && selected.status === 'approved' && !selected.isSample && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                  <p className="text-xs font-semibold text-slate-900">
                    Record External Facebook / Meta Ads Manager Launch
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Marking this campaign as <span className="font-semibold">Published</span>{' '}
                    records that you have launched it manually in Meta Ads Manager and locks this
                    copy as an archive. It does not simulate automatic Facebook API publishing.
                  </p>
                  <input
                    type="text"
                    maxLength={500}
                    value={publishNote}
                    onChange={(e) => setPublishNote(e.target.value)}
                    placeholder="Optional launch note (e.g., Live in Meta Ads Manager — ₹1,200/day, WhatsApp CTA)"
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={statusBusy}
                      onClick={() => handleStatusChange('published')}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      {statusBusy ? 'Updating...' : 'Confirm Published Status'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPublishConfirm(false)}
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {selected.externalPublishNote && (
                <div className="text-xs text-emerald-800 pt-2 border-t border-slate-100">
                  <span className="font-semibold">External Launch Note:</span>{' '}
                  {selected.externalPublishNote}
                </div>
              )}

              {/* Top-level / general feedback banner */}
              {feedback && (!feedback.section || feedback.section === 'details') && !editingDetails && (
                <div
                  role="status"
                  className={`px-3.5 py-2.5 rounded-lg text-xs flex flex-wrap items-center justify-between gap-2 ${
                    feedback.type === 'error'
                      ? 'bg-rose-50 text-rose-800 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {feedback.type === 'error' ? (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </span>
                  {feedback.demoRetrySection && (
                    <button
                      type="button"
                      disabled={regenSection !== null}
                      onClick={() => handleRegenerateSection(feedback.demoRetrySection!, true)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap cursor-pointer"
                    >
                      Regenerate in Demo Mode
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Section Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto">
              {sectionTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: STRATEGY & MARKETING ANGLES */}
            {activeTab === 'strategy' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Campaign Strategy & Marketing Angles
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Edit strategy, positioning angle, funnel plan, budget split, and operator notes independently.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton
                      text={`CAMPAIGN STRATEGY — ${selected.title}\n\nSummary:\n${selected.strategy.summary}\n\nMarketing Angle & Positioning:\n${selected.strategy.positioningAngle}\n\nFunnel Plan:\n${selected.strategy.funnelPlan}\n\nBudget Split:\n${selected.strategy.budgetSplit}\n\nPlanning Benchmarks:\n${selected.strategy.kpiTargets}`}
                      label="Copy Strategy"
                    />
                    {canEdit && !editingStrategy && (
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setEditingStrategy({
                            strategy: structuredClone(selected.strategy),
                            operatorNotes: selected.operatorNotes,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Strategy</span>
                      </button>
                    )}
                    {editingStrategy && (
                      <>
                        <button
                          type="button"
                          disabled={savingSection === 'strategy'}
                          onClick={handleSaveStrategy}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {savingSection === 'strategy' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          <span>{savingSection === 'strategy' ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingStrategy(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {renderSectionFeedback('strategy')}

                {(
                  [
                    ['summary', 'Executive Campaign Strategy', 3, 2000],
                    ['positioningAngle', 'Marketing Angle & Local Positioning', 3, 1000],
                    ['funnelPlan', 'Acquisition & WhatsApp Funnel Plan', 3, 2000],
                    ['budgetSplit', 'INR Budget Split & Daily Pacing', 2, 1000],
                    ['kpiTargets', 'Planning Benchmarks (Indicative Estimates)', 2, 1000],
                  ] as const
                ).map(([field, label, rows, maxLen]) => (
                  <div key={field} className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">{label}</label>
                    {editingStrategy ? (
                      <textarea
                        rows={rows}
                        maxLength={maxLen}
                        value={editingStrategy.strategy[field]}
                        onChange={(e) =>
                          setEditingStrategy({
                            ...editingStrategy,
                            strategy: { ...editingStrategy.strategy, [field]: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                      />
                    ) : (
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {selected.strategy[field]}
                      </p>
                    )}
                  </div>
                ))}

                <div className="pt-4 border-t border-slate-100 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Operator Notes</label>
                  {editingStrategy ? (
                    <textarea
                      rows={2}
                      maxLength={2000}
                      value={editingStrategy.operatorNotes}
                      onChange={(e) =>
                        setEditingStrategy({ ...editingStrategy, operatorNotes: e.target.value })
                      }
                      placeholder="Add internal review notes, counselling desk instructions, or launch reminders..."
                      className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    />
                  ) : (
                    <p className="text-sm text-slate-600">
                      {selected.operatorNotes || 'No internal operator notes added yet.'}
                    </p>
                  )}
                </div>

                {editingStrategy && (
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingStrategy(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingSection === 'strategy'}
                      onClick={handleSaveStrategy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingSection === 'strategy' ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: TARGET AUDIENCE & LOCAL MARKETING ANGLES */}
            {activeTab === 'audience' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Target Audience Analysis & Marketing Angles
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Geo-focus: {selected.locationFocus}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton
                      text={`TARGET AUDIENCE — ${selected.title}\n\nPrimary Persona:\n${selected.audienceAnalysis.primaryPersona}\n\nDemographics:\n${selected.audienceAnalysis.demographics}\n\nPain Points:\n- ${selected.audienceAnalysis.painPoints.join('\n- ')}\n\nMeta Interests:\n${selected.audienceAnalysis.metaTargetingInterests.join(', ')}\n\nLocal Marketing Angles:\n- ${selected.audienceAnalysis.localHooks.join('\n- ')}`}
                      label="Copy Audience Sheet"
                    />
                    {canEdit && !editingAudience && (
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setEditingAudience(structuredClone(selected.audienceAnalysis));
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Audience</span>
                      </button>
                    )}
                    {editingAudience && (
                      <>
                        <button
                          type="button"
                          disabled={savingSection === 'audience'}
                          onClick={handleSaveAudience}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {savingSection === 'audience' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          <span>{savingSection === 'audience' ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAudience(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {renderSectionFeedback('audience')}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Primary Decision-Maker Persona
                    </label>
                    {editingAudience ? (
                      <textarea
                        rows={4}
                        maxLength={1000}
                        value={editingAudience.primaryPersona}
                        onChange={(e) =>
                          setEditingAudience({
                            ...editingAudience,
                            primaryPersona: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    ) : (
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {selected.audienceAnalysis.primaryPersona}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Demographics, Radius & IST Activity
                    </label>
                    {editingAudience ? (
                      <textarea
                        rows={4}
                        maxLength={1000}
                        value={editingAudience.demographics}
                        onChange={(e) =>
                          setEditingAudience({
                            ...editingAudience,
                            demographics: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    ) : (
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {selected.audienceAnalysis.demographics}
                      </p>
                    )}
                  </div>
                </div>

                {/* Pain Points */}
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Customer Pain Points & Objections
                    </label>
                    {editingAudience && editingAudience.painPoints.length < 12 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingAudience({
                            ...editingAudience,
                            painPoints: [...editingAudience.painPoints, ''],
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Pain Point</span>
                      </button>
                    )}
                  </div>

                  {editingAudience ? (
                    <div className="space-y-2">
                      {editingAudience.painPoints.map((pt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={280}
                            value={pt}
                            onChange={(e) => {
                              const next = [...editingAudience.painPoints];
                              next[idx] = e.target.value;
                              setEditingAudience({ ...editingAudience, painPoints: next });
                            }}
                            placeholder="Enter customer objection or pain point..."
                            className="flex-1 px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                          />
                          {editingAudience.painPoints.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove pain point"
                              onClick={() =>
                                setEditingAudience({
                                  ...editingAudience,
                                  painPoints: editingAudience.painPoints.filter((_, i) => i !== idx),
                                })
                              }
                              className="p-2 text-slate-400 hover:text-rose-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <ul className="space-y-2 text-sm text-slate-700">
                      {selected.audienceAnalysis.painPoints.map((pt, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Meta Interests & Local Marketing Angles */}
                <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        Meta Ads Manager Interests
                      </label>
                      {editingAudience && editingAudience.metaTargetingInterests.length < 15 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingAudience({
                              ...editingAudience,
                              metaTargetingInterests: [
                                ...editingAudience.metaTargetingInterests,
                                '',
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Interest</span>
                        </button>
                      )}
                    </div>

                    {editingAudience ? (
                      <div className="space-y-2">
                        {editingAudience.metaTargetingInterests.map((interest, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={120}
                              value={interest}
                              onChange={(e) => {
                                const next = [...editingAudience.metaTargetingInterests];
                                next[idx] = e.target.value;
                                setEditingAudience({
                                  ...editingAudience,
                                  metaTargetingInterests: next,
                                });
                              }}
                              placeholder="Meta targeting interest..."
                              className="flex-1 px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                            />
                            {editingAudience.metaTargetingInterests.length > 1 && (
                              <button
                                type="button"
                                aria-label="Remove interest"
                                onClick={() =>
                                  setEditingAudience({
                                    ...editingAudience,
                                    metaTargetingInterests:
                                      editingAudience.metaTargetingInterests.filter(
                                        (_, i) => i !== idx
                                      ),
                                  })
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {selected.audienceAnalysis.metaTargetingInterests.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        Local Marketing Angles & Hooks
                      </label>
                      {editingAudience && editingAudience.localHooks.length < 12 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingAudience({
                              ...editingAudience,
                              localHooks: [...editingAudience.localHooks, ''],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Angle</span>
                        </button>
                      )}
                    </div>

                    {editingAudience ? (
                      <div className="space-y-2">
                        {editingAudience.localHooks.map((hook, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={280}
                              value={hook}
                              onChange={(e) => {
                                const next = [...editingAudience.localHooks];
                                next[idx] = e.target.value;
                                setEditingAudience({ ...editingAudience, localHooks: next });
                              }}
                              placeholder="Local marketing angle or neighborhood hook..."
                              className="flex-1 px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                            />
                            {editingAudience.localHooks.length > 1 && (
                              <button
                                type="button"
                                aria-label="Remove marketing angle"
                                onClick={() =>
                                  setEditingAudience({
                                    ...editingAudience,
                                    localHooks: editingAudience.localHooks.filter(
                                      (_, i) => i !== idx
                                    ),
                                  })
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <ul className="space-y-1.5 text-sm text-slate-700">
                        {selected.audienceAnalysis.localHooks.map((hook, idx) => (
                          <li key={idx}>— {hook}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {editingAudience && (
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingAudience(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingSection === 'audience'}
                      onClick={handleSaveAudience}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingSection === 'audience' ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: FACEBOOK AD COPY, CTAs & CREATIVE SUGGESTIONS */}
            {activeTab === 'ads' && (
              <section className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Facebook & Instagram Ad Copy Variants
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Edit any ad headline, primary text, description, CTA, or creative suggestion individually.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canEdit && selected.facebookAds.length < 5 && (
                      <button
                        type="button"
                        disabled={savingSection === 'ads-add'}
                        onClick={handleAddAdVariant}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Variant</span>
                      </button>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        disabled={regenSection === 'facebookAds'}
                        onClick={() => handleRegenerateSection('facebookAds')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        {regenSection === 'facebookAds' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        <span>Regenerate Ads</span>
                      </button>
                    )}
                  </div>
                </div>

                {renderSectionFeedback('ads-add')}

                {selected.facebookAds.map((ad, idx) => {
                  const isThisAdEditing = editingAdIndex === idx && editingAdDraft !== null;
                  const displayAd = isThisAdEditing ? editingAdDraft : ad;
                  const adCopyBlock = `${displayAd.variantName}\n\nHeadline: ${displayAd.headline}\nDescription: ${displayAd.description}\nCTA Button: ${displayAd.cta}\n\nPrimary Text:\n${displayAd.primaryText}\n\nCreative Suggestion:\n${displayAd.creativeBrief}`;
                  const sectionKey = `ad-${idx}`;

                  return (
                    <article
                      key={`${ad.variantName}-${idx}`}
                      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-mono text-slate-400">
                            {String(idx + 1).padStart(2, '0')}
                          </p>
                          {isThisAdEditing ? (
                            <input
                              type="text"
                              maxLength={120}
                              value={editingAdDraft.variantName}
                              onChange={(e) =>
                                setEditingAdDraft({
                                  ...editingAdDraft,
                                  variantName: e.target.value,
                                })
                              }
                              aria-label="Ad variant name"
                              className="mt-1 w-full max-w-md px-3 py-1.5 text-sm font-semibold text-slate-900 bg-white border border-indigo-300 rounded-lg focus:outline-none focus:border-indigo-600"
                            />
                          ) : (
                            <h3 className="text-base font-semibold text-slate-900">
                              {ad.variantName}
                            </h3>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <CopyButton text={adCopyBlock} label="Copy Ad Copy" />
                          {canEdit && !isThisAdEditing && (
                            <button
                              type="button"
                              onClick={() => {
                                setFeedback(null);
                                setEditingAdIndex(idx);
                                setEditingAdDraft(structuredClone(ad));
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit Ad</span>
                            </button>
                          )}
                          {isThisAdEditing && (
                            <>
                              <button
                                type="button"
                                disabled={savingSection === sectionKey}
                                onClick={handleSaveAdVariant}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                              >
                                {savingSection === sectionKey ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Save className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {savingSection === sectionKey ? 'Saving...' : 'Save Changes'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAdIndex(null);
                                  setEditingAdDraft(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            </>
                          )}
                          {canEdit && selected.facebookAds.length > 1 && !isThisAdEditing && (
                            <button
                              type="button"
                              onClick={() => handleRemoveAdVariant(idx)}
                              aria-label="Remove ad variant"
                              className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {renderSectionFeedback(sectionKey)}

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Copy & Creative Suggestion Fields */}
                        <div className="lg:col-span-7 space-y-4">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                              Facebook Ad Headline
                            </label>
                            {isThisAdEditing ? (
                              <input
                                type="text"
                                maxLength={140}
                                value={editingAdDraft.headline}
                                onChange={(e) =>
                                  setEditingAdDraft({
                                    ...editingAdDraft,
                                    headline: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            ) : (
                              <p className="text-sm font-semibold text-slate-900">{ad.headline}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                              Primary Ad Copy
                            </label>
                            {isThisAdEditing ? (
                              <textarea
                                rows={6}
                                maxLength={2000}
                                value={editingAdDraft.primaryText}
                                onChange={(e) =>
                                  setEditingAdDraft({
                                    ...editingAdDraft,
                                    primaryText: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            ) : (
                              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                                {ad.primaryText}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Facebook Ad Description
                              </label>
                              {isThisAdEditing ? (
                                <input
                                  type="text"
                                  maxLength={240}
                                  value={editingAdDraft.description}
                                  onChange={(e) =>
                                    setEditingAdDraft({
                                      ...editingAdDraft,
                                      description: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                                />
                              ) : (
                                <p className="text-xs text-slate-600">{ad.description}</p>
                              )}
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Call to Action (Meta CTA Button)
                              </label>
                              {isThisAdEditing ? (
                                <input
                                  type="text"
                                  maxLength={60}
                                  value={editingAdDraft.cta}
                                  onChange={(e) =>
                                    setEditingAdDraft({
                                      ...editingAdDraft,
                                      cta: e.target.value,
                                    })
                                  }
                                  placeholder="e.g., Send WhatsApp Message, Book Now, Sign Up"
                                  className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                                />
                              ) : (
                                <p className="text-xs font-semibold text-indigo-700">{ad.cta}</p>
                              )}
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-100">
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                              Creative Suggestion / Visual Shoot Brief
                            </label>
                            {isThisAdEditing ? (
                              <textarea
                                rows={3}
                                maxLength={600}
                                value={editingAdDraft.creativeBrief}
                                onChange={(e) =>
                                  setEditingAdDraft({
                                    ...editingAdDraft,
                                    creativeBrief: e.target.value,
                                  })
                                }
                                placeholder="Describe the photo, reel, or carousel creative direction..."
                                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            ) : (
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {ad.creativeBrief}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Live Mobile Feed Preview */}
                        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                          <div className="px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between bg-white">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {selected.isSample
                                  ? 'Sahyadri Scholars Academy'
                                  : business.businessName}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Sponsored · Mockup Preview (Not Live on Meta)
                              </p>
                            </div>
                          </div>

                          {idx === 0 && selected.previewImageUrl && !imgFailed ? (
                            <div className="aspect-video bg-slate-200 overflow-hidden">
                              <img
                                src={selected.previewImageUrl}
                                alt="Classroom preview for Nashik coaching institute sample campaign"
                                referrerPolicy="no-referrer"
                                onError={() => setImgFailed(true)}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="aspect-video bg-slate-900 text-white p-5 flex flex-col justify-between">
                              <p className="text-[11px] font-mono text-indigo-300">
                                {selected.locationFocus.slice(0, 48)}
                              </p>
                              <div>
                                <p className="font-display text-base font-bold leading-snug">
                                  {displayAd.headline}
                                </p>
                                <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                                  {selected.offerHighlight}
                                </p>
                              </div>
                            </div>
                          )}

                          <div className="px-3.5 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {displayAd.headline}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {displayAd.description}
                              </p>
                            </div>
                            <span className="px-2.5 py-1.5 text-[11px] font-semibold bg-slate-100 text-slate-800 rounded-md whitespace-nowrap shrink-0">
                              {displayAd.cta}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}

            {/* TAB 4: SOCIAL CAPTIONS & HASHTAGS */}
            {activeTab === 'social' && (
              <section className="space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Social Media Captions
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Edit individual platform captions, tone, and first-comment CTAs.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {canEdit && selected.socialCaptions.length < 5 && (
                        <button
                          type="button"
                          disabled={savingSection === 'captions-add'}
                          onClick={handleAddCaption}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Caption</span>
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          disabled={regenSection === 'socialCaptions'}
                          onClick={() => handleRegenerateSection('socialCaptions')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {regenSection === 'socialCaptions' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          <span>Regenerate Captions</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {renderSectionFeedback('captions-add')}

                  <div className="divide-y divide-slate-100">
                    {selected.socialCaptions.map((item, idx) => {
                      const isThisCaptionEditing =
                        editingCaptionIndex === idx && editingCaptionDraft !== null;
                      const sectionKey = `caption-${idx}`;
                      return (
                        <div
                          key={`${item.platform}-${idx}`}
                          className="py-5 first:pt-0 last:pb-0 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            {isThisCaptionEditing ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                                <input
                                  type="text"
                                  maxLength={80}
                                  value={editingCaptionDraft.platform}
                                  onChange={(e) =>
                                    setEditingCaptionDraft({
                                      ...editingCaptionDraft,
                                      platform: e.target.value,
                                    })
                                  }
                                  placeholder="Platform (e.g., Instagram Reel)"
                                  className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                                />
                                <input
                                  type="text"
                                  maxLength={80}
                                  value={editingCaptionDraft.tone}
                                  onChange={(e) =>
                                    setEditingCaptionDraft({
                                      ...editingCaptionDraft,
                                      tone: e.target.value,
                                    })
                                  }
                                  placeholder="Tone (e.g., Warm & Local)"
                                  className="px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                                />
                              </div>
                            ) : (
                              <p className="text-sm font-semibold text-slate-900">
                                {item.platform}{' '}
                                <span className="font-normal text-xs text-slate-500">
                                  · {item.tone}
                                </span>
                              </p>
                            )}

                            <div className="flex items-center gap-2 shrink-0">
                              <CopyButton
                                text={`${item.caption}\n\n${item.firstComment ? `First Comment: ${item.firstComment}` : ''}`}
                                label="Copy Caption"
                              />
                              {canEdit && !isThisCaptionEditing && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFeedback(null);
                                    setEditingCaptionIndex(idx);
                                    setEditingCaptionDraft(structuredClone(item));
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                              )}
                              {isThisCaptionEditing && (
                                <>
                                  <button
                                    type="button"
                                    disabled={savingSection === sectionKey}
                                    onClick={handleSaveCaption}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                                  >
                                    {savingSection === sectionKey ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Save className="w-3.5 h-3.5" />
                                    )}
                                    <span>
                                      {savingSection === sectionKey ? 'Saving...' : 'Save Changes'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCaptionIndex(null);
                                      setEditingCaptionDraft(null);
                                    }}
                                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                              {canEdit &&
                                selected.socialCaptions.length > 1 &&
                                !isThisCaptionEditing && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCaption(idx)}
                                    aria-label="Remove caption"
                                    className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                            </div>
                          </div>

                          {renderSectionFeedback(sectionKey)}

                          {isThisCaptionEditing ? (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                  Caption Copy
                                </label>
                                <textarea
                                  rows={5}
                                  maxLength={2000}
                                  value={editingCaptionDraft.caption}
                                  onChange={(e) =>
                                    setEditingCaptionDraft({
                                      ...editingCaptionDraft,
                                      caption: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                  First Comment / Call to Action Note
                                </label>
                                <textarea
                                  rows={2}
                                  maxLength={500}
                                  value={editingCaptionDraft.firstComment}
                                  onChange={(e) =>
                                    setEditingCaptionDraft({
                                      ...editingCaptionDraft,
                                      firstComment: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                                />
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                                {item.caption}
                              </p>
                              {item.firstComment && (
                                <p className="text-xs text-slate-500">
                                  <span className="font-semibold text-slate-700">
                                    First Comment / CTA Note:
                                  </span>{' '}
                                  {item.firstComment}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Hashtag Bank Section */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <Hash className="w-4 h-4 text-slate-400" />
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">
                          Local & Category Hashtag Bank
                        </h2>
                        <p className="text-xs text-slate-500">
                          {selected.hashtags.length} curated hashtags (max 30)
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <CopyButton text={selected.hashtags.join(' ')} label="Copy All Hashtags" />
                      {canEdit && editingHashtagsText === null && (
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback(null);
                            setEditingHashtagsText(selected.hashtags.join(' '));
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Hashtags</span>
                        </button>
                      )}
                      {editingHashtagsText !== null && (
                        <>
                          <button
                            type="button"
                            disabled={savingSection === 'hashtags'}
                            onClick={handleSaveHashtags}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                          >
                            {savingSection === 'hashtags' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {savingSection === 'hashtags' ? 'Saving...' : 'Save Changes'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingHashtagsText(null)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {canEdit && editingHashtagsText === null && (
                        <button
                          type="button"
                          disabled={regenSection === 'hashtags'}
                          onClick={() => handleRegenerateSection('hashtags')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {regenSection === 'hashtags' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>Refresh</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {renderSectionFeedback('hashtags')}

                  {editingHashtagsText !== null ? (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-500">
                        Enter hashtags separated by spaces or commas (up to 30; # added automatically)
                      </label>
                      <textarea
                        rows={3}
                        value={editingHashtagsText}
                        onChange={(e) => setEditingHashtagsText(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  ) : (
                    <p className="text-sm font-mono text-indigo-800 leading-loose break-words">
                      {selected.hashtags.join('  ')}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* TAB 5: EVERY DAY OF THE 7-DAY CONTENT CALENDAR */}
            {activeTab === 'calendar' && (
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      7-Day Content Calendar
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Edit any individual day’s timing, format, theme, hook, direction, and CTA.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton
                      text={selected.contentCalendar
                        .map(
                          (d) =>
                            `${d.day} (${d.bestTimeIst}) | ${d.format}\nTheme: ${d.theme}\nHook: ${d.hook}\nDirection: ${d.captionIdea}\nCTA: ${d.cta}`
                        )
                        .join('\n\n')}
                      label="Copy 7-Day Plan"
                    />
                    {canEdit && (
                      <button
                        type="button"
                        disabled={regenSection === 'contentCalendar'}
                        onClick={() => handleRegenerateSection('contentCalendar')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        {regenSection === 'contentCalendar' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        <span>Regenerate Calendar</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {selected.contentCalendar.map((day, idx) => {
                    const isThisDayEditing = editingDayIndex === idx && editingDayDraft !== null;
                    const sectionKey = `day-${idx}`;

                    return (
                      <div key={`${day.day}-${idx}`} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-indigo-700">{day.day}</span>
                            <span className="text-slate-300" aria-hidden="true">
                              /
                            </span>
                            <span className="font-mono tabular-nums text-slate-600">
                              {day.bestTimeIst}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              /
                            </span>
                            <span className="text-slate-600">{day.format}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <CopyButton
                              text={`${day.day} (${day.bestTimeIst})\nTheme: ${day.theme}\nFormat: ${day.format}\nHook: ${day.hook}\nIdea: ${day.captionIdea}\nCTA: ${day.cta}`}
                              label="Copy Day"
                            />
                            {canEdit && !isThisDayEditing && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFeedback(null);
                                  setEditingDayIndex(idx);
                                  setEditingDayDraft(structuredClone(day));
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit Day</span>
                              </button>
                            )}
                            {isThisDayEditing && (
                              <>
                                <button
                                  type="button"
                                  disabled={savingSection === sectionKey}
                                  onClick={handleSaveCalendarDay}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                                >
                                  {savingSection === sectionKey ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Save className="w-3.5 h-3.5" />
                                  )}
                                  <span>
                                    {savingSection === sectionKey ? 'Saving...' : 'Save Changes'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDayIndex(null);
                                    setEditingDayDraft(null);
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {renderSectionFeedback(sectionKey)}

                        {isThisDayEditing ? (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Day Label
                              </label>
                              <input
                                type="text"
                                maxLength={60}
                                value={editingDayDraft.day}
                                onChange={(e) =>
                                  setEditingDayDraft({ ...editingDayDraft, day: e.target.value })
                                }
                                className="w-full px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Best Time (IST)
                              </label>
                              <input
                                type="text"
                                maxLength={60}
                                value={editingDayDraft.bestTimeIst}
                                onChange={(e) =>
                                  setEditingDayDraft({
                                    ...editingDayDraft,
                                    bestTimeIst: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Content Format
                              </label>
                              <input
                                type="text"
                                maxLength={100}
                                value={editingDayDraft.format}
                                onChange={(e) =>
                                  setEditingDayDraft({ ...editingDayDraft, format: e.target.value })
                                }
                                className="w-full px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            </div>

                            <div className="md:col-span-3">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Theme / Topic
                              </label>
                              <input
                                type="text"
                                maxLength={160}
                                value={editingDayDraft.theme}
                                onChange={(e) =>
                                  setEditingDayDraft({ ...editingDayDraft, theme: e.target.value })
                                }
                                className="w-full px-3 py-1.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            </div>

                            <div className="md:col-span-3">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Opening Hook / Marketing Angle
                              </label>
                              <textarea
                                rows={2}
                                maxLength={400}
                                value={editingDayDraft.hook}
                                onChange={(e) =>
                                  setEditingDayDraft({ ...editingDayDraft, hook: e.target.value })
                                }
                                className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            </div>

                            <div className="md:col-span-3">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Post Direction / Caption Idea
                              </label>
                              <textarea
                                rows={3}
                                maxLength={1000}
                                value={editingDayDraft.captionIdea}
                                onChange={(e) =>
                                  setEditingDayDraft({
                                    ...editingDayDraft,
                                    captionIdea: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            </div>

                            <div className="md:col-span-3">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Call to Action (CTA)
                              </label>
                              <input
                                type="text"
                                maxLength={200}
                                value={editingDayDraft.cta}
                                onChange={(e) =>
                                  setEditingDayDraft({ ...editingDayDraft, cta: e.target.value })
                                }
                                className="w-full px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                              />
                            </div>
                          </div>
                        ) : (
                          <>
                            <h3 className="text-sm font-semibold text-slate-900">{day.theme}</h3>
                            <p className="text-sm text-slate-800">“{day.hook}”</p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {day.captionIdea}
                            </p>
                            <p className="text-xs text-slate-700">
                              <span className="font-semibold">CTA:</span> {day.cta}
                            </p>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
