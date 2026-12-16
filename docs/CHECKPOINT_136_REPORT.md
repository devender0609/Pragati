# Checkpoint 136 report — Class 12 Calculus Batch 2 (v0.84.0-c12.28)

Authorization: `OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2` (policy C12-Q20). Units authored: C12-CTY-04 and
C12-CTY-09, as drafts. No other unit was begun. No general symbolic differentiation engine and no CAS were built.
Granularity question C12-Q4 stays OPEN. Security: `SECURITY_SCAN_NOT_EXECUTED`. Nothing was published or deployed.

Every claim below names the record that holds its evidence. Paths are relative to the application root unless they
name an archive.

## 1. Exact owner authorization
- **Where it is recorded:**
  - a batch record in `tools/class12/sequencingException.py` (`BATCH_C136_UNITS = ["C12-CTY-04", "C12-CTY-09"]`,
    history 135 NOT_AUTHORIZED → 136 AUTHORIZED);
  - owner decision C12-Q20 in `tools/class12/buildPolicyRegister.py`, rendered into
    `class12-source/CLASS12_POLICY_REGISTER.json`;
  - `CLASS12_C136_AUTHORIZATION` in `src/curriculum/class12Pilot.ts`, with `authorizedUnits` and the three
    authorized modules.
- **What it covers:**
  - C12-CTY-04 and C12-CTY-09;
  - Architecture Option A (a bounded exact derivative checker);
  - AI analytical verification of claims outside the model;
  - directly associated mathematical, instructional, accessibility, rendering, integration and regression corrections.
- **What it does not authorize** (as recorded):
  - CTY-05/06/07/08/10 or other units;
  - a CAS or a general symbolic differentiation engine;
  - Option C transcendental expansion;
  - publication, deployment, human-review certification or security certification;
  - starting HawkScan or another scanner;
  - resolving C12-Q4.
- **Earlier decisions are preserved:** C12-Q10 to C12-Q19 and the c12.27 authorization are unchanged, and C12-Q4 is
  still `OPEN`.
- **Version:** `0.84.0-c12.28-calculus-batch2`.

## 2. Starting archive integrity verification
- `pragati-c12_27-calculus-pilot-HARDENED.zip`: SHA-256 `7a0e906203972874b1789970bb8a941b9c818a25521c70cea2ed6f707e8de355`,
  51,696,326 bytes. Both values match the c12.27 DELIVERY record.
- `pragati-c12_27-calculus-pilot-EVIDENCE.zip`: `135f9118a31d6389280f1e6e2dfba813e18efa1d398b3e588360b14cbfac2a62`,
  55,635,675 bytes. This also matches.
- The checkpoint 135 manifest verified 1,882 files (aggregate `ea54dcc6…`), both before and after the baseline run.
- Record: `qa-results/c12_28-batch2/BASELINE_REPRODUCTION.json`.

## 3. Baseline reproduction results
All of these were run on a fresh extraction:
- `npm ci`, regeneration, docs emission and `tsc`: each exited 0.
- Full suite: 196 files, 4,015 tests, 0 failed, 0 skipped.
- Public build: 0 of 291 draft sections exposed.
- Counts: 86 / 29 / 32 / 57 (units, authored, artifacts, remaining).
- Discrepancies: none (`BASELINE_REPRODUCTION.json`).

## 4. H05 investigation and final classification
H05 is the c12.27 mutant that replaces `given(0, a)` with `0` on the sign-0 branch of side resolution in `continuity.ts`.

**Classification: `EQUIVALENT_WITH_DOCUMENTED_SCOPE`.** The full argument is in
`qa-results/c12_28-batch2/H05_INVESTIGATION.json`.

- **Why the two forms cannot be told apart.** That branch is reached only after `ratLocalSign` has ruled out a zero
  restriction polynomial. The two forms then differ only by a list of non-zero restriction polynomials. Every consumer
  reads that list only through "is some restriction the zero polynomial?", and both forms answer "no". The excluded
  points are finite, so they do not change a one-sided limit.
- **Differential evidence:**
  - before the checker: 170,400 public results were identical under the original and the mutant, with 340,510
    sign-0 hits;
  - after the checker (the brief §4 reassessment): 184,800 results were identical, including 14,400 checker results,
    with 476,690 sign-0 hits.
  - The harness is `tools/class12/c1228H05Differential.ts.txt`.
- **The scope is enforced, not assumed.** Test H1 in `v0840C1228DerivativeChecker.test.ts` asserts two things:
  `resolve` has exactly one external consumer, and neither the Option A kernel nor the checker calls it.
