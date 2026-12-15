import { data, onChange, saveSettings, clearAll } from './store.js';
import { formatAmount } from './format.js';
import { icon } from './icons.js';
import { haptic } from './haptic.js';
import { pick } from './menu.js';
import { openBudget } from './budget-editor.js';
import { openCategories } from './category-editor.js';
import { openTemplates } from './template-editor.js';
import { openRecurrings } from './recurring-editor.js';

const themes = [['iris', '鸢尾蓝', '#6266C8'], ['graphite', '石墨', '#5B5F66'], ['apricot', '杏色', '#BF7F52'], ['sage', '鼠尾草', '#5E8C74'], ['rose', '雾玫瑰', '#B06F7D']];
const appearances = [['system', '跟随系统'], ['light', '浅色'], ['dark', '深色']];
const reminders = [[7, '每周'], [14, '每两周'], [30, '每月'], [0, '关闭']];

function labelOf(options, value) {
  return options.find(([key]) => key === value)[1];
}

function lastBackup(time) {
  if (!time) return '从未备份';
  const days = Math.floor((Date.now() - time) / 86400000);
  return days ? `${days} 天前` : '今天';
}

function row(action, label, color, iconName, trailing) {
  return `
    <div class="setting-row" data-action="${action}">
      <span class="setting-tile" style="background:${color}">${icon(iconName, 18, 2)}</span>
      <span class="setting-main"><span class="setting-label">${label}</span>${trailing}</span>
    </div>`;
}

function value(text) {
  return `<span class="setting-value num">${text}</span>${icon('chevron', 14, 2.4)}`;
}

function toggle(key, label) {
  return `<button class="switch" role="switch" data-key="${key}" aria-label="${label}" aria-checked="${data.settings[key]}"><span></span></button>`;
}

function swatches() {
  return `<span class="swatches" role="radiogroup" aria-label="主题色">${themes.map(([key, name, hex]) =>
    `<button role="radio" value="${key}" aria-label="${name}" aria-checked="${data.settings.theme === key}" style="--swatch:${hex}"></button>`).join('')}</span>`;
}

function section(title, footer, rows) {
  return `<section><h2>${title}</h2><div class="setting-group">${rows.join('')}</div><p>${footer}</p></section>`;
}

function markup() {
  const { monthlyBudget, appearance, backupReminderDays, lastBackupAt } = data.settings;
  const templates = data.templates.filter(item => !item.deleted).length;
  const recurrings = data.recurrings.filter(item => !item.deleted).length;
  const records = data.records.filter(item => !item.deleted).length;
  return `
    <h1 class="large-title">设置</h1>
    ${section('记账', '打开 App 直接弹出记账键盘，记完自动收起。', [
      row('budget', '月预算', '#6266C8', 'budget', value(monthlyBudget ? formatAmount(monthlyBudget, '¥').replace(/\.00$/, '') : '未设置')),
      row('categories', '分类管理', '#BF7F52', 'category', value(`${data.categories.length} 个`)),
      row('templates', '快捷模板', '#5E8C74', 'template', value(`${templates} 个`)),
      row('recurrings', '周期账单', 'var(--recurring-tile)', 'recurring', value(`${recurrings} 个`)),
      row('toggle', '打开即记一笔', '#5B5F66', 'plus', toggle('openEntryOnLaunch', '打开即记一笔')),
    ])}
    ${section('外观与隐私', '首页点眼睛图标也能随时隐藏金额。', [
      row('theme', '主题色', '#B06F7D', 'theme', swatches()),
      row('appearance', '深色模式', '#48484A', 'moon', value(labelOf(appearances, appearance))),
      row('toggle', '打开时隐藏金额', '#47658C', 'hidden', toggle('hideAmountsOnLaunch', '打开时隐藏金额')),
    ])}
    ${section('数据', '数据只保存在这台 iPhone 上。换手机前，先导出一份备份。', [
      row('exportbackup', '导出备份', '#47658C', 'export', value(lastBackup(lastBackupAt))),
      row('importbackup', '导入备份', '#5E8C74', 'import', value('')),
      row('exportcsv', '导出 CSV 表格', '#7A6230', 'table', value('')),
      row('reminder', '备份提醒', '#BF7F52', 'reminder', value(labelOf(reminders, backupReminderDays))),
    ])}
    <button class="clear-data" data-action="clear">清空所有数据</button>
    <p class="version num">MyPocket 1.0 · 已记 ${records.toLocaleString('en-US')} 笔</p>`;
}

const actions = {
  budget: openBudget,
  categories: () => openCategories('expense'),
  templates: openTemplates,
  recurrings: openRecurrings,
  toggle: row => {
    const { key } = row.querySelector('.switch').dataset;
    saveSettings({ [key]: !data.settings[key] });
  },
  theme: (row, target) => {
    if (target.value) saveSettings({ theme: target.value });
  },
  appearance: row => pick(row, appearances, data.settings.appearance, appearance => saveSettings({ appearance })),
  reminder: row => pick(row, reminders, data.settings.backupReminderDays, days => saveSettings({ backupReminderDays: days })),
  exportbackup: () => document.dispatchEvent(new Event('exportbackup')),
  importbackup: () => document.dispatchEvent(new Event('importbackup')),
  exportcsv: () => document.dispatchEvent(new Event('exportcsv')),
  clear: () => {
    if (confirm('清空后所有账目都会删除，不能恢复。确定清空吗？')) clearAll();
  },
};

export function mountSettings(page) {
  page.classList.add('settings');
  function render() {
    page.innerHTML = markup();
  }
  page.onclick = event => {
    const row = event.target.closest('[data-action]');
    if (!row) return;
    haptic();
    actions[row.dataset.action](row, event.target.closest('button') ?? event.target);
  };
  onChange(render);
  render();
}
