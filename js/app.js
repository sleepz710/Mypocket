import { data, load, onChange } from './store.js';
import { icon } from './icons.js';
import { haptic } from './haptic.js';
import { openEntry } from './entry.js';
import { renderTemplates } from './templates.js';
import { mountDetails } from './details.js';
import { mountStats } from './stats.js';
import { setPrivacy } from './privacy.js';
import { applyAppearance } from './appearance.js';
import { mountSettings } from './settings.js';
import { openBudget } from './budget-editor.js';
import { openCategories } from './category-editor.js';
import { exportBackup, importBackup } from './backup.js';
import { exportCsv } from './csv.js';
import { enableOffline } from './offline.js';

document.addEventListener('touchstart', () => {}, { passive: true });
await load();
setPrivacy(data.settings.hideAmountsOnLaunch);
applyAppearance();
onChange(applyAppearance);

const pages = [['details', '明细', 2.2], ['stats', '统计', 2.8], ['settings', '设置']];
const app = document.querySelector('#app');
app.innerHTML = pages.map(([id, name]) => `
  <section id="${id}" hidden><h1 class="large-title">${name}</h1></section>`).join('');
app.insertAdjacentHTML('afterend', `
  <div class="dock">
    <nav class="glass" aria-label="主导航">
      ${pages.map(([id, name, stroke]) => `<button value="${id}">${icon(id, 24, stroke)}${name}</button>`).join('')}
    </nav>
    <button class="glass plus" aria-label="记一笔，长按弹出常用模板">${icon('plus', 26, 2.6)}</button>
  </div>
  <div class="menu-layer" hidden><div class="template-menu" aria-label="常用模板"></div></div>`);

const nav = document.querySelector('.dock nav');
const positions = new Map();
let current;
function selectPage(id) {
  if (current) positions.set(current, app.scrollTop);
  current = id;
  for (const button of nav.children) {
    const selected = button.value === id;
    document.getElementById(button.value).hidden = !selected;
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (id === 'stats') renderStats();
  app.scrollTop = positions.get(id) ?? 0;
}

const renderStats = mountStats(document.querySelector('#stats'));
selectPage('details');
mountDetails(document.querySelector('#details'));
mountSettings(document.querySelector('#settings'));
let transition;
document.addEventListener('pointerdown', () => transition?.skipTransition(), { passive: true });
nav.onclick = event => {
  const button = event.target.closest('button');
  if (!button || button.value === current) return;
  haptic();
  const change = () => selectPage(button.value);
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  const buttons = [...nav.children];
  document.documentElement.dataset.direction = buttons.indexOf(button) > buttons.indexOf(nav.querySelector('[aria-current]'))
    ? 'next' : 'previous';
  const active = document.startViewTransition(change);
  transition = active;
  active.finished.then(() => {
    if (transition === active) transition = null;
  });
};
document.addEventListener('editcategories', event => openCategories(event.detail));
document.addEventListener('editbudget', openBudget);
document.addEventListener('exportbackup', exportBackup);
document.addEventListener('importbackup', importBackup);
document.addEventListener('exportcsv', exportCsv);

const plus = document.querySelector('.plus');
const layer = document.querySelector('.menu-layer');
const menu = layer.firstElementChild;
let timer;
function hideMenu() {
  layer.hidden = true;
}
layer.onclick = event => {
  if (event.target === layer) hideMenu();
};
plus.oncontextmenu = event => event.preventDefault();
plus.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  plus.setPointerCapture(event.pointerId);
  timer = setTimeout(() => {
    renderTemplates(menu, hideMenu);
    layer.hidden = !menu.childElementCount;
  }, 450);
};
plus.onpointerup = plus.onpointercancel = () => clearTimeout(timer);
plus.onclick = () => {
  if (layer.hidden) openEntry();
};

function launch() {
  if (data.settings.openEntryOnLaunch && !document.querySelector('dialog[open]')) {
    hideMenu();
    openEntry();
  }
}

let leftAt;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearTimeout(timer);
    leftAt = Date.now();
  } else if (Date.now() - leftAt > 5 * 60 * 1000) {
    launch();
  }
});
launch();
enableOffline();
