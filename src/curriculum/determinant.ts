/**
 * v0.84.0-c12.24 (checkpoint 132) — THE DETERMINANT DOMAIN for Class 12 Chapter 4 (C12-DET-01 … C12-DET-07).
 *
 * Authorized by OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION (policy C12-Q16) for exactly:
 *   exact determinants of order 1, 2 and 3; minors and cofactors; the adjugate ("adjoint" in NCERT); exact
 *   singularity; the inverse A⁻¹ = adj A / |A|; triangle area and collinearity; exact consistency classification
 *   of square systems of order 2 and 3; unique solutions by X = A⁻¹B.
 * NOT implemented, and still banned by the export tests: rank, determinants of order 4 or more, arbitrary-order
 * inversion or solving, symbolic (polynomial) determinants, any general linear-algebra engine.
 *
 * ARITHMETIC (owner decision A). Every computation runs in a PRIVATE exact BigInt rational (BigQ below) that is
 * never exported and never reaches lesson data or the renderer. Temporary products, sums, minors, cofactors and
 * the determinant itself may be arbitrarily large inside; conversion to the public Rational { num, den } happens
 * only when a value is RETURNED, and a value that does not fit is refused with UNREPRESENTABLE_RESULT — never
 * rounded. A refusal is about the output format, not the mathematics: a non-singular matrix whose inverse cannot
 * be stored is still non-singular (fixture B), and an inverse is computed without first storing |A| or adj A
 * (fixtures C and D).
 *
 * ENTRIES (owner decision B). Entries are exact rationals: the computation is Rational-only. Determinant theory is
 * not: definitions and results hold for real matrices; this module simply computes with rational ones.
 *
 * INPUT. Every public function validates its matrix with assertNumericMatrix (explicit entries, exact normalized
 * Rationals, no symbolic or known-approximate entries). Squareness and the order-1-to-3 scope are then checked.
 * A larger square matrix has a determinant; this implementation does not compute it (UNSUPPORTED_ORDER).
 * The four kinds of refusal are kept apart (c12.25): invalid input (MALFORMED_MATRIX, MISSING_ENTRY, RAGGED_ARRAY,
 * INVALID_DIMENSION, NON_EXACT_ENTRY, SYMBOLIC_ENTRY, APPROXIMATE_ENTRY, INVALID_INDEX for a bad index or expansion
 * selector, INCOMPATIBLE_ORDER for a right-hand side), unsupported order (NOT_SQUARE, UNSUPPORTED_ORDER), mathematical
 * singularity (SINGULAR status / SINGULAR_MATRIX) and an exact output that cannot be stored (UNREPRESENTABLE status /
 * UNREPRESENTABLE_RESULT). Approximate provenance is per object: a field copy or a JSON round trip of a marked value
 * carries no marker and is accepted (docs/EXACT_ARITHMETIC_DEBT_REGISTER.md §7); exact provenance is not universal.
 *
 * OUTPUT (c12.25, checkpoint 133). Every returned value is a fresh, normalized, frozen value made by out(): no returned
 * structure keeps a reference to a caller-owned entry, and caller-owned objects are never frozen as a side effect.
 * Returned evidence (expansion terms, consistency witnesses, solutions) is re-checked in the private arithmetic
 * before it is returned.
 */
import type { Rational } from './exactRational';
import { exact } from './exactRational';
import {
  assertNumericMatrix, matrix, MatrixError, verifySuppliedInverse,
  type EntryInput, type Matrix,
} from './matrix';

