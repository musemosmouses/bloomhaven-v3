// BLOOMHAVEN v3 — the shop, the daily prices and the living market board.
// Each morning the market picks HOT crops (seeded, in-season first): they
// sell for 1.5x. Prices also wobble +-10% a day. Visitors pay a premium
// above even the HOT price, so serving an order beats selling in bulk.

import { CROPS, TUNING, UPGRADES, cropById, cropsOfSeason } from './config.js';
import { seasonOf } from './seasons.js';

// Roll the day's market: a price multiplier per crop and the HOT list.
export function rollMarket(state, rng) {
  state.prices = {};
  for (const c of CROPS) {
    state.prices[c.id] = 1 + (rng.float() - 0.5) * 2 * TUNING.priceSwing;
  }
  const inSeason = cropsOfSeason(seasonOf(state.day));
  const outSeason = CROPS.filter((c) => c.season !== seasonOf(state.day));
  const hot = [];
  const shuffledIn = rng.shuffle(inSeason);
  const shuffledOut = rng.shuffle(outSeason);
  while (hot.length < TUNING.demandCount && shuffledIn.length > 0) {
    hot.push(shuffledIn.pop().id);
  }
  while (hot.length < TUNING.demandCount && shuffledOut.length > 0) {
    hot.push(shuffledOut.pop().id);
  }
  state.demand = hot.map((id) => ({ crop: id, mult: TUNING.demandMult }));
}

export function isHot(state, cropId) {
  return state.demand.some((d) => d.crop === cropId);
}

// What one harvested crop sells for right now (before star doubling).
export function marketPrice(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return 0;
  let price = crop.price * (state.prices[cropId] ?? 1);
  if (isHot(state, cropId)) price *= TUNING.demandMult;
  return Math.max(1, Math.round(price));
}

// Sell everything in the harvest basket at today's prices.
export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const [id, slot] of Object.entries(state.harvest)) {
    const price = marketPrice(state, id);
    total += slot.n * price + slot.stars * price; // a star crop is worth double
    count += slot.n + slot.stars;
  }
  if (count === 0) return { total: 0, count: 0 };
  state.harvest = {};
  state.coins += total;
  state.stats.earned += total;
  return { total, count };
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seed) return false;
  state.coins -= crop.seed;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return true;
}

export function buyUpgrade(state, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up || state.upgrades[upgradeId]) return false;
  if (state.coins < up.cost) return false;
  state.coins -= up.cost;
  state.upgrades[upgradeId] = true;
  return true;
}

export function harvestCount(state) {
  let n = 0;
  let stars = 0;
  for (const slot of Object.values(state.harvest)) {
    n += slot.n;
    stars += slot.stars;
  }
  return { n, stars };
}

export function seedCount(state) {
  return Object.values(state.seeds).reduce((a, b) => a + b, 0);
}

export function harvestValue(state) {
  let total = 0;
  for (const [id, slot] of Object.entries(state.harvest)) {
    const price = marketPrice(state, id);
    total += slot.n * price + slot.stars * price;
  }
  return total;
}

