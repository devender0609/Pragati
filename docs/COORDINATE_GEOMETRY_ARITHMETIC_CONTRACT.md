# coordinateGeometry arithmetic: contract before and after the c12.20 migration

Checkpoint 128 (v0.84.0-c12.20), brief §3–§5. `src/curriculum/coordinateGeometry.ts` now uses the shared exact
core (`exactRational.ts`) for exact inputs. Exports, signatures and return shapes are unchanged.
The c12.19 module is kept verbatim as a fixture,
`src/curriculum/__tests__/fixtures/legacyCoordinateGeometryC1219.ts` (sha256 `0c4494ce…`), so the old behaviour stays testable.

## 1. Legacy contract (c12.19, documented before the change)

| Topic | c12.19 behaviour |
|---|---|
| Construction | `rational(num, den)` accepted any JS numbers, floats included, and reduced them with a Number gcd. A zero denominator threw `Error('rational with zero denominator')`. |
| Decimals | No decimal parsing. `rational(0.1, 0.3)` gave 3602879701896397/10808639105689190, the quotient of the binary floats. `pt('P', 2.6, y)` stores 2.6 as its exact binary value. |
| Normalization | The sign moved to the numerator. `rational(0, −5)` returned `{num: −0, den: 1}`. |
| Arithmetic | `addR`, `subR` and `mulR` cross-multiplied in Number, with no range check, so large intermediates were silently rounded. |
| Equality and comparison | `ratEq` compared `a.num·b.den === b.num·a.den` in Number and could report unequal fractions as equal (c12.19 test X3). There was no ordering function; `ratioOf` and `isInternalPoint` compared materialised ratios. |
| Radicals | `Radical {coef, radicand}` and `simplifyRadical` worked on integers, with no change in this checkpoint. `distance` returns a radical only for an integer squared distance; otherwise it returns `{exactSquare}`. |
| Serialization | Plain mutable `{num, den}` objects. JSON writes −0 as 0. |
| Formatting | `formatRational` and `formatPoint` used the text form; −0 printed as `0`. |

## 2. New contract (c12.20)

| Topic | c12.20 behaviour | Classification |
|---|---|---|
| Exact inputs | When every input is a safe integer, construction and arithmetic go through `exactRational` (BigInt intermediates). Values are normalized, and a result outside the safe range throws `CoordinateArithmeticError('OUT_OF_SAFE_RANGE')` instead of rounding. | defect correction |
| −0 | `rational(0, −d)` is `{0, 1}`. Serialized output (JSON) and formatted output are byte-identical to before. | equivalent normalization |
| Approximate numeric input | A non-integer, or an integer-valued but unsafe number, takes the legacy path unchanged: `rational(0.1, 0.3)`, `pt(…, 2.6, …)` and the 3-D projection give exactly what they gave before. This keeps old behaviour; it is not exactness. | compatibility (approximate path) |
| Exact decimal conversion | New `exactFromDecimalString('2.75')` gives 11/4 from the decimal text. It accepts only `[+−]digits[.digits]` and rejects exponents, separators, surrounding spaces and non-strings with `MALFORMED_RATIONAL`. Existing callers do not use it. | new interface (no existing caller changed) |
| Invalid use | A zero denominator gives the old message. Other invalid exact operations throw `CoordinateArithmeticError` with the core's code. Nothing is rounded to fit. | validation change (stricter, new failures only beyond the old range) |
| Equality | Safe-integer parts compare by BigInt cross-multiplication (`rCompare`), so unequal fractions are never called equal. Other inputs use the legacy comparison. | defect correction |
| Ratios | `ratioOf` and `isInternalPoint` decide with BigInt cross-multiplication before materialising t, so a point with inconsistent coordinate ratios is rejected exactly (Class 10 case: x built from the float 2.6). | defect correction (no rounding, no new exception) |
| Output shape | Each result is a plain, unfrozen `{num, den}`, as before, so callers that mutate or spread values are unaffected. | unchanged |
| Radicals and formatting | Unchanged. | unchanged |

