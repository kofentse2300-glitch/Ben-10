import * as THREE from 'three';
import type { TextureLibrary } from '../textures';
import { addPart, createOmnitrixBadge, glowMat, stdMat, type CharacterRig } from './helpers';

/** 6. GREY MATTER (Galvan) — tiny amphibious genius with oversized domed head, rectangular horizontal-slit eyes & back badge. */
export function buildGreyMatter(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.72;
  body.position.y = baseBodyY;
  root.add(body);

  const skin = stdMat(0x8fa399, 0.62, 0.05);
  const white = stdMat(0xf0f4f2, 0.68, 0.04);
  const black = stdMat(0x141816, 0.55, 0.1);
  const eyeYellow = glowMat(0xd4ff33, 0xa8e600, 1.35, 0.15);

  // Small sleek classic jumpsuit torso
  addPart(body, new THREE.CylinderGeometry(0.2, 0.17, 0.44, 10), white, [0, 0.22, 0]);
  addPart(body, new THREE.BoxGeometry(0.11, 0.45, 0.36), black, [0, 0.22, 0]);
  // Omnitrix badge on upper back (canon!)
  const badge = createOmnitrixBadge(textures, 0.11);
  badge.group.position.set(0, 0.28, -0.2);
  badge.group.rotation.y = Math.PI;
  body.add(badge.group);

  // Oversized frog-like domed Galvan cranium
  const head = new THREE.Group();
  head.position.set(0, 0.48, 0.02);
  body.add(head);
  addPart(head, new THREE.SphereGeometry(0.4, 16, 14), skin, [0, 0.26, -0.02], [0, 0, 0], [1.22, 0.88, 1.04]);
  // Wide frog jaw
  addPart(head, new THREE.SphereGeometry(0.32, 12, 10), stdMat(0xa9bbb2, 0.65, 0.02), [0, 0.08, 0.08], [0, 0, 0], [1.18, 0.48, 0.85]);
  // Giant iconic yellow rectangular eyes with vertical black slits
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.24, 0.14, 0.1), eyeYellow, [sx * 0.22, 0.26, 0.33], [0, sx * 0.28, sx * -0.1]);
    addPart(head, new THREE.BoxGeometry(0.035, 0.145, 0.115), black, [sx * 0.22, 0.26, 0.335], [0, sx * 0.28, sx * -0.1]);
  }
  // Subtle forehead gill ridges
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.BoxGeometry(0.06, 0.03, 0.12), stdMat(0x697a72, 0.7, 0), [sx * 0.46, 0.2, 0.02]);
  }

  const makeArm = (sx: number): THREE.Group => {
    const a = new THREE.Group();
    a.position.set(sx * 0.24, 0.38, 0);
    body.add(a);
    addPart(a, new THREE.CylinderGeometry(0.065, 0.05, 0.42, 8), skin, [sx * 0.04, -0.2, 0]);
    addPart(a, new THREE.SphereGeometry(0.075, 8, 8), skin, [sx * 0.05, -0.44, 0.02]);
    return a;
  };
  const makeLeg = (sx: number): THREE.Group => {
    const l = new THREE.Group();
    l.position.set(sx * 0.13, -0.02, 0);
    body.add(l);
    addPart(l, new THREE.CylinderGeometry(0.09, 0.065, 0.48, 8), black, [0, -0.24, 0]);
    addPart(l, new THREE.BoxGeometry(0.18, 0.09, 0.32), skin, [0, -0.58, 0.08]); // webbed frog feet
    return l;
  };

  return { root, body, head, armL: makeArm(1), armR: makeArm(-1), legL: makeLeg(1), legR: makeLeg(-1), badgeMat: badge.faceMat, baseBodyY };
}

