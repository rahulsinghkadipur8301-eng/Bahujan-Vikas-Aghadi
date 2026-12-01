import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Shield,
  Tag,
  X
} from 'lucide-react';
import { OpsLang, StaffProfile, formatIsoDateTime, opsFetch } from './opsApi';

type RegistryViewFilter = 'all' | 'member' | 'representative' | 'named' | 'inactive';

interface ThreeCharCapacity {
  used: number;
  total: number;
  remaining: number;
  utilizationPct: number;
  level: 'healthy' | 'warning' | 'critical' | 'exhausted';
  recommendFourChar: boolean;
}

interface ReferralCodeRow {
  code: string;
  codeFormat: string;
  ownerType: 'MEMBER' | 'WARD_REPRESENTATIVE' | 'NAMED_PERSON';
  ownerRefId: string;
  ownerDisplayName: string;
  roleCategory: string | null;
  jurisdictionId: string | null;
  assignedWardId: string | null;
  assignedWardNumber: number | null;
  status: 'active' | 'suspended' | 'expired' | 'replaced';
  validFrom: string | null;
  expiresAt: string | null;
  replacedByCode: string | null;
  createdByStaffEmail: string | null;
  createdAt: string;
  attributedMembersCount: number;
  referralLink: string;
}

interface RegistryListResponse {
  page: number;
  limit: number;
  total: number;
  summary: {
    all: number;
    member: number;
    representative: number;
    named: number;
    inactive: number;
  };
  threeCharCapacity: ThreeCharCapacity;
  codes: ReferralCodeRow[];
}

interface CodeDetailResponse {
  detail: ReferralCodeRow & {
    updatedAt: string;
    representativeMeta?: {
      repId: string;
      fullName: string;
      roleType: string;
      officeTitle: string;
      assignedWardNumber: number;
      termStart: string;
      termEnd: string | null;
    } | null;
    namedOwnerMeta?: {
      namedOwnerId: string;
      fullName: string;
      roleCategory: string;
      internalNotes: string;
      authorizedByStaffEmail: string;
    } | null;
  };
  auditEvents: Array<{
    id: number;
    staffEmail: string;
    staffRole: string;
    actionType: string;
    outcome: string;
    reasonOrCase: string | null;
    createdAt: string;
  }>;
}

interface WardOption {
  wardId: string;
  wardNumber: number;
  wardNameEn: string;
  wardNameMr: string;
}

const OWNER_TYPE_LABELS: Record<
  ReferralCodeRow['ownerType'],
  { en: string; mr: string; badgeClass: string }
> = {
  MEMBER: {
    en: 'Member',
    mr: 'सदस्य',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200'
  },
  WARD_REPRESENTATIVE: {
    en: 'Ward Rep / Nagarsevak',
    mr: 'प्रभाग प्रतिनिधी',
    badgeClass: 'bg-blue-50 text-[#073997] border-blue-200'
  },
  NAMED_PERSON: {
    en: 'Named Individual',
    mr: 'व्यक्तिनिहाय अधिकृत',
    badgeClass: 'bg-indigo-50 text-indigo-900 border-indigo-200'
  }
};

const ROLE_CATEGORY_PRESETS = [
  'Party Coordinator',
  'Youth Wing Organizer',
  'Mahila Aghadi Coordinator',
  'Booth / Area Volunteer',
  'Authorized Campaign Lead'
];

