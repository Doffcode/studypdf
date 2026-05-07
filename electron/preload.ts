import { contextBridge, ipcRenderer } from 'electron';

const api = {
  exportPDF: (html: string, suggestedName: string): Promise<{ ok: boolean; path?: string; error?: string }> =>
    ipcRenderer.invoke('export:pdf', { html, suggestedName }),
  revealInFolder: (filePath: string): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke('shell:reveal', filePath),
  getPlatform: (): Promise<NodeJS.Platform> => ipcRenderer.invoke('app:platform'),
};

contextBridge.exposeInMainWorld('api', api);

export type Api = typeof api;
