import * as THREE from 'three';
import type { TextureLibrary } from '../textures';
import { addPart, createOmnitrixBadge, glowMat, stdMat, type CharacterRig } from './helpers';

/** 1. HEATBLAST (Pyronite) — dark magma rock plates over glowing bright solar-orange plasma. */
export function buildHeatblast(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.9;
  body.position.y = baseBodyY;
  root.add(body);

  const rock = stdMat(0x2d1310, 0.88, 0.12, { bumpMap: textures.rockBump, bumpScale: 0.06, flatShading: true });
  const magma = glowMat(0xffae19, 0xff6b00, 1.95, 0.25);
  const core = glowMat(0xfff07a, 0xffc400, 2.3, 0.2);
  const flameMat = glowMat(0xffd23f, 0xff5a00, 2.4, 0.1, { transparent: true, opacity: 0.9 });
  const flames: THREE.Object3D[] = [];

  // Glowing tapered athletic torso + dark cracked volcanic armor plates
  addPart(body, new THREE.CylinderGeometry(0.28, 0.18, 0.62, 8), magma, [0, 0.34, 0]);
  addPart(body, new THREE.BoxGeometry(0.54, 0.26, 0.32), rock, [0, 0.5, 0.01]); // chest plate
  addPart(body, new THREE.BoxGeometry(0.38, 0.14, 0.28), rock, [0, 0.27, 0]); // abs plate
  addPart(body, new THREE.BoxGeometry(0.32, 0.14, 0.26), rock, [0, 0.09, 0]); // waist
  // Iconic volcanic shoulder volcanoes
  for (const sx of [-1, 1]) {
    addPart(body, new THREE.ConeGeometry(0.18, 0.28, 6), rock, [sx * 0.36, 0.66, 0], [0, 0, sx * -0.42]);
    const sf = addPart(body, new THREE.ConeGeometry(0.09, 0.22, 6), flameMat, [sx * 0.42, 0.8, 0], [0, 0, sx * -0.35], [1, 1, 1], false);
    flames.push(sf);
  }
  // Omnitrix badge on center chest
  const badge = createOmnitrixBadge(textures, 0.1);
  badge.group.position.set(0, 0.49, 0.18);
  body.add(badge.group);

  // Flaming head
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  body.add(head);
  addPart(head, new THREE.DodecahedronGeometry(0.19, 0), core, [0, 0.2, 0]);
  // Dark jaw/cheek mask ridges
  addPart(head, new THREE.BoxGeometry(0.28, 0.08, 0.24), rock, [0, 0.09, 0.02]);
  // Sharp glowing yellow-white eyes
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.08, 0.04, 0.04), glowMat(0xffffff, 0xfff8b0, 3.0), [sx * 0.08, 0.22, 0.17], [0, 0, sx * -0.25]);
  }
  // Blazing crown of flames
  const crownOffsets: Array<[number, number, number, number, number, number]> = [
    [0, 0.44, -0.02, 0.15, 0.38, 0],
    [-0.1, 0.39, -0.05, 0.1, 0.28, 0.35],
    [0.1, 0.39, -0.05, 0.1, 0.28, -0.35],
    [0, 0.37, -0.15, 0.12, 0.3, -0.5],
  ];
  for (const [x, y, z, r, h, rz] of crownOffsets) {
    const f = addPart(head, new THREE.ConeGeometry(r, h, 6), flameMat, [x, y, z], [0, 0, rz], [1, 1, 1], false);
    flames.push(f);
  }

  const makeArm = (sx: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.38, 0.56, 0);
    body.add(arm);
    addPart(arm, new THREE.CylinderGeometry(0.095, 0.08, 0.28, 7), magma, [sx * 0.03, -0.14, 0]);
    addPart(arm, new THREE.CylinderGeometry(0.115, 0.105, 0.3, 7), rock, [sx * 0.03, -0.4, 0]);
    addPart(arm, new THREE.CylinderGeometry(0.1, 0.09, 0.06, 7), core, [sx * 0.03, -0.28, 0]);
    addPart(arm, new THREE.DodecahedronGeometry(0.095, 0), core, [sx * 0.03, -0.58, 0]);
    return arm;
  };
  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.15, -0.04, 0);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.12, 0.095, 0.4, 7), magma, [0, -0.2, 0]);
    addPart(leg, new THREE.CylinderGeometry(0.135, 0.11, 0.4, 7), rock, [0, -0.56, 0]);
    addPart(leg, new THREE.BoxGeometry(0.19, 0.12, 0.3), rock, [0, -0.8, 0.06]);
    addPart(leg, new THREE.BoxGeometry(0.14, 0.05, 0.14), core, [0, -0.82, 0.17]);
    return leg;
  };

  return {
    root,
    body,
    head,
    armL: makeArm(1),
    armR: makeArm(-1),
    legL: makeLeg(1),
    legR: makeLeg(-1),
    flames,
    badgeMat: badge.faceMat,
    emissiveParts: [magma, core, flameMat],
    baseBodyY,
  };
}

