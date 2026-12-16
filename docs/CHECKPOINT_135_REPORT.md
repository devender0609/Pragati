# Checkpoint 135 report — Calculus pilot mathematical and product hardening (v0.84.0-c12.27)

Authorization: `OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING` (policy C12-Q19). No unit was authored, CTY-04 to
CTY-10 were not begun, and no symbolic differentiation was implemented. Granularity question C12-Q4 stays OPEN.
Security: `SECURITY_SCAN_NOT_EXECUTED`.

## A. Base archive verification
- `pragati-c12_26-calculus-pilot-FIRST-GREEN.zip`: SHA-256 `56bb688e…7963a2` (51,264,792 bytes), matching its
  DELIVERY record. Both c12.26 evidence bundles also matched: EVIDENCE-1 `b950242f…3e63ab036`, EVIDENCE-2
  `2781bd0c…e8ed4`.
- Fresh extraction: the checkpoint 134 manifest verified 1,845 files (aggregate `9a1598e1…`), and `npm ci` exited 0.
- The previous archives in the outputs folder were not modified. Section AI re-checks their SHA-256 values.

## B. Exact owner authorization
- The record `OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING` is appended to `hardeningAuthorizations` in
  `tools/class12/sequencingException.py`, with `authorizedUnits: []`.
  - History: 134 NOT_AUTHORIZED → 135 AUTHORIZED.
- The policy register (`buildPolicyRegister.py`) gains owner decision C12-Q19 with the same history. The history of
  C12-Q18 and earlier decisions is preserved.
- `src/curriculum/class12Pilot.ts` exports `CLASS12_C135_AUTHORIZATION`, listing what the authorization covers and
  what it does not authorize.
- Version: `0.84.0-c12.27-calculus-pilot-hardening`.

## C. Composition domain defect: reproduction and correction
- **Reproduced (D135-01):** `compose(5, 1/x)` printed as `5`, evaluated to 5 at 0, and was classified CONTINUOUS at 0.
- **Correction:** a typed `given(value, requires)` node. When the outer function does not mention its variable,
  `compose` returns `given(outer, inner)`.
  - The composite's domain `{x ∈ Dom f : f(x) ∈ Dom g}` is now part of the structure.
  - Side resolution keeps the requirement: `given(0, a)` and `given(const, a)`.
- **Now:** undefined at 0, NOT_IN_DOMAIN at 0, 5 at 1, continuous at 1/2. The formatter prints
  "5, where 1/x is defined".
- **Tests:** K1–K4 in `v0840C1227CalculusHardening`. The lesson also uses this example (section R).

## D. Nested-quotient domain defect: reproduction and correction
- **Reproduced (D135-02):** `1/(1/(x − x))` got a finite limit of 0, and `continuousOnDomain` was true.
- **Correction:** `toRat` returns `{p, q, z}`, where `z` holds the restriction polynomials (every denominator met).
  - An expression is nowhere defined when some z is the zero polynomial. `ratLimit` and `ratLocalSign` check this
    first.
  - `continuityOnDomain` reports `domain: EMPTY | NONEMPTY | UNKNOWN`. For an EMPTY domain,
    `continuousOnDomain` is null.
- **Now:** `NOT_DEFINED_NEAR` with domain EMPTY.
- **Fixtures A–E (Q1)** are checked by hand.
- **Generated nested quotients:** 250 cases of linear factors (Q2) are compared with a test-local strict-evaluation
  set.
  - 248 were listed exactly.
  - 2 were refused, because they have genuinely irrational exclusions (for example 2x² − 5x − 6). A refusal means the
    case is outside what the model supports; it does not mean the expression is mathematically invalid.

## E. Domain-preserving cancellation
- **Reproduced (D135-03):** the old contract reported a single `excluded` point.
- **New contract:** `cancelCommonFactor` returns:
  - `restricted`, the simplified rule with a gap at every original exclusion;
  - `simplifiedRule`, `cancelledAt`, `originalExclusions` and `factorRemoved`.
- It throws `UNSUPPORTED_TRANSFORMATION` for an irrational exclusion, a modulus or floor, or a nowhere-defined
  expression.
- **Tests:**
  - Z1: the classic hole is unchanged.
  - Z2: a removable point at 1, a kept point at 2 and a hidden nested one at 3 all remain gaps.
  - Z3: the refusals.

