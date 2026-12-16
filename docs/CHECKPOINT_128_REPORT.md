# Checkpoint 128 (v0.84.0-c12.20): Inverse Trigonometric Functions and a limited exact-number extension

**Verdict: `CLASS_12_INVERSE_TRIGONOMETRY_AUTHORING_FIRST_GREEN`**, with these qualifications:
- AI review only; no human review.
- Nothing is published or deployed.
- `SECURITY_SCAN_NOT_EXECUTED`: there is no HawkScan API key.
- Ten independent arithmetic modules are not migrated (deferred).
- C12-Q4 is OPEN.
- Chapter 2 hardening is recommended next.

## A. Authorization
`OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY` (C12-Q12) covers exactly C12-ITF-01, C12-ITF-02 and C12-ITF-03.
- It is recorded in `CLASS12_SEQUENCING_EXCEPTION.json`, with history 127 NOT_AUTHORIZED → 128 AUTHORIZED, and in `CLASS12_POLICY_REGISTER.json`.
- `class12Pilot.ts` holds `CLASS12_C128_AUTHORIZATION`, with module `class12InverseTrigSections.ts`.
- Class 11 remains AWAITING_HUMAN_REVIEW, and its frozen digest is unchanged (`f3d2f242…`).

## B. Baseline
The base is `pragati-c12_19-relations-HARDENED-exact-core.zip` (sha256 `dcd65bf6…`). Before any change it had:
- 13 chapters / 65 sections / 47 subsections / 484 pages;
- 86 units, 11 drafts, 13 artifacts;
- 175 test files / 3,593 tests.

## C. coordinateGeometry: contract documented before migration
See `docs/COORDINATE_GEOMETRY_ARITHMETIC_CONTRACT.md` §1. It covers construction, decimals, normalization, −0, arithmetic, equality, ratios, radicals, serialization and formatting.

## D. Decimal policy
There are three cases:
- **Exact decimal text.** The new `exactFromDecimalString` converts it exactly.
- **Approximate numeric input.** Non-integer or unsafe input keeps the legacy approximate path, byte for byte.
- **Invalid use of the exact interface.** It throws; nothing is rounded.

## E. Migration
Safe-integer inputs now use `exactRational` (BigInt). Exports, signatures and plain `{num, den}` shapes are unchanged. Out-of-range results throw `CoordinateArithmeticError('OUT_OF_SAFE_RANGE')`.

## F. Consumer audit
The contract §3–§4 and `qa-results/c12_20-arith/COORDINATE_GEOMETRY_CALL_AUDIT.json` classify every consumer:
- **Direct:** coordinateGeometry.
- **Indirect:** straightLine, coordinateSpace, conicSections, five section modules and CoordinateLineGraph.
- **Independent:** ten modules, not migrated.
- **Approximate paths:** the p3 projection, collinearByDistance and conic rounding.

## G. Prior-grade gate
- **K6:** all 272 pre-existing authored sections keep their pre-migration digests.
- **K5:** on 2,500 lesson-scale configurations, every export equals c12.19.
- **K4:** on 4,000 BigInt-oracle cases, each result is equal to the oracle or refused; none is wrong.
- The Class 10 suite passes unedited.

Changes are classified as follows:
- −0 → 0: equivalent normalization.
- Large intermediates and `ratEq`: defect corrections.
- Out of range: validation change.
- One unintended regression (the Class 10 inconsistent-ratio case) was found and fixed before acceptance.

## H. Negative controls
The c12.18 matrix defect (X1–X4) is preserved. A new control, K3, keeps the legacy `ratEq` defect, using a verbatim c12.19 fixture.

## I. Exact angles
`inverseTrig.ts` reuses `angleMeasure.RadianAngle`; its π coefficients go through `exactRational`. Periodic reduction (`inverseOfForward`) is exact for every rational multiple of π. Exact values, numeric samples and display text are separate types.

## J. Limited radicals
`specialAngles.Exact` (p/q)√k is reused. The supported values are 0, ±1, ±1/2, ±√2/2, ±√3/2, ±√3, ±√3/3 and their reciprocals. Comparison with rationals is exact (BigInt squares). A radical is never stored as a Rational, and there is no algebraic-number system.

## K. Stage A archive
`pragati-c12_20-inverse-trig-infrastructure-FIRST-GREEN.zip`, sha256 `dee7f35a…`, 198,150,577 bytes.

## L. Source safeguards
- ERR-03: the §2.1 preview is not reproduced.
- ERR-11: R − (−1, 1) is used; the two-point form appears only as a named error.
- ERR-12: no stale exercise reference.
- ERR-56: the branch is authored as [−3π/2, −π/2]. Every listed branch is checked with `sineIsOneOneOn`, and the rendered [−3π/2, π/2] fails. The rendering never appears in student text.
- §2.3/F2 stays optional and is absent (test Y4).

## M. ITF-01
Artifact `ncert_lemh1_s2_2_inverse_domains_lesson`:
- all six functions in NCERT notation;
- the link from periodicity to REL-06;
- domain versus range, and inverse versus reciprocal;
- L-2.TABLE as the new `inverse_branch_table` family.

