import zlib from 'node:zlib';

export interface ExportMetadata {
  exportId: string;
  reportTitle: string;
  generatedAtIst: string;
  requestedBy: string;
  requestedRole: string;
  appliedFilters: string;
  recordCount: number;
  purpose?: string;
  privacyNotice?: string;
}

export interface ExportColumnDef {
  key: string;
  label: string;
}

const FORMULA_PREFIX_REGEX = /^[\s]*[=+\-@\t\r]/;

/**
 * Prevents CSV & Excel Formula Injection (CWE-1236) by prefixing cells that begin with
 * `=`, `+`, `-`, `@`, TAB, or CR (even after leading spaces) with a leading apostrophe `'`.
 * Preserves full Marathi, Hindi, Gujarati, and English Unicode text cleanly.
 */
export function sanitizeSpreadsheetCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  const text = String(raw).replace(/\u0000/g, '').trim();
  if (!text) return '';
  if (FORMULA_PREFIX_REGEX.test(text)) {
    return `'${text}`;
  }
  return text;
}

function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Generates an RFC-4180 UTF-8 BOM CSV buffer that displays Devanagari (Marathi/Hindi),
 * Gujarati, and English text cleanly in Microsoft Excel, Google Sheets, and LibreOffice,
 * with metadata header rows and strict CSV formula-injection neutralization.
 */
export function generateCsvExportBuffer(params: {
  metadata: ExportMetadata;
  columns: ExportColumnDef[];
  rows: Array<Record<string, unknown>>;
}): Buffer {
  const lines: string[] = [];
  const metaRows: Array<[string, string]> = [
    ['Report Title', params.metadata.reportTitle],
    ['Export ID', params.metadata.exportId],
    ['Generated At (Asia/Kolkata)', params.metadata.generatedAtIst],
    ['Requested By', `${params.metadata.requestedBy} (${params.metadata.requestedRole})`],
    ['Applied Filters', params.metadata.appliedFilters],
    ['Record Count', String(params.metadata.recordCount)]
  ];
  if (params.metadata.purpose) {
    metaRows.push(['Administrative Purpose', params.metadata.purpose]);
  }
  if (params.metadata.privacyNotice) {
    metaRows.push(['Privacy Notice', params.metadata.privacyNotice]);
  }

  for (const [k, v] of metaRows) {
    lines.push(`${escapeCsvField(sanitizeSpreadsheetCell(k))},${escapeCsvField(sanitizeSpreadsheetCell(v))}`);
  }
  lines.push('');

  lines.push(params.columns.map((c) => escapeCsvField(sanitizeSpreadsheetCell(c.label))).join(','));
  for (const row of params.rows) {
    const cells = params.columns.map((c) => escapeCsvField(sanitizeSpreadsheetCell(row[c.key])));
    lines.push(cells.join(','));
  }

  const bom = Buffer.from([0xef, 0xbb, 0xbf]);
  return Buffer.concat([bom, Buffer.from(lines.join('\r\n'), 'utf8')]);
}

// ============================================================================
// ZERO-DEPENDENCY STANDARDS-COMPLIANT OOXML (.xlsx) GENERATOR (ZIP + XML)
// Supports full UTF-8 Marathi/Hindi/Gujarati Unicode, frozen header row,
// two sheets ("Summary" + "Data"), and strict formula-injection neutralization.
// ============================================================================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipArchive(entries: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const uncompressed = entry.content;
    const compressed = zlib.deflateRawSync(uncompressed);
    const checksum = crc32(uncompressed);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

