// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — THE EXACT MATRIX MODEL (pilot minimum).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT for C12-MAT-01 to
// C12-MAT-04 only. It holds exactly what those four units teach:
//
//   * a matrix is a rectangular array with positive integral dimensions;
//   * entries are exact rationals in the SAME serialized shape every
//     coordinate in Pragati uses ({ num, den }), never a float; since c12.19
//     their arithmetic is the shared exact core (exactRational.ts);
//   * entries are named a_ij with 1-based mathematical indices;
//   * order, classification by overlapping properties, equality, addition,
//     negation, difference and scalar multiplication;
//   * incompatible operations are REJECTED with a reason, never coerced.
//
// c12.16 DELIBERATELY ABSENT: matrix-by-matrix multiplication, transpose,
// determinants, adjugates, inverses, rank and linear-system solving.
//
// c12.22 (checkpoint 130, OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION, for
// C12-MAT-05 to C12-MAT-09 only) ADDS, in the section at the end of this file:
// matrix multiplication (exact row-by-column accumulation), transpose,
// symmetric / skew-symmetric classification and the exact decomposition
// A = ½(A + A′) + ½(A − A′), and VERIFICATION of a supplied inverse (both
// AB = I and BA = I). STILL DELIBERATELY ABSENT: determinants, adjugates,
// rank, linear-system solving and COMPUTING an inverse (Chapter 4 and
// later). The export-name tests are lifecycle-aware and keep those banned.
//
// UNKNOWN ENTRIES (C12-MAT-03). An entry may be an explicit linear
// expression in named unknowns, e.g. 2y − 7. Equality of matrices turns into
// one equation per entry, and an unknown is found ONLY when, after
// substituting the values already known, some entry equation contains a
// single unknown. That is the entrywise reasoning the unit teaches. It is not
// a general equation solver: a set of equations where every remaining
// equation involves two or more unknowns is reported UNDETERMINED, never
// eliminated.
//
// SEMANTICS ARE NOT DISPLAY STRINGS. Formatting functions read the model;
// nothing parses a string back into mathematics.
// ===========================================================================

import {
  type Rational, ExactRationalError, ONE as EXACT_ONE, ZERO as EXACT_ZERO,
  exact, formatExact, isNormalizedRational, rAdd, rDiv, rEq, rMul, rNeg, rSub, rSumOfProducts, toExact,
} from './exactRational';
import { isMarkedApproximate } from './exactProvenance';

// ---------------------------------------------------------------------------
// Exact arithmetic on the shared Rational.
//
// c12.19 — the arithmetic is delegated to the shared exact core
// (exactRational.ts), which works in BigInt and reduces EXACTLY before
// converting back. Before c12.19 these functions multiplied in JavaScript
// numbers and checked only the reduced result, so a rounded intermediate could
// produce a wrong but safe-looking entry (1073741825/1073741824 ×
// 1073741827/1073741825 gave 1073741828/1073741825). Equality used Number
// cross-multiplication and could call unequal entries equal.
//
// The public names, the MatrixError codes and the messages are unchanged:
// a core error is translated here (thin wrapper). Behaviour changes, all
// intended, are recorded in docs/EXACT_ARITHMETIC_DEBT_REGISTER.md §2.
// ---------------------------------------------------------------------------

function viaCore<T>(f: () => T, where = 'an entry'): T {
  try {
    return f();
  } catch (e) {
    if (!(e instanceof ExactRationalError)) throw e;
    switch (e.code) {
      case 'DIVISION_BY_ZERO': throw new MatrixError('DIVISION_BY_ZERO', 'division by zero');
      case 'NOT_A_NUMBER': case 'NOT_FINITE': throw new MatrixError('NON_EXACT_ENTRY', `${where} is not a finite number`);
      case 'NOT_INTEGER': throw new MatrixError('NON_EXACT_ENTRY', `${where} is not an integer; write it as an exact rational`);
      case 'ZERO_DENOMINATOR': case 'MALFORMED_RATIONAL': throw new MatrixError('NON_EXACT_ENTRY', `${where} is not an exact rational`);
      // c12.23: a known approximate operand, even inside a legacy wrapper (qAdd, qMul …), is refused by the core
      case 'APPROXIMATE_INPUT': throw new MatrixError('APPROXIMATE_ENTRY', `${where} came from an approximate (floating-point) computation`);
      // c12.19 compatibility, kept deliberately: the c12.19 operations report an unrepresentable result with this code
      // and message (pinned by v0840C1219ExactRational C3). The c12.22 operations report UNREPRESENTABLE_RESULT.
      default: throw new MatrixError('NON_EXACT_ENTRY', 'an entry left the exactly representable range');
    }
  }
}

export const qAdd = (a: Rational, b: Rational): Rational => viaCore(() => rAdd(a, b));
export const qSub = (a: Rational, b: Rational): Rational => viaCore(() => rSub(a, b));
export const qMul = (a: Rational, b: Rational): Rational => viaCore(() => rMul(a, b));
export const qDiv = (a: Rational, b: Rational): Rational => viaCore(() => rDiv(a, b));
export const qNeg = (a: Rational): Rational => viaCore(() => rNeg(a));
/** Exact equality of two entries (BigInt cross-multiplication; never rounded). */
const ratEq = (a: Rational, b: Rational): boolean => viaCore(() => rEq(a, b));
const formatRational = (r: Rational): string => viaCore(() => formatExact(r));
const ZERO = EXACT_ZERO;
const ONE = EXACT_ONE;
const isZero = (r: Rational) => r.num === 0;

/** A plain integer or an explicit Rational. A non-integer float is refused. */
export type EntryInput = number | Rational;

function toRational(v: EntryInput, where: string): Rational {
  // c12.23: an absent value is MISSING, not "not exact" — the caller left a hole or wrote null/undefined.
  if (v === undefined || v === null) throw new MatrixError('MISSING_ENTRY', `${where} is missing`);
  // 1.5 as a float is exactly 3/2, but 0.1 is not exactly 1/10. Rather than
  // guess, a non-integer must be written as an explicit Rational.
  if (typeof v === 'number') return viaCore(() => exact(v, 1), where);
  // c12.22 — two safe-integer parts are not proof of exactness: a value the
  // approximate (floating-point) path of coordinateGeometry produced is
  // refused here. A field-copy of such a value cannot be recognised; see
  // exactProvenance.ts for the limit of this guard.
  if (isMarkedApproximate(v)) throw new MatrixError('APPROXIMATE_ENTRY', `${where} came from an approximate (floating-point) computation`);
  return viaCore(() => toExact(v), where);
}

/**
 * Shorthand for an exact rational entry. c12.19: validated by the core, so
 * q(0.5) or q(1, 0) is refused (NON_EXACT_ENTRY) instead of building a
 * malformed value, and q(0, −5) is 0/1 (never −0).
 */
export const q = (num: number, den = 1): Rational => viaCore(() => exact(num, den), 'a rational');

// ---------------------------------------------------------------------------
// Errors carry a code, so tests and lessons can say WHY something failed.
// ---------------------------------------------------------------------------

export type MatrixErrorCode =
  | 'INVALID_DIMENSION' | 'RAGGED_ARRAY' | 'EMPTY_ARRAY' | 'INVALID_INDEX'
  | 'NON_EXACT_ENTRY' | 'INCOMPATIBLE_ORDER' | 'DIVISION_BY_ZERO'
  // c12.22 — used only by the operations added at c12.22 (the c12.19 ones keep their codes):
  | 'UNREPRESENTABLE_RESULT' // an exact result whose reduced parts do not fit in safe integers; never rounded
  | 'SYMBOLIC_ENTRY'         // a matrix with unknowns given to a numeric operation
  | 'MALFORMED_MATRIX'       // an object that claims to be a matrix but is not a well-formed one
  // c12.23 (checkpoint 131):
  | 'MISSING_ENTRY'          // a row or an entry that is not explicitly present: an array hole, null or undefined
  | 'APPROXIMATE_ENTRY'      // a value recorded as approximate (floating-point); see exactProvenance.ts
  | 'RESOURCE_LIMIT'         // a mathematically valid order beyond what this implementation supports
  // c12.24 (checkpoint 132) — the determinant domain (determinant.ts):
  | 'NOT_SQUARE'             // the operation is defined only for square matrices
  | 'UNSUPPORTED_ORDER'      // a valid square order outside the authorized computational scope (determinants exist for every order)
  | 'SINGULAR_MATRIX';       // |A| = 0 exactly: no inverse exists (never decided from a rounded value)

