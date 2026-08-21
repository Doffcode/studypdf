import { app, BrowserWindow } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Resolve the fonts directory depending on whether the app is packaged.
// In dev: public/fonts/ and node_modules/katex/dist/fonts/
// In production: dist/fonts/ (Vite copies public/ to dist/)
function getFontsSrcDir(): string {
  if (app.isPackaged) {
    return path.join(app.getAppPath(), 'dist', 'fonts');
  }
  return path.join(app.getAppPath(), 'public', 'fonts');
}

function getKatexFontsSrcDir(): string {
  // katex is always in node_modules whether dev or packaged (it's a dependency)
  try {
    const katexPkg = require.resolve('katex/package.json');
    return path.join(path.dirname(katexPkg), 'dist', 'fonts');
  } catch {
    return path.join(app.getAppPath(), 'node_modules', 'katex', 'dist', 'fonts');
  }
}

async function ensureFontsInDir(targetFontsDir: string): Promise<void> {
  await fs.mkdir(targetFontsDir, { recursive: true });

  // Copy Inter + JetBrains Mono woff2 files
  const appFontsDir = getFontsSrcDir();
  try {
    const appFonts = await fs.readdir(appFontsDir);
    await Promise.all(
      appFonts
        .filter((f) => f.endsWith('.woff2'))
        .map((f) => fs.copyFile(path.join(appFontsDir, f), path.join(targetFontsDir, f)).catch(() => {}))
    );
  } catch { /* fonts dir missing — PDF uses system fonts */ }

  // Copy KaTeX woff2 files (katex.min.css uses relative url(fonts/...) paths)
  const katexFontsDir = getKatexFontsSrcDir();
  try {
    const katexFonts = await fs.readdir(katexFontsDir);
    await Promise.all(
      katexFonts
        .filter((f) => f.endsWith('.woff2'))
        .map((f) => fs.copyFile(path.join(katexFontsDir, f), path.join(targetFontsDir, f)).catch(() => {}))
    );
  } catch { /* katex fonts unavailable */ }
}

export async function exportPDF(html: string, outPath: string): Promise<void> {
  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      offscreen: false,
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const tmpDir = path.join(app.getPath('temp'), 'studypdf');
  await fs.mkdir(tmpDir, { recursive: true });

  // Ensure fonts are present alongside the temp HTML so relative url(fonts/...)
  // references in the inlined CSS resolve correctly.
  await ensureFontsInDir(path.join(tmpDir, 'fonts'));

  const tmpFile = path.join(tmpDir, `export-${crypto.randomUUID()}.html`);
  await fs.writeFile(tmpFile, html, 'utf8');

  try {
    await win.loadURL(pathToFileURL(tmpFile).toString());

    await win.webContents.executeJavaScript(
      `new Promise((resolve) => {
         requestAnimationFrame(() => {
           requestAnimationFrame(async () => {
             try { if (document.fonts && document.fonts.ready) await document.fonts.ready; }
             catch (e) {}
             resolve(true);
           });
         });
       })`
    );

    const pdf = await win.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      // No Chromium margin bands — the theme background must bleed edge-to-edge.
      // Layout margins are handled by @page / #root padding in print.css.
      margins: { marginType: 'none' },
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="font-family:\'Inter\',sans-serif;font-size:9px;color:#9ba3ad;' +
        'width:100%;text-align:center;padding:0;">' +
        '<span class="pageNumber"></span> / <span class="totalPages"></span>' +
        '</div>',
    });

    await fs.writeFile(outPath, pdf);
  } finally {
    if (!win.isDestroyed()) win.close();
    fs.unlink(tmpFile).catch(() => {});
  }
}