## F. Exact intermediate arithmetic
- **Reproduced (D135-04):** `M·2 − M·2` gave REPRESENTATION_LIMIT.
- **Correction:**
  - Every intermediate is a BigInt fraction.
  - Only the final value is converted to the bounded Rational. It gives REPRESENTATION_LIMIT only if the final value
    itself does not fit.
  - Evaluation is strict: no short-circuit for ×0, and the base of a power is evaluated even when the exponent is 0.
    The convention is 0⁰ = 1, and a power is defined where its base is.
- **Now:** `M·2 − M·2` = 0 exactly.
- **Tests:** X1–X3, including 400 generated intermediate expressions checked against an independent BigInt
  evaluator.

## G. Computational resource safeguards
- **Reproduced (D135-05):** a degree-12⁴ expansion took about 40 s; 5,000 pieces took about 10 s.
- **Correction:** `CALCULUS_BUDGETS` sets:
  - maxBits 4096 and maxDegree 96;
  - maxPolyOps 2,000,000;
  - maxRootCandidates 20,000 and maxRootBound 10⁹;
  - maxPieces 64.
- Degree is checked before multiplication and before powers. Work is charged as it is done.
- A budget breach is `UNSUPPORTED` with code `RESOURCE_LIMIT`, never "invalid".
- **Now:** the degree blow-up is refused in about 1 ms, and 5,000 pieces in about 15 ms.
- **Tests:** B1 (B1 asserts the stated reason), B2.

## H. Expression runtime validation
- **Reproduced (D135-08):** malformed input produced raw TypeErrors, `null` or `undefined`.
- **Correction:** `validateExpr` covers every node, including `given`. It is run by `fn`, `evaluateExpr`,
  `approximateExpr`, `formatExpr` and the contract adapter.
  - Errors are typed: MALFORMED_EXPRESSION, UNKNOWN_OPERATOR, MISSING_OPERAND, CYCLIC_EXPRESSION, UNBOUND_VARIABLE,
    INVALID_EXPONENT, NON_EXACT_CONSTANT and others.
  - `floorRational` validates its input and uses a BigInt floor.
- **Tests:** V1–V2, 99 validation cases.

## I. Piecewise runtime validation
- **Reproduced (D135-06):** a sparse piece array gave a raw TypeError.
- **Correction:** `piecewise` reads by index and refuses holes (MALFORMED_PIECEWISE).
  - It enforces maxPieces with RESOURCE_LIMIT.
  - Conditions are copied and must have lo, hi, loClosed and hiClosed.
  - Overlaps are refused.
- **Tests:** 14 piecewise validation cases.

## J. Mathematical object immutability
- **Reproduced (D135-07):** mutating a caller's object after validation changed a value from 2 to 101 and changed a
  domain.
- **Correction:**
  - Validated objects are deep-frozen snapshots registered in an `OWNED` WeakSet, via `ownExpr`, `ownFunction` and
    `ownRealFn`.
  - Caller objects are copied, never frozen.
  - Graph sample tuples are frozen.
- **Tests:** O1–O3, 10 frozen records, and the graph control GN19 (section V).

## K. Greatest-integer and absolute-value semantics
- [x] uses a BigInt floor, which is correct for negative values: ⌊−1/2⌋ = −1 and ⌊−3/2⌋ = −2.
- The cases of |·| and of [·] applied to a nowhere-defined quantity stay nowhere defined.
- Cancellation refuses a modulus or floor rather than guessing (Z3).
- **Tests:** G1–G3, including 600 generated floor cases against an independent oracle.

## L. Independent limit oracles
- The oracle-coverage record (`ORACLE_COVERAGE.json`, seed 20261214) lists 15 limit distinctions: finite;
  one-sided-only; ±∞ (not a real limit); does-not-exist; not defined near; and outside the domain.
- These are checked against values derived by hand (L1).
- The c12.26 model tests (`v0840C1226CalculusModel`) still pass unchanged.

## M. Continuity conventions and classification
- Continuity is asked only at points of the domain. A point outside it is `NOT_IN_DOMAIN`, never "discontinuous".
- At an end point, only the one-sided limit from inside is used (basis `RIGHT_SIDE_AT_LEFT_END` /
  `LEFT_SIDE_AT_RIGHT_END`).
- An isolated point of the domain is continuous (vacuous), and is reported as such.
- **Tests:** C1–C3.

## N. Algebra and whole-domain evidence
- `continuityOnDomain` reports `domain` (EMPTY / NONEMPTY / UNKNOWN) and `discontinuityEvidence` (COMPLETE / PARTIAL).
- `excludedPointsIn` uses rational roots plus a Sturm count of irrational roots. It returns null, and never a partial
  list, when completeness cannot be shown.