## 3. Call audit (evidence: `qa-results/c12_20-arith/COORDINATE_GEOMETRY_CALL_AUDIT.json`)

An instrumented full-suite run recorded every call that would behave differently. The instrumentation was reverted, and the file digest re-verified afterwards.

- **−0 construction (338 calls):** production site `straightLine.rDiv`; the rest come from tests. The result is equivalent after serialization.
- **Non-integer input (251 calls):** production site `coordinateSpace.p3`, the 3-D figure projection (246 calls); the rest are test fixtures. These calls stay on the legacy approximate path.
- **Unsafe-integer input (7) and unsafe `ratEq` products (3):** tests only. Unsafe input stays on the legacy path. `ratEq` products are now exact.

## 4. Consumers (transitive audit)

| Consumer | Class | Notes |
|---|---|---|
| `coordinateGeometry.ts` | directly migrated | this change |
| `straightLine.ts`, `coordinateSpace.ts`, `conicSections.ts` | indirect | They import `rational`, `ratEq` and `Rational`. Their own local arithmetic stays in Number (see the debt register). |
| `coordinateClass10Sections.ts`, `straightLinesClass11Sections.ts`, `spaceClass11Sections.ts`, `conicClass11Sections.ts`, `class12PilotSections.ts` | indirect | Their authored content is pinned by digest: all 272 sections are byte-identical (test K6). |
| `features/learn/CoordinateLineGraph.tsx` | indirect (renderer) | It consumes `toNumber` and formatted points. Its inputs are unchanged because the content digests are unchanged. |
| `sampleSpace`, `probabilitySpace`, `arithmeticProgression`, `polynomial`, `linearSystem`, `circleRegion`, `complexNumbers`, and the local arithmetic of `straightLine`, `coordinateSpace` and `conicSections` | independent | Not migrated (the owner deferred them, and the brief forbids it). |
| `coordinateSpace.p3` projection, `collinearByDistance` (float tolerance), the conic `Math.round(v·1e6)` rounding | approximate paths | Approximate by design. They are unchanged and are not presented as exact. |

## 5. Prior-grade gate (tests `v0840C1220CoordinateCompat.test.ts`, K1–K7)

- **K6.** Every authored section in every grade (272) has the sha256 it had before the migration. The digests are pinned in `qa-results/c12_20-arith/AUTHORED_SECTION_DIGESTS_pre_migration.json`.
- **K5.** On 2,500 generated lesson-scale configurations, every exported calculation equals the c12.19 result: distance, radical formatting, section point, ratio, internal point, quadrilateral class, equidistance, collinearity and section validation.
- **K4.** On 4,000 generated safe-integer configurations, from lesson scale up to 2⁴⁵, each result either equals the BigInt oracle or is refused with `OUT_OF_SAFE_RANGE`. No result is wrong.
- **K3** keeps the legacy defect as a negative control: legacy `ratEq` returns true for unequal fractions, and the live version returns false.
- The Class 10 coordinate suite passes unedited.

One unintended regression was found during the migration, and it was fixed before acceptance. The Class 10 inconsistent-ratio case started throwing because t had denominator 2⁵³. The ratio checks now decide by cross-multiplication first (K7).

## 6. c12.21 (checkpoint 129): the boundary, re-audited

The c12.20 rule chose the exact path when "every part is a safe integer". That rule had a gap. The approximate path itself returns safe-integer parts: `pt('P', 2.6, 0)` stores 2.6 as 5854679515581645/2251799813685248. A value like that would have been treated as exact input, and anything computed from it would have been presented as exact.

| Input | Path | Guarantee |
|---|---|---|
| Every part a safe integer, and no part produced by the approximate path | exact (BigInt core) | exact result, or `OUT_OF_SAFE_RANGE`; never rounded |
| A non-integer or unsafe part (e.g. 8.12, 2⁶⁰) | approximate (c12.19 formula) | the c12.19 value, byte for byte; recorded as approximate |
| A value recorded as approximate, or computed from one, even with integer-looking parts | approximate | as above; the result is recorded as approximate too |

