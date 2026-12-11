import crypto from 'node:crypto';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db, closePostgresPool, isPostgresConfigured } from '../db/index.ts';
import {
  ensurePostgresSchemaReady,
  hasMobileNumberEncryptedColumn
} from '../db/ensureSchema.ts';
import {
  bvaCardIssuances,
  bvaMemberPhotos,
  bvaMemberships,
  bvaNamedReferralOwners,
  bvaReferralCodes,
  bvaReferralRecords,
  bvaRepresentatives,
  bvaWards
} from '../db/schema.ts';
import {
  CardLanguage,
  MembershipDraftInput,
  PersonalMembershipCardRecord,
  PrimaryEnrollmentSource,
  PublicMembershipCardRecord,
  ReferralOwnerType,
  buildPublicMembershipQrUrl,
  detectReferralCodeFormat,
  isValidIndianMobileFormat,
  isValidMembershipCode,
  isValidReferralCodeFormat,
  normalizeBloodGroupCode,
  normalizeGenderCode,
  normalizeIndianPinCode,
  normalizeMembershipCode,
  normalizeMobileDigits,
  normalizeMotherTongueCode,
  normalizeReferralCode,
  sanitizeCardText,
  validateMembershipDraft
} from '../utils/membershipRules.ts';
import { validateAndSanitizePhotoDataUrl } from './photoSanitizer.ts';
import {
  CreateMembershipResult,
  MembershipRepository,
  MobileLookupResult,
  PHOTO_OBJECT_KEY_REGEX,
  PersonalUnlockResult,
  PublicLookupResult,
  StoredPhotoPayload,
  buildPhotoRouteUrl,
  generateCryptographicMembershipCode,
  hashClientIp,
  hashMobileNumberAsync,
  recordCollisionRetry,
  recordIdempotentReplay,
  signPersonalAccessToken,
  verifyMobileNumberHashAsync,
  verifyPersonalAccessToken
} from './membershipSecurity.ts';
import { encryptMemberMobile } from './opsCrypto.ts';
import { ensureVerifiedWardsSeeded } from './wardSeed.ts';

class DuplicateMobileNumberError extends Error {
  constructor() {
    super('DUPLICATE_MOBILE_NUMBER');
    this.name = 'DuplicateMobileNumberError';
  }
}

const DUPLICATE_MOBILE_RESPONSE: CreateMembershipResult = {
  ok: false,
  status: 409,
  code: 'DUPLICATE_MOBILE_NUMBER',
  message:
    'This mobile number is already registered with an active BVA membership card. Only one registration is allowed per mobile number. Please view your existing card under My Saved Card or My BVA Membership Card.',
  fieldErrors: {
    mobileNumber:
      'This mobile number is already registered. Only one membership is allowed per mobile number.'
  }
};

function normalizeCardLanguage(raw: string): CardLanguage {
  return raw === 'en' || raw === 'hi' ? raw : 'mr';
}

function normalizeSource(raw: string | null | undefined): PrimaryEnrollmentSource {
  if (
    raw === 'WARD_REPRESENTATIVE' ||
    raw === 'MEMBER_REFERRAL' ||
    raw === 'NAMED_PERSON_REFERRAL'
  ) {
    return raw;
  }
  return 'DIRECT';
}

function isDateWindowActive(validFrom?: string | null, expiresAt?: string | null): boolean {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (validFrom && /^\d{4}-\d{2}-\d{2}$/.test(validFrom) && validFrom > todayIso) {
    return false;
  }
  if (expiresAt && /^\d{4}-\d{2}-\d{2}$/.test(expiresAt) && expiresAt < todayIso) {
    return false;
  }
  return true;
}

export interface PublicReferralValidationResult {
  valid: boolean;
  normalizedCode: string;
  ownerType?: ReferralOwnerType;
  codeFormat?: string;
  messageEn: string;
  messageMr: string;
  messageHi: string;
}

/**
 * Public non-PII referral code validator used on the registration form.
 * NEVER discloses mobile numbers, DOB, residential address, or private personal data.
 */
