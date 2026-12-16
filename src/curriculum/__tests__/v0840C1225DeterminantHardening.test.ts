// v0.84.0-c12.25 checkpoint 133 — Stage A: determinant-domain hardening (brief §3–§15).
// Expected values come from TEST-LOCAL BigInt rationals (Leibniz sums, minor-based rank, direct matrix products), never
// from determinant.ts or exactRational.ts. Generated-input bounds and case counts are recorded in §R below and are
// emitted to qa-results/c12_25-determinants/ORACLE_COVERAGE.json when PRAGATI_EMIT_C12 is set. Nothing here claims
// exhaustive verification of all matrices or systems.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as D from '../determinant';
import * as M from '../matrix';
import { markApproximate } from '../exactProvenance';
import type { Rational } from '../exactRational';
import { cross } from '../class12DeterminantsSections';

// ---------------------------------------------------------------- test-local exact rationals (independent of production)
type F = [bigint, bigint];
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const f = (n: bigint, d = 1n): F => { if (d < 0n) { n = -n; d = -d; } const k = g(n, d) || 1n; return [n / k, d / k]; };
const fa = (x: F, y: F): F => f(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const fm = (x: F, y: F): F => f(x[0] * y[0], x[1] * y[1]);
const fz = (x: F) => x[0] === 0n;
const fneg = (x: F): F => [-x[0], x[1]];
const fromRat = (r: Rational): F => [BigInt(r.num), BigInt(r.den)];
const eqF = (x: F, y: F) => x[0] === y[0] && x[1] === y[1];
const eqR = (r: Rational, x: F) => BigInt(r.num) === x[0] && BigInt(r.den) === x[1];
type FM = F[][];
const toFM = (A: M.Matrix): FM => A.entries.map((r) => r.map(fromRat));
const del = (a: FM, r: number, c: number): FM => a.filter((_, i) => i !== r).map((row) => row.filter((_, j) => j !== c));
const perms = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
function leibniz(a: FM): F {
  if (a.length === 0) return [1n, 1n];
  let s: F = [0n, 1n];
  for (const p of perms([...Array(a.length).keys()])) {
    let inv = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) inv++;
    let t: F = [inv % 2 ? -1n : 1n, 1n]; p.forEach((pj, i) => { t = fm(t, a[i][pj]); }); s = fa(s, t);
  }
  return s;
}
const mulFM = (a: FM, b: FM): FM => a.map((r) => b[0].map((_, k) => r.reduce((s, x, j) => fa(s, fm(x, b[j][k])), [0n, 1n] as F)));
const cofFM = (a: FM): FM => a.map((r, i) => r.map((_, j) => { if (a.length === 1) return [1n, 1n] as F; const m = leibniz(del(a, i, j)); return (i + j) % 2 ? fneg(m) : m; }));
const trFM = (a: FM): FM => a[0].map((_, j) => a.map((r) => r[j]));
const isScalarI = (a: FM, d: F) => a.every((r, i) => r.every((x, j) => (i === j ? eqF(x, d) : fz(x))));
const isZeroFM = (a: FM) => a.every((r) => r.every(fz));
function rankOracle(a: FM): number {
  const m = a.length, n = a[0].length;
  const combos = (N: number, k: number): number[][] => (k === 0 ? [[]] : [...Array(N).keys()].flatMap((i) => combos(N, k - 1).filter((c) => c.every((x) => x > i)).map((c) => [i, ...c])));
  for (let k = Math.min(m, n); k > 0; k--) for (const rs of combos(m, k)) for (const cs of combos(n, k)) if (!fz(leibniz(rs.map((i) => cs.map((j) => a[i][j]))))) return k;
  return 0;
}
const SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const fitsF = (x: F) => (x[0] < 0n ? -x[0] : x[0]) <= SAFE && x[1] <= SAFE;
const code = (fn: () => unknown): string => {
  try { fn(); return 'OK'; } catch (e) { return e instanceof M.MatrixError ? e.code : `UNTYPED:${(e as Error)?.constructor?.name}:${(e as Error).message}`; }
};
/** a VALID but mutable structural matrix: plain objects, not built by matrix(), so never frozen */
const structural = (rows: number[][]) => ({ kind: 'matrix' as const, rows: rows.length, cols: rows[0].length, entries: rows.map((r) => r.map((n) => ({ num: n, den: 1 }))) }) as unknown as M.Matrix;
/** every object reachable from v */
function reachable(v: unknown, seen = new Set<object>()): Set<object> {
  if (typeof v === 'object' && v !== null && !seen.has(v)) { seen.add(v); for (const k of Object.keys(v)) reachable((v as Record<string, unknown>)[k], seen); }
  return seen;
}
const deepFrozen = (v: unknown): boolean => [...reachable(v)].every((o) => Object.isFrozen(o));

