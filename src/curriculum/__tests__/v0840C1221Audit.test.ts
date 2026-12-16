/**
 * v0.84.0-c12.21 checkpoint 129: the independent mathematical audit of the c12.20 infrastructure
 * (brief §3–§10). Every oracle here is written independently of the production code: hand-written
 * predicates, BigInt fractions and symmetry enumeration. The production functions are only compared
 * against them, never used to build them.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as CG from '../coordinateGeometry';
import * as OLD from './fixtures/legacyCoordinateGeometryC1219';
import { ExactRationalError, exact as q, rAdd, rDiv, rSub } from '../exactRational';
import { piMultiple, formatAngle } from '../angleMeasure';
import { exact as exactSpecial, divideExact } from '../specialAngles';
import {
  BRANCH_TABLE, INVERSE_NAMES, type InverseName, compareSpecialToRational, inDomain, inPrincipalRange, inverseOfForward,
  principalValue, specialArgument, MAX_RADICAND,
} from '../inverseTrig';
import { allAuthoredSections } from '../authoredSections';

const SRC = path.resolve(__dirname, '..');
const MAX = Number.MAX_SAFE_INTEGER;
const J = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x));

// ---------------------------------------------------------------------------
// Independent BigInt fraction helpers (test-only).
// ---------------------------------------------------------------------------
type F = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const fr = (n: bigint | number, d: bigint | number = 1n): F => { let N = BigInt(n), D = BigInt(d); if (D < 0n) { N = -N; D = -D; } const g = gcd(N, D) || 1n; return { n: N / g, d: D / g }; };
const add = (a: F, b: F) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: F, b: F) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const neg = (a: F) => fr(-a.n, a.d);
const cmp = (a: F, b: F) => { const x = a.n * b.d - b.n * a.d; return x === 0n ? 0 : x > 0n ? 1 : -1; };
const isInt = (a: F) => a.d === 1n;
const H = fr(1, 2);

/** The principal branches, typed here from NCERT §2.2 (folio 25), not read from BRANCH_TABLE. */
const BRANCH: Record<InverseName, { lo: F; hi: F; loIn: boolean; hiIn: boolean; hole?: F }> = {
  sin: { lo: fr(-1, 2), hi: fr(1, 2), loIn: true, hiIn: true },
  cos: { lo: fr(0), hi: fr(1), loIn: true, hiIn: true },
  tan: { lo: fr(-1, 2), hi: fr(1, 2), loIn: false, hiIn: false },
  cot: { lo: fr(0), hi: fr(1), loIn: false, hiIn: false },
  sec: { lo: fr(0), hi: fr(1), loIn: true, hiIn: true, hole: fr(1, 2) },
  cosec: { lo: fr(-1, 2), hi: fr(1, 2), loIn: true, hiIn: true, hole: fr(0) },
};
const inBranchOracle = (f: InverseName, t: F) => {
  const b = BRANCH[f];
  const lo = cmp(t, b.lo), hi = cmp(t, b.hi);
  if (lo < 0 || (lo === 0 && !b.loIn) || hi > 0 || (hi === 0 && !b.hiIn)) return false;
  return !(b.hole && cmp(t, b.hole) === 0);
};
/** Undefined original function, from the zeros of sin and cos. */
const undefinedOracle = (f: InverseName, t: F) =>
  ((f === 'tan' || f === 'sec') && isInt(sub(t, H))) || ((f === 'cot' || f === 'cosec') && isInt(t));
