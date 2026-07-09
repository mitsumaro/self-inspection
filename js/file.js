// JSONファイルへの保存・読み込み
// File System Access API(Chrome/Edge)でファイルへ直接上書きする。
// ファイルハンドルは IndexedDB に保存し、2回目以降はワンクリックで同じファイルに保存できる。
// 非対応ブラウザ向けにダウンロード/アップロードのフォールバックも用意。

const DB_NAME = 'self-inspection-fs';
const STORE_NAME = 'handles';
const HANDLE_KEY = 'data-file';

const FILE_TYPES = [{ description: 'JSONファイル', accept: { 'application/json': ['.json'] } }];

export function supportsFSA() {
  return 'showSaveFilePicker' in window && 'showOpenFilePicker' in window;
}

// ---- IndexedDB でファイルハンドルを永続化 ----
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE_NAME);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getStoredHandle() {
  try {
    return (await idbGet(HANDLE_KEY)) || null;
  } catch {
    return null;
  }
}

export async function getStoredFileName() {
  const handle = await getStoredHandle();
  return handle ? handle.name : null;
}

async function ensurePermission(handle) {
  const opts = { mode: 'readwrite' };
  if ((await handle.queryPermission(opts)) === 'granted') return true;
  return (await handle.requestPermission(opts)) === 'granted';
}

// ---- 保存 ----
// 戻り値: 保存したファイル名。ユーザーがキャンセルした場合は null。
export async function saveToFile(state, { saveAs = false } = {}) {
  let handle = saveAs ? null : await getStoredHandle();

  if (handle && !(await ensurePermission(handle))) handle = null;

  if (!handle) {
    try {
      handle = await window.showSaveFilePicker({
        suggestedName: 'self-inspection-data.json',
        types: FILE_TYPES,
      });
    } catch (e) {
      if (e.name === 'AbortError') return null;
      throw e;
    }
    await idbSet(HANDLE_KEY, handle);
  }

  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(state, null, 2));
  await writable.close();
  return handle.name;
}

// ---- 読み込み ----
// 戻り値: パース済みデータ。キャンセル時は null。
export async function openFromFile() {
  let handle;
  try {
    [handle] = await window.showOpenFilePicker({ types: FILE_TYPES });
  } catch (e) {
    if (e.name === 'AbortError') return null;
    throw e;
  }
  const file = await handle.getFile();
  const data = JSON.parse(await file.text());
  await idbSet(HANDLE_KEY, handle);
  return data;
}

// ---- フォールバック(全ブラウザ対応) ----
export function downloadJSON(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'self-inspection-data.json';
  a.click();
  URL.revokeObjectURL(url);
}

export function uploadJSON() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return resolve(null);
      try {
        resolve(JSON.parse(await file.text()));
      } catch (e) {
        reject(e);
      }
    };
    input.click();
  });
}
