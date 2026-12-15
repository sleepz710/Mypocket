export function openSheet(title) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-layer';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = `<section class="sheet"><div class="grabber"></div></section>`;
  const panel = dialog.querySelector('.sheet');
  const handle = panel.querySelector('.grabber');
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
  handle.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    handle.setPointerCapture(event.pointerId);
    const start = event.clientY;
    const offset = new DOMMatrix(getComputedStyle(panel).transform).m42;
    const samples = [event];
    panel.style.transform = `translateY(${offset}px)`;
    panel.style.transition = 'none';
    handle.onpointermove = move => {
      samples.push(move);
      while (samples.length > 2 && move.timeStamp - samples[1].timeStamp >= 70) samples.shift();
      panel.style.transform = `translateY(${Math.max(0, offset + move.clientY - start)}px)`;
    };
    function release(end) {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
      const distance = end.clientY - start;
      const sample = samples.find(point => end.timeStamp - point.timeStamp <= 100);
      const flick = distance >= 12 && sample && end.clientY - sample.clientY > 0
        && end.clientY - sample.clientY >= .65 * (end.timeStamp - sample.timeStamp);
      panel.style.transition = '';
      panel.style.transform = '';
      if (end.type === 'pointerup' && (distance > 100 || flick)) close();
    }
    handle.onpointerup = handle.onpointercancel = release;
  };
  return { panel, close };
}
