// BLOOMHAVEN v3 — the ambient life of the garden: bees that visit ripe
// regrow crops, butterflies drifting over the beds, and the aphids the
// gardener has to chase off with the net. Positions are pure functions of
// the animation clock, so a staged screenshot renders identically every run.

import { makeRng } from './random.js';

export function createCritters(seed) {
  const rng = makeRng(seed ^ 0xbeef);
  const bees = [];
  for (let i = 0; i < 5; i++) {
    bees.push({
      cx: rng.float() * 420 + 60,
      cy: rng.float() * 380 + 140,
      rx: 26 + rng.float() * 46,
      ry: 14 + rng.float() * 26,
      speed: 0.5 + rng.float() * 0.9,
      phase: rng.float() * 6.28,
    });
  }
  const flies = [];
  for (let i = 0; i < 3; i++) {
    flies.push({
      cx: rng.float() * 380 + 80,
      cy: rng.float() * 300 + 130,
      rx: 40 + rng.float() * 70,
      ry: 20 + rng.float() * 40,
      speed: 0.3 + rng.float() * 0.5,
      phase: rng.float() * 6.28,
      color: rng.pick(['#f48fb1', '#ce93d8', '#fff176']),
    });
  }
  return { bees, flies };
}

// Where each critter is at animation time t (frames). Deterministic.
export function critterPositions(critters, t) {
  const bees = critters.bees.map((b) => ({
    x: b.cx + Math.sin(t * 0.02 * b.speed + b.phase) * b.rx,
    y: b.cy + Math.cos(t * 0.03 * b.speed + b.phase) * b.ry,
    wing: Math.sin(t * 0.9 + b.phase) > 0,
  }));
  const flies = critters.flies.map((f) => ({
    x: f.cx + Math.sin(t * 0.012 * f.speed + f.phase) * f.rx,
    y: f.cy + Math.cos(t * 0.017 * f.speed + f.phase) * f.ry,
    color: f.color,
    flap: Math.sin(t * 0.5 + f.phase) > 0,
  }));
  return { bees, flies };
}

