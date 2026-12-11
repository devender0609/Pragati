// v0.84.0-c12.23 checkpoint 131 — Stage A: RUNTIME VALIDITY, ORDERS, IMMUTABILITY, PROVENANCE AND EXACT
// ACCUMULATION, re-audited. Expected values come from an independent BigInt oracle written in this file (it
// never calls matrix.ts or exactRational.ts) or from hand derivation (commented beside each).
//
// The c12.22 defects these tests pin were REPRODUCED against the unmodified c12.22 code before any change:
// qa-results/c12_23-matrices/REPRODUCTION_c12_22_RUNTIME.json (script tools/class12/reproductions/c12_22MatrixRuntime.ts.txt).
/* eslint-disable no-sparse-arrays */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as M from '../matrix';
import { ExactRationalError, exact, rAdd, rSumOfProducts } from '../exactRational';
import { legacyApproximateRational } from '../coordinateGeometry';
import * as MAT from '../class12MatricesSections';
import * as PILOT from '../class12PilotSections';

const ROOT = path.resolve(__dirname, '../../..');
const MAX = Number.MAX_SAFE_INTEGER;
const BMAX = BigInt(MAX);
type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** The error a call raises: its class and code, or RETURNED. A plain TypeError counts as a defect. */
const outcome = (f: () => unknown): string => {
  try { f(); return 'RETURNED'; } catch (e) {
    if (e instanceof M.MatrixError) return e.code;
    if (e instanceof ExactRationalError) return `core:${e.code}`;
    return `UNTYPED:${(e as Error).name}`;
  }
};
const forge = (o: unknown) => o as M.Matrix;
const r = (n: number, d = 1) => ({ num: n, den: d });

