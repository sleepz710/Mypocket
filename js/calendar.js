import { data, saveSettings } from './store.js';
import { month, shiftMonth } from './month.js';
import { formatAmount, monthDay } from './format.js';
import { amountsHidden } from './privacy.js';
import { icon } from './icons.js';
import { recordRow } from './record-row.js';

const weekdays = '一二三四五六日';
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

function shortAmount(cents) {
  if (cents < 1000) return String(cents / 100);
  return compact.format(cents / 100).toLowerCase();
}

function gridMarkup(byDate, peak, today) {
  const [year, number] = month.split('-').map(Number);
  const length = new Date(year, number, 0).getDate();
  const first = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  let html = [...weekdays].map(name => `<span>${name}</span>`).join('');
  for (let day = 1; day <= length; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const { expense = 0, income } = byDate.get(date) ?? {};
    const alpha = expense > 0 ? .06 + .26 * (expense / peak) : 0;
    const amount = expense > 0 && !amountsHidden ? shortAmount(expense) : '';
    const position = day === 1 ? `grid-column: ${first + 1};` : '';
    html += `
      <label for="haptic" class="tap num" role="button" data-value="${date}" aria-pressed="false" style="${position}--heat: ${alpha}"
        aria-label="${monthDay(date)}${amount ? ' 支出 ' + amount : ''}${income ? ' 有收入' : ''}">
        <span class="${date === today ? 'today' : date > today ? 'future' : ''}">${day}</span>
        <small>${amount}</small>${income ? '<i></i>' : ''}
      </label>`;
  }
  return html;
}

function renderDay(list, date, day, refundSources) {
  const weekday = new Date(`${date}T00:00`).getDay();
  list.innerHTML = `
    <section>
      <h2 class="day-heading"><span><b>${monthDay(date)} 周${weekdays[(weekday + 6) % 7]}</b> · 支出 ${formatAmount(day?.expense ?? 0, '¥')}</span></h2>
      ${day ? '<div class="day-records"></div>' : '<div class="calendar-empty">这天没有记账</div>'}
    </section>`;
  if (!day) return;
  const rows = list.querySelector('.day-records');
  const categories = new Map(data.categories.map(category => [category.id, category]));
  for (const record of day.records) rows.append(recordRow(record, categories.get(record.categoryId), refundSources.get(record.refundOf)));
}

function bindGrid(grid, select) {
  let start, moved;
  grid.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    start = event;
    (event.target.closest('.tap') ?? grid).setPointerCapture(event.pointerId);
  };
  grid.onpointercancel = () => { start = null; };
  grid.onpointerup = event => {
    if (event.pointerId !== start?.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = null;
    moved = Math.hypot(dx, dy) > 10;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shiftMonth(dx < 0 ? 1 : -1);
  };
  grid.onclick = event => {
    const cell = event.target.closest('.tap');
    if (cell && !(moved && event.detail)) select(cell.dataset.value);
  };
}

export function mountCalendar(toggle, grid, list) {
  let picked, byDate, refundSources;
  toggle.onclick = () => saveSettings({ detailsView: grid.hidden ? 'calendar' : 'list' });

  function select(date) {
    grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', false);
    grid.querySelector(`[data-value="${date}"]`).setAttribute('aria-pressed', true);
    renderDay(list, date, byDate.get(date), refundSources);
  }
  bindGrid(grid, date => {
    picked = date;
    select(date);
  });

  return ({ days, refundSources: sources }, today) => {
    grid.hidden = data.settings.detailsView !== 'calendar';
    toggle.setAttribute('aria-label', grid.hidden ? '切换到日历' : '切换到列表');
    toggle.innerHTML = grid.hidden ? icon('calendar', 21, 2) : icon('details', 24, 2.2);
    if (grid.hidden) {
      picked = byDate = refundSources = null;
      grid.replaceChildren();
      return;
    }
    if (!picked?.startsWith(month)) picked = null;
    refundSources = sources;
    byDate = new Map(days.map(day => [day.date, day]));
    const peak = days.reduce((best, day) => !best || day.expense > best.expense ? day : best, null);
    grid.innerHTML = gridMarkup(byDate, peak?.expense, today);
    if (picked) select(picked);
    else if (!days.length) list.replaceChildren();
    else select(today.startsWith(month) ? today : peak.date);
  };
}
