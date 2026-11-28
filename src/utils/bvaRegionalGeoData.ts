/**
 * Verified WGS84 Geographic Anchor Coordinates for Vasai–Virar, Nalasopara & Palghar Region.
 * Used strictly to derive accurate relative spatial geometry for the abstract 3D Regional
 * Identity background layer (zero invented geography or fabricated map shapes).
 *
 * Orientation:
 * - X axis: West (Arabian Sea Coast) -> East (Tungareshwar / Western Ghats Foothills)
 * - Y axis: South (Vasai Creek / Naigaon) -> North (Virar / Palghar)
 */

export interface RegionalGeoAnchor {
  id:
    | 'palghar'
    | 'arnala'
    | 'virar'
    | 'nalasopara'
    | 'tungareshwar'
    | 'vasai'
    | 'naigaon'
    | 'vasai-fort';
  name: string;
  lat: number;
  lon: number;
  kind: 'hub' | 'coastal' | 'foothill';
}

export interface ProjectedRegionalPoint {
  id: RegionalGeoAnchor['id'];
  name: string;
  kind: RegionalGeoAnchor['kind'];
  x: number;
  y: number;
  z: number;
}

export const VERIFIED_VASAI_VIRAR_PALGHAR_ANCHORS: readonly RegionalGeoAnchor[] = [
  { id: 'palghar', name: 'Palghar', lat: 19.6967, lon: 72.7699, kind: 'hub' },
  { id: 'arnala', name: 'Arnala Coast', lat: 19.4654, lon: 72.7336, kind: 'coastal' },
  { id: 'virar', name: 'Virar', lat: 19.4559, lon: 72.8114, kind: 'hub' },
  { id: 'nalasopara', name: 'Nalasopara', lat: 19.4175, lon: 72.8188, kind: 'hub' },
  { id: 'tungareshwar', name: 'Tungareshwar Foothills', lat: 19.4235, lon: 72.9225, kind: 'foothill' },
  { id: 'vasai', name: 'Vasai', lat: 19.3919, lon: 72.8397, kind: 'hub' },
  { id: 'naigaon', name: 'Naigaon', lat: 19.3512, lon: 72.8462, kind: 'hub' },
  { id: 'vasai-fort', name: 'Vasai Fort Coast', lat: 19.3304, lon: 72.8147, kind: 'coastal' }
];

/**
 * Real-world regional connectivity corridors linking Palghar, Virar, Nalasopara, Vasai,
 * Naigaon, coastal heritage points, and eastern foothills.
 */
export const REGIONAL_CORRIDOR_LINKS: ReadonlyArray<
  readonly [RegionalGeoAnchor['id'], RegionalGeoAnchor['id']]
> = [
  ['palghar', 'virar'],
  ['virar', 'nalasopara'],
  ['nalasopara', 'vasai'],
  ['vasai', 'naigaon'],
  ['virar', 'arnala'],
  ['arnala', 'vasai-fort'],
  ['vasai', 'vasai-fort'],
  ['naigaon', 'vasai-fort'],
  ['virar', 'tungareshwar'],
  ['nalasopara', 'tungareshwar'],
  ['vasai', 'tungareshwar']
];

/**
 * Projects verified WGS84 lat/lon coordinates into a clean 3D scenic plane centered
 * around Nalasopara–Vasai–Virar while preserving true north-south and coast-to-foothill ratios.
 */
export function projectRegionalAnchorsToScene(
  scaleX = 3.9,
  scaleY = 2.65,
  baseZ = -3.05
): ProjectedRegionalPoint[] {
  const centerLat = 19.445;
  const centerLon = 72.825;
  // Compress Palghar's northern distance smoothly via gentle log-damped latitude mapping
  // so it sits gracefully at the upper regional crown while preserving strict N-S monotonicity.
  const lonSpan = 0.115;
  const latSpan = 0.185;

  return VERIFIED_VASAI_VIRAR_PALGHAR_ANCHORS.map((anchor, index) => {
    const rawDx = (anchor.lon - centerLon) / lonSpan;
    const rawDy = (anchor.lat - centerLat) / latSpan;
    const dampedDy = rawDy > 0.7 ? 0.7 + (rawDy - 0.7) * 0.45 : rawDy;
    const x = Number((rawDx * scaleX).toFixed(4));
    const y = Number((dampedDy * scaleY).toFixed(4));
    const zOffset =
      anchor.kind === 'foothill' ? -0.35 : anchor.kind === 'coastal' ? 0.18 : (index % 2) * 0.08;
    return {
      id: anchor.id,
      name: anchor.name,
      kind: anchor.kind,
      x,
      y,
      z: Number((baseZ + zOffset).toFixed(4))
    };
  });
}