// ---------------------------------------------------------------------------
// The private exact rational: n/d with d > 0 and gcd(n, d) = 1. Not exported.
// ---------------------------------------------------------------------------
type BigQ = { readonly n: bigint; readonly d: bigint };
const gcd = (a: bigint, b: bigint): bigint => { let x = a < 0n ? -a : a, y = b < 0n ? -b : b; while (y) [x, y] = [y, x % y]; return x; };
function bq(n: bigint, d = 1n): BigQ {
  if (d === 0n) throw new MatrixError('DIVISION_BY_ZERO', 'division by zero');
  if (n === 0n) return { n: 0n, d: 1n };
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
const Z: BigQ = { n: 0n, d: 1n };
const ONEQ: BigQ = { n: 1n, d: 1n };
const fromR = (r: Rational): BigQ => ({ n: BigInt(r.num), d: BigInt(r.den) }); // r is already normalized
const add = (a: BigQ, b: BigQ): BigQ => bq(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: BigQ, b: BigQ): BigQ => bq(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: BigQ, b: BigQ): BigQ => bq(a.n * b.n, a.d * b.d);
const div = (a: BigQ, b: BigQ): BigQ => bq(a.n * b.d, a.d * b.n);
const neg = (a: BigQ): BigQ => ({ n: -a.n, d: a.d });
const isZ = (a: BigQ): boolean => a.n === 0n;
const sgn = (a: BigQ): -1 | 0 | 1 => (a.n === 0n ? 0 : a.n > 0n ? 1 : -1);
const SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const fits = (a: BigQ): boolean => a.n <= SAFE && -a.n <= SAFE && a.d <= SAFE;
/** The ONLY way out of the private arithmetic: exact, or refused. */
function out(a: BigQ, what: string): Rational {
  if (!fits(a)) throw new MatrixError('UNREPRESENTABLE_RESULT', `${what} is exact but does not fit the stored rational format (it is not rounded)`);
  return exact(Number(a.n), Number(a.d));
}
const outMatrix = (E: BigQ[][], what: string): Matrix => matrix(E.map((r, i) => r.map((x, j) => out(x, `${what} entry (${i + 1}, ${j + 1})`))));

// ---------------------------------------------------------------------------
// Validation: the hardened matrix validator, then the determinant-domain scope.
// ---------------------------------------------------------------------------
export const DETERMINANT_MAX_ORDER = 3;

function squareEntries(A: unknown, name: string, minOrder = 1): BigQ[][] {
  assertNumericMatrix(A, name);
  if (A.rows !== A.cols) throw new MatrixError('NOT_SQUARE', `${name} is ${A.rows} × ${A.cols}; this needs a square matrix (only square matrices have determinants)`);
  if (A.rows < minOrder || A.rows > DETERMINANT_MAX_ORDER) {
    throw new MatrixError('UNSUPPORTED_ORDER', `${name} has order ${A.rows}; this implementation computes orders ${minOrder} to ${DETERMINANT_MAX_ORDER} (a square matrix of any order has a determinant)`);
  }
  const E: BigQ[][] = [];
  for (let i = 0; i < A.rows; i++) { const r: BigQ[] = []; for (let j = 0; j < A.cols; j++) r.push(fromR(A.entries[i][j])); E.push(r); }
  return E;
}
function assertPosition(n: number, i: number, j: number) {
  for (const [v, w] of [[i, 'row'], [j, 'column']] as const) {
    if (!Number.isInteger(v) || v < 1 || v > n) throw new MatrixError('INVALID_INDEX', `${w} ${String(v)} is not between 1 and ${n} (indices are one-based)`);
  }
}

// ---------------------------------------------------------------------------
// Internal determinant: the fully expanded signed sum (order ≤ 3), accumulated in BigQ.
// The empty (order-0) determinant is 1: used only internally, for the cofactor of an order-1 matrix.
// ---------------------------------------------------------------------------
function detQ(E: BigQ[][]): BigQ {
  const n = E.length;
  if (n === 0) return ONEQ;
  if (n === 1) return E[0][0];
  if (n === 2) return sub(mul(E[0][0], E[1][1]), mul(E[0][1], E[1][0]));
  // the six signed triple products (equal to expansion along any row or column)
  const t = (a: number, b: number, c: number) => mul(mul(E[0][a], E[1][b]), E[2][c]);
  return sub(add(add(t(0, 1, 2), t(1, 2, 0)), t(2, 0, 1)), add(add(t(2, 1, 0), t(0, 2, 1)), t(1, 0, 2)));
}
const deleteRC = (E: BigQ[][], i: number, j: number): BigQ[][] => E.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));
const signOf = (i: number, j: number): 1 | -1 => ((i + j) % 2 === 0 ? 1 : -1); // zero-based i, j: (−1)^(i+j) is unchanged
const cofQ = (E: BigQ[][], i: number, j: number): BigQ => { const m = detQ(deleteRC(E, i, j)); return signOf(i, j) === 1 ? m : neg(m); };
const cofactorsQ = (E: BigQ[][]): BigQ[][] => E.map((row, i) => row.map((_, j) => cofQ(E, i, j)));
const adjQ = (E: BigQ[][]): BigQ[][] => { const C = cofactorsQ(E); return C[0].map((_, j) => C.map((r) => r[j])); };

