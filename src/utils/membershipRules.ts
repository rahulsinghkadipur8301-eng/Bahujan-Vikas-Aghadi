export type CardLanguage = 'mr' | 'en' | 'hi';
export type CardSide = 'front' | 'back';
export type CardFocusField =
  | 'photo'
  | 'fullName'
  | 'bloodGroup'
  | 'stationTown'
  | 'locality'
  | 'ward'
  | 'dateOfBirth'
  | 'address';
export type MembershipRecordState = 'draft' | 'saving' | 'saved' | 'error';

// Exact ISO/IEC 7810 ID-1 (CR80) physical membership card dimensions — NO approximation
export const CARD_WIDTH_MM = 85.6; // Exact 85.60 mm (8.56 cm)
export const CARD_HEIGHT_MM = 53.98; // Exact 53.98 mm (5.398 cm ≈ 5.4 cm)
export const CARD_WIDTH_CM = 8.56;
export const CARD_HEIGHT_CM = 5.398;
export const CARD_WIDTH_INCHES = CARD_WIDTH_MM / 25.4; // 3.37007874... in (3.37 in)
export const CARD_HEIGHT_INCHES = CARD_HEIGHT_MM / 25.4; // 2.12519685... in (2.13 in)
export const CARD_PDF_WIDTH_PT = (CARD_WIDTH_MM * 72) / 25.4; // 242.64566929... pt
export const CARD_PDF_HEIGHT_PT = (CARD_HEIGHT_MM * 72) / 25.4; // 153.01417323... pt
export const CARD_EXPORT_DPI = 600;
export const CARD_EXPORT_PIXELS_PER_METER = Math.round(CARD_EXPORT_DPI / 0.0254); // 23622 px/m (exact 600 DPI)
export const CARD_LOGICAL_WIDTH = 1080; // Matches ISO ID-1 85.60 : 53.98 aspect ratio (1.5859 vs 1.5858)
export const CARD_LOGICAL_HEIGHT = 681;
export const CARD_EXPORT_PNG_WIDTH = Math.round(
  (CARD_WIDTH_MM / 1000) * CARD_EXPORT_PIXELS_PER_METER
); // 2022 px @ 600 DPI = 85.60 mm
export const CARD_EXPORT_PNG_HEIGHT = Math.round(
  (CARD_HEIGHT_MM / 1000) * CARD_EXPORT_PIXELS_PER_METER
); // 1275 px @ 600 DPI = 53.98 mm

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

// Crockford Base32 alphabet (excludes ambiguous I, L, O, U)
export const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

// Final strict BVA 5.0 code formats
export const BVA_SHORT_5_CODE_REGEX = /^BVA-[0-9A-HJKMNP-TV-Z]{5}$/; // Members & Ward Representatives
export const BVA_NAMED_3_CODE_REGEX = /^BVA-[0-9A-HJKMNP-TV-Z]{3}$/; // Admin Named Individual (3 chars, capacity 32,768)
export const BVA_NAMED_4_CODE_REGEX = /^BVA-[0-9A-HJKMNP-TV-Z]{4}$/; // Admin Named Individual (4 chars, capacity 1,048,576)

// Legacy formats preserved strictly for backward-compatible lookup & attribution
export const LEGACY_MEMBERSHIP_CODE_REGEX =
  /^BVA-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/;
export const LEGACY_REPRESENTATIVE_CODE_REGEX = /^W\d{3}-[0-9A-HJKMNP-TV-Z]{4,6}$/;

// Exported aliases for backward compatibility with existing callers/tests
export const MEMBERSHIP_CODE_REGEX = BVA_SHORT_5_CODE_REGEX;
export const REPRESENTATIVE_CODE_REGEX = BVA_SHORT_5_CODE_REGEX;

export const BVA_3_CHAR_TOTAL_CAPACITY = 32 ** 3; // 32,768
export const BVA_4_CHAR_TOTAL_CAPACITY = 32 ** 4; // 1,048,576
export const BVA_5_CHAR_TOTAL_CAPACITY = 32 ** 5; // 33,554,432
export const BVA_3_CHAR_WARNING_THRESHOLD = Math.floor(BVA_3_CHAR_TOTAL_CAPACITY * 0.75); // 24,576 (75%)
export const BVA_3_CHAR_CRITICAL_THRESHOLD = Math.floor(BVA_3_CHAR_TOTAL_CAPACITY * 0.92); // 30,146 (92%)

