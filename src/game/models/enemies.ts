import * as THREE from 'three';
import type { TextureLibrary } from '../textures';
import { addPart, createOmnitrixBadge, glowMat, stdMat } from './helpers';

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
  parts: THREE.Object3D[];
}

/** Vilgax Hover Scout Probe — sleek armored white-and-gunmetal sphere with crimson scanner eye & wing blades. */
export function buildScoutProbe(): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.85;
  root.add(body);

  const hull = stdMat(0xd4dce2, 0.3, 0.72);
  const dark = stdMat(0x20262c, 0.42, 0.65);
  const eyeMat = glowMat(0xff2e3b, 0xff1122, 2.2, 0.1);

  addPart(body, new THREE.SphereGeometry(0.62, 16, 12), hull, [0, 0, 0]);
  addPart(body, new THREE.TorusGeometry(0.64, 0.09, 8, 20), dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addPart(body, new THREE.CylinderGeometry(0.28, 0.34, 0.24, 14), dark, [0, 0, 0.5], [Math.PI / 2, 0, 0]);
  addPart(body, new THREE.SphereGeometry(0.22, 12, 10), eyeMat, [0, 0, 0.58], [0, 0, 0], [1, 1, 0.6], false);

  const parts: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const fin = addPart(
      body,
      new THREE.ConeGeometry(0.14, 0.68, 5),
      dark,
      [Math.cos(a) * 0.78, -0.15, Math.sin(a) * 0.78],
      [Math.PI, 0, -Math.cos(a) * 0.5],
    );
    parts.push(fin);
  }
  return { root, body, eyeMat, parts };
}

/** Crab Crawler Walker — aggressive 4-legged charging Vilgax spider droid with amber-red visor. */
export function buildCrabCrawler(): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.85;
  root.add(body);

  const armor = stdMat(0x2b3138, 0.38, 0.75);
  const trim = stdMat(0xc85a17, 0.4, 0.45);
  const eyeMat = glowMat(0xff4d1a, 0xff2200, 2.2, 0.12);

  addPart(body, new THREE.OctahedronGeometry(0.76, 1), armor, [0, 0.2, 0], [0, 0, 0], [1.2, 0.68, 1.35]);
  addPart(body, new THREE.BoxGeometry(0.9, 0.18, 1.1), trim, [0, 0.58, 0]);
  addPart(body, new THREE.BoxGeometry(0.68, 0.16, 0.24), eyeMat, [0, 0.22, 0.92]);
  // Twin front pincer mandibles
  for (const sx of [-1, 1]) {
    addPart(body, new THREE.ConeGeometry(0.14, 0.72, 5), trim, [sx * 0.48, 0.05, 1.02], [Math.PI / 2, 0, sx * -0.25]);
  }
  const parts: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-0.6, 0.5]) {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.72, 0.15, sz);
      body.add(leg);
      addPart(leg, new THREE.CylinderGeometry(0.1, 0.08, 0.78, 6), armor, [sx * 0.32, 0.05, 0], [0, 0, sx * 0.9]);
      addPart(leg, new THREE.ConeGeometry(0.09, 0.92, 6), trim, [sx * 0.7, -0.52, 0], [Math.PI, 0, sx * -0.2]);
      parts.push(leg);
    }
  }
  return { root, body, eyeMat, parts };
}

/** Plasma Mortar Turret — grounded armored artillery pod launching telegraphed area-denial shells. */
export function buildMortarTurret(): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.0;
  root.add(body);

  const metal = stdMat(0x3a434c, 0.35, 0.78);
  const plate = stdMat(0xb6c2cc, 0.32, 0.65);
  const eyeMat = glowMat(0xff2a6d, 0xff0044, 2.2, 0.1);

  addPart(body, new THREE.CylinderGeometry(0.75, 1.08, 0.65, 8), metal, [0, 0.32, 0]);
  addPart(body, new THREE.SphereGeometry(0.68, 12, 10), plate, [0, 0.95, 0]);
  const barrel = new THREE.Group();
  barrel.position.set(0, 1.25, 0);
  body.add(barrel);
  addPart(barrel, new THREE.CylinderGeometry(0.24, 0.3, 1.25, 10), metal, [0, 0.45, 0.45], [0.72, 0, 0]);
  addPart(barrel, new THREE.TorusGeometry(0.28, 0.06, 6, 14), eyeMat, [0, 0.88, 0.88], [0.72, 0, 0]);
  addPart(body, new THREE.SphereGeometry(0.2, 10, 8), eyeMat, [0, 0.98, 0.62]);
  return { root, body, eyeMat, parts: [barrel] };
}

