# Checkpoint 132 — Complete Class 12 Determinants (v0.84.0-c12.24)

Verdict: **CLASS_12_DETERMINANTS_AUTHORING_FIRST_GREEN** (qualified in AF).

## A. Base archive verification
`pragati-c12_23-matrices-HARDENED.zip`, SHA-256 `d7b87e21b24c3fb0723d33a5188e91229d07b81687bb75c652be9eadaa2e8836`, 302,966,104 bytes: SHA verified; extracted fresh; all 3,250 manifest digests verified (`checkpoint131Manifest.py --verify`, aggregate `e3d2a010…`); `npm ci` exit 0. Earlier archives untouched.

## B. Exact owner authorization
`OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION` for exactly C12-DET-01 … C12-DET-07: policy question C12-Q16 (`buildPolicyRegister.py`, history 131 NOT_AUTHORIZED → 132 OWNER_DECISION_RECORDED), a batch record in `sequencingException.py` (`BATCH_C132_UNITS`, modules `class12DeterminantsSections.ts`), and `CLASS12_C132_AUTHORIZATION` in `class12Pilot.ts`. The derived effective scope is 26 units. All earlier records are preserved. Bans are lifted only in the new module `determinant.ts`; the matrix module still exports no determinant, adjugate or inverse (C1219 C5, annotated), and an export test forbids rank, general solvers, LU/echelon/null-space and symbolic determinants anywhere in `src/curriculum` (`v0840C1224DeterminantOracle` A1–A2).

## C. Owner decisions on intermediates and irrational entries
- A (large intermediates): implemented with a private exact BigInt rational; a representable final result is never rejected for a large intermediate; displayed quantities must be representable (`expansion()` refuses an unrepresentable displayed minor, so authors choose another line); nothing is rounded.
- B (irrational entries): computation is Rational-only; lessons state definitions and theorems for real matrices and say the examples are rational (DET-05 teacher note, `determinant.ts` header). No irrational, polynomial or algebraic-number system.
- C (consistency): an exact elimination classifier for square systems of order 2–3; DET-07 solving remains X = A⁻¹B. No rank curriculum or export.

## D. Determinant-domain architecture
`src/curriculum/determinant.ts` (domain) is separate from `determinantFigures.ts` (spec types, builders, validators) and `features/learn/DeterminantFigures.tsx` (renderers). It reuses `assertNumericMatrix`, `matrix()`, typed `MatrixError` (new codes `NOT_SQUARE`, `UNSUPPORTED_ORDER`, `SINGULAR_MATRIX`), resource limits, immutability (results are constructor-built frozen matrices) and `verifySuppliedInverse`. No second matrix model.

## E. Exact arithmetic design and representation boundaries
One private `BigQ` (n/d, d > 0, reduced) — never exported (A3: no export of the module is or hands out a bigint). Values leave only through `out()`: exact `Rational` or `UNREPRESENTABLE_RESULT`. `determinantFacts` reports exact sign/singularity even when |A| cannot be stored. The handoff's recommendation (1) (one accumulation) was not enough for adjugate, inverse, classifier and X = A⁻¹B, so option (2) is used; recorded in the handoff §7.

## F. Fixtures A–D and independent oracle results
`v0840C1224DeterminantOracle.test.ts` (26 tests). Oracles (test-local BigInt): Leibniz, Laplace along every row and column, Bareiss, a minor-based rank oracle, shoelace, oracle matrix products.
- A: |A| = 1 with overflowing products; inverse verified. B: |B| = 1; not singular; row-1 expansion, minors (M² − M + 1), adjoint and inverse refused as representation limits; column 3 expands. C: |diag(M, M)| unstorable, inverse diag(1/M, 1/M) returned and verified. D: |A| = M³ and adjoint entries M² unstorable, inverse diag(1/M, 1/M, 1/M) returned and verified.
- Generated (seeded, documented bounds: numerators −12…12, denominators 1…6, 25 % fractional entries, 15 % forced singular): 600 matrices of orders 1–3 (determinants, every line, minors, cofactors, adjugates, A adj A = adj A A = |A| I, inverses); 900 systems of orders 2–3 against the rank oracle with certificate checks; 400 inverse-method systems; 300 triangles. Not exhaustive.

