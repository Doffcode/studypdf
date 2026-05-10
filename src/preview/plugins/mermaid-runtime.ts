import { mermaidService } from '../mermaid-service';
import type { MermaidTheme } from '../mermaid-service';
import type { RenderBarrier } from '../render-barrier';

/**
 * Scan `root` for `.mermaid-pending` placeholders and hydrate them via the
 * centralized Mermaid service.  Each render is tracked by the barrier so the
 * export pipeline can wait for completion.
 *
 * If an AbortSignal is provided it is forwarded to every diagram render;
 * when the signal fires all in-flight renders are cancelled and the caller
 * should discard any stale DOM state.
 */
export async function renderMermaidIn(
  root: HTMLElement,
  barrier: RenderBarrier,
  theme: string,
  signal?: AbortSignal,
): Promise<void> {
  const mermaidTheme: MermaidTheme = theme === 'dark' ? 'dark' : 'light';

  const placeholders = Array.from(
    root.querySelectorAll<HTMLElement>('.mermaid-pending'),
  );

  if (placeholders.length === 0) return;

  // Acquire one barrier slot per placeholder so get-html can await all.
  const keys = placeholders.map(() => barrier.acquire('mermaid'));

  // Build the batch.
  const entries = placeholders.map((ph, i) => ({
    node: ph,
    source: decodeURIComponent(ph.dataset['src'] ?? ''),
    id: keys[i]!,
  }));

  try {
    // Hydrate all in parallel (the service handles deduplication internally).
    await Promise.all(
      entries.map(async (entry) => {
        // Check early cancellation.
        if (signal?.aborted) {
          mermaidService.injectFallback(
            entry.node,
            entry.source,
            'Render cancelled by new edit',
          );
          return;
        }

        if (!entry.source) {
          entry.node.classList.remove('mermaid-pending');
          entry.node.classList.add('mermaid-error');
          entry.node.textContent = 'Mermaid error: empty source';
          return;
        }

        try {
          const diagnostic = await mermaidService.hydrate(
            entry.node,
            entry.source,
            mermaidTheme,
            signal,
          );

          if (!diagnostic.ok) {
            mermaidService.injectError(
              entry.node,
              entry.source,
              diagnostic.error ?? 'Unknown error',
            );
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          mermaidService.injectFallback(entry.node, entry.source, msg);
        }
      }),
    );
  } finally {
    // Release all barrier slots regardless of outcome.
    for (const key of keys) {
      barrier.release(key);
    }
  }
}
