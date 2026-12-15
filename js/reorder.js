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
      row.style.transform = `translateY(${offset}px)`;
      const next = Math.max(0, Math.min(rows.length - 1, from + Math.round(offset / height)));
      if (next === to) return;
      // 目标位置没变时，其他行的位移也不变，不用每次移动都重写
      const first = Math.min(to, next);
      const last = Math.max(to, next);
      to = next;
      for (let index = first; index <= last; index++) {
        if (index === from) continue;
        const shift = index > from && index <= to ? -height : index < from && index >= to ? height : 0;
        rows[index].style.transform = shift ? `translateY(${shift}px)` : '';
      }
    };
    function finish(commit) {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
      row.classList.remove('dragging');
      for (let index = Math.min(from, to); index <= Math.max(from, to); index++) rows[index].style.transform = '';
      if (!commit || to === from) return;
      rows.splice(to, 0, ...rows.splice(from, 1));
      onDrop(rows.map(item => item.dataset.id));
    }
    handle.onpointerup = () => finish(true);
    handle.onpointercancel = () => finish(false);
  });
}