export async function validatePublicReferralCode(
  rawCode: string
): Promise<PublicReferralValidationResult> {
  const normalized = normalizeReferralCode(rawCode);
  if (!normalized || !isValidReferralCodeFormat(normalized)) {
    return {
      valid: false,
      normalizedCode: normalized,
      messageEn: 'Enter a valid BVA referral code (e.g. BVA-7K4M9, BVA-7K4M, or BVA-7K4).',
      messageMr: 'कृपया वैध बविआ संदर्भ कोड प्रविष्ट करा (उदा. BVA-7K4M9, BVA-7K4M किंवा BVA-7K4).',
      messageHi: 'कृपया मान्य बविआ संदर्भ कोड दर्ज करें (उदा. BVA-7K4M9, BVA-7K4M या BVA-7K4)।'
    };
  }

  if (!isPostgresConfigured()) {
    return {
      valid: false,
      normalizedCode: normalized,
      messageEn: 'Referral code verification is currently unavailable.',
      messageMr: 'संदर्भ कोड पडताळणी सध्या उपलब्ध नाही.',
      messageHi: 'संदर्भ कोड सत्यापन अभी उपलब्ध नहीं है।'
    };
  }

  await ensurePostgresSchemaReady();
  await ensureVerifiedWardsSeeded();

  const regRows = await db
    .select({
      code: bvaReferralCodes.code,
      codeFormat: bvaReferralCodes.codeFormat,
      ownerType: bvaReferralCodes.ownerType,
      ownerRefId: bvaReferralCodes.ownerRefId,
      assignedWardNumber: bvaReferralCodes.assignedWardNumber,
      status: bvaReferralCodes.status,
      validFrom: bvaReferralCodes.validFrom,
      expiresAt: bvaReferralCodes.expiresAt
    })
    .from(bvaReferralCodes)
    .where(eq(bvaReferralCodes.code, normalized))
    .limit(1);

  const reg = regRows[0];
  if (!reg) {
    return {
      valid: false,
      normalizedCode: normalized,
      messageEn: 'This referral code was not found. Leave blank for direct enrollment or re-check the code.',
      messageMr: 'हा संदर्भ कोड आढळला नाही. थेट नोंदणीसाठी रिकामा ठेवा किंवा कोड पुन्हा तपासा.',
      messageHi: 'यह संदर्भ कोड नहीं मिला। प्रत्यक्ष नामांकन के लिए खाली छोड़ें या कोड पुनः जांचें।'
    };
  }

  if (reg.status !== 'active' || !isDateWindowActive(reg.validFrom, reg.expiresAt)) {
    return {
      valid: false,
      normalizedCode: normalized,
      messageEn: 'This referral code is no longer active. You can still enroll directly by leaving this field blank.',
      messageMr: 'हा संदर्भ कोड सध्या सक्रिय नाही. हा रकाना रिकामा ठेवून तुम्ही थेट नोंदणी करू शकता.',
      messageHi: 'यह संदर्भ कोड अब सक्रिय नहीं है। इस फ़ील्ड को खाली छोड़कर आप सीधे नामांकन कर सकते हैं।'
    };
  }

  if (reg.ownerType === 'WARD_REPRESENTATIVE') {
    const wardSuffixEn = reg.assignedWardNumber ? ` (Ward ${reg.assignedWardNumber})` : '';
    const wardSuffixMr = reg.assignedWardNumber ? ` (प्रभाग ${reg.assignedWardNumber})` : '';
    const wardSuffixHi = reg.assignedWardNumber ? ` (वार्ड ${reg.assignedWardNumber})` : '';
    return {
      valid: true,
      normalizedCode: reg.code,
      ownerType: 'WARD_REPRESENTATIVE',
      codeFormat: reg.codeFormat,
      messageEn: `Verified Authorized BVA Ward Representative referral code${wardSuffixEn}.`,
      messageMr: `अधिकृत बविआ प्रभाग प्रतिनिधी संदर्भ कोड सत्यापित झाला${wardSuffixMr}.`,
      messageHi: `अधिकृत बविआ वार्ड प्रतिनिधि संदर्भ कोड सत्यापित हुआ${wardSuffixHi}।`
    };
  }

  if (reg.ownerType === 'NAMED_PERSON') {
    return {
      valid: true,
      normalizedCode: reg.code,
      ownerType: 'NAMED_PERSON',
      codeFormat: reg.codeFormat,
      messageEn: 'Verified Authorized BVA Referral Coordinator code.',
      messageMr: 'अधिकृत बविआ संदर्भ समन्वयक कोड सत्यापित झाला.',
      messageHi: 'अधिकृत बविआ संदर्भ समन्वयक कोड सत्यापित हुआ।'
    };
  }

  return {
    valid: true,
    normalizedCode: reg.code,
    ownerType: 'MEMBER',
    codeFormat: reg.codeFormat,
    messageEn: 'Verified active BVA Member referral code.',
    messageMr: 'सक्रिय बविआ सदस्य संदर्भ कोड सत्यापित झाला.',
    messageHi: 'सक्रिय बविआ सदस्य संदर्भ कोड सत्यापित हुआ।'
  };
}

function toPublicRecord(
  row: {
    membershipCode: string;
    fullName: string;
    bloodGroup?: string | null;
    stationTown: string;
    locality: string;
    cardLanguage: string;
    photoObjectKey: string;
    issuedAt: Date;
    recordStatus: string;
    cardVersion?: number | null;
    ownerFirebaseUid: string | null;
    wardJurisdiction?: string | null;
    residentialWardId?: string | null;
    residentialWardNumber?: number | null;
    primaryEnrollmentSource?: string | null;
  },
  publicOrigin: string
): PublicMembershipCardRecord {
  return {
    membershipCode: row.membershipCode,
    fullName: row.fullName,
    bloodGroup: normalizeBloodGroupCode(row.bloodGroup),
    stationTown: row.stationTown || row.locality,
    locality: row.locality,
    cardLanguage: normalizeCardLanguage(row.cardLanguage),
    photoDataUrl: buildPhotoRouteUrl(row.photoObjectKey),
    issuedAt: row.issuedAt.toISOString(),
    qrUrl: buildPublicMembershipQrUrl(publicOrigin, row.membershipCode),
    recordStatus: 'active',
    verificationStatus: 'valid',
    cardVersion: row.cardVersion ?? 1,
    accessLevel: 'public',
    hasLinkedGoogleAccount: Boolean(row.ownerFirebaseUid),
    wardJurisdiction: row.wardJurisdiction || 'VVCMC',
    residentialWardId: row.residentialWardId ?? null,
    residentialWardNumber: row.residentialWardNumber ?? null,
    primaryEnrollmentSource: normalizeSource(row.primaryEnrollmentSource)
  };
}

