import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {
  DemographicDifferencingGuard,
  FilterGroup,
  FilterableMemberSnapshot,
  applyComplementarySuppression,
  compileOperationalFilterToSql,
  computeSuppressedDemographicReport,
  evaluateFilterTreeOnSnapshot,
  validateFilterTree
} from './filterEngine.ts';
import {
  generateCsvExportBuffer,
  generateSummaryPdfBuffer,
  generateXlsxExportBuffer,
  sanitizeSpreadsheetCell
} from './exportGenerator.ts';

function sampleRecords(): FilterableMemberSnapshot[] {
  const base: FilterableMemberSnapshot[] = [];
  // 8 Marathi Male 26-35 in Ward 1
  for (let i = 0; i < 8; i++) {
    base.push({
      membershipCode: `BVA-M000${i}`,
      fullName: `मराठी सदस्य ${i}`,
      wardId: 'VVCMC-W01',
      wardNumber: 1,
      locality: 'Virar West',
      stationTown: 'Virar',
      pinCode: '401303',
      recordStatus: 'active',
      cardStatus: 'issued',
      correctionStatus: 'none',
      cardLanguage: 'mr',
      primaryEnrollmentSource: 'DIRECT',
      issuedAt: '2026-05-10T06:00:00.000Z',
      dateOfBirth: '1995-03-15',
      bloodGroup: 'O+',
      gender: 'male',
      motherTongue: 'marathi'
    });
  }
  // 6 Hindi Female 36-45 in Ward 2
  for (let i = 0; i < 6; i++) {
    base.push({
      membershipCode: `BVA-F000${i}`,
      fullName: `हिंदी सदस्य ${i}`,
      wardId: 'VVCMC-W02',
      wardNumber: 2,
      locality: 'Nallasopara East',
      stationTown: 'Nallasopara',
      pinCode: '401209',
      recordStatus: 'active',
      cardStatus: 'regenerated',
      correctionStatus: 'corrected',
      cardLanguage: 'hi',
      primaryEnrollmentSource: 'MEMBER_REFERRAL',
      issuedAt: '2026-05-12T10:00:00.000Z',
      dateOfBirth: '1985-08-20',
      bloodGroup: 'B+',
      gender: 'female',
      motherTongue: 'hindi'
    });
  }
  // 2 Gujarati Non-Binary 18-25 in Ward 1 (small group < 5 -> must trigger primary + complementary suppression!)
  for (let i = 0; i < 2; i++) {
    base.push({
      membershipCode: `BVA-S000${i}`,
      fullName: `ગુજરાતી સભ્ય ${i}`,
      wardId: 'VVCMC-W01',
      wardNumber: 1,
      locality: 'Bolinj',
      stationTown: 'Virar',
      pinCode: '401303',
      recordStatus: 'active',
      cardStatus: 'issued',
      correctionStatus: 'none',
      cardLanguage: 'gu',
      primaryEnrollmentSource: 'DIRECT',
      issuedAt: '2026-05-14T11:00:00.000Z',
      dateOfBirth: '2004-01-10',
      bloodGroup: null,
      gender: 'non_binary',
      motherTongue: 'gujarati'
    });
  }
  return base;
}

test('Operational filter scope strictly blocks demographic fields (no individual demographic outreach lists)', () => {
  const demographicTree: FilterGroup = {
    type: 'group',
    combinator: 'AND',
    children: [
      { type: 'condition', field: 'wardId', operator: 'eq', value: 'VVCMC-W01' },
      { type: 'condition', field: 'motherTongue', operator: 'eq', value: 'marathi' }
    ]
  };

  const opValidation = validateFilterTree(demographicTree, 'operational');
  assert.equal(opValidation.valid, false);
  assert.equal(opValidation.containsDemographicFields, true);

  const demoValidation = validateFilterTree(demographicTree, 'demographic');
  assert.equal(demoValidation.valid, true);
  assert.equal(demoValidation.containsDemographicFields, true);
});

