import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { Campaign, ServerHealthStatus } from '../types/campaign';
import { CopyButton } from './CopyButton';

interface FacebookIntegrationViewProps {
  health: ServerHealthStatus | null;
  campaigns: Campaign[];
  onRefreshHealth: () => Promise<void>;
  onOpenCampaign: (id: string) => void;
}

interface VerifyResult {
  connected: boolean;
  status: string;
  checkedAt: string;
  message: string;
  pageName?: string;
}

interface PublishCheckResult {
  published: boolean;
  status: string;
  message: string;
}

function buildMetaLaunchPack(campaign: Campaign): string {
  return [
    `META ADS MANAGER LAUNCH PACK — ${campaign.title}`,
    `Objective: ${campaign.objective} | Budget: ₹${campaign.budgetInr.toLocaleString('en-IN')} (${campaign.durationDays} days)`,
    `Location Targeting: ${campaign.locationFocus}`,
    `Interests: ${campaign.audienceAnalysis.metaTargetingInterests.join(', ')}`,
    '',
    '--- FACEBOOK AD VARIATIONS ---',
    ...campaign.facebookAds.map(
      (ad, i) =>
        `\n[${i + 1}] ${ad.variantName}\nHeadline: ${ad.headline}\nDescription: ${ad.description}\nCTA Button: ${ad.cta}\nPrimary Text:\n${ad.primaryText}\nCreative Brief: ${ad.creativeBrief}`
    ),
    '',
    '--- HASHTAGS ---',
    campaign.hashtags.join(' '),
  ].join('\n');
}

