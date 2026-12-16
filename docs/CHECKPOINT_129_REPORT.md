# Checkpoint 129 (v0.84.0-c12.21): Inverse Trigonometry, Mathematical and Product Hardening

## A. Base archive
`pragati-c12_20-inverse-trigonometry-FIRST-GREEN.zip`
- SHA-256: `34f9cab8598799b58c003d67a3e031c9d2011bcf5ad9018c801da1d0c11fb330`
- Size: 213,041,478 bytes; ZIP integrity OK.

On extraction, the c12.20 manifest verified with no differences (2,419 files). The Stage A (`dee7f35a…`) and Stage B (`e33c9829…`) archives and the final c12.20 archive are preserved unchanged.

## B. Authorization
`OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY_HARDENING` is recorded in:
- `CLASS12_SEQUENCING_EXCEPTION.json`, as a second `hardeningAuthorizations` entry with history 128 NOT_AUTHORIZED → 129 AUTHORIZED;
- `CLASS12_POLICY_REGISTER.json`, as C12-Q13;
- `class12Pilot.ts`, as `CLASS12_C129_AUTHORIZATION`.

It authorizes no unit: the effective authoring scope is still 14 units. All earlier history is kept.

## C. coordinateGeometry: findings
**Defect found (MAJOR, infrastructure).** The c12.20 exact/approximate boundary looked only at the parts. The approximate path itself returns safe-integer parts: 2.6 becomes 5854679515581645/2251799813685248. Such a value would have been fed to the exact path and its results presented as exact.

**Correction.** The approximate path now records every value it produces in a WeakSet (`isApproximate`). Any value computed from a recorded value takes the c12.19 path and is recorded too. The record is invisible to JSON and to the stored shape. Section digests are unchanged: 272/272 pre-existing (K6), and the 13 pre-Chapter-2 Class 12 artifacts (C1219 L1).

**Exact boundary**, documented in contract §6–§7:
- Exact: safe-integer parts and no approximate provenance.
- Approximate: float or unsafe parts, or approximate provenance.

**Consumers that can receive approximate values.** Only the 3D drawing code (`PositionVectorFigure`, `CountingVisuals` → `project3D`).

**inverseTrig.** It imports no `coordinateGeometry`, directly or transitively (A6).

**Limitation.** A field-by-field copy drops the record. `straightLine`, `coordinateSpace` and `conicSections` copy fields; no current caller feeds them approximate values. This is recorded in the debt register §5.

**The c12.20 ratio regression** reproduces on the raw core: `OUT_OF_SAFE_RANGE` for the 2.6 case. The live module gives the c12.19 result, null (A3).

**The 24 −0 values** are all sampled graph coordinates or `inequality.b`; none is a coordinate Rational. They are equivalent normalizations, with identical JSON and text (A4). Chapter 2 graph sampling had added 8 more; these are now normalized.

## D. Exact-angle audit
**Defect found (MAJOR).** The c12.20 periodic reduction formed intermediates such as t + 1/2 in the safe-integer core. So `n = 2⁵³ − 1, d = 3` overflowed, although the reduced angle is representable.

**Correction.** The reduction is BigInt end to end, in units of π/(2d). The result always fits for safe input, because its denominator divides d (B2).

**Verified:**
- normalization: equivalent fractions, negative denominators, 0 and −0 (B1);
- exact membership at and next to every boundary, at ±1/(2·10¹⁵) (B3);
- malformed angles refused (B4).

Rounded radians are never authoritative.

## E. Radical audit
The `(p/q)√k` normalization checks:
- signs, zero and squares pulled out of the radicand;
- equivalent forms (√12/6 = √3/3; 2√2/4 = √2/2) giving equal principal values;
- reciprocals (1/(√2/2) = √2; 2/√3 = 2√3/3);
- exact rational/irrational comparison (√2 against 10-digit neighbours).

Malformed input is refused (F1–F3).

**New limit (MINOR):** radicands above 2³¹, or normalizations leaving the safe range, are refused (`representation_overflow`) instead of being normalized with an unbounded loop or overflowing silently. No general algebraic system was added.

