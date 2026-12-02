import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  KeyRound,
  LogOut,
  MapPin,
  PlusCircle,
  RefreshCw,
  ScanLine,
  Users,
  X
} from 'lucide-react';
import {
  EventDashboardResponse,
  EventOrganizerProfile,
  EventPortalApiError,
  EventSummaryItem,
  downloadEventReport,
  rotateEventCredentials
} from './eventPortalApi';

interface EventPortalDashboardProps {
  organizer: EventOrganizerProfile;
  envManaged: boolean;
  dashboard: EventDashboardResponse | null;
  loading: boolean;
  errorMsg: string | null;
  onRefresh: () => void;
  onCreateEvent: () => void;
  onEditEvent: (event: EventSummaryItem) => void;
  onStartScanning: (eventId: string) => void;
  onViewAttendance: (eventId: string) => void;
  onLogout: () => void;
  onOrganizerUpdated: (org: EventOrganizerProfile) => void;
}

export const EventPortalDashboard: React.FC<EventPortalDashboardProps> = ({
  organizer,
  envManaged,
  dashboard,
  loading,
  errorMsg,
  onRefresh,
  onCreateEvent,
  onEditEvent,
  onStartScanning,
  onViewAttendance,
  onLogout,
  onOrganizerUpdated
}) => {
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);
  const [showRotateModal, setShowRotateModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newUsername, setNewUsername] = useState(organizer.username);
  const [rotateStatus, setRotateStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [rotating, setRotating] = useState(false);

  const activeEvent = dashboard?.activeEvent || null;
  const historyEvents = (dashboard?.events || []).filter(
    (ev) => !activeEvent || ev.eventId !== activeEvent.eventId
  );

  const handleDownload = async (eventId: string, format: 'xlsx' | 'pdf' | 'csv') => {
    const key = `${eventId}:${format}`;
    setDownloadingKey(key);
    setDownloadFeedback(null);
    try {
      const { filename } = await downloadEventReport(eventId, format);
      setDownloadFeedback(`Downloaded ${filename}`);
    } catch (err) {
      setDownloadFeedback(
        err instanceof EventPortalApiError
          ? err.message
          : 'Unable to download report. Please retry.'
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleRotateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRotateStatus(null);
    setRotating(true);
    try {
      const res = await rotateEventCredentials({
        currentPassword,
        newPassword,
        newUsername: newUsername.trim()
      });
      onOrganizerUpdated(res.organizer);
      setCurrentPassword('');
      setNewPassword('');
      setRotateStatus({
        type: 'ok',
        text: 'Organizer credentials rotated. Previous sessions on other devices have been signed out.'
      });
    } catch (err) {
      setRotateStatus({
        type: 'err',
        text: err instanceof EventPortalApiError ? err.message : 'Unable to rotate credentials.'
      });
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-5 space-y-5">
      {/* Compact Welcome & Controls Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#073997]">
            Organizer Dashboard
          </p>
          <p className="text-sm font-extrabold text-[#0A1B42] truncate">
            {organizer.displayName} <span className="font-mono text-xs text-slate-500">({organizer.username})</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh events"
            className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#0A1B42] flex items-center justify-center hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
          {!envManaged && (
            <button
              type="button"
              onClick={() => {
                setNewUsername(organizer.username);
                setRotateStatus(null);
                setShowRotateModal(true);
              }}
              aria-label="Rotate organizer password"
              className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#0A1B42] flex items-center justify-center hover:bg-slate-50 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            data-testid="event-logout-btn"
            className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-red-700 hover:border-red-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-3 text-xs font-semibold text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {downloadFeedback && (
        <div
          role="status"
          className="rounded-xl bg-[#EFF4FF] border border-[#073997]/25 px-3.5 py-2.5 text-xs font-semibold text-[#0A1B42]"
        >
          {downloadFeedback}
        </div>
      )}

      {/* Priority Active Event Card */}
      {activeEvent ? (
        <section
          aria-label="Active Event"
          className="bg-[#0A1B42] text-white rounded-2xl p-5 border border-[#F2CA52]/60 shadow-md space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FFF033]">
                  Active Event
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                    activeEvent.status === 'open'
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      : 'bg-slate-500/30 text-slate-200 border border-slate-400/40'
                  }`}
                >
                  {activeEvent.status}
                </span>
              </div>
              <h2 className="text-xl font-extrabold leading-snug text-white font-display">
                {activeEvent.title}
              </h2>
              <p className="text-xs text-slate-200/90 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#F2CA52] shrink-0" aria-hidden="true" />
                <span className="truncate">{activeEvent.venue}</span>
              </p>
              <p className="text-xs text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#F2CA52] shrink-0" aria-hidden="true" />
                <span>
                  {activeEvent.eventDate} · {activeEvent.startTime}–{activeEvent.endTime} IST
                </span>
              </p>
            </div>

            <div className="bg-white/10 rounded-xl px-3.5 py-2.5 text-center shrink-0 border border-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#F2CA52]">
                Attendance
              </p>
              <p
                data-testid="active-event-attendance-count"
                className="text-2xl font-black tabular-nums text-white leading-tight"
              >
                {activeEvent.uniqueCheckedIn}
              </p>
            </div>
          </div>

          {/* 1. Primary Action: Start QR Scanner */}
          <button
            type="button"
            data-testid="dashboard-start-scanner-btn"
            onClick={() => onStartScanning(activeEvent.eventId)}
            className="w-full min-h-[54px] px-4 rounded-xl bg-[#FFF033] hover:bg-[#F2CA52] active:bg-[#D4A000] text-[#0A1B42] font-black text-base tracking-tight shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2.5"
          >
            <ScanLine className="w-5 h-5" aria-hidden="true" />
            <span>Start QR Scanner</span>
          </button>

          {/* 2. View Attendance + Edit Event */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="dashboard-view-attendance-btn"
              onClick={() => onViewAttendance(activeEvent.eventId)}
              className="min-h-[48px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-extrabold border border-white/15 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <BarChart3 className="w-4 h-4 text-[#FFF033]" aria-hidden="true" />
              <span>View Attendance</span>
            </button>

            <button
              type="button"
              onClick={() => onEditEvent(activeEvent)}
              className="min-h-[48px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-extrabold border border-white/15 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Edit3 className="w-4 h-4 text-[#F2CA52]" aria-hidden="true" />
              <span>Edit Event</span>
            </button>
          </div>

          {/* 3. Download Report Strip */}
          <div className="pt-2 border-t border-white/15 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#F2CA52] flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Report</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={downloadingKey !== null}
                onClick={() => handleDownload(activeEvent.eventId, 'xlsx')}
                className="min-h-[44px] px-2 rounded-lg bg-white text-[#0A1B42] hover:bg-[#FFF033] text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>{downloadingKey === `${activeEvent.eventId}:xlsx` ? '…' : 'Excel'}</span>
              </button>
              <button
                type="button"
                disabled={downloadingKey !== null}
                onClick={() => handleDownload(activeEvent.eventId, 'pdf')}
                className="min-h-[44px] px-2 rounded-lg bg-white text-[#0A1B42] hover:bg-[#FFF033] text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-red-700" aria-hidden="true" />
                <span>{downloadingKey === `${activeEvent.eventId}:pdf` ? '…' : 'PDF'}</span>
              </button>
              <button
                type="button"
                disabled={downloadingKey !== null}
                onClick={() => handleDownload(activeEvent.eventId, 'csv')}
                className="min-h-[44px] px-2 rounded-lg bg-white text-[#0A1B42] hover:bg-[#FFF033] text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#073997]" aria-hidden="true" />
                <span>{downloadingKey === `${activeEvent.eventId}:csv` ? '…' : 'CSV'}</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-[#0A1B42]/12 p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF4FF] text-[#073997] mx-auto flex items-center justify-center">
            <ScanLine className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-[#0A1B42] font-display">
            {loading ? 'Loading Events…' : 'No Active Event Yet'}
          </h2>
          <p className="text-xs text-slate-600">
            Create your first BVA event to start scanning membership QR cards immediately.
          </p>
        </section>
      )}

      {/* Create Event CTA + Total Attendance Summary */}
      <div className="grid grid-cols-1 gap-3">
        <button
          type="button"
          data-testid="dashboard-create-event-btn"
          onClick={onCreateEvent}
          className="w-full min-h-[52px] px-5 rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white font-extrabold text-sm tracking-tight border border-[#F2CA52]/70 shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
        >
          <PlusCircle className="w-5 h-5 text-[#FFF033]" aria-hidden="true" />
          <span>Create New Event</span>
        </button>

        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#073997]" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-[#0A1B42]">Total Recorded Attendance</p>
              <p className="text-[11px] text-slate-500">
                Across {dashboard?.events.length ?? 0} event{(dashboard?.events.length ?? 0) === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <p className="text-xl font-black tabular-nums text-[#073997]">
            {dashboard?.totalAttendanceAllEvents ?? 0}
          </p>
        </div>
      </div>

      {/* Event History */}
      <section aria-label="Event History" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#526075]">
            Event History
          </h3>
          {dashboard?.refreshedAtIst && (
            <span className="text-[10px] font-mono text-slate-500">
              Updated {dashboard.refreshedAtIst}
            </span>
          )}
        </div>

        {historyEvents.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs text-slate-500 text-center">
            {activeEvent ? 'No older events recorded yet.' : 'Events you create will appear here.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {historyEvents.map((ev) => (
              <div
                key={ev.eventId}
                className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#0A1B42] truncate">
                        {ev.title}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          ev.status === 'open'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">{ev.venue}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {ev.eventDate} · {ev.startTime}–{ev.endTime} IST
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-black tabular-nums text-[#073997] leading-none">
                      {ev.uniqueCheckedIn}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5">attendees</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onStartScanning(ev.eventId)}
                    className="min-h-[44px] px-2 rounded-lg bg-[#073997] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ScanLine className="w-3.5 h-3.5 text-[#FFF033]" aria-hidden="true" />
                    <span>Scan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewAttendance(ev.eventId)}
                    className="min-h-[44px] px-2 rounded-lg bg-[#EFF4FF] text-[#073997] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Stats</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(ev.eventId, 'xlsx')}
                    disabled={downloadingKey !== null}
                    className="min-h-[44px] px-2 rounded-lg bg-slate-100 text-[#0A1B42] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Excel</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Credential Rotation Modal */}
      {showRotateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rotate Organizer Credentials"
          className="fixed inset-0 z-50 bg-[#0A1B42]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0A1B42]">Rotate Organizer Credentials</h3>
              <button
                type="button"
                onClick={() => setShowRotateModal(false)}
                aria-label="Close credential rotation dialog"
                className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {rotateStatus && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
                  rotateStatus.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-red-50 border-red-300 text-red-800'
                }`}
              >
                {rotateStatus.text}
              </div>
            )}

            <form onSubmit={handleRotateSubmit} className="space-y-3">
              <div>
                <label htmlFor="rot-user" className="block text-xs font-bold text-[#0A1B42] mb-1">
                  Organizer Username
                </label>
                <input
                  id="rot-user"
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-base text-[#0A1B42]"
                />
              </div>
              <div>
                <label htmlFor="rot-curr" className="block text-xs font-bold text-[#0A1B42] mb-1">
                  Current Password
                </label>
                <input
                  id="rot-curr"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-base text-[#0A1B42]"
                />
              </div>
              <div>
                <label htmlFor="rot-new" className="block text-xs font-bold text-[#0A1B42] mb-1">
                  New Password (10+ chars, Aa1)
                </label>
                <input
                  id="rot-new"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-base text-[#0A1B42]"
                />
              </div>
              <button
                type="submit"
                disabled={rotating}
                className="w-full min-h-[48px] rounded-xl bg-[#073997] text-white font-extrabold text-sm cursor-pointer disabled:opacity-60"
              >
                {rotating ? 'Rotating…' : 'Update Credentials & Revoke Other Sessions'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
