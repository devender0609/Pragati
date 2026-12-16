/**
 * v0.84.0-c12.17 checkpoint 125 — INDEPENDENT MATHEMATICAL AUDIT OF THE
 * SIX-UNIT PILOT, AND THE DEFECTS IT FOUND.
 *
 * Every expected value is worked by hand here (oracle rule as in c12.16).
 * Defects found by this audit and now fixed:
 *   A1 REL-05 declared g ∘ h simply "not defined" when one image escaped;
 *      a composite is a function on the elements whose image the outer
 *      function accepts. Model + lesson now say so explicitly.
 *   A2 MAT-03 said unknowns can always be found "one at a time" and the
 *      teacher note forbade simultaneous equations, which the textbook's own
 *      equality example needs. The lesson now teaches entries that share
 *      unknowns; the model still refuses to eliminate (UNDETERMINED) and
 *      CHECKS the hand solution by substitution.
 *   A3 MAT-03 step text read "a = 3, so a = 3" with one reason for every
 *      step; steps now show the substitution actually made.
 *   A4 Matrix values could be mutated at runtime, unsafe integers were
 *      accepted as entries, and −0 was stored. Now frozen, refused, and 0.
 *   A5 MAT-02 printed "(the model agrees)" to students; MAT-04 printed an
 *      internal error message verbatim. Both rewritten.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import * as M from '../matrix';
import {
  compose, composeFinite, composeFiniteOnNaturalDomain, imageOf, pair, relation,
} from '../relationsFunctions';
import {
  C12_PILOT_SECTIONS, MAT01_FIG_SALES, MAT01_SALES, MAT02_DIAG, MAT02_ONE_BY_ONE, MAT02_SCALAR, MAT02_ZERO22, MAT02_ZERO23,
  MAT03_L4, MAT03_R4, MAT03_S2, MAT03_S4, MAT03_S4_CHECK, MAT03_S4_HAND, MAT03_S5_CHECK, REL05_G, REL05_GOH, REL05_GOH_NATURAL,
  REL05_H, REL05_LOGOW, VEC01_E, VEC01_FIG_ORIGIN, VEC01_O2, VEC01_O2Q, VEC01_OE, VEC01_Q,
} from '../class12PilotSections';
import * as CS from '../coordinateSpace';
import { rational } from '../coordinateGeometry';
import { MatrixArrayFigure } from '../../features/learn/MatrixArrayFigure';
import { artifactText } from './helpers/class12PilotLedger';

const byId = (id: string) => C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === id)!;
const text = (id: string) => artifactText(byId(id));
const set = (id: string, members: number[]) => ({ kind: 'explicit' as const, id, label: id, members });

describe('c12.17 · REL-05 composition', () => {
  it('M1 · g ∘ h on the whole of A is refused, but is a function on the natural domain {1, 3} (A1)', () => {
    expect(REL05_GOH.ok).toBe(false);
    expect(REL05_GOH_NATURAL.ok).toBe(true);
    if (!REL05_GOH_NATURAL.ok) return;
    expect(REL05_GOH_NATURAL.domain).toEqual([1, 3]);
    expect(REL05_GOH_NATURAL.excluded).toEqual([{ element: 2, image: 8 }]);
    // by hand: g(h(1)) = g(2) = 5, g(h(3)) = g(6) = 13
    expect(REL05_GOH_NATURAL.composite!.pairs.map((p) => p.coordinates)).toEqual([[1, 5], [3, 13]]);
    expect(imageOf(REL05_H, 2)).toBe(8);
    expect(imageOf(REL05_G, 8)).toBeNull();
  });

  it('M2 · when the range lies inside the domain, the natural domain is the whole domain; when nothing fits, there is no composite', () => {
    const A = set('A', [1, 2]);
    const B = set('B', [3, 4]);
    const f = relation('f', 'f', A, B, [pair(1, 3), pair(2, 4)]);
    const g = relation('g', 'g', B, set('C', [7]), [pair(3, 7), pair(4, 7)]);
    const whole = composeFiniteOnNaturalDomain(g, f);
    expect(whole.ok && whole.domain).toEqual([1, 2]);
    expect(composeFinite(g, f).ok).toBe(true);
    const k = relation('k', 'k', A, set('Z', [9]), [pair(1, 9), pair(2, 9)]);
    const none = composeFiniteOnNaturalDomain(g, k);
    expect(none.ok && none.composite).toBeNull();
    // a relation that is not a function is still refused outright
    const notF = relation('n', 'n', A, B, [pair(1, 3), pair(1, 4), pair(2, 4)]);
    expect(composeFiniteOnNaturalDomain(g, notF)).toMatchObject({ ok: false, reason: 'NOT_A_FUNCTION', which: 'f' });
  });

  it('M3 · the real composite uses the same rule: log(x − 3) is defined exactly for x > 3', () => {
    expect(REL05_LOGOW.evaluate(3)).toBeNull();
    expect(REL05_LOGOW.evaluate(2)).toBeNull();
    expect(REL05_LOGOW.evaluate(5)).toBeCloseTo(Math.log(2), 12);
    expect(REL05_LOGOW.evaluate(3.0001)).not.toBeNull();
    const sq = { ...REL05_LOGOW };
    void sq;
    // order: (v ∘ u)(x) = (x + 2)², (u ∘ v)(x) = x² + 2 — checked at a fresh point
    const u = { name: 'u', family: 'polynomial', rule: '', inDomain: () => true, evaluate: (x: number) => x + 2, excluded: () => [], domainDescription: '', rangeDescription: '', stepwise: false };
    const v = { ...u, name: 'v', evaluate: (x: number) => x * x };
    expect(compose(v as never, u as never).evaluate(3)).toBe(25);
    expect(compose(u as never, v as never).evaluate(3)).toBe(11);
  });

  it('M4 · the lesson teaches the restricted domain and keeps its prerequisite status', () => {
    const s = byId('ncert_lemh1_s1_4_f1_composition_lesson');
    const t = artifactText(s);
    expect(t).toContain('It is still a function on the smaller set {1, 3}');
    expect(t).toContain('When the codomain of f is the domain of g');
    expect(s.canonicalRole).toBe('REQUIRED_PREREQUISITE');
    expect(s.independentPractice.find((x) => x.id === 'rel05.i5')!.answer).toBe('{1,\u00a03}.');
  });
});

describe('c12.17 · matrix model audit', () => {
  it('M5 · matrices are values: input arrays are copied, entries frozen, no mutation possible (A4)', () => {
    const rows = [[1, 2], [3, 4]];
    const A = M.matrix(rows);
    rows[0][0] = 99;
    expect(M.entry(A, 1, 1)).toEqual({ num: 1, den: 1 });
    expect(Object.isFrozen(A)).toBe(true);
    expect(Object.isFrozen(A.entries)).toBe(true);
    expect(Object.isFrozen(A.entries[0])).toBe(true);
    expect(Object.isFrozen(A.entries[0][0])).toBe(true);
    expect(() => { (A.entries[0] as unknown as number[])[0] = 5; }).toThrow(TypeError);
    expect(() => { (A.entries[0][0] as { num: number }).num = 5; }).toThrow(TypeError);
    // operations return new matrices and leave their arguments alone
    const B = M.add(A, A);
    expect(M.entry(A, 2, 2)).toEqual({ num: 4, den: 1 });
    expect(M.entry(B, 2, 2)).toEqual({ num: 8, den: 1 });
  });

  it('M6 · one zero, and no inexact or out-of-range entries (A4)', () => {
    const Z = M.negate(M.zeroMatrix(1, 2));
    expect(Object.is(M.entry(Z, 1, 1).num, 0)).toBe(true);
    expect(Object.is(M.entry(M.scale(-3, M.zeroMatrix(1, 1)), 1, 1).num, 0)).toBe(true);
    const code = (fn: () => unknown) => { try { fn(); return 'NONE'; } catch (e) { return (e as M.MatrixError).code; } };
    expect(code(() => M.matrix([[2 ** 60]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([[{ num: 2 ** 60, den: 3 }]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([[{ num: 1, den: 0 }]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([[Infinity]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.scale(0.5, M.zeroMatrix(1, 1)))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([[1, 2], [3, 4], [5]]))).toBe('RAGGED_ARRAY');
    expect(code(() => M.zeroMatrix(2, 0))).toBe('INVALID_DIMENSION');
    // a rational input is normalised, not trusted: 2/4 → 1/2, 3/−6 → −1/2
    expect(M.entry(M.matrix([[{ num: 2, den: 4 }, { num: 3, den: -6 }]]), 1, 2)).toEqual({ num: -1, den: 2 });
  });

  it('M7 · classification against the textbook definitions, every overlap case worked by hand', () => {
    const props = (A: M.Matrix) => M.propertiesOf(A);
    // nonzero scalar 3 × 3 matrix
    expect(props(M.matrix([[2, 0, 0], [0, 2, 0], [0, 0, 2]]))).toEqual(['square', 'diagonal', 'scalar']);
    // identity I₂, I₁
    expect(props(M.identityMatrix(2))).toEqual(['square', 'diagonal', 'scalar', 'identity']);
    expect(props(M.identityMatrix(1))).toEqual(['row', 'column', 'square', 'diagonal', 'scalar', 'identity']);
    // rectangular zero, square zero, 1 × 1 zero
    expect(props(MAT02_ZERO23)).toEqual(['zero']);
    expect(props(MAT02_ZERO22)).toEqual(['square', 'diagonal', 'scalar', 'zero']);
    expect(props(M.zeroMatrix(1, 1))).toEqual(['row', 'column', 'square', 'diagonal', 'scalar', 'zero']);
    // row and column zero matrices are also row/column
    expect(props(M.zeroMatrix(1, 3))).toEqual(['row', 'zero']);
    expect(props(M.zeroMatrix(3, 1))).toEqual(['column', 'zero']);
    // diagonal with a zero on the diagonal; fractions on a scalar diagonal
    expect(props(MAT02_DIAG)).toEqual(['square', 'diagonal']);
    expect(props(M.matrix([[M.q(1, 2), 0], [0, M.q(2, 4)]]))).toEqual(['square', 'diagonal', 'scalar']);
    // a non-diagonal square matrix with equal diagonal entries is NOT scalar
    expect(props(M.matrix([[5, 1], [0, 5]]))).toEqual(['square']);
    expect(props(MAT02_SCALAR)).toEqual(['square', 'diagonal', 'scalar']);
    expect(props(MAT02_ONE_BY_ONE)).toEqual(['row', 'column', 'square', 'diagonal', 'scalar']);
  });

  it('M8 · MAT-02 answers listing properties agree with the model, and no answer implies exclusive types', () => {
    const s = byId('ncert_lemh1_s3_3_types_lesson');
    const list = (A: M.Matrix) => M.propertiesOf(A).join(', ');
    const sp = (t: string) => t.replace(/\u00a0/g, ' ');
    const ans = (id: string) => sp([...s.guidedPractice, ...s.independentPractice].find((x) => x.id === id)!.answer.replace(/\.$/, ''));
    expect(ans('mat02.g1')).toBe(list(M.matrix([[1]])));
    expect(ans('mat02.g3')).toBe(list(MAT02_SCALAR));
    expect(ans('mat02.i1')).toBe(list(M.zeroMatrix(1, 3)));
    const we = (id: string) => sp(s.workedExamples.find((w) => w.id === id)!.answer.replace(/\.$/, ''));
    expect(we('mat02.we1')).toBe(list(MAT02_ONE_BY_ONE));
    expect(we('mat02.we2')).toBe(`2 × 3: ${list(MAT02_ZERO23)}. 2 × 2: ${list(MAT02_ZERO22)}`);
    const t = artifactText(s);
    expect(t).not.toMatch(/the model (agrees|disagrees)/);
    // What the lesson ASSERTS (not the misconception it quotes) never makes the types exclusive.
    const asserted = [...s.explanation, s.summary, ...s.workedExamples.flatMap((w) => [w.answer, ...w.steps.map((x) => `${x.text} ${x.reasoning}`)]),
      ...[...s.guidedPractice, ...s.independentPractice].map((x) => `${x.answer} ${(x as { rationale?: string }).rationale ?? ''}`),
      ...(s.misconceptionGuidance ?? []).map((m) => m.feedback)].join('\n');
    expect(asserted).not.toMatch(/\b(only|exactly) one (type|kind)\b/i);
    expect(s.misconceptionGuidance!.find((m) => m.id === 'mat02.m1')!.feedback).toMatch(/List every property/);
  });

  it('M9 · MAT-01: the displayed matrix has the semantic dimensions and entries; indices shown are 1-based (A5)', () => {
    expect([MAT01_FIG_SALES.matrix.rows, MAT01_FIG_SALES.matrix.cols]).toEqual([MAT01_SALES.rows, MAT01_SALES.cols]);
    const { container, unmount } = render(<MatrixArrayFigure spec={MAT01_FIG_SALES} />);
    const cells = [...container.querySelectorAll('[data-entry]')];
    expect(cells.map((c) => c.getAttribute('data-entry'))).toEqual(['1,1', '1,2', '2,1', '2,2', '3,1', '3,2']);
    expect(cells.map((c) => c.textContent?.trim())).toEqual(['12', '7', '9', '15', '14', '10']);
    for (let i = 1; i <= 3; i++) for (let j = 1; j <= 2; j++) {
      const c = container.querySelector(`[data-entry="${i},${j}"]`)!;
      expect(c.textContent?.trim()).toBe(M.formatEntry(M.entry(MAT01_SALES, i, j)));
    }
    expect(container.querySelector('[data-entry^="0,"], [data-entry$=",0"]')).toBeNull();
    expect(container.textContent).not.toMatch(/Row 0|Column 0/);
    unmount();
    expect(text('ncert_lemh1_s3_2_matrix_order_lesson')).not.toMatch(/a₀|m₀|row 0|column 0/i);
  });

  it('M10 · MAT-03 steps show the substitution made; shared unknowns are solved by hand and checked by the model (A2, A3)', () => {
    if (MAT03_S2.status !== 'SOLVED') throw new Error('S2');
    expect(MAT03_S2.steps.map((s) => [s.unknown, s.substituted, s.reduced])).toEqual([
      ['a', [], 'a = 3'], ['b', ['a'], '3 + b = 8'], ['c', [], '2c = 10'], ['d', ['c'], '5 − d = 1'],
    ]);
    const t = text('ncert_lemh1_s3_3_1_equality_lesson');
    expect(t).not.toMatch(/\b([a-z]) = (\S+), so \1 = \2\b/);
    expect(t).toContain('With a = 3 this is 3 + b = 8, so b = 5.');
    // the model does NOT eliminate: entries sharing unknowns stay undetermined
    expect(MAT03_S4).toMatchObject({ status: 'UNDETERMINED', unresolved: ['a', 'b', 'c', 'd'] });
    // the hand solution, checked by substitution and by hand: 2·2+3=7, 2−6=−4, 4+2=6, 4−2=2
    expect(MAT03_S4_CHECK).toBe(true);
    expect(MAT03_S5_CHECK).toBe(true);
    const E = M.evaluateSymbolic(MAT03_L4, MAT03_S4_HAND);
    expect(M.matricesEqual(E, M.matrix([[7, -4], [6, 2]]))).toBe(true);
    expect(M.matricesEqual(E, M.evaluateSymbolic(MAT03_R4, {}))).toBe(true);
    // a wrong hand solution would be caught
    expect(M.matricesEqual(M.evaluateSymbolic(MAT03_L4, { ...MAT03_S4_HAND, b: M.q(4) }), M.matrix([[7, -4], [6, 2]]))).toBe(false);
    expect(t).not.toContain('CHECK FAILED');
    expect(t).toContain('solve them together by substitution or elimination');
  });

  it('M11 · MAT-04: every canonical requirement is taught exactly once across the two artifacts; 0, 1 and negative scalars are taught', () => {
    const add = byId('ncert_lemh1_s3_4_1_addition_lesson');
    const sc = byId('ncert_lemh1_s3_4_2_scalar_multiple_lesson');
    const reqs = (a: typeof add) => (a.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []);
    const all = [...new Set(reqs(add)), ...new Set(reqs(sc))];
    expect([...new Set(all)].sort()).toEqual(['II.1#06.a', 'II.1#07.a', 'II.1#08.a', 'II.1#08.b']);
    expect(all.length).toBe(new Set(all).size);
    const ts = artifactText(sc);
    for (const phrase of ['1·P = P', '0·P is the zero matrix', '−2P', 'k(A + B) = kA + kB', '(k + l)A = kA + lA']) expect(ts).toContain(phrase);
    const ta = artifactText(add);
    for (const phrase of ['A + O = A', 'A + (−A) = O', 'A + B = B + A', '(A + B) + C = A + (B + C)']) expect(ta).toContain(phrase);
    expect(ta).not.toMatch(/addition needs matrices of the same order; these are/);
    // the internal progression (scalar after addition) is an artifact sequence, not a canonical unit edge
    expect(sc.sequence.prerequisiteSectionIds).toEqual(['ncert_lemh1_s3_4_1_addition_lesson']);
    expect(add.canonicalUnitIds).toEqual(sc.canonicalUnitIds);
  });
});

describe('c12.17 · expressions kept on one line', () => {
  it('M14 · orders, single-letter matrix sums, numeric tuples and numeric set literals use no-break spaces; words are unchanged', async () => {
    const { keepMathTogether } = await import('../class12PilotSections');
    expect(keepMathTogether('two 3 × 4 matrices')).toBe('two 3\u00a0×\u00a04 matrices');
    expect(keepMathTogether('the entry of A + C, where')).toBe('the entry of A\u00a0+\u00a0C, where');
    expect(keepMathTogether('rows (1, 1, 1) and (0, −1, 2).')).toBe('rows (1,\u00a01,\u00a01) and (0,\u00a0−1,\u00a02).');
    expect(keepMathTogether('A matrix with rows and columns.')).toBe('A matrix with rows and columns.');
    expect(keepMathTogether('(a, a + b)')).toBe('(a, a + b)');
    expect(keepMathTogether('only on {1, 3}.')).toBe('only on {1,\u00a03}.');
    expect(keepMathTogether('the set {x, y}')).toBe('the set {x, y}');
    const t = byId('ncert_lemh1_s3_4_1_addition_lesson').guidedPractice[0].prompt;
    expect(t).toContain('3\u00a0×\u00a04');
  });
});

describe('c12.17 · vector audit', () => {
  it('M12 · point, vector, scalar, position vector, displacement and magnitude are distinct; the origin is kept', () => {
    expect(VEC01_O2Q.origin).toBe(VEC01_O2);
    expect(VEC01_O2Q.of).toBe(VEC01_Q);
    // displacement components are endpoint differences, not endpoint coordinates: (4−1, 5−1, 6−1)
    expect([VEC01_O2Q.x, VEC01_O2Q.y, VEC01_O2Q.z].map((r) => r.num)).toEqual([3, 4, 5]);
    expect([VEC01_Q.x, VEC01_Q.y, VEC01_Q.z].map((r) => r.num)).toEqual([4, 5, 6]);
    expect(CS.formatMagnitude(VEC01_O2Q)).toBe('5√2');
    // axis-aligned with a negative component: 0 + 16 + 0 = 16 → 4
    expect(CS.formatMagnitude(VEC01_OE)).toBe('4');
    expect(CS.directionDefined(VEC01_OE)).toBe(true);
    expect([VEC01_E.x.num, VEC01_E.y.num, VEC01_E.z.num]).toEqual([0, -4, 0]);
    // magnitude comes from the components: |(3,4,5)|² = 50 by hand
    expect(CS.magnitudeSquared(VEC01_O2Q)).toEqual(rational(50, 1));
    // the zero vector has no direction
    expect(CS.directionDefined(CS.positionVector(CS.ORIGIN_3D))).toBe(false);
    expect(CS.directionDefined(CS.displacement(VEC01_Q, VEC01_Q))).toBe(false);
  });

  it('M13 · projection never becomes mathematics: figure specs hold rational coordinates only, unchanged by rendering', () => {
    const before = JSON.stringify(VEC01_FIG_ORIGIN);
    expect(before).not.toMatch(/"(sx|sy|px|py|screen)"/);
    expect(VEC01_FIG_ORIGIN.origin).toBe(VEC01_O2);
    expect(JSON.stringify(VEC01_FIG_ORIGIN)).toBe(before);
  });
});
