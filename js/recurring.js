import { applyRecurrings, data } from './store.js';
import { today } from './format.js';

const limit = 60;

// 输入是手机本地的日历日期，用 UTC 做日期运算，避免夏令时改变一天的长度。
function advance(date, days) {
  const value = new Date(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function nextDue({ frequency, day }, from) {
  const date = new Date(from);
  if (frequency === 'weekly') return advance(from, (day - date.getUTCDay() + 7) % 7);

  const earliest = date.getTime();
  const yearly = frequency === 'yearly';
  const target = yearly ? Number(day.slice(3)) : day;
  date.setUTCDate(1);
  if (yearly) date.setUTCMonth(Number(day.slice(0, 2)) - 1);
  while (true) {
    date.setUTCMonth(date.getUTCMonth() + 1, 0);
    date.setUTCDate(Math.min(target, date.getUTCDate()));
    if (date.getTime() >= earliest) return date.toISOString().slice(0, 10);
    date.setUTCMonth(date.getUTCMonth() + (yearly ? 12 : 1), 1);
  }
}

export function nextDate(item) {
  const { startDate, lastDate } = item;
  return nextDue(item, lastDate && lastDate >= startDate ? advance(lastDate, 1) : startDate);
}

export function dueDates(item, through, count = limit) {
  let date = nextDate(item);
  const dates = [];
  while (date <= through && dates.length < count) {
    dates.push(date);
    date = nextDue(item, advance(date, 1));
  }
  return dates;
}

export async function catchUp(showToast, items = data.recurrings) {
  const through = today();
  const records = [];
  const progress = [];
  for (const item of items) {
    if (item.deleted || item.paused || item.startDate > through || (item.lastDate && item.lastDate >= through)) continue;
    const dates = dueDates(item, through, limit - records.length + 1);
    const more = dates.length + records.length > limit;
    if (more) dates.pop();
    const { id, kind, amount, categoryId, note, name } = item;
    for (const date of dates) {
      records.push({ recurringId: id, kind, amount, categoryId, note: note || name, date, time: '09:00', refundOf: null });
    }
    // 达到上限时保留未处理的日期，下次打开接着补。
    progress.push([item, more ? dates.at(-1) : through]);
    if (records.length === limit) break;
  }
  if (!progress.length) return;
  const undo = await applyRecurrings(records, progress);
  if (records.length) showToast(`已补记 ${records.length} 笔周期账单`, undo);
}
