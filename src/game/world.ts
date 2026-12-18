import * as THREE from 'three';
import {
  DATA_CORE_POSITIONS,
  LANDMARKS,
  TERRAIN_SIZE,
  WATER_LEVEL,
  WORLD_RADIUS,
  craterFactorAt,
  groundHeightAt,
  isClearForTree,
  mulberry32,
  trailFactorAt,
} from './terrain';
import type { TextureLibrary } from './textures';
import { addPart, createContactShadow, glowMat, stdMat, type CharacterRig } from './models/helpers';
import { buildGwenModel, buildMaxModel } from './models/characters';
import { buildOmnitrixPod } from './models/enemies';

export interface DataCoreProp {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  baseY: number;
  collected: boolean;
}

export interface WorldRefs {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  campfireFlames: THREE.Mesh[];
  campfireLight: THREE.PointLight;
  craterLight: THREE.PointLight;
  pod: ReturnType<typeof buildOmnitrixPod>;
  gwen: CharacterRig;
  max: CharacterRig;
  dataCores: DataCoreProp[];
  stars: THREE.Points;
  treeColliders: Array<{ x: number; z: number; r: number }>;
  update: (time: number, dt: number, hasOmnitrix: boolean, playerX: number, playerZ: number) => void;
}

function buildRustBucket(): THREE.Group {
  const rv = new THREE.Group();
  const cream = stdMat(0xece4d0, 0.42, 0.14);
  const rust = stdMat(0xc43c24, 0.38, 0.18);
  const chrome = stdMat(0xd4dde2, 0.18, 0.88);
  const glass = stdMat(0x1e3a4c, 0.1, 0.72, { emissive: 0x0b1f2e, emissiveIntensity: 0.35 });
  const tire = stdMat(0x171a1c, 0.88, 0.05);
  const headlight = glowMat(0xfff1c1, 0xffd26a, 1.8, 0.1);
  const taillight = glowMat(0xff3333, 0xcc0000, 1.4, 0.2);

  // Main iconic elongated 1970s GMC motorhome body (along X axis, nose at +X)
  addPart(rv, new THREE.BoxGeometry(7.8, 2.35, 2.75), cream, [0, 1.75, 0]);
  // Slightly beveled roof cap
  addPart(rv, new THREE.BoxGeometry(7.2, 0.28, 2.45), cream, [-0.15, 3.04, 0]);
  // Sloped retro aerodynamic nose
  addPart(rv, new THREE.BoxGeometry(1.15, 1.15, 2.65), cream, [4.25, 1.18, 0]);
  addPart(rv, new THREE.BoxGeometry(1.05, 1.15, 2.52), glass, [4.08, 2.18, 0], [0, 0, -0.32]);
  // Iconic rust-orange wrap-around racing stripe
  addPart(rv, new THREE.BoxGeometry(8.98, 0.56, 2.82), rust, [0.35, 1.38, 0]);
  // Front chrome grille & bumper + rear bumper
  addPart(rv, new THREE.BoxGeometry(0.28, 0.3, 2.85), chrome, [4.9, 0.68, 0]);
  addPart(rv, new THREE.BoxGeometry(0.24, 0.3, 2.85), chrome, [-4.0, 0.68, 0]);
  addPart(rv, new THREE.BoxGeometry(0.16, 0.42, 1.45), chrome, [4.82, 1.18, 0]);
  // Headlights & taillights
  for (const sz of [-0.96, 0.96]) {
    addPart(rv, new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), headlight, [4.84, 1.24, sz], [0, 0, Math.PI / 2], [1, 1, 1], false);
    addPart(rv, new THREE.BoxGeometry(0.12, 0.22, 0.38), taillight, [-3.92, 1.3, sz], [0, 0, 0], [1, 1, 1], false);
  }
  // Panoramic tinted side windows (both sides)
  for (const sz of [-1, 1]) {
    for (const [wx, ww] of [
      [-2.2, 2.1],
      [0.35, 1.9],
      [2.45, 1.25],
    ]) {
      addPart(rv, new THREE.BoxGeometry(ww, 0.82, 0.08), glass, [wx, 2.28, sz * 1.37]);
    }
    // Side stripe awning rail
    addPart(rv, new THREE.BoxGeometry(5.2, 0.14, 0.18), rust, [-0.3, 2.88, sz * 1.42]);
  }
  // Extended striped camp awning on +Z side (facing campfire)
  addPart(rv, new THREE.BoxGeometry(4.4, 0.06, 1.6), cream, [-0.2, 2.72, 2.15], [0.18, 0, 0]);
  addPart(rv, new THREE.BoxGeometry(4.42, 0.07, 0.35), rust, [-0.2, 2.58, 2.9], [0.18, 0, 0]);
  // Rooftop AC unit & luggage rack
  addPart(rv, new THREE.BoxGeometry(1.3, 0.38, 1.15), stdMat(0xd0cbc0, 0.55, 0.2), [-1.2, 3.35, 0]);
  addPart(rv, new THREE.BoxGeometry(1.8, 0.12, 1.45), chrome, [1.5, 3.22, 0]);
  // Side mirror stalks
  for (const sz of [-1, 1]) {
    addPart(rv, new THREE.BoxGeometry(0.14, 0.42, 0.16), chrome, [3.65, 2.15, sz * 1.56]);
  }
  // 6 classic tandem GMC motorhome tires (2 front + 4 rear tandem!)
  for (const sz of [-1, 1]) {
    for (const wx of [2.95, -1.6, -2.75]) {
      addPart(rv, new THREE.CylinderGeometry(0.56, 0.56, 0.38, 14), tire, [wx, 0.56, sz * 1.32], [Math.PI / 2, 0, 0]);
      addPart(rv, new THREE.CylinderGeometry(0.28, 0.28, 0.42, 12), chrome, [wx, 0.56, sz * 1.32], [Math.PI / 2, 0, 0]);
    }
  }
  return rv;
}

