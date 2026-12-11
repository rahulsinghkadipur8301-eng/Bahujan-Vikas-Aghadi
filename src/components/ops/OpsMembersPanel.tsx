import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Wrench
} from 'lucide-react';
import { OpsLang, StaffProfile, formatIsoDateTime, opsFetch } from './opsApi';

interface LookedUpMember {
  membershipCode: string;
  fullName: string;
  bloodGroup?: string | null;
  stationTown?: string;
  locality: string;
  pinCode?: string;
  cardLanguage: string;
  recordStatus: string;
  qrTokenVersion: number;
  qrStatus: string;
  qrUrl: string;
  photoUrl: string;
  issuedAt: string;
  updatedAt: string;
  hasLinkedGoogleAccount: boolean;
  mobileNumber?: string | null;
  mobileMasked: string;
  dobMasked: string;
  addressMasked: string;
  piiRevealed: boolean;
  residentialWardId: string | null;
  residentialWardNumber: number | null;
  wardJurisdiction: string;
  wardBoundaryVersion: string;
  wardVerificationStatus: string;
  primaryEnrollmentSource: string;
  referralCodeUsed: string | null;
  referrerMemberCode: string | null;
  referrerRepresentative: {
    repId: string;
    fullName: string;
    roleType: string;
    assignedWardNumber: number;
    referralCode: string;
  } | null;
  referrerNamedOwner?: {
    namedOwnerId: string;
    fullName: string;
    roleCategory: string;
    activeReferralCode: string;
  } | null;
}

interface WardCorrectionRow {
  id: number;
  previousWardNumber: number | null;
  newWardNumber: number;
  boundaryVersion: string;
  reason: string;
  staffEmail: string;
  correctedAt: string;
}

interface LookupResponse {
  record: LookedUpMember;
  wardCorrections: WardCorrectionRow[];
  relatedSupport: Array<{ caseNumber: string; category: string; status: string; updatedAt: string }>;
  relatedDuplicates: Array<{ caseNumber: string; flagType: string; status: string; summary: string }>;
}

interface WardOption {
  wardId: string;
  wardNumber: number;
  wardNameEn: string;
  wardNameMr: string;
}

interface OpsMembersPanelProps {
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
  mode?: 'records' | 'cards';
}

