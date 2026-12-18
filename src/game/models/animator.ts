import * as THREE from 'three';
import type { BodyStyle, FormId } from '../types';
import type { CharacterRig } from './helpers';

export interface AnimState {
  time: number;
  gaitPhase: number;
  speedRatio: number; // 0..1.6
  grounded: boolean;
  sprinting: boolean;
  attackTimer: number; // counts down from attackDuration
  attackDuration: number;
  attackCombo: number;
  specialTimer: number;
  specialDuration: number;
  transformTimer: number; // > 0 during hero reveal pose
  squashX: number;
  squashY: number;
  phasing: boolean;
}

export function animateCharacterRig(
  rig: CharacterRig,
  form: FormId,
  style: BodyStyle,
  a: AnimState,
): void {
  const t = a.time;
  const g = a.gaitPhase;
  const mv = Math.min(1.5, a.speedRatio);
  const breathe = Math.sin(t * 2.8) * 0.03;
  const swing = Math.sin(g) * Math.min(1.15, mv * 0.85);
  const opp = -swing;

  // Apply smooth squash & stretch on body
  rig.body.scale.set(a.squashX, a.squashY, a.squashX);
  rig.body.rotation.set(0, 0, 0);
  rig.body.position.set(0, rig.baseBodyY, 0);

  // Ghostfreak phasing translucency
  if (form === 'ghostfreak') {
    const targetOp = a.phasing ? 0.34 + Math.sin(t * 24) * 0.1 : 0.94;
    rig.root.traverse((obj) => {
      const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && m.transparent && m !== rig.badgeMat) {
        m.opacity = targetOp;
      }
    });
  }

  // Body locomotion per anatomical style
  if (style === 'quadruped') {
    const gallop = Math.sin(g * 1.15) * Math.min(1.1, mv);
    rig.body.position.y = rig.baseBodyY + Math.abs(Math.cos(g * 1.15)) * 0.16 * mv + breathe;
    rig.body.rotation.x = Math.cos(g * 1.15) * 0.14 * mv + (a.grounded ? 0 : -0.18);
    if (rig.legL) rig.legL.rotation.x = gallop * 0.85;
    if (rig.legR) rig.legR.rotation.x = Math.sin(g * 1.15 + 0.45) * Math.min(1.1, mv) * 0.85;
    if (rig.legBL) rig.legBL.rotation.x = -gallop * 0.85;
    if (rig.legBR) rig.legBR.rotation.x = -Math.sin(g * 1.15 + 0.45) * Math.min(1.1, mv) * 0.85;
    if (rig.head) {
      rig.head.rotation.x = -rig.body.rotation.x * 0.6 + Math.sin(t * 4) * 0.04;
      rig.head.rotation.y = Math.sin(t * 1.9) * 0.12 * (1 - Math.min(1, mv));
    }
    if (rig.jaw) {
      rig.jaw.rotation.x = 0.16 + Math.abs(Math.sin(t * 5.2)) * 0.14 + (a.attackTimer > 0 ? 0.45 : 0);
    }
  } else if (style === 'flyer') {
    const hover = Math.sin(t * 6.5) * 0.16;
    rig.body.position.y = rig.baseBodyY + hover;
    rig.body.rotation.x = 0.16 + mv * 0.24;
    rig.body.rotation.z = Math.sin(t * 4.5) * 0.06;
    const flap = Math.sin(t * (a.grounded ? 26 : 38)) * 0.72;
    if (rig.wingFL) rig.wingFL.rotation.z = 0.22 + flap;
    if (rig.wingFR) rig.wingFR.rotation.z = -0.22 - flap;
    if (rig.wingBL) rig.wingBL.rotation.z = 0.18 - flap * 0.85;
    if (rig.wingBR) rig.wingBR.rotation.z = -0.18 + flap * 0.85;
    if (rig.tail) rig.tail.rotation.x = Math.sin(t * 5) * 0.18;
    if (rig.armL) rig.armL.rotation.x = 0.35 + Math.sin(t * 4) * 0.1;
    if (rig.armR) rig.armR.rotation.x = 0.35 - Math.sin(t * 4) * 0.1;
  } else if (style === 'floater') {
    rig.body.position.y = rig.baseBodyY + Math.sin(t * 3.6) * 0.18;
    rig.body.rotation.x = 0.08 + mv * 0.32;
    rig.body.rotation.z = Math.sin(t * 2.2) * 0.08;
    if (rig.tail) rig.tail.rotation.x = 0.15 + mv * 0.38 + Math.sin(t * 4.8) * 0.18;
    if (rig.tailTip) rig.tailTip.rotation.z = Math.sin(t * 6.2) * 0.32;
    if (rig.armL) {
      rig.armL.rotation.x = -0.28 + Math.sin(t * 3.1) * 0.15;
      rig.armL.rotation.z = 0.22 + Math.sin(t * 2.4) * 0.08;
    }
    if (rig.armR) {
      rig.armR.rotation.x = -0.28 + Math.cos(t * 3.1) * 0.15;
      rig.armR.rotation.z = -0.22 - Math.sin(t * 2.4) * 0.08;
    }
    if (rig.eyeTrack) {
      rig.eyeTrack.position.x = Math.sin(t * 1.8) * 0.09;
      rig.eyeTrack.position.y = 0.18 + rig.eyeTrack.position.x * 0.22;
    }
  } else if (style === 'speedster') {
    const lean = 0.16 + Math.min(0.42, mv * 0.32);
    rig.body.position.y = rig.baseBodyY + Math.abs(Math.sin(g)) * 0.08 * mv + breathe;
    rig.body.rotation.x = lean;
    if (rig.legL) rig.legL.rotation.x = swing * 1.05;
    if (rig.legR) rig.legR.rotation.x = opp * 1.05;
    if (rig.armL) {
      rig.armL.rotation.x = -0.55 + opp * 0.45 + (a.sprinting ? 0.9 : 0);
      rig.armL.rotation.z = 0.18;
    }
    if (rig.armR) {
      rig.armR.rotation.x = -0.55 + swing * 0.45 + (a.sprinting ? 0.9 : 0);
      rig.armR.rotation.z = -0.18;
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(g * 0.8 + t * 2.5) * 0.24;
      rig.tail.rotation.x = -lean * 0.65;
    }
    if (rig.tailTip) rig.tailTip.rotation.y = Math.sin(t * 6) * 0.28;
    // Drop visor down automatically when moving fast or sprinting!
    if (rig.visor) {
      const targetVisorY = mv > 0.55 || a.attackTimer > 0 ? 0.14 : 0.28;
      rig.visor.position.y += (targetVisorY - rig.visor.position.y) * 0.25;
    }
  } else {
    // Biped, Four Arms, Tiny
    const bobAmp = style === 'fourarms' ? 0.12 : style === 'tiny' ? 0.14 : 0.085;
    rig.body.position.y = rig.baseBodyY + Math.abs(Math.sin(g)) * bobAmp * mv + breathe;
    rig.body.rotation.x = mv * 0.12;
    rig.body.rotation.z = Math.cos(g) * (style === 'fourarms' ? 0.065 : 0.025) * mv;
    if (rig.legL) rig.legL.rotation.x = a.grounded ? swing * 0.88 : -0.35;
    if (rig.legR) rig.legR.rotation.x = a.grounded ? opp * 0.88 : 0.35;
    const armSpread = style === 'fourarms' ? 0.28 : 0.09;
    if (rig.armL) {
      rig.armL.rotation.x = a.grounded ? opp * 0.72 : -0.6;
      rig.armL.rotation.z = armSpread;
    }
    if (rig.armR) {
      rig.armR.rotation.x = a.grounded ? swing * 0.72 : -0.6;
      rig.armR.rotation.z = -armSpread;
    }
    if (rig.armL2) {
      rig.armL2.rotation.x = a.grounded ? swing * 0.62 - 0.18 : -0.25;
      rig.armL2.rotation.z = 0.22;
    }
    if (rig.armR2) {
      rig.armR2.rotation.x = a.grounded ? opp * 0.62 - 0.18 : -0.25;
      rig.armR2.rotation.z = -0.22;
    }
    if (rig.head) {
      rig.head.rotation.y = Math.sin(t * 1.4) * 0.06 * (1 - Math.min(1, mv));
      rig.head.rotation.x = -rig.body.rotation.x * 0.4;
    }
  }

  // Heatblast living flames
  if (rig.flames) {
    for (let i = 0; i < rig.flames.length; i++) {
      const f = rig.flames[i];
      const pulse = 0.84 + Math.sin(t * 16 + i * 2.1) * 0.22;
      f.scale.set(0.95 + Math.cos(t * 13 + i) * 0.08, pulse, 0.95);
    }
  }
  // Ripjaws angler lure bounce & jaw idle
  if (rig.lure) {
    rig.lure.rotation.x = Math.sin(t * 4.5 + g) * 0.18;
  }
  if (form === 'ripjaws' && rig.jaw) {
    rig.jaw.rotation.x = 0.12 + (a.attackTimer > 0 ? 0.58 : Math.abs(Math.sin(t * 3.5)) * 0.08);
  }

  // Primary Attack Curve (windup -> strike -> recovery)
  if (a.attackTimer > 0 && a.attackDuration > 0) {
    const p = 1 - a.attackTimer / a.attackDuration; // 0..1
    const wind = p < 0.28 ? -p / 0.28 : p < 0.58 ? THREE.MathUtils.lerp(-1, 1.35, (p - 0.28) / 0.3) : THREE.MathUtils.lerp(1.35, 0, (p - 0.58) / 0.42);
    const leftSide = a.attackCombo % 2 === 0;
    if (style === 'quadruped') {
      rig.body.rotation.x += wind * 0.36;
      if (rig.legL) rig.legL.rotation.x = -wind * 1.1;
      if (rig.legR) rig.legR.rotation.x = -wind * 1.1;
    } else if (style === 'flyer') {
      rig.body.rotation.x += wind * 0.25;
      if (rig.head) rig.head.rotation.x = -wind * 0.4;
    } else {
      rig.body.rotation.y += (leftSide ? -1 : 1) * wind * 0.48;
      if (leftSide && rig.armL) {
        rig.armL.rotation.x = -1.35 * Math.max(0, wind) + 0.55 * Math.max(0, -wind);
        rig.armL.rotation.z = 0.15;
      } else if (rig.armR) {
        rig.armR.rotation.x = -1.35 * Math.max(0, wind) + 0.55 * Math.max(0, -wind);
        rig.armR.rotation.z = -0.15;
      }
      if (style === 'fourarms') {
        if (leftSide && rig.armR2) rig.armR2.rotation.x = -1.1 * Math.max(0, wind);
        if (!leftSide && rig.armL2) rig.armL2.rotation.x = -1.1 * Math.max(0, wind);
      }
    }
  }

  // Special Ability Dramatic Pose
  if (a.specialTimer > 0 && a.specialDuration > 0) {
    const p = 1 - a.specialTimer / a.specialDuration;
    const bell = Math.sin(p * Math.PI);
    if (form === 'xlr8') {
      rig.body.rotation.y += t * 28;
    } else if (form === 'fourarms') {
      // Iconic 4-hand thunderclap!
      const clap = Math.sin(p * Math.PI * 2);
      if (rig.armL) {
        rig.armL.rotation.x = -1.3;
        rig.armL.rotation.z = clap > 0 ? 1.1 : -0.35;
      }
      if (rig.armR) {
        rig.armR.rotation.x = -1.3;
        rig.armR.rotation.z = clap > 0 ? -1.1 : 0.35;
      }
      if (rig.armL2) {
        rig.armL2.rotation.x = -1.2;
        rig.armL2.rotation.z = clap > 0 ? 0.95 : -0.3;
      }
      if (rig.armR2) {
        rig.armR2.rotation.x = -1.2;
        rig.armR2.rotation.z = clap > 0 ? -0.95 : 0.3;
      }
    } else {
      rig.body.position.y += bell * 0.25;
      if (rig.armL) {
        rig.armL.rotation.x = -1.6 * bell;
        rig.armL.rotation.z = 0.75 * bell;
      }
      if (rig.armR) {
        rig.armR.rotation.x = -1.6 * bell;
        rig.armR.rotation.z = -0.75 * bell;
      }
    }
  }

  // Transformation hero power-pose
  if (a.transformTimer > 0) {
    const p = Math.min(1, a.transformTimer / 0.65);
    const flex = Math.sin(p * Math.PI);
    rig.body.position.y += flex * 0.22;
    rig.body.rotation.x = -0.18 * flex;
    if (rig.armL) {
      rig.armL.rotation.x = -0.9 * flex;
      rig.armL.rotation.z = 0.65 * flex;
    }
    if (rig.armR) {
      rig.armR.rotation.x = -0.9 * flex;
      rig.armR.rotation.z = -0.65 * flex;
    }
    if (rig.armL2) rig.armL2.rotation.z = 0.85 * flex;
    if (rig.armR2) rig.armR2.rotation.z = -0.85 * flex;
  }
}

export function animateNpcIdle(rig: CharacterRig, time: number, phaseOffset: number, lookYaw?: number): void {
  const t = time + phaseOffset;
  rig.body.position.y = rig.baseBodyY + Math.sin(t * 2.4) * 0.035;
  if (rig.armL) {
    rig.armL.rotation.z = 0.14 + Math.sin(t * 1.9) * 0.06;
    rig.armL.rotation.x = Math.sin(t * 1.3) * 0.08;
  }
  if (rig.armR) {
    rig.armR.rotation.z = -0.14 - Math.sin(t * 1.9) * 0.06;
    rig.armR.rotation.x = -0.25 + Math.sin(t * 2.1) * 0.12;
  }
  if (rig.head) {
    rig.head.rotation.y = Math.sin(t * 1.1) * 0.14;
  }
  if (lookYaw !== undefined) {
    const diff = Math.atan2(Math.sin(lookYaw - rig.root.rotation.y), Math.cos(lookYaw - rig.root.rotation.y));
    rig.root.rotation.y += diff * 0.08;
  }
}