test('Nested AND/OR filter validation rejects contradictory AND conditions', () => {
  const contradictory: FilterGroup = {
    type: 'group',
    combinator: 'AND',
    children: [
      { type: 'condition', field: 'recordStatus', operator: 'eq', value: 'active' },
      { type: 'condition', field: 'recordStatus', operator: 'eq', value: 'revoked' }
    ]
  };
  const res = validateFilterTree(contradictory, 'operational');
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.toLowerCase().includes('contradictory')));
});

test('Nested AND/OR filter tree evaluates accurately on member snapshots', () => {
  const tree: FilterGroup = {
    type: 'group',
    combinator: 'AND',
    children: [
      { type: 'condition', field: 'recordStatus', operator: 'eq', value: 'active' },
      {
        type: 'group',
        combinator: 'OR',
        children: [
          { type: 'condition', field: 'locality', operator: 'contains', value: 'Bolinj' },
          { type: 'condition', field: 'primaryEnrollmentSource', operator: 'eq', value: 'MEMBER_REFERRAL' }
        ]
      }
    ]
  };

  const records = sampleRecords();
  const matched = records.filter((r) => evaluateFilterTreeOnSnapshot(tree, r, new Date('2026-06-01T00:00:00Z')));
  assert.equal(matched.length, 8); // 6 Nallasopara MEMBER_REFERRAL + 2 Bolinj
});

test('Operational Blood Group filter validates, evaluates snapshots, and compiles cleanly to parameterized SQL', () => {
  const eqTree: FilterGroup = {
    type: 'group',
    combinator: 'AND',
    children: [{ type: 'condition', field: 'bloodGroup', operator: 'eq', value: 'O+' }]
  };
  const emptyTree: FilterGroup = {
    type: 'group',
    combinator: 'AND',
    children: [{ type: 'condition', field: 'bloodGroup', operator: 'is_empty' }]
  };
  const inTree: FilterGroup = {
    type: 'group',
    combinator: 'AND',
    children: [{ type: 'condition', field: 'bloodGroup', operator: 'in', value: ['O+', 'B+'] }]
  };

  assert.equal(validateFilterTree(eqTree, 'operational').valid, true);
  assert.equal(validateFilterTree(emptyTree, 'operational').valid, true);
  assert.equal(validateFilterTree(inTree, 'operational').valid, true);

  const records = sampleRecords();
  assert.equal(records.filter((r) => evaluateFilterTreeOnSnapshot(eqTree, r)).length, 8);
  assert.equal(records.filter((r) => evaluateFilterTreeOnSnapshot(emptyTree, r)).length, 2);
  assert.equal(records.filter((r) => evaluateFilterTreeOnSnapshot(inTree, r)).length, 14);

  const compiledEq = compileOperationalFilterToSql(eqTree);
  assert.ok(compiledEq, 'Expected parameterized SQL for bloodGroup eq filter');
  const compiledEmpty = compileOperationalFilterToSql(emptyTree);
  assert.ok(compiledEmpty, 'Expected parameterized SQL for bloodGroup is_empty filter');
});

test('Complementary suppression hides both <5 primary cells and next-smallest cell so hidden counts cannot be subtracted', () => {
  const suppressed = applyComplementarySuppression(
    [
      { key: 'a', label: 'A', rawCount: 10 },
      { key: 'b', label: 'B', rawCount: 6 },
      { key: 'c', label: 'C', rawCount: 2 } // single <5 cell -> must also suppress 'b' (6)!
    ],
    18,
    5
  );

  const cellA = suppressed.find((x) => x.key === 'a')!;
  const cellB = suppressed.find((x) => x.key === 'b')!;
  const cellC = suppressed.find((x) => x.key === 'c')!;

  assert.equal(cellA.suppressed, false);
  assert.equal(cellA.count, 10);
  assert.equal(cellC.suppressed, true);
  assert.equal(cellC.suppressionReason, 'below_threshold');
  assert.equal(cellC.count, null);
  assert.equal(cellB.suppressed, true);
  assert.equal(cellB.suppressionReason, 'complementary_disclosure_guard');
  assert.equal(cellB.count, null);
});