export const OpsMembersPanel: React.FC<OpsMembersPanelProps> = ({
  token,
  staff,
  lang,
  mode = 'records'
}) => {
  const [searchMode, setSearchMode] = useState<'code' | 'mobile' | 'supportCase'>('code');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [lookupData, setLookupData] = useState<LookupResponse | null>(null);

  // Revealed PII state (in memory only, cleared on next lookup)
  const [revealedPii, setRevealedPii] = useState<{
    dateOfBirth: string;
    address: string;
    mobileNumber?: string | null;
    mobileNote: string;
  } | null>(null);
  const [revealReason, setRevealReason] = useState('');
  const [showRevealForm, setShowRevealForm] = useState(false);

  // Detail correction state
  const [editFullName, setEditFullName] = useState('');
  const [editLocality, setEditLocality] = useState('');
  const [editLang, setEditLang] = useState('mr');
  const [editReason, setEditReason] = useState('');

  // Ward correction state
  const [wards, setWards] = useState<WardOption[]>([]);
  const [selectedWardId, setSelectedWardId] = useState('');
  const [wardReason, setWardReason] = useState('');

  // QR / Cancellation state
  const [qrReason, setQrReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const can = (perm: string) => staff.permissions.includes(perm);
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  useEffect(() => {
    if (!can('wards:read')) return;
    opsFetch<{ wards: WardOption[] }>('/wards', { token }).then((res) => {
      if (res.ok && res.data?.wards) {
        setWards(res.data.wards);
      }
    });
  }, [token]);

  const performLookup = async (e?: React.FormEvent, overrideCode?: string) => {
    if (e) e.preventDefault();
    const val = (overrideCode ?? query).trim();
    if (!val) return;
    setLoading(true);
    setError('');
    setFeedback('');
    setRevealedPii(null);
    setShowRevealForm(false);

    const qs =
      overrideCode || searchMode === 'code'
        ? `code=${encodeURIComponent(val)}`
        : searchMode === 'mobile'
          ? `mobile=${encodeURIComponent(val)}`
          : `supportCase=${encodeURIComponent(val)}`;

    const res = await opsFetch<LookupResponse>(`/members/lookup?${qs}`, { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setLookupData(null);
      setError(res.message || 'Record not found.');
      return;
    }

    setLookupData(res.data);
    setEditFullName(res.data.record.fullName);
    setEditLocality(res.data.record.locality);
    setEditLang(res.data.record.cardLanguage);
    setSelectedWardId(res.data.record.residentialWardId || '');
  };

  const handleRevealPii = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupData) return;
    setActionBusy(true);
    setError('');
    const res = await opsFetch<{
      dateOfBirth: string;
      address: string;
      mobileNumber?: string | null;
      mobileNote: string;
    }>(
      `/members/${encodeURIComponent(lookupData.record.membershipCode)}/reveal-pii`,
      { method: 'POST', token, body: { reason: revealReason } }
    );
    setActionBusy(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to reveal protected details.');
      return;
    }
    setRevealedPii(res.data);
    setShowRevealForm(false);
    setRevealReason('');
    setFeedback(
      tr(
        'Protected details revealed and logged to the append-only audit trail.',
        'संरक्षित तपशील उघडले गेले आणि ऑडिट लॉगमध्ये नोंदवले गेले.'
      )
    );
  };

  const handleSaveDetailCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupData) return;
    setActionBusy(true);
    setError('');
    const res = await opsFetch<{ ok: boolean }>(
      `/members/${encodeURIComponent(lookupData.record.membershipCode)}/details`,
      {
        method: 'PATCH',
        token,
        body: {
          fullName: editFullName,
          locality: editLocality,
          cardLanguage: editLang,
          reason: editReason
        }
      }
    );
    setActionBusy(false);
    if (!res.ok) {
      setError(res.message || 'Unable to save correction.');
      return;
    }
    setEditReason('');
    setFeedback(tr('Approved member detail correction saved and audited.', 'सदस्य तपशील दुरुस्ती जतन झाली.'));
    await performLookup(undefined, lookupData.record.membershipCode);
  };

  const handleCorrectWard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupData || !selectedWardId) return;
    setActionBusy(true);
    setError('');
    const res = await opsFetch<{ ok: boolean }>(
      `/members/${encodeURIComponent(lookupData.record.membershipCode)}/correct-ward`,
      {
        method: 'POST',
        token,
        body: { newWardId: selectedWardId, reason: wardReason }
      }
    );
    setActionBusy(false);
    if (!res.ok) {
      setError(res.message || 'Unable to save ward correction.');
      return;
    }
    setWardReason('');
    setFeedback(
      tr(
        'Residential ward updated with full historical audit trail preserved.',
        'निवासी प्रभाग दुरुस्ती इतिहासासह जतन झाली.'
      )
    );
    await performLookup(undefined, lookupData.record.membershipCode);
  };

  const handleQrAction = async (action: 'reissue' | 'revoke' | 'restore') => {
    if (!lookupData) return;
    setActionBusy(true);
    setError('');
    const res = await opsFetch<{ ok: boolean; qrTokenVersion: number; qrStatus: string }>(
      `/members/${encodeURIComponent(lookupData.record.membershipCode)}/qr-action`,
      {
        method: 'POST',
        token,
        body: { action, reason: qrReason }
      }
    );
    setActionBusy(false);
    if (!res.ok) {
      setError(res.message || 'QR operation failed.');
      return;
    }
    setQrReason('');
    setFeedback(
      tr(
        `QR action (${action}) completed. Permanent membership number unchanged.`,
        `QR कृती (${action}) पूर्ण झाली. कायमचा सदस्य क्रमांक अबाधित आहे.`
      )
    );
    await performLookup(undefined, lookupData.record.membershipCode);
  };

  const handleCancelMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupData) return;
    setActionBusy(true);
    setError('');
    const res = await opsFetch<{ ok: boolean }>(
      `/members/${encodeURIComponent(lookupData.record.membershipCode)}/cancel`,
      {
        method: 'POST',
        token,
        body: { reason: cancelReason }
      }
    );
    setActionBusy(false);
    if (!res.ok) {
      setError(res.message || 'Cancellation failed.');
      return;
    }
    setCancelReason('');
    setFeedback(tr('Membership record cancelled and QR lookup revoked.', 'सदस्यत्व नोंद रद्द करण्यात आली.'));
    await performLookup(undefined, lookupData.record.membershipCode);
  };

  const rec = lookupData?.record;

  return (
    <div className="space-y-6" data-testid="ops-members-panel">
      <div>
        <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
          {mode === 'cards'
            ? tr('Membership Card & QR Operations', 'ओळखपत्र व QR व्यवस्थापन')
            : tr('Membership Records Management', 'सदस्य नोंदी व्यवस्थापन')}
        </h2>
        <p className="text-xs text-slate-600 mt-0.5">
          {tr(
            'Privacy-first exact lookup: unrestricted bulk browsing is disabled. Enter an exact BVA membership number or approved support case ID.',
            'गोपनीयता-प्रथम शोध: अचूक बविआ सदस्य क्रमांक किंवा सहाय्य प्रकरण क्रमांक प्रविष्ट करा.'
          )}
        </p>
      </div>

      {/* Exact Identifier Search Bar */}
      <form
        onSubmit={(e) => void performLookup(e)}
        className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <select
          aria-label="Lookup identifier type"
          value={searchMode}
          onChange={(e) => setSearchMode(e.target.value as 'code' | 'mobile' | 'supportCase')}
          className="px-3 py-2.5 rounded-lg border border-slate-300 bg-[#F7F9FC] text-xs font-bold text-[#10285D]"
        >
          <option value="code">{tr('Membership Number', 'सदस्य क्रमांक')}</option>
          <option value="mobile">{tr('Mobile Number', 'मोबाईल क्रमांक')}</option>
          <option value="supportCase">{tr('Support Case ID', 'सहाय्य प्रकरण क्रमांक')}</option>
        </select>

        <input
          type="text"
          data-testid="ops-member-lookup-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            searchMode === 'code'
              ? 'BVA-XXXXX (or legacy 20-char code)'
              : searchMode === 'mobile'
                ? '10-digit Mobile Number (e.g. 98XXXXXXXX)'
                : 'SUP-XXXXXXXX'
          }
          className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white font-mono text-xs sm:text-sm uppercase text-[#10285D] focus:outline-none focus:ring-2 focus:ring-[#073997]/30"
        />

        <button
          type="submit"
          data-testid="ops-member-lookup-btn"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#073997] hover:bg-[#10285D] disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>{tr('Inspect Record', 'नोंद तपासा')}</span>
        </button>
      </form>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {rec && (
        <div className="space-y-5" data-testid="ops-member-detail-card">
          {/* Core Identity + Masked PII Card */}
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-4">
                <img
                  src={rec.photoUrl}
                  alt={rec.fullName}
                  className="w-16 h-[72px] rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold text-[#10285D] font-marathi">{rec.fullName}</h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                        rec.recordStatus === 'active'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {rec.recordStatus}
                    </span>
                  </div>
                  <p className="font-mono text-xs font-bold text-[#073997] select-all flex flex-wrap items-center gap-2">
                    <span>{rec.membershipCode}</span>
                    {rec.bloodGroup && (
                      <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold">
                        {tr('Blood Group', 'रक्तगट')}: {rec.bloodGroup}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-600">
                    {rec.stationTown ? `${rec.stationTown} · ` : ''}
                    {rec.locality}
                    {rec.pinCode ? ` (${rec.pinCode})` : ''} · {tr('Issued', 'जारी')}:{' '}
                    {formatIsoDateTime(rec.issuedAt)}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right text-xs space-y-1">
                <p className="text-slate-500">
                  {tr('Primary Source', 'नोंदणी स्रोत')}:{' '}
                  <strong className="text-[#10285D]">{rec.primaryEnrollmentSource}</strong>
                </p>
                <p className="text-slate-500">
                  {tr('Residential Ward', 'निवासी प्रभाग')}:{' '}
                  <strong className="text-[#10285D]">
                    {rec.residentialWardNumber
                      ? `Ward ${rec.residentialWardNumber} (${rec.wardJurisdiction})`
                      : 'Unconfirmed'}
                  </strong>
                </p>
                {rec.referrerRepresentative && (
                  <p className="text-slate-500">
                    {tr('Referring Rep', 'संदर्भ प्रतिनिधी')}:{' '}
                    <strong className="text-[#073997]">
                      {rec.referrerRepresentative.fullName} (Assigned Ward {rec.referrerRepresentative.assignedWardNumber} ·{' '}
                      {rec.referrerRepresentative.referralCode})
                    </strong>
                  </p>
                )}
                {rec.referrerNamedOwner && (
                  <p className="text-slate-500">
                    {tr('Named Referrer', 'व्यक्तिनिहाय संदर्भ')}:{' '}
                    <strong className="text-[#073997]">
                      {rec.referrerNamedOwner.fullName} ({rec.referrerNamedOwner.roleCategory} ·{' '}
                      {rec.referralCodeUsed || rec.referrerNamedOwner.activeReferralCode})
                    </strong>
                  </p>
                )}
              </div>
            </div>

            {/* Masked PII Grid + Auditable Reveal */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  {tr('Mobile Number', 'मोबाईल क्रमांक')}
                </p>
                <p
                  data-testid="ops-member-mobile-masked"
                  className="font-mono font-bold text-[#10285D] mt-1 select-all tabular-nums"
                >
                  {revealedPii
                    ? revealedPii.mobileNumber || revealedPii.mobileNote
                    : rec.mobileNumber || rec.mobileMasked}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  {tr('Date of Birth', 'जन्मतारीख')}
                </p>
                <p data-testid="ops-member-dob-value" className="font-mono font-bold text-[#10285D] mt-1">
                  {revealedPii ? revealedPii.dateOfBirth : rec.dobMasked}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  {tr('Residential Address', 'निवासी पत्ता')}
                </p>
                <p data-testid="ops-member-address-value" className="font-semibold text-[#10285D] mt-1">
                  {revealedPii ? revealedPii.address : rec.addressMasked}
                </p>
              </div>
            </div>

            {can('members:reveal_pii') && !revealedPii && (
              <div>
                {!showRevealForm ? (
                  <button
                    type="button"
                    data-testid="ops-open-reveal-pii-btn"
                    onClick={() => setShowRevealForm(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#073997]" />
                    <span>{tr('Reveal Protected Details (Audit-Logged)', 'संरक्षित तपशील पहा (ऑडिट नोंद)')}</span>
                  </button>
                ) : (
                  <form onSubmit={handleRevealPii} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      data-testid="ops-reveal-reason-input"
                      required
                      minLength={8}
                      value={revealReason}
                      onChange={(e) => setRevealReason(e.target.value)}
                      placeholder={tr(
                        'Enter support case ID or operational reason (min 8 chars)',
                        'सहाय्य प्रकरण क्र. किंवा कारण प्रविष्ट करा (किमान ८ अक्षरे)'
                      )}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                    <button
                      type="submit"
                      data-testid="ops-confirm-reveal-pii-btn"
                      disabled={actionBusy}
                      className="px-4 py-2 rounded-lg bg-[#073997] text-white text-xs font-bold cursor-pointer"
                    >
                      {tr('Confirm Audited Reveal', 'ऑडिटसह उघडा')}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Card & QR Lifecycle Operations (Never Changes Permanent Membership Number) */}
          {can('members:card_qr_ops') && (
            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#073997]" />
                  <h4 className="text-sm font-extrabold text-[#10285D]">
                    {tr('Card & QR Lifecycle Controls', 'ओळखपत्र व QR नियंत्रण')}
                  </h4>
                </div>
                <span className="text-xs font-mono text-slate-600">
                  QR v{rec.qrTokenVersion} · Status:{' '}
                  <strong className={rec.qrStatus === 'active' ? 'text-emerald-700' : 'text-rose-700'}>
                    {rec.qrStatus}
                  </strong>
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  data-testid="ops-qr-reason-input"
                  value={qrReason}
                  onChange={(e) => setQrReason(e.target.value)}
                  placeholder={tr(
                    'Operational reason for QR reissue/revocation (min 8 chars)',
                    'QR बदलाचे किंवा रद्द करण्याचे कारण (किमान ८ अक्षरे)'
                  )}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  data-testid="ops-qr-reissue-btn"
                  disabled={actionBusy || qrReason.trim().length < 8}
                  onClick={() => void handleQrAction('reissue')}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{tr('Reissue QR Version', 'QR आवृत्ती पुन्हा जारी करा')}</span>
                </button>
                {rec.qrStatus === 'active' ? (
                  <button
                    type="button"
                    data-testid="ops-qr-revoke-btn"
                    disabled={actionBusy || qrReason.trim().length < 8}
                    onClick={() => void handleQrAction('revoke')}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-800 text-xs font-bold cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{tr('Revoke QR Lookup', 'QR रद्द करा')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={actionBusy || qrReason.trim().length < 8}
                    onClick={() => void handleQrAction('restore')}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 text-xs font-bold cursor-pointer"
                  >
                    <span>{tr('Restore QR', 'QR पुन्हा सुरू करा')}</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                {tr(
                  'Reissuing or revoking QR lookup NEVER alters the member’s permanent BVA membership number.',
                  'QR पुन्हा जारी किंवा रद्द केल्यास सदस्याचा कायमचा बविआ सदस्य क्रमांक कधीही बदलत नाही.'
                )}
              </p>
            </div>
          )}

          {/* Ward Correction + Detail Correction Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {can('wards:correct_member_ward') && (
              <form
                onSubmit={handleCorrectWard}
                className="rounded-xl bg-white border border-slate-200 p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#073997]" />
                  <h4 className="text-sm font-extrabold text-[#10285D]">
                    {tr('Audited Residential Ward Correction', 'निवासी प्रभाग दुरुस्ती')}
                  </h4>
                </div>
                <select
                  data-testid="ops-ward-correction-select"
                  value={selectedWardId}
                  onChange={(e) => setSelectedWardId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="">{tr('Select Official VVCMC Ward', 'अधिकृत VVCMC प्रभाग निवडा')}</option>
                  {wards.map((w) => (
                    <option key={w.wardId} value={w.wardId}>
                      Ward {w.wardNumber} — {lang === 'mr' ? w.wardNameMr : w.wardNameEn}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  data-testid="ops-ward-correction-reason"
                  required
                  minLength={8}
                  value={wardReason}
                  onChange={(e) => setWardReason(e.target.value)}
                  placeholder={tr('Correction reason / boundary evidence (min 8 chars)', 'दुरुस्तीचे कारण (किमान ८ अक्षरे)')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  data-testid="ops-save-ward-correction-btn"
                  disabled={actionBusy || !selectedWardId || wardReason.trim().length < 8}
                  className="px-4 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {tr('Save Audited Ward Correction', 'प्रभाग दुरुस्ती जतन करा')}
                </button>

                {lookupData.wardCorrections.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">
                      {tr('Correction History', 'दुरुस्ती इतिहास')}
                    </p>
                    {lookupData.wardCorrections.map((c) => (
                      <div key={c.id} className="text-[11px] bg-[#F7F9FC] rounded-lg px-2.5 py-1.5 border border-slate-200/80">
                        <span className="font-bold text-[#10285D]">
                          Ward {c.previousWardNumber ?? 'Unconfirmed'} → Ward {c.newWardNumber}
                        </span>{' '}
                        · {c.reason} <span className="text-slate-400">({c.staffEmail})</span>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            )}

            {can('members:edit_details') && (
              <form
                onSubmit={handleSaveDetailCorrection}
                className="rounded-xl bg-white border border-slate-200 p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#073997]" />
                  <h4 className="text-sm font-extrabold text-[#10285D]">
                    {tr('Approved Detail Correction', 'मंजूर तपशील दुरुस्ती')}
                  </h4>
                </div>
                <input
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editLocality}
                    onChange={(e) => setEditLocality(e.target.value)}
                    placeholder="Locality"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <select
                    value={editLang}
                    onChange={(e) => setEditLang(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="mr">मराठी</option>
                    <option value="en">English</option>
                    <option value="hi">हिंदी</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  minLength={8}
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder={tr('Approved support case ID or reason (min 8 chars)', 'मंजूर कारण / प्रकरण क्र.')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  disabled={actionBusy || editReason.trim().length < 8}
                  className="px-4 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {tr('Apply Correction', 'दुरुस्ती लागू करा')}
                </button>
              </form>
            )}
          </div>

          {/* Restricted Membership Cancellation Box */}
          {can('members:cancel') && rec.recordStatus === 'active' && (
            <form
              onSubmit={handleCancelMembership}
              className="rounded-xl bg-white border border-rose-200 p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-rose-800">
                <ShieldAlert className="w-4 h-4" />
                <h4 className="text-sm font-extrabold">
                  {tr('Cancel Membership Record (Audit-Logged)', 'सदस्यत्व नोंद रद्द करा')}
                </h4>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  minLength={8}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder={tr(
                    'Mandatory cancellation request reference / reason (min 8 chars)',
                    'रद्द करण्याचे कारण / सदस्य विनंती संदर्भ'
                  )}
                  className="flex-1 px-3 py-2 rounded-lg border border-rose-200 text-xs"
                />
                <button
                  type="submit"
                  disabled={actionBusy || cancelReason.trim().length < 8}
                  className="px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {tr('Confirm Cancellation', 'रद्द करण्याची पुष्टी करा')}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