/** Every angle with the same value of f, by symmetry: sin: θ+2kπ, π−θ+2kπ; cos: ±θ+2kπ; tan, cot: θ+kπ. */
function sameValueCandidates(f: InverseName, t: F, K: number): F[] {
  const out: F[] = [];
  for (let k = -K; k <= K; k += 1) {
    const kk = fr(k);
    if (f === 'sin' || f === 'cosec') { out.push(add(t, fr(2 * k)), add(sub(fr(1), t), fr(2 * k))); }
    else if (f === 'cos' || f === 'sec') { out.push(add(t, fr(2 * k)), add(neg(t), fr(2 * k))); }
    else out.push(add(t, kk));
  }
  return out;
}
function oracle(f: InverseName, t: F): F | 'undefined' {
  if (undefinedOracle(f, t)) return 'undefined';
  const K = Number((t.n < 0n ? -t.n : t.n) / t.d) + 4;
  const hits = sameValueCandidates(f, t, K).filter((a) => inBranchOracle(f, a));
  const uniq = hits.filter((a, i) => hits.findIndex((b) => cmp(a, b) === 0) === i);
  if (uniq.length !== 1) throw new Error(`oracle: ${uniq.length} candidates for ${f} at ${t.n}/${t.d}`);
  return uniq[0];
}
/** For huge coefficients the enumeration above is too long; reduce first by the period (an independent step). */
function oracleLarge(f: InverseName, t: F): F | 'undefined' {
  const period = f === 'tan' || f === 'cot' ? 1n : 2n;
  let k = t.n / (t.d * period); // shift by whole periods: exact, values unchanged
  if (t.n < 0n) k -= 1n;
  return oracle(f, sub(t, fr(k * period)));
}
const asF = (r: ReturnType<typeof inverseOfForward>): F | string =>
  r.kind === 'value' ? fr(r.angle.piNum, r.angle.piDen) : r.kind === 'forward_undefined' ? 'undefined' : r.kind;
const fwdNum: Record<InverseName, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (x) => 1 / Math.tan(x), sec: (x) => 1 / Math.cos(x), cosec: (x) => 1 / Math.sin(x),
};

