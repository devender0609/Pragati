# Checkpoint 130 (v0.84.0-c12.22): Class 12 Matrices, Completion (C12-MAT-05 to C12-MAT-09)

## A. Base archive
`pragati-c12_21-inverse-trigonometry-HARDENED.zip`
- SHA-256: `4e499d6bebfc369803b2b37e109278460a6acdb5fee6c7ed724f05edee180913`
- Size: 232,361,750 bytes; ZIP integrity OK.
- The c129 manifest verified with no differences (2,603 files).

Earlier archives are preserved unchanged, including the c12.21 hardened archive and its WIP archive.

## B. Authorization
`OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION` is recorded, with history 129 NOT_AUTHORIZED → 130 AUTHORIZED, in:
- `CLASS12_SEQUENCING_EXCEPTION.json`, as a fourth `learnAuthoringBatchAuthorizations` entry (module `class12MatricesSections.ts`);
- `CLASS12_POLICY_REGISTER.json`, as C12-Q14;
- `class12Pilot.ts`, as `CLASS12_C130_AUTHORIZATION`.

It covers exactly C12-MAT-05, 06, 07, 08 and 09. The effective authoring scope is derived, not typed, and is now 19 units.

The record excludes the following, which remain banned by tests:
- Chapter 4;
- determinant, adjugate, rank, solving and inverse computation;
- a universal symbolic algebra system;
- publication and deployment.

Human review stays deferred.

## C. Scope
The scope table was sent at the start:

| Unit | NCERT | CBSE | Note |
|---|---|---|---|
| MAT-05 | §3.4.5 | II.1#09.a | requires L-3.ROWBYCOL |
| MAT-06 | §3.4.6 and the end of §3.4.5 | II.1#09.b, #10.a, #11.a, #11.b | zero divisors 2 × 2 only |
| MAT-07 | §3.5 | II.1#04.a | |
| MAT-08 | §3.6 | II.1#05.a–c | square only; ERR-14 |
| MAT-09 | §3.7 | II.1#12.a–b | square, real entries; an inverse is verified, never computed |

No completed source or decomposition audit was repeated.

## D. Matrix architecture audit (Stage A)
There is one matrix model, `matrix.ts`, and no second one was created. Its importers were audited before any export changed:
- `class12PilotSections`, `visualSpecification`, `MatrixArrayFigure`;
- six test files.

The c12.16 and c12.19 contracts are unchanged, and the `v0840C1216Class12Matrix` suite still passes in full. Those contracts are:
- positive dimensions;
- rectangular storage;
- 1-based notation;
- exact `{num, den}` entries;
- overlapping classification;
- equality;
- add, subtract and scale;
- `MatrixError` codes for invalid input.

Three new codes are used only by the c12.22 operations: `UNREPRESENTABLE_RESULT`, `SYMBOLIC_ENTRY` and `MALFORMED_MATRIX`.

## E. Provenance
The approximate-value record moved, unchanged, from `coordinateGeometry.ts` into a shared `exactProvenance.ts`. coordinateGeometry consults it exactly as before, and every c12.20 and c12.21 coordinate test passes unmodified.

Matrix entries are now refused (`NON_EXACT_ENTRY`) when they:
- came from the approximate path, even with two safe-integer parts (2.6 stored as 5854679515581645/2251799813685248, test H1); or
- are a non-integer float.

The controlled exact paths are integers, `q`/`exact(n, d)` and `exactFromDecimalString` (H3).

**Boundary, stated rather than enforced:** a field copy or JSON copy of an approximate value carries no record and is accepted. Test H2 pins this boundary; see contract §8 and debt register §6. The ten independent modules are not migrated, and coordinateGeometry is not redesigned.

## F. Multiplication
`tryMultiply` / `multiply`: A (m × n) · B (n × p) is m × p, with entry (i, k) = row i of A · column k of B.
- An incompatible inner order returns `INCOMPATIBLE_ORDER` with both orders. It never transposes, pads or truncates (A4).
- Required example: [[1,2,3],[4,5,6]]·[[7,8],[9,10],[11,12]] = [[58,64],[139,154]] (A1). BA is 3 × 3.
- Also covered (A3): zeros, negatives, fractions, row × column (1 × 1), column × row (n × n), rectangular and 1 × 1.
- 250 generated products agree with an independent BigInt oracle (A5).

