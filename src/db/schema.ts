import { relations } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex
} from 'drizzle-orm/pg-core';

// Existing platform tables preserved intact
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid'),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetSlug: text('target_slug').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow()
});

export const cmsRecords = pgTable('cms_records', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull(),
  moduleType: text('module_type').notNull(),
  titleEn: text('title_en').notNull(),
  titleMr: text('title_mr').notNull(),
  titleHi: text('title_hi').notNull(),
  summaryEn: text('summary_en').notNull(),
  summaryMr: text('summary_mr').notNull(),
  summaryHi: text('summary_hi').notNull(),
  bodyEn: text('body_en').notNull(),
  bodyMr: text('body_mr').notNull(),
  bodyHi: text('body_hi').notNull(),
  eventDate: text('event_date').notNull(),
  decade: text('decade').notNull(),
  region: text('region').notNull(),
  category: text('category').notNull(),
  attributionType: text('attribution_type').notNull(),
  responsibleOrg: text('responsible_org').notNull(),
  verificationState: text('verification_state').notNull(),
  workflowStatus: text('workflow_status').notNull(),
  translationStatus: text('translation_status').notNull(),
  sourceTitle: text('source_title').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublisher: text('source_publisher').notNull(),
  mediaPath: text('media_path').notNull(),
  mediaCreator: text('media_creator').notNull(),
  mediaAttribution: text('media_attribution').notNull(),
  mediaPermission: text('media_permission').notNull(),
  isSampleStaging: boolean('is_sample_staging').notNull(),
  createdByUid: text('created_by_uid'),
  approvedByUid: text('approved_by_uid'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  publishedAt: timestamp('published_at')
});

