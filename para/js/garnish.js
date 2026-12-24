import { mix, clamp } from './stage.js';

const CELL = 120;
const KINDS = { onion: [0, 0, 6], corn: [0, 1, 3], garlic: [3, 1, 3], threads: [0, 2, 3], chili: [3, 2, 3], leaf: [0, 3, 3], lemon: [5, 3, 1] };
const OPEN_MS = 900;
const SPOTS = [-.14, -3, -.44, -2.7, -.8, -2.34, .84, 2.3];
const FEW = 6;
const burst = t => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;

export const createGarnish = (canvas, calm) => {
  const ink = canvas.getContext('2d'), sheet = Object.assign(new Image(), { src: 'img/garnish.webp' });
  let bits = [], leaving = [], unit = 1, blank = true, home = null;

  const resize = () => {
    unit = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.clientWidth * unit);
    canvas.height = Math.round(canvas.clientHeight * unit);
  };
  const scatter = (kinds, count) => SPOTS.slice(0, count).map((spot, i) => {
    const [col, row, size] = KINDS[kinds[(i + (i >> 1)) % kinds.length]];
    return {
      sx: (col + i % size) * CELL, sy: row * CELL,
      angle: spot + mix(-.08, .08, Math.random()),
      reach: (i >> 1) % 2 ? mix(.55, .6, Math.random()) : mix(.66, .74, Math.random()), size: mix(.085, .16, Math.random()),
      turn: Math.random() * 6.3, spin: mix(-.35, .35, Math.random()), sway: Math.random() * 6.3
    };
  });
  const draw = (bit, bowl, now, shown, away) => {
    const drift = calm ? 0 : now / 1000;
    const reach = bowl.size * (bit.reach * burst(shown) + away * .7);
    const x = bowl.x + Math.cos(bit.angle) * reach + Math.sin(drift * .7 + bit.sway) * 5;
    const y = bowl.y + Math.sin(bit.angle) * reach + Math.cos(drift * .6 + bit.sway) * 6 + away * away * bowl.size * .5;
    const size = bowl.size * bit.size * mix(.4, 1, shown) * (1 + away * .4);
    ink.globalAlpha = clamp(shown * 3) * (1 - away);
    ink.setTransform(unit, 0, 0, unit, x * unit, y * unit);
    ink.rotate(bit.turn + bit.spin * drift + (1 - shown) * 4);
    ink.drawImage(sheet, bit.sx, bit.sy, CELL, CELL, -size / 2, -size / 2, size, size);
  };

  resize();
  new ResizeObserver(resize).observe(canvas);

  return {
    toss: (kinds, few) => { bits = scatter(kinds, few ? FEW : SPOTS.length).map(bit => ({ ...bit, born: performance.now() })); },
    sweep: () => {
      leaving = bits.map(bit => ({ ...bit, bowl: home, left: performance.now() }));
      bits = [];
    },
    paint: (bowl, now) => {
      home = bowl;
      if (blank && !bits.length && !leaving.length) return;
      ink.setTransform(1, 0, 0, 1, 0, 0);
      ink.clearRect(0, 0, canvas.width, canvas.height);
      leaving = calm ? [] : leaving.filter(bit => now - bit.left < 450);
      leaving.forEach(bit => draw(bit, bit.bowl, now, 1, clamp((now - bit.left) / 450)));
      bits.forEach((bit, i) => draw(bit, bowl, now, calm ? 1 : clamp((now - bit.born - i * 22) / OPEN_MS), 0));
      blank = !bits.length && !leaving.length;
    }
  };
};
