import { data, onChange, saveSettings } from './store.js';
import { dateLabel, formatAmount, monthDay, today } from './format.js';
import { icon } from './icons.js';
import { bindRecordActions } from './record-actions.js';
import { month, mountMonthPicker, onMonthChange } from './month.js';
import { amountsHidden, onPrivacyChange, setPrivacy } from './privacy.js';
import { summarizeMonth } from './summary.js';
import { mountReminder } from './reminder.js';
import { recordRow } from './record-row.js';
import { openSearch } from './search.js';
import { mountCalendar } from './calendar.js';

function budgetMarkup(budget) {
  if (!budget) return '<button class="set-budget">设置月预算</button>';
  const { limit, used, progress, remaining, daily } = budget;
  const over = remaining < 0;
  const current = daily !== null;
  return `
    <div class="budget">
      <div class="budget-line">
        <span>预算 <span class="num">${formatAmount(limit, '¥').replace(/\.00$/, '')}</span></span>
        <span>已用 <b>${Math.round(used * 100)}%</b>${current ? ` · 时间过了 ${Math.round(progress * 100)}%` : ''}</span>
      </div>
      <div class="budget-track" style="--elapsed: ${progress * 100}%">
        <div style="width: clamp(0%, ${used * 100}%, 100%)"></div>
        ${current ? '<span>今天</span>' : ''}
      </div>
      <div class="budget-line">
        <span class="${over ? 'over-budget' : ''}">${over ? icon('warning', 15, 2) + '超出' : '剩余'} <span class="num">${formatAmount(Math.abs(remaining), '¥')}</span></span>
        ${current && !over ? `<span>每天可花 <b class="num">${formatAmount(daily, '¥')}</b></span>` : ''}
      </div>
    </div>`;
}

function summaryMarkup({ expense, income, balance, budget }) {
  const [whole, fraction] = formatAmount(Math.abs(expense)).split('.');
  const sign = expense < 0 ? '-' : '';
  return `
    <div>
      <div class="expense-label">本月支出
        <label for="haptic" class="tap privacy" aria-label="${amountsHidden ? '显示金额' : '隐藏金额'}" role="button">${icon(amountsHidden ? 'hidden' : 'eye', 18, 1.9)}</label>
      </div>
      <div class="expense-total num">${amountsHidden ? whole : `${sign}<small>¥</small>${whole}<small>.${fraction}</small>`}</div>
    </div>
    <div class="detail-totals">
      <div>收入<b class="num income">${formatAmount(income, '+')}</b></div>
      <div>结余<b class="num">${formatAmount(balance)}</b></div>
    </div>
    ${budgetMarkup(budget)}`;
}

function renderDays(list, { days, refundSources }, now) {
  if (!days.length) {
    list.innerHTML = '<div class="details-empty">这个月还没有记账<button>记一笔</button></div>';
    return;
  }
  const categories = new Map(data.categories.map(category => [category.id, category]));
  list.replaceChildren(...days.map(day => {
    const group = document.createElement('section');
    const label = dateLabel(day.date, now);
    const date = monthDay(day.date);
    const weekday = new Date(`${day.date}T00:00`).getDay();
    group.innerHTML = `
      <h2 class="day-heading">
        <span><b>${label === date ? '周' + '日一二三四五六'[weekday] : label}</b> ${date}</span>
        <span class="num">${day.expense ? '支出 ' + formatAmount(day.expense, '¥') : ''}</span>
      </h2>
      <div class="day-records"></div>`;
    const rows = group.lastElementChild;
    for (const record of day.records) rows.append(recordRow(record, categories.get(record.categoryId), refundSources.get(record.refundOf)));
    return group;
  }));
}

export function mountDetails(page) {
  page.innerHTML = `
    <header class="details-header">
      <h1 class="large-title">明细</h1><div></div>
      <button class="glass view-toggle"></button>
      <button class="glass" aria-label="搜索">${icon('search', 19, 2.2)}</button>
    </header>
    <div class="backup-reminder" hidden></div>
    <div class="detail-summary"></div>
    <div class="calendar" hidden></div>
    <div class="gesture-tip" hidden>
      <span>左滑一笔可以编辑、删除；<br>长按可以复制、标记退款</span>
      <label for="haptic" class="tap" role="button">知道了</label>
    </div>
    <div class="day-list"></div>`;
  const [header, reminder, card, calendar, tip, list] = page.children;
  const renderCalendar = mountCalendar(header.querySelector('.view-toggle'), calendar, list);
  header.lastElementChild.onclick = openSearch;
  const renderReminder = mountReminder(reminder);
  const { reset, previewSwipe } = bindRecordActions(list);
  tip.querySelector('.tap').onclick = () => saveSettings({ tips: { swipe: true } });
  function showPreview() {
    if (!tip.hidden) previewSwipe(list.querySelector('.record-row'));
  }
  // 冷启动时「记一笔」会盖住明细。
  document.addEventListener('close', showPreview, true);
  const renderMonth = mountMonthPicker(header.querySelector('div'));
  function render() {
    reset();
    const now = new Date();
    const date = today(now);
    const summary = summarizeMonth(data.records, month, data.settings.monthlyBudget, date);
    renderMonth(date);
    renderReminder();
    card.innerHTML = summaryMarkup(summary);
    renderCalendar(summary, date);
    if (calendar.hidden) renderDays(list, summary, now);
    tip.hidden = !calendar.hidden || !summary.days.length || data.settings.tips.swipe;
    showPreview();
  }

  card.onclick = event => {
    const button = event.target.closest('button, .tap');
    if (!button) return;
    if (button.matches('.privacy')) setTimeout(() => setPrivacy(!amountsHidden));
    else document.dispatchEvent(new Event('editbudget'));
  };
  onChange(render);
  onMonthChange(render);
  onPrivacyChange(render);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render();
  });
  render();
}
