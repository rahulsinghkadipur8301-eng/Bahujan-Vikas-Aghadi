import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  QrCode,
  RefreshCw,
  Users,
  X,
  XCircle
} from 'lucide-react';
import { BvaQrScannerPanel } from '../membership/BvaQrScannerPanel';
import { OpsLang, StaffProfile, opsDownloadFile, opsFetch } from './opsApi';

interface EventListItem {
  eventId: string;
  title: string;
  description: string;
  venue: string;
  startAt: string;
  endAt: string;
  startAtIst: string;
  endAtIst: string;
  status: string;
  organizerName: string;
  wardId: string | null;
  wardNumber: number | null;
  capacity: number | null;
  allowMultiSession: boolean;
  assignedStaffEmails: string[];
  uniqueCheckedIn: number;
  duplicateAttempts: number;
  failedAttempts: number;
  totalScans: number;
}

interface EventDetailResponse {
  event: {
    eventId: string;
    title: string;
    description: string;
    venue: string;
    startAt: string;
    endAt: string;
    startAtIst: string;
    endAtIst: string;
    status: string;
    organizerName: string;
    wardId: string | null;
    capacity: number | null;
    allowMultiSession: boolean;
  };
  stats: {
    uniqueCheckedIn: number;
    duplicateAttempts: number;
    failedScans: number;
    totalScans: number;
    firstCheckInIst: string | null;
    latestCheckInIst: string | null;
  };
  checkInsOverTime: Array<{ bucket: string; count: number }>;
  operatorActivity: Array<{ staffEmail: string; checkedIn: number; duplicates: number; failed: number }>;
  assignedStaff: Array<{ staffEmail: string; roleInEvent: string }>;
  availableStaff: Array<{ email: string; fullName: string; role: string }>;
  attendance: Array<{
    id: number;
    membershipCode: string;
    fullName: string;
    mobileNumber?: string | null;
    mobileMasked?: string | null;
    wardId: string | null;
    locality: string;
    recordStatus: string;
    sessionKey: string;
    checkinMethod: string;
    attendanceStatus: string;
    staffEmail: string;
    note: string;
    checkedInAtIst: string;
  }>;
  corrections: Array<{
    id: number;
    membershipCode: string;
    previousStatus: string;
    newStatus: string;
    reason: string;
    staffEmail: string;
    correctedAtIst: string;
  }>;
}

interface CheckInFeedback {
  outcome: string;
  membershipCode?: string;
  message: string;
  checkedInAtIst?: string;
  originalCheckedInAtIst?: string;
  member?: {
    membershipCode: string;
    fullName: string;
    locality: string;
    wardId: string | null;
    recordStatus: string;
    photoUrl: string | null;
  };
}

interface OpsEventsPanelProps {
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
  activeCheckInEventId: string | null;
  onOpenCheckIn: (eventId: string | null) => void;
}

