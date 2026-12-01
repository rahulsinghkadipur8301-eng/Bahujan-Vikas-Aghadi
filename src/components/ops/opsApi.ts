export type OpsLang = 'en' | 'mr';

export type StaffRole =
  | 'system_owner'
  | 'ops_manager'
  | 'ward_coordinator'
  | 'rep_coordinator'
  | 'support_agent'
  | 'security_reviewer'
  | 'tech_operator';

export interface StaffProfile {
  id: number;
  email: string;
  fullName: string;
  role: StaffRole;
  roleLabel: { en: string; mr: string; summaryEn: string };
  permissions: string[];
}

export interface OpsApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  code?: string;
  message?: string;
}

export async function opsFetch<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH';
    token?: string | null;
    body?: Record<string, unknown>;
  }
): Promise<OpsApiResult<T>> {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json'
    };
    if (options?.token) {
      headers.Authorization = `Bearer ${options.token}`;
    }
    if (options?.body) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`/api/ops${path}`, {
      method: options?.method || 'GET',
      headers,
      cache: 'no-store',
      body: options?.body ? JSON.stringify(options.body) : undefined
    });

    const json = (await res.json().catch(() => null)) as
      | (T & { code?: string; message?: string })
      | null;

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        code: json?.code || 'REQUEST_FAILED',
        message: json?.message || `Operation failed (HTTP ${res.status}).`
      };
    }

    return {
      ok: true,
      status: res.status,
      data: (json ?? ({} as T)) as T
    };
  } catch {
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the BVA Membership Operations API.'
    };
  }
}

export function formatIsoDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata'
    }).format(dt);
  } catch {
    return iso;
  }
}
