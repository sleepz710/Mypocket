import { data, saveCategory } from './store.js';
import { icon } from './icons.js';
import { openEditor, shake, tile } from './editor.js';
import { bindReorder } from './reorder.js';

const icons = ['food', 'drink', 'transport', 'shopping', 'daily', 'fun', 'home', 'phone', 'health', 'study',
  'sport', 'gift', 'travel', 'other', 'salary', 'bonus', 'parttime', 'invest', 'redpacket'];
const hues = [['apricot', '杏'], ['wheat', '麦'], ['mist', '雾蓝'], ['sage', '鼠尾草'], ['rose', '雾玫瑰'], ['graphite', '石墨']];

function validName(text) {
  const name = text.trim();
  return name && [...name].length <= 6 ? name : null;
}

function categoriesOf(kind) {
  return data.categories.filter(item => item.kind === kind).sort((first, second) => first.order - second.order);
}

function find(id) {
  return data.categories.find(item => item.id === id);
}

function rename(category) {
  const text = prompt('分类名称（最多 6 个字）', category.name);
  if (text === null) return;
  const name = validName(text);
  if (name) saveCategory({ id: category.id, name });
  else alert('名称要 1 到 6 个字');
}

function openNewCategory(kind, done) {
  const { body, close } = openEditor('新建分类');
  const choice = { icon: 'other', hue: 'graphite' };
  body.innerHTML = `
    <div class="form-group"><label class="form-row">名称<input maxlength="6" placeholder="最多 6 个字"></label></div>
    <h3 class="form-title">图标</h3>
    <div class="icon-grid">${icons.map(key => `<button value="${key}">${icon(key, 22)}</button>`).join('')}</div>
    <h3 class="form-title">颜色</h3>
    <div class="hue-grid">${hues.map(([key, name]) => `<button value="${key}" aria-label="${name}" style="--swatch:var(--ink-${key})"></button>`).join('')}</div>
    <label for="haptic" class="tap primary" role="button">保存</label>`;
  const [group, , iconGrid, , hueGrid, save] = body.children;
  const input = group.querySelector('input');

  function select() {
    for (const button of iconGrid.children) button.setAttribute('aria-pressed', button.value === choice.icon);
    for (const button of hueGrid.children) button.setAttribute('aria-pressed', button.value === choice.hue);
    iconGrid.style.setProperty('--pick-bg', `var(--tint-${choice.hue})`);
    iconGrid.style.setProperty('--pick-ink', `var(--ink-${choice.hue})`);
  }
  iconGrid.onclick = hueGrid.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    choice[event.currentTarget === iconGrid ? 'icon' : 'hue'] = button.value;
    select();
  };
  save.onclick = () => {
    const name = validName(input.value);
    if (!name) return shake(input);
    const order = Math.max(...categoriesOf(kind).map(item => item.order)) + 1;
    saveCategory({ kind, name, ...choice, order, hidden: false });
    close();
    done();
  };
  select();
}

export function openCategories(kind = 'expense') {
  const { body } = openEditor('分类管理');
  body.innerHTML = `
    <div class="segment" role="group" aria-label="类型"><label for="haptic" class="tap" data-value="expense" role="button">支出</label><label for="haptic" class="tap" data-value="income" role="button">收入</label></div>
    <div class="edit-list"></div>
    <p class="form-note">关掉的分类不出现在记一笔里，以前的账照常显示。点名称可以改名，按住右边拖动调整顺序。</p>
    <button class="primary">新建分类</button>`;
  const [segment, list, , create] = body.children;

  function render() {
    for (const button of segment.children) button.setAttribute('aria-pressed', button.dataset.value === kind);
    list.innerHTML = categoriesOf(kind).map(category => `
      <div class="edit-row" data-id="${category.id}">
        ${tile(category)}<button class="edit-name"></button>
        <input type="checkbox" switch class="switch" aria-label="在记一笔里显示" ${category.hidden ? '' : 'checked'}>
        <span class="handle">${icon('grip', 20, 2)}</span>
      </div>`).join('');
    for (const row of list.children) row.querySelector('.edit-name').textContent = find(row.dataset.id).name;
  }

  segment.onclick = event => {
    const button = event.target.closest('.tap');
    if (!button || button.dataset.value === kind) return;
    kind = button.dataset.value;
    render();
  };
  list.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    const category = find(button.closest('[data-id]').dataset.id);
    rename(category);
    render();
  };
  list.onchange = ({ target }) => {
    saveCategory({ id: target.closest('[data-id]').dataset.id, hidden: !target.checked });
  };
  bindReorder(list, ids => {
    ids.forEach((id, order) => {
      if (find(id).order !== order) saveCategory({ id, order });
    });
    render();
  });
  create.onclick = () => openNewCategory(kind, render);
  render();
}
