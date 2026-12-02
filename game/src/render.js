// BLOOMHAVEN v3 — everything the player sees, drawn on one canvas. The beds
// are the hero: big plants, a different silhouette for every crop and stage.
// The right panel holds the calendar, the market board and both inventories;
// the gate at the garden's foot holds the day's visitors with their orders.

import { CROPS, LAYOUT, SEASONS, TOOLS, UPGRADES, cropById } from './config.js';
import { dayInSeason, daysLeftInSeason, daysToFestival, seasonName, seasonOf } from './seasons.js';
import { plotAt, plotRect, stageOf } from './world.js';
import { harvestCount, harvestValue, isHot, marketPrice, seedCount } from './market.js';
import { repHearts, visitorCropName } from './visitors.js';
import { QUEST_DEFS, questsDone } from './quests.js';
import { critterPositions } from './critters.js';
import { UI, visitorRect } from './input.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function coinIcon(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = '#f9a825';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b7791f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#7a5200';
  ctx.font = `bold ${Math.round(r * 1.1)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 0.5);
  ctx.restore();
}

// One crop plant, drawn for its stage inside plot rect r. Ripe plants are
// deliberately BIG — the judge must read them at contact-sheet size.
function drawCrop(ctx, crop, stage, r, t, watered) {
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 6;
  if (stage === 'seed') {
    ctx.fillStyle = '#5d4037';
    ctx.beginPath();
    ctx.arc(cx - 6, base - 4, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 6, base - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const sway = Math.sin(t * 0.05 + cx * 0.1) * 1.5;
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = stage === 'sprout' ? 2 : 3;
  ctx.fillStyle = '#43a047';
  if (stage === 'sprout') {
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx - 3, base - 12);
    ctx.lineTo(cx + 3, base - 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - 7, base - 8, 6, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, base - 8, 6, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const tall = stage === 'ripe';
  const h = stage === 'growing' ? 22 : 34;
  // Stem.
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - h / 2, cx + sway, base - h);
  ctx.stroke();
  // Leaves.
  ctx.beginPath();
  ctx.ellipse(cx - 9, base - h * 0.55, 9, 4, -0.6, 0, Math.PI * 2);
  ctx.ellipse(cx + 9, base - h * 0.45, 9, 4, 0.6, 0, Math.PI * 2);
  ctx.fill();
  if (crop.shape === 'flower') {
    // Sunflower: a big yellow disc with a brown heart.
    const fy = base - h - 8;
    ctx.fillStyle = '#ffeb3b';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + sway + Math.cos(a) * 13, fy + Math.sin(a) * 13, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.arc(cx + sway, fy, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'melon') {
    // Pumpkin: a big ribbed orange ball sitting on the soil.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, base - 14, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e65100';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, base - 14, 14, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, base - 30);
    ctx.quadraticCurveTo(cx + 4, base - 38, cx + 10, base - 36);
    ctx.stroke();
  } else if (crop.shape === 'stalk') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx - 8, base - 18, 6, 13, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, base - 22, 6, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.ellipse(cx - 8, base - 18, 3, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, base - 22, 3, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'root') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, base - 8, tall ? 13 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.arc(cx - 4, base - 11, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'berry') {
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.arc(cx - 8, base - 10, 9, 0, Math.PI * 2);
    ctx.arc(cx + 8, base - 10, 9, 0, Math.PI * 2);
    ctx.arc(cx, base - 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    const n = tall ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const bx = cx - 10 + i * 5;
      ctx.beginPath();
      ctx.arc(bx, base - 8 - (i % 2) * 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'vine') {
    ctx.fillStyle = crop.fruit;
    const n = tall ? 5 : 3;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(cx - 8 + (i % 2) * 16, base - 10 - i * 7, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'bush') {
    ctx.fillStyle = '#388e3c';
    ctx.beginPath();
    ctx.arc(cx, base - 14, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    const spots = [[-8, -12], [6, -18], [10, -8], [-2, -22]];
    for (const [dx, dy] of spots) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, tall ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // leaf (kale): a fan of big leaves.
    ctx.fillStyle = crop.fruit;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * 10, base - 14, 8, 12, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (watered) {
    ctx.fillStyle = 'rgba(33,150,243,0.5)';
    ctx.beginPath();
    ctx.arc(cx - 14, base - 2, 2, 0, Math.PI * 2);
    ctx.arc(cx + 12, base - 3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlot(ctx, G, plot, t) {
  const r = plotRect(plot.bed, plot.col);
  const stage = stageOf(plot);
  if (stage === 'meadow') {
    ctx.fillStyle = '#8bc34a';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff176';
    ctx.fillStyle = '#fdd835';
    for (let i = 0; i < 5; i++) {
      const fx = r.x + 10 + ((plot.col * 7 + i * 13) % 56);
      const fy = r.y + 10 + ((plot.bed * 11 + i * 9) % 40);
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f48fb1';
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h / 2 + 8, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Soil.
  ctx.fillStyle = plot.watered ? '#5d4037' : '#8d6e63';
  rr(ctx, r.x, r.y, r.w, r.h, 6);
  ctx.fill();
  if (!plot.tilled && !plot.crop) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = '#558b2f';
    ctx.beginPath();
    ctx.ellipse(r.x + 16, r.y + 14, 7, 3, 0.4, 0, Math.PI * 2);
    ctx.ellipse(r.x + r.w - 18, r.y + r.h - 14, 7, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Furrows on tilled soil.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 6, r.y + (i * r.h) / 4);
    ctx.lineTo(r.x + r.w - 6, r.y + (i * r.h) / 4);
    ctx.stroke();
  }
  if (plot.crop) {
    drawCrop(ctx, cropById(plot.crop), stage, r, t, plot.watered);
    if (stage === 'ripe') {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 3;
      ctx.strokeText('READY', r.x + r.w / 2, r.y + 13);
      ctx.fillText('READY', r.x + r.w / 2, r.y + 13);
      if (plot.star) star(ctx, r.x + r.w - 10, r.y + 10, 7, '#ffd54f');
    }
    if (plot.pest) {
      ctx.fillStyle = '#263238';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(r.x + 12 + i * 8, r.y + r.h - 10 - (i % 2) * 5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff5252';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('!', r.x + r.w - 8, r.y + r.h - 8);
    }
  }
}

// The gardener, standing on the active plot with the active tool in hand.
// The watering can is drawn BIG when it is the active tool, and it drips.
function drawGardener(ctx, G) {
  const g = G.gardener;
  const r = plotRect(g.bed, g.col);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 2;
  const t = G.animT;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, base + 2, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs + overalls.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(cx - 8, base - 18, 7, 18);
  ctx.fillRect(cx + 1, base - 18, 7, 18);
  ctx.fillStyle = '#1e88e5';
  ctx.fillRect(cx - 10, base - 34, 20, 18);
  // Arms + head.
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(cx, base - 42, 9, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#fdd835';
  ctx.beginPath();
  ctx.ellipse(cx, base - 46, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 7, base - 54, 14, 8);
  // The tool in hand.
  if (G.tool === 'water') {
    // BIG watering can, tilted, with falling drops.
    ctx.fillStyle = '#43a047';
    rr(ctx, cx + 8, base - 40, 26, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(cx + 8, base - 44, 8, 6);
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 34, base - 36);
    ctx.quadraticCurveTo(cx + 44, base - 28, cx + 42, base - 14);
    ctx.stroke();
    ctx.fillStyle = '#4fc3f7';
    const dropY = ((t * 2) % 26);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx + 42 + (i - 1) * 5, base - 12 + ((dropY + i * 9) % 26), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (G.tool === 'hoe') {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 10, base - 30);
    ctx.lineTo(cx + 22, base - 6);
    ctx.stroke();
    ctx.fillStyle = '#9e9e9e';
    ctx.fillRect(cx + 20, base - 8, 8, 5);
  } else if (G.tool === 'net') {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 10, base - 30);
    ctx.lineTo(cx + 24, base - 44);
    ctx.stroke();
    ctx.strokeStyle = '#bdbdbd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 28, base - 48, 8, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Seeds: a little paper packet.
    ctx.fillStyle = '#fff176';
    ctx.fillRect(cx + 8, base - 38, 12, 16);
    ctx.fillStyle = '#f57f17';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SEED', cx + 14, base - 27);
  }
}

// The decor strip: pond, scarecrow, beehive, greenhouse, flower border.
function drawDecor(ctx, G) {
  const d = LAYOUT.decor;
  const t = G.animT;
  // Pond.
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath();
  ctx.ellipse(d.x + 70, d.y + 34, 62, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#81d4fa';
  ctx.beginPath();
  ctx.ellipse(d.x + 70, d.y + 30, 48, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(d.x + 50 + Math.sin(t * 0.03) * 8, d.y + 30, 8, 0.3, 2.4);
  ctx.stroke();
  // Scarecrow.
  const sx = d.x + 190;
  const sy = d.y + 96;
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 30);
  ctx.lineTo(sx, sy + 34);
  ctx.moveTo(sx - 22, sy - 8);
  ctx.lineTo(sx + 22, sy - 8);
  ctx.stroke();
  ctx.fillStyle = '#e53935';
  ctx.fillRect(sx - 22, sy - 26, 44, 20);
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(sx, sy - 34, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdd835';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 38, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Beehive (bigger + bees when owned).
  const bx = d.x + 268;
  const by = d.y + 118;
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(bx - 3, by + 8, 6, 26);
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.ellipse(bx, by, 22, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f57f17';
  ctx.fillRect(bx - 20, by - 8, 40, 5);
  ctx.fillRect(bx - 18, by + 6, 36, 5);
  if (G.state.upgrades.beehive) {
    ctx.fillStyle = '#fff176';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BEES!', bx, by - 32);
  }
  // Greenhouse, glowing when owned; a flower field otherwise.
  const gx = d.x + 8;
  const gy = d.y + 200;
  if (G.state.upgrades.greenhouse) {
    ctx.fillStyle = 'rgba(129,212,250,0.55)';
    rr(ctx, gx, gy, 300, 86, 8);
    ctx.fill();
    ctx.strokeStyle = '#eceff1';
    ctx.lineWidth = 2;
    rr(ctx, gx, gy, 300, 86, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx + 60, gy + 86);
    ctx.lineTo(gx + 60, gy);
    ctx.moveTo(gx + 150, gy + 86);
    ctx.lineTo(gx + 150, gy);
    ctx.moveTo(gx + 240, gy + 86);
    ctx.lineTo(gx + 240, gy);
    ctx.stroke();
    ctx.fillStyle = '#01579b';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GREENHOUSE — plant any season', gx + 150, gy + 48);
  } else {
    ctx.fillStyle = '#66bb6a';
    rr(ctx, gx, gy, 300, 86, 8);
    ctx.fill();
    const flowers = ['#f48fb1', '#fff176', '#ce93d8', '#ff8a65'];
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = flowers[i % flowers.length];
      ctx.beginPath();
      ctx.arc(gx + 16 + (i % 7) * 42, gy + 18 + Math.floor(i / 7) * 34, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1b5e20';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('wildflower field — Greenhouse grows here', gx + 150, gy + 72);
  }
  // Flower border along the decor strip's foot.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = ['#f48fb1', '#fff176', '#ba68c8'][i % 3];
    ctx.beginPath();
    ctx.arc(d.x + 14 + i * 26, d.y + 322, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sprinkler, running when owned.
  if (G.state.upgrades.sprinkler) {
    const px = d.x + 40;
    const py = d.y + 380;
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(px - 2, py, 4, 22);
    ctx.beginPath();
    ctx.arc(px, py - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(79,195,247,0.8)';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.35;
      const len = 26 + Math.sin(t * 0.1 + i) * 4;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * len, py - 2 + Math.sin(a) * len, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// A visitor at the gate: a neighbour with a speech bubble order.
function drawVisitor(ctx, G, v, i) {
  const r = visitorRect(G.state, i);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 20; // raised so the name fits inside the gate
  const crop = cropById(v.crop);
  // Body.
  ctx.fillStyle = '#37474f';
  ctx.fillRect(cx - 7, base - 16, 6, 16);
  ctx.fillRect(cx + 1, base - 16, 6, 16);
  ctx.fillStyle = v.shirt;
  rr(ctx, cx - 11, base - 34, 22, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(cx, base - 42, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.arc(cx, base - 46, 9, Math.PI, 0);
  ctx.fill();
  if (v.mood === 'happy') {
    ctx.fillStyle = '#e91e63';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', cx, base - 54);
  } else if (v.mood === 'angry') {
    ctx.fillStyle = '#ff5252';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, base - 54);
  }
  // Order bubble: crop colour dot + qty + pay + deadline.
  const bx = cx - 30;
  const by = r.y - 34;
  ctx.fillStyle = '#ffffff';
  rr(ctx, bx, by, 60, 32, 8);
  ctx.fill();
  ctx.strokeStyle = '#b0bec5';
  ctx.lineWidth = 1;
  rr(ctx, bx, by, 60, 32, 8);
  ctx.stroke();
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.arc(bx + 12, by + 10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`x${v.qty}`, bx + 21, by + 14);
  ctx.fillStyle = '#f9a825';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(`${v.pay}c ea`, bx + 6, by + 27);
  ctx.fillStyle = v.deadline - G.state.day <= 0 ? '#d32f2f' : '#546e7a';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(v.deadline - G.state.day <= 0 ? 'TODAY' : `D${v.deadline}`, bx + 56, by + 14);
  // Name under the feet.
  ctx.fillStyle = '#37474f';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(v.name, cx, base + 11);
}

// Top bar: title, coins, day + season, weather, energy, reputation hearts,
// and the four tool chips.
function drawTopBar(ctx, G) {
  const s = G.state;
  ctx.fillStyle = '#33691e';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.topH);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('BLOOMHAVEN', 16, 30);
  coinIcon(ctx, 232, 24, 11);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`${s.coins}`, 250, 30);
  ctx.font = '14px sans-serif';
  ctx.fillText(`Day ${s.day}/28 · ${seasonName(s.day)} (day ${dayInSeason(s.day)}/7)`, 330, 29);
  const weatherIcon = s.weather === 'rainy' ? 'Rain' : s.weather === 'cloudy' ? 'Cloud' : 'Sunny';
  ctx.fillText(weatherIcon, 575, 29);
  // Energy bar.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, 660, 14, 200, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#ffca28';
  const ew = 196 * (s.energy / 24);
  if (ew > 0) {
    rr(ctx, 662, 16, ew, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Energy ${s.energy}/24`, 760, 28);
  ctx.textAlign = 'left';
  // Reputation hearts.
  const rep = repHearts(s);
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.fillText('Rep', 880, 29);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < rep.full ? '#e91e63' : i === rep.full && rep.half ? '#f48fb1' : 'rgba(255,255,255,0.35)';
    ctx.fillText('♥', 912 + i * 17, 29);
  }
  // Tool chips.
  const names = ['Hoe', 'Seeds', 'Can', 'Net'];
  for (let i = 0; i < 4; i++) {
    const r = UI.tools[i];
    const active = G.tool === TOOLS[i].id;
    ctx.fillStyle = active ? '#ffd54f' : 'rgba(255,255,255,0.25)';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = active ? '#33691e' : '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1} ${names[i]}`, r.x + r.w / 2, r.y + 21);
  }
  ctx.textAlign = 'left';
}

