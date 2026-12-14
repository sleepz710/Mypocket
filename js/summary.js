export function summarizeMonth(records, month, monthlyBudget, today) {
  const [year, number] = month.split('-').map(Number);
  const length = new Date(year, number, 0).getDate();
  const current = month === today.slice(0, 7);
  const elapsed = current ? Number(today.slice(8)) : length;
  const groups = new Map();
  let expense = 0;
  let income = 0;

  for (const record of records) {
    if (record.deleted || !record.date.startsWith(month)) continue;
    const { date, kind, amount } = record;
    if (!groups.has(date)) groups.set(date, { date, expense: 0, income: 0, records: [] });
    const day = groups.get(date);
    day.records.push(record);
    if (kind === 'income') {
      day.income += amount;
      income += amount;
    } else {
      const cost = kind === 'refund' ? -amount : amount;
      day.expense += cost;
      expense += cost;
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
  return { expense, income, balance: income - expense, budget, days };
}