## F. Six branches
The six branches were re-derived from NCERT §2.2 (folio 25) as independent fixtures written in the test, not read from `BRANCH_TABLE`. Domains were checked on 285 rational and radical points per function, deciding |x| = 1 exactly. Ranges were checked at every multiple of π/12 in [−2π, 2π]. The reciprocal functions have two-piece domains and one-point holes. Infinity is never an endpoint (C1–C3).

## G. Oracles
These were verified:
- the brief's six values: arcsin(sin 7π/6) = −π/6, arccos(cos 7π/6) = 5π/6, arctan(tan 7π/6) = π/6, arccot(cot −π/4) = 3π/4, arcsec(sec 4π/3) = 2π/3, arccosec(cosec 7π/6) = −π/6;
- the seven standard values, and 3π/5 → 2π/5 (E1).

**The grid** is reproducible: 2,498 angles × 6 functions. It covers d ∈ {1–8, 12, 360} over several periods, 1/2 and integers ± 10⁻⁹, and nonstandard angles (355/113, 1000003/7). Seven near-2⁵³ coefficients are tested separately (B2).

**The oracle** enumerates every angle with the same function value by symmetry (θ + 2kπ and π − θ + 2kπ; ±θ + 2kπ; θ + kπ) and keeps the one in the hand-written branch. It also asserts that exactly one candidate exists. Values are confirmed numerically where they are finite.

This is a finite grid. No claim is made for every rational angle.

## H. Undefined input and evaluator limits
All eight required singularities and their periodic copies are refused (`forward_undefined`), including at ±(2⁵³ − 1). The singularity test runs before reduction (D1).

Five failure kinds stay distinct:
- original input (`forward_undefined`);
- inverse input (`outside_domain`);
- evaluator limit (`unsupported`, with "is defined");
- malformed data;
- `representation_overflow`.

These are checked across all six functions (D2). Nothing reaches students as NaN or Infinity (W2).

## I. ITF-01
Two minor findings were corrected:
- the domain/range swap is now stated;
- the ERR-56 teacher note now places the defect: §2.2 lists [−3π/2, −π/2] and [π/2, 3π/2] as non-principal branches, and the digital file renders the first with a missing minus. It is never called principal.

## J. ITF-02
- **Added:** principal value versus the general solution of an equation (explanation 8, check i9, misconception m5).
- **Added:** sin⁻¹(sin 7π/6) = −π/6 (check i10).
- **Corrected:** m1 feedback ([0, π] versus (0, π)).

Every check answer was re-derived by hand (L1). No identity is stated without its condition (L2).

## K. ITF-03
The second objective had widened the unit to "each inverse function". It is now scoped to sin⁻¹, cos⁻¹ and tan⁻¹, as the decomposition's mathematical objects say, with the other three graphs shown as required figures. A teacher note states the scope.

## L. Figure mapping
`qa-results/c12_21-figures/FIGURE_MAPPING.json` maps the figures to the inventory (labels, purposes) and to the live graphs, with differences from print listed. It records one family with six instances, not six families (L1).

## M. Graph validator and deliberate breakage
The validator now also checks:
- x-ordering and monotonic direction;
- required closed endpoints (exact, 1e-12);
- required asymptotes, with count;
- open-endpoint markers;
- label and figure identity.

The tolerances are documented: 1e-6 for samples rounded to 9 places; 1e-12 for exact metadata.

All ten brief cases are rejected (`ADVERSARIAL_RESULTS`, M1–M10):

| Case | Rejected by |
|---|---|
| wrong curve with a consistent reflection | on-curve checks of both curves |
| missing endpoint | required-endpoint check |
| excluded endpoint marked included | closed-endpoint check |
| segment across a singularity | gap check |
| asymptote as curve content | on-curve check; required-asymptote check |
| wrong branch | branch membership |
| wrong direction | ordering and direction check |
| unequal axis scaling | square viewBox plus the walker's screen-slope check |
| wrong function metadata | samples checked against `fn`; identity checks |
| missing required figure | mandatory-check consumer and ledger |

The eight c12.20 controls are kept.

## N. Equal-axis reflection
In every engine and at every width, the walker measured the drawn y = x line at a screen slope of −1.0000. Each restricted closed endpoint, mirrored in that line, landed on its inverse endpoint with 0 px error.

