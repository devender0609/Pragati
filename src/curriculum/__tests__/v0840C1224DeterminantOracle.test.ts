// v0.84.0-c12.24 checkpoint 132 — Stage A: the determinant domain against INDEPENDENT oracles (brief §8–§15, §24–§25).
// Expected values never come from determinant.ts: they come from test-local BigInt rationals below (Leibniz permutation
// sums, Laplace expansion along every row and column, fraction-free Bareiss, and for systems a minor-based rank test
// plus independently checked certificates). Rank appears ONLY here, as a test oracle; it is not product code.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as D from '../determinant';
import * as M from '../matrix';
import { markApproximate } from '../exactProvenance';
import type { Rational } from '../exactRational';

// ---------------------------------------------------------------- test-local exact rationals
type F = [bigint, bigint];
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const f = (n: bigint, d = 1n): F => { if (d < 0n) { n = -n; d = -d; } const k = g(n, d) || 1n; return [n / k, d / k]; };
const fa = (x: F, y: F): F => f(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const fs_ = (x: F, y: F): F => f(x[0] * y[1] - y[0] * x[1], x[1] * y[1]);
const fm = (x: F, y: F): F => f(x[0] * y[0], x[1] * y[1]);
const fd = (x: F, y: F): F => f(x[0] * y[1], x[1] * y[0]);
const fz = (x: F) => x[0] === 0n;
const fromRat = (r: Rational): F => [BigInt(r.num), BigInt(r.den)];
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
function laplace(a: FM, line: 'row' | 'col', k: number): F {
  if (a.length === 1) return a[0][0];
  let s: F = [0n, 1n];
  for (let t = 0; t < a.length; t++) { const [i, j] = line === 'row' ? [k, t] : [t, k]; const m = leibniz(del(a, i, j)); s = fa(s, fm(a[i][j], (i + j) % 2 ? f(-m[0], m[1]) : m)); }
  return s;
}
function bareiss(a0: FM): F { // scale to integers, then fraction-free elimination
  const n = a0.length; let L = 1n; for (const r of a0) for (const x of r) L = (L * x[1]) / g(L, x[1]);
  const a = a0.map((r) => r.map((x) => (x[0] * L) / x[1])); let prev = 1n, s = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === 0n) { const p = a.findIndex((row, i) => i > k && row[k] !== 0n); if (p < 0) return [0n, 1n]; [a[k], a[p]] = [a[p], a[k]]; s = -s; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
    prev = a[k][k];
  }
  return f(s * a[n - 1][n - 1], L ** BigInt(n));
}
const mulFM = (a: FM, b: FM): FM => a.map((r) => b[0].map((_, k) => r.reduce((s, x, j) => fa(s, fm(x, b[j][k])), [0n, 1n] as F)));
const cofFM = (a: FM): FM => a.map((r, i) => r.map((_, j) => { if (a.length === 1) return [1n, 1n] as F; const m = leibniz(del(a, i, j)); return (i + j) % 2 ? f(-m[0], m[1]) : m; }));
const trFM = (a: FM): FM => a[0].map((_, j) => a.map((r) => r[j]));
const isScalarI = (a: FM, d: F) => a.every((r, i) => r.every((x, j) => (i === j ? x[0] === d[0] && x[1] === d[1] : fz(x))));
/** test-only rank by minors (largest k with a nonzero k × k minor) */
function rankOracle(a: FM): number {
  const m = a.length, n = a[0].length;
  const combos = (N: number, k: number): number[][] => (k === 0 ? [[]] : [...Array(N).keys()].flatMap((i) => combos(N, k - 1).filter((c) => c.every((x) => x > i)).map((c) => [i, ...c])));
  for (let k = Math.min(m, n); k > 0; k--) for (const rs of combos(m, k)) for (const cs of combos(n, k)) if (!fz(leibniz(rs.map((i) => cs.map((j) => a[i][j]))))) return k;
  return 0;
}
const code = (fn: () => unknown): string => { try { fn(); return 'OK'; } catch (e) { return (e as { code?: string }).code ?? `UNCODED:${(e as Error).message}`; } };

