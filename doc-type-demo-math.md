# The Pythagorean Theorem

A proof-first note with **numbered display equations** — the Math / Proofs
template adds rose theorem panels, italic statements, and auto-numbered
equations. Auto-detects as **Math**.

> **Theorem (Pythagoras).** In a right triangle with legs $a$, $b$ and
> hypotenuse $c$,

$$
a^2 + b^2 = c^2.
$$

**Proof.** Place the right triangle in the unit square four times, rotated
$90°$ around the center, leaving a central square of side $c$ tilted inside a
square of side $a+b$.

The outer square has area:

$$
(a + b)^2 = a^2 + 2ab + b^2.
$$

The four triangles each have area $\tfrac{1}{2}ab$, so their combined area is
$2ab$. The tilted central region is a square of side $c$, hence area $c^2$.
Subtracting the triangles from the outer square gives:

$$
c^2 = (a+b)^2 - 2ab = a^2 + b^2. \quad \blacksquare
$$

> **Lemma.** The Pythagorean relation is *equivalent* to the law of cosines:
> for any triangle with sides $a,b,c$ and included angle $\gamma$,

$$
c^2 = a^2 + b^2 - 2ab\cos\gamma.
$$

When $\gamma = 90°$, the cosine term vanishes and the law of cosines reduces
to the Pythagorean theorem — so the theorem is a special case.

> **Proof (of the lemma).** Drop an altitude of height $h$ from the vertex
> between $a$ and $b$. Decomposing $b$ into $b_1 + b_2$ along the base gives
> $h = b\sin\gamma$ and $b_2 = b\cos\gamma$. Then by Pythagoras applied to the
> smaller right triangles:

$$
c^2 = h^2 + (b_2)^2 = b^2\sin^2\gamma + (a - b\cos\gamma)^2.
$$

Expanding:

$$
c^2 = b^2\sin^2\gamma + a^2 - 2ab\cos\gamma + b^2\cos^2\gamma,
$$

and since $\sin^2\gamma + \cos^2\gamma = 1$ (the fundamental identity), the
$\sin^2/\cos^2$ pair collapses to $b^2$, leaving the law of cosines. ∎

## Corollaries

- The **distance formula** in the plane: $d = \sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$.
- A triangle with side lengths $3,4,5$ is right, since

$$
3^2 + 4^2 = 9 + 16 = 25 = 5^2.
$$

> [!note]
> Every proof above used *only* Pythagoras itself plus algebra — a classic
> example of **mutual dependence** between identities, so memorize the theorem
> and derive the rest on demand.
