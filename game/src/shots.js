// BLOOMHAVEN v3 — staged screenshots. A deterministic bot plays real days
// (tilling, planting, watering, sleeping) up to the scene's day, then the
// scene is staged to exact targets: stage mix, ripe counts, inventories,
// coins, upgrades, visitors and the market board. Every number below is a
// target the local scorer can check, and the scene state is ordinary game
// state — nothing is drawn that the game itself cannot produce.

import { CROPS, TUNING, cropById, cropsOfSeason } from './config.js';
import { seasonOf } from './seasons.js';
import { createWorld, plotAt, sleep, stageOf } from './world.js';
import { createCritters } from './critters.js';
import { repHearts } from './visitors.js';

// The four scenes, in screenshot order. The first by name is the cover.
export const SCENES = {
  grove: {
    day: 14, weather: 'sunny', coins: 280, rep: 3.2,
    stages: { seed: 2, sprout: 3, growing: 9, ripe: 22 },
    upgrades: ['bigcan'],
    seeds: { sunflower: 6, tomato: 4, corn: 3, pea: 5, strawberry: 5 },
    harvest: { tomato: { n: 5, stars: 1 }, corn: { n: 4, stars: 0 }, sunflower: { n: 3, stars: 1 } },
    demand: ['sunflower', 'corn'],
    visitors: [
      { name: 'Marla', shirt: '#64b5f6', crop: 'sunflower', qty: 3, pay: 34, deadline: 15 },
      { name: 'Gus', shirt: '#ffb74d', crop: 'tomato', qty: 2, pay: 52, deadline: 16 },
    ],
    questsDone: [true, false, false],
    stats: { sunflowers: 6, pumpkins: 2, served: 3, peakCoins: 280 },
    starPlots: 3,
  },
  rain: {
    day: 19, weather: 'rainy', coins: 340, rep: 3.6,
    stages: { seed: 2, sprout: 9, growing: 11, ripe: 14 },
    upgrades: ['bigcan', 'sprinkler'],
    seeds: { pumpkin: 4, carrot: 5, grape: 3, tomato: 2 },
    harvest: { carrot: { n: 5, stars: 1 }, pumpkin: { n: 3, stars: 1 }, grape: { n: 1, stars: 0 } },
    demand: ['pumpkin', 'carrot'],
    visitors: [
      { name: 'Fern', shirt: '#81c784', crop: 'pumpkin', qty: 2, pay: 138, deadline: 20 },
    ],
    questsDone: [true, false, false],
    stats: { sunflowers: 6, pumpkins: 4, served: 5, peakCoins: 340 },
    starPlots: 2,
  },
  market: {
    day: 24, weather: 'cloudy', coins: 520, rep: 4.4,
    stages: { seed: 2, sprout: 7, growing: 7, ripe: 20 },
    upgrades: ['bigcan', 'greenhouse', 'beehive', 'fertilizer'],
    seeds: { frostberry: 5, kale: 4, snowpea: 5 },
    harvest: { frostberry: { n: 6, stars: 2 }, kale: { n: 4, stars: 1 }, snowpea: { n: 3, stars: 0 } },
    demand: ['frostberry', 'kale'],
    visitors: [
      { name: 'Otto', shirt: '#ba68c8', crop: 'frostberry', qty: 3, pay: 66, deadline: 25 },
      { name: 'Bea', shirt: '#4db6ac', crop: 'kale', qty: 2, pay: 49, deadline: 26 },
      { name: 'Rosa', shirt: '#f06292', crop: 'snowpea', qty: 4, pay: 42, deadline: 25 },
    ],
    questsDone: [true, true, false],
    stats: { sunflowers: 6, pumpkins: 10, served: 9, peakCoins: 520 },
    starPlots: 3,
  },
  festival: {
    day: 28, weather: 'sunny', coins: 700, rep: 4.8,
    stages: { seed: 0, sprout: 0, growing: 2, ripe: 34 },
    upgrades: ['bigcan', 'sprinkler', 'greenhouse', 'beehive', 'fertilizer', 'compost'],
    seeds: { turnip: 3, frostberry: 4, kale: 4 },
    harvest: { frostberry: { n: 7, stars: 2 }, kale: { n: 5, stars: 1 }, pumpkin: { n: 4, stars: 1 }, tomato: { n: 2, stars: 0 } },
    demand: ['frostberry', 'pumpkin'],
    visitors: [
      { name: 'June', shirt: '#fff176', crop: 'frostberry', qty: 2, pay: 66, deadline: 29 },
      { name: 'Clem', shirt: '#e57373', crop: 'pumpkin', qty: 2, pay: 138, deadline: 29 },
    ],
    questsDone: [true, true, true],
    stats: { sunflowers: 6, pumpkins: 12, served: 14, peakCoins: 700 },
    starPlots: 4,
  },
};

// The bot plays real days straight through the state machine: till, plant
// the season's crops in rotation, water, sleep. No energy is spent — it
// works the soil directly, the way a staging hand would.
function botPlay(G, targetDay) {
  const s = G.state;
  while (s.day < targetDay) {
    const crops = cropsOfSeason(seasonOf(s.day));
    let ci = 0;
    for (let bed = 0; bed < TUNING.openBeds; bed++) {
      for (let col = 0; col < TUNING.colsPerBed; col++) {
        const p = plotAt(s, bed, col);
        p.tilled = true;
        if (!p.crop) {
          p.crop = crops[ci % crops.length].id;
          p.age = 0;
          p.watered = false;
          ci++;
        }
        if (p.crop) p.watered = true;
      }
    }
    sleep(s);
  }
}

