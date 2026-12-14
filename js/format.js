const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatAmount(cents) {
  return money.format(cents / 100);
}

function pad(value) {
  return String(value).padStart(2, '0');
}

export function today(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function nowTime(date = new Date()) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function dateLabel(value, now = new Date()) {
  if (value === today(now)) return '今天';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (value === today(yesterday)) return '昨天';
  const [, month, day] = value.split('-');
  return `${Number(month)}月${Number(day)}日`;
}