// ---------------------------------------------------------------- reproducible generator (documented bounds)
let seed = 20261210;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ri = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
/** entries: numerator in [−12, 12], denominator in [1, 6] (25% fractional); 15% of matrices are forced singular */
function genMatrix(n: number): M.Matrix {
  const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => (rnd() < 0.25 ? M.q(ri(-12, 12), ri(1, 6)) : ri(-12, 12))));
  if (n > 1 && rnd() < 0.15) rows[n - 1] = rows[0].map((x) => (typeof x === 'number' ? 2 * x : M.qMul(x as Rational, M.q(2)))) as typeof rows[0]; // row n = 2 × row 1
  return M.matrix(rows);
}
const GENERATED = 600;
const MATS = Array.from({ length: GENERATED }, (_, k) => genMatrix((k % 3) + 1));

const Mbig = 2 ** 52, MB = 2n ** 52n;

describe('c12.24 · A — authorization-aware export boundaries (brief §6)', () => {
  it('A1 · determinant.ts exports exactly the authorized capabilities, and nothing in src/curriculum exports rank, general solvers or arbitrary-order engines', () => {
    // Lifecycle-aware (c12.25, checkpoint 133, C12-Q17): triangleFacts added — area and collinearity reported separately,
    // because a collinearity verdict must not depend on whether a nonzero area can be stored. No rank or solver export.
    expect(Object.keys(D).sort()).toEqual(['DETERMINANT_MAX_ORDER', 'adjugate', 'classifySystem', 'cofactor', 'cofactorMatrix', 'determinant',
      'determinantFacts', 'expansion', 'inverse', 'isSingular', 'minor', 'solveByInverse', 'submatrixDeleting', 'triangleArea', 'triangleFacts', 'tryInverse']);
    expect(D.DETERMINANT_MAX_ORDER).toBe(3);
    const dir = path.join(process.cwd(), 'src/curriculum');
    const offenders: string[] = [];
    for (const file of fs.readdirSync(dir).filter((x) => /\.tsx?$/.test(x))) {
      const src = fs.readFileSync(path.join(dir, file), 'utf8');
      for (const m of src.matchAll(/export\s+(?:const|function|class|let)\s+([A-Za-z0-9_]+)/g)) {
        const n = m[1].toLowerCase();
        if (/rank|gauss|rowreduce|echelon|linsolve|solvelinear|solvesystem|lu(decomp|factor)|nullspace|determinantn|charpoly|eigen|symbolicdet|polynomialdet/.test(n)) offenders.push(`${file}:${m[1]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
  it('A2 · the matrix module itself still exports no determinant, adjugate or inverse computation (C1219 C5 stays in force)', () => {
    for (const n of Object.keys(M)) expect(/determinant|adjugate|^inverse$|cofactor|^minor$/i.test(n), n).toBe(false);
  });
  it('A3 · the BigInt arithmetic is private: no export of determinant.ts is a bigint or hands one out', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/curriculum/determinant.ts'), 'utf8');
    expect(src).not.toMatch(/export\s+(type\s+)?BigQ|export\s+(const|function)\s+(bq|fromR|detQ|adjQ|cofQ)\b/);
    const A = M.matrix([[2, 1], [7, 4]]);
    const walk = (v: unknown): void => { expect(typeof v).not.toBe('bigint'); if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    for (const r of [D.determinantFacts(A), D.expansion(A, { kind: 'row', index: 1 }), D.tryInverse(A), D.classifySystem(A, M.matrix([[1], [2]])), D.solveByInverse(A, M.matrix([[1], [2]])), D.triangleArea([0, 0], [4, 0], [0, 3])]) walk(r);
  });
});

describe('c12.24 · V — input validation (brief §9)', () => {
  const forge = (o: object) => o as unknown as M.Matrix;
  it('V1 · non-square, unsupported orders, sparse, malformed, unsafe, symbolic and known-approximate inputs are refused with typed errors', () => {
    expect(code(() => D.determinant(M.matrix([[1, 2, 3], [4, 5, 6]])))).toBe('NOT_SQUARE');
    expect(code(() => D.determinant(M.identityMatrix(4)))).toBe('UNSUPPORTED_ORDER');
    expect(code(() => D.inverse(M.identityMatrix(4)))).toBe('UNSUPPORTED_ORDER');
    expect(code(() => D.classifySystem(M.matrix([[1]]), M.matrix([[1]])))).toBe('UNSUPPORTED_ORDER'); // systems: order 2–3
    expect(code(() => D.minor(M.matrix([[5]]), 1, 1))).toBe('UNSUPPORTED_ORDER'); // no zero-order student matrix
    // eslint-disable-next-line no-sparse-arrays
    expect(code(() => D.determinant(forge({ kind: 'matrix', rows: 2, cols: 2, entries: [[M.q(1), , ], [M.q(1), M.q(2)]] })))).toBe('MISSING_ENTRY');
    expect(code(() => D.determinant(forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[{ num: 2, den: 4 }]] })))).toBe('MALFORMED_MATRIX'); // unnormalized
    expect(code(() => D.determinant(forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[{ num: 1, den: 0 }]] })))).toBe('NON_EXACT_ENTRY');
    expect(code(() => D.determinant(forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[{ num: 2 ** 60, den: 1 }]] })))).toBe('NON_EXACT_ENTRY');
    expect(code(() => D.determinant(M.symbolicMatrix([[M.lin(0, { x: 1 })]]) as unknown as M.Matrix))).toBe('SYMBOLIC_ENTRY');
    const approx = markApproximate({ num: 1, den: 3 });
    expect(code(() => D.determinant(forge({ kind: 'matrix', rows: 1, cols: 1, entries: [[approx]] })))).toBe('APPROXIMATE_ENTRY');
    expect(code(() => D.triangleArea([approx as Rational, 0], [1, 0], [0, 1]))).toBe('APPROXIMATE_ENTRY');
    expect(code(() => D.triangleArea([0.5, 0], [1, 0], [0, 1]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => D.minor(M.matrix([[1, 2], [3, 4]]), 3, 1))).toBe('INVALID_INDEX');
    expect(code(() => D.cofactor(M.matrix([[1, 2], [3, 4]]), 0, 1))).toBe('INVALID_INDEX');
    expect(code(() => D.classifySystem(M.matrix([[1, 2], [3, 4]]), M.matrix([[1, 2]])))).toBe('INCOMPATIBLE_ORDER');
    expect(code(() => D.expansion(M.matrix([[1, 2], [3, 4]]), { kind: 'row', index: 3 }))).toBe('INVALID_INDEX');
  });
  it('V2 · operands are never mutated, and results are frozen constructor-built matrices', () => {
    const A = M.matrix([[2, -1, 0], [1, 3, M.q(1, 2)], [0, 4, 5]]);
    const before = JSON.stringify(A);
    const inv = D.inverse(A); D.adjugate(A); D.cofactorMatrix(A); D.expansion(A, { kind: 'column', index: 2 });
    expect(JSON.stringify(A)).toBe(before);
    expect(M.isConstructedMatrix(inv) && Object.isFrozen(inv.entries[0])).toBe(true);
  });
});

describe('c12.24 · O — determinants, expansions, minors, cofactors, adjugates, inverses against oracles (brief §10–§15)', () => {
  it(`O1 · ${GENERATED} generated matrices (orders 1–3): |A| equals Leibniz, Bareiss and Laplace along every row and column`, () => {
    let singular = 0;
    for (const A of MATS) {
      const a = toFM(A), L = leibniz(a);
      expect(eqR(D.determinant(A), L)).toBe(true);
      expect(bareiss(a)).toEqual(L);
      for (let k = 0; k < a.length; k++) { expect(laplace(a, 'row', k)).toEqual(L); expect(laplace(a, 'col', k)).toEqual(L); }
      expect(D.isSingular(A)).toBe(fz(L)); if (fz(L)) singular++;
    }
    expect(singular).toBeGreaterThan(40); // the generator really produces singular cases
  });
  it('O2 · displayed expansions: correct line, deleted row and column, surviving entries, alternating signs, minors, signed terms and total — for every line', () => {
    let lines = 0;
    for (const A of MATS.filter((x) => x.rows > 1)) {
      const a = toFM(A), L = leibniz(a);
      for (const kind of ['row', 'column'] as const) for (let k = 1; k <= A.rows; k++) {
        const e = D.expansion(A, { kind, index: k }); lines++;
        expect(eqR(e.value, L)).toBe(true);
        e.terms.forEach((t, s) => {
          const [i, j] = kind === 'row' ? [k, s + 1] : [s + 1, k];
          expect(t.at).toEqual([i, j]);
          expect(t.sign).toBe((i + j) % 2 === 0 ? 1 : -1);
          expect(toFM(t.submatrix)).toEqual(del(a, i - 1, j - 1));
          const m = leibniz(del(a, i - 1, j - 1));
          expect(eqR(t.minor, m)).toBe(true);
          expect(eqR(t.cofactor, (i + j) % 2 ? f(-m[0], m[1]) : m)).toBe(true);
          expect(eqR(t.term, fm(a[i - 1][j - 1], fromRat(t.cofactor)))).toBe(true);
        });
      }
    }
    expect(lines).toBeGreaterThan(1500);
  });
  it('O3 · minors, cofactors (checkerboard), cofactor matrix, and adj A = (cofactor matrix)′ — not the untransposed cofactor matrix', () => {
    for (const A of MATS.filter((x) => x.rows > 1)) {
      const a = toFM(A), C = cofFM(a);
      for (let i = 1; i <= A.rows; i++) for (let j = 1; j <= A.cols; j++) {
        expect(eqR(D.minor(A, i, j), leibniz(del(a, i - 1, j - 1)))).toBe(true);
        expect(eqR(D.cofactor(A, i, j), C[i - 1][j - 1])).toBe(true);
      }
      expect(toFM(D.cofactorMatrix(A))).toEqual(C);
      expect(toFM(D.adjugate(A))).toEqual(trFM(C));
    }
    const N = M.matrix([[1, 2], [3, 4]]); // a case where the two differ: cofactors [[4,−3],[−2,1]], adjoint [[4,−2],[−3,1]]
    expect(M.bracketForm(D.cofactorMatrix(N))).toBe('[4 −3; −2 1]');
    expect(M.bracketForm(D.adjugate(N))).toBe('[4 −2; −3 1]');
    expect(M.bracketForm(D.adjugate(M.matrix([[7]])))).toBe('[1]'); // empty-minor convention, internal only
  });
  it('O4 · A(adj A) = (adj A)A = |A| I for every generated matrix (oracle products)', () => {
    for (const A of MATS) {
      const a = toFM(A), adj = toFM(D.adjugate(A)), L = leibniz(a);
      expect(isScalarI(mulFM(a, adj), L)).toBe(true);
      expect(isScalarI(mulFM(adj, a), L)).toBe(true);
    }
  });
  it('O5 · inverses: SINGULAR exactly when the oracle determinant is 0; otherwise AA⁻¹ = A⁻¹A = I by oracle multiplication', () => {
    let inv = 0;
    for (const A of MATS) {
      const a = toFM(A), L = leibniz(a), r = D.tryInverse(A);
      if (fz(L)) { expect(r.status).toBe('SINGULAR'); expect(code(() => D.inverse(A))).toBe('SINGULAR_MATRIX'); continue; }
      expect(r.status).toBe('INVERSE'); if (r.status !== 'INVERSE') continue; inv++;
      const X = toFM(r.inverse), I = isScalarI;
      expect(I(mulFM(a, X), [1n, 1n]) && I(mulFM(X, a), [1n, 1n])).toBe(true);
      expect(X).toEqual(cofFM(a).map((_, i) => cofFM(a).map((row) => fd(row[i], L)))); // adj A / |A|, entry by entry
      expect(M.verifySuppliedInverse(A, r.inverse).status).toBe('VERIFIED');
    }
    expect(inv).toBeGreaterThan(400);
  });
  it('O6 · hand-derived cases: orders 1–3, zero, negative and fractional determinants', () => {
    expect(D.determinant(M.matrix([[-7]]))).toEqual(M.q(-7));
    expect(D.determinant(M.matrix([[2, 4], [-1, 2]]))).toEqual(M.q(8));            // 4 + 4
    expect(D.determinant(M.matrix([[1, 2], [3, 4]]))).toEqual(M.q(-2));           // 4 − 6: negative stays negative
    expect(D.determinant(M.matrix([[M.q(1, 2), 1], [M.q(1, 3), 2]]))).toEqual(M.q(2, 3)); // 1 − 1/3
    expect(D.determinant(M.matrix([[1, 2, 4], [-1, 3, 0], [4, 1, 0]]))).toEqual(M.q(-52)); // col 3: 4·(−1 − 12)
    expect(D.determinant(M.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))).toEqual(M.q(0));
    expect(D.determinantFacts(M.matrix([[1, 2], [2, 4]]))).toMatchObject({ sign: 0, singular: true });
  });
});

describe('c12.24 · F — arithmetic boundary fixtures A–D (brief §8)', () => {
  const FA = M.matrix([[1, 0, 0], [0, Mbig, Mbig - 1], [0, Mbig + 1, Mbig]]);
  const FB = M.matrix([[1, 1, 0], [Mbig, Mbig, 1], [Mbig, Mbig - 1, Mbig]]);
  it('F1 · fixture A: temporary products overflow, |A| = 1 is returned; minors and inverse are storable and verified', () => {
    expect(D.determinant(FA)).toEqual(M.q(1));
    expect(leibniz(toFM(FA))).toEqual([1n, 1n]);
    const r = D.tryInverse(FA); expect(r.status).toBe('INVERSE');
    if (r.status === 'INVERSE') expect(isScalarI(mulFM(toFM(FA), toFM(r.inverse)), [1n, 1n])).toBe(true);
  });
  it('F2 · fixture B: row-1 minors M² − M + 1 and M² − M are not storable; |B| = 1 is; B is NOT singular, its adjoint and inverse are refused as representation limits', () => {
    expect(D.determinant(FB)).toEqual(M.q(1));
    expect(D.isSingular(FB)).toBe(false);
    expect(code(() => D.expansion(FB, { kind: 'row', index: 1 }))).toBe('UNREPRESENTABLE_RESULT'); // the displayed minors
    expect(D.expansion(FB, { kind: 'column', index: 3 }).value).toEqual(M.q(1));                   // an alternative line works
    expect(code(() => D.minor(FB, 1, 1))).toBe('UNREPRESENTABLE_RESULT');
    expect(leibniz(del(toFM(FB), 0, 0))).toEqual([MB * MB - MB + 1n, 1n]);
    expect(code(() => D.adjugate(FB))).toBe('UNREPRESENTABLE_RESULT');
    expect(D.tryInverse(FB)).toEqual({ status: 'UNREPRESENTABLE', position: [1, 1] });
    expect(code(() => D.inverse(FB))).toBe('UNREPRESENTABLE_RESULT'); // never SINGULAR_MATRIX
  });
  it('F3 · fixture C: |diag(M, M)| = M² cannot be stored, yet the inverse diag(1/M, 1/M) is computed and verified', () => {
    const C = M.matrix([[Mbig, 0], [0, Mbig]]);
    expect(code(() => D.determinant(C))).toBe('UNREPRESENTABLE_RESULT');
    expect(D.determinantFacts(C)).toEqual({ sign: 1, singular: false, value: null });
    expect(D.inverse(C).entries).toEqual([[M.q(1, Mbig), M.q(0)], [M.q(0), M.q(1, Mbig)]]);
  });
  it('F4 · fixture D: |diag(M, M, M)| = M³ and adjoint entries M² cannot be stored; the inverse diag(1/M, 1/M, 1/M) is computed and verified', () => {
    const Dm = M.matrix([[Mbig, 0, 0], [0, Mbig, 0], [0, 0, Mbig]]);
    expect(code(() => D.determinant(Dm))).toBe('UNREPRESENTABLE_RESULT');
    expect(code(() => D.adjugate(Dm))).toBe('UNREPRESENTABLE_RESULT');
    const X = D.inverse(Dm);
    expect(X.entries.map((r) => r.map((x) => `${x.num}/${x.den}`))).toEqual([[`1/${Mbig}`, '0/1', '0/1'], ['0/1', `1/${Mbig}`, '0/1'], ['0/1', '0/1', `1/${Mbig}`]]);
    expect(M.verifySuppliedInverse(Dm, X).status).toBe('VERIFIED');
  });
  it('F5 · the largest supported entries: exact cancellation at MAX_SAFE_INTEGER', () => {
    const X = Number.MAX_SAFE_INTEGER;
    expect(D.determinant(M.matrix([[X, X], [X, X]]))).toEqual(M.q(0));
    expect(D.determinant(M.matrix([[X, X - 1], [X, X]]))).toEqual(M.q(X));
  });
});

describe('c12.24 · T — triangle area and collinearity (brief §18)', () => {
  it('T1 · the required fixtures, with signed Δ, area and collinearity', () => {
    expect(D.triangleArea([0, 0], [4, 0], [0, 3])).toEqual({ signedDeterminant: M.q(12), area: M.q(6), collinear: false });
    expect(D.triangleArea([0, 3], [4, 0], [0, 0])).toEqual({ signedDeterminant: M.q(-12), area: M.q(6), collinear: false }); // reversed orientation
    expect(D.triangleArea([1, 2], [3, 6], [-2, -4])).toMatchObject({ area: M.q(0), collinear: true });  // y = 2x, distinct points
    expect(D.triangleArea([1, 1], [1, 1], [5, 7])).toMatchObject({ area: M.q(0), collinear: true });    // duplicate vertex
    // rational: (1/2, 0), (3/2, 0), (0, 2/3): base 1, height 2/3 → 1/3; shoelace oracle
    const P: Array<[F, F]> = [[[1n, 2n], [0n, 1n]], [[3n, 2n], [0n, 1n]], [[0n, 1n], [2n, 3n]]];
    let s: F = [0n, 1n]; for (let i = 0; i < 3; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 3]; s = fa(s, fs_(fm(x1, y2), fm(x2, y1))); }
    const area = fm(f(s[0] < 0n ? -s[0] : s[0], s[1]), [1n, 2n]);
    const r = D.triangleArea([M.q(1, 2), 0], [M.q(3, 2), 0], [0, M.q(2, 3)]);
    expect(eqR(r.area, area)).toBe(true); expect(r.area).toEqual(M.q(1, 3));
  });
  it('T2 · 300 generated triangles: area = ½|shoelace|, independent of vertex order; collinear iff 0', () => {
    for (let k = 0; k < 300; k++) {
      const pts = Array.from({ length: 3 }, () => [ri(-9, 9), ri(-9, 9)] as [number, number]);
      if (k % 10 === 0) pts[2] = [2 * pts[1][0] - pts[0][0], 2 * pts[1][1] - pts[0][1]]; // collinear
      const sh = pts.reduce((s, [x1, y1], i) => { const [x2, y2] = pts[(i + 1) % 3]; return s + x1 * y2 - x2 * y1; }, 0);
      const r = D.triangleArea(pts[0], pts[1], pts[2]), r2 = D.triangleArea(pts[2], pts[1], pts[0]);
      expect(r.area).toEqual(M.q(Math.abs(sh), 2)); expect(r2.area).toEqual(r.area);
      expect(r.collinear).toBe(sh === 0);
    }
  });
  it('T3 · a huge signed Δ does not block a storable area computation path', () => {
    const r = D.triangleArea([0, 0], [Mbig, 0], [0, 2]); // Δ = 2M, area = M
    expect(r.area).toEqual(M.q(Mbig));
  });
});

describe('c12.24 · K — consistency classification with checkable evidence (brief §22–§25)', () => {
  const check = (A: M.Matrix, B: M.Matrix) => {
    const r = D.classifySystem(A, B), a = toFM(A), b = toFM(B).map((x) => x[0]);
    const aug = a.map((row, i) => [...row, b[i]]);
    const kind = rankOracle(a) === a.length ? 'UNIQUE' : rankOracle(aug) > rankOracle(a) ? 'NONE' : 'INFINITE';
    expect(r.kind).toBe(kind);
    expect(r.determinantZero).toBe(fz(leibniz(a)));
    if (r.kind === 'UNIQUE' && r.solution) { const x = toFM(r.solution).map((v) => v[0]); a.forEach((row, i) => expect(row.reduce((s, c, j) => fa(s, fm(c, x[j])), [0n, 1n] as F)).toEqual(b[i])); }
    if (r.kind === 'NONE' && r.contradiction) { // λ′A = O and λ′B = c ≠ 0: the system implies 0 = c
      const lam = r.contradiction.multipliers.map(fromRat);
      for (let j = 0; j < a.length; j++) expect(fz(lam.reduce((s, l, i) => fa(s, fm(l, a[i][j])), [0n, 1n] as F))).toBe(true);
      const c = lam.reduce((s, l, i) => fa(s, fm(l, b[i])), [0n, 1n] as F);
      expect(fz(c)).toBe(false); expect(eqR(r.contradiction.constant, c)).toBe(true);
    }
    if (r.kind === 'INFINITE' && r.solution && r.direction) { // AX₀ = B, AN = O, N ≠ O
      const x = toFM(r.solution).map((v) => v[0]), nn = toFM(r.direction).map((v) => v[0]);
      a.forEach((row, i) => { expect(row.reduce((s, c, j) => fa(s, fm(c, x[j])), [0n, 1n] as F)).toEqual(b[i]); expect(fz(row.reduce((s, c, j) => fa(s, fm(c, nn[j])), [0n, 1n] as F))).toBe(true); });
      expect(nn.some((v) => !fz(v))).toBe(true);
    }
    if (r.determinantZero) { // the adjugate test reported, and never decisive for consistency
      const adjB = mulFM(trFM(cofFM(a)), b.map((v) => [v]));
      expect(r.adjointProductZero).toBe(adjB.every((v) => fz(v[0])));
      if (!r.adjointProductZero) expect(r.kind).toBe('NONE');
      if (r.adjointProductZero) expect(r.decidedBy).toBe('ELIMINATION');
    }
    return r;
  };
  it('K1 · the mandatory counterexamples: A = diag(1, 0, 0) with B₁ = (1, 1, 0)′ (no solution) and B₂ = (1, 0, 0)′ (infinitely many); |A| = 0 and (adj A)B = O in both', () => {
    const A = M.matrix([[1, 0, 0], [0, 0, 0], [0, 0, 0]]);
    const r1 = check(A, M.matrix([[1], [1], [0]])), r2 = check(A, M.matrix([[1], [0], [0]]));
    expect([r1.kind, r1.adjointProductZero, r1.decidedBy]).toEqual(['NONE', true, 'ELIMINATION']);
    expect(r1.contradiction).toEqual({ multipliers: [M.q(0), M.q(1), M.q(0)], constant: M.q(1) }); // equation 2 alone reads 0 = 1
    expect([r2.kind, r2.adjointProductZero, r2.decidedBy]).toEqual(['INFINITE', true, 'ELIMINATION']);
  });
  it('K2 · named cases: nonsingular; singular with (adj A)B ≠ O; dependent and contradictory dependent equations; all-zero A; a needed row exchange; fractions; large values', () => {
    expect(check(M.matrix([[2, 1], [1, 3]]), M.matrix([[5], [10]])).solution!.entries).toEqual([[M.q(1)], [M.q(3)]]);
    const s = check(M.matrix([[1, 2], [2, 4]]), M.matrix([[3], [7]])); expect([s.kind, s.adjointProductZero, s.decidedBy]).toEqual(['NONE', false, 'ADJOINT_PRODUCT_NONZERO']);
    expect(check(M.matrix([[1, 1, 1], [2, 2, 2], [3, 3, 3]]), M.matrix([[1], [2], [3]])).kind).toBe('INFINITE'); // ERR-57's example
    expect(check(M.matrix([[1, 1, 1], [2, 2, 2], [3, 3, 3]]), M.matrix([[1], [2], [4]])).kind).toBe('NONE');
    expect(check(M.zeroMatrix(3, 3), M.zeroMatrix(3, 1)).kind).toBe('INFINITE');
    expect(check(M.zeroMatrix(2, 2), M.matrix([[0], [5]])).kind).toBe('NONE');
    expect(check(M.matrix([[0, 1, 0], [1, 0, 0], [0, 0, 1]]), M.matrix([[2], [3], [4]])).solution!.entries).toEqual([[M.q(3)], [M.q(2)], [M.q(4)]]);
    expect(check(M.matrix([[0, 0, 1], [0, 1, 2], [0, 2, 4]]), M.matrix([[1], [2], [4]])).kind).toBe('INFINITE'); // pivots skip column 1
    expect(check(M.matrix([[M.q(1, 2), M.q(1, 3)], [M.q(3, 2), 1]]), M.matrix([[1], [3]])).kind).toBe('INFINITE');
    expect(check(M.matrix([[M.q(1, 2), M.q(1, 3)], [M.q(3, 2), 1]]), M.matrix([[1], [M.q(7, 2)]])).kind).toBe('NONE');
    expect(check(M.matrix([[Mbig, Mbig - 1], [Mbig + 1, Mbig]]), M.matrix([[1], [1]])).kind).toBe('UNIQUE'); // |A| = 1 with huge products
  });
  it('K3 · 900 generated systems (orders 2–3, a third forced singular, right sides consistent or not) agree with the rank oracle and carry valid evidence', () => {
    const tally: Record<string, number> = {};
    for (let k = 0; k < 900; k++) {
      const n = 2 + (k % 2);
      let A = genMatrix(n);
      if (k % 3 === 0) { const r = A.entries.map((x) => [...x]); r[n - 1] = r[0].map((x, j) => M.qAdd(x, r[1 % n][j])); if (n === 2) r[1] = r[0].map((x) => M.qMul(x, M.q(-3))); A = M.matrix(r); }
      let B = M.matrix(Array.from({ length: n }, () => [ri(-6, 6)]));
      if (k % 6 === 0) { // force consistency: B = A·x for an integer x
        B = M.multiply(A, M.matrix(Array.from({ length: n }, () => [ri(-3, 3)])));
      }
      const r = check(A, B); tally[r.kind] = (tally[r.kind] ?? 0) + 1;
    }
    expect(tally.UNIQUE).toBeGreaterThan(100); expect(tally.NONE).toBeGreaterThan(50); expect(tally.INFINITE).toBeGreaterThan(20);
  });
  it('K4 · a storage limit never changes the classification: a huge witness is withheld, the kind is kept', () => {
    const r = D.classifySystem(M.matrix([[1, 1], [Mbig, Mbig + 1]]), M.matrix([[0], [Mbig - 1]])); // |A| = 1; x = 1 − M, y = M − 1
    expect(r.kind).toBe('UNIQUE');
    const s = D.classifySystem(M.matrix([[1, 0], [0, 0]]), M.matrix([[Number.MAX_SAFE_INTEGER], [0]]));
    expect(s.kind).toBe('INFINITE');
  });
});

describe('c12.24 · S — the inverse-matrix method X = A⁻¹B (brief §26–§27)', () => {
  it('S1 · generated unique-solution systems: X = A⁻¹B, AX = B by oracle; singular systems are reported as SINGULAR, not solved', () => {
    let solved = 0;
    for (let k = 0; k < 400; k++) {
      const n = 2 + (k % 2), A = genMatrix(n), B = M.matrix(Array.from({ length: n }, () => [ri(-9, 9)]));
      const r = D.solveByInverse(A, B), a = toFM(A);
      if (fz(leibniz(a))) { expect(r.status).toBe('SINGULAR'); continue; }
      expect(r.status).toBe('SOLVED'); if (r.status !== 'SOLVED') continue; solved++;
      expect(mulFM(a, toFM(r.solution))).toEqual(toFM(B));
      expect(r.inverse && toFM(M.multiply(r.inverse, B))).toEqual(toFM(r.solution)); // X really is A⁻¹B
    }
    expect(solved).toBeGreaterThan(300);
  });
  it('S2 · ERR-16 and ERR-17 matrices as corrected: Example 18 has |A| = 9; Misc. Example 19 gives x = 0, y = 5, z = 3', () => {
    // Example 18 system: x + y + z = 6, y + 3z = 11, x − 2y + z = 0 (third row [1 −2 1], not the rendered [1 2 1])
    const A18 = M.matrix([[1, 1, 1], [0, 1, 3], [1, -2, 1]]);
    expect(D.determinant(A18)).toEqual(M.q(9));
    const r = D.solveByInverse(A18, M.matrix([[6], [11], [0]]));
    expect(r.status === 'SOLVED' && r.solution.entries).toEqual([[M.q(1)], [M.q(2)], [M.q(3)]]);
    // Misc. Example 19: the product of the two corrected matrices is 1 × I, and the system solution is (0, 5, 3)
    const P = M.matrix([[1, -1, 2], [0, 2, -3], [3, -2, 4]]), Q = M.matrix([[-2, 0, 1], [9, 2, -3], [6, 1, -2]]);
    expect(M.bracketForm(M.multiply(P, Q))).toBe('[1 0 0; 0 1 0; 0 0 1]');
    const r19 = D.solveByInverse(P, M.matrix([[1], [1], [2]]));
    expect(r19.status === 'SOLVED' && r19.solution.entries).toEqual([[M.q(0)], [M.q(5)], [M.q(3)]]);
  });
  it('S3 · fixture B as a system: A⁻¹ cannot be displayed, but A is not singular and X is exact', () => {
    const FB = M.matrix([[1, 1, 0], [Mbig, Mbig, 1], [Mbig, Mbig - 1, Mbig]]);
    const r = D.solveByInverse(FB, M.matrix([[1], [Mbig], [Mbig]])); // X = (1, 0, 0)
    expect(r.status).toBe('SOLVED');
    if (r.status === 'SOLVED') { expect(r.inverse).toBeNull(); expect(r.solution.entries).toEqual([[M.q(1)], [M.q(0)], [M.q(0)]]); }
    expect(D.classifySystem(FB, M.matrix([[1], [Mbig], [Mbig]])).kind).toBe('UNIQUE');
  });
});
