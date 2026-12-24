import { logoMarkup, raiseSun } from './logo.js';
import { CLOSE, FILLINGS, OPEN, STOPS, TOPPINGS, lightAt, slotAt, textOn } from './morning.js';
import { updateAlarm, visitDate } from './alarm.js';

const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
const range = $('.sun input'), eat = $('.eat'), alarm = $('.alarm'), stageBox = $('.stage');
const FLIGHT = 100;
const FLAT = ['#4a2262', '#2b0b12', '', '', '', '#2ba6ea'];
const BAKED = ['Ще сирий', 'Піднявся', 'Рум’яниться', 'Саме воно', 'Ще трохи, і буде вугілля'];

const acts = [...document.querySelectorAll('.act')].map((element, index) => {
  const length = Number(element.style.getPropertyValue('--len'));
  return { element, index, id: element.id, length, panel: element.querySelector('.panel'), flight: ['posypka', 'zamovlennia'].includes(element.id) ? 0 : FLIGHT };
});
const WORLDS = ['table', 'oven', 'kitchen', 'kitchen', 'table', 'finale'];
const [START, OVEN, DRESS, STUFF, HOUR, ORDER] = acts.map(act => act.index);

const state = { y: 0, act: -1, stop: 0, eaten: false, dawn: 0, stage: null, mode: '', sent: false };
const order = { topping: 0, filling: 0, stop: 10 };

const clamp = value => Math.min(1, Math.max(0, value));
const live = name => state.stage?.live(name);
const vh = () => acts[START].element.offsetHeight / acts[START].length;
const topOf = index => acts.slice(0, index).reduce((sum, act) => sum + act.length, 0);

const where = y => {
  const index = Math.max(0, acts.findLastIndex(act => y >= topOf(act.index) - 0.3));
  const { length, flight } = acts[index], passed = Math.max(0, y - topOf(index));
  return { index, passed, q: length ? clamp(passed / (length - flight)) : 0, fly: flight ? clamp((passed - length + flight) / flight) : 0 };
};

const glide = { frame: 0, on: false, touched: false, down: true, still: 0, held: false, step: history.state ?? 0 };
const stopGlide = () => {
  cancelAnimationFrame(glide.frame);
  glide.on = false;
};
const travel = (y, seconds = Math.min(4, 1 + Math.abs(y - scrollY / vh()) / 140), arrived = () => {}) => {
  const from = scrollY, to = y * vh(), started = performance.now();
  stopGlide();
  const move = time => {
    const k = clamp((time - started) / seconds / 1000), eased = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
    scrollTo({ top: from + (to - from) * eased, behavior: 'instant' });
    if (k < 1) {
      glide.frame = requestAnimationFrame(move);
    } else {
      glide.on = false;
      arrived();
    }
  };
  if (calm.matches || !seconds) {
    scrollTo({ top: to, behavior: 'instant' });
    arrived();
  } else {
    glide.on = true;
    move(started);
  }
};
const rest = (place, time) => {
  const ending = topOf(place.index) + acts[place.index].length;
  if (glide.on || glide.held || place.fly < 0.06 || place.fly === 1) {
    glide.still = time;
  } else if (time - glide.still > 450) {
    travel(place.fly > (glide.down ? 0.2 : 0.8) ? ending : ending - FLIGHT, 0.4 + 1.1 * (place.fly > (glide.down ? 0.2 : 0.8) ? 1 - place.fly : place.fly));
  }
};
const arriveAt = { start: 0, pich: 30, posypka: 60, nachynka: 132, zamovlennia: 0 };
const hourSpot = stop => topOf(HOUR) + stop / STOPS * (acts[HOUR].length - FLIGHT);
const spotOf = id => (id === 'chas' ? hourSpot(order.stop) : topOf(acts.find(act => act.id === id).index) + arriveAt[id]);

const say = (title, text) => {
  const words = acts[HOUR].panel.querySelector('.words'), [h2, p] = words.children;
  if (h2.textContent !== title || p.textContent !== text) {
    const next = words.cloneNode(true);
    next.children[0].textContent = title;
    next.children[1].textContent = text;
    words.replaceChildren(...next.children);
  }
};

const bagelName = () => `${TOPPINGS[order.topping].with} і ${FILLINGS[order.filling].with.slice(2)}`;

