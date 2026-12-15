import { data, onChange } from './store.js';
import { month, mountMonthPicker, onMonthChange } from './month.js';
import { onPrivacyChange } from './privacy.js';
import { formatAmount, today } from './format.js';
import { summarizeStats } from './summary.js';
import { icon } from './icons.js';
import { illustration } from './illustrations.js';

function comparison({ current, change }) {
  if (change === null) return '';
  const arrow = change === 0 ? '' : icon('down', 13, 2.6);
  const direction = change > 0 ? '增加' : change < 0 ? '减少' : '持平';
  return `<span class="stats-change ${change > 0 ? 'up' : ''}"><span>·</span>比上月${current ? '同期' : ''}
    <span aria-label="${direction}">${arrow}</span>${Math.round(Math.abs(change) * 100)}%</span>`;
}

function dayPosition(day, length) {
  return `${(day - .5) / length * 100}%`;
}

function bindChart(chart, { daily, selected, elapsed }) {
  const columns = chart.querySelector('.stats-bars').children;
  const pill = chart.querySelector('.stats-pill span');
  let active = selected;
  function select(day) {
    columns[active - 1].classList.remove('selected');
    active = day;
    columns[day - 1].classList.add('selected');
    pill.textContent = `${day}日 · ${formatAmount(daily[day - 1], '¥')}`;
    pill.parentElement.style.setProperty('--position', dayPosition(day, daily.length));
  }
  select(selected);
  let dragging;
  chart.onclick = event => {
    if (dragging) event.preventDefault();
  };
  chart.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragging = false;
    chart.setPointerCapture(event.pointerId);
    const { left, width } = chart.getBoundingClientRect();
    function move(pointer) {
      if (pointer.pointerId !== event.pointerId) return;
      if (Math.abs(pointer.clientX - event.clientX) > 10) dragging = true;
      const index = Math.floor((pointer.clientX - left) / width * daily.length);
      const day = Math.max(1, Math.min(elapsed, index + 1));
      if (day !== active) select(day);
    }
    move(event);
    chart.onpointermove = move;
    chart.onlostpointercapture = end => {
      if (end.pointerId === event.pointerId) chart.onpointermove = null;
    };
  };
}

function chartMarkup({ daily, average, elapsed, hasData, scale }) {
  const { maximum, ticks } = scale;
  const height = amount => `${Math.max(0, amount) / maximum * 100}%`;
  const grid = ticks.map(amount => `
    <div class="stats-grid" style="bottom:${height(amount)}">
      <span>${formatAmount(amount).replace(/,|\.00$/g, '')}</span>
    </div>`).join('');
  const dates = [1, 8, 15, 22, 29].filter(day => day <= daily.length).map(day =>
    `<span style="left:${dayPosition(day, daily.length)}">${day}日</span>`).join('');
  const bars = hasData ? daily.map((amount, index) => index >= elapsed
    ? '<div class="future"></div>'
    : `<div><span style="height:${height(amount)}"></span></div>`).join('') : '';
  return `
    <label ${hasData ? 'for="haptic"' : ''} class="stats-chart num" style="--digits:${String(maximum / 100).length}ch">
      ${hasData ? '<div class="stats-pill"><span role="status"></span></div>' : ''}
      <div class="stats-plot">
        ${grid}
        ${hasData ? `<div class="stats-average" style="bottom:${height(average)}"></div>
          <div class="stats-bars">${bars}</div>` : ''}
      </div>
      <div class="stats-dates">${dates}</div>
    </label>`;
}

function categoryRow({ categoryId, others, amount, share }, categories) {
  const category = others ? { name: `其他 ${others} 类`, icon: 'other', hue: 'graphite' } : categories.get(categoryId);
  const row = document.createElement('div');
  row.className = 'stats-row';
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

function renderComposition(card, name, { count, rows, hasData }) {
  card.innerHTML = `<header><h2>${name}构成</h2>${count ? `全部 ${count} 类` : ''}</header>`;
  if (!count) {
    const message = hasData ? '退款后没有正支出分类' : `这个月没有${name}`;
    card.insertAdjacentHTML('beforeend', `<div class="stats-empty">${illustration('coins')}${message}</div>`);
    return;
  }
  const categories = new Map(data.categories.map(category => [category.id, category]));
  for (const row of rows) card.append(categoryRow(row, categories));
}

export function mountStats(page) {
  page.innerHTML = `
    <header class="details-header"><h1 class="large-title">统计</h1><div></div></header>
    <div class="segment" role="group" aria-label="统计类型">
      <label for="haptic" class="tap" data-value="expense" role="button">支出</label><label for="haptic" class="tap" data-value="income" role="button">收入</label>
    </div>
    <div class="stats-summary"></div>
    <div class="stats-composition"></div>`;
  const [header, segment, card, composition] = page.children;
  const renderMonth = mountMonthPicker(header.lastElementChild);
  let kind = 'expense';

  function render() {
    if (page.hidden) return;
    const date = today();
    renderMonth(date);
    for (const button of segment.children) button.setAttribute('aria-pressed', button.dataset.value === kind);
    const name = kind === 'expense' ? '支出' : '收入';
    const stats = summarizeStats(data.records, month, kind, date);
    card.innerHTML = `
      <span>${Number(month.slice(5))}月${name}</span>
      <div class="stats-total num">${formatAmount(stats.total, '¥')}</div>
      <div class="stats-info">
        <span>日均 <b class="num">${formatAmount(stats.average, '¥')}</b></span>
        ${comparison(stats)}
      </div>
      ${chartMarkup(stats)}`;
    if (stats.hasData) bindChart(card.querySelector('.stats-chart'), stats);
    renderComposition(composition, name, stats);
  }

  segment.onclick = event => {
    const button = event.target.closest('.tap');
    if (!button || button.dataset.value === kind) return;
    kind = button.dataset.value;
    render();
  };
  onChange(render);
  onMonthChange(render);
  onPrivacyChange(render);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render();
  });
  return render;
}