// ===========================================================================
describe('c12.21 · A — the exact/approximate boundary of coordinateGeometry (brief §3–§4)', () => {
  it('A1 · a float input is recorded as approximate even though its parts look like safe integers', () => {
    const P = CG.pt('P', 2.6, 1);
    expect(P.x).toEqual({ num: 5854679515581645, den: 2251799813685248 });
    expect(Number.isSafeInteger(P.x.num) && Number.isSafeInteger(P.x.den)).toBe(true); // integer-LOOKING
    expect(CG.isApproximate(P.x)).toBe(true);
    expect(CG.isApproximate(P)).toBe(true);
    expect(CG.isApproximate(P.y)).toBe(false); // 1 is exact
    const A = CG.pt('A', 1, 3), B = CG.pt('B', 5, 7);
    expect(CG.isApproximate(A)).toBe(false);
    // everything computed from it is approximate, and equals the c12.19 (legacy) result exactly
    const OA = OLD.pt('A', 1, 3), OP = OLD.pt('P', 2.6, 1);
    const d2 = CG.distanceSquared(A, P);
    expect(CG.isApproximate(d2)).toBe(true);
    expect(J(d2)).toBe(J(OLD.distanceSquared(OA, OP)));
    const m = CG.midpoint(A, P);
    expect(CG.isApproximate(m)).toBe(true);
    expect(J(m)).toBe(J(OLD.midpoint(OA, OP)));
    expect(CG.isApproximate(CG.distance(A, P))).toBe(true);
    expect(J(CG.distance(A, P))).toBe(J(OLD.distance(OA, OP)));
    expect(J(CG.ratioOf(A, B, P))).toBe(J(OLD.ratioOf(OA, OLD.pt('B', 5, 7), OP)));
    // exact inputs stay exact, and the record is invisible to serialization
    expect(CG.isApproximate(CG.midpoint(A, B))).toBe(false);
    expect(Object.keys(P.x)).toEqual(['num', 'den']);
  });

  it('A2 · the recorded limitation: a field-by-field copy loses the record (documented, not hidden)', () => {
    const P = CG.pt('P', 2.6, 1);
    const copy = { num: P.x.num, den: P.x.den };
    expect(CG.isApproximate(copy)).toBe(false);
    const doc = fs.readFileSync(path.resolve(SRC, '../../docs/COORDINATE_GEOMETRY_ARITHMETIC_CONTRACT.md'), 'utf8');
    expect(doc).toMatch(/§7|7\. Approximate provenance/);
    expect(doc).toMatch(/copies the fields/);
  });

  it('A3 · the c12.20 ratio regression reproduces on the raw exact core, and the live module does not show it', () => {
    // The Class 10 case: t = (x − 1)/4 with x = 2.6 as its binary value has denominator 2^53 + …; the exact core refuses it
    const x = q(5854679515581645, 2251799813685248);
    let code = '';
    try { rDiv(rSub(x, q(1)), q(4)); } catch (e) { code = (e as ExactRationalError).code; }
    expect(code).toBe('OUT_OF_SAFE_RANGE');
    // the live module: the point is approximate, so the legacy decision (null, as in c12.19) is used
    const P = CG.pt('P', 2.6, 99);
    expect(CG.ratioOf(CG.pt('A', 1, 3), CG.pt('B', 5, 7), P)).toBeNull();
    expect(OLD.ratioOf(OLD.pt('A', 1, 3), OLD.pt('B', 5, 7), OLD.pt('P', 2.6, 99))).toBeNull();
  });

  it('A4 · the 24 negative zeros in authored content: located, none from coordinateGeometry, invisible after serialization', () => {
    const found: string[] = [];
    const walk = (v: unknown, at: string) => {
      if (typeof v === 'number' && Object.is(v, -0)) found.push(at);
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
    };
    for (const a of allAuthoredSections()) walk(a, a.contentArtifactId);
    expect(found).toHaveLength(24);
    expect(found.some((f) => f.startsWith('ncert_lemh1_s2_'))).toBe(false); // c12.21: Chapter 2 samples normalize −0
    // every one is a sampled graph coordinate (points[].x / .y) or the inequality field b; none is a coordinate Rational
    for (const f of found) expect(f, f).toMatch(/\.points\[\d+\]\.[xy]$|\.inequality\.b$/);
    expect(found.some((f) => /\.(num|den)$/.test(f))).toBe(false);
    // the c12.19 module produced −0 for rational(0, −5); the live one gives 0; the JSON and text are identical
    expect(Object.is(OLD.rational(0, -5).num, -0)).toBe(true);
    expect(Object.is(CG.rational(0, -5).num, 0)).toBe(true);
    expect(J(CG.rational(0, -5))).toBe(J(OLD.rational(0, -5)));
    expect(CG.formatRational(CG.rational(0, -5))).toBe(OLD.formatRational(OLD.rational(0, -5)));
  });

  it('A5 · formatting of Rationals and radicals is unchanged', () => {
    const cases: Array<[number, number, number, number]> = [[0, 0, 3, 4], [1, 1, 4, 5], [-2, 3, 4, -1], [0, 0, 6, 0], [1, 2, 1, 2]];
    for (const [a, b, c, d] of cases) {
      const r = CG.distance(CG.pt('A', a, b), CG.pt('B', c, d));
      const o = OLD.distance(OLD.pt('A', a, b), OLD.pt('B', c, d));
      expect(CG.formatRadical(r)).toBe(OLD.formatRadical(o));
    }
    expect(CG.formatRadical(CG.distance(CG.pt('A', 0, 0), CG.pt('B', 2, 2)))).toBe('2√2'); // √8 = 2√2
    expect(CG.formatRational(CG.rational(6, -4))).toBe('-3/2');
  });

  it('A6 · principal-value reasoning cannot reach coordinateGeometry: inverseTrig imports none of it, directly or transitively', () => {
    const seen = new Set<string>();
    const visit = (file: string) => {
      if (seen.has(file)) return; seen.add(file);
      const src = fs.readFileSync(file, 'utf8');
      for (const m of src.matchAll(/from '(\.[^']+)'/g)) {
        const base = path.resolve(path.dirname(file), m[1]);
        const f = ['.ts', '.tsx', '/index.ts'].map((e) => base + e).find((x) => fs.existsSync(x));
        if (f) visit(f);
      }
    };
    visit(path.join(SRC, 'inverseTrig.ts'));
    const names = [...seen].map((f) => path.basename(f));
    expect(names).not.toContain('coordinateGeometry.ts');
    expect(names).toEqual(expect.arrayContaining(['inverseTrig.ts', 'exactRational.ts', 'angleMeasure.ts', 'specialAngles.ts', 'circularFunctions.ts']));
  });
});