// ---------------------------------------------------------------------------
// DET-01 / DET-02: the determinant.
// ---------------------------------------------------------------------------
/** |A| for a square matrix of order 1, 2 or 3; refused (not rounded) when |A| itself cannot be stored. */
export function determinant(A: Matrix): Rational {
  return out(detQ(squareEntries(A, 'A')), 'the determinant');
}

export type DeterminantFacts = {
  /** exact sign of |A|: decided in the private exact arithmetic, whatever the size of |A| */
  readonly sign: -1 | 0 | 1;
  readonly singular: boolean;
  /** |A| when it fits the stored format; null when it is exact but too large to store (not an error here) */
  readonly value: Rational | null;
};
/** Sign, singularity and (when storable) value of |A|. Singularity never depends on whether |A| can be stored. */
export function determinantFacts(A: Matrix): DeterminantFacts {
  const d = detQ(squareEntries(A, 'A'));
  return Object.freeze({ sign: sgn(d), singular: isZ(d), value: fits(d) ? out(d, 'the determinant') : null });
}
export const isSingular = (A: Matrix): boolean => isZ(detQ(squareEntries(A, 'A')));

export type ExpansionLine = { readonly kind: 'row' | 'column'; readonly index: number };
export type ExpansionTerm = {
  /** one-based position of the entry the term is built on */
  readonly at: readonly [number, number];
  readonly entry: Rational;
  /** (−1)^(i+j) */
  readonly sign: 1 | -1;
  /** the 2 × 2 (or 1 × 1) matrix left after deleting row i and column j */
  readonly submatrix: Matrix;
  readonly minor: Rational;
  readonly cofactor: Rational;
  /** entry × cofactor */
  readonly term: Rational;
};
export type Expansion = { readonly along: ExpansionLine; readonly terms: readonly ExpansionTerm[]; readonly value: Rational };

/**
 * The expansion of a 2 × 2 or 3 × 3 determinant along one row or column, with every displayed quantity. This is
 * for DISPLAY: every entry, minor, cofactor and term must be storable, or UNREPRESENTABLE_RESULT names the one that
 * is not (an author then expands along another line — fixture B — or rejects the example). The returned value is
 * the same for every line; that is a theorem, and it is tested, not assumed.
 */
export function expansion(A: Matrix, along: ExpansionLine): Expansion {
  const E = squareEntries(A, 'A', 2);
  const n = E.length;
  if (typeof along !== 'object' || along === null || (along.kind !== 'row' && along.kind !== 'column')) throw new MatrixError('INVALID_INDEX', 'expand along a row or a column');
  assertPosition(n, along.index, 1);
  const terms: ExpansionTerm[] = [];
  let sum = Z;
  for (let t = 0; t < n; t++) {
    const i = along.kind === 'row' ? along.index - 1 : t;
    const j = along.kind === 'row' ? t : along.index - 1;
    const S = deleteRC(E, i, j);
    const m = detQ(S), c = signOf(i, j) === 1 ? m : neg(m), term = mul(E[i][j], c);
    sum = add(sum, term);
    const pos = `(${i + 1}, ${j + 1})`; // the entry is copied out of the private arithmetic, never shared with the caller (c12.25)
    terms.push(Object.freeze({
      at: Object.freeze([i + 1, j + 1] as const), entry: out(E[i][j], `the entry ${pos}`), sign: signOf(i, j),
      submatrix: outMatrix(S, `the submatrix for ${pos}`), minor: out(m, `the minor M${pos}`),
      cofactor: out(c, `the cofactor A${pos}`), term: out(term, `the term for ${pos}`),
    }));
  }
  return Object.freeze({ along: Object.freeze({ ...along }), terms: Object.freeze(terms), value: out(sum, 'the determinant') });
}

// ---------------------------------------------------------------------------
// DET-04: minors and cofactors (one-based i, j). A 1 × 1 matrix has no minors as curriculum objects.
// ---------------------------------------------------------------------------
export function submatrixDeleting(A: Matrix, i: number, j: number): Matrix {
  const E = squareEntries(A, 'A', 2); assertPosition(E.length, i, j);
  return outMatrix(deleteRC(E, i - 1, j - 1), 'the submatrix');
}
export function minor(A: Matrix, i: number, j: number): Rational {
  const E = squareEntries(A, 'A', 2); assertPosition(E.length, i, j);
  return out(detQ(deleteRC(E, i - 1, j - 1)), `the minor M(${i}, ${j})`);
}
export function cofactor(A: Matrix, i: number, j: number): Rational {
  const E = squareEntries(A, 'A', 2); assertPosition(E.length, i, j);
  return out(cofQ(E, i - 1, j - 1), `the cofactor A(${i}, ${j})`);
}
/** The matrix of cofactors [Aᵢⱼ] (NOT the adjoint: the adjoint is its transpose). */
export function cofactorMatrix(A: Matrix): Matrix {
  return outMatrix(cofactorsQ(squareEntries(A, 'A', 2)), 'the cofactor matrix');
}

