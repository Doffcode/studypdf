import DOMPurify from 'dompurify';
import type MarkdownIt from 'markdown-it';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default function svgAndFencesPlugin(md: MarkdownIt): void {
  const defaultFence = md.renderer.rules['fence']!;
  md.renderer.rules['fence'] = (tokens, idx, options, env, self) => {
    const token = tokens[idx]!;
    const info = token.info.trim();
    const lang = info.split(/\s+/)[0]?.toLowerCase() ?? '';

    if (lang === 'svg') {
      const cleaned = DOMPurify.sanitize(token.content, {
        USE_PROFILES: { svg: true, svgFilters: true },
        ADD_TAGS: ['foreignObject', 'marker', 'defs', 'use', 'linearGradient', 'radialGradient', 'stop', 'pattern', 'clipPath', 'mask', 'filter'],
        ADD_ATTR: ['transform', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'points', 'dx', 'dy', 'text-anchor', 'dominant-baseline', 'font-family', 'font-size', 'font-weight', 'opacity', 'clip-path', 'mask', 'filter', 'id', 'href', 'xlink:href', 'refX', 'refY', 'orient', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'offset', 'stop-color', 'stop-opacity', 'patternUnits', 'patternTransform', 'markerWidth', 'markerHeight', 'marker-end', 'marker-start', 'viewBox', 'preserveAspectRatio'],
      });
      const html = typeof cleaned === 'string' ? cleaned : String(cleaned);
      return `<figure class="svg-block">${html}</figure>\n`;
    }

    if (lang === 'mermaid') {
      const src = encodeURIComponent(token.content);
      return `<div class="mermaid-pending" data-src="${src}" data-lang="mermaid"><pre class="mermaid-fallback">${escapeHtml(token.content)}</pre></div>\n`;
    }

    if (lang === 'chart') {
      const cfg = encodeURIComponent(token.content);
      return `<div class="chart-pending" data-config="${cfg}" data-lang="chart"></div>\n`;
    }

    return defaultFence(tokens, idx, options, env, self);
  };
}