/** 2. FOUR ARMS (Tetramand) — towering crimson powerhouse with 4 muscular articulated arms & 4 yellow eyes. */
export function buildFourArms(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.88;
  body.position.y = baseBodyY;
  root.add(body);

  const skin = stdMat(0xc9222b, 0.62, 0.05);
  const skinDark = stdMat(0x8c141c, 0.7, 0.05);
  const white = stdMat(0xf2f4f2, 0.72, 0.02);
  const black = stdMat(0x141716, 0.55, 0.1);
  const eyeYellow = glowMat(0xffe135, 0xffb700, 1.4, 0.2);

  // Massive heroic V-tapered torso (white sleeveless shirt + iconic black center stripe)
  addPart(body, new THREE.CylinderGeometry(0.46, 0.29, 0.82, 12), white, [0, 0.44, 0], [0, 0, 0], [1.15, 1, 0.72]);
  addPart(body, new THREE.CylinderGeometry(0.24, 0.16, 0.835, 8), black, [0, 0.44, 0], [0, 0, 0], [0.72, 1, 1.48]);
  // Huge crimson traps & shoulder caps
  addPart(body, new THREE.SphereGeometry(0.28, 12, 10), skin, [0, 0.84, -0.02], [0, 0, 0], [1.85, 0.55, 1.0]);
  // Belt
  addPart(body, new THREE.CylinderGeometry(0.32, 0.34, 0.16, 10), black, [0, 0.02, 0], [0, 0, 0], [1.12, 1, 0.82]);

  // Head with iconic black dorsal stripe & 4 yellow eyes
  const head = new THREE.Group();
  head.position.set(0, 0.92, 0.05);
  body.add(head);
  addPart(head, new THREE.BoxGeometry(0.34, 0.36, 0.32), skin, [0, 0.18, 0]);
  addPart(head, new THREE.BoxGeometry(0.08, 0.39, 0.35), black, [0, 0.2, 0]); // classic head stripe
  addPart(head, new THREE.ConeGeometry(0.07, 0.14, 5), black, [0, 0.43, -0.06], [-0.4, 0, 0]); // topknot crest
  // 4 glowing yellow eyes (upper + lower pairs)
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.065, 0.036, 0.03), eyeYellow, [sx * 0.1, 0.24, 0.16]);
    addPart(head, new THREE.BoxGeometry(0.05, 0.028, 0.03), eyeYellow, [sx * 0.085, 0.18, 0.162]);
  }
  addPart(head, new THREE.BoxGeometry(0.18, 0.035, 0.03), skinDark, [0, 0.08, 0.162]);

  const makeMuscularArm = (sx: number, y: number, x: number, scale = 1, withBadge = false): { g: THREE.Group; faceMat?: THREE.MeshStandardMaterial } => {
    const arm = new THREE.Group();
    arm.position.set(sx * x, y, 0);
    body.add(arm);
    addPart(arm, new THREE.SphereGeometry(0.18 * scale, 10, 8), skin, [sx * 0.04, -0.04, 0]);
    addPart(arm, new THREE.CylinderGeometry(0.145 * scale, 0.125 * scale, 0.32 * scale, 10), skin, [sx * 0.08, -0.22 * scale, 0]);
    // Massive forearm with fingerless black glove & white stripe
    addPart(arm, new THREE.CylinderGeometry(0.16 * scale, 0.135 * scale, 0.36 * scale, 10), black, [sx * 0.09, -0.52 * scale, 0.04]);
    addPart(arm, new THREE.CylinderGeometry(0.166 * scale, 0.166 * scale, 0.05 * scale, 10), white, [sx * 0.09, -0.4 * scale, 0.04]);
    // Giant clenched red fist
    addPart(arm, new THREE.BoxGeometry(0.24 * scale, 0.22 * scale, 0.24 * scale), skin, [sx * 0.09, -0.74 * scale, 0.05]);
    // Forearm ridge spikes
    addPart(arm, new THREE.ConeGeometry(0.035 * scale, 0.09 * scale, 5), white, [sx * 0.22 * scale, -0.48 * scale, -0.05], [0, 0, sx * -1.3]);
    let faceMat: THREE.MeshStandardMaterial | undefined;
    if (withBadge) {
      const b = createOmnitrixBadge(textures, 0.11);
      b.group.position.set(sx * 0.21, -0.04, 0.05);
      b.group.rotation.y = sx * (Math.PI / 2 - 0.2);
      arm.add(b.group);
      faceMat = b.faceMat;
    }
    return { g: arm, faceMat };
  };

  // Upper arms (Omnitrix on upper left shoulder)
  const uL = makeMuscularArm(1, 0.8, 0.56, 1.05, true);
  const uR = makeMuscularArm(-1, 0.8, 0.56, 1.05, false);
  // Lower arms
  const lL = makeMuscularArm(1, 0.42, 0.46, 0.92, false);
  const lR = makeMuscularArm(-1, 0.42, 0.46, 0.92, false);

  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.2, -0.06, 0);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.18, 0.145, 0.46, 10), black, [0, -0.24, 0]);
    addPart(leg, new THREE.CylinderGeometry(0.155, 0.135, 0.36, 10), skin, [0, -0.6, 0]);
    addPart(leg, new THREE.BoxGeometry(0.24, 0.14, 0.34), skinDark, [0, -0.78, 0.06]);
    return leg;
  };

  return {
    root,
    body,
    head,
    armL: uL.g,
    armR: uR.g,
    armL2: lL.g,
    armR2: lR.g,
    legL: makeLeg(1),
    legR: makeLeg(-1),
    badgeMat: uL.faceMat,
    baseBodyY,
  };
}

