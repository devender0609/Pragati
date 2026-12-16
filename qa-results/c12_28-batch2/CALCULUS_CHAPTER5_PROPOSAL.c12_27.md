# Chapter 5 continuation proposal — C12-CTY-04 to C12-CTY-10 (checkpoint 135, c12.27)

**Status: PROPOSAL ONLY. Nothing in this document is implemented or authorized.** Checkpoint 135 authorizes hardening
of CTY-01..03 only (`OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING`, `authorizedUnits: []`). No symbolic
differentiation programme has been started. Granularity question C12-Q4 stays OPEN: the unit boundaries below are the
existing decomposition's (`CLASS12_DECOMPOSITION.json`), not a new proposal of granularity.

## 1. The seven remaining units (brief §42)

| Unit | NCERT | Title | CBSE requirements | Needs from the model |
|---|---|---|---|---|
| CTY-04 | 5.3.1 | Chain rule | III.1#03.a, #03.b | composites with domain (done: `given`), derivative of a composite |
| CTY-05 | 5.3.2 | Implicit differentiation | III.1#05.a | relations F(x, y) = 0; where dy/dx exists (∂F/∂y ≠ 0) |
| CTY-06 | 5.3.3 | Derivatives of inverse trigonometric functions | III.1#04.a, #04.b | sin⁻¹, cos⁻¹, tan⁻¹ with **open** domains of differentiability |
| CTY-07 | 5.4 | Exponential and logarithmic functions | III.1#06.a–c, #07.a–b | eˣ, log x (x > 0) |
| CTY-08 | 5.5 | Logarithmic differentiation | III.1#08.a, #08.b | u(x)^v(x) with u(x) > 0 |
| CTY-09 | 5.6 | Parametric derivatives | III.1#09.a | (dy/dt)/(dx/dt) where dx/dt ≠ 0 |
| CTY-10 | 5.7 | Second-order derivatives | III.1#10.a | derivative of a derivative, implicit and parametric |

## 2. Dependencies (brief §43)

```
CTY-03 ──► CTY-04 ──► CTY-05 ──► CTY-06   (also needs ITF, Chapter 2 — authored)
              │          │
              │          └──────► CTY-08 ◄── CTY-07 ◄── CTY-04
              ├──► CTY-09
              └──► CTY-10 ◄── CTY-05, CTY-09
```

- CTY-04 needs CTY-03 (derivative as a limit) and REL-05 (composition, authored). Class 11 supplies the derivatives of
  polynomials, sin and cos by first principles (`ncert_kemh1_s12_5_first_principles_lesson`).
- CTY-05 differentiates y as an inner function: it is the chain rule applied to y(x), so it follows CTY-04.
- CTY-06 is derived in NCERT by implicit differentiation of sin y = x: it follows CTY-05 and the inverse-trig chapter.
- CTY-07 needs the chain rule for e^{g(x)} and log g(x); CTY-08 needs CTY-07 and CTY-05.
- CTY-09 needs only CTY-04; CTY-10 is taught with implicit and parametric cases, so it comes last.

**Teaching order:** 04 → 05 → 09 → 06 → 07 → 08 → 10 (09 is moved early because it depends only on 04; it gives a
lesson that exercises the chain rule before the transcendental functions arrive).

## 3. Domain safeguards every future derivative must keep (brief §44)

These are the c12.27 defects generalized; each is a rule for the future derivative layer, with the existing guard that
would extend to it.

1. **A derivative is stated with its domain of differentiability, never as a bare formula.** d/dx sin⁻¹x = 1/√(1 − x²)
   holds on (−1, 1), not [−1, 1]; d/dx log x = 1/x on x > 0, not on x ≠ 0; d/dx |x| = x/|x| on x ≠ 0. The c12.27
   rule that simplification keeps the original exclusions (`cancelCommonFactor.restricted`) extends: a derivative's
   domain is a subset of the function's domain, intersected with the points where every rule used applies.
2. **The chain rule needs the inner function differentiable at c and the outer differentiable at g(c).** The D135-01
   fix (`compose` keeps the inner domain with `given`) extends: f′(g(x))·g′(x) must keep `requires: g` and the outer
   rule's own restriction at g(x). A future test: d/dx √(x²) at 0 must not be reported as 0 by "simplifying" to |x|.
3. **Implicit dy/dx exists only where ∂F/∂y ≠ 0**, and the relation must define y as a function near the point. The
   lesson must say where the formula fails (x² + y² = 1 at (±1, 0)), not divide by zero silently.
4. **Parametric dy/dx = (dy/dt)/(dx/dt) only where dx/dt ≠ 0**; a point where both vanish is not decided by the
   quotient (cusp of x = t², y = t³ at t = 0).
5. **u(x)^v(x) by logarithms only where u(x) > 0**; the domain of the original may be larger (taking logs of y = x² would
   wrongly exclude x ≤ 0), and the lesson must not shrink or enlarge it.
6. **Second derivatives are taken on the domain of the first.** y″ is not asserted where y′ fails to exist.
7. **Unsupported is never invalid.** Where the exact model cannot decide (transcendental values), the result is
   `UNSUPPORTED` with a code, and the lesson's claim is verified by hand and recorded as such — as CTY-02's
   trigonometric paragraph is at c12.27.
8. **No sampling as proof.** Graphs of derivatives (slope fields, tangent lines) remain illustrations checked by
   `verifyContinuityGraph`-style verifiers; a verdict never rests on a picture.

## 4. Architecture options (not implemented)

| Option | What it is | Exact? | Cost | Recommendation |
|---|---|---|---|---|
| A | Derivative **checker** for rational expressions: given a claimed derivative and its domain, verify it equals the exact limit of the difference quotient at the lesson's points, and that the domain matches (`excludedPointsIn` on both) | yes, for rational functions with abs/floor | small; reuses `toRat`, `ratLimit` | **recommended for CTY-04/05/09/10** |
| B | Symbolic differentiator (rules engine) for the rational fragment | yes | medium; risks becoming a CAS (forbidden) | not recommended |
| C | Transcendental nodes (sin, cos, exp, log, inverse trig) with interval-arithmetic evaluation | no — enclosures only | large | defer; for CTY-06..08 use hand verification recorded per claim, as CTY-02 does now |

Option A keeps the model a **checker of authored mathematics**, not a generator of it, which is the stance every
checkpoint since c12.16 has taken.

## 5. Next-batch recommendation

**Recommended next authorization: CTY-04 (chain rule) with CTY-09 (parametric) — two units, rational examples
checked by Option A, trigonometric composites verified by hand.**

- Both depend only on CTY-03 (done) and Class 11 derivatives; neither needs logarithms or inverse trigonometry.
- Both exercise the domain safeguards 2 and 4 directly, which are the c12.27 defects' natural successors.
- CTY-05 (implicit) would be the following batch; it needs safeguard 3, which is better designed after the chain-rule
  checker exists.
- CTY-06, 07, 08 should wait for a decision on Option C (or explicit owner acceptance of hand verification for
  transcendental claims).

This recommendation does not change any count. Granularity question C12-Q4 stays OPEN.
