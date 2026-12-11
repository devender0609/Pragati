/**
 * v0.84.0-c12.20 checkpoint 128: the exact inverse-trigonometry infrastructure (brief §6, §7 and §12–§16).
 * Expected values are hand-derived from the NCERT branch table (lemh102 §2.2) and from unit-circle
 * values. The numeric oracle below uses only Math.sin, Math.cos and Math.tan, never the module under
 * test, to confirm that each exact answer has the right forward value and lies in the right branch.
 */
import { describe, expect, it } from 'vitest';
import {
  BRANCH_TABLE, INVERSE_NAMES, type InverseName, approximateInverse, branchOf, compareSpecialToRational,
  forwardOfInverse, inDomain, inPrincipalRange, inverseOfForward, notation, principalValue, specialArgument,
} from '../inverseTrig';
import { piMultiple } from '../angleMeasure';
import { valueAt } from '../circularFunctions';
import { exact as q } from '../exactRational';

const X = (p: number, d = 1, k = 1) => specialArgument(p, d, k)!;
const pv = (f: InverseName, x: ReturnType<typeof X>) => principalValue(f, x);
const textOf = (r: ReturnType<typeof principalValue>) => (r.kind === 'value' ? r.text : r.kind);
const fwd: Record<InverseName, (t: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (t) => Math.cos(t) / Math.sin(t), sec: (t) => 1 / Math.cos(t), cosec: (t) => 1 / Math.sin(t),
};
const numeric = (x: ReturnType<typeof X>) => (x.p / x.q) * Math.sqrt(x.k);
const rangeNum: Record<InverseName, (y: number) => boolean> = {
  sin: (y) => y >= -Math.PI / 2 - 1e-12 && y <= Math.PI / 2 + 1e-12,
  cos: (y) => y >= -1e-12 && y <= Math.PI + 1e-12,
  tan: (y) => y > -Math.PI / 2 && y < Math.PI / 2,
  cot: (y) => y > 0 && y < Math.PI,
  sec: (y) => y >= -1e-12 && y <= Math.PI + 1e-12 && Math.abs(y - Math.PI / 2) > 1e-9,
  cosec: (y) => y >= -Math.PI / 2 - 1e-12 && y <= Math.PI / 2 + 1e-12 && Math.abs(y) > 1e-9,
};

