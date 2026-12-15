import { data, onChange, saveSettings, clearAll } from './store.js';
import { formatAmount, today } from './format.js';
import { onPrivacyChange } from './privacy.js';
import { summarizeOverview } from './summary.js';
import { icon } from './icons.js';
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
  const tag = action === 'toggle' ? 'label' : 'div';
  return `
    <${tag} class="setting-row" data-action="${action}">
      <span class="setting-tile" style="background:${color}">${icon(iconName, 18, 2)}</span>
      <span class="setting-main"><span class="setting-label">${label}</span>${trailing}</span>
    </${tag}>`;
}

function value(text) {
  return `<span class="setting-value num">${text}</span>${icon('chevron', 14, 2.4)}`;
}

function toggle(key, label) {
  return `<input type="checkbox" switch class="switch" data-key="${key}" aria-label="${label}" ${data.settings[key] ? 'checked' : ''}>`;
}

function swatches() {
  return `<span class="swatches" role="group" aria-label="主题色">${themes.map(([key, name, hex]) =>
    `<label for="haptic" class="tap" data-value="${key}" aria-label="${name}" aria-pressed="${data.settings.theme === key}" style="--swatch:${hex}" role="button"></label>`).join('')}</span>`;
}

function section(title, footer, rows) {
  return `<section><h2>${title}</h2><div class="setting-group">${rows.join('')}</div><p>${footer}</p></section>`;
}

function overview() {
  const { count, days, expense, balance, average } = summarizeOverview(data.records, today());
  return `
    <div class="setting-group overview">
      <header>
        <img src="icons/icon-180.png" width="56" height="56" alt="">
        <div><b>MyPocket</b>已记 ${count.toLocaleString('en-US')} 笔 · 用了 ${days} 天</div>
      </header>
      <div class="overview-totals">
        <div>本月支出<b class="num">${formatAmount(expense, '¥')}</b></div>
        <div>本月结余<b class="num">${formatAmount(balance, '¥')}</b></div>
        <div>日均<b class="num">${formatAmount(average, '¥')}</b></div>
      </div>
    </div>`;
}

function markup() {
  const { monthlyBudget, appearance, backupReminderDays, lastBackupAt } = data.settings;
  const templates = data.templates.filter(item => !item.deleted).length;
  const recurrings = data.recurrings.filter(item => !item.deleted).length;
  return `
    <h1 class="large-title">设置</h1>
    ${overview()}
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
    <p class="version num">MyPocket 1.0</p>`;
}

const actions = {
  budget: openBudget,
  categories: () => openCategories('expense'),
  templates: openTemplates,
  recurrings: openRecurrings,
  theme: (row, target) => {
    const swatch = target.closest('.tap');
    if (swatch) setTimeout(() => saveSettings({ theme: swatch.dataset.value }));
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
  // saveSettings 同步通知订阅者，保留正在滑动的系统开关。
  let switching = false;
  page.onchange = ({ target }) => {
    switching = true;
    saveSettings({ [target.dataset.key]: target.checked });
    switching = false;
  };
  // 隐藏时只记下需要重渲染，切回来再渲染；系统开关正在滑动时不重建，否则动画会被打断
  let dirty = true;
  function refresh() {
    if (page.hidden || !dirty) return;
    dirty = false;
    page.innerHTML = markup();
  }
  function invalidate() {
    if (switching) return;
    dirty = true;
    refresh();
  }
  page.onclick = event => {
    const row = event.target.closest('[data-action]');
    if (!row || row.dataset.action === 'toggle') return;
    actions[row.dataset.action](row, event.target);
  };
  onChange(invalidate);
  onPrivacyChange(invalidate);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) invalidate();
  });
  return refresh;
}
