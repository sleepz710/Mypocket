// 按住把手上下拖动调整顺序：拖动中只改 transform，松手后把新顺序交给 onDrop
export function bindReorder(list, onDrop) {
  list.addEventListener('pointerdown', event => {
    const handle = event.target.closest('.handle');
    if (!handle || !event.isPrimary) return;
    const rows = [...list.children];
    const row = handle.closest('[data-id]');
    const from = rows.indexOf(row);
    const height = row.offsetHeight;
    const startY = event.clientY;
    let to = from;
    handle.setPointerCapture(event.pointerId);
    row.classList.add('dragging');
    handle.onpointermove = move => {
      const offset = move.clientY - startY;
      to = Math.max(0, Math.min(rows.length - 1, from + Math.round(offset / height)));
      row.style.transform = `translateY(${offset}px)`;
      rows.forEach((other, index) => {
        if (other === row) return;
        const shift = index > from && index <= to ? -height : index < from && index >= to ? height : 0;
        other.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };
    handle.onpointerup = handle.onpointercancel = () => {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
      row.classList.remove('dragging');
      for (const item of rows) item.style.transform = '';
      if (to === from) return;
      rows.splice(to, 0, ...rows.splice(from, 1));
      onDrop(rows.map(item => item.dataset.id));
    };
  });
}
