import { icon } from './icons.js';

// 靠近某个元素弹出的单选小菜单（深色模式、备份提醒等）
export function pick(anchor, options, current, onPick) {
  const layer = document.createElement('div');
  layer.className = 'menu-layer record-overlay';
  layer.innerHTML = `<div class="record-menu pick-menu">${options.map(([value, label]) => `
    <label for="haptic" class="tap" data-value="${value}" role="button">${label}${String(value) === String(current) ? icon('check', 18, 2.4) : ''}</label>`).join('')}</div>`;
  document.body.append(layer);
  const menu = layer.firstElementChild;
  const { top, bottom, right } = anchor.getBoundingClientRect();
  menu.style.left = `${right - menu.offsetWidth - 16}px`;
  const below = bottom + menu.offsetHeight + 16 <= innerHeight;
  menu.style.transformOrigin = below ? 'right top' : 'right bottom';
  menu.style.top = `${below ? bottom + 6 : top - menu.offsetHeight - 6}px`;
  layer.onclick = event => {
    // 等 label 的默认动作切换开关后再移除菜单。
    setTimeout(() => layer.remove());
    const button = event.target.closest('.tap');
    if (button) onPick(options.find(([value]) => String(value) === button.dataset.value)[0]);
  };
}
