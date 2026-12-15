import { data, onChange } from './store.js';
import { month, mountMonthPicker, onMonthChange, shiftMonth } from './month.js';
import { onPrivacyChange } from './privacy.js';
import { formatAmount, today } from './format.js';
import { ringArcs, summarizeStats, summarizeYear } from './summary.js';
import { icon } from './icons.js';
import { illustration } from './illustrations.js';

function comparison({ current, change, monthly }) {
  if (change === null) return '';
  const arrow = change === 0 ? '' : icon('down', 13, 2.6);
  const direction = change > 0 ? '增加' : change < 0 ? '减少' : '持平';
  return `<span class="stats-change ${change > 0 ? 'up' : ''}"><span>·</span>比${monthly ? '去年' : '上月'}${current ? '同期' : ''}
    <span aria-label="${direction}">${arrow}</span>${Math.round(Math.abs(change) * 100)}%</span>`;
}

function columnPosition(day, length) {
  return `${(day - .5) / length * 100}%`;
}

function bindChart(chart, { daily, monthly, selected, elapsed }, openMonth) {
  const values = monthly ?? daily;
  const columns = chart.querySelector('.stats-bars').children;
  const pill = chart.querySelector('.stats-pill span');
  let active = selected;
  function select(day) {
    columns[active - 1].classList.remove('selected');
    active = day;
    columns[day - 1].classList.add('selected');
    pill.textContent = `${day}${monthly ? '月' : '日'} · ${formatAmount(values[day - 1], '¥')}`;
    pill.parentElement.style.setProperty('--position', columnPosition(day, values.length));
  }
  select(selected);
  let dragging, drill, future;
  chart.onclick = event => {
    if (dragging || future) event.preventDefault();
    else if (drill) setTimeout(() => openMonth(active));
  };
  chart.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragging = false;
    chart.setPointerCapture(event.pointerId);
    const { left, width } = chart.getBoundingClientRect();
    const onPill = event.target === pill;
    const column = x => Math.floor((x - left) / width * values.length) + 1;
    const start = Math.max(1, column(event.clientX));
    future = !onPill && start > elapsed;
    drill = monthly && (onPill || (start === active && event.target.closest('.stats-plot')));
    function move(pointer) {
      if (pointer.pointerId !== event.pointerId) return;
      if (Math.abs(pointer.clientX - event.clientX) > 10) dragging = true;
      if (!dragging) return;
      const day = Math.max(1, Math.min(elapsed, column(pointer.clientX)));
      if (day !== active) select(day);
    }
    if (!onPill && !future && start !== active) select(start);
    chart.onpointermove = move;
    chart.onlostpointercapture = end => {
      if (end.pointerId === event.pointerId) chart.onpointermove = null;
    };
  };
}

function chartMarkup({ daily, monthly, average, elapsed, hasData, scale }) {
  const values = monthly ?? daily;
  const { maximum, ticks } = scale;
  const height = amount => `${Math.max(0, amount) / maximum * 100}%`;
  const grid = ticks.map(amount => `
    <div class="stats-grid" style="bottom:${height(amount)}">
      <span>${formatAmount(amount).replace(/,|\.00$/g, '')}</span>
    </div>`).join('');
  const labels = monthly ? values.map((_, i) => i + 1) : [1, 8, 15, 22, 29].filter(day => day <= values.length);
  const dates = labels.map(day =>
    `<span style="left:${columnPosition(day, values.length)}">${day}${monthly ? '' : '日'}</span>`).join('');
  const bars = hasData ? values.map((amount, index) => index >= elapsed
    ? '<div class="future"></div>'
    : `<div><span style="height:${height(amount)}"></span></div>`).join('') : '';
  return `
    <label ${hasData ? 'for="haptic" role="button"' : ''} class="stats-chart num ${hasData ? 'tap' : ''} ${monthly ? 'annual' : ''}" style="--digits:${String(maximum / 100).length}ch">
      ${hasData ? '<div class="stats-pill"><span role="status"></span></div>' : ''}
      <div class="stats-plot">
        ${grid}
        ${hasData ? `<div class="stats-average" style="bottom:${height(average)}"></div>
          <div class="stats-bars">${bars}</div>` : ''}
      </div>
      <div class="stats-dates">${dates}</div>
    </label>`;
}

