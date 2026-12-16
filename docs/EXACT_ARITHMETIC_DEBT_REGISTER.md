# Exact arithmetic — implementation record and remaining debt (checkpoint 127, c12.19)

Authorization: `OWNER_AUTHORIZED_CLASS_12_RELATIONS_HARDENING_AND_EXACT_RATIONAL_CORE`.
Design: `docs/EXACT_NUMBER_CONSOLIDATION_PROPOSAL.md` (c12.18).

**Scope of this checkpoint.** One shared core and two consumers. This is not a consolidation of Pragati's arithmetic: eleven other modules keep their own rational code (§3).

## 1. The defect that was removed

The defect is in **rational multiplication** (`matrix.qMul`), and in the Number cross-multiplication used for equality. It is not in a matrix-by-matrix product: Pragati has no matrix-by-matrix product, and none was added. `qMul` is used by:

- matrix scalar multiplication (`scale`, `negate`);
- unknown-entry substitution (`substitute`, `solveEntrywise`);
- and, until c12.19, the exact affine maps in `relationsFunctions.ts`.

c12.18 `qMul` multiplied in JavaScript numbers, reduced the rounded product with a float gcd, and then checked only that the reduced parts were safe integers. Against the unmodified c12.18 source (record: `qa-results/c12_19-arith/DEFECT_REPRODUCTION_pre_migration.json`), with an independent BigInt oracle:

| k | (2³⁰+1)/2³⁰ × (2³⁰+k)/(2³⁰+1): c12.18 result | exact | parts safe? |
|---|---|---|---|
| 3 | 1073741828/1073741825 | 1073741827/1073741824 | yes — wrong |
| 5 | 214748366/214748365 | 1073741829/1073741824 | yes — wrong |
| 11 | 720575948432343/720575941050368 | 1073741835/1073741824 | yes — wrong |

There was a second defect, found in this checkpoint: **equality**. `ratEq` (cross-multiplication in numbers) and therefore `matrix.compareMatrices` call (2³⁰+3)/2³⁰ and (2³⁰+4)/(2³⁰+1) **equal**, although (2³⁰+3)(2³⁰+1) − (2³⁰+4)·2³⁰ = 3.

A third case was found while writing the tests: c12.18 `matrix.q(0.1)` returned 3602879701896397/36028797018963970. Its denominator is not a safe integer, and nothing refused it.

All three are kept as permanent negative controls. `src/curriculum/__tests__/fixtures/legacyMatrixC1218.ts` is the c12.18 `matrix.ts` byte for byte except its import path (test X1 checks the digest `12de14e1…`), and tests X2–X3 and C4 show it failing the oracle.

No shipped lesson was affected: every authored matrix and function value is small. All 13 Class 12 lesson digests are unchanged by the migration (test L1, pinned from the c12.18 ledger).

## 2. What was implemented

`src/curriculum/exactRational.ts`:

- **Shape.** Values keep the shape `{ num: number; den: number }`. No BigInt leaves the module.
- **Normalized output.** Every returned value has den > 0, is in lowest terms, has one zero (`{0, 1}`, never −0), has safe-integer parts, and is frozen.
- **BigInt intermediates.** Every intermediate is computed in BigInt (cross products, sums and the gcd). The result is reduced exactly, then converted back. A result that does not fit in safe integers throws `ExactRationalError('OUT_OF_SAFE_RANGE')`. It never rounds.
- **Runtime validation.** Inputs are refused with these codes: NaN (`NOT_A_NUMBER`), ±Infinity (`NOT_FINITE`), a non-integer part (`NOT_INTEGER`), an unsafe integer part (`UNSAFE_INTEGER`), a zero denominator (`ZERO_DENOMINATOR`), a malformed object (`MALFORMED_RATIONAL`), and division by a zero rational (`DIVISION_BY_ZERO`). Non-normalized operands such as 2/4 or 1/−2 are accepted and normalized.
- **Exports.** `exact`, `toExact`, `isNormalizedRational`, `rAdd`, `rSub`, `rMul`, `rDiv`, `rNeg`, `rAbs`, `rCompare`, `rEq`, `rSign`, `rIsZero`, `rIsInteger`, `formatExact` (the same text as the older `formatRational`) and `formatExactMath` (with U+2212).
- **Equality and ordering.** Decided by BigInt cross-multiplication.

**Consumers migrated**

