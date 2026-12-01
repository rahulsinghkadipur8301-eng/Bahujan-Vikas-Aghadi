import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Database,
  FileWarning,
  GitBranch,
  HelpCircle,
  Info,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users
} from 'lucide-react';
import { OpsLang, StaffProfile, StaffRole, formatIsoDateTime, opsFetch } from './opsApi';

/* -------------------------------------------------------------------------- */
/*  1. MEMBER REFERRALS & SOURCE RECONCILIATION PANEL                         */
/* -------------------------------------------------------------------------- */

interface ReferralsResponse {
  counts: {
    totalIssued: number;
    directCount: number;
    repCount: number;
    memberReferralCount: number;
    namedPersonReferralCount: number;
  };
  reconciliation: {
    sumOfSources: number;
    balanced: boolean;
    discrepancy: number;
  };
  recentReferrals: Array<{
    id: number;
    newMembershipCode: string;
    referralType: string;
    referralCodeUsed: string;
    referringMemberCode: string | null;
    referringRepId: string | null;
    referringRepWardNumber: number | null;
    referringNamedOwnerId: string | null;
    attributionStatus: string;
    correctionNote: string | null;
    createdAt: string;
    memberResidentialWard: number | null;
  }>;
  topMemberReferrers: Array<{
    referringMemberCode: string;
    referredCount: number;
  }>;
  topNamedReferrers?: Array<{
    namedOwnerId: string;
    fullName: string;
    roleCategory: string;
    activeReferralCode: string;
    referredCount: number;
  }>;
}

