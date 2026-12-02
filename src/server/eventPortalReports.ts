import {
  GENDER_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
  getIstDateKey
} from '../utils/membershipRules.ts';
import {
  ExportMetadata,
  generateCsvExportBuffer,
  generateSummaryPdfBuffer,
  generateXlsxExportBuffer
} from './exportGenerator.ts';
import { SuppressedBucket, applyComplementarySuppression } from './filterEngine.ts';
import { formatIstTimestamp } from './opsV7Shared.ts';
import { SMALL_LOCALITY_PRIVACY_THRESHOLD } from './opsRbac.ts';

export interface EventAttendanceRawRow {
  id: number;
  membershipCode: string;
  fullName: string | null;
  wardId: string | null;
  locality: string | null;
  sessionKey: string;
  checkinMethod: string;
  attendanceStatus: string;
  staffEmail: string;
  checkedInAt: Date;
  // Demographic fields are ONLY used for aggregate statistical summaries,
  // NEVER emitted alongside individual member rows!
  gender: string | null;
  motherTongue: string | null;
}

export interface EventScanRawRow {
  id: number;
  membershipCodeRef: string;
  scanOutcome: string;
  staffEmail: string;
  scannedAt: Date;
}

export interface EventSummaryMeta {
  eventId: string;
  title: string;
  description: string;
  venue: string;
  startAt: Date;
  endAt: Date;
  status: string;
  organizerName: string;
}

export interface EventDemographicsSummary {
  suppressionThreshold: number;
  zeroAttendanceMotherTonguesExcluded: boolean;
  privacyNotice: string;
  totalUniqueAttendees: number;
  maleDisplay: string;
  femaleDisplay: string;
  otherOrNotProvidedDisplay: string;
  byGender: SuppressedBucket[];
  byMotherTongue: SuppressedBucket[];
}

export interface EventAggregateStats {
  uniqueCheckedIn: number;
  duplicateAttempts: number;
  failedScans: number;
  totalScans: number;
  firstCheckInIst: string | null;
  latestCheckInIst: string | null;
  checkInsOverTime: Array<{ bucket: string; count: number }>;
  demographics: EventDemographicsSummary;
}

/**
 * Pure, unit-tested aggregate statistics & privacy-safe demographic breakdown
 * for a BVA event.
 * - Excludes voided attendance records.
 * - Excludes zero-attendance mother-tongue categories by default.
 * - Applies <5 primary + complementary disclosure suppression to prevent re-identification.
 * - Never attaches gender or mother tongue to individual attendee records.
 */
