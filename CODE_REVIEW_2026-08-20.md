# StudyPDF — Autonomous Code Review · 2026-08-20

Read-only pass over every first-party source file. Nothing was modified during review.
Three of these were already fixed in the same session (see "Fixed" tags).

## Top 5 worth fixing first

1. **Doc-switch save race** (`src/main.ts`) — in-flight autosave can revert a switch or write doc B's content into doc A. **[FIXED]** saves are now id-fenced (`updated.id === currentDoc.id`).
2. **`setDoc` undo pollution** (`src/editor/editor.ts:74`) — Ctrl+Z after switching/creating a doc resurrected the previous doc's text. **[FIXED]** via `Transaction.addToHistory.of(false)`.
3. **Mermaid `loose` + same-origin sandbox XSS** (`src/preview/mermaid-service.ts:45`, `src/ui/layout.ts:48`) — untrusted pasted markdown can run code with full `window.api` access. **NOT FIXED** — set `securityLevel: 'strict'`, and don't pair `allow-same-origin` with `allow-scripts` on the preview iframe.
4. **Ctrl+E double export** (`src/editor/keymap.ts` + `src/ui/shortcuts.ts`) — one keystroke wrote two PDFs. **[FIXED]** via `e.defaultPrevented` guard.
5. **Theme toggle wipes undo history** (`src/editor/editor.ts:77-82`) — `setState` rebuilds history on light/dark toggle. **NOT FIXED** — use a `Compartment` + `reconfigure`.

## High

1. Race condition: in-flight autosave clobbers `currentDoc` during a doc switch → wrong doc shown / cross-doc content overwrite. **[FIXED]**
2. `editor.setDoc` pollutes undo history → Ctrl+Z resurrects previous document, then autosave writes it into the wrong doc. **[FIXED]**
3. Mermaid `securityLevel: 'loose'` + preview iframe sandbox `allow-same-origin allow-scripts` = XSS from untrusted markdown (reads `parent.window.api`). **NOT FIXED** — High priority.

## Medium

4. Ctrl+E / Ctrl+S fire twice (CodeMirror appKeymap + window handler both run) → two PDF exports per keystroke. **[FIXED]**
5. Theme toggle clears undo history (`setState` rebuilds state). **NOT FIXED**
6. `$$...$$` block-math swallows trailing text on the same line (`src/preview/plugins/katex.ts:51-73`). **NOT FIXED**
7. Stale debounced `previewPending` fires after a doc switch → wrong content rendered + `currentDoc.title` corrupted. **[FIXED]** — `previewPending.cancel()` before switching/creating.
8. External links in preview are dead clicks — iframe sandbox lacks `allow-popups` (`src/preview/pipeline.ts:56-59`). **NOT FIXED**

## Low

9. KaTeX fonts in export bundle are absolute asset URLs; `ensureFontsInDir` copy is dead code (`bundle-for-export.ts:5,7`, `electron/pdf-export.ts:17-50`). **NOT FIXED**
10. Print margins doubly specified and inconsistent (`print.css:1-4` vs `pdf-export.ts:89-101`). **NOT FIXED**
11. IPC handlers lack sender verification + input hardening (`electron/main.ts:125-170`) — no size cap on `images:save`, unrestricted `shell:reveal`, unvalidated html. **NOT FIXED**
12. `postMessage` uses `targetOrigin: '*'`; preview handler never checks `e.source` (`frame-bridge.ts:37-44`, `preview-entry.ts:93-97`). **NOT FIXED**
13. Pasted images never garbage-collected — deleted docs leave orphan files in `userData/images` (`image-paste.ts:24-47`). **NOT FIXED**
14. Per-keystroke full DOM replacement re-fetches every `idb-blob` image from disk (`preview-entry.ts:50-91`). **NOT FIXED**
15. Mermaid render cache grows unboundedly per session (`mermaid-service.ts:108,227`). **NOT FIXED**

## Improvements

16. Dead type system: doc-type picker was never mounted, `detector.ts` unused, export ignored doctype styling (`toolbar.ts:78-90`). **[PARTIALLY FIXED]** — type picker is now wired into the toolbar; auto-detection still not applied.
17. `deriveTitle` treats YAML frontmatter as the title (`src/store/docs.ts:81-91`). **NOT FIXED**
18. `ensureFontsInDir` re-copies fonts on every export (`electron/pdf-export.ts:27-51`). **NOT FIXED**
19. `package.json` has placeholder homepage `https://github.com/local/studypdf`. **NOT FIXED** — should be `https://github.com/Doffcode/studypdf`.
