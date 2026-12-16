# Calculus pilot hardening — architecture and limitations (checkpoint 135, v0.84.0-c12.27)

Authorized by `OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING` (policy C12-Q19). No unit is authored here, and
nothing from CTY-04 onwards is implemented.

## 1. Defects reproduced against unmodified c12.26

Each defect was run against the c12.26 code before any change. The probe source is in
`tools/class12/c1227DefectProbes.ts.txt`. Results, including cases that were checked and found correct, are in
`qa-results/c12_27-calculus/DEFECT_REPRODUCTION_c12_26.json`.

| ID | Defect | Observed in c12.26 |
|---|---|---|
| D135-01 | Composition with a constant outer function loses the inner domain. | `5 ∘ 1/x` gave the expression `5`, a value of 5 at 0, and CONTINUOUS at 0. |
| D135-02 | A nowhere-defined nested quotient got a finite limit. | `1/(1/(x − x))` had limit 0 everywhere and `continuityOnDomain` true. |
| D135-03 | Cancellation reported a single `excluded` point. | A surviving restriction at 2 was carried only inside the rule's text. |
| D135-04 | Intermediates were stored in the bounded Rational. | `(M·2) − (M·2)` gave REPRESENTATION_LIMIT, although the value is 0. |
| D135-05 | There were no degree or work budgets. | A degree-12⁴ expansion took about 40 s; 5,000 pieces took about 10 s. |
| D135-06 | Sparse piece arrays were not handled. | A raw TypeError. |
| D135-07 | Caller-owned objects were retained. | Mutating them later changed a validated function's value (2 → 101) and its domain. |
| D135-08 | Exported functions accepted unvalidated objects. | A raw TypeError, `null` or `undefined` was returned instead of a typed error. |
| D135-09 | A fraction in a denominator was not bracketed. | `x/(1/2)` was displayed as `x/1/2`. |

Cases checked and found correct in c12.26 were kept unchanged. They include:
- fixtures A, C, D and E of brief §5;
- ⌊−1/2⌋ = −1 and ⌊−3/2⌋ = −2;
- composition through an outer restriction;
- a value off the line (x for x ≠ 0 with f(0) = 1);
- |·| of a nowhere-defined quantity;
- a greatest integer of an unbounded quantity.

## 2. Selected architecture (smallest reliable change)

**A typed `given` node for composition requirements.** `given(value, requires)` is defined exactly where both parts
are defined.
- `compose(g, f)` substitutes f into g. When g does not mention its variable, it returns `given(g, f)`.
- The domain `{x ∈ Dom f : f(x) ∈ Dom g}` is therefore part of the structure. It no longer depends on f's text happening
  to survive.
- The formatter writes the requirement out, for example "5, where 1/x is defined".

**Strict evaluation.** Every subexpression is evaluated:
- 0·(1/x) is undefined at 0;
- a power evaluates its base even for exponent 0;
- a `given` evaluates its requirement first.

Conventions:
- A power is defined where its base is.
- 0⁰ = 1 (the polynomial convention), and it is never used to widen a domain.

**An explicit domain-condition contract in rational conversion.** `toRat` returns p/q together with `z`, the
restriction polynomials: the value of every denominator met, at any depth, including inside composition requirements.
- The expression is defined exactly where every z is non-zero.
- It is nowhere defined when some z is the zero polynomial.
- Limits, local signs, exclusion lists, cancellation and whole-domain reports all consult z.
- Side resolution keeps each resolved argument's domain: |a| ≡ 0 becomes `given(0, a)`.

**Four separate mathematical objects:**
1. the polynomial pair used for local algebra;
2. the original domain (z);
3. the same function rewritten (`cancelCommonFactor().restricted`, with a gap at every original exclusion);
4. a new function (`simplifiedRule`), never presented as the same one.

The c12.26 `excluded` field is replaced by:
- `cancelledAt`: the point whose factor was removed;
- `originalExclusions`: complete and exact.

**Exact arithmetic.**
- Evaluation and polynomial algebra use private BigInt fractions.
- Only final values are converted to the shared Rational.
- A final value that does not fit is REPRESENTATION_LIMIT. Work over budget is RESOURCE_LIMIT, or UNSUPPORTED with
  code RESOURCE_LIMIT.
- Nothing is rounded.
- No other arithmetic module was migrated.

**Budgets** (`CALCULUS_BUDGETS`), checked before allocation:

| Budget | Limit |
|---|---|
| Exact numerator or denominator | 4,096 bits |
| Polynomial degree | 96 |
| Coefficient operations per public call | 2,000,000 |
| Rational-root candidates | 20,000 |
| Enumerated constant or leading coefficient | 10⁹ |
| Pieces | 64 |

The expression limits are unchanged: depth 24, 200 nodes, exponent ≤ 12. A valid expression over budget is never
called invalid.

**Ownership.**
- The builders are construction helpers only.
- The validation boundaries are `fn`, `compose`, `combine`, `piecewise`, and every exported function that receives an
  expression or a function (`evaluateExpr`, `approximateExpr`, `formatExpr`, `floorRational`, `assertFunction`,
  `asRealFunctionContract`, `valueAt`, the limit, continuity and derivative functions, `algebraCertificate`,
  `excludedPointsIn`, `cancelCommonFactor`, `contains`, `pieceAt`, `ruleOnSide`).
- Each boundary validates at run time and works on a deep, frozen snapshot it owns. Piece arrays are read by index.
- Caller objects are never frozen as a side effect, and returned records are deeply frozen (test O2).

**Exclusion lists that know when they are incomplete.** `excludedPointsIn` returns `null` (it does not claim
completeness) when:
- the rule is nowhere defined;
- a denominator's zeros cannot be listed (a greatest integer, or a modulus inside a sum);
- a budget is reached;
- an IRRATIONAL exclusion lies in the interval. These are counted exactly with Sturm's theorem on the square-free
  part, after every rational root is removed.

The graph builder refuses such rules rather than drawing a joined curve. Lesson code no longer defaults a `null` list
to empty.

**Whole-domain evidence.**
- `continuityOnDomain` reports `domain`: EMPTY, NONEMPTY or UNKNOWN.
- It also reports `discontinuityEvidence`:
  - COMPLETE: every interior is certified and every boundary decided, so the list is all the discontinuities;
  - PARTIAL: only the points found are listed.
- An empty domain is never reported as "continuous on its domain".

**Isolated points.** `differentiabilityAt` returns NOT_DIFFERENTIABLE (ISOLATED_POINT). Continuity there, by
convention, never yields a derivative.

## 3. Limitations that remain

- There is no general symbolic simplification, no general discontinuity solving, and no limits at ±∞.
- Roots, trigonometric, exponential and logarithmic functions are not supported.
- Graphs and cancellation support rational exclusions only. Irrational ones are refused, not approximated.
- A global domain is described exactly only for rational expressions, compositions of them, and |·| of a product or
  quotient. A domain involving a greatest integer in a denominator is UNKNOWN, but evaluation at a point still
  enforces it.
- Arithmetic consolidation is incomplete. The determinant module keeps its private BigQ, and the Class 11 limits and
  derivative models still use floats (not used as evidence here, and not migrated).
- The budgets are implementation limits. They may need tuning when CTY-04 onwards introduces new operators.