/** 7. UPGRADE (Galvanic Mechamorph) — glossy liquid-metal black circuit-line exterior, white inner belly, single glowing green ring eye. */
export function buildUpgrade(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.88;
  body.position.y = baseBodyY;
  root.add(body);

  const circuit = new THREE.MeshStandardMaterial({
    map: textures.upgradeCircuit,
    emissive: 0x39ff14,
    emissiveMap: textures.upgradeEmissive,
    emissiveIntensity: 1.55,
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.72,
  });
  const white = stdMat(0xf4f7f4, 0.25, 0.22);
  const ringGreen = glowMat(0x5dff36, 0x39ff14, 2.5, 0.1);
  const blackCore = stdMat(0x050805, 0.2, 0.6);

  // Sleek liquid-metal torso (black circuit outer shell + bright white vertical belly stripe)
  addPart(body, new THREE.CylinderGeometry(0.29, 0.19, 0.68, 14), circuit, [0, 0.36, 0], [0, 0, 0], [1.1, 1, 0.78]);
  addPart(body, new THREE.CapsuleGeometry(0.13, 0.42, 6, 12), white, [0, 0.34, 0.15], [0, 0, 0], [1.05, 1, 0.65]);
  // Classic Omnitrix badge on center chest
  const badge = createOmnitrixBadge(textures, 0.1);
  badge.group.position.set(0, 0.44, 0.26);
  body.add(badge.group);

  // Smooth domed head with signature glowing green concentric ring eye!
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0);
  body.add(head);
  addPart(head, new THREE.SphereGeometry(0.21, 16, 14), circuit, [0, 0.2, 0], [0, 0, 0], [0.95, 1.08, 0.98]);
  addPart(head, new THREE.CircleGeometry(0.115, 20), blackCore, [0, 0.21, 0.204]);
  addPart(head, new THREE.TorusGeometry(0.088, 0.024, 8, 22), ringGreen, [0, 0.21, 0.21]);

  const makeArm = (sx: number): THREE.Group => {
    const a = new THREE.Group();
    a.position.set(sx * 0.35, 0.62, 0);
    body.add(a);
    addPart(a, new THREE.CapsuleGeometry(0.09, 0.48, 6, 10), circuit, [sx * 0.03, -0.32, 0]);
    addPart(a, new THREE.CapsuleGeometry(0.055, 0.36, 4, 8), white, [sx * 0.03, -0.34, 0.055]);
    return a;
  };
  const makeLeg = (sx: number): THREE.Group => {
    const l = new THREE.Group();
    l.position.set(sx * 0.15, -0.02, 0);
    body.add(l);
    addPart(l, new THREE.CapsuleGeometry(0.105, 0.6, 6, 10), circuit, [0, -0.38, 0]);
    addPart(l, new THREE.CapsuleGeometry(0.06, 0.48, 4, 8), white, [0, -0.38, 0.07]);
    addPart(l, new THREE.BoxGeometry(0.18, 0.1, 0.28), white, [0, -0.78, 0.06]);
    return l;
  };

  return {
    root,
    body,
    head,
    armL: makeArm(1),
    armR: makeArm(-1),
    legL: makeLeg(1),
    legR: makeLeg(-1),
    badgeMat: badge.faceMat,
    emissiveParts: [ringGreen, circuit],
    baseBodyY,
  };
}