## G. Determinant evaluation and expansion
Orders 1, 2, 3; exact zero, negative and fractional determinants; order 4+ refused as `UNSUPPORTED_ORDER` (the lessons say larger square matrices have determinants). `expansion()` returns, per term, the position, entry, sign, deleted-row-and-column submatrix, minor, cofactor and term; all six lines agree with the oracles (O2: over 1,500 lines checked). Computation uses the six-term expansion; DET-02 teaches row/column expansion explicitly.

## H. Minors and cofactors
One-based; checkerboard signs; submatrix, its determinant, the minor and the cofactor are distinct objects; the order-1 adjugate uses the empty-minor convention internally only (`minor`/`cofactor` refuse order 1). DET-04 teaches the "own cofactors / another row's cofactors = 0" fact; ERR-15 named as Pragati's correction.

## I. Triangle area and collinearity
`triangleArea` builds the vertex matrix with exact `matrix()` (floats and marked approximate values refused) and returns signed Δ (or null if unstorable), area ½|Δ| and collinearity. Required fixtures: (0,0),(4,0),(0,3) area 6; reversed order area 6 with Δ = −12; collinear (1,2),(3,6),(−2,−4) area 0; duplicate vertex area 0; (1/2,0),(3/2,0),(0,2/3) area 1/3 (shoelace oracle). A huge Δ does not block a storable area (T3).

## J. Adjugate, singularity and inverse computation
adj A = transpose of the cofactor matrix (tests show a case where the untransposed matrix differs). `tryInverse`: `SINGULAR` exactly when |A| = 0; `UNREPRESENTABLE` (with position) when an inverse exists but an entry cannot be stored; `INVERSE` only after a two-sided `verifySuppliedInverse`. The inverse is computed entry by entry from the private adjugate and determinant, so fixtures C and D succeed.

## K. Consistency classifier
`classifySystem(A, B)` (square, order 2–3): |A| ≠ 0 → UNIQUE (solution); |A| = 0 and (adj A)B ≠ O → NONE; otherwise exact Gauss–Jordan with row exchanges, nonzero pivots, no tolerances → NONE with multipliers λ (λ′A = O, λ′B = c ≠ 0, i.e. "0 = c"), or INFINITE with a solution X₀ and a nonzero N (AN = O). Each piece is null if unstorable; the kind never depends on storage (K4). 900 generated systems agree with the rank oracle; every certificate is checked independently.

## L. Mandatory DET-06 counterexamples
A = diag(1, 0, 0): B₁ = (1, 1, 0)′ → NONE (equation 2 reads 0 = 1; multipliers (0, 1, 0)); B₂ = (1, 0, 0)′ → INFINITE (x = 1; y, z free). Both have |A| = 0 and (adj A)B = O (adj A = O). Both are a single student-facing worked example (det06.we4) and a figure; a rank-1 3 × 3 example with (adj A)B = O and no solution (det06.we5) and a singular system with (adj A)B ≠ O (det06.we2, g2) are also taught.

## M. DET-07 inverse-method verification
Every DET-07 answer equals Cramer's rule in the oracle and satisfies AX = B (C1224 Lessons S3); examples cover 2 and 3 variables, negative coefficients, fractional solutions (5/7, −3/7; 1/3, 2/3, 8/3), zero coefficients and jumbled variable order. ERR-16 (|A| = 9 with [1 −2 1]) and ERR-17 (the two corrected matrices multiply to I; solution (0, 5, 3)) are verified (Oracle S2) and named in teacher notes as Pragati's corrections; the defective renderings never appear. Fixture B as a system: A⁻¹ cannot be displayed, A is not singular, X = (1, 0, 0) is exact (Oracle S3).

## N. Per-unit instructional coverage
Eight artifacts, one canonical unit each (DET-05 split in two):

