import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Droplets,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  MapPin,
  Maximize2,
  Pin,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Unlock,
  Upload,
  WifiOff,
  X
} from 'lucide-react';
import { Lang } from '../../data/dossier/types';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { ExpandableDisclosure } from '../common/ExpandableDisclosure';
import {
  BLOOD_GROUP_OPTIONS,
  BloodGroupCode,
  CardFocusField,
  CardLanguage,
  CardSide,
  DEFAULT_PHOTO_CROP,
  FIELD_LIMITS,
  GENDER_OPTIONS,
  GenderCode,
  MEMBERSHIP_TAB_LABELS,
  MOTHER_TONGUE_OPTIONS,
  MembershipDraftInput,
  MembershipRecordState,
  MembershipValidationErrors,
  MotherTongueCode,
  PARTY_TAGLINE_MR,
  PersonalMembershipCardRecord,
  PhotoCropTransform,
  PublicMembershipCardRecord,
  SavedMembershipCardRecord,
  buildMembershipCardModel,
  detectSavedCardLookupInput,
  extractCardCodeFromLocation,
  extractReferralCodeFromLocation,
  formatWardCardDisplay,
  isPersonalMembershipRecord,
  isValidIndianMobileFormat,
  isValidMembershipCode,
  normalizeMembershipCode,
  normalizeReferralCode,
  resolveAutoCardSide,
  validateMembershipDraft
} from '../../utils/membershipRules';
import {
  BackendHealthStatus,
  ClientReferralValidationResponse,
  VerifiedWardClientOption,
  checkMembershipBackendHealth,
  createClientIdempotencyKey,
  createMembershipRecord,
  fetchLocationReferenceBundle,
  fetchMembershipRecordByCode,
  fetchVerifiedWards,
  inlinePhotoForOfflineStorage,
  lookupMembershipRecordsByMobile,
  renderFittedPortraitDataUrl,
  suggestResidentialWards,
  unlockPersonalMembershipCard,
  validateAndLoadPhotoFile,
  validatePublicReferralCodeClient
} from '../../utils/membershipClient';
import {
  LocationReferenceBundle,
  WardSuggestionResponse,
  computeWardSuggestions,
  filterContextualLocalities,
  getLocalizedLocalityName,
  getLocalizedTownName,
  getLocalizedWardName
} from '../../utils/wardSuggestionRules';
import {
  exportMembershipCardPdfBlob,
  exportMembershipCardPngBlob,
  triggerBlobDownload
} from '../../utils/membershipCardCanvas';
import { signInMemberWithGoogle } from '../../lib/firebase';
import { MembershipCardPreview } from './MembershipCardPreview';
import { BvaQrScannerPanel } from './BvaQrScannerPanel';
import { PinnedMembershipCardBox } from './PinnedMembershipCardBox';
import {
  OfflineCachedMembershipCard,
  PinnedMembershipCard,
  clearPinnedMembershipCard,
  getOfflineSectionCopy,
  readOfflineCachedCards,
  readPinnedMembershipCard,
  removeCardFromOfflineCache,
  saveCardToOfflineCache,
  savePinnedMembershipCard
} from '../../utils/pwaRules';

interface BvaMembershipSectionProps {
  currentLang: Lang;
}

type MembershipTab = 'register' | 'lookup';
type LookupStatus = 'idle' | 'finding' | 'found' | 'not-found' | 'revoked' | 'inactive' | 'error';

