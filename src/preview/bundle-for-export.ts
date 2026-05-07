import tokensCSS from '../styles/tokens.css?inline';
import previewCSS from '../styles/preview.css?inline';
import printCSS from '../styles/print.css?inline';
import lectureCSS from '../styles/templates/lecture.css?inline';
import katexCSS from 'katex/dist/katex.min.css?inline';

const ALL_CSS = [tokensCSS, previewCSS, printCSS, lectureCSS, katexCSS].join('\n');

/**
 * Build a static, self-contained HTML document for printing to PDF.
 * The renderedHtml is the iframe's already-post-processed DOM (Mermaid
 * SVGs already inlined, KaTeX already rendered) — so the export window
 * has zero async work to do before printing.
 */
export function bundleForExport(renderedHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>StudyPDF Export</title>
<style>${ALL_CSS}</style>
</head>
<body data-theme="light">
<article id="root">${renderedHtml}</article>
</body>
</html>`;
}
