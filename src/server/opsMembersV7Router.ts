import crypto from 'node:crypto';
import express from 'express';
import { SQL, and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  bvaAttendanceCorrections,
  bvaCardIssuances,
  bvaEventAttendance,
  bvaEvents,
  bvaExportAuditLogs,
  bvaMemberPhotos,
  bvaMemberRevisions,
  bvaMemberships,
  bvaOpsAuditLogs,
  bvaQrVerifications,
  bvaReferralRecords,
  bvaSavedFilterViews,
  bvaWardCorrections,
  bvaWards
} from '../db/schema.ts';
import {
  FIELD_LIMITS,
  buildPublicMembershipQrUrl,
  calculateAgeFromDob,
  formatGenderLabel,
  formatMotherTongueLabel,
  isValidIndianMobileFormat,
  isValidIndianPinCode,
  isValidMembershipCode,
  normalizeBloodGroupCode,
  normalizeGenderCode,
  normalizeIndianPinCode,
  normalizeMembershipCode,
  normalizeMobileDigits,
  normalizeMotherTongueCode,
  parseIsoCalendarDate,
  sanitizeCardText
} from '../utils/membershipRules.ts';
import {
  buildPhotoRouteUrl,
  hashMobileNumberAsync
} from './membershipSecurity.ts';
import { validateAndSanitizePhotoDataUrl } from './photoSanitizer.ts';
import {
  decryptMemberMobile,
  encryptMemberMobile,
  generateEntityId,
  maskAddress,
  maskDateOfBirth,
  maskMobileLast4
} from './opsCrypto.ts';
import { hasPermission } from './opsRbac.ts';
import {
  FilterGroup,
  compileOperationalFilterToSql,
  validateFilterTree
} from './filterEngine.ts';
import {
  ExportColumnDef,
  generateCsvExportBuffer,
  generateXlsxExportBuffer
} from './exportGenerator.ts';
import { OpsRequest, OpsV7Dependencies, formatIstTimestamp } from './opsV7Shared.ts';

export const MEMBER_EXPORT_COLUMNS: Record<string, { label: string; requiresPii?: boolean }> = {
  membershipCode: { label: 'Membership ID' },
  fullName: { label: 'Full Name' },
  mobileNumber: { label: 'Mobile Number', requiresPii: true },
  mobileMasked: { label: 'Mobile (Masked)' },
  dateOfBirth: { label: 'Date of Birth', requiresPii: true },
  age: { label: 'Age' },
  bloodGroup: { label: 'Blood Group' },
  gender: { label: 'Gender', requiresPii: true },
  motherTongue: { label: 'Mother Tongue', requiresPii: true },
  address: { label: 'Address', requiresPii: true },
  pinCode: { label: 'PIN Code' },
  wardNumber: { label: 'Ward No.' },
  wardName: { label: 'Ward Name' },
  locality: { label: 'Locality' },
  stationTown: { label: 'Station / Town' },
  cardLanguage: { label: 'Preferred Card Language' },
  registrationDate: { label: 'Registration Date (IST)' },
  registrationTime: { label: 'Registration Time (IST)' },
  recordStatus: { label: 'Membership Status' },
  primaryEnrollmentSource: { label: 'Referral Source' },
  referralCodeUsed: { label: 'Referring Code' },
  cardStatus: { label: 'Card Status' },
  cardVersion: { label: 'Card Version' },
  cardGeneratedAt: { label: 'Card Generated Date (IST)' },
  updatedAt: { label: 'Last Profile Update (IST)' },
  correctionStatus: { label: 'Correction Status' }
};

const MAX_OPERATIONAL_EXPORT_ROWS = 25000;

function formatIstDateOnly(d: Date | null | undefined): string {
  if (!d) return '';
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata'
  }).format(d);
}

function formatIstTimeOnly(d: Date | null | undefined): string {
  if (!d) return '';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  }).format(d);
}

