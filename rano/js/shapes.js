import { BufferAttribute, BufferGeometry, CanvasTexture, RepeatWrapping, SRGBColorSpace } from './three.min.js';

const TAU = Math.PI * 2;
export const STROKE = 0.3;
export const RING = { R: 0.68, r: 0.36 };

const arc = (cx, cy, rx, ry, from, to, steps = 26) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = (from + (to - from) * i / steps) * Math.PI / 180;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});

const line = (...points) => points.slice(1).flatMap((to, i) => {
  const from = points[i];
  return Array.from({ length: 11 }, (_, k) => [from[0] + (to[0] - from[0]) * k / 10, from[1] + (to[1] - from[1]) * k / 10]);
});

const GLYPHS = {
  0: { width: 1.62, strokes: [arc(0, 0.7, 0.5, 0.7, 0, 360, 60)] },
  1: { width: 1.2, strokes: [line([0.12, 0], [0.12, 1.4]), line([0.12, 1.4], [-0.3, 1.06])] },
  2: { width: 1.55, strokes: [[...arc(0, 0.95, 0.46, 0.45, 165, -28), ...line([0.38, 0.7], [-0.46, 0])], line([-0.46, 0], [0.5, 0])] },
  3: { width: 1.5, strokes: [arc(-0.04, 1.05, 0.43, 0.35, 162, -68), arc(-0.04, 0.37, 0.5, 0.37, 72, -160)] },
  4: { width: 1.66, strokes: [line([0.12, 1.4], [-0.54, 0.42]), line([-0.54, 0.42], [0.56, 0.42]), line([0.24, 0.86], [0.24, 0])] },
  5: { width: 1.52, strokes: [line([0.42, 1.4], [-0.36, 1.4]), line([-0.36, 1.4], [-0.42, 0.78]), arc(-0.04, 0.44, 0.48, 0.46, 138, -155)] },
  6: { width: 1.58, strokes: [arc(0, 0.44, 0.48, 0.44, 0, 360, 50), arc(0.36, 0.5, 0.84, 0.92, 176, 100)] },
  7: { width: 1.46, strokes: [line([-0.46, 1.4], [0.46, 1.4]), line([0.46, 1.4], [-0.12, 0])] },
  8: { width: 1.56, strokes: [arc(0, 1.05, 0.38, 0.35, 0, 360, 44), arc(0, 0.36, 0.48, 0.37, 0, 360, 50)] },
  9: { width: 1.58, strokes: [arc(0, 0.96, 0.48, 0.44, 0, 360, 50), arc(-0.36, 0.9, 0.84, 0.92, -4, -80)] },
  Р: { width: 1.56, strokes: [line([-0.42, 0], [-0.42, 1.4]), [...line([-0.42, 1.4], [0.06, 1.4]), ...arc(0.06, 1.03, 0.42, 0.37, 90, -90), ...line([0.06, 0.66], [-0.42, 0.66])]] },
  А: { width: 1.72, strokes: [line([-0.56, 0], [0, 1.4]), line([0, 1.4], [0.56, 0])], thin: [line([-0.36, 0.38], [0.36, 0.38])], bar: 0.2 },
  Н: { width: 1.6, strokes: [line([-0.45, 0], [-0.45, 1.4]), line([0.45, 0], [0.45, 1.4])], thin: [line([-0.45, 0.7], [0.45, 0.7])], bar: 0.22 },
  ':': { width: 0.86, strokes: [line([0, 0.28], [0, 0.281]), line([0, 1.08], [0, 1.081])] },
  '₴': {
    width: 1.86,
    radius: 0.235,
    strokes: [[...arc(0, 1.1, 0.42, 0.36, 160, -20), ...line([0.4, 0.98], [0.3, 0.86])], [...line([-0.3, 0.54], [-0.4, 0.42]), ...arc(0, 0.3, 0.42, 0.36, 160, 345)]],
    thin: [line([-0.68, 0.88], [0.68, 0.88]), line([-0.68, 0.52], [0.68, 0.52])],
  },
};

