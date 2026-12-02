import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {
  CARD_EXPORT_DPI,
  CARD_EXPORT_PIXELS_PER_METER,
  CARD_EXPORT_PNG_HEIGHT,
  CARD_EXPORT_PNG_WIDTH,
  CARD_HEIGHT_CM,
  CARD_HEIGHT_INCHES,
  CARD_HEIGHT_MM,
  CARD_WIDTH_CM,
  CARD_WIDTH_INCHES,
  CARD_WIDTH_MM
} from './membershipRules';
import {
  computePngCrc32,
  injectPngPhysicalDimensions,
  parsePngPhysicalDimensions
} from './pngPhysicalMetadata';
import { buildMembershipCardPdfDocument } from './membershipCardCanvas';

function makeMinimalPng(width: number, height: number): Uint8Array {
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

  function chunk(type: string, data: Uint8Array): Uint8Array {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    const crc = computePngCrc32(out.subarray(4, 8 + data.length));
    dv.setUint32(8 + data.length, crc, false);
    return out;
  }

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Minimal valid 1-row zlib stream (only used for header/chunk tests; for jsPDF we use 1x1)
  const rawScanline = new Uint8Array(height * (1 + width * 3));
  const idatData = new Uint8Array(zlib.deflateSync(rawScanline));

  const parts = [sig, chunk('IHDR', ihdr), chunk('IDAT', idatData), chunk('IEND', new Uint8Array(0))];
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    result.set(p, offset);
    offset += p.length;
  }
  return result;
}

test('ISO/IEC 7810 ID-1 (CR80) exact dimension constants match 85.60 mm × 53.98 mm', () => {
  assert.equal(CARD_WIDTH_MM, 85.6);
  assert.equal(CARD_HEIGHT_MM, 53.98);
  assert.equal(CARD_WIDTH_CM, 8.56);
  assert.equal(CARD_HEIGHT_CM, 5.398);
  assert.equal(Number(CARD_WIDTH_INCHES.toFixed(2)), 3.37);
  assert.equal(Number(CARD_HEIGHT_INCHES.toFixed(2)), 2.13);
  assert.equal(CARD_EXPORT_DPI, 600);
  assert.equal(CARD_EXPORT_PIXELS_PER_METER, 23622);
  assert.equal(CARD_EXPORT_PNG_WIDTH, 2022);
  assert.equal(CARD_EXPORT_PNG_HEIGHT, 1275);
});

test('buildMembershipCardPdfDocument produces a 2-page PDF with exact 85.60 mm × 53.98 mm MediaBoxes', () => {
  const tinyPng = makeMinimalPng(1, 1);
  const dataUrl = `data:image/png;base64,${Buffer.from(tinyPng).toString('base64')}`;

  const pdf = buildMembershipCardPdfDocument(dataUrl, dataUrl, 'BVA-1P22N');

  assert.equal(pdf.getNumberOfPages(), 2);
  assert.ok(Math.abs(pdf.internal.pageSize.getWidth() - 85.6) < 1e-6);
  assert.ok(Math.abs(pdf.internal.pageSize.getHeight() - 53.98) < 1e-6);

  const rawDataUri = pdf.output('datauristring');
  const pdfBinary = Buffer.from(rawDataUri.split(',')[1], 'base64').toString('latin1');
  const mediaBoxes = [...pdfBinary.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([0-9.]+)\s+([0-9.]+)\s*\]/g)];
  assert.equal(mediaBoxes.length, 2, 'Expected exactly 2 pages with MediaBox');

  for (const match of mediaBoxes) {
    const widthPt = Number(match[1]);
    const heightPt = Number(match[2]);
    const widthMm = (widthPt / 72) * 25.4;
    const heightMm = (heightPt / 72) * 25.4;
    const widthIn = widthPt / 72;
    const heightIn = heightPt / 72;

    // Exact to better than 0.0001 mm (0.1 microns)
    assert.ok(Math.abs(widthMm - 85.6) < 0.0001, `Expected 85.60 mm, got ${widthMm}`);
    assert.ok(Math.abs(heightMm - 53.98) < 0.0001, `Expected 53.98 mm, got ${heightMm}`);
    assert.equal(Number(widthIn.toFixed(2)), 3.37);
    assert.equal(Number(heightIn.toFixed(2)), 2.13);
  }
});

test('injectPngPhysicalDimensions embeds valid 600 DPI pHYs chunk yielding exact 85.60 mm × 53.98 mm print size', () => {
  // Build a lightweight synthetic PNG with IHDR dimensions 2022 × 1275 (no pHYs yet)
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, CARD_EXPORT_PNG_WIDTH, false);
  ihdrView.setUint32(4, CARD_EXPORT_PNG_HEIGHT, false);
  ihdrData[8] = 8;
  ihdrData[9] = 6;

  function wrapChunk(type: string, data: Uint8Array): Uint8Array {
    const buf = new Uint8Array(12 + data.length);
    const dv = new DataView(buf.buffer);
    dv.setUint32(0, data.length, false);
    for (let i = 0; i < 4; i++) buf[4 + i] = type.charCodeAt(i);
    buf.set(data, 8);
    dv.setUint32(8 + data.length, computePngCrc32(buf.subarray(4, 8 + data.length)), false);
    return buf;
  }

  const ihdr = wrapChunk('IHDR', ihdrData);
  const idat = wrapChunk('IDAT', new Uint8Array([1, 2, 3, 4]));
  const iend = wrapChunk('IEND', new Uint8Array(0));
  const rawPng = new Uint8Array(sig.length + ihdr.length + idat.length + iend.length);
  rawPng.set(sig, 0);
  rawPng.set(ihdr, sig.length);
  rawPng.set(idat, sig.length + ihdr.length);
  rawPng.set(iend, sig.length + ihdr.length + idat.length);

  const before = parsePngPhysicalDimensions(rawPng);
  assert.equal(before.hasPhysChunk, false);
  assert.equal(before.widthPx, 2022);
  assert.equal(before.heightPx, 1275);

  const calibrated = injectPngPhysicalDimensions(
    rawPng,
    CARD_EXPORT_PIXELS_PER_METER,
    CARD_EXPORT_PIXELS_PER_METER
  );
  const parsed = parsePngPhysicalDimensions(calibrated);

  assert.equal(parsed.hasPhysChunk, true);
  assert.equal(parsed.physCrcValid, true);
  assert.equal(parsed.unitSpecifier, 1);
  assert.equal(parsed.pixelsPerMeterX, 23622);
  assert.equal(parsed.pixelsPerMeterY, 23622);
  assert.equal(Math.round(parsed.dpiX!), 600);
  assert.equal(Math.round(parsed.dpiY!), 600);
  assert.equal(parsed.widthMm!.toFixed(2), '85.60');
  assert.equal(parsed.heightMm!.toFixed(2), '53.98');
  assert.equal((parsed.widthMm! / 10).toFixed(2), '8.56');
  assert.equal((parsed.heightMm! / 10).toFixed(1), '5.4');
  assert.equal(parsed.widthInches!.toFixed(2), '3.37');
  assert.equal(parsed.heightInches!.toFixed(2), '2.13');

  // Calling inject again must replace rather than duplicate pHYs
  const reInjected = injectPngPhysicalDimensions(
    calibrated,
    CARD_EXPORT_PIXELS_PER_METER,
    CARD_EXPORT_PIXELS_PER_METER
  );
  assert.equal(reInjected.length, calibrated.length);
  assert.deepEqual(reInjected, calibrated);
});