export type ReferralCodeFormat = 'BVA-XXX' | 'BVA-XXXX' | 'BVA-XXXXX' | 'LEGACY';
export type ReferralOwnerType = 'MEMBER' | 'WARD_REPRESENTATIVE' | 'NAMED_PERSON';
export type PrimaryEnrollmentSource =
  | 'DIRECT'
  | 'WARD_REPRESENTATIVE'
  | 'MEMBER_REFERRAL'
  | 'NAMED_PERSON_REFERRAL';

export interface ThreeCharCapacityStatus {
  used: number;
  total: number;
  remaining: number;
  utilizationPct: number;
  level: 'healthy' | 'warning' | 'critical' | 'exhausted';
  recommendFourChar: boolean;
}

export function evaluateThreeCharCapacity(usedCount: number): ThreeCharCapacityStatus {
  const safeUsed = Math.max(0, Math.floor(usedCount));
  const remaining = Math.max(0, BVA_3_CHAR_TOTAL_CAPACITY - safeUsed);
  const utilizationPct = Number(((safeUsed / BVA_3_CHAR_TOTAL_CAPACITY) * 100).toFixed(2));
  let level: ThreeCharCapacityStatus['level'] = 'healthy';
  if (safeUsed >= BVA_3_CHAR_TOTAL_CAPACITY) {
    level = 'exhausted';
  } else if (safeUsed >= BVA_3_CHAR_CRITICAL_THRESHOLD) {
    level = 'critical';
  } else if (safeUsed >= BVA_3_CHAR_WARNING_THRESHOLD) {
    level = 'warning';
  }
  return {
    used: safeUsed,
    total: BVA_3_CHAR_TOTAL_CAPACITY,
    remaining,
    utilizationPct,
    level,
    recommendFourChar: level !== 'healthy'
  };
}

export const FIELD_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 64,
  stationTownMin: 2,
  stationTownMax: 42,
  localityMin: 2,
  localityMax: 54,
  addressMin: 8,
  addressMax: 180,
  selfDescribeMax: 60,
  motherTongueOtherMax: 60,
  maxPhotoBytes: 450 * 1024,
  maxUploadSourceBytes: 8 * 1024 * 1024
} as const;

export type BloodGroupCode = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export const BLOOD_GROUP_OPTIONS: readonly BloodGroupCode[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-'
] as const;

const VALID_BLOOD_GROUP_SET = new Set<string>(BLOOD_GROUP_OPTIONS);

export function normalizeBloodGroupCode(raw: unknown): BloodGroupCode | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/POSITIVE$/i, '+')
    .replace(/NEGATIVE$/i, '-')
    .replace(/\+?POS$/i, '+')
    .replace(/-?NEG$/i, '-')
    .replace(/([+-])VE$/i, '$1');
  return VALID_BLOOD_GROUP_SET.has(cleaned) ? (cleaned as BloodGroupCode) : null;
}

export function formatBloodGroupDisplay(code: string | null | undefined): string {
  const normalized = normalizeBloodGroupCode(code);
  return normalized || '';
}

export type GenderCode = 'male' | 'female' | 'self_describe' | 'prefer_not_to_say';

export interface LocalizedOption<T extends string> {
  value: T;
  en: string;
  mr: string;
  hi: string;
}

export const GENDER_OPTIONS: readonly LocalizedOption<GenderCode>[] = [
  { value: 'male', en: 'Male', mr: 'पुरुष', hi: 'पुरुष' },
  { value: 'female', en: 'Female', mr: 'महिला', hi: 'महिला' },
  {
    value: 'self_describe',
    en: 'Another identity / Self-describe',
    mr: 'इतर ओळख / स्वतः नमूद करा',
    hi: 'अन्य पहचान / स्वयं बताएं'
  },
  {
    value: 'prefer_not_to_say',
    en: 'Prefer not to say',
    mr: 'सांगू इच्छित नाही',
    hi: 'नहीं बताना चाहते'
  }
] as const;

export type MotherTongueCode =
  | 'marathi'
  | 'hindi'
  | 'gujarati'
  | 'marwari'
  | 'urdu'
  | 'english'
  | 'bhojpuri'
  | 'awadhi'
  | 'konkani'
  | 'sindhi'
  | 'punjabi'
  | 'tamil'
  | 'telugu'
  | 'kannada'
  | 'malayalam'
  | 'bengali'
  | 'odia'
  | 'other'
  | 'prefer_not_to_say';

