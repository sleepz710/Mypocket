const toast = document.querySelector('#toast');
let timer;

function hideToast() {
  toast.inert = true;
}

export function showToast(text, onUndo) {
  clearTimeout(timer);
  toast.querySelector('span').textContent = text;
  toast.inert = false;
  toast.querySelector('.tap').onclick = () => {
    hideToast();
    onUndo();
  };
  timer = setTimeout(hideToast, 4000);
}
