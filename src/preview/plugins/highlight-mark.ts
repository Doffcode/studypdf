import type MarkdownIt from 'markdown-it';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function markRule(state: any, silent: boolean): boolean {
  const start = state.pos;
  if (state.src.charCodeAt(start) !== 0x3d /* = */) return false;
  if (state.src.charCodeAt(start + 1) !== 0x3d) return false;

  // Opening `==` should not be followed by whitespace.
  const afterOpen = state.src.charCodeAt(start + 2);
  if (afterOpen === 0x20 || afterOpen === 0x0a || isNaN(afterOpen)) return false;

  let pos = start + 2;
  while (pos < state.posMax - 1) {
    const ch = state.src.charCodeAt(pos);
    if (ch === 0x5c /* \ */) { pos += 2; continue; }
    if (ch === 0x0a) return false;
    if (ch === 0x3d && state.src.charCodeAt(pos + 1) === 0x3d) {
      const prev = state.src.charCodeAt(pos - 1);
      if (prev === 0x20) { pos++; continue; }
      break;
    }
    pos++;
  }
  if (pos >= state.posMax - 1) return false;
  if (state.src.charCodeAt(pos) !== 0x3d || state.src.charCodeAt(pos + 1) !== 0x3d) return false;

  const content = state.src.slice(start + 2, pos);
  if (content.length === 0) return false;

  if (!silent) {
    const token = state.push('mark_inline', 'mark', 0);
    token.content = content;
    token.markup = '==';
  }
  state.pos = pos + 2;
  return true;
}

export default function highlightMarkPlugin(md: MarkdownIt): void {
  md.inline.ruler.after('emphasis', 'mark_inline', markRule as any);
  md.renderer.rules['mark_inline'] = (tokens, idx) => `<mark>${escapeHtml(tokens[idx]!.content)}</mark>`;
}
