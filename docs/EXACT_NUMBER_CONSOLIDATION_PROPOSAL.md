# Exact-number consolidation — proposal (checkpoint 126, c12.18)

**Status: PROPOSAL ONLY.** Nothing here is implemented. No module has been migrated, and no serialized `Rational` has changed. The owner authorized planning only ("planning, but not implementing, shared exact-number arithmetic consolidation"). Implementation needs a separate infrastructure checkpoint.

> **c12.19 (checkpoint 127) status note.** The text below is the c12.18 proposal, kept as written (history). Under `OWNER_AUTHORIZED_CLASS_12_RELATIONS_HARDENING_AND_EXACT_RATIONAL_CORE`, steps 1–2 of §7 are now implemented for two consumers only: `src/curriculum/exactRational.ts` exists; `matrix.ts` arithmetic and equality, and the affine-function arithmetic of `relationsFunctions.ts`, use it. Every other module listed in §1 is unchanged. What was implemented, what changed in behaviour, and what remains unsafe are in `docs/EXACT_ARITHMETIC_DEBT_REGISTER.md`. "Today" in §2 means c12.18; the c12.18 results are reproduced against a verbatim copy of the c12.18 `matrix.ts` (`src/curriculum/__tests__/fixtures/legacyMatrixC1218.ts`).

## 1. What exists today (inspected in the source, not recalled)

The c12.17 audit named seven modules with duplicated rational arithmetic. Reading the source shows the duplication is wider.

**Modules that declare their own `type Rational`:**

| Module | Shape | Constructor | Arithmetic | Non-test importers | Test files importing it |
|---|---|---|---|---|---|
| `coordinateGeometry.ts` | `{ num, den }` | `rational` | `ratEq`, `formatRational`, `toNumber` | 11 | 8 |
| `sampleSpace.ts` | `{ num, den }` | `rational` | own | 3 | 4 |
| `arithmeticProgression.ts` | `{ num, den }` | `rational` | own | 2 | 4 |
| `linearSystem.ts` | `{ num, den }` | `rational` | own | 4 | 1 |
| `polynomial.ts` | `{ num, den }` | `rational` | own | 4 | 3 |
| `circleRegion.ts` | `{ num, den }` | `rational` | `addR`, `subR` | 1 | 3 |
| `complexNumbers.ts` | **`{ n, d }`** (different field names) | own | own | 3 | 1 |

**Modules that reuse `coordinateGeometry`'s type but re-implement the arithmetic locally:**

| Module | Local copies |
|---|---|
| `coordinateSpace.ts` | `add`, `sub`, `mul` |
| `straightLine.ts` | `rAdd`, `rSub`, `rMul`, `rDiv`, `rNeg`, plus its own `gcd`/`lcm` |
| `conicSections.ts` | `rMul`, `rSub` |
| `probabilitySpace.ts` | `reduce`, `addRationals`, `subtractRationals`, `rationalsEqual` over `sampleSpace`'s type |
| `matrix.ts` | `qAdd`, `qSub`, `qMul`, `qDiv`, `qNeg`, with a `safe()` guard |

`relationsFunctions.ts` (c12.18) uses `matrix.ts`'s guarded functions for exact affine maps. It is the first non-matrix consumer of the guarded arithmetic.

**Radical and other exact forms.**
- `coordinateGeometry.Radical = { coefficient: Rational; radicand: number }`, with `simplifyRadical`, `formatRadical` and `distance`. It is reused by `coordinateSpace`, `straightLine` and `conicSections`.
- `circleRegion.ExactArea = { rat, pi, root3 }` holds exact multiples of π and √3.
- `complexNumbers` keeps its own exact parts.
- Each of these is a domain-specific exact form, not a general expression system.

## 2. Conventions compared

