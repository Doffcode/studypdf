import { app, BrowserWindow, ipcMain, protocol, shell, net, dialog } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { exportPDF } from './pdf-export';

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
const isDev = !!VITE_DEV_SERVER_URL;

const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB

let mainWindow: BrowserWindow | null = null;

// Single-instance lock: the second instance must quit immediately and instead
// tell the first instance to focus/restore its window.
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// Must run before app.whenReady() so the renderer can load <img src="idb-blob://...">.
protocol.registerSchemesAsPrivileged([
  { scheme: 'idb-blob', privileges: { standard: true, secure: true, supportFetchAPI: true, bypassCSP: false } },
]);

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
};

function extFromMime(mime: string): string {
  const m = mime.toLowerCase();
  if (m === 'image/jpeg') return 'jpg';
  if (m === 'image/png') return 'png';
  if (m === 'image/gif') return 'gif';
  if (m === 'image/webp') return 'webp';
  if (m === 'image/svg+xml') return 'svg';
  if (m === 'image/bmp') return 'bmp';
  return 'bin';
}

function mimeFromId(id: string): string {
  const ext = id.includes('.') ? id.slice(id.lastIndexOf('.') + 1).toLowerCase() : '';
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

function isSafeId(id: string): boolean {
  return /^[A-Za-z0-9._-]+$/.test(id) && !id.includes('..');
}

async function imagesDir(): Promise<string> {
  const dir = path.join(app.getPath('userData'), 'images');
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

async function ensureExportDir(): Promise<string> {
  const dir = path.join(app.getPath('documents'), 'StudyPDF');
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

function safeName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').trim();
  return cleaned.slice(0, 80) || 'Untitled';
}

async function uniquePath(dir: string, base: string, ext: string): Promise<string> {
  let p = path.join(dir, `${base}${ext}`);
  let i = 2;
  while (true) {
    try {
      await fs.access(p);
      p = path.join(dir, `${base} (${i})${ext}`);
      i += 1;
    } catch {
      return p;
    }
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 500,
    backgroundColor: '#ffffff',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());

  if (isDev) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL!);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  if (!gotTheLock) return; // a second instance is quitting; do not create windows/handlers
  protocol.handle('idb-blob', async (req) => {
    // Match scheme + (//)*?  + id (everything up to /, ?, #, or end).
    const m = req.url.match(/^idb-blob:\/*([^/?#]+)/i);
    const id = m ? decodeURIComponent(m[1]!) : '';
    if (!isSafeId(id)) {
      console.warn('idb-blob: invalid id from url', req.url);
      return new Response('invalid id', { status: 400 });
    }
    const dir = await imagesDir();
    const file = path.join(dir, id);
    try {
      return await net.fetch(pathToFileURL(file).toString());
    } catch (err) {
      console.warn('idb-blob: fetch failed', file, err);
      return new Response('not found', { status: 404 });
    }
  });

  ipcMain.handle('images:save', async (_e, payload: { data: Uint8Array; mime: string }) => {
    try {
      if (!payload || !payload.data || payload.data.byteLength === 0) {
        return { ok: false, error: 'no image data' };
      }
      if (payload.data.byteLength > MAX_IMAGE_BYTES) {
        return { ok: false, error: `image exceeds ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB limit` };
      }
      const ext = extFromMime(payload.mime || 'application/octet-stream');
      const id = `${crypto.randomUUID()}.${ext}`;
      const dir = await imagesDir();
      await fs.writeFile(path.join(dir, id), Buffer.from(payload.data));
      return { ok: true, id };
    } catch (err) {
      return { ok: false, error: (err as Error).message ?? String(err) };
    }
  });

  ipcMain.handle('images:read', async (_e, id: string) => {
    if (!isSafeId(id)) return { ok: false, error: 'invalid id' };
    const dir = await imagesDir();
    try {
      const buf = await fs.readFile(path.join(dir, id));
      return { ok: true, data: new Uint8Array(buf), mime: mimeFromId(id) };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });

  ipcMain.handle('images:delete', async (_e, id: string) => {
    if (!isSafeId(id)) return { ok: false, error: 'invalid id' };
    const dir = await imagesDir();
    try {
      await fs.unlink(path.join(dir, id));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });

  ipcMain.handle('export:pdf', async (_e, payload: { html: string; suggestedName: string }) => {
    try {
      const dir = await ensureExportDir();
      const base = safeName(payload.suggestedName);
      const outPath = await uniquePath(dir, base, '.pdf');
      await exportPDF(payload.html, outPath);
      return { ok: true, path: outPath };
    } catch (err) {
      return { ok: false, error: (err as Error).message ?? String(err) };
    }
  });

  ipcMain.handle('export:html', async (_e, payload: { html: string; suggestedName: string }) => {
    try {
      const dir = await ensureExportDir();
      const base = safeName(payload.suggestedName.replace(/\.html$/i, ''));
      const outPath = await uniquePath(dir, base, '.html');
      await fs.writeFile(outPath, payload.html, 'utf-8');
      return { ok: true, path: outPath };
    } catch (err) {
      return { ok: false, error: (err as Error).message ?? String(err) };
    }
  });

  ipcMain.handle('shell:reveal', (_e, p: string) => {
    shell.showItemInFolder(p);
    return { ok: true };
  });

  ipcMain.handle('app:platform', () => process.platform);

  ipcMain.handle('import:markdown', async () => {
    if (!mainWindow) return { ok: false, error: 'No window available' };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Open Markdown file',
      properties: ['openFile'],
      filters: [{ name: 'Markdown / Text', extensions: ['md', 'markdown', 'txt'] }],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }
    const filePath = result.filePaths[0]!;
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const name = path.basename(filePath).replace(/\.[^.]+$/, '') || 'Imported';
      return { ok: true, name, content, path: filePath };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
