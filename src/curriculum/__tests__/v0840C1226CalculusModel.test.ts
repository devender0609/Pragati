// v0.84.0-c12.26 checkpoint 134 — Stage A: the calculus pilot's expression core and continuity model (brief §6–§21).
// Expected results come from TEST-LOCAL reasoning: BigInt fractions, functions built from KNOWN factorizations (so the
// multiplicity of every root is known by construction), hand-derived NCERT-style fixtures, and the power rule computed
// on coefficients here — never from continuity.ts or calculusExpression.ts helpers. Not exhaustive over real functions.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as E from '../calculusExpression';
import * as C from '../continuity';
import { markApproximate } from '../exactProvenance';
import type { Rational } from '../exactRational';

type F = [bigint, bigint];
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const f_ = (n: bigint, d = 1n): F => { if (d < 0n) { n = -n; d = -d; } const k = g(n, d) || 1n; return [n / k, d / k]; };
const fa = (x: F, y: F): F => f_(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const fm = (x: F, y: F): F => f_(x[0] * y[0], x[1] * y[1]);
const fq = (x: F, y: F): F => f_(x[0] * y[1], x[1] * y[0]);
const R = (n: number, d = 1): Rational => ({ num: n, den: d });
const eqR = (r: Rational, x: F) => BigInt(r.num) === x[0] && BigInt(r.den) === x[1];
const x = E.v();
const code = (fn: () => unknown) => { try { fn(); return 'OK'; } catch (e) { return (e as { code?: string }).code ?? `UNTYPED:${(e as Error).message}`; } };
const COUNTS: Record<string, number> = {}; const tally = (k: string, n = 1) => { COUNTS[k] = (COUNTS[k] ?? 0) + n; };
let seed = 20261211; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; const ri = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
const GEN = { rationalFunctions: 300, polynomials: 200, stepFunctions: 150, rootsRange: [-4, 4], coefficientRange: [-6, 6] } as const;

/** (x − r) as an expression, and a product of such factors with a constant */
const lin = (r: number) => E.sub(x, E.num(r));
const prodOf = (k: number, roots: number[]) => roots.reduce<E.Expr>((acc, r) => E.mul(acc, lin(r)), E.num(k));
/** independent value of k·Π(c − r) */
const prodAt = (k: number, roots: number[], c: number): F => roots.reduce<F>((acc, r) => fm(acc, [BigInt(c - r), 1n]), [BigInt(k), 1n]);

describe('c12.26 · V — the typed expression contract (brief §6–§7)', () => {
  it('V1 · malformed and unsupported structures are refused with typed codes (implementation limits named as such)', () => {
    const deep = (n: number): E.Expr => (n === 0 ? x : E.neg(deep(n - 1)));
    const cyc: Record<string, unknown> = { op: 'neg' }; cyc.arg = cyc;
    const cases: [unknown, string, string][] = [
      [null, 'x', 'MISSING_OPERAND'], [{ op: 'sqrt', arg: x }, 'x', 'UNKNOWN_OPERATOR'], [{ op: 'add', left: x }, 'x', 'MISSING_OPERAND'],
      [cyc, 'x', 'CYCLIC_EXPRESSION'], [E.v('y'), 'x', 'UNBOUND_VARIABLE'], [{ op: 'var', name: 'xy' }, 'x', 'MALFORMED_VARIABLE'], [x, 'X1', 'MALFORMED_VARIABLE'],
      [{ op: 'pow', base: x, exponent: -1 }, 'x', 'INVALID_EXPONENT'], [{ op: 'pow', base: x, exponent: 1.5 }, 'x', 'INVALID_EXPONENT'], [{ op: 'pow', base: x, exponent: 13 }, 'x', 'INVALID_EXPONENT'],
      [{ op: 'const', value: { num: 0.5, den: 1 } }, 'x', 'NON_EXACT_CONSTANT'], [{ op: 'const', value: { num: 2, den: 4 } }, 'x', 'NON_EXACT_CONSTANT'], [{ op: 'const', value: { num: 1, den: 0 } }, 'x', 'NON_EXACT_CONSTANT'],
      [{ op: 'const', value: markApproximate({ num: 1, den: 3 }) }, 'x', 'APPROXIMATE_CONSTANT'], [deep(30), 'x', 'RESOURCE_LIMIT'],
    ];
    for (const [e, varName, want] of cases) { expect(code(() => E.validateExpr(e, varName)), JSON.stringify(want)).toBe(want); tally('validationCases'); }
    let wide: E.Expr = x; for (let k = 0; k < 120; k++) wide = E.add(wide, x);
    expect(code(() => E.fn(wide))).toBe('RESOURCE_LIMIT');
  });
  it('V2 · the variable is explicit: evaluation points, constants and piecewise conditions are separate objects', () => {
    const f = E.fn(E.add(E.mul(E.num(2), E.v('t')), E.num(3)), 't');
    expect(C.valueAt(f, 1)).toEqual({ kind: 'EXACT_VALUE', value: R(5) });
    expect(code(() => E.fn(E.add(E.v('t'), x), 't'))).toBe('UNBOUND_VARIABLE');
    expect(code(() => C.valueAt(f, 0.5 as never))).toBe('MALFORMED_POINT');
    expect(code(() => C.valueAt(f, markApproximate({ num: 1, den: 2 }) as never))).toBe('MALFORMED_POINT');
    expect(code(() => E.combine(E.fn(x), 'add', f))).toBe('UNBOUND_VARIABLE');
  });
  it('V3 · piecewise conditions: missing, empty and overlapping ones are refused; touching closed/open ends are allowed; gaps stay outside the domain', () => {
    expect(code(() => C.piecewise([]))).toBe('MALFORMED_PIECEWISE');
    expect(code(() => C.piecewise([[undefined as never, x]]))).toBe('MALFORMED_PIECEWISE');
    expect(code(() => C.piecewise([[{ lo: R(2), loClosed: false, hi: R(1), hiClosed: false }, x]]))).toBe('MALFORMED_PIECEWISE');
    expect(code(() => C.piecewise([[{ lo: null, loClosed: true, hi: R(1), hiClosed: false }, x]]))).toBe('MALFORMED_PIECEWISE');
    expect(code(() => C.piecewise([[C.below(1, true), x], [C.above(1, true), x]]))).toBe('PIECEWISE_OVERLAP'); // agree at 1, still refused
    expect(code(() => C.piecewise([[C.between(0, 2, true, true), x], [C.at(1), E.num(5)]]))).toBe('PIECEWISE_OVERLAP');
    expect(code(() => C.piecewise([[C.below(1, true), x], [C.above(1, false), x]]))).toBe('OK');
    const gap = C.piecewise([[C.below(0, false), x], [C.above(1, false), x]]);
    expect(C.valueAt(gap, R(1, 2))).toEqual({ kind: 'UNDEFINED', reason: 'NOT_IN_ANY_PIECE' });
    expect(C.continuityAt(gap, R(1, 2)).verdict).toBe('NOT_IN_DOMAIN');
  });
});

describe('c12.26 · X — exact evaluation versus approximation (brief §8–§9)', () => {
  it('X1 · exact values, zero denominators, greatest integer of negative fractions, and the representation limit', () => {
    expect(C.valueAt(E.fn(E.div(E.num(1), E.sub(x, E.num(2)))), 2)).toEqual({ kind: 'UNDEFINED', reason: 'DIVISION_BY_ZERO' });
    expect(C.valueAt(E.fn(E.floor(x)), R(-1, 3))).toEqual({ kind: 'EXACT_VALUE', value: R(-1) });
    expect(C.valueAt(E.fn(E.floor(x)), R(-2))).toEqual({ kind: 'EXACT_VALUE', value: R(-2) });
    expect(C.valueAt(E.fn(E.pow(x, 12)), R(2 ** 5))).toEqual({ kind: 'REPRESENTATION_LIMIT' }); // 2^60 exists, cannot be stored
    expect(C.valueAt(E.fn(E.div(E.num(1), x)), R(1, 3))).toEqual({ kind: 'EXACT_VALUE', value: R(3) });
  });
  it('X2 · approximateAt is a float for drawing only; it never feeds a verdict (the model refuses floats as points)', () => {
    expect(E.approximateExpr(E.div(E.num(1), x), 0)).toBeNull();
    expect(E.approximateExpr(E.div(E.num(1), x), 0.1)).toBeCloseTo(10);
    const src = fs.readFileSync(path.join(process.cwd(), 'src/curriculum/continuity.ts'), 'utf8');
    expect(src).not.toMatch(/approximateExpr|Math\.(abs|floor)\(|parseFloat|\/ \d+\.\d/);
  });
});

describe('c12.26 · O — independent oracles for limits, continuity and derivatives (brief §10–§20)', () => {
  it('O1 · generated rational functions with KNOWN root multiplicities: every one-sided limit and both infinities', () => {
    for (let t = 0; t < GEN.rationalFunctions; t++) {
      const c = ri(-4, 4), m = ri(0, 3), n = ri(0, 3), kp = ri(1, 5) * (rnd() < 0.5 ? -1 : 1), kq = ri(1, 5) * (rnd() < 0.5 ? -1 : 1);
      const other = () => { let r = ri(-4, 4); while (r === c) r = ri(-4, 4); return r; };
      const pr = [...Array(m).fill(c), ...Array(ri(0, 2)).fill(0).map(other)], qr = [...Array(n).fill(c), ...Array(ri(0, 2)).fill(0).map(other)];
      const f = E.fn(E.div(prodOf(kp, pr), prodOf(kq, qr)));
      const pRest = pr.filter((r) => r !== c), qRest = qr.filter((r) => r !== c);
      const rest = fq(prodAt(kp, pRest, c), prodAt(kq, qRest, c));
      for (const side of ['left', 'right'] as const) {
        const L = C.oneSidedLimit(f, c, side);
        if (m > n) expect(L).toEqual({ kind: 'FINITE', value: R(0) });
        else if (m === n) { expect(L.kind).toBe('FINITE'); expect(eqR((L as { value: Rational }).value, rest)).toBe(true); }
        else {
          const sign = (rest[0] > 0n ? 1 : -1) * (side === 'left' && (n - m) % 2 === 1 ? -1 : 1);
          expect(L.kind).toBe(sign > 0 ? 'POSITIVE_INFINITY' : 'NEGATIVE_INFINITY');
        }
        tally(`limit_${L.kind}`);
      }
      // value at c: defined exactly when no denominator factor vanishes there
      expect(C.valueAt(f, c).kind).toBe(n > 0 ? 'UNDEFINED' : 'EXACT_VALUE');
      tally('rationalFunctions');
    }
    expect(COUNTS.limit_POSITIVE_INFINITY).toBeGreaterThan(10); expect(COUNTS.limit_NEGATIVE_INFINITY).toBeGreaterThan(10);
  });
  it('O2 · generated polynomials: the derivative at c from the difference quotient equals the coefficient power rule', () => {
    for (let t = 0; t < GEN.polynomials; t++) {
      const deg = ri(0, 5), coef = Array.from({ length: deg + 1 }, () => ri(-6, 6)), c = ri(-3, 3);
      let e: E.Expr = E.num(coef[0]); for (let k = 1; k <= deg; k++) e = E.add(e, E.mul(E.num(coef[k]), E.pow(x, k)));
      let d: F = [0n, 1n]; for (let k = 1; k <= deg; k++) d = fa(d, [BigInt(k * coef[k]) * BigInt(c) ** BigInt(k - 1), 1n]);
      const r = C.differentiabilityAt(E.fn(e), c);
      expect(r.verdict).toBe('DIFFERENTIABLE');
      expect(eqR((r as { derivative: Rational }).derivative, d)).toBe(true);
      expect(C.continuityAt(E.fn(e), c).verdict).toBe('CONTINUOUS');
      tally('polynomials');
    }
  });
  it('O3 · generated step functions: value, left and right limits and the verdict at every break, by construction', () => {
    for (let t = 0; t < GEN.stepFunctions; t++) {
      const b = ri(-3, 3), lv = ri(-4, 4), rv = ri(-4, 4), mid = ri(-4, 4), kind = ri(0, 2); // 0: left closed, 1: right closed, 2: isolated value
      const f = kind === 0 ? C.piecewise([[C.below(b, true), E.num(lv)], [C.above(b, false), E.num(rv)]])
        : kind === 1 ? C.piecewise([[C.below(b, false), E.num(lv)], [C.above(b, true), E.num(rv)]])
          : C.piecewise([[C.below(b, false), E.num(lv)], [C.at(b), E.num(mid)], [C.above(b, false), E.num(rv)]]);
      const val = kind === 0 ? lv : kind === 1 ? rv : mid;
      expect(C.valueAt(f, b)).toEqual({ kind: 'EXACT_VALUE', value: R(val) });
      expect(C.oneSidedLimit(f, b, 'left')).toEqual({ kind: 'FINITE', value: R(lv) });
      expect(C.oneSidedLimit(f, b, 'right')).toEqual({ kind: 'FINITE', value: R(rv) });
      const v = C.continuityAt(f, b);
      const want = lv !== rv ? 'LIMIT_DOES_NOT_EXIST' : lv !== val ? 'LIMIT_DIFFERS_FROM_VALUE' : null;
      if (want) expect(v).toMatchObject({ verdict: 'DISCONTINUOUS', because: want }); else expect(v.verdict).toBe('CONTINUOUS');
      tally(`step_${want ?? 'CONTINUOUS'}`); tally('stepFunctions');
    }
  });
  it('O4 · fixtures A–F (brief §14), each re-derived by hand', () => {
    const A = E.fn(E.div(E.sub(E.pow(x, 2), E.num(1)), E.sub(x, E.num(1)))); // (x²−1)/(x−1)
    expect(C.valueAt(A, 1)).toEqual({ kind: 'UNDEFINED', reason: 'DIVISION_BY_ZERO' });
    expect(C.limitAt(A, 1)).toEqual({ kind: 'FINITE', value: R(2) });
    expect(C.continuityAt(A, 1)).toEqual({ verdict: 'NOT_IN_DOMAIN', reason: 'DIVISION_BY_ZERO' });
    const B = C.piecewise([[C.below(1, false), A.expr], [C.at(1), E.num(2)], [C.above(1, false), A.expr]]);
    expect(C.continuityAt(B, 1)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'BOTH_SIDES', value: R(2) });
    const Cf = C.piecewise([[C.below(1, false), A.expr], [C.at(1), E.num(3)], [C.above(1, false), A.expr]]);
    expect(C.continuityAt(Cf, 1)).toMatchObject({ verdict: 'DISCONTINUOUS', because: 'LIMIT_DIFFERS_FROM_VALUE', value: R(3), left: { kind: 'FINITE', value: R(2) } });
    const D = C.piecewise([[C.below(0, false), E.num(0)], [C.above(0, true), E.num(1)]]);
    expect(C.limitAt(D, 0)).toEqual({ kind: 'DOES_NOT_EXIST', left: { kind: 'FINITE', value: R(0) }, right: { kind: 'FINITE', value: R(1) } });
    expect(C.continuityAt(D, 0)).toMatchObject({ verdict: 'DISCONTINUOUS', because: 'LIMIT_DOES_NOT_EXIST' });
    const Ef = E.fn(E.abs(x));
    expect(C.continuityAt(Ef, 0).verdict).toBe('CONTINUOUS');
    expect(C.oneSidedDerivative(Ef, 0, 'left')).toEqual({ kind: 'FINITE', value: R(-1) });
    expect(C.oneSidedDerivative(Ef, 0, 'right')).toEqual({ kind: 'FINITE', value: R(1) });
    expect(C.differentiabilityAt(Ef, 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'ONE_SIDED_DERIVATIVES_DIFFER' });
    expect(C.differentiabilityAt(E.fn(E.pow(x, 2)), 2)).toMatchObject({ verdict: 'DIFFERENTIABLE', derivative: R(4) }); // (x²−4)/(x−2) = x + 2 → 4
  });
  it('O5 · domain preservation: cancelling (x − 1) keeps x = 1 excluded; the bare simplified rule is a different function', () => {
    const A = E.fn(E.div(E.sub(E.pow(x, 2), E.num(1)), E.sub(x, E.num(1))));
    const k = C.cancelCommonFactor(A, 1);
    expect(E.formatExpr(k.simplifiedRule)).toBe('x + 1');
    expect(C.valueAt(k.restricted, 1).kind).toBe('UNDEFINED');
    expect(C.valueAt(E.fn(k.simplifiedRule), 1)).toEqual({ kind: 'EXACT_VALUE', value: R(2) });
    for (const t of [-3, R(1, 2), R(3, 2), 5]) expect(C.valueAt(k.restricted, t)).toEqual(C.valueAt(A, t)); // equal on the original domain
    expect(C.limitAt(k.restricted, 1)).toEqual(C.limitAt(A, 1));
    expect(code(() => C.cancelCommonFactor(E.fn(E.div(E.num(1), x)), 2))).toBe('MALFORMED_EXPRESSION');
  });
  it('O6 · infinite and one-sided limits; endpoints; isolated points; supported versus unsupported reasoning', () => {
    const rec = E.fn(E.div(E.num(1), x));
    expect(C.oneSidedLimit(rec, 0, 'left')).toEqual({ kind: 'NEGATIVE_INFINITY' });
    expect(C.oneSidedLimit(rec, 0, 'right')).toEqual({ kind: 'POSITIVE_INFINITY' });
    expect(C.limitAt(E.fn(E.div(E.num(1), E.pow(x, 2))), 0)).toEqual({ kind: 'POSITIVE_INFINITY' });
    expect(C.limitAt(E.fn(E.div(E.abs(x), x)), 0).kind).toBe('DOES_NOT_EXIST');
    const seg = C.piecewise([[C.between(0, 1, true, true), E.pow(x, 2)]]);
    expect(C.continuityAt(seg, 0)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'RIGHT_SIDE_AT_LEFT_END', left: null });
    expect(C.continuityAt(seg, 1)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'LEFT_SIDE_AT_RIGHT_END', right: null });
    expect(C.continuityAt(C.piecewise([[C.at(3), E.num(7)]]), 3)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'ISOLATED_POINT' });
    // unsupported is never reported as undefined or nonexistent
    const u = C.limitAt(E.fn(E.floor(E.div(E.num(1), x))), 0);
    expect(u.kind).toBe('UNSUPPORTED');
    expect(C.continuityAt(E.fn(E.add(E.floor(E.div(E.num(1), x)), E.num(0))), 0).verdict).toBe('NOT_IN_DOMAIN');
    expect(C.continuityAt(C.piecewise([[C.below(0, false), E.floor(E.div(E.num(1), x))], [C.above(0, true), E.num(0)]]), 0).verdict).toBe('UNSUPPORTED');
  });
  it('O7 · greatest integer and modulus by side resolution: [x] at integers and non-integers, |x|/x, [x²] at 1', () => {
    const fl = E.fn(E.floor(x));
    for (let c = -3; c <= 3; c++) { expect(C.continuityAt(fl, c)).toMatchObject({ verdict: 'DISCONTINUOUS', left: { value: R(c - 1) }, right: { value: R(c) } }); tally('floorIntegerPoints'); }
    for (const c of [R(1, 2), R(-7, 3), R(5, 4)]) expect(C.continuityAt(fl, c).verdict).toBe('CONTINUOUS');
    const fl2 = E.fn(E.floor(E.pow(x, 2)));
    expect(C.oneSidedLimit(fl2, 1, 'left')).toEqual({ kind: 'FINITE', value: R(0) });
    expect(C.oneSidedLimit(fl2, 1, 'right')).toEqual({ kind: 'FINITE', value: R(1) });
    expect(C.oneSidedLimit(fl2, 0, 'left')).toEqual({ kind: 'FINITE', value: R(0) }); // x² → 0 from above on both sides
  });
});

