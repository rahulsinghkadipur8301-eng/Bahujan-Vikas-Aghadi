import jsQR from 'jsqr';
import {
  CROCKFORD_ALPHABET,
  extractCardCodeFromLocation,
  isValidMembershipCode,
  normalizeMembershipCode
} from './membershipRules';

export type QrPayloadParseResult =
  | {
      ok: true;
      membershipCode: string;
      sourceType: 'url' | 'code' | 'embedded';
      rawPayload: string;
    }
  | {
      ok: false;
      reason: 'empty' | 'not-bva-card' | 'invalid-code';
      rawPayload: string;
    };

export interface PixelBufferLike {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export type ImageQrScanResult =
  | {
      ok: true;
      membershipCode: string;
      rawPayload: string;
      passName: string;
    }
  | {
      ok: false;
      reason: 'no-qr-found' | 'not-bva-card' | 'invalid-code' | 'decode-error';
      rawPayload?: string;
    };

const EMBEDDED_BVA_CODE_REGEX = new RegExp(
  `(?<![A-Z0-9-])BVA[-\\s_]?(?:[${CROCKFORD_ALPHABET}]{5}[-\\s_]?[${CROCKFORD_ALPHABET}]{5}[-\\s_]?[${CROCKFORD_ALPHABET}]{5}[-\\s_]?[${CROCKFORD_ALPHABET}]{5}|[${CROCKFORD_ALPHABET}]{5})(?![A-Z0-9-])`,
  'i'
);

/**
 * Extracts and strictly validates a BVA Membership Code from any scanned QR text payload:
 * - Full HTTPS verification URL (`https://.../?card=BVA-XXXXX#bva-membership`)
 * - Hash-parameter URL (`https://.../#bva-membership?card=BVA-XXXXX`)
 * - Relative verification URL (`/?card=BVA-XXXXX`)
 * - Bare membership code (`BVA-XXXXX` or legacy `BVA-XXXXX-XXXXX-XXXXX-XXXXX`)
 * - Embedded code inside a short text string
 * Rejects unrelated QRs (UPI links, arbitrary websites, malformed IDs) cleanly.
 */
export function extractMembershipCodeFromQrPayload(raw: string): QrPayloadParseResult {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { ok: false, reason: 'empty', rawPayload: '' };
  }