**How approximate results are identified.** `isApproximate(value)` reports it for a Rational, a Point or a Radical. The record is kept in a WeakSet, so it is invisible to JSON, to `Object.keys` and to the stored shape. No serialized or authored content changed (test K6 and the 272 digests).

## 7. Approximate provenance: who can receive an approximate value

Measured by the c12.20 call audit and re-checked by reading the consumers:

- **`coordinateSpace.p3` with float arguments.** Called only by `CountingVisuals.tsx` (axis ends and label positions) and `PositionVectorFigure.tsx` (`at(x, y, z)`). Both pass the point straight to `project3D` to get screen coordinates. These are drawing positions, not mathematics a student is shown as exact.
- **`inverseTrig.ts` (principal values, branches, graphs).** It does not import `coordinateGeometry`, directly or transitively (test A6). So principal-value reasoning cannot depend on the approximate path.
- **Authored content.** Every authored coordinate is an integer or an exact fraction, and stays on the exact path (K5, K6).

**Limitation.** The record belongs to the object. A consumer that copies the fields into a new object, or calls `rational(r.num, r.den)`, loses it, and the copy is treated as exact. The local arithmetic of `straightLine`, `coordinateSpace` and `conicSections` builds new values this way. Those modules are among the ten deferred independent modules. The audit found no case where they receive an approximate value: the only float inputs are the drawing calls above. This is recorded in `docs/EXACT_ARITHMETIC_DEBT_REGISTER.md`.

## 8. c12.22 (checkpoint 130): the record is shared with the matrix boundary

The WeakSet of approximate values moved to `src/curriculum/exactProvenance.ts`, which provides `markApproximate` and `isMarkedApproximate`. `coordinateGeometry` marks and consults values through it, and its behaviour is unchanged: every c12.20 and c12.21 coordinate test passes unmodified.

`matrix.ts` now refuses an entry that the approximate path produced, with `NON_EXACT_ENTRY`. It does this both when a matrix is built and when one of the c12.22 operations receives a hand-built matrix. Two safe-integer parts are not, by themselves, proof that a value is exact.

| Entry given to a matrix | Result |
|---|---|
| An integer, `q(n, d)` / `exact(n, d)`, or `exactFromDecimalString('2.6')` | accepted (exact) |
| A non-integer float such as 2.6 | refused: `NON_EXACT_ENTRY` |
| A value from `legacyApproximateRational` / the approximate coordinate path | refused: `NON_EXACT_ENTRY` (H1) |
| A field copy or JSON copy of such a value | **accepted. The record cannot follow a copy. This is a stated boundary, not enforcement (H2).** |

## 9. c12.23 (checkpoint 131): the record is enforced in the exact core

c12.22 checked the record only at the matrix boundary. A legacy wrapper could therefore launder a marked value: `qAdd(approx, 0)` built a fresh, unmarked Rational that `matrix()` accepted (reproduced in `qa-results/c12_23-matrices/REPRODUCTION_c12_22_RUNTIME.json`). From c12.23 the core `toExact` refuses a marked value with `APPROXIMATE_INPUT`, and the matrix layer reports it as `APPROXIMATE_ENTRY` (formerly `NON_EXACT_ENTRY` for this case).

| Entry given to a matrix (c12.23) | Result |
|---|---|
| An integer, `q(n, d)` / `exact(n, d)`, `exactFromDecimalString('2.6')` | accepted (exact) |
| A non-integer float such as 2.6 | refused: `NON_EXACT_ENTRY` |
| A marked approximate value, directly, via `matrixFromRule`, as a scalar, in a hand-built matrix, through `qAdd`/core arithmetic, in comparison or classification | refused: `APPROXIMATE_ENTRY` / `APPROXIMATE_INPUT` (`v0840C1223MatrixHardening` P1) |
| A field copy or JSON copy of such a value | **accepted. Unchanged boundary, stated as a test (P2), not enforcement.** |

coordinateGeometry's own behaviour is unchanged: every c12.20–c12.22 coordinate test passes unmodified.
