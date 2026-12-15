import { useState, useEffect } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Loader2,
  Save,
  X,
} from 'lucide-react';
import type { CalendarDay, Campaign } from '../types/campaign';
import type { CampaignDraftPatch } from '../lib/validation';
import { CopyButton } from './CopyButton';

interface CalendarBoardViewProps {
  campaigns: Campaign[];
  selectedCampaignId: string;
  onSelectCampaign: (id: string) => void;
  onOpenCampaignWorkspace: (id: string) => void;
  onPatchCampaign: (campaignId: string, patch: CampaignDraftPatch) => Promise<void>;
}

export function CalendarBoardView({
  campaigns,
  selectedCampaignId,
  onSelectCampaign,
  onOpenCampaignWorkspace,
  onPatchCampaign,
}: CalendarBoardViewProps) {
  const [activeId, setActiveId] = useState(selectedCampaignId || campaigns[0]?.id || '');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [dayDraft, setDayDraft] = useState<CalendarDay | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (selectedCampaignId && campaigns.some((c) => c.id === selectedCampaignId)) {
      setActiveId(selectedCampaignId);
    } else if (campaigns[0] && !campaigns.some((c) => c.id === activeId)) {
      setActiveId(campaigns[0].id);
    }
  }, [selectedCampaignId, campaigns, activeId]);

  useEffect(() => {
    setEditingIdx(null);
    setDayDraft(null);
    setFeedback(null);
  }, [activeId]);

  const activeCampaign = campaigns.find((c) => c.id === activeId) || campaigns[0];
  const canEdit = Boolean(activeCampaign && !activeCampaign.isSample && activeCampaign.status === 'draft');

  if (!activeCampaign) {
    return (
      <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl p-10 text-center">
        <CalendarDays className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900">No content calendar available yet</h2>
        <p className="text-sm text-slate-600 mt-1">
          Generate a campaign to build a 7-day Indian social & WhatsApp publishing schedule.
        </p>
      </div>
    );
  }

  const handleSaveDay = async () => {
    if (editingIdx === null || !dayDraft || !canEdit) return;
    if (
      !dayDraft.day.trim() ||
      !dayDraft.theme.trim() ||
      !dayDraft.hook.trim() ||
      !dayDraft.captionIdea.trim() ||
      !dayDraft.cta.trim()
    ) {
      setFeedback({
        type: 'error',
        text: 'Day label, theme, opening hook, post direction, and CTA are required.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const nextCalendar = activeCampaign.contentCalendar.map((item, idx) =>
        idx === editingIdx
          ? {
              day: dayDraft.day.trim(),
              theme: dayDraft.theme.trim(),
              format: dayDraft.format.trim() || 'Reel / Post',
              bestTimeIst: dayDraft.bestTimeIst.trim() || '7:30 PM IST',
              hook: dayDraft.hook.trim(),
              captionIdea: dayDraft.captionIdea.trim(),
              cta: dayDraft.cta.trim(),
            }
          : item
      );
      await onPatchCampaign(activeCampaign.id, { contentCalendar: nextCalendar });
      setEditingIdx(null);
      setDayDraft(null);
      setFeedback({ type: 'success', text: `Saved ${dayDraft.day.trim()} changes.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save calendar day.',
      });
    } finally {
      setSaving(false);
    }
  };

  const fullCalendarText = [
    `7-DAY CONTENT CALENDAR — ${activeCampaign.title}`,
    `Location Focus: ${activeCampaign.locationFocus}`,
    `Language Style: ${activeCampaign.languageStyle}`,
    activeCampaign.isSample ? 'NOTE: Clearly labeled Sample Campaign Data (Nashik Coaching Institute)' : '',
    '',
    ...activeCampaign.contentCalendar.map(
      (d) =>
        `${d.day} | ${d.bestTimeIst} | ${d.format}\nTheme: ${d.theme}\nHook: ${d.hook}\nIdea: ${d.captionIdea}\nCTA: ${d.cta}\n`
    ),
  ]
    .filter(Boolean)
    .join('\n');

  const handleDownloadCsv = () => {
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const header = ['Day', 'Best Time (IST)', 'Format', 'Theme', 'Opening Hook', 'Caption Idea', 'CTA'];
    const rows = activeCampaign.contentCalendar.map((d) => [
      escapeCsv(d.day),
      escapeCsv(d.bestTimeIst),
      escapeCsv(d.format),
      escapeCsv(d.theme),
      escapeCsv(d.hook),
      escapeCsv(d.captionIdea),
      escapeCsv(d.cta),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeCampaign.id}-7day-calendar.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">7-Day Content Schedule</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Content Calendar
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Daily Reels, Carousels, Facebook updates, and WhatsApp Status slots timed in IST.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select campaign calendar"
            value={activeCampaign.id}
            onChange={(e) => {
              setActiveId(e.target.value);
              onSelectCampaign(e.target.value);
            }}
            className="px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg max-w-xs truncate focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.isSample ? '[Sample] ' : ''}
                {c.title}
              </option>
            ))}
          </select>

          <CopyButton text={fullCalendarText} label="Copy Full 7 Days" size="md" />

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenCampaignWorkspace(activeCampaign.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Campaign</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {activeCampaign.isSample && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl px-4 py-3 text-xs text-amber-900">
          <span className="font-semibold">Sample Data · Coaching Institute in Nashik:</span> Viewing
          the preloaded 7-day calendar for Sahyadri Scholars Academy. Switch to a Draft campaign
          above or clone the sample in Campaigns to edit each day directly.
        </div>
      )}

      {!activeCampaign.isSample && activeCampaign.status !== 'draft' && (
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700">
          This campaign is currently <span className="font-semibold capitalize">{activeCampaign.status}</span>.
          Open the campaign and return it to Draft (or duplicate if Published) to edit calendar days.
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl text-xs flex items-center gap-2 ${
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
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {activeCampaign.contentCalendar.map((item, idx) => {
          const isEditing = editingIdx === idx && dayDraft !== null;
          const dayCopyText = `${item.day} (${item.bestTimeIst})\nFormat: ${item.format}\nTheme: ${item.theme}\nHook: ${item.hook}\nCaption Idea: ${item.captionIdea}\nCTA: ${item.cta}`;

          return (
            <article
              key={`${item.day}-${idx}`}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-indigo-700">Editing {item.day}</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveDay}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-md cursor-pointer disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Save className="w-3 h-3" />
                        )}
                        <span>{saving ? 'Saving' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIdx(null);
                          setDayDraft(null);
                        }}
                        className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                        aria-label="Cancel edit"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={60}
                      value={dayDraft.day}
                      onChange={(e) => setDayDraft({ ...dayDraft, day: e.target.value })}
                      placeholder="Day"
                      className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      maxLength={60}
                      value={dayDraft.bestTimeIst}
                      onChange={(e) => setDayDraft({ ...dayDraft, bestTimeIst: e.target.value })}
                      placeholder="Best Time IST"
                      className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={100}
                    value={dayDraft.format}
                    onChange={(e) => setDayDraft({ ...dayDraft, format: e.target.value })}
                    placeholder="Format (e.g., Instagram Reel)"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    maxLength={160}
                    value={dayDraft.theme}
                    onChange={(e) => setDayDraft({ ...dayDraft, theme: e.target.value })}
                    placeholder="Theme"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={dayDraft.hook}
                    onChange={(e) => setDayDraft({ ...dayDraft, hook: e.target.value })}
                    placeholder="Opening Hook"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={dayDraft.captionIdea}
                    onChange={(e) => setDayDraft({ ...dayDraft, captionIdea: e.target.value })}
                    placeholder="Post Direction / Caption Idea"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    maxLength={200}
                    value={dayDraft.cta}
                    onChange={(e) => setDayDraft({ ...dayDraft, cta: e.target.value })}
                    placeholder="Call to Action"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <p className="text-xs font-semibold text-indigo-700">{item.day}</p>
                        <h2 className="text-base font-semibold text-slate-900 mt-0.5 leading-snug">
                          {item.theme}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <CopyButton text={dayCopyText} label="Copy" />
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setEditingIdx(idx);
                              setDayDraft(structuredClone(item));
                            }}
                            aria-label={`Edit ${item.day}`}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono tabular-nums text-slate-700">
                        {item.bestTimeIst}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.format}</span>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500">Opening Hook</p>
                        <p className="text-sm text-slate-900 mt-0.5 leading-relaxed">
                          “{item.hook}”
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500">Post Direction</p>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          {item.captionIdea}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-[11px] font-semibold text-slate-500">Call to Action</p>
                    <p className="text-xs font-medium text-slate-800 mt-0.5">{item.cta}</p>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
