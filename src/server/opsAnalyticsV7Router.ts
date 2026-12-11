import crypto from 'node:crypto';
import express from 'express';
import { and, count, desc, eq, gte, ilike, lte, ne, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  bvaCardIssuances,
  bvaDuplicateCases,
  bvaEventAttendance,
  bvaExportAuditLogs,
  bvaMemberships,
  bvaOpsTelemetryEvents,
  bvaQrVerifications,
  bvaWards
} from '../db/schema.ts';
import { BLOOD_GROUP_OPTIONS, getIstDateKey } from '../utils/membershipRules.ts';
import {
  DemographicDifferencingGuard,
  FilterGroup,
  FilterableMemberSnapshot,
  computeSuppressedDemographicReport,
  extractAgeBoundsFromTree,
  validateFilterTree
} from './filterEngine.ts';
import {
  ExportMetadata,
  generateCsvExportBuffer,
  generateSummaryPdfBuffer,
  generateXlsxExportBuffer
} from './exportGenerator.ts';
import { generateEntityId } from './opsCrypto.ts';
import { hasPermission } from './opsRbac.ts';
import {
  OpsRequest,
  OpsV7Dependencies,
  formatIstTimestamp,
  getIstRangeBoundaries
} from './opsV7Shared.ts';

function parseMonthRangeIst(monthParam: string): { startUtc: Date; endUtc: Date; label: string } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(monthParam.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || year < 2020 || year > 2100) return null;
  const startUtc = new Date(`${m[1]}-${m[2]}-01T00:00:00.000+05:30`);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextMonthStr = String(nextMonth).padStart(2, '0');
  const nextStartUtc = new Date(`${nextYear}-${nextMonthStr}-01T00:00:00.000+05:30`);
  const endUtc = new Date(nextStartUtc.getTime() - 1);
  return { startUtc, endUtc, label: `${m[1]}-${m[2]}` };
}

