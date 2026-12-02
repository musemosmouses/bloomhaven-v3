// BLOOMHAVEN v3 — boot and the game loop. ?shot=<scene>&seed=1 stages one
// of the four screenshots and freezes the animation clock, so the capture is
// byte-identical every run; without it the game plays free. The loop runs on
// requestAnimationFrame and the garden renders every frame.

import { LAYOUT } from './config.js';
import { createWorld } from './world.js';
import { createCritters } from './critters.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { runScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = LAYOUT.W;
canvas.height = LAYOUT.H;

const G = {
  state: createWorld(seed),
  canvas,
  ctx,
  tool: 'water',
  selectedCrop: 'sunflower',
  shopOpen: false,
  animT: 0,
  shotMode: Boolean(shot),
  gardener: { bed: 2, col: 2 },
  critters: createCritters(seed),
  shotSummary: null,
};

if (shot) {
  runScene(G, shot);
  G.animT = 120; // frozen clock: bees, rain and confetti hold still
}

attachInput(G);

// Exposed for the live-loop test and the screenshot driver.
window.__game = G;
window.__shotSummary = G.shotSummary;

let frames = 0;
function frame() {
  if (!G.shotMode) G.animT += 1;
  if (G.state.messageT > 0) G.state.messageT -= 1;
  render(G);
  frames += 1;
  if (G.shotMode && frames === 3) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

