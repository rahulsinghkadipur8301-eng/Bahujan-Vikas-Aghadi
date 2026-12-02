import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EventPortalRateLimiter,
  generateSessionToken,
  hashEventPassword,
  hashSessionToken,
  isValidEventUsername,
  normalizeEventUsername,
  parseCookieHeader,
  validateEventPasswordStrength,
  verifyEventPassword
} from './eventPortalAuth.ts';
import {
  EventAttendanceRawRow,
  EventScanRawRow,
  buildEventReportArtifact,
  computeEventAggregateStats
} from './eventPortalReports.ts';
import { buildHashFromRoute, parseRouteFromLocation } from '../utils/dossierRules.ts';

test('scrypt password hashing verifies matching password and rejects wrong password', () => {
  const { hash, salt } = hashEventPassword('BvaEvent2026!Secure');
  assert.ok(hash.length === 128);
  assert.ok(salt.length === 32);
  assert.equal(verifyEventPassword('BvaEvent2026!Secure', hash, salt), true);
  assert.equal(verifyEventPassword('BvaEvent2026!Wrong', hash, salt), false);
  assert.equal(verifyEventPassword('', hash, salt), false);
});

test('username & password strength validators enforce security baseline', () => {
  assert.equal(normalizeEventUsername('  BVA.Desk_01 '), 'bva.desk_01');
  assert.equal(isValidEventUsername('bva.desk_01'), true);
  assert.equal(isValidEventUsername('ab'), false);
  assert.equal(isValidEventUsername('bad user!'), false);

  assert.equal(validateEventPasswordStrength('short1A').valid, false);
  assert.equal(validateEventPasswordStrength('alllowercase123').valid, false);
  assert.equal(validateEventPasswordStrength('NoDigitsHere!').valid, false);
  assert.equal(validateEventPasswordStrength('ValidEvent2026').valid, true);
});

test('sliding-window rate limiter blocks after max failures and resets cleanly', () => {
  const limiter = new EventPortalRateLimiter({ maxAttempts: 3, windowMs: 60_000 });
  const t0 = 1_700_000_000_000;

  assert.equal(limiter.check('ip:1', t0).allowed, true);
  limiter.recordFailure('ip:1', t0 + 100);
  limiter.recordFailure('ip:1', t0 + 200);
  assert.equal(limiter.check('ip:1', t0 + 300).remaining, 1);

  limiter.recordFailure('ip:1', t0 + 400);
  const blocked = limiter.check('ip:1', t0 + 500);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);

  limiter.reset('ip:1');
  assert.equal(limiter.check('ip:1', t0 + 600).allowed, true);
});

test('session token generator hashes deterministically and cookie parser extracts token', () => {
  const s = generateSessionToken();
  assert.ok(s.rawToken.startsWith('bva_evt_'));
  assert.equal(hashSessionToken(s.rawToken), s.tokenHash);

  const cookies = parseCookieHeader(`foo=bar; bva_event_session=${encodeURIComponent(s.rawToken)}; theme=light`);
  assert.equal(cookies.bva_event_session, s.rawToken);
});

