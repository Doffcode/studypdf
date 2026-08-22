import katex from 'katex';
import type MarkdownIt from 'markdown-it';

const KATEX_CACHE_MAX = 500;
const katexCache = new Map<string, string>();

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inlineMath(state: any, silent: boolean): boolean {
  const start = state.pos;
  if (state.src.charCodeAt(start) !== 0x24) return false;
  if (state.src.charCodeAt(start + 1) === 0x24) return false; // $$ → handled by block rule (or escape)
  // Opening $ should not be followed by whitespace
  const afterOpen = state.src.charCodeAt(start + 1);
  if (afterOpen === 0x20 || afterOpen === 0x0a || isNaN(afterOpen)) return false;

  let pos = start + 1;
  while (pos < state.posMax) {
    const ch = state.src.charCodeAt(pos);
    if (ch === 0x5c) { pos += 2; continue; } // skip escaped char
    if (ch === 0x0a) return false; // inline math doesn't span newlines
    if (ch === 0x24) {
      // closing $ shouldn't be preceded by whitespace
      const prev = state.src.charCodeAt(pos - 1);
      if (prev === 0x20) { pos++; continue; }
      break;
    }
    pos++;
  }
  if (pos >= state.posMax || state.src.charCodeAt(pos) !== 0x24) return false;
  const latex = state.src.slice(start + 1, pos);
  if (latex.length === 0) return false;
  if (!silent) {
    const token = state.push('math_inline', 'math', 0);
    token.content = latex;
    token.markup = '$';
  }
  state.pos = pos + 1;
  return true;
}

function blockMath(state: any, startLine: number, endLine: number, silent: boolean): boolean {
  const startPos = state.bMarks[startLine] + state.tShift[startLine];
  const max = state.eMarks[startLine];
  if (startPos + 2 > max) return false;
  if (state.src.charCodeAt(startPos) !== 0x24 || state.src.charCodeAt(startPos + 1) !== 0x24) return false;

  const firstLineRest = state.src.slice(startPos + 2, max);
  let content = '';
  let lastLine = startLine;

  // Single-line: $$...$$ on the same line
  const singleClose = firstLineRest.indexOf('$$');
  if (singleClose !== -1) {
    content = firstLineRest.slice(0, singleClose);
    lastLine = startLine;
  } else {
    content = firstLineRest;
    let line = startLine + 1;
    let found = false;
    for (; line < endLine; line++) {
      const lineStart = state.bMarks[line] + state.tShift[line];
      const lineEnd = state.eMarks[line];
      const text = state.src.slice(lineStart, lineEnd);
      const idx = text.indexOf('$$');
      if (idx !== -1) {
        content += '\n' + text.slice(0, idx);
        lastLine = line;
        found = true;
        break;
      }
      content += '\n' + text;
    }
    if (!found) return false;
  }

  if (silent) return true;
  const token = state.push('math_block', 'math', 0);
  token.content = content.trim();
  token.markup = '$$';
  token.map = [startLine, lastLine + 1];
  state.line = lastLine + 1;
  return true;
}

function renderKatex(latex: string, displayMode: boolean): string {
  const key = `${displayMode ? 'b' : 'i'}:${latex}`;
  const cached = katexCache.get(key);
  if (cached !== undefined) {
    katexCache.delete(key);
    katexCache.set(key, cached);
    return cached;
  }
  const html = katex.renderToString(latex, {
    throwOnError: false,
    displayMode,
    strict: 'ignore',
    output: 'html',
  });
  if (katexCache.size >= KATEX_CACHE_MAX) {
    const oldest = katexCache.keys().next().value;
    if (oldest !== undefined) {
      katexCache.delete(oldest);
    }
  }
  katexCache.set(key, html);
  return html;
}

function renderInline(latex: string): string {
  try {
    return renderKatex(latex, false);
  } catch (err) {
    return `<span class="render-error" title="${escapeHtml((err as Error).message)}">${escapeHtml('$' + latex + '$')}</span>`;
  }
}

function renderBlock(latex: string): string {
  try {
    const html = renderKatex(latex, true);
    return `<div class="math-block">${html}</div>\n`;
  } catch (err) {
    return `<div class="render-error">${escapeHtml((err as Error).message)}\n\n${escapeHtml(latex)}</div>\n`;
  }
}


export default function katexPlugin(md: MarkdownIt): void {
  md.inline.ruler.after('escape', 'math_inline', inlineMath as any);
  md.block.ruler.after('blockquote', 'math_block', blockMath as any, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  });
  md.renderer.rules['math_inline'] = (tokens, idx) => renderInline(tokens[idx]!.content);
  md.renderer.rules['math_block'] = (tokens, idx) => renderBlock(tokens[idx]!.content);
}