// BVA Membership System 4.0 — Enterprise PostgreSQL tables designed for 500,000+ records
export const bvaMemberPhotos = pgTable('bva_member_photos', {
  objectKey: text('object_key').primaryKey(),
  mimeType: text('mime_type').notNull(),
  byteSize: integer('byte_size').notNull(),
  sha256: text('sha256').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const bvaWards = pgTable(
  'bva_wards',
  {
    wardId: text('ward_id').primaryKey(), // e.g. VVCMC-W24
    jurisdiction: text('jurisdiction').notNull().default('VVCMC'),
    wardNumber: integer('ward_number').notNull(),
    wardNameEn: text('ward_name_en').notNull(),
    wardNameMr: text('ward_name_mr').notNull(),
    wardNameHi: text('ward_name_hi').notNull(),
    assemblyConstituency: text('assembly_constituency').notNull().default(''),
    boundaryVersion: text('boundary_version').notNull().default('VVCMC-2026-v1'),
    effectiveDate: text('effective_date').notNull().default('2026-01-17'),
    sourceDocument: text('source_document').notNull().default('VVCMC Official Ward Delimitation & Jan 2026 Gazette'),
    verificationStatus: text('verification_status').notNull().default('verified'), // verified | provisional
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_wards_jurisdiction_num').on(table.jurisdiction, table.wardNumber)
  ]
);

// BVA Membership System 5.0 — Normalized Location Reference Model
export const bvaMunicipalJurisdictions = pgTable('bva_municipal_jurisdictions', {
  jurisdictionId: text('jurisdiction_id').primaryKey(), // e.g. VVCMC
  nameEn: text('name_en').notNull(),
  nameMr: text('name_mr').notNull(),
  nameHi: text('name_hi').notNull(),
  district: text('district').notNull().default('Palghar'),
  state: text('state').notNull().default('Maharashtra'),
  activeBoundaryVersion: text('active_boundary_version').notNull().default('VVCMC-2026-v1'),
  sourceDocument: text('source_document').notNull().default('VVCMC Official Ward Delimitation & Jan 2026 Gazette'),
  verificationStatus: text('verification_status').notNull().default('verified'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const bvaTownsStations = pgTable(
  'bva_towns_stations',
  {
    townId: text('town_id').primaryKey(), // e.g. VVCMC-VIRAR
    jurisdictionId: text('jurisdiction_id')
      .notNull()
      .references(() => bvaMunicipalJurisdictions.jurisdictionId, { onDelete: 'restrict' }),
    nameEn: text('name_en').notNull(),
    nameMr: text('name_mr').notNull(),
    nameHi: text('name_hi').notNull(),
    cardDisplayLabel: text('card_display_label').notNull(), // e.g. VIRAR, NALASOPARA, VASAI, NAIGAON
    sortOrder: integer('sort_order').notNull().default(10),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index('idx_bva_towns_jurisdiction').on(table.jurisdictionId)]
);

export const bvaLocalities = pgTable(
  'bva_localities',
  {
    localityId: text('locality_id').primaryKey(), // e.g. LOC-VIRAR-GLOBAL-CITY
    jurisdictionId: text('jurisdiction_id')
      .notNull()
      .references(() => bvaMunicipalJurisdictions.jurisdictionId, { onDelete: 'restrict' }),
    townId: text('town_id')
      .notNull()
      .references(() => bvaTownsStations.townId, { onDelete: 'restrict' }),
    nameEn: text('name_en').notNull(),
    nameMr: text('name_mr').notNull(),
    nameHi: text('name_hi').notNull(),
    pinCodesCsv: text('pin_codes_csv').notNull().default(''),
    verificationStatus: text('verification_status').notNull().default('verified'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_localities_town').on(table.townId),
    index('idx_bva_localities_jurisdiction').on(table.jurisdictionId)
  ]
);

export const bvaLocalityAliases = pgTable(
  'bva_locality_aliases',
  {
    id: serial('id').primaryKey(),
    localityId: text('locality_id')
      .notNull()
      .references(() => bvaLocalities.localityId, { onDelete: 'cascade' }),
    aliasText: text('alias_text').notNull(),
    normalizedAlias: text('normalized_alias').notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_loc_alias_unique').on(table.localityId, table.normalizedAlias),
    index('idx_bva_loc_alias_norm').on(table.normalizedAlias)
  ]
);

export const bvaWardLocalityRelations = pgTable(
  'bva_ward_locality_relations',
  {
    id: serial('id').primaryKey(),
    wardId: text('ward_id')
      .notNull()
      .references(() => bvaWards.wardId, { onDelete: 'cascade' }),
    localityId: text('locality_id')
      .notNull()
      .references(() => bvaLocalities.localityId, { onDelete: 'cascade' }),
    boundaryVersion: text('boundary_version').notNull().default('VVCMC-2026-v1'),
    matchType: text('match_type').notNull().default('primary'), // primary | neighboring
    noteEn: text('note_en').notNull().default('Your selected locality appears within this ward’s mapped area.')
  },
  (table) => [
    uniqueIndex('idx_bva_ward_loc_pair').on(table.wardId, table.localityId, table.boundaryVersion),
    index('idx_bva_ward_loc_locality').on(table.localityId),
    index('idx_bva_ward_loc_ward').on(table.wardId)
  ]
);

export const bvaRepresentatives = pgTable(
  'bva_representatives',
  {
    repId: text('rep_id').primaryKey(), // e.g. REP-7K4M9Q2X
    fullName: text('full_name').notNull(),
    roleType: text('role_type').notNull().default('ELECTED_NAGARSEVAK'), // ELECTED_NAGARSEVAK | AUTHORIZED_WARD_REPRESENTATIVE
    officeTitle: text('office_title').notNull(),
    jurisdiction: text('jurisdiction').notNull().default('VVCMC'),
    assignedWardId: text('assigned_ward_id').notNull(),
    assignedWardNumber: integer('assigned_ward_number').notNull(),
    termStart: text('term_start').notNull(),
    termEnd: text('term_end'),
    referralCode: text('referral_code').notNull().unique(), // Strict BVA-XXXXX (legacy W0XX-XXXX preserved)
    referralCodeStatus: text('referral_code_status').notNull().default('active'), // active | suspended | expired
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_reps_referral_code').on(table.referralCode),
    index('idx_bva_reps_ward').on(table.assignedWardNumber),
    index('idx_bva_reps_status').on(table.referralCodeStatus)
  ]
);

// Admin-Created Named Individual Referral Owners (BVA-XXX or BVA-XXXX)
export const bvaNamedReferralOwners = pgTable(
  'bva_named_referral_owners',
  {
    namedOwnerId: text('named_owner_id').primaryKey(), // e.g. NRO-7K4M9Q2X
    fullName: text('full_name').notNull(),
    roleCategory: text('role_category').notNull(), // e.g. Volunteer, Registration Coordinator, Ward Organizer
    jurisdictionId: text('jurisdiction_id'),
    assignedWardId: text('assigned_ward_id'),
    assignedWardNumber: integer('assigned_ward_number'),
    activeReferralCode: text('active_referral_code').notNull().unique(),
    status: text('status').notNull().default('active'), // active | suspended | expired
    validFrom: text('valid_from').notNull(),
    expiresAt: text('expires_at'),
    internalNotes: text('internal_notes').notNull().default(''),
    authorizedByStaffEmail: text('authorized_by_staff_email').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_named_owners_code').on(table.activeReferralCode),
    index('idx_bva_named_owners_status').on(table.status)
  ]
);

// GLOBAL SHARED REFERRAL CODE REGISTRY — Enforces strict cross-category uniqueness in PostgreSQL
// Member: BVA-XXXXX | Ward Representative: BVA-XXXXX | Admin Named Individual: BVA-XXX or BVA-XXXX
export const bvaReferralCodes = pgTable(
  'bva_referral_codes',
  {
    code: text('code').primaryKey(), // Normalized uppercase Crockford Base32 code (globally unique!)
    codeFormat: text('code_format').notNull(), // BVA-XXX | BVA-XXXX | BVA-XXXXX | LEGACY
    ownerType: text('owner_type').notNull(), // MEMBER | WARD_REPRESENTATIVE | NAMED_PERSON
    ownerRefId: text('owner_ref_id').notNull(), // membership_code | rep_id | named_owner_id
    ownerDisplayName: text('owner_display_name').notNull().default(''),
    jurisdictionId: text('jurisdiction_id'),
    assignedWardId: text('assigned_ward_id'),
    assignedWardNumber: integer('assigned_ward_number'),
    status: text('status').notNull().default('active'), // active | suspended | expired | replaced
    validFrom: text('valid_from').notNull(),
    expiresAt: text('expires_at'),
    replacedByCode: text('replaced_by_code'),
    createdByStaffEmail: text('created_by_staff_email'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_ref_codes_owner_type').on(table.ownerType),
    index('idx_bva_ref_codes_owner_ref').on(table.ownerRefId),
    index('idx_bva_ref_codes_status').on(table.status),
    index('idx_bva_ref_codes_format').on(table.codeFormat),
    index('idx_bva_ref_codes_created_at').on(table.createdAt),
    index('idx_bva_ref_codes_owner_created').on(table.ownerType, table.createdAt),
    index('idx_bva_ref_codes_status_created').on(table.status, table.createdAt)
  ]
);

export const bvaMemberships = pgTable(
  'bva_memberships',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    membershipCode: text('membership_code').notNull().unique(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    fullName: text('full_name').notNull(),
    mobileNumberHash: text('mobile_number_hash').notNull(),
    mobileLast4: text('mobile_last4').notNull(),
    mobileNumberEncrypted: text('mobile_number_encrypted'),
    dateOfBirth: text('date_of_birth').notNull(),
    bloodGroup: text('blood_group'), // A+ | A- | B+ | B- | AB+ | AB- | O+ | O- (Displayed on FRONT of card)
    stationTown: text('station_town').notNull().default(''), // Displayed on FRONT of card (e.g. VIRAR)
    localityId: text('locality_id'),
    locality: text('locality').notNull(),
    pinCode: text('pin_code').notNull().default(''),
    address: text('address').notNull(),
    cardLanguage: text('card_language').notNull().default('mr'),
    photoObjectKey: text('photo_object_key')
      .notNull()
      .references(() => bvaMemberPhotos.objectKey, { onDelete: 'restrict' }),
    recordStatus: text('record_status').notNull().default('active'), // active | cancelled | revoked
    consentVoluntary: boolean('consent_voluntary').notNull().default(true),
    consentPublicCard: boolean('consent_public_card').notNull().default(true),
    ownerFirebaseUid: text('owner_firebase_uid'),
    createdIpHash: text('created_ip_hash'),
    // Ward & Attribution Columns (Enterprise 5.0 — residential ward kept strictly distinct from referrer ward)
    residentialWardId: text('residential_ward_id'),
    residentialWardNumber: integer('residential_ward_number'),
    wardJurisdiction: text('ward_jurisdiction').notNull().default('VVCMC'),
    wardBoundaryVersion: text('ward_boundary_version').notNull().default('VVCMC-2026-v1'),
    wardVerificationStatus: text('ward_verification_status').notNull().default('unconfirmed'), // verified | confirmed_by_applicant | unconfirmed
    primaryEnrollmentSource: text('primary_enrollment_source').notNull().default('DIRECT'), // DIRECT | WARD_REPRESENTATIVE | MEMBER_REFERRAL | NAMED_PERSON_REFERRAL
    referrerMemberCode: text('referrer_member_code'),
    referrerRepresentativeId: text('referrer_representative_id'),
    referrerRepresentativeWard: integer('referrer_representative_ward'),
    referrerNamedOwnerId: text('referrer_named_owner_id'),
    referralCodeUsed: text('referral_code_used'),
    // QR Token Lifecycle (allows QR rotation/revocation without altering permanent membership_code)
    qrTokenVersion: integer('qr_token_version').notNull().default(1),
    qrStatus: text('qr_status').notNull().default('active'), // active | replaced | revoked
    // BVA 7.0 Optional Profile, Card Versioning & Concurrency Columns (strictly additive & backward-compatible)
    gender: text('gender'), // male | female | self_describe | prefer_not_to_say | null (NEVER shown on card or public QR)
    genderSelfDescribe: text('gender_self_describe'),
    motherTongue: text('mother_tongue'), // marathi | hindi | gujarati | ... | other | prefer_not_to_say | null (NEVER shown on card or public QR)
    motherTongueOther: text('mother_tongue_other'),
    cardVersion: integer('card_version').notNull().default(1),
    cardStatus: text('card_status').notNull().default('issued'), // issued | regenerated | pending | revoked
    cardGeneratedAt: timestamp('card_generated_at', { withTimezone: true }),
    recordVersion: integer('record_version').notNull().default(1),
    correctionStatus: text('correction_status').notNull().default('none'), // none | pending_review | corrected | approved
    lastEditedByStaffEmail: text('last_edited_by_staff_email'),
    issuedAt: timestamp('issued_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_memberships_code').on(table.membershipCode),
    uniqueIndex('idx_bva_memberships_idem').on(table.idempotencyKey),
    index('idx_bva_memberships_owner_uid').on(table.ownerFirebaseUid),
    index('idx_bva_memberships_issued_at').on(table.issuedAt),
    index('idx_bva_memberships_mobile_hash').on(table.mobileNumberHash),
    index('idx_bva_memberships_status').on(table.recordStatus),
    index('idx_bva_memberships_res_ward').on(table.residentialWardNumber),
    index('idx_bva_memberships_ward_id_issued').on(table.residentialWardId, table.issuedAt),
    index('idx_bva_memberships_source').on(table.primaryEnrollmentSource),
    index('idx_bva_memberships_ref_rep').on(table.referrerRepresentativeId),
    index('idx_bva_memberships_ref_member').on(table.referrerMemberCode),
    index('idx_bva_memberships_ref_named').on(table.referrerNamedOwnerId),
    index('idx_bva_memberships_blood_group').on(table.bloodGroup),
    index('idx_bva_memberships_gender').on(table.gender),
    index('idx_bva_memberships_mother_tongue').on(table.motherTongue),
    index('idx_bva_memberships_card_status').on(table.cardStatus),
    index('idx_bva_memberships_correction_status').on(table.correctionStatus),
    index('idx_bva_memberships_mobile_last4_status').on(table.mobileLast4, table.recordStatus, table.issuedAt),
    index('idx_bva_memberships_status_ward_source').on(
      table.recordStatus,
      table.residentialWardNumber,
      table.primaryEnrollmentSource
    ),
    index('idx_bva_memberships_issued_status').on(table.issuedAt, table.recordStatus)
  ]
);

export const bvaWardCorrections = pgTable(
  'bva_ward_corrections',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    membershipCode: text('membership_code').notNull(),
    previousWardId: text('previous_ward_id'),
    previousWardNumber: integer('previous_ward_number'),
    newWardId: text('new_ward_id').notNull(),
    newWardNumber: integer('new_ward_number').notNull(),
    boundaryVersion: text('boundary_version').notNull(),
    reason: text('reason').notNull(),
    staffEmail: text('staff_email').notNull(),
    staffRole: text('staff_role').notNull(),
    correctedAt: timestamp('corrected_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_ward_corr_code').on(table.membershipCode),
    index('idx_bva_ward_corr_at').on(table.correctedAt)
  ]
);

export const bvaReferralRecords = pgTable(
  'bva_referral_records',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    newMembershipCode: text('new_membership_code').notNull().unique(),
    referralType: text('referral_type').notNull(), // MEMBER_REFERRAL | WARD_REPRESENTATIVE | NAMED_PERSON_REFERRAL
    referralCodeUsed: text('referral_code_used').notNull(),
    referringMemberCode: text('referring_member_code'),
    referringRepId: text('referring_rep_id'),
    referringRepWardNumber: integer('referring_rep_ward_number'),
    referringNamedOwnerId: text('referring_named_owner_id'),
    applicantConfirmed: boolean('applicant_confirmed').notNull().default(true),
    attributionStatus: text('attribution_status').notNull().default('active'), // active | corrected | voided
    correctionNote: text('correction_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_ref_new_member').on(table.newMembershipCode),
    index('idx_bva_ref_rep_id').on(table.referringRepId),
    index('idx_bva_ref_member_code').on(table.referringMemberCode),
    index('idx_bva_ref_named_owner').on(table.referringNamedOwnerId),
    index('idx_bva_ref_code_used').on(table.referralCodeUsed),
    index('idx_bva_ref_created_at').on(table.createdAt)
  ]
);

export const bvaDuplicateCases = pgTable(
  'bva_duplicate_cases',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    caseNumber: text('case_number').notNull().unique(),
    flagType: text('flag_type').notNull(), // REPEATED_MOBILE | IDEMPOTENCY_RETRY | CONFLICTING_RECORD | AUTOMATED_BURST
    primaryMembershipCode: text('primary_membership_code').notNull(),
    relatedMembershipCode: text('related_membership_code'),
    summary: text('summary').notNull(),
    status: text('status').notNull().default('pending'), // pending | distinct_confirmed | clarification_requested | duplicate_resolved
    decisionNote: text('decision_note'),
    resolvedByStaffEmail: text('resolved_by_staff_email'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true })
  },
  (table) => [
    index('idx_bva_dup_status').on(table.status),
    index('idx_bva_dup_created_at').on(table.createdAt),
    index('idx_bva_dup_primary_code').on(table.primaryMembershipCode),
    index('idx_bva_dup_related_code').on(table.relatedMembershipCode)
  ]
);

export const bvaSupportCases = pgTable(
  'bva_support_cases',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    caseNumber: text('case_number').notNull().unique(),
    category: text('category').notNull(),
    status: text('status').notNull().default('open'), // open | in_progress | waiting_for_member | resolved | closed
    membershipCodeRef: text('membership_code_ref'),
    assignedStaffEmail: text('assigned_staff_email'),
    summary: text('summary').notNull(),
    resolutionNotes: text('resolution_notes'),
    createdByStaffEmail: text('created_by_staff_email').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_sup_status').on(table.status),
    index('idx_bva_sup_code').on(table.membershipCodeRef),
    index('idx_bva_sup_updated').on(table.updatedAt)
  ]
);

export const bvaStaffAccounts = pgTable(
  'bva_staff_accounts',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    role: text('role').notNull(), // system_owner | ops_manager | ward_coordinator | rep_coordinator | support_agent | security_reviewer | tech_operator
    passwordHash: text('password_hash').notNull(),
    mfaSecretEnc: text('mfa_secret_enc').notNull(),
    mfaEnabled: boolean('mfa_enabled').notNull().default(false),
    status: text('status').notNull().default('active'), // active | suspended
    failedLoginCount: integer('failed_login_count').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex('idx_bva_staff_email').on(table.email)]
);

export const bvaStaffSessions = pgTable(
  'bva_staff_sessions',
  {
    sessionId: text('session_id').primaryKey(),
    staffAccountId: integer('staff_account_id')
      .notNull()
      .references(() => bvaStaffAccounts.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    mfaVerified: boolean('mfa_verified').notNull().default(false),
    ipHash: text('ip_hash'),
    userAgent: text('user_agent').notNull().default(''),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_staff_sess_token').on(table.tokenHash),
    index('idx_bva_staff_sess_account').on(table.staffAccountId)
  ]
);

export const bvaOpsAuditLogs = pgTable(
  'bva_ops_audit_logs',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    staffEmail: text('staff_email').notNull(),
    staffRole: text('staff_role').notNull(),
    actionType: text('action_type').notNull(),
    targetRef: text('target_ref').notNull(),
    outcome: text('outcome').notNull(), // allowed | denied
    reasonOrCase: text('reason_or_case').notNull().default(''),
    metadataJson: text('metadata_json').notNull().default('{}'),
    ipHash: text('ip_hash'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_ops_audit_created').on(table.createdAt),
    index('idx_bva_ops_audit_actor').on(table.staffEmail),
    index('idx_bva_ops_audit_action').on(table.actionType),
    index('idx_bva_ops_audit_target_created').on(table.targetRef, table.createdAt)
  ]
);

export const bvaOpsTelemetryEvents = pgTable(
  'bva_ops_telemetry_events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    endpoint: text('endpoint').notNull(),
    statusCode: integer('status_code').notNull(),
    errorCode: text('error_code').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index('idx_bva_ops_telemetry_created').on(table.createdAt)]
);

// ============================================================================
// BVA 7.0 ADDITIVE TABLES — Revisions, Card Issuances, QR Verification History,
// Events, Attendance, Export Audits & Saved Filter Views
// ============================================================================

export const bvaMemberRevisions = pgTable(
  'bva_member_revisions',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    membershipCode: text('membership_code').notNull(),
    changedFieldsJson: text('changed_fields_json').notNull().default('[]'),
    previousJson: text('previous_json').notNull().default('{}'),
    updatedJson: text('updated_json').notNull().default('{}'),
    reason: text('reason').notNull(),
    staffEmail: text('staff_email').notNull(),
    staffRole: text('staff_role').notNull(),
    recordVersionBefore: integer('record_version_before').notNull().default(1),
    recordVersionAfter: integer('record_version_after').notNull().default(2),
    approvalStatus: text('approval_status').notNull().default('applied'), // applied | pending_approval | approved | rejected
    approvedByStaffEmail: text('approved_by_staff_email'),
    requestId: text('request_id').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_rev_member_created').on(table.membershipCode, table.createdAt),
    index('idx_bva_rev_staff').on(table.staffEmail),
    index('idx_bva_rev_approval').on(table.approvalStatus)
  ]
);

