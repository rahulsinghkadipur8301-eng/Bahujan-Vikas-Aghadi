import * as THREE from 'three';

export interface WhistleModelMetadata {
  meshCount: number;
  triangleCount: number;
  hasFrontGlobe: boolean;
  hasBackGlobe: boolean;
  hasBlueFineBorder: boolean;
  bodyColorHex: string;
  borderColorHex: string;
  boundingBoxSize: { x: number; y: number; z: number };
  boundingSphereRadius: number;
}

export interface WhistleOpeningPose {
  rotY: number;
  rotX: number;
  rotZ: number;
  scale: number;
  stage: 'intro-3q' | 'front-face' | 'thickness-profile' | 'back-face' | 'settle' | 'ambient';
}

export const WHISTLE_SETTLED_ROT_Y = -0.34;
export const WHISTLE_SETTLED_ROT_X = 0.12;
export const WHISTLE_OPENING_DURATION_MS = 6400;

export const WHISTLE_DARK_YELLOW_HEX = '#D4A000';
export const WHISTLE_BODY_YELLOW_HEX = '#D4A000';
export const WHISTLE_BLUE_BORDER_HEX = '#0A1B42';

/**
 * Pure bounding-sphere camera distance math guaranteeing the entire 3D whistle
 * stays 100% unclipped across all rotation angles (360deg Y, +-35deg X, click recoil)
 * on every viewport aspect ratio (360px mobile through 2560px ultrawide).
 */
