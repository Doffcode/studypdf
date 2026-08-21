import type { DocType } from '../store/db';

export type DocTheme = 'classic' | 'paper' | 'aurora' | 'midnight' | 'sunset';
export type ViewMode = 'write' | 'split' | 'preview';

export const DOC_THEMES: Array<{ id: DocTheme; label: string; swatch: string }> = [
  { id: 'classic', label: 'Classic', swatch: 'linear-gradient(135deg,#ffffff,#eef0f4)' },
  { id: 'paper', label: 'Paper', swatch: 'linear-gradient(135deg,#faf8f2,#e6dfc9)' },
  { id: 'aurora', label: 'Aurora', swatch: 'linear-gradient(135deg,#ffffff,#c7d2fe)' },
  { id: 'midnight', label: 'Midnight', swatch: 'linear-gradient(135deg,#20242d,#3a4252)' },
  { id: 'sunset', label: 'Sunset', swatch: 'linear-gradient(135deg,#fdf7f1,#f0cf9f)' },
];

export interface ToolbarHandlers {
  onToggleSidebar: () => void;
  onExportPdf: () => void;
  onExportHtml: () => void;
  onCopyHtml: () => void;
  onTypeChange: (t: DocType) => void;
  onThemeChange: (t: DocTheme) => void;
  onAccentChange: (hex: string) => void;
  onViewChange: (mode: ViewMode) => void;
}

export interface ToolbarApi {
  setTitle(title: string): void;
  setType(type: DocType, autoDetected: boolean): void;
  setTheme(theme: DocTheme): void;
  setAccent(hex: string): void;
  appendRight(node: HTMLElement): void;
  setExportEnabled(enabled: boolean): void;
  setView(mode: ViewMode): void;
}

const TYPE_INFO: Record<DocType, { letter: string; label: string }> = {
  ml: { letter: 'M', label: 'ML / Research' },
  cs: { letter: 'C', label: 'CS / Algorithms' },
  math: { letter: 'X', label: 'Math / Proofs' },
  lecture: { letter: 'L', label: 'Lecture / General' },
};

function buildMenu(button: HTMLElement, menu: HTMLElement): void {
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.classList.toggle('hidden');
  });
}