## O. Responsive evidence
Chapter 2 was captured at 320, 390, 768, 1024 and 1440 px (`shots-all-widths`, 30 images), and the screenshots were inspected:
- the table shows all six rows and three columns, with brackets and removed points visible;
- graph labels are at least 13.2 px at 320 px in Chrome, with a white halo.

**Known limitation:** at narrow widths some tick labels sit on the curve (legible with the halo).

## P. AI review (AI only)
The c12.20 history is kept: 8 MINOR findings (6 at Stage B: ITF-01 4, ITF-02 2; 2 at Stage C: ITF-03), all corrected.

The new c12.21 pass found 7: 4 MINOR and 3 OBSERVATION. All are corrected and pinned, with no double counting (R2). Remaining limitations are recorded per artifact.

## Q. Granularity
The three artifacts are kept, one per unit, each with a distinct action. No explanation paragraph is repeated, and ITF-02 and ITF-03 recall ITF-01 as a prerequisite. C12-Q4 is OPEN.

## R. Product presence
All families are present, with 0 missing; this includes `inverse_branch_table` and `inverse_trig_graph`. The walker's raw-value guard found 0 leaks.

## S. Public build
- Adversarial build: 9/9 cases pass. The draft count is derived as 275.
- Default and explicit public builds: 0 drafts and no Class 12 rows.
- Preview positive control: passes.

## T. Browser
| Engine | Runs | Problems |
|---|---|---|
| Chrome | 80 | 0 |
| Firefox | 80 | 0 |
| WebKit | 80 | 0 |

Total: 16 artifacts × 5 widths × 3 engines = 240 walkthroughs. The served build was identified (index `de295381…`), and the final rebuild is byte-identical.

Glyph control: the positive controls are flagged, and every Chapter 2 glyph is drawn.

Limits: Linux headless engines only. No Safari, no physical devices, no screen reader.

## U. Prior classes
- The 272 pre-existing authored sections are unchanged.
- Class 11 frozen digest `f3d2f242…` is intact: 93 units, 90 artifacts, AWAITING_HUMAN_REVIEW.
- The 13 pre-Chapter-2 Class 12 artifacts are unchanged.

## V. Coverage
- 86 units: 14 drafts, 72 NOT_STARTED; 16 artifacts.
- Chapter 1: 6/6. Chapter 2: 3/3.
- 4 obligations OPEN.
- 0 reviewed, 0 adjudicated, 0 published.

## W. QA
- tsc (app and build): 0 errors.
- Full suite: 182 files discovered and 182 executed (one run, no batching); 3,672 tests; 0 failed; 0 skipped; exit 0.
- New suites: C1221 Audit (20), GraphAdversarial (12) and Lessons (8).
- The mutation harness passes 21/21, with real evidence unchanged.

## X. Archive
`pragati-c12_21-inverse-trigonometry-HARDENED.zip`. Its SHA-256 and size are recorded in the `.sha256` file and the closing message. (A WIP archive, `pragati-c12_21-hardening-stageAB-WIP-NOT-FIRST-GREEN.zip`, was made before the browser phase.)

## Y. Non-mutation and fresh extraction
`CHECKPOINT_129_MANIFEST.json` is a per-file SHA-256 manifest. It was verified with no changed, removed or added files before regeneration, after regeneration and after the full suite. The fresh-extraction results are in the closing message.

## Z. Limitations and next step
- **Arithmetic.** Broader consolidation is still incomplete: ten modules are unmigrated, and approximate provenance is lost through field copies.
- **Review and release.** AI review only; no human review; no publication or deployment.
- **Security.** `SECURITY_SCAN_NOT_EXECUTED`.
- **Scope.** The remaining 72 units are not authorized.
- **Recommended next:** the remaining Matrices units, after separate owner authorization.

## AA. Verdict
**`CLASS_12_INVERSE_TRIGONOMETRY_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION`**, qualified:
- Chapter 2 core textbook Learn scope only;
- 14 authored draft units overall;
- broader arithmetic consolidation incomplete;
- AI instructional review only, and no human review;
- no publication and no deployment;
- the remaining 72 units are not authorized.
