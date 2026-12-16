# Chapter 4 (Determinants): architecture hand-off note

Checkpoint 131 (v0.84.0-c12.23), correcting the checkpoint 130 note. **This is a planning note only.** Nothing described here is implemented. Checkpoint 131 (`OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING`, C12-Q15) authorizes no units; checkpoint 130 (`OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION`, C12-Q14) covered exactly C12-MAT-05 to C12-MAT-09. Determinant, adjugate, rank, linear-system solving and inverse computation remain banned by the export-name tests (`v0840C1216Class12Matrix` B3, `v0840C1219ExactRational` C5).

Evidence for every numerical claim below: `src/curriculum/__tests__/v0840C1223DeterminantsHandoff.test.ts` (test-local, unexported BigInt oracles: Leibniz permutation sum, Laplace expansion along each row and column, Bareiss elimination).

## 1. What Chapter 4 can build on

| Existing piece (c12.23) | What it already guarantees | How a determinant unit would use it |
|---|---|---|
| `exactRational.ts`: `rSumOfProducts` | A sum of products of **bounded** Rationals is accumulated in BigInt and converted to safe integers **once**, after the whole sum. An unrepresentable result throws `OUT_OF_SAFE_RANGE` and is never rounded. Holes, missing factors and marked approximate factors are refused (c12.23). | Correct for one level: a 2×2 minor, or a 3×3 determinant written as one sum of triple products. It does **not** by itself solve nested expansion — see §2. |
| `matrix.ts`: `assertNumericMatrix` | Refuses hand-built or sparse "matrices", ragged or empty arrays, invalid dimensions, missing entries (`MISSING_ENTRY`), unnormalized or unsafe entries, symbolic entries (`SYMBOLIC_ENTRY`), marked approximate entries (`APPROXIMATE_ENTRY`) and orders over the resource limit (`RESOURCE_LIMIT`, 64 per dimension / 4,096 entries). | Every determinant entry point should call it first. |
| `matrix.ts`: `multiply`, `identityMatrix`, `verifySuppliedInverse` | Exact products; verification of a supplied inverse in **both** orders. | A future computed inverse must pass `verifySuppliedInverse` before any lesson shows it. |
| `matrix.ts`: `transpose` | `(A′)ᵢⱼ = aⱼᵢ`, any order. | `adj A` is the transpose of the cofactor matrix. |
| `matrix.ts`: `symbolicMatrix`, `solveEntrywise`, `transposeSymbolic` | Entrywise reasoning with linear unknowns, no elimination. | **Not** a basis for symbolic determinants (a determinant of unknowns is a polynomial, which `LinearExpr` cannot hold). That needs an owner decision. |
| `MatrixProductSpec` (`matrix:row-by-column`) | Computed figure family; validator checks complete, unique, row-major panels when `requireAllPanels` is set; walker checks highlights, brackets, clipping. | The pattern for a cofactor-expansion figure whose highlights are derived from the model. |

## 2. Seven kinds of value — which must be stored, which only computed

A determinant computation produces values of seven different kinds. Only the last three are ever shown to a student or stored in the serialized Rational format; the first four are intermediates.

| Kind | Must it fit the safe-integer Rational format? |
|---|---|
| Temporary products (aᵢⱼ·aₖₗ…) | No. They live only inside a BigInt accumulation. |
| Intermediate sums | No. Same. |
| Intermediate minors | **No — and this is the gap.** A minor is a determinant in its own right; if the implementation stores it as a Rational before using it, a representable final determinant can be refused (Fixture B). |
| Cofactors | Only if they are themselves displayed (e.g. an adjugate lesson). Otherwise they are intermediates. |
| Final determinant | Yes, or explicitly refused. Never rounded. |
| Final adjugate entries | Yes, or explicitly refused. |
| Final inverse entries | Yes, or explicitly refused. A representable determinant does **not** imply a representable inverse (Fixture B). |

### Fixture A — large temporary products (M = 2⁵²)

A = [[1, 0, 0], [0, M, M−1], [0, M+1, M]], det A = M² − (M−1)(M+1) = 1.

Verified: Leibniz = Bareiss = expansion along every row and every column = 1. The temporary products M² and (M−1)(M+1) exceed 2⁵³ − 1; every minor and every cofactor is representable, so adj A and A⁻¹ (= adj A) are representable. The existing `rSumOfProducts` already returns the 2×2 minor 1 from the two overflowing products.

