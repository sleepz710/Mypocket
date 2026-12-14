import { formatAmount } from './format.js';
import { icon } from './icons.js';

// 明细和搜索结果共用的一行账目
export function recordRow(record, category) {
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