export function FacebookIntegrationView({
  health,
  campaigns,
  onRefreshHealth,
  onOpenCampaign,
}: FacebookIntegrationViewProps) {
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [testingPublishId, setTestingPublishId] = useState<string | null>(null);
  const [publishResult, setPublishResult] = useState<PublishCheckResult | null>(null);

  const approvedAndPublished = campaigns.filter(
    (c) => c.status === 'approved' || c.status === 'published'
  );

  const handleVerify = async () => {
    setVerifying(true);
    setVerifyResult(null);
    try {
      await onRefreshHealth();
      const res = await fetch('/api/integrations/meta/verify', { method: 'POST' });
      const data = (await res.json()) as VerifyResult;
      setVerifyResult(data);
    } catch {
      setVerifyResult({
        connected: false,
        status: 'network_error',
        checkedAt: new Date().toISOString(),
        message: 'Unable to reach the server verification endpoint.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleAttemptPublish = async (campaignId: string) => {
    setTestingPublishId(campaignId);
    setPublishResult(null);
    try {
      const res = await fetch('/api/integrations/meta/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId }),
      });
      const data = (await res.json()) as PublishCheckResult;
      setPublishResult(data);
    } catch {
      setPublishResult({
        published: false,
        status: 'network_error',
        message: 'Server publish check failed due to a network error.',
      });
    } finally {
      setTestingPublishId(null);
    }
  };

  const metaChecks = health?.metaIntegration.checks || [
    { key: 'META_APP_ID', label: 'Meta App ID', configured: false },
    { key: 'META_PAGE_ID', label: 'Facebook Page ID', configured: false },
    { key: 'META_AD_ACCOUNT_ID', label: 'Meta Ad Account ID', configured: false },
    { key: 'META_PAGE_ACCESS_TOKEN', label: 'System User / Page Access Token', configured: false },
  ];

  const isConnected = Boolean(health?.metaIntegration.configured && verifyResult?.connected);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">Publishing Integration</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Facebook & Meta Integration Status
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Real-time server readiness check for Meta Graph API publishing. AdSpark AI never
            fabricates successful Facebook publishing or live ad analytics.
          </p>
        </div>

        <button
          type="button"
          disabled={verifying}
          onClick={handleVerify}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {verifying ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>{verifying ? 'Checking Server...' : 'Verify Graph API Connection'}</span>
        </button>
      </div>

      {/* Honest Status Banner */}
      <div
        className={`rounded-xl border p-5 flex items-start gap-3.5 ${
          isConnected
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {isConnected ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        ) : (
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span>
              {isConnected
                ? `Connected to ${verifyResult?.pageName || 'Facebook Page'}`
                : 'Direct Facebook Auto-Publishing: Not Connected'}
            </span>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-mono text-slate-600">
              Graph API {health?.metaIntegration.graphApiVersion || 'v21.0'}
            </span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            {verifyResult?.message ||
              (health?.metaIntegration.configured
                ? 'Meta server variables are present. Click "Verify Graph API Connection" to validate your Page Access Token.'
                : 'Server-side Meta Marketing API credentials are not configured yet. Automatic publishing and live Meta Insights are disabled. Use the Copy Launch Pack controls below to paste approved ads directly into Meta Ads Manager.')}
          </p>
          {verifyResult?.checkedAt && (
            <p className="text-[11px] font-mono text-slate-500">
              Last server check: {new Date(verifyResult.checkedAt).toLocaleString('en-IN')}
            </p>
          )}
        </div>
      </div>

      {/* Server Environment Readiness Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Server-Side Meta API Configuration Checklist
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Credentials must be stored strictly as server environment secrets—never in frontend code.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-6">Requirement</th>
                <th className="py-3 px-4">Server Secret Name</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {metaChecks.map((check) => (
                <tr key={check.key}>
                  <td className="py-3.5 px-6 font-medium text-slate-900">{check.label}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{check.key}</td>
                  <td className="py-3.5 px-6 text-right whitespace-nowrap">
                    {check.configured ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Configured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                        <XCircle className="w-3.5 h-3.5" />
                        Not Configured
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">
                  Live Meta Ad Analytics / ROAS Insights
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                  ads_read / read_insights
                </td>
                <td className="py-3.5 px-6 text-right whitespace-nowrap">
                  <span className="text-xs font-medium text-slate-500">
                    Unavailable until connected (no fake numbers shown)
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Honest Publish Endpoint Feedback */}
      {publishResult && (
        <div
          role="status"
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 space-y-1">
            <p className="font-semibold">
              Direct Publish Blocked ({publishResult.status})
            </p>
            <p className="leading-relaxed">{publishResult.message}</p>
          </div>
        </div>
      )}

      {/* Approved & Ready Campaigns Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Approved & Launch-Ready Campaigns
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Copy any approved campaign pack for Meta Ads Manager or test the direct publish check.
          </p>
        </div>

        {approvedAndPublished.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No campaigns are in <span className="font-semibold">Approved</span> or{' '}
            <span className="font-semibold">Published</span> status yet. Approve a draft campaign in
            the Campaigns tab to queue it here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {approvedAndPublished.map((camp) => (
              <div
                key={camp.id}
                className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenCampaign(camp.id)}
                    className="text-sm font-semibold text-slate-900 hover:text-indigo-700 text-left cursor-pointer"
                  >
                    {camp.title}
                  </button>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {camp.status === 'published' ? 'Marked Published (External Log)' : 'Approved'} ·{' '}
                    <span className="font-mono tabular-nums">
                      ₹{camp.budgetInr.toLocaleString('en-IN')}
                    </span>{' '}
                    · {camp.facebookAds.length} Ad Variants
                    {camp.isSample ? ' · Sample Data' : ''}
                  </p>
                  {camp.externalPublishNote && (
                    <p className="text-xs text-emerald-800 mt-1">
                      External launch note: {camp.externalPublishNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <CopyButton
                    text={buildMetaLaunchPack(camp)}
                    label="Copy Meta Ad Pack"
                    size="sm"
                  />
                  <button
                    type="button"
                    disabled={testingPublishId === camp.id}
                    onClick={() => handleAttemptPublish(camp.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {testingPublishId === camp.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Test Publish API Status</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Practical Manual Meta Ads Manager Launch Guide for Indian SMBs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Recommended Manual Launch Checklist (Meta Ads Manager · India)
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 leading-relaxed">
          <li className="space-y-1">
            <p className="font-semibold text-slate-900">01. Set INR Billing & GST Details</p>
            <p>
              Verify your Meta Ad Account currency is set to INR (₹) with UPI / NetBanking or
              credit card billing and optional GSTIN for business tax credits.
            </p>
          </li>
          <li className="space-y-1">
            <p className="font-semibold text-slate-900">02. Pin-Drop Local Catchment Radius</p>
            <p>
              In Ad Set locations, select “People living in or recently in this location” and drop a
              6–10 km pin around your primary neighborhood (e.g., College Road, Nashik).
            </p>
          </li>
          <li className="space-y-1">
            <p className="font-semibold text-slate-900">03. Connect WhatsApp Business or Instant Form</p>
            <p>
              Choose Leads or Engagement objective with Click-to-WhatsApp enabled so mobile users
              can enquire in 2 taps without waiting on slow landing pages.
            </p>
          </li>
          <li className="space-y-1">
            <p className="font-semibold text-slate-900">04. Paste Approved Copy & Log Status</p>
            <p>
              Paste all 3 Facebook Ad variants from AdSpark AI to test hooks, then open the campaign
              and mark it as Published with your live launch date for clean team records.
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}