## G. Exact dot accumulation
`rSumOfProducts` keeps the whole row-by-column sum in BigInt and reduces as it goes. It converts to safe integers **once**, at the end.

- **Required:** M = MAX_SAFE_INTEGER, [[M, M]]·[[2],[−2]] = [[0]], although each product overflows (A2).
- **Large reducible products:** (2⁵²/3)(3/2⁵²) + (M/7)(7/M) = 2 (B1).
- **Cancellation across several terms (B2):**
  - [M, M, −M, −M]·[1, 1, 1, 1]ᵀ = 0;
  - M² + M(1 − M) = M. A negative control shows that Number arithmetic gets this wrong.
- **Mixed signs:** covered by B3.
- **Unrepresentable results:** refused as `UNREPRESENTABLE_RESULT`, never rounded (B4).
- **Zero:** normalized to 0/1, never −0 (B5).
- **Generated large-entry sums:** 250 checked against the oracle; each is either exact or refused exactly when the oracle's value exceeds the range (B6).
- **c12.18 negative control:** still fires (B7).

**Defect found by the oracle (fixed in Stage A).** The symmetric part ½(aᵢⱼ + aⱼᵢ) refused (M + M − 2)/2 because of its intermediate sum. It now uses the same single-conversion sum (E5).

## H. Properties
Each property holds whenever its products are defined. 250 generated cases each, against the oracle:
- associativity (C1);
- both distributive laws (C2);
- scalar compatibility (C3);
- identity, with I_m A = A = A I_n for rectangular A, where I₃A and AI₂ are refused (C4).

Non-commutativity (C5) is shown in four distinct cases:
1. AB exists and BA does not;
2. both exist with different orders;
3. same order, different values;
4. AB = BA in special cases: I, the matrix itself, its powers, and diagonal matrices.

No lesson text teaches "never". The MAT-06 explanations and summary are checked for this, and the teacher note says the opposite.

