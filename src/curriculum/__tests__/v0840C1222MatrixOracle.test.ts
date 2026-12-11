// v0.84.0-c12.22 checkpoint 130 — Stage A: the matrix-model extension, checked
// against an INDEPENDENT oracle.
//
// The oracle below is written from scratch in this file. It works on raw
// integer pairs in BigInt and never calls matrix.ts or exactRational.ts, so an
// expected value can never be produced by the code under test.
//
// Generated inputs (documented bounds):
//   * SMALL: orders 1..4 in each dimension, numerators −40..40, denominators
//     1..12, seeded PRNG (mulberry32), 250 cases per property;
//   * LARGE: entries of magnitude up to Number.MAX_SAFE_INTEGER, chosen so that
//     the products overflow safe integers while the final sums do not.
import { describe, expect, it } from 'vitest';
import * as M from '../matrix';
import { legacyApproximateRational } from '../coordinateGeometry';
import { rSumOfProducts, exact, ExactRationalError } from '../exactRational';
import * as Legacy from './fixtures/legacyMatrixC1218';

// ---------------------------------------------------------------------------
// The oracle.
// ---------------------------------------------------------------------------
type Q = readonly [bigint, bigint];
const ogcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const oq = (n: bigint, d: bigint): Q => {
  if (d === 0n) throw new Error('oracle: zero denominator');
  if (n === 0n) return [0n, 1n];
  if (d < 0n) { n = -n; d = -d; }
  const g = ogcd(n, d);
  return [n / g, d / g];
};
const oadd = (a: Q, b: Q): Q => oq(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const omul = (a: Q, b: Q): Q => oq(a[0] * b[0], a[1] * b[1]);
const oneg = (a: Q): Q => oq(-a[0], a[1]);
type OM = Q[][];
const oMul = (A: OM, B: OM): OM | null => {
  if (A[0].length !== B.length) return null;
  return A.map((r) => B[0].map((_, k) => r.reduce<Q>((s, a, j) => oadd(s, omul(a, B[j][k])), [0n, 1n])));
};
const oAdd = (A: OM, B: OM): OM => A.map((r, i) => r.map((a, j) => oadd(a, B[i][j])));
const oScale = (k: Q, A: OM): OM => A.map((r) => r.map((a) => omul(k, a)));
const oT = (A: OM): OM => A[0].map((_, j) => A.map((r) => r[j]));
const oId = (n: number): OM => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? [1n, 1n] as Q : [0n, 1n] as Q)));
const oEq = (A: OM, B: OM): boolean => A.length === B.length && A[0].length === B[0].length
  && A.every((r, i) => r.every((a, j) => a[0] === B[i][j][0] && a[1] === B[i][j][1]));

/** Production matrix → oracle form (reads stored parts only). */
const toO = (A: M.Matrix): OM => A.entries.map((r) => r.map((e) => [BigInt(e.num), BigInt(e.den)] as Q));
/** Raw integer pairs → both forms. Production is built through the public constructor only. */
type Raw = Array<Array<[number, number]>>;
const fromRaw = (raw: Raw): [M.Matrix, OM] => [M.matrix(raw.map((r) => r.map(([n, d]) => M.q(n, d)))), raw.map((r) => r.map(([n, d]) => oq(BigInt(n), BigInt(d))))];
const ints = (rows: number[][]): Raw => rows.map((r) => r.map((v) => [v, 1] as [number, number]));
const expectSame = (A: M.Matrix, O: OM) => { expect(oEq(toO(A), O), `${M.bracketForm(A)}`).toBe(true); };

