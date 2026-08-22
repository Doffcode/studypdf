import type { DocRecord } from '../store/db';

export interface DocStats {
  words: number;
  readTime: number;
  headings: number;
}

export interface SidebarHandlers {
  onSelect: (id: string) => void;
  onCreate: () => void;
  onImport: () => void;
  onDelete: (id: string) => void;
}

export interface SidebarApi {
  setDocs(docs: DocRecord[]): void;
  setActive(id: string | null): void;
  setStats(stats: DocStats): void;
}

const TYPE_LETTERS: Record<string, string> = {
  ml: 'M',
  cs: 'C',
  math: 'X',
  lecture: 'L',
};

export function buildSidebar(parent: HTMLElement, handlers: SidebarHandlers): SidebarApi {
  parent.innerHTML = '';

  // Brand
  const brand = document.createElement('div');
  brand.className = 'sidebar-brand';
  const mark = document.createElement('div');
  mark.className = 'brand-mark';
  mark.textContent = 'SP';
  const brandText = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'brand-name';
  name.textContent = 'StudyPDF';
  const eyebrow = document.createElement('div');
  eyebrow.className = 'brand-eyebrow';
  eyebrow.textContent = 'Markdown → PDF';
  brandText.append(name, eyebrow);
  brand.append(mark, brandText);

  // Header: title + New
  const header = document.createElement('div');
  header.className = 'sidebar-header';
  const title = document.createElement('div');
  title.className = 'sidebar-title';
  title.textContent = 'Documents';
  const newBtn = document.createElement('button');
  newBtn.className = 'btn new-btn';
  newBtn.type = 'button';
  newBtn.textContent = '+ New';
  newBtn.title = 'New document';
  newBtn.addEventListener('click', handlers.onCreate);
  header.append(title, newBtn);

  const openBtn = document.createElement('button');
  openBtn.className = 'btn new-btn open-btn';
  openBtn.type = 'button';
  openBtn.textContent = 'Import…';
  openBtn.title = 'Import a Markdown or text file';
  openBtn.addEventListener('click', handlers.onImport);
  header.append(openBtn);

  // Search filter
  const searchWrap = document.createElement('div');
  searchWrap.className = 'sidebar-search';
  searchWrap.style.padding = '0 12px 8px';
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'sidebar-search-input';
  searchInput.placeholder = 'Search documents…';
  searchInput.setAttribute('aria-label', 'Search documents');
  searchInput.style.width = '100%';
  searchInput.style.boxSizing = 'border-box';
  searchInput.style.padding = '5px 8px';
  searchInput.style.fontSize = '12.5px';
  searchInput.style.fontFamily = 'inherit';
  searchInput.style.border = '1px solid var(--border)';
  searchInput.style.borderRadius = 'var(--radius)';
  searchInput.style.background = 'var(--bg)';
  searchInput.style.color = 'var(--text)';
  searchWrap.append(searchInput);

  // Doc list
  const list = document.createElement('ul');
  list.className = 'doc-list';

  // Stats footer
  const footer = document.createElement('footer');
  footer.className = 'sidebar-footer';
  const statDefs: Array<[string, string]> = [
    ['stat-words', 'Words'],
    ['stat-read', 'Read'],
    ['stat-heads', 'Headings'],
  ];
  const statValues: Record<string, HTMLElement> = {};
  for (const [cls, label] of statDefs) {
    const cell = document.createElement('div');
    cell.className = 'stat';
    const value = document.createElement('span');
    value.className = 'stat-value';
    value.textContent = '0';
    const lbl = document.createElement('span');
    lbl.className = 'stat-label';
    lbl.textContent = label;
    cell.append(value, lbl);
    footer.append(cell);
    statValues[cls] = value;
  }

  parent.append(brand, header, searchWrap, list, footer);

  let activeId: string | null = null;
  let cachedDocs: DocRecord[] = [];
  let filterQuery = '';

  searchInput.addEventListener('input', () => {
    filterQuery = searchInput.value.trim().toLowerCase();
    paint();
  });

  function paint(): void {
    list.innerHTML = '';
    const visibleDocs = filterQuery
      ? cachedDocs.filter((doc) => (doc.title || 'Untitled').toLowerCase().includes(filterQuery))
      : cachedDocs;

    if (visibleDocs.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'doc-empty';
      empty.textContent = cachedDocs.length === 0 ? 'No documents yet' : 'No matching documents';
      list.append(empty);
      return;
    }
    for (const doc of visibleDocs) {
      const li = document.createElement('li');
      li.className = 'doc-item';
      if (doc.id === activeId) {
        li.classList.add('active');
        li.setAttribute('aria-current', 'true');
      }
      li.dataset['id'] = doc.id;

      const main = document.createElement('button');
      main.className = 'doc-main';
      main.type = 'button';

      const typeEl = document.createElement('span');
      typeEl.className = 'doc-item-type';
      typeEl.dataset['type'] = doc.type;
      typeEl.textContent = TYPE_LETTERS[doc.type] ?? '?';
      typeEl.setAttribute('aria-hidden', 'true');

      const titleEl = document.createElement('span');
      titleEl.className = 'doc-item-title';
      titleEl.textContent = doc.title || 'Untitled';

      main.append(typeEl, titleEl);
      main.addEventListener('click', () => handlers.onSelect(doc.id));

      const del = document.createElement('button');
      del.className = 'doc-item-delete';
      del.type = 'button';
      del.title = 'Delete';
      del.textContent = '×';
      del.setAttribute('aria-label', `Delete ${doc.title || 'Untitled'}`);
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.onDelete(doc.id);
      });

      li.append(main, del);
      list.append(li);
    }
  }

  return {
    setDocs(docs) { cachedDocs = docs; paint(); },
    setActive(id) { activeId = id; paint(); },
    setStats({ words, readTime, headings }) {
      statValues['stat-words']!.textContent = words.toLocaleString();
      statValues['stat-read']!.textContent = `${readTime}m`;
      statValues['stat-heads']!.textContent = String(headings);
    },
  };
}