- **If that precondition ever changes,** H05 becomes observable. `given(0, a)` stays in production as defence in depth.
- **H05 is not counted as detected.** It is reported as the one equivalent mutant (section 12).

## 5. Corrections to the continuation proposal
- `docs/CALCULUS_CHAPTER5_PROPOSAL.md` was rewritten. The c12.27 text is kept verbatim in
  `qa-results/c12_28-batch2/CALCULUS_CHAPTER5_PROPOSAL.c12_27.md`.
- Its section 6 tabulates each correction:
  - pointwise agreement is separated from identity verification;
  - "exact for abs/floor" is withdrawn;
  - the chain-rule hypotheses are stated as sufficient, not necessary;
  - implicit differentiation: a zero ∂F/∂y does not prove there is no differentiable branch (counterexample
    (y − x)³ = 0);
  - parametric curves: dx/dt = 0, or both derivatives zero, do not settle the curve (counterexample x = y = t³, slope 1);
  - excluded points alone do not establish differentiability.

## 6. Mathematical architecture decisions
- **Option A, conservatively.** A checker of claims, never a producer of derivatives.
  - The exact kernel is `derivativeIdentity` and `parametricQuotientIdentity` in `continuity.ts`.
  - It proves "claim = f′ on f's whole domain" as an exact polynomial identity (quotient rule on numerator and
    denominator, cross-multiplied).
  - It compares the two domains exactly: zero sets via square-free parts, gcd and Sturm counts. Irrational exclusions
    are counted, not approximated.
- **The kernel never calls `resolve`** (this is the H05 scope). The checker uses only public APIs
  (`src/curriculum/derivativeChecker.ts`).
- **No floating point decides any verdict.** The budgets are those already shared:
  - maxDegree 96;
  - maxPolyOps 2,000,000;
  - maxBits 4,096;
  - expression depth 24, 200 nodes, exponent 12;
  - 256 points per call.
- **New visual family `parametric_curve`** (`src/curriculum/parametricFigures.ts`,
  `src/features/learn/ParametricCurveFigure.tsx`):
  - exact samples at the parameter values;
  - branches split at undefined or out-of-window samples;
  - a tangent is drawn only where the checker has established it.
- **A new optional `masteryCheck` field** on authored sections, rendered in "Think deeper". Lessons that do not set it
  are unchanged; test P1 pins the 32 c12.27 artifact digests.
- **§15 correction made during this checkpoint.** The public bundle scan found the checker's category table in the
  public build.
  - Cause: a figure validator imports the checker, and a top-level `Object.freeze` call kept the table from being
    tree-shaken.
  - Fix: the table is annotated `/*#__PURE__*/`. A rebuilt public bundle carries no checker string.
  - The whole build and browser chain was then restarted on the corrected source.
- **§14 correction made during this checkpoint.** The first browser walk reported "2 label collisions" on the CTY-04
  |x|² figure at all five widths, and the screenshot confirmed it.
  - Cause: both slope rays lie along the x-axis. The renderer put each "slope 0" label below the end of its ray, which
    is the tick-label row, so it overprinted the ±2 ticks.
  - Fix (`ContinuityGraphFigure.tsx`): a label whose ray ends in the axis row goes above the ray. Every other label
    keeps its c12.26 place.
  - New test G5 checks every continuity graph and fails on the c12.27 renderer.
  - The file was added to `C12_28_CALCULUS_BATCH2_FOOTPRINT`.
- **Screenshot inspection correction (320 px).** In the CTY-09 node figure, the middle direction arrowhead was at t = 0,
  the point (−1, 0), and partly covered the "−1" tick label. The walker's collision check compares text with text only,
  so it did not flag this.
  - Fix: the arrow moved to t = −4/15.
  - New test G6 checks that no arrowhead overlaps a tick label in any parametric figure. It fails on the old position.
- **Firefox walk correction.** Firefox measures text wider than Chromium and reported label collisions in two CTY-09
  figures at all five widths:
  - x-tick "−1" × y-tick "−1" near the origin of the line figure;
  - "slope −1" × the x-ticks 1 and 2 in the node figure.
  - Fix (`ParametricCurveFigure.tsx`): the renderer estimates label boxes in SVG units (0.62 em per character),
    independent of the browser. It leaves out a y-tick label that would overlap an x-tick label (the grid line stays),
    and places each tangent label at the first clear position from a fixed list.
  - The first version only required the estimated boxes not to intersect. A second Firefox walk still found "slope −1"
    touching the x-ticks "1" and "2" in the node figure: the boxes had cleared by 0.1 unit, and Firefox's glyph and halo
    extents are larger than the estimate.
  - The renderer now requires 0.25 em of clearance and keeps each label inside the SVG viewBox.
  - New test G7 checks that clearance for every pair of labels in every parametric figure. It fails on both earlier
    renderers.
