import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  IdCard,
  Loader2,
  Lock,
  Pin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  WifiOff
} from 'lucide-react';
import { Lang } from '../../data/dossier/types';
import {
  CardLanguage,
  PublicMembershipCardRecord,
  SavedMembershipCardRecord,
  buildMembershipCardModel,
  detectSavedCardLookupInput,
  isValidIndianMobileFormat
} from '../../utils/membershipRules';
import {
  fetchMembershipRecordByCode,
  inlinePhotoForOfflineStorage,
  lookupMembershipRecordsByMobile,
  unlockPersonalMembershipCard
} from '../../utils/membershipClient';
import {
  PinnedCardManageAction,
  PinnedMembershipCard,
  getOfflineSectionCopy,
  resolvePinnedCardActionGate
} from '../../utils/pwaRules';
import { MembershipCardPreview } from './MembershipCardPreview';

interface PinnedMembershipCardBoxProps {
  currentLang: Lang;
  isOnline: boolean;
  prefersReducedMotion: boolean;
  pinnedCard: PinnedMembershipCard | null;
  onPinCard: (record: SavedMembershipCardRecord, inlinePhotoDataUrl?: string | null) => void;
  onClearPinnedCard: () => void;
  onEnlargeQr: (record: SavedMembershipCardRecord) => void;
  onCopyCode: (code: string) => void;
  sectionRef?: React.RefObject<HTMLDivElement | null>;
}

