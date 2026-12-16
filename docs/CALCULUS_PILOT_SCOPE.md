# Calculus pilot (checkpoint 134, v0.84.0-c12.26): confirmed scope and infrastructure audit

Authorization: `OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT` (policy C12-Q18) — exactly C12-CTY-01, C12-CTY-02, C12-CTY-03.
Read from the hardened records before code: `CLASS12_DECOMPOSITION.json`, `CLASS12_ATOMIC_AUDIT.json`, the folio readings
`inspection/readings/ch05.json` (pages 1–17), `CLASS12_ERRATA_UNIT_SAFEGUARDS.json`, `CLASS12_AUTHORING_QUEUE.json`
(positions 26–28, NOT_STARTED), `CLASS12_PREREQUISITE_GRAPH.json`, `docs/CALCULUS_ARCHITECTURE_HANDOFF.md`.

## 1. Confirmed scope

| | C12-CTY-01 | C12-CTY-02 | C12-CTY-03 |
|---|---|---|---|
| Title | Continuity at a point | Continuous functions; algebra and composition of continuous functions | Differentiability and its relation to continuity |
| Objective (record) | Decide whether a function is continuous at a point by comparing the left-hand limit, right-hand limit and value, including piecewise functions | Decide where a function is continuous on its domain, using the algebra of continuous functions and the continuity of composites | Decide differentiability at a point from one-sided derivatives and explain that differentiability implies continuity but not conversely |
| Source | §5.2 (primary); §5.1 as prerequisite recall | §5.2 with §5.2.1 (Theorems 1–2) | §5.3 (section-level part only) |
| CBSE | III.1#01.a (continuity at a point via limits), III.1#01.b (left and right hand limits) | III.1#01.c (continuous function on its domain), #01.d (algebra), #01.e (composite) | III.1#02.a (differentiability at a point), #02.b (differentiable ⇒ continuous; converse false) |
| Prerequisites | C11-LIM-02, C11-LIM-03 required; C11-RF-04 helpful | CTY-01, C12-REL-05 required | C11-LIM-05, CTY-01 required |
| Objects | continuity at c; one-sided limits | continuity on a set; f ± g, fg, f/g, g∘f | derivative as a limit; one-sided derivatives |
| Restriction | c must be in the domain | f/g needs g ≠ 0 | endpoint derivatives are one-sided |
| Safeguards | ERR-19 (Fig 5.3 point (−1/3, −3); signed negative ticks; the tick-sign question stays UNRESOLVED), ERR-20 (Fig 5.5 omits the isolated point (1, 0)) — printed figure errors, Pragati-proposed corrections | — | ERR-21 (printed endpoint wording inverts left/right derivatives) — printed mathematical error, Pragati-proposed correction |
| Required representations | Fig 5.1 (jump; filled (0,1), open (0,2)) and Fig 5.2 (removable; open (0,1), isolated filled (0,2)), or verified equivalents | none (Fig 5.6–5.8 optional) | none (L-5.3 optional) |

The owner's summary (continuity, algebra of continuous functions, introductory differentiability) matches the records.

**Scope decision — trigonometric functions.** §5.2.1 Examples 17–20 and Table 5.3 use sin, cos and tan, but no canonical
objective requires trigonometric functions: composites (III.1#01.e) are taught with polynomial, modulus and greatest-
integer functions (NCERT's own Example 20, |1 − x + |x||, is of this kind). No trigonometric node is built; the
teacher notes record the deferral. This is recorded for the hardening checkpoint and for human review.

## 2. Existing infrastructure

| Module | Decision | Why |
|---|---|---|
| `exactRational.ts` | **Reused unchanged** | every exact value; OUT_OF_SAFE_RANGE becomes REPRESENTATION_LIMIT |
| `exactProvenance.ts` | **Reused unchanged** | marked approximate constants and points are refused |
| `relationsFunctions.ts` (`RealFunctionContract`, `real_function_graph`) | **Adapted through a narrow interface** (`asRealFunctionContract`) | float interface kept for drawing/observation only; the graph family has no open/filled endpoints or isolated values, so it is NOT modified for Chapter 1's consumers — a separate continuity graph family is added |
| `limits.ts`, `derivative.ts` (Class 11) | **Reused unchanged, not extended** | limits there are decided from float offsets (to 1e-8): honest for Class 11's "observe" framing, not exact evidence; rewriting them is not authorized |
| `polynomial.ts` (Class 10) | **Not reused** | integer coefficients only, its own Number-based Rational, no division by (x − c); exact limits need rational coefficients and exact factor removal, so a small internal rational-coefficient algebra lives in `continuity.ts` |
| `inverseTrig.ts` | not needed | no trigonometric node in the pilot |
| determinant BigQ | **not migrated** | no reuse requirement established: pilot values fit the shared bounded core; a value that does not is REPRESENTATION_LIMIT |

## 3. What was built (Stage A)

- `calculusExpression.ts` — the shared core: typed nodes (const, var, + − × ÷, neg, integer powers 0–12, |·|, [·]),
  explicit variable binding, validation (unknown operators, missing operands, cycles, unbound/malformed variables,
  invalid exponents, non-exact/approximate constants, depth 24 and 200 nodes as implementation limits), exact
  evaluation (EXACT_VALUE / UNDEFINED / REPRESENTATION_LIMIT), float evaluation for drawing only, structural
  formatting, composition and the algebra of functions.
- `continuity.ts` — the domain model: piecewise functions (explicit conditions; overlaps refused even where rules
  agree; gaps stay outside the domain), exact one-sided and two-sided limits (FINITE / POSITIVE_INFINITY /
  NEGATIVE_INFINITY / DOES_NOT_EXIST / NOT_DEFINED_NEAR / UNSUPPORTED / REPRESENTATION_LIMIT), continuity at a point
  with the three requirements separated and the endpoint/isolated-point conventions, the algebra certificate (a
  sufficient condition only), continuity on a domain, one-sided derivatives from the actual f(c), differentiability
  with Theorem 3 asserted, and domain-preserving cancellation of (x − c).

## 4. Unsupported (reported as UNSUPPORTED, never as undefined or nonexistent)

Roots, trigonometric, exponential and logarithmic functions (not representable); limits at ±∞; a greatest integer of an
unbounded quantity; limits that are not of the rational/side-resolvable forms; L'Hôpital's rule; general simplification.