// ---- the independent oracle (BigInt, written here) ----
type Q = readonly [bigint, bigint];
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const oq = (n: bigint, d: bigint): Q => { if (n === 0n) return [0n, 1n]; if (d < 0n) { n = -n; d = -d; } const k = g(n, d); return [n / k, d / k]; };
const osum = (terms: Array<[Q, Q]>): Q => terms.reduce<Q>((s, [a, b]) => oq(s[0] * a[1] * b[1] + a[0] * b[0] * s[1], s[1] * a[1] * b[1]), [0n, 1n]);
const fits = (x: Q) => x[0] <= BMAX && -x[0] <= BMAX && x[1] <= BMAX;
function mulberry32(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ===========================================================================
describe('c12.23 · R — the c12.22 defects were reproduced before they were corrected', () => {
  it('R1 · the archived reproduction shows the c12.22 behaviour the brief described', () => {
    const rep = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_23-matrices/REPRODUCTION_c12_22_RUNTIME.json'), 'utf8'));
    const by = Object.fromEntries((rep.results as J[]).map((x) => [x.case, x.outcome as string]));
    expect(by['outer array with a missing row: matrix([[1,2], <hole>, [5,6]])']).toMatch(/^RETURNED .*<undefined>/);
    expect(by['inner row with a missing entry: matrix([[1, <hole>, 3]])']).toMatch(/^RETURNED .*<undefined>/);
    expect(by['matrix([null])']).toMatch(/^THREW TypeError/);
    expect(by['non-array row: matrix([[1,2], "ab"])']).toMatch(/^THREW TypeError/);
    expect(by['add(forged: claims 1x1, holds 1x2, valid 1x1)']).toMatch(/^RETURNED/);
    expect(by['productOrder(NaN order, {rows:2, cols:3})']).toMatch(/^RETURNED/);
    expect(by['qAdd(approx, 0) then matrix([[result]])']).toMatch(/^RETURNED/);
    expect(by['zeroMatrix(2**31, 2**31) (separate process)']).toMatch(/PROCESS CRASHED/);
    expect(by['ordersWithEntryCount(2**53 + 2) (unsafe integer; separate process)']).toMatch(/DID NOT TERMINATE/);
  });
});

// ===========================================================================
describe('c12.23 · S — sparse and malformed input is refused with typed errors (brief §3)', () => {
  it('S1 · every row and every entry must be explicitly present; nothing is filled or invented', () => {
    expect(outcome(() => M.matrix([[1, 2], , [5, 6]] as unknown as number[][]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.matrix([[1, , 3]] as unknown as number[][]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.matrix([[1, 2, 3], [4, , 6]] as unknown as number[][]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.matrix([null] as unknown as number[][]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.matrix([undefined] as unknown as number[][]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.matrix([[1, undefined as unknown as number]]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.matrix([[null as unknown as number]]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.matrix([[1, 2], 'ab' as unknown as number[]]))).toBe('MALFORMED_MATRIX');
    expect(outcome(() => M.matrix([[1, 2], { length: 2 } as unknown as number[]]))).toBe('MALFORMED_MATRIX');
    expect(outcome(() => M.matrix([[1], []]))).toBe('RAGGED_ARRAY');
    expect(outcome(() => M.matrix([[]]))).toBe('EMPTY_ARRAY');
    expect(outcome(() => M.matrix([]))).toBe('EMPTY_ARRAY');
    expect(outcome(() => M.matrix(null as unknown as number[][]))).toBe('EMPTY_ARRAY');
    expect(outcome(() => M.matrix([[1, 2], [3]]))).toBe('RAGGED_ARRAY');
    expect(outcome(() => M.matrixFromRule(2, 2, () => undefined as unknown as number))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.symbolicMatrix([[1, , 3]] as unknown as number[][]))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.symbolicMatrix([null] as unknown as number[][]))).toBe('MISSING_ENTRY');
    // a fully present matrix is unaffected
    expect(M.bracketForm(M.matrix([[1, 0, 3]]))).toBe('[1 0 3]');
  });

  // hand-built objects that claim to be matrices: every one is refused by every public operation
  const GOOD = M.matrix([[1, 2], [3, 4]]);
  const APPROX = legacyApproximateRational(2.6, 1);
  const FORGED: Array<[string, M.Matrix, string]> = [
    ['null', forge(null), 'MALFORMED_MATRIX'],
    ['a number', forge(7), 'MALFORMED_MATRIX'],
    ['no kind', forge({ rows: 2, cols: 2, entries: GOOD.entries }), 'MALFORMED_MATRIX'],
    ['stated order differs from the array (claims 1 × 1, holds 1 × 2)', forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[r(1), r(9)]] }), 'RAGGED_ARRAY'],
    ['claims 3 rows, holds 2', forge({ kind: 'matrix', rows: 3, cols: 2, entries: [[r(1), r(2)], [r(3), r(4)]] }), 'MALFORMED_MATRIX'],
    ['ragged rows', forge({ kind: 'matrix', rows: 2, cols: 2, entries: [[r(1), r(2)], [r(3)]] }), 'RAGGED_ARRAY'],
    ['a hole in a row', forge({ kind: 'matrix', rows: 1, cols: 3, entries: [[r(1), , r(3)]] }), 'MISSING_ENTRY'],
    ['a hole in the rows', forge({ kind: 'matrix', rows: 2, cols: 1, entries: [, [r(1)]] }), 'MISSING_ENTRY'],
    ['a non-array row', forge({ kind: 'matrix', rows: 1, cols: 1, entries: ['x'] }), 'MALFORMED_MATRIX'],
    ['an unnormalized entry 2/4', forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[r(2, 4)]] }), 'MALFORMED_MATRIX'],
    ['a zero denominator', forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[r(1, 0)]] }), 'NON_EXACT_ENTRY'],
    ['an unsafe part', forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[r(2 ** 60)]] }), 'NON_EXACT_ENTRY'],
    ['a fractional dimension', forge({ kind: 'matrix', rows: 1.5, cols: 1, entries: [[r(1)]] }), 'INVALID_DIMENSION'],
    ['a NaN dimension', forge({ kind: 'matrix', rows: NaN, cols: 1, entries: [[r(1)]] }), 'INVALID_DIMENSION'],
    ['a symbolic matrix', M.symbolicMatrix([[M.lin(0, { x: 1 }), 2], [3, 4]]) as unknown as M.Matrix, 'SYMBOLIC_ENTRY'],
    ['a symbolic entry smuggled in', forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[M.lin(0, { x: 1 })]] }), 'SYMBOLIC_ENTRY'],
    ['a known approximate entry', forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[APPROX]] }), 'APPROXIMATE_ENTRY'],
  ];
  const OPS: Array<[string, (X: M.Matrix) => unknown]> = [
    ['entry', (X) => M.entry(X, 1, 1)], ['row', (X) => M.row(X, 1)], ['column', (X) => M.column(X, 1)],
    ['orderOf', (X) => M.orderOf(X)], ['entryCount', (X) => M.entryCount(X)], ['positionsOf', (X) => M.positionsOf(X, M.q(1))],
    ['classify', (X) => M.classify(X)], ['propertiesOf', (X) => M.propertiesOf(X)], ['diagonalEntries', (X) => M.diagonalEntries(X)],
    ['compareMatrices', (X) => M.compareMatrices(X, GOOD)], ['matricesEqual (right)', (X) => M.matricesEqual(GOOD, X)],
    ['add', (X) => M.add(X, GOOD)], ['tryAdd', (X) => M.tryAdd(GOOD, X)], ['subtract', (X) => M.subtract(X, GOOD)],
    ['scale', (X) => M.scale(2, X)], ['negate', (X) => M.negate(X)], ['describeRows', (X) => M.describeRows(X)], ['bracketForm', (X) => M.bracketForm(X)],
    ['asSymbolic', (X) => M.asSymbolic(X)],
    ['multiply', (X) => M.multiply(X, GOOD)], ['tryMultiply (right)', (X) => M.tryMultiply(GOOD, X)],
    ['productEntryTerms', (X) => M.productEntryTerms(X, GOOD, 1, 1)], ['productEntry', (X) => M.productEntry(GOOD, X, 1, 1)],
    ['transpose', (X) => M.transpose(X)], ['isSymmetric', (X) => M.isSymmetric(X)], ['isSkewSymmetric', (X) => M.isSkewSymmetric(X)],
    ['symmetricPart', (X) => M.symmetricPart(X)], ['skewSymmetricPart', (X) => M.skewSymmetricPart(X)],
    ['symmetricSkewDecomposition', (X) => M.symmetricSkewDecomposition(X)], ['verifySuppliedInverse', (X) => M.verifySuppliedInverse(X, GOOD)],
  ];
  it(`S2 · ${FORGED.length} malformed objects × ${OPS.length} public operations: each refused with the expected typed code (no plausible result, no TypeError)`, () => {
    const failures: string[] = [];
    for (const [what, X, want] of FORGED) for (const [op, f] of OPS) {
      const got = outcome(() => f(X));
      if (got !== want) failures.push(`${op}(${what}): ${got}, expected ${want}`);
    }
    expect(failures).toEqual([]);
  });

  it('S3 · the five error families stay distinct: malformed object, incompatible orders, symbolic input, known approximate input, unrepresentable exact result', () => {
    expect(outcome(() => M.add(forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[r(1), r(2)]] }), M.matrix([[1]])))).toBe('RAGGED_ARRAY');
    expect(outcome(() => M.add(M.matrix([[1, 2]]), M.matrix([[1]])))).toBe('INCOMPATIBLE_ORDER');
    expect(outcome(() => M.multiply(M.matrix([[1, 2]]), M.matrix([[1, 2]])))).toBe('INCOMPATIBLE_ORDER');
    expect(outcome(() => M.add(M.symbolicMatrix([[M.lin(0, { x: 1 })]]) as unknown as M.Matrix, M.matrix([[1]])))).toBe('SYMBOLIC_ENTRY');
    expect(outcome(() => M.matrix([[legacyApproximateRational(2.6, 1)]]))).toBe('APPROXIMATE_ENTRY');
    expect(outcome(() => M.multiply(M.matrix([[MAX]]), M.matrix([[MAX]])))).toBe('UNREPRESENTABLE_RESULT');
    // c12.19 compatibility, kept deliberately and documented: the c12.19 operations report overflow as NON_EXACT_ENTRY
    // with the message "an entry left the exactly representable range" (pinned by C1219 C3)
    expect(outcome(() => M.add(M.matrix([[MAX]]), M.matrix([[1]])))).toBe('NON_EXACT_ENTRY');
  });

  it('S4 · a structurally valid hand-built matrix is VALID but is not a constructor-built (immutable) matrix', () => {
    const built = M.matrix([[1, 2], [3, 4]]);
    const copy = forge({ kind: 'matrix', rows: 2, cols: 2, entries: [[r(1), r(2)], [r(3), r(4)]] });
    expect(M.isConstructedMatrix(built)).toBe(true);
    expect(M.isConstructedMatrix(copy)).toBe(false);
    expect(M.matricesEqual(built, copy)).toBe(true); // valid, so it can be used
    expect(M.isConstructedMatrix(M.transpose(copy))).toBe(true); // every RESULT is constructor-built
    // it is not immutable: a later change is seen by the next (full) validation, and refused if it makes the object malformed
    (copy.entries[0] as unknown as unknown[])[1] = undefined;
    expect(outcome(() => M.matricesEqual(built, copy))).toBe('MISSING_ENTRY');
    expect(M.isConstructedMatrix(copy)).toBe(false);
  });
});

