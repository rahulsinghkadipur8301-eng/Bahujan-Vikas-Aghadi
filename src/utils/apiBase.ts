/**
 * Shared frontend API URL resolver.
 *
 * - Default (Vercel production & local AI Studio full-stack): empty base -> same-origin `/api/...`.
 *   On Vercel, `/api/*` transparently proxies server-side to the shared Google Cloud Run API.
 * - Optional authorized integration mode (AI Studio / staging): set `VITE_API_BASE_URL`
 *   to an explicit HTTPS Cloud Run API origin (e.g. `https://bva-api-xxxx.a.run.app`)
 *   to send requests directly to that backend over strict allowlisted CORS.
 */
function readConfiguredApiBase(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''
      : '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

export const CONFIGURED_API_BASE_URL = readConfiguredApiBase();

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return CONFIGURED_API_BASE_URL ? `${CONFIGURED_API_BASE_URL}${normalizedPath}` : normalizedPath;
}

export function resolveApiAssetUrl(url: string | undefined | null): string {
  if (!url) return '';
  if (url.startsWith('/api/') && CONFIGURED_API_BASE_URL) {
    return `${CONFIGURED_API_BASE_URL}${url}`;
  }
  return url;
}
