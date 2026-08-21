import type MarkdownIt from 'markdown-it';

const MIN_HEADINGS = 3;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function autoTocPlugin(md: MarkdownIt): void {
  // Runs after markdown-it-anchor has stamped id attrs on heading_open tokens.
  md.core.ruler.push('auto_toc', (state) => {
    const tokens = state.tokens;
    const headings: Array<{ level: number; id: string; text: string }> = [];

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]!;
      if (t.type !== 'heading_open') continue;
      const level = parseInt(t.tag.slice(1), 10);
      const id = t.attrGet('id') ?? '';
      const inlineTok = tokens[i + 1];
      let text = '';
      if (inlineTok?.type === 'inline' && inlineTok.children) {
        let inLink = false;
        for (const child of inlineTok.children) {
          if (child.type === 'link_open') { inLink = true; continue; }
          if (child.type === 'link_close') { inLink = false; continue; }
          if (!inLink && child.type === 'text') text += child.content;
        }
      }
      headings.push({ level, id, text: text.trim() });
    }

    if (headings.length < MIN_HEADINGS) return;

    // Flat list with data-level for CSS indentation — avoids nested-list complexity.
    const minLevel = Math.min(...headings.map((h) => h.level));
    let html = '<nav class="auto-toc"><p class="toc-title">Contents</p><ul>';
    for (const h of headings) {
      const indent = h.level - minLevel;
      html += `<li class="toc-item toc-indent-${indent}"><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`;
    }
    html += '</ul></nav>';

    const tocToken = new state.Token('html_block', '', 0);
    tocToken.content = html;
    tocToken.block = true;
    state.tokens.unshift(tocToken);
  });
}
