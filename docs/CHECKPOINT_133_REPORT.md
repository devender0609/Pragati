# Checkpoint 133 report — Class 12 Determinants: mathematical and product hardening (v0.84.0-c12.25)

AI work only. No human review was initiated or recorded, nothing was published or deployed, and no canonical unit was
authored. Granularity question C12-Q4 stays OPEN.

## A. Base archive verification
`pragati-c12_24-determinants-FIRST-GREEN.zip`, SHA-256 `c95291d8e13077ebfb590533fcb6d1e344e9ce95cd840283f57cdee126f1b68f`
(358,418,721 bytes): the SHA sidecar matched, the checkpoint 132 manifest verified (3,729 files, unchanged), and `npm ci` succeeded in a
fresh extraction. Every earlier archive in the outputs folder is unchanged (SHA re-checked at packaging).

## B. Exact owner authorization
`OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_HARDENING` is recorded as policy C12-Q17 (`tools/class12/buildPolicyRegister.py`,
history: 132 NOT_AUTHORIZED → 133 OWNER_DECISION_RECORDED), as a hardening record with no units in
`tools/class12/sequencingException.py`, and as `CLASS12_C133_AUTHORIZATION` (no units) in `class12Pilot.ts`. Every earlier
record is preserved (C1219 A1 now lists all three later hardening records). Package version `0.84.0-c12.25-determinants-hardened`.

## C. Determinant runtime-validation findings
All 14 public entry points were challenged (Hardening V1–V4: 315 malformed-input combinations, plus 11 selectors, 24 indices,
8 right-hand-side shapes, 22 malformed triangles and out-of-scope orders). Every refusal is a typed `MatrixError` from the
hardened matrix validator; **no untyped exception was found, before or after** (c12.24 probe: none). Categories are kept
apart and documented in `determinant.ts`: invalid input (MALFORMED_MATRIX, MISSING_ENTRY, RAGGED_ARRAY, INVALID_DIMENSION,
NON_EXACT_ENTRY, SYMBOLIC_ENTRY, APPROXIMATE_ENTRY, INVALID_INDEX, INCOMPATIBLE_ORDER), unsupported order (NOT_SQUARE,
UNSUPPORTED_ORDER), singularity (SINGULAR / SINGULAR_MATRIX) and unstorable output (UNREPRESENTABLE / UNREPRESENTABLE_RESULT).
The provenance limitation stands and is tested (V4): a field copy of a marked approximate value is accepted.

## D. Expansion immutability
**Confirmed defect (DET-HARD-01), reproduced on unmodified c12.24** (`qa-results/c12_25-determinants/REPRODUCTION_c12_24_RUNTIME.json`):
`expansion()` returned the caller's own entry object; mutating a valid structural matrix after the call changed the recorded
entry from 2 to 99 while the minor, term and determinant stayed as computed. Corrected: entries are copied out with `out()`.
Hardening I2 checks 11 returned structures: none reaches a caller-owned object, all are deep-frozen, and no caller object is
frozen as a side effect.

## E. Exact intermediate and output-boundary verification
The private BigQ arithmetic was audited against `exactRational.ts` (EXACT_ARITHMETIC_DEBT_REGISTER §9): normalized, positive
denominator, gcd-reduced, exact zero, signs, + − × ÷ all agree; differences are by design (unbounded intermediates) or in error
codes. No determinant, minor, cofactor, inverse entry or classification is decided with Number arithmetic; the only `Number()`
converts an already-checked safe BigInt. Fixtures A–D re-verified independently (Hardening X1–X5). **Displayed intermediates:**
the order-2 helper `cross()` claimed to show the two products but skipped them; it now shows them, computed with the shared exact
`rMul`, which refuses (never rounds) an unstorable product — |M M−1; M+1 M| = 1 with M = 2⁵² is refused for display (E2). Order-3
displays show entries, minors, cofactors and terms, each from `expansion()`'s checked outputs; no other displayed product exists.

## F. Triangle-area and collinearity findings
**Confirmed defect (DET-HARD-02):** for P(0,0), Q(2⁵²,0), R(0,2⁵²) `triangleArea()` threw because the area 2¹⁰³ cannot be stored,
losing the exact verdict "not collinear". Smallest correction: a new `triangleFacts()` (Δ nullable, orientation, area nullable,
collinear exact, distinctVertices); `triangleArea()` keeps its contract after auditing its three callers. Tested: Δ unstorable
with storable area, orientation reversal, duplicates (not three distinct points), distinct collinear points, rational, negative
and large coordinates, 150 generated triangles against a Leibniz oracle, malformed points.

