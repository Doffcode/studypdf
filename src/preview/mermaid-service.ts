import mermaid from 'mermaid';
import type { MermaidConfig, RenderResult } from 'mermaid';

// ---------------------------------------------------------------------------
// Version & diagnostics
// ---------------------------------------------------------------------------

/** Extracted at import time so we always know what we linked against. */
let MERMAID_VERSION = 'unknown';
try {
  // Mermaid 10+ exposes version on the default export.
  const v = (mermaid as unknown as Record<string, unknown>).version;
  if (typeof v === 'string') MERMAID_VERSION = v;
} catch {
  /* ignore */
}

/** Log once per session so the developer can correlate problems. */
let versionLogged = false;
export function logMermaidVersion(): void {
  if (versionLogged) return;
  versionLogged = true;
  console.log(
    `%c[mermaid-service] mermaid %c${MERMAID_VERSION}%c initialized`,
    'color:#888', 'font-weight:bold;color:#2563eb', 'color:#888',
  );
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export type MermaidTheme = 'light' | 'dark';

const DEFAULT_TIMEOUT_MS = 8_000;

let mermaidInitialized = false;
let lastTheme: MermaidTheme | null = null;

// Mermaid's built-in `dark` theme mixes pure-black elements (gantt dates,
// pie slices, radar curves, xychart background) with near-black fills that
// vanish on the app's very dark "midnight" paper (#131519). Pushing explicit
// themeVariables raises every one of those elements to a readable slate/indigo
// palette, so the CSS in preview.css only has to fix the stragglers.
const DARK_THEME_VARS = {
  darkMode: true,
  background: 'transparent',
  // Flowchart / state / class nodes
  primaryColor: '#232833',
  primaryBorderColor: '#4b5563',
  primaryTextColor: '#e4e7ee',
  secondaryColor: '#2a3140',
  secondaryBorderColor: '#4b5563',
  secondaryTextColor: '#cbd2e0',
  tertiaryColor: '#1a1f27',
  tertiaryBorderColor: '#3a424a',
  tertiaryTextColor: '#a6adbb',
  // Clusters / subgraphs
  clusterBkg: '#1a1f27',
  clusterBorder: '#3a424a',
  clusterTitleColor: '#c7ccd6',
  // Edges & labels
  lineColor: '#6e7686',
  edgeLabelBackground: '#1a1f27',
  defaultLinkColor: '#a6adbb',
  labelBoxBkgColor: '#232833',
  labelBoxBorderColor: '#4b5563',
  labelTextColor: '#e4e7ee',
  // Titles & text
  titleColor: '#e4e7ee',
  textColor: '#e4e7ee',
  // Sequence actors & notes
  actorBkg: '#232833',
  actorBorder: '#4b5563',
  actorTextColor: '#e4e7ee',
  actorLineColor: '#a6adbb',
  noteBkgColor: '#3a2d12',
  noteBorderColor: '#8a6d1f',
  noteTextColor: '#e4e7ee',
  // Pie — high-chroma slices that pop against dark paper
  pie1: '#818cf8',
  pie2: '#38bdf8',
  pie3: '#4ade80',
  pie4: '#fbbf24',
  pie5: '#f87171',
  pie6: '#c084fc',
  pie7: '#2dd4bf',
  pie8: '#fb923c',
  pieSectionTextColor: '#ffffff',
  pieLegendTextColor: '#e4e7ee',
  pieTitleTextColor: '#e4e7ee',
  pieStrokeColor: '#131519',
  pieStrokeWidth: '2px',
  // XYChart scale colors
  cScale0: '#818cf8',
  cScale1: '#38bdf8',
  cScale2: '#4ade80',
  cScale3: '#fbbf24',
  cScale4: '#f87171',
} as const;

// C4 boxes are painted by mermaid's *static* default config
// (c4.person_bg_color = '#08427B', system_bg_color = '#1168BD', …), which it
// writes inline with `!important`, so stylesheet overrides can never touch
// them. Overriding the c4 config keys here makes mermaid bake the slate
// palette straight into the inline styles. Internal elements keep the paper
// card fill; external ones get a slightly lighter slate to preserve the
// semantic "external = lighter" distinction.
const C4_DARK = {
  person_bg_color: '#232833',
  person_border_color: '#4b5563',
  system_bg_color: '#232833',
  system_border_color: '#4b5563',
  system_db_bg_color: '#232833',
  system_db_border_color: '#4b5563',
  system_queue_bg_color: '#232833',
  system_queue_border_color: '#4b5563',
  container_bg_color: '#232833',
  container_border_color: '#4b5563',
  container_db_bg_color: '#232833',
  container_db_border_color: '#4b5563',
  container_queue_bg_color: '#232833',
  container_queue_border_color: '#4b5563',
  component_bg_color: '#232833',
  component_border_color: '#4b5563',
  component_db_bg_color: '#232833',
  component_db_border_color: '#4b5563',
  component_queue_bg_color: '#232833',
  component_queue_border_color: '#4b5563',
  external_person_bg_color: '#2a3140',
  external_person_border_color: '#5b6472',
  external_system_bg_color: '#2a3140',
  external_system_border_color: '#5b6472',
  external_system_db_bg_color: '#2a3140',
  external_system_db_border_color: '#5b6472',
  external_system_queue_bg_color: '#2a3140',
  external_system_queue_border_color: '#5b6472',
  external_container_bg_color: '#2a3140',
  external_container_border_color: '#5b6472',
  external_container_db_bg_color: '#2a3140',
  external_container_db_border_color: '#5b6472',
  external_container_queue_bg_color: '#2a3140',
  external_container_queue_border_color: '#5b6472',
  external_component_bg_color: '#2a3140',
  external_component_border_color: '#5b6472',
  external_component_db_bg_color: '#2a3140',
  external_component_db_border_color: '#5b6472',
  external_component_queue_bg_color: '#2a3140',
  external_component_queue_border_color: '#5b6472',
} as const;

function ensureInit(theme: MermaidTheme): void {
  if (mermaidInitialized && lastTheme === theme) return;
  const config: MermaidConfig = {
    startOnLoad: false,
    theme: theme === 'dark' ? 'dark' : 'default',
    themeVariables: theme === 'dark' ? DARK_THEME_VARS : undefined,
    c4: theme === 'dark' ? C4_DARK : undefined,
    securityLevel: 'loose',
    // Keep preview typography in sync with the app instead of mermaid's
    // generic fallback stack.
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 14,
    // Deterministic IDs — we supply our own.
    deterministicIds: true,
  };
  mermaid.initialize(config);
  mermaidInitialized = true;
  lastTheme = theme;
  logMermaidVersion();
}

// ---------------------------------------------------------------------------
// Render key — unique identity for a diagram in a given theme context
// ---------------------------------------------------------------------------

interface RenderKey {
  source: string;
  theme: MermaidTheme;
}

function keyToString(k: RenderKey): string {
  return `${k.theme}::${k.source}`;
}

// ---------------------------------------------------------------------------
// Pending render tracking
// ---------------------------------------------------------------------------

interface PendingRender {
  id: string;
  key: RenderKey;
  controller: AbortController;
  domNode: HTMLElement;
}

// ---------------------------------------------------------------------------
// MermaidService
// ---------------------------------------------------------------------------

export interface MermaidRenderEntry {
  /** The placeholder DOM node this render is for. */
  node: HTMLElement;
  /** The raw Mermaid source. */
  source: string;
  /** Unique ID assigned internally. */
  id: string;
}

export interface MermaidDiagnostic {
  id: string;
  source: string;
  ok: boolean;
  error?: string;
  /** First 200 chars of rendered SVG when ok. */
  svgPreview?: string;
  durationMs: number;
}

class MermaidServiceImpl {
  /** Active renders — used for cancellation and stale-detection. */
  private pending = new Map<string, PendingRender>();

  /** Completed renders cache (source+theme → SVG). */
  private cache = new Map<string, string>();

  /** Per-session render counter for unique IDs. */
  private counter = 0;

  /** Per-theme counter for ensuring unique diagram IDs. */
  private diagramIdCounter = 0;

  // ---- Lifecycle ----

  /** Cancel ALL in-flight renders. Call on new render cycle. */
  cancelAll(reason: string): void {
    for (const p of this.pending.values()) {
      p.controller.abort(reason);
    }
    this.pending.clear();
  }

  /** Cancel renders whose DOM nodes are no longer in the document. */
  pruneStale(): void {
    for (const [key, p] of this.pending) {
      if (!p.domNode.isConnected) {
        p.controller.abort('stale DOM node');
        this.pending.delete(key);
      }
    }
  }

  /** Clear render cache (e.g. on theme change). */
  clearCache(): void {
    this.cache.clear();
  }

  // ---- Parse-only validation (no DOM required, synchronous) ----

  async validate(source: string): Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      await mermaid.parse(source);
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { ok: false, error: message };
    }
  }

  // ---- Render HTML for source — standalone for batch/export use ----

  async renderHTML(source: string, theme: MermaidTheme): Promise<string> {
    ensureInit(theme);
    const cacheKey = keyToString({ source, theme });
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached;

    const id = `mermaid-export-${++this.diagramIdCounter}`;
    const { svg } = await mermaid.render(id, source);
    this.cache.set(cacheKey, svg);
    return svg;
  }

  // ---- Render into a placeholder DOM node ----

  async hydrate(
    node: HTMLElement,
    source: string,
    theme: MermaidTheme,
    signal?: AbortSignal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  ): Promise<MermaidDiagnostic> {
    const id = `mermaid-${++this.counter}`;
    const key: RenderKey = { source, theme };
    const start = performance.now();

    // Check cache first.
    const cacheKey = keyToString(key);
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) {
      this.injectSVG(node, cached, id);
      return {
        id,
        source,
        ok: true,
        svgPreview: cached.slice(0, 200),
        durationMs: performance.now() - start,
      };
    }

    // Build abort controller. If external signal fires, link it.
    const controller = new AbortController();
    if (signal) {
      if (signal.aborted) {
        return { id, source, ok: false, error: 'Cancelled before start', durationMs: 0 };
      }
      signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true });
    }

    const pending: PendingRender = { id, key, controller, domNode: node };
    this.pending.set(id, pending);

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort('Render timeout');
    }, timeoutMs);

    try {
      ensureInit(theme);
      const result: RenderResult = await mermaid.render(id, source);
      clearTimeout(timer);

      if (controller.signal.aborted) {
        return { id, source, ok: false, error: String(controller.signal.reason ?? 'Cancelled'), durationMs: performance.now() - start };
      }

      // Verify the node is still in the DOM before injecting.
      if (!node.isConnected) {
        return { id, source, ok: false, error: 'DOM node detached before injection', durationMs: performance.now() - start };
      }

      this.injectSVG(node, result.svg, id);
      this.cache.set(cacheKey, result.svg);

      const dur = performance.now() - start;
      return { id, source, ok: true, svgPreview: result.svg.slice(0, 200), durationMs: dur };
    } catch (err) {
      clearTimeout(timer);
      const message = err instanceof Error ? err.message : String(err);
      const finalMsg = timedOut ? `Render timed out after ${timeoutMs}ms` : message;
      return { id, source, ok: false, error: finalMsg, durationMs: performance.now() - start };
    } finally {
      this.pending.delete(id);
    }
  }

  // ---- Render a batch of placeholder nodes ----

  async hydrateAll(
    placeholders: Array<{ node: HTMLElement; source: string }>,
    theme: MermaidTheme,
    signal?: AbortSignal,
    onDiagnostic?: (d: MermaidDiagnostic) => void,
  ): Promise<MermaidDiagnostic[]> {
    ensureInit(theme);
    const diagnostics: MermaidDiagnostic[] = [];
    const CONCURRENCY_LIMIT = 4;

    // Run renders in parallel with bounded concurrency (~4 at a time)
    for (let i = 0; i < placeholders.length; i += CONCURRENCY_LIMIT) {
      const chunk = placeholders.slice(i, i + CONCURRENCY_LIMIT);
      const results = await Promise.allSettled(
        chunk.map(({ node, source }) =>
          this.hydrate(node, source, theme, signal),
        ),
      );

      for (const r of results) {
        if (r.status === 'fulfilled') {
          diagnostics.push(r.value);
          onDiagnostic?.(r.value);
        } else {
          const msg = r.reason instanceof Error ? r.reason.message : String(r.reason);
          diagnostics.push({ id: 'batch-error', source: '', ok: false, error: msg, durationMs: 0 });
        }
      }
    }

    return diagnostics;
  }


  // ---- Helpers ----

  private injectSVG(node: HTMLElement, svg: string, _id: string): void {
    node.classList.remove('mermaid-pending');
    node.classList.add('mermaid');
    node.innerHTML = svg;
  }

  /** Render error into placeholder with source + diagnostic. */
  injectError(node: HTMLElement, source: string, errorMessage: string): void {
    node.classList.remove('mermaid-pending');
    node.classList.add('mermaid-error');
    node.innerHTML = `<div class="mermaid-error-box">
  <div class="mermaid-error-header">Mermaid parse error</div>
  <pre class="mermaid-error-msg">${escapeText(errorMessage)}</pre>
  <details class="mermaid-error-source">
    <summary>Source</summary>
    <pre><code>${escapeText(source)}</code></pre>
  </details>
  <div class="mermaid-error-hint">
    Hint: special characters in unquoted labels (/, =, (, )) must be quoted.<br>
    Use <code>A["label with / special = chars"]</code> instead of <code>A[label with / special = chars]</code>.
  </div>
</div>`;
  }

  /** Inject a fallback: source code block + error. */
  injectFallback(node: HTMLElement, source: string, errorMessage: string): void {
    node.classList.remove('mermaid-pending');
    node.classList.add('mermaid-fallback');
    node.innerHTML = `<pre class="mermaid-fallback-code"><code>${escapeText(source)}</code></pre>
<div class="mermaid-fallback-error">${escapeText(errorMessage)}</div>`;
  }

  get pendingCount(): number {
    return this.pending.size;
  }

  get cachedCount(): number {
    return this.cache.size;
  }
}

function escapeText(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Singleton.
export const mermaidService = new MermaidServiceImpl();