  // 1. Try parsing as full URL or relative verification URL
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/?') ||
    trimmed.startsWith('/#') ||
    trimmed.startsWith('?card=') ||
    trimmed.includes('?card=')
  ) {
    try {
      const normalizedUrl =
        trimmed.startsWith('http://') || trimmed.startsWith('https://')
          ? trimmed
          : `https://bva.local${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
      const parsed = new URL(normalizedUrl);
      const extracted = extractCardCodeFromLocation(parsed.search, parsed.hash);
      if (extracted) {
        const normalized = normalizeMembershipCode(extracted);
        if (isValidMembershipCode(normalized)) {
          return {
            ok: true,
            membershipCode: normalized,
            sourceType: 'url',
            rawPayload: trimmed
          };
        }
        return { ok: false, reason: 'invalid-code', rawPayload: trimmed };
      }
      return { ok: false, reason: 'not-bva-card', rawPayload: trimmed };
    } catch {
      // Fall through to bare/embedded code matching
    }
  }

  // 2. Try parsing as bare membership code
  const directNormalized = normalizeMembershipCode(trimmed);
  if (isValidMembershipCode(directNormalized)) {
    return {
      ok: true,
      membershipCode: directNormalized,
      sourceType: 'code',
      rawPayload: trimmed
    };
  }

  // 3. Look for a BVA code embedded inside a short text payload
  const embeddedMatch = EMBEDDED_BVA_CODE_REGEX.exec(trimmed);
  if (embeddedMatch) {
    const normalized = normalizeMembershipCode(embeddedMatch[0]);
    if (isValidMembershipCode(normalized)) {
      return {
        ok: true,
        membershipCode: normalized,
        sourceType: 'embedded',
        rawPayload: trimmed
      };
    }
  }

  // Distinguish clearly between an attempted BVA code with typos vs a completely unrelated QR
  if (/^BVA[\s\-_]/i.test(trimmed) || trimmed.toUpperCase().startsWith('BVA-')) {
    return { ok: false, reason: 'invalid-code', rawPayload: trimmed };
  }

  return { ok: false, reason: 'not-bva-card', rawPayload: trimmed };
}

/**
 * Pure pixel-buffer QR decoder (works identically in Node unit tests and browser canvases).
 * Attempts standard + inverted decoding, then high-contrast binarization if needed.
 */
export function decodeQrStringFromPixels(pixels: PixelBufferLike): string | null {
  if (!pixels || pixels.width < 16 || pixels.height < 16) return null;

  const direct = jsQR(pixels.data, pixels.width, pixels.height, {
    inversionAttempts: 'attemptBoth'
  });
  if (direct?.data) {
    return direct.data;
  }

  // Adaptive contrast enhancement pass for low-contrast photos or screen captures
  const len = pixels.data.length;
  const enhanced = new Uint8ClampedArray(len);
  let minLum = 255;
  let maxLum = 0;

  for (let i = 0; i < len; i += 4) {
    const lum = (pixels.data[i] * 77 + pixels.data[i + 1] * 150 + pixels.data[i + 2] * 29) >> 8;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }

  const range = Math.max(1, maxLum - minLum);
  const threshold = minLum + range * 0.52;

  for (let i = 0; i < len; i += 4) {
    const lum = (pixels.data[i] * 77 + pixels.data[i + 1] * 150 + pixels.data[i + 2] * 29) >> 8;
    const val = lum >= threshold ? 255 : 0;
    enhanced[i] = val;
    enhanced[i + 1] = val;
    enhanced[i + 2] = val;
    enhanced[i + 3] = 255;
  }

  const enhancedHit = jsQR(enhanced, pixels.width, pixels.height, {
    inversionAttempts: 'attemptBoth'
  });
  return enhancedHit?.data ?? null;
}

interface CropSpec {
  name: string;
  sxRatio: number;
  syRatio: number;
  swRatio: number;
  shRatio: number;
  targetMaxDim: number;
}

/**
 * Ordered multi-pass scan regions optimized for:
 * 1. Full image / close-up camera capture
 * 2. Official BVA Front Membership Card QR position (right panel x: 65%-100%, y: 30%-84%)
 * 3. Broader card right-half crop (handles angled photos/screenshots with margins)
 * 4. Centered handheld photo crop
 * 5. Downscaled full frame (helps when camera images are 4K and modules are slightly noisy)
 */
const MULTI_PASS_CROPS: CropSpec[] = [
  { name: 'full', sxRatio: 0, syRatio: 0, swRatio: 1, shRatio: 1, targetMaxDim: 1200 },
  { name: 'bva-front-qr-roi', sxRatio: 0.65, syRatio: 0.3, swRatio: 0.35, shRatio: 0.54, targetMaxDim: 960 },
  { name: 'bva-card-qr-roi', sxRatio: 0.56, syRatio: 0.22, swRatio: 0.44, shRatio: 0.68, targetMaxDim: 960 },
  { name: 'center-crop', sxRatio: 0.16, syRatio: 0.16, swRatio: 0.68, shRatio: 0.68, targetMaxDim: 1000 },
  { name: 'full-compact', sxRatio: 0, syRatio: 0, swRatio: 1, shRatio: 1, targetMaxDim: 680 }
];

/**
 * Runs multi-pass QR extraction on an HTMLCanvasElement or HTMLImageElement or HTMLVideoElement.
 */
export function scanQrFromDrawableSource(
  source: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement,
  sourceWidth: number,
  sourceHeight: number,
  options?: { fastCameraMode?: boolean }
): ImageQrScanResult {
  if (!sourceWidth || !sourceHeight) {
    return { ok: false, reason: 'decode-error' };
  }

  const workCanvas = document.createElement('canvas');
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!workCtx) {
    return { ok: false, reason: 'decode-error' };
  }

  // In live camera mode run only fast full + center passes per frame to keep 60fps UI smoothness
  const passes = options?.fastCameraMode
    ? [MULTI_PASS_CROPS[3], MULTI_PASS_CROPS[2]]
    : MULTI_PASS_CROPS;

  let lastInvalidPayload: { reason: 'not-bva-card' | 'invalid-code'; rawPayload: string } | null = null;

  for (const pass of passes) {
    const sx = Math.floor(sourceWidth * pass.sxRatio);
    const sy = Math.floor(sourceHeight * pass.syRatio);
    const sw = Math.max(16, Math.floor(sourceWidth * pass.swRatio));
    const sh = Math.max(16, Math.floor(sourceHeight * pass.shRatio));

    const maxSide = Math.max(sw, sh);
    const scale = maxSide > pass.targetMaxDim ? pass.targetMaxDim / maxSide : maxSide < 420 ? Math.min(2, 560 / maxSide) : 1;
    const dw = Math.max(32, Math.round(sw * scale));
    const dh = Math.max(32, Math.round(sh * scale));

    workCanvas.width = dw;
    workCanvas.height = dh;
    workCtx.imageSmoothingEnabled = false;
    workCtx.fillStyle = '#FFFFFF';
    workCtx.fillRect(0, 0, dw, dh);
    workCtx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);

    const imageData = workCtx.getImageData(0, 0, dw, dh);
    const rawQr = decodeQrStringFromPixels(imageData);
    if (!rawQr) continue;

    const parsed = extractMembershipCodeFromQrPayload(rawQr);
    if (parsed.ok) {
      return {
        ok: true,
        membershipCode: parsed.membershipCode,
        rawPayload: parsed.rawPayload,
        passName: pass.name
      };
    }
    if (parsed.reason === 'not-bva-card' || parsed.reason === 'invalid-code') {
      lastInvalidPayload = { reason: parsed.reason, rawPayload: parsed.rawPayload };
    }
  }

  if (lastInvalidPayload) {
    return {
      ok: false,
      reason: lastInvalidPayload.reason,
      rawPayload: lastInvalidPayload.rawPayload
    };
  }

  return { ok: false, reason: 'no-qr-found' };
}

/**
 * Decodes a BVA Membership Card QR from an uploaded image file (PNG, JPEG, WebP).
 * Works cleanly on downloaded 1620x1020 Back Card PNGs, screenshots, and phone photos.
 */
export async function scanQrFromImageFile(file: File): Promise<ImageQrScanResult> {
  if (!file || !file.type.startsWith('image/')) {
    return { ok: false, reason: 'decode-error' };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load error'));
      el.src = objectUrl;
    });
    return scanQrFromDrawableSource(img, img.naturalWidth, img.naturalHeight, {
      fastCameraMode: false
    });
  } catch {
    return { ok: false, reason: 'decode-error' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
