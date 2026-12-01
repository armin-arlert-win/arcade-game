// Lantern Moth — tuning constants for the whole game.
// One place owns every number the other files share, so a balance change
// never has to hunt through the game. Values are in canvas pixels and seconds.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const STEP = 1 / 60;

export const MOTH = {
  radius: 20,
  accel: 2600,
  maxSpeed: 340,
  drag: 4.2,
  dashSpeed: 820,
  dashTime: 0.22,
  dashInvuln: 0.6,
  dashCooldown: 2.4,
  startX: 640,
  startY: 420,
};

export const ORB = {
  radius: 13,
  baseValue: 10,
  glowGain: 9,
  glowDecay: 1.6,
  spawnEvery: 1.15,
  fallSpeed: 34,
  drift: 26,
};

export const BAT = {
  radius: 22,
  baseSpeed: 138,
  speedPerWave: 13,
  glowSpeed: 1.1,
  spawnEvery: 2.6,
  spawnEveryMin: 0.85,
  wobble: 2.6,
};

export const WEB = {
  radius: 52,
  slowFactor: 0.42,
  glowDrain: 14,
  firstWave: 2,
  spawnEvery: 9,
};

export const WAVE = {
  lengthSeconds: 26,
  orbsToAdvance: 14,
  maxBats: 9,
};

export const LIVES_START = 3;
export const NEAR_MISS_RADIUS = 58;
export const NEAR_MISS_BONUS = 50;
export const MULTIPLIER_STEP = 20;
export const MULTIPLIER_MAX = 5;
export const HIT_INVULN = 1.4;
export const COMBO_WINDOW = 4;

export function multiplierForGlow(glow) {
  return Math.min(MULTIPLIER_MAX, 1 + Math.floor(glow / MULTIPLIER_STEP));
}

export function glowColour(glow) {
  const t = Math.max(0, Math.min(1, glow / 100));
  const r = 255;
  const g = Math.round(196 + 59 * t);
  const b = Math.round(90 + 120 * (1 - t));
  return `rgb(${r},${g},${b})`;
}
