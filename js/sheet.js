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

  // 类名不用在动画结束后移除：关闭时 .shown 会被去掉，.returning 随之失效。
  function snapBack() {
    panel.classList.add('returning');
    panel.style.transition = '';
    panel.style.transform = '';
  }

  panel.addEventListener('touchstart', event => {
    // 第二根手指落下时先把面板拉回原位，否则它会停在拖动到的半路。
    if (drag?.active && drag.offset !== null) snapBack();
    const [touch] = event.touches;
    drag = event.touches.length === 1 && !event.target.closest('.handle')
      ? { x: touch.clientX, y: touch.clientY, active: null, offset: null, last: null, samples: [] }
      : null;
  }, { passive: true });

  panel.addEventListener('touchmove', event => {
    if (!drag) return;
    const [touch] = event.touches;
    const dx = touch.clientX - drag.x;
    const dy = touch.clientY - drag.y;
    if (drag.active === null) {
      // 必须在第一次移动时决定：iOS 一旦开始自己的平移，这次触摸就再也拦不下来。
      // 横滑、上推、内容还能往上滚的，都交给浏览器。
      drag.active = dy > 0 && dy >= Math.abs(dx) && !scrolledDown(event.target, panel);
    }
    if (!drag.active) return;
    event.preventDefault();
    const { samples } = drag;
    samples.push({ y: touch.clientY, time: event.timeStamp });
    while (samples.length > 2 && event.timeStamp - samples[1].time >= 70) samples.shift();
    // 前 8px 不动，快速点键盘时手指的轻微移动不会带动面板。
    const delta = Math.max(0, dy - 8);
    if (drag.offset === null) {
      if (!delta) return;
      // 只在面板真的开始移动时读取位置，这时它可能还在回弹途中。
      drag.offset = new DOMMatrix(getComputedStyle(panel).transform).m42;
      panel.style.transition = 'none';
    }
    if (delta === drag.last) return;
    drag.last = delta;
    panel.style.transform = `translateY(${drag.offset + delta}px)`;
  }, { passive: false });

  function release(event) {
    const { active, y, samples, offset } = drag ?? {};
    drag = null;
    if (!active) return;
    const end = event.changedTouches[0].clientY;
    const sample = samples.find(point => event.timeStamp - point.time <= 100);
    const flick = end - y >= 12 && sample && end > sample.y && end - sample.y >= .65 * (event.timeStamp - sample.time);
    if (event.type === 'touchend' && (end - y > 100 || flick)) {
      // 快速甩出用更快起步的曲线，手指离开时面板不会突然减速。
      if (flick) panel.classList.add('flick');
      close();
    } else if (offset !== null) {
      snapBack();
    }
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
  // 调用方在本轮任务中填完内容，先绘制一帧初始位置再加 shown 触发打开动画。
  let opening = requestAnimationFrame(() => {
    opening = requestAnimationFrame(() => {
      dialog.classList.add('shown');
    });
  });

  function close() {
    cancelAnimationFrame(opening);
    // 立即解除模态，只留下不接收点击的退场画面。
    dialog.inert = true;
    dialog.classList.add('closing');
    dialog.close();
    dialog.parentElement.append(haptic);
    dialog.classList.remove('shown');
    // 清掉拖动留下的内联样式，让 CSS 从当前位置过渡到关闭位置。
    panel.style.transition = '';
    panel.style.transform = '';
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