### Fixture B — unrepresentable intermediate minors (M = 2⁵²)

B = [[1, 1, 0], [M, M, 1], [M, M−1, M]]. Along row 1: det B = 1·(M² − M + 1) − 1·(M² − M) + 0 = 1.

Verified: Leibniz = Bareiss = row-1 expansion = 1. The row-1 minors M² − M + 1 and M² − M are not representable, and `rSumOfProducts` refuses each with `OUT_OF_SAFE_RANGE`. So an implementation that computes each minor with `rSumOfProducts` and then combines the stored minors **would refuse a determinant whose true value is 1**. Two further facts:

- Expanding along column 3 instead gives minors −1 and 0, all representable. The expansion a lesson chooses changes the intermediates, not the value; the computation must not depend on it.
- Cofactor C₁₁ = M² − M + 1, so B⁻¹ = adj B (because |B| = 1) has an unrepresentable entry. adj B · B = I was checked in BigInt. The correct product behaviour is to report |B| = 1 and **refuse** B⁻¹ explicitly.

## 3. Arithmetic proposal for Chapter 4 (not implemented)

| Option | What it is | For the CBSE order ≤ 3 scope |
|---|---|---|
| **(1) Direct exact cofactor expansion, one BigInt accumulation** | For order ≤ 3, expand fully to the Leibniz sum (6 triple products for 3×3), accumulate all terms over a common denominator in BigInt inside one private function, convert once. Minors that must be *displayed* are computed separately and refused individually if unrepresentable. | **Recommended.** Smallest and most transparent; no stored intermediates; handles Fixtures A and B; each displayed minor or cofactor still obeys the "exact or refused" rule. |
| (2) Private BigInt-backed rational intermediate | A non-exported `{num: bigint, den: bigint}` type with add/mul/normalize; minors kept in it and converted only at the boundary. | Correct, but adds a second rational type that must be kept private and tested. Justified only if Chapter 4 needs more than one level of stored intermediates (it does not for order ≤ 3). |
| (3) Fraction-free elimination (Bareiss) | Integer elimination with exact divisions, after scaling rows to clear denominators. | Correct and efficient for large orders, but its steps do not correspond to the cofactor method students must learn, and the order ≤ 3 scope does not need it. Keep as a verification oracle (it is already one in the test). |

**Algorithm versus instruction.** Whatever the computational route, lessons must teach expansion along a row or column explicitly, with the figure showing the chosen row, the minors and the signs. The computed value is an independent check on the taught expansion, not a substitute for it. A lesson that expands along a row whose minors are unrepresentable must either choose another row or refuse; it may not show a rounded minor.

Owner decisions still required: whether displayed minors/cofactors that are unrepresentable make an example unusable (recommended: yes — authored examples use small integers anyway), and whether irrational entries are ever in scope.

## 4. Where "singular" lives

Nothing in the code says a matrix is singular. The MAT-09 lesson shows non-invertibility without determinants (a nonzero column x with Sx = O). Chapter 4 must keep that argument valid alongside |A| = 0.

## 5. The DET-06 safeguard (preserved, not satisfied)

> **For a singular matrix, adj(A)B = 0 does not by itself establish consistency.**

Counterexample (verified in `v0840C1223DeterminantsHandoff` T1): A = diag(1, 0, 0). |A| = 0 and every cofactor is 0, so adj A = O and adj(A)B = 0 for **every** B. With B = (1, 1, 0)ᵀ the second equation reads 0 = 1, so the system is inconsistent; with B = (1, 0, 0)ᵀ it is consistent (X = (1, 7, −3)ᵀ is one solution, checked with the exact `multiply`). The adjugate test cannot tell these apart.

When C12-DET-06 is authored it must decide consistency for singular A by **exhibiting a solution or a contradiction**, without introducing a general rank curriculum; and must reuse `verifySuppliedInverse` for every claimed inverse in the non-singular case. The mutation-harness case M18 rejects an objective that makes "|A| and (adj A)B" decisive.

The obligation stays OPEN; all four authoring obligations stay OPEN (`v0840C1223DeterminantsHandoff` T2, `v0840C1222MatricesLessons` C5).