// ---------------------------------------------------------------------------
// DET-05: the adjoint (classical adjugate) and the inverse.
// ---------------------------------------------------------------------------
/** adj A = (cofactor matrix)′, for orders 1–3 (adj [a] = [1], by the empty-minor convention, used internally). */
export function adjugate(A: Matrix): Matrix {
  return outMatrix(adjQ(squareEntries(A, 'A')), 'the adjoint');
}

export type InverseResult =
  | { readonly status: 'SINGULAR' }
  | { readonly status: 'INVERSE'; readonly inverse: Matrix; readonly verified: true }
  | { readonly status: 'UNREPRESENTABLE'; readonly position: readonly [number, number] };

/**
 * A⁻¹ = adj A / |A| when |A| ≠ 0, computed entry by entry in the private arithmetic, so neither |A| nor adj A has
 * to be storable (fixtures C, D). SINGULAR is decided exactly. UNREPRESENTABLE means the inverse EXISTS but an entry
 * does not fit the stored format (fixture B); it never means singular. Every returned inverse has been checked in
 * both orders with verifySuppliedInverse.
 */
export function tryInverse(A: Matrix): InverseResult {
  const E = squareEntries(A, 'A');
  const d = detQ(E);
  if (isZ(d)) return Object.freeze({ status: 'SINGULAR' as const });
  const X = adjQ(E).map((r) => r.map((x) => div(x, d)));
  for (let i = 0; i < X.length; i++) for (let j = 0; j < X.length; j++) {
    if (!fits(X[i][j])) return Object.freeze({ status: 'UNREPRESENTABLE' as const, position: Object.freeze([i + 1, j + 1] as const) });
  }
  const inv = outMatrix(X, 'the inverse');
  const check = verifySuppliedInverse(A, inv);
  if (check.status !== 'VERIFIED') throw new Error('internal: a computed inverse failed its two-sided check'); // unreachable; kept loud
  return Object.freeze({ status: 'INVERSE' as const, inverse: inv, verified: true as const });
}
export function inverse(A: Matrix): Matrix {
  const r = tryInverse(A);
  if (r.status === 'SINGULAR') throw new MatrixError('SINGULAR_MATRIX', '|A| = 0, so A has no inverse');
  if (r.status === 'UNREPRESENTABLE') throw new MatrixError('UNREPRESENTABLE_RESULT', `A is invertible, but entry (${r.position[0]}, ${r.position[1]}) of A⁻¹ does not fit the stored rational format (it is not rounded)`);
  return r.inverse;
}

// ---------------------------------------------------------------------------
// DET-03: area of a triangle and collinearity.
// ---------------------------------------------------------------------------
export type Point = readonly [EntryInput, EntryInput];
export type TriangleArea = {
  /** the 3 × 3 determinant |x y 1| (its sign depends on the order of the vertices); null if too large to store */
  readonly signedDeterminant: Rational | null;
  /** ½ |Δ| ≥ 0: the area does not depend on the order of the vertices */
  readonly area: Rational;
  readonly collinear: boolean;
};
export type TriangleFacts = {
  /** Δ = |x y 1| for the vertices in the order given; null when exact but too large to store */
  readonly signedDeterminant: Rational | null;
  /** sign of Δ, decided exactly: +1 anticlockwise, −1 clockwise, 0 collinear (reversing two vertices flips it) */
  readonly orientation: -1 | 0 | 1;
  /** ½|Δ| ≥ 0; null when exact but too large to store — this never affects `collinear` */
  readonly area: Rational | null;
  /** Δ = 0, decided exactly, whatever the size of the coordinates */
  readonly collinear: boolean;
  /** false when two vertices coincide: zero area then does not describe three distinct collinear points */
  readonly distinctVertices: boolean;
};
function vertexEntries(P: Point, Q: Point, R: Point): BigQ[][] {
  for (const [p, name] of [[P, 'P'], [Q, 'Q'], [R, 'R']] as const) {
    if (!Array.isArray(p) || p.length !== 2 || !(0 in p) || !(1 in p)) throw new MatrixError('MALFORMED_MATRIX', `vertex ${name} must be a pair (x, y)`);
  }
  const M = matrix([[P[0], P[1], 1], [Q[0], Q[1], 1], [R[0], R[1], 1]]); // exact construction: refuses floats and marked values
  return squareEntries(M, 'the vertex matrix');
}
/**
 * c12.25 (checkpoint 133): area AND collinearity, each decided exactly and reported separately. A collinearity
 * verdict never depends on whether a nonzero area can be stored: P(0, 0), Q(2⁵², 0), R(0, 2⁵²) have area 2¹⁰³, which
 * cannot be stored, and they are certainly not collinear.
 */