export const MOTHER_TONGUE_OPTIONS: readonly LocalizedOption<MotherTongueCode>[] = [
  { value: 'marathi', en: 'Marathi', mr: 'मराठी', hi: 'मराठी' },
  { value: 'hindi', en: 'Hindi', mr: 'हिंदी', hi: 'हिन्दी' },
  { value: 'gujarati', en: 'Gujarati', mr: 'गुजराती', hi: 'गुजराती' },
  { value: 'marwari', en: 'Marwari', mr: 'मारवाडी', hi: 'मारवाड़ी' },
  { value: 'urdu', en: 'Urdu', mr: 'उर्दू', hi: 'उर्दू' },
  { value: 'english', en: 'English', mr: 'इंग्रजी', hi: 'अंग्रेज़ी' },
  { value: 'bhojpuri', en: 'Bhojpuri', mr: 'भोजपुरी', hi: 'भोजपुरी' },
  { value: 'awadhi', en: 'Awadhi', mr: 'अवधी', hi: 'अवधी' },
  { value: 'konkani', en: 'Konkani', mr: 'कोंकणी', hi: 'कोंकणी' },
  { value: 'sindhi', en: 'Sindhi', mr: 'सिंधी', hi: 'सिंधी' },
  { value: 'punjabi', en: 'Punjabi', mr: 'पंजाबी', hi: 'पंजाबी' },
  { value: 'tamil', en: 'Tamil', mr: 'तमिळ', hi: 'तमिल' },
  { value: 'telugu', en: 'Telugu', mr: 'तेलुगू', hi: 'तेलुगु' },
  { value: 'kannada', en: 'Kannada', mr: 'कन्नड', hi: 'कन्नड़' },
  { value: 'malayalam', en: 'Malayalam', mr: 'मल्याळम', hi: 'मलयालम' },
  { value: 'bengali', en: 'Bengali', mr: 'बंगाली', hi: 'बंगाली' },
  { value: 'odia', en: 'Odia', mr: 'उडिया', hi: 'ओड़िया' },
  { value: 'other', en: 'Other — Specify', mr: 'इतर — नमूद करा', hi: 'अन्य — स्पष्ट करें' },
  { value: 'prefer_not_to_say', en: 'Prefer not to say', mr: 'सांगू इच्छित नाही', hi: 'नहीं बताना चाहते' }
] as const;

const VALID_GENDER_SET = new Set<string>(GENDER_OPTIONS.map((o) => o.value));
const VALID_MOTHER_TONGUE_SET = new Set<string>(MOTHER_TONGUE_OPTIONS.map((o) => o.value));

export function normalizeGenderCode(raw: unknown): GenderCode | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  return VALID_GENDER_SET.has(cleaned) ? (cleaned as GenderCode) : null;
}

export function normalizeMotherTongueCode(raw: unknown): MotherTongueCode | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  return VALID_MOTHER_TONGUE_SET.has(cleaned) ? (cleaned as MotherTongueCode) : null;
}

export function formatGenderLabel(
  code: string | null | undefined,
  selfDescribe?: string | null,
  lang: CardLanguage = 'en'
): string {
  if (!code) return lang === 'mr' ? 'नमूद नाही' : lang === 'hi' ? 'उपलब्ध नहीं' : 'Not provided';
  const opt = GENDER_OPTIONS.find((o) => o.value === code);
  if (!opt) return lang === 'mr' ? 'नमूद नाही' : lang === 'hi' ? 'उपलब्ध नहीं' : 'Not provided';
  if (code === 'self_describe' && selfDescribe && selfDescribe.trim()) {
    return `${opt[lang]} (${selfDescribe.trim()})`;
  }
  return opt[lang];
}

export function formatMotherTongueLabel(
  code: string | null | undefined,
  otherText?: string | null,
  lang: CardLanguage = 'en'
): string {
  if (!code) return lang === 'mr' ? 'नमूद नाही' : lang === 'hi' ? 'उपलब्ध नहीं' : 'Not provided';
  const opt = MOTHER_TONGUE_OPTIONS.find((o) => o.value === code);
  if (!opt) return lang === 'mr' ? 'नमूद नाही' : lang === 'hi' ? 'उपलब्ध नहीं' : 'Not provided';
  if (code === 'other' && otherText && otherText.trim()) {
    return `${otherText.trim()} (${opt[lang]})`;
  }
  return opt[lang];
}

export type AgeBandKey = 'under_18' | '18_25' | '26_35' | '36_45' | '46_60' | 'over_60' | 'unknown';

export const AGE_BAND_LABELS: Record<AgeBandKey, string> = {
  under_18: 'Under 18',
  '18_25': '18–25',
  '26_35': '26–35',
  '36_45': '36–45',
  '46_60': '46–60',
  over_60: 'Over 60',
  unknown: 'Unknown DOB'
};

