import { data } from './store.js';

const metas = document.querySelectorAll('meta[name="theme-color"]');
const backgrounds = { light: '#F5F5F8', dark: '#000000' };

// 强制浅色 / 深色时两条 theme-color 都要换成同一个背景色，否则状态栏还跟着系统走
export function applyAppearance() {
  const { theme, appearance } = data.settings;
  const root = document.documentElement;
  // 每笔账都会通知一次，主题没变时不重写属性和状态栏颜色
  if (root.dataset.theme === theme && root.dataset.appearance === appearance) return;
  root.dataset.theme = theme;
  root.dataset.appearance = appearance;
  for (const meta of metas) {
    const scheme = meta.media.includes('dark') ? 'dark' : 'light';
    meta.content = backgrounds[appearance === 'system' ? scheme : appearance];
  }
}