export const bvaCardIssuances = pgTable(
  'bva_card_issuances',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    membershipCode: text('membership_code').notNull(),
    cardVersion: integer('card_version').notNull().default(1),
    actionType: text('action_type').notNull(), // initial_issue | regeneration | recovery_reissue | qr_rotation | status_change
    qrTokenVersion: integer('qr_token_version').notNull().default(1),
    reason: text('reason').notNull().default(''),
    actorType: text('actor_type').notNull().default('system'), // system | staff
    actorEmail: text('actor_email'),
    issuedAt: timestamp('issued_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_card_iss_member_at').on(table.membershipCode, table.issuedAt),
    index('idx_bva_card_iss_action').on(table.actionType)
  ]
);

export const bvaQrVerifications = pgTable(
  'bva_qr_verifications',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    membershipCode: text('membership_code').notNull(),
    verificationResult: text('verification_result').notNull(), // valid | inactive | revoked | invalid
    verificationSource: text('verification_source').notNull(), // public_qr | ops_inspection | event_checkin
    staffEmail: text('staff_email'),
    eventId: text('event_id'),
    requestId: text('request_id').notNull().default(''),
    verifiedAt: timestamp('verified_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_qr_ver_member_at').on(table.membershipCode, table.verifiedAt),
    index('idx_bva_qr_ver_source_at').on(table.verificationSource, table.verifiedAt),
    index('idx_bva_qr_ver_event_at').on(table.eventId, table.verifiedAt)
  ]
);

