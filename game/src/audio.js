// Lantern Moth — all sound is synthesised with WebAudio, no audio files.
// Tiny oscillator blips: pickup pitch climbs with the glow multiplier,
// a low thud marks a hit, a filtered sweep marks a dash, and a short
// arpeggio celebrates a new wave. Audio starts on the first user gesture.
export function makeAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    enabled: true,
  };
  return audio;
}

function ensureContext(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audio.ctx = new Ctx();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.16;
  audio.master.connect(audio.ctx.destination);
  return audio.ctx;
}

export function unlockAudio(audio) {
  ensureContext(audio);
}

function blip(audio, freq, dur, type, vol, slideTo) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted || !audio.enabled) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function playPickup(audio, multiplier) {
  const base = 520 + multiplier * 70;
  blip(audio, base, 0.12, 'sine', 0.5, base * 1.6);
  blip(audio, base * 2, 0.1, 'triangle', 0.18, base * 2.4);
}

export function playHit(audio) {
  blip(audio, 160, 0.28, 'sawtooth', 0.5, 55);
  blip(audio, 90, 0.32, 'square', 0.3, 40);
}

export function playDash(audio) {
  blip(audio, 300, 0.22, 'sine', 0.35, 900);
}

export function playNearMiss(audio) {
  blip(audio, 880, 0.09, 'triangle', 0.3, 1320);
}

export function playWave(audio) {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => blip(audio, freq, 0.16, 'triangle', 0.32), i * 90);
  });
}

export function playGameOver(audio) {
  const notes = [392, 330, 262, 196];
  notes.forEach((freq, i) => {
    setTimeout(() => blip(audio, freq, 0.3, 'triangle', 0.3), i * 160);
  });
}

export function playClick(audio) {
  blip(audio, 700, 0.06, 'sine', 0.3);
}
