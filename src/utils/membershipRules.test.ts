import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPA_REVERSE_LINE_MR,
  CARD_EXPORT_PNG_HEIGHT,
  CARD_EXPORT_PNG_WIDTH,
  CARD_LOGICAL_HEIGHT,
  CARD_LOGICAL_WIDTH,
  CARD_PDF_HEIGHT_PT,
  CARD_PDF_WIDTH_PT,
  MEMBERSHIP_TAB_LABELS,
  PARTY_TAGLINE_MR,
  buildMembershipCardModel,
  buildPublicMembershipQrUrl,
  extractCardCodeFromLocation,
  formatCardDate,
  isAcceptablePublicOrigin,
  isValidIndianMobileFormat,
  isValidMembershipCode,
  normalizeMembershipCode,
  parseIsoCalendarDate,
  resolveAutoCardSide,
  validateMembershipDraft
} from './membershipRules';

test('card geometry, slogans, and exact bilingual tab labels match specification', () => {
  // Exact 3.375 x 2.125 inches (27:17)
  assert.equal(CARD_PDF_WIDTH_PT, 243);
  assert.equal(CARD_PDF_HEIGHT_PT, 153);
  assert.equal(CARD_LOGICAL_WIDTH / CARD_LOGICAL_HEIGHT, 27 / 17);
  assert.equal(CARD_EXPORT_PNG_WIDTH / CARD_EXPORT_PNG_HEIGHT, 27 / 17);

  assert.equal(MEMBERSHIP_TAB_LABELS.en.register, 'Become a BVA Member');
  assert.equal(MEMBERSHIP_TAB_LABELS.en.lookup, 'My BVA Membership Card');
  assert.equal(MEMBERSHIP_TAB_LABELS.mr.register, 'सदस्य व्हा');
  assert.equal(MEMBERSHIP_TAB_LABELS.mr.lookup, 'माझे सदस्य ओळखपत्र');

  assert.equal(PARTY_TAGLINE_MR, 'बहुजनांचा आवाज. विकासाचा ध्यास.');
  assert.equal(APPA_REVERSE_LINE_MR, 'आम्ही अप्पांचे, अप्पा आमचे.');
});

test('membership code normalization handles harmless spaces, case, and separators without altering ID', () => {
  const canonical = 'BVA-7K9M2-PQ4RX-8V3TW-6N5YH';
  assert.equal(isValidMembershipCode(canonical), true);
  assert.equal(normalizeMembershipCode('bva 7k9m2 pq4rx 8v3tw 6n5yh'), canonical);
  assert.equal(normalizeMembershipCode('  BVA-7K9M2_PQ4RX 8V3TW-6N5YH  '), canonical);
  assert.equal(normalizeMembershipCode('7K9M2PQ4RX8V3TW6N5YH'), canonical);

  // Crockford-excluded letters (I, L, O, U) must NOT be silently mutated into another ID
  assert.equal(isValidMembershipCode(normalizeMembershipCode('BVA-IIIII-LLLLL-OOOOO-UUUUU')), false);
});

test('date parsing and formatting handle partial dates cleanly without Invalid Date', () => {
  assert.deepEqual(parseIsoCalendarDate('1994-08-15'), { year: 1994, month: 8, day: 15 });
  assert.equal(parseIsoCalendarDate('2025-02-30'), null);
  assert.equal(parseIsoCalendarDate('1994-08-'), null);
  assert.equal(formatCardDate('', 'mr'), '');
  assert.equal(formatCardDate('1994-02-30', 'en'), '');
  assert.equal(formatCardDate('not-a-date', 'mr').includes('Invalid'), false);

  const formattedMr = formatCardDate('1994-08-15', 'mr');
  const formattedEn = formatCardDate('1994-08-15', 'en');
  assert.ok(formattedMr.length > 0 && !formattedMr.includes('Invalid'));
  assert.ok(formattedEn.includes('1994') && !formattedEn.includes('Invalid'));

  const issuedIst = formatCardDate('2026-04-10T20:30:00.000Z', 'en', {
    isServerTimestamp: true
  });
  // 20:30 UTC is 02:00 AM next day (Apr 11) in Asia/Kolkata (IST)
  assert.ok(issuedIst.includes('11'), `Expected IST date Apr 11, got ${issuedIst}`);
});

test('draft card model keeps blank fields genuinely empty with no fake ID or QR', () => {
  const blank = buildMembershipCardModel({
    draft: {},
    savedRecord: null,
    displayLanguage: 'mr'
  });
  assert.equal(blank.isIssued, false);
  assert.equal(blank.hasPersonalAccess, true);
  assert.equal(blank.fullName, '');
  assert.equal(blank.membershipCode, '');
  assert.equal(blank.issueDateFormatted, '');
  assert.equal(blank.qrUrl, '');
  assert.equal(blank.labels.appaLine, 'आम्ही अप्पांचे, अप्पा आमचे.');
});