## I. Zero product
[[1,0],[0,0]]·[[0,0],[0,1]] = O with neither factor O (C6, S3). [[0,1],[0,0]]·[[1,0],[0,0]] = O but the reverse product is not O. There is no cancellation law: AX = AY with X ≠ Y. All zero-divisor examples are 2 × 2 (CBSE II.1#11.b). No determinant or rank is used.

## J. Identity
I₂A = A = AI₃ for a 2 × 3 matrix, and the two identities have different orders (C4, MAT-06 we4).

## K. Transpose
(A′)ᵢⱼ = aⱼᵢ. The following are checked on 250 generated cases against the oracle (D1–D2):
- the order becomes n × m, and a row becomes a column;
- (A′)′ = A;
- (A + B)′ = A′ + B′;
- (kA)′ = kA′;
- (AB)′ = B′A′.

A′B′ is shown to fail in two ways: as a different matrix (2 × 2) and as undefined (2 × 3 and 3 × 1), in D3 and C1. `transposeSymbolic` moves symbolic entries without computing anything (D4).

## L. Symmetric and skew-symmetric
- Both are defined for square matrices only; a rectangular matrix, even a zero one, is neither.
- The zero matrix is both, so the classes overlap, and many matrices are neither.
- A skew-symmetric diagonal is 0 (E1–E2).
- A = ½(A + A′) + ½(A − A′) holds exactly. The two parts are checked (P′ = P, Q′ = −Q, P + Q = A) before they are returned, and the reconstruction is verified against the oracle on 250 cases (E3).
- The NCERT-style 3 × 3 decomposition with halves is covered by E4.

## M. Inverse
`verifySuppliedInverse` checks **both** AB = I and BA = I, and reports NOT_SQUARE, ORDER_MISMATCH, VERIFIED or NOT_AN_INVERSE (F1–F3). A rectangular pair with AB = I₁ but BA ≠ I₃ shows why both orders are needed.

Invertibility is never inferred from nonzero entries. [[1,2],[2,4]] has no inverse: for the nonzero column x = [2; −1], Sx = O, and the argument uses associativity only (F4, MAT-09 we2).

Uniqueness, B = B(AC) = (BA)C = C, is checked (F5) and proved in the lesson. No determinant, adjugate, rank, solving or elementary-transformation inversion exists in the code. The export tests ban these names, and C3 scans the lesson module.

## N. Immutability and validation
- Operands are never mutated, and results are new frozen matrices (G1).
- Refused with typed codes (G2–G3):
  - ragged and empty arrays;
  - invalid dimensions on hand-built objects;
  - malformed, unnormalized and unsafe entries;
  - zero denominators;
  - non-matrix objects;
  - incompatible operations;
  - symbolic matrices, and symbolic entries smuggled into a numeric matrix.

## O. Symbolic entries (minimal)
Only `transposeSymbolic` was added. MAT-08 i3 finds x in [0 x; −3 0] from one entry equation of M′ = −M, using the existing entrywise reasoning (`solveEntrywise`) and no elimination.

The lessons separate three kinds of argument:
- **proof:** the entry proofs of the distributive and identity laws, (AB)′ = B′A′, the decomposition, uniqueness and (AB)⁻¹;
- **example:** "this checks the two laws for these matrices; it is not a proof";
- **computation.**

Associativity is stated and checked, but not proved; the lesson says so.

## P. Independent oracle suite
`v0840C1222MatrixOracle.test.ts` has 38 tests. Its oracle is written in the test file in BigInt and never calls the production model.

Generated inputs:
- small: orders 1–4, numerators −40…40, denominators 1…12, seeded mulberry32, 250 cases per property;
- large: entries up to MAX_SAFE_INTEGER.

The c12.18 negative control (B7) and the c12.19 negative-control suite are preserved.

## Q. Lessons
| Artifact | Unit | Content |
|---|---|---|
| `ncert_lemh1_s3_4_5_matrix_product_lesson` | MAT-05 | conformability; row-by-column computation; required example; shop context; fractions; row/column shapes |
| `ncert_lemh1_s3_4_6_product_properties_lesson` | MAT-06 | laws that hold; four cases; zero product; no cancellation; A² |
| `ncert_lemh1_s3_5_transpose_lesson` | MAT-07 | definition; four properties with proofs; the reversal and its failures |
| `ncert_lemh1_s3_6_symmetric_skew_lesson` | MAT-08 | definitions; zero diagonal; overlap; theorem; decomposition |
| `ncert_lemh1_s3_7_invertible_lesson` | MAT-09 | definition (both orders); non-invertible with nonzero entries; uniqueness; (AB)⁻¹ = B⁻¹A⁻¹ |

Every lesson has the full structure: goal, prior-knowledge checks, vocabulary, explanations, worked examples, guided and independent checks, Think deeper, summary, next step and teacher notes.

Every number is computed by the model. Hand derivations of every check answer are pinned in tests S1 and C1–C3.

## R. Representations
New family `matrix:row-by-column` (`matrix_product`, NCERT L-3.ROWBYCOL). Each panel highlights row i of A, column k of B and entry (i, k) of AB. The written sum is generated from the same semantic values (`productEntryTerms`, `qMul`, `multiply`).

It is registered in:
- the visual union and validator;
- the representation contract;
- the renderer dispatch;
- all-family presence;
- the walker checks.

Used by MAT-05 (the required representation), MAT-06 (the zero product) and MAT-09 (verifying AB = I). Test S2 checks that the semantic data matches what is rendered.

Product presence was checked in three engines and by the presence gate (0 missing). Semantic data alone is never counted as presence.

## S. Responsive
- The panel's three matrices are in a wrapping row that stacks at 320 px.
- The walker's new checks, per panel:
  - every entry is rendered and fully visible;
  - brackets are drawn;
  - nothing is clipped by the figure or the viewport;
  - the highlights are exactly row i, column k and entry (i, k);
  - the written terms equal the highlighted entries.
- The c125 control is retained: a hidden matrix column at 320 px is still a failure.
- Both negative controls fire on every run (5/5 each), as recorded in `qa-results/c12_22-matrices/NEGATIVE_CONTROLS.json`:
  - the c125 hidden column;
  - a hidden column of A in the product figure.
- The largest matrices (3 × 3 with fractions, 2 × 3 by 3 × 2 panels) were inspected in 320 px screenshots in all three engines (`qa-results/c12_22-browser/shots*`).

## T. Safeguards
Every mandatory check of every new unit is consumed with verifiable evidence:
- domain restrictions for MAT-05, 06, 08 and 09;
- the L-3.ROWBYCOL representation;
- architecture dependencies (MODEL evidence);
- ERR-14.

Classification:
- **Printed mathematical error:** ERR-14. In Example 22 (folio 66), Q′ is printed with 5/3 at (1, 3); the correct value is 5/2. The example is not reproduced. The teacher note gives the corrected entry and its reason, and C4 recomputes it.
- **Extraction defect:** in Theorem 4 (§3.7), the text layer reads "= 1" for "= I". The teacher note names it as a defect of the digital file, not a printed error.
- **Teaching gaps filled by Pragati:** NCERT states the §3.4.6 and §3.5.1 properties without proof. The lessons prove the distributive, identity and transpose laws from the definition, and say that associativity is only checked.
- **Pragati corrections to its own drafts:** listed under V.

## U. Quality and misconceptions
The brief's misconceptions are all addressed (test S4):
- commutativity (MAT-06);
- entrywise multiplication (MAT-05 i1, with the entrywise matrix computed for contrast);
- incompatible dimensions and order versus number of entries (MAT-05 i4);
- transpose reversal (MAT-07);
- zero product (MAT-06);
- "every square matrix is invertible" (MAT-09).

There is no underscore index notation in any student or teacher text (S4).

## V. AI review (AI only, not human review)
`CLASS12_MATRICES_AI_REVIEW.c12_22.json`: 5 artifacts, 9 criteria each. 13 findings, all corrected and pinned:
- **1 MAJOR (MAT-06):** the CBSE 2 × 2 restriction was stated as covering every example; it now covers zero-product examples only.
- **12 MINOR:**
  - an unbracketed fraction factor (MAT-05, MAT-09);
  - typed sums and captions instead of computed ones (MAT-05, MAT-06, MAT-08);
  - a reused letter (MAT-06);
  - an unclear prior-knowledge check (MAT-07);
  - "uniquely" in the MAT-08 summary;
  - underscore indices shown literally, found on the 320 px screenshot (MAT-05, 06, 07, 08).

The review sets no lifecycle state.

## W. Granularity
| Decision | Units | Outcome |
|---|---|---|
| GD-C12-MAT0506 | MAT-05 / MAT-06 | SEPARATE_ARTIFACTS (procedure versus properties; shared candidate measured) |
| GD-C12-MAT0708 | MAT-07 / MAT-08 | SEPARATE_ARTIFACTS (operation versus classification; ERR-14 and the square-only restriction belong to MAT-08) |
| GD-C12-MAT09 | MAT-09 | ONE_UNIT_ONE_ARTIFACT |

No artifact count was forced, and no many-units-to-one artifact was manufactured. C12-Q4 stays **OPEN**:
- one unit to many artifacts is validated (MAT-04);
- many units to one artifact is not validated.

## X. Protection of the 16 existing artifacts
The content digests of all 16 earlier artifacts equal digests computed in a **fresh extraction of the c12.21 archive** (`qa-results/c12_22-matrices/LESSON_FINGERPRINTS_c12_21.json`, test S5). This includes MAT-01 to MAT-04.

Also unchanged:
- the catalogue order: the five Chapter 3 pilot lessons come first, in their original order (B13, S5);
- serialization, contracts and progress (C1216 to C1221 suites).

The c12.18 fingerprints still hold (C1219 L1). One MAT-04 **safeguard note** (not artifact content) said "no matrix-by-matrix product exists in the model". It now says that the artifact uses none and that the product was added at c12.22.

## Y. Class 11 unchanged
- Frozen digest: `f3d2f242…`.
- 93 units, 90 artifacts, 93 of 93.
- The queue is empty; 0 sent, reviewed, adjudicated or published.
- 25 packets; AWAITING_HUMAN_REVIEW.

The c12.11 to c12.14 suites check this.

## Z. Browser
| Engine | Runs | Problems |
|---|---|---|
| Chrome | 105 | 0 |
| Firefox | 105 | 0 |
| WebKit | 105 | 0 |

Total: 21 artifacts × 5 widths × 3 engines = 315 walkthroughs. The counts are derived from the ledger.
- Served build: index `d2be6c9f…`. Rebuilding the preview reproduced the same index.
- Chapter 3 completion at all widths: 25/0.
- All-family presence: 0 missing, with `matrix_product` present.
- Glyph control: the positive controls are flagged, and every new glyph is drawn (ₖ ₘ ₙ ᵀ ½ ≠ ₹ and others).
- Limits: Linux headless engines only. No Safari, no devices, no screen reader.

## AA. Public build
- Adversarial default build: 9/9. The draft denominator is derived as **280** (275 + 5); it is not typed.
- Default and explicit public builds: 0 problems, no Class 12 rows and no draft prose.
- Class 12 public-safe check: 0 problems.
- Preview positive control: passes (drafts found).
- Raw-value guard: a positive control (V0) plus every stage of the five lessons rendered (V1); no raw matrix, Rational, BigInt, error object or JS placeholder appears. The walker's leak guard ran in all 315 runs.

Nothing was deployed.

## AB. Manifest and QA
`CHECKPOINT_130_MANIFEST.json` (per-file SHA-256) was verified with no changed, removed or added files:
- before and after regeneration;
- before and after each full-suite run.

| Run | Files discovered = executed | Tests | Failed |
|---|---|---|---|
| Stage A | 183 | 3,710 | 0 |
| Stage B | 184 | 3,717 | 0 |
| Stage C | 184 | 3,728 | 0 |

- No skips. tsc passes for both the app and the build config.
- Mutation harness: 21/21; the unauthorized-unit cases now use C12-DET-01.

Test categories (27):
1. authorization recording;
2. preserved matrix contracts;
3. provenance;
4. the required product;
5. MAX_SAFE accumulation;
6. incompatible orders;
7. generated products;
8. laws;
9. the four commutation cases;
10. zero product / no cancellation;
11. transpose;
12. symmetric / skew / decomposition;
13. inverse verification / uniqueness;
14. immutability;
15. invalid inputs;
16. legacy negative controls;
17. hand-derived lesson answers;
18. figure semantics;
19. ERR-14;
20. raw-value guard;
21. AI-review ledger;
22. protected artifacts;
23. lifecycle / coverage;
24. lifecycle-aware export bans;
25. source-pin footprint;
26. decomposition validator and mutation harness;
27. Class 11 and prior grades frozen.

Security: `SECURITY_SCAN_NOT_EXECUTED`. No HawkScan credentials were requested, invented or exposed.

## AC. Archives and fresh extraction
| Stage | Archive | SHA-256 | Size (bytes) |
|---|---|---|---|
| A (infrastructure) | `pragati-c12_22-matrix-infrastructure-FIRST-GREEN.zip` | `6caa2dd0…9caa71` | 232,490,187 |
| B (MAT-05/06) | `pragati-c12_22-matrix-operations-FIRST-GREEN.zip` | `2d1a5fd0…48842a` | 232,522,542 |
| Final | `pragati-c12_22-matrices-FIRST-GREEN.zip` | see its `.sha256` file and the closing message | |

No WIP archive was needed: no red state was left unarchived. Fresh-extraction checks (ZIP, SHA, `npm ci`, regeneration, tsc, full suite, manifest) are reported in the closing message.

## AD. Coverage, Determinants hand-off, limitations, verdict
**Coverage**
- 86 units: 19 drafts, 67 NOT_STARTED; 21 artifacts.
- Chapter 1: 6/6. Chapter 2: 3/3. **Chapter 3: 9/9.**
- 4 obligations OPEN; DET-06 is **not** satisfied.
- C12-Q4 OPEN; 0 reviewed, adjudicated or published.

**Determinants hand-off.** See `docs/DETERMINANTS_ARCHITECTURE_HANDOFF.md`. It is architecture only, with no implementation. It preserves the DET-06 safeguard: *"For a singular matrix, adj(A)B = 0 does not by itself establish consistency."*

**Limitations**
- Entries are rational only.
- Provenance is lost through field copies.
- Ten arithmetic modules remain unmigrated.
- AI review only; no human review.
- No publication or deployment.
- `SECURITY_SCAN_NOT_EXECUTED`.

**Recommended next:** Chapter 3 hardening, before any Chapter 4 authorization.

**Verdict: `CLASS_12_MATRICES_AUTHORING_FIRST_GREEN`**, qualified:
- Chapter 3 core textbook Learn scope only (MAT-05 to MAT-09);
- 19 authored draft units overall;
- AI instructional review only, and no human review;
- no publication and no deployment;
- broader arithmetic consolidation incomplete;
- the remaining 67 units are not authorized;
- `SECURITY_SCAN_NOT_EXECUTED`.
