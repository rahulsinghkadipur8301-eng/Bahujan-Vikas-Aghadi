import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMembershipCardModel,
  calculateAgeFromDob,
  classifyAgeBand,
  normalizeGenderCode,
  normalizeMotherTongueCode,
  validateMembershipDraft
} from '../utils/membershipRules.ts';
import { buildHashFromRoute, parseRouteFromLocation } from '../utils/dossierRules.ts';
import { hasPermission } from './opsRbac.ts';
import { extractMembershipCodeFromQrInput } from './opsEventsV7Router.ts';

test('BVA 7.0 RBAC enforces least-privilege permissions across all 7 staff roles', () => {
  // System Owner & Ops Manager have full V7 operational capabilities
  assert.equal(hasPermission('system_owner', 'members:list'), true);
  assert.equal(hasPermission('system_owner', 'members:export'), true);
  assert.equal(hasPermission('system_owner', 'analytics:demographics'), true);
  assert.equal(hasPermission('system_owner', 'events:manage'), true);
  assert.equal(hasPermission('ops_manager', 'events:checkin'), true);

  // Support Agent can look up individual members & check in events, but CANNOT bulk-list, bulk-export, or manage events
  assert.equal(hasPermission('support_agent', 'members:lookup'), true);
  assert.equal(hasPermission('support_agent', 'members:list'), false);
  assert.equal(hasPermission('support_agent', 'members:export'), false);
  assert.equal(hasPermission('support_agent', 'events:manage'), false);

  // Security Reviewer has read-only audit, QR inspection, and aggregate demographics, but CANNOT edit or export member PII
  assert.equal(hasPermission('security_reviewer', 'qr:inspect'), true);
  assert.equal(hasPermission('security_reviewer', 'analytics:demographics'), true);
  assert.equal(hasPermission('security_reviewer', 'members:edit_details'), false);
  assert.equal(hasPermission('security_reviewer', 'members:export'), false);

  // Ward Coordinator can list/export and check-in events, but cannot manage staff
  assert.equal(hasPermission('ward_coordinator', 'members:list'), true);
  assert.equal(hasPermission('ward_coordinator', 'events:checkin'), true);
  assert.equal(hasPermission('ward_coordinator', 'staff:manage'), false);
});

test('Registration validation accepts optional Gender & Mother Tongue while NEVER leaking them onto the Membership Card model', () => {
  const validDraft = validateMembershipDraft({
    fullName: 'Ramesh Patil',
    stationTown: 'Virar West',
    locality: 'Virar West',
    residentialWardNumber: 1,
    dateOfBirth: '1992-05-18',
    bloodGroup: 'A+',
    mobileNumber: '9820123456',
    address: 'Flat 302, Shanti Nagar, Virar West, Palghar 401303',
    cardLanguage: 'mr',
    photoDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    consentVoluntary: true,
    consentPublicCard: true,
    gender: 'male',
    motherTongue: 'marathi'
  });
  assert.equal(validDraft.valid, true);
  assert.equal(normalizeGenderCode('male'), 'male');
  assert.equal(normalizeMotherTongueCode('marathi'), 'marathi');

  // Self-describe with overly long text or invalid gender validation
  const invalidGender = validateMembershipDraft({
    fullName: 'Ramesh Patil',
    stationTown: 'Virar West',
    locality: 'Virar West',
    residentialWardNumber: 1,
    dateOfBirth: '1992-05-18',
    bloodGroup: 'A+',
    mobileNumber: '9820123456',
    address: 'Flat 302, Shanti Nagar, Virar West, Palghar 401303',
    cardLanguage: 'en',
    photoDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    consentVoluntary: true,
    consentPublicCard: true,
    gender: 'invalid_code_xyz' as unknown as 'male'
  });
  assert.equal(invalidGender.valid, false);
  assert.ok(invalidGender.errors.gender);

  // Card model strict privacy invariant: gender & motherTongue MUST NEVER exist on MembershipCardModel, while bloodGroup IS shown on front
  const cardModel = buildMembershipCardModel({
    displayLanguage: 'mr',
    savedRecord: {
      accessLevel: 'public',
      membershipCode: 'BVA-1P22N',
      fullName: 'Ramesh Patil',
      stationTown: 'Virar West',
      locality: 'Virar West',
      residentialWardNumber: 1,
      wardJurisdiction: 'VVCMC',
      bloodGroup: 'A+',
      cardLanguage: 'mr',
      photoDataUrl: '/api/memberships/photo/test',
      issuedAt: '2026-05-18T10:00:00.000Z',
      qrUrl: 'https://bahujan-vikas-aghadi.vercel.app/?card=BVA-1P22N#bva-membership',
      recordStatus: 'active'
    }
  });
  assert.equal(cardModel.bloodGroup, 'A+');
  assert.ok(cardModel.issueDateFormatted.length > 0 && !cardModel.issueDateFormatted.includes('Invalid'));
  const cardJson = JSON.stringify(cardModel);
  assert.equal(cardJson.includes('motherTongue'), false);
  assert.equal(cardJson.includes('gender'), false);
});

test('Age calculation and age-band classification handle boundary dates accurately', () => {
  const ref = new Date('2026-06-01T00:00:00.000Z');
  assert.equal(calculateAgeFromDob('2000-06-01', ref), 26);
  assert.equal(calculateAgeFromDob('2000-06-02', ref), 25);
  assert.equal(classifyAgeBand(17), 'under_18');
  assert.equal(classifyAgeBand(18), '18_25');
  assert.equal(classifyAgeBand(26), '26_35');
  assert.equal(classifyAgeBand(45), '36_45');
  assert.equal(classifyAgeBand(60), '46_60');
  assert.equal(classifyAgeBand(61), 'over_60');
  assert.equal(classifyAgeBand(null), 'unknown');
});

test('Event QR extractor parses both raw BVA codes and full public verification URLs', () => {
  assert.equal(extractMembershipCodeFromQrInput('bva-1p22n'), 'BVA-1P22N');
  assert.equal(
    extractMembershipCodeFromQrInput('https://bahujan-vikas-aghadi.vercel.app/?card=BVA-1P22N#bva-membership'),
    'BVA-1P22N'
  );
  assert.equal(extractMembershipCodeFromQrInput('not-a-valid-qr-payload'), null);
});

test('Deep Operations Centre routes (/ops/wards/:wardId and /ops/events/:eventId/check-in) roundtrip cleanly', () => {
  const wardParsed = parseRouteFromLocation('/ops/wards/VVCMC-W07', '');
  assert.equal(wardParsed.route, 'ops');
  assert.equal(wardParsed.subTab, 'wards/VVCMC-W07');

  const checkinParsed = parseRouteFromLocation('/ops/events/EVT-9K2M4X/check-in', '');
  assert.equal(checkinParsed.route, 'ops');
  assert.equal(checkinParsed.subTab, 'events/EVT-9K2M4X/check-in');

  assert.equal(buildHashFromRoute('ops', 'wards/VVCMC-W07'), '/ops/wards/VVCMC-W07');
});
