import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface InfrastructureWireframesProps {
  detail: 'low' | 'full';
  infraGroupRef: React.RefObject<THREE.Group | null>;
  wireframeLineMatsRef: React.MutableRefObject<THREE.LineBasicMaterial[]>;
  transitShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  glassBackdropMatRef: React.MutableRefObject<THREE.ShaderMaterial | null>;
}

const TRANSIT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRANSIT_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uFlow;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    float endFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float dash = 0.45 + 0.55 * sin(vUv.x * 26.0 - uTime * (1.8 + uFlow * 0.85));
    float pulse = smoothstep(0.7, 0.98, dash);
    vec3 col = mix(uColorA, uColorB, pulse);
    float alpha = endFade * (0.28 + pulse * 0.56) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.56));
  }
`;

const GLASS_ARCH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLASS_ARCH_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;

  void main() {
    float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float edgeY = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
    float rim = 1.0 - edgeX * edgeY;
    float shimmer = 0.5 + 0.5 * sin(vUv.x * 6.0 + vUv.y * 4.0 - uTime * 0.7);
    vec3 deepNavy = vec3(0.063, 0.157, 0.365);
    vec3 paleGlass = vec3(0.86, 0.91, 0.98);
    vec3 warmGold = vec3(0.82, 0.66, 0.16);
    vec3 col = mix(deepNavy, paleGlass, 0.45 + shimmer * 0.25) + warmGold * rim * 0.25;
    float alpha = (0.045 + rim * 0.11 + shimmer * 0.03) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.22));
  }
`;

function pushSegment(
  arr: number[],
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number
) {
  arr.push(x1, y1, z1, x2, y2, z2);
}

/**
 * Architectural & Engineering-Inspired 3D Infrastructure Wireframes:
 * Strictly abstract architectural linework & controlled translucent glass volumetric layers
 * inside the 3D background (never presented as specific unverified completed buildings):
 * - Roads, elevated flyover viaduct & dual suburban railway connectivity paths
 * - Cable-stayed regional bridge silhouette
 * - Educational campus courtyard & stepped healthcare/civic service pavilion outlines
 * - Water supply elevated reservoir & radial distribution lines
 * - Youth & sports athletics oval track + kinetic motion arcs
 * Emerges naturally in Development & Infrastructure and recedes gracefully elsewhere.
 */
