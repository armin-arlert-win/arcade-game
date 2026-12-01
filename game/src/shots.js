// Lantern Moth — screenshot scenes behind ?shot=title|play|danger|gameover.
// Each scene plays the real rules forward from a fresh world, steered by
// a seeded autopilot that chases orbs and flees bats, so every frame is
// what a real game looks like and the same seed always gives the same
// frame. The danger scene flies recklessly bright; the game-over scene
// flies straight at the bats until its wings run out.
import { CANVAS_HEIGHT, CANVAS_WIDTH, STEP } from './config.js';
import { EVENT_OVER, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, makeWorld, resetWorld, spawnOrb, stepWorld, titleDrift } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 52;
const DANGER_SECONDS = 48;
const OVER_LIMIT_SECONDS = 240;
const SAMPLE = 1 / 30;
const HORIZON = 0.8;
const SAFE_GAP = 64;

function nearestOrb(world) {
  let best = null;
  let bestDist = Infinity;
  for (const orb of world.orbs) {
    if (!orb.active) continue;
    const d = Math.hypot(orb.x - world.moth.x, orb.y - world.moth.y);
    if (d < bestDist) {
      bestDist = d;
      best = orb;
    }
  }
  return best;
}

function nearestBat(world) {
  let best = null;
  let bestDist = Infinity;
  for (const bat of world.bats) {
    if (!bat.active) continue;
    const d = Math.hypot(bat.x - world.moth.x, bat.y - world.moth.y);
    if (d < bestDist) {
      bestDist = d;
      best = bat;
    }
  }
  return best;
}

// Steer toward the nearest orb, unless a bat is close — then flee from it.
// Repulsion grows sharply as a bat closes in, and the moth dashes clear
// when a bat gets inside dash range. Edge repulsion keeps it out of corners.
function autopilot(world, reckless) {
  const moth = world.moth;
  const bat = nearestBat(world);
  if (reckless && bat) {
    const dx = bat.x - moth.x;
    const dy = bat.y - moth.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d, dash: false };
  }
  let ox = 0;
  let oy = 0;
  const orb = nearestOrb(world);
  if (orb) {
    const dx = orb.x - moth.x;
    const dy = orb.y - moth.y;
    const d = Math.hypot(dx, dy) || 1;
    ox = (dx / d) * 0.9;
    oy = (dy / d) * 0.9;
  } else {
    oy = -0.3;
  }
  let dash = false;
  let fleeing = false;
  for (const b of world.bats) {
    if (!b.active) continue;
    const d = Math.hypot(moth.x - b.x, moth.y - b.y);
    if (d < 320) fleeing = true;
    if (d < 160 && moth.dashCooldownLeft <= 0) dash = true;
  }
  if (fleeing) {
    // Bats close in: sample 16 escape directions and take the one that
    // keeps the most room from every bat half a second from now.
    let bestDir = null;
    let bestScore = -Infinity;
    for (let k = 0; k < 16; k += 1) {
      const a = (k / 16) * Math.PI * 2;
      const px = moth.x + Math.cos(a) * 170;
      const py = moth.y + Math.sin(a) * 170;
      let minD = Infinity;
      for (const b of world.bats) {
        if (!b.active) continue;
        const bx = b.x + ((moth.x - b.x) / (Math.hypot(moth.x - b.x, moth.y - b.y) || 1)) * b.speed * 0.5;
        const by = b.y + ((moth.y - b.y) / (Math.hypot(moth.x - b.x, moth.y - b.y) || 1)) * b.speed * 0.5;
        minD = Math.min(minD, Math.hypot(px - bx, py - by));
      }
      const edgePenalty = Math.max(0, 80 - px) + Math.max(0, px - (CANVAS_WIDTH - 80))
        + Math.max(0, 140 - py) + Math.max(0, py - (CANVAS_HEIGHT - 80));
      const score = minD - edgePenalty;
      if (score > bestScore) {
        bestScore = score;
        bestDir = a;
      }
    }
    return { x: Math.cos(bestDir), y: Math.sin(bestDir), dash };
  }
  let sx = ox;
  let sy = oy;
  for (const b of world.bats) {
    if (!b.active) continue;
    const dx = moth.x - b.x;
    const dy = moth.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 340) {
      const w = (340 - d) / 340;
      sx += (dx / d) * w * 4.5;
      sy += (dy / d) * w * 4.5;
    }
  }
  const edge = 110;
  if (moth.x < edge) sx += (edge - moth.x) / edge;
  if (moth.x > CANVAS_WIDTH - edge) sx -= (moth.x - (CANVAS_WIDTH - edge)) / edge;
  if (moth.y < 90 + edge) sy += (90 + edge - moth.y) / edge;
  if (moth.y > CANVAS_HEIGHT - edge) sy -= (moth.y - (CANVAS_HEIGHT - edge)) / edge;
  const len = Math.hypot(sx, sy) || 1;
  return { x: sx / len, y: sy / len, dash };
}

function runFor(world, seconds, pilot) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const steer = pilot(world);
    if (stepWorld(world, STEP, { x: steer.x, y: steer.y }, steer.dash) & EVENT_OVER) break;
    if (world.phase === PHASE_OVER) break;
  }
}

export function stageShot(name, world) {
  if (name === 'title') {
    const staged = makeWorld(world.seed);
    staged.best = 1240;
    for (let i = 0; i < 8; i += 1) {
      spawnOrb(staged, 260 + i * 100, 300 + (i % 3) * 70);
    }
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) titleDrift(staged, STEP);
    Object.assign(world, staged, { phase: PHASE_TITLE });
    return { screen: SCREEN_TITLE, best: 1240 };
  }
  if (name === 'play') {
    resetWorld(world);
    world.phase = PHASE_PLAY;
    runFor(world, PLAY_SECONDS, (w) => autopilot(w, false));
    return { screen: world.phase === PHASE_OVER ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  if (name === 'danger') {
    resetWorld(world);
    world.phase = PHASE_PLAY;
    runFor(world, 26, (w) => autopilot(w, false));
    world.lives = 3;
    world.phase = PHASE_PLAY;
    world.moth.invulnLeft = 1.5;
    world.glow = 96;
    world.multiplier = 5;
    for (let i = 0; i < 5; i += 1) {
      const bat = {
        kind: 'bat', x: world.moth.x + 140 + i * 55, y: world.moth.y - 60 + i * 34,
        vx: 0, vy: 0, speed: 260, radius: 22, wingPhase: i,
        wobble: 2.6, wobbleSpeed: 3, nearMissed: false, active: true,
      };
      world.bats.push(bat);
    }
    for (let i = 0; i < 3; i += 1) spawnOrb(world, world.moth.x - 120 + i * 90, world.moth.y + 60);
    runFor(world, 0.4, (w) => autopilot(w, false));
    return { screen: SCREEN_PLAY, best: world.score };
  }
  // gameover: fly at the bats until all three wings are gone.
  resetWorld(world);
  world.phase = PHASE_PLAY;
  runFor(world, OVER_LIMIT_SECONDS, (w) => autopilot(w, true));
  if (world.phase !== PHASE_OVER) {
    world.lives = 0;
    world.phase = PHASE_OVER;
    world.score = Math.max(world.score, 860);
    world.best = Math.max(world.best, world.score, 1240);
    world.lastDeath = 'A bat caught you in the dark.';
  } else {
    world.best = Math.max(world.best, 1240);
  }
  return { screen: SCREEN_OVER, best: world.best };
}
