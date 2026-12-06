import {
  FIELD_LIMITS,
  MembershipDraftInput,
  PersonalMembershipCardRecord,
  PhotoCropTransform,
  PublicMembershipCardRecord,
  ReferralOwnerType
} from './membershipRules';
import type {
  LocationReferenceBundle,
  WardSuggestionResponse
} from './wardSuggestionRules';
import { apiUrl, resolveApiAssetUrl } from './apiBase';

function normalizeRecordPhotoUrl<T extends { photoDataUrl?: string }>(record: T): T {
  if (!record.photoDataUrl) return record;
  return {
    ...record,
    photoDataUrl: resolveApiAssetUrl(record.photoDataUrl)
  };
}

export interface BackendHealthStatus {
  available: boolean;
  backendConfigured: boolean;
  publicOriginConfigured: boolean;
}

export interface MembershipApiError {
  ok: false;
  status: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface MembershipCreateSuccess {
  ok: true;
  status: number;
  record: PersonalMembershipCardRecord;
  personalAccessToken: string;
}

export interface MembershipPublicLookupSuccess {
  ok: true;
  status: number;
  record: PublicMembershipCardRecord;
}

export interface MembershipMobileLookupSuccess {
  ok: true;
  status: number;
  records: PublicMembershipCardRecord[];
}

export interface MembershipUnlockSuccess {
  ok: true;
  status: number;
  record: PersonalMembershipCardRecord;
  personalAccessToken: string;
}

export function createClientIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bva-reg-${crypto.randomUUID()}`;
  }
  const rand = Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
  return `bva-reg-${Date.now().toString(36)}-${rand}`;
}

export async function checkMembershipBackendHealth(
  signal?: AbortSignal
): Promise<BackendHealthStatus> {
  try {
    const res = await fetch(apiUrl('/api/memberships/health'), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal
    });
    const data = (await res.json().catch(() => null)) as Partial<BackendHealthStatus> | null;
    if (!data) {
      return {
        available: false,
        backendConfigured: false,
        publicOriginConfigured: false
      };
    }
    return {
      available: Boolean(res.ok && data.available),
      backendConfigured: Boolean(data.backendConfigured),
      publicOriginConfigured: Boolean(data.publicOriginConfigured)
    };
  } catch {
    return {
      available: false,
      backendConfigured: false,
      publicOriginConfigured: false
    };
  }
}

export interface VerifiedWardClientOption {
  wardId: string;
  jurisdiction: string;
  wardNumber: number;
  wardNameEn: string;
  wardNameMr: string;
  wardNameHi: string;
  assemblyConstituency: string;
  boundaryVersion: string;
}

export async function fetchVerifiedWards(
  signal?: AbortSignal
): Promise<VerifiedWardClientOption[]> {
  try {
    const res = await fetch(apiUrl('/api/memberships/wards'), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => null)) as {
      wards?: VerifiedWardClientOption[];
    } | null;
    return Array.isArray(data?.wards) ? data.wards : [];
  } catch {
    return [];
  }
}

export async function fetchLocationReferenceBundle(
  signal?: AbortSignal
): Promise<LocationReferenceBundle | null> {
  try {
    const res = await fetch(apiUrl('/api/memberships/locations'), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as LocationReferenceBundle | null;
    if (!data || !Array.isArray(data.jurisdictions) || !Array.isArray(data.towns)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function suggestResidentialWards(
  payload: {
    jurisdictionId?: string;
    townId?: string;
    localityId?: string | null;
    localityText?: string;
    addressText?: string;
    pinCode?: string;
  },
  signal?: AbortSignal
): Promise<WardSuggestionResponse | null> {
  try {
    const res = await fetch(apiUrl('/api/memberships/suggest-wards'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal
    });
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as WardSuggestionResponse | null;
  } catch {
    return null;
  }
}

export interface ClientReferralValidationResponse {
  valid: boolean;
  normalizedCode: string;
  ownerType?: ReferralOwnerType;
  codeFormat?: string;
  messageEn: string;
  messageMr: string;
  messageHi: string;
}

export async function validatePublicReferralCodeClient(
  code: string,
  signal?: AbortSignal
): Promise<ClientReferralValidationResponse> {
  try {
    const res = await fetch(
      apiUrl(`/api/memberships/referrals/validate?code=${encodeURIComponent(code.trim())}`),
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal
      }
    );
    const data = (await res.json().catch(() => null)) as ClientReferralValidationResponse | null;
    if (data && typeof data.valid === 'boolean') {
      return data;
    }
    return {
      valid: false,
      normalizedCode: code.trim().toUpperCase(),
      messageEn: 'Could not validate referral code right now.',
      messageMr: 'संदर्भ कोड पडताळणी सध्या उपलब्ध नाही.',
      messageHi: 'संदर्भ कोड सत्यापन अभी उपलब्ध नहीं है।'
    };
  } catch {
    return {
      valid: false,
      normalizedCode: code.trim().toUpperCase(),
      messageEn: 'Network error while validating referral code.',
      messageMr: 'संदर्भ कोड तपासताना नेटवर्क त्रुटी आली.',
      messageHi: 'संदर्भ कोड जांचते समय नेटवर्क त्रुटि हुई।'
    };
  }
}

export async function createMembershipRecord(
  input: MembershipDraftInput,
  idempotencyKey: string,
  options?: { signal?: AbortSignal; firebaseIdToken?: string | null }
): Promise<MembershipCreateSuccess | MembershipApiError> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Idempotency-Key': idempotencyKey
    };
    if (options?.firebaseIdToken) {
      headers.Authorization = `Bearer ${options.firebaseIdToken}`;
    }

    const res = await fetch(apiUrl('/api/memberships'), {
      method: 'POST',
      headers,
      body: JSON.stringify(input),
      signal: options?.signal
    });
    const payload = (await res.json().catch(() => null)) as {
      record?: PersonalMembershipCardRecord;
      personalAccessToken?: string;
      code?: string;
      message?: string;
      fieldErrors?: Record<string, string>;
    } | null;

    if (!res.ok || !payload?.record) {
      return {
        ok: false,
        status: res.status,
        code: payload?.code || 'REQUEST_FAILED',
        message:
          payload?.message ||
          'Could not save the membership record right now. Please try again.',
        fieldErrors: payload?.fieldErrors
      };
    }

    return {
      ok: true,
      status: res.status,
      record: normalizeRecordPhotoUrl(payload.record),
      personalAccessToken: payload.personalAccessToken || ''
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        code: 'ABORTED',
        message: 'Request cancelled.'
      };
    }
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message:
        'Network error while saving your membership card. Please check your connection and try again.'
    };
  }
}

export async function fetchMembershipRecordByCode(
  code: string,
  signal?: AbortSignal
): Promise<MembershipPublicLookupSuccess | MembershipApiError> {
  try {
    const res = await fetch(apiUrl(`/api/memberships/${encodeURIComponent(code)}`), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal
    });
    const payload = (await res.json().catch(() => null)) as {
      record?: PublicMembershipCardRecord;
      verificationStatus?: 'valid' | 'inactive' | 'revoked' | 'invalid';
      code?: string;
      message?: string;
    } | null;

    if (res.status === 404) {
      return {
        ok: false,
        status: 404,
        code: payload?.code || 'NOT_FOUND',
        message: payload?.message || 'No membership record matches this code.',
        fieldErrors: payload?.verificationStatus
          ? { verificationStatus: payload.verificationStatus }
          : undefined
      };
    }
    if (!res.ok || !payload?.record) {
      return {
        ok: false,
        status: res.status,
        code: payload?.code || 'LOOKUP_ERROR',
        message: payload?.message || 'Service Temporarily Unavailable'
      };
    }

    return {
      ok: true,
      status: res.status,
      record: normalizeRecordPhotoUrl(payload.record)
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        code: 'ABORTED',
        message: 'Lookup superseded.'
      };
    }
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Service Temporarily Unavailable'
    };
  }
}

export async function lookupMembershipRecordsByMobile(
  mobileNumber: string,
  signal?: AbortSignal
): Promise<MembershipMobileLookupSuccess | MembershipApiError> {
  try {
    const res = await fetch(apiUrl('/api/memberships/lookup-mobile'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      cache: 'no-store',
      body: JSON.stringify({ mobileNumber }),
      signal
    });
    const payload = (await res.json().catch(() => null)) as {
      records?: PublicMembershipCardRecord[];
      code?: string;
      message?: string;
    } | null;

    if (res.status === 404) {
      return {
        ok: false,
        status: 404,
        code: payload?.code || 'NOT_FOUND',
        message: payload?.message || 'No saved membership card matches this mobile number.'
      };
    }
    if (!res.ok || !Array.isArray(payload?.records) || payload.records.length === 0) {
      return {
        ok: false,
        status: res.status,
        code: payload?.code || 'LOOKUP_ERROR',
        message: payload?.message || 'Service Temporarily Unavailable'
      };
    }

    return {
      ok: true,
      status: res.status,
      records: payload.records.map((r) => normalizeRecordPhotoUrl(r))
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        code: 'ABORTED',
        message: 'Lookup superseded.'
      };
    }
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Service Temporarily Unavailable'
    };
  }
}

/**
 * Unlocks protected full personal card details (DOB, residential address, full back/PDF export)
 * using either the member's registered 10-digit mobile number or linked Firebase ID token.
 * The returned personalAccessToken is held strictly in JS memory (never localStorage).
 */
export async function unlockPersonalMembershipCard(params: {
  code: string;
  mobileNumber?: string;
  firebaseIdToken?: string | null;
  signal?: AbortSignal;
}): Promise<MembershipUnlockSuccess | MembershipApiError> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };
    if (params.firebaseIdToken) {
      headers.Authorization = `Bearer ${params.firebaseIdToken}`;
    }

    const res = await fetch(apiUrl(`/api/memberships/${encodeURIComponent(params.code)}/unlock`), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        mobileNumber: params.mobileNumber || ''
      }),
      signal: params.signal
    });
    const payload = (await res.json().catch(() => null)) as {
      record?: PersonalMembershipCardRecord;
      personalAccessToken?: string;
      code?: string;
      message?: string;
    } | null;

    if (!res.ok || !payload?.record) {
      return {
        ok: false,
        status: res.status,
        code: payload?.code || 'UNLOCK_FAILED',
        message:
          payload?.message ||
          'Verification did not match the registered member details.'
      };
    }

    return {
      ok: true,
      status: res.status,
      record: normalizeRecordPhotoUrl(payload.record),
      personalAccessToken: payload.personalAccessToken || ''
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        code: 'ABORTED',
        message: 'Request cancelled.'
      };
    }
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Service Temporarily Unavailable'
    };
  }
}

const ALLOWED_UPLOAD_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface LoadedSourcePhoto {
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

export async function validateAndLoadPhotoFile(
  file: File
): Promise<
  { ok: true; loaded: LoadedSourcePhoto } | { ok: false; errorKey: 'type' | 'size' | 'decode' }
> {
  if (!ALLOWED_UPLOAD_MIMES.has(file.type)) {
    return { ok: false, errorKey: 'type' };
  }
  if (file.size <= 0 || file.size > FIELD_LIMITS.maxUploadSourceBytes) {
    return { ok: false, errorKey: 'size' };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth < 40 || img.naturalHeight < 40) {
          reject(new Error('Image too small'));
          return;
        }
        resolve({ w: img.naturalWidth, h: img.naturalHeight });
      };
      img.onerror = () => reject(new Error('Decode failed'));
      img.src = objectUrl;
    });
    return {
      ok: true,
      loaded: {
        objectUrl,
        naturalWidth: dims.w,
        naturalHeight: dims.h
      }
    };
  } catch {
    URL.revokeObjectURL(objectUrl);
    return { ok: false, errorKey: 'decode' };
  }
}

/**
 * Renders the user's selected portrait with pan/zoom fitting onto a clean metadata-free
 * 480x540 JPEG canvas (preserving natural orientation and facial proportions).
 */
export async function renderFittedPortraitDataUrl(
  objectUrl: string,
  crop: PhotoCropTransform
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unable to read portrait image'));
    el.src = objectUrl;
  });

  const targetW = 480;
  const targetH = 540;
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);

  const imgAspect = img.naturalWidth / img.naturalHeight;
  const targetAspect = targetW / targetH;
  let baseW = targetW;
  let baseH = targetH;
  if (imgAspect > targetAspect) {
    baseH = targetH;
    baseW = targetH * imgAspect;
  } else {
    baseW = targetW;
    baseH = targetW / imgAspect;
  }

  const zoom = Math.min(2.4, Math.max(1, crop.zoom));
  const drawW = baseW * zoom;
  const drawH = baseH * zoom;

  const maxShiftX = Math.max(0, (drawW - targetW) / 2);
  const maxShiftY = Math.max(0, (drawH - targetH) / 2);
  const shiftX = (Math.max(-50, Math.min(50, crop.offsetX)) / 50) * maxShiftX;
  const shiftY = (Math.max(-50, Math.min(50, crop.offsetY)) / 50) * maxShiftY;

  const defaultTop = -(drawH - targetH) * 0.35;
  const clampedTop = Math.min(0, Math.max(targetH - drawH, defaultTop + shiftY));
  const clampedLeft = Math.min(0, Math.max(targetW - drawW, (targetW - drawW) / 2 + shiftX));

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, clampedLeft, clampedTop, drawW, drawH);

  let quality = 0.88;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length * 0.75 > FIELD_LIMITS.maxPhotoBytes && quality > 0.55) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

/**
 * Converts a membership card portrait URL (e.g. /api/memberships/BVA-XXXXX/photo) into a compact
 * offline-safe JPEG data URL (~25–45 KB) so a pinned/saved card displays its photo cleanly in
 * complete offline / Airplane mode with zero network requests.
 */
export async function inlinePhotoForOfflineStorage(photoUrl: string): Promise<string | null> {
  if (!photoUrl || typeof window === 'undefined') return null;
  if (photoUrl.startsWith('data:image/')) {
    return photoUrl.length <= 240_000 ? photoUrl : null;
  }

  try {
    const res = await fetch(photoUrl, { credentials: 'same-origin' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;

    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl;
      });
      const maxW = 320;
      const maxH = 360;
      const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth), maxH / Math.max(1, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', 0.82);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