// ---------------------------------------------------------------- reproducible generator (documented bounds)
let seed = 20261211;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ri = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
const GEN = { entryNumerator: [-9, 9], entryDenominator: [1, 5], fractionalShare: 0.3, singularShare: 0.3, matrices: 450, systems: 450 } as const;
function genRows(n: number): (number | Rational)[][] {
  const rows: (number | Rational)[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => (rnd() < GEN.fractionalShare ? M.q(ri(-9, 9), ri(1, 5)) : ri(-9, 9))));
  if (n > 1 && rnd() < GEN.singularShare) { // force a dependent row: row n = k·row 1 (+ row 2 for order 3, sometimes)
    const toR = (x: number | Rational): Rational => (typeof x === 'number' ? M.q(x) : x);
    const k = ri(-3, 3), r1 = rows[0].map(toR), r2 = rows[1].map(toR);
    rows[n - 1] = r1.map((x, j) => (n === 3 && rnd() < 0.5 ? M.qAdd(M.qMul(x, M.q(k)), r2[j]) : M.qMul(x, M.q(k))));
  }
  return rows;
}
const MATS = Array.from({ length: GEN.matrices }, (_, k) => M.matrix(genRows((k % 3) + 1)));
const SYS = Array.from({ length: GEN.systems }, (_, k) => {
  const n = (k % 2) + 2, A = M.matrix(genRows(n));
  const mode = k % 3; // 0: random B; 1: B = A·X for an integer X (consistent); 2: B = 0
  const X = Array.from({ length: n }, () => ri(-4, 4));
  const b = mode === 0 ? Array.from({ length: n }, () => [ri(-9, 9)]) : mode === 1 ? toFM(A).map((r) => [M.q(Number(r.reduce((s, x, j) => fa(s, fm(x, [BigInt(X[j]), 1n])), [0n, 1n] as F)[0]), Number(r.reduce((s, x, j) => fa(s, fm(x, [BigInt(X[j]), 1n])), [0n, 1n] as F)[1]))]) : Array.from({ length: n }, () => [0]);
  return { A, B: M.matrix(b as never) };
});

const Mn = 2 ** 52, MB = 2n ** 52n;
const FIX = {
  A: M.matrix([[1, 0, 0], [0, Mn, Mn - 1], [0, Mn + 1, Mn]]),
  B: M.matrix([[1, 1, 0], [Mn, Mn, 1], [Mn, Mn - 1, Mn]]),
  C: M.matrix([[Mn, 0], [0, Mn]]),
  D: M.matrix([[Mn, 0, 0], [0, Mn, 0], [0, 0, Mn]]),
};
const COUNTS: Record<string, number> = {};
const tally = (k: string, n = 1) => { COUNTS[k] = (COUNTS[k] ?? 0) + n; };

