function scrolledDown(target, panel) {
  for (let node = target; ; node = node.parentElement) {
    if (node.scrollTop > 0) return true;
    if (node === panel) return false;
  }
}

// 内容在顶部时，从面板任何位置往下拉都能拖走整个 Sheet，和系统的一样。
// 用 touch 事件是因为只有它能在确认是下拉后阻止浏览器自己的滚动和回弹。
function bindDrag(panel, close) {
  let drag = null;
  panel.addEventListener('touchstart', event => {
    const [touch] = event.touches;
    drag = event.touches.length === 1 && !event.target.closest('.handle')
      ? { x: touch.clientX, y: touch.clientY, active: null, offset: 0, samples: [] }
      : null;
  }, { passive: true });

  panel.addEventListener('touchmove', event => {
    if (!drag) return;
    const [touch] = event.touches;
    const dx = touch.clientX - drag.x;
    const dy = touch.clientY - drag.y;
    if (drag.active === null) {
      // 留一点余量，快速点键盘时手指的轻微移动不会带动面板。
      if (Math.hypot(dx, dy) < 8) return;
      // 横滑、上推、内容还能往上滚的，都交给浏览器。
      drag.active = dy > 0 && dy >= Math.abs(dx) && !scrolledDown(event.target, panel);
      if (!drag.active) return;
      drag.y = touch.clientY;
      drag.offset = new DOMMatrix(getComputedStyle(panel).transform).m42;
      panel.style.transition = 'none';
    }
    if (!drag.active) return;
    event.preventDefault();
    const { samples } = drag;
    samples.push({ y: touch.clientY, time: event.timeStamp });
    while (samples.length > 2 && event.timeStamp - samples[1].time >= 70) samples.shift();
    panel.style.transform = `translateY(${Math.max(0, drag.offset + touch.clientY - drag.y)}px)`;
  }, { passive: false });

  function release(event) {
    const { active, y, samples } = drag ?? {};
    drag = null;
    if (!active) return;
    const end = event.changedTouches[0].clientY;
    const sample = samples.find(point => event.timeStamp - point.time <= 100);
    const flick = end - y >= 12 && sample && end > sample.y && end - sample.y >= .65 * (event.timeStamp - sample.time);
    panel.style.transition = '';
    panel.style.transform = '';
    if (event.type === 'touchend' && (end - y > 100 || flick)) close();
  }
  panel.addEventListener('touchend', release);
  panel.addEventListener('touchcancel', release);
}

export function openSheet(title) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-layer';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = `<section class="sheet"><div class="grabber"></div></section>`;
  const panel = dialog.querySelector('.sheet');
  // 子面板退出顶层后，仍要画在搜索或管理面板上方。
  const parent = document.querySelector('.sheet-layer[open]:not(:has(.sheet-layer[open]))');
  (parent ?? document.body).append(dialog);
  // 模态面板外的元素会变成 inert，让唯一的开关跟随最上层面板。
  const haptic = document.getElementById('haptic');
  dialog.append(haptic);
  dialog.showModal();
  panel.style.willChange = 'transform';
  // 调用方在本轮任务中填完内容，先绘制一帧初始位置。
  const opening = requestAnimationFrame(() => requestAnimationFrame(async () => {
    if (!dialog.open) return;
    dialog.classList.add('shown');
    await Promise.allSettled(panel.getAnimations().map(animation => animation.finished));
    panel.style.willChange = '';
  }));

  function close() {
    cancelAnimationFrame(opening);
    // 立即解除模态，只留下不接收点击的退场画面。
    dialog.inert = true;
    dialog.classList.add('closing');
    dialog.close();
    dialog.parentElement.append(haptic);
    dialog.classList.remove('shown');
    Promise.allSettled(panel.getAnimations().map(animation => animation.finished)).then(() => dialog.remove());
  }

  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.onclick = event => {
    if (event.target === dialog) close();
  };
  bindDrag(panel, close);
  return { panel, close };
}
