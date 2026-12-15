import {
  ArrowRight,
  Building2,
  CalendarDays,
  CopyPlus,
  ExternalLink,
  PlusCircle,
  Share2,
} from 'lucide-react';
import type {
  ActiveRoute,
  BusinessProfile,
  Campaign,
  CampaignStatus,
  ServerHealthStatus,
} from '../types/campaign';

interface OverviewViewProps {
  business: BusinessProfile;
  campaigns: Campaign[];
  health: ServerHealthStatus | null;
  isCloudSynced: boolean;
  onNavigate: (route: ActiveRoute) => void;
  onOpenCampaign: (campaignId: string) => void;
  onDuplicateCampaign: (campaign: Campaign) => Promise<void>;
}

function statusMeta(status: CampaignStatus): { label: string; textClass: string } {
  switch (status) {
    case 'approved':
      return { label: 'Approved', textClass: 'text-amber-700' };
    case 'published':
      return { label: 'Published (Manual Log)', textClass: 'text-emerald-700' };
    default:
      return { label: 'Draft', textClass: 'text-slate-600' };
  }
}

export function OverviewView({
  business,
  campaigns,
  health,
  isCloudSynced,
  onNavigate,
  onOpenCampaign,
  onDuplicateCampaign,
}: OverviewViewProps) {
  const userCampaigns = campaigns.filter((c) => !c.isSample);
  const draftCount = campaigns.filter((c) => c.status === 'draft').length;
  const approvedCount = campaigns.filter((c) => c.status === 'approved').length;
  const publishedCount = campaigns.filter((c) => c.status === 'published').length;
  const totalPlannedBudget = userCampaigns.reduce((sum, c) => sum + c.budgetInr, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">Workspace Overview</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {business.businessName}
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            {business.category} · {business.locality ? `${business.locality}, ` : ''}
            {business.city}, {business.state}
            {business.isSample ? ' · Sample Profile' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-slate-500" />
            <span>{business.isSample ? 'Set Up My Business' : 'Edit Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Campaign</span>
          </button>
        </div>
      </div>

      {/* KPI Strip — Strictly Real Workspace Counts (Zero Fabricated Ad Analytics) */}
      <section aria-label="Campaign workspace summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Campaigns</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {campaigns.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {userCampaigns.length} saved · {campaigns.length - userCampaigns.length} sample
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Drafts in Review</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {draftCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Editable copy & calendars</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Approved Ready</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-2">
            {approvedCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Ready for Meta Ads Manager</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Published (Manual Log)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-2">
            {publishedCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {totalPlannedBudget > 0
              ? `₹${totalPlannedBudget.toLocaleString('en-IN')} planned`
              : 'No saved budget yet'}
          </p>
        </div>
      </section>

      {/* Recent Campaigns Data Grid */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Campaign History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Open any campaign to edit copy, copy ad variations, or update approval status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('campaigns')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-6">Campaign</th>
                <th className="py-3 px-4">Objective</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Planned Budget</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {campaigns.slice(0, 6).map((camp) => {
                const st = statusMeta(camp.status);
                return (
                  <tr key={camp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6 max-w-md">
                      <button
                        type="button"
                        onClick={() => onOpenCampaign(camp.id)}
                        className="text-left group cursor-pointer"
                      >
                        <p className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors truncate">
                          {camp.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {camp.locationFocus}
                          {camp.isSample ? ' · Sample Data (Nashik Coaching)' : ''}
                          {!camp.isSample && camp.generationMode === 'demo' ? ' · Demo Mode' : ''}
                        </p>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {camp.objective}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                      <span className={st.textClass}>{st.label}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-900 text-right whitespace-nowrap">
                      ₹{camp.budgetInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 text-right whitespace-nowrap">
                      {camp.durationDays}d
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenCampaign(camp.id)}
                          className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateCampaign(camp)}
                          title="Duplicate into editable draft"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          <CopyPlus className="w-3.5 h-3.5" />
                          <span>Clone</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Operational Readiness Grid (2 Clean Columns, No Nested Cards) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Share2 className="w-4 h-4 text-slate-400" />
              <span>Facebook & Meta Publishing Readiness</span>
            </div>
            <h3 className="text-lg font-semibold text-slate-900">
              {health?.metaIntegration.configured
                ? 'Meta Graph API Credentials Detected'
                : 'Manual Meta Ads Manager Mode'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {health?.metaIntegration.configured
                ? 'Server environment variables are configured. Verify your Meta Page token before attempting live publishing.'
                : 'Meta Marketing API credentials are not connected on this server. AdSpark AI will never fabricate publishing or ad insights—copy your approved campaign pack directly into Meta Ads Manager.'}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Status:{' '}
              <span className="font-semibold text-slate-800">
                {health?.metaIntegration.configured
                  ? 'Credentials Present (Unverified)'
                  : 'Not Connected (Manual Export Only)'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('integrations')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
            >
              <span>Inspect Integration Status</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <CalendarDays className="w-4 h-4 text-slate-400" />
              <span>Execution Workflow</span>
            </div>
            <h3 className="text-lg font-semibold text-slate-900">
              7-Day IST Content Calendar & Persistence
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every generated campaign includes a day-by-day Reels, Carousel, and WhatsApp schedule
              timed for Indian audiences.{' '}
              {isCloudSynced
                ? 'Your workspace is synced to Firebase Firestore.'
                : 'Sign in with Google from the sidebar to sync campaigns to Firebase Firestore.'}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              AI Backend:{' '}
              <span className="font-semibold text-slate-800">
                {health?.geminiConfigured
                  ? 'Gemini API Key Configured'
                  : 'Gemini Key Missing (Demo Mode Available)'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
            >
              <span>Open 7-Day Calendar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