- **After all four corrections,** the mutation sets were re-run on the final source, and the build and browser chain
  was restarted from scratch:
  - the 15 new renderer mutations were re-run after the fourth correction;
  - the 7 retained renderer mutations and the 17 checker mutations were re-run after the third. The files they mutate
    did not change afterwards; the only later test change adds G7.

## 7. Derivative checker capabilities and limitations
**What it can establish.** Each result keeps these apart:
- **Pointwise:** any supported function, including |·|, [·] and piecewise rules, at listed points only.
- **Algebraic identity:** only for functions and claims without |·| and [·].
- **Domains:** for the identity fragment, the domain of differentiability equals f's domain.
- **Unsupported:** reported with a code, never as invalid.

**Categories:**
- `EXACT_MODEL_POINTWISE_VERIFIED`
- `EXACT_ALGEBRAIC_IDENTITY_VERIFIED`
- `AI_ANALYTICAL_DERIVATION_VERIFIED`
- `PARTIALLY_VERIFIED`
- `UNSUPPORTED_BY_MODEL`
- `UNRESOLVED`
- `REFUTED` (an exact counterexample)

**Chain rule (`checkChainRule`):**
- The hypotheses are sufficient. When they hold, the formula's value must equal the exact derivative of the composite;
  a disagreement throws.
- When they fail, the composite is decided directly. The possible outcomes are:
  - `HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE` (for example |x|² at 0);
  - `…_ONE_SIDED`;
  - `…_NOT_DIFFERENTIABLE`;
  - `UNDETERMINED`.

**Parametric curves (`checkParametricPoint`):**
- The quotient is `AVAILABLE` only where both derivatives exist and dx/dt ≠ 0.
- Otherwise an exact chord-slope analysis decides the shape:
  - `GRAPH_DIFFERENTIABLE`, `VERTICAL_TANGENT`, `VERTICAL_CUSP`, `CORNER`, `ONE_SIDED`;
  - `X_TURNS_BACK`, with a common tangent line;
  - or `REQUIRES_ANALYSIS`.
- `parameterValuesAt` lists every parameter value that reaches a point.

**Limits:**
- No transcendental functions in the model; trigonometric claims are AI analytical derivations, recorded claim by claim.
- No identity across |·| or [·].
- No relations in two variables, so implicit differentiation is unsupported.
- No second derivatives.
- Over-budget work is `RESOURCE_LIMIT`.

## 8. CTY-04 instructional content and verification
- **Artifact:** `ncert_lemh1_s5_3_1_composite_derivatives_lesson` (§5.3.1, Theorem 4 and its three-function
  extension), in `src/curriculum/class12CalculusBatch2Sections.ts`.
- **Explanations (nine):**
  - rates multiply, with the Δu ≠ 0 caveat;
  - the outer derivative is taken at the inner value;
  - the hypotheses are sufficient, not necessary;
  - a simplification keeps the original exclusions.
- **Worked examples (six):**
  - the polynomial (1 − 2x)⁵;
  - the rational 1/(x² − 4) with exclusions ±2;
  - a three-layer nest;
  - cos(3x² − 1), AI-derived;
  - |x|², differentiable at 0 although the hypotheses fail, contrasted with a corner;
  - ((x² − 1)/(x − 1))³, where the simplification hides x ≠ 1.
- **Practice and checks:**
  - guided practice, independent practice and teacher discussion;
  - five mastery items, including whether g ∘ f with constant g(u) = 5 and f(x) = 1/x has derivative 0 everywhere
    (no: undefined at 0);
  - questions that test when the rule applies, and questions asking students to find the error in reasoning.
- **Brief §7 mandatory cases:** all present. Test L1 in `v0840C1228CalculusBatch2.test.tsx` lists them by item.
- **Figures:**
  - `cty04_fig_abs_squared` (slopes 0 at 0);
  - `cty04_fig_constant_composite` (a hole at (0, 5)).
- **Claims:** 27 model claims, C04-01..27, checked at module load: the module throws if any outcome differs. There are
  also nine analytical entries, A04-01..09.

## 9. CTY-09 instructional content and verification
- **Artifact:** `ncert_lemh1_s5_6_parametric_derivatives_lesson` (§5.6).
- **Explanations (eight):**
  - the chord-slope justification;
  - dx/dt ≠ 0 is required for the quotient;
  - dx/dt = 0 is not "no slope".