// ===========================================================================
describe('c12.21 · B — exact angles (brief §5)', () => {
  it('B1 · normalization: equivalent fractions, negative denominators, zero and −0', () => {
    expect(piMultiple(2, 4)).toEqual(piMultiple(1, 2));
    expect(piMultiple(3, -6)).toEqual(piMultiple(-1, 2));
    expect(formatAngle(piMultiple(0, -3))).toBe('0');
    for (const f of INVERSE_NAMES) {
      const a = inverseOfForward(f, piMultiple(6, 18)), b = inverseOfForward(f, piMultiple(1, 3)), c = inverseOfForward(f, piMultiple(-2, -6));
      expect([J(a), J(c)]).toEqual([J(b), J(b)]);
    }
    expect(inverseOfForward('sin', piMultiple(0, -5))).toMatchObject({ kind: 'value', text: '0' });
  });

  it('B2 · large coefficients reduce exactly; the c12.20 Number-based reduction overflowed on them', () => {
    const big = [[MAX, 1], [MAX, 2], [MAX, 3], [MAX, 6], [MAX - 1, 7], [-MAX, 4], [MAX - 2, 9007199254740990]] as const;
    for (const [n, d] of big) for (const f of INVERSE_NAMES) {
      const t = fr(n, d);
      const want = oracleLarge(f, t);
      const got = asF(inverseOfForward(f, piMultiple(n, d)));
      expect(J(got, ), `${f} ${n}π/${d}`).toBe(J(want === 'undefined' ? 'undefined' : want));
    }
    // the c12.20 algorithm: t − (−1/2) was formed in the safe-integer core before reduction
    let code = '';
    try { rSub(q(MAX, 3), q(-1, 2)); } catch (e) { code = (e as ExactRationalError).code; }
    expect(code).toBe('OUT_OF_SAFE_RANGE');
    // an intermediate is never the limit: for safe inputs the reduced fraction always fits (its denominator divides d)
    for (const [n, d] of big) for (const f of INVERSE_NAMES) expect(inverseOfForward(f, piMultiple(n, d)).kind).not.toBe('representation_overflow');
  });

  it('B3 · interval membership is exact at and next to every branch boundary', () => {
    const e = 10 ** 15;
    for (const f of INVERSE_NAMES) {
      const b = BRANCH[f];
      for (const end of [b.lo, b.hi, ...(b.hole ? [b.hole] : [])]) for (const delta of [-1, 0, 1]) {
        // end + delta/(2·10^15), as an exact fraction
        const t = add(end, fr(delta, 2 * e));
        expect(inPrincipalRange(f, piMultiple(Number(t.n), Number(t.d))), `${f} ${t.n}/${t.d}`).toBe(inBranchOracle(f, t));
      }
    }
  });

  it('B4 · malformed angles are refused, not reduced', () => {
    expect(inverseOfForward('sin', { unit: 'radian', piNum: 0.5, piDen: 1 }).kind).toBe('malformed');
    expect(inverseOfForward('sin', { unit: 'radian', piNum: 1, piDen: 0 }).kind).toBe('malformed');
    expect(inverseOfForward('cos', { unit: 'radian', piNum: 2 ** 60, piDen: 3 }).kind).toBe('malformed');
  });
});