describe('c12.26 · L — algebra and composition of continuous functions (brief §16)', () => {
  it('L1 · sums, products and quotients; the quotient needs a nonzero denominator', () => {
    const f = E.fn(E.add(E.pow(x, 3), E.pow(x, 2))), gq = E.fn(E.sub(x, E.num(2)));
    expect(C.continuityOnDomain(E.combine(f, 'div', gq)).continuousOnDomain).toBe(true);
    expect(C.continuityAt(E.combine(f, 'div', gq), 2).verdict).toBe('NOT_IN_DOMAIN'); // g = 0 there: not in the domain
    expect(C.algebraCertificate(E.combine(f, 'mul', gq).expr).certified).toBe(true);
  });
  it('L2 · two discontinuous functions can combine into a continuous one; a failed certificate is not a proof of discontinuity', () => {
    const fl = E.fn(E.floor(x)), mfl = E.fn(E.neg(E.floor(x)));
    const s = E.combine(fl, 'add', mfl);
    expect(C.algebraCertificate(s.expr).certified).toBe(false);
    for (const c of [-1, 0, 1, R(1, 2)]) expect(C.continuityAt(s, c).verdict).toBe('CONTINUOUS');
    expect(C.continuityOnDomain(s).continuousOnDomain).toBeNull(); // undecided globally, NOT "discontinuous"
    // x − [x] and [x] are each discontinuous at integers; their sum x is continuous
    const s2 = E.combine(E.fn(E.sub(x, E.floor(x))), 'add', fl);
    for (const c of [-2, 1, 3]) expect(C.continuityAt(s2, c).verdict).toBe('CONTINUOUS');
  });
  it('L3 · composition: |1 − x + |x|| (NCERT Example 20 form) and |x² − 4| are continuous everywhere; composite domains are preserved', () => {
    const inner = E.fn(E.add(E.sub(E.num(1), x), E.abs(x))), outer = E.fn(E.abs(x));
    const comp = E.compose(outer, inner);
    expect(E.formatExpr(comp.expr)).toBe('|1 − x + |x||');
    expect(C.continuityOnDomain(comp).continuousOnDomain).toBe(true);
    for (const c of [-2, 0, R(1, 2), 1, 3]) expect(C.continuityAt(comp, c).verdict).toBe('CONTINUOUS');
    const recip = E.fn(E.div(E.num(1), x)), sq = E.fn(E.sub(E.pow(x, 2), E.num(4)));
    const rc = E.compose(recip, sq); // 1/(x² − 4): domain excludes ±2 by composition
    expect(C.valueAt(rc, 2).kind).toBe('UNDEFINED'); expect(C.valueAt(rc, -2).kind).toBe('UNDEFINED');
    expect(C.continuityAt(rc, 0).verdict).toBe('CONTINUOUS');
  });
  it('L4 · piecewise on the whole domain: discontinuities only at the boundaries that fail; points outside the domain are not discontinuities', () => {
    const ex10 = C.piecewise([[C.below(1, true), E.add(x, E.num(2))], [C.above(1, false), E.sub(x, E.num(2))]]);
    expect(C.continuityOnDomain(ex10)).toMatchObject({ continuousOnDomain: false, discontinuities: [R(1)] });
    const ex12 = C.piecewise([[C.below(0, false), E.add(x, E.num(2))], [C.above(0, false), E.add(E.neg(x), E.num(2))]]);
    expect(C.continuityOnDomain(ex12)).toMatchObject({ continuousOnDomain: true, discontinuities: [] });
    const ex13 = C.piecewise([[C.below(0, false), E.pow(x, 2)], [C.above(0, true), x]]);
    expect(C.continuityOnDomain(ex13).continuousOnDomain).toBe(true);
  });
});

