/**
 * v0.84.0-c12.19 checkpoint 127 — the shared exact Rational core.
 *
 * ORACLE INDEPENDENCE. Every expected value here is either hand-derived (and
 * written as a literal) or computed by the small BigInt oracle in this file
 * (its own Euclid, its own reduction). Nothing is checked against a value the
 * code under test produced.
 *
 * GENERATED INPUTS are reproducible: a seeded mulberry32 stream. They sample
 * the space; they are not exhaustive and no claim of exhaustive validation of
 * JavaScript integers is made.
 *
 * NEGATIVE CONTROL. `fixtures/legacyMatrixC1218.ts` is the c12.18 matrix.ts
 * verbatim except its import path (X1 proves this by digest). It must FAIL
 * the oracle on the documented cases, so the oracle is shown to detect the
 * defect the core removes.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  type Rational, ExactRationalError, ONE, ZERO, exact, formatExact, formatExactMath, isNormalizedRational,
  rAbs, rAdd, rCompare, rDiv, rEq, rIsInteger, rIsZero, rMul, rNeg, rSign, rSub, toExact,
} from '../exactRational';
import * as M from '../matrix';
import * as Legacy from './fixtures/legacyMatrixC1218';
// c12.20 (checkpoint 128): coordinateGeometry was migrated to the exact core. The c12.19 module is kept verbatim
// as a fixture (legacyCoordinateGeometryC1219.ts, digest 0c4494ce…), and the c12.18 matrix fixture imports it, so
// these negative controls still exercise the code that had the defect.
import { formatRational as legacyFormat, ratEq as legacyRatEq, rational as legacyRational } from './fixtures/legacyCoordinateGeometryC1219';
import { rational as liveRational, ratEq as liveRatEq } from '../coordinateGeometry';
import { affine, affineApply, affineCompose, affineInverse, affineIsBijectionOfR, affineIsIdentity, formatAffine } from '../relationsFunctions';

const ROOT = path.resolve(__dirname, '../../..');
const MAXN = Number.MAX_SAFE_INTEGER;
const MAXB = BigInt(MAXN);

// ---------------------------------------------------------------- oracle
type Q = { n: bigint; d: bigint };
const ogcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b !== 0n) { const t = a % b; a = b; b = t; } return a; };
const oq = (n: bigint, d: bigint): Q => { if (d < 0n) { n = -n; d = -d; } const g = ogcd(n, d) || 1n; return { n: n / g, d: d / g }; };
const ofits = (x: Q) => x.n <= MAXB && -x.n <= MAXB && x.d <= MAXB;
const O = {
  add: (a: Q, b: Q) => oq(a.n * b.d + b.n * a.d, a.d * b.d),
  sub: (a: Q, b: Q) => oq(a.n * b.d - b.n * a.d, a.d * b.d),
  mul: (a: Q, b: Q) => oq(a.n * b.n, a.d * b.d),
  div: (a: Q, b: Q) => oq(a.n * b.d, a.d * b.n),
};
const toQ = (r: { num: number; den: number }): Q => oq(BigInt(r.num), BigInt(r.den));
const same = (r: Rational, x: Q) => BigInt(r.num) === x.n && BigInt(r.den) === x.d;
const code = (f: () => unknown): string => { try { f(); return 'NO_ERROR'; } catch (e) { return (e as { code?: string }).code ?? `UNCODED:${(e as Error).message}`; } };

// ---------------------------------------------------------------- seeded inputs
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Integers from several bands: small, 2^20–2^32, 2^40–2^52, and within 1000 of MAX_SAFE_INTEGER; both signs. */
function genInt(r: () => number, nonZero = false): number {
  for (;;) {
    const band = Math.floor(r() * 4);
    let v: number;
    if (band === 0) v = Math.floor(r() * 2001) - 1000;
    else if (band === 1) v = Math.floor(2 ** 20 + r() * (2 ** 32 - 2 ** 20));
    else if (band === 2) v = Math.floor(2 ** 40 + r() * (2 ** 52 - 2 ** 40));
    else v = MAXN - Math.floor(r() * 1000);
    if (band !== 0 && r() < 0.5) v = -v;
    if (!nonZero || v !== 0) return v;
  }
}
const genQ = (r: () => number) => ({ num: genInt(r), den: genInt(r, true) });
const SEEDS = [12719, 424242, 7];
const N_PER_SEED = 1500;