// seeded PRNG
function mulberry32(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rint = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const rawMatrix = (r: () => number, m: number, n: number): Raw =>
  Array.from({ length: m }, () => Array.from({ length: n }, () => [rint(r, -40, 40), rint(r, 1, 12)] as [number, number]));
const N_CASES = 250;
const MAX = Number.MAX_SAFE_INTEGER;
const BMAX = BigInt(MAX);

const code = (f: () => unknown): string => { try { f(); return 'NO_ERROR'; } catch (e) { return (e as { code?: string }).code ?? String(e); } };

// ---------------------------------------------------------------------------
describe('c12.22 · A — multiplication: the required examples', () => {
  it('A1 · [[1,2,3],[4,5,6]] · [[7,8],[9,10],[11,12]] = [[58,64],[139,154]] (2 × 3 times 3 × 2 is 2 × 2)', () => {
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]);
    const B = M.matrix([[7, 8], [9, 10], [11, 12]]);
    const AB = M.multiply(A, B);
    expect(M.orderOf(AB)).toEqual({ rows: 2, cols: 2 });
    expect(M.bracketForm(AB)).toBe('[58 64; 139 154]');
    // hand: 1·7 + 2·9 + 3·11 = 58; 1·8 + 2·10 + 3·12 = 64; 4·7 + 5·9 + 6·11 = 139; 4·8 + 5·10 + 6·12 = 154
    expectSame(AB, [[[58n, 1n], [64n, 1n]], [[139n, 1n], [154n, 1n]]]);
    expect(M.productEntryTerms(A, B, 2, 1).map(([a, b]) => [a.num, b.num])).toEqual([[4, 7], [5, 9], [6, 11]]);
    // and BA is 3 × 3: both exist, with different orders
    expect(M.orderOf(M.multiply(B, A))).toEqual({ rows: 3, cols: 3 });
  });

  it('A2 · M = MAX_SAFE_INTEGER: [[M, M]] · [[2], [−2]] = [[0]] although each product overflows', () => {
    expect(Number.isSafeInteger(MAX * 2)).toBe(false); // the intermediate is not a safe integer
    const AB = M.multiply(M.matrix([[MAX, MAX]]), M.matrix([[2], [-2]]));
    expect(M.orderOf(AB)).toEqual({ rows: 1, cols: 1 });
    expect(AB.entries[0][0]).toEqual({ num: 0, den: 1 });
    expect(Object.is(AB.entries[0][0].num, -0)).toBe(false);
    expect(M.classify(AB).zero).toBe(true);
  });

  it('A3 · zeros, negatives, fractions, row × column, column × row, rectangular and 1 × 1', () => {
    // zero matrix times anything conformable is zero
    expectSame(M.multiply(M.zeroMatrix(2, 3), M.matrix([[1, 2], [3, 4], [5, 6]])), oMul(fromRaw(ints([[0, 0, 0], [0, 0, 0]]))[1], fromRaw(ints([[1, 2], [3, 4], [5, 6]]))[1])!);
    // negatives
    expect(M.bracketForm(M.multiply(M.matrix([[-1, 2], [3, -4]]), M.matrix([[5, -6], [-7, 8]])))).toBe('[−19 22; 43 −50]');
    // fractions: [1/2 1/3] · [6; 9] = 3 + 3 = 6 ; [2/3] · [3/4] = 1/2
    expect(M.bracketForm(M.multiply(M.matrix([[M.q(1, 2), M.q(1, 3)]]), M.matrix([[6], [9]])))).toBe('[6]');
    expect(M.bracketForm(M.multiply(M.matrix([[M.q(2, 3)]]), M.matrix([[M.q(3, 4)]])))).toBe('[1/2]');
    // row × column = 1 × 1 ; column × row = n × n
    expect(M.bracketForm(M.multiply(M.matrix([[1, 2, 3]]), M.matrix([[4], [5], [6]])))).toBe('[32]');
    expect(M.bracketForm(M.multiply(M.matrix([[4], [5], [6]]), M.matrix([[1, 2, 3]])))).toBe('[4 8 12; 5 10 15; 6 12 18]');
    // rectangular: 3 × 2 times 2 × 4 is 3 × 4
    expect(M.orderOf(M.multiply(M.zeroMatrix(3, 2), M.zeroMatrix(2, 4)))).toEqual({ rows: 3, cols: 4 });
    // 1 × 1 behaves as the number
    expect(M.bracketForm(M.multiply(M.matrix([[-3]]), M.matrix([[M.q(5, 6)]])))).toBe('[−5/2]');
  });

  it('A4 · incompatible inner orders are REJECTED: no silent transpose, no padding, no truncation', () => {
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]); // 2 × 3
    const r = M.tryMultiply(A, A);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe('INCOMPATIBLE_ORDER');
      expect(r.left).toEqual({ rows: 2, cols: 3 });
      expect(r.message).toMatch(/columns of A \(3\).*rows of B \(2\)/);
    }
    expect(code(() => M.multiply(A, A))).toBe('INCOMPATIBLE_ORDER');
    expect(M.productOrder({ rows: 2, cols: 3 }, { rows: 2, cols: 3 })).toBeNull();
    // A·A′ IS defined — but only when the caller asks for A′; multiply never transposes on its own
    expect(M.orderOf(M.multiply(A, M.transpose(A)))).toEqual({ rows: 2, cols: 2 });
    expect(code(() => M.multiply(M.matrix([[1, 2]]), M.matrix([[1, 2, 3]])))).toBe('INCOMPATIBLE_ORDER');
    expect(code(() => M.productEntryTerms(A, A, 1, 1))).toBe('INCOMPATIBLE_ORDER');
  });

  it(`A5 · ${N_CASES} generated products agree with the oracle (orders 1..4, entries −40..40 over 1..12)`, () => {
    const r = mulberry32(13022);
    for (let t = 0; t < N_CASES; t++) {
      const m = rint(r, 1, 4), n = rint(r, 1, 4), p = rint(r, 1, 4);
      const [A, OA] = fromRaw(rawMatrix(r, m, n));
      const [B, OB] = fromRaw(rawMatrix(r, n, p));
      expectSame(M.multiply(A, B), oMul(OA, OB)!);
      // and a mismatched inner order is refused
      const [C] = fromRaw(rawMatrix(r, n + 1, p));
      expect(M.tryMultiply(A, C).ok).toBe(false);
    }
  });
});

