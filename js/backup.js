import { data, replaceAll, saveSettings } from './store.js';
import { defaultSettings } from './defaults.js';
import { today } from './format.js';
import { haptic } from './haptic.js';
import { shareFile } from './share.js';

export async function exportBackup() {
  const { settings, categories, templates, records } = data;
  const backup = { app: 'MyPocket', schemaVersion: 1, exportedAt: Date.now(), settings, categories, templates, records };
  const file = new File([JSON.stringify(backup)], `MyPocket-备份-${today()}.json`, { type: 'application/json' });
  if (await shareFile(file)) saveSettings({ lastBackupAt: Date.now() });
}

// 备份文件来自外部，是唯一需要逐条校验的数据
const text = value => typeof value === 'string';
const checks = {
  records: item => text(item.id) && ['expense', 'income', 'refund'].includes(item.kind)
    && Number.isInteger(item.amount) && item.amount > 0 && text(item.categoryId) && text(item.note)
    && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && /^\d{2}:\d{2}$/.test(item.time) && typeof item.deleted === 'boolean',
  categories: item => text(item.id) && ['expense', 'income'].includes(item.kind) && text(item.name)
    && text(item.icon) && text(item.hue) && Number.isFinite(item.order),
  templates: item => text(item.id) && text(item.name) && Number.isInteger(item.amount) && item.amount > 0
    && text(item.categoryId) && Number.isFinite(item.order),
};

function parseBackup(content) {
  let backup;
  try {
    backup = JSON.parse(content);
  } catch {
    return null;
  }
  const valid = backup?.app === 'MyPocket' && backup.schemaVersion === 1
    && typeof backup.settings === 'object' && backup.settings !== null
    && Object.entries(checks).every(([name, check]) => Array.isArray(backup[name]) && backup[name].every(check));
  return valid ? backup : null;
}

const picker = document.createElement('input');
picker.type = 'file';
picker.accept = '.json,application/json';
picker.onchange = async () => {
  const backup = parseBackup(await picker.files[0].text());
  picker.value = '';
  if (!backup) return alert('这不是 MyPocket 的备份文件');
  const count = backup.records.filter(item => !item.deleted).length;
  if (!confirm(`导入会覆盖现在的全部数据，备份里有 ${count} 笔记录。继续吗？`)) return;
  const settings = { ...defaultSettings(), ...backup.settings, key: 'settings' };
  await replaceAll({ settings, categories: backup.categories, templates: backup.templates, records: backup.records });
  haptic();
};

export function importBackup() {
  picker.click();
}
