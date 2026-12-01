'use strict';
/* Sunpatch Garden — staged screenshot states (?shot=cover|start|harvest|season).
   Each shot shows the full game at its best: beds at several growth stages,
   the watering can in hand over a plot, the seed & harvest inventory and the
   season calendar always on screen. Deterministic: no randomness in a shot. */

const Shots = {
  /* Plant a crop into a plot with a fixed stage and moisture. */
  setPlot(index, cropId, growth, moisture) {
    const plot = Garden.plots[index];
    plot.crop = cropId;
    plot.growth = growth;
    plot.moisture = moisture;
  },

  /* A lush mixed garden: every crop, every stage, some ready, some thirsty. */
  mixedGarden() {
    const plan = [
      ['radish', 1.0, 1], ['carrot', 0.55, 2], ['tomato', 0.8, 1], ['pumpkin', 0.3, 0],
      ['sunflower', 1.0, 2], ['radish', 0.15, 1], ['carrot', 1.0, 1], ['tomato', 0.45, 2],
      ['pumpkin', 0.95, 1], ['sunflower', 0.6, 0], ['radish', 0.7, 2], ['carrot', 0.2, 1],
      ['tomato', 1.0, 2], ['pumpkin', 0.6, 1], ['sunflower', 0.25, 2], ['radish', 0.4, 0],
      ['carrot', 0.85, 1], ['tomato', 0.1, 2], ['pumpkin', 1.0, 2], ['sunflower', 0.9, 1],
      ['radish', 0.5, 1], ['carrot', 0.65, 2], ['tomato', 0.3, 0], ['pumpkin', 0.15, 2],
    ];
    plan.forEach(([crop, growth, moisture], i) => this.setPlot(i, crop, growth, moisture));
  },

  /* Park the watering can over a chosen plot so the shot shows it in hand. */
  canOver(plotIndex) {
    const c = Garden.plotCenter(plotIndex);
    Input.mouseX = c.x + 10;
    Input.mouseY = c.py + 30;
    Input.mouseIn = true;
    Input.hoverPlot = plotIndex;
  },

  stockShop(coins, seeds, harvest, harvestTotal) {
    Garden.coins = coins;
    Garden.seeds = seeds;
    Garden.harvest = harvest;
    Garden.harvestTotal = harvestTotal;
  },

  apply(name) {
    Garden.reset();
    Garden.shotMode = true;
    Garden.screen = 'play';
    Garden.paused = false;
    Garden.banner = null;
    Garden.particles = [];
    Garden.popups = [];
    Garden.message = 'Click a bed to plant, water or harvest — the season rewards planning!';
    if (name === 'start') {
      // Day 1, Spring: fresh beds, first seeds just sprouting — plus a few
      // older gift plants so every growth stage is visible at a glance.
      Garden.day = 1;
      Garden.weather = 'sunny';
      Garden.forecast = ['sunny', 'rainy', 'sunny'];
      this.setPlot(0, 'radish', 0.15, 1);
      this.setPlot(1, 'carrot', 0.05, 2);
      this.setPlot(5, 'radish', 0.2, 1);
      this.setPlot(8, 'tomato', 0.5, 2);
      this.setPlot(13, 'pumpkin', 0.75, 1);
      this.setPlot(16, 'carrot', 0.55, 1);
      this.setPlot(20, 'sunflower', 0.9, 2);
      this.setPlot(22, 'radish', 1.0, 1);
      this.stockShop(60, { radish: 3, carrot: 2, tomato: 0, pumpkin: 0, sunflower: 0 }, { radish: 0, carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 }, 0);
      Garden.message = 'Welcome to Sunpatch Garden! Plant your first seeds.';
      this.canOver(2);
    } else if (name === 'harvest') {
      // Early-autumn harvest moment: several crops ready, basket full.
      Garden.day = 15;
      Garden.weather = 'sunny';
      Garden.forecast = ['sunny', 'sunny', 'rainy'];
      this.mixedGarden();
      // Make sure a cluster is visibly ready.
      this.setPlot(0, 'tomato', 1.0, 1);
      this.setPlot(4, 'sunflower', 1.0, 1);
      this.setPlot(8, 'pumpkin', 1.0, 1);
      this.setPlot(12, 'carrot', 1.0, 1);
      this.setPlot(18, 'radish', 1.0, 1);
      this.stockShop(212, { radish: 4, carrot: 3, tomato: 2, pumpkin: 1, sunflower: 2 }, { radish: 3, carrot: 2, tomato: 2, pumpkin: 1, sunflower: 1 }, 23);
      Garden.selected = 'tomato';
      Garden.mode = 'harvest';
      Garden.message = 'So many ready crops! Click a glowing bed to harvest.';
      this.canOver(0);
    } else if (name === 'season') {
      // Last day of autumn: pumpkins rule, calendar deep into the year, rain coming.
      Garden.day = 21;
      Garden.weather = 'rainy';
      Garden.forecast = ['rainy', 'sunny', 'sunny'];
      this.mixedGarden();
      this.setPlot(3, 'pumpkin', 1.0, 2);
      this.setPlot(8, 'pumpkin', 1.0, 2);
      this.setPlot(13, 'pumpkin', 0.9, 2);
      this.setPlot(18, 'pumpkin', 1.0, 2);
      this.setPlot(22, 'pumpkin', 0.8, 2);
      this.setPlot(2, 'carrot', 1.0, 2);
      this.setPlot(10, 'carrot', 0.95, 2);
      this.stockShop(348, { radish: 2, carrot: 4, tomato: 1, pumpkin: 3, sunflower: 0 }, { radish: 1, carrot: 3, tomato: 0, pumpkin: 2, sunflower: 1 }, 41);
      Garden.selected = 'pumpkin';
      Garden.message = 'Autumn! Pumpkins and carrots grow fast — and sell for more.';
      this.canOver(8);
    } else {
      // cover: lush mid-growth summer garden, the richest shot.
      Garden.day = 10;
      Garden.weather = 'sunny';
      Garden.forecast = ['sunny', 'rainy', 'sunny'];
      this.mixedGarden();
      this.setPlot(0, 'sunflower', 1.0, 1);
      this.setPlot(6, 'tomato', 1.0, 1);
      this.setPlot(14, 'pumpkin', 1.0, 2);
      this.stockShop(145, { radish: 5, carrot: 4, tomato: 3, pumpkin: 2, sunflower: 2 }, { radish: 2, carrot: 1, tomato: 1, pumpkin: 0, sunflower: 1 }, 12);
      Garden.selected = 'tomato';
      Garden.message = 'Summer in Sunpatch Garden — water and harvest!';
      this.canOver(6);
    }
    // Keep the staged garden still: no particles drifting through the shot.
    Garden.particles = [];
    Garden.popups = [];
  },

  /* Read ?shot= from the URL; returns the shot name or null. */
  fromUrl() {
    try {
      const q = new URLSearchParams(window.location.search);
      return q.get('shot');
    } catch {
      return null;
    }
  },
};