/** Giant Vilgax Mech Droid Boss — towering 6.5m iconic metallic robot from "And Then There Were 10"! */
export function buildGiantMechBoss(): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 3.2;
  root.add(body);

  const steel = stdMat(0xc8d2da, 0.25, 0.82);
  const dark = stdMat(0x1f252b, 0.4, 0.75);
  const bronze = stdMat(0x7a4b2a, 0.38, 0.7);
  const eyeMat = glowMat(0xff1e2d, 0xff0015, 2.8, 0.08);

  // Massive domed upper chassis
  addPart(body, new THREE.CylinderGeometry(1.75, 1.3, 2.2, 14), steel, [0, 1.1, 0]);
  addPart(body, new THREE.SphereGeometry(1.75, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), steel, [0, 2.15, 0]);
  addPart(body, new THREE.TorusGeometry(1.85, 0.22, 10, 24), dark, [0, 1.85, 0], [Math.PI / 2, 0, 0]);
  addPart(body, new THREE.TorusGeometry(1.5, 0.16, 8, 20), bronze, [0, 0.45, 0], [Math.PI / 2, 0, 0]);
  // Giant glowing central cyclops laser eye visor
  addPart(body, new THREE.BoxGeometry(2.1, 0.7, 0.6), dark, [0, 1.45, 1.5]);
  addPart(body, new THREE.SphereGeometry(0.46, 14, 12), eyeMat, [0, 1.45, 1.75], [0, 0, 0], [1.4, 0.75, 0.65], false);
  // Crown twin antenna horns
  for (const sx of [-1, 1]) {
    addPart(body, new THREE.ConeGeometry(0.18, 1.25, 6), dark, [sx * 1.15, 3.6, -0.2], [0, 0, sx * -0.35]);
  }
  // Twin heavy blaster arms
  const armL = new THREE.Group();
  armL.position.set(2.15, 1.45, 0.2);
  body.add(armL);
  addPart(armL, new THREE.SphereGeometry(0.62, 12, 10), dark, [0, 0, 0]);
  addPart(armL, new THREE.CylinderGeometry(0.42, 0.5, 2.3, 10), steel, [0.45, -1.0, 0.35], [0.35, 0, 0.2]);
  addPart(armL, new THREE.CylinderGeometry(0.35, 0.35, 0.4, 10), eyeMat, [0.65, -2.05, 0.78], [0.35, 0, 0.2]);

  const armR = new THREE.Group();
  armR.position.set(-2.15, 1.45, 0.2);
  body.add(armR);
  addPart(armR, new THREE.SphereGeometry(0.62, 12, 10), dark, [0, 0, 0]);
  addPart(armR, new THREE.CylinderGeometry(0.42, 0.5, 2.3, 10), steel, [-0.45, -1.0, 0.35], [0.35, 0, -0.2]);
  addPart(armR, new THREE.CylinderGeometry(0.35, 0.35, 0.4, 10), eyeMat, [-0.65, -2.05, 0.78], [0.35, 0, -0.2]);

  // 3 colossal tripod walker legs
  const parts: THREE.Object3D[] = [armL, armR];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const leg = new THREE.Group();
    leg.position.set(Math.cos(a) * 1.45, -0.1, Math.sin(a) * 1.45);
    body.add(leg);
    const ox = Math.cos(a) * 1.1;
    const oz = Math.sin(a) * 1.1;
    addPart(leg, new THREE.CylinderGeometry(0.38, 0.3, 2.2, 8), dark, [ox * 0.6, -0.85, oz * 0.6], [-Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42]);
    addPart(leg, new THREE.CylinderGeometry(0.32, 0.48, 1.9, 8), steel, [ox * 1.15, -2.25, oz * 1.15]);
    parts.push(leg);
  }
  return { root, body, eyeMat, parts };
}

