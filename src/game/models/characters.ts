import * as THREE from 'three';
import type { TextureLibrary } from '../textures';
import { addPart, createOmnitrixBadge, glowMat, stdMat, type CharacterRig } from './helpers';

/** 10-year-old Ben Tennyson (classic 2005 summer road trip outfit + optional wrist Omnitrix). */
export function buildBenModel(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.72;
  body.position.y = baseBodyY;
  root.add(body);

  const skin = stdMat(0xf4c29f, 0.72, 0.0);
  const hair = stdMat(0x6b3e22, 0.82, 0.02);
  const shirtWhite = stdMat(0xf2f5f2, 0.78, 0.02);
  const shirtBlack = stdMat(0x161a18, 0.65, 0.05);
  const cargo = stdMat(0x3a4d34, 0.84, 0.02);
  const shoeWhite = stdMat(0xf0f2f0, 0.55, 0.05);
  const eyeWhite = stdMat(0xffffff, 0.25, 0.0);
  const eyeGreen = glowMat(0x28c74a, 0x1ea33b, 0.45, 0.15);

  // Torso (white classic tee with bold black center stripe & black raglan collar)
  addPart(body, new THREE.BoxGeometry(0.46, 0.5, 0.26), shirtWhite, [0, 0.26, 0]);
  addPart(body, new THREE.BoxGeometry(0.16, 0.505, 0.272), shirtBlack, [0, 0.26, 0]);
  addPart(body, new THREE.CylinderGeometry(0.13, 0.16, 0.07, 10), shirtBlack, [0, 0.52, 0]);
  // Neck
  addPart(body, new THREE.CylinderGeometry(0.08, 0.095, 0.1, 10), skin, [0, 0.57, 0]);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  body.add(head);
  addPart(head, new THREE.SphereGeometry(0.21, 16, 14), skin, [0, 0.19, 0.01], [0, 0, 0], [0.96, 1.04, 0.98]);
  // Ears
  addPart(head, new THREE.SphereGeometry(0.048, 8, 8), skin, [-0.2, 0.18, 0]);
  addPart(head, new THREE.SphereGeometry(0.048, 8, 8), skin, [0.2, 0.18, 0]);
  // Expressive green eyes (facing +Z)
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.072, 0.056, 0.03), eyeWhite, [sx * 0.076, 0.21, 0.188]);
    addPart(head, new THREE.BoxGeometry(0.042, 0.044, 0.034), eyeGreen, [sx * 0.074, 0.21, 0.192]);
    addPart(head, new THREE.BoxGeometry(0.082, 0.02, 0.025), hair, [sx * 0.078, 0.262, 0.188], [0, 0, sx * -0.1]);
  }
  // Small confident grin
  addPart(head, new THREE.BoxGeometry(0.09, 0.018, 0.02), stdMat(0x8e4a38, 0.6, 0), [0, 0.11, 0.195]);
  // Signature messy spiky chestnut hair
  addPart(head, new THREE.SphereGeometry(0.225, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hair, [0, 0.22, -0.02]);
  const spikes: Array<[[number, number, number], [number, number, number], number, number]> = [
    [[0, 0.42, 0.06], [0.55, 0, 0], 0.095, 0.2],
    [[-0.12, 0.39, 0.02], [0.25, 0, 0.65], 0.085, 0.19],
    [[0.13, 0.39, 0.01], [0.2, 0, -0.68], 0.085, 0.19],
    [[0.04, 0.41, -0.12], [-0.55, 0, -0.15], 0.095, 0.2],
    [[-0.1, 0.36, -0.14], [-0.65, 0, 0.45], 0.085, 0.18],
    [[0.12, 0.35, -0.14], [-0.65, 0, -0.45], 0.085, 0.18],
    [[-0.08, 0.34, 0.16], [1.1, 0, 0.35], 0.06, 0.14],
    [[0.07, 0.35, 0.15], [1.0, 0, -0.25], 0.058, 0.14],
  ];
  for (const [p, r, rad, h] of spikes) {
    addPart(head, new THREE.ConeGeometry(rad, h, 6), hair, p, r);
  }

  // Left Arm (carries the chunky classic Omnitrix gauntlet!)
  const armL = new THREE.Group();
  armL.position.set(0.29, 0.46, 0);
  body.add(armL);
  addPart(armL, new THREE.CylinderGeometry(0.082, 0.072, 0.18, 10), shirtWhite, [0.02, -0.07, 0]);
  addPart(armL, new THREE.CylinderGeometry(0.062, 0.055, 0.34, 10), skin, [0.02, -0.29, 0]);
  addPart(armL, new THREE.SphereGeometry(0.062, 10, 8), skin, [0.02, -0.48, 0]);

  const wristWatch = new THREE.Group();
  wristWatch.position.set(0.02, -0.37, 0);
  armL.add(wristWatch);
  addPart(wristWatch, new THREE.CylinderGeometry(0.088, 0.084, 0.15, 14), stdMat(0x141915, 0.42, 0.35), [0, 0, 0]);
  addPart(wristWatch, new THREE.CylinderGeometry(0.095, 0.095, 0.025, 14), stdMat(0xc2cfc7, 0.25, 0.8), [0, 0.068, 0]);
  addPart(wristWatch, new THREE.CylinderGeometry(0.095, 0.095, 0.025, 14), stdMat(0xc2cfc7, 0.25, 0.8), [0, -0.068, 0]);
  const badge = createOmnitrixBadge(textures, 0.072);
  badge.group.position.set(0.085, 0, 0.02);
  badge.group.rotation.y = Math.PI / 2 - 0.2;
  wristWatch.add(badge.group);
  wristWatch.visible = false;

  // Right Arm
  const armR = new THREE.Group();
  armR.position.set(-0.29, 0.46, 0);
  body.add(armR);
  addPart(armR, new THREE.CylinderGeometry(0.082, 0.072, 0.18, 10), shirtWhite, [-0.02, -0.07, 0]);
  addPart(armR, new THREE.CylinderGeometry(0.062, 0.055, 0.34, 10), skin, [-0.02, -0.29, 0]);
  addPart(armR, new THREE.SphereGeometry(0.062, 10, 8), skin, [-0.02, -0.48, 0]);

  // Pelvis / Belt
  addPart(body, new THREE.BoxGeometry(0.45, 0.14, 0.26), cargo, [0, -0.04, 0]);

  // Legs (baggy olive cargo pants with side pockets + black/white sneakers)
  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.125, -0.08, 0);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.105, 0.095, 0.52, 10), cargo, [0, -0.26, 0]);
    // Cargo pocket
    addPart(leg, new THREE.BoxGeometry(0.06, 0.15, 0.12), stdMat(0x2e3f29, 0.85, 0.02), [sx * 0.095, -0.25, 0.01]);
    // Sneaker
    addPart(leg, new THREE.BoxGeometry(0.15, 0.12, 0.27), shirtBlack, [0, -0.57, 0.045]);
    addPart(leg, new THREE.BoxGeometry(0.16, 0.045, 0.285), shoeWhite, [0, -0.615, 0.048]);
    addPart(leg, new THREE.BoxGeometry(0.11, 0.05, 0.1), shoeWhite, [0, -0.555, 0.14]);
    return leg;
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  return {
    root,
    body,
    head,
    armL,
    armR,
    legL,
    legR,
    wristWatch,
    badgeMat: badge.faceMat,
    baseBodyY,
  };
}