export function calculateAgeFromDob(dob: string | null | undefined, referenceDate: Date = new Date()): number | null {
  if (!dob) return null;
  const parsed = parseIsoCalendarDate(dob);
  if (!parsed) return null;
  const refParts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata'
  })
    .format(referenceDate)
    .split('-');
  const refYear = Number(refParts[0]);
  const refMonth = Number(refParts[1]);
  const refDay = Number(refParts[2]);
  if (!Number.isFinite(refYear)) return null;
  let age = refYear - parsed.year;
  if (refMonth < parsed.month || (refMonth === parsed.month && refDay < parsed.day)) {
    age -= 1;
  }
  if (age < 0 || age > 125) return null;
  return age;
}

export function classifyAgeBand(age: number | null): AgeBandKey {
  if (age === null || !Number.isFinite(age)) return 'unknown';
  if (age < 18) return 'under_18';
  if (age <= 25) return '18_25';
  if (age <= 35) return '26_35';
  if (age <= 45) return '36_45';
  if (age <= 60) return '46_60';
  return 'over_60';
}

export function getIstDateKey(date: Date | string): string {
  const dt = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata'
  }).format(dt);
}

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
  bloodGroup?: BloodGroupCode | '' | null;
  stationTown?: string;
  localityId?: string | null;
  locality: string;
  pinCode?: string;
  address: string;
  cardLanguage: CardLanguage;
  photoDataUrl: string;
  consentVoluntary: boolean;
  consentPublicCard: boolean;
  wardJurisdiction?: string;
  residentialWardId?: string;
  residentialWardNumber?: number | null;
  referralCode?: string;
  referralConfirmed?: boolean;
  // BVA 7.0 Optional Profile Fields (NEVER printed on card or public QR page)
  gender?: GenderCode | '' | null;
  genderSelfDescribe?: string;
  motherTongue?: MotherTongueCode | '' | null;
  motherTongueOther?: string;
}

export type MembershipRecordStatus = 'active' | 'cancelled' | 'revoked';

/**
 * Deliberately public fields returned by unrestricted QR scans or membership-number lookup.
 * NEVER includes dateOfBirth, residential address, mobile number, gender, mother tongue, Aadhaar, or internal IDs.
 */
export interface PublicMembershipCardRecord {
  membershipCode: string;
  fullName: string;
  bloodGroup?: BloodGroupCode | null;
  stationTown: string;
  locality: string;
  cardLanguage: CardLanguage;
  photoDataUrl: string;
  issuedAt: string;
  qrUrl: string;
  recordStatus: MembershipRecordStatus;
  verificationStatus?: 'valid' | 'inactive' | 'revoked' | 'invalid';
  cardVersion?: number;
  accessLevel: 'public';
  hasLinkedGoogleAccount?: boolean;
  wardJurisdiction?: string;
  residentialWardId?: string | null;
  residentialWardNumber?: number | null;
  primaryEnrollmentSource?: PrimaryEnrollmentSource;
}

/**
 * Protected personal card record returned ONLY immediately upon issuance or after
 * server-verified member access (registered mobile verification).
 */
export interface PersonalMembershipCardRecord
  extends Omit<PublicMembershipCardRecord, 'accessLevel'> {
  accessLevel: 'personal';
  dateOfBirth: string;
  address: string;
  pinCode?: string;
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
  stationTown: string;
  locality: string;
  wardNumber: string;
  bloodGroup: string;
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
  bloodGroup: string;
  stationTown: string;
  locality: string;
  wardNumberDisplay: string;
  wardJurisdiction: string;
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
  | 'bloodGroup'
  | 'stationTown'
  | 'locality'
  | 'pinCode'
  | 'residentialWard'
  | 'address'
  | 'referralCode'
  | 'cardLanguage'
  | 'gender'
  | 'genderSelfDescribe'
  | 'motherTongue'
  | 'motherTongueOther'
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
      stationTown: 'Station / Town',
      locality: 'Locality',
      wardNumber: 'Ward No.',
      bloodGroup: 'Blood Group',
      issueDate: 'Issue Date',
      dateOfBirth: 'Date of Birth',
      address: 'Address',
      tagline: PARTY_TAGLINE_MR,
      regionLine: REGION_LINE_EN,
      appaLine: APPA_REVERSE_LINE_MR,
      protectedReverseTitle: 'Personal Reverse Details Protected',
      protectedReverseNote:
        'Date of birth and residential address are hidden on public QR scans. Verify your registered mobile number below to view the full card back.'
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
      stationTown: 'स्टेशन / शहर',
      locality: 'क्षेत्र / परिसर',
      wardNumber: 'वार्ड संख्या',
      bloodGroup: 'रक्त समूह',
      issueDate: 'जारी करने की तिथि',
      dateOfBirth: 'जन्म तिथि',
      address: 'पता',
      tagline: PARTY_TAGLINE_MR,
      regionLine: REGION_LINE_MR,
      appaLine: APPA_REVERSE_LINE_MR,
      protectedReverseTitle: 'निजी विवरण सुरक्षित हैं',
      protectedReverseNote:
        'सार्वजनिक QR स्कैन पर जन्म तिथि और पता छिपा रहता है। पिछला भाग देखने के लिए नीचे पंजीकृत मोबाइल नंबर से सत्यापन करें।'
    };
  }
  return {
    partyPrimary: 'बहुजन विकास आघाडी',
    partySecondary: 'Bahujan Vikas Aaghadi',
    cardHeading: 'सदस्य ओळखपत्र',
    photoCaption: 'सदस्याचे छायाचित्र',
    fullName: 'पूर्ण नाव',
    memberNumber: 'सदस्य क्रमांक',
    stationTown: 'स्थानक / शहर',
    locality: 'परिसर',
    wardNumber: 'प्रभाग क्र.',
    bloodGroup: 'रक्तगट',
    issueDate: 'जारी करण्याची तारीख',
    dateOfBirth: 'जन्मतारीख',
    address: 'पत्ता',
    tagline: PARTY_TAGLINE_MR,
    regionLine: REGION_LINE_MR,
    appaLine: APPA_REVERSE_LINE_MR,
    protectedReverseTitle: 'वैयक्तिक तपशील सुरक्षित आहेत',
    protectedReverseNote:
      'सार्वजनिक QR स्कॅनवर जन्मतारीख व पत्ता दाखवला जात नाही. संपूर्ण मागील बाजू पाहण्यासाठी खाली नोंदणीकृत मोबाईल पडताळणी करा.'
  };
}

