// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — THE EXACT MATRIX MODEL (pilot minimum).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT for C12-MAT-01 to
// C12-MAT-04 only. It holds exactly what those four units teach:
//
//   * a matrix is a rectangular array with positive integral dimensions;
//   * entries are exact rationals — the SAME Rational every coordinate in
//     Pragati uses (coordinateGeometry), never a float and never a second
//     arithmetic;
//   * entries are named a_ij with 1-based mathematical indices;
//   * order, classification by overlapping properties, equality, addition,
//     negation, difference and scalar multiplication;
//   * incompatible operations are REJECTED with a reason, never coerced.
//
// DELIBERATELY ABSENT: matrix-by-matrix multiplication, transpose,
// determinants, adjugates, inverses, rank and linear-system solving. Those
// belong to units the pilot does not authorize. A test asserts that no such
// export exists, so they cannot slip in unnoticed.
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

import { type Rational, formatRational, rational, ratEq } from './legacyCoordinateGeometryC1219';

// ---------------------------------------------------------------------------
// Exact arithmetic on the shared Rational, with an overflow guard: an entry
// that leaves the safe-integer range is refused rather than rounded.
// ---------------------------------------------------------------------------

const safe = (r: Rational): Rational => {
  if (!Number.isSafeInteger(r.num) || !Number.isSafeInteger(r.den)) {
    throw new MatrixError('NON_EXACT_ENTRY', 'an entry left the exactly representable range');
  }
  // c12.17 — one zero: −0 (from negating or scaling 0) is stored as 0, so
  // equal matrices are equal under every comparison, including Object.is.
  return Object.freeze(r.num === 0 ? { num: 0, den: 1 } : r);
};
export const qAdd = (a: Rational, b: Rational): Rational => safe(rational(a.num * b.den + b.num * a.den, a.den * b.den));
export const qSub = (a: Rational, b: Rational): Rational => safe(rational(a.num * b.den - b.num * a.den, a.den * b.den));
export const qMul = (a: Rational, b: Rational): Rational => safe(rational(a.num * b.num, a.den * b.den));
export const qDiv = (a: Rational, b: Rational): Rational => {
  if (b.num === 0) throw new MatrixError('DIVISION_BY_ZERO', 'division by zero');
  return safe(rational(a.num * b.den, a.den * b.num));
};
export const qNeg = (a: Rational): Rational => safe(rational(-a.num, a.den));
const ZERO = rational(0, 1);
const ONE = rational(1, 1);
const isZero = (r: Rational) => r.num === 0;

/** A plain integer or an explicit Rational. A non-integer float is refused. */
export type EntryInput = number | Rational;

function toRational(v: EntryInput, where: string): Rational {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new MatrixError('NON_EXACT_ENTRY', `${where} is not a finite number`);
    if (!Number.isInteger(v)) {
      // 1.5 as a float is exactly 3/2, but 0.1 is not exactly 1/10. Rather
      // than guess, a non-integer must be written as an explicit Rational.
      throw new MatrixError('NON_EXACT_ENTRY', `${where} is not an integer; write it as an exact rational`);
    }
    return safe(rational(v, 1));
  }
  if (!Number.isInteger(v.num) || !Number.isInteger(v.den) || v.den === 0) {
    throw new MatrixError('NON_EXACT_ENTRY', `${where} is not an exact rational`);
  }
  return safe(rational(v.num, v.den));
}

/** Shorthand for an exact rational entry. */
export const q = (num: number, den = 1): Rational => rational(num, den);

// ---------------------------------------------------------------------------
// Errors carry a code, so tests and lessons can say WHY something failed.
// ---------------------------------------------------------------------------

export type MatrixErrorCode =
  | 'INVALID_DIMENSION' | 'RAGGED_ARRAY' | 'EMPTY_ARRAY' | 'INVALID_INDEX'
  | 'NON_EXACT_ENTRY' | 'INCOMPATIBLE_ORDER' | 'DIVISION_BY_ZERO';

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

