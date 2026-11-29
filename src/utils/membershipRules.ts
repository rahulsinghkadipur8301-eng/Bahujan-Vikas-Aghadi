export type CardLanguage = 'mr' | 'en' | 'hi';
export type CardSide = 'front' | 'back';
export type CardFocusField = 'photo' | 'fullName' | 'locality' | 'dateOfBirth' | 'address';
export type MembershipRecordState = 'draft' | 'saving' | 'saved' | 'error';

export const CARD_WIDTH_INCHES = 3.375;
export const CARD_HEIGHT_INCHES = 2.125;
export const CARD_PDF_WIDTH_PT = 243; // 3.375 * 72
export const CARD_PDF_HEIGHT_PT = 153; // 2.125 * 72
export const CARD_LOGICAL_WIDTH = 1080; // Exact 27:17 aspect ratio
export const CARD_LOGICAL_HEIGHT = 680;
export const CARD_EXPORT_PNG_WIDTH = 1620; // Exact 27:17 aspect ratio
export const CARD_EXPORT_PNG_HEIGHT = 1020;

export const PARTY_TAGLINE_MR = 'बहुजनांचा आवाज. विकासाचा ध्यास.';
export const APPA_REVERSE_LINE_MR = 'आम्ही अप्पांचे, अप्पा आमचे.';
export const REGION_LINE_MR = 'वसई · विरार · नालासोपारा · पालघर';
export const REGION_LINE_EN = 'Vasai · Virar · Nalasopara · Palghar';

export const MEMBERSHIP_TAB_LABELS: Record<
  CardLanguage,
  { register: string; lookup: string }
> = {
  en: {
    register: 'Become a BVA Member',
    lookup: 'My BVA Membership Card'
  },
  mr: {
    register: 'सदस्य व्हा',
    lookup: 'माझे सदस्य ओळखपत्र'
  },
  hi: {
    register: 'सदस्य बनें',
    lookup: 'मेरा सदस्य पहचान पत्र'
  }
};

export const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const MEMBERSHIP_CODE_REGEX = /^BVA-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/;

export const FIELD_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 64,
  localityMin: 2,
  localityMax: 54,
  addressMin: 8,
  addressMax: 180,
  maxPhotoBytes: 450 * 1024,
  maxUploadSourceBytes: 8 * 1024 * 1024
} as const;

export interface PhotoCropTransform {
  zoom: number; // 1.0 .. 2.4
  offsetX: number; // -50 .. +50 (%)
  offsetY: number; // -50 .. +50 (%)
}

export const DEFAULT_PHOTO_CROP: PhotoCropTransform = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0
};

export interface MembershipDraftInput {
  fullName: string;
  mobileNumber: string;
  dateOfBirth: string;
  locality: string;
  address: string;
  cardLanguage: CardLanguage;
  photoDataUrl: string;
  consentVoluntary: boolean;
  consentPublicCard: boolean;
}

export type MembershipRecordStatus = 'active';

/**
 * Deliberately public fields returned by unrestricted QR scans or membership-number lookup.
 * NEVER includes dateOfBirth, residential address, mobile number, Aadhaar, or internal IDs.
 */
export interface PublicMembershipCardRecord {
  membershipCode: string;
  fullName: string;
  locality: string;
  cardLanguage: CardLanguage;
  photoDataUrl: string;
  issuedAt: string;
  qrUrl: string;
  recordStatus: MembershipRecordStatus;
  accessLevel: 'public';
  hasLinkedGoogleAccount?: boolean;
}

/**
 * Protected personal card record returned ONLY immediately upon issuance or after
 * server-verified member access (registered mobile verification or linked Google sign-in).
 */
export interface PersonalMembershipCardRecord
  extends Omit<PublicMembershipCardRecord, 'accessLevel'> {
  accessLevel: 'personal';
  dateOfBirth: string;
  address: string;
}

export type SavedMembershipCardRecord =
  | PublicMembershipCardRecord
  | PersonalMembershipCardRecord;

export function isPersonalMembershipRecord(
  record: SavedMembershipCardRecord | null | undefined
): record is PersonalMembershipCardRecord {
  return Boolean(record && record.accessLevel === 'personal');
}

export interface MembershipCardLabels {
  partyPrimary: string;
  partySecondary: string;
  cardHeading: string;
  photoCaption: string;
  fullName: string;
  memberNumber: string;
  locality: string;
  issueDate: string;
  dateOfBirth: string;
  address: string;
  tagline: string;
  regionLine: string;
  appaLine: string;
  protectedReverseTitle: string;
  protectedReverseNote: string;
}