export function triangleFacts(P: Point, Q: Point, R: Point): TriangleFacts {
  const V = vertexEntries(P, Q, R);
  const d = detQ(V);
  const area = mul(bq(1n, 2n), sgn(d) < 0 ? neg(d) : d);
  const same = (a: BigQ[], b: BigQ[]) => a[0].n === b[0].n && a[0].d === b[0].d && a[1].n === b[1].n && a[1].d === b[1].d;
  return Object.freeze({
    signedDeterminant: fits(d) ? out(d, 'Δ') : null, orientation: sgn(d),
    area: fits(area) ? out(area, 'the area') : null, collinear: isZ(d),
    distinctVertices: !same(V[0], V[1]) && !same(V[1], V[2]) && !same(V[0], V[2]),
  });
}
/**
 * The established DET-03 contract (unchanged, its callers audited at c12.25): the area must be storable, or
 * UNREPRESENTABLE_RESULT is thrown. Use triangleFacts when the area may be too large to store.
 */
export function triangleArea(P: Point, Q: Point, R: Point): TriangleArea {
  const f = triangleFacts(P, Q, R);
  if (f.area === null) throw new MatrixError('UNREPRESENTABLE_RESULT', 'the area is exact but does not fit the stored rational format (it is not rounded); triangleFacts reports collinearity without it');
  return Object.freeze({ signedDeterminant: f.signedDeterminant, area: f.area, collinear: f.collinear });
}

// ---------------------------------------------------------------------------
// DET-06: consistency of AX = B (square, order 2 or 3), with checkable evidence.
// ---------------------------------------------------------------------------
export type ConsistencyKind = 'UNIQUE' | 'NONE' | 'INFINITE';
export type ConsistencyResult = {
  readonly kind: ConsistencyKind;
  readonly determinantZero: boolean;
  /** for |A| = 0 only: whether (adj A)B = O. true means the adjugate test is INCONCLUSIVE (decided by elimination). */
  readonly adjointProductZero: boolean | null;
  /** which test decided the case */
  readonly decidedBy: 'DETERMINANT_NONZERO' | 'ADJOINT_PRODUCT_NONZERO' | 'ELIMINATION';
  /**
   * Evidence that can be checked without this module:
   *  UNIQUE: the solution X (AX = B);
   *  NONE: multipliers λ with λ′A = O and λ′B ≠ 0 — adding λ₁·(eq 1) + … gives "0 = c" with c ≠ 0;
   *  INFINITE: a solution X₀ and a nonzero N with AN = O, so X₀ + tN solves the system for every t.
   * Each piece is null when it exists but cannot be stored; the classification does not depend on storing it.
   */
  readonly solution: Matrix | null;
  readonly contradiction: { readonly multipliers: readonly Rational[]; readonly constant: Rational } | null;
  readonly direction: Matrix | null;
  /**
   * Whether every piece of the evidence above could be stored. false NEVER means the system or its classification
   * is invalid: the evidence exists and was verified exactly; it is only too large for the stored format.
   * (Kept for existing callers; witnessRepresentation says the same thing in words.)
   */
  readonly witnessStorable: boolean;
  /** c12.25: 'STORED', or 'EXISTS_NOT_STORABLE' — a representation limit, not a mathematical verdict */
  readonly witnessRepresentation: 'STORED' | 'EXISTS_NOT_STORABLE';
  /**
   * c12.25: number of free unknowns after elimination (UNIQUE: 0; NONE: null). For INFINITE, `direction` is ONE
   * nonzero null direction — enough to prove infinitely many solutions; it describes every solution only when this
   * count is 1 (with 2 free unknowns the solutions form a plane X₀ + sN₁ + tN₂).
   */
  readonly freeUnknowns: number | null;
};