- The lesson's `domainOf` now throws on null; previously it silently used an empty list.
- The sufficiency counterexample ([x] + (−[x]) at 1) is still confirmed and is still not certified by the algebra.

## O. Differentiability audit
- **Fixtures A–F (D1):** derivatives are taken with the actual f(c). Differentiable implies continuous. The converse
  fails for |x|. End points use one side.
- **New:** an isolated point is `NOT_DIFFERENTIABLE` with `because: 'ISOLATED_POINT'`. Previously it was vacuously
  one-sided.
- `DerivativeState` and `DifferentiabilityVerdict` UNSUPPORTED results carry a code.
- No later derivative rule was implemented.

## P. Expression formatting
- **Reproduced (D135-09):** `x/(1/2)` was shown as `x/1/2`.
- **Correction:** a fractional or negative constant inside a division is bracketed: `x/(1/2)`, `(1/2)/x`, `x/(−2)`.
  The `given` node is written "V, where R is defined".
- **Tests:** P1–P2, 19 formatting cases. Integer coefficient formatting is unchanged.

## Q. CTY-01 instructional review
- **AIR27-CTY01-1 (MAJOR, corrected):** the checklist is now scoped to points with domain points on both sides.
  - End points use the inside limit, shown by x² on [0, 2] at 0 with the model's value.
  - The lesson states that "a side with no points of the domain is not a jump".
- **AIR27-CTY01-2 (MINOR, corrected):** the outside-course terms "hole" and "removable singularity" are placed in
  NCERT's convention.
- All twelve criteria were re-derived (`CLASS12_CALCULUS_AI_REVIEW.c12_27.json`).
- ERR-19 and ERR-20 are kept. Fig 5.3 is drawn with (−1/3, −3), and the printed tick-glyph question remains
  UNRESOLVED. Fig 5.5 draws the value (1, 0).

## R. CTY-02 instructional review
- **AIR27-CTY02-1 (MAJOR, corrected):** an inner-function-must-be-defined example was added: g(u) = 5, f(x) = 1/x.
  - It appears in explanation 5.
  - It has a guided check (cty02.g4) and a misconception entry (cty02.m5).
  - The answer is computed by the hardened model.
- The c12.26 composite-exercise correction (cty02.i4) is kept.
- Objective III.1#01.e now has worked examples we5 and we6, and checks g4 and i4.

## S. CTY-03 instructional review
- **AIR27-CTY03-1 (MINOR, corrected):** the lesson now says the corner graph shows the corner but does not decide
  differentiability; "a curve that merely looks smooth is never evidence that a derivative exists".
- ERR-21 is kept.
- No technique from CTY-04 onwards appears (H6, and the c12.26 test D5).

## T. Source safeguards
- Corrections remain PRAGATI_PROPOSED, not official NCERT errata.
- NCERT Examples 17 and 19 are cited, not reproduced.
- No CAT, Growth, Exemplar or Lab Manual content was added.
- The 29 earlier lesson fingerprints are unchanged (section AA).

## U. Trigonometric implementation deferral
- **Finding AIR27-CTY02-2 (MAJOR, corrected; supersedes AIR26-CTY02-2):** the c12.26 deferral did not teach the
  objective. The practice evidence for III.1#01.d/e (NCERT Examples 17 and 19) is trigonometric.
- **Correction:** CTY-02 now teaches the material with an original argument.
  - Continuity of sin and cos comes from the addition formulae and the Class 11 limits sin h → 0 and cos h → 1.
  - tan = sin/cos is continuous where cos x ≠ 0, which is its whole domain. π/2 is not in the domain, so tan is not
    "discontinuous" there.
  - Composites: sin(x² + 1) and |cos x|.
  - The lesson adds worked example we6, check g5 and misconception m6.
- **The computational limitation stands:** the exact model has no trigonometric nodes.
  - Every trigonometric claim is verified by hand, and the teacher note says so.
  - Section 3 of the proposal records this for the next batch.
  - The functions are never called mathematically unsupported.

## V. Graph domain and end-point verification
- **New production verifier, `verifyContinuityGraph(spec, f)`.** It runs inside `continuityGraph`, which throws on any
  problem. It checks every graph against its function, not only against itself.
- **Points:**
  - Each point is filled exactly when f(x) = y, at exact coordinates.
  - An open circle appears only at an exact finite one-sided limit.
  - A coordinate label must state the point's own coordinates (new at c12.27).
