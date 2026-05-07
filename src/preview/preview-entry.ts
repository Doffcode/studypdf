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

const root = document.getElementById('root');
if (!root) throw new Error('preview: #root element missing');

const barrier = new RenderBarrier();
const scrollEl: HTMLElement = (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
let currentTheme = 'light';

async function applyHtml(html: string): Promise<void> {
  const before = scrollEl.scrollTop;
  root!.innerHTML = html;
  // Run async post-processors. Each registers with the barrier.
  try {
    await renderMermaidIn(root!, barrier, currentTheme);
  } catch (err) {
    console.warn('Mermaid post-process error:', err);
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
