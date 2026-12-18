import * as THREE from 'three';
import type { TextureLibrary } from '../textures';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head?: THREE.Group;
  jaw?: THREE.Group;
  armL?: THREE.Group;
  armR?: THREE.Group;
  armL2?: THREE.Group; // Four Arms lower left
  armR2?: THREE.Group; // Four Arms lower right
  legL?: THREE.Group;
  legR?: THREE.Group;
  legBL?: THREE.Group; // Wildmutt back left
  legBR?: THREE.Group; // Wildmutt back right
  tail?: THREE.Group;
  tailTip?: THREE.Group;
  wingFL?: THREE.Group;
  wingFR?: THREE.Group;
  wingBL?: THREE.Group;
  wingBR?: THREE.Group;
  visor?: THREE.Object3D; // XLR8 helmet visor
  flames?: THREE.Object3D[]; // Heatblast flickering flames
  wristWatch?: THREE.Object3D; // Ben's Omnitrix gauntlet
  lure?: THREE.Object3D; // Ripjaws angler lure
  eyeTrack?: THREE.Object3D; // Ghostfreak sliding eye
  badgeMat?: THREE.MeshStandardMaterial;
  emissiveParts?: THREE.MeshStandardMaterial[];
  baseBodyY: number;
}

export function stdMat(
  color: number,
  roughness = 0.55,
  metalness = 0.1,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

export function glowMat(
  color: number,
  emissive = color,
  intensity = 1.6,
  roughness = 0.25,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness,
    metalness: 0.1,
    ...extra,
  });
}

export function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1],
  castShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Creates the iconic circular Omnitrix hourglass medallion (faces +Z). */
export function createOmnitrixBadge(
  textures: TextureLibrary,
  radius = 0.11,
): { group: THREE.Group; faceMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const bezelMat = stdMat(0xbac6be, 0.28, 0.78);
  const darkMat = stdMat(0x0d120e, 0.5, 0.2);
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.omnitrixFace,
    emissive: 0x6dff14,
    emissiveMap: textures.omnitrixFace,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.15,
  });
  addPart(group, new THREE.CylinderGeometry(radius * 1.15, radius * 1.2, radius * 0.35, 16), bezelMat, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false);
  addPart(group, new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, radius * 0.4, 16), darkMat, [0, 0, radius * 0.04], [Math.PI / 2, 0, 0], [1, 1, 1], false);
  addPart(group, new THREE.CircleGeometry(radius * 0.94, 16), faceMat, [0, 0, radius * 0.26], [0, 0, 0], [1, 1, 1], false);
  return { group, faceMat };
}

export function createContactShadow(textures: TextureLibrary, radius = 0.95): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  mesh.renderOrder = 1;
  return mesh;
}