- **Breaks:**
  - Every value at a break is drawn, and every removable hole is drawn.
  - Breaks include every piece boundary, every excluded point (exact) and every point of a 1/12 grid where the model
    finds a discontinuity.
  - Asymptote guides are exactly the infinite one-sided limits.
- **Samples:**
  - Every interior sample is the exact value at its exact abscissa, within `GRAPH_SAMPLE_TOLERANCE` = 1e-6 (drawing
    only).
  - Branch ends at a break or at the window edge are checked against the one-sided limit from inside.
- **Text:** the written definition and the slope rays are re-derived from the function.
- **Not supported:** graphs whose exclusions cannot be listed exactly (irrational roots) are refused (S1). The graph
  contract supports rational exclusions only, and this is stated.
- **Negative controls (§35):** 19 graph controls, every one caught, each with its layer, in `GRAPH_NEGATIVE_CONTROLS.json`.
  - Production verifier: GN01, 02, 05, 06, 07, 09, 11, 12, 14, 16, 17.
  - Structural validator plus verifier: GN10.
  - Rendered-DOM check (`renderedAgreesWithSpec`): GN03, 04, 08, 13, 15, 18.
  - Ownership snapshot plus verifier: GN19, an outdated expression after the caller mutates the rule.
- **Renderer mutations:** 7 mutations of the renderer and verifier SOURCE were run in an isolated copy, and all 7 were
  detected (`ADVERSARIAL_RENDERER_CONTROLS.json`): open rendered filled; filled rendered open; branches merged; minus
  dropped; asymptotes not drawn; points reflected; the label check removed.

## W. Required representation product presence
- **Fig 5.1:** filled (0, 1), open (0, 2), definition "1, if x ≤ 0 / 2, if x > 0".
- **Fig 5.2:** open (0, 1), filled (0, 2), three-case definition.
- **Checks (F2):** the left-hand and right-hand limits are exact, there are two branches drawn left to right, and the
  break is at 0 with no asymptote.
- **Three layers:**
  1. Semantic data: verified by the verifier.
  2. Renderer consumption: verified by the rendered-DOM check (F1).
  3. Browser-visible presence: confirmed by the Chapter 5 walk and the inspected screenshots (section X).

## X. Responsive browser evidence
- **Chapter 5 at all five widths (320, 390, 768, 1024 and 1440 px):** 15 runs (3 artifacts × 5 widths), 0 problems. Thirty screenshots were taken.
- **Screenshots read** (`SCREENSHOT_INSPECTION.json`):
  - Open and filled points are distinct, and the isolated value and the hole are visible.
  - Every negative tick is signed. The 1/x asymptote guide is drawn, and braces render.
  - The new checks g4 and g5 appear in the live Try-it stage.
  - Nothing is clipped.
  - One observation needed no change: at 320 px the "−1" tick of the hole graph sits on the line. Its halo keeps it
    readable.
- The renderer is unchanged from c12.26, so its phone-width and Firefox fixes are preserved.

## Y. Granularity findings
- Challenged independently:
  - CTY-01 teaches local continuity at a point, including end points.
  - CTY-02 teaches continuity on a domain, the algebra of continuous functions and composition (now including the
    trigonometric functions).
  - CTY-03 teaches differentiability and its relationship to continuity.
- Prerequisite recall in each lesson is limited to its prior-knowledge check and named links. The end-point clause in
  CTY-01 is one sentence that previews Definition 2; it does not teach it.
- No split or merge is warranted. One unit to one artifact is kept.
- One-unit-to-multiple-artifact mapping is product-validated. Multiple-unit-to-one-artifact mapping remains
  unvalidated.
- Granularity question C12-Q4 stays OPEN.

## Z. Public-build verification
- **Default public build** (index `10c76930…`): 0 of 291 draft sections found. The denominator is derived from
  discovery; it is not hardcoded.
- **Explicit `build:public`:** 0 of 291 found.
- **Preview positive control:** 291 of 291 drafts present (the build protection is genuinely switched, not vacuous).
- **Adversarial builds:** 9 of 9 cases pass (1, 2, 3, 3b, 4, 5, 6, 7, 8), and no `.env.local` was left behind.
- **Calculus bundle scan:** 72 files, 0 problems. It found none of the CTY artifact ids, graph ids or lesson phrases.
- **Class 12 public-safe walk:** 0 problems.
- None of this is application security verification.