export class MatrixError extends Error {
  readonly code: MatrixErrorCode;
  constructor(code: MatrixErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'MatrixError';
  }
}

// ---------------------------------------------------------------------------
// The matrix.
// ---------------------------------------------------------------------------

export type Order = { readonly rows: number; readonly cols: number };

export type Matrix = {
  readonly kind: 'matrix';
  readonly rows: number;
  readonly cols: number;
  /** entries[i - 1][j - 1] holds a_ij. Never indexed directly by callers. */
  readonly entries: ReadonlyArray<ReadonlyArray<Rational>>;
};

const isPositiveInteger = (n: number) => Number.isSafeInteger(n) && n > 0;

// ---------------------------------------------------------------------------
// c12.23 (checkpoint 131) — RUNTIME VALIDITY.
//
// c12.22 built and checked matrices with Array map/forEach, which SKIP array
// holes: matrix([[1, , 3]]) returned a 1 × 3 "matrix" with an undefined entry,
// matrix([null]) failed with an incidental TypeError, and the c12.19
// operations accepted hand-built objects that merely looked like matrices
// (a "1 × 1" holding a 1 × 2 array gave a plausible sum). Reproduced against
// the unmodified c12.22 code: qa-results/c12_23-matrices/REPRODUCTION_c12_22_RUNTIME.json.
//
// THE CONTRACT NOW:
//   * every row and every entry must be EXPLICITLY present: holes, null and
//     undefined are MISSING_ENTRY; nothing is filled in and nothing invented;
//   * every dimension is a safe positive integer (INVALID_DIMENSION), and an
//     order beyond the supported limit is RESOURCE_LIMIT — a statement about
//     this implementation, not about the mathematics — checked BEFORE anything
//     is allocated;
//   * every public operation that receives a matrix validates it
//     (assertNumericMatrix). A matrix BUILT BY matrix() is recorded in a private
//     WeakSet: it is deeply frozen and was validated when it was built, so the
//     check is a single lookup. Any other object is validated in full, every
//     time — a structure that passes is VALID, but it is not thereby a
//     constructor-built (immutable) matrix, and it is never recorded as one;
//   * internal steps read entries through an unchecked accessor only after the
//     operands of the public call have been validated once.
// ---------------------------------------------------------------------------

/** The largest number of rows or columns this implementation supports (Class 12 uses at most 3 × 3 in lessons). */
export const MAX_MATRIX_DIMENSION = 64;
/** The largest number of entries this implementation supports. */
export const MAX_MATRIX_ENTRIES = 4096;

/** Matrices built by matrix(): deeply frozen and validated at construction. */
const CONSTRUCTED = new WeakSet<object>();
/** Counters for the validation audit (c12.23 §10). Read by tests; never by lessons. */
export const __matrixValidationStats = { constructedChecks: 0, fullChecks: 0 };

function assertDimension(n: unknown, what: string): void {
  if (typeof n !== 'number' || !isPositiveInteger(n)) throw new MatrixError('INVALID_DIMENSION', `the ${what} must be a positive integer; got ${String(n)}`);
  if (n > MAX_MATRIX_DIMENSION) throw new MatrixError('RESOURCE_LIMIT', `the ${what} is ${n}; this implementation supports at most ${MAX_MATRIX_DIMENSION}`);
}
function assertEntryCount(m: number, n: number): void {
  if (m * n > MAX_MATRIX_ENTRIES) throw new MatrixError('RESOURCE_LIMIT', `${m} × ${n} has ${m * n} entries; this implementation supports at most ${MAX_MATRIX_ENTRIES}`);
}

/** Read the rows of a matrix-like input with explicit index loops; holes are reported, never skipped. */
function presentRows<T>(rows: unknown): { rows: ReadonlyArray<ReadonlyArray<T>>; cols: number } {
  if (!Array.isArray(rows) || rows.length === 0) throw new MatrixError('EMPTY_ARRAY', 'a matrix needs at least one row');
  for (let i = 0; i < rows.length; i++) {
    if (!(i in rows) || rows[i] === undefined || rows[i] === null) throw new MatrixError('MISSING_ENTRY', `row ${i + 1} is missing`);
    if (!Array.isArray(rows[i])) throw new MatrixError('MALFORMED_MATRIX', `row ${i + 1} is not an array of entries`);
  }
  const cols = (rows[0] as unknown[]).length;
  if (cols === 0) throw new MatrixError('EMPTY_ARRAY', 'a matrix needs at least one column');
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] as unknown[];
    if (r.length !== cols) throw new MatrixError('RAGGED_ARRAY', `row ${i + 1} has ${r.length} entries but row 1 has ${cols}`);
  }
  assertDimension(rows.length, 'number of rows'); assertDimension(cols, 'number of columns'); assertEntryCount(rows.length, cols);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] as unknown[];
    for (let j = 0; j < cols; j++) {
      if (!(j in r) || r[j] === undefined || r[j] === null) throw new MatrixError('MISSING_ENTRY', `entry (${i + 1}, ${j + 1}) is missing`);
    }
  }
  return { rows: rows as ReadonlyArray<ReadonlyArray<T>>, cols };
}

/**
 * Build a matrix from its rows. Rejects an empty array, an empty row, a
 * missing row or entry and a ragged array — rows of different lengths are not
 * a matrix, and padding them would silently invent entries.
 */
export function matrix(rows: ReadonlyArray<ReadonlyArray<EntryInput>>): Matrix {
  const { rows: rs, cols } = presentRows<EntryInput>(rows);
  // c12.17 — a matrix is a value: its entries are copied from the input and
  // frozen, so neither the caller's array nor the matrix can be changed
  // afterwards (TypeScript's readonly alone does not stop that at runtime).
  const entries: Rational[][] = [];
  for (let i = 0; i < rs.length; i++) {
    const r: Rational[] = [];
    for (let j = 0; j < cols; j++) r.push(toRational(rs[i][j], `entry (${i + 1}, ${j + 1})`));
    entries.push(Object.freeze(r) as Rational[]);
  }
  const A = Object.freeze({ kind: 'matrix' as const, rows: rs.length, cols, entries: Object.freeze(entries) });
  CONSTRUCTED.add(A);
  return A;
}

/** True only for a matrix built by matrix() (deeply frozen). A structurally valid object is not one. */
export const isConstructedMatrix = (A: unknown): boolean => typeof A === 'object' && A !== null && CONSTRUCTED.has(A);

/**
 * Run-time check that a value is a well-formed NUMERIC matrix. c12.22 used it at the c12.22 operations; c12.23
 * uses it at every public operation. A constructor-built matrix passes with one lookup; any other object is
 * checked in full with explicit index loops (holes, null, non-arrays, a stated order that differs from the
 * stored array, invalid dimensions, unnormalized, unsafe, symbolic or approximate entries).
 */