/** Vilgax Drop-Beacon objective spire (3 placed around the open world). */
export function buildDropBeacon(): { group: THREE.Group; core: THREE.Mesh; beam: THREE.Mesh; coreMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const dark = stdMat(0x1f252c, 0.38, 0.78);
  const metal = stdMat(0x8c9aa6, 0.32, 0.7);
  const coreMat = glowMat(0xff3344, 0xff1122, 2.2, 0.12);

  addPart(group, new THREE.CylinderGeometry(1.1, 1.65, 0.7, 6), dark, [0, 0.35, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    addPart(group, new THREE.BoxGeometry(0.32, 3.8, 0.46), metal, [Math.cos(a) * 0.95, 2.2, Math.sin(a) * 0.95], [0, -a, 0.12]);
  }
  const core = addPart(group, new THREE.OctahedronGeometry(0.72, 0), coreMat, [0, 2.75, 0]);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff2b3d,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.75, 36, 12, 1, true), beamMat);
  beam.position.y = 18;
  group.add(beam);
  return { group, core, beam, coreMat };
}

/** Iconic split metallic Alien Pod carrying the floating Omnitrix in the smoking crater! */
export function buildOmnitrixPod(textures: TextureLibrary): {
  group: THREE.Group;
  watchMesh: THREE.Group;
  beam: THREE.Mesh;
  lidTop: THREE.Mesh;
} {
  const group = new THREE.Group();
  const podOuter = stdMat(0x7c8a92, 0.32, 0.78);
  const podDark = stdMat(0x1b221e, 0.45, 0.65);
  const glowGreen = glowMat(0x7cff1a, 0x52ff00, 2.4, 0.12);

  // Lower metallic cradle hemisphere
  addPart(group, new THREE.SphereGeometry(1.45, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), podOuter, [0, 0.95, 0]);
  addPart(group, new THREE.CylinderGeometry(1.28, 0.9, 0.35, 16), podDark, [0, 0.85, 0]);
  addPart(group, new THREE.TorusGeometry(1.38, 0.11, 8, 22), glowGreen, [0, 0.98, 0], [Math.PI / 2, 0, 0]);

  // Hinged split upper lid resting open at an angle
  const lidTop = addPart(
    group,
    new THREE.SphereGeometry(1.44, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    podOuter,
    [-0.95, 1.85, -0.85],
    [-0.95, 0.4, 1.05],
  );
  addPart(lidTop, new THREE.TorusGeometry(1.36, 0.08, 8, 18), podDark, [0, 0.05, 0], [Math.PI / 2, 0, 0]);

  // Floating rotating miniature Omnitrix watch inside the pod
  const watchMesh = new THREE.Group();
  watchMesh.position.set(0, 1.52, 0);
  group.add(watchMesh);
  addPart(watchMesh, new THREE.CylinderGeometry(0.42, 0.42, 0.55, 18), podDark, [0, 0, 0], [0, 0, Math.PI / 2]);
  addPart(watchMesh, new THREE.CylinderGeometry(0.46, 0.46, 0.09, 18), stdMat(0xcbd6cf, 0.22, 0.85), [0.22, 0, 0], [0, 0, Math.PI / 2]);
  addPart(watchMesh, new THREE.CylinderGeometry(0.46, 0.46, 0.09, 18), stdMat(0xcbd6cf, 0.22, 0.85), [-0.22, 0, 0], [0, 0, Math.PI / 2]);
  const badge = createOmnitrixBadge(textures, 0.34);
  badge.group.position.set(0, 0.39, 0);
  badge.group.rotation.x = -Math.PI / 2;
  watchMesh.add(badge.group);

  // Iconic subtle emerald landmark sky-beacon beam visible from campsite!
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x7cff1a,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.55, 42, 14, 1, true), beamMat);
  beam.position.y = 21;
  group.add(beam);

  return { group, watchMesh, beam, lidTop };
}
