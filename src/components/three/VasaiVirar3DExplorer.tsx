import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  MAP_LAYERS,
  VASAI_VIRAR_LAND_POLYGONS,
  VASAI_VIRAR_LOCALITIES,
  WESTERN_RAIL_CORRIDOR,
  type GeoLocality,
  type MapLayerId,
} from '../../data/vasaiVirarGeoData';
import { projectLatLngToScene, projectLatLngToSvg2D } from '../../utils/cmsWorkflow';
import { type LangCode } from '../../data/localization';
import { ExternalLink, Layers, MapPin, Navigation, ShieldCheck, Info } from 'lucide-react';

interface VasaiVirar3DExplorerProps {
  currentLang: LangCode;
  initialLocalityId?: string;
}

/**
 * Signature 2: Interactive 3D & 2D GIS-accurate Vasai–Virar–Palghar Explorer
 * - Uses WGS84 coordinate projection onto local km plane
 * - Extruded land polygons (Vasai, Nalasopara, Virar, Arnala Island, Palghar corridor)
 * - Western Railway curve geometry with schematic directional light pulses
 * - 6 toggleable layers (Heritage, Railway, Public Facilities, Cultural, Educational, Projects)
 * - Smooth damped OrbitControls + camera fly-to when selecting any locality
 * - Complete accessible 2D SVG map fallback & view switcher
 */
