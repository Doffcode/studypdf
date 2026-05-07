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
  if (hookEvent.attrName === 'src' && typeof hookEvent.attrValue === 'string'
      && hookEvent.attrValue.startsWith('idb-blob://')) {
    hookEvent.forceKeepAttr = true;
  }
});

// DOMPurify config: allow KaTeX's MathML output, SVG, and the data-src attribute
// used for the Mermaid placeholder.
const ADD_TAGS = [
  'math', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'mfrac', 'msqrt', 'mroot',
  'mtext', 'mspace', 'munder', 'mover', 'munderover', 'mtable', 'mtr', 'mtd',
  'semantics', 'annotation', 'mstyle', 'mpadded', 'menclose',
];
const ADD_ATTR = ['target', 'rel', 'data-src', 'data-config', 'data-width', 'data-height', 'aria-hidden', 'xmlns', 'encoding', 'style', 'tabindex'];

export function render(markdown: string): string {
  const raw = md.render(markdown);
  const clean = DOMPurify.sanitize(raw, {
    USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
    ADD_TAGS,
    ADD_ATTR,
  });
  return typeof clean === 'string' ? clean : String(clean);
}
