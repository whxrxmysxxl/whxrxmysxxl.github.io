import { mountLogos, stacked } from './logo.js';
import { DISHES, RAMEN, HEAT, TIMES, PAIRS, byId } from './data.js';
import { createSteam } from './gl.js';
import { createTable } from './table.js';
import { $, $$, calm, narrow, clamp, mix, range, inView, setTheme, sectionAtMiddle } from './stage.js';

const money = value => `${value}\u00a0грн`;
const smooth = t => t * t * (3 - 2 * t);

mountLogos();
createSteam($('.hero-steam'), '#fff1ee', calm);

const wheel = (() => {
  const root = $('.wheel'), stage = $('.wheel-stage'), copy = $('.wheel-copy'), tabs = $('.wheel-tabs');
  let active = 0, goal = 0, position = 0, velocity = 0, running = false, drag = null;

  stage.innerHTML = RAMEN.map((dish, i) => `<button type="button" class="wheel-bowl" data-i="${i}" tabindex="-1" aria-label="${dish.name}"><img src="img/${dish.id}.webp" width="960" height="960" alt="" draggable="false" loading="lazy"></button>`).join('');
  tabs.innerHTML = RAMEN.map((dish, i) => `<button type="button" data-i="${i}"><img src="img/${dish.id}-s.webp" width="480" height="480" alt="" loading="lazy"><span>${dish.name}</span></button>`).join('');
  const bowls = $$('.wheel-bowl', stage);

  const describe = () => {
    const dish = RAMEN[active];
    copy.innerHTML = `<h2><span>${dish.name.split(' ').join('</span> <span>')}</span></h2>
      <p class="wheel-line">${dish.line}</p>
      <ul class="wheel-parts">${dish.parts.map(part => `<li>${part}</li>`).join('')}</ul>
      <p class="heat" data-heat="${dish.heat}"><i></i><i></i><i></i>${HEAT[dish.heat]}</p>
      <div class="wheel-buy"><button type="button" class="button" data-add="${dish.id}">Додати за ${money(dish.price)}</button></div>`;
    $$('button', tabs).forEach((tab, i) => tab.setAttribute('aria-pressed', i === active));
  };
  const nearest = i => {
    const n = RAMEN.length;
    let delta = (i - active) % n;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    return delta;
  };
  const place = () => {
    const n = RAMEN.length, side = narrow.matches, box = stage.getBoundingClientRect();
    const size = bowls[0].offsetWidth, reach = side ? size * 1.02 : size * .98;
    bowls.forEach((bowl, i) => {
      let d = ((i - position) % n + n) % n;
      if (d > n / 2) d -= n;
      const angle = d * .62, away = Math.min(Math.abs(d), 1);
      const along = Math.sin(angle) * reach * (side ? 1.24 : 1.36), back = (1 - Math.cos(angle)) * reach * 1.5;
      const x = side ? along : back, y = side ? -back * .4 : along;
      const cx = side ? box.width / 2 : box.width * .54, cy = box.height / 2;
      bowl.style.transform = `translate(${cx + x - size / 2}px,${cy + y - size / 2}px) rotate(${d * 100}deg) scale(${mix(1, .56, smooth(away))})`;
      bowl.style.zIndex = 10 - Math.round(Math.abs(d) * 2);
      bowl.style.visibility = Math.abs(d) > 1.9 ? 'hidden' : 'visible';
    });
  };
  const step = () => {
    const pull = goal - position;
    velocity = (velocity + pull * .05) * .8;
    position += velocity;
    place();
    running = Math.abs(pull) > .0005 || Math.abs(velocity) > .0005;
    if (running && !drag) requestAnimationFrame(step);
  };
  const run = () => {
    if (calm) { position = goal; place(); return; }
    if (!running) { running = true; requestAnimationFrame(step); }
  };
  const go = i => {
    const next = (i + RAMEN.length) % RAMEN.length;
    if (next !== active) {
      goal += nearest(next);
      active = next;
      describe();
      const box = stage.getBoundingClientRect();
      if (box.top < innerHeight * .6 && box.bottom > innerHeight * .4) setTheme(RAMEN[active].theme, box.left + box.width * (narrow.matches ? .5 : .54), box.top + box.height / 2);
    }
    run();
  };

  stage.addEventListener('pointerdown', event => {
    drag = { x: event.clientX, y: event.clientY, from: position, moved: false, id: event.pointerId };
  });
  addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const delta = narrow.matches ? event.clientX - drag.x : event.clientY - drag.y;
    drag.moved ||= Math.abs(delta) > 8;
    if (drag.moved) { position = drag.from - delta / (bowls[0].offsetWidth * .9); velocity = 0; place(); }
  });
  const release = event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, from } = drag;
    const picked = event.target.closest?.('.wheel-bowl');
    drag = null;
    running = false;
    if (moved) go(active + clamp(Math.round((position - from) * 1.6), -1, 1));
    else if (picked && event.type === 'pointerup') go(Number(picked.dataset.i));
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  tabs.addEventListener('click', event => {
    const tab = event.target.closest('button');
    if (tab) go(Number(tab.dataset.i));
  });
  root.addEventListener('keydown', event => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    go(active + move);
    if (tabs.contains(document.activeElement)) $$('button', tabs)[active].focus();
  });
  addEventListener('resize', place);
  describe();
  place();
  return { theme: () => RAMEN[active].theme, bowl: id => bowls[RAMEN.findIndex(dish => dish.id === id)] };
})();

