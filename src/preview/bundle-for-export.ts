import tokensCSS from '../styles/tokens.css?inline';
import previewCSS from '../styles/preview.css?inline';
import printCSS from '../styles/print.css?inline';
import mlCSS from '../styles/templates/ml.css?inline';
import csCSS from '../styles/templates/cs.css?inline';
import mathCSS from '../styles/templates/math.css?inline';
import lectureCSS from '../styles/templates/lecture.css?inline';
import katexCSS from 'katex/dist/katex.min.css?inline';

// All doc-type templates are inlined and scoped by [data-doctype='…'], so
// only the active subject template takes effect in the export.
const ALL_CSS = [tokensCSS, previewCSS, printCSS, mlCSS, csCSS, mathCSS, lectureCSS, katexCSS].join('\n');

function bytesToBase64(bytes: Uint8Array): string {
  // Chunked to avoid stack overflow on large blobs.
  const CHUNK = 0x8000;
  let s = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    s += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(s);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function inlineImages(html: string): Promise<string> {
  // Find every src="idb-blob://<id>" and replace with a data: URL.
  const pattern = /(<img\b[^>]*\bsrc=)(["'])idb-blob:\/\/([^"']+)\2/gi;
  const matches = [...html.matchAll(pattern)];
  if (matches.length === 0) return html;

  const cache = new Map<string, string>();
  for (const m of matches) {
    const id = m[3]!;
    if (cache.has(id)) continue;
    try {
      const res = await window.api.images.read(id);
      if (res.ok && res.data) {
        const mime = res.mime ?? 'application/octet-stream';
        cache.set(id, `data:${mime};base64,${bytesToBase64(res.data)}`);
      } else {
        cache.set(id, '');
      }
    } catch {
      cache.set(id, '');
    }
  }
  return html.replace(pattern, (_full, prefix: string, quote: string, id: string) => {
    const dataUrl = cache.get(id) ?? '';
    return `${prefix}${quote}${dataUrl}${quote}`;
  });
}

const DOC_THEMES = ['classic', 'paper', 'aurora', 'midnight', 'sunset'];
const DOC_TYPES = ['ml', 'cs', 'math', 'lecture'];

export interface BundleOptions {
  /** Document theme id — defaults to 'classic'. */
  doctheme?: string;
  /** Subject template (ml/cs/math/lecture) — defaults to 'lecture'. */
  doctype?: string;
  /** Hex accent (#rrggbb) that becomes the document's --accent. */
  accent?: string;
  /** Pro flag: false coerces the export to the free tier (classic + lecture + watermark). */
  pro?: boolean;
  /** Document title for the exported HTML's <title>. Defaults to 'StudyPDF Export'. */
  title?: string;
}

/**
 * Build a static, self-contained HTML document for printing to PDF.
 * The renderedHtml is the iframe's already-post-processed DOM (Mermaid
 * SVGs already inlined, KaTeX already rendered) — so the export window
 * has zero async work to do before printing. Image references using the
 * idb-blob:// protocol are inlined as data: URLs here.
 */
export async function bundleForExport(renderedHtml: string, opts: BundleOptions = {}): Promise<string> {
  const inlined = await inlineImages(renderedHtml);
  const pro = opts.pro === true;
  const doctheme =
    pro && opts.doctheme && DOC_THEMES.includes(opts.doctheme) ? opts.doctheme : 'classic';
  const doctype =
    pro && opts.doctype && DOC_TYPES.includes(opts.doctype) ? opts.doctype : 'lecture';
  const theme = doctheme === 'midnight' ? 'dark' : 'light';
  const accentCSS =
    opts.accent && /^#[0-9a-f]{6}$/i.test(opts.accent)
      ? `<style>body{--accent:${opts.accent};}</style>`
      : '';
  const watermarkCSS = `.sp-watermark{margin-top:28mm;padding-top:5mm;border-top:1px solid var(--border);color:var(--text-subtle);font-size:0.8em;text-align:center;}`;
  const watermark = pro ? '' : '\n<div class="sp-watermark">Made with StudyPDF &mdash; studypdf.app</div>';
  const escapedTitle = opts.title ? escapeHtml(opts.title) : 'StudyPDF Export';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapedTitle}</title>
<style>${ALL_CSS}\n${watermarkCSS}</style>
${accentCSS}
</head>
<body data-theme="${theme}" data-doctheme="${doctheme}" data-doctype="${doctype}">
<article id="root">${inlined}${watermark}</article>
</body>
</html>`;
}
