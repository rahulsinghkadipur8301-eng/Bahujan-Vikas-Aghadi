import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ScanLine, WifiOff } from 'lucide-react';
import {
  EventDashboardResponse,
  EventOrganizerProfile,
  EventPortalApiError,
  EventSummaryItem,
  fetchEventAuthStatus,
  fetchEventDashboard,
  logoutEventOrganizer,
  onEventPortalAuthExpired
} from '../components/event-portal/eventPortalApi';
import { EventPortalLogin } from '../components/event-portal/EventPortalLogin';
import { EventPortalDashboard } from '../components/event-portal/EventPortalDashboard';
import { EventPortalForm } from '../components/event-portal/EventPortalForm';

// Code-split scanner (jsQR + camera lifecycle) & live dashboard/reports for fast mobile loading
const EventMobileQrScanner = lazy(
  () => import('../components/event-portal/EventMobileQrScanner')
);
const EventLiveAttendanceView = lazy(
  () => import('../components/event-portal/EventLiveAttendanceView')
);

interface EventPortalViewProps {
  subPath?: string;
  onNavigateSubPath: (nextSubPath?: string) => void;
  onExitToPublic: () => void;
}

type ParsedEventScreen =
  | { screen: 'login' }
  | { screen: 'dashboard' }
  | { screen: 'create' }
  | { screen: 'edit'; eventId: string }
  | { screen: 'scan'; eventId: string }
  | { screen: 'attendance'; eventId: string };

function parseEventSubPath(subPath?: string): ParsedEventScreen {
  const clean = (subPath || '').replace(/^\/+|\/+$/g, '');
  if (!clean) return { screen: 'dashboard' };
  const parts = clean.split('/');
  const first = parts[0]?.toLowerCase() || '';
  if (first === 'login') return { screen: 'login' };
  if (first === 'create') return { screen: 'create' };
  if (parts.length >= 2) {
    const eventId = parts[0];
    const action = parts[1].toLowerCase();
    if (action === 'scan') return { screen: 'scan', eventId };
    if (action === 'attendance') return { screen: 'attendance', eventId };
    if (action === 'edit') return { screen: 'edit', eventId };
  }
  return { screen: 'dashboard' };
}