// ---------------------------------------------------------------------------
describe('c12.22 · B — exact dot accumulation', () => {
  it('B1 · large reducible products: (2⁵²/3)·(3/2⁵²) + (M/7)·(7/M) = 2, each product overflows unreduced', () => {
    const P52 = 2 ** 52;
    const AB = M.multiply(M.matrix([[M.q(P52, 3), M.q(MAX, 7)]]), M.matrix([[M.q(3, P52)], [M.q(7, MAX)]]));
    expect(AB.entries[0][0]).toEqual({ num: 2, den: 1 });
  });

  it('B2 · cancellation across several terms: [M, M, −M, −M]·[1,1,1,1]ᵀ = 0 and [M, M]·[M, 1 − M]ᵀ = M', () => {
    expect(M.multiply(M.matrix([[MAX, MAX, -MAX, -MAX]]), M.matrix([[1], [1], [1], [1]])).entries[0][0]).toEqual({ num: 0, den: 1 });
    const AB = M.multiply(M.matrix([[MAX, MAX]]), M.matrix([[MAX], [1 - MAX]]));
    expect(AB.entries[0][0]).toEqual({ num: MAX, den: 1 }); // M² + M(1 − M) = M
    // NEGATIVE CONTROL: the same sum in JavaScript numbers is wrong, so this test can see the defect it guards against
    expect(MAX * MAX + MAX * (1 - MAX)).not.toBe(MAX);
    // and the oracle agrees
    expect(oMul([[[BMAX, 1n], [BMAX, 1n]]], [[[BMAX, 1n]], [[1n - BMAX, 1n]]])![0][0]).toEqual([BMAX, 1n]);
  });

  it('B3 · negatives and mixed signs at the limit: [−M, M]·[M − 1, M]ᵀ = M', () => {
    const AB = M.multiply(M.matrix([[-MAX, MAX]]), M.matrix([[MAX - 1], [MAX]]));
    expect(AB.entries[0][0]).toEqual({ num: MAX, den: 1 });
  });

  it('B4 · a genuinely unrepresentable final result is REFUSED, never rounded', () => {
    expect(code(() => M.multiply(M.matrix([[MAX, MAX]]), M.matrix([[1], [1]])))).toBe('UNREPRESENTABLE_RESULT');
    expect(code(() => M.multiply(M.matrix([[MAX]]), M.matrix([[MAX]])))).toBe('UNREPRESENTABLE_RESULT');
    // a denominator that cannot be represented either: 1/M · 1/2
    expect(code(() => M.multiply(M.matrix([[M.q(1, MAX)]]), M.matrix([[M.q(1, 2)]])))).toBe('UNREPRESENTABLE_RESULT');
    // the core itself throws OUT_OF_SAFE_RANGE, never a rounded value
    expect(() => rSumOfProducts([[exact(MAX), exact(MAX)]])).toThrow(ExactRationalError);
  });

  it('B5 · zero is normalized (0/1, never −0) and the empty sum is 0', () => {
    const AB = M.multiply(M.matrix([[-1, 1]]), M.matrix([[0], [0]]));
    expect(AB.entries[0][0]).toEqual({ num: 0, den: 1 });
    expect(Object.is(AB.entries[0][0].num, -0)).toBe(false);
    expect(rSumOfProducts([])).toEqual({ num: 0, den: 1 });
    expect(M.multiply(M.matrix([[M.q(-3, 4), M.q(3, 4)]]), M.matrix([[1], [1]])).entries[0][0]).toEqual({ num: 0, den: 1 });
  });

  it(`B6 · ${N_CASES} generated large-entry dot products agree with the BigInt oracle (or are refused exactly when the oracle exceeds the range)`, () => {
    const r = mulberry32(5300);
    let refused = 0, accepted = 0;
    for (let t = 0; t < N_CASES; t++) {
      const n = rint(r, 1, 5);
      const big = () => (r() < 0.5 ? -1 : 1) * Math.floor(r() * MAX);
      const a = Array.from({ length: n }, () => (r() < 0.3 ? big() : rint(r, -9, 9)));
      const b = Array.from({ length: n }, () => (r() < 0.3 ? big() : rint(r, -9, 9)));
      const want = a.reduce((s, x, j) => s + BigInt(x) * BigInt(b[j]), 0n);
      const fits = want <= BMAX && -want <= BMAX;
      const res = code(() => M.multiply(M.matrix([a]), M.matrix(b.map((v) => [v]))));
      if (fits) {
        accepted++;
        expect(res).toBe('NO_ERROR');
        expect(BigInt(M.multiply(M.matrix([a]), M.matrix(b.map((v) => [v]))).entries[0][0].num)).toBe(want);
      } else {
        refused++;
        expect(res).toBe('UNREPRESENTABLE_RESULT');
      }
    }
    expect(accepted).toBeGreaterThan(50);
    expect(refused).toBeGreaterThan(5);
  });

  it('B7 · NEGATIVE CONTROL (c12.18): the legacy number arithmetic still gives the wrong product the c12.19 core fixed', () => {
    const a = { num: 1073741825, den: 1073741824 }, b = { num: 1073741827, den: 1073741825 };
    expect(Legacy.qMul(a, b)).toEqual({ num: 1073741828, den: 1073741825 }); // wrong (rounded intermediate)
    expect(M.multiply(M.matrix([[a]]), M.matrix([[b]])).entries[0][0]).toEqual({ num: 1073741827, den: 1073741824 }); // exact
  });
});