describe('c12.20 · T — branch table (ITF-01)', () => {
  it('T1 · one row per function, NCERT notation, the stated domains and ranges', () => {
    expect(BRANCH_TABLE.map((r) => r.name)).toEqual(['sin', 'cos', 'cosec', 'sec', 'tan', 'cot']);
    const d = Object.fromEntries(BRANCH_TABLE.map((r) => [r.notation, [r.domain.display, r.range.display]]));
    expect(d).toEqual({
      'sin⁻¹': ['[−1, 1]', '[−π/2, π/2]'],
      'cos⁻¹': ['[−1, 1]', '[0, π]'],
      'cosec⁻¹': ['R − (−1, 1)', '[−π/2, π/2] − {0}'],
      'sec⁻¹': ['R − (−1, 1)', '[0, π] − {π/2}'],
      'tan⁻¹': ['R', '(−π/2, π/2)'],
      'cot⁻¹': ['R', '(0, π)'],
    });
    expect(JSON.stringify(BRANCH_TABLE)).not.toMatch(/Infinity|null|NaN/);
    expect(INVERSE_NAMES).toHaveLength(6);
    expect(notation('sin')).toBe('sin⁻¹');
  });

  it('T2 · endpoints: closed, open, excluded points and the disconnected domains are exact', () => {
    // domain membership: interior, boundary, excluded, zero, negative, out of domain
    const cases: Array<[InverseName, ReturnType<typeof X>, boolean]> = [
      ['sin', X(1), true], ['sin', X(-1), true], ['sin', X(0), true], ['sin', X(1, 2, 3), true], ['sin', X(2), false], ['sin', X(-1, 1, 2), false],
      ['cos', X(-1, 2), true], ['cos', X(1, 3, 5), true], ['cos', X(1, 3, 10), false], ['cos', X(3, 2, 2), false],
      ['sec', X(0), false], ['sec', X(1, 2), false], ['sec', X(1), true], ['sec', X(-1), true], ['sec', X(-2), true], ['sec', X(2, 3, 3), true],
      ['cosec', X(-1, 2, 2), false], ['cosec', X(1, 1, 2), true], ['cosec', X(-1, 1, 2), true],
      ['tan', X(-1000), true], ['cot', X(0), true],
    ];
    for (const [f, x, want] of cases) expect(inDomain(f, x), `${f} ${JSON.stringify(x)}`).toBe(want);
    // range membership, open versus closed endpoints and excluded points
    expect(inPrincipalRange('sin', piMultiple(1, 2))).toBe(true);
    expect(inPrincipalRange('tan', piMultiple(1, 2))).toBe(false);
    expect(inPrincipalRange('cot', piMultiple(0))).toBe(false);
    expect(inPrincipalRange('cot', piMultiple(1))).toBe(false);
    expect(inPrincipalRange('cos', piMultiple(1))).toBe(true);
    expect(inPrincipalRange('sec', piMultiple(1, 2))).toBe(false);
    expect(inPrincipalRange('sec', piMultiple(1))).toBe(true);
    expect(inPrincipalRange('cosec', piMultiple(0))).toBe(false);
    expect(inPrincipalRange('cosec', piMultiple(-1, 2))).toBe(true);
    // the exact comparison of (p/q)√k with a rational
    expect(compareSpecialToRational(X(1, 2, 3), q(1))).toBe(-1);
    expect(compareSpecialToRational(X(-1, 2, 3), q(-1))).toBe(1);
    expect(compareSpecialToRational(X(2, 3, 3), q(1))).toBe(1); // 2/√3 ≈ 1.1547
    expect(compareSpecialToRational(X(1, 1, 2), q(141421, 100000))).toBe(1);
    expect(compareSpecialToRational(X(1, 1, 2), q(141422, 100000))).toBe(-1);
  });
});

// Hand-derived: the special values each forward function takes at multiples of π/6 and π/4 (magnitudes).
const SUPPORTED: Record<InverseName, string[]> = {
  sin: ['0/1/1', '1/1/1', '1/2/1', '1/2/2', '1/2/3'], cos: ['0/1/1', '1/1/1', '1/2/1', '1/2/2', '1/2/3'],
  tan: ['0/1/1', '1/1/1', '1/1/3', '1/3/3'], cot: ['0/1/1', '1/1/1', '1/1/3', '1/3/3'],
  sec: ['1/1/1', '2/1/1', '1/1/2', '2/3/3'], cosec: ['1/1/1', '2/1/1', '1/1/2', '2/3/3'],
};