export function assertNumericMatrix(A: unknown, name = 'the matrix'): asserts A is Matrix {
  if (typeof A === 'object' && A !== null && CONSTRUCTED.has(A)) { __matrixValidationStats.constructedChecks += 1; return; }
  __matrixValidationStats.fullChecks += 1;
  if (typeof A !== 'object' || A === null) throw new MatrixError('MALFORMED_MATRIX', `${name} is not a matrix`);
  const o = A as Record<string, unknown>;
  if (o.kind === 'symbolic_matrix') throw new MatrixError('SYMBOLIC_ENTRY', `${name} has unknown entries; a numeric operation needs numbers`);
  if (o.kind !== 'matrix') throw new MatrixError('MALFORMED_MATRIX', `${name} is not a matrix`);
  const rows = o.rows, cols = o.cols;
  if (typeof rows !== 'number' || typeof cols !== 'number' || !isPositiveInteger(rows) || !isPositiveInteger(cols)) {
    throw new MatrixError('INVALID_DIMENSION', `${name} has an invalid order`);
  }
  assertDimension(rows, 'number of rows'); assertDimension(cols, 'number of columns'); assertEntryCount(rows, cols);
  const e = o.entries;
  if (!Array.isArray(e) || e.length === 0) throw new MatrixError('EMPTY_ARRAY', `${name} has no rows`);
  if (e.length !== rows) throw new MatrixError('MALFORMED_MATRIX', `${name} claims ${rows} rows but holds ${e.length}`);
  for (let i = 0; i < rows; i++) {
    if (!(i in e) || e[i] === undefined || e[i] === null) throw new MatrixError('MISSING_ENTRY', `row ${i + 1} of ${name} is missing`);
    const r = e[i] as unknown;
    if (!Array.isArray(r)) throw new MatrixError('MALFORMED_MATRIX', `row ${i + 1} of ${name} is not an array of entries`);
    if (r.length !== cols) throw new MatrixError('RAGGED_ARRAY', `row ${i + 1} of ${name} does not have ${cols} entries`);
    for (let j = 0; j < cols; j++) {
      const where = `entry (${i + 1}, ${j + 1}) of ${name}`;
      if (!(j in r) || r[j] === undefined || r[j] === null) throw new MatrixError('MISSING_ENTRY', `${where} is missing`);
      const v = r[j] as unknown;
      if (typeof v === 'object' && v !== null && 'terms' in v) throw new MatrixError('SYMBOLIC_ENTRY', `${where} contains an unknown`);
      if (isMarkedApproximate(v)) throw new MatrixError('APPROXIMATE_ENTRY', `${where} came from an approximate (floating-point) computation`);
      viaCore(() => toExact(v), where);
      if (!isNormalizedRational(v)) throw new MatrixError('MALFORMED_MATRIX', `${where} is not a normalized rational`);
    }
  }
}

/** Unchecked read of a_ij, for internal steps AFTER the operands of the public call have been validated. */
const at = (A: Matrix, i: number, j: number): Rational => A.entries[i - 1][j - 1];

/** An m × n matrix whose (i, j) entry is rule(i, j), with 1-based indices. */
export function matrixFromRule(m: number, n: number, rule: (i: number, j: number) => EntryInput): Matrix {
  // dimensions and the resource limit are checked before anything is allocated
  assertDimension(m, 'number of rows'); assertDimension(n, 'number of columns'); assertEntryCount(m, n);
  return matrix(Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => rule(i + 1, j + 1))));
}

export const zeroMatrix = (m: number, n: number): Matrix => matrixFromRule(m, n, () => 0);
export const identityMatrix = (n: number): Matrix => matrixFromRule(n, n, (i, j) => (i === j ? 1 : 0));

/** c12.23: an order is two safe positive integers; a malformed order is refused, never compared or printed. */
export function assertOrder(o: unknown, name = 'the order'): asserts o is Order {
  if (typeof o !== 'object' || o === null) throw new MatrixError('INVALID_DIMENSION', `${name} is not an order`);
  const { rows, cols } = o as { rows?: unknown; cols?: unknown };
  if (typeof rows !== 'number' || !isPositiveInteger(rows) || typeof cols !== 'number' || !isPositiveInteger(cols)) {
    throw new MatrixError('INVALID_DIMENSION', `${name} must have positive integer rows and columns; got ${String(rows)} × ${String(cols)}`);
  }
}

export const orderOf = (A: Matrix): Order => { assertNumericMatrix(A, 'A'); return { rows: A.rows, cols: A.cols }; };
export const sameOrder = (A: Order, B: Order): boolean => { assertOrder(A); assertOrder(B); return A.rows === B.rows && A.cols === B.cols; };
/** "3 × 2" — rows first, always. */
export const formatOrder = (o: Order): string => { assertOrder(o); return `${o.rows} × ${o.cols}`; };
export const entryCount = (A: Matrix): number => { assertNumericMatrix(A, 'A'); return A.rows * A.cols; };

function assertIndex(A: Matrix, i: number, j: number): void {
  if (!Number.isInteger(i) || i < 1 || i > A.rows) {
    throw new MatrixError('INVALID_INDEX', `row index ${i} is outside 1..${A.rows}`);
  }
  if (!Number.isInteger(j) || j < 1 || j > A.cols) {
    throw new MatrixError('INVALID_INDEX', `column index ${j} is outside 1..${A.cols}`);
  }
}

/** a_ij with 1-based indices. An index outside the matrix is an error, not undefined. */
export function entry(A: Matrix, i: number, j: number): Rational {
  assertNumericMatrix(A, 'A');
  assertIndex(A, i, j);
  return at(A, i, j);
}

export const row = (A: Matrix, i: number): Rational[] => {
  assertNumericMatrix(A, 'A'); assertIndex(A, i, 1);
  return Array.from({ length: A.cols }, (_, j) => at(A, i, j + 1));
};
export const column = (A: Matrix, j: number): Rational[] => {
  assertNumericMatrix(A, 'A'); assertIndex(A, 1, j);
  return Array.from({ length: A.rows }, (_, i) => at(A, i + 1, j));
};

/** Where a value sits, as (i, j) pairs — reading by position, not by value. */
export function positionsOf(A: Matrix, value: Rational): Array<[number, number]> {
  assertNumericMatrix(A, 'A');
  const out: Array<[number, number]> = [];
  for (let i = 1; i <= A.rows; i++) for (let j = 1; j <= A.cols; j++) if (ratEq(at(A, i, j), value)) out.push([i, j]);
  return out;
}

/** Every order m × n with m·n = k, rows listed first. */
export function ordersWithEntryCount(k: number): Order[] {
  // c12.23: k must be a safe positive integer within the supported number of entries — c12.22 looped k times,
  // so an unsafe k (2⁵³ + 2) did not terminate.
  if (typeof k !== 'number' || !isPositiveInteger(k)) throw new MatrixError('INVALID_DIMENSION', `the number of entries must be a positive integer; got ${String(k)}`);
  if (k > MAX_MATRIX_ENTRIES) throw new MatrixError('RESOURCE_LIMIT', `${k} entries; this implementation supports at most ${MAX_MATRIX_ENTRIES}`);
  const out: Order[] = [];
  for (let m = 1; m <= k; m++) if (k % m === 0) out.push({ rows: m, cols: k / m });
  return out;
}

// ---------------------------------------------------------------------------
// Classification. Properties OVERLAP: [5] is a row, a column, square,
// diagonal and scalar all at once, and a square zero matrix is diagonal,
// scalar and zero. There is deliberately no single "type" field.
// ---------------------------------------------------------------------------

export type MatrixProperty = 'row' | 'column' | 'square' | 'diagonal' | 'scalar' | 'identity' | 'zero';
export const MATRIX_PROPERTIES: MatrixProperty[] = ['row', 'column', 'square', 'diagonal', 'scalar', 'identity', 'zero'];

export type Classification = Record<MatrixProperty, boolean>;

export function classify(A: Matrix): Classification {
  assertNumericMatrix(A, 'A');
  const square = A.rows === A.cols;
  let offDiagonalZero = square;
  let diagonalEqual = square;
  let diagonalOne = square;
  let allZero = true;
  for (let i = 1; i <= A.rows; i++) {
    for (let j = 1; j <= A.cols; j++) {
      const v = at(A, i, j);
      if (!isZero(v)) allZero = false;
      if (square && i !== j && !isZero(v)) offDiagonalZero = false;
      if (square && i === j) {
        if (!ratEq(v, at(A, 1, 1))) diagonalEqual = false;
        if (!ratEq(v, ONE)) diagonalOne = false;
      }
    }
  }
  const diagonal = square && offDiagonalZero;
  return {
    row: A.rows === 1,
    column: A.cols === 1,
    square,
    diagonal,
    scalar: diagonal && diagonalEqual,
    identity: diagonal && diagonalOne,
    zero: allZero,
  };
}