// ===========================================================================
describe('c12.21 · C — the six branches, from independent fixtures (brief §6)', () => {
  it('C1 · domains: hand-written predicates on a grid of rationals and radicals', () => {
    const pred: Record<InverseName, (v: number) => boolean> = {
      sin: (v) => v >= -1 && v <= 1, cos: (v) => v >= -1 && v <= 1, tan: () => true, cot: () => true,
      sec: (v) => v <= -1 || v >= 1, cosec: (v) => v <= -1 || v >= 1,
    };
    let n = 0;
    for (let p = -9; p <= 9; p += 1) for (const d of [1, 2, 3, 4, 7]) for (const k of [1, 2, 3]) {
      const x = specialArgument(p, d, k)!;
      const v = (p / d) * Math.sqrt(k);
      // exact boundary values (|x| = 1) never rely on the float: decide them from p²k = d²
      const onBoundary = p * p * k === d * d;
      const want = onBoundary ? true : pred.sin(v) ? 'in' : 'out';
      for (const f of INVERSE_NAMES) {
        const exp = onBoundary ? true : pred[f](v);
        expect(inDomain(f, x), `${f} ${p}/${d}√${k}`).toBe(exp);
        n += 1;
      }
      void want;
    }
    expect(n).toBe(19 * 5 * 3 * 6);
  });

  it('C2 · ranges: hand-written predicates at every multiple of π/12 in [−2π, 2π]', () => {
    for (let k = -24; k <= 24; k += 1) for (const f of INVERSE_NAMES) expect(inPrincipalRange(f, piMultiple(k, 12)), `${f} ${k}π/12`).toBe(inBranchOracle(f, fr(k, 12)));
  });

  it('C3 · the table: no infinity as an endpoint, two pieces for the reciprocal domains, one hole in each reciprocal range', () => {
    const s = JSON.stringify(BRANCH_TABLE);
    expect(s).not.toMatch(/Infinity|null|NaN|∞/);
    const row = (f: InverseName) => BRANCH_TABLE.find((r) => r.name === f)!;
    for (const f of ['sec', 'cosec'] as const) {
      expect(row(f).domain.pieces).toHaveLength(2);
      expect(row(f).domain.pieces[0].lower).toBe('unbounded');
      expect(row(f).domain.pieces[1].upper).toBe('unbounded');
      expect(row(f).range.pieces).toHaveLength(2);
      expect(row(f).range.pieces.map((p) => [p.lower !== 'unbounded' && p.lower.closed, p.upper !== 'unbounded' && p.upper.closed]))
        .toEqual([[true, false], [false, true]]);
    }
    for (const f of ['tan', 'cot'] as const) expect(row(f).domain.pieces).toEqual([{ lower: 'unbounded', upper: 'unbounded' }]);
  });
});