/** 8. STINKFLY (Lepidopterran) — flying insectoid with 4 fluttering veined wings, 4 eyestalks, razor stinger tail & forehead badge. */
export function buildStinkfly(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 1.25; // hovers above ground!
  body.position.y = baseBodyY;
  root.add(body);

  const chitin = stdMat(0x5a7d2b, 0.48, 0.15);
  const chitinDark = stdMat(0x2e4214, 0.52, 0.18);
  const white = stdMat(0xf0f4ee, 0.65, 0.05);
  const black = stdMat(0x141814, 0.5, 0.15);
  const eyeOrange = glowMat(0xffae1a, 0xff7700, 1.5, 0.15);
  const wingMat = stdMat(0xd6f2a8, 0.22, 0.1, { transparent: true, opacity: 0.72, side: THREE.DoubleSide });

  // Horizontal segmented insect thorax (white & black classic suit stripe) + abdomen
  addPart(body, new THREE.CylinderGeometry(0.24, 0.22, 0.62, 10), white, [0, 0.12, 0.2], [Math.PI / 2 - 0.15, 0, 0]);
  addPart(body, new THREE.BoxGeometry(0.16, 0.5, 0.64), black, [0, 0.12, 0.2], [-0.15, 0, 0]);
  // Bulging olive segmented abdomen
  addPart(body, new THREE.SphereGeometry(0.32, 12, 10), chitin, [0, 0.02, -0.34], [0, 0, 0], [0.95, 0.85, 1.38]);
  addPart(body, new THREE.TorusGeometry(0.29, 0.04, 6, 14), chitinDark, [0, 0.02, -0.3]);

  // Flat insect head with Omnitrix badge on FOREHEAD + 4 eyestalks!
  const head = new THREE.Group();
  head.position.set(0, 0.22, 0.58);
  body.add(head);
  addPart(head, new THREE.SphereGeometry(0.24, 12, 10), black, [0, 0.02, 0.04], [0, 0, 0], [1.25, 0.68, 0.92]);
  const badge = createOmnitrixBadge(textures, 0.095);
  badge.group.position.set(0, 0.18, 0.08);
  badge.group.rotation.x = -Math.PI / 2 + 0.35;
  head.add(badge.group);
  // 4 articulated eyestalks (2 per side)
  for (const sx of [-1, 1]) {
    for (const [zOff, yOff, len, ang] of [
      [0.14, 0.02, 0.24, 0.5],
      [0.02, 0.08, 0.22, 0.95],
    ]) {
      addPart(head, new THREE.CylinderGeometry(0.026, 0.022, len, 6), chitin, [sx * (0.28 + len * 0.25), yOff, zOff], [0, 0, sx * -ang]);
      addPart(head, new THREE.SphereGeometry(0.068, 8, 8), eyeOrange, [sx * (0.36 + len * 0.35), yOff + 0.06, zOff + 0.04]);
    }
  }

  // Sharp hooked razor stinger tail
  const tail = new THREE.Group();
  tail.position.set(0, -0.02, -0.74);
  body.add(tail);
  addPart(tail, new THREE.CylinderGeometry(0.11, 0.055, 0.42, 8), chitinDark, [0, -0.08, -0.2], [Math.PI / 2 + 0.35, 0, 0]);
  addPart(tail, new THREE.ConeGeometry(0.085, 0.46, 5), stdMat(0xcfd8dc, 0.2, 0.85), [0, -0.24, -0.52], [-Math.PI / 2 - 0.5, 0, 0]);

  // 4 translucent fluttering wings
  const makeWing = (sx: number, z: number, scale: number): THREE.Group => {
    const w = new THREE.Group();
    w.position.set(sx * 0.2, 0.34, z);
    body.add(w);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(sx * 0.55 * scale, 0.26 * scale, sx * 1.15 * scale, 0.08 * scale);
    shape.quadraticCurveTo(sx * 0.72 * scale, -0.3 * scale, 0, -0.1 * scale);
    const geo = new THREE.ShapeGeometry(shape, 8);
    const mesh = new THREE.Mesh(geo, wingMat);
    mesh.rotation.x = Math.PI / 2;
    w.add(mesh);
    return w;
  };
  const wingFL = makeWing(1, 0.22, 1.08);
  const wingFR = makeWing(-1, 0.22, 1.08);
  const wingBL = makeWing(1, -0.12, 0.82);
  const wingBR = makeWing(-1, -0.12, 0.82);

  // 4 dangling insect limbs
  const makeLimb = (sx: number, z: number): THREE.Group => {
    const l = new THREE.Group();
    l.position.set(sx * 0.24, -0.06, z);
    body.add(l);
    addPart(l, new THREE.CylinderGeometry(0.045, 0.032, 0.46, 6), black, [sx * 0.06, -0.22, 0.06], [0.4, 0, 0]);
    return l;
  };

  return {
    root,
    body,
    head,
    tail,
    wingFL,
    wingFR,
    wingBL,
    wingBR,
    armL: makeLimb(1, 0.32),
    armR: makeLimb(-1, 0.32),
    legL: makeLimb(1, -0.18),
    legR: makeLimb(-1, -0.18),
    badgeMat: badge.faceMat,
    baseBodyY,
  };
}