/** 3. XLR8 (Kineceleran) — sleek raptor speedster with pointed visor helmet, striped tail & kinetic foot wheels. */
export function buildXLR8(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.86;
  body.position.y = baseBodyY;
  root.add(body);

  const black = stdMat(0x10141a, 0.32, 0.35);
  const blue = stdMat(0x1d88e5, 0.35, 0.22);
  const white = stdMat(0xf0f4f8, 0.45, 0.1);
  const visorMat = glowMat(0x28b8ff, 0x0f78d4, 0.9, 0.12, { metalness: 0.65 });
  const wheelMat = glowMat(0x1f2833, 0x2596ff, 0.55, 0.15, { metalness: 0.85 });

  // Sleek forward-leaning raptor torso
  addPart(body, new THREE.CylinderGeometry(0.22, 0.15, 0.58, 10), black, [0, 0.34, 0.08], [0.36, 0, 0]);
  // Classic white chest triangle with black stripe
  addPart(body, new THREE.BoxGeometry(0.26, 0.42, 0.08), white, [0, 0.36, 0.26], [0.36, 0, 0]);
  const badge = createOmnitrixBadge(textures, 0.095);
  badge.group.position.set(0, 0.4, 0.32);
  badge.group.rotation.x = -0.3;
  body.add(badge.group);

  // Elongated aerodynamic pointed helmet head
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.22);
  body.add(head);
  addPart(head, new THREE.SphereGeometry(0.17, 12, 10), blue, [0, 0.14, 0.02]);
  // Swept-back pointed speed cone
  addPart(head, new THREE.ConeGeometry(0.19, 0.66, 10), black, [0, 0.24, -0.22], [-1.18, 0, 0]);
  // Sliding armored visor with blue eye slits
  const visor = new THREE.Group();
  visor.position.set(0, 0.15, 0.16);
  head.add(visor);
  addPart(visor, new THREE.BoxGeometry(0.28, 0.16, 0.14), black, [0, 0, 0]);
  addPart(visor, new THREE.BoxGeometry(0.24, 0.055, 0.06), visorMat, [0, 0.02, 0.06]);
  // Green eyes visible slightly when visor lifts
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.05, 0.03, 0.02), glowMat(0x52ff75, 0x22cc44, 1.4), [sx * 0.065, 0.16, 0.18]);
  }

  // Long black-and-blue striped counterbalance tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.14, -0.14);
  body.add(tail);
  for (let i = 0; i < 6; i++) {
    const r1 = 0.14 * (1 - i * 0.13);
    const r2 = 0.14 * (1 - (i + 1) * 0.13);
    addPart(tail, new THREE.CylinderGeometry(r2, r1, 0.24, 8), i % 2 === 0 ? black : blue, [0, -0.02 * i, -0.12 - i * 0.22], [-Math.PI / 2, 0, 0]);
  }
  const tailTip = new THREE.Group();
  tailTip.position.set(0, -0.12, -1.44);
  tail.add(tailTip);
  addPart(tailTip, new THREE.ConeGeometry(0.04, 0.26, 6), blue, [0, 0, -0.12], [-Math.PI / 2, 0, 0]);

  // Scythe-clawed arms
  const makeArm = (sx: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.26, 0.48, 0.12);
    body.add(arm);
    addPart(arm, new THREE.CylinderGeometry(0.055, 0.045, 0.28, 8), black, [sx * 0.03, -0.14, 0.02]);
    addPart(arm, new THREE.CylinderGeometry(0.05, 0.038, 0.26, 8), blue, [sx * 0.03, -0.34, 0.1], [0.55, 0, 0]);
    for (let c = -1; c <= 1; c++) {
      addPart(arm, new THREE.ConeGeometry(0.018, 0.18, 5), black, [sx * 0.03 + c * 0.028, -0.5, 0.2], [0.85, 0, 0]);
    }
    return arm;
  };

  // Digitigrade raptor legs with glowing kinetic sphere roller wheels
  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.14, 0.04, -0.02);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.11, 0.075, 0.36, 8), black, [0, -0.18, 0.08], [0.45, 0, 0]);
    addPart(leg, new THREE.CylinderGeometry(0.065, 0.045, 0.38, 8), black, [0, -0.48, 0.04], [-0.42, 0, 0]);
    // Toe claw housing + iconic black roller ball wheel
    addPart(leg, new THREE.BoxGeometry(0.14, 0.08, 0.22), black, [0, -0.68, 0.06]);
    addPart(leg, new THREE.SphereGeometry(0.125, 12, 10), wheelMat, [0, -0.77, 0.06]);
    return leg;
  };

  return {
    root,
    body,
    head,
    visor,
    tail,
    tailTip,
    armL: makeArm(1),
    armR: makeArm(-1),
    legL: makeLeg(1),
    legR: makeLeg(-1),
    badgeMat: badge.faceMat,
    emissiveParts: [visorMat],
    baseBodyY,
  };
}