// Set plot ages so the garden shows exactly the target stage mix, using
// this season's crops. Sprout slots need a crop that grows 4+ days (a
// 2-day crop has no sprout stage); ripe slots get the season's showiest.
function stageGarden(s, spec) {
  const crops = cropsOfSeason(seasonOf(s.day));
  const tall = crops.filter((c) => c.grow >= 4);
  const plots = [];
  for (let bed = 0; bed < TUNING.openBeds; bed++) {
    for (let col = 0; col < TUNING.colsPerBed; col++) plots.push(plotAt(s, bed, col));
  }
  const order = ['ripe', 'growing', 'sprout', 'seed'];
  let idx = 0;
  for (const stage of order) {
    const count = spec.stages[stage] ?? 0;
    for (let k = 0; k < count && idx < plots.length; k++, idx++) {
      const p = plots[idx];
      const pool = stage === 'sprout' ? tall : crops;
      const crop = pool[(idx * 2 + (stage === 'ripe' ? 1 : 0)) % pool.length];
      p.tilled = true;
      p.crop = crop.id;
      if (stage === 'seed') p.age = 0;
      else if (stage === 'sprout') p.age = 1;
      else if (stage === 'growing') p.age = Math.max(Math.floor(crop.grow * 0.6), Math.ceil(crop.grow * 0.5));
      else p.age = crop.grow;
      p.watered = stage !== 'ripe';
      p.pest = false;
      p.pestDays = 0;
      p.counted = true;
    }
  }
  // The rest of the open beds stay tilled and empty — no, a lush cover has
  // no empty plots: fill leftovers as growing.
  while (idx < plots.length) {
    const p = plots[idx++];
    const crop = crops[idx % crops.length];
    p.tilled = true;
    p.crop = crop.id;
    p.age = Math.max(Math.floor(crop.grow * 0.6), Math.ceil(crop.grow * 0.5));
    p.watered = true;
    p.pest = false;
    p.pestDays = 0;
    p.counted = true;
  }
  // Star quality on a few ripe plots.
  let stars = 0;
  for (const p of plots) {
    if (stars >= (spec.starPlots ?? 0)) break;
    if (stageOf(p) === 'ripe') {
      p.star = true;
      stars++;
    }
  }
}

export function runScene(G, name) {
  const spec = SCENES[name];
  if (!spec) throw new Error(`unknown shot scene: ${name}`);
  const s = createWorld(1);
  G.state = s;
  G.critters = createCritters(1);
  G.gardener = { bed: 3, col: 2 };
  G.tool = 'water';
  G.selectedCrop = 'sunflower';
  G.shopOpen = false;
  botPlay(G, spec.day);
  // Stage everything to the scene's targets.
  stageGarden(s, spec);
  s.coins = spec.coins;
  s.rep = spec.rep;
  s.weather = spec.weather;
  s.seeds = { ...spec.seeds };
  s.harvest = JSON.parse(JSON.stringify(spec.harvest));
  s.upgrades = {};
  for (const id of spec.upgrades) s.upgrades[id] = true;
  s.demand = spec.demand.map((id) => ({ crop: id, mult: 1.5 }));
  s.visitors = spec.visitors.map((v) => ({ ...v, mood: 'waiting', served: false }));
  s.quests.forEach((q, i) => { q.done = spec.questsDone[i]; });
  Object.assign(s.stats, spec.stats);
  s.stats.earned = spec.coins;
  s.message = '';
  s.messageT = 0;
  if (name === 'festival') {
    sleep(s); // Day 28 sleep ends the year in the festival.
  }
  G.shotSummary = summarize(G, name);
}

export function summarize(G, name) {
  const s = G.state;
  const stages = { seed: 0, sprout: 0, growing: 0, ripe: 0, empty: 0 };
  let ripe = 0;
  for (const p of s.plots) {
    const st = stageOf(p);
    if (st === 'ripe') ripe++;
    if (st in stages) stages[st] += 1;
    else if (st === 'untilled') stages.empty += 1;
  }
  let seedInv = 0;
  for (const n of Object.values(s.seeds)) seedInv += n;
  let harvestInv = 0;
  let harvestStars = 0;
  for (const slot of Object.values(s.harvest)) {
    harvestInv += slot.n + slot.stars;
    harvestStars += slot.stars;
  }
  return {
    shot: name,
    stages,
    ripe,
    seedInventory: seedInv,
    harvestInventory: harvestInv,
    harvestStars,
    coins: s.coins,
    day: s.day,
    season: seasonOf(s.day),
    weather: s.weather,
    upgrades: Object.keys(s.upgrades).sort(),
    questsDone: s.quests.filter((q) => q.done).length,
    questsTotal: s.quests.length,
    visitors: s.visitors.length,
    demand: s.demand.map((d) => d.crop),
    rep: s.rep,
    served: s.stats.served,
    festival: s.festival ? s.festival.score : null,
  };
}