## G. Minor, cofactor and adjugate audit
450 generated matrices (orders 1–3, 30% fractional, 30% forced singular) against test-local oracles: 1,950 minor/cofactor
checks, one-based indices, row/column deletion, (−1)^(i+j), submatrix vs minor, adj = (cofactor matrix)′, A adj A = adj A A = |A| I
(checked internally also where neither side is storable: fixture D), order-1 adj [a] = [1].

## H. Inverse mathematical verification
Singularity decided exactly (60 singular cases); 390 inverses verified two-sided by independent products; fixtures: B →
UNREPRESENTABLE (never SINGULAR), C and D → storable inverses with unstorable determinant/adjugate; large cancellation
[[M, M−1], [M+1, M]] → inverse [[M, 1−M], [−M−1, M]]; operands unchanged.

## I. Consistency classifier audit
450 generated systems (349 UNIQUE, 71 INFINITE, 30 NONE) against a minor-based rank oracle; all-zero A with B = O (three free
unknowns) and B ≠ O; proportional and non-proportional dependent equations, with fractions; pivot row exchanges; no tolerance
anywhere. `freeUnknowns` added: a single null direction describes every solution only when it is 1 (diag(1,0,0) with B₂ has 2).

## J. Independent consistency witness verification
`classifySystem()` now re-checks every witness against the ORIGINAL A and B in exact arithmetic before returning it (UNIQUE:
AX = B; NONE: λ′A = O, λ′B ≠ 0 and the constant equals λ′B; INFINITE: AX₀ = B, AN = O, N ≠ O) and asserts that |A| = 0 with
(adj A)B ≠ O never reaches the consistent branch. `witnessStorable` is kept; `witnessRepresentation` ('STORED' |
'EXISTS_NOT_STORABLE') says in words that an unstorable witness is a representation limit (C9). Deliberate breakage: dropping
the sign of N is caught by the internal check, and with that check disabled, by the independent tests.

## K. Inverse-method solution verification
Fixture B with B = its first column: `solveByInverse` returns SOLVED, X = (1, 0, 0) exactly, inverse null — never inconsistent or
singular (K1); 349 generated nonsingular systems: AX = B and X = A⁻¹B (left multiplication) checked independently (K2). Every
student-facing DET-07 example keeps a displayable inverse and the inverse method.

## L. Eight-artifact instructional review
Every artifact was read in full and every worked answer and check re-derived by hand (listed per artifact in
`class12-source/CLASS12_DETERMINANTS_AI_REVIEW.c12_25.json`) and by the oracles. Each artifact has twelve criterion-specific
entries (no sentence repeated across criteria — C1225 Lessons R1). New findings (none MAJOR, 6 MINOR, 3 OBSERVATION, all
corrected): AIR25-DET01-1 order-2 products skipped; AIR25-DET02-1 signed minors shown as factors before cofactors exist (DET-02,
DET-03); AIR25-DET03-1 a removed determinant property used as a reason; AIR25-DET03-2 repeated vertex vs three distinct points;
AIR25-DET04-1 alien-row identity without its conditions; AIR25-DET05A-1 K/J/M letters never related in captions; AIR25-DET06-1
"The equations agree" wording; AIR25-DET07-1 J figure's ambiguous referent and implied A⁻¹; AIR25-REP-1 brackets drawn as closed
boxes. History reconciled without double counting: 6 c12.24 findings corrected by implementation, AIR24-DET03-1 was no defect
(documented by design), and the c12.24 bracket limitation — documented then, **implemented now** (documentation had not fixed it).

## M. Source safeguard verification
ERR-03 (DET-01 teacher note), ERR-15 (DET-04), ERR-18 (DET-02), ERR-16 and ERR-17 (DET-07; source-FILE defects, print status
undetermined — no claim that the printed book was inspected) and ERR-57 (DET-06) are present; ERR-16's corrected |A| = 9 and
ERR-17's product I re-derived by hand. "Stated without proof" claims for Theorems 1–3 match the folio readings (ch04.json).

