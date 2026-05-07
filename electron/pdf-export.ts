import { app, BrowserWindow } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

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

  // Write the HTML to a temp file rather than encoding it into a data: URL.
  // data: URLs above ~2 MB are rejected by Chromium with ERR_INVALID_URL,
  // and inlined image base64 blows past that quickly.
  const tmpDir = path.join(app.getPath('temp'), 'studypdf');
  await fs.mkdir(tmpDir, { recursive: true });
  const tmpFile = path.join(tmpDir, `export-${crypto.randomUUID()}.html`);
  await fs.writeFile(tmpFile, html, 'utf8');

  try {
    await win.loadURL(pathToFileURL(tmpFile).toString());

    // TODO(phase-2): replace with RenderBarrier handshake (ipcMain.once('render-ready')).
    // For Phase 1, two rAFs + document.fonts.ready is sufficient — there are no async renderers yet.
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
      margins: { marginType: 'custom', top: 0.75, right: 0.6, bottom: 0.75, left: 0.6 },
      displayHeaderFooter: false,
    });

    await fs.writeFile(outPath, pdf);
  } finally {
    if (!win.isDestroyed()) win.close();
    fs.unlink(tmpFile).catch(() => {});
  }
}