/** The properties a matrix has, in a fixed order. */
export const propertiesOf = (A: Matrix): MatrixProperty[] => {
  const c = classify(A);
  return MATRIX_PROPERTIES.filter((p) => c[p]);
};

/** The diagonal entries a_11, a_22, ... of a square matrix. */
export function diagonalEntries(A: Matrix): Rational[] {
  assertNumericMatrix(A, 'A');
  if (A.rows !== A.cols) throw new MatrixError('INCOMPATIBLE_ORDER', 'only a square matrix has a diagonal');
  return Array.from({ length: A.rows }, (_, k) => at(A, k + 1, k + 1));
}

// ---------------------------------------------------------------------------
// Equality: same order AND equal corresponding entries. Two matrices of
// different orders are simply unequal — that is a mathematical answer, not
// an error.
// ---------------------------------------------------------------------------

export type EqualityResult =
  | { equal: true }
  | { equal: false; reason: 'ORDER_MISMATCH'; left: Order; right: Order }
  | { equal: false; reason: 'ENTRY_MISMATCH'; at: [number, number] };

export function compareMatrices(A: Matrix, B: Matrix): EqualityResult {
  assertNumericMatrix(A, 'A'); assertNumericMatrix(B, 'B');
  return compareValidated(A, B);
}
/** Equality of two matrices ALREADY validated by the public caller. */
function compareValidated(A: Matrix, B: Matrix): EqualityResult {
  if (A.rows !== B.rows || A.cols !== B.cols) return { equal: false, reason: 'ORDER_MISMATCH', left: { rows: A.rows, cols: A.cols }, right: { rows: B.rows, cols: B.cols } };
  for (let i = 1; i <= A.rows; i++) {
    for (let j = 1; j <= A.cols; j++) {
      if (!ratEq(at(A, i, j), at(B, i, j))) return { equal: false, reason: 'ENTRY_MISMATCH', at: [i, j] };
    }
  }
  return { equal: true };
}
export const matricesEqual = (A: Matrix, B: Matrix): boolean => compareMatrices(A, B).equal;

// ---------------------------------------------------------------------------
// Addition, negation, difference, scalar multiplication. Entrywise, and
// addition-type operations need EQUAL orders — no broadcasting, no padding.
// ---------------------------------------------------------------------------

export type OperationResult =
  | { ok: true; value: Matrix }
  | { ok: false; code: 'INCOMPATIBLE_ORDER'; left: Order; right: Order; message: string };

function entrywise(A: Matrix, B: Matrix, op: (a: Rational, b: Rational) => Rational, name: string): OperationResult {
  assertNumericMatrix(A, 'A'); assertNumericMatrix(B, 'B');
  if (A.rows !== B.rows || A.cols !== B.cols) {
    return {
      ok: false, code: 'INCOMPATIBLE_ORDER', left: { rows: A.rows, cols: A.cols }, right: { rows: B.rows, cols: B.cols },
      message: `${name} needs matrices of the same order; these are ${A.rows} × ${A.cols} and ${B.rows} × ${B.cols}`,
    };
  }
  return { ok: true, value: matrixFromRule(A.rows, A.cols, (i, j) => op(at(A, i, j), at(B, i, j))) };
}

export const tryAdd = (A: Matrix, B: Matrix): OperationResult => entrywise(A, B, qAdd, 'addition');
export const trySubtract = (A: Matrix, B: Matrix): OperationResult => entrywise(A, B, qSub, 'subtraction');

const unwrap = (r: OperationResult): Matrix => {
  if (r.ok) return r.value;
  throw new MatrixError('INCOMPATIBLE_ORDER', r.message);
};
/** A + B; throws INCOMPATIBLE_ORDER for different orders. */
export const add = (A: Matrix, B: Matrix): Matrix => unwrap(tryAdd(A, B));
/** A − B = A + (−B); throws INCOMPATIBLE_ORDER for different orders. */
export const subtract = (A: Matrix, B: Matrix): Matrix => unwrap(trySubtract(A, B));

/** kA: every entry multiplied by the scalar k. Defined for every order. */
export function scale(k: EntryInput, A: Matrix): Matrix {
  const kk = toRational(k, 'the scalar');
  assertNumericMatrix(A, 'A');
  return matrixFromRule(A.rows, A.cols, (i, j) => qMul(kk, at(A, i, j)));
}
/** −A, which is (−1)A. */
export const negate = (A: Matrix): Matrix => scale(-1, A);

// ---------------------------------------------------------------------------
// Formatting reads the model. Nothing parses these strings back.
// ---------------------------------------------------------------------------

/** −3 with a true minus sign, fractions as a/b. */
export const formatEntry = (r: Rational): string => formatRational(r).replace(/^-/, '−');

/** "rows (2, 5) and (−1, 0)" — how a lesson names a matrix in prose. */
export function describeRows(A: Matrix): string {
  assertNumericMatrix(A, 'A');
  const rows = Array.from({ length: A.rows }, (_, i) => `(${A.entries[i].map(formatEntry).join(', ')})`);
  if (rows.length === 1) return `the single row ${rows[0]}`;
  return `rows ${rows.slice(0, -1).join(', ')} and ${rows[rows.length - 1]}`;
}

/** Compact bracket form, "[2 5; −1 0]", for alt text and ledgers. */
export const bracketForm = (A: Matrix): string => {
  assertNumericMatrix(A, 'A');
  return `[${Array.from({ length: A.rows }, (_, i) => A.entries[i].map(formatEntry).join(' ')).join('; ')}]`;
};

/** The name of an entry, "a₁₂", from its indices. */
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
export const subscript = (n: number): string => String(n).split('').map((d) => SUB[Number(d)]).join('');
export const entryName = (letter: string, i: number, j: number): string => `${letter}${subscript(i)}${subscript(j)}`;

// ---------------------------------------------------------------------------
// UNKNOWN ENTRIES (C12-MAT-03): explicit linear expressions in named
// unknowns. Not a computer algebra system.
// ---------------------------------------------------------------------------

/** constant + Σ coefficient·unknown, all exact. */
export type LinearExpr = { readonly constant: Rational; readonly terms: Readonly<Record<string, Rational>> };

const UNKNOWN_NAME = /^[a-z]$/;

/** A linear expression: lin(-7, { y: 2 }) is 2y − 7. Unknown names are single lower-case letters. */
export function lin(constant: EntryInput, terms: Record<string, EntryInput> = {}): LinearExpr {
  const t: Record<string, Rational> = {};
  for (const [name, c] of Object.entries(terms)) {
    if (!UNKNOWN_NAME.test(name)) throw new MatrixError('NON_EXACT_ENTRY', `"${name}" is not a single-letter unknown`);
    const r = toRational(c, `the coefficient of ${name}`);
    if (!isZero(r)) t[name] = r;
  }
  // c12.23: frozen, like a numeric matrix's entries
  return Object.freeze({ constant: toRational(constant, 'the constant'), terms: Object.freeze(t) });
}

export const unknownsOf = (e: LinearExpr): string[] => Object.keys(e.terms).sort();

const exprSub = (a: LinearExpr, b: LinearExpr): LinearExpr => {
  const terms: Record<string, Rational> = {};
  for (const n of new Set([...Object.keys(a.terms), ...Object.keys(b.terms)])) {
    const v = qSub(a.terms[n] ?? ZERO, b.terms[n] ?? ZERO);
    if (!isZero(v)) terms[n] = v;
  }
  return { constant: qSub(a.constant, b.constant), terms };
};

/** Replace known unknowns by their values. */
export function substitute(e: LinearExpr, known: Readonly<Record<string, Rational>>): LinearExpr {
  let constant = e.constant;
  const terms: Record<string, Rational> = {};
  for (const [n, c] of Object.entries(e.terms)) {
    if (n in known) constant = qAdd(constant, qMul(c, known[n]));
    else terms[n] = c;
  }
  return { constant, terms };
}

