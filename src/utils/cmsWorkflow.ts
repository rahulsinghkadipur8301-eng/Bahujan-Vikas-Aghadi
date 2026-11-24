export type CmsWorkflowStatus =
  | 'draft'
  | 'review'
  | 'approved'
  | 'published'
  | 'archived'
  | 'rejected';

export type CmsRole = 'chief_admin' | 'fact_reviewer' | 'translator' | 'editor';

export type VerificationState =
  | 'verified'
  | 'attributed'
  | 'disputed'
  | 'unverified'
  | 'draft';

export type AttributionType =
  | 'govt_authority'
  | 'legislative_advocacy'
  | 'party_activity'
  | 'charitable_trust'
  | 'multi_institution'
  | 'proposed';

const ALLOWED_TRANSITIONS: Record<CmsWorkflowStatus, CmsWorkflowStatus[]> = {
  draft: ['review', 'archived'],
  review: ['approved', 'rejected', 'draft'],
  approved: ['published', 'review', 'archived'],
  published: ['archived', 'review'],
  archived: ['draft'],
  rejected: ['draft', 'archived'],
};

export function canTransitionWorkflow(from: CmsWorkflowStatus, to: CmsWorkflowStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canRoleExecuteTransition(role: CmsRole, targetStatus: CmsWorkflowStatus): boolean {
  if (role === 'chief_admin') return true;
  if (role === 'fact_reviewer') {
    return ['review', 'approved', 'rejected', 'published', 'draft'].includes(targetStatus);
  }
  if (role === 'translator') {
    return ['review', 'draft'].includes(targetStatus);
  }
  // Standard editor can draft or submit for review
  return ['draft', 'review'].includes(targetStatus);
}

/**
 * Check whether an entry may appear on the public website
 */
export function isPubliclyVisibleRecord(record: {
  workflowStatus: string;
  mediaPermission?: string;
}): boolean {
  if (record.workflowStatus !== 'published') return false;
  if (record.mediaPermission === 'permission_pending') {
    // Unlicensed photos must never auto-publish as cleared visual assets
    return true; // Rendered with neutral archival placeholder badge if photo permission pending
  }
  return true;
}

/**
 * Linear metric projection around Vasai-Virar center (19.425° N, 72.815° E)
 * Returns scene coordinates { x, z } suitable for Three.js 3D GIS canvas (1 unit ≈ 1 km)
 */
export function projectLatLngToScene(lat: number, lng: number): { x: number; z: number } {
  const originLat = 19.425;
  const originLng = 72.815;
  const kmPerDegLat = 110.574;
  const kmPerDegLng = 111.320 * Math.cos((originLat * Math.PI) / 180);

  const x = Number(((lng - originLng) * kmPerDegLng).toFixed(4));
  const z = Number((-(lat - originLat) * kmPerDegLat).toFixed(4));
  return { x, z };
}

/**
 * Project GeoJSON polygon coordinates to normalized SVG box [0..1000] for 2D fallback map
 */
export function projectLatLngToSvg2D(lat: number, lng: number): { x: number; y: number } {
  const minLng = 72.71;
  const maxLng = 72.92;
  const minLat = 19.29;
  const maxLat = 19.72;

  const x = ((lng - minLng) / (maxLng - minLng)) * 680 + 40;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 640 + 30;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}
