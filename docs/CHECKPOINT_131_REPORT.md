# Checkpoint 131 — Matrices mathematical and product hardening (v0.84.0-c12.23)

Verdict: **CLASS_12_MATRICES_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION** (qualified in AD).

## A. Base archive and SHA
`pragati-c12_22-matrices-FIRST-GREEN.zip` (the brief calls it `…-FIRST-GREEN-1.zip`; same bytes), SHA-256 `c5b46a5781d3ce4deb2ead2bc973651ce6701a4661c8591fabf9d773779e9c13`, 257,940,346 bytes. Extracted fresh; `npm ci`. Earlier archives were not touched.

Stage A milestone (delivered earlier in this checkpoint): `pragati-c12_23-matrix-model-HARDENED.zip`, SHA-256 `e3a41ff5af5d134c66c703777a244d0b0be781c4913bda875de6aa8def5cc267`, 258,078,697 bytes; suite 185 files / 3,751 tests green, manifest verified.

## B. Exact owner authorization
`OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING`, recorded as policy question C12-Q15 (`tools/class12/buildPolicyRegister.py`) and as the third `hardeningAuthorizations` entry in `tools/class12/sequencingException.py` (`authorizedUnits: []`; history 130 NOT_AUTHORIZED → 131 AUTHORIZED). All earlier authorization history is preserved. `src/curriculum/class12Pilot.ts` exports `CLASS12_C131_AUTHORIZATION` with no units. No canonical unit was authored.

## C. Sparse-array and malformed-input findings
Reproduced against **unmodified c12.22** at run time (55 cases; `qa-results/c12_23-matrices/REPRODUCTION_c12_22_RUNTIME.json`, script kept as `tools/class12/reproductions/c12_22MatrixRuntime.ts.txt`):
- `matrix([[1,2], <hole>, [5,6]])` and `matrix([[1, <hole>, 3]])` **returned** matrices containing `undefined` entries; `entry` and `row` then returned `undefined`.
- `matrix([null])`, `matrix([undefined])` and non-array rows threw incidental `TypeError`s.
- A forged "1 × 1" object holding a 1 × 2 row was **added** to a valid matrix and gave a plausible result; `classify` accepted an unnormalized forged entry `{2, 4}`.
- Symbolic matrices reached `add`/`classify` and were refused only with the misleading `NON_EXACT_ENTRY`.
- `productOrder` returned orders `{0,3}`, `{−1,3}`, `{1.5,3}`, NaN, ∞, unsafe and `{undefined, undefined}`.
- `symbolicMatrix` and `transposeSymbolic` results were not frozen.
- `zeroMatrix(2³¹, 2³¹)` crashed the process (heap exhaustion); `ordersWithEntryCount(2⁵³ + 2)` did not terminate; `zeroMatrix(5000, 5000)` took ~5 s.
- Provenance: `qAdd(approx, 0)` produced an unmarked value that `matrix()` accepted; marked values flowed through `add`, `classify`, equality and `rSumOfProducts`.