export const bvaEvents = pgTable(
  'bva_events',
  {
    eventId: text('event_id').primaryKey(), // e.g. EVT-7K4M9Q2X
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    venue: text('venue').notNull(),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    checkinOpenAt: timestamp('checkin_open_at', { withTimezone: true }),
    checkinCloseAt: timestamp('checkin_close_at', { withTimezone: true }),
    status: text('status').notNull().default('draft'), // draft | scheduled | open | closed | cancelled
    organizerName: text('organizer_name').notNull().default(''),
    wardId: text('ward_id'),
    wardNumber: integer('ward_number'),
    capacity: integer('capacity'),
    allowMultiSession: boolean('allow_multi_session').notNull().default(false),
    createdByStaffEmail: text('created_by_staff_email').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_events_status_start').on(table.status, table.startAt),
    index('idx_bva_events_ward').on(table.wardId)
  ]
);

export const bvaEventStaffAssignments = pgTable(
  'bva_event_staff_assignments',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => bvaEvents.eventId, { onDelete: 'cascade' }),
    staffEmail: text('staff_email').notNull(),
    roleInEvent: text('role_in_event').notNull().default('scanner'), // manager | scanner
    assignedByStaffEmail: text('assigned_by_staff_email').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_event_staff_unique').on(table.eventId, table.staffEmail),
    index('idx_bva_event_staff_email').on(table.staffEmail)
  ]
);