| Artifact | Unit | Requirements |
|---|---|---|
| `ncert_lemh1_s4_2_order_one_two_lesson` | DET-01 | II.2#01.a, II.2#01.c |
| `ncert_lemh1_s4_2_3_order_three_lesson` | DET-02 | II.2#01.b |
| `ncert_lemh1_s4_3_triangle_area_lesson` | DET-03 | II.2#03.a–c |
| `ncert_lemh1_s4_4_minors_cofactors_lesson` | DET-04 | II.2#02.a–c |
| `ncert_lemh1_s4_5_adjoint_lesson` | DET-05 | II.2#04.a–b |
| `ncert_lemh1_s4_5_inverse_lesson` | DET-05 | II.2#04.c–d |
| `ncert_lemh1_s4_6_consistency_lesson` | DET-06 | II.2#05.a–c |
| `ncert_lemh1_s4_6_1_inverse_method_lesson` | DET-07 | II.2#06.a–b |

Each has prerequisite activation, definitions, explanations, worked examples, figures, misconceptions (determinant vs matrix; bars vs modulus; negative Δ vs area; minor vs cofactor; cofactor matrix vs adjoint; zero determinant vs zero matrix; singular vs inconsistent; zero adjoint product vs consistency; representation overflow vs non-existence), checks with feedback, reasoning and a summary. Removed "properties of determinants" content is not taught.

## O. Source errata and safeguards
Every typed mandatory check of DET-01 … DET-07 has an applied safeguard (C1216 test 10; C1224 B2): ERR-03 (preview not reproduced), ERR-18 (stale exercise references named, not set), ERR-15 (stale "Example 21" → Example 10), ERR-16 and ERR-17 (ERRATUM and UNRESOLVED_SOURCE_ELEMENT; corrected matrices), ERR-57 (teaching gap; inconclusive case decided by elimination), II.2#05 (PARTIAL_CBSE_REQUIREMENT), the DET-06 math fixture (C1224 S2 checks every fixture system), domain restrictions (square only; ≤ 3 × 3; area is |·|; inverse iff |A| ≠ 0; consistency only / unique solving; two or three variables) and architecture dependencies. No NCERT Chapter 4 matrix is reproduced (B6). Corrections are Pragati's, never official NCERT errata.

## P. II.2#05 disposition
Inspected against brief §28 and recorded in `class12-source/inspection/CLASS12_OBLIGATION_SATISFACTION_C132.json`: singular inconsistent (we2, we4, we5, g2, i4), singular with infinitely many (we3, we4, g3, i3), number-of-solutions reasoning, the inconclusive adjoint case, a complete decision procedure, independently verified examples, checks with feedback. `authoringObligations.py` applies it only when the generated ledger shows that artifact teaching DET-06 as a draft with an objective carrying II.2#05.c; the builder and validator accept `SATISFIED_IN_DRAFT_AUTHORING` only under the same condition (M10/M17 mutations still rejected). Status: **SATISFIED_IN_DRAFT_AUTHORING** — draft content, AI-inspected; not human-reviewed mathematical alignment and not publication.

## Q. Remaining three obligations
III.4#02 (parabola area application), IV.1#03 (parallel-vector reasoning), IV.1#08 (external division): OPEN, unchanged.

## R. AI instructional review
`class12-source/CLASS12_DETERMINANTS_AI_REVIEW.c12_24.json` (notHumanReview: true). Every artifact read in full (rendered from the model) and every worked answer and check re-derived (C1224 Lessons B3–B5, S1–S3). Findings: AIR24-DET02-1 (MINOR, author self-check: row-1 example had trivial minors), AIR24-DET02-2 (MINOR, found in a 320 px screenshot: flattened exponent "(−1)^(i+j)"), AIR24-DET05A-1 (MINOR, wording), AIR24-DET06-1 (MINOR, prompt without unknowns), AIR24-DET05B-1 (MAJOR, found in a 320 px screenshot: the two inverse figures were labelled "P =" and "Q =", stating P = P⁻¹; renamed N and R with captions N = P⁻¹ and R = Q⁻¹; Lessons B8 is the regression guard), AIR24-DET07-1 (OBSERVATION, next step implied an unauthorized chapter), AIR24-DET03-1 (OBSERVATION, drawing-only floats; no change). Totals: 1 MAJOR, 4 MINOR, 2 OBSERVATION; all MAJOR and MINOR findings corrected. The MAJOR finding was missed by the DOM auditor because the label was internally consistent with its own matrix; it was caught only by reading the rendered figure, which is why screenshot reading stays part of review. All corrections are verified present and the superseded wording absent (R1). Earlier review histories untouched. No HUMAN_REVIEWED, ADJUDICATED or PUBLISHED transition.