export const VasaiVirar3DExplorer: React.FC<VasaiVirar3DExplorerProps> = ({
  currentLang,
  initialLocalityId = 'loc-nalasopara-east',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [webglSupported, setWebglSupported] = useState(true);
  const [activeLayers, setActiveLayers] = useState<MapLayerId[]>([
    'heritage',
    'railway',
    'public_facilities',
    'cultural_landmarks',
    'educational',
    'projects',
  ]);
  const [selectedLocality, setSelectedLocality] = useState<GeoLocality>(
    () => VASAI_VIRAR_LOCALITIES.find((l) => l.id === initialLocalityId) || VASAI_VIRAR_LOCALITIES[0]
  );

  // Ref links to allow camera fly-to from React controls without recreating WebGL scene
  const cameraTargetGoal = useRef<{ x: number; z: number } | null>(null);
  const markerGroupRef = useRef<THREE.Group | null>(null);
  const railGroupRef = useRef<THREE.Group | null>(null);

  const toggleLayer = (id: MapLayerId) => {
    setActiveLayers((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((item) => item !== id) : prev) : [...prev, id]
    );
  };

  const handleSelectLocality = (loc: GeoLocality) => {
    setSelectedLocality(loc);
    const { x, z } = projectLatLngToScene(loc.lat, loc.lng);
    cameraTargetGoal.current = { x, z };
  };

  // Sync marker visibility cleanly whenever layers or selected locality change
  useEffect(() => {
    if (markerGroupRef.current) {
      markerGroupRef.current.children.forEach((child) => {
        const layer = child.userData.layer as MapLayerId | undefined;
        const locId = child.userData.localityId as string | undefined;
        if (layer) {
          child.visible = activeLayers.includes(layer);
        }
        if (locId && child.userData.isRing) {
          child.visible = locId === selectedLocality.id && (!layer || activeLayers.includes(layer));
        }
      });
    }
    if (railGroupRef.current) {
      railGroupRef.current.visible = activeLayers.includes('railway');
    }
  }, [activeLayers, selectedLocality]);

  // Mount Three.js scene
  useEffect(() => {
    if (viewMode !== '3d') return;
    const container = mountRef.current;
    if (!container) return;

    let probe: WebGLRenderingContext | null = null;
    try {
      const c = document.createElement('canvas');
      probe = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    } catch {
      probe = null;
    }
    if (!probe) {
      setWebglSupported(false);
      setViewMode('2d');
      return;
    }

    let isSoftwareGl = false;
    try {
      const dbg = probe.getExtension('WEBGL_debug_renderer_info');
      const r = dbg ? String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      isSoftwareGl = /SwiftShader|llvmpipe|Software Rasterizer|Apple Software/i.test(r);
    } catch {
      isSoftwareGl = false;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071B46');
    scene.fog = new THREE.FogExp2('#071B46', 0.011);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 240);
    camera.position.set(16, 19, 21);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minDistance = 8;
    controls.maxDistance = 56;
    const initialProj = projectLatLngToScene(selectedLocality.lat, selectedLocality.lng);
    controls.target.set(initialProj.x, 0.3, initialProj.z);

    // Subtle institutional lighting
    scene.add(new THREE.AmbientLight('#93C5FD', 0.95));
    const sun = new THREE.DirectionalLight('#FFFFFF', 1.8);
    sun.position.set(18, 28, 12);
    scene.add(sun);

    const goldLight = new THREE.PointLight('#D7B45B', 1.6, 48);
    goldLight.position.set(-10, 8, 6);
    scene.add(goldLight);

    // 1. Arabian Sea & Vasai Creek water plane + subtle latitude/longitude coordinate grid
    const waterGeo = new THREE.PlaneGeometry(140, 140);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#0A255E',
      roughness: 0.35,
      metalness: 0.45,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = -0.05;
    scene.add(waterMesh);

    const gridHelper = new THREE.GridHelper(90, 36, '#1D4ED8', '#102F72');
    gridHelper.position.y = -0.02;
    scene.add(gridHelper);

    // 2. GIS Extruded Landmasses (Vasai, Nalasopara, Virar, Arnala, Palghar corridor)
    const landMeshes: THREE.Mesh[] = [];
    VASAI_VIRAR_LAND_POLYGONS.forEach((poly) => {
      const shape = new THREE.Shape();
      poly.coords.forEach(([lat, lng], idx) => {
        const pt = projectLatLngToScene(lat, lng);
        if (idx === 0) shape.moveTo(pt.x, -pt.z);
        else shape.lineTo(pt.x, -pt.z);
      });
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: poly.height,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      extrudeGeo.rotateX(-Math.PI / 2);

      const landMat = new THREE.MeshStandardMaterial({
        color: poly.color,
        roughness: 0.65,
        metalness: 0.18,
      });
      const mesh = new THREE.Mesh(extrudeGeo, landMat);
      scene.add(mesh);
      landMeshes.push(mesh);

      // Subtle golden shoreline outline
      const edges = new THREE.EdgesGeometry(extrudeGeo);
      const lineMat = new THREE.LineBasicMaterial({ color: '#D7B45B', transparent: true, opacity: 0.38 });
      scene.add(new THREE.LineSegments(edges, lineMat));
    });

    // 3. Western Railway Route Corridor & Schematic Pulses
    const railGroup = new THREE.Group();
    railGroupRef.current = railGroup;
    const railPts = WESTERN_RAIL_CORRIDOR.map((st) => {
      const p = projectLatLngToScene(st.lat, st.lng);
      return new THREE.Vector3(p.x, 0.56, p.z);
    });
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railTubeGeo = new THREE.TubeGeometry(railCurve, 64, 0.14, 8, false);
    const railTubeMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0EA5E9',
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    railGroup.add(new THREE.Mesh(railTubeGeo, railTubeMat));

    // Schematic train pulses (clearly documented as decorative route motion)
    const pulseMeshes: { mesh: THREE.Mesh; offset: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const pMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#FFEB00' })
      );
      railGroup.add(pMesh);
      pulseMeshes.push({ mesh: pMesh, offset: i / 3 });
    }
    scene.add(railGroup);

    // 4. Interactive 3D Location Markers
    const markerGroup = new THREE.Group();
    markerGroupRef.current = markerGroup;
    const clickablePins: THREE.Mesh[] = [];

    VASAI_VIRAR_LOCALITIES.forEach((loc) => {
      const pos = projectLatLngToScene(loc.lat, loc.lng);
      const layerDef = MAP_LAYERS.find((l) => l.id === loc.layer);
      const pinColor = layerDef ? layerDef.color : '#D7B45B';

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.35, 10),
        new THREE.MeshStandardMaterial({ color: '#D7B45B', metalness: 0.8, roughness: 0.2 })
      );
      stem.position.set(pos.x, 1.15, pos.z);
      stem.userData = { layer: loc.layer, localityId: loc.id };
      markerGroup.add(stem);

      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48, 0),
        new THREE.MeshStandardMaterial({
          color: pinColor,
          emissive: pinColor,
          emissiveIntensity: 0.35,
          metalness: 0.6,
          roughness: 0.25,
        })
      );
      head.position.set(pos.x, 2.05, pos.z);
      head.userData = { layer: loc.layer, localityId: loc.id, isPinHead: true };
      markerGroup.add(head);
      clickablePins.push(head);

      const selRing = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.92, 32),
        new THREE.MeshBasicMaterial({ color: '#FFEB00', side: THREE.DoubleSide })
      );
      selRing.rotation.x = -Math.PI / 2;
      selRing.position.set(pos.x, 0.58, pos.z);
      selRing.userData = { layer: loc.layer, localityId: loc.id, isRing: true };
      selRing.visible = loc.id === selectedLocality.id;
      markerGroup.add(selRing);
    });
    scene.add(markerGroup);

    // Raycaster for 3D pin clicking
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // drag orbit gesture
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(clickablePins.filter((p) => p.visible));
      if (hits.length > 0) {
        const locId = hits[0].object.userData.localityId;
        const found = VASAI_VIRAR_LOCALITIES.find((l) => l.id === locId);
        if (found) {
          handleSelectLocality(found);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Animate railway schematic route pulses
      if (!prefersReduced) {
        pulseMeshes.forEach((p) => {
          const t = (elapsed * 0.14 + p.offset) % 1;
          const pt = railCurve.getPointAt(t);
          p.mesh.position.copy(pt);
        });
        clickablePins.forEach((pin, idx) => {
          pin.rotation.y = elapsed * 0.85 + idx * 0.5;
        });
      }

      // Smooth damped camera fly-to selected locality
      if (cameraTargetGoal.current) {
        const goal = cameraTargetGoal.current;
        const lerpAlpha = Math.min(1, dt * 4.5);
        controls.target.x += (goal.x - controls.target.x) * lerpAlpha;
        controls.target.z += (goal.z - controls.target.z) * lerpAlpha;
        const desiredCamX = goal.x + 12;
        const desiredCamZ = goal.z + 15;
        camera.position.x += (desiredCamX - camera.position.x) * lerpAlpha;
        camera.position.z += (desiredCamZ - camera.position.z) * lerpAlpha;

        if (Math.hypot(goal.x - controls.target.x, goal.z - controls.target.z) < 0.12) {
          cameraTargetGoal.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [viewMode]);

  const visibleLocalities = VASAI_VIRAR_LOCALITIES.filter((l) => activeLayers.includes(l.layer));
  const locName =
    currentLang === 'mr'
      ? selectedLocality.nameMr
      : currentLang === 'hi'
      ? selectedLocality.nameHi
      : selectedLocality.nameEn;
  const locCategory =
    currentLang === 'mr'
      ? selectedLocality.categoryLabelMr
      : currentLang === 'hi'
      ? selectedLocality.categoryLabelHi
      : selectedLocality.categoryLabelEn;
  const locSummary =
    currentLang === 'mr'
      ? selectedLocality.summaryMr
      : currentLang === 'hi'
      ? selectedLocality.summaryHi
      : selectedLocality.summaryEn;
  const locFacts =
    currentLang === 'mr'
      ? selectedLocality.verifiedFactsMr
      : currentLang === 'hi'
      ? selectedLocality.verifiedFactsHi
      : selectedLocality.verifiedFactsEn;

  return (
    <div className="space-y-5">
      {/* Top Controls: Layer Toggles + 3D/2D Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F5F7FC] border border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#10285D] mr-1">
            <Layers className="w-4 h-4 text-[#073997]" />
            <span>{currentLang === 'mr' ? 'नकाशा स्तर:' : currentLang === 'hi' ? 'मानचित्र स्तर:' : 'Layers:'}</span>
          </span>
          {MAP_LAYERS.map((layer) => {
            const active = activeLayers.includes(layer.id);
            const lbl = currentLang === 'mr' ? layer.labelMr : currentLang === 'hi' ? layer.labelHi : layer.labelEn;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => toggleLayer(layer.id)}
                aria-pressed={active}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#073997] text-white border-[#073997] shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#073997]'
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: layer.color }} />
                <span>{lbl}</span>
              </button>
            );
          })}
        </div>

        {/* 3D / 2D Accessible Fallback Switch */}
        <div className="flex items-center p-1 rounded-xl bg-white border border-slate-200 text-xs font-bold shrink-0">
          {webglSupported && (
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                viewMode === '3d' ? 'bg-[#073997] text-[#FFEB00]' : 'text-slate-600 hover:text-[#073997]'
              }`}
            >
              3D GIS
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
              viewMode === '2d' ? 'bg-[#073997] text-[#FFEB00]' : 'text-slate-600 hover:text-[#073997]'
            }`}
          >
            2D Accessible Map
          </button>
        </div>
      </div>

      {/* Main Grid: 3D/2D Interactive Map (7 cols) + Locality Information Panel (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="relative rounded-2xl overflow-hidden border border-[#10285D]/20 bg-[#071B46] shadow-xl min-h-[420px] sm:min-h-[500px]">
            {viewMode === '3d' ? (
              <div ref={mountRef} className="w-full h-[420px] sm:h-[500px] cursor-grab active:cursor-grabbing" />
            ) : (
              /* Accessible 2D GIS SVG Map built from identical WGS84 boundary polygons */
              <div className="w-full h-[420px] sm:h-[500px] bg-[#071B46] p-4 flex items-center justify-center">
                <svg
                  viewBox="0 0 760 700"
                  className="w-full h-full max-h-[460px]"
                  role="img"
                  aria-label="2D Interactive GIS Map of Vasai, Virar, Nalasopara, and Palghar"
                >
                  <rect width="760" height="700" fill="#071B46" rx="16" />
                  {VASAI_VIRAR_LAND_POLYGONS.map((poly) => {
                    const pts = poly.coords
                      .map(([lat, lng]) => {
                        const p = projectLatLngToSvg2D(lat, lng);
                        return `${p.x},${p.y}`;
                      })
                      .join(' ');
                    return (
                      <polygon
                        key={poly.id}
                        points={pts}
                        fill={poly.color}
                        stroke="#D7B45B"
                        strokeWidth="1.5"
                      />
                    );
                  })}

                  {activeLayers.includes('railway') && (
                    <polyline
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="3.5"
                      strokeDasharray="6 4"
                      points={WESTERN_RAIL_CORRIDOR.map((s) => {
                        const p = projectLatLngToSvg2D(s.lat, s.lng);
                        return `${p.x},${p.y}`;
                      }).join(' ')}
                    />
                  )}

                  {visibleLocalities.map((loc) => {
                    const p = projectLatLngToSvg2D(loc.lat, loc.lng);
                    const isSelected = loc.id === selectedLocality.id;
                    const layerDef = MAP_LAYERS.find((l) => l.id === loc.layer);
                    return (
                      <g
                        key={loc.id}
                        onClick={() => handleSelectLocality(loc)}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <circle cx={p.x} cy={p.y} r="18" fill="none" stroke="#FFEB00" strokeWidth="2.5" />
                        )}
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isSelected ? '9' : '7'}
                          fill={layerDef?.color || '#D7B45B'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text
                          x={p.x + 12}
                          y={p.y + 4}
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="700"
                          fontFamily="Manrope, sans-serif"
                        >
                          {loc.nameEn.split(' (')[0]}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}

            {/* Solid info footer bar inside map card (no backdrop-blur over WebGL) */}
            <div className="bg-[#0B2255] text-blue-100 px-4 py-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2 border-t border-white/10">
              <span className="flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#FFEB00] shrink-0" />
                <span>
                  {currentLang === 'mr'
                    ? 'टीप: रेल्वे मार्गावरील गतीमान बिंदू केवळ मार्गदर्शक आहेत; लाईव्ह ट्रेन ट्रॅकिंग नाही.'
                    : 'Schematic rail corridor pulses show alignment only (not live trains). Drag to orbit, click gold markers.'}
                </span>
              </span>
              <span className="font-mono text-[#D7B45B]">WGS84 · 19.42°N 72.81°E</span>
            </div>
          </div>

          {/* Quick Locality Pill Selector for Keyboard & Mobile Users */}
          <div className="flex flex-wrap gap-1.5">
            {visibleLocalities.map((loc) => {
              const active = loc.id === selectedLocality.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelectLocality(loc)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#073997] text-[#FFEB00] border-[#073997]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#073997]'
                  }`}
                >
                  {(currentLang === 'mr' ? loc.nameMr : currentLang === 'hi' ? loc.nameHi : loc.nameEn).split(' (')[0]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Panel (5 cols): Locality Information Dossier */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            {/* Authentic Area Visual or Honest Pending Status */}
            <div className="relative h-48 bg-[#10285D] flex items-center justify-center overflow-hidden border-b border-slate-200">
              {selectedLocality.imagePath ? (
                <img
                  src={selectedLocality.imagePath}
                  alt={locName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-6 text-center text-blue-100 space-y-2">
                  <MapPin className="w-8 h-8 text-[#D7B45B] mx-auto" />
                  <p className="text-xs font-mono text-[#FFEB00] uppercase">Photo Archive Pending</p>
                  <p className="text-[11px] text-blue-200 max-w-xs">{selectedLocality.imageStatusNote}</p>
                </div>
              )}
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#073997] text-[#FFEB00] text-[10px] font-mono font-bold uppercase shadow">
                AC {selectedLocality.constituencyCode} · {locCategory}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-xl font-black text-[#17243D] leading-snug">{locName}</h3>
                <p className="text-[11px] font-mono text-[#5F6D83] mt-0.5">
                  Coordinates: {selectedLocality.lat.toFixed(4)}° N, {selectedLocality.lng.toFixed(4)}° E
                </p>
              </div>

              <p className="text-sm text-[#17243D] leading-relaxed">{locSummary}</p>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-[11px] font-bold text-[#073997] uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{currentLang === 'mr' ? 'प्रमाणित प्रादेशिक नोंदी' : 'Verified Regional Facts'}</span>
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {locFacts.map((fact, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D7B45B] mt-1.5 shrink-0" />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Verified Service Links & External Map Directions */}
          <div className="p-5 sm:px-6 bg-[#F5F7FC] border-t border-slate-200 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              {selectedLocality.serviceLinks.map((lnk, i) => (
                <a
                  key={i}
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#073997] text-[#073997] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>{currentLang === 'mr' ? lnk.labelMr : currentLang === 'hi' ? lnk.labelHi : lnk.labelEn}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>

            <a
              href={`https://www.google.com/maps/search/?api=1&query=${selectedLocality.lat},${selectedLocality.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-[#073997] hover:bg-[#10285D] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5 text-[#FFEB00]" />
              <span>
                {currentLang === 'mr'
                  ? 'गुगल मॅप्सवर बाह्य दिशा पहा'
                  : currentLang === 'hi'
                  ? 'बाहरी मानचित्र दिशा-निर्देश देखें'
                  : 'Open External Map Directions'}
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
