// v0.84.0-c12.27 checkpoint 135 — Stage A: hardening of the calculus pilot's expression core and continuity model.
// Every confirmed c12.26 defect (qa-results/c12_27-calculus/DEFECT_REPRODUCTION_c12_26.json, D135-01 … D135-09) has a
// regression here. Expected results come from TEST-LOCAL reasoning only: hand derivations, a separately written BigInt
// fraction evaluator, constructions whose domains are known by design, and exact floor semantics written here — never
// from calculusExpression.ts / continuity.ts helpers. Bounded generated families, not exhaustive over real functions.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as E from '../calculusExpression';
import * as C from '../continuity';
import { continuityGraph } from '../continuityFigures';
import type { Rational } from '../exactRational';

type F = [bigint, bigint];
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const nf = (n: bigint, d = 1n): F => { if (d < 0n) { n = -n; d = -d; } const k = gcd(n, d) || 1n; return [n / k, d / k]; };
const R = (n: number, d = 1): Rational => ({ num: n, den: d });
const x = E.v();
const code = (fn: () => unknown) => { try { fn(); return 'OK'; } catch (e) { return (e as { code?: string }).code ?? `UNTYPED:${(e as Error).name}`; } };
const COUNTS: Record<string, number> = {}; const tally = (k: string, n = 1) => { COUNTS[k] = (COUNTS[k] ?? 0) + n; };
let seed = 20261214; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; const ri = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
const M = Number.MAX_SAFE_INTEGER;
const SAFE = BigInt(M);