// ===========================================================================
describe('c12.23 · O — orders and resource limits (brief §5)', () => {
  const BAD: Array<[string, unknown]> = [['zero', { rows: 0, cols: 2 }], ['negative', { rows: -1, cols: 2 }], ['fractional', { rows: 1.5, cols: 2 }],
    ['NaN', { rows: NaN, cols: 2 }], ['Infinity', { rows: Infinity, cols: 2 }], ['unsafe', { rows: 2 ** 60, cols: 2 }], ['a string', { rows: '2', cols: 2 }],
    ['missing fields', {}], ['null', null]];
  it('O1 · productOrder, sameOrder and formatOrder refuse every invalid order (c12.22 returned {rows: NaN …})', () => {
    for (const [what, o] of BAD) {
      expect(outcome(() => M.productOrder(o as M.Order, { rows: 2, cols: 3 })), what).toBe('INVALID_DIMENSION');
      expect(outcome(() => M.productOrder({ rows: 2, cols: 3 }, o as M.Order)), what).toBe('INVALID_DIMENSION');
      expect(outcome(() => M.sameOrder(o as M.Order, o as M.Order)), what).toBe('INVALID_DIMENSION');
      expect(outcome(() => M.formatOrder(o as M.Order)), what).toBe('INVALID_DIMENSION');
    }
    expect(M.productOrder({ rows: 2, cols: 3 }, { rows: 3, cols: 4 })).toEqual({ rows: 2, cols: 4 });
    expect(M.productOrder({ rows: 2, cols: 3 }, { rows: 2, cols: 3 })).toBeNull();
  });

  it('O2 · a valid but very large order is a RESOURCE_LIMIT of this implementation, refused before anything is allocated', () => {
    const t0 = Date.now();
    expect(outcome(() => M.zeroMatrix(2 ** 31, 2 ** 31))).toBe('RESOURCE_LIMIT'); // c12.22: the process crashed (heap)
    expect(outcome(() => M.matrixFromRule(M.MAX_MATRIX_DIMENSION + 1, 1, () => 0))).toBe('RESOURCE_LIMIT');
    expect(outcome(() => M.matrixFromRule(M.MAX_MATRIX_DIMENSION, M.MAX_MATRIX_DIMENSION, () => 0))).toBe('RETURNED'); // 64 · 64 = 4096 entries: the limit itself is supported
    expect(outcome(() => M.ordersWithEntryCount(2 ** 53 + 2))).toBe('INVALID_DIMENSION'); // c12.22: did not terminate
    expect(outcome(() => M.ordersWithEntryCount(5000))).toBe('RESOURCE_LIMIT');
    expect(Date.now() - t0).toBeLessThan(2000);
    // the distinction: 0 × 2 is not an order at all; 100 × 1 is a perfectly good order this implementation does not build
    expect(outcome(() => M.zeroMatrix(0, 2))).toBe('INVALID_DIMENSION');
    expect(outcome(() => M.zeroMatrix(100, 1))).toBe('RESOURCE_LIMIT');
    expect(M.ordersWithEntryCount(12).map((o) => `${o.rows}×${o.cols}`)).toEqual(['1×12', '2×6', '3×4', '4×3', '6×2', '12×1']);
    expect(M.MAX_MATRIX_DIMENSION * M.MAX_MATRIX_DIMENSION).toBe(M.MAX_MATRIX_ENTRIES);
    expect(M.orderOf(M.zeroMatrix(M.MAX_MATRIX_DIMENSION, 1))).toEqual({ rows: M.MAX_MATRIX_DIMENSION, cols: 1 });
  });
});

