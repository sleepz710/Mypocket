import { haptic } from './haptic.js';

const toast = document.querySelector('#toast');
let timer;

export function showToast(text, onUndo) {
  clearTimeout(timer);
  toast.querySelector('span').textContent = text;
  toast.hidden = false;
  toast.querySelector('button').onclick = () => {
    toast.hidden = true;
    haptic();
    onUndo();
  };
  timer = setTimeout(() => { toast.hidden = true; }, 4000);
}