function buildLookoutTower(textures: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const wood = stdMat(0x6b472a, 0.85, 0.04, { bumpMap: textures.barkBump, bumpScale: 0.04 });
  const roof = stdMat(0x2f3b38, 0.78, 0.1);
  const glass = stdMat(0xffd27a, 0.2, 0.2, { emissive: 0xffa834, emissiveIntensity: 0.55 });
  const redBeacon = glowMat(0xff3344, 0xff1122, 2.4, 0.1);

  // 4 tall angled timber corner legs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(g, new THREE.CylinderGeometry(0.22, 0.3, 12.6, 8), wood, [sx * 1.85, 6.1, sz * 1.85], [sz * -0.06, 0, sx * 0.06]);
    }
  }
  // Horizontal cross platforms & X braces
  for (const y of [3.5, 7.5, 11.4]) {
    const w = 4.6 - (y / 12) * 0.9;
    addPart(g, new THREE.BoxGeometry(w, 0.28, w), wood, [0, y, 0]);
  }
  // Viewing deck & railing
  addPart(g, new THREE.BoxGeometry(5.6, 0.32, 5.6), wood, [0, 11.9, 0]);
  for (const s of [-2.65, 2.65]) {
    addPart(g, new THREE.BoxGeometry(5.6, 0.14, 0.14), wood, [0, 12.85, s]);
    addPart(g, new THREE.BoxGeometry(0.14, 0.14, 5.6), wood, [s, 12.85, 0]);
  }
  // Ranger cabin with warm glowing lantern windows
  addPart(g, new THREE.BoxGeometry(3.8, 2.7, 3.8), wood, [0, 13.4, 0]);
  addPart(g, new THREE.BoxGeometry(3.92, 1.15, 3.1), glass, [0, 13.75, 0]);
  addPart(g, new THREE.BoxGeometry(3.1, 1.15, 3.92), glass, [0, 13.75, 0]);
  // Pyramidal shingled roof + tall warning antenna
  addPart(g, new THREE.ConeGeometry(4.1, 2.4, 4), roof, [0, 15.95, 0], [0, Math.PI / 4, 0]);
  addPart(g, new THREE.CylinderGeometry(0.06, 0.1, 2.8, 6), stdMat(0x8a959c, 0.3, 0.8), [0, 18.2, 0]);
  addPart(g, new THREE.SphereGeometry(0.24, 10, 8), redBeacon, [0, 19.65, 0], [0, 0, 0], [1, 1, 1], false);
  return g;
}