test('Aggregate demographic report contains zero PII and enforces <5 suppression', () => {
  const report = computeSuppressedDemographicReport({
    records: sampleRecords(),
    filterSummary: 'All Members',
    now: new Date('2026-06-01T00:00:00Z')
  });

  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes('BVA-M0000'), false);
  assert.equal(serialized.includes('मराठी सदस्य'), false);

  // Gujarati (count=2) is suppressed (<5) AND Hindi (count=6, smallest >=5) is complementary-suppressed!
  const guj = report.byMotherTongue.find((b) => b.key === 'gujarati')!;
  const hin = report.byMotherTongue.find((b) => b.key === 'hindi')!;
  const mar = report.byMotherTongue.find((b) => b.key === 'marathi')!;
  assert.equal(guj.suppressed, true);
  assert.equal(hin.suppressed, true);
  assert.equal(mar.suppressed, false);
  assert.equal(mar.count, 8);
});

test('DemographicDifferencingGuard blocks narrow-delta overlapping age queries', () => {
  const guard = new DemographicDifferencingGuard({ minDelta: 5 });
  const r1 = guard.checkAndRecord({
    actorKey: 'analyst@bva.org',
    signature: 'sig_18_40',
    matchedCount: 50,
    ageBounds: [18, 40],
    nowMs: 1000
  });
  assert.equal(r1.allowed, true);

  // Narrow-delta overlapping query (delta = 2 < 5) must be blocked!
  const r2 = guard.checkAndRecord({
    actorKey: 'analyst@bva.org',
    signature: 'sig_18_39',
    matchedCount: 48,
    ageBounds: [18, 39],
    nowMs: 2000
  });
  assert.equal(r2.allowed, false);
});

test('Spreadsheet formula injection sanitizer neutralizes dangerous prefixes while preserving Unicode', () => {
  assert.equal(sanitizeSpreadsheetCell('=CMD("calc")'), '\'=CMD("calc")');
  assert.equal(sanitizeSpreadsheetCell('  +1+1'), '\'+1+1');
  assert.equal(sanitizeSpreadsheetCell('-2+3'), '\'-2+3');
  assert.equal(sanitizeSpreadsheetCell('@SUM(A1:A5)'), '\'@SUM(A1:A5)');
  assert.equal(sanitizeSpreadsheetCell('हितेंद्र ठाकूर · ગુજરાતી'), 'हितेंद्र ठाकूर · ગુજરાતી');
});

test('CSV, native OOXML XLSX, and PDF exports preserve Marathi/Hindi/Gujarati UTF-8 & valid headers', () => {
  const metadata = {
    exportId: 'EXP-TEST01',
    reportTitle: 'BVA Test Export',
    generatedAtIst: '02 Dec 2026, 04:30:00 pm',
    requestedBy: 'owner@bva.org',
    requestedRole: 'system_owner',
    appliedFilters: 'All Records',
    recordCount: 2
  };
  const columns = [
    { key: 'code', label: 'Membership ID' },
    { key: 'name', label: 'Full Name' }
  ];
  const rows = [
    { code: 'BVA-1P22N', name: 'हितेंद्र ठाकूर / ગુજરાતી' },
    { code: 'BVA-2X99K', name: '=HYPERLINK("http://evil")' }
  ];

  // CSV with UTF-8 BOM + formula neutralization
  const csvBuf = generateCsvExportBuffer({ metadata, columns, rows });
  assert.equal(csvBuf[0], 0xef);
  assert.equal(csvBuf[1], 0xbb);
  assert.equal(csvBuf[2], 0xbf);
  const csvText = csvBuf.subarray(3).toString('utf8');
  assert.ok(csvText.includes('हितेंद्र ठाकूर / ગુજરાતી'));
  assert.ok(csvText.includes('\'=HYPERLINK'));

  // Native OOXML XLSX (ZIP signature PK\x03\x04 + valid deflated XML containing Marathi/Gujarati)
  const xlsxBuf = generateXlsxExportBuffer({ metadata, columns, rows });
  assert.equal(xlsxBuf.subarray(0, 4).toString('hex'), '504b0304');
  // Locate sheet2.xml local header and inflate to confirm UTF-8 text inside XML!
  const sheet2Marker = Buffer.from('xl/worksheets/sheet2.xml', 'utf8');
  const nameIdx = xlsxBuf.indexOf(sheet2Marker);
  assert.ok(nameIdx > 0, 'sheet2.xml entry present in xlsx zip');
  const localHeaderStart = nameIdx - 30;
  const compressedSize = xlsxBuf.readUInt32LE(localHeaderStart + 18);
  const dataStart = nameIdx + sheet2Marker.length;
  const inflatedXml = zlib.inflateRawSync(xlsxBuf.subarray(dataStart, dataStart + compressedSize)).toString('utf8');
  assert.ok(inflatedXml.includes('हितेंद्र ठाकूर / ગુજરાતી'));
  assert.ok(inflatedXml.includes('&apos;=HYPERLINK'));

  // PDF 1.4 summary buffer
  const pdfBuf = generateSummaryPdfBuffer({
    metadata,
    sections: [{ heading: 'Summary', rows: [['Total Active', '2', '100%']] }]
  });
  const pdfStr = pdfBuf.toString('utf8');
  assert.ok(pdfStr.startsWith('%PDF-1.4'));
  assert.ok(pdfStr.includes('%%EOF'));
});

