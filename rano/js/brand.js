import { logoMarkup, raiseSun } from './logo.js';
import { lightAt, textOn } from './morning.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = document.querySelector('.big-logo');
hero.innerHTML = logoMarkup(calm ? 0.66 : 0);

const tones = [
  ['7:00', '#4a2262', 'Темна слива'],
  ['8:00', '#ab3560', 'Малина'],
  ['9:00', '#ff875c', 'Абрикос'],
  ['10:00', '#ffb636', 'Мед'],
  ['11:00', '#ffdc50', 'Масло'],
];

document.querySelector('.strip').innerHTML = tones.map(([time], i) => {
  const { back } = lightAt(7 + i), text = textOn(back);
  return `<li style="background:${back};color:${text};--ring:${i < 2 ? '#ffb347' : '#a3301a'}">${logoMarkup(0.13 + i * 0.2175, `РАНО о ${time}`)}<span>${time}</span></li>`;
}).join('');

document.querySelector('.swatches').innerHTML = tones.map(([, tone, name]) => `<li><i style="--tone:${tone}"></i>${name}<br>${tone.toUpperCase()}</li>`).join('');

document.querySelector('[data-mark]').innerHTML = logoMarkup(null).replace('<svg ', '<svg width="120" height="37" style="color:#fff6dc;--ring:#ffe36b" ');

if (!calm) {
  let rise = 0;
  const started = performance.now();
  const frame = time => {
    const intro = 1 - (1 - Math.min(1, (time - started) / 1500)) ** 3;
    const target = intro * 0.6 + Math.min(1, scrollY / (innerHeight * 0.7)) * 0.4;
    rise += (target - rise) * 0.14;
    raiseSun(hero, rise);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