function buildStoneArch(textures: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const stone = stdMat(0x7c5c4a, 0.88, 0.05, { bumpMap: textures.rockBump, bumpScale: 0.12, flatShading: true });
  const stoneDark = stdMat(0x5b4236, 0.92, 0.04, { flatShading: true });
  addPart(g, new THREE.CylinderGeometry(1.4, 2.4, 9.2, 7), stone, [-5.2, 4.4, -2.0], [0.08, 0.3, -0.14]);
  addPart(g, new THREE.CylinderGeometry(1.45, 2.5, 9.5, 7), stone, [5.2, 4.5, 2.0], [-0.08, -0.2, 0.14]);
  addPart(g, new THREE.TorusGeometry(5.6, 1.25, 7, 14, Math.PI), stoneDark, [0, 7.2, 0], [0, -0.36, 0]);
  addPart(g, new THREE.DodecahedronGeometry(1.6, 0), stone, [-5.8, 0.9, -2.2]);
  addPart(g, new THREE.DodecahedronGeometry(1.8, 0), stone, [5.9, 1.0, 2.3]);
  return g;
}

export function buildOpenWorld(scene: THREE.Scene, textures: TextureLibrary): WorldRefs {
  const group = new THREE.Group();
  scene.add(group);
  const rand = mulberry32(10102005);

  // 1. Twilight Sky Dome + Twinkling Stars + Crescent Moon
  const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyDome, side: THREE.BackSide, fog: false, depthWrite: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(195, 28, 18), skyMat);
  skyDome.rotation.y = Math.PI * 0.42;
  group.add(skyDome);

  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.42; // upper hemisphere
    const r = 172;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 12;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xeef5ff, size: 1.5, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.9 }),
  );
  group.add(stars);

  // Glowing full twilight moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(6.5, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3d1, fog: false }),
  );
  moon.position.set(-72, 68, -98);
  group.add(moon);

  // 2. Sculpted Vertex-Colored Open-World Terrain
  const segs = 112;
  const tGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
  tGeo.rotateX(-Math.PI / 2);
  const posAttr = tGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrassA = new THREE.Color(0x2d5434);
  const cGrassB = new THREE.Color(0x3a643d);
  const cTrail = new THREE.Color(0x7c5f42);
  const cSand = new THREE.Color(0x9b8662);
  const cScorch = new THREE.Color(0x1f241f);
  const cRock = new THREE.Color(0x52525c);
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const n = 0.5 + 0.5 * Math.sin(x * 0.14 + z * 0.11);
    cTmp.copy(cGrassA).lerp(cGrassB, n);

    const trail = trailFactorAt(x, z);
    if (trail > 0.01) cTmp.lerp(cTrail, trail * 0.86);

    const crater = craterFactorAt(x, z);
    if (crater > 0.01) cTmp.lerp(cScorch, crater * 0.92);

    if (y < WATER_LEVEL + 0.45) {
      const shore = Math.max(0, Math.min(1, (WATER_LEVEL + 0.45 - y) / 0.85));
      cTmp.lerp(cSand, shore * 0.85);
    }
    if (y > 4.2) {
      const slope = Math.max(0, Math.min(1, (y - 4.2) / 5.5));
      cTmp.lerp(cRock, slope * 0.92);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();

  const tMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: textures.groundDetail,
    bumpMap: textures.groundBump,
    bumpScale: 0.18,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(tGeo, tMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // 3. Mirror Lake Shimmering Water Plane + Wooden Dock
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1e6b8a,
    emissive: 0x09293a,
    emissiveIntensity: 0.45,
    bumpMap: textures.waterNormal,
    bumpScale: 0.08,
    roughness: 0.14,
    metalness: 0.55,
    transparent: true,
    opacity: 0.84,
  });
  const waterMesh = new THREE.Mesh(new THREE.CircleGeometry(18.5, 32), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(LANDMARKS.lake.x, WATER_LEVEL, LANDMARKS.lake.z);
  group.add(waterMesh);

  // Wooden dock extending into Mirror Lake
  const dock = new THREE.Group();
  const dockWood = stdMat(0x6d4c33, 0.86, 0.04);
  const dx = LANDMARKS.lake.x + 12.5;
  const dz = LANDMARKS.lake.z - 8.5;
  dock.position.set(dx, WATER_LEVEL + 0.35, dz);
  dock.rotation.y = 0.62;
  addPart(dock, new THREE.BoxGeometry(2.8, 0.18, 6.2), dockWood, [0, 0, 0]);
  for (const sx of [-1.2, 1.2]) {
    for (const sz of [-2.4, 0, 2.4]) {
      addPart(dock, new THREE.CylinderGeometry(0.14, 0.16, 1.8, 7), dockWood, [sx, -0.45, sz]);
    }
  }
  addPart(dock, new THREE.SphereGeometry(0.22, 8, 8), glowMat(0xffd27a, 0xffa62b, 1.8), [1.2, 0.65, 2.4], [0, 0, 0], [1, 1, 1], false);
  group.add(dock);

  // 4. Rust Bucket RV + Campsite Props + Campfire
  const rv = buildRustBucket();
  rv.position.set(LANDMARKS.rustBucket.x, groundHeightAt(LANDMARKS.rustBucket.x, LANDMARKS.rustBucket.z) + 0.02, LANDMARKS.rustBucket.z);
  rv.rotation.y = 0.38;
  group.add(rv);

  // Pitched A-frame green-and-tan tent
  const tent = new THREE.Group();
  const tx = -5.8;
  const tz = 5.5;
  tent.position.set(tx, groundHeightAt(tx, tz), tz);
  tent.rotation.y = -0.85;
  addPart(tent, new THREE.ConeGeometry(2.15, 1.95, 4), stdMat(0x2f7d57, 0.84, 0.02), [0, 0.95, 0], [0, Math.PI / 4, 0]);
  addPart(tent, new THREE.BoxGeometry(0.85, 1.15, 0.15), stdMat(0x13241b, 0.9, 0), [0, 0.58, 1.48]);
  group.add(tent);

  // Wooden picnic table + lantern
  const table = new THREE.Group();
  table.position.set(6.2, groundHeightAt(6.2, -5.8), -5.8);
  table.rotation.y = -0.45;
  addPart(table, new THREE.BoxGeometry(2.6, 0.14, 1.15), dockWood, [0, 0.86, 0]);
  addPart(table, new THREE.BoxGeometry(2.6, 0.12, 0.42), dockWood, [0, 0.46, 0.92]);
  addPart(table, new THREE.BoxGeometry(2.6, 0.12, 0.42), dockWood, [0, 0.46, -0.92]);
  for (const sx of [-0.95, 0.95]) {
    addPart(table, new THREE.BoxGeometry(0.14, 0.86, 1.9), dockWood, [sx, 0.43, 0]);
  }
  addPart(table, new THREE.CylinderGeometry(0.12, 0.15, 0.34, 8), glowMat(0xffe08a, 0xffaa2b, 2.0), [0.3, 1.1, 0], [0, 0, 0], [1, 1, 1], false);
  group.add(table);

  // Crackling Campfire
  const fireGroup = new THREE.Group();
  const fx = LANDMARKS.campfire.x;
  const fz = LANDMARKS.campfire.z;
  const fy = groundHeightAt(fx, fz);
  fireGroup.position.set(fx, fy, fz);
  const stoneMat = stdMat(0x5b6166, 0.9, 0.05, { flatShading: true });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    addPart(fireGroup, new THREE.DodecahedronGeometry(0.24, 0), stoneMat, [Math.cos(a) * 0.88, 0.14, Math.sin(a) * 0.88]);
  }
  const logMat = stdMat(0x3a2518, 0.92, 0.02);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    addPart(fireGroup, new THREE.CylinderGeometry(0.1, 0.12, 1.25, 6), logMat, [0, 0.2, 0], [Math.PI / 2 - 0.35, a, 0]);
  }
  const campfireFlames: THREE.Mesh[] = [];
  const fConfigs: Array<[number, number, number, number, number]> = [
    [0, 0.56, 0, 0.42, 0.98],
    [0.18, 0.46, 0.12, 0.26, 0.72],
    [-0.18, 0.48, -0.1, 0.28, 0.78],
  ];
  for (let i = 0; i < fConfigs.length; i++) {
    const [px, py, pz, r, h] = fConfigs[i];
    const fm = glowMat(i === 0 ? 0xffd23f : 0xff6b1a, i === 0 ? 0xff8800 : 0xff3b00, 2.5, 0.1, {
      transparent: true,
      opacity: 0.9,
    });
    const m = addPart(fireGroup, new THREE.ConeGeometry(r, h, 6), fm, [px, py, pz], [0, i * 0.9, 0], [1, 1, 1], false);
    campfireFlames.push(m);
  }
  group.add(fireGroup);

  const campfireLight = new THREE.PointLight(0xff8c32, 18, 22, 1.6);
  campfireLight.position.set(fx, fy + 1.4, fz);
  group.add(campfireLight);

  // 5. Gwen & Grandpa Max NPCs near campfire
  const gwen = buildGwenModel();
  gwen.root.position.set(LANDMARKS.gwen.x, groundHeightAt(LANDMARKS.gwen.x, LANDMARKS.gwen.z), LANDMARKS.gwen.z);
  gwen.root.add(createContactShadow(textures, 0.65));
  group.add(gwen.root);

  const max = buildMaxModel(textures);
  max.root.position.set(LANDMARKS.max.x, groundHeightAt(LANDMARKS.max.x, LANDMARKS.max.z), LANDMARKS.max.z);
  max.root.scale.setScalar(1.12);
  max.root.add(createContactShadow(textures, 0.85));
  group.add(max.root);

  // 6. Glowing Omnitrix Crater Decal & Alien Pod
  const cx = LANDMARKS.crater.x;
  const cz = LANDMARKS.crater.z;
  const cy = groundHeightAt(cx, cz);
  const scorch = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 28),
    new THREE.MeshBasicMaterial({
      map: textures.scorchDecal,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  scorch.rotation.x = -Math.PI / 2;
  scorch.position.set(cx, cy + 0.08, cz);
  group.add(scorch);

  const pod = buildOmnitrixPod(textures);
  pod.group.position.set(cx, cy, cz);
  group.add(pod.group);

  const craterLight = new THREE.PointLight(0x7cff1a, 28, 32, 1.5);
  craterLight.position.set(cx, cy + 2.8, cz);
  group.add(craterLight);

  // Trail guide marker lanterns leading from campsite toward crater so sightline reads effortlessly
  const guideMat = glowMat(0xffe599, 0xffaa33, 1.7, 0.15);
  for (const [gx, gz] of [
    [9.5, 4.8],
    [18.5, 7.6],
    [25.2, 9.0],
    [-8.5, 9.5],
    [-8.0, -11.0],
    [11.5, -10.5],
  ]) {
    const gy = groundHeightAt(gx, gz);
    addPart(group, new THREE.CylinderGeometry(0.08, 0.1, 1.4, 6), dockWood, [gx, gy + 0.7, gz]);
    addPart(group, new THREE.SphereGeometry(0.18, 8, 8), guideMat, [gx, gy + 1.52, gz], [0, 0, 0], [1, 1, 1], false);
  }

  // 7. Tall Pine Ridge Lookout Tower & Redwood Stone Arch
  const tower = buildLookoutTower(textures);
  tower.position.set(LANDMARKS.lookout.x, groundHeightAt(LANDMARKS.lookout.x, LANDMARKS.lookout.z), LANDMARKS.lookout.z);
  tower.rotation.y = 0.55;
  group.add(tower);

  const arch = buildStoneArch(textures);
  arch.position.set(LANDMARKS.canyonArch.x, groundHeightAt(LANDMARKS.canyonArch.x, LANDMARKS.canyonArch.z) - 0.5, LANDMARKS.canyonArch.z);
  group.add(arch);

  // 8. Instanced Multi-Tier Stylized Pine Forest (190 trees -> only 4 draw calls!)
  const treePositions: Array<{ x: number; z: number; s: number; rot: number; tint: number }> = [];
  const treeColliders: Array<{ x: number; z: number; r: number }> = [];
  let attempts = 0;
  while (treePositions.length < 190 && attempts < 2200) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const dist = 16 + Math.sqrt(rand()) * (WORLD_RADIUS - 12);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (!isClearForTree(x, z)) continue;
    let tooClose = false;
    for (let i = 0; i < treePositions.length; i++) {
      const tp = treePositions[i];
      if ((tp.x - x) * (tp.x - x) + (tp.z - z) * (tp.z - z) < 20) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    const s = 0.85 + rand() * 0.72;
    treePositions.push({ x, z, s, rot: rand() * Math.PI * 2, tint: rand() });
    if (dist < WORLD_RADIUS - 2) {
      treeColliders.push({ x, z, r: 0.55 * s });
    }
  }

  const count = treePositions.length;
  const trunkMat = stdMat(0x4a2f1d, 0.92, 0.02, { bumpMap: textures.barkBump, bumpScale: 0.06 });
  const leafMat = stdMat(0xffffff, 0.82, 0.02, { flatShading: true }); // tinted per-instance via setColorAt
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.44, 3.0, 6), trunkMat, count);
  const cone1Inst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 4.4, 7), leafMat, count);
  const cone2Inst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.85, 3.8, 7), leafMat, count);
  const cone3Inst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.25, 3.1, 7), leafMat, count);
  trunkInst.castShadow = true;
  cone1Inst.castShadow = true;
  cone1Inst.receiveShadow = true;
  cone2Inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cPineA = new THREE.Color(0x1b3f2b);
  const cPineB = new THREE.Color(0x285a3a);
  const cPineC = new THREE.Color(0x1e4a38);
  const cInst = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const tp = treePositions[i];
    const y = groundHeightAt(tp.x, tp.z);
    cInst.copy(cPineA).lerp(cPineB, tp.tint).lerp(cPineC, (i % 5) * 0.12);

    dummy.position.set(tp.x, y + 1.45 * tp.s, tp.z);
    dummy.rotation.set(0, tp.rot, 0);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tp.x, y + 4.2 * tp.s, tp.z);
    dummy.updateMatrix();
    cone1Inst.setMatrixAt(i, dummy.matrix);
    cone1Inst.setColorAt(i, cInst);

    dummy.position.set(tp.x, y + 6.7 * tp.s, tp.z);
    dummy.rotation.y = tp.rot + 0.5;
    dummy.updateMatrix();
    cone2Inst.setMatrixAt(i, dummy.matrix);
    cone2Inst.setColorAt(i, cInst.clone().multiplyScalar(1.08));

    dummy.position.set(tp.x, y + 8.9 * tp.s, tp.z);
    dummy.rotation.y = tp.rot + 1.1;
    dummy.updateMatrix();
    cone3Inst.setMatrixAt(i, dummy.matrix);
    cone3Inst.setColorAt(i, cInst.clone().multiplyScalar(1.16));
  }
  [trunkInst, cone1Inst, cone2Inst, cone3Inst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // 9. Instanced Granite Boulders & Crater Rim Rocks (80 rocks)
  const rockCount = 80;
  const rockInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.1, 0),
    stdMat(0xffffff, 0.88, 0.05, { flatShading: true }),
    rockCount,
  );
  rockInst.receiveShadow = true;
  const cRockA = new THREE.Color(0x525760);
  const cRockB = new THREE.Color(0x6e665c);
  for (let i = 0; i < rockCount; i++) {
    let rx: number;
    let rz: number;
    let rs: number;
    if (i < 16) {
      // Dramatic rim boulders ringing the meteor crater
      const a = (i / 16) * Math.PI * 2 + rand() * 0.25;
      const d = 9.4 + rand() * 2.2;
      rx = cx + Math.cos(a) * d;
      rz = cz + Math.sin(a) * d;
      rs = 0.65 + rand() * 0.95;
    } else if (i < 42) {
      // Perimeter canyon cliff outcrops
      const a = ((i - 16) / 26) * Math.PI * 2 + rand() * 0.12;
      const d = WORLD_RADIUS + 4 + rand() * 8;
      rx = Math.cos(a) * d;
      rz = Math.sin(a) * d;
      rs = 3.2 + rand() * 3.8;
    } else {
      const a = rand() * Math.PI * 2;
      const d = 15 + rand() * (WORLD_RADIUS - 20);
      rx = Math.cos(a) * d;
      rz = Math.sin(a) * d;
      if (trailFactorAt(rx, rz) > 0.2) {
        rx += 4;
      }
      rs = 0.5 + rand() * 1.1;
    }
    const ry = groundHeightAt(rx, rz);
    dummy.position.set(rx, ry + rs * 0.35, rz);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(rs * (0.9 + rand() * 0.4), rs * (0.65 + rand() * 0.45), rs * (0.9 + rand() * 0.4));
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    rockInst.setColorAt(i, cRockA.clone().lerp(cRockB, rand()));
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // 10. 5 Collectible Alien Data Cores tucked around landmarks
  const dataCores: DataCoreProp[] = DATA_CORE_POSITIONS.map((c) => {
    const cg = new THREE.Group();
    const by = groundHeightAt(c.x, c.z) + 1.25;
    cg.position.set(c.x, by, c.z);
    addPart(cg, new THREE.OctahedronGeometry(0.45, 0), glowMat(0x7cff1a, 0x39ff14, 2.0, 0.1), [0, 0, 0], [0, 0, 0], [1, 1, 1], false);
    addPart(cg, new THREE.TorusGeometry(0.68, 0.06, 6, 16), stdMat(0xd0dcd4, 0.2, 0.85), [0, 0, 0], [0.6, 0.3, 0], [1, 1, 1], false);
    group.add(cg);
    return { id: c.id, mesh: cg, x: c.x, z: c.z, baseY: by, collected: false };
  });

  const update = (time: number, dt: number, hasOmnitrix: boolean, playerX: number, playerZ: number) => {
    // Animate water ripple UV scroll
    textures.waterNormal.offset.x += dt * 0.04;
    textures.waterNormal.offset.y += dt * 0.025;

    // Flicker campfire flames & light
    for (let i = 0; i < campfireFlames.length; i++) {
      const f = campfireFlames[i];
      const s = 0.85 + Math.sin(time * 13 + i * 2.3) * 0.22;
      f.scale.set(0.95 + Math.cos(time * 10 + i) * 0.08, s, 0.95);
    }
    campfireLight.intensity = 16 + Math.sin(time * 11) * 3.5;

    // Omnitrix pod watch float & beacon pulse
    pod.watchMesh.visible = !hasOmnitrix;
    pod.beam.visible = !hasOmnitrix;
    if (!hasOmnitrix) {
      pod.watchMesh.rotation.y = time * 1.4;
      pod.watchMesh.position.y = 1.56 + Math.sin(time * 2.8) * 0.14;
      craterLight.intensity = 24 + Math.sin(time * 4.2) * 8;
    } else {
      craterLight.intensity = 7 + Math.sin(time * 2) * 2;
    }

    // Rotate collectible data cores
    for (let i = 0; i < dataCores.length; i++) {
      const dc = dataCores[i];
      if (!dc.collected) {
        dc.mesh.rotation.y = time * 2.2 + i;
        dc.mesh.position.y = dc.baseY + Math.sin(time * 3.2 + i) * 0.22;
      }
    }

    // Gentle NPC idle looking toward player when near campfire
    const dGwen = Math.hypot(playerX - LANDMARKS.gwen.x, playerZ - LANDMARKS.gwen.z);
    const gwenYaw = dGwen < 14 ? Math.atan2(playerX - LANDMARKS.gwen.x, playerZ - LANDMARKS.gwen.z) : Math.atan2(fx - LANDMARKS.gwen.x, fz - LANDMARKS.gwen.z);
    const dMax = Math.hypot(playerX - LANDMARKS.max.x, playerZ - LANDMARKS.max.z);
    const maxYaw = dMax < 14 ? Math.atan2(playerX - LANDMARKS.max.x, playerZ - LANDMARKS.max.z) : Math.atan2(fx - LANDMARKS.max.x, fz - LANDMARKS.max.z);
    gwen.root.rotation.y += Math.atan2(Math.sin(gwenYaw - gwen.root.rotation.y), Math.cos(gwenYaw - gwen.root.rotation.y)) * Math.min(1, dt * 4);
    max.root.rotation.y += Math.atan2(Math.sin(maxYaw - max.root.rotation.y), Math.cos(maxYaw - max.root.rotation.y)) * Math.min(1, dt * 4);
  };

  return {
    group,
    waterMesh,
    campfireFlames,
    campfireLight,
    craterLight,
    pod,
    gwen,
    max,
    dataCores,
    stars,
    treeColliders,
    update,
  };
}