- **Brief §8 mandatory cases, all present:**
  - x = t, y = t²;
  - x = t², y = t (vertical tangent);
  - x = t², y = t³ (cusp);
  - x = t³, y = t³ (slope 1 despite 0/0);
  - dy/dt = 0 (horizontal);
  - both derivatives zero;
  - a restricted parameter domain;
  - x = t² − 1, y = t³ − t reaching the origin at t = ±1, with slopes ±1.
- **Mastery check:** four items.
- **Figures:**
  - `cty09_fig_cusp`, with a tangent of slope 3/2 at t = 1;
  - `cty09_fig_line`, with slope 1 at t = 0;
  - `cty09_fig_node`, with two tangents through the origin.
- **Claims:** 25 model claims, C09-01..25, and 14 analytical entries, A09-01..14.
- **AI review correction AIR28-CTY09-1:** the graph-of-a-function claim needs dx/dt continuous.

## 10. Claim-level mathematical verification summary
- **Ledger:** `class12-source/CLASS12_CALCULUS_CLAIM_LEDGER.c12_28.json`. Every claim the two lessons make is mapped
  to the item that states it; test V2 fails on any unmapped item.

| Category | Claims |
|---|---|
| EXACT_ALGEBRAIC_IDENTITY_VERIFIED | 28 |
| EXACT_MODEL_POINTWISE_VERIFIED | 24 |
| AI_ANALYTICAL_DERIVATION_VERIFIED | 23 |
| PARTIALLY_VERIFIED / UNSUPPORTED_BY_MODEL / UNRESOLVED | 0 / 0 / 0 |
| **Total** | **75** |

- **Analytical derivations** are in `src/curriculum/__tests__/helpers/class12CalculusClaimsC1228.ts`. Each carries
  its assumptions and domain. They are AI analytical verification, not human review.

## 11. Independent oracle results
**Test file:** `v0840C1228DerivativeChecker.test.ts`, 26 tests, all passing.
- The oracle is test-local BigInt-fraction polynomial arithmetic with its own quotient rule. The checker never
  produces expected values.
- Seed: 20261214.

**Coverage** (`qa-results/c12_28-batch2/DERIVATIVE_ORACLE_COVERAGE.json`):

| Kind | Count |
|---|---|
| Hand fixtures | 29 |
| Generated identities | 300 |
| Generated refutations | 300 |
| Generated chains | 200 |
| Generated parametric points (available) | 192 |
| Generated parametric points (unavailable) | 8 |
| Malformed inputs | 11 |
| Domain relations | 3 |
| Budget checks | 2 |
| Ownership and immutability checks | 3 |
| c12.27 regressions | 2 |
| Unsupported forms | 3 |
| Scope guard (H1) | 1 |

## 12. Adversarial mathematics results
Records:
- `qa-results/c12_28-batch2/ADVERSARIAL_MATH_CONTROLS.json`
- `qa-results/c12_28-batch2/CHECKER_CONTROLS.json`
- `qa-results/c12_28-batch2/ADVERSARIAL_RENDERER_CONTROLS.json`
- `qa-results/c12_28-batch2/MUTATION_SUMMARY.json`

The harness ran in an isolated copy, one mutation at a time, against the final source. The mutation definitions were
not altered.

| Layer | Total | Detected |
|---|---|---|
| Mathematical model (23 retained from c12.27) | 23 | 22 (H05 equivalent, section 4) |
| Derivative checker (new) | 17 | 17 |
| Renderer: 7 retained + 15 new (11 parametric curve, 4 mastery check) | 22 | 22 |
| **All** | **62** | **61** |

- **The checker controls cover the twelve §10 error classes in order (C01–C12):**
  - inner derivative omitted;
  - rule applied despite failed hypotheses;
  - domain restriction dropped;
  - inner value confused with the input;
  - quotient reversed;
  - 0/0 treated as 0;
  - zero denominator treated as non-differentiability;
  - dx/dt reported as dy/dx;
  - global certification from points;
  - unsupported reported as invalid;
  - numerical approximation used as proof;
  - an isolated point certified.
- **C05b and K01–K04** add kernel faults.
- **Rates:**
  - raw detection 61/62 = 98.4%;
  - excluding the one defensibly equivalent mutant, 61/61 = 100%;
  - non-equivalent survivors: none; unresolved classifications: none.
- **Final source:** the 22 renderer and 17 checker controls were re-run on the final source (section 6 gives the
  exact order), and the records hold those runs.
