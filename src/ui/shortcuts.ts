export interface ShortcutHandlers {
  saveNow: () => void;
  exportPDF: () => void;
  newDocument: () => void;
  toggleSidebar: () => void;
  cycleView: () => void;
}

export function bindGlobalShortcuts(h: ShortcutHandlers): () => void {
  const handler = (e: KeyboardEvent): void => {
    // CodeMirror handles Mod-e/Mod-s first and preventDefaults; don't double-fire.
    if (e.defaultPrevented) return;
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey) return;
    if (e.key === 's') {
      e.preventDefault();
      h.saveNow();
    } else if (e.key === 'e') {
      e.preventDefault();
      h.exportPDF();
    } else if (e.key === 'n') {
      e.preventDefault();
      h.newDocument();
    } else if (e.key === 'b') {
      e.preventDefault();
      h.toggleSidebar();
    } else if (e.key === 'V' && e.shiftKey) {
      e.preventDefault();
      h.cycleView();
    }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