export const bvaEventAttendance = pgTable(
  'bva_event_attendance',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => bvaEvents.eventId, { onDelete: 'cascade' }),
    membershipCode: text('membership_code').notNull(),
    sessionKey: text('session_key').notNull().default('main'),
    checkinMethod: text('checkin_method').notNull().default('qr_scan'), // qr_scan | manual_code | manual_correction
    attendanceStatus: text('attendance_status').notNull().default('checked_in'), // checked_in | corrected | voided
    staffEmail: text('staff_email').notNull(),
    note: text('note').notNull().default(''),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_event_att_unique').on(table.eventId, table.membershipCode, table.sessionKey),
    index('idx_bva_event_att_event_at').on(table.eventId, table.checkedInAt),
    index('idx_bva_event_att_member').on(table.membershipCode)
  ]
);

export const bvaEventScanEvents = pgTable(
  'bva_event_scan_events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => bvaEvents.eventId, { onDelete: 'cascade' }),
    membershipCodeRef: text('membership_code_ref').notNull(),
    scanOutcome: text('scan_outcome').notNull(), // checked_in | duplicate | invalid | revoked | inactive | outside_window | ward_mismatch | capacity_full | event_closed
    staffEmail: text('staff_email').notNull(),
    scannedAt: timestamp('scanned_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_event_scans_event_at').on(table.eventId, table.scannedAt),
    index('idx_bva_event_scans_outcome').on(table.eventId, table.scanOutcome)
  ]
);

