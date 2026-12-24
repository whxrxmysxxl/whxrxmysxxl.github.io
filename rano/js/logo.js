const LETTERS = 'M14 100V14H36a22 22 0 0 1 0 44H14M92 100 118 14 144 100M101 74H135M184 14V100M234 14V100M184 56H234';

export const logoMarkup = (rise, title = 'РАНО') => `<svg viewBox="0 0 380 ${rise === null ? 114 : 150}" role="img" aria-label="${title}">
  <g transform="translate(0 ${rise === null ? 0 : 36})">
    <path d="${LETTERS}" fill="none" stroke="currentColor" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="logo-sun" style="transform:translateY(${rise === null ? 0 : (1 - rise) * 114 - 34}px)"><circle cx="322" cy="57" r="43" fill="none" stroke="var(--ring, currentColor)" stroke-width="28"/></g>
  </g>
</svg>`;

export const raiseSun = (root, rise) => {
  const sun = root.querySelector('.logo-sun');
  if (sun) sun.style.transform = `translateY(${((1 - rise) * 100 - 34).toFixed(1)}px)`;
};
