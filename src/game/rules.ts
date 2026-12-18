import { FORMS } from './aliens';
import type { AlienId, FormId, SaveData, StoryChapter } from './types';

export const OMNI_WARNING_THRESHOLD = 25;
export const OMNI_RECHARGE_RATE = 22; // ~4.5s to full recharge
export const SAVE_STORAGE_KEY = 'ben10_omnitrix_dawn_save_v1';

export interface OmnitrixState {
  charge: number;
  recharging: boolean;
  activeForm: FormId;
  masterControl: boolean;
}

export interface OmnitrixTickResult {
  state: OmnitrixState;
  timedOut: boolean;
  recharged: boolean;
  warning: boolean;
}

/** Advances Omnitrix battery state for dt seconds. */
export function stepOmnitrix(prev: OmnitrixState, dt: number): OmnitrixTickResult {
  let charge = prev.charge;
  let recharging = prev.recharging;
  let activeForm = prev.activeForm;
  let timedOut = false;
  let recharged = false;

  if (prev.masterControl) {
    charge = Math.min(100, charge + 35 * dt);
    recharging = false;
    return {
      state: { charge, recharging, activeForm, masterControl: true },
      timedOut: false,
      recharged: false,
      warning: false,
    };
  }

  if (recharging) {
    charge = Math.min(100, charge + OMNI_RECHARGE_RATE * dt);
    if (charge >= 100) {
      recharging = false;
      recharged = true;
    }
  } else if (activeForm !== 'ben') {
    const drain = FORMS[activeForm].drainRate;
    charge = Math.max(0, charge - drain * dt);
    if (charge <= 0) {
      activeForm = 'ben';
      recharging = true;
      timedOut = true;
    }
  } else if (charge < 100) {
    // Gentle passive recharge while human
    charge = Math.min(100, charge + 14 * dt);
  }

  const warning = !recharging && activeForm !== 'ben' && charge <= OMNI_WARNING_THRESHOLD;
  return {
    state: { charge, recharging, activeForm, masterControl: false },
    timedOut,
    recharged,
    warning,
  };
}

export function canTransform(state: OmnitrixState, hasOmnitrix: boolean): boolean {
  if (!hasOmnitrix) return false;
  if (state.masterControl) return true;
  if (state.recharging) return false;
  return state.charge >= 10;
}

export function applySpecialEnergy(state: OmnitrixState, cost: number): OmnitrixState {
  if (state.masterControl) return state;
  const nextCharge = Math.max(0, Math.min(100, state.charge - cost));
  if (nextCharge <= 0 && state.activeForm !== 'ben') {
    return { ...state, charge: 0, recharging: true, activeForm: 'ben' };
  }
  return { ...state, charge: nextCharge };
}

export function computeDamageTaken(
  rawDamage: number,
  armor: number,
  invulnerable: boolean,
  shielded: boolean,
): number {
  if (invulnerable || rawDamage <= 0) return 0;
  const clampedArmor = Math.max(0, Math.min(0.65, armor));
  let dmg = rawDamage * (1 - clampedArmor);
  if (shielded) dmg *= 0.35;
  return Math.max(1, Math.round(dmg));
}

export function scaleHpOnFormChange(currentHp: number, oldMaxHp: number, newMaxHp: number): number {
  if (oldMaxHp <= 0) return newMaxHp;
  const ratio = Math.max(0, Math.min(1, currentHp / oldMaxHp));
  if (ratio <= 0) return 0;
  return Math.max(1, Math.min(newMaxHp, Math.round(ratio * newMaxHp)));
}

export function getBossPhase(hp: number, maxHp: number): number {
  if (maxHp <= 0) return 1;
  const pct = hp / maxHp;
  if (pct <= 0.33) return 3;
  if (pct <= 0.66) return 2;
  return 1;
}

/** Fair attack token pool preventing every enemy from firing simultaneously. */
export class AttackTokenPool {
  private readonly maxTokens: number;
  private readonly holders = new Map<number, number>(); // entityId -> expiry time