const order = { pair: [null, null], extras: [] };
const total = () => [...order.pair.filter(Boolean), ...order.extras].reduce((sum, id) => sum + byId(id).price, 0);

const syncExtras = () => $$('[data-extra]').forEach(button => {
  const on = order.extras.includes(button.dataset.extra);
  button.setAttribute('aria-pressed', on);
  button.textContent = on ? 'Прибрати' : button.dataset.label ?? 'Додати';
});
const table = createTable({ money, onDescribe: syncExtras });
const bowlOf = button => {
  const { add } = button.dataset;
  const near = [['.wheel', () => wheel.bowl(add)], ['.spin', () => table.bowl()]].find(([root]) => button.closest(root));
  return near ? near[1]() : button;
};

const drawTray = () => {
  const count = order.pair.filter(Boolean).length;
  const words = ['Оберіть дві миски', 'Додайте другу', 'Пара зібрана'];
  $$('.slot').forEach((slot, i) => {
    const dish = order.pair[i] && byId(order.pair[i]);
    slot.innerHTML = dish ? `<img src="img/${dish.id}-s.webp" width="480" height="480" alt="">` : '';
    slot.disabled = !dish;
    slot.setAttribute('aria-label', dish ? `Прибрати: ${dish.name}` : `Місце для миски ${i + 1}`);
  });
  const extras = order.extras.length ? `, і ще ${order.extras.map(id => byId(id).name.toLowerCase()).join(', ')}` : '';
  $('.tray-text').innerHTML = `<b>${words[count]}${extras}</b>${total() ? `<span>${money(total())}</span>` : ''}`;
  $('.tray').dataset.count = count;
  syncExtras();
  drawBooking();
};