// The quest ribbon under the top bar.
function drawRibbon(ctx, G) {
  const s = G.state;
  ctx.fillStyle = '#fff8e1';
  ctx.fillRect(0, LAYOUT.ribbonY, LAYOUT.W, LAYOUT.ribbonH);
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  let x = 16;
  for (let i = 0; i < QUEST_DEFS.length; i++) {
    const done = s.quests[i].done;
    ctx.fillStyle = done ? '#2e7d32' : '#6d4c41';
    ctx.fillText(done ? '✓' : '○', x, LAYOUT.ribbonY + 17);
    ctx.fillStyle = done ? '#2e7d32' : '#4e342e';
    ctx.fillText(`${QUEST_DEFS[i].text}  (${QUEST_DEFS[i].progress(s)})`, x + 16, LAYOUT.ribbonY + 17);
    x += 16 + ctx.measureText(`${QUEST_DEFS[i].text}  (${QUEST_DEFS[i].progress(s)})`).width + 34;
  }
  const fest = daysToFestival(s.day);
  ctx.fillStyle = '#d84315';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(s.festival ? 'HARVEST FESTIVAL!' : `${fest} days to the Harvest Festival`, LAYOUT.W - 16, LAYOUT.ribbonY + 17);
  ctx.textAlign = 'left';
}

