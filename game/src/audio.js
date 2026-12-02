// BLOOMHAVEN v3 — synthesized sound effects. No audio files: every sound
// is a few WebAudio oscillators, so the game stays a handful of static files.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  unlock() { ensure(); },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() { return muted; },
  plant() { tone(520, 0.12, 'sine', 0.16, 0, 780); },
  water() {
    tone(900, 0.18, 'sine', 0.10, 0, 300);
    tone(1200, 0.14, 'sine', 0.07, 0.05, 500);
  },
  harvest() {
    tone(660, 0.1, 'triangle', 0.16);
    tone(880, 0.14, 'triangle', 0.16, 0.08);
  },
  star() {
    tone(880, 0.1, 'triangle', 0.16);
    tone(1108, 0.1, 'triangle', 0.16, 0.07);
    tone(1318, 0.18, 'triangle', 0.18, 0.14);
  },
  coin() {
    tone(988, 0.09, 'square', 0.08);
    tone(1319, 0.16, 'square', 0.08, 0.07);
  },
  error() { tone(160, 0.18, 'sawtooth', 0.10, 0, 110); },
  hoe() { tone(220, 0.09, 'triangle', 0.14, 0, 140); },
  net() { tone(700, 0.08, 'sine', 0.12, 0, 1000); },
  sleep() {
    tone(392, 0.3, 'sine', 0.12);
    tone(330, 0.3, 'sine', 0.12, 0.22);
    tone(262, 0.5, 'sine', 0.12, 0.44);
  },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.11));
  },
  serve() {
    tone(784, 0.1, 'triangle', 0.15);
    tone(1047, 0.18, 'triangle', 0.15, 0.08);
  },
};

