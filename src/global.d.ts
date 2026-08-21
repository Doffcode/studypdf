// Ambient declarations file (no imports/exports → script context).

declare module 'markdown-it-footnote';
declare module 'markdown-it-task-lists';
declare module 'markdown-it-attrs';

declare module '*.css?inline' {
  const content: string;
  export default content;
}

interface Window {
  api: {
    exportPDF: (
      html: string,
      suggestedName: string
    ) => Promise<{ ok: boolean; path?: string; error?: string }>;
    exportHtml: (
      html: string,
      suggestedName: string
    ) => Promise<{ ok: boolean; path?: string; error?: string }>;
    revealInFolder: (filePath: string) => Promise<{ ok: boolean }>;
    getPlatform: () => Promise<string>;
    importMarkdown: () => Promise<{
      ok: boolean;
      name?: string;
      content?: string;
      path?: string;
      canceled?: boolean;
      error?: string;
    }>;
    images: {
      save: (data: Uint8Array, mime: string) => Promise<{ ok: boolean; id?: string; error?: string }>;
      read: (id: string) => Promise<{ ok: boolean; data?: Uint8Array; mime?: string; error?: string }>;
      delete: (id: string) => Promise<{ ok: boolean; error?: string }>;
    };
  };
}
