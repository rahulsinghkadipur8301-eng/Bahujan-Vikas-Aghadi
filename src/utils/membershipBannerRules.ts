import type { RouteId } from '../data/dossier/types';

export const JOIN_JOURNEY_BANNER_IMAGE_SRC =
  '/assets/aistudio/Join_the_Journey_BVA_Membership_Banner_60340d5a.png';

export const JOIN_JOURNEY_BANNER_DIMENSIONS = {
  width: 1863,
  height: 844
} as const;

/**
 * Exact normalized bounding box (percentage of the 1863x844 banner image)
 * covering the printed yellow "Join BVA" CTA button inside the artwork.
 */
export const JOIN_JOURNEY_BUTTON_HOTSPOT = {
  leftPct: 54.54,
  topPct: 63.03,
  widthPct: 11.76,
  heightPct: 8.41
} as const;

export interface EntranceModalVisibilityInput {
  route: RouteId;
  search: string;
  hash: string;
  dismissed: boolean;
}

/**
 * Determines whether the "Join the Journey" entrance banner modal should appear
 * when the website opens.
 * - Always hidden on internal operational portals ('ops', 'event').
 * - Skipped when dismissed by the user or when deep-linking directly to a specific
 *   membership card (?card=...), the membership section (#bva-membership), or ?autostart=1.
 */
export function shouldShowEntranceMembershipModal({
  route,
  search,
  hash,
  dismissed
}: EntranceModalVisibilityInput): boolean {
  if (dismissed) return false;
  if (route === 'ops' || route === 'event') return false;

  const normalizedSearch = (search || '').trim();
  if (normalizedSearch) {
    const params = new URLSearchParams(
      normalizedSearch.startsWith('?') ? normalizedSearch.slice(1) : normalizedSearch
    );
    if (params.get('autostart') === '1') return false;
    if (params.has('card')) return false;
  }

  const normalizedHash = (hash || '').trim().toLowerCase();
  if (normalizedHash === '#bva-membership' || normalizedHash === '#bva-my-saved-card') {
    return false;
  }

  return true;
}
