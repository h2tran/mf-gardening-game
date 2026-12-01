'use strict';
/* Sunpatch Garden — game loop, states and scoring. Wires input to garden.js
   and render.js, runs the animation frame, and applies ?shot= staging. */

const Main = {
  canvas: null,
  ctx: null,
  lastTime: 0,

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    Input.attach(this.canvas);
    Garden.reset();
    Garden.screen = 'title';
    // A lively garden behind the title screen.
    Shots.mixedGarden();
    Garden.day = 10;
    Garden.weather = 'sunny';
    const shot = Shots.fromUrl();
    if (shot) Shots.apply(shot);
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  },

  /* Which plot (if any) contains a point, or -1. */
  plotAt(x, y) {
    for (let i = 0; i < Garden.plots.length; i++) {
      const c = Garden.plotCenter(i);
      if (x >= c.px && x <= c.px + PLOT.w && y >= c.py && y <= c.py + PLOT.h) return i;
    }
    return -1;
  },

  inRect(x, y, r) {
    return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  },

  handleClick(click) {
    const { x, y } = click;
    if (Garden.screen === 'title') {
      if (this.inRect(x, y, UI.zones.start)) {
        Garden.reset();
        Garden.screen = 'play';
        Sound.ensure();
        Sound.day();
      }
      return;
    }
    if (Garden.screen === 'over') {
      if (this.inRect(x, y, UI.zones.restart)) this.restart();
      return;
    }
    if (Garden.screen !== 'play') return;
    if (this.inRect(x, y, UI.zones.endDay)) { Garden.endDay(); return; }
    if (this.inRect(x, y, UI.zones.mute)) { Sound.toggleMute(); return; }
    if (this.inRect(x, y, UI.zones.pause)) { Garden.paused = !Garden.paused; return; }
    for (const row of UI.zones.shop) {
      if (this.inRect(x, y, row.buy)) { Garden.buySeed(row.id); return; }
      if (this.inRect(x, y, row.rect)) {
        Garden.selected = row.id;
        Garden.mode = 'plant';
        Garden.message = CROPS[row.id].name + ' selected. ' + CROPS[row.id].blurb;
        Sound.buy();
        return;
      }
    }
    const plot = this.plotAt(x, y);
    if (plot >= 0) {
      if (!Garden.paused) Garden.clickPlot(plot);
      return;
    }
  },

  handleKeys() {
    // Seed selection 1-5.
    Object.entries(KEYS.seeds).forEach(([code, id]) => {
      if (Input.consumeKey(code)) {
        Garden.selected = id;
        Garden.mode = 'plant';
        Garden.message = CROPS[id].name + ' selected. ' + CROPS[id].blurb;
      }
    });
    if (Input.consumeKey('KeyW')) {
      Garden.mode = 'water';
      Garden.message = 'Water mode — click a planted bed to water it.';
    }
    if (Input.consumeKey('KeyH')) {
      Garden.mode = 'harvest';
      Garden.message = 'Harvest mode — click a glowing READY bed.';
    }
    if (Input.consumeKey('KeyM')) {
      const muted = Sound.toggleMute();
      Garden.message = muted ? 'Sound off.' : 'Sound on.';
    }
    if (Input.consumeKey('KeyP')) {
      if (Garden.screen === 'play') Garden.paused = !Garden.paused;
    }
    if (Input.consumeKey('Space')) {
      if (Garden.screen === 'play') Garden.endDay();
      else if (Garden.screen === 'title') { Garden.reset(); Garden.screen = 'play'; }
    }
    if (Input.consumeKey('KeyR')) this.restart();
  },

  restart() {
    Garden.reset();
    Garden.screen = 'play';
    Sound.ensure();
  },

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!Garden.paused && !Garden.shotMode) Garden.tickParticles(dt);
    if (!Garden.shotMode) {
      Input.hoverPlot = Garden.screen === 'play' ? this.plotAt(Input.mouseX, Input.mouseY) : -1;
      const click = Input.consumeClick();
      if (click) this.handleClick(click);
      this.handleKeys();
    }
    Render.draw(this.ctx);
    requestAnimationFrame((t) => this.frame(t));
  },
};

window.addEventListener('DOMContentLoaded', () => Main.init());
