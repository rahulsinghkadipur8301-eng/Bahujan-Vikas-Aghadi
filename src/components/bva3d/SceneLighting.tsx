import React, { useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface SceneLightingProps {
  keyLightRef: React.RefObject<THREE.DirectionalLight | null>;
  rimLightRef: React.RefObject<THREE.DirectionalLight | null>;
}

/**
 * Exact Studio PBR Lighting Rig matching `Whistle3DCanvas.tsx` (Electoral Mandate & Party Symbol):
 * - Procedural RoomEnvironment PMREM for satin Dark Yellow (#D4A000) & Dark Blue (#0A1B42) contrast
 * - Balanced hemisphere, warm key, cool fill, golden rim, and back fill directional lights
 */
export const SceneLighting: React.FC<SceneLightingProps> = ({ keyLightRef, rimLightRef }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return (
    <>
      <hemisphereLight args={['#FFFFFF', '#162B5C', 0.95]} />
      <directionalLight
        ref={keyLightRef}
        position={[5.4, 6.2, 6.8]}
        intensity={2.05}
        color="#FFFDF2"
      />
      <directionalLight position={[-5.6, 2.2, 4.4]} intensity={1.15} color="#DBEAFE" />
      <directionalLight
        ref={rimLightRef}
        position={[-3.2, 4.0, -6.2]}
        intensity={1.35}
        color="#FFF033"
      />
      <directionalLight position={[3.5, 2.5, -6.5]} intensity={1.25} color="#FFFBE6" />
    </>
  );
};