test('SYNTHETIC SCALE BENCHMARK (In-Memory Only): 10,000 & 100,000 records filter + suppressed demographic aggregation', () => {
  const buildSynthetic = (n: number): FilterableMemberSnapshot[] => {
    const wards = ['VVCMC-W01', 'VVCMC-W02', 'VVCMC-W07', 'VVCMC-W12', 'VVCMC-W19'];
    const genders = ['male', 'female', 'prefer_not_to_say', null];
    const langs = ['marathi', 'hindi', 'gujarati', 'konkani', 'urdu', null];
    const dobs = ['1998-04-12', '1990-07-05', '1982-11-22', '1968-02-19', '1955-09-01'];
    const out: FilterableMemberSnapshot[] = new Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = {
        membershipCode: `BVA-${String(i).padStart(6, '0')}`,
        fullName: `Synthetic Member ${i}`,
        wardId: wards[i % wards.length],
        wardNumber: (i % 29) + 1,
        locality: i % 2 === 0 ? 'Virar West' : 'Vasai West',
        stationTown: i % 2 === 0 ? 'Virar' : 'Vasai',
        pinCode: i % 2 === 0 ? '401303' : '401202',
        recordStatus: i % 20 === 0 ? 'inactive' : 'active',
        cardStatus: 'issued',
        correctionStatus: 'none',
        cardLanguage: 'en',
        primaryEnrollmentSource: i % 3 === 0 ? 'MEMBER_REFERRAL' : 'DIRECT',
        issuedAt: '2026-05-15T06:00:00.000Z',
        dateOfBirth: dobs[i % dobs.length],
        gender: genders[i % genders.length],
        motherTongue: langs[i % langs.length]
      };
    }
    return out;
  };

  const tree: FilterGroup = {
    type: 'group',
    combinator: 'AND',
    children: [
      { type: 'condition', field: 'recordStatus', operator: 'eq', value: 'active' },
      { type: 'condition', field: 'motherTongue', operator: 'eq', value: 'marathi' }
    ]
  };

  const dataset10k = buildSynthetic(10_000);
  const t1 = performance.now();
  const rep10k = computeSuppressedDemographicReport({
    records: dataset10k,
    filterTree: tree,
    filterSummary: 'Synthetic 10k'
  });
  const ms10k = Math.round(performance.now() - t1);

  const dataset100k = buildSynthetic(100_000);
  const t2 = performance.now();
  const rep100k = computeSuppressedDemographicReport({
    records: dataset100k,
    filterTree: tree,
    filterSummary: 'Synthetic 100k'
  });
  const ms100k = Math.round(performance.now() - t2);

  console.log(`[Synthetic Benchmark] 10k records: ${ms10k}ms (matched=${rep10k.matchedTotal}), 100k records: ${ms100k}ms (matched=${rep100k.matchedTotal})`);
  assert.ok((rep10k.matchedTotal ?? 0) > 1000);
  assert.ok((rep100k.matchedTotal ?? 0) > 10000);
  assert.ok(ms10k < 2500, `10k aggregation took ${ms10k}ms`);
  assert.ok(ms100k < 8000, `100k aggregation took ${ms100k}ms`);
});
