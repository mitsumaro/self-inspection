import { loadState, saveState, isValidState, uid, now } from './store.js';
import { STATUS, STATUS_LABELS, STATUS_ORDER } from './status.js';
import { buildMarkdown } from './markdown.js';
import {
  supportsFSA, saveToFile, openFromFile, getStoredFileName, downloadJSON, uploadJSON,
} from './file.js';

let state = loadState();

// 再描画をまたいで開閉状態を保持する(セッション画面の詳細展開)
const openDetails = new Set();

const app = document.getElementById('app');

// ---------------------------------------------------------------- helpers

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function persist() {
  saveState(state);
}

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function findSession(id) {
  return state.sessions.find((s) => s.id === id);
}

function sessionCounts(session) {
  const counts = { ok: 0, ng: 0, na: 0, unchecked: 0, total: session.snapshot.items.length };
  for (const item of session.snapshot.items) {
    const status = session.results[item.id]?.status ?? STATUS.UNCHECKED;
    counts[status] += 1;
  }
  counts.done = counts.ok + counts.ng + counts.na;
  return counts;
}

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  el.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    el.classList.remove('show');
    el.hidden = true;
  }, 2500);
}

// ---------------------------------------------------------------- router

function route() {
  const hash = location.hash || '#/';
  const sessionMatch = hash.match(/^#\/session\/(.+)$/);
  if (sessionMatch) {
    setActiveNav('sessions');
    renderSession(sessionMatch[1]);
  } else if (hash === '#/items') {
    setActiveNav('items');
    renderItems();
  } else if (hash === '#/data') {
    setActiveNav('data');
    renderData();
  } else {
    setActiveNav('sessions');
    renderSessions();
  }
}

function setActiveNav(name) {
  document.querySelectorAll('.app-nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === name);
  });
}

function render() {
  route();
}

// ---------------------------------------------------------------- 検品一覧

function renderSessions() {
  const sessions = [...state.sessions].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  const cards = sessions.map((s) => {
    const c = sessionCounts(s);
    const isDone = c.total > 0 && c.unchecked === 0;
    const pct = (n) => (c.total ? (n / c.total) * 100 : 0);
    return `
      <article class="card session-card">
        <div class="session-card-head">
          <a class="session-name" href="#/session/${esc(s.id)}">${esc(s.name)}</a>
          <span class="chip ${isDone ? 'chip-done' : 'chip-progress'}">${isDone ? '完了' : '進行中'}</span>
        </div>
        ${s.url ? `<div class="session-url"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.url)}</a></div>` : ''}
        ${s.memo ? `<p class="session-memo">${esc(s.memo)}</p>` : ''}
        <div class="progress"><div class="progress-seg seg-ok" style="width:${pct(c.ok)}%"></div><div class="progress-seg seg-ng" style="width:${pct(c.ng)}%"></div><div class="progress-seg seg-na" style="width:${pct(c.na)}%"></div></div>
        <div class="session-card-foot">
          <span class="counts">
            <span class="count count-ok">OK ${c.ok}</span>
            <span class="count count-ng">NG ${c.ng}</span>
            <span class="count count-na">対象外 ${c.na}</span>
            <span class="count count-unchecked">未確認 ${c.unchecked}</span>
          </span>
          <span class="session-date">更新 ${fmtDate(s.updatedAt)}</span>
        </div>
        <div class="session-card-actions">
          <a class="btn btn-sm" href="#/session/${esc(s.id)}">開く</a>
          <button type="button" class="btn btn-sm" data-action="edit-session" data-id="${esc(s.id)}">編集</button>
          <button type="button" class="btn btn-sm btn-danger-ghost" data-action="delete-session" data-id="${esc(s.id)}">削除</button>
        </div>
      </article>`;
  });

  app.innerHTML = `
    <div class="page-head">
      <h1>検品一覧</h1>
      <button type="button" class="btn btn-primary" data-action="new-session">+ 新しい検品</button>
    </div>
    ${sessions.length === 0
      ? `<div class="empty">
           <p>まだ検品がありません。</p>
           <p>「新しい検品」から検品対象(例: 案件A トップページ)を登録すると、<br>現在のチェック項目一式がスナップショットされてチェックを始められます。</p>
         </div>`
      : `<div class="session-list">${cards.join('')}</div>`}
  `;
}