export function buildToolbar(parent: HTMLElement, handlers: ToolbarHandlers): ToolbarApi {
  parent.innerHTML = '';

  const left = document.createElement('div');
  left.className = 'toolbar-left';

  const sidebarBtn = document.createElement('button');
  sidebarBtn.className = 'btn icon-btn';
  sidebarBtn.type = 'button';
  sidebarBtn.title = 'Toggle sidebar';
  sidebarBtn.setAttribute('aria-label', 'Toggle sidebar');
  sidebarBtn.textContent = '☰';
  sidebarBtn.addEventListener('click', handlers.onToggleSidebar);

  const title = document.createElement('div');
  title.className = 'doc-title';
  title.textContent = 'Untitled';

  left.append(sidebarBtn, title);

  const right = document.createElement('div');
  right.className = 'toolbar-right';

  // Document type chip + menu
  const typeWrap = document.createElement('div');
  typeWrap.className = 'type-wrap';
  const typeChip = document.createElement('button');
  typeChip.className = 'type-chip';
  typeChip.type = 'button';
  typeChip.setAttribute('aria-haspopup', 'menu');
  typeChip.title = 'Document type';
  const typeMenu = document.createElement('div');
  typeMenu.className = 'type-menu hidden';
  typeMenu.setAttribute('role', 'menu');

  (['ml', 'cs', 'math', 'lecture'] as DocType[]).forEach((t) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'type-menu-item';
    item.dataset['type'] = t;
    item.setAttribute('role', 'menuitem');
    item.innerHTML = `<span class="type-letter">${TYPE_INFO[t].letter}</span><span>${TYPE_INFO[t].label}</span>`;
    item.addEventListener('click', () => {
      typeMenu.classList.add('hidden');
      handlers.onTypeChange(t);
    });
    typeMenu.append(item);
  });
  buildMenu(typeChip, typeMenu);
  typeWrap.append(typeChip, typeMenu);

  // Document theme picker
  const themeWrap = document.createElement('div');
  themeWrap.className = 'type-wrap';
  const themeBtn = document.createElement('button');
  themeBtn.className = 'btn theme-chip';
  themeBtn.type = 'button';
  themeBtn.title = 'Document theme';
  const themeSwatch = document.createElement('span');
  themeSwatch.className = 'theme-swatch-inline';
  themeSwatch.style.background = 'linear-gradient(135deg,#ffffff,#eef0f4)';
  const themeLabel = document.createElement('span');
  themeLabel.className = 'theme-chip-label';
  themeLabel.textContent = 'Classic';
  themeBtn.append(themeSwatch, themeLabel);
  const themeMenu = document.createElement('div');
  themeMenu.className = 'theme-menu hidden';
  themeMenu.setAttribute('role', 'menu');

  for (const t of DOC_THEMES) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'theme-menu-item';
    item.dataset['theme'] = t.id;
    item.setAttribute('role', 'menuitem');
    const swatch = document.createElement('span');
    swatch.className = 'theme-swatch';
    swatch.style.background = t.swatch;
    const label = document.createElement('span');
    label.textContent = t.label;
    item.append(swatch, label);
    item.addEventListener('click', () => {
      themeMenu.classList.add('hidden');
      handlers.onThemeChange(t.id);
    });
    themeMenu.append(item);
  }
  buildMenu(themeBtn, themeMenu);
  themeWrap.append(themeBtn, themeMenu);

  // Accent color — the "pen" across app, preview and PDF
  const accentInput = document.createElement('input');
  accentInput.type = 'color';
  accentInput.className = 'accent-input';
  accentInput.value = '#4f46e5';
  accentInput.title = 'Accent color — the "pen" across app, preview and PDF';
  accentInput.addEventListener('input', () => handlers.onAccentChange(accentInput.value));

  // Export group
  const exportWrap = document.createElement('div');
  exportWrap.className = 'type-wrap';
  const exportBtn = document.createElement('button');
  exportBtn.className = 'btn primary-btn';
  exportBtn.type = 'button';
  exportBtn.textContent = 'Export PDF';
  exportBtn.addEventListener('click', handlers.onExportPdf);
  const moreBtn = document.createElement('button');
  moreBtn.className = 'btn icon-btn more-btn';
  moreBtn.type = 'button';
  moreBtn.title = 'More export options';
  moreBtn.textContent = '⋯';
  const exportMenu = document.createElement('div');
  exportMenu.className = 'type-menu hidden';
  exportMenu.setAttribute('role', 'menu');
  const htmlItem = document.createElement('button');
  htmlItem.type = 'button';
  htmlItem.className = 'type-menu-item';
  htmlItem.textContent = 'Export HTML…';
  htmlItem.addEventListener('click', () => {
    exportMenu.classList.add('hidden');
    handlers.onExportHtml();
  });
  const copyItem = document.createElement('button');
  copyItem.type = 'button';
  copyItem.className = 'type-menu-item';
  copyItem.textContent = 'Copy HTML';
  copyItem.addEventListener('click', () => {
    exportMenu.classList.add('hidden');
    handlers.onCopyHtml();
  });
  exportMenu.append(htmlItem, copyItem);
  buildMenu(moreBtn, exportMenu);
  exportWrap.append(exportBtn, moreBtn, exportMenu);

  // View mode switch: Write | Split | Preview
  const viewWrap = document.createElement('div');
  viewWrap.className = 'view-switch';
  viewWrap.setAttribute('role', 'group');
  viewWrap.setAttribute('aria-label', 'View mode');
  const VIEWS: Array<{ id: ViewMode; icon: string; label: string }> = [
    { id: 'write', icon: '✍', label: 'Write' },
    { id: 'split', icon: '◫', label: 'Split' },
    { id: 'preview', icon: '📄', label: 'Preview' },
  ];
  const viewBtns: Partial<Record<ViewMode, HTMLButtonElement>> = {};
  for (const v of VIEWS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'view-btn';
    b.title = `${v.label} view`;
    b.setAttribute('aria-label', `${v.label} view`);
    b.textContent = v.icon;
    b.addEventListener('click', () => handlers.onViewChange(v.id));
    viewBtns[v.id] = b;
    viewWrap.append(b);
  }

  document.addEventListener('click', () => {
    typeMenu.classList.add('hidden');
    themeMenu.classList.add('hidden');
    exportMenu.classList.add('hidden');
  });

  right.append(viewWrap, typeWrap, themeWrap, accentInput, exportWrap);
  parent.append(left, right);

  return {
    setTitle(t: string): void {
      const safe = t.trim() || 'Untitled';
      title.textContent = safe;
      title.title = safe;
    },
    setType(type: DocType, autoDetected: boolean): void {
      typeChip.dataset['type'] = type;
      typeChip.dataset['auto'] = autoDetected ? '1' : '0';
      const info = TYPE_INFO[type];
      typeChip.innerHTML = `<span class="type-letter">${info.letter}</span>`;
      typeChip.title = `${info.label}${autoDetected ? ' · auto-detected' : ''} — click to change`;
      typeMenu.querySelectorAll('[data-type]').forEach((el) => {
        const matches = (el as HTMLElement).dataset['type'] === type;
        el.classList.toggle('selected', matches);
      });
    },
    setTheme(theme: DocTheme): void {
      const t = DOC_THEMES.find((x) => x.id === theme) ?? DOC_THEMES[0]!;
      themeSwatch.style.background = t.swatch;
      themeLabel.textContent = t.label;
      themeBtn.title = `Document theme: ${t.label}`;
      themeMenu.querySelectorAll('[data-theme]').forEach((el) => {
        const matches = (el as HTMLElement).dataset['theme'] === theme;
        el.classList.toggle('selected', matches);
      });
    },
    setAccent(hex: string): void {
      if (hex && /^#[0-9a-f]{6}$/i.test(hex)) accentInput.value = hex;
    },
    appendRight(node: HTMLElement): void {
      right.append(node);
    },
    setExportEnabled(enabled: boolean): void {
      exportBtn.disabled = !enabled;
    },
    setView(mode: ViewMode): void {
      (['write', 'split', 'preview'] as ViewMode[]).forEach((m) => {
        const b = viewBtns[m];
        if (b) b.classList.toggle('active', m === mode);
      });
    },
  };
}