function isStrictCrockford(alnum: string): boolean {
  for (let i = 0; i < alnum.length; i++) {
    if (!CROCKFORD_ALPHABET.includes(alnum[i])) return false;
  }
  return alnum.length > 0;
}

/**
 * Normalizes harmless whitespace, case, and grouping separators on a membership code.
 * Supports BOTH:
 * - Current standard 5-char Crockford Base32 member code: `BVA-XXXXX`
 * - Legacy 20-char Crockford Base32 member code: `BVA-XXXXX-XXXXX-XXXXX-XXXXX`
 * Never silently remaps invalid characters (I, L, O, U) into another ID.
 */
export function normalizeMembershipCode(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s\u2010-\u2015_]+/g, '');
  if (!cleaned) return '';

  const withoutPrefix = cleaned.startsWith('BVA') ? cleaned.slice(3) : cleaned;
  const alnum = withoutPrefix.replace(/[^0-9A-Z]/g, '');

  if (alnum.length === 5 && isStrictCrockford(alnum)) {
    return `BVA-${alnum}`;
  }
  if (alnum.length === 20 && isStrictCrockford(alnum)) {
    return `BVA-${alnum.slice(0, 5)}-${alnum.slice(5, 10)}-${alnum.slice(10, 15)}-${alnum.slice(15, 20)}`;
  }
  return cleaned;
}

export function isValidMembershipCode(code: string): boolean {
  return BVA_SHORT_5_CODE_REGEX.test(code) || LEGACY_MEMBERSHIP_CODE_REGEX.test(code);
}

export function isLegacyMembershipCode(code: string): boolean {
  return LEGACY_MEMBERSHIP_CODE_REGEX.test(code);
}

/**
 * Normalizes ANY valid BVA referral code across all 3 owner categories + legacy formats:
 * - Member: `BVA-XXXXX` (or legacy 20-char `BVA-XXXXX-XXXXX-XXXXX-XXXXX`)
 * - Ward Representative / Nagarsevak: `BVA-XXXXX` (or legacy `W0XX-XXXX`)
 * - Admin Named Individual: `BVA-XXX` or `BVA-XXXX`
 */
export function normalizeReferralCode(raw: string): string {
  const trimmed = (raw || '').trim().toUpperCase();
  if (!trimmed) return '';

  const hyphenNormalized = trimmed.replace(/[\s\u2010-\u2015_]+/g, '-');
  if (LEGACY_REPRESENTATIVE_CODE_REGEX.test(hyphenNormalized)) {
    return hyphenNormalized;
  }

  const compact = trimmed.replace(/[^0-9A-Z]/g, '');
  // Legacy W0XX-XXXX representative code
  const legacyRepMatch = /^W(\d{3})([0-9A-HJKMNP-TV-Z]{4,6})$/.exec(compact);
  if (legacyRepMatch) {
    return `W${legacyRepMatch[1]}-${legacyRepMatch[2]}`;
  }

  if (compact.startsWith('BVA')) {
    const body = compact.slice(3);
    if ((body.length === 3 || body.length === 4 || body.length === 5) && isStrictCrockford(body)) {
      return `BVA-${body}`;
    }
    if (body.length === 20 && isStrictCrockford(body)) {
      return `BVA-${body.slice(0, 5)}-${body.slice(5, 10)}-${body.slice(10, 15)}-${body.slice(15, 20)}`;
    }
  }

  return hyphenNormalized;
}

