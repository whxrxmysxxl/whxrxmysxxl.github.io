const LETTERS = {
  p: ['M6 124V6H94V124', 'M28 124V28H72V124'],
  a: ['M6 124V50a44 44 0 0 1 88 0V124', 'M28 124V50a22 22 0 0 1 44 0V124', 'M28 84H72'],
  r: ['M6 124V6H55a39 39 0 0 1 0 78H28V124', 'M28 45V28H55a17 17 0 0 1 0 34H28V40']
};

const letter = (key, x, y) => `<g transform="translate(${x} ${y})">${LETTERS[key].map(d => `<path pathLength="1" d="${d}"/>`).join('')}</g>`;

const svg = (box, body, title) => `<svg viewBox="${box}" fill="none" stroke="currentColor" stroke-width="12" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>${body}</svg>`;

export const wordmark = title => svg('0 0 454 124', ['p', 'a', 'r', 'a'].map((key, i) => letter(key, i * 118, 0)).join(''), title);

export const stacked = title => svg('0 0 218 266', letter('p', 0, 0) + letter('a', 118, 0) + letter('r', 0, 142) + letter('a', 118, 142), title);

export const mark = title => svg('0 0 100 124', '<path pathLength="1" d="M39 58C25 45 53 33 39 20 34 15 34 8 38 2"/><path pathLength="1" d="M61 58C47 45 75 33 61 20 56 15 56 8 60 2"/><path pathLength="1" d="M6 74a44 44 0 0 0 88 0"/><path pathLength="1" d="M28 74a22 22 0 0 0 44 0"/>', title);

const MARKS = { wordmark, stacked, mark };

export const mountLogos = (root = document) => {
  root.querySelectorAll('[data-logo]').forEach(node => {
    node.innerHTML = MARKS[node.dataset.logo](node.dataset.title);
  });
};
