export type StaffRole =
  | 'system_owner'
  | 'ops_manager'
  | 'ward_coordinator'
  | 'rep_coordinator'
  | 'support_agent'
  | 'security_reviewer'
  | 'tech_operator';

export const ALL_STAFF_ROLES: readonly StaffRole[] = [
  'system_owner',
  'ops_manager',
  'ward_coordinator',
  'rep_coordinator',
  'support_agent',
  'security_reviewer',
  'tech_operator'
] as const;

export const STAFF_ROLE_LABELS: Record<StaffRole, { en: string; mr: string; summaryEn: string }> = {
  system_owner: {
    en: 'System Owner',
    mr: 'प्रणाली मालक',
    summaryEn: 'Full governance, staff & role administration, session revocation, security & operational oversight.'
  },
  ops_manager: {
    en: 'Membership Operations Manager',
    mr: 'सदस्यत्व व्यवस्थापन प्रमुख',
    summaryEn: 'Member record corrections, QR reissue/revocation, duplicate reviews, ward & referral governance.'
  },
  ward_coordinator: {
    en: 'Ward Records Coordinator',
    mr: 'प्रभाग नोंद समन्वयक',
    summaryEn: 'Official ward directory verification, aggregate ward reporting, and audited ward corrections.'
  },
  rep_coordinator: {
    en: 'Representative Records Coordinator',
    mr: 'प्रतिनिधी नोंद समन्वयक',
    summaryEn: 'Elected Nagarsevak & authorized ward representative assignments, BVA-XXXXX codes, and named referral code lifecycle.'
  },
  support_agent: {
    en: 'Member Support Agent',
    mr: 'सदस्य सहाय्य अधिकारी',
    summaryEn: 'Exact-code member assistance, support case workflows, and approved detail/QR help.'
  },
  security_reviewer: {
    en: 'Security & Privacy Reviewer',
    mr: 'सुरक्षा व गोपनीयता समीक्षक',
    summaryEn: 'Append-only audit log review, privacy compliance monitoring, and suspicious activity oversight.'
  },
  tech_operator: {
    en: 'Technical Operator',
    mr: 'तांत्रिक परिचालक',
    summaryEn: 'System health diagnostics, PostgreSQL connectivity, error telemetry, and QR infrastructure checks.'
  }
};

export type OpsPermission =
  | 'overview:read'
  | 'members:lookup'
  | 'members:list'
  | 'members:reveal_pii'
  | 'members:edit_details'
  | 'members:card_qr_ops'
  | 'members:cancel'
  | 'members:export'
  | 'analytics:demographics'
  | 'wards:read'
  | 'wards:manage'
  | 'wards:correct_member_ward'
  | 'reps:read'
  | 'reps:manage'
  | 'referrals:read'
  | 'referrals:manage'
  | 'duplicates:read'
  | 'duplicates:resolve'
  | 'support:read'
  | 'support:manage'
  | 'events:read'
  | 'events:manage'
  | 'events:checkin'
  | 'qr:inspect'
  | 'staff:read'
  | 'staff:manage'
  | 'audit:read'
  | 'health:read';

