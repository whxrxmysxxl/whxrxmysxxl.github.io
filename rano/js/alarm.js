import { clock } from './morning.js';

const pad = value => String(value).padStart(2, '0');
const stamp = date => `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
const later = (date, minutes) => new Date(date.getTime() + minutes * 60000);

export const visitDate = (slot, before) => {
  const date = new Date();
  date.setHours(slot.hour, slot.tens * 10, 0, 0);
  if (later(date, -before) <= new Date()) date.setDate(date.getDate() + 1);
  return date;
};

const calendar = (slot, before, bagel) => {
  const date = visitDate(slot, before);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RANO//Bublyk//UK', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${date.getTime()}-${before}@rano`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${stamp(date)}`, `DTEND:${stamp(later(date, 20))}`,
    `SUMMARY:Бублик ${bagel}\\, ${slot.price} ₴`, 'DESCRIPTION:Концепт кав’ярні РАНО. Бублика ніхто не спече\\, але зранку ти вже на ногах.',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Прокидайся\\, бублик чекає', `TRIGGER:-PT${before}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
};

export const updateAlarm = (alarm, slot, bagel) => {
  const before = Number(alarm.querySelector('input:checked').value);
  const date = visitDate(slot, before), link = alarm.querySelector('[download]');
  const today = date.toDateString() === new Date().toDateString();
  alarm.querySelector('.alarm-time').textContent = clock(slot.minutes - before);
  alarm.querySelector('.alarm-text').textContent = `${today ? 'Сьогодні' : 'Завтра'} о ${slot.label} бублик ${bagel}. З кавою ${slot.price} ₴.`;
  URL.revokeObjectURL(link.href);
  link.href = URL.createObjectURL(new Blob([calendar(slot, before, bagel)], { type: 'text/calendar;charset=utf-8' }));
};
