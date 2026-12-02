// BLOOMHAVEN v3 — mouse and keyboard. Clicks land on plots, visitors at
// the gate, the shop, or the panel buttons; the keyboard moves the gardener
// and works the tools. All hit rectangles live here as the single source of
// truth — render.js draws exactly these rects, so a click never misses what
// the player sees.

import { CROPS, LAYOUT, TUNING, UPGRADES } from './config.js';
import { harvestPlot, netPlot, newYear, plotAt, sleep, stageOf, useTool } from './world.js';
import { buySeed, buyUpgrade, sellAll } from './market.js';
import { serveVisitor } from './visitors.js';
import { sfx } from './audio.js';

// Every clickable rectangle, computed once from the layout.
export const UI = {
  tools: [0, 1, 2, 3].map((i) => ({ x: 1000 + i * 66, y: 8, w: 62, h: 32 })),
  shopBtn: { x: 896, y: 604, w: 118, h: 34 },
  sellBtn: { x: 1022, y: 604, w: 118, h: 34 },
  sleepBtn: { x: 1148, y: 604, w: 108, h: 34 },
  newYearBtn: { x: 470, y: 656, w: 160, h: 32 },
  shopOverlay: { x: 300, y: 100, w: 680, h: 520 },
  shopClose: { x: 920, y: 112, w: 48, h: 28 },
  // Seed inventory rows in the right panel: 2 columns x 6 rows.
  seedRows: CROPS.map((c, i) => ({
    crop: c.id,
    x: 896 + (i % 2) * 184,
    y: 356 + Math.floor(i / 2) * 18,
    w: 180,
    h: 17,
  })),
  // Harvest rows mirror the seed rows, lower down.
  harvestRows: CROPS.map((c, i) => ({
    crop: c.id,
    x: 896 + (i % 2) * 184,
    y: 484 + Math.floor(i / 2) * 18,
    w: 180,
    h: 17,
  })),
  // Shop overlay cells: seeds left (2 cols x 6 rows), upgrades right.
  shopSeeds: CROPS.map((c, i) => ({
    crop: c.id,
    x: 320 + (i % 2) * 158,
    y: 150 + Math.floor(i / 2) * 66,
    w: 150,
    h: 60,
  })),
  shopUpgrades: UPGRADES.map((u, i) => ({
    id: u.id,
    x: 660 + (i % 2) * 158,
    y: 150 + Math.floor(i / 2) * 66,
    w: 150,
    h: 60,
  })),
};

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function plotFromPoint(x, y) {
  const b = LAYOUT.beds;
  if (x < b.x || y < b.y) return null;
  const col = Math.floor((x - b.x) / (b.plotW + b.gapX));
  const bed = Math.floor((y - b.y) / (b.plotH + b.gapY));
  if (col < 0 || col >= b.cols || bed < 0 || bed >= b.rows) return null;
  const px = b.x + col * (b.plotW + b.gapX);
  const py = b.y + bed * (b.plotH + b.gapY);
  if (x > px + b.plotW || y > py + b.plotH) return null;
  return { bed, col };
}

// Visitor i stands at the gate; its hit box covers the figure + bubble.
// Slots start after the gate's label, so the label never sits under a head.
export function visitorRect(state, i) {
  const gate = LAYOUT.gate;
  const n = Math.max(1, state.visitors.length);
  const x0 = gate.x + 96;
  const slotW = (gate.w - 96) / n;
  const x = x0 + i * slotW + slotW / 2 - 32;
  return { x, y: gate.y + 2, w: 64, h: 74 };
}

function say(G, text) {
  G.state.message = text;
  G.state.messageT = 200;
}

const RESULT_SOUND = {
  hoed: 'hoe', planted: 'plant', watered: 'water',
  harvested: 'harvest', star: 'star', netted: 'net',
};

