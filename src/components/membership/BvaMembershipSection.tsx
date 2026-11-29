import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Lock,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Unlock,
  Upload,
  X
} from 'lucide-react';
import { Lang } from '../../data/dossier/types';
import {
  CardFocusField,
  CardLanguage,
  CardSide,
  DEFAULT_PHOTO_CROP,
  FIELD_LIMITS,
  MEMBERSHIP_TAB_LABELS,
  MembershipDraftInput,
  MembershipRecordState,
  MembershipValidationErrors,
  PARTY_TAGLINE_MR,
  PersonalMembershipCardRecord,
  PhotoCropTransform,
  SavedMembershipCardRecord,
  buildMembershipCardModel,
  extractCardCodeFromLocation,
  isPersonalMembershipRecord,
  isValidIndianMobileFormat,
  isValidMembershipCode,
  normalizeMembershipCode,
  resolveAutoCardSide,
  validateMembershipDraft
} from '../../utils/membershipRules';
import {
  BackendHealthStatus,
  checkMembershipBackendHealth,
  createClientIdempotencyKey,
  createMembershipRecord,
  fetchMembershipRecordByCode,
  renderFittedPortraitDataUrl,
  unlockPersonalMembershipCard,
  validateAndLoadPhotoFile
} from '../../utils/membershipClient';
import {
  exportMembershipCardPdfBlob,
  exportMembershipCardPngBlob,
  triggerBlobDownload
} from '../../utils/membershipCardCanvas';
import { signInMemberWithGoogle } from '../../lib/firebase';
import { MembershipCardPreview } from './MembershipCardPreview';
import { BvaQrScannerPanel } from './BvaQrScannerPanel';

interface BvaMembershipSectionProps {
  currentLang: Lang;
}

type MembershipTab = 'register' | 'lookup';
type LookupStatus = 'idle' | 'finding' | 'found' | 'not-found' | 'error';