## AA. Prior-grade integrity
- The 29 pre-calculus Class 12 artifacts keep their c12.25 content digests (the c12.26 test P1, still passing).
- The only changed source files are the calculus modules (`calculusExpression.ts`, `continuity.ts`,
  `continuityFigures.ts`, `class12ContinuitySections.ts`), `class12Pilot.ts` (authorization) and two lifecycle-commented
  tests.
- No Class 11 module imports the changed calculus modules, and no Class 11 model was migrated.
- Class 11 is unchanged:
  - 93 units and 90 artifacts, 93 of 93 covered;
  - an empty queue, with 0 sent, reviewed, adjudicated and published;
  - 25 packets;
  - status AWAITING_HUMAN_REVIEW.
- The existing Class 11 immutability tests pass in the full suite.

## AB. Coverage and lifecycle
- **Totals:** 86 units (84 REQUIRED_CORE and 2 REQUIRED_PREREQUISITE) and 185 CBSE child requirements.
- **Authoring status:** 29 authored, 32 artifacts, 57 NOT_STARTED.
- **By chapter:** Ch1 6/6, Ch2 3/3, Ch3 9/9, Ch4 7/7, Ch5 3/10.
- **Open items:** II.2#05 is SATISFIED_IN_DRAFT_AUTHORING; 3 obligations are OPEN; C12-Q4 is OPEN.
- **Lifecycle:**
  - Every artifact is `authored_draft`.
  - There are 0 human-reviewed, adjudicated or published artifacts.
  - The AI review is recorded as `notHumanReview: true`, with no reviewer identities.

## AC. QA results
- **Final gate:** 196 test files, 4,015 tests, 0 failures, 0 skipped; suite exit 0; manifest verified before and after (baseline 194 / 3,948).
- **Browser walks:**
  - Chrome: 160 runs (32 artifacts × 5 widths), 0 problems.
  - Firefox: 160 runs, 0 problems.
  - WebKit: 160 runs, 0 problems.
  - Chapter 5 all widths: 15 runs (3 artifacts × 5 widths), 0 problems.
  - Glyph detector: only the planted positive controls are missing (U+E123, U+F8FF, U+20D7); every mathematical glyph used is drawn.
  - Family presence: every visual family present, families with no figure: 0 (continuity_graph: 10 roots present).
- **Math mutation controls:** 22 of 23 detected against the final source (`ADVERSARIAL_MATH_CONTROLS.json`).
  - M01–M10 are the ten c12.26 controls, re-anchored.
  - H01–H13 are new.
  - H05 survived and is an **equivalent mutant**: side resolution feeds only punctured-neighbourhood limits, and a
    nowhere-defined restriction is refused by `ratLocalSign` before the sign is read. `given(0, a)` is kept as
    defence in depth. This is recorded honestly as undetected.
- **Graph controls:** 19 of 19 detected. **Renderer mutations:** 7 of 7 detected.

## AD. Refined architecture for the remaining Chapter 5 units
See `docs/CALCULUS_CHAPTER5_PROPOSAL.md`. It covers:
- the seven units and their dependency graph;
- eight domain safeguards for any future derivative, each generalized from a c12.27 defect;
- three architecture options. Option A, a derivative checker for the rational fragment, is recommended. A rules-based
  differentiator is not recommended because of the risk of drifting into a CAS. Transcendental nodes are deferred.

Nothing in it is implemented.

## AE. Recommended next authoring batch
CTY-04 (chain rule) with CTY-09 (parametric derivatives):
- Both depend only on completed work.
- Both exercise the composition and dx/dt ≠ 0 safeguards.
- Neither needs logarithms or inverse trigonometry.

CTY-05 would follow. CTY-06, 07 and 08 should wait for an owner decision on transcendental verification.

## AF. Compact application package
- **Stage A archive:** `pragati-c12_27-calculus-model-HARDENED.zip`, SHA-256
  `693c360a0e32bc58cd4e63d8f33cc7076ac9a97a07a4520c9135816f749962ef`, 51,396,460 bytes. It is internal and not
  delivered.
- **Final archive:** `pragati-c12_27-calculus-pilot-HARDENED.zip`. An archive cannot contain its own hash, so its
  SHA-256 and size are recorded outside it: in the `.sha256` sidecar, in DELIVERY.json and in the delivery message.
  The tree inside is described completely by `CHECKPOINT_135_MANIFEST.json`.
  - It has a single `pragati/` root and contains no PNG.
  - It excludes node_modules, dist*, `__pycache__` and build evidence.