function categoryRow({ category, amount, share }, index) {
  const row = document.createElement(share === null ? 'div' : 'label');
  row.className = 'stats-row';
  if (share !== null) {
    row.htmlFor = 'haptic';
    row.classList.add('tap');
    row.setAttribute('role', 'button');
    row.setAttribute('aria-pressed', false);
    row.dataset.slice = index;
  }
  row.innerHTML = `
    <span class="record-icon">${icon(category.icon, 20)}</span>
    <div class="stats-body">
      <div class="stats-category">
        <div><span></span> <span class="num">${share === null ? '' : (share * 100).toFixed(1) + '%'}</span></div>
        ${share === null ? '' : `<div class="stats-track"><div style="width:${share * 100}%"></div></div>`}
      </div>
      <b class="num">${formatAmount(amount)}</b>
    </div>`;
  row.querySelector('.stats-category span').textContent = category.name;
  const tile = row.firstElementChild;
  tile.style.background = `var(--tint-${category.hue})`;
  tile.style.color = `var(--ink-${category.hue})`;
  return row;
}

function ringMarkup(rows) {
  const arcs = rows.length > 1 ? ringArcs(rows) : [];
  const segments = rows.map(({ category, others }, index) => {
    const color = others ? '--label-3' : '--ink-' + category.hue;
    const shape = rows.length === 1 ? 'circle cx="66" cy="66" r="57"' : `path d="${arcs[index]}"`;
    return `<${shape} data-slice="${index}" stroke="var(${color})"/>`;
  });
  return `
    <div class="stats-ring">
      <label for="haptic" class="tap" role="button" aria-label="选择分类">
        <svg width="132" height="132" viewBox="0 0 132 132" fill="none" stroke-width="18" stroke-linecap="round">
          ${segments.join('')}
        </svg>
      </label>
      <div role="status"><span></span><b class="num"></b></div>
    </div>`;
}

function bindRing(card, rows, name, total) {
  const center = card.querySelector('.stats-ring [role=status]');
  const amount = center.lastElementChild;
  const parts = card.querySelectorAll('[data-slice]');
  let selected = -1;
  function select(index) {
    selected = index;
    const item = rows[index];
    center.firstElementChild.textContent = item ? item.category.name : name;
    amount.textContent = formatAmount(item ? item.amount : total, '¥');
    amount.style.fontSize = '';
    if (amount.scrollWidth > amount.clientWidth) {
      amount.style.fontSize = `${20 * amount.clientWidth / amount.scrollWidth}px`;
    }
    for (const part of parts) part.setAttribute('aria-pressed', Number(part.dataset.slice) === index);
  }
  card.onclick = event => {
    const part = event.target.closest('[data-slice]');
    if (!part) return;
    const index = Number(part.dataset.slice);
    select(index === selected ? -1 : index);
  };
  select(-1);
}

function renderComposition(card, name, { count, rows, hasData, total, monthly }) {
  card.onclick = null;
  card.innerHTML = `<header><h2>${name}构成</h2>${count ? `全部 ${count} 类` : ''}</header>`;
  if (!count) {
    const message = hasData ? '退款后没有正支出分类' : `${monthly ? '这一年' : '这个月'}没有${name}`;
    card.insertAdjacentHTML('beforeend', `<div class="stats-empty">${illustration('coins')}${message}</div>`);
    return;
  }
  const categories = new Map(data.categories.map(category => [category.id, category]));
  const items = rows.map(row => ({
    ...row, category: row.others ? { name: `其他 ${row.others} 类`, icon: 'other', hue: 'graphite' } : categories.get(row.categoryId),
  }));
  if (total > 0) card.insertAdjacentHTML('beforeend', ringMarkup(items));
  card.append(...items.map(categoryRow));
  if (total > 0) bindRing(card, items, name, total);
}

