import { data, addRecord, removeRecord } from './store.js';
import { formatAmount, plainAmount, today, nowTime } from './format.js';
import { icon } from './icons.js';
import { haptic } from './haptic.js';
import { showToast } from './toast.js';

export function renderTemplates(container, close) {
  const templates = data.templates.filter(item => !item.deleted).sort((first, second) => first.order - second.order);
  container.replaceChildren();
  for (const template of templates) {
    const category = data.categories.find(item => item.id === template.categoryId);
    if (category.hidden) continue;
    const button = document.createElement('button');
    button.value = template.id;
    button.innerHTML = `<span class="template-icon">${icon(category.icon, 16, 2)}</span>
      <span></span><span class="num">${plainAmount(template.amount)}</span>`;
    button.children[0].style.background = `rgba(var(--hue-${category.hue}), var(--tint-alpha))`;
    button.children[0].style.color = `var(--ink-${category.hue})`;
    button.children[1].textContent = template.name;
    container.append(button);
  }
  container.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { name, amount, categoryId, note } = templates.find(item => item.id === button.value);
    const now = new Date();
    const record = addRecord({ kind: 'expense', amount, categoryId, note: note || name, date: today(now), time: nowTime(now), refundOf: null });
    haptic();
    close();
    showToast(`已记 ${name} ${formatAmount(amount, '¥')}`, () => removeRecord(record.id));
  };
}
