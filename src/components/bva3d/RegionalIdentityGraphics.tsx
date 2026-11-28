import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  projectRegionalAnchorsToScene,
  REGIONAL_CORRIDOR_LINKS
} from '../../utils/bvaRegionalGeoData';

interface RegionalIdentityGraphicsProps {
  contourCount: number;
  contourGroupRef: React.RefObject<THREE.Group | null>;
  contourShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  regionalCorridorShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  regionalMarkerMatsRef: React.MutableRefObject<THREE.MeshBasicMaterial[]>;
}

const CONTOUR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uScroll;
  uniform float uPhase;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Gentle Arabian Sea coastal swell & Tungareshwar foothill contour undulation
    pos.y += sin(uv.x * 6.8 + uTime * 0.42 + uPhase) * 0.07;
    pos.z += cos(uv.x * 4.8 - uTime * 0.34 + uScroll * 3.2 + uPhase) * 0.045;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const CONTOUR_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform float uPhase;

  void main() {
    float endFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    float travel = 0.56 + 0.44 * sin(vUv.x * 15.0 - uTime * 0.85 + uPhase);
    float alpha = endFade * travel * uOpacity * 0.48;
    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.48));
  }
`;

const CORRIDOR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CORRIDOR_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPhase;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    float endFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float travel = 0.45 + 0.55 * sin(vUv.x * 14.0 - uTime * 1.4 + uPhase);
    float pulse = smoothstep(0.68, 0.98, travel);
    vec3 col = mix(uColorA, uColorB, pulse);
    float alpha = endFade * (0.24 + pulse * 0.42) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.52));
  }
`;

/**
 * Vasai–Virar, Nalasopara & Palghar Regional Identity Layer:
 * - Abstract geospatial constellation derived strictly from verified WGS84 coordinates
 *   (Palghar, Virar, Arnala Coast, Nalasopara, Tungareshwar Foothills, Vasai, Naigaon, Vasai Fort)
 * - Subtle coastal & topographic contour curves representing the Arabian Sea shoreline & foothills
 * - Connected regional connectivity paths & refined concentric location markers
 */