test('saved card model distinguishes public lookup records from unlocked personal records', () => {
  const publicModel = buildMembershipCardModel({
    draft: {},
    savedRecord: {
      membershipCode: 'BVA-7K9M2-PQ4RX-8V3TW-6N5YH',
      fullName: 'संतोष पाटील',
      locality: 'विरार पश्चिम',
      cardLanguage: 'mr',
      photoDataUrl: '/api/memberships/photos/00000000-0000-4000-8000-000000000001',
      issuedAt: '2026-04-10T10:00:00.000Z',
      qrUrl: 'https://bva.example.org/?card=BVA-7K9M2-PQ4RX-8V3TW-6N5YH#bva-membership',
      recordStatus: 'active',
      accessLevel: 'public',
      hasLinkedGoogleAccount: false
    },
    displayLanguage: 'en'
  });
  assert.equal(publicModel.isIssued, true);
  assert.equal(publicModel.hasPersonalAccess, false);
  assert.equal(publicModel.dateOfBirthFormatted, '');
  assert.equal(publicModel.address, '');
  assert.ok(publicModel.labels.protectedReverseTitle.length > 0);

  const personalModel = buildMembershipCardModel({
    draft: {},
    savedRecord: {
      membershipCode: 'BVA-7K9M2-PQ4RX-8V3TW-6N5YH',
      fullName: 'संतोष पाटील',
      locality: 'विरार पश्चिम',
      dateOfBirth: '1989-11-04',
      address: 'B-204, Global City, Virar West',
      cardLanguage: 'mr',
      photoDataUrl: '/api/memberships/photos/00000000-0000-4000-8000-000000000001',
      issuedAt: '2026-04-10T10:00:00.000Z',
      qrUrl: 'https://bva.example.org/?card=BVA-7K9M2-PQ4RX-8V3TW-6N5YH#bva-membership',
      recordStatus: 'active',
      accessLevel: 'personal',
      hasLinkedGoogleAccount: true
    },
    displayLanguage: 'en'
  });
  assert.equal(personalModel.isIssued, true);
  assert.equal(personalModel.hasPersonalAccess, true);
  assert.ok(personalModel.dateOfBirthFormatted.includes('1989'));
  assert.equal(personalModel.address, 'B-204, Global City, Virar West');
});

test('validation enforces consent checkboxes, mobile format, DOB, and printable limits', () => {
  assert.equal(isValidIndianMobileFormat('9820123456'), true);
  assert.equal(isValidIndianMobileFormat('+91 98201-23456'), true);
  assert.equal(isValidIndianMobileFormat('1234567890'), false);

  const invalidRes = validateMembershipDraft(
    {
      fullName: 'राजेश देशमुख',
      mobileNumber: '9820123456',
      dateOfBirth: '1992-05-12',
      locality: 'Virar West',
      address: 'Bolinj Road, Virar West, Palghar 401303',
      cardLanguage: 'mr',
      photoDataUrl: 'data:image/jpeg;base64,AAAA',
      consentVoluntary: true,
      consentPublicCard: false
    },
    'en'
  );
  assert.equal(invalidRes.valid, false);
  assert.ok(invalidRes.errors.consentPublicCard);

  const validRes = validateMembershipDraft(
    {
      fullName: 'राजेश देशमुख',
      mobileNumber: '9820123456',
      dateOfBirth: '1992-05-12',
      locality: 'विरार पश्चिम',
      address: 'फ्लॅट क्र. ३०२, बोळींज रोड, विरार पश्चिम, पालघर ४०१३०३',
      cardLanguage: 'mr',
      photoDataUrl: 'data:image/jpeg;base64,AAAA',
      consentVoluntary: true,
      consentPublicCard: true
    },
    'mr'
  );
  assert.equal(validRes.valid, true);
});

test('public QR URL builder rejects localhost and round-trips through extractCardCodeFromLocation', () => {
  assert.equal(isAcceptablePublicOrigin('http://localhost:3000'), false);
  assert.equal(isAcceptablePublicOrigin('http://127.0.0.1:3000'), false);
  assert.equal(isAcceptablePublicOrigin('https://bva.example.org'), true);

  const code = 'BVA-7K9M2-PQ4RX-8V3TW-6N5YH';
  const qrUrl = buildPublicMembershipQrUrl('https://bva.example.org/', code);
  assert.equal(qrUrl, `https://bva.example.org/?card=${code}#bva-membership`);

  const parsed = new URL(qrUrl);
  assert.equal(extractCardCodeFromLocation(parsed.search, parsed.hash), code);
  assert.equal(
    extractCardCodeFromLocation('', `#bva-membership?card=${code}`),
    code
  );
});

test('auto side selection flips once on entering opposite group and honors manual override', () => {
  // Moving from front group to DOB flips once to back
  const toBack = resolveAutoCardSide({
    focusField: 'dateOfBirth',
    previousGroup: 'front',
    currentSide: 'front',
    manualOverride: false
  });
  assert.equal(toBack.nextSide, 'back');

  // Typing/focusing address (same back group) after user manually toggled back to front preserves manual front
  const stayFront = resolveAutoCardSide({
    focusField: 'address',
    previousGroup: 'back',
    currentSide: 'front',
    manualOverride: true
  });
  assert.equal(stayFront.nextSide, 'front');
  assert.equal(stayFront.nextManualOverride, true);
});