// ---------------------------------------------------------------------------
describe('c12.22 · C — properties of multiplication, with exactly when each is defined', () => {
  const r = mulberry32(2207);
  const gen = (m: number, n: number) => fromRaw(rawMatrix(r, m, n));

  it(`C1 · associativity (AB)C = A(BC) for A m×n, B n×p, C p×q — ${N_CASES} generated cases`, () => {
    for (let t = 0; t < N_CASES; t++) {
      const [m, n, p, q] = [rint(r, 1, 3), rint(r, 1, 3), rint(r, 1, 3), rint(r, 1, 3)];
      const [A] = gen(m, n); const [B] = gen(n, p); const [C] = gen(p, q);
      const left = M.multiply(M.multiply(A, B), C);
      expect(M.matricesEqual(left, M.multiply(A, M.multiply(B, C)))).toBe(true);
      expect(oEq(toO(left), oMul(oMul(toO(A), toO(B))!, toO(C))!)).toBe(true);
    }
  });

  it('C2 · distributivity A(B + C) = AB + AC (B, C same order n×p) and (A + B)C = AC + BC', () => {
    for (let t = 0; t < N_CASES; t++) {
      const [m, n, p] = [rint(r, 1, 3), rint(r, 1, 3), rint(r, 1, 3)];
      const [A] = gen(m, n); const [B] = gen(n, p); const [C] = gen(n, p);
      expect(M.matricesEqual(M.multiply(A, M.add(B, C)), M.add(M.multiply(A, B), M.multiply(A, C)))).toBe(true);
      const [D] = gen(m, n); const [E] = gen(n, p);
      expect(M.matricesEqual(M.multiply(M.add(A, D), E), M.add(M.multiply(A, E), M.multiply(D, E)))).toBe(true);
    }
  });

  it('C3 · scalar compatibility k(AB) = (kA)B = A(kB)', () => {
    for (let t = 0; t < N_CASES; t++) {
      const [m, n, p] = [rint(r, 1, 3), rint(r, 1, 3), rint(r, 1, 3)];
      const [A] = gen(m, n); const [B] = gen(n, p);
      const k = M.q(rint(r, -9, 9), rint(r, 1, 7));
      const kAB = M.scale(k, M.multiply(A, B));
      expect(M.matricesEqual(kAB, M.multiply(M.scale(k, A), B))).toBe(true);
      expect(M.matricesEqual(kAB, M.multiply(A, M.scale(k, B)))).toBe(true);
      expect(oEq(toO(kAB), oScale([BigInt(k.num), BigInt(k.den)], oMul(toO(A), toO(B))!))).toBe(true);
    }
  });

  it('C4 · identity: I_m A = A = A I_n for a RECTANGULAR m × n A — two identities of different orders', () => {
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]);
    expect(M.matricesEqual(M.multiply(M.identityMatrix(2), A), A)).toBe(true);
    expect(M.matricesEqual(M.multiply(A, M.identityMatrix(3)), A)).toBe(true);
    // the "wrong" identity is not even conformable
    expect(M.tryMultiply(M.identityMatrix(3), A).ok).toBe(false);
    expect(M.tryMultiply(A, M.identityMatrix(2)).ok).toBe(false);
    for (let t = 0; t < 60; t++) {
      const [m, n] = [rint(r, 1, 4), rint(r, 1, 4)];
      const [B, OB] = gen(m, n);
      expect(oEq(toO(M.multiply(M.identityMatrix(m), B)), oMul(oId(m), OB)!)).toBe(true);
      expect(M.matricesEqual(M.multiply(B, M.identityMatrix(n)), B)).toBe(true);
    }
  });

  it('C5 · noncommutativity, the four cases — and AB = BA does happen in special cases', () => {
    // (a) AB exists, BA does not: A 2×3, B 3×1
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]), B1 = M.matrix([[1], [0], [2]]);
    expect(M.tryMultiply(A, B1).ok).toBe(true);
    expect(M.tryMultiply(B1, A).ok).toBe(false);
    // (b) both exist with different orders: A 2×3, B 3×2 → AB 2×2, BA 3×3
    const B2 = M.matrix([[7, 8], [9, 10], [11, 12]]);
    expect(M.orderOf(M.multiply(A, B2))).toEqual({ rows: 2, cols: 2 });
    expect(M.orderOf(M.multiply(B2, A))).toEqual({ rows: 3, cols: 3 });
    // (c) same order, different values (NCERT-style 2×2)
    const P = M.matrix([[1, -2], [2, 3]]), Q = M.matrix([[2, 3], [-1, 2]]);
    expect(M.bracketForm(M.multiply(P, Q))).toBe('[4 −1; 1 12]');
    expect(M.bracketForm(M.multiply(Q, P))).toBe('[8 5; 3 8]');
    expect(M.matricesEqual(M.multiply(P, Q), M.multiply(Q, P))).toBe(false);
    // (d) AB = BA in special cases: with I, with itself, two diagonal matrices, a polynomial in A
    const D1 = M.matrix([[2, 0], [0, 5]]), D2 = M.matrix([[-1, 0], [0, M.q(1, 3)]]);
    expect(M.matricesEqual(M.multiply(D1, D2), M.multiply(D2, D1))).toBe(true);
    expect(M.matricesEqual(M.multiply(P, M.identityMatrix(2)), M.multiply(M.identityMatrix(2), P))).toBe(true);
    const P2 = M.multiply(P, P);
    expect(M.matricesEqual(M.multiply(P, P2), M.multiply(P2, P))).toBe(true);
  });

  it('C6 · zero product: [[1,0],[0,0]]·[[0,0],[0,1]] = O although neither factor is O — and BA here is O too, but not in general', () => {
    const A = M.matrix([[1, 0], [0, 0]]), B = M.matrix([[0, 0], [0, 1]]);
    expect(M.classify(A).zero).toBe(false);
    expect(M.classify(B).zero).toBe(false);
    expect(M.matricesEqual(M.multiply(A, B), M.zeroMatrix(2, 2))).toBe(true);
    // no cancellation law: AB = AC with A ≠ O does not give B = C
    const C = M.matrix([[0, 0], [7, 1]]);
    expect(M.matricesEqual(M.multiply(A, B), M.multiply(A, C))).toBe(true);
    expect(M.matricesEqual(B, C)).toBe(false);
    // AB = O but BA ≠ O
    const E = M.matrix([[0, 1], [0, 0]]), F = M.matrix([[1, 0], [0, 0]]);
    expect(M.classify(M.multiply(E, F)).zero).toBe(true);
    expect(M.classify(M.multiply(F, E)).zero).toBe(false);
  });
});