// =====================================================================================================================
describe('c12.25 · V — runtime validation of every public entry point (brief §4)', () => {
  const ok2 = M.matrix([[1, 2], [3, 4]]), col2 = M.matrix([[1], [1]]);
  const q = (n: number, d = 1) => ({ num: n, den: d });
  const S = (rows: unknown[][]) => ({ kind: 'matrix', rows: rows.length, cols: (rows[0] as unknown[]).length, entries: rows });
  const BAD: Record<string, [unknown, string[]]> = {
    null: [null, ['MALFORMED_MATRIX']], string: ['A', ['MALFORMED_MATRIX']], array: [[[1, 2], [3, 4]], ['MALFORMED_MATRIX']],
    missingRow: [{ kind: 'matrix', rows: 2, cols: 2, entries: [[q(1), q(2)]] }, ['MALFORMED_MATRIX']],
    sparseRow: [{ kind: 'matrix', rows: 2, cols: 2, entries: [[q(1), q(2)], undefined] }, ['MISSING_ENTRY']],
    // eslint-disable-next-line no-sparse-arrays
    sparseEntry: [S([[q(1), , ] as unknown[], [q(1), q(2)]]), ['MISSING_ENTRY']],
    nullEntry: [S([[q(1), null], [q(1), q(2)]]), ['MISSING_ENTRY']],
    ragged: [{ kind: 'matrix', rows: 2, cols: 2, entries: [[q(1), q(2)], [q(1)]] }, ['RAGGED_ARRAY']],
    badDimension: [{ kind: 'matrix', rows: 2.5, cols: 2, entries: [[q(1), q(2)], [q(1), q(2)]] }, ['INVALID_DIMENSION']],
    zeroDimension: [{ kind: 'matrix', rows: 0, cols: 0, entries: [] }, ['INVALID_DIMENSION']],
    zeroDenominator: [S([[q(1, 0), q(2)], [q(1), q(2)]]), ['NON_EXACT_ENTRY']],
    unnormalized: [S([[q(2, 4), q(2)], [q(1), q(2)]]), ['MALFORMED_MATRIX']],
    fractionalNumerator: [S([[q(1.5), q(2)], [q(1), q(2)]]), ['NON_EXACT_ENTRY']],
    nanEntry: [S([[q(NaN), q(2)], [q(1), q(2)]]), ['NON_EXACT_ENTRY']],
    unsafeEntry: [S([[q(2 ** 60), q(2)], [q(1), q(2)]]), ['NON_EXACT_ENTRY']],
    numberEntry: [S([[1, 2], [3, 4]]), ['NON_EXACT_ENTRY']],
    symbolicMatrix: [{ kind: 'symbolic_matrix', rows: 2, cols: 2, entries: [] }, ['SYMBOLIC_ENTRY']],
    symbolicEntry: [S([[{ terms: [] }, q(2)], [q(1), q(2)]]), ['SYMBOLIC_ENTRY']],
    approximate: [S([[markApproximate({ num: 1, den: 3 }), q(2)], [q(1), q(2)]]), ['APPROXIMATE_ENTRY']],
    nonSquare: [M.matrix([[1, 2, 3], [4, 5, 6]]), ['NOT_SQUARE']],
    order4: [M.matrix([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]), ['UNSUPPORTED_ORDER']],
  };
  const FNS: Record<string, (A: never) => unknown> = {
    determinant: D.determinant, determinantFacts: D.determinantFacts, isSingular: D.isSingular,
    expansion: (A) => D.expansion(A, { kind: 'row', index: 1 }), submatrixDeleting: (A) => D.submatrixDeleting(A, 1, 1),
    minor: (A) => D.minor(A, 1, 1), cofactor: (A) => D.cofactor(A, 1, 1), cofactorMatrix: D.cofactorMatrix, adjugate: D.adjugate,
    tryInverse: D.tryInverse, inverse: D.inverse, classifySystem: (A) => D.classifySystem(A, col2), solveByInverse: (A) => D.solveByInverse(A, col2),
    'classifySystem(B)': (B) => D.classifySystem(ok2, B), 'solveByInverse(B)': (B) => D.solveByInverse(ok2, B),
  };
  it('V1 · 15 call shapes × 21 malformed inputs: every refusal is a documented, typed MatrixError — never an incidental exception', () => {
    const untyped: string[] = [];
    for (const [fn, call] of Object.entries(FNS)) for (const [k, [v, allowed]] of Object.entries(BAD)) {
      const c = code(() => call(v as never)); tally('validationCases');
      // the B-side calls see a square matrix where a column is expected: INCOMPATIBLE_ORDER is also correct there
      const ok = allowed.includes(c) || (fn.endsWith('(B)') && ['NOT_SQUARE', 'UNSUPPORTED_ORDER'].some((x) => allowed.includes(x)) && c === 'INCOMPATIBLE_ORDER');
      if (!ok) untyped.push(`${fn} × ${k}: ${c}`);
    }
    expect(untyped).toEqual([]);
  });
  it('V2 · invalid indices and expansion selectors → INVALID_INDEX; incompatible right-hand sides → INCOMPATIBLE_ORDER', () => {
    for (const s of [undefined, null, 'row', 7, { kind: 'diagonal', index: 1 }, { kind: 'row', index: 0 }, { kind: 'row', index: 1.5 },
      { kind: 'column', index: 3 }, { kind: 'row', index: '1' }, { kind: 'row', index: NaN }, { kind: 'row' }]) {
      expect(code(() => D.expansion(ok2, s as never))).toBe('INVALID_INDEX'); tally('selectorCases');
    }
    for (const fn of [D.minor, D.cofactor, D.submatrixDeleting]) for (const [i, j] of [[0, 1], [1, 0], [3, 1], [1, 3], [1.5, 1], [NaN, 1], ['1', 1], [-1, 1]]) {
      expect(code(() => fn(ok2, i as never, j as never))).toBe('INVALID_INDEX'); tally('indexCases');
    }
    for (const B of [M.matrix([[1], [2], [3]]), M.matrix([[1, 2], [3, 4]]), M.matrix([[1, 2]]), M.matrix([[1]])]) {
      expect(code(() => D.classifySystem(ok2, B))).toBe('INCOMPATIBLE_ORDER');
      expect(code(() => D.solveByInverse(ok2, B))).toBe('INCOMPATIBLE_ORDER'); tally('rhsCases', 2);
    }
    // orders outside each operation's documented scope
    const one = M.matrix([[5]]);
    for (const fn of [(A: M.Matrix) => D.expansion(A, { kind: 'row', index: 1 }), (A: M.Matrix) => D.minor(A, 1, 1), (A: M.Matrix) => D.cofactorMatrix(A),
      (A: M.Matrix) => D.classifySystem(A, M.matrix([[1]])), (A: M.Matrix) => D.solveByInverse(A, M.matrix([[1]]))]) expect(code(() => fn(one))).toBe('UNSUPPORTED_ORDER');
    for (const fn of [D.determinant, D.adjugate, D.tryInverse]) expect(code(() => fn(one))).toBe('OK');
  });
  it('V3 · malformed triangle vertices → typed errors; floats and marked approximations refused', () => {
    // eslint-disable-next-line no-sparse-arrays
    const cases: [unknown[], string][] = [[[[0], [1, 0], [0, 1]], 'MALFORMED_MATRIX'], [[[, 1], [1, 0], [0, 1]], 'MALFORMED_MATRIX'],
      [[[undefined, 1], [1, 0], [0, 1]], 'MISSING_ENTRY'], [[[null, 1], [1, 0], [0, 1]], 'MISSING_ENTRY'], [[[0.5, 1], [1, 0], [0, 1]], 'NON_EXACT_ENTRY'],
      [[[markApproximate({ num: 1, den: 2 }), 1], [1, 0], [0, 1]], 'APPROXIMATE_ENTRY'], [[['a', 1], [1, 0], [0, 1]], 'NON_EXACT_ENTRY'],
      [[null, [1, 0], [0, 1]], 'MALFORMED_MATRIX'], [[[0, 1, 2], [1, 0], [0, 1]], 'MALFORMED_MATRIX'], [[{ 0: 1, 1: 2, length: 2 }, [1, 0], [0, 1]], 'MALFORMED_MATRIX'],
      [[[Infinity, 0], [1, 0], [0, 1]], 'NON_EXACT_ENTRY']];
    for (const [pts, c] of cases) for (const fn of [D.triangleArea, D.triangleFacts]) { expect(code(() => fn(pts[0] as never, pts[1] as never, pts[2] as never))).toBe(c); tally('triangleMalformedCases'); }
  });
  it('V4 · a field copy of a marked approximate value is accepted — the documented provenance limitation, not universal exact provenance', () => {
    const marked = markApproximate({ num: 1, den: 3 });
    expect(code(() => D.determinant(S([[marked, q(0)], [q(0), q(1)]]) as never))).toBe('APPROXIMATE_ENTRY');
    expect(code(() => D.determinant(S([[{ ...marked }, q(0)], [q(0), q(1)]]) as never))).toBe('OK');
  });
});

