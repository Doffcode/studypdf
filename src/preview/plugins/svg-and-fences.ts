import DOMPurify from 'dompurify';
import type MarkdownIt from 'markdown-it';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default function svgAndFencesPlugin(md: MarkdownIt): void {
  const defaultFence = md.renderer.rules['fence']!;
  md.renderer.rules['fence'] = (tokens, idx, options, env, self) => {
    const token = tokens[idx]!;
    const info = token.info.trim().toLowerCase();

    if (info === 'svg') {
      const cleaned = DOMPurify.sanitize(token.content, {
        USE_PROFILES: { svg: true, svgFilters: true },
      });
      const html = typeof cleaned === 'string' ? cleaned : String(cleaned);
      return `<figure class="svg-block">${html}</figure>\n`;
    }

    if (info === 'mermaid') {
      // Placeholder. The iframe post-processor renders this into SVG.
      const src = encodeURIComponent(token.content);
      return `<div class="mermaid-pending" data-src="${src}"><pre class="mermaid-fallback">${escapeHtml(token.content)}</pre></div>\n`;
    }

    if (info === 'chart') {
      // Placeholder. Iframe post-processor parses JSON config and instantiates Chart.js.
      const cfg = encodeURIComponent(token.content);
      return `<div class="chart-pending" data-config="${cfg}"></div>\n`;
    }

    return defaultFence(tokens, idx, options, env, self);
  };
}