// ---------------------------------------------------------------------------
describe('c12.22 · D — transpose', () => {
  const r = mulberry32(7007);
  it('D1 · (A′)ᵢⱼ = aⱼᵢ; an m × n matrix has an n × m transpose; a row becomes a column', () => {
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]);
    const At = M.transpose(A);
    expect(M.orderOf(At)).toEqual({ rows: 3, cols: 2 });
    expect(M.bracketForm(At)).toBe('[1 4; 2 5; 3 6]');
    for (let i = 1; i <= 3; i++) for (let j = 1; j <= 2; j++) expect(M.entry(At, i, j)).toEqual(M.entry(A, j, i));
    expect(M.classify(M.transpose(M.matrix([[1, 2, 3]]))).column).toBe(true);
    expect(M.classify(M.transpose(M.matrix([[1], [2]]))).row).toBe(true);
  });

  it(`D2 · (A′)′ = A, (A + B)′ = A′ + B′, (kA)′ = kA′, (AB)′ = B′A′ — ${N_CASES} generated cases against the oracle`, () => {
    for (let t = 0; t < N_CASES; t++) {
      const [m, n, p] = [rint(r, 1, 4), rint(r, 1, 4), rint(r, 1, 4)];
      const [A, OA] = fromRaw(rawMatrix(r, m, n));
      const [B, OB] = fromRaw(rawMatrix(r, m, n));
      const [C, OC] = fromRaw(rawMatrix(r, n, p));
      expectSame(M.transpose(A), oT(OA));
      expect(M.matricesEqual(M.transpose(M.transpose(A)), A)).toBe(true);
      expectSame(M.transpose(M.add(A, B)), oAdd(oT(OA), oT(OB)));
      const k = M.q(rint(r, -9, 9), rint(r, 1, 5));
      expectSame(M.transpose(M.scale(k, A)), oScale([BigInt(k.num), BigInt(k.den)], oT(OA)));
      expectSame(M.transpose(M.multiply(A, C)), oMul(oT(OC), oT(OA))!);
    }
  });

  it('D3 · the ORDER reverses: A′B′ is undefined or a different matrix', () => {
    // undefined: A 2×3, B 3×1 → (AB)′ is 1×2 = B′A′ (1×3 · 3×2), but A′B′ is 3×2 · 1×3: not defined
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]), B = M.matrix([[1], [0], [-1]]);
    expect(M.matricesEqual(M.transpose(M.multiply(A, B)), M.multiply(M.transpose(B), M.transpose(A)))).toBe(true);
    expect(M.tryMultiply(M.transpose(A), M.transpose(B)).ok).toBe(false);
    // different: square P, Q with A′B′ ≠ (AB)′
    const P = M.matrix([[1, -2], [2, 3]]), Q = M.matrix([[2, 3], [-1, 2]]);
    expect(M.matricesEqual(M.transpose(M.multiply(P, Q)), M.multiply(M.transpose(Q), M.transpose(P)))).toBe(true);
    expect(M.matricesEqual(M.transpose(M.multiply(P, Q)), M.multiply(M.transpose(P), M.transpose(Q)))).toBe(false);
  });

  it('D4 · symbolic transpose moves entries without computing anything', () => {
    const S = M.symbolicMatrix([[1, M.lin(0, { x: 1 })], [M.lin(3, { y: 2 }), 4], [5, 6]]);
    const St = M.transposeSymbolic(S);
    expect([St.rows, St.cols]).toEqual([2, 3]);
    expect(M.formatLinear(M.symbolicEntry(St, 2, 1))).toBe('x');
    expect(M.formatLinear(M.symbolicEntry(St, 1, 2))).toBe('2y + 3');
  });
});

