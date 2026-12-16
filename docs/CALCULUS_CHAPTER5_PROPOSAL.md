# Chapter 5 continuation proposal — revised at checkpoint 136 (c12.28)

**Status.**
- C12-CTY-04 (chain rule) and C12-CTY-09 (parametric derivatives) are authored as drafts at checkpoint 136, under
  `OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2` (policy C12-Q20).
- Architecture Option A is implemented as a bounded checker (`src/curriculum/derivativeChecker.ts`, with its kernel in
  `continuity.ts`).
- **Completed and verified at checkpoint 136** (`docs/CHECKPOINT_136_REPORT.md`): 75 claims (28 exact identities,
  24 exact pointwise, 23 AI analytical), and 61 of 62 mutation controls detected (H05 is equivalent). All three browser
  engines are clean at five widths, 0 of 293 drafts are exposed, and the full suite is green. This is AI verification
  only; there has been no human review.
- **Limitations found in this work:**
  - no transcendental functions in the model;
  - no identity across |·| or [·];
  - no relations in two variables;
  - parametric figures only for rational parametrizations (section 4.4).
- Everything else here is a proposal only. CTY-05, 06, 07, 08 and 10 are not authorized and not begun.
- Granularity question C12-Q4 stays OPEN.
- The c12.27 version of this document is kept unchanged in
  `qa-results/c12_28-batch2/CALCULUS_CHAPTER5_PROPOSAL.c12_27.md`. Section 6 lists every correction made to it.

## 1. The seven units after 5.3 and their state

| Unit | NCERT | Title | CBSE | State |
|---|---|---|---|---|
| CTY-04 | 5.3.1 | Chain rule | III.1#03.a, #03.b | **authored draft (c12.28)** |
| CTY-05 | 5.3.2 | Implicit differentiation | III.1#05.a | not authorized |
| CTY-06 | 5.3.3 | Derivatives of inverse trigonometric functions | III.1#04.a, #04.b | not authorized |
| CTY-07 | 5.4 | Exponential and logarithmic functions | III.1#06.a–c, #07.a–b | not authorized |
| CTY-08 | 5.5 | Logarithmic differentiation | III.1#08.a, #08.b | not authorized |
| CTY-09 | 5.6 | Parametric derivatives | III.1#09.a | **authored draft (c12.28)** |
| CTY-10 | 5.7 | Second-order derivatives | III.1#10.a | not authorized |

## 2. Dependencies

The decomposition is `tools/class12/decompositionUnits.py`, and the pairs below are as recorded there.

```
CTY-03 ──► CTY-04 ──► CTY-05 ──► CTY-06   (CTY-06 also needs Chapter 2, authored)
              │          │
              │          └──────► CTY-08 ◄── CTY-07 ◄── CTY-04
              ├──► CTY-09
              └──► CTY-10 ◄── CTY-05, CTY-09
```

- CTY-09's only recorded prerequisite is CTY-04 ("chain rule justifies the quotient"). It needs none of the
  implicit, inverse-trigonometric or logarithmic units. That is why it could be authored at checkpoint 136.
- CTY-10 is taught with implicit and parametric cases, so it still needs CTY-05.

## 3. What a derivative verification can and cannot establish (corrected, brief §5.1)

Six statements are kept apart. Every claim in an authored lesson is filed under the strongest one that is actually
established (see `class12-source/CLASS12_CALCULUS_CLAIM_LEDGER.c12_28.json`):

1. **Exact pointwise verification.** At a listed point c, the exact derivative is the limit of the difference quotient
   built with the actual value f(c), and it equals the claim's exact value at c. This says nothing about any other
   point. **Agreement at finitely many points never establishes a derivative formula.**
2. **Supported algebraic identity verification.** This applies to functions and claims without |·| and [·]. The claim
   is proved equal to the derivative at every point of the function's domain by an exact polynomial identity. This is
   formula correctness on the whole domain, but only for that fragment.
