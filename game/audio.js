// audio.js — all sound is synthesized with WebAudio; no audio files are shipped.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ensureCtx();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol || 0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playClick() {
  tone(660, 0.07, 'square', 0.04);
}

export function playScan() {
  tone(880, 0.35, 'sine', 0.09, 1320);
}

export function playPickup() {
  tone(523, 0.12, 'triangle', 0.1);
  setTimeout(() => tone(784, 0.16, 'triangle', 0.1), 90);
  setTimeout(() => tone(1046, 0.22, 'triangle', 0.08), 180);
}

export function playAlarm() {
  tone(220, 0.25, 'sawtooth', 0.07, 160);
}

export function playThrust() {
  tone(90, 0.12, 'sawtooth', 0.025, 70);
}

export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.1), i * 130));
}

export function playLose() {
  [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sawtooth', 0.06), i * 160));
}