// ---------------------------------------------------------------------------
describe('c12.22 · E — symmetric and skew-symmetric', () => {
  const r = mulberry32(8008);
  it('E1 · square only; the zero matrix is BOTH; the classes overlap only there', () => {
    expect(M.isSymmetric(M.matrix([[1, 2], [2, 3]]))).toBe(true);
    expect(M.isSkewSymmetric(M.matrix([[0, 2], [-2, 0]]))).toBe(true);
    expect(M.isSymmetric(M.zeroMatrix(3, 3)) && M.isSkewSymmetric(M.zeroMatrix(3, 3))).toBe(true);
    // a rectangular matrix is neither (A′ has a different order from A), even a zero one
    expect(M.isSymmetric(M.zeroMatrix(2, 3)) || M.isSkewSymmetric(M.zeroMatrix(2, 3))).toBe(false);
    // a matrix can be neither
    const N = M.matrix([[1, 2], [3, 4]]);
    expect(M.isSymmetric(N) || M.isSkewSymmetric(N)).toBe(false);
    // the 1 × 1 case: [a] is symmetric; skew only when a = 0
    expect(M.isSymmetric(M.matrix([[7]]))).toBe(true);
    expect(M.isSkewSymmetric(M.matrix([[7]]))).toBe(false);
    expect(code(() => M.symmetricPart(M.zeroMatrix(2, 3)))).toBe('INCOMPATIBLE_ORDER');
  });

  it('E2 · a skew-symmetric matrix has every diagonal entry 0 (a nonzero diagonal entry breaks it)', () => {
    expect(M.isSkewSymmetric(M.matrix([[1, 2], [-2, 0]]))).toBe(false);
    for (let t = 0; t < 60; t++) {
      const n = rint(r, 1, 4);
      const Q = M.skewSymmetricPart(fromRaw(rawMatrix(r, n, n))[0]);
      expect(M.diagonalEntries(Q).every((d) => d.num === 0)).toBe(true);
    }
  });

  it(`E3 · A = ½(A + A′) + ½(A − A′), exact, reconstructed — ${N_CASES} generated square matrices against the oracle`, () => {
    const half: Q = [1n, 2n];
    for (let t = 0; t < N_CASES; t++) {
      const n = rint(r, 1, 4);
      const [A, OA] = fromRaw(rawMatrix(r, n, n));
      const { symmetric: P, skewSymmetric: S, reconstructs } = M.symmetricSkewDecomposition(A);
      expect(reconstructs).toBe(true);
      expectSame(P, oScale(half, oAdd(OA, oT(OA))));
      expectSame(S, oScale(half, oAdd(OA, oT(OA).map((row) => row.map(oneg)))));
      expect(oEq(oAdd(toO(P), toO(S)), OA)).toBe(true);
      expect(M.isSymmetric(P) && M.isSkewSymmetric(S)).toBe(true);
    }
  });

  it('E4 · NCERT-style: [[2,−2,−4],[−1,3,4],[1,−2,−3]] has symmetric part with halves and skew part with zero diagonal', () => {
    const A = M.matrix([[2, -2, -4], [-1, 3, 4], [1, -2, -3]]);
    const { symmetric: P, skewSymmetric: S } = M.symmetricSkewDecomposition(A);
    expect(M.bracketForm(P)).toBe('[2 −3/2 −3/2; −3/2 3 1; −3/2 1 −3]');
    expect(M.bracketForm(S)).toBe('[0 −1/2 −5/2; 1/2 0 3; 5/2 −3 0]');
  });

  it('E5 · the symmetric part of a large-entry matrix stays exact (the half is not rounded)', () => {
    const A = M.matrix([[1, MAX], [MAX - 2, 1]]);
    const P = M.symmetricPart(A);
    expect(M.entry(P, 1, 2)).toEqual({ num: MAX - 1, den: 1 }); // (M + M − 2)/2 — the sum exceeds the range, the half does not
    expect(M.entry(M.skewSymmetricPart(A), 1, 2)).toEqual({ num: 1, den: 1 });
  });
});

