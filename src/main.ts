import './styles/app.css';

import { buildLayout } from './ui/layout';
import { buildToolbar } from './ui/toolbar';
import { buildSidebar } from './ui/sidebar';
import { createToaster } from './ui/toast';
import { createThemeToggle, getStoredTheme, applyThemeToShell, type Theme } from './ui/theme-toggle';
import type { DocTheme } from './ui/toolbar';
import { bindGlobalShortcuts } from './ui/shortcuts';
import { createEditor, type EditorHandle } from './editor/editor';
import { FrameBridge } from './preview/frame-bridge';
import { render as renderMarkdown } from './preview/pipeline';
import { bundleForExport } from './preview/bundle-for-export';
import {
  listDocs, getDoc, createDoc, updateDoc, deleteDoc, restoreDoc,
  lastOpened, touchOpened, deriveTitle,
  type DocRecord, type DocType,
} from './store/docs';
import { suggestType } from './types/detector';
import { isPro } from './lib/license';

const PREVIEW_DEBOUNCE_MS = 150;
const SAVE_DEBOUNCE_MS = 1000;

function debounce<T extends (...args: any[]) => void>(fn: T, ms: number): T & { flush: () => void; cancel: () => void } {
  let timer: number | null = null;
  let lastArgs: any[] | null = null;
  const wrapped = ((...args: any[]) => {
    lastArgs = args;
    if (timer !== null) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      const a = lastArgs!;
      lastArgs = null;
      fn(...(a as Parameters<T>));
    }, ms);
  }) as T & { flush: () => void; cancel: () => void };
  wrapped.flush = () => {
    if (timer === null) return;
    window.clearTimeout(timer);
    timer = null;
    if (lastArgs) {
      const a = lastArgs;
      lastArgs = null;
      fn(...(a as Parameters<T>));
    }
  };
  wrapped.cancel = () => {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    lastArgs = null;
  };
  return wrapped;
}