// ---------------------------------------------------------------- 検品画面

function renderSession(id) {
  const session = findSession(id);
  if (!session) {
    app.innerHTML = `<div class="empty"><p>この検品は見つかりませんでした。</p><p><a href="#/">検品一覧へ戻る</a></p></div>`;
    return;
  }

  const c = sessionCounts(session);
  const isDone = c.total > 0 && c.unchecked === 0;
  const pct = (n) => (c.total ? (n / c.total) * 100 : 0);

  const groups = session.snapshot.categories
    .map((cat) => {
      const items = session.snapshot.items.filter((i) => i.categoryId === cat.id);
      if (items.length === 0) return '';
      const rows = items.map((item) => renderCheckItem(session, item)).join('');
      return `<section class="check-group"><h2 class="check-group-title">${esc(cat.name)}</h2>${rows}</section>`;
    })
    .join('');

  // スナップショット時点でカテゴリが消えていた項目の受け皿
  const orphanItems = session.snapshot.items.filter(
    (i) => !session.snapshot.categories.some((cat) => cat.id === i.categoryId)
  );
  const orphanGroup = orphanItems.length
    ? `<section class="check-group"><h2 class="check-group-title">未分類</h2>${orphanItems.map((item) => renderCheckItem(session, item)).join('')}</section>`
    : '';

  app.innerHTML = `
    <div class="breadcrumb"><a href="#/">← 検品一覧</a></div>
    <div class="page-head">
      <div>
        <h1>${esc(session.name)} ${isDone ? '<span class="chip chip-done">完了</span>' : ''}</h1>
        ${session.url ? `<div class="session-url"><a href="${esc(session.url)}" target="_blank" rel="noopener noreferrer">${esc(session.url)}</a></div>` : ''}
        ${session.memo ? `<p class="session-memo">${esc(session.memo)}</p>` : ''}
        <p class="session-date">作成 ${fmtDate(session.createdAt)} / 更新 ${fmtDate(session.updatedAt)}</p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn" data-action="edit-session" data-id="${esc(session.id)}">編集</button>
        <button type="button" class="btn btn-primary" data-action="copy-md" data-id="${esc(session.id)}">📋 Markdownコピー</button>
      </div>
    </div>

    <div class="card summary-card">
      <div class="progress progress-lg"><div class="progress-seg seg-ok" style="width:${pct(c.ok)}%"></div><div class="progress-seg seg-ng" style="width:${pct(c.ng)}%"></div><div class="progress-seg seg-na" style="width:${pct(c.na)}%"></div></div>
      <div class="counts">
        <span class="count count-ok">OK ${c.ok}</span>
        <span class="count count-ng">NG ${c.ng}</span>
        <span class="count count-na">対象外 ${c.na}</span>
        <span class="count count-unchecked">未確認 ${c.unchecked}</span>
        <span class="count">全${c.total}項目</span>
      </div>
    </div>

    ${groups}${orphanGroup}
  `;
}

