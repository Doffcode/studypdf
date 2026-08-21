# StudyPDF — Everything It Supports

A living tour of every feature. Make a new doc in StudyPDF, paste this whole file in, then click through the toolbar: **theme**, **accent**, **doc type**, and **Export PDF / HTML**.

---

## 1 · Text formatting

**Bold**, *italic*, ~~strikethrough~~, and `inline code`. Use ==double equals to highlight== like a marker pen.

Links: [Anthropic](https://www.anthropic.com) opens in a new tab. Bare URLs are auto-linked: https://example.com. Footnotes keep citations tidy[^1].

[^1]: Footnote text appears at the bottom, numbered automatically.

Inline math: the quadratic formula is $x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}$.

---

## 2 · Lists

Ordered, nested, and task lists all work:

1. First
   1. Nested step
   2. Deeper still
2. Second

- Unordered bullet
  - With an indented child
    - And a grandchild

- [x] Groceries — done
- [ ] Finish the report
- [ ] Review pull requests

---

## 3 · Tables

| Feature   | Status | Notes                    |
| --------- | ------ | ------------------------ |
| KaTeX     | ✅      | Inline + block math      |
| Mermaid   | ✅      | Diagrams                 |
| Shiki     | ✅      | Syntax highlighting      |
| Charts    | ✅      | Chart.js JSON config     |

---

## 4 · Blockquote and callouts

> A plain blockquote — simple, quiet, indented.

> [!note] Key idea
> Notes call out definitions or the main takeaway.

> [!tip] Pro tip
> Pick an accent color and a paper theme, then hit **Export PDF** — the PDF matches what you see.

> [!warning] Watch out
> Midnight paper previews dark, but **prints on white** to save ink.

> [!danger] Careful
> Save or rely on autosave before you close the window.

> [!info] Good to know
> The table of contents appears automatically once a doc has 3+ headings.

---

## 5 · Math

Block math, alone on its lines:

$$
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$

And a matrix:

$$
\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}
$$

---

## 6 · Code — Shiki syntax highlighting

```python
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print([fib(i) for i in range(10)])
```

```typescript
interface Doc {
  title: string;
  type: 'ml' | 'cs' | 'math' | 'lecture';
}

export async function save(doc: Doc): Promise<void> {
  await updateDoc(doc); // debounced autosave
}
```

```bash
# Local-first — nothing leaves your machine
npm run dev
```

---

## 7 · Diagrams — Mermaid

```mermaid
flowchart LR
    A[Study notes] --> B[Markdown]
    B --> C{PDF pipeline}
    C -->|preview| D[KaTeX]
    C -->|export| E[PDF]
```

---

## 8 · SVG blocks

```svg
<svg viewBox="0 0 200 80" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4f46e5"/>
      <stop offset="100%" stop-color="#0d9488"/>
    </linearGradient>
  </defs>
  <rect x="10" y="10" width="120" height="60" rx="10" fill="url(#g)"/>
  <text x="150" y="45" font-size="16" font-family="sans-serif">Gradient</text>
</svg>
```

---

## 9 · Charts — Chart.js

```chart
{
  "type": "bar",
  "data": {
    "labels": ["W1", "W2", "W3", "W4"],
    "datasets": [{ "label": "Hours", "data": [12, 19, 17, 25] }]
  },
  "options": {
    "plugins": { "title": { "display": true, "text": "Study hours per week" } }
  }
}
```

```chart
{
  "type": "pie",
  "data": {
    "labels": ["Python", "TypeScript", "Math", "Other"],
    "datasets": [{ "data": [40, 25, 20, 15] }]
  }
}
```

---

## 10 · Images

Syntax: `![alt](url){.s}` `{.m}` `{.l}` for sizes, `{.left}` `{.right}` `{.center}` for alignment, and `{.inline-images}` to group several in a row.

**Or just paste** an image with Ctrl+V — StudyPDF stores it locally and embeds it as `idb-blob://`.

```
![alt text](your-image.png){.m .center}
```

---

## 11 · Document types

The toolbar tags a doc as **ML / CS / Math / Lecture**, and each applies its own styling template to headings, tables and spacing. Try switching while the preview is open.

---

## 12 · Themes & accent

Pick a **paper** (Classic / Paper / Aurora / Midnight / Sunset) and an **accent color**. The accent becomes the pen across headings, table headers, links and callouts — in the preview *and* in the exported PDF.

---

*End of the tour — happy studying!*