// ===========================================================================
describe('c12.23 · I — immutability (brief §6)', () => {
  it('I1 · constructor-built matrices are deeply frozen; inputs are copied; results never share the caller’s arrays', () => {
    'use strict';
    const raw = [[1, 2], [3, 4]]; const half = { num: 1, den: 2 };
    const A = M.matrix([[...raw[0]], [half, 4]]);
    raw[0][0] = 99; half.num = 7;
    expect(M.bracketForm(A)).toBe('[1 2; 1/2 4]');
    expect(Object.isFrozen(A) && Object.isFrozen(A.entries) && A.entries.every((x) => Object.isFrozen(x) && x.every((e) => Object.isFrozen(e)))).toBe(true);
    expect(() => { (A.entries[0] as unknown as number[]).push(0); }).toThrow(TypeError);
    expect(() => { (A.entries[0][0] as { num: number }).num = 5; }).toThrow(TypeError);
    expect(A.entries[1][0]).not.toBe(half);
    // every operation returns a new frozen, constructor-built matrix and leaves its operands unchanged
    const B = M.matrix([[0, 1], [1, 0]]); const snapA = JSON.stringify(A), snapB = JSON.stringify(B);
    for (const R of [M.add(A, B), M.scale(3, A), M.negate(A), M.multiply(A, B), M.transpose(A), M.symmetricPart(A), M.skewSymmetricPart(A)]) {
      expect(M.isConstructedMatrix(R) && Object.isFrozen(R.entries)).toBe(true);
      expect(R).not.toBe(A);
    }
    M.verifySuppliedInverse(A, B); M.classify(A); M.compareMatrices(A, B);
    expect([JSON.stringify(A), JSON.stringify(B)]).toEqual([snapA, snapB]);
    // row() and column() return fresh arrays; changing them does not reach the matrix
    const rw = M.row(A, 1); rw.push(M.q(9)); expect(M.bracketForm(A)).toBe('[1 2; 1/2 4]');
  });

  it('I2 · symbolic matrices (verified separately): symbolicMatrix, transposeSymbolic, asSymbolic and lin are frozen; transposeSymbolic checks its input', () => {
    const S = M.symbolicMatrix([[1, M.lin(0, { x: 1 })], [M.lin(3, { y: 2 }), 4]]);
    const T = M.transposeSymbolic(S);
    for (const X of [S, T, M.asSymbolic(M.matrix([[1, 2]]))]) {
      expect(Object.isFrozen(X) && Object.isFrozen(X.entries) && X.entries.every((rw) => Object.isFrozen(rw) && rw.every((e) => Object.isFrozen(e) && Object.isFrozen(e.terms)))).toBe(true);
    }
    expect(M.formatLinear(M.symbolicEntry(T, 2, 1))).toBe('x');
    expect(M.formatLinear(M.symbolicEntry(T, 1, 2))).toBe('2y + 3');
    expect(outcome(() => M.transposeSymbolic({ kind: 'symbolic_matrix', rows: 1, cols: 2, entries: [[M.lin(1)]] } as unknown as M.SymbolicMatrix))).toBe('RAGGED_ARRAY');
    expect(outcome(() => M.transposeSymbolic({ kind: 'symbolic_matrix', rows: 1, cols: 2, entries: [[M.lin(1), , ]] } as unknown as M.SymbolicMatrix))).toBe('MISSING_ENTRY');
    expect(outcome(() => M.transposeSymbolic(M.matrix([[1]]) as unknown as M.SymbolicMatrix))).toBe('MALFORMED_MATRIX');
  });
});