function renderCheckItem(session, item) {
  const result = session.results[item.id] ?? { status: STATUS.UNCHECKED, memo: '' };
  const key = `${session.id}:${item.id}`;
  const isOpen = openDetails.has(key);
  const hasDetail = item.description || item.code || item.link;

  const statusButtons = STATUS_ORDER.map(
    (st) => `
      <button type="button"
        class="status-btn status-${st} ${result.status === st ? 'active' : ''}"
        data-action="set-status" data-session="${esc(session.id)}" data-item="${esc(item.id)}" data-status="${st}"
      >${STATUS_LABELS[st]}</button>`
  ).join('');

  return `
    <div class="check-item status-${result.status} ${isOpen ? 'open' : ''}" data-key="${esc(key)}">
      <div class="check-row">
        ${hasDetail
          ? `<button type="button" class="expand-btn" data-action="toggle-detail" data-key="${esc(key)}" aria-label="詳細を開閉" aria-expanded="${isOpen}">▸</button>`
          : `<span class="expand-btn expand-placeholder"></span>`}
        <span class="check-title" ${hasDetail ? `data-action="toggle-detail" data-key="${esc(key)}"` : ''}>${esc(item.title)}</span>
        <span class="status-group">${statusButtons}</span>
      </div>
      ${hasDetail
        ? `<div class="check-detail">
            ${item.description ? `<p>${esc(item.description)}</p>` : ''}
            ${item.code ? `<pre><code>${esc(item.code)}</code></pre>` : ''}
            ${item.link ? `<p><a href="${esc(item.link)}" target="_blank" rel="noopener noreferrer">参考リンク ↗</a></p>` : ''}
          </div>`
        : ''}
      ${result.status === STATUS.NG
        ? `<div class="ng-memo">
            <textarea rows="2" placeholder="NGの内容・該当箇所をメモ(例: ヒーロー画像に loading が付いている)"
              data-ng-memo data-session="${esc(session.id)}" data-item="${esc(item.id)}">${esc(result.memo)}</textarea>
          </div>`
        : ''}
    </div>`;
}

// ---------------------------------------------------------------- 項目管理

function renderItems() {
  const groups = state.categories
    .map((cat, catIndex) => {
      const items = state.items.filter((i) => i.categoryId === cat.id);
      const rows = items
        .map(
          (item, idx) => `
          <div class="master-item">
            <span class="master-item-title">${esc(item.title)}</span>
            <span class="master-item-actions">
              <button type="button" class="btn btn-icon" data-action="move-item" data-id="${esc(item.id)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="上へ">↑</button>
              <button type="button" class="btn btn-icon" data-action="move-item" data-id="${esc(item.id)}" data-dir="1" ${idx === items.length - 1 ? 'disabled' : ''} aria-label="下へ">↓</button>
              <button type="button" class="btn btn-sm" data-action="edit-item" data-id="${esc(item.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger-ghost" data-action="delete-item" data-id="${esc(item.id)}">削除</button>
            </span>
          </div>`
        )
        .join('');
      return `
        <section class="card master-group">
          <div class="master-group-head">
            <h2>${esc(cat.name)} <span class="muted">(${items.length})</span></h2>
            <span class="master-item-actions">
              <button type="button" class="btn btn-icon" data-action="move-category" data-id="${esc(cat.id)}" data-dir="-1" ${catIndex === 0 ? 'disabled' : ''} aria-label="上へ">↑</button>
              <button type="button" class="btn btn-icon" data-action="move-category" data-id="${esc(cat.id)}" data-dir="1" ${catIndex === state.categories.length - 1 ? 'disabled' : ''} aria-label="下へ">↓</button>
              <button type="button" class="btn btn-sm" data-action="rename-category" data-id="${esc(cat.id)}">名前変更</button>
              <button type="button" class="btn btn-sm btn-danger-ghost" data-action="delete-category" data-id="${esc(cat.id)}">削除</button>
            </span>
          </div>
          ${rows || '<p class="muted">項目がありません</p>'}
        </section>`;
    })
    .join('');

  app.innerHTML = `
    <div class="page-head">
      <h1>項目管理</h1>
      <div class="page-head-actions">
        <button type="button" class="btn" data-action="add-category">+ カテゴリ追加</button>
        <button type="button" class="btn btn-primary" data-action="add-item">+ 項目追加</button>
      </div>
    </div>
    <p class="note">ここでの編集は今後作成する検品に反映されます。作成済みの検品はスナップショットなので影響を受けません。</p>
    ${groups || '<div class="empty"><p>カテゴリがありません。「カテゴリ追加」から作成してください。</p></div>'}
  `;
}