- `matrix.ts`:
  - `qAdd`, `qSub`, `qMul`, `qDiv`, `qNeg`, `q`, entry construction and entry equality now go through the core.
  - Exported names are unchanged.
  - A thin wrapper turns core errors into the existing `MatrixError` codes and messages (test C3 compares the messages with the legacy fixture's).
  - The data representation, dimensions, entry order, unknown-entry reasoning and formatting are unchanged.
- `relationsFunctions.ts`:
  - The affine-map arithmetic, equality and formatting import from the core directly, so the module no longer imports anything from `matrix.ts` (test F1).
  - `class12RelationsSections.ts` likewise now takes `q` from the core.

**Behaviour changes (all intended)**

| Change | Class |
|---|---|
| Products, sums and quotients with intermediates beyond 2⁵³ are now exact, or refused with OUT_OF_SAFE_RANGE (in matrix code, `MatrixError('NON_EXACT_ENTRY')`); they were wrong | correction of a mathematical defect |
| Entry equality (`compareMatrices`, `matricesEqual`, `positionsOf`, `classify`) is exact for large entries; it could be wrong | correction of a mathematical defect |
| `matrix.q(0.5)`, `q(0.1)`, `q(1, 0)` now throw `MatrixError('NON_EXACT_ENTRY')`. Before: 1/2 by luck, an unsafe value, and a plain `Error` respectively | deliberate stricter validation |
| `matrix.q(0, −5)` is now `{0, 1}`; it was `{−0, 1}` | equivalent representation normalization |
| An affine map's coefficients are validated, normalized and frozen when the map is built; a malformed coefficient throws `ExactRationalError` at `affine(…)` instead of later | deliberate stricter validation |
| Affine overflow now throws `ExactRationalError('OUT_OF_SAFE_RANGE')` rather than `MatrixError('NON_EXACT_ENTRY')`: functions no longer depend on matrix errors | intended error-contract change (no caller depended on it) |
| Values on lesson scale (3,000 generated cases with \|parts\| ≤ 1000): identical results (test C2) | no change |

No unintended regression was found. The full suite and all 13 lesson fingerprints are unchanged.

## 3. Remaining unmigrated arithmetic (deferred by the owner; not changed)

| Module | Remaining risk |
|---|---|
| `coordinateGeometry.ts` | **Migrated at c12.20 (checkpoint 128)** for exact (safe-integer) inputs; see `docs/COORDINATE_GEOMETRY_ARITHMETIC_CONTRACT.md`. Non-integer and unsafe numeric input deliberately keeps the legacy approximate path. c12.21: the approximate path records its results (`isApproximate`), and a recorded value is never fed to the exact path. The record does not survive a field-by-field copy (see the contract §6–§7). |
| `coordinateSpace.ts` | local `add`/`sub`/`mul` in numbers; no range check. |
| `straightLine.ts` | local `rAdd`…`rDiv`, `gcd`, `lcm` in numbers; no range check. |
| `conicSections.ts` | local `rMul`/`rSub`; deliberately rounds floats into the exact type (`rational(Math.round(v·1e6), 1e6)`). That is an approximation by design. |
| `sampleSpace.ts`, `probabilitySpace.ts` | own `rational`/`reduce` and add/subtract/equality in numbers. |
| `arithmeticProgression.ts`, `polynomial.ts`, `linearSystem.ts` | own rational types and arithmetic in numbers. |
| `circleRegion.ts` | own type; `ExactArea` (multiples of π and √3) is a domain form, unchanged. |
| `complexNumbers.ts` | `{ n, d }` shape, kept as is (not renamed); own arithmetic in numbers. |
| Radicals (`coordinateGeometry.Radical`) | unchanged; no general expression system was introduced. |

Today's lessons in these modules use small values, and their prior-grade tests are unchanged and pass. Nothing guards them against large values. Each needs its own migration with compatibility checks, in the order the proposal gives (§7). `coordinateGeometry` was migrated first, at c12.20. The ten modules above remain unmigrated; the c12.20 brief forbids migrating them.

## 4. Regression evidence

- `src/curriculum/__tests__/v0840C1219ExactRational.test.ts`, oracle-based. Hand-derived literals, plus a BigInt oracle written in the test.
- The c12.18 defect is reproduced and kept as a negative control (X1–X4).
- Generated inputs from seeded mulberry32 streams: about 24,000 operations across four streams (small values, 2²⁰–2³², 2⁴⁰–2⁵², within 1000 of `MAX_SAFE_INTEGER`, both signs), plus comparison, ordering, identities and affine inverses.
- The sample is not exhaustive, and no claim is made about all JavaScript integers.

## 5. c12.21 (checkpoint 129): remaining limitations, after the hardening audit

- `coordinateGeometry` is exact only for exact input (see the contract §6). Approximate input stays approximate and is recorded as such, and the record is lost if a consumer copies fields.
- `straightLine`, `coordinateSpace` and `conicSections` still do local Number arithmetic. They copy fields, so they would drop an approximate record. No current caller passes them an approximate value; only drawing code uses floats. Not migrated (deferred, as the brief requires).
- `angleMeasure.piMultiple` reduces with a Number gcd. That is exact for safe-integer parts, and a non-safe part is refused by `inverseOfForward` as malformed. Periodic reduction in `inverseTrig` is BigInt end to end, and its result always fits (its denominator divides the input's).
- `specialAngles.exact` normalizes radicals with Number arithmetic. `inverseTrig.specialArgument` refuses radicands above 2³¹ and any normalization that leaves the safe range, rather than rounding. This is a narrow special-value representation, not an algebraic-number system.
- The other seven independent modules are unchanged (section 3).

## 6. c12.22 (checkpoint 130): the Matrices completion

- **Added (authorized):** `rSumOfProducts` in the exact core. A sum of products is kept in BigInt and reduced as it goes; it is converted to safe integers once, at the end. A row-by-column entry whose partial sums overflow but whose value fits is returned exactly; for example, [[M, M]]·[[2],[−2]] = [[0]] with M = 2⁵³ − 1. A value that does not fit raises `UNREPRESENTABLE_RESULT`, and nothing is rounded. The symmetric and skew-symmetric parts ½(aᵢⱼ ± aⱼᵢ) use the same single conversion. An `rAdd`-then-`rMul` route refused (M + M − 2)/2, and the oracle suite caught that case (`v0840C1222MatrixOracle` E5).
- **Moved, not redesigned:** the approximate-provenance record moved from `coordinateGeometry.ts` into `exactProvenance.ts`. coordinateGeometry consults it exactly as before, and the c12.21 tests are unchanged. Matrix entries now consult it too (see the contract, §8).
- **Not migrated (deferred, as the brief requires):** the ten independent arithmetic modules in §3 and §5 are unchanged.
- **Limitation, unchanged in kind:** a field copy (`{ num: r.num, den: r.den }`) or a JSON round trip of an approximate value carries no record and is accepted as exact. `v0840C1222MatrixOracle` H2 states this boundary as a test, so it cannot be mistaken for an enforcement claim.

## 7. c12.23 (checkpoint 131): Matrices hardening

- **Reproduced against unmodified c12.22** (`qa-results/c12_23-matrices/REPRODUCTION_c12_22_RUNTIME.json`): sparse rows and entries produced `undefined` entries; `null` / non-array rows raised incidental `TypeError`s; forged matrices produced plausible results; invalid orders (0, −1, 1.5, NaN, ∞, unsafe, `{}`) were accepted by `productOrder`; `qAdd(approx, 0)` laundered a marked approximate value into a fresh, unmarked one that `matrix()` accepted; `rSumOfProducts` accepted a marked approximate factor; huge orders exhausted the heap or never terminated.
- **Fixed in the core:** `toExact` refuses a marked approximate value (`APPROXIMATE_INPUT`), so no core operation can launder one into an unmarked result. `rSumOfProducts` walks its terms by index and refuses holes and missing factors. Error codes at the core stay `OUT_OF_SAFE_RANGE`; the matrix layer reports `UNREPRESENTABLE_RESULT` for the c12.22 operations and keeps `NON_EXACT_ENTRY` wording for the c12.19 ones (pinned by C1219 C3).
- **Fixed in matrices:** explicit-presence validation at every public boundary (`MISSING_ENTRY`), `APPROXIMATE_ENTRY`, order validation and a declared resource limit (`RESOURCE_LIMIT`: 64 per dimension, 4,096 entries) checked before allocation, deep freezing of constructor-built and symbolic matrices, and a constructor record (WeakSet) used only as a fast path — a structurally valid hand-built matrix is fully validated every time and is never treated as constructor-built.
- **Oracle evidence:** `v0840C1223MatrixHardening` G1–G3 (500 generated sums against an independent BigInt oracle, mixed and negative denominators, multi-term cancellation, sparse term lists) and M1–M6.
- **Unchanged limitation (not solved):** the provenance record belongs to the object; a field copy or JSON round trip is accepted as exact (`v0840C1223MatrixHardening` P2, `v0840C1222MatrixOracle` H2). The guarantee is therefore: *every value that reaches a matrix through Pragati's exact constructors, or through a known-approximate object, is classified correctly*; it is not a universal provenance guarantee.
- **Scope of the authored-lesson guarantee:** every numerical matrix in the Chapter 3 lessons is constructor-built (P3).
- **New debt recorded for Chapter 4:** `rSumOfProducts` bounds its *inputs* to safe Rationals, so nested intermediates (minors) cannot be stored in it. See `docs/DETERMINANTS_ARCHITECTURE_HANDOFF.md` §2–§3 (Fixtures A and B).
- **Still deferred:** the ten independent arithmetic modules in §3 and §5 are unchanged.

## 8. c12.24 (checkpoint 132): Determinants

- New: a private exact BigInt rational inside `determinant.ts` for every Chapter 4 computation. Public results remain `{ num, den }` safe-integer Rationals, converted once at the output boundary; an exact value that does not fit is refused with `UNREPRESENTABLE_RESULT`, never rounded. A storage refusal is never reported as singularity or inconsistency (`v0840C1224DeterminantOracle` F2–F4, K4, S3).
- Inputs reuse `assertNumericMatrix` (explicit entries, normalized safe Rationals, no symbolic or known-approximate entries). Triangle vertices are built with `matrix()`, so floats and marked approximate coordinates are refused.
- Unchanged: field copies and JSON round trips still lose the approximate record; the ten independent arithmetic modules of §3 and §5 are still unmigrated; irrational entries are not representable (owner decision B: Rational-only computation).
- Drawing-only floating point: the triangle figure converts exact coordinates to floats to place SVG points; Δ, areas and collinearity are exact.

## 9. c12.25 (checkpoint 133): Determinants hardening — audit of the private BigQ arithmetic

Inspected: `determinant.ts` (BigQ), `exactRational.ts`, `exactProvenance.ts`, `matrix.ts` (`assertNumericMatrix`).

| Contract point | BigQ in determinant.ts | exactRational.ts | Same? |
|---|---|---|---|
| Normalized n/d, d > 0, gcd 1 | `bq()` after every operation | `fromBig()` after every operation | yes |
| Exact zero | `{ n: 0n, d: 1n }` (BigInt has no −0) | `{ num: 0, den: 1 }`, never −0 | yes |
| Negative signs | moved to the numerator in `bq()`; `neg` flips n | same | yes |
| + − × ÷ | BigInt cross products, unbounded | BigInt cross products, then the RESULT must fit | differs by design: BigQ intermediates may be any size (owner decision A) |
| Division by zero | `MatrixError('DIVISION_BY_ZERO')` (internal; every division follows an exact non-zero test) | `ExactRationalError('DIVISION_BY_ZERO')` | same condition, different error class |
| Output limit | `fits()`: \|n\| ≤ 2⁵³ − 1 and d ≤ 2⁵³ − 1; `out()` → `MatrixError('UNREPRESENTABLE_RESULT')` | `OUT_OF_SAFE_RANGE` | same bound, different code (matrix.ts already maps core codes) |
| Inputs | validated by `assertNumericMatrix`, which REFUSES unnormalized entries (MALFORMED_MATRIX) | `toExact` ACCEPTS and normalizes 2/4 | differs: the matrix contract is stricter; documented, not changed |
| Number arithmetic | none establishes a value: the only `Number(...)` is the final conversion of an already-checked safe BigInt in `out()` | none | yes |
| BigInt leaving the module | never (BigQ is not exported; `out()` returns `{ num, den }` numbers) | never | yes |

No determinant, minor, cofactor, inverse entry, solution or consistency classification is decided with Number
arithmetic. Floating point appears only in the triangle DRAWING positions (`DeterminantFigures.tsx`), never in Δ, the
area or collinearity, and in `equationOf` only as `Math.abs` of a safe integer for formatting.

**Duplication that matters for calculus planning.** Two exact-rational implementations now exist: the bounded public
core (`exactRational.ts`) and an unbounded private one (BigQ). Calculus will need exact intermediates that may exceed the
stored format (limits of rational functions, one-sided derivative quotients). Recommendation for the calculus pilot (not
done here): extract ONE internal unbounded rational, never exported to lesson data, used by both determinant.ts and the
calculus models, with the existing bounded `out()` conversion as the only exit. A project-wide refactor was not
undertaken (brief §3).

**Provenance limitation (unchanged).** A field copy or JSON round trip of a marked approximate value carries no marker
and is accepted as exact (regression V4). Exact provenance is per object, not universal.