export const bvaAttendanceCorrections = pgTable(
  'bva_attendance_corrections',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    attendanceId: integer('attendance_id').notNull(),
    eventId: text('event_id').notNull(),
    membershipCode: text('membership_code').notNull(),
    previousStatus: text('previous_status').notNull(),
    newStatus: text('new_status').notNull(),
    reason: text('reason').notNull(),
    staffEmail: text('staff_email').notNull(),
    correctedAt: timestamp('corrected_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_att_corr_event').on(table.eventId, table.correctedAt),
    index('idx_bva_att_corr_member').on(table.membershipCode)
  ]
);

export const bvaExportAuditLogs = pgTable(
  'bva_export_audit_logs',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    exportId: text('export_id').notNull().unique(),
    exportCategory: text('export_category').notNull(), // operational_members | aggregate_demographics | event_attendance | ward_report
    format: text('format').notNull(), // xlsx | csv | pdf
    reportTitle: text('report_title').notNull(),
    filterSummaryJson: text('filter_summary_json').notNull().default('{}'),
    selectedColumnsJson: text('selected_columns_json').notNull().default('[]'),
    recordCount: integer('record_count').notNull().default(0),
    purpose: text('purpose').notNull().default(''),
    staffEmail: text('staff_email').notNull(),
    staffRole: text('staff_role').notNull(),
    requestId: text('request_id').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_exports_created').on(table.createdAt),
    index('idx_bva_exports_staff').on(table.staffEmail),
    index('idx_bva_exports_category').on(table.exportCategory)
  ]
);