| Property | Behaviour today |
|---|---|
| Representation | Normalized `num/den` with `den > 0` and gcd 1, in plain JavaScript numbers. All `{num, den}` modules agree; `complexNumbers` uses `{n, d}`. |
| Sign | Carried by the numerator. A negative denominator is flipped. |
| Zero denominator | Throws, in every module (the messages differ). |
| Zero | `rational(0, d)` reduces to `0/1`. But for a negative `d`, every constructor except matrix's returns **`num = −0`**: `rational(0, −5)` gives `{ num: −0, den: 1 }`, checked by running the shared constructor. `===` and `ratEq` treat −0 as 0, and JSON prints `0`, but `Object.is` and vitest's `toEqual` do not. Only `matrix.safe()` normalizes it. |
| Non-integer inputs | Accepted silently everywhere except `matrix.toRational`, which refuses a non-integer float. `rational(0.1, 0.3)` gives **3602879701896397 / 10808639105689190**, not 1/3. `conicSections` deliberately converts a float with `rational(Math.round(v · 1e6), 1e6)`, so an approximation enters the "exact" type there. |
| Safe-integer range and overflow | Only `matrix.ts` checks `Number.isSafeInteger` on each result. Elsewhere, products such as `a.num · b.den` beyond 2⁵³ lose precision silently, and `ratEq`'s cross-multiplication can overflow before any result is formed. Today's lessons use small numbers, so no known content is affected, but nothing guards it. |
| Equality | `ratEq` (cross-multiplication) in `coordinateGeometry`, `rationalsEqual` in `probabilitySpace`, and structural comparison in tests. Normalization makes structural equality valid except for −0. |
| Formatting | `formatRational` prints `"n"` or `"n/d"` with an ASCII hyphen-minus. Lessons sometimes convert it to U+2212 by hand. |

## 2a. Observed: the existing overflow guard can pass a wrong answer

These are the shared constructor and product rule as written today (gcd-reduced plain numbers), run on 2026-12-04 and compared with exact BigInt arithmetic. They compute (2³⁰ + 1)/2³⁰ × (2³⁰ + k)/(2³⁰ + 1), whose exact value is (2³⁰ + k)/2³⁰:

| k | Today's result | Exact | Both parts safe integers? |
|---|---|---|---|
| 1 | 1073741825/1073741824 | 1073741825/1073741824 | yes (correct) |
| 3 | 1073741828/1073741825 | 1073741827/1073741824 | **yes, and wrong** |
| 5 | 214748366/214748365 | 1073741829/1073741824 | **yes, and wrong** |
| 11 | 720575948432343/720575941050368 | 1073741835/1073741824 | **yes, and wrong** |

The intermediate products (about 2⁶⁰) exceed 2⁵³, so the gcd step works on rounded values. `matrix.ts`'s `safe()` checks only the REDUCED result, which here is made of safe integers, so it accepts the wrong answer. No current lesson uses numbers near this size (every authored entry is a small integer or fraction), so no shipped content is known to be affected. But the guard does not give the protection its comment claims, and matrix multiplication would create such products routinely. This is the main reason for BigInt intermediates.

## 3. Incompatible assumptions to resolve before any merge

1. **Field names.** `complexNumbers` uses `{ n, d }`. Changing it would change every serialized complex value and its tests. Proposal: keep the shape and adapt it at the boundary; do not rename.
2. **Error types and messages differ** (Error versus `MatrixError` codes). Some tests match messages. Proposal: the shared core throws one typed error; module wrappers keep their current messages until their tests are deliberately updated.
3. **Approximations entering the exact type** (`conicSections` and float inputs). A strict shared constructor would refuse them, which changes behaviour. Proposal: the strict constructor is the default, a named `approximateRational(value, scale)` exists for the one deliberate use, and every use is listed.
4. **−0.** Normalizing it is right mathematically, but it changes `Object.is` results. Any test that pins `-0` would change. A search found no frozen content that depends on it; this must be re-checked at migration.

## 4. Proposed shared-module boundary