  constructor(maxTokens = 3) {
    this.maxTokens = maxTokens;
  }

  public tryAcquire(entityId: number, now: number, duration: number): boolean {
    this.prune(now);
    if (this.holders.has(entityId)) return true;
    if (this.holders.size >= this.maxTokens) return false;
    this.holders.set(entityId, now + duration);
    return true;
  }

  public release(entityId: number): void {
    this.holders.delete(entityId);
  }

  public activeCount(now: number): number {
    this.prune(now);
    return this.holders.size;
  }

  public clear(): void {
    this.holders.clear();
  }

  private prune(now: number): void {
    for (const [id, exp] of this.holders) {
      if (exp <= now) this.holders.delete(id);
    }
  }
}

export function getChapterMeta(
  chapter: StoryChapter,
  dronesLeft: number,
  beaconsLeft: number,
  coresFound: number,
  totalCores: number,
): { title: string; objective: string } {
  switch (chapter) {
    case 'intro_cutscene':
      return { title: 'Chapter 1: Summer Night', objective: 'Watch the sky above Bellwood Pines' };
    case 'find_crater':
      return { title: 'Chapter 1: The Meteor', objective: 'Follow the trail to the glowing crater' };
    case 'omnitrix_cutscene':
      return { title: 'Chapter 2: And Then There Were 10', objective: 'Inspect the alien pod' };
    case 'first_battle':
      return {
        title: 'Chapter 2: First Transformation',
        objective: `Defeat the scout probes (${Math.max(0, dronesLeft)} left) · Open Omnitrix`,
      };
    case 'clear_beacons':
      return {
        title: 'Chapter 3: First Contact',
        objective: `Destroy Vilgax drop-beacons (${Math.max(0, beaconsLeft)} left)`,
      };
    case 'boss_cutscene':
      return { title: 'Chapter 4: Incoming Threat', objective: 'Return to the campsite plaza' };
    case 'boss_battle':
      return { title: "Chapter 4: It's Hero Time!", objective: 'Defeat the Giant Mech Droid' };
    case 'victory_cutscene':
      return { title: 'Epilogue: Summer Begins', objective: 'Celebrate with Gwen and Grandpa Max' };
    case 'free_roam':
      return {
        title: 'Free Roam · Master Control',
        objective: `Explore & test all 10 aliens · Cores ${coresFound}/${totalCores}`,
      };
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function computeFinalScore(
  baseScore: number,
  coresCollected: number,
  aliensUsedCount: number,
  elapsedSec: number,
  victory: boolean,
): number {
  const speedBonus = victory ? Math.max(0, Math.round((480 - elapsedSec) * 4)) : 0;
  const varietyBonus = aliensUsedCount * 120;
  const coreBonus = coresCollected * 250;
  return Math.max(0, Math.round(baseScore + speedBonus + varietyBonus + coreBonus));
}

export function serializeSave(data: SaveData): string {
  return JSON.stringify(data);
}

export function parseSave(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.chapter !== 'string' || typeof parsed.score !== 'number') return null;
    return {
      chapter: parsed.chapter as StoryChapter,
      hasOmnitrix: Boolean(parsed.hasOmnitrix),
      masterControl: Boolean(parsed.masterControl),
      score: Math.max(0, Math.floor(parsed.score)),
      bestScore: Math.max(0, Math.floor(parsed.bestScore ?? parsed.score)),
      dronesDefeated: Math.max(0, Math.floor(parsed.dronesDefeated ?? 0)),
      coresCollected: Math.max(0, Math.floor(parsed.coresCollected ?? 0)),
      aliensUsed: Array.isArray(parsed.aliensUsed) ? (parsed.aliensUsed as AlienId[]) : [],
      elapsedSec: Math.max(0, Number(parsed.elapsedSec ?? 0)),
    };
  } catch {
    return null;
  }
}
