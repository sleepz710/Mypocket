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
