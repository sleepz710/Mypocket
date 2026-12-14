import { data, addRecord, updateRecord, removeRecord, restoreRecord } from './store.js';
import { evaluate, press } from './calc.js';
import { dateLabel, formatAmount, today, nowTime } from './format.js';
import { haptic } from './haptic.js';
import { icon } from './icons.js';
import { openSheet } from './sheet.js';
import { renderTemplates } from './templates.js';
import { showToast } from './toast.js';

const keys = ['1', '2', '3', 'backspace', '4', '5', '6', '+', '7', '8', '9', '-', '.', '0', '完成'];
const keyboard = keys.map(key => {
  if (key === 'backspace') return `<button value="backspace" aria-label="删除一位">${icon('backspace', 26)}</button>`;
  return `<button value="${key}">${key === '-' ? '−' : key}</button>`;
}).join('');

function renderEntry(panel, record) {
  panel.classList.add('entry');
  panel.insertAdjacentHTML('beforeend', `
    <header>
      <button class="glass" aria-label="关闭">${icon('close', 18, 2.6)}</button>
      <div class="segment" role="group" aria-label="类型">
        <button value="expense">支出</button><button value="income">收入</button>
      </div>
      ${record ? `<button class="glass delete" aria-label="删除">${icon('trash', 20)}</button>` : '<span></span>'}
    </header>
    <div class="templates" aria-label="常用模板"></div>
    <div class="readout">
      <div class="current"><span></span><span></span></div>
      <div class="num"><div class="expression"></div><div class="amount"></div></div>
    </div>
    <div class="categories" role="group" aria-label="分类"></div>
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
    panel.querySelector('[value="完成"]').disabled = !id;
    if (!id) return;
    const category = data.categories.find(item => item.id === id);
    current.firstElementChild.innerHTML = icon(category.icon, 22);
    current.lastElementChild.textContent = category.name;
    for (const button of grid.querySelectorAll('[value]')) {
      button.setAttribute('aria-pressed', button.value === id);
    }
  }

  function renderKind(selected) {
    const { kind } = selection;
    for (const button of segment.children) button.setAttribute('aria-pressed', button.value === kind);
    templates.hidden = kind !== 'expense' || !templates.childElementCount;
    const categories = data.categories.filter(item => item.kind === kind && !item.hidden)
      .sort((first, second) => first.order - second.order);
    grid.replaceChildren();
    for (const category of categories) {
      const button = document.createElement('button');
      button.value = category.id;
      button.innerHTML = `<span>${icon(category.icon, 23)}</span>`;
      button.append(category.name);
      grid.append(button);
    }
    grid.insertAdjacentHTML('beforeend', `<button><span>${icon('edit', 23)}</span>编辑</button>`);
    grid.scrollTop = 0;
    selectCategory(selected ?? categories[0]?.id);
  }

  segment.onclick = event => {
    const button = event.target.closest('button');
    if (!button || button.value === selection.kind) return;
    haptic();
    selection.kind = button.value;
    renderKind();
  };
  grid.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    haptic();
    if (button.value) selectCategory(button.value);
    else {
      close();
      document.dispatchEvent(new Event('editcategories'));
    }
  };

  renderKind(initial.categoryId);
  return selection;
}

function bindKeyboard(panel, initial, save) {
  const amount = panel.querySelector('.amount');
  const formula = panel.querySelector('.expression');
  let expression = initial.amount ? formatAmount(initial.amount).replaceAll(',', '') : '';

  function display() {
    formula.textContent = /[+-]/.test(expression) ? expression.replaceAll('+', ' + ').replaceAll('-', ' − ') : '';
    formula.scrollLeft = formula.scrollWidth;
    amount.textContent = `¥${formatAmount(evaluate(expression))}`;
    amount.style.fontSize = '';
    if (amount.scrollWidth > amount.clientWidth) {
      amount.style.fontSize = `${Math.floor(40 * amount.clientWidth / amount.scrollWidth)}px`;
    }
  }

  function finish() {
    const total = evaluate(expression);
    if (total <= 0) {
      amount.animate([0, -7, 7, -5, 5, 0].map(offset => ({ transform: `translateX(${offset}px)` })), 280);
      return;
    }
    save(total);
  }

  panel.querySelector('.keyboard').onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    haptic();
    if (button.value === '完成') return finish();
    expression = press(expression, button.value);
    display();
  };
  display();
}

export function openEntry({ record, draft = {} } = {}) {
  const now = new Date();
  const initial = record ?? draft;
  const { panel, close } = openSheet(record ? '编辑记录' : '记一笔');
  renderEntry(panel, record);
  panel.querySelector('header button').onclick = close;
  if (record) {
    panel.querySelector('.delete').onclick = () => {
      removeRecord(record.id);
      haptic();
      close();
      showToast('已删除', () => restoreRecord(record.id));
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
  if (!record) renderTemplates(panel.querySelector('.templates'), close);
  const selection = bindCategories(panel, initial, close);
  bindKeyboard(panel, initial, amount => {
    const fields = { ...selection, amount, date: date.value, note: note.value };
    if (record) updateRecord(record.id, fields);
    else addRecord({ ...fields, time: nowTime(now), refundOf: null });
    close();
  });
}
