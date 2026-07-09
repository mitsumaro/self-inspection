// 検品結果を Markdown に整形する
import { STATUS } from './status.js';

export function buildMarkdown(session) {
  const items = session.snapshot.items;
  const catName = (id) => session.snapshot.categories.find((c) => c.id === id)?.name ?? '未分類';
  const result = (itemId) => session.results[itemId] ?? { status: STATUS.UNCHECKED, memo: '' };

  const counts = { ok: 0, ng: 0, na: 0, unchecked: 0 };
  for (const item of items) counts[result(item.id).status] += 1;

  const date = (session.updatedAt || session.createdAt).slice(0, 10);
  const lines = [];
  lines.push(`## 検品結果: ${session.name}`);
  if (session.url) lines.push(`- 対象URL: ${session.url}`);
  lines.push(`- 実施日: ${date}`);
  lines.push(
    `- 結果: OK ${counts.ok} / NG ${counts.ng} / 対象外 ${counts.na} / 未確認 ${counts.unchecked}(全${items.length}項目)`
  );
  if (session.memo) lines.push(`- メモ: ${session.memo}`);

  const ngItems = items.filter((i) => result(i.id).status === STATUS.NG);
  if (ngItems.length > 0) {
    lines.push('');
    lines.push('### NG項目');
    for (const item of ngItems) {
      const memo = result(item.id).memo?.trim();
      lines.push(`- [${catName(item.categoryId)}] ${item.title}${memo ? ` — ${memo}` : ''}`);
    }
  }

  const uncheckedItems = items.filter((i) => result(i.id).status === STATUS.UNCHECKED);
  if (uncheckedItems.length > 0) {
    lines.push('');
    lines.push('### 未確認');
    for (const item of uncheckedItems) {
      lines.push(`- [${catName(item.categoryId)}] ${item.title}`);
    }
  }

  return lines.join('\n');
}