describe('c12.19 · X — the c12.18 defect, reproduced and kept as a negative control', () => {
  const P = 2 ** 30;
  const CASES = [3, 5, 11].map((k) => ({ k, a: { num: P + 1, den: P }, b: { num: P + k, den: P + 1 } }));

  it('X1 · the legacy fixture is the c12.18 matrix.ts byte for byte (import path aside)', () => {
    const t = fs.readFileSync(path.join(__dirname, 'fixtures/legacyMatrixC1218.ts'), 'utf8')
      .replace("from './legacyCoordinateGeometryC1219';", "from './coordinateGeometry';");
    expect(crypto.createHash('sha256').update(t).digest('hex')).toBe('12de14e161995c5c2675ff525101b8c39b3a46e3b8d5b0230b0078a398cf1adb');
    // the legacy matrix borrowed coordinateGeometry; its c12.18/c12.19 text is the fixture beside it (same digest)
    expect(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'fixtures/legacyCoordinateGeometryC1219.ts'))).digest('hex'))
      .toBe('0c4494ce636e7bb78733ccafe723d02c6bb03ca40b2acdc6022f21ed5535354b');
  });

  it('X2 · NEGATIVE CONTROL: the c12.18 multiplication fails the oracle for k = 3, 5, 11 with safe-looking parts', () => {
    const hand = { 3: [1073741827, 1073741824], 5: [1073741829, 1073741824], 11: [1073741835, 1073741824] } as Record<number, [number, number]>;
    const wrong = { 3: [1073741828, 1073741825], 5: [214748366, 214748365], 11: [720575948432343, 720575941050368] } as Record<number, [number, number]>;
    for (const { k, a, b } of CASES) {
      const x = O.mul(toQ(a), toQ(b));
      expect([x.n, x.d]).toEqual(hand[k].map(BigInt)); // the oracle agrees with the hand derivation: (2^30+k)/2^30
      const old = Legacy.qMul(Legacy.q(a.num, a.den), Legacy.q(b.num, b.den));
      expect([old.num, old.den]).toEqual(wrong[k]);
      expect(Number.isSafeInteger(old.num) && Number.isSafeInteger(old.den)).toBe(true);
      expect(same(old, x)).toBe(false);
    }
  });

  it('X3 · NEGATIVE CONTROL: Number cross-multiplication calls two unequal fractions equal', () => {
    const x = { num: P + 3, den: P }, y = { num: P + 4, den: P + 1 };
    expect(BigInt(x.num) * BigInt(y.den) === BigInt(y.num) * BigInt(x.den)).toBe(false); // (2^30+3)(2^30+1) ≠ (2^30+4)·2^30
    expect(legacyRatEq(x, y)).toBe(true);
    expect(liveRatEq(x, y)).toBe(false); // c12.20: the live coordinateGeometry is exact
    expect(Legacy.compareMatrices(Legacy.matrix([[x]]), Legacy.matrix([[y]])).equal).toBe(true);
  });

  it('X4 · the core and the migrated matrix wrappers agree with the oracle on every case', () => {
    for (const { a, b } of CASES) {
      const x = O.mul(toQ(a), toQ(b));
      expect(same(rMul(a, b), x)).toBe(true);
      expect(same(M.qMul(M.q(a.num, a.den), M.q(b.num, b.den)), x)).toBe(true);
    }
    const x = { num: P + 3, den: P }, y = { num: P + 4, den: P + 1 };
    expect(rEq(x, y)).toBe(false);
    expect(rCompare(x, y)).toBe(1); // (2^30+3)(2^30+1) − (2^30+4)·2^30 = 3 > 0
    expect(M.compareMatrices(M.matrix([[x]]), M.matrix([[y]])).equal).toBe(false);
  });
});

