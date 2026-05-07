import mermaid from 'mermaid';
import type { RenderBarrier } from '../render-barrier';

let initializedTheme: string | null = null;
let renderCounter = 0;

function ensureInit(theme: string): void {
  if (initializedTheme === theme) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: theme === 'dark' ? 'dark' : 'default',
    securityLevel: 'strict',
    fontFamily: 'inherit',
  });
  initializedTheme = theme;
}

export async function renderMermaidIn(
  root: HTMLElement,
  barrier: RenderBarrier,
  theme: string
): Promise<void> {
  ensureInit(theme);
  const placeholders = Array.from(root.querySelectorAll<HTMLElement>('.mermaid-pending'));
  // Sequential to avoid any internal mermaid state collisions on rapid re-render.
  for (const ph of placeholders) {
    const src = decodeURIComponent(ph.dataset['src'] ?? '');
    if (!src) continue;
    const key = barrier.acquire('mermaid');
    const id = `m-${++renderCounter}`;
    try {
      const { svg } = await mermaid.render(id, src);
      ph.classList.remove('mermaid-pending');
      ph.classList.add('mermaid');
      ph.innerHTML = svg;
    } catch (err) {
      ph.classList.remove('mermaid-pending');
      ph.classList.add('render-error');
      ph.textContent = `Mermaid error: ${(err as Error).message}\n\n${src}`;
    } finally {
      barrier.release(key);
    }
  }
}