const fly = (id, slot, source) => {
  if (calm || !source) return;
  const from = source.getBoundingClientRect(), to = slot.getBoundingClientRect();
  if (!from.width || !to.width) return;
  const ghost = Object.assign(new Image(), { src: `img/${id}-s.webp`, className: 'ghost', alt: '' });
  ghost.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px`;
  document.body.append(ghost);
  slot.classList.add('waiting');
  const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, scale = from.width / to.width;
  ghost.animate([
    { transform: `translate(${dx}px,${dy}px) scale(${scale}) rotate(0)` },
    { transform: `translate(${dx * .45}px,${dy * .5 - 90}px) scale(${mix(1, scale, .35)}) rotate(200deg)`, offset: .55 },
    { transform: 'none' }
  ], { duration: 720, easing: 'cubic-bezier(.5,0,.2,1)' }).finished.finally(() => { ghost.remove(); slot.classList.remove('waiting'); });
};

const addBowl = (id, source) => {
  const free = order.pair.indexOf(null);
  $('.tray').hidden = false;
  if (free < 0) {
    $('.tray-text').innerHTML = '<b>Пара вже зібрана</b><span>Натисніть миску, щоб прибрати її</span>';
    $('.tray').animate([{ translate: '0' }, { translate: '-7px' }, { translate: '7px' }, { translate: '0' }], calm ? 0 : 260);
    return;
  }
  order.pair[free] = id;
  drawTray();
  fly(id, $$('.slot')[free], source);
};
const toggleExtra = id => {
  order.extras = order.extras.includes(id) ? order.extras.filter(item => item !== id) : [...order.extras, id];
  $('.tray').hidden = false;
  drawTray();
};

document.addEventListener('click', event => {
  const add = event.target.closest('[data-add]'), extra = event.target.closest('[data-extra]'), slot = event.target.closest('.slot');
  if (add) addBowl(add.dataset.add, bowlOf(add));
  if (extra) toggleExtra(extra.dataset.extra);
  if (slot) { order.pair[slot.dataset.slot] = null; drawTray(); }
});

const FILTERS = [['Усе', () => true], ['Рамен', dish => dish.kind === 'ramen'], ['До рамену', dish => dish.kind === 'side'], ['Без м’яса', dish => dish.meatless]];
const menuList = $('.menu-list'), peek = $('.menu-peek');
$('.filters').innerHTML = FILTERS.map(([label], i) => `<button type="button" class="chip" data-filter="${i}" aria-pressed="${i === 0}">${label}</button>`).join('');
menuList.innerHTML = DISHES.map(dish => `<li data-id="${dish.id}" style="view-transition-name:dish-${dish.id}">
  <img src="img/${dish.id}-s.webp" width="480" height="480" alt="" loading="lazy">
  <h3>${dish.name}</h3>
  <div><p>${dish.line}</p><p class="contains">Містить: ${dish.contains}</p></div>
  <span class="price">${money(dish.price)}</span>
  <button type="button" class="button small" ${dish.kind === 'ramen' ? `data-add="${dish.id}"` : `data-extra="${dish.id}"`} aria-label="${dish.name}, додати">Додати</button>
</li>`).join('');

const morph = apply => {
  if (document.startViewTransition && !calm) document.startViewTransition(apply);
  else apply();
};
$('.filters').addEventListener('click', event => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  const apply = () => {
    $$('.filters .chip').forEach(item => item.setAttribute('aria-pressed', item === chip));
    $$('li', menuList).forEach(row => { row.hidden = !FILTERS[chip.dataset.filter][1](byId(row.dataset.id)); });
  };
  table.filter(FILTERS[chip.dataset.filter][1]);
  if (menuList.hidden) apply();
  else morph(apply);
});
$('.views').addEventListener('click', event => {
  const view = event.target.closest('button')?.dataset.view;
  if (!view) return;
  table.leave();
  morph(() => {
    menuList.hidden = view === 'table';
    $('.spin').hidden = view !== 'table';
    $$('.views button').forEach(button => button.setAttribute('aria-pressed', button.dataset.view === view));
  });
});

const pointer = { x: 0, y: 0, px: 0, py: 0, on: false };
const followPeek = () => {
  pointer.px = mix(pointer.px, pointer.x, .14);
  pointer.py = mix(pointer.py, pointer.y, .14);
  peek.style.transform = `translate(${pointer.px}px,${pointer.py}px) translate(-50%,-50%) rotate(${(pointer.px - innerWidth / 2) * .12}deg) scale(${pointer.on ? 1 : .2})`;
  if (pointer.on) requestAnimationFrame(followPeek);
};
if (matchMedia('(hover: hover)').matches && !calm) {
  menuList.addEventListener('pointermove', event => {
    const row = event.target.closest('li');
    if (!row) return;
    Object.assign(pointer, { x: event.clientX, y: event.clientY });
    const image = `img/${row.dataset.id}.webp`;
    if (!peek.src.endsWith(image)) peek.src = image;
    if (!pointer.on) {
      Object.assign(pointer, { on: true, px: event.clientX, py: event.clientY });
      peek.classList.add('on');
      requestAnimationFrame(followPeek);
    }
  });
  const hidePeek = () => { pointer.on = false; peek.classList.remove('on'); };
  menuList.addEventListener('pointerleave', hidePeek);
  addEventListener('scroll', hidePeek, { passive: true });
}

const DAY = 86400000;
const today = new Date();
const dayKey = date => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
const minutes = time => time.split(':').reduce((h, m) => h * 60 + Number(m), 0);
const past = (offset, time) => offset === 0 && minutes(time) <= today.getHours() * 60 + today.getMinutes() + 20;
const firstDay = TIMES.some(time => !past(0, time)) ? 0 : 1;
const days = Array.from({ length: 5 }, (_, i) => new Date(today.getTime() + (i + firstDay) * DAY));
const booking = { day: 0, time: null, seat: null };
const taken = (day, time) => {
  let seed = [...`${dayKey(days[day])}${time}`].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  const count = 1 + seed % 4;
  return new Set(Array.from({ length: count }, () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) % PAIRS; }));
};
const dayLabel = (date, i) => {
  const names = ['Сьогодні', 'Завтра'];
  return names[i + firstDay] ?? date.toLocaleDateString('uk-UA', { weekday: 'short', day: 'numeric' });
};
const freeTime = day => TIMES.find(time => !past(day + firstDay, time));

function drawBooking() {
  booking.time ??= freeTime(booking.day);
  const busy = taken(booking.day, booking.time);
  if (busy.has(booking.seat)) booking.seat = null;
  $('.days').innerHTML = days.map((date, i) => `<button type="button" class="chip" data-day="${i}" aria-pressed="${i === booking.day}">${dayLabel(date, i)}</button>`).join('');
  $('.times').innerHTML = TIMES.map(time => `<button type="button" class="chip" data-time="${time}" aria-pressed="${time === booking.time}" ${past(booking.day + firstDay, time) ? 'disabled' : ''}>${time}</button>`).join('');
  const bowls = order.pair.map(id => (id ? `<img src="img/${id}-s.webp" width="480" height="480" alt="">` : ''));
  $('.counter').innerHTML = Array.from({ length: PAIRS }, (_, i) => `<button type="button" class="seat" data-seat="${i}" aria-pressed="${i === booking.seat}" ${busy.has(i) ? 'disabled' : ''} aria-label="Пара ${i + 1}${busy.has(i) ? ', зайнято' : ''}"><span class="stools"><i>${i === booking.seat ? bowls[0] : ''}</i><i>${i === booking.seat ? bowls[1] : ''}</i></span><span class="seat-name">${i + 1}</span></button>`).join('');
  $('.booking-sum').textContent = booking.seat === null ? 'Торкніться пари стільців, щоб обрати місця.' : `Пара ${booking.seat + 1}, ${dayLabel(days[booking.day], booking.day).toLowerCase()} о ${booking.time}`;
}

$('.booking').addEventListener('click', event => {
  const button = event.target.closest('[data-day],[data-time],[data-seat]');
  if (!button) return;
  const { day, time, seat } = button.dataset;
  if (day) {
    booking.day = Number(day);
    if (past(booking.day + firstDay, booking.time)) booking.time = freeTime(booking.day);
  }
  if (time) booking.time = time;
  if (seat) booking.seat = Number(seat);
  drawBooking();
  const selector = ['day', 'time', 'seat'].filter(key => button.dataset[key]).map(key => `[data-${key}="${button.dataset[key]}"]`)[0];
  $(selector, $('.booking')).focus({ preventScroll: true });
});

$('.booking').addEventListener('submit', event => {
  event.preventDefault();
  if (booking.seat === null) {
    $('.booking-sum').textContent = 'Спершу оберіть пару стільців за стійкою.';
    $('.seat:not(:disabled)').focus();
    return;
  }
  const bowls = order.pair.filter(Boolean).map(byId), extras = order.extras.map(byId);
  const date = days[booking.day].toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  const rows = [...bowls, ...extras].map(dish => `<li><span>${dish.name}</span><span>${money(dish.price)}</span></li>`).join('');
  $('.ticket-paper').innerHTML = `<div class="ticket-logo">${stacked()}</div>
    <h2 id="ticket-title">Пара ${booking.seat + 1}</h2>
    <p class="ticket-when">${date}<br>${booking.time}</p>
    <div class="ticket-bowls">${bowls.map(dish => `<img src="img/${dish.id}-s.webp" width="480" height="480" alt="">`).join('')}</div>
    ${rows ? `<ul>${rows}<li class="sum"><span>Разом</span><span>${money(total())}</span></li></ul>` : '<p>Миски оберете на місці.</p>'}
    <p class="ticket-note">Це демо концепту. Бронювання нікуди не надіслано.</p>`;
  $('.ticket').showModal();
  $('.ticket').scrollTop = 0;
});
$('.ticket').addEventListener('click', event => { if (event.target === event.currentTarget) event.currentTarget.close(); });

const POINTS = 90;
const SHAPES = [
  (side, t) => ({ x: mix(230, 800, t) + side * mix(64, 30, t), y: mix(900, 110, t) + side * mix(46, 22, t) }),
  (side, t, phase) => ({ x: 500 + side * 95 + Math.sin(t * 8.2 - phase) * mix(40, 105, t), y: mix(940, 60, t) }),
  (side, t) => ({ x: 500 + side * 235 + Math.cos(t * Math.PI * 2 + (side > 0 ? 0 : Math.PI)) * 205, y: 480 + side * Math.sin(t * Math.PI * 2) * 205 })
];
const trio = $('.trio'), trioPaths = $$('.trio-lines path'), trioSteps = $$('.trio-steps li'), trioBowls = $$('.trio-bowl');
const TRIO_THEMES = ['naruto', 'steam', 'shoyu'];
let trioProgress = 0;

const drawTrio = now => {
  const p = trioProgress, first = range(p, .24, .42), second = range(p, .6, .78), phase = calm ? 0 : now / 700;
  trioPaths.forEach((path, i) => {
    const side = i ? 1 : -1;
    let d = '';
    for (let n = 0; n <= POINTS; n++) {
      const t = n / POINTS, a = SHAPES[0](side, t), b = SHAPES[1](side, t, phase), c = SHAPES[2](side, t);
      const x = mix(mix(a.x, b.x, first), c.x, second), y = mix(mix(a.y, b.y, first), c.y, second);
      d += `${n ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    path.setAttribute('d', d);
  });
  trioBowls.forEach((bowl, i) => {
    const show = range(p, .72 + i * .04, .86 + i * .04);
    bowl.style.transform = `translateY(-50%) rotate(${mix(-140, 0, show)}deg) scale(${show})`;
  });
  const step = p < .33 ? 0 : p < .69 ? 1 : 2;
  trioSteps.forEach((item, i) => item.classList.toggle('on', i === step));
  return TRIO_THEMES[step];
};

