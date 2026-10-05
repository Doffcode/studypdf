import '../styles/tokens.css';
import '../styles/preview.css';
import '../styles/print.css';
import '../styles/templates/ml.css';
import '../styles/templates/cs.css';
import '../styles/templates/math.css';
import '../styles/templates/lecture.css';
import 'katex/dist/katex.min.css';
import { RenderBarrier } from './render-barrier';
import { renderMermaidIn } from './plugins/mermaid-runtime';
import { renderChartsIn } from './plugins/chart-runtime';
import { mermaidService, logMermaidVersion } from './mermaid-service';
import { render as renderMarkdown } from './pipeline';
import { bundleForExport } from './bundle-for-export';
import { detectType } from '../types/detector';
import { deriveTitle } from '../store/docs';

const root = document.getElementById('root');
if (!root) throw new Error('preview: #root element missing');

const barrier = new RenderBarrier();
const scrollEl: HTMLElement =
  (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
let currentTheme = 'light';

// Monotonically increasing generation counter. Each new render bumps this;
// previous renders check it to bail out if they are stale.
let renderGeneration = 0;
let lastRenderedHtml: string | null = null;

logMermaidVersion();

function tagImageRows(host: HTMLElement): void {
  const paragraphs = Array.from(
    host.querySelectorAll<HTMLParagraphElement>('p'),
  );
  for (const p of paragraphs) {
    let imgs = 0;
    let other = 0;
    for (const node of Array.from(p.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        if ((node.textContent ?? '').trim() !== '') other++;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        if (el.tagName === 'IMG') imgs++;
        else if (el.tagName === 'BR') {
          /* ignore */
        } else other++;
      }
    }
    if (imgs >= 2 && other === 0) p.classList.add('image-row');
  }
}

// <canvas> elements serialize empty (their bitmap isn't part of innerHTML) —
// rasterize drawn charts to <img> so the export bundle carries the pixels,
// otherwise charts print as blank space.
function rasterizeCharts(host: HTMLElement): void {
  for (const canvas of Array.from(host.querySelectorAll<HTMLCanvasElement>('.chart canvas'))) {
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const img = document.createElement('img');
      img.src = dataUrl;
      img.alt = 'chart';
      img.width = canvas.width;
      img.height = canvas.height;
      canvas.replaceWith(img);
    } catch (err) {
      console.warn('Chart rasterize failed:', err);
    }
  }
}

async function applyHtml(html: string): Promise<void> {
  if (html === lastRenderedHtml) {
    return;
  }
  lastRenderedHtml = html;

  // Cancel ALL previous in-flight renders — their DOM nodes are about to be
  // replaced, so any pending injection would target detached elements.
  mermaidService.cancelAll('new render cycle');

  // Bump generation so any lingering async work outside mermaidService can
  // detect it is stale.
  const gen = ++renderGeneration;

  const before = scrollEl.scrollTop;
  root!.innerHTML = html;
  tagImageRows(root!);

  // Reset the barrier for the new cycle, then hold one slot for the whole
  // cycle so an export arriving between Mermaid and Chart passes can't
  // snapshot half-rendered content.
  barrier.reset();
  const cycleKey = barrier.acquire('render-cycle');

  try {
    // Run post-processors. Mermaid uses the centralized service which
    // respects cancellation; Charts are synchronous enough to not need it.
    try {
      await renderMermaidIn(root!, barrier, currentTheme);
    } catch (err) {
      console.warn('Mermaid post-process error:', err);
    }

    // If a newer render arrived while we were running, don't bother with
    // scroll restoration — it would fight the newer render.
    if (gen !== renderGeneration) return;

    try {
      await renderChartsIn(root!, barrier, currentTheme);
    } catch (err) {
      console.warn('Chart post-process error:', err);
    }

    if (gen !== renderGeneration) return;

    requestAnimationFrame(() => {
      if (gen !== renderGeneration) return;
      const max = Math.max(0, scrollEl.scrollHeight - window.innerHeight);
      scrollEl.scrollTop = Math.max(0, Math.min(before, max));
    });
  } finally {
    barrier.release(cycleKey);
  }
}