export function createOpsMembersV7Router(deps: OpsV7Dependencies): express.Router {
  const router = express.Router();

  // 1. MASTER PAGINATED, SORTABLE, OPERATIONAL-FILTERABLE MEMBER QUERY
  router.post(
    '/members/query',
    express.json({ limit: '64kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('members:list'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const page = Math.max(1, Number(body.page) || 1);
      const pageSize = Math.min(100, Math.max(5, Number(body.pageSize) || 25));
      const search = typeof body.search === 'string' ? body.search.trim().slice(0, 80) : '';
      const wardIdFilter = typeof body.wardId === 'string' ? body.wardId.trim() : '';
      const sortBy = typeof body.sortBy === 'string' ? body.sortBy : 'issuedAt';
      const sortDir = body.sortDir === 'asc' ? 'asc' : 'desc';
      const filterTree = (body.filterTree || null) as FilterGroup | null;

      // Validate filter tree strictly under operational scope (blocks demographic outreach list queries!)
      const validation = validateFilterTree(filterTree, 'operational');
      if (!validation.valid) {
        return res.status(400).json({
          code: validation.containsDemographicFields
            ? 'DEMOGRAPHIC_FILTER_RESTRICTED'
            : 'INVALID_FILTER_QUERY',
          message: validation.errors[0] || 'Invalid filter configuration.',
          errors: validation.errors
        });
      }

      const conditions: SQL[] = [];
      if (wardIdFilter) {
        conditions.push(eq(bvaMemberships.residentialWardId, wardIdFilter));
      }
      if (search) {
        const pattern = `%${search.replace(/[%_\\]/g, (m: string) => `\\${m}`)}%`;
        const digitsOnly = search.replace(/\D+/g, '');
        const mobileLast4Pattern =
          digitsOnly.length >= 4 && digitsOnly.length <= 12
            ? `%${digitsOnly.slice(-4)}%`
            : pattern;
        const searchCond = or(
          ilike(bvaMemberships.membershipCode, pattern),
          ilike(bvaMemberships.fullName, pattern),
          ilike(bvaMemberships.bloodGroup, pattern),
          ilike(bvaMemberships.locality, pattern),
          ilike(bvaMemberships.stationTown, pattern),
          ilike(bvaMemberships.pinCode, pattern),
          ilike(bvaMemberships.mobileLast4, mobileLast4Pattern)
        );
        if (searchCond) conditions.push(searchCond);
      }

      const compiledFilter = compileOperationalFilterToSql(filterTree);
      if (compiledFilter) conditions.push(compiledFilter);

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const sortColumnMap = {
        issuedAt: bvaMemberships.issuedAt,
        fullName: bvaMemberships.fullName,
        membershipCode: bvaMemberships.membershipCode,
        bloodGroup: bvaMemberships.bloodGroup,
        wardNumber: bvaMemberships.residentialWardNumber,
        locality: bvaMemberships.locality,
        recordStatus: bvaMemberships.recordStatus,
        cardStatus: bvaMemberships.cardStatus,
        updatedAt: bvaMemberships.updatedAt
      };
      const sortCol =
        sortColumnMap[sortBy as keyof typeof sortColumnMap] || bvaMemberships.issuedAt;
      const orderExpr = sortDir === 'asc' ? asc(sortCol) : desc(sortCol);

      const canSeePii = hasPermission(staff.role, 'members:reveal_pii');

      try {
        const [totalRows, rows, allWards] = await Promise.all([
          db.select({ total: count() }).from(bvaMemberships).where(whereClause),
          db
            .select({
              membershipCode: bvaMemberships.membershipCode,
              fullName: bvaMemberships.fullName,
              mobileLast4: bvaMemberships.mobileLast4,
              mobileNumberEncrypted: bvaMemberships.mobileNumberEncrypted,
              dateOfBirth: bvaMemberships.dateOfBirth,
              bloodGroup: bvaMemberships.bloodGroup,
              gender: bvaMemberships.gender,
              genderSelfDescribe: bvaMemberships.genderSelfDescribe,
              motherTongue: bvaMemberships.motherTongue,
              motherTongueOther: bvaMemberships.motherTongueOther,
              address: bvaMemberships.address,
              pinCode: bvaMemberships.pinCode,
              stationTown: bvaMemberships.stationTown,
              locality: bvaMemberships.locality,
              residentialWardId: bvaMemberships.residentialWardId,
              residentialWardNumber: bvaMemberships.residentialWardNumber,
              wardJurisdiction: bvaMemberships.wardJurisdiction,
              cardLanguage: bvaMemberships.cardLanguage,
              photoObjectKey: bvaMemberships.photoObjectKey,
              recordStatus: bvaMemberships.recordStatus,
              primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource,
              referralCodeUsed: bvaMemberships.referralCodeUsed,
              referrerMemberCode: bvaMemberships.referrerMemberCode,
              cardVersion: bvaMemberships.cardVersion,
              cardStatus: bvaMemberships.cardStatus,
              cardGeneratedAt: bvaMemberships.cardGeneratedAt,
              recordVersion: bvaMemberships.recordVersion,
              correctionStatus: bvaMemberships.correctionStatus,
              issuedAt: bvaMemberships.issuedAt,
              updatedAt: bvaMemberships.updatedAt
            })
            .from(bvaMemberships)
            .where(whereClause)
            .orderBy(orderExpr, desc(bvaMemberships.id))
            .limit(pageSize)
            .offset((page - 1) * pageSize),
          db
            .select({
              wardId: bvaWards.wardId,
              wardNameEn: bvaWards.wardNameEn,
              wardNameMr: bvaWards.wardNameMr
            })
            .from(bvaWards)
        ]);

        const wardNameMap = new Map(allWards.map((w) => [w.wardId, w]));
        const total = Number(totalRows[0]?.total ?? 0);

        const items = rows.map((r) => {
          const wardMeta = r.residentialWardId ? wardNameMap.get(r.residentialWardId) : null;
          const age = calculateAgeFromDob(r.dateOfBirth);
          const decryptedMobile = canSeePii ? decryptMemberMobile(r.mobileNumberEncrypted) : null;
          return {
            membershipCode: r.membershipCode,
            fullName: r.fullName,
            photoUrl: buildPhotoRouteUrl(r.photoObjectKey),
            mobileNumber: decryptedMobile,
            mobileMasked: maskMobileLast4(r.mobileLast4),
            dateOfBirth: canSeePii ? r.dateOfBirth : maskDateOfBirth(r.dateOfBirth),
            age,
            bloodGroup: r.bloodGroup || null,
            gender: canSeePii ? r.gender : null,
            genderDisplay: canSeePii
              ? formatGenderLabel(r.gender, r.genderSelfDescribe, 'en')
              : 'Restricted',
            motherTongue: canSeePii ? r.motherTongue : null,
            motherTongueDisplay: canSeePii
              ? formatMotherTongueLabel(r.motherTongue, r.motherTongueOther, 'en')
              : 'Restricted',
            address: canSeePii ? r.address : maskAddress(r.address),
            pinCode: r.pinCode || '',
            wardId: r.residentialWardId,
            wardNumber: r.residentialWardNumber,
            wardName: wardMeta?.wardNameEn || '',
            wardJurisdiction: r.wardJurisdiction,
            locality: r.locality,
            stationTown: r.stationTown,
            cardLanguage: r.cardLanguage,
            issuedAt: r.issuedAt.toISOString(),
            registrationDate: formatIstDateOnly(r.issuedAt),
            registrationTime: formatIstTimeOnly(r.issuedAt),
            recordStatus: r.recordStatus,
            primaryEnrollmentSource: r.primaryEnrollmentSource,
            referralCodeUsed: r.referralCodeUsed || '',
            referrerMemberCode: r.referrerMemberCode || '',
            cardVersion: r.cardVersion,
            cardStatus: r.cardStatus,
            cardGeneratedAt: (r.cardGeneratedAt || r.issuedAt).toISOString(),
            recordVersion: r.recordVersion,
            correctionStatus: r.correctionStatus,
            updatedAt: r.updatedAt.toISOString()
          };
        });

        return res.status(200).json({
          items,
          total,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
          filterSummary: validation.humanSummary,
          piiAuthorized: canSeePii
        });
      } catch (err) {
        console.error('POST /v7/members/query failed:', err);
        return res.status(503).json({
          code: 'QUERY_FAILED',
          message: 'Unable to query membership records right now.'
        });
      }
    }
  );

  // 2. COMPLETE 7-TAB MEMBER PROFILE
  router.get(
    '/members/:code/profile',
    deps.requireVerifiedStaff,
    deps.requirePermission('members:lookup'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const normalized = normalizeMembershipCode(String(req.params.code || ''));
      if (!isValidMembershipCode(normalized)) {
        return res.status(400).json({
          code: 'INVALID_CODE',
          message: 'Enter a valid BVA membership number.'
        });
      }

      const canSeePii = hasPermission(staff.role, 'members:reveal_pii');
      const canInspectQr = hasPermission(staff.role, 'qr:inspect');
      const canSeeAudit = hasPermission(staff.role, 'audit:read');

      try {
        const rows = await db
          .select()
          .from(bvaMemberships)
          .where(eq(bvaMemberships.membershipCode, normalized))
          .limit(1);
        const member = rows[0];
        if (!member) {
          return res.status(404).json({
            code: 'NOT_FOUND',
            message: 'No membership record matches this code.'
          });
        }

        const [
          wardRows,
          referralRows,
          wardCorrections,
          revisions,
          cardIssuances,
          qrVerifications,
          attendanceRows,
          attendanceCorrections,
          auditLogs
        ] = await Promise.all([
          member.residentialWardId
            ? db
                .select()
                .from(bvaWards)
                .where(eq(bvaWards.wardId, member.residentialWardId))
                .limit(1)
            : Promise.resolve([]),
          db
            .select()
            .from(bvaReferralRecords)
            .where(eq(bvaReferralRecords.newMembershipCode, normalized))
            .limit(1),
          db
            .select()
            .from(bvaWardCorrections)
            .where(eq(bvaWardCorrections.membershipCode, normalized))
            .orderBy(desc(bvaWardCorrections.correctedAt))
            .limit(50),
          db
            .select()
            .from(bvaMemberRevisions)
            .where(eq(bvaMemberRevisions.membershipCode, normalized))
            .orderBy(desc(bvaMemberRevisions.createdAt))
            .limit(50),
          db
            .select()
            .from(bvaCardIssuances)
            .where(eq(bvaCardIssuances.membershipCode, normalized))
            .orderBy(desc(bvaCardIssuances.issuedAt))
            .limit(50),
          canInspectQr
            ? db
                .select()
                .from(bvaQrVerifications)
                .where(eq(bvaQrVerifications.membershipCode, normalized))
                .orderBy(desc(bvaQrVerifications.verifiedAt))
                .limit(50)
            : Promise.resolve([]),
          db
            .select({
              id: bvaEventAttendance.id,
              eventId: bvaEventAttendance.eventId,
              eventTitle: bvaEvents.title,
              eventVenue: bvaEvents.venue,
              eventStartAt: bvaEvents.startAt,
              sessionKey: bvaEventAttendance.sessionKey,
              checkinMethod: bvaEventAttendance.checkinMethod,
              attendanceStatus: bvaEventAttendance.attendanceStatus,
              staffEmail: bvaEventAttendance.staffEmail,
              note: bvaEventAttendance.note,
              checkedInAt: bvaEventAttendance.checkedInAt
            })
            .from(bvaEventAttendance)
            .innerJoin(bvaEvents, eq(bvaEventAttendance.eventId, bvaEvents.eventId))
            .where(eq(bvaEventAttendance.membershipCode, normalized))
            .orderBy(desc(bvaEventAttendance.checkedInAt))
            .limit(50),
          db
            .select()
            .from(bvaAttendanceCorrections)
            .where(eq(bvaAttendanceCorrections.membershipCode, normalized))
            .orderBy(desc(bvaAttendanceCorrections.correctedAt))
            .limit(50),
          canSeeAudit
            ? db
                .select()
                .from(bvaOpsAuditLogs)
                .where(eq(bvaOpsAuditLogs.targetRef, normalized))
                .orderBy(desc(bvaOpsAuditLogs.createdAt))
                .limit(60)
            : Promise.resolve([])
        ]);

        const publicOrigin = deps.resolvePublicOrigin(req);
        const qrUrl = publicOrigin ? buildPublicMembershipQrUrl(publicOrigin, member.membershipCode) : '';

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'MEMBER_PROFILE_VIEWED',
          targetRef: normalized,
          outcome: 'allowed',
          metadata: { piiAuthorized: canSeePii },
          clientIp: deps.getClientIp(req)
        });

        const ward = wardRows[0] || null;
        const decryptedMobile = canSeePii ? decryptMemberMobile(member.mobileNumberEncrypted) : null;
        return res.status(200).json({
          personal: {
            membershipCode: member.membershipCode,
            fullName: member.fullName,
            photoUrl: buildPhotoRouteUrl(member.photoObjectKey),
            mobileNumber: decryptedMobile,
            mobileMasked: maskMobileLast4(member.mobileLast4),
            mobileLast4: member.mobileLast4,
            dateOfBirth: canSeePii ? member.dateOfBirth : maskDateOfBirth(member.dateOfBirth),
            age: calculateAgeFromDob(member.dateOfBirth),
            bloodGroup: member.bloodGroup || null,
            gender: canSeePii ? member.gender : null,
            genderSelfDescribe: canSeePii ? member.genderSelfDescribe : null,
            genderDisplay: canSeePii
              ? formatGenderLabel(member.gender, member.genderSelfDescribe, 'en')
              : 'Restricted',
            motherTongue: canSeePii ? member.motherTongue : null,
            motherTongueOther: canSeePii ? member.motherTongueOther : null,
            motherTongueDisplay: canSeePii
              ? formatMotherTongueLabel(member.motherTongue, member.motherTongueOther, 'en')
              : 'Restricted',
            address: canSeePii ? member.address : maskAddress(member.address),
            pinCode: member.pinCode || '',
            stationTown: member.stationTown || member.locality,
            locality: member.locality,
            residentialWardId: member.residentialWardId,
            residentialWardNumber: member.residentialWardNumber,
            wardNameEn: ward?.wardNameEn || '',
            wardNameMr: ward?.wardNameMr || '',
            wardJurisdiction: member.wardJurisdiction,
            wardBoundaryVersion: member.wardBoundaryVersion,
            wardVerificationStatus: member.wardVerificationStatus,
            cardLanguage: member.cardLanguage,
            recordStatus: member.recordStatus,
            qrStatus: member.qrStatus,
            qrTokenVersion: member.qrTokenVersion,
            qrUrl,
            cardVersion: member.cardVersion,
            cardStatus: member.cardStatus,
            cardGeneratedAt: (member.cardGeneratedAt || member.issuedAt).toISOString(),
            recordVersion: member.recordVersion,
            correctionStatus: member.correctionStatus,
            lastEditedByStaffEmail: member.lastEditedByStaffEmail || null,
            issuedAt: member.issuedAt.toISOString(),
            updatedAt: member.updatedAt.toISOString(),
            piiAuthorized: canSeePii
          },
          registrationHistory: {
            issuedAt: member.issuedAt.toISOString(),
            issuedAtIst: formatIstTimestamp(member.issuedAt),
            primaryEnrollmentSource: member.primaryEnrollmentSource,
            referralCodeUsed: member.referralCodeUsed,
            referrerMemberCode: member.referrerMemberCode,
            referrerRepresentativeId: member.referrerRepresentativeId,
            referrerNamedOwnerId: member.referrerNamedOwnerId,
            wardVerificationStatus: member.wardVerificationStatus,
            consentVoluntary: member.consentVoluntary,
            consentPublicCard: member.consentPublicCard,
            referralRecord: referralRows[0] || null
          },
          cardIssuances: cardIssuances.map((c) => ({
            ...c,
            issuedAt: c.issuedAt.toISOString()
          })),
          editHistory: {
            revisions: revisions.map((rv) => ({
              ...rv,
              changedFields: (() => {
                try {
                  return JSON.parse(rv.changedFieldsJson);
                } catch {
                  return [];
                }
              })(),
              previousValues: (() => {
                try {
                  return JSON.parse(rv.previousJson);
                } catch {
                  return {};
                }
              })(),
              updatedValues: (() => {
                try {
                  return JSON.parse(rv.updatedJson);
                } catch {
                  return {};
                }
              })(),
              createdAt: rv.createdAt.toISOString()
            })),
            wardCorrections: wardCorrections.map((wc) => ({
              ...wc,
              correctedAt: wc.correctedAt.toISOString()
            }))
          },
          qrVerifications: qrVerifications.map((q) => ({
            ...q,
            verifiedAt: q.verifiedAt.toISOString()
          })),
          eventAttendance: {
            checkIns: attendanceRows.map((a) => ({
              ...a,
              eventStartAt: a.eventStartAt.toISOString(),
              checkedInAt: a.checkedInAt.toISOString()
            })),
            corrections: attendanceCorrections.map((ac) => ({
              ...ac,
              correctedAt: ac.correctedAt.toISOString()
            }))
          },
          auditLogs: auditLogs.map((al) => ({
            ...al,
            createdAt: al.createdAt.toISOString()
          }))
        });
      } catch (err) {
        console.error('GET /v7/members/:code/profile failed:', err);
        return res.status(503).json({
          code: 'PROFILE_UNAVAILABLE',
          message: 'Unable to load complete member profile right now.'
        });
      }
    }
  );

  // 3. COMPLETE AUDITED EDIT MEMBER (OPTIMISTIC CONCURRENCY + IMMUTABLE REVISION + CARD REGENERATION)
  router.patch(
    '/members/:code/edit',
    express.json({ limit: '1mb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('members:edit_details'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const normalized = normalizeMembershipCode(String(req.params.code || ''));
      if (!isValidMembershipCode(normalized)) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid membership code.' });
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const reason = typeof body.reason === 'string' ? sanitizeCardText(body.reason) : '';
      const expectedRecordVersion =
        typeof body.expectedRecordVersion === 'number' && Number.isInteger(body.expectedRecordVersion)
          ? body.expectedRecordVersion
          : null;

      if (reason.length < 5) {
        return res.status(400).json({
          code: 'REASON_REQUIRED',
          message: 'An administrative reason (at least 5 characters) is required for member edits.'
        });
      }

      try {
        const existingRows = await db
          .select()
          .from(bvaMemberships)
          .where(eq(bvaMemberships.membershipCode, normalized))
          .limit(1);
        const current = existingRows[0];
        if (!current) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Membership record not found.' });
        }

        if (expectedRecordVersion !== null && current.recordVersion !== expectedRecordVersion) {
          return res.status(409).json({
            code: 'CONCURRENT_MODIFICATION',
            message:
              'This member record was updated by another administrator while you were editing. Reload the profile and review the latest values before saving.',
            currentRecordVersion: current.recordVersion
          });
        }

        const updates: Record<string, unknown> = {};
        const prevDiff: Record<string, unknown> = {};
        const nextDiff: Record<string, unknown> = {};
        const changedFields: string[] = [];
        let cardVisibleChanged = false;
        let wardChangedTo: { wardId: string; wardNumber: number; boundaryVersion: string; jurisdiction: string } | null = null;
        let newPhotoPayload: { objectKey: string; mimeType: string; byteSize: number; sha256: string; dataBase64: string } | null = null;

        // Name
        if (typeof body.fullName === 'string') {
          const clean = sanitizeCardText(body.fullName);
          if (clean.length < FIELD_LIMITS.fullNameMin || clean.length > FIELD_LIMITS.fullNameMax) {
            return res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: `Full name must be between ${FIELD_LIMITS.fullNameMin} and ${FIELD_LIMITS.fullNameMax} characters.`
            });
          }
          if (clean !== current.fullName) {
            updates.fullName = clean;
            prevDiff.fullName = current.fullName;
            nextDiff.fullName = clean;
            changedFields.push('fullName');
            cardVisibleChanged = true;
          }
        }

        // Mobile number (stored as salted scrypt hash + AES-256-GCM encrypted at rest; never logged in plaintext)
        const rawMobileEdit =
          typeof body.mobileNumber === 'string' && body.mobileNumber.trim()
            ? body.mobileNumber
            : typeof body.mobile === 'string' && body.mobile.trim()
              ? body.mobile
              : '';
        if (rawMobileEdit) {
          if (!isValidIndianMobileFormat(rawMobileEdit)) {
            return res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: 'Enter a valid 10-digit Indian mobile number.'
            });
          }
          const cleanMob = normalizeMobileDigits(rawMobileEdit);
          const newHash = await hashMobileNumberAsync(cleanMob);
          const newLast4 = cleanMob.slice(-4);
          updates.mobileNumberHash = newHash;
          updates.mobileLast4 = newLast4;
          updates.mobileNumberEncrypted = encryptMemberMobile(cleanMob);
          prevDiff.mobileMasked = maskMobileLast4(current.mobileLast4);
          nextDiff.mobileMasked = maskMobileLast4(newLast4);
          changedFields.push('mobileNumber');
        }

        // Date of Birth
        if (typeof body.dateOfBirth === 'string' && body.dateOfBirth.trim()) {
          const cleanDob = body.dateOfBirth.trim();
          const parsed = parseIsoCalendarDate(cleanDob);
          if (!parsed || parsed.year < 1905) {
            return res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: 'Enter a valid YYYY-MM-DD date of birth.'
            });
          }
          if (cleanDob !== current.dateOfBirth) {
            updates.dateOfBirth = cleanDob;
            prevDiff.dateOfBirth = current.dateOfBirth;
            nextDiff.dateOfBirth = cleanDob;
            changedFields.push('dateOfBirth');
            cardVisibleChanged = true;
          }
        }

        // Blood Group (printed on FRONT of card)
        if (body.bloodGroup !== undefined) {
          const nextBloodGroup =
            body.bloodGroup === '' || body.bloodGroup === null
              ? null
              : normalizeBloodGroupCode(body.bloodGroup);
          if (body.bloodGroup !== '' && body.bloodGroup !== null && !nextBloodGroup) {
            return res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: 'Select a valid blood group (A+, A-, B+, B-, AB+, AB-, O+, O-).'
            });
          }
          if (nextBloodGroup !== (current.bloodGroup || null)) {
            updates.bloodGroup = nextBloodGroup;
            prevDiff.bloodGroup = current.bloodGroup || null;
            nextDiff.bloodGroup = nextBloodGroup;
            changedFields.push('bloodGroup');
            cardVisibleChanged = true;
          }
        }

        // Address
        if (typeof body.address === 'string') {
          const cleanAddr = sanitizeCardText(body.address);
          if (cleanAddr.length < FIELD_LIMITS.addressMin || cleanAddr.length > FIELD_LIMITS.addressMax) {
            return res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: `Address must be between ${FIELD_LIMITS.addressMin} and ${FIELD_LIMITS.addressMax} characters.`
            });
          }
          if (cleanAddr !== current.address) {
            updates.address = cleanAddr;
            prevDiff.address = current.address;
            nextDiff.address = cleanAddr;
            changedFields.push('address');
            cardVisibleChanged = true;
          }
        }

        // PIN Code
        if (typeof body.pinCode === 'string') {
          const cleanPin = normalizeIndianPinCode(body.pinCode);
          if (cleanPin && !isValidIndianPinCode(cleanPin)) {
            return res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: 'Enter a valid 6-digit Indian PIN code.'
            });
          }
          if (cleanPin !== (current.pinCode || '')) {
            updates.pinCode = cleanPin;
            prevDiff.pinCode = current.pinCode || '';
            nextDiff.pinCode = cleanPin;
            changedFields.push('pinCode');
          }
        }

        // Locality
        if (typeof body.locality === 'string') {
          const cleanLoc = sanitizeCardText(body.locality);
          if (cleanLoc.length < FIELD_LIMITS.localityMin || cleanLoc.length > FIELD_LIMITS.localityMax) {
            return res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: `Locality must be between ${FIELD_LIMITS.localityMin} and ${FIELD_LIMITS.localityMax} characters.`
            });
          }
          if (cleanLoc !== current.locality) {
            updates.locality = cleanLoc;
            prevDiff.locality = current.locality;
            nextDiff.locality = cleanLoc;
            changedFields.push('locality');
            cardVisibleChanged = true;
          }
        }

        // Station / Town
        if (typeof body.stationTown === 'string') {
          const cleanStation = sanitizeCardText(body.stationTown).toUpperCase();
          if (cleanStation.length >= FIELD_LIMITS.stationTownMin && cleanStation !== current.stationTown) {
            updates.stationTown = cleanStation;
            prevDiff.stationTown = current.stationTown;
            nextDiff.stationTown = cleanStation;
            changedFields.push('stationTown');
            cardVisibleChanged = true;
          }
        }

        // Card Language
        if (typeof body.cardLanguage === 'string' && ['mr', 'en', 'hi'].includes(body.cardLanguage)) {
          if (body.cardLanguage !== current.cardLanguage) {
            updates.cardLanguage = body.cardLanguage;
            prevDiff.cardLanguage = current.cardLanguage;
            nextDiff.cardLanguage = body.cardLanguage;
            changedFields.push('cardLanguage');
            cardVisibleChanged = true;
          }
        }

        // Optional Gender
        if (body.gender !== undefined) {
          const nextGender =
            body.gender === '' || body.gender === null ? null : normalizeGenderCode(body.gender);
          if (body.gender !== '' && body.gender !== null && !nextGender) {
            return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Invalid gender option.' });
          }
          const nextSelfDesc =
            nextGender === 'self_describe' && typeof body.genderSelfDescribe === 'string'
              ? sanitizeCardText(body.genderSelfDescribe).slice(0, FIELD_LIMITS.selfDescribeMax) || null
              : null;
          if (nextGender !== current.gender || nextSelfDesc !== current.genderSelfDescribe) {
            updates.gender = nextGender;
            updates.genderSelfDescribe = nextSelfDesc;
            prevDiff.gender = current.gender;
            nextDiff.gender = nextGender;
            changedFields.push('gender');
          }
        }

        // Optional Mother Tongue
        if (body.motherTongue !== undefined) {
          const nextMt =
            body.motherTongue === '' || body.motherTongue === null
              ? null
              : normalizeMotherTongueCode(body.motherTongue);
          if (body.motherTongue !== '' && body.motherTongue !== null && !nextMt) {
            return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Invalid mother tongue option.' });
          }
          const nextMtOther =
            nextMt === 'other' && typeof body.motherTongueOther === 'string'
              ? sanitizeCardText(body.motherTongueOther).slice(0, FIELD_LIMITS.motherTongueOtherMax) || null
              : null;
          if (nextMt !== current.motherTongue || nextMtOther !== current.motherTongueOther) {
            updates.motherTongue = nextMt;
            updates.motherTongueOther = nextMtOther;
            prevDiff.motherTongue = current.motherTongue;
            nextDiff.motherTongue = nextMt;
            changedFields.push('motherTongue');
          }
        }

        // Residential Ward (requires wards:correct_member_ward)
        if (typeof body.residentialWardId === 'string' && body.residentialWardId.trim()) {
          const nextWardId = body.residentialWardId.trim();
          if (nextWardId !== current.residentialWardId) {
            if (!hasPermission(staff.role, 'wards:correct_member_ward')) {
              return res.status(403).json({
                code: 'FORBIDDEN',
                message: 'Your role does not have permission to change a member residential ward.'
              });
            }
            const wardRows = await db
              .select()
              .from(bvaWards)
              .where(eq(bvaWards.wardId, nextWardId))
              .limit(1);
            const targetWard = wardRows[0];
            if (!targetWard) {
              return res.status(400).json({
                code: 'INVALID_WARD',
                message: 'Selected residential ward does not exist in the verified VVCMC directory.'
              });
            }
            wardChangedTo = {
              wardId: targetWard.wardId,
              wardNumber: targetWard.wardNumber,
              boundaryVersion: targetWard.boundaryVersion,
              jurisdiction: targetWard.jurisdiction
            };
            updates.residentialWardId = targetWard.wardId;
            updates.residentialWardNumber = targetWard.wardNumber;
            updates.wardJurisdiction = targetWard.jurisdiction;
            updates.wardBoundaryVersion = targetWard.boundaryVersion;
            updates.wardVerificationStatus = 'verified';
            prevDiff.residentialWard = current.residentialWardId;
            nextDiff.residentialWard = targetWard.wardId;
            changedFields.push('residentialWard');
            cardVisibleChanged = true;
          }
        }

        // Membership Status (requires members:cancel for status transitions)
        if (
          typeof body.recordStatus === 'string' &&
          ['active', 'cancelled', 'revoked'].includes(body.recordStatus) &&
          body.recordStatus !== current.recordStatus
        ) {
          if (!hasPermission(staff.role, 'members:cancel')) {
            return res.status(403).json({
              code: 'FORBIDDEN',
              message: 'Your role does not have permission to change membership status.'
            });
          }
          updates.recordStatus = body.recordStatus;
          if (body.recordStatus === 'revoked') {
            updates.qrStatus = 'revoked';
            updates.cardStatus = 'revoked';
          } else if (body.recordStatus === 'active') {
            updates.qrStatus = 'active';
            updates.cardStatus = 'regenerated';
          }
          prevDiff.recordStatus = current.recordStatus;
          nextDiff.recordStatus = body.recordStatus;
          changedFields.push('recordStatus');
        }

        // Optional Photograph Replacement
        if (typeof body.photoDataUrl === 'string' && body.photoDataUrl.startsWith('data:image/')) {
          const sanitized = validateAndSanitizePhotoDataUrl(body.photoDataUrl);
          if (!sanitized.ok) {
            return res.status(400).json({
              code: 'INVALID_PHOTO',
              message: sanitized.error
            });
          }
          const commaIdx = sanitized.dataUrl.indexOf(',');
          const b64 = commaIdx >= 0 ? sanitized.dataUrl.slice(commaIdx + 1) : '';
          const sha256 = crypto.createHash('sha256').update(Buffer.from(b64, 'base64')).digest('hex');
          newPhotoPayload = {
            objectKey: crypto.randomUUID(),
            mimeType: sanitized.mimeType,
            byteSize: sanitized.byteLength,
            sha256,
            dataBase64: b64
          };
          updates.photoObjectKey = newPhotoPayload.objectKey;
          prevDiff.photoObjectKey = current.photoObjectKey;
          nextDiff.photoObjectKey = newPhotoPayload.objectKey;
          changedFields.push('photo');
          cardVisibleChanged = true;
        }

        if (changedFields.length === 0) {
          return res.status(200).json({
            updated: false,
            message: 'No changes detected.',
            recordVersion: current.recordVersion,
            cardVersion: current.cardVersion
          });
        }

        const nextRecordVersion = current.recordVersion + 1;
        const nextCardVersion = cardVisibleChanged ? current.cardVersion + 1 : current.cardVersion;
        const now = new Date();
        const requestId = `edt_${crypto.randomUUID().slice(0, 12)}`;

        updates.recordVersion = nextRecordVersion;
        updates.correctionStatus = 'corrected';
        updates.lastEditedByStaffEmail = staff.email;
        updates.updatedAt = now;
        if (cardVisibleChanged && !updates.cardStatus) {
          updates.cardVersion = nextCardVersion;
          updates.cardStatus = 'regenerated';
          updates.cardGeneratedAt = now;
        }

        const updatedRows = await db.transaction(async (tx) => {
          if (newPhotoPayload) {
            await tx.insert(bvaMemberPhotos).values({
              objectKey: newPhotoPayload.objectKey,
              mimeType: newPhotoPayload.mimeType,
              byteSize: newPhotoPayload.byteSize,
              sha256: newPhotoPayload.sha256,
              dataBase64: newPhotoPayload.dataBase64
            });
          }

          // Atomic optimistic concurrency guard in WHERE clause
          const resRows = await tx
            .update(bvaMemberships)
            .set(updates)
            .where(
              and(
                eq(bvaMemberships.membershipCode, normalized),
                eq(bvaMemberships.recordVersion, current.recordVersion)
              )
            )
            .returning({
              membershipCode: bvaMemberships.membershipCode,
              recordVersion: bvaMemberships.recordVersion,
              cardVersion: bvaMemberships.cardVersion,
              cardStatus: bvaMemberships.cardStatus
            });

          if (resRows.length === 0) {
            return null;
          }

          await tx.insert(bvaMemberRevisions).values({
            membershipCode: normalized,
            changedFieldsJson: JSON.stringify(changedFields),
            previousJson: JSON.stringify(prevDiff),
            updatedJson: JSON.stringify(nextDiff),
            reason,
            staffEmail: staff.email,
            staffRole: staff.role,
            recordVersionBefore: current.recordVersion,
            recordVersionAfter: nextRecordVersion,
            approvalStatus: 'applied',
            approvedByStaffEmail:
              staff.role === 'system_owner' || staff.role === 'ops_manager' ? staff.email : null,
            requestId
          });

          if (wardChangedTo) {
            await tx.insert(bvaWardCorrections).values({
              membershipCode: normalized,
              previousWardId: current.residentialWardId,
              previousWardNumber: current.residentialWardNumber,
              newWardId: wardChangedTo.wardId,
              newWardNumber: wardChangedTo.wardNumber,
              boundaryVersion: wardChangedTo.boundaryVersion,
              reason,
              staffEmail: staff.email,
              staffRole: staff.role
            });
          }

          if (cardVisibleChanged) {
            await tx.insert(bvaCardIssuances).values({
              membershipCode: normalized,
              cardVersion: nextCardVersion,
              actionType: 'regeneration',
              qrTokenVersion: current.qrTokenVersion,
              reason: `Card regenerated after profile edit (${changedFields.join(', ')}): ${reason}`,
              actorType: 'staff',
              actorEmail: staff.email
            });
          }

          return resRows[0];
        });

        if (!updatedRows) {
          return res.status(409).json({
            code: 'CONCURRENT_MODIFICATION',
            message: 'Concurrent modification detected while saving. Please refresh and try again.'
          });
        }

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'MEMBER_PROFILE_EDITED',
          targetRef: normalized,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: {
            changedFields,
            recordVersionBefore: current.recordVersion,
            recordVersionAfter: nextRecordVersion,
            cardRegenerated: cardVisibleChanged,
            requestId
          },
          clientIp: deps.getClientIp(req)
        });

        return res.status(200).json({
          updated: true,
          membershipCode: normalized,
          changedFields,
          recordVersion: updatedRows.recordVersion,
          cardVersion: updatedRows.cardVersion,
          cardStatus: updatedRows.cardStatus,
          requestId
        });
      } catch (err) {
        console.error('PATCH /v7/members/:code/edit failed:', err);
        return res.status(503).json({
          code: 'EDIT_FAILED',
          message: 'Unable to save member edits right now.'
        });
      }
    }
  );

  // 4. EXPLICIT CARD REGENERATION / RECOVERY REISSUE (PRESERVES PERMANENT ID & QR)
  router.post(
    '/members/:code/regenerate-card',
    express.json({ limit: '16kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('members:card_qr_ops'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const normalized = normalizeMembershipCode(String(req.params.code || ''));
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const reason = typeof body.reason === 'string' ? sanitizeCardText(body.reason) : '';
      const actionType = body.actionType === 'recovery_reissue' ? 'recovery_reissue' : 'regeneration';

      if (!isValidMembershipCode(normalized)) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid membership code.' });
      }
      if (reason.length < 5) {
        return res.status(400).json({
          code: 'REASON_REQUIRED',
          message: 'Provide a reason (at least 5 characters) for regenerating or reissuing the card.'
        });
      }

      try {
        const rows = await db
          .select()
          .from(bvaMemberships)
          .where(eq(bvaMemberships.membershipCode, normalized))
          .limit(1);
        const member = rows[0];
        if (!member) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Membership record not found.' });
        }

        const nextCardVersion = member.cardVersion + 1;
        const now = new Date();

        await db.transaction(async (tx) => {
          await tx
            .update(bvaMemberships)
            .set({
              cardVersion: nextCardVersion,
              cardStatus: 'regenerated',
              cardGeneratedAt: now,
              updatedAt: now
            })
            .where(eq(bvaMemberships.membershipCode, normalized));

          await tx.insert(bvaCardIssuances).values({
            membershipCode: normalized,
            cardVersion: nextCardVersion,
            actionType,
            qrTokenVersion: member.qrTokenVersion,
            reason,
            actorType: 'staff',
            actorEmail: staff.email
          });
        });

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: actionType === 'recovery_reissue' ? 'CARD_RECOVERY_REISSUED' : 'CARD_REGENERATED',
          targetRef: normalized,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: { cardVersion: nextCardVersion, qrTokenVersion: member.qrTokenVersion },
          clientIp: deps.getClientIp(req)
        });

        return res.status(200).json({
          ok: true,
          membershipCode: normalized,
          cardVersion: nextCardVersion,
          cardStatus: 'regenerated',
          cardGeneratedAt: now.toISOString()
        });
      } catch (err) {
        console.error('POST /v7/members/:code/regenerate-card failed:', err);
        return res.status(503).json({
          code: 'REGENERATE_FAILED',
          message: 'Unable to regenerate membership card right now.'
        });
      }
    }
  );

  // 5. AUTHENTICATED OPERATIONAL CSV / XLSX EXPORT (MATCHES ACTIVE PERMITTED FILTERS + AUDIT LOGGED)
  router.post(
    '/members/export',
    express.json({ limit: '64kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('members:export'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const format = body.format === 'csv' ? 'csv' : 'xlsx';
      const search = typeof body.search === 'string' ? body.search.trim().slice(0, 80) : '';
      const wardIdFilter = typeof body.wardId === 'string' ? body.wardId.trim() : '';
      const purpose =
        typeof body.purpose === 'string' && body.purpose.trim()
          ? sanitizeCardText(body.purpose).slice(0, 200)
          : 'Authorized operational membership administration';
      const filterTree = (body.filterTree || null) as FilterGroup | null;
      const canSeePii = hasPermission(staff.role, 'members:reveal_pii');
      const requestedCols = Array.isArray(body.columns)
        ? body.columns.map(String)
        : [
            'membershipCode',
            'fullName',
            canSeePii ? 'mobileNumber' : 'mobileMasked',
            'wardNumber',
            'wardName',
            'locality',
            'registrationDate',
            'recordStatus',
            'cardStatus'
          ];

      const validation = validateFilterTree(filterTree, 'operational');
      if (!validation.valid) {
        return res.status(400).json({
          code: validation.containsDemographicFields
            ? 'DEMOGRAPHIC_FILTER_RESTRICTED'
            : 'INVALID_FILTER_QUERY',
          message: validation.errors[0] || 'Invalid filter configuration.'
        });
      }
      const selectedCols: ExportColumnDef[] = requestedCols
        .filter((k: string) => {
          const def = MEMBER_EXPORT_COLUMNS[k];
          if (!def) return false;
          if (def.requiresPii && !canSeePii) return false;
          return true;
        })
        .map((k: string) => ({ key: k, label: MEMBER_EXPORT_COLUMNS[k].label }));

      if (selectedCols.length === 0) {
        selectedCols.push(
          { key: 'membershipCode', label: 'Membership ID' },
          { key: 'fullName', label: 'Full Name' },
          { key: 'wardNumber', label: 'Ward No.' },
          { key: 'recordStatus', label: 'Membership Status' }
        );
      }

      const conditions: SQL[] = [];
      if (wardIdFilter) conditions.push(eq(bvaMemberships.residentialWardId, wardIdFilter));
      if (search) {
        const pattern = `%${search.replace(/[%_\\]/g, (m: string) => `\\${m}`)}%`;
        const digitsOnly = search.replace(/\D+/g, '');
        const mobileLast4Pattern =
          digitsOnly.length >= 4 && digitsOnly.length <= 12
            ? `%${digitsOnly.slice(-4)}%`
            : pattern;
        const searchCond = or(
          ilike(bvaMemberships.membershipCode, pattern),
          ilike(bvaMemberships.fullName, pattern),
          ilike(bvaMemberships.bloodGroup, pattern),
          ilike(bvaMemberships.locality, pattern),
          ilike(bvaMemberships.stationTown, pattern),
          ilike(bvaMemberships.pinCode, pattern),
          ilike(bvaMemberships.mobileLast4, mobileLast4Pattern)
        );
        if (searchCond) conditions.push(searchCond);
      }
      const compiledFilter = compileOperationalFilterToSql(filterTree);
      if (compiledFilter) conditions.push(compiledFilter);
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      try {
        const [rows, wards] = await Promise.all([
          db
            .select()
            .from(bvaMemberships)
            .where(whereClause)
            .orderBy(desc(bvaMemberships.issuedAt))
            .limit(MAX_OPERATIONAL_EXPORT_ROWS),
          db.select().from(bvaWards)
        ]);

        const wardMap = new Map(wards.map((w) => [w.wardId, w]));
        const exportId = generateEntityId('EXP');
        const requestId = `exp_${crypto.randomUUID().slice(0, 12)}`;
        const now = new Date();

        const filterParts: string[] = [];
        if (wardIdFilter) {
          const w = wardMap.get(wardIdFilter);
          filterParts.push(w ? `Ward ${w.wardNumber} (${w.wardNameEn})` : `Ward ${wardIdFilter}`);
        }
        if (search) filterParts.push(`Search: "${search}"`);
        if (validation.conditionCount > 0) filterParts.push(validation.humanSummary);
        const appliedFilters = filterParts.length > 0 ? filterParts.join(' AND ') : 'All records';

        const reportTitle = wardIdFilter
          ? `BVA Ward Operational Membership Report (${wardMap.get(wardIdFilter)?.wardNameEn || wardIdFilter})`
          : 'BVA Master Operational Membership Report';

        const exportRows = rows.map((r) => {
          const wardMeta = r.residentialWardId ? wardMap.get(r.residentialWardId) : null;
          const decryptedMobile = canSeePii ? decryptMemberMobile(r.mobileNumberEncrypted) : null;
          return {
            membershipCode: r.membershipCode,
            fullName: r.fullName,
            mobileNumber: decryptedMobile || maskMobileLast4(r.mobileLast4),
            mobileMasked: maskMobileLast4(r.mobileLast4),
            dateOfBirth: canSeePii ? r.dateOfBirth : maskDateOfBirth(r.dateOfBirth),
            age: calculateAgeFromDob(r.dateOfBirth) ?? '',
            bloodGroup: r.bloodGroup || '',
            gender: canSeePii ? formatGenderLabel(r.gender, r.genderSelfDescribe, 'en') : '',
            motherTongue: canSeePii
              ? formatMotherTongueLabel(r.motherTongue, r.motherTongueOther, 'en')
              : '',
            address: canSeePii ? r.address : maskAddress(r.address),
            pinCode: r.pinCode || '',
            wardNumber: r.residentialWardNumber ?? '',
            wardName: wardMeta?.wardNameEn || '',
            locality: r.locality,
            stationTown: r.stationTown,
            cardLanguage: r.cardLanguage.toUpperCase(),
            registrationDate: formatIstDateOnly(r.issuedAt),
            registrationTime: formatIstTimeOnly(r.issuedAt),
            recordStatus: r.recordStatus,
            primaryEnrollmentSource: r.primaryEnrollmentSource,
            referralCodeUsed: r.referralCodeUsed || '',
            cardStatus: r.cardStatus,
            cardVersion: `v${r.cardVersion}`,
            cardGeneratedAt: formatIstTimestamp(r.cardGeneratedAt || r.issuedAt),
            updatedAt: formatIstTimestamp(r.updatedAt),
            correctionStatus: r.correctionStatus
          };
        });

        const metadata = {
          exportId,
          reportTitle,
          generatedAtIst: formatIstTimestamp(now),
          requestedBy: staff.email,
          requestedRole: staff.role,
          appliedFilters,
          recordCount: exportRows.length,
          purpose
        };

        const buffer =
          format === 'csv'
            ? generateCsvExportBuffer({ metadata, columns: selectedCols, rows: exportRows })
            : generateXlsxExportBuffer({ metadata, columns: selectedCols, rows: exportRows });

        await db.insert(bvaExportAuditLogs).values({
          exportId,
          exportCategory: wardIdFilter ? 'ward_report' : 'operational_members',
          format,
          reportTitle,
          filterSummaryJson: JSON.stringify({ appliedFilters, wardId: wardIdFilter || null, search }),
          selectedColumnsJson: JSON.stringify(selectedCols.map((c) => c.key)),
          recordCount: exportRows.length,
          purpose,
          staffEmail: staff.email,
          staffRole: staff.role,
          requestId
        });

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'OPERATIONAL_EXPORT_GENERATED',
          targetRef: exportId,
          outcome: 'allowed',
          reasonOrCase: purpose,
          metadata: {
            format,
            recordCount: exportRows.length,
            columns: selectedCols.map((c) => c.key),
            appliedFilters
          },
          clientIp: deps.getClientIp(req)
        });

        const filename = `bva-members-${exportId.toLowerCase()}.${format}`;
        res.setHeader(
          'Content-Type',
          format === 'csv'
            ? 'text/csv; charset=utf-8'
            : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('X-Export-Id', exportId);
        return res.status(200).send(buffer);
      } catch (err) {
        console.error('POST /v7/members/export failed:', err);
        return res.status(503).json({
          code: 'EXPORT_FAILED',
          message: 'Unable to generate export file right now.'
        });
      }
    }
  );

  // 6. SAVED FILTER VIEWS (SAVE / LIST / DELETE)
  router.get('/filter-views', deps.requireVerifiedStaff, async (req: OpsRequest, res) => {
    const staff = req.staff!;
    const scope = typeof req.query.scope === 'string' ? req.query.scope.trim() : '';
    try {
      const conds: SQL[] = [
        or(eq(bvaSavedFilterViews.createdByStaffEmail, staff.email), eq(bvaSavedFilterViews.isShared, true))!
      ];
      if (scope && ['members', 'ward', 'demographics'].includes(scope)) {
        conds.push(eq(bvaSavedFilterViews.scope, scope));
      }
      const views = await db
        .select()
        .from(bvaSavedFilterViews)
        .where(and(...conds))
        .orderBy(desc(bvaSavedFilterViews.updatedAt))
        .limit(50);

      return res.status(200).json({
        views: views.map((v) => ({
          viewId: v.viewId,
          scope: v.scope,
          name: v.name,
          filterTree: (() => {
            try {
              return JSON.parse(v.filterTreeJson);
            } catch {
              return { type: 'group', combinator: 'AND', children: [] };
            }
          })(),
          columns: (() => {
            try {
              return JSON.parse(v.columnsJson);
            } catch {
              return [];
            }
          })(),
          sort: (() => {
            try {
              return JSON.parse(v.sortJson);
            } catch {
              return {};
            }
          })(),
          createdByStaffEmail: v.createdByStaffEmail,
          isShared: v.isShared,
          updatedAt: v.updatedAt.toISOString()
        }))
      });
    } catch {
      return res.status(503).json({ code: 'VIEWS_UNAVAILABLE', message: 'Unable to load saved filter views.' });
    }
  });

  router.post(
    '/filter-views',
    express.json({ limit: '32kb' }),
    deps.requireVerifiedStaff,
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const scope =
        body.scope === 'ward' || body.scope === 'demographics' ? body.scope : 'members';
      const name = typeof body.name === 'string' ? sanitizeCardText(body.name).slice(0, 80) : '';
      const filterTree = (body.filterTree || { type: 'group', combinator: 'AND', children: [] }) as FilterGroup;

      if (name.length < 2) {
        return res.status(400).json({ code: 'INVALID_NAME', message: 'Provide a name for this filter view.' });
      }
      const validation = validateFilterTree(filterTree, scope === 'demographics' ? 'demographic' : 'operational');
      if (!validation.valid) {
        return res.status(400).json({
          code: 'INVALID_FILTER_QUERY',
          message: validation.errors[0] || 'Invalid filter view.'
        });
      }

      const viewId = generateEntityId('FLV');
      try {
        await db.insert(bvaSavedFilterViews).values({
          viewId,
          scope,
          name,
          filterTreeJson: JSON.stringify(filterTree),
          columnsJson: JSON.stringify(Array.isArray(body.columns) ? body.columns.slice(0, 30) : []),
          sortJson: JSON.stringify(body.sort && typeof body.sort === 'object' ? body.sort : {}),
          createdByStaffEmail: staff.email,
          isShared: Boolean(body.isShared)
        });
        return res.status(201).json({ ok: true, viewId, name });
      } catch {
        return res.status(503).json({ code: 'SAVE_VIEW_FAILED', message: 'Unable to save filter view.' });
      }
    }
  );

  router.delete('/filter-views/:viewId', deps.requireVerifiedStaff, async (req: OpsRequest, res) => {
    const staff = req.staff!;
    const viewId = String(req.params.viewId || '').trim();
    try {
      const rows = await db
        .select()
        .from(bvaSavedFilterViews)
        .where(eq(bvaSavedFilterViews.viewId, viewId))
        .limit(1);
      if (!rows[0]) return res.status(404).json({ code: 'NOT_FOUND', message: 'Saved view not found.' });
      if (rows[0].createdByStaffEmail !== staff.email && staff.role !== 'system_owner') {
        return res.status(403).json({ code: 'FORBIDDEN', message: 'Only the creator or System Owner can delete this view.' });
      }
      await db.delete(bvaSavedFilterViews).where(eq(bvaSavedFilterViews.viewId, viewId));
      return res.status(200).json({ ok: true });
    } catch {
      return res.status(503).json({ code: 'DELETE_VIEW_FAILED', message: 'Unable to delete filter view.' });
    }
  });

  return router;
}