## N. Branch table
`BRANCH_TABLE` is the single source. It uses closed and open bounds, removed points and two-piece domains, with "unbounded" tags and no Infinity values. The validator refuses a tampered row.

## O. Domain versus evaluator
Results are tagged `value`, `outside_domain`, `unsupported`, `malformed` or `forward_undefined`, and never NaN. sin⁻¹(1/3) is taught as defined but not a special angle.

## P. ITF-02
Artifact `ncert_lemh1_s2_2_principal_values_lesson`. All seven oracle values from the brief, sin⁻¹(sin 3π/5) = 2π/5, negative angles, multiple periods, endpoints and asymptotic points are pinned against hand-derived values (Y1–Y3). Cancellation is always stated with its condition (Y2).

## Q. Float audit
`approximateInverse` is used for sampling only. cot⁻¹ x = π/2 − tan⁻¹ x; the `atan(1/x)` negative control is in V7 and G3. No NaN result is possible.

## R. Stage B archive
`pragati-c12_20-inverse-trig-values-FIRST-GREEN.zip`, sha256 `e33c9829…`, 198,187,385 bytes.

## S. ITF-03
Artifact `ncert_lemh1_s2_2_inverse_graphs_lesson`, with the new `inverse_trig_graph` family. Fig 2.1–2.6 are mapped in `qa-results/c12_20-figures/FIGURE_MAPPING.json`, with the differences from print listed.

## T. Graph contract
- No undefined points.
- Pieces end at gaps.
- Asymptotes are separate guide lines.
- Only the principal branch is reflected; the rest is faint context.
- Each inverse point is sampled independently and checked against f(y) = x.

Eight negative controls (G3) break each rule, and each is refused. Equal scaling is checked on the data and in pixel space (G4: drawn reflection within 3 px).

## U. Product presence
Every new family is:
- registered in `VisualSpec`, `validateVisual`, the `LearnSectionView` dispatch and the representation contract;
- covered by renderer tests;
- found in the all-family presence run, which has 0 missing families (`qa-results/c12_20-browser/ALL_FAMILY_PRESENCE.txt`).

## V. Narrow screens and glyphs
Walk findings, all fixed:
- 10.2 px graph labels at 320 px, fixed with a 250-unit viewBox;
- clipped table cells after an attempted nowrap, reverted;
- a Firefox "1" × "−1" label collision, fixed by suppressing an overlapping y-label.

The glyph control flags the private-use and U+20D7 positive controls. It draws ⁻, ¹, π, √, ∞, θ, ±, ≤, ≥ and ∈ (`GLYPH_DETECTOR_CONTROL.json`). The 320 px screenshots were inspected.

## W. Authoring standards
Granularity is decided from the objectives (GD-C12-ITF0102 SEPARATE; GD-C12-ITF03 ONE_UNIT_ONE_ARTIFACT), and C12-Q4 is OPEN. No optional identities or calculus are taught.

## X. AI review
`CLASS12_INVERSE_TRIG_AI_REVIEW.c12_20.json` covers 3 artifacts and 9 objectives. It made 8 MINOR findings, all corrected and pinned. AI only; no lifecycle change.

## Y. Protection
The 13 prior Class 12 artifacts keep their digests (C1219 L1, lifecycle-aware). All 272 pre-existing sections in every grade are unchanged (K6). Class 11: 93 units, 90 artifacts, AWAITING_HUMAN_REVIEW.

## Z. Browser walks
`walkClass12Pilot.mjs` was run against the served preview build, identified by index `43b62273…` and entry `ae8ab5c6…`. A final rebuild is byte-identical.

| Engine | Runs | Problems |
|---|---|---|
| Chrome | 80 | 0 |
| Firefox | 80 | 0 |
| WebKit | 80 | 0 |

Total: 16 artifacts × 5 widths × 3 engines = 240 runs.

## AA. Public-safe
- `adversarialDefaultBuild`: 9/9 cases pass, with the dynamic denominator of 275 drafts (not 272).
- Public build: 0 drafts, 0 prose, no Class 12 chapters or rows.
- Explicit public build: passes.
- Preview positive control: drafts present.
- The walker's raw-value and leaked-object guard found 0 leaks.

## AB. Non-mutation and counts
- `CHECKPOINT_128_MANIFEST.json` (2,417 files) was verified unchanged after the full suite.
- Regeneration reaches a fixed point; `validateDecomposition` is valid; the mutation harness passes 21/21 with real evidence unchanged.
- Counts: 86 units / 14 drafts / 72 NOT_STARTED. Chapter 2 is 3/3; 16 artifacts; 4 obligations OPEN.
- tsc (app and build): 0 errors.
- Full suite: 179 files discovered and 179 executed; 3,632 tests; 0 failed; 0 skipped.

## AC. Closure
- `SECURITY_SCAN_NOT_EXECUTED` is preserved.
- Archives (none overwritten): Stage A and Stage B above, and the final `pragati-c12_20-inverse-trigonometry-FIRST-GREEN.zip`, verified from a fresh extraction.
- Recommended next: Chapter 2 hardening.