## D. Runtime validation contract
- Every row and every entry must be explicitly present; holes, `null` and `undefined` raise `MISSING_ENTRY`. Nothing is filled or invented.
- Error families are distinct (test S3): malformed object (`MALFORMED_MATRIX`, `RAGGED_ARRAY`, `EMPTY_ARRAY`, `MISSING_ENTRY`, `INVALID_DIMENSION`), incompatible orders (`INCOMPATIBLE_ORDER`), symbolic input (`SYMBOLIC_ENTRY`), known approximate input (`APPROXIMATE_ENTRY`), unrepresentable exact result (`UNREPRESENTABLE_RESULT`), plus `RESOURCE_LIMIT` (E).
- **Public boundaries** (validate every call): `matrix`, `matrixFromRule`, `entry`, `row`, `column`, `classify`, `compareMatrices`, `matricesEqual`, `add`, `subtract`, `scale`, `negate`, `multiply`, `tryMultiply`, `productEntry`, `productEntryTerms`, `transpose`, `isSymmetric`, `isSkewSymmetric`, `symmetricPart`, `skewSymmetricPart`, `symmetricSkewDecomposition`, `verifySuppliedInverse`, the order helpers and the symbolic constructors. **Internal, unexported** helpers (`at`, `termsV`, `productEntryV`, `multiplyV`, `transposeV`, `compareValidated`, `isSymmetricV`, `symmetricPartV`, …) run only on operands a public call has just validated (V2 proves they are not exported).
- Constructor-built versus structural: a WeakSet records `matrix()` results and is used only as a fast path. A structurally valid hand-built object is fully validated on every call and is **never** treated as constructor-built or immutable (S4). Validity and constructor provenance are different claims.
- Historical callers: the c12.19 operations keep their codes and wording (`NON_EXACT_ENTRY` for overflow, pinned by C1219 C3); the 30-operation × 17-forgery matrix (S2) and all earlier matrix suites pass unchanged except C1222 H1, which now expects the more precise `APPROXIMATE_ENTRY`.
- Redundant validation (brief §10): c12.22 `multiply` performed 2 + 2 × (entries) full validations; c12.23 performs 0 for constructor-built operands and exactly 2 for structural ones, with identical results and rejections (V1, V2).

## E. Order validation and immutability
- Orders must be positive safe integers: 0, negative, fractional, NaN, ∞, unsafe and malformed objects raise `INVALID_DIMENSION` in `productOrder`, `sameOrder`, `formatOrder` and `entryCount` (O1).
- Declared resource limit, checked **before allocation**: 64 per dimension and 4,096 entries (`RESOURCE_LIMIT`). 64 × 64 is accepted; 65 × 1 and 2³¹ × 2³¹ are refused instantly; `ordersWithEntryCount` refuses counts above the limit (O2). A valid mathematical order beyond the limit is reported as an implementation limit, not as invalid.
- Immutability (I1, I2): inputs are copied; later mutation of input arrays or input Rationals does not reach the matrix; rows and entries are deeply frozen; results never share caller arrays; symbolic matrices, `transposeSymbolic`, `asSymbolic` and `lin` are now frozen, and `transposeSymbolic` validates its input. Not every object satisfying the `Matrix` type is immutable: a hand-built one is only *valid*.

## F. Exact provenance audit
- The core `toExact` refuses a marked approximate value (`APPROXIMATE_INPUT`), so legacy wrappers can no longer launder one; matrix boundaries report `APPROXIMATE_ENTRY`. Refused through: construction, `matrixFromRule`, scalars, hand-built matrices, legacy wrappers, comparison, classification and every matrix operation (P1).
- **Unchanged limitation, stated as a test (P2):** a field copy or JSON round trip carries no record and is accepted as exact. No durable provenance mechanism was built; universal exact provenance is **not** claimed.
- Authored lessons: every numerical matrix in the ten Chapter 3 artifacts is constructor-built from controlled exact constructors (P3).
- Docs: `EXACT_ARITHMETIC_DEBT_REGISTER.md` §7, `COORDINATE_GEOMETRY_ARITHMETIC_CONTRACT.md` §9.

## G. Exact accumulation verification
`rSumOfProducts` walks terms by index and refuses holes and missing factors (G1). Independently of the production code, a BigInt oracle verifies: the required [[M, M]] × [[2], [−2]] = [[0]] (M = `MAX_SAFE_INTEGER`); cancellation across 3–6 terms; mixed and negative denominators; zero normalization; final single conversion; and 500 generated sums of 2–6 terms (numerators up to M, denominators ±1…±97 and up to M) that either equal the oracle or are refused exactly when the oracle's reduced value leaves the safe range (G2, G3). No result is rounded.

