import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decryptMfaSecret,
  encryptMfaSecret,
  generateBase32Secret,
  generateNamedReferralCode,
  generateRepresentativeReferralCode,
  generateTotpCode,
  hashStaffPassword,
  maskAddress,
  maskDateOfBirth,
  maskMobileLast4,
  validateStaffPasswordStrength,
  verifyStaffPassword,
  verifyTotpCode
} from './opsCrypto.ts';
import {
  ALL_STAFF_ROLES,
  applySmallLocalityPrivacyMask,
  hasPermission,
  reconcileEnrollmentTotals
} from './opsRbac.ts';
import {
  isValidReferralCodeFormat,
  isValidRepresentativeCode,
  normalizeRepresentativeCode
} from '../utils/membershipRules.ts';

test('staff password hashing uses unique scrypt salts and verifies in constant time', () => {
  const hashA = hashStaffPassword('BvaSecureOps#2026');
  const hashB = hashStaffPassword('BvaSecureOps#2026');
  assert.notEqual(hashA, hashB);
  assert.equal(verifyStaffPassword('BvaSecureOps#2026', hashA), true);
  assert.equal(verifyStaffPassword('WrongPassword#2026', hashA), false);
  assert.equal(validateStaffPasswordStrength('short').valid, false);
  assert.equal(validateStaffPasswordStrength('StrongOpsPass2026!').valid, true);
});

test('RFC-6238 TOTP generation and verification with AES-256-GCM secret roundtrip', () => {
  const secret = generateBase32Secret();
  assert.ok(secret.length >= 32);
  const encrypted = encryptMfaSecret(secret);
  assert.ok(encrypted.startsWith('gcm1:'));
  assert.equal(decryptMfaSecret(encrypted), secret);

  const now = 1_760_000_000_000;
  const code = generateTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyTotpCode(secret, code, 1, now), true);
  assert.equal(verifyTotpCode(secret, code, 1, now + 30_000), true);
  assert.equal(verifyTotpCode(secret, '000000', 0, now) && code !== '000000', false);
});

test('representative and named individual code generators enforce strict BVA-XXXXX, BVA-XXXX, and BVA-XXX Crockford formats with legacy compatibility', () => {
  const repCode = generateRepresentativeReferralCode(23);
  assert.match(repCode, /^BVA-[0-9A-HJKMNP-TV-Z]{5}$/);
  assert.equal(isValidRepresentativeCode(repCode), true);
  assert.equal(isValidReferralCodeFormat(repCode), true);

  const named4 = generateNamedReferralCode(4);
  assert.match(named4, /^BVA-[0-9A-HJKMNP-TV-Z]{4}$/);
  assert.equal(isValidReferralCodeFormat(named4), true);

  const named3 = generateNamedReferralCode(3);
  assert.match(named3, /^BVA-[0-9A-HJKMNP-TV-Z]{3}$/);
  assert.equal(isValidReferralCodeFormat(named3), true);

  // Legacy W0XX-XXXX representative codes remain valid for lookup/attribution
  assert.equal(normalizeRepresentativeCode('w023 7k4m'), 'W023-7K4M');
  assert.equal(isValidRepresentativeCode('W023-7K4M'), true);
  assert.equal(isValidRepresentativeCode('INVALID'), false);
});

test('7-role RBAC enforces least privilege across staff operations including referrals:manage', () => {
  assert.equal(ALL_STAFF_ROLES.length, 7);
  // Only system_owner can manage staff accounts
  assert.equal(hasPermission('system_owner', 'staff:manage'), true);
  assert.equal(hasPermission('ops_manager', 'staff:manage'), false);
  assert.equal(hasPermission('support_agent', 'staff:manage'), false);
  // Named & Global referral management restricted to system_owner, ops_manager, rep_coordinator
  assert.equal(hasPermission('system_owner', 'referrals:manage'), true);
  assert.equal(hasPermission('ops_manager', 'referrals:manage'), true);
  assert.equal(hasPermission('rep_coordinator', 'referrals:manage'), true);
  assert.equal(hasPermission('support_agent', 'referrals:manage'), false);
  assert.equal(hasPermission('ward_coordinator', 'referrals:manage'), false);
  assert.equal(hasPermission('security_reviewer', 'referrals:manage'), false);
  assert.equal(hasPermission('tech_operator', 'referrals:manage'), false);
  // Support agent can handle support & member assistance, not manage wards or reps
  assert.equal(hasPermission('support_agent', 'support:manage'), true);
  assert.equal(hasPermission('support_agent', 'members:lookup'), true);
  assert.equal(hasPermission('support_agent', 'reps:manage'), false);
  assert.equal(hasPermission('support_agent', 'wards:manage'), false);
  // Security reviewer has read-only audit & compliance access, zero write permissions
  assert.equal(hasPermission('security_reviewer', 'audit:read'), true);
  assert.equal(hasPermission('security_reviewer', 'members:edit_details'), false);
  assert.equal(hasPermission('security_reviewer', 'members:cancel'), false);
  // Ward coordinator manages wards & corrections, not rep codes
  assert.equal(hasPermission('ward_coordinator', 'wards:manage'), true);
  assert.equal(hasPermission('ward_coordinator', 'wards:correct_member_ward'), true);
  assert.equal(hasPermission('ward_coordinator', 'reps:manage'), false);
  // Rep coordinator manages representatives, not member PII reveal
  assert.equal(hasPermission('rep_coordinator', 'reps:manage'), true);
  assert.equal(hasPermission('rep_coordinator', 'members:reveal_pii'), false);
  // Tech operator reads health & audit, not member PII
  assert.equal(hasPermission('tech_operator', 'health:read'), true);
  assert.equal(hasPermission('tech_operator', 'members:reveal_pii'), false);
});

test('4-source enrollment attribution reconciliation and small-locality privacy suppression (<5)', () => {
  const balanced = reconcileEnrollmentTotals({
    totalIssued: 500_000,
    directCount: 250_000,
    repCount: 130_000,
    memberReferralCount: 75_000,
    namedPersonReferralCount: 45_000
  });
  assert.equal(balanced.balanced, true);
  assert.equal(balanced.sumOfSources, 500_000);
  assert.equal(balanced.discrepancy, 0);

  const unbalanced = reconcileEnrollmentTotals({
    totalIssued: 100,
    directCount: 50,
    repCount: 25,
    memberReferralCount: 15,
    namedPersonReferralCount: 5
  });
  assert.equal(unbalanced.balanced, false);
  assert.equal(unbalanced.discrepancy, 5);

  assert.equal(applySmallLocalityPrivacyMask(0).display, '0');
  assert.equal(applySmallLocalityPrivacyMask(3).suppressed, true);
  assert.equal(applySmallLocalityPrivacyMask(3).display, '<5 (Suppressed)');
  assert.equal(applySmallLocalityPrivacyMask(5).suppressed, false);
  assert.equal(applySmallLocalityPrivacyMask(5).display, '5');
});

test('PII masking helpers hide full mobile, DOB, and address by default', () => {
  assert.equal(maskMobileLast4('8421'), '••••••8421');
  assert.equal(maskDateOfBirth('1991-06-14'), '1991-••-••');
  assert.match(maskAddress('Flat 402, Shree Ganesh Tower, Virar West'), /\[Masked\]$/);
});