export const OpsReferralsPanel: React.FC<{
  token: string;
  staff?: StaffProfile;
  lang: OpsLang;
}> = ({ token, staff, lang }) => {
  const [data, setData] = useState<ReferralsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [correctingId, setCorrectingId] = useState<number | null>(null);
  const [correctionStatus, setCorrectionStatus] = useState<'voided' | 'corrected'>('voided');
  const [correctionNote, setCorrectionNote] = useState('');
  const [busy, setBusy] = useState(false);

  const canManageReferrals = Boolean(staff?.permissions.includes('referrals:manage'));
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await opsFetch<ReferralsResponse>('/referrals', { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load referral reconciliation.');
      return;
    }
    setData(res.data);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCorrectAttribution = async (e: React.FormEvent, id: number) => {
    e.preventDefault();
    if (!canManageReferrals || busy || correctionNote.trim().length < 8) return;
    setBusy(true);
    setError('');
    setFeedback('');
    const res = await opsFetch<{ ok: boolean }>(`/referrals/${id}/correct`, {
      method: 'PATCH',
      token,
      body: {
        attributionStatus: correctionStatus,
        correctionNote: correctionNote.trim()
      }
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.message || 'Unable to update referral attribution.');
      return;
    }
    setCorrectingId(null);
    setCorrectionNote('');
    setFeedback(
      tr(
        `Referral attribution #${id} marked ${correctionStatus} and logged in audit trail.`,
        `संदर्भ नोंद #${id} ${correctionStatus} म्हणून अद्ययावत झाली.`
      )
    );
    await load();
  };

  return (
    <div className="space-y-5" data-testid="ops-referrals-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr('Referrals & 4-Source Reconciliation', 'संदर्भ व ४-स्रोत मेळ')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Single primary enrollment source per member. Residential ward is tracked separately from any referring representative or named individual.',
              'प्रत्येक सदस्यासाठी एकच मूळ नोंदणी स्रोत. निवासी प्रभाग आणि संदर्भ व्यक्ती स्वतंत्रपणे नोंदवले जातात.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          aria-label="Refresh referrals"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Total Issued', 'एकूण जारी')}
              </p>
              <p className="text-2xl font-extrabold text-[#10285D] mt-1 font-mono">
                {data.counts.totalIssued.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Direct Website', 'थेट संकेतस्थळ')}
              </p>
              <p className="text-2xl font-extrabold text-[#15243A] mt-1 font-mono">
                {data.counts.directCount.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Ward Rep', 'प्रभाग प्रतिनिधी')}
              </p>
              <p className="text-2xl font-extrabold text-[#073997] mt-1 font-mono">
                {data.counts.repCount.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Member Referral', 'सदस्य संदर्भ')}
              </p>
              <p className="text-2xl font-extrabold text-[#073997] mt-1 font-mono">
                {data.counts.memberReferralCount.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4 col-span-2 lg:col-span-1">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                {tr('Named Individual', 'व्यक्तिनिहाय')}
              </p>
              <p className="text-2xl font-extrabold text-[#073997] mt-1 font-mono">
                {(data.counts.namedPersonReferralCount ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div
            data-testid="ops-referrals-reconciliation"
            className={`rounded-xl border px-4 py-3 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
              data.reconciliation.balanced
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {data.reconciliation.balanced ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
              )}
              <span>
                {data.reconciliation.balanced
                  ? tr(
                      'Reconciled: Total = Direct + Ward Rep + Member Referral + Named-Person Referral',
                      'मेळ अचूक आहे: एकूण = थेट + प्रभाग प्रतिनिधी + सदस्य संदर्भ + व्यक्तिनिहाय संदर्भ'
                    )
                  : `Discrepancy detected: ${data.reconciliation.discrepancy}`}
              </span>
            </span>
            <span className="font-mono">
              {data.counts.totalIssued} = {data.counts.directCount} + {data.counts.repCount} +{' '}
              {data.counts.memberReferralCount} + {data.counts.namedPersonReferralCount ?? 0}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC] flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#073997]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
                  {tr('Recent Referral Attributions (Residential vs. Referrer)', 'अलीकडील संदर्भ नोंदी')}
                </h3>
              </div>

              {data.recentReferrals.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  {tr('No referral enrollments recorded yet.', 'अद्याप कोणत्याही संदर्भ नोंदण्या नाहीत.')}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentReferrals.map((r) => (
                    <div key={r.id} className="p-3.5 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#073997]">{r.newMembershipCode}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-700">
                            {r.referralType}
                          </span>
                          <span className="font-mono font-semibold text-[#10285D]">
                            {r.referralCodeUsed}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              r.attributionStatus === 'active'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}
                          >
                            {r.attributionStatus}
                          </span>
                        </div>

                        {canManageReferrals && r.attributionStatus === 'active' && (
                          <button
                            type="button"
                            onClick={() => {
                              setCorrectingId(correctingId === r.id ? null : r.id);
                              setCorrectionNote('');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 cursor-pointer"
                          >
                            {tr('Void / Correct', 'दुरुस्ती / रद्द')}
                          </button>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-500">
                        Member Residential Ward:{' '}
                        <strong className="text-slate-700">
                          {r.memberResidentialWard ? `Ward ${r.memberResidentialWard}` : 'Unconfirmed'}
                        </strong>
                        {r.referringRepWardNumber ? ` · Rep Ward: Ward ${r.referringRepWardNumber}` : ''}
                        {' · '}
                        {formatIsoDateTime(r.createdAt)}
                      </p>

                      {r.correctionNote && (
                        <p className="text-[11px] text-amber-900 bg-amber-50 rounded px-2.5 py-1">
                          Audit note: {r.correctionNote}
                        </p>
                      )}

                      {correctingId === r.id && canManageReferrals && (
                        <form
                          onSubmit={(e) => void handleCorrectAttribution(e, r.id)}
                          className="rounded-lg bg-[#F7F9FC] border border-slate-200 p-2.5 flex flex-col sm:flex-row gap-2"
                        >
                          <select
                            value={correctionStatus}
                            onChange={(e) =>
                              setCorrectionStatus(e.target.value as 'voided' | 'corrected')
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                          >
                            <option value="voided">Void Attribution (Revert to DIRECT)</option>
                            <option value="corrected">Mark Corrected (Audit Note)</option>
                          </select>
                          <input
                            type="text"
                            required
                            minLength={8}
                            value={correctionNote}
                            onChange={(e) => setCorrectionNote(e.target.value)}
                            placeholder="Mandatory audit reason (min 8 chars)"
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                          <button
                            type="submit"
                            disabled={busy}
                            className="px-3 py-1.5 rounded-lg bg-[#073997] text-white font-bold cursor-pointer"
                          >
                            Save
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC]">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
                    {tr('Top Named-Person Referrers', 'आघाडीचे व्यक्तिनिहाय संदर्भकर्ते')}
                  </h3>
                </div>
                {!data.topNamedReferrers || data.topNamedReferrers.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500">
                    {tr('No named-person referrals yet.', 'अद्याप व्यक्तिनिहाय संदर्भ नाहीत.')}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.topNamedReferrers.map((row) => (
                      <div
                        key={row.namedOwnerId}
                        className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#15243A] truncate">{row.fullName}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            <span className="font-mono text-[#073997]">{row.activeReferralCode}</span> ·{' '}
                            {row.roleCategory}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-[#073997] shrink-0">
                          {row.referredCount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC]">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
                    {tr('Top Member Referrers', 'आघाडीचे सदस्य संदर्भकर्ते')}
                  </h3>
                </div>
                {data.topMemberReferrers.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500">
                    {tr('No member-to-member referrals yet.', 'अद्याप सदस्य-ते-सदस्य संदर्भ नाहीत.')}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.topMemberReferrers.map((row) => (
                      <div
                        key={row.referringMemberCode}
                        className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-mono font-semibold text-[#15243A] truncate">
                          {row.referringMemberCode}
                        </span>
                        <span className="font-mono font-bold text-[#073997] shrink-0">
                          {row.referredCount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  2. DUPLICATE REGISTRATION REVIEW PANEL (NEVER AUTO-MERGE)                 */
/* -------------------------------------------------------------------------- */

interface DuplicateCaseRow {
  caseNumber: string;
  primaryMembershipCode: string;
  relatedMembershipCode: string | null;
  flagType: string;
  status: string;
  summary: string;
  decisionNote: string | null;
  resolvedByStaffEmail: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export const OpsDuplicatesPanel: React.FC<{
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
}> = ({ token, staff, lang }) => {
  const [cases, setCases] = useState<DuplicateCaseRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [activeCase, setActiveCase] = useState<string | null>(null);
  const [decisionStatus, setDecisionStatus] = useState<
    'distinct_confirmed' | 'clarification_requested' | 'duplicate_resolved'
  >('distinct_confirmed');
  const [decisionNote, setDecisionNote] = useState('');

  const canResolve = staff.permissions.includes('duplicates:resolve');
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
    const res = await opsFetch<{ cases: DuplicateCaseRow[] }>(`/duplicates${qs}`, { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load duplicate review queue.');
      return;
    }
    setCases(res.data.cases);
  }, [token, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDecision = async (e: React.FormEvent, caseNumber: string) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await opsFetch<{ case: DuplicateCaseRow }>(
      `/duplicates/${encodeURIComponent(caseNumber)}`,
      {
        method: 'PATCH',
        token,
        body: { status: decisionStatus, decisionNote }
      }
    );
    if (!res.ok) {
      setError(res.message || 'Unable to save review decision.');
      return;
    }
    setActiveCase(null);
    setDecisionNote('');
    setFeedback(
      tr(
        `Decision recorded for ${caseNumber}. No records were auto-merged.`,
        `${caseNumber} साठी निर्णय नोंदवला गेला.`
      )
    );
    await load();
  };

  return (
    <div className="space-y-5" data-testid="ops-duplicates-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr('Duplicate Registration Review', 'दुबार नोंदणी तपासणी')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Shared household phones are common. Records are NEVER auto-merged or silently deleted; every flag requires controlled human review.',
              'एकाच कुटुंबातील सदस्यांचा मोबाईल क्रमांक एकच असू शकतो. नोंदी कधीही आपोआप विलीन केल्या जात नाहीत.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#15243A]"
          >
            <option value="">All Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="distinct_confirmed">Distinct Confirmed</option>
            <option value="clarification_requested">Clarification Requested</option>
            <option value="duplicate_resolved">Duplicate Resolved</option>
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Refresh duplicates"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">{error}</div>}
      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">{feedback}</div>}

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading review queue…</div>
        ) : cases.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
            <FileWarning className="w-6 h-6 text-slate-300 mx-auto" />
            <p>{tr('No duplicate registration flags in this filter.', 'या वर्गवारीत कोणत्याही दुबार नोंदी नाहीत.')}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {cases.map((item) => (
              <div key={item.caseNumber} className="p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#10285D]">{item.caseNumber}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-semibold text-[10.5px] text-slate-700">
                        {item.flagType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10.5px] font-bold uppercase ${
                          item.status === 'pending_review'
                            ? 'bg-amber-50 text-amber-900 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {item.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-[#15243A]">
                      Primary: <strong className="font-mono text-[#073997]">{item.primaryMembershipCode}</strong>
                      {item.relatedMembershipCode && (
                        <>
                          {' '}
                          · Related:{' '}
                          <strong className="font-mono text-[#073997]">{item.relatedMembershipCode}</strong>
                        </>
                      )}
                    </p>
                    <p className="text-slate-600">{item.summary}</p>
                    {item.decisionNote && (
                      <p className="text-[11px] text-slate-500">
                        Decision note: {item.decisionNote} ({item.resolvedByStaffEmail} ·{' '}
                        {formatIsoDateTime(item.resolvedAt)})
                      </p>
                    )}
                  </div>

                  {canResolve && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCase(activeCase === item.caseNumber ? null : item.caseNumber);
                        setDecisionNote(item.decisionNote || '');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#073997]/30 text-[#073997] hover:bg-[#F7F9FC] font-bold cursor-pointer"
                    >
                      {tr('Record Decision', 'निर्णय नोंदवा')}
                    </button>
                  )}
                </div>

                {activeCase === item.caseNumber && canResolve && (
                  <form
                    onSubmit={(e) => void handleDecision(e, item.caseNumber)}
                    className="rounded-lg bg-[#F7F9FC] border border-slate-200 p-3 flex flex-col sm:flex-row gap-2"
                  >
                    <select
                      value={decisionStatus}
                      onChange={(e) =>
                        setDecisionStatus(
                          e.target.value as
                            | 'distinct_confirmed'
                            | 'clarification_requested'
                            | 'duplicate_resolved'
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                    >
                      <option value="distinct_confirmed">Distinct Individuals Confirmed</option>
                      <option value="clarification_requested">Clarification Requested</option>
                      <option value="duplicate_resolved">Duplicate Resolved</option>
                    </select>
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="Mandatory audit review note (min 6 chars)"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg bg-[#073997] text-white font-bold cursor-pointer"
                    >
                      Save
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  3. MEMBER SUPPORT CENTRE (10 CATEGORIES & 5 STATES)                       */
/* -------------------------------------------------------------------------- */

interface SupportCaseRow {
  caseNumber: string;
  category: string;
  status: string;
  membershipCodeRef: string | null;
  assignedStaffEmail: string | null;
  summary: string;
  resolutionNotes: string | null;
  createdByStaffEmail: string;
  createdAt: string;
  updatedAt: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  lost_card_or_number: 'Lost Card / Membership Number',
  qr_lookup_failure: 'QR Scan / Lookup Failure',
  photo_reupload_request: 'Member Photo Re-upload Request',
  name_or_address_correction: 'Name / Address Correction',
  wrong_ward_correction: 'Wrong Ward Correction Request',
  language_change: 'Card Language Preference Update',
  referral_code_issue: 'Referral Code Attribution Issue',
  duplicate_registration_help: 'Duplicate Registration Review Help',
  membership_cancellation_request: 'Membership Cancellation Request',
  privacy_data_request: 'Privacy / Personal Data Request'
};

export const OpsSupportPanel: React.FC<{
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
}> = ({ token, staff, lang }) => {
  const [cases, setCases] = useState<SupportCaseRow[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // New case form
  const [category, setCategory] = useState('lost_card_or_number');
  const [membershipCodeRef, setMembershipCodeRef] = useState('');
  const [summary, setSummary] = useState('');

  // Status update inline
  const [editingCase, setEditingCase] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState('in_progress');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const canManage = staff.permissions.includes('support:manage');
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
    const res = await opsFetch<{
      categories: string[];
      statuses: string[];
      cases: SupportCaseRow[];
    }>(`/support-cases${qs}`, { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load support cases.');
      return;
    }
    setCategories(res.data.categories);
    setStatuses(res.data.statuses);
    setCases(res.data.cases);
    if (res.data.categories.length > 0 && !res.data.categories.includes(category)) {
      setCategory(res.data.categories[0]);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await opsFetch<{ case: SupportCaseRow }>('/support-cases', {
      method: 'POST',
      token,
      body: {
        category,
        membershipCodeRef: membershipCodeRef.trim() || undefined,
        summary
      }
    });
    if (!res.ok || !res.data?.case) {
      setError(res.message || 'Unable to create support case.');
      return;
    }
    setSummary('');
    setMembershipCodeRef('');
    setFeedback(
      tr(
        `Support case ${res.data.case.caseNumber} opened.`,
        `सहाय्य प्रकरण ${res.data.case.caseNumber} नोंदवले गेले.`
      )
    );
    await load();
  };

  const handleUpdate = async (e: React.FormEvent, caseNumber: string) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await opsFetch<{ case: SupportCaseRow }>(
      `/support-cases/${encodeURIComponent(caseNumber)}`,
      {
        method: 'PATCH',
        token,
        body: { status: nextStatus, resolutionNotes }
      }
    );
    if (!res.ok) {
      setError(res.message || 'Unable to update support case.');
      return;
    }
    setEditingCase(null);
    setResolutionNotes('');
    setFeedback(tr(`Support case ${caseNumber} updated to ${nextStatus}.`, `प्रकरण ${caseNumber} अद्ययावत झाले.`));
    await load();
  };

  return (
    <div className="space-y-5" data-testid="ops-support-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr('Member Support Centre', 'सदस्य सहाय्य केंद्र')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Track and resolve member support requests across all 10 official categories and 5 lifecycle states.',
              'सर्व १० अधिकृत सहाय्य प्रकार व ५ टप्प्यांवर सदस्य विनंत्यांचे व्यवस्थापन.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
          >
            <option value="">All States</option>
            {(statuses.length > 0
              ? statuses
              : ['open', 'in_progress', 'waiting_for_member', 'resolved', 'closed']
            ).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Refresh support cases"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">{error}</div>}
      {feedback && (
        <div data-testid="ops-support-feedback" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      {canManage && (
        <form
          onSubmit={handleCreate}
          data-testid="ops-create-support-form"
          className="rounded-xl bg-white border border-slate-200 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#10285D]">
            <Plus className="w-4 h-4 text-[#073997]" />
            <span>{tr('Log Member Support Case', 'नवीन सदस्य सहाय्य प्रकरण नोंदवा')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              data-testid="ops-support-category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            >
              {(categories.length > 0 ? categories : Object.keys(CATEGORY_LABELS)).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat] || cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              data-testid="ops-support-code-input"
              value={membershipCodeRef}
              onChange={(e) => setMembershipCodeRef(e.target.value)}
              placeholder="Optional BVA-XXXXX (or legacy code)"
              className="px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs"
            />
            <input
              type="text"
              data-testid="ops-support-summary-input"
              required
              minLength={8}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={tr('Brief case summary (min 8 chars)', 'प्रकरणाचा संक्षिप्त तपशील')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button
              type="submit"
              data-testid="ops-support-submit-btn"
              className="px-4 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-bold cursor-pointer"
            >
              {tr('Open Support Case', 'प्रकरण उघडा')}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading support queue…</div>
        ) : cases.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
            <HelpCircle className="w-6 h-6 text-slate-300 mx-auto" />
            <p>{tr('No support cases recorded yet.', 'अद्याप कोणतेही सहाय्य प्रकरण नाही.')}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {cases.map((c) => (
              <div key={c.caseNumber} className="p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#10285D]">{c.caseNumber}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-semibold text-[10.5px] text-slate-700">
                        {CATEGORY_LABELS[c.category] || c.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10.5px] font-bold uppercase ${
                          c.status === 'resolved' || c.status === 'closed'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-blue-50 text-[#073997] border border-blue-200'
                        }`}
                      >
                        {c.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-[#15243A] font-medium">{c.summary}</p>
                    <p className="text-[11px] text-slate-500">
                      {c.membershipCodeRef ? (
                        <>
                          Member: <span className="font-mono font-semibold text-[#073997]">{c.membershipCodeRef}</span> ·{' '}
                        </>
                      ) : null}
                      Assigned: {c.assignedStaffEmail || c.createdByStaffEmail} · Updated{' '}
                      {formatIsoDateTime(c.updatedAt)}
                    </p>
                    {c.resolutionNotes && (
                      <p className="text-[11px] text-emerald-800 bg-emerald-50/70 border border-emerald-100 rounded px-2.5 py-1">
                        Resolution: {c.resolutionNotes}
                      </p>
                    )}
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCase(editingCase === c.caseNumber ? null : c.caseNumber);
                        setNextStatus(c.status);
                        setResolutionNotes(c.resolutionNotes || '');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
                    >
                      {tr('Update State', 'स्थिती बदला')}
                    </button>
                  )}
                </div>

                {editingCase === c.caseNumber && canManage && (
                  <form
                    onSubmit={(e) => void handleUpdate(e, c.caseNumber)}
                    className="rounded-lg bg-[#F7F9FC] border border-slate-200 p-3 flex flex-col sm:flex-row gap-2"
                  >
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                    >
                      {(statuses.length > 0
                        ? statuses
                        : ['open', 'in_progress', 'waiting_for_member', 'resolved', 'closed']
                      ).map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Resolution notes / follow-up details"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg bg-[#073997] text-white font-bold cursor-pointer"
                    >
                      Save
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  4. STAFF ACCOUNTS, ACTIVE SESSIONS & APPEND-ONLY AUDIT LOGS               */
/* -------------------------------------------------------------------------- */

interface StaffAccountRow {
  id: number;
  email: string;
  fullName: string;
  role: StaffRole;
  mfaEnabled: boolean;
  status: string;
  failedLoginCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

interface ActiveSessionRow {
  sessionId: string;
  staffAccountId: number;
  mfaVerified: boolean;
  expiresAt: string;
  createdAt: string;
  staffEmail: string;
  staffRole: string;
}

interface AuditLogRow {
  id: number;
  staffEmail: string;
  staffRole: string;
  actionType: string;
  targetRef: string | null;
  outcome: string;
  reasonOrCase: string | null;
  clientIp: string | null;
  createdAt: string;
}

export const OpsStaffAndAuditPanel: React.FC<{
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
}> = ({ token, staff, lang }) => {
  const canReadStaff = staff.permissions.includes('staff:read');
  const canManageStaff = staff.permissions.includes('staff:manage');
  const canReadAudit = staff.permissions.includes('audit:read');

  const [roles, setRoles] = useState<Array<{ role: StaffRole; en: string; mr: string }>>([]);
  const [accounts, setAccounts] = useState<StaffAccountRow[]>([]);
  const [sessions, setSessions] = useState<ActiveSessionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Provision staff form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('support_agent');
  const [password, setPassword] = useState('');

  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const tasks: Array<Promise<void>> = [];

    if (canReadStaff) {
      tasks.push(
        opsFetch<{
          roles: Array<{ role: StaffRole; en: string; mr: string }>;
          accounts: StaffAccountRow[];
          activeSessions: ActiveSessionRow[];
        }>('/staff', { token }).then((res) => {
          if (res.ok && res.data) {
            setRoles(res.data.roles);
            setAccounts(res.data.accounts);
            setSessions(res.data.activeSessions);
          } else {
            setError(res.message || 'Unable to load staff accounts.');
          }
        })
      );
    }

    if (canReadAudit) {
      tasks.push(
        opsFetch<{ logs: AuditLogRow[] }>('/audit-logs?limit=60', { token }).then((res) => {
          if (res.ok && res.data) {
            setAuditLogs(res.data.logs);
          } else if (!error) {
            setError(res.message || 'Unable to load audit logs.');
          }
        })
      );
    }

    await Promise.all(tasks);
    setLoading(false);
  }, [token, canReadStaff, canReadAudit]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleProvisionStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await opsFetch<{ account: StaffAccountRow }>('/staff', {
      method: 'POST',
      token,
      body: { fullName, email, role, password }
    });
    if (!res.ok) {
      setError(res.message || 'Unable to provision staff account.');
      return;
    }
    setFullName('');
    setEmail('');
    setPassword('');
    setFeedback(
      tr(
        'Staff account provisioned. The user must enroll TOTP MFA on first sign-in.',
        'कर्मचारी खाते तयार झाले. पहिल्या लॉगिनला अनिवार्य TOTP MFA सेट करावे लागेल.'
      )
    );
    await load();
  };

  const handleToggleStaffStatus = async (account: StaffAccountRow) => {
    const next = account.status === 'active' ? 'suspended' : 'active';
    setError('');
    setFeedback('');
    const res = await opsFetch(`/staff/${account.id}`, {
      method: 'PATCH',
      token,
      body: { status: next }
    });
    if (!res.ok) {
      setError(res.message || 'Could not update staff account status.');
      return;
    }
    setFeedback(`Account ${account.email} set to ${next}.`);
    await load();
  };

  const handleRevokeSession = async (sessionId: string) => {
    setError('');
    setFeedback('');
    const res = await opsFetch(`/staff/sessions/${encodeURIComponent(sessionId)}/revoke`, {
      method: 'POST',
      token
    });
    if (!res.ok) {
      setError(res.message || 'Could not revoke session.');
      return;
    }
    setFeedback('Active session revoked immediately.');
    await load();
  };

  return (
    <div className="space-y-6" data-testid="ops-staff-audit-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr('Staff Accounts, Active Sessions & Audit Logs', 'कर्मचारी खाती, सत्रे व ऑडिट लॉग')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Individual named staff credentials, server-enforced least-privilege RBAC, revocable sessions, and append-only audit history.',
              'वैयक्तिक कर्मचारी खाती, भूमिका-आधारित अधिकार, सत्र नियंत्रण आणि अपरिवर्तनीय ऑडिट लॉग.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          aria-label="Refresh security data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">{error}</div>}
      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">{feedback}</div>}

      {canManageStaff && (
        <form
          onSubmit={handleProvisionStaff}
          className="rounded-xl bg-white border border-slate-200 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#10285D]">
            <UserPlus className="w-4 h-4 text-[#073997]" />
            <span>{tr('Provision Individual Staff Account', 'नवीन कर्मचारी खाते तयार करा')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Staff Full Name"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@bva-operations.org"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            >
              {roles.map((r) => (
                <option key={r.role} value={r.role}>
                  {lang === 'mr' ? r.mr : r.en}
                </option>
              ))}
            </select>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Initial Password (12+ chars)"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-bold cursor-pointer"
            >
              {tr('Create Account', 'खाते तयार करा')}
            </button>
          </div>
        </form>
      )}

      {canReadStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Staff Accounts */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#073997]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
                {tr('Staff Accounts', 'कर्मचारी खाती')} ({accounts.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {accounts.map((acc) => (
                <div key={acc.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#10285D] truncate">{acc.fullName}</p>
                    <p className="text-[11px] text-slate-600 truncate">
                      {acc.email} · <span className="font-semibold">{acc.role}</span>
                    </p>
                    <p className="text-[10.5px] text-slate-500">
                      MFA: {acc.mfaEnabled ? 'Enrolled' : 'Pending first login'} · Status: {acc.status}
                    </p>
                  </div>
                  {canManageStaff && acc.id !== staff.id && (
                    <button
                      type="button"
                      onClick={() => void handleToggleStaffStatus(acc)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                    >
                      {acc.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Active Sessions */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#073997]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
                {tr('Active Server Sessions', 'सक्रिय सत्रे')} ({sessions.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {sessions.map((s) => (
                <div key={s.sessionId} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#15243A] truncate">{s.staffEmail}</p>
                    <p className="text-[11px] text-slate-500">
                      {s.staffRole} · MFA {s.mfaVerified ? 'Verified' : 'Pending'} · Expires{' '}
                      {formatIsoDateTime(s.expiresAt)}
                    </p>
                  </div>
                  {canManageStaff && (
                    <button
                      type="button"
                      onClick={() => void handleRevokeSession(s.sessionId)}
                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-[11px] font-bold hover:bg-rose-100 shrink-0 cursor-pointer"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {canReadAudit && (
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden" data-testid="ops-audit-logs-table">
          <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
              <ClipboardList className="w-4 h-4 text-[#073997]" />
              {tr('Append-Only Audit Trail (Immutable)', 'अपरिवर्तनीय ऑडिट लॉग')}
            </span>
            <span className="text-[11px] text-slate-500">{auditLogs.length} recent events</span>
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10.5px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-bold">Time</th>
                  <th className="px-4 py-2.5 font-bold">Staff Actor</th>
                  <th className="px-4 py-2.5 font-bold">Action</th>
                  <th className="px-4 py-2.5 font-bold">Target</th>
                  <th className="px-4 py-2.5 font-bold">Outcome</th>
                  <th className="px-4 py-2.5 font-bold">Reason / Case</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F7F9FC]/60">
                    <td className="px-4 py-2 text-[11px] text-slate-500 whitespace-nowrap">
                      {formatIsoDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-2 font-semibold text-[#15243A]">
                      {log.staffEmail}
                      <span className="block text-[10px] font-normal text-slate-500">{log.staffRole}</span>
                    </td>
                    <td className="px-4 py-2 font-mono font-bold text-[#10285D]">{log.actionType}</td>
                    <td className="px-4 py-2 font-mono text-[11px] text-slate-700">{log.targetRef || '—'}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          log.outcome === 'allowed'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-rose-50 text-rose-800'
                        }`}
                      >
                        {log.outcome}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-[11px] text-slate-600 max-w-xs truncate">
                      {log.reasonOrCase || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3.5 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#10285D]">{log.actionType}</span>
                  <span className="text-[10.5px] font-bold uppercase text-emerald-800">{log.outcome}</span>
                </div>
                <p className="text-slate-600">{log.staffEmail} · {log.targetRef || '—'}</p>
                {log.reasonOrCase && <p className="text-[11px] text-slate-500">{log.reasonOrCase}</p>}
                <p className="text-[10.5px] text-slate-400">{formatIsoDateTime(log.createdAt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  5. LIVE SYSTEM HEALTH (REAL DIAGNOSTICS — ZERO FAKE GREEN CHECKS)         */
/* -------------------------------------------------------------------------- */

interface HealthResponse {
  checkedAt: string;
  database: {
    connected: boolean;
    latencyMs?: number;
    databaseName?: string;
    sizeBytes?: number;
    membershipRows?: number;
    photoRows?: number;
    auditRows?: number;
    error?: string;
  };
  checks?: Array<{
    id: string;
    label: string;
    status: 'healthy' | 'warning' | 'degraded' | 'info';
    detail: string;
  }>;
  errors24h?: Array<{
    endpoint: string;
    statusCode: number;
    errorCode: string;
    total: number;
  }>;
}

export const OpsHealthPanel: React.FC<{
  token: string;
  lang: OpsLang;
}> = ({ token, lang }) => {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await opsFetch<HealthResponse>('/health', { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to run live system health probe.');
      return;
    }
    setData(res.data);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const formatMb = (bytes?: number) => {
    if (typeof bytes !== 'number' || Number.isNaN(bytes)) return '—';
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-5" data-testid="ops-health-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr('Live System Health & Diagnostics', 'प्रणाली स्थिती व थेट तपासणी')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Real PostgreSQL latency, storage footprint, configuration checks, and 24-hour API telemetry. Unverified external infrastructure is explicitly flagged.',
              'प्रत्यक्ष Cloud SQL वेग, स्टोरेज, सुरक्षा संरचना आणि मागील २४ तासांतील तांत्रिक नोंदी.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{tr('Run Live Probe', 'पुन्हा तपासा')}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Database className="w-3.5 h-3.5 text-[#073997]" />
                <span>PostgreSQL Latency</span>
              </div>
              <p className="text-2xl font-extrabold text-[#10285D] mt-1 font-mono">
                {data.database.connected ? `${data.database.latencyMs ?? 0} ms` : 'OFFLINE'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{data.database.databaseName || '—'}</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Database Footprint</p>
              <p className="text-2xl font-extrabold text-[#10285D] mt-1 font-mono">
                {formatMb(data.database.sizeBytes)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Live pg_database_size</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Saved Records / Photos</p>
              <p className="text-2xl font-extrabold text-[#10285D] mt-1 font-mono">
                {(data.database.membershipRows ?? 0).toLocaleString('en-IN')} /{' '}
                {(data.database.photoRows ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">bva_memberships / bva_member_photos</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Audit Events Stored</p>
              <p className="text-2xl font-extrabold text-[#10285D] mt-1 font-mono">
                {(data.database.auditRows ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Checked {formatIsoDateTime(data.checkedAt)}</p>
            </div>
          </div>

          {data.checks && (
            <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#073997]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
                  {tr('Live Infrastructure & Security Checks', 'प्रत्यक्ष सुरक्षा व प्रणाली तपासणी')}
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {data.checks.map((chk) => (
                  <div key={chk.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[#10285D]">{chk.label}</p>
                      <p className="text-slate-600 mt-0.5">{chk.detail}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold uppercase text-[10.5px] shrink-0 self-start sm:self-center ${
                        chk.status === 'healthy'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : chk.status === 'warning'
                          ? 'bg-amber-50 text-amber-900 border border-amber-200'
                          : chk.status === 'degraded'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {chk.status === 'healthy' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {chk.status === 'warning' && <AlertTriangle className="w-3.5 h-3.5" />}
                      {chk.status === 'info' && <Info className="w-3.5 h-3.5" />}
                      <span>{chk.status}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-[#F7F9FC] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#073997]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10285D]">
                {tr('24-Hour API Error Telemetry', 'मागील २४ तासांतील तांत्रिक त्रुटी')}
              </h3>
            </div>
            {!data.errors24h || data.errors24h.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                {tr('Zero 4xx/5xx telemetry failures recorded in the last 24 hours.', 'मागील २४ तासांत कोणत्याही तांत्रिक त्रुटी नाहीत.')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.errors24h.map((errRow, idx) => (
                  <div key={idx} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#15243A]">
                      {errRow.endpoint} · HTTP {errRow.statusCode} ({errRow.errorCode})
                    </span>
                    <span className="font-mono font-bold text-rose-700">{errRow.total}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