// ===========================================================================
describe('c12.21 · D — singularities and failure kinds (brief §7, §10)', () => {
  it('D1 · every undefined original-function input is refused, including its periodic copies', () => {
    const cases: Array<[InverseName, number, number]> = [
      ['tan', 1, 2], ['tan', -1, 2], ['cot', 0, 1], ['cot', 1, 1], ['sec', 1, 2], ['sec', 3, 2], ['cosec', 0, 1], ['cosec', 1, 1],
      ['tan', 5, 2], ['tan', -301, 2], ['cot', -3, 1], ['cot', 1000, 1], ['sec', -1, 2], ['sec', 99, 2], ['cosec', 2, 1], ['cosec', -7, 1],
      ['tan', MAX, 2], ['cot', MAX, 1], ['sec', -MAX, 2], ['cosec', -MAX, 1],
    ];
    for (const [f, n, d] of cases) expect(inverseOfForward(f, piMultiple(n, d)).kind, `${f}(${n}π/${d})`).toBe('forward_undefined');
    // the same angles ARE fine for the functions that are defined there
    expect(inverseOfForward('sin', piMultiple(1, 2))).toMatchObject({ kind: 'value', text: 'π/2' });
    expect(inverseOfForward('cos', piMultiple(1, 1))).toMatchObject({ kind: 'value', text: 'π' });
  });

  it('D2 · five different failures stay different: original input, inverse input, evaluator limit, malformed data, overflow', () => {
    expect(inverseOfForward('tan', piMultiple(1, 2)).kind).toBe('forward_undefined');
    expect(principalValue('sin', specialArgument(2)!).kind).toBe('outside_domain');
    expect(principalValue('sin', specialArgument(1, 3)!).kind).toBe('unsupported');
    expect(principalValue('sin', { p: 1, q: 0, k: 1 }).kind).toBe('malformed');
    expect(principalValue('sin', { p: 1, q: 4, k: MAX_RADICAND * 2 }).kind).toBe('representation_overflow');
    // defined-but-unsupported, for every function, is never called outside the domain
    const definedUnsupported: Array<[InverseName, number, number]> = [['sin', 1, 3], ['cos', -1, 3], ['tan', 2, 1], ['cot', -5, 1], ['sec', 3, 1], ['cosec', -3, 1]];
    for (const [f, p, d] of definedUnsupported) {
      const r = principalValue(f, specialArgument(p, d)!);
      expect(r.kind, f).toBe('unsupported');
      expect(r.kind !== 'value' && r.reason, f).toMatch(/is defined/);
    }
    const undefinedIn: Array<[InverseName, number, number]> = [['sin', 2, 1], ['cos', -3, 2], ['sec', 1, 2], ['cosec', 0, 1], ['sec', -1, 3], ['cosec', 2, 3]];
    for (const [f, p, d] of undefinedIn) expect(principalValue(f, specialArgument(p, d)!).kind, f).toBe('outside_domain');
    for (const f of INVERSE_NAMES) for (const r of [principalValue(f, specialArgument(1, 3)!), inverseOfForward(f, piMultiple(1, 2))]) expect(J(r)).not.toMatch(/NaN|Infinity|\[object/);
  });
});

// ===========================================================================
describe('c12.21 · E — independent principal-value oracles (brief §8)', () => {
  it('E1 · the brief’s values, the seven standard values and 3π/5', () => {
    const t = (f: InverseName, n: number, d: number) => { const r = inverseOfForward(f, piMultiple(n, d)); return r.kind === 'value' ? r.text : r.kind; };
    expect([t('sin', 7, 6), t('cos', 7, 6), t('tan', 7, 6), t('cot', -1, 4), t('sec', 4, 3), t('cosec', 7, 6), t('sin', 3, 5)])
      .toEqual(['−π/6', '5π/6', 'π/6', '3π/4', '2π/3', '−π/6', '2π/5']);
    const v = (f: InverseName, p: number, d = 1) => { const r = principalValue(f, specialArgument(p, d)!); return r.kind === 'value' ? r.text : r.kind; };
    expect([v('sin', 1, 2), v('sin', -1, 2), v('cos', -1, 2), v('tan', -1), v('cot', -1), v('sec', -2), v('cosec', -2)])
      .toEqual(['π/6', '−π/6', '2π/3', '−π/4', '3π/4', '2π/3', '−π/6']);
  });

  it('E2 · a reproducible rational-angle grid: the production result equals the symmetry oracle, lies in the branch, and keeps the value', () => {
    const grid: Array<[number, number]> = [];
    for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 12, 360]) for (let n = -3 * d - 1; n <= 3 * d + 1; n += 1) grid.push([n, d]);
    // nonstandard and boundary-hugging angles: 1/2 ± 10⁻⁹, 1 ± 10⁻⁹, 0 ± 10⁻⁹, several periods away
    for (const base of [0, 1, 2, -1]) for (const m of [-1, 1]) grid.push([base * 2 * 10 ** 9 + m, 2 * 10 ** 9], [(2 * base + 1) * 10 ** 9 + m, 2 * 10 ** 9]);
    grid.push([1000003, 7], [-1000003, 11], [355, 113], [-22, 7]);
    let compared = 0, undefinedCount = 0;
    for (const [n, d] of grid) for (const f of INVERSE_NAMES) {
      const t = fr(n, d);
      const want = oracleLarge(f, t);
      const got = asF(inverseOfForward(f, piMultiple(n, d)));
      expect(J(got), `${f} ${n}π/${d}`).toBe(J(want));
      if (want === 'undefined') { undefinedCount += 1; continue; }
      // 1. in the branch (exact), 2. the same value of f (numeric supplement where the value is finite)
      expect(inBranchOracle(f, want as F)).toBe(true);
      const a = (Number(n) / Number(d)) * Math.PI, b = (Number((want as F).n) / Number((want as F).d)) * Math.PI;
      const va = fwdNum[f](a), vb = fwdNum[f](b);
      if (Number.isFinite(va) && Math.abs(va) < 1e6) expect(Math.abs(va - vb) / Math.max(1, Math.abs(va)), `${f} ${n}/${d}`).toBeLessThan(1e-6);
      compared += 1;
    }
    expect(compared + undefinedCount).toBe(grid.length * 6);
    expect(undefinedCount).toBeGreaterThan(50);
    // a finite grid: no claim is made about every rational angle
  });
});