/** "2y − 7", "x + 3", "−6", "a − 1". With constantFirst: "3 + b", "5 − d". */
export function formatLinear(e: LinearExpr, opts: { constantFirst?: boolean } = {}): string {
  const parts: string[] = [];
  for (const n of unknownsOf(e)) {
    const c = e.terms[n];
    const mag = ratEq(c, ONE) || ratEq(c, qNeg(ONE)) ? '' : formatRational(c.num < 0 ? qNeg(c) : c);
    parts.push(`${c.num < 0 ? '−' : '+'}${mag}${n}`);
  }
  if (!isZero(e.constant) || parts.length === 0) {
    const c = e.constant;
    const constantPart = `${c.num < 0 ? '−' : '+'}${formatRational(c.num < 0 ? qNeg(c) : c)}`;
    if (opts.constantFirst) parts.unshift(constantPart); else parts.push(constantPart);
  }
  const joined = parts.map((p, i) => {
    const sign = p[0]; const body = p.slice(1);
    if (i === 0) return sign === '+' ? body : `−${body}`;
    return ` ${sign === '+' ? '+' : '−'} ${body}`;
  }).join('');
  return joined;
}

/** A matrix whose entries may contain unknowns. Numeric entries are constant expressions. */
export type SymbolicMatrix = {
  readonly kind: 'symbolic_matrix';
  readonly rows: number;
  readonly cols: number;
  readonly entries: ReadonlyArray<ReadonlyArray<LinearExpr>>;
};

export type SymbolicInput = EntryInput | LinearExpr;
const isLinear = (v: SymbolicInput): v is LinearExpr => typeof v === 'object' && v !== null && 'terms' in v;

export function symbolicMatrix(rows: ReadonlyArray<ReadonlyArray<SymbolicInput>>): SymbolicMatrix {
  // c12.23: the same explicit-presence rules as matrix() (holes, null and undefined are MISSING_ENTRY)
  const { rows: rs, cols } = presentRows<SymbolicInput>(rows);
  const entries: LinearExpr[][] = [];
  for (let i = 0; i < rs.length; i++) {
    const r: LinearExpr[] = [];
    for (let j = 0; j < cols; j++) { const v = rs[i][j]; r.push(isLinear(v) ? lin(v.constant, v.terms) : lin(v)); }
    entries.push(Object.freeze(r) as LinearExpr[]);
  }
  return Object.freeze({ kind: 'symbolic_matrix' as const, rows: rs.length, cols, entries: Object.freeze(entries) });
}

/** c12.23: a minimal structural check for symbolic matrices (not a symbolic-algebra redesign). */
export function assertSymbolicMatrix(A: unknown, name = 'the matrix'): asserts A is SymbolicMatrix {
  if (typeof A !== 'object' || A === null || (A as { kind?: unknown }).kind !== 'symbolic_matrix') throw new MatrixError('MALFORMED_MATRIX', `${name} is not a symbolic matrix`);
  const o = A as { rows?: unknown; cols?: unknown; entries?: unknown };
  if (typeof o.rows !== 'number' || typeof o.cols !== 'number' || !isPositiveInteger(o.rows) || !isPositiveInteger(o.cols)) throw new MatrixError('INVALID_DIMENSION', `${name} has an invalid order`);
  assertDimension(o.rows, 'number of rows'); assertDimension(o.cols, 'number of columns'); assertEntryCount(o.rows, o.cols);
  const e = o.entries;
  if (!Array.isArray(e) || e.length !== o.rows) throw new MatrixError('MALFORMED_MATRIX', `${name} does not hold ${o.rows} rows`);
  for (let i = 0; i < o.rows; i++) {
    if (!(i in e) || !Array.isArray(e[i])) throw new MatrixError('MISSING_ENTRY', `row ${i + 1} of ${name} is missing`);
    if (e[i].length !== o.cols) throw new MatrixError('RAGGED_ARRAY', `row ${i + 1} of ${name} does not have ${o.cols} entries`);
    for (let j = 0; j < o.cols; j++) {
      const v = e[i][j] as unknown;
      if (!(j in e[i]) || typeof v !== 'object' || v === null || !('constant' in v) || !('terms' in v)) throw new MatrixError('MISSING_ENTRY', `entry (${i + 1}, ${j + 1}) of ${name} is missing or not a linear expression`);
    }
  }
}

/** A numeric matrix seen as a symbolic one. */
export const asSymbolic = (A: Matrix): SymbolicMatrix => {
  assertNumericMatrix(A, 'A');
  return Object.freeze({
    kind: 'symbolic_matrix' as const, rows: A.rows, cols: A.cols,
    entries: Object.freeze(A.entries.map((r) => Object.freeze(r.map((v) => Object.freeze({ constant: v, terms: Object.freeze({}) }))))),
  });
};

export const symbolicEntry = (A: SymbolicMatrix, i: number, j: number): LinearExpr => {
  if (!Number.isInteger(i) || i < 1 || i > A.rows) throw new MatrixError('INVALID_INDEX', `row index ${i} is outside 1..${A.rows}`);
  if (!Number.isInteger(j) || j < 1 || j > A.cols) throw new MatrixError('INVALID_INDEX', `column index ${j} is outside 1..${A.cols}`);
  return A.entries[i - 1][j - 1];
};

/** One equation per entry: left_ij = right_ij, kept with its position. */
export type EntryEquation = { at: [number, number]; left: LinearExpr; right: LinearExpr };

export type EntrywiseResult =
  | { ok: false; reason: 'ORDER_MISMATCH'; left: Order; right: Order }
  | { ok: true; equations: EntryEquation[] };

/** Equality of two matrices, entry by entry. Different orders give no equations at all. */
export function entryEquations(L: SymbolicMatrix, R: SymbolicMatrix): EntrywiseResult {
  if (L.rows !== R.rows || L.cols !== R.cols) {
    return { ok: false, reason: 'ORDER_MISMATCH', left: { rows: L.rows, cols: L.cols }, right: { rows: R.rows, cols: R.cols } };
  }
  const equations: EntryEquation[] = [];
  for (let i = 1; i <= L.rows; i++) for (let j = 1; j <= L.cols; j++) {
    equations.push({ at: [i, j], left: symbolicEntry(L, i, j), right: symbolicEntry(R, i, j) });
  }
  return { ok: true, equations };
}

export type SolveStep = {
  at: [number, number]; unknown: string; value: Rational; equation: string;
  /** c12.17 — the unknowns already found that this step substituted, and the equation after substituting them. */
  substituted: string[]; reduced: string;
};

export type EntrySolution =
  | { status: 'ORDER_MISMATCH'; left: Order; right: Order }
  | { status: 'INCONSISTENT'; at: [number, number]; equation: string; known: Record<string, Rational>; steps: SolveStep[] }
  | { status: 'SOLVED'; values: Record<string, Rational>; steps: SolveStep[] }
  | { status: 'UNDETERMINED'; values: Record<string, Rational>; unresolved: string[]; steps: SolveStep[] };

/**
 * Entrywise reasoning, exactly as the unit teaches it: repeatedly take an
 * entry equation that, after substituting what is already known, has ONE
 * unknown; solve it; continue. A contradiction (e.g. 2 = 3) means no values
 * make the matrices equal. Nothing is eliminated between equations.
 */