## AG. Incremental evidence package
- `pragati-c12_27-calculus-pilot-EVIDENCE.zip`, SHA-256 `135f9118a31d6389280f1e6e2dfba813e18efa1d398b3e588360b14cbfac2a62`, 55,635,675 bytes, 414 screenshots.
- It holds only this checkpoint's screenshots. Older evidence is referenced, not re-packaged.

## AH. Historical evidence linkage and retrieval
- `qa-results/c12_27-evidence/EVIDENCE_INDEX.json` gives each new file's path and SHA-256, plus linkage records:
  engine, viewport, artifact, stage, served build index SHA-256 and walk result.
- The index references both c12.26 bundles by name, SHA-256, size and delivered path, and references the c12.26 index
  by its own SHA-256. That index holds the 2,946 per-file hashes and is unchanged.
- `CUMULATIVE_EVIDENCE_INDEX.json` lists all 3,360 (2,946 from c12.26 + 414 new) externalized files with the bundle that holds each one.
- There is no circular hash: bundle SHA-256 values are recorded only in DELIVERY.json.
- **Retrieval check:** run at fresh verification over the three bundles (see section AI and DELIVERY.json); test E1 checks the index, pointers and referenced SHA-256 values in the suite.

## AI. Fresh extraction and non-mutating verification
An archive cannot contain its own result, so the fresh verification is described here and its results are recorded
outside the archive: in `pragati-c12_27-calculus-pilot-DELIVERY.json` and in the delivery message.

The application archive is checked on its own, from a fresh extraction:
- ZIP integrity and SHA-256 sidecar;
- manifest verification immediately after extraction;
- no PNG present;
- `npm ci`;
- `regenerate.sh` and the docs, then a manifest check that must show no change (non-mutating, §41);
- `tsc`;
- the full suite;
- a public build;
- manifest verification after the suite and the build.

Evidence retrieval is checked by extracting the c12.26 EVIDENCE-1 and EVIDENCE-2 bundles and this bundle, then running
`evidencePackage135.py --verify-retrieval`. Every one of the 3,360 indexed files must be present with its SHA-256,
and none may remain in the application tree. The previous archives' SHA-256 values are re-checked at packaging.

## AJ. Remaining limitations
- The expression model covers rational expressions with |·| and [·] only. It has no trigonometric, exponential or
  logarithmic nodes; those claims are verified by hand.
- Exclusion discovery is complete only for rational roots. Irrational exclusions are refused, not approximated.
- Budgets are implementation limits. A refusal says nothing about mathematical validity.
- Graph samples are floats within 1e-6, for drawing only. Verdicts never come from samples.
- H05 is an equivalent mutant that remains undetected, as argued in section AC.
- The review is AI only, with no human review. Nothing is published or deployed.
- Broader arithmetic consolidation (non-calculus modules) is not attempted.
- `SECURITY_SCAN_NOT_EXECUTED`: no application security scan was run. Passing mathematical, browser or build tests is
  not security certification.

## AK. Exact next owner authorization required
To continue Chapter 5, the owner would need to record an authorization naming the units, for example
`OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2` with `authorizedUnits: ["C12-CTY-04", "C12-CTY-09"]`. It would also
need to decide on:
- Option A, the rational derivative checker;
- whether hand verification of transcendental claims is acceptable.

Without it, nothing further is authored.

## AL. Verdict
**`CLASS_12_CALCULUS_PILOT_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION`**

Every authorized hardening obligation closed:
- nine confirmed model defects (D135-01 … D135-09) were reproduced and corrected;
- five AI-review findings were corrected;
- graph verification is against the function, with 19 of 19 graph controls and 7 of 7 renderer mutations caught;
- 22 of 23 math mutations were caught, and the one survivor is an argued equivalent mutant;
- the browser walks are green on three engines;
- the public builds leak nothing.

Qualifiers:
- three-unit calculus pilot only;
- 29 authored draft canonical units overall;
- Chapter 5 coverage 3/10;
- limited expression and reasoning architecture;
- general symbolic mathematics remains unsupported;
- broader arithmetic consolidation remains incomplete;
- AI instructional review only;
- no human review;
- no publication;
- no deployment;
- remaining 57 units not authorized.

Security: `SECURITY_SCAN_NOT_EXECUTED`. Granularity question C12-Q4 stays OPEN. Work stops here: CTY-04 to CTY-10
were not begun.