export const bvaSavedFilterViews = pgTable(
  'bva_saved_filter_views',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    viewId: text('view_id').notNull().unique(),
    scope: text('scope').notNull(), // members | ward | demographics
    name: text('name').notNull(),
    filterTreeJson: text('filter_tree_json').notNull(),
    columnsJson: text('columns_json').notNull().default('[]'),
    sortJson: text('sort_json').notNull().default('{}'),
    createdByStaffEmail: text('created_by_staff_email').notNull(),
    isShared: boolean('is_shared').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_bva_filter_views_scope').on(table.scope),
    index('idx_bva_filter_views_owner').on(table.createdByStaffEmail)
  ]
);

// ============================================================================
// BVA EVENT ATTENDANCE PORTAL — DEDICATED ORGANIZER AUTH & IDEMPOTENT CHECK-IN
// Strictly isolated from /api/ops staff accounts; additive tables only.
// ============================================================================

export const bvaEventOrganizerAccounts = pgTable(
  'bva_event_organizer_accounts',
  {
    id: serial('id').primaryKey(),
    username: text('username').notNull().unique(),
    displayName: text('display_name').notNull().default('BVA Event Organizer'),
    passwordHash: text('password_hash').notNull(),
    passwordSalt: text('password_salt').notNull(),
    credentialVersion: integer('credential_version').notNull().default(1),
    status: text('status').notNull().default('active'), // active | suspended
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    rotatedAt: timestamp('rotated_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex('idx_bva_event_org_username').on(table.username)]
);

export const bvaEventOrganizerSessions = pgTable(
  'bva_event_organizer_sessions',
  {
    sessionId: text('session_id').primaryKey(),
    accountId: integer('account_id').references(() => bvaEventOrganizerAccounts.id, {
      onDelete: 'cascade'
    }),
    username: text('username').notNull(),
    displayName: text('display_name').notNull().default('BVA Event Organizer'),
    tokenHash: text('token_hash').notNull().unique(),
    credentialVersion: integer('credential_version').notNull().default(1),
    ipHash: text('ip_hash'),
    userAgent: text('user_agent').notNull().default(''),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_event_org_sess_token').on(table.tokenHash),
    index('idx_bva_event_org_sess_user').on(table.username),
    index('idx_bva_event_org_sess_exp').on(table.expiresAt)
  ]
);

export const bvaEventCheckinRequests = pgTable(
  'bva_event_checkin_requests',
  {
    requestId: text('request_id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => bvaEvents.eventId, { onDelete: 'cascade' }),
    membershipCodeRef: text('membership_code_ref').notNull(),
    outcome: text('outcome').notNull(),
    responseJson: text('response_json').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index('idx_bva_event_checkin_req_event').on(table.eventId, table.createdAt)]
);

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(bvaMemberships)
}));

export const bvaMembershipsRelations = relations(bvaMemberships, ({ one }) => ({
  photo: one(bvaMemberPhotos, {
    fields: [bvaMemberships.photoObjectKey],
    references: [bvaMemberPhotos.objectKey]
  })
}));

