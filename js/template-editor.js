import { data, saveTemplate, removeTemplate } from './store.js';
import { parseAmount } from './calc.js';
import { plainAmount } from './format.js';
import { icon } from './icons.js';
import { haptic } from './haptic.js';
import { openEditor, shake, tile } from './editor.js';
import { bindReorder } from './reorder.js';

function templates() {
  return data.templates.filter(item => !item.deleted).sort((first, second) => first.order - second.order);
}

function category(id) {
  return data.categories.find(item => item.id === id);
}

function openTemplate(template, done) {
  const { body, close } = openEditor(template ? '编辑模板' : '新建模板');
  const choices = data.categories
    .filter(item => item.kind === 'expense' && (!item.hidden || item.id === template?.categoryId))
    .sort((first, second) => first.order - second.order);
  body.innerHTML = `
    <div class="form-group">
      <label class="form-row">名称<input maxlength="8" placeholder="例如 早餐"></label>
      <label class="form-row">金额<input class="num" inputmode="decimal" placeholder="0.00"></label>
      <label class="form-row">分类<select>${choices.map(item => `<option value="${item.id}"></option>`).join('')}</select></label>
      <label class="form-row">备注<input placeholder="可以不填"></label>
    </div>
    <button class="primary">保存</button>
    ${template ? '<button class="danger-button">删除模板</button>' : ''}`;
  const [name, amount, select, note] = body.querySelectorAll('input, select');
  select.querySelectorAll('option').forEach((option, index) => { option.textContent = choices[index].name; });
  name.value = template?.name ?? '';
  amount.value = template ? plainAmount(template.amount).replaceAll(',', '') : '';
  select.value = template?.categoryId ?? choices[0].id;
  note.value = template?.note ?? '';

  body.querySelector('.primary').onclick = () => {
    const title = name.value.trim();
    const cents = parseAmount(amount.value);
    if (!title) return shake(name);
    if (!cents) return shake(amount);
    const order = template?.order ?? Math.max(-1, ...templates().map(item => item.order)) + 1;
    saveTemplate({ id: template?.id, name: title, amount: cents, categoryId: select.value, note: note.value.trim(), order });
    haptic();
    close();
    done();
  };
  if (template) {
    body.querySelector('.danger-button').onclick = () => {
      removeTemplate(template.id);
      haptic();
      close();
      done();
    };
  }
}

export function openTemplates() {
  const { body } = openEditor('快捷模板');
  body.innerHTML = `
    <div class="edit-list"></div>
    <p class="form-note">点记一笔里的模板直接记下；长按右下角加号也能用。按住右边拖动调整顺序。</p>
    <button class="primary">新建模板</button>`;
  const [list, , create] = body.children;

  function render() {
    const items = templates();
    list.innerHTML = items.map(item => `
      <div class="edit-row" data-id="${item.id}">
        ${tile(category(item.categoryId))}
        <button class="edit-name"><span></span><span class="num">${plainAmount(item.amount)}</span></button>
        <span class="handle">${icon('grip', 20, 2)}</span>
      </div>`).join('');
    items.forEach((item, index) => { list.children[index].querySelector('.edit-name span').textContent = item.name; });
    list.hidden = !items.length;
  }

  list.onclick = event => {
    const button = event.target.closest('.edit-name');
    if (!button) return;
    haptic();
    openTemplate(data.templates.find(item => item.id === button.closest('[data-id]').dataset.id), render);
  };
  bindReorder(list, ids => {
    ids.forEach((id, order) => saveTemplate({ id, order }));
    haptic();
    render();
  });
  create.onclick = () => openTemplate(null, render);
  render();
}
