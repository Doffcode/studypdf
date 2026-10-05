import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import footnote from 'markdown-it-footnote';
import attrs from 'markdown-it-attrs';
import taskLists from 'markdown-it-task-lists';
import DOMPurify from 'dompurify';
import katexPlugin from './plugins/katex';
import svgAndFencesPlugin from './plugins/svg-and-fences';
import calloutsPlugin from './plugins/callouts';
import highlightMarkPlugin from './plugins/highlight-mark';
import autoTocPlugin from './plugins/auto-toc';
import pageBreakPlugin from './plugins/page-break';
import { highlight, warmHighlighter } from './plugins/shiki-highlighter';

// Kick off Shiki load at module init. Renders before it resolves use a plain
// <pre><code> fallback; renders after it resolves get dual-theme syntax colors.
await warmHighlighter().catch((err) => {
  console.warn('Shiki failed to warm:', err);
});

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: false,
  typographer: true,
  highlight: (code, lang) => highlight(code, lang ?? ''),
});

md.use(footnote);
md.use(anchor, {
  permalink: anchor.permalink.linkInsideHeader({
    symbol: '#',
    placement: 'before',
    ariaHidden: true,
  }),
});
md.use(attrs, {
  leftDelimiter: '{',
  rightDelimiter: '}',
  allowedAttributes: ['id', 'class', 'width', 'height', 'align', 'colspan', 'rowspan', 'data-doctype'],
});
md.use(taskLists, { enabled: true, label: false });
md.use(katexPlugin);
md.use(highlightMarkPlugin);
md.use(calloutsPlugin);
md.use(svgAndFencesPlugin);
md.use(autoTocPlugin);
md.use(pageBreakPlugin);

// Default markdown-it allows data:image/ only for gif/png/jpeg/webp. Extend it
// to ANY image MIME so data-URI images (SVG snippets, raw pasted URIs) parse
// into <img> instead of falling back to literal text. SVG loaded via <img> is
// inert in browsers (no script execution, no external loads), and DOMPurify
// re-checks the final HTML below, so this stays safe.
const defaultValidateLink = md.validateLink;
md.validateLink = (url: string) => {
  const str = url.trim().toLowerCase();
  if (str.startsWith('data:')) {
    return /^data:image\/[a-z0-9.+-]+(?=[,;])/.test(str);
  }
  return defaultValidateLink(url);
};

const defaultLinkOpen =
  md.renderer.rules['link_open'] ??
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

md.renderer.rules['link_open'] = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  if (!token) return defaultLinkOpen(tokens, idx, options, env, self);
  const href = token.attrGet('href') ?? '';
  if (/^https?:\/\//i.test(href)) {
    token.attrSet('target', '_blank');
    token.attrSet('rel', 'noopener noreferrer');
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

// Allow our custom idb-blob:// URIs on <img src> — DOMPurify strips unknown
// protocols by default. The protocol is registered as privileged in main.ts.
DOMPurify.addHook('uponSanitizeAttribute', (_node, hookEvent) => {
  if (hookEvent.attrName === 'src' && typeof hookEvent.attrValue === 'string') {
    const value = hookEvent.attrValue;
    // idb-blob:// is the app's own pasted-image protocol; data:image/ are
    // data-URI images markdown-it now allows (see validateLink above). Both
    // are safe: idb-blob is app-internal, and SVG-in-<img> is inert.
    if (value.startsWith('idb-blob://') || value.startsWith('data:image/')) {
      hookEvent.forceKeepAttr = true;
    }
  }
});

// DOMPurify config: allow KaTeX's MathML output, SVG, and the data-src attribute
// used for the Mermaid placeholder.
const ADD_TAGS = [
  'math', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'mfrac', 'msqrt', 'mroot',
  'mtext', 'mspace', 'munder', 'mover', 'munderover', 'mtable', 'mtr', 'mtd',
  'semantics', 'annotation', 'mstyle', 'mpadded', 'menclose',
  // Mermaid SVG elements that the default DOMPurify SVG profile may strip:
  'foreignObject', 'marker', 'defs', 'use', 'linearGradient', 'radialGradient',
  'stop', 'pattern', 'clipPath', 'mask', 'filter',
];
const ADD_ATTR = [
  'target', 'rel',
  'data-src', 'data-config', 'data-lang',
  'data-width', 'data-height',
  'aria-hidden', 'xmlns', 'encoding', 'style', 'tabindex',
  // SVG attributes that DOMPurify may strip from inline SVG fences:
  'viewBox', 'preserveAspectRatio', 'fill', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'marker-end', 'marker-start',
  'transform', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'x2', 'y1', 'y2',
  'points', 'width', 'height', 'dx', 'dy', 'text-anchor', 'dominant-baseline',
  'font-family', 'font-size', 'font-weight', 'text-decoration', 'opacity',
  'clip-path', 'mask', 'filter', 'id', 'href', 'xlink:href', 'refX', 'refY',
  'orient', 'gradientUnits', 'gradientTransform', 'spreadMethod',
  'offset', 'stop-color', 'stop-opacity', 'patternUnits', 'patternTransform',
  'markerWidth', 'markerHeight',
];

export function render(markdown: string): string {
  let content = markdown;
  if (content.startsWith('---')) {
    const end = content.indexOf('\n---', 3);
    if (end !== -1) {
      content = content.slice(end + 4).trimStart();
    }
  }
  const raw = md.render(content);
  const clean = DOMPurify.sanitize(raw, {
    USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
    ADD_TAGS,
    ADD_ATTR,
  });
  return typeof clean === 'string' ? clean : String(clean);
}
