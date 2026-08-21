import { contextBridge, ipcRenderer } from 'electron';

const api = {
  exportPDF: (html: string, suggestedName: string): Promise<{ ok: boolean; path?: string; error?: string }> =>
    ipcRenderer.invoke('export:pdf', { html, suggestedName }),
  exportHtml: (html: string, suggestedName: string): Promise<{ ok: boolean; path?: string; error?: string }> =>
    ipcRenderer.invoke('export:html', { html, suggestedName }),
  revealInFolder: (filePath: string): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke('shell:reveal', filePath),
  getPlatform: (): Promise<NodeJS.Platform> => ipcRenderer.invoke('app:platform'),
  importMarkdown: (): Promise<{
    ok: boolean;
    name?: string;
    content?: string;
    path?: string;
    canceled?: boolean;
    error?: string;
  }> => ipcRenderer.invoke('import:markdown'),
  images: {
    save: (data: Uint8Array, mime: string): Promise<{ ok: boolean; id?: string; error?: string }> =>
      ipcRenderer.invoke('images:save', { data, mime }),
    read: (id: string): Promise<{ ok: boolean; data?: Uint8Array; mime?: string; error?: string }> =>
      ipcRenderer.invoke('images:read', id),
    delete: (id: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke('images:delete', id),
  },
};

contextBridge.exposeInMainWorld('api', api);

export type Api = typeof api;