/** 9. RIPJAWS (Piscciss Volann) — aquatic predator with hinged fanged jaw, glowing anglerfish lure & dorsal fins. */
export function buildRipjaws(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 0.88;
  body.position.y = baseBodyY;
  root.add(body);

  const scaleSkin = stdMat(0x9fb5be, 0.38, 0.2);
  const finTeal = stdMat(0x145369, 0.42, 0.18, { flatShading: true });
  const black = stdMat(0x12181c, 0.45, 0.15);
  const white = stdMat(0xeef4f6, 0.5, 0.08);
  const lureGlow = glowMat(0xb8ff3b, 0x7cff1a, 2.3, 0.1);
  const eyeYellow = glowMat(0xd4ff4d, 0x80ff00, 1.4, 0.15);
  const fang = stdMat(0xffffff, 0.22, 0.1);

  // Lean muscular swimmer torso + black/white classic suit straps
  addPart(body, new THREE.CylinderGeometry(0.28, 0.19, 0.64, 10), scaleSkin, [0, 0.34, 0]);
  addPart(body, new THREE.BoxGeometry(0.28, 0.62, 0.36), black, [0, 0.34, 0]);
  addPart(body, new THREE.BoxGeometry(0.12, 0.63, 0.37), white, [0, 0.34, 0]);
  // Shark-like dorsal fin down the spine
  addPart(body, new THREE.ConeGeometry(0.08, 0.46, 4), finTeal, [0, 0.48, -0.24], [-0.85, 0, 0]);
  // Omnitrix on left chest
  const badge = createOmnitrixBadge(textures, 0.092);
  badge.group.position.set(0.14, 0.46, 0.19);
  body.add(badge.group);

  // Ferocious anglerfish head + hinged huge fanged jaw
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0.04);
  body.add(head);
  addPart(head, new THREE.BoxGeometry(0.32, 0.22, 0.36), scaleSkin, [0, 0.16, 0.04]);
  addPart(head, new THREE.ConeGeometry(0.16, 0.3, 4), finTeal, [0, 0.32, -0.06], [-0.65, 0, 0]);
  for (const sx of [-1, 1]) {
    addPart(head, new THREE.SphereGeometry(0.048, 8, 8), eyeYellow, [sx * 0.12, 0.2, 0.2]);
  }
  // Curved glowing bioluminescent anglerfish lure!
  const lure = new THREE.Group();
  lure.position.set(0, 0.28, 0.14);
  head.add(lure);
  addPart(lure, new THREE.CylinderGeometry(0.015, 0.02, 0.32, 6), finTeal, [0, 0.12, 0.1], [0.75, 0, 0]);
  addPart(lure, new THREE.SphereGeometry(0.065, 10, 8), lureGlow, [0, 0.18, 0.28], [0, 0, 0], [1, 1, 1], false);

  const jaw = new THREE.Group();
  jaw.position.set(0, 0.04, 0.0);
  head.add(jaw);
  addPart(jaw, new THREE.BoxGeometry(0.3, 0.11, 0.36), scaleSkin, [0, -0.04, 0.1]);
  for (let i = -2; i <= 2; i++) {
    addPart(jaw, new THREE.ConeGeometry(0.018, 0.095, 4), fang, [i * 0.052, 0.04, 0.25]);
  }

  const makeArm = (sx: number): THREE.Group => {
    const a = new THREE.Group();
    a.position.set(sx * 0.34, 0.58, 0);
    body.add(a);
    addPart(a, new THREE.CylinderGeometry(0.088, 0.072, 0.54, 8), scaleSkin, [sx * 0.03, -0.28, 0]);
    // Wrist fins
    addPart(a, new THREE.BoxGeometry(0.03, 0.26, 0.14), finTeal, [sx * 0.12, -0.38, -0.04]);
    addPart(a, new THREE.BoxGeometry(0.14, 0.16, 0.12), finTeal, [sx * 0.03, -0.6, 0.02]);
    return a;
  };
  const makeLeg = (sx: number): THREE.Group => {
    const l = new THREE.Group();
    l.position.set(sx * 0.15, -0.02, 0);
    body.add(l);
    addPart(l, new THREE.CylinderGeometry(0.11, 0.088, 0.68, 8), scaleSkin, [0, -0.36, 0]);
    addPart(l, new THREE.BoxGeometry(0.03, 0.28, 0.14), finTeal, [sx * 0.12, -0.5, -0.04]);
    addPart(l, new THREE.BoxGeometry(0.2, 0.09, 0.34), finTeal, [0, -0.76, 0.08]); // webbed flipper feet
    return l;
  };

  return {
    root,
    body,
    head,
    jaw,
    lure,
    armL: makeArm(1),
    armR: makeArm(-1),
    legL: makeLeg(1),
    legR: makeLeg(-1),
    badgeMat: badge.faceMat,
    emissiveParts: [lureGlow],
    baseBodyY,
  };
}

