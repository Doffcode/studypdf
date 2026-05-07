import type { DocRecord, DocType } from '../store/db';

export interface SidebarHandlers {
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
}

export interface SidebarApi {
  setDocs(docs: DocRecord[]): void;
  setActive(id: string | null): void;
}

const TYPE_LETTER: Record<DocType, string> = { ml: 'M', cs: 'C', math: 'X', lecture: 'L' };

export function buildSidebar(parent: HTMLElement, handlers: SidebarHandlers): SidebarApi {
  parent.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'sidebar-header';

  const title = document.createElement('div');
  title.className = 'sidebar-title';
  title.textContent = 'Documents';

  const newBtn = document.createElement('button');
  newBtn.className = 'btn full-btn new-btn';
  newBtn.type = 'button';
  newBtn.textContent = '+ New';
  newBtn.addEventListener('click', handlers.onCreate);

  header.append(title, newBtn);

  const list = document.createElement('ul');
  list.className = 'doc-list';

  parent.append(header, list);

  let activeId: string | null = null;
  let cachedDocs: DocRecord[] = [];

  function paint(): void {
    list.innerHTML = '';
    if (cachedDocs.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'doc-empty';
      empty.textContent = 'No documents yet';
      list.append(empty);
      return;
    }
    for (const doc of cachedDocs) {
      const li = document.createElement('li');
      li.className = 'doc-item';
      if (doc.id === activeId) li.classList.add('active');
      li.dataset['id'] = doc.id;

      const main = document.createElement('button');
      main.className = 'doc-main';
      main.type = 'button';

      const titleEl = document.createElement('span');
      titleEl.className = 'doc-item-title';
      titleEl.textContent = doc.title || 'Untitled';

      const letter = document.createElement('span');
      letter.className = 'doc-item-type';
      letter.dataset['type'] = doc.type;
      letter.textContent = TYPE_LETTER[doc.type];

      main.append(titleEl, letter);
      main.addEventListener('click', () => handlers.onSelect(doc.id));

      const del = document.createElement('button');
      del.className = 'doc-item-delete';
      del.type = 'button';
      del.title = 'Delete';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Delete document');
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
  };
}