/** TEST-LOCAL strict evaluator in BigInt fractions: null = undefined (a zero denominator somewhere). */
function oracle(e: E.Expr, at: F): F | null {
  const go = (n: E.Expr): F | null => {
    switch (n.op) {
      case 'const': return nf(BigInt(n.value.num), BigInt(n.value.den));
      case 'var': return at;
      case 'add': case 'sub': case 'mul': case 'div': {
        const a = go(n.left), b = go(n.right); if (!a || !b) return null;
        if (n.op === 'add') return nf(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
        if (n.op === 'sub') return nf(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
        if (n.op === 'mul') return nf(a[0] * b[0], a[1] * b[1]);
        return b[0] === 0n ? null : nf(a[0] * b[1], a[1] * b[0]);
      }
      case 'neg': { const a = go(n.arg); return a && [-a[0], a[1]]; }
      case 'abs': { const a = go(n.arg); return a && [a[0] < 0n ? -a[0] : a[0], a[1]]; }
      case 'floor': { const a = go(n.arg); if (!a) return null; const q = a[0] / a[1]; return [a[0] % a[1] !== 0n && a[0] < 0n ? q - 1n : q, 1n]; }
      case 'pow': { const b = go(n.base); if (!b) return null; let r: F = [1n, 1n]; for (let k = 0; k < n.exponent; k++) r = nf(r[0] * b[0], r[1] * b[1]); return r; }
      case 'given': { const q = go(n.requires); if (!q) return null; return go(n.value); }
    }
  };
  return go(e);
}
const expectValue = (got: E.ExactValue, want: F | null) => {
  if (want === null) return expect(got).toMatchObject({ kind: 'UNDEFINED' });
  const a = want[0] < 0n ? -want[0] : want[0];
  if (a > SAFE || want[1] > SAFE) return expect(got.kind).toBe('REPRESENTATION_LIMIT');
  expect(got).toEqual({ kind: 'EXACT_VALUE', value: R(Number(want[0]), Number(want[1])) });
};
const deepFrozen = (o: unknown, seen = new Set<object>()): boolean => {
  if (typeof o !== 'object' || o === null || seen.has(o)) return true; seen.add(o);
  if (!Object.isFrozen(o)) return false;
  return Object.values(o).every((v) => deepFrozen(v, seen));
};

describe('c12.27 · K — composition keeps both domains (brief §3–§4; D135-01)', () => {
  const recip = E.fn(E.div(E.num(1), x));
  it('K1 · a constant outer function: (g ∘ f)(x) = 5 with x ≠ 0 — undefined at 0, never an unrestricted constant', () => {
    const c = E.compose(E.fn(E.num(5)), recip);
    expect(C.valueAt(c, 0)).toMatchObject({ kind: 'UNDEFINED' });
    expect(C.valueAt(c, 3)).toEqual({ kind: 'EXACT_VALUE', value: R(5) });
    expect(C.continuityAt(c, 0).verdict).toBe('NOT_IN_DOMAIN');
    expect(C.limitAt(c, 0)).toEqual({ kind: 'FINITE', value: R(5) }); // the limit exists; the value does not
    expect(C.excludedPointsIn(c.expr, R(-3), R(3))).toEqual([R(0)]);
    expect(E.formatExpr(c.expr)).toBe('5, where 1/x is defined');
    expect(C.continuityOnDomain(c)).toMatchObject({ continuousOnDomain: true, domain: 'NONEMPTY' });
  });
  it('K2 · the domain survives transformations: it is carried by structure, not by the inner text staying visible', () => {
    // outer t − t (mentions t, but the value no longer depends on it); outer 0·t; outer t⁰
    for (const outer of [E.sub(x, x), E.mul(E.num(0), x), E.pow(x, 0)]) {
      const c = E.compose(E.fn(outer), recip);
      expect(C.valueAt(c, 0).kind).toBe('UNDEFINED');
      expect(C.limitAt(c, 0).kind).toBe('FINITE');
      expect(C.excludedPointsIn(c.expr, R(-2), R(2))).toEqual([R(0)]);
      tally('compositionTransformations');
    }
  });
  it('K3 · outer restriction, inner restriction, both, a valid ordinary composite, and a nowhere-defined composite', () => {
    const outerR = E.compose(E.fn(E.div(E.num(1), x)), E.fn(E.sub(x, E.num(2)))); // 1/(x − 2): the OUTER excludes f(x) = 0
    expect(C.valueAt(outerR, 2).kind).toBe('UNDEFINED'); expect(C.valueAt(outerR, 3)).toEqual({ kind: 'EXACT_VALUE', value: R(1) });
    const both = E.compose(E.fn(E.div(E.num(1), E.sub(x, E.num(1)))), recip); // 1/(1/x − 1): x ≠ 0 (inner) and 1/x ≠ 1 (outer)
    expect(C.excludedPointsIn(both.expr, R(-3), R(3))).toEqual([R(0), R(1)]);
    expect(C.valueAt(both, 2)).toEqual({ kind: 'EXACT_VALUE', value: R(-2) }); // 1/(1/2 − 1) = −2, by hand
    const ord = E.compose(E.fn(E.abs(x)), E.fn(E.sub(E.num(2), E.abs(x))));
    expect(E.formatExpr(ord.expr)).toBe('|2 − |x||');
    expect(C.continuityOnDomain(ord)).toMatchObject({ continuousOnDomain: true, domain: 'NONEMPTY', discontinuityEvidence: 'COMPLETE' });
    const nowhere = E.compose(E.fn(E.div(E.num(1), x)), E.fn(E.num(0))); // 1/0
    for (const c of [-1, 0, 2]) expect(C.valueAt(nowhere, c).kind).toBe('UNDEFINED');
    expect(C.limitAt(nowhere, 1)).toEqual({ kind: 'NOT_DEFINED_NEAR', side: 'both' });
    expect(C.continuityOnDomain(nowhere)).toMatchObject({ continuousOnDomain: null, domain: 'EMPTY' });
    const nowhere2 = E.compose(E.fn(E.num(7)), E.fn(E.div(E.num(1), E.sub(x, x)))); // constant outer, nowhere-defined inner
    expect(C.continuityOnDomain(nowhere2)).toMatchObject({ continuousOnDomain: null, domain: 'EMPTY' });
    expect(C.limitAt(nowhere2, 0).kind).toBe('NOT_DEFINED_NEAR');
  });
  it('K4 · the compose() consumers: CTY-02 composites keep their c12.26 text and values', () => {
    const i4 = E.compose(E.fn(E.abs(x)), E.fn(E.div(E.num(1), E.sub(x, E.num(2)))));
    expect(E.formatExpr(i4.expr)).toBe('|1/(x − 2)|');
    expect(C.valueAt(i4, 2).kind).toBe('UNDEFINED');
  });
});

describe('c12.27 · Q — nested quotients and rational conversion keep the original domain (brief §5–§6; D135-02)', () => {
  it('Q1 · fixtures A–E, by hand', () => {
    const A = E.fn(E.div(E.num(1), E.div(E.num(1), E.sub(x, E.num(1)))));
    expect(C.valueAt(A, 1).kind).toBe('UNDEFINED'); expect(C.valueAt(A, 3)).toEqual({ kind: 'EXACT_VALUE', value: R(2) });
    expect(C.limitAt(A, 1)).toEqual({ kind: 'FINITE', value: R(0) }); expect(C.excludedPointsIn(A.expr, R(-5), R(5))).toEqual([R(1)]);
    expect(C.continuityAt(A, 1).verdict).toBe('NOT_IN_DOMAIN');
    const B = E.fn(E.div(E.num(1), E.div(E.num(1), E.sub(x, x))));
    for (const c of [-2, 0, 1, R(1, 2)]) { expect(C.valueAt(B, c).kind).toBe('UNDEFINED'); expect(C.limitAt(B, c)).toEqual({ kind: 'NOT_DEFINED_NEAR', side: 'both' }); }
    expect(C.continuityOnDomain(B)).toMatchObject({ continuousOnDomain: null, domain: 'EMPTY' });
    expect(C.excludedPointsIn(B.expr, R(-5), R(5))).toBeNull();
    const Cq = E.fn(E.div(E.div(E.num(1), E.sub(x, E.num(2))), E.div(E.num(1), E.sub(x, E.num(2)))));
    expect(C.valueAt(Cq, 2).kind).toBe('UNDEFINED'); expect(C.valueAt(Cq, 5)).toEqual({ kind: 'EXACT_VALUE', value: R(1) });
    expect(C.limitAt(Cq, 2)).toEqual({ kind: 'FINITE', value: R(1) }); expect(C.excludedPointsIn(Cq.expr, R(-5), R(5))).toEqual([R(2)]);
    const D = E.fn(E.mul(E.num(0), E.div(E.num(1), x)));
    expect(C.valueAt(D, 0).kind).toBe('UNDEFINED'); expect(C.valueAt(D, 4)).toEqual({ kind: 'EXACT_VALUE', value: R(0) });
    expect(C.limitAt(D, 0)).toEqual({ kind: 'FINITE', value: R(0) }); expect(C.excludedPointsIn(D.expr, R(-5), R(5))).toEqual([R(0)]);
    const Ef = E.fn(E.pow(E.div(E.num(1), x), 0)); // the base's domain is kept: undefined at 0 (convention: a power is defined where its base is)
    expect(C.valueAt(Ef, 0).kind).toBe('UNDEFINED'); expect(C.valueAt(Ef, 7)).toEqual({ kind: 'EXACT_VALUE', value: R(1) });
    expect(C.limitAt(Ef, 0)).toEqual({ kind: 'FINITE', value: R(1) }); expect(C.excludedPointsIn(Ef.expr, R(-5), R(5))).toEqual([R(0)]);
    expect(C.valueAt(E.fn(E.pow(x, 0)), 0)).toEqual({ kind: 'EXACT_VALUE', value: R(1) }); // 0⁰ = 1 by the stated convention
  });
  it('Q2 · generated nested quotients of linear factors: excluded points equal the test-local strict-evaluation set', () => {
    for (let t = 0; t < 250; t++) {
      const leaf = (): E.Expr => (rnd() < 0.5 ? E.sub(x, E.num(ri(-4, 4))) : E.num(ri(1, 5)));
      const build = (d: number): E.Expr => (d === 0 ? leaf() : ([E.add, E.mul, E.div, E.div] as const)[ri(0, 3)](build(d - 1), build(d - 1)));
      const e = build(ri(1, 3));
      let f: E.ExpressionFunction; try { f = E.fn(e); } catch { continue; }
      const want: Rational[] = []; let nowhere = true;
      for (let k = -40; k <= 40; k++) { const v = oracle(f.expr, [BigInt(k), 4n]); if (v === null) { if (k % 4 === 0 && k / 4 >= -5 && k / 4 <= 5) want.push(R(k / 4)); } else nowhere = false; }
      const got = C.excludedPointsIn(f.expr, R(-5), R(5));
      if (nowhere) { expect(got).toBeNull(); tally('nestedNowhere'); continue; }
      if (got === null) { tally('nestedRefused'); continue; } // only for a non-integer exclusion (see the check below)
      // every listed point is undefined by the oracle; every integer the oracle finds undefined is listed
      for (const z of got) expect(oracle(f.expr, [BigInt(z.num), BigInt(z.den)])).toBeNull();
      for (const w of want) expect(got.some((z) => z.num === w.num && z.den === w.den)).toBe(true);
      // a point not listed is defined (checked on a grid of quarters)
      for (let k = -20; k <= 20; k++) { const xr = R(k, 4); const g = gcd(BigInt(k), 4n) || 1n; const z = { num: Number(BigInt(k) / g), den: Number(4n / g) }; const listed = got.some((y) => y.num === z.num && y.den === z.den); if (!listed) expect(oracle(f.expr, [BigInt(xr.num), BigInt(xr.den)])).not.toBeNull(); }
      tally('nestedQuotients');
    }
    expect(COUNTS.nestedQuotients).toBeGreaterThan(150);
  });
  it('Q3 · multiplication by an identically zero factor never erases another operand\'s domain; |·| of a nowhere-defined quantity stays nowhere', () => {
    for (let t = 0; t < 60; t++) {
      const r = ri(-4, 4);
      const g = E.fn(E.mul(E.num(0), E.div(E.num(ri(1, 9)), E.sub(x, E.num(r)))));
      expect(C.valueAt(g, r).kind).toBe('UNDEFINED');
      expect(C.limitAt(g, r)).toEqual({ kind: 'FINITE', value: R(0) });
      expect(C.continuityAt(g, r + 1).verdict).toBe('CONTINUOUS');
      tally('zeroFactor');
    }
    expect(C.limitAt(E.fn(E.abs(E.div(E.num(1), E.sub(x, x)))), 0)).toEqual({ kind: 'NOT_DEFINED_NEAR', side: 'both' });
    expect(C.limitAt(E.fn(E.add(E.abs(E.mul(E.num(0), E.div(E.num(1), x))), E.num(3))), 0)).toEqual({ kind: 'FINITE', value: R(3) });
    expect(C.valueAt(E.fn(E.add(E.abs(E.mul(E.num(0), E.div(E.num(1), x))), E.num(3))), 0).kind).toBe('UNDEFINED');
  });
});

describe('c12.27 · Z — domain-preserving cancellation (brief §7; D135-03)', () => {
  it('Z1 · (x² − 1)/(x − 1) is unchanged: limit 2 at 1, value undefined, simplified rule x + 1 is a different function', () => {
    const A = E.fn(E.div(E.sub(E.pow(x, 2), E.num(1)), E.sub(x, E.num(1))));
    const k = C.cancelCommonFactor(A, 1);
    expect(E.formatExpr(k.simplifiedRule)).toBe('x + 1');
    expect(k.originalExclusions).toEqual([R(1)]); expect(k.cancelledAt).toEqual(R(1));
    expect(C.valueAt(k.restricted, 1).kind).toBe('UNDEFINED'); expect(C.limitAt(k.restricted, 1)).toEqual({ kind: 'FINITE', value: R(2) });
  });
  it('Z2 · two exclusions (removable at 1, kept at 2) and a hidden nested one (3): every original exclusion stays a gap', () => {
    const two = E.fn(E.div(E.sub(E.pow(x, 2), E.num(1)), E.mul(E.sub(x, E.num(1)), E.sub(x, E.num(2)))));
    const k = C.cancelCommonFactor(two, 1);
    expect(k.originalExclusions).toEqual([R(1), R(2)]);
    expect(E.formatExpr(k.simplifiedRule)).toBe('(x + 1)/(x − 2)');
    for (const c of [1, 2]) expect(C.valueAt(k.restricted, c).kind).toBe('UNDEFINED');
    for (const c of [-3, 0, R(3, 2), 5]) expect(C.valueAt(k.restricted, c)).toEqual(C.valueAt(two, c));
    // (x² − 1)/(x − 1) · 1/(1/(x − 3)): the factor (x − 3) sits in the NUMERATOR of p/q, yet 3 is excluded by the original
    const hidden = E.fn(E.mul(E.div(E.sub(E.pow(x, 2), E.num(1)), E.sub(x, E.num(1))), E.div(E.num(1), E.div(E.num(1), E.sub(x, E.num(3))))));
    const h = C.cancelCommonFactor(hidden, 1);
    expect(h.originalExclusions).toEqual([R(1), R(3)]);
    expect(C.valueAt(E.fn(h.simplifiedRule), 3).kind).toBe('EXACT_VALUE'); // the bare rule is defined at 3 …
    expect(C.valueAt(h.restricted, 3).kind).toBe('UNDEFINED');               // … the rewritten original is not
    expect(h.restricted.pieces).toHaveLength(3);
  });
  it('Z3 · refused when the complete domain cannot be kept: irrational exclusion, modulus, nowhere defined, no common factor', () => {
    const irr = E.fn(E.div(E.sub(x, E.num(1)), E.mul(E.sub(x, E.num(1)), E.sub(E.pow(x, 2), E.num(2)))));
    expect(code(() => C.cancelCommonFactor(irr, 1))).toBe('UNSUPPORTED_TRANSFORMATION');
    expect(code(() => C.cancelCommonFactor(E.fn(E.div(E.abs(E.sub(x, E.num(1))), E.sub(x, E.num(1)))), 1))).toBe('UNSUPPORTED_TRANSFORMATION');
    expect(code(() => C.cancelCommonFactor(E.fn(E.div(E.sub(x, E.num(1)), E.div(E.sub(x, E.num(1)), E.sub(x, x)))), 1))).toBe('UNSUPPORTED_TRANSFORMATION');
    expect(code(() => C.cancelCommonFactor(E.fn(E.div(E.num(1), x)), 2))).toBe('MALFORMED_EXPRESSION');
  });
});

describe('c12.27 · X — exact intermediate arithmetic (brief §8–§9; D135-04)', () => {
  it('X1 · (M·2) − (M·2) = 0; (M·4)/(M·2) = 2; large reducible fractions; cancellation across nodes; final values that do not fit', () => {
    expect(E.evaluateExpr(E.sub(E.mul(E.num(M), E.num(2)), E.mul(E.num(M), E.num(2))), R(0))).toEqual({ kind: 'EXACT_VALUE', value: R(0) });
    expect(E.evaluateExpr(E.div(E.mul(E.num(M), E.num(4)), E.mul(E.num(M), E.num(2))), R(0))).toEqual({ kind: 'EXACT_VALUE', value: R(2) });
    expect(E.evaluateExpr(E.div(E.num(M - 1), E.num(M - 3)), R(0))).toEqual({ kind: 'EXACT_VALUE', value: R((M - 1) / 2, (M - 3) / 2) });
    expect(E.evaluateExpr(E.add(E.sub(E.mul(x, E.num(M)), E.mul(x, E.num(M))), E.num(7)), R(M))).toEqual({ kind: 'EXACT_VALUE', value: R(7) });
    expect(E.evaluateExpr(E.mul(E.num(M), E.num(2)), R(0)).kind).toBe('REPRESENTATION_LIMIT'); // the FINAL value does not fit
    expect(E.evaluateExpr(E.pow(E.pow(E.num(M), 12), 12), R(0)).kind).toBe('RESOURCE_LIMIT');    // refused before computing 7,632 bits
  });
  it('X2 · generated expressions with large constants match the test-local BigInt evaluator (exact, unrepresentable, or undefined)', () => {
    const consts = [1, 2, 3, -5, M, M - 1, -(M - 2), 2 ** 40, 7];
    for (let t = 0; t < 400; t++) {
      const leaf = (): E.Expr => (rnd() < 0.4 ? x : E.num(consts[ri(0, consts.length - 1)]));
      const build = (d: number): E.Expr => (d === 0 ? leaf() : ([E.add, E.sub, E.mul, E.div] as const)[ri(0, 3)](build(d - 1), build(d - 1)));
      const e = build(ri(1, 4)); const at = ri(-3, 3);
      const got = E.evaluateExpr(e, R(at)); const want = oracle(e, [BigInt(at), 1n]);
      if (got.kind === 'RESOURCE_LIMIT') { tally('intermediateBudget'); continue; }
      expectValue(got, want); tally('intermediateExpressions');
    }
    expect(COUNTS.intermediateExpressions).toBeGreaterThan(380);
  });
  it('X3 · limits: large intermediate coefficients with a representable limit; an unrepresentable final limit stays REPRESENTATION_LIMIT', () => {
    const ok = E.fn(E.div(E.sub(E.mul(E.num(M), E.pow(x, 2)), E.num(M)), E.mul(E.num(M), E.sub(x, E.num(1))))); // (Mx² − M)/(M(x − 1)) → 2
    expect(C.limitAt(ok, 1)).toEqual({ kind: 'FINITE', value: R(2) });
    const big = E.fn(E.div(E.sub(E.mul(E.num(M), E.pow(x, 2)), E.num(M)), E.sub(x, E.num(1)))); // → 2M
    expect(C.limitAt(big, 1).kind).toBe('REPRESENTATION_LIMIT');
  });
});

describe('c12.27 · B — computational budgets refuse early (brief §10; D135-05)', () => {
  const timed = <T>(f: () => T): [T, number] => { const t0 = Date.now(); const r = f(); return [r, Date.now() - t0]; };
  it('B1 · nested powers of degree 20,736 are refused before expansion with RESOURCE_LIMIT (milliseconds, not tens of seconds)', () => {
    let e: E.Expr = x; for (let i = 0; i < 4; i++) e = E.pow(e, 12);
    const [r, ms] = timed(() => C.limitAt(E.fn(E.div(E.num(1), E.sub(e, E.num(1)))), 1));
    expect(r).toMatchObject({ kind: 'UNSUPPORTED', code: 'RESOURCE_LIMIT', reason: expect.stringMatching(/degree above 96/) }); expect(ms).toBeLessThan(500); // the DEGREE budget, before expansion
    const [d, ms2] = timed(() => C.differentiabilityAt(E.fn(e), 1));
    expect(d).toMatchObject({ verdict: 'UNSUPPORTED', code: 'RESOURCE_LIMIT' }); expect(ms2).toBeLessThan(500);
    expect(C.excludedPointsIn(E.div(E.num(1), E.sub(e, E.num(2))), R(-3), R(3))).toBeNull();
  });
  it('B2 · pieces, root candidates and exact bit length are bounded; a valid but over-budget expression is NOT called invalid', () => {
    const [p, ms] = timed(() => code(() => C.piecewise(Array.from({ length: 5000 }, (_, i) => [C.at(i), E.num(1)]))));
    expect(p).toBe('RESOURCE_LIMIT'); expect(ms).toBeLessThan(200);
    expect(C.excludedPointsIn(E.div(E.num(1), E.sub(E.mul(E.num(4000000007), x), E.num(3999999999))), R(-3), R(3))).toBeNull(); // bound exceeded → not claimed complete
    expect(C.continuityAt(E.fn(E.pow(E.pow(E.mul(E.num(M), x), 12), 12)), 1)).toMatchObject({ verdict: 'UNSUPPORTED', code: 'RESOURCE_LIMIT' });
    expect(C.valueAt(E.fn(E.pow(E.pow(E.mul(E.num(M), x), 12), 12)), 1).kind).toBe('RESOURCE_LIMIT');
  });
});

describe('c12.27 · V — run-time validation at every public entry point (brief §11–§12; D135-06, D135-08)', () => {
  const bad: Array<[string, unknown]> = [
    ['missing operand', { op: 'add', left: x }], ['unknown operator', { op: 'sin', arg: x }], ['malformed rational', { op: 'const', value: { num: 1.5, den: 1 } }],
    ['zero denominator', { op: 'const', value: { num: 1, den: 0 } }], ['unsafe number', { op: 'const', value: { num: 2 ** 60, den: 1 } }],
    ['unbound variable (x and y mixed)', { op: 'add', left: x, right: { op: 'var', name: 'y' } }], ['invalid exponent', { op: 'pow', base: x, exponent: 99 }], ['not an object', 42],
  ];
  it('V1 · every exported expression function rejects malformed input with a typed ExprError (never a TypeError, null or undefined)', () => {
    const cyc: Record<string, unknown> = { op: 'abs' }; cyc.arg = cyc;
    const entries: Array<[string, (e: unknown) => unknown]> = [
      ['fn', (e) => E.fn(e as E.Expr)], ['evaluateExpr', (e) => E.evaluateExpr(e as E.Expr, R(1))], ['approximateExpr', (e) => E.approximateExpr(e as E.Expr, 1)],
      ['formatExpr', (e) => E.formatExpr(e as E.Expr)], ['algebraCertificate', (e) => C.algebraCertificate(e as E.Expr)],
      ['excludedPointsIn', (e) => C.excludedPointsIn(e as E.Expr, R(0), R(1))], ['assertFunction', (e) => E.assertFunction({ kind: 'expression_function', variable: 'x', expr: e })],
      ['valueAt', (e) => C.valueAt({ kind: 'expression_function', variable: 'x', expr: e } as never, 1)],
      ['compose', (e) => E.compose({ kind: 'expression_function', variable: 'x', expr: e } as never, E.fn(x))],
      ['combine', (e) => E.combine(E.fn(x), 'add', { kind: 'expression_function', variable: 'x', expr: e } as never)],
      ['asRealFunctionContract', (e) => E.asRealFunctionContract({ kind: 'expression_function', variable: 'x', expr: e } as never, 'f')],
    ];
    for (const [name, call] of entries) for (const [what, e] of [...bad, ['cyclic', cyc] as [string, unknown]]) {
      const c = code(() => call(e));
      expect(c, `${name}: ${what}`).not.toBe('OK'); expect(c, `${name}: ${what}`).not.toMatch(/^UNTYPED/);
      tally('validationCases');
    }
    expect(code(() => E.floorRational({ num: 1, den: 0 }))).toBe('NON_EXACT_CONSTANT');
    expect(code(() => E.floorRational({ num: 0.5, den: 1 }))).toBe('NON_EXACT_CONSTANT');
    expect(code(() => E.combine(E.fn(x), 'pow' as never, E.fn(x)))).toBe('UNKNOWN_OPERATOR');
    expect(code(() => C.valueAt({ kind: 'expression_function', variable: 'x' } as never, 1))).not.toMatch(/^UNTYPED|OK/);
    expect(code(() => C.valueAt(null as never, 1))).toBe('MALFORMED_EXPRESSION');
  });
  it('V2 · piecewise: sparse arrays, null pieces, missing parts, malformed and reversed conditions, missing flags, included infinite ends, overlaps, too many', () => {
    const cases: Array<[string, unknown, string]> = [
      ['sparse array', [, [C.below(0, true), E.num(1)]], 'MALFORMED_PIECEWISE'], // eslint-disable-line no-sparse-arrays
      ['null piece', [null], 'MALFORMED_PIECEWISE'], ['piece without expression', [[C.everywhere()]], 'MALFORMED_PIECEWISE'],
      ['missing condition', [[undefined, E.num(1)]], 'MALFORMED_PIECEWISE'], ['null expression', [[C.everywhere(), null]], 'MALFORMED_PIECEWISE'],
      ['not an array', { 0: [C.everywhere(), E.num(1)] }, 'MALFORMED_PIECEWISE'], ['empty', [], 'MALFORMED_PIECEWISE'],
      ['missing inclusion flag', [[{ lo: null, hi: R(0), hiClosed: true }, E.num(1)]], 'MALFORMED_PIECEWISE'],
      ['reversed interval', [[{ lo: R(2), loClosed: true, hi: R(1), hiClosed: true }, E.num(1)]], 'MALFORMED_PIECEWISE'],
      ['empty interval', [[{ lo: R(1), loClosed: false, hi: R(1), hiClosed: true }, E.num(1)]], 'MALFORMED_PIECEWISE'],
      ['included infinite end', [[{ lo: null, loClosed: true, hi: R(1), hiClosed: true }, E.num(1)]], 'MALFORMED_PIECEWISE'],
      ['malformed end', [[{ lo: { num: 1, den: 0 }, loClosed: true, hi: null, hiClosed: false }, E.num(1)]], 'MALFORMED_POINT'],
      ['overlap with agreeing rules', [[C.below(1, true), E.num(1)], [C.above(1, true), E.num(1)]], 'PIECEWISE_OVERLAP'],
      ['too many pieces', Array.from({ length: 65 }, (_, i) => [C.at(i), E.num(1)]), 'RESOURCE_LIMIT'],
    ];
    for (const [what, pieces, want] of cases) { expect(code(() => C.piecewise(pieces as never)), what).toBe(want); tally('piecewiseValidation'); }
    // a gap stays outside the domain
    const gap = C.piecewise([[C.below(0, false), E.num(1)], [C.above(0, false), E.num(1)]]);
    expect(C.valueAt(gap, 0)).toEqual({ kind: 'UNDEFINED', reason: 'NOT_IN_ANY_PIECE' });
    // a structurally piecewise object made by a caller (with a hole) is validated by index, not skipped
    expect(code(() => C.valueAt({ kind: 'piecewise_function', variable: 'x', pieces: [, { when: C.everywhere(), expr: E.num(1) }] } as never, 1))).toBe('MALFORMED_PIECEWISE'); // eslint-disable-line no-sparse-arrays
  });
});

describe('c12.27 · O — ownership and immutability (brief §13; D135-07)', () => {
  it('O1 · mutating caller-owned objects after validation changes nothing; caller objects are not frozen as a side effect', () => {
    const raw = { op: 'add', left: { op: 'var', name: 'x' }, right: { op: 'const', value: { num: 1, den: 1 } } } as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const F = E.fn(raw as E.Expr);
    raw.right.value = { num: 100, den: 1 }; raw.op = 'mul';
    expect(C.valueAt(F, 1)).toEqual({ kind: 'EXACT_VALUE', value: R(2) });
    expect(Object.isFrozen(raw)).toBe(false);
    const cond = { lo: null, loClosed: false, hi: { num: 0, den: 1 }, hiClosed: true } as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const exprA = { op: 'const', value: { num: 1, den: 1 } } as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const pieces = [[cond, exprA], [C.above(0, false), E.num(2)]];
    const P = C.piecewise(pieces as never);
    cond.hiClosed = false; cond.hi.num = -5; exprA.value = { num: 9, den: 1 }; pieces.length = 0;
    expect(C.valueAt(P, 0)).toEqual({ kind: 'EXACT_VALUE', value: R(1) });
    expect(C.continuityOnDomain(P)).toMatchObject({ continuousOnDomain: false, discontinuities: [R(0)] });
    expect(Object.isFrozen(cond)).toBe(false);
  });
  it('O2 · returned functions and evidence records are deeply frozen (not only their top-level container)', () => {
    const f = E.fn(E.div(E.sub(E.pow(x, 2), E.num(1)), E.sub(x, E.num(1))));
    const P = C.piecewise([[C.below(0, true), x], [C.above(0, false), E.add(x, E.num(1))]]);
    for (const o of [f, P, C.continuityAt(P, 0), C.limitAt(f, 1), C.oneSidedLimit(f, 1, 'left'), C.differentiabilityAt(P, 0), C.continuityOnDomain(P),
      C.cancelCommonFactor(f, 1), C.algebraCertificate(f.expr), E.evaluateExpr(f.expr, R(2))]) { expect(deepFrozen(o)).toBe(true); tally('frozenRecords'); }
  });
  it('O3 · a graph built from a caller-owned expression keeps the validated function after the caller mutates it', () => {
    const raw = { op: 'div', left: { op: 'const', value: { num: 1, den: 1 } }, right: { op: 'var', name: 'x' } } as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const f = E.fn(raw as E.Expr);
    const g1 = continuityGraph('t', f, { window: { xMin: -3, xMax: 3, yMin: -4, yMax: 4 }, caption: 'c', altText: 'a' });
    raw.right = { op: 'const', value: { num: 2, den: 1 } };
    const g2 = continuityGraph('t', f, { window: { xMin: -3, xMax: 3, yMin: -4, yMax: 4 }, caption: 'c', altText: 'a' });
    expect(g2).toEqual(g1); expect(g1.asymptotes).toEqual([0]); expect(deepFrozen(g1)).toBe(true);
  });
});

describe('c12.27 · G — greatest integer and modulus (brief §14–§15)', () => {
  it('G1 · floorRational is ⌊·⌋ toward −∞ on 600 generated rationals (test-local BigInt floor), including near the safe limit', () => {
    const tf = (n: bigint, d: bigint) => { const q = n / d; return n % d !== 0n && n < 0n ? q - 1n : q; };
    const cases: Array<[number, number]> = [[-1, 2], [-3, 2], [0, 1], [7, 2], [-7, 1], [M, 1], [-M, 1], [M, 2], [-M, 2], [M - 1, M]];
    for (let t = 0; t < 590; t++) { const d = ri(1, 50); const n = ri(-500, 500); const g = Number(gcd(BigInt(n), BigInt(d)) || 1n); cases.push([n / g, d / g]); }
    for (const [n, d] of cases) { expect(E.floorRational(R(n, d))).toEqual(R(Number(tf(BigInt(n), BigInt(d))), 1)); tally('floorCases'); }
    expect(E.floorRational(R(-1, 2))).toEqual(R(-1)); expect(E.floorRational(R(-3, 2))).toEqual(R(-2));
  });
  it('G2 · [x] at an integer n: left n − 1, right n, value n; locally constant at a non-integer; unbounded argument unsupported', () => {
    const fl = E.fn(E.floor(x));
    for (let n = -4; n <= 4; n++) {
      expect(C.oneSidedLimit(fl, n, 'left')).toEqual({ kind: 'FINITE', value: R(n - 1) });
      expect(C.oneSidedLimit(fl, n, 'right')).toEqual({ kind: 'FINITE', value: R(n) });
      expect(C.valueAt(fl, n)).toEqual({ kind: 'EXACT_VALUE', value: R(n) });
      const c = R(2 * n + 1, 2);
      expect(C.continuityAt(fl, c)).toMatchObject({ verdict: 'CONTINUOUS', value: R(n) });
    }
    expect(C.limitAt(E.fn(E.floor(E.div(E.num(1), x))), 0)).toMatchObject({ kind: 'UNSUPPORTED', code: 'UNSUPPORTED_FORM' });
  });
  it('G3 · |x|, |x − a|, |x|/x, x/|x|, nested |·|, identically zero near a point, undefined on a neighbourhood', () => {
    const L = (e: E.Expr, c: number, s: C.Side) => C.oneSidedLimit(E.fn(e), c, s);
    expect(L(E.abs(x), 0, 'left')).toEqual({ kind: 'FINITE', value: R(0) });
    for (const a of [-2, 3]) expect(L(E.abs(E.sub(x, E.num(a))), a, 'right')).toEqual({ kind: 'FINITE', value: R(0) });
    expect([L(E.div(E.abs(x), x), 0, 'left'), L(E.div(E.abs(x), x), 0, 'right')]).toEqual([{ kind: 'FINITE', value: R(-1) }, { kind: 'FINITE', value: R(1) }]);
    expect([L(E.div(x, E.abs(x)), 0, 'left'), L(E.div(x, E.abs(x)), 0, 'right')]).toEqual([{ kind: 'FINITE', value: R(-1) }, { kind: 'FINITE', value: R(1) }]);
    const nested = E.abs(E.sub(E.abs(x), E.num(1)));
    expect(C.differentiabilityAt(E.fn(nested), 1)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', left: { value: R(-1) }, right: { value: R(1) } });
    expect(C.differentiabilityAt(E.fn(nested), 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', left: { value: R(1) }, right: { value: R(-1) } }); // ||x| − 1| near 0 is 1 − |x|
    expect(L(E.abs(E.sub(x, x)), 2, 'left')).toEqual({ kind: 'FINITE', value: R(0) });
    expect(L(E.abs(E.div(E.num(1), E.sub(x, x))), 2, 'left')).toEqual({ kind: 'NOT_DEFINED_NEAR', side: 'left' });
  });
});

describe('c12.27 · L — one-sided limit distinctions (brief §16)', () => {
  it('L1 · finite, removable, repeated root, ±∞ one-sided, matching and opposing infinities, jump, isolated, missing side, nowhere, unsupported, representation limit', () => {
    const lim = (f: C.RealFn, c: number | Rational) => C.limitAt(f, c);
    expect(lim(E.fn(E.add(E.pow(x, 2), E.num(1))), 2)).toEqual({ kind: 'FINITE', value: R(5) });
    expect(lim(E.fn(E.div(E.add(x, E.num(1)), E.sub(x, E.num(2)))), 0)).toEqual({ kind: 'FINITE', value: R(-1, 2) });
    expect(lim(E.fn(E.div(E.pow(E.sub(x, E.num(1)), 3), E.pow(E.sub(x, E.num(1)), 2))), 1)).toEqual({ kind: 'FINITE', value: R(0) });
    expect(lim(E.fn(E.div(E.pow(E.sub(x, E.num(1)), 2), E.pow(E.sub(x, E.num(1)), 2))), 1)).toEqual({ kind: 'FINITE', value: R(1) });
    expect(lim(E.fn(E.div(E.num(1), E.pow(x, 2))), 0)).toEqual({ kind: 'POSITIVE_INFINITY' });
    expect(lim(E.fn(E.div(E.num(-1), E.pow(x, 2))), 0)).toEqual({ kind: 'NEGATIVE_INFINITY' });
    expect(lim(E.fn(E.div(E.num(1), x)), 0)).toEqual({ kind: 'DOES_NOT_EXIST', left: { kind: 'NEGATIVE_INFINITY' }, right: { kind: 'POSITIVE_INFINITY' } });
    const jump = C.piecewise([[C.below(0, true), E.num(1)], [C.above(0, false), E.num(2)]]);
    expect(lim(jump, 0)).toMatchObject({ kind: 'DOES_NOT_EXIST', left: { value: R(1) }, right: { value: R(2) } });
    const iso = C.piecewise([[C.at(0), E.num(1)], [C.between(1, 2, true, true), x]]);
    expect(lim(iso, 0)).toEqual({ kind: 'NOT_DEFINED_NEAR', side: 'both' });       // no domain points approach: not "does not exist"
    expect(lim(iso, 1)).toEqual({ kind: 'NOT_DEFINED_NEAR', side: 'left' });        // a missing side
    expect(C.oneSidedLimit(iso, 1, 'right')).toEqual({ kind: 'FINITE', value: R(1) });
    expect(lim(E.fn(E.div(E.num(1), E.sub(x, x))), 0)).toEqual({ kind: 'NOT_DEFINED_NEAR', side: 'both' });
    expect(lim(E.fn(E.floor(E.div(E.num(1), x))), 0)).toMatchObject({ kind: 'UNSUPPORTED' });
    expect(lim(E.fn(E.mul(E.num(M), E.add(x, E.num(M)))), 1).kind).toBe('REPRESENTATION_LIMIT');
    tally('limitDistinctions', 15);
  });
});

describe('c12.27 · C — continuity conventions and whole-domain evidence (brief §17, §19–§20)', () => {
  it('C1 · interior, left end, right end, isolated (relative-domain convention), outside the domain', () => {
    const seg = C.piecewise([[C.between(0, 2, true, true), E.pow(x, 2)], [C.at(5), E.num(1)]]);
    expect(C.continuityAt(seg, 1)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'BOTH_SIDES' });
    expect(C.continuityAt(seg, 0)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'RIGHT_SIDE_AT_LEFT_END', left: null });
    expect(C.continuityAt(seg, 2)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'LEFT_SIDE_AT_RIGHT_END', right: null });
    expect(C.continuityAt(seg, 5)).toMatchObject({ verdict: 'CONTINUOUS', basis: 'ISOLATED_POINT' });
    expect(C.continuityAt(seg, 3)).toEqual({ verdict: 'NOT_IN_DOMAIN', reason: 'NOT_IN_ANY_PIECE' });
    // a missing side is not a jump: x² on [0, 2] has no left side at 0, and is not "discontinuous" there
    expect(C.continuityAt(seg, 0).verdict).not.toBe('DISCONTINUOUS');
  });
  it('C2 · a failed certificate is not discontinuity: discontinuous parts with a continuous sum and a continuous PRODUCT', () => {
    // w(x) = 2(2[x/2] − [x]) + 1 takes the values 1 and −1, jumping at every integer; w·w = 1 everywhere (by hand)
    const w = E.fn(E.add(E.mul(E.num(2), E.sub(E.mul(E.num(2), E.floor(E.div(x, E.num(2)))), E.floor(x))), E.num(1)));
    const ww = E.combine(w, 'mul', w);
    for (const c of [-2, -1, 0, 1, 2, 3]) { expect(C.continuityAt(w, c).verdict).toBe('DISCONTINUOUS'); expect(C.continuityAt(ww, c)).toMatchObject({ verdict: 'CONTINUOUS', value: R(1) }); }
    expect(C.algebraCertificate(ww.expr).certified).toBe(false);
    expect(C.continuityOnDomain(ww)).toMatchObject({ continuousOnDomain: null, discontinuityEvidence: 'PARTIAL' });
    const s = E.combine(E.fn(E.floor(x)), 'add', E.fn(E.neg(E.floor(x))));
    expect(C.continuityOnDomain(s)).toMatchObject({ continuousOnDomain: null, discontinuityEvidence: 'PARTIAL', discontinuities: [] });
  });
  it('C3 · whole-domain evidence is labelled: COMPLETE only when every interior is certified and every boundary decided', () => {
    const ex10 = C.piecewise([[C.below(1, true), E.add(x, E.num(2))], [C.above(1, false), E.sub(x, E.num(2))]]);
    expect(C.continuityOnDomain(ex10)).toMatchObject({ continuousOnDomain: false, discontinuities: [R(1)], discontinuityEvidence: 'COMPLETE' });
    const withFloor = C.piecewise([[C.below(0, true), E.floor(x)], [C.above(0, false), E.num(5)]]);
    expect(C.continuityOnDomain(withFloor)).toMatchObject({ continuousOnDomain: false, discontinuities: [R(0)], discontinuityEvidence: 'PARTIAL' }); // [x] jumps at −1, −2, … too; not listed
    const q = E.fn(E.div(E.add(x, E.num(1)), E.sub(E.pow(x, 2), E.num(4))));
    expect(C.continuityOnDomain(q)).toMatchObject({ continuousOnDomain: true, domain: 'NONEMPTY', discontinuityEvidence: 'COMPLETE' });
    expect(C.continuityAt(q, 2).verdict).toBe('NOT_IN_DOMAIN');
  });
});

describe('c12.27 · D — differentiability audit (brief §21)', () => {
  it('D1 · A corner; B value off the line; C matching derivatives; D end points; E isolated point; F unbounded slope', () => {
    expect(C.differentiabilityAt(E.fn(E.abs(x)), 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'ONE_SIDED_DERIVATIVES_DIFFER', left: { value: R(-1) }, right: { value: R(1) } });
    const B = C.piecewise([[C.below(0, false), x], [C.at(0), E.num(1)], [C.above(0, false), x]]);
    const b = C.differentiabilityAt(B, 0);
    expect(b).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', continuity: { verdict: 'DISCONTINUOUS' } });
    // (x − 1)/x with the actual f(0) = 1 is unbounded on both sides: +∞ from the left, −∞ from the right (by hand)
    expect(C.oneSidedDerivative(B, 0, 'left')).toEqual({ kind: 'INFINITE_SLOPE', direction: 'POSITIVE' });
    expect(C.oneSidedDerivative(B, 0, 'right')).toEqual({ kind: 'INFINITE_SLOPE', direction: 'NEGATIVE' });
    const Cf = C.piecewise([[C.below(1, true), E.pow(x, 2)], [C.above(1, false), E.sub(E.mul(E.num(2), x), E.num(1))]]);
    expect(C.differentiabilityAt(Cf, 1)).toMatchObject({ verdict: 'DIFFERENTIABLE', derivative: R(2) });
    const seg = C.piecewise([[C.between(-1, 3, true, true), E.pow(x, 3)]]);
    expect(C.differentiabilityAt(seg, -1)).toMatchObject({ verdict: 'DIFFERENTIABLE_ONE_SIDED', side: 'right', derivative: R(3) });
    expect(C.differentiabilityAt(seg, 3)).toMatchObject({ verdict: 'DIFFERENTIABLE_ONE_SIDED', side: 'left', derivative: R(27) });
    const iso = C.piecewise([[C.at(0), E.num(1)], [C.between(1, 2, true, true), x]]);
    expect(C.continuityAt(iso, 0).verdict).toBe('CONTINUOUS');
    expect(C.differentiabilityAt(iso, 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'ISOLATED_POINT' });
    const step = C.piecewise([[C.below(0, false), E.num(0)], [C.above(0, true), E.num(1)]]);
    expect(C.differentiabilityAt(step, 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'INFINITE_SLOPE', left: { kind: 'INFINITE_SLOPE' } });
  });
});

describe('c12.27 · P — formatting preserves meaning (brief §23; D135-09)', () => {
  it('P1 · nested division, fractional and negative bases, powers, grouping, nested |·| and [·]', () => {
    const f = (e: E.Expr) => E.formatExpr(e);
    const half = E.cst(R(1, 2));
    expect(f(E.div(E.div(x, E.num(2)), E.num(3)))).toBe('(x/2)/3');
    expect(f(E.div(x, E.div(E.num(2), E.num(3))))).toBe('x/(2/3)');
    expect(f(E.div(x, half))).toBe('x/(1/2)');
    expect(f(E.div(half, x))).toBe('(1/2)/x');
    expect(f(E.div(x, E.num(-2)))).toBe('x/(−2)');
    expect(f(E.pow(E.neg(x), 2))).toBe('(−x)²'); expect(f(E.neg(E.pow(x, 2)))).toBe('−x²');
    expect(f(E.pow(E.sub(x, E.num(1)), 2))).toBe('(x − 1)²'); expect(f(E.sub(x, E.pow(E.num(1), 2)))).toBe('x − 1²');
    expect(f(E.sub(x, E.sub(E.num(2), x)))).toBe('x − (2 − x)'); expect(f(E.sub(E.sub(x, E.num(2)), x))).toBe('x − 2 − x');
    expect(f(E.pow(half, 2))).toBe('(1/2)²'); expect(f(E.pow(E.num(-2), 2))).toBe('(−2)²');
    expect(f(E.mul(E.add(x, E.num(1)), E.sub(x, E.num(1))))).toBe('(x + 1) · (x − 1)');
    expect(f(E.abs(E.sub(E.abs(x), E.num(1))))).toBe('||x| − 1|'); expect(f(E.floor(E.div(x, E.num(2))))).toBe('[x/2]');
    expect(f(E.add(E.given(E.num(5), E.div(E.num(1), x)), E.num(1)))).toBe('(5, where 1/x is defined) + 1');
    tally('formattingCases', 19);
  });
  it('P2 · formatted text is never the source of truth: equal text for different structures is impossible in the required pairs', () => {
    const pairs: Array<[E.Expr, E.Expr]> = [[E.div(E.div(x, E.num(2)), E.num(3)), E.div(x, E.div(E.num(2), E.num(3)))], [E.div(x, E.cst(R(1, 2))), E.div(E.div(x, E.num(1)), E.num(2))],
      [E.pow(E.neg(x), 2), E.neg(E.pow(x, 2))], [E.pow(E.sub(x, E.num(1)), 2), E.sub(x, E.pow(E.num(1), 2))], [E.sub(x, E.sub(E.num(2), x)), E.sub(E.sub(x, E.num(2)), x)]];
    for (const [a, b] of pairs) expect(E.formatExpr(a)).not.toBe(E.formatExpr(b));
  });
});

describe('c12.27 · S — graph domain completeness (brief §33)', () => {
  it('S1 · irrational exclusions are refused, rational ones listed completely; floor in a denominator unsupported', () => {
    const q2 = E.div(E.num(1), E.sub(E.pow(x, 2), E.num(2)));
    expect(C.excludedPointsIn(q2, R(-1), R(1))).toEqual([]);   // ±√2 lie outside [−1, 1] (Sturm count 0)
    expect(C.excludedPointsIn(q2, R(-2), R(2))).toBeNull();    // they lie inside [−2, 2]: not drawable exactly
    expect(() => continuityGraph('irr', E.fn(q2), { window: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 }, caption: 'c', altText: 'a' })).toThrow(/cannot be drawn exactly/);
    expect(C.excludedPointsIn(E.div(E.num(1), E.mul(E.sub(x, E.num(1)), E.add(E.mul(E.num(2), x), E.num(1)))), R(-3), R(3))).toEqual([R(-1, 2), R(1)]);
    expect(C.excludedPointsIn(E.div(E.num(1), E.floor(x)), R(-3), R(3))).toBeNull();
  });
  it('S2 · graphs of nested quotients and multiple exclusions break at every excluded point', () => {
    const f = E.fn(E.div(E.num(1), E.div(E.num(1), E.mul(E.sub(x, E.num(1)), E.sub(x, E.num(-1))))));
    const g = continuityGraph('nq', f, { window: { xMin: -3, xMax: 3, yMin: -2, yMax: 8 }, caption: 'c', altText: 'a' });
    expect(g.breaks).toEqual(expect.arrayContaining([-1, 1]));
    for (const b of g.branches) for (const z of [-1, 1]) expect(b.from < z - 1e-9 && b.to > z + 1e-9).toBe(false);
    expect(g.points.filter((p) => p.kind === 'open').map((p) => `${p.xText},${p.yText}`).sort()).toEqual(['1,0', '−1,0']);
  });
});

describe('c12.27 · R — oracle coverage record (brief §24)', () => {
  it('R1 · records the generated-case counts of this file (bounded, not exhaustive)', () => {
    const rec = { checkpoint: '135', file: 'src/curriculum/__tests__/v0840C1227CalculusHardening.test.ts', seed: 20261214,
      families: { nestedQuotients: 'random trees of depth 1–3 over (x − r), r ∈ [−4, 4], and constants 1–5, with + × ÷; exclusions checked against a test-local strict BigInt evaluator on a grid of quarters in [−5, 5]',
        intermediate: '400 random trees of depth 1–4 over x and constants including ±(2⁵³ − 1) and 2⁴⁰, evaluated at integers −3…3, against the test-local evaluator',
        floor: '600 rationals including ±(2⁵³ − 1)/1 and /2', zeroFactor: '60 products 0·k/(x − r)' },
      counts: Object.fromEntries(Object.entries(COUNTS).sort()),
      note: 'Bounded generated families and hand-derived fixtures; not a proof over arbitrary real functions. c12.26 families (300 rational, 200 polynomial, 150 step, 120 piecewise-linear) remain in v0840C1226CalculusModel.test.ts.' };
    const file = path.resolve(__dirname, '../../../qa-results/c12_27-calculus/ORACLE_COVERAGE.json');
    if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(file, `${JSON.stringify(rec, null, 2)}\n`);
    // ordinary runs compare against the tracked record (counts depend only on the seed)
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).counts).toEqual(rec.counts);
  });
});
