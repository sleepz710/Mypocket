const limit = 999999999;

export function evaluate(expression) {
  let total = 0;
  for (const term of expression.matchAll(/([+-]?)(\d+)(?:\.(\d{0,2}))?/g)) {
    const [, sign, whole, fraction = ''] = term;
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    total += sign === '-' ? -cents : cents;
  }
  return total;
}

export function press(expression, key) {
  if (key === 'backspace') return expression.slice(0, -1);
  if (key === '+' || key === '-') return (expression || '0').replace(/[+-]$/, '') + key;

  const start = Math.max(expression.lastIndexOf('+'), expression.lastIndexOf('-')) + 1;
  const current = expression.slice(start);
  if (key === '.') return current.includes('.') ? expression : expression + (current ? '.' : '0.');
  if (/\.\d{2}$/.test(current)) return expression;
  const next = (current === '0' ? expression.slice(0, start) : expression) + key;
  return Math.abs(evaluate(next)) > limit ? expression : next;
}

// 用户在输入框里填的金额：最多两位小数的非负数，不合法返回 null
export function parseAmount(text) {
  const match = text.trim().match(/^(\d{1,7})(?:\.(\d{1,2}))?$/);
  return match && Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}
