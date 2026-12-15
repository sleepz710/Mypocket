const expenses = [
  ['food', '餐饮', 'apricot'],
  ['drink', '饮品', 'wheat'],
  ['transport', '交通', 'mist'],
  ['shopping', '购物', 'rose'],
  ['daily', '日用', 'sage'],
  ['fun', '娱乐', 'rose'],
  ['home', '居住', 'wheat'],
  ['phone', '通讯', 'mist'],
  ['health', '医疗', 'rose'],
  ['study', '学习', 'mist'],
  ['sport', '运动', 'sage'],
  ['gift', '人情', 'apricot'],
  ['travel', '旅行', 'sage'],
  ['other', '其他', 'graphite'],
];

const incomes = [
  ['salary', '工资', 'sage'],
  ['bonus', '奖金', 'apricot'],
  ['parttime', '兼职', 'mist'],
  ['invest', '理财', 'wheat'],
  ['redpacket', '红包', 'rose'],
  ['other-income', '其他', 'graphite'],
];

export function defaultCategories() {
  const updatedAt = Date.now();
  function group(kind, rows) {
    return rows.map(([id, name, hue], order) => ({
      id, kind, name, hue, order, updatedAt,
      icon: id === 'other-income' ? 'other' : id,
      hidden: false,
    }));
  }
  return [...group('expense', expenses), ...group('income', incomes)];
}

export function defaultTemplates() {
  const updatedAt = Date.now();
  return [
    ['早餐', 850, 'food'],
    ['地铁', 400, 'transport'],
    ['咖啡', 1800, 'drink'],
    ['午餐', 1500, 'food'],
  ].map(([name, amount, categoryId], order) => ({
    id: crypto.randomUUID(), name, amount, categoryId, order, updatedAt,
    note: '', deleted: false,
  }));
}

export function defaultSettings() {
  return {
    key: 'settings',
    schemaVersion: 1,
    monthlyBudget: 0,
    theme: 'iris',
    appearance: 'system',
    detailsView: 'list',
    tips: { swipe: false },
    openEntryOnLaunch: true,
    hideAmountsOnLaunch: false,
    backupReminderDays: 7,
    lastBackupAt: null,
  };
}
