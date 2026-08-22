import { getDB, type DocRecord, type DocType } from './db';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  // Fallback (very unlikely path in modern Electron Chromium).
  return 'd-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export async function listDocs(): Promise<DocRecord[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('docs', 'byUpdatedAt');
  return all.reverse(); // newest first
}

export async function getDoc(id: string): Promise<DocRecord | undefined> {
  const db = await getDB();
  return db.get('docs', id);
}

export async function createDoc(input?: Partial<Pick<DocRecord, 'title' | 'content' | 'type'>>): Promise<DocRecord> {
  const db = await getDB();
  const now = Date.now();
  const doc: DocRecord = {
    id: uuid(),
    title: input?.title ?? 'Untitled',
    content: input?.content ?? '',
    type: input?.type ?? 'lecture',
    typeLocked: false,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
  await db.put('docs', doc);
  return doc;
}

export type DocPatch = Partial<Pick<DocRecord, 'title' | 'content' | 'type' | 'typeLocked' | 'lastOpenedAt'>>;

export async function updateDoc(id: string, patch: DocPatch): Promise<DocRecord | undefined> {
  const db = await getDB();
  const tx = db.transaction('docs', 'readwrite');
  const existing = await tx.store.get(id);
  if (!existing) {
    await tx.done;
    return undefined;
  }
  const next: DocRecord = {
    ...existing,
    ...patch,
    updatedAt: Date.now(),
  };
  await tx.store.put(next);
  await tx.done;
  return next;
}

export async function deleteDoc(id: string): Promise<DocRecord | undefined> {
  const db = await getDB();
  const existing = await db.get('docs', id);
  if (!existing) return undefined;
  await db.delete('docs', id);
  return existing; // returned so the UI can offer undo
}

export async function restoreDoc(doc: DocRecord): Promise<void> {
  const db = await getDB();
  await db.put('docs', doc);
}

export async function lastOpened(): Promise<DocRecord | undefined> {
  const db = await getDB();
  const cursor = await db.transaction('docs').store.index('byLastOpenedAt').openCursor(null, 'prev');
  return cursor?.value;
}

export async function touchOpened(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('docs', 'readwrite');
  const existing = await tx.store.get(id);
  if (!existing) {
    await tx.done;
    return;
  }
  existing.lastOpenedAt = Date.now();
  await tx.store.put(existing);
  await tx.done;
}

export function deriveTitle(content: string, fallback = 'Untitled'): string {
  const lines = content.split('\n');
  let i = 0;
  // Skip a leading YAML frontmatter block (--- ... ---) if present.
  if (lines[0]?.trim() === '---') {
    i = 1;
    while (i < lines.length && lines[i]!.trim() !== '---') i++;
    i++; // skip past the closing ---
  }
  for (; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (!line) continue;
    const h1 = line.match(/^#\s+(.+)$/);
    if (h1 && h1[1]) return h1[1].trim().slice(0, 120);
    return line.slice(0, 120);
  }
  return fallback;
}

export type { DocRecord, DocType };
