import { data, onChange, saveRecurring, removeRecurring } from './store.js';
import { openEditor, shake, tile } from './editor.js';
import { bindReorder } from './reorder.js';
import { parseAmount } from './calc.js';
import { formatAmount, monthDay, today } from './format.js';
import { icon } from './icons.js';
import { catchUp, nextDate } from './recurring.js';
import { showToast } from './toast.js';

const weekdays = '一二三四五六日';

function bills() {
  return data.recurrings.filter(item => !item.deleted).sort((a, b) => a.order - b.order);
}

function schedule({ frequency, day }) {
  if (frequency === 'monthly') return `每月 ${day} 日`;
  if (frequency === 'weekly') return `每周${weekdays[day - 1]}`;
  return `每年 ${monthDay('2000-' + day)}`;
}

function billRow(item) {
  const category = data.categories.find(entry => entry.id === item.categoryId);
  const income = item.kind === 'income';
  const next = item.paused ? '已暂停' : '下次 ' + monthDay(nextDate(item));
  const row = document.createElement('div');
  row.className = 'edit-row';
  row.dataset.id = item.id;
  row.innerHTML = `
    <label for="haptic" class="tap edit-name" role="button">
      ${tile(category)}
      <span class="record-text"><span></span><span class="num">${schedule(item)} · ${next}</span></span>
      <span class="record-amount num ${income ? 'income' : ''}">${formatAmount(item.amount, income ? '+' : '')}</span>
    </label>
    <span class="handle">${icon('grip', 20, 2)}</span>`;
  row.querySelector('.record-text span').textContent = item.name;
  return row;
}

function bindKind(segment, category, item) {
  function select(kind) {
    for (const label of segment.children) label.setAttribute('aria-pressed', label.dataset.value === kind);
    const choices = data.categories.filter(entry => entry.kind === kind && (!entry.hidden || entry.id === item?.categoryId))
      .sort((a, b) => a.order - b.order);
    category.replaceChildren(...choices.map(entry => new Option(entry.name, entry.id)));
    if (kind === item?.kind) category.value = item.categoryId;
    if (!choices.length) category.add(new Option('请先启用分类', ''));
  }
  segment.onclick = event => {
    const kind = event.target.dataset.value;
    if (kind && kind !== segment.querySelector('[aria-pressed=true]').dataset.value) select(kind);
  };
  select(item?.kind ?? 'expense');
}

function bindDay(frequency, row, item) {
  const now = new Date();
  function render() {
    const current = frequency.value;
    const selected = current === item?.frequency;
    if (current === 'yearly') {
      row.innerHTML = '月日<input type="date" required>';
      row.firstElementChild.value = selected ? '2000-' + item.day : today(now);
      return;
    }
    const weekly = current === 'weekly';
    row.innerHTML = `${weekly ? '星期' : '日期'}<select></select>`;
    const select = row.firstElementChild;
    for (let i = 1; i <= (weekly ? 7 : 31); i++) {
      select.add(new Option(weekly ? '周' + weekdays[i - 1] : i + ' 日', i));
    }
    select.value = selected ? item.day : weekly ? now.getDay() || 7 : now.getDate();
  }
  frequency.onchange = render;
  render();
}

function openBill(item) {
  const { body, close } = openEditor(item ? '编辑周期账单' : '新建周期账单');
  body.classList.add('recurring');
  body.innerHTML = `
    <div class="segment" role="group" aria-label="类型">
      <label for="haptic" class="tap" role="button" data-value="expense">支出</label>
      <label for="haptic" class="tap" role="button" data-value="income">收入</label>
    </div>
    <div class="form-group">
      <label class="form-row">名称<input placeholder="例如 房租"></label>
      <label class="form-row">金额<input class="num" inputmode="decimal" placeholder="0.00"></label>
      <label class="form-row">分类<select></select></label>
      <label class="form-row">频率<select>
        <option value="monthly">每月</option><option value="weekly">每周</option><option value="yearly">每年</option>
      </select></label>
      <label class="form-row bill-day"></label>
      <label class="form-row">开始日期<input type="date" required max="9999-12-31"></label>
      <label class="form-row">备注<input placeholder="可以不填"></label>
      <label class="form-row">暂停<input type="checkbox" switch></label>
    </div>
    <label for="haptic" class="tap primary" role="button">保存</label>
    ${item ? '<label for="haptic" class="tap danger-button" role="button">删除周期账单</label>' : ''}`;
  const [name, amount, category, frequency, start, note, paused] = body.querySelectorAll('input, select');
  const dayRow = body.querySelector('.bill-day');
  name.value = item?.name ?? '';
  amount.value = item ? (item.amount / 100).toFixed(2) : '';
  frequency.value = item?.frequency ?? 'monthly';
  start.value = item?.startDate ?? today();
  note.value = item?.note ?? '';
  paused.checked = item?.paused ?? false;
  bindKind(body.querySelector('.segment'), category, item);
  bindDay(frequency, dayRow, item);

  body.querySelector('.primary').onclick = () => {
    const cents = parseAmount(amount.value);
    const day = dayRow.firstElementChild;
    if (!name.value.trim()) return shake(name);
    if (!cents) return shake(amount);
    if (!category.value) return shake(category);
    if (!day.value) return shake(day);
    if (!start.validity.valid) return shake(start);
    const saved = saveRecurring({
      id: item?.id, name: name.value.trim(), amount: cents, kind: body.querySelector('[aria-pressed=true]').dataset.value,
      categoryId: category.value, frequency: frequency.value, startDate: start.value,
      day: frequency.value === 'yearly' ? day.value.slice(-5) : Number(day.value),
      note: note.value.trim(), paused: paused.checked, order: item?.order ?? (bills().at(-1)?.order ?? -1) + 1,
    });
    close();
    if (!item && saved.startDate === today()) catchUp(showToast, [saved]);
  };
  if (item) {
    body.querySelector('.danger-button').onclick = () => {
      removeRecurring(item.id);
      close();
    };
  }
}

export function openRecurrings() {
  const { body } = openEditor('周期账单');
  body.classList.add('recurring');
  body.innerHTML = `
    <div class="edit-list"></div>
    <p class="form-note">打开 App 时自动补记到期账单。按住右边拖动调整顺序。</p>
    <label for="haptic" class="tap primary" role="button">新建周期账单</label>`;
  const [list, , create] = body.children;
  function render() {
    list.replaceChildren(...bills().map(billRow));
    list.hidden = !list.childElementCount;
  }
  list.onclick = event => {
    const label = event.target.closest('.edit-name');
    if (label) openBill(data.recurrings.find(item => item.id === label.parentElement.dataset.id));
  };
  bindReorder(list, ids => {
    const items = new Map(data.recurrings.map(item => [item.id, item]));
    ids.forEach((id, order) => {
      if (items.get(id).order !== order) saveRecurring({ id, order });
    });
  });
  create.onclick = () => openBill(null);
  body.closest('dialog').addEventListener('close', onChange(render));
  render();
}