describe('c12.19 · E — construction, normalization and validation', () => {
  it('E1 · normalization: sign on the numerator, lowest terms, one zero, frozen', () => {
    expect(exact(2, 4)).toEqual({ num: 1, den: 2 });
    expect(exact(1, -2)).toEqual({ num: -1, den: 2 });
    expect(exact(-6, -4)).toEqual({ num: 3, den: 2 });
    expect(exact(5)).toEqual({ num: 5, den: 1 });
    for (const z of [exact(0, -5), exact(-0, 3), exact(0, 7), rNeg(ZERO), rMul(exact(-3), ZERO), rSub(exact(2, 3), exact(4, 6))]) {
      expect(z).toEqual({ num: 0, den: 1 });
      expect(Object.is(z.num, -0)).toBe(false);
    }
    expect(Object.isFrozen(exact(3, 4))).toBe(true);
    expect(toExact({ num: 10, den: -15 })).toEqual({ num: -2, den: 3 });
    expect(isNormalizedRational({ num: 2, den: 4 })).toBe(false);
    expect(isNormalizedRational({ num: -0, den: 1 })).toBe(false);
    expect(isNormalizedRational({ num: -2, den: 3 })).toBe(true);
    expect(exact(MAXN, MAXN)).toEqual(ONE);
    expect(exact(-MAXN, 1)).toEqual({ num: -MAXN, den: 1 });
  });

  it('E2 · invalid numeric inputs are refused with a typed code', () => {
    expect(code(() => exact(Number.NaN))).toBe('NOT_A_NUMBER');
    expect(code(() => exact(Infinity))).toBe('NOT_FINITE');
    expect(code(() => exact(1, -Infinity))).toBe('NOT_FINITE');
    expect(code(() => exact(0.5))).toBe('NOT_INTEGER');
    expect(code(() => exact(1, 1e-3))).toBe('NOT_INTEGER');
    expect(code(() => exact(2 ** 53))).toBe('UNSAFE_INTEGER');
    expect(code(() => exact(1, -(2 ** 53)))).toBe('UNSAFE_INTEGER');
    expect(code(() => exact(1e300))).toBe('UNSAFE_INTEGER');
    expect(code(() => exact('3' as unknown as number))).toBe('NOT_A_NUMBER');
    expect(code(() => exact(3, 0))).toBe('ZERO_DENOMINATOR');
    expect(code(() => exact(0, 0))).toBe('ZERO_DENOMINATOR');
    expect(exact(MAXN)).toEqual({ num: MAXN, den: 1 });
    for (const e of [() => exact(Number.NaN)]) { try { e(); } catch (x) { expect(x).toBeInstanceOf(ExactRationalError); } }
  });

  it('E3 · malformed rational objects are refused, in operations too', () => {
    for (const bad of [null, undefined, 3, '1/2', [], [1, 2], {}, { num: 1 }, { den: 2 }, { num: '1', den: 2 }, { num: 1, den: null }]) {
      expect(code(() => toExact(bad)), JSON.stringify(bad)).toBe('MALFORMED_RATIONAL');
    }
    expect(code(() => toExact({ num: 1, den: 0 }))).toBe('ZERO_DENOMINATOR');
    expect(code(() => toExact({ num: 1.5, den: 2 }))).toBe('NOT_INTEGER');
    expect(code(() => toExact({ num: 2 ** 60, den: 3 }))).toBe('UNSAFE_INTEGER');
    expect(code(() => toExact({ num: Number.NaN, den: 1 }))).toBe('NOT_A_NUMBER');
    expect(code(() => rAdd({ num: 1, den: 0 } as Rational, ONE))).toBe('ZERO_DENOMINATOR');
    expect(code(() => rMul(ONE, { num: 0.1, den: 1 } as Rational))).toBe('NOT_INTEGER');
    expect(code(() => rEq(null as unknown as Rational, ONE))).toBe('MALFORMED_RATIONAL');
  });

  it('E4 · division by zero, including by a non-normalized zero', () => {
    expect(code(() => rDiv(ONE, ZERO))).toBe('DIVISION_BY_ZERO');
    expect(code(() => rDiv(ONE, { num: 0, den: -7 }))).toBe('DIVISION_BY_ZERO');
    expect(code(() => rDiv(ZERO, { num: -0, den: 3 }))).toBe('DIVISION_BY_ZERO');
    expect(rDiv(ZERO, exact(5))).toEqual(ZERO);
  });
});

