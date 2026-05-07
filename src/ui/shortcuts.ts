export interface ShortcutHandlers {
  saveNow: () => void;
  exportPDF: () => void;
}

export function bindGlobalShortcuts(h: ShortcutHandlers): () => void {
  const handler = (e: KeyboardEvent): void => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey) return;
    if (e.key === 's') {
      e.preventDefault();
      h.saveNow();
    } else if (e.key === 'e') {
      e.preventDefault();
      h.exportPDF();
    }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