export function solveEntrywise(L: SymbolicMatrix, R: SymbolicMatrix): EntrySolution {
  const eq = entryEquations(L, R);
  if (!eq.ok) return { status: 'ORDER_MISMATCH', left: eq.left, right: eq.right };
  const known: Record<string, Rational> = {};
  const steps: SolveStep[] = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (const e of eq.equations) {
      const d = substitute(exprSub(e.left, e.right), known); // d = 0
      const u = unknownsOf(d);
      if (u.length === 0) {
        if (!isZero(d.constant)) {
          return { status: 'INCONSISTENT', at: e.at, equation: `${formatLinear(e.left)} = ${formatLinear(e.right)}`, known: { ...known }, steps };
        }
        continue;
      }
      if (u.length === 1) {
        const name = u[0];
        const value = qDiv(qNeg(d.constant), d.terms[name]);
        // What this step substituted is decided BEFORE its own unknown is recorded.
        const substituted = [...new Set([...unknownsOf(e.left), ...unknownsOf(e.right)])].filter((n) => n in known).sort();
        const reduced = `${formatLinear(substitute(e.left, known), { constantFirst: true })} = ${formatLinear(substitute(e.right, known), { constantFirst: true })}`;
        known[name] = value;
        steps.push({ at: e.at, unknown: name, value, equation: `${formatLinear(e.left)} = ${formatLinear(e.right)}`, substituted, reduced });
        progress = true;
      }
    }
  }
  const all = new Set<string>();
  for (const e of eq.equations) for (const n of [...unknownsOf(e.left), ...unknownsOf(e.right)]) all.add(n);
  const unresolved = [...all].filter((n) => !(n in known)).sort();
  // Every equation must hold with the values found; a final pass checks it.
  for (const e of eq.equations) {
    const d = substitute(exprSub(e.left, e.right), known);
    if (unknownsOf(d).length === 0 && !isZero(d.constant)) {
      return { status: 'INCONSISTENT', at: e.at, equation: `${formatLinear(e.left)} = ${formatLinear(e.right)}`, known: { ...known }, steps };
    }
  }
  return unresolved.length
    ? { status: 'UNDETERMINED', values: known, unresolved, steps }
    : { status: 'SOLVED', values: known, steps };
}

/** Substitute values into a symbolic matrix; every unknown must be supplied. */
export function evaluateSymbolic(A: SymbolicMatrix, values: Readonly<Record<string, Rational>>): Matrix {
  return matrixFromRule(A.rows, A.cols, (i, j) => {
    const e = substitute(symbolicEntry(A, i, j), values);
    if (unknownsOf(e).length) throw new MatrixError('NON_EXACT_ENTRY', `entry (${i}, ${j}) still contains ${unknownsOf(e).join(', ')}`);
    return e.constant;
  });
}

// ---------------------------------------------------------------------------
// THE VISUAL: a matrix laid out with its rows and columns named (L-3.ROWCOL).
// The spec carries the semantic matrix itself; the renderer reads entries
// from it and never from a caption, so the picture cannot disagree with the
// mathematics.
// ---------------------------------------------------------------------------

export type MatrixArraySpec = {
  type: 'matrix_array';
  status: 'concept_specific';
  id: string;
  /** The matrix's name, e.g. "A". */
  name: string;
  /** The letter its entries are named by, e.g. "a" for a_ij. */
  entryLetter: string;
  matrix: SymbolicMatrix;
  /** Label rows "Row 1…" and columns "Column 1…" (the L-3.ROWCOL layout). */
  labelRowsAndColumns: boolean;
  /** Show each entry's name a_ij beneath its value. */
  showEntryNames: boolean;
  /** Optional row/column labels from the context, e.g. student names. */
  rowLabels?: string[];
  columnLabels?: string[];
  /** Entries to pick out, with 1-based indices. */
  highlight?: Array<{ i: number; j: number }>;
  highlightRow?: number;
  highlightColumn?: number;
  caption: string;
  altText: string;
};

export function matrixArray(
  id: string, name: string, m: Matrix | SymbolicMatrix,
  opts: Partial<Omit<MatrixArraySpec, 'type' | 'status' | 'id' | 'name' | 'matrix'>> = {},
): MatrixArraySpec {
  const sym = m.kind === 'matrix' ? asSymbolic(m) : m;
  return {
    type: 'matrix_array', status: 'concept_specific', id, name, matrix: sym,
    entryLetter: opts.entryLetter ?? name.toLowerCase(),
    labelRowsAndColumns: opts.labelRowsAndColumns ?? true,
    showEntryNames: opts.showEntryNames ?? false,
    rowLabels: opts.rowLabels, columnLabels: opts.columnLabels,
    highlight: opts.highlight, highlightRow: opts.highlightRow, highlightColumn: opts.highlightColumn,
    caption: opts.caption ?? '', altText: opts.altText ?? '',
  };
}

/** The order as a lesson writes it, read from the spec's own matrix. */
export const matrixArrayOrder = (s: MatrixArraySpec): string => formatOrder({ rows: s.matrix.rows, cols: s.matrix.cols });

export function validateMatrixArray(s: MatrixArraySpec): string[] {
  const e: string[] = [];
  const m = s.matrix;
  // c12.23: the full structural check (holes, ragged rows, invalid order), not a forEach that skips holes
  try { assertSymbolicMatrix(m, 'the matrix'); } catch (x) { return [`the matrix is malformed: ${(x as Error).message}`]; }
  if (!/^[A-Z]$/.test(s.name)) e.push('a matrix is named by one capital letter');
  if (!/^[a-z]$/.test(s.entryLetter)) e.push('entries are named by one lower-case letter');
  for (const h of s.highlight ?? []) {
    if (h.i < 1 || h.i > m.rows || h.j < 1 || h.j > m.cols) e.push(`highlighted entry (${h.i}, ${h.j}) is outside the matrix`);
  }
  if (s.highlightRow !== undefined && (s.highlightRow < 1 || s.highlightRow > m.rows)) e.push('highlighted row is outside the matrix');
  if (s.highlightColumn !== undefined && (s.highlightColumn < 1 || s.highlightColumn > m.cols)) e.push('highlighted column is outside the matrix');
  if (s.rowLabels && s.rowLabels.length !== m.rows) e.push('one row label is needed per row');
  if (s.columnLabels && s.columnLabels.length !== m.cols) e.push('one column label is needed per column');
  if (!s.altText.trim()) e.push('altText is required');
  // The description must state the order the matrix actually has.
  const ord = matrixArrayOrder(s);
  if (s.altText && !s.altText.includes(ord) && !s.altText.includes(`${m.rows} by ${m.cols}`)) {
    e.push(`altText does not state the order ${ord}`);
  }
  return e;
}

// ===========================================================================
// v0.84.0-c12.22 checkpoint 130 — MULTIPLICATION, TRANSPOSE, SYMMETRY AND
// VERIFICATION OF A SUPPLIED INVERSE (C12-MAT-05 to C12-MAT-09).
//
// Every operation below:
//   * VALIDATES its operands at run time (a hand-built object is not trusted
//     because it says kind: 'matrix'): ragged or empty entry arrays, invalid
//     dimensions, malformed or unnormalized entries, approximate-provenance
//     entries and symbolic matrices are refused with a typed code;
//   * never mutates an operand (operands are frozen; results are new frozen
//     matrices);
//   * never transposes, pads or truncates to make an operation "fit";
//   * reports an exact result that does not fit in safe integers as
//     UNREPRESENTABLE_RESULT. It never rounds.
// ===========================================================================

/** Translate a core error for the c12.22 operations. */
function viaCoreC1222<T>(f: () => T, where: string): T {
  try {
    return f();
  } catch (e) {
    if (e instanceof ExactRationalError && e.code === 'OUT_OF_SAFE_RANGE') {
      throw new MatrixError('UNREPRESENTABLE_RESULT', `${where}: the exact value does not fit in safe integers, and it is not rounded`);
    }
    return viaCore(() => { throw e; }, where);
  }
}

// (assertNumericMatrix: c12.23 moved it beside matrix(), where it now guards every public operation.)

// ---------------------------------------------------------------------------
// MULTIPLICATION (C12-MAT-05). A (m × n) times B (n × p) is the m × p matrix
// whose (i, k) entry is the row-by-column sum a_i1 b_1k + … + a_in b_nk. It is
// defined ONLY when the number of columns of A equals the number of rows of B.
// ---------------------------------------------------------------------------

/** The order of AB, or null when AB is not defined. c12.23: both orders must be valid orders first. */
export const productOrder = (a: Order, b: Order): Order | null => {
  assertOrder(a, 'the order of A'); assertOrder(b, 'the order of B');
  return a.cols === b.rows ? { rows: a.rows, cols: b.cols } : null;
};

