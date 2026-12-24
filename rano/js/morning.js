export const OPEN = 7;
export const CLOSE = 11;
export const STOPS = 24;

export const HOURS = [
  { line: 'Найдешевша година: місто ще спить, а ти вже зі сніданком.', ink: '#ffe36b' },
  { line: 'Якраз дорогою на роботу. Забираєш пакет і біжиш далі.', ink: '#fff1cf' },
  { line: 'Спокійна година, коли черга вже розійшлась.', ink: '#b81f45' },
  { line: 'Останні бублики для тих, хто нікуди не поспішає.', ink: '#5b2467' },
  { line: '', ink: '#5b2467' },
];

export const TOPPINGS = [
  { id: 'mak', name: 'Мак', with: 'з маком', line: 'Класика. Маку стільки, що він лишиться на пальцях.', ink: '#2a2540', table: '#8250ee', back: '#7040e4' },
  { id: 'sezam', name: 'Сезам', with: 'з сезамом', line: 'Підсмажений, пахне горіхом і хрумтить.', ink: '#fff0c4', table: '#d83a68', back: '#cb2657' },
  { id: 'sil', name: 'Сіль і кмин', with: 'із сіллю', line: 'Крупна сіль і кмин. Найкраще до риби.', ink: '#ffffff', table: '#22b3a4', back: '#12998b' },
  { id: 'vyshnia', name: 'Вишнева глазур', with: 'з вишнею', line: 'Солодкий, рожевий, з крихтами сушеної вишні.', ink: '#ff5f95', table: '#ffd94a', back: '#ffcb2e' },
];

export const FILLINGS = [
  { id: 'losos', name: 'Лосось', with: 'з лососем', line: 'Вершковий сир, огірок, слабосолений лосось і салат.', layers: ['cream', 'cucumber', 'salmon', 'leaf'], table: '#5c59e4', back: '#4a46d6' },
  { id: 'yaitse', name: 'Яйце', with: 'з яйцем', line: 'Салат, помідор, яйце і вершковий сир.', layers: ['leaf', 'tomato', 'egg', 'cream'], table: '#ff7fa3', back: '#fb5f8b' },
  { id: 'horod', name: 'Город', with: 'з овочами', line: 'Вершковий сир, салат, багато помідора й огірка.', layers: ['cream', 'leaf', 'tomato', 'cucumber'], table: '#ffd94a', back: '#ffcb2e' },
];

const LIGHT = [
  { t: 6, table: '#3a1f55', back: '#1c0d2b', sun: '#a9a4ff', power: 1.6, sky: '#7a63b8', fill: 0.8, height: 40, side: -46 },
  { t: 7, table: '#8d4a93', back: '#4a2262', sun: '#ff9a5e', power: 5.4, sky: '#a07ac8', fill: 1.1, height: 14, side: -60 },
  { t: 8, table: '#e0567f', back: '#ab3560', sun: '#ffb27a', power: 4.8, sky: '#e79ab8', fill: 1.2, height: 24, side: -47 },
  { t: 9, table: '#ff9266', back: '#ff875c', sun: '#ffd3a4', power: 4.0, sky: '#ffc0b0', fill: 1.35, height: 35, side: -36 },
  { t: 10, table: '#ffba3a', back: '#ffb636', sun: '#ffe2b4', power: 3.4, sky: '#ffab6b', fill: 1.45, height: 46, side: -24 },
  { t: 11, table: '#ffdb48', back: '#ffdc50', sun: '#fff2d2', power: 3.0, sky: '#ffa860', fill: 1.5, height: 55, side: -10 },
];

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const blend = (a, b, k) => (typeof a === 'string'
  ? `#${channels(a).map((value, i) => Math.round(value + (channels(b)[i] - value) * k).toString(16).padStart(2, '0')).join('')}`
  : a + (b - a) * k);

export const lightAt = t => {
  const index = Math.min(LIGHT.length - 2, Math.max(0, LIGHT.findIndex(frame => frame.t > t) - 1));
  const at = t >= CLOSE ? LIGHT.length - 2 : index;
  const from = LIGHT[at], to = LIGHT[at + 1];
  const k = Math.min(1, Math.max(0, (t - from.t) / (to.t - from.t)));
  return Object.fromEntries(Object.keys(from).map(key => [key, blend(from[key], to[key], k)]));
};

const luminance = hex => {
  const [r, g, b] = channels(hex).map(value => (value / 255 <= 0.03928 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
};
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

export const PLUM = '#2f1033';
export const CREAM = '#fff6dc';
export const textOn = back => (contrast(back, PLUM) > contrast(back, CREAM) ? PLUM : CREAM);

export const slotAt = stop => {
  const minutes = OPEN * 60 + Math.min(STOPS, Math.max(0, stop)) * 10;
  const hour = Math.floor(minutes / 60), tens = (minutes % 60) / 10;
  return {
    stop, minutes, hour, tens,
    closed: hour >= CLOSE,
    label: `${hour}:${tens}0`,
    price: hour * 10 + tens,
    line: HOURS[hour - OPEN].line,
    ink: HOURS[hour - OPEN].ink,
  };
};

export const clock = minutes => {
  const whole = ((minutes % 1440) + 1440) % 1440;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};
