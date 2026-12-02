/**
 * Pure PNG physical-dimension (`pHYs`) metadata injector & parser.
 *
 * Browsers' `canvas.toBlob('image/png')` omits the `pHYs` chunk, causing print
 * software (Photoshop, CorelDRAW, Illustrator, Word, PVC ID card printers) to
 * fall back to 72/96 DPI instead of the true physical card size.
 *
 * Embedding an exact `pHYs` chunk (unit = 1 meter, pixels per meter X & Y)
 * with a valid IEEE 802.3 CRC32 guarantees every downloaded PNG opens at the
 * exact ISO/IEC 7810 ID-1 (CR80) physical dimensions: 85.60 mm × 53.98 mm.
 */

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function computePngCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readUint32BE(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) |
      (buf[offset + 1] << 16) |
      (buf[offset + 2] << 8) |
      buf[offset + 3]) >>>
    0
  );
}

function writeUint32BE(buf: Uint8Array, offset: number, value: number): void {
  buf[offset] = (value >>> 24) & 0xff;
  buf[offset + 1] = (value >>> 16) & 0xff;
  buf[offset + 2] = (value >>> 8) & 0xff;
  buf[offset + 3] = value & 0xff;
}

function isPngSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function readChunkType(bytes: Uint8Array, typeOffset: number): string {
  return String.fromCharCode(
    bytes[typeOffset],
    bytes[typeOffset + 1],
    bytes[typeOffset + 2],
    bytes[typeOffset + 3]
  );
}

/**
 * Builds a valid 21-byte PNG `pHYs` chunk (4B length + 4B type + 9B data + 4B CRC32).
 */
export function buildPngPhysChunk(pixelsPerMeterX: number, pixelsPerMeterY: number): Uint8Array {
  const ppuX = Math.max(1, Math.round(pixelsPerMeterX));
  const ppuY = Math.max(1, Math.round(pixelsPerMeterY));

  const chunk = new Uint8Array(4 + 4 + 9 + 4);
  writeUint32BE(chunk, 0, 9); // Data length = 9 bytes
  chunk[4] = 0x70; // 'p'
  chunk[5] = 0x48; // 'H'
  chunk[6] = 0x59; // 'Y'
  chunk[7] = 0x73; // 's'
  writeUint32BE(chunk, 8, ppuX);
  writeUint32BE(chunk, 12, ppuY);
  chunk[16] = 1; // Unit specifier 1 = meters

  const crc = computePngCrc32(chunk.subarray(4, 17));
  writeUint32BE(chunk, 17, crc);
  return chunk;
}

/**
 * Injects (or replaces) the PNG `pHYs` physical pixel dimensions chunk immediately
 * after `IHDR`, preserving all other chunks byte-for-byte.
 */
export function injectPngPhysicalDimensions(
  pngBytes: Uint8Array,
  pixelsPerMeterX: number,
  pixelsPerMeterY: number = pixelsPerMeterX
): Uint8Array<ArrayBuffer> {
  if (!isPngSignature(pngBytes)) {
    throw new Error('Invalid PNG signature');
  }

  const physChunk = buildPngPhysChunk(pixelsPerMeterX, pixelsPerMeterY);
  const parts: Uint8Array[] = [pngBytes.subarray(0, 8)];

  let offset = 8;
  let inserted = false;

  while (offset + 12 <= pngBytes.length) {
    const length = readUint32BE(pngBytes, offset);
    const totalChunkSize = 12 + length;
    if (offset + totalChunkSize > pngBytes.length) {
      throw new Error('Truncated PNG chunk encountered');
    }
    const type = readChunkType(pngBytes, offset + 4);

    // Drop any pre-existing pHYs chunk so we never duplicate it
    if (type !== 'pHYs') {
      parts.push(pngBytes.subarray(offset, offset + totalChunkSize));
    }

    if (type === 'IHDR' && !inserted) {
      parts.push(physChunk);
      inserted = true;
    }

    offset += totalChunkSize;
    if (type === 'IEND') break;
  }

  if (!inserted) {
    throw new Error('PNG missing required IHDR chunk');
  }

  const totalLen = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const part of parts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

export interface ParsedPngPhysicalInfo {
  widthPx: number;
  heightPx: number;
  hasPhysChunk: boolean;
  pixelsPerMeterX: number | null;
  pixelsPerMeterY: number | null;
  unitSpecifier: number | null;
  dpiX: number | null;
  dpiY: number | null;
  widthMm: number | null;
  heightMm: number | null;
  widthInches: number | null;
  heightInches: number | null;
  physCrcValid: boolean;
}

/**
 * Parses a PNG binary buffer to inspect exact `IHDR` pixel size, `pHYs` metadata,
 * CRC32 integrity, and computed physical print dimensions in mm and inches.
 */
export function parsePngPhysicalDimensions(pngBytes: Uint8Array): ParsedPngPhysicalInfo {
  if (!isPngSignature(pngBytes)) {
    throw new Error('Invalid PNG signature');
  }

  let widthPx = 0;
  let heightPx = 0;
  let hasPhysChunk = false;
  let pixelsPerMeterX: number | null = null;
  let pixelsPerMeterY: number | null = null;
  let unitSpecifier: number | null = null;
  let physCrcValid = false;

  let offset = 8;
  while (offset + 12 <= pngBytes.length) {
    const length = readUint32BE(pngBytes, offset);
    const totalChunkSize = 12 + length;
    if (offset + totalChunkSize > pngBytes.length) break;

    const type = readChunkType(pngBytes, offset + 4);
    const dataOffset = offset + 8;

    if (type === 'IHDR' && length >= 8) {
      widthPx = readUint32BE(pngBytes, dataOffset);
      heightPx = readUint32BE(pngBytes, dataOffset + 4);
    } else if (type === 'pHYs' && length === 9) {
      hasPhysChunk = true;
      pixelsPerMeterX = readUint32BE(pngBytes, dataOffset);
      pixelsPerMeterY = readUint32BE(pngBytes, dataOffset + 4);
      unitSpecifier = pngBytes[dataOffset + 8];
      const storedCrc = readUint32BE(pngBytes, dataOffset + 9);
      const expectedCrc = computePngCrc32(pngBytes.subarray(offset + 4, dataOffset + 9));
      physCrcValid = storedCrc === expectedCrc;
    }

    offset += totalChunkSize;
    if (type === 'IEND') break;
  }

  const hasMeterUnits =
    hasPhysChunk &&
    unitSpecifier === 1 &&
    pixelsPerMeterX !== null &&
    pixelsPerMeterX > 0 &&
    pixelsPerMeterY !== null &&
    pixelsPerMeterY > 0;

  const widthMm = hasMeterUnits ? (widthPx / pixelsPerMeterX!) * 1000 : null;
  const heightMm = hasMeterUnits ? (heightPx / pixelsPerMeterY!) * 1000 : null;
  const dpiX = hasMeterUnits ? pixelsPerMeterX! * 0.0254 : null;
  const dpiY = hasMeterUnits ? pixelsPerMeterY! * 0.0254 : null;

  return {
    widthPx,
    heightPx,
    hasPhysChunk,
    pixelsPerMeterX,
    pixelsPerMeterY,
    unitSpecifier,
    dpiX,
    dpiY,
    widthMm,
    heightMm,
    widthInches: widthMm !== null ? widthMm / 25.4 : null,
    heightInches: heightMm !== null ? heightMm / 25.4 : null,
    physCrcValid
  };
}