// ---------------------------------------------------------------------------
describe('c12.22 · F — verifying a SUPPLIED inverse (never computing one)', () => {
  it('F1 · both AB = I and BA = I are checked', () => {
    const A = M.matrix([[2, 1], [1, 1]]), B = M.matrix([[1, -1], [-1, 2]]);
    const v = M.verifySuppliedInverse(A, B);
    expect(v.status).toBe('VERIFIED');
    if (v.status === 'VERIFIED') {
      expect(M.matricesEqual(v.AB, M.identityMatrix(2))).toBe(true);
      expect(M.matricesEqual(v.BA, M.identityMatrix(2))).toBe(true);
    }
    // 3 × 3 with fractions
    const C = M.matrix([[2, 0, 0], [0, 4, 0], [0, 0, M.q(1, 3)]]);
    expect(M.verifySuppliedInverse(C, M.matrix([[M.q(1, 2), 0, 0], [0, M.q(1, 4), 0], [0, 0, 3]])).status).toBe('VERIFIED');
  });

  it('F2 · a wrong candidate is NOT_AN_INVERSE, with both products reported', () => {
    const v = M.verifySuppliedInverse(M.matrix([[2, 1], [1, 1]]), M.matrix([[1, 1], [-1, 2]]));
    expect(v.status).toBe('NOT_AN_INVERSE');
    if (v.status === 'NOT_AN_INVERSE') { expect(v.abIsIdentity).toBe(false); expect(v.baIsIdentity).toBe(false); }
  });

  it('F3 · non-square and order-mismatched pairs are not inverse pairs', () => {
    const A = M.matrix([[1, 2, 3], [4, 5, 6]]);
    expect(M.verifySuppliedInverse(A, M.transpose(A)).status).toBe('NOT_SQUARE');
    expect(M.verifySuppliedInverse(M.identityMatrix(2), M.identityMatrix(3)).status).toBe('ORDER_MISMATCH');
    // AB = I alone can hold for rectangular A, B — which is exactly why both orders are required
    const R = M.matrix([[1, 0, 0]]), Cc = M.matrix([[1], [5], [7]]);
    expect(M.matricesEqual(M.multiply(R, Cc), M.identityMatrix(1))).toBe(true);
    expect(M.matricesEqual(M.multiply(Cc, R), M.identityMatrix(3))).toBe(false);
  });

  it('F4 · nonzero entries do not imply invertibility: [[1,2],[2,4]] has no inverse among generated candidates', () => {
    const A = M.matrix([[1, 2], [2, 4]]);
    const r = mulberry32(99);
    for (let t = 0; t < 200; t++) expect(M.verifySuppliedInverse(A, fromRaw(rawMatrix(r, 2, 2))[0]).status).toBe('NOT_AN_INVERSE');
    // the reason, without determinants: A·[[2],[−1]] = O with a nonzero column, so no B can give BA = I
    expect(M.classify(M.multiply(A, M.matrix([[2], [-1]]))).zero).toBe(true);
  });

  it('F5 · uniqueness, by associativity: if B and C both verify, B = B(AC) = (BA)C = C', () => {
    const A = M.matrix([[2, 1], [1, 1]]), B = M.matrix([[1, -1], [-1, 2]]), C = M.matrix([[1, -1], [-1, 2]]);
    expect(M.verifySuppliedInverse(A, B).status).toBe('VERIFIED');
    expect(M.verifySuppliedInverse(A, C).status).toBe('VERIFIED');
    const BAC = M.multiply(M.multiply(B, A), C);
    expect(M.matricesEqual(M.multiply(B, M.multiply(A, C)), BAC)).toBe(true);
    expect(M.matricesEqual(BAC, B) && M.matricesEqual(BAC, C)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
describe('c12.22 · G — immutability and validation', () => {
  it('G1 · operands are never mutated; results are new frozen matrices', () => {
    const rawA = [[1, 2], [3, 4]];
    const A = M.matrix(rawA), B = M.matrix([[M.q(1, 2), 0], [0, -1]]);
    const snapA = JSON.stringify(A), snapB = JSON.stringify(B);
    const outs = [M.multiply(A, B), M.transpose(A), M.symmetricPart(A), M.skewSymmetricPart(A), M.symmetricSkewDecomposition(A).symmetric];
    M.verifySuppliedInverse(A, B); M.isSymmetric(A); M.isSkewSymmetric(B); M.productEntryTerms(A, B, 1, 1);
    expect(JSON.stringify(A)).toBe(snapA);
    expect(JSON.stringify(B)).toBe(snapB);
    expect(rawA).toEqual([[1, 2], [3, 4]]);
    for (const o of outs) {
      expect(Object.isFrozen(o) && Object.isFrozen(o.entries) && o.entries.every((r) => Object.isFrozen(r))).toBe(true);
      expect(o).not.toBe(A);
    }
  });

  it('G2 · invalid inputs are refused with a typed code', () => {
    expect(code(() => M.matrix([[1, 2], [3]]))).toBe('RAGGED_ARRAY');
    expect(code(() => M.matrix([]))).toBe('EMPTY_ARRAY');
    expect(code(() => M.matrix([[]]))).toBe('EMPTY_ARRAY');
    expect(code(() => M.matrix([[0.1]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([[{ num: 1, den: 0 }]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([[{ num: 2 ** 60, den: 1 }]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([['3' as unknown as number]]))).toBe('NON_EXACT_ENTRY');
    const good = M.matrix([[1, 2], [3, 4]]);
    // hand-built objects that only CLAIM to be matrices
    const forge = (o: object) => o as unknown as M.Matrix;
    expect(code(() => M.multiply(forge({ kind: 'matrix', rows: 0, cols: 2, entries: [] }), good))).toBe('INVALID_DIMENSION');
    expect(code(() => M.multiply(forge({ kind: 'matrix', rows: 2, cols: 2, entries: [[{ num: 1, den: 1 }, { num: 1, den: 1 }], [{ num: 1, den: 1 }]] }), good))).toBe('RAGGED_ARRAY');
    expect(code(() => M.multiply(forge({ kind: 'matrix', rows: 1, cols: 2, entries: [[{ num: 1, den: 0 }, { num: 1, den: 1 }]] }), good))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.multiply(forge({ kind: 'matrix', rows: 1, cols: 2, entries: [[{ num: 2, den: 4 }, { num: 1, den: 1 }]] }), good))).toBe('MALFORMED_MATRIX');
    expect(code(() => M.multiply(forge({ kind: 'matrix', rows: 1, cols: 2, entries: [[{ num: 2 ** 60, den: 1 }, { num: 1, den: 1 }]] }), good))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.multiply(forge({ kind: 'matrix', rows: 1, cols: 2, entries: [[{ num: 'x', den: 1 }, { num: 1, den: 1 }]] }), good))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.transpose(forge({ rows: 1, cols: 1, entries: [[{ num: 1, den: 1 }]] })))).toBe('MALFORMED_MATRIX');
    expect(code(() => M.transpose(null as unknown as M.Matrix))).toBe('MALFORMED_MATRIX');
    expect(code(() => M.multiply(good, M.matrix([[1, 2, 3]])))).toBe('INCOMPATIBLE_ORDER');
  });

  it('G3 · a symbolic matrix is refused by every numeric operation', () => {
    const S = M.symbolicMatrix([[M.lin(0, { x: 1 }), 2], [3, 4]]) as unknown as M.Matrix;
    const good = M.matrix([[1, 2], [3, 4]]);
    for (const f of [() => M.multiply(S, good), () => M.multiply(good, S), () => M.transpose(S), () => M.isSymmetric(S),
      () => M.symmetricPart(S), () => M.verifySuppliedInverse(S, good)]) expect(code(f)).toBe('SYMBOLIC_ENTRY');
    // and a symbolic ENTRY smuggled into a numeric-looking matrix
    const smuggled = { kind: 'matrix', rows: 1, cols: 1, entries: [[M.lin(0, { x: 1 })]] } as unknown as M.Matrix;
    expect(code(() => M.transpose(smuggled))).toBe('SYMBOLIC_ENTRY');
  });
});

// ---------------------------------------------------------------------------
describe('c12.22 · H — exact provenance at the matrix boundary', () => {
  it('H1 · a value from the approximate coordinate path is refused although both its parts are safe integers', () => {
    // lifecycle-aware (c12.23): the refusal now has its own code, APPROXIMATE_ENTRY (c12.22 reported NON_EXACT_ENTRY)
    const approx = legacyApproximateRational(2.6, 1); // 5854679515581645/2251799813685248
    expect(Number.isSafeInteger(approx.num) && Number.isSafeInteger(approx.den)).toBe(true);
    expect(code(() => M.matrix([[approx]]))).toBe('APPROXIMATE_ENTRY');
    expect(code(() => M.scale(approx, M.identityMatrix(2)))).toBe('APPROXIMATE_ENTRY');
    expect(code(() => M.q(approx.num, approx.den))).toBe('NO_ERROR'); // two bare integers carry no provenance
    const forged = { kind: 'matrix', rows: 1, cols: 1, entries: [[approx]] } as unknown as M.Matrix;
    expect(code(() => M.transpose(forged))).toBe('APPROXIMATE_ENTRY');
  });

  it('H2 · BOUNDARY, stated: a field-copy of an approximate value is NOT detected (no universal enforcement is claimed)', () => {
    const approx = legacyApproximateRational(2.6, 1);
    const copy = { num: approx.num, den: approx.den };
    expect(code(() => M.matrix([[copy]]))).toBe('NO_ERROR');
    expect(code(() => M.matrix([[JSON.parse(JSON.stringify(approx))]]))).toBe('NO_ERROR');
  });

  it('H3 · the controlled exact paths: integers, exact(n, d) and exact decimal TEXT', () => {
    expect(M.bracketForm(M.matrix([[3, M.q(13, 5)]]))).toBe('[3 13/5]');
    expect(code(() => M.matrix([[2.6]]))).toBe('NON_EXACT_ENTRY');
  });
});