const showOrder = () => {
  const topping = TOPPINGS[order.topping], filling = FILLINGS[order.filling], slot = slotAt(order.stop);
  const today = visitDate(slot, 0).toDateString() === new Date().toDateString();
  $('.order-text').textContent = `${topping.name}, ${filling.name.toLowerCase()}, ${slot.label}`;
  $('.order-price').textContent = `${slot.price} ₴`;
  $('.topping-line').textContent = topping.line;
  $('.filling-line').textContent = filling.line;
  $('.bill-topping').textContent = topping.with;
  $('.bill-filling').textContent = filling.name.toLowerCase();
  $('.bill-time').textContent = `${today ? 'сьогодні' : 'завтра'} о ${slot.label}`;
  $('.bill-price').textContent = `${slot.price} ₴`;
  $('.done-title').textContent = state.sent ? `Чекаємо о ${slot.label}` : 'Твій сніданок';
  $('.thanks').textContent = state.sent ? 'Насправді це концепт, тож замовлення нікуди не пішло. А от будильник справжній.' : '';
  $('.place').hidden = state.sent;
};

const orderChanged = () => {
  const chip = $('.order');
  state.sent = false;
  showOrder();
  chip.classList.remove('bump');
  chip.getBoundingClientRect();
  chip.classList.add('bump');
  measure();
};

const showHour = () => {
  const slot = slotAt(state.stop);
  range.value = state.stop;
  range.setAttribute('aria-valuetext', slot.closed ? '11:00, зачинено' : `${slot.label}, ${slot.price} гривень`);
  eat.textContent = slot.closed ? 'Назад на 8:40' : state.eaten ? 'Далі, до замовлення' : `Заберу о ${slot.label}`;
  if (slot.closed) {
    say('Об 11:00 лишилась тільки дірка', 'Усе з’їли. Далі тільки завтра о 7:00.');
  } else if (state.eaten) {
    say(`${slot.price} ₴, і це разом з кавою`, `Ціна це час без нуля: ${slot.label}, ${slot.price}. Легко запам’ятати.`);
  } else {
    say(`О ${slot.label} сніданок коштує ${slot.price} ₴`, slot.line);
  }
  measureSoon();
};

const boxOf = act => {
  const words = act.panel.querySelector('.words').getBoundingClientRect(), tools = act.panel.querySelector('.tools').getBoundingClientRect();
  const shift = act.panel.getBoundingClientRect().top, width = innerWidth, height = act.panel.offsetHeight;
  const beside = act.panel.classList.contains('side') && words.width < width * 0.6;
  const between = [10, words.bottom - shift + 8, width - 10, tools.top - shift - 8];
  const above = act.index === START ? [10, 78, width - 10, words.top - shift - 6] : between;
  return beside ? [Math.max(words.right, tools.right) + 16, 78, width - 16, height - 16] : above;
};

const measure = () => {
  if (state.stage) {
    acts.forEach(act => { act.box = boxOf(act); });
    const boxes = { oven: OVEN, finale: ORDER, kitchen: state.act >= STUFF ? STUFF : DRESS, table: state.mode === 'hour' ? HOUR : START };
    Object.entries(boxes).forEach(([name, index]) => live(name)?.frame(acts[index].box));
  }
};
const measureSoon = () => requestAnimationFrame(measure);

const setMode = mode => {
  const table = live('table');
  if (table && state.mode !== mode) {
    state.mode = mode;
    measure();
    if (mode === 'hour') {
      table.topping(order.topping);
      table.slot(slotAt(state.stop), false);
    } else {
      table.name();
    }
    table.skip();
  }
};

const paintPage = tone => {
  if (paintPage.tone !== tone) {
    const text = textOn(tone);
    paintPage.tone = tone;
    root.style.setProperty('--back', tone);
    root.style.setProperty('--text', text);
    root.style.setProperty('--ring', text === '#2f1033' ? '#b8431a' : '#ffb347');
    $('meta[name=theme-color]').content = tone;
  }
};

const enter = ({ index, fly }) => {
  if (index !== state.act) {
    state.act = index;
    document.querySelectorAll('.steps a').forEach(link => link.toggleAttribute('aria-current', link.hash === `#${acts[index].id}`));
    if (state.stage) setMode(index >= DRESS ? 'hour' : 'name');
    measureSoon();
  }
  acts.forEach(act => act.panel.classList.toggle('on', act.index === index && fly < 0.06));
};

const flatTone = index => FLAT[index] || (index === DRESS ? TOPPINGS[order.topping] : index === STUFF ? FILLINGS[order.filling] : { back: lightAt(OPEN + state.stop / 6).back }).back;

const readScroll = () => {
  const y = scrollY / vh(), place = where(y);
  const hash = place.index === START ? '' : `#${acts[place.index].id}`;
  if (!glide.on && location.hash !== hash) history.replaceState(history.state, '', hash || location.pathname);
  const stop = place.index < HOUR ? 0 : place.index > HOUR ? STOPS : Math.round(place.q * STOPS);
  if (stop !== state.stop) {
    state.stop = stop;
    state.eaten = false;
    showHour();
    if (state.mode === 'hour') live('table').slot(slotAt(stop), false);
  }
  if (!state.stage) {
    enter({ ...place, fly: 0 });
    paintPage(flatTone(place.index));
  }
  return y;
};

