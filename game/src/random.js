// BLOOMHAVEN v3 — a tiny seeded RNG. Every random choice in the game flows
// through one of these, so the same seed always grows the same garden.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // float in [0, 1)
    float() { return next(); },
    // integer in [min, max]
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    // true with probability p
    chance(p) { return next() < p; },
    // one element of an array
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    // a shuffled copy of an array (Fisher-Yates)
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}

