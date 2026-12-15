import { icon } from './icons.js';

// 靠近某个元素弹出的单选小菜单（深色模式、备份提醒等）
export function pick(anchor, options, current, onPick) {
  const layer = document.createElement('div');
  layer.className = 'menu-layer record-overlay';
  layer.innerHTML = `<div class="record-menu pick-menu">${options.map(([value, label]) => `
    <button value="${value}">${label}${String(value) === String(current) ? icon('check', 18, 2.4) : ''}</button>`).join('')}</div>`;
  document.body.append(layer);
  const menu = layer.firstElementChild;
  const { top, bottom, right } = anchor.getBoundingClientRect();
  menu.style.left = `${right - menu.offsetWidth - 16}px`;
  const below = bottom + menu.offsetHeight + 16 <= innerHeight;
  menu.style.transformOrigin = below ? 'right top' : 'right bottom';
  menu.style.top = `${below ? bottom + 6 : top - menu.offsetHeight - 6}px`;
  layer.onclick = event => {
    layer.remove();
    const button = event.target.closest('button');
    if (button) onPick(options.find(([value]) => String(value) === button.value)[0]);
  };
}
