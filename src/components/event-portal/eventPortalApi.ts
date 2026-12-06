import { apiUrl } from '../../utils/apiBase';

export interface EventOrganizerProfile {
  username: string;
  displayName: string;
  role: 'event_organizer';
}

export interface EventAuthStatusResponse {
  authenticated: boolean;
  needsSetup: boolean;
  envManaged: boolean;
  organizer?: EventOrganizerProfile;
}

export interface EventSummaryItem {
  eventId: string;
  title: string;
  purpose: string;
  venue: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  startAt: string;
  endAt: string;
  startAtIst: string;
  endAtIst: string;
  status: string;
  organizerName: string;
  uniqueCheckedIn: number;
  duplicateAttempts: number;
  failedScans: number;
  totalScans: number;
  latestCheckedInAtIst: string | null;
}

export interface EventDashboardResponse {
  activeEvent: EventSummaryItem | null;
  totalAttendanceAllEvents: number;
  events: EventSummaryItem[];
  refreshedAt: string;
  refreshedAtIst: string;
}

export interface EventSuppressedBucket {
  key: string;
  label: string;
  count: number | null;
  displayCount: string;
  percentage: number | null;
  displayPercentage: string;
  suppressed: boolean;
}

export interface EventLiveResponse {
  event: {
    eventId: string;
    title: string;
    purpose: string;
    venue: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    startAt: string;
    endAt: string;
    startAtIst: string;
    endAtIst: string;
    status: string;
    organizerName: string;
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
  demographics: {
    suppressionThreshold: number;
    zeroAttendanceMotherTonguesExcluded: boolean;
    privacyNotice: string;
    totalUniqueAttendees: number;
    maleDisplay: string;
    femaleDisplay: string;
    otherOrNotProvidedDisplay: string;
    byGender: EventSuppressedBucket[];
    byMotherTongue: EventSuppressedBucket[];
  };
  recentCheckIns: Array<{
    id: number;
    membershipCode: string;
    fullName: string;
    wardId: string;
    locality: string;
    checkinMethod: string;
    checkedInAt: string;
    checkedInAtIst: string;
  }>;
  recentScans: Array<{
    id: number;
    membershipCodeRef: string;
    scanOutcome: string;
    scannedAt: string;
    scannedAtIst: string;
  }>;
  refreshedAt: string;
  refreshedAtIst: string;
}

export interface EventCheckInResponse {
  outcome: 'checked_in' | 'duplicate' | 'invalid' | 'revoked' | 'inactive' | 'event_closed';
  membershipCode?: string;
  statusLabel: string;
  message: string;
  attendanceId?: number;
  checkedInAt?: string;
  checkedInAtIst?: string;
  originalCheckedInAt?: string | null;
  originalCheckedInAtIst?: string | null;
  totalAttendance: number;
  idempotentReplay?: boolean;
  member?: {
    membershipCode: string;
    fullName: string;
    wardId: string | null;
    locality: string;
  };
}

export class EventPortalApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly isNetworkError: boolean;
  public readonly isAuthExpired: boolean;

  constructor(params: {
    message: string;
    status: number;
    code?: string;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'EventPortalApiError';
    this.status = params.status;
    this.code = params.code || 'REQUEST_FAILED';
    this.isNetworkError = Boolean(params.isNetworkError);
    this.isAuthExpired = params.status === 401;
  }
}

// Held strictly in JS memory — never persisted to localStorage or sessionStorage!
let inMemoryBearerToken: string | null = null;
let authExpiredListener: (() => void) | null = null;

export function setEventPortalToken(token: string | null): void {
  inMemoryBearerToken = token;
}

export function onEventPortalAuthExpired(cb: (() => void) | null): void {
  authExpiredListener = cb;
}

export function createClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `chk_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `chk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      credentials: 'include',
      signal: controller.signal
    });
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    throw new EventPortalApiError({
      message: isAbort
        ? 'Request timed out. Please check your mobile internet connection and retry.'
        : 'Network connection interrupted. Please check your internet and retry.',
      status: 0,
      code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      isNetworkError: true
    });
  } finally {
    window.clearTimeout(timer);
  }
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'BVA-Event-Portal',
    ...(extra || {})
  };
  if (inMemoryBearerToken) {
    headers.Authorization = `Bearer ${inMemoryBearerToken}`;
  }
  return headers;
}

async function requestJson<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH';
    body?: Record<string, unknown>;
    timeoutMs?: number;
    notifyOn401?: boolean;
  }
): Promise<T> {
  const method = options?.method || 'GET';
  const headers = buildHeaders(options?.body ? { 'Content-Type': 'application/json' } : undefined);
  const res = await fetchWithTimeout(
    apiUrl(`/api/event-portal${path}`),
    {
      method,
      headers,
      body: options?.body ? JSON.stringify(options.body) : undefined
    },
    options?.timeoutMs ?? 12000
  );

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (!res.ok) {
    if (res.status === 401 && options?.notifyOn401 !== false) {
      inMemoryBearerToken = null;
      authExpiredListener?.();
    }
    throw new EventPortalApiError({
      message:
        typeof data.message === 'string' && data.message
          ? data.message
          : `Request failed (${res.status}). Please try again.`,
      status: res.status,
      code: typeof data.code === 'string' ? data.code : 'HTTP_ERROR',
      isNetworkError: res.status >= 502 || res.status === 503 || res.status === 504
    });
  }

  return data as T;
}

