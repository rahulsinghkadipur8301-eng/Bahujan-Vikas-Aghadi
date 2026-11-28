import * as THREE from 'three';
import {
  WHISTLE_BLUE_BORDER_HEX,
  WHISTLE_DARK_YELLOW_HEX
} from '../three/bvaWhistleGeometry';

/**
 * Single Source of Truth BVA 3D Whistle Palette — directly inherited from
 * `src/components/three/bvaWhistleGeometry.ts` (ELECTORAL MANDATE & PARTY SYMBOL · 3D WHISTLE):
 * - Body: Rich Dark Yellow (#D4A000)
 * - Fine-Line Borders: Crisp Dark Blue (#0A1B42)
 */
export const BVA_WHISTLE_GOLD_HEX = WHISTLE_DARK_YELLOW_HEX;
export const BVA_DEEP_NAVY_HEX = WHISTLE_BLUE_BORDER_HEX;
export const BVA_ROYAL_BLUE_HEX = '#073997';

export interface BvaWhistleMaterialSet {
  /** All unique materials collected directly from the single-source `buildBvaWhistleModel()` root */
  materials: THREE.Material[];
  /** Primary dark-yellow body material from the canonical whistle */
  primaryBodyMaterial: THREE.MeshPhysicalMaterial | null;
  /** Fine-line dark-blue border material from the canonical whistle */
  primaryBorderMaterial: THREE.MeshPhysicalMaterial | null;
  /** Smoothly modulates opacity across scroll chapters while staying strictly opaque at high presence */
  applyPresence: (presenceOpacity: number) => void;
  /** Clean GPU material disposal */
  dispose: () => void;
}

/**
 * Wraps the exact materials created by `buildBvaWhistleModel()` (single source of truth)
 * without altering their color, roughness, metalness, clearcoat, or geometry.
 * Enables smooth depth-recession opacity modulation during scroll while guaranteeing
 * a crisp opaque pass (`transparent: false, depthWrite: true`) whenever presence >= 0.85.
 */
export function createWhistlePresenceController(root: THREE.Object3D): BvaWhistleMaterialSet {
  const uniqueMaterials = new Set<THREE.Material>();
  let primaryBodyMaterial: THREE.MeshPhysicalMaterial | null = null;
  let primaryBorderMaterial: THREE.MeshPhysicalMaterial | null = null;

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        const mat = mats[i];
        uniqueMaterials.add(mat);
        if (
          obj.name === 'Whistle_MainDarkYellowBody' &&
          mat instanceof THREE.MeshPhysicalMaterial
        ) {
          primaryBodyMaterial = mat;
        }
        if (
          obj.name === 'Whistle_FrontBlueOutline' &&
          mat instanceof THREE.MeshPhysicalMaterial
        ) {
          primaryBorderMaterial = mat;
        }
      }
    }
  });

  const materials = Array.from(uniqueMaterials);

  const applyPresence = (presenceOpacity: number) => {
    const clamped = THREE.MathUtils.clamp(presenceOpacity, 0, 1);
    const targetOpacity = clamped >= 0.85 ? 1.0 : 0.56 + clamped * 0.48;
    const needsTransparent = targetOpacity < 0.99;

    for (let i = 0; i < materials.length; i++) {
      const mat = materials[i];
      if (mat.transparent !== needsTransparent) {
        mat.transparent = needsTransparent;
        mat.needsUpdate = true;
      }
      mat.opacity = targetOpacity;
      mat.depthWrite = true;
    }
  };

  const dispose = () => {
    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
  };

  return {
    materials,
    primaryBodyMaterial,
    primaryBorderMaterial,
    applyPresence,
    dispose
  };
}
