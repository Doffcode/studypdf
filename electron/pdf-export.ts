import { BrowserWindow } from 'electron';
import fs from 'node:fs/promises';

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

  try {
    const dataUrl = 'data:text/html;charset=utf-8;base64,' + Buffer.from(html, 'utf8').toString('base64');
    await win.loadURL(dataUrl);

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
  }
}