function columnEntries(B: unknown, n: number): BigQ[] {
  assertNumericMatrix(B, 'B');
  if (B.rows !== n || B.cols !== 1) throw new MatrixError('INCOMPATIBLE_ORDER', `B must be an ${n} × 1 column for an ${n} × ${n} system; it is ${B.rows} × ${B.cols}`);
  return B.entries.map((r) => fromR(r[0]));
}
const tryOut = (v: BigQ[]): Matrix | null => (v.every(fits) ? matrix(v.map((x) => [out(x, 'a witness entry')])) : null);
const rowTimes = (E: BigQ[][], x: BigQ[]): BigQ[] => E.map((row) => row.reduce((s, a, j) => add(s, mul(a, x[j])), Z));
const lamTimes = (lam: BigQ[], E: BigQ[][]): BigQ[] => E[0].map((_, j) => lam.reduce((s, l, i) => add(s, mul(l, E[i][j])), Z));
const dot = (u: BigQ[], v: BigQ[]): BigQ => u.reduce((s, x, i) => add(s, mul(x, v[i])), Z);
const eqVec = (u: BigQ[], v: BigQ[]): boolean => u.every((x, i) => isZ(sub(x, v[i])));
/**
 * c12.25: every witness is checked against the ORIGINAL A and B in the private exact arithmetic before it is returned
 * (independently of the elimination that produced it). A failure is a defect in this module and is thrown loudly.
 */
function verifyWitness(kind: ConsistencyKind, E: BigQ[][], b: BigQ[], w: { X?: BigQ[]; lam?: BigQ[]; N?: BigQ[] }): void {
  const fail = (what: string) => { throw new Error(`internal: ${kind} witness failed its exact check (${what})`); };
  const zeroN = E.map(() => Z);
  if (kind === 'UNIQUE' || kind === 'INFINITE') if (!w.X || !eqVec(rowTimes(E, w.X), b)) fail('AX = B');
  if (kind === 'NONE') {
    if (!w.lam || !eqVec(lamTimes(w.lam, E), zeroN)) fail('λ′A = O');
    if (isZ(dot(w.lam!, b))) fail('λ′B ≠ 0');
  }
  if (kind === 'INFINITE') {
    if (!w.N || w.N.every(isZ)) fail('N ≠ O');
    if (!eqVec(rowTimes(E, w.N!), zeroN)) fail('AN = O');
  }
}

/**
 * Exact classification of AX = B for a square A of order 2 or 3, following the taught procedure:
 *   |A| ≠ 0 → unique; |A| = 0 and (adj A)B ≠ O → no solution; |A| = 0 and (adj A)B = O → INCONCLUSIVE, decided by
 * elimination (exact pivots, row exchanges, no tolerance). The pivot bookkeeping is internal; nothing here is a
 * rank computation exposed to students or callers.
 */