// ===========================================================================
describe('c12.23 · P — exact provenance at every matrix boundary (brief §7)', () => {
  const approx = () => legacyApproximateRational(2.6, 1);
  it('P1 · a known approximate value is refused by construction, rules, scalars, structural matrices, legacy wrappers, comparison and the core', () => {
    expect(outcome(() => M.matrix([[approx()]]))).toBe('APPROXIMATE_ENTRY');
    expect(outcome(() => M.matrixFromRule(1, 1, () => approx()))).toBe('APPROXIMATE_ENTRY');
    expect(outcome(() => M.scale(approx(), M.identityMatrix(2)))).toBe('APPROXIMATE_ENTRY');
    expect(outcome(() => M.lin(approx()))).toBe('APPROXIMATE_ENTRY');
    expect(outcome(() => M.positionsOf(M.identityMatrix(2), approx()))).toBe('APPROXIMATE_ENTRY');
    // the legacy wrappers (c12.22: qAdd(approx, 0) returned a fresh, unmarked value that matrix() then accepted)
    for (const f of [() => M.qAdd(approx(), M.q(0)), () => M.qSub(approx(), M.q(0)), () => M.qMul(approx(), M.q(1)), () => M.qDiv(approx(), M.q(1)), () => M.qNeg(approx())])
      expect(outcome(f)).toBe('APPROXIMATE_ENTRY');
    const forged = forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[approx()]] });
    for (const f of [() => M.add(forged, M.matrix([[0]])), () => M.classify(forged), () => M.matricesEqual(forged, forged), () => M.multiply(forged, M.matrix([[1]]))])
      expect(outcome(f)).toBe('APPROXIMATE_ENTRY');
    // the shared core itself
    expect(outcome(() => rSumOfProducts([[approx(), exact(1)]]))).toBe('core:APPROXIMATE_INPUT');
    expect(outcome(() => rAdd(approx(), exact(0)))).toBe('core:APPROXIMATE_INPUT');
  });

  it('P2 · LIMITATION, unchanged and stated: a field copy or JSON copy of an approximate value carries no record and is accepted', () => {
    const a = approx();
    expect(outcome(() => M.matrix([[{ num: a.num, den: a.den }]]))).toBe('RETURNED');
    expect(outcome(() => M.matrix([[JSON.parse(JSON.stringify(a))]]))).toBe('RETURNED');
    expect(outcome(() => M.q(a.num, a.den))).toBe('RETURNED');
  });

  it('P3 · every numerical matrix of the Chapter 3 lessons is constructor-built (controlled exact constructors only)', () => {
    const mats = [...Object.entries(MAT), ...Object.entries(PILOT)].filter(([, v]) => v && typeof v === 'object' && (v as J).kind === 'matrix');
    expect(mats.length).toBeGreaterThan(40);
    for (const [name, v] of mats) expect(M.isConstructedMatrix(v), name).toBe(true);
    for (const a of MAT.CLASS12_MATRICES_SECTIONS) for (const v of a.visuals as J[]) {
      if (v.type === 'matrix_product') expect(M.isConstructedMatrix(v.left) && M.isConstructedMatrix(v.right), v.id).toBe(true);
    }
  });
});