const isPositiveInteger = (n: number) => Number.isInteger(n) && n > 0;

/**
 * Build a matrix from its rows. Rejects an empty array, an empty row and a
 * ragged array — rows of different lengths are not a matrix, and padding
 * them would silently invent entries.
 */
export function matrix(rows: ReadonlyArray<ReadonlyArray<EntryInput>>): Matrix {
  if (!Array.isArray(rows) || rows.length === 0) throw new MatrixError('EMPTY_ARRAY', 'a matrix needs at least one row');
  const cols = rows[0].length;
  if (cols === 0) throw new MatrixError('EMPTY_ARRAY', 'a matrix needs at least one column');
  rows.forEach((r, i) => {
    if (r.length !== cols) {
      throw new MatrixError('RAGGED_ARRAY', `row ${i + 1} has ${r.length} entries but row 1 has ${cols}`);
    }
  });
  // c12.17 — a matrix is a value: its entries are copied from the input and
  // frozen, so neither the caller's array nor the matrix can be changed
  // afterwards (TypeScript's readonly alone does not stop that at runtime).
  const entries = Object.freeze(rows.map((r, i) => Object.freeze(r.map((v: EntryInput, j: number) => toRational(v, `entry (${i + 1}, ${j + 1})`)))));
  return Object.freeze({ kind: 'matrix' as const, rows: rows.length, cols, entries });
}

/** An m × n matrix whose (i, j) entry is rule(i, j), with 1-based indices. */
export function matrixFromRule(m: number, n: number, rule: (i: number, j: number) => EntryInput): Matrix {
  assertDimension(m, 'number of rows'); assertDimension(n, 'number of columns');
  return matrix(Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => rule(i + 1, j + 1))));
}

function assertDimension(n: number, what: string): void {
  if (!isPositiveInteger(n)) throw new MatrixError('INVALID_DIMENSION', `the ${what} must be a positive integer; got ${n}`);
}

export const zeroMatrix = (m: number, n: number): Matrix => matrixFromRule(m, n, () => 0);
export const identityMatrix = (n: number): Matrix => matrixFromRule(n, n, (i, j) => (i === j ? 1 : 0));

export const orderOf = (A: Matrix): Order => ({ rows: A.rows, cols: A.cols });
export const sameOrder = (A: Order, B: Order): boolean => A.rows === B.rows && A.cols === B.cols;
/** "3 × 2" — rows first, always. */
export const formatOrder = (o: Order): string => `${o.rows} × ${o.cols}`;
export const entryCount = (A: Matrix): number => A.rows * A.cols;

/** a_ij with 1-based indices. An index outside the matrix is an error, not undefined. */
export function entry(A: Matrix, i: number, j: number): Rational {
  if (!Number.isInteger(i) || i < 1 || i > A.rows) {
    throw new MatrixError('INVALID_INDEX', `row index ${i} is outside 1..${A.rows}`);
  }
  if (!Number.isInteger(j) || j < 1 || j > A.cols) {
    throw new MatrixError('INVALID_INDEX', `column index ${j} is outside 1..${A.cols}`);
  }
  return A.entries[i - 1][j - 1];
}

export const row = (A: Matrix, i: number): Rational[] =>
  Array.from({ length: A.cols }, (_, j) => entry(A, i, j + 1));
export const column = (A: Matrix, j: number): Rational[] =>
  Array.from({ length: A.rows }, (_, i) => entry(A, i + 1, j));

/** Where a value sits, as (i, j) pairs — reading by position, not by value. */
export function positionsOf(A: Matrix, value: Rational): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 1; i <= A.rows; i++) for (let j = 1; j <= A.cols; j++) if (ratEq(entry(A, i, j), value)) out.push([i, j]);
  return out;
}

