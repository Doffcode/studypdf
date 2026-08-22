import type { DocType } from '../store/db';

export interface Detection {
  type: DocType;
  confidence: number; // 0..1
  scores: Record<DocType, number>;
}

const CS_LANGS = new Set([
  'python', 'py', 'cpp', 'c++', 'c', 'java', 'go', 'rust', 'rs',
  'js', 'javascript', 'ts', 'typescript', 'kotlin', 'swift',
  'ruby', 'php', 'csharp', 'cs', 'scala', 'haskell', 'sh', 'bash',
  'sql', 'pseudocode', 'pseudo',
]);

const KEYWORDS: Record<DocType, RegExp[]> = {
  math: [
    /\btheorem\b/gi, /\bproof\b/gi, /\blemma\b/gi, /\bcorollary\b/gi,
    /\bproposition\b/gi, /\baxiom\b/gi, /\bdefinition\b/gi,
    /\bQ\.?E\.?D\.?\b/g, /∀|∃|∈|∉|⊆|⊇|∪|∩/g,
  ],
  ml: [
    /\bgradient\b/gi, /\bloss\b/gi, /\bdataset\b/gi, /\bneural\b/gi,
    /\btraining\b/gi, /\bepoch\b/gi, /\btensor\b/gi, /\bembedding\b/gi,
    /\bfine[\s-]?tune/gi, /\bbackprop\b/gi, /\boptimi[sz]er\b/gi,
    /\bregulari[sz]ation\b/gi, /\bclassifier\b/gi, /\bregression\b/gi,
  ],
  cs: [
    /\bcomplexity\b/gi, /\bO\([^)]+\)/g, /\balgorithm\b/gi, /\brecursion\b/gi,
    /\btraversal\b/gi, /\bdata structure/gi, /\bbig[\s-]?O\b/gi,
    /\bpseudocode\b/gi, /\binvariant\b/gi, /\bpolymorphism\b/gi,
  ],
  lecture: [], // lecture is the fallback; no positive signal needed
};

function countMatches(text: string, patterns: RegExp[]): number {
  let total = 0;
  for (const re of patterns) {
    const m = text.match(re);
    if (m) total += m.length;
  }
  return total;
}

function countMath(text: string): { inline: number; display: number } {
  // Strip code fences first so $ inside code doesn't count.
  const stripped = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const display = (stripped.match(/\$\$[\s\S]+?\$\$/g) ?? []).length;
  // Inline: $...$ on a single line, not preceded/followed by another $.
  const inlineMatches = stripped.match(/(?<!\$)\$[^$\n]+?\$(?!\$)/g) ?? [];
  return { inline: inlineMatches.length, display };
}

function countCodeBlocks(text: string): { total: number; cs: number } {
  const fences = text.match(/```(\w+)?[\s\S]*?```/g) ?? [];
  let cs = 0;
  for (const fence of fences) {
    const lang = fence.match(/^```(\w+)/);
    if (lang && lang[1] && CS_LANGS.has(lang[1].toLowerCase())) cs += 1;
  }
  return { total: fences.length, cs };
}

// Short-doc guard: don't let a stray `$x$` or a single keyword flip a fresh
// note into a specific type. Only trust non-lecture signals once there's
// enough real content.
const MIN_DETECT_CONTENT = 200;

// Length of the actual content, ignoring code fences/inline code (code inside
// backticks isn't signal-bearing for type detection) and surrounding whitespace.
function contentLength(markdown: string): number {
  return markdown.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '').trim().length;
}

export function detectType(markdown: string): Detection {
  const len = Math.max(1, markdown.length);
  const per1k = (n: number) => (n * 1000) / len;

  const math = countMath(markdown);
  const code = countCodeBlocks(markdown);

  const kw = {
    math: countMatches(markdown, KEYWORDS.math),
    ml: countMatches(markdown, KEYWORDS.ml),
    cs: countMatches(markdown, KEYWORDS.cs),
    lecture: 0,
  };

  const scores: Record<DocType, number> = {
    math: per1k(math.display) * 6 + per1k(math.inline) * 1.5 + kw.math * 1.2,
    ml: per1k(math.display) * 1 + per1k(math.inline) * 0.6 + kw.ml * 1.5 + code.cs * 0.4,
    cs: code.cs * 1.6 + kw.cs * 1.2,
    lecture: 1, // baseline floor so weak signals don't push us into a wrong bucket
  };

  let best: DocType = 'lecture';
  let bestScore = scores.lecture;
  (['math', 'ml', 'cs', 'lecture'] as DocType[]).forEach((t) => {
    if (scores[t] > bestScore) {
      best = t;
      bestScore = scores[t];
    }
  });

  // Confidence = margin over runner-up, normalized.
  const sorted = (['math', 'ml', 'cs', 'lecture'] as DocType[])
    .map((t) => scores[t])
    .sort((a, b) => b - a);
  const top = sorted[0] ?? 0;
  const second = sorted[1] ?? 0;
  const confidence = top <= 0 ? 0 : Math.min(1, (top - second) / Math.max(1, top));

  return { type: best, confidence, scores };
}

// The detector only commits a suggestion when reasonably confident.
// Below this threshold, the UI keeps the existing type.
export const SUGGESTION_THRESHOLD = 0.4;

export function suggestType(markdown: string, current: DocType, locked: boolean): DocType {
  if (locked) return current;
  // Minimum-content guard: on short docs a single `$x$` or one keyword would
  // otherwise dominate the scores and flip the type. Hold at 'lecture' until
  // there's enough signal-bearing content.
  if (contentLength(markdown) < MIN_DETECT_CONTENT) return 'lecture';
  const d = detectType(markdown);
  return d.confidence >= SUGGESTION_THRESHOLD ? d.type : current;
}
