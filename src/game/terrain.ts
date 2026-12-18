export const WORLD_RADIUS = 82;
export const TERRAIN_SIZE = 240;
export const WATER_LEVEL = -0.85;

export const LANDMARKS = {
  campsite: { x: 0, z: 0, radius: 13 },
  rustBucket: { x: -6.5, z: -7.5 },
  campfire: { x: 1.8, z: -1.8 },
  gwen: { x: 4.1, z: -0.6 },
  max: { x: -0.4, z: -4.2 },
  crater: { x: 34, z: 10, radius: 11.5 },
  lake: { x: -30, z: 24, radius: 16.5 },
  lookout: { x: -25, z: -32, radius: 10 },
  canyonArch: { x: 28, z: -30, radius: 11 },
  bossArena: { x: 10, z: -10 },
} as const;

export const BEACON_POSITIONS: ReadonlyArray<{ id: string; label: string; x: number; z: number }> = [
  { id: 'beacon_lake', label: 'Mirror Lake', x: -19, z: 18 },
  { id: 'beacon_lookout', label: 'Pine Lookout Ridge', x: -18, z: -26 },
  { id: 'beacon_canyon', label: 'Redwood Stone Arch', x: 25, z: -26 },
];

export const DATA_CORE_POSITIONS: ReadonlyArray<{ id: string; x: number; z: number }> = [
  { id: 'core_1', x: -12, z: -12 },
  { id: 'core_2', x: 44, z: 2 },
  { id: 'core_3', x: -34, z: 10 },
  { id: 'core_4', x: -30, z: -35 },
  { id: 'core_5', x: 35, z: -36 },
];

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
  kind: 'rv' | 'rock' | 'tower' | 'pod' | 'arch' | 'tent';
}

export const STATIC_COLLIDERS: CircleCollider[] = [
  // Rust Bucket RV approximated by 3 aligned circles along its length
  { x: -6.5, z: -7.5, r: 2.1, kind: 'rv' },
  { x: -9.2, z: -6.4, r: 1.9, kind: 'rv' },
  { x: -3.8, z: -8.6, r: 1.9, kind: 'rv' },
  // Tent near campsite
  { x: -5.8, z: 5.5, r: 2.0, kind: 'tent' },
  // Omnitrix pod center
  { x: LANDMARKS.crater.x, z: LANDMARKS.crater.z, r: 1.45, kind: 'pod' },
  // Lookout tower stilts center pad
  { x: LANDMARKS.lookout.x, z: LANDMARKS.lookout.z, r: 2.5, kind: 'tower' },
  // Canyon arch pillars
  { x: LANDMARKS.canyonArch.x - 5.2, z: LANDMARKS.canyonArch.z - 2.0, r: 1.9, kind: 'arch' },
  { x: LANDMARKS.canyonArch.x + 5.2, z: LANDMARKS.canyonArch.z + 2.0, r: 1.9, kind: 'arch' },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = vx * wx + vz * wz;
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const b = c1 / c2;
  return Math.hypot(px - (ax + b * vx), pz - (az + b * vz));
}

const TRAIL_SEGMENTS: ReadonlyArray<[number, number, number, number]> = [
  // Campsite to Crater
  [2, 2, 16, 7],
  [16, 7, 28, 9.5],
  // Campsite to Mirror Lake
  [-2, 3, -12, 13],
  [-12, 13, -19, 18],
  // Campsite to Lookout
  [-3, -3, -11, -15],
  [-11, -15, -20, -27],
  // Campsite to Canyon Arch
  [5, -3, 15, -14],
  [15, -14, 26, -27],
  // Crater to Canyon Arch shortcut
  [33, -1, 31, -15],
  [31, -15, 28, -26],
];

/** Returns 0..1 where 1 means directly on a packed dirt hiking trail. */
export function trailFactorAt(x: number, z: number): number {
  let minD = Infinity;
  for (let i = 0; i < TRAIL_SEGMENTS.length; i++) {
    const s = TRAIL_SEGMENTS[i];
    const d = distToSegment(x, z, s[0], s[1], s[2], s[3]);
    if (d < minD) minD = d;
  }
  return 1 - smoothstep(1.8, 4.1, minD);
}

/** Returns 0..1 scorch mask inside the Omnitrix meteor crater. */
export function craterFactorAt(x: number, z: number): number {
  const d = Math.hypot(x - LANDMARKS.crater.x, z - LANDMARKS.crater.z);
  return 1 - smoothstep(LANDMARKS.crater.radius * 0.55, LANDMARKS.crater.radius * 1.12, d);
}

