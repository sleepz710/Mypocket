const toast = document.querySelector('#toast');
let timer;

// 模态面板外的撤销按钮无法点按。
function placeToast() {
  const dialog = [...document.querySelectorAll('dialog.shown')].at(-1);
  if (dialog) {
    dialog.append(toast);
    dialog.addEventListener('close', () => {
      if (toast.parentElement === dialog) placeToast();
    }, { once: true });
  } else document.body.append(toast);
}

function hideToast() {
  toast.inert = true;
}

export function showToast(text, onUndo) {
  clearTimeout(timer);
  placeToast();
  toast.querySelector('span').textContent = text;
  toast.inert = false;
  toast.querySelector('.tap').onclick = () => {
    hideToast();
    onUndo();
  };
  timer = setTimeout(hideToast, 4000);
}