## 6. Evidence the next checkpoint should keep

- `v0840C1222MatrixOracle` and `v0840C1223MatrixHardening` (independent BigInt oracles, sparse/malformed/forged inputs, resource limits).
- `v0840C1223DeterminantsHandoff` (Fixtures A and B, DET-06 counterexample).
- The 21 artifact digests (16 earlier ones in `LESSON_FINGERPRINTS_c12_21.json`; MAT-05 to MAT-09 in the ledger).
- The c125 hidden-column control, the c12.22 product-figure control and the c12.23 representation controls (`qa-results/c12_23-matrices/NEGATIVE_CONTROLS.json`).

## 7. Checkpoint 132 (c12.24): what was implemented, and where it departs from §3

Authorized by C12-Q16 (`OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION`), with owner decisions A (exact BigInt intermediates; displayed quantities must be representable; nothing rounded), B (Rational-only computation; theory stays real) and C (an exact elimination classifier for square systems of order 2–3; no rank curriculum).

- `src/curriculum/determinant.ts`: `determinant`, `determinantFacts`, `isSingular`, `expansion`, `submatrixDeleting`, `minor`, `cofactor`, `cofactorMatrix`, `adjugate`, `tryInverse`/`inverse`, `triangleArea`, `classifySystem`, `solveByInverse` (export list pinned by `v0840C1224DeterminantOracle` A1). Orders 1–3 only; larger orders are refused as `UNSUPPORTED_ORDER` (never "no determinant").
- **Departure from §3's recommendation (1).** The determinant alone would fit one BigInt accumulation, but the adjugate, the inverse (fixtures C and D), the classifier and X = A⁻¹B all need several levels of exact intermediates. A single private BigInt rational (`BigQ`, option (2)) is therefore used throughout; it is not exported, never reaches lesson data or the renderer (A3), and values leave it only through one function that returns an exact `Rational` or throws `UNREPRESENTABLE_RESULT`.
- Fixtures A–D are product tests (`v0840C1224DeterminantOracle` F1–F4): A and B return |·| = 1; B is non-singular, its row-1 expansion and its adjoint/inverse are refused as representation limits while column 3 expands; C and D return their 1/M inverses although |A| (and, for D, adj A) cannot be stored.
- DET-06 is authored: the classifier returns checkable evidence (contradiction multipliers λ with λ′A = O, λ′B ≠ 0; or a solution with a null direction). Obligation II.2#05 is `SATISFIED_IN_DRAFT_AUTHORING` by the DET-06 artifact; the counterexample of §5 is a student-facing worked example.

## 8. Checkpoint 133 (c12.25): hardening

- **Output boundary.** `expansion()` returned the caller's own entry object as `terms[k].entry`; a mutable structural
  matrix changed after the call changed the recorded entry while the minor, term and determinant stayed put (reproduced
  on c12.24: `qa-results/c12_25-determinants/REPRODUCTION_c12_24_RUNTIME.json`). Every returned value is now a fresh
  frozen value from `out()`; caller objects are never frozen; no returned structure reaches a caller object (Hardening I2).
- **Area versus collinearity.** `triangleFacts()` reports Δ (nullable), orientation, area (nullable), collinearity
  (exact, always) and whether the vertices are distinct. `triangleArea()` keeps its audited contract (throws when the
  area cannot be stored) for its three callers.
- **Witnesses.** `classifySystem()` re-checks every returned witness against the ORIGINAL A and B in exact arithmetic
  (AX = B; λ′A = O and λ′B ≠ 0 with the constant equal to λ′B; AX₀ = B, AN = O, N ≠ O) before returning; it reports
  `freeUnknowns` (a single N describes every solution only when it is 1) and `witnessRepresentation`
  ('STORED' | 'EXISTS_NOT_STORABLE', never a mathematical verdict). An assertion forbids a consistent result when
  |A| = 0 and (adj A)B ≠ O.
- **Displayed arithmetic.** The lesson helper `cross()` shows the two order-2 products computed with the shared exact
  `rMul`, which refuses an unstorable product rather than rounding (|M M−1; M+1 M| = 1 with M = 2⁵² is refused for display).
- **Not changed.** Orders above 3, rank, general solving and symbolic determinants remain out of scope; no other module
  was migrated to the BigQ arithmetic.
