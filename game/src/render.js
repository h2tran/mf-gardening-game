'use strict';
/* Sunpatch Garden — all canvas drawing: beds, plants, watering can, HUD,
   seed shop, season calendar, title and game-over screens. No logic here
   beyond layout; state lives in garden.js. */

const UI = {
  zones: { endDay: null, mute: null, pause: null, shop: [], start: null, restart: null },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align, bold) {
  ctx.fillStyle = colour || '#333';
  ctx.font = (bold ? 'bold ' : '') + size + 'px Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

const Render = {
  draw(ctx) {
    const season = Garden.season();
    // Sky / grass backdrop.
    ctx.fillStyle = season.light;
    ctx.fillRect(0, 0, SUNPATCH.WIDTH, SUNPATCH.HEIGHT);
    ctx.fillStyle = '#7ec850';
    ctx.fillRect(0, SUNPATCH.TOP_BAR_H, SUNPATCH.WIDTH, SUNPATCH.HEIGHT - SUNPATCH.TOP_BAR_H);
    ctx.fillStyle = '#6db844';
    for (let i = 0; i < 40; i++) {
      const gx = (i * 173) % SUNPATCH.WIDTH;
      const gy = SUNPATCH.TOP_BAR_H + ((i * 97) % (SUNPATCH.HEIGHT - SUNPATCH.TOP_BAR_H));
      ctx.fillRect(gx, gy, 3, 3);
    }

    this.drawTopBar(ctx);
    this.drawShop(ctx);
    this.drawGarden(ctx);
    this.drawCalendar(ctx);
    this.drawParticles(ctx);
    this.drawBanner(ctx);
    if (Garden.screen === 'title') this.drawTitle(ctx);
    if (Garden.screen === 'over') this.drawGameOver(ctx);
    if (Garden.paused && Garden.screen === 'play') this.drawPaused(ctx);
    if (Garden.screen === 'play') this.drawWateringCan(ctx, Input.mouseX, Input.mouseY);
  },

  /* ---------- top bar ---------- */
  drawTopBar(ctx) {
    ctx.fillStyle = '#3e7a2e';
    ctx.fillRect(0, 0, SUNPATCH.WIDTH, SUNPATCH.TOP_BAR_H);
    ctx.fillStyle = '#2c5a1f';
    ctx.fillRect(0, SUNPATCH.TOP_BAR_H - 4, SUNPATCH.WIDTH, 4);
    text(ctx, '☀ Sunpatch Garden', 16, 32, 26, '#fff', 'left', true);
    const season = Garden.season();
    text(ctx, 'Day ' + Garden.day + ' / ' + SUNPATCH.TOTAL_DAYS + '  ·  ' + season.name + ' ' + Garden.dayInSeason() + '/7', 330, 32, 18, '#e8f7d8');
    const w = Garden.weather === 'rainy' ? '☂ Rainy' : '☀ Sunny';
    text(ctx, w + ' today', 590, 32, 18, Garden.weather === 'rainy' ? '#bfe0ff' : '#ffe9a3');
    text(ctx, '◉ ' + Garden.coins + ' coins', 760, 32, 20, '#ffd54a', 'left', true);
    text(ctx, 'Harvest: ' + Garden.harvestTotal, 920, 32, 16, '#fff');

    UI.zones.endDay = { x: 1060, y: 10, w: 120, h: 44 };
    ctx.fillStyle = '#ff8c1a';
    roundRect(ctx, 1060, 10, 120, 44, 10);
    ctx.fill();
    text(ctx, 'End Day ⏎', 1120, 33, 17, '#fff', 'center', true);
    UI.zones.mute = { x: 1190, y: 10, w: 40, h: 44 };
    ctx.fillStyle = '#2c5a1f';
    roundRect(ctx, 1190, 10, 40, 44, 10);
    ctx.fill();
    text(ctx, Sound.muted ? '✕' : '♪', 1210, 33, 18, '#fff', 'center', true);
    UI.zones.pause = { x: 1236, y: 10, w: 36, h: 44 };
    ctx.fillStyle = '#2c5a1f';
    roundRect(ctx, 1236, 10, 36, 44, 10);
    ctx.fill();
    text(ctx, 'II', 1254, 33, 16, '#fff', 'center', true);
  },

  /* ---------- left panel: seed shop + harvest inventory ---------- */
  drawShop(ctx) {
    const x = SUNPATCH.LEFT_X, w = SUNPATCH.LEFT_W, y = SUNPATCH.GARDEN_Y;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, x, y, w, 716, 14);
    ctx.fill();
    ctx.strokeStyle = '#c8a06a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '🌱 Seed Shop', x + 14, y + 22, 17, '#3e7a2e', 'left', true);
    text(ctx, 'click a row to pick · + to buy', x + 14, y + 44, 11, '#777');

    UI.zones.shop = [];
    let ry = y + 58;
    CROP_ORDER.forEach((id) => {
      const c = CROPS[id];
      const selected = Garden.selected === id;
      const owned = Garden.seeds[id] || 0;
      const afford = Garden.coins >= c.cost;
      ctx.fillStyle = selected ? '#ffe9a3' : '#f6efdd';
      roundRect(ctx, x + 10, ry, w - 20, 62, 9);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#e0a100';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // crop icon: a little plant glyph
      this.drawPlant(ctx, x + 32, ry + 32, cropLook(id, 4), c, 0.62);
      text(ctx, c.name, x + 56, ry + 16, 15, '#333', 'left', true);
      text(ctx, c.cost + 'c · ' + c.growDays + 'd · ' + c.favNote, x + 56, ry + 36, 11, '#888');
      text(ctx, '×' + owned + ' seeds', x + 56, ry + 52, 12, owned > 0 ? '#3e7a2e' : '#c0392b', 'left', true);
      const buy = { x: x + w - 46, y: ry + 14, w: 32, h: 34 };
      ctx.fillStyle = afford ? '#3e9e4d' : '#bbb';
      roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 8);
      ctx.fill();
      text(ctx, '+', buy.x + 16, buy.y + 18, 20, '#fff', 'center', true);
      UI.zones.shop.push({ id, rect: { x: x + 10, y: ry, w: w - 20, h: 62 }, buy });
      ry += 70;
    });

    // Harvest inventory.
    const hy = ry + 6;
    text(ctx, '🧺 Harvest (sells at End Day)', x + 14, hy + 10, 14, '#3e7a2e', 'left', true);
    let hRow = hy + 30;
    CROP_ORDER.forEach((id) => {
      const n = Garden.harvest[id] || 0;
      const c = CROPS[id];
      ctx.fillStyle = n > 0 ? '#333' : '#aaa';
      text(ctx, '● ' + c.name, x + 16, hRow, 13, n > 0 ? '#333' : '#aaa');
      text(ctx, '×' + n + '  (' + saleValue(id, Garden.seasonIndex()) + 'c ea)', x + 130, hRow, 13, n > 0 ? '#3e7a2e' : '#aaa');
      hRow += 20;
    });
    text(ctx, 'Total harvested: ' + Garden.harvestTotal, x + 14, hRow + 12, 13, '#333', 'left', true);
    text(ctx, 'Coins earned: ' + Garden.coinsEarned + 'c', x + 14, hRow + 32, 13, '#333');

    // Mode + controls.
    const my = y + 716 - 128;
    ctx.fillStyle = '#eef7e0';
    roundRect(ctx, x + 10, my, w - 20, 116, 9);
    ctx.fill();
    text(ctx, 'Mode: ' + Garden.mode.toUpperCase() + '  (W / H)', x + 20, my + 16, 13, '#3e7a2e', 'left', true);
    text(ctx, '1–5 pick seed · Space end day', x + 20, my + 38, 12, '#555');
    text(ctx, 'Click bed: plant / water / harvest', x + 20, my + 58, 12, '#555');
    text(ctx, 'R restart · M mute · P pause', x + 20, my + 78, 12, '#555');
    // Message, word-wrapped to two lines so it never runs off the panel.
    const words = Garden.message.split(' ');
    const lines = [''];
    words.forEach((word) => {
      const trial = lines[lines.length - 1] + (lines[lines.length - 1] ? ' ' : '') + word;
      ctx.font = '11px Verdana, sans-serif';
      if (ctx.measureText(trial).width > w - 44 && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = trial;
    });
    text(ctx, lines[0] || '', x + 20, my + 98, 11, '#7a4a12');
    if (lines[1]) text(ctx, lines[1], x + 20, my + 112, 11, '#7a4a12');
  },

  /* ---------- garden beds ---------- */
  drawGarden(ctx) {
    const season = Garden.season();
    for (let bed = 0; bed < 6; bed++) {
      const bedCol = bed % SUNPATCH.BEDS_COLS;
      const bedRow = Math.floor(bed / SUNPATCH.BEDS_COLS);
      const bx = SUNPATCH.GARDEN_X + bedCol * (BED.w + BED.gapX);
      const by = SUNPATCH.GARDEN_Y + bedRow * (BED.h + BED.gapY);
      ctx.fillStyle = '#a9743f';
      roundRect(ctx, bx, by, BED.w, BED.h, 14);
      ctx.fill();
      ctx.fillStyle = '#8a5a33';
      roundRect(ctx, bx + 4, by + 4, BED.w - 8, BED.h - 8, 11);
      ctx.fill();
      text(ctx, 'Bed ' + (bed + 1), bx + 14, by + 20, 14, '#ffe9c4', 'left', true);
      text(ctx, '💧 water keeps crops growing', bx + 76, by + 20, 11, '#e8cfa8');
      for (let slot = 0; slot < 4; slot++) {
        const plotIndex = bed * 4 + slot;
        const c = Garden.plotCenter(plotIndex);
        const plot = Garden.plots[plotIndex];
        const hovered = Input.hoverPlot === plotIndex && Garden.screen === 'play';
        // Soil: darker when wet.
        ctx.fillStyle = plot.moisture > 0 ? '#4a2f18' : season.soil;
        roundRect(ctx, c.px, c.py, PLOT.w, PLOT.h, 10);
        ctx.fill();
        ctx.strokeStyle = hovered ? '#ffd54a' : 'rgba(0,0,0,0.18)';
        ctx.lineWidth = hovered ? 3 : 1;
        ctx.stroke();
        // Moisture drops, stacked top-right so they never cover the stage label.
        if (plot.moisture > 0) {
          ctx.fillStyle = '#4aa8ff';
          for (let d = 0; d < plot.moisture; d++) {
            ctx.beginPath();
            ctx.arc(c.px + PLOT.w - 12, c.py + 12 + d * 14, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (plot.crop) {
          const crop = CROPS[plot.crop];
          const stage = stageOf(plot.growth);
          this.drawPlant(ctx, c.x, c.py + PLOT.h - 34, cropLook(plot.crop, stage), crop, 1);
          // Stage label on a dark pill so it reads over any plant.
          const label = stage === 4 ? 'READY ✓' : STAGE_NAMES[stage];
          ctx.font = (stage === 4 ? 'bold ' : '') + (stage === 4 ? 13 : 11) + 'px Verdana, sans-serif';
          const lw = ctx.measureText(label).width + 14;
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          roundRect(ctx, c.x - lw / 2, c.py + 8, lw, 20, 9);
          ctx.fill();
          text(ctx, label, c.x, c.py + 19, stage === 4 ? 13 : 11, stage === 4 ? '#ffd54a' : '#ffe9c4', 'center', stage === 4);
          // Growth bar.
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(c.px + 12, c.py + PLOT.h - 12, PLOT.w - 24, 6);
          ctx.fillStyle = '#8be04e';
          ctx.fillRect(c.px + 12, c.py + PLOT.h - 12, (PLOT.w - 24) * plot.growth, 6);
        } else {
          text(ctx, '+ plant', c.x, c.py + PLOT.h / 2 - 6, 13, 'rgba(255,255,255,0.55)', 'center');
          text(ctx, CROPS[Garden.selected].name + ' ' + CROPS[Garden.selected].cost + 'c', c.x, c.py + PLOT.h / 2 + 14, 11, 'rgba(255,255,255,0.45)', 'center');
        }
      }
    }
    // Hover tooltip.
    if (Input.hoverPlot >= 0 && Garden.screen === 'play') {
      const plot = Garden.plots[Input.hoverPlot];
      if (plot) {
        const c = Garden.plotCenter(Input.hoverPlot);
        const label = plotStatus(plot);
        ctx.font = '12px Verdana, sans-serif';
        const tw = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        roundRect(ctx, Math.min(c.x - tw / 2, 1030 - tw), c.py - 30, tw, 22, 6);
        ctx.fill();
        text(ctx, label, Math.min(c.x, 1030 - tw / 2), c.py - 19, 12, '#fff', 'center');
      }
    }
  },

  /* ---------- right panel: season calendar + forecast ---------- */
  drawCalendar(ctx) {
    const x = SUNPATCH.RIGHT_X, w = SUNPATCH.RIGHT_W, y = SUNPATCH.GARDEN_Y;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, x, y, w, 716, 14);
    ctx.fill();
    ctx.strokeStyle = '#c8a06a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '📅 Season Calendar', x + 14, y + 22, 17, '#3e7a2e', 'left', true);
    text(ctx, '28 days · 4 seasons of 7', x + 14, y + 44, 11, '#777');

    let cy = y + 62;
    SEASONS.forEach((season, sIdx) => {
      text(ctx, season.name, x + 14, cy + 12, 14, season.color, 'left', true);
      text(ctx, season.mult === 1 ? 'growth ×1.0' : season.mult > 1 ? 'growth ×' + season.mult : 'growth ×' + season.mult, x + 90, cy + 12, 11, '#888');
      cy += 28;
      for (let d = 0; d < 7; d++) {
        const dayNum = sIdx * 7 + d + 1;
        const cellX = x + 14 + d * 28;
        const isCurrent = dayNum === Garden.day;
        const isPast = dayNum < Garden.day;
        ctx.fillStyle = isCurrent ? season.color : isPast ? '#ddd' : '#f2e8d5';
        roundRect(ctx, cellX, cy, 24, 24, 6);
        ctx.fill();
        if (isCurrent) {
          ctx.strokeStyle = '#ffd54a';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        text(ctx, String(d), cellX + 12, cy + 13, 12, isCurrent ? '#fff' : isPast ? '#999' : '#555', 'center', isCurrent);
      }
      cy += 36;
    });
    text(ctx, '★ = today', x + 14, cy + 8, 11, '#888');

    // Weather forecast.
    const fy = cy + 30;
    text(ctx, '🌦 Forecast', x + 14, fy + 10, 15, '#3e7a2e', 'left', true);
    Garden.forecast.forEach((wthr, i) => {
      const dayNum = Garden.day + i + 1;
      const label = dayNum > SUNPATCH.TOTAL_DAYS ? '—' : 'Day ' + dayNum;
      text(ctx, (wthr === 'rainy' ? '☂ Rain' : '☀ Sun') + '  ' + label, x + 16, fy + 36 + i * 22, 13, '#555');
    });
    text(ctx, 'Rain waters every bed free!', x + 14, fy + 108, 12, '#4a7ba6', 'left', true);

    // Season favourites.
    const sy = fy + 140;
    text(ctx, '🌻 Season favourites', x + 14, sy + 10, 15, '#3e7a2e', 'left', true);
    text(ctx, 'Spring: Radish grows fast', x + 16, sy + 36, 12, '#555');
    text(ctx, 'Summer: Tomato · Sunflower', x + 16, sy + 58, 12, '#555');
    text(ctx, 'Autumn: Pumpkin · Carrot', x + 16, sy + 80, 12, '#555');
    text(ctx, 'Winter: slow growth ×0.7', x + 16, sy + 102, 12, '#555');
    text(ctx, 'Favourite season bonus:', x + 16, sy + 124, 12, '#555');
    text(ctx, '+50% growth · +25% price', x + 16, sy + 142, 12, '#555');

    // Score strip.
    const by = y + 716 - 76;
    ctx.fillStyle = '#eef7e0';
    roundRect(ctx, x + 10, by, w - 20, 72, 9);
    ctx.fill();
    text(ctx, 'Score: ' + Garden.score(), x + 20, by + 20, 15, '#3e7a2e', 'left', true);
    text(ctx, 'coins ' + Garden.coins + ' + harvest bonus', x + 20, by + 44, 12, '#555');
    text(ctx, 'Season ' + (Garden.seasonIndex() + 1) + ' of 4', x + 20, by + 62, 12, '#555');
  },

  /* ---------- plants ---------- */
  drawPlant(ctx, x, y, look, crop, scale) {
    const s = (look.size || 20) * (scale || 1);
    ctx.save();
    ctx.translate(x, y);
    if (look.glow) {
      ctx.strokeStyle = 'rgba(255,213,74,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -s * 0.5, s * 0.75, 0, Math.PI * 2);
      ctx.stroke();
    }
    const leaf = (dx, dy, len, ang) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(ang);
      ctx.fillStyle = look.leaf || crop.leaf;
      ctx.beginPath();
      ctx.ellipse(0, 0, len, len * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    switch (look.kind) {
      case 'dot':
        ctx.fillStyle = '#e8d9a8';
        ctx.beginPath();
        ctx.arc(0, 0, look.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b89a55';
        ctx.beginPath();
        ctx.arc(0, 0, look.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'sprout':
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s);
        ctx.stroke();
        leaf(-s * 0.4, -s, s * 0.45, -0.6);
        leaf(s * 0.4, -s, s * 0.45, 0.6);
        break;
      case 'leaves':
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s * 0.5);
        ctx.stroke();
        leaf(-s * 0.45, -s * 0.5, s * 0.5, -0.7);
        leaf(s * 0.45, -s * 0.5, s * 0.5, 0.7);
        leaf(0, -s * 0.85, s * 0.5, 0);
        break;
      case 'feather':
        ctx.strokeStyle = look.leaf;
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(i * s * 0.25, -s * 0.6, i * s * 0.35, -s);
          ctx.stroke();
        }
        break;
      case 'stem':
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.15, -s, 0, -s * 1.6);
        ctx.stroke();
        leaf(-s * 0.3, -s * 0.7, s * 0.4, -0.8);
        leaf(s * 0.3, -s * 1.0, s * 0.4, 0.8);
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(0, -s * 1.7, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'vine':
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-s * 0.3, -s * 0.6, 0, -s * 1.2);
        ctx.stroke();
        leaf(-s * 0.35, -s * 0.5, s * 0.4, -0.7);
        leaf(s * 0.35, -s * 0.8, s * 0.4, 0.7);
        leaf(0, -s * 1.1, s * 0.35, 0.2);
        break;
      case 'tomatoes':
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-s * 0.25, -s * 0.6, 0, -s * 1.1);
        ctx.stroke();
        leaf(-s * 0.4, -s * 0.45, s * 0.4, -0.7);
        leaf(s * 0.4, -s * 0.75, s * 0.4, 0.7);
        ctx.fillStyle = look.fruit;
        [[-s * 0.35, -s * 0.55], [s * 0.3, -s * 0.85], [0, -s * 0.3]].forEach(([fx, fy]) => {
          ctx.beginPath();
          ctx.arc(fx, fy, s * 0.26, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      case 'bulb':
        leaf(-s * 0.3, -s * 0.9, s * 0.4, -0.6);
        leaf(s * 0.3, -s * 0.9, s * 0.4, 0.6);
        leaf(0, -s * 1.05, s * 0.4, 0);
        ctx.fillStyle = look.fruit;
        ctx.beginPath();
        ctx.arc(0, -s * 0.35, s * 0.55, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(-s * 0.18, -s * 0.5, s * 0.14, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'carrot':
        ctx.fillStyle = look.fruit;
        ctx.beginPath();
        ctx.moveTo(-s * 0.4, -s * 0.4);
        ctx.lineTo(s * 0.4, -s * 0.4);
        ctx.lineTo(0, s * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = crop.fruitDark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-s * 0.25, -s * 0.1);
        ctx.lineTo(s * 0.2, -s * 0.15);
        ctx.moveTo(-s * 0.15, s * 0.2);
        ctx.lineTo(s * 0.15, s * 0.15);
        ctx.stroke();
        ctx.strokeStyle = look.leaf;
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.4);
          ctx.quadraticCurveTo(i * s * 0.2, -s * 0.8, i * s * 0.3, -s * 1.05);
          ctx.stroke();
        }
        break;
      case 'pumpkin':
        leaf(-s * 0.6, -s * 0.5, s * 0.45, -0.7);
        leaf(s * 0.6, -s * 0.5, s * 0.45, 0.7);
        ctx.fillStyle = look.fruit;
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.15, s * 0.75, s * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = crop.fruitDark;
        ctx.lineWidth = 2;
        [-0.35, 0, 0.35].forEach((dx) => {
          ctx.beginPath();
          ctx.ellipse(dx * s, -s * 0.15, s * 0.16, s * 0.55, 0, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        });
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.65);
        ctx.quadraticCurveTo(s * 0.1, -s * 0.9, s * 0.25, -s * 0.95);
        ctx.stroke();
        break;
      case 'bloom': {
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.12, -s * 0.7, 0, -s * 1.3);
        ctx.stroke();
        leaf(-s * 0.3, -s * 0.5, s * 0.4, -0.8);
        leaf(s * 0.3, -s * 0.8, s * 0.4, 0.8);
        const cy = -s * 1.55;
        ctx.fillStyle = look.fruit;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * s * 0.55, cy + Math.sin(a) * s * 0.55, s * 0.28, s * 0.14, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = crop.fruitDark;
        ctx.beginPath();
        ctx.arc(0, cy, s * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc((Math.random() - 0.5) * s * 0.5, cy + (Math.random() - 0.5) * s * 0.5, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      default:
        break;
    }
    ctx.restore();
  },

  /* ---------- watering can at the cursor ---------- */
  drawWateringCan(ctx, x, y) {
    if (!Input.mouseIn && !Garden.shotMode) return;
    ctx.save();
    ctx.translate(x, y);
    // Spout droplets.
    ctx.fillStyle = '#4aa8ff';
    const t = Date.now() / 300;
    for (let i = 0; i < 3; i++) {
      const dy = ((t + i * 0.33) % 1) * 26;
      ctx.beginPath();
      ctx.arc(30, 18 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Can body.
    ctx.fillStyle = '#3f8fbf';
    roundRect(ctx, -22, -14, 44, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#2f6f9f';
    roundRect(ctx, -22, -14, 44, 10, 8);
    ctx.fill();
    // Handle.
    ctx.strokeStyle = '#2f6f9f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-24, 1, 12, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    // Spout.
    ctx.strokeStyle = '#3f8fbf';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(20, -6);
    ctx.lineTo(36, 8);
    ctx.stroke();
    ctx.fillStyle = '#2f6f9f';
    ctx.beginPath();
    ctx.arc(37, 9, 5, 0, Math.PI * 2);
    ctx.fill();
    // Label.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WATER', 0, 2);
    ctx.restore();
  },

  /* ---------- particles & popups ---------- */
  drawParticles(ctx) {
    Garden.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    Garden.popups.forEach((p) => {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      text(ctx, p.text, p.x, p.y, 14, p.colour, 'center', true);
    });
    ctx.globalAlpha = 1;
  },

  drawBanner(ctx) {
    const b = Garden.banner;
    if (!b || Date.now() > b.until) return;
    ctx.fillStyle = 'rgba(46,90,31,0.92)';
    roundRect(ctx, 340, 84, 600, 64, 12);
    ctx.fill();
    text(ctx, b.text, 640, 106, 20, '#fff', 'center', true);
    text(ctx, b.sub, 640, 130, 13, '#ffe9a3', 'center');
  },

  /* ---------- title / pause / game over ---------- */
  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(30,60,20,0.55)';
    ctx.fillRect(0, 0, SUNPATCH.WIDTH, SUNPATCH.HEIGHT);
    ctx.fillStyle = '#fff8e6';
    roundRect(ctx, 340, 150, 600, 440, 18);
    ctx.fill();
    ctx.strokeStyle = '#e0a100';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '☀ Sunpatch Garden', 640, 210, 40, '#3e7a2e', 'center', true);
    text(ctx, 'A tiny garden, four seasons, one watering can.', 640, 252, 16, '#666', 'center');
    text(ctx, 'Plant seeds · water the beds · harvest at the right time.', 640, 282, 15, '#555', 'center');
    text(ctx, 'Sell your harvest at the end of each day.', 640, 306, 15, '#555', 'center');
    text(ctx, 'Pumpkins love Autumn. Sunflowers love Summer.', 640, 330, 15, '#c96a1e', 'center');
    text(ctx, 'Plan around the seasons — 28 days to a full harvest!', 640, 354, 15, '#555', 'center');
    ctx.fillStyle = '#ff8c1a';
    roundRect(ctx, 520, 400, 240, 56, 12);
    ctx.fill();
    text(ctx, '▶ Start Gardening', 640, 429, 19, '#fff', 'center', true);
    UI.zones.start = { x: 520, y: 400, w: 240, h: 56 };
    text(ctx, 'Mouse: click beds to plant / water / harvest', 640, 490, 13, '#777', 'center');
    text(ctx, 'Keys: 1–5 seeds · W water · H harvest · Space end day', 640, 514, 13, '#777', 'center');
    text(ctx, 'R restart · M mute · P pause', 640, 538, 13, '#777', 'center');
  },

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, SUNPATCH.WIDTH, SUNPATCH.HEIGHT);
    text(ctx, 'Paused — press P to keep gardening', 640, 400, 28, '#fff', 'center', true);
  },

  drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(30,60,20,0.55)';
    ctx.fillRect(0, 0, SUNPATCH.WIDTH, SUNPATCH.HEIGHT);
    ctx.fillStyle = '#fff8e6';
    roundRect(ctx, 360, 170, 560, 420, 18);
    ctx.fill();
    ctx.strokeStyle = '#e0a100';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '🌻 Season Complete!', 640, 230, 34, '#3e7a2e', 'center', true);
    text(ctx, '28 days of sun, rain and hard work.', 640, 268, 15, '#666', 'center');
    text(ctx, 'Final coins: ' + Garden.coins, 640, 330, 22, '#333', 'center', true);
    text(ctx, 'Crops harvested: ' + Garden.harvestTotal, 640, 366, 18, '#333', 'center');
    text(ctx, 'Coins earned from sales: ' + Garden.coinsEarned + 'c', 640, 396, 18, '#333', 'center');
    text(ctx, 'Score: ' + Garden.score(), 640, 440, 24, '#c96a1e', 'center', true);
    ctx.fillStyle = '#3e9e4d';
    roundRect(ctx, 520, 480, 240, 52, 12);
    ctx.fill();
    text(ctx, '↻ Play Again (R)', 640, 507, 18, '#fff', 'center', true);
    UI.zones.restart = { x: 520, y: 480, w: 240, h: 52 };
  },
};
