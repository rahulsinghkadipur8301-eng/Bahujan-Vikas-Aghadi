import { FIELD_LIMITS } from '../utils/membershipRules.ts';

export interface SanitizedPhotoResult {
  ok: true;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  byteLength: number;
}

export interface SanitizedPhotoError {
  ok: false;
  error: string;
}

const DATA_URL_REGEX = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/;

function isJpegMagic(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isPngMagic(buf: Buffer): boolean {
  return (
    buf.length >= 16 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function isWebpMagic(buf: Buffer): boolean {
  return (
    buf.length >= 16 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

/**
 * Strips JPEG APP1-APP15 (EXIF, XMP, IPTC, ICC/camera markers) and COM comment segments
 * while keeping JFIF APP0, quantization, Huffman, SOF, and scan data intact.
 */
export function stripJpegMetadata(buf: Buffer): Buffer {
  if (!isJpegMagic(buf)) return buf;
  const parts: Buffer[] = [buf.subarray(0, 2)]; // SOI 0xFF 0xD8
  let offset = 2;

  while (offset + 1 < buf.length) {
    if (buf[offset] !== 0xff) {
      parts.push(buf.subarray(offset));
      break;
    }
    // Skip fill bytes
    while (offset < buf.length && buf[offset] === 0xff) {
      offset++;
    }
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset++;

    // Start of Scan (0xDA) or End of Image (0xD9): copy remainder verbatim
    if (marker === 0xda) {
      parts.push(Buffer.from([0xff, marker]));
      parts.push(buf.subarray(offset));
      break;
    }
    if (marker === 0xd9) {
      parts.push(Buffer.from([0xff, marker]));
      break;
    }
    // Standalone markers without payload length (RST0..RST7, TEM)
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      parts.push(Buffer.from([0xff, marker]));
      continue;
    }

    if (offset + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) {
      parts.push(Buffer.from([0xff, marker]));
      parts.push(buf.subarray(offset));
      break;
    }

    const isExifOrMetadata =
      (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe; // APP1..APP15 or COM

    if (!isExifOrMetadata) {
      parts.push(Buffer.from([0xff, marker]));
      parts.push(buf.subarray(offset, offset + segLen));
    }
    offset += segLen;
  }

  return Buffer.concat(parts);
}

/**
 * Strips ancillary metadata chunks (eXIf, tEXt, zTXt, iTXt, tIME) from PNG buffers
 * while preserving critical rendering chunks (IHDR, PLTE, tRNS, IDAT, IEND).
 */
export function stripPngMetadata(buf: Buffer): Buffer {
  if (!isPngMagic(buf)) return buf;
  const STRIP_CHUNKS = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME', 'pHYs']);
  const parts: Buffer[] = [buf.subarray(0, 8)];
  let offset = 8;

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const totalChunkLen = 12 + length;
    if (offset + totalChunkLen > buf.length) {
      parts.push(buf.subarray(offset));
      break;
    }
    if (!STRIP_CHUNKS.has(type)) {
      parts.push(buf.subarray(offset, offset + totalChunkLen));
    }
    offset += totalChunkLen;
    if (type === 'IEND') break;
  }

  return Buffer.concat(parts);
}

/**
 * Strips EXIF / XMP RIFF chunks from WebP buffers when present.
 */
export function stripWebpMetadata(buf: Buffer): Buffer {
  if (!isWebpMagic(buf)) return buf;
  const STRIP_FOURCC = new Set(['EXIF', 'XMP ']);
  const chunks: Buffer[] = [];
  let offset = 12;

  while (offset + 8 <= buf.length) {
    const fourcc = buf.subarray(offset, offset + 4).toString('ascii');
    const size = buf.readUInt32LE(offset + 4);
    const paddedSize = size + (size % 2);
    const end = offset + 8 + paddedSize;
    if (end > buf.length) {
      return buf;
    }
    if (!STRIP_FOURCC.has(fourcc)) {
      chunks.push(buf.subarray(offset, end));
    }
    offset = end;
  }

  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 4, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  header.write('WEBP', 8, 4, 'ascii');
  return Buffer.concat([header, body]);
}

export function validateAndSanitizePhotoDataUrl(
  dataUrl: string
): SanitizedPhotoResult | SanitizedPhotoError {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) {
    return { ok: false, error: 'Member photograph is required.' };
  }
  const match = DATA_URL_REGEX.exec(dataUrl.trim());
  if (!match) {
    return {
      ok: false,
      error: 'Unsupported photograph format. Upload a JPEG, PNG, or WebP image.'
    };
  }
  const mimeType = match[1] as 'image/jpeg' | 'image/png' | 'image/webp';
  const b64 = match[2].replace(/\s+/g, '');
  let decoded: Buffer;
  try {
    decoded = Buffer.from(b64, 'base64');
  } catch {
    return { ok: false, error: 'Photograph data could not be decoded.' };
  }

  if (decoded.length < 32) {
    return { ok: false, error: 'Uploaded photograph is empty or corrupted.' };
  }
  if (decoded.length > FIELD_LIMITS.maxPhotoBytes) {
    return {
      ok: false,
      error: 'Processed photograph exceeds the 450 KB limit. Please choose a smaller image.'
    };
  }

  if (mimeType === 'image/jpeg') {
    if (!isJpegMagic(decoded)) {
      return { ok: false, error: 'Photograph bytes do not match JPEG format.' };
    }
    const stripped = stripJpegMetadata(decoded);
    return {
      ok: true,
      mimeType,
      dataUrl: `data:image/jpeg;base64,${stripped.toString('base64')}`,
      byteLength: stripped.length
    };
  }

  if (mimeType === 'image/png') {
    if (!isPngMagic(decoded)) {
      return { ok: false, error: 'Photograph bytes do not match PNG format.' };
    }
    const stripped = stripPngMetadata(decoded);
    return {
      ok: true,
      mimeType,
      dataUrl: `data:image/png;base64,${stripped.toString('base64')}`,
      byteLength: stripped.length
    };
  }

  if (!isWebpMagic(decoded)) {
    return { ok: false, error: 'Photograph bytes do not match WebP format.' };
  }
  const stripped = stripWebpMetadata(decoded);
  return {
    ok: true,
    mimeType,
    dataUrl: `data:image/webp;base64,${stripped.toString('base64')}`,
    byteLength: stripped.length
  };
}
