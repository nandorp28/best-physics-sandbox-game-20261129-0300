/**
 * sound.js — TUMBLEWORKS tiny synth.
 *
 * One job: short WebAudio blips for place, snap, win and boom. No audio
 * files, no network — every sound is an oscillator shaped in code. Muted
 * until the player first interacts (browser autoplay rule).
 */

export function createSound() {
  const s = { ctx: null, muted: false };
  return s;
}

function ensure(s) {
  if (s.ctx) return s.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    s.ctx = new AC();
  } catch (e) {
    s.ctx = null;
  }
  return s.ctx;
}

function blip(s, freq, dur, type, vol, slideTo) {
  if (s.muted) return;
  const ctx = ensure(s);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function soundPlace(s) { blip(s, 520, 0.07, 'triangle', 0.12, 700); }
export function soundSnap(s) { blip(s, 180, 0.09, 'square', 0.1, 90); }
export function soundErase(s) { blip(s, 300, 0.08, 'sine', 0.1, 140); }
export function soundWin(s) {
  blip(s, 523, 0.14, 'triangle', 0.14);
  setTimeout(() => blip(s, 659, 0.14, 'triangle', 0.14), 120);
  setTimeout(() => blip(s, 784, 0.22, 'triangle', 0.16), 240);
}
export function soundBoom(s) {
  blip(s, 120, 0.5, 'sawtooth', 0.22, 30);
  blip(s, 60, 0.4, 'sine', 0.25, 25);
}
export function soundClick(s) { blip(s, 800, 0.04, 'sine', 0.06); }

export function toggleMute(s) {
  s.muted = !s.muted;
  return s.muted;
}
