import { apiUrl } from '../../utils/apiBase';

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
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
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

    const res = await fetch(apiUrl(`/api/ops${path}`), {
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

export async function opsDownloadFile(
  path: string,
  options: {
    token: string;
    body?: Record<string, unknown>;
    fallbackFilename: string;
  }
): Promise<{ ok: boolean; exportId?: string; message?: string }> {
  try {
    const res = await fetch(apiUrl(`/api/ops${path}`), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.token}`,
        'Content-Type': 'application/json'
      },
      cache: 'no-store',
      body: JSON.stringify(options.body || {})
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as { message?: string } | null;
      return {
        ok: false,
        message: errJson?.message || `Export failed (HTTP ${res.status}).`
      };
    }

    const blob = await res.blob();
    const disposition = res.headers.get('content-disposition') || '';
    const match = /filename="([^"]+)"/.exec(disposition);
    const filename = match ? match[1] : options.fallbackFilename;
    const exportId = res.headers.get('x-bva-export-id') || undefined;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);

    return { ok: true, exportId };
  } catch {
    return {
      ok: false,
      message: 'Unable to download export file. Please check your connection and try again.'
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
