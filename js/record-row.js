import { formatAmount, monthDay } from './format.js';
import { icon } from './icons.js';

// 明细和搜索结果共用的一行账目
export function recordRow(record, category, expense) {
  const row = document.createElement('div');
  row.className = 'record-row';
  const { kind, amount, note, time } = record;
  row.innerHTML = `
    <div class="record-actions" inert><label for="haptic" class="tap" data-value="edit" role="button">编辑</label><label for="haptic" class="tap" data-value="delete" role="button">删除</label></div>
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
  const name = document.createElement('span');
  name.textContent = category.name;
  if (note) name.style.color = tile.style.color;
  meta.append(name, ` · ${time}`);
  if (expense) {
    const source = document.createElement('small');
    source.className = 'refund-source';
    source.textContent = `退自 ${monthDay(expense.date)} ${expense.note || category.name}`;
    const amount = row.querySelector('.record-amount');
    amount.prepend(row.querySelector('.refund-tag'));
    amount.append(source);
  }
  return row;
}