export const OpsEventsPanel: React.FC<OpsEventsPanelProps> = ({
  token,
  staff,
  lang,
  activeCheckInEventId,
  onOpenCheckIn
}) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const canManage = staff.permissions.includes('events:manage');
  const canCheckIn = staff.permissions.includes('events:checkin');

  const [events, setEvents] = useState<EventListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [detail, setDetail] = useState<EventDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create event modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    venue: '',
    organizerName: staff.fullName,
    startAt: '',
    endAt: '',
    status: 'open',
    wardId: '',
    capacity: ''
  });
  const [createBusy, setCreateBusy] = useState(false);
  const [createErr, setCreateErr] = useState<string | null>(null);

  // Manual attendance correction modal
  const [corrTarget, setCorrTarget] = useState<{ id: number; membershipCode: string; status: string } | null>(null);
  const [corrNewStatus, setCorrNewStatus] = useState<'voided' | 'corrected' | 'checked_in'>('voided');
  const [corrReason, setCorrReason] = useState('');

  // Check-In screen state
  const [manualCode, setManualCode] = useState('');
  const [sessionKey, setSessionKey] = useState('main');
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<CheckInFeedback | null>(null);
  const [recentSessionScans, setRecentSessionScans] = useState<CheckInFeedback[]>([]);
  const [exporting, setExporting] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await opsFetch<{ events: EventListItem[] }>('/v7/events', { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load events.');
      return;
    }
    setEvents(res.data.events);
  }, [token]);

  const loadEventDetail = useCallback(
    async (evId: string) => {
      setDetailLoading(true);
      const res = await opsFetch<EventDetailResponse>(`/v7/events/${encodeURIComponent(evId)}`, { token });
      setDetailLoading(false);
      if (res.ok && res.data) {
        setDetail(res.data);
      }
    },
    [token]
  );

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    const idToLoad = activeCheckInEventId || selectedEventId;
    if (idToLoad) {
      void loadEventDetail(idToLoad);
    } else {
      setDetail(null);
    }
  }, [activeCheckInEventId, selectedEventId, loadEventDetail]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateBusy(true);
    setCreateErr(null);
    const res = await opsFetch<{ eventId: string }>('/v7/events', {
      method: 'POST',
      token,
      body: {
        ...createForm,
        capacity: createForm.capacity ? Number(createForm.capacity) : null,
        wardId: createForm.wardId.trim() || null
      }
    });
    setCreateBusy(false);
    if (!res.ok) {
      setCreateErr(res.message || 'Unable to create event.');
      return;
    }
    setCreateOpen(false);
    setCreateForm({
      title: '',
      description: '',
      venue: '',
      organizerName: staff.fullName,
      startAt: '',
      endAt: '',
      status: 'open',
      wardId: '',
      capacity: ''
    });
    await loadEvents();
    if (res.data?.eventId) setSelectedEventId(res.data.eventId);
  };

  const handleStatusChange = async (eventId: string, nextStatus: string) => {
    const res = await opsFetch(`/v7/events/${encodeURIComponent(eventId)}`, {
      method: 'PATCH',
      token,
      body: { status: nextStatus }
    });
    if (res.ok) {
      await loadEvents();
      await loadEventDetail(eventId);
    }
  };

  const submitCheckIn = async (qrOrCode: string, method: 'qr_scan' | 'manual_code') => {
    const evId = activeCheckInEventId;
    if (!evId || !qrOrCode.trim() || checkInBusy) return;
    setCheckInBusy(true);
    const res = await opsFetch<CheckInFeedback>(`/v7/events/${encodeURIComponent(evId)}/check-in`, {
      method: 'POST',
      token,
      body: {
        qrOrCode: qrOrCode.trim(),
        checkinMethod: method,
        sessionKey
      }
    });
    setCheckInBusy(false);
    const fb: CheckInFeedback =
      res.ok && res.data
        ? res.data
        : { outcome: 'error', message: res.message || 'Check-in request failed.' };
    setLastFeedback(fb);
    setRecentSessionScans((prev) => [fb, ...prev.slice(0, 14)]);
    if (method === 'manual_code') setManualCode('');
    void loadEventDetail(evId);
  };

  const handleCorrectAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !corrTarget || corrReason.trim().length < 4) return;
    const res = await opsFetch(
      `/v7/events/${encodeURIComponent(detail.event.eventId)}/attendance/${corrTarget.id}/correct`,
      {
        method: 'POST',
        token,
        body: { newStatus: corrNewStatus, reason: corrReason.trim() }
      }
    );
    if (res.ok) {
      setCorrTarget(null);
      setCorrReason('');
      await loadEventDetail(detail.event.eventId);
    }
  };

  const handleExportEvent = async (format: 'xlsx' | 'csv' | 'pdf') => {
    if (!detail) return;
    setExporting(format);
    await opsDownloadFile(`/v7/events/${encodeURIComponent(detail.event.eventId)}/export`, {
      token,
      body: { format, purpose: `Event attendance export for ${detail.event.title}` },
      fallbackFilename: `bva-event-${detail.event.eventId}.${format}`
    });
    setExporting(null);
  };

  // =========================================================================
  // DEDICATED AUTHENTICATED EVENT QR CHECK-IN VIEW (/ops/events/:eventId/check-in)
  // =========================================================================
  if (activeCheckInEventId) {
    return (
      <div data-testid="ops-event-checkin-view" className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedEventId(activeCheckInEventId);
                onOpenCheckIn(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Event
            </button>
            <div>
              <h2 className="text-base font-extrabold text-[#10285D]">
                Live QR Check-In · {detail?.event.title || activeCheckInEventId}
              </h2>
              <p className="text-xs text-slate-500">
                {detail
                  ? `${detail.event.venue} · Status: ${detail.event.status.toUpperCase()} · Unique Checked In: ${detail.stats.uniqueCheckedIn}`
                  : 'Loading event check-in counter...'}
              </p>
            </div>
          </div>

          {detail && (
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-extrabold text-emerald-800">
                Checked In: {detail.stats.uniqueCheckedIn}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-bold text-amber-800">
                Duplicates: {detail.stats.duplicateAttempts}
              </span>
            </div>
          )}
        </div>

        {/* Instant Visual Check-In Result Banner */}
        {lastFeedback && (
          <div
            data-testid="ops-checkin-feedback"
            className={`rounded-xl border-2 p-4 flex flex-wrap items-center justify-between gap-4 ${
              lastFeedback.outcome === 'checked_in'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                : lastFeedback.outcome === 'duplicate'
                ? 'bg-amber-50 border-amber-500 text-amber-950'
                : 'bg-rose-50 border-rose-500 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-3">
              {lastFeedback.outcome === 'checked_in' ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
              ) : lastFeedback.outcome === 'duplicate' ? (
                <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" />
              ) : (
                <XCircle className="w-8 h-8 text-rose-600 shrink-0" />
              )}
              <div>
                <p className="text-sm font-extrabold uppercase tracking-wide">
                  {lastFeedback.outcome === 'checked_in'
                    ? 'CHECKED IN SUCCESSFULLY'
                    : lastFeedback.outcome === 'duplicate'
                    ? 'ALREADY CHECKED IN'
                    : lastFeedback.outcome.replace('_', ' ').toUpperCase()}
                </p>
                <p className="text-xs font-semibold mt-0.5">{lastFeedback.message}</p>
                {lastFeedback.member && (
                  <p className="text-xs font-mono mt-1">
                    {lastFeedback.member.membershipCode} · {lastFeedback.member.fullName} · {lastFeedback.member.locality}
                  </p>
                )}
              </div>
            </div>
            {lastFeedback.member?.photoUrl && (
              <img
                src={lastFeedback.member.photoUrl}
                alt={lastFeedback.member.fullName}
                className="w-14 h-16 object-cover rounded-lg border border-slate-300 bg-white"
              />
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Authenticated Camera QR Scanner */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase text-[#10285D] flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-[#073997]" />
              Camera / Image QR Scanner (Staff Authenticated)
            </h3>
            <BvaQrScannerPanel
              currentLang={lang === 'mr' ? 'mr' : 'en'}
              onCodeDetected={(code) => {
                void submitCheckIn(code, 'qr_scan');
              }}
            />
          </div>

          {/* Manual Membership ID Check-In + Recent Scan Feed */}
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitCheckIn(manualCode, 'manual_code');
              }}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
                Manual Membership ID Entry
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  placeholder="Enter BVA-XXXXX or paste QR URL..."
                  className="flex-1 h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                />
                <button
                  type="submit"
                  disabled={checkInBusy || !manualCode.trim()}
                  className="h-10 px-4 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                >
                  {checkInBusy ? 'Checking...' : 'Check In'}
                </button>
              </div>
              {detail?.event.allowMultiSession && (
                <div className="flex items-center gap-2 text-xs">
                  <label className="font-bold text-slate-600">Session Key:</label>
                  <input
                    type="text"
                    value={sessionKey}
                    onChange={(e) => setSessionKey(e.target.value)}
                    className="h-8 px-2 rounded border border-slate-300 font-mono text-xs w-40"
                  />
                </div>
              )}
            </form>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
                Recent Check-In Feed (This Station)
              </h3>
              {recentSessionScans.length === 0 ? (
                <p className="text-xs text-slate-500">Scan a member QR code or enter a BVA ID to begin.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto">
                  {recentSessionScans.map((s, i) => (
                    <div key={i} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-[#10285D]">
                          {s.membershipCode || 'INVALID'}
                        </span>{' '}
                        <span className="text-slate-600">{s.member?.fullName || s.message}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 ${
                          s.outcome === 'checked_in'
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.outcome === 'duplicate'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {s.outcome}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // EVENT DETAIL DASHBOARD
  // =========================================================================
  if (selectedEventId && detail) {
    return (
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedEventId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Events
            </button>
            <div>
              <h2 className="text-base font-extrabold text-[#10285D]">{detail.event.title}</h2>
              <p className="text-xs text-slate-500">
                {detail.event.eventId} · {detail.event.venue} · {detail.event.startAtIst}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <select
                value={detail.event.status}
                onChange={(e) => void handleStatusChange(detail.event.eventId, e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#10285D]"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="open">Open for Check-In</option>
                <option value="closed">Closed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            )}
            {canCheckIn && (
              <button
                type="button"
                onClick={() => onOpenCheckIn(detail.event.eventId)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                Open Live QR Check-In
              </button>
            )}
            {canManage &&
              (['xlsx', 'csv', 'pdf'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleExportEvent(fmt)}
                  className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 uppercase cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {fmt}
                </button>
              ))}
          </div>
        </div>

        {/* Event Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Unique Checked In', val: detail.stats.uniqueCheckedIn, tone: 'text-emerald-700' },
            { label: 'Duplicate Attempts', val: detail.stats.duplicateAttempts, tone: 'text-amber-700' },
            { label: 'Failed Scans', val: detail.stats.failedScans, tone: 'text-rose-700' },
            { label: 'Total Scans', val: detail.stats.totalScans, tone: 'text-[#073997]' },
            { label: 'Capacity', val: detail.event.capacity ?? 'Unlimited', tone: 'text-slate-800' }
          ].map((k) => (
            <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-3.5">
              <p className="text-[11px] font-bold text-slate-500">{k.label}</p>
              <p className={`text-2xl font-extrabold tabular-nums mt-1 ${k.tone}`}>{k.val}</p>
            </div>
          ))}
        </div>

        {/* Attendance List */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
              Attendance Register ({detail.attendance.length})
            </h3>
            <button
              type="button"
              onClick={() => void loadEventDetail(detail.event.eventId)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#073997] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 text-left">
                <tr>
                  <th className="px-3 py-2">Membership ID</th>
                  <th className="px-3 py-2">Member Name</th>
                  <th className="px-3 py-2">Mobile Number</th>
                  <th className="px-3 py-2">Locality / Ward</th>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Checked In (IST)</th>
                  <th className="px-3 py-2">Staff</th>
                  {canManage && <th className="px-3 py-2 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {detailLoading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">Loading attendance...</td>
                  </tr>
                ) : detail.attendance.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      No members checked in yet. Launch Live QR Check-In to scan attendees.
                    </td>
                  </tr>
                ) : (
                  detail.attendance.map((a) => (
                    <tr key={a.id}>
                      <td className="px-3 py-2 font-mono font-bold text-[#073997]">{a.membershipCode}</td>
                      <td className="px-3 py-2 font-bold text-[#15243A]">{a.fullName}</td>
                      <td className="px-3 py-2 font-mono font-semibold text-[#15243A] whitespace-nowrap tabular-nums">
                        {a.mobileNumber || a.mobileMasked || '—'}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{a.locality} {a.wardId ? `(${a.wardId})` : ''}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{a.checkinMethod}</td>
                      <td className="px-3 py-2 font-bold">{a.attendanceStatus}</td>
                      <td className="px-3 py-2 tabular-nums text-slate-600">{a.checkedInAtIst}</td>
                      <td className="px-3 py-2 text-slate-600">{a.staffEmail}</td>
                      {canManage && (
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setCorrTarget({ id: a.id, membershipCode: a.membershipCode, status: a.attendanceStatus });
                              setCorrNewStatus(a.attendanceStatus === 'voided' ? 'checked_in' : 'voided');
                              setCorrReason('');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Correct
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Manual Attendance Correction Modal */}
        {corrTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={(e) => void handleCorrectAttendance(e)}
              className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-[#10285D]">
                  Audited Attendance Correction · {corrTarget.membershipCode}
                </h4>
                <button type="button" onClick={() => setCorrTarget(null)} className="cursor-pointer">
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">New Attendance Status</label>
                <select
                  value={corrNewStatus}
                  onChange={(e) => setCorrNewStatus(e.target.value as 'voided' | 'corrected' | 'checked_in')}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="voided">Voided (Remove from attendance count)</option>
                  <option value="corrected">Corrected (Valid with note)</option>
                  <option value="checked_in">Checked In (Restore)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Mandatory Audit Reason *</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={corrReason}
                  onChange={(e) => setCorrReason(e.target.value)}
                  placeholder="e.g. Accidental scan at wrong gate"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCorrTarget(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#073997] text-white font-bold cursor-pointer"
                >
                  Apply Correction
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // EVENTS LIST VIEW
  // =========================================================================
  return (
    <div data-testid="ops-events-list" className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#10285D]">
            {tr('Events & QR Attendance Management', 'कार्यक्रम आणि QR उपस्थिती व्यवस्थापन')}
          </h2>
          <p className="text-xs text-slate-500">
            Create events, open staff-authenticated QR check-in counters, prevent duplicate check-ins automatically, and export attendance reports.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        )}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
          <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#10285D]">No events scheduled yet</p>
          <p className="text-xs text-slate-500">
            Create a BVA rally, ward meeting, or convention to start live QR membership attendance tracking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <div
              key={ev.eventId}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#073997]">{ev.eventId}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      ev.status === 'open'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : ev.status === 'scheduled'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-[#10285D]">{ev.title}</h3>
                <p className="text-xs text-slate-600">{ev.venue}</p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {ev.startAtIst} → {ev.endAtIst}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1 font-extrabold text-emerald-700">
                    <Users className="w-3.5 h-3.5" /> {ev.uniqueCheckedIn} checked in
                  </span>
                  <span className="text-amber-700 font-semibold">{ev.duplicateAttempts} dup</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedEventId(ev.eventId)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
                  >
                    Dashboard
                  </button>
                  {canCheckIn && (
                    <button
                      type="button"
                      onClick={() => onOpenCheckIn(ev.eventId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#073997] text-white text-xs font-bold cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Check-In
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE EVENT MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => void handleCreateEvent(e)}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-extrabold text-[#10285D]">Create New BVA Event</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            {createErr && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 font-semibold">
                {createErr}
              </div>
            )}
            <div>
              <label className="block font-bold text-slate-600 mb-1">Event Title *</label>
              <input
                type="text"
                required
                value={createForm.title}
                onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Virar West Karyakarta Melava 2026"
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Venue / Location *</label>
              <input
                type="text"
                required
                value={createForm.venue}
                onChange={(e) => setCreateForm((f) => ({ ...f, venue: e.target.value }))}
                placeholder="e.g. Viva College Ground, Virar West"
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Start Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={createForm.startAt}
                  onChange={(e) => setCreateForm((f) => ({ ...f, startAt: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">End Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={createForm.endAt}
                  onChange={(e) => setCreateForm((f) => ({ ...f, endAt: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Initial Status</label>
                <select
                  value={createForm.status}
                  onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value }))}
                  className="w-full h-9 px-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="open">Open (Ready)</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Ward Scope (Optional)</label>
                <input
                  type="text"
                  value={createForm.wardId}
                  onChange={(e) => setCreateForm((f) => ({ ...f, wardId: e.target.value }))}
                  placeholder="e.g. VVCMC-W01"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Capacity (Optional)</label>
                <input
                  type="number"
                  min={1}
                  value={createForm.capacity}
                  onChange={(e) => setCreateForm((f) => ({ ...f, capacity: e.target.value }))}
                  placeholder="Unlimited"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createBusy}
                className="px-4 py-2 rounded-lg bg-[#073997] text-white font-extrabold disabled:opacity-50 cursor-pointer"
              >
                {createBusy ? 'Creating...' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
