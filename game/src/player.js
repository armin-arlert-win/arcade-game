// Lantern Moth — the moth itself: movement, flutter-dash and wing beats.
// The moth steers with keys or by chasing the pointer; a dash is a short
// burst of speed with brief invulnerability, then a cooldown.
import { CANVAS_HEIGHT, CANVAS_WIDTH, MOTH } from './config.js';

export function makeMoth() {
  return {
    x: MOTH.startX,
    y: MOTH.startY,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    wingPhase: 0,
    dashTimeLeft: 0,
    dashCooldownLeft: 0,
    invulnLeft: 0,
    dashX: 0,
    dashY: -1,
    trail: [],
  };
}

export function resetMoth(moth) {
  const fresh = makeMoth();
  Object.assign(moth, fresh);
  moth.trail = [];
}

export function mothCanDash(moth) {
  return moth.dashCooldownLeft <= 0 && moth.dashTimeLeft <= 0;
}

export function mothDash(moth, dirX, dirY) {
  if (!mothCanDash(moth)) return false;
  const len = Math.hypot(dirX, dirY) || 1;
  moth.dashX = dirX / len;
  moth.dashY = dirY / len;
  moth.dashTimeLeft = MOTH.dashTime;
  moth.dashCooldownLeft = MOTH.dashCooldown;
  moth.invulnLeft = Math.max(moth.invulnLeft, MOTH.dashInvuln);
  return true;
}

export function stepMoth(moth, dt, steer, slowFactor) {
  const slow = slowFactor ?? 1;
  if (moth.dashTimeLeft > 0) {
    moth.dashTimeLeft -= dt;
    moth.vx = moth.dashX * MOTH.dashSpeed;
    moth.vy = moth.dashY * MOTH.dashSpeed;
  } else {
    moth.vx += steer.x * MOTH.accel * dt * slow;
    moth.vy += steer.y * MOTH.accel * dt * slow;
    const drag = Math.exp(-MOTH.drag * dt);
    moth.vx *= drag;
    moth.vy *= drag;
    const speed = Math.hypot(moth.vx, moth.vy);
    const cap = MOTH.maxSpeed * slow;
    if (speed > cap) {
      moth.vx = (moth.vx / speed) * cap;
      moth.vy = (moth.vy / speed) * cap;
    }
  }
  moth.x += moth.vx * dt;
  moth.y += moth.vy * dt;
  const margin = MOTH.radius;
  moth.x = Math.max(margin, Math.min(CANVAS_WIDTH - margin, moth.x));
  moth.y = Math.max(margin + 46, Math.min(CANVAS_HEIGHT - margin - 8, moth.y));
  const speed = Math.hypot(moth.vx, moth.vy);
  if (speed > 24) moth.angle = Math.atan2(moth.vy, moth.vx);
  moth.wingPhase += dt * (6 + speed / 26);
  if (moth.dashCooldownLeft > 0) moth.dashCooldownLeft -= dt;
  if (moth.invulnLeft > 0) moth.invulnLeft -= dt;
  moth.trail.unshift({ x: moth.x, y: moth.y });
  if (moth.trail.length > 14) moth.trail.pop();
}

export function mothIsInvulnerable(moth) {
  return moth.invulnLeft > 0;
}