export function computeWhistleCameraDistance(params: {
  boundingSphereRadius: number;
  fovDeg: number;
  aspect: number;
  safetyMargin?: number;
}): number {
  const { boundingSphereRadius, fovDeg, aspect, safetyMargin = 1.18 } = params;
  const safeAspect = Math.max(aspect, 0.5);
  const vFovRad = THREE.MathUtils.degToRad(fovDeg);
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * safeAspect);
  const limitingFov = Math.min(vFovRad, hFovRad);
  return (Math.max(boundingSphereRadius, 1.4) / Math.sin(limitingFov / 2)) * safetyMargin;
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Evaluates the 6-stage opening choreography for the Dark Yellow (#D4A000) + Dark-Blue (#0A1B42) Border 3D Whistle:
 * 1. Begin in crisp 3/4 perspective
 * 2. Turn gently to showcase the front circular face & fine dark-blue borders
 * 3. Rotate past edge-on to showcase true 3D thickness, acoustic window & mouthpiece lip
 * 4. Rotate fully to display the symmetric reverse circular face
 * 5. Return smoothly to a strong readable 3/4 hero angle
 * 6. Transition into gentle controlled ambient motion
 */
export function evaluateWhistleOpeningPose(elapsedMs: number): WhistleOpeningPose {
  if (elapsedMs >= WHISTLE_OPENING_DURATION_MS) {
    return {
      rotY: WHISTLE_SETTLED_ROT_Y,
      rotX: WHISTLE_SETTLED_ROT_X,
      rotZ: 0,
      scale: 1,
      stage: 'ambient'
    };
  }

  const p = Math.max(0, elapsedMs / WHISTLE_OPENING_DURATION_MS);

  if (p < 0.16) {
    const k = easeInOutCubic(p / 0.16);
    return {
      rotY: THREE.MathUtils.lerp(-0.58, -0.06, k),
      rotX: THREE.MathUtils.lerp(0.18, 0.05, k),
      rotZ: THREE.MathUtils.lerp(-0.04, 0, k),
      scale: THREE.MathUtils.lerp(0.92, 1.0, k),
      stage: 'intro-3q'
    };
  }

  if (p < 0.32) {
    const k = easeInOutCubic((p - 0.16) / 0.16);
    return {
      rotY: THREE.MathUtils.lerp(-0.06, 0.12, k),
      rotX: THREE.MathUtils.lerp(0.05, 0.04, k),
      rotZ: 0,
      scale: 1,
      stage: 'front-face'
    };
  }

  if (p < 0.56) {
    const k = easeInOutCubic((p - 0.32) / 0.24);
    return {
      rotY: THREE.MathUtils.lerp(0.12, Math.PI * 0.62, k),
      rotX: THREE.MathUtils.lerp(0.04, 0.16, Math.sin(k * Math.PI)),
      rotZ: 0,
      scale: 1,
      stage: 'thickness-profile'
    };
  }

  if (p < 0.78) {
    const k = easeInOutCubic((p - 0.56) / 0.22);
    return {
      rotY: THREE.MathUtils.lerp(Math.PI * 0.62, Math.PI + 0.08, k),
      rotX: THREE.MathUtils.lerp(0.04, 0.06, k),
      rotZ: 0,
      scale: 1,
      stage: 'back-face'
    };
  }

  const k = easeInOutCubic((p - 0.78) / 0.22);
  const targetWrapY = Math.PI * 2 + WHISTLE_SETTLED_ROT_Y;
  return {
    rotY: THREE.MathUtils.lerp(Math.PI + 0.08, targetWrapY, k),
    rotX: THREE.MathUtils.lerp(0.06, WHISTLE_SETTLED_ROT_X, k),
    rotZ: 0,
    scale: 1,
    stage: 'settle'
  };
}

/**
 * Creates a crisp closed fine-line 3D tube hugging a 2D whistle silhouette contour at a given Z plane.
 * Produces an authentic razor-sharp Dark Blue (#0A1B42) fine-line border visible from every 3D angle.
 */
function buildClosedContourTube(
  shape: THREE.Shape,
  zOffset: number,
  tubeRadius: number,
  material: THREE.Material,
  meshName: string
): THREE.Mesh {
  const spacedPts = shape.getSpacedPoints(128);
  const pts3D = spacedPts.slice(0, -1).map((pt) => new THREE.Vector3(pt.x, pt.y, zOffset));
  const curve = new THREE.CatmullRomCurve3(pts3D, true, 'catmullrom', 0.12);
  const geo = new THREE.TubeGeometry(curve, 144, tubeRadius, 10, true);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = meshName;
  return mesh;
}

/**
 * Builds a precision globe-free circular whistle drum cap in Rich Dark Yellow (#D4A000)
 * accented with crisp Dark Blue (#0A1B42) fine-line concentric borders.
 */
function buildSculptedDrumCap(
  sideName: 'FrontDrumCap' | 'BackDrumCap',
  materials: {
    darkYellowBody: THREE.MeshPhysicalMaterial;
    richGoldCap: THREE.MeshPhysicalMaterial;
    deepAmberBevel: THREE.MeshPhysicalMaterial;
    fineBlueBorder: THREE.MeshPhysicalMaterial;
  }
): THREE.Group {
  const group = new THREE.Group();
  group.name = sideName;

  // 1. Flush recessed circular chamber plate in Dark Yellow (#D4A000)
  const plateGeo = new THREE.CylinderGeometry(0.71, 0.71, 0.032, 56);
  plateGeo.rotateX(Math.PI / 2);
  const plate = new THREE.Mesh(plateGeo, materials.darkYellowBody);
  plate.name = `${sideName}_BasePlate`;
  plate.position.z = 0.006;
  group.add(plate);

  // 2. Crisp outer fine-line Dark Blue ring border
  const outerBlueGeo = new THREE.TorusGeometry(0.70, 0.024, 12, 64);
  const outerBlue = new THREE.Mesh(outerBlueGeo, materials.fineBlueBorder);
  outerBlue.name = `${sideName}_OuterBlueLine`;
  outerBlue.position.z = 0.026;
  group.add(outerBlue);

  // 3. Softly contoured satin dark-yellow center dome (100% globe-free)
  const domeGeo = new THREE.SphereGeometry(0.56, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
  domeGeo.rotateX(Math.PI / 2);
  domeGeo.scale(1, 1, 0.14);
  const dome = new THREE.Mesh(domeGeo, materials.richGoldCap);
  dome.name = `${sideName}_CenterDome`;
  dome.position.z = 0.014;
  group.add(dome);

  // 4. Precision inner fine-line Dark Blue concentric accent ring
  const innerBlueGeo = new THREE.TorusGeometry(0.45, 0.017, 10, 56);
  const innerBlue = new THREE.Mesh(innerBlueGeo, materials.fineBlueBorder);
  innerBlue.name = `${sideName}_InnerBlueLine`;
  innerBlue.position.z = 0.044;
  group.add(innerBlue);

  // 5. Center precision acoustic rivet with micro dark-blue collar
  const centerButtonGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.028, 32);
  centerButtonGeo.rotateX(Math.PI / 2);
  const centerButton = new THREE.Mesh(centerButtonGeo, materials.deepAmberBevel);
  centerButton.name = `${sideName}_CenterRivet`;
  centerButton.position.z = 0.082;
  group.add(centerButton);

  const rivetBlueGeo = new THREE.TorusGeometry(0.132, 0.013, 10, 32);
  const rivetBlue = new THREE.Mesh(rivetBlueGeo, materials.fineBlueBorder);
  rivetBlue.name = `${sideName}_RivetBlueLine`;
  rivetBlue.position.z = 0.084;
  group.add(rivetBlue);

  return group;
}

/**
 * Authentic 3D BVA Whistle Model:
 * - Rich Dark Yellow (#D4A000) satin-metallic lacquer PBR body
 * - Razor-sharp Dark Blue (#0A1B42) fine-line 3D borders around front & back silhouettes,
 *   concentric circular drum rings, top acoustic windway frame, mouthpiece lip, and lanyard loop
 * - Completely globe-free, centered precisely at origin (0, 0, 0) via THREE.Box3
 */
export function buildBvaWhistleModel(): {
  root: THREE.Group;
  metadata: WhistleModelMetadata;
} {
  const root = new THREE.Group();
  root.name = 'BVA_Whistle_3D_Root';

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'BVA_Whistle_Assembly';

  // Rich Dark Yellow (#D4A000) Satin-Lacquer PBR Body
  const darkYellowBody = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(WHISTLE_DARK_YELLOW_HEX),
    emissive: new THREE.Color('#6E4C00'),
    emissiveIntensity: 0.14,
    metalness: 0.24,
    roughness: 0.28,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.92
  });

  // Deeper burnished dark-yellow finish for the domed circular faces so contour depth reads crisply
  const richGoldCap = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#C28E00'),
    emissive: new THREE.Color('#5C3E00'),
    emissiveIntensity: 0.12,
    metalness: 0.28,
    roughness: 0.25,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.95
  });

  // Deep golden-amber for secondary bevels, drum rim, and mouthpiece lip grip
  const deepAmberBevel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#9E6E00'),
    emissive: new THREE.Color('#4A3100'),
    emissiveIntensity: 0.10,
    metalness: 0.34,
    roughness: 0.30,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.0
  });

  // Crisp Deep Dark Blue (#0A1B42) Fine-Line Contour Border Material (High Contrast on Light Canvas)
  const fineBlueBorder = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(WHISTLE_BLUE_BORDER_HEX),
    emissive: new THREE.Color('#040D26'),
    emissiveIntensity: 0.18,
    metalness: 0.22,
    roughness: 0.22,
    clearcoat: 0.82,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.0
  });

  // Deep interior acoustic chamber shadow
  const darkChamberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#040A1C'),
    metalness: 0.12,
    roughness: 0.92
  });

  const drumCenterX = -0.38;
  const drumCenterY = -0.14;
  const R = 0.92;

  // 1. Authentic Athletic Whistle Unified Silhouette (Smooth Circular Drum + Sleek Tapered Mouthpiece)
  const mainBodyShape = new THREE.Shape();
  const startAngle = THREE.MathUtils.degToRad(94);
  const endAngle = THREE.MathUtils.degToRad(365);
  mainBodyShape.absarc(drumCenterX, drumCenterY, R, startAngle, endAngle, false);

  // Clean underside curve sweeping smoothly from drum bottom-right into angled mouthpiece tip
  mainBodyShape.quadraticCurveTo(0.62, 0.08, 0.98, 0.26);
  mainBodyShape.lineTo(1.74, 0.56);
  // Crisp tapered mouthpiece tip with ergonomic lip corner
  mainBodyShape.quadraticCurveTo(1.86, 0.62, 1.84, 0.74);
  mainBodyShape.lineTo(1.79, 0.92);
  mainBodyShape.quadraticCurveTo(1.75, 1.02, 1.61, 1.02);
  // Straight athletic top barrel deck back into top of cylindrical drum
  mainBodyShape.lineTo(0.44, 0.88);
  mainBodyShape.quadraticCurveTo(
    0.04,
    0.84,
    drumCenterX + R * Math.cos(startAngle),
    drumCenterY + R * Math.sin(startAngle)
  );
  mainBodyShape.closePath();

  const bodyExtrudeDepth = 0.68;
  const bevelThickness = 0.075;
  const bevelSize = 0.055;
  const mainBodyGeo = new THREE.ExtrudeGeometry(mainBodyShape, {
    depth: bodyExtrudeDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 5,
    curveSegments: 48,
    steps: 1
  });
  mainBodyGeo.translate(0, 0, -bodyExtrudeDepth / 2);

  const mainBodyMesh = new THREE.Mesh(mainBodyGeo, darkYellowBody);
  mainBodyMesh.name = 'Whistle_MainDarkYellowBody';
  bodyGroup.add(mainBodyMesh);

  // 2. Razor-Sharp Fine-Line Royal Blue Silhouette Borders (Front +Z & Back -Z Perimeter Contours)
  const outlineZ = bodyExtrudeDepth / 2 + bevelThickness - 0.008;
  const frontBlueOutline = buildClosedContourTube(
    mainBodyShape,
    outlineZ,
    0.026,
    fineBlueBorder,
    'Whistle_FrontBlueOutline'
  );
  bodyGroup.add(frontBlueOutline);

  const backBlueOutline = buildClosedContourTube(
    mainBodyShape,
    -outlineZ,
    0.026,
    fineBlueBorder,
    'Whistle_BackBlueOutline'
  );
  bodyGroup.add(backBlueOutline);

  // Subtle center spine fine-line blue seam along the outer edge thickness for 360-degree graphic crispness
  const midBlueSeam = buildClosedContourTube(
    mainBodyShape,
    0,
    0.016,
    fineBlueBorder,
    'Whistle_EdgeBlueSeam'
  );
  midBlueSeam.scale.set(1.024, 1.024, 1);
  bodyGroup.add(midBlueSeam);

  // 3. Sculpted Circular Drum Rim Bevels (Front +Z & Back -Z)
  const outerRimGeo = new THREE.TorusGeometry(0.81, 0.055, 16, 56);
  const frontOuterRim = new THREE.Mesh(outerRimGeo, deepAmberBevel);
  frontOuterRim.name = 'Whistle_FrontDrumRim';
  frontOuterRim.position.set(drumCenterX, drumCenterY, outlineZ - 0.01);
  bodyGroup.add(frontOuterRim);

  const backOuterRim = new THREE.Mesh(outerRimGeo, deepAmberBevel);
  backOuterRim.name = 'Whistle_BackDrumRim';
  backOuterRim.position.set(drumCenterX, drumCenterY, -(outlineZ - 0.01));
  bodyGroup.add(backOuterRim);

  // 4. Authentic Top Acoustic Windway Window + Fine Royal-Blue Rim Frame
  const mouthpieceAngle = Math.atan2(1.02 - 0.88, 1.61 - 0.44);

  const windwayBorderGeo = new THREE.BoxGeometry(0.54, 0.09, 0.50);
  const windwayBorder = new THREE.Mesh(windwayBorderGeo, fineBlueBorder);
  windwayBorder.name = 'Whistle_WindwayBlueFrame';
  windwayBorder.position.set(0.88, 0.965, 0);
  windwayBorder.rotation.z = mouthpieceAngle + 0.02;
  bodyGroup.add(windwayBorder);

  const windwayCavityGeo = new THREE.BoxGeometry(0.46, 0.11, 0.41);
  const windwayCavity = new THREE.Mesh(windwayCavityGeo, darkChamberMat);
  windwayCavity.name = 'Whistle_WindwayAperture';
  windwayCavity.position.set(0.88, 0.985, 0);
  windwayCavity.rotation.z = mouthpieceAngle + 0.02;
  bodyGroup.add(windwayCavity);

  // Subtle raised ergonomic mouthpiece lip grip collar + fine blue edge
  const lipCollarGeo = new THREE.BoxGeometry(0.11, 0.44, 0.78);
  const lipCollar = new THREE.Mesh(lipCollarGeo, deepAmberBevel);
  lipCollar.name = 'Whistle_MouthpieceLipRidge';
  lipCollar.position.set(1.66, 0.80, 0);
  lipCollar.rotation.z = mouthpieceAngle + 0.24;
  bodyGroup.add(lipCollar);

  const lipBlueStripeGeo = new THREE.BoxGeometry(0.032, 0.46, 0.81);
  const lipBlueStripe = new THREE.Mesh(lipBlueStripeGeo, fineBlueBorder);
  lipBlueStripe.name = 'Whistle_MouthpieceBlueTrim';
  lipBlueStripe.position.set(1.66, 0.80, 0);
  lipBlueStripe.rotation.z = mouthpieceAngle + 0.24;
  bodyGroup.add(lipBlueStripe);

  // Mouthpiece dark blow-slit opening
  const blowSlitGeo = new THREE.BoxGeometry(0.08, 0.17, 0.46);
  const blowSlit = new THREE.Mesh(blowSlitGeo, darkChamberMat);
  blowSlit.name = 'Whistle_MouthpieceBlowSlit';
  blowSlit.position.set(1.835, 0.78, 0);
  blowSlit.rotation.z = mouthpieceAngle + 0.24;
  bodyGroup.add(blowSlit);

  // 5. Precision Lower-Left Rounded Lanyard Attachment Ring with Fine Blue Contour
  const eyeletNeckGeo = new THREE.CylinderGeometry(0.125, 0.155, 0.30, 24);
  eyeletNeckGeo.rotateZ(THREE.MathUtils.degToRad(56));
  const eyeletNeck = new THREE.Mesh(eyeletNeckGeo, deepAmberBevel);
  eyeletNeck.name = 'Whistle_LanyardNeck';
  eyeletNeck.position.set(-1.14, -0.62, 0);
  bodyGroup.add(eyeletNeck);

  const eyeletRingGeo = new THREE.TorusGeometry(0.22, 0.082, 20, 48);
  const eyeletRing = new THREE.Mesh(eyeletRingGeo, darkYellowBody);
  eyeletRing.name = 'Whistle_LanyardRing';
  eyeletRing.position.set(-1.34, -0.75, 0);
  bodyGroup.add(eyeletRing);

  // Crisp fine-line Royal Blue rings framing both faces of the lanyard loop
  const eyeletBlueGeo = new THREE.TorusGeometry(0.22, 0.022, 12, 48);
  const eyeletFrontBlue = new THREE.Mesh(eyeletBlueGeo, fineBlueBorder);
  eyeletFrontBlue.name = 'Whistle_LanyardFrontBlueLine';
  eyeletFrontBlue.position.set(-1.34, -0.75, 0.072);
  bodyGroup.add(eyeletFrontBlue);

  const eyeletBackBlue = new THREE.Mesh(eyeletBlueGeo, fineBlueBorder);
  eyeletBackBlue.name = 'Whistle_LanyardBackBlueLine';
  eyeletBackBlue.position.set(-1.34, -0.75, -0.072);
  bodyGroup.add(eyeletBackBlue);

  // 6. Sculpted Globe-Free Dark-Yellow Drum Caps with Fine-Line Royal Blue Concentric Borders
  const capMaterials = {
    darkYellowBody,
    richGoldCap,
    deepAmberBevel,
    fineBlueBorder
  };

  const frontCap = buildSculptedDrumCap('FrontDrumCap', capMaterials);
  frontCap.position.set(drumCenterX, drumCenterY, outlineZ - 0.012);
  bodyGroup.add(frontCap);

  const backCap = buildSculptedDrumCap('BackDrumCap', capMaterials);
  backCap.position.set(drumCenterX, drumCenterY, -(outlineZ - 0.012));
  backCap.rotation.y = Math.PI;
  bodyGroup.add(backCap);

  // 7. Compute exact bounding box and center assembly precisely at origin (0,0,0)
  bodyGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(bodyGroup);
  const center = new THREE.Vector3();
  box.getCenter(center);
  bodyGroup.position.sub(center);
  root.add(bodyGroup);
  root.updateMatrixWorld(true);

  const centeredBox = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  centeredBox.getSize(size);
  const sphere = new THREE.Sphere();
  centeredBox.getBoundingSphere(sphere);

  let meshCount = 0;
  let triangleCount = 0;
  let hasFrontGlobe = false;
  let hasBackGlobe = false;
  let hasBlueFineBorder = false;

  root.traverse((obj) => {
    if (obj.name === 'FrontGlobeMedallion') hasFrontGlobe = true;
    if (obj.name === 'BackGlobeMedallion') hasBackGlobe = true;
    if (obj.name === 'Whistle_FrontBlueOutline' || obj.name === 'Whistle_BackBlueOutline') {
      hasBlueFineBorder = true;
    }
    if (obj instanceof THREE.Mesh) {
      meshCount += 1;
      const geom = obj.geometry;
      if (geom.index) {
        triangleCount += geom.index.count / 3;
      } else if (geom.attributes.position) {
        triangleCount += geom.attributes.position.count / 3;
      }
    }
  });

  return {
    root,
    metadata: {
      meshCount,
      triangleCount: Math.round(triangleCount),
      hasFrontGlobe,
      hasBackGlobe,
      hasBlueFineBorder,
      bodyColorHex: WHISTLE_DARK_YELLOW_HEX,
      borderColorHex: WHISTLE_BLUE_BORDER_HEX,
      boundingBoxSize: {
        x: Number(size.x.toFixed(3)),
        y: Number(size.y.toFixed(3)),
        z: Number(size.z.toFixed(3))
      },
      boundingSphereRadius: Number(sphere.radius.toFixed(3))
    }
  };
}
