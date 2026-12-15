import { defaultCategories, defaultTemplates, defaultSettings } from './defaults.js';

export const data = { records: [], categories: [], templates: [], recurrings: [], settings: null };

const collections = ['records', 'categories', 'templates', 'recurrings'];
const stores = [...collections, 'meta'];
const listeners = new Set();
let db;

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const listener of listeners) listener();
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('mypocket', 2);
    request.onupgradeneeded = ({ oldVersion }) => {
      if (oldVersion < 1) {
        for (const name of ['records', 'categories', 'templates']) request.result.createObjectStore(name, { keyPath: 'id' });
        request.result.createObjectStore('meta', { keyPath: 'key' });
      }
      if (oldVersion < 2) request.result.createObjectStore('recurrings', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function completed(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

function defaults() {
  return {
    records: [],
    categories: defaultCategories(),
    templates: defaultTemplates(),
    recurrings: [],
    settings: defaultSettings(),
  };
}

function writeAll(transaction, snapshot) {
  transaction.objectStore('meta').put(snapshot.settings);
  for (const name of collections) {
    const store = transaction.objectStore(name);
    for (const item of snapshot[name]) store.put(item);
  }
}

export async function load() {
  navigator.storage.persist();
  db = await openDatabase();
  const transaction = db.transaction(stores, 'readwrite');
  const settings = transaction.objectStore('meta').get('settings');
  const snapshot = {};
  settings.onsuccess = () => {
    if (settings.result) {
      // 新版本加的设置项，旧数据里没有，用默认值补上。
      snapshot.settings = { ...defaultSettings(), ...settings.result };
    } else {
      const initial = defaults();
      writeAll(transaction, initial);
      snapshot.settings = initial.settings;
    }
    for (const name of collections) {
      const request = transaction.objectStore(name).getAll();
      request.onsuccess = () => { snapshot[name] = request.result; };
    }
  };
  await completed(transaction);
  snapshot.settings.schemaVersion = 2;
  for (const record of snapshot.records) record.recurringId ??= null;
  Object.assign(data, snapshot);
}

function put(name, item) {
  db.transaction(name, 'readwrite').objectStore(name).put(item);
  notify();
  return item;
}

function newRecord(fields) {
  const now = Date.now();
  return {
    recurringId: null, ...fields, id: crypto.randomUUID(), createdAt: now, updatedAt: now, deleted: false,
  };
}

export function addRecord(fields) {
  const record = newRecord(fields);
  data.records.push(record);
  return put('records', record);
}

function update(name, id, patch) {
  const item = data[name].find(entry => entry.id === id);
  Object.assign(item, patch, { updatedAt: Date.now() });
  return put(name, item);
}

export function refundsFor(id) {
  return data.records.filter(item => !item.deleted && item.refundOf === id);
}

function writeRecords(record, patch, refunds = [], refundPatch = patch) {
  const store = db.transaction('records', 'readwrite').objectStore('records');
  const updatedAt = Date.now();
  store.put(Object.assign(record, patch, { updatedAt }));
  for (const refund of refunds) {
    store.put(Object.assign(refund, refundPatch, { updatedAt }));
  }
  notify();
  return record;
}

export function updateRecord(id, patch) {
  const record = data.records.find(item => item.id === id);
  if (record.kind === 'expense' && 'categoryId' in patch && record.categoryId !== patch.categoryId) {
    return writeRecords(record, patch, refundsFor(id), { categoryId: patch.categoryId });
  }
  return writeRecords(record, patch);
}

export function removeRecord(id, refunds = refundsFor(id)) {
  const record = data.records.find(item => item.id === id);
  return writeRecords(record, { deleted: true }, refunds);
}

export function restoreRecord(id, refunds = []) {
  const record = data.records.find(item => item.id === id);
  return writeRecords(record, { deleted: false }, refunds);
}

function save(name, { id = crypto.randomUUID(), ...fields }, initial) {
  const existing = data[name].find(item => item.id === id);
  const item = existing || { ...initial, id };
  Object.assign(item, fields, { updatedAt: Date.now() });
  if (!existing) data[name].push(item);
  return put(name, item);
}

export function saveCategory(cat) {
  return save('categories', cat, { hidden: false });
}

export function saveTemplate(tpl) {
  return save('templates', tpl, { deleted: false, note: '' });
}

export function removeTemplate(id) {
  return update('templates', id, { deleted: true });
}

export function saveRecurring(item) {
  return save('recurrings', item, { deleted: false, paused: false, lastDate: null, note: '' });
}

export function removeRecurring(id) {
  return update('recurrings', id, { deleted: true });
}

// 拖动排序一次可能改动很多项，放进同一个事务、只通知一次，否则每项都会触发整页重渲染。
export function saveOrder(name, ids) {
  const items = new Map(data[name].map(item => [item.id, item]));
  const store = db.transaction(name, 'readwrite').objectStore(name);
  const updatedAt = Date.now();
  ids.forEach((id, order) => {
    const item = items.get(id);
    if (item.order === order) return;
    Object.assign(item, { order, updatedAt });
    store.put(item);
  });
  notify();
}

// 记录和补记进度必须一起落盘，否则中途关闭会重复记账。
export async function applyRecurrings(fields, progress) {
  const records = fields.map(newRecord);
  const collection = data.recurrings;
  const previous = progress.map(([item]) => [item, item.lastDate]);
  function write(dates, entries) {
    const transaction = db.transaction(['records', 'recurrings'], 'readwrite');
    const updatedAt = Date.now();
    for (const [item, lastDate] of dates) {
      transaction.objectStore('recurrings').put(Object.assign(item, { lastDate, updatedAt }));
    }
    for (const entry of entries) transaction.objectStore('records').put(entry);
    notify();
    return completed(transaction);
  }
  data.records.push(...records);
  await write(progress, records);
  return () => {
    // 清空或导入备份后，旧提示不能把原账单写回新账本。
    if (data.recurrings !== collection) return;
    const ids = new Set(records.map(record => record.id));
    const related = data.records.filter(record => ids.has(record.id) || ids.has(record.refundOf));
    for (const record of related) Object.assign(record, { deleted: true, updatedAt: Date.now() });
    return write(previous, related);
  };
}

export function saveSettings(patch) {
  Object.assign(data.settings, patch, { updatedAt: Date.now() });
  return put('meta', data.settings);
}

export async function replaceAll(snapshot) {
  Object.assign(data, snapshot);
  const transaction = db.transaction(stores, 'readwrite');
  for (const name of stores) transaction.objectStore(name).clear();
  writeAll(transaction, data);
  notify();
  await completed(transaction);
}

export async function clearAll() {
  await replaceAll(defaults());
}
