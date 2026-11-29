import test from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  MembershipStore,
  SlidingWindowRateLimiter,
  generateCryptographicMembershipCode
} from './membershipStore';
import {
  stripJpegMetadata,
  stripPngMetadata,
  validateAndSanitizePhotoDataUrl
} from './photoSanitizer';
import { isValidMembershipCode } from '../utils/membershipRules';

function makeSamplePngDataUrl(withTextChunk = false): string {
  const png = new PNG({ width: 64, height: 64 });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = 40;
    png.data[i + 1] = 85;
    png.data[i + 2] = 175;
    png.data[i + 3] = 255;
  }
  let buf = PNG.sync.write(png);
  if (withTextChunk) {
    // Inject a tEXt metadata chunk right before IEND
    const iendOffset = buf.length - 12;
    const keyVal = Buffer.from('Comment\0GPS-SECRET-LOCATION-19.45');
    const chunkLen = Buffer.alloc(4);
    chunkLen.writeUInt32BE(keyVal.length, 0);
    const chunkType = Buffer.from('tEXt', 'ascii');
    const fakeCrc = Buffer.alloc(4);
    buf = Buffer.concat([
      buf.subarray(0, iendOffset),
      chunkLen,
      chunkType,
      keyVal,
      fakeCrc,
      buf.subarray(iendOffset)
    ]);
  }
  return `data:image/png;base64,${buf.toString('base64')}`;
}

test('photo sanitizer validates magic bytes and strips PNG/JPEG metadata segments', () => {
  const pngWithMeta = makeSamplePngDataUrl(true);
  assert.ok(Buffer.from(pngWithMeta.split(',')[1], 'base64').includes('GPS-SECRET-LOCATION'));

  const sanitized = validateAndSanitizePhotoDataUrl(pngWithMeta);
  assert.equal(sanitized.ok, true);
  if (sanitized.ok) {
    const outBuf = Buffer.from(sanitized.dataUrl.split(',')[1], 'base64');
    assert.equal(outBuf.includes('GPS-SECRET-LOCATION'), false);
  }

  // JPEG APP1 EXIF segment stripping
  const fakeExifPayload = Buffer.from('Exif\0\0SENSITIVE_CAMERA_GPS');
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(fakeExifPayload.length + 2, 0);
  const fakeJpeg = Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    Buffer.from([0xff, 0xe1]),
    app1Len,
    fakeExifPayload,
    Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x02, 0x03, 0xff, 0xd9])
  ]);
  const strippedJpeg = stripJpegMetadata(fakeJpeg);
  assert.equal(strippedJpeg.includes('SENSITIVE_CAMERA_GPS'), false);
  assert.equal(strippedJpeg[0], 0xff);
  assert.equal(strippedJpeg[1], 0xd8);

  // Reject spoofed MIME with wrong magic bytes
  const spoofed = validateAndSanitizePhotoDataUrl(
    `data:image/jpeg;base64,${Buffer.from('not-really-a-jpeg-file-at-all-1234567890').toString('base64')}`
  );
  assert.equal(spoofed.ok, false);

  // Ensure stripPngMetadata keeps IHDR/IDAT/IEND intact
  const cleanPngBuf = stripPngMetadata(Buffer.from(pngWithMeta.split(',')[1], 'base64'));
  assert.ok(cleanPngBuf.includes('IHDR'));
  assert.ok(cleanPngBuf.includes('IEND'));
});

