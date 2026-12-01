import test from 'node:test';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';
import {
  decodeQrStringFromPixels,
  extractMembershipCodeFromQrPayload
} from './membershipQrScanner';
import { buildPublicMembershipQrUrl } from './membershipRules';

const SHORT_CODE = 'BVA-7K4M9';
const SAMPLE_CODE = 'BVA-7K4M9-2NP8Q-5RT3V-8WX6Z';

test('extractMembershipCodeFromQrPayload extracts both strict BVA-XXXXX and legacy 20-char codes from URLs, bare codes, and embedded text', () => {
  const shortUrl = buildPublicMembershipQrUrl('https://bva.org.in', SHORT_CODE);
  const shortRes = extractMembershipCodeFromQrPayload(shortUrl);
  assert.equal(shortRes.ok, true);
  if (shortRes.ok) {
    assert.equal(shortRes.membershipCode, SHORT_CODE);
    assert.equal(shortRes.sourceType, 'url');
  }

  const shortBare = extractMembershipCodeFromQrPayload('  bva 7k4m9 ');
  assert.equal(shortBare.ok, true);
  if (shortBare.ok) {
    assert.equal(shortBare.membershipCode, SHORT_CODE);
  }

  const shortEmbedded = extractMembershipCodeFromQrPayload(`Official BVA Member ID: ${SHORT_CODE}`);
  assert.equal(shortEmbedded.ok, true);
  if (shortEmbedded.ok) {
    assert.equal(shortEmbedded.membershipCode, SHORT_CODE);
  }

  const fullUrl = buildPublicMembershipQrUrl('https://bva.org.in', SAMPLE_CODE);
  const res1 = extractMembershipCodeFromQrPayload(fullUrl);
  assert.equal(res1.ok, true);
  if (res1.ok) {
    assert.equal(res1.membershipCode, SAMPLE_CODE);
    assert.equal(res1.sourceType, 'url');
  }

  const res2 = extractMembershipCodeFromQrPayload(
    `https://bva.org.in/#bva-membership?card=${SAMPLE_CODE.toLowerCase()}`
  );
  assert.equal(res2.ok, true);
  if (res2.ok) {
    assert.equal(res2.membershipCode, SAMPLE_CODE);
    assert.equal(res2.sourceType, 'url');
  }

  const res3 = extractMembershipCodeFromQrPayload(`/?card=${SAMPLE_CODE}#bva-membership`);
  assert.equal(res3.ok, true);
  if (res3.ok) {
    assert.equal(res3.membershipCode, SAMPLE_CODE);
  }

  const res4 = extractMembershipCodeFromQrPayload('  bva 7k4m9 2np8q 5rt3v 8wx6z  ');
  assert.equal(res4.ok, true);
  if (res4.ok) {
    assert.equal(res4.membershipCode, SAMPLE_CODE);
    assert.equal(res4.sourceType, 'code');
  }

  const res5 = extractMembershipCodeFromQrPayload(`BVA Member Card ID: ${SAMPLE_CODE}`);
  assert.equal(res5.ok, true);
  if (res5.ok) {
    assert.equal(res5.membershipCode, SAMPLE_CODE);
    assert.equal(res5.sourceType, 'embedded');
  }
});

test('extractMembershipCodeFromQrPayload strictly rejects non-BVA QRs and malformed codes', () => {
  const upi = extractMembershipCodeFromQrPayload('upi://pay?pa=test@upi&pn=Demo');
  assert.equal(upi.ok, false);
  if (!upi.ok) assert.equal(upi.reason, 'not-bva-card');

  const website = extractMembershipCodeFromQrPayload('https://example.com/about');
  assert.equal(website.ok, false);
  if (!website.ok) assert.equal(website.reason, 'not-bva-card');

  const badCode = extractMembershipCodeFromQrPayload('BVA-12345-INVALID');
  assert.equal(badCode.ok, false);
  if (!badCode.ok) assert.equal(badCode.reason, 'invalid-code');

  const empty = extractMembershipCodeFromQrPayload('   ');
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.reason, 'empty');
});

test('decodeQrStringFromPixels accurately decodes a real generated BVA back-card QR pixel buffer (normal and low-contrast)', () => {
  const qrUrl = buildPublicMembershipQrUrl(
    'https://ais-dev-iijgq4wt2h7bqxbwupxrnx-353702136900.asia-east1.run.app',
    SAMPLE_CODE
  );
  const qr = QRCode.create(qrUrl, { errorCorrectionLevel: 'M' });
  const modules = qr.modules.size;
  const quiet = 4;
  const cell = 6;
  const total = (modules + quiet * 2) * cell;

  // Build crisp RGBA buffer
  const data = new Uint8ClampedArray(total * total * 4);
  data.fill(255);

  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (!qr.modules.get(r, c)) continue;
      for (let dy = 0; dy < cell; dy++) {
        for (let dx = 0; dx < cell; dx++) {
          const py = (r + quiet) * cell + dy;
          const px = (c + quiet) * cell + dx;
          const idx = (py * total + px) * 4;
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
          data[idx + 3] = 255;
        }
      }
    }
  }

  const decoded = decodeQrStringFromPixels({ data, width: total, height: total });
  assert.equal(decoded, qrUrl);

  const parsed = extractMembershipCodeFromQrPayload(decoded || '');
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.membershipCode, SAMPLE_CODE);
  }

  // Also test low-contrast camera photo simulation (dark gray 90 on light gray 195)
  const lowContrast = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const v = data[i] === 0 ? 90 : 195;
    lowContrast[i] = v;
    lowContrast[i + 1] = v;
    lowContrast[i + 2] = v;
    lowContrast[i + 3] = 255;
  }
  const decodedLowContrast = decodeQrStringFromPixels({
    data: lowContrast,
    width: total,
    height: total
  });
  assert.equal(decodedLowContrast, qrUrl);
});
