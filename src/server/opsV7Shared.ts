import express from 'express';
import { OpsPermission, StaffRole } from './opsRbac.ts';

export interface StaffAuthContext {
  staffId: number;
  email: string;
  fullName: string;
  role: StaffRole;
  sessionId: string;
  mfaVerified: boolean;
  mfaEnabled: boolean;
}

export interface OpsRequest extends express.Request {
  staff?: StaffAuthContext;
}

export interface OpsAuditPayload {
  staffEmail: string;
  staffRole: string;
  actionType: string;
  targetRef: string;
  outcome: 'allowed' | 'denied';
  reasonOrCase?: string;
  metadata?: Record<string, unknown>;
  clientIp?: string;
}

export interface OpsV7Dependencies {
  requireVerifiedStaff: express.RequestHandler;
  requirePermission: (permission: OpsPermission) => express.RequestHandler;
  writeAuditLog: (params: OpsAuditPayload) => Promise<void>;
  getClientIp: (req: express.Request) => string;
  resolvePublicOrigin: (req?: express.Request) => string;
}

export function formatIstTimestamp(date: Date | string | null | undefined): string {
  if (!date) return '';
  const dt = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  }).format(dt);
}

export function getIstRangeBoundaries(now: Date = new Date()) {
  const istToday = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata'
  }).format(now);

  const todayStartUtc = new Date(`${istToday}T00:00:00.000+05:30`);
  const yesterdayStartUtc = new Date(todayStartUtc.getTime() - 24 * 60 * 60 * 1000);
  const last7DaysStartUtc = new Date(todayStartUtc.getTime() - 6 * 24 * 60 * 60 * 1000);
  const last30DaysStartUtc = new Date(todayStartUtc.getTime() - 29 * 24 * 60 * 60 * 1000);

  const [yearStr, monthStr] = istToday.split('-');
  const currentMonthStartUtc = new Date(`${yearStr}-${monthStr}-01T00:00:00.000+05:30`);

  // Start of ISO week (Monday) in IST
  const istDow = new Date(todayStartUtc.getTime() + 5.5 * 60 * 60 * 1000).getUTCDay(); // 0 Sun..6 Sat
  const daysSinceMonday = istDow === 0 ? 6 : istDow - 1;
  const thisWeekStartUtc = new Date(todayStartUtc.getTime() - daysSinceMonday * 24 * 60 * 60 * 1000);

  return {
    istToday,
    todayStartUtc,
    yesterdayStartUtc,
    thisWeekStartUtc,
    last7DaysStartUtc,
    last30DaysStartUtc,
    currentMonthStartUtc
  };
}
