import { data, replaceAll, saveSettings } from './store.js';
import { defaultSettings } from './defaults.js';
import { today } from './format.js';
import { haptic } from './haptic.js';
import { shareFile } from './share.js';

export async function exportBackup() {
  const { settings, categories, templates, recurrings, records } = data;
  const backup = { app: 'MyPocket', schemaVersion: 2, exportedAt: Date.now(), settings, categories, templates, recurrings, records };
  const file = new File([JSON.stringify(backup)], `MyPocket-备份-${today()}.json`, { type: 'application/json' });
  if (await shareFile(file)) saveSettings({ lastBackupAt: Date.now() });
}

// 备份文件来自外部，是唯一需要逐条校验的数据
const text = value => typeof value === 'string';
function validDate(value) {
  if (!text(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

function validDay({ frequency, day }) {
  if (frequency === 'yearly') return text(day) && validDate(`2000-${day}`);
  return Number.isInteger(day) && day >= 1 &&
    ((frequency === 'monthly' && day <= 31) || (frequency === 'weekly' && day <= 7));
}

const checks = {
  records: item => text(item.id) && ['expense', 'income', 'refund'].includes(item.kind)
    && Number.isInteger(item.amount) && item.amount > 0 && text(item.categoryId) && text(item.note)
    && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && /^\d{2}:\d{2}$/.test(item.time) && typeof item.deleted === 'boolean',
  recurrings: item => text(item.id) && text(item.name) && item.name.trim() && ['expense', 'income'].includes(item.kind)
    && Number.isInteger(item.amount) && item.amount > 0 && item.amount <= 999999999
    && text(item.categoryId) && text(item.note) && validDay(item) && validDate(item.startDate)
    && (item.lastDate === null || validDate(item.lastDate)) && typeof item.paused === 'boolean'
    && Number.isFinite(item.order) && Number.isFinite(item.updatedAt) && typeof item.deleted === 'boolean',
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
  if (backup?.schemaVersion === 1 && !('recurrings' in backup)) backup.recurrings = [];
  const valid = backup?.app === 'MyPocket' && [1, 2].includes(backup.schemaVersion)
    && typeof backup.settings === 'object' && backup.settings !== null
    && Object.entries(checks).every(([name, check]) => Array.isArray(backup[name]) && backup[name].every(item => item && check(item)));
  if (!valid) return null;
  const kinds = new Map(backup.categories.map(item => [item.id, item.kind]));
  if (backup.recurrings.some(item => kinds.get(item.categoryId) !== item.kind)) return null;
  if (backup.schemaVersion === 1) {
    for (const record of backup.records) record.recurringId = null;
  } else if (backup.records.some(item => item.recurringId !== null && !text(item.recurringId))) return null;
  return backup;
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
  const settings = { ...defaultSettings(), ...backup.settings, key: 'settings', schemaVersion: 2 };
  const { categories, templates, recurrings, records } = backup;
  await replaceAll({ settings, categories, templates, recurrings, records });
  haptic();
};

export function importBackup() {
  picker.click();
}
