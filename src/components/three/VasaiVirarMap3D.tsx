import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Layers,
  MapPin,
  RotateCcw
} from 'lucide-react';
import {
  createStudioEnvironment,
  detectSoftwareWebGL,
  disposeThreeScene,
  prefersReducedMotion,
  scheduleNextFrame
} from './threeUtils';
import { Lang, LocalityRecord, t } from '../../data/dossier/types';

interface VasaiVirarMap3DProps {
  lang: Lang;
  localities: LocalityRecord[];
  selectedId: string;
  onSelectLocality: (id: string) => void;
  heightClass?: string;
}

// Geographic bounds covering Vasai Fort (19.33) -> Kashidkopar (19.51), Arnala (72.72) -> Waliv (72.89)
const LAT_MIN = 19.315;
const LAT_MAX = 19.52;
const LNG_MIN = 72.715;
const LNG_MAX = 72.895;

function projectLatLngToScene(lat: number, lng: number): { x: number; z: number } {
  const nx = (lng - LNG_MIN) / (LNG_MAX - LNG_MIN);
  const nz = (LAT_MAX - lat) / (LAT_MAX - LAT_MIN);
  return {
    x: (nx - 0.5) * 11.2,
    z: (nz - 0.5) * 11.2
  };
}

export const VasaiVirarMap3D: React.FC<VasaiVirarMap3DProps> = ({
  lang,
  localities,
  selectedId,
  onSelectLocality,
  heightClass = 'h-[430px] sm:h-[510px]'
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(() =>
    prefersReducedMotion() ? '2d' : '3d'
  );
  const [webglFailed, setWebglFailed] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [showRail, setShowRail] = useState(true);
  const [zoneFilter, setZoneFilter] = useState<string>('all');

  const selectedLocality = useMemo(
    () => localities.find((l) => l.id === selectedId) || localities[0],
    [localities, selectedId]
  );

  const visibleLocalities = useMemo(
    () =>
      zoneFilter === 'all'
        ? localities
        : localities.filter((l) => l.zone === zoneFilter),
    [localities, zoneFilter]
  );

  const targetFocusRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const cameraYawRef = useRef(0.38);
  const cameraPitchRef = useRef(0.92);
  const cameraDistRef = useRef(17.5);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, moved: false });
  const railLineRef = useRef<THREE.Group | null>(null);
  const beaconMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  useEffect(() => {
    if (selectedLocality) {
      targetFocusRef.current = projectLatLngToScene(selectedLocality.lat, selectedLocality.lng);
    }
  }, [selectedLocality]);

  useEffect(() => {
    if (railLineRef.current) {
      railLineRef.current.visible = showRail;
    }
  }, [showRail]);

  useEffect(() => {
    if (viewMode !== '3d' || webglFailed) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
    } catch {
      setWebglFailed(true);
      setViewMode('2d');
      return;
    }

    const isSoftware = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = false;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1c43);
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 140);

    const sunLight = new THREE.DirectionalLight(0xfff7e2, 2.2);
    sunLight.position.set(12, 18, 8);
    scene.add(sunLight);

    const seaRim = new THREE.DirectionalLight(0x3b82f6, 1.35);
    seaRim.position.set(-12, 8, -6);
    scene.add(seaRim);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x10285d, 0.9);
    scene.add(hemi);

    // 1. Arabian Sea water plane (west) + Vasai Creek (south)
    const seaGeo = new THREE.PlaneGeometry(46, 46, 1, 1);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x0d3a87,
      metalness: 0.3,
      roughness: 0.28
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.position.y = -0.14;
    scene.add(seaMesh);

    const grid = new THREE.GridHelper(32, 32, 0x2c66d4, 0x183d82);
    grid.position.y = -0.11;
    scene.add(grid);

    // 2. Procedural Topographic Relief Terrain (24x24 crisp faceted coastal relief)
    const terrainGeo = new THREE.PlaneGeometry(13.6, 14.0, 24, 24);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    const colors: number[] = [];
    const color = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const coastEdge = -2.4 + Math.sin(z * 0.45) * 0.85 - (z > 3.6 ? (z - 3.6) * 0.65 : 0);
      let h = -0.22;
      if (x > coastEdge) {
        const inland = x - coastEdge;
        const hills =
          inland > 3.0
            ? Math.pow(inland - 3.0, 1.38) * 0.38 * (0.72 + 0.28 * Math.sin(z * 0.8 + x * 0.5))
            : 0;
        const micro = Math.sin(x * 1.1) * Math.cos(z * 1.2) * 0.06;
        h = 0.14 + Math.min(0.42, inland * 0.08) + hills + micro;
      } else if (x > -5.2 && x < -3.8 && z < -2.0 && z > -3.6) {
        h = 0.22;
      }

      pos.setY(i, h);
      if (h < 0) {
        color.setHex(0x0d367c);
      } else if (h < 0.34) {
        color.setHex(0x2867bd);
      } else if (h < 0.88) {
        color.setHex(0x2f8f82);
      } else {
        color.setHex(0x52a868);
      }
      colors.push(color.r, color.g, color.b);
    }
    terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    scene.add(terrainMesh);

    // 3. Illuminated Western Railway Suburban Corridor
    const railGroup = new THREE.Group();
    const railStations = [
      projectLatLngToScene(19.3515, 72.8468),
      projectLatLngToScene(19.3822, 72.8318),
      projectLatLngToScene(19.4170, 72.8185),
      projectLatLngToScene(19.4550, 72.8120)
    ];
    const railCurve = new THREE.CatmullRomCurve3(
      railStations.map((p) => new THREE.Vector3(p.x, 0.44, p.z))
    );
    const railGeo = new THREE.TubeGeometry(railCurve, 28, 0.055, 8, false);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xffeb00,
      emissive: 0xffd700,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.6
    });
    railGroup.add(new THREE.Mesh(railGeo, railMat));
    railGroup.visible = showRail;
    railLineRef.current = railGroup;
    scene.add(railGroup);

    // 4. Refined Proportional Locality Beacons
    const beaconGroup = new THREE.Group();
    const pickables: THREE.Mesh[] = [];
    beaconMeshesRef.current.clear();

    const ringGeo = new THREE.TorusGeometry(0.24, 0.032, 10, 20);
    ringGeo.rotateX(Math.PI / 2);
    const shaftGeo = new THREE.CylinderGeometry(0.035, 0.055, 0.68, 10);
    const capGeo = new THREE.OctahedronGeometry(0.2, 0);

    for (const loc of localities) {
      const { x, z } = projectLatLngToScene(loc.lat, loc.lng);
      const pin = new THREE.Group();
      pin.position.set(x, 0.35, z);

      const isSelected = loc.id === selectedIdRef.current;
      const pinMat = new THREE.MeshStandardMaterial({
        color: isSelected ? 0xffeb00 : 0xd7b45b,
        emissive: isSelected ? 0xffc400 : 0x3b2a06,
        emissiveIntensity: isSelected ? 0.72 : 0.24,
        metalness: 0.78,
        roughness: 0.24
      });

      const baseRing = new THREE.Mesh(ringGeo, pinMat);
      baseRing.position.y = 0.02;
      pin.add(baseRing);

      const shaft = new THREE.Mesh(shaftGeo, pinMat);
      shaft.position.y = 0.36;
      pin.add(shaft);

      const cap = new THREE.Mesh(capGeo, pinMat);
      cap.position.y = 0.78;
      cap.userData = { localityId: loc.id };
      pin.add(cap);

      beaconMeshesRef.current.set(loc.id, cap);
      pickables.push(cap);
      beaconGroup.add(pin);
    }
    scene.add(beaconGroup);

    // Raycasting for direct 3D beacon clicks
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handleClick = (e: MouseEvent) => {
      if (dragRef.current.moved) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const locId = hits[0].object.userData?.localityId;
        if (typeof locId === 'string') {
          onSelectLocality(locId);
        }
      }
    };
    renderer.domElement.addEventListener('click', handleClick);

    const lookAt = new THREE.Vector3(0, 0.25, 0);
    let cancelNext = () => {};
    let alive = true;
    let lastW = width;
    let lastH = height;

    const updateCamera = () => {
      const dist = cameraDistRef.current;
      const yaw = cameraYawRef.current;
      const pitch = cameraPitchRef.current;
      camera.position.set(
        lookAt.x + Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist,
        lookAt.z + Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(lookAt);
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!container || !alive) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      updateCamera();
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    const animate = (now: number) => {
      if (!alive) return;

      lookAt.x += (targetFocusRef.current.x * 0.45 - lookAt.x) * 0.08;
      lookAt.z += (targetFocusRef.current.z * 0.45 - lookAt.z) * 0.08;
      updateCamera();

      beaconMeshesRef.current.forEach((capMesh, locId) => {
        const active = locId === selectedIdRef.current;
        const mat = capMesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(active ? 0xffeb00 : 0xd7b45b);
        mat.emissive.setHex(active ? 0xffc400 : 0x2c2008);
        mat.emissiveIntensity = active ? 0.72 : 0.2;
        const targetScale = active ? 1.45 : 0.96;
        capMesh.scale.setScalar(capMesh.scale.x + (targetScale - capMesh.scale.x) * 0.14);
        capMesh.rotation.y = now * 0.0016 + (active ? 0.8 : 0);
      });

      renderer.render(scene, camera);
      cancelNext = scheduleNextFrame(renderer, isSoftware, animate);
    };

    updateCamera();
    renderer.render(scene, camera);
    cancelNext = scheduleNextFrame(renderer, isSoftware, animate);

    return () => {
      alive = false;
      cancelNext();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('click', handleClick);
      disposeThreeScene(scene);
      envTex.dispose();
      renderer.dispose();
      if (container) container.innerHTML = '';
    };
  }, [viewMode, webglFailed, localities, onSelectLocality]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    cameraYawRef.current -= dx * 0.008;
    cameraPitchRef.current = Math.max(0.32, Math.min(1.22, cameraPitchRef.current + dy * 0.006));
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const resetCamera = () => {
    cameraYawRef.current = 0.38;
    cameraPitchRef.current = 0.92;
    cameraDistRef.current = 17.5;
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-[#0B1C43] overflow-hidden shadow-xl">
      {/* Header Strip */}
      <div className="px-4 sm:px-5 py-3 bg-[#081637] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#FFEB00] uppercase tracking-wider">
          <Compass className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'mr'
              ? 'वसई–विरार–पालघर 3D भौगोलिक नकाशा (संकल्पनात्मक भू-प्रारूप)'
              : lang === 'hi'
              ? 'वसई–विरार–पालघर 3D क्षेत्रीय मानचित्र'
              : 'Vasai–Virar–Palghar 3D Relief Explorer (Illustrative Terrain)'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === '3d' ? '2d' : '3d'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFEB00] text-[#10285D] text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{viewMode === '3d' ? '2D Map Mode' : '3D Relief Mode'}</span>
          </button>
        </div>
      </div>

      {/* Main Viewport: 3D WebGL or Clean 2D SVG Coordinate Map */}
      <div className={`relative w-full ${heightClass}`}>
        {viewMode === '3d' ? (
          <div
            ref={mountRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            className="w-full h-full cursor-grab active:cursor-grabbing"
          />
        ) : (
          <div className="w-full h-full bg-[#0D2151] p-4 sm:p-6 flex items-center justify-center">
            <svg
              viewBox="0 0 640 440"
              className="w-full h-full max-w-2xl"
              role="img"
              aria-label="2D Interactive Vasai-Virar Coordinate Map"
            >
              {/* Arabian Sea */}
              <rect x="0" y="0" width="640" height="440" fill="#0B2A63" rx="14" />
              {/* Coastal landmass silhouette */}
              <path
                d="M 190 24 L 610 24 L 610 415 L 255 415 Q 210 355 215 280 Q 175 210 185 130 Q 170 70 190 24 Z"
                fill="#163F87"
                stroke="#3A6BC4"
                strokeWidth="2"
              />
              {/* Western Railway line */}
              {showRail && (
                <path
                  d="M 390 365 L 350 285 L 320 205 L 305 125"
                  fill="none"
                  stroke="#FFEB00"
                  strokeWidth="3.5"
                  strokeDasharray="6 4"
                />
              )}
              <text x="28" y="215" fill="#93C5FD" fontSize="12" fontWeight="700" letterSpacing="2">
                ARABIAN SEA
              </text>
              {visibleLocalities.map((loc) => {
                const { x, z } = projectLatLngToScene(loc.lat, loc.lng);
                const sx = 320 + x * 46;
                const sy = 220 + z * 34;
                const active = loc.id === selectedId;
                return (
                  <g
                    key={loc.id}
                    onClick={() => onSelectLocality(loc.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={sx}
                      cy={sy}
                      r={active ? 10 : 6.5}
                      fill={active ? '#FFEB00' : '#D7B45B'}
                      stroke="#081637"
                      strokeWidth="2"
                    />
                    <text
                      x={sx + 12}
                      y={sy + 4}
                      fill={active ? '#FFEB00' : '#E2E8F0'}
                      fontSize={active ? '11.5' : '10'}
                      fontWeight={active ? '800' : '600'}
                    >
                      {t(loc.name, lang).slice(0, 22)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Selected Locality Corner Callout (opaque card, zero backdrop-blur over WebGL) */}
        {selectedLocality && (
          <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-[#081637] border border-[#D7B45B]/50 rounded-xl p-3.5 text-white shadow-lg">
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#FFEB00]">
              <span>{selectedLocality.constituency}</span>
              <span className="tabular-nums text-blue-200">
                {selectedLocality.lat.toFixed(4)}°N, {selectedLocality.lng.toFixed(4)}°E
              </span>
            </div>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5 font-marathi">
              {t(selectedLocality.name, lang)}
            </h4>
            <p className="text-xs text-blue-100/90 mt-1 line-clamp-2">
              {t(selectedLocality.summary, lang)}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#D7B45B]">{selectedLocality.zone}</span>
              <a
                href={selectedLocality.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFEB00] hover:underline"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Locality Strip + Collapsible Bottom Dock */}
      <div className="bg-[#081637] border-t border-white/10 px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            {visibleLocalities.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectLocality(loc.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors flex items-center gap-1 ${
                  loc.id === selectedId
                    ? 'bg-[#FFEB00] text-[#10285D]'
                    : 'bg-white/10 text-blue-100 hover:bg-white/20'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{t(loc.name, lang)}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {viewMode === '3d' && (
              <button
                type="button"
                onClick={resetCamera}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/20 text-white text-xs font-bold cursor-pointer"
            >
              <span>{lang === 'mr' ? 'नकाशा नियंत्रणे' : 'Layers'}</span>
              {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {dockOpen && (
          <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'Vasai', 'Virar', 'Nalasopara', 'Coastal', 'Palghar'].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoneFilter(z)}
                  className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                    zoneFilter === z
                      ? 'bg-[#073997] text-[#FFEB00] border border-[#FFEB00]/40'
                      : 'bg-white/5 hover:bg-white/15'
                  }`}
                >
                  {z === 'all' ? 'All Zones' : z}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={showRail}
                onChange={(e) => setShowRail(e.target.checked)}
                className="accent-[#FFEB00]"
              />
              <span>Western Railway Corridor</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
