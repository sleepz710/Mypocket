import { data } from './store.js';
import { icon } from './icons.js';

let dismissed = false;

function daysWithoutBackup() {
  const { backupReminderDays, lastBackupAt } = data.settings;
  const records = data.records.filter(record => !record.deleted);
  if (dismissed || !backupReminderDays || !records.length) return null;
  // 从没备份过时，从第一笔账算起
  const since = lastBackupAt ?? records.reduce((first, record) => Math.min(first, record.createdAt), Infinity);
  const days = Math.floor((Date.now() - since) / 86400000);
  return days >= backupReminderDays ? days : null;
}

// 明细页顶部的备份提醒卡片，返回渲染函数
export function mountReminder(container) {
  function render() {
    const days = daysWithoutBackup();
    container.hidden = days === null;
    if (days === null) return;
    container.innerHTML = `
      <span class="reminder-icon">${icon('reminder', 20, 2)}</span>
      <span class="reminder-text">${data.settings.lastBackupAt ? `已经 ${days} 天没备份了` : '还没有备份过'}</span>
      <button class="reminder-backup">立即备份</button>
      <button class="reminder-close" aria-label="关闭">${icon('close', 14, 2.6)}</button>`;
  }
  container.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('.reminder-backup')) document.dispatchEvent(new Event('exportbackup'));
    else {
      dismissed = true;
      render();
    }
  };
  return render;
}
