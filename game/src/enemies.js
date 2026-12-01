// Lantern Moth — bats and spider webs, the two threats.
// Bats hunt the moth with a wobble; brighter glow makes them faster and
// more numerous. Webs hang in the garden, slow the moth and drain glow.
import { BAT, CANVAS_HEIGHT, CANVAS_WIDTH, WEB } from './config.js';

export function makeBat(rng, wave, glow, side) {
  const fromLeft = side === undefined ? rng.chance(0.5) : side === 'left';
  const speed = (BAT.baseSpeed + wave * BAT.speedPerWave) * (1 + (glow / 100) * BAT.glowSpeed);
  return {
    kind: 'bat',
    x: fromLeft ? -30 : CANVAS_WIDTH + 30,
    y: rng.range(90, CANVAS_HEIGHT - 90),
    vx: 0,
    vy: 0,
    speed,
    radius: BAT.radius,
    wingPhase: rng.range(0, Math.PI * 2),
    wobble: rng.range(1.8, 3.4),
    wobbleSpeed: rng.range(2.2, 3.6),
    nearMissed: false,
    active: true,
  };
}

export function stepBat(bat, dt, mothX, mothY, time) {
  const dx = mothX - bat.x;
  const dy = mothY - bat.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wobble = Math.sin(time * bat.wobbleSpeed + bat.wingPhase) * bat.wobble * 40;
  const tx = dx / dist;
  const ty = dy / dist + (wobble / dist) * 0.4;
  const tlen = Math.hypot(tx, ty) || 1;
  bat.vx = (tx / tlen) * bat.speed;
  bat.vy = (ty / tlen) * bat.speed;
  bat.x += bat.vx * dt;
  bat.y += bat.vy * dt;
  bat.wingPhase += dt * 11;
  if (bat.x < -90 || bat.x > CANVAS_WIDTH + 90 || bat.y < -90 || bat.y > CANVAS_HEIGHT + 90) {
    bat.active = false;
  }
}

export function makeWeb(rng) {
  return {
    kind: 'web',
    x: rng.range(140, CANVAS_WIDTH - 140),
    y: rng.range(150, CANVAS_HEIGHT - 120),
    radius: WEB.radius,
    age: 0,
    active: true,
  };
}

export function stepWeb(web, dt) {
  web.age += dt;
  if (web.age > 14) web.active = false;
}

export function batSpawnInterval(wave) {
  return Math.max(BAT.spawnEveryMin, BAT.spawnEvery - wave * 0.22);
}

export function maxBatsForWave(wave, glow) {
  return Math.min(9, 2 + wave + Math.floor(glow / 34));
}