- **The 23 mathematical-model controls** mutate `continuity.ts` and `calculusExpression.ts` only.
  None of these changed after their run (section 6's corrections touch `derivativeChecker.ts`,
  `ContinuityGraphFigure.tsx`, `ParametricCurveFigure.tsx` and one arrow index in the CTY-09 lesson module
  only).

## 13. Graph and renderer verification results
- **Continuity-graph figures (CTY-04):** these pass the production continuity verifier.
- **Parametric curves (CTY-09)** pass `verifyParametricCurve`, which checks:
  - the parameter range and where the curve is defined;
  - consecutive samples, and no join across a gap;
  - direction arrows;
  - exact markers with their labels;
  - tangent kind, slope and label.
- **Rendered-DOM checks:** `renderedParametricAgrees` checks every drawn polyline, marker, tangent (centred, slope,
  vertical), arrow and label against the spec.
- **Graph controls:**
  - the 19 c12.27 continuity-graph controls are retained and pass;
  - 18 parametric-graph controls, GP01–GP18, are new
    (`qa-results/c12_28-batch2/PARAMETRIC_GRAPH_NEGATIVE_CONTROLS.json`); every one is detected.
- **Renderer mutations:** the 7 c12.27 mutations plus 15 new ones, all detected (section 12).
- **Label placement:** test G5 asserts that no slope label sits in the x-axis tick row, on every continuity graph.
  Test G6 asserts that no arrowhead covers a tick label. Test G7 asserts that no two labels in a parametric figure
  overlap, by an estimate that does not depend on the browser (section 6).
- **Outside the model:** the ellipse and other trigonometric parametrizations are not drawn. Their slopes are AI
  analytical claims. A graph illustrates; it decides nothing.

## 14. Instructional review findings and corrections
- **What was reviewed:** an adversarial AI review of CTY-04 and CTY-09 after authoring, with CTY-01..03 re-read for
  regressions (`class12-source/CLASS12_CALCULUS_AI_REVIEW.c12_28.json`, emitted by test R2).
- **Criteria:** accuracy, source alignment, explanation, procedure, worked examples, checks, feedback,
  misconceptions, representations, prerequisites, summary and scope.

| Finding | Severity | Disposition |
|---|---|---|
| AIR28-CTY04-1 — expl. 4 implied the chain-rule hypotheses are necessary | MAJOR | corrected; the test asserts the new text present and the old absent |
| AIR28-CTY04-2 — summary repeated the imprecision | MINOR | corrected |
| AIR28-CTY04-3 — (3x − 1)²⁰ outside the model's exponent limit, so unverifiable | MINOR | corrected to (3x − 1)¹² and verified |
| AIR28-CTY09-1 — "locally a graph when dx/dt ≠ 0" needs x′ continuous | MAJOR | corrected |
| AIR28-CTY03-1 — CTY-03's next step said §5.3.1 was not authorized | MINOR | corrected (CTY-03 nextStep only; P1 pins every other c12.27 digest) |
| AIR28-CTY09-2 — ellipse "vertical tangent" at (3, 0) | OBSERVATION | no change (the text speaks of the tangent line) |

- **Unresolved critical or major findings:** none.
- **This is an AI review.** No human review took place.

## 15. Browser and accessibility verification
Run on the final source. The preview build was served by `tools/browser-qa/serveBuild.mjs`, and the walker
(`tools/browser-qa/walkClass12Pilot.mjs`) verified that the served build is the one checked.

| Run | Engine | Artifacts × widths | Problems | Console errors |
|---|---|---|---|---|
| `CLASS12_PILOT_BROWSER_QA.c12_28.json` | Chromium | 34 × 5 = 170 | 0 | 0 |
| `CLASS12_PILOT_BROWSER_QA.c12_28.firefox.json` | Firefox | 34 × 5 = 170 | 0 | 0 |
| `CLASS12_PILOT_BROWSER_QA.c12_28.webkit.json` | WebKit | 34 × 5 = 170 | 0 | 0 |
| `CLASS12_PILOT_BROWSER_QA.c12_28_ch5.json` | Chromium, every stage screenshotted | the 5 Chapter 5 artifacts × 5 = 25 | 0 | 0 |

- **Widths:** 320, 390, 768, 1024 and 1440. The c12.27 coverage is kept: every authored Class 12 artifact, all three
  engines.
- **What each walk checks:**
  - catalogue discovery;
  - stage navigation (Learn the idea → See it → Worked examples → Try it → Think deeper);
  - every feedback reveal in Try it;
  - completion after reload;
  - figure readability: minimum rendered text size, clipping, label collisions and overflow;
  - glyph presence;
  - leaks of implementation values;
  - console and uncaught errors.
