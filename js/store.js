import { defaultCategories, defaultTemplates, defaultSettings } from './defaults.js';

export const data = { records: [], categories: [], templates: [], settings: null };

const collections = ['records', 'categories', 'templates'];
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
    const request = indexedDB.open('mypocket', 1);
    request.onupgradeneeded = () => {
      for (const name of collections) request.result.createObjectStore(name, { keyPath: 'id' });
      request.result.createObjectStore('meta', { keyPath: 'key' });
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
  Object.assign(data, snapshot);
}

function put(name, item) {
  db.transaction(name, 'readwrite').objectStore(name).put(item);
  notify();
  return item;
}

export function addRecord(fields) {
  const now = Date.now();
  const record = {
    ...fields, id: crypto.randomUUID(), createdAt: now, updatedAt: now, deleted: false,
  };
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