const EMPTY_DRAFT = (lang: CardLanguage): MembershipDraftInput => ({
  fullName: '',
  mobileNumber: '',
  dateOfBirth: '',
  locality: '',
  address: '',
  cardLanguage: lang,
  photoDataUrl: '',
  consentVoluntary: false,
  consentPublicCard: false
});

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export const BvaMembershipSection: React.FC<BvaMembershipSectionProps> = ({
  currentLang
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();

  const [activeTab, setActiveTab] = useState<MembershipTab>('register');
  const [backendHealth, setBackendHealth] = useState<BackendHealthStatus | null>(null);

  // Registration state (single authoritative form state)
  const [draft, setDraft] = useState<MembershipDraftInput>(() => EMPTY_DRAFT(currentLang));
  const manualCardLangRef = useRef<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<MembershipValidationErrors>({});
  const [recordState, setRecordState] = useState<MembershipRecordState>('draft');
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string>('');
  const [savedRecord, setSavedRecord] = useState<PersonalMembershipCardRecord | null>(null);
  const [issuanceSweepKey, setIssuanceSweepKey] = useState<number>(0);

  // Short-lived member access tokens held strictly in JS memory (never localStorage)
  const personalTokenByCodeRef = useRef<Map<string, string>>(new Map());
  const [googleSession, setGoogleSession] = useState<{
    email: string;
    idToken: string;
  } | null>(null);
  const [googleBusy, setGoogleBusy] = useState<boolean>(false);

  // Photo source & fitting state
  const [sourcePhotoUrl, setSourcePhotoUrl] = useState<string>('');
  const [photoCrop, setPhotoCrop] = useState<PhotoCropTransform>(DEFAULT_PHOTO_CROP);
  const [showPhotoAdjust, setShowPhotoAdjust] = useState<boolean>(false);
  const [photoUploadMsg, setPhotoUploadMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stable idempotency key per draft submission (prevents duplicates on double-click/retry)
  const idempotencyKeyRef = useRef<string>(createClientIdempotencyKey());
  const isSubmittingRef = useRef<boolean>(false);

  // Card side & focus state (registration tab)
  const [regSide, setRegSide] = useState<CardSide>('front');
  const [manualOverride, setManualOverride] = useState<boolean>(false);
  const [focusedField, setFocusedField] = useState<CardFocusField | null>(null);
  const [isFormFocused, setIsFormFocused] = useState<boolean>(false);
  const previousFocusGroupRef = useRef<CardSide | null>('front');
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState<boolean>(false);

  // Saved card language override (changes displayed/downloaded language while retaining exact record/ID/QR)
  const [savedDisplayLang, setSavedDisplayLang] = useState<CardLanguage>(currentLang);

  // Existing-card lookup tab state
  const [lookupInput, setLookupInput] = useState<string>('');
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>('idle');
  const [lookupRecord, setLookupRecord] = useState<SavedMembershipCardRecord | null>(null);
  const [lookupSide, setLookupSide] = useState<CardSide>('front');
  const [lookupDisplayLang, setLookupDisplayLang] = useState<CardLanguage>(currentLang);
  const [lookupSweepKey, setLookupSweepKey] = useState<number>(0);
  const [scannerExpanded, setScannerExpanded] = useState<boolean>(true);
  const lookupAbortRef = useRef<AbortController | null>(null);
  const lookupSeqRef = useRef<number>(0);
  const lookupInputRef = useRef<HTMLInputElement | null>(null);

  // Protected personal reverse unlock state (for public QR lookups)
  const [showUnlockPanel, setShowUnlockPanel] = useState<boolean>(false);
  const [unlockMobileInput, setUnlockMobileInput] = useState<string>('');
  const [unlockBusy, setUnlockBusy] = useState<boolean>(false);
  const [unlockError, setUnlockError] = useState<string>('');

  // Download, copy & share feedback states
  const [exportBusy, setExportBusy] = useState<null | 'pdf' | 'front' | 'back'>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Enlarged flat high-contrast QR modal for effortless phone-to-screen scanning
  const [enlargedQrRecord, setEnlargedQrRecord] = useState<SavedMembershipCardRecord | null>(null);
  const [enlargedQrImageUrl, setEnlargedQrImageUrl] = useState<string>('');

  const resultPanelRef = useRef<HTMLDivElement | null>(null);
  const lookupResultRef = useRef<HTMLDivElement | null>(null);
  const unlockPanelRef = useRef<HTMLDivElement | null>(null);
  const tabRegisterRef = useRef<HTMLButtonElement | null>(null);
  const tabLookupRef = useRef<HTMLButtonElement | null>(null);

  const tr = useCallback(
    (en: string, mr: string, hi: string) =>
      currentLang === 'mr' ? mr : currentLang === 'hi' ? hi : en,
    [currentLang]
  );

  // Check backend health once on mount
  useEffect(() => {
    const controller = new AbortController();
    checkMembershipBackendHealth(controller.signal).then(setBackendHealth);
    return () => controller.abort();
  }, []);

  // Generate razor-sharp large flat QR image when Enlarged QR modal is opened
  useEffect(() => {
    let cancelled = false;
    if (!enlargedQrRecord?.qrUrl) {
      setEnlargedQrImageUrl('');
      return;
    }
    QRCode.toDataURL(enlargedQrRecord.qrUrl, {
      errorCorrectionLevel: 'M',
      margin: 4,
      width: 640,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
      .then((url) => {
        if (!cancelled) setEnlargedQrImageUrl(url);
      })
      .catch(() => {
        if (!cancelled) setEnlargedQrImageUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [enlargedQrRecord]);

  useEffect(() => {
    if (!enlargedQrRecord) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEnlargedQrRecord(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enlargedQrRecord]);

  // Follow site language on unissued draft until the user explicitly chooses a specific card language
  useEffect(() => {
    if (recordState !== 'saved' && !manualCardLangRef.current) {
      setDraft((prev) =>
        prev.cardLanguage === currentLang ? prev : { ...prev, cardLanguage: currentLang }
      );
    }
  }, [currentLang, recordState]);

  // Revoke object URL on unmount or photo replacement
  useEffect(() => {
    return () => {
      if (sourcePhotoUrl) {
        URL.revokeObjectURL(sourcePhotoUrl);
      }
    };
  }, [sourcePhotoUrl]);

  // Refit member photograph smoothly whenever zoom/offset changes
  useEffect(() => {
    if (!sourcePhotoUrl) return;
    let cancelled = false;
    renderFittedPortraitDataUrl(sourcePhotoUrl, photoCrop)
      .then((fittedDataUrl) => {
        if (cancelled) return;
        setDraft((prev) => ({ ...prev, photoDataUrl: fittedDataUrl }));
        setFieldErrors((prev) => {
          if (!prev.photoDataUrl) return prev;
          const next = { ...prev };
          delete next.photoDataUrl;
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) {
          setPhotoUploadMsg(
            tr(
              'Could not process this image. Try another JPEG, PNG, or WebP photo.',
              'हे छायाचित्र प्रक्रिया करता आले नाही. कृपया दुसरे JPEG, PNG किंवा WebP छायाचित्र वापरा.',
              'यह छायाचित्र प्रोसेस नहीं हो सका। कृपया अन्य JPEG, PNG या WebP फोटो चुनें।'
            )
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [sourcePhotoUrl, photoCrop, tr]);

  const executeLookup = useCallback(
    async (rawCode: string, options?: { fromScanner?: boolean }) => {
      const normalized = normalizeMembershipCode(rawCode);

      // Cancel any in-flight lookup so stale responses can never overwrite newer ones
      lookupAbortRef.current?.abort();
      const controller = new AbortController();
      lookupAbortRef.current = controller;
      const reqSeq = ++lookupSeqRef.current;

      // Clear previous person's card & unlock state immediately
      setLookupRecord(null);
      setActionFeedback(null);
      setShowUnlockPanel(false);
      setUnlockMobileInput('');
      setUnlockError('');

      if (!normalized || !isValidMembershipCode(normalized)) {
        setLookupStatus('not-found');
        return;
      }

      setLookupStatus('finding');

      const res = await fetchMembershipRecordByCode(normalized, controller.signal);

      if (reqSeq !== lookupSeqRef.current || (!res.ok && res.code === 'ABORTED')) {
        return;
      }

      if (!res.ok) {
        if (res.status === 404) {
          setLookupStatus('not-found');
        } else {
          setLookupStatus('error');
        }
        return;
      }

      if (normalizeMembershipCode(res.record.membershipCode) !== normalized) {
        setLookupStatus('error');
        return;
      }

      setLookupRecord(res.record);
      setLookupDisplayLang(res.record.cardLanguage);
      setLookupSide('front');
      setLookupStatus('found');
      setLookupSweepKey((k) => k + 1);
      if (options?.fromScanner) {
        setScannerExpanded(false);
      }
    },
    []
  );

  // Auto-open My BVA Membership Card tab and load matching record when arriving via QR URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const codeFromUrl = extractCardCodeFromLocation(
      window.location.search,
      window.location.hash
    );
    if (codeFromUrl) {
      const normalized = normalizeMembershipCode(codeFromUrl);
      setActiveTab('lookup');
      setLookupInput(normalized);
      setScannerExpanded(false);
      void executeLookup(normalized, { fromScanner: true });

      const timer = window.setTimeout(() => {
        const section = document.getElementById('bva-membership');
        if (section) {
          section.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }
      }, 140);
      return () => window.clearTimeout(timer);
    }
  }, [executeLookup, prefersReducedMotion]);

  // Collapse mobile compact preview automatically if virtual keyboard shrinks visualViewport drastically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const onResize = () => {
      if (window.innerWidth < 1024 && vv.height < window.innerHeight * 0.72) {
        setMobilePreviewOpen(false);
      }
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  const updateDraftField = <K extends keyof MembershipDraftInput>(
    key: K,
    value: MembershipDraftInput[K]
  ) => {
    // Rotate idempotency key if user edits fields after a prior error/draft change
    if (recordState !== 'saved') {
      idempotencyKeyRef.current = createClientIdempotencyKey();
      if (recordState === 'error') {
        setRecordState('draft');
        setSubmitErrorMsg('');
      }
    }
    setDraft((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFieldFocus = (field: CardFocusField) => {
    setFocusedField(field);
    setIsFormFocused(true);
    const { nextSide, nextManualOverride, nextGroup } = resolveAutoCardSide({
      focusField: field,
      previousGroup: previousFocusGroupRef.current,
      currentSide: regSide,
      manualOverride
    });
    previousFocusGroupRef.current = nextGroup;
    setManualOverride(nextManualOverride);
    if (nextSide !== regSide) {
      setRegSide(nextSide);
    }
  };

  const handleFieldBlur = () => {
    setFocusedField(null);
    setIsFormFocused(false);
  };

  const handleManualSideSelect = (side: CardSide) => {
    setRegSide(side);
    setManualOverride(true);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploadMsg('');

    const validated = await validateAndLoadPhotoFile(file);
    if (!validated.ok) {
      const msg =
        validated.errorKey === 'type'
          ? tr(
              'Please select a JPEG, PNG, or WebP photograph.',
              'कृपया JPEG, PNG किंवा WebP छायाचित्र निवडा.',
              'कृपया JPEG, PNG या WebP छायाचित्र चुनें।'
            )
          : validated.errorKey === 'size'
          ? tr(
              'Image file must be under 8 MB.',
              'छायाचित्राचा आकार ८ MB पेक्षा कमी असावा.',
              'फोटो का आकार 8 MB से कम होना चाहिए।'
            )
          : tr(
              'Could not read this image. Please choose a clear portrait photograph.',
              'हे छायाचित्र वाचता आले नाही. कृपया स्पष्ट छायाचित्र निवडा.',
              'यह छवि पढ़ी नहीं जा सकी। कृपया स्पष्ट छायाचित्र चुनें।'
            );
      setPhotoUploadMsg(msg);
      return;
    }

    if (sourcePhotoUrl) {
      URL.revokeObjectURL(sourcePhotoUrl);
    }
    setPhotoCrop(DEFAULT_PHOTO_CROP);
    setSourcePhotoUrl(validated.loaded.objectUrl);
    setShowPhotoAdjust(true);
    handleFieldFocus('photo');
    idempotencyKeyRef.current = createClientIdempotencyKey();
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current || recordState === 'saving') return;

    const validation = validateMembershipDraft(draft, currentLang);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmitErrorMsg(
        tr(
          'Please complete all highlighted fields and consent choices before generating your card.',
          'ओळखपत्र तयार करण्यापूर्वी कृपया सर्व अधोरेखित रकाने व संमती पर्याय पूर्ण करा.',
          'कार्ड बनाने से पहले कृपया सभी आवश्यक फ़ील्ड और सहमति विकल्प पूरे करें।'
        )
      );
      return;
    }

    if (backendHealth && !backendHealth.available) {
      setRecordState('error');
      setSubmitErrorMsg(
        tr(
          'Membership issuance is temporarily unavailable because the server configuration is incomplete.',
          'सर्व्हर कॉन्फिगरेशन अपूर्ण असल्यामुळे सदस्य ओळखपत्र जारी करणे सध्या उपलब्ध नाही.',
          'सर्वर कॉन्फ़िगरेशन अधूरा होने के कारण सदस्यता कार्ड जारी करना वर्तमान में उपलब्ध नहीं है।'
        )
      );
      return;
    }

    isSubmittingRef.current = true;
    setRecordState('saving');
    setSubmitErrorMsg('');
    setActionFeedback(null);

    const result = await createMembershipRecord(draft, idempotencyKeyRef.current, {
      firebaseIdToken: googleSession?.idToken || null
    });
    isSubmittingRef.current = false;

    if (!result.ok) {
      setRecordState('error');
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors as MembershipValidationErrors);
      }
      setSubmitErrorMsg(result.message);
      return;
    }

    if (result.personalAccessToken) {
      personalTokenByCodeRef.current.set(
        result.record.membershipCode,
        result.personalAccessToken
      );
    }
    setSavedRecord(result.record);
    setSavedDisplayLang(result.record.cardLanguage);
    setRecordState('saved');
    setRegSide('front');
    setFocusedField(null);
    setIsFormFocused(false);
    setIssuanceSweepKey((k) => k + 1);

    // Bring issued card result smoothly into view without trapping focus
    window.setTimeout(() => {
      resultPanelRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest'
      });
    }, 120);
  };

  const handleLinkGoogleAccount = async () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    try {
      const session = await signInMemberWithGoogle();
      setGoogleSession({ email: session.email, idToken: session.idToken });
    } catch {
      // User closed popup or popup blocked; keep optional registration unobstructed
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleUnlockWithMobile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupRecord || unlockBusy) return;
    setUnlockError('');

    if (!isValidIndianMobileFormat(unlockMobileInput)) {
      setUnlockError(
        tr(
          'Enter the 10-digit mobile number used during membership registration.',
          'सदस्य नोंदणीवेळी वापरलेला १०-अंकी मोबाईल क्रमांक प्रविष्ट करा.',
          'सदस्यता पंजीकरण के समय दर्ज किया गया 10-अंकीय मोबाइल नंबर लिखें।'
        )
      );
      return;
    }

    setUnlockBusy(true);
    const res = await unlockPersonalMembershipCard({
      code: lookupRecord.membershipCode,
      mobileNumber: unlockMobileInput
    });
    setUnlockBusy(false);

    if (!res.ok) {
      setUnlockError(
        tr(
          'The mobile number did not match this membership record. Please check and try again.',
          'हा मोबाईल क्रमांक या सदस्यत्व नोंदीशी जुळला नाही. कृपया तपासून पुन्हा प्रयत्न करा.',
          'यह मोबाइल नंबर इस सदस्यता अभिलेख से मेल नहीं खाया। कृपया जांच कर पुनः प्रयास करें।'
        )
      );
      return;
    }

    if (res.personalAccessToken) {
      personalTokenByCodeRef.current.set(res.record.membershipCode, res.personalAccessToken);
    }
    setLookupRecord(res.record);
    setShowUnlockPanel(false);
    setUnlockMobileInput('');
    setUnlockError('');
    setLookupSide('back');
    setActionFeedback({
      type: 'success',
      text: tr(
        'Personal card access verified. Back side and full 2-page PDF download are now unlocked.',
        'वैयक्तिक ओळखपत्र पडताळणी पूर्ण झाली. मागील बाजू आणि २-पानी PDF डाउनलोड आता उपलब्ध आहे.',
        'व्यक्तिगत कार्ड सत्यापन पूर्ण हुआ। पिछला भाग और 2-पृष्ठ PDF डाउनलोड अब उपलब्ध है।'
      )
    });
  };

  const handleUnlockWithGoogle = async () => {
    if (!lookupRecord || unlockBusy) return;
    setUnlockBusy(true);
    setUnlockError('');
    try {
      const session = await signInMemberWithGoogle();
      setGoogleSession({ email: session.email, idToken: session.idToken });
      const res = await unlockPersonalMembershipCard({
        code: lookupRecord.membershipCode,
        firebaseIdToken: session.idToken
      });
      if (!res.ok) {
        setUnlockError(
          tr(
            'This Google account is not linked to this membership card. Verify with your registered mobile number instead.',
            'हे Google खाते या ओळखपत्राशी जोडलेले नाही. कृपया नोंदणीकृत मोबाईल क्रमांकाद्वारे पडताळणी करा.',
            'यह Google खाता इस कार्ड से जुड़ा नहीं है। कृपया पंजीकृत मोबाइल नंबर से सत्यापन करें।'
          )
        );
        return;
      }
      if (res.personalAccessToken) {
        personalTokenByCodeRef.current.set(res.record.membershipCode, res.personalAccessToken);
      }
      setLookupRecord(res.record);
      setShowUnlockPanel(false);
      setLookupSide('back');
      setActionFeedback({
        type: 'success',
        text: tr(
          'Personal card access verified via linked Google account.',
          'जोडलेल्या Google खात्याद्वारे वैयक्तिक ओळखपत्र पडताळणी पूर्ण झाली.',
          'जुड़े Google खाते के माध्यम से व्यक्तिगत कार्ड सत्यापन पूर्ण हुआ।'
        )
      });
    } catch {
      setUnlockError(
        tr(
          'Google sign-in was cancelled. You can verify using your registered mobile number below.',
          'Google साइन-इन रद्द झाले. तुम्ही खाली नोंदणीकृत मोबाईल क्रमांकाने पडताळणी करू शकता.',
          'Google साइन-इन रद्द किया गया। आप नीचे पंजीकृत मोबाइल नंबर से सत्यापन कर सकते हैं।'
        )
      );
    } finally {
      setUnlockBusy(false);
    }
  };

  const handleStartNewRegistration = () => {
    if (sourcePhotoUrl) URL.revokeObjectURL(sourcePhotoUrl);
    setSourcePhotoUrl('');
    setPhotoCrop(DEFAULT_PHOTO_CROP);
    setShowPhotoAdjust(false);
    setPhotoUploadMsg('');
    manualCardLangRef.current = false;
    setDraft(EMPTY_DRAFT(currentLang));
    setFieldErrors({});
    setSavedRecord(null);
    setRecordState('draft');
    setSubmitErrorMsg('');
    setActionFeedback(null);
    setRegSide('front');
    setManualOverride(false);
    previousFocusGroupRef.current = 'front';
    idempotencyKeyRef.current = createClientIdempotencyKey();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Shared card models (single source of truth for preview AND PNG/PDF downloads)
  const registrationCardModel = useMemo(
    () =>
      buildMembershipCardModel({
        draft,
        savedRecord,
        displayLanguage: savedRecord ? savedDisplayLang : draft.cardLanguage
      }),
    [draft, savedRecord, savedDisplayLang]
  );

  const lookupCardModel = useMemo(
    () =>
      lookupRecord
        ? buildMembershipCardModel({
            savedRecord: lookupRecord,
            displayLanguage: lookupDisplayLang
          })
        : null,
    [lookupRecord, lookupDisplayLang]
  );

  const promptUnlockForProtectedDownload = () => {
    setShowUnlockPanel(true);
    setActionFeedback({
      type: 'error',
      text: tr(
        'Verify your registered mobile number below to unlock the Back side and 2-page PDF download.',
        'मागील बाजू आणि २-पानी PDF डाउनलोडसाठी खाली तुमचा नोंदणीकृत मोबाईल क्रमांक पडताळा.',
        'पिछला भाग और 2-पृष्ठ PDF डाउनलोड अनलॉक करने के लिए नीचे अपना पंजीकृत मोबाइल नंबर सत्यापित करें।'
      )
    });
    window.setTimeout(() => {
      unlockPanelRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest'
      });
    }, 80);
  };

  const handleDownloadPdf = async (model: ReturnType<typeof buildMembershipCardModel>) => {
    if (!model.isIssued || exportBusy) return;
    if (!model.hasPersonalAccess) {
      promptUnlockForProtectedDownload();
      return;
    }
    setExportBusy('pdf');
    setActionFeedback(null);
    try {
      const blob = await exportMembershipCardPdfBlob(model);
      triggerBlobDownload(blob, `${model.membershipCode}-BVA-Card.pdf`);
      setActionFeedback({
        type: 'success',
        text: tr(
          '2-page membership card PDF downloaded (3.375 × 2.125 in).',
          '२-पानी सदस्य ओळखपत्र PDF डाउनलोड झाले (3.375 × 2.125 इंच).',
          '2-पृष्ठ सदस्य पहचान पत्र PDF डाउनलोड हो गया (3.375 × 2.125 इंच)।'
        )
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: tr(
          'Could not generate the PDF right now. Please try again.',
          'सध्या PDF तयार करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
          'अभी PDF तैयार नहीं हो सका। कृपया पुनः प्रयास करें।'
        )
      });
    } finally {
      setExportBusy(null);
    }
  };

  const handleDownloadPng = async (
    model: ReturnType<typeof buildMembershipCardModel>,
    side: CardSide
  ) => {
    if (!model.isIssued || exportBusy) return;
    if (side === 'back' && !model.hasPersonalAccess) {
      promptUnlockForProtectedDownload();
      return;
    }
    setExportBusy(side);
    setActionFeedback(null);
    try {
      const blob = await exportMembershipCardPngBlob(model, side);
      triggerBlobDownload(blob, `${model.membershipCode}-BVA-${side}.png`);
      setActionFeedback({
        type: 'success',
        text:
          side === 'front'
            ? tr(
                'Front card image with QR downloaded (1620 × 1020 PNG).',
                'QR कोडसह समोरील बाजू (PNG) डाउनलोड झाली.',
                'QR कोड सहित सामने की छवि (PNG) डाउनलोड हो गई।'
              )
            : tr(
                'Back card image downloaded (1620 × 1020 PNG).',
                'ओळखपत्राची मागील बाजू (PNG) डाउनलोड झाली.',
                'कार्ड का पिछला भाग (PNG) डाउनलोड हो गया।'
              )
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: tr(
          'Could not export the card image right now. Please try again.',
          'सध्या ओळखपत्र प्रतिमा डाउनलोड करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
          'अभी कार्ड छवि डाउनलोड नहीं हो सकी। कृपया पुनः प्रयास करें।'
        )
      });
    } finally {
      setExportBusy(null);
    }
  };

  const handleCopyNumber = async (code: string) => {
    setActionFeedback(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setActionFeedback({
        type: 'success',
        text: tr(
          'Membership number copied to clipboard.',
          'सदस्य क्रमांक क्लिपबोर्डवर कॉपी झाला.',
          'सदस्य क्रमांक क्लिपबोर्ड पर कॉपी हो गया।'
        )
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: tr(
          'Could not copy automatically. Please select and copy the membership number.',
          'आपोआप कॉपी होऊ शकले नाही. कृपया सदस्य क्रमांक निवडून कॉपी करा.',
          'स्वतः कॉपी नहीं हो सका। कृपया सदस्य क्रमांक चुनकर कॉपी करें।'
        )
      });
    }
  };

  const handleShareCard = async (record: SavedMembershipCardRecord) => {
    setActionFeedback(null);
    const shareData = {
      title: tr(
        'BVA Membership Card',
        'बविआ सदस्य ओळखपत्र',
        'बविआ सदस्य पहचान पत्र'
      ),
      text: tr(
        `Bahujan Vikas Aaghadi Membership Card (${record.membershipCode})`,
        `बहुजन विकास आघाडी सदस्य ओळखपत्र (${record.membershipCode})`,
        `बहुजन विकास आघाडी सदस्य पहचान पत्र (${record.membershipCode})`
      ),
      url: record.qrUrl
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        setActionFeedback({
          type: 'success',
          text: tr(
            'Card link shared.',
            'ओळखपत्र दुवा शेअर झाला.',
            'कार्ड लिंक साझा किया गया।'
          )
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(record.qrUrl);
      setActionFeedback({
        type: 'success',
        text: tr(
          'Card verification link copied so you can share it.',
          'ओळखपत्राचा दुवा कॉपी झाला आहे; तुम्ही तो शेअर करू शकता.',
          'कार्ड का लिंक कॉपी हो गया है; आप इसे साझा कर सकते हैं।'
        )
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: tr(
          'Sharing is unavailable on this browser. Copy the membership number instead.',
          'या ब्राउझरवर शेअर सुविधा उपलब्ध नाही. कृपया सदस्य क्रमांक कॉपी करा.',
          'इस ब्राउज़र पर साझा सुविधा उपलब्ध नहीं है। कृपया सदस्य क्रमांक कॉपी करें।'
        )
      });
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const next: MembershipTab =
        e.key === 'Home'
          ? 'register'
          : e.key === 'End'
          ? 'lookup'
          : activeTab === 'register'
          ? 'lookup'
          : 'register';
      setActiveTab(next);
      if (next === 'register') tabRegisterRef.current?.focus();
      else tabLookupRef.current?.focus();
    }
  };

  const tabLabels = MEMBERSHIP_TAB_LABELS[currentLang];

  const renderDownloadAndShareControls = (
    record: SavedMembershipCardRecord,
    model: ReturnType<typeof buildMembershipCardModel>,
    displayLang: CardLanguage,
    onChangeLang: (lang: CardLanguage) => void
  ) => {
    const isPersonal = isPersonalMembershipRecord(record);

    return (
      <div className="space-y-4 pt-3 border-t border-slate-200/90">
        {/* Issued number + Language switcher that retains exact same record/ID/QR */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {tr('Issued Membership Number', 'जारी केलेला सदस्य क्रमांक', 'जारी सदस्य क्रमांक')}
            </p>
            <p
              data-testid="issued-membership-code"
              className="text-sm sm:text-base font-mono font-bold text-[#0A1B42] tabular-nums select-all"
            >
              {record.membershipCode}
            </p>
          </div>

          <div
            className="flex items-center gap-1.5"
            role="group"
            aria-label={tr('Download card language', 'ओळखपत्र भाषा', 'कार्ड भाषा')}
          >
            {(['mr', 'en', 'hi'] as CardLanguage[]).map((langOpt) => (
              <button
                key={langOpt}
                type="button"
                data-testid={`card-lang-switch-${langOpt}`}
                onClick={() => onChangeLang(langOpt)}
                aria-pressed={displayLang === langOpt}
                className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  displayLang === langOpt
                    ? 'bg-[#073997] text-white'
                    : 'bg-slate-100 text-[#0A1B42] hover:bg-slate-200'
                }`}
              >
                {langOpt === 'mr' ? 'मराठी' : langOpt === 'hi' ? 'हिंदी' : 'English'}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Download + Front/Back Image + Share + Copy Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="download-card-pdf-btn"
            disabled={exportBusy !== null}
            onClick={() => void handleDownloadPdf(model)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-3 min-h-[48px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-xs sm:text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            {exportBusy === 'pdf' ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : isPersonal ? (
              <Download className="w-4 h-4 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 shrink-0" />
            )}
            <span>
              {isPersonal
                ? tr('Download My Card (PDF)', 'माझे ओळखपत्र डाउनलोड (PDF)', 'मेरा कार्ड डाउनलोड (PDF)')
                : tr('Unlock Full PDF', 'संपूर्ण PDF अनलॉक करा', 'पूर्ण PDF अनलॉक करें')}
            </span>
          </button>

          <button
            type="button"
            data-testid="copy-membership-number-btn"
            onClick={() => void handleCopyNumber(record.membershipCode)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-3 min-h-[48px] rounded-xl bg-[#FAF9F5] hover:bg-[#FFF033]/50 border border-slate-300 text-[#0A1B42] text-xs sm:text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Copy className="w-4 h-4 shrink-0" />
            <span>{tr('Copy Membership Number', 'सदस्य क्रमांक कॉपी करा', 'सदस्य क्रमांक कॉपी करें')}</span>
          </button>

          <button
            type="button"
            data-testid="download-front-png-btn"
            disabled={exportBusy !== null}
            onClick={() => void handleDownloadPng(model, 'front')}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0A1B42] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <ImageIcon className="w-4 h-4 text-[#073997] shrink-0" />
            <span>{tr('Front Image + QR (PNG)', 'समोरील प्रतिमा + QR (PNG)', 'सामने की छवि + QR (PNG)')}</span>
          </button>

          <button
            type="button"
            data-testid="download-back-png-btn"
            disabled={exportBusy !== null}
            onClick={() => void handleDownloadPng(model, 'back')}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0A1B42] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            {isPersonal ? (
              <ImageIcon className="w-4 h-4 text-[#073997] shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <span>{tr('Back Image (PNG)', 'मागील प्रतिमा (PNG)', 'पिछली छवि (PNG)')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="enlarge-qr-btn"
            onClick={() => setEnlargedQrRecord(record)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[46px] rounded-xl bg-[#FAF9F5] hover:bg-[#FFF033]/50 border border-slate-300 text-[#0A1B42] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-[#073997] shrink-0" />
            <span>{tr('Enlarge Front QR', 'मोठा QR पहा', 'बड़ा QR देखें')}</span>
          </button>

          <button
            type="button"
            data-testid="share-card-btn"
            onClick={() => void handleShareCard(record)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[46px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0A1B42] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 text-[#073997] shrink-0" />
            <span>{tr('Share Card', 'ओळखपत्र शेअर करा', 'कार्ड साझा करें')}</span>
          </button>
        </div>

        {actionFeedback && (
          <p
            role="status"
            aria-live="polite"
            className={`text-xs font-semibold flex items-center gap-1.5 ${
              actionFeedback.type === 'success' ? 'text-emerald-800' : 'text-rose-700'
            }`}
          >
            {actionFeedback.type === 'success' ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{actionFeedback.text}</span>
          </p>
        )}
      </div>
    );
  };

  const renderSideSwitcher = (
    side: CardSide,
    onSelect: (side: CardSide) => void,
    testPrefix: string,
    isProtectedBack = false
  ) => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div
        className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200"
        role="group"
        aria-label={tr('Select card side', 'ओळखपत्राची बाजू निवडा', 'कार्ड का भाग चुनें')}
      >
        <button
          type="button"
          data-testid={`${testPrefix}-side-front`}
          aria-pressed={side === 'front'}
          onClick={() => onSelect('front')}
          className={`px-3.5 py-2 min-h-[42px] rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
            side === 'front'
              ? 'bg-[#073997] text-white shadow-xs'
              : 'text-[#0A1B42] hover:bg-white/70'
          }`}
        >
          {testPrefix === 'lookup'
            ? tr('View Card Front', 'समोरील बाजू पहा', 'सामने का भाग देखें')
            : tr('Front', 'समोरील बाजू', 'सामने का भाग')}
        </button>
        <button
          type="button"
          data-testid={`${testPrefix}-side-back`}
          aria-pressed={side === 'back'}
          onClick={() => {
            onSelect('back');
            if (isProtectedBack) {
              setShowUnlockPanel(true);
            }
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
            side === 'back'
              ? 'bg-[#073997] text-white shadow-xs'
              : 'text-[#0A1B42] hover:bg-white/70'
          }`}
        >
          {isProtectedBack && <Lock className="w-3.5 h-3.5 shrink-0" />}
          <span>
            {testPrefix === 'lookup'
              ? tr('View Card Back', 'मागील बाजू पहा', 'पिछला भाग देखें')
              : tr('Back', 'मागील बाजू', 'पिछला भाग')}
          </span>
        </button>
      </div>

      <span
        data-testid={`${testPrefix}-state-label`}
        className="text-xs font-semibold text-slate-600"
      >
        {testPrefix === 'lookup'
          ? isProtectedBack
            ? tr('Public Card View · 27:17', 'सार्वजनिक दृश्य · 27:17', 'सार्वजनिक दृश्य · 27:17')
            : tr('Full Personal Card · 27:17', 'संपूर्ण वैयक्तिक कार्ड · 27:17', 'पूर्ण व्यक्तिगत कार्ड · 27:17')
          : recordState === 'saved'
          ? tr('Saved Card · Issued', 'जतन ओळखपत्र · जारी', 'सहेजा गया कार्ड · जारी')
          : recordState === 'saving'
          ? tr('Saving record…', 'नोंद जतन होत आहे…', 'अभिलेख सहेजा जा रहा है…')
          : tr('Live Draft Preview', 'थेट मसुदा पूर्वावलोकन', 'लाइव ड्राफ्ट पूर्वावलोकन')}
      </span>
    </div>
  );

  return (
    <section
      id="bva-membership"
      data-testid="bva-membership-section"
      aria-labelledby="bva-membership-heading"
      className="bva-section scroll-mt-24 bg-[#FAF9F5]/82"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16, rotateX: 2 }}
        whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0, rotateX: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-7"
      >
        {/* Centered Header */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <h2
            id="bva-membership-heading"
            className="bva-section-title font-marathi text-[#0A1B42]"
          >
            {tr(
              'Bahujan Vikas Aaghadi Membership',
              'बहुजन विकास आघाडी सदस्यत्व',
              'बहुजन विकास आघाडी सदस्यता'
            )}
          </h2>

          <p className="text-base sm:text-lg font-extrabold text-[#073997] font-marathi tracking-normal">
            {PARTY_TAGLINE_MR}
          </p>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {tr(
              'Enrol voluntarily as a BVA member with a live card preview, or view and download your existing card using your membership number.',
              'थेट ओळखपत्र पूर्वावलोकनासह स्वेच्छेने बविआ सदस्य नोंदणी करा किंवा तुमचा सदस्य क्रमांक वापरून विद्यमान ओळखपत्र पहा व डाउनलोड करा.',
              'लाइव कार्ड पूर्वावलोकन के साथ स्वैच्छिक बविआ सदस्यता के लिए पंजीकरण करें, या अपने सदस्य क्रमांक से अपना मौजूदा कार्ड देखें व डाउनलोड करें।'
            )}
          </p>

          {/* Exact Keyboard-Accessible Tabs */}
          <div className="pt-2 flex justify-center">
            <div
              role="tablist"
              aria-label={tr('Membership Options', 'सदस्यत्व पर्याय', 'सदस्यता विकल्प')}
              className="inline-flex w-full sm:w-auto items-center p-1.5 rounded-xl bg-white border border-slate-200 shadow-xs"
            >
              <button
                ref={tabRegisterRef}
                id="tab-bva-register"
                type="button"
                role="tab"
                data-testid="membership-tab-register"
                aria-selected={activeTab === 'register'}
                aria-controls="panel-bva-register"
                tabIndex={activeTab === 'register' ? 0 : -1}
                onClick={() => setActiveTab('register')}
                onKeyDown={handleTabKeyDown}
                className={`flex-1 sm:flex-none px-4 sm:px-6 py-2.5 min-h-[48px] rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap font-marathi ${
                  activeTab === 'register'
                    ? 'bg-[#073997] text-white shadow-xs'
                    : 'text-[#0A1B42] hover:bg-slate-100'
                }`}
              >
                {tabLabels.register}
              </button>

              <button
                ref={tabLookupRef}
                id="tab-bva-lookup"
                type="button"
                role="tab"
                data-testid="membership-tab-lookup"
                aria-selected={activeTab === 'lookup'}
                aria-controls="panel-bva-lookup"
                tabIndex={activeTab === 'lookup' ? 0 : -1}
                onClick={() => setActiveTab('lookup')}
                onKeyDown={handleTabKeyDown}
                className={`flex-1 sm:flex-none px-4 sm:px-6 py-2.5 min-h-[48px] rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap font-marathi ${
                  activeTab === 'lookup'
                    ? 'bg-[#073997] text-white shadow-xs'
                    : 'text-[#0A1B42] hover:bg-slate-100'
                }`}
              >
                {tabLabels.lookup}
              </button>
            </div>
          </div>
        </header>

        {backendHealth && !backendHealth.available && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                {tr(
                  'Service Temporarily Unavailable',
                  'सेवा तात्पुरती अनुपलब्ध आहे',
                  'सेवा अस्थायी रूप से अनुपलब्ध है'
                )}
              </p>
              <p className="text-xs text-amber-900 mt-0.5">
                {tr(
                  'You can still preview your local draft card layout below. Live issuance will resume shortly.',
                  'तुम्ही खाली मसुदा पूर्वावलोकन पाहू शकता. थेट ओळखपत्र जारी सुविधा लवकरच पुन्हा सुरू होईल.',
                  'आप नीचे स्थानीय ड्राफ्ट पूर्वावलोकन देख सकते हैं। लाइव कार्ड जारी सेवा शीघ्र ही पुनः उपलब्ध होगी।'
                )}
              </p>
            </div>
          </div>
        )}

        {/* TAB 1: REGISTRATION + LIVE ANIMATED PREVIEW (55% Form / 45% Preview on Desktop) */}
        {activeTab === 'register' && (
          <div
            id="panel-bva-register"
            role="tabpanel"
            aria-labelledby="tab-bva-register"
            className="space-y-5"
          >
            {/* Mobile Compact Collapsible Preview (never overlays inputs/consent/submit when keyboard opens) */}
            <div className="lg:hidden rounded-xl border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                data-testid="mobile-preview-toggle"
                aria-expanded={mobilePreviewOpen}
                onClick={() => setMobilePreviewOpen((v) => !v)}
                className="w-full px-4 py-3 min-h-[48px] flex items-center justify-between gap-3 text-left text-sm font-bold text-[#0A1B42] bg-[#FAF9F5] cursor-pointer"
              >
                <span>
                  {tr(
                    'Live Membership Card Preview',
                    'थेट सदस्य ओळखपत्र पूर्वावलोकन',
                    'लाइव सदस्य पहचान पत्र पूर्वावलोकन'
                  )}
                </span>
                {mobilePreviewOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#073997]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#073997]" />
                )}
              </button>
              {mobilePreviewOpen && (
                <div className="p-4 space-y-3 border-t border-slate-200">
                  {renderSideSwitcher(regSide, handleManualSideSelect, 'mobile-reg')}
                  <MembershipCardPreview
                    model={registrationCardModel}
                    activeSide={regSide}
                    focusedField={focusedField}
                    isFormFocused={isFormFocused}
                    prefersReducedMotion={prefersReducedMotion}
                    issuanceSweepKey={issuanceSweepKey}
                    compact={true}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] gap-7 lg:gap-8 items-start">
              {/* LEFT COLUMN (~55%): Registration Form */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-[0_10px_32px_rgba(10,27,66,0.05)]">
                {recordState === 'saved' && savedRecord ? (
                  <div
                    ref={resultPanelRef}
                    data-testid="membership-saved-summary"
                    className="space-y-5"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-emerald-800">
                        {tr(
                          'Voluntary Membership Record Saved',
                          'स्वेच्छा सदस्यत्व नोंद जतन झाली',
                          'स्वैच्छिक सदस्यता अभिलेख सहेजा गया'
                        )}
                      </p>
                      <h3 className="text-xl font-extrabold text-[#0A1B42] font-marathi">
                        {tr(
                          'Your BVA Membership Card is Ready',
                          'तुमचे बविआ सदस्य ओळखपत्र तयार आहे',
                          'आपका बविआ सदस्य पहचान पत्र तैयार है'
                        )}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {tr(
                          'Keep your membership number safe. Scan the unique QR code on the front of your card anytime to open this saved digital membership card.',
                          'तुमचा सदस्य क्रमांक जपून ठेवा. ओळखपत्राच्या समोरील बाजूचा अद्वितीय QR कोड स्कॅन करून तुम्ही कधीही हे जतन डिजिटल ओळखपत्र उघडू शकता.',
                          'अपना सदस्य क्रमांक सुरक्षित रखें। कार्ड के सामने स्थित अद्वितीय QR कोड को स्कैन करके आप कभी भी यह सहेजा गया डिजिटल कार्ड खोल सकते हैं।'
                        )}
                      </p>
                    </div>

                    {/* Concise Read-Only Record Summary (balances desktop left column cleanly without private mobile) */}
                    <dl className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-[#FAF9F5] px-4 py-1 text-sm">
                      <div className="py-2.5 flex items-baseline justify-between gap-4">
                        <dt className="text-xs font-semibold text-slate-500">
                          {tr('Member Name', 'सदस्याचे नाव', 'सदस्य का नाम')}
                        </dt>
                        <dd className="font-bold text-[#0A1B42] text-right font-marathi">
                          {savedRecord.fullName}
                        </dd>
                      </div>
                      <div className="py-2.5 flex items-baseline justify-between gap-4">
                        <dt className="text-xs font-semibold text-slate-500">
                          {tr('Membership Number', 'सदस्य क्रमांक', 'सदस्य क्रमांक')}
                        </dt>
                        <dd className="font-mono text-xs sm:text-sm font-bold text-[#073997] tabular-nums text-right">
                          {savedRecord.membershipCode}
                        </dd>
                      </div>
                      <div className="py-2.5 flex items-baseline justify-between gap-4">
                        <dt className="text-xs font-semibold text-slate-500">
                          {tr('Locality', 'परिसर', 'क्षेत्र')}
                        </dt>
                        <dd className="font-semibold text-[#0A1B42] text-right font-marathi">
                          {savedRecord.locality}
                        </dd>
                      </div>
                      <div className="py-2.5 flex items-baseline justify-between gap-4">
                        <dt className="text-xs font-semibold text-slate-500">
                          {tr('Issue Date', 'जारी तारीख', 'जारी तिथि')}
                        </dt>
                        <dd className="font-semibold text-[#0A1B42] text-right tabular-nums">
                          {registrationCardModel.issueDateFormatted}
                        </dd>
                      </div>
                    </dl>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      {tr(
                        'Your mobile number stays private and is never shown on the card, QR code, or downloaded files. Switching card language on the right updates labels while keeping your exact membership number and QR.',
                        'तुमचा मोबाईल क्रमांक खाजगी राहतो आणि तो ओळखपत्र, QR कोड किंवा डाउनलोड फाइलमध्ये कधीही दिसत नाही. उजवीकडे भाषा बदलल्यास तुमचा सदस्य क्रमांक व QR कायम राहतात.',
                        'आपका मोबाइल नंबर निजी रहता है और कार्ड, QR कोड या डाउनलोड फ़ाइल में कभी नहीं दिखता। दाईं ओर भाषा बदलने पर आपका सदस्य क्रमांक और QR वही रहते हैं।'
                      )}
                    </p>

                    {/* Show Card Directly on Mobile right inside saved result too */}
                    <div className="lg:hidden space-y-3">
                      {renderSideSwitcher(regSide, handleManualSideSelect, 'saved-mobile')}
                      <MembershipCardPreview
                        model={registrationCardModel}
                        activeSide={regSide}
                        prefersReducedMotion={prefersReducedMotion}
                        issuanceSweepKey={issuanceSweepKey}
                      />
                    </div>

                    <div className="lg:hidden">
                      {renderDownloadAndShareControls(
                        savedRecord,
                        registrationCardModel,
                        savedDisplayLang,
                        setSavedDisplayLang
                      )}
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        data-testid="register-another-btn"
                        onClick={handleStartNewRegistration}
                        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[46px] rounded-xl border border-slate-300 bg-[#FAF9F5] hover:bg-slate-100 text-[#0A1B42] text-sm font-bold cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>
                          {tr(
                            'Register Another Member',
                            'नवीन सदस्य नोंदणी करा',
                            'नया सदस्य पंजीकृत करें'
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="open-qr-scanner-shortcut-btn"
                        onClick={() => {
                          setActiveTab('lookup');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[46px] rounded-xl border border-[#073997]/30 bg-white hover:bg-[#073997]/5 text-[#073997] text-sm font-bold cursor-pointer transition-colors"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>
                          {tr(
                            'Scan a Card QR',
                            'ओळखपत्र QR स्कॅन करा',
                            'कार्ड QR स्कैन करें'
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitRegistration}
                    noValidate
                    data-testid="membership-registration-form"
                    className="space-y-5"
                  >
                    {/* 1. Member Photo Upload + Fitted Thumbnail */}
                    <div className="space-y-2.5">
                      <label
                        htmlFor="bva-member-photo"
                        className="block text-sm font-bold text-[#0A1B42]"
                      >
                        {tr(
                          '1. Member Photograph',
                          '१. सदस्याचे छायाचित्र',
                          '1. सदस्य का छायाचित्र'
                        )}
                      </label>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className="w-20 h-[90px] rounded-xl border border-slate-300 bg-[#FAF9F5] overflow-hidden shrink-0 flex items-center justify-center">
                          {draft.photoDataUrl ? (
                            <img
                              src={draft.photoDataUrl}
                              alt={tr(
                                'Fitted member photograph thumbnail',
                                'सदस्याच्या छायाचित्राचा नमुना',
                                'सदस्य फोटो थंबनेल'
                              )}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <Upload className="w-5 h-5 text-slate-400" aria-hidden="true" />
                          )}
                        </div>

                        <div className="flex-1 min-w-[200px] space-y-2">
                          <input
                            ref={fileInputRef}
                            id="bva-member-photo"
                            data-testid="membership-photo-input"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handlePhotoFileChange}
                            onFocus={() => handleFieldFocus('photo')}
                            onBlur={handleFieldBlur}
                            aria-describedby="bva-photo-help bva-photo-error"
                            className="sr-only"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[46px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                            >
                              <Upload className="w-4 h-4 shrink-0" />
                              <span>
                                {draft.photoDataUrl
                                  ? tr('Change Photo', 'छायाचित्र बदला', 'फोटो बदलें')
                                  : tr('Upload Photo', 'छायाचित्र अपलोड करा', 'फोटो अपलोड करें')}
                              </span>
                            </button>

                            {sourcePhotoUrl && (
                              <button
                                type="button"
                                onClick={() => setShowPhotoAdjust((v) => !v)}
                                aria-expanded={showPhotoAdjust}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[46px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0A1B42] text-xs font-bold cursor-pointer"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>{tr('Fit Face', 'चेहरा समायोजित करा', 'चेहरा समायोजित करें')}</span>
                              </button>
                            )}
                          </div>
                          <p id="bva-photo-help" className="text-xs text-slate-500">
                            {tr(
                              'Clear front-facing portrait (JPEG, PNG, or WebP, max 8 MB). Metadata is stripped on save.',
                              'स्पष्ट समोरून घेतलेले छायाचित्र (JPEG, PNG किंवा WebP, कमाल ८ MB). जतन करताना मेटाडेटा काढला जातो.',
                              'स्पष्ट सामने से लिया गया फोटो (JPEG, PNG या WebP, अधिकतम 8 MB)। सहेजते समय मेटाडेटा हटा दिया जाता है।'
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Face-Preserving Framing Controls */}
                      {sourcePhotoUrl && showPhotoAdjust && (
                        <div className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-3.5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#0A1B42]">
                              {tr(
                                'Adjust Framing (keeps full face visible)',
                                'चौकट समायोजन (संपूर्ण चेहरा स्पष्ट ठेवा)',
                                'फ़्रेमिंग समायोजन (पूरा चेहरा स्पष्ट रखें)'
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPhotoCrop(DEFAULT_PHOTO_CROP)}
                              className="text-xs font-bold text-[#073997] hover:underline cursor-pointer"
                            >
                              {tr('Reset', 'मूळ स्थिती', 'रीसेट')}
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <label className="block text-xs font-semibold text-slate-700 space-y-1">
                              <span>{tr('Zoom', 'झूम', 'ज़ूम')} ({photoCrop.zoom.toFixed(1)}x)</span>
                              <input
                                type="range"
                                min={1}
                                max={2.2}
                                step={0.05}
                                value={photoCrop.zoom}
                                onChange={(e) =>
                                  setPhotoCrop((c) => ({ ...c, zoom: Number(e.target.value) }))
                                }
                                className="w-full accent-[#073997]"
                              />
                            </label>
                            <label className="block text-xs font-semibold text-slate-700 space-y-1">
                              <span>{tr('Horizontal', 'आडवे', 'क्षैतिज')}</span>
                              <input
                                type="range"
                                min={-50}
                                max={50}
                                step={2}
                                value={photoCrop.offsetX}
                                onChange={(e) =>
                                  setPhotoCrop((c) => ({ ...c, offsetX: Number(e.target.value) }))
                                }
                                className="w-full accent-[#073997]"
                              />
                            </label>
                            <label className="block text-xs font-semibold text-slate-700 space-y-1">
                              <span>{tr('Vertical', 'उभे', 'लंबवत')}</span>
                              <input
                                type="range"
                                min={-50}
                                max={50}
                                step={2}
                                value={photoCrop.offsetY}
                                onChange={(e) =>
                                  setPhotoCrop((c) => ({ ...c, offsetY: Number(e.target.value) }))
                                }
                                className="w-full accent-[#073997]"
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      {(photoUploadMsg || fieldErrors.photoDataUrl) && (
                        <p id="bva-photo-error" role="alert" className="text-xs font-semibold text-rose-700">
                          {photoUploadMsg || fieldErrors.photoDataUrl}
                        </p>
                      )}
                    </div>

                    {/* 2. Full Name */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="bva-full-name"
                          className="text-sm font-bold text-[#0A1B42]"
                        >
                          {tr('2. Full Name', '२. पूर्ण नाव', '2. पूरा नाम')}
                        </label>
                        <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {draft.fullName.length}/{FIELD_LIMITS.fullNameMax}
                        </span>
                      </div>
                      <input
                        id="bva-full-name"
                        data-testid="membership-fullname-input"
                        type="text"
                        autoComplete="name"
                        maxLength={FIELD_LIMITS.fullNameMax}
                        value={draft.fullName}
                        onChange={(e) => updateDraftField('fullName', e.target.value)}
                        onFocus={() => handleFieldFocus('fullName')}
                        onBlur={handleFieldBlur}
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        aria-describedby={fieldErrors.fullName ? 'bva-fullname-error' : undefined}
                        placeholder={tr(
                          'Enter your full name as you want it printed',
                          'ओळखपत्रावर छापण्यासाठी तुमचे पूर्ण नाव लिहा',
                          'कार्ड पर छपवाने के लिए अपना पूरा नाम लिखें'
                        )}
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                      />
                      {fieldErrors.fullName && (
                        <p id="bva-fullname-error" role="alert" className="text-xs font-semibold text-rose-700">
                          {fieldErrors.fullName}
                        </p>
                      )}
                    </div>

                    {/* 3. Mobile Number & Date of Birth */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="bva-mobile"
                          className="block text-sm font-bold text-[#0A1B42]"
                        >
                          {tr('3. Mobile Number', '३. मोबाईल क्रमांक', '3. मोबाइल नंबर')}
                        </label>
                        <input
                          id="bva-mobile"
                          data-testid="membership-mobile-input"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          maxLength={15}
                          value={draft.mobileNumber}
                          onChange={(e) => updateDraftField('mobileNumber', e.target.value)}
                          onFocus={() => setIsFormFocused(true)}
                          onBlur={handleFieldBlur}
                          aria-invalid={Boolean(fieldErrors.mobileNumber)}
                          aria-describedby="bva-mobile-help bva-mobile-error"
                          placeholder="98XXXXXXXX"
                          className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                        />
                        <p id="bva-mobile-help" className="text-[11px] text-slate-500 leading-snug">
                          {tr(
                            'Internal contact only. Never shown on the card or public lookup.',
                            'फक्त अंतर्गत संपर्कासाठी. ओळखपत्रावर किंवा सार्वजनिक शोधात दिसणार नाही.',
                            'केवल आंतरिक संपर्क के लिए। कार्ड या सार्वजनिक खोज में नहीं दिखेगा।'
                          )}
                        </p>
                        {fieldErrors.mobileNumber && (
                          <p id="bva-mobile-error" role="alert" className="text-xs font-semibold text-rose-700">
                            {fieldErrors.mobileNumber}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="bva-dob"
                          className="block text-sm font-bold text-[#0A1B42]"
                        >
                          {tr('Date of Birth', 'जन्मतारीख', 'जन्म तिथि')}
                        </label>
                        <input
                          id="bva-dob"
                          data-testid="membership-dob-input"
                          type="date"
                          autoComplete="bday"
                          max={new Date().toISOString().slice(0, 10)}
                          min="1905-01-01"
                          value={draft.dateOfBirth}
                          onChange={(e) => updateDraftField('dateOfBirth', e.target.value)}
                          onFocus={() => handleFieldFocus('dateOfBirth')}
                          onBlur={handleFieldBlur}
                          aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                          aria-describedby={fieldErrors.dateOfBirth ? 'bva-dob-error' : undefined}
                          className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                        />
                        {fieldErrors.dateOfBirth && (
                          <p id="bva-dob-error" role="alert" className="text-xs font-semibold text-rose-700">
                            {fieldErrors.dateOfBirth}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 4. Locality */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="bva-locality"
                          className="text-sm font-bold text-[#0A1B42]"
                        >
                          {tr('4. Locality', '४. परिसर', '4. क्षेत्र / परिसर')}
                        </label>
                        <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {draft.locality.length}/{FIELD_LIMITS.localityMax}
                        </span>
                      </div>
                      <input
                        id="bva-locality"
                        data-testid="membership-locality-input"
                        type="text"
                        maxLength={FIELD_LIMITS.localityMax}
                        value={draft.locality}
                        onChange={(e) => updateDraftField('locality', e.target.value)}
                        onFocus={() => handleFieldFocus('locality')}
                        onBlur={handleFieldBlur}
                        aria-invalid={Boolean(fieldErrors.locality)}
                        aria-describedby={fieldErrors.locality ? 'bva-locality-error' : undefined}
                        placeholder={tr(
                          'e.g. Virar West, Evershine City, Achole, Manickpur',
                          'उदा. विरार पश्चिम, एव्हरशाईन सिटी, आचोळे, माणिकपूर',
                          'उदा. विरार पश्चिम, एवरशाइन सिटी, आचोले, माणिकपुर'
                        )}
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                      />
                      {fieldErrors.locality && (
                        <p id="bva-locality-error" role="alert" className="text-xs font-semibold text-rose-700">
                          {fieldErrors.locality}
                        </p>
                      )}
                    </div>

                    {/* 5. Address */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="bva-address"
                          className="text-sm font-bold text-[#0A1B42]"
                        >
                          {tr('5. Address', '५. पत्ता', '5. पता')}
                        </label>
                        <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {draft.address.length}/{FIELD_LIMITS.addressMax}
                        </span>
                      </div>
                      <textarea
                        id="bva-address"
                        data-testid="membership-address-input"
                        rows={3}
                        maxLength={FIELD_LIMITS.addressMax}
                        value={draft.address}
                        onChange={(e) => updateDraftField('address', e.target.value)}
                        onFocus={() => handleFieldFocus('address')}
                        onBlur={handleFieldBlur}
                        aria-invalid={Boolean(fieldErrors.address)}
                        aria-describedby={fieldErrors.address ? 'bva-address-error' : undefined}
                        placeholder={tr(
                          'Flat / House no., Building, Road, City, PIN code',
                          'सदनिका / घर क्र., इमारत, रस्ता, शहर, पिनकोड',
                          'फ़्लैट / मकान क्र., इमारत, रोड, शहर, पिनकोड'
                        )}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997] resize-y"
                      />
                      {fieldErrors.address && (
                        <p id="bva-address-error" role="alert" className="text-xs font-semibold text-rose-700">
                          {fieldErrors.address}
                        </p>
                      )}
                    </div>

                    {/* 6. Card Language Selection */}
                    <fieldset className="space-y-2">
                      <legend className="text-sm font-bold text-[#0A1B42]">
                        {tr('6. Card Language', '६. ओळखपत्राची भाषा', '6. कार्ड की भाषा')}
                      </legend>
                      <div className="grid grid-cols-3 gap-2">
                        {(['mr', 'en', 'hi'] as CardLanguage[]).map((langOpt) => {
                          const selected = draft.cardLanguage === langOpt;
                          return (
                            <button
                              key={langOpt}
                              type="button"
                              data-testid={`draft-card-lang-${langOpt}`}
                              aria-pressed={selected}
                              onClick={() => {
                                manualCardLangRef.current = true;
                                updateDraftField('cardLanguage', langOpt);
                              }}
                              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#073997] border-[#073997] text-white'
                                  : 'bg-[#FAF9F5] border-slate-300 text-[#0A1B42] hover:bg-slate-100'
                              }`}
                            >
                              {langOpt === 'mr' ? 'मराठी' : langOpt === 'hi' ? 'हिंदी' : 'English'}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    {/* 7. Clear Membership & Privacy-Protected Card Consent */}
                    <div className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-4 space-y-3">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {tr(
                          'Public card & privacy notice: Scanning the QR code on the front of your card or looking up your membership number displays only your front-of-card membership details (photograph, name, membership number, locality, and issue date). Your date of birth and residential address on the reverse remain protected and require member verification to view. Your mobile number is never displayed on the card or returned publicly. This is voluntary party membership enrolment and is not an Aadhaar, voter, or government identity verification document.',
                          'सार्वजनिक ओळखपत्र व गोपनीयता सूचना: ओळखपत्राच्या समोरील बाजूचा QR कोड स्कॅन केल्यास किंवा सदस्य क्रमांक तपासल्यास फक्त समोरील तपशील (छायाचित्र, नाव, सदस्य क्रमांक, परिसर व जारी तारीख) दिसतात. मागील बाजूवरील जन्मतारीख व पत्ता सुरक्षित राहतात आणि सदस्य पडताळणीनंतरच दिसतात. तुमचा मोबाईल क्रमांक कधीही ओळखपत्रावर किंवा सार्वजनिकरित्या दाखवला जात नाही. ही स्वेच्छा पक्ष सदस्य नोंदणी आहे; हा आधार, मतदार किंवा शासकीय ओळख पडताळणीचा पुरावा नाही.',
                          'सार्वजनिक कार्ड व गोपनीयता सूचना: कार्ड के सामने का QR कोड स्कैन करने या सदस्य क्रमांक जांचने पर केवल सामने के विवरण (फोटो, नाम, सदस्य क्रमांक, क्षेत्र और जारी तिथि) दिखते हैं। पीछे की जन्म तिथि और पता सुरक्षित रहते हैं और सदस्य सत्यापन के बाद ही दिखते हैं। आपका मोबाइल नंबर कभी भी कार्ड पर या सार्वजनिक रूप से नहीं दिखाया जाता। यह स्वैच्छिक पार्टी सदस्यता नामांकन है, कोई आधार, मतदाता या सरकारी पहचान सत्यापन नहीं।'
                        )}
                      </p>

                      {/* Optional Google account linking (never required for voluntary registration) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-3 py-2">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <ShieldCheck className="w-4 h-4 text-[#073997] shrink-0" />
                          <span>
                            {googleSession
                              ? tr(
                                  `Linked for quick card unlock: ${googleSession.email}`,
                                  `जलद कार्ड अनलॉकसाठी जोडले: ${googleSession.email}`,
                                  `त्वरित कार्ड अनलॉक हेतु जुड़ा: ${googleSession.email}`
                                )
                              : tr(
                                  'Optional: Link Google account to unlock your card back faster later.',
                                  'ऐच्छिक: मागील बाजू जलद उघडण्यासाठी Google खाते जोडा.',
                                  'वैकल्पिक: पिछला भाग जल्दी अनलॉक करने हेतु Google खाता जोड़ें।'
                                )}
                          </span>
                        </div>
                        {googleSession ? (
                          <button
                            type="button"
                            onClick={() => setGoogleSession(null)}
                            className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            {tr('Unlink', 'काढा', 'हटाएं')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={googleBusy}
                            onClick={() => void handleLinkGoogleAccount()}
                            className="text-xs font-bold text-[#073997] hover:text-[#0A1B42] underline underline-offset-2 cursor-pointer disabled:opacity-50"
                          >
                            {googleBusy
                              ? tr('Connecting…', 'जोडत आहे…', 'जुड़ रहा है…')
                              : tr('Link Google (Optional)', 'Google जोडा (ऐच्छिक)', 'Google जोड़ें (वैकल्पिक)')}
                          </button>
                        )}
                      </div>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          id="bva-consent-voluntary"
                          data-testid="consent-voluntary-checkbox"
                          type="checkbox"
                          checked={draft.consentVoluntary}
                          onChange={(e) =>
                            updateDraftField('consentVoluntary', e.target.checked)
                          }
                          aria-invalid={Boolean(fieldErrors.consentVoluntary)}
                          className="mt-0.5 w-5 h-5 rounded border-slate-400 text-[#073997] focus:ring-[#073997] shrink-0 cursor-pointer"
                        />
                        <span className="text-xs sm:text-sm text-[#0A1B42] leading-snug">
                          {tr(
                            'I voluntarily enrol as a member of Bahujan Vikas Aaghadi and confirm the details entered above are self-declared and accurate.',
                            'मी स्वेच्छेने बहुजन विकास आघाडीचा सदस्य म्हणून नोंदणी करत आहे आणि वरील तपशील अचूक असल्याचे घोषित करतो/करते.',
                            'मैं स्वेच्छा से बहुजन विकास आघाडी के सदस्य के रूप में नामांकन कर रहा/रही हूँ और पुष्टि करता/करती हूँ कि ऊपर दिए गए विवरण सही हैं।'
                          )}
                        </span>
                      </label>
                      {fieldErrors.consentVoluntary && (
                        <p role="alert" className="text-xs font-semibold text-rose-700 pl-8">
                          {fieldErrors.consentVoluntary}
                        </p>
                      )}

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          id="bva-consent-public"
                          data-testid="consent-public-checkbox"
                          type="checkbox"
                          checked={draft.consentPublicCard}
                          onChange={(e) =>
                            updateDraftField('consentPublicCard', e.target.checked)
                          }
                          aria-invalid={Boolean(fieldErrors.consentPublicCard)}
                          className="mt-0.5 w-5 h-5 rounded border-slate-400 text-[#073997] focus:ring-[#073997] shrink-0 cursor-pointer"
                        />
                        <span className="text-xs sm:text-sm text-[#0A1B42] leading-snug">
                          {tr(
                            'I consent to publish my front-of-card fields (photograph, name, membership number, locality, and issue date) for read-only viewing via my unique QR code and membership number.',
                            'माझ्या अद्वितीय QR कोड व सदस्य क्रमांकाद्वारे ओळखपत्रावरील समोरील तपशील (छायाचित्र, नाव, सदस्य क्रमांक, परिसर व जारी तारीख) फक्त पाहण्यासाठी उपलब्ध करण्यास माझी संमती आहे.',
                            'मैं अपने अद्वितीय QR कोड और सदस्य क्रमांक के माध्यम से कार्ड के सामने के विवरण (फोटो, नाम, सदस्य क्रमांक, क्षेत्र और जारी तिथि) को केवल देखने हेतु उपलब्ध कराने की सहमति देता/देती हूँ।'
                          )}
                        </span>
                      </label>
                      {fieldErrors.consentPublicCard && (
                        <p role="alert" className="text-xs font-semibold text-rose-700 pl-8">
                          {fieldErrors.consentPublicCard}
                        </p>
                      )}
                    </div>

                    {/* Polite Error Announcement */}
                    {submitErrorMsg && (
                      <div
                        role="alert"
                        aria-live="polite"
                        data-testid="membership-submit-error"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-800 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{submitErrorMsg}</span>
                      </div>
                    )}

                    {/* 8. Primary Submit Button */}
                    <button
                      type="submit"
                      data-testid="generate-membership-card-btn"
                      disabled={
                        recordState === 'saving' ||
                        Boolean(backendHealth && !backendHealth.available)
                      }
                      className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[52px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-sm sm:text-base font-extrabold font-marathi transition-colors cursor-pointer shadow-sm"
                    >
                      {recordState === 'saving' && (
                        <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      )}
                      <span>
                        {recordState === 'saving'
                          ? tr(
                              'Saving Membership Record…',
                              'सदस्यत्व नोंद जतन होत आहे…',
                              'सदस्यता अभिलेख सहेजा जा रहा है…'
                            )
                          : tr(
                              'Generate Membership Card',
                              'सदस्य ओळखपत्र तयार करा',
                              'सदस्य पहचान पत्र बनाएं'
                            )}
                      </span>
                    </button>
                  </form>
                )}
              </div>

              {/* RIGHT COLUMN (~45%): Sticky Live Card Preview Stage (Desktop) */}
              <div className="hidden lg:block lg:sticky lg:top-24 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_32px_rgba(10,27,66,0.05)] space-y-4">
                  {renderSideSwitcher(regSide, handleManualSideSelect, 'desktop-reg')}

                  <MembershipCardPreview
                    model={registrationCardModel}
                    activeSide={regSide}
                    focusedField={focusedField}
                    isFormFocused={isFormFocused}
                    prefersReducedMotion={prefersReducedMotion}
                    issuanceSweepKey={issuanceSweepKey}
                  />

                  {recordState === 'saved' && savedRecord ? (
                    renderDownloadAndShareControls(
                      savedRecord,
                      registrationCardModel,
                      savedDisplayLang,
                      setSavedDisplayLang
                    )
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {tr(
                        'Draft preview stays local on your device until you submit. Your unique membership number, issue date, and front-of-card QR are created only after saving.',
                        'तुम्ही सबमिट करेपर्यंत मसुदा तुमच्या डिव्हाइसवरच राहतो. जतन केल्यानंतरच तुमचा सदस्य क्रमांक, जारी तारीख आणि समोरील बाजूचा अद्वितीय QR तयार होतो.',
                        'सबमिट करने तक ड्राफ्ट आपके डिवाइस पर ही रहता है। सहेजने के बाद ही आपका सदस्य क्रमांक, जारी तिथि और सामने का अद्वितीय QR बनता है।'
                      )}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MY BVA MEMBERSHIP CARD (SCAN QR & RETRIEVE SAVED DIGITAL CARD) */}
        {activeTab === 'lookup' && (
          <div
            id="panel-bva-lookup"
            role="tabpanel"
            aria-labelledby="tab-bva-lookup"
            className="max-w-3xl mx-auto space-y-6"
          >
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-[0_10px_32px_rgba(10,27,66,0.05)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#0A1B42] font-marathi">
                    {tabLabels.lookup}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {tr(
                      'Scan the unique QR code on the front of a BVA card, upload a card photo/screenshot, or enter a membership number.',
                      'बविआ ओळखपत्राच्या समोरील अद्वितीय QR कोड स्कॅन करा, ओळखपत्राचा फोटो/स्क्रीनशॉट अपलोड करा किंवा सदस्य क्रमांक प्रविष्ट करा.',
                      'बविआ कार्ड के सामने स्थित अद्वितीय QR कोड स्कैन करें, कार्ड का फोटो/स्क्रीनशॉट अपलोड करें, या सदस्य क्रमांक दर्ज करें।'
                    )}
                  </p>
                </div>

                {!scannerExpanded && (
                  <button
                    type="button"
                    data-testid="reopen-qr-scanner-btn"
                    onClick={() => setScannerExpanded(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#073997]/10 hover:bg-[#073997]/15 text-[#073997] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <ScanLine className="w-4 h-4" />
                    <span>{tr('Scan Membership QR', 'सदस्यत्व QR स्कॅन करा', 'सदस्यता QR स्कैन करें')}</span>
                  </button>
                )}
              </div>

              {/* Integrated Front-Card QR Scanner (auto-closes smoothly once a saved card is located) */}
              {scannerExpanded && (
                <BvaQrScannerPanel
                  currentLang={currentLang}
                  prefersReducedMotion={prefersReducedMotion}
                  onFocusManualEntry={() => {
                    lookupInputRef.current?.focus();
                    lookupInputRef.current?.scrollIntoView({
                      behavior: prefersReducedMotion ? 'auto' : 'smooth',
                      block: 'center'
                    });
                  }}
                  onCodeDetected={(code) => {
                    setLookupInput(code);
                    void executeLookup(code, { fromScanner: true }).then(() => {
                      window.setTimeout(() => {
                        lookupResultRef.current?.scrollIntoView({
                          behavior: prefersReducedMotion ? 'auto' : 'smooth',
                          block: 'nearest'
                        });
                      }, 150);
                    });
                  }}
                />
              )}

              {/* Direct Membership Number Entry */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void executeLookup(lookupInput);
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <div className="flex-1">
                  <label htmlFor="bva-lookup-code" className="sr-only">
                    {tr('Enter Membership Number', 'सदस्य क्रमांक प्रविष्ट करा', 'सदस्य क्रमांक दर्ज करें')}
                  </label>
                  <input
                    ref={lookupInputRef}
                    id="bva-lookup-code"
                    data-testid="membership-lookup-input"
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="BVA-XXXXX-XXXXX-XXXXX-XXXXX"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="w-full px-4 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white font-mono text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                  />
                </div>
                <button
                  type="submit"
                  data-testid="view-my-card-btn"
                  disabled={lookupStatus === 'finding'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {lookupStatus === 'finding' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>
                    {tr(
                      'View Saved Membership Card',
                      'जतन सदस्य ओळखपत्र पहा',
                      'सहेजा गया सदस्य कार्ड देखें'
                    )}
                  </span>
                </button>
              </form>

              {/* Concise Polite Status Area */}
              <div
                role="status"
                aria-live="polite"
                data-testid="membership-lookup-status"
                data-lookup-state={lookupStatus}
                className="min-h-[24px]"
              >
                {lookupStatus === 'finding' && (
                  <p className="text-sm font-semibold text-[#073997] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      {tr(
                        'Locating saved membership record…',
                        'जतन सदस्यत्व नोंद शोधत आहे…',
                        'सहेजा गया सदस्य अभिलेख खोजा जा रहा है…'
                      )}
                    </span>
                  </p>
                )}
                {lookupStatus === 'found' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-2.5 text-emerald-900">
                      <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                      <div>
                        <p className="text-sm font-extrabold">
                          {tr(
                            'Membership Card Found',
                            'सदस्य ओळखपत्र सापडले',
                            'सदस्य पहचान पत्र मिल गया'
                          )}
                        </p>
                        <p className="text-xs text-emerald-800">
                          {tr(
                            'The membership record has been located successfully.',
                            'सदस्यत्व अभिलेख यशस्वीरित्या सापडला आहे.',
                            'सदस्यता अभिलेख सफलतापूर्वक मिल गया है।'
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-emerald-200 text-[11px] font-bold text-emerald-900">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>
                        {tr(
                          'Active Voluntary Membership Record',
                          'सक्रिय स्वेच्छा सदस्यत्व नोंद',
                          'सक्रिय स्वैच्छिक सदस्यता अभिलेख'
                        )}
                      </span>
                    </span>
                  </div>
                )}
                {lookupStatus === 'not-found' && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-extrabold">
                        {tr('Membership Not Found', 'सदस्यत्व नोंद सापडली नाही', 'सदस्यता अभिलेख नहीं मिला')}
                      </p>
                      <p className="text-xs text-rose-700">
                        {tr(
                          'No membership record matches this code.',
                          'या क्रमांकाशी जुळणारी कोणतीही सदस्यत्व नोंद सापडली नाही.',
                          'इस कोड से मेल खाने वाला कोई सदस्यता अभिलेख नहीं मिला।'
                        )}
                      </p>
                    </div>
                  </div>
                )}
                {lookupStatus === 'error' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-extrabold">
                        {tr(
                          'Service Temporarily Unavailable',
                          'सेवा तात्पुरती अनुपलब्ध आहे',
                          'सेवा अस्थायी रूप से अनुपलब्ध है'
                        )}
                      </p>
                      <p className="text-xs text-amber-800">
                        {tr(
                          'We could not retrieve the membership record right now. Please try again in a moment.',
                          'सध्या सदस्यत्व नोंद मिळवता आली नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
                          'अभी सदस्यता अभिलेख प्राप्त नहीं हो सका। कृपया थोड़ी देर बाद पुनः प्रयास करें।'
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Retrieved Digital Membership Card + Protected Personal Unlock + Actions */}
              {lookupStatus === 'found' && lookupRecord && lookupCardModel && (
                <motion.div
                  ref={lookupResultRef}
                  data-testid="membership-lookup-result"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  className="pt-4 border-t border-slate-200 space-y-5"
                >
                  {renderSideSwitcher(
                    lookupSide,
                    setLookupSide,
                    'lookup',
                    !lookupCardModel.hasPersonalAccess
                  )}

                  <div className="max-w-[560px] mx-auto">
                    <MembershipCardPreview
                      model={lookupCardModel}
                      activeSide={lookupSide}
                      prefersReducedMotion={prefersReducedMotion}
                      issuanceSweepKey={lookupSweepKey}
                    />
                  </div>

                  {/* Protected Member Access Unlock Panel (shown when public scan requests Back/PDF) */}
                  {!lookupCardModel.hasPersonalAccess && (
                    <div
                      ref={unlockPanelRef}
                      data-testid="personal-unlock-panel"
                      className="rounded-xl border border-[#073997]/20 bg-[#FAF9F5] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Lock className="w-4 h-4 text-[#073997] shrink-0" />
                          <p className="text-xs sm:text-sm font-extrabold text-[#0A1B42]">
                            {tr(
                              'Unlock Full Personal Card (Back Side & 2-Page PDF)',
                              'संपूर्ण वैयक्तिक कार्ड अनलॉक करा (मागील बाजू व २-पानी PDF)',
                              'पूर्ण व्यक्तिगत कार्ड अनलॉक करें (पिछला भाग व 2-पृष्ठ PDF)'
                            )}
                          </p>
                        </div>
                        {!showUnlockPanel && (
                          <button
                            type="button"
                            data-testid="open-personal-unlock-btn"
                            onClick={() => setShowUnlockPanel(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#073997] text-white text-xs font-bold cursor-pointer"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>{tr('Verify Member Access', 'सदस्य पडताळणी करा', 'सदस्य सत्यापन करें')}</span>
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {tr(
                          'Public QR scans display only front-of-card details to protect member privacy. Enter your registered 10-digit mobile number to view your date of birth, residential address, and download the full 2-page PDF.',
                          'सदस्य गोपनीयतेसाठी सार्वजनिक QR स्कॅनवर फक्त समोरील तपशील दिसतात. जन्मतारीख, पत्ता पाहण्यासाठी व संपूर्ण २-पानी PDF डाउनलोडसाठी तुमचा नोंदणीकृत १०-अंकी मोबाईल क्रमांक प्रविष्ट करा.',
                          'सदस्य गोपनीयता के लिए सार्वजनिक QR स्कैन पर केवल सामने के विवरण दिखते हैं। जन्म तिथि, पता देखने और पूर्ण 2-पृष्ठ PDF डाउनलोड करने के लिए अपना पंजीकृत 10-अंकीय मोबाइल नंबर दर्ज करें।'
                        )}
                      </p>

                      {showUnlockPanel && (
                        <div className="space-y-3 pt-1">
                          <form
                            onSubmit={(e) => void handleUnlockWithMobile(e)}
                            className="flex flex-col sm:flex-row gap-2.5"
                          >
                            <input
                              type="tel"
                              inputMode="numeric"
                              data-testid="unlock-mobile-input"
                              value={unlockMobileInput}
                              onChange={(e) => setUnlockMobileInput(e.target.value)}
                              placeholder={tr(
                                'Registered 10-digit mobile number',
                                'नोंदणीकृत १०-अंकी मोबाईल क्रमांक',
                                'पंजीकृत 10-अंकीय मोबाइल नंबर'
                              )}
                              className="flex-1 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                            />
                            <button
                              type="submit"
                              data-testid="unlock-personal-submit-btn"
                              disabled={unlockBusy}
                              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                            >
                              {unlockBusy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Unlock className="w-4 h-4" />
                              )}
                              <span>{tr('Unlock Full Card', 'संपूर्ण कार्ड उघडा', 'पूर्ण कार्ड खोलें')}</span>
                            </button>
                          </form>

                          {lookupRecord.hasLinkedGoogleAccount && (
                            <button
                              type="button"
                              disabled={unlockBusy}
                              onClick={() => void handleUnlockWithGoogle()}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#073997] hover:text-[#0A1B42] underline underline-offset-4 cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>
                                {tr(
                                  'Or verify with linked Google account',
                                  'किंवा जोडलेल्या Google खात्याने पडताळणी करा',
                                  'या जुड़े Google खाते से सत्यापन करें'
                                )}
                              </span>
                            </button>
                          )}

                          {unlockError && (
                            <p
                              role="alert"
                              data-testid="unlock-personal-error"
                              className="text-xs font-semibold text-rose-700 flex items-center gap-1.5"
                            >
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>{unlockError}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {renderDownloadAndShareControls(
                    lookupRecord,
                    lookupCardModel,
                    lookupDisplayLang,
                    setLookupDisplayLang
                  )}
                </motion.div>
              )}
            </div>
          </div>
        )}

        {/* Enlarged Flat High-Contrast QR Dialog (Zero 3D Tilt/Scaling Blur for Phone Cameras) */}
        {enlargedQrRecord && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bva-enlarged-qr-title"
            data-testid="enlarged-qr-dialog"
            onClick={() => setEnlargedQrRecord(null)}
            className="fixed inset-0 z-50 bg-[#061333]/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4 text-center"
            >
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="bva-enlarged-qr-title"
                  className="text-base font-extrabold text-[#0A1B42] font-marathi text-left"
                >
                  {tr(
                    'Scannable BVA Membership QR',
                    'स्कॅन करण्यायोग्य बविआ QR कोड',
                    'स्कैन करने योग्य बविआ QR कोड'
                  )}
                </h3>
                <button
                  type="button"
                  data-testid="close-enlarged-qr-btn"
                  aria-label={tr('Close enlarged QR', 'मोठा QR बंद करा', 'बड़ा QR बंद करें')}
                  onClick={() => setEnlargedQrRecord(null)}
                  className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0A1B42] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mx-auto w-[256px] h-[256px] rounded-xl border-2 border-[#073997]/20 bg-white p-2 flex items-center justify-center">
                {enlargedQrImageUrl ? (
                  <img
                    data-testid="enlarged-qr-image"
                    src={enlargedQrImageUrl}
                    alt={`QR code for ${enlargedQrRecord.membershipCode}`}
                    className="w-full h-full block"
                    style={{ imageRendering: 'pixelated' }}
                  />
                ) : (
                  <Loader2 className="w-6 h-6 animate-spin text-[#073997]" />
                )}
              </div>

              <div className="space-y-1">
                <p className="font-mono text-xs sm:text-sm font-bold text-[#073997] tabular-nums select-all">
                  {enlargedQrRecord.membershipCode}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {tr(
                    'Point any phone camera or use the built-in BVA QR Scanner to open this verified read-only membership card.',
                    'हे जतन ओळखपत्र उघडण्यासाठी कोणताही फोन कॅमेरा किंवा बविआ QR स्कॅनर वापरा.',
                    'यह सहेजा गया सदस्य कार्ड खोलने के लिए किसी भी फोन कैमरे या बविआ QR स्कैनर का उपयोग करें।'
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </section>
  );
};
