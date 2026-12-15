import { openSheet } from './sheet.js';
import { icon } from './icons.js';

// 设置里各个编辑面板共用的 Sheet：关闭按钮 + 标题 + 右侧可选按钮 + 内容区
export function openEditor(title) {
  const { panel, close } = openSheet(title);
  panel.classList.add('editor');
  panel.insertAdjacentHTML('beforeend', `
    <header><button class="glass" aria-label="关闭">${icon('close', 18, 2.6)}</button><h2>${title}</h2><span></span></header>
    <div class="editor-body"></div>`);
  const header = panel.querySelector('header');
  header.firstElementChild.onclick = close;
  return { header, body: panel.querySelector('.editor-body'), close };
}

export function shake(element) {
  element.classList.add('shake');
  for (const animation of element.getAnimations()) animation.currentTime = 0;
  element.onanimationend = () => element.classList.remove('shake');
}

export function tile(category, size = 18) {
  return `<span class="edit-tile" style="background:var(--tint-${category.hue});color:var(--ink-${category.hue})">${icon(category.icon, size)}</span>`;
}