/** 4. DIAMONDHEAD (Petrosapien) — faceted teal crystal titan with back spires, asymmetrical B/W tunic & crystal blade. */
export function buildDiamondhead(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.88;
  body.position.y = baseBodyY;
  root.add(body);

  const crystal = stdMat(0x2ce8cc, 0.14, 0.35, { flatShading: true, emissive: 0x0b7a6b, emissiveIntensity: 0.4 });
  const crystalBright = glowMat(0x88fff0, 0x20e3c2, 0.85, 0.08, { flatShading: true, metalness: 0.4 });
  const white = stdMat(0xf0f4f4, 0.65, 0.05);
  const black = stdMat(0x131718, 0.52, 0.12);

  // Broad muscular half-black / half-white tunic torso
  addPart(body, new THREE.BoxGeometry(0.32, 0.66, 0.34), black, [-0.16, 0.35, 0]);
  addPart(body, new THREE.BoxGeometry(0.32, 0.66, 0.34), white, [0.16, 0.35, 0]);
  addPart(body, new THREE.BoxGeometry(0.68, 0.14, 0.36), black, [0, 0.0, 0]);
  // Broad crystalline shoulders
  for (const sx of [-1, 1]) {
    addPart(body, new THREE.OctahedronGeometry(0.22, 0), crystal, [sx * 0.42, 0.62, 0], [0, 0, sx * -0.3], [1.1, 0.85, 0.9]);
  }
  // Iconic 4 sharp crystal shards jutting from the back!
  for (const sx of [-1, 1]) {
    addPart(body, new THREE.ConeGeometry(0.11, 0.56, 5), crystalBright, [sx * 0.16, 0.72, -0.24], [-0.55, 0, sx * -0.22]);
    addPart(body, new THREE.ConeGeometry(0.085, 0.38, 5), crystal, [sx * 0.22, 0.42, -0.22], [-0.85, 0, sx * -0.35]);
  }
  // Omnitrix badge on left chest
  const badge = createOmnitrixBadge(textures, 0.098);
  badge.group.position.set(0.16, 0.46, 0.185);
  body.add(badge.group);

  // Faceted angular crystal head with swept crest
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0);
  body.add(head);
  addPart(head, new THREE.OctahedronGeometry(0.23, 0), crystal, [0, 0.2, 0.02], [0, 0.4, 0], [0.9, 1.15, 0.95]);
  addPart(head, new THREE.ConeGeometry(0.13, 0.34, 4), crystalBright, [0, 0.44, -0.05], [-0.35, Math.PI / 4, 0]);
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.075, 0.035, 0.04), glowMat(0xfff566, 0xffd000, 1.6), [sx * 0.075, 0.22, 0.19]);
  }

  // Left arm (heavy faceted crystal gauntlet)
  const armL = new THREE.Group();
  armL.position.set(0.46, 0.56, 0);
  body.add(armL);
  addPart(armL, new THREE.CylinderGeometry(0.11, 0.095, 0.32, 6), crystal, [0.04, -0.18, 0]);
  addPart(armL, new THREE.CylinderGeometry(0.145, 0.12, 0.36, 6), crystal, [0.04, -0.48, 0]);
  addPart(armL, new THREE.OctahedronGeometry(0.14, 0), crystalBright, [0.04, -0.7, 0]);

  // Right arm (morphs into iconic sharp diamond sword blade!)
  const armR = new THREE.Group();
  armR.position.set(-0.46, 0.56, 0);
  body.add(armR);
  addPart(armR, new THREE.CylinderGeometry(0.11, 0.095, 0.32, 6), crystal, [-0.04, -0.18, 0]);
  addPart(armR, new THREE.ConeGeometry(0.14, 0.68, 4), crystalBright, [-0.04, -0.58, 0.05], [Math.PI, Math.PI / 4, 0]);

  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.18, -0.06, 0);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.145, 0.12, 0.42, 6), black, [0, -0.22, 0]);
    addPart(leg, new THREE.CylinderGeometry(0.135, 0.11, 0.38, 6), crystal, [0, -0.58, 0]);
    addPart(leg, new THREE.BoxGeometry(0.22, 0.13, 0.32), crystal, [0, -0.78, 0.06]);
    return leg;
  };

  return {
    root,
    body,
    head,
    armL,
    armR,
    legL: makeLeg(1),
    legR: makeLeg(-1),
    badgeMat: badge.faceMat,
    emissiveParts: [crystalBright],
    baseBodyY,
  };
}