export const InfrastructureWireframes: React.FC<InfrastructureWireframesProps> = ({
  detail,
  infraGroupRef,
  wireframeLineMatsRef,
  transitShadersRef,
  glassBackdropMatRef
}) => {
  const { blueWireGeo, blueWireMat, goldWireGeo, goldWireMat, transitPaths, glassPlanes, glassMat } =
    useMemo(() => {
      const blueSegs: number[] = [];
      const goldSegs: number[] = [];

      // 1. Cable-stayed bridge & elevated flyover deck (right-center background depth)
      const bx = 2.15;
      const by = -1.25;
      const bz = -2.85;
      pushSegment(blueSegs, bx - 3.8, by, bz, bx + 3.8, by, bz);
      pushSegment(blueSegs, bx - 3.8, by - 0.15, bz, bx + 3.8, by - 0.15, bz);
      // Flyover pier columns supporting the deck
      [-2.8, -0.4, 2.6].forEach((pierX) => {
        pushSegment(blueSegs, bx + pierX, by - 0.15, bz, bx + pierX, by - 0.65, bz);
      });
      // Twin cable-stayed pylons
      [-1.25, 1.25].forEach((px) => {
        pushSegment(blueSegs, bx + px, by - 0.58, bz, bx + px, by + 1.68, bz);
        pushSegment(blueSegs, bx + px - 0.12, by - 0.58, bz, bx + px, by + 1.68, bz);
        pushSegment(blueSegs, bx + px + 0.12, by - 0.58, bz, bx + px, by + 1.68, bz);
        const cableSpan = detail === 'full' ? 4 : 2;
        for (let c = 1; c <= cableSpan; c++) {
          const dx = c * 0.42;
          pushSegment(goldSegs, bx + px, by + 1.52 - c * 0.14, bz, bx + px - dx, by, bz);
          pushSegment(goldSegs, bx + px, by + 1.52 - c * 0.14, bz, bx + px + dx, by, bz);
        }
      });

      // 2. Educational Institution Campus & Terraced Healthcare / Civic Pavilion (left background)
      // Calm architectural geometry — strictly zero cartoon icons
      const cx = -4.1;
      const cy = -1.35;
      const cz = -3.05;
      const pavilions = [
        // Education wings (low horizontal academic courtyard blocks)
        { x: 0, w: 0.96, h: 0.92 },
        { x: 1.08, w: 1.22, h: 1.48 },
        // Civic & healthcare public service terraced pavilion
        { x: 2.42, w: 1.05, h: 1.12 }
      ];
      pavilions.forEach((b, pIdx) => {
        const x0 = cx + b.x;
        const x1 = x0 + b.w;
        const y0 = cy;
        const y1 = cy + b.h;
        pushSegment(blueSegs, x0, y0, cz, x1, y0, cz);
        pushSegment(blueSegs, x0, y1, cz, x1, y1, cz);
        pushSegment(blueSegs, x0, y0, cz, x0, y1, cz);
        pushSegment(blueSegs, x1, y0, cz, x1, y1, cz);
        // Architectural floor slabs & colonnade lines
        pushSegment(goldSegs, x0 + 0.1, y0 + b.h * 0.36, cz, x1 - 0.1, y0 + b.h * 0.36, cz);
        pushSegment(goldSegs, x0 + 0.1, y0 + b.h * 0.68, cz, x1 - 0.1, y0 + b.h * 0.68, cz);
        if (detail === 'full' && pIdx === 1) {
          // Subtle courtyard roof canopy / atrium arch
          pushSegment(goldSegs, x0 + 0.22, y1, cz, x0 + b.w * 0.5, y1 + 0.24, cz);
          pushSegment(goldSegs, x0 + b.w * 0.5, y1 + 0.24, cz, x1 - 0.22, y1, cz);
        }
      });

      // 3. Water Infrastructure Elevated Reservoir & Youth Sports Athletics Stadium Track (full detail)
      if (detail === 'full') {
        const wx = 4.7;
        const wy = -1.3;
        const wz = -3.2;
        // Elevated water storage basin & structural columns
        pushSegment(blueSegs, wx - 0.44, wy + 0.95, wz, wx + 0.44, wy + 0.95, wz);
        pushSegment(blueSegs, wx - 0.5, wy + 1.44, wz, wx + 0.5, wy + 1.44, wz);
        pushSegment(blueSegs, wx - 0.44, wy + 0.95, wz, wx - 0.5, wy + 1.44, wz);
        pushSegment(blueSegs, wx + 0.44, wy + 0.95, wz, wx + 0.5, wy + 1.44, wz);
        pushSegment(blueSegs, wx - 0.25, wy, wz, wx - 0.25, wy + 0.95, wz);
        pushSegment(blueSegs, wx + 0.25, wy, wz, wx + 0.25, wy + 0.95, wz);
        pushSegment(goldSegs, wx - 0.25, wy + 0.46, wz, wx + 0.25, wy + 0.46, wz);
        // Subtle water supply distribution conduit branching left
        pushSegment(goldSegs, wx - 0.25, wy + 0.12, wz, wx - 1.35, wy + 0.12, wz);

        // Twin concentric youth athletics stadium oval track (upper-right horizon)
        const ox = 2.65;
        const oy = 1.68;
        const oz = -3.32;
        const ovalSegs = 28;
        [1.0, 0.82].forEach((scale, laneIdx) => {
          const target = laneIdx === 0 ? goldSegs : blueSegs;
          for (let i = 0; i < ovalSegs; i++) {
            const a1 = (i / ovalSegs) * Math.PI * 2;
            const a2 = ((i + 1) / ovalSegs) * Math.PI * 2;
            pushSegment(
              target,
              ox + Math.cos(a1) * 1.18 * scale,
              oy + Math.sin(a1) * 0.44 * scale,
              oz,
              ox + Math.cos(a2) * 1.18 * scale,
              oy + Math.sin(a2) * 0.44 * scale,
              oz
            );
          }
        });
      }

      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.Float32BufferAttribute(blueSegs, 3));
      const bMat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#10285D'),
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });

      const gGeo = new THREE.BufferGeometry();
      gGeo.setAttribute('position', new THREE.Float32BufferAttribute(goldSegs, 3));
      const gMat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#C49A16'),
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });

      // 4. Animated Road, Elevated Flyover & Suburban Railway Connectivity Curves
      const transitDefs = [
        // Highway / Flyover sweep
        {
          colorA: '#10285D',
          colorB: '#FFEB00',
          radius: 0.019,
          pts: [
            new THREE.Vector3(-8.3, -1.65, -2.5),
            new THREE.Vector3(-3.2, -1.32, -2.32),
            new THREE.Vector3(1.85, -1.18, -2.42),
            new THREE.Vector3(7.9, -0.82, -2.72)
          ]
        },
        // Parallel Western Railway connectivity corridor
        {
          colorA: '#C49A16',
          colorB: '#10285D',
          radius: 0.016,
          pts: [
            new THREE.Vector3(-8.3, -1.86, -2.64),
            new THREE.Vector3(-3.1, -1.52, -2.46),
            new THREE.Vector3(1.92, -1.36, -2.54),
            new THREE.Vector3(8.0, -1.02, -2.84)
          ]
        },
        // Elevated curved interchange ramp (full detail)
        ...(detail === 'full'
          ? [
              {
                colorA: '#073997',
                colorB: '#C49A16',
                radius: 0.013,
                pts: [
                  new THREE.Vector3(-6.2, -1.5, -2.6),
                  new THREE.Vector3(-1.4, -0.68, -2.4),
                  new THREE.Vector3(3.1, -1.16, -2.5),
                  new THREE.Vector3(7.4, -0.58, -2.85)
                ]
              }
            ]
          : [])
      ];

      const builtTransit = transitDefs.map((def, idx) => {
        const curve = new THREE.CatmullRomCurve3(def.pts, false, 'catmullrom', 0.4);
        const geo = new THREE.TubeGeometry(curve, detail === 'full' ? 74 : 46, def.radius, 6, false);
        const mat = new THREE.ShaderMaterial({
          vertexShader: TRANSIT_VERTEX,
          fragmentShader: TRANSIT_FRAGMENT,
          uniforms: {
            uTime: { value: 0 },
            uFlow: { value: 1.0 },
            uOpacity: { value: 0.0 },
            uColorA: { value: new THREE.Color(def.colorA) },
            uColorB: { value: new THREE.Color(def.colorB) }
          },
          transparent: true,
          depthWrite: false
        });
        return { id: `transit-line-${idx}`, geo, mat };
      });

      // 5. Controlled Translucent Glass-Like Architectural Volumetric Planes (strictly inside 3D background)
      const gBackdropMat = new THREE.ShaderMaterial({
        vertexShader: GLASS_ARCH_VERTEX,
        fragmentShader: GLASS_ARCH_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.0 }
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      const builtGlassPlanes = [
        {
          id: 'glass-campus-volume',
          pos: [cx + 1.69, cy + 0.74, cz - 0.04] as [number, number, number],
          geo: new THREE.PlaneGeometry(1.22, 1.48)
        },
        ...(detail === 'full'
          ? [
              {
                id: 'glass-civic-volume',
                pos: [cx + 2.94, cy + 0.56, cz - 0.04] as [number, number, number],
                geo: new THREE.PlaneGeometry(1.05, 1.12)
              }
            ]
          : [])
      ];

      return {
        blueWireGeo: bGeo,
        blueWireMat: bMat,
        goldWireGeo: gGeo,
        goldWireMat: gMat,
        transitPaths: builtTransit,
        glassPlanes: builtGlassPlanes,
        glassMat: gBackdropMat
      };
    }, [detail]);

  useEffect(() => {
    wireframeLineMatsRef.current = [blueWireMat, goldWireMat];
    transitShadersRef.current = transitPaths.map((p) => p.mat);
    glassBackdropMatRef.current = glassMat;
    return () => {
      wireframeLineMatsRef.current = [];
      transitShadersRef.current = [];
      glassBackdropMatRef.current = null;
      blueWireGeo.dispose();
      blueWireMat.dispose();
      goldWireGeo.dispose();
      goldWireMat.dispose();
      transitPaths.forEach((p) => {
        p.geo.dispose();
        p.mat.dispose();
      });
      glassPlanes.forEach((gp) => gp.geo.dispose());
      glassMat.dispose();
    };
  }, [
    blueWireGeo,
    blueWireMat,
    goldWireGeo,
    goldWireMat,
    transitPaths,
    glassPlanes,
    glassMat,
    wireframeLineMatsRef,
    transitShadersRef,
    glassBackdropMatRef
  ]);

  return (
    <group ref={infraGroupRef} name="BVA_InfrastructureWireframes">
      {glassPlanes.map((gp) => (
        <mesh key={gp.id} geometry={gp.geo} material={glassMat} position={gp.pos} />
      ))}
      <lineSegments geometry={blueWireGeo} material={blueWireMat} />
      <lineSegments geometry={goldWireGeo} material={goldWireMat} />
      {transitPaths.map((p) => (
        <mesh key={p.id} geometry={p.geo} material={p.mat} />
      ))}
    </group>
  );
};
