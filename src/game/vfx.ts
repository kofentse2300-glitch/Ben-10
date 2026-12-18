import * as THREE from 'three';

const MAX_PARTICLES = 420;
const MAX_RINGS = 28;
const MAX_PROJECTILES = 70;

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  size: number;
  endSize: number;
  color: THREE.Color;
}

interface RingSlot {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  startR: number;
  endR: number;
  telegraph: boolean;
}

export interface ProjectileSlot {
  active: boolean;
  fromPlayer: boolean;
  kind: 'fireball' | 'shard' | 'slime' | 'emp' | 'laser' | 'pebble' | 'water' | 'drone_bolt' | 'mortar';
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  damage: number;
  splashRadius: number;
  life: number;
  color: number;
  slowDuration: number;
}

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export class VfxSystem {
  private readonly particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private readonly particleMesh: THREE.InstancedMesh;

  private readonly rings: RingSlot[] = [];
  public readonly projectiles: ProjectileSlot[] = [];

  public readonly meteorGroup: THREE.Group;
  public readonly transformHelix: THREE.Group;

  constructor(scene: THREE.Scene) {
    // 1. Pooled particle ring buffer (1 InstancedMesh draw call)
    const pGeo = new THREE.OctahedronGeometry(0.18, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        px: 0,
        py: -999,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        size: 1,
        endSize: 0,
        color: new THREE.Color(0xffffff),
      });
      _dummy.position.set(0, -999, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    scene.add(this.particleMesh);

    // 2. Pooled shockwave & telegraph ground rings
    const rGeo = new THREE.RingGeometry(0.76, 1.0, 28);
    rGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x7cff1a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 3;
      scene.add(mesh);
      this.rings.push({ active: false, mesh, mat, life: 0, maxLife: 0.5, startR: 0.5, endR: 5, telegraph: false });
    }

    // 3. Pooled projectiles
    const projGeo = new THREE.SphereGeometry(0.28, 10, 8);
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.projectiles.push({
        active: false,
        fromPlayer: true,
        kind: 'fireball',
        mesh,
        mat,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        damage: 10,
        splashRadius: 0,
        life: 0,
        color: 0xffaa00,
        slowDuration: 0,
      });
    }

    // 4. Intro cutscene emerald blazing meteor streak
    this.meteorGroup = new THREE.Group();
    const mCore = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), new THREE.MeshBasicMaterial({ color: 0xd8ff9c }));
    const mGlow = new THREE.Mesh(
      new THREE.ConeGeometry(1.85, 11, 10),
      new THREE.MeshBasicMaterial({ color: 0x52ff1a, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
    );
    mGlow.rotation.x = Math.PI / 2;
    mGlow.position.z = 5.2;
    this.meteorGroup.add(mCore, mGlow);
    this.meteorGroup.visible = false;
    scene.add(this.meteorGroup);

    // 5. Transformation DNA energy helix burst
    this.transformHelix = new THREE.Group();
    const hMat = new THREE.MeshBasicMaterial({
      color: 0x8dff29,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hGeo = new THREE.TorusGeometry(1.42, 0.065, 6, 24);
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(hGeo, hMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.45 + i * 0.72;
      ring.scale.setScalar(1.04 - Math.abs(i - 1.5) * 0.24); // hourglass silhouette!
      this.transformHelix.add(ring);
    }
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.85, 0.55, 4.2, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x7cff1a,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.y = 2.05;
    this.transformHelix.add(pillar);
    this.transformHelix.visible = false;
    scene.add(this.transformHelix);
  }

  public burst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed = 6,
    life = 0.5,
    size = 1.0,
    gravity = -8,
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const a = Math.random() * Math.PI * 2;
      const el = (Math.random() - 0.15) * Math.PI * 0.85;
      const sp = speed * (0.4 + Math.random() * 0.85);
      p.active = true;
      p.life = life * (0.65 + Math.random() * 0.6);
      p.maxLife = p.life;
      p.px = x + (Math.random() - 0.5) * 0.35;
      p.py = y + (Math.random() - 0.5) * 0.35;
      p.pz = z + (Math.random() - 0.5) * 0.35;
      p.vx = Math.cos(a) * Math.cos(el) * sp;
      p.vy = Math.sin(el) * sp + 1.8;
      p.vz = Math.sin(a) * Math.cos(el) * sp;
      p.gravity = gravity;
      p.size = size * (0.65 + Math.random() * 0.7);
      p.endSize = 0.05;
      p.color.setHex(colorHex);
    }
  }

  public spawnRing(
    x: number,
    y: number,
    z: number,
    startR: number,
    endR: number,
    duration: number,
    colorHex: number,
    telegraph = false,
  ): void {
    const slot = this.rings.find((r) => !r.active) ?? this.rings[0];
    slot.active = true;
    slot.life = duration;
    slot.maxLife = duration;
    slot.startR = startR;
    slot.endR = endR;
    slot.telegraph = telegraph;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = telegraph ? 0.78 : 0.92;
    slot.mesh.position.set(x, y + 0.08, z);
    slot.mesh.scale.setScalar(startR);
    slot.mesh.visible = true;
  }

  public spawnProjectile(cfg: {
    fromPlayer: boolean;
    kind: ProjectileSlot['kind'];
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    gravity?: number;
    damage: number;
    splashRadius?: number;
    life: number;
    color: number;
    scale?: [number, number, number];
    slowDuration?: number;
  }): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.fromPlayer = cfg.fromPlayer;
    slot.kind = cfg.kind;
    slot.x = cfg.x;
    slot.y = cfg.y;
    slot.z = cfg.z;
    slot.vx = cfg.vx;
    slot.vy = cfg.vy;
    slot.vz = cfg.vz;
    slot.gravity = cfg.gravity ?? 0;
    slot.damage = cfg.damage;
    slot.splashRadius = cfg.splashRadius ?? 0;
    slot.life = cfg.life;
    slot.color = cfg.color;
    slot.slowDuration = cfg.slowDuration ?? 0;
    slot.mat.color.setHex(cfg.color);
    const sc = cfg.scale ?? [1, 1, 1];
    slot.mesh.scale.set(sc[0], sc[1], sc[2]);
    slot.mesh.position.set(cfg.x, cfg.y, cfg.z);
    if (cfg.kind === 'laser' || cfg.kind === 'shard') {
      slot.mesh.lookAt(cfg.x + cfg.vx, cfg.y + cfg.vy, cfg.z + cfg.vz);
    }
    slot.mesh.visible = true;
  }

  public clearProjectiles(): void {
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  public update(dt: number): void {
    // Update particles
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy += p.gravity * dt;
      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      const s = THREE.MathUtils.lerp(p.size, p.endSize, t);
      _dummy.position.set(p.px, p.py, p.pz);
      _dummy.rotation.set(t * 5, t * 3, 0);
      _dummy.scale.setScalar(Math.max(0.01, s));
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    // Update shockwave & telegraph rings
    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const eased = r.telegraph ? t : 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(THREE.MathUtils.lerp(r.startR, r.endR, eased));
      r.mat.opacity = r.telegraph ? 0.5 + Math.sin(t * Math.PI * 10) * 0.35 : (1 - t) * 0.9;
    }
  }
}