/** 10. GHOSTFREAK (Ectonurite) — levitating draped grey-white phantom with dark seam lines & single sliding purple eye. */
export function buildGhostfreak(textures: TextureLibrary): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseBodyY = 1.05;
  body.position.y = baseBodyY;
  root.add(body);

  const shroud = stdMat(0xdce1e8, 0.58, 0.08, { transparent: true, opacity: 0.94 });
  const shroudInner = stdMat(0x504260, 0.72, 0.05, { transparent: true, opacity: 0.94 });
  const seam = stdMat(0x18131f, 0.5, 0.15);
  const eyePurple = glowMat(0xe040fb, 0xc51162, 2.2, 0.1);
  const claw = stdMat(0x1b1721, 0.4, 0.25);

  // Flowing tapered phantom torso/hood silhouette (no legs — curves into wispy tail!)
  addPart(body, new THREE.CylinderGeometry(0.32, 0.24, 0.68, 12), shroud, [0, 0.32, 0], [0, 0, 0], [1.08, 1, 0.85]);
  // Dark diagonal skin-fold seam lines wrapping the shroud
  addPart(body, new THREE.TorusGeometry(0.28, 0.018, 6, 18), seam, [0, 0.36, 0], [1.2, 0.45, 0]);
  addPart(body, new THREE.TorusGeometry(0.25, 0.016, 6, 18), seam, [0, 0.16, 0], [1.35, -0.38, 0]);
  // Omnitrix nestled inside a dark fold on the left chest
  addPart(body, new THREE.CircleGeometry(0.11, 10), shroudInner, [0.16, 0.34, 0.235]);
  const badge = createOmnitrixBadge(textures, 0.085);
  badge.group.position.set(0.16, 0.34, 0.245);
  body.add(badge.group);

  // Tapering curving ghostly tail
  const tail = new THREE.Group();
  tail.position.set(0, -0.02, 0);
  body.add(tail);
  addPart(tail, new THREE.ConeGeometry(0.26, 0.82, 10), shroud, [0, -0.4, -0.08], [Math.PI - 0.25, 0, 0]);
  const tailTip = new THREE.Group();
  tailTip.position.set(0, -0.78, -0.18);
  tail.add(tailTip);
  addPart(tailTip, new THREE.ConeGeometry(0.08, 0.36, 8), shroud, [0, -0.16, -0.06], [Math.PI - 0.4, 0, 0]);

  // Pointed eerie hooded head + iconic dark curved eye track + single glowing purple eye!
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0.02);
  body.add(head);
  addPart(head, new THREE.SphereGeometry(0.23, 14, 12), shroud, [0, 0.18, 0]);
  addPart(head, new THREE.ConeGeometry(0.21, 0.34, 10), shroud, [0, 0.42, -0.06], [-0.45, 0, 0]);
  // Curved dark eye track across face
  addPart(head, new THREE.BoxGeometry(0.32, 0.036, 0.08), seam, [0, 0.18, 0.2], [0, 0, 0.22]);
  const eyeTrack = new THREE.Group();
  eyeTrack.position.set(0, 0.18, 0.235);
  head.add(eyeTrack);
  addPart(eyeTrack, new THREE.SphereGeometry(0.068, 12, 10), eyePurple, [0, 0, 0], [0, 0, 0], [1.1, 0.8, 0.7], false);
  addPart(eyeTrack, new THREE.SphereGeometry(0.028, 8, 8), seam, [0, 0, 0.045]);

  // Long draped spectral clawed arms
  const makeArm = (sx: number): THREE.Group => {
    const a = new THREE.Group();
    a.position.set(sx * 0.36, 0.54, 0);
    body.add(a);
    addPart(a, new THREE.ConeGeometry(0.11, 0.58, 8), shroud, [sx * 0.04, -0.26, 0.06], [Math.PI + 0.3, 0, sx * 0.15]);
    for (let c = -1; c <= 1; c++) {
      addPart(a, new THREE.ConeGeometry(0.022, 0.2, 4), claw, [sx * 0.08 + c * 0.038, -0.56, 0.16], [Math.PI + 0.65, 0, 0]);
    }
    return a;
  };

  return {
    root,
    body,
    head,
    tail,
    tailTip,
    eyeTrack,
    armL: makeArm(1),
    armR: makeArm(-1),
    badgeMat: badge.faceMat,
    emissiveParts: [eyePurple],
    baseBodyY,
  };
}