- **New at c12.28:**
  - figure geometry read back from the DOM for `parametric_curve`: markers at their exact data points, tangents
    centred on a marked point and drawn with their stated slope, signed ticks, the parameter range written, and arrows
    present;
  - the mastery check in Think deeper. It is present on exactly the two new lessons (10 runs per engine), and every
    item reveals an answer and its reasoning (CTY-04: 5 of 5; CTY-09: 4 of 4). It is absent on every other lesson.
- **Families:** `ALL_FAMILY_PRESENCE.txt` lists `parametric_curve` among the families (6 roots, all present, described
  in words, not distinguished by colour alone). "FAMILIES WITH NO FIGURE: 0". `GLYPH_DETECTOR_CONTROL.json` passes.
- **Corrections from these runs** are in section 6:
  - the Chromium walk found the |x|² slope labels in the tick row;
  - screenshot inspection found an arrow over a tick;
  - two Firefox walks found label overlaps in the parametric figures.
  - Each was fixed, a test was added that fails on the previous code, and the whole chain was re-run from the build.
  - An environment restart during one run stopped it; that run was restarted from its first unfinished step.
- **Screenshots inspected:**
  - both new lessons at all five widths in Chromium (`shots-ch5-all-widths`), with See it and Try it for each;
  - WebKit 390 and 1440, and Firefox 390.
  - The labels are readable and do not overlap.
  - Signed ticks carry a true minus sign.
  - Open and filled markers are distinguished by shape.
  - Arrows show the direction of increasing t.
  - Tangents appear only where the checker has established them.
  - The cusp at the origin is drawn with no tangent.
- **Previously authored calculus units (CTY-01..03):** no regressions, in all engines and at all widths.
- **Accessibility:** this is the coverage the existing infrastructure supports, namely alt text and an aria label on
  every figure, readable sizes and distinctions that do not rely on colour. It is not a full accessibility audit.

## 16. Public-build and draft-isolation results
All checks ran on the final source; records are in `qa-results/c12_28-build/`.

- **Draft sections:** 293 in the registry, 291 at c12.27 plus the 2 new lessons. Prose of 0 of 293 was found in the
  default public build (`DEFAULT_BUILD_evidence.json`) or in the explicit `build:public`
  (`EXPLICIT_PUBLIC_BUILD_evidence.json`).
- **Existing checks, re-run:**
  - `PUBLIC_SAFE_default_build.json` and `PUBLIC_SAFE_explicit_public.json`: the catalogue, seeded progress for every
    draft id with a reload, DOM and downloaded-script lookup, and the admin previews. No problems.
  - `PUBLIC_SAFE_class12.json`: no problems.
  - `PREVIEW_POSITIVE_CONTROL.json`: the same checks find the drafts in the preview build, which proves they can fail.
  - `ADVERSARIAL_DEFAULT_BUILD.json`: all 9 adversarial cases pass, and no `.env.local` is left behind.
  - `PUBLIC_BUNDLE_CALCULUS_SCAN.json`, extended to the batch 2 artifact ids, visual ids, prose, mastery wording and
    checker verdict codes: no problems. The renderer family names and the "Mastery check" heading are code, and are
    permitted.
- **New batch 2 controls** (`tools/browser-qa/batch2LeakControls.mjs`; 24 markers drawn from the registry):

| Mechanism | Public build | Preview build (negative control) |
|---|---|---|
| Static assets, generated data and bundled content: every file of the build (.html, .js, .css, fonts), raw and escaped forms | 0 hits in 72 files | 24 hits (every marker kind found) |
| Metadata and indexing: `<title>` and description of both HTML entry points; `/robots.txt`, `/sitemap.xml` and web manifests as served | no marker; no robots or sitemap file in the build (these URLs return the app shell) | no marker |
| Direct routes: 7 URL forms per lesson (query, hash, path, concepts page), in a real browser | 14 of 14 open nothing | 14 of 14 open nothing (lessons have no URL route in either build) |
| Navigation and draft-access mechanisms (catalogue, persisted progress, admin previews) | covered by `PUBLIC_SAFE_*`: nothing exposed | found (`PREVIEW_POSITIVE_CONTROL.json`) |

- **No in-app search exists.** "Search or indexing" is therefore covered by what crawlers and link previews see (the
  metadata row above).
- **A defect found and fixed here:** the bundle scan found the derivative checker's category table in the public build
  (section 6). After the fix, the public bundle carries no checker string.
- **These checks are draft-isolation evidence, not a security assessment.** `SECURITY_SCAN_NOT_EXECUTED`; HawkScan was
  not started.

