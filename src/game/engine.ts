import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ALIEN_ORDER, FORMS, getNextAlien } from './aliens';
import { gameAudio } from './audio';
import { animateCharacterRig, animateNpcIdle } from './models/animator';
import {
  buildCrabCrawler,
  buildDropBeacon,
  buildGiantMechBoss,
  buildMortarTurret,
  buildScoutProbe,
  type EnemyRig,
} from './models/enemies';
import { createContactShadow, type CharacterRig } from './models/helpers';
import { buildAllPlayerRigs } from './models/index';
import {
  AttackTokenPool,
  SAVE_STORAGE_KEY,
  applySpecialEnergy,
  canTransform,
  computeDamageTaken,
  computeFinalScore,
  getBossPhase,
  getChapterMeta,
  parseSave,
  scaleHpOnFormChange,
  serializeSave,
  stepOmnitrix,
  type OmnitrixState,
} from './rules';
import { CUTSCENES, DIALOGUES } from './story';
import {
  BEACON_POSITIONS,
  LANDMARKS,
  STATIC_COLLIDERS,
  WATER_LEVEL,
  clampToPlayableWorld,
  groundHeightAt,
  isInWater,
} from './terrain';
import { createTextureLibrary, type TextureLibrary } from './textures';
import type {
  AlienId,
  CutsceneSpec,
  DialogueLine,
  EndStatsSnapshot,
  FormId,
  GameMode,
  HudSnapshot,
  InteractPrompt,
  MinimapBlip,
  StoryChapter,
} from './types';
import { VfxSystem } from './vfx';
import { buildOpenWorld, type WorldRefs } from './world';

type EnemyKind = 'scout' | 'crawler' | 'mortar' | 'boss';

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  rig: EnemyRig;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  radius: number;
  state: 'idle' | 'approach' | 'windup' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  attackCd: number;
  hitFlash: number;
  slowTimer: number;
  stunTimer: number;
  orbitDir: number;
  targetX: number;
  targetZ: number;
  bossAttackKind: 'slam' | 'laser' | 'summon';
  homeX: number;
  homeZ: number;
}

interface BeaconEntity {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  hitFlash: number;
  visual: ReturnType<typeof buildDropBeacon>;
}