describe('c12.19 · H — hand-derived values (positive and negative)', () => {
  it('H1 · add, subtract with cancellation, multiply, divide, negate, abs', () => {
    expect(rAdd(exact(1, 3), exact(1, 6))).toEqual({ num: 1, den: 2 });
    expect(rAdd(exact(-7, 12), exact(5, 12))).toEqual({ num: -1, den: 6 });
    expect(rSub(exact(3, 4), exact(3, 4))).toEqual({ num: 0, den: 1 });
    expect(rSub(exact(-1, 2), exact(1, 3))).toEqual({ num: -5, den: 6 });
    expect(rMul(exact(-2, 3), exact(9, 4))).toEqual({ num: -3, den: 2 });
    expect(rMul(exact(-2, 3), exact(-9, 4))).toEqual({ num: 3, den: 2 });
    expect(rDiv(exact(2, 3), exact(4, 9))).toEqual({ num: 3, den: 2 });
    expect(rDiv(exact(2, 3), exact(-4, 9))).toEqual({ num: -3, den: 2 });
    expect(rNeg(exact(5, -7))).toEqual({ num: 5, den: 7 });
    expect(rAbs(exact(-5, 7))).toEqual({ num: 5, den: 7 });
    expect([rSign(exact(-1, 9)), rSign(ZERO), rSign(exact(1, 9))]).toEqual([-1, 0, 1]);
    expect([rIsZero(exact(0, 4)), rIsInteger(exact(8, 4)), rIsInteger(exact(8, 3))]).toEqual([true, true, false]);
  });

  it('H2 · large reducible intermediates come back small (multiplication and division)', () => {
    // (MAX−1)/MAX × MAX/(MAX−1): numerator and denominator products ≈ 2^106, exact value 1
    expect(rMul(exact(MAXN - 1, MAXN), exact(MAXN, MAXN - 1))).toEqual(ONE);
    // (2^52 + 1)/3 ÷ (2^52 + 1)/6 = 2
    expect(rDiv(exact(2 ** 52 + 1, 3), exact(2 ** 52 + 1, 6))).toEqual({ num: 2, den: 1 });
    // 1/(2^52) + 1/(2^52) = 1/(2^51): cross products 2^104
    expect(rAdd(exact(1, 2 ** 52), exact(1, 2 ** 52))).toEqual({ num: 1, den: 2 ** 51 });
    // (2^53−1)/(2^53−2) − 1 = 1/(2^53−2)
    expect(rSub(exact(MAXN, MAXN - 1), ONE)).toEqual({ num: 1, den: MAXN - 1 });
  });

  it('H3 · a reduced result outside the safe range is refused, never rounded', () => {
    expect(code(() => rAdd(exact(MAXN), ONE))).toBe('OUT_OF_SAFE_RANGE');
    expect(code(() => rMul(exact(2 ** 30), exact(2 ** 30)))).toBe('OUT_OF_SAFE_RANGE');
    expect(code(() => rAdd(exact(1, MAXN), exact(1, MAXN - 1)))).toBe('OUT_OF_SAFE_RANGE'); // denominator MAX·(MAX−1)
    expect(code(() => rNeg(exact(-MAXN)))).toBe('NO_ERROR'); // |−MAX| is safe
    expect(rSub(exact(-MAXN), exact(-MAXN))).toEqual(ZERO);
    expect(code(() => rSub(exact(-MAXN), ONE))).toBe('OUT_OF_SAFE_RANGE');
  });
});

