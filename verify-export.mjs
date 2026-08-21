// Throwaway harness: proves canvas-rasterization + data-URI SVG images survive
// the real Electron printToPDF pipeline (the exact export path the app uses).
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const log = (...a) => console.log('[harness]', ...a);
const readCss = async (p) => {
  try { return await fs.readFile(path.join(ROOT, 'src', 'styles', p), 'utf8'); }
  catch { return ''; }
};

const DATA_SVG =
  "data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2780%27%20height=%2780%27%3E" +
  "%3Crect%20width=%2780%27%20height=%2780%27%20fill=%27%23f43f5e%27/%3E%3Ccircle%20cx=%2740%27%20cy=%2740%27%20r=%2725%27%20fill=%27white%27/%3E%3C/svg%3E";

async function main() {
  await app.whenReady();
  // Without a listener, Electron quits when the last window is destroyed
  // (default window-all-closed behavior on Linux) — killing stage 2 silently.
  app.on('window-all-closed', () => {});
  const tokens = await readCss('tokens.css');
  const preview = await readCss('preview.css');
  const printCss = await readCss('print.css');
  const lecture = await readCss('templates/lecture.css');
  const katexCss = await fs
    .readFile(path.join(ROOT, 'node_modules', 'katex', 'dist', 'katex.min.css'), 'utf8')
    .catch(() => '');
  const tmpDir = path.join(app.getPath('temp'), 'studypdf-verify');
  await fs.mkdir(tmpDir, { recursive: true });

  // Stage 1: draw on a real canvas (stands in for a Chart.js chart) + data-URI img.
  const win1 = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: false, contextIsolation: true, nodeIntegration: false },
  });
  await win1.loadURL('about:blank');
  const html = await win1.webContents.executeJavaScript(`(() => {
    document.body.innerHTML = '<canvas id="cc" width="400" height="240"></canvas>' +
      '<img src="${DATA_SVG}" alt="dot" class="m center">';
    const c = document.getElementById('cc');
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 400, 240);
    g.addColorStop(0, '#6366f1'); g.addColorStop(1, '#ec4899');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 400, 240);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(200, 120, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('CHART', 160, 128);
    // EXACT rasterizeCharts from src/preview/preview-entry.ts
    for (const canvas of Array.from(document.querySelectorAll('canvas'))) {
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const img = document.createElement('img');
        img.src = dataUrl; img.alt = 'chart'; img.width = canvas.width; img.height = canvas.height;
        canvas.replaceWith(img);
      } catch (e) { console.warn('rasterize failed', e); }
    }
    return document.body.innerHTML;
  })()`);
  log('stage1 -> canvas rasterized to img:', html.includes('alt="chart"'));
  log('stage1 -> data-uri svg img present:', html.includes('data:image/svg+xml'));
  win1.destroy();

  // Stage 2: bundle like bundle-for-export, printToPDF.
  const bundle = `<!doctype html><html lang="en" style="background:var(--bg)"><head><meta charset="UTF-8"/>
<title>Verify</title>
<style>${tokens}\n${preview}\n${printCss}\n${lecture}\n${katexCss}</style>
</head>
<body data-theme="dark" data-doctheme="midnight">
<article id="root"><h1>Canvas rasterization + data-URI image</h1>${html}</article>
</body></html>`;
  const tmpFile = path.join(tmpDir, `verify-${crypto.randomUUID()}.html`);
  await fs.writeFile(tmpFile, bundle, 'utf8');
  await fs.access(tmpFile);

  const win2 = new BrowserWindow({
    show: false,
    webPreferences: {
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  win2.webContents.on('did-fail-load', (_e, code, desc, url) =>
    log('did-fail-load', code, desc, url));
  const st = await fs.stat(tmpFile);
  log('stage2 bundle stat:', st.size, 'bytes');
  await win2.loadFile(tmpFile);
  await win2.webContents.executeJavaScript(
    `new Promise((resolve) => {
       const t = setTimeout(() => resolve('timeout'), 4000);
       requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); resolve('ok'); }));
     })`,
  );
  const pdf = await win2.webContents.printToPDF({
    pageSize: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    // Mirrors the app: no margin bands — CSS @page handles layout so the
    // theme background bleeds edge-to-edge.
    margins: { marginType: 'none' },
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate:
      '<div style="font-size:9px;color:#9ba3ad;width:100%;text-align:center">' +
      '<span class="pageNumber"></span> / <span class="totalPages"></span></div>',
  });
  const out = path.join(ROOT, 'verify-export-output.pdf');
  await fs.writeFile(out, pdf);
  win2.destroy();
  fs.unlink(tmpFile).catch(() => {});
  log('PDF written:', out, '|', pdf.length, 'bytes');
  app.exit(0);
}

main().catch((e) => { console.error('[harness] FAILED:', e); app.exit(1); });