const go = (hash, focus = false) => {
  const act = acts.find(item => `#${item.id}` === hash) ?? acts[START];
  if (location.hash !== hash) {
    glide.step += 1;
    history.pushState(glide.step, '', hash);
  }
  travel(spotOf(act.id), undefined, () => focus && requestAnimationFrame(() => act.panel.querySelector('.words').focus({ preventScroll: true })));
};

const chooseHour = () => {
  const slot = slotAt(state.stop);
  if (slot.closed) {
    travel(hourSpot(10));
  } else if (state.eaten) {
    go('#zamovlennia');
  } else {
    state.eaten = true;
    order.stop = state.stop;
    live('table')?.eat(slot);
    live('finale')?.visit(slot.minutes);
    orderChanged();
    setTimeout(() => state.eaten && showHour(), state.stage ? 1050 : 0);
  }
};

const shotOf = (index, place, base) => {
  const here = index === place.index;
  const arrive = here ? 0.5 + clamp(place.passed / 45) * 0.5 : place.fly * 0.5;
  const q = here ? place.q : 0;
  return {
    ...base, q, fly: here ? place.fly : 0, arrive: index === START || (index === STUFF && here) ? 1 : arrive,
    dress: index === DRESS ? q : Number(index === STUFF), stuff: index === STUFF ? q : 0,
  };
};

const bakeLabel = q => {
  const text = BAKED[[0.14, 0.3, 0.52, 1.01].findIndex(edge => q < edge)] ?? BAKED[4];
  const label = $('.bake');
  if (label.textContent !== text) label.textContent = text;
};

const giveUp = error => {
  console.warn(error);
  state.stage = null;
  $('.still').hidden = false;
  $('.stage canvas')?.remove();
  readScroll();
};