export interface MembershipCardModel {
  isIssued: boolean;
  hasPersonalAccess: boolean;
  recordStatus: 'draft' | MembershipRecordStatus;
  cardLanguage: CardLanguage;
  labels: MembershipCardLabels;
  fullName: string;
  membershipCode: string;
  locality: string;
  issueDateFormatted: string;
  dateOfBirthFormatted: string;
  address: string;
  photoDataUrl: string;
  qrUrl: string;
}

export type ValidationFieldKey =
  | 'photoDataUrl'
  | 'fullName'
  | 'mobileNumber'
  | 'dateOfBirth'
  | 'locality'
  | 'address'
  | 'cardLanguage'
  | 'consentVoluntary'
  | 'consentPublicCard';

export type MembershipValidationErrors = Partial<Record<ValidationFieldKey, string>>;

export function getCardLabels(lang: CardLanguage): MembershipCardLabels {
  if (lang === 'en') {
    return {
      partyPrimary: 'Bahujan Vikas Aaghadi',
      partySecondary: 'बहुजन विकास आघाडी',
      cardHeading: 'Membership Card',
      photoCaption: 'Member Photograph',
      fullName: 'Full Name',
      memberNumber: 'Member Number',
      locality: 'Locality',
      issueDate: 'Issue Date',
      dateOfBirth: 'Date of Birth',
      address: 'Address',
      tagline: PARTY_TAGLINE_MR,
      regionLine: REGION_LINE_EN,
      appaLine: APPA_REVERSE_LINE_MR,
      protectedReverseTitle: 'Personal Reverse Details Protected',
      protectedReverseNote:
        'Date of birth and residential address are hidden on public QR scans. Verify member access below to view the full card back.'
    };
  }
  if (lang === 'hi') {
    return {
      partyPrimary: 'बहुजन विकास आघाडी',
      partySecondary: 'Bahujan Vikas Aaghadi',
      cardHeading: 'सदस्य पहचान पत्र',
      photoCaption: 'सदस्य का छायाचित्र',
      fullName: 'पूरा नाम',
      memberNumber: 'सदस्य क्रमांक',
      locality: 'क्षेत्र / परिसर',
      issueDate: 'जारी करने की तिथि',
      dateOfBirth: 'जन्म तिथि',
      address: 'पता',
      tagline: PARTY_TAGLINE_MR,
      regionLine: REGION_LINE_MR,
      appaLine: APPA_REVERSE_LINE_MR,
      protectedReverseTitle: 'निजी विवरण सुरक्षित हैं',
      protectedReverseNote:
        'सार्वजनिक QR स्कैन पर जन्म तिथि और पता छिपा रहता है। पिछला भाग देखने के लिए नीचे सदस्य सत्यापन पूरा करें।'
    };
  }
  return {
    partyPrimary: 'बहुजन विकास आघाडी',
    partySecondary: 'Bahujan Vikas Aaghadi',
    cardHeading: 'सदस्य ओळखपत्र',
    photoCaption: 'सदस्याचे छायाचित्र',
    fullName: 'पूर्ण नाव',
    memberNumber: 'सदस्य क्रमांक',
    locality: 'परिसर',
    issueDate: 'जारी करण्याची तारीख',
    dateOfBirth: 'जन्मतारीख',
    address: 'पत्ता',
    tagline: PARTY_TAGLINE_MR,
    regionLine: REGION_LINE_MR,
    appaLine: APPA_REVERSE_LINE_MR,
    protectedReverseTitle: 'वैयक्तिक तपशील सुरक्षित आहेत',
    protectedReverseNote:
      'सार्वजनिक QR स्कॅनवर जन्मतारीख व पत्ता दाखवला जात नाही. संपूर्ण मागील बाजू पाहण्यासाठी खाली सदस्य पडताळणी करा.'
  };
}

/**
 * Normalizes harmless whitespace, case, and grouping separators on a pasted membership code
 * without altering the underlying Crockford Base32 identifier.
 */