/** Every order m × n with m·n = k, rows listed first. */
export function ordersWithEntryCount(k: number): Order[] {
  assertDimension(k, 'number of entries');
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
  const square = A.rows === A.cols;
  let offDiagonalZero = square;
  let diagonalEqual = square;
  let diagonalOne = square;
  let allZero = true;
  for (let i = 1; i <= A.rows; i++) {
    for (let j = 1; j <= A.cols; j++) {
      const v = entry(A, i, j);
      if (!isZero(v)) allZero = false;
      if (square && i !== j && !isZero(v)) offDiagonalZero = false;
      if (square && i === j) {
        if (!ratEq(v, entry(A, 1, 1))) diagonalEqual = false;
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
  if (A.rows !== A.cols) throw new MatrixError('INCOMPATIBLE_ORDER', 'only a square matrix has a diagonal');
  return Array.from({ length: A.rows }, (_, k) => entry(A, k + 1, k + 1));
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
  if (!sameOrder(A, B)) return { equal: false, reason: 'ORDER_MISMATCH', left: orderOf(A), right: orderOf(B) };
  for (let i = 1; i <= A.rows; i++) {
    for (let j = 1; j <= A.cols; j++) {
      if (!ratEq(entry(A, i, j), entry(B, i, j))) return { equal: false, reason: 'ENTRY_MISMATCH', at: [i, j] };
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
  if (!sameOrder(A, B)) {
    return {
      ok: false, code: 'INCOMPATIBLE_ORDER', left: orderOf(A), right: orderOf(B),
      message: `${name} needs matrices of the same order; these are ${formatOrder(orderOf(A))} and ${formatOrder(orderOf(B))}`,
    };
  }
  return { ok: true, value: matrixFromRule(A.rows, A.cols, (i, j) => op(entry(A, i, j), entry(B, i, j))) };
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
  return matrixFromRule(A.rows, A.cols, (i, j) => qMul(kk, entry(A, i, j)));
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
  const rows = Array.from({ length: A.rows }, (_, i) => `(${row(A, i + 1).map(formatEntry).join(', ')})`);
  if (rows.length === 1) return `the single row ${rows[0]}`;
  return `rows ${rows.slice(0, -1).join(', ')} and ${rows[rows.length - 1]}`;
}

/** Compact bracket form, "[2 5; −1 0]", for alt text and ledgers. */
export const bracketForm = (A: Matrix): string =>
  `[${Array.from({ length: A.rows }, (_, i) => row(A, i + 1).map(formatEntry).join(' ')).join('; ')}]`;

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
  return { constant: toRational(constant, 'the constant'), terms: t };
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
  if (!Array.isArray(rows) || rows.length === 0) throw new MatrixError('EMPTY_ARRAY', 'a matrix needs at least one row');
  const cols = rows[0].length;
  if (cols === 0) throw new MatrixError('EMPTY_ARRAY', 'a matrix needs at least one column');
  rows.forEach((r, i) => {
    if (r.length !== cols) throw new MatrixError('RAGGED_ARRAY', `row ${i + 1} has ${r.length} entries but row 1 has ${cols}`);
  });
  return {
    kind: 'symbolic_matrix', rows: rows.length, cols,
    entries: rows.map((r) => r.map((v: SymbolicInput) => (isLinear(v) ? lin(v.constant, v.terms) : lin(v)))),
  };
}

/** A numeric matrix seen as a symbolic one. */
export const asSymbolic = (A: Matrix): SymbolicMatrix => ({
  kind: 'symbolic_matrix', rows: A.rows, cols: A.cols,
  entries: A.entries.map((r) => r.map((v) => ({ constant: v, terms: {} }))),
});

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
  if (!isPositiveInteger(m.rows) || !isPositiveInteger(m.cols)) e.push('the matrix has an invalid order');
  if (m.entries.length !== m.rows) e.push(`the matrix claims ${m.rows} rows but holds ${m.entries.length}`);
  m.entries.forEach((r, i) => { if (r.length !== m.cols) e.push(`row ${i + 1} is ragged`); });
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