test('MembershipStore creates atomic idempotent records, handles code collisions, and strips private mobile from responses', () => {
  const firstCode = generateCryptographicMembershipCode();
  const secondCode = generateCryptographicMembershipCode();
  assert.equal(isValidMembershipCode(firstCode), true);
  assert.equal(isValidMembershipCode(secondCode), true);
  assert.notEqual(firstCode, secondCode);

  // Force a code collision on second record to verify safe retry
  const scriptedCodes = [
    'BVA-AAAAA-BBBBB-CCCCC-DDDDD',
    'BVA-AAAAA-BBBBB-CCCCC-DDDDD', // collides!
    'BVA-EEEEE-FFFFF-GGGGG-HHHHH'
  ];
  let idx = 0;

  const store = new MembershipStore({
    dbPath: ':memory:',
    codeGenerator: () => scriptedCodes[idx++] || generateCryptographicMembershipCode()
  });

  try {
    const publicOrigin = 'https://bva.example.org';
    const samplePhoto = makeSamplePngDataUrl(true);

    const baseInput = {
      fullName: 'संतोष पाटील',
      mobileNumber: '9820998877',
      dateOfBirth: '1989-11-04',
      locality: 'विरार पश्चिम',
      address: 'बी-२०४, ग्लोबल सिटी, विरार पश्चिम, पालघर ४०१३०३',
      cardLanguage: 'mr' as const,
      photoDataUrl: samplePhoto,
      consentVoluntary: true,
      consentPublicCard: true
    };

    const first = store.createMembership({
      input: baseInput,
      idempotencyKey: 'idem-key-submission-0001',
      publicOrigin,
      clientIp: '203.0.113.10'
    });
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.created, true);
    assert.equal(first.record.membershipCode, 'BVA-AAAAA-BBBBB-CCCCC-DDDDD');

    // Strict response whitelist: mobileNumber MUST NOT exist on public record
    assert.equal('mobileNumber' in first.record, false);
    assert.equal('mobile_number' in first.record, false);
    assert.equal(JSON.stringify(first.record).includes('9820998877'), false);
    assert.equal(
      first.record.qrUrl,
      'https://bva.example.org/?card=BVA-AAAAA-BBBBB-CCCCC-DDDDD#bva-membership'
    );

    // Retry with same idempotency key returns EXACT same record without duplicate insert
    const retry = store.createMembership({
      input: baseInput,
      idempotencyKey: 'idem-key-submission-0001',
      publicOrigin
    });
    assert.equal(retry.ok, true);
    if (!retry.ok) return;
    assert.equal(retry.created, false);
    assert.equal(retry.record.membershipCode, first.record.membershipCode);
    assert.equal(retry.record.issuedAt, first.record.issuedAt);

    // Second distinct submission collides once then succeeds with next random code
    const second = store.createMembership({
      input: { ...baseInput, fullName: 'प्रिया कुलकर्णी' },
      idempotencyKey: 'idem-key-submission-0002',
      publicOrigin
    });
    assert.equal(second.ok, true);
    if (!second.ok) return;
    assert.equal(second.record.membershipCode, 'BVA-EEEEE-FFFFF-GGGGG-HHHHH');

    // Exact read-only lookup normalizes case/spaces and omits mobile
    const lookup = store.getPublicMembershipByCode(
      'bva aaaaa bbbbb ccccc ddddd',
      publicOrigin
    );
    assert.equal(lookup.found, true);
    if (lookup.found) {
      assert.equal(lookup.record.fullName, 'संतोष पाटील');
      assert.equal(JSON.stringify(lookup.record).includes('9820998877'), false);
    }

    const unknown = store.getPublicMembershipByCode(
      'BVA-99999-99999-99999-99999',
      publicOrigin
    );
    assert.equal(unknown.found, false);
  } finally {
    store.close();
  }
});

test('generated QR PNG buffer decodes cleanly via jsQR back to exact member lookup URL', async () => {
  const expectedUrl =
    'https://bva.example.org/?card=BVA-7K9M2-PQ4RX-8V3TW-6N5YH#bva-membership';
  const pngBuffer = await QRCode.toBuffer(expectedUrl, {
    type: 'png',
    errorCorrectionLevel: 'M',
    margin: 4,
    width: 360,
    color: { dark: '#000000', light: '#FFFFFF' }
  });
  const decodedPng = PNG.sync.read(pngBuffer);
  const qrResult = jsQR(
    new Uint8ClampedArray(decodedPng.data),
    decodedPng.width,
    decodedPng.height
  );
  assert.ok(qrResult, 'Expected QR PNG to decode cleanly');
  assert.equal(qrResult.data, expectedUrl);
});

test('SlidingWindowRateLimiter enforces limit and recovers after window expiry', () => {
  const limiter = new SlidingWindowRateLimiter(2, 1000);
  assert.equal(limiter.check('ip-1', 100).allowed, true);
  assert.equal(limiter.check('ip-1', 200).allowed, true);
  assert.equal(limiter.check('ip-1', 300).allowed, false);
  assert.equal(limiter.check('ip-1', 1200).allowed, true);
});
