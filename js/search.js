import { data, onChange } from './store.js';
import { dateLabel, formatAmount, monthDay, plainAmount, today } from './format.js';
import { openEditor } from './editor.js';
import { openEntry } from './entry.js';
import { recordRow } from './record-row.js';
import { illustration } from './illustrations.js';

// 只渲染前 100 条，关键词越具体结果越少
const limit = 100;

function search(query) {
  const names = new Map(data.categories.map(category => [category.id, category.name]));
  return data.records
    .filter(record => !record.deleted
      && `${record.note} ${names.get(record.categoryId)} ${plainAmount(record.amount)} ${record.date}`.toLowerCase().includes(query))
    .sort((first, second) => `${second.date} ${second.time}`.localeCompare(`${first.date} ${first.time}`));
}

function heading(date, now) {
  const label = dateLabel(date, now);
  const year = date.startsWith(today(now).slice(0, 4)) ? '' : `${date.slice(0, 4)}年`;
  return label === monthDay(date) ? year + label : label;
}

function renderResults(container, records) {
  const now = new Date();
  const categories = new Map(data.categories.map(category => [category.id, category]));
  const groups = new Map();
  for (const record of records.slice(0, limit)) {
    if (!groups.has(record.date)) groups.set(record.date, []);
    groups.get(record.date).push(record);
  }
  container.replaceChildren(...[...groups].map(([date, items]) => {
    const group = document.createElement('section');
    group.innerHTML = `<h2 class="day-heading"><span><b>${heading(date, now)}</b></span></h2><div class="day-records"></div>`;
    for (const record of items) group.lastElementChild.append(recordRow(record, categories.get(record.categoryId)));
    return group;
  }));
}

function summary(records) {
  const spent = records.reduce((sum, record) => sum + (record.kind === 'expense' ? record.amount : record.kind === 'refund' ? -record.amount : 0), 0);
  const more = records.length > limit ? `，只显示最近 ${limit} 笔` : '';
  return `${records.length} 笔 · 支出 ${formatAmount(spent, '¥')}${more}`;
}

export function openSearch() {
  const { body } = openEditor('搜索');
  body.classList.add('search');
  body.innerHTML = `
    <input type="search" placeholder="备注、分类、金额或日期" enterkeyhint="search">
    <p class="form-note"></p>
    <div class="search-results"></div>`;
  const [input, note, results] = body.children;

  function update() {
    const query = input.value.trim().toLowerCase();
    const records = query ? search(query) : [];
    note.textContent = records.length ? summary(records) : '';
    if (query && !records.length) {
      results.innerHTML = `<div class="details-empty form-note">${illustration('search')}没有找到</div>`;
      return;
    }
    renderResults(results, records);
  }

  input.oninput = update;
  results.onclick = event => {
    const row = event.target.closest('[data-id]');
    if (!row) return;
    openEntry({ record: data.records.find(record => record.id === row.dataset.id) });
  };
  body.closest('dialog').addEventListener('close', onChange(update));
  input.focus();
}
