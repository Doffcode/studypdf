// Throwaway: boot the real StudyPDF UI headless and grab a true screenshot
// for the Antigravity UI review. Same Electron path the app uses.
import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';

const ROOT = process.cwd();
const log = (...a) => console.log('[capture]', ...a);

async function main() {
  await app.whenReady();
  app.on('window-all-closed', () => {});

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    webPreferences: {
      preload: path.join(ROOT, 'dist-electron', 'preload.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const consoleMsgs = [];
  win.webContents.on('console-message', (_e, _l, msg) => consoleMsgs.push(msg));

  await win.loadFile(path.join(ROOT, 'dist', 'index.html'));
  // Give the editor + preview a beat to paint (and mermaid/charts if any).
  await new Promise((r) => setTimeout(r, 3500));
  const img = await win.webContents.capturePage();
  await fs.mkdir('/tmp/sp_ui', { recursive: true });
  await fs.writeFile('/tmp/sp_ui/app.png', img.toPNG());
  log('captured', img.getSize(), 'bytes', img.toPNG().length);
  log('console lines:', consoleMsgs.slice(0, 6).join(' | ') || '(none)');
  app.exit(0);
}

main().catch((e) => { console.error('[capture] FAILED:', e); app.exit(1); });