/** Cousin Gwen Tennyson (classic 2005 blue cat-shirt, white capris, bobbed ginger hair). */
export function buildGwenModel(): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.72;
  body.position.y = baseBodyY;
  root.add(body);

  const skin = stdMat(0xf7c9aa, 0.7, 0);
  const hair = stdMat(0xe05d19, 0.65, 0.04);
  const blueShirt = stdMat(0x2368b8, 0.75, 0.02);
  const whiteCapri = stdMat(0xf0f2f5, 0.75, 0.02);
  const clipBlue = stdMat(0x4cb8ff, 0.3, 0.2);

  addPart(body, new THREE.CylinderGeometry(0.16, 0.22, 0.48, 12), blueShirt, [0, 0.24, 0]);
  // Cute yellow cat icon on shirt front
  addPart(body, new THREE.CircleGeometry(0.065, 10), stdMat(0xffd166, 0.5, 0), [0, 0.28, 0.185]);
  addPart(body, new THREE.CylinderGeometry(0.072, 0.085, 0.09, 10), skin, [0, 0.52, 0]);

  const head = new THREE.Group();
  head.position.set(0, 0.57, 0);
  body.add(head);
  addPart(head, new THREE.SphereGeometry(0.2, 14, 12), skin, [0, 0.18, 0.01]);
  // Ginger bob cut hair
  addPart(head, new THREE.SphereGeometry(0.225, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), hair, [0, 0.22, -0.02]);
  addPart(head, new THREE.CylinderGeometry(0.22, 0.23, 0.16, 12, 1, false, Math.PI * 0.3, Math.PI * 1.4), hair, [0, 0.1, -0.03]);
  // Hair clip
  addPart(head, new THREE.BoxGeometry(0.08, 0.028, 0.03), clipBlue, [0.13, 0.32, 0.15], [0, 0.3, -0.35]);
  // Eyes
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.064, 0.05, 0.025), stdMat(0xffffff, 0.2, 0), [sx * 0.07, 0.2, 0.18]);
    addPart(head, new THREE.BoxGeometry(0.036, 0.04, 0.03), glowMat(0x28c74a, 0x1a9635, 0.35), [sx * 0.07, 0.2, 0.184]);
  }

  const armL = new THREE.Group();
  armL.position.set(0.185, 0.42, 0);
  body.add(armL);
  addPart(armL, new THREE.SphereGeometry(0.068, 8, 8), blueShirt, [0, 0.01, 0]);
  addPart(armL, new THREE.CylinderGeometry(0.056, 0.048, 0.42, 8), blueShirt, [0.015, -0.18, 0]);
  addPart(armL, new THREE.SphereGeometry(0.052, 8, 8), skin, [0.015, -0.42, 0]);

  const armR = new THREE.Group();
  armR.position.set(-0.185, 0.42, 0);
  body.add(armR);
  addPart(armR, new THREE.SphereGeometry(0.068, 8, 8), blueShirt, [0, 0.01, 0]);
  addPart(armR, new THREE.CylinderGeometry(0.056, 0.048, 0.42, 8), blueShirt, [-0.015, -0.18, 0]);
  addPart(armR, new THREE.SphereGeometry(0.052, 8, 8), skin, [-0.015, -0.42, 0]);

  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.1, -0.02, 0);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.085, 0.072, 0.42, 8), whiteCapri, [0, -0.22, 0]);
    addPart(leg, new THREE.CylinderGeometry(0.058, 0.052, 0.2, 8), skin, [0, -0.5, 0]);
    addPart(leg, new THREE.BoxGeometry(0.13, 0.1, 0.24), blueShirt, [0, -0.64, 0.03]);
    return leg;
  };
  return { root, body, head, armL, armR, legL: makeLeg(1), legR: makeLeg(-1), baseBodyY };
}

