// BLOOMHAVEN v3 — the world: garden state, plots, growth, weather, pests,
// the economy's moving parts and the sleep that turns one day into the next.
// Every random choice goes through the world's own seeded rng, so the same
// seed and the same actions always grow the same garden.

import { CROPS, LAYOUT, TUNING, cropById } from './config.js';
import { makeRng } from './random.js';
import { seasonOf } from './seasons.js';
import { harvestValue, rollMarket } from './market.js';
import { expireVisitors, spawnVisitors } from './visitors.js';
import { QUEST_DEFS, questsDone, updateQuests } from './quests.js';

export function createWorld(seed) {
  const plots = [];
  for (let bed = 0; bed < TUNING.beds; bed++) {
    for (let col = 0; col < TUNING.colsPerBed; col++) {
      plots.push({
        bed, col,
        meadow: bed >= TUNING.openBeds, // wildflower meadow until Extra Bed
        tilled: false, crop: null, age: 0,
        watered: false, pest: false, pestDays: 0,
        star: false, boost: false, counted: false,
      });
    }
  }
  const state = {
    seed,
    rng: makeRng(seed),
    day: 1,
    year: 1,
    coins: TUNING.startCoins,
    energy: TUNING.energyMax,
    rep: TUNING.repStart,
    plots,
    seeds: { turnip: 2, pea: 1, sunflower: 1 },
    harvest: {},
    upgrades: {},
    weather: 'sunny',
    demand: [],
    prices: {},
    visitors: [],
    quests: QUEST_DEFS.map((q) => ({ id: q.id, done: false })),
    stats: { harvested: 0, pumpkins: 0, sunflowers: 0, served: 0, earned: 0, peakCoins: TUNING.startCoins },
    festival: null,
    message: '',
    messageT: 0,
  };
  rollMarket(state, state.rng);
  spawnVisitors(state, state.rng);
  return state;
}

export function plotAt(state, bed, col) {
  return state.plots[bed * TUNING.colsPerBed + col];
}

export function plotRect(bed, col) {
  const b = LAYOUT.beds;
  return {
    x: b.x + col * (b.plotW + b.gapX),
    y: b.y + bed * (b.plotH + b.gapY),
    w: b.plotW,
    h: b.plotH,
  };
}

// empty | seed | sprout | growing | ripe — plus 'meadow' for unopened beds.
export function stageOf(plot) {
  if (plot.meadow) return 'meadow';
  if (!plot.crop) return plot.tilled ? 'empty' : 'untilled';
  const crop = cropById(plot.crop);
  if (plot.age >= crop.grow) return 'ripe';
  if (plot.age === 0) return 'seed';
  if (plot.age < crop.grow * 0.5) return 'sprout';
  return 'growing';
}

export function canPlant(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.upgrades.greenhouse) return true;
  return crop.season === seasonOf(state.day);
}

function spendEnergy(state) {
  if (state.energy <= 0) return false;
  state.energy -= 1;
  return true;
}

export function hoePlot(state, bed, col) {
  const p = plotAt(state, bed, col);
  if (!p || p.meadow || p.tilled || p.crop) return 'no';
  if (!spendEnergy(state)) return 'tired';
  p.tilled = true;
  return 'hoed';
}

export function plantPlot(state, bed, col, cropId) {
  const p = plotAt(state, bed, col);
  if (!p || p.meadow || !p.tilled || p.crop) return 'no';
  if (!canPlant(state, cropId)) return 'season';
  if ((state.seeds[cropId] ?? 0) <= 0) return 'noseed';
  if (!spendEnergy(state)) return 'tired';
  state.seeds[cropId] -= 1;
  p.crop = cropId;
  p.age = 0;
  p.watered = false;
  p.pest = false;
  p.pestDays = 0;
  p.star = false;
  p.counted = false;
  return 'planted';
}

export function waterPlot(state, bed, col) {
  const p = plotAt(state, bed, col);
  if (!p || p.meadow || !p.crop) return 'no';
  if (p.watered) return 'wet';
  if (!spendEnergy(state)) return 'tired';
  p.watered = true;
  return 'watered';
}

export function harvestPlot(state, bed, col) {
  const p = plotAt(state, bed, col);
  if (!p || p.meadow || !p.crop) return 'no';
  if (stageOf(p) !== 'ripe') return 'unripe';
  if (!spendEnergy(state)) return 'tired';
  const crop = cropById(p.crop);
  let qty = 1;
  if (state.upgrades.fertilizer && state.rng.chance(0.25)) qty += 1;
  if (crop.regrow && state.upgrades.beehive) qty += 1;
  const star = state.rng.chance(TUNING.starChance);
  const slot = state.harvest[p.crop] ?? { n: 0, stars: 0 };
  if (star) slot.stars += qty;
  else slot.n += qty;
  state.harvest[p.crop] = slot;
  state.stats.harvested += qty;
  if (p.crop === 'pumpkin') state.stats.pumpkins += qty;
  if (crop.regrow) {
    p.age = crop.grow - 1; // fruits again after one watered day
    p.watered = false;
  } else {
    p.crop = null;
    p.age = 0;
    p.watered = false;
  }
  p.star = false;
  return star ? 'star' : 'harvested';
}

