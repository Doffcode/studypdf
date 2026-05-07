import tokensCSS from '../styles/tokens.css?inline';
import previewCSS from '../styles/preview.css?inline';
import printCSS from '../styles/print.css?inline';
import lectureCSS from '../styles/templates/lecture.css?inline';
import katexCSS from 'katex/dist/katex.min.css?inline';

const ALL_CSS = [tokensCSS, previewCSS, printCSS, lectureCSS, katexCSS].join('\n');

function bytesToBase64(bytes: Uint8Array): string {
  // Chunked to avoid stack overflow on large blobs.
  const CHUNK = 0x8000;
  let s = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    s += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(s);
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

/**
 * Build a static, self-contained HTML document for printing to PDF.
 * The renderedHtml is the iframe's already-post-processed DOM (Mermaid
 * SVGs already inlined, KaTeX already rendered) — so the export window
 * has zero async work to do before printing. Image references using the
 * idb-blob:// protocol are inlined as data: URLs here.
 */
export async function bundleForExport(renderedHtml: string): Promise<string> {
  const inlined = await inlineImages(renderedHtml);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>StudyPDF Export</title>
<style>${ALL_CSS}</style>
</head>
<body data-theme="light">
<article id="root">${inlined}</article>
</body>
</html>`;
}