## H. Matrix multiplication audit
Required fixture re-derived entry by entry by hand: AB = [[58, 64], [139, 154]] (7 + 18 + 33, 8 + 20 + 36, 28 + 45 + 66, 32 + 50 + 72). Rectangular and fractional products against the oracle; zero products; one-based indices; invalid indices refused (`INVALID_INDEX`); incompatible orders refused, not coerced; operands unchanged (M1, M2). Associativity is a mathematical identity; M3 shows one grouping, (AB)C with A = B = [[M]] and C = [[1/M]], exceeding storage while A(BC) = [[M]] — a storage limit, not a counterexample. The 2 × 2 restriction applies only to zero-product teaching examples.

## I. Transpose audit
Order m × n → n × m; entry interchange; (A′)′ = A; (A + B)′ = A′ + B′; (kA)′ = kA′; (AB)′ = B′A′ verified, with cases where A′B′ is undefined, of another order, or of another value (M4). NCERT's A′ notation is kept; the lessons relate it to Aᵀ. Student-facing subscripts use Unicode (aᵢⱼ); no raw `a_ij` placeholders (c12.22 regression test still passes).

## J. Symmetric / skew-symmetric audit
Square only (rectangular refused); square zero matrices are both; diagonal matrices are symmetric; skew-symmetric diagonals are zero; a matrix that is neither; exact fractions; P = ½(A + A′), Q = ½(A − A′), A = P + Q, P′ = P, Q′ = −Q, including components near the representable boundary and an explicit refusal when a component is genuinely unrepresentable (M5). The c12.22 exact-accumulation fix is preserved.

## K. Supplied-inverse verification and instructional distinctions
`verifySuppliedInverse`: square, matching orders, both AB and BA against the identity of that order, exact; malformed refused; unrepresentable products reported explicitly (M6). No inverse is computed anywhere. MAT-09 now distinguishes (i) the two-sided definition, (ii) Pragati's deliberate two-product verification, and (iii) the theorem that for square real matrices AB = I forces BA = I (stated, not proved, and not added to the required curriculum). It no longer implies a square real matrix can have AB = I with BA ≠ I; the one-sided example uses rectangular matrices. The uniqueness proof and (AB)⁻¹ = B⁻¹A⁻¹ (under invertibility of A and B, same order) were re-checked. The real-versus-rational distinction is stated in a teacher note.

## L. ERR-14 verification
Re-inspected `lemh103.pdf` (sha `8d19ddd4…`): folio 65 (PDF page 32) gives Q(3,1) = 5/2; folio 66 (page 33) prints Q′(1,3) as 5/3. Since Q′(1,3) = Q(3,1), the correct value is 5/2; classified PRINTED_MATHEMATICAL_ERROR (`qa-results/c12_23-matrices/ERR14_SOURCE_REINSPECTION.json`). The artifact never presents 5/3 as true. The teacher note now says the correction is Pragati's, derived from the printed mathematics, and **not** an official NCERT erratum.

## M. AI instructional review findings
AI review only (`class12-source/CLASS12_MATRICES_AI_REVIEW.c12_23.json`, `notHumanReview: true`). The 13 c12.22 findings (1 major, 12 minor) are preserved as history and not recounted. New: 6 findings, all corrected.

| ID | Severity | Evidence → finding | Consequence | Correction | Remaining limitation |
|---|---|---|---|---|---|
| AIR23-MAT05-1 | MINOR | the L-3.ROWBYCOL figure could have omitted a panel without failing validation | a required entry could go unexplained | `requireAllPanels: true` (complete, unique, row-major) | other product figures may explain selected entries by design |
| AIR23-MAT06-1 | MINOR | A Iₙ = A justified only by rows | right identity under-argued | column argument added | — |
| AIR23-MAT08-1 | MINOR | order restriction attached to the transpose | suggests A′ needs a square matrix | sentence separating the operation (any order) from the classifications (square) | — |
| AIR23-MAT08-2 | OBSERVATION | ERR-14 note could read as an NCERT correction | provenance overstated | note names it Pragati's correction | — |
| AIR23-MAT09-1 | MAJOR | "one order alone is not the definition" implied square one-sided inverses | mathematically false impression | rewritten with the theorem stated; misconception m5 added; rationale extended | theorem stated, not proved (outside required scope) |
| AIR23-MAT09-2 | OBSERVATION | real definition vs rational implementation unstated | — | teacher note | the app represents rationals only |