// ---------------------------------------------------------------- データ

async function renderData() {
  const fsa = supportsFSA();
  app.innerHTML = `
    <div class="page-head"><h1>データ</h1></div>
    <section class="card data-card">
      <h2>保存の仕組み</h2>
      <p>チェック項目と検品データはこのブラウザの localStorage に自動保存されています(項目 ${state.items.length} 件 / 検品 ${state.sessions.length} 件)。</p>
      <p>バックアップや別環境への移行には、下のボタンで JSON ファイルへ書き出し・読み込みができます。</p>
    </section>
    ${fsa
      ? `<section class="card data-card">
          <h2>ファイルに保存(Chrome / Edge)</h2>
          <p id="file-status" class="muted">保存先: 未設定</p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" data-action="export-file">💾 ファイルに保存</button>
            <button type="button" class="btn" data-action="export-file-as">別名で保存...</button>
            <button type="button" class="btn" data-action="import-file">📂 ファイルから読み込み</button>
          </div>
          <p class="note">一度保存先を選ぶと、次回からワンクリックで同じファイルに上書きできます。</p>
        </section>`
      : `<section class="card data-card">
          <h2>ファイルに保存</h2>
          <p class="note">このブラウザは File System Access API に非対応のため、下のダウンロード/アップロードを使ってください。</p>
        </section>`}
    <section class="card data-card">
      <h2>ダウンロード / アップロード</h2>
      <div class="btn-row">
        <button type="button" class="btn" data-action="download-json">⬇ JSONをダウンロード</button>
        <button type="button" class="btn" data-action="upload-json">⬆ JSONをアップロード</button>
      </div>
      <p class="note">読み込むと現在のデータはすべて置き換えられます。</p>
    </section>
  `;

  if (fsa) {
    const name = await getStoredFileName();
    const statusEl = document.getElementById('file-status');
    if (statusEl && name) statusEl.textContent = `保存先: ${name}`;
  }
}

// ---------------------------------------------------------------- dialogs

const sessionDialog = document.getElementById('session-dialog');
const sessionForm = document.getElementById('session-form');
const itemDialog = document.getElementById('item-dialog');
const itemForm = document.getElementById('item-form');

function openSessionDialog(sessionId = null) {
  const session = sessionId ? findSession(sessionId) : null;
  sessionForm.reset();
  sessionForm.dataset.editing = sessionId || '';
  document.getElementById('session-dialog-title').textContent = session ? '検品を編集' : '新しい検品';
  document.getElementById('session-submit').textContent = session ? '保存' : '作成';
  if (session) {
    sessionForm.elements.name.value = session.name;
    sessionForm.elements.url.value = session.url || '';
    sessionForm.elements.memo.value = session.memo || '';
  }
  sessionDialog.showModal();
}

function openItemDialog(itemId = null) {
  if (state.categories.length === 0) {
    alert('先にカテゴリを作成してください。');
    return;
  }
  const item = itemId ? state.items.find((i) => i.id === itemId) : null;
  itemForm.reset();
  itemForm.dataset.editing = itemId || '';
  document.getElementById('item-dialog-title').textContent = item ? '項目を編集' : '項目を追加';
  document.getElementById('item-submit').textContent = item ? '保存' : '追加';

  const select = itemForm.elements.categoryId;
  select.innerHTML = state.categories
    .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
    .join('');

  if (item) {
    itemForm.elements.title.value = item.title;
    select.value = item.categoryId;
    itemForm.elements.description.value = item.description || '';
    itemForm.elements.code.value = item.code || '';
    itemForm.elements.link.value = item.link || '';
  }
  itemDialog.showModal();
}

sessionForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = sessionForm.elements.name.value.trim();
  if (!name) {
    sessionForm.elements.name.focus();
    return;
  }
  const url = sessionForm.elements.url.value.trim();
  const memo = sessionForm.elements.memo.value.trim();
  const editingId = sessionForm.dataset.editing;

  if (editingId) {
    const session = findSession(editingId);
    if (session) {
      Object.assign(session, { name, url, memo, updatedAt: now() });
      toast('検品情報を更新しました');
    }
  } else {
    const session = {
      id: uid(),
      name, url, memo,
      createdAt: now(),
      updatedAt: now(),
      // スナップショット: この時点のマスタをコピーして保持する
      snapshot: {
        categories: state.categories.map((c) => ({ ...c })),
        items: state.items.map((i) => ({ ...i })),
      },
      results: {},
    };
    state.sessions.push(session);
    persist();
    sessionDialog.close();
    location.hash = `#/session/${session.id}`;
    toast('検品を作成しました');
    return;
  }
  persist();
  sessionDialog.close();
  render();
});

itemForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = itemForm.elements.title.value.trim();
  if (!title) {
    itemForm.elements.title.focus();
    return;
  }
  const data = {
    title,
    categoryId: itemForm.elements.categoryId.value,
    description: itemForm.elements.description.value.trim(),
    code: itemForm.elements.code.value,
    link: itemForm.elements.link.value.trim(),
  };
  const editingId = itemForm.dataset.editing;

  if (editingId) {
    const item = state.items.find((i) => i.id === editingId);
    if (item) Object.assign(item, data);
    toast('項目を更新しました');
  } else {
    state.items.push({ id: uid(), ...data });
    toast('項目を追加しました');
  }
  persist();
  itemDialog.close();
  render();
});

// ---------------------------------------------------------------- actions

function moveInArray(arr, index, dir) {
  const target = index + dir;
  if (index < 0 || target < 0 || target >= arr.length) return;
  [arr[index], arr[target]] = [arr[target], arr[index]];
}

