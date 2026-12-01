'use strict';
/* Sunpatch Garden — crop definitions and growth stages.
   Stages: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready to harvest.
   Every crop is visually distinct at every stage: own palette + own shape. */

const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];
const STAGE_FRACTIONS = [0, 0.25, 0.5, 0.75, 1.0];

/* Growth progress 0..1 -> stage index. */
function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.75) return 3;
  if (progress >= 0.5) return 2;
  if (progress >= 0.2) return 1;
  return 0;
}

/* Daily growth for one watered plot, given the season. Favourite season grows faster. */
function dailyGrowth(cropId, seasonIndex) {
  const crop = CROPS[cropId];
  const base = 1 / crop.growDays;
  const fav = crop.favSeason === seasonIndex ? 1.5 : 1;
  return base * fav * SEASONS[seasonIndex].mult;
}

/* Coins one harvested crop sells for (favourite-season bonus included). */
function saleValue(cropId, seasonIndex) {
  const crop = CROPS[cropId];
  const bonus = crop.favSeason === seasonIndex ? 1.25 : 1;
  return Math.round(crop.value * bonus);
}

/* How a crop looks at a stage, as drawing instructions for render.js.
   Returns {kind, size, colour} — render.js draws the matching silhouette. */
function cropLook(cropId, stage) {
  const c = CROPS[cropId];
  switch (cropId) {
    case 'radish':
      return [
        { kind: 'dot', size: 5 },
        { kind: 'sprout', size: 14, leaf: c.leaf },
        { kind: 'leaves', size: 26, leaf: c.leaf },
        { kind: 'bulb', size: 22, fruit: c.fruit, leaf: c.leaf },
        { kind: 'bulb', size: 34, fruit: c.fruit, leaf: c.leaf, glow: true },
      ][stage];
    case 'carrot':
      return [
        { kind: 'dot', size: 5 },
        { kind: 'sprout', size: 14, leaf: c.leaf },
        { kind: 'feather', size: 24, leaf: c.leaf },
        { kind: 'carrot', size: 24, fruit: c.fruit, leaf: c.leaf },
        { kind: 'carrot', size: 36, fruit: c.fruit, leaf: c.leaf, glow: true },
      ][stage];
    case 'tomato':
      return [
        { kind: 'dot', size: 5 },
        { kind: 'sprout', size: 15, leaf: c.leaf },
        { kind: 'vine', size: 26, leaf: c.leaf },
        { kind: 'tomatoes', size: 28, fruit: '#7bc043', leaf: c.leaf },
        { kind: 'tomatoes', size: 34, fruit: c.fruit, leaf: c.leaf, glow: true },
      ][stage];
    case 'pumpkin':
      return [
        { kind: 'dot', size: 6 },
        { kind: 'sprout', size: 15, leaf: c.leaf },
        { kind: 'leaves', size: 30, leaf: c.leaf },
        { kind: 'pumpkin', size: 26, fruit: '#7bc043', leaf: c.leaf },
        { kind: 'pumpkin', size: 42, fruit: c.fruit, leaf: c.leaf, glow: true },
      ][stage];
    case 'sunflower':
      return [
        { kind: 'dot', size: 5 },
        { kind: 'sprout', size: 15, leaf: c.leaf },
        { kind: 'stem', size: 30, leaf: c.leaf },
        { kind: 'bloom', size: 26, fruit: '#ffd54a', leaf: c.leaf },
        { kind: 'bloom', size: 40, fruit: c.fruit, leaf: c.leaf, glow: true },
      ][stage];
    default:
      return { kind: 'dot', size: 5 };
  }
}

/* One-line status for a plot, used by the HUD tooltip. */
function plotStatus(plot) {
  if (!plot.crop) return 'Empty bed — click to plant ' + CROPS[Garden.selected].name;
  const crop = CROPS[plot.crop];
  const stage = stageOf(plot.growth);
  if (stage === 4) return crop.name + ' is READY — click to harvest!';
  if (plot.moisture <= 0) return crop.name + ' is thirsty — click to water.';
  return crop.name + ' · ' + STAGE_NAMES[stage] + ' · ' + Math.round(plot.growth * 100) + '%';
}
