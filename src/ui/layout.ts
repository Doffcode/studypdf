import type { ViewMode } from './toolbar';

export interface LayoutOptions {
  app: HTMLElement;
  initialSplitRatio?: number;
}

export interface Layout {
  sidebar: HTMLElement;
  toolbar: HTMLElement;
  editorPane: HTMLElement;
  previewPane: HTMLIFrameElement;
  toasts: HTMLElement;
  setSidebarCollapsed(collapsed: boolean): void;
  toggleSidebar(): void;
  isSidebarCollapsed(): boolean;
  setView(mode: ViewMode): void;
}

const SPLIT_KEY = 'studypdf:splitRatio';
const SIDEBAR_KEY = 'studypdf:sidebarCollapsed';
const VIEW_KEY = 'studypdf:view';

export function buildLayout(opts: LayoutOptions): Layout {
  const app = opts.app;
  app.innerHTML = '';
  app.classList.add('studypdf-app');

  const sidebar = document.createElement('aside');
  sidebar.className = 'sidebar';

  const workspace = document.createElement('main');
  workspace.className = 'workspace';

  const toolbar = document.createElement('header');
  toolbar.className = 'toolbar';

  const split = document.createElement('div');
  split.className = 'split';

  const editorPane = document.createElement('div');
  editorPane.className = 'pane editor-pane';

  const splitter = document.createElement('div');
  splitter.className = 'splitter';
  splitter.setAttribute('role', 'separator');
  splitter.setAttribute('aria-orientation', 'vertical');
  splitter.setAttribute('aria-label', 'Split pane divider');
  splitter.setAttribute('aria-valuemin', '15');
  splitter.setAttribute('aria-valuemax', '85');
  splitter.tabIndex = 0;

  const previewPane = document.createElement('iframe');
  previewPane.className = 'pane preview-pane';
  previewPane.setAttribute('sandbox', 'allow-same-origin allow-scripts');
  previewPane.setAttribute('title', 'Preview');
  previewPane.src = 'preview.html';

  split.append(editorPane, splitter, previewPane);
  workspace.append(toolbar, split);

  const toasts = document.createElement('div');
  toasts.className = 'toasts';
  toasts.setAttribute('role', 'status');
  toasts.setAttribute('aria-live', 'polite');

  app.append(sidebar, workspace, toasts);

  let collapsed = localStorage.getItem(SIDEBAR_KEY) === '1';
  function applyCollapsed(): void {
    app.classList.toggle('sidebar-collapsed', collapsed);
    localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
  }
  applyCollapsed();

  let ratio = parseFloat(localStorage.getItem(SPLIT_KEY) ?? `${opts.initialSplitRatio ?? 0.5}`);
  if (!Number.isFinite(ratio) || ratio < 0.15 || ratio > 0.85) ratio = 0.5;
  function applyRatio(): void {
    split.style.gridTemplateColumns = `${ratio * 100}% 6px ${(1 - ratio) * 100}%`;
    splitter.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
  }
  applyRatio();

  splitter.addEventListener('keydown', (e) => {
    let handled = false;
    const step = 0.05;
    if (e.key === 'ArrowLeft') {
      ratio = Math.max(0.15, Math.min(0.85, ratio - step));
      handled = true;
    } else if (e.key === 'ArrowRight') {
      ratio = Math.max(0.15, Math.min(0.85, ratio + step));
      handled = true;
    } else if (e.key === 'Home') {
      ratio = 0.15;
      handled = true;
    } else if (e.key === 'End') {
      ratio = 0.85;
      handled = true;
    }

    if (handled) {
      e.preventDefault();
      applyRatio();
      localStorage.setItem(SPLIT_KEY, ratio.toString());
    }
  });

  let viewMode: ViewMode = 'split';
  const storedView = localStorage.getItem(VIEW_KEY);
  if (storedView === 'write' || storedView === 'preview') viewMode = storedView;
  function applyView(): void {
    if (viewMode === 'write') split.style.gridTemplateColumns = '100% 0 0';
    else if (viewMode === 'preview') split.style.gridTemplateColumns = '0 0 100%';
    else applyRatio();
  }
  applyView();

  let dragging = false;
  let rafId = 0;
  let pendingRatio: number | null = null;
  let dragRect: DOMRect | null = null;

  splitter.addEventListener('mousedown', (e) => {
    e.preventDefault();
    dragging = true;
    dragRect = split.getBoundingClientRect();
    document.body.classList.add('dragging-split');
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging || !dragRect) return;
    const x = e.clientX - dragRect.left;
    let r = x / dragRect.width;
    r = Math.max(0.15, Math.min(0.85, r));
    pendingRatio = r;
    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (pendingRatio != null) {
          ratio = pendingRatio;
          pendingRatio = null;
          applyRatio();
        }
      });
    }
  });
  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (pendingRatio != null) {
      ratio = pendingRatio;
      pendingRatio = null;
      applyRatio();
    }
    dragRect = null;
    document.body.classList.remove('dragging-split');
    localStorage.setItem(SPLIT_KEY, ratio.toString());
  });

  return {
    sidebar,
    toolbar,
    editorPane,
    previewPane,
    toasts,
    setSidebarCollapsed(c: boolean) { collapsed = c; applyCollapsed(); },
    toggleSidebar() { collapsed = !collapsed; applyCollapsed(); },
    isSidebarCollapsed: () => collapsed,
    setView(mode: ViewMode) {
      viewMode = mode;
      localStorage.setItem(VIEW_KEY, mode);
      applyView();
    },
  };
}