interface PickupEntity {
  kind: 'heal' | 'energy';
  mesh: THREE.Mesh;
  x: number;
  z: number;
  baseY: number;
  life: number;
}

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class Ben10Engine {
  private readonly container: HTMLElement;
  private readonly onHud: (snap: HudSnapshot) => void;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly playerLight: THREE.PointLight;
  private readonly textures: TextureLibrary;
  private readonly world: WorldRefs;
  private readonly vfx: VfxSystem;
  private readonly playerGroup: THREE.Group;
  private readonly playerRigs: Record<FormId, CharacterRig>;
  private readonly playerShadow: THREE.Mesh;
  private readonly resizeObserver: ResizeObserver;
  private readonly envRT: THREE.WebGLRenderTarget;

  private disposed = false;
  private frameId = 0;
  private lastPerfMs = performance.now();
  private hudEmitAccum = 0;
  private worldTime = 0;
  private elapsedSec = 0;
  private hitstop = 0;
  private shakeTrauma = 0;
  private nextEntityId = 1;

  // Game state
  private mode: GameMode = 'title';
  private chapter: StoryChapter = 'find_crater';
  private hasOmnitrix = false;
  private isFreeRoam = false;
  private dialOpen = false;
  private codexOpen = false;
  private selectedDialAlien: AlienId = 'heatblast';
  private omni: OmnitrixState = { charge: 100, recharging: false, activeForm: 'ben', masterControl: false };
  private warningBeepAccum = 0;
  private warningState = false;

  // Player physics & combat
  private px = 2.0;
  private py = 0.0;
  private pz = 4.2;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private playerYaw = Math.atan2(LANDMARKS.crater.x - 2.0, LANDMARKS.crater.z - 4.2);
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private gaitPhase = 0;
  private squashX = 1;
  private squashY = 1;
  private hp = 100;
  private maxHp = 100;
  private invulnTimer = 0;
  private shieldTimer = 0;
  private phaseTimer = 0;
  private primaryCd = 0;
  private specialCd = 0;
  private dashCd = 0;
  private attackAnimTimer = 0;
  private attackAnimDur = 0.35;
  private attackCombo = 0;
  private specialAnimTimer = 0;
  private specialAnimDur = 0.65;
  private transformAnimTimer = 0;
  private transformFlashSeq = 0;
  private transformFlashColor = '#7cff1a';
  private transformBannerName = '';
  private damageFlashSeq = 0;
  private trailSpawnAccum = 0;

  // Camera
  private camYaw = Math.PI + Math.atan2(LANDMARKS.crater.x - 2.0, LANDMARKS.crater.z - 4.2);
  private camPitch = 0.32;
  private currentFov = 54;
  private draggingLook = false;
  private dragPointerId = -1;
  private lastDragX = 0;
  private lastDragY = 0;

  // Cutscene & dialogue
  private activeCutscene: CutsceneSpec | null = null;
  private cutsceneElapsed = 0;
  private cutsceneOnDone: (() => void) | null = null;
  private cutsceneMeteorDone = false;
  private cutsceneWatchDone = false;
  private dialogueQueue: DialogueLine[] = [];
  private dialogueIdx = 0;
  private dialogueOnDone: (() => void) | null = null;
  private toastText: string | null = null;
  private toastTimer = 0;

  // Progress & entities
  private score = 0;
  private bestScore = 0;
  private combo = 0;
  private comboTimer = 0;
  private dronesDefeated = 0;
  private aliensUsed = new Set<AlienId>();
  private enemies: EnemyEntity[] = [];
  private beacons: BeaconEntity[] = [];
  private pickups: PickupEntity[] = [];
  private readonly tokenPool = new AttackTokenPool(3);
  private endStats: EndStatsSnapshot | null = null;

  // Input state
  private readonly keys = new Set<string>();
  private readonly justPressed = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private holdJumpBtn = false;

  constructor(container: HTMLElement, onHud: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.isSoftwareGl = detectSoftwareGl();

    // Load best score / save
    const saved = this.readSave();
    if (saved) this.bestScore = saved.bestScore;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x283649);
    this.scene.fog = new THREE.FogExp2(0x2a394c, 0.0115);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(54, w / h, 0.15, 260);
    this.renderer.setSize(w, h, false);

    // Studio PMREM reflection map (required for crisp metallic PBR)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.52;
    pmrem.dispose();

    // Warm/cool twilight outdoor lighting rig
    const hemi = new THREE.HemisphereLight(0x88b2e8, 0x3a2e24, 1.15);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffc98a, 2.05);
    this.keyLight.position.set(42, 34, 24);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 120;
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Subtle cool moon rim light
    const rim = new THREE.DirectionalLight(0x6ea8ff, 0.65);
    rim.position.set(-40, 28, -45);
    this.scene.add(rim);

    // Dynamic player VFX / transformation point light
    this.playerLight = new THREE.PointLight(0x7cff1a, 0, 14, 1.7);
    this.scene.add(this.playerLight);

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createTextureLibrary(maxAniso);
    this.world = buildOpenWorld(this.scene, this.textures);
    this.vfx = new VfxSystem(this.scene);

    // Player group containing all 11 rigged articulated models (swapped via .visible for zero hitching!)
    this.playerGroup = new THREE.Group();
    this.playerRigs = buildAllPlayerRigs(this.textures);
    (Object.keys(this.playerRigs) as FormId[]).forEach((id) => this.playerGroup.add(this.playerRigs[id].root));
    this.playerShadow = createContactShadow(this.textures, 0.85);
    this.scene.add(this.playerShadow);
    this.scene.add(this.playerGroup);
    this.py = groundHeightAt(this.px, this.pz);
    this.syncPlayerTransform();

    // Place initial showcase drop-beacons hidden until Chapter 3 / Free Roam
    this.initBeacons();

    // Pre-warm shaders on GPU only
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Support ?autostart=1 directly into Free Roam with all 10 aliens ready!
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.startFreeRoam(false);
    } else if (params.get('autostart') === 'story') {
      this.startNewStory(true, false);
    } else {
      this.setBodyState('title');
      this.emitHud();
    }

    this.scheduleNextFrame(true);
  }

  private setBodyState(mode: GameMode): void {
    this.mode = mode;
    const attr = mode === 'victory' || mode === 'defeat' ? 'gameover' : mode;
    document.body.dataset.state = attr;
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private readonly onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    gameAudio.unlock();
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
      this.handleDiscreteKey(code);
    }
    this.keys.add(code);
  };

  private readonly onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'Space' && this.vy > 3.5 && !FORMS[this.omni.activeForm].canFly) {
      this.vy *= 0.48; // variable jump cut
    }
  };

  private readonly onBlur = () => {
    this.keys.clear();
    this.justPressed.clear();
    this.draggingLook = false;
    this.holdJumpBtn = false;
  };

  private readonly onPointerDown = (e: PointerEvent) => {
    if (e.target !== this.renderer.domElement) return;
    gameAudio.unlock();
    if (this.mode !== 'playing' || this.dialOpen || this.codexOpen || this.activeCutscene || this.dialogueQueue.length > 0) return;
    if (e.button === 2) {
      this.triggerSpecial();
      return;
    }
    this.draggingLook = true;
    this.dragPointerId = e.pointerId;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.renderer.domElement.setPointerCapture?.(e.pointerId);
  };

  private readonly onPointerMove = (e: PointerEvent) => {
    if (!this.draggingLook || e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.camYaw -= dx * 0.0068;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0048, 0.08, 1.05);
  };

  private readonly onPointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.dragPointerId) {
      this.draggingLook = false;
      this.dragPointerId = -1;
    }
  };

  private readonly onContextMenu = (e: MouseEvent) => e.preventDefault();

  private readonly onWheel = (e: WheelEvent) => {
    if (this.dialOpen) {
      this.cycleDial(e.deltaY > 0 ? 1 : -1);
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private handleDiscreteKey(code: string): void {
    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startNewStory(false);
      }
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (this.mode === 'paused') {
      if (code === 'Escape' || code === 'KeyP') this.resume();
      return;
    }
    if (this.mode !== 'playing') return;

    if (this.codexOpen) {
      if (code === 'Escape' || code === 'KeyI') this.setCodexOpen(false);
      return;
    }
    if (this.activeCutscene) {
      if (code === 'Escape' || code === 'Space' || code === 'Enter') this.skipCutscene();
      return;
    }
    if (this.dialogueQueue.length > 0) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyE') this.advanceDialogue();
      else if (code === 'Escape') this.skipDialogue();
      return;
    }
    if (this.dialOpen) {
      if (code === 'Escape' || code === 'KeyQ' || code === 'Tab') this.setDialOpen(false);
      else if (code === 'ArrowRight' || code === 'KeyD') this.cycleDial(1);
      else if (code === 'ArrowLeft' || code === 'KeyA') this.cycleDial(-1);
      else if (code === 'Enter' || code === 'Space') this.transformTo(this.selectedDialAlien);
      else if (code === 'KeyB') this.revertToBen(false);
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      this.pause();
    } else if (code === 'KeyQ' || code === 'Tab') {
      this.toggleDial();
    } else if (code === 'Space') {
      this.triggerJump();
    } else if (code === 'KeyF') {
      this.triggerPrimary();
    } else if (code === 'KeyR' || code === 'KeyK') {
      this.triggerSpecial();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.triggerDash();
    } else if (code === 'KeyE') {
      this.triggerInteract();
    } else if (code === 'KeyB' || code === 'KeyC') {
      if (this.omni.activeForm !== 'ben') this.revertToBen(false);
    } else if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      const idx = n === 0 ? 9 : n - 1;
      if (idx >= 0 && idx < ALIEN_ORDER.length && this.hasOmnitrix) {
        this.transformTo(ALIEN_ORDER[idx]);
      }
    }
  }

  // ---- Public UI / Touch Actions ----

  public setJoystick(x: number, y: number): void {
    this.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.joyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setHoldJump(held: boolean): void {
    this.holdJumpBtn = held;
    if (held) this.triggerJump();
  }

  public toggleMute(): void {
    gameAudio.setMuted(!gameAudio.isMuted());
    this.emitHud();
  }

  public setCodexOpen(open: boolean): void {
    this.codexOpen = open;
    this.emitHud();
  }

  public pause(): void {
    if (this.mode !== 'playing') return;
    this.keys.clear();
    this.dialOpen = false;
    this.setBodyState('paused');
    this.emitHud();
  }

  public resume(): void {
    if (this.mode !== 'paused') return;
    this.lastPerfMs = performance.now();
    this.setBodyState('playing');
    this.emitHud();
  }

  public returnToTitle(): void {
    this.clearDynamicEntities();
    this.activeCutscene = null;
    this.dialogueQueue = [];
    this.dialOpen = false;
    this.codexOpen = false;
    this.vfx.meteorGroup.visible = false;
    this.vfx.transformHelix.visible = false;
    this.setActiveFormImmediate('ben');
    this.hasOmnitrix = false;
    if (this.playerRigs.ben.wristWatch) this.playerRigs.ben.wristWatch.visible = false;
    this.placePlayer(2.0, 4.2, Math.atan2(LANDMARKS.crater.x - 2.0, LANDMARKS.crater.z - 4.2));
    this.setBodyState('title');
    this.emitHud();
  }

  public startNewStory(skipIntro = false, fromGesture = true): void {
    if (fromGesture) gameAudio.unlock();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.resetRunState(false);
    this.setBodyState('playing');
    this.placePlayer(2.0, 4.2, Math.atan2(LANDMARKS.crater.x - 2.0, LANDMARKS.crater.z - 4.2));
    this.camYaw = Math.PI + this.playerYaw;
    this.camPitch = 0.28;

    if (skipIntro) {
      this.chapter = 'find_crater';
      this.showToast('Follow the glowing green beam to the crash crater!');
    } else {
      this.chapter = 'intro_cutscene';
      this.playCutscene(CUTSCENES.intro, () => {
        this.chapter = 'find_crater';
        this.saveProgress();
        this.startDialogue(DIALOGUES.after_intro, () => {
          this.showToast('Follow the path east toward the glowing crater');
        });
      });
    }
    this.emitHud();
  }

  public continueStory(): void {
    const saved = this.readSave();
    if (!saved) {
      this.startNewStory(false);
      return;
    }
    gameAudio.unlock();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.resetRunState(saved.masterControl);
    this.hasOmnitrix = saved.hasOmnitrix;
    if (this.playerRigs.ben.wristWatch) this.playerRigs.ben.wristWatch.visible = saved.hasOmnitrix;
    this.score = saved.score;
    this.bestScore = Math.max(this.bestScore, saved.bestScore);
    this.dronesDefeated = saved.dronesDefeated;
    this.elapsedSec = saved.elapsedSec;
    saved.aliensUsed.forEach((a) => this.aliensUsed.add(a));
    for (let i = 0; i < Math.min(saved.coresCollected, this.world.dataCores.length); i++) {
      this.world.dataCores[i].collected = true;
      this.world.dataCores[i].mesh.visible = false;
    }
    this.setBodyState('playing');

    if (saved.chapter === 'first_battle' && this.hasOmnitrix) {
      this.placePlayer(LANDMARKS.crater.x - 3.5, LANDMARKS.crater.z + 2.0, 0.5);
      this.enterFirstBattle();
    } else if (saved.chapter === 'clear_beacons' && this.hasOmnitrix) {
      this.placePlayer(2.0, 4.2, Math.PI * 0.25);
      this.enterClearBeacons();
    } else if (saved.chapter === 'boss_battle' && this.hasOmnitrix) {
      this.placePlayer(2.0, 4.2, Math.atan2(LANDMARKS.bossArena.x - 2, LANDMARKS.bossArena.z - 4.2));
      this.enterBossBattle();
    } else if (saved.chapter === 'free_roam') {
      this.startFreeRoam();
      return;
    } else {
      this.chapter = 'find_crater';
      this.placePlayer(2.0, 4.2, Math.atan2(LANDMARKS.crater.x - 2.0, LANDMARKS.crater.z - 4.2));
    }
    this.camYaw = Math.PI + this.playerYaw;
    this.emitHud();
  }

  public startFreeRoam(fromGesture = true): void {
    if (fromGesture) gameAudio.unlock();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.resetRunState(true);
    this.isFreeRoam = true;
    this.hasOmnitrix = true;
    this.omni.masterControl = true;
    if (this.playerRigs.ben.wristWatch) this.playerRigs.ben.wristWatch.visible = true;
    this.chapter = 'free_roam';
    this.setBodyState('playing');
    this.placePlayer(4.0, 5.5, Math.atan2(LANDMARKS.crater.x - 4.0, LANDMARKS.crater.z - 5.5));
    this.camYaw = Math.PI + this.playerYaw;
    this.camPitch = 0.28;
    // Spawn a friendly mix of patrolling drones & beacons to test all 10 aliens right away!
    this.activateBeaconsAndSquads();
    this.spawnEnemy('scout', 18, 8);
    this.spawnEnemy('crawler', 14, -4);
    this.showToast('Master Control Active — Press Q or tap the Omnitrix to switch all 10 aliens!');
    this.emitHud();
  }

  public restartCurrent(): void {
    if (this.isFreeRoam) {
      this.startFreeRoam();
    } else if (this.chapter === 'boss_battle' && this.hasOmnitrix) {
      this.clearDynamicEntities();
      this.hp = this.maxHp;
      this.omni.charge = 100;
      this.omni.recharging = false;
      this.endStats = null;
      this.setBodyState('playing');
      this.placePlayer(2.0, 4.5, Math.atan2(LANDMARKS.bossArena.x - 2, LANDMARKS.bossArena.z - 4.5));
      this.enterBossBattle();
      this.emitHud();
    } else {
      this.startNewStory(true);
    }
  }

  public toggleDial(): void {
    if (this.mode !== 'playing' || this.activeCutscene || this.dialogueQueue.length > 0) return;
    if (!this.hasOmnitrix) {
      this.showToast('Find the glowing meteor pod in the eastern crater first!');
      return;
    }
    this.setDialOpen(!this.dialOpen);
  }

  public setDialOpen(open: boolean): void {
    if (open && !this.hasOmnitrix) return;
    this.dialOpen = open;
    if (open) {
      gameAudio.dialOpen();
      if (this.omni.activeForm !== 'ben') {
        this.selectedDialAlien = this.omni.activeForm;
      }
    }
    this.emitHud();
  }

  public selectDialAlien(id: AlienId): void {
    if (this.selectedDialAlien !== id) {
      this.selectedDialAlien = id;
      gameAudio.dialTick();
      this.emitHud();
    }
  }

  public cycleDial(delta: number): void {
    this.selectDialAlien(getNextAlien(this.selectedDialAlien, delta));
  }

  public transformTo(alien: AlienId): void {
    if (!canTransform(this.omni, this.hasOmnitrix)) {
      gameAudio.warningBeep();
      this.showToast(this.omni.recharging ? 'Omnitrix recharging — wait a moment!' : 'Omnitrix not ready!');
      return;
    }
    this.dialOpen = false;
    this.selectedDialAlien = alien;
    if (this.omni.activeForm === alien) {
      this.emitHud();
      return;
    }
    const oldMax = this.maxHp;
    const def = FORMS[alien];
    this.omni.activeForm = alien;
    this.maxHp = def.maxHp;
    this.hp = scaleHpOnFormChange(this.hp, oldMax, this.maxHp);
    // Slight heroic boost on transform
    this.hp = Math.min(this.maxHp, this.hp + 10);
    this.setActiveFormImmediate(alien);
    this.aliensUsed.add(alien);
    this.transformAnimTimer = 0.65;
    this.invulnTimer = Math.max(this.invulnTimer, 0.85);
    this.phaseTimer = 0;
    this.shieldTimer = 0;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.45);
    this.transformFlashSeq++;
    this.transformFlashColor = '#7cff1a';
    this.transformBannerName = def.name.toUpperCase();
    this.playerLight.color.setHex(0x7cff1a);
    this.playerLight.intensity = 14;

    this.vfx.burst(this.px, this.py + 1.2, this.pz, 28, 0x7cff1a, 8.5, 0.65, 1.35, -2);
    this.vfx.spawnRing(this.px, this.py, this.pz, 0.6, 5.8, 0.55, 0x7cff1a);
    this.vfx.transformHelix.visible = true;
    this.vfx.transformHelix.position.set(this.px, this.py, this.pz);
    gameAudio.transform();
    this.saveProgress();
    this.emitHud();
  }

  public revertToBen(timedOut: boolean): void {
    this.dialOpen = false;
    if (this.omni.activeForm === 'ben') return;
    const oldMax = this.maxHp;
    this.omni.activeForm = 'ben';
    this.maxHp = FORMS.ben.maxHp;
    this.hp = scaleHpOnFormChange(this.hp, oldMax, this.maxHp);
    this.setActiveFormImmediate('ben');
    this.phaseTimer = 0;
    this.shieldTimer = 0;
    this.transformFlashSeq++;
    this.transformFlashColor = timedOut ? '#ff3547' : '#a8ff66';
    this.transformBannerName = timedOut ? 'OMNITRIX TIMED OUT' : 'BEN TENNYSON';
    this.playerLight.color.setHex(timedOut ? 0xff3547 : 0x7cff1a);
    this.playerLight.intensity = 24;
    this.vfx.burst(this.px, this.py + 1.0, this.pz, 20, timedOut ? 0xff3547 : 0x7cff1a, 6, 0.5, 1.1, -3);
    gameAudio.revert();
    this.emitHud();
  }

  public skipCutscene(): void {
    if (!this.activeCutscene) return;
    this.vfx.meteorGroup.visible = false;
    const cb = this.cutsceneOnDone;
    this.activeCutscene = null;
    this.cutsceneOnDone = null;
    cb?.();
    this.emitHud();
  }

  public advanceDialogue(): void {
    if (this.dialogueQueue.length === 0) return;
    this.dialogueIdx++;
    if (this.dialogueIdx >= this.dialogueQueue.length) {
      const cb = this.dialogueOnDone;
      this.dialogueQueue = [];
      this.dialogueIdx = 0;
      this.dialogueOnDone = null;
      cb?.();
    } else {
      gameAudio.voiceBlip(this.dialogueQueue[this.dialogueIdx].speaker);
    }
    this.emitHud();
  }

  public skipDialogue(): void {
    if (this.dialogueQueue.length === 0) return;
    const cb = this.dialogueOnDone;
    this.dialogueQueue = [];
    this.dialogueIdx = 0;
    this.dialogueOnDone = null;
    cb?.();
    this.emitHud();
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing' || this.activeCutscene || this.dialogueQueue.length > 0 || this.dialOpen) return;
    const prompt = this.computeInteractPrompt();
    if (!prompt) return;
    if (prompt.id === 'pod') {
      this.collectOmnitrix();
    } else if (prompt.id === 'max') {
      this.startDialogue(DIALOGUES.npc_max);
    } else if (prompt.id === 'gwen') {
      this.startDialogue(DIALOGUES.npc_gwen);
    }
  }

  public triggerJump(): void {
    if (this.mode !== 'playing' || this.activeCutscene || this.dialogueQueue.length > 0 || this.dialOpen) return;
    const def = FORMS[this.omni.activeForm];
    if (def.canFly) {
      this.vy = Math.max(this.vy, 7.6);
      this.grounded = false;
      gameAudio.jump(false);
      return;
    }
    this.jumpBuffer = 0.14;
  }

  public triggerDash(): void {
    if (this.mode !== 'playing' || this.activeCutscene || this.dialogueQueue.length > 0 || this.dialOpen) return;
    if (this.dashCd > 0) return;
    const def = FORMS[this.omni.activeForm];
    this.dashCd = def.id === 'xlr8' ? 0.55 : 1.15;
    const boost = def.id === 'xlr8' ? 28 : 18;
    this.vx = Math.sin(this.playerYaw) * boost;
    this.vz = Math.cos(this.playerYaw) * boost;
    this.invulnTimer = Math.max(this.invulnTimer, 0.24);
    this.vfx.burst(this.px, this.py + 0.8, this.pz, 10, parseInt(def.glowHex.slice(1), 16), 5, 0.35, 0.85, -2);
    gameAudio.dash();
  }

  public triggerPrimary(): void {
    if (this.mode !== 'playing' || this.activeCutscene || this.dialogueQueue.length > 0 || this.dialOpen) return;
    if (this.primaryCd > 0) return;
    const def = FORMS[this.omni.activeForm];
    this.primaryCd = def.primaryCooldown;
    this.attackAnimDur = Math.max(0.24, def.primaryCooldown * 0.82);
    this.attackAnimTimer = this.attackAnimDur;
    this.attackCombo = (this.attackCombo + 1) % 4;
    gameAudio.attack(def.id);

    // Subtle soft auto-aim toward closest target in front/nearby (huge mobile usability boost!)
    const target = this.findNearestTarget(def.primaryRange + 4);
    if (target) {
      this.playerYaw = Math.atan2(target.x - this.px, target.z - this.pz);
    }
    const fx = Math.sin(this.playerYaw);
    const fz = Math.cos(this.playerYaw);
    const originY = this.py + (def.id === 'greymatter' ? 0.65 : def.id === 'stinkfly' ? 1.55 : 1.35 * def.scale);

    const aimVy = target ? THREE.MathUtils.clamp(((target.y + 1.0 - originY) / Math.max(4, target.dist)) * 28, -10, 12) : 0;

    switch (def.id) {
      case 'heatblast':
        this.vfx.spawnProjectile({
          fromPlayer: true,
          kind: 'fireball',
          x: this.px + fx * 1.0,
          y: originY,
          z: this.pz + fz * 1.0,
          vx: fx * 28,
          vy: aimVy,
          vz: fz * 28,
          damage: def.primaryDamage,
          splashRadius: 2.8,
          life: 1.3,
          color: 0xff8c1a,
          scale: [1.35, 1.35, 1.35],
        });
        this.vfx.burst(this.px + fx * 0.9, originY, this.pz + fz * 0.9, 6, 0xffcc33, 5, 0.25, 0.7, 2);
        break;
      case 'diamondhead':
        for (const spread of [-0.17, 0, 0.17]) {
          const ang = this.playerYaw + spread;
          this.vfx.spawnProjectile({
            fromPlayer: true,
            kind: 'shard',
            x: this.px + Math.sin(ang) * 1.0,
            y: originY,
            z: this.pz + Math.cos(ang) * 1.0,
            vx: Math.sin(ang) * 32,
            vy: aimVy * 0.9,
            vz: Math.cos(ang) * 32,
            damage: def.primaryDamage,
            life: 1.1,
            color: 0x3efce0,
            scale: [0.55, 0.55, 2.2],
          });
        }
        break;
      case 'upgrade':
        this.vfx.spawnProjectile({
          fromPlayer: true,
          kind: 'laser',
          x: this.px + fx * 0.9,
          y: originY + 0.2,
          z: this.pz + fz * 0.9,
          vx: fx * 42,
          vy: aimVy * 1.15,
          vz: fz * 42,
          damage: def.primaryDamage,
          life: 0.95,
          color: 0x4dff26,
          scale: [0.5, 0.5, 3.2],
        });
        break;
      case 'stinkfly':
        this.vfx.spawnProjectile({
          fromPlayer: true,
          kind: 'slime',
          x: this.px + fx * 1.1,
          y: originY,
          z: this.pz + fz * 1.1,
          vx: fx * 22,
          vy: aimVy + 4.8,
          vz: fz * 22,
          gravity: -16,
          damage: def.primaryDamage,
          splashRadius: 3.4,
          life: 1.8,
          color: 0xb6ff2e,
          scale: [1.3, 1.3, 1.3],
          slowDuration: 3.0,
        });
        break;
      case 'greymatter':
        this.vfx.spawnProjectile({
          fromPlayer: true,
          kind: 'emp',
          x: this.px + fx * 0.6,
          y: originY,
          z: this.pz + fz * 0.6,
          vx: fx * 34,
          vy: aimVy,
          vz: fz * 34,
          damage: def.primaryDamage,
          life: 1.0,
          color: 0xd4ff33,
          scale: [0.65, 0.65, 1.5],
          slowDuration: 2.0,
        });
        break;
      case 'ben':
        this.vfx.spawnProjectile({
          fromPlayer: true,
          kind: 'pebble',
          x: this.px + fx * 0.7,
          y: originY,
          z: this.pz + fz * 0.7,
          vx: fx * 24,
          vy: 3.2,
          vz: fz * 24,
          gravity: -14,
          damage: def.primaryDamage,
          life: 1.0,
          color: 0xd0d6cc,
          scale: [0.55, 0.55, 0.55],
        });
        break;
      default: {
        // Melee brawlers: Four Arms, XLR8, Wildmutt, Ripjaws, Ghostfreak
        const lunge = def.id === 'xlr8' ? 14 : def.id === 'wildmutt' ? 12 : 7.5;
        this.vx += fx * lunge;
        this.vz += fz * lunge;
        const reach = def.primaryRange;
        const col = parseInt(def.glowHex.slice(1), 16);
        this.vfx.burst(this.px + fx * (reach * 0.55), this.py + 1.2, this.pz + fz * (reach * 0.55), 10, col, 6.5, 0.28, 0.9, -2);
        this.dealArcDamage(reach, def.primaryDamage, def.id === 'fourarms' ? 14 : 7, col, def.id === 'fourarms');
      }
    }
  }

  public triggerSpecial(): void {
    if (this.mode !== 'playing' || this.activeCutscene || this.dialogueQueue.length > 0 || this.dialOpen) return;
    if (this.specialCd > 0) return;
    const def = FORMS[this.omni.activeForm];
    this.specialCd = def.specialCooldown;
    this.specialAnimDur = 0.72;
    this.specialAnimTimer = this.specialAnimDur;
    this.omni = applySpecialEnergy(this.omni, def.specialEnergyCost);
    gameAudio.special(def.id);
    const col = parseInt(def.glowHex.slice(1), 16);
    this.playerLight.color.setHex(col);
    this.playerLight.intensity = 28;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.35);

    switch (def.id) {
      case 'ben':
        this.triggerDash();
        this.invulnTimer = 0.55;
        break;
      case 'heatblast':
        this.vfx.spawnRing(this.px, this.py, this.pz, 0.8, 9.5, 0.65, 0xff7a1a);
        this.vfx.burst(this.px, this.py + 1.0, this.pz, 36, 0xffae19, 12, 0.75, 1.5, 6);
        this.dealRadialDamage(this.px, this.pz, 9.2, def.specialDamage, 13, 0xff7a1a, 0.6, true);
        break;
      case 'fourarms':
        this.vfx.spawnRing(this.px, this.py, this.pz, 1.0, 12.0, 0.58, 0xffe135);
        this.vfx.spawnRing(this.px, this.py + 0.6, this.pz, 0.6, 8.5, 0.45, 0xff4d33);
        this.vfx.burst(this.px, this.py + 1.2, this.pz, 40, 0xff6b4a, 14, 0.65, 1.4, -10);
        this.dealRadialDamage(this.px, this.pz, 11.5, def.specialDamage, 20, 0xff4d33, 1.6, true);
        break;
      case 'xlr8':
        this.vfx.spawnRing(this.px, this.py, this.pz, 1.0, 10.5, 0.75, 0x2596ff);
        this.vfx.burst(this.px, this.py + 1.1, this.pz, 38, 0x4cd8ff, 13, 0.7, 1.15, 7);
        this.dealRadialDamage(this.px, this.pz, 10.0, def.specialDamage, 15, 0x4cd8ff, 1.2, true);
        break;
      case 'diamondhead':
        this.shieldTimer = 4.0;
        this.vfx.spawnRing(this.px, this.py, this.pz, 0.8, 10.2, 0.62, 0x20e3c2);
        this.vfx.burst(this.px, this.py + 0.8, this.pz, 36, 0x7efce8, 11, 0.7, 1.6, -12);
        this.dealRadialDamage(this.px, this.pz, 9.8, def.specialDamage, 14, 0x7efce8, 0.8, true);
        this.showToast('Crystal barrier active!');
        break;
      case 'wildmutt':
        this.vfx.spawnRing(this.px, this.py + 0.4, this.pz, 1.0, 22.0, 0.9, 0xffb347);
        this.vfx.spawnRing(this.px, this.py + 0.4, this.pz, 0.8, 14.0, 0.65, 0x7cff1a);
        this.vfx.burst(this.px, this.py + 1.1, this.pz, 22, 0xffc15e, 9, 0.55, 1.1, 1);
        this.dealRadialDamage(this.px, this.pz, 14.5, def.specialDamage, 10, 0xffc15e, 2.4, false);
        break;
      case 'greymatter':
        this.vfx.spawnRing(this.px, this.py + 0.3, this.pz, 0.6, 16.0, 0.75, 0xd4ff33);
        this.vfx.burst(this.px, this.py + 0.6, this.pz, 28, 0xb4ff47, 10, 0.6, 0.9, 2);
        this.dealRadialDamage(this.px, this.pz, 15.0, def.specialDamage, 5, 0xd4ff33, 3.0, false);
        this.showToast('Overclock Hack — Drones jammed & Omnitrix charged!');
        break;
      case 'upgrade': {
        const fx = Math.sin(this.playerYaw);
        const fz = Math.cos(this.playerYaw);
        this.vx = fx * 22;
        this.vz = fz * 22;
        this.invulnTimer = 0.45;
        this.vfx.spawnRing(this.px, this.py + 0.5, this.pz, 0.6, 9.8, 0.58, 0x39ff14);
        this.vfx.burst(this.px, this.py + 1.2, this.pz, 32, 0x8aff66, 12, 0.6, 1.2, -2);
        const hits = this.dealRadialDamage(this.px, this.pz, 9.6, def.specialDamage, 12, 0x39ff14, 1.0, true);
        if (hits > 0) this.hp = Math.min(this.maxHp, this.hp + hits * 14);
        break;
      }
      case 'stinkfly':
        for (let i = -2; i <= 2; i++) {
          const ang = this.playerYaw + i * 0.24;
          this.vfx.spawnProjectile({
            fromPlayer: true,
            kind: 'slime',
            x: this.px + Math.sin(ang) * 1.1,
            y: this.py + 1.7,
            z: this.pz + Math.cos(ang) * 1.1,
            vx: Math.sin(ang) * 21,
            vy: 6.2,
            vz: Math.cos(ang) * 21,
            gravity: -15,
            damage: def.specialDamage,
            splashRadius: 3.6,
            life: 2.0,
            color: 0xc6ff4d,
            scale: [1.45, 1.45, 1.45],
            slowDuration: 3.5,
          });
        }
        break;
      case 'ripjaws': {
        for (let i = -1; i <= 1; i++) {
          const ang = this.playerYaw + i * 0.22;
          this.vfx.spawnProjectile({
            fromPlayer: true,
            kind: 'water',
            x: this.px + Math.sin(ang) * 1.2,
            y: this.py + 1.1,
            z: this.pz + Math.cos(ang) * 1.2,
            vx: Math.sin(ang) * 26,
            vy: 0.5,
            vz: Math.cos(ang) * 26,
            damage: Math.round(def.specialDamage * 0.65),
            splashRadius: 4.0,
            life: 1.2,
            color: 0x38d6ff,
            scale: [2.1, 1.5, 2.1],
            slowDuration: 2.0,
          });
        }
        this.vfx.spawnRing(this.px, this.py, this.pz, 0.8, 8.2, 0.55, 0x38d6ff);
        break;
      }
      case 'ghostfreak':
        this.phaseTimer = 3.2;
        this.invulnTimer = 3.2;
        this.vfx.spawnRing(this.px, this.py + 0.5, this.pz, 0.8, 9.5, 0.6, 0xd580ff);
        this.vfx.burst(this.px, this.py + 1.2, this.pz, 28, 0xe0aaff, 9, 0.7, 1.25, 3);
        this.dealRadialDamage(this.px, this.pz, 9.0, def.specialDamage, 10, 0xd580ff, 1.5, false);
        this.showToast('Intangible Phase — Invulnerable!');
        break;
    }

    if (this.omni.activeForm === 'ben' && def.id !== 'ben') {
      this.revertToBen(true);
    }
    this.emitHud();
  }

  // ---- Story & World Flow ----

  private resetRunState(masterControl: boolean): void {
    this.clearDynamicEntities();
    this.vfx.clearProjectiles();
    this.vfx.meteorGroup.visible = false;
    this.vfx.transformHelix.visible = false;
    this.tokenPool.clear();
    this.activeCutscene = null;
    this.dialogueQueue = [];
    this.dialOpen = false;
    this.codexOpen = false;
    this.hasOmnitrix = false;
    this.isFreeRoam = false;
    this.omni = { charge: 100, recharging: false, activeForm: 'ben', masterControl };
    this.setActiveFormImmediate('ben');
    if (this.playerRigs.ben.wristWatch) this.playerRigs.ben.wristWatch.visible = false;
    this.maxHp = FORMS.ben.maxHp;
    this.hp = this.maxHp;
    this.invulnTimer = 0;
    this.shieldTimer = 0;
    this.phaseTimer = 0;
    this.primaryCd = 0;
    this.specialCd = 0;
    this.dashCd = 0;
    this.score = 0;
    this.combo = 0;
    this.dronesDefeated = 0;
    this.elapsedSec = 0;
    this.aliensUsed.clear();
    this.endStats = null;
    for (const dc of this.world.dataCores) {
      dc.collected = false;
      dc.mesh.visible = true;
    }
    this.hideBeacons();
  }

  private setActiveFormImmediate(id: FormId): void {
    (Object.keys(this.playerRigs) as FormId[]).forEach((k) => {
      this.playerRigs[k].root.visible = k === id;
    });
    const s = FORMS[id].scale;
    this.playerShadow.scale.setScalar(id === 'greymatter' ? 0.55 : s);
  }

  private placePlayer(x: number, z: number, yaw: number): void {
    this.px = x;
    this.pz = z;
    this.py = Math.max(WATER_LEVEL - 0.1, groundHeightAt(x, z));
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.playerYaw = yaw;
    this.grounded = true;
    this.syncPlayerTransform();
  }

  private syncPlayerTransform(): void {
    this.playerGroup.position.set(this.px, this.py, this.pz);
    this.playerGroup.rotation.y = this.playerYaw;
    const gy = groundHeightAt(this.px, this.pz);
    this.playerShadow.position.set(this.px, Math.max(gy, WATER_LEVEL) + 0.03, this.pz);
  }

  private collectOmnitrix(): void {
    this.chapter = 'omnitrix_cutscene';
    this.placePlayer(LANDMARKS.crater.x - 2.3, LANDMARKS.crater.z + 0.5, Math.atan2(2.3, -0.5));
    this.playCutscene(CUTSCENES.omnitrix, () => {
      this.hasOmnitrix = true;
      if (this.playerRigs.ben.wristWatch) this.playerRigs.ben.wristWatch.visible = true;
      this.score += 300;
      this.enterFirstBattle();
      this.startDialogue(DIALOGUES.after_omnitrix, () => {
        // Transform dramatically into Heatblast for the iconic first test (and let player swap to any of the 10 anytime!)
        this.transformTo('heatblast');
      });
    });
  }

  private enterFirstBattle(): void {
    this.chapter = 'first_battle';
    this.spawnEnemy('scout', LANDMARKS.crater.x - 10, LANDMARKS.crater.z - 5);
    this.spawnEnemy('scout', LANDMARKS.crater.x - 8, LANDMARKS.crater.z + 9);
    this.saveProgress();
  }

  private enterClearBeacons(): void {
    this.chapter = 'clear_beacons';
    this.activateBeaconsAndSquads();
    this.saveProgress();
  }

  private enterBossBattle(): void {
    this.chapter = 'boss_battle';
    this.spawnEnemy('boss', LANDMARKS.bossArena.x, LANDMARKS.bossArena.z);
    this.saveProgress();
  }

  private initBeacons(): void {
    for (const bp of BEACON_POSITIONS) {
      const visual = buildDropBeacon();
      const y = groundHeightAt(bp.x, bp.z);
      visual.group.position.set(bp.x, y, bp.z);
      visual.group.visible = false;
      this.scene.add(visual.group);
      this.beacons.push({
        id: bp.id,
        label: bp.label,
        x: bp.x,
        y,
        z: bp.z,
        hp: 150,
        maxHp: 150,
        destroyed: true,
        hitFlash: 0,
        visual,
      });
    }
  }

  private hideBeacons(): void {
    for (const b of this.beacons) {
      b.destroyed = true;
      b.visual.group.visible = false;
    }
  }

  private activateBeaconsAndSquads(): void {
    for (let i = 0; i < this.beacons.length; i++) {
      const b = this.beacons[i];
      b.hp = b.maxHp;
      b.destroyed = false;
      b.visual.group.visible = true;
      // Guard squad per beacon (diverse archetypes!)
      if (i === 0) {
        this.spawnEnemy('scout', b.x + 5, b.z - 3);
        this.spawnEnemy('crawler', b.x - 4, b.z - 5);
      } else if (i === 1) {
        this.spawnEnemy('mortar', b.x + 4, b.z + 4);
        this.spawnEnemy('crawler', b.x - 5, b.z + 2);
      } else {
        this.spawnEnemy('scout', b.x - 5, b.z + 4);
        this.spawnEnemy('mortar', b.x + 5, b.z - 3);
      }
    }
  }

  private spawnEnemy(kind: EnemyKind, x: number, z: number): void {
    let rig: EnemyRig;
    let hp: number;
    let radius: number;
    if (kind === 'scout') {
      rig = buildScoutProbe();
      hp = 68;
      radius = 0.95;
    } else if (kind === 'crawler') {
      rig = buildCrabCrawler();
      hp = 96;
      radius = 1.25;
    } else if (kind === 'mortar') {
      rig = buildMortarTurret();
      hp = 110;
      radius = 1.3;
    } else {
      rig = buildGiantMechBoss();
      hp = 680;
      radius = 2.6;
    }
    const y = groundHeightAt(x, z);
    rig.root.position.set(x, y, z);
    rig.root.add(createContactShadow(this.textures, radius * 1.15));
    this.scene.add(rig.root);
    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      rig,
      hp,
      maxHp: hp,
      x,
      y,
      z,
      vx: 0,
      vz: 0,
      yaw: 0,
      radius,
      state: 'approach',
      stateTimer: 0,
      attackCd: 1.0 + Math.random() * 1.0,
      hitFlash: 0,
      slowTimer: 0,
      stunTimer: 0,
      orbitDir: Math.random() < 0.5 ? -1 : 1,
      targetX: x,
      targetZ: z,
      bossAttackKind: 'slam',
      homeX: x,
      homeZ: z,
    });
  }

  private spawnPickup(kind: 'heal' | 'energy', x: number, z: number): void {
    const col = kind === 'energy' ? 0x7cff1a : 0x38bdf8;
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    const by = groundHeightAt(x, z) + 0.85;
    mesh.position.set(x, by, z);
    this.scene.add(mesh);
    this.pickups.push({ kind, mesh, x, z, baseY: by, life: 22 });
  }

  private clearDynamicEntities(): void {
    for (const e of this.enemies) this.scene.remove(e.rig.root);
    this.enemies = [];
    for (const p of this.pickups) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    }
    this.pickups = [];
    this.hideBeacons();
  }

  private playCutscene(spec: CutsceneSpec, onDone?: () => void): void {
    this.activeCutscene = spec;
    this.cutsceneElapsed = 0;
    this.cutsceneOnDone = onDone ?? null;
    this.cutsceneMeteorDone = false;
    this.cutsceneWatchDone = false;
    this.keys.clear();
    this.dialOpen = false;
  }

  private startDialogue(lines: DialogueLine[], onDone?: () => void): void {
    this.dialogueQueue = lines;
    this.dialogueIdx = 0;
    this.dialogueOnDone = onDone ?? null;
    this.keys.clear();
    if (lines.length > 0) gameAudio.voiceBlip(lines[0].speaker);
    this.emitHud();
  }

  private showToast(text: string): void {
    this.toastText = text;
    this.toastTimer = 2.3;
  }

  private computeInteractPrompt(): InteractPrompt | null {
    if (!this.hasOmnitrix) {
      const dPod = Math.hypot(this.px - LANDMARKS.crater.x, this.pz - LANDMARKS.crater.z);
      if (dPod < 4.5) return { id: 'pod', label: 'Inspect Omnitrix Pod', keyHint: 'E' };
    }
    if (Math.hypot(this.px - LANDMARKS.max.x, this.pz - LANDMARKS.max.z) < 3.4) {
      return { id: 'max', label: 'Talk to Grandpa Max', keyHint: 'E' };
    }
    if (Math.hypot(this.px - LANDMARKS.gwen.x, this.pz - LANDMARKS.gwen.z) < 3.4) {
      return { id: 'gwen', label: 'Talk to Gwen', keyHint: 'E' };
    }
    return null;
  }

  // ---- Combat Helpers ----

  private findNearestTarget(maxRange: number): { x: number; y: number; z: number; dist: number } | null {
    let best: { x: number; y: number; z: number; dist: number } | null = null;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = { x: e.x, y: e.y + (e.kind === 'boss' ? 3.5 : 1.0), z: e.z, dist: d };
      }
    }
    for (const b of this.beacons) {
      if (b.destroyed) continue;
      const d = Math.hypot(b.x - this.px, b.z - this.pz);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = { x: b.x, y: b.y + 2.0, z: b.z, dist: d };
      }
    }
    return best;
  }

  private dealArcDamage(range: number, dmg: number, knock: number, colorHex: number, heavy: boolean): void {
    const fx = Math.sin(this.playerYaw);
    const fz = Math.cos(this.playerYaw);
    let hitAny = false;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist > range + e.radius) continue;
      const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
      if (dot < -0.15) continue;
      this.damageEnemy(e, dmg, (dx / Math.max(0.1, dist)) * knock, (dz / Math.max(0.1, dist)) * knock, colorHex, 0, 0, heavy);
      hitAny = true;
    }
    for (const b of this.beacons) {
      if (b.destroyed) continue;
      const dist = Math.hypot(b.x - this.px, b.z - this.pz);
      if (dist <= range + 1.8) {
        this.damageBeacon(b, dmg, colorHex);
        hitAny = true;
      }
    }
    if (hitAny && heavy) {
      this.hitstop = 0.045;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.28);
    }
  }

  private dealRadialDamage(
    cx: number,
    cz: number,
    radius: number,
    dmg: number,
    knock: number,
    colorHex: number,
    stun: number,
    heavy: boolean,
  ): number {
    let count = 0;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const dx = e.x - cx;
      const dz = e.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist > radius + e.radius) continue;
      const nx = dx / Math.max(0.1, dist);
      const nz = dz / Math.max(0.1, dist);
      this.damageEnemy(e, dmg, nx * knock, nz * knock, colorHex, 0, stun, heavy);
      count++;
    }
    for (const b of this.beacons) {
      if (b.destroyed) continue;
      if (Math.hypot(b.x - cx, b.z - cz) <= radius + 1.8) {
        this.damageBeacon(b, dmg, colorHex);
        count++;
      }
    }
    if (count > 0 && heavy) {
      this.hitstop = 0.055;
    }
    return count;
  }

  private damageEnemy(
    e: EnemyEntity,
    dmg: number,
    kx: number,
    kz: number,
    colorHex: number,
    slow: number,
    stun: number,
    heavy: boolean,
  ): void {
    e.hp -= dmg;
    e.hitFlash = 0.09;
    const kbScale = e.kind === 'boss' ? 0.14 : e.kind === 'mortar' ? 0.2 : 1.0;
    e.vx += kx * kbScale;
    e.vz += kz * kbScale;
    if (slow > 0) e.slowTimer = Math.max(e.slowTimer, slow);
    if (stun > 0 && e.kind !== 'boss') e.stunTimer = Math.max(e.stunTimer, stun);
    this.combo++;
    this.comboTimer = 4.0;
    this.vfx.burst(e.x, e.y + (e.kind === 'boss' ? 3.2 : 1.4), e.z, heavy ? 14 : 7, colorHex, 7, 0.36, 0.9, -9);
    gameAudio.hit(heavy);

    if (e.hp <= 0) {
      e.hp = 0;
      e.state = 'ko';
      e.stateTimer = e.kind === 'boss' ? 1.1 : 0.42;
      this.tokenPool.release(e.id);
      this.dronesDefeated++;
      this.score += e.kind === 'boss' ? 1200 : e.kind === 'mortar' ? 200 : 140;
      this.vfx.burst(e.x, e.y + 1.6, e.z, e.kind === 'boss' ? 48 : 22, 0xff7a1a, 11, 0.7, 1.45, -8);
      this.vfx.spawnRing(e.x, e.y, e.z, 0.6, e.kind === 'boss' ? 10 : 4.2, 0.48, 0xffae19);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + (e.kind === 'boss' ? 0.85 : 0.3));
      gameAudio.explosion(e.kind === 'boss');
      this.spawnPickup(Math.random() < 0.65 ? 'energy' : 'heal', e.x, e.z);
    }
  }

  private damageBeacon(b: BeaconEntity, dmg: number, colorHex: number): void {
    b.hp -= dmg;
    b.hitFlash = 0.09;
    this.vfx.burst(b.x, b.y + 2.4, b.z, 10, colorHex, 7, 0.35, 1.0, -7);
    gameAudio.hit(false);
    if (b.hp <= 0) {
      b.destroyed = true;
      b.visual.group.visible = false;
      this.score += 350;
      this.vfx.burst(b.x, b.y + 2.5, b.z, 36, 0xff3344, 12, 0.75, 1.5, -8);
      this.vfx.spawnRing(b.x, b.y, b.z, 0.8, 8.5, 0.55, 0xff3344);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.5);
      gameAudio.explosion(true);
      this.spawnPickup('energy', b.x + 1.2, b.z);
      this.spawnPickup('heal', b.x - 1.2, b.z);
      this.showToast(`Drop-Beacon destroyed at ${b.label}!`);
      this.checkStoryProgress();
    }
  }

  private hurtPlayer(rawDmg: number, knockX = 0, knockZ = 0): void {
    const def = FORMS[this.omni.activeForm];
    const dmg = computeDamageTaken(rawDmg, def.armor, this.invulnTimer > 0 || this.phaseTimer > 0, this.shieldTimer > 0);
    if (dmg <= 0) return;
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.58;
    this.vx += knockX;
    this.vz += knockZ;
    this.combo = 0;
    this.damageFlashSeq++;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.42);
    this.hitstop = 0.035;
    gameAudio.playerHurt();

    if (this.hp <= 0) {
      this.finishRun('defeat');
    } else {
      this.emitHud();
    }
  }

  private finishRun(outcome: 'victory' | 'defeat'): void {
    const boss = this.enemies.find((e) => e.kind === 'boss');
    const coresCollected = this.world.dataCores.filter((c) => c.collected).length;
    const beaconsDestroyed = this.beacons.filter((b) => b.destroyed).length;
    const finalScore = computeFinalScore(this.score, coresCollected, this.aliensUsed.size, this.elapsedSec, outcome === 'victory');
    this.score = finalScore;
    if (finalScore > this.bestScore) this.bestScore = finalScore;
    this.endStats = {
      outcome,
      elapsedSec: this.elapsedSec,
      dronesDefeated: this.dronesDefeated,
      beaconsDestroyed,
      coresCollected,
      totalCores: this.world.dataCores.length,
      aliensUsedCount: this.aliensUsed.size,
      bossHpPercent: boss && boss.maxHp > 0 ? Math.round((boss.hp / boss.maxHp) * 100) : 0,
      score: finalScore,
      bestScore: this.bestScore,
    };
    this.dialOpen = false;
    this.keys.clear();
    if (outcome === 'victory') {
      this.omni.masterControl = true;
      this.chapter = 'free_roam';
      this.saveProgress();
      gameAudio.victory();
      this.setBodyState('victory');
    } else {
      this.setBodyState('defeat');
    }
    this.emitHud();
  }

  private checkStoryProgress(): void {
    const alive = this.enemies.filter((e) => e.state !== 'ko').length;
    if (this.chapter === 'first_battle' && alive === 0) {
      this.enterClearBeacons();
      this.startDialogue(DIALOGUES.after_first_battle, () => {
        this.showToast('Destroy the 3 glowing red Drop-Beacons on your radar!');
      });
    } else if (this.chapter === 'clear_beacons') {
      const beaconsLeft = this.beacons.filter((b) => !b.destroyed).length;
      if (beaconsLeft === 0) {
        this.chapter = 'boss_cutscene';
        this.placePlayer(2.0, 4.5, Math.atan2(LANDMARKS.bossArena.x - 2, LANDMARKS.bossArena.z - 4.5));
        this.enterBossBattle();
        this.chapter = 'boss_cutscene';
        this.playCutscene(CUTSCENES.boss, () => {
          this.chapter = 'boss_battle';
          this.startDialogue(DIALOGUES.before_boss);
        });
      }
    } else if (this.chapter === 'boss_battle') {
      const bossAlive = this.enemies.some((e) => e.kind === 'boss' && e.state !== 'ko');
      if (!bossAlive) {
        this.chapter = 'victory_cutscene';
        this.placePlayer(2.6, 2.2, Math.atan2(LANDMARKS.campfire.x - 2.6, LANDMARKS.campfire.z - 2.2));
        this.playCutscene(CUTSCENES.victory, () => {
          this.finishRun('victory');
        });
      }
    }
  }

  // ---- Main Simulation Tick ----

  private scheduleNextFrame(initial = false): void {
    if (this.disposed) return;
    if (initial || !this.isSoftwareGl) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }
    // Software WebGL fence-sync pacing so Chromium never starves!
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(this.tick, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private readonly tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastPerfMs) / 1000;
    this.lastPerfMs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.step(dt);
    this.renderer.render(this.scene, this.camera);
    this.justPressed.clear();
    this.scheduleNextFrame(false);
  };

  private step(dt: number): void {
    this.worldTime += dt;
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    if (this.playerLight.intensity > 0.1) {
      this.playerLight.intensity = THREE.MathUtils.damp(this.playerLight.intensity, 0, 5.5, dt);
      this.playerLight.position.set(this.px, this.py + 1.8, this.pz);
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }

    // Always animate ambient world & NPCs
    this.world.update(this.worldTime, dt, this.hasOmnitrix, this.px, this.pz);
    animateNpcIdle(this.world.gwen, this.worldTime, 0.2);
    animateNpcIdle(this.world.max, this.worldTime, 2.1);

    if (this.mode === 'title') {
      this.updateTitleCamera();
      animateCharacterRig(this.playerRigs.ben, 'ben', 'biped', {
        time: this.worldTime,
        gaitPhase: 0,
        speedRatio: 0,
        grounded: true,
        sprinting: false,
        attackTimer: 0,
        attackDuration: 0.3,
        attackCombo: 0,
        specialTimer: 0,
        specialDuration: 0.5,
        transformTimer: 0,
        squashX: 1,
        squashY: 1,
        phasing: false,
      });
      this.vfx.update(dt);
      return;
    }

    if (this.mode === 'paused' || this.codexOpen) {
      return;
    }

    if (this.activeCutscene) {
      this.updateCutscene(dt);
      this.vfx.update(dt);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.12) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
      return;
    }

    // Hitstop pauses gameplay physics briefly while VFX & shake keep ticking
    const timeScale = this.dialOpen ? 0.12 : this.dialogueQueue.length > 0 || this.mode !== 'playing' ? 0.0 : 1.0;
    let simDt = dt * timeScale;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      simDt = 0;
    }

    if (simDt > 0) {
      this.elapsedSec += simDt;
      this.stepOmnitrixTimer(simDt);
      this.stepPlayer(simDt);
      this.stepEnemies(simDt);
      this.stepBeacons(simDt);
      this.stepProjectiles(simDt);
      this.stepPickups(simDt);
      if (this.comboTimer > 0) {
        this.comboTimer -= simDt;
        if (this.comboTimer <= 0) this.combo = 0;
      }
    }

    // Always animate player rig (even slightly slowed when dial open)
    const def = FORMS[this.omni.activeForm];
    const hSpeed = Math.hypot(this.vx, this.vz);
    animateCharacterRig(this.playerRigs[def.id], def.id, def.bodyStyle, {
      time: this.worldTime,
      gaitPhase: this.gaitPhase,
      speedRatio: hSpeed / Math.max(1, def.speed),
      grounded: this.grounded,
      sprinting: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      attackTimer: this.attackAnimTimer,
      attackDuration: this.attackAnimDur,
      attackCombo: this.attackCombo,
      specialTimer: this.specialAnimTimer,
      specialDuration: this.specialAnimDur,
      transformTimer: this.transformAnimTimer,
      squashX: this.squashX,
      squashY: this.squashY,
      phasing: this.phaseTimer > 0,
    });

    // Transformation helix & warning badge tint
    if (this.transformAnimTimer > 0) {
      this.transformAnimTimer = Math.max(0, this.transformAnimTimer - dt);
      this.vfx.transformHelix.visible = true;
      this.vfx.transformHelix.position.set(this.px, this.py, this.pz);
      this.vfx.transformHelix.rotation.y += dt * 11;
      const p = this.transformAnimTimer / 0.65;
      this.vfx.transformHelix.scale.setScalar(0.85 + (1 - p) * 0.9);
      if (this.transformAnimTimer <= 0) this.vfx.transformHelix.visible = false;
    }

    const activeBadge = this.playerRigs[def.id].badgeMat;
    if (activeBadge) {
      if (this.omni.recharging) {
        activeBadge.emissive.setHex(0xff2a3b);
        activeBadge.emissiveIntensity = 0.7;
      } else if (this.warningState) {
        activeBadge.emissive.setHex(Math.sin(this.worldTime * 18) > 0 ? 0xff2a3b : 0x7cff1a);
        activeBadge.emissiveIntensity = 1.6;
      } else {
        activeBadge.emissive.setHex(0x6dff14);
        activeBadge.emissiveIntensity = 1.0;
      }
    }

    this.vfx.update(dt);
    this.updateGameplayCamera(dt);

    // Move tight directional shadow frustum with player
    this.keyLight.position.set(this.px + 34, this.py + 30, this.pz + 20);
    this.keyLight.target.position.set(this.px, this.py, this.pz);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private stepOmnitrixTimer(dt: number): void {
    const res = stepOmnitrix(this.omni, dt);
    this.omni = res.state;
    this.warningState = res.warning;
    if (res.warning) {
      this.warningBeepAccum += dt;
      if (this.warningBeepAccum >= 1.1) {
        this.warningBeepAccum = 0;
        gameAudio.warningBeep();
      }
    } else {
      this.warningBeepAccum = 0;
    }
    if (res.timedOut) {
      this.revertToBen(true);
    }
    if (res.recharged) {
      gameAudio.recharged();
      this.showToast('Omnitrix recharged — ready for hero time!');
    }
  }

  private stepPlayer(dt: number): void {
    const def = FORMS[this.omni.activeForm];
    this.primaryCd = Math.max(0, this.primaryCd - dt);
    this.specialCd = Math.max(0, this.specialCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.phaseTimer = Math.max(0, this.phaseTimer - dt);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.specialAnimTimer = Math.max(0, this.specialAnimTimer - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    // Keyboard camera yaw rotate helpers (optional J/L)
    if (this.keys.has('KeyJ')) this.camYaw += dt * 2.1;
    if (this.keys.has('KeyL')) this.camYaw -= dt * 2.1;

    // Combined keyboard + virtual joystick movement input
    let inX = this.joyX;
    let inY = this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inY += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    const mag = Math.hypot(inX, inY);
    if (mag > 1) {
      inX /= mag;
      inY /= mag;
    }

    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const inWaterNow = isInWater(this.px, this.pz);
    const waterMult = inWaterNow ? (def.waterBonus ? 1.48 : def.canHover ? 1.0 : 0.72) : 1.0;
    const phaseMult = this.phaseTimer > 0 ? 1.38 : 1.0;
    const moveSpeed = def.speed * (sprinting ? def.sprintMultiplier : 1.0) * waterMult * phaseMult;

    // Ripjaws heals gently in Mirror Lake!
    if (inWaterNow && def.waterBonus && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + dt * 10);
    }

    // Camera-relative planar basis
    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);
    const wishX = fwdX * -inY + rightX * inX;
    const wishZ = fwdZ * -inY + rightZ * inX;

    const accel = this.grounded ? 14.5 : 7.5;
    if (mag > 0.08) {
      this.vx = THREE.MathUtils.damp(this.vx, wishX * moveSpeed, accel, dt);
      this.vz = THREE.MathUtils.damp(this.vz, wishZ * moveSpeed, accel, dt);
      const targetYaw = Math.atan2(wishX, wishZ);
      const diff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
      this.playerYaw += diff * Math.min(1, dt * 13);
      // Gentle smart camera alignment when strafing (only when not manually dragging)
      if (!this.draggingLook && Math.abs(inX) > 0.25 && inY <= 0.2) {
        this.camYaw -= inX * dt * 0.85;
      }
    } else {
      this.vx = THREE.MathUtils.damp(this.vx, 0, this.grounded ? 12.5 : 3.5, dt);
      this.vz = THREE.MathUtils.damp(this.vz, 0, this.grounded ? 12.5 : 3.5, dt);
    }

    // Jump / Coyote time / Stinkfly flight
    if (this.grounded) this.coyoteTimer = 0.1;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (def.canFly && (this.keys.has('Space') || this.holdJumpBtn)) {
      const groundY = groundHeightAt(this.px, this.pz);
      if (this.py - groundY < 10.5) {
        this.vy = THREE.MathUtils.damp(this.vy, 7.2, 8, dt);
      } else {
        this.vy = THREE.MathUtils.damp(this.vy, 0, 10, dt);
      }
      this.grounded = false;
    } else if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      this.vy = def.jumpForce;
      this.grounded = false;
      this.jumpBuffer = 0;
      this.coyoteTimer = 0;
      this.squashX = 0.84;
      this.squashY = 1.2;
      gameAudio.jump(def.id === 'greymatter');
      this.vfx.burst(this.px, this.py + 0.15, this.pz, 6, 0xc8c0a8, 3.2, 0.3, 0.65, -4);
    }

    const gravity = def.canFly ? -10.5 : def.canHover ? -16 : -26;
    this.vy += gravity * dt;

    // Integrate & resolve world collisions
    let nx = this.px + this.vx * dt;
    let nz = this.pz + this.vz * dt;
    const clamped = clampToPlayableWorld(nx, nz, 3.5);
    nx = clamped.x;
    nz = clamped.z;

    if (this.phaseTimer <= 0) {
      const pr = 0.62 * Math.max(0.75, def.scale * 0.85);
      for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
        const c = STATIC_COLLIDERS[i];
        const dx = nx - c.x;
        const dz = nz - c.z;
        const d = Math.hypot(dx, dz);
        const minD = pr + c.r;
        if (d < minD && d > 0.001) {
          nx = c.x + (dx / d) * minD;
          nz = c.z + (dz / d) * minD;
        }
      }
      for (let i = 0; i < this.world.treeColliders.length; i++) {
        const c = this.world.treeColliders[i];
        const dx = nx - c.x;
        const dz = nz - c.z;
        const dSq = dx * dx + dz * dz;
        const minD = pr + c.r;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          nx = c.x + (dx / d) * minD;
          nz = c.z + (dz / d) * minD;
        }
      }
    }

    this.px = nx;
    this.pz = nz;
    this.py += this.vy * dt;

    const floorY = Math.max(WATER_LEVEL - 0.12, groundHeightAt(this.px, this.pz));
    if (this.py <= floorY) {
      if (!this.grounded && this.vy < -6) {
        this.squashX = 1.2;
        this.squashY = 0.8;
        this.vfx.burst(this.px, floorY + 0.1, this.pz, 6, 0xb8a990, 3.5, 0.28, 0.6, -6);
      }
      this.py = floorY;
      this.vy = 0;
      this.grounded = true;
    }

    // Distance-synced walk cycle (no foot sliding!)
    const horizDist = Math.hypot(this.vx, this.vz) * dt;
    this.gaitPhase += horizDist * (def.id === 'greymatter' ? 3.8 : 1.75);

    // Signature movement trails (XLR8 speed cyan, Heatblast embers, Ghostfreak mist)
    if (horizDist > 0.05) {
      this.trailSpawnAccum += dt;
      if (this.trailSpawnAccum >= (def.id === 'xlr8' ? 0.045 : 0.14)) {
        this.trailSpawnAccum = 0;
        if (def.id === 'xlr8' && Math.hypot(this.vx, this.vz) > 10) {
          this.vfx.burst(this.px, this.py + 0.85, this.pz, 2, 0x38b6ff, 1.5, 0.28, 0.95, 0);
        } else if (def.id === 'heatblast') {
          this.vfx.burst(this.px, this.py + 1.2, this.pz, 1, 0xff941a, 1.4, 0.35, 0.55, 2.5);
        } else if (def.id === 'ghostfreak') {
          this.vfx.burst(this.px, this.py + 0.9, this.pz, 1, 0xd8a6ff, 0.8, 0.4, 0.65, 1.2);
        }
      }
    }

    // Auto-trigger Omnitrix discovery if Ben walks right up to the glowing pod in Chapter 1
    if (this.chapter === 'find_crater' && !this.hasOmnitrix) {
      const dPod = Math.hypot(this.px - LANDMARKS.crater.x, this.pz - LANDMARKS.crater.z);
      if (dPod < 3.4) {
        this.collectOmnitrix();
      }
    }

    this.syncPlayerTransform();
  }

  private stepEnemies(dt: number): void {
    let anyRemoved = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.state === 'ko') {
        e.stateTimer -= dt;
        e.rig.root.scale.setScalar(Math.max(0.01, e.stateTimer / (e.kind === 'boss' ? 1.1 : 0.42)));
        e.rig.root.rotation.x += dt * 4;
        if (e.stateTimer <= 0) {
          this.scene.remove(e.rig.root);
          this.enemies.splice(i, 1);
          anyRemoved = true;
        }
        continue;
      }

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.rig.eyeMat.emissive.setHex(e.hitFlash > 0 ? 0xffffff : e.kind === 'crawler' ? 0xff2200 : 0xff1122);
      }
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      e.attackCd = Math.max(0, e.attackCd - dt);

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.rig.body.rotation.z = Math.sin(this.worldTime * 32) * 0.16;
        continue;
      }
      e.rig.body.rotation.z = 0;

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz);
      const speedMult = e.slowTimer > 0 ? 0.42 : 1.0;
      const desiredYaw = Math.atan2(dx, dz);
      e.yaw += Math.atan2(Math.sin(desiredYaw - e.yaw), Math.cos(desiredYaw - e.yaw)) * Math.min(1, dt * 6);

      // Only aggro within 38m (boss always aggros)
      const aggroRange = e.kind === 'boss' ? 120 : 38;
      if (dist <= aggroRange) {
        if (e.kind === 'scout') {
          // Policy 1: Kiter / Orbiter (circles at ~12m and fires red plasma bolts)
          const ideal = 12.0;
          const radSpeed = (dist - ideal) * 0.9;
          const nx = dx / Math.max(0.1, dist);
          const nz = dz / Math.max(0.1, dist);
          e.vx = THREE.MathUtils.damp(e.vx, (nx * radSpeed - nz * e.orbitDir * 5.2) * speedMult, 5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (nz * radSpeed + nx * e.orbitDir * 5.2) * speedMult, 5, dt);
          if (e.state === 'windup') {
            e.stateTimer -= dt;
            e.rig.eyeMat.emissiveIntensity = 3.5 + Math.sin(this.worldTime * 30) * 1.5;
            if (e.stateTimer <= 0) {
              this.vfx.spawnProjectile({
                fromPlayer: false,
                kind: 'drone_bolt',
                x: e.x + nx * 0.9,
                y: e.y + 1.85,
                z: e.z + nz * 0.9,
                vx: nx * 16.5,
                vy: ((this.py + 1.0 - (e.y + 1.85)) / Math.max(4, dist)) * 16.5,
                vz: nz * 16.5,
                damage: 11,
                life: 2.2,
                color: 0xff2e3b,
                scale: [0.85, 0.85, 0.85],
              });
              gameAudio.droneShot();
              e.rig.eyeMat.emissiveIntensity = 2.2;
              e.state = 'approach';
              e.attackCd = 2.2 + Math.random() * 0.8;
              this.tokenPool.release(e.id);
            }
          } else if (e.attackCd <= 0 && dist < 24 && this.tokenPool.tryAcquire(e.id, this.worldTime, 1.0)) {
            e.state = 'windup';
            e.stateTimer = 0.55;
          }
        } else if (e.kind === 'crawler') {
          // Policy 2: Line-of-Sight Charger (pauses with telegraph ring, then lunges straight!)
          const nx = dx / Math.max(0.1, dist);
          const nz = dz / Math.max(0.1, dist);
          if (e.state === 'windup') {
            e.vx *= 0.85;
            e.vz *= 0.85;
            e.stateTimer -= dt;
            if (e.stateTimer <= 0) {
              e.state = 'attack';
              e.stateTimer = 0.48;
              e.vx = nx * 21 * speedMult;
              e.vz = nz * 21 * speedMult;
            }
          } else if (e.state === 'attack') {
            e.stateTimer -= dt;
            if (dist < e.radius + 1.0) {
              this.hurtPlayer(16, nx * 10, nz * 10);
              e.state = 'recover';
              e.stateTimer = 0.7;
            } else if (e.stateTimer <= 0) {
              e.state = 'recover';
              e.stateTimer = 0.65;
            }
          } else if (e.state === 'recover') {
            e.vx *= 0.82;
            e.vz *= 0.82;
            e.stateTimer -= dt;
            if (e.stateTimer <= 0) {
              e.state = 'approach';
              e.attackCd = 2.0;
              this.tokenPool.release(e.id);
            }
          } else {
            e.vx = THREE.MathUtils.damp(e.vx, nx * 5.8 * speedMult, 5, dt);
            e.vz = THREE.MathUtils.damp(e.vz, nz * 5.8 * speedMult, 5, dt);
            if (e.attackCd <= 0 && dist < 11.5 && this.tokenPool.tryAcquire(e.id, this.worldTime, 1.4)) {
              e.state = 'windup';
              e.stateTimer = 0.6;
              this.vfx.spawnRing(e.x, e.y, e.z, 2.2, 0.4, 0.6, 0xff4d1a, true);
            }
          }
        } else if (e.kind === 'mortar') {
          // Policy 3: Area-Denial Turret (stationary, telegraphs glowing target ring on ground!)
          e.vx *= 0.7;
          e.vz *= 0.7;
          if (e.state === 'windup') {
            e.stateTimer -= dt;
            if (e.stateTimer <= 0) {
              const flight = 1.05;
              const ty = groundHeightAt(e.targetX, e.targetZ);
              this.vfx.spawnProjectile({
                fromPlayer: false,
                kind: 'mortar',
                x: e.x,
                y: e.y + 2.2,
                z: e.z,
                vx: (e.targetX - e.x) / flight,
                vy: (ty - (e.y + 2.2) + 0.5 * 18 * flight * flight) / flight,
                vz: (e.targetZ - e.z) / flight,
                gravity: -18,
                damage: 18,
                splashRadius: 3.8,
                life: flight + 0.15,
                color: 0xff2a6d,
                scale: [1.3, 1.3, 1.3],
              });
              e.state = 'approach';
              e.attackCd = 3.2;
              this.tokenPool.release(e.id);
            }
          } else if (e.attackCd <= 0 && dist < 30 && this.tokenPool.tryAcquire(e.id, this.worldTime, 1.2)) {
            e.state = 'windup';
            e.stateTimer = 0.65;
            e.targetX = this.px;
            e.targetZ = this.pz;
            this.vfx.spawnRing(e.targetX, groundHeightAt(e.targetX, e.targetZ), e.targetZ, 3.8, 3.8, 1.65, 0xff2a6d, true);
          }
        } else {
          // Policy 4: Giant Mech Droid Boss (multi-phase: Seismic Slam, Twin Laser Fan, Drone Summon)
          const phase = getBossPhase(e.hp, e.maxHp);
          const nx = dx / Math.max(0.1, dist);
          const nz = dz / Math.max(0.1, dist);
          if (e.state === 'windup') {
            e.vx *= 0.8;
            e.vz *= 0.8;
            e.stateTimer -= dt;
            e.rig.eyeMat.emissiveIntensity = 4.0 + Math.sin(this.worldTime * 34) * 1.5;
            if (e.stateTimer <= 0) {
              if (e.bossAttackKind === 'slam') {
                this.vfx.spawnRing(e.x, e.y, e.z, 1.2, 10.5, 0.55, 0xff2b3d);
                this.vfx.burst(e.x, e.y + 0.6, e.z, 30, 0xff7a1a, 12, 0.6, 1.5, -10);
                this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55);
                gameAudio.explosion(false);
                if (dist < 10.2) this.hurtPlayer(22, nx * 16, nz * 16);
              } else if (e.bossAttackKind === 'laser') {
                const count = phase === 3 ? 5 : 3;
                for (let k = 0; k < count; k++) {
                  const spread = (k - (count - 1) / 2) * 0.24;
                  const ang = desiredYaw + spread;
                  this.vfx.spawnProjectile({
                    fromPlayer: false,
                    kind: 'drone_bolt',
                    x: e.x + Math.sin(ang) * 2.2,
                    y: e.y + 4.4,
                    z: e.z + Math.cos(ang) * 2.2,
                    vx: Math.sin(ang) * (17 + phase * 2),
                    vy: ((this.py + 1.1 - (e.y + 4.4)) / Math.max(6, dist)) * 18,
                    vz: Math.cos(ang) * (17 + phase * 2),
                    damage: 14,
                    life: 2.8,
                    color: 0xff1e2d,
                    scale: [1.35, 1.35, 1.35],
                  });
                }
                gameAudio.droneShot();
              } else {
                const aliveMinions = this.enemies.filter((m) => m.kind !== 'boss' && m.state !== 'ko').length;
                if (aliveMinions < 2) {
                  this.spawnEnemy('scout', e.x + 5, e.z + 4);
                  this.vfx.burst(e.x + 5, e.y + 2, e.z + 4, 16, 0xff3344, 6, 0.5, 1.0, -2);
                }
              }
              e.rig.eyeMat.emissiveIntensity = 2.8;
              e.state = 'recover';
              e.stateTimer = Math.max(0.7, 1.25 - phase * 0.18);
            }
          } else if (e.state === 'recover') {
            e.stateTimer -= dt;
            if (e.stateTimer <= 0) {
              e.state = 'approach';
              e.attackCd = Math.max(1.1, 2.2 - phase * 0.35);
            }
          } else {
            const marchSpeed = (3.4 + phase * 0.7) * speedMult;
            if (dist > 6.5) {
              e.vx = THREE.MathUtils.damp(e.vx, nx * marchSpeed, 4, dt);
              e.vz = THREE.MathUtils.damp(e.vz, nz * marchSpeed, 4, dt);
            } else {
              e.vx *= 0.85;
              e.vz *= 0.85;
            }
            if (e.attackCd <= 0) {
              e.state = 'windup';
              if (dist < 10.5) {
                e.bossAttackKind = 'slam';
                e.stateTimer = 0.85;
                this.vfx.spawnRing(e.x, e.y, e.z, 10.2, 10.2, 0.85, 0xff2b3d, true);
              } else if (Math.random() < 0.25 && phase >= 2) {
                e.bossAttackKind = 'summon';
                e.stateTimer = 0.75;
              } else {
                e.bossAttackKind = 'laser';
                e.stateTimer = 0.72;
                this.vfx.spawnRing(e.x, e.y + 0.1, e.z, 4.5, 2.0, 0.72, 0xffaa00, true);
              }
            }
          }
        }
      } else {
        e.vx *= 0.9;
        e.vz *= 0.9;
      }

      e.x += e.vx * dt;
      e.z += e.vz * dt;
      const cl = clampToPlayableWorld(e.x, e.z, 4.5);
      e.x = cl.x;
      e.z = cl.z;
      e.y = groundHeightAt(e.x, e.z);
      e.rig.root.position.set(e.x, e.y, e.z);
      e.rig.root.rotation.y = e.yaw;

      // Subtle procedural idle/walk animations per enemy archetype
      if (e.kind === 'scout') {
        e.rig.body.position.y = 1.85 + Math.sin(this.worldTime * 4.5 + e.id) * 0.24;
      } else if (e.kind === 'crawler') {
        const sp = Math.hypot(e.vx, e.vz);
        e.rig.parts.forEach((leg, idx) => {
          leg.rotation.y = Math.sin(this.worldTime * 12 + idx * 1.6) * Math.min(0.45, sp * 0.08);
        });
      } else if (e.kind === 'boss') {
        const sp = Math.hypot(e.vx, e.vz);
        e.rig.body.position.y = 3.2 + Math.abs(Math.sin(this.worldTime * 4.5)) * Math.min(0.28, sp * 0.08);
        e.rig.parts[0].rotation.x = Math.sin(this.worldTime * 3.5) * 0.22;
        e.rig.parts[1].rotation.x = -Math.sin(this.worldTime * 3.5) * 0.22;
      }
    }
    if (anyRemoved) this.checkStoryProgress();
  }

  private stepBeacons(dt: number): void {
    for (const b of this.beacons) {
      if (b.destroyed) continue;
      b.visual.core.rotation.y += dt * 2.2;
      b.visual.core.position.y = 2.75 + Math.sin(this.worldTime * 3.6 + b.x) * 0.22;
      if (b.hitFlash > 0) {
        b.hitFlash -= dt;
        b.visual.coreMat.emissive.setHex(b.hitFlash > 0 ? 0xffffff : 0xff1122);
      }
    }
  }

  private stepProjectiles(dt: number): void {
    for (const p of this.vfx.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      const gy = groundHeightAt(p.x, p.z);
      let impact = p.life <= 0 || p.y <= gy + 0.1;

      if (!impact && p.fromPlayer) {
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          const dist = Math.hypot(e.x - p.x, e.z - p.z);
          if (dist < e.radius + 0.65 && Math.abs(p.y - (e.y + (e.kind === 'boss' ? 3.2 : 1.3))) < (e.kind === 'boss' ? 3.8 : 1.9)) {
            if (p.splashRadius <= 0) {
              this.damageEnemy(e, p.damage, p.vx * 0.15, p.vz * 0.15, p.color, p.slowDuration, 0, false);
            }
            impact = true;
            break;
          }
        }
        if (!impact) {
          for (const b of this.beacons) {
            if (b.destroyed) continue;
            if (Math.hypot(b.x - p.x, b.z - p.z) < 1.9 && p.y < b.y + 4.5) {
              if (p.splashRadius <= 0) this.damageBeacon(b, p.damage, p.color);
              impact = true;
              break;
            }
          }
        }
      } else if (!impact && !p.fromPlayer) {
        const dist = Math.hypot(this.px - p.x, this.pz - p.z);
        if (dist < 1.0 && Math.abs(p.y - (this.py + 1.1)) < 1.6) {
          if (p.splashRadius <= 0) {
            this.hurtPlayer(p.damage, p.vx * 0.25, p.vz * 0.25);
          }
          impact = true;
        }
      }

      if (impact) {
        if (p.splashRadius > 0) {
          this.vfx.spawnRing(p.x, Math.max(gy, p.y - 0.5), p.z, 0.4, p.splashRadius, 0.35, p.color);
          this.vfx.burst(p.x, p.y, p.z, 14, p.color, 7, 0.42, 1.0, -7);
          if (p.fromPlayer) {
            for (const e of this.enemies) {
              if (e.state === 'ko') continue;
              if (Math.hypot(e.x - p.x, e.z - p.z) <= p.splashRadius + e.radius) {
                this.damageEnemy(e, p.damage, 0, 0, p.color, p.slowDuration, 0, false);
              }
            }
            for (const b of this.beacons) {
              if (!b.destroyed && Math.hypot(b.x - p.x, b.z - p.z) <= p.splashRadius + 1.6) {
                this.damageBeacon(b, p.damage, p.color);
              }
            }
          } else if (Math.hypot(this.px - p.x, this.pz - p.z) <= p.splashRadius) {
            this.hurtPlayer(p.damage, (this.px - p.x) * 2.5, (this.pz - p.z) * 2.5);
          }
        } else {
          this.vfx.burst(p.x, p.y, p.z, 5, p.color, 4, 0.22, 0.55, -5);
        }
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private stepPickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.mesh.rotation.y += dt * 3;
      p.mesh.position.y = p.baseY + Math.sin(this.worldTime * 4 + i) * 0.2;
      const dist = Math.hypot(this.px - p.x, this.pz - p.z);
      if (dist < 2.2) {
        if (p.kind === 'energy') {
          this.omni.charge = Math.min(100, this.omni.charge + 42);
          this.omni.recharging = false;
          this.showToast('+42% Omnitrix Charge');
        } else {
          this.hp = Math.min(this.maxHp, this.hp + 38);
          this.showToast('+38 Health Restored');
        }
        gameAudio.pickup();
        this.vfx.burst(p.x, p.baseY, p.z, 10, p.kind === 'energy' ? 0x7cff1a : 0x38bdf8, 5, 0.35, 0.7, 2);
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.pickups.splice(i, 1);
      } else if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.pickups.splice(i, 1);
      }
    }

    // Collectible Data Cores
    for (const dc of this.world.dataCores) {
      if (dc.collected) continue;
      if (Math.hypot(this.px - dc.x, this.pz - dc.z) < 2.4) {
        dc.collected = true;
        dc.mesh.visible = false;
        this.score += 250;
        const found = this.world.dataCores.filter((c) => c.collected).length;
        gameAudio.pickup();
        this.vfx.burst(dc.x, dc.baseY, dc.z, 22, 0x7cff1a, 8, 0.6, 1.1, 2);
        this.showToast(`Alien Data Core collected (${found}/${this.world.dataCores.length})!`);
        this.saveProgress();
        this.emitHud();
      }
    }
  }

  // ---- Cameras ----

  private updateTitleCamera(): void {
    const a = this.worldTime * 0.14;
    // Open southeast campsite vista framing Rust Bucket RV, campfire, Max, Gwen, and Ben on the right with calm left space for the title lockup
    const portrait = this.camera.aspect < 1;
    const camX = (portrait ? 7.8 : 9.0) + Math.sin(a) * 2.8;
    const camY = (portrait ? 6.2 : 5.4) + Math.sin(a * 0.65) * 0.55;
    const camZ = (portrait ? 16.5 : 14.2) + Math.cos(a) * 1.8;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(portrait ? -1.2 : -4.8, 2.2, -2.5);
    const targetFov = portrait ? 58 : 52;
    if (Math.abs(this.camera.fov - targetFov) > 0.2) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private updateCutscene(dt: number): void {
    const cs = this.activeCutscene!;
    this.cutsceneElapsed += dt;
    const t = Math.min(1, this.cutsceneElapsed / cs.duration);

    const kfs = cs.keyframes;
    let i = 0;
    while (i < kfs.length - 2 && t > kfs[i + 1].time) i++;
    const a = kfs[i];
    const b = kfs[i + 1];
    const local = THREE.MathUtils.clamp((t - a.time) / Math.max(0.001, b.time - a.time), 0, 1);
    const s = local * local * (3 - 2 * local);

    _tmpA.set(a.pos[0], a.pos[1], a.pos[2]).lerp(_tmpB.set(b.pos[0], b.pos[1], b.pos[2]), s);
    this.camera.position.copy(_tmpA);
    _tmpA.set(a.lookAt[0], a.lookAt[1], a.lookAt[2]).lerp(_tmpB.set(b.lookAt[0], b.lookAt[1], b.lookAt[2]), s);
    this.camera.lookAt(_tmpA);
    const fov = THREE.MathUtils.lerp(a.fov ?? 52, b.fov ?? 52, s);
    if (Math.abs(this.camera.fov - fov) > 0.1) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    // Intro blazing emerald meteor slamming into the crater!
    if (cs.id === 'intro') {
      if (t >= 0.15 && t <= 0.65) {
        const mt = (t - 0.15) / 0.5;
        this.vfx.meteorGroup.visible = true;
        const mx = THREE.MathUtils.lerp(-28, LANDMARKS.crater.x, mt);
        const my = THREE.MathUtils.lerp(62, groundHeightAt(LANDMARKS.crater.x, LANDMARKS.crater.z) + 1.2, mt);
        const mz = THREE.MathUtils.lerp(-36, LANDMARKS.crater.z, mt);
        this.vfx.meteorGroup.position.set(mx, my, mz);
        this.vfx.meteorGroup.lookAt(LANDMARKS.crater.x, -2, LANDMARKS.crater.z);
        this.vfx.burst(mx, my, mz, 3, 0x7cff1a, 5, 0.4, 1.3, 1);
      } else {
        this.vfx.meteorGroup.visible = false;
        if (t > 0.65 && !this.cutsceneMeteorDone) {
          this.cutsceneMeteorDone = true;
          const cy = groundHeightAt(LANDMARKS.crater.x, LANDMARKS.crater.z);
          this.vfx.burst(LANDMARKS.crater.x, cy + 1.5, LANDMARKS.crater.z, 46, 0x7cff1a, 14, 0.9, 1.8, -6);
          this.vfx.spawnRing(LANDMARKS.crater.x, cy, LANDMARKS.crater.z, 1.0, 14.0, 0.8, 0x7cff1a);
          this.shakeTrauma = 0.7;
          gameAudio.explosion(true);
        }
      }
    } else if (cs.id === 'omnitrix' && t > 0.62 && !this.cutsceneWatchDone) {
      this.cutsceneWatchDone = true;
      this.hasOmnitrix = true;
      if (this.playerRigs.ben.wristWatch) this.playerRigs.ben.wristWatch.visible = true;
      this.transformFlashSeq++;
      this.transformFlashColor = '#7cff1a';
      this.transformBannerName = 'OMNITRIX BONDED';
      this.vfx.burst(this.px, this.py + 1.0, this.pz, 28, 0x7cff1a, 8, 0.6, 1.2, -1);
      gameAudio.transform();
    }

    if (t >= 1) {
      this.skipCutscene();
    }
  }

  private updateGameplayCamera(dt: number): void {
    const def = FORMS[this.omni.activeForm];
    const isTransforming = this.transformAnimTimer > 0.1;
    const portraitMult = this.camera.aspect < 1 ? (isTransforming ? 1.48 : 1.24) : 1.0;
    const baseDist = isTransforming
      ? 5.6 * Math.max(1, def.scale * 0.96)
      : def.id === 'fourarms'
        ? 10.2
        : def.id === 'greymatter'
          ? 5.8
          : 8.2;
    const dist = baseDist * portraitMult;
    const targetH = def.id === 'fourarms' ? 2.25 : def.id === 'greymatter' ? 0.85 : 1.55 * Math.max(0.95, def.scale * 0.92);
    const yaw = isTransforming ? this.playerYaw + 0.45 + this.transformAnimTimer * 1.8 : this.camYaw;
    const pitch = isTransforming ? 0.14 : this.camPitch;

    const desiredX = this.px + Math.sin(yaw) * Math.cos(pitch) * dist;
    const desiredZ = this.pz + Math.cos(yaw) * Math.cos(pitch) * dist;
    const desiredY = Math.max(
      groundHeightAt(desiredX, desiredZ) + 1.15,
      this.py + targetH + Math.sin(pitch) * dist,
    );

    _camPos.set(desiredX, desiredY, desiredZ);
    const dampK = isTransforming ? 14 : 9.5;
    this.camera.position.lerp(_camPos, 1 - Math.exp(-dampK * dt));

    _camLook.set(this.px, this.py + targetH, this.pz);
    this.camera.lookAt(_camLook);

    // Subtle decaying trauma*trauma shake
    if (this.shakeTrauma > 0.005) {
      const s = this.shakeTrauma * this.shakeTrauma * 0.28;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }

    // Dynamic FOV kick for XLR8 speed
    const speedRatio = Math.hypot(this.vx, this.vz) / 14;
    const targetFov = def.id === 'xlr8' ? 54 + Math.min(16, speedRatio * 12) : 54;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 7, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.1) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  // ---- HUD Snapshot & Persistence ----

  private readSave() {
    try {
      return parseSave(localStorage.getItem(SAVE_STORAGE_KEY));
    } catch {
      return null;
    }
  }

  private saveProgress(): void {
    try {
      const raw = serializeSave({
        chapter: this.chapter,
        hasOmnitrix: this.hasOmnitrix,
        masterControl: this.omni.masterControl,
        score: this.score,
        bestScore: Math.max(this.bestScore, this.score),
        dronesDefeated: this.dronesDefeated,
        coresCollected: this.world.dataCores.filter((c) => c.collected).length,
        aliensUsed: Array.from(this.aliensUsed),
        elapsedSec: this.elapsedSec,
      });
      localStorage.setItem(SAVE_STORAGE_KEY, raw);
    } catch {
      // Ignore storage quota / privacy errors
    }
  }

  private emitHud(): void {
    const def = FORMS[this.omni.activeForm];
    const aliveEnemies = this.enemies.filter((e) => e.state !== 'ko');
    const beaconsLeft = this.beacons.filter((b) => !b.destroyed);
    const coresFound = this.world.dataCores.filter((c) => c.collected).length;
    const meta = getChapterMeta(this.chapter, aliveEnemies.length, beaconsLeft.length, coresFound, this.world.dataCores.length);

    let objDist: number | null = null;
    const blips: MinimapBlip[] = [
      { x: LANDMARKS.max.x, z: LANDMARKS.max.z, kind: 'npc' },
      { x: LANDMARKS.gwen.x, z: LANDMARKS.gwen.z, kind: 'npc' },
    ];
    if (!this.hasOmnitrix) {
      blips.push({ x: LANDMARKS.crater.x, z: LANDMARKS.crater.z, kind: 'pod' });
      objDist = Math.round(Math.hypot(LANDMARKS.crater.x - this.px, LANDMARKS.crater.z - this.pz));
    }
    for (const b of beaconsLeft) {
      blips.push({ x: b.x, z: b.z, kind: 'beacon' });
    }
    if (this.chapter === 'clear_beacons' && beaconsLeft.length > 0) {
      objDist = Math.round(Math.min(...beaconsLeft.map((b) => Math.hypot(b.x - this.px, b.z - this.pz))));
    }
    for (const dc of this.world.dataCores) {
      if (!dc.collected) blips.push({ x: dc.x, z: dc.z, kind: 'core' });
    }
    for (const e of aliveEnemies) {
      blips.push({ x: e.x, z: e.z, kind: e.kind === 'boss' ? 'boss' : 'enemy' });
    }

    const bossEntity = aliveEnemies.find((e) => e.kind === 'boss');
    if (bossEntity && this.chapter === 'boss_battle') {
      objDist = Math.round(Math.hypot(bossEntity.x - this.px, bossEntity.z - this.pz));
    }

    let cutsceneCaption: { speaker: string; text: string } | null = null;
    if (this.activeCutscene && this.activeCutscene.captions) {
      const nt = this.cutsceneElapsed / this.activeCutscene.duration;
      for (const c of this.activeCutscene.captions) {
        if (nt >= c.at) cutsceneCaption = { speaker: c.speaker, text: c.text };
      }
    }

    this.onHud({
      mode: this.mode,
      chapter: this.chapter,
      chapterTitle: meta.title,
      objectiveText: meta.objective,
      objectiveDistance: objDist,
      activeForm: this.omni.activeForm,
      selectedDialAlien: this.selectedDialAlien,
      hasOmnitrix: this.hasOmnitrix,
      masterControl: this.omni.masterControl,
      dialOpen: this.dialOpen,
      codexOpen: this.codexOpen,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      omniCharge: Math.round(this.omni.charge),
      omniRecharging: this.omni.recharging,
      omniWarning: this.warningState,
      primaryCd: this.primaryCd,
      primaryMaxCd: def.primaryCooldown,
      specialCd: this.specialCd,
      specialMaxCd: def.specialCooldown,
      dashCd: this.dashCd,
      dashMaxCd: def.id === 'xlr8' ? 0.55 : 1.15,
      inWater: isInWater(this.px, this.pz),
      isPhasing: this.phaseTimer > 0,
      isFlying: def.canFly && !this.grounded,
      isTransforming: this.transformAnimTimer > 0,
      transformFlashSeq: this.transformFlashSeq,
      transformFlashColor: this.transformFlashColor,
      transformBannerName: this.transformBannerName,
      damageFlashSeq: this.damageFlashSeq,
      score: Math.round(this.score),
      combo: this.combo,
      dronesDefeated: this.dronesDefeated,
      beaconsDestroyed: this.beacons.length - beaconsLeft.length,
      totalBeacons: this.beacons.length,
      coresCollected: coresFound,
      totalCores: this.world.dataCores.length,
      aliensUsed: Array.from(this.aliensUsed),
      elapsedSec: this.elapsedSec,
      muted: gameAudio.isMuted(),
      hasSave: this.readSave() !== null,
      isFreeRoam: this.isFreeRoam,
      cutsceneActive: this.activeCutscene !== null,
      cutsceneTitle: this.activeCutscene?.title ?? '',
      cutsceneCaption,
      dialogue: this.dialogueQueue[this.dialogueIdx] ?? null,
      dialogueIndex: this.dialogueIdx,
      dialogueTotal: this.dialogueQueue.length,
      interactPrompt: this.mode === 'playing' && !this.activeCutscene && this.dialogueQueue.length === 0 ? this.computeInteractPrompt() : null,
      toastText: this.toastText,
      boss: bossEntity
        ? {
            name: 'Vilgax Mech Droid',
            hp: Math.round(bossEntity.hp),
            maxHp: bossEntity.maxHp,
            phase: getBossPhase(bossEntity.hp, bossEntity.maxHp),
          }
        : null,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.playerYaw,
      cameraYaw: this.camYaw,
      minimapBlips: blips,
      endStats: this.endStats,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('wheel', this.onWheel);
    this.textures.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
