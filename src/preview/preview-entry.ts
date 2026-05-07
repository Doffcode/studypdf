import '../styles/tokens.css';
import '../styles/preview.css';
import '../styles/print.css';
import '../styles/templates/ml.css';
import '../styles/templates/cs.css';
import '../styles/templates/math.css';
import '../styles/templates/lecture.css';

const root = document.getElementById('root');
if (!root) throw new Error('preview: #root element missing');

const scrollEl: HTMLElement = document.scrollingElement as HTMLElement | null ?? document.documentElement;

function applyHtml(html: string): void {
  const before = scrollEl.scrollTop;
  root!.innerHTML = html;
  requestAnimationFrame(() => {
    const max = Math.max(0, scrollEl.scrollHeight - window.innerHeight);
    scrollEl.scrollTop = Math.max(0, Math.min(before, max));
  });
}

window.addEventListener('message', (e: MessageEvent) => {
  const msg = e.data as { type?: string; html?: string; name?: string; value?: string } | null;
  if (!msg || typeof msg !== 'object') return;
  switch (msg.type) {
    case 'render':
      applyHtml(typeof msg.html === 'string' ? msg.html : '');
      break;
    case 'set-attr':
      if (typeof msg.name === 'string' && typeof msg.value === 'string') {
        document.body.setAttribute(msg.name, msg.value);
      }
      break;
  }
});

window.parent.postMessage({ type: 'ready' }, '*');