function toPersonalRecord(
  row: {
    membershipCode: string;
    fullName: string;
    bloodGroup?: string | null;
    stationTown: string;
    locality: string;
    pinCode?: string | null;
    dateOfBirth: string;
    address: string;
    cardLanguage: string;
    photoObjectKey: string;
    issuedAt: Date;
    recordStatus: string;
    ownerFirebaseUid: string | null;
    wardJurisdiction?: string | null;
    residentialWardId?: string | null;
    residentialWardNumber?: number | null;
    primaryEnrollmentSource?: string | null;
  },
  publicOrigin: string
): PersonalMembershipCardRecord {
  return {
    membershipCode: row.membershipCode,
    fullName: row.fullName,
    bloodGroup: normalizeBloodGroupCode(row.bloodGroup),
    stationTown: row.stationTown || row.locality,
    locality: row.locality,
    pinCode: row.pinCode || '',
    dateOfBirth: row.dateOfBirth,
    address: row.address,
    cardLanguage: normalizeCardLanguage(row.cardLanguage),
    photoDataUrl: buildPhotoRouteUrl(row.photoObjectKey),
    issuedAt: row.issuedAt.toISOString(),
    qrUrl: buildPublicMembershipQrUrl(publicOrigin, row.membershipCode),
    recordStatus: 'active',
    accessLevel: 'personal',
    hasLinkedGoogleAccount: Boolean(row.ownerFirebaseUid),
    wardJurisdiction: row.wardJurisdiction || 'VVCMC',
    residentialWardId: row.residentialWardId ?? null,
    residentialWardNumber: row.residentialWardNumber ?? null,
    primaryEnrollmentSource: normalizeSource(row.primaryEnrollmentSource)
  };
}

function getPgErrorCode(err: unknown): { code?: string; constraint?: string } {
  const target = (err as { cause?: Record<string, unknown> })?.cause || (err as Record<string, unknown>);
  return {
    code: typeof target?.code === 'string' ? target.code : undefined,
    constraint: typeof target?.constraint === 'string' ? target.constraint : undefined
  };
}

export class PostgresMembershipStore implements MembershipRepository {
  private readonly codeGenerator: () => string;

  constructor(options?: { codeGenerator?: () => string }) {
    this.codeGenerator = options?.codeGenerator || generateCryptographicMembershipCode;
  }

