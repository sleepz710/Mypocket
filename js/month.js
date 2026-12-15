import { today } from './format.js';
import { icon } from './icons.js';
import { haptic } from './haptic.js';

export let month = today().slice(0, 7);
const listeners = new Set();

export function onMonthChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function shiftMonth(offset) {
  const [year, number] = month.split('-').map(Number);
  const next = today(new Date(year, number - 1 + offset, 1)).slice(0, 7);
  if (next > today().slice(0, 7)) return;
  month = next;
  haptic();
  for (const listener of listeners) listener();
  const page = document.querySelector('#app > section:not([hidden])');
  page.style.setProperty('--month-offset', `${offset * 14}px`);
  for (const block of page.querySelectorAll('.detail-summary, .day-list, .stats-summary, .stats-composition')) {
    block.classList.add('month-in');
    block.onanimationend = event => {
      if (event.target === block) block.classList.remove('month-in');
    };
    for (const animation of block.getAnimations()) animation.currentTime = 0;
  }
}

export function mountMonthPicker(container) {
  container.classList.add('month-picker', 'glass');
  container.innerHTML = `
    <button aria-label="上个月">${icon('previous', 15, 2.8)}</button>
    <span aria-live="polite"></span>
    <button aria-label="下个月">${icon('next', 15, 2.8)}</button>`;
  const [previous, label, next] = container.children;
  previous.onclick = () => shiftMonth(-1);
  next.onclick = () => shiftMonth(1);
  return date => {
    const [year, number] = month.split('-');
    label.textContent = `${year === date.slice(0, 4) ? '' : year + '年'}${Number(number)}月`;
    next.disabled = month === date.slice(0, 7);
  };
}
