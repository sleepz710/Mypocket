import { data, onChange } from './store.js';
import { dateLabel, formatAmount, monthDay, today } from './format.js';
import { icon } from './icons.js';
import { haptic } from './haptic.js';
import { bindRecordActions } from './record-actions.js';
import { month, mountMonthPicker, onMonthChange } from './month.js';
import { amountsHidden, onPrivacyChange, setPrivacy } from './privacy.js';
import { summarizeMonth } from './summary.js';
import { mountReminder } from './reminder.js';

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
  const [whole, fraction] = formatAmount(expense).split('.');
  return `
    <div>
      <div class="expense-label">本月支出
        <button class="privacy" aria-label="${amountsHidden ? '显示金额' : '隐藏金额'}">${icon(amountsHidden ? 'hidden' : 'eye', 18, 1.9)}</button>
      </div>
      <div class="expense-total num">${amountsHidden ? whole : `<small>¥</small>${whole}<small>.${fraction}</small>`}</div>
    </div>
    <div class="detail-totals">
      <div>收入<b class="num income">${formatAmount(income, '+')}</b></div>
      <div>结余<b class="num">${formatAmount(balance)}</b></div>
    </div>
    ${budgetMarkup(budget)}`;
}

function recordRow(record, category) {
  const row = document.createElement('div');
  row.className = 'record-row';
  const { kind, amount, note, time } = record;
  row.innerHTML = `
    <div class="record-actions" inert><button value="edit">编辑</button><button value="delete">删除</button></div>
    <button class="record-content">
      <span class="record-icon">${icon(category.icon, 20)}</span>
      <span class="record-body">
        <span class="record-text"><span></span><span class="num"></span></span>
        ${kind === 'refund' ? '<span class="refund-tag">退款</span>' : ''}
        <span class="record-amount num ${kind === 'income' ? 'income' : ''}">${formatAmount(amount, kind === 'expense' ? '-' : '+')}</span>
      </span>
    </button>`;
  row.dataset.id = record.id;
  const tile = row.querySelector('.record-icon');
  tile.style.background = `var(--tint-${category.hue})`;
  tile.style.color = `var(--ink-${category.hue})`;
  const [title, meta] = row.querySelector('.record-text').children;
  title.textContent = note || category.name;
  meta.textContent = `${category.name} · ${time}`;
  return row;
}

function renderDays(list, days, now) {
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
    for (const record of day.records) rows.append(recordRow(record, categories.get(record.categoryId)));
    return group;
  }));
}

export function mountDetails(page) {
  page.innerHTML = `
    <header class="details-header">
      <h1 class="large-title">明细</h1><div></div>
      <button class="glass" aria-label="搜索">${icon('search', 19, 2.2)}</button>
    </header>
    <div class="backup-reminder" hidden></div>
    <div class="detail-summary"></div>
    <div class="day-list"></div>`;
  const [header, reminder, card, list] = page.children;
  const renderReminder = mountReminder(reminder);
  const resetActions = bindRecordActions(list);
  const renderMonth = mountMonthPicker(header.querySelector('div'));
  function render() {
    resetActions();
    const now = new Date();
    const date = today(now);
    const summary = summarizeMonth(data.records, month, data.settings.monthlyBudget, date);
    renderMonth(date);
    renderReminder();
    card.innerHTML = summaryMarkup(summary);
    renderDays(list, summary.days, now);
  }

  card.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    haptic();
    if (button.matches('.privacy')) setPrivacy(!amountsHidden);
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