  public async createMembership(params: {
    input: MembershipDraftInput;
    idempotencyKey: string;
    publicOrigin: string;
    clientIp?: string;
    ownerFirebaseUid?: string | null;
  }): Promise<CreateMembershipResult> {
    const cleanIdempotency = (params.idempotencyKey || '').trim();
    if (cleanIdempotency.length < 8 || cleanIdempotency.length > 128) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'A valid Idempotency-Key header is required to issue a membership card.'
      };
    }

    const validation = validateMembershipDraft(params.input, params.input.cardLanguage || 'en');
    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Please review the highlighted membership fields and try again.',
        fieldErrors: validation.errors
      };
    }

    const sanitizedPhoto = validateAndSanitizePhotoDataUrl(params.input.photoDataUrl);
    if (!sanitizedPhoto.ok) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_PHOTO',
        message: sanitizedPhoto.error,
        fieldErrors: { photoDataUrl: sanitizedPhoto.error }
      };
    }

    const cleanFullName = sanitizeCardText(params.input.fullName);
    const cleanMobile = normalizeMobileDigits(params.input.mobileNumber);
    const mobileHash = await hashMobileNumberAsync(cleanMobile);
    const mobileLast4 = cleanMobile.slice(-4);
    const mobileEncrypted = encryptMemberMobile(cleanMobile);
    const cleanDob = params.input.dateOfBirth.trim();
    const cleanBloodGroup = normalizeBloodGroupCode(params.input.bloodGroup);
    const cleanStationTown = sanitizeCardText(params.input.stationTown || '').toUpperCase();
    const cleanLocalityId = sanitizeCardText(params.input.localityId || '') || null;
    const cleanLocality = sanitizeCardText(params.input.locality);
    const cleanPinCode = normalizeIndianPinCode(params.input.pinCode || '');
    const cleanAddress = sanitizeCardText(params.input.address);
    const cleanLang = normalizeCardLanguage(params.input.cardLanguage);
    const cleanGender = normalizeGenderCode(params.input.gender);
    const cleanGenderSelfDescribe =
      cleanGender === 'self_describe'
        ? sanitizeCardText(params.input.genderSelfDescribe || '').slice(0, 60) || null
        : null;
    const cleanMotherTongue = normalizeMotherTongueCode(params.input.motherTongue);
    const cleanMotherTongueOther =
      cleanMotherTongue === 'other'
        ? sanitizeCardText(params.input.motherTongueOther || '').slice(0, 60) || null
        : null;
    const ipHash = hashClientIp(params.clientIp);

    const commaIndex = sanitizedPhoto.dataUrl.indexOf(',');
    const photoBase64 = commaIndex >= 0 ? sanitizedPhoto.dataUrl.slice(commaIndex + 1) : '';
    const photoSha256 = crypto
      .createHash('sha256')
      .update(Buffer.from(photoBase64, 'base64'))
      .digest('hex');

    try {
      await ensurePostgresSchemaReady();
      await ensureVerifiedWardsSeeded();

      // Fast-path idempotency lookup before starting write transaction
      const preExisting = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          fullName: bvaMemberships.fullName,
          bloodGroup: bvaMemberships.bloodGroup,
          stationTown: bvaMemberships.stationTown,
          locality: bvaMemberships.locality,
          pinCode: bvaMemberships.pinCode,
          dateOfBirth: bvaMemberships.dateOfBirth,
          address: bvaMemberships.address,
          cardLanguage: bvaMemberships.cardLanguage,
          photoObjectKey: bvaMemberships.photoObjectKey,
          issuedAt: bvaMemberships.issuedAt,
          recordStatus: bvaMemberships.recordStatus,
          ownerFirebaseUid: bvaMemberships.ownerFirebaseUid,
          wardJurisdiction: bvaMemberships.wardJurisdiction,
          residentialWardId: bvaMemberships.residentialWardId,
          residentialWardNumber: bvaMemberships.residentialWardNumber,
          primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource
        })
        .from(bvaMemberships)
        .where(eq(bvaMemberships.idempotencyKey, cleanIdempotency))
        .limit(1);

      if (preExisting[0]) {
        recordIdempotentReplay();
        const record = toPersonalRecord(preExisting[0], params.publicOrigin);
        return {
          ok: true,
          created: false,
          record,
          personalAccessToken: signPersonalAccessToken(record.membershipCode)
        };
      }

      // Fast-path duplicate mobile check before starting write transaction (strict 1 number = 1 active card)
      const mobileCandidates = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          mobileNumberHash: bvaMemberships.mobileNumberHash
        })
        .from(bvaMemberships)
        .where(
          and(
            eq(bvaMemberships.mobileLast4, mobileLast4),
            eq(bvaMemberships.recordStatus, 'active')
          )
        )
        .limit(100);

      for (const candidate of mobileCandidates) {
        if (await verifyMobileNumberHashAsync(cleanMobile, candidate.mobileNumberHash)) {
          return DUPLICATE_MOBILE_RESPONSE;
        }
      }

      // Resolve COMPULSORY verified residential ward (strictly independent of any referral code)
      const requestedWardId = (params.input.residentialWardId || '').trim();
      const requestedWardNum =
        typeof params.input.residentialWardNumber === 'number' &&
        Number.isInteger(params.input.residentialWardNumber) &&
        params.input.residentialWardNumber > 0
          ? params.input.residentialWardNumber
          : null;

      const wardRows = requestedWardId
        ? await db.select().from(bvaWards).where(eq(bvaWards.wardId, requestedWardId)).limit(1)
        : requestedWardNum !== null
          ? await db
              .select()
              .from(bvaWards)
              .where(eq(bvaWards.wardNumber, requestedWardNum))
              .limit(1)
          : [];

      const matchedWard = wardRows[0];
      if (!matchedWard) {
        return {
          ok: false,
          status: 400,
          code: 'WARD_REQUIRED',
          message: 'Please select a verified Municipal Ward from the official VVCMC directory.',
          fieldErrors: {
            residentialWard: 'Select and confirm a valid Municipal Ward (Required).'
          }
        };
      }

      const residentialWardId = matchedWard.wardId;
      const residentialWardNumber = matchedWard.wardNumber;
      const wardJurisdiction = matchedWard.jurisdiction;
      const wardBoundaryVersion = matchedWard.boundaryVersion;
      const wardVerificationStatus =
        matchedWard.verificationStatus === 'verified' ? 'verified' : 'confirmed_by_applicant';

      // Resolve optional referral attribution via GLOBAL bva_referral_codes registry
      // Strictly 1 primary source: DIRECT | WARD_REPRESENTATIVE | MEMBER_REFERRAL | NAMED_PERSON_REFERRAL
      let primaryEnrollmentSource: PrimaryEnrollmentSource = 'DIRECT';
      let referrerMemberCode: string | null = null;
      let referrerRepresentativeId: string | null = null;
      let referrerRepresentativeWard: number | null = null;
      let referrerNamedOwnerId: string | null = null;
      let referralCodeUsed: string | null = null;

      const rawReferral = (params.input.referralCode || '').trim();
      if (rawReferral) {
        const normalizedRef = normalizeReferralCode(rawReferral);
        if (!isValidReferralCodeFormat(normalizedRef)) {
          return {
            ok: false,
            status: 400,
            code: 'INVALID_REFERRAL_CODE',
            message:
              'Referral code format is invalid. Enter a valid BVA code (e.g. BVA-7K4M9, BVA-7K4M, or BVA-7K4) or leave blank.',
            fieldErrors: {
              referralCode: 'Enter a valid BVA referral code or leave blank.'
            }
          };
        }

        const regRows = await db
          .select()
          .from(bvaReferralCodes)
          .where(eq(bvaReferralCodes.code, normalizedRef))
          .limit(1);

        const reg = regRows[0];
        if (!reg || reg.status !== 'active' || !isDateWindowActive(reg.validFrom, reg.expiresAt)) {
          return {
            ok: false,
            status: 400,
            code: 'INVALID_REFERRAL_CODE',
            message:
              'The referral code entered is not currently active or was not found. Leave blank for direct enrollment or verify the code.',
            fieldErrors: {
              referralCode: 'This referral code is inactive or not recognized.'
            }
          };
        }

        if (reg.ownerType === 'WARD_REPRESENTATIVE') {
          const repRows = await db
            .select()
            .from(bvaRepresentatives)
            .where(eq(bvaRepresentatives.repId, reg.ownerRefId))
            .limit(1);
          const rep = repRows[0];
          if (!rep || rep.referralCodeStatus !== 'active') {
            return {
              ok: false,
              status: 400,
              code: 'INVALID_REFERRAL_CODE',
              message: 'This representative referral code is no longer active.'
            };
          }
          primaryEnrollmentSource = 'WARD_REPRESENTATIVE';
          referrerRepresentativeId = rep.repId;
          referrerRepresentativeWard = rep.assignedWardNumber;
          referralCodeUsed = reg.code;
        } else if (reg.ownerType === 'NAMED_PERSON') {
          const ownerRows = await db
            .select()
            .from(bvaNamedReferralOwners)
            .where(eq(bvaNamedReferralOwners.namedOwnerId, reg.ownerRefId))
            .limit(1);
          const owner = ownerRows[0];
          if (
            !owner ||
            owner.status !== 'active' ||
            !isDateWindowActive(owner.validFrom, owner.expiresAt)
          ) {
            return {
              ok: false,
              status: 400,
              code: 'INVALID_REFERRAL_CODE',
              message: 'This referral code is no longer active.'
            };
          }
          primaryEnrollmentSource = 'NAMED_PERSON_REFERRAL';
          referrerNamedOwnerId = owner.namedOwnerId;
          referralCodeUsed = reg.code;
        } else {
          // MEMBER referral
          const refMemberRows = await db
            .select({
              membershipCode: bvaMemberships.membershipCode,
              recordStatus: bvaMemberships.recordStatus
            })
            .from(bvaMemberships)
            .where(eq(bvaMemberships.membershipCode, reg.ownerRefId))
            .limit(1);
          const refMember = refMemberRows[0];
          if (!refMember || refMember.recordStatus !== 'active') {
            return {
              ok: false,
              status: 400,
              code: 'INVALID_REFERRAL_CODE',
              message: 'The referring BVA membership code is inactive.'
            };
          }
          primaryEnrollmentSource = 'MEMBER_REFERRAL';
          referrerMemberCode = refMember.membershipCode;
          referralCodeUsed = reg.code;
        }
      }

      // Atomic ACID issuance with collision retry across BOTH bva_memberships AND global bva_referral_codes
      const todayIso = new Date().toISOString().slice(0, 10);
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidateCode = this.codeGenerator();
        // Explicit self-referral prevention guard in addition to DB PK uniqueness
        if (referralCodeUsed && candidateCode === referralCodeUsed) {
          recordCollisionRetry();
          continue;
        }
        const photoObjectKey = crypto.randomUUID();
        const codeFormat = detectReferralCodeFormat(candidateCode) || 'BVA-XXXXX';

        try {
          const inserted = await db.transaction(async (tx) => {
            // 0. Serialize concurrent registrations for the same normalized 10-digit mobile number
            await tx.execute(
              sql`SELECT pg_advisory_xact_lock(hashtext(${'bva_mobile:' + cleanMobile}))`
            );

            // Re-check active records for this mobile number inside the locked transaction
            const txMobileCandidates = await tx
              .select({
                membershipCode: bvaMemberships.membershipCode,
                mobileNumberHash: bvaMemberships.mobileNumberHash
              })
              .from(bvaMemberships)
              .where(
                and(
                  eq(bvaMemberships.mobileLast4, mobileLast4),
                  eq(bvaMemberships.recordStatus, 'active')
                )
              )
              .limit(100);

            for (const candidate of txMobileCandidates) {
              if (await verifyMobileNumberHashAsync(cleanMobile, candidate.mobileNumberHash)) {
                throw new DuplicateMobileNumberError();
              }
            }

            // 1. Reserve code in global shared bva_referral_codes registry first (cross-category uniqueness!)
            await tx.insert(bvaReferralCodes).values({
              code: candidateCode,
              codeFormat,
              ownerType: 'MEMBER',
              ownerRefId: candidateCode,
              ownerDisplayName: cleanFullName,
              jurisdictionId: wardJurisdiction,
              assignedWardId: residentialWardId,
              assignedWardNumber: residentialWardNumber,
              status: 'active',
              validFrom: todayIso,
              expiresAt: null
            });

            // 2. Store sanitized member photo
            await tx.insert(bvaMemberPhotos).values({
              objectKey: photoObjectKey,
              mimeType: sanitizedPhoto.mimeType,
              byteSize: sanitizedPhoto.byteLength,
              sha256: photoSha256,
              dataBase64: photoBase64
            });

            // 3. Store membership record (same permanent BVA-XXXXX code!)
            const rows = await tx
              .insert(bvaMemberships)
              .values({
                membershipCode: candidateCode,
                idempotencyKey: cleanIdempotency,
                fullName: cleanFullName,
                mobileNumberHash: mobileHash,
                mobileLast4,
                mobileNumberEncrypted: mobileEncrypted,
                dateOfBirth: cleanDob,
                bloodGroup: cleanBloodGroup,
                stationTown: cleanStationTown,
                localityId: cleanLocalityId,
                locality: cleanLocality,
                pinCode: cleanPinCode,
                address: cleanAddress,
                cardLanguage: cleanLang,
                photoObjectKey,
                recordStatus: 'active',
                consentVoluntary: true,
                consentPublicCard: true,
                ownerFirebaseUid: params.ownerFirebaseUid || null,
                createdIpHash: ipHash,
                residentialWardId,
                residentialWardNumber,
                wardJurisdiction,
                wardBoundaryVersion,
                wardVerificationStatus,
                primaryEnrollmentSource,
                referrerMemberCode,
                referrerRepresentativeId,
                referrerRepresentativeWard,
                referrerNamedOwnerId,
                referralCodeUsed,
                qrTokenVersion: 1,
                qrStatus: 'active',
                gender: cleanGender,
                genderSelfDescribe: cleanGenderSelfDescribe,
                motherTongue: cleanMotherTongue,
                motherTongueOther: cleanMotherTongueOther,
                cardVersion: 1,
                cardStatus: 'issued',
                cardGeneratedAt: new Date(),
                recordVersion: 1,
                correctionStatus: 'none'
              })
              .returning({
                membershipCode: bvaMemberships.membershipCode,
                fullName: bvaMemberships.fullName,
                bloodGroup: bvaMemberships.bloodGroup,
                stationTown: bvaMemberships.stationTown,
                locality: bvaMemberships.locality,
                pinCode: bvaMemberships.pinCode,
                dateOfBirth: bvaMemberships.dateOfBirth,
                address: bvaMemberships.address,
                cardLanguage: bvaMemberships.cardLanguage,
                photoObjectKey: bvaMemberships.photoObjectKey,
                issuedAt: bvaMemberships.issuedAt,
                recordStatus: bvaMemberships.recordStatus,
                ownerFirebaseUid: bvaMemberships.ownerFirebaseUid,
                wardJurisdiction: bvaMemberships.wardJurisdiction,
                residentialWardId: bvaMemberships.residentialWardId,
                residentialWardNumber: bvaMemberships.residentialWardNumber,
                primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource
              });

            // 4. Record initial membership card issuance in immutable card history
            await tx.insert(bvaCardIssuances).values({
              membershipCode: candidateCode,
              cardVersion: 1,
              actionType: 'initial_issue',
              qrTokenVersion: 1,
              reason: 'Initial membership registration card issuance',
              actorType: 'system',
              actorEmail: null
            });

            // 5. Record single primary referral attribution (if any)
            if (primaryEnrollmentSource !== 'DIRECT' && referralCodeUsed) {
              await tx.insert(bvaReferralRecords).values({
                newMembershipCode: candidateCode,
                referralType: primaryEnrollmentSource,
                referralCodeUsed,
                referringMemberCode: referrerMemberCode,
                referringRepId: referrerRepresentativeId,
                referringRepWardNumber: referrerRepresentativeWard,
                referringNamedOwnerId: referrerNamedOwnerId,
                applicantConfirmed: params.input.referralConfirmed !== false,
                attributionStatus: 'active'
              });
            }

            return rows[0];
          });

          if (inserted) {
            const record = toPersonalRecord(inserted, params.publicOrigin);
            return {
              ok: true,
              created: true,
              record,
              personalAccessToken: signPersonalAccessToken(record.membershipCode)
            };
          }
        } catch (err) {
          if (err instanceof DuplicateMobileNumberError) {
            return DUPLICATE_MOBILE_RESPONSE;
          }
          const pgErr = getPgErrorCode(err);
          if (pgErr.code === '23505') {
            if (pgErr.constraint && pgErr.constraint.includes('idempotency')) {
              const raced = await db
                .select({
                  membershipCode: bvaMemberships.membershipCode,
                  fullName: bvaMemberships.fullName,
                  bloodGroup: bvaMemberships.bloodGroup,
                  stationTown: bvaMemberships.stationTown,
                  locality: bvaMemberships.locality,
                  pinCode: bvaMemberships.pinCode,
                  dateOfBirth: bvaMemberships.dateOfBirth,
                  address: bvaMemberships.address,
                  cardLanguage: bvaMemberships.cardLanguage,
                  photoObjectKey: bvaMemberships.photoObjectKey,
                  issuedAt: bvaMemberships.issuedAt,
                  recordStatus: bvaMemberships.recordStatus,
                  ownerFirebaseUid: bvaMemberships.ownerFirebaseUid,
                  wardJurisdiction: bvaMemberships.wardJurisdiction,
                  residentialWardId: bvaMemberships.residentialWardId,
                  residentialWardNumber: bvaMemberships.residentialWardNumber,
                  primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource
                })
                .from(bvaMemberships)
                .where(eq(bvaMemberships.idempotencyKey, cleanIdempotency))
                .limit(1);
              if (raced[0]) {
                recordIdempotentReplay();
                const record = toPersonalRecord(raced[0], params.publicOrigin);
                return {
                  ok: true,
                  created: false,
                  record,
                  personalAccessToken: signPersonalAccessToken(record.membershipCode)
                };
              }
            }
            // Collision on bva_referral_codes.code or bva_memberships.membership_code -> retry CSPRNG
            recordCollisionRetry();
            continue;
          }
          throw err;
        }
      }

      return {
        ok: false,
        status: 500,
        code: 'CODE_GENERATION_FAILED',
        message: 'Unable to issue a unique membership number right now. Please try again.'
      };
    } catch (error) {
      console.error('PostgresMembershipStore.createMembership failed:', error);
      throw new Error('Membership registration service is temporarily unavailable.', {
        cause: error
      });
    }
  }

  public async getPublicMembershipByCode(
    rawCode: string,
    publicOrigin: string
  ): Promise<PublicLookupResult> {
    const normalized = normalizeMembershipCode(rawCode);
    if (!isValidMembershipCode(normalized)) {
      return { found: false, reason: 'invalid-format' };
    }

    try {
      await ensurePostgresSchemaReady();
      // Strictly select ONLY deliberately public columns — never touch DOB, address, mobile, gender, or mother tongue
      const rows = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          fullName: bvaMemberships.fullName,
          bloodGroup: bvaMemberships.bloodGroup,
          stationTown: bvaMemberships.stationTown,
          locality: bvaMemberships.locality,
          cardLanguage: bvaMemberships.cardLanguage,
          photoObjectKey: bvaMemberships.photoObjectKey,
          issuedAt: bvaMemberships.issuedAt,
          recordStatus: bvaMemberships.recordStatus,
          qrStatus: bvaMemberships.qrStatus,
          cardVersion: bvaMemberships.cardVersion,
          ownerFirebaseUid: bvaMemberships.ownerFirebaseUid,
          wardJurisdiction: bvaMemberships.wardJurisdiction,
          residentialWardId: bvaMemberships.residentialWardId,
          residentialWardNumber: bvaMemberships.residentialWardNumber,
          primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource
        })
        .from(bvaMemberships)
        .where(eq(bvaMemberships.membershipCode, normalized))
        .limit(1);

      const row = rows[0];
      if (!row) {
        return { found: false, reason: 'not-found' };
      }
      if (row.recordStatus === 'revoked' || row.qrStatus === 'revoked') {
        return { found: false, reason: 'revoked' };
      }
      if (row.recordStatus !== 'active') {
        return { found: false, reason: 'inactive' };
      }

      return {
        found: true,
        record: toPublicRecord(row, publicOrigin)
      };
    } catch (error) {
      console.error('PostgresMembershipStore.getPublicMembershipByCode failed:', error);
      throw new Error('Membership lookup service is temporarily unavailable.', {
        cause: error
      });
    }
  }

  public async lookupMembershipsByMobile(
    rawMobile: string,
    publicOrigin: string
  ): Promise<MobileLookupResult> {
    if (!isValidIndianMobileFormat(rawMobile)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_MOBILE',
        message: 'Enter a valid 10-digit Indian mobile number.'
      };
    }

    const cleanMobile = normalizeMobileDigits(rawMobile);
    const last4 = cleanMobile.slice(-4);

    try {
      await ensurePostgresSchemaReady();
      const canUseEncryptedMobile = hasMobileNumberEncryptedColumn();
      // Uses idx_bva_memberships_mobile_last4_status for fast candidate lookup,
      // then verifies every candidate in constant time against its salted scrypt hash.
      const baseSelect = {
        membershipCode: bvaMemberships.membershipCode,
        fullName: bvaMemberships.fullName,
        bloodGroup: bvaMemberships.bloodGroup,
        stationTown: bvaMemberships.stationTown,
        locality: bvaMemberships.locality,
        cardLanguage: bvaMemberships.cardLanguage,
        photoObjectKey: bvaMemberships.photoObjectKey,
        issuedAt: bvaMemberships.issuedAt,
        recordStatus: bvaMemberships.recordStatus,
        qrStatus: bvaMemberships.qrStatus,
        cardVersion: bvaMemberships.cardVersion,
        ownerFirebaseUid: bvaMemberships.ownerFirebaseUid,
        wardJurisdiction: bvaMemberships.wardJurisdiction,
        residentialWardId: bvaMemberships.residentialWardId,
        residentialWardNumber: bvaMemberships.residentialWardNumber,
        primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource,
        mobileNumberHash: bvaMemberships.mobileNumberHash
      };

      const candidates = canUseEncryptedMobile
        ? await db
            .select({
              ...baseSelect,
              mobileNumberEncrypted: bvaMemberships.mobileNumberEncrypted
            })
            .from(bvaMemberships)
            .where(
              and(
                eq(bvaMemberships.mobileLast4, last4),
                eq(bvaMemberships.recordStatus, 'active')
              )
            )
            .orderBy(desc(bvaMemberships.issuedAt))
            .limit(50)
        : (
            await db
              .select(baseSelect)
              .from(bvaMemberships)
              .where(
                and(
                  eq(bvaMemberships.mobileLast4, last4),
                  eq(bvaMemberships.recordStatus, 'active')
                )
              )
              .orderBy(desc(bvaMemberships.issuedAt))
              .limit(50)
          ).map((r) => ({ ...r, mobileNumberEncrypted: null as string | null }));

      const matches: PublicMembershipCardRecord[] = [];
      for (const row of candidates) {
        if (row.qrStatus === 'revoked') continue;
        if (await verifyMobileNumberHashAsync(cleanMobile, row.mobileNumberHash)) {
          if (canUseEncryptedMobile && !row.mobileNumberEncrypted) {
            try {
              await db
                .update(bvaMemberships)
                .set({ mobileNumberEncrypted: encryptMemberMobile(cleanMobile) })
                .where(eq(bvaMemberships.membershipCode, row.membershipCode));
            } catch {
              // Best-effort backfill; never block public card lookup
            }
          }
          matches.push(toPublicRecord(row, publicOrigin));
          if (matches.length >= 10) break;
        }
      }

      if (matches.length === 0) {
        return {
          ok: false,
          status: 404,
          code: 'NOT_FOUND',
          message: 'No active saved membership card matches this mobile number.'
        };
      }

      return { ok: true, records: matches };
    } catch (error) {
      console.error('PostgresMembershipStore.lookupMembershipsByMobile failed:', error);
      throw new Error('Membership lookup service is temporarily unavailable.', {
        cause: error
      });
    }
  }

  public async unlockPersonalMembership(params: {
    rawCode: string;
    mobileNumber?: string;
    firebaseUid?: string | null;
    publicOrigin: string;
  }): Promise<PersonalUnlockResult> {
    const normalized = normalizeMembershipCode(params.rawCode);
    if (!isValidMembershipCode(normalized)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CODE',
        message: 'Invalid membership number format.'
      };
    }

    try {
      await ensurePostgresSchemaReady();
      const canUseEncryptedMobile = hasMobileNumberEncryptedColumn();
      const baseUnlockSelect = {
        membershipCode: bvaMemberships.membershipCode,
        fullName: bvaMemberships.fullName,
        bloodGroup: bvaMemberships.bloodGroup,
        stationTown: bvaMemberships.stationTown,
        locality: bvaMemberships.locality,
        pinCode: bvaMemberships.pinCode,
        dateOfBirth: bvaMemberships.dateOfBirth,
        address: bvaMemberships.address,
        cardLanguage: bvaMemberships.cardLanguage,
        photoObjectKey: bvaMemberships.photoObjectKey,
        issuedAt: bvaMemberships.issuedAt,
        recordStatus: bvaMemberships.recordStatus,
        mobileNumberHash: bvaMemberships.mobileNumberHash,
        ownerFirebaseUid: bvaMemberships.ownerFirebaseUid,
        wardJurisdiction: bvaMemberships.wardJurisdiction,
        residentialWardId: bvaMemberships.residentialWardId,
        residentialWardNumber: bvaMemberships.residentialWardNumber,
        primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource
      };

      const rows = canUseEncryptedMobile
        ? await db
            .select({
              ...baseUnlockSelect,
              mobileNumberEncrypted: bvaMemberships.mobileNumberEncrypted
            })
            .from(bvaMemberships)
            .where(eq(bvaMemberships.membershipCode, normalized))
            .limit(1)
        : (
            await db
              .select(baseUnlockSelect)
              .from(bvaMemberships)
              .where(eq(bvaMemberships.membershipCode, normalized))
              .limit(1)
          ).map((r) => ({ ...r, mobileNumberEncrypted: null as string | null }));

      const row = rows[0];
      if (!row || row.recordStatus !== 'active') {
        return {
          ok: false,
          status: 404,
          code: 'NOT_FOUND',
          message: 'No membership record matches this number.'
        };
      }

      const verifiedByFirebase = Boolean(
        params.firebaseUid &&
          row.ownerFirebaseUid &&
          params.firebaseUid === row.ownerFirebaseUid
      );

      const cleanMobile = normalizeMobileDigits(params.mobileNumber || '');
      const verifiedByMobile = Boolean(
        cleanMobile.length === 10 &&
          (await verifyMobileNumberHashAsync(cleanMobile, row.mobileNumberHash))
      );

      if (!verifiedByFirebase && !verifiedByMobile) {
        return {
          ok: false,
          status: 403,
          code: 'VERIFICATION_FAILED',
          message: 'Verification did not match the registered member details.'
        };
      }

      if (canUseEncryptedMobile && verifiedByMobile && !row.mobileNumberEncrypted) {
        try {
          await db
            .update(bvaMemberships)
            .set({ mobileNumberEncrypted: encryptMemberMobile(cleanMobile) })
            .where(eq(bvaMemberships.membershipCode, row.membershipCode));
        } catch {
          // Best-effort backfill; never block personal card unlock
        }
      }

      const record = toPersonalRecord(row, params.publicOrigin);
      return {
        ok: true,
        record,
        personalAccessToken: signPersonalAccessToken(record.membershipCode)
      };
    } catch (error) {
      console.error('PostgresMembershipStore.unlockPersonalMembership failed:', error);
      throw new Error('Unable to verify member access right now.', { cause: error });
    }
  }

  public async getPersonalMembershipByCode(
    rawCode: string,
    publicOrigin: string,
    accessCheck: { personalAccessToken?: string; firebaseUid?: string | null }
  ): Promise<PersonalUnlockResult> {
    const normalized = normalizeMembershipCode(rawCode);
    if (!isValidMembershipCode(normalized)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CODE',
        message: 'Invalid membership number format.'
      };
    }

    const tokenValid = Boolean(
      accessCheck.personalAccessToken &&
        verifyPersonalAccessToken(accessCheck.personalAccessToken, normalized)
    );

    if (!tokenValid && !accessCheck.firebaseUid) {
      return {
        ok: false,
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Member access verification is required to view personal card details.'
      };
    }

    try {
      await ensurePostgresSchemaReady();
      const rows = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          fullName: bvaMemberships.fullName,
          bloodGroup: bvaMemberships.bloodGroup,
          stationTown: bvaMemberships.stationTown,
          locality: bvaMemberships.locality,
          pinCode: bvaMemberships.pinCode,
          dateOfBirth: bvaMemberships.dateOfBirth,
          address: bvaMemberships.address,
          cardLanguage: bvaMemberships.cardLanguage,
          photoObjectKey: bvaMemberships.photoObjectKey,
          issuedAt: bvaMemberships.issuedAt,
          recordStatus: bvaMemberships.recordStatus,
          ownerFirebaseUid: bvaMemberships.ownerFirebaseUid,
          wardJurisdiction: bvaMemberships.wardJurisdiction,
          residentialWardId: bvaMemberships.residentialWardId,
          residentialWardNumber: bvaMemberships.residentialWardNumber,
          primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource
        })
        .from(bvaMemberships)
        .where(eq(bvaMemberships.membershipCode, normalized))
        .limit(1);

      const row = rows[0];
      if (!row || row.recordStatus !== 'active') {
        return {
          ok: false,
          status: 404,
          code: 'NOT_FOUND',
          message: 'No membership record matches this number.'
        };
      }

      const firebaseMatch = Boolean(
        accessCheck.firebaseUid &&
          row.ownerFirebaseUid &&
          accessCheck.firebaseUid === row.ownerFirebaseUid
      );

      if (!tokenValid && !firebaseMatch) {
        return {
          ok: false,
          status: 403,
          code: 'FORBIDDEN',
          message: 'You do not have access to personal details for this membership card.'
        };
      }

      const record = toPersonalRecord(row, publicOrigin);
      return {
        ok: true,
        record,
        personalAccessToken:
          accessCheck.personalAccessToken && tokenValid
            ? accessCheck.personalAccessToken
            : signPersonalAccessToken(record.membershipCode)
      };
    } catch (error) {
      console.error('PostgresMembershipStore.getPersonalMembershipByCode failed:', error);
      throw new Error('Unable to load personal card details right now.', { cause: error });
    }
  }

  public async getPhotoByObjectKey(objectKey: string): Promise<StoredPhotoPayload | null> {
    if (!PHOTO_OBJECT_KEY_REGEX.test(objectKey || '')) {
      return null;
    }
    try {
      const rows = await db
        .select({
          objectKey: bvaMemberPhotos.objectKey,
          mimeType: bvaMemberPhotos.mimeType,
          sha256: bvaMemberPhotos.sha256,
          dataBase64: bvaMemberPhotos.dataBase64
        })
        .from(bvaMemberPhotos)
        .where(eq(bvaMemberPhotos.objectKey, objectKey))
        .limit(1);

      const row = rows[0];
      if (!row) return null;
      return {
        objectKey: row.objectKey,
        mimeType: row.mimeType,
        buffer: Buffer.from(row.dataBase64, 'base64'),
        sha256: row.sha256
      };
    } catch (error) {
      console.error('PostgresMembershipStore.getPhotoByObjectKey failed:', error);
      throw new Error('Unable to load member photograph right now.', { cause: error });
    }
  }

  public async close(): Promise<void> {
    await closePostgresPool();
  }
}