const run = stage => {
  const started = performance.now();
  const timing = { goal: 0, last: started, slow: 0, count: 0, density: Math.min(2, devicePixelRatio) };
  const fit = () => {
    stage.resize(stageBox.clientWidth, stageBox.clientHeight, timing.density);
    measure();
  };
  const base = { dt: 0.016, elapsed: 0, still: calm.matches };
  fit();
  state.y = readScroll();
  if (calm.matches || state.y > 1) state.dawn = 1;
  const first = WORLDS[where(state.y).index];
  const prepare = async name => {
    const act = WORLDS.lastIndexOf(name), world = stage.world(name);
    world.serve?.(order.topping, order.filling);
    world.visit?.(slotAt(order.stop).minutes);
    ['topping', 'filling'].forEach(part => name === 'kitchen' && world[part](order[part]));
    if (name === 'table') setMode(state.act >= DRESS ? 'hour' : 'name');
    measure();
    await stage.prepare(name, shotOf(act, { index: act, passed: 50, q: 0.4, fly: 0 }, base));
    world.skip?.();
    world.box.settle();
  };
  [...new Set([first, 'table', 'oven', 'kitchen', 'finale'])].reduce((queue, name) => queue.then(() => prepare(name)), Promise.resolve()).catch(giveUp);
  enter(where(state.y));
  new ResizeObserver(fit).observe(stageBox);
  document.fonts?.ready.then(measure);

  const frame = time => {
    const gap = (time - timing.last) / 1000, dt = Math.min(0.05, Math.max(0.001, gap));
    timing.last = time;
    const goal = readScroll();
    if (Math.abs(goal - timing.goal) > 0.02) {
      glide.down = goal > timing.goal;
      glide.still = time;
      timing.goal = goal;
    }
    if (!calm.matches) rest(where(goal), time);
    state.y = calm.matches || Math.abs(goal - state.y) < 0.02 ? goal : state.y + (goal - state.y) * (1 - Math.exp(-dt * 10));
    const seen = where(state.y), name = WORLDS[seen.index], shown = stage.ready.has(name);
    const next = seen.fly > 0 && stage.ready.has(WORLDS[seen.index + 1]);
    const place = calm.matches || !next ? { ...seen, fly: 0, passed: calm.matches ? 60 : seen.passed } : seen;
    const shot = { ...base, dt, elapsed: calm.matches ? 2 : (time - started) / 1000 };
    if (shown && name === 'table') state.dawn = Math.min(1, state.dawn + dt / 2.6);
    enter(calm.matches ? place : seen);
    live('table')?.time(state.mode === 'name' ? OPEN - 1 + (1 - (1 - state.dawn) ** 3) : OPEN + clamp(place.index < HOUR ? 0 : place.index > HOUR ? 1 : place.q) * (CLOSE - OPEN));
    if (next && !calm.matches) stage.peek(WORLDS[place.index + 1], shotOf(place.index + 1, place, shot));
    if (shown) stage.paint(name, shotOf(place.index, place, shot));
    stageBox.classList.toggle('on', shown);
    paintPage(shown ? stage.world(name).tone : flatTone(place.index));
    if (place.index === OVEN) bakeLabel(place.q);
    raiseSun($('.logo'), clamp(state.y / topOf(ORDER)) * 0.9 + state.dawn * 0.12);
    timing.count += 1;
    if (gap > 0.024 && gap < 0.2) timing.slow += 1;
    if (timing.count === 90) {
      if (timing.slow > 45 && timing.density > 1) {
        timing.density = Math.max(1, timing.density - 0.5);
        fit();
      }
      timing.count = 0;
      timing.slow = 0;
    }
    if (state.stage) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  const point = event => [event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2];
  const overRing = event => state.act === HOUR && !event.target.closest('.dock') && stage.ready.has('table') && live('table').hits(...point(event));
  addEventListener('pointermove', event => {
    const world = live(WORLDS[state.act]);
    if (event.pointerType === 'mouse' && !calm.matches) {
      world?.pointer(...point(event));
      document.body.style.cursor = !alarm.open && overRing(event) ? 'pointer' : '';
    }
    if (event.buttons && event.target.closest('.day') && !event.target.closest('.tools')) world?.drag?.(event.movementX);
  }, { passive: true });
  $('.day').addEventListener('click', event => overRing(event) && chooseHour());
};

history.scrollRestoration = 'manual';
$('.logo').innerHTML = logoMarkup(0, 'РАНО, на початок');
root.style.setProperty('--ring', '#ffb347');
const wanted = (params.get('t') ?? '').match(/^(\d+)[:.-](\d)/);
const named = acts.find(act => `#${act.id}` === location.hash);
const land = () => travel(wanted ? hourSpot((wanted[1] - OPEN) * 6 + Number(wanted[2])) : named ? spotOf(named.id) : 0, 0);
land();
if (named) addEventListener('load', () => glide.touched || land(), { once: true });
showOrder();
showHour();

const pick = (name, act) => document.querySelectorAll(`input[name=${name}]`).forEach(input => {
  input.checked = Number(input.value) === order[name];
  input.addEventListener('change', () => {
    order[name] = Number(input.value);
    live('kitchen')?.[name](order[name]);
    live('finale')?.serve(order.topping, order.filling);
    if (name === 'topping') live('table')?.topping(order.topping);
    if (state.stage && act === STUFF && where(state.y).q > 0.6) travel(spotOf('nachynka'), 0.9);
    orderChanged();
    readScroll();
  });
});
pick('topping', DRESS);
pick('filling', STUFF);

document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  glide.touched = true;
  go(link.hash, event.detail === 0);
}));
['wheel', 'touchstart', 'keydown'].forEach(type => addEventListener(type, event => {
  glide.touched = true;
  glide.held = type === 'touchstart';
  if (type === 'touchstart' || Math.abs(event.deltaY) > 3) stopGlide();
}, { passive: true }));
['touchend', 'touchcancel'].forEach(type => addEventListener(type, () => { glide.held = false; }, { passive: true }));
addEventListener('popstate', ({ state: step }) => {
  const id = (location.hash || '#start').slice(1), repeat = id === acts[state.act]?.id && (step ?? 0) < glide.step;
  glide.step = step ?? 0;
  if (repeat) {
    history.back();
  } else {
    travel(spotOf(id));
  }
});
range.addEventListener('input', () => {
  stopGlide();
  scrollTo({ top: hourSpot(Number(range.value)) * vh(), behavior: 'instant' });
});
eat.addEventListener('click', chooseHour);
$('.stoke').addEventListener('click', () => live('oven')?.stoke());
$('.place').addEventListener('click', () => {
  state.sent = true;
  showOrder();
  measure();
  live('finale')?.ring();
  $('.wake').focus();
});
$('.wake').addEventListener('click', () => {
  updateAlarm(alarm, slotAt(order.stop), bagelName());
  alarm.showModal();
});
alarm.addEventListener('change', () => updateAlarm(alarm, slotAt(order.stop), bagelName()));
alarm.addEventListener('click', event => event.target === alarm && alarm.close());
addEventListener('scroll', () => state.stage || readScroll(), { passive: true });

import('./stage.js').then(({ createStage }) => {
  state.stage = createStage($('.stage canvas'));
  run(state.stage);
}).catch(giveUp);
