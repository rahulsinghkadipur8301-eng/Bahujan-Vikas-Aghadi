import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CreditCard,
  Download,
  Edit3,
  FileText,
  History,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Shield,
  User,
  X
} from 'lucide-react';
import {
  BLOOD_GROUP_OPTIONS,
  BloodGroupCode,
  CardLanguage,
  CardSide,
  GENDER_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
  buildMembershipCardModel
} from '../../utils/membershipRules';
import {
  exportMembershipCardPdfBlob,
  exportMembershipCardPngBlob,
  triggerBlobDownload
} from '../../utils/membershipCardCanvas';
import { MembershipCardPreview } from '../membership/MembershipCardPreview';
import { OpsLang, StaffProfile, formatIsoDateTime, opsFetch } from './opsApi';

type ProfileTab =
  | 'personal'
  | 'card'
  | 'registration'
  | 'edits'
  | 'qr'
  | 'attendance'
  | 'audit';

interface MemberProfileResponse {
  personal: {
    membershipCode: string;
    fullName: string;
    photoUrl: string;
    mobileNumber?: string | null;
    mobileMasked: string;
    mobileLast4: string;
    dateOfBirth: string;
    age: number | null;
    bloodGroup: BloodGroupCode | null;
    gender: string | null;
    genderSelfDescribe: string | null;
    genderDisplay: string;
    motherTongue: string | null;
    motherTongueOther: string | null;
    motherTongueDisplay: string;
    address: string;
    pinCode: string;
    stationTown: string;
    locality: string;
    residentialWardId: string | null;
    residentialWardNumber: number | null;
    wardNameEn: string;
    wardNameMr: string;
    wardJurisdiction: string | null;
    wardBoundaryVersion: string | null;
    wardVerificationStatus: string;
    cardLanguage: CardLanguage;
    recordStatus: string;
    qrStatus: string;
    qrTokenVersion: number;
    qrUrl: string;
    cardVersion: number;
    cardStatus: string;
    cardGeneratedAt: string;
    recordVersion: number;
    correctionStatus: string;
    lastEditedByStaffEmail: string | null;
    issuedAt: string;
    updatedAt: string;
    piiAuthorized: boolean;
  };
  registrationHistory: {
    issuedAt: string;
    issuedAtIst: string;
    primaryEnrollmentSource: string;
    referralCodeUsed: string | null;
    referrerMemberCode: string | null;
    referrerRepresentativeId: string | null;
    referrerNamedOwnerId: string | null;
    wardVerificationStatus: string;
    consentVoluntary: boolean;
    consentPublicCard: boolean;
    referralRecord: Record<string, unknown> | null;
  };
  cardIssuances: Array<{
    id: number;
    cardVersion: number;
    actionType: string;
    qrTokenVersion: number;
    reason: string;
    actorType: string;
    actorEmail: string | null;
    issuedAt: string;
  }>;
  editHistory: {
    revisions: Array<{
      id: number;
      changedFields: string[];
      previousValues: Record<string, unknown>;
      updatedValues: Record<string, unknown>;
      reason: string;
      staffEmail: string;
      staffRole: string;
      recordVersionBefore: number;
      recordVersionAfter: number;
      approvalStatus: string;
      createdAt: string;
    }>;
    wardCorrections: Array<{
      id: number;
      previousWardId: string | null;
      newWardId: string;
      newWardNumber: number;
      reason: string;
      staffEmail: string;
      correctedAt: string;
    }>;
  };
  qrVerifications: Array<{
    id: number;
    verificationResult: string;
    verificationSource: string;
    staffEmail: string | null;
    eventId: string | null;
    verifiedAt: string;
  }>;
  eventAttendance: {
    checkIns: Array<{
      id: number;
      eventId: string;
      eventTitle: string;
      eventVenue: string;
      eventStartAt: string;
      sessionKey: string;
      checkinMethod: string;
      attendanceStatus: string;
      staffEmail: string;
      note: string;
      checkedInAt: string;
    }>;
    corrections: Array<{
      id: number;
      eventId: string;
      previousStatus: string;
      newStatus: string;
      reason: string;
      staffEmail: string;
      correctedAt: string;
    }>;
  };
  auditLogs: Array<{
    id: number;
    staffEmail: string;
    staffRole: string;
    actionType: string;
    outcome: string;
    reasonOrCase: string;
    createdAt: string;
  }>;
}