One new module, `src/curriculum/exactRational.ts`, with no dependencies:
- **type:** `Rational = { readonly num: number; readonly den: number }`, the same shape as today, so serialized values do not change;
- **construction:** `rational(num, den)` refuses non-integers, a zero denominator and unsafe integers, and normalizes the sign, the gcd and −0;
- **arithmetic:** `add`, `sub`, `mul`, `div`, `neg`, `abs`, `cmp`, `eq`, `isZero`, `isInteger`;
- **intermediates:** each operation computes in **BigInt**, reduces, then converts back, and refuses a result outside the safe range (`RationalRangeError`);
- **output:** `format` (ASCII, as today) and `formatMath` (with U+2212).

Out of scope: radicals, π multiples, complex numbers, an expression AST, symbolic or irrational matrix entries, calculus. Each of those stays in its domain module and builds on the core.

**Why BigInt intermediates.** Today a product of two safe integers can overflow even when the reduced result is small. For example, multiplying (2³⁰ + 1)/2³⁰ by 2³⁰/(2³⁰ + 1) should give exactly 1, but the unreduced numerator (2³⁰ + 1)·2³⁰ ≈ 2⁶⁰ is beyond 2⁵³. §2a records what today's code actually returns for products of this kind. BigInt intermediates make every operation exact. The safe-range check then happens once, on the reduced result. Plain numbers stay the serialized form, so nothing downstream changes. The cost is a BigInt conversion per operation; lesson-scale arithmetic is tiny, so this is negligible, but it should be measured on the matrix tests before adoption.

## 5. Migration plan (dependency-aware, for a later checkpoint)

1. **Core only.** Add `exactRational.ts` and its own exhaustive tests. These include differential tests against every existing constructor over generated inputs: integers in ±10⁶, random pairs and edge cases (0, −0, negative denominators, safe-range limits). Migrate nothing.
2. **Leaf consumers first.** Move each module whose `Rational` has no downstream importer onto the core: `circleRegion` (1 importer), `arithmeticProgression` (2), `sampleSpace` with `probabilitySpace` together (`probabilitySpace` re-implements `sampleSpace`'s arithmetic).
3. **Then `polynomial` and `linearSystem`** (4 importers each).
4. **Then `coordinateGeometry` and its dependants together:** `coordinateSpace`, `straightLine`, `conicSections`, then `matrix` and `relationsFunctions`, which switch from `matrix`'s guarded copies to the core.
5. **`complexNumbers` last, through an adapter.** No shape change.

At every step, the module's public functions keep their names: they become re-exports or thin wrappers. Deleting a local copy is the change; call sites are not rewritten.

## 6. Risks

- **Silent behaviour change** from stricter construction (floats, −0) in modules whose lessons are frozen. Mitigation: the differential tests in step 1, and every changed output listed before migration.
- **Frozen fingerprints.** The Class 9, 10 and 11 instructional fingerprints, and the Class 11 frozen digest (`f3d2f242…`), cover lesson content. They must stay byte-identical, so any formatted number that changes (for example `-0`, or a float-derived fraction) is a blocker.
- **Test churn** where tests match error messages.
- **Performance** of BigInt intermediates (expected to be negligible; measure it).
- **Scope creep** into symbolic algebra. The core must not grow an expression type.

## 7. Prior-grade regression requirements for the implementing checkpoint

- The full suite stays green, with zero tests skipped. The Class 11 frozen digest and every class fingerprint are unchanged.
- The source pin for unmigrated files is unchanged. Migrated files are declared in a footprint, with the reason for each.
- Differential tests show identical outputs for every integer input in the generated range. Every divergence (−0, float input) is enumerated and approved.
- Browser walks are run for every family whose module changed: coordinate, conic, probability, matrix, vector and relation figures.
- Public-build draft protection is unaffected; the exclusion plugin does not depend on these modules.

## 8. Recommendation

Implement steps 1–2 in the next infrastructure checkpoint, before any further matrix work (matrix multiplication creates the first large intermediate products) and before any calculus model. Do not combine this with lesson authoring.
