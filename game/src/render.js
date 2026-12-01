// Lantern Moth — everything the player sees, drawn on one canvas.
// Night garden: deep indigo sky, twinkling stars, a low moon, lantern
// posts, swaying flowers. The moth glows warm gold; bats are near-black
// with red eyes so the nearest threat always reads first. The HUD is
// always on: score top-centre, wings top-left, wave and multiplier
// top-right, glow meter under the score.
import { CANVAS_HEIGHT, CANVAS_WIDTH, MOTH } from './config.js';
import { glowColour, multiplierForGlow } from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#0b1030');
  sky.addColorStop(0.55, '#141b45');
  sky.addColorStop(1, '#1e2a52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  for (const star of world.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 1.6 + star.tw));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f4ead0';
  ctx.beginPath();
  ctx.arc(1120, 96, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8d9ae';
  ctx.beginPath();
  ctx.arc(1106, 86, 9, 0, Math.PI * 2);
  ctx.arc(1132, 108, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawGarden(ctx, world) {
  ctx.fillStyle = '#0d1f26';
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT - 70);
  for (let x = 0; x <= CANVAS_WIDTH; x += 64) {
    ctx.lineTo(x + 32, CANVAS_HEIGHT - 70 - Math.sin(x * 0.01 + 2) * 14);
    ctx.lineTo(x + 64, CANVAS_HEIGHT - 70);
  }
  ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();
  for (const flower of world.flowers) {
    const sway = Math.sin(world.time * 1.2 + flower.sway) * 4;
    ctx.strokeStyle = '#2c5a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(flower.x, flower.y + 16);
    ctx.quadraticCurveTo(flower.x + sway, flower.y, flower.x + sway, flower.y);
    ctx.stroke();
    ctx.fillStyle = flower.hue;
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(flower.x + sway + Math.cos(a) * 6, flower.y + Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(flower.x + sway, flower.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const postX of [120, 1160]) {
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(postX - 4, 470, 8, 190);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(postX, 462, 16, 0, Math.PI * 2);
    ctx.fill();
    const halo = ctx.createRadialGradient(postX, 462, 4, postX, 462, 90);
    halo.addColorStop(0, 'rgba(255,209,102,0.35)');
    halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(postX, 462, 90, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWebs(ctx, world) {
  for (const web of world.webs) {
    if (!web.active) continue;
    ctx.save();
    ctx.translate(web.x, web.y);
    ctx.strokeStyle = 'rgba(220,230,255,0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * web.radius, Math.sin(a) * web.radius);
      ctx.stroke();
    }
    for (let ring = 1; ring <= 3; ring += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, (web.radius * ring) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawOrbs(ctx, world) {
  for (const orb of world.orbs) {
    if (!orb.active) continue;
    const pulse = 1 + Math.sin(orb.pulse) * 0.18;
    const halo = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, 34 * pulse);
    halo.addColorStop(0, 'rgba(255,233,168,0.85)');
    halo.addColorStop(0.4, 'rgba(255,209,102,0.35)');
    halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(orb.x - 3, orb.y - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoth(ctx, world) {
  const moth = world.moth;
  const glow = world.glow;
  const flicker = Math.sin(world.time * 3) * 0.06 + 1;
  const auraR = 60 + glow * 1.5;
  const aura = ctx.createRadialGradient(moth.x, moth.y, 6, moth.x, moth.y, auraR * flicker);
  aura.addColorStop(0, 'rgba(255,214,120,0.55)');
  aura.addColorStop(0.5, 'rgba(255,190,80,0.18)');
  aura.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(moth.x, moth.y, auraR * flicker, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < moth.trail.length; i += 1) {
    const t = moth.trail[i];
    ctx.globalAlpha = 0.22 * (1 - i / moth.trail.length);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 10 * (1 - i / moth.trail.length), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const blink = moth.invulnLeft > 0 && Math.floor(world.time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  ctx.save();
  ctx.translate(moth.x, moth.y);
  ctx.rotate(moth.angle + Math.PI / 2);
  const flap = Math.sin(moth.wingPhase) * 0.85;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap * 0.55);
    ctx.fillStyle = side < 0 ? '#f7c873' : '#e8a94e';
    ctx.beginPath();
    ctx.ellipse(side * 16, -6, 17, 11, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(side * 20, -10, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2412';
  ctx.beginPath();
  ctx.arc(0, -14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(-2.5, -15, 1.8, 0, Math.PI * 2);
  ctx.arc(2.5, -15, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2412';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3, -19);
  ctx.quadraticCurveTo(-10, -28, -14, -26);
  ctx.moveTo(3, -19);
  ctx.quadraticCurveTo(10, -28, 14, -26);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawBats(ctx, world) {
  for (const bat of world.bats) {
    if (!bat.active) continue;
    const flap = Math.sin(bat.wingPhase) * 0.9;
    const dir = bat.vx >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(bat.x, bat.y);
    ctx.scale(dir, 1);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * flap * 0.5);
      ctx.fillStyle = '#1a1026';
      ctx.beginPath();
      ctx.moveTo(side * 4, 0);
      ctx.quadraticCurveTo(side * 26, -22, side * 40, -4);
      ctx.quadraticCurveTo(side * 28, 2, side * 20, 8);
      ctx.quadraticCurveTo(side * 10, 10, side * 4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#241636';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241636';
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-4, -15);
    ctx.lineTo(0, -7);
    ctx.lineTo(4, -15);
    ctx.lineTo(8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(4, -2, 2.6, 0, Math.PI * 2);
    ctx.arc(10, -2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  for (const popup of world.popups) {
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillStyle = popup.colour;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}

function drawWingIcon(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? '#ffd166' : 'rgba(255,209,102,0.22)';
  ctx.beginPath();
  ctx.ellipse(-5, 0, 8, 5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(5, 0, 8, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#8a5a2b' : 'rgba(255,209,102,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,24,0.55)';
  roundRect(ctx, 0, 0, CANVAS_WIDTH, 64, 0);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText('SCORE', CANVAS_WIDTH / 2, 22);
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.score), CANVAS_WIDTH / 2, 54);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText('WINGS', 24, 24);
  for (let i = 0; i < 3; i += 1) drawWingIcon(ctx, 44 + i * 34, 44, i < world.lives);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, CANVAS_WIDTH - 24, 24);
  const mult = multiplierForGlow(world.glow);
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = mult >= 5 ? '#ff8fb3' : '#ffd166';
  ctx.fillText(`x${mult}`, CANVAS_WIDTH - 24, 52);
  const barX = CANVAS_WIDTH / 2 - 130;
  const barY = 60;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, barX, barY, 260, 8, 4);
  ctx.fill();
  ctx.fillStyle = glowColour(world.glow);
  roundRect(ctx, barX, barY, 260 * (world.glow / 100), 8, 4);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c9d2ff';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText('GLOW — brighter light, bigger points, hungrier bats', CANVAS_WIDTH / 2, 84);
  if (world.combo >= 3) {
    ctx.fillStyle = '#8fd3ff';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`COMBO x${world.combo}`, CANVAS_WIDTH / 2, 104);
  }
  if (world.moth.dashCooldownLeft > 0 && world.phase === PHASE_PLAY) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DASH recharging…', 24, 92);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,24,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('A NIGHT-GARDEN ARCADE GAME', CANVAS_WIDTH / 2, 128);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 8;
  ctx.strokeText('LANTERN MOTH', CANVAS_WIDTH / 2, 228);
  ctx.fillText('LANTERN MOTH', CANVAS_WIDTH / 2, 228);
  ctx.fillStyle = '#c9d2ff';
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillText('Gather the light. Outfly the dark.', CANVAS_WIDTH / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('BRIGHTER GLOW = BIGGER POINTS — AND HUNGRIER BATS', CANVAS_WIDTH / 2, 500);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillText('Move:  WASD / Arrows / Mouse      Dash:  SPACE (brief shield)', CANVAS_WIDTH / 2, 536);
  ctx.fillText('Near-miss a bat for DARE +50  •  Webs slow you and dim your glow', CANVAS_WIDTH / 2, 564);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS SPACE TO PLAY', CANVAS_WIDTH / 2, 624);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText(`BEST  ${world.best}`, CANVAS_WIDTH / 2, 664);
  }
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,24,0.68)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8fb3';
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.fillText('THE LIGHT FADES', CANVAS_WIDTH / 2, 220);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillText(world.lastDeath || 'The night wins this round.', CANVAS_WIDTH / 2, 262);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('FINAL SCORE', CANVAS_WIDTH / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
  ctx.fillText(String(world.score), CANVAS_WIDTH / 2, 408);
  const isBest = world.score > 0 && world.score >= world.best;
  ctx.fillStyle = isBest ? '#ffd166' : '#c9d2ff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText(isBest ? `NEW BEST!  ${world.best}` : `BEST  ${world.best}`, CANVAS_WIDTH / 2, 452);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillText(`Wave ${world.wave}  •  ${world.stats.collected} orbs gathered  •  ${world.stats.nearMisses} dare near-misses`, CANVAS_WIDTH / 2, 496);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', CANVAS_WIDTH / 2, 560);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawFrame(ctx, world, screen) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawSky(ctx, world);
  drawGarden(ctx, world);
  drawWebs(ctx, world);
  drawOrbs(ctx, world);
  drawBats(ctx, world);
  drawMoth(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE || world.phase === PHASE_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_OVER || world.phase === PHASE_OVER) drawGameOver(ctx, world);
}
