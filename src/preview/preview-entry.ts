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

const root = document.getElementById('root');
if (!root) throw new Error('preview: #root element missing');

const barrier = new RenderBarrier();
const scrollEl: HTMLElement = (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
let currentTheme = 'light';

function tagImageRows(host: HTMLElement): void {
  // A <p> whose only meaningful children are <img> elements becomes an
  // image-row: laid out side-by-side via flexbox. Two images on the same
  // paragraph (e.g. on consecutive lines without a blank line) trigger this.
  const paragraphs = Array.from(host.querySelectorAll<HTMLParagraphElement>('p'));
  for (const p of paragraphs) {
    let imgs = 0;
    let other = 0;
    for (const node of Array.from(p.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        if ((node.textContent ?? '').trim() !== '') other++;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        if (el.tagName === 'IMG') imgs++;
        else if (el.tagName === 'BR') { /* ignore */ }
        else other++;
      }
    }
    if (imgs >= 2 && other === 0) p.classList.add('image-row');
  }
}

async function applyHtml(html: string): Promise<void> {
  const before = scrollEl.scrollTop;
  root!.innerHTML = html;
  tagImageRows(root!);
  // Run async post-processors. Each registers with the barrier.
  try {
    await renderMermaidIn(root!, barrier, currentTheme);
  } catch (err) {
    console.warn('Mermaid post-process error:', err);
  }
  try {
    await renderChartsIn(root!, barrier, currentTheme);
  } catch (err) {
    console.warn('Chart post-process error:', err);
  }
  requestAnimationFrame(() => {
    const max = Math.max(0, scrollEl.scrollHeight - window.innerHeight);
    scrollEl.scrollTop = Math.max(0, Math.min(before, max));
  });
}

window.addEventListener('message', async (e: MessageEvent) => {
  const msg = e.data as { type?: string; html?: string; name?: string; value?: string; id?: string } | null;
  if (!msg || typeof msg !== 'object') return;
  switch (msg.type) {
    case 'render':
      await applyHtml(typeof msg.html === 'string' ? msg.html : '');
      break;
    case 'set-attr':
      if (typeof msg.name === 'string' && typeof msg.value === 'string') {
        document.body.setAttribute(msg.name, msg.value);
        if (msg.name === 'data-theme') currentTheme = msg.value;
      }
      break;
    case 'get-html':
      try {
        await barrier.waitForAll(20_000);
      } catch (err) {
        console.warn('Render barrier timeout while preparing export:', err);
      }
      window.parent.postMessage(
        { type: 'html-response', id: msg.id, html: root!.innerHTML },
        '*'
      );
      break;
  }
});

window.parent.postMessage({ type: 'ready' }, '*');
