import { DISHES, HEAT } from './data.js';
import { createSteam } from './gl.js';
import { createGarnish } from './garnish.js';
import { $, $$, calm, narrow, clamp, mix, range, setTheme } from './stage.js';

const TURN = Math.PI * 2;
const IDLE = .2;
const RING = 1.13;
const BOWL_IN_CLOSE = .62;
const wrap = angle => angle - TURN * Math.round(angle / TURN);

export const createTable = ({ money, onDescribe }) => {
  const section = $('.menu'), root = $('.spin'), ring = $('.spin-ring'), shade = $('.spin-shade'), light = $('.spin-light');
  const steam = $('.spin-steam'), center = $('.spin-center'), close = $('.spin-close'), pause = $('.spin-pause');
  const garnish = createGarnish($('.spin-garnish'), calm);
  const items = DISHES.map((dish, i) => ({ dish, slot: -i / DISHES.length * TURN, goal: -i / DISHES.length * TURN, show: calm ? 1 : 0, on: true, lift: 0 }));
  let angle = 0, speed = 0, target = 0, zoom = 0, zoomSpeed = 0, opened = false, active = items[0], front = null, hovered = null;
  let drag = null, dragged = false, paused = calm, seen = calm, visible = false, last = 0, tossed = false, geo = {};

  $('.spin-bowls').innerHTML = items.map(({ dish }) => `<button type="button" class="spin-bowl" data-id="${dish.id}" aria-label="${dish.name}, ${money(dish.price)}"><img src="img/${dish.id}.webp" width="960" height="960" alt="" draggable="false" loading="lazy"></button>`).join('');
  $$('.spin-bowl').forEach((node, i) => { items[i].node = node; items[i].image = node.firstElementChild; });
  createSteam(steam, '#fff1ee', calm);

  const measure = () => {
    const w = root.clientWidth, h = root.clientHeight, side = narrow.matches;
    const far = side ? Math.min(w / 2 - 12, h * .37 - 14) / 1.34 : Math.min(w * .3, (h - 26) / 2.78);
    const near = side ? w * .8 : clamp(w * .42, 420, h * .86);
    const big = side ? Math.min(w * .68, h * .4) : Math.min(h * .54, w * .33);
    geo = { w, h, side, far, near, big, farY: h * (side ? .37 : .488), nearY: h * (side ? .4 : .44) - near };
    const size = near * RING * 2;
    [ring, shade, light].forEach(node => { node.style.width = node.style.height = `${size}px`; });
    root.style.setProperty('--big', `${big}px`);
    root.style.setProperty('--front', `${geo.nearY + near}px`);
    root.style.setProperty('--hub', `${geo.farY}px`);
    root.style.setProperty('--inner', `${far * 1.3}px`);
    root.style.setProperty('--low', `${geo.farY + far * 1.36 + 14}px`);
    steam.style.width = `${big * .95}px`;
    steam.style.height = `${big * 1.25}px`;
  };

  const shownItems = () => items.filter(item => item.on);
  const place = now => {
    const list = shownItems(), step = TURN / Math.max(list.length, 1);
    const radius = mix(geo.far, geo.near, zoom), cx = geo.w / 2, cy = mix(geo.farY, geo.nearY, zoom);
    const ringScale = radius / geo.near;
    ring.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%) rotate(${angle}rad) scale(${ringScale})`;
    shade.style.transform = `translate(${cx}px,${cy + mix(14, 26, zoom)}px) translate(-50%,-50%) scale(${ringScale})`;
    light.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%) scale(${ringScale})`;
    const base = mix(geo.far * (geo.side ? .62 : .67), geo.big * BOWL_IN_CLOSE, zoom), top = mix(geo.far * (geo.side ? .72 : .82), geo.big, zoom);
    let spot = { x: cx, y: cy + radius, size: top };
    items.forEach(item => {
      const at = wrap(item.slot + angle), ahead = 1 - range(Math.abs(at), 0, Math.min(step, TURN / 6));
      const size = mix(base, top, ahead) * (1 + item.lift * .13) * item.show * (geo.side ? 1 - zoom * range(Math.abs(at), 1.05, 1.5) : 1);
      const x = cx - radius * Math.sin(at), y = cy + radius * Math.cos(at);
      item.node.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${size / geo.big})`;
      item.node.style.zIndex = Math.round(ahead * 10) + (item.lift > .1 ? 12 : 1);
      item.image.style.transform = `rotate(${at}rad)`;
      item.node.style.visibility = size < 1 ? 'hidden' : 'visible';
      if (item === active) spot = { x, y, size };
    });
    const settled = range(1 - Math.abs(wrap(active.slot + angle)) / .5, 0, 1) * range(zoom, .5, 1);
    steam.style.opacity = active.dish.id === 'mochi' ? 0 : settled * .9;
    steam.style.transform = `translate(${spot.x}px,${spot.y}px) translate(-50%,-92%)`;
    garnish.paint(spot, now);
  };

  const showCenter = item => {
    if (item === front) return;
    front = item;
    center.innerHTML = `<h3>${item.dish.name}</h3><p>${money(item.dish.price)}</p>`;
  };
  const describe = () => {
    const { dish } = active, held = $$('button', close).indexOf(document.activeElement);
    const action = dish.kind === 'ramen' ? 'data-add' : 'data-extra';
    close.innerHTML = `<div class="spin-name"><h3>${dish.name}</h3><p>${dish.line}</p></div>
      <ul class="spin-parts">${dish.parts.map(part => `<li><span>${part}</span></li>`).join('')}</ul>
      <div class="spin-end">
        <div class="spin-buy"><button type="button" class="spin-step" data-step="-1" aria-label="Попередня страва"></button><button type="button" class="button" ${action}="${dish.id}" data-label="Додати за ${money(dish.price)}">Додати за ${money(dish.price)}</button><button type="button" class="spin-step next" data-step="1" aria-label="Наступна страва"></button></div>
        <p class="spin-note">${dish.heat ? `${HEAT[dish.heat]}. ` : ''}Містить: ${dish.contains}</p>
      </div>`;
    onDescribe();
    if (held >= 0) $$('button', close)[held].focus({ preventScroll: true });
  };

  const paintTheme = item => {
    const box = root.getBoundingClientRect(), body = section.getBoundingClientRect();
    section.dataset.theme = item ? item.dish.theme : 'cherry';
    const from = item ? item.node.getBoundingClientRect() : { left: box.left + geo.w / 2, top: box.top + geo.farY, width: 0, height: 0 };
    if (body.top < innerHeight * .5 && body.bottom > innerHeight * .6) setTheme(section.dataset.theme, from.left + from.width / 2, from.top + from.height / 2);
  };
  const settle = () => { if (calm) { angle = opened ? target : angle; zoom = opened ? 1 : 0; items.forEach(item => { item.slot = item.goal; item.show = item.on ? 1 : 0; }); } };
  const open = item => {
    const changed = item !== active || !opened, first = !opened;
    target = angle - wrap(item.goal + angle);
    if (changed) {
      garnish.sweep();
      active = item;
      opened = true;
      tossed = false;
      root.dataset.view = 'close';
      items.forEach(other => { other.node.tabIndex = -1; });
      hovered = null;
      describe();
      paintTheme(item);
      if (first && geo.side) $('.spin-end').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    }
    settle();
  };
  const leave = () => {
    if (!opened) return;
    const back = close.contains(document.activeElement) || document.activeElement === $('.spin-back');
    garnish.sweep();
    opened = false;
    root.dataset.view = 'all';
    items.forEach(item => { item.node.removeAttribute('tabindex'); });
    if (back) active.node.focus({ preventScroll: true });
    paintTheme(null);
    settle();
  };
  const stepBy = move => {
    const list = shownItems();
    open(list[(list.indexOf(active) + move + list.length) % list.length]);
  };
  const filter = test => {
    items.forEach(item => { item.on = test(item.dish); item.node.disabled = !item.on; });
    const list = shownItems(), first = Math.max(list.indexOf(active), 0);
    list.forEach((item, i) => {
      const goal = active.goal - (i - first) / list.length * TURN;
      item.goal = item.slot + wrap(goal - item.slot);
    });
    if (opened) open(list[first]);
    settle();
  };

  const nearest = () => shownItems().reduce((best, item) => (Math.abs(wrap(item.slot + angle)) < Math.abs(wrap(best.slot + angle)) ? item : best));
  const spin = dt => {
    if (opened) speed = (speed + (target - angle) * 58 * dt) * Math.exp(-11 * dt);
    else speed = mix(speed, paused || hovered ? 0 : IDLE, 1 - Math.exp(-1.7 * dt));
    if (!drag?.moved) angle += speed * dt;
    zoomSpeed = (zoomSpeed + ((opened ? 1 : 0) - zoom) * 60 * dt) * Math.exp(-13 * dt);
    zoom = clamp(zoom + zoomSpeed * dt, -.05, 1.05);
    const soft = 1 - Math.exp(-7 * dt);
    items.forEach((item, i) => {
      item.slot += (item.goal - item.slot) * soft;
      item.wait = seen ? (item.wait ?? i * .07) - dt : item.wait;
      if (seen && item.wait <= 0) item.show += ((item.on ? 1 : 0) - item.show) * soft;
      item.lift += ((item === hovered && !opened ? 1 : 0) - item.lift) * (1 - Math.exp(-12 * dt));
    });
  };
  const frame = now => {
    const dt = Math.min((now - last) / 1000, .04);
    last = now;
    if (visible && !document.hidden && !root.hidden) {
      if (!calm) spin(dt);
      place(now);
      showCenter(hovered ?? nearest());
      if (opened && !tossed && !drag && Math.abs(target - angle) < .1 && zoom > .7) {
        tossed = true;
        garnish.toss(active.dish.garnish, geo.side);
      }
    }
    requestAnimationFrame(frame);
  };

  const bearing = event => {
    const box = root.getBoundingClientRect();
    return Math.atan2(event.clientY - box.top - mix(geo.farY, geo.nearY, zoom), event.clientX - box.left - geo.w / 2);
  };
  root.addEventListener('pointerdown', event => {
    dragged = false;
    if (event.button || event.target.closest('.button,.spin-step,.spin-back,.spin-pause')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: bearing(event), at: event.timeStamp, moved: false, speed: 0 };
  });
  addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.moved ||= Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8;
    if (!drag.moved) return;
    const now = bearing(event), delta = wrap(now - drag.from), dt = Math.max(event.timeStamp - drag.at, 1) / 1000;
    drag.speed = mix(drag.speed, clamp(delta / dt, -9, 9), .4);
    Object.assign(drag, { from: now, at: event.timeStamp });
    angle += delta;
    dragged = true;
    root.classList.add('dragging');
  });
  const release = event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, speed: thrown, at } = drag;
    drag = null;
    root.classList.remove('dragging');
    if (!moved) return;
    speed = event.timeStamp - at < 80 ? thrown : 0;
    if (opened) {
      angle += speed * .12;
      const next = nearest();
      angle -= speed * .12;
      open(next);
    }
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  const point = event => {
    const node = event.target.closest('.spin-bowl');
    hovered = node && !opened && event.pointerType !== 'touch' ? items.find(item => item.node === node) : null;
  };
  root.addEventListener('pointerover', point);
  root.addEventListener('pointerleave', () => { hovered = null; });
  root.addEventListener('focusin', event => {
    if (event.target.matches('.spin-bowl:focus-visible')) hovered = items.find(item => item.node === event.target);
  });
  root.addEventListener('focusout', () => { hovered = null; });
  root.addEventListener('click', event => {
    if (dragged) { dragged = false; return; }
    const bowl = event.target.closest('.spin-bowl'), step = event.target.closest('.spin-step');
    if (bowl) open(items.find(item => item.node === bowl));
    if (step) stepBy(Number(step.dataset.step));
    if (event.target.closest('.spin-back')) leave();
  });
  root.addEventListener('keydown', event => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (move && opened) stepBy(move);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && visible && !$('dialog[open]')) leave();
  });
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', paused);
    pause.setAttribute('aria-label', paused ? 'Крутити стіл' : 'Зупинити стіл');
  });
  pause.hidden = calm;

  new ResizeObserver(() => { measure(); place(performance.now()); }).observe(root);
  new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    if (entries.at(-1).intersectionRatio > .3 && !seen) { seen = true; speed = 3.4; }
  }, { threshold: [0, .3] }).observe(root);
  measure();
  requestAnimationFrame(frame);

  return { filter, leave, bowl: () => active.node };
};