describe('c12.25 · I — returned evidence owns its values (brief §5)', () => {
  it('I1 · reproduced c12.24 defect: changing a caller entry after expansion() must not change the recorded entry', () => {
    const A = structural([[2, 1], [3, 4]]);
    const e = D.expansion(A, { kind: 'row', index: 1 });
    const snap = JSON.stringify(e);
    (A.entries[0][0] as { num: number }).num = 99; // the caller mutates its own, unfrozen entry
    expect(JSON.stringify(e)).toBe(snap);
    expect(e.terms[0].entry).toEqual(M.q(2));
    expect(e.terms[0].entry).not.toBe(A.entries[0][0]);
    expect(Object.isFrozen(A.entries[0][0])).toBe(false); // no caller-owned object frozen as a side effect
    expect(deepFrozen(e)).toBe(true);
  });
  it('I2 · no returned structure of any operation reaches a caller-owned object; every result is deep-frozen', () => {
    const A = structural([[2, -1, 3], [1, 4, -2], [0, 0, 5]]), B = structural([[1], [2], [3]]);
    const callerObjects = reachable(A); reachable(B, callerObjects);
    const results: [string, unknown][] = [
      ['determinantFacts', D.determinantFacts(A)], ['expansion', D.expansion(A, { kind: 'column', index: 2 })],
      ['submatrixDeleting', D.submatrixDeleting(A, 2, 3)], ['cofactorMatrix', D.cofactorMatrix(A)], ['adjugate', D.adjugate(A)],
      ['tryInverse', D.tryInverse(A)], ['classifySystem', D.classifySystem(A, B)], ['solveByInverse', D.solveByInverse(A, B)],
      ['triangleFacts', D.triangleFacts([0, 0], [4, 0], [0, 3])],
      ['classify NONE', D.classifySystem(structural([[1, 0, 0], [0, 0, 0], [0, 0, 0]]), structural([[1], [1], [0]]))],
      ['classify INFINITE', D.classifySystem(structural([[1, 0, 0], [0, 0, 0], [0, 0, 0]]), structural([[1], [0], [0]]))],
    ];
    for (const [name, r] of results) {
      const shared = [...reachable(r)].filter((o) => callerObjects.has(o));
      expect(shared, name).toEqual([]); expect(deepFrozen(r), name).toBe(true); tally('immutabilityCases');
    }
    for (const o of callerObjects) expect(Object.isFrozen(o)).toBe(false);
  });
});

describe('c12.25 · X — fixtures A–D at the representation boundary (brief §6, §10)', () => {
  it('X1 · Fixture A: |A| = 1 although intermediates are about 2¹⁰⁴; every displayed output of the model is checked independently', () => {
    const a = toFM(FIX.A);
    expect(leibniz(a)).toEqual([1n, 1n]);
    expect(D.determinant(FIX.A)).toEqual(M.q(1));
    expect(D.determinantFacts(FIX.A)).toEqual({ sign: 1, singular: false, value: M.q(1) });
    // the minor M₁₁ = M² − (M² − 1) = 1 fits although M·M does not
    expect(D.minor(FIX.A, 1, 1)).toEqual(M.q(1));
    expect(D.expansion(FIX.A, { kind: 'row', index: 1 }).value).toEqual(M.q(1));
    const inv = D.inverse(FIX.A);
    expect(isScalarI(mulFM(a, toFM(inv)), [1n, 1n]) && isScalarI(mulFM(toFM(inv), a), [1n, 1n])).toBe(true);
  });
  it('X2 · Fixture B: |B| = 1; row-1 minors, adj B and B⁻¹ are refused as UNREPRESENTABLE — B is never called singular', () => {
    const b = toFM(FIX.B);
    expect(leibniz(b)).toEqual([1n, 1n]);
    expect(D.determinant(FIX.B)).toEqual(M.q(1));
    expect(D.isSingular(FIX.B)).toBe(false);
    expect(code(() => D.minor(FIX.B, 1, 1))).toBe('UNREPRESENTABLE_RESULT'); // M² − M(M − 1)… = M² + … independently:
    expect(fitsF(leibniz(del(b, 0, 0)))).toBe(false);
    expect(code(() => D.expansion(FIX.B, { kind: 'row', index: 1 }))).toBe('UNREPRESENTABLE_RESULT');
    expect(code(() => D.adjugate(FIX.B))).toBe('UNREPRESENTABLE_RESULT');
    const t = D.tryInverse(FIX.B);
    expect(t.status).toBe('UNREPRESENTABLE');
    expect(code(() => D.inverse(FIX.B))).toBe('UNREPRESENTABLE_RESULT');
    expect(trFM(cofFM(b)).some((r) => r.some((x) => !fitsF(x)))).toBe(true); // independently: adj B (= B⁻¹ here) does not fit
  });
  it('X3 · Fixture C: |diag(M, M)| = M² cannot be stored, but the inverse diag(1/M, 1/M) can', () => {
    expect(D.determinantFacts(FIX.C)).toEqual({ sign: 1, singular: false, value: null });
    expect(code(() => D.determinant(FIX.C))).toBe('UNREPRESENTABLE_RESULT');
    expect(D.inverse(FIX.C)).toEqual(M.matrix([[M.q(1, Mn), 0], [0, M.q(1, Mn)]]));
    expect(D.adjugate(FIX.C)).toEqual(M.matrix([[Mn, 0], [0, Mn]])); // order 2: adj entries are entries, and fit
  });
  it('X4 · Fixture D: |A| = M³ and the nonzero adjugate entries M² cannot be stored; the inverse diag(1/M, 1/M, 1/M) can', () => {
    expect(D.determinantFacts(FIX.D)).toEqual({ sign: 1, singular: false, value: null });
    expect(code(() => D.adjugate(FIX.D))).toBe('UNREPRESENTABLE_RESULT');
    expect(code(() => D.cofactor(FIX.D, 1, 1))).toBe('UNREPRESENTABLE_RESULT');
    expect(D.cofactor(FIX.D, 1, 2)).toEqual(M.q(0)); // a zero cofactor is storable and is returned
    expect(D.inverse(FIX.D)).toEqual(M.matrix([[M.q(1, Mn), 0, 0], [0, M.q(1, Mn), 0], [0, 0, M.q(1, Mn)]]));
    // the internal identity A adj A = |A| I holds although neither side is storable (checked independently)
    const d = toFM(FIX.D);
    expect(isScalarI(mulFM(d, trFM(cofFM(d))), [MB * MB * MB, 1n])).toBe(true);
  });
  it('X5 · large cancellation: [[M, M−1], [M+1, M]] has |A| = 1 and a storable inverse, though M·M is not storable', () => {
    const A = M.matrix([[Mn, Mn - 1], [Mn + 1, Mn]]);
    expect(D.determinant(A)).toEqual(M.q(1));
    expect(D.inverse(A)).toEqual(M.matrix([[Mn, 1 - Mn], [-Mn - 1, Mn]]));
  });
});

