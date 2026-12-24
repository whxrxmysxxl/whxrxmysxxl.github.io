import { THEMES } from './themes.js';
import { createBroth } from './gl.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const narrow = matchMedia('(max-width: 860px)');
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const range = (value, a, b) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const inView = box => box.bottom > 0 && box.top < innerHeight;

const broth = createBroth($('.broth'), THEMES.tomato, calm);
let current = 'tomato';

export const setTheme = (name, x, y) => {
  if (name === current) return;
  current = name;
  const theme = THEMES[name];
  Object.entries(theme).forEach(([key, value]) => document.documentElement.style.setProperty(`--${key}`, value));
  $('meta[name="theme-color"]').content = theme.bg;
  broth.flood(theme, x, y);
};

export const sectionAtMiddle = sections => sections.find(section => {
  const box = section.getBoundingClientRect();
  return box.top <= innerHeight * .55 && box.bottom > innerHeight * .55;
});
