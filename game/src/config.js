// BLOOMHAVEN v3 — tuning, crops, seasons, upgrades, layout, visitor names.
// One job: every number the game balances on lives here, so the rest of the
// code reads names instead of magic constants.

export const TUNING = {
  startCoins: 40,
  energyMax: 24,
  yearDays: 28,
  seasonDays: 7,
  beds: 8,
  colsPerBed: 6,
  openBeds: 6, // beds 7-8 are wildflower meadow until Extra Bed is bought
  starChance: 0.10, // a harvest is star quality: double value
  pestPerDay: 2, // aphid plots appearing each morning (seeded pick)
  pestWiltDays: 2, // a pest ignored this long wilts the crop
  repStart: 2.0,
  repMax: 5.0,
  repServeGain: 0.2,
  repMissLoss: 0.3,
  visitorBasePay: 1.6, // premium multiplier on the crop's base price
  visitorRepBonus: 0.05, // extra premium per reputation heart
  demandMult: 1.5, // HOT crop sell multiplier
  demandCount: 2, // HOT crops per day
  priceSwing: 0.10, // daily price fluctuation, plus/minus
};

// season: 0 Spring, 1 Summer, 2 Autumn, 3 Winter — 7 days each.
export const SEASONS = [
  { name: 'Spring', tint: '#7ec850', sky: '#bfe8a8', soil: '#7a5230', grass: '#69b34c' },
  { name: 'Summer', tint: '#f2c94c', sky: '#ffe9a8', soil: '#8a5a33', grass: '#58a83c' },
  { name: 'Autumn', tint: '#e07b39', sky: '#ffd9a0', soil: '#6e4a2c', grass: '#a8893a' },
  { name: 'Winter', tint: '#7fb8d8', sky: '#d8ecf7', soil: '#5d4630', grass: '#7fae8e' },
];

// 12 crops, 3 per season. grow = days to ripe. regrow = fruits again after harvest.
// price = base sell price. seed = seed price. shape drives the drawing.
export const CROPS = [
  { id: 'turnip', name: 'Turnip', season: 0, grow: 2, regrow: false, price: 12, seed: 5, color: '#e8e0f0', fruit: '#f5f0fa', shape: 'root' },
  { id: 'pea', name: 'Pea', season: 0, grow: 3, regrow: true, price: 18, seed: 7, color: '#4caf50', fruit: '#7ed957', shape: 'vine' },
  { id: 'strawberry', name: 'Strawberry', season: 0, grow: 4, regrow: true, price: 26, seed: 10, color: '#e53935', fruit: '#ff5252', shape: 'berry' },
  { id: 'sunflower', name: 'Sunflower', season: 1, grow: 3, regrow: false, price: 20, seed: 8, color: '#fdd835', fruit: '#ffeb3b', shape: 'flower' },
  { id: 'tomato', name: 'Tomato', season: 1, grow: 4, regrow: true, price: 30, seed: 12, color: '#d32f2f', fruit: '#ef5350', shape: 'bush' },
  { id: 'corn', name: 'Corn', season: 1, grow: 5, regrow: false, price: 34, seed: 14, color: '#ffb300', fruit: '#ffd54f', shape: 'stalk' },
  { id: 'carrot', name: 'Carrot', season: 2, grow: 3, regrow: false, price: 22, seed: 9, color: '#fb8c00', fruit: '#ffa726', shape: 'root' },
  { id: 'pumpkin', name: 'Pumpkin', season: 2, grow: 6, regrow: false, price: 80, seed: 30, color: '#ef6c00', fruit: '#ff9800', shape: 'melon' },
  { id: 'grape', name: 'Grape', season: 2, grow: 5, regrow: true, price: 44, seed: 18, color: '#7b1fa2', fruit: '#ab47bc', shape: 'vine' },
  { id: 'kale', name: 'Kale', season: 3, grow: 4, regrow: false, price: 28, seed: 11, color: '#2e7d32', fruit: '#66bb6a', shape: 'leaf' },
  { id: 'frostberry', name: 'Frostberry', season: 3, grow: 5, regrow: true, price: 38, seed: 15, color: '#4fc3f7', fruit: '#81d4fa', shape: 'berry' },
  { id: 'snowpea', name: 'Snowpea', season: 3, grow: 3, regrow: false, price: 24, seed: 10, color: '#aed581', fruit: '#c5e1a5', shape: 'vine' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}
export function cropsOfSeason(season) {
  return CROPS.filter((c) => c.season === season);
}

export const UPGRADES = [
  { id: 'bigcan', name: 'Big Watering Can', cost: 120, desc: 'Water 3 plots with one click' },
  { id: 'widehoe', name: 'Wide Hoe', cost: 100, desc: 'Till 3 plots with one click' },
  { id: 'sprinkler', name: 'Sprinkler', cost: 200, desc: 'Waters one bed every morning' },
  { id: 'extrabed', name: 'Extra Bed', cost: 150, desc: 'Opens 2 meadow beds for planting' },
  { id: 'fertilizer', name: 'Fertilizer Bag', cost: 180, desc: '25% chance of a double harvest' },
  { id: 'greenhouse', name: 'Greenhouse', cost: 250, desc: 'Plant any season crop, any day' },
  { id: 'beehive', name: 'Beehive', cost: 160, desc: 'Bees add +1 yield to regrow crops' },
  { id: 'compost', name: 'Compost Bin', cost: 90, desc: 'Wilted crops feed the soil: +1 growth' },
];

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1' },
  { id: 'seeds', name: 'Seeds', key: '2' },
  { id: 'water', name: 'Watering Can', key: '3' },
  { id: 'net', name: 'Bug Net', key: '4' },
];

// The folks who walk up to the garden gate with an order.
export const VISITOR_NAMES = [
  'Pip', 'Marla', 'Gus', 'Fern', 'Otto', 'Bea',
  'Clem', 'Rosa', 'Ned', 'June', 'Ash', 'Wren',
];
export const VISITOR_SHIRTS = [
  '#e57373', '#64b5f6', '#ffb74d', '#81c784',
  '#ba68c8', '#4db6ac', '#fff176', '#f06292',
];

// Canvas layout, in pixels. The beds are the hero; the right panel holds the
// calendar, the market board and both inventories; visitors queue at the gate
// along the bottom of the garden.
export const LAYOUT = {
  W: 1280,
  H: 720,
  topH: 48,
  ribbonY: 52,
  ribbonH: 24,
  garden: { x: 16, y: 84, w: 856, h: 620 },
  beds: { x: 34, y: 104, plotW: 76, plotH: 60, gapX: 6, gapY: 6, cols: 6, rows: 8 },
  decor: { x: 540, y: 104, w: 316, h: 500 },
  gate: { x: 540, y: 620, w: 316, h: 76 },
  panel: { x: 888, y: 84, w: 376, h: 620 },
};

