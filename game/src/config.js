'use strict';
/* Sunpatch Garden — tuning constants: crops, seasons, prices, layout.
   One screen, 1280x800. All numbers the rest of the game balances on live here. */

const SUNPATCH = {
  WIDTH: 1280,
  HEIGHT: 800,
  TOP_BAR_H: 64,
  LEFT_X: 10,
  LEFT_W: 220,
  GARDEN_X: 240,
  GARDEN_Y: 74,
  RIGHT_X: 1050,
  RIGHT_W: 220,
  BEDS_COLS: 3,
  BEDS_ROWS: 2,
  PLOTS_PER_BED: 4,
  DAYS_PER_SEASON: 7,
  TOTAL_DAYS: 28,
  START_COINS: 60,
  START_SEEDS: { radish: 3, carrot: 2, tomato: 0, pumpkin: 0, sunflower: 0 },
};

/* Seasons: name, sky tint, growth multiplier for the whole garden, banner colour. */
const SEASONS = [
  { name: 'Spring', tint: '#bfe8a8', soil: '#8a5a33', mult: 1.0, color: '#5da24a', light: '#e8f7d8' },
  { name: 'Summer', tint: '#ffe9a3', soil: '#7d4f2c', mult: 1.15, color: '#e0a100', light: '#fff3c4' },
  { name: 'Autumn', tint: '#f7c98b', soil: '#6f4526', mult: 1.0, color: '#c96a1e', light: '#ffe8c8' },
  { name: 'Winter', tint: '#cfe4f2', soil: '#5f3d24', mult: 0.7, color: '#4a7ba6', light: '#dceefb' },
];

/* Crops: growDays = watered days to reach ready. value = coins per harvest.
   favSeason gives 1.5x growth and +25% sale value in that season. */
const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', key: '1', cost: 5, value: 12, growDays: 3,
    favSeason: 0, favNote: 'loves Spring',
    leaf: '#3f9e3f', stem: '#2f7d2f', fruit: '#e23b4e', fruitDark: '#b02334',
    blurb: 'Fast and cheap. Ready in 3 watered days.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', key: '2', cost: 8, value: 20, growDays: 4,
    favSeason: 2, favNote: 'loves Autumn',
    leaf: '#4caf50', stem: '#388e3c', fruit: '#ff8c1a', fruitDark: '#d96c00',
    blurb: 'Sweet roots. Ready in 4 watered days.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', key: '3', cost: 15, value: 40, growDays: 6,
    favSeason: 1, favNote: 'loves Summer',
    leaf: '#2e8b57', stem: '#1f6b3a', fruit: '#ef2b2b', fruitDark: '#a81e1e',
    blurb: 'Vines heavy with fruit. Ready in 6 days.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', key: '4', cost: 25, value: 75, growDays: 8,
    favSeason: 2, favNote: 'loves Autumn',
    leaf: '#3d8b40', stem: '#2c6e2c', fruit: '#ff7f11', fruitDark: '#c85a00',
    blurb: 'Slow and huge. The big Autumn payout.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', key: '5', cost: 20, value: 60, growDays: 7,
    favSeason: 1, favNote: 'loves Summer',
    leaf: '#4a9e4a', stem: '#3f7d33', fruit: '#ffc400', fruitDark: '#8a5a00',
    blurb: 'Tall golden blooms. Summer gold.',
  },
};
const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin', 'sunflower'];

const WEATHER = {
  sunny: { label: 'Sunny', icon: '☀', chance: 0.68 },
  rainy: { label: 'Rainy', icon: '☂', chance: 0.32 },
};

/* Garden geometry: 6 beds (3 x 2), 4 plots each (2 x 2). */
const BED = { w: 256, h: 348, gapX: 16, gapY: 16, pad: 12 };
const PLOT = { w: 110, h: 140, gap: 8 };

const KEYS = {
  seeds: { Digit1: 'radish', Digit2: 'carrot', Digit3: 'tomato', Digit4: 'pumpkin', Digit5: 'sunflower' },
};