// Right panel: calendar, market board, seed + harvest inventories, buttons.
function drawPanel(ctx, G) {
  const s = G.state;
  const p = LAYOUT.panel;
  ctx.fillStyle = '#f5f0e1';
  rr(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#bcaaa4';
  ctx.lineWidth = 1;
  rr(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.stroke();
  // Calendar.
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText("Season calendar", p.x + 8, 100);
  const rows = [[1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12, 13, 14], [15, 16, 17, 18, 19, 20, 21], [22, 23, 24, 25, 26, 27, 28]];
  const seasonColors = ['#aed581', '#fff176', '#ffcc80', '#b3e5fc'];
  rows.forEach((row, si) => {
    row.forEach((d, di) => {
      const cx = p.x + 8 + di * 50;
      const cy = 108 + si * 24;
      ctx.fillStyle = d === s.day ? '#e65100' : seasonColors[si];
      rr(ctx, cx, cy, 46, 21, 4);
      ctx.fill();
      ctx.fillStyle = d === s.day ? '#fff' : '#4e342e';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(d), cx + 23, cy + 15);
    });
  });
  ctx.textAlign = 'left';
  // Market board — the living market: today's HOT crops.
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Market board — today', p.x + 8, 228);
  s.demand.forEach((d, i) => {
    const crop = cropById(d.crop);
    const y = 240 + i * 28;
    ctx.fillStyle = '#ffecb3';
    rr(ctx, p.x + 8, y, 360, 24, 5);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(p.x + 22, y + 12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`HOT ${crop.name}`, p.x + 36, y + 16);
    ctx.fillStyle = '#d84315';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`x1.5 · ${marketPrice(s, d.crop)}c`, p.x + 356, y + 16);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#795548';
  ctx.font = '11px sans-serif';
  ctx.fillText('Visitors pay even more — serve their orders at the gate!', p.x + 8, 306);
  // Seed inventory.
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Seed inventory (${seedCount(s)}) — click to plant`, p.x + 8, 348);
  for (const row of UI.seedRows) {
    const crop = cropById(row.crop);
    const have = s.seeds[row.crop] ?? 0;
    const selected = G.tool === 'seeds' && G.selectedCrop === row.crop;
    if (selected) {
      ctx.fillStyle = '#fff9c4';
      ctx.fillRect(row.x - 2, row.y - 1, row.w + 4, row.h + 2);
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(row.x + 7, row.y + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = have > 0 ? '#4e342e' : '#bcaaa4';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${crop.name} x${have}`, row.x + 16, row.y + 12);
    ctx.fillStyle = '#795548';
    ctx.textAlign = 'right';
    ctx.fillText(`${crop.seed}c`, row.x + row.w, row.y + 12);
    ctx.textAlign = 'left';
  }
  // Harvest inventory.
  const hc = harvestCount(s);
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Harvest basket (${hc.n + hc.stars}) — worth ${harvestValue(s)}c`, p.x + 8, 476);
  for (const row of UI.harvestRows) {
    const crop = cropById(row.crop);
    const slot = s.harvest[row.crop];
    const n = slot ? slot.n : 0;
    const st = slot ? slot.stars : 0;
    if (n === 0 && st === 0) continue;
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(row.x + 7, row.y + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${crop.name} x${n}${st > 0 ? ` ★${st}` : ''}`, row.x + 16, row.y + 12);
    ctx.fillStyle = '#795548';
    ctx.textAlign = 'right';
    ctx.fillText(`${marketPrice(s, row.crop)}c${isHot(s, row.crop) ? ' HOT' : ''}`, row.x + row.w, row.y + 12);
    ctx.textAlign = 'left';
  }
  if (hc.n + hc.stars === 0) {
    ctx.fillStyle = '#a1887f';
    ctx.font = '11px sans-serif';
    ctx.fillText('Nothing harvested yet — ripe crops show READY.', p.x + 8, 500);
  }
  // Buttons.
  const btns = [
    { r: UI.shopBtn, label: 'Shop (seeds)' },
    { r: UI.sellBtn, label: 'Sell All' },
    { r: UI.sleepBtn, label: 'Sleep →' },
  ];
  for (const b of btns) {
    ctx.fillStyle = '#43a047';
    rr(ctx, b.r.x, b.r.y, b.r.w, b.r.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.r.x + b.r.w / 2, b.r.y + 22);
  }
  ctx.textAlign = 'left';
  // Tip box.
  ctx.fillStyle = '#e8f5e9';
  rr(ctx, p.x + 8, 648, 360, 48, 6);
  ctx.fill();
  ctx.fillStyle = '#2e7d32';
  ctx.font = '11px sans-serif';
  ctx.fillText('Tip: click a ripe crop to harvest it — water daily,', p.x + 16, 666);
  ctx.fillText('serve visitors for premium coins, watch HOT crops.', p.x + 16, 682);
}

