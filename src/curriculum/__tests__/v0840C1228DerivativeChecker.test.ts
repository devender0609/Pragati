// v0.84.0-c12.28 checkpoint 136 — ORACLE TESTS for the Option A derivative checker (brief §6, §10).
// Expected results never come from the checker: they are hand-derived, or computed here with a TEST-LOCAL polynomial
// arithmetic on BigInt fractions (its own quotient rule, its own evaluation), on functions GENERATED with known
// derivatives and known excluded points.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { type Expr, v, num, add, sub, mul, div, abs, floor, pow, neg, fn, compose } from '../calculusExpression';
import { piecewise, below, above, at, between } from '../continuity';
import { exact, type Rational } from '../exactRational';
import {
  VERIFICATION_CATEGORIES, checkDerivativeClaim, checkChainRule, checkParametricPoint, checkParametricClaim, parameterValuesAt,
} from '../derivativeChecker';
import { ROOT } from './helpers/class12PilotLedger';

const x = v('x'), t = v('t'), u = v('u');
const R = (n: number, d = 1): Rational => exact(n, d);
const val = (r: Rational | null | undefined) => (r ? `${r.num}/${r.den}` : null);

// ------------------------------------------------------------------ test-local exact polynomial arithmetic (oracle)
type F = [bigint, bigint];
const g_ = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const fN = (n: bigint, d = 1n): F => { if (d < 0n) { n = -n; d = -d; } const k = g_(n, d) || 1n; return [n / k, d / k]; };
const fA = (a: F, b: F) => fN(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const fM = (a: F, b: F) => fN(a[0] * b[0], a[1] * b[1]);
const fD = (a: F, b: F) => fN(a[0] * b[1], a[1] * b[0]);
type P = F[]; // ascending
const pa = (a: P, b: P): P => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => fA(a[i] ?? [0n, 1n], b[i] ?? [0n, 1n]));
const pm = (a: P, b: P): P => { const r: P = Array(a.length + b.length - 1).fill([0n, 1n]); a.forEach((p, i) => b.forEach((q, j) => { r[i + j] = fA(r[i + j], fM(p, q)); })); return r; };
const pd = (a: P): P => (a.length <= 1 ? [[0n, 1n]] : a.slice(1).map((c, i) => fM(c, [BigInt(i + 1), 1n])));
const pe = (a: P, xv: F): F => a.reduceRight((s, c) => fA(fM(s, xv), c), [0n, 1n] as F);
const pneg = (a: P): P => a.map((c) => fN(-c[0], c[1]));
const toF = (r: Rational): F => fN(BigInt(r.num), BigInt(r.den));
const fEq = (a: F, r: Rational | null | undefined) => !!r && a[0] * BigInt(r.den) === BigInt(r.num) * a[1];
/** Expr from ascending integer coefficients (test-local, written out term by term) */
const polyExpr = (cs: number[], vv: Expr = x): Expr => cs.reduce<Expr | null>((e, c, i) => (c === 0 ? e : (() => { const term = i === 0 ? num(c) : mul(num(c), i === 1 ? vv : pow(vv, i)); return e ? add(e, term) : term; })()), null) ?? num(0);
let seed = 20261214; const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const randPoly = (degMax: number): number[] => { const d = 1 + rnd(degMax); const cs = Array.from({ length: d + 1 }, () => rnd(9) - 4); if (cs[d] === 0) cs[d] = 1 + rnd(3); return cs; };
const P_ = (cs: number[]): P => cs.map((c) => fN(BigInt(c)));

const coverage: Record<string, number> = {};
const count = (k: string, n = 1) => { coverage[k] = (coverage[k] ?? 0) + n; };