describe('c12.25 · E — displayed intermediate arithmetic (brief §7)', () => {
  it('E1 · cross() shows both diagonal products, exactly: |3 2; 4 5| = 3 · 5 − 2 · 4 = 15 − 8 = 7', () => {
    expect(cross(M.matrix([[3, 2], [4, 5]]))).toBe('3 · 5 − 2 · 4 = 15 − 8 = 7');
    expect(cross(M.matrix([[-2, 5], [1, -3]]))).toBe('(−2) · (−3) − 5 · 1 = 6 − 5 = 1');
    expect(cross(M.matrix([[1, 3], [2, 4]]))).toBe('1 · 4 − 3 · 2 = 4 − 6 = −2');
    expect(cross(M.matrix([[M.q(1, 2), 3], [M.q(1, 3), 4]]))).toBe('(1/2) · 4 − 3 · (1/3) = 2 − 1 = 1');
    expect(cross(M.matrix([[3, -1], [6, -2]]))).toBe('3 · (−2) − (−1) · 6 = −6 − (−6) = 0');
  });
  it('E2 · a representable determinant does not make its displayed products representable: the display is refused, not rounded', () => {
    const A = M.matrix([[Mn, Mn - 1], [Mn + 1, Mn]]); // |A| = 1, products M² and M² − 1
    expect(D.determinant(A)).toEqual(M.q(1));
    expect(() => cross(A)).toThrow(/safe|range/i);
  });
});

describe('c12.25 · T — area and collinearity, decided separately (brief §8)', () => {
  it('T1 · reproduced c12.24 defect: P(0,0), Q(2⁵²,0), R(0,2⁵²) — area 2¹⁰³ cannot be stored, the points are certainly not collinear', () => {
    const r = D.triangleFacts([0, 0], [Mn, 0], [0, Mn]);
    expect(r).toEqual({ signedDeterminant: null, orientation: 1, area: null, collinear: false, distinctVertices: true });
    expect(code(() => D.triangleArea([0, 0], [Mn, 0], [0, Mn]))).toBe('UNREPRESENTABLE_RESULT'); // established contract, documented
  });
  it('T2 · Δ unstorable but ½|Δ| storable: the area is returned, Δ is null', () => {
    const r = D.triangleFacts([0, 0], [2 ** 27, 0], [0, 2 ** 26 + 1]); // Δ = 2²⁷(2²⁶ + 1) > 2⁵³ − 1, area = 2²⁶(2²⁶ + 1)
    expect(r.signedDeterminant).toBeNull();
    expect(eqR(r.area!, [2n ** 26n * (2n ** 26n + 1n), 1n])).toBe(true);
    expect(D.triangleArea([0, 0], [2 ** 27, 0], [0, 2 ** 26 + 1]).area).toEqual(r.area);
  });
  it('T3 · orientation, duplicates, distinct collinear points, rational and negative coordinates (independent ½|Δ|)', () => {
    const oracle = (P: number[][]) => { const d = leibniz(P.map(([x, y]) => [[BigInt(x), 1n], [BigInt(y), 1n], [1n, 1n]] as F[])); return { d, area: f((d[0] < 0n ? -d[0] : d[0]), 2n * d[1]) }; };
    const T = [[0, 0], [4, 0], [0, 3]];
    const a = D.triangleFacts(T[0] as never, T[1] as never, T[2] as never), b = D.triangleFacts(T[0] as never, T[2] as never, T[1] as never);
    expect(a.orientation).toBe(1); expect(b.orientation).toBe(-1); expect(a.area).toEqual(b.area); expect(eqR(a.area!, oracle(T).area)).toBe(true);
    expect(D.triangleFacts([1, 1], [1, 1], [5, 7])).toMatchObject({ collinear: true, distinctVertices: false, area: M.q(0) });
    expect(D.triangleFacts([2, 2], [2, 2], [2, 2])).toMatchObject({ collinear: true, distinctVertices: false });
    expect(D.triangleFacts([1, 2], [3, 6], [-2, -4])).toMatchObject({ collinear: true, distinctVertices: true, orientation: 0 });
    expect(D.triangleFacts([-3, -1], [-1, -5], [2, 4]).area).toEqual(M.q(15)); // ½|−3(−5−4) −1·… | checked below
    expect(eqR(D.triangleFacts([-3, -1], [-1, -5], [2, 4]).area!, oracle([[-3, -1], [-1, -5], [2, 4]]).area)).toBe(true);
    const r = D.triangleFacts([M.q(1, 2), M.q(-1, 3)], [M.q(3, 2), 0], [0, M.q(2, 3)]);
    const dd = leibniz([[[1n, 2n], [-1n, 3n], [1n, 1n]], [[3n, 2n], [0n, 1n], [1n, 1n]], [[0n, 1n], [2n, 3n], [1n, 1n]]]);
    expect(eqR(r.signedDeterminant!, dd)).toBe(true);
    // large exact collinear points: (0,0), (M, M), (−M, −M) — collinear and distinct, decided exactly
    expect(D.triangleFacts([0, 0], [Mn, Mn], [-Mn, -Mn])).toMatchObject({ collinear: true, distinctVertices: true, area: M.q(0) });
    // the drawing renderer's float positions are separate from these exact values (see DeterminantFigures.tsx, drawing only)
  });
  it('T4 · generated triangles: area = ½|Δ| and collinear ⇔ Δ = 0, against the Leibniz oracle', () => {
    for (let k = 0; k < 150; k++) {
      const P = Array.from({ length: 3 }, () => [ri(-20, 20), ri(-20, 20)]);
      if (k % 5 === 0) P[2] = [2 * P[1][0] - P[0][0], 2 * P[1][1] - P[0][1]]; // collinear by construction
      const r = D.triangleFacts(P[0] as never, P[1] as never, P[2] as never);
      const d = leibniz(P.map(([x, y]) => [[BigInt(x), 1n], [BigInt(y), 1n], [1n, 1n]] as F[]));
      expect(eqR(r.signedDeterminant!, d)).toBe(true); expect(r.collinear).toBe(fz(d));
      expect(eqR(r.area!, f(d[0] < 0n ? -d[0] : d[0], 2n * d[1]))).toBe(true); tally('triangleOracleCases');
    }
  });
});