export async function fetchEventAuthStatus(): Promise<EventAuthStatusResponse> {
  return requestJson<EventAuthStatusResponse>('/auth/status', { notifyOn401: false });
}

export async function setupFirstEventOrganizer(payload: {
  username: string;
  password: string;
  displayName?: string;
}): Promise<{
  authenticated: boolean;
  token: string;
  organizer: EventOrganizerProfile;
}> {
  const res = await requestJson<{
    authenticated: boolean;
    token: string;
    organizer: EventOrganizerProfile;
  }>('/auth/setup', {
    method: 'POST',
    body: payload,
    notifyOn401: false
  });
  if (res.token) setEventPortalToken(res.token);
  return res;
}

export async function loginEventOrganizer(payload: {
  username: string;
  password: string;
}): Promise<{
  authenticated: boolean;
  token: string;
  envManaged?: boolean;
  organizer: EventOrganizerProfile;
}> {
  const res = await requestJson<{
    authenticated: boolean;
    token: string;
    envManaged?: boolean;
    organizer: EventOrganizerProfile;
  }>('/auth/login', {
    method: 'POST',
    body: payload,
    notifyOn401: false
  });
  if (res.token) setEventPortalToken(res.token);
  return res;
}

export async function logoutEventOrganizer(): Promise<void> {
  try {
    await requestJson('/auth/logout', { method: 'POST', notifyOn401: false });
  } finally {
    setEventPortalToken(null);
  }
}

export async function rotateEventCredentials(payload: {
  currentPassword: string;
  newPassword: string;
  newUsername?: string;
}): Promise<{
  rotated: boolean;
  token: string;
  organizer: EventOrganizerProfile;
}> {
  const res = await requestJson<{
    rotated: boolean;
    token: string;
    organizer: EventOrganizerProfile;
  }>('/auth/rotate-credentials', {
    method: 'POST',
    body: payload
  });
  if (res.token) setEventPortalToken(res.token);
  return res;
}

export async function fetchEventDashboard(): Promise<EventDashboardResponse> {
  return requestJson<EventDashboardResponse>('/events');
}

export async function createPortalEvent(payload: {
  title: string;
  purpose: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
}): Promise<{ eventId: string; status: string }> {
  return requestJson<{ eventId: string; status: string }>('/events', {
    method: 'POST',
    body: payload
  });
}

export async function updatePortalEvent(
  eventId: string,
  payload: Partial<{
    title: string;
    purpose: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    venue: string;
    status: string;
  }>
): Promise<{ updated: boolean; eventId: string; status: string }> {
  return requestJson<{ updated: boolean; eventId: string; status: string }>(
    `/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      body: payload
    }
  );
}

export async function fetchEventLiveStats(eventId: string): Promise<EventLiveResponse> {
  return requestJson<EventLiveResponse>(`/events/${encodeURIComponent(eventId)}/live`);
}

/**
 * Submits a QR/manual attendance check-in with an idempotent clientRequestId.
 * Automatically retries ONCE on transient network interruption using the exact same
 * clientRequestId so retries never double-count. Never fakes attendance on failure!
 */
export async function submitEventCheckIn(
  eventId: string,
  payload: {
    qrOrCode: string;
    checkinMethod: 'qr_scan' | 'manual_code';
    clientRequestId: string;
  }
): Promise<EventCheckInResponse> {
  const attempt = () =>
    requestJson<EventCheckInResponse>(`/events/${encodeURIComponent(eventId)}/check-in`, {
      method: 'POST',
      body: payload,
      timeoutMs: 9000
    });

  try {
    return await attempt();
  } catch (err) {
    if (err instanceof EventPortalApiError && err.isNetworkError && navigator.onLine) {
      await new Promise((r) => window.setTimeout(r, 450));
      return await attempt();
    }
    throw err;
  }
}

/**
 * Downloads an Excel (.xlsx), PDF (.pdf), or CSV (.csv) event report cleanly
 * on iOS Safari, Android Chrome, and desktop browsers.
 */
export async function downloadEventReport(
  eventId: string,
  format: 'xlsx' | 'pdf' | 'csv'
): Promise<{ filename: string }> {
  const res = await fetchWithTimeout(
    apiUrl(`/api/event-portal/events/${encodeURIComponent(eventId)}/export`),
    {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ format })
    },
    25000
  );

  if (!res.ok) {
    if (res.status === 401) {
      inMemoryBearerToken = null;
      authExpiredListener?.();
    }
    let message = 'Unable to download event report right now.';
    try {
      const json = (await res.json()) as { message?: string };
      if (json.message) message = json.message;
    } catch {
      // ignore
    }
    throw new EventPortalApiError({ message, status: res.status });
  }

  const disposition = res.headers.get('Content-Disposition') || '';
  const match = /filename="([^"]+)"/i.exec(disposition);
  const filename = match?.[1] || `bva-event-${eventId}.${format}`;

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // Delay revocation cleanly so iOS Safari finishes reading the blob stream
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  }

  return { filename };
}