export function computeEventAggregateStats(params: {
  attendanceRows: EventAttendanceRawRow[];
  scanRows: EventScanRawRow[];
  suppressionThreshold?: number;
}): EventAggregateStats {
  const threshold = params.suppressionThreshold ?? SMALL_LOCALITY_PRIVACY_THRESHOLD;
  const active = params.attendanceRows.filter((a) => a.attendanceStatus !== 'voided');

  // Deduplicate by membershipCode in case of multi-session events so unique attendees stay exact
  const uniqueMemberMap = new Map<string, EventAttendanceRawRow>();
  for (const row of active) {
    if (!uniqueMemberMap.has(row.membershipCode)) {
      uniqueMemberMap.set(row.membershipCode, row);
    }
  }
  const uniqueAttendees = Array.from(uniqueMemberMap.values());
  const totalUnique = uniqueAttendees.length;

  const duplicateAttempts = params.scanRows.filter((s) => s.scanOutcome === 'duplicate').length;
  const failedScans = params.scanRows.filter(
    (s) => s.scanOutcome !== 'checked_in' && s.scanOutcome !== 'duplicate'
  ).length;

  // 15-min IST time buckets
  const timeBuckets = new Map<string, number>();
  let earliestMs: number | null = null;
  let latestMs: number | null = null;
  for (const row of active) {
    const ms = row.checkedInAt.getTime();
    if (earliestMs === null || ms < earliestMs) earliestMs = ms;
    if (latestMs === null || ms > latestMs) latestMs = ms;

    const ist = new Date(ms + 5.5 * 60 * 60 * 1000);
    const mins = Math.floor(ist.getUTCMinutes() / 15) * 15;
    const label = `${String(ist.getUTCHours()).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    timeBuckets.set(label, (timeBuckets.get(label) || 0) + 1);
  }

  // Gender distribution: Male, Female, Other / Self-Describe / Not Provided
  const genderCounts = new Map<string, number>();
  for (const g of GENDER_OPTIONS) genderCounts.set(g.value, 0);
  genderCounts.set('not_provided', 0);

  const mtCounts = new Map<string, number>();
  for (const mt of MOTHER_TONGUE_OPTIONS) mtCounts.set(mt.value, 0);
  mtCounts.set('not_provided', 0);

  for (const row of uniqueAttendees) {
    const gKey = row.gender && genderCounts.has(row.gender) ? row.gender : 'not_provided';
    genderCounts.set(gKey, (genderCounts.get(gKey) || 0) + 1);

    const mtKey = row.motherTongue && mtCounts.has(row.motherTongue) ? row.motherTongue : 'not_provided';
    mtCounts.set(mtKey, (mtCounts.get(mtKey) || 0) + 1);
  }

  const otherOrNotProvidedRaw =
    (genderCounts.get('self_describe') || 0) +
    (genderCounts.get('prefer_not_to_say') || 0) +
    (genderCounts.get('not_provided') || 0);

  const rawGenderBuckets = [
    { key: 'male', label: 'Male', rawCount: genderCounts.get('male') || 0 },
    { key: 'female', label: 'Female', rawCount: genderCounts.get('female') || 0 },
    {
      key: 'other_or_not_provided',
      label: 'Other / Not Provided',
      rawCount: otherOrNotProvidedRaw
    }
  ];

  const byGender = applyComplementarySuppression(rawGenderBuckets, totalUnique, threshold);

  // Exclude zero-attendance mother-tongue categories by default!
  const rawNonZeroMotherTongues = [
    ...MOTHER_TONGUE_OPTIONS.map((m) => ({
      key: m.value,
      label: m.en,
      rawCount: mtCounts.get(m.value) || 0
    })),
    {
      key: 'not_provided',
      label: 'Not Provided',
      rawCount: mtCounts.get('not_provided') || 0
    }
  ]
    .filter((b) => b.rawCount > 0)
    .sort((a, b) => b.rawCount - a.rawCount || a.label.localeCompare(b.label));

  const byMotherTongue = applyComplementarySuppression(rawNonZeroMotherTongues, totalUnique, threshold);

  const findGenderDisplay = (key: string): string => {
    const found = byGender.find((b) => b.key === key);
    if (!found) return '0';
    return found.displayCount;
  };

  return {
    uniqueCheckedIn: totalUnique,
    duplicateAttempts,
    failedScans,
    totalScans: params.scanRows.length,
    firstCheckInIst: earliestMs !== null ? formatIstTimestamp(new Date(earliestMs)) : null,
    latestCheckInIst: latestMs !== null ? formatIstTimestamp(new Date(latestMs)) : null,
    checkInsOverTime: Array.from(timeBuckets.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([bucket, count]) => ({ bucket, count })),
    demographics: {
      suppressionThreshold: threshold,
      zeroAttendanceMotherTonguesExcluded: true,
      privacyNotice:
        'Aggregate demographic statistics only; never linked to individual members. Mother-tongue categories with zero attendance are omitted. Groups smaller than 5 (and complementary cells) are suppressed to prevent re-identification.',
      totalUniqueAttendees: totalUnique,
      maleDisplay: findGenderDisplay('male'),
      femaleDisplay: findGenderDisplay('female'),
      otherOrNotProvidedDisplay: findGenderDisplay('other_or_not_provided'),
      byGender,
      byMotherTongue
    }
  };
}

export function slugifyEventFilename(title: string, eventId: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const idPart = eventId.replace(/[^A-Za-z0-9-]/g, '').toLowerCase();
  return slug ? `${slug}-${idPart}` : idPart || 'bva-event';
}

export function buildEventReportArtifact(params: {
  format: 'xlsx' | 'pdf' | 'csv';
  exportId: string;
  event: EventSummaryMeta;
  attendanceRows: EventAttendanceRawRow[];
  scanRows: EventScanRawRow[];
  requestedBy: string;
  requestedRole: string;
  purpose?: string;
  now?: Date;
}): {
  buffer: Buffer;
  contentType: string;
  filename: string;
  stats: EventAggregateStats;
  selectedColumns: string[];
} {
  const now = params.now || new Date();
  const stats = computeEventAggregateStats({
    attendanceRows: params.attendanceRows,
    scanRows: params.scanRows
  });

  const dateTag = getIstDateKey(now);
  const safeBase = `bva-event-attendance-${slugifyEventFilename(params.event.title, params.event.eventId)}-${dateTag}`;

  const metadata: ExportMetadata = {
    exportId: params.exportId,
    reportTitle: `BVA Event Attendance Report — ${params.event.title} (${params.event.eventId})`,
    generatedAtIst: formatIstTimestamp(now),
    requestedBy: params.requestedBy,
    requestedRole: params.requestedRole,
    appliedFilters: `Event=${params.event.eventId} · Venue=${params.event.venue} · Status=${params.event.status}`,
    recordCount: stats.uniqueCheckedIn,
    purpose: params.purpose || 'Authorized BVA Event Attendance Report',
    privacyNotice:
      'Attendance register includes minimal operational fields only (excludes mobile, DOB, address, gender, and mother tongue). Demographic counts appear strictly as suppressed aggregate statistics with zero-attendance mother-tongue categories omitted.'
  };

  // Minimal authorized attendance register columns — zero demographic or contact PII!
  const registerColumns = [
    { key: 'membershipCode', label: 'Membership ID' },
    { key: 'fullName', label: 'Full Name' },
    { key: 'wardId', label: 'Ward' },
    { key: 'locality', label: 'Locality' },
    { key: 'checkedInAtIst', label: 'Check-In Time (IST)' },
    { key: 'checkinMethod', label: 'Method' },
    { key: 'attendanceStatus', label: 'Status' }
  ];

  const registerRows = params.attendanceRows
    .filter((a) => a.attendanceStatus !== 'voided')
    .map((a) => ({
      membershipCode: a.membershipCode,
      fullName: a.fullName || 'Verified BVA Member',
      wardId: a.wardId || 'Unassigned',
      locality: a.locality || '',
      checkedInAtIst: formatIstTimestamp(a.checkedInAt),
      checkinMethod: a.checkinMethod === 'manual_code' ? 'Manual Code' : 'QR Scan',
      attendanceStatus: a.attendanceStatus
    }));

  if (params.format === 'csv') {
    const buffer = generateCsvExportBuffer({
      metadata,
      columns: registerColumns,
      rows: registerRows
    });
    return {
      buffer,
      contentType: 'text/csv; charset=utf-8',
      filename: `${safeBase}.csv`,
      stats,
      selectedColumns: registerColumns.map((c) => c.key)
    };
  }

  if (params.format === 'pdf') {
    const genderRows: Array<[string, string, string?]> = stats.demographics.byGender.map((b) => [
      b.label,
      b.displayCount,
      b.displayPercentage
    ]);

    const motherTongueRows: Array<[string, string, string?]> =
      stats.demographics.byMotherTongue.length > 0
        ? stats.demographics.byMotherTongue.map((b) => [b.label, b.displayCount, b.displayPercentage])
        : [['No recorded mother-tongue responses', '0', '0.0%']];

    const timelineRows: Array<[string, string, string?]> =
      stats.checkInsOverTime.length > 0
        ? stats.checkInsOverTime.map((t) => [`${t.bucket} IST (15 min)`, `${t.count} check-ins`])
        : [['No check-in activity recorded', '0']];

    const buffer = generateSummaryPdfBuffer({
      metadata,
      sections: [
        {
          heading: 'Event Information',
          rows: [
            ['Event Name', params.event.title],
            ['Event Purpose', params.event.description || 'Not specified'],
            ['Venue', params.event.venue],
            ['Schedule (IST)', `${formatIstTimestamp(params.event.startAt)} to ${formatIstTimestamp(params.event.endAt)}`],
            ['Event Status', params.event.status.toUpperCase()],
            ['Organizer', params.event.organizerName || params.requestedBy]
          ]
        },
        {
          heading: 'Attendance & Scan Activity Summary',
          rows: [
            ['Total Unique Attendance', String(stats.uniqueCheckedIn)],
            ['Duplicate Scan Attempts', String(stats.duplicateAttempts)],
            ['Invalid / Failed Scans', String(stats.failedScans)],
            ['Total Scan Events', String(stats.totalScans)],
            ['First Check-In (IST)', stats.firstCheckInIst || 'None'],
            ['Latest Check-In (IST)', stats.latestCheckInIst || 'None']
          ]
        },
        {
          heading: 'Aggregate Gender Distribution (Privacy-Suppressed)',
          rows: genderRows
        },
        {
          heading: 'Aggregate Mother-Tongue Distribution (Non-Zero Categories Only)',
          rows: motherTongueRows
        },
        {
          heading: 'Check-In Activity Over Time (15-Min IST Buckets)',
          rows: timelineRows
        },
        {
          heading: `Authorized Attendance Register (${registerRows.length} Records)`,
          rows:
            registerRows.length > 0
              ? registerRows.slice(0, 250).map((r) => [
                  `${r.membershipCode} - ${r.fullName}`,
                  r.wardId || 'Unassigned',
                  r.checkedInAtIst
                ])
              : [['No attendance records yet', '-', '-']]
        }
      ]
    });

    return {
      buffer,
      contentType: 'application/pdf',
      filename: `${safeBase}.pdf`,
      stats,
      selectedColumns: registerColumns.map((c) => c.key)
    };
  }

  // Excel (.xlsx): Summary + Attendance Register + Demographics Summary + Check-In Timeline
  const summaryExtraRows: Array<[string, string]> = [
    ['--- EVENT DETAILS ---', ''],
    ['Event Name', params.event.title],
    ['Event Purpose', params.event.description || 'Not specified'],
    ['Venue', params.event.venue],
    ['Start Time (IST)', formatIstTimestamp(params.event.startAt)],
    ['End Time (IST)', formatIstTimestamp(params.event.endAt)],
    ['Event Status', params.event.status.toUpperCase()],
    ['', ''],
    ['--- ATTENDANCE TOTALS ---', ''],
    ['Total Unique Attendance', String(stats.uniqueCheckedIn)],
    ['Duplicate Scan Attempts', String(stats.duplicateAttempts)],
    ['Invalid / Failed Scans', String(stats.failedScans)],
    ['Total Scan Attempts', String(stats.totalScans)],
    ['First Check-In (IST)', stats.firstCheckInIst || 'None'],
    ['Latest Check-In (IST)', stats.latestCheckInIst || 'None'],
    ['', ''],
    ['--- AGGREGATE GENDER ATTENDANCE (PRIVACY-PROTECTED) ---', ''],
    ...stats.demographics.byGender.map((b): [string, string] => [
      `Gender: ${b.label}`,
      `${b.displayCount} (${b.displayPercentage})`
    ]),
    ['', ''],
    ['--- AGGREGATE MOTHER-TONGUE ATTENDANCE (NON-ZERO CATEGORIES ONLY) ---', ''],
    ...(stats.demographics.byMotherTongue.length > 0
      ? stats.demographics.byMotherTongue.map((b): [string, string] => [
          `Mother Tongue: ${b.label}`,
          `${b.displayCount} (${b.displayPercentage})`
        ])
      : [['Mother Tongue', 'No non-zero categories recorded'] as [string, string]])
  ];

  const demographicRows: Array<Record<string, unknown>> = [
    ...stats.demographics.byGender.map((b) => ({
      dimension: 'Gender',
      category: b.label,
      attendanceCount: b.displayCount,
      share: b.displayPercentage,
      note: b.suppressed ? 'Privacy suppressed (<5 or complementary guard)' : 'Exact aggregate'
    })),
    ...stats.demographics.byMotherTongue.map((b) => ({
      dimension: 'Mother Tongue (Non-Zero)',
      category: b.label,
      attendanceCount: b.displayCount,
      share: b.displayPercentage,
      note: b.suppressed ? 'Privacy suppressed (<5 or complementary guard)' : 'Exact aggregate'
    }))
  ];

  const buffer = generateXlsxExportBuffer({
    metadata,
    columns: registerColumns,
    rows: registerRows,
    dataSheetName: 'Attendance Register',
    summaryExtraRows,
    extraSheets: [
      {
        name: 'Demographic Summary',
        columns: [
          { key: 'dimension', label: 'Dimension' },
          { key: 'category', label: 'Category' },
          { key: 'attendanceCount', label: 'Attendance Count' },
          { key: 'share', label: 'Share (%)' },
          { key: 'note', label: 'Privacy Safeguard Note' }
        ],
        rows: demographicRows
      },
      {
        name: 'Check-In Timeline',
        columns: [
          { key: 'bucket', label: '15-Min Window (IST)' },
          { key: 'count', label: 'Check-Ins' }
        ],
        rows: stats.checkInsOverTime.map((t) => ({ bucket: t.bucket, count: t.count }))
      }
    ]
  });

  return {
    buffer,
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename: `${safeBase}.xlsx`,
    stats,
    selectedColumns: registerColumns.map((c) => c.key)
  };
}