export function normalizeMembershipCode(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s\u2010-\u2015_]+/g, '');
  if (!cleaned) return '';

  const withoutPrefix = cleaned.startsWith('BVA') ? cleaned.slice(3) : cleaned;
  const alnum = withoutPrefix.replace(/[^0-9A-Z]/g, '');
  if (alnum.length !== 20) {
    return cleaned;
  }
  // Verify every character is strictly inside Crockford Base32 alphabet (do not silently remap I/L/O/U into another ID)
  for (let i = 0; i < alnum.length; i++) {
    if (!CROCKFORD_ALPHABET.includes(alnum[i])) {
      return cleaned;
    }
  }
  return `BVA-${alnum.slice(0, 5)}-${alnum.slice(5, 10)}-${alnum.slice(10, 15)}-${alnum.slice(15, 20)}`;
}

export function isValidMembershipCode(code: string): boolean {
  return MEMBERSHIP_CODE_REGEX.test(code);
}

/**
 * Normalizes Indian mobile digits for format checking only (does NOT verify ownership).
 */
export function normalizeMobileDigits(raw: string): string {
  const digits = (raw || '').replace(/\D+/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobileFormat(raw: string): boolean {
  const digits = normalizeMobileDigits(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

/**
 * Parses strictly formatted YYYY-MM-DD calendar dates without ever producing Invalid Date.
 */
export function parseIsoCalendarDate(
  raw: string
): { year: number; month: number; day: number } | null {
  const trimmed = (raw || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(probe.getTime()) ||
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/**
 * Formats DOB (YYYY-MM-DD) or server-issued ISO timestamp (Asia/Kolkata IST) cleanly in the selected card language.
 * Returns empty string for empty or partial input — never returns "Invalid Date".
 */
export function formatCardDate(
  value: string,
  lang: CardLanguage,
  options?: { isServerTimestamp?: boolean }
): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';

  const locale = lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';

  if (options?.isServerTimestamp) {
    const dt = new Date(trimmed);
    if (Number.isNaN(dt.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata'
      }).format(dt);
    } catch {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dt.getUTCDate()).padStart(2, '0');
      return `${d}/${m}/${y}`;
    }
  }

  const parts = parseIsoCalendarDate(trimmed);
  if (!parts) return '';
  const utcMidday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC'
    }).format(utcMidday);
  } catch {
    return `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}`;
  }
}

