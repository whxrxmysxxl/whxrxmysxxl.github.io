import { mountLogos } from './logo.js';
import { THEMES } from './themes.js';
import { DISHES } from './data.js';
import { $, $$, calm, mix, range, inView, setTheme, sectionAtMiddle } from './stage.js';

mountLogos();

const lines = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const wavy = (x, amp, freq) => {
  let d = '';
  for (let y = -20; y <= 420; y += 10) d += `${d ? 'L' : 'M'}${(x + Math.sin(y * freq) * amp).toFixed(1)} ${y}`;
  return `<path d="${d}"/>`;
};
const TILES = [
  ['Палички', 'tomato', lines(5, i => `<path d="M${i * 110 - 100} 420L${i * 110 + 60} -20M${i * 110 - 66} 420L${i * 110 + 94} -20"/>`)],
  ['Пара', 'steam', lines(4, i => wavy(i * 112 + 14, 22, .032) + wavy(i * 112 + 48, 22, .032))],
  ['Локшина', 'karaage', lines(4, i => `<path d="M-20 ${i * 112 + 18}q55 -56 110 0t110 0 110 0 110 0M-20 ${i * 112 + 52}q55 -56 110 0t110 0 110 0 110 0"/>`)],
  ['Двоє', 'garlic', lines(4, i => `<circle cx="${i % 2 * 200 + 100}" cy="${Math.floor(i / 2) * 200 + 100}" r="84"/><circle cx="${i % 2 * 200 + 100}" cy="${Math.floor(i / 2) * 200 + 100}" r="50"/>`)]
];
$('.tiles').innerHTML = TILES.map(([name, theme, body]) => `<figure style="background:${THEMES[theme].bg};color:${THEMES[theme].pop}"><svg viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width="16" aria-hidden="true">${body}</svg><figcaption>${name}</figcaption></figure>`).join('');

$('.swatches').innerHTML = DISHES.map(dish => {
  const theme = THEMES[dish.theme];
  return `<button type="button" style="--c:${theme.bg};--t:${theme.ink}" data-hex="${theme.bg}" aria-label="${dish.name}, скопіювати ${theme.bg}"><img src="img/${dish.id}-s.webp" width="480" height="480" alt="" loading="lazy"><b>${dish.name}</b><span>${theme.bg}</span></button>`;
}).join('');
$('.swatches').addEventListener('click', async event => {
  const swatch = event.target.closest('button');
  if (!swatch) return;
  const label = $('span', swatch);
  const copied = await navigator.clipboard.writeText(swatch.dataset.hex).then(() => true, () => false);
  label.textContent = copied ? 'Скопійовано' : swatch.dataset.hex;
  setTimeout(() => { label.textContent = swatch.dataset.hex; }, 1400);
});

const flip = $('.flip'), arch = $('.arch'), outer = $('.outer'), inner = $('.inner'), bar = $('.bar'), steam = $$('.steam-lines path'), copy = $('.flip-copy');
const drawFlip = progress => {
  const turn = range(progress, .12, .55), cut = range(progress, .4, .68), rise = range(progress, .62, .9);
  const legs = mix(124, 50, cut);
  outer.setAttribute('d', `M6 ${legs}V50a44 44 0 0 1 88 0V${legs}`);
  inner.setAttribute('d', `M28 ${legs}V50a22 22 0 0 1 44 0V${legs}`);
  bar.style.opacity = 1 - range(progress, .34, .5);
  arch.setAttribute('transform', `translate(0 ${mix(0, 6, turn)}) rotate(${turn * 180} 50 50)`);
  steam.forEach(path => { path.style.strokeDashoffset = 1 - rise; path.style.opacity = rise > 0 ? 1 : 0; });
  copy.style.setProperty('--show', range(progress, .5, .75));
};

const sections = $$('[data-theme]');
const tick = () => {
  const box = flip.getBoundingClientRect();
  if (inView(box) && !calm) drawFlip(-box.top / (box.height - innerHeight));
  const middle = sectionAtMiddle(sections);
  if (middle) setTheme(middle.dataset.theme);
  requestAnimationFrame(tick);
};
drawFlip(calm ? 1 : 0);
requestAnimationFrame(tick);
document.documentElement.classList.add('ready');
