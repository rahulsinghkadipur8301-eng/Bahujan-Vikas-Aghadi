import crypto from 'node:crypto';
import express from 'express';
import { and, count, desc, eq, ne, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  bvaAttendanceCorrections,
  bvaEventAttendance,
  bvaEventScanEvents,
  bvaEventStaffAssignments,
  bvaEvents,
  bvaExportAuditLogs,
  bvaMemberships,
  bvaQrVerifications,
  bvaStaffAccounts,
  bvaWards
} from '../db/schema.ts';
import {
  getIstDateKey,
  isValidMembershipCode,
  normalizeMembershipCode
} from '../utils/membershipRules.ts';
import { buildPhotoRouteUrl } from './membershipSecurity.ts';
import { decryptMemberMobile, generateEntityId, maskMobileLast4 } from './opsCrypto.ts';
import { hasPermission } from './opsRbac.ts';
import {
  ExportMetadata,
  generateCsvExportBuffer,
  generateSummaryPdfBuffer,
  generateXlsxExportBuffer
} from './exportGenerator.ts';
import { OpsRequest, OpsV7Dependencies, formatIstTimestamp } from './opsV7Shared.ts';

const VALID_EVENT_STATUSES = new Set(['draft', 'scheduled', 'open', 'closed', 'cancelled']);

/**
 * Extracts a BVA membership code from either a raw BVA-XXXXX string
 * or a full public verification QR URL (e.g. https://.../?card=BVA-1P22N#bva-membership).
 */
export function extractMembershipCodeFromQrInput(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const direct = normalizeMembershipCode(trimmed);
  if (isValidMembershipCode(direct)) return direct;

  try {
    const url = new URL(trimmed);
    const param = url.searchParams.get('card') || url.searchParams.get('code') || '';
    const norm = normalizeMembershipCode(param);
    if (isValidMembershipCode(norm)) return norm;
  } catch {
    // Not a full URL — fallback to regex extraction
  }

  const match = /\b(BVA-[A-Z0-9]{5,12})\b/i.exec(trimmed);
  if (match) {
    const norm = normalizeMembershipCode(match[1]);
    if (isValidMembershipCode(norm)) return norm;
  }
  return null;
}