async function boot(): Promise<void> {
  const appEl = document.getElementById('app');
  if (!appEl) throw new Error('#app element missing');

  // 1. Apply stored theme to the shell
  let theme: Theme = getStoredTheme();
  applyThemeToShell(theme);

  // Document theme + accent (app-level, persisted)
  const DOC_THEMES: DocTheme[] = ['classic', 'paper', 'aurora', 'midnight', 'sunset'];
  const storedDocTheme = localStorage.getItem('studypdf:doctheme') as DocTheme | null;
  let docTheme: DocTheme =
    storedDocTheme && (DOC_THEMES as string[]).includes(storedDocTheme) ? storedDocTheme : 'classic';
  let accent = localStorage.getItem('studypdf:accent') ?? '';
  if (accent && !/^#[0-9a-f]{6}$/i.test(accent)) accent = '';
  if (accent) document.documentElement.style.setProperty('--accent', accent);

  // 2. Build layout (creates the iframe, which starts loading preview.html)
  const layout = buildLayout({ app: appEl });
  const bridge = new FrameBridge(layout.previewPane);
  const toaster = createToaster(layout.toasts);

  // 3. Pick the doc to load: last opened, or create a new empty one
  let currentDoc: DocRecord;
  const last = await lastOpened();
  if (last) {
    currentDoc = last;
    await touchOpened(currentDoc.id);
  } else {
    currentDoc = await createDoc({ title: 'Welcome', content: WELCOME_DOC });
  }

  // 4. Toolbar
  const toolbar = buildToolbar(layout.toolbar, {
    onToggleSidebar: () => layout.toggleSidebar(),
    onExportPdf: () => doExport(),
    onExportHtml: () => doExportHtml(),
    onCopyHtml: () => doCopyHtml(),
    onTypeChange: (t) => onUserPickType(t),
    onThemeChange: (t) => onUserPickTheme(t),
    onAccentChange: (hex) => onUserPickAccent(hex),
    onViewChange: (mode) => layout.setView(mode),
  });
  toolbar.setTitle(currentDoc.title);
  toolbar.setType(currentDoc.type, false);
  toolbar.setTheme(docTheme);
  toolbar.setAccent(accent);

  // 5. Theme toggle (after toolbar so it docks on the right)
  const themeBtn = createThemeToggle(theme, (t) => {
    theme = t;
    applyThemeToShell(theme);
    editor.setTheme(theme);
  });
  toolbar.appendRight(themeBtn);

  // 6. Sidebar
  const sidebar = buildSidebar(layout.sidebar, {
    onSelect: (id) => switchToDoc(id),
    onCreate: () => createNewDoc(),
    onImport: () => importMarkdown(),
    onDelete: (id) => deleteWithUndo(id),
  });
  sidebar.setDocs(await listDocs());
  sidebar.setActive(currentDoc.id);

  // 7. Editor
  const editor: EditorHandle = createEditor({
    parent: layout.editorPane,
    initialDoc: currentDoc.content,
    theme,
    actions: {
      saveNow: () => savePending.flush(),
      exportPDF: () => doExport(),
    },
    onChange: (content) => {
      previewPending(content);
      savePending(content);
    },
  });

  // 8. Wait for the preview iframe to be ready, then push initial state
  await bridge.whenReady();
  bridge.setAttr('data-theme', docTheme === 'midnight' ? 'dark' : 'light');
  bridge.setAttr('data-doctheme', docTheme);
  bridge.setAttr('data-accent', accent);
  bridge.setAttr('data-doctype', currentDoc.type);
  bridge.render(renderMarkdown(currentDoc.content));
  applyDetectedType(currentDoc.content);
  publishStats(currentDoc.content);

  // 9. Global shortcuts
  bindGlobalShortcuts({
    saveNow: () => savePending.flush(),
    exportPDF: () => doExport(),
  });

  // ---------- Behaviour ----------

  const previewPending = debounce((content: string) => {
    const title = deriveTitle(content);
    if (title !== currentDoc.title) {
      currentDoc = { ...currentDoc, title };
      toolbar.setTitle(title);
    }
    publishStats(content);
    applyDetectedType(content);
    bridge.render(renderMarkdown(content));
  }, PREVIEW_DEBOUNCE_MS);

  const savePending = debounce(async (content: string) => {
    try {
      const savedId = currentDoc.id;
      const updated = await updateDoc(savedId, {
        content,
        title: currentDoc.title,
        type: currentDoc.type,
        typeLocked: currentDoc.typeLocked,
      });
      // Fence against a doc switch racing the in-flight save — only adopt the
      // result if this doc is still the active one.
      if (updated && updated.id === currentDoc.id) {
        currentDoc = updated;
        sidebar.setDocs(await listDocs());
        sidebar.setActive(currentDoc.id);
      }
    } catch (err) {
      toaster.show({ message: `Save failed: ${(err as Error).message}`, variant: 'error' });
    }
  }, SAVE_DEBOUNCE_MS);

  async function switchToDoc(id: string): Promise<void> {
    if (id === currentDoc.id) return;
    // Make sure pending changes are flushed first
    savePending.flush();
    previewPending.cancel();
    const next = await getDoc(id);
    if (!next) {
      toaster.show({ message: 'Document not found', variant: 'error' });
      return;
    }
    currentDoc = next;
    await touchOpened(currentDoc.id);
    editor.setDoc(currentDoc.content);
    toolbar.setTitle(currentDoc.title);
    toolbar.setType(currentDoc.type, false);
    bridge.setAttr('data-doctype', currentDoc.type);
    applyDetectedType(currentDoc.content);
    bridge.render(renderMarkdown(currentDoc.content));
    publishStats(currentDoc.content);
    sidebar.setActive(currentDoc.id);
  }

  async function createNewDoc(): Promise<void> {
    savePending.flush();
    previewPending.cancel();
    const fresh = await createDoc({ title: 'Untitled', content: '' });
    currentDoc = fresh;
    editor.setDoc('');
    editor.focus();
    toolbar.setTitle(currentDoc.title);
    toolbar.setType(currentDoc.type, false);
    bridge.setAttr('data-doctype', currentDoc.type);
    bridge.render('');
    publishStats('');
    sidebar.setDocs(await listDocs());
    sidebar.setActive(currentDoc.id);
  }

  async function importMarkdown(): Promise<void> {
    const res = await window.api.importMarkdown();
    if (!res.ok) {
      if (!res.canceled) {
        toaster.show({ message: `Import failed: ${res.error ?? 'unknown error'}`, variant: 'error' });
      }
      return;
    }
    savePending.flush();
    previewPending.cancel();
    const doc = await createDoc({ title: res.name ?? 'Imported', content: res.content ?? '' });
    currentDoc = doc;
    editor.setDoc(doc.content);
    editor.focus();
    toolbar.setTitle(doc.title);
    toolbar.setType(doc.type, false);
    bridge.setAttr('data-doctype', doc.type);
    bridge.render(renderMarkdown(doc.content));
    publishStats(doc.content);
    sidebar.setDocs(await listDocs());
    sidebar.setActive(doc.id);
    toaster.show({ message: `Imported "${doc.title}"`, variant: 'success', durationMs: 4000 });
  }

  async function deleteWithUndo(id: string): Promise<void> {
    const removed = await deleteDoc(id);
    if (!removed) return;
    sidebar.setDocs(await listDocs());

    // If we deleted the active doc, fall back to the next most-recent
    if (id === currentDoc.id) {
      const others = await listDocs();
      if (others[0]) {
        await switchToDoc(others[0].id);
      } else {
        await createNewDoc();
      }
    }
    toaster.show({
      message: `Deleted "${removed.title || 'Untitled'}"`,
      action: {
        label: 'Undo',
        onClick: async () => {
          await restoreDoc(removed);
          sidebar.setDocs(await listDocs());
        },
      },
      durationMs: 5000,
    });
  }

  async function onUserPickType(t: DocType): Promise<void> {
    currentDoc = { ...currentDoc, type: t, typeLocked: true };
    toolbar.setType(t, false);
    bridge.setAttr('data-doctype', t);
    bridge.render(renderMarkdown(editor.getDoc()));
    try {
      const updated = await updateDoc(currentDoc.id, { type: t, typeLocked: true });
      if (updated) {
        currentDoc = updated;
        sidebar.setDocs(await listDocs());
        sidebar.setActive(currentDoc.id);
      }
    } catch (err) {
      toaster.show({ message: `Save failed: ${(err as Error).message}`, variant: 'error' });
    }
  }

  // Auto-detection: only applies while the user hasn't manually locked the type.
  // Flips the doc type when the detector is confident enough.
  function applyDetectedType(content: string): void {
    if (currentDoc.typeLocked) return;
    const t = suggestType(content, currentDoc.type, false);
    if (t !== currentDoc.type) {
      currentDoc = { ...currentDoc, type: t };
      toolbar.setType(t, true);
      bridge.setAttr('data-doctype', t);
    }
  }

  function publishStats(content: string): void {
    const words = content.trim() ? content.trim().split(/\s+/).length : 0;
    const readTime = Math.max(1, Math.round(words / 200));
    const headings = (content.match(/^#{1,6}\s/mg) ?? []).length;
    sidebar.setStats({ words, readTime, headings });
  }

  function onUserPickTheme(t: DocTheme): void {
    docTheme = t;
    localStorage.setItem('studypdf:doctheme', t);
    toolbar.setTheme(t);
    bridge.setAttr('data-doctheme', t);
    bridge.setAttr('data-theme', t === 'midnight' ? 'dark' : 'light');
  }

  function onUserPickAccent(hex: string): void {
    accent = hex;
    localStorage.setItem('studypdf:accent', hex);
    document.documentElement.style.setProperty('--accent', hex);
    bridge.setAttr('data-accent', hex);
  }

  async function doExportHtml(): Promise<void> {
    toolbar.setExportEnabled(false);
    try {
      savePending.flush();
      previewPending.flush();
      const content = editor.getDoc();
      const renderedHtml = await bridge.getHtml();
      const bundle = await bundleForExport(renderedHtml, { doctheme: docTheme, doctype: currentDoc.type, accent, pro: isPro() });
      const suggested = deriveTitle(content, 'StudyPDF');
      const result = await window.api.exportHtml(bundle, suggested);
      if (result.ok && result.path) {
        toaster.show({
          message: `Exported HTML to ${result.path}`,
          variant: 'success',
          action: { label: 'Show in folder', onClick: () => window.api.revealInFolder(result.path!) },
          durationMs: 6000,
        });
      } else {
        toaster.show({ message: `Export failed: ${result.error ?? 'unknown error'}`, variant: 'error' });
      }
    } catch (err) {
      toaster.show({ message: `Export failed: ${(err as Error).message}`, variant: 'error' });
    } finally {
      toolbar.setExportEnabled(true);
    }
  }

  async function doCopyHtml(): Promise<void> {
    try {
      previewPending.flush();
      const renderedHtml = await bridge.getHtml();
      const bundle = await bundleForExport(renderedHtml, { doctheme: docTheme, doctype: currentDoc.type, accent, pro: isPro() });
      await navigator.clipboard.writeText(bundle);
      toaster.show({ message: 'HTML copied to clipboard', variant: 'success', durationMs: 3000 });
    } catch (err) {
      toaster.show({ message: `Copy failed: ${(err as Error).message}`, variant: 'error' });
    }
  }

  async function doExport(): Promise<void> {
    toolbar.setExportEnabled(false);
    try {
      // Flush any pending edits so the export reflects what's on screen
      savePending.flush();
      previewPending.flush();
      const content = editor.getDoc();
      // Pull the iframe's currently-rendered DOM (Mermaid SVGs + KaTeX
      // already in place) so the export bundle is fully static.
      const renderedHtml = await bridge.getHtml();
      const bundle = await bundleForExport(renderedHtml, { doctheme: docTheme, doctype: currentDoc.type, accent, pro: isPro() });
      const suggested = deriveTitle(content, 'StudyPDF');
      const result = await window.api.exportPDF(bundle, suggested);
      if (result.ok && result.path) {
        toaster.show({
          message: `Exported to ${result.path}`,
          variant: 'success',
          action: {
            label: 'Show in folder',
            onClick: () => window.api.revealInFolder(result.path!),
          },
          durationMs: 6000,
        });
      } else {
        toaster.show({ message: `Export failed: ${result.error ?? 'unknown error'}`, variant: 'error' });
      }
    } catch (err) {
      toaster.show({ message: `Export failed: ${(err as Error).message}`, variant: 'error' });
    } finally {
      toolbar.setExportEnabled(true);
    }
  }
}

const WELCOME_DOC = `# Welcome to StudyPDF

Paste markdown from Claude (or anywhere) and export a polished PDF.

## What it does

- **Auto-detects** the type of note: ML / CS / Math / Lecture
- **Preview** updates as you type
- **Export PDF** with one click — saved to \`~/Documents/StudyPDF/\`

## Try it

\`\`\`python
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
\`\`\`

| Library | Purpose |
| --- | --- |
| markdown-it | Markdown parsing |
| CodeMirror 6 | Editor |
| Electron | Desktop runtime |

> Tip: hit **Ctrl+E** to export, **Ctrl+S** to save now.

[^1]: Phase 1 ships the core flow. Math, diagrams and charts come in Phase 2 and 3.

That's it[^1].
`;

boot().catch((err) => {
  console.error('Boot failed:', err);
  document.body.innerHTML = `<pre style="padding:24px;font-family:monospace;color:#991b1b;">Boot failed: ${(err as Error).message}\n\n${(err as Error).stack ?? ''}</pre>`;
});