const ROLE_PERMISSIONS: Record<StaffRole, ReadonlySet<OpsPermission>> = {
  system_owner: new Set<OpsPermission>([
    'overview:read',
    'members:lookup',
    'members:list',
    'members:reveal_pii',
    'members:edit_details',
    'members:card_qr_ops',
    'members:cancel',
    'members:export',
    'analytics:demographics',
    'wards:read',
    'wards:manage',
    'wards:correct_member_ward',
    'reps:read',
    'reps:manage',
    'referrals:read',
    'referrals:manage',
    'duplicates:read',
    'duplicates:resolve',
    'support:read',
    'support:manage',
    'events:read',
    'events:manage',
    'events:checkin',
    'qr:inspect',
    'staff:read',
    'staff:manage',
    'audit:read',
    'health:read'
  ]),
  ops_manager: new Set<OpsPermission>([
    'overview:read',
    'members:lookup',
    'members:list',
    'members:reveal_pii',
    'members:edit_details',
    'members:card_qr_ops',
    'members:cancel',
    'members:export',
    'analytics:demographics',
    'wards:read',
    'wards:correct_member_ward',
    'reps:read',
    'referrals:read',
    'referrals:manage',
    'duplicates:read',
    'duplicates:resolve',
    'support:read',
    'support:manage',
    'events:read',
    'events:manage',
    'events:checkin',
    'qr:inspect',
    'audit:read',
    'health:read'
  ]),
  ward_coordinator: new Set<OpsPermission>([
    'overview:read',
    'members:lookup',
    'members:list',
    'members:export',
    'analytics:demographics',
    'wards:read',
    'wards:manage',
    'wards:correct_member_ward',
    'referrals:read',
    'support:read',
    'events:read',
    'events:manage',
    'events:checkin'
  ]),
  rep_coordinator: new Set<OpsPermission>([
    'overview:read',
    'wards:read',
    'reps:read',
    'reps:manage',
    'referrals:read',
    'referrals:manage',
    'events:read',
    'events:checkin'
  ]),
  support_agent: new Set<OpsPermission>([
    'overview:read',
    'members:lookup',
    'members:reveal_pii',
    'members:edit_details',
    'members:card_qr_ops',
    'wards:read',
    'referrals:read',
    'support:read',
    'support:manage',
    'events:read',
    'events:checkin',
    'qr:inspect'
  ]),
  security_reviewer: new Set<OpsPermission>([
    'overview:read',
    'members:lookup',
    'analytics:demographics',
    'wards:read',
    'reps:read',
    'referrals:read',
    'duplicates:read',
    'support:read',
    'events:read',
    'qr:inspect',
    'staff:read',
    'audit:read',
    'health:read'
  ]),
  tech_operator: new Set<OpsPermission>([
    'overview:read',
    'members:card_qr_ops',
    'qr:inspect',
    'health:read',
    'audit:read'
  ])
};

export function isValidStaffRole(raw: unknown): raw is StaffRole {
  return typeof raw === 'string' && (ALL_STAFF_ROLES as readonly string[]).includes(raw);
}

export function hasPermission(role: StaffRole, permission: OpsPermission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function getPermissionsForRole(role: StaffRole): OpsPermission[] {
  return Array.from(ROLE_PERMISSIONS[role] ?? []);
}

export const SUPPORT_CASE_CATEGORIES = [
  'lost_card_or_number',
  'qr_lookup_failure',
  'photo_reupload_request',
  'name_or_address_correction',
  'wrong_ward_correction',
  'language_change',
  'referral_code_issue',
  'duplicate_registration_help',
  'membership_cancellation_request',
  'privacy_data_request'
] as const;

export type SupportCaseCategory = (typeof SUPPORT_CASE_CATEGORIES)[number];

export const SUPPORT_CASE_STATUSES = [
  'open',
  'in_progress',
  'waiting_for_member',
  'resolved',
  'closed'
] as const;

export type SupportCaseStatus = (typeof SUPPORT_CASE_STATUSES)[number];

export const DUPLICATE_DECISIONS = [
  'pending',
  'distinct_confirmed',
  'clarification_requested',
  'duplicate_resolved'
] as const;

export type DuplicateCaseStatus = (typeof DUPLICATE_DECISIONS)[number];

export const SMALL_LOCALITY_PRIVACY_THRESHOLD = 5;

/**
 * Suppresses granular counts below privacy threshold (< 5) so narrow ward/locality segments
 * cannot be used to single out individual residents.
 */
export function applySmallLocalityPrivacyMask(
  count: number,
  threshold = SMALL_LOCALITY_PRIVACY_THRESHOLD
): { display: string; suppressed: boolean; numericValue: number | null } {
  if (count === 0) {
    return { display: '0', suppressed: false, numericValue: 0 };
  }
  if (count > 0 && count < threshold) {
    return { display: `<${threshold} (Suppressed)`, suppressed: true, numericValue: null };
  }
  return { display: String(count), suppressed: false, numericValue: count };
}

/**
 * Enforces the single-source attribution reconciliation invariant:
 * Total Issued = Direct + Ward Representative + Member Referral + Named-Person Referral.
 */
export function reconcileEnrollmentTotals(counts: {
  totalIssued: number;
  directCount: number;
  repCount: number;
  memberReferralCount: number;
  namedPersonReferralCount?: number;
}): {
  sumOfSources: number;
  balanced: boolean;
  discrepancy: number;
} {
  const named = counts.namedPersonReferralCount ?? 0;
  const sumOfSources = counts.directCount + counts.repCount + counts.memberReferralCount + named;
  const discrepancy = counts.totalIssued - sumOfSources;
  return {
    sumOfSources,
    balanced: discrepancy === 0,
    discrepancy
  };
}