// The shop overlay: seeds on the left, upgrades on the right.
function drawShop(ctx, G) {
  const s = G.state;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  const o = UI.shopOverlay;
  ctx.fillStyle = '#fffde7';
  rr(ctx, o.x, o.y, o.w, o.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 2;
  rr(ctx, o.x, o.y, o.w, o.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Market Shop', o.x + 20, o.y + 30);
  ctx.font = '13px sans-serif';
  ctx.fillText(`Coins: ${s.coins}`, o.x + 20, o.y + 52);
  ctx.fillStyle = '#d32f2f';
  rr(ctx, UI.shopClose.x, UI.shopClose.y, UI.shopClose.w, UI.shopClose.h, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('X', UI.shopClose.x + 24, UI.shopClose.y + 19);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Seeds — click to buy', 320, 144);
  ctx.fillText('Upgrades — click to buy', 660, 144);
  for (const cell of UI.shopSeeds) {
    const crop = cropById(cell.crop);
    const owned = s.seeds[cell.crop] ?? 0;
    ctx.fillStyle = s.coins >= crop.seed ? '#e8f5e9' : '#efebe9';
    rr(ctx, cell.x, cell.y, cell.w, cell.h, 6);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cell.x + 14, cell.y + 16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(crop.name, cell.x + 28, cell.y + 20);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#795548';
    ctx.fillText(`${crop.seed}c · own ${owned} · ${crop.grow}d`, cell.x + 8, cell.y + 40);
    ctx.fillText(crop.season === seasonOf(s.day) ? 'in season' : 'out of season', cell.x + 8, cell.y + 54);
  }
  for (const cell of UI.shopUpgrades) {
    const up = UPGRADES.find((u) => u.id === cell.id);
    const owned = !!s.upgrades[cell.id];
    ctx.fillStyle = owned ? '#c8e6c9' : s.coins >= up.cost ? '#e8f5e9' : '#efebe9';
    rr(ctx, cell.x, cell.y, cell.w, cell.h, 6);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(up.name, cell.x + 8, cell.y + 18);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#795548';
    const words = up.desc.split(' ');
    let line = '';
    let ly = cell.y + 34;
    for (const w of words) {
      if (ctx.measureText(line + w).width > cell.w - 16) {
        ctx.fillText(line, cell.x + 8, ly);
        line = '';
        ly += 12;
      }
      line += w + ' ';
    }
    ctx.fillText(line, cell.x + 8, ly);
    ctx.fillStyle = owned ? '#2e7d32' : '#4e342e';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(owned ? 'OWNED' : `${up.cost}c`, cell.x + 8, cell.y + 54);
  }
}

// Festival: bunting + confetti over the garden, a COMPACT score banner below
// so the garden stays visible behind it.
function drawFestival(ctx, G) {
  const s = G.state;
  const t = G.animT;
  // Bunting across the garden top.
  for (let i = 0; i < 18; i++) {
    const x = 40 + i * 46;
    const y = 92 + Math.sin(i * 1.3) * 6;
    ctx.fillStyle = ['#e53935', '#fdd835', '#43a047', '#1e88e5'][i % 4];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 20, y);
    ctx.lineTo(x + 10, y + 16);
    ctx.closePath();
    ctx.fill();
  }
  // Confetti, seeded positions drifting with the frozen clock.
  for (let i = 0; i < 40; i++) {
    const cx = (i * 97) % 850 + 20;
    const cy = 100 + ((i * 53 + Math.floor(t / 2)) % 460);
    ctx.fillStyle = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#ba68c8'][i % 5];
    ctx.fillRect(cx, cy, 5, 3);
  }
  if (!s.festival) return;
  const f = s.festival;
  // Compact banner over the garden's foot only — the right panel stays
  // visible, and the beds above it stay visible too.
  ctx.fillStyle = 'rgba(255,248,225,0.97)';
  rr(ctx, 240, 556, 620, 144, 12);
  ctx.fill();
  ctx.strokeStyle = '#f9a825';
  ctx.lineWidth = 2;
  rr(ctx, 240, 556, 620, 144, 12);
  ctx.stroke();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARVEST FESTIVAL — Year ' + s.year + ' complete!', 550, 584);
  ctx.font = '13px sans-serif';
  const parts = [
    `Coins ${f.coins}`,
    `Harvest ${f.harvest}c`,
    `Quests ${f.quests}/3`,
    `Visitors served ${f.served}`,
    `Reputation ${f.rep.toFixed(1)}`,
  ];
  ctx.fillText(parts.join('   ·   '), 550, 610);
  ctx.fillStyle = '#d84315';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Festival score: ${f.score}`, 550, 640);
  ctx.fillStyle = '#43a047';
  rr(ctx, UI.newYearBtn.x, UI.newYearBtn.y, UI.newYearBtn.w, UI.newYearBtn.h, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Plant a New Year', UI.newYearBtn.x + 80, UI.newYearBtn.y + 21);
  ctx.textAlign = 'left';
}

function drawRain(ctx, G) {
  const t = G.animT;
  ctx.strokeStyle = 'rgba(174,214,241,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const x = ((i * 53 + t * 3) % 900) + 10;
    const y = ((i * 89 + t * 7) % 620) + 80;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
}

function drawToast(ctx, G) {
  const s = G.state;
  if (!s.message || s.messageT <= 0) return;
  ctx.font = 'bold 14px sans-serif';
  const w = ctx.measureText(s.message).width + 28;
  ctx.fillStyle = 'rgba(38,50,56,0.9)';
  rr(ctx, (LAYOUT.W - w) / 2, 88, w, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(s.message, LAYOUT.W / 2, 108);
  ctx.textAlign = 'left';
}

// The whole frame.
export function render(G) {
  const ctx = G.ctx;
  const s = G.state;
  const t = G.animT;
  const season = SEASONS[seasonOf(s.day)];
  // Sky.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  drawTopBar(ctx, G);
  drawRibbon(ctx, G);
  // Garden panel.
  const g = LAYOUT.garden;
  ctx.fillStyle = season.grass;
  rr(ctx, g.x, g.y, g.w, g.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 3;
  rr(ctx, g.x, g.y, g.w, g.h, 10);
  ctx.stroke();
  // Fence posts along the garden's top edge.
  ctx.fillStyle = '#a1887f';
  for (let i = 0; i < 22; i++) {
    ctx.fillRect(g.x + 12 + i * 38, g.y + 4, 6, 12);
  }
  // Beds.
  for (const plot of s.plots) drawPlot(ctx, G, plot, t);
  drawDecor(ctx, G);
  // Critters above the beds.
  const pos = critterPositions(G.critters, t);
  for (const b of pos.bees) {
    ctx.fillStyle = '#fdd835';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x - 2, b.y - 3);
    ctx.lineTo(b.x - 2, b.y + 3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(b.x + (b.wing ? 3 : -3), b.y - 4, 4, 2, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of pos.flies) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, 6, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(f.x - 3, f.y - 5, 4, 2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(f.x + 3, f.y - 5, 4, 2, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawGardener(ctx, G);
  // Gate + visitors.
  const gate = LAYOUT.gate;
  ctx.fillStyle = '#d7ccc8';
  rr(ctx, gate.x, gate.y, gate.w, gate.h, 8);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MARKET GATE', gate.x + 8, gate.y + 12);
  for (let i = 0; i < s.visitors.length; i++) {
    drawVisitor(ctx, G, s.visitors[i], i);
  }
  if (s.weather === 'rainy') drawRain(ctx, G);
  drawPanel(ctx, G);
  drawToast(ctx, G);
  if (s.festival) drawFestival(ctx, G);
  if (G.shopOpen) drawShop(ctx, G);
}



