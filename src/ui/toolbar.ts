import type { DocType } from '../store/db';

export interface ToolbarHandlers {
  onToggleSidebar: () => void;
  onExport: () => void;
  onTypeChange: (t: DocType) => void;
}

export interface ToolbarApi {
  setTitle(title: string): void;
  setType(type: DocType, autoDetected: boolean): void;
  appendRight(node: HTMLElement): void;
  setExportEnabled(enabled: boolean): void;
}

const TYPE_INFO: Record<DocType, { letter: string; label: string }> = {
  ml: { letter: 'M', label: 'ML / Research' },
  cs: { letter: 'C', label: 'CS / Algorithms' },
  math: { letter: 'X', label: 'Math / Proofs' },
  lecture: { letter: 'L', label: 'Lecture / General' },
};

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

  const typeWrap = document.createElement('div');
  typeWrap.className = 'type-wrap';

  const typeChip = document.createElement('button');
  typeChip.className = 'type-chip';
  typeChip.type = 'button';
  typeChip.setAttribute('aria-haspopup', 'menu');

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

  typeChip.addEventListener('click', (e) => {
    e.stopPropagation();
    typeMenu.classList.toggle('hidden');
  });
  document.addEventListener('click', () => typeMenu.classList.add('hidden'));

  typeWrap.append(typeChip, typeMenu);

  const exportBtn = document.createElement('button');
  exportBtn.className = 'btn primary-btn';
  exportBtn.type = 'button';
  exportBtn.textContent = 'Export PDF';
  exportBtn.addEventListener('click', handlers.onExport);

  // Type chip intentionally not appended — single rendering pipeline handles all content.
  void typeWrap;
  right.append(exportBtn);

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
    appendRight(node: HTMLElement): void {
      right.append(node);
    },
    setExportEnabled(enabled: boolean): void {
      exportBtn.disabled = !enabled;
    },
  };
}