MAT-07: no finding. Every worked example and check answer of MAT-05 to MAT-09 was re-derived (C1222/C1223 lesson tests). No HUMAN_REVIEWED, ADJUDICATED or PUBLISHED transition.

## N. Granularity findings
`qa-results/c12_23-matrices/GRANULARITY_CHALLENGE.json` (derived by `tools/class12/c1223GranularityChallenge.py`): 9 units, 10 artifacts; every unit's CBSE requirements are taught by its artifacts' objectives, including the MAT-04 split (II.1#06.a, 07.a, 08.a, 08.b across two artifacts). MAT-05 (definedness and row-by-column computation) and MAT-06 (laws, non-commutativity, zero products) are different reasoning actions; MAT-07 (an operation on any order) and MAT-08 (square-only classifications and decomposition) are separated by the order restriction; MAT-09 is coherent alone. No merge or split proposed. Granularity question C12-Q4 stays OPEN; the multiple-unit-to-one-artifact direction remains unvalidated.

## O. Row-by-column representation validation
Model validator (`validateMatrixProduct`, index loop over panels): operands and product exact; with `requireAllPanels`, every entry exactly once in row-major order; coordinates inside the product; holed operands and wrong stated orders refused (K1, K2). Renderer: for MAT05_FIG the rendered DOM passes an independent audit (highlighted row i, column k, entry (i,k); written terms equal the highlighted values; written sum equals the model; brackets present) and the four panels read 58, 64, 139, 154 (D1). The figure now carries `data-require-all-panels="2x2"` so the browser can check completeness against the product's order. Model generation is not treated as product verification: each layer was exercised separately (P).

## P. Deliberate-breakage results
`qa-results/c12_23-matrices/NEGATIVE_CONTROLS.json` (layer attribution) and `…/negative-controls/BROWSER_NEGATIVE_CONTROLS.json` (12 browser controls, Chrome, 5/5 widths each, all fire). Fixtures are isolated: spec copies, a jsdom DOM, or defects injected into the served page only.

| Defect | Model validator | Component (jsdom) | Browser walkthrough |
|---|---|---|---|
| missing entry | K2 ✓ | D2 ✓ | ✓ (new walker check) |
| missing bracket | n/a (rendering) | D2 ✓ | ✓ |
| wrong row highlight | n/a (derived) | D2 ✓ | ✓ |
| wrong column highlight | n/a | D2 ✓ | ✓ |
| wrong result-entry highlight | n/a | D2 ✓ | ✓ |
| written arithmetic ≠ model | n/a (computed) | D2 ✓ | ✓ |
| omitted required panel | K1 ✓ | D2 ✓ | ✓ (new) |
| duplicated panel | K1 ✓ | D2 ✓ | ✓ (new) |
| invalid coordinate | K1 ✓ | D2 ✓ | ✓ (new) |
| clipped column at 320 px | n/a (layout) | not exercisable (no layout in jsdom) | ✓ (new ancestor-clip check) |

Retained: the c125 hidden-column control and the c12.22 hidden-left-column control both fire. Screenshot inspection was applied to acceptance screenshots only, never credited for a planted defect.

Walker gaps found and closed during this work: empty entries; the panel set (duplicates, out-of-range coordinates, omissions for required figures); a cell clipped by an `overflow:hidden` ancestor inside the figure — found because the first clipped-column control (narrowing the whole figure) merely reflowed without clipping and was correctly silent; and summary truncation (structural problems now listed first). Acceptance walks were re-run on the final walker.

Also run: `decompositionMutationHarness.py` 21/21, real evidence unchanged (`qa-results/c12_23-final/DECOMPOSITION_MUTATION_HARNESS.json`).

## Q. Responsive matrix evidence
Chapter 3 at 320, 390, 768, 1024 and 1440 px (Chrome): 50 runs, 0 problems (`qa-results/c12_23-browser/CHAPTER3_ALL_WIDTHS.json`, `shots-all-widths/`). Screenshots inspected directly, including at 320 px: MAT-05 (2 × 3 by 3 × 2, four stacked panels with all three columns of A and all three rows of B), MAT-06 zero product, MAT-01 and MAT-07 (2 × 3 ↔ 3 × 2 with all columns visible, subscripts aᵢⱼ rendered), MAT-08 P and Q with 3/2, 7/2, −7/2, and MAT-09's four AB = I panels (also checked in WebKit and Firefox at 390 px). Values in the screenshots were re-derived by hand. The fixed bottom navigation appears mid-image in full-page captures; this is how a fixed bar is captured, not overlap in use (the walker's bottom-clearance check passes). Composition, vector and inverse-trig corrections are unchanged (their walks pass).

