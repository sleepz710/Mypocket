import { data } from './store.js';
import { today } from './format.js';
import { shareFile } from './share.js';

const kinds = { expense: '支出', income: '收入', refund: '退款' };

function cell(value) {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function exportCsv() {
  const names = new Map(data.categories.map(category => [category.id, category.name]));
  const rows = data.records.filter(record => !record.deleted)
    .sort((first, second) => `${second.date} ${second.time}`.localeCompare(`${first.date} ${first.time}`))
    .map(record => [record.date, record.time, kinds[record.kind], names.get(record.categoryId),
      (record.amount / 100).toFixed(2), record.note].map(cell).join(','));
  // 开头的 BOM 让 Excel 按 UTF-8 打开，中文不乱码
  const content = '\uFEFF' + ['日期,时间,类型,分类,金额（元）,备注', ...rows].join('\r\n');
  shareFile(new File([content], `MyPocket-账目-${today()}.csv`, { type: 'text/csv' }));
}
