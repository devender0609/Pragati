# Class 12 Chapter 5 (Continuity and Differentiability): architecture planning note

Checkpoint 132 (v0.84.0-c12.24) wrote the first version; **checkpoint 133 (v0.84.0-c12.25) refines it.**
**Planning only.** Nothing here is implemented: no expression type, no evaluator, no AST, no CTY artifact. Chapter 5
authoring has not begun and needs a separate owner authorization (§9). The owner-selected direction stays a HYBRID:
a small shared typed expression core plus domain-specific models — not a universal computer algebra system.

## 1. What exists today (inspected at checkpoint 133)

| Module | What it gives a calculus pilot | Limitation that matters |
|---|---|---|
| `relationsFunctions.ts` (`RealFunctionContract`) | One function interface: `inDomain(x)`, `evaluate(x)` and descriptions, used by Class 11 limits and derivatives and by Class 12 Chapter 1 | Both are **floating-point** functions of a `number`. Good for drawing and sampling; never evidence for an exact value, limit or continuity verdict. |
| `limits.ts` (Class 11, c11.17) | Limits as **tagged states** (never NaN), left/right separation, holes kept, approach tables, `cancellingCase` (a removable hole with its cancelled form) | Limits are found from **numerical approach sequences** (`DISPLAY_OFFSETS` 0.1, 0.01, 0.001). Fine for Class 11's "observe" framing; not a proof, and not exact. `directSubstitutionValid` is a float predicate. |
| `derivative.ts` (Class 11) | Derivative at a point vs derivative function kept apart; `not_differentiable` with a reason; rule objects (power, sum, product, quotient, a restricted chain rule) that check themselves against first principles | `derivativeAt` is numeric (limiting secant slope); rules are float functions with named excluded points, not transformations of an expression. |
| `polynomial.ts` (Class 10) | One polynomial object with **exact integer coefficients**; zeroes accepted only when p(r) is exactly 0 | Integer coefficients only; no rational functions; no piece structure. |
| `inverseTrig.ts` (Class 12 Ch. 2) | Exact principal-value domains and ranges; exact angles as multiples of π | Values at exact angles only; no derivative semantics. |
| `exactRational.ts` | The bounded public exact rational (safe-integer parts, never rounds) | Bounded: an intermediate that does not fit is refused. |
| `determinant.ts` (BigQ, private) | Unbounded exact rational arithmetic with a single checked exit (`out()`) | Private to determinants; duplicated arithmetic (EXACT_ARITHMETIC_DEBT_REGISTER §9). |
| `exactProvenance.ts` | Per-object "approximate" marker that exact operations refuse | Lost by field copy or JSON round trip (stated limitation, not solved). |

So: the project already separates *value at a point* from *limit near a point* and keeps nonexistence as a named
state — those principles carry forward. What does not exist is any **exact** reasoning about a function near a point.

## 2. Separate capabilities, not one "math engine"

The c12.24 note proposed "a small expression type". Checkpoint 133 splits what that would have bundled; each capability
has its own contract and its own oracle, and a pilot builds only the ones it needs.

| Capability | Question it answers | Must never |
|---|---|---|
| **Represent** | What is the function (a tree of allowed node kinds, one bound variable)? | depend on a display string for meaning |
| **Domain check** | Is x = c in the domain? Where is the function defined (exact interval union)? | widen the domain after a simplification |
| **Transform** | Rewrite (cancel a common factor, differentiate by a rule) | drop the restriction the original carried (x ≠ c after cancelling (x − c)) |
| **Evaluate exactly** | f(c) as an exact value when c is in the domain | turn an unsupported evaluation into "undefined" |
| **Evaluate approximately** | a float for drawing and approach tables | be used as evidence for a verdict |
| **Format** | the student-facing text, piecewise braces, open/filled points | be parsed back to recover meaning |
| **Prove / decide** | continuity at c, differentiability at c, a one-sided limit | rest on sampled closeness |

## 3. Result states (design candidates, not a final schema)

A verdict or value function returns one of these, and a student-facing message is written from the state, never from a
float that happens to be unusable:

- `EXACT_VALUE` — a rational (or an exact angle multiple of π) that fits the stored format.
- `EXACT_SYMBOLIC_VALUE` — exact but not a rational (for example √2, π/4, e, log 2): kept symbolically, not rounded.
- `UNDEFINED` — c is genuinely outside the domain (mathematical fact, with the reason: zero denominator, log of a non-positive number …).
- `LIMIT_DOES_NOT_EXIST` — the one-sided limits differ, or one side oscillates.
- `INFINITE_LIMIT` — tends to +∞ or −∞ (a named state, not a number).
- `UNSUPPORTED_REASONING` — the implementation cannot decide this case (an expression outside the pilot's forms). Never reported as "undefined" or "discontinuous".
- `APPROXIMATE_OBSERVATION` — values from an approach table or a graph: shown as observation, never as the verdict.
- `REPRESENTATION_LIMIT` — exists exactly but cannot be stored or displayed (the Chapter 4 lesson: an output limit is not a mathematical verdict).

## 4. Exact domain and limit reasoning: the contract the pilot needs

- **Polynomial pieces.** Continuous everywhere; a one-sided limit at c equals the piece's exact value at c. This is the
  only place direct substitution is used without further argument.
- **Rational functions p/q.** Direct substitution is valid only when q(c) ≠ 0 (decided exactly). If q(c) = 0 and p(c) ≠ 0
  the result is `INFINITE_LIMIT` (sign per side) or `LIMIT_DOES_NOT_EXIST`; if p(c) = q(c) = 0, cancel the common factor
  (x − c) **exactly** (polynomial division over the rationals), keep `x ≠ c` as a restriction of the original, and
  substitute into the cancelled form for the limit only. The function stays undefined at c (a removable discontinuity
  is a property of the original function, not of the cancelled one).
- **|x| and [x] (greatest integer).** Handled as **pieces**: |x| = −x for x < 0 and x for x ≥ 0; [x] = k on [k, k + 1).
  Their break points are explicit, so one-sided limits come from the adjacent piece, exactly.
- **Piecewise definitions.** Ordered pieces with exact interval conditions; the model checks that conditions are
  disjoint and cover the stated domain, finds the piece containing c (value) and the pieces adjacent on each side
  (one-sided limits). A break point where two conditions meet is decided by which condition contains it.
- **Continuity verdicts** (with evidence, like `classifySystem`): c not in the domain → "the question does not apply"
  (the CTY-01 record's restriction: c must be in the domain; this is not "discontinuous"); interior point → left limit,
  right limit and value all exist and are equal; endpoint of a closed domain → only the one-sided limit from inside is
  required; otherwise `DISCONTINUOUS` with which condition failed; anything outside the supported forms →
  `UNSUPPORTED_REASONING`.
- **One-sided derivatives at a break point.** The left and right difference-quotient limits computed exactly from the
  adjacent pieces' formulas (a polynomial piece's quotient cancels exactly); differentiable iff both exist and agree.
  The |x| counterexample (continuous, not differentiable at 0) must come out of the model, not out of prose. ERR-21
  (printed left/right inversion at endpoints) is authored from the corrected mathematics.
- **Not proofs:** approach tables and graphs illustrate; they are `APPROXIMATE_OBSERVATION`. Sampled closeness never
  decides continuity.

**Smallest capability set for the pilot:** exact rational arithmetic (unbounded internally, bounded at the output —
reuse the BigQ approach by extracting ONE internal module, used by determinant.ts and the pilot); polynomials with
rational coefficients (extend `polynomial.ts` or wrap it); rational functions with exact common-factor cancellation;
|x| and [x] expressed as pieces; a piecewise type; exact one-sided limits and one-sided derivatives for those forms;
a continuity/differentiability verdict with evidence. **Not** needed for the pilot: trigonometric limits, eˣ/log,
general composition, the chain rule, implicit or parametric differentiation, general limit solving.

## 5. Proposed first pilot: C12-CTY-01, C12-CTY-02, C12-CTY-03

Read from the ten canonical records (CLASS12_DECOMPOSITION.json). CTY-01 to CTY-03 are `SEMANTIC_CHECKING`; CTY-04 to
CTY-10 are `SYMBOLIC_TRANSFORMATION` and need a transformation engine the pilot should first justify.

| Unit | Objective (record) | CBSE | Prerequisites | Safeguards |
|---|---|---|---|---|
| CTY-01 | continuity at a point from left limit, right limit and value, incl. piecewise | III.1#01.a–b | C11-LIM-02, C11-LIM-03 (required); C11-RF-04 (helpful) | ERR-19 (redraw Fig 5.3, folio 109) and ERR-20 (the printed figure on folio 110): printed figure errors — redraw from the model, never reuse the printed figure; required representations Fig 5.1, 5.2 |
| CTY-02 | where a function is continuous; algebra of continuous functions; composites | III.1#01.c–e | CTY-01, C12-REL-05 | f/g needs g ≠ 0; "discontinuous" never claimed outside the domain |
| CTY-03 | differentiability from one-sided derivatives; differentiable ⇒ continuous, not conversely | III.1#02.a–b | C11-LIM-05, CTY-01 | ERR-21; endpoint derivatives are one-sided |

What the pilot tests: the limited expression forms (§4), piecewise functions, exact one-sided limits, continuity at a
point, the algebra of continuous functions (CTY-02 states the results; the model checks the examples, it does not
prove the theorems), differentiability and its relation to continuity, exact one-sided derivatives, graphs with open
and filled points drawn from the model, and domain-aware feedback ("x = 0 is not in the domain" is different from
"f is discontinuous at 0").

- **Reusable as is:** `RealFunctionContract` for drawing; the tagged-state discipline of `limits.ts`/`derivative.ts`;
  `exactRational.ts` for outputs; `exactProvenance.ts`; the representation-contract and browser-walker infrastructure.
- **Extensions:** `polynomial.ts` to rational coefficients (or a thin exact wrapper); an exact counterpart of
  `cancellingCase`; one internal unbounded rational extracted from determinant.ts' BigQ.
- **Genuinely new:** the piecewise type; the exact one-sided limit / derivative for the §4 forms; the continuity and
  differentiability verdicts with evidence; a graph family with open/filled endpoints.
- **Explicitly unsupported in the pilot (UNSUPPORTED_REASONING):** sin, cos, tan and their inverses inside limits,
  eˣ and log, nested composition beyond a polynomial of a piece, infinite limits other than the rational-function
  case, limits at ±∞, any CTY-04+ transformation.
- **Oracles:** independent BigInt rational evaluation of each piece; exact polynomial division checked by
  multiplication; one-sided limits checked against an independent symbolic computation in the test (not the
  production helpers); verdicts cross-checked against hand-derived NCERT-style fixtures (|x|, [x] at integers,
  removable holes, a jump, an endpoint case). Approach tables may be shown but are never the oracle.
- **Representations:** piecewise brace notation (PIECEWISE_BRACE), greatest-integer brackets that are not matrix
  brackets (GREATEST_INTEGER_BRACKET), limit subscripts (LIMIT_SUBSCRIPT), prime notation; graphs whose open and
  filled points are read from the model; 320 px responsive checks; new browser negative controls (a filled point where
  the function is undefined, a missing open point, a wrong piece drawn).
- **Granularity risks:** CTY-01 is HIGH conceptual demand with eight source figures — a split into two complementary
  artifacts (definition/one-sided limits vs piecewise examples) may be justified as DET-05 was; CTY-02 and CTY-03 are
  the first chance to test **multiple-unit-to-one-artifact** (not yet validated), but only if the evidence supports it.
  C12-Q4 stays OPEN.
- **Prior-grade compatibility tests:** Class 11 limits and derivative lessons (C11-LIM-*) keep their fingerprints and
  their numerical "observe" framing; `limits.ts` and `derivative.ts` are not rewritten — the pilot adds exact
  counterparts beside them; Class 11 review packets and lifecycle counts unchanged.

## 6. Later (CTY-04 to CTY-10), not now

Chain rule, implicit, inverse-trigonometric, exponential/logarithmic, logarithmic and parametric differentiation and
second derivatives need **transformation** of an expression with displayed steps, domain propagation through
composition (log x needs x > 0; u(x)^v(x) needs u > 0; dx/dt ≠ 0) and exact symbolic values (√, π, e, log). Their
design should follow the pilot's evidence, not anticipate it.

## 7. Safeguards carried forward

- Exact values never silently become rounded values; floats are for drawing and approach tables only.
- Approximate evidence is never a proof; a table or a picture is an observation.
- Domain restrictions survive every transformation; simplification never widens a domain.
- Meaning never depends on a display string.
- Unsupported evaluation is never reported as mathematical invalidity (undefined, discontinuous, nonexistent).
- The internal computation may differ from the taught method; the lesson teaches the required one.
- Representation correctness is verified separately from the model (Chapter 4: a correct matrix under a misleading
  label, and correct brackets that looked like boxes, were both found only by reading the rendered page).
- Removed syllabus content (for example Rolle's and the mean value theorem if absent from the current scope) is not
  restored because infrastructure could support it.

## 8. Checkpoint 132 (c12.24) version of this note

Superseded by §1–§7; its table and recommended order are kept in substance in §1, §4 and §5.

## 9. Owner authorization the next checkpoint would need (proposed wording)

> `OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT` — Learn authoring of exactly C12-CTY-01, C12-CTY-02 and C12-CTY-03, with
> the minimum exact infrastructure they require: an internal unbounded exact rational shared with determinant.ts;
> rational-coefficient polynomials and rational functions with exact common-factor cancellation; a piecewise function
> type including |x| and the greatest-integer function as pieces; exact one-sided limits and one-sided derivatives for
> those forms; continuity and differentiability verdicts with evidence and explicit unsupported states; a graph family
> with open and filled points; local mathematical, instructional, browser and build verification. Not authorized:
> CTY-04 to CTY-10, trigonometric/exponential/logarithmic limits, general symbolic transformation or a universal CAS,
> rewriting the Class 11 limits or derivative models, human-review approval, publication, deployment.