export const PinnedMembershipCardBox: React.FC<PinnedMembershipCardBoxProps> = ({
  currentLang,
  isOnline,
  prefersReducedMotion,
  pinnedCard,
  onPinCard,
  onClearPinnedCard,
  onEnlargeQr,
  onCopyCode,
  sectionRef
}) => {
  const [editing, setEditing] = useState<boolean>(false);
  const [numberInput, setNumberInput] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [matches, setMatches] = useState<PublicMembershipCardRecord[]>([]);
  const [displayLang, setDisplayLang] = useState<CardLanguage>(
    pinnedCard?.cardLanguage ?? currentLang
  );
  const [copiedLocal, setCopiedLocal] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<PinnedCardManageAction | null>(null);
  const [verifyMobileInput, setVerifyMobileInput] = useState<string>('');
  const [verifyBusy, setVerifyBusy] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const tr = (en: string, mr: string, hi: string) =>
    currentLang === 'mr' ? mr : currentLang === 'hi' ? hi : en;

  const offlineCopy = getOfflineSectionCopy(currentLang);

  // Sync card display language when a new card is pinned
  useEffect(() => {
    if (pinnedCard) {
      setDisplayLang(pinnedCard.cardLanguage);
    }
  }, [pinnedCard?.membershipCode, pinnedCard?.cardLanguage]);

  // In Offline Mode, immediately cancel any active Change/Remove verification or editing state
  useEffect(() => {
    if (!isOnline) {
      if (pendingAction) {
        setPendingAction(null);
        setVerifyMobileInput('');
        setVerifyError('');
      }
      if (pinnedCard && editing) {
        setEditing(false);
        setMatches([]);
        setErrorMsg('');
      }
    }
  }, [isOnline, pinnedCard, editing, pendingAction]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const pinnedCardModel = useMemo(
    () =>
      pinnedCard
        ? buildMembershipCardModel({
            savedRecord: pinnedCard,
            displayLanguage: displayLang
          })
        : null,
    [pinnedCard, displayLang]
  );

  const finalizePin = async (record: PublicMembershipCardRecord) => {
    setBusy(true);
    try {
      const inlinePhoto = await inlinePhotoForOfflineStorage(record.photoDataUrl);
      onPinCard(record, inlinePhoto);
      setEditing(false);
      setNumberInput('');
      setMatches([]);
      setErrorMsg('');
    } finally {
      setBusy(false);
    }
  };

  const handleFetchAndPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setMatches([]);

    if (!isOnline) {
      setErrorMsg(offlineCopy.membershipTitle);
      return;
    }

    const detected = detectSavedCardLookupInput(numberInput);
    if (detected.kind === 'invalid') {
      setErrorMsg(
        tr(
          'Enter a valid Membership Number (e.g. BVA-7K4M9) or your registered 10-digit Mobile Number.',
          'कृपया वैध सदस्य क्रमांक (उदा. BVA-7K4M9) किंवा नोंदणीकृत १०-अंकी मोबाईल क्रमांक प्रविष्ट करा.',
          'कृपया मान्य सदस्य क्रमांक (जैसे BVA-7K4M9) या पंजीकृत 10-अंकीय मोबाइल नंबर दर्ज करें।'
        )
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);

    try {
      if (detected.kind === 'mobile') {
        const res = await lookupMembershipRecordsByMobile(detected.normalized, controller.signal);
        if (!res.ok) {
          if (res.code === 'ABORTED') return;
          setErrorMsg(
            res.status === 404
              ? tr(
                  'No active membership card found for this 10-digit mobile number.',
                  'या १०-अंकी मोबाईल क्रमांकासाठी कोणतेही सक्रिय ओळखपत्र सापडले नाही.',
                  'इस 10-अंकीय मोबाइल नंबर के लिए कोई सक्रिय सदस्य कार्ड नहीं मिला।'
                )
              : !navigator.onLine
              ? offlineCopy.membershipTitle
              : res.message ||
                tr(
                  'Unable to fetch card right now. Please try again.',
                  'सध्या कार्ड मिळवता आले नाही. कृपया पुन्हा प्रयत्न करा.',
                  'अभी कार्ड प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।'
                )
          );
          return;
        }
        if (res.records.length === 1) {
          await finalizePin(res.records[0]);
        } else {
          setMatches(res.records);
        }
        return;
      }

      const res = await fetchMembershipRecordByCode(detected.normalized, controller.signal);
      if (!res.ok) {
        if (res.code === 'ABORTED') return;
        setErrorMsg(
          res.status === 404
            ? tr(
                'No active membership card matches this membership number.',
                'या सदस्य क्रमांकाशी जुळणारे कोणतेही सक्रिय ओळखपत्र सापडले नाही.',
                'इस सदस्य क्रमांक से मेल खाने वाला कोई सक्रिय कार्ड नहीं मिला।'
              )
            : !navigator.onLine
            ? offlineCopy.membershipTitle
            : res.message ||
              tr(
                'Unable to fetch card right now. Please try again.',
                'सध्या कार्ड मिळवता आले नाही. कृपया पुन्हा प्रयत्न करा.',
                'अभी कार्ड प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।'
              )
        );
        return;
      }

      await finalizePin(res.record);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyPinnedCode = () => {
    if (!pinnedCard) return;
    onCopyCode(pinnedCard.membershipCode);
    setCopiedLocal(true);
    window.setTimeout(() => setCopiedLocal(false), 1800);
  };

  const handleRequestManageAction = (action: PinnedCardManageAction) => {
    const gate = resolvePinnedCardActionGate(isOnline, action);
    if (!gate.allowed || !pinnedCard) return;
    setPendingAction(action);
    setVerifyMobileInput('');
    setVerifyError('');
  };

  const handleCancelVerification = () => {
    setPendingAction(null);
    setVerifyMobileInput('');
    setVerifyError('');
  };

  const handleVerifyAndProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinnedCard || !pendingAction) return;

    const gate = resolvePinnedCardActionGate(isOnline, pendingAction);
    if (!gate.allowed) {
      setVerifyError(offlineCopy.pinnedChangeOfflineHint);
      return;
    }

    if (!isValidIndianMobileFormat(verifyMobileInput)) {
      setVerifyError(
        tr(
          'Enter the valid 10-digit Indian mobile number registered with this card.',
          'या कार्डसाठी नोंदणीकृत वैध १०-अंकी भारतीय मोबाईल क्रमांक प्रविष्ट करा.',
          'इस कार्ड के साथ पंजीकृत मान्य 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें।'
        )
      );
      return;
    }

    setVerifyBusy(true);
    setVerifyError('');
    try {
      const res = await unlockPersonalMembershipCard({
        code: pinnedCard.membershipCode,
        mobileNumber: verifyMobileInput
      });

      if (!res.ok) {
        if (res.status === 403 || res.code === 'VERIFICATION_FAILED') {
          setVerifyError(
            tr(
              'Mobile number did not match this membership card. Please enter the exact registered 10-digit mobile number.',
              'प्रविष्ट केलेला मोबाईल क्रमांक या ओळखपत्राशी जुळत नाही. कृपया नोंदणीकृत १०-अंकी मोबाईल क्रमांक टाका.',
              'दर्ज किया गया मोबाइल नंबर इस सदस्य कार्ड से मेल नहीं खाता। कृपया पंजीकृत 10-अंकीय मोबाइल नंबर दर्ज करें।'
            )
          );
        } else if (res.status === 429) {
          setVerifyError(
            tr(
              'Too many verification attempts. Please wait a minute and try again.',
              'खूप वेळा पडताळणी प्रयत्न झाले आहेत. कृपया एक मिनिट थांबून पुन्हा प्रयत्न करा.',
              'बहुत अधिक सत्यापन प्रयास हुए हैं। कृपया एक मिनट प्रतीक्षा करें और पुनः प्रयास करें।'
            )
          );
        } else if (!navigator.onLine) {
          setVerifyError(offlineCopy.pinnedChangeOfflineHint);
        } else {
          setVerifyError(
            res.message ||
              tr(
                'Unable to verify your mobile number right now. Please try again.',
                'सध्या मोबाईल पडताळणी करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
                'अभी मोबाइल सत्यापित नहीं हो सका। कृपया पुनः प्रयास करें।'
              )
          );
        }
        return;
      }

      // Server confirmed registered mobile number matches this card
      const confirmedAction = pendingAction;
      setPendingAction(null);
      setVerifyMobileInput('');
      setVerifyError('');

      if (confirmedAction === 'remove') {
        onClearPinnedCard();
        setEditing(false);
        setNumberInput('');
        setMatches([]);
        setErrorMsg('');
      } else {
        setEditing(true);
        setNumberInput('');
        setErrorMsg('');
        setMatches([]);
      }
    } finally {
      setVerifyBusy(false);
    }
  };

  const showPinnedCardView = Boolean(pinnedCard && pinnedCardModel && !editing);

  return (
    <div
      ref={sectionRef}
      id="bva-my-saved-card"
      data-testid="fixed-saved-card-section"
      className="rounded-2xl border border-[#073997]/25 bg-white p-4 sm:p-6 shadow-[0_10px_28px_rgba(10,27,66,0.06)] space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#073997] text-[#FFF033] flex items-center justify-center shrink-0">
            <IdCard className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-[#0A1B42] font-marathi leading-tight">
              {tr('My Saved Card', 'माझे जतन ओळखपत्र', 'मेरा सहेजा गया कार्ड')}
            </h3>
            <p className="text-xs text-slate-600 font-marathi leading-snug">
              {showPinnedCardView
                ? !isOnline
                  ? offlineCopy.pinnedOfflineBanner
                  : tr(
                      'Fixed on this device · Always visible even in Offline Mode',
                      'या डिव्हाइसवर कायम जतन · ऑफलाइन मोडमध्येही नेहमी उपलब्ध',
                      'इस डिवाइस पर स्थायी रूप से सहेजा गया · ऑफ़लाइन मोड में भी उपलब्ध'
                    )
                : tr(
                    'Enter your Membership or Mobile Number once to keep your card fixed here offline',
                    'तुमचे ओळखपत्र ऑफलाइन कायम दिसण्यासाठी एकदा सदस्य किंवा मोबाईल क्रमांक प्रविष्ट करा',
                    'अपना कार्ड ऑफ़लाइन स्थायी रूप से देखने के लिए एक बार सदस्य या मोबाइल नंबर दर्ज करें'
                  )}
            </p>
          </div>
        </div>

        {/* Clean Unboxed Status Metadata */}
        <div className="flex items-center gap-1.5 text-xs font-bold shrink-0">
          {!isOnline ? (
            <span
              data-testid="fixed-card-offline-status"
              className="inline-flex items-center gap-1.5 text-amber-800"
            >
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-marathi">
                {tr('Offline Mode', 'ऑफलाइन मोड', 'ऑफ़लाइन मोड')}
              </span>
            </span>
          ) : showPinnedCardView ? (
            <span
              data-testid="fixed-card-saved-status"
              className="inline-flex items-center gap-1.5 text-emerald-800"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-marathi">
                {tr('Saved Offline Ready', 'ऑफलाइन उपलब्ध', 'ऑफ़लाइन तैयार')}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#073997]">
              <Pin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-marathi">
                {tr('Fixed Card Slot', 'कायमचे कार्ड स्थान', 'स्थायी कार्ड स्थान')}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* STATE A: PINNED SAVED CARD VISIBLE (WORKS 100% OFFLINE) */}
      {showPinnedCardView && pinnedCard && pinnedCardModel ? (
        <div
          data-testid="fixed-saved-card-display"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] gap-5 items-center"
        >
          <div className="w-full max-w-[440px] mx-auto lg:mx-0">
            <MembershipCardPreview
              model={pinnedCardModel}
              activeSide="front"
              prefersReducedMotion={prefersReducedMotion}
            />
          </div>

          <div className="space-y-4 min-w-0">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500">
                {tr('Saved Member', 'जतन सदस्य', 'सहेजा गया सदस्य')}
              </p>
              <p
                data-testid="fixed-card-member-name"
                className="text-lg font-extrabold text-[#0A1B42] font-marathi leading-snug"
              >
                {pinnedCard.fullName}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  data-testid="fixed-card-member-code"
                  className="font-mono font-extrabold text-[#073997] tabular-nums"
                >
                  {pinnedCard.membershipCode}
                </span>
                {(pinnedCard.stationTown || pinnedCard.locality) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-marathi">
                      {pinnedCard.stationTown || pinnedCard.locality}
                    </span>
                  </>
                )}
              </p>
            </div>

            {/* Instant Offline Card Language Switcher */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Saved card language">
              {(['mr', 'en', 'hi'] as CardLanguage[]).map((langOpt) => (
                <button
                  key={langOpt}
                  type="button"
                  data-testid={`fixed-card-lang-${langOpt}`}
                  aria-pressed={displayLang === langOpt}
                  onClick={() => setDisplayLang(langOpt)}
                  className={`px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    displayLang === langOpt
                      ? 'bg-[#073997] text-white'
                      : 'bg-slate-100 text-[#0A1B42] hover:bg-slate-200'
                  }`}
                >
                  {langOpt === 'mr' ? 'मराठी' : langOpt === 'hi' ? 'हिंदी' : 'English'}
                </button>
              ))}
            </div>

            {/* Primary Offline-Capable Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="fixed-card-enlarge-qr-btn"
                onClick={() => onEnlargeQr(pinnedCard)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tr('Enlarge QR', 'मोठा QR पहा', 'बड़ा QR देखें')}</span>
              </button>

              <button
                type="button"
                data-testid="fixed-card-copy-btn"
                onClick={handleCopyPinnedCode}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FAF9F5] hover:bg-[#FFF033]/50 border border-slate-300 text-[#0A1B42] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedLocal ? (
                  <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {copiedLocal
                    ? tr('Copied', 'कॉपी झाले', 'कॉपी हुआ')
                    : tr('Copy Number', 'क्रमांक कॉपी करा', 'क्रमांक कॉपी करें')}
                </span>
              </button>
            </div>

            {/* Secondary Card Management Controls (Strictly disabled & hidden in Offline Mode; Mobile-Verified when Online) */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              {!isOnline ? (
                <p
                  data-testid="fixed-card-offline-manage-lock"
                  className="inline-flex items-start gap-2 text-xs font-semibold text-amber-800 font-marathi leading-snug"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{offlineCopy.pinnedChangeOfflineHint}</span>
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      data-testid="fixed-card-change-btn"
                      onClick={() => handleRequestManageAction('change')}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] font-bold transition-colors cursor-pointer ${
                        pendingAction === 'change'
                          ? 'text-[#0A1B42] underline underline-offset-4'
                          : 'text-[#073997] hover:text-[#0A1B42]'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tr('Change Card', 'कार्ड बदला', 'कार्ड बदलें')}</span>
                    </button>

                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>

                    <button
                      type="button"
                      data-testid="fixed-card-remove-btn"
                      onClick={() => handleRequestManageAction('remove')}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] font-bold transition-colors cursor-pointer ${
                        pendingAction === 'remove'
                          ? 'text-rose-700 underline underline-offset-4'
                          : 'text-slate-600 hover:text-rose-700'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tr('Remove from Device', 'डिव्हाइसवरून काढा', 'डिवाइस से हटाएं')}</span>
                    </button>
                  </div>

                  {/* Inline Registered Mobile Number Verification Gate */}
                  {pendingAction && (
                    <form
                      onSubmit={(e) => void handleVerifyAndProceed(e)}
                      data-testid="fixed-card-verify-panel"
                      className="rounded-xl border border-[#073997]/25 bg-[#F7F9FC] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start gap-2">
                        <Smartphone
                          className="w-4 h-4 text-[#073997] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-extrabold text-[#0A1B42] font-marathi">
                            {pendingAction === 'remove'
                              ? tr(
                                  'Verify Registered Mobile Number to Remove Card',
                                  'कार्ड काढण्यासाठी नोंदणीकृत मोबाईल क्रमांक पडताळा',
                                  'कार्ड हटाने के लिए पंजीकृत मोबाइल नंबर सत्यापित करें'
                                )
                              : tr(
                                  'Verify Registered Mobile Number to Change Card',
                                  'कार्ड बदलण्यासाठी नोंदणीकृत मोबाईल क्रमांक पडताळा',
                                  'कार्ड बदलने के लिए पंजीकृत मोबाइल नंबर सत्यापित करें'
                                )}
                          </p>
                          <p className="text-[11px] text-slate-600 font-marathi leading-snug">
                            {tr(
                              `Enter the 10-digit mobile number registered for ${pinnedCard.membershipCode}.`,
                              `${pinnedCard.membershipCode} साठी नोंदणीकृत १०-अंकी मोबाईल क्रमांक प्रविष्ट करा.`,
                              `${pinnedCard.membershipCode} के लिए पंजीकृत 10-अंकीय मोबाइल नंबर दर्ज करें।`
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <label htmlFor="bva-fixed-card-verify-mobile" className="sr-only">
                          {tr(
                            'Registered 10-digit mobile number',
                            'नोंदणीकृत १०-अंकी मोबाईल क्रमांक',
                            'पंजीकृत 10-अंकीय मोबाइल नंबर'
                          )}
                        </label>
                        <input
                          id="bva-fixed-card-verify-mobile"
                          data-testid="fixed-card-verify-mobile-input"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel"
                          value={verifyMobileInput}
                          onChange={(e) => {
                            setVerifyMobileInput(e.target.value);
                            if (verifyError) setVerifyError('');
                          }}
                          placeholder={tr(
                            '10-digit registered mobile number',
                            '१०-अंकी नोंदणीकृत मोबाईल क्रमांक',
                            '10-अंकीय पंजीकृत मोबाइल नंबर'
                          )}
                          className="flex-1 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white font-mono text-sm text-[#0A1B42] placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                        />

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="submit"
                            data-testid="fixed-card-verify-submit-btn"
                            disabled={verifyBusy}
                            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                              pendingAction === 'remove'
                                ? 'bg-rose-700 hover:bg-rose-800'
                                : 'bg-[#073997] hover:bg-[#0A1B42]'
                            }`}
                          >
                            {verifyBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                            ) : (
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>
                              {verifyBusy
                                ? tr('Verifying…', 'पडताळणी सुरू…', 'सत्यापन…')
                                : pendingAction === 'remove'
                                ? tr('Verify & Remove', 'पडताळा आणि काढा', 'सत्यापित कर हटाएं')
                                : tr('Verify & Change', 'पडताळा आणि बदला', 'सत्यापित कर बदलें')}
                            </span>
                          </button>

                          <button
                            type="button"
                            data-testid="fixed-card-verify-cancel-btn"
                            disabled={verifyBusy}
                            onClick={handleCancelVerification}
                            className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0A1B42] cursor-pointer whitespace-nowrap"
                          >
                            {tr('Cancel', 'रद्द करा', 'रद्द करें')}
                          </button>
                        </div>
                      </div>

                      {verifyError && (
                        <p
                          role="alert"
                          data-testid="fixed-card-verify-error"
                          className="text-xs font-semibold text-rose-700 flex items-start gap-1.5"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{verifyError}</span>
                        </p>
                      )}
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* STATE B: ENTER NUMBER TO FIX YOUR CARD HERE */
        <div data-testid="fixed-saved-card-setup" className="space-y-3">
          {!isOnline ? (
            <div
              role="status"
              data-testid="fixed-card-empty-offline"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 flex items-start gap-3 text-amber-950"
            >
              <WifiOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-extrabold font-marathi">
                  {offlineCopy.membershipTitle}
                </p>
                <p className="text-xs text-amber-900 leading-relaxed font-marathi">
                  {offlineCopy.pinnedEmptyOfflineHint}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleFetchAndPin(e)} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1 min-w-0">
                  <label htmlFor="bva-fixed-card-input" className="sr-only">
                    {tr(
                      'Enter your Membership Number or 10-digit Mobile Number to fix your card',
                      'तुमचे कार्ड जतन करण्यासाठी सदस्य क्रमांक किंवा १०-अंकी मोबाईल क्रमांक टाका',
                      'अपना कार्ड सहेजने के लिए सदस्य क्रमांक या 10-अंकीय मोबाइल नंबर दर्ज करें'
                    )}
                  </label>
                  <input
                    id="bva-fixed-card-input"
                    data-testid="fixed-card-number-input"
                    type="text"
                    value={numberInput}
                    onChange={(e) => {
                      setNumberInput(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder={tr(
                      'Enter Membership No. (BVA-XXXXX) or 10-digit Mobile',
                      'सदस्य क्रमांक (BVA-XXXXX) किंवा १०-अंकी मोबाईल टाका',
                      'सदस्य क्रमांक (BVA-XXXXX) या 10-अंकीय मोबाइल दर्ज करें'
                    )}
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="w-full px-4 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-[#FAF9F5] focus:bg-white font-mono text-base sm:text-sm text-[#0A1B42] placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    data-testid="fixed-card-save-btn"
                    disabled={busy}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-sm font-bold font-marathi transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <Pin className="w-4 h-4 text-[#FFF033] shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {busy
                        ? tr('Saving Card…', 'कार्ड जतन होत आहे…', 'कार्ड सहेजा जा रहा है…')
                        : tr('Save My Card', 'माझे कार्ड जतन करा', 'मेरा कार्ड सहेजें')}
                    </span>
                  </button>

                  {editing && pinnedCard && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        setErrorMsg('');
                        setMatches([]);
                      }}
                      className="px-4 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1B42] cursor-pointer whitespace-nowrap"
                    >
                      {tr('Cancel', 'रद्द करा', 'रद्द करें')}
                    </button>
                  )}
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  data-testid="fixed-card-error"
                  className="text-xs font-semibold text-rose-700 flex items-center gap-1.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </p>
              )}
            </form>
          )}

          {/* Family Mobile Match Picker (when a 10-digit mobile maps to multiple member cards) */}
          {matches.length > 1 && (
            <div
              data-testid="fixed-card-match-picker"
              className="rounded-xl border border-[#073997]/20 bg-[#F7F9FC] p-3.5 space-y-2.5"
            >
              <p className="text-xs font-extrabold text-[#0A1B42]">
                {tr(
                  'Choose which membership card to fix on this device:',
                  'या डिव्हाइसवर कायम ठेवण्यासाठी ओळखपत्र निवडा:',
                  'इस डिवाइस पर स्थायी रखने के लिए सदस्य कार्ड चुनें:'
                )}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matches.map((item) => (
                  <button
                    key={item.membershipCode}
                    type="button"
                    disabled={busy}
                    onClick={() => void finalizePin(item)}
                    className="flex items-center gap-3 p-2.5 min-h-[56px] rounded-xl border border-slate-200 bg-white hover:border-[#073997] text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={item.photoDataUrl}
                      alt={item.fullName}
                      className="w-10 h-12 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[#0A1B42] truncate">
                        {item.fullName}
                      </p>
                      <p className="font-mono text-[11px] font-bold text-[#073997]">
                        {item.membershipCode}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.stationTown || item.locality}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