export function attachInput(G) {
  const canvas = G.canvas;
  const state = G.state;

  function actOnPlot(bed, col) {
    const plot = plotAt(state, bed, col);
    if (!plot || plot.meadow) {
      say(G, 'That bed is wildflower meadow — buy the Extra Bed to plant it.');
      return;
    }
    G.gardener.bed = bed;
    G.gardener.col = col;
    // A ripe crop is harvested by clicking it, whatever tool is in hand
    // (unless the net is out and the plot has aphids — then the net wins).
    if (plot.crop && stageOf(plot) === 'ripe' && !(plot.pest && G.tool === 'net')) {
      const r = harvestPlot(state, bed, col);
      if (r === 'harvested') { sfx.harvest(); say(G, 'Harvested!'); }
      else if (r === 'star') { sfx.star(); say(G, 'Star harvest — worth double!'); }
      else if (r === 'tired') { say(G, 'Out of energy — sleep to start a new day.'); sfx.error(); }
      return;
    }
    const r = useTool(state, G.tool, bed, col, G.selectedCrop);
    const sound = RESULT_SOUND[r];
    if (sound) sfx[sound]();
    else if (r === 'tired') { say(G, 'Out of energy — sleep to start a new day.'); sfx.error(); }
    else if (r === 'season') { say(G, 'Out of season! The Greenhouse lets you plant anything.'); sfx.error(); }
    else if (r === 'noseed') { say(G, 'No seeds — buy some at the Shop.'); sfx.error(); }
    else if (r === 'unripe') { say(G, 'Not ripe yet — water it and wait a day.'); sfx.error(); }
    else if (r === 'wet') { say(G, 'Already watered today.'); sfx.error(); }
  }

  function clickShop(x, y) {
    if (inside(UI.shopClose, x, y)) {
      G.shopOpen = false;
      return;
    }
    for (const cell of UI.shopSeeds) {
      if (inside(cell, x, y)) {
        if (buySeed(state, cell.crop)) { sfx.coin(); say(G, `Bought ${cell.crop} seeds.`); }
        else { sfx.error(); say(G, 'Not enough coins for those seeds.'); }
        return;
      }
    }
    for (const cell of UI.shopUpgrades) {
      if (inside(cell, x, y)) {
        if (buyUpgrade(state, cell.id)) { sfx.coin(); say(G, `Bought ${cell.id}!`); }
        else { sfx.error(); say(G, 'Already owned, or not enough coins.'); }
        return;
      }
    }
  }

  canvas.addEventListener('click', (ev) => {
    sfx.unlock();
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * LAYOUT.W;
    const y = ((ev.clientY - rect.top) / rect.height) * LAYOUT.H;
    if (G.shopOpen) {
      clickShop(x, y);
      return;
    }
    // Festival banner button.
    if (state.festival && inside(UI.newYearBtn, x, y)) {
      newYear(state);
      sfx.fanfare();
      say(G, `Year ${state.year} — a fresh garden!`);
      return;
    }
    // Tool chips in the top bar.
    for (let i = 0; i < 4; i++) {
      if (inside(UI.tools[i], x, y)) {
        G.tool = ['hoe', 'seeds', 'water', 'net'][i];
        return;
      }
    }
    // Panel buttons.
    if (inside(UI.shopBtn, x, y)) { G.shopOpen = true; return; }
    if (inside(UI.sellBtn, x, y)) {
      const r = sellAll(state);
      if (r.count > 0) { sfx.coin(); say(G, `Sold ${r.count} crops for ${r.total} coins!`); }
      else { sfx.error(); say(G, 'Nothing to sell yet — harvest something first.'); }
      return;
    }
    if (inside(UI.sleepBtn, x, y)) {
      const r = sleep(state);
      if (r === 'festival') sfx.fanfare();
      else sfx.sleep();
      return;
    }
    // Seed inventory: pick which seed to plant.
    for (const row of UI.seedRows) {
      if (inside(row, x, y) && (state.seeds[row.crop] ?? 0) > 0) {
        G.selectedCrop = row.crop;
        G.tool = 'seeds';
        return;
      }
    }
    // Visitors at the gate: click to serve their order.
    for (let i = 0; i < state.visitors.length; i++) {
      if (inside(visitorRect(state, i), x, y)) {
        const earned = serveVisitor(state, i);
        if (earned > 0) { sfx.serve(); say(G, `Served ${state.visitors[i].name} — earned ${earned} coins!`); }
        else { sfx.error(); say(G, 'Not enough of that crop in the harvest basket.'); }
        return;
      }
    }
    // The garden itself.
    const plot = plotFromPoint(x, y);
    if (plot) actOnPlot(plot.bed, plot.col);
  });

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'm') { sfx.toggleMute(); return; }
    if (k === 'escape') { G.shopOpen = false; return; }
    if (k >= '1' && k <= '4') {
      G.tool = ['hoe', 'seeds', 'water', 'net'][Number(k) - 1];
      return;
    }
    if (k === 's') {
      const r = sleep(state);
      if (r === 'festival') sfx.fanfare();
      else sfx.sleep();
      return;
    }
    const g = G.gardener;
    const maxBed = state.upgrades.extrabed ? TUNING.beds - 1 : TUNING.openBeds - 1;
    if (k === 'arrowup' || k === 'w') g.bed = Math.max(0, g.bed - 1);
    else if (k === 'arrowdown' || k === 's') g.bed = Math.min(maxBed, g.bed + 1);
    else if (k === 'arrowleft' || k === 'a') g.col = Math.max(0, g.col - 1);
    else if (k === 'arrowright' || k === 'd') g.col = Math.min(TUNING.colsPerBed - 1, g.col + 1);
    else if (k === ' ') {
      ev.preventDefault();
      actOnPlot(g.bed, g.col);
    }
  });
}

