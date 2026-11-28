import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  buildBvaWhistleModel,
  WhistleModelMetadata
} from '../three/bvaWhistleGeometry';
import {
  BvaWhistleMaterialSet,
  createWhistlePresenceController
} from './WhistleMaterial';
import { NavyBlueWhistleLines } from './NavyBlueWhistleLines';

interface WhistleModelProps {
  whistleGroupRef: React.RefObject<THREE.Group | null>;
  materialsRef: React.MutableRefObject<BvaWhistleMaterialSet | null>;
  bridgeShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
}

/**
 * Single Source of Truth BVA 3D Whistle Assembly:
 * Directly instantiates `buildBvaWhistleModel()` from `src/components/three/bvaWhistleGeometry.ts`
 * so the persistent animated 3D background whistle is 100% identical in geometry, proportions,
 * Dark Yellow (#D4A000) body lacquer, Dark Blue (#0A1B42) fine-line silhouette & drum-cap borders,
 * windway frame, mouthpiece trim, and lanyard ring to the reference whistle displayed in
 * "ELECTORAL MANDATE & PARTY SYMBOL · 3D WHISTLE".
 */
export function buildSharedBvaWhistleInstance(): {
  root: THREE.Group;
  metadata: WhistleModelMetadata;
  materials: BvaWhistleMaterialSet;
} {
  const { root, metadata } = buildBvaWhistleModel();
  const materials = createWhistlePresenceController(root);
  return { root, metadata, materials };
}

/**
 * Diagnostic helper returning all mesh names in a 3D whistle assembly.
 */
export function collectWhistleMeshNames(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      names.push(obj.name);
    }
  });
  return names;
}

export const WhistleModel: React.FC<WhistleModelProps> = ({
  whistleGroupRef,
  materialsRef,
  bridgeShadersRef
}) => {
  const { whistleRoot, materials } = useMemo(() => {
    const built = buildSharedBvaWhistleInstance();
    return { whistleRoot: built.root, materials: built.materials };
  }, []);

  useEffect(() => {
    materialsRef.current = materials;
    return () => {
      materialsRef.current = null;
      const geometries = new Set<THREE.BufferGeometry>();
      whistleRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          geometries.add(obj.geometry);
        }
      });
      geometries.forEach((geo) => geo.dispose());
      materials.dispose();
    };
  }, [whistleRoot, materials, materialsRef]);

  return (
    <group ref={whistleGroupRef} name="BVA_Hero_Whistle_Transform">
      <primitive object={whistleRoot} />
      <NavyBlueWhistleLines bridgeShadersRef={bridgeShadersRef} />
    </group>
  );
};