test('computeEventAggregateStats excludes zero-attendance mother tongues and suppresses small cells (<5)', () => {
  const baseTime = new Date('2026-12-01T04:30:00.000Z'); // 10:00 IST
  const rows: EventAttendanceRawRow[] = [];

  // 7 Marathi Male attendees
  for (let i = 1; i <= 7; i++) {
    rows.push({
      id: i,
      membershipCode: `BVA-M000${i}`,
      fullName: `Member Male ${i}`,
      wardId: 'VVCMC-W01',
      locality: 'Virar West',
      sessionKey: 'main',
      checkinMethod: 'qr_scan',
      attendanceStatus: 'checked_in',
      staffEmail: 'event-organizer:desk',
      checkedInAt: new Date(baseTime.getTime() + i * 60_000),
      gender: 'male',
      motherTongue: 'marathi'
    });
  }
  // 6 Hindi Female attendees
  for (let i = 1; i <= 6; i++) {
    rows.push({
      id: 10 + i,
      membershipCode: `BVA-F000${i}`,
      fullName: `Member Female ${i}`,
      wardId: 'VVCMC-W02',
      locality: 'Nalasopara',
      sessionKey: 'main',
      checkinMethod: 'qr_scan',
      attendanceStatus: 'checked_in',
      staffEmail: 'event-organizer:desk',
      checkedInAt: new Date(baseTime.getTime() + (15 + i) * 60_000),
      gender: 'female',
      motherTongue: 'hindi'
    });
  }
  // 2 Gujarati attendees (<5 -> must be suppressed + trigger complementary guard on next smallest!)
  for (let i = 1; i <= 2; i++) {
    rows.push({
      id: 20 + i,
      membershipCode: `BVA-G000${i}`,
      fullName: `Member Guj ${i}`,
      wardId: 'VVCMC-W03',
      locality: 'Vasai',
      sessionKey: 'main',
      checkinMethod: 'manual_code',
      attendanceStatus: 'checked_in',
      staffEmail: 'event-organizer:desk',
      checkedInAt: new Date(baseTime.getTime() + (30 + i) * 60_000),
      gender: 'prefer_not_to_say',
      motherTongue: 'gujarati'
    });
  }
  // 1 voided row (must NOT be counted)
  rows.push({
    id: 99,
    membershipCode: 'BVA-VOID1',
    fullName: 'Voided Test',
    wardId: 'VVCMC-W01',
    locality: 'Virar',
    sessionKey: 'main',
    checkinMethod: 'qr_scan',
    attendanceStatus: 'voided',
    staffEmail: 'event-organizer:desk',
    checkedInAt: baseTime,
    gender: 'male',
    motherTongue: 'tamil'
  });

  const scans: EventScanRawRow[] = [
    { id: 1, membershipCodeRef: 'BVA-M0001', scanOutcome: 'checked_in', staffEmail: 'desk', scannedAt: baseTime },
    { id: 2, membershipCodeRef: 'BVA-M0001', scanOutcome: 'duplicate', staffEmail: 'desk', scannedAt: baseTime },
    { id: 3, membershipCodeRef: 'BAD-CODE', scanOutcome: 'invalid', staffEmail: 'desk', scannedAt: baseTime }
  ];

  const stats = computeEventAggregateStats({ attendanceRows: rows, scanRows: scans });

  assert.equal(stats.uniqueCheckedIn, 15);
  assert.equal(stats.duplicateAttempts, 1);
  assert.equal(stats.failedScans, 1);
  assert.equal(stats.demographics.zeroAttendanceMotherTonguesExcluded, true);

  // Zero-attendance mother tongues (Tamil, Telugu, Urdu, etc.) MUST NOT appear!
  const mtKeys = stats.demographics.byMotherTongue.map((b) => b.key);
  assert.deepEqual(mtKeys.sort(), ['gujarati', 'hindi', 'marathi']);
  assert.equal(mtKeys.includes('tamil'), false);
  assert.equal(mtKeys.includes('urdu'), false);

  // Gujarati (2 < 5) must be primary suppressed, and Hindi (6, next smallest) must be complementary-suppressed!
  const guj = stats.demographics.byMotherTongue.find((b) => b.key === 'gujarati');
  const hin = stats.demographics.byMotherTongue.find((b) => b.key === 'hindi');
  const mar = stats.demographics.byMotherTongue.find((b) => b.key === 'marathi');
  assert.equal(guj?.suppressed, true);
  assert.equal(hin?.suppressed, true);
  assert.equal(mar?.suppressed, false);
  assert.equal(mar?.count, 7);

  // Gender: Other/Not Provided (2 < 5) must be suppressed
  const otherGender = stats.demographics.byGender.find((b) => b.key === 'other_or_not_provided');
  assert.equal(otherGender?.suppressed, true);
  assert.equal(stats.checkInsOverTime.length >= 2, true);
});

