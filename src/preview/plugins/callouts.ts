import type MarkdownIt from 'markdown-it';

const RE = /^\s*\[!(note|tip|warning|danger|info)\]\s*/i;

export default function calloutsPlugin(md: MarkdownIt): void {
  md.core.ruler.after('block', 'callouts', (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      const open = tokens[i]!;
      if (open.type !== 'blockquote_open') continue;

      let j = i + 1;
      while (j < tokens.length && tokens[j]!.type !== 'inline' && tokens[j]!.type !== 'blockquote_close') j++;
      if (j >= tokens.length) continue;
      const inline = tokens[j]!;
      if (inline.type !== 'inline') continue;

      const m = RE.exec(inline.content);
      if (!m) continue;
      const type = m[1]!.toLowerCase();

      inline.content = inline.content.replace(RE, '').replace(/^\n+/, '');
      const children = inline.children;
      if (children && children.length > 0) {
        const first = children[0]!;
        if (first.type === 'text') {
          first.content = first.content.replace(RE, '');
          if (first.content === '') {
            children.shift();
            const next = children[0];
            if (next && (next.type === 'softbreak' || next.type === 'hardbreak')) {
              children.shift();
            }
          }
        }
      }

      let depth = 1;
      let k = j + 1;
      while (k < tokens.length) {
        const tk = tokens[k]!;
        if (tk.type === 'blockquote_open') depth++;
        else if (tk.type === 'blockquote_close') {
          depth--;
          if (depth === 0) break;
        }
        k++;
      }

      open.tag = 'aside';
      open.attrJoin('class', `callout callout-${type}`);
      if (k < tokens.length) {
        tokens[k]!.tag = 'aside';
      }
    }
  });
}
