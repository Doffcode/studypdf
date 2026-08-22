import { getSingletonHighlighter, type Highlighter } from 'shiki';

const LANGS = [
  'python', 'typescript', 'javascript', 'tsx', 'jsx',
  'cpp', 'c', 'java', 'go', 'rust',
  'kotlin', 'swift', 'ruby', 'php', 'csharp', 'scala', 'haskell',
  'sql', 'bash', 'shell',
  'json', 'yaml', 'markdown', 'html', 'css',
] as const;

const ALIASES: Record<string, string> = {
  ts: 'typescript',
  js: 'javascript',
  py: 'python',
  rs: 'rust',
  sh: 'bash',
  yml: 'yaml',
  md: 'markdown',
  'c++': 'cpp',
};

const SHIKI_CACHE_MAX = 200;
const highlightCache = new Map<string, string>();

let highlighterPromise: Promise<Highlighter> | null = null;
let highlighter: Highlighter | null = null;

export function warmHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = getSingletonHighlighter({
      themes: ['github-light', 'github-dark'],
      langs: [...LANGS],
    }).then((h) => {
      highlighter = h;
      return h;
    }).catch((err) => {
      console.error('Shiki failed to warm:', err);
      throw err;
    });
  }
  return highlighterPromise;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function plainPre(code: string, langClass: string | null): string {
  const cls = langClass ? ` class="${langClass}"` : '';
  return `<pre${cls}><code>${escapeHtml(code)}</code></pre>`;
}

export function highlight(code: string, lang: string): string {
  if (!highlighter) {
    // Synchronous fallback until the highlighter finishes loading.
    return plainPre(code, lang ? `language-${lang}` : null);
  }
  const normalized = (ALIASES[lang] ?? lang).toLowerCase();
  const loaded = highlighter.getLoadedLanguages();
  const useLang = (loaded as readonly string[]).includes(normalized) ? normalized : 'text';

  const cacheKey = `${useLang} ${code}`;
  const cached = highlightCache.get(cacheKey);
  if (cached !== undefined) {
    highlightCache.delete(cacheKey);
    highlightCache.set(cacheKey, cached);
    return cached;
  }

  try {
    const result = highlighter.codeToHtml(code, {
      lang: useLang,
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
    });
    if (highlightCache.size >= SHIKI_CACHE_MAX) {
      const oldest = highlightCache.keys().next().value;
      if (oldest !== undefined) {
        highlightCache.delete(oldest);
      }
    }
    highlightCache.set(cacheKey, result);
    return result;
  } catch {
    return plainPre(code, lang ? `language-${lang}` : null);
  }
}

