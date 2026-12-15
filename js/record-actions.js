import { data } from './store.js';
import { openEntry, copyEntry, deleteEntry, refundable } from './entry.js';

function recordFor(row) {
  return data.records.find(record => record.id === row.dataset.id);
}

function showMenu(layer, row, clientX) {
  const record = recordFor(row);
  const menu = layer.firstElementChild;
  menu.innerHTML = `
    <label for="haptic" class="tap" data-value="copy" role="button">复制成新的一笔</label>
    ${refundable(record) ? '<label for="haptic" class="tap" data-value="refund" role="button">标记退款</label>' : ''}
    <label for="haptic" class="tap" data-value="delete" role="button">删除</label>`;
  layer.hidden = false;
  const { top, bottom } = row.getBoundingClientRect();
  const left = Math.min(clientX - menu.offsetWidth / 2, layer.clientWidth - menu.offsetWidth - 16);
  menu.style.left = `${Math.max(16, left)}px`;
  const below = bottom + menu.offsetHeight + 16 <= layer.clientHeight;
  menu.style.transformOrigin = `${clientX - menu.offsetLeft}px ${below ? 'top' : 'bottom'}`;
  menu.style.top = `${below ? bottom + 6 : top - menu.offsetHeight - 6}px`;
  layer.onclick = event => {
    layer.hidden = true;
    layer.onclick = null;
    row.classList.remove('holding');
    switch (event.target.closest('.tap')?.dataset.value) {
      case 'copy': return copyEntry(record);
      case 'refund': return openEntry({ refundOf: record });
      case 'delete': return deleteEntry(record);
    }
  };
}

export function bindRecordActions(list) {
  const layer = document.createElement('div');
  layer.className = 'menu-layer record-overlay';
  layer.innerHTML = '<div class="record-menu"></div>';
  layer.hidden = true;
  document.body.append(layer);
  let opened, gesture, timer, skipClick;
  let preview, previewTimer, played = false;

  function stopPreview() {
    clearTimeout(previewTimer);
    if (preview) settle(preview, 0);
    preview = null;
  }

  const observer = new IntersectionObserver(entries => {
    const { target, isIntersecting } = entries.at(-1);
    clearTimeout(previewTimer);
    if (isIntersecting) previewTimer = setTimeout(() => playPreview(target), 600);
  });

  function previewSwipe(row) {
    if (played || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    observer.disconnect();
    observer.observe(row);
  }

  async function playPreview(row) {
    if (!row.isConnected || document.hidden || document.querySelector('dialog[open]') || gesture || opened || !layer.hidden) return;
    observer.disconnect();
    played = true;
    preview = row;
    row.classList.add('swiping');
    const content = row.querySelector('.record-content');
    // 演示时保留操作区的 inert，避免误删。
    content.style.transform = 'translateX(-72px)';
    await Promise.allSettled(content.getAnimations().map(animation => animation.finished));
    if (preview === row) previewTimer = setTimeout(stopPreview, 800);
  }

  function settle(row, distance) {
    const content = row.querySelector('.record-content');
    content.style.transition = '';
    content.style.transform = distance ? `translateX(${-distance}px)` : '';
    Promise.allSettled(content.getAnimations().map(animation => animation.finished))
      .then(() => row.classList.toggle('swiping', opened === row || (gesture?.row === row && gesture.dragging)));
    row.querySelector('.record-actions').inert = !distance;
    opened = distance ? row : null;
  }

  function collapse() {
    if (opened) settle(opened, 0);
  }

  function reset() {
    observer.disconnect();
    stopPreview();
    list.querySelector('.holding')?.classList.remove('holding');
    clearTimeout(timer);
    if (gesture) settle(gesture.row, 0);
    gesture = null;
    collapse();
    layer.hidden = true;
    layer.onclick = null;
  }

  document.addEventListener('pointerdown', event => {
    stopPreview();
    if (opened && !event.target.closest('.record-row')) collapse();
  });
  document.querySelector('#app').addEventListener('scroll', () => {
    if (opened || gesture || preview || !layer.hidden) reset();
  });
  document.addEventListener('visibilitychange', reset);
  list.oncontextmenu = event => {
    if (event.target.closest('.record-row')) event.preventDefault();
  };
  list.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    skipClick = false;
    const content = event.target.closest('.record-content');
    if (!content) return;
    const row = content.parentElement;
    const width = row.querySelector('.record-actions').offsetWidth;
    skipClick = !!opened;
    if (opened !== row) collapse();
    content.setPointerCapture(event.pointerId);
    row.classList.add('holding');
    gesture = { row, content, width, start: opened ? width : 0, pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY, dragging: false };
    timer = setTimeout(() => {
      skipClick = true;
      gesture = null;
      collapse();
      showMenu(layer, row, event.clientX);
    }, 500);
  };
  list.onpointermove = event => {
    if (gesture?.pointerId !== event.pointerId) return;
    const { content, startX, startY, start, width } = gesture;
    const horizontal = startX - event.clientX;
    const vertical = startY - event.clientY;
    if (!gesture.dragging) {
      if (Math.hypot(horizontal, vertical) <= 10) return;
      clearTimeout(timer);
      gesture.row.classList.remove('holding');
      skipClick = true;
      if (Math.abs(horizontal) <= Math.abs(vertical) * 1.5 || (!start && horizontal < 0)) return reset();
      gesture.dragging = true;
      gesture.row.classList.add('swiping');
      content.style.transition = 'none';
    }
    const distance = Math.min(width, Math.max(0, start + horizontal));
    content.style.transform = `translateX(${-distance}px)`;
  };
  list.onpointerup = list.onpointercancel = event => {
    if (gesture?.pointerId !== event.pointerId) return;
    clearTimeout(timer);
    const { row, start, startX, width, dragging } = gesture;
    row.classList.remove('holding');
    gesture = null;
    const expand = dragging && event.type === 'pointerup' && start + startX - event.clientX > width / 2;
    settle(row, expand ? width : 0);
  };
  list.onclick = event => {
    const button = event.target.closest('button, .tap');
    if (!button || (skipClick && event.detail)) return;
    const row = button.closest('.record-row');
    if (!row) return openEntry();
    if (opened && button.matches('.record-content')) return collapse();
    collapse();
    const record = recordFor(row);
    if (button.dataset.value === 'delete') setTimeout(() => deleteEntry(record));
    else openEntry({ record });
  };
  return { reset, previewSwipe };
}