export function netPlot(state, bed, col) {
  const p = plotAt(state, bed, col);
  if (!p || p.meadow || !p.pest) return 'no';
  if (!spendEnergy(state)) return 'tired';
  p.pest = false;
  p.pestDays = 0;
  return 'netted';
}

// One click with the active tool. Wide tools hit the plot and its neighbours.
export function useTool(state, tool, bed, col, cropId) {
  const targets = [[bed, col]];
  if (tool === 'water' && state.upgrades.bigcan) {
    targets.push([bed, col - 1], [bed, col + 1]);
  }
  if (tool === 'hoe' && state.upgrades.widehoe) {
    targets.push([bed, col - 1], [bed, col + 1]);
  }
  let result = 'no';
  for (const [b, c] of targets) {
    if (c < 0 || c >= TUNING.colsPerBed) continue;
    let r = 'no';
    if (tool === 'hoe') r = hoePlot(state, b, c);
    else if (tool === 'seeds') r = plantPlot(state, b, c, cropId);
    else if (tool === 'water') r = waterPlot(state, b, c);
    else if (tool === 'net') r = netPlot(state, b, c);
    if (r !== 'no') result = r;
  }
  state.stats.peakCoins = Math.max(state.stats.peakCoins, state.coins);
  updateQuests(state);
  return result;
}

// Roll tomorrow's weather from the seeded rng.
function rollWeather(state) {
  const r = state.rng.float();
  state.weather = r < 0.55 ? 'sunny' : r < 0.8 ? 'rainy' : 'cloudy';
}

// Grow one day: watered (or rained-on) crops age, pests spread and wilt,
// sunflowers reaching ripe count toward their quest.
function growDay(state) {
  const rainy = state.weather === 'rainy';
  for (const p of state.plots) {
    if (p.meadow || !p.crop) continue;
    if (p.pest) {
      p.pestDays += 1;
      if (p.pestDays >= TUNING.pestWiltDays) {
        if (state.upgrades.compost) p.boost = true; // wilt feeds the soil
        p.crop = null;
        p.age = 0;
        p.pest = false;
        p.pestDays = 0;
      }
      continue;
    }
    if (p.watered || rainy) {
      const before = stageOf(p);
      p.age += p.boost ? 2 : 1;
      p.boost = false;
      p.watered = false;
      if (before !== 'ripe' && stageOf(p) === 'ripe' && p.crop === 'sunflower' && !p.counted) {
        p.counted = true;
        state.stats.sunflowers += 1;
      }
    }
  }
}

function spreadPests(state) {
  const planted = state.plots.filter((p) => !p.meadow && p.crop && !p.pest);
  const picks = state.rng.shuffle(planted).slice(0, TUNING.pestPerDay);
  for (const p of picks) {
    p.pest = true;
    p.pestDays = 0;
  }
}

// Sleep: end the day, grow the garden, roll tomorrow. On Day 28 the year
// ends in the harvest festival instead of a new day.
export function sleep(state) {
  if (state.festival) return 'festival';
  expireVisitors(state);
  if (state.day >= TUNING.yearDays) {
    state.festival = {
      score: festivalScore(state),
      coins: state.coins,
      harvest: harvestValue(state),
      quests: questsDone(state),
      served: state.stats.served,
      rep: state.rep,
    };
    updateQuests(state);
    return 'festival';
  }
  state.day += 1;
  state.energy = TUNING.energyMax;
  rollWeather(state);
  rollMarket(state, state.rng);
  if (state.upgrades.sprinkler) {
    for (let col = 0; col < TUNING.colsPerBed; col++) {
      const p = plotAt(state, 0, col);
      if (p.crop) p.watered = true;
    }
  }
  growDay(state);
  spreadPests(state);
  spawnVisitors(state, state.rng);
  state.stats.peakCoins = Math.max(state.stats.peakCoins, state.coins);
  updateQuests(state);
  return 'slept';
}

export function festivalScore(state) {
  return (
    state.coins +
    harvestValue(state) +
    questsDone(state) * 100 +
    state.stats.served * 15 +
    Math.round(state.rep) * 20
  );
}

// Plant a new year: the garden is cleared, the gardener keeps coins,
// upgrades and reputation — the market remembers a good name.
export function newYear(state) {
  state.day = 1;
  state.year += 1;
  state.energy = TUNING.energyMax;
  state.festival = null;
  state.harvest = {};
  state.visitors = [];
  for (const p of state.plots) {
    p.tilled = false;
    p.crop = null;
    p.age = 0;
    p.watered = false;
    p.pest = false;
    p.pestDays = 0;
    p.star = false;
    p.boost = false;
    p.counted = false;
  }
  state.quests = QUEST_DEFS.map((q) => ({ id: q.id, done: false }));
  state.stats.sunflowers = 0;
  state.stats.pumpkins = 0;
  state.stats.served = 0;
  rollWeather(state);
  rollMarket(state, state.rng);
  spawnVisitors(state, state.rng);
  updateQuests(state);
}


