export type AlienId =
  | 'heatblast'
  | 'fourarms'
  | 'xlr8'
  | 'diamondhead'
  | 'wildmutt'
  | 'greymatter'
  | 'upgrade'
  | 'stinkfly'
  | 'ripjaws'
  | 'ghostfreak';

export type FormId = 'ben' | AlienId;

export type BodyStyle =
  | 'biped'
  | 'fourarms'
  | 'speedster'
  | 'quadruped'
  | 'tiny'
  | 'flyer'
  | 'floater';

export interface FormDefinition {
  id: FormId;
  index: number; // 0 for ben, 1..10 for aliens (hotkey 1..9, 0)
  hotkey: string;
  name: string;
  species: string;
  homeworld: string;
  role: string;
  badgeLocation: string;
  accentHex: string;
  glowHex: string;
  bodyStyle: BodyStyle;
  scale: number;
  maxHp: number;
  speed: number;
  sprintMultiplier: number;
  jumpForce: number;
  armor: number; // 0..0.55 damage reduction
  canFly: boolean;
  canHover: boolean;
  waterBonus: boolean;
  drainRate: number; // Omnitrix charge per second
  powerRating: number; // 1..10
  speedRating: number; // 1..10
  defenseRating: number; // 1..10
  primaryName: string;
  primaryDesc: string;
  primaryCooldown: number;
  primaryDamage: number;
  primaryRange: number;
  specialName: string;
  specialDesc: string;
  specialCooldown: number;
  specialDamage: number;
  specialEnergyCost: number;
  catchphrase: string;
}

export type GameMode = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type StoryChapter =
  | 'intro_cutscene'
  | 'find_crater'
  | 'omnitrix_cutscene'
  | 'first_battle'
  | 'clear_beacons'
  | 'boss_cutscene'
  | 'boss_battle'
  | 'victory_cutscene'
  | 'free_roam';

export type SpeakerId = 'ben' | 'gwen' | 'max' | 'omnitrix' | 'drone';

export interface DialogueLine {
  speaker: SpeakerId;
  name: string;
  text: string;
  mood?: 'excited' | 'worried' | 'determined' | 'snarky' | 'calm' | 'alert';
}

export interface CutsceneKeyframe {
  time: number; // 0..1 normalized
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}

export interface CutsceneSpec {
  id: 'intro' | 'omnitrix' | 'boss' | 'victory';
  title: string;
  duration: number; // seconds
  keyframes: CutsceneKeyframe[];
  captions?: Array<{ at: number; speaker: string; text: string }>;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'enemy' | 'boss' | 'beacon' | 'npc' | 'pod' | 'core' | 'objective';
}

export interface InteractPrompt {
  id: string;
  label: string;
  keyHint: string;
}

export interface EndStatsSnapshot {
  outcome: 'victory' | 'defeat';
  elapsedSec: number;
  dronesDefeated: number;
  beaconsDestroyed: number;
  coresCollected: number;
  totalCores: number;
  aliensUsedCount: number;
  bossHpPercent: number;
  score: number;
  bestScore: number;
}

export interface HudSnapshot {
  mode: GameMode;
  chapter: StoryChapter;
  chapterTitle: string;
  objectiveText: string;
  objectiveDistance: number | null;
  activeForm: FormId;
  selectedDialAlien: AlienId;
  hasOmnitrix: boolean;
  masterControl: boolean;
  dialOpen: boolean;
  codexOpen: boolean;
  hp: number;
  maxHp: number;
  omniCharge: number; // 0..100
  omniRecharging: boolean;
  omniWarning: boolean;
  primaryCd: number;
  primaryMaxCd: number;
  specialCd: number;
  specialMaxCd: number;
  dashCd: number;
  dashMaxCd: number;
  inWater: boolean;
  isPhasing: boolean;
  isFlying: boolean;
  isTransforming: boolean;
  transformFlashSeq: number;
  transformFlashColor: string;
  transformBannerName: string;
  damageFlashSeq: number;
  score: number;
  combo: number;
  dronesDefeated: number;
  beaconsDestroyed: number;
  totalBeacons: number;
  coresCollected: number;
  totalCores: number;
  aliensUsed: AlienId[];
  elapsedSec: number;
  muted: boolean;
  hasSave: boolean;
  isFreeRoam: boolean;
  cutsceneActive: boolean;
  cutsceneTitle: string;
  cutsceneCaption: { speaker: string; text: string } | null;
  dialogue: DialogueLine | null;
  dialogueIndex: number;
  dialogueTotal: number;
  interactPrompt: InteractPrompt | null;
  toastText: string | null;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  minimapBlips: MinimapBlip[];
  endStats: EndStatsSnapshot | null;
}

export interface SaveData {
  chapter: StoryChapter;
  hasOmnitrix: boolean;
  masterControl: boolean;
  score: number;
  bestScore: number;
  dronesDefeated: number;
  coresCollected: number;
  aliensUsed: AlienId[];
  elapsedSec: number;
}