export function classifySystem(A: Matrix, B: Matrix): ConsistencyResult {
  const E = squareEntries(A, 'A', 2);
  const n = E.length;
  const b = columnEntries(B, n);
  const d = detQ(E);
  if (!isZ(d)) {
    const adj = adjQ(E);
    const X = adj.map((r) => div(r.reduce((s, x, j) => add(s, mul(x, b[j])), Z), d));
    verifyWitness('UNIQUE', E, b, { X });
    const sol = tryOut(X);
    return Object.freeze({ kind: 'UNIQUE', determinantZero: false, adjointProductZero: null, decidedBy: 'DETERMINANT_NONZERO',
      solution: sol, contradiction: null, direction: null, witnessStorable: sol !== null,
      witnessRepresentation: sol !== null ? 'STORED' : 'EXISTS_NOT_STORABLE', freeUnknowns: 0 });
  }
  const adjB = adjQ(E).map((r) => r.reduce((s, x, j) => add(s, mul(x, b[j])), Z));
  const adjZero = adjB.every(isZ);
  // Elimination on [A | b], recording T with T·A = R (so each row of R is a combination of the equations).
  const R = E.map((r, i) => [...r, b[i]]);
  const T = E.map((_, i) => E.map((__, j) => (i === j ? ONEQ : Z)));
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < n; c++) {
    let p = r; while (p < n && isZ(R[p][c])) p++;
    if (p === n) continue;
    [R[r], R[p]] = [R[p], R[r]]; [T[r], T[p]] = [T[p], T[r]];
    for (let k = 0; k < n; k++) if (k !== r && !isZ(R[k][c])) {
      const f = div(R[k][c], R[r][c]);
      R[k] = R[k].map((x, j) => sub(x, mul(f, R[r][j])));
      T[k] = T[k].map((x, j) => sub(x, mul(f, T[r][j])));
    }
    pivots.push(c); r++;
  }
  // a zero coefficient row with a nonzero right side is a contradiction 0 = c
  for (let k = r; k < n; k++) if (!isZ(R[k][n])) {
    const lam = T[k], cst = R[k][n];
    verifyWitness('NONE', E, b, { lam });
    if (!eqVec([dot(lam, b)], [cst])) throw new Error('internal: the contradiction constant is not λ′B');
    const storable = lam.every(fits) && fits(cst);
    return Object.freeze({ kind: 'NONE', determinantZero: true, adjointProductZero: adjZero,
      decidedBy: adjZero ? 'ELIMINATION' : 'ADJOINT_PRODUCT_NONZERO',
      solution: null, direction: null, witnessStorable: storable,
      witnessRepresentation: storable ? 'STORED' : 'EXISTS_NOT_STORABLE', freeUnknowns: null,
      contradiction: storable ? Object.freeze({ multipliers: Object.freeze(lam.map((x) => out(x, 'a multiplier'))), constant: out(cst, 'the contradiction constant') }) : null });
  }
  // consistent and singular: a particular solution (free unknowns 0) and a null direction (one free unknown 1)
  const free = [...Array(n).keys()].find((c) => !pivots.includes(c))!;
  const X0: BigQ[] = Array(n).fill(Z), N: BigQ[] = Array(n).fill(Z);
  N[free] = ONEQ;
  pivots.forEach((c, k) => { X0[c] = div(R[k][n], R[k][c]); N[c] = neg(div(R[k][free], R[k][c])); });
  // |A| = 0 with (adj A)B ≠ O always has no solution (theorem); reaching here would be a defect, not a classification
  if (!adjZero) throw new Error('internal: (adj A)B ≠ O but elimination found the system consistent');
  verifyWitness('INFINITE', E, b, { X: X0, N });
  const sol = tryOut(X0), dir = tryOut(N);
  const storable = sol !== null && dir !== null;
  return Object.freeze({ kind: 'INFINITE', determinantZero: true, adjointProductZero: adjZero, decidedBy: 'ELIMINATION',
    solution: sol, contradiction: null, direction: dir, witnessStorable: storable,
    witnessRepresentation: storable ? 'STORED' : 'EXISTS_NOT_STORABLE', freeUnknowns: n - pivots.length });
}

// ---------------------------------------------------------------------------
// DET-07: X = A⁻¹B for a system with a unique solution.
// ---------------------------------------------------------------------------
export type InverseMethodResult =
  | { readonly status: 'SINGULAR' }
  /** inverse is null when A⁻¹ exists but cannot be displayed; X is still exact (computed as adj(A)B / |A|) */
  | { readonly status: 'SOLVED'; readonly inverse: Matrix | null; readonly solution: Matrix; readonly checked: true }
  | { readonly status: 'UNREPRESENTABLE_SOLUTION' };
export function solveByInverse(A: Matrix, B: Matrix): InverseMethodResult {
  const E = squareEntries(A, 'A', 2);
  const b = columnEntries(B, E.length);
  const d = detQ(E);
  if (isZ(d)) return Object.freeze({ status: 'SINGULAR' as const });
  const adj = adjQ(E);
  const X = adj.map((r) => div(r.reduce((s, x, j) => add(s, mul(x, b[j])), Z), d));
  if (!X.every(fits)) return Object.freeze({ status: 'UNREPRESENTABLE_SOLUTION' as const });
  const solution = matrix(X.map((x) => [out(x, 'a solution entry')]));
  // check AX = B exactly, in the private arithmetic (no intermediate storage needed)
  E.forEach((row, i) => { if (!isZ(sub(row.reduce((s, a, j) => add(s, mul(a, X[j])), Z), b[i]))) throw new Error('internal: AX ≠ B'); });
  const inv = tryInverse(A);
  return Object.freeze({ status: 'SOLVED' as const, inverse: inv.status === 'INVERSE' ? inv.inverse : null, solution, checked: true as const });
}