// ===========================================================================
describe('c12.23 · G — exact sum of products, against an independent oracle (brief §8)', () => {
  it('G1 · malformed and sparse term lists are refused', () => {
    expect(outcome(() => rSumOfProducts([, [exact(1), exact(1)]] as unknown as Array<[never, never]>))).toBe('core:MALFORMED_RATIONAL');
    expect(outcome(() => rSumOfProducts([[exact(1), ,]] as unknown as Array<[never, never]>))).toBe('core:MALFORMED_RATIONAL');
    expect(outcome(() => rSumOfProducts([[exact(1)]] as unknown as Array<[never, never]>))).toBe('core:MALFORMED_RATIONAL');
    expect(outcome(() => rSumOfProducts([[exact(1), exact(1), exact(1)]] as unknown as Array<[never, never]>))).toBe('core:MALFORMED_RATIONAL');
    expect(outcome(() => rSumOfProducts([[r(1, 0), exact(1)]]))).toBe('core:ZERO_DENOMINATOR');
    expect(outcome(() => rSumOfProducts([[r(0.5), exact(1)]]))).toBe('core:NOT_INTEGER');
    expect(outcome(() => rSumOfProducts([[r(2 ** 60), exact(1)]]))).toBe('core:UNSAFE_INTEGER');
    expect(outcome(() => rSumOfProducts('x' as unknown as []))).toBe('core:MALFORMED_RATIONAL');
  });

  it('G2 · the required counterexample and cancellation across several terms, with mixed and negative denominators', () => {
    expect(rSumOfProducts([[exact(MAX), exact(2)], [exact(MAX), exact(-2)]])).toEqual({ num: 0, den: 1 }); // [[M, M]]·[[2],[−2]]
    expect(M.multiply(M.matrix([[MAX, MAX]]), M.matrix([[2], [-2]])).entries[0][0]).toEqual({ num: 0, den: 1 });
    // M/3 · 3 + M/(−5) · 5 + (−M) · 1/(−1)… : hand: M − M + M − M = 0, five terms, negative denominators accepted by the core contract
    expect(rSumOfProducts([[r(MAX, 3), exact(3)], [r(MAX, -5), exact(5)], [exact(MAX), r(1, -1)], [exact(MAX), exact(2)], [exact(MAX), exact(-1)]])).toEqual({ num: 0, den: 1 });
    // 1/2 − 1/3 − 1/6 = 0 (mixed denominators); with a negative denominator written as {1, −3}
    expect(rSumOfProducts([[r(1, 2), exact(1)], [r(1, -3), exact(1)], [r(-1, 6), exact(1)]])).toEqual({ num: 0, den: 1 });
    expect(Object.is(rSumOfProducts([[exact(-1), exact(0)]]).num, -0)).toBe(false);
    // representable after cancellation although every partial sum overflows: M² + M(1 − M) = M
    expect(rSumOfProducts([[exact(MAX), exact(MAX)], [exact(MAX), exact(1 - MAX)]])).toEqual({ num: MAX, den: 1 });
    // genuinely unrepresentable: refused, never rounded
    expect(outcome(() => rSumOfProducts([[exact(MAX), exact(2)]]))).toBe('core:OUT_OF_SAFE_RANGE');
    expect(outcome(() => rSumOfProducts([[r(1, MAX), exact(1)], [r(1, MAX - 1), exact(1)]]))).toBe('core:OUT_OF_SAFE_RANGE'); // denominator M(M−1)
  });

  it('G3 · 500 generated sums (2–6 terms; numerators up to M; denominators ±1…±97 and up to M) agree with the oracle or are refused exactly when it exceeds the range', () => {
    const rnd = mulberry32(13123);
    let ok = 0, refused = 0;
    for (let t = 0; t < 500; t++) {
      const n = 2 + Math.floor(rnd() * 5);
      const part = () => { const big = rnd() < 0.12; const v = big ? Math.floor(rnd() * MAX) : Math.floor(rnd() * 200) - 100; return rnd() < 0.5 ? -v : v; };
      const den = () => { const big = rnd() < 0.05; const v = big ? 1 + Math.floor(rnd() * MAX) : 1 + Math.floor(rnd() * 97); return rnd() < 0.3 ? -v : v; };
      const terms = Array.from({ length: n }, () => [r(part(), den()), r(part(), den())] as [ReturnType<typeof r>, ReturnType<typeof r>]);
      const want = osum(terms.map(([a, b]) => [oq(BigInt(a.num), BigInt(a.den)), oq(BigInt(b.num), BigInt(b.den))] as [Q, Q]));
      if (fits(want)) { ok++; const got = rSumOfProducts(terms); expect([BigInt(got.num), BigInt(got.den)]).toEqual([want[0], want[1]]); }
      else { refused++; expect(outcome(() => rSumOfProducts(terms))).toBe('core:OUT_OF_SAFE_RANGE'); }
    }
    expect(ok).toBeGreaterThan(100); expect(refused).toBeGreaterThan(20);
  });
});

// ===========================================================================
describe('c12.23 · V — one validation per public call (brief §10)', () => {
  const S = () => forge({ kind: 'matrix', rows: 3, cols: 3, entries: [[r(1), r(2), r(3)], [r(4), r(5), r(6)], [r(7), r(8), r(9)]] });
  it('V1 · multiply validates each operand once: constructor-built by lookup, structural in full; c12.22 re-validated both for every entry', () => {
    const A = M.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
    const before = { ...M.__matrixValidationStats };
    const P1 = M.multiply(A, A);
    expect(M.__matrixValidationStats.fullChecks - before.fullChecks).toBe(0);
    const mid = { ...M.__matrixValidationStats };
    const P2 = M.multiply(S(), S());
    expect(M.__matrixValidationStats.fullChecks - mid.fullChecks).toBe(2); // c12.22: 2 + 2 × 9 = 20 full checks
    expect(M.matricesEqual(P1, P2)).toBe(true); // identical mathematical results
    expect(M.bracketForm(P1)).toBe('[30 36 42; 66 81 96; 102 126 150]'); // hand: row 1 · col 1 = 1 + 8 + 21
  });
  it('V2 · the public entry points still reject everything they rejected; the unchecked helpers are not exported', () => {
    const bad = forge({ kind: 'matrix', rows: 1, cols: 3, entries: [[r(1), , r(3)]] });
    for (const f of [() => M.multiply(bad, M.matrix([[1], [1], [1]])), () => M.tryMultiply(M.matrix([[1]]), bad), () => M.productEntry(bad, M.matrix([[1], [1], [1]]), 1, 1),
      () => M.productEntryTerms(bad, M.matrix([[1], [1], [1]]), 1, 1), () => M.verifySuppliedInverse(bad, bad), () => M.symmetricSkewDecomposition(bad)]) expect(outcome(f)).toBe('MISSING_ENTRY');
    for (const n of ['at', 'termsV', 'productEntryV', 'multiplyV', 'transposeV', 'compareValidated', 'isSymmetricV', 'symmetricPartV'])
      expect(n in M, n).toBe(false);
  });
});