describe('c12.25 · G — minors, cofactors, adjugate and inverse against independent oracles (brief §9, §10)', () => {
  it('G1 · generated matrices: minors, cofactor signs, adj = (cofactor matrix)′, A·adj A = adj A·A = |A| I, inverse both ways', () => {
    for (const A of MATS) {
      const a = toFM(A), n = a.length, d = leibniz(a);
      expect(eqR(D.determinant(A), d)).toBe(true);
      expect(D.isSingular(A)).toBe(fz(d));
      const adj = trFM(cofFM(a));
      expect(toFM(D.adjugate(A))).toEqual(adj);
      expect(isScalarI(mulFM(a, adj), d) && isScalarI(mulFM(adj, a), d)).toBe(true);
      if (n >= 2) {
        expect(toFM(D.cofactorMatrix(A))).toEqual(cofFM(a));
        for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) {
          expect(toFM(D.submatrixDeleting(A, i, j))).toEqual(del(a, i - 1, j - 1));
          const m = leibniz(del(a, i - 1, j - 1));
          expect(eqR(D.minor(A, i, j), m)).toBe(true);
          expect(eqR(D.cofactor(A, i, j), (i + j) % 2 ? fneg(m) : m)).toBe(true); tally('minorCofactorCases');
        }
        for (const kind of ['row', 'column'] as const) for (let k = 1; k <= n; k++) expect(eqR(D.expansion(A, { kind, index: k }).value, d)).toBe(true);
      } else {
        expect(toFM(D.adjugate(A))).toEqual([[[1n, 1n]]]); // order 1: adj [a] = [1] (empty-minor convention, internal)
      }
      const snap = JSON.stringify(A);
      const t = D.tryInverse(A);
      if (fz(d)) { expect(t.status).toBe('SINGULAR'); expect(code(() => D.inverse(A))).toBe('SINGULAR_MATRIX'); tally('singularCases'); }
      else {
        expect(t.status).toBe('INVERSE');
        const x = toFM((t as { inverse: M.Matrix }).inverse);
        expect(isScalarI(mulFM(a, x), [1n, 1n]) && isScalarI(mulFM(x, a), [1n, 1n])).toBe(true); tally('inverseCases');
      }
      expect(JSON.stringify(A)).toBe(snap); // operands unchanged
      tally('generatedMatrices');
    }
  });
});

