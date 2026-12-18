import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIEN_ORDER, FORMS, getNextAlien } from './aliens';
import {
  LANDMARKS,
  WATER_LEVEL,
  WORLD_RADIUS,
  clampToPlayableWorld,
  groundHeightAt,
  isInWater,
  trailFactorAt,
} from './terrain';
import {
  AttackTokenPool,
  applySpecialEnergy,
  canTransform,
  computeDamageTaken,
  computeFinalScore,
  formatDuration,
  getBossPhase,
  parseSave,
  scaleHpOnFormChange,
  serializeSave,
  stepOmnitrix,
} from './rules';
import { CUTSCENES, DIALOGUES } from './story';

test('roster contains Ben plus all 10 original classic aliens', () => {
  assert.equal(ALIEN_ORDER.length, 10);
  const expected = [
    'heatblast',
    'fourarms',
    'xlr8',
    'diamondhead',
    'wildmutt',
    'greymatter',
    'upgrade',
    'stinkfly',
    'ripjaws',
    'ghostfreak',
  ];
  assert.deepEqual(ALIEN_ORDER, expected);
  assert.equal(Object.keys(FORMS).length, 11);

  const hotkeys = new Set(Object.values(FORMS).map((f) => f.hotkey));
  assert.equal(hotkeys.size, 11);

  for (const id of ALIEN_ORDER) {
    const f = FORMS[id];
    assert.ok(f.maxHp > 0 && f.speed > 0 && f.scale > 0);
    assert.ok(f.primaryName.length > 0 && f.specialName.length > 0);
    assert.ok(f.species.length > 0 && f.homeworld.length > 0);
  }
  assert.equal(FORMS.stinkfly.canFly, true);
  assert.equal(FORMS.ghostfreak.canHover, true);
  assert.equal(FORMS.ripjaws.waterBonus, true);
  assert.ok(FORMS.fourarms.scale > FORMS.ben.scale);
  assert.ok(FORMS.greymatter.scale < FORMS.ben.scale);
  assert.ok(FORMS.xlr8.speed > FORMS.fourarms.speed * 1.5);
});

test('alien dial cycles cleanly in both directions', () => {
  assert.equal(getNextAlien('heatblast', -1), 'ghostfreak');
  assert.equal(getNextAlien('ghostfreak', 1), 'heatblast');
  assert.equal(getNextAlien('xlr8', 10), 'xlr8');
});

test('terrain heightfield shapes crater, lake, campsite, lookout, and bounds', () => {
  const campH = groundHeightAt(LANDMARKS.campsite.x, LANDMARKS.campsite.z);
  const craterH = groundHeightAt(LANDMARKS.crater.x, LANDMARKS.crater.z);
  const lakeH = groundHeightAt(LANDMARKS.lake.x, LANDMARKS.lake.z);
  const lookH = groundHeightAt(LANDMARKS.lookout.x, LANDMARKS.lookout.z);

  assert.ok(Math.abs(campH) < 0.15, `campsite should be flat near 0, got ${campH}`);
  assert.ok(craterH < -1.5, `crater should be depressed, got ${craterH}`);
  assert.ok(lakeH < WATER_LEVEL - 0.5, `lake center should be below water level, got ${lakeH}`);
  assert.equal(isInWater(LANDMARKS.lake.x, LANDMARKS.lake.z), true);
  assert.equal(isInWater(LANDMARKS.campsite.x, LANDMARKS.campsite.z), false);
  assert.ok(lookH > 2.0, `lookout ridge should be elevated, got ${lookH}`);

  // Trail connects campsite toward crater
  assert.ok(trailFactorAt(16, 7) > 0.8);

  // Playable radius clamp keeps actors inside mountain perimeter
  const clamped = clampToPlayableWorld(200, 0, 4);
  assert.ok(Math.hypot(clamped.x, clamped.z) <= WORLD_RADIUS - 3.99);
});

test('Omnitrix drains, warns, times out to Ben, recharges, and respects Master Control', () => {
  let state = { charge: 28, recharging: false, activeForm: 'heatblast' as const, masterControl: false };
  assert.equal(canTransform(state, false), false);
  assert.equal(canTransform(state, true), true);

  // Drain into warning band
  let res = stepOmnitrix(state, 2.0);
  state = res.state as typeof state;
  assert.equal(res.warning, true);
  assert.equal(res.timedOut, false);

  // Drain all the way to timeout
  res = stepOmnitrix(res.state, 20.0);
  assert.equal(res.timedOut, true);
  assert.equal(res.state.activeForm, 'ben');
  assert.equal(res.state.recharging, true);
  assert.equal(canTransform(res.state, true), false);

  // Recharge to full
  res = stepOmnitrix(res.state, 6.0);
  assert.equal(res.recharged, true);
  assert.equal(res.state.recharging, false);
  assert.equal(res.state.charge, 100);

  // Grey Matter special restores charge
  const hacked = applySpecialEnergy({ charge: 50, recharging: false, activeForm: 'greymatter', masterControl: false }, -14);
  assert.equal(hacked.charge, 64);

  // Master Control prevents timeout
  const mc = stepOmnitrix({ charge: 100, recharging: false, activeForm: 'fourarms', masterControl: true }, 60);
  assert.equal(mc.timedOut, false);
  assert.equal(mc.state.activeForm, 'fourarms');
  assert.equal(mc.state.charge, 100);
});

test('combat damage, HP scaling, boss phases, and attack token pool behave fairly', () => {
  assert.equal(computeDamageTaken(50, 0.4, true, false), 0);
  assert.equal(computeDamageTaken(50, 0.4, false, false), 30);
  assert.ok(computeDamageTaken(50, 0.4, false, true) < 30);
  assert.equal(scaleHpOnFormChange(50, 100, 200), 100);
  assert.equal(scaleHpOnFormChange(0, 100, 200), 0);

  assert.equal(getBossPhase(900, 1000), 1);
  assert.equal(getBossPhase(500, 1000), 2);
  assert.equal(getBossPhase(200, 1000), 3);

  const pool = new AttackTokenPool(2);
  assert.equal(pool.tryAcquire(1, 0, 1.5), true);
  assert.equal(pool.tryAcquire(2, 0, 1.5), true);
  assert.equal(pool.tryAcquire(3, 0, 1.5), false);
  assert.equal(pool.tryAcquire(3, 2.0, 1.5), true); // expired
});

test('save serialization, score computation, and story assets are valid', () => {
  const raw = serializeSave({
    chapter: 'clear_beacons',
    hasOmnitrix: true,
    masterControl: false,
    score: 1200,
    bestScore: 2400,
    dronesDefeated: 7,
    coresCollected: 2,
    aliensUsed: ['heatblast', 'xlr8'],
    elapsedSec: 94.2,
  });
  const parsed = parseSave(raw);
  assert.ok(parsed);
  assert.equal(parsed.chapter, 'clear_beacons');
  assert.equal(parsed.bestScore, 2400);
  assert.equal(parseSave('{broken'), null);

  assert.equal(formatDuration(125), '2:05');
  assert.ok(computeFinalScore(1000, 3, 5, 180, true) > computeFinalScore(1000, 3, 5, 180, false));
  assert.equal(Object.keys(CUTSCENES).length, 4);
  assert.ok(DIALOGUES.after_intro.length >= 3);
  assert.ok(DIALOGUES.after_omnitrix.length >= 3);
});