export const RegionalIdentityGraphics: React.FC<RegionalIdentityGraphicsProps> = ({
  contourCount,
  contourGroupRef,
  contourShadersRef,
  regionalCorridorShadersRef,
  regionalMarkerMatsRef
}) => {
  const { contours, corridors, markers, coreGeo, ringGeo, navyMarkerMat, goldMarkerMat } =
    useMemo(() => {
      // 1. Subtle Coastal & Topographic Contour Lines
      const builtContours: Array<{
        id: string;
        geo: THREE.TubeGeometry;
        mat: THREE.ShaderMaterial;
      }> = [];
      const safeContours = Math.max(contourCount, 0);
      for (let c = 0; c < safeContours; c++) {
        const ratio = safeContours > 1 ? c / (safeContours - 1) : 0.5;
        const baseY = -2.25 + ratio * 4.4;
        const zDepth = -3.2 - (c % 3) * 0.34;
        const pts: THREE.Vector3[] = [];
        const steps = 10;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const x = THREE.MathUtils.lerp(-8.8, 8.8, t);
          const ridge =
            Math.sin(t * Math.PI * 2.2 + c * 0.55) * 0.52 +
            Math.cos(t * Math.PI * 3.6 - c * 0.32) * 0.21;
          pts.push(new THREE.Vector3(x, baseY + ridge, zDepth + Math.sin(t * Math.PI + c) * 0.25));
        }
        const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
        const geo = new THREE.TubeGeometry(curve, 68, c % 2 === 0 ? 0.013 : 0.0095, 5, false);
        const isGold = c % 3 === 1;
        const mat = new THREE.ShaderMaterial({
          vertexShader: CONTOUR_VERTEX,
          fragmentShader: CONTOUR_FRAGMENT,
          uniforms: {
            uTime: { value: 0 },
            uScroll: { value: 0 },
            uOpacity: { value: 0.38 },
            uPhase: { value: c * 0.85 },
            uColor: { value: new THREE.Color(isGold ? '#C49A16' : '#10285D') }
          },
          transparent: true,
          depthWrite: false
        });
        builtContours.push({ id: `bva-contour-${c}`, geo, mat });
      }

      // 2. Verified Regional Location Nodes (Palghar -> Virar -> Nalasopara -> Vasai -> Naigaon & Coast)
      const projected = projectRegionalAnchorsToScene(3.85, 2.55, -2.95);
      const pointMap = new Map(projected.map((p) => [p.id, p]));

      const builtCorridors: Array<{
        id: string;
        geo: THREE.TubeGeometry;
        mat: THREE.ShaderMaterial;
      }> = [];

      REGIONAL_CORRIDOR_LINKS.forEach(([fromId, toId], idx) => {
        const a = pointMap.get(fromId);
        const b = pointMap.get(toId);
        if (!a || !b) return;
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;
        const midZ = (a.z + b.z) * 0.5 + (idx % 2 === 0 ? 0.14 : -0.1);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(a.x, a.y, a.z),
          new THREE.Vector3(midX, midY, midZ),
          new THREE.Vector3(b.x, b.y, b.z)
        ]);
        const isPrimaryRail = idx < 4; // Palghar-Virar-Nalasopara-Vasai-Naigaon spine
        const geo = new THREE.TubeGeometry(curve, 24, isPrimaryRail ? 0.015 : 0.01, 5, false);
        const mat = new THREE.ShaderMaterial({
          vertexShader: CORRIDOR_VERTEX,
          fragmentShader: CORRIDOR_FRAGMENT,
          uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: 0.55 },
            uPhase: { value: idx * 0.72 },
            uColorA: { value: new THREE.Color(isPrimaryRail ? '#10285D' : '#073997') },
            uColorB: { value: new THREE.Color('#C49A16') }
          },
          transparent: true,
          depthWrite: false
        });
        builtCorridors.push({ id: `regional-corridor-${fromId}-${toId}`, geo, mat });
      });

      const cGeo = new THREE.OctahedronGeometry(0.036, 0);
      const rGeo = new THREE.RingGeometry(0.058, 0.072, 4);
      const nMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#0A1B42'),
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const gMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#D4A000'),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      return {
        contours: builtContours,
        corridors: builtCorridors,
        markers: projected,
        coreGeo: cGeo,
        ringGeo: rGeo,
        navyMarkerMat: nMat,
        goldMarkerMat: gMat
      };
    }, [contourCount]);

  useEffect(() => {
    contourShadersRef.current = contours.map((c) => c.mat);
    regionalCorridorShadersRef.current = corridors.map((c) => c.mat);
    regionalMarkerMatsRef.current = [navyMarkerMat, goldMarkerMat];
    return () => {
      contourShadersRef.current = [];
      regionalCorridorShadersRef.current = [];
      regionalMarkerMatsRef.current = [];
      contours.forEach((c) => {
        c.geo.dispose();
        c.mat.dispose();
      });
      corridors.forEach((c) => {
        c.geo.dispose();
        c.mat.dispose();
      });
      coreGeo.dispose();
      ringGeo.dispose();
      navyMarkerMat.dispose();
      goldMarkerMat.dispose();
    };
  }, [
    contours,
    corridors,
    coreGeo,
    ringGeo,
    navyMarkerMat,
    goldMarkerMat,
    contourShadersRef,
    regionalCorridorShadersRef,
    regionalMarkerMatsRef
  ]);

  return (
    <group ref={contourGroupRef} name="BVA_RegionalIdentityGraphics">
      {contours.map((item) => (
        <mesh key={item.id} geometry={item.geo} material={item.mat} />
      ))}
      {corridors.map((item) => (
        <mesh key={item.id} geometry={item.geo} material={item.mat} />
      ))}
      {markers.map((pt) => {
        const isHub = pt.kind === 'hub';
        return (
          <group key={pt.id} position={[pt.x, pt.y, pt.z]} name={`RegionalNode_${pt.id}`}>
            <mesh
              geometry={coreGeo}
              material={isHub ? goldMarkerMat : navyMarkerMat}
              scale={isHub ? 1.05 : 0.78}
            />
            <mesh
              geometry={ringGeo}
              material={isHub ? navyMarkerMat : goldMarkerMat}
              scale={isHub ? 1.15 : 0.85}
            />
          </group>
        );
      })}
    </group>
  );
};