const EMPTY_DRAFT = (lang: CardLanguage): MembershipDraftInput => ({
  fullName: '',
  mobileNumber: '',
  dateOfBirth: '',
  bloodGroup: '',
  stationTown: '',
  localityId: null,
  locality: '',
  pinCode: '',
  address: '',
  cardLanguage: lang,
  photoDataUrl: '',
  consentVoluntary: false,
  consentPublicCard: false,
  wardJurisdiction: 'VVCMC',
  residentialWardId: '',
  residentialWardNumber: null,
  referralCode: '',
  referralConfirmed: false,
  gender: '',
  genderSelfDescribe: '',
  motherTongue: '',
  motherTongueOther: ''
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
  const isOnline = useOnlineStatus();
  const offlineCopy = getOfflineSectionCopy(currentLang);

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
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState<boolean>(true);
  const [mobileKeyboardOpen, setMobileKeyboardOpen] = useState<boolean>(false);
  const [mobileExpandedModalOpen, setMobileExpandedModalOpen] = useState<boolean>(false);

  // Normalized Location Hierarchy & Honest Ward Suggestion State
  const [verifiedWards, setVerifiedWards] = useState<VerifiedWardClientOption[]>([]);
  const [locationBundle, setLocationBundle] = useState<LocationReferenceBundle | null>(null);
  const [selectedJurisdictionId, setSelectedJurisdictionId] = useState<string>('VVCMC');
  const [selectedTownId, setSelectedTownId] = useState<string>('');
  const [localitySearch, setLocalitySearch] = useState<string>('');
  const [localityNotListed, setLocalityNotListed] = useState<boolean>(false);
  const [wardSuggestions, setWardSuggestions] = useState<WardSuggestionResponse | null>(null);
  const [wardSuggestionBusy, setWardSuggestionBusy] = useState<boolean>(false);

  // Live Optional Referral Code Validation State (non-PII)
  const [referralValidation, setReferralValidation] =
    useState<ClientReferralValidationResponse | null>(null);
  const [referralChecking, setReferralChecking] = useState<boolean>(false);

  // Optional Mother Tongue searchable dropdown filter
  const [motherTongueSearch, setMotherTongueSearch] = useState<string>('');
  const [motherTongueDropdownOpen, setMotherTongueDropdownOpen] = useState<boolean>(false);

  // Saved card language override (changes displayed/downloaded language while retaining exact record/ID/QR)
  const [savedDisplayLang, setSavedDisplayLang] = useState<CardLanguage>(currentLang);

  // Existing-card lookup tab state
  const [lookupInput, setLookupInput] = useState<string>('');
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>('idle');
  const [lookupRecord, setLookupRecord] = useState<SavedMembershipCardRecord | null>(null);
  const [lookupMatches, setLookupMatches] = useState<PublicMembershipCardRecord[]>([]);
  const [lookupModeUsed, setLookupModeUsed] = useState<'code' | 'mobile' | null>(null);
  const [lookupErrorMessage, setLookupErrorMessage] = useState<string>('');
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

  // Privacy-safe fixed/pinned saved card + offline cached public cards (visible even in Offline Mode)
  const [pinnedCard, setPinnedCard] = useState<PinnedMembershipCard | null>(() =>
    typeof window !== 'undefined' ? readPinnedMembershipCard(window.localStorage) : null
  );
  const [offlineCachedCards, setOfflineCachedCards] = useState<OfflineCachedMembershipCard[]>(() =>
    typeof window !== 'undefined' ? readOfflineCachedCards(window.localStorage) : []
  );

  const pinnedSectionRef = useRef<HTMLDivElement | null>(null);
  const resultPanelRef = useRef<HTMLDivElement | null>(null);
  const lookupResultRef = useRef<HTMLDivElement | null>(null);
  const unlockPanelRef = useRef<HTMLDivElement | null>(null);
  const tabRegisterRef = useRef<HTMLButtonElement | null>(null);
  const tabLookupRef = useRef<HTMLButtonElement | null>(null);

  const handlePinCard = useCallback(
    (record: SavedMembershipCardRecord, inlinePhotoDataUrl?: string | null) => {
      if (typeof window === 'undefined') return;
      const saved = savePinnedMembershipCard(window.localStorage, record, {
        inlinePhotoDataUrl
      });
      setPinnedCard(saved);
      const updatedCache = saveCardToOfflineCache(window.localStorage, saved);
      setOfflineCachedCards(updatedCache);
    },
    []
  );

  const handleClearPinnedCard = useCallback(() => {
    if (typeof window === 'undefined' || !isOnline) return;
    const codeToRemove = pinnedCard?.membershipCode;
    clearPinnedMembershipCard(window.localStorage);
    setPinnedCard(null);
    if (codeToRemove) {
      const nextCache = removeCardFromOfflineCache(window.localStorage, codeToRemove);
      setOfflineCachedCards(nextCache);
    }
  }, [isOnline, pinnedCard?.membershipCode]);

  const tr = useCallback(
    (en: string, mr: string, hi: string) =>
      currentLang === 'mr' ? mr : currentLang === 'hi' ? hi : en,
    [currentLang]
  );

  const handleCheckReferralCode = useCallback(async (rawCode: string) => {
    const normalized = normalizeReferralCode(rawCode);
    if (!normalized) {
      setReferralValidation(null);
      return;
    }
    setReferralChecking(true);
    const result = await validatePublicReferralCodeClient(normalized);
    setReferralChecking(false);
    setReferralValidation(result);
    if (result.valid) {
      setDraft((prev) => ({
        ...prev,
        referralCode: result.normalizedCode,
        referralConfirmed: true
      }));
      setFieldErrors((prev) => {
        if (!prev.referralCode) return prev;
        const next = { ...prev };
        delete next.referralCode;
        return next;
      });
    } else {
      setDraft((prev) => ({ ...prev, referralConfirmed: false }));
    }
  }, []);

  // Check backend health & load normalized location hierarchy + verified wards on mount & whenever connectivity returns
  useEffect(() => {
    if (!isOnline) return;
    const controller = new AbortController();
    checkMembershipBackendHealth(controller.signal).then(setBackendHealth);

    fetchLocationReferenceBundle(controller.signal).then((bundle) => {
      if (bundle) {
        setLocationBundle(bundle);
        setVerifiedWards(bundle.wards);
      } else {
        fetchVerifiedWards(controller.signal).then(setVerifiedWards);
      }
    });

    if (typeof window !== 'undefined') {
      const refFromUrl = extractReferralCodeFromLocation(
        window.location.search,
        window.location.hash
      );
      if (refFromUrl) {
        setDraft((prev) => (prev.referralCode ? prev : { ...prev, referralCode: refFromUrl }));
        void handleCheckReferralCode(refFromUrl);
      }
    }
    return () => controller.abort();
  }, [handleCheckReferralCode, isOnline]);

  // Contextual localities strictly filtered to the chosen Jurisdiction + Station/Town
  const contextualLocalities = useMemo(() => {
    if (!locationBundle || !selectedTownId) return [];
    return filterContextualLocalities({
      localities: locationBundle.localities,
      jurisdictionId: selectedJurisdictionId,
      townId: selectedTownId,
      query: localitySearch
    });
  }, [locationBundle, selectedJurisdictionId, selectedTownId, localitySearch]);

  // Debounced honest ward suggestion query whenever location/address/PIN changes
  useEffect(() => {
    const hasSignal =
      Boolean(draft.localityId) ||
      draft.locality.trim().length >= 3 ||
      draft.address.trim().length >= 5 ||
      /^[1-9]\d{5}$/.test((draft.pinCode || '').trim());

    if (!hasSignal) {
      setWardSuggestions(null);
      return;
    }

    // Immediate deterministic client preview when bundle is already loaded
    if (locationBundle) {
      setWardSuggestions(
        computeWardSuggestions(locationBundle, {
          jurisdictionId: selectedJurisdictionId,
          townId: selectedTownId || undefined,
          localityId: draft.localityId || undefined,
          localityText: draft.locality,
          addressText: draft.address,
          pinCode: draft.pinCode
        })
      );
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setWardSuggestionBusy(true);
      suggestResidentialWards(
        {
          jurisdictionId: selectedJurisdictionId,
          townId: selectedTownId || undefined,
          localityId: draft.localityId || undefined,
          localityText: draft.locality,
          addressText: draft.address,
          pinCode: draft.pinCode
        },
        controller.signal
      )
        .then((res) => {
          if (res) setWardSuggestions(res);
        })
        .finally(() => {
          setWardSuggestionBusy(false);
        });
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    locationBundle,
    selectedJurisdictionId,
    selectedTownId,
    draft.localityId,
    draft.locality,
    draft.address,
    draft.pinCode
  ]);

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
    async (rawQuery: string, options?: { fromScanner?: boolean }) => {
      const detected = detectSavedCardLookupInput(rawQuery);

      // Cancel any in-flight lookup so stale responses can never overwrite newer ones
      lookupAbortRef.current?.abort();
      const controller = new AbortController();
      lookupAbortRef.current = controller;
      const reqSeq = ++lookupSeqRef.current;

      // Clear previous person's card & unlock state immediately
      setLookupRecord(null);
      setLookupMatches([]);
      setLookupErrorMessage('');
      setActionFeedback(null);
      setShowUnlockPanel(false);
      setUnlockMobileInput('');
      setUnlockError('');

      if (detected.kind === 'invalid') {
        setLookupModeUsed(null);
        setLookupStatus('not-found');
        return;
      }

      setLookupModeUsed(detected.kind);
      setLookupStatus('finding');

      if (detected.kind === 'mobile') {
        if (!navigator.onLine) {
          setLookupErrorMessage(offlineCopy.membershipTitle);
          setLookupStatus('error');
          return;
        }
        const res = await lookupMembershipRecordsByMobile(detected.normalized, controller.signal);

        if (reqSeq !== lookupSeqRef.current || (!res.ok && res.code === 'ABORTED')) {
          return;
        }

        if (!res.ok) {
          if (res.status === 404) {
            setLookupStatus('not-found');
          } else {
            setLookupErrorMessage(
              !navigator.onLine ? offlineCopy.membershipTitle : res.message || ''
            );
            setLookupStatus('error');
          }
          return;
        }

        const firstRecord = res.records[0];
        setLookupMatches(res.records);
        setLookupRecord(firstRecord);
        setLookupDisplayLang(firstRecord.cardLanguage);
        setLookupSide('front');
        setLookupStatus('found');
        setLookupSweepKey((k) => k + 1);
        setUnlockMobileInput(detected.normalized);
        setScannerExpanded(false);
        return;
      }

      const normalized = detected.normalized;
      const res = await fetchMembershipRecordByCode(normalized, controller.signal);

      if (reqSeq !== lookupSeqRef.current || (!res.ok && res.code === 'ABORTED')) {
        return;
      }

      if (!res.ok) {
        if (res.status === 404) {
          if (res.code === 'CARD_REVOKED' || res.fieldErrors?.verificationStatus === 'revoked') {
            setLookupStatus('revoked');
          } else if (
            res.code === 'CARD_INACTIVE' ||
            res.fieldErrors?.verificationStatus === 'inactive'
          ) {
            setLookupStatus('inactive');
          } else {
            setLookupStatus('not-found');
          }
        } else {
          // Graceful offline fallback: check fixed pinned card or offline cache first
          const pinnedMatch =
            typeof window !== 'undefined' ? readPinnedMembershipCard(window.localStorage) : null;
          const cachedMatch =
            pinnedMatch && normalizeMembershipCode(pinnedMatch.membershipCode) === normalized
              ? pinnedMatch
              : typeof window !== 'undefined'
              ? readOfflineCachedCards(window.localStorage).find(
                  (c) => normalizeMembershipCode(c.membershipCode) === normalized
                )
              : undefined;
          if (cachedMatch) {
            setLookupMatches([cachedMatch]);
            setLookupRecord(cachedMatch);
            setLookupDisplayLang(cachedMatch.cardLanguage);
            setLookupSide('front');
            setLookupStatus('found');
            setLookupSweepKey((k) => k + 1);
            setScannerExpanded(false);
            return;
          }
          setLookupErrorMessage(
            !navigator.onLine ? offlineCopy.membershipTitle : res.message || ''
          );
          setLookupStatus('error');
        }
        return;
      }

      if (normalizeMembershipCode(res.record.membershipCode) !== normalized) {
        setLookupStatus('error');
        return;
      }

      setLookupMatches([res.record]);
      setLookupRecord(res.record);
      setLookupDisplayLang(res.record.cardLanguage);
      setLookupSide('front');
      setLookupStatus('found');
      setLookupSweepKey((k) => k + 1);
      if (options?.fromScanner) {
        setScannerExpanded(false);
      }
    },
    [offlineCopy.membershipTitle]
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

  // Automatically cache active public membership card face (with offline inline photo) and auto-pin first newly issued card
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const activeCard = savedRecord || lookupRecord;
    if (!activeCard || activeCard.recordStatus !== 'active') return;
    const updated = saveCardToOfflineCache(window.localStorage, activeCard);
    setOfflineCachedCards(updated);

    let cancelled = false;
    void inlinePhotoForOfflineStorage(activeCard.photoDataUrl).then((inlinePhoto) => {
      if (cancelled) return;
      const existingPinned = readPinnedMembershipCard(window.localStorage);
      if (existingPinned && existingPinned.membershipCode === activeCard.membershipCode && inlinePhoto) {
        const refreshed = savePinnedMembershipCard(window.localStorage, activeCard, {
          inlinePhotoDataUrl: inlinePhoto
        });
        setPinnedCard(refreshed);
      } else if (!existingPinned && savedRecord && savedRecord.membershipCode === activeCard.membershipCode) {
        const autoPinned = savePinnedMembershipCard(window.localStorage, activeCard, {
          inlinePhotoDataUrl: inlinePhoto
        });
        setPinnedCard(autoPinned);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [savedRecord, lookupRecord]);

  // Support 1-tap "View Saved Card" shortcut from the OfflineIndicator bar
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOpenSavedCard = () => {
      const pinned = readPinnedMembershipCard(window.localStorage);
      if (pinned) {
        setPinnedCard(pinned);
        pinnedSectionRef.current?.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
        return;
      }
      const cards = readOfflineCachedCards(window.localStorage);
      setOfflineCachedCards(cards);
      setActiveTab('lookup');
      if (cards.length > 0) {
        const latest = cards[0];
        setLookupInput(latest.membershipCode);
        setLookupMatches([latest]);
        setLookupRecord(latest);
        setLookupDisplayLang(latest.cardLanguage);
        setLookupSide('front');
        setLookupStatus('found');
        setScannerExpanded(false);
      }
    };
    const onOpenRegister = () => {
      setActiveTab('register');
      setScannerExpanded(false);
    };
    window.addEventListener('bva:open-saved-card', onOpenSavedCard);
    window.addEventListener('bva:open-register', onOpenRegister);
    return () => {
      window.removeEventListener('bva:open-saved-card', onOpenSavedCard);
      window.removeEventListener('bva:open-register', onOpenRegister);
    };
  }, [prefersReducedMotion]);

  // Visual Viewport API: auto-collapse mobile sticky preview while virtual keyboard is open,
  // and restore smoothly without scroll jumps when keyboard closes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const baselineHeight = window.innerHeight;
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileKeyboardOpen(false);
        return;
      }
      const refHeight = Math.max(window.innerHeight, baselineHeight);
      const isKbOpen = vv.height < refHeight * 0.74;
      setMobileKeyboardOpen(isKbOpen);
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
      const errKey = key as keyof typeof prev;
      if (!prev[errKey]) return prev;
      const next = { ...prev };
      delete next[errKey];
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

    if (!isOnline) {
      setRecordState('error');
      setSubmitErrorMsg(offlineCopy.membershipTitle);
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

    if (draft.referralCode && draft.referralCode.trim()) {
      if (referralValidation && !referralValidation.valid) {
        setFieldErrors((prev) => ({
          ...prev,
          referralCode:
            currentLang === 'mr'
              ? referralValidation.messageMr
              : currentLang === 'hi'
              ? referralValidation.messageHi
              : referralValidation.messageEn
        }));
        setSubmitErrorMsg(
          tr(
            'The referral code entered is not active or valid. Please check it or clear the field to enrol directly.',
            'प्रविष्ट केलेला संदर्भ कोड सक्रिय किंवा वैध नाही. कृपया तो तपासा किंवा थेट नोंदणीसाठी रिकामा करा.',
            'दर्ज संदर्भ कोड सक्रिय या मान्य नहीं है। कृपया इसे जांचें या सीधे नामांकन के लिए खाली छोड़ें।'
          )
        );
        return;
      }
      if (referralValidation?.valid && !draft.referralConfirmed) {
        setFieldErrors((prev) => ({
          ...prev,
          referralCode: tr(
            'Please tick the referral confirmation box or clear the optional referral code.',
            'कृपया संदर्भ पुष्टी बॉक्स निवडा किंवा ऐच्छिक संदर्भ कोड रिकामा करा.',
            'कृपया संदर्भ पुष्टि बॉक्स चुनें या वैकल्पिक संदर्भ कोड खाली करें।'
          )
        }));
        return;
      }
    }

    isSubmittingRef.current = true;
    setRecordState('saving');
    setSubmitErrorMsg('');
    setActionFeedback(null);

    const result = await createMembershipRecord(draft, idempotencyKeyRef.current);
    isSubmittingRef.current = false;

    if (!result.ok) {
      setRecordState('error');
      if (result.code === 'DUPLICATE_MOBILE_NUMBER') {
        const duplicateFieldMsg = tr(
          'This mobile number is already registered. Only one membership is allowed per mobile number.',
          'हा मोबाईल क्रमांक आधीच नोंदणीकृत आहे. एका मोबाईल क्रमांकावर फक्त एकच सदस्यत्व नोंदणी अनुज्ञेय आहे.',
          'यह मोबाइल नंबर पहले से पंजीकृत है। एक मोबाइल नंबर पर केवल एक ही सदस्यता पंजीकरण मान्य है।'
        );
        setFieldErrors({
          ...(result.fieldErrors as MembershipValidationErrors | undefined),
          mobileNumber: duplicateFieldMsg
        });
        setSubmitErrorMsg(
          tr(
            'This mobile number already has an active BVA membership card. Only one registration is allowed per mobile number — enter your mobile number under "My Saved Card" above to view your existing card.',
            'या मोबाईल क्रमांकावर आधीच सक्रिय बविआ सदस्य ओळखपत्र नोंदणीकृत आहे. एका मोबाईल क्रमांकावर फक्त एकच नोंदणी करता येते — तुमचे ओळखपत्र पाहण्यासाठी वरील "माझे जतन ओळखपत्र" मध्ये मोबाईल क्रमांक टाका.',
            'इस मोबाइल नंबर पर पहले से सक्रिय बविआ सदस्य कार्ड पंजीकृत है। एक मोबाइल नंबर पर केवल एक ही पंजीकरण मान्य है — अपना मौजूदा कार्ड देखने के लिए ऊपर "मेरा सहेजा गया कार्ड" में मोबाइल नंबर दर्ज करें।'
          )
        );
        return;
      }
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

  const handleConfirmWardSelection = (wardId: string, wardNumber: number | null) => {
    updateDraftField('residentialWardId', wardId);
    updateDraftField('residentialWardNumber', wardNumber);
    setFieldErrors((prev) => {
      if (!prev.residentialWard) return prev;
      const next = { ...prev };
      delete next.residentialWard;
      return next;
    });
    if (wardNumber) {
      handleFieldFocus('ward');
    }
  };

  const handleSelectTown = (townId: string) => {
    const matched = locationBundle?.towns.find((t) => t.townId === townId);
    setSelectedTownId(townId);
    setLocalitySearch('');
    setLocalityNotListed(false);
    setWardSuggestions(null);
    updateDraftField('stationTown', matched ? matched.cardDisplayLabel : '');
    updateDraftField('localityId', null);
    updateDraftField('locality', '');
    if (matched) {
      handleFieldFocus('stationTown');
    }
  };

  const handleSelectLocality = (locId: string) => {
    const loc = locationBundle?.localities.find((l) => l.localityId === locId);
    if (!loc) return;
    setLocalityNotListed(false);
    setLocalitySearch(getLocalizedLocalityName(loc, currentLang));
    updateDraftField('localityId', loc.localityId);
    updateDraftField('locality', getLocalizedLocalityName(loc, currentLang));
    if (!draft.pinCode && loc.pinCodes[0]) {
      updateDraftField('pinCode', loc.pinCodes[0]);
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
    setSelectedTownId('');
    setLocalitySearch('');
    setLocalityNotListed(false);
    setWardSuggestions(null);
    setReferralValidation(null);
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
          '2-page membership card PDF downloaded (exact 85.60 × 53.98 mm / CR80).',
          '२-पानी सदस्य ओळखपत्र PDF डाउनलोड झाले (अचूक 85.60 × 53.98 मिमी / CR80).',
          '2-पृष्ठ सदस्य पहचान पत्र PDF डाउनलोड हो गया (सटीक 85.60 × 53.98 मिमी / CR80)।'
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
                'Front card image with QR downloaded (exact 85.60 × 53.98 mm · 600 DPI PNG).',
                'QR कोडसह समोरील बाजू (85.60 × 53.98 मिमी · 600 DPI PNG) डाउनलोड झाली.',
                'QR कोड सहित सामने की छवि (85.60 × 53.98 मिमी · 600 DPI PNG) डाउनलोड हो गई।'
              )
            : tr(
                'Back card image downloaded (exact 85.60 × 53.98 mm · 600 DPI PNG).',
                'ओळखपत्राची मागील बाजू (85.60 × 53.98 मिमी · 600 DPI PNG) डाउनलोड झाली.',
                'कार्ड का पिछला भाग (85.60 × 53.98 मिमी · 600 DPI PNG) डाउनलोड हो गया।'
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
              {tr(
                'Permanent Membership & Referral Code',
                'कायमचा सदस्य व संदर्भ क्रमांक',
                'स्थायी सदस्य एवं संदर्भ क्रमांक'
              )}
            </p>
            <p
              data-testid="issued-membership-code"
              className="text-base sm:text-lg font-mono font-extrabold text-[#0A1B42] tabular-nums select-all"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            data-testid="enlarge-qr-btn"
            onClick={() => setEnlargedQrRecord(record)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF9F5] hover:bg-[#FFF033]/50 border border-slate-300 text-[#0A1B42] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-[#073997] shrink-0" />
            <span>{tr('Enlarge Front QR', 'मोठा QR पहा', 'बड़ा QR देखें')}</span>
          </button>

          <button
            type="button"
            data-testid="copy-referral-link-btn"
            onClick={() => {
              const refUrl = `${window.location.origin}/?ref=${encodeURIComponent(record.membershipCode)}#bva-membership`;
              void handleCopyNumber(refUrl);
            }}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0A1B42] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Link2 className="w-4 h-4 text-[#073997] shrink-0" />
            <span>{tr('Copy Referral Link', 'संदर्भ दुवा कॉपी', 'संदर्भ लिंक कॉपी')}</span>
          </button>

          <button
            type="button"
            data-testid="share-card-btn"
            onClick={() => void handleShareCard(record)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0A1B42] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 text-[#073997] shrink-0" />
            <span>{tr('Share Card', 'ओळखपत्र शेअर करा', 'कार्ड साझा करें')}</span>
          </button>
        </div>

        {/* 1-Tap Fix as My Saved Card (Offline Wallet Pin) */}
        <button
          type="button"
          data-testid="pin-as-saved-card-btn"
          disabled={pinnedCard?.membershipCode === record.membershipCode}
          onClick={() => {
            void inlinePhotoForOfflineStorage(record.photoDataUrl).then((inlinePhoto) => {
              handlePinCard(record, inlinePhoto);
              setActionFeedback({
                type: 'success',
                text: tr(
                  'Card fixed in "My Saved Card" — it will stay visible even in Offline Mode.',
                  'ओळखपत्र "माझे जतन ओळखपत्र" मध्ये कायम जतन झाले — ऑफलाइन मोडमध्येही दिसेल.',
                  'कार्ड "मेरा सहेजा गया कार्ड" में सहेजा गया — यह ऑफ़लाइन मोड में भी दिखेगा।'
                )
              });
            });
          }}
          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
            pinnedCard?.membershipCode === record.membershipCode
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 cursor-default'
              : 'border-[#073997]/30 bg-[#FEFCE8] hover:bg-[#FFF033]/70 text-[#0A1B42] cursor-pointer'
          }`}
        >
          {pinnedCard?.membershipCode === record.membershipCode ? (
            <>
              <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {tr(
                  'Fixed in My Saved Card (Offline Ready)',
                  'माझे जतन ओळखपत्र म्हणून कायम जतन',
                  'मेरा सहेजा गया कार्ड में सहेजा गया (ऑफ़लाइन तैयार)'
                )}
              </span>
            </>
          ) : (
            <>
              <Pin className="w-4 h-4 text-[#073997] shrink-0" />
              <span>
                {tr(
                  'Fix This Card in My Saved Card (Offline)',
                  'हे कार्ड "माझे जतन ओळखपत्र" मध्ये कायम ठेवा',
                  'इस कार्ड को "मेरा सहेजा गया कार्ड" में सहेजें (ऑफ़लाइन)'
                )}
              </span>
            </>
          )}
        </button>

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
            ? tr('Public Card View · 85.60 × 53.98 mm', 'सार्वजनिक दृश्य · 85.60 × 53.98 mm', 'सार्वजनिक दृश्य · 85.60 × 53.98 mm')
            : tr('Full Personal Card · 85.60 × 53.98 mm', 'संपूर्ण वैयक्तिक कार्ड · 85.60 × 53.98 mm', 'पूर्ण व्यक्तिगत कार्ड · 85.60 × 53.98 mm')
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
              className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1.5 rounded-xl bg-white border border-slate-200 shadow-xs"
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
                className={`px-2.5 sm:px-6 py-2.5 min-h-[48px] rounded-lg text-[12.5px] sm:text-sm font-bold leading-tight text-center transition-colors cursor-pointer font-marathi ${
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
                className={`px-2.5 sm:px-6 py-2.5 min-h-[48px] rounded-lg text-[12.5px] sm:text-sm font-bold leading-tight text-center transition-colors cursor-pointer font-marathi ${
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

        {/* ALWAYS-VISIBLE FIXED SAVED CARD SECTION (Enter number once -> Card stays fixed here, even in Offline Mode) */}
        <PinnedMembershipCardBox
          currentLang={currentLang}
          isOnline={isOnline}
          prefersReducedMotion={prefersReducedMotion}
          pinnedCard={pinnedCard}
          onPinCard={handlePinCard}
          onClearPinnedCard={handleClearPinnedCard}
          onEnlargeQr={(rec) => setEnlargedQrRecord(rec)}
          onCopyCode={(code) => void handleCopyNumber(code)}
          sectionRef={pinnedSectionRef}
        />

        {!isOnline ? (
          <div
            role="status"
            data-testid="membership-offline-banner"
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-950 flex items-start gap-3"
          >
            <WifiOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-extrabold font-marathi">{offlineCopy.membershipTitle}</p>
              <p className="text-xs text-amber-900 mt-0.5 font-marathi leading-relaxed">
                {offlineCopy.membershipSubtitle}
              </p>
            </div>
          </div>
        ) : (
          backendHealth &&
          !backendHealth.available && (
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
          )
        )}

        {/* TAB 1: REGISTRATION + LIVE ANIMATED PREVIEW (55% Form / 45% Preview on Desktop) */}
        {activeTab === 'register' && (
          <div
            id="panel-bva-register"
            role="tabpanel"
            aria-labelledby="tab-bva-register"
            className="space-y-5"
          >
            {/* Mobile-First Adaptive Sticky Live Draft Preview (auto-collapses cleanly when virtual keyboard opens) */}
            {recordState !== 'saved' && (
              <div
                data-testid="mobile-sticky-draft-container"
                className="lg:hidden sticky top-[56px] sm:top-[64px] z-20 rounded-2xl border border-[#073997]/25 bg-white/96 backdrop-blur-md overflow-hidden shadow-[0_10px_26px_rgba(10,27,66,0.10)]"
              >
                <div className="px-3.5 py-2 min-h-[48px] flex items-center justify-between gap-2 bg-[#FAF9F5]/95">
                  <button
                    type="button"
                    data-testid="mobile-preview-toggle"
                    aria-expanded={mobilePreviewOpen && !mobileKeyboardOpen}
                    onClick={() => {
                      if (mobileKeyboardOpen) {
                        setMobileKeyboardOpen(false);
                        setMobilePreviewOpen(true);
                      } else {
                        setMobilePreviewOpen((v) => !v);
                      }
                    }}
                    className="flex-1 min-h-[40px] flex items-center justify-between gap-2 text-left text-xs sm:text-[13px] font-extrabold text-[#0A1B42] cursor-pointer min-w-0"
                  >
                    <span className="font-marathi leading-snug">
                      <span className="sm:hidden">
                        {tr('Live Draft Card', 'थेट मसुदा कार्ड', 'लाइव ड्राफ्ट कार्ड')}
                      </span>
                      <span className="hidden sm:inline">
                        {tr(
                          'Live Draft Card Preview (85.60 × 53.98 mm)',
                          'थेट मसुदा ओळखपत्र पूर्वावलोकन (85.60 × 53.98 mm)',
                          'लाइव ड्राफ्ट कार्ड पूर्वावलोकन (85.60 × 53.98 mm)'
                        )}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#073997] shrink-0">
                      {mobilePreviewOpen && !mobileKeyboardOpen ? (
                        <>
                          <span>{tr('Hide', 'लपवा', 'छिपाएं')}</span>
                          <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <span>{tr('Show', 'दाखवा', 'दिखाएं')}</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="mobile-preview-expand-btn"
                    onClick={() => setMobileExpandedModalOpen(true)}
                    aria-label={tr('Expand full card preview', 'पूर्ण ओळखपत्र पहा', 'पूर्ण कार्ड देखें')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[40px] rounded-xl border border-[#073997]/25 bg-white text-[11.5px] font-bold text-[#073997] shrink-0 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{tr('Expand', 'मोठे पहा', 'बड़ा देखें')}</span>
                  </button>
                </div>

                {mobilePreviewOpen && !mobileKeyboardOpen && (
                  <div className="px-3.5 pb-3.5 pt-2.5 space-y-2.5 border-t border-slate-200/80">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                        <button
                          type="button"
                          data-testid="mobile-reg-side-front"
                          aria-pressed={regSide === 'front'}
                          onClick={() => handleManualSideSelect('front')}
                          className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-bold cursor-pointer ${
                            regSide === 'front' ? 'bg-[#073997] text-white' : 'text-[#0A1B42]'
                          }`}
                        >
                          {tr('Front', 'समोरील', 'सामने')}
                        </button>
                        <button
                          type="button"
                          data-testid="mobile-reg-side-back"
                          aria-pressed={regSide === 'back'}
                          onClick={() => handleManualSideSelect('back')}
                          className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-bold cursor-pointer ${
                            regSide === 'back' ? 'bg-[#073997] text-white' : 'text-[#0A1B42]'
                          }`}
                        >
                          {tr('Back', 'मागील', 'पीछे')}
                        </button>
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                        CR80 · 85.60 × 53.98 mm
                      </span>
                    </div>
                    <div className="max-w-[260px] mx-auto">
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
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] gap-5 sm:gap-7 lg:gap-8 items-start">
              {/* LEFT COLUMN (~55%): Registration Form */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-7 shadow-[0_10px_32px_rgba(10,27,66,0.05)]">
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
                          {tr('Membership & Referral Code', 'सदस्य व संदर्भ क्रमांक', 'सदस्य एवं संदर्भ क्रमांक')}
                        </dt>
                        <dd className="font-mono text-xs sm:text-sm font-extrabold text-[#073997] tabular-nums text-right">
                          {savedRecord.membershipCode}
                        </dd>
                      </div>
                      <div className="py-2.5 flex items-baseline justify-between gap-4">
                        <dt className="text-xs font-semibold text-slate-500">
                          {tr('Station / Town (Front)', 'स्थानक / शहर (समोरील)', 'स्टेशन / शहर (सामने)')}
                        </dt>
                        <dd className="font-semibold text-[#0A1B42] text-right font-marathi">
                          {savedRecord.stationTown || savedRecord.locality}
                        </dd>
                      </div>
                      {savedRecord.residentialWardNumber && (
                        <div className="py-2.5 flex items-baseline justify-between gap-4">
                          <dt className="text-xs font-semibold text-slate-500">
                            {tr('Municipal Ward (Back)', 'महानगरपालिका प्रभाग (मागील)', 'महानगरपालिका वार्ड (पीछे)')}
                          </dt>
                          <dd className="font-bold text-[#073997] text-right font-marathi">
                            {formatWardCardDisplay(
                              savedRecord.residentialWardNumber,
                              currentLang,
                              savedRecord.wardJurisdiction
                            )}
                          </dd>
                        </div>
                      )}
                      {savedRecord.bloodGroup && (
                        <div className="py-2.5 flex items-baseline justify-between gap-4">
                          <dt className="text-xs font-semibold text-slate-500">
                            {tr('Blood Group (Front)', 'रक्तगट (समोरील)', 'रक्त समूह (सामने)')}
                          </dt>
                          <dd className="font-mono text-xs sm:text-sm font-extrabold text-rose-700 text-right">
                            {savedRecord.bloodGroup}
                          </dd>
                        </div>
                      )}
                      <div className="py-2.5 flex items-baseline justify-between gap-4">
                        <dt className="text-xs font-semibold text-slate-500">
                          {tr('Issue Date (Database Record)', 'जारी तारीख (नोंद)', 'जारी तिथि (अभिलेख)')}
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
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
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
                          className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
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
                          className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                        />
                        {fieldErrors.dateOfBirth && (
                          <p id="bva-dob-error" role="alert" className="text-xs font-semibold text-rose-700">
                            {fieldErrors.dateOfBirth}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Blood Group Selector (Required · Displayed prominently on Front of Card) */}
                    <div className="rounded-2xl border border-slate-200/90 bg-[#FAF9F5] p-3.5 sm:p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Droplets className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                          <label className="text-sm font-bold text-[#0A1B42]">
                            {tr(
                              'Blood Group (Required · Shown on Card Front)',
                              'रक्तगट (आवश्यक · ओळखपत्राच्या समोर दिसेल)',
                              'रक्त समूह (आवश्यक · कार्ड के सामने दिखेगा)'
                            )}
                          </label>
                        </div>
                        {draft.bloodGroup && (
                          <span className="text-xs font-mono font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                            {draft.bloodGroup}
                          </span>
                        )}
                      </div>
                      <div
                        role="group"
                        data-testid="membership-bloodgroup-group"
                        aria-label={tr('Select Blood Group', 'रक्तगट निवडा', 'रक्त समूह चुनें')}
                        className="grid grid-cols-4 sm:grid-cols-8 gap-2"
                      >
                        {BLOOD_GROUP_OPTIONS.map((bg: BloodGroupCode) => {
                          const active = draft.bloodGroup === bg;
                          const slug = bg.toLowerCase().replace('+', 'pos').replace('-', 'neg');
                          return (
                            <button
                              key={bg}
                              type="button"
                              data-testid={`blood-group-btn-${slug}`}
                              aria-pressed={active}
                              onFocus={() => handleFieldFocus('bloodGroup')}
                              onBlur={handleFieldBlur}
                              onClick={() => {
                                handleFieldFocus('bloodGroup');
                                updateDraftField('bloodGroup', bg);
                              }}
                              className={`px-2 py-2.5 min-h-[44px] rounded-xl border text-xs sm:text-sm font-extrabold tracking-wide transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#073997] border-[#073997] text-white shadow-xs'
                                  : 'bg-white border-slate-300 text-[#0A1B42] hover:border-[#073997]/50 hover:bg-blue-50/40'
                              }`}
                            >
                              {bg}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        {tr(
                          'Printed on the front of your membership card for quick emergency reference.',
                          'तातडीच्या मदतीसाठी तुमच्या सदस्य ओळखपत्राच्या समोरच्या बाजूवर छापला जातो.',
                          'आपातकालीन सहायता के लिए आपके सदस्य पहचान पत्र के सामने छपता है।'
                        )}
                      </p>
                      {fieldErrors.bloodGroup && (
                        <p
                          id="bva-bloodgroup-error"
                          role="alert"
                          className="text-xs font-semibold text-rose-700"
                        >
                          {fieldErrors.bloodGroup}
                        </p>
                      )}
                    </div>

                    {/* SECTION B: RESIDENTIAL LOCATION & COMPULSORY MUNICIPAL WARD */}
                    <div className="pt-2 border-t border-slate-200/90 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#073997] shrink-0" />
                          <h3 className="text-sm font-extrabold text-[#0A1B42] font-marathi">
                            {tr(
                              'Residential Location & Municipal Ward',
                              'निवासी स्थान व महानगरपालिका प्रभाग',
                              'आवासीय स्थान एवं महानगरपालिका वार्ड'
                            )}
                          </h3>
                        </div>
                        <span className="text-[11px] font-bold text-[#073997] bg-[#073997]/8 px-2 py-0.5 rounded-md">
                          {selectedJurisdictionId}
                        </span>
                      </div>

                      {/* 4a. Municipal Jurisdiction */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="bva-jurisdiction"
                          className="block text-xs font-bold text-slate-600 uppercase tracking-wide"
                        >
                          {tr(
                            'Municipal Corporation / Jurisdiction',
                            'महानगरपालिका / अधिकारक्षेत्र',
                            'महानगरपालिका / क्षेत्राधिकार'
                          )}
                        </label>
                        <select
                          id="bva-jurisdiction"
                          data-testid="membership-jurisdiction-select"
                          value={selectedJurisdictionId}
                          onChange={(e) => {
                            setSelectedJurisdictionId(e.target.value);
                            updateDraftField('wardJurisdiction', e.target.value);
                          }}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-[#FAF9F5] text-sm font-semibold text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                        >
                          {(locationBundle?.jurisdictions || [
                            {
                              jurisdictionId: 'VVCMC',
                              nameEn: 'Vasai-Virar City Municipal Corporation (VVCMC)',
                              nameMr: 'वसई-विरार शहर महानगरपालिका (VVCMC)',
                              nameHi: 'वसई-विरार शहर महानगरपालिका (VVCMC)'
                            }
                          ]).map((j) => (
                            <option key={j.jurisdictionId} value={j.jurisdictionId}>
                              {currentLang === 'mr'
                                ? j.nameMr
                                : currentLang === 'hi'
                                ? j.nameHi
                                : j.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 4b. Station / Town Selector (Displayed prominently on Front of Card) */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-sm font-bold text-[#0A1B42]">
                            {tr(
                              '4. Station / Town (Required · Shown on Card Front)',
                              '४. स्थानक / शहर (आवश्यक · ओळखपत्राच्या समोर दिसेल)',
                              '4. स्टेशन / शहर (आवश्यक · कार्ड के सामने दिखेगा)'
                            )}
                          </label>
                        </div>
                        <div
                          role="group"
                          aria-label={tr('Select Station or Town', 'स्थानक किंवा शहर निवडा', 'स्टेशन या शहर चुनें')}
                          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                        >
                          {(locationBundle?.towns || [
                            { townId: 'VVCMC-VIRAR', jurisdictionId: 'VVCMC', nameEn: 'Virar', nameMr: 'विरार', nameHi: 'विरार', cardDisplayLabel: 'VIRAR', sortOrder: 1 },
                            { townId: 'VVCMC-NALASOPARA', jurisdictionId: 'VVCMC', nameEn: 'Nalasopara', nameMr: 'नालासोपारा', nameHi: 'नालासोपारा', cardDisplayLabel: 'NALASOPARA', sortOrder: 2 },
                            { townId: 'VVCMC-VASAI', jurisdictionId: 'VVCMC', nameEn: 'Vasai', nameMr: 'वसई', nameHi: 'वसई', cardDisplayLabel: 'VASAI', sortOrder: 3 },
                            { townId: 'VVCMC-NAIGAON', jurisdictionId: 'VVCMC', nameEn: 'Naigaon', nameMr: 'नायगाव', nameHi: 'नायगांव', cardDisplayLabel: 'NAIGAON', sortOrder: 4 }
                          ])
                            .filter((t) => t.jurisdictionId === selectedJurisdictionId)
                            .map((town) => {
                              const active = selectedTownId === town.townId;
                              return (
                                <button
                                  key={town.townId}
                                  type="button"
                                  data-testid={`station-town-btn-${town.cardDisplayLabel.toLowerCase()}`}
                                  aria-pressed={active}
                                  onClick={() => handleSelectTown(town.townId)}
                                  className={`px-3 py-2.5 min-h-[46px] rounded-xl border text-xs sm:text-sm font-extrabold transition-colors cursor-pointer font-marathi ${
                                    active
                                      ? 'bg-[#073997] border-[#073997] text-white shadow-xs'
                                      : 'bg-white border-slate-300 text-[#0A1B42] hover:bg-[#FAF9F5]'
                                  }`}
                                >
                                  {getLocalizedTownName(town, currentLang)}
                                </button>
                              );
                            })}
                        </div>
                        {fieldErrors.stationTown && (
                          <p role="alert" className="text-xs font-semibold text-rose-700">
                            {fieldErrors.stationTown}
                          </p>
                        )}
                      </div>

                      {/* 4c. Contextual Searchable Locality / Area Picker */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="bva-locality"
                            className="text-sm font-bold text-[#0A1B42]"
                          >
                            {tr('5. Locality / Area', '५. परिसर / विभाग', '5. क्षेत्र / परिसर')}
                          </label>
                          {selectedTownId && (
                            <button
                              type="button"
                              data-testid="locality-not-listed-toggle"
                              onClick={() => {
                                const next = !localityNotListed;
                                setLocalityNotListed(next);
                                if (next) {
                                  updateDraftField('localityId', null);
                                  updateDraftField('locality', localitySearch.trim());
                                }
                              }}
                              className="text-xs font-bold text-[#073997] hover:underline cursor-pointer"
                            >
                              {localityNotListed
                                ? tr('Choose from verified list', 'यादीतून निवडा', 'सूची से चुनें')
                                : tr("My locality isn't listed", 'माझा परिसर यादीत नाही', 'मेरा क्षेत्र सूची में नहीं है')}
                            </button>
                          )}
                        </div>

                        {!selectedTownId ? (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-[#FAF9F5] px-3.5 py-3 text-xs text-slate-600">
                            {tr(
                              'Select your Station / Town above to view matching localities and ward suggestions.',
                              'संबंधित परिसर आणि प्रभाग सूचना पाहण्यासाठी प्रथम वर तुमचे स्थानक / शहर निवडा.',
                              'संबंधित क्षेत्र और वार्ड सुझाव देखने के लिए पहले ऊपर अपना स्टेशन / शहर चुनें।'
                            )}
                          </div>
                        ) : localityNotListed ? (
                          <input
                            id="bva-locality"
                            data-testid="membership-locality-input"
                            type="text"
                            maxLength={FIELD_LIMITS.localityMax}
                            value={draft.locality}
                            onChange={(e) => {
                              updateDraftField('localityId', null);
                              updateDraftField('locality', e.target.value);
                            }}
                            onFocus={() => handleFieldFocus('locality')}
                            onBlur={handleFieldBlur}
                            aria-invalid={Boolean(fieldErrors.locality)}
                            placeholder={tr(
                              'Type your exact locality or nagar name',
                              'तुमच्या परिसराचे किंवा नगराचे अचूक नाव लिहा',
                              'अपने क्षेत्र या नगर का सटीक नाम लिखें'
                            )}
                            className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                          />
                        ) : (
                          <div className="space-y-2">
                            <div className="relative">
                              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="bva-locality"
                                data-testid="membership-locality-input"
                                type="text"
                                maxLength={FIELD_LIMITS.localityMax}
                                value={localitySearch}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setLocalitySearch(val);
                                  updateDraftField('localityId', null);
                                  updateDraftField('locality', val);
                                }}
                                onFocus={() => handleFieldFocus('locality')}
                                onBlur={handleFieldBlur}
                                aria-invalid={Boolean(fieldErrors.locality)}
                                placeholder={tr(
                                  'Search locality, landmark, or PIN in selected town…',
                                  'निवडलेल्या शहरातील परिसर, भाग किंवा पिन कोड शोधा…',
                                  'चुने गए शहर में क्षेत्र, इलाका या पिन कोड खोजें…'
                                )}
                                className="w-full pl-10 pr-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                              />
                            </div>

                            {contextualLocalities.length > 0 && (
                              <div
                                data-testid="contextual-locality-list"
                                className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl border border-slate-200 bg-[#FAF9F5]"
                              >
                                {contextualLocalities.map((loc) => {
                                  const isSelected = draft.localityId === loc.localityId;
                                  return (
                                    <button
                                      key={loc.localityId}
                                      type="button"
                                      data-testid={`locality-option-${loc.localityId}`}
                                      onClick={() => handleSelectLocality(loc.localityId)}
                                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer font-marathi ${
                                        isSelected
                                          ? 'bg-[#073997] text-white shadow-xs'
                                          : 'bg-white border border-slate-200 text-[#0A1B42] hover:border-[#073997]/50'
                                      }`}
                                    >
                                      {getLocalizedLocalityName(loc, currentLang)}
                                      {loc.pinCodes[0] ? (
                                        <span className={`ml-1.5 font-mono text-[10px] ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                                          {loc.pinCodes[0]}
                                        </span>
                                      ) : null}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {fieldErrors.locality && (
                          <p id="bva-locality-error" role="alert" className="text-xs font-semibold text-rose-700">
                            {fieldErrors.locality}
                          </p>
                        )}
                      </div>

                      {/* 4d. Residential Address + 6-digit PIN Code */}
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px] gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="bva-address"
                              className="text-sm font-bold text-[#0A1B42]"
                            >
                              {tr('6. Residential Address', '६. निवासी पत्ता', '6. आवासीय पता')}
                            </label>
                            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {draft.address.length}/{FIELD_LIMITS.addressMax}
                            </span>
                          </div>
                          <textarea
                            id="bva-address"
                            data-testid="membership-address-input"
                            rows={2}
                            maxLength={FIELD_LIMITS.addressMax}
                            value={draft.address}
                            onChange={(e) => updateDraftField('address', e.target.value)}
                            onFocus={() => handleFieldFocus('address')}
                            onBlur={handleFieldBlur}
                            aria-invalid={Boolean(fieldErrors.address)}
                            aria-describedby={fieldErrors.address ? 'bva-address-error' : undefined}
                            placeholder={tr(
                              'Flat / House no., Building / Chawl, Road, Landmark',
                              'सदनिका / घर क्र., इमारत / चाळ, रस्ता, खूण',
                              'फ़्लैट / मकान क्र., इमारत, रोड, पहचान चिह्न'
                            )}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997] resize-y"
                          />
                          {fieldErrors.address && (
                            <p id="bva-address-error" role="alert" className="text-xs font-semibold text-rose-700">
                              {fieldErrors.address}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="bva-pincode"
                            className="block text-sm font-bold text-[#0A1B42]"
                          >
                            {tr('PIN Code', 'पिन कोड', 'पिन कोड')}
                          </label>
                          <input
                            id="bva-pincode"
                            data-testid="membership-pincode-input"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={draft.pinCode || ''}
                            onChange={(e) =>
                              updateDraftField('pinCode', e.target.value.replace(/\D+/g, '').slice(0, 6))
                            }
                            onFocus={() => handleFieldFocus('address')}
                            onBlur={handleFieldBlur}
                            placeholder="401303"
                            className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white font-mono text-base sm:text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                          />
                          {fieldErrors.pinCode && (
                            <p role="alert" className="text-xs font-semibold text-rose-700">
                              {fieldErrors.pinCode}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 4e. Honest Address & Locality-Assisted Suggested Municipal Wards */}
                      {wardSuggestions && (
                        <div
                          data-testid="ward-suggestions-panel"
                          className="rounded-xl border border-[#073997]/20 bg-[#F7F9FC] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#10285D]">
                              <Sparkles className="w-3.5 h-3.5 text-[#073997] shrink-0" />
                              <span>
                                {tr(
                                  'Suggested Municipal Wards (Please Confirm)',
                                  'सुचवलेले महानगरपालिका प्रभाग (कृपया निश्चित करा)',
                                  'सुझाए गए महानगरपालिका वार्ड (कृपया पुष्टि करें)'
                                )}
                              </span>
                            </div>
                            {wardSuggestionBusy && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#073997]" />
                            )}
                          </div>

                          <p className="text-[11.5px] text-slate-600 leading-snug">
                            {currentLang === 'mr'
                              ? wardSuggestions.advisoryMr
                              : currentLang === 'hi'
                              ? wardSuggestions.advisoryHi
                              : wardSuggestions.advisoryEn}
                          </p>

                          {wardSuggestions.suggestions.length > 0 && (
                            <div className="space-y-2">
                              {wardSuggestions.suggestions.map((cand) => {
                                const isConfirmed = draft.residentialWardId === cand.wardId;
                                return (
                                  <div
                                    key={cand.wardId}
                                    data-testid={`ward-suggestion-${cand.wardNumber}`}
                                    className={`rounded-lg border p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                                      isConfirmed
                                        ? 'bg-emerald-50/90 border-emerald-300'
                                        : 'bg-white border-slate-200'
                                    }`}
                                  >
                                    <div className="space-y-0.5 min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-mono text-xs font-extrabold text-[#073997]">
                                          {formatWardCardDisplay(cand.wardNumber, currentLang, cand.jurisdiction)}
                                        </span>
                                        <span className="text-xs font-bold text-[#0A1B42] font-marathi">
                                          — {getLocalizedWardName(cand, currentLang)}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-slate-600 leading-snug">
                                        {currentLang === 'mr'
                                          ? cand.explanationMr
                                          : currentLang === 'hi'
                                          ? cand.explanationHi
                                          : cand.explanationEn}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      data-testid={`confirm-suggested-ward-${cand.wardNumber}`}
                                      onClick={() => handleConfirmWardSelection(cand.wardId, cand.wardNumber)}
                                      className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                                        isConfirmed
                                          ? 'bg-emerald-700 text-white'
                                          : 'bg-[#073997] hover:bg-[#0A1B42] text-white'
                                      }`}
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>
                                        {isConfirmed
                                          ? tr('Confirmed', 'निश्चित केले', 'पुष्टि की गई')
                                          : tr('Confirm This Ward', 'हा प्रभाग निश्चित करा', 'इस वार्ड की पुष्टि करें')}
                                      </span>
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* 4f. COMPULSORY Municipal Ward Confirmation (Required · Displayed on Back of Card) */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="bva-residential-ward"
                            className="text-sm font-extrabold text-[#0A1B42] font-marathi"
                          >
                            {tr(
                              '7. Your Municipal Ward (Required)',
                              '७. आपला महानगरपालिका प्रभाग (आवश्यक)',
                              '7. आपका महानगरपालिका वार्ड (आवश्यक)'
                            )}
                          </label>
                          {draft.residentialWardNumber && (
                            <span
                              data-testid="confirmed-ward-badge"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {formatWardCardDisplay(
                                  draft.residentialWardNumber,
                                  currentLang,
                                  selectedJurisdictionId
                                )}
                              </span>
                            </span>
                          )}
                        </div>
                        <select
                          id="bva-residential-ward"
                          data-testid="membership-ward-select"
                          required
                          value={draft.residentialWardId || ''}
                          onFocus={() => handleFieldFocus('ward')}
                          onBlur={handleFieldBlur}
                          onChange={(e) => {
                            const selectedId = e.target.value;
                            const matched = verifiedWards.find((w) => w.wardId === selectedId);
                            handleConfirmWardSelection(
                              selectedId,
                              matched ? matched.wardNumber : null
                            );
                          }}
                          aria-invalid={Boolean(fieldErrors.residentialWard)}
                          aria-describedby={fieldErrors.residentialWard ? 'bva-ward-error' : undefined}
                          className={`w-full px-3.5 py-3 min-h-[48px] rounded-xl border bg-white text-base sm:text-sm font-semibold text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997] ${
                            fieldErrors.residentialWard ? 'border-rose-400' : 'border-slate-300'
                          }`}
                        >
                          <option value="">
                            {tr(
                              'Select and confirm your official VVCMC Municipal Ward',
                              'आपला अधिकृत VVCMC महानगरपालिका प्रभाग निवडा व निश्चित करा',
                              'अपना आधिकारिक VVCMC महानगरपालिका वार्ड चुनें और पुष्टि करें'
                            )}
                          </option>
                          {verifiedWards.map((w) => (
                            <option key={w.wardId} value={w.wardId}>
                              {currentLang === 'mr'
                                ? `प्रभाग क्र. ${w.wardNumber} — ${w.wardNameMr}`
                                : currentLang === 'hi'
                                ? `वार्ड संख्या ${w.wardNumber} — ${w.wardNameHi}`
                                : `Ward No. ${w.wardNumber} — ${w.wardNameEn}`}
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {tr(
                            'Your confirmed residential municipal ward is printed on the back of your card and stored independently of any referral code.',
                            'तुमचा निश्चित केलेला निवासी प्रभाग ओळखपत्राच्या मागील बाजूस छापला जातो आणि तो कोणत्याही संदर्भ कोडपासून स्वतंत्र जतन केला जातो.',
                            'आपका पुष्ट आवासीय वार्ड कार्ड के पीछे छपता है और किसी भी संदर्भ कोड से स्वतंत्र रूप से सहेजा जाता है।'
                          )}
                        </p>
                        {fieldErrors.residentialWard && (
                          <p id="bva-ward-error" role="alert" className="text-xs font-semibold text-rose-700">
                            {fieldErrors.residentialWard}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* SECTION C: HAVE A REFERRAL CODE? (OPTIONAL · BVA-XXXXX / BVA-XXXX / BVA-XXX) */}
                    <div className="pt-2 border-t border-slate-200/90 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="bva-referral-code"
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A1B42] font-marathi"
                        >
                          <Tag className="w-4 h-4 text-[#073997] shrink-0" />
                          <span>
                            {tr(
                              '8. Have a Referral Code? (Optional)',
                              '८. संदर्भ कोड आहे का? (ऐच्छिक)',
                              '8. क्या आपके पास संदर्भ कोड है? (वैकल्पिक)'
                            )}
                          </span>
                        </label>
                        {draft.referralCode && (
                          <button
                            type="button"
                            data-testid="clear-referral-code-btn"
                            onClick={() => {
                              updateDraftField('referralCode', '');
                              updateDraftField('referralConfirmed', false);
                              setReferralValidation(null);
                            }}
                            className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            {tr('Clear', 'काढा', 'हटाएं')}
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="bva-referral-code"
                          data-testid="membership-referral-input"
                          type="text"
                          maxLength={32}
                          value={draft.referralCode || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateDraftField('referralCode', val);
                            updateDraftField('referralConfirmed', false);
                            setReferralValidation(null);
                          }}
                          onBlur={() => {
                            if (draft.referralCode && draft.referralCode.trim()) {
                              void handleCheckReferralCode(draft.referralCode);
                            }
                          }}
                          placeholder="BVA-7K4M9 / BVA-7K4M / BVA-7K4"
                          className="flex-1 px-3.5 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-mono uppercase text-[#0A1B42] placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
                        />
                        <button
                          type="button"
                          data-testid="check-referral-code-btn"
                          disabled={referralChecking || !(draft.referralCode || '').trim()}
                          onClick={() => void handleCheckReferralCode(draft.referralCode || '')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[48px] rounded-xl border border-[#073997]/30 bg-[#F7F9FC] hover:bg-[#073997] hover:text-white disabled:opacity-50 text-[#073997] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {referralChecking ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Building2 className="w-4 h-4" />
                          )}
                          <span>{tr('Check Code', 'कोड तपासा', 'कोड जांचें')}</span>
                        </button>
                      </div>

                      {referralValidation && (
                        <div
                          data-testid="referral-validation-feedback"
                          className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-2 ${
                            referralValidation.valid
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-rose-50 border-rose-200 text-rose-900'
                          }`}
                        >
                          <div className="flex items-start gap-2 font-semibold">
                            {referralValidation.valid ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                            )}
                            <span>
                              {currentLang === 'mr'
                                ? referralValidation.messageMr
                                : currentLang === 'hi'
                                ? referralValidation.messageHi
                                : referralValidation.messageEn}
                            </span>
                          </div>

                          {referralValidation.valid && (
                            <label className="flex items-start gap-2.5 pt-1 border-t border-emerald-200/80 cursor-pointer">
                              <input
                                type="checkbox"
                                data-testid="confirm-referral-attribution-checkbox"
                                checked={Boolean(draft.referralConfirmed)}
                                onChange={(e) =>
                                  updateDraftField('referralConfirmed', e.target.checked)
                                }
                                className="mt-0.5 w-4 h-4 rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600 shrink-0 cursor-pointer"
                              />
                              <span className="text-[11.5px] font-medium text-emerald-950">
                                {tr(
                                  `Confirm attributing my enrollment to referral code ${referralValidation.normalizedCode}. (Does not change my residential Municipal Ward.)`,
                                  `माझी नोंदणी संदर्भ कोड ${referralValidation.normalizedCode} ला जोडण्यास संमती. (यामुळे माझा निवासी प्रभाग बदलत नाही.)`,
                                  `मेरा नामांकन संदर्भ कोड ${referralValidation.normalizedCode} से जोड़ने की पुष्टि करता/करती हूँ। (इससे मेरा आवासीय वार्ड नहीं बदलता।)`
                                )}
                              </span>
                            </label>
                          )}
                        </div>
                      )}

                      {fieldErrors.referralCode && (
                        <p role="alert" className="text-xs font-semibold text-rose-700">
                          {fieldErrors.referralCode}
                        </p>
                      )}

                      <p className="text-[11px] text-slate-500 leading-snug">
                        {tr(
                          'Leave blank for direct enrollment, or enter a BVA Member (BVA-XXXXX), Nagarsevak / Ward Representative (BVA-XXXXX), or Authorized Named Individual (BVA-XXX / BVA-XXXX) referral code.',
                          'थेट नोंदणीसाठी रिकामा ठेवा किंवा बविआ सदस्य (BVA-XXXXX), नगरसेवक / प्रभाग प्रतिनिधी (BVA-XXXXX) किंवा अधिकृत व्यक्तिनिहाय संदर्भ कोड (BVA-XXX / BVA-XXXX) प्रविष्ट करा.',
                          'सीधे नामांकन के लिए खाली छोड़ें या बविआ सदस्य (BVA-XXXXX), नगरसेवक / वार्ड प्रतिनिधि (BVA-XXXXX) या अधिकृत व्यक्तिगत संदर्भ कोड (BVA-XXX / BVA-XXXX) दर्ज करें।'
                        )}
                      </p>
                    </div>

                    {/* SECTION C2: OPTIONAL DEMOGRAPHIC PROFILE (NEVER SHOWN ON CARD OR PUBLIC QR — Collapsible on Mobile, Always Open on Desktop) */}
                    <ExpandableDisclosure
                      mobileOnly
                      testId="optional-profile-disclosure"
                      title={tr(
                        '9. Optional Profile Information',
                        '९. ऐच्छिक वैयक्तिक माहिती',
                        '9. वैकल्पिक प्रोफ़ाइल जानकारी'
                      )}
                      subtitle={tr(
                        'Gender & Mother Tongue — voluntary, never printed on card',
                        'लिंग व मातृभाषा — ऐच्छिक, ओळखपत्रावर छापली जात नाही',
                        'लिंग व मातृभाषा — वैकल्पिक, कार्ड पर नहीं छपती'
                      )}
                      badge={tr('Optional', 'ऐच्छिक', 'वैकल्पिक')}
                      className="md:border-0 md:rounded-none md:shadow-none md:bg-transparent"
                      contentClassName="p-4 md:p-0 md:pt-2 md:border-t md:border-slate-200/90"
                    >
                    <div
                      data-testid="optional-profile-section"
                      className="space-y-4"
                    >
                      <div className="space-y-1">
                        <p className="hidden md:block text-sm font-bold text-[#0A1B42]">
                          {tr(
                            '9. Optional Profile Information (Not Printed on Card)',
                            '९. ऐच्छिक वैयक्तिक माहिती (ओळखपत्रावर छापली जात नाही)',
                            '9. वैकल्पिक प्रोफ़ाइल जानकारी (कार्ड पर नहीं छपती)'
                          )}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {tr(
                            'Voluntary & private: Used only for privacy-protected aggregate constituency statistics (minimum group thresholds apply). Never printed on your membership card, never shown on public QR verification, and never inferred automatically.',
                            'ऐच्छिक व गोपनीय: केवळ गोपनीयता-सुरक्षित एकत्रित सांख्यिकीसाठी वापरली जाते. तुमच्या ओळखपत्रावर किंवा सार्वजनिक QR पडताळणीवर कधीही दाखवली जात नाही.',
                            'वैकल्पिक एवं गोपनीय: केवल गोपनीयता-सुरक्षित समेकित सांख्यिकी के लिए उपयोग की जाती है। आपके कार्ड या सार्वजनिक QR सत्यापन पर कभी नहीं दिखाई जाती।'
                          )}
                        </p>
                      </div>

                      {/* Optional Gender */}
                      <fieldset className="space-y-2">
                        <legend className="text-xs font-bold text-[#0A1B42]">
                          {tr('Gender (Optional)', 'लिंग (ऐच्छिक)', 'लिंग (वैकल्पिक)')}
                        </legend>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {GENDER_OPTIONS.map((opt) => {
                            const selected = draft.gender === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                data-testid={`draft-gender-${opt.value}`}
                                aria-pressed={selected}
                                onClick={() => {
                                  const nextVal: GenderCode | '' = selected ? '' : opt.value;
                                  updateDraftField('gender', nextVal);
                                  if (nextVal !== 'self_describe') {
                                    updateDraftField('genderSelfDescribe', '');
                                  }
                                }}
                                className={`min-h-[40px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#073997] border-[#073997] text-white'
                                    : 'bg-[#FAF9F5] border-slate-300 text-[#0A1B42] hover:bg-slate-100'
                                }`}
                              >
                                {opt[currentLang]}
                              </button>
                            );
                          })}
                        </div>
                        {draft.gender === 'self_describe' && (
                          <div className="pt-1">
                            <input
                              type="text"
                              data-testid="draft-gender-self-describe"
                              value={draft.genderSelfDescribe || ''}
                              maxLength={FIELD_LIMITS.selfDescribeMax}
                              onChange={(e) =>
                                updateDraftField('genderSelfDescribe', e.target.value)
                              }
                              placeholder={tr(
                                'Self-describe (optional)',
                                'स्वतः नमूद करा (ऐच्छिक)',
                                'स्वयं बताएं (वैकल्पिक)'
                              )}
                              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]"
                            />
                          </div>
                        )}
                        {fieldErrors.gender && (
                          <p role="alert" className="text-xs font-semibold text-rose-700">
                            {fieldErrors.gender}
                          </p>
                        )}
                      </fieldset>

                      {/* Optional Searchable Mother Tongue Dropdown (kept separate from Website / Card Language) */}
                      <div className="space-y-1.5 relative">
                        <label
                          htmlFor="bva-mother-tongue-search"
                          className="block text-xs font-bold text-[#0A1B42]"
                        >
                          {tr(
                            'Mother Tongue (Optional — separate from website & card language)',
                            'मातृभाषा (ऐच्छिक — संकेतस्थळ व ओळखपत्राच्या भाषेपेक्षा स्वतंत्र)',
                            'मातृभाषा (वैकल्पिक — वेबसाइट और कार्ड भाषा से अलग)'
                          )}
                        </label>
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="bva-mother-tongue-search"
                            data-testid="draft-mother-tongue-search"
                            type="text"
                            value={
                              motherTongueDropdownOpen
                                ? motherTongueSearch
                                : draft.motherTongue
                                  ? MOTHER_TONGUE_OPTIONS.find((o) => o.value === draft.motherTongue)?.[
                                      currentLang
                                    ] || ''
                                  : motherTongueSearch
                            }
                            onFocus={() => setMotherTongueDropdownOpen(true)}
                            onChange={(e) => {
                              setMotherTongueSearch(e.target.value);
                              setMotherTongueDropdownOpen(true);
                            }}
                            placeholder={tr(
                              'Search mother tongue (e.g. Marathi, Hindi, Gujarati, Urdu…)',
                              'मातृभाषा शोधा (उदा. मराठी, हिंदी, गुजराती, उर्दू…)',
                              'मातृभाषा खोजें (जैसे मराठी, हिन्दी, गुजराती, उर्दू…)'
                            )}
                            className="w-full min-h-[42px] pl-9 pr-16 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]"
                            autoComplete="off"
                          />
                          {draft.motherTongue && (
                            <button
                              type="button"
                              onClick={() => {
                                updateDraftField('motherTongue', '');
                                updateDraftField('motherTongueOther', '');
                                setMotherTongueSearch('');
                                setMotherTongueDropdownOpen(false);
                              }}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-bold text-slate-600 hover:text-rose-700 cursor-pointer"
                            >
                              {tr('Clear', 'पुसा', 'हटाएं')}
                            </button>
                          )}
                        </div>

                        {motherTongueDropdownOpen && (
                          <div
                            role="listbox"
                            data-testid="draft-mother-tongue-listbox"
                            className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-300 bg-white shadow-lg divide-y divide-slate-100"
                          >
                            {MOTHER_TONGUE_OPTIONS.filter((opt) => {
                              const q = motherTongueSearch.trim().toLowerCase();
                              if (!q) return true;
                              return (
                                opt.en.toLowerCase().includes(q) ||
                                opt.mr.toLowerCase().includes(q) ||
                                opt.hi.toLowerCase().includes(q) ||
                                opt.value.includes(q)
                              );
                            }).map((opt) => {
                              const selected = draft.motherTongue === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  role="option"
                                  aria-selected={selected}
                                  data-testid={`draft-mother-tongue-${opt.value}`}
                                  onClick={() => {
                                    updateDraftField('motherTongue', opt.value as MotherTongueCode);
                                    if (opt.value !== 'other') {
                                      updateDraftField('motherTongueOther', '');
                                    }
                                    setMotherTongueSearch('');
                                    setMotherTongueDropdownOpen(false);
                                  }}
                                  className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                                    selected
                                      ? 'bg-[#073997] text-white'
                                      : 'text-[#0A1B42] hover:bg-slate-50'
                                  }`}
                                >
                                  <span>{opt[currentLang]}</span>
                                  {opt.en !== opt[currentLang] && (
                                    <span
                                      className={`text-[11px] ${selected ? 'text-blue-100' : 'text-slate-400'}`}
                                    >
                                      {opt.en}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {draft.motherTongue === 'other' && (
                          <div className="pt-1">
                            <input
                              type="text"
                              data-testid="draft-mother-tongue-other"
                              value={draft.motherTongueOther || ''}
                              maxLength={FIELD_LIMITS.motherTongueOtherMax}
                              onChange={(e) =>
                                updateDraftField('motherTongueOther', e.target.value)
                              }
                              placeholder={tr(
                                'Specify your mother tongue',
                                'तुमची मातृभाषा नमूद करा',
                                'अपनी मातृभाषा लिखें'
                              )}
                              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    </ExpandableDisclosure>

                    {/* SECTION D: CARD LANGUAGE & CONSENT */}
                    <fieldset className="pt-2 border-t border-slate-200/90 space-y-2">
                      <legend className="text-sm font-bold text-[#0A1B42]">
                        {tr('10. Card Language', '१०. ओळखपत्राची भाषा', '10. कार्ड की भाषा')}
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

                    {/* Clear Membership & Privacy-Protected Card Consent (No Google Account Linking) */}
                    <div className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-4 space-y-3">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {tr(
                          'Public card & privacy notice: Scanning the QR code on the front of your card or looking up your membership number displays only your front-of-card details (photograph, name, BVA-XXXXX code, Station/Town, and issue date). Your date of birth and residential address on the reverse remain protected and require verifying your registered mobile number to unlock. Your mobile number is never displayed on the card or returned publicly. This is voluntary party membership enrolment and is not an Aadhaar, voter, or government identity verification document.',
                          'सार्वजनिक ओळखपत्र व गोपनीयता सूचना: ओळखपत्राच्या समोरील बाजूचा QR कोड स्कॅन केल्यास किंवा सदस्य क्रमांक तपासल्यास फक्त समोरील तपशील (छायाचित्र, नाव, BVA-XXXXX क्रमांक, स्थानक/शहर व जारी तारीख) दिसतात. मागील बाजूवरील जन्मतारीख व पत्ता सुरक्षित राहतात आणि नोंदणीकृत मोबाईल पडताळणीनंतरच दिसतात. तुमचा मोबाईल क्रमांक कधीही ओळखपत्रावर किंवा सार्वजनिकरित्या दाखवला जात नाही. ही स्वेच्छा पक्ष सदस्य नोंदणी आहे; हा आधार, मतदार किंवा शासकीय ओळख पडताळणीचा पुरावा नाही.',
                          'सार्वजनिक कार्ड व गोपनीयता सूचना: कार्ड के सामने का QR कोड स्कैन करने या सदस्य क्रमांक जांचने पर केवल सामने के विवरण (फोटो, नाम, BVA-XXXXX क्रमांक, स्टेशन/शहर और जारी तिथि) दिखते हैं। पीछे की जन्म तिथि और पता सुरक्षित रहते हैं और पंजीकृत मोबाइल नंबर सत्यापन के बाद ही दिखते हैं। आपका मोबाइल नंबर कभी भी कार्ड पर या सार्वजनिक रूप से नहीं दिखाया जाता। यह स्वैच्छिक पार्टी सदस्यता नामांकन है, कोई आधार, मतदाता या सरकारी पहचान सत्यापन नहीं।'
                        )}
                      </p>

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
                        !isOnline ||
                        recordState === 'saving' ||
                        Boolean(backendHealth && !backendHealth.available)
                      }
                      className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[52px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-sm sm:text-base font-extrabold font-marathi transition-colors cursor-pointer shadow-sm"
                    >
                      {!isOnline ? (
                        <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                      ) : (
                        recordState === 'saving' && (
                          <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                        )
                      )}
                      <span>
                        {!isOnline
                          ? offlineCopy.membershipCtaDisabled
                          : recordState === 'saving'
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

              {/* RIGHT COLUMN (~45%): Sticky Live Card Preview Stage (Desktop — releases naturally at bottom of section) */}
              <div
                data-testid="desktop-sticky-card-stage"
                className="hidden lg:block lg:sticky lg:top-24 self-start space-y-4"
              >
                <div
                  className={`rounded-2xl border bg-white p-5 shadow-[0_10px_32px_rgba(10,27,66,0.06)] space-y-4 transition-colors duration-200 ${
                    isFormFocused
                      ? 'border-[#D4A000]/75 ring-1 ring-[#D4A000]/35'
                      : 'border-slate-200'
                  }`}
                >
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
                      'Scan the unique QR code on the front of a BVA card, upload a card photo/screenshot, or enter your Membership Number (BVA-XXXXX) or registered 10-digit Mobile Number.',
                      'बविआ ओळखपत्राच्या समोरील अद्वितीय QR कोड स्कॅन करा, ओळखपत्राचा फोटो/स्क्रीनशॉट अपलोड करा किंवा तुमचा सदस्य क्रमांक (BVA-XXXXX) अथवा नोंदणीकृत १०-अंकी मोबाईल क्रमांक प्रविष्ट करा.',
                      'बविआ कार्ड के सामने स्थित अद्वितीय QR कोड स्कैन करें, कार्ड का फोटो/स्क्रीनशॉट अपलोड करें, या अपना सदस्य क्रमांक (BVA-XXXXX) अथवा पंजीकृत 10-अंकीय मोबाइल नंबर दर्ज करें।'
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

              {/* Offline Saved Cards Wallet (Public Card Face Only — Instant Access Even Without Internet) */}
              {offlineCachedCards.length > 0 && (
                <div
                  data-testid="offline-saved-cards-bar"
                  className="rounded-xl border border-[#DCE3EE] bg-[#FAF9F5] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#0A1B42] font-marathi">
                      {tr(
                        'Saved on this device (available offline)',
                        'या डिव्हाइसवर जतन केलेली ओळखपत्रे (ऑफलाइन उपलब्ध)',
                        'इस डिवाइस पर सहेजे गए कार्ड (ऑफ़लाइन उपलब्ध)'
                      )}
                    </p>
                    <span className="text-[11px] font-mono text-[#526075] tabular-nums">
                      {offlineCachedCards.length}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {offlineCachedCards.map((card) => (
                      <div
                        key={card.membershipCode}
                        className="inline-flex items-center rounded-lg border border-[#DCE3EE] bg-white overflow-hidden shadow-2xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setLookupInput(card.membershipCode);
                            setLookupMatches([card]);
                            setLookupRecord(card);
                            setLookupDisplayLang(card.cardLanguage);
                            setLookupSide('front');
                            setLookupStatus('found');
                            setScannerExpanded(false);
                          }}
                          className="px-3 py-2 min-h-[40px] text-left hover:bg-[#FEFCE8] transition-colors cursor-pointer"
                        >
                          <span className="block text-xs font-extrabold text-[#0A1B42] leading-tight">
                            {card.fullName}
                          </span>
                          <span className="block text-[10.5px] font-mono font-semibold text-[#073997] leading-tight mt-0.5">
                            {card.membershipCode}
                          </span>
                        </button>
                        {isOnline && (
                          <button
                            type="button"
                            onClick={() => {
                              if (typeof window === 'undefined' || !isOnline) return;
                              const next = removeCardFromOfflineCache(
                                window.localStorage,
                                card.membershipCode
                              );
                              setOfflineCachedCards(next);
                            }}
                            aria-label={`Remove ${card.membershipCode} from offline storage`}
                            className="px-2 min-h-[40px] border-l border-[#E2E8F0] text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Integrated Front-Card QR Scanner (auto-closes smoothly once a saved card is located) */}
              {scannerExpanded && (
                <BvaQrScannerPanel
                  currentLang={currentLang}
                  isOnline={isOnline}
                  prefersReducedMotion={prefersReducedMotion}
                  lookupStatus={
                    lookupStatus === 'revoked' || lookupStatus === 'inactive'
                      ? 'not-found'
                      : lookupStatus
                  }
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

              {/* Direct Membership Number or Registered Mobile Number Entry */}
              <div className="space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void executeLookup(lookupInput);
                  }}
                  className="flex flex-col sm:flex-row gap-2.5 sm:gap-3"
                >
                  <div className="flex-1">
                    <label htmlFor="bva-lookup-code" className="sr-only">
                      {tr(
                        'Enter Membership Number or 10-digit Mobile Number',
                        'सदस्य क्रमांक किंवा १०-अंकी मोबाईल क्रमांक प्रविष्ट करा',
                        'सदस्य क्रमांक या 10-अंकीय मोबाइल नंबर दर्ज करें'
                      )}
                    </label>
                    <input
                      ref={lookupInputRef}
                      id="bva-lookup-code"
                      data-testid="membership-lookup-input"
                      type="text"
                      value={lookupInput}
                      onChange={(e) => setLookupInput(e.target.value)}
                      placeholder={tr(
                        'BVA-XXXXX or 10-digit Mobile Number',
                        'BVA-XXXXX किंवा १०-अंकी मोबाईल क्रमांक',
                        'BVA-XXXXX या 10-अंकीय मोबाइल नंबर'
                      )}
                      autoCapitalize="characters"
                      spellCheck={false}
                      className="w-full px-4 py-3 min-h-[48px] rounded-xl border border-slate-300 bg-white font-mono text-base sm:text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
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
                <p className="text-[11px] sm:text-xs text-slate-500">
                  {tr(
                    'Tip: You can retrieve your card using either your Membership ID (e.g. BVA-7K4M9) or the 10-digit mobile number used at registration.',
                    'टीप: तुम्ही तुमचा सदस्य क्रमांक (उदा. BVA-7K4M9) किंवा नोंदणीवेळी दिलेला १०-अंकी मोबाईल क्रमांक वापरून ओळखपत्र पाहू शकता.',
                    'सुझाव: आप अपना सदस्य क्रमांक (उदा. BVA-7K4M9) या पंजीकरण के समय दिए गए 10-अंकीय मोबाइल नंबर से अपना कार्ड देख सकते हैं।'
                  )}
                </p>
              </div>

              {/* Back Navigation Bar for Direct QR Verification & Lookup Inspection */}
              {lookupStatus !== 'idle' && (
                <div className="flex items-center justify-between gap-2 pb-1">
                  <button
                    type="button"
                    data-testid="qr-verification-back-btn"
                    onClick={() => {
                      const hasCardQuery =
                        typeof window !== 'undefined' &&
                        (window.location.search.includes('card=') ||
                          window.location.hash.includes('card='));
                      if (
                        hasCardQuery &&
                        typeof window !== 'undefined' &&
                        window.history.length > 1 &&
                        document.referrer &&
                        document.referrer.startsWith(window.location.origin)
                      ) {
                        window.history.back();
                        return;
                      }
                      setLookupStatus('idle');
                      setLookupRecord(null);
                      setLookupMatches([]);
                      setLookupModeUsed(null);
                      setLookupErrorMessage('');
                      setLookupInput('');
                      setShowUnlockPanel(false);
                      if (typeof window !== 'undefined' && hasCardQuery) {
                        window.history.replaceState(null, '', '/#bva-membership');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0A1B42] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {tr(
                        'Back to Verification Lookup',
                        'पडताळणी शोधावर परत जा',
                        'सत्यापन खोज पर वापस जाएं'
                      )}
                    </span>
                  </button>
                  <span className="text-[11px] font-mono text-slate-500">
                    {lookupModeUsed === 'mobile'
                      ? tr('Mobile Number Lookup', 'मोबाईल क्रमांक शोध', 'मोबाइल नंबर खोज')
                      : tr('Public QR Verification', 'सार्वजनिक QR पडताळणी', 'सार्वजनिक QR सत्यापन')}
                  </span>
                </div>
              )}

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
                            'Valid Membership Card Verified',
                            'वैध सदस्य ओळखपत्र सत्यापित',
                            'मान्य सदस्य पहचान पत्र सत्यापित'
                          )}
                        </p>
                        <p className="text-xs text-emerald-800">
                          {tr(
                            'Public front-of-card details verified. Private details (DOB, address, mobile, gender, mother tongue) are never exposed on public QR scans.',
                            'सार्वजनिक तपशील सत्यापित झाले. वैयक्तिक माहिती (जन्मतारीख, पत्ता, मोबाईल, लिंग, मातृभाषा) सार्वजनिक QR स्कॅनवर कधीही दाखवली जात नाही.',
                            'सार्वजनिक विवरण सत्यापित हो गए। निजी जानकारी (जन्म तिथि, पता, मोबाइल, लिंग, मातृभाषा) सार्वजनिक QR स्कैन पर कभी नहीं दिखाई जाती।'
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>
                        {tr(
                          'Status: Valid & Active',
                          'स्थिती: वैध व सक्रिय',
                          'स्थिति: मान्य एवं सक्रिय'
                        )}
                      </span>
                    </span>
                  </div>
                )}
                {lookupStatus === 'revoked' && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-rose-900 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold">
                        {tr(
                          'Status: Revoked Membership Card',
                          'स्थिती: रद्द केलेले सदस्य ओळखपत्र',
                          'स्थिति: निरस्त सदस्य पहचान पत्र'
                        )}
                      </p>
                      <p className="text-xs text-rose-800 leading-relaxed">
                        {tr(
                          'This membership card or QR code has been revoked by BVA administration and is no longer valid for verification or event check-in.',
                          'हे सदस्य ओळखपत्र किंवा QR कोड बविआ व्यवस्थापनाकडून रद्द करण्यात आला आहे आणि पडताळणीसाठी वैध नाही.',
                          'यह सदस्य पहचान पत्र या QR कोड बविआ प्रशासन द्वारा निरस्त कर दिया गया है और अब मान्य नहीं है।'
                        )}
                      </p>
                    </div>
                  </div>
                )}
                {lookupStatus === 'inactive' && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-900 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold">
                        {tr(
                          'Status: Inactive Membership Record',
                          'स्थिती: निष्क्रिय सदस्यत्व नोंद',
                          'स्थिति: निष्क्रिय सदस्यता अभिलेख'
                        )}
                      </p>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        {tr(
                          'This membership record is currently inactive or cancelled. Contact BVA Member Support if you believe this is an error.',
                          'ही सदस्यत्व नोंद सध्या निष्क्रिय किंवा रद्द आहे. काही शंका असल्यास बविआ सदस्य सहाय्याशी संपर्क साधा.',
                          'यह सदस्यता अभिलेख वर्तमान में निष्क्रिय या रद्द है। यदि यह त्रुटि है तो बविआ सदस्य सहायता से संपर्क करें।'
                        )}
                      </p>
                    </div>
                  </div>
                )}
                {lookupStatus === 'not-found' && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-900 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                      <div className="space-y-1">
                        <p className="text-sm font-extrabold">
                          {tr(
                            'Status: Invalid / Membership Not Found',
                            'स्थिती: अवैध / सदस्यत्व नोंद सापडली नाही',
                            'स्थिति: अमान्य / सदस्यता अभिलेख नहीं मिला'
                          )}
                        </p>
                        <p className="text-xs text-rose-800 leading-relaxed">
                          {lookupModeUsed === 'mobile'
                            ? tr(
                                'No active saved membership card matches this 10-digit mobile number. Please double-check the number or register once under Become a BVA Member.',
                                'या १०-अंकी मोबाईल क्रमांकाशी जुळणारे कोणतेही सक्रिय सदस्य ओळखपत्र सापडले नाही. कृपया क्रमांक पुन्हा तपासा किंवा सदस्य व्हा टॅबवर नोंदणी करा.',
                                'इस 10-अंकीय मोबाइल नंबर से मेल खाने वाला कोई सक्रिय सदस्य कार्ड नहीं मिला। कृपया नंबर दोबारा जांचें या सदस्य बनें टैब पर पंजीकरण करें।'
                              )
                            : tr(
                                'No saved membership record matches this membership number or mobile number. Enter a valid BVA-XXXXX code or 10-digit registered mobile number, or register under Become a BVA Member.',
                                'या सदस्य क्रमांकाशी किंवा मोबाईल क्रमांकाशी जुळणारी कोणतीही जतन नोंद सापडली नाही. कृपया वैध BVA-XXXXX क्रमांक किंवा नोंदणीकृत १०-अंकी मोबाईल क्रमांक प्रविष्ट करा, किंवा सदस्य व्हा टॅबवर नोंदणी करा.',
                                'इस सदस्य क्रमांक या मोबाइल नंबर से मेल खाने वाला कोई सहेजा गया अभिलेख नहीं मिला। कृपया मान्य BVA-XXXXX कोड या पंजीकृत 10-अंकीय मोबाइल नंबर दर्ज करें, या सदस्य बनें टैब पर पंजीकरण करें।'
                              )}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pl-6">
                      <button
                        type="button"
                        onClick={() => setActiveTab('register')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#073997] hover:bg-[#0A1B42] text-white text-xs font-bold cursor-pointer"
                      >
                        <span>{tabLabels.register}</span>
                      </button>
                    </div>
                  </div>
                )}
                {lookupStatus === 'error' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 flex items-start gap-2.5">
                    {!isOnline ? (
                      <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-extrabold font-marathi">
                        {!isOnline
                          ? offlineCopy.membershipTitle
                          : tr(
                              'Service Temporarily Unavailable',
                              'सेवा तात्पुरती अनुपलब्ध आहे',
                              'सेवा अस्थायी रूप से अनुपलब्ध है'
                            )}
                      </p>
                      <p className="text-xs text-amber-800 font-marathi">
                        {!isOnline
                          ? offlineCopy.membershipSubtitle
                          : lookupErrorMessage ||
                            tr(
                              'We could not retrieve the membership record right now. Please try again in a moment.',
                              'सध्या सदस्यत्व नोंद मिळवता आली नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
                              'अभी सदस्यता अभिलेख प्राप्त नहीं हो सका। कृपया थोड़ी देर बाद पुनः प्रयास करें।'
                            )}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Multiple Cards Matched on Same Family Mobile Number — Clean Card Selector */}
              {lookupStatus === 'found' && lookupMatches.length > 1 && (
                <div
                  data-testid="mobile-lookup-matches"
                  className="rounded-xl border border-[#073997]/20 bg-[#F7F9FC] p-3.5 sm:p-4 space-y-2.5"
                >
                  <p className="text-xs font-extrabold text-[#0A1B42]">
                    {tr(
                      `${lookupMatches.length} saved membership cards found for this mobile number — choose a card to view:`,
                      `या मोबाईल क्रमांकावर ${lookupMatches.length} सदस्य ओळखपत्रे आढळली — पाहण्यासाठी कार्ड निवडा:`,
                      `इस मोबाइल नंबर पर ${lookupMatches.length} सदस्य कार्ड मिले — देखने के लिए कार्ड चुनें:`
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {lookupMatches.map((item) => {
                      const selected = lookupRecord?.membershipCode === item.membershipCode;
                      return (
                        <button
                          key={item.membershipCode}
                          type="button"
                          onClick={() => {
                            setLookupRecord(item);
                            setLookupDisplayLang(item.cardLanguage);
                            setLookupSide('front');
                            setShowUnlockPanel(false);
                            setUnlockError('');
                            setLookupSweepKey((k) => k + 1);
                          }}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#073997] bg-white shadow-xs ring-2 ring-[#073997]/15'
                              : 'border-slate-200 bg-white/70 hover:bg-white hover:border-slate-300'
                          }`}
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
                              {item.residentialWardNumber ? ` · Ward ${item.residentialWardNumber}` : ''}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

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

        {/* Mobile Full-Card Expand Modal */}
        {mobileExpandedModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tr('Expanded Membership Card Preview', 'मोठे ओळखपत्र पूर्वावलोकन', 'विस्तृत कार्ड पूर्वावलोकन')}
            data-testid="mobile-expanded-card-modal"
            onClick={() => setMobileExpandedModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#061333]/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#0A1B42] font-marathi">
                  {tr('Live BVA Card Preview (85.60 × 53.98 mm)', 'थेट बविआ ओळखपत्र पूर्वावलोकन', 'लाइव बविआ कार्ड पूर्वावलोकन')}
                </h3>
                <button
                  type="button"
                  data-testid="close-mobile-expanded-modal"
                  onClick={() => setMobileExpandedModalOpen(false)}
                  aria-label={tr('Close preview', 'बंद करा', 'बंद करें')}
                  className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0A1B42] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderSideSwitcher(regSide, handleManualSideSelect, 'modal-reg')}
              <MembershipCardPreview
                model={registrationCardModel}
                activeSide={regSide}
                focusedField={focusedField}
                isFormFocused={isFormFocused}
                prefersReducedMotion={prefersReducedMotion}
                issuanceSweepKey={issuanceSweepKey}
              />
            </div>
          </div>
        )}
      </motion.div>
    </section>
  );
};