/** 5. WILDMUTT (Vulpimancer) — eyeless quadrupedal orange alien hound with jagged dorsal mane, fangs & gill slits. */
export function buildWildmutt(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.68;
  body.position.y = baseBodyY;
  root.add(body);

  const fur = stdMat(0xe87212, 0.85, 0.02, { flatShading: true });
  const furDark = stdMat(0xb04808, 0.9, 0.02, { flatShading: true });
  const fang = stdMat(0xfff9ee, 0.3, 0.05);
  const gill = glowMat(0x3a0f08, 0xff5a1f, 0.75, 0.4);
  const black = stdMat(0x161a18, 0.6, 0.1);
  const white = stdMat(0xf0f2f0, 0.6, 0.05);

  // Muscular arched beast barrel chest (horizontal along Z, facing +Z)
  addPart(body, new THREE.SphereGeometry(0.38, 12, 10), fur, [0, 0.18, 0.25], [0, 0, 0], [1.08, 1.0, 1.3]);
  addPart(body, new THREE.CylinderGeometry(0.28, 0.22, 0.65, 10), fur, [0, 0.1, -0.25], [Math.PI / 2 - 0.18, 0, 0]);
  // Spiky dark-orange dorsal mane ridge
  for (let i = 0; i < 6; i++) {
    addPart(body, new THREE.ConeGeometry(0.11, 0.28 - i * 0.02, 5), furDark, [0, 0.52 - i * 0.04, 0.42 - i * 0.18], [-0.45, 0, 0]);
  }
  // Eyeless snarling canine head with hinged lower jaw
  const head = new THREE.Group();
  head.position.set(0, 0.28, 0.64);
  body.add(head);
  addPart(head, new THREE.BoxGeometry(0.42, 0.24, 0.46), fur, [0, 0.12, 0.14]);
  addPart(head, new THREE.BoxGeometry(0.34, 0.14, 0.28), furDark, [0, 0.16, 0.38]);
  // Upper fangs & pink gums
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.ConeGeometry(0.032, 0.12, 4), fang, [sx * 0.12, -0.02, 0.42], [Math.PI, 0, 0]);
    // 3 iconic glowing sensory gill slits on each side of neck!
    for (let g = 0; g < 3; g++) {
      addPart(head, new THREE.BoxGeometry(0.03, 0.12, 0.04), gill, [sx * 0.22, 0.06, -0.02 - g * 0.08], [0, 0, sx * 0.2]);
    }
  }
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.02, 0.06);
  head.add(jaw);
  addPart(jaw, new THREE.BoxGeometry(0.34, 0.12, 0.42), furDark, [0, -0.04, 0.2]);
  for (const sx of [-1, 1]) {
    addPart(jaw, new THREE.ConeGeometry(0.03, 0.11, 4), fang, [sx * 0.1, 0.06, 0.36]);
  }

  // Massive front forelegs (Omnitrix shoulder pauldron on left foreleg!)
  const makeForeleg = (sx: number, withBadge: boolean): { g: THREE.Group; faceMat?: THREE.MeshStandardMaterial } => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.38, 0.18, 0.36);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.15, 0.11, 0.42, 8), fur, [sx * 0.04, -0.22, 0]);
    addPart(leg, new THREE.CylinderGeometry(0.13, 0.11, 0.38, 8), furDark, [sx * 0.04, -0.58, 0.04]);
    // 3 big black claws
    for (let c = -1; c <= 1; c++) {
      addPart(leg, new THREE.ConeGeometry(0.032, 0.16, 4), black, [sx * 0.04 + c * 0.065, -0.78, 0.16], [Math.PI / 2, 0, 0]);
    }
    let faceMat: THREE.MeshStandardMaterial | undefined;
    if (withBadge) {
      addPart(leg, new THREE.CylinderGeometry(0.175, 0.165, 0.18, 10), black, [sx * 0.04, -0.1, 0]);
      addPart(leg, new THREE.CylinderGeometry(0.182, 0.182, 0.04, 10), white, [sx * 0.04, -0.02, 0]);
      const b = createOmnitrixBadge(textures, 0.095);
      b.group.position.set(sx * 0.21, -0.1, 0.03);
      b.group.rotation.y = sx * Math.PI / 2;
      leg.add(b.group);
      faceMat = b.faceMat;
    }
    return { g: leg, faceMat };
  };
  const fl = makeForeleg(1, true);
  const fr = makeForeleg(-1, false);

  const makeHindLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.28, 0.06, -0.45);
    body.add(leg);
    addPart(leg, new THREE.CylinderGeometry(0.14, 0.095, 0.36, 8), fur, [0, -0.18, 0.04], [0.35, 0, 0]);
    addPart(leg, new THREE.CylinderGeometry(0.095, 0.075, 0.36, 8), furDark, [0, -0.48, -0.02], [-0.28, 0, 0]);
    addPart(leg, new THREE.BoxGeometry(0.16, 0.09, 0.22), black, [0, -0.68, 0.06]);
    return leg;
  };

  return {
    root,
    body,
    head,
    jaw,
    legL: fl.g,
    legR: fr.g,
    legBL: makeHindLeg(1),
    legBR: makeHindLeg(-1),
    badgeMat: fl.faceMat,
    baseBodyY,
  };
}