describe('c12.20 · V — principal values (ITF-02)', () => {
  it('V1 · the oracle values from the brief', () => {
    expect(textOf(pv('sin', X(1, 2)))).toBe('π/6');
    expect(textOf(pv('sin', X(-1, 2)))).toBe('−π/6');
    expect(textOf(pv('cos', X(-1, 2)))).toBe('2π/3');
    expect(textOf(pv('tan', X(-1)))).toBe('−π/4');
    expect(textOf(pv('cot', X(-1)))).toBe('3π/4');
    expect(textOf(pv('sec', X(-2)))).toBe('2π/3');
    expect(textOf(pv('cosec', X(-2)))).toBe('−π/6');
  });

  it('V2 · the full special-value grid: every answer lies in the branch and has the right forward value', () => {
    const args = [[0, 1, 1], [1, 1, 1], [1, 2, 1], [1, 2, 2], [1, 2, 3], [1, 1, 3], [1, 3, 3], [2, 1, 1], [1, 1, 2], [2, 3, 3]];
    let values = 0;
    for (const f of INVERSE_NAMES) for (const [p, d, k] of args) for (const s of [1, -1]) {
      const x = X(s * p, d, k);
      const r = pv(f, x);
      if (!inDomain(f, x)) { expect(r.kind, `${f}(${s * p}/${d}√${k})`).toBe('outside_domain'); continue; }
      const key = `${p}/${d}/${k}`;
      expect(r.kind, `${f}(${s * p}/${d}√${k})`).toBe(SUPPORTED[f].includes(key) ? 'value' : 'unsupported');
      if (r.kind !== 'value') continue;
      const y = (r.angle.piNum / r.angle.piDen) * Math.PI;
      expect(rangeNum[f](y), `${f} branch`).toBe(true);
      expect(Math.abs(fwd[f](y) - numeric(x)), `${f}(${y})`).toBeLessThan(1e-9);
      values += 1;
    }
    expect(values).toBe(2 * (5 + 5 + 4 + 4 + 4 + 4)); // ± each magnitude (zero is visited twice, as +0 and −0)
  });

  it('V3 · boundaries, excluded inputs, unsupported inputs and malformed input are told apart, never NaN', () => {
    expect(textOf(pv('sin', X(1)))).toBe('π/2');
    expect(textOf(pv('sin', X(-1)))).toBe('−π/2');
    expect(textOf(pv('cos', X(-1)))).toBe('π');
    expect(textOf(pv('cos', X(1)))).toBe('0');
    expect(textOf(pv('cot', X(0)))).toBe('π/2');
    expect(textOf(pv('sec', X(1)))).toBe('0');
    expect(textOf(pv('sec', X(-1)))).toBe('π');
    expect(pv('sec', X(1, 2)).kind).toBe('outside_domain'); // undefined, not an evaluator limit
    expect(pv('sin', X(2)).kind).toBe('outside_domain');
    expect(pv('cosec', X(0)).kind).toBe('outside_domain');
    expect(pv('sin', X(1, 3)).kind).toBe('unsupported'); // defined, but not a special value
    expect(pv('tan', X(2)).kind).toBe('unsupported');
    expect(principalValue('sin', { p: 0.5, q: 1, k: 1 }).kind).toBe('malformed');
    expect(principalValue('sin', { p: 1, q: 0, k: 1 }).kind).toBe('malformed');
    expect(specialArgument(1, 0)).toBeNull();
    for (const f of INVERSE_NAMES) for (const x of [X(1, 3), X(5), X(0), X(-3, 2)]) expect(JSON.stringify(principalValue(f, x))).not.toMatch(/NaN|null|Infinity/);
  });

  it('V4 · f⁻¹(f(θ)): the brief example, negative angles, several periods, endpoints, asymptotic points', () => {
    const t = (f: InverseName, n: number, d: number) => { const r = inverseOfForward(f, piMultiple(n, d)); return r.kind === 'value' ? r.text : 'undefined'; };
    expect(t('sin', 3, 5)).toBe('2π/5');
    expect(t('sin', -7, 6)).toBe('π/6');
    expect(t('sin', 13, 6)).toBe('π/6');
    expect(t('sin', 1, 2)).toBe('π/2');
    expect(t('sin', -1, 2)).toBe('−π/2');
    expect(t('cos', -1, 3)).toBe('π/3');
    expect(t('cos', 7, 6)).toBe('5π/6');
    expect(t('cos', 1, 1)).toBe('π');
    expect(t('cos', 2, 1)).toBe('0');
    expect(t('tan', 3, 4)).toBe('−π/4');
    expect(t('tan', -11, 5)).toBe('−π/5');
    expect(t('tan', 1, 2)).toBe('undefined');
    expect(t('tan', -3, 2)).toBe('undefined');
    expect(t('cot', -1, 4)).toBe('3π/4');
    expect(t('cot', 1, 1)).toBe('undefined');
    expect(t('sec', 5, 3)).toBe('π/3');
    expect(t('sec', 1, 2)).toBe('undefined');
    expect(t('cosec', 5, 4)).toBe('−π/4');
    expect(t('cosec', 0, 1)).toBe('undefined');
    const r = inverseOfForward('sin', piMultiple(2, 5));
    expect(r.kind === 'value' && r.equalsInput).toBe(true);
    const r2 = inverseOfForward('sin', piMultiple(3, 5));
    expect(r2.kind === 'value' && r2.equalsInput).toBe(false); // cancellation is not unrestricted
  });

  it('V5 · reduction agrees with the numeric oracle on generated angles, and with the special-value evaluator', () => {
    let s = 7;
    const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
    let checked = 0;
    for (let i = 0; i < 3000; i += 1) {
      const d = 1 + Math.floor(rnd() * 24), n = Math.floor(rnd() * 200) - 100;
      for (const f of INVERSE_NAMES) {
        const r = inverseOfForward(f, piMultiple(n, d));
        const theta = (n / d) * Math.PI;
        const v = fwd[f](theta);
        if (r.kind !== 'value') { expect(r.kind).toBe('forward_undefined'); expect(Math.abs(v) > 1e6 || !Number.isFinite(v), `${f}(${n}π/${d})`).toBe(true); continue; }
        const y = (r.angle.piNum / r.angle.piDen) * Math.PI;
        expect(rangeNum[f](y)).toBe(true);
        expect(Math.abs(fwd[f](y) - v) / Math.max(1, Math.abs(v)), `${f}(${n}π/${d})`).toBeLessThan(1e-7);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(15000);
    // consistency between the two exact paths at special angles
    for (const f of INVERSE_NAMES) for (let k = -24; k <= 24; k += 1) {
      const comp = inverseOfForward(f, piMultiple(k, 12));
      if (comp.kind !== 'value') continue;
      const x = (() => { try { const v = valueAt(piMultiple(k, 12), branchOf(f).forward); return v.kind === 'defined' ? v.exact : null; } catch { return null; } })();
      if (!x) continue;
      const direct = principalValue(f, x);
      expect(direct.kind === 'value' && direct.text).toBe(comp.text);
    }
  });

  it('V6 · f(f⁻¹(x)) = x needs x in the domain, not an expressible value', () => {
    expect(forwardOfInverse('sin', X(1, 3))).toEqual({ kind: 'value', value: X(1, 3) });
    expect(forwardOfInverse('sin', X(3, 2)).kind).toBe('outside_domain');
    expect(forwardOfInverse('sec', X(1, 2)).kind).toBe('outside_domain');
    expect(forwardOfInverse('tan', X(1000)).kind).toBe('value');
  });

  it('V7 · numeric sampling: cot⁻¹ is not atan(1/x); domains give null, never NaN', () => {
    expect(approximateInverse('cot', -1)).toBeCloseTo((3 * Math.PI) / 4, 12);
    expect(Math.atan(1 / -1)).toBeCloseTo(-Math.PI / 4, 12); // negative control: the wrong formula leaves (0, π)
    expect(approximateInverse('cot', 0)).toBeCloseTo(Math.PI / 2, 12);
    expect(approximateInverse('sec', -2)).toBeCloseTo((2 * Math.PI) / 3, 12);
    expect(approximateInverse('cosec', -2)).toBeCloseTo(-Math.PI / 6, 12);
    for (const [f, x] of [['sin', 1.5], ['cos', -1.0001], ['sec', 0.5], ['cosec', 0], ['sin', Number.NaN], ['tan', Infinity]] as const) expect(approximateInverse(f, x)).toBeNull();
    for (const f of INVERSE_NAMES) for (let x = -5; x <= 5; x += 0.01) { const y = approximateInverse(f, x); if (y !== null) expect(Number.isNaN(y)).toBe(false); }
  });
});
