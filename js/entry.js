import { data, addRecord, updateRecord, removeRecord, restoreRecord, refundsFor } from './store.js';
import { evaluate, press } from './calc.js';
import { dateLabel, plainAmount, today, nowTime } from './format.js';
import { icon } from './icons.js';
import { shake } from './editor.js';
import { openSheet } from './sheet.js';
import { renderTemplates } from './templates.js';
import { showToast } from './toast.js';

const keys = ['1', '2', '3', 'backspace', '4', '5', '6', '+', '7', '8', '9', '-', '.', '0', '完成'];
const keyboard = keys.map(key => {
  if (key === 'backspace') return `<label for="haptic" class="tap" data-value="backspace" aria-label="删除一位" role="button">${icon('backspace', 26)}</label>`;
  return `<label for="haptic" class="tap" data-value="${key}" role="button">${key === '-' ? '−' : key}</label>`;
}).join('');

function renderEntry(panel, record, canRefund) {
  panel.classList.add('entry');
  panel.insertAdjacentHTML('beforeend', `
    <header>
      <button class="glass" aria-label="关闭">${icon('close', 18, 2.6)}</button>
      <div class="segment" role="group" aria-label="类型">
        <label for="haptic" class="tap" data-value="expense" role="button">支出</label><label for="haptic" class="tap" data-value="income" role="button">收入</label>
      </div>
      ${record ? `<label for="haptic" class="tap glass delete" aria-label="删除" role="button">${icon('trash', 20)}</label>` : '<span></span>'}
    </header>
    <div class="templates" aria-label="常用模板"></div>
    <div class="readout">
      <div class="current"><span></span><span></span></div>
      <div class="num"><div class="expression"></div><div class="amount"></div></div>
    </div>
    <div class="categories" role="group" aria-label="分类"></div>
    ${record ? `<div class="entry-actions">
      <label for="haptic" class="tap" role="button" data-value="copy">${icon('copy', 16, 2)}复制一笔</label>
      ${canRefund ? `<label for="haptic" class="tap" role="button" data-value="refund">${icon('refund', 16, 2)}标记退款</label>` : ''}
    </div>` : ''}
    <div class="fields">
      <label>${icon('calendar', 18, 2)}<span></span><input type="date" aria-label="日期" required></label>
      <input class="note" aria-label="备注" placeholder="添加备注" enterkeyhint="done">
    </div>
    <div class="keyboard num">${keyboard}</div>`);
}

function bindCategories(panel, initial, close) {
  const templates = panel.querySelector('.templates');
  const segment = panel.querySelector('.segment');
  const grid = panel.querySelector('.categories');
  const current = panel.querySelector('.current');
  const selection = { kind: initial.kind ?? 'expense', categoryId: initial.categoryId };

  function selectCategory(id) {
    selection.categoryId = id;
    current.hidden = !id;
    panel.querySelector('[data-value="完成"]').setAttribute('aria-disabled', !id);
    if (!id) return;
    const category = data.categories.find(item => item.id === id);
    current.firstElementChild.innerHTML = icon(category.icon, 22);
    current.lastElementChild.textContent = category.name;
    for (const button of grid.querySelectorAll('[data-value]')) {
      button.setAttribute('aria-pressed', button.dataset.value === id);
    }
  }

  function renderKind(selected) {
    const { kind } = selection;
    for (const button of segment.children) button.setAttribute('aria-pressed', button.dataset.value === kind);
    templates.hidden = kind !== 'expense' || !templates.childElementCount;
    const categories = data.categories.filter(item => item.kind === kind && !item.hidden)
      .sort((first, second) => first.order - second.order);
    grid.replaceChildren();
    for (const category of categories) {
      const button = document.createElement('label');
      button.htmlFor = 'haptic';
      button.className = 'tap';
      button.setAttribute('role', 'button');
      button.dataset.value = category.id;
      button.innerHTML = `<span>${icon(category.icon, 23)}</span>`;
      button.append(category.name);
      grid.append(button);
    }
    grid.insertAdjacentHTML('beforeend', `<label for="haptic" class="tap" role="button"><span>${icon('edit', 23)}</span>编辑</label>`);
    grid.scrollTop = 0;
    selectCategory(selected ?? categories[0]?.id);
  }

  if (selection.kind === 'refund') {
    segment.className = 'refund-title';
    segment.textContent = '退款';
    templates.hidden = grid.hidden = true;
    selectCategory(selection.categoryId);
    return selection;
  }

  segment.onclick = event => {
    const button = event.target.closest('.tap');
    if (!button || button.dataset.value === selection.kind) return;
    selection.kind = button.dataset.value;
    renderKind();
  };
  grid.onclick = event => {
    const button = event.target.closest('.tap');
    if (!button) return;
    if (button.dataset.value) {
      selectCategory(button.dataset.value);
      const tile = button.firstElementChild;
      tile.classList.add('pop');
      for (const animation of tile.getAnimations()) animation.currentTime = 0;
      tile.onanimationend = () => tile.classList.remove('pop');
    } else {
      close();
      document.dispatchEvent(new CustomEvent('editcategories', { detail: selection.kind }));
    }
  };

  renderKind(initial.categoryId);
  return selection;
}

