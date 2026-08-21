# StudyPDF Stress Test — Everything, Pushed Hard

Paste this whole file into a new StudyPDF doc and run every feature at its limit.
Anything that *doesn't* render as described is either a bug (report it) or a known quirk — see the **Expected breakage** callout at the bottom.

---

## 1 · Text torture

**Bold**, *italic*, ***both***, ~~strike through~~, and `code`. Now the combinations:

- **Bold with *italic inside* and `code inside` and ==mark inside== all at once**
- _Italic with `code` and a ~~strike~~ nested_
- ***Bold-italic with a [link](https://example.com) inside***
- `==highlight==` on a word, on punctuation: ==run!==, ==don't==, ==1+1=2==
- Emoji stress: 🧠📚🔥⚠️✅🎓 and arrows → ← ↝ ⇄ and math ✓ ½ ⅓ ∑ Δ α β γ Ω
- Non-Latin: தமிழ் मराठी 中文 हिन्दी 한국어 العربية — does the font stack fall back?
- RTL direction test: هذا نص بالعربية يجب أن ينعكس يمينًا إلى يسار.
- Supercalifragilisticexpialidocioussupercalifragilisticexpialidocioussupercalifragilisticexpialidocious — a single unbroken word, does it wrap?
- Typographer smart punctuation: "double quotes", 'single quotes', en--dash, em---dash, ellipsis...
- Entities: `&amp;` `&lt;` `&gt;` `&copy;` — should show `&` `<` `>` ©
- Escapes: \*not emphasis\*, \_not italic\_, \# not a heading

---

## 2 · Heading ladder

# H1 — the document title

## H2 with math $E = mc^2$ inside

### H3 with `code` inside

#### H4 with ==highlight== inside

##### H5 deep enough yet?

###### H6 bottom of the ladder

## Headings with custom ids and classes {#custom-id}

### Heading with a data-doctype attr {data-doctype="ml"}

---

## 3 · List death spiral

Ordered list with a lazy-continuation paragraph, then deeper nesting:

1. Level one
   - Unordered child
     - Grandchild
       1. Ordered great-grandchild
          1. Ordered great-great
             - And one final unordered great-great-great
2. Second item

This paragraph is *not* in the list (blank line after).

A list item with two paragraphs:

1. First paragraph of item.

   Second paragraph of the same item (indented 4 spaces).
2. Back to level one.

A list item that contains a whole blockquote:

- Outer item
  > A quote trapped inside a list item.
  > Second line of the trapped quote.
- Next item

A list item that contains a fenced code block (indent the fence 4 spaces):

- Item with code:
    ```python
    print("code inside a list item")
    ```

Task list at scale:

- [x] Learn StudyPDF syntax
- [ ] Write the stress test
- [ ] Break something on purpose
- [x] Report the bug
- [ ] Fix the bug
- [ ] Ship v0.2

---

## 4 · Table gauntlet

Alignment columns, plus the kitchen sink inside cells:

| Left | Center | Right | Math | Code | Emoji |
| :--- | :----: | ----: | ---- | ---- | :---: |
| a     | b      | c     | $x^2$ | `|` pipe escaped | 🎯 |
| very long text that should wrap inside this cell without breaking the table layout | **bold** and *italic* | [link](https://example.com) | $\int_0^1 x\,dx$ | `code with "quotes"` | ✅ |
| `e^{i\pi}+1=0` | — | — | $\binom{n}{k}$ | ~~strike~~ in code | ⚠️ |

Wide table — 8 columns, will it overflow or scroll?

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 |
| -- | -- | -- | -- | -- | -- | -- | -- |
| 1  | 2  | 3  | 4  | 5  | 6  | 7  | 8  |
| supercalifragilisticexpialidocious | more | more | more | more | more | more | more |

A table trapped inside a blockquote:

> | Key | Value |
> | --- | ----- |
> | type | lecture |
> | theme | midnight |

---

## 5 · Blockquote fortress

> Level one.
>> Level two, nested.
>>> Level three. Does the border keep compounding?

A blockquote containing everything:

> - a list item
> - another list item
>
> ```
> code block in a quote
> ```
>
> A final line after the code.

The full callout armory — every type, plus heavy loads:

> [!note] A note with a list
> - point one
> - point two
> - point three

> [!tip] A tip with math
> The slope is $\frac{\Delta y}{\Delta x}$, and block math works too:
>
> $$
> \lim_{x \to 0} \frac{\sin x}{x} = 1
> $$

> [!warning] A warning with a code block
> ```python
> while True:
>     print("watch your indent levels in callouts")
> ```

> [!danger] Danger with an embedded table
> | Do | Don't |
> | -- | ----- |
> | save | lose work |

> [!info] Info with a nested blockquote
> > quoted inside a callout
> > — is that legal?

> [!note] Callout with NO title after the tag

---

## 6 · Math gauntlet

Inline math, one per line so a failure is easy to isolate:

- $e^{i\pi} + 1 = 0$
- $\binom{n}{k} = \frac{n!}{k!(n-k)!}$
- $\frac{1}{\sqrt{2\pi\sigma^2}}e^{-\frac{(x-\mu)^2}{2\sigma^2}}$
- $x \in \mathbb{R}$, $y \notin \mathbb{Q}$
- $\vec{F} = m\vec{a}$ and $\hat{\theta}$, $\bar{z}$, $\tilde{A}$
- $\text{This is } \text{science}$ with `\text` and spacing \, \; \!
- $ $ spaced-out inline math — known to break, see Expected breakage $ $

Block math, big operators:

$$
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
$$

$$
\lim_{x \to \infty} \left(1 + \frac{1}{x}\right)^x = e
$$

$$
\int_{a}^{b} f(x)\,dx = F(b) - F(a)
$$

A multi-line aligned equation:

$$
\begin{aligned}
a &= b + c \\
  &= d + e + f
\end{aligned}
$$

A piecewise function:

$$
f(x) =
\begin{cases}
x^2 & \text{if } x \ge 0 \\
-x  & \text{otherwise}
\end{cases}
$$

A matrix with dots:

$$
\begin{bmatrix}
a_{11} & a_{12} & \cdots & a_{1n} \\
a_{21} & a_{22} & \cdots & a_{2n} \\
\vdots & \vdots & \ddots & \vdots \\
a_{m1} & a_{m2} & \cdots & a_{mn}
\end{bmatrix}
$$

**Known bug demo** — text on the same line after `$$` gets swallowed:
$$x^2$$ this text should NOT disappear — if it does, that's bug #6.

---

## 7 · Code colosseum

How many Shiki grammars hold up? Paste each block exactly as written.

```python
def sieve(n: int) -> list[int]:
    """Sieve of Eratosthenes."""
    primes = [True] * (n + 1)
    primes[0] = primes[1] = False
    return [i for i in range(n + 1) if primes[i]]

print(sieve(50))
```

```typescript
type Theme = 'classic' | 'paper' | 'aurora' | 'midnight' | 'sunset';

function pickTheme(accent: string): Theme {
  return accent.startsWith('#') ? 'midnight' : 'classic';
}
```

```javascript
const debounce = (fn, ms = 300) => {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
};
```

```rust
fn fib(n: u32) -> u32 {
    match n {
        0 | 1 => n,
        _ => fib(n - 1) + fib(n - 2),
    }
}
```

```go
func fib(n int) int {
	if n < 2 {
		return n
	}
	return fib(n-1) + fib(n-2)
}
```

```java
public class Fib {
    public static int fib(int n) {
        return n < 2 ? n : fib(n - 1) + fib(n - 2);
    }
}
```

```cpp
#include <vector>
std::vector<int> v{1, 2, 3};  // copy-elided since C++17
```

```ruby
def fib(n) = n < 2 ? n : fib(n - 1) + fib(n - 2)
puts (0..9).map { fib(_1) }
```

```php
<?php
function fib(int $n): int {
    return $n < 2 ? $n : fib($n - 1) + fib($n - 2);
}
echo implode(' ', array_map('fib', range(0, 9)));
```

```sql
SELECT theme, COUNT(*) AS docs
FROM documents
WHERE accent IS NOT NULL
GROUP BY theme
ORDER BY docs DESC;
```

```json
{ "name": "studypdf", "version": "0.2.0", "themes": 5, "bugs": 0 }
```

```yaml
name: studypdf
features:
  - katex
  - mermaid
  - charts
  - callouts
```

```html
<button data-theme="midnight" title="Switch theme">🌙</button>
```

```css
.doc-item.active {
  box-shadow: inset 2px 0 0 var(--accent);
  border-radius: 10px;
}
```

```toml
[package]
name = "studypdf"
version = "0.2.0"
```

And the edge cases — empty fence, no-language fence:

```
raw fence with no language — plain, no highlight
```

```python

```

A line long enough to test horizontal overflow:

```python
# this_is_a_really_long_line_that_goes_on_and_on_and_on_and_on_and_on_and_on_and_on_and_on_and_on_and_on_and_on_and_on_to_test_wrapping_behavior = 42
```

---

## 8 · Mermaid zoo

If any of these fail to render, it's a Mermaid-version limit — not your syntax.

```mermaid
flowchart TD
    A[Start] --> B{Document type?}
    B -->|ML| C[ML template]
    B -->|CS| D[CS template]
    B -->|Math| E[Math template]
    subgraph Render pipe
      C --> F[Preview]
      D --> F
      E --> F
    end
    F --> G[(Export PDF)]
    G --> H{Done?}
    H -->|yes| I[🎉]
    H -->|no| A
    style F fill:#f59e0b,stroke:#333,stroke-width:2px
    style I fill:#22c55e
```

```mermaid
sequenceDiagram
    participant U as You
    participant E as Editor
    participant P as Preview
    participant F as PDF pipeline
    U->>E: type markdown
    E->>P: debounced render
    P-->>E: ok
    U->>E: Ctrl+E
    E->>F: bundle html + fonts
    F-->>U: exported.pdf
```

```mermaid
classDiagram
    class Doc {
        +string title
        +string type
        +string accent
        +save()
    }
    class Editor {
        +EditorView view
        +setDoc(doc: Doc)
    }
    class Exporter {
        +exportPdf(html: string)
        +exportHtml(html: string)
    }
    Editor --> Doc : edits
    Editor --> Exporter : bundles
```

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Review : autosave
    Review --> Ready : publish
    Ready --> [*]
    Ready --> Draft : edit again
```

```mermaid
erDiagram
    DOC ||--o{ IMAGE : embeds
    DOC {
        string id
        string title
        string type
        string theme
    }
    IMAGE {
        string id
        string mime
        string data
    }
```

```mermaid
pie title Where my study time goes
    "Math" : 40
    "Machine Learning" : 30
    "System design" : 20
    "Procrastination" : 10
```

```mermaid
journey
    title My study day
    section Morning
      Coffee: 5: Me
      Review notes: 3: Me
    section Evening
      Write up: 4: Me
      Export PDF: 2: Me
```

```mermaid
gantt
    title StudyPDF v0.2
    dateFormat YYYY-MM-DD
    section Themes
    Build tokens.css       :t1, 2026-08-10, 4d
    Print overrides        :t2, after t1, 2d
    section Accent
    Wire picker            :t3, after t2, 2d
    Export passthrough     :t4, after t3, 3d
```

---

## 9 · SVG crucible

```svg
<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="50%" stop-color="#ec4899"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
    <filter id="blur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8"/>
    </filter>
    <clipPath id="clip">
      <circle cx="200" cy="200" r="130"/>
    </clipPath>
  </defs>
  <g transform="rotate(45 200 200)" fill="url(#gg)">
    <rect x="120" y="120" width="160" height="160" rx="24" filter="url(#blur)" opacity="0.6"/>
  </g>
  <g clip-path="url(#clip)">
    <circle cx="200" cy="200" r="130" fill="url(#gg)"/>
    <path d="M200 70 C 260 130, 340 260, 200 330 C 60 260, 140 130, 200 70 Z"
          fill="#fde047" opacity="0.85"/>
    <circle cx="200" cy="200" r="55" fill="#fff" opacity="0.9"/>
  </g>
  <text x="200" y="208" text-anchor="middle" font-size="26" font-family="serif" fill="#111">stress</text>
</svg>
```

Note: some SVG attributes (like `filter`, `opacity`, `text-anchor`) may be stripped by the sanitizer — that's the allowed-attribute list, not a bug.

---

## 10 · Chart barrage — all 8 types

```chart
{
  "type": "bar",
  "data": {
    "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    "datasets": [{ "label": "Focus hours", "data": [12, 19, 17, 25, 22, 30] }]
  },
  "options": { "plugins": { "title": { "display": true, "text": "Bar" } } }
}
```

```chart
{
  "type": "line",
  "data": {
    "labels": ["W1", "W2", "W3", "W4", "W5"],
    "datasets": [
      { "label": "Math", "data": [2, 4, 3, 6, 5], "tension": 0.4 },
      { "label": "ML", "data": [3, 3, 5, 4, 7], "tension": 0.4 }
    ]
  },
  "options": { "plugins": { "title": { "display": true, "text": "Line" } } }
}
```

```chart
{
  "type": "pie",
  "data": {
    "labels": ["Math", "CS", "Rest"],
    "datasets": [{ "data": [45, 35, 20] }]
  },
  "options": { "plugins": { "title": { "display": true, "text": "Pie" } } }
}
```

```chart
{
  "type": "doughnut",
  "data": {
    "labels": ["Bugs", "Features", "Polish"],
    "datasets": [{ "data": [19, 12, 7], "backgroundColor": ["#ef4444", "#22c55e", "#3b82f6"] }]
  },
  "options": { "cutout": "60%" }
}
```

```chart
{
  "type": "scatter",
  "data": {
    "datasets": [{
      "label": "Score vs hours",
      "data": [{ "x": 4, "y": 72 }, { "x": 6, "y": 81 }, { "x": 8, "y": 88 }, { "x": 10, "y": 93 }],
      "pointRadius": 6
    }]
  }
}
```

```chart
{
  "type": "radar",
  "data": {
    "labels": ["Math", "ML", "Systems", "Writing", "Research"],
    "datasets": [{ "label": "Me", "data": [4, 5, 3, 2, 4] }]
  },
  "options": { "plugins": { "title": { "display": true, "text": "Radar" } } }
}
```

```chart
{
  "type": "polarArea",
  "data": {
    "labels": ["Reading", "Coding", "Notes", "Charts"],
    "datasets": [{ "data": [11, 16, 7, 3] }]
  }
}
```

```chart
{
  "type": "bubble",
  "data": {
    "datasets": [{
      "label": "Topics",
      "data": [
        { "x": 20, "y": 30, "r": 15 },
        { "x": 40, "y": 10, "r": 10 },
        { "x": 30, "y": 22, "r": 25 }
      ]
    }]
  }
}
```

Bonus torture — stacked horizontal bar with negative values:

```chart
{
  "type": "bar",
  "data": {
    "labels": ["Week 1", "Week 2", "Week 3"],
    "datasets": [
      { "label": "Gained", "data": [5, -3, 8], "backgroundColor": "#22c55e" },
      { "label": "Lost", "data": [-2, 7, -4], "backgroundColor": "#ef4444" }
    ]
  },
  "options": {
    "indexAxis": "y",
    "scales": { "x": { "stacked": true }, "y": { "stacked": true } }
  }
}
```

---

## 11 · Image field day

The sample below is an inline data-URI, so it renders offline. `.s` `.m` `.l` size it; `.left` `.right` `.center` place it; two images in one paragraph become a row.

![tiny red dot](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='80'%20height='80'%3E%3Crect%20width='80'%20height='80'%20fill='%23f43f5e'/%3E%3Ccircle%20cx='40'%20cy='40'%20r='25'%20fill='white'/%3E%3C/svg%3E){.s .left}

![tiny red dot](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='80'%20height='80'%3E%3Crect%20width='80'%20height='80'%20fill='%23f43f5e'/%3E%3Ccircle%20cx='40'%20cy='40'%20r='25'%20fill='white'/%3E%3C/svg%3E){.m .center}

![tiny red dot](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='80'%20height='80'%3E%3Crect%20width='80'%20height='80'%20fill='%23f43f5e'/%3E%3Ccircle%20cx='40'%20cy='40'%20r='25'%20fill='white'/%3E%3C/svg%3E){.l .right}

Two images in one paragraph — image-row test:

![one](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='80'%20height='80'%3E%3Crect%20width='80'%20height='80'%20fill='%2322c55e'/%3E%3C/svg%3E) ![two](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='80'%20height='80'%3E%3Crect%20width='80'%20height='80'%20fill='%233b82f6'/%3E%3C/svg%3E)

Image with a title, sized by attribute:

![alt text](https://example.com/nonexistent.png "A title that should show on hover"){.m .center}

An image that is also a link:

[![link image](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='40'%20height='40'%3E%3Crect%20width='40'%20height='40'%20fill='%23f59e0b'/%3E%3C/svg%3E){.s}](https://example.com)

---

## 12 · Links labyrinth

- Reference link: [StudyPDF repo][repo].
- Autolink: <https://example.com> — no syntax needed.
- Bare URL left to linkify: https://github.com/Doffcode/studypdf
- Link with title: [hover me](https://example.com "I'm a title")
- Link whose text is code: [`setDoc()`](https://example.com)
- Link inside a heading: ## Go to [GitHub](https://github.com) from a heading ##
- Link inside a table cell — covered above in the gauntlet.

[repo]: https://github.com/Doffcode/studypdf

---

## 13 · Footnotes pile

This is the first footnote[^1], and a sentence can hold two: [^2]. Even repeat a reference[^1] to see if it renumbers.

[^1]: The first footnote, with `inline code` and a [link](https://example.com).
[^2]: A footnote with a list:
    - point A
    - point B
    - point C
[^3]: A footnote with a code block inside:

    ```python
    print("hello from a footnote")
    ```

Here is a fourth reference[^4] and a fifth[^5], just to stack the section.

[^4]: Fourth footnote, boring but necessary.
[^5]: Fifth footnote with $E=mc^2$ math inside.

---

## 14 · Edge cases — garbage in, garbage rendered

Empty heading:

#

An empty blockquote:

>

A lone dash, a lone asterisk — empty list item or break?

-

*

Horizontal rules, all three spellings:

---

***

___

A paragraph with leading and trailing spaces.
And a line with only tabs and spaces, right below this one.
Then normal text again.

Mixed indented code (4 spaces — legacy style) versus fences:

    legacy: this block is code because it's indented 4 spaces

But this is a normal paragraph again.

---

## 15 · Expected breakage (known quirks — not your fault)

> [!warning] Reading this before you start saves confusion
> 1. `$$` block math swallows text on the *same line* after it (bug #6) — always put `$$` on its own line.
> 2. Spaced inline math like `$ x $` may fail to render.
> 3. `==highlight==` needs no space after the opening `==`; a space breaks it.
> 4. External links are **dead clicks in the preview** (sandbox) — but they work in exported HTML/PDF.
> 5. Some SVG attributes (filter, opacity, text-anchor) get stripped by the allowed-attribute list.
> 6. A Mermaid chart type that fails = your bundled Mermaid version doesn't ship it.

*Now break it for real — happy hunting!*
