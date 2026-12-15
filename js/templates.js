import { data, addRecord, removeRecord } from './store.js';
import { formatAmount, plainAmount, today, nowTime } from './format.js';
import { icon } from './icons.js';
import { showToast } from './toast.js';

export function renderTemplates(container, close) {
  const templates = data.templates.filter(item => !item.deleted).sort((first, second) => first.order - second.order);
  container.replaceChildren();
  for (const template of templates) {
    const category = data.categories.find(item => item.id === template.categoryId);
    if (category.hidden) continue;
    const button = document.createElement('label');
    button.htmlFor = 'haptic';
    button.className = 'tap';
    button.setAttribute('role', 'button');
    button.dataset.value = template.id;
    button.innerHTML = `<span class="template-icon">${icon(category.icon, 16, 2)}</span>
      <span></span><span class="num">${plainAmount(template.amount)}</span>`;
    button.children[0].style.background = `var(--tint-${category.hue})`;
    button.children[0].style.color = `var(--ink-${category.hue})`;
    button.children[1].textContent = template.name;
    container.append(button);
  }
  container.onclick = event => {
    const button = event.target.closest('.tap');
    if (!button) return;
    const { name, amount, categoryId, note } = templates.find(item => item.id === button.dataset.value);
    const now = new Date();
    const record = addRecord({ kind: 'expense', amount, categoryId, note: note || name, date: today(now), time: nowTime(now), refundOf: null });
    close();
    showToast(`已记 ${name} ${formatAmount(amount, '¥')}`, () => removeRecord(record.id));
  };
}