describe('c12.19 · G — generated inputs against the independent oracle', () => {
  it('G1 · add, sub, mul and div: equal to the oracle when the exact result fits, OUT_OF_SAFE_RANGE otherwise', () => {
    const stats = { checked: 0, fitted: 0, refused: 0 };
    // three wide streams (all bands) and one moderate stream (|parts| < 2^26: intermediates up to 2^52, results mostly fit)
    const moderate = (r: () => number) => ({ num: Math.floor(r() * 2 ** 27) - 2 ** 26, den: (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2 ** 26)) });
    for (const [seed, gen] of [...SEEDS.map((x) => [x, genQ] as const), [8191, moderate] as const]) {
      const r = mulberry32(seed);
      for (let i = 0; i < N_PER_SEED; i += 1) {
        const a = gen(r), b = gen(r);
        for (const [name, f, o] of [['add', rAdd, O.add], ['sub', rSub, O.sub], ['mul', rMul, O.mul], ['div', rDiv, O.div]] as const) {
          const x = toQ(a), y = toQ(b);
          if (name === 'div' && y.n === 0n) { expect(code(() => f(a, b))).toBe('DIVISION_BY_ZERO'); continue; }
          const want = o(x, y);
          stats.checked += 1;
          if (ofits(want)) {
            stats.fitted += 1;
            const got = f(a, b);
            expect(same(got, want), `${name} ${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
            expect(Object.is(got.num, -0)).toBe(false);
          } else {
            stats.refused += 1;
            expect(code(() => f(a, b)), `${name} ${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe('OUT_OF_SAFE_RANGE');
          }
        }
      }
    }
    // both outcomes are exercised substantially (counts are fixed by the seeds; printed for the record)
    console.log('G1', JSON.stringify(stats));
    expect(stats.fitted).toBeGreaterThan(800);
    expect(stats.refused).toBeGreaterThan(800);
  });

  it('G2 · comparison equals the sign of the exact difference; equality and ordering are consistent', () => {
    for (const seed of SEEDS) {
      const r = mulberry32(seed + 1);
      const vals: Rational[] = [];
      for (let i = 0; i < 400; i += 1) {
        const a = genQ(r);
        // a close neighbour: (n+1)/(d+1) — far apart in value only when small
        const b = { num: a.num + (Math.abs(a.num) < MAXN ? 1 : -1), den: a.den + (Math.abs(a.den) < MAXN ? (a.den > 0 ? 1 : -1) : (a.den > 0 ? -1 : 1)) };
        for (const [u, v] of [[a, b], [b, a], [a, a], [a, { num: a.num * 1, den: a.den }]] as const) {
          const x = toQ(u), y = toQ(v);
          const diff = x.n * y.d - y.n * x.d;
          const want = diff < 0n ? -1 : diff > 0n ? 1 : 0;
          expect(rCompare(u, v)).toBe(want);
          expect(rEq(u, v)).toBe(want === 0);
          expect(rCompare(v, u)).toBe(want === 0 ? 0 : -want);
        }
        vals.push(toExact(a));
      }
      // a total order: sorting with rCompare gives a sequence the oracle confirms is non-decreasing
      const sorted = [...vals].sort((p, s) => rCompare(p, s));
      for (let i = 1; i < sorted.length; i += 1) {
        const x = toQ(sorted[i - 1]), y = toQ(sorted[i]);
        expect(x.n * y.d <= y.n * x.d).toBe(true);
      }
    }
  });

  it('G3 · equivalent non-normalized forms are equal; the sign may sit on either part', () => {
    const r = mulberry32(99);
    for (let i = 0; i < 500; i += 1) {
      const n = Math.floor(r() * 2 ** 20) - 2 ** 19, d = 1 + Math.floor(r() * 2 ** 20), k = 1 + Math.floor(r() * 1000);
      expect(rEq({ num: n * k, den: d * k }, { num: -n, den: -d })).toBe(true);
      expect(toExact({ num: n * k, den: d * k })).toEqual(toExact({ num: n, den: d }));
    }
  });

  it('G4 · algebraic identities wherever every step is representable', () => {
    let checked = 0;
    const r = mulberry32(2026);
    const small = () => ({ num: Math.floor(r() * 2 ** 12) - 2 ** 11, den: 1 + Math.floor(r() * 2 ** 12) });
    for (let i = 0; i < 2000; i += 1) {
      const a = small(), b = small(), c = small();
      try {
        expect(rAdd(a, b)).toEqual(rAdd(b, a));
        expect(rMul(a, b)).toEqual(rMul(b, a));
        expect(rSub(rAdd(a, b), b)).toEqual(toExact(a));
        expect(rAdd(rAdd(a, b), c)).toEqual(rAdd(a, rAdd(b, c)));
        expect(rMul(a, rAdd(b, c))).toEqual(rAdd(rMul(a, b), rMul(a, c)));
        if (!rIsZero(b)) expect(rMul(rDiv(a, b), b)).toEqual(toExact(a));
        expect(rAdd(a, rNeg(a))).toEqual(ZERO);
        checked += 1;
      } catch (e) {
        if (!(e instanceof ExactRationalError) || e.code !== 'OUT_OF_SAFE_RANGE') throw e;
      }
    }
    expect(checked).toBeGreaterThan(1500);
  });
});

describe('c12.19 · C — compatibility', () => {
  it('C1 · formatting is the same text as the older formatRational for every normalized value', () => {
    const r = mulberry32(5);
    for (let i = 0; i < 2000; i += 1) {
      const v = toExact(genQ(r));
      expect(formatExact(v)).toBe(legacyFormat(v));
    }
    expect(formatExactMath(exact(-3, 4))).toBe('−3/4');
  });

  it('C2 · lesson-scale inputs: the migrated matrix arithmetic gives the legacy result on every case', () => {
    // |num|, den ≤ 1000: every intermediate is far below 2^53, so the legacy code was exact here.
    const r = mulberry32(31);
    let n = 0;
    for (let i = 0; i < 3000; i += 1) {
      const a = { num: Math.floor(r() * 2001) - 1000, den: 1 + Math.floor(r() * 1000) };
      const b = { num: Math.floor(r() * 2001) - 1000, den: 1 + Math.floor(r() * 1000) };
      const [la, lb] = [Legacy.q(a.num, a.den), Legacy.q(b.num, b.den)];
      const [na, nb] = [M.q(a.num, a.den), M.q(b.num, b.den)];
      expect(M.qAdd(na, nb)).toEqual(Legacy.qAdd(la, lb));
      expect(M.qSub(na, nb)).toEqual(Legacy.qSub(la, lb));
      expect(M.qMul(na, nb)).toEqual(Legacy.qMul(la, lb));
      if (nb.num !== 0) expect(M.qDiv(na, nb)).toEqual(Legacy.qDiv(la, lb));
      expect(M.qNeg(na)).toEqual(Legacy.qNeg(la));
      n += 1;
    }
    expect(n).toBe(3000);
  });

  it('C3 · MatrixError codes and messages are kept by the thin wrappers', () => {
    const err = (f: () => unknown) => { try { f(); return null; } catch (e) { return [(e as M.MatrixError).name, (e as M.MatrixError).code, (e as Error).message]; } };
    expect(err(() => M.qDiv(M.q(1), M.q(0)))).toEqual(['MatrixError', 'DIVISION_BY_ZERO', 'division by zero']);
    for (const bad of [() => M.matrix([[Number.NaN]]), () => M.matrix([[Infinity]]), () => M.matrix([[2 ** 60]]),
      () => M.matrix([[{ num: 2 ** 60, den: 3 }]]), () => M.matrix([[{ num: 1, den: 0 }]]), () => M.scale(0.5, M.zeroMatrix(1, 1))]) {
      expect(err(bad)?.[1]).toBe('NON_EXACT_ENTRY');
    }
    // the messages a caller could have matched on are the legacy ones
    const pairs: Array<[() => unknown, () => unknown]> = [
      [() => M.matrix([[Number.NaN]]), () => Legacy.matrix([[Number.NaN]])],
      [() => M.matrix([[0.1]]), () => Legacy.matrix([[0.1]])],
      [() => M.matrix([[{ num: 1, den: 0 }]]), () => Legacy.matrix([[{ num: 1, den: 0 }]])],
      [() => M.matrix([[2 ** 60]]), () => Legacy.matrix([[2 ** 60]])],
      [() => M.scale(M.q(2 ** 40), M.matrix([[2 ** 20]])), () => Legacy.scale(Legacy.q(2 ** 40), Legacy.matrix([[2 ** 20]]))],
    ];
    for (const [n, o] of pairs) expect(err(n)).toEqual(err(o));
  });

  it('C4 · deliberate stricter validation: q() refuses what it used to build silently', () => {
    // legacy q(0.1) reduced the float with a float gcd and built a value whose denominator is not even a safe
    // integer; legacy q(1, 0) threw a plain Error; legacy q(0, −5) gave −0
    expect(Legacy.q(0.1)).toEqual({ num: 3602879701896397, den: 36028797018963970 });
    expect(Number.isSafeInteger(Legacy.q(0.1).den)).toBe(false);
    expect(code(() => M.q(0.1))).toBe('NON_EXACT_ENTRY');
    expect(Legacy.q(0.5)).toEqual({ num: 1, den: 2 }); // happened to be right: 0.5 is a dyadic float
    expect(code(() => M.q(0.5))).toBe('NON_EXACT_ENTRY'); // refused anyway: write q(1, 2)
    expect(code(() => Legacy.q(1, 0))).toBe('UNCODED:rational with zero denominator');
    expect(code(() => M.q(1, 0))).toBe('NON_EXACT_ENTRY');
    expect(Object.is(Legacy.q(0, -5).num, -0)).toBe(true);
    expect(Object.is(M.q(0, -5).num, -0)).toBe(false);
    expect(M.q(0, -5)).toEqual(ZERO);
    // c12.19 coordinateGeometry gave −0 here; c12.20 migrated it (0/1); its decimal path is kept as legacy
    expect(Object.is(legacyRational(0, -5).num, -0)).toBe(true);
    expect(Object.is(liveRational(0, -5).num, -0)).toBe(false);
    expect(liveRational(0.1, 0.3)).toEqual(legacyRational(0.1, 0.3));
  });

  it('C5 · no determinant, inverse computation or other unauthorized operation was added (lifecycle-aware)', () => {
    // c12.19 banned product, transpose and inverse too; c12.22 (checkpoint 130) authorizes exactly these exports.
    // c12.24 (checkpoint 132, C12-Q16) authorizes determinants, minors, cofactors, adjugates, inverses and the
    // order-2/3 consistency classifier — in the separate module determinant.ts, whose exact export list is pinned by
    // v0840C1224DeterminantOracle A1. This matrix-module ban therefore stays exactly as it was (lifecycle-aware).
    const C1222_AUTHORIZED = ['multiply', 'trymultiply', 'productorder', 'productentry', 'productentryterms',
      'transpose', 'transposesymbolic', 'verifysuppliedinverse',
      // the product figure (L-3.ROWBYCOL): builder, validator and formatters of the c12.22 visual
      'matrixproduct', 'matrixproductorder', 'validatematrixproduct', 'formatproductterms'];
    const names = Object.keys(M).map((k) => k.toLowerCase()).filter((n) => !C1222_AUTHORIZED.includes(n));
    for (const banned of ['multiply', 'product', 'matmul', 'det', 'determinant', 'adjugate', 'inverse', 'rank', 'transpose']) {
      expect(names.filter((n) => n.includes(banned)), banned).toEqual([]);
    }
  });
});

describe('c12.19 · F — affine-function migration', () => {
  it('F1 · relationsFunctions imports its arithmetic from the exact core, not from the matrix module', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/curriculum/relationsFunctions.ts'), 'utf8');
    expect(src).not.toMatch(/from '\.\/matrix'/);
    expect(src).toMatch(/from '\.\/exactRational'/);
    expect(src).not.toMatch(/from '\.\/coordinateGeometry'/);
    const lessons = fs.readFileSync(path.join(ROOT, 'src/curriculum/class12RelationsSections.ts'), 'utf8');
    expect(lessons).not.toMatch(/from '\.\/matrix'/);
  });

  it('F2 · lesson maps: f(x) = 4x + 3, its inverse (x − 3)/4, both compositions are the identity', () => {
    const f = affine(exact(4), exact(3));
    const g = affineInverse(f)!;
    expect(g).toEqual({ a: { num: 1, den: 4 }, b: { num: -3, den: 4 } }); // hand: x = (y − 3)/4
    expect(affineIsIdentity(affineCompose(g, f))).toBe(true);
    expect(affineIsIdentity(affineCompose(f, g))).toBe(true);
    expect(affineApply(g, exact(11))).toEqual({ num: 2, den: 1 });
    expect(formatAffine(f)).toBe('4x + 3');
    expect(formatAffine(g)).toBe('(1/4)x − 3/4');
  });

  it('F3 · zero slope has no inverse; malformed coefficients are refused when the map is built', () => {
    expect(affineInverse(affine(ZERO, exact(7)))).toBeNull();
    expect(affineIsBijectionOfR(affine({ num: 0, den: -3 }, ONE))).toBe(false);
    expect(code(() => affine({ num: 1, den: 0 }, ONE))).toBe('ZERO_DENOMINATOR');
    expect(code(() => affine({ num: 0.5, den: 1 }, ONE))).toBe('NOT_INTEGER');
  });

  it('F4 · generated affine maps: f⁻¹∘f and f∘f⁻¹ are the identity exactly, or the core refuses — never a wrong map', () => {
    const r = mulberry32(4711);
    let ok = 0, refused = 0;
    for (let i = 0; i < 2000; i += 1) {
      const a = genQ(r), b = genQ(r);
      if (toQ(a).n === 0n) continue;
      try {
        const f = affine(a, b);
        const g = affineInverse(f)!;
        // oracle: g.a = 1/a, g.b = −b/a
        const A = toQ(a), B = toQ(b);
        expect(same(g.a, oq(A.d, A.n))).toBe(true);
        expect(same(g.b, oq(-B.n * A.d, B.d * A.n))).toBe(true);
        expect(affineIsIdentity(affineCompose(g, f))).toBe(true);
        expect(affineIsIdentity(affineCompose(f, g))).toBe(true);
        ok += 1;
      } catch (e) {
        if (!(e instanceof ExactRationalError) || e.code !== 'OUT_OF_SAFE_RANGE') throw e;
        refused += 1;
      }
    }
    expect(ok).toBeGreaterThan(100);
    expect(ok + refused).toBeGreaterThan(1900);
  });
});

