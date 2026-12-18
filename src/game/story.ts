import { LANDMARKS } from './terrain';
import type { CutsceneSpec, DialogueLine } from './types';

export const CUTSCENES: Record<'intro' | 'omnitrix' | 'boss' | 'victory', CutsceneSpec> = {
  intro: {
    id: 'intro',
    title: 'BELLWOOD PINES — NIGHT ONE',
    duration: 6.2,
    keyframes: [
      { time: 0.0, pos: [-26, 22, 34], lookAt: [10, 6, 4], fov: 56 },
      { time: 0.38, pos: [6, 15, 22], lookAt: [LANDMARKS.crater.x, 8, LANDMARKS.crater.z], fov: 52 },
      { time: 0.68, pos: [18, 9, 20], lookAt: [LANDMARKS.crater.x, -1, LANDMARKS.crater.z], fov: 48 },
      { time: 1.0, pos: [8.5, 4.4, 11.5], lookAt: [1.5, 1.3, 0.5], fov: 50 },
    ],
    captions: [
      { at: 0.05, speaker: 'Ben', text: 'First night of summer vacation, and we are stuck roasting bugs in the woods...' },
      { at: 0.38, speaker: 'Ben', text: 'Wait — did that shooting star just turn right toward the forest?!' },
      { at: 0.72, speaker: 'Grandpa Max', text: 'Hold on! Something just crashed beyond the eastern pine ridge!' },
    ],
  },
  omnitrix: {
    id: 'omnitrix',
    title: 'AND THEN THERE WERE TEN',
    duration: 5.4,
    keyframes: [
      {
        time: 0.0,
        pos: [LANDMARKS.crater.x - 8.5, 2.2, LANDMARKS.crater.z + 7.5],
        lookAt: [LANDMARKS.crater.x, -1.2, LANDMARKS.crater.z],
        fov: 46,
      },
      {
        time: 0.45,
        pos: [LANDMARKS.crater.x - 2.6, 0.1, LANDMARKS.crater.z + 3.2],
        lookAt: [LANDMARKS.crater.x, -1.4, LANDMARKS.crater.z],
        fov: 38,
      },
      {
        time: 0.78,
        pos: [LANDMARKS.crater.x - 4.4, 0.4, LANDMARKS.crater.z + 1.4],
        lookAt: [LANDMARKS.crater.x - 2.2, -0.8, LANDMARKS.crater.z + 0.4],
        fov: 42,
      },
      {
        time: 1.0,
        pos: [LANDMARKS.crater.x - 6.8, 3.0, LANDMARKS.crater.z + 6.4],
        lookAt: [LANDMARKS.crater.x - 2.0, -0.6, LANDMARKS.crater.z],
        fov: 50,
      },
    ],
    captions: [
      { at: 0.04, speaker: 'Ben', text: 'Whoa... that is definitely not a meteor. Is that a watch?' },
      { at: 0.46, speaker: 'Omnitrix', text: 'DNA LINK ESTABLISHED — 10 SPECIMEN SILHOUETTES READY.' },
      { at: 0.78, speaker: 'Ben', text: 'Whoa, it latched right onto my wrist! And it has ten crazy faces!' },
    ],
  },
  boss: {
    id: 'boss',
    title: 'VILGAX DEPLOYMENT',
    duration: 5.0,
    keyframes: [
      { time: 0.0, pos: [26, 16, 16], lookAt: [LANDMARKS.bossArena.x, 8, LANDMARKS.bossArena.z], fov: 54 },
      { time: 0.5, pos: [20, 6.5, 4], lookAt: [LANDMARKS.bossArena.x, 2.5, LANDMARKS.bossArena.z], fov: 46 },
      { time: 0.85, pos: [14, 3.2, -1], lookAt: [LANDMARKS.bossArena.x, 3.8, LANDMARKS.bossArena.z], fov: 42 },
      { time: 1.0, pos: [4, 5.5, 6], lookAt: [LANDMARKS.bossArena.x, 2.2, LANDMARKS.bossArena.z], fov: 52 },
    ],
    captions: [
      { at: 0.08, speaker: 'Drone', text: 'SIGNAL LOCKED. RETRIEVE THE OMNITRIX AT ALL COSTS.' },
      { at: 0.52, speaker: 'Gwen', text: 'Ben! A giant robot just dropped straight into the campsite!' },
      { at: 0.82, speaker: 'Ben', text: 'Good thing I have ten heroes up my sleeve. It is hero time!' },
    ],
  },
  victory: {
    id: 'victory',
    title: 'BEST SUMMER EVER',
    duration: 5.6,
    keyframes: [
      { time: 0.0, pos: [12, 4.5, 10], lookAt: [1.5, 1.4, -1.0], fov: 48 },
      { time: 0.55, pos: [-2, 3.2, 8.5], lookAt: [-4.5, 1.8, -5.5], fov: 46 },
      { time: 1.0, pos: [-16, 11.5, 22], lookAt: [4, 2.5, -2], fov: 56 },
    ],
    captions: [
      { at: 0.05, speaker: 'Gwen', text: 'Okay... I have to admit it, dweeb. That was actually awesome.' },
      { at: 0.45, speaker: 'Grandpa Max', text: 'Keep that device safe, Ben. I have a feeling our road trip just got interesting.' },
      { at: 0.78, speaker: 'Ben', text: 'All right! Best summer vacation ever!' },
    ],
  },
};