window.addEventListener('message', async (e: MessageEvent) => {
  const msg = e.data as
    | { type?: string; html?: string; name?: string; value?: string; id?: string }
    | null;
  if (!msg || typeof msg !== 'object') return;

  switch (msg.type) {
    case 'render':
      await applyHtml(typeof msg.html === 'string' ? msg.html : '');
      break;

    case 'set-attr':
      if (typeof msg.name === 'string' && typeof msg.value === 'string') {
        // Mirror state attributes on BOTH the root and <body>: several rules
        // in preview.css (e.g. `@media screen [data-theme='dark'] body`) match
        // on an ANCESTOR, while others (`body[data-doctheme='midnight']`) need
        // the attribute on <body> itself. Setting only one leaves the desk
        // background light in midnight (light desk + dark paper = washed-out
        // edges around diagrams).
        document.documentElement.setAttribute(msg.name, msg.value);
        document.body.setAttribute(msg.name, msg.value);
        if (msg.name === 'data-accent' && /^#[0-9a-f]{6}$/i.test(msg.value)) {
          // The accent is the user's "pen" color — flow it into the document.
          document.body.style.setProperty('--accent', msg.value);
        }
        if (msg.name === 'data-theme') {
          currentTheme = msg.value;
          // Theme change invalidates cached renders — clear & re-render
          // the current content so diagrams show the right theme.
          mermaidService.clearCache();
          // Trigger a re-hydration of any existing mermaid diagrams.
          const pendingEls = root!.querySelectorAll<HTMLElement>(
            '.mermaid, .mermaid-pending, .mermaid-error, .mermaid-fallback',
          );
          if (pendingEls.length > 0) {
            // Mark all as pending so they get re-rendered.
            for (const el of pendingEls) {
              el.classList.add('mermaid-pending');
              el.classList.remove('mermaid', 'mermaid-error', 'mermaid-fallback');
            }
            barrier.reset();
            mermaidService.cancelAll('theme change');
            try {
              await renderMermaidIn(root!, barrier, currentTheme);
            } catch (err) {
              console.warn('Mermaid theme-render error:', err);
            }
          }
          // Charts carry theme-dependent defaults (grid/ticks/point colors) —
          // re-render them on theme change so they match the new theme.
          const chartEls = root!.querySelectorAll<HTMLElement>('.chart, .chart-error');
          if (chartEls.length > 0) {
            for (const el of chartEls) {
              el.classList.remove('chart', 'chart-error');
              el.classList.add('chart-pending');
              el.innerHTML = '';
            }
            barrier.reset();
            try {
              await renderChartsIn(root!, barrier, currentTheme);
            } catch (err) {
              console.warn('Chart theme-render error:', err);
            }
          }
        }
      }
      break;

    case 'get-html':
      try {
        // Wait for all renders tracked by the barrier to finish.
        await barrier.waitForAll(20_000);
      } catch (err) {
        console.warn('Render barrier timeout while preparing export:', err);
      }
      // Charts are <canvas> and serialize empty — swap them for <img> carrying
      // the drawn pixels before handing the HTML to the export pipeline.
      rasterizeCharts(root!);
      window.parent.postMessage(
        { type: 'html-response', id: msg.id, html: root!.innerHTML },
        '*',
      );
      break;
  }
});

window.parent.postMessage({ type: 'ready' }, '*');
 
declare global {
  interface Window {
    __studypdfCli?: {
      renderAndBundle: (
        markdown: string,
        opts?: {
          doctheme?: string;
          doctype?: string;
          accent?: string;
          title?: string;
        },
      ) => Promise<{ html: string; doctype: string; title: string }>;
    };
  }
}

window.__studypdfCli = {
  renderAndBundle: async (markdown: string, opts = {}) => {
    const detected =
      !opts.doctype || opts.doctype === 'auto'
        ? detectType(markdown).type
        : (opts.doctype as any);
    const doctheme = opts.doctheme || 'classic';
    const accent = opts.accent || '';
    const title = opts.title || deriveTitle(markdown, 'StudyPDF Document');

    document.documentElement.setAttribute('data-doctype', detected);
    document.body.setAttribute('data-doctype', detected);
    document.documentElement.setAttribute('data-doctheme', doctheme);
    document.body.setAttribute('data-doctheme', doctheme);
    currentTheme = doctheme === 'midnight' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    document.body.setAttribute('data-theme', currentTheme);

    if (accent && /^#[0-9a-f]{6}$/i.test(accent)) {
      document.body.style.setProperty('--accent', accent);
    }

    // Convert markdown to HTML
    const html = renderMarkdown(markdown);
    await applyHtml(html);

    // Wait for RenderBarrier (Mermaid diagrams, Chart.js)
    try {
      await barrier.waitForAll(25_000);
    } catch (err) {
      console.warn('RenderBarrier timeout:', err);
    }

    // Rasterize charts to image tags
    rasterizeCharts(root!);

    // Bundle for export with inlined CSS, fonts, and pro=true (clean export without watermark)
    const bundle = await bundleForExport(root!.innerHTML, {
      doctheme,
      doctype: detected,
      accent,
      pro: true,
      title,
    });

    return { html: bundle, doctype: detected, title };
  },
};

