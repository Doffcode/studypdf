import { EditorState, Transaction, type Extension } from '@codemirror/state';
import { EditorView, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection } from '@codemirror/view';
import { imagePasteAndDrop } from './image-paste';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { keymap } from '@codemirror/view';
import { syntaxHighlighting, defaultHighlightStyle, bracketMatching, indentOnInput } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { markdownExtension } from './markdown-lang';
import { appKeymap, type EditorActions } from './keymap';

export type EditorTheme = 'light' | 'dark';

export interface EditorHandle {
  view: EditorView;
  getDoc(): string;
  setDoc(doc: string): void;
  setTheme(theme: EditorTheme): void;
  insertPageBreak(): void;
  focus(): void;
  destroy(): void;
}

export interface EditorOptions {
  parent: HTMLElement;
  initialDoc: string;
  theme: EditorTheme;
  actions: EditorActions;
  onChange: (doc: string) => void;
}

export function createEditor(opts: EditorOptions): EditorHandle {
  const themeCompartmentExt: Extension[] = [];
  let currentTheme: EditorTheme = opts.theme;

  const baseExtensions: Extension[] = [
    lineNumbers(),
    highlightActiveLine(),
    highlightActiveLineGutter(),
    drawSelection(),
    history(),
    bracketMatching(),
    indentOnInput(),
    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
    markdownExtension(),
    keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
    appKeymap(opts.actions),
    imagePasteAndDrop(),
    EditorView.contentAttributes.of({
      'aria-label': 'Markdown editor',
      'aria-multiline': 'true',
    }),
    EditorView.lineWrapping,
    EditorView.theme({
      '&': { height: '100%', fontSize: '14px' },
      '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', lineHeight: '1.55' },
      '.cm-content': { padding: '12px 16px' },
    }),
    EditorView.updateListener.of((u) => {
      if (u.docChanged) opts.onChange(u.state.doc.toString());
    }),
  ];

  function buildState(doc: string, theme: EditorTheme): EditorState {
    const themed: Extension[] = theme === 'dark' ? [oneDark] : [];
    return EditorState.create({
      doc,
      extensions: [...baseExtensions, ...themeCompartmentExt, ...themed],
    });
  }

  const view = new EditorView({
    state: buildState(opts.initialDoc, opts.theme),
    parent: opts.parent,
  });

  function doInsertPageBreak(): void {
    const mainSel = view.state.selection.main;
    const insertText = '\n\n\\pagebreak\n\n';
    view.dispatch({
      changes: { from: mainSel.from, to: mainSel.to, insert: insertText },
      selection: { anchor: mainSel.from + insertText.length },
    });
    view.focus();
  }

  opts.actions.insertPageBreak = doInsertPageBreak;

  return {
    view,
    getDoc: () => view.state.doc.toString(),
    setDoc: (doc: string) => {
      // Don't record the full-document swap in history — otherwise Ctrl+Z after
      // switching docs resurrects the previous document's text.
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: doc },
        annotations: Transaction.addToHistory.of(false),
      });
    },
    setTheme: (theme: EditorTheme) => {
      if (theme === currentTheme) return;
      currentTheme = theme;
      const next = buildState(view.state.doc.toString(), theme);
      view.setState(next);
    },
    insertPageBreak: doInsertPageBreak,
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}
