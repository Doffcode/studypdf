import { EditorView } from '@codemirror/view';

function imageFilesFrom(items: DataTransferItemList | null | undefined, files: FileList | null | undefined): File[] {
  const out: File[] = [];
  if (items) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it) continue;
      if (it.kind === 'file' && it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) out.push(f);
      }
    }
  }
  if (out.length === 0 && files) {
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (f && f.type.startsWith('image/')) out.push(f);
    }
  }
  return out;
}

async function saveAndInsert(view: EditorView, files: File[]): Promise<void> {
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
      }
    } catch (err) {
      console.warn('image save error:', err);
    }
  }
  if (snippets.length === 0) return;
  const insert = snippets.join('\n\n');
  const pos = view.state.selection.main.head;
  view.dispatch({
    changes: { from: pos, to: pos, insert },
    selection: { anchor: pos + insert.length },
  });
}

export function imagePasteAndDrop() {
  return EditorView.domEventHandlers({
    paste(event, view) {
      const files = imageFilesFrom(event.clipboardData?.items, event.clipboardData?.files);
      if (files.length === 0) return false;
      event.preventDefault();
      void saveAndInsert(view, files);
      return true;
    },
    drop(event, view) {
      const files = imageFilesFrom(event.dataTransfer?.items, event.dataTransfer?.files);
      if (files.length === 0) return false;
      event.preventDefault();
      void saveAndInsert(view, files);
      return true;
    },
  });
}