export function detectReferralCodeFormat(code: string): ReferralCodeFormat | null {
  if (BVA_NAMED_3_CODE_REGEX.test(code)) return 'BVA-XXX';
  if (BVA_NAMED_4_CODE_REGEX.test(code)) return 'BVA-XXXX';
  if (BVA_SHORT_5_CODE_REGEX.test(code)) return 'BVA-XXXXX';
  if (LEGACY_MEMBERSHIP_CODE_REGEX.test(code) || LEGACY_REPRESENTATIVE_CODE_REGEX.test(code)) {
    return 'LEGACY';
  }
  return null;
}

export function isValidReferralCodeFormat(code: string): boolean {
  return detectReferralCodeFormat(code) !== null;
}

export function normalizeRepresentativeCode(raw: string): string {
  return normalizeReferralCode(raw);
}

export function isValidRepresentativeCode(code: string): boolean {
  return BVA_SHORT_5_CODE_REGEX.test(code) || LEGACY_REPRESENTATIVE_CODE_REGEX.test(code);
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

export type SavedCardLookupQuery =
  | { kind: 'code'; normalized: string }
  | { kind: 'mobile'; normalized: string }
  | { kind: 'invalid'; normalized: string };

/**
 * Classifies a citizen's "View Saved Membership Card" lookup input as either:
 * - a valid BVA membership number (`BVA-XXXXX` or legacy 20-char code), or
 * - a valid 10-digit Indian mobile number (accepting optional +91 / 0 / spaces / hyphens).
 */
export function detectSavedCardLookupInput(raw: string): SavedCardLookupQuery {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { kind: 'invalid', normalized: '' };
  }

  const normalizedCode = normalizeMembershipCode(trimmed);
  if (isValidMembershipCode(normalizedCode)) {
    return { kind: 'code', normalized: normalizedCode };
  }

  if (/^[+\d\s\-().]+$/.test(trimmed) && isValidIndianMobileFormat(trimmed)) {
    return { kind: 'mobile', normalized: normalizeMobileDigits(trimmed) };
  }

  return { kind: 'invalid', normalized: trimmed };
}

export function normalizeIndianPinCode(raw: string): string {
  return (raw || '').replace(/\D+/g, '').slice(0, 6);
}

