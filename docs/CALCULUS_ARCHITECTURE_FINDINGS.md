# Calculus architecture findings ledger (checkpoint 134, v0.84.0-c12.26)

Recorded while building the CTY-01 to CTY-03 pilot. **Nothing here is implemented.** C12-CTY-04 to C12-CTY-10 are not
authorized; these entries say what each would need, so a later checkpoint starts from evidence rather than guesses.
Machine-readable copy: `qa-results/c12_26-calculus/ARCHITECTURE_FINDINGS.json`.

## A. What the pilot established (reusable as is)

| ID | Finding |
|---|---|
| AF-01 | A typed expression tree with explicit variable binding, validation and resource limits (`calculusExpression.ts`) is enough for polynomial, rational, modulus and greatest-integer rules. Exact evaluation returns EXACT_VALUE, UNDEFINED or REPRESENTATION_LIMIT; nothing is rounded. |
| AF-02 | Exact one-sided limits by *side resolution* (|e| → ±e from e's local sign, [e] → a constant), then rational-function limits with exact (x − c) cancellation, cover every limit the pilot needed. It is not a CAS: anything outside these forms is UNSUPPORTED. |
| AF-03 | Domain preservation must be structural: `cancelCommonFactor` returns a piecewise function with a gap, never a bare simplified rule. The graph family draws that gap as an open circle. |
| AF-04 | One-sided derivatives are limits of a difference quotient built from the **actual** f(c). Theorem 3 is asserted on every differentiable result (a violation throws), which caught no defect but guards future rules. |
| AF-05 | The continuity graph is derived from the model: filled iff f(x) = y, open only at a one-sided limit, branches cut at every break. Floats appear only in drawing samples. The independent `graphAgainstModel` check and the browser walker re-derive these properties from what is drawn. |

## B. What CTY-04 to CTY-10 would need (not built)

| Unit | Source | Need | Notes |
|---|---|---|---|
| C12-CTY-04 chain rule | §5.3.1 (ERR-23) | trigonometric nodes (sin, cos, tan with domains), a symbolic derivative operator with the chain rule, and an oracle independent of it | a derivative *operator* is new: the pilot only takes limits of quotients at a point |
| C12-CTY-05 implicit | §5.3.2 | equations in two variables, dy/dx as an unknown solved linearly; the domain of the implicit relation | the expression core has one bound variable; a second must be added deliberately |
| C12-CTY-06 inverse trig derivatives | §5.3.3 (ERR-22, ERR-23) | inverse-trig nodes reusing `inverseTrig.ts` principal branches; square roots with domains | roots are UNSUPPORTED today; ERR-22's printed glyph must not reach the model |
| C12-CTY-07 exp and log | §5.4 (ERR-01) | e^x and log x nodes; exact values only where they exist (log 1, e^0), otherwise exact symbolic forms | rational arithmetic cannot represent e or log 2: a symbolic constant layer is needed, not floats |
| C12-CTY-08 log differentiation | §5.5 | variable exponents (f(x)^g(x)) with positivity domains | depends on CTY-07 |
| C12-CTY-09 parametric | §5.6 | two functions of a parameter; dy/dx = (dy/dt)/(dx/dt) with dx/dt ≠ 0 | depends on the derivative operator of CTY-04 |
| C12-CTY-10 second derivatives | §5.7 | applying the derivative operator twice, with domains carried | depends on CTY-04 |

## C. Debts and limits found

| ID | Finding |
|---|---|
| AF-D1 | The Class 11 `limits.ts` and `derivative.ts` still decide limits from float offsets. They were not changed (not authorized); the pilot did not use them for evidence. |
| AF-D2 | Two exact-rational implementations remain (the bounded public core used here, and the determinant module's private BigQ). The pilot needed no BigQ value. |
| AF-D3 | Limits at ±∞, roots and every transcendental function are UNSUPPORTED. The pilot states the trigonometric continuity results of §5.2.1 without computing them. |
| AF-D4 | The all-family browser presence harness had not listed the Chapter 4 families at c12.24/c12.25. They were added at c12.26 together with the Chapter 5 family. |
| AF-D5 | The continuity graph cannot draw a greatest integer of anything but the bare variable (the builder refuses it rather than guess jump points). |