const builder = () => {
  const positions = [], normals = [], uvs = [], indices = [];
  const grid = (rows, cols, at) => {
    const base = positions.length / 3;
    for (let i = 0; i <= rows; i += 1) {
      for (let j = 0; j <= cols; j += 1) {
        const { p, n } = at(i / rows, j / cols);
        positions.push(...p);
        normals.push(...n);
        uvs.push(j / cols, i / rows);
      }
    }
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        const a = base + i * (cols + 1) + j;
        indices.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
      }
    }
  };
  const done = () => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
    geometry.setIndex(indices);
    return geometry;
  };
  return { grid, done };
};

const addTube = (build, points, radius) => {
  const last = points.length - 1;
  const closed = last > 10 && Math.hypot(points[0][0] - points[last][0], points[0][1] - points[last][1]) < 0.001;
  build.grid(last, 22, (u, v) => {
    const i = Math.round(u * last);
    const a = points[i > 0 ? i - 1 : (closed ? last - 1 : 0)], b = points[i < last ? i + 1 : (closed ? 1 : last)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / length, ny = -(b[0] - a[0]) / length;
    const c = Math.cos(v * TAU), s = Math.sin(v * TAU);
    const n = [nx * c, ny * c, s];
    return { p: [points[i][0] + n[0] * radius, points[i][1] + n[1] * radius, n[2] * radius], n };
  });
  if (!closed) {
    [points[0], points[last]].forEach(([x, y]) => build.grid(14, 22, (u, v) => {
      const n = [Math.sin(u * Math.PI) * Math.cos(v * TAU), Math.cos(u * Math.PI), -Math.sin(u * Math.PI) * Math.sin(v * TAU)];
      return { p: [x + n[0] * radius, y + n[1] * radius, n[2] * radius], n };
    }));
  }
};

export const glyphWidth = char => GLYPHS[char].width;

export const glyphGeometry = char => {
  const build = builder();
  const { strokes, thin = [], radius = STROKE, bar = 0.105 } = GLYPHS[char];
  const lift = points => points.map(([x, y]) => [x, y + STROKE]);
  strokes.forEach(points => addTube(build, lift(points), radius));
  thin.forEach(points => addTube(build, lift(points), bar));
  return build.done();
};

export const ringRadius = u => {
  const seam = Math.atan2(Math.sin(u - 0.7), Math.cos(u - 0.7));
  return RING.r * (1 + Math.sin(u * 2 + 0.6) * 0.035 + Math.sin(u * 3 + 2) * 0.02 + Math.exp(-seam * seam * 26) * 0.07);
};

export const RING_GLSL = `
float ringRadius(float u){
  float s=atan(sin(u-0.7),cos(u-0.7));
  return ${RING.r.toFixed(3)}*(1.0+sin(u*2.0+0.6)*0.035+sin(u*3.0+2.0)*0.02+exp(-s*s*26.0)*0.07);
}
float ringField(vec3 p){
  float u=atan(p.y,p.x);
  return length(vec2(length(p.xy)-${RING.R.toFixed(3)},p.z))-ringRadius(u);
}`;

export const ringPoint = (u, v, extra = 0, shape = RING) => {
  const radius = ringRadius(u) * shape.r / RING.r + extra;
  const out = shape.R + Math.cos(v) * radius;
  return [Math.cos(u) * out, Math.sin(u) * out, Math.sin(v) * radius];
};

const CRUST = [[0.96, 0.67, 0.33], [0.83, 0.42, 0.12], [0.56, 0.22, 0.05]];
const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

export const crustColor = (u, v) => {
  const side = Math.abs(Math.sin(v));
  const bake = Math.min(1, Math.max(0, side * 0.72 + Math.max(0, Math.cos(v)) * 0.3 + Math.sin(u * 5 + 1) * 0.05 + Math.sin(u * 2 - 1) * 0.08));
  return bake < 0.5 ? mix(CRUST[0], CRUST[1], bake * 2) : mix(CRUST[1], CRUST[2], (bake - 0.5) * 1.5);
};

const parametricRing = (rows, cols, radiusAt, colorAt, sideAt = (u, k) => k * TAU, shape = RING) => {
  const count = (rows + 1) * (cols + 1);
  const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3), uvs = new Float32Array(count * 2);
  const indices = [];
  for (let i = 0; i <= rows; i += 1) {
    for (let j = 0; j <= cols; j += 1) {
      const u = i / rows * TAU, v = sideAt(u, j / cols), k = i * (cols + 1) + j;
      positions.set(ringPoint(u, v, radiusAt(u, v), shape), k * 3);
      colors.set(colorAt(u, v), k * 3);
      uvs.set([i / rows * 5, j / cols * 3], k * 2);
      if (i < rows && j < cols) indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

export const ringGeometry = () => parametricRing(150, 48, () => 0, crustColor);

export const frameGeometry = shape => parametricRing(180, 48, () => 0, crustColor, undefined, shape);

export const halfGeometry = top => parametricRing(150, 26, () => 0, crustColor, (u, k) => (top ? 0 : Math.PI) + k * Math.PI);

export const cutGeometry = () => {
  const build = builder();
  build.grid(12, 150, (k, w) => {
    const u = w * TAU, across = RING.R + (k * 2 - 1) * ringRadius(u) * 0.995;
    return { p: [Math.cos(u) * across, Math.sin(u) * across, 0], n: [0, 0, 1] };
  });
  const geometry = build.done(), position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) * 0.9, position.getY(i) * 0.9);
  return geometry;
};

export const creamGeometry = () => {
  const build = builder();
  const at = (u, v) => {
    const wide = 0.4 + Math.sin(u * 7) * 0.03 + Math.sin(u * 4 + 1) * 0.04, tall = 0.13 + Math.sin(u * 9 + 2) * 0.018;
    const across = RING.R + Math.cos(v) * wide;
    return [Math.cos(u) * across, Math.sin(v) * tall + Math.sin(u * 13 + Math.cos(v) * 4) * 0.012, -Math.sin(u) * across];
  };
  build.grid(140, 30, (a, b) => {
    const u = a * TAU, v = b * TAU, p = at(u, v), du = at(u + 0.01, v), dv = at(u, v + 0.01);
    return { p, n: unit(cross(minus(du, p), minus(dv, p))) };
  });
  return build.done();
};

const minus = (a, b) => a.map((value, i) => value - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => {
  const size = Math.hypot(...v) || 1;
  return v.map(value => value / size);
};

const sheet = (rows, cols, at) => {
  const build = builder();
  build.grid(rows, cols, (a, b) => {
    const p = at(a, b);
    return { p, n: unit(cross(minus(at(a + 0.004, b), p), minus(at(a, b + 0.004), p))) };
  });
  return build.done();
};

export const leafGeometry = () => sheet(26, 300, (k, w) => {
  const u = w * TAU, r = 0.36 + k * (0.86 + Math.sin(u * 5) * 0.06), wave = k ** 2;
  return [Math.cos(u) * r, Math.sin(u * 17 + Math.sin(u * 3) * 2) * 0.1 * wave + Math.sin(u * 6 + 1) * 0.05 * wave - wave * 0.05, -Math.sin(u) * r];
});

export const salmonGeometry = () => sheet(60, 14, (k, w) => {
  const along = (k - 0.5) * 1.15, side = (w - 0.5) * (0.62 + Math.sin(k * 9) * 0.05);
  return [side + Math.sin(k * 5) * 0.04, Math.sin(k * 19) * 0.075 + Math.cos(w * 5 + k * 6) * 0.02, along * 0.8];
});

export const glazeGeometry = () => {
  const edge = u => Math.sin(u * 7) * 0.16 + Math.sin(u * 4 + 1.3) * 0.14 + Math.sin(u * 11 + 0.4) * 0.07;
  const span = 1.28;
  const reach = u => span + edge(u);
  return parametricRing(180, 40, (u, v) => {
    const t = (v - Math.PI / 2) / reach(u);
    return 0.05 * Math.sqrt(Math.max(0, 1 - t ** 6)) - 0.004;
  }, () => [1, 1, 1], (u, k) => Math.PI / 2 - Math.cos(k * Math.PI) * reach(u));
};

export const CUP = { height: 1.16, top: 0.74 };

export const cupGeometry = () => {
  const build = builder();
  const outer = h => 0.5 + 0.24 * Math.sin(Math.min(1, h * 1.12) * Math.PI / 2);
  const rib = h => 0.02 * Math.min(1, Math.max(0, (0.9 - h) * 12)) * Math.min(1, h * 9);
  const profile = (t, a) => {
    let point;
    if (t < 0.5) {
      const h = t / 0.5;
      point = [outer(h) + rib(h) * Math.cos(a * 34), h * CUP.height];
    } else if (t < 0.6) {
      const k = (t - 0.5) / 0.1 * Math.PI;
      point = [outer(1) - 0.03 + Math.cos(k) * 0.03, CUP.height + Math.sin(k) * 0.03];
    } else {
      const h = 1 - (t - 0.6) / 0.4;
      point = [Math.max(0, outer(h) - 0.06) * Math.min(1, h * 6), 0.08 + h * (CUP.height - 0.08)];
    }
    return point;
  };
  build.grid(90, 272, (t, v) => {
    const a = v * TAU, e = 0.002;
    const [r, y] = profile(t, a), [r2, y2] = profile(Math.min(1, t + e), a), [r1, y1] = profile(Math.max(0, t - e), a);
    const [ra] = profile(t, a + 0.004), [rb] = profile(t, a - 0.004);
    let nr = y2 - y1, ny = -(r2 - r1);
    const size = Math.hypot(nr, ny) || 1;
    nr /= size;
    ny /= size;
    const slope = -(ra - rb) / 0.008 / Math.max(r, 0.1);
    const c = Math.cos(a), s = Math.sin(a);
    const n = [nr * (c - slope * -s), ny, nr * (s - slope * c)];
    const length = Math.hypot(...n) || 1;
    return { p: [c * r, y, s * r], n: n.map(value => value / length) };
  });
  return build.done();
};

export const latheGeometry = (points, segments = 80) => {
  const build = builder();
  const last = points.length - 1;
  build.grid(last, segments, (t, v) => {
    const i = Math.round(t * last), a = v * TAU;
    const from = points[Math.max(0, i - 1)], to = points[Math.min(last, i + 1)];
    const size = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const nr = (to[1] - from[1]) / size, ny = -(to[0] - from[0]) / size;
    return { p: [Math.cos(a) * points[i][0], points[i][1], Math.sin(a) * points[i][0]], n: [Math.cos(a) * nr, ny, Math.sin(a) * nr] };
  });
  return build.done();
};

const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

export const random = seed => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

export const grainTexture = (size, blobs, seed, contrast) => {
  const image = canvas(size, size), context = image.getContext('2d'), next = random(seed);
  context.fillStyle = '#808080';
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < blobs; i += 1) {
    const x = next() * size, y = next() * size, r = (0.004 + next() * next() * 0.05) * size;
    const tone = next() > 0.5 ? 255 : 0;
    [-size, 0, size].forEach(dx => [-size, 0, size].forEach(dy => {
      if (x + dx > -r && x + dx < size + r && y + dy > -r && y + dy < size + r) {
        const fade = context.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        fade.addColorStop(0, `rgba(${tone},${tone},${tone},${contrast})`);
        fade.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
        context.fillStyle = fade;
        context.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }));
  }
  const texture = new CanvasTexture(image);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
};

const picture = (size, paint) => {
  const image = canvas(size, size), context = image.getContext('2d');
  paint(context, size, random(31));
  const texture = new CanvasTexture(image);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const disc = (context, x, y, r, fill) => {
  context.beginPath();
  context.arc(x, y, r, 0, TAU);
  context.fillStyle = fill;
  context.fill();
};

const petals = (context, size, count, from, to, width, fill) => Array.from({ length: count }, (_, i) => i / count * TAU).forEach(a => {
  context.save();
  context.translate(size / 2, size / 2);
  context.rotate(a);
  context.beginPath();
  context.ellipse((from + to) / 2 * size, 0, (to - from) / 2 * size, width * size, 0, 0, TAU);
  context.fillStyle = fill;
  context.fill();
  context.restore();
});

export const sliceTextures = {
  cucumber: () => picture(256, (context, size) => {
    disc(context, size / 2, size / 2, size / 2, '#4d8f2f');
    disc(context, size / 2, size / 2, size * 0.455, '#c9e88f');
    disc(context, size / 2, size / 2, size * 0.32, '#e3f3b4');
    petals(context, size, 15, 0.13, 0.27, 0.017, '#b4d77a');
    petals(context, size, 3, 0.02, 0.15, 0.02, '#cde59a');
  }),
  tomato: () => picture(256, (context, size) => {
    disc(context, size / 2, size / 2, size / 2, '#c91d14');
    disc(context, size / 2, size / 2, size * 0.46, '#f0503a');
    petals(context, size, 6, 0.12, 0.4, 0.088, '#b3160f');
    petals(context, size, 6, 0.16, 0.38, 0.06, '#e8663a');
    petals(context, size, 18, 0.24, 0.3, 0.013, '#ffd98a');
  }),
  egg: () => picture(256, (context, size) => {
    disc(context, size / 2, size / 2, size / 2, '#fffaf0');
    disc(context, size * 0.52, size * 0.5, size * 0.27, '#f2a213');
    disc(context, size * 0.51, size * 0.49, size * 0.23, '#ffc02e');
  }),
  salmon: () => picture(256, (context, size, next) => {
    context.fillStyle = '#ff7f4d';
    context.fillRect(0, 0, size, size);
    context.lineWidth = 6;
    Array.from({ length: 11 }, (_, i) => i * 25).forEach(y => {
      context.strokeStyle = `rgba(255,205,170,${0.55 + next() * 0.3})`;
      context.beginPath();
      context.moveTo(0, y);
      context.quadraticCurveTo(size / 2, y + 40, size, y - 4);
      context.stroke();
    });
  }),
  wood: () => picture(512, (context, size, next) => {
    context.fillStyle = '#a8662f';
    context.fillRect(0, 0, size, size);
    Array.from({ length: 90 }, () => next()).forEach(k => {
      context.strokeStyle = `rgba(${next() > 0.5 ? '70,32,10' : '215,150,85'},${0.1 + next() * 0.2})`;
      context.lineWidth = 1 + next() * 5;
      context.beginPath();
      context.moveTo(k * size, 0);
      context.bezierCurveTo(k * size + next() * 26 - 13, size * 0.3, k * size + next() * 26 - 13, size * 0.7, k * size, size);
      context.stroke();
    });
  }),
};

export const brickTexture = () => {
  const width = 1024, height = 512, image = canvas(width, height), context = image.getContext('2d'), next = random(19);
  context.fillStyle = '#2a0f0c';
  context.fillRect(0, 0, width, height);
  Array.from({ length: 11 }, (_, row) => row).forEach(row => Array.from({ length: 13 }, (_, col) => col).forEach(col => {
    const w = width / 12, h = height / 11, x = (col - (row % 2) / 2) * w;
    const tone = 0.62 + next() * 0.5;
    context.fillStyle = `rgb(${168 * tone},${74 * tone},${44 * tone})`;
    context.beginPath();
    context.roundRect(x + 4, row * h + 4, w - 8, h - 8, 9);
    context.fill();
  }));
  const texture = new CanvasTexture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
};

export const coffeeTexture = () => {
  const size = 512, image = canvas(size, size), context = image.getContext('2d'), next = random(77);
  const base = context.createRadialGradient(size * 0.44, size * 0.46, size * 0.04, size / 2, size / 2, size / 2);
  base.addColorStop(0, '#2a0f04');
  base.addColorStop(0.5, '#4a1f08');
  base.addColorStop(0.84, '#a85a1c');
  base.addColorStop(1, '#d79447');
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < 520; i += 1) {
    const a = next() * TAU, d = Math.sqrt(next()) * size * 0.5, r = 1 + next() * next() * 9;
    context.beginPath();
    context.arc(size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, r, 0, TAU);
    context.fillStyle = `rgba(${200 + next() * 40},${130 + next() * 50},${60 + next() * 40},${0.1 + (d / size) * 0.7})`;
    context.fill();
  }
  const texture = new CanvasTexture(image);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};
