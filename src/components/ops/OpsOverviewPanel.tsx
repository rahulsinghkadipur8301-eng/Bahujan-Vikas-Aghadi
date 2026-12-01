import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  Users
} from 'lucide-react';
import { OpsLang, formatIsoDateTime, opsFetch } from './opsApi';

interface OverviewResponse {
  generatedAt: string;
  filters: { from: string | null; to: string | null };
  metrics: {
    totalIssued: number;
    active: number;
    cancelledOrRevoked: number;
    directCount: number;
    repCount: number;
    memberReferralCount: number;
    namedPersonReferralCount: number;
    wardVerifiedCount: number;
    wardUnconfirmedCount: number;
    pendingDuplicates: number;
    openSupportCases: number;
    failedEvents24h: number;
    activeRepresentatives: number;
    activeNamedReferralOwners: number;
  };
  reconciliation: {
    sumOfSources: number;
    balanced: boolean;
    discrepancy: number;
  };
  healthSnapshot: {
    databaseConnected: boolean;
    dbLatencyMs: number;
    publicOriginConfigured: boolean;
  };
}

interface OpsOverviewPanelProps {
  token: string;
  lang: OpsLang;
}

export const OpsOverviewPanel: React.FC<OpsOverviewPanelProps> = ({ token, lang }) => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState<OverviewResponse | null>(null);

  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (fromDate) qs.set('from', fromDate);
    if (toDate) qs.set('to', toDate);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await opsFetch<OverviewResponse>(`/overview${suffix}`, { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load overview metrics.');
      return;
    }
    setData(res.data);
  }, [token, fromDate, toDate]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6" data-testid="ops-overview-panel">
      {/* Header & Date Filters */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr('Operations Overview', 'कार्यवाही आढावा')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Live Cloud SQL aggregates across issued memberships, enrollment attribution, and operational queues.',
              'जारी सदस्यत्व नोंदी, संदर्भ विभागणी आणि सहाय्य कामांची थेट PostgreSQL आकडेवारी.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Filter from date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#15243A]"
          />
          <span className="text-xs text-slate-400">–</span>
          <input
            type="date"
            aria-label="Filter to date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#15243A]"
          />
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{tr('Refresh', 'ताजे करा')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Primary Metric Grid — Clean Enterprise Surfaces (No Loud Colored Boxes) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Total Issued Records', 'एकूण जारी नोंदी')}
              </p>
              <p data-testid="ops-metric-total" className="text-2xl font-extrabold text-[#10285D] tabular-nums">
                {data.metrics.totalIssued.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500">
                {tr('Active', 'सक्रिय')}: <strong className="text-emerald-700">{data.metrics.active}</strong> ·{' '}
                {tr('Cancelled', 'रद्द')}: <strong>{data.metrics.cancelledOrRevoked}</strong>
              </p>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Open Support Cases', 'प्रलंबित सहाय्य प्रकरणे')}
              </p>
              <p className="text-2xl font-extrabold text-[#10285D] tabular-nums">
                {data.metrics.openSupportCases.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500">
                {tr('Active member assistance queue', 'सक्रिय सदस्य मदत रांग')}
              </p>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Duplicate Review Flags', 'संभाव्य दुहेरी नोंदी')}
              </p>
              <p className="text-2xl font-extrabold text-[#10285D] tabular-nums">
                {data.metrics.pendingDuplicates.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500">
                {tr('Requires manual review (no auto-merge)', 'मानवी तपासणी आवश्यक')}
              </p>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Failed API Events (24h)', 'अयशस्वी विनंत्या (२४ तास)')}
              </p>
              <p className="text-2xl font-extrabold text-[#10285D] tabular-nums">
                {data.metrics.failedEvents24h.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500">
                {tr('Active Reps', 'सक्रिय प्रतिनिधी')}: <strong>{data.metrics.activeRepresentatives}</strong> ·{' '}
                {tr('Named Codes', 'व्यक्तिनिहाय')}: <strong>{data.metrics.activeNamedReferralOwners ?? 0}</strong>
              </p>
            </div>
          </div>

          {/* Enrollment Source Accounting + Mathematical Reconciliation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#073997]" />
                  <h3 className="text-sm font-extrabold text-[#10285D]">
                    {tr('Enrollment Source Accounting', 'नोंदणी स्रोत हिशोब')}
                  </h3>
                </div>
                <span
                  data-testid="ops-reconciliation-badge"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                    data.reconciliation.balanced
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {data.reconciliation.balanced ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {data.reconciliation.balanced
                      ? tr(
                          'Reconciled: Total = Direct + Rep + Member + Named',
                          'अचूक जुळणी: एकूण = थेट + प्रतिनिधी + सदस्य + व्यक्तिनिहाय'
                        )
                      : `Discrepancy: ${data.reconciliation.discrepancy}`}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3.5">
                  <p className="text-[10.5px] font-bold text-slate-500 uppercase">DIRECT</p>
                  <p className="text-xl font-extrabold text-[#10285D] tabular-nums mt-1">
                    {data.metrics.directCount.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {tr('Self-enrolled directly', 'थेट नोंदणी')}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3.5">
                  <p className="text-[10.5px] font-bold text-slate-500 uppercase">WARD_REP</p>
                  <p className="text-xl font-extrabold text-[#10285D] tabular-nums mt-1">
                    {data.metrics.repCount.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {tr('Nagarsevak / Ward Rep (BVA-XXXXX)', 'नगरसेवक / प्रतिनिधी')}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3.5">
                  <p className="text-[10.5px] font-bold text-slate-500 uppercase">MEMBER_REF</p>
                  <p className="text-xl font-extrabold text-[#10285D] tabular-nums mt-1">
                    {data.metrics.memberReferralCount.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {tr('Existing member (BVA-XXXXX)', 'विद्यमान सदस्य कोड')}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3.5">
                  <p className="text-[10.5px] font-bold text-slate-500 uppercase">NAMED_PERSON</p>
                  <p className="text-xl font-extrabold text-[#10285D] tabular-nums mt-1">
                    {(data.metrics.namedPersonReferralCount ?? 0).toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {tr('Named code (BVA-XXX / XXXX)', 'व्यक्तिनिहाय कोड')}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {tr('Residential Ward Verified', 'निवासी प्रभाग सत्यापित')}:{' '}
                  <strong className="text-[#10285D]">{data.metrics.wardVerifiedCount}</strong> ·{' '}
                  {tr('Unconfirmed', 'असत्यापित')}:{' '}
                  <strong className="text-[#10285D]">{data.metrics.wardUnconfirmedCount}</strong>
                </span>
                <span className="text-[11px] text-slate-400">
                  {tr('Snapshot', 'नोंद वेळ')}: {formatIsoDateTime(data.generatedAt)}
                </span>
              </div>
            </div>

            {/* Live Infrastructure Status Card */}
            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#073997]" />
                <h3 className="text-sm font-extrabold text-[#10285D]">
                  {tr('Live System Probe', 'थेट प्रणाली स्थिती')}
                </h3>
              </div>

              <ul className="space-y-2.5 text-xs">
                <li className="flex items-center justify-between gap-2 py-2 border-b border-slate-100">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <Database className="w-3.5 h-3.5 text-[#073997]" />
                    Cloud SQL PostgreSQL
                  </span>
                  <span className="font-mono font-bold text-emerald-700">
                    {data.healthSnapshot.dbLatencyMs} ms
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 py-2 border-b border-slate-100">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#073997]" />
                    {tr('Public QR Origin', 'सार्वजनिक QR दुवा')}
                  </span>
                  <span
                    className={`font-bold ${
                      data.healthSnapshot.publicOriginConfigured ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {data.healthSnapshot.publicOriginConfigured ? 'Configured' : 'Needs Setup'}
                  </span>
                </li>
                <li className="text-[11px] text-slate-500 leading-relaxed pt-1">
                  {tr(
                    'All numbers reflect live PostgreSQL records only. No synthetic or placeholder production figures are displayed.',
                    'सर्व आकडेवारी थेट PostgreSQL डेटाबेसमधील वास्तविक नोंदींवर आधारित आहे.'
                  )}
                </li>
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