describe('c12.25 · C — consistency classification and independently verified witnesses (brief §11–§13)', () => {
  /** independent judgement of a returned classification and its evidence */
  function judge(A: M.Matrix, B: M.Matrix, r: D.ConsistencyResult) {
    const a = toFM(A), b = toFM(B), n = a.length;
    const rA = rankOracle(a), rAB = rankOracle(a.map((row, i) => [...row, b[i][0]]));
    const expected = rA < rAB ? 'NONE' : rA === n ? 'UNIQUE' : 'INFINITE';
    expect(r.kind).toBe(expected);
    expect(r.determinantZero).toBe(fz(leibniz(a)));
    if (r.determinantZero) expect(r.adjointProductZero).toBe(isZeroFM(mulFM(trFM(cofFM(a)), b)));
    expect(r.witnessRepresentation).toBe(r.witnessStorable ? 'STORED' : 'EXISTS_NOT_STORABLE');
    if (r.kind === 'UNIQUE') { expect(r.freeUnknowns).toBe(0); if (r.solution) expect(mulFM(a, toFM(r.solution))).toEqual(b); }
    if (r.kind === 'NONE') {
      expect(r.freeUnknowns).toBeNull();
      if (!r.adjointProductZero) expect(r.decidedBy).toBe('ADJOINT_PRODUCT_NONZERO');
      if (r.contradiction) {
        const lam = [r.contradiction.multipliers.map(fromRat)];
        expect(isZeroFM(mulFM(lam, a))).toBe(true);
        const c = mulFM(lam, b)[0][0];
        expect(fz(c)).toBe(false); expect(eqR(r.contradiction.constant, c)).toBe(true);
      }
    }
    if (r.kind === 'INFINITE') {
      expect(r.freeUnknowns).toBe(n - rA);
      if (r.solution) expect(mulFM(a, toFM(r.solution))).toEqual(b);
      if (r.direction) { const N = toFM(r.direction); expect(isZeroFM(N)).toBe(false); expect(isZeroFM(mulFM(a, N))).toBe(true); }
    }
    return expected;
  }
  it('C1 · generated systems (orders 2–3, fractional, forced-singular, consistent-by-construction, homogeneous) against rank oracles', () => {
    for (const { A, B } of SYS) { tally(`system_${judge(A, B, D.classifySystem(A, B))}`); tally('generatedSystems'); }
    expect(COUNTS.system_NONE ?? 0).toBeGreaterThan(5); expect(COUNTS.system_INFINITE ?? 0).toBeGreaterThan(5); expect(COUNTS.system_UNIQUE ?? 0).toBeGreaterThan(50);
  });
  it('C2 · all-zero coefficients: B = O gives INFINITE with every unknown free; B ≠ O gives NONE', () => {
    const Z3 = M.matrix([[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
    const r0 = D.classifySystem(Z3, M.matrix([[0], [0], [0]]));
    expect(judge(Z3, M.matrix([[0], [0], [0]]), r0)).toBe('INFINITE'); expect(r0.freeUnknowns).toBe(3);
    expect(judge(Z3, M.matrix([[0], [2], [0]]), D.classifySystem(Z3, M.matrix([[0], [2], [0]])))).toBe('NONE');
  });
  it('C3 · dependent equations: proportional constants → INFINITE; non-proportional constants → NONE', () => {
    const A = M.matrix([[1, 2], [2, 4]]);
    expect(judge(A, M.matrix([[3], [6]]), D.classifySystem(A, M.matrix([[3], [6]])))).toBe('INFINITE');
    expect(judge(A, M.matrix([[3], [7]]), D.classifySystem(A, M.matrix([[3], [7]])))).toBe('NONE');
    const F = M.matrix([[M.q(1, 2), M.q(1, 3)], [M.q(3, 2), 1]]); // row 2 = 3 × row 1
    expect(judge(F, M.matrix([[M.q(5, 6)], [M.q(5, 2)]]), D.classifySystem(F, M.matrix([[M.q(5, 6)], [M.q(5, 2)]])))).toBe('INFINITE');
    expect(judge(F, M.matrix([[M.q(5, 6)], [M.q(5, 3)]]), D.classifySystem(F, M.matrix([[M.q(5, 6)], [M.q(5, 3)]])))).toBe('NONE');
  });
  it('C4 · pivot row exchanges are needed and handled (zero in the leading position)', () => {
    const A = M.matrix([[0, 1, 2], [0, 2, 4], [1, 0, 1]]);
    expect(judge(A, M.matrix([[1], [2], [3]]), D.classifySystem(A, M.matrix([[1], [2], [3]])))).toBe('INFINITE');
    expect(judge(A, M.matrix([[1], [3], [3]]), D.classifySystem(A, M.matrix([[1], [3], [3]])))).toBe('NONE');
    const U = M.matrix([[0, 1], [1, 0]]);
    expect(judge(U, M.matrix([[4], [5]]), D.classifySystem(U, M.matrix([[4], [5]])))).toBe('UNIQUE');
  });
  it('C5 · mandatory DET-06 counterexamples: A = diag(1,0,0), |A| = 0 and (adj A)B = O for both; B₁ → NONE, B₂ → INFINITE', () => {
    const A = M.matrix([[1, 0, 0], [0, 0, 0], [0, 0, 0]]);
    const B1 = M.matrix([[1], [1], [0]]), B2 = M.matrix([[1], [0], [0]]);
    expect(isZeroFM(mulFM(trFM(cofFM(toFM(A))), toFM(B1)))).toBe(true);
    expect(isZeroFM(mulFM(trFM(cofFM(toFM(A))), toFM(B2)))).toBe(true);
    const r1 = D.classifySystem(A, B1), r2 = D.classifySystem(A, B2);
    expect(judge(A, B1, r1)).toBe('NONE'); expect(r1.adjointProductZero).toBe(true); expect(r1.decidedBy).toBe('ELIMINATION');
    expect(judge(A, B2, r2)).toBe('INFINITE'); expect(r2.adjointProductZero).toBe(true);
    expect(r2.freeUnknowns).toBe(2); // y and z are free: the single returned direction does NOT describe every solution
  });
  it('C6 · singular, inconsistent, adjugate product nonzero → decided by the adjugate test', () => {
    const A = M.matrix([[1, 2], [2, 4]]), B = M.matrix([[1], [3]]);
    const r = D.classifySystem(A, B);
    expect(judge(A, B, r)).toBe('NONE'); expect(r.adjointProductZero).toBe(false); expect(r.decidedBy).toBe('ADJOINT_PRODUCT_NONZERO');
  });
  it('C7 · a contradiction that combines several original equations (λ has at least two nonzero multipliers)', () => {
    const A = M.matrix([[1, 1, 1], [1, 2, 3], [2, 3, 4]]), B = M.matrix([[1], [2], [4]]); // eq3 − eq1 − eq2: 0 = 1
    const r = D.classifySystem(A, B);
    expect(judge(A, B, r)).toBe('NONE');
    expect(r.contradiction!.multipliers.filter((x) => x.num !== 0).length).toBeGreaterThanOrEqual(2);
  });
  it('C8 · consistent singular with a nontrivial direction (two nonzero components); one free unknown → the direction describes all solutions', () => {
    const A = M.matrix([[1, 1, 1], [1, 2, 3], [2, 3, 4]]), B = M.matrix([[1], [2], [3]]);
    const r = D.classifySystem(A, B);
    expect(judge(A, B, r)).toBe('INFINITE'); expect(r.freeUnknowns).toBe(1);
    expect(r.direction!.entries.filter((e) => e[0].num !== 0).length).toBeGreaterThanOrEqual(2);
  });
  it('C9 · a witness that exists but cannot be stored keeps the exact classification: EXISTS_NOT_STORABLE is not invalidity', () => {
    const A = M.matrix([[1, 0], [0, M.q(1, Mn)]]), B = M.matrix([[1], [Mn]]); // X = (1, M²)
    const r = D.classifySystem(A, B);
    expect(r).toMatchObject({ kind: 'UNIQUE', solution: null, witnessStorable: false, witnessRepresentation: 'EXISTS_NOT_STORABLE', freeUnknowns: 0 });
    expect(D.solveByInverse(A, B)).toEqual({ status: 'UNREPRESENTABLE_SOLUTION' });
  });
});

describe('c12.25 · K — inverse-method solving (brief §14)', () => {
  it('K1 · Fixture B with B = first column: X = (1, 0, 0) is returned exactly with a null inverse display — never inconsistent or singular', () => {
    const B = M.matrix([[1], [Mn], [Mn]]);
    const r = D.solveByInverse(FIX.B, B);
    expect(r.status).toBe('SOLVED');
    if (r.status !== 'SOLVED') return;
    expect(r.inverse).toBeNull(); expect(r.checked).toBe(true);
    expect(r.solution).toEqual(M.matrix([[1], [0], [0]]));
    expect(mulFM(toFM(FIX.B), toFM(r.solution))).toEqual(toFM(B)); // independent AX = B
    expect(D.classifySystem(FIX.B, B)).toMatchObject({ kind: 'UNIQUE', witnessRepresentation: 'STORED' });
  });
  it('K2 · generated nonsingular systems: X = A⁻¹B exactly, AX = B independently, inverse shown when storable; singular → SINGULAR', () => {
    for (const { A, B } of SYS) {
      const a = toFM(A), d = leibniz(a), r = D.solveByInverse(A, B);
      if (fz(d)) { expect(r.status).toBe('SINGULAR'); continue; }
      expect(r.status).toBe('SOLVED');
      if (r.status !== 'SOLVED') continue;
      expect(mulFM(a, toFM(r.solution))).toEqual(toFM(B));
      expect(r.inverse).not.toBeNull();
      expect(mulFM(toFM(r.inverse!), toFM(B))).toEqual(toFM(r.solution)); // X = A⁻¹B: multiplication on the correct side
      tally('inverseMethodCases');
    }
  });
});

describe('c12.25 · R — oracle coverage record (brief §15)', () => {
  it('R1 · records the actual generated bounds, case counts and checked properties', () => {
    const record = {
      checkpoint: '133', generatedInputs: GEN, seed: 20261211, counts: COUNTS,
      propertiesChecked: ['determinant = Leibniz sum', 'expansion along every row and column = Leibniz sum', 'minor = det of the deleted submatrix',
        'cofactor sign (−1)^(i+j)', 'adj = transpose of the cofactor matrix', 'A adj A = adj A A = |A| I', 'inverse two-sided identity',
        'singular iff Leibniz sum = 0', 'classification = rank comparison (test-only oracle)', 'UNIQUE: AX = B', 'NONE: λ′A = O, λ′B ≠ 0, constant = λ′B',
        'INFINITE: AX₀ = B, AN = O, N ≠ O, freeUnknowns = n − rank A', 'triangle: area = ½|Δ|, collinear iff Δ = 0, orientation sign', 'returned evidence shares no caller object and is deep-frozen'],
      fixtures: ['A', 'B', 'C', 'D', 'large cancellation [[M, M−1], [M+1, M]]', 'big triangle (0,0),(M,0),(0,M)', 'Δ unstorable, area storable', 'unstorable UNIQUE witness'],
      notExhaustive: 'generated cases sample bounded integers and small fractions; this is not a proof over all matrices or systems',
    };
    expect(COUNTS.generatedMatrices).toBe(GEN.matrices);
    expect(COUNTS.generatedSystems).toBe(GEN.systems);
    if (process.env.PRAGATI_EMIT_C12) {
      const out = path.join(process.cwd(), 'qa-results/c12_25-determinants/ORACLE_COVERAGE.json');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, `${JSON.stringify(record, null, 1)}\n`);
    }
  });
});