// ===========================================================================
describe('c12.23 · M — multiplication, transpose, symmetry and inverse verification re-audited (brief §9, §11–§13, §15)', () => {
  it('M1 · the required fixture, entry by entry, by hand; one-based indices; invalid indices refused', () => {
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]), B = M.matrix([[7, 8], [9, 10], [11, 12]]);
    const HAND: Record<string, number> = { '1,1': 7 + 18 + 33, '1,2': 8 + 20 + 36, '2,1': 28 + 45 + 66, '2,2': 32 + 50 + 72 };
    for (const [ik, v] of Object.entries(HAND)) {
      const [i, k] = ik.split(',').map(Number);
      expect(M.productEntry(A, B, i, k)).toEqual(r(v));
      expect(M.productEntryTerms(A, B, i, k).map(([a, b]) => [a.num, b.num])).toEqual([1, 2, 3].map((j) => [M.entry(A, i, j).num, M.entry(B, j, k).num]));
    }
    expect(M.bracketForm(M.multiply(A, B))).toBe('[58 64; 139 154]');
    for (const [i, k] of [[0, 1], [3, 1], [1, 0], [1, 3], [1.5, 1], [NaN, 1]]) expect(outcome(() => M.productEntry(A, B, i, k)), `${i},${k}`).toBe('INVALID_INDEX');
    expect(outcome(() => M.productEntry(A, A, 1, 1))).toBe('INCOMPATIBLE_ORDER');
  });

  it('M2 · rectangular fractional products against the oracle; zero products; incompatible orders refused, not coerced', () => {
    const A = M.matrix([[M.q(1, 2), M.q(-2, 3), 0], [3, M.q(5, 7), M.q(-1, 4)]]); // 2 × 3
    const B = M.matrix([[M.q(2, 5), 1, 0, M.q(-3, 2)], [6, M.q(1, 9), -1, 2], [M.q(4, 3), 0, 8, M.q(1, 2)]]); // 3 × 4
    const AB = M.multiply(A, B);
    expect(M.orderOf(AB)).toEqual({ rows: 2, cols: 4 });
    for (let i = 1; i <= 2; i++) for (let k = 1; k <= 4; k++) {
      const want = osum([1, 2, 3].map((j) => { const a = M.entry(A, i, j), b = M.entry(B, j, k); return [oq(BigInt(a.num), BigInt(a.den)), oq(BigInt(b.num), BigInt(b.den))] as [Q, Q]; }));
      const got = M.entry(AB, i, k);
      expect([BigInt(got.num), BigInt(got.den)], `${i},${k}`).toEqual([want[0], want[1]]);
    }
    expect(M.classify(M.multiply(M.zeroMatrix(3, 2), M.matrix([[1, 2, 3], [4, 5, 6]]))).zero).toBe(true);
    expect(outcome(() => M.multiply(B, A))).toBe('INCOMPATIBLE_ORDER'); // 3 × 4 times 2 × 3
  });

  it('M3 · a mathematical identity is not refuted by a storage limit: (AB)C = A(BC) mathematically, but one grouping exceeds the safe range', () => {
    const A = M.matrix([[MAX]]), B = M.matrix([[MAX]]), C = M.matrix([[M.q(1, MAX)]]);
    expect(outcome(() => M.multiply(M.multiply(A, B), C))).toBe('UNREPRESENTABLE_RESULT'); // AB = M² is not storable
    expect(M.multiply(A, M.multiply(B, C)).entries[0][0]).toEqual(r(MAX)); // BC = 1, A(BC) = M
    // oracle: both groupings are the same number
    const ab = BMAX * BMAX; expect(ab / BMAX).toBe(BMAX);
  });

  it('M4 · transpose: order, interchange, double transpose, sums, scalars and (AB)′ = B′A′, with A′B′ undefined, of another order, or another value', () => {
    const A = M.matrix([[1, M.q(-2, 3), 4], [0, 5, M.q(1, 2)]]);
    expect(M.orderOf(M.transpose(A))).toEqual({ rows: 3, cols: 2 });
    for (let i = 1; i <= 2; i++) for (let j = 1; j <= 3; j++) expect(M.entry(M.transpose(A), j, i)).toEqual(M.entry(A, i, j));
    expect(M.matricesEqual(M.transpose(M.transpose(A)), A)).toBe(true);
    const B = M.matrix([[2, 1, 0], [M.q(1, 3), -1, 7]]);
    expect(M.matricesEqual(M.transpose(M.add(A, B)), M.add(M.transpose(A), M.transpose(B)))).toBe(true);
    expect(M.matricesEqual(M.transpose(M.scale(M.q(-5, 2), A)), M.scale(M.q(-5, 2), M.transpose(A)))).toBe(true);
    const C = M.matrix([[1], [2], [3]]); // A (2 × 3) · C (3 × 1)
    expect(M.matricesEqual(M.transpose(M.multiply(A, C)), M.multiply(M.transpose(C), M.transpose(A)))).toBe(true);
    expect(M.tryMultiply(M.transpose(A), M.transpose(C)).ok).toBe(false); // A′B′ undefined (3 × 2 · 1 × 3)
    const D = M.matrix([[1, 2, 3]]); const E = M.matrix([[4], [5], [6]]); // (DE)′ is 1 × 1; D′E′ is 3 × 3
    expect(M.orderOf(M.multiply(M.transpose(D), M.transpose(E)))).toEqual({ rows: 3, cols: 3 });
    const P = M.matrix([[1, 2], [3, 4]]), Q2 = M.matrix([[0, 1], [1, 1]]);
    expect(M.matricesEqual(M.transpose(M.multiply(P, Q2)), M.multiply(M.transpose(P), M.transpose(Q2)))).toBe(false); // another value
  });

  it('M5 · symmetric / skew-symmetric: square only; zero is both; diagonal; neither; fractions; the decomposition near the boundary', () => {
    expect(M.isSymmetric(M.matrix([[2, 0], [0, M.q(-1, 3)]])) && !M.isSkewSymmetric(M.matrix([[2, 0], [0, M.q(-1, 3)]]))).toBe(true); // diagonal, nonzero
    expect(M.isSymmetric(M.zeroMatrix(3, 3)) && M.isSkewSymmetric(M.zeroMatrix(3, 3))).toBe(true);
    expect(M.isSymmetric(M.zeroMatrix(2, 3)) || M.isSkewSymmetric(M.zeroMatrix(2, 3))).toBe(false);
    expect(M.isSkewSymmetric(M.matrix([[0, M.q(3, 4)], [M.q(-3, 4), 0]]))).toBe(true);
    // near the boundary: (M + (M − 2))/2 and (M − (M − 2))/2 — both parts representable although M + (M − 2) is not
    const A = M.matrix([[1, MAX], [MAX - 2, 1]]);
    const { symmetric: P, skewSymmetric: Q } = M.symmetricSkewDecomposition(A);
    expect([M.entry(P, 1, 2), M.entry(Q, 1, 2), M.entry(Q, 2, 1)]).toEqual([r(MAX - 1), r(1), r(-1)]);
    expect(M.isSymmetric(P) && M.isSkewSymmetric(Q) && M.matricesEqual(M.add(P, Q), A)).toBe(true);
    const S = M.matrix([[-MAX, MAX], [-MAX, MAX]]);
    expect(M.entry(M.skewSymmetricPart(S), 1, 2)).toEqual(r(MAX)); // (M − (−M))/2 = M
    // genuinely unrepresentable final component: ½(1/M + 1/(M − 1)) has denominator 2M(M − 1)/… — refused, not rounded
    const U = M.matrix([[0, M.q(1, MAX)], [M.q(1, MAX - 1), 0]]);
    expect(outcome(() => M.symmetricPart(U))).toBe('UNREPRESENTABLE_RESULT');
    expect(outcome(() => M.skewSymmetricPart(U))).toBe('UNREPRESENTABLE_RESULT');
    expect(outcome(() => M.symmetricSkewDecomposition(U))).toBe('UNREPRESENTABLE_RESULT');
  });

  it('M6 · verifySuppliedInverse: square, matching orders, both products against the identity of that order, exact; malformed refused; unrepresentable explicit', () => {
    expect(M.verifySuppliedInverse(M.matrix([[2, 1], [1, 1]]), M.matrix([[1, -1], [-1, 2]])).status).toBe('VERIFIED'); // [2−1, −2+2; 1−1, −1+2]
    expect(M.verifySuppliedInverse(M.matrix([[M.q(1, 2), 0], [0, 3]]), M.matrix([[2, 0], [0, M.q(1, 3)]])).status).toBe('VERIFIED');
    expect(M.verifySuppliedInverse(M.matrix([[1, 2, 3]]), M.matrix([[1, 2, 3]])).status).toBe('NOT_SQUARE');
    expect(M.verifySuppliedInverse(M.identityMatrix(2), M.identityMatrix(3)).status).toBe('ORDER_MISMATCH');
    const v = M.verifySuppliedInverse(M.matrix([[1, 1], [0, 1]]), M.matrix([[1, 1], [0, 1]]));
    expect(v.status === 'NOT_AN_INVERSE' && !v.abIsIdentity && !v.baIsIdentity).toBe(true);
    expect(outcome(() => M.verifySuppliedInverse(M.matrix([[MAX, 0], [0, 1]]), M.matrix([[MAX, 0], [0, 1]])))).toBe('UNREPRESENTABLE_RESULT');
    expect(outcome(() => M.verifySuppliedInverse(forge({ kind: 'matrix', rows: 2, cols: 2, entries: [[r(1), r(0)]] }), M.identityMatrix(2)))).toBe('MALFORMED_MATRIX');
    // over the rationals, AB = I and BA = I agree for square matrices (a field): 300 generated 2 × 2 pairs never disagree
    const rnd = mulberry32(9);
    for (let t = 0; t < 300; t++) {
      const m = () => M.matrix([[Math.floor(rnd() * 5) - 2, Math.floor(rnd() * 5) - 2], [Math.floor(rnd() * 5) - 2, Math.floor(rnd() * 5) - 2]]);
      const res = M.verifySuppliedInverse(m(), m());
      if (res.status === 'NOT_AN_INVERSE') expect(res.abIsIdentity).toBe(res.baIsIdentity);
    }
  });
});