export const DIALOGUES: Record<string, DialogueLine[]> = {
  after_intro: [
    {
      speaker: 'max',
      name: 'Grandpa Max',
      mood: 'worried',
      text: 'Stay right here with the Rust Bucket, kids. A meteorite can still be superheated.',
    },
    {
      speaker: 'gwen',
      name: 'Gwen',
      mood: 'snarky',
      text: 'Did you hear that, Ben? That means do NOT wander off into the dark woods.',
    },
    {
      speaker: 'ben',
      name: 'Ben',
      mood: 'excited',
      text: 'Relax, Gwen — I am just gonna take a quick peek! Look at that crazy green glow!',
    },
  ],
  after_omnitrix: [
    {
      speaker: 'ben',
      name: 'Ben',
      mood: 'excited',
      text: 'It will not come off... wait, when I twist the bezel, the dial lights up ten different aliens!',
    },
    {
      speaker: 'drone',
      name: 'Scout Probe',
      mood: 'alert',
      text: 'OMNITRIX SIGNATURE DETECTED. HOSTILE ACQUISITION INITIATED.',
    },
    {
      speaker: 'ben',
      name: 'Ben',
      mood: 'determined',
      text: 'Whoa, flying robots! Open the Omnitrix and pick any alien — let us see what Heatblast can do!',
    },
  ],
  after_first_battle: [
    {
      speaker: 'gwen',
      name: 'Gwen',
      mood: 'worried',
      text: 'Ben! More drop-pods just landed at Mirror Lake, the Lookout Ridge, and the Stone Arch!',
    },
    {
      speaker: 'max',
      name: 'Grandpa Max',
      mood: 'calm',
      text: 'Shut down all three Drop-Beacons before they summon reinforcements. Try switching aliens for each threat!',
    },
    {
      speaker: 'ben',
      name: 'Ben',
      mood: 'excited',
      text: 'XLR8 for speed, Stinkfly for air, Four Arms for smashing, Ripjaws by the lake — on it!',
    },
  ],
  before_boss: [
    {
      speaker: 'max',
      name: 'Grandpa Max',
      mood: 'worried',
      text: 'Watch its glowing red target rings! Dodge the laser sweep and strike while it recovers!',
    },
    {
      speaker: 'ben',
      name: 'Ben',
      mood: 'determined',
      text: 'Time to give this oversized toaster a taste of the Omnitrix!',
    },
  ],
  npc_max: [
    {
      speaker: 'max',
      name: 'Grandpa Max',
      mood: 'calm',
      text: 'Grab glowing green energy cells from busted drones to refill the Omnitrix fast, or use Grey Matter to hack a recharge.',
    },
  ],
  npc_gwen: [
    {
      speaker: 'gwen',
      name: 'Gwen',
      mood: 'snarky',
      text: 'I spotted five weird Sumo-tech data cores tucked around the park. Grab them if you are not too busy showing off!',
    },
  ],
  after_victory_freeroam: [
    {
      speaker: 'omnitrix',
      name: 'Omnitrix',
      mood: 'excited',
      text: 'MASTER CONTROL UNLOCKED! Switch freely between all 10 original aliens with zero timeout.',
    },
  ],
};
