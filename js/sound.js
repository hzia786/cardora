// js/sound.js - Lightweight optional sound effects
const sounds = {
  play: null,
  draw: null,
  uno: null,
  win: null,
  turn: null
};

let enabled = true;

export function initSounds() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    // More realistic short sound sequences (still no external files required)
    sounds.play = () => playSequence(ctx, [523, 659], 0.08);
    sounds.draw = () => playSequence(ctx, [330, 392], 0.06);
    sounds.uno = () => playSequence(ctx, [880, 1046, 1318], 0.1);
    sounds.win = () => playSequence(ctx, [523, 659, 784, 1046], 0.15);
    sounds.turn = () => playTone(ctx, 220, 0.04);
    sounds.challenge = () => playSequence(ctx, [440, 349, 523], 0.12);
  } catch (e) {
    console.warn('Audio not available');
  }
}

function playSequence(ctx, freqs, duration) {
  if (!enabled) return;
  freqs.forEach((f, i) => {
    setTimeout(() => playTone(ctx, f, duration), i * (duration * 800));
  });
}

function playTone(ctx, freq, duration) {
  if (!enabled) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function playSound(name) {
  if (enabled && sounds[name]) {
    try { sounds[name](); } catch {}
  }
}

export function setSoundEnabled(val) {
  enabled = !!val;
}

export function isSoundEnabled() {
  return enabled;
}

// Respect reduced motion / user preference
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  enabled = false;
}