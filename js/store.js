// localStorage への保存・読み込みとID生成
import { defaultCategories, defaultItems } from './defaults.js';

const STORAGE_KEY = 'self-inspection:v1';

export function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function now() {
  return new Date().toISOString();
}

function seedState() {
  return {
    version: 1,
    categories: defaultCategories.map((c) => ({ ...c })),
    items: defaultItems.map((i) => ({ ...i })),
    sessions: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const state = seedState();
      saveState(state);
      return state;
    }
    const state = JSON.parse(raw);
    if (!isValidState(state)) throw new Error('invalid state');
    return state;
  } catch (e) {
    console.error('保存データの読み込みに失敗したため初期化します', e);
    const state = seedState();
    saveState(state);
    return state;
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function isValidState(data) {
  return (
    data &&
    typeof data === 'object' &&
    typeof data.version === 'number' &&
    Array.isArray(data.categories) &&
    Array.isArray(data.items) &&
    Array.isArray(data.sessions)
  );
}