## 17. Curriculum counts and authorization audit
Counts recalculated from `class12-source/CLASS12_LEARN_COVERAGE.json`, `CLASS12_DECOMPOSITION.json`,
`CLASS12_PILOT_ARTIFACT_LEDGER.json` and `CLASS12_AUTHORING_QUEUE.json`:

| Measure | Expected | Actual |
|---|---|---|
| Canonical Class 12 units | 86 | 86 |
| Authored draft units | 31 | 31 (AUTHORED_DRAFT 31) |
| Distinct artifacts | — | 34 |
| Chapter 5 authored | 5/10 | 5/10 (CTY-01, 02, 03, 04, 09) |
| Remaining unauthorized units | 55 | 55 (NOT_STARTED 55) |

- **Discrepancies:** none.
- **Obligations:** II.2#05 is satisfied in draft (DET-06, checkpoint 132); III.4#02, IV.1#03 and IV.1#08 stay open.
- **Human review:** 0 sent, 0 reviewed, 0 adjudicated.
- **Publication:** 0 published; not deployed.
- **The sequencing exception admits only the two units.**
  - The decomposition-mutation harness's "unauthorized unit" control moved from CTY-04 to CTY-05. It still fails a
    build that introduces an unauthorized artifact.
  - The archived report was regenerated; the old one is kept in `qa-results/c12_28-batch2/superseded/`.
- **No placeholder content exists for CTY-05/06/07/08/10.**

## 18. Full regression results
**Final gate** (`/tmp/gate136.sh final`, the c12.27 gate adapted). It ran on the final source, after every correction
and after the browser chain:

| Step | Result |
|---|---|
| Deterministic regeneration (`tools/class12/regenerate.sh`, including the c12.28 emit runs) | exit 0 |
| Docs emission (`v078StateDocs`) | exit 0 |
| Manifest staged and verified before the suite (`tools/class12/checkpoint136Manifest.py`) | ok |
| TypeScript (`tsc --noEmit`) | exit 0 |
| Full suite (`npx vitest run`) | **198 test files, 4,080 tests: 4,080 passed, 0 failed, 0 skipped** |
| Manifest verified after the suite | ok; 0 changed, 0 removed, 0 added |

- **Baseline comparison:**
  - c12.27: 196 files and 4,015 tests.
  - c12.28 adds 2 files and 65 tests: the oracle tests (26) and the batch tests (39). Every baseline test still runs
    and passes.
- **No baseline regression remained.** Four lifecycle pins failed in the first c12.28 gate (counts 29 → 31, and the
  CTY-03 forward pointer), and were corrected as described below.
- **Reproducible installation (`npm ci`) and the full gate again on a fresh extraction of the packaged archive:**
  recorded in the DELIVERY JSON (section 19).
- **Other parts of the §16 gate**, with their sections:
  - oracle checks: section 11;
  - mutation controls: section 12;
  - graph and renderer controls: section 13;
  - AI review: section 14;
  - browser, screenshots and accessibility: section 15;
  - public-build adversarial checks: section 16;
  - curriculum audit: section 17.

**Lifecycle test changes** (`qa-results/c12_28-batch2/LIFECYCLE_TEST_CHANGES.json`):
- 13 existing test files changed. Every hunk carries a `c12.28` comment.
- Each c12.27 version is kept verbatim under `qa-results/c12_28-batch2/superseded/tests/`.
- Three test files were added.
- The reasons:
  - the counts now include CTY-04 and CTY-09;
  - the footprint and module lists include the batch;
  - CTY-03's "no chain rule" guard now excludes its one forward-pointer sentence, which is pinned separately as a
    pointer that teaches nothing;
  - the unit pattern is widened to `C12-CTY-0[1-49]`.
- No test was deleted, skipped or weakened.

## 19. Packaging and fresh-extraction procedure
- **Application archive:** `pragati-c12_28-calculus-batch2.zip`.
  - It has a single `pragati/` root and excludes `node_modules`, `dist*`, `__pycache__`, `*.build-evidence.json` and
    `*.png`.
  - It carries `CHECKPOINT_136_MANIFEST.json` (`tools/class12/checkpoint136Manifest.py`).
- **Evidence archive:** `pragati-c12_28-calculus-batch2-EVIDENCE.zip` (`tools/class12/evidencePackage136.py`).
  - It holds only the screenshots that are new at c12.28.
  - It references, by SHA-256, the c12.26 EVIDENCE-1/2 bundles and the c12.27 EVIDENCE bundle, through the cumulative
    index `qa-results/c12_28-evidence/CUMULATIVE_EVIDENCE_INDEX.json`.