/** Deterministic continuous terrain height used by renderer, physics, and props. */
export function groundHeightAt(x: number, z: number): number {
  // Base gentle rolling park meadows
  let h =
    Math.sin(x * 0.045) * Math.cos(z * 0.04) * 1.35 +
    Math.sin(x * 0.11 + z * 0.09) * 0.42 +
    Math.cos(x * 0.025 - z * 0.03) * 0.9;

  // Flatten campsite clearing around y = 0.0
  const dCamp = Math.hypot(x - LANDMARKS.campsite.x, z - LANDMARKS.campsite.z);
  const campFlat = 1 - smoothstep(9.5, 19.0, dCamp);
  h = h * (1 - campFlat) + 0.0 * campFlat;

  // Elevate Pine Lookout Ridge gently
  const dLook = Math.hypot(x - LANDMARKS.lookout.x, z - LANDMARKS.lookout.z);
  const lookBump = 1 - smoothstep(7.0, 22.0, dLook);
  h += lookBump * 2.6;
  const lookFlat = 1 - smoothstep(5.5, 11.0, dLook);
  h = h * (1 - lookFlat) + 2.8 * lookFlat;

  // Flatten Canyon Arch plateau slightly
  const dArch = Math.hypot(x - LANDMARKS.canyonArch.x, z - LANDMARKS.canyonArch.z);
  const archFlat = 1 - smoothstep(6.5, 14.5, dArch);
  h = h * (1 - archFlat) + 1.1 * archFlat;

  // Carve Omnitrix Meteor Crater (depressed bowl + raised rocky rim)
  const dCrater = Math.hypot(x - LANDMARKS.crater.x, z - LANDMARKS.crater.z);
  if (dCrater < 18) {
    const bowl = 1 - smoothstep(2.5, 8.2, dCrater);
    const rim = Math.exp(-Math.pow((dCrater - 9.8) / 2.7, 2)) * 1.45;
    h = h * (1 - (1 - smoothstep(10.5, 17.5, dCrater)) * 0.7) - bowl * 2.45 + rim;
    const centerFlat = 1 - smoothstep(1.8, 4.2, dCrater);
    h = h * (1 - centerFlat) + -2.15 * centerFlat;
  }

  // Carve Mirror Lake basin
  const dLake = Math.hypot((x - LANDMARKS.lake.x) * 0.92, (z - LANDMARKS.lake.z) * 1.08);
  if (dLake < 22) {
    const basin = 1 - smoothstep(7.0, 17.5, dLake);
    h -= basin * 2.85;
  }

  // Softly smooth terrain along dirt hiking trails
  const trail = trailFactorAt(x, z);
  if (trail > 0.01) {
    h = h * (1 - trail * 0.25);
  }

  // Natural encircling valley mountains beyond playable radius
  const radial = Math.hypot(x, z);
  if (radial > WORLD_RADIUS - 10) {
    const angle = Math.atan2(z, x);
    const ridgeNoise =
      1 + 0.35 * Math.sin(angle * 7 + 1.2) + 0.22 * Math.cos(angle * 13 - 0.7);
    const wall = smoothstep(WORLD_RADIUS - 10, WORLD_RADIUS + 26, radial);
    h += wall * 21.0 * ridgeNoise;
  }

  return h;
}

export function isInWater(x: number, z: number): boolean {
  return groundHeightAt(x, z) < WATER_LEVEL - 0.08;
}

export function clampToPlayableWorld(x: number, z: number, margin = 3.5): { x: number; z: number } {
  const maxR = WORLD_RADIUS - margin;
  const dist = Math.hypot(x, z);
  if (dist <= maxR || dist === 0) return { x, z };
  const s = maxR / dist;
  return { x: x * s, z: z * s };
}

export function isClearForTree(x: number, z: number): boolean {
  const r = Math.hypot(x, z);
  if (r > WORLD_RADIUS + 6) return false;
  if (Math.hypot(x - LANDMARKS.campsite.x, z - LANDMARKS.campsite.z) < 20.5) return false;
  if (Math.hypot(x - LANDMARKS.crater.x, z - LANDMARKS.crater.z) < 15.0) return false;
  if (Math.hypot((x - LANDMARKS.lake.x) * 0.92, (z - LANDMARKS.lake.z) * 1.08) < 19.5) return false;
  if (Math.hypot(x - LANDMARKS.lookout.x, z - LANDMARKS.lookout.z) < 11.5) return false;
  if (Math.hypot(x - LANDMARKS.canyonArch.x, z - LANDMARKS.canyonArch.z) < 12.5) return false;
  if (Math.hypot(x - LANDMARKS.bossArena.x, z - LANDMARKS.bossArena.z) < 13.0) return false;
  if (trailFactorAt(x, z) > 0.12) return false;
  for (const b of BEACON_POSITIONS) {
    if (Math.hypot(x - b.x, z - b.z) < 8.5) return false;
  }
  for (const c of DATA_CORE_POSITIONS) {
    if (Math.hypot(x - c.x, z - c.z) < 4.0) return false;
  }
  // Keep sightline open from spawn (2, 4) toward crater (34, 10)
  if (distToSegment(x, z, 2, 4, 34, 10) < 5.2) return false;
  // Keep sightline open from southeast title camera toward Rust Bucket RV & campsite
  if (distToSegment(x, z, 12, 18, -6.5, -7.5) < 6.0) return false;
  return true;
}

/** Deterministic PRNG (Mulberry32) so world layout & tests are 100% repeatable. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
