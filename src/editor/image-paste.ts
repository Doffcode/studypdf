import { EditorView } from '@codemirror/view';
import type { Toaster } from '../ui/toast';

const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml']);

// Threaded in from main.ts (the toaster + active doc live there). Kept as module
// state so the editor extension itself doesn't need to be re-created on each boot.
let toaster: Toaster | null = null;
let getCurrentDocId: (() => string) | null = null;

export function setImagePasteToaster(t: Toaster | null): void {
  toaster = t;
}

export function setImagePasteDocIdSource(fn: (() => string) | null): void {
  getCurrentDocId = fn;
}

function notifyError(message: string): void {
  toaster?.show({ message, variant: 'error' });
}

function rejectReason(file: File): string {
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) return `unsupported type (${file.type || 'unknown'})`;
  return `over 20 MB (${Math.round(file.size / (1024 * 1024))} MB)`;
}

function partitionImageFiles(
  items: DataTransferItemList | null | undefined,
  files: FileList | null | undefined
): { ok: File[]; rejected: File[] } {
  const ok: File[] = [];
  const rejected: File[] = [];
  function consider(f: File | null | undefined): void {
    if (!f) return;
    const mime = (f.type || '').toLowerCase();
    if (!mime.startsWith('image/')) return; // ignore non-image clipboard/drop content
    if (!ALLOWED_MIME_TYPES.has(mime) || f.size > MAX_IMAGE_BYTES) {
      rejected.push(f);
    } else {
      ok.push(f);
    }
  }
  if (items) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it || it.kind !== 'file') continue;
      consider(it.getAsFile());
    }
  }
  // Fall back to the FileList only when the items list yielded no images at all.
  if (ok.length === 0 && rejected.length === 0 && files) {
    for (let i = 0; i < files.length; i++) consider(files[i]);
  }
  return { ok, rejected };
}

async function saveAndInsert(view: EditorView, files: File[]): Promise<void> {
  // Capture position + active doc SYNCHRONOUSLY (before any async work) so we can
  // verify nothing changed before mutating the document.
  const pos = view.state.selection.main.head;
  const docId = getCurrentDocId ? getCurrentDocId() : null;

  const snippets: string[] = [];
  for (const file of files) {
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const res = await window.api.images.save(buf, file.type || 'application/octet-stream');
      if (res.ok && res.id) {
        const alt = file.name ? file.name.replace(/[\[\]()]/g, '') : 'image';
        snippets.push(`![${alt}](idb-blob://${res.id})`);
      } else {
        console.warn('image save failed:', res.error);
        notifyError(`Image save failed: ${res.error ?? 'unknown error'}`);
      }
    } catch (err) {
      console.warn('image save error:', err);
      notifyError(`Image save failed: ${(err as Error).message}`);
    }
  }
  if (snippets.length === 0) return;

  // Only insert if the editor is still mounted and the doc/cursor are unchanged.
  if (!view.dom.isConnected) return;
  if (getCurrentDocId && getCurrentDocId() !== docId) return;
  if (view.state.selection.main.head !== pos) return;

  const insert = snippets.join('\n\n');
  view.dispatch({
    changes: { from: pos, to: pos, insert },
    selection: { anchor: pos + insert.length },
  });
}

export function imagePasteAndDrop() {
  return EditorView.domEventHandlers({
    paste(event, view) {
      const { ok, rejected } = partitionImageFiles(event.clipboardData?.items, event.clipboardData?.files);
      if (ok.length === 0 && rejected.length === 0) return false;
      for (const f of rejected) {
        notifyError(`Image "${f.name || 'image'}" was not inserted: ${rejectReason(f)}.`);
      }
      if (ok.length === 0) return false; // don't consume the clipboard when everything was rejected
      event.preventDefault();
      void saveAndInsert(view, ok);
      return true;
    },
    drop(event, view) {
      const { ok, rejected } = partitionImageFiles(event.dataTransfer?.items, event.dataTransfer?.files);
      if (ok.length === 0 && rejected.length === 0) return false;
      for (const f of rejected) {
        notifyError(`Image "${f.name || 'image'}" was not inserted: ${rejectReason(f)}.`);
      }
      if (ok.length === 0) return false; // don't handle drops we rejected
      event.preventDefault();
      void saveAndInsert(view, ok);
      return true;
    },
  });
}
