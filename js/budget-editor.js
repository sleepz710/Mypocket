import { data, saveSettings } from './store.js';
import { parseAmount } from './calc.js';
import { openEditor, shake } from './editor.js';

export function openBudget() {
  const { body, close } = openEditor('月预算');
  const budget = data.settings.monthlyBudget;
  body.innerHTML = `
    <div class="form-group">
      <label class="form-row">每月<input class="num" inputmode="decimal" placeholder="不设预算" value="${budget ? budget / 100 : ''}"></label>
    </div>
    <p class="form-note">清空表示不设预算。</p>
    <label for="haptic" class="tap primary" role="button">保存</label>`;
  const input = body.querySelector('input');
  body.querySelector('.primary').onclick = () => {
    const amount = input.value.trim() ? parseAmount(input.value) : 0;
    if (amount === null) return shake(input);
    saveSettings({ monthlyBudget: amount });
    close();
  };
}