const actions = {
  'close-dialog': (el) => el.closest('dialog')?.close(),

  'new-session': () => openSessionDialog(),
  'edit-session': (el) => openSessionDialog(el.dataset.id),
  'delete-session': (el) => {
    const session = findSession(el.dataset.id);
    if (!session) return;
    if (!confirm(`検品「${session.name}」を削除しますか?この操作は取り消せません。`)) return;
    state.sessions = state.sessions.filter((s) => s.id !== el.dataset.id);
    persist();
    if (location.hash.startsWith('#/session/')) location.hash = '#/';
    else render();
    toast('検品を削除しました');
  },

  'set-status': (el) => {
    const session = findSession(el.dataset.session);
    if (!session) return;
    const itemId = el.dataset.item;
    const current = session.results[itemId] ?? { status: STATUS.UNCHECKED, memo: '' };
    // 同じ状態をもう一度押したら未確認に戻す
    const next = current.status === el.dataset.status ? STATUS.UNCHECKED : el.dataset.status;
    session.results[itemId] = { ...current, status: next };
    session.updatedAt = now();
    persist();
    render();
  },

  'toggle-detail': (el) => {
    const key = el.dataset.key;
    const itemEl = app.querySelector(`.check-item[data-key="${CSS.escape(key)}"]`);
    if (openDetails.has(key)) openDetails.delete(key);
    else openDetails.add(key);
    if (itemEl) {
      itemEl.classList.toggle('open', openDetails.has(key));
      const btn = itemEl.querySelector('.expand-btn[data-action]');
      if (btn) btn.setAttribute('aria-expanded', String(openDetails.has(key)));
    }
  },

  'copy-md': async (el) => {
    const session = findSession(el.dataset.id);
    if (!session) return;
    const md = buildMarkdown(session);
    try {
      await navigator.clipboard.writeText(md);
      toast('Markdownをコピーしました');
    } catch {
      toast('コピーに失敗しました');
    }
  },

  'add-item': () => openItemDialog(),
  'edit-item': (el) => openItemDialog(el.dataset.id),
  'delete-item': (el) => {
    const item = state.items.find((i) => i.id === el.dataset.id);
    if (!item) return;
    if (!confirm(`項目「${item.title}」を削除しますか?(作成済みの検品には影響しません)`)) return;
    state.items = state.items.filter((i) => i.id !== el.dataset.id);
    persist();
    render();
    toast('項目を削除しました');
  },
  'move-item': (el) => {
    const item = state.items.find((i) => i.id === el.dataset.id);
    if (!item) return;
    const dir = Number(el.dataset.dir);
    // 同カテゴリ内での並び替え: 兄弟項目のflat配列上の位置を入れ替える
    const siblings = state.items.filter((i) => i.categoryId === item.categoryId);
    const sibIndex = siblings.indexOf(item);
    const target = siblings[sibIndex + dir];
    if (!target) return;
    const a = state.items.indexOf(item);
    const b = state.items.indexOf(target);
    [state.items[a], state.items[b]] = [state.items[b], state.items[a]];
    persist();
    render();
  },

  'add-category': () => {
    const name = prompt('カテゴリ名を入力してください');
    if (!name?.trim()) return;
    state.categories.push({ id: uid(), name: name.trim() });
    persist();
    render();
  },
  'rename-category': (el) => {
    const cat = state.categories.find((c) => c.id === el.dataset.id);
    if (!cat) return;
    const name = prompt('カテゴリ名を入力してください', cat.name);
    if (!name?.trim()) return;
    cat.name = name.trim();
    persist();
    render();
  },
  'delete-category': (el) => {
    const cat = state.categories.find((c) => c.id === el.dataset.id);
    if (!cat) return;
    const count = state.items.filter((i) => i.categoryId === cat.id).length;
    if (count > 0) {
      alert(`カテゴリ「${cat.name}」には ${count} 件の項目があります。先に項目を移動または削除してください。`);
      return;
    }
    if (!confirm(`カテゴリ「${cat.name}」を削除しますか?`)) return;
    state.categories = state.categories.filter((c) => c.id !== el.dataset.id);
    persist();
    render();
  },
  'move-category': (el) => {
    const index = state.categories.findIndex((c) => c.id === el.dataset.id);
    moveInArray(state.categories, index, Number(el.dataset.dir));
    persist();
    render();
  },

  'export-file': async () => {
    try {
      const name = await saveToFile(state);
      if (name) toast(`${name} に保存しました`);
    } catch (e) {
      console.error(e);
      toast('保存に失敗しました');
    }
  },
  'export-file-as': async () => {
    try {
      const name = await saveToFile(state, { saveAs: true });
      if (name) {
        toast(`${name} に保存しました`);
        render();
      }
    } catch (e) {
      console.error(e);
      toast('保存に失敗しました');
    }
  },
  'import-file': async () => {
    try {
      const data = await openFromFile();
      if (data) importData(data);
    } catch (e) {
      console.error(e);
      toast('読み込みに失敗しました');
    }
  },
  'download-json': () => {
    downloadJSON(state);
    toast('JSONをダウンロードしました');
  },
  'upload-json': async () => {
    try {
      const data = await uploadJSON();
      if (data) importData(data);
    } catch (e) {
      console.error(e);
      toast('読み込みに失敗しました(JSONが不正です)');
    }
  },
};

function importData(data) {
  if (!isValidState(data)) {
    toast('読み込めないファイルです(形式が違います)');
    return;
  }
  if (!confirm('現在のデータをファイルの内容で置き換えます。よろしいですか?')) return;
  state = data;
  persist();
  render();
  toast('データを読み込みました');
}

// ---------------------------------------------------------------- events

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const handler = actions[el.dataset.action];
  if (handler) {
    e.preventDefault();
    handler(el);
  }
});

// NGメモは再描画せずに保存する(フォーカスが飛ばないように)
document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.matches('[data-ng-memo]')) return;
  const session = findSession(el.dataset.session);
  if (!session) return;
  const itemId = el.dataset.item;
  const current = session.results[itemId] ?? { status: STATUS.NG, memo: '' };
  session.results[itemId] = { ...current, memo: el.value };
  session.updatedAt = now();
  persist();
});

window.addEventListener('hashchange', render);
render();