test('buildEventReportArtifact produces valid XLSX, PDF, and CSV without leaking demographics into operational CSV', () => {
  const now = new Date('2026-12-01T06:00:00.000Z');
  const event = {
    eventId: 'EVT-TEST0001',
    title: 'Virar West Melava',
    description: 'Ward coordination meeting',
    venue: 'Viva College Hall',
    startAt: new Date('2026-12-01T04:00:00.000Z'),
    endAt: new Date('2026-12-01T11:00:00.000Z'),
    status: 'open',
    organizerName: 'BVA Event Desk'
  };
  const attendanceRows: EventAttendanceRawRow[] = [
    {
      id: 1,
      membershipCode: 'BVA-1P22N',
      fullName: '=HYPERLINK("http://evil") Hitendra Thakur',
      wardId: 'VVCMC-W01',
      locality: 'Virar West',
      sessionKey: 'main',
      checkinMethod: 'qr_scan',
      attendanceStatus: 'checked_in',
      staffEmail: 'event-organizer:desk',
      checkedInAt: now,
      gender: 'male',
      motherTongue: 'marathi'
    }
  ];

  const xlsx = buildEventReportArtifact({
    format: 'xlsx',
    exportId: 'EXP-1',
    event,
    attendanceRows,
    scanRows: [],
    requestedBy: 'desk',
    requestedRole: 'event_organizer',
    now
  });
  assert.equal(xlsx.buffer[0], 0x50); // 'P'
  assert.equal(xlsx.buffer[1], 0x4b); // 'K' (ZIP / OOXML)
  assert.ok(xlsx.filename.endsWith('.xlsx'));
  assert.ok(xlsx.buffer.toString('latin1').includes('xl/worksheets/sheet4.xml'));

  const pdf = buildEventReportArtifact({
    format: 'pdf',
    exportId: 'EXP-2',
    event,
    attendanceRows,
    scanRows: [],
    requestedBy: 'desk',
    requestedRole: 'event_organizer',
    now
  });
  assert.ok(pdf.buffer.toString('utf8').startsWith('%PDF-1.4'));
  assert.ok(pdf.filename.endsWith('.pdf'));

  const csv = buildEventReportArtifact({
    format: 'csv',
    exportId: 'EXP-3',
    event,
    attendanceRows,
    scanRows: [],
    requestedBy: 'desk',
    requestedRole: 'event_organizer',
    now
  });
  const csvText = csv.buffer.toString('utf8');
  assert.ok(csv.filename.endsWith('.csv'));
  // Formula-injection neutralization must prefix leading '=' with apostrophe
  assert.ok(csvText.includes(`"'=HYPERLINK`));
  // Operational attendance register columns must NOT include Gender or Mother Tongue columns
  assert.equal(csvText.includes('Membership ID,Full Name,Ward,Locality'), true);
  assert.equal(csvText.includes(',Gender,'), false);
  assert.equal(csvText.includes(',Mother Tongue,'), false);
});

test('event portal routes parse and build cleanly without disturbing existing routes', () => {
  assert.deepEqual(parseRouteFromLocation('/event/login', ''), {
    route: 'event',
    subTab: 'login'
  });
  assert.deepEqual(parseRouteFromLocation('/event', ''), {
    route: 'event',
    subTab: undefined
  });
  assert.deepEqual(parseRouteFromLocation('/event/EVT-12345/scan', ''), {
    route: 'event',
    subTab: 'EVT-12345/scan'
  });
  assert.deepEqual(parseRouteFromLocation('/event/EVT-12345/attendance', ''), {
    route: 'event',
    subTab: 'EVT-12345/attendance'
  });
  assert.equal(buildHashFromRoute('event', 'login'), '/event/login');
  assert.equal(buildHashFromRoute('event', 'EVT-12345/scan'), '/event/EVT-12345/scan');
  assert.equal(buildHashFromRoute('event'), '/event');

  // Existing routes remain intact
  assert.deepEqual(parseRouteFromLocation('/ops', ''), { route: 'ops', subTab: undefined });
  assert.deepEqual(parseRouteFromLocation('/', '#events'), { route: 'news', subTab: undefined });
});