export const OpsReferralRegistryPanel: React.FC<{
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
}> = ({ token, staff, lang }) => {
  const canManage = staff.permissions.includes('referrals:manage');
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const [view, setView] = useState<RegistryViewFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [data, setData] = useState<RegistryListResponse | null>(null);
  const [wards, setWards] = useState<WardOption[]>([]);

  // Create Named Referral Code form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [fullName, setFullName] = useState('');
  const [roleCategory, setRoleCategory] = useState(ROLE_CATEGORY_PRESETS[0]);
  const [assignedWardId, setAssignedWardId] = useState('');
  const [codeFormat, setCodeFormat] = useState<'BVA-XXXX' | 'BVA-XXX'>('BVA-XXXX');
  const [validFrom, setValidFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [expiresAt, setExpiresAt] = useState('');
  const [initialStatus, setInitialStatus] = useState<'active' | 'suspended'>('active');
  const [internalNotes, setInternalNotes] = useState('');
  const [authorizationConfirmed, setAuthorizationConfirmed] = useState(false);

  // Code Details Drawer state
  const [drawerCode, setDrawerCode] = useState<string | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerData, setDrawerData] = useState<CodeDetailResponse | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [replaceFormat, setReplaceFormat] = useState<'BVA-XXXX' | 'BVA-XXX'>('BVA-XXXX');
  const [drawerBusy, setDrawerBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({
      view,
      page: String(page),
      limit: '25'
    });
    if (appliedSearch) qs.set('q', appliedSearch);

    const res = await opsFetch<RegistryListResponse>(`/referral-codes?${qs.toString()}`, {
      token
    });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load referral code registry.');
      return;
    }
    setData(res.data);
  }, [token, view, page, appliedSearch]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!staff.permissions.includes('wards:read')) return;
    opsFetch<{ wards: WardOption[] }>('/wards', { token }).then((res) => {
      if (res.ok && res.data?.wards) {
        setWards(res.data.wards);
      }
    });
  }, [token, staff.permissions]);

  const openDrawer = useCallback(
    async (code: string) => {
      setDrawerCode(code);
      setDrawerLoading(true);
      setDrawerData(null);
      setActionReason('');
      const res = await opsFetch<CodeDetailResponse>(
        `/referral-codes/${encodeURIComponent(code)}`,
        { token }
      );
      setDrawerLoading(false);
      if (res.ok && res.data) {
        setDrawerData(res.data);
      } else {
        setError(res.message || 'Unable to load code details.');
      }
    },
    [token]
  );

  const handleCopyText = async (text: string, marker: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(marker);
      window.setTimeout(() => setCopiedCode((cur) => (cur === marker ? null : cur)), 2000);
    } catch {
      // ignore clipboard denial in restricted frames
    }
  };

  const handleCreateNamedCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || createBusy) return;
    setCreateBusy(true);
    setError('');
    setFeedback('');

    const res = await opsFetch<{
      code: string;
      referralLink: string;
      owner: { fullName: string; roleCategory: string };
    }>('/named-referrals', {
      method: 'POST',
      token,
      body: {
        fullName,
        roleCategory,
        jurisdictionId: 'VVCMC',
        assignedWardId: assignedWardId || null,
        codeFormat,
        validFrom,
        expiresAt: expiresAt || null,
        status: initialStatus,
        internalNotes,
        authorizationConfirmed
      }
    });
    setCreateBusy(false);

    if (!res.ok || !res.data?.code) {
      setError(res.message || 'Unable to create named referral code.');
      return;
    }

    const issuedCode = res.data.code;
    setFullName('');
    setInternalNotes('');
    setExpiresAt('');
    setAuthorizationConfirmed(false);
    setShowCreateForm(false);
    setFeedback(
      tr(
        `Issued unique Named-Person Referral Code ${issuedCode} for ${res.data.owner.fullName}.`,
        `${res.data.owner.fullName} यांच्यासाठी अद्वितीय व्यक्तिनिहाय संदर्भ कोड ${issuedCode} जारी झाला.`
      )
    );
    setView('named');
    setPage(1);
    await loadList();
    void openDrawer(issuedCode);
  };

  const handleStatusChange = async (
    code: string,
    nextStatus: 'active' | 'suspended' | 'expired'
  ) => {
    if (!canManage || drawerBusy || actionReason.trim().length < 6) return;
    setDrawerBusy(true);
    setError('');
    setFeedback('');

    const res = await opsFetch<{ ok: boolean }>(`/referral-codes/${encodeURIComponent(code)}/status`, {
      method: 'PATCH',
      token,
      body: {
        status: nextStatus,
        reason: actionReason.trim()
      }
    });
    setDrawerBusy(false);

    if (!res.ok) {
      setError(res.message || 'Failed to update code status.');
      return;
    }

    setActionReason('');
    setFeedback(
      tr(
        `Referral code ${code} status updated to ${nextStatus}. All historical member attributions remain permanently preserved.`,
        `संदर्भ कोड ${code} ची स्थिती ${nextStatus} केली गेली. पूर्वीच्या सर्व नोंदी कायम जतन राहतील.`
      )
    );
    await Promise.all([loadList(), openDrawer(code)]);
  };

  const handleReplaceCode = async (code: string) => {
    if (!canManage || drawerBusy || actionReason.trim().length < 6) return;
    setDrawerBusy(true);
    setError('');
    setFeedback('');

    const res = await opsFetch<{ ok: boolean; oldCode: string; newCode: string }>(
      `/referral-codes/${encodeURIComponent(code)}/replace`,
      {
        method: 'POST',
        token,
        body: {
          codeFormat: replaceFormat,
          reason: actionReason.trim()
        }
      }
    );
    setDrawerBusy(false);

    if (!res.ok || !res.data?.newCode) {
      setError(res.message || 'Unable to issue replacement referral code.');
      return;
    }

    setActionReason('');
    setFeedback(
      tr(
        `Replaced ${res.data.oldCode} with new unique code ${res.data.newCode}. Historical attributions on ${res.data.oldCode} remain intact.`,
        `${res.data.oldCode} ऐवजी नवीन कोड ${res.data.newCode} जारी केला. जुन्या कोडवरील सर्व नोंदी सुरक्षित आहेत.`
      )
    );
    await loadList();
    await openDrawer(res.data.newCode);
  };

  const cap = data?.threeCharCapacity;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  const filterTabs: Array<{ id: RegistryViewFilter; en: string; mr: string; count: number }> = [
    { id: 'all', en: 'All Codes', mr: 'सर्व कोड', count: data?.summary.all ?? 0 },
    { id: 'member', en: 'Member Codes', mr: 'सदस्य कोड', count: data?.summary.member ?? 0 },
    {
      id: 'representative',
      en: 'Representative Codes',
      mr: 'प्रतिनिधी कोड',
      count: data?.summary.representative ?? 0
    },
    {
      id: 'named',
      en: 'Named-Person Codes',
      mr: 'व्यक्तिनिहाय कोड',
      count: data?.summary.named ?? 0
    },
    {
      id: 'inactive',
      en: 'Inactive / Expired',
      mr: 'स्थगित / कालबाह्य',
      count: data?.summary.inactive ?? 0
    }
  ];

  return (
    <div className="space-y-5" data-testid="ops-referral-registry-panel">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr(
              'Referral Code Registry & Named Referral Codes',
              'संदर्भ कोड नोंदवही व व्यक्तिनिहाय संदर्भ कोड'
            )}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Single globally unique Crockford Base32 registry across Members (BVA-XXXXX), Nagarsevaks / Ward Reps (BVA-XXXXX), and Admin-Authorized Named Individuals (BVA-XXX / BVA-XXXX).',
              'सदस्य (BVA-XXXXX), नगरसेवक / प्रभाग प्रतिनिधी (BVA-XXXXX) व अधिकृत व्यक्तिनिहाय (BVA-XXX / BVA-XXXX) कोडसाठी एकच अद्वितीय नोंदवही.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManage && (
            <button
              type="button"
              data-testid="ops-toggle-create-named-btn"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {tr('Create Named Referral Code', 'नवीन व्यक्तिनिहाय कोड तयार करा')}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadList()}
            className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Refresh referral code registry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* BVA-XXX Capacity Governance Strip */}
      {cap && (
        <div
          data-testid="ops-three-char-capacity-bar"
          className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
            cap.level === 'exhausted' || cap.level === 'critical'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : cap.level === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {cap.recommendFourChar ? (
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
            ) : (
              <KeyRound className="w-4 h-4 shrink-0 text-[#073997]" />
            )}
            <span>
              <strong className="font-mono text-[#10285D]">BVA-XXX</strong>{' '}
              {tr('3-character pool capacity:', '३-अक्षरी कोड क्षमता:')}{' '}
              <strong className="font-mono">
                {cap.used.toLocaleString('en-IN')} / {cap.total.toLocaleString('en-IN')}
              </strong>{' '}
              ({cap.utilizationPct}% used · {cap.remaining.toLocaleString('en-IN')} remaining).
              {cap.recommendFourChar && (
                <span className="ml-1 font-bold">
                  {tr(
                    ' Prefer BVA-XXXX (1,048,576 capacity) for new named assignments.',
                    ' नवीन वाटपासाठी BVA-XXXX (१०,४८,५७६ क्षमता) वापरण्याची शिफारस.'
                  )}
                </span>
              )}
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold text-[#073997] shrink-0">
            BVA-XXXX: 1,048,576 · BVA-XXXXX: 33,554,432
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      )}
      {feedback && (
        <div
          role="status"
          data-testid="ops-named-referral-feedback"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Create Named Individual Referral Code Form */}
      {showCreateForm && canManage && (
        <form
          onSubmit={handleCreateNamedCode}
          data-testid="ops-create-named-referral-form"
          className="rounded-xl bg-white border border-[#073997]/25 p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#073997]" />
              <h3 className="text-sm font-extrabold text-[#10285D] font-marathi">
                {tr(
                  'Create Authorized Named-Person Referral Code (BVA-XXX / BVA-XXXX)',
                  'अधिकृत व्यक्तिनिहाय संदर्भ कोड तयार करा (BVA-XXX / BVA-XXXX)'
                )}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="space-y-1">
              <label htmlFor="ops-named-fullname" className="block font-bold text-[#10285D]">
                {tr('Authorized Person Full Name *', 'अधिकृत व्यक्तीचे पूर्ण नाव *')}
              </label>
              <input
                id="ops-named-fullname"
                data-testid="ops-named-fullname-input"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={tr('e.g. Mahesh Patil', 'उदा. महेश पाटील')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ops-named-role" className="block font-bold text-[#10285D]">
                {tr('Role / Category *', 'भूमिका / वर्गवारी *')}
              </label>
              <input
                id="ops-named-role"
                data-testid="ops-named-role-input"
                list="bva-named-role-presets"
                type="text"
                required
                minLength={2}
                maxLength={64}
                value={roleCategory}
                onChange={(e) => setRoleCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              />
              <datalist id="bva-named-role-presets">
                {ROLE_CATEGORY_PRESETS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1">
              <label htmlFor="ops-named-ward" className="block font-bold text-[#10285D]">
                {tr('Optional Ward Assignment (VVCMC)', 'ऐच्छिक प्रभाग नेमणूक (VVCMC)')}
              </label>
              <select
                id="ops-named-ward"
                data-testid="ops-named-ward-select"
                value={assignedWardId}
                onChange={(e) => setAssignedWardId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">{tr('City-wide / No specific ward', 'संपूर्ण शहर / विशिष्ट प्रभाग नाही')}</option>
                {wards.map((w) => (
                  <option key={w.wardId} value={w.wardId}>
                    Ward {w.wardNumber} — {lang === 'mr' ? w.wardNameMr : w.wardNameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <span className="block font-bold text-[#10285D]">
                {tr('Code Format *', 'कोड स्वरूप *')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="ops-named-format-4"
                  aria-pressed={codeFormat === 'BVA-XXXX'}
                  onClick={() => setCodeFormat('BVA-XXXX')}
                  className={`px-3 py-2 rounded-lg border font-mono font-bold cursor-pointer ${
                    codeFormat === 'BVA-XXXX'
                      ? 'bg-[#073997] border-[#073997] text-white'
                      : 'bg-white border-slate-300 text-[#10285D]'
                  }`}
                >
                  BVA-XXXX
                </button>
                <button
                  type="button"
                  data-testid="ops-named-format-3"
                  disabled={cap?.level === 'exhausted'}
                  aria-pressed={codeFormat === 'BVA-XXX'}
                  onClick={() => setCodeFormat('BVA-XXX')}
                  className={`px-3 py-2 rounded-lg border font-mono font-bold cursor-pointer disabled:opacity-40 ${
                    codeFormat === 'BVA-XXX'
                      ? 'bg-[#073997] border-[#073997] text-white'
                      : 'bg-white border-slate-300 text-[#10285D]'
                  }`}
                >
                  BVA-XXX
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="ops-named-valid-from" className="block font-bold text-[#10285D]">
                {tr('Valid From', 'सुरुवातीची तारीख')}
              </label>
              <input
                id="ops-named-valid-from"
                type="date"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="ops-named-expires" className="block font-bold text-[#10285D]">
                  {tr('Expiry (Opt.)', 'अंतिम तारीख')}
                </label>
                <input
                  id="ops-named-expires"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ops-named-status" className="block font-bold text-[#10285D]">
                  {tr('Initial Status', 'सुरुवातीची स्थिती')}
                </label>
                <select
                  id="ops-named-status"
                  value={initialStatus}
                  onChange={(e) => setInitialStatus(e.target.value as 'active' | 'suspended')}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label htmlFor="ops-named-notes" className="block font-bold text-[#10285D]">
              {tr('Internal Operational Notes (Optional)', 'अंतर्गत नोंदी (ऐच्छिक)')}
            </label>
            <input
              id="ops-named-notes"
              type="text"
              maxLength={400}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder={tr(
                'e.g. Virar West membership drive coordinator authorized by district secretary',
                'उदा. जिल्हा सचिवांच्या मंजुरीने विरार पश्चिम नोंदणी मोहीम समन्वयक'
              )}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                data-testid="ops-named-auth-checkbox"
                checked={authorizationConfirmed}
                onChange={(e) => setAuthorizationConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-400 text-[#073997] cursor-pointer"
              />
              <span>
                {tr(
                  'I confirm this named individual is officially authorized for BVA enrollment referrals. This code is a referral identifier only, not a membership card or login credential.',
                  'या व्यक्तीस अधिकृत बविआ संदर्भ नोंदणीसाठी मान्यता आहे याची मी खात्री देतो. हा केवळ संदर्भ कोड आहे, सदस्यत्व कार्ड किंवा लॉगिन पासवर्ड नाही.'
                )}
              </span>
            </label>

            <button
              type="submit"
              data-testid="ops-named-submit-btn"
              disabled={createBusy || !authorizationConfirmed || fullName.trim().length < 2}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#073997] hover:bg-[#10285D] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {createBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{tr('Issue Unique Code', 'अद्वितीय कोड जारी करा')}</span>
            </button>
          </div>
        </form>
      )}

      {/* 5 Segmented Filter Views + Search Bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Referral code categories">
          {filterTabs.map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`ops-registry-tab-${tab.id}`}
                onClick={() => {
                  setView(tab.id);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#10285D] text-white border-b-2 border-[#FFEB00]'
                    : 'bg-[#F7F9FC] text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <span className="font-marathi">{lang === 'mr' ? tab.mr : tab.en}</span>
                <span
                  className={`px-1.5 py-0.5 rounded font-mono text-[10.5px] ${
                    active ? 'bg-white/15 text-[#FFEB00]' : 'bg-white text-slate-600'
                  }`}
                >
                  {tab.count.toLocaleString('en-IN')}
                </span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(searchInput.trim());
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="ops-registry-search-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={tr(
                'Search exact code (BVA-XXXXX / BVA-XXXX / BVA-XXX) or authorized owner name…',
                'कोड (BVA-XXXXX / BVA-XXXX / BVA-XXX) किंवा अधिकृत नाव शोधा…'
              )}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-bold cursor-pointer"
          >
            {tr('Search', 'शोधा')}
          </button>
          {appliedSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setAppliedSearch('');
                setPage(1);
              }}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-600 cursor-pointer"
            >
              {tr('Reset', 'मूळ स्थिती')}
            </button>
          )}
        </form>
      </div>

      {/* Registry Table & Mobile Cards */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading global referral registry…</div>
        ) : !data || data.codes.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            {tr('No referral codes found in this view.', 'या विभागात कोणताही संदर्भ कोड आढळला नाही.')}
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F9FC] border-b border-slate-200 text-[10.5px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Code</th>
                    <th className="px-4 py-3 font-bold">Owner Category</th>
                    <th className="px-4 py-3 font-bold">Assigned Owner</th>
                    <th className="px-4 py-3 font-bold">Ward</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold text-right">Attributed</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.codes.map((row) => {
                    const typeMeta = OWNER_TYPE_LABELS[row.ownerType];
                    return (
                      <tr
                        key={row.code}
                        data-testid={`ops-registry-row-${row.code}`}
                        className="hover:bg-[#F7F9FC]/80"
                      >
                        <td className="px-4 py-2.5">
                          <p className="font-mono font-extrabold text-[#073997] select-all">{row.code}</p>
                          <p className="text-[10px] font-mono text-slate-400">{row.codeFormat}</p>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded border text-[10.5px] font-bold ${typeMeta.badgeClass}`}
                          >
                            {lang === 'mr' ? typeMeta.mr : typeMeta.en}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="font-bold text-[#15243A]">{row.ownerDisplayName}</p>
                          {row.roleCategory && (
                            <p className="text-[11px] text-slate-500">{row.roleCategory}</p>
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-700">
                          {row.assignedWardNumber ? `Ward ${row.assignedWardNumber}` : '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold uppercase ${
                              row.status === 'active'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : row.status === 'replaced'
                                ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-[#10285D]">
                          {row.attributedMembersCount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleCopyText(row.referralLink, row.code)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                              title="Copy referral link"
                              aria-label={`Copy referral link for ${row.code}`}
                            >
                              {copiedCode === row.code ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              data-testid={`ops-registry-inspect-${row.code}`}
                              onClick={() => void openDrawer(row.code)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#073997]/30 bg-white hover:bg-[#073997] hover:text-white text-[#073997] font-bold cursor-pointer transition-colors"
                            >
                              {tr('Details', 'तपशील')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {data.codes.map((row) => {
                const typeMeta = OWNER_TYPE_LABELS[row.ownerType];
                return (
                  <div key={row.code} className="p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-extrabold text-[#073997]">{row.code}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          row.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                    <p className="font-bold text-[#15243A]">{row.ownerDisplayName}</p>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>{lang === 'mr' ? typeMeta.mr : typeMeta.en}</span>
                      <span>
                        Attributed: <strong className="text-[#10285D]">{row.attributedMembersCount}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void openDrawer(row.code)}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#073997] text-white font-bold cursor-pointer"
                      >
                        {tr('Manage / Details', 'तपशील / व्यवस्थापन')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-slate-200 bg-[#F7F9FC] flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  Page <strong>{data.page}</strong> of <strong>{totalPages}</strong> ({data.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Code Details Slide-Over Drawer */}
      {drawerCode && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Referral code details for ${drawerCode}`}
          data-testid="ops-code-details-drawer"
        >
          <div
            className="fixed inset-0 bg-[#10285D]/45 backdrop-blur-[1px]"
            onClick={() => setDrawerCode(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-[#10285D] text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-[10.5px] uppercase tracking-wider text-slate-300">
                  {tr('Referral Code Registry Record', 'संदर्भ कोड तपशील')}
                </p>
                <h3 className="text-lg font-mono font-extrabold text-[#FFEB00]">{drawerCode}</h3>
              </div>
              <button
                type="button"
                data-testid="ops-drawer-close-btn"
                onClick={() => setDrawerCode(null)}
                className="p-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
                aria-label="Close code details drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {drawerLoading || !drawerData ? (
                <div className="py-12 text-center text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#073997]" />
                  Loading code metadata & audit trail…
                </div>
              ) : (
                <>
                  {/* Metadata Grid */}
                  <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-[#10285D]">
                        {drawerData.detail.ownerDisplayName}
                      </span>
                      <span
                        data-testid="ops-drawer-status-badge"
                        className={`px-2 py-0.5 rounded text-[10.5px] font-bold uppercase ${
                          drawerData.detail.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {drawerData.detail.status}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-2 pt-1 text-[11.5px]">
                      <div>
                        <dt className="text-slate-500">Category</dt>
                        <dd className="font-bold text-[#15243A]">{drawerData.detail.ownerType}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Format</dt>
                        <dd className="font-mono font-bold text-[#073997]">{drawerData.detail.codeFormat}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Assigned Ward</dt>
                        <dd className="font-bold text-[#15243A]">
                          {drawerData.detail.assignedWardNumber
                            ? `Ward ${drawerData.detail.assignedWardNumber} (${drawerData.detail.jurisdictionId || 'VVCMC'})`
                            : 'City-wide / None'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Active Attributed Members</dt>
                        <dd className="font-mono font-extrabold text-[#073997]">
                          {drawerData.detail.attributedMembersCount.toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Valid From / Expires</dt>
                        <dd className="text-[#15243A]">
                          {drawerData.detail.validFrom || '—'} → {drawerData.detail.expiresAt || 'No expiry'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Issued By</dt>
                        <dd className="text-[#15243A] truncate">
                          {drawerData.detail.createdByStaffEmail || 'Public Self-Registration'}
                        </dd>
                      </div>
                    </dl>

                    {drawerData.detail.namedOwnerMeta?.internalNotes && (
                      <p className="pt-2 border-t border-slate-200 text-slate-600">
                        <strong>Notes:</strong> {drawerData.detail.namedOwnerMeta.internalNotes}
                      </p>
                    )}

                    {drawerData.detail.replacedByCode && (
                      <p className="pt-2 border-t border-slate-200 text-amber-900 font-semibold">
                        Replaced by newer code:{' '}
                        <button
                          type="button"
                          onClick={() => void openDrawer(drawerData.detail.replacedByCode!)}
                          className="font-mono underline text-[#073997] cursor-pointer"
                        >
                          {drawerData.detail.replacedByCode}
                        </button>
                      </p>
                    )}
                  </div>

                  {/* Shareable Referral Link */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <p className="font-bold text-[#10285D]">
                      {tr('Shareable Enrollment Referral Link', 'शेअर करण्यायोग्य संदर्भ दुवा')}
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 truncate px-2.5 py-2 rounded-lg bg-[#F7F9FC] border border-slate-200 text-[11px] text-[#073997]">
                        {drawerData.detail.referralLink}
                      </code>
                      <button
                        type="button"
                        data-testid="ops-drawer-copy-link-btn"
                        onClick={() =>
                          void handleCopyText(drawerData.detail.referralLink, 'drawer-link')
                        }
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#073997] text-white font-bold cursor-pointer shrink-0"
                      >
                        {copiedCode === 'drawer-link' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedCode === 'drawer-link' ? 'Copied' : 'Copy'}</span>
                      </button>
                      <a
                        href={drawerData.detail.referralLink}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
                        aria-label="Open referral link"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  {/* Lifecycle Governance Controls */}
                  {canManage && drawerData.detail.status !== 'replaced' && (
                    <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                      <div className="flex items-center gap-2 font-extrabold text-[#10285D]">
                        <Shield className="w-4 h-4 text-[#073997]" />
                        <span>{tr('Audited Lifecycle Actions', 'ऑडिट-नोंदणीकृत नियंत्रण कृती')}</span>
                      </div>

                      <input
                        type="text"
                        data-testid="ops-drawer-reason-input"
                        value={actionReason}
                        onChange={(e) => setActionReason(e.target.value)}
                        placeholder={tr(
                          'Mandatory audit reason (min 6 chars, e.g. Campaign completed)',
                          'अनिवार्य ऑडिट कारण (किमान ६ अक्षरे)'
                        )}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                      />

                      <div className="flex flex-wrap gap-2">
                        {drawerData.detail.status === 'active' ? (
                          <button
                            type="button"
                            data-testid="ops-drawer-suspend-btn"
                            disabled={drawerBusy || actionReason.trim().length < 6}
                            onClick={() => void handleStatusChange(drawerData.detail.code, 'suspended')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-900 font-bold cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{tr('Suspend Code', 'कोड स्थगित करा')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid="ops-drawer-activate-btn"
                            disabled={drawerBusy || actionReason.trim().length < 6}
                            onClick={() => void handleStatusChange(drawerData.detail.code, 'active')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-900 font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{tr('Reactivate Code', 'पुन्हा सक्रिय करा')}</span>
                          </button>
                        )}

                        {drawerData.detail.status !== 'expired' && (
                          <button
                            type="button"
                            data-testid="ops-drawer-expire-btn"
                            disabled={drawerBusy || actionReason.trim().length < 6}
                            onClick={() => void handleStatusChange(drawerData.detail.code, 'expired')}
                            className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-bold cursor-pointer"
                          >
                            {tr('Mark Expired', 'कालबाह्य करा')}
                          </button>
                        )}
                      </div>

                      {drawerData.detail.ownerType !== 'MEMBER' && (
                        <div className="pt-3 border-t border-slate-100 space-y-2">
                          <p className="text-[11px] font-bold text-slate-600">
                            {tr(
                              'Issue Replacement Code (marks old code replaced & preserves every historical attribution):',
                              'बदली नवीन कोड जारी करा (जुना कोड व मागील नोंदी कायम जतन राहतील):'
                            )}
                          </p>
                          <div className="flex items-center gap-2">
                            {drawerData.detail.ownerType === 'NAMED_PERSON' && (
                              <select
                                value={replaceFormat}
                                onChange={(e) =>
                                  setReplaceFormat(e.target.value as 'BVA-XXXX' | 'BVA-XXX')
                                }
                                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                              >
                                <option value="BVA-XXXX">BVA-XXXX</option>
                                <option value="BVA-XXX">BVA-XXX</option>
                              </select>
                            )}
                            <button
                              type="button"
                              data-testid="ops-drawer-replace-btn"
                              disabled={drawerBusy || actionReason.trim().length < 6}
                              onClick={() => void handleReplaceCode(drawerData.detail.code)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#10285D] hover:bg-[#073997] disabled:opacity-50 text-white font-bold cursor-pointer"
                            >
                              <Repeat className="w-3.5 h-3.5" />
                              <span>{tr('Replace Code', 'कोड बदला')}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Audit Trail */}
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {tr('Append-Only Audit Trail', 'ऑडिट इतिहास')}
                    </h4>
                    {drawerData.auditEvents.length === 0 ? (
                      <p className="text-slate-500">No admin lifecycle events recorded yet.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {drawerData.auditEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-[#10285D]">{ev.actionType}</span>
                              <span className="text-[10.5px] text-slate-400">
                                {formatIsoDateTime(ev.createdAt)}
                              </span>
                            </div>
                            {ev.reasonOrCase && <p className="text-slate-700">{ev.reasonOrCase}</p>}
                            <p className="text-[10.5px] text-slate-500">
                              {ev.staffEmail} ({ev.staffRole})
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