export function createOpsEventsV7Router(deps: OpsV7Dependencies): express.Router {
  const router = express.Router();

  // 1. LIST ALL EVENTS WITH LIVE CHECK-IN & SCAN COUNTERS
  router.get(
    '/events',
    deps.requireVerifiedStaff,
    deps.requirePermission('events:read'),
    async (_req: OpsRequest, res) => {
      try {
        const [events, attStats, scanStats, staffAssigns] = await Promise.all([
          db.select().from(bvaEvents).orderBy(desc(bvaEvents.startAt)),
          db
            .select({
              eventId: bvaEventAttendance.eventId,
              uniqueCheckedIn: sql<number>`COUNT(*) FILTER (WHERE ${bvaEventAttendance.attendanceStatus} != 'voided')::int`,
              latestCheckedInAt: sql<string | null>`MAX(${bvaEventAttendance.checkedInAt})::text`
            })
            .from(bvaEventAttendance)
            .groupBy(bvaEventAttendance.eventId),
          db
            .select({
              eventId: bvaEventScanEvents.eventId,
              duplicateAttempts: sql<number>`COUNT(*) FILTER (WHERE ${bvaEventScanEvents.scanOutcome} = 'duplicate')::int`,
              failedAttempts: sql<number>`COUNT(*) FILTER (WHERE ${bvaEventScanEvents.scanOutcome} NOT IN ('checked_in', 'duplicate'))::int`,
              totalScans: sql<number>`COUNT(*)::int`
            })
            .from(bvaEventScanEvents)
            .groupBy(bvaEventScanEvents.eventId),
          db.select().from(bvaEventStaffAssignments)
        ]);

        const attMap = new Map(attStats.map((a) => [a.eventId, a]));
        const scanMap = new Map(scanStats.map((s) => [s.eventId, s]));
        const staffByEvent = new Map<string, string[]>();
        for (const a of staffAssigns) {
          const list = staffByEvent.get(a.eventId) || [];
          list.push(a.staffEmail);
          staffByEvent.set(a.eventId, list);
        }

        return res.status(200).json({
          events: events.map((ev) => {
            const att = attMap.get(ev.eventId);
            const sc = scanMap.get(ev.eventId);
            return {
              eventId: ev.eventId,
              title: ev.title,
              description: ev.description,
              venue: ev.venue,
              startAt: ev.startAt.toISOString(),
              endAt: ev.endAt.toISOString(),
              startAtIst: formatIstTimestamp(ev.startAt),
              endAtIst: formatIstTimestamp(ev.endAt),
              checkinOpenAt: ev.checkinOpenAt ? ev.checkinOpenAt.toISOString() : null,
              checkinCloseAt: ev.checkinCloseAt ? ev.checkinCloseAt.toISOString() : null,
              status: ev.status,
              organizerName: ev.organizerName,
              wardId: ev.wardId,
              wardNumber: ev.wardNumber,
              capacity: ev.capacity,
              allowMultiSession: ev.allowMultiSession,
              createdByStaffEmail: ev.createdByStaffEmail,
              assignedStaffEmails: staffByEvent.get(ev.eventId) || [],
              uniqueCheckedIn: Number(att?.uniqueCheckedIn ?? 0),
              duplicateAttempts: Number(sc?.duplicateAttempts ?? 0),
              failedAttempts: Number(sc?.failedAttempts ?? 0),
              totalScans: Number(sc?.totalScans ?? 0),
              latestCheckedInAt: att?.latestCheckedInAt
                ? new Date(att.latestCheckedInAt).toISOString()
                : null
            };
          })
        });
      } catch (err) {
        console.error('GET /v7/events failed:', err);
        return res.status(503).json({
          code: 'EVENTS_LIST_UNAVAILABLE',
          message: 'Unable to load events list right now.'
        });
      }
    }
  );

  // 2. CREATE EVENT
  router.post(
    '/events',
    express.json({ limit: '64kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('events:manage'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
      const description = typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
      const venue = typeof body.venue === 'string' ? body.venue.trim().slice(0, 180) : '';
      const organizerName = typeof body.organizerName === 'string' ? body.organizerName.trim().slice(0, 120) : staff.fullName;
      const status = typeof body.status === 'string' && VALID_EVENT_STATUSES.has(body.status) ? body.status : 'scheduled';
      const wardId = typeof body.wardId === 'string' && body.wardId.trim() ? body.wardId.trim() : null;
      const capacity = body.capacity !== undefined && body.capacity !== null && body.capacity !== ''
        ? Math.max(1, Math.min(500000, Math.floor(Number(body.capacity))))
        : null;
      const allowMultiSession = Boolean(body.allowMultiSession);

      const startAt = body.startAt ? new Date(String(body.startAt)) : null;
      const endAt = body.endAt ? new Date(String(body.endAt)) : null;
      const checkinOpenAt = body.checkinOpenAt ? new Date(String(body.checkinOpenAt)) : null;
      const checkinCloseAt = body.checkinCloseAt ? new Date(String(body.checkinCloseAt)) : null;

      if (!title || title.length < 3) {
        return res.status(400).json({ code: 'INVALID_TITLE', message: 'Event title must be at least 3 characters.' });
      }
      if (!venue || venue.length < 3) {
        return res.status(400).json({ code: 'INVALID_VENUE', message: 'Event venue is required.' });
      }
      if (!startAt || Number.isNaN(startAt.getTime()) || !endAt || Number.isNaN(endAt.getTime())) {
        return res.status(400).json({ code: 'INVALID_DATES', message: 'Valid event start and end date/time are required.' });
      }
      if (endAt <= startAt) {
        return res.status(400).json({ code: 'INVALID_DATE_RANGE', message: 'Event end time must be after start time.' });
      }

      try {
        let wardNumber: number | null = null;
        if (wardId) {
          const wRows = await db.select().from(bvaWards).where(eq(bvaWards.wardId, wardId)).limit(1);
          if (!wRows[0]) {
            return res.status(400).json({ code: 'INVALID_WARD', message: 'Selected ward does not exist.' });
          }
          wardNumber = wRows[0].wardNumber;
        }

        const eventId = generateEntityId('EVT');
        await db.insert(bvaEvents).values({
          eventId,
          title,
          description,
          venue,
          startAt,
          endAt,
          checkinOpenAt: checkinOpenAt && !Number.isNaN(checkinOpenAt.getTime()) ? checkinOpenAt : null,
          checkinCloseAt: checkinCloseAt && !Number.isNaN(checkinCloseAt.getTime()) ? checkinCloseAt : null,
          status,
          organizerName,
          wardId,
          wardNumber,
          capacity,
          allowMultiSession,
          createdByStaffEmail: staff.email
        });

        // Assign creator + any explicitly listed staff emails
        const assignEmails = new Set<string>([staff.email]);
        if (Array.isArray(body.assignedStaffEmails)) {
          for (const em of body.assignedStaffEmails) {
            if (typeof em === 'string' && em.includes('@')) assignEmails.add(em.trim().toLowerCase());
          }
        }
        for (const em of assignEmails) {
          await db
            .insert(bvaEventStaffAssignments)
            .values({
              eventId,
              staffEmail: em,
              roleInEvent: em === staff.email ? 'manager' : 'scanner',
              assignedByStaffEmail: staff.email
            })
            .onConflictDoNothing();
        }

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'EVENT_CREATED',
          targetRef: eventId,
          outcome: 'allowed',
          metadata: { title, venue, status, wardId, capacity },
          clientIp: deps.getClientIp(req)
        });

        return res.status(201).json({ eventId, status });
      } catch (err) {
        console.error('POST /v7/events failed:', err);
        return res.status(503).json({ code: 'EVENT_CREATE_FAILED', message: 'Unable to create event right now.' });
      }
    }
  );

  // 3. UPDATE EVENT / STATUS TRANSITION / STAFF ASSIGNMENTS
  router.patch(
    '/events/:eventId',
    express.json({ limit: '64kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('events:manage'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const eventId = (req.params.eventId || '').trim();
      const body = req.body && typeof req.body === 'object' ? req.body : {};

      try {
        const existingRows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
        const existing = existingRows[0];
        if (!existing) {
          return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
        }

        const updates: Partial<typeof bvaEvents.$inferInsert> = {
          updatedAt: new Date()
        };

        if (typeof body.title === 'string' && body.title.trim().length >= 3) {
          updates.title = body.title.trim().slice(0, 140);
        }
        if (typeof body.description === 'string') {
          updates.description = body.description.trim().slice(0, 600);
        }
        if (typeof body.venue === 'string' && body.venue.trim().length >= 3) {
          updates.venue = body.venue.trim().slice(0, 180);
        }
        if (typeof body.organizerName === 'string') {
          updates.organizerName = body.organizerName.trim().slice(0, 120);
        }
        if (typeof body.status === 'string') {
          if (!VALID_EVENT_STATUSES.has(body.status)) {
            return res.status(400).json({ code: 'INVALID_STATUS', message: 'Invalid event status.' });
          }
          updates.status = body.status;
        }
        if (body.startAt) {
          const dt = new Date(String(body.startAt));
          if (!Number.isNaN(dt.getTime())) updates.startAt = dt;
        }
        if (body.endAt) {
          const dt = new Date(String(body.endAt));
          if (!Number.isNaN(dt.getTime())) updates.endAt = dt;
        }
        if (body.checkinOpenAt !== undefined) {
          updates.checkinOpenAt = body.checkinOpenAt ? new Date(String(body.checkinOpenAt)) : null;
        }
        if (body.checkinCloseAt !== undefined) {
          updates.checkinCloseAt = body.checkinCloseAt ? new Date(String(body.checkinCloseAt)) : null;
        }
        if (body.capacity !== undefined) {
          updates.capacity =
            body.capacity === null || body.capacity === ''
              ? null
              : Math.max(1, Math.min(500000, Math.floor(Number(body.capacity))));
        }

        await db.update(bvaEvents).set(updates).where(eq(bvaEvents.eventId, eventId));

        if (Array.isArray(body.assignedStaffEmails)) {
          const cleanEmails: string[] = Array.from(
            new Set<string>(
              (body.assignedStaffEmails as unknown[])
                .filter((e): e is string => typeof e === 'string' && e.includes('@'))
                .map((e) => e.trim().toLowerCase())
            )
          );
          await db.delete(bvaEventStaffAssignments).where(eq(bvaEventStaffAssignments.eventId, eventId));
          for (const em of cleanEmails) {
            await db.insert(bvaEventStaffAssignments).values({
              eventId,
              staffEmail: em,
              roleInEvent: em === existing.createdByStaffEmail ? 'manager' : 'scanner',
              assignedByStaffEmail: staff.email
            });
          }
        }

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'EVENT_UPDATED',
          targetRef: eventId,
          outcome: 'allowed',
          metadata: { status: updates.status || existing.status },
          clientIp: deps.getClientIp(req)
        });

        return res.status(200).json({ updated: true, eventId });
      } catch (err) {
        console.error('PATCH /v7/events/:eventId failed:', err);
        return res.status(503).json({ code: 'EVENT_UPDATE_FAILED', message: 'Unable to update event.' });
      }
    }
  );

  // 4. EVENT DETAIL DASHBOARD (Live stats, timeline buckets, operator activity, attendees, corrections)
  router.get(
    '/events/:eventId',
    deps.requireVerifiedStaff,
    deps.requirePermission('events:read'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const canSeePii = hasPermission(staff.role, 'members:reveal_pii');
      const eventId = (req.params.eventId || '').trim();
      try {
        const evRows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
        const ev = evRows[0];
        if (!ev) {
          return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
        }

        const [attendanceRows, scanRows, assignedStaff, corrections, allStaff] = await Promise.all([
          db
            .select({
              id: bvaEventAttendance.id,
              membershipCode: bvaEventAttendance.membershipCode,
              sessionKey: bvaEventAttendance.sessionKey,
              checkinMethod: bvaEventAttendance.checkinMethod,
              attendanceStatus: bvaEventAttendance.attendanceStatus,
              staffEmail: bvaEventAttendance.staffEmail,
              note: bvaEventAttendance.note,
              checkedInAt: bvaEventAttendance.checkedInAt,
              fullName: bvaMemberships.fullName,
              mobileLast4: bvaMemberships.mobileLast4,
              mobileNumberEncrypted: bvaMemberships.mobileNumberEncrypted,
              wardId: bvaMemberships.residentialWardId,
              locality: bvaMemberships.locality,
              recordStatus: bvaMemberships.recordStatus
            })
            .from(bvaEventAttendance)
            .leftJoin(bvaMemberships, eq(bvaEventAttendance.membershipCode, bvaMemberships.membershipCode))
            .where(eq(bvaEventAttendance.eventId, eventId))
            .orderBy(desc(bvaEventAttendance.checkedInAt))
            .limit(500),
          db
            .select()
            .from(bvaEventScanEvents)
            .where(eq(bvaEventScanEvents.eventId, eventId))
            .orderBy(desc(bvaEventScanEvents.scannedAt))
            .limit(500),
          db
            .select()
            .from(bvaEventStaffAssignments)
            .where(eq(bvaEventStaffAssignments.eventId, eventId)),
          db
            .select()
            .from(bvaAttendanceCorrections)
            .where(eq(bvaAttendanceCorrections.eventId, eventId))
            .orderBy(desc(bvaAttendanceCorrections.correctedAt))
            .limit(100),
          db
            .select({ email: bvaStaffAccounts.email, fullName: bvaStaffAccounts.fullName, role: bvaStaffAccounts.role })
            .from(bvaStaffAccounts)
            .where(eq(bvaStaffAccounts.status, 'active'))
        ]);

        const activeAttendance = attendanceRows.filter((a) => a.attendanceStatus !== 'voided');
        const duplicateAttempts = scanRows.filter((s) => s.scanOutcome === 'duplicate').length;
        const failedScans = scanRows.filter((s) => s.scanOutcome !== 'checked_in' && s.scanOutcome !== 'duplicate').length;

        // Check-ins over time (15-min IST buckets)
        const timeBuckets = new Map<string, number>();
        const operatorCounts = new Map<string, { checkedIn: number; duplicates: number; failed: number }>();

        for (const sc of scanRows) {
          const op = operatorCounts.get(sc.staffEmail) || { checkedIn: 0, duplicates: 0, failed: 0 };
          if (sc.scanOutcome === 'checked_in') op.checkedIn++;
          else if (sc.scanOutcome === 'duplicate') op.duplicates++;
          else op.failed++;
          operatorCounts.set(sc.staffEmail, op);
        }

        for (const a of activeAttendance) {
          const ist = new Date(a.checkedInAt.getTime() + 5.5 * 60 * 60 * 1000);
          const mins = Math.floor(ist.getUTCMinutes() / 15) * 15;
          const label = `${String(ist.getUTCHours()).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
          timeBuckets.set(label, (timeBuckets.get(label) || 0) + 1);
        }

        const firstCheckIn = activeAttendance.length > 0 ? activeAttendance[activeAttendance.length - 1].checkedInAt : null;
        const latestCheckIn = activeAttendance.length > 0 ? activeAttendance[0].checkedInAt : null;

        return res.status(200).json({
          event: {
            eventId: ev.eventId,
            title: ev.title,
            description: ev.description,
            venue: ev.venue,
            startAt: ev.startAt.toISOString(),
            endAt: ev.endAt.toISOString(),
            startAtIst: formatIstTimestamp(ev.startAt),
            endAtIst: formatIstTimestamp(ev.endAt),
            checkinOpenAt: ev.checkinOpenAt ? ev.checkinOpenAt.toISOString() : null,
            checkinCloseAt: ev.checkinCloseAt ? ev.checkinCloseAt.toISOString() : null,
            status: ev.status,
            organizerName: ev.organizerName,
            wardId: ev.wardId,
            wardNumber: ev.wardNumber,
            capacity: ev.capacity,
            allowMultiSession: ev.allowMultiSession
          },
          stats: {
            uniqueCheckedIn: activeAttendance.length,
            duplicateAttempts,
            failedScans,
            totalScans: scanRows.length,
            firstCheckInIst: firstCheckIn ? formatIstTimestamp(firstCheckIn) : null,
            latestCheckInIst: latestCheckIn ? formatIstTimestamp(latestCheckIn) : null
          },
          checkInsOverTime: Array.from(timeBuckets.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([bucket, total]) => ({ bucket, count: total })),
          operatorActivity: Array.from(operatorCounts.entries()).map(([staffEmail, counts]) => ({
            staffEmail,
            ...counts
          })),
          assignedStaff: assignedStaff.map((s) => ({
            staffEmail: s.staffEmail,
            roleInEvent: s.roleInEvent
          })),
          availableStaff: allStaff,
          attendance: attendanceRows.map((a) => ({
            id: a.id,
            membershipCode: a.membershipCode,
            fullName: a.fullName || 'Unknown Member',
            mobileNumber: canSeePii ? decryptMemberMobile(a.mobileNumberEncrypted) : null,
            mobileMasked: a.mobileLast4 ? maskMobileLast4(a.mobileLast4) : '—',
            wardId: a.wardId,
            locality: a.locality || '',
            recordStatus: a.recordStatus || 'unknown',
            sessionKey: a.sessionKey,
            checkinMethod: a.checkinMethod,
            attendanceStatus: a.attendanceStatus,
            staffEmail: a.staffEmail,
            note: a.note,
            checkedInAt: a.checkedInAt.toISOString(),
            checkedInAtIst: formatIstTimestamp(a.checkedInAt)
          })),
          recentScans: scanRows.slice(0, 60).map((s) => ({
            id: s.id,
            membershipCodeRef: s.membershipCodeRef,
            scanOutcome: s.scanOutcome,
            staffEmail: s.staffEmail,
            scannedAt: s.scannedAt.toISOString(),
            scannedAtIst: formatIstTimestamp(s.scannedAt)
          })),
          corrections: corrections.map((c) => ({
            id: c.id,
            attendanceId: c.attendanceId,
            membershipCode: c.membershipCode,
            previousStatus: c.previousStatus,
            newStatus: c.newStatus,
            reason: c.reason,
            staffEmail: c.staffEmail,
            correctedAtIst: formatIstTimestamp(c.correctedAt)
          }))
        });
      } catch (err) {
        console.error('GET /v7/events/:eventId failed:', err);
        return res.status(503).json({
          code: 'EVENT_DETAIL_UNAVAILABLE',
          message: 'Unable to load event details right now.'
        });
      }
    }
  );

  // 5. AUTHENTICATED EVENT QR CHECK-IN (Atomic duplicate prevention + concurrency-safe!)
  router.post(
    '/events/:eventId/check-in',
    express.json({ limit: '32kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('events:checkin'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const eventId = (req.params.eventId || '').trim();
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const rawInput = typeof body.qrOrCode === 'string' ? body.qrOrCode.trim() : '';
      const checkinMethod = body.checkinMethod === 'manual_code' ? 'manual_code' : 'qr_scan';
      const requestedSessionKey =
        typeof body.sessionKey === 'string' && body.sessionKey.trim()
          ? body.sessionKey.trim().slice(0, 40)
          : 'main';
      const requestId = crypto.randomUUID();

      try {
        const evRows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
        const ev = evRows[0];
        if (!ev) {
          return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
        }

        // Verify staff assignment (system_owner and ops_manager always have override access)
        const isGlobalEventManager = hasPermission(staff.role, 'events:manage');
        if (!isGlobalEventManager) {
          const assignment = await db
            .select()
            .from(bvaEventStaffAssignments)
            .where(
              and(
                eq(bvaEventStaffAssignments.eventId, eventId),
                eq(bvaEventStaffAssignments.staffEmail, staff.email)
              )
            )
            .limit(1);
          if (!assignment[0]) {
            return res.status(403).json({
              code: 'STAFF_NOT_ASSIGNED',
              message: 'You are not assigned to check in members for this event.'
            });
          }
        }

        const membershipCode = extractMembershipCodeFromQrInput(rawInput);
        if (!membershipCode) {
          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: rawInput.slice(0, 60) || 'EMPTY',
            scanOutcome: 'invalid',
            staffEmail: staff.email
          });
          return res.status(200).json({
            outcome: 'invalid',
            message: 'Invalid QR code or Membership ID format. Expected BVA-XXXXX.'
          });
        }

        // Event must be open
        if (ev.status !== 'open') {
          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: membershipCode,
            scanOutcome: 'event_closed',
            staffEmail: staff.email
          });
          return res.status(200).json({
            outcome: 'event_closed',
            membershipCode,
            message: `Event check-in is not open (current status: ${ev.status}).`
          });
        }

        // Check-in time window check (if configured)
        const now = new Date();
        if ((ev.checkinOpenAt && now < ev.checkinOpenAt) || (ev.checkinCloseAt && now > ev.checkinCloseAt)) {
          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: membershipCode,
            scanOutcome: 'outside_window',
            staffEmail: staff.email
          });
          return res.status(200).json({
            outcome: 'outside_window',
            membershipCode,
            message: 'Scan rejected: current time is outside the configured check-in window.'
          });
        }

        // Look up member strictly on server
        const memberRows = await db
          .select({
            membershipCode: bvaMemberships.membershipCode,
            fullName: bvaMemberships.fullName,
            locality: bvaMemberships.locality,
            stationTown: bvaMemberships.stationTown,
            residentialWardId: bvaMemberships.residentialWardId,
            recordStatus: bvaMemberships.recordStatus,
            photoObjectKey: bvaMemberships.photoObjectKey
          })
          .from(bvaMemberships)
          .where(eq(bvaMemberships.membershipCode, membershipCode))
          .limit(1);

        const member = memberRows[0];
        if (!member) {
          await Promise.all([
            db.insert(bvaQrVerifications).values({
              membershipCode,
              verificationResult: 'invalid',
              verificationSource: 'event_checkin',
              staffEmail: staff.email,
              eventId,
              requestId
            }),
            db.insert(bvaEventScanEvents).values({
              eventId,
              membershipCodeRef: membershipCode,
              scanOutcome: 'invalid',
              staffEmail: staff.email
            })
          ]);
          return res.status(200).json({
            outcome: 'invalid',
            membershipCode,
            message: 'Membership ID not found in verified BVA registry.'
          });
        }

        if (member.recordStatus === 'revoked' || member.recordStatus === 'inactive') {
          const outcome = member.recordStatus === 'revoked' ? 'revoked' : 'inactive';
          await Promise.all([
            db.insert(bvaQrVerifications).values({
              membershipCode,
              verificationResult: outcome,
              verificationSource: 'event_checkin',
              staffEmail: staff.email,
              eventId,
              requestId
            }),
            db.insert(bvaEventScanEvents).values({
              eventId,
              membershipCodeRef: membershipCode,
              scanOutcome: outcome,
              staffEmail: staff.email
            })
          ]);
          return res.status(200).json({
            outcome,
            membershipCode,
            member: {
              membershipCode: member.membershipCode,
              fullName: member.fullName,
              locality: member.locality,
              wardId: member.residentialWardId,
              recordStatus: member.recordStatus,
              photoUrl: member.photoObjectKey ? buildPhotoRouteUrl(member.photoObjectKey) : null
            },
            message:
              outcome === 'revoked'
                ? 'Membership is REVOKED and cannot be checked in.'
                : 'Membership is INACTIVE and cannot be checked in.'
          });
        }

        // Optional ward-restricted event validation
        if (ev.wardId && member.residentialWardId !== ev.wardId) {
          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: membershipCode,
            scanOutcome: 'ward_mismatch',
            staffEmail: staff.email
          });
          return res.status(200).json({
            outcome: 'ward_mismatch',
            membershipCode,
            member: {
              membershipCode: member.membershipCode,
              fullName: member.fullName,
              locality: member.locality,
              wardId: member.residentialWardId,
              recordStatus: member.recordStatus,
              photoUrl: member.photoObjectKey ? buildPhotoRouteUrl(member.photoObjectKey) : null
            },
            message: `This event is restricted to ${ev.wardId}, while this member belongs to ${member.residentialWardId || 'unassigned ward'}.`
          });
        }

        const sessionKey = ev.allowMultiSession ? requestedSessionKey : 'main';

        // Optional capacity check before insert (if not already checked in)
        if (ev.capacity && ev.capacity > 0) {
          const [capRow] = await db
            .select({ total: count() })
            .from(bvaEventAttendance)
            .where(
              and(
                eq(bvaEventAttendance.eventId, eventId),
                ne(bvaEventAttendance.attendanceStatus, 'voided')
              )
            );
          const existingAlready = await db
            .select({ id: bvaEventAttendance.id })
            .from(bvaEventAttendance)
            .where(
              and(
                eq(bvaEventAttendance.eventId, eventId),
                eq(bvaEventAttendance.membershipCode, membershipCode),
                eq(bvaEventAttendance.sessionKey, sessionKey)
              )
            )
            .limit(1);

          if (!existingAlready[0] && Number(capRow?.total ?? 0) >= ev.capacity) {
            await db.insert(bvaEventScanEvents).values({
              eventId,
              membershipCodeRef: membershipCode,
              scanOutcome: 'capacity_full',
              staffEmail: staff.email
            });
            return res.status(200).json({
              outcome: 'capacity_full',
              membershipCode,
              message: `Event capacity (${ev.capacity}) has been reached.`
            });
          }
        }

        // Record valid QR verification
        await db.insert(bvaQrVerifications).values({
          membershipCode,
          verificationResult: 'valid',
          verificationSource: 'event_checkin',
          staffEmail: staff.email,
          eventId,
          requestId
        });

        // ATOMIC INSERT with unique constraint (event_id, membership_code, session_key) prevents concurrent double check-in!
        const inserted = await db
          .insert(bvaEventAttendance)
          .values({
            eventId,
            membershipCode,
            sessionKey,
            checkinMethod,
            attendanceStatus: 'checked_in',
            staffEmail: staff.email,
            note: ''
          })
          .onConflictDoNothing({
            target: [
              bvaEventAttendance.eventId,
              bvaEventAttendance.membershipCode,
              bvaEventAttendance.sessionKey
            ]
          })
          .returning();

        if (inserted.length === 0) {
          // Duplicate scan — fetch original check-in timestamp
          const origRows = await db
            .select()
            .from(bvaEventAttendance)
            .where(
              and(
                eq(bvaEventAttendance.eventId, eventId),
                eq(bvaEventAttendance.membershipCode, membershipCode),
                eq(bvaEventAttendance.sessionKey, sessionKey)
              )
            )
            .limit(1);
          const orig = origRows[0];

          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: membershipCode,
            scanOutcome: 'duplicate',
            staffEmail: staff.email
          });

          return res.status(200).json({
            outcome: 'duplicate',
            membershipCode,
            originalCheckedInAt: orig ? orig.checkedInAt.toISOString() : null,
            originalCheckedInAtIst: orig ? formatIstTimestamp(orig.checkedInAt) : null,
            member: {
              membershipCode: member.membershipCode,
              fullName: member.fullName,
              locality: member.locality,
              wardId: member.residentialWardId,
              recordStatus: member.recordStatus,
              photoUrl: member.photoObjectKey ? buildPhotoRouteUrl(member.photoObjectKey) : null
            },
            message: orig
              ? `Already checked in at ${formatIstTimestamp(orig.checkedInAt)}.`
              : 'Already checked in for this event.'
          });
        }

        await db.insert(bvaEventScanEvents).values({
          eventId,
          membershipCodeRef: membershipCode,
          scanOutcome: 'checked_in',
          staffEmail: staff.email
        });

        return res.status(200).json({
          outcome: 'checked_in',
          membershipCode,
          attendanceId: inserted[0].id,
          checkedInAt: inserted[0].checkedInAt.toISOString(),
          checkedInAtIst: formatIstTimestamp(inserted[0].checkedInAt),
          member: {
            membershipCode: member.membershipCode,
            fullName: member.fullName,
            locality: member.locality,
            wardId: member.residentialWardId,
            recordStatus: member.recordStatus,
            photoUrl: member.photoObjectKey ? buildPhotoRouteUrl(member.photoObjectKey) : null
          },
          message: `Checked in successfully (${member.fullName}).`
        });
      } catch (err) {
        console.error('POST /v7/events/:eventId/check-in failed:', err);
        return res.status(503).json({
          code: 'CHECKIN_UNAVAILABLE',
          message: 'Unable to process event check-in right now.'
        });
      }
    }
  );

  // 6. AUTHORIZED MANUAL ATTENDANCE CORRECTION (Audited)
  router.post(
    '/events/:eventId/attendance/:attendanceId/correct',
    express.json({ limit: '32kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('events:manage'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const eventId = (req.params.eventId || '').trim();
      const attendanceId = Number(req.params.attendanceId);
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const newStatus =
        body.newStatus === 'voided' || body.newStatus === 'corrected' || body.newStatus === 'checked_in'
          ? body.newStatus
          : null;
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';

      if (!Number.isInteger(attendanceId) || attendanceId <= 0) {
        return res.status(400).json({ code: 'INVALID_ATTENDANCE_ID', message: 'Invalid attendance record ID.' });
      }
      if (!newStatus) {
        return res.status(400).json({ code: 'INVALID_STATUS', message: 'Status must be checked_in, corrected, or voided.' });
      }
      if (reason.length < 4) {
        return res.status(400).json({ code: 'REASON_REQUIRED', message: 'A clear reason (min 4 characters) is required for attendance corrections.' });
      }

      try {
        const rows = await db
          .select()
          .from(bvaEventAttendance)
          .where(and(eq(bvaEventAttendance.id, attendanceId), eq(bvaEventAttendance.eventId, eventId)))
          .limit(1);
        const current = rows[0];
        if (!current) {
          return res.status(404).json({ code: 'ATTENDANCE_NOT_FOUND', message: 'Attendance record not found.' });
        }

        await db
          .update(bvaEventAttendance)
          .set({
            attendanceStatus: newStatus,
            note: reason,
            updatedAt: new Date()
          })
          .where(eq(bvaEventAttendance.id, attendanceId));

        await db.insert(bvaAttendanceCorrections).values({
          attendanceId,
          eventId,
          membershipCode: current.membershipCode,
          previousStatus: current.attendanceStatus,
          newStatus,
          reason,
          staffEmail: staff.email
        });

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'EVENT_ATTENDANCE_CORRECTED',
          targetRef: `${eventId}:${current.membershipCode}`,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: { attendanceId, previousStatus: current.attendanceStatus, newStatus },
          clientIp: deps.getClientIp(req)
        });

        return res.status(200).json({ corrected: true, attendanceId, newStatus });
      } catch (err) {
        console.error('POST /v7/events/:eventId/attendance/:attendanceId/correct failed:', err);
        return res.status(503).json({ code: 'CORRECTION_FAILED', message: 'Unable to apply attendance correction.' });
      }
    }
  );

  // 7. EVENT ATTENDANCE EXPORT (XLSX / CSV / PDF — Minimal Necessary Identity Fields Only, Zero Private Demographics!)
  router.post(
    '/events/:eventId/export',
    express.json({ limit: '32kb' }),
    deps.requireVerifiedStaff,
    deps.requirePermission('events:manage'),
    async (req: OpsRequest, res) => {
      const staff = req.staff!;
      const eventId = (req.params.eventId || '').trim();
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const format = body.format === 'csv' ? 'csv' : body.format === 'pdf' ? 'pdf' : 'xlsx';
      const purpose = typeof body.purpose === 'string' ? body.purpose.trim().slice(0, 240) : 'Event attendance reconciliation';

      try {
        const evRows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
        const ev = evRows[0];
        if (!ev) {
          return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
        }

        const canSeePii = hasPermission(staff.role, 'members:reveal_pii');
        const attendanceRows = await db
          .select({
            membershipCode: bvaEventAttendance.membershipCode,
            fullName: bvaMemberships.fullName,
            mobileLast4: bvaMemberships.mobileLast4,
            mobileNumberEncrypted: bvaMemberships.mobileNumberEncrypted,
            wardId: bvaMemberships.residentialWardId,
            locality: bvaMemberships.locality,
            sessionKey: bvaEventAttendance.sessionKey,
            checkinMethod: bvaEventAttendance.checkinMethod,
            attendanceStatus: bvaEventAttendance.attendanceStatus,
            staffEmail: bvaEventAttendance.staffEmail,
            checkedInAt: bvaEventAttendance.checkedInAt
          })
          .from(bvaEventAttendance)
          .leftJoin(bvaMemberships, eq(bvaEventAttendance.membershipCode, bvaMemberships.membershipCode))
          .where(eq(bvaEventAttendance.eventId, eventId))
          .orderBy(desc(bvaEventAttendance.checkedInAt));

        const exportId = generateEntityId('EXP');
        const requestId = crypto.randomUUID();
        const metadata: ExportMetadata = {
          exportId,
          reportTitle: `Event Attendance Report — ${ev.title} (${ev.eventId})`,
          generatedAtIst: formatIstTimestamp(new Date()),
          requestedBy: staff.email,
          requestedRole: staff.role,
          appliedFilters: `Event=${ev.eventId} · Venue=${ev.venue}`,
          recordCount: attendanceRows.length,
          purpose,
          privacyNotice:
            'Authorized operational attendance export. Excludes DOB, residential address, gender, and mother tongue.'
        };

        const columns = [
          { key: 'membershipCode', label: 'Membership ID' },
          { key: 'fullName', label: 'Full Name' },
          { key: 'mobileNumber', label: 'Mobile Number' },
          { key: 'wardId', label: 'Ward' },
          { key: 'locality', label: 'Locality' },
          { key: 'sessionKey', label: 'Session' },
          { key: 'checkinMethod', label: 'Check-In Method' },
          { key: 'attendanceStatus', label: 'Status' },
          { key: 'checkedInAtIst', label: 'Checked In (IST)' },
          { key: 'staffEmail', label: 'Check-In Staff' }
        ];

        const exportRows = attendanceRows.map((a) => {
          const decryptedMobile = canSeePii ? decryptMemberMobile(a.mobileNumberEncrypted) : null;
          return {
            membershipCode: a.membershipCode,
            fullName: a.fullName || '',
            mobileNumber: decryptedMobile || (a.mobileLast4 ? maskMobileLast4(a.mobileLast4) : ''),
            wardId: a.wardId || '',
            locality: a.locality || '',
            sessionKey: a.sessionKey,
            checkinMethod: a.checkinMethod,
            attendanceStatus: a.attendanceStatus,
            checkedInAtIst: formatIstTimestamp(a.checkedInAt),
            staffEmail: a.staffEmail
          };
        });

        await db.insert(bvaExportAuditLogs).values({
          exportId,
          exportCategory: 'event_attendance',
          format,
          reportTitle: metadata.reportTitle,
          filterSummaryJson: JSON.stringify({ eventId: ev.eventId, title: ev.title }),
          selectedColumnsJson: JSON.stringify(columns.map((c) => c.key)),
          recordCount: exportRows.length,
          purpose,
          staffEmail: staff.email,
          staffRole: staff.role,
          requestId
        });

        await deps.writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'EXPORT_EVENT_ATTENDANCE',
          targetRef: exportId,
          outcome: 'allowed',
          reasonOrCase: purpose,
          metadata: { eventId: ev.eventId, format, recordCount: exportRows.length },
          clientIp: deps.getClientIp(req)
        });

        const dateTag = getIstDateKey(new Date());
        if (format === 'csv') {
          const buf = generateCsvExportBuffer({ metadata, columns, rows: exportRows });
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Content-Disposition', `attachment; filename="bva-event-${ev.eventId}-${dateTag}.csv"`);
          res.setHeader('X-BVA-Export-Id', exportId);
          return res.status(200).send(buf);
        }
        if (format === 'pdf') {
          const activeCount = attendanceRows.filter((a) => a.attendanceStatus !== 'voided').length;
          const buf = generateSummaryPdfBuffer({
            metadata,
            sections: [
              {
                heading: 'Event Summary',
                rows: [
                  ['Event Title', ev.title],
                  ['Venue', ev.venue],
                  ['Schedule (IST)', `${formatIstTimestamp(ev.startAt)} to ${formatIstTimestamp(ev.endAt)}`],
                  ['Unique Active Check-Ins', String(activeCount)],
                  ['Total Attendance Rows', String(attendanceRows.length)]
                ]
              },
              {
                heading: 'Recent Check-Ins (First 100)',
                rows: exportRows.slice(0, 100).map((r) => [
                  `${r.membershipCode} - ${r.fullName}`,
                  r.wardId || 'Unassigned',
                  r.checkedInAtIst
                ])
              }
            ]
          });
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="bva-event-${ev.eventId}-${dateTag}.pdf"`);
          res.setHeader('X-BVA-Export-Id', exportId);
          return res.status(200).send(buf);
        }

        const buf = generateXlsxExportBuffer({
          metadata,
          columns,
          rows: exportRows
        });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="bva-event-${ev.eventId}-${dateTag}.xlsx"`);
        res.setHeader('X-BVA-Export-Id', exportId);
        return res.status(200).send(buf);
      } catch (err) {
        console.error('POST /v7/events/:eventId/export failed:', err);
        return res.status(503).json({ code: 'EVENT_EXPORT_FAILED', message: 'Unable to export event attendance.' });
      }
    }
  );

  return router;
}
