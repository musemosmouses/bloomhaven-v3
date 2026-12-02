// BLOOMHAVEN v3 — market-day visitors. Every morning a few neighbours walk
// up to the garden gate with an order: a crop, a quantity, a premium price
// and a deadline. Serve them from the harvest basket for premium coins and
// reputation; let an order lapse and they leave unhappy and reputation falls.
// Reputation brings more visitors, so a good gardener's gate gets busy.

import { CROPS, TUNING, VISITOR_NAMES, VISITOR_SHIRTS, cropById, cropsOfSeason } from './config.js';
import { seasonOf } from './seasons.js';

// How many visitors arrive today: 2 base, +1 at 3 hearts, +1 at 4.5 hearts.
export function visitorsToday(state) {
  let n = 2;
  if (state.rep >= 3) n += 1;
  if (state.rep >= 4.5) n += 1;
  return n;
}

// Spawn today's visitors, seeded. Orders favour in-season crops (the garden
// can actually grow them) but sometimes ask for anything — the greenhouse
// upgrade exists for exactly that.
export function spawnVisitors(state, rng) {
  const count = visitorsToday(state);
  const names = rng.shuffle(VISITOR_NAMES);
  const inSeason = cropsOfSeason(seasonOf(state.day));
  const all = CROPS;
  state.visitors = [];
  for (let i = 0; i < count; i++) {
    const pool = rng.chance(0.75) ? inSeason : all;
    const crop = rng.pick(pool);
    const qty = rng.int(2, 4);
    const premium = TUNING.visitorBasePay + state.rep * TUNING.visitorRepBonus;
    const pay = Math.max(1, Math.round(crop.price * premium));
    state.visitors.push({
      name: names[i % names.length],
      shirt: VISITOR_SHIRTS[(state.day + i * 3) % VISITOR_SHIRTS.length],
      crop: crop.id,
      qty,
      pay, // coins per unit
      deadline: state.day + rng.int(1, 2),
      mood: 'waiting', // waiting | happy | angry
      served: false,
    });
  }
}

// Serve visitor i from the harvest basket. Returns the coins earned, or 0
// when the basket is short (the visitor waits — no penalty for a wrong tap).
export function serveVisitor(state, i) {
  const v = state.visitors[i];
  if (!v || v.served || v.mood !== 'waiting') return 0;
  const slot = state.harvest[v.crop];
  const have = slot ? slot.n + slot.stars : 0;
  if (have < v.qty) return 0;
  // Spend plain crops first, star crops last.
  let need = v.qty;
  const plain = Math.min(slot.n, need);
  slot.n -= plain;
  need -= plain;
  if (need > 0) slot.stars -= need;
  if (slot.n === 0 && slot.stars === 0) delete state.harvest[v.crop];
  const earned = v.qty * v.pay;
  state.coins += earned;
  state.stats.earned += earned;
  state.stats.served += 1;
  state.rep = Math.min(TUNING.repMax, state.rep + TUNING.repServeGain);
  v.served = true;
  v.mood = 'happy';
  return earned;
}

// At the end of a day, unserved visitors whose deadline passed leave angry.
export function expireVisitors(state) {
  for (const v of state.visitors) {
    if (!v.served && v.mood === 'waiting' && state.day > v.deadline) {
      v.mood = 'angry';
      state.rep = Math.max(0, state.rep - TUNING.repMissLoss);
    }
  }
  // The gate clears overnight: happy and angry visitors walk home.
  state.visitors = state.visitors.filter((v) => v.mood === 'waiting');
}

// Whole hearts to draw in the HUD (reputation is a float, show floor + half).
export function repHearts(state) {
  const full = Math.floor(state.rep);
  const half = state.rep - full >= 0.5;
  return { full, half, max: 5 };
}

export function visitorCropName(v) {
  const c = cropById(v.crop);
  return c ? c.name : v.crop;
}

