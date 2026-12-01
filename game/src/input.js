'use strict';
/* Sunpatch Garden — keyboard + mouse input. One shared Input object: the game
   loop reads it, the render step draws the watering can at its position. */

const Input = {
  mouseX: 640,
  mouseY: 400,
  mouseIn: false,
  clicked: null,       // {x, y} consumed once per frame by main.js
  hoverPlot: -1,       // plot index under the cursor, or -1
  keys: {},

  attach(canvas) {
    const scale = () => {
      const r = canvas.getBoundingClientRect();
      return { x: SUNPATCH.WIDTH / r.width, y: SUNPATCH.HEIGHT / r.height };
    };
    canvas.addEventListener('mousemove', (e) => {
      const s = scale();
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * s.x;
      this.mouseY = (e.clientY - r.top) * s.y;
      this.mouseIn = true;
    });
    canvas.addEventListener('mouseleave', () => { this.mouseIn = false; });
    canvas.addEventListener('mousedown', (e) => {
      const s = scale();
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * s.x;
      this.mouseY = (e.clientY - r.top) * s.y;
      this.clicked = { x: this.mouseX, y: this.mouseY, button: e.button };
      Sound.ensure();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys[e.code] = true;
      Sound.ensure();
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
  },

  /* True once for the frame the key went down; main.js clears the set each tick. */
  pressed(code) {
    return !!this.keys[code];
  },

  consumeClick() {
    const c = this.clicked;
    this.clicked = null;
    return c;
  },

  consumeKey(code) {
    if (this.keys[code]) {
      this.keys[code] = false;
      return true;
    }
    return false;
  },
};