describe('c12.19 · L — lesson content unchanged by the migration', () => {
  it('L1 · every Class 12 lesson has its c12.18 content digest, except the one documented c12.19 correction (matrix and function lessons included)', async () => {
    const { contentDigest } = await import('./helpers/class12PilotLedger');
    const { CLASS12_AUTHORED_SECTIONS } = await import('../class12RelationsSections');
    const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_19-arith/LESSON_FINGERPRINTS_c12_18.json'), 'utf8')).contentDigests as Record<string, string>;
    // Stage A (the migration) changed no lesson. Stage B made ONE authorized content correction
    // (AIR19-REL02-1: one added sentence in the REL-02 explanation). Removing exactly that sentence must give
    // back the c12.18 digest, so the correction is the only change in that lesson.
    const CORRECTIONS: Record<string, string> = {
      ncert_lemh1_s1_2_equivalence_lesson: ' In general, [a] = [b] exactly when a is related to b, so it does not matter which member is used to name a class.',
    };
    const now = Object.fromEntries(CLASS12_AUTHORED_SECTIONS.map((a) => {
      const fix = CORRECTIONS[a.contentArtifactId];
      if (!fix) return [a.contentArtifactId, contentDigest(a)];
      expect(contentDigest(a), a.contentArtifactId).not.toBe(pinned[a.contentArtifactId]);
      const hits = a.explanation.filter((e) => e.includes(fix));
      expect(hits, a.contentArtifactId).toHaveLength(1);
      const undone = { ...a, explanation: a.explanation.map((e) => e.replace(fix, '')) };
      return [a.contentArtifactId, contentDigest(undone as typeof a)];
    }));
    // c12.20 (lifecycle-aware): later batches add Chapter 2 artifacts; every c12.18 artifact keeps its digest
    const added = Object.keys(now).filter((k) => !(k in pinned));
    // c12.22 (lifecycle-aware): ... and the Chapter 3 completion adds MAT-05..09 artifacts (checkpoint 130)
    const { CLASS12_MATRICES_SECTIONS } = await import('../class12MatricesSections');
    const c130 = new Set(CLASS12_MATRICES_SECTIONS.map((a) => a.contentArtifactId));
    // c12.24 (lifecycle-aware): ... and the Chapter 4 completion adds DET-01..07 artifacts (checkpoint 132)
    const { CLASS12_DETERMINANTS_SECTIONS } = await import('../class12DeterminantsSections');
    const c132 = new Set(CLASS12_DETERMINANTS_SECTIONS.map((a) => a.contentArtifactId));
    // c12.26 (lifecycle-aware): ... and the calculus pilot adds CTY-01..03 artifacts (checkpoint 134)
    const { CLASS12_CONTINUITY_SECTIONS } = await import('../class12ContinuitySections');
    const c134 = new Set(CLASS12_CONTINUITY_SECTIONS.map((a) => a.contentArtifactId));
    // c12.28 (lifecycle-aware): ... and the calculus batch 2 adds the CTY-04 and CTY-09 artifacts (checkpoint 136)
    const { CLASS12_CALCULUS_BATCH2_SECTIONS } = await import('../class12CalculusBatch2Sections');
    const c136 = new Set(CLASS12_CALCULUS_BATCH2_SECTIONS.map((a) => a.contentArtifactId));
    for (const k of added) expect(/^ncert_lemh1_s2_/.test(k) || c130.has(k) || c132.has(k) || c134.has(k) || c136.has(k), k).toBe(true);
    expect(Object.keys(pinned).every((k) => k in now)).toBe(true);
    expect(Object.fromEntries(Object.keys(pinned).map((k) => [k, now[k]]))).toEqual(pinned);
  });
});
