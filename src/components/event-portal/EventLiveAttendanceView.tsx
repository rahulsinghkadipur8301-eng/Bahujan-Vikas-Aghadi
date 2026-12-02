import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  LockOpen,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Users
} from 'lucide-react';
import {
  EventLiveResponse,
  EventPortalApiError,
  downloadEventReport,
  fetchEventLiveStats,
  updatePortalEvent
} from './eventPortalApi';

interface EventLiveAttendanceViewProps {
  eventId: string;
  isOnline: boolean;
  onBackToDashboard: () => void;
  onOpenScanner: (eventId: string) => void;
}

const POLL_INTERVAL_MS = 15_000;

export const EventLiveAttendanceView: React.FC<EventLiveAttendanceViewProps> = ({
  eventId,
  isOnline,
  onBackToDashboard,
  onOpenScanner
}) => {
  const [data, setData] = useState<EventLiveResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<'xlsx' | 'pdf' | 'csv' | null>(null);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const loadLive = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetchEventLiveStats(eventId);
        setData(res);
      } catch (err) {
        setErrorMsg(
          err instanceof EventPortalApiError
            ? err.message
            : 'Unable to refresh live attendance right now.'
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    void loadLive(false);
  }, [loadLive]);

  // Sensible background polling paused when tab is hidden or device is offline
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden && navigator.onLine) {
        void loadLive(true);
      }
    }, POLL_INTERVAL_MS);

    const onVis = () => {
      if (!document.hidden && navigator.onLine) {
        void loadLive(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [loadLive]);

  const handleToggleEventStatus = async () => {
    if (!data) return;
    const nextStatus = data.event.status === 'open' ? 'closed' : 'open';
    setTogglingStatus(true);
    try {
      await updatePortalEvent(eventId, { status: nextStatus });
      await loadLive(true);
    } catch (err) {
      setErrorMsg(
        err instanceof EventPortalApiError ? err.message : 'Unable to update event status.'
      );
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleDownload = async (format: 'xlsx' | 'pdf' | 'csv') => {
    setDownloadingFormat(format);
    setDownloadNote(null);
    try {
      const { filename } = await downloadEventReport(eventId, format);
      setDownloadNote(`Report saved: ${filename}`);
    } catch (err) {
      setDownloadNote(
        err instanceof EventPortalApiError
          ? err.message
          : 'Unable to download event report right now.'
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  const maxBucketCount = Math.max(
    1,
    ...(data?.checkInsOverTime.map((b) => b.count) || [1])
  );

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-4 pb-10">
      {/* Top Navigation & Quick Scanner Button */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-[#0A1B42] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Dashboard</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadLive(false)}
            disabled={loading || !isOnline}
            aria-label="Refresh attendance"
            className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#0A1B42] flex items-center justify-center cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onOpenScanner(eventId)}
            data-testid="live-open-scanner-btn"
            className="min-h-[44px] px-3.5 rounded-xl bg-[#073997] text-white text-xs font-extrabold border border-[#F2CA52]/70 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ScanLine className="w-4 h-4 text-[#FFF033]" aria-hidden="true" />
            <span>QR Scanner</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-semibold text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Event Summary Header Card */}
      <section className="bg-[#0A1B42] text-white rounded-2xl p-4 border border-[#F2CA52]/50 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                  data?.event.status === 'open'
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    : 'bg-slate-500/35 text-slate-200 border border-slate-400/40'
                }`}
              >
                {data?.event.status || 'LOADING'}
              </span>
              <span className="text-[11px] font-mono text-[#F2CA52]">{eventId}</span>
            </div>
            <h2 className="text-lg font-extrabold text-white mt-1 leading-snug font-display">
              {data?.event.title || 'Loading Event…'}
            </h2>
            {data?.event.venue && (
              <p className="text-xs text-slate-200 mt-0.5">{data.event.venue}</p>
            )}
          </div>

          {data && (
            <button
              type="button"
              disabled={togglingStatus}
              onClick={handleToggleEventStatus}
              className="min-h-[44px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white text-[11px] font-bold border border-white/20 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {data.event.status === 'open' ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-[#F2CA52]" aria-hidden="true" />
                  <span>Close Event</span>
                </>
              ) : (
                <>
                  <LockOpen className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Reopen</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-300 pt-2 border-t border-white/15">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#F2CA52]" aria-hidden="true" />
            <span>Last refreshed: {data?.refreshedAtIst || '—'}</span>
          </span>
          <span className="font-semibold text-emerald-300">
            {isOnline ? 'Live · 15s' : 'Paused (Offline)'}
          </span>
        </div>
      </section>

      {/* 4 Live KPI Counters */}
      <section className="grid grid-cols-2 gap-2.5" aria-label="Live Attendance Counters">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Unique Attendees
          </p>
          <p
            data-testid="live-unique-attendees"
            className="text-3xl font-black tabular-nums text-[#073997] mt-0.5"
          >
            {data?.stats.uniqueCheckedIn ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Duplicate Scans
          </p>
          <p
            data-testid="live-duplicate-scans"
            className="text-3xl font-black tabular-nums text-amber-600 mt-0.5"
          >
            {data?.stats.duplicateAttempts ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Failed / Invalid
          </p>
          <p
            data-testid="live-failed-scans"
            className="text-2xl font-black tabular-nums text-red-600 mt-0.5"
          >
            {data?.stats.failedScans ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Scans
          </p>
          <p className="text-2xl font-black tabular-nums text-[#0A1B42] mt-0.5">
            {data?.stats.totalScans ?? 0}
          </p>
        </div>
      </section>

      {/* Complete Report Download Bar */}
      <section className="bg-white rounded-2xl border border-[#0A1B42]/12 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#0A1B42]">Download Complete Event Report</h3>
            <p className="text-[11px] text-slate-500">
              Includes attendance register, gender & non-zero mother-tongue summary.
            </p>
          </div>
          <Download className="w-5 h-5 text-[#073997] shrink-0" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={downloadingFormat !== null}
            data-testid="download-report-xlsx"
            onClick={() => void handleDownload('xlsx')}
            className="min-h-[48px] px-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>{downloadingFormat === 'xlsx' ? 'Saving…' : 'Excel'}</span>
          </button>

          <button
            type="button"
            disabled={downloadingFormat !== null}
            data-testid="download-report-pdf"
            onClick={() => void handleDownload('pdf')}
            className="min-h-[48px] px-2 rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#FFF033]" aria-hidden="true" />
            <span>{downloadingFormat === 'pdf' ? 'Saving…' : 'PDF'}</span>
          </button>

          <button
            type="button"
            disabled={downloadingFormat !== null}
            data-testid="download-report-csv"
            onClick={() => void handleDownload('csv')}
            className="min-h-[48px] px-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{downloadingFormat === 'csv' ? 'Saving…' : 'CSV'}</span>
          </button>
        </div>

        {downloadNote && (
          <p role="status" className="text-xs font-semibold text-[#073997]">
            {downloadNote}
          </p>
        )}
      </section>

      {/* Aggregate Demographics Summary (Privacy-Protected, Zero-Attendance Mother Tongues Excluded) */}
      {data && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0A1B42]">
                Aggregate Demographic Summary
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Aggregate counts only (never linked to individuals). Groups &lt;{data.demographics.suppressionThreshold} are privacy-suppressed.
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#073997] shrink-0" aria-hidden="true" />
          </div>

          {/* Gender Breakdown */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Gender Attendance
            </p>
            <div className="grid grid-cols-3 gap-2">
              {data.demographics.byGender.map((g) => (
                <div
                  key={g.key}
                  className="min-w-0 rounded-xl bg-[#FAF9F5] border border-slate-200 px-2 py-2.5 text-center flex flex-col justify-center"
                >
                  <p className="text-[10px] font-bold text-slate-600 truncate" title={g.label}>
                    {g.label}
                  </p>
                  {g.suppressed ? (
                    <div className="mt-0.5 leading-tight">
                      <p className="text-sm font-black text-[#0A1B42] tabular-nums">
                        &lt;{data.demographics.suppressionThreshold}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500">Suppressed</p>
                    </div>
                  ) : (
                    <p className="text-base font-black text-[#0A1B42] mt-0.5 tabular-nums">
                      {g.displayCount}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Mother-Tongue Breakdown (Non-Zero Categories Only) */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Mother Tongue (Non-Zero Attendance Only)
            </p>
            {data.demographics.byMotherTongue.length === 0 ? (
              <p className="text-xs text-slate-500 bg-[#FAF9F5] rounded-xl p-3 border border-slate-200">
                No recorded attendance yet. Mother-tongue categories with zero attendance are omitted.
              </p>
            ) : (
              <div className="space-y-1.5">
                {data.demographics.byMotherTongue.map((mt) => (
                  <div
                    key={mt.key}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF9F5] border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-[#0A1B42]">{mt.label}</span>
                    <span className="font-mono font-bold text-[#073997] tabular-nums">
                      {mt.displayCount}
                      {!mt.suppressed ? ` (${mt.displayPercentage})` : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Attendance Trend Over Time (15-min IST Buckets) */}
      {data && data.checkInsOverTime.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold text-[#0A1B42]">
            Check-In Activity (15-Min IST Windows)
          </h3>
          <div className="space-y-2">
            {data.checkInsOverTime.map((b) => (
              <div key={b.bucket} className="flex items-center gap-2.5 text-xs">
                <span className="w-12 font-mono font-bold text-slate-600 shrink-0">{b.bucket}</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#073997] rounded-full"
                    style={{ width: `${Math.max(8, Math.round((b.count / maxBucketCount) * 100))}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono font-extrabold text-[#0A1B42] tabular-nums">
                  {b.count}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Check-Ins Register */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0A1B42] flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#073997]" aria-hidden="true" />
            <span>Recent Check-Ins</span>
          </h3>
          <span className="text-xs font-mono font-bold text-slate-500">
            {data?.recentCheckIns.length ?? 0} shown
          </span>
        </div>

        {!data || data.recentCheckIns.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            No attendees have checked in yet. Tap QR Scanner to begin scanning membership cards.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recentCheckIns.map((row) => (
              <div key={row.id} className="py-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#0A1B42] truncate">{row.fullName}</p>
                  <p className="text-xs text-slate-600 font-mono">
                    {row.membershipCode}
                    {row.wardId ? ` · ${row.wardId}` : ''}
                    {row.locality ? ` · ${row.locality}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold uppercase">
                    {row.checkinMethod === 'manual_code' ? 'Manual' : 'QR'}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">{row.checkedInAtIst}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default EventLiveAttendanceView;
