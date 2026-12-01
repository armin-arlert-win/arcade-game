// Lantern Moth — entry point: game loop, screen flow and shot staging.
// The loop runs at a fixed 60 Hz step so play feels identical on any
// machine. With ?shot=<name>&seed=<n> in the URL the game instead stages
// one frozen scene for screenshots and draws it once.
import { CANVAS_HEIGHT, CANVAS_WIDTH, STEP } from './config.js';
import { makeInput } from './input.js';
import { makeAudio, playClick, playDash, playGameOver, playHit, playNearMiss, playPickup, playWave, unlockAudio } from './audio.js';
import { EVENT_DASH, EVENT_HIT, EVENT_NEAR_MISS, EVENT_OVER, EVENT_PICKUP, EVENT_WAVE, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, makeWorld, resetWorld, stepWorld, titleDrift } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawFrame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261202');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  const width = Math.floor(CANVAS_WIDTH * scale);
  const height = Math.floor(CANVAS_HEIGHT * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
}

function loadBest() {
  try {
    return Number(window.localStorage.getItem('lantern-moth-best') || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('lantern-moth-best', String(score));
  } catch {
    // Private mode: best score just lives for this session.
  }
}

const input = makeInput(canvas);
const audio = makeAudio();
const world = makeWorld(seed);
world.best = loadBest();
world.moth.x = CANVAS_WIDTH / 2;
world.moth.y = 400;
for (let i = 0; i < 7; i += 1) {
  world.orbs.push({
    x: 300 + i * 110, y: 300 + (i % 2) * 90,
    vy: 20, driftPhase: i, radius: 13, pulse: i, value: 10, active: true,
  });
}

function steerFromInput() {
  const keys = input.axis();
  if (keys.x !== 0 || keys.y !== 0) return keys;
  if (input.pointer.active) {
    const dx = input.pointer.x - world.moth.x;
    const dy = input.pointer.y - world.moth.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) return { x: dx / dist, y: dy / dist };
  }
  return { x: 0, y: 0 };
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) playPickup(audio, world.multiplier);
  if (events & EVENT_HIT) playHit(audio);
  if (events & EVENT_DASH) playDash(audio);
  if (events & EVENT_NEAR_MISS) playNearMiss(audio);
  if (events & EVENT_WAVE) playWave(audio);
  if (events & EVENT_OVER) {
    playGameOver(audio);
    saveBest(world.best);
    if (statusLine) statusLine.textContent = `Game over. Final score ${world.score}, best ${world.best}.`;
  }
}

function startGame() {
  unlockAudio(audio);
  playClick(audio);
  resetWorld(world);
  world.best = Math.max(world.best, loadBest());
  if (statusLine) statusLine.textContent = 'Playing Lantern Moth. Collect orbs, dodge bats.';
}

function frame() {
  const dashKey = input.wasPressed(' ') || input.wasPressed('mouse');
  if (world.phase === PHASE_TITLE) {
    titleDrift(world, STEP);
    if (dashKey || input.wasPressed('enter')) startGame();
  } else if (world.phase === PHASE_PLAY) {
    const events = stepWorld(world, STEP, steerFromInput(), dashKey);
    handleEvents(events);
  } else if (world.phase === PHASE_OVER) {
    world.time += STEP;
    if (input.wasPressed('r') || dashKey) startGame();
  }
  drawFrame(ctx, world, world.phase === PHASE_TITLE ? SCREEN_TITLE : world.phase === PHASE_OVER ? SCREEN_OVER : SCREEN_PLAY);
  input.endFrame();
  requestAnimationFrame(frame);
}

window.__game = world;

if (shotName) {
  fitCanvas();
  const staged = stageShot(shotName, world);
  world.best = Math.max(world.best, staged.best, loadBest());
  drawFrame(ctx, world, staged.screen);
  window.__shotReady = true;
  document.title = `Lantern Moth — ${shotName}`;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  requestAnimationFrame(frame);
}