export const EventPortalView: React.FC<EventPortalViewProps> = ({
  subPath,
  onNavigateSubPath,
  onExitToPublic
}) => {
  const [authLoading, setAuthLoading] = useState(true);
  const [organizer, setOrganizer] = useState<EventOrganizerProfile | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envManaged, setEnvManaged] = useState(false);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<EventDashboardResponse | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const parsed = useMemo(() => parseEventSubPath(subPath), [subPath]);

  useEffect(() => {
    document.title = 'BVA Event Attendance Portal | QR Scanner';
  }, []);

  // Online / Offline detection
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Handle unexpected 401 session expiration cleanly
  useEffect(() => {
    onEventPortalAuthExpired(() => {
      setOrganizer(null);
      setSessionMessage('Your organizer session expired. Please log in again to continue.');
      onNavigateSubPath('login');
    });
    return () => onEventPortalAuthExpired(null);
  }, [onNavigateSubPath]);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const res = await fetchEventDashboard();
      setDashboard(res);
    } catch (err) {
      if (err instanceof EventPortalApiError && !err.isAuthExpired) {
        setDashboardError(err.message);
      }
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  // Check authentication status once on mount
  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      setAuthLoading(true);
      try {
        const status = await fetchEventAuthStatus();
        if (cancelled) return;
        setNeedsSetup(status.needsSetup);
        setEnvManaged(status.envManaged);
        if (status.authenticated && status.organizer) {
          setOrganizer(status.organizer);
          if (parsed.screen === 'login') {
            onNavigateSubPath(undefined);
          }
        } else {
          setOrganizer(null);
          if (parsed.screen !== 'login') {
            onNavigateSubPath('login');
          }
        }
      } catch {
        if (!cancelled) {
          setOrganizer(null);
          if (parsed.screen !== 'login') {
            onNavigateSubPath('login');
          }
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    };
    void bootstrap();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load dashboard events whenever entering dashboard or edit view while authenticated
  useEffect(() => {
    if (organizer && (parsed.screen === 'dashboard' || parsed.screen === 'edit')) {
      void loadDashboard();
    }
  }, [organizer, parsed.screen, loadDashboard]);

  const handleAuthenticated = (org: EventOrganizerProfile, isEnvManaged: boolean) => {
    setOrganizer(org);
    setEnvManaged(isEnvManaged);
    setNeedsSetup(false);
    setSessionMessage(null);
    onNavigateSubPath(undefined);
  };

  const handleLogout = async () => {
    await logoutEventOrganizer();
    setOrganizer(null);
    setDashboard(null);
    setSessionMessage('You have been logged out securely.');
    onNavigateSubPath('login');
  };

  if (authLoading) {
    return (
      <div className="min-h-[100dvh] bg-[#0A1B42] text-white flex flex-col items-center justify-center p-6 text-center pt-safe pb-safe">
        <div className="w-10 h-10 rounded-full border-3 border-[#FFF033] border-t-transparent animate-spin mb-3" />
        <p className="text-sm font-bold text-[#F2CA52]">Checking Event Portal session…</p>
      </div>
    );
  }

  // Protected route guard: unauthenticated users always land on /event/login
  if (!organizer || parsed.screen === 'login') {
    return (
      <EventPortalLogin
        needsSetup={needsSetup}
        envManaged={envManaged}
        sessionMessage={sessionMessage}
        onAuthenticated={handleAuthenticated}
        onBackToWebsite={onExitToPublic}
      />
    );
  }

  const editingEvent: EventSummaryItem | null =
    parsed.screen === 'edit'
      ? dashboard?.events.find((e) => e.eventId === parsed.eventId) || null
      : null;

  return (
    <div
      data-testid="event-portal-shell"
      className="min-h-[100dvh] bg-[#FAF9F5] text-[#0A1B42] flex flex-col pt-safe pb-safe overflow-x-clip"
    >
      {/* Clean Mobile-First Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#073997] text-white border-b border-[#F2CA52]/40 shadow-xs">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigateSubPath(undefined)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            <span className="w-9 h-9 rounded-lg bg-[#FFF033] text-[#0A1B42] flex items-center justify-center shrink-0 shadow-2xs">
              <ScanLine className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#F2CA52] leading-tight">
                BVA Event Portal
              </p>
              <h1 className="text-sm font-extrabold tracking-tight text-white truncate">
                Event QR Attendance
              </h1>
            </div>
          </button>

          <button
            type="button"
            onClick={onExitToPublic}
            className="min-h-[44px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Website</span>
          </button>
        </div>

        {/* Network Offline Banner */}
        {!isOnline && (
          <div
            role="status"
            data-testid="event-portal-offline-banner"
            className="bg-amber-400 text-[#0A1B42] px-4 py-2 text-xs font-extrabold flex items-center justify-center gap-2"
          >
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Connect to internet for scanning — check-ins require an active connection</span>
          </div>
        )}
      </header>

      <main className="flex-1 w-full">
        {parsed.screen === 'dashboard' && (
          <EventPortalDashboard
            organizer={organizer}
            envManaged={envManaged}
            dashboard={dashboard}
            loading={dashboardLoading}
            errorMsg={dashboardError}
            onRefresh={() => void loadDashboard()}
            onCreateEvent={() => onNavigateSubPath('create')}
            onEditEvent={(ev) => onNavigateSubPath(`${ev.eventId}/edit`)}
            onStartScanning={(eventId) => onNavigateSubPath(`${eventId}/scan`)}
            onViewAttendance={(eventId) => onNavigateSubPath(`${eventId}/attendance`)}
            onLogout={() => void handleLogout()}
            onOrganizerUpdated={(updated) => setOrganizer(updated)}
          />
        )}

        {parsed.screen === 'create' && (
          <EventPortalForm
            mode="create"
            onCreatedAndScan={(eventId) => onNavigateSubPath(`${eventId}/scan`)}
            onUpdated={(eventId) => onNavigateSubPath(`${eventId}/attendance`)}
            onBack={() => onNavigateSubPath(undefined)}
          />
        )}

        {parsed.screen === 'edit' && (
          <EventPortalForm
            mode="edit"
            initialEvent={editingEvent}
            onCreatedAndScan={(eventId) => onNavigateSubPath(`${eventId}/scan`)}
            onUpdated={() => onNavigateSubPath(undefined)}
            onBack={() => onNavigateSubPath(undefined)}
          />
        )}

        {parsed.screen === 'scan' && (
          <Suspense
            fallback={
              <div className="max-w-lg mx-auto px-4 py-12 text-center text-sm font-bold text-[#073997]">
                Loading QR Scanner…
              </div>
            }
          >
            <EventMobileQrScanner
              eventId={parsed.eventId}
              isOnline={isOnline}
              onBackToDashboard={() => onNavigateSubPath(undefined)}
              onViewAttendance={(eventId) => onNavigateSubPath(`${eventId}/attendance`)}
            />
          </Suspense>
        )}

        {parsed.screen === 'attendance' && (
          <Suspense
            fallback={
              <div className="max-w-lg mx-auto px-4 py-12 text-center text-sm font-bold text-[#073997]">
                Loading Live Attendance…
              </div>
            }
          >
            <EventLiveAttendanceView
              eventId={parsed.eventId}
              isOnline={isOnline}
              onBackToDashboard={() => onNavigateSubPath(undefined)}
              onOpenScanner={(eventId) => onNavigateSubPath(`${eventId}/scan`)}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
};

export default EventPortalView;
