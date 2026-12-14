export function openSheet(title) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-layer';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = `<section class="sheet"><div class="grabber"></div></section>`;
  const panel = dialog.querySelector('.sheet');
  const handle = panel.querySelector('.grabber');
  document.body.append(dialog);
  dialog.showModal();
  panel.getBoundingClientRect();
  dialog.classList.add('shown');

  function close() {
    dialog.inert = true;
    dialog.classList.remove('shown');
    Promise.allSettled(panel.getAnimations().map(animation => animation.finished)).then(() => {
      dialog.close();
      dialog.remove();
    });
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
    panel.style.transition = 'none';
    handle.onpointermove = move => {
      panel.style.transform = `translateY(${Math.max(0, move.clientY - start)}px)`;
    };
    function release(end) {
      handle.onpointermove = null;
      panel.style.transition = '';
      panel.style.transform = '';
      if (end.type === 'pointerup' && end.clientY - start > 100) close();
    }
    handle.onpointerup = handle.onpointercancel = release;
  };
  return { panel, close };
}