## S. Granularity findings
`GRANULARITY_DECISIONS_C132` (in the generated granularity ledger): DET-01/DET-02 separate; DET-04 separate from DET-02 without repeating the procedure; **DET-05 split into two complementary artifacts** (GR-030; union coverage II.2#04.a–d tested); DET-06/DET-07 separate (classification by elimination versus solving by X = A⁻¹B). No many-units-to-one artifact. Granularity question C12-Q4 stays OPEN.

## T. Mathematical representation contracts
Three new families registered in `representationContract.ts`, the visual union, the validator and the renderer: `determinant:expansion` (cross / expansion / minor modes), `coordinate:triangle-area`, `matrix:system`. Original, not source-mandated (L-4.CROSS and L-4.ADJ2 are optional support). For each: (1) semantic data validated against the model (every Chapter 4 visual validates); (2) renderer consumption — a component audit re-derives minors, cofactors, terms, totals and areas from the DOM with BigInt fractions and catches 12 planted defects (C1224 P0–P1); (3) browser-visible content — section V. Determinant bars (side borders only) are drawn differently from matrix brackets (corner borders), checked from classes (V2) and computed styles (walker).

## U. Browser product presence and responsive evidence
All runs below are on one served preview build, index `d696af3e6629` (rebuilt after the N/R correction; every earlier run on `d7552446c311` is superseded and not cited).
- Acceptance walk, registry-derived denominator: Chrome 145 runs, Firefox 145, WebKit 145 = 435 runs, 0 problems (`class12-source/inspection/CLASS12_PILOT_BROWSER_QA.c12_24{,.firefox,.webkit}.json`).
- Chapter 4 at all five widths (320, 390, 768, 1024, 1440): 8 artifacts × 5 = 40 runs, 0 problems (`qa-results/c12_24-browser/CHAPTER4_ALL_WIDTHS.json`, shots in `shots-ch4-all-widths`).
- Walker additions for Chapter 4: empty and clipped cells (including ancestor clipping), bars vs brackets from computed borders, deleted/pivot/surviving cells, minor, cofactor, sign and term values, written total, triangle area, vertices and labels, equation count and coefficient rows.
- Negative controls: 16/16 fire at 5/5 widths (3 retained matrix controls, 13 Chapter 4 controls), with layer record `qa-results/c12_24-determinants/NEGATIVE_CONTROLS.json`.
- Glyph control: every Chapter 4 glyph (ⁱ ʲ ⁺ ³ ⁴ ⁵ ⁶ Δ | ₄) drawn; private-use and combining-arrow positive controls reported missing, as they should.
- All-family presence: every registered family has a figure (0 missing).
- Screenshots read by eye at 320 px and WebKit 1440 px; the DET-05 inverse page now shows N = P⁻¹ and R = Q⁻¹.

## V. Public-build protection
- Adversarial default-build cases 1, 2, 3, 3b, 4, 5, 6, 7, 8: 9/9 pass (`qa-results/c12_24-build/ADVERSARIAL_DEFAULT_BUILD.json`).
- Default build and explicit public build (index `b02dd2ed7eb5`, served and verified): 0 of 288 drafts exposed, 0 problems; the denominator 288 is derived by the scanner, not hard-coded.
- Class 12 public-safe check: 0 problems.
- Preview positive control (index `d696af3e6629`): 288/288 drafts present, 0 problems.
- Public-build protection was not weakened; no deployment was made.

## W. Prior-class integrity
Class 11 tree digest `f3d2f242…` unchanged (C1211/C1212); 93 units, 90 artifacts, 93/93, empty queue, sent/reviewed/adjudicated/published 0, 25 packets, AWAITING_HUMAN_REVIEW. All 21 earlier Class 12 artifacts keep their content digests (C1219 L1, C1222 S5 — lifecycle-aware only for added Chapter 4 artifacts). Frozen prior-grade content untouched; no unrelated arithmetic module migrated.

## X. Coverage and lifecycle
86 units; 26 authored drafts; 60 NOT_STARTED; Chapters 1–4 at 6/6, 3/3, 9/9, 7/7; 29 distinct artifacts (derived); II.2#05 satisfied in draft; 3 obligations OPEN; 0 human-reviewed, adjudicated or published. No unrelated queue entry consumed; Exemplar and Lab Manual deferred. Not a claim that the CBSE programme is complete.

## Y. QA results
Final gate (regenerate, docs, manifest stage and verify, `tsc`, full suite, manifest verify): typecheck clean; 190 test files, 3,842 tests, all passing; manifest verified before and after the suite (no tracked evidence mutated by ordinary verification). Browser: 435/435 acceptance runs and 40/40 Chapter 4 width runs with 0 problems; 16/16 negative controls fire; 9/9 adversarial build cases pass; 0/288 drafts in public builds; 288/288 in preview. `SECURITY_SCAN_NOT_EXECUTED`: no authorized security scan was performed, and no HawkScan credentials were requested, invented or exposed.

## Z. Stage archive hashes
| Stage | Archive | SHA-256 | Bytes |
|---|---|---|---|
| A — infrastructure | `pragati-c12_24-determinants-infrastructure-FIRST-GREEN.zip` | `e0e1c6a18370ba95aa2210d8fe7068c2e54177232e17ad1e944d1a3140bbfd73` | 303,121,478 |
| B — DET-01 … DET-04 | `pragati-c12_24-determinant-methods-FIRST-GREEN.zip` | `def7154f5c8d2835b11ee175faedf7132108fd16804ce682c97c340dfeb17cd0` | 303,157,048 |
| C — DET-05 … DET-07 | `pragati-c12_24-determinants-authoring-FIRST-GREEN.zip` | `5a1774fb23c8056d86ebf107279927b0b47a01714fab279f9aef7a40e427eb40` | 303,194,660 |

## AA. Final archive
`pragati-c12_24-determinants-FIRST-GREEN.zip`. Its size and SHA-256 cannot be written inside itself: they are in the sidecar `.sha256` and the delivery message.

## AB. Fresh extraction and non-mutating verification
Performed on the delivered ZIP after packaging (ZIP integrity, SHA, manifest before and after regeneration and after the suite, `npm ci`, typecheck, full suite); reported with the delivery.

## AC. Remaining mathematical and arithmetic limitations
- Orders above 3 are refused (`UNSUPPORTED_ORDER`), not computed.
- Rational-only computation; irrational entries are not representable.
- Displayed quantities must fit the safe-integer Rational format; larger exact values are refused, never rounded (fixture B: inverse not displayable).
- Field-copy / JSON provenance loss unchanged; the ten independent arithmetic modules remain unmigrated.
- The triangle figure uses floating point for drawing positions only.

## AD. Calculus architecture planning handoff
`docs/CALCULUS_ARCHITECTURE_HANDOFF.md` (planning only): needs for expressions, variable binding, exact domains, exact one-sided limits for the source's families, piecewise functions, continuity verdicts with evidence and derivative rules over a small closed expression type; a recommended order; constraints. Nothing implemented; no AST introduced; Chapter 5 not begun.

## AE. Recommended next checkpoint
Targeted Chapter 4 hardening: an independent review of the eight artifacts, a second look at the DET-05 split and the II.2#05 evidence, responsive review of 3 × 3 adjoint/inverse figures, and the bracket rendering of wide matrices in `matrix_equation`. It needs owner authorization; Continuity and Differentiability is not begun.

## AF. Verdict
**CLASS_12_DETERMINANTS_AUTHORING_FIRST_GREEN**, qualified: Chapter 4 core textbook Learn scope only (C12-DET-01 to C12-DET-07, eight artifacts); 26 authored draft units overall; II.2#05 satisfied in draft authoring, with III.4#02, IV.1#03 and IV.1#08 still OPEN; broader arithmetic consolidation incomplete; Rational-only computation; AI instructional review only, no human review; no publication; no deployment; the remaining 60 units are not authorized; `SECURITY_SCAN_NOT_EXECUTED`. Granularity question C12-Q4 stays OPEN. Work stops here: the recommended next step is targeted Chapter 4 hardening, and Continuity and Differentiability is not begun.