// c12.23 (checkpoint 131) — ONE VALIDATION PER PUBLIC CALL. c12.22 validated both operands in tryMultiply and
// then again, in full, inside productEntryTerms for EVERY output entry. The public functions below validate
// their operands once; the "V" helpers work only on operands their public caller has already validated and are
// not exported, so nothing outside this module can reach the unchecked path.

/** Terms of the (i, k) entry, for validated, conformable operands and in-range indices. */
const termsV = (A: Matrix, B: Matrix, i: number, k: number): Array<[Rational, Rational]> =>
  Array.from({ length: A.cols }, (_, j) => [at(A, i, j + 1), at(B, j + 1, k)] as [Rational, Rational]);
const productEntryV = (A: Matrix, B: Matrix, i: number, k: number): Rational =>
  viaCoreC1222(() => rSumOfProducts(termsV(A, B, i, k)), `entry (${i}, ${k}) of the product`);
const multiplyV = (A: Matrix, B: Matrix): Matrix => matrixFromRule(A.rows, B.cols, (i, k) => productEntryV(A, B, i, k));
const transposeV = (A: Matrix): Matrix => matrixFromRule(A.cols, A.rows, (i, j) => at(A, j, i));

function assertProductEntry(A: Matrix, B: Matrix, i: number, k: number): void {
  if (A.cols !== B.rows) throw new MatrixError('INCOMPATIBLE_ORDER', incompatibleProductMessage(A, B));
  if (!Number.isInteger(i) || i < 1 || i > A.rows) throw new MatrixError('INVALID_INDEX', `row index ${i} is outside 1..${A.rows} (the rows of A)`);
  if (!Number.isInteger(k) || k < 1 || k > B.cols) throw new MatrixError('INVALID_INDEX', `column index ${k} is outside 1..${B.cols} (the columns of B)`);
}

/**
 * The terms of the (i, k) entry of AB: [a_i1, b_1k], …, [a_in, b_nk] — row i of
 * A against column k of B. The lesson figure shows exactly these.
 */
export function productEntryTerms(A: Matrix, B: Matrix, i: number, k: number): Array<[Rational, Rational]> {
  assertNumericMatrix(A, 'A'); assertNumericMatrix(B, 'B'); assertProductEntry(A, B, i, k);
  return termsV(A, B, i, k);
}

/** The (i, k) entry of AB, accumulated exactly: one conversion, after the whole sum. */
export function productEntry(A: Matrix, B: Matrix, i: number, k: number): Rational {
  assertNumericMatrix(A, 'A'); assertNumericMatrix(B, 'B'); assertProductEntry(A, B, i, k);
  return productEntryV(A, B, i, k);
}

const incompatibleProductMessage = (A: Order, B: Order): string =>
  `AB needs the number of columns of A (${A.cols}) to equal the number of rows of B (${B.rows}); `
  + `A is ${A.rows} × ${A.cols} and B is ${B.rows} × ${B.cols}, so AB is not defined`;

export function tryMultiply(A: Matrix, B: Matrix): OperationResult {
  assertNumericMatrix(A, 'A'); assertNumericMatrix(B, 'B');
  if (A.cols !== B.rows) {
    return { ok: false, code: 'INCOMPATIBLE_ORDER', left: { rows: A.rows, cols: A.cols }, right: { rows: B.rows, cols: B.cols }, message: incompatibleProductMessage(A, B) };
  }
  return { ok: true, value: multiplyV(A, B) };
}
/** AB; throws INCOMPATIBLE_ORDER when the inner orders differ (no transpose, no padding). */
export const multiply = (A: Matrix, B: Matrix): Matrix => unwrap(tryMultiply(A, B));

// ---------------------------------------------------------------------------
// TRANSPOSE (C12-MAT-07): (A′)_ij = a_ji. An m × n matrix has an n × m transpose.
// ---------------------------------------------------------------------------

export function transpose(A: Matrix): Matrix {
  assertNumericMatrix(A, 'A');
  return transposeV(A);
}

/** The transpose of a matrix with unknown entries: the entries move, nothing is computed. c12.23: checked and frozen. */
export function transposeSymbolic(A: SymbolicMatrix): SymbolicMatrix {
  assertSymbolicMatrix(A, 'A');
  return Object.freeze({
    kind: 'symbolic_matrix' as const, rows: A.cols, cols: A.rows,
    entries: Object.freeze(Array.from({ length: A.cols }, (_, i) => Object.freeze(Array.from({ length: A.rows }, (_, j) => A.entries[j][i])))),
  });
}

// ---------------------------------------------------------------------------
// SYMMETRIC AND SKEW-SYMMETRIC (C12-MAT-08). Both are defined for SQUARE
// matrices only (A′ = A needs A′ and A to have the same order). The classes
// are NOT mutually exclusive: a square zero matrix is both. A skew-symmetric
// matrix has every diagonal entry 0 (a_ii = −a_ii).
// ---------------------------------------------------------------------------

const isSymmetricV = (A: Matrix): boolean => A.rows === A.cols && compareValidated(transposeV(A), A).equal;
const isSkewSymmetricV = (A: Matrix): boolean =>
  A.rows === A.cols && compareValidated(transposeV(A), matrixFromRule(A.rows, A.cols, (i, j) => qNeg(at(A, i, j)))).equal;

export function isSymmetric(A: Matrix): boolean {
  assertNumericMatrix(A, 'A');
  return isSymmetricV(A);
}
export function isSkewSymmetric(A: Matrix): boolean {
  assertNumericMatrix(A, 'A');
  return isSkewSymmetricV(A);
}

function requireSquare(A: Matrix, what: string): void {
  if (A.rows !== A.cols) throw new MatrixError('INCOMPATIBLE_ORDER', `${what} is defined only for a square matrix; this one is ${A.rows} × ${A.cols}`);
}

// ½a_ij ± ½a_ji is ONE sum of products, so the exact core converts once, after the sum: (M + M − 2)/2
// is returned although M + M − 2 alone is not a safe integer (found by the c12.22 oracle suite, E5).
const HALF: Rational = Object.freeze({ num: 1, den: 2 });
const MINUS_HALF: Rational = Object.freeze({ num: -1, den: 2 });
const symmetricPartV = (A: Matrix): Matrix => matrixFromRule(A.rows, A.cols, (i, j) =>
  viaCoreC1222(() => rSumOfProducts([[HALF, at(A, i, j)], [HALF, at(A, j, i)]]), `entry (${i}, ${j}) of the symmetric part`));
const skewSymmetricPartV = (A: Matrix): Matrix => matrixFromRule(A.rows, A.cols, (i, j) =>
  viaCoreC1222(() => rSumOfProducts([[HALF, at(A, i, j)], [MINUS_HALF, at(A, j, i)]]), `entry (${i}, ${j}) of the skew-symmetric part`));

/** ½(A + A′) — symmetric for every square A. */
export function symmetricPart(A: Matrix): Matrix {
  assertNumericMatrix(A, 'A'); requireSquare(A, 'the symmetric part');
  return symmetricPartV(A);
}
/** ½(A − A′) — skew-symmetric for every square A. */
export function skewSymmetricPart(A: Matrix): Matrix {
  assertNumericMatrix(A, 'A'); requireSquare(A, 'the skew-symmetric part');
  return skewSymmetricPartV(A);
}

export type SymmetricSkewDecomposition = { symmetric: Matrix; skewSymmetric: Matrix; reconstructs: true };

/**
 * A = ½(A + A′) + ½(A − A′), exactly. The two parts are CHECKED (P′ = P,
 * Q′ = −Q, P + Q = A) before they are returned; a failure is a defect, not
 * an answer, and throws. c12.23: the reconstruction P + Q is ALSO a single exact sum per entry
 * (½a + ½a′ + ½a − ½a′ has the value a, which is representable), so a matrix whose parts are representable
 * is never refused at the check.
 */
