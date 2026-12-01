'use strict';
/* Sunpatch Garden — game state: plots, moisture, days, seasons, weather,
   economy and the seed shop. Pure logic; render.js draws it, main.js drives it. */

const Garden = {
  screen: 'title',        // 'title' | 'play' | 'over'
  day: 1,                 // 1..28
  coins: SUNPATCH.START_COINS,
  coinsEarned: 0,
  seeds: {},
  harvest: {},            // harvested this season-day, auto-sold at End Day
  harvestTotal: 0,        // crops harvested all game
  selected: 'radish',
  mode: 'plant',          // plant | water | harvest (click is context-aware too)
  plots: [],
  weather: 'sunny',
  forecast: [],
  paused: false,
  banner: null,           // {text, sub, until}
  particles: [],
  popups: [],
  message: 'Click a bed to plant your first radish!',
  shotMode: false,        // staged screenshot state: no title, fixed cursor
  over: false,

  reset() {
    this.screen = 'play';
    this.day = 1;
    this.coins = SUNPATCH.START_COINS;
    this.coinsEarned = 0;
    this.seeds = Object.assign({}, SUNPATCH.START_SEEDS);
    this.harvest = {};
    CROP_ORDER.forEach((id) => { this.harvest[id] = 0; });
    this.harvestTotal = 0;
    this.selected = 'radish';
    this.mode = 'plant';
    this.plots = [];
    for (let i = 0; i < SUNPATCH.BEDS_COLS * SUNPATCH.BEDS_ROWS * SUNPATCH.PLOTS_PER_BED; i++) {
      this.plots.push({ crop: null, growth: 0, moisture: 0 });
    }
    this.weather = 'sunny';
    this.forecast = this.rollForecast();
    this.paused = false;
    this.banner = null;
    this.particles = [];
    this.popups = [];
    this.message = 'Click a bed to plant your first radish!';
    this.over = false;
  },

  seasonIndex() { return Math.floor((this.day - 1) / SUNPATCH.DAYS_PER_SEASON); },
  season() { return SEASONS[this.seasonIndex()]; },
  dayInSeason() { return ((this.day - 1) % SUNPATCH.DAYS_PER_SEASON) + 1; },
  isLastDay() { return this.day >= SUNPATCH.TOTAL_DAYS; },

  rollWeather() {
    return Math.random() < WEATHER.rainy.chance ? 'rainy' : 'sunny';
  },

  rollForecast() {
    const out = [];
    for (let i = 0; i < 3; i++) out.push(this.rollWeather());
    return out;
  },

  /* ---- actions ---- */

  plant(plotIndex) {
    const plot = this.plots[plotIndex];
    if (!plot || plot.crop) return false;
    const id = this.selected;
    if ((this.seeds[id] || 0) <= 0) {
      this.message = 'No ' + CROPS[id].name + ' seeds left — buy some in the shop!';
      Sound.error();
      return false;
    }
    this.seeds[id]--;
    plot.crop = id;
    plot.growth = 0;
    plot.moisture = 1;
    this.message = 'Planted a ' + CROPS[id].name + ' seed. Water it to help it grow!';
    Sound.plant();
    this.burst(plotIndex, '#8a5a33', 8);
    return true;
  },

  water(plotIndex, silent) {
    const plot = this.plots[plotIndex];
    if (!plot || !plot.crop) return false;
    if (stageOf(plot.growth) === 4) return false;
    if (plot.moisture >= 2) {
      if (!silent) { this.message = 'This soil is already soaked.'; Sound.error(); }
      return false;
    }
    plot.moisture = 2;
    if (!silent) {
      this.message = 'Watered the ' + CROPS[plot.crop].name + '. It will grow tonight.';
      Sound.water();
      this.droplets(plotIndex);
    }
    return true;
  },

  harvest(plotIndex) {
    const plot = this.plots[plotIndex];
    if (!plot || !plot.crop) return false;
    if (stageOf(plot.growth) !== 4) return false;
    const id = plot.crop;
    this.harvest[id] = (this.harvest[id] || 0) + 1;
    this.harvestTotal++;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = 0;
    this.message = 'Harvested a ' + CROPS[id].name + '! It will sell at the end of the day.';
    Sound.harvest();
    this.burst(plotIndex, CROPS[id].fruit, 14);
    this.popup(plotIndex, '+' + CROPS[id].name, CROPS[id].fruitDark);
    return true;
  },

  /* Context click: empty -> plant, ready -> harvest, else water. */
  clickPlot(plotIndex) {
    const plot = this.plots[plotIndex];
    if (!plot) return;
    if (this.mode === 'water') { this.water(plotIndex); return; }
    if (this.mode === 'harvest') { this.harvest(plotIndex); return; }
    if (!plot.crop) { this.plant(plotIndex); return; }
    if (stageOf(plot.growth) === 4) { this.harvest(plotIndex); return; }
    this.water(plotIndex);
  },

  buySeed(id) {
    const crop = CROPS[id];
    if (this.coins < crop.cost) {
      this.message = 'Not enough coins for ' + crop.name + ' seeds (' + crop.cost + 'c).';
      Sound.error();
      return false;
    }
    this.coins -= crop.cost;
    this.seeds[id] = (this.seeds[id] || 0) + 1;
    this.selected = id;
    this.message = 'Bought 1 ' + crop.name + ' seed for ' + crop.cost + 'c. Press ' + crop.key + ' to plant it.';
    Sound.buy();
    return true;
  },

  /* ---- the day loop ---- */

  endDay() {
    if (this.screen !== 'play' || this.paused) return;
    const seasonIdx = this.seasonIndex();
    let grew = 0;
    let thirsty = 0;
    // Growth happens overnight for watered plots; rain waters everything free.
    const raining = this.weather === 'rainy';
    this.plots.forEach((plot) => {
      if (!plot.crop) return;
      if (raining) plot.moisture = 2;
      if (plot.moisture > 0) {
        const before = plot.growth;
        plot.growth = Math.min(1, plot.growth + dailyGrowth(plot.crop, seasonIdx));
        if (plot.growth > before) grew++;
        if (stageOf(plot.growth) > stageOf(before)) Sound.sprout();
      } else {
        thirsty++;
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
    });
    // Sell today's harvest.
    let sold = 0;
    let earned = 0;
    CROP_ORDER.forEach((id) => {
      const n = this.harvest[id] || 0;
      if (n > 0) {
        const v = saleValue(id, seasonIdx) * n;
        earned += v;
        sold += n;
        this.harvest[id] = 0;
      }
    });
    this.coins += earned;
    this.coinsEarned += earned;
    if (earned > 0) Sound.coin();

    const oldSeason = seasonIdx;
    if (this.isLastDay()) {
      this.screen = 'over';
      this.over = true;
      Sound.gameover();
      this.banner = null;
      return;
    }
    this.day++;
    this.weather = this.forecast.shift() || this.rollWeather();
    this.forecast.push(this.rollWeather());
    const newSeason = this.seasonIndex();
    const seasonChanged = newSeason !== oldSeason;
    if (seasonChanged) Sound.day();
    else if (this.weather === 'rainy') Sound.rain();
    else Sound.day();
    this.banner = {
      text: 'Day ' + this.day + ' — ' + SEASONS[newSeason].name,
      sub: (seasonChanged ? 'A new season! ' : '') +
        (raining ? 'Rain watered every bed for free. ' : '') +
        (sold > 0 ? 'Sold ' + sold + ' crop' + (sold > 1 ? 's' : '') + ' for ' + earned + 'c. ' : '') +
        (grew > 0 ? grew + ' crop' + (grew > 1 ? 's' : '') + ' grew overnight.' : 'Nothing grew — water your beds!'),
      until: Date.now() + 2600,
    };
    this.message = seasonChanged
      ? 'Welcome to ' + SEASONS[newSeason].name + '! ' + (newSeason === 2 ? 'Pumpkins and carrots love it here.' : newSeason === 1 ? 'Tomatoes and sunflowers love it here.' : 'Fresh season, fresh chances.')
      : 'Day ' + this.day + '. Keep watering and watch them grow.';
    void thirsty;
  },

  score() {
    return this.coins + this.harvestTotal * 5;
  },

  /* ---- particles & popups ---- */

  plotCenter(plotIndex) {
    const bed = Math.floor(plotIndex / SUNPATCH.PLOTS_PER_BED);
    const slot = plotIndex % SUNPATCH.PLOTS_PER_BED;
    const bedCol = bed % SUNPATCH.BEDS_COLS;
    const bedRow = Math.floor(bed / SUNPATCH.BEDS_COLS);
    const bx = SUNPATCH.GARDEN_X + bedCol * (BED.w + BED.gapX);
    const by = SUNPATCH.GARDEN_Y + bedRow * (BED.h + BED.gapY);
    const px = bx + BED.pad + (slot % 2) * (PLOT.w + PLOT.gap);
    const py = by + BED.pad + 26 + Math.floor(slot / 2) * (PLOT.h + PLOT.gap);
    return { x: px + PLOT.w / 2, y: py + PLOT.h / 2, px, py };
  },

  burst(plotIndex, colour, n) {
    const c = this.plotCenter(plotIndex);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 2.4;
      this.particles.push({
        x: c.x, y: c.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
        life: 0.55 + Math.random() * 0.3, age: 0, colour, size: 2 + Math.random() * 3,
      });
    }
  },

  droplets(plotIndex) {
    const c = this.plotCenter(plotIndex);
    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x: c.x - 30 + Math.random() * 60, y: c.y - 60 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 0.6, vy: 2 + Math.random() * 2,
        life: 0.5 + Math.random() * 0.25, age: 0, colour: '#4aa8ff', size: 2 + Math.random() * 2,
      });
    }
  },

  popup(plotIndex, text, colour) {
    const c = this.plotCenter(plotIndex);
    this.popups.push({ x: c.x, y: c.y - 46, text, colour, life: 1.1, age: 0 });
  },

  tickParticles(dt) {
    this.particles.forEach((p) => {
      p.age += dt;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
    });
    this.particles = this.particles.filter((p) => p.age < p.life);
    this.popups.forEach((p) => { p.age += dt; p.y -= 0.5; });
    this.popups = this.popups.filter((p) => p.age < p.life);
  },
};