function colIndexToLetter(index: number): string {
  let n = index + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function buildWorksheetXml(
  rows: string[][],
  options?: { freezeFirstRow?: boolean; colWidths?: number[] }
): string {
  const colsXml =
    options?.colWidths && options.colWidths.length > 0
      ? `<cols>${options.colWidths
          .map(
            (w, idx) =>
              `<col min="${idx + 1}" max="${idx + 1}" width="${Math.max(10, Math.min(60, w))}" customWidth="1"/>`
          )
          .join('')}</cols>`
      : '';

  const sheetViewsXml = options?.freezeFirstRow
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : `<sheetViews><sheetView workbookViewId="0"/></sheetViews>`;

  const rowXmlParts: string[] = [];
  for (let r = 0; r < rows.length; r++) {
    const rowNum = r + 1;
    const cells = rows[r];
    const styleAttr = r === 0 ? ' s="1"' : '';
    const cellXml = cells
      .map((val, c) => {
        const ref = `${colIndexToLetter(c)}${rowNum}`;
        const safe = escapeXml(sanitizeSpreadsheetCell(val));
        return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${safe}</t></is></c>`;
      })
      .join('');
    rowXmlParts.push(`<row r="${rowNum}">${cellXml}</row>`);
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
${sheetViewsXml}
${colsXml}
<sheetData>${rowXmlParts.join('')}</sheetData>
</worksheet>`;
}

export interface ExtraWorksheetDef {
  name: string;
  columns: ExportColumnDef[];
  rows: Array<Record<string, unknown>>;
}

function sanitizeSheetName(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[\\/*?:[\]]/g, ' ').trim().slice(0, 31);
  return cleaned || fallback;
}

function computeColWidths(columns: ExportColumnDef[], dataRows: string[][]): number[] {
  return columns.map((c, idx) => {
    let maxLen = c.label.length + 4;
    for (let i = 1; i < Math.min(dataRows.length, 200); i++) {
      maxLen = Math.max(maxLen, (dataRows[i][idx] || '').length + 3);
    }
    return Math.min(48, Math.max(14, maxLen));
  });
}

export function generateXlsxExportBuffer(params: {
  metadata: ExportMetadata;
  columns: ExportColumnDef[];
  rows: Array<Record<string, unknown>>;
  dataSheetName?: string;
  summaryExtraRows?: Array<[string, string]>;
  extraSheets?: ExtraWorksheetDef[];
}): Buffer {
  const summaryRows: string[][] = [
    ['Field', 'Value'],
    ['Report Title', params.metadata.reportTitle],
    ['Export ID', params.metadata.exportId],
    ['Generated At (Asia/Kolkata)', params.metadata.generatedAtIst],
    ['Requested By', `${params.metadata.requestedBy} (${params.metadata.requestedRole})`],
    ['Applied Filters', params.metadata.appliedFilters],
    ['Record Count', String(params.metadata.recordCount)],
    ['Administrative Purpose', params.metadata.purpose || 'Authorized BVA Membership Administration'],
    [
      'Privacy & Security Notice',
      params.metadata.privacyNotice ||
        'Confidential BVA Operations Centre export. Handle according to party governance and privacy safeguards.'
    ]
  ];

  if (params.summaryExtraRows && params.summaryExtraRows.length > 0) {
    summaryRows.push(['', '']);
    for (const [k, v] of params.summaryExtraRows) {
      summaryRows.push([k, v]);
    }
  }

  const dataRows: string[][] = [
    params.columns.map((c) => c.label),
    ...params.rows.map((row) => params.columns.map((c) => sanitizeSpreadsheetCell(row[c.key])))
  ];

  const colWidths = computeColWidths(params.columns, dataRows);

  const worksheets: Array<{ name: string; xml: string }> = [
    {
      name: 'Summary',
      xml: buildWorksheetXml(summaryRows, { freezeFirstRow: true, colWidths: [34, 60] })
    },
    {
      name: sanitizeSheetName(params.dataSheetName || 'Data', 'Data'),
      xml: buildWorksheetXml(dataRows, { freezeFirstRow: true, colWidths })
    }
  ];

  if (params.extraSheets && params.extraSheets.length > 0) {
    params.extraSheets.forEach((extra, idx) => {
      const extraRows: string[][] = [
        extra.columns.map((c) => c.label),
        ...extra.rows.map((row) => extra.columns.map((c) => sanitizeSpreadsheetCell(row[c.key])))
      ];
      worksheets.push({
        name: sanitizeSheetName(extra.name, `Sheet${idx + 3}`),
        xml: buildWorksheetXml(extraRows, {
          freezeFirstRow: true,
          colWidths: computeColWidths(extra.columns, extraRows)
        })
      });
    });
  }

  const sheetOverrides = worksheets
    .map(
      (_ws, idx) =>
        `  <Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('\n');

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
${sheetOverrides}
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const sheetEntriesXml = worksheets
    .map(
      (ws, idx) =>
        `    <sheet name="${escapeXml(ws.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
    )
    .join('\n');

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
${sheetEntriesXml}
  </sheets>
</workbook>`;

  const sheetRelsXml = worksheets
    .map(
      (_ws, idx) =>
        `  <Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    )
    .join('\n');

  const styleRelId = `rId${worksheets.length + 1}`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${sheetRelsXml}
  <Relationship Id="${styleRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF10285D"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`;

  return buildZipArchive([
    { name: '[Content_Types].xml', content: Buffer.from(contentTypes, 'utf8') },
    { name: '_rels/.rels', content: Buffer.from(rootRels, 'utf8') },
    { name: 'xl/workbook.xml', content: Buffer.from(workbookXml, 'utf8') },
    { name: 'xl/_rels/workbook.xml.rels', content: Buffer.from(workbookRels, 'utf8') },
    { name: 'xl/styles.xml', content: Buffer.from(stylesXml, 'utf8') },
    ...worksheets.map((ws, idx) => ({
      name: `xl/worksheets/sheet${idx + 1}.xml`,
      content: Buffer.from(ws.xml, 'utf8')
    }))
  ]);
}

// ============================================================================
// ZERO-DEPENDENCY SERVER-SIDE SUMMARY PDF GENERATOR (PDF 1.4 — Vercel ESM Safe)
// ============================================================================

function toPdfAscii(raw: string): string {
  return raw
    .replace(/–|—/g, '-')
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function generateSummaryPdfBuffer(params: {
  metadata: ExportMetadata;
  sections: Array<{ heading: string; rows: Array<[string, string, string?]> }>;
}): Buffer {
  const lines: Array<{ text: string; size: number; bold?: boolean }> = [
    { text: 'BAHUJAN VIKAS AAGHADI (BVA) - OPERATIONS CENTRE REPORT', size: 13, bold: true },
    { text: params.metadata.reportTitle, size: 11, bold: true },
    { text: `Export ID: ${params.metadata.exportId} | Generated (IST): ${params.metadata.generatedAtIst}`, size: 9 },
    { text: `Requested By: ${params.metadata.requestedBy} (${params.metadata.requestedRole})`, size: 9 },
    { text: `Applied Filters: ${params.metadata.appliedFilters}`, size: 9 },
    { text: `Record / Sample Count: ${params.metadata.recordCount}`, size: 9 }
  ];

  if (params.metadata.privacyNotice) {
    lines.push({ text: `Privacy: ${params.metadata.privacyNotice}`, size: 8 });
  }
  lines.push({ text: '--------------------------------------------------------------------------------', size: 9 });

  for (const sec of params.sections) {
    lines.push({ text: '', size: 6 });
    lines.push({ text: sec.heading.toUpperCase(), size: 10, bold: true });
    for (const [col1, col2, col3] of sec.rows) {
      const formatted = col3
        ? `${col1.padEnd(32).slice(0, 32)}  ${col2.padEnd(24).slice(0, 24)}  ${col3}`
        : `${col1.padEnd(40).slice(0, 40)}  ${col2}`;
      lines.push({ text: formatted, size: 9 });
    }
  }

  // Paginate cleanly (~52 lines per A4 page)
  const pages: Array<typeof lines> = [];
  const maxLinesPerPage = 52;
  for (let i = 0; i < lines.length; i += maxLinesPerPage) {
    pages.push(lines.slice(i, i + maxLinesPerPage));
  }
  if (pages.length === 0) pages.push([{ text: 'No data.', size: 10 }]);

  // Build PDF objects: 1=Catalog, 2=Pages, 3=FontRegular, 4=FontBold, then pairs of (Page, ContentStream)
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  for (let p = 0; p < pages.length; p++) {
    const pageObjNum = 5 + p * 2;
    pageObjNums.push(pageObjNum);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n');

  pages.forEach((pageLines, idx) => {
    const pageObjNum = 5 + idx * 2;
    const contentObjNum = pageObjNum + 1;
    let y = 800;
    const ops: string[] = ['BT'];
    for (const line of pageLines) {
      const font = line.bold ? '/F2' : '/F1';
      ops.push(`${font} ${line.size} Tf`);
      ops.push(`1 0 0 1 36 ${y} Tm`);
      ops.push(`(${toPdfAscii(line.text.slice(0, 96))}) Tj`);
      y -= line.size + 4;
    }
    ops.push(`1 0 0 1 36 28 Tm /F1 8 Tf (Page ${idx + 1} of ${pages.length} - BVA Operations Centre) Tj`);
    ops.push('ET');
    const stream = ops.join('\n');

    objects.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjNum} 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  let body = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, 'utf8'));
    body += obj;
  }

  const xrefOffset = Buffer.byteLength(body, 'utf8');
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(body, 'utf8');
}
