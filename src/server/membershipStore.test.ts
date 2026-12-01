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
  verifyPersonalAccessToken,
  hashMobileNumber,
  verifyMobileNumberHash
} from './membershipSecurity';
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

test('mobile scrypt hashing uses unique per-record salts and constant-time verification', () => {
  const hashA = hashMobileNumber('9820998877');
  const hashB = hashMobileNumber('9820998877');
  assert.notEqual(hashA, hashB, 'Same mobile should produce different salted hashes');
  assert.equal(hashA.includes('9820998877'), false);
  assert.equal(verifyMobileNumberHash('9820998877', hashA), true);
  assert.equal(verifyMobileNumberHash('9820998878', hashA), false);
});

test('MembershipStore enforces atomic idempotency, collision retry, strict BVA-XXXXX format, public PII exclusion, and protected unlock', async () => {
  const firstCode = generateCryptographicMembershipCode();
  const secondCode = generateCryptographicMembershipCode();
  assert.match(firstCode, /^BVA-[0-9A-HJKMNP-TV-Z]{5}$/);
  assert.match(secondCode, /^BVA-[0-9A-HJKMNP-TV-Z]{5}$/);
  assert.equal(isValidMembershipCode(firstCode), true);
  assert.equal(isValidMembershipCode(secondCode), true);
  assert.notEqual(firstCode, secondCode);

  const scriptedCodes = [
    'BVA-7K4M9',
    'BVA-7K4M9', // forced collision
    'BVA-8P2RX'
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
      stationTown: 'VIRAR',
      locality: 'Global City, Virar West',
      pinCode: '401303',
      residentialWardNumber: 3,
      address: 'बी-२०४, ग्लोबल सिटी, विरार पश्चिम, पालघर ४०१३०३',
      cardLanguage: 'mr' as const,
      photoDataUrl: samplePhoto,
      consentVoluntary: true,
      consentPublicCard: true
    };

    // Concurrent duplicate submission with identical Idempotency-Key yields ONE record
    const [first, concurrentDup] = await Promise.all([
      store.createMembership({
        input: baseInput,
        idempotencyKey: 'idem-key-submission-0001',
        publicOrigin,
        clientIp: '203.0.113.10',
        ownerFirebaseUid: 'firebase-uid-owner-1'
      }),
      store.createMembership({
        input: baseInput,
        idempotencyKey: 'idem-key-submission-0001',
        publicOrigin,
        clientIp: '203.0.113.10',
        ownerFirebaseUid: 'firebase-uid-owner-1'
      })
    ]);

    assert.equal(first.ok, true);
    assert.equal(concurrentDup.ok, true);
    if (!first.ok || !concurrentDup.ok) return;

    assert.equal(first.record.membershipCode, 'BVA-7K4M9');
    assert.equal(concurrentDup.record.membershipCode, first.record.membershipCode);
    assert.equal(first.created !== concurrentDup.created, true);
    assert.equal(first.record.accessLevel, 'personal');
    assert.equal(first.record.stationTown, 'VIRAR');
    assert.equal(first.record.residentialWardNumber, 3);
    assert.equal(first.record.dateOfBirth, '1989-11-04');
    assert.equal(first.record.address, baseInput.address);
    assert.equal(first.record.hasLinkedGoogleAccount, true);
    assert.equal(
      verifyPersonalAccessToken(first.personalAccessToken, first.record.membershipCode),
      true
    );

    // Mobile number MUST NEVER appear in any returned record
    const createdSerialized = JSON.stringify(first.record);
    assert.equal(createdSerialized.includes('9820998877'), false);
    assert.equal('mobileNumber' in first.record, false);
    assert.equal('mobileLast4' in first.record, false);
    assert.equal('mobileNumberHash' in first.record, false);
    assert.equal(
      first.record.qrUrl,
      'https://bva.example.org/?card=BVA-7K4M9#bva-membership'
    );

    // Photo URL points to private photo route and serves EXIF-stripped image bytes
    assert.ok(first.record.photoDataUrl.startsWith('/api/memberships/photos/'));
    const photoKey = first.record.photoDataUrl.replace('/api/memberships/photos/', '');
    const fetchedPhoto = await store.getPhotoByObjectKey(photoKey);
    assert.ok(fetchedPhoto);
    assert.equal(fetchedPhoto.mimeType, 'image/png');
    assert.equal(fetchedPhoto.buffer.includes('GPS-SECRET-LOCATION'), false);

    // Path traversal / non-UUID photo keys are strictly rejected
    assert.equal(await store.getPhotoByObjectKey('../etc/passwd'), null);
    assert.equal(await store.getPhotoByObjectKey('not-a-valid-uuid'), null);

    // Second distinct submission collides once then succeeds with next random code
    const second = await store.createMembership({
      input: { ...baseInput, fullName: 'प्रिया कुलकर्णी', mobileNumber: '9820112233' },
      idempotencyKey: 'idem-key-submission-0002',
      publicOrigin
    });
    assert.equal(second.ok, true);
    if (!second.ok) return;
    assert.equal(second.record.membershipCode, 'BVA-8P2RX');

    // CRITICAL: Public QR/code lookup strictly excludes DOB, address, mobile, and internal ID
    const publicLookup = await store.getPublicMembershipByCode(
      'bva 7k4m9',
      publicOrigin
    );
    assert.equal(publicLookup.found, true);
    if (publicLookup.found) {
      const pub = publicLookup.record;
      assert.equal(pub.fullName, 'संतोष पाटील');
      assert.equal(pub.stationTown, 'VIRAR');
      assert.equal(pub.locality, 'Global City, Virar West');
      assert.equal(pub.residentialWardNumber, 3);
      assert.equal(pub.accessLevel, 'public');
      assert.equal(pub.recordStatus, 'active');

      const pubJson = JSON.stringify(pub);
      assert.equal('dateOfBirth' in pub, false, 'Public API must NOT expose dateOfBirth');
      assert.equal('address' in pub, false, 'Public API must NOT expose address');
      assert.equal('mobileNumber' in pub, false, 'Public API must NOT expose mobileNumber');
      assert.equal('id' in pub, false, 'Public API must NOT expose internal numeric id');
      assert.equal(pubJson.includes('1989-11-04'), false);
      assert.equal(pubJson.includes('ग्लोबल सिटी'), false);
      assert.equal(pubJson.includes('9820998877'), false);
    }

    // Protected unlock: wrong mobile and wrong Firebase UID must fail with 403
    const wrongMobileUnlock = await store.unlockPersonalMembership({
      rawCode: first.record.membershipCode,
      mobileNumber: '9820000000',
      publicOrigin
    });
    assert.equal(wrongMobileUnlock.ok, false);
    if (!wrongMobileUnlock.ok) assert.equal(wrongMobileUnlock.status, 403);

    const wrongUidUnlock = await store.unlockPersonalMembership({
      rawCode: first.record.membershipCode,
      firebaseUid: 'firebase-uid-stranger',
      publicOrigin
    });
    assert.equal(wrongUidUnlock.ok, false);
    if (!wrongUidUnlock.ok) assert.equal(wrongUidUnlock.status, 403);

    // Protected unlock: correct registered mobile succeeds and reveals DOB + address
    const validMobileUnlock = await store.unlockPersonalMembership({
      rawCode: first.record.membershipCode,
      mobileNumber: '+91 98209-98877',
      publicOrigin
    });
    assert.equal(validMobileUnlock.ok, true);
    if (validMobileUnlock.ok) {
      assert.equal(validMobileUnlock.record.accessLevel, 'personal');
      assert.equal(validMobileUnlock.record.dateOfBirth, '1989-11-04');
      assert.equal(validMobileUnlock.record.address, baseInput.address);
    }

    // Protected unlock: matching Firebase UID succeeds
    const validUidUnlock = await store.unlockPersonalMembership({
      rawCode: first.record.membershipCode,
      firebaseUid: 'firebase-uid-owner-1',
      publicOrigin
    });
    assert.equal(validUidUnlock.ok, true);

    // Protected personal fetch: accepts valid scoped token, rejects cross-card token & missing auth
    const personalWithValidToken = await store.getPersonalMembershipByCode(
      first.record.membershipCode,
      publicOrigin,
      { personalAccessToken: first.personalAccessToken }
    );
    assert.equal(personalWithValidToken.ok, true);

    const personalWithOtherCardToken = await store.getPersonalMembershipByCode(
      first.record.membershipCode,
      publicOrigin,
      { personalAccessToken: second.personalAccessToken }
    );
    assert.equal(personalWithOtherCardToken.ok, false);
    if (!personalWithOtherCardToken.ok) assert.equal(personalWithOtherCardToken.status, 401);

    const personalWithTamperedToken = await store.getPersonalMembershipByCode(
      first.record.membershipCode,
      publicOrigin,
      { personalAccessToken: `${first.personalAccessToken}tampered` }
    );
    assert.equal(personalWithTamperedToken.ok, false);

    const personalWithWrongUid = await store.getPersonalMembershipByCode(
      first.record.membershipCode,
      publicOrigin,
      { firebaseUid: 'firebase-uid-stranger' }
    );
    assert.equal(personalWithWrongUid.ok, false);
    if (!personalWithWrongUid.ok) assert.equal(personalWithWrongUid.status, 403);

    const unknown = await store.getPublicMembershipByCode(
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