- **Fresh verification:**
  - extract into a new workspace and verify the manifest;
  - `npm ci`, regenerate, `tsc`, the full suite and the public build;
  - verify the manifest again, to show nothing was mutated;
  - re-extract the evidence and check retrieval against the cumulative index.
- **Earlier archives:** their SHA-256 values are recomputed.
- **Where the results are:** in `pragati-c12_28-calculus-batch2-DELIVERY.json`, outside the archives, so no archive
  hashes itself.

## 20. Unresolved limitations and risks
- **Limited expression model:** rational functions with |·| and [·]. There are no transcendental functions, no
  relations in two variables, and no second derivatives.
- **Trigonometric claims are AI analytical derivations (23 claims).** The model does not check them, and no human has
  reviewed them.
- **For |·|, [·] and piecewise functions,** only listed points are decided; the domain of differentiability is not
  established.
- **H05** is equivalent only while `resolve` has one consumer. Test H1 guards this.
- **Parametric figures** are drawn only for rational parametrizations. Trigonometric curves are described in words.
- **The browser checks are the existing walker's checks:**
  - label sizes;
  - collisions;
  - figure geometry read from the DOM;
  - feedback and mastery reveals;
  - console errors.
  They are not an accessibility audit.
- **The draft-isolation checks are not a security assessment.** `SECURITY_SCAN_NOT_EXECUTED`.
- **The `aiReview` text in `CLASS12_LEARN_COVERAGE.json`** still lists reviews only up to c12.22. The c12.24–c12.28
  review files exist and are referenced from their checkpoint reports. Changing that generated string would touch
  pinned earlier records, so it was left as is.

## 21. Exact next authorization required
- **Recommended next batch: C12-CTY-05 (implicit differentiation) alone.**
  - It depends only on CTY-04, which is now authored.
  - It is pedagogically next in NCERT.
- **What CTY-05 needs is a capability decision before authoring.** The model has no F(x, y).
  - Exact checking of −F_x/F_y needs a bivariate polynomial kernel. This is a bounded extension of Option A: exact
    identity checking of y′ = −F_x/F_y on the curve, plus pointwise checks on explicit branches.
  - The alternative is AI analytical verification only, for the implicit claims.
- **CTY-06, 07 and 08 stay blocked** on the transcendental decision. The owner must choose one of two options:
  - Option C: an exact model of selected transcendental functions;
  - accept AI analytical verification for transcendental claims, as was done for the 23 trigonometric claims here.
- **CTY-10 needs CTY-05.**
- **Proposed authorization (not begun):**
  `OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_3`, with:
  - `authorizedUnits: ["C12-CTY-05"]`;
  - scope: a bounded bivariate polynomial extension of the Option A checker (implicit-derivative identity on
    polynomial relations F(x, y) = 0, pointwise checks on explicit branches, and an exact local test for ∂F/∂y = 0
    points, reported as REQUIRES_ANALYSIS where it cannot decide);
  - AI analytical verification for anything outside it;
  - associated corrections;
  - no CAS, no Option C, no other unit, no publication, no deployment, no security certification;
  - C12-Q4 stays OPEN.

## 22. Final checkpoint verdict
**`CLASS_12_CALCULUS_BATCH_2_AUTHORED_AND_VERIFIED — AWAITING_NEXT_AUTHORING_AUTHORIZATION`**

Qualifiers:
- Five authored draft units in the Chapter 5 calculus sequence: CTY-01, 02, 03, 04 and 09.
- 31 authored draft canonical Class 12 units overall (verified; expected 31).
- Chapter 5 coverage 5/10.
- 55 remaining unauthorized Class 12 units (verified; expected 55).
- A limited mathematical expression and reasoning architecture: rational functions with |·| and [·]; exact identities
  only without |·| and [·].
- No general symbolic differentiation engine and no CAS; the derivative checker verifies claims.
- AI analytical and instructional verification only (23 trigonometric claims are AI analytical derivations).
- No human review.
- No publication.
- No deployment.
- `SECURITY_SCAN_NOT_EXECUTED`.
- Granularity question C12-Q4 stays OPEN.

**Why the verdict is justified:**
- Every §1–§18 requirement is met with a named record.
- There are no unresolved critical or major findings.
- There are no non-equivalent surviving mutants.
- All three engines show 0 problems at all five widths.
- 0 of 293 draft sections are exposed.
- The full suite is green on the final source.
- Fresh-extraction verification of the packaged archive is in the DELIVERY JSON. If it had failed, this verdict would
  not have been issued; the DELIVERY record states the outcome.
