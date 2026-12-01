// Lantern Moth — the world: score, glow, waves, spawning and collisions.
// One step advances everything by dt seconds. The world knows nothing
// about drawing or sound; it reports what happened through event flags
// so main.js can play the matching sound and popup.
import {
  BAT, CANVAS_HEIGHT, CANVAS_WIDTH, COMBO_WINDOW, HIT_INVULN, LIVES_START,
  MOTH, MULTIPLIER_MAX, MULTIPLIER_STEP, NEAR_MISS_BONUS, NEAR_MISS_RADIUS,
  ORB, STEP, WAVE, WEB,
} from './config.js';
import { makeRng } from './random.js';
import { makeBat, makeWeb, batSpawnInterval, maxBatsForWave, stepBat, stepWeb } from './enemies.js';
import { makeMoth, mothDash, mothIsInvulnerable, resetMoth, stepMoth } from './player.js';

export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_DASH = 8;
export const EVENT_NEAR_MISS = 16;
export const EVENT_WAVE = 32;
export const EVENT_WEB = 64;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    seed,
    phase: PHASE_TITLE,
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES_START,
    wave: 1,
    waveTime: 0,
    waveOrbs: 0,
    glow: 0,
    multiplier: 1,
    combo: 0,
    comboTimeLeft: 0,
    moth: makeMoth(),
    orbs: [],
    bats: [],
    webs: [],
    popups: [],
    particles: [],
    flowers: [],
    stars: [],
    orbTimer: 0.4,
    batTimer: 2.2,
    webTimer: 6,
    shake: 0,
    lastDeath: '',
    stats: { collected: 0, nearMisses: 0, dashes: 0 },
  };
  for (let i = 0; i < 90; i += 1) {
    world.stars.push({ x: rng.range(0, CANVAS_WIDTH), y: rng.range(0, 420), r: rng.range(0.6, 2.1), tw: rng.range(0, Math.PI * 2) });
  }
  for (let i = 0; i < 26; i += 1) {
    world.flowers.push({
      x: rng.range(30, CANVAS_WIDTH - 30),
      y: rng.range(CANVAS_HEIGHT - 96, CANVAS_HEIGHT - 14),
      hue: rng.pick(['#ff8fb3', '#c9a7ff', '#ffd166', '#8fd3ff', '#ff9d76']),
      sway: rng.range(0, Math.PI * 2),
    });
  }
  return world;
}

export function resetWorld(world) {
  const keepBest = world.best;
  const keepStars = world.stars;
  const keepFlowers = world.flowers;
  const seed = world.seed;
  const fresh = makeWorld(seed + 7919);
  Object.assign(world, fresh);
  world.best = keepBest;
  world.stars = keepStars;
  world.flowers = keepFlowers;
  world.phase = PHASE_PLAY;
  resetMoth(world.moth);
}

export function spawnOrb(world, x, y) {
  const rng = world.rng;
  world.orbs.push({
    x: x ?? rng.range(70, CANVAS_WIDTH - 70),
    y: y ?? rng.range(110, 300),
    vy: ORB.fallSpeed * rng.range(0.7, 1.3),
    driftPhase: rng.range(0, Math.PI * 2),
    radius: ORB.radius,
    pulse: rng.range(0, Math.PI * 2),
    value: ORB.baseValue,
    active: true,
  });
}

export function spawnBurst(world, count) {
  for (let i = 0; i < count; i += 1) world.particles.push({
    x: world.moth.x, y: world.moth.y,
    vx: world.rng.range(-160, 160), vy: world.rng.range(-160, 160),
    life: 0.7, maxLife: 0.7, size: world.rng.range(2, 5),
    colour: world.rng.pick(['#ffd166', '#fff3c4', '#ff9d76']),
  });
}

function addPopup(world, x, y, text, colour) {
  world.popups.push({ x, y, text, colour, life: 1.1, maxLife: 1.1 });
}

function updateMultiplier(world) {
  world.multiplier = Math.min(MULTIPLIER_MAX, 1 + Math.floor(world.glow / MULTIPLIER_STEP));
}

function startWave(world, wave) {
  world.wave = wave;
  world.waveTime = 0;
  world.waveOrbs = 0;
  world.batTimer = 1.2;
  addPopup(world, CANVAS_WIDTH / 2, 300, `WAVE ${wave}`, '#ffd166');
  for (let i = 0; i < 2 + wave; i += 1) spawnOrb(world);
}