// ===========================================================================
describe('c12.21 · F — the limited radical values (brief §9)', () => {
  it('F1 · normalization, signs, zero, equivalent forms and reciprocals', () => {
    expect(exactSpecial(2, 4, 2)).toEqual(exactSpecial(1, 2, 2));          // 2√2/4 = √2/2
    expect(exactSpecial(1, 6, 12)).toEqual({ p: 1, q: 3, k: 3 });          // √12/6 = √3/3
    expect(exactSpecial(1, 1, 8)).toEqual({ p: 2, q: 1, k: 2 });           // √8 = 2√2
    expect(exactSpecial(1, -2, 3)).toEqual({ p: -1, q: 2, k: 3 });         // sign moves to p
    expect(exactSpecial(0, 5, 7)).toEqual({ p: 0, q: 1, k: 1 });           // zero has one form
    expect(exactSpecial(3, 3, 4)).toEqual({ p: 2, q: 1, k: 1 });           // √4 is rational: k = 1
    expect(divideExact(exactSpecial(1, 1, 1), exactSpecial(1, 2, 2))).toEqual({ p: 1, q: 1, k: 2 }); // 1/(√2/2) = √2
    expect(divideExact(exactSpecial(2, 1, 1), exactSpecial(1, 1, 3))).toEqual({ p: 2, q: 3, k: 3 }); // 2/√3 = 2√3/3
    expect(divideExact(exactSpecial(1, 1, 1), exactSpecial(0, 1, 1))).toBeNull();
  });

  it('F2 · equivalent forms give the same principal value; rational versus irrational is exact', () => {
    for (const f of ['sin', 'cos'] as const) expect(principalValue(f, specialArgument(2, 4, 2)!)).toEqual(principalValue(f, specialArgument(1, 2, 2)!));
    expect(principalValue('tan', specialArgument(1, 6, 12)!)).toEqual(principalValue('tan', specialArgument(1, 3, 3)!));
    expect(principalValue('sec', specialArgument(4, 6, 3)!)).toMatchObject({ kind: 'value', text: 'π/6' }); // 4√3/6 = 2√3/3
    // √2 against its decimal neighbours, exactly
    expect(compareSpecialToRational(exactSpecial(1, 1, 2), q(14142135623, 10 ** 10))).toBe(1);
    expect(compareSpecialToRational(exactSpecial(1, 1, 2), q(14142135624, 10 ** 10))).toBe(-1);
    // √4/2 is the rational 1 and is in the domain boundary exactly
    expect(principalValue('sin', specialArgument(1, 2, 4)!)).toMatchObject({ kind: 'value', text: 'π/2' });
  });

  it('F3 · malformed and unrepresentable values are refused, never approximated', () => {
    for (const [a, b, c] of [[1, 0, 2], [1, 2, 0], [1.5, 2, 2], [1, 2, -3], [1, 2, 2.5], [2 ** 60, 1, 1]]) expect(specialArgument(a, b, c), J([a, b, c])).toBeNull();
    expect(specialArgument(1, 1, MAX_RADICAND + 1)).toBeNull();
    // no supported form for a sum such as 1 + √2: the type cannot hold it, and a rational stand-in is unsupported, not rounded
    expect(principalValue('tan', specialArgument(24142, 10000)!).kind).toBe('unsupported');
  });
});

// keep the unused helper referenced for clarity of the oracle code
void rAdd;