function bindKeyboard(panel, initial, { minimum, maximum }, save) {
  const amount = panel.querySelector('.amount');
  const formula = panel.querySelector('.expression');
  let expression = initial.amount ? (initial.amount / 100).toFixed(2) : '';

  // 先写完所有 DOM，再集中读尺寸，最后才改字号：每按一个键只触发一次布局
  function display() {
    const total = evaluate(expression);
    formula.textContent = /[+-]/.test(expression) ? expression.replaceAll('+', ' + ').replaceAll('-', ' − ') : '';
    amount.textContent = plainAmount(total, '¥');
    amount.classList.toggle('zero', total === 0);
    amount.style.fontSize = '';

    const formulaWidth = formula.scrollWidth;
    const width = amount.clientWidth;
    const contentWidth = amount.scrollWidth;

    formula.scrollLeft = formulaWidth;
    if (contentWidth > width) {
      amount.style.fontSize = `${Math.floor(40 * width / contentWidth)}px`;
    }
  }

  function finish() {
    const total = evaluate(expression);
    if (total < minimum || total > maximum) {
      return shake(amount);
    }
    amount.classList.remove('shake');
    amount.classList.add('saved');
    save(total);
  }

  panel.querySelector('.keyboard').onclick = event => {
    const button = event.target.closest('.tap');
    if (!button) return;
    if (button.dataset.value === '完成') return finish();
    expression = press(expression, button.dataset.value);
    display();
  };
  display();
}

export function deleteEntry(record) {
  const refunds = refundsFor(record.id);
  removeRecord(record.id, refunds);
  showToast('已删除', () => restoreRecord(record.id, refunds));
}

function refundedTotal(expenseId, except) {
  return refundsFor(expenseId).filter(refund => refund !== except).reduce((sum, refund) => sum + refund.amount, 0);
}

export function refundable(record, refunded) {
  return record.kind === 'expense' && (refunded ?? refundedTotal(record.id)) < record.amount;
}

export function copyEntry({ kind, amount, categoryId, note, refundOf }) {
  openEntry({ draft: { kind, amount, categoryId, note, refundOf } });
}

// 退款不能多于原支出剩下的金额；已经有退款的支出，金额不能改得比已退的还少。
function amountLimits(record, expense) {
  if (expense) return { minimum: 1, maximum: expense.amount - refundedTotal(expense.id, record) };
  const refunded = record?.kind === 'expense' ? refundedTotal(record.id) : 0;
  return { minimum: Math.max(1, refunded), maximum: Infinity, hasRefunds: refunded > 0,
    canRefund: record && refundable(record, refunded) };
}

// 退款模式不显示分类网格，用这块交代退的是哪一笔、还能退多少
function showRefundInfo(panel, expense, maximum) {
  const refunded = expense.amount - maximum;
  panel.querySelector('.readout').insertAdjacentHTML('afterend', `
    <div class="refund-info">
      <div><span></span><span class="num">${plainAmount(expense.amount, '¥')}</span></div>
      <div><span class="num">${dateLabel(expense.date)} ${expense.time}</span>
        <span class="num">${refunded ? `已退 ${plainAmount(refunded, '¥')} · ` : ''}最多退 ${plainAmount(maximum, '¥')}</span></div>
    </div>`);
  const category = data.categories.find(item => item.id === expense.categoryId);
  panel.querySelector('.refund-info span').textContent = `原支出 · ${expense.note || category.name}`;
}

export function openEntry({ record, draft = {}, refundOf } = {}) {
  const now = new Date();
  const initial = record ?? (refundOf ? {
    kind: 'refund', refundOf: refundOf.id, amount: refundOf.amount - refundedTotal(refundOf.id), note: refundOf.note,
  } : draft);
  const expense = initial.kind === 'refund' ? data.records.find(item => item.id === initial.refundOf) : null;
  const limits = amountLimits(record, expense);
  const { panel, close } = openSheet(record ? '编辑记录' : '记一笔');
  renderEntry(panel, record, limits.canRefund);
  panel.querySelector('header button').onclick = close;
  if (record) {
    panel.querySelector('.entry-actions').onclick = event => {
      const button = event.target.closest('.tap');
      if (!button) return;
      close();
      if (button.dataset.value === 'copy') copyEntry(record);
      else openEntry({ refundOf: record });
    };
    panel.querySelector('.delete').onclick = () => {
      deleteEntry(record);
      close();
    };
  }

  const date = panel.querySelector('input[type=date]');
  const note = panel.querySelector('.note');
  note.value = initial.note ?? '';
  date.value = initial.date ?? today(now);
  date.onchange = () => {
    if (!date.value) date.value = today();
    date.previousElementSibling.textContent = dateLabel(date.value);
  };
  date.onchange();
  if (!record && !expense) renderTemplates(panel.querySelector('.templates'), close);
  const selection = bindCategories(panel, expense ? { kind: 'refund', categoryId: expense.categoryId } : initial, close);
  if (limits.hasRefunds) panel.querySelector('[data-value=income]').setAttribute('aria-disabled', 'true');
  if (expense) showRefundInfo(panel, expense, limits.maximum);
  bindKeyboard(panel, initial, limits, amount => {
    const fields = { ...selection, amount, date: date.value, note: note.value };
    if (record) updateRecord(record.id, fields);
    else addRecord({ ...fields, time: nowTime(now), refundOf: expense?.id ?? null });
    close();
  });
}
