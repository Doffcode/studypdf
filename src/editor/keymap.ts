import { keymap } from '@codemirror/view';
import type { Extension } from '@codemirror/state';

export interface EditorActions {
  saveNow: () => void;
  exportPDF: () => void;
}

export function appKeymap(actions: EditorActions): Extension {
  return keymap.of([
    {
      key: 'Mod-s',
      preventDefault: true,
      run: () => {
        actions.saveNow();
        return true;
      },
    },
    {
      key: 'Mod-e',
      preventDefault: true,
      run: () => {
        actions.exportPDF();
        return true;
      },
    },
  ]);
}
