import tokensCSS from '../styles/tokens.css?inline';
import previewCSS from '../styles/preview.css?inline';
import printCSS from '../styles/print.css?inline';
import lectureCSS from '../styles/templates/lecture.css?inline';
import mlCSS from '../styles/templates/ml.css?inline';
import csCSS from '../styles/templates/cs.css?inline';
import mathCSS from '../styles/templates/math.css?inline';
import type { DocType } from '../store/db';

const ALL_CSS = [tokensCSS, previewCSS, printCSS, lectureCSS, mlCSS, csCSS, mathCSS].join('\n');

export interface BundleOptions {
  doctype: DocType;
}

export function bundleForExport(renderedHtml: string, opts: BundleOptions): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>StudyPDF Export</title>
<style>${ALL_CSS}</style>
</head>
<body data-doctype="${opts.doctype}" data-theme="light">
<article id="root">${renderedHtml}</article>
</body>
</html>`;
}