## R. Corrected Determinants architecture handoff
`docs/DETERMINANTS_ARCHITECTURE_HANDOFF.md` now distinguishes temporary products, intermediate sums, intermediate minors, cofactors, final determinant, final adjugate entries and final inverse entries. Fixture A (M = 2⁵², det = 1, overflowing temporary products, safe minors) and Fixture B (det = 1, row-1 minors M² − M + 1 and M² − M unstorable; column-3 expansion has safe minors; C₁₁ unrepresentable so B⁻¹ = adj B must be refused although |B| = 1) are verified by three independent BigInt oracles (Leibniz, Laplace along every row/column, Bareiss) in `v0840C1223DeterminantsHandoff` H1–H4. Recommendation (§3 of the handoff): for order ≤ 3, a private single-BigInt-accumulation exact expansion; a private BigInt rational and Bareiss were compared and not preferred. Computational route and taught cofactor expansion are kept distinct. Nothing implemented; export-name bans unchanged.

## S. Remaining arithmetic and provenance debt
- Field-copy / JSON provenance loss (unchanged, stated).
- Ten independent arithmetic modules unmigrated (deferred).
- `rSumOfProducts` cannot hold nested intermediates (Chapter 4 design item; Fixture B).
- Irrational matrix entries are not representable (owner decision if ever needed).
- The resource limit (64 / 4,096) is an implementation limit, documented as such.

## T. DET-06 safeguard preservation
Counterexample verified (T1): A = diag(1, 0, 0): |A| = 0, adj A = O, so adj(A)B = 0 for B = (1, 1, 0)ᵀ (inconsistent: 0 = 1) and for B = (1, 0, 0)ᵀ (consistent; X = (1, 7, −3)ᵀ checked with exact `multiply`). The adjugate test cannot decide consistency; a solution or a contradiction must be exhibited. DET-06 is **not** satisfied; all four authoring obligations are OPEN (T2, C1222 C5). No elimination, rank or solver was implemented.

## U. Public-build verification (`qa-results/c12_23-build/`)
Adversarial default build 9/9 (cases 1, 2, 3, 3b, 4–8). Default and explicit public builds: scans pass; served-page checks 0 problems. Class 12 public-safe check: 0 problems. Preview positive control: drafts present; the draft denominator is **derived** as 280 by the scanner and checker (not typed). Raw-value guard (C1222 V0/V1) passes in the suite, and the walker's leak guard ran in every run. Nothing was deployed.

## V. Browser results and limitations
Served-build identity verified before every run (index `f4535393cde0…`; an independent preview rebuild reproduced the same index).

| Engine | Runs | Problems |
|---|---|---|
| Chrome (headless, Puppeteer) | 105 | 0 |
| Firefox (Playwright, Linux) | 105 | 0 |
| WebKit (Playwright, Linux) | 105 | 0 |