3. **Analytically established formula correctness.** A complete derivation, outside the model, is written by the AI
   reviewer independently of the authored solution, with every rule's hypotheses checked. It is AI analysis, not
   human review and not model verification.
4. **Domain verification.** The claim's domain, after the exclusions the author states, is compared exactly with the
   domain on which the derivative exists. A claim that gives a value where no derivative exists is wrong there, even
   when the formula agrees elsewhere. The derivative's domain is not established by listing excluded points:
   - For the identity fragment (rational functions), the domain of differentiability equals the function's domain.
     That set is open, and a rational function is differentiable at every point of it where its denominator is
     non-zero. The checker relies on this argument, not on finding excluded points.
   - For |·|, [·] and functions given by cases, the domain of differentiability is **not established**. Only listed
     points are decided.
5. **Partial verification.** Part of the claim is established, for example an identity on a different domain, or some
   points, and the rest is not.
6. **Unsupported.** The model cannot decide. This is not a statement that the claim is wrong.

## 4. Rule-specific corrections

### 4.1 Chain rule (brief §5.2)
- **The hypotheses are sufficient, not necessary.** If g is differentiable at c and f is differentiable at g(c), then
  f ∘ g is differentiable at c and (f ∘ g)′(c) = f′(g(c))·g′(c).
- **A failed hypothesis proves nothing about the composite.** For example, u ↦ u² after x ↦ |x| is differentiable at 0
  with derivative 0, although |x| is not differentiable there.
