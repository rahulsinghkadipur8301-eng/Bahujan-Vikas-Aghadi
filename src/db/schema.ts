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

// BVA Membership System 3.0 — Enterprise-grade PostgreSQL tables designed for 500,000+ records
export const bvaMemberPhotos = pgTable('bva_member_photos', {
  objectKey: text('object_key').primaryKey(),
  mimeType: text('mime_type').notNull(),
  byteSize: integer('byte_size').notNull(),
  sha256: text('sha256').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const bvaMemberships = pgTable(
  'bva_memberships',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    membershipCode: text('membership_code').notNull().unique(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    fullName: text('full_name').notNull(),
    mobileNumberHash: text('mobile_number_hash').notNull(),
    mobileLast4: text('mobile_last4').notNull(),
    dateOfBirth: text('date_of_birth').notNull(),
    locality: text('locality').notNull(),
    address: text('address').notNull(),
    cardLanguage: text('card_language').notNull().default('mr'),
    photoObjectKey: text('photo_object_key')
      .notNull()
      .references(() => bvaMemberPhotos.objectKey, { onDelete: 'restrict' }),
    recordStatus: text('record_status').notNull().default('active'),
    consentVoluntary: boolean('consent_voluntary').notNull().default(true),
    consentPublicCard: boolean('consent_public_card').notNull().default(true),
    ownerFirebaseUid: text('owner_firebase_uid'),
    createdIpHash: text('created_ip_hash'),
    issuedAt: timestamp('issued_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('idx_bva_memberships_code').on(table.membershipCode),
    uniqueIndex('idx_bva_memberships_idem').on(table.idempotencyKey),
    index('idx_bva_memberships_owner_uid').on(table.ownerFirebaseUid),
    index('idx_bva_memberships_issued_at').on(table.issuedAt),
    index('idx_bva_memberships_mobile_hash').on(table.mobileNumberHash)
  ]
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