export function mountStats(page) {
  page.innerHTML = `
    <header class="details-header">
      <h1 class="large-title">统计</h1>
      <div class="segment" role="group" aria-label="统计周期">
        <label for="haptic" class="tap" role="button" data-value="month">月</label>
        <label for="haptic" class="tap" role="button" data-value="year">年</label>
      </div>
      <div></div>
      <div class="month-picker glass">
        <button aria-label="上一年">${icon('previous', 15, 2.8)}</button>
        <span aria-live="polite"></span>
        <button aria-label="下一年">${icon('next', 15, 2.8)}</button>
      </div>
    </header>
    <div class="segment" role="group" aria-label="统计类型">
      <label for="haptic" class="tap" data-value="expense" role="button">支出</label><label for="haptic" class="tap" data-value="income" role="button">收入</label>
    </div>
    <div class="stats-summary"></div>
    <div class="stats-composition"></div>`;
  const [header, segment, card, composition] = page.children;
  const [, period, monthPicker, yearPicker] = header.children;
  const renderMonth = mountMonthPicker(monthPicker);
  let year = new Date().getFullYear();
  let annual = false;
  let kind = 'expense';
  let dirty = true;

  function openMonth(number) {
    const [fromYear, fromMonth] = month.split('-').map(Number);
    annual = false;
    shiftMonth((year - fromYear) * 12 + number - fromMonth);
    page.style.setProperty('--month-offset', '0px');
  }

  period.onclick = event => {
    const button = event.target.closest('.tap');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    annual = button.dataset.value === 'year';
    invalidate();
  };
  yearPicker.onclick = event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    year += button === yearPicker.firstElementChild ? -1 : 1;
    invalidate();
  };
  function render() {
    const date = today();
    monthPicker.hidden = annual;
    yearPicker.hidden = !annual;
    for (const button of period.children) button.setAttribute('aria-pressed', (button.dataset.value === 'year') === annual);
    if (annual) {
      yearPicker.querySelector('span').textContent = year;
      yearPicker.lastElementChild.disabled = year === Number(date.slice(0, 4));
    } else renderMonth(date);
    for (const button of segment.children) button.setAttribute('aria-pressed', button.dataset.value === kind);
    const name = kind === 'expense' ? '支出' : '收入';
    const stats = annual ? summarizeYear(data.records, year, kind, date) : summarizeStats(data.records, month, kind, date);
    card.innerHTML = `
      <span>${annual ? year + '年' : Number(month.slice(5)) + '月'}${name}</span>
      <div class="stats-total num">${formatAmount(stats.total, '¥')}</div>
      <div class="stats-info">
        <span>${annual ? '月均' : '日均'} <b class="num">${formatAmount(stats.average, '¥')}</b></span>
        ${comparison(stats)}
      </div>
      ${chartMarkup(stats)}`;
    if (stats.hasData) bindChart(card.querySelector('.stats-chart'), stats, openMonth);
    renderComposition(composition, name, stats);
  }

  segment.onclick = event => {
    const button = event.target.closest('.tap');
    if (!button || button.dataset.value === kind) return;
    kind = button.dataset.value;
    invalidate();
  };
  // 隐藏时只记下需要重渲染，切回来再渲染；数据没变时再次进入保留当前的选择和图表状态
  function refresh() {
    if (page.hidden || !dirty) return;
    dirty = false;
    render();
  }
  function invalidate() {
    dirty = true;
    refresh();
  }
  onChange(invalidate);
  onMonthChange(invalidate);
  onPrivacyChange(invalidate);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) invalidate();
  });
  return refresh;
}