export function isValidIndianPinCode(raw: string): boolean {
  const digits = normalizeIndianPinCode(raw);
  return /^[1-9]\d{5}$/.test(digits);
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

export function formatWardCardDisplay(
  wardNumber: number | null | undefined,
  lang: CardLanguage,
  jurisdiction?: string
): string {
  if (!wardNumber || !Number.isFinite(wardNumber) || wardNumber <= 0) return '';
  const cleanJur = sanitizeCardText(jurisdiction || 'VVCMC');
  const numStr = String(Math.floor(wardNumber));
  if (lang === 'mr') {
    return cleanJur ? `प्रभाग क्र. ${numStr} · ${cleanJur}` : `प्रभाग क्र. ${numStr}`;
  }
  if (lang === 'hi') {
    return cleanJur ? `वार्ड संख्या ${numStr} · ${cleanJur}` : `वार्ड संख्या ${numStr}`;
  }
  return cleanJur ? `Ward No. ${numStr} · ${cleanJur}` : `Ward No. ${numStr}`;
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
 * - "/?card=BVA-XXXXX#bva-membership"
 * - "/#bva-membership?card=BVA-XXXXX"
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
 * Extracts an optional referral code from URL (`/?ref=BVA-XXXX#bva-membership`).
 */
export function extractReferralCodeFromLocation(search: string, hash: string): string | null {
  try {
    if (search) {
      const qs = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
      const fromSearch = qs.get('ref');
      if (fromSearch && fromSearch.trim()) {
        return normalizeReferralCode(fromSearch.trim());
      }
    }
    if (hash && hash.includes('?')) {
      const hashQuery = hash.slice(hash.indexOf('?') + 1);
      const qs = new URLSearchParams(hashQuery);
      const fromHash = qs.get('ref');
      if (fromHash && fromHash.trim()) {
        return normalizeReferralCode(fromHash.trim());
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Validates draft membership data against printable layout limits, compulsory ward confirmation,
 * and consent rules.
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
  const stationTown = sanitizeCardText(input.stationTown || '');
  const locality = sanitizeCardText(input.locality);
  const pinCode = normalizeIndianPinCode(input.pinCode || '');
  const address = sanitizeCardText(input.address);
  const mobile = (input.mobileNumber || '').trim();
  const dob = (input.dateOfBirth || '').trim();
  const rawReferral = sanitizeCardText(input.referralCode || '');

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

  const normalizedBloodGroup = normalizeBloodGroupCode(input.bloodGroup);
  if (!normalizedBloodGroup) {
    errors.bloodGroup = msg(
      'Select your blood group (shown on the front of your membership card).',
      'कृपया तुमचा रक्तगट निवडा (ओळखपत्राच्या समोरच्या बाजूवर दिसेल).',
      'कृपया अपना रक्त समूह चुनें (यह पहचान पत्र के सामने दिखेगा)।'
    );
  }

  if (stationTown.length < FIELD_LIMITS.stationTownMin) {
    errors.stationTown = msg(
      'Select your Station / Town (shown on the front of your membership card).',
      'कृपया तुमचे स्थानक / शहर निवडा (ओळखपत्राच्या पुढील बाजूस दिसेल).',
      'कृपया अपना स्टेशन / शहर चुनें (यह पहचान पत्र के सामने दिखेगा)।'
    );
  } else if (stationTown.length > FIELD_LIMITS.stationTownMax) {
    errors.stationTown = msg(
      `Station / Town must fit within ${FIELD_LIMITS.stationTownMax} characters.`,
      `स्थानक / शहर जास्तीत जास्त ${FIELD_LIMITS.stationTownMax} अक्षरांत असावे.`,
      `स्टेशन / शहर अधिकतम ${FIELD_LIMITS.stationTownMax} अक्षरों में होना चाहिए।`
    );
  }

  if (locality.length < FIELD_LIMITS.localityMin) {
    errors.locality = msg(
      'Select or enter your locality / area.',
      'कृपया तुमचा परिसर किंवा विभाग निवडा / प्रविष्ट करा.',
      'कृपया अपना क्षेत्र या परिसर चुनें / दर्ज करें।'
    );
  } else if (locality.length > FIELD_LIMITS.localityMax) {
    errors.locality = msg(
      `Locality must fit within ${FIELD_LIMITS.localityMax} characters for clear printing.`,
      `स्पष्ट छपाईसाठी परिसर जास्तीत जास्त ${FIELD_LIMITS.localityMax} अक्षरांत असावा.`,
      `स्पष्ट छपाई के लिए क्षेत्र अधिकतम ${FIELD_LIMITS.localityMax} अक्षरों में होना चाहिए।`
    );
  }

  if (pinCode && !isValidIndianPinCode(pinCode)) {
    errors.pinCode = msg(
      'Enter a valid 6-digit Indian PIN code (e.g. 401303).',
      'कृपया वैध ६-अंकी पिन कोड प्रविष्ट करा (उदा. ४०१३०३).',
      'कृपया मान्य 6-अंकीय पिन कोड दर्ज करें (उदा. 401303)।'
    );
  }

  const wardNum =
    typeof input.residentialWardNumber === 'number' &&
    Number.isInteger(input.residentialWardNumber) &&
    input.residentialWardNumber > 0
      ? input.residentialWardNumber
      : null;
  if (!wardNum) {
    errors.residentialWard = msg(
      'Please select and confirm your Municipal Ward (Required).',
      'कृपया आपला महानगरपालिका प्रभाग निवडा आणि निश्चित करा (आवश्यक).',
      'कृपया अपना महानगरपालिका वार्ड चुनें और पुष्टि करें (आवश्यक)।'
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

  if (rawReferral) {
    const normalizedRef = normalizeReferralCode(rawReferral);
    if (!isValidReferralCodeFormat(normalizedRef)) {
      errors.referralCode = msg(
        'Enter a valid BVA referral code (e.g. BVA-7K4M9, BVA-7K4M, or BVA-7K4) or leave blank.',
        'वैध बविआ संदर्भ कोड प्रविष्ट करा (उदा. BVA-7K4M9, BVA-7K4M, BVA-7K4) किंवा रिकामा ठेवा.',
        'मान्य बविआ संदर्भ कोड दर्ज करें (उदा. BVA-7K4M9, BVA-7K4M, BVA-7K4) या खाली छोड़ें।'
      );
    }
  }

  if (!['mr', 'en', 'hi'].includes(input.cardLanguage)) {
    errors.cardLanguage = msg(
      'Select a valid card language.',
      'वैध ओळखपत्र भाषा निवडा.',
      'मान्य कार्ड भाषा चुनें।'
    );
  }

  if (input.gender && input.gender.trim()) {
    const gCode = normalizeGenderCode(input.gender);
    if (!gCode) {
      errors.gender = msg(
        'Please select a valid gender option or leave blank.',
        'कृपया वैध लिंग पर्याय निवडा किंवा रिकामा ठेवा.',
        'कृपया मान्य लिंग विकल्प चुनें या खाली छोड़ें।'
      );
    } else if (gCode === 'self_describe' && input.genderSelfDescribe) {
      const cleanDesc = sanitizeCardText(input.genderSelfDescribe);
      if (cleanDesc.length > FIELD_LIMITS.selfDescribeMax) {
        errors.genderSelfDescribe = msg(
          `Self-description must be within ${FIELD_LIMITS.selfDescribeMax} characters.`,
          `ओळख वर्णन जास्तीत जास्त ${FIELD_LIMITS.selfDescribeMax} अक्षरांत असावे.`,
          `स्वयं विवरण अधिकतम ${FIELD_LIMITS.selfDescribeMax} अक्षरों में होना चाहिए।`
        );
      }
    }
  }

  if (input.motherTongue && input.motherTongue.trim()) {
    const mtCode = normalizeMotherTongueCode(input.motherTongue);
    if (!mtCode) {
      errors.motherTongue = msg(
        'Please select a valid mother tongue option or leave blank.',
        'कृपया वैध मातृभाषा पर्याय निवडा किंवा रिकामा ठेवा.',
        'कृपया मान्य मातृभाषा विकल्प चुनें या खाली छोड़ें।'
      );
    } else if (mtCode === 'other' && input.motherTongueOther) {
      const cleanOther = sanitizeCardText(input.motherTongueOther);
      if (cleanOther.length > FIELD_LIMITS.motherTongueOtherMax) {
        errors.motherTongueOther = msg(
          `Mother tongue specification must be within ${FIELD_LIMITS.motherTongueOtherMax} characters.`,
          `मातृभाषा तपशील जास्तीत जास्त ${FIELD_LIMITS.motherTongueOtherMax} अक्षरांत असावा.`,
          `मातृभाषा विवरण अधिकतम ${FIELD_LIMITS.motherTongueOtherMax} अक्षरों में होना चाहिए।`
        );
      }
    }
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
 * Front displays Station / Town (with safe fallback to locality for legacy records).
 * Back displays Confirmed Municipal Ward Number alongside DOB and Residential Address.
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
    const stationOrLocality =
      sanitizeCardText(savedRecord.stationTown || '') || sanitizeCardText(savedRecord.locality || '');
    const wardJurisdiction = sanitizeCardText(savedRecord.wardJurisdiction || 'VVCMC');
    return {
      isIssued: true,
      hasPersonalAccess: personal,
      recordStatus: savedRecord.recordStatus || 'active',
      cardLanguage: displayLanguage,
      labels,
      fullName: savedRecord.fullName,
      membershipCode: savedRecord.membershipCode,
      bloodGroup: formatBloodGroupDisplay(savedRecord.bloodGroup),
      stationTown: stationOrLocality,
      locality: savedRecord.locality,
      wardNumberDisplay: formatWardCardDisplay(
        savedRecord.residentialWardNumber,
        displayLanguage,
        wardJurisdiction
      ),
      wardJurisdiction,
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

  const draftStation = sanitizeCardText(draft?.stationTown || '');
  const draftLocality = sanitizeCardText(draft?.locality || '');
  const draftJurisdiction = sanitizeCardText(draft?.wardJurisdiction || 'VVCMC');

  return {
    isIssued: false,
    hasPersonalAccess: true,
    recordStatus: 'draft',
    cardLanguage: displayLanguage,
    labels,
    fullName: sanitizeCardText(draft?.fullName || ''),
    membershipCode: '',
    bloodGroup: formatBloodGroupDisplay(draft?.bloodGroup),
    stationTown: draftStation || draftLocality,
    locality: draftLocality,
    wardNumberDisplay: formatWardCardDisplay(
      draft?.residentialWardNumber,
      displayLanguage,
      draftJurisdiction
    ),
    wardJurisdiction: draftJurisdiction,
    issueDateFormatted: '',
    dateOfBirthFormatted: formatCardDate(draft?.dateOfBirth || '', displayLanguage),
    address: sanitizeCardText(draft?.address || ''),
    photoDataUrl: draft?.photoDataUrl || '',
    qrUrl: ''
  };
}

export function getFieldCardSide(field: CardFocusField | null): CardSide | null {
  if (!field) return null;
  if (field === 'dateOfBirth' || field === 'address' || field === 'ward') return 'back';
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