export function symmetricSkewDecomposition(A: Matrix): SymmetricSkewDecomposition {
  assertNumericMatrix(A, 'A'); requireSquare(A, 'the decomposition');
  const P = symmetricPartV(A);
  const Q = skewSymmetricPartV(A);
  const sum = matrixFromRule(A.rows, A.cols, (i, j) =>
    viaCoreC1222(() => rSumOfProducts([[EXACT_ONE, at(P, i, j)], [EXACT_ONE, at(Q, i, j)]]), `entry (${i}, ${j}) of P + Q`));
  if (!isSymmetricV(P) || !isSkewSymmetricV(Q) || !compareValidated(sum, A).equal) {
    throw new Error('internal: the decomposition did not verify');
  }
  return { symmetric: P, skewSymmetric: Q, reconstructs: true };
}

// ---------------------------------------------------------------------------
// VERIFYING A SUPPLIED INVERSE (C12-MAT-09). B is the inverse of a square A
// when AB = I AND BA = I (the two-sided DEFINITION). This function checks BOTH
// products — a deliberate verification contract. It is not a claim that one
// product can be I while the other is not: for square matrices over a field
// (the rationals, the reals), AB = I already implies BA = I. That theorem is
// not taught here and is not needed by the curriculum; checking both products
// is simply the definition, applied literally.
// Nothing here COMPUTES an inverse, and nothing infers invertibility from the
// entries (a matrix with every entry nonzero can have no inverse). Finding
// an inverse is Chapter 4 and is not implemented.
// ---------------------------------------------------------------------------

export type SuppliedInverseCheck =
  | { status: 'NOT_SQUARE'; order: Order }
  | { status: 'ORDER_MISMATCH'; left: Order; right: Order }
  | { status: 'VERIFIED'; AB: Matrix; BA: Matrix }
  | { status: 'NOT_AN_INVERSE'; AB: Matrix; BA: Matrix; abIsIdentity: boolean; baIsIdentity: boolean };

export function verifySuppliedInverse(A: Matrix, B: Matrix): SuppliedInverseCheck {
  assertNumericMatrix(A, 'A'); assertNumericMatrix(B, 'B');
  if (A.rows !== A.cols) return { status: 'NOT_SQUARE', order: { rows: A.rows, cols: A.cols } };
  if (A.rows !== B.rows || A.cols !== B.cols) return { status: 'ORDER_MISMATCH', left: { rows: A.rows, cols: A.cols }, right: { rows: B.rows, cols: B.cols } };
  const I = identityMatrix(A.rows);
  const AB = multiplyV(A, B);
  const BA = multiplyV(B, A);
  const abIsIdentity = compareValidated(AB, I).equal;
  const baIsIdentity = compareValidated(BA, I).equal;
  return abIsIdentity && baIsIdentity ? { status: 'VERIFIED', AB, BA } : { status: 'NOT_AN_INVERSE', AB, BA, abIsIdentity, baIsIdentity };
}

// ---------------------------------------------------------------------------
// c12.22 — THE VISUAL FOR THE PRODUCT RULE (NCERT L-3.ROWBYCOL): one panel per
// chosen entry of AB, each highlighting row i of A, column k of B and the entry
// (i, k) of AB, with the row-by-column sum written out. The spec carries the two
// NUMERIC matrices; the renderer computes every highlighted value, every term and
// the product itself from the model (productEntryTerms, multiply), so the figure
// cannot disagree with the mathematics.
// ---------------------------------------------------------------------------

export type MatrixProductSpec = {
  type: 'matrix_product';
  status: 'concept_specific';
  id: string;
  leftName: string;
  rightName: string;
  left: Matrix;
  right: Matrix;
  /** The entries of AB to explain, in order, with 1-based indices (row i of A, column k of B). */
  panels: Array<{ i: number; k: number }>;
  /**
   * c12.23: the figure must explain EVERY entry of AB, once each, in row-major order (the complete L-3.ROWBYCOL
   * layout). Set for the required representation, so a missing, repeated or reordered panel fails validation.
   */
  requireAllPanels?: boolean;
  caption: string;
  altText: string;
};

export function matrixProduct(
  id: string, leftName: string, left: Matrix, rightName: string, right: Matrix,
  opts: { panels?: Array<{ i: number; k: number }>; caption?: string; altText?: string; requireAllPanels?: boolean } = {},
): MatrixProductSpec {
  const o = productOrder(orderOf(left), orderOf(right));
  const all = o ? Array.from({ length: o.rows * o.cols }, (_, t) => ({ i: Math.floor(t / o.cols) + 1, k: (t % o.cols) + 1 })) : [];
  return {
    type: 'matrix_product', status: 'concept_specific', id, leftName, rightName, left, right,
    panels: opts.panels ?? all, caption: opts.caption ?? '', altText: opts.altText ?? '',
    ...(opts.requireAllPanels ? { requireAllPanels: true } : {}),
  };
}

/** The order of the product as a lesson writes it, or null when AB is not defined. */
export const matrixProductOrder = (s: MatrixProductSpec): string | null => {
  const o = productOrder(orderOf(s.left), orderOf(s.right));
  return o ? formatOrder(o) : null;
};

/**
 * "1 · 7 + 2 · 9 + 3 · 11". A negative or fractional factor is bracketed — "(−1) · 5", "(1/2) · 4" — so
 * that 1/2 · 4 is never read as 1/(2 · 4) (c12.22 AI review, AIR22-MAT05-1).
 */
export function formatProductTerms(terms: Array<[Rational, Rational]>): string {
  const f = (r: Rational) => (r.num < 0 || r.den !== 1 ? `(${formatEntry(r)})` : formatEntry(r));
  return terms.map(([a, b]) => `${f(a)} · ${f(b)}`).join(' + ');
}

export function validateMatrixProduct(s: MatrixProductSpec): string[] {
  const e: string[] = [];
  try { assertNumericMatrix(s.left, s.leftName); assertNumericMatrix(s.right, s.rightName); } catch (x) { return [`a factor is not a numeric matrix: ${(x as Error).message}`]; }
  if (!/^[A-Z]$/.test(s.leftName) || !/^[A-Z]$/.test(s.rightName)) e.push('each factor is named by one capital letter');
  if (s.leftName === s.rightName && !matricesEqual(s.left, s.right)) e.push('two different factors share a name');
  const o = productOrder(orderOf(s.left), orderOf(s.right));
  if (!o) { e.push('the product is not defined for these orders'); return e; }
  if (!Array.isArray(s.panels) || !s.panels.length) { e.push('at least one entry of the product must be explained'); return e; }
  const seen = new Set<string>();
  for (let t = 0; t < s.panels.length; t++) {
    // c12.23: a hole or a malformed panel is reported, not skipped
    if (!(t in s.panels) || typeof s.panels[t] !== 'object' || s.panels[t] === null) { e.push(`panel ${t + 1} is missing`); continue; }
    const p = s.panels[t];
    if (!Number.isInteger(p.i) || !Number.isInteger(p.k) || p.i < 1 || p.i > o.rows || p.k < 1 || p.k > o.cols) e.push(`panel entry (${p.i}, ${p.k}) is outside the product`);
    if (seen.has(`${p.i},${p.k}`)) e.push(`panel entry (${p.i}, ${p.k}) is repeated`);
    seen.add(`${p.i},${p.k}`);
  }
  if (s.requireAllPanels) {
    const want = Array.from({ length: o.rows * o.cols }, (_, t) => `${Math.floor(t / o.cols) + 1},${(t % o.cols) + 1}`);
    const got = s.panels.map((p) => (p ? `${p.i},${p.k}` : '?'));
    if (got.join('|') !== want.join('|')) e.push(`every entry of the product must have its panel, once, in row-major order: expected ${want.join(' ')}, got ${got.join(' ')}`);
  }
  if (!s.altText.trim()) e.push('altText is required');
  for (const ord of [formatOrder(orderOf(s.left)), formatOrder(orderOf(s.right)), formatOrder(o)]) {
    if (s.altText && !s.altText.includes(ord)) e.push(`altText does not state the order ${ord}`);
  }
  if (!s.caption.trim()) e.push('a caption is required');
  return e;
}