## N. II.2#05 obligation audit and negative controls
Independently verified: DET-06 teaches singular consistent (we3, we4/B₂, g3, i3) and singular inconsistent systems (we2, we4/B₁,
we5, g2, i4), names (adj A)B = O as INCONCLUSIVE and shows it both ways, and gives elimination reasoning and feedback.
**`SATISFIED_IN_DRAFT_AUTHORING` is preserved** (AI inspection, not human review); III.4#02, IV.1#03, IV.1#08 stay OPEN.
Strengthened: the generator now requires every cited item to still be attached to an objective (`missing_evidence_items`), and a
TS validator checks that each cited system appears in its item, has the claimed exact classification (production classifier
AND an independent rank oracle) and that the item states the outcome, plus a sentence rule against false decisive statements.
Controls (`OBLIGATION_NEGATIVE_CONTROLS.json`): 6/6 structural (generator + decomposition validator) and 6/7 content controls
detected; the seventh — wrong but plausible elimination reasoning — is **not detectable automatically** and is recorded as
needing instructional review. Structural completeness is not instructional quality.

## O. DET-05 granularity evaluation
The split is preserved on evidence: disjoint children (II.2#04.a–b / c–d), distinct goals, ≥ 6 checks each, the inverse lesson
reuses adj Q ("previous artifact") without re-teaching cofactor construction. DET-01/02, DET-02/04 and DET-06/07 separations
re-examined and kept. Seven units, eight artifacts. One-unit-to-multiple-artifact is product-validated (MAT-04, DET-05);
multiple-unit-to-one-artifact is still not validated. C12-Q4 stays OPEN.

## P. DET-07 prerequisite reconciliation
The canonical edge DET-06 → DET-07 stays HELPFUL. `prerequisiteSectionIds` means "content that may be assumed"; no student-facing
code reads it (Q3 scans src/features), so DET-06 is not an access blocker. DET-07 reuses DET-06 vocabulary in three places,
recorded separately as `C12_DET_ARTIFACT_DEPENDENCIES` (MAY_ASSUME_VOCABULARY); the granularity record now says so. Catalogue
order keeps DET-06 before DET-07 as a recommendation. The canonical decomposition was not modified.

## Q. Representation and matrix-bracket corrections
Shared renderers (MatrixArrayFigure, MatrixProductFigure, the bracketed arrays of DeterminantFigures) now draw square brackets as
side strokes with short corner serifs (`features/learn/matrixBrackets.ts`); determinant bars are unchanged (side strokes only).
Captions now name K, J, M and S. The c12.24 N = P⁻¹ / R = Q⁻¹ correction is preserved and re-inspected with its worked examples.

## R. Deliberate-breakage results
Stage A: 10/10 mutations of determinant.ts and the lesson helper caught (`DELIBERATE_BREAKAGE_STAGE_A.json`). Representation:
24/24 browser controls fire at 5/5 widths (16 retained + 8 new: determinant with bracket serifs, matrix with bars only, closed
box, wrong expansion row, wrong deleted column, clipped fraction, wrong vertex coordinates, plausible wrong equation); model
controls catch a dropped caption letter and a wrong inverse name. Of the 15 defects in brief §29, 14 are detected by an
exercised layer; a caption that keeps the letter but names the wrong matrix is not (review-only). The walker gained
computed-style delimiter checks, vertex-label and equation-versus-matrix checks, and clipped-entry checks for matrix arrays.

## S. Responsive Chapter 4 evidence
All Chapter 3 and 4 artifacts (18) at 320/390/768/1024/1440: 90 runs, 0 problems, with screenshots
(`qa-results/c12_25-browser/CHAPTERS_3_4_ALL_WIDTHS.json`, `shots-ch3-ch4-all-widths`). Inspected by eye: adjoint (1440),
matrix equations (320), matrix products (320), DET-07 (320). The DET-07 figure shows J = adj A with the scalar 1/|A| stated; it
does not claim to show A⁻¹, which is written out in the steps.

## T. Public-build verification
Adversarial environment cases 1, 2, 3, 3b, 4–8: 9/9 pass. Default and explicit public builds (index `6c6aca061795`): 0 of 288
drafts, 0 problems; Class 12 public-safe check 0 problems; preview positive control (index `3f1405ad8f2c`) 288/288. Denominator
derived by the scanner. The browser marker check now normalizes no-break spaces on both sides (W1–W2) instead of weakening math
formatting. Marker scanning is leak evidence for these payloads, not a general security guarantee. Not deployed.

## U. Browser results and limitations
One served preview build (index `3f1405ad8f2c`): Chrome 145, Firefox 145, WebKit 145 = 435 runs (29 artifacts × 5 widths,
denominator from the registry), 0 problems; glyph control (all used glyphs drawn; the three positive controls reported missing);
all-family presence 0 missing. Headless engines only: no Safari, real-device or screen-reader testing.

## V. Remaining arithmetic and provenance debt
Two exact-rational implementations (bounded public core, unbounded private BigQ); ten independent arithmetic modules still
unmigrated; per-object approximate provenance lost by field copies and JSON; Rational-only determinant computation; orders ≤ 3.

## W. Refined calculus architecture proposal
`docs/CALCULUS_ARCHITECTURE_HANDOFF.md` (planning only): inspected assets (float-based limits/derivative models), seven separate
capabilities, eight candidate result states, the exact contract for polynomial pieces, rational functions with removable holes,
|x| and [x] as pieces, piecewise definitions, one-sided limits and derivatives, continuity at interior points and endpoints.

## X. Recommended first calculus pilot and exact authorization required
C12-CTY-01, -02, -03 (SEMANTIC_CHECKING; ERR-19/20/21), with explicit unsupported cases and oracles; CTY-04–10 follow the
pilot's evidence. Proposed wording `OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT` is in §9 of the handoff. Nothing implemented.

## Y. Prior-grade integrity
The outside-footprint source pin (C1214 test 18) is unchanged apart from the one declared new file; the 21 pre-Chapter-4 Class 12
artifacts keep their fingerprints (the renderer change is presentation only — no lesson definition changed); Classes 1–11 suites
pass unchanged; Class 11 stays 93 units / 90 artifacts / 93 of 93 covered / review packets intact / AWAITING_HUMAN_REVIEW with
sent, reviewed, adjudicated and published all 0.

## Z. Coverage and lifecycle
86 canonical units; 26 authored drafts; 29 artifacts; 60 NOT_STARTED; Chapters 1–4 fully authored within current scope;
II.2#05 satisfied in draft; three obligations OPEN; 0 human-reviewed, 0 adjudicated, 0 published. Queue not consumed; no
calculus unit authored; Exemplar and Laboratory Manual deferred.

## AA. QA results
Final gate (regenerate, docs, manifest stage and verify, `tsc`, full suite, manifest verify): typecheck clean; 192 test files discovered and executed once each, 3,903 tests, 0 failures, 0 skipped, suite exit 0; manifest verified before and after the suite. Stage A gate: 191 files / 3,872 tests. Browser and build figures in §S–§U.

## AB. Stage archive hashes
| Stage | Archive | SHA-256 | Bytes |
|---|---|---|---|
| A — determinant model | `pragati-c12_25-determinant-model-HARDENED.zip` | `c2c452d34f74162335e10c3bff331abd410820967b10c98a168038f20d92ba90` | 358,593,981 |

## AC. Final archive filename, size and full SHA-256
`pragati-c12_25-determinants-HARDENED.zip`; its size and SHA-256 are in the sidecar `.sha256` and the delivery message (an archive
cannot contain its own hash).

## AD. Fresh extraction and non-mutating verification
Performed on the delivered ZIP after packaging (ZIP test, SHA, manifest after extraction, `npm ci`, manifest before and after
regeneration, typecheck, full suite, manifest after the suite); reported with the delivery.

## AE. Evidence-retention recommendation
Screenshots grew from 47 MB (c12.23) to 58 MB (c12.24) to 69 MB (c12.25) per checkpoint, all retained. For larger batches:
keep full-width screenshot sets only for artifacts whose source or renderers changed, plus 320 and 1440 for everything else;
store per-run JSON for all runs; record each screenshot's SHA-256 in the manifest and move older checkpoints' image sets into
a separate evidence archive referenced by hash, rather than re-including them in every source archive. Nothing was deleted here.

## AF. Remaining blockers
None for this checkpoint's authorized scope. Outside it: human review (deferred by the owner), the three OPEN obligations, the
60 unauthorized units, and the calculus pilot authorization.

## AG. Verdict
**CLASS_12_DETERMINANTS_HARDENED — AWAITING_CALCULUS_PILOT_AUTHORIZATION**, qualified: Chapter 4 core textbook Learn scope; 26
authored draft units overall; II.2#05 satisfied in draft (independently re-verified by AI inspection); three authoring
obligations remain OPEN; Rational-only numerical determinant computation; broader arithmetic consolidation remains incomplete;
AI instructional review only; no human review; no publication; no deployment; remaining 60 units not authorized; calculus
architecture remains planning-only; `SECURITY_SCAN_NOT_EXECUTED` (no authorized scan; no HawkScan credentials requested,
invented or exposed). Granularity question C12-Q4 stays OPEN. Work stops here; Continuity and Differentiability is not begun.