function getIsoWeekKey(istDateKey: string): string {
  const dt = new Date(`${istDateKey}T00:00:00.000Z`);
  const day = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createOpsAnalyticsV7Router(deps: OpsV7Dependencies): express.Router {
  const router = express.Router();
  const differencingGuard = new DemographicDifferencingGuard();

  // 1. COMPREHENSIVE REGISTRATION STATISTICS & DATE-WISE DASHBOARD (Asia/Kolkata IST)
  router.get(
    '/analytics/registrations',
    deps.requireVerifiedStaff,
    deps.requirePermission('overview:read'),
    async (req: OpsRequest, res) => {
      try {
        const bounds = getIstRangeBoundaries();
        const monthParam = typeof req.query.month === 'string' ? req.query.month.trim() : '';
        const fromParam = typeof req.query.from === 'string' ? req.query.from.trim() : '';
        const toParam = typeof req.query.to === 'string' ? req.query.to.trim() : '';

        const selectedMonth = monthParam ? parseMonthRangeIst(monthParam) : null;
        const customFrom = /^\d{4}-\d{2}-\d{2}$/.test(fromParam)
          ? new Date(`${fromParam}T00:00:00.000+05:30`)
          : null;
        const customTo = /^\d{4}-\d{2}-\d{2}$/.test(toParam)
          ? new Date(`${toParam}T23:59:59.999+05:30`)
          : null;

        const [
          summaryRows,
          wardTotalsRows,
          bloodGroupRows,
          allWards,
          dailyRows,
          cardIssuanceStats,
          pendingDupRows,
          failedRegRows
        ] = await Promise.all([
          db
            .select({
              totalEver: sql<number>`COUNT(*)::int`,
              totalActive: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.recordStatus} = 'active')::int`,
              totalInactive: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.recordStatus} = 'inactive')::int`,
              totalRevoked: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.recordStatus} = 'revoked')::int`,
              today: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.issuedAt} >= ${bounds.todayStartUtc})::int`,
              yesterday: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.issuedAt} >= ${bounds.yesterdayStartUtc} AND ${bvaMemberships.issuedAt} < ${bounds.todayStartUtc})::int`,
              last7Days: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.issuedAt} >= ${bounds.last7DaysStartUtc})::int`,
              last30Days: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.issuedAt} >= ${bounds.last30DaysStartUtc})::int`,
              currentMonth: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.issuedAt} >= ${bounds.currentMonthStartUtc})::int`,
              cardsIssued: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.cardStatus} IN ('issued', 'regenerated'))::int`,
              cardsRegenerated: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.cardVersion} > 1)::int`,
              pendingCorrections: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.correctionStatus} = 'pending_review')::int`
            })
            .from(bvaMemberships),
          db
            .select({
              wardId: bvaMemberships.residentialWardId,
              total: sql<number>`COUNT(*)::int`,
              active: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.recordStatus} = 'active')::int`,
              today: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.issuedAt} >= ${bounds.todayStartUtc})::int`,
              last30Days: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.issuedAt} >= ${bounds.last30DaysStartUtc})::int`
            })
            .from(bvaMemberships)
            .groupBy(bvaMemberships.residentialWardId),
          db
            .select({
              bloodGroup: bvaMemberships.bloodGroup,
              total: sql<number>`COUNT(*)::int`,
              active: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.recordStatus} = 'active')::int`
            })
            .from(bvaMemberships)
            .groupBy(bvaMemberships.bloodGroup),
          db.select().from(bvaWards),
          db
            .select({
              issuedAt: bvaMemberships.issuedAt,
              recordStatus: bvaMemberships.recordStatus
            })
            .from(bvaMemberships),
          db
            .select({
              totalIssuances: sql<number>`COUNT(*)::int`,
              regenerations: sql<number>`COUNT(*) FILTER (WHERE ${bvaCardIssuances.actionType} = 'regeneration')::int`
            })
            .from(bvaCardIssuances),
          db
            .select({ total: count() })
            .from(bvaDuplicateCases)
            .where(eq(bvaDuplicateCases.status, 'pending')),
          db
            .select({ total: count() })
            .from(bvaOpsTelemetryEvents)
            .where(
              and(
                ilike(bvaOpsTelemetryEvents.endpoint, '%membership%'),
                gte(bvaOpsTelemetryEvents.statusCode, 400)
              )
            )
        ]);

        let selectedMonthCount: number | null = null;
        if (selectedMonth) {
          const [r] = await db
            .select({ total: count() })
            .from(bvaMemberships)
            .where(
              and(
                gte(bvaMemberships.issuedAt, selectedMonth.startUtc),
                lte(bvaMemberships.issuedAt, selectedMonth.endUtc)
              )
            );
          selectedMonthCount = Number(r?.total ?? 0);
        }

        let customRangeCount: number | null = null;
        if (customFrom && customTo && customFrom <= customTo) {
          const [r] = await db
            .select({ total: count() })
            .from(bvaMemberships)
            .where(
              and(
                gte(bvaMemberships.issuedAt, customFrom),
                lte(bvaMemberships.issuedAt, customTo)
              )
            );
          customRangeCount = Number(r?.total ?? 0);
        }

        // Build IST daily, weekly, monthly, and cumulative series
        const dailyMap = new Map<string, number>();
        const weeklyMap = new Map<string, number>();
        const monthlyMap = new Map<string, number>();

        // Pre-populate last 30 IST days so charts have smooth zero-filled dates
        for (let i = 29; i >= 0; i--) {
          const dt = new Date(bounds.todayStartUtc.getTime() - i * 86400000);
          dailyMap.set(getIstDateKey(dt), 0);
        }

        for (const row of dailyRows) {
          const istDate = getIstDateKey(row.issuedAt);
          dailyMap.set(istDate, (dailyMap.get(istDate) || 0) + 1);
          const wk = getIsoWeekKey(istDate);
          weeklyMap.set(wk, (weeklyMap.get(wk) || 0) + 1);
          const mo = istDate.slice(0, 7);
          monthlyMap.set(mo, (monthlyMap.get(mo) || 0) + 1);
        }

        const dailySeries = Array.from(dailyMap.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-60)
          .map(([date, total]) => ({ date, count: total }));

        let runningTotal = 0;
        const allDatesSorted = Array.from(dailyMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        const cumulativeSeries = allDatesSorted
          .map(([date, total]) => {
            runningTotal += total;
            return { date, cumulative: runningTotal, added: total };
          })
          .slice(-60);

        const weeklySeries = Array.from(weeklyMap.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-16)
          .map(([week, total]) => ({ week, count: total }));

        const monthlySeries = Array.from(monthlyMap.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-12)
          .map(([month, total]) => ({ month, count: total }));

        const wardLookup = new Map(allWards.map((w) => [w.wardId, w]));
        const wardComparison = wardTotalsRows
          .map((wt) => {
            const w = wt.wardId ? wardLookup.get(wt.wardId) : null;
            return {
              wardId: wt.wardId || 'UNASSIGNED',
              wardNumber: w?.wardNumber ?? null,
              wardLabel: w ? `Ward ${String(w.wardNumber).padStart(2, '0')} · ${w.wardNameEn}` : 'Unassigned / Pending Ward',
              total: Number(wt.total ?? 0),
              active: Number(wt.active ?? 0),
              today: Number(wt.today ?? 0),
              last30Days: Number(wt.last30Days ?? 0)
            };
          })
          .sort((a, b) => b.total - a.total);

        const bgMap = new Map<string, { total: number; active: number }>();
        let bgUnspecifiedTotal = 0;
        let bgUnspecifiedActive = 0;
        for (const r of bloodGroupRows) {
          const key = (r.bloodGroup || '').trim().toUpperCase();
          if (key) {
            const cur = bgMap.get(key) || { total: 0, active: 0 };
            cur.total += Number(r.total ?? 0);
            cur.active += Number(r.active ?? 0);
            bgMap.set(key, cur);
          } else {
            bgUnspecifiedTotal += Number(r.total ?? 0);
            bgUnspecifiedActive += Number(r.active ?? 0);
          }
        }
        const bloodGroupDistribution = [
          ...BLOOD_GROUP_OPTIONS.map((bg) => ({
            bloodGroup: bg,
            label: bg,
            total: bgMap.get(bg)?.total ?? 0,
            active: bgMap.get(bg)?.active ?? 0
          })),
          ...(bgUnspecifiedTotal > 0
            ? [
                {
                  bloodGroup: 'UNSPECIFIED',
                  label: 'Not Set (Legacy)',
                  total: bgUnspecifiedTotal,
                  active: bgUnspecifiedActive
                }
              ]
            : [])
        ];

        const s = summaryRows[0];
        const cardIss = cardIssuanceStats[0];

        return res.status(200).json({
          timezone: 'Asia/Kolkata',
          istToday: bounds.istToday,
          kpis: {
            totalEverCreated: Number(s?.totalEver ?? 0),
            totalActive: Number(s?.totalActive ?? 0),
            totalInactive: Number(s?.totalInactive ?? 0),
            totalRevoked: Number(s?.totalRevoked ?? 0),
            today: Number(s?.today ?? 0),
            yesterday: Number(s?.yesterday ?? 0),
            last7Days: Number(s?.last7Days ?? 0),
            last30Days: Number(s?.last30Days ?? 0),
            currentMonth: Number(s?.currentMonth ?? 0),
            selectedMonth: selectedMonth ? { month: selectedMonth.label, count: selectedMonthCount } : null,
            customRange:
              customFrom && customTo && customFrom <= customTo
                ? { from: fromParam, to: toParam, count: customRangeCount }
                : null,
            cardsIssued: Number(s?.cardsIssued ?? 0),
            cardsRegenerated: Math.max(
              Number(s?.cardsRegenerated ?? 0),
              Number(cardIss?.regenerations ?? 0)
            ),
            totalCardIssuances: Number(cardIss?.totalIssuances ?? 0),
            pendingCorrections: Number(s?.pendingCorrections ?? 0),
            pendingDuplicates: Number(pendingDupRows[0]?.total ?? 0),
            failedRegistrationsLogged: Number(failedRegRows[0]?.total ?? 0)
          },
          charts: {
            daily: dailySeries,
            weekly: weeklySeries,
            monthly: monthlySeries,
            cumulative: cumulativeSeries,
            statusDistribution: [
              { key: 'active', label: 'Active', count: Number(s?.totalActive ?? 0) },
              { key: 'inactive', label: 'Inactive', count: Number(s?.totalInactive ?? 0) },
              { key: 'revoked', label: 'Revoked', count: Number(s?.totalRevoked ?? 0) }
            ],
            wardComparison,
            bloodGroupDistribution
          }
        });
      } catch (err) {
        console.error('GET /v7/analytics/registrations failed:', err);
        return res.status(503).json({
          code: 'ANALYTICS_UNAVAILABLE',
          message: 'Unable to compute registration analytics right now.'
        });
      }
    }
  );

  // Helper to fetch lightweight demographic snapshot (strictly server-side, never returned raw!)
  async function loadSnapshotsForDemographics(wardIdFilter?: string): Promise<FilterableMemberSnapshot[]> {
    const [members, wards, attendanceRows] = await Promise.all([
      wardIdFilter
        ? db
            .select({
              membershipCode: bvaMemberships.membershipCode,
              fullName: bvaMemberships.fullName,
              bloodGroup: bvaMemberships.bloodGroup,
              wardId: bvaMemberships.residentialWardId,
              locality: bvaMemberships.locality,
              stationTown: bvaMemberships.stationTown,
              pinCode: bvaMemberships.pinCode,
              recordStatus: bvaMemberships.recordStatus,
              cardStatus: bvaMemberships.cardStatus,
              correctionStatus: bvaMemberships.correctionStatus,
              cardLanguage: bvaMemberships.cardLanguage,
              primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource,
              issuedAt: bvaMemberships.issuedAt,
              dateOfBirth: bvaMemberships.dateOfBirth,
              gender: bvaMemberships.gender,
              motherTongue: bvaMemberships.motherTongue
            })
            .from(bvaMemberships)
            .where(eq(bvaMemberships.residentialWardId, wardIdFilter))
        : db
            .select({
              membershipCode: bvaMemberships.membershipCode,
              fullName: bvaMemberships.fullName,
              bloodGroup: bvaMemberships.bloodGroup,
              wardId: bvaMemberships.residentialWardId,
              locality: bvaMemberships.locality,
              stationTown: bvaMemberships.stationTown,
              pinCode: bvaMemberships.pinCode,
              recordStatus: bvaMemberships.recordStatus,
              cardStatus: bvaMemberships.cardStatus,
              correctionStatus: bvaMemberships.correctionStatus,
              cardLanguage: bvaMemberships.cardLanguage,
              primaryEnrollmentSource: bvaMemberships.primaryEnrollmentSource,
              issuedAt: bvaMemberships.issuedAt,
              dateOfBirth: bvaMemberships.dateOfBirth,
              gender: bvaMemberships.gender,
              motherTongue: bvaMemberships.motherTongue
            })
            .from(bvaMemberships),
      db.select({ wardId: bvaWards.wardId, wardNumber: bvaWards.wardNumber }).from(bvaWards),
      db
        .select({
          membershipCode: bvaEventAttendance.membershipCode,
          eventId: bvaEventAttendance.eventId
        })
        .from(bvaEventAttendance)
        .where(ne(bvaEventAttendance.attendanceStatus, 'voided'))
    ]);

    const wardNumberMap = new Map(wards.map((w) => [w.wardId, w.wardNumber]));
    const attendanceMap = new Map<string, Set<string>>();
    for (const a of attendanceRows) {
      const set = attendanceMap.get(a.membershipCode) || new Set<string>();
      set.add(a.eventId);
      attendanceMap.set(a.membershipCode, set);
    }

    return members.map((m) => ({
      membershipCode: m.membershipCode,
      fullName: m.fullName,
      bloodGroup: m.bloodGroup,
      wardId: m.wardId,
      wardNumber: m.wardId ? wardNumberMap.get(m.wardId) ?? null : null,
      locality: m.locality,
      stationTown: m.stationTown,
      pinCode: m.pinCode,
      recordStatus: m.recordStatus,
      cardStatus: m.cardStatus,
      correctionStatus: m.correctionStatus,
      cardLanguage: m.cardLanguage,
      primaryEnrollmentSource: m.primaryEnrollmentSource,
      issuedAt: m.issuedAt,
      dateOfBirth: m.dateOfBirth,
      gender: m.gender,
      motherTongue: m.motherTongue,
      attendedEventIds: attendanceMap.get(m.membershipCode)
    }));
  }

  // 2. PRIVACY-PRESERVING AGGREGATE DEMOGRAPHIC ANALYTICS (NEVER RETURNS INDIVIDUAL MEMBERS / PII!)
  router.post(
    '/analytics/demographics',
    express.json({ limit: '64kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('analytics:demographics'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const filterTree = (body.filterTree || null) as FilterGroup | null;
      const wardIdFilter = typeof body.wardId === 'string' && body.wardId.trim() ? body.wardId.trim() : undefined;

      const validation = validateFilterTree(filterTree, 'demographic');
      if (!validation.valid) {
        return res.status(400).json({
          code: 'INVALID_DEMOGRAPHIC_FILTER',
          message: validation.errors[0] || 'Invalid filter configuration.',
          errors: validation.errors
        });
      }

      try {
        const snapshots = await loadSnapshotsForDemographics(wardIdFilter);
        const report = computeSuppressedDemographicReport({
          records: snapshots,
          filterTree,
          filterSummary: wardIdFilter
            ? `Ward=${wardIdFilter} · ${validation.humanSummary}`
            : validation.humanSummary
        });

        const signature = crypto
          .createHash('sha256')
          .update(JSON.stringify({ wardIdFilter: wardIdFilter || '', filterTree }))
          .digest('hex')
          .slice(0, 24);

        const rawMatchedCount = report.matchedTotal ?? 0;
        const guard = differencingGuard.checkAndRecord({
          actorKey: staff.email,
          signature,
          matchedCount: rawMatchedCount,
          ageBounds: extractAgeBoundsFromTree(filterTree)
        });

        if (!guard.allowed) {
          await deps.writeAuditLog({
            staffEmail: staff.email,
            staffRole: staff.role,
            actionType: 'DEMOGRAPHIC_DIFFERENCING_BLOCKED',
            targetRef: wardIdFilter || 'ALL_WARDS',
            outcome: 'denied',
            reasonOrCase: guard.reason,
            metadata: { filterSummary: validation.humanSummary },
            clientIp: deps.getClientIp(req)
          });
          return res.status(429).json({
            code: 'PRIVACY_DIFFERENCING_GUARD',
            message: guard.reason
          });
        }

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'DEMOGRAPHIC_AGGREGATE_QUERY',
          targetRef: wardIdFilter || 'ALL_WARDS',
          outcome: 'allowed',
          metadata: {
            filterSummary: validation.humanSummary,
            matchedTotalSuppressed: report.matchedTotalSuppressed
          },
          clientIp: deps.getClientIp(req)
        });

        return res.status(200).json({
          report
        });
      } catch (err) {
        console.error('POST /v7/analytics/demographics failed:', err);
        return res.status(503).json({
          code: 'DEMOGRAPHICS_UNAVAILABLE',
          message: 'Unable to compute aggregate demographic statistics right now.'
        });
      }
    }
  );

  // 3. AGGREGATE DEMOGRAPHIC REPORT EXPORT (XLSX / CSV / PDF — ZERO PII, SUPPRESSED CELLS PRESERVED)
  router.post(
    '/analytics/demographics/export',
    express.json({ limit: '64kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('analytics:demographics'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const format = body.format === 'csv' ? 'csv' : body.format === 'pdf' ? 'pdf' : 'xlsx';
      const filterTree = (body.filterTree || null) as FilterGroup | null;
      const wardIdFilter = typeof body.wardId === 'string' && body.wardId.trim() ? body.wardId.trim() : undefined;
      const purpose = typeof body.purpose === 'string' ? body.purpose.trim().slice(0, 240) : 'Aggregate demographic review';

      const validation = validateFilterTree(filterTree, 'demographic');
      if (!validation.valid) {
        return res.status(400).json({
          code: 'INVALID_DEMOGRAPHIC_FILTER',
          message: validation.errors[0] || 'Invalid filter configuration.'
        });
      }

      try {
        const snapshots = await loadSnapshotsForDemographics(wardIdFilter);
        const filterSummary = wardIdFilter
          ? `Ward=${wardIdFilter} · ${validation.humanSummary}`
          : validation.humanSummary;
        const report = computeSuppressedDemographicReport({
          records: snapshots,
          filterTree,
          filterSummary
        });

        const exportId = generateEntityId('EXP');
        const requestId = crypto.randomUUID();
        const metadata: ExportMetadata = {
          exportId,
          reportTitle: wardIdFilter
            ? `BVA Aggregate Demographic Statistics — ${wardIdFilter}`
            : 'BVA Aggregate Demographic Statistics Report',
          generatedAtIst: formatIstTimestamp(new Date()),
          requestedBy: staff.email,
          requestedRole: staff.role,
          appliedFilters: filterSummary,
          recordCount: report.matchedTotal ?? 0,
          purpose,
          privacyNotice: report.privacyNotice
        };

        const flatRows: Array<Record<string, unknown>> = [
          ...report.byAgeBand.map((b) => ({
            dimension: 'Age Band',
            category: b.label,
            count: b.displayCount,
            percentage: b.displayPercentage,
            suppressionStatus: b.suppressed ? b.suppressionReason || 'suppressed' : 'clear'
          })),
          ...report.byGender.map((b) => ({
            dimension: 'Gender',
            category: b.label,
            count: b.displayCount,
            percentage: b.displayPercentage,
            suppressionStatus: b.suppressed ? b.suppressionReason || 'suppressed' : 'clear'
          })),
          ...report.byMotherTongue.map((b) => ({
            dimension: 'Mother Tongue',
            category: b.label,
            count: b.displayCount,
            percentage: b.displayPercentage,
            suppressionStatus: b.suppressed ? b.suppressionReason || 'suppressed' : 'clear'
          }))
        ];

        const columns = [
          { key: 'dimension', label: 'Demographic Dimension' },
          { key: 'category', label: 'Category' },
          { key: 'count', label: 'Aggregate Count' },
          { key: 'percentage', label: 'Share (%)' },
          { key: 'suppressionStatus', label: 'Privacy Status' }
        ];

        await db.insert(bvaExportAuditLogs).values({
          exportId,
          exportCategory: wardIdFilter ? 'ward_report' : 'aggregate_demographics',
          format,
          reportTitle: metadata.reportTitle,
          filterSummaryJson: JSON.stringify({ filterSummary, wardIdFilter: wardIdFilter || null }),
          selectedColumnsJson: JSON.stringify(columns.map((c) => c.key)),
          recordCount: report.matchedTotal ?? 0,
          purpose,
          staffEmail: staff.email,
          staffRole: staff.role,
          requestId
        });

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'EXPORT_AGGREGATE_DEMOGRAPHICS',
          targetRef: exportId,
          outcome: 'allowed',
          reasonOrCase: purpose,
          metadata: { format, filterSummary, wardIdFilter: wardIdFilter || null },
          clientIp: deps.getClientIp(req)
        });

        const dateTag = getIstDateKey(new Date());
        if (format === 'csv') {
          const buf = generateCsvExportBuffer({ metadata, columns, rows: flatRows });
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Content-Disposition', `attachment; filename="bva-demographics-${dateTag}-${exportId}.csv"`);
          res.setHeader('X-BVA-Export-Id', exportId);
          return res.status(200).send(buf);
        }
        if (format === 'pdf') {
          const buf = generateSummaryPdfBuffer({
            metadata,
            sections: [
              {
                heading: `Matched Sample Total: ${report.matchedTotalDisplay}`,
                rows: [
                  ['Suppression Threshold', `<${report.suppressionThreshold} members (with complementary guard)`],
                  ['Missing DOB Records', report.matchedTotalSuppressed ? 'Suppressed' : String(report.unknownDobCount)],
                  ['Gender Not Provided', report.matchedTotalSuppressed ? 'Suppressed' : String(report.unknownGenderCount)],
                  ['Mother Tongue Not Provided', report.matchedTotalSuppressed ? 'Suppressed' : String(report.unknownMotherTongueCount)]
                ]
              },
              {
                heading: 'Age Band Distribution',
                rows: report.byAgeBand.map((b) => [b.label, b.displayCount, b.displayPercentage])
              },
              {
                heading: 'Gender Distribution',
                rows: report.byGender.map((b) => [b.label, b.displayCount, b.displayPercentage])
              },
              {
                heading: 'Mother Tongue Distribution',
                rows: report.byMotherTongue.map((b) => [b.label, b.displayCount, b.displayPercentage])
              }
            ]
          });
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="bva-demographics-${dateTag}-${exportId}.pdf"`);
          res.setHeader('X-BVA-Export-Id', exportId);
          return res.status(200).send(buf);
        }

        const buf = generateXlsxExportBuffer({
          metadata,
          columns,
          rows: flatRows
        });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="bva-demographics-${dateTag}-${exportId}.xlsx"`);
        res.setHeader('X-BVA-Export-Id', exportId);
        return res.status(200).send(buf);
      } catch (err) {
        console.error('POST /v7/analytics/demographics/export failed:', err);
        return res.status(503).json({
          code: 'DEMOGRAPHIC_EXPORT_FAILED',
          message: 'Unable to export demographic summary report right now.'
        });
      }
    }
  );

  // 4. QR VERIFICATION & INSPECTION HISTORY
  router.get(
    '/qr/verifications',
    deps.requireVerifiedStaff,
    deps.requirePermission('qr:inspect'),
    async (req: OpsRequest, res) => {
      try {
        const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 60));
        const codeFilter = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
        const sourceFilter = typeof req.query.source === 'string' ? req.query.source.trim() : '';
        const resultFilter = typeof req.query.result === 'string' ? req.query.result.trim() : '';

        const conds = [];
        if (codeFilter) conds.push(ilike(bvaQrVerifications.membershipCode, `%${codeFilter}%`));
        if (sourceFilter) conds.push(eq(bvaQrVerifications.verificationSource, sourceFilter));
        if (resultFilter) conds.push(eq(bvaQrVerifications.verificationResult, resultFilter));

        const whereClause = conds.length > 0 ? and(...conds) : undefined;
        const [rows, totals] = await Promise.all([
          db
            .select()
            .from(bvaQrVerifications)
            .where(whereClause)
            .orderBy(desc(bvaQrVerifications.verifiedAt))
            .limit(limit),
          db
            .select({
              total: sql<number>`COUNT(*)::int`,
              validCount: sql<number>`COUNT(*) FILTER (WHERE ${bvaQrVerifications.verificationResult} = 'valid')::int`,
              invalidOrRevoked: sql<number>`COUNT(*) FILTER (WHERE ${bvaQrVerifications.verificationResult} != 'valid')::int`,
              publicScans: sql<number>`COUNT(*) FILTER (WHERE ${bvaQrVerifications.verificationSource} = 'public_qr')::int`,
              eventScans: sql<number>`COUNT(*) FILTER (WHERE ${bvaQrVerifications.verificationSource} = 'event_checkin')::int`
            })
            .from(bvaQrVerifications)
        ]);

        return res.status(200).json({
          summary: totals[0] || {
            total: 0,
            validCount: 0,
            invalidOrRevoked: 0,
            publicScans: 0,
            eventScans: 0
          },
          verifications: rows.map((r) => ({
            id: r.id,
            membershipCode: r.membershipCode,
            verificationResult: r.verificationResult,
            verificationSource: r.verificationSource,
            staffEmail: r.staffEmail,
            eventId: r.eventId,
            requestId: r.requestId,
            verifiedAt: r.verifiedAt.toISOString(),
            verifiedAtIst: formatIstTimestamp(r.verifiedAt)
          }))
        });
      } catch (err) {
        console.error('GET /v7/qr/verifications failed:', err);
        return res.status(503).json({
          code: 'QR_HISTORY_UNAVAILABLE',
          message: 'Unable to load QR verification history.'
        });
      }
    }
  );

  // 5. EXPORT AUDIT LOGS (Authorized audit or export operators)
  router.get(
    '/exports/audit',
    deps.requireVerifiedStaff,
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const canReadAll = hasPermission(staff.role, 'audit:read');
      const canExport = hasPermission(staff.role, 'members:export') || hasPermission(staff.role, 'analytics:demographics');
      if (!canReadAll && !canExport) {
        return res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Your role does not have permission to view export audit logs.'
        });
      }

      try {
        const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 60));
        const rows = canReadAll
          ? await db
              .select()
              .from(bvaExportAuditLogs)
              .orderBy(desc(bvaExportAuditLogs.createdAt))
              .limit(limit)
          : await db
              .select()
              .from(bvaExportAuditLogs)
              .where(eq(bvaExportAuditLogs.staffEmail, staff.email))
              .orderBy(desc(bvaExportAuditLogs.createdAt))
              .limit(limit);

        return res.status(200).json({
          exports: rows.map((e) => ({
            exportId: e.exportId,
            exportCategory: e.exportCategory,
            format: e.format,
            reportTitle: e.reportTitle,
            filterSummaryJson: e.filterSummaryJson,
            selectedColumnsJson: e.selectedColumnsJson,
            recordCount: e.recordCount,
            purpose: e.purpose,
            staffEmail: e.staffEmail,
            staffRole: e.staffRole,
            createdAt: e.createdAt.toISOString(),
            createdAtIst: formatIstTimestamp(e.createdAt)
          }))
        });
      } catch (err) {
        console.error('GET /v7/exports/audit failed:', err);
        return res.status(503).json({
          code: 'EXPORT_AUDIT_UNAVAILABLE',
          message: 'Unable to load export audit history.'
        });
      }
    }
  );

  return router;
}