/** Grandpa Max Tennyson (red floral Hawaiian shirt, khaki pants, stout friendly build). */
export function buildMaxModel(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.88;
  body.position.y = baseBodyY;
  root.add(body);

  const skin = stdMat(0xe5ad88, 0.72, 0);
  const hair = stdMat(0x9aa4ab, 0.78, 0.05);
  const shirt = new THREE.MeshStandardMaterial({ map: textures.hawaiianShirt, color: 0xffffff, roughness: 0.78, metalness: 0.02 });
  const pants = stdMat(0x5b6a7a, 0.85, 0.02);
  const shoe = stdMat(0x3b2c22, 0.7, 0.05);

  // Broad warm belly torso
  addPart(body, new THREE.SphereGeometry(0.38, 14, 12), shirt, [0, 0.32, 0.03], [0, 0, 0], [1.08, 1.15, 0.88]);
  addPart(body, new THREE.CylinderGeometry(0.12, 0.14, 0.1, 10), skin, [0, 0.74, 0]);

  const head = new THREE.Group();
  head.position.set(0, 0.79, 0);
  body.add(head);
  addPart(head, new THREE.BoxGeometry(0.38, 0.38, 0.34), skin, [0, 0.19, 0.01]);
  addPart(head, new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, [0, 0.28, -0.02], [0, 0, 0], [1.02, 0.75, 0.98]);
  addPart(head, new THREE.BoxGeometry(0.12, 0.025, 0.025), stdMat(0x6e4333, 0.7, 0), [0, 0.1, 0.18]);
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.06, 0.036, 0.025), stdMat(0x1e2428, 0.3, 0), [sx * 0.085, 0.22, 0.175]);
    addPart(head, new THREE.BoxGeometry(0.09, 0.028, 0.025), hair, [sx * 0.085, 0.275, 0.175]);
  }

  const makeArm = (sx: number): THREE.Group => {
    const a = new THREE.Group();
    a.position.set(sx * 0.43, 0.58, 0);
    body.add(a);
    addPart(a, new THREE.CylinderGeometry(0.11, 0.1, 0.26, 10), shirt, [sx * 0.02, -0.1, 0]);
    addPart(a, new THREE.CylinderGeometry(0.088, 0.075, 0.34, 10), skin, [sx * 0.02, -0.36, 0]);
    addPart(a, new THREE.SphereGeometry(0.085, 8, 8), skin, [sx * 0.02, -0.56, 0]);
    return a;
  };
  const makeLeg = (sx: number): THREE.Group => {
    const l = new THREE.Group();
    l.position.set(sx * 0.16, -0.08, 0);
    body.add(l);
    addPart(l, new THREE.CylinderGeometry(0.135, 0.12, 0.68, 10), pants, [0, -0.34, 0]);
    addPart(l, new THREE.BoxGeometry(0.19, 0.12, 0.3), shoe, [0, -0.74, 0.05]);
    return l;
  };
  return { root, body, head, armL: makeArm(1), armR: makeArm(-1), legL: makeLeg(1), legR: makeLeg(-1), baseBodyY };
}