describe('c12.26 · D — introductory differentiability (brief §17–§19)', () => {
  const pw = (l: E.Expr, r: E.Expr, valueRight = true) => C.piecewise([[C.below(0, !valueRight), l], [C.above(0, valueRight), r]]);
  it('D1 · one-sided derivatives agree → differentiable; differ → corner; both use the ACTUAL f(0)', () => {
    expect(C.differentiabilityAt(pw(E.pow(x, 2), E.pow(x, 3)), 0)).toMatchObject({ verdict: 'DIFFERENTIABLE', derivative: R(0) });
    expect(C.differentiabilityAt(pw(E.neg(x), E.mul(E.num(2), x)), 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'ONE_SIDED_DERIVATIVES_DIFFER', left: { value: R(-1) }, right: { value: R(2) } });
  });
  it('D2 · matching side formulas do NOT make a discontinuous function differentiable (x and x + 1 both have slope 1)', () => {
    const j = pw(x, E.add(x, E.num(1)));
    const r = C.differentiabilityAt(j, 0);
    expect(r).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'INFINITE_SLOPE', right: { kind: 'FINITE', value: R(1) }, left: { kind: 'INFINITE_SLOPE', direction: 'POSITIVE' } });
    expect((r as { continuity: C.ContinuityVerdict }).continuity.verdict).toBe('DISCONTINUOUS');
    // with the value taken from the left rule instead, the right side becomes the infinite one
    expect(C.differentiabilityAt(pw(x, E.add(x, E.num(1)), false), 0)).toMatchObject({ right: { kind: 'INFINITE_SLOPE' }, left: { kind: 'FINITE', value: R(1) } });
  });
  it('D3 · undefined at the point; unsupported reasoning; endpoint one-sided convention (ERR-21 corrected)', () => {
    expect(C.differentiabilityAt(E.fn(E.div(E.num(1), x)), 0).verdict).toBe('NOT_IN_DOMAIN');
    expect(C.differentiabilityAt(C.piecewise([[C.below(0, false), E.floor(E.div(E.num(1), x))], [C.above(0, true), E.num(0)]]), 0).verdict).toBe('UNSUPPORTED');
    const seg = C.piecewise([[C.between(0, 2, true, true), E.pow(x, 2)]]);
    expect(C.differentiabilityAt(seg, 0)).toMatchObject({ verdict: 'DIFFERENTIABLE_ONE_SIDED', side: 'right', derivative: R(0) }); // at a: RIGHT derivative
    expect(C.differentiabilityAt(seg, 2)).toMatchObject({ verdict: 'DIFFERENTIABLE_ONE_SIDED', side: 'left', derivative: R(4) });  // at b: LEFT derivative
  });
  it('D4 · an infinite slope is never a finite derivative (x^(1/3) is out of scope; 1/x-type quotient at a jump is infinite)', () => {
    const j = C.piecewise([[C.below(0, false), E.num(0)], [C.above(0, true), E.num(1)]]);
    expect(C.oneSidedDerivative(j, 0, 'left')).toEqual({ kind: 'INFINITE_SLOPE', direction: 'POSITIVE' });
    expect(C.oneSidedDerivative(j, 0, 'right')).toEqual({ kind: 'FINITE', value: R(0) });
  });
  it('D5 · Theorem 3 holds on every generated differentiable case (differentiable ⇒ continuous); the converse fails (|x − c|)', () => {
    for (let t = 0; t < 120; t++) {
      const b = ri(-2, 2), a1 = ri(-3, 3), a2 = ri(-3, 3), k1 = ri(-3, 3), k2 = ri(-3, 3);
      const f = C.piecewise([[C.below(b, false), E.add(E.mul(E.num(a1), x), E.num(k1))], [C.above(b, true), E.add(E.mul(E.num(a2), x), E.num(k2))]]);
      const d = C.differentiabilityAt(f, b), c = C.continuityAt(f, b);
      if (d.verdict === 'DIFFERENTIABLE') expect(c.verdict).toBe('CONTINUOUS');
      const cont = a1 * b + k1 === a2 * b + k2;
      expect(c.verdict).toBe(cont ? 'CONTINUOUS' : 'DISCONTINUOUS');
      expect(d.verdict).toBe(cont && a1 === a2 ? 'DIFFERENTIABLE' : 'NOT_DIFFERENTIABLE');
      tally(`piecewiseLinear_${d.verdict}`); tally('piecewiseLinear');
    }
    for (let c = -2; c <= 2; c++) { const f = E.fn(E.abs(E.sub(x, E.num(c)))); expect(C.continuityAt(f, c).verdict).toBe('CONTINUOUS'); expect(C.differentiabilityAt(f, c).verdict).toBe('NOT_DIFFERENTIABLE'); }
  });
});

describe('c12.26 · R — oracle coverage record', () => {
  it('R1 · records generated bounds and case counts (not exhaustive)', () => {
    expect(COUNTS.rationalFunctions).toBe(GEN.rationalFunctions); expect(COUNTS.polynomials).toBe(GEN.polynomials); expect(COUNTS.stepFunctions).toBe(GEN.stepFunctions);
    if (process.env.PRAGATI_EMIT_C12 === '1') {
      const out = path.join(process.cwd(), 'qa-results/c12_26-calculus/ORACLE_COVERAGE.json');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, `${JSON.stringify({ checkpoint: '134', seed: 20261211, generatedInputs: GEN, counts: COUNTS,
        independence: 'expected values from known factorizations, coefficient power rule, constructed step functions and hand-derived fixtures; no production helper computes an expected value',
        notExhaustive: 'bounded generated families only; nothing here is a proof over arbitrary real functions' }, null, 1)}\n`);
    }
  });
});