function killMoth(world, cause) {
  world.lives -= 1;
  world.lastDeath = cause;
  world.glow = Math.max(0, world.glow - 45);
  world.combo = 0;
  updateMultiplier(world);
  world.shake = 0.5;
  world.moth.invulnLeft = HIT_INVULN;
  spawnBurst(world, 26);
  if (world.lives <= 0) {
    world.phase = PHASE_OVER;
    world.best = Math.max(world.best, world.score);
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

export function stepWorld(world, dt, steer, wantDash) {
  let events = 0;
  if (world.phase !== PHASE_PLAY) return events;
  world.time += dt;
  world.waveTime += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.comboTimeLeft > 0) {
    world.comboTimeLeft -= dt;
    if (world.comboTimeLeft <= 0) world.combo = 0;
  }
  world.glow = Math.max(0, world.glow - ORB.glowDecay * dt);
  updateMultiplier(world);

  const moth = world.moth;
  if (wantDash && mothDash(moth, steer.x || Math.cos(moth.angle), steer.y || Math.sin(moth.angle))) {
    events |= EVENT_DASH;
    world.stats.dashes += 1;
  }

  let slowFactor = 1;
  let inWeb = false;
  for (const web of world.webs) {
    if (!web.active) continue;
    const d = Math.hypot(moth.x - web.x, moth.y - web.y);
    if (d < web.radius + MOTH.radius * 0.6) {
      slowFactor = WEB.slowFactor;
      inWeb = true;
      world.glow = Math.max(0, world.glow - WEB.glowDrain * dt);
      updateMultiplier(world);
    }
  }
  if (inWeb) events |= EVENT_WEB;

  stepMoth(moth, dt, steer, slowFactor);

  world.orbTimer -= dt;
  if (world.orbTimer <= 0) {
    world.orbTimer = ORB.spawnEvery;
    spawnOrb(world);
  }
  world.batTimer -= dt;
  const liveBats = world.bats.filter((b) => b.active).length;
  if (world.batTimer <= 0 && liveBats < maxBatsForWave(world.wave, world.glow)) {
    world.batTimer = batSpawnInterval(world.wave);
    world.bats.push(makeBat(world.rng, world.wave, world.glow));
  }
  if (world.wave >= WEB.firstWave) {
    world.webTimer -= dt;
    if (world.webTimer <= 0) {
      world.webTimer = WEB.spawnEvery;
      world.webs.push(makeWeb(world.rng));
    }
  }

  for (const orb of world.orbs) {
    if (!orb.active) continue;
    orb.y += orb.vy * dt;
    orb.x += Math.sin(world.time * 1.4 + orb.driftPhase) * ORB.drift * dt;
    orb.pulse += dt * 5;
    if (orb.y > CANVAS_HEIGHT - 30) orb.active = false;
    const d = Math.hypot(moth.x - orb.x, moth.y - orb.y);
    if (d < MOTH.radius + orb.radius + 6) {
      orb.active = false;
      world.combo += 1;
      world.comboTimeLeft = COMBO_WINDOW;
      const gained = orb.value * world.multiplier + Math.min(world.combo - 1, 8) * 2;
      world.score += gained;
      world.glow = Math.min(100, world.glow + ORB.glowGain);
      updateMultiplier(world);
      world.waveOrbs += 1;
      world.stats.collected += 1;
      addPopup(world, orb.x, orb.y - 18, `+${gained}`, '#ffd166');
      for (let i = 0; i < 8; i += 1) {
        world.particles.push({
          x: orb.x, y: orb.y,
          vx: world.rng.range(-120, 120), vy: world.rng.range(-120, 120),
          life: 0.5, maxLife: 0.5, size: world.rng.range(2, 4), colour: '#ffe9a8',
        });
      }
      events |= EVENT_PICKUP;
    }
  }

  for (const bat of world.bats) {
    if (!bat.active) continue;
    stepBat(bat, dt, moth.x, moth.y, world.time);
    const d = Math.hypot(moth.x - bat.x, moth.y - bat.y);
    if (!bat.nearMissed && d < NEAR_MISS_RADIUS + BAT.radius && d > MOTH.radius + BAT.radius) {
      bat.nearMissed = true;
      world.score += NEAR_MISS_BONUS;
      world.stats.nearMisses += 1;
      addPopup(world, moth.x, moth.y - 34, `DARE +${NEAR_MISS_BONUS}`, '#ff8fb3');
      events |= EVENT_NEAR_MISS;
    }
    if (d < MOTH.radius + BAT.radius - 6 && !mothIsInvulnerable(moth)) {
      events |= killMoth(world, 'A bat caught you in the dark.');
      if (world.phase === PHASE_OVER) return events;
    }
  }

  for (const web of world.webs) {
    if (web.active) stepWeb(web, dt);
  }

  for (const popup of world.popups) popup.life -= dt;
  world.popups = world.popups.filter((p) => p.life > 0);
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  world.orbs = world.orbs.filter((o) => o.active);
  world.bats = world.bats.filter((b) => b.active);
  world.webs = world.webs.filter((w) => w.active);

  if (world.waveTime >= WAVE.lengthSeconds || world.waveOrbs >= WAVE.orbsToAdvance) {
    startWave(world, world.wave + 1);
    events |= EVENT_WAVE;
  }
  return events;
}

export function titleDrift(world, dt) {
  world.time += dt;
  const moth = world.moth;
  moth.wingPhase += dt * 9;
  moth.x = CANVAS_WIDTH / 2 + Math.sin(world.time * 0.5) * 90;
  moth.y = 400 + Math.sin(world.time * 0.9) * 22;
  moth.angle = Math.cos(world.time * 0.5) * 0.3;
  moth.trail.unshift({ x: moth.x, y: moth.y });
  if (moth.trail.length > 14) moth.trail.pop();
  for (const orb of world.orbs) {
    orb.pulse += dt * 5;
    orb.y += Math.sin(world.time + orb.driftPhase) * 6 * dt;
  }
}