- **Five outcomes are distinct.** `checkChainRule` reports each of them:
  - the formula applies (`CHAIN_RULE_APPLIES`, and its value is asserted equal to the composite's exact derivative);
  - the formula does not apply under the stated hypotheses (`hypotheses: FAIL`);
  - the composite is independently proven differentiable (`HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE`);
  - the composite is independently proven not differentiable (`HYPOTHESES_FAIL_COMPOSITE_NOT_DIFFERENTIABLE`);
  - the model cannot determine the result (`UNDETERMINED`).
- **c12.27 wording corrected:** "the chain rule needs the inner function differentiable at c …" is replaced by "the
  standard hypotheses are …; when they fail, decide the composite separately".

### 4.2 Implicit differentiation (brief §5.3, documentation only; CTY-05 is not authored)
- **What a non-zero ∂F/∂y does.** Suppose F is continuously differentiable near (a, b), F(a, b) = 0 and ∂F/∂y(a, b) ≠ 0.
  Then the implicit function theorem gives a differentiable function y(x) near a with F(x, y(x)) = 0, and
  dy/dx = −F_x/F_y there. This is a **sufficient local condition**.
- **A zero ∂F/∂y does not prove the absence of a differentiable branch.** Example: F(x, y) = (y − x)³ = 0 has
  ∂F/∂y = 0 everywhere on the curve, yet the curve is the line y = x, with slope 1.
- **c12.27 wording corrected:** "dy/dx exists only where ∂F/∂y ≠ 0" was wrong.
- When the condition fails, a lesson must analyse the point separately.

### 4.3 Parametric differentiation (brief §5.4)
- **When the quotient applies.** If x and y are differentiable at t₀ and dx/dt(t₀) ≠ 0, then near the point the curve is
  the graph of a function of x, and dy/dx = (dy/dt)/(dx/dt) there.
- **When dx/dt(t₀) = 0, the formula is unavailable at t₀. That alone proves nothing.** Exact local analysis
  (`checkParametricPoint`) distinguishes:

| Case | Example | What is true at t = 0 |
|---|---|---|
| Quotient 0/0, but the curve has a slope | x = t³, y = t³ | the curve is y = x: slope 1 |
| Removable parametrization singularity | same | the parameter, not the curve, is singular |
| Vertical tangent | x = t³, y = t | y = x^(1/3): vertical tangent, no finite slope |
| Vertical cusp | x = t³, y = t² | y = x^(2/3): slopes −∞ and +∞ |
| x turns back: two branches, common vertical tangent line | x = t², y = t | x = y²: not a function of x near 0 |
| x turns back: cusp | x = t², y = t³ | y² = x³: two branches, both tangent to y = 0 |

- **c12.27 wording corrected:** the statement that "a point where both vanish is not decided by the quotient" now
  includes the cases where a derivative does exist.
- When x turns back, the checker reports the branches and whether they share a tangent line. Which kind of point it is
  (cusp, fold and so on) is established analytically and recorded in the claim ledger.

### 4.4 Option A limitations (brief §5.5)
- **Exact identities only for the fragment without |·| and [·].** For |·|, [·] and functions given by cases there is no
  global identity, only pointwise exact verification, and the domain of differentiability is not established.
- **Not universally exact.** The c12.27 sentence "yes, for rational functions with abs/floor" was wrong and is
  withdrawn.
- **Explicit refusals:**
  - a modulus or greatest integer in an identity: `UNSUPPORTED_FORM`;
  - a budget reached: `RESOURCE_LIMIT`;
  - a piecewise identity: `NOT_ATTEMPTED`;
  - a nowhere-defined target: `TARGET_NOWHERE_DEFINED`;
  - more than 256 points, or malformed input: typed errors.
- **Irrational exclusions are compared exactly** (square-free parts, gcd and Sturm counts). They are listed only where
  rational, and counted otherwise.
- **No transcendental functions in the model.** Trigonometric claims in CTY-04 and CTY-09 are AI analytical
  derivations, recorded claim by claim.

## 5. Domain safeguards every derivative claim must keep (revised)

1. A derivative is stated with the set on which it holds. The checker compares the stated set with the true one
   exactly, for the identity fragment.
2. A simplification keeps the original exclusions. For example, (x² − 1)/(x − 1) has derivative 1 for x ≠ 1, not 1.
3. The chain rule's hypotheses are checked at c and at g(c). When they fail, the composite is decided separately.
4. A parametric quotient is used only where dx/dt ≠ 0. Where it is unavailable, the curve is analysed, not dismissed.
5. Unsupported is never invalid, and finite agreement is never a formula proof.
6. A graph illustrates; it never decides a derivative.

## 6. Corrections to the c12.27 text (for the record)

| c12.27 text | Problem | Now |
|---|---|---|
| "Option A … verify it equals the exact limit of the difference quotient at the lesson's points, and that the domain matches" | finite pointwise agreement presented as verification of a formula | section 3: pointwise and identity verification kept apart |
| "Exact? yes, for rational functions with abs/floor" | identity checking with \|·\| or [·] is not established | section 4.4 |
| "The chain rule needs the inner function differentiable at c and the outer at g(c)" | presented as necessary | section 4.1 |
| "Implicit dy/dx exists only where ∂F/∂y ≠ 0" | false: (y − x)³ = 0 | section 4.2 |
| "Parametric dy/dx = (dy/dt)/(dx/dt) only where dx/dt ≠ 0; a point where both vanish is not decided" | omitted cases where the curve still has a derivative | section 4.3 |
| "a derivative's domain is a subset of the function's domain, intersected with …" | excluded points alone do not establish differentiability | section 3, item 4 |

## 7. Next-batch assessment

Section 7 of the checkpoint 136 report and the final checkpoint 136 recommendation hold this assessment. It is
summarised here:
- **CTY-05 (implicit) is the natural next unit.** It depends only on CTY-04, which is now authored.
- **The capability missing for CTY-05 is relations in two variables.** The model has no F(x, y), so an identity checker
  for −F_x/F_y would need a bivariate polynomial kernel. Without it, only analytical verification and pointwise checks
  on explicit branches are possible.
- **CTY-06, 07 and 08 remain blocked** on an owner decision about transcendental verification: Option C, or accepting
  AI analytical verification for claims about transcendental functions.
- **CTY-10 needs CTY-05.**
