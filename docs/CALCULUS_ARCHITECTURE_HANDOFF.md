# Class 12 Chapter 5 (Continuity and Differentiability): architecture planning note

Checkpoint 132 (v0.84.0-c12.24). **Planning only.** Nothing here is implemented, no general expression AST was introduced, and Chapter 5 authoring has not begun. It needs a separate owner authorization.

## 1. What the first calculus pilot genuinely needs

The canonical units C12-CTY-01 … C12-CTY-10 are classified (CLASS12_DECOMPOSITION.json) as `SEMANTIC_CHECKING` (CTY-01 to CTY-03: continuity, algebra of continuous functions, differentiability) and `SYMBOLIC_TRANSFORMATION` (CTY-04 to CTY-10: chain rule, implicit, inverse-trigonometric, exponential/logarithmic, logarithmic and parametric differentiation, second derivatives), all implementation class B (an existing model must be extended).

| Need | Why | Exists today | Gap |
|---|---|---|---|
| Mathematical expressions | Every CTY unit states functions by formulas; CTY-04+ transform them. | `relationsFunctions.ts` (`RealFunctionContract`: `inDomain`, `evaluate` as float functions, plus descriptions); `polynomial.ts` (exact rational polynomials); `derivative.ts` (named rule objects for polynomial and trig families). | No expression representation that can be both evaluated exactly and transformed. A deliberately small, closed expression type (sums, products, quotients, powers with integer/rational exponents, sin/cos/tan, their inverses, exp, log, composition) is the minimum; a general CAS is not. |
| Variable binding | f(x), f(g(x)), y defined implicitly, x = f(t), y = g(t). | Single-variable float functions only. | One bound variable per expression, plus an explicit parameter for parametric pairs; implicit relations as F(x, y) = 0 with y′ solved by a rule, not by search. |
| Domain restrictions | Continuity and differentiability are judged ON a domain; log, √, inverse-trig and quotients restrict it. | `inDomain` predicates (float); `inverseTrig.ts` exact-angle domains; `limits.ts` keeps holes. | Exact interval/union domains (endpoints rational or exact-angle), attached to each expression and propagated through composition. |
| Limits | Continuity at a point compares left limit, right limit and value. | `limits.ts`: one-sided and two-sided limits as tagged states (never NaN), holes preserved; numerical approach tables. | Limits there are numerical (approach sequences). CTY-01 needs exact left/right limits for the source's families (polynomial pieces, |x|, greatest-integer, rational functions with removable holes); for those, exact evaluation of a piece at the point is a sufficient, honest method. |
| Piecewise functions | Most CTY-01/03 examples are piecewise. | None as a model. | A piecewise type: ordered pieces with exact interval conditions, each an expression; value, one-sided limits and one-sided derivatives at a break point decided exactly. |
| Continuity | At a point, on an interval; sums/products/quotients/compositions. | Only via numerical limits. | `continuityAt` returning a reasoned verdict (left limit, right limit, value, agreement) — evidence, like `classifySystem`. |
| Derivative semantics | Derivative at a point versus derivative function; one-sided derivatives at corners; rules. | `derivative.ts` separates the two and refuses outside its families; no chain rule (C11-LIM-FO11 was formative). | A rule engine over the small expression type, emitting the steps a lesson displays; differentiability at a break point as equal one-sided derivatives. |

## 2. Recommended order (for a future owner decision)

1. The closed expression type with exact evaluation at rational and exact-angle points, and exact domains — no transformation yet.
2. Piecewise functions and exact one-sided limits/derivatives at break points: enough for CTY-01 to CTY-03.
3. The derivative rules as transformations of that type (chain, product, quotient, inverse-trig, exp/log), with displayed steps: CTY-04 onwards.

## 3. Constraints to carry forward

- No floating-point value may become an "exact" limit, continuity verdict or derivative (the provenance rules of `exactProvenance.ts` apply).
- Removed syllabus content (e.g. Rolle’s and the mean value theorem, if absent from the current edition) is not restored because infrastructure could support it; check the current CBSE topic scope first.
- A computational method may differ from the taught method; lessons must still teach the required one.
- Determinants (Chapter 4) are not needed by Chapter 5.
