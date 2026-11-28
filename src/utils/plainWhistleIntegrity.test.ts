import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  buildBvaWhistleModel,
  WHISTLE_BLUE_BORDER_HEX,
  WHISTLE_DARK_YELLOW_HEX
} from '../components/three/bvaWhistleGeometry';
import {
  BVA_DEEP_NAVY_HEX,
  BVA_WHISTLE_GOLD_HEX
} from '../components/bva3d/WhistleMaterial';
import {
  buildSharedBvaWhistleInstance,
  collectWhistleMeshNames
} from '../components/bva3d/WhistleModel';

function countTriangles(root: THREE.Object3D): number {
  let total = 0;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const geo = obj.geometry;
      if (geo.index) {
        total += geo.index.count / 3;
      } else {
        const pos = geo.getAttribute('position');
        if (pos) total += pos.count / 3;
      }
    }
  });
  return total;
}

test('Persistent background 3D whistle is 100% identical to the Election Results reference 3D whistle (single source of truth)', () => {
  const reference = buildBvaWhistleModel();
  const background = buildSharedBvaWhistleInstance();

  const refMeshNames = collectWhistleMeshNames(reference.root);
  const bgMeshNames = collectWhistleMeshNames(background.root);

  // Exact same mesh hierarchy, mesh count, and triangle count
  assert.deepEqual(
    bgMeshNames,
    refMeshNames,
    'Background whistle meshes must match Election Results reference whistle 100%'
  );
  assert.equal(background.metadata.meshCount, reference.metadata.meshCount);
  assert.equal(countTriangles(background.root), countTriangles(reference.root));

  // Verify core canonical whistle components exist
  assert.ok(bgMeshNames.includes('Whistle_MainDarkYellowBody'), 'Expected canonical Dark Yellow body');
  assert.ok(bgMeshNames.includes('Whistle_FrontBlueOutline'), 'Expected canonical Dark Blue perimeter outline');
  assert.ok(bgMeshNames.includes('Whistle_FrontDrumRim'), 'Expected canonical concentric drum rim');
  assert.ok(bgMeshNames.includes('Whistle_WindwayBlueFrame'), 'Expected canonical windway blue frame');
  assert.ok(bgMeshNames.includes('Whistle_LanyardRing'), 'Expected canonical lanyard ring');

  // Strictly forbid any globe/world/continent engraving
  const forbiddenPatterns = [/globe/i, /continent/i, /world/i, /engrav/i, /lat_/i, /lon_/i];
  for (const name of bgMeshNames) {
    for (const pattern of forbiddenPatterns) {
      assert.ok(
        !pattern.test(name),
        `Whistle mesh "${name}" violates clean globe-free specification (matched ${pattern})`
      );
    }
  }

  // Exact single-source palette parity (#D4A000 Dark Yellow body + #0A1B42 Dark Blue borders)
  assert.equal(BVA_WHISTLE_GOLD_HEX, WHISTLE_DARK_YELLOW_HEX);
  assert.equal(BVA_DEEP_NAVY_HEX, WHISTLE_BLUE_BORDER_HEX);
  assert.equal(BVA_WHISTLE_GOLD_HEX, '#D4A000');
  assert.equal(BVA_DEEP_NAVY_HEX, '#0A1B42');

  assert.ok(background.materials.primaryBodyMaterial, 'Expected primary body material');
  assert.ok(background.materials.primaryBorderMaterial, 'Expected primary border material');
  assert.equal(
    `#${background.materials.primaryBodyMaterial.color.getHexString().toUpperCase()}`,
    '#D4A000'
  );
  assert.equal(
    `#${background.materials.primaryBorderMaterial.color.getHexString().toUpperCase()}`,
    '#0A1B42'
  );

  // Presence modulation stays strictly opaque at high presence (>= 0.85) and modulates cleanly when receded
  background.materials.applyPresence(1.0);
  assert.equal(background.materials.primaryBodyMaterial.opacity, 1.0);
  assert.equal(background.materials.primaryBodyMaterial.transparent, false);
  assert.equal(background.materials.primaryBodyMaterial.depthWrite, true);

  background.materials.applyPresence(0.5);
  assert.ok(
    background.materials.primaryBodyMaterial.opacity > 0.7 &&
      background.materials.primaryBodyMaterial.opacity < 0.9
  );
  assert.equal(background.materials.primaryBodyMaterial.transparent, true);

  // Clean GPU resource disposal
  background.materials.dispose();
  reference.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m?.dispose());
    }
  });
});