21 artifacts × 5 widths × 3 engines = 315, derived from the ledger. All-family presence: 0 families without a figure (`ALL_FAMILY_PRESENCE.txt`). Glyph detector control: private-use and combining-arrow controls reported missing; minus, root, ring, times, prime, subscripts, ellipsis and rupee drawn. Not performed: Safari, physical devices, screen readers.

## W. Prior-class integrity
Class 11 tree digest `f3d2f242…` unchanged (C1211, C1212); 93 units, 90 artifacts, 93/93; empty queue; sent/reviewed/adjudicated/published 0; 25 packets; AWAITING_HUMAN_REVIEW. The 16 pre-c12.22 Class 12 fingerprints match `LESSON_FINGERPRINTS_c12_21.json`. MAT-01 to MAT-04 behave as before (their suites and walks pass). Frozen prior-grade content untouched.

## X. Coverage and lifecycle
86 units (84 REQUIRED_CORE, 2 REQUIRED_PREREQUISITE); 185 CBSE child requirements; 19 drafts; 21 artifacts; 67 NOT_STARTED; Chapters 1/2/3 at 6/6, 3/3, 9/9; 4 obligations OPEN; C12-Q4 OPEN; 0 human-reviewed, adjudicated or published. Queue not consumed; Determinants not authored; Exemplar and Lab Manual deferred.

## Y. QA results
Final gate: regeneration (fixed point), state docs, manifest stage + verify, `tsc --noEmit` (exit 0), full Vitest run: **188 test files discovered and executed, 3,778 tests, 0 failures, 0 skipped, exit 0**, manifest verified again after the suite (exit 0). Run unbatched. New files this checkpoint: `v0840C1223MatrixHardening` (23), `v0840C1223Lessons` (8), `v0840C1223Representation` (13), `v0840C1223DeterminantsHandoff` (6). `SECURITY_SCAN_NOT_EXECUTED`: no security scan was run; no credentials were requested, invented or exposed. Mathematical and browser QA is not security certification.

## Z. Archive
`pragati-c12_23-matrices-HARDENED.zip`. Its size and full SHA-256 cannot be written inside itself; they are in the sidecar `pragati-c12_23-matrices-HARDENED.zip.sha256` and the delivery message.

## AA. Fresh extraction and non-mutating verification
Performed on the delivered ZIP after packaging (ZIP integrity, full SHA-256, per-file manifest digests, `npm ci`, regeneration fixed point, typecheck, full suite, manifest before and after). Results are reported with the delivery because they post-date the archive. Ordinary verification does not write tracked evidence (tracked-tree guard; harnesses in print mode).

## AB. Remaining blockers
- Human review of Classes 11 and 12 (deferred by the owner).
- Granularity question C12-Q4 (OPEN).
- Four authoring obligations, including DET-06 (OPEN).
- Arithmetic consolidation across the ten unmigrated modules; durable provenance (both deferred).
- Security scan not executed.

## AC. Recommended Chapter 4 scope and required owner authorization
Recommend Chapter 4 **Determinants** next, within the NCERT/CBSE core textbook scope of the canonical C12-DET units, with: an exact order ≤ 3 determinant using a private single-BigInt accumulation (handoff §3), explicit refusal of unrepresentable displayed minors, cofactors, adjugate and inverse entries; every computed inverse verified with `verifySuppliedInverse`; DET-06 decided by exhibiting a solution or contradiction. It needs a **separate owner authorization** naming the units, lifting the export-name bans for determinant/adjugate/inverse computation only as far as authorized, and deciding the two open questions in the handoff. Not started.

## AD. Verdict
**CLASS_12_MATRICES_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION**, qualified: Chapter 3 core textbook Learn scope; 19 authored draft units overall; broader arithmetic consolidation remains incomplete; AI instructional review only; no human review; no publication; no deployment; the remaining 67 units are not authorized.