export function sanitizeCardText(raw: string): string {
  return (raw || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function isAcceptablePublicOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1') {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function buildPublicMembershipQrUrl(
  publicOrigin: string,
  membershipCode: string
): string {
  const cleanOrigin = (publicOrigin || '').trim().replace(/\/+$/, '');
  if (!isAcceptablePublicOrigin(cleanOrigin)) {
    throw new Error('PUBLIC_SITE_ORIGIN must be a valid non-localhost http(s) origin');
  }
  const normalized = normalizeMembershipCode(membershipCode);
  if (!isValidMembershipCode(normalized)) {
    throw new Error('Invalid membership code for QR URL');
  }
  return `${cleanOrigin}/?card=${encodeURIComponent(normalized)}#bva-membership`;
}

/**
 * Extracts a membership lookup code from either:
 * - "/?card=BVA-XXXXX-...#bva-membership"
 * - "/#bva-membership?card=BVA-XXXXX-..."
 */
export function extractCardCodeFromLocation(search: string, hash: string): string | null {
  try {
    if (search) {
      const qs = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
      const fromSearch = qs.get('card');
      if (fromSearch && fromSearch.trim()) {
        return fromSearch.trim();
      }
    }
    if (hash && hash.includes('?')) {
      const hashQuery = hash.slice(hash.indexOf('?') + 1);
      const qs = new URLSearchParams(hashQuery);
      const fromHash = qs.get('card');
      if (fromHash && fromHash.trim()) {
        return fromHash.trim();
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Validates draft membership data against printable layout limits and consent rules.
 */
export function validateMembershipDraft(
  input: MembershipDraftInput,
  uiLang: CardLanguage = 'en',
  now: Date = new Date()
): { valid: boolean; errors: MembershipValidationErrors } {
  const errors: MembershipValidationErrors = {};
  const msg = (en: string, mr: string, hi: string) =>
    uiLang === 'mr' ? mr : uiLang === 'hi' ? hi : en;

  const fullName = sanitizeCardText(input.fullName);
  const locality = sanitizeCardText(input.locality);
  const address = sanitizeCardText(input.address);
  const mobile = (input.mobileNumber || '').trim();
  const dob = (input.dateOfBirth || '').trim();

  if (!input.photoDataUrl || !input.photoDataUrl.startsWith('data:image/')) {
    errors.photoDataUrl = msg(
      'Please upload a clear member photograph.',
      'कृपया सदस्याचे स्पष्ट छायाचित्र अपलोड करा.',
      'कृपया सदस्य का स्पष्ट छायाचित्र अपलोड करें।'
    );
  }

  if (fullName.length < FIELD_LIMITS.fullNameMin) {
    errors.fullName = msg(
      'Enter your full name (at least 2 characters).',
      'कृपया तुमचे पूर्ण नाव प्रविष्ट करा (किमान २ अक्षरे).',
      'कृपया अपना पूरा नाम दर्ज करें (कम से कम 2 अक्षर)।'
    );
  } else if (fullName.length > FIELD_LIMITS.fullNameMax) {
    errors.fullName = msg(
      `Full name must fit within ${FIELD_LIMITS.fullNameMax} characters for clear printing.`,
      `स्पष्ट छपाईसाठी पूर्ण नाव जास्तीत जास्त ${FIELD_LIMITS.fullNameMax} अक्षरांत असावे.`,
      `स्पष्ट छपाई के लिए पूरा नाम अधिकतम ${FIELD_LIMITS.fullNameMax} अक्षरों में होना चाहिए।`
    );
  }

  if (!mobile) {
    errors.mobileNumber = msg(
      'Enter a 10-digit mobile number for internal party contact.',
      'अंतर्गत संपर्कासाठी १०-अंकी मोबाईल क्रमांक प्रविष्ट करा.',
      'आंतरिक संपर्क के लिए 10-अंकीय मोबाइल नंबर दर्ज करें।'
    );
  } else if (!isValidIndianMobileFormat(mobile)) {
    errors.mobileNumber = msg(
      'Enter a valid 10-digit Indian mobile number (format check only).',
      'वैध १०-अंकी भारतीय मोबाईल क्रमांक प्रविष्ट करा.',
      'मान्य 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें।'
    );
  }

  const parsedDob = parseIsoCalendarDate(dob);
  if (!dob) {
    errors.dateOfBirth = msg(
      'Select your date of birth.',
      'कृपया तुमची जन्मतारीख निवडा.',
      'कृपया अपनी जन्म तिथि चुनें।'
    );
  } else if (!parsedDob) {
    errors.dateOfBirth = msg(
      'Enter a valid calendar date of birth.',
      'कृपया वैध जन्मतारीख प्रविष्ट करा.',
      'कृपया मान्य जन्म तिथि दर्ज करें।'
    );
  } else {
    const dobUtc = Date.UTC(parsedDob.year, parsedDob.month - 1, parsedDob.day);
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    if (dobUtc > todayUtc) {
      errors.dateOfBirth = msg(
        'Date of birth cannot be in the future.',
        'जन्मतारीख भविष्यातील असू शकत नाही.',
        'जन्म तिथि भविष्य की नहीं हो सकती।'
      );
    } else if (parsedDob.year < 1905) {
      errors.dateOfBirth = msg(
        'Please check the birth year entered.',
        'कृपया प्रविष्ट केलेले जन्मवर्ष तपासा.',
        'कृपया दर्ज जन्म वर्ष जांचें।'
      );
    }
  }

  if (locality.length < FIELD_LIMITS.localityMin) {
    errors.locality = msg(
      'Enter your locality or ward area.',
      'कृपया तुमचा परिसर किंवा प्रभाग भाग प्रविष्ट करा.',
      'कृपया अपना क्षेत्र या वार्ड परिसर दर्ज करें।'
    );
  } else if (locality.length > FIELD_LIMITS.localityMax) {
    errors.locality = msg(
      `Locality must fit within ${FIELD_LIMITS.localityMax} characters for clear printing.`,
      `स्पष्ट छपाईसाठी परिसर जास्तीत जास्त ${FIELD_LIMITS.localityMax} अक्षरांत असावा.`,
      `स्पष्ट छपाई के लिए क्षेत्र अधिकतम ${FIELD_LIMITS.localityMax} अक्षरों में होना चाहिए।`
    );
  }

  if (address.length < FIELD_LIMITS.addressMin) {
    errors.address = msg(
      'Enter your complete residential address (at least 8 characters).',
      'कृपया तुमचा संपूर्ण पत्ता प्रविष्ट करा (किमान ८ अक्षरे).',
      'कृपया अपना पूरा पता दर्ज करें (कम से कम 8 अक्षर)।'
    );
  } else if (address.length > FIELD_LIMITS.addressMax) {
    errors.address = msg(
      `Address must fit within ${FIELD_LIMITS.addressMax} characters so every line prints without clipping.`,
      `संपूर्ण पत्ता न कापता स्पष्ट छापण्यासाठी जास्तीत जास्त ${FIELD_LIMITS.addressMax} अक्षरांत असावा.`,
      `पूरा पता स्पष्ट रूप से छपने के लिए अधिकतम ${FIELD_LIMITS.addressMax} अक्षरों में होना चाहिए।`
    );
  }

  if (!['mr', 'en', 'hi'].includes(input.cardLanguage)) {
    errors.cardLanguage = msg(
      'Select a valid card language.',
      'वैध ओळखपत्र भाषा निवडा.',
      'मान्य कार्ड भाषा चुनें।'
    );
  }

  if (!input.consentVoluntary) {
    errors.consentVoluntary = msg(
      'Please confirm voluntary BVA membership enrolment.',
      'कृपया स्वेच्छेने बविआ सदस्य नोंदणीची संमती द्या.',
      'कृपया स्वैच्छिक बविआ सदस्यता नामांकन की पुष्टि करें।'
    );
  }

  if (!input.consentPublicCard) {
    errors.consentPublicCard = msg(
      'Please confirm card visibility consent before issuing a public card.',
      'सार्वजनिक ओळखपत्र जारी करण्यापूर्वी दृश्यमानता संमती आवश्यक आहे.',
      'सार्वजनिक कार्ड जारी करने से पहले दृश्यता सहमति आवश्यक है।'
    );
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Authoritative single shared card-rendering model used by BOTH live preview AND PNG/PDF export.
 * Keeps blank draft fields genuinely empty (no fake names, invented codes, or simulated QRs).
 */
export function buildMembershipCardModel(params: {
  draft?: Partial<MembershipDraftInput>;
  savedRecord?: SavedMembershipCardRecord | null;
  displayLanguage: CardLanguage;
}): MembershipCardModel {
  const { draft, savedRecord, displayLanguage } = params;
  const labels = getCardLabels(displayLanguage);

  if (savedRecord) {
    const personal = isPersonalMembershipRecord(savedRecord);
    return {
      isIssued: true,
      hasPersonalAccess: personal,
      recordStatus: savedRecord.recordStatus || 'active',
      cardLanguage: displayLanguage,
      labels,
      fullName: savedRecord.fullName,
      membershipCode: savedRecord.membershipCode,
      locality: savedRecord.locality,
      issueDateFormatted: formatCardDate(savedRecord.issuedAt, displayLanguage, {
        isServerTimestamp: true
      }),
      dateOfBirthFormatted: personal
        ? formatCardDate(savedRecord.dateOfBirth, displayLanguage)
        : '',
      address: personal ? savedRecord.address : '',
      photoDataUrl: savedRecord.photoDataUrl,
      qrUrl: savedRecord.qrUrl
    };
  }

  return {
    isIssued: false,
    hasPersonalAccess: true,
    recordStatus: 'draft',
    cardLanguage: displayLanguage,
    labels,
    fullName: sanitizeCardText(draft?.fullName || ''),
    membershipCode: '',
    locality: sanitizeCardText(draft?.locality || ''),
    issueDateFormatted: '',
    dateOfBirthFormatted: formatCardDate(draft?.dateOfBirth || '', displayLanguage),
    address: sanitizeCardText(draft?.address || ''),
    photoDataUrl: draft?.photoDataUrl || '',
    qrUrl: ''
  };
}

export function getFieldCardSide(field: CardFocusField | null): CardSide | null {
  if (!field) return null;
  if (field === 'dateOfBirth' || field === 'address') return 'back';
  return 'front';
}

export function resolveAutoCardSide(params: {
  focusField: CardFocusField | null;
  previousGroup: CardSide | null;
  currentSide: CardSide;
  manualOverride: boolean;
}): { nextSide: CardSide; nextManualOverride: boolean; nextGroup: CardSide | null } {
  const targetGroup = getFieldCardSide(params.focusField);
  if (!targetGroup) {
    return {
      nextSide: params.currentSide,
      nextManualOverride: params.manualOverride,
      nextGroup: params.previousGroup
    };
  }
  // If user intentionally entered a different form group (front <-> back), transition once and clear manual override
  if (targetGroup !== params.previousGroup) {
    return {
      nextSide: targetGroup,
      nextManualOverride: false,
      nextGroup: targetGroup
    };
  }
  // Same group: respect manual Front/Back choice and never flip per keystroke
  return {
    nextSide: params.currentSide,
    nextManualOverride: params.manualOverride,
    nextGroup: targetGroup
  };
}