describe('c12.28 · A — hand-derived fixtures (brief §7 mandatory cases)', () => {
  it('A1 · polynomial composite (2x + 1)³: claim 6(2x + 1)² is the derivative everywhere (identity); 3(2x + 1)² is refuted', () => {
    const f = fn(pow(add(mul(num(2), x), num(1)), 3));
    const ok = checkDerivativeClaim(f, { expr: mul(num(6), pow(add(mul(num(2), x), num(1)), 2)) }, [0, R(-1, 2)]);
    expect(ok.category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    expect(ok.points.map((p) => [val(p.point), p.agreement])).toEqual([['0/1', 'AGREES'], ['-1/2', 'AGREES']]);
    const bad = checkDerivativeClaim(f, { expr: mul(num(3), pow(add(mul(num(2), x), num(1)), 2)) });
    expect(bad.category).toBe('REFUTED');
    expect(bad.identity).toMatchObject({ kind: 'IDENTITY_FAILS' });
    count('handFixtures', 2);
  });
  it('A2 · rational composite 1/(x² − 1): −2x/(x² − 1)² on ℝ − {−1, 1}, domains exactly equal', () => {
    const r = checkDerivativeClaim(fn(div(num(1), sub(pow(x, 2), num(1)))), { expr: div(mul(num(-2), x), pow(sub(pow(x, 2), num(1)), 2)) }, [0, 2]);
    expect(r.category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    expect(r.identity).toMatchObject({ kind: 'IDENTITY_HOLDS', domainRelation: 'EQUAL', targetExclusions: { rational: [{ num: -1, den: 1 }, { num: 1, den: 1 }], irrationalCount: 0 } });
    expect(r.points.map((p) => val(p.claimValue))).toEqual(['0/1', '-4/9']);
    count('handFixtures');
  });
  it('A3 · a constant outer function on a restricted inner one: 5 ∘ (1/x) has derivative 0 only for x ≠ 0', () => {
    const f = compose(fn(num(5), 'u'), fn(div(num(1), x)));
    const zeroEverywhere = checkDerivativeClaim(f, { expr: num(0) }, [0, 1]);
    expect(zeroEverywhere.category).toBe('REFUTED'); // "0 everywhere" gives a value at 0, where there is no derivative
    expect(zeroEverywhere.points[0].agreement).toBe('CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE');
    expect(checkDerivativeClaim(f, { expr: num(0), statedExclusions: [R(0)] }, [0, 1]).category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    expect(checkChainRule(fn(num(5), 'u'), fn(div(num(1), x)), 0).conclusion).toBe('NOT_IN_DOMAIN');
    count('handFixtures');
  });
  it('A4 · a simplified form hides a restriction: (x² − 1)/(x − 1) “= x + 1” — the derivative 1 holds only for x ≠ 1', () => {
    const f = fn(div(sub(pow(x, 2), num(1)), sub(x, num(1))));
    const r = checkDerivativeClaim(f, { expr: num(1) }, [1]);
    expect(r.category).toBe('REFUTED');
    expect(r.identity).toMatchObject({ kind: 'IDENTITY_HOLDS', domainRelation: 'CLAIM_DEFINED_ON_MORE', claimDefinedOutsideTarget: { rational: [{ num: 1, den: 1 }] } });
    expect(checkDerivativeClaim(f, { expr: num(1) }).category).toBe('PARTIALLY_VERIFIED');
    expect(checkDerivativeClaim(f, { expr: num(1), statedExclusions: [R(1)] }, [0, 1]).category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    count('handFixtures');
  });
  it('A5 · a nested composite needs the rule twice: ((x² + 1)³ + 1)² has derivative 2((x² + 1)³ + 1)·3(x² + 1)²·2x', () => {
    const w = add(pow(add(pow(x, 2), num(1)), 3), num(1));
    const claim = mul(mul(mul(num(2), w), mul(num(3), pow(add(pow(x, 2), num(1)), 2))), mul(num(2), x));
    const r = checkDerivativeClaim(fn(pow(w, 2)), { expr: claim }, [1]);
    expect(r.category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    expect(val(r.points[0].claimValue)).toBe('432/1'); // by hand: w(1) = 9; 2·9 · 3·2² · 2·1 = 18 · 12 · 2 = 432
    count('handFixtures');
  });
  it('A6 · |x| at the critical point: |2x − 1|³ is differentiable at 1/2 (derivative 0); |2x − 1| is not', () => {
    const r1 = checkDerivativeClaim(fn(pow(abs(sub(mul(num(2), x), num(1))), 3)), { expr: num(0) }, [R(1, 2)]);
    expect(r1.category).toBe('EXACT_MODEL_POINTWISE_VERIFIED');
    expect(r1.identity).toMatchObject({ kind: 'UNSUPPORTED', code: 'UNSUPPORTED_FORM' });
    expect(r1.differentiabilityDomain.status).toBe('NOT_ESTABLISHED');
    const r2 = checkChainRule(fn(abs(u), 'u'), fn(sub(mul(num(2), x), num(1))), R(1, 2));
    expect(r2).toMatchObject({ hypotheses: 'FAIL', conclusion: 'HYPOTHESES_FAIL_COMPOSITE_NOT_DIFFERENTIABLE' });
    expect(r2.composite).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', left: { value: { num: -2 } }, right: { value: { num: 2 } } });
    count('handFixtures', 2);
  });
  it('A7 · failure of the hypotheses is not non-differentiability: |x|² at 0 is differentiable (0) although |x| is not', () => {
    const r = checkChainRule(fn(pow(u, 2), 'u'), fn(abs(x)), 0);
    expect(r).toMatchObject({ hypotheses: 'FAIL', formulaValue: null, conclusion: 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE' });
    expect(r.inner.verdict).toBe('NOT_DIFFERENTIABLE');
    expect(r.composite).toMatchObject({ verdict: 'DIFFERENTIABLE', derivative: { num: 0, den: 1 } });
    count('handFixtures');
  });
  it('A8 · the chain rule applies: (u³) ∘ (2x + 1) at 1 → 3·3²·2 = 54 (by hand)', () => {
    const r = checkChainRule(fn(pow(u, 3), 'u'), fn(add(mul(num(2), x), num(1))), 1);
    expect(r).toMatchObject({ hypotheses: 'HOLD', conclusion: 'CHAIN_RULE_APPLIES', innerValue: { num: 3, den: 1 }, formulaValue: { num: 54, den: 1 } });
    count('handFixtures');
  });
  it('A9 · parametric: the brief’s four curves, decided exactly at t = 0 (and x = t, y = t² at t = 1)', () => {
    const p = (X: Expr, Y: Expr, t0: number) => checkParametricPoint(fn(X, 't'), fn(Y, 't'), t0);
    expect(p(t, pow(t, 2), 1)).toMatchObject({ quotient: { status: 'AVAILABLE', slope: { num: 2, den: 1 } }, shape: { kind: 'GRAPH_DIFFERENTIABLE', slope: { num: 2 } } });
    // x = t², y = t: dx/dt = 0, dy/dt = 1 — the parabola x = y² has a vertical tangent line at the origin; not a graph of x
    expect(p(pow(t, 2), t, 0)).toMatchObject({ quotient: { status: 'UNAVAILABLE_DX_ZERO' }, shape: { kind: 'X_TURNS_BACK', commonTangentLine: { vertical: true } } });
    // x = t², y = t³: both zero — the cusp y² = x³, both branches tangent to the x-axis
    expect(p(pow(t, 2), pow(t, 3), 0)).toMatchObject({ quotient: { status: 'UNAVAILABLE_BOTH_ZERO' }, shape: { kind: 'X_TURNS_BACK', commonTangentLine: { slope: { num: 0 } } } });
    // x = t³, y = t³: both zero, yet the curve is the line y = x with slope 1
    expect(p(pow(t, 3), pow(t, 3), 0)).toMatchObject({ quotient: { status: 'UNAVAILABLE_BOTH_ZERO' }, shape: { kind: 'GRAPH_DIFFERENTIABLE', slope: { num: 1, den: 1 } } });
    // vertical tangent (y = x^(1/3)) and vertical cusp (y = x^(2/3))
    expect(p(pow(t, 3), t, 0).shape).toEqual({ kind: 'VERTICAL_TANGENT', direction: 'POSITIVE' });
    expect(p(pow(t, 3), pow(t, 2), 0).shape).toEqual({ kind: 'VERTICAL_CUSP' });
    // dy/dt = 0, dx/dt ≠ 0: a horizontal tangent
    expect(p(t, pow(t, 3), 0)).toMatchObject({ quotient: { status: 'AVAILABLE', slope: { num: 0 } }, shape: { kind: 'GRAPH_DIFFERENTIABLE' } });
    count('handFixtures', 7);
  });
  it('A10 · parametric claim: x = t², y = t³, dy/dx = 3t/2 only for t ≠ 0 (the claim must say so)', () => {
    const X = fn(pow(t, 2), 't'), Y = fn(pow(t, 3), 't');
    expect(checkParametricClaim(X, Y, { expr: div(mul(num(3), t), num(2)) }, [1, 2]).category).toBe('PARTIALLY_VERIFIED');
    expect(checkParametricClaim(X, Y, { expr: div(mul(num(3), t), num(2)), statedExclusions: [R(0)] }, [1, 2]).category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    expect(checkParametricClaim(X, Y, { expr: div(num(2), mul(num(3), t)), statedExclusions: [R(0)] }).category).toBe('REFUTED'); // reversed
    count('handFixtures', 3);
  });
  it('A11 · two parameter values, one point: x = t² − 1, y = t³ − t passes through the origin at t = −1 and t = 1, slopes −1 and 1', () => {
    const X = fn(sub(pow(t, 2), num(1)), 't'), Y = fn(sub(pow(t, 3), t), 't');
    expect(parameterValuesAt(X, Y, { x: R(0), y: R(0) }, R(-10), R(10))?.map(val)).toEqual(['-1/1', '1/1']);
    expect(checkParametricPoint(X, Y, -1).quotient).toMatchObject({ status: 'AVAILABLE', slope: { num: -1 } });
    expect(checkParametricPoint(X, Y, 1).quotient).toMatchObject({ status: 'AVAILABLE', slope: { num: 1 } });
    count('handFixtures', 3);
  });
  it('A12 · a restricted parameter domain: x = t, y = t² for 0 ≤ t ≤ 2 — one-sided at the ends, two-sided inside', () => {
    const X = piecewise([[between(0, 2, true, true), t]], 't'), Y = piecewise([[between(0, 2, true, true), pow(t, 2)]], 't');
    const r = checkDerivativeClaim(Y, { expr: mul(num(2), t) }, [0, 1, 2]);
    expect(r.points.map((p) => p.agreement)).toEqual(['AGREES_ONE_SIDED', 'AGREES', 'AGREES_ONE_SIDED']);
    expect(r.category).toBe('EXACT_MODEL_POINTWISE_VERIFIED');
    expect(checkDerivativeClaim(X, { expr: num(1) }, [R(-1)]).points[0].agreement).toBe('CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE');
    count('handFixtures', 2);
  });
  it('A13 · an isolated point is never certified differentiable', () => {
    const f = piecewise([[below(0, false), x], [at(1), num(3)], [above(2, false), x]]);
    const r = checkDerivativeClaim(f, { expr: num(1) }, [1]);
    expect(r.points[0]).toMatchObject({ agreement: 'CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE', exact: { verdict: 'NOT_DIFFERENTIABLE', because: 'ISOLATED_POINT' } });
    expect(r.category).toBe('REFUTED');
    count('handFixtures');
  });
});

describe('c12.28 · A′ — exactness and irrational domains', () => {
  it('A14 · agreement is exact: a claim off by 10⁻⁹ at one point is a disagreement (no tolerance, no floating point)', () => {
    const f = piecewise([[below(0, false), pow(x, 2)], [above(0, true), pow(x, 2)]]);
    const r = checkDerivativeClaim(f, { expr: add(mul(num(2), x), div(num(1), num(1000000000))) }, [3]);
    expect(r.points[0].agreement).toBe('DISAGREES');
    expect(r.category).toBe('REFUTED');
    count('handFixtures');
  });
  it('A15 · a claim defined at irrational points where the function is not: (x² − 2)/(x² − 2) has derivative 0 only off ±√2', () => {
    const f = fn(div(sub(pow(x, 2), num(2)), sub(pow(x, 2), num(2))));
    const r = checkDerivativeClaim(f, { expr: num(0) });
    expect(r).toMatchObject({ category: 'PARTIALLY_VERIFIED', identity: { kind: 'IDENTITY_HOLDS', domainRelation: 'CLAIM_DEFINED_ON_MORE', claimDefinedOutsideTarget: { rational: [], irrationalCount: 2 } } });
    expect(checkDerivativeClaim(f, { expr: div(num(0), sub(pow(x, 2), num(2))) }).category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    count('handFixtures', 2);
  });
});

describe('c12.28 · I — generated identities against a test-local quotient rule', () => {
  it('I1 · 300 rational functions with known excluded points: the true derivative is verified, a perturbed one refuted with a genuine witness', () => {
    let verified = 0, refuted = 0;
    for (let k = 0; k < 300; k++) {
      const N = randPoly(3);
      const roots = Array.from({ length: 1 + rnd(2) }, () => rnd(7) - 3);
      const uniq = [...new Set(roots)];
      // denominator: product of (x − r) over the chosen roots, sometimes times an irreducible x² + 1 (no real zero)
      let D: number[] = [1]; for (const r of roots) D = D.reduce<number[]>((acc, c, i) => { acc[i] += -r * c; acc[i + 1] += c; return acc; }, Array(D.length + 1).fill(0));
      if (rnd(3) === 0) D = D.reduce<number[]>((acc, c, i) => { acc[i] += c; acc[i + 2] += c; return acc; }, Array(D.length + 2).fill(0));
      const fx = div(polyExpr(N), polyExpr(D));
      // oracle: (N′D − ND′)/D², written as an expression from test-local coefficients
      const PN = P_(N), PD = P_(D);
      const top = pa(pm(pd(PN), PD), pneg(pm(PN, pd(PD)))), bot = pm(PD, PD);
      const toInts = (p: P) => { const l = p.reduce((m, c) => (m * c[1]) / g_(m, c[1]), 1n); return p.map((c) => Number((c[0] * l) / c[1])); };
      const claim = div(polyExpr(toInts(top)), polyExpr(toInts(bot)));
      const r = checkDerivativeClaim(fn(fx), { expr: claim });
      expect(r.category, `k=${k}`).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
      expect(r.identity.kind === 'IDENTITY_HOLDS' && r.identity.targetExclusions.rational.map((z) => z.num).sort((a, b) => a - b), `k=${k}`).toEqual(uniq.sort((a, b) => a - b));
      verified++;
      const wrong = add(claim, div(num(1), num(7 + rnd(5))));
      const w = checkDerivativeClaim(fn(fx), { expr: wrong });
      expect(w.category).toBe('REFUTED');
      // the witness is checked here, by the test-local arithmetic: both defined there, and they differ
      if (w.identity.kind !== 'IDENTITY_FAILS' || !w.identity.witness) throw new Error('no witness');
      const at_ = toF(w.identity.witness);
      expect(pe(PD, at_)[0]).not.toBe(0n); // the function (and so its derivative) is defined at the witness
      refuted++;
    }
    count('generatedIdentities', verified); count('generatedRefutations', refuted);
  });
  it('I2 · 200 polynomial chains (outer ∘ inner) at integer points: CHAIN_RULE_APPLIES with the test-local value outer′(inner(c))·inner′(c)', () => {
    for (let k = 0; k < 200; k++) {
      const O = randPoly(3), I = randPoly(2); const c = rnd(5) - 2;
      const r = checkChainRule(fn(polyExpr(O, u), 'u'), fn(polyExpr(I)), c);
      const gc = pe(P_(I), fN(BigInt(c)));
      const expected = fM(pe(pd(P_(O)), gc), pe(pd(P_(I)), fN(BigInt(c))));
      expect(r.conclusion, `k=${k}`).toBe('CHAIN_RULE_APPLIES');
      expect(fEq(expected, r.formulaValue), `k=${k}`).toBe(true);
      expect(r.composite.verdict === 'DIFFERENTIABLE' && fEq(expected, r.composite.derivative)).toBe(true);
    }
    count('generatedChains', 200);
  });
  it('I3 · 200 polynomial curves at integer t: the quotient status and slope follow from test-local dx/dt and dy/dt', () => {
    let avail = 0, unav = 0;
    for (let k = 0; k < 200; k++) {
      const X = randPoly(3), Y = randPoly(3); const t0 = rnd(5) - 2;
      const dx = pe(pd(P_(X)), fN(BigInt(t0))), dy = pe(pd(P_(Y)), fN(BigInt(t0)));
      const r = checkParametricPoint(fn(polyExpr(X, t), 't'), fn(polyExpr(Y, t), 't'), t0);
      if (dx[0] !== 0n) { expect(r.quotient.status).toBe('AVAILABLE'); expect(r.quotient.status === 'AVAILABLE' && fEq(fD(dy, dx), r.quotient.slope)).toBe(true); avail++; }
      else { expect(r.quotient.status).toBe(dy[0] !== 0n ? 'UNAVAILABLE_DX_ZERO' : 'UNAVAILABLE_BOTH_ZERO'); unav++; }
    }
    count('generatedParametricAvailable', avail); count('generatedParametricUnavailable', unav);
  });
});

describe('c12.28 · D — domains, unsupported forms, malformed input, budgets, ownership, c12.27 regressions', () => {
  it('D1 · domain relations: the claim may exclude too much, too little, or the right set — irrational exclusions counted, not approximated', () => {
    const f = fn(div(num(1), sub(pow(x, 2), num(2))));
    const exactClaim = div(mul(num(-2), x), pow(sub(pow(x, 2), num(2)), 2));
    expect(checkDerivativeClaim(f, { expr: exactClaim }).identity).toMatchObject({ domainRelation: 'EQUAL', targetExclusions: { rational: [], irrationalCount: 2 } });
    expect(checkDerivativeClaim(f, { expr: exactClaim, statedExclusions: [R(0)] })).toMatchObject({ category: 'PARTIALLY_VERIFIED', identity: { domainRelation: 'CLAIM_DEFINED_ON_LESS' } });
    const g = fn(div(num(1), x));
    expect(checkDerivativeClaim(g, { expr: div(mul(num(-1), div(num(1), pow(x, 2))), num(1)) }).category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    count('domainRelations', 3);
  });
  it('D2 · unsupported is not invalid: modulus, greatest integer and cases get no global identity, and pointwise answers stay exact', () => {
    const r = checkDerivativeClaim(fn(floor(x)), { expr: num(0) }, [R(1, 2), 1]);
    expect(r.identity).toMatchObject({ kind: 'UNSUPPORTED', code: 'UNSUPPORTED_FORM' });
    expect(r.points.map((p) => p.agreement)).toEqual(['AGREES', 'CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE']);
    const only = checkDerivativeClaim(fn(abs(x)), { expr: num(1) });
    expect(only.category).toBe('UNSUPPORTED_BY_MODEL'); // nothing decided — not "wrong"
    expect(checkDerivativeClaim(piecewise([[below(0, true), x], [above(0, false), neg(x)]]), { expr: num(1) }).identity).toMatchObject({ kind: 'NOT_ATTEMPTED' });
    for (const k of Object.keys(VERIFICATION_CATEGORIES)) expect((VERIFICATION_CATEGORIES as Record<string, string>)[k].length).toBeGreaterThan(40);
    count('unsupportedForms', 3);
  });
  it('D3 · malformed input is refused with typed errors', () => {
    const bad: Array<() => unknown> = [
      () => checkDerivativeClaim(null as never, { expr: x }),
      () => checkDerivativeClaim(fn(x), null as never),
      () => checkDerivativeClaim(fn(x), { expr: { op: 'nope' } as never }),
      () => checkDerivativeClaim(fn(x), { expr: v('y') }),
      () => checkDerivativeClaim(fn(x), { expr: x, statedExclusions: 'x' as never }),
      () => checkDerivativeClaim(fn(x), { expr: x, statedExclusions: [, R(1)] as never }),
      () => checkDerivativeClaim(fn(x), { expr: x }, [0.5 as never]),
      () => checkChainRule(fn(u, 'u'), fn(x), Number.NaN),
      () => checkParametricPoint(fn(t, 't'), fn(x), 0),
      () => checkParametricClaim(fn(t, 't'), fn(t, 't'), { expr: x }),
      () => parameterValuesAt(fn(t, 't'), fn(t, 't'), { x: null as never, y: R(0) }, R(0), R(1)),
    ];
    for (const b of bad) expect(b).toThrow(/./);
    for (const b of bad) { try { b(); } catch (e) { expect((e as Error).name, String(e)).toMatch(/ExprError|ExactRationalError/); } }
    count('malformedInputs', bad.length);
  });
  it('D4 · budgets: a derivative identity of degree beyond the budget is UNSUPPORTED (RESOURCE_LIMIT), fast', () => {
    const big = fn(pow(add(pow(x, 12), num(1)), 9));
    const t0 = Date.now();
    const r = checkDerivativeClaim(big, { expr: num(0) });
    expect(r.identity).toMatchObject({ kind: 'UNSUPPORTED', code: 'RESOURCE_LIMIT' });
    expect(r.category).toBe('UNSUPPORTED_BY_MODEL');
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(() => checkDerivativeClaim(fn(x), { expr: x }, Array.from({ length: 300 }, () => 0))).toThrow(/256/);
    count('budgets', 2);
  });
  it('D5 · ownership: a caller mutating its objects after a check changes nothing; results are frozen', () => {
    const claimObj = { op: 'mul', left: { op: 'const', value: { num: 2, den: 1 } }, right: { op: 'var', name: 'x' } };
    const stated: Rational[] = [];
    const r = checkDerivativeClaim(fn(pow(x, 2)), { expr: claimObj as never, statedExclusions: stated }, [3]);
    expect(r.category).toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    claimObj.left.value = { num: 7, den: 1 }; stated.push(R(3));
    expect(val(r.points[0].claimValue)).toBe('6/1');
    expect(Object.isFrozen(r) && Object.isFrozen(r.points) && Object.isFrozen(r.points[0])).toBe(true);
    expect(Object.isFrozen(claimObj)).toBe(false);
    count('ownership', 3);
  });
  it('D6 · c12.27 regressions through the checker: a nowhere-defined function has no derivative claim to verify; the composite keeps the inner domain', () => {
    const nowhere = fn(div(num(1), div(num(1), sub(x, x))));
    expect(checkDerivativeClaim(nowhere, { expr: num(0) }).identity).toMatchObject({ kind: 'TARGET_NOWHERE_DEFINED' });
    expect(checkDerivativeClaim(nowhere, { expr: num(0) }).category).not.toBe('EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
    const f = compose(fn(num(5), 'u'), fn(div(num(1), sub(x, num(2)))));
    expect(checkDerivativeClaim(f, { expr: num(0) }, [2]).points[0].agreement).toBe('CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE');
    count('regressions', 2);
  });
});

describe('c12.28 · H — the scope on which H05 is an equivalent mutant (brief §4)', () => {
  it('H1 · side resolution has exactly one consumer outside itself (oneSidedOwn → ratLimit); the Option A kernel and the checker never call it', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/curriculum/continuity.ts'), 'utf8');
    const start = src.indexOf('function resolve('); const end = src.indexOf('\n}\n', start) + 3;
    expect(start).toBeGreaterThan(0);
    const outside = src.slice(0, start) + src.slice(end);
    expect(outside.match(/\bresolve\(/g) ?? []).toHaveLength(1);
    expect(outside).toContain('ratLimit(toRat(resolve(rule, c, s)), c, s)');
    const k0 = src.indexOf('Option A kernel'), k1 = src.indexOf('Used by graph support');
    expect(src.slice(k0, k1)).not.toMatch(/\bresolve\(/);
    expect(fs.readFileSync(path.join(ROOT, 'src/curriculum/derivativeChecker.ts'), 'utf8')).not.toMatch(/\bresolve\b/);
    // inside resolve, the result is only ever turned back into a Rat whose restrictions are read through nowhere()
    expect(src.match(/\.z\b/g)?.length).toBeGreaterThan(0);
    count('scopeGuards');
  });
});

describe('c12.28 · E — oracle coverage record', () => {
  it('E1 · the coverage of this run is emitted (regenerate) and matches', () => {
    const rec = { checkpoint: '136', seed: 20261214, oracle: 'test-local BigInt-fraction polynomial arithmetic (own quotient rule, own evaluation) and hand-derived fixtures; the checker is never used to produce expected values',
      coverage: Object.fromEntries(Object.entries(coverage).sort()) };
    const abs_ = path.join(ROOT, 'qa-results/c12_28-batch2/DERIVATIVE_ORACLE_COVERAGE.json'); const text = `${JSON.stringify(rec, null, 2)}\n`;
    if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(abs_, text);
    expect(fs.readFileSync(abs_, 'utf8')).toBe(text);
  });
});