interface WardOption {
  wardId: string;
  wardNumber: number;
  wardNameEn: string;
}

interface OpsMemberProfileDrawerProps {
  membershipCode: string;
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
  onClose: () => void;
  onMemberUpdated?: () => void;
}

export const OpsMemberProfileDrawer: React.FC<OpsMemberProfileDrawerProps> = ({
  membershipCode,
  token,
  staff,
  lang,
  onClose,
  onMemberUpdated
}) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<MemberProfileResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');
  const [cardSide, setCardSide] = useState<CardSide>('front');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Regenerate card prompt
  const [regenOpen, setRegenOpen] = useState(false);
  const [regenReason, setRegenReason] = useState('');
  const [regenType, setRegenType] = useState<'regeneration' | 'recovery_reissue'>('regeneration');

  // Edit member modal
  const [editOpen, setEditOpen] = useState(false);
  const [wardOptions, setWardOptions] = useState<WardOption[]>([]);
  const [editForm, setEditForm] = useState({
    fullName: '',
    dateOfBirth: '',
    bloodGroup: '',
    mobile: '',
    gender: '',
    genderSelfDescribe: '',
    motherTongue: '',
    motherTongueOther: '',
    address: '',
    pinCode: '',
    locality: '',
    stationTown: '',
    residentialWardId: '',
    cardLanguage: 'en' as CardLanguage,
    recordStatus: 'active',
    photoDataUrl: '',
    reason: ''
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [editConflict, setEditConflict] = useState(false);

  // Inline quick-save for legacy masked mobile numbers right inside the Mobile Number field
  const [inlineMobileOpen, setInlineMobileOpen] = useState(false);
  const [inlineMobileInput, setInlineMobileInput] = useState('');
  const [inlineMobileBusy, setInlineMobileBusy] = useState(false);
  const [inlineMobileError, setInlineMobileError] = useState<string | null>(null);

  const canEdit = staff.permissions.includes('members:edit_details');
  const canCardOps = staff.permissions.includes('members:card_qr_ops');
  const canCancel = staff.permissions.includes('members:cancel');

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    const res = await opsFetch<MemberProfileResponse>(
      `/v7/members/${encodeURIComponent(membershipCode)}/profile`,
      { token }
    );
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load member profile.');
      return;
    }
    setProfile(res.data);
  };

  useEffect(() => {
    setInlineMobileOpen(false);
    setInlineMobileInput('');
    setInlineMobileError(null);
    void fetchProfile();
  }, [membershipCode, token]);

  const handleSaveInlineMobile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const digits = inlineMobileInput.replace(/\D+/g, '');
    if (digits.length !== 10 || !/^[6-9]/.test(digits)) {
      setInlineMobileError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setInlineMobileBusy(true);
    setInlineMobileError(null);
    const res = await opsFetch(`/v7/members/${encodeURIComponent(profile.personal.membershipCode)}/edit`, {
      method: 'PATCH',
      token,
      body: {
        expectedRecordVersion: profile.personal.recordVersion,
        mobileNumber: digits,
        reason: 'Updated full 10-digit mobile number for legacy membership record'
      }
    });
    setInlineMobileBusy(false);
    if (!res.ok) {
      setInlineMobileError(res.message || 'Unable to save mobile number.');
      return;
    }
    setInlineMobileOpen(false);
    setInlineMobileInput('');
    setActionFeedback({
      type: 'ok',
      text: tr('Full 10-digit mobile number saved.', 'पूर्ण १०-अंकी मोबाईल क्रमांक जतन झाला.')
    });
    await fetchProfile();
    onMemberUpdated?.();
  };

  const openEditModal = async () => {
    if (!profile) return;
    const p = profile.personal;
    setEditForm({
      fullName: p.fullName,
      dateOfBirth: p.piiAuthorized ? p.dateOfBirth : '',
      bloodGroup: p.bloodGroup || '',
      mobile: '',
      gender: p.gender || '',
      genderSelfDescribe: p.genderSelfDescribe || '',
      motherTongue: p.motherTongue || '',
      motherTongueOther: p.motherTongueOther || '',
      address: p.piiAuthorized ? p.address : '',
      pinCode: p.pinCode || '',
      locality: p.locality || '',
      stationTown: p.stationTown || '',
      residentialWardId: p.residentialWardId || '',
      cardLanguage: p.cardLanguage || 'en',
      recordStatus: p.recordStatus || 'active',
      photoDataUrl: '',
      reason: ''
    });
    setEditError(null);
    setEditConflict(false);
    setEditOpen(true);

    if (wardOptions.length === 0) {
      const wRes = await opsFetch<{ wards: WardOption[] }>('/v7/wards/directory', { token });
      if (wRes.ok && wRes.data?.wards) {
        setWardOptions(wRes.data.wards);
      }
    }
  };

  const handlePhotoFile = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditForm((prev) => ({ ...prev, photoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (editForm.reason.trim().length < 5) {
      setEditError(tr('Provide an audit reason (min 5 characters).', 'किमान ५ अक्षरांचे कारण प्रविष्ट करा.'));
      return;
    }
    setBusyAction('edit');
    setEditError(null);
    setEditConflict(false);

    const payload: Record<string, unknown> = {
      expectedRecordVersion: profile.personal.recordVersion,
      reason: editForm.reason.trim(),
      fullName: editForm.fullName,
      bloodGroup: editForm.bloodGroup || null,
      pinCode: editForm.pinCode,
      locality: editForm.locality,
      stationTown: editForm.stationTown,
      cardLanguage: editForm.cardLanguage
    };
    if (editForm.dateOfBirth.trim()) payload.dateOfBirth = editForm.dateOfBirth.trim();
    if (editForm.mobile.trim()) payload.mobileNumber = editForm.mobile.trim();
    if (editForm.address.trim()) payload.address = editForm.address.trim();
    if (editForm.residentialWardId) payload.residentialWardId = editForm.residentialWardId;
    if (profile.personal.piiAuthorized) {
      payload.gender = editForm.gender || null;
      payload.genderSelfDescribe = editForm.gender === 'self_describe' ? editForm.genderSelfDescribe : null;
      payload.motherTongue = editForm.motherTongue || null;
      payload.motherTongueOther = editForm.motherTongue === 'other' ? editForm.motherTongueOther : null;
    }
    if (canCancel && editForm.recordStatus !== profile.personal.recordStatus) {
      payload.recordStatus = editForm.recordStatus;
    }
    if (editForm.photoDataUrl) {
      payload.photoDataUrl = editForm.photoDataUrl;
    }

    const res = await opsFetch<{
      updated: boolean;
      changedFields?: string[];
      recordVersion?: number;
      cardVersion?: number;
    }>(`/v7/members/${encodeURIComponent(membershipCode)}/edit`, {
      method: 'PATCH',
      token,
      body: payload
    });
    setBusyAction(null);

    if (!res.ok) {
      if (res.status === 409) {
        setEditConflict(true);
      }
      setEditError(res.message || 'Unable to save edits.');
      return;
    }

    setEditOpen(false);
    setActionFeedback({
      type: 'ok',
      text: res.data?.updated
        ? `Saved changes (${(res.data.changedFields || []).join(', ')}). Record v${res.data.recordVersion}, Card v${res.data.cardVersion}.`
        : 'No field differences were detected.'
    });
    await fetchProfile();
    onMemberUpdated?.();
  };

  const handleRegenerateCard = async () => {
    if (regenReason.trim().length < 5) return;
    setBusyAction('regen');
    setActionFeedback(null);
    const res = await opsFetch<{ cardVersion: number }>(
      `/v7/members/${encodeURIComponent(membershipCode)}/regenerate-card`,
      {
        method: 'POST',
        token,
        body: { reason: regenReason.trim(), actionType: regenType }
      }
    );
    setBusyAction(null);
    if (!res.ok) {
      setActionFeedback({ type: 'err', text: res.message || 'Card regeneration failed.' });
      return;
    }
    setRegenOpen(false);
    setRegenReason('');
    setActionFeedback({
      type: 'ok',
      text: `Card regenerated successfully (Card v${res.data?.cardVersion}). Permanent Membership ID preserved.`
    });
    await fetchProfile();
    onMemberUpdated?.();
  };

  // Build live card model strictly without gender or motherTongue (card privacy invariant)
  const cardModel = useMemo(() => {
    if (!profile) return null;
    const p = profile.personal;
    const safeLang: CardLanguage =
      p.cardLanguage === 'mr' || p.cardLanguage === 'hi' || p.cardLanguage === 'en'
        ? p.cardLanguage
        : 'en';
    const baseRecord = {
      membershipCode: p.membershipCode,
      fullName: p.fullName,
      bloodGroup: p.bloodGroup || null,
      locality: p.locality,
      stationTown: p.stationTown || p.locality,
      residentialWardNumber: p.residentialWardNumber,
      wardJurisdiction: p.wardJurisdiction || 'VVCMC',
      cardLanguage: safeLang,
      photoDataUrl: p.photoUrl,
      issuedAt: p.issuedAt,
      qrUrl: p.qrUrl || `${window.location.origin}/?card=${p.membershipCode}#bva-membership`,
      recordStatus: (p.recordStatus === 'revoked' || p.recordStatus === 'cancelled'
        ? p.recordStatus
        : 'active') as 'active' | 'cancelled' | 'revoked'
    };
    return buildMembershipCardModel({
      displayLanguage: safeLang,
      savedRecord: p.piiAuthorized
        ? {
            ...baseRecord,
            accessLevel: 'personal',
            dateOfBirth: p.dateOfBirth,
            address: p.address,
            pinCode: p.pinCode || ''
          }
        : {
            ...baseRecord,
            accessLevel: 'public'
          }
    });
  }, [profile]);

  const handleDownloadCard = async (kind: 'png-front' | 'png-back' | 'pdf') => {
    if (!cardModel || !profile) return;
    setBusyAction(kind);
    try {
      const code = profile.personal.membershipCode;
      if (kind === 'pdf') {
        const blob = await exportMembershipCardPdfBlob(cardModel);
        triggerBlobDownload(blob, `${code}-BVA-Card-v${profile.personal.cardVersion}.pdf`);
      } else {
        const side: CardSide = kind === 'png-front' ? 'front' : 'back';
        const blob = await exportMembershipCardPngBlob(cardModel, side);
        triggerBlobDownload(blob, `${code}-BVA-Card-${side}-v${profile.personal.cardVersion}.png`);
      }
    } catch {
      setActionFeedback({ type: 'err', text: 'Unable to render card file.' });
    } finally {
      setBusyAction(null);
    }
  };

  const tabs: Array<{ id: ProfileTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'personal', label: tr('Personal Info', 'वैयक्तिक माहिती'), icon: User },
    { id: 'card', label: tr('Membership Card', 'सदस्यत्व कार्ड'), icon: CreditCard },
    { id: 'registration', label: tr('Registration', 'नोंदणी इतिहास'), icon: Calendar },
    { id: 'edits', label: tr('Edit History', 'बदल इतिहास'), icon: History },
    { id: 'qr', label: tr('QR Verification', 'QR पडताळणी'), icon: QrCode },
    { id: 'attendance', label: tr('Event Attendance', 'कार्यक्रम उपस्थिती'), icon: FileText },
    { id: 'audit', label: tr('Admin Audit', 'प्रशासकीय ऑडिट'), icon: Shield }
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#10285D]/50 backdrop-blur-[1px]">
      <div
        data-testid="ops-member-profile-drawer"
        className="w-full max-w-4xl bg-[#F7F9FC] h-full flex flex-col shadow-2xl border-l border-slate-200 overflow-hidden"
      >
        {/* Top Sticky Header */}
        <div className="bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr('Back', 'मागे')}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-extrabold text-[#073997]">
                  {membershipCode}
                </span>
                {profile && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      profile.personal.recordStatus === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {profile.personal.recordStatus}
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-slate-700 truncate">
                {profile?.personal.fullName || tr('Loading member profile...', 'सदस्य प्रोफाइल लोड होत आहे...')}
                {profile?.personal.mobileNumber ? (
                  <span className="ml-2 font-mono font-semibold text-slate-500">
                    · {profile.personal.mobileNumber}
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canEdit && profile && (
              <button
                type="button"
                data-testid="ops-edit-member-btn"
                onClick={() => void openEditModal()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#073997] hover:bg-[#10285D] text-xs font-bold text-white cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                {tr('Edit Member', 'सदस्य संपादन')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Close member profile"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Strip */}
        <div className="bg-white border-b border-slate-200 px-4 flex items-center gap-1 overflow-x-auto shrink-0">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#073997] text-[#073997]'
                    : 'border-transparent text-slate-600 hover:text-[#10285D]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {actionFeedback && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between ${
                actionFeedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <span>{actionFeedback.text}</span>
              <button type="button" onClick={() => setActionFeedback(null)} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              {tr('Loading complete member dossier...', 'संपूर्ण सदस्य माहिती लोड होत आहे...')}
            </div>
          ) : error || !profile ? (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-xs font-semibold text-rose-800">
              {error || 'Member record unavailable.'}
            </div>
          ) : (
            <>
              {/* TAB 1: PERSONAL INFORMATION */}
              {activeTab === 'personal' && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row gap-4 items-start">
                    <img
                      src={profile.personal.photoUrl}
                      alt={profile.personal.fullName}
                      className="w-24 h-28 object-cover rounded-lg border border-slate-200 bg-slate-100 shrink-0"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 flex-1 text-xs">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Permanent Membership ID</p>
                        <p className="font-mono font-extrabold text-[#073997]">{profile.personal.membershipCode}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Full Name</p>
                        <p className="font-bold text-[#15243A]">{profile.personal.fullName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Mobile Number</p>
                        {inlineMobileOpen ? (
                          <form onSubmit={(e) => void handleSaveInlineMobile(e)} className="mt-1 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                autoFocus
                                value={inlineMobileInput}
                                onChange={(e) =>
                                  setInlineMobileInput(e.target.value.replace(/\D+/g, '').slice(0, 10))
                                }
                                placeholder={`6 digits + ${profile.personal.mobileLast4}`}
                                className="w-32 h-7 px-2 rounded border border-blue-400 font-mono text-xs text-[#10285D] focus:outline-none focus:ring-1 focus:ring-[#073997]"
                              />
                              <button
                                type="submit"
                                disabled={inlineMobileBusy || inlineMobileInput.length !== 10}
                                className="h-7 px-2.5 rounded bg-[#073997] hover:bg-[#10285D] text-white text-[10px] font-bold disabled:opacity-50 cursor-pointer"
                              >
                                {inlineMobileBusy ? '...' : 'Save'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setInlineMobileOpen(false);
                                  setInlineMobileError(null);
                                }}
                                className="h-7 px-1.5 rounded border border-slate-300 text-[10px] font-bold text-slate-600 cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                            {inlineMobileError && (
                              <p className="text-[10px] font-semibold text-rose-700">{inlineMobileError}</p>
                            )}
                          </form>
                        ) : (
                          <div className="flex items-center gap-2">
                            <p
                              data-testid="ops-profile-mobile-number"
                              className="font-mono font-bold text-[#10285D] select-all tabular-nums"
                            >
                              {profile.personal.mobileNumber || profile.personal.mobileMasked}
                            </p>
                            {!profile.personal.mobileNumber && profile.personal.piiAuthorized && canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setInlineMobileInput('');
                                  setInlineMobileError(null);
                                  setInlineMobileOpen(true);
                                }}
                                className="px-1.5 py-0.5 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[10px] font-bold text-[#073997] cursor-pointer"
                              >
                                Enter full no.
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Date of Birth / Age</p>
                        <p className="font-semibold text-slate-800 tabular-nums">
                          {profile.personal.dateOfBirth}
                          {profile.personal.age !== null ? ` (${profile.personal.age} yrs)` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Blood Group (Card Front)</p>
                        <p data-testid="ops-profile-blood-group" className="mt-0.5">
                          {profile.personal.bloodGroup ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-rose-50 border border-rose-200 font-mono text-xs font-extrabold text-rose-700">
                              {profile.personal.bloodGroup}
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-400">Not set</span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Gender (Private / Never on Card)</p>
                        <p className="font-semibold text-slate-800">{profile.personal.genderDisplay}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Mother Tongue (Private / Never on Card)</p>
                        <p className="font-semibold text-slate-800">{profile.personal.motherTongueDisplay}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Ward Assignment</p>
                        <p className="font-semibold text-slate-800">
                          {profile.personal.residentialWardNumber
                            ? `Ward ${String(profile.personal.residentialWardNumber).padStart(2, '0')} · ${profile.personal.wardNameEn}`
                            : 'Unassigned'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Locality & Station / Town</p>
                        <p className="font-semibold text-slate-800">
                          {profile.personal.locality} · {profile.personal.stationTown}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">PIN Code & Card Language</p>
                        <p className="font-semibold text-slate-800 tabular-nums">
                          {profile.personal.pinCode || '—'} · {profile.personal.cardLanguage.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Residential Address</p>
                      <p className="font-medium text-slate-800 mt-0.5">{profile.personal.address}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Record Version</p>
                        <p className="font-mono font-bold text-slate-800">v{profile.personal.recordVersion}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Correction Status</p>
                        <p className="font-bold text-slate-800">{profile.personal.correctionStatus}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Registered (IST)</p>
                        <p className="font-medium text-slate-700 tabular-nums">
                          {formatIsoDateTime(profile.personal.issuedAt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Last Edited By</p>
                        <p className="font-medium text-slate-700 truncate">
                          {profile.personal.lastEditedByStaffEmail || '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: MEMBERSHIP CARD */}
              {activeTab === 'card' && cardModel && (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase text-[#10285D]">
                          Digital Membership Card (Version v{profile.personal.cardVersion} · {profile.personal.cardStatus})
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Exact CR80 print size: 85.60 × 53.98 mm (600 DPI). Gender and Mother Tongue are strictly omitted from all cards.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCardSide((s) => (s === 'front' ? 'back' : 'front'))}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {cardSide === 'front' ? 'View Back' : 'View Front'}
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void handleDownloadCard('png-front')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Front PNG
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void handleDownloadCard('png-back')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Back PNG
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void handleDownloadCard('pdf')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#073997] hover:bg-[#10285D] text-xs font-bold text-white cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print / PDF
                        </button>
                        {canCardOps && (
                          <button
                            type="button"
                            onClick={() => setRegenOpen((o) => !o)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-900 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Regenerate Card
                          </button>
                        )}
                      </div>
                    </div>

                    {regenOpen && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-2.5">
                        <p className="text-xs font-bold text-amber-950">
                          Regenerate or Recovery-Reissue Card (keeps permanent ID {profile.personal.membershipCode} intact)
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <select
                            value={regenType}
                            onChange={(e) => setRegenType(e.target.value as 'regeneration' | 'recovery_reissue')}
                            className="h-8 px-2 rounded-md border border-amber-300 bg-white text-xs font-semibold"
                          >
                            <option value="regeneration">Standard Card Regeneration</option>
                            <option value="recovery_reissue">Lost / Recovery Reissue</option>
                          </select>
                          <input
                            type="text"
                            value={regenReason}
                            onChange={(e) => setRegenReason(e.target.value)}
                            placeholder="Mandatory audit reason (min 5 chars)..."
                            className="h-8 flex-1 min-w-[200px] px-2.5 rounded-md border border-amber-300 bg-white text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyAction === 'regen' || regenReason.trim().length < 5}
                            onClick={() => void handleRegenerateCard()}
                            className="h-8 px-3 rounded-md bg-[#10285D] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            Confirm Issue v{profile.personal.cardVersion + 1}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="max-w-lg mx-auto">
                      <MembershipCardPreview model={cardModel} activeSide={cardSide} compact />
                    </div>
                  </div>

                  {/* Card Issuance History */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                    <h4 className="text-xs font-extrabold uppercase text-[#10285D]">Card Issuance History</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-left text-[11px] font-bold text-slate-500">
                            <th className="py-2 pr-3">Version</th>
                            <th className="py-2 pr-3">Action</th>
                            <th className="py-2 pr-3">Actor</th>
                            <th className="py-2 pr-3">Reason</th>
                            <th className="py-2">Issued (IST)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {profile.cardIssuances.map((c) => (
                            <tr key={c.id}>
                              <td className="py-2 pr-3 font-mono font-bold text-[#073997]">v{c.cardVersion}</td>
                              <td className="py-2 pr-3 font-semibold">{c.actionType}</td>
                              <td className="py-2 pr-3 text-slate-600">{c.actorEmail || c.actorType}</td>
                              <td className="py-2 pr-3 text-slate-700">{c.reason || 'Initial card issuance'}</td>
                              <td className="py-2 tabular-nums text-slate-600">{formatIsoDateTime(c.issuedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: REGISTRATION HISTORY */}
              {activeTab === 'registration' && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Registration Timestamp (IST)</p>
                    <p className="font-bold text-slate-800 mt-0.5">{profile.registrationHistory.issuedAtIst}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Primary Enrollment Source</p>
                    <p className="font-bold text-[#073997] mt-0.5">{profile.registrationHistory.primaryEnrollmentSource}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Referral Code Used</p>
                    <p className="font-mono font-semibold text-slate-800 mt-0.5">
                      {profile.registrationHistory.referralCodeUsed || 'None (Direct)'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Referrer Member / Rep / Named Owner</p>
                    <p className="font-mono text-slate-700 mt-0.5">
                      {profile.registrationHistory.referrerMemberCode ||
                        profile.registrationHistory.referrerRepresentativeId ||
                        profile.registrationHistory.referrerNamedOwnerId ||
                        '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Voluntary & Public Card Consent</p>
                    <p className="font-semibold text-emerald-700 mt-0.5">
                      Voluntary: {profile.registrationHistory.consentVoluntary ? 'Yes' : 'No'} · Public Card:{' '}
                      {profile.registrationHistory.consentPublicCard ? 'Yes' : 'No'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Ward Verification Status</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {profile.registrationHistory.wardVerificationStatus}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 4: EDIT & CORRECTION HISTORY */}
              {activeTab === 'edits' && (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <h4 className="text-xs font-extrabold uppercase text-[#10285D]">
                      Immutable Member Edit Revisions ({profile.editHistory.revisions.length})
                    </h4>
                    {profile.editHistory.revisions.length === 0 ? (
                      <p className="text-xs text-slate-500">No profile edits recorded for this member.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {profile.editHistory.revisions.map((rv) => (
                          <div key={rv.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-bold text-[#073997]">
                                v{rv.recordVersionBefore} → v{rv.recordVersionAfter}
                              </span>
                              <span className="text-[11px] text-slate-500 tabular-nums">
                                {formatIsoDateTime(rv.createdAt)} · {rv.staffEmail} ({rv.staffRole})
                              </span>
                            </div>
                            <p className="font-semibold text-slate-800">Reason: {rv.reason}</p>
                            <p className="text-[11px] text-slate-600">
                              Changed fields: <span className="font-mono">{rv.changedFields.join(', ')}</span>
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: QR VERIFICATION HISTORY */}
              {activeTab === 'qr' && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase text-[#10285D]">
                      QR Verification Log ({profile.qrVerifications.length})
                    </h4>
                    <span className="font-mono text-[11px] text-slate-600">
                      QR Status: {profile.personal.qrStatus} · Token v{profile.personal.qrTokenVersion}
                    </span>
                  </div>
                  {profile.qrVerifications.length === 0 ? (
                    <p className="text-xs text-slate-500">No QR scans logged yet (or role lacks qr:inspect).</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-left text-[11px] font-bold text-slate-500">
                            <th className="py-2 pr-3">Result</th>
                            <th className="py-2 pr-3">Source</th>
                            <th className="py-2 pr-3">Event / Staff</th>
                            <th className="py-2">Verified At (IST)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {profile.qrVerifications.map((q) => (
                            <tr key={q.id}>
                              <td className="py-2 pr-3 font-bold uppercase text-[11px]">{q.verificationResult}</td>
                              <td className="py-2 pr-3">{q.verificationSource}</td>
                              <td className="py-2 pr-3 font-mono text-[11px] text-slate-600">
                                {q.eventId || q.staffEmail || 'Public QR'}
                              </td>
                              <td className="py-2 tabular-nums text-slate-600">{formatIsoDateTime(q.verifiedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: EVENT ATTENDANCE */}
              {activeTab === 'attendance' && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase text-[#10285D]">
                    Event Check-In History ({profile.eventAttendance.checkIns.length})
                  </h4>
                  {profile.eventAttendance.checkIns.length === 0 ? (
                    <p className="text-xs text-slate-500">This member has not checked in to any events yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-left text-[11px] font-bold text-slate-500">
                            <th className="py-2 pr-3">Event</th>
                            <th className="py-2 pr-3">Venue</th>
                            <th className="py-2 pr-3">Method</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2">Checked In (IST)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {profile.eventAttendance.checkIns.map((a) => (
                            <tr key={a.id}>
                              <td className="py-2 pr-3 font-bold text-[#10285D]">{a.eventTitle}</td>
                              <td className="py-2 pr-3 text-slate-600">{a.eventVenue}</td>
                              <td className="py-2 pr-3 font-mono text-[11px]">{a.checkinMethod}</td>
                              <td className="py-2 pr-3 font-semibold">{a.attendanceStatus}</td>
                              <td className="py-2 tabular-nums text-slate-600">{formatIsoDateTime(a.checkedInAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 7: ADMINISTRATIVE AUDIT */}
              {activeTab === 'audit' && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase text-[#10285D]">
                    Administrative Audit Trail ({profile.auditLogs.length})
                  </h4>
                  {profile.auditLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">No audit records returned (or role lacks audit:read).</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-left text-[11px] font-bold text-slate-500">
                            <th className="py-2 pr-3">Action</th>
                            <th className="py-2 pr-3">Staff</th>
                            <th className="py-2 pr-3">Reason / Note</th>
                            <th className="py-2">Timestamp (IST)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {profile.auditLogs.map((al) => (
                            <tr key={al.id}>
                              <td className="py-2 pr-3 font-mono font-bold text-[#073997]">{al.actionType}</td>
                              <td className="py-2 pr-3 text-slate-700">{al.staffEmail}</td>
                              <td className="py-2 pr-3 text-slate-600">{al.reasonOrCase || '—'}</td>
                              <td className="py-2 tabular-nums text-slate-600">{formatIsoDateTime(al.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* AUDITED EDIT MEMBER MODAL */}
      {editOpen && profile && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#10285D]">
                  Edit Member Record · {profile.personal.membershipCode}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Permanent ID is immutable. Card-visible edits regenerate card version automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {editError && (
                <div className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 font-semibold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {editError}
                  </span>
                  {editConflict && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditOpen(false);
                        void fetchProfile();
                      }}
                      className="px-2 py-1 rounded bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Reload Latest
                    </button>
                  )}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Date of Birth (YYYY-MM-DD)</label>
                <input
                  type="date"
                  value={editForm.dateOfBirth}
                  onChange={(e) => setEditForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Blood Group (Shown on Card Front)</label>
                <select
                  data-testid="ops-edit-blood-group-select"
                  value={editForm.bloodGroup}
                  onChange={(e) => setEditForm((f) => ({ ...f, bloodGroup: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white font-semibold"
                >
                  <option value="">Not set</option>
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Replace Mobile (Optional, 10 digits)</label>
                <input
                  type="tel"
                  value={editForm.mobile}
                  onChange={(e) => setEditForm((f) => ({ ...f, mobile: e.target.value }))}
                  placeholder={`Current: ${profile.personal.mobileNumber || profile.personal.mobileMasked}`}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Verified Ward</label>
                <select
                  value={editForm.residentialWardId}
                  onChange={(e) => setEditForm((f) => ({ ...f, residentialWardId: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="">Keep current ward</option>
                  {wardOptions.map((w) => (
                    <option key={w.wardId} value={w.wardId}>
                      Ward {String(w.wardNumber).padStart(2, '0')} · {w.wardNameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Locality</label>
                <input
                  type="text"
                  value={editForm.locality}
                  onChange={(e) => setEditForm((f) => ({ ...f, locality: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Station / Town</label>
                <input
                  type="text"
                  value={editForm.stationTown}
                  onChange={(e) => setEditForm((f) => ({ ...f, stationTown: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">PIN Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={editForm.pinCode}
                  onChange={(e) => setEditForm((f) => ({ ...f, pinCode: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Preferred Card Language</label>
                <select
                  value={editForm.cardLanguage}
                  onChange={(e) => setEditForm((f) => ({ ...f, cardLanguage: e.target.value as CardLanguage }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="en">English</option>
                  <option value="mr">Marathi</option>
                  <option value="hi">Hindi</option>
                  <option value="gu">Gujarati</option>
                </select>
              </div>

              {profile.personal.piiAuthorized && (
                <>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Gender (Optional / Private)</label>
                    <select
                      value={editForm.gender}
                      onChange={(e) => setEditForm((f) => ({ ...f, gender: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="">Not provided</option>
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Mother Tongue (Optional / Private)</label>
                    <select
                      value={editForm.motherTongue}
                      onChange={(e) => setEditForm((f) => ({ ...f, motherTongue: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="">Not provided</option>
                      {MOTHER_TONGUE_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.en}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">Residential Address</label>
                <textarea
                  rows={2}
                  value={editForm.address}
                  onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-slate-300"
                />
              </div>

              {canCancel && (
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Membership Status</label>
                  <select
                    value={editForm.recordStatus}
                    onChange={(e) => setEditForm((f) => ({ ...f, recordStatus: e.target.value }))}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="revoked">Revoked</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-600 mb-1">Replace Portrait Photo (Optional)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handlePhotoFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#10285D] mb-1">
                  Mandatory Edit / Audit Reason *
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={editForm.reason}
                  onChange={(e) => setEditForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder="e.g. Member verified spelling correction with Aadhaar at Jansampark office"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction === 'edit'}
                className="px-4 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-xs font-extrabold text-white disabled:opacity-50 cursor-pointer"
              >
                {busyAction === 'edit' ? 'Saving...' : 'Save Audited Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