const heroBowl = $('.hero-bowl img'), heroLogo = $('.hero-logo'), placeFrame = $('.place-frame'), tray = $('.tray');
const sections = $$('[data-theme], .trio, .wheel');
let trioTheme = 'naruto';

const tick = now => {
  const y = window.scrollY, h = innerHeight;
  if (!calm && y < h) {
    heroBowl.style.transform = `rotate(${y * .12}deg) scale(${1 + y / h * .12})`;
    heroLogo.style.transform = `translateY(${y * .28}px)`;
  }
  const box = trio.getBoundingClientRect();
  if (inView(box)) {
    trioProgress = clamp(-box.top / (box.height - h));
    trioTheme = drawTrio(now);
  }
  const shot = placeFrame.parentElement.getBoundingClientRect();
  if (inView(shot) && !calm) {
    const open = range(h - shot.top, h * .15, h * .95);
    placeFrame.style.setProperty('--side', `${mix(narrow.matches ? 12 : 31, 0, open)}%`);
    placeFrame.style.setProperty('--round', `${mix(50, 0, open)}vw`);
    placeFrame.firstElementChild.style.transform = `scale(${mix(1.22, 1, open)})`;
  }
  const middle = sectionAtMiddle(sections);
  if (middle) setTheme(middle.dataset.theme ?? (middle === trio ? trioTheme : wheel.theme()));
  tray.hidden = !order.pair.some(Boolean) && !order.extras.length;
  tray.classList.toggle('away', $('#table').getBoundingClientRect().top < h * .7);
  requestAnimationFrame(tick);
};

drawTray();
requestAnimationFrame(tick);
document.documentElement.classList.add('ready');
