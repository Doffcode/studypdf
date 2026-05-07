import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { exportPDF } from './pdf-export';

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
const isDev = !!VITE_DEV_SERVER_URL;

let mainWindow: BrowserWindow | null = null;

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

  ipcMain.handle('shell:reveal', (_e, p: string) => {
    shell.showItemInFolder(p);
    return { ok: true };
  });

  ipcMain.handle('app:platform', () => process.platform);

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
