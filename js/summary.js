import { today as localDate } from './format.js';

function monthPeriod(month, today) {
  const [year, number] = month.split('-').map(Number);
  const length = new Date(year, number, 0).getDate();
  const current = month === today.slice(0, 7);
  const elapsed = current ? Number(today.slice(8)) : length;
  return { year, number, length, current, elapsed };
}

function signedAmount(record) {
  return record.kind === 'refund' ? -record.amount : record.amount;
}

export function summarizeOverview(records, today) {
  const month = today.slice(0, 7);
  let count = 0, first = null, expense = 0, income = 0;
  for (const record of records) {
    if (record.deleted) continue;
    count++;
    if (!first || record.date < first) first = record.date;
    if (!record.date.startsWith(month)) continue;
    if (record.kind === 'income') income += record.amount;
    else expense += signedAmount(record);
  }
  const days = first && first <= today ? (Date.parse(today) - Date.parse(first)) / 86400000 + 1 : 0;
  const average = Math.round(expense / monthPeriod(month, today).elapsed);
  return { count, days, expense, balance: income - expense, average };
}

export function spendingInsight(records, month, budget, today) {
  if (budget && budget.remaining < 0) {
    const { length, elapsed } = monthPeriod(month, today);
    return { type: 'over', amount: -budget.remaining, days: length - elapsed };
  }
  const { hasData, current, change, rows, total } = summarizeStats(records, month, 'expense', today);
  if (!hasData) return null;
  if (change) {
    return { type: change < 0 ? 'less' : 'more', current, percent: Math.round(Math.abs(change) * 100) };
  }
  if (total <= 0) return null;
  return { type: 'category', categoryId: rows[0].categoryId, percent: Math.round(rows[0].share * 100) };
}

export function summarizeMonth(records, month, monthlyBudget, today) {
  const { length, current, elapsed } = monthPeriod(month, today);
  const groups = new Map();
  const refundSources = new Map();
  let expense = 0;
  let income = 0;

  for (const record of records) {
    if (record.deleted || !record.date.startsWith(month)) continue;
    const { date, kind, amount } = record;
    if (!groups.has(date)) groups.set(date, { date, expense: 0, income: 0, records: [] });
    const day = groups.get(date);
    day.records.push(record);
    if (kind === 'refund') refundSources.set(record.refundOf, null);
    if (kind === 'income') {
      day.income += amount;
      income += amount;
    } else {
      const cost = signedAmount(record);
      day.expense += cost;
      expense += cost;
    }
  }

  // 原支出可以跨月，只索引本月退款用到的记录。
  if (refundSources.size) {
    for (const record of records) {
      if (!record.deleted && refundSources.has(record.id)) refundSources.set(record.id, record);
    }
  }
  const days = [...groups.values()].sort((first, second) => second.date.localeCompare(first.date));
  for (const day of days) {
    day.records.sort((first, second) => second.time.localeCompare(first.time) || second.createdAt - first.createdAt);
  }
  const remaining = monthlyBudget - expense;
  const budget = monthlyBudget === 0 ? null : {
    limit: monthlyBudget, used: expense / monthlyBudget, progress: elapsed / length,
    remaining, daily: current ? Math.round(remaining / (length - elapsed + 1)) : null,
  };
  return { expense, income, balance: income - expense, budget, days, refundSources };
}

function composition(amounts, total) {
  const rows = Array.from(amounts, ([categoryId, amount]) => ({ categoryId, amount }))
    .filter(row => row.amount > 0).sort((first, second) => second.amount - first.amount);
  const count = rows.length;
  if (count > 6) {
    const rest = rows.splice(5);
    rows.push({ others: rest.length, amount: rest.reduce((sum, row) => sum + row.amount, 0) });
  }
  for (const row of rows) row.share = total > 0 ? row.amount / total : null;
  return { rows, count };
}

// 圆头各占半个线宽，极小分类至少留一个圆点，剩余弧长按金额分配。
export function ringArcs(rows) {
  const radius = 57;
  const gap = 2 * Math.asin((18 + 2) / (2 * radius)) * radius;
  const point = distance => `${66 + radius * Math.sin(distance / radius)} ${66 - radius * Math.cos(distance / radius)}`;
  let remaining = 2 * Math.PI * radius;
  let total = rows.reduce((sum, row) => sum + row.amount, 0);
  const lengths = new Map();
  for (const row of [...rows].sort((a, b) => a.amount - b.amount)) {
    const length = Math.max(gap + .01, remaining * row.amount / total);
    remaining -= length;
    total -= row.amount;
    lengths.set(row, length);
  }
  let start = gap / 2;
  return rows.map(row => {
    const end = start + lengths.get(row) - gap;
    const large = end - start > Math.PI * radius ? 1 : 0;
    const path = `M${point(start)} A57 57 0 ${large} 1 ${point(end)}`;
    start = end + gap;
    return path;
  });
}

export function chartScale(peak) {
  const target = Math.max(100, peak / 4);
  const unit = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 2.5, 5, 10].map(value => value * unit)
    .find(value => value >= target && value % 100 === 0);
  const intervals = peak > step * 3 ? 4 : 3;
  return { maximum: step * intervals, ticks: Array.from({ length: intervals + 1 }, (_, index) => index * step) };
}

export function summarizeStats(records, month, kind, today) {
  const { year, number, length, current, elapsed } = monthPeriod(month, today);
  const previous = localDate(new Date(year, number - 1, 0)).slice(0, 7);
  return periodStats(records, kind, month, previous, today, length, elapsed, current);
}

export function summarizeYear(records, year, kind, today) {
  const current = String(year) === today.slice(0, 4);
  const elapsed = current ? Number(today.slice(5, 7)) : 12;
  return periodStats(records, kind, String(year), String(year - 1), today, 12, elapsed, current);
}

function periodStats(records, kind, period, previous, today, length, elapsed, current) {
  const annual = period.length === 4;
  const values = Array(length).fill(0);
  const cutoff = today.slice(period.length);
  let toDate = 0;
  const amounts = new Map();
  let baseline = 0;
  for (const record of records) {
    if (record.deleted || (record.kind === 'income') !== (kind === 'income')) continue;
    const { date, categoryId } = record;
    if (date.startsWith(period)) {
      if (annual && date > today) continue;
      const amount = signedAmount(record);
      const index = Number(date.slice(period.length + 1, period.length + 3)) - 1;
      values[index] += amount;
      if (date <= today) toDate += amount;
      amounts.set(categoryId, (amounts.get(categoryId) ?? 0) + amount);
    } else if (date.startsWith(previous) && (!current || date.slice(period.length) <= cutoff)) {
      baseline += signedAmount(record);
    }
  }
  const total = values.reduce((sum, amount) => sum + amount, 0);
  const average = Math.round(total / elapsed);
  const peak = Math.max(...values.slice(0, elapsed));
  return {
    total, average, [annual ? 'monthly' : 'daily']: values, elapsed, current, hasData: amounts.size > 0,
    selected: current ? elapsed : values.indexOf(peak) + 1,
    change: baseline === 0 ? null : (toDate - baseline) / Math.abs(baseline),
    scale: chartScale(Math.max(peak, average)),
    ...composition(amounts, total),
  };
}
