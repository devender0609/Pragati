/**
 * v0.84.0-c12.16 checkpoint 124, Stage B — the minimal exact matrix model and
 * the MAT-01…04 pilot artifacts.
 *
 * ORACLE RULE: every expected value is computed here from first principles
 * (hand-written arrays of [numerator, denominator] pairs, cross-multiplied
 * comparisons), never by calling the function under test.
 */
import { describe, expect, it } from 'vitest';
import { render, within } from '@testing-library/react';
import * as M from '../matrix';
import { CLASS12_MATRICES_SECTIONS } from '../class12MatricesSections';
import {
  C12_PILOT_SECTIONS, GRANULARITY_DECISIONS, MAT01_RULE, MAT01_SALES, MAT02_COLUMN, MAT02_DIAG, MAT02_I3, MAT02_ONE_BY_ONE,
  MAT02_ROW, MAT02_SCALAR, MAT02_SQUARE, MAT02_ZERO22, MAT02_ZERO23, MAT03_G2, MAT03_I1, MAT03_I2, MAT03_I3, MAT03_ORDERS,
  MAT03_S1, MAT03_S2, MAT03_S3, MAT04_A, MAT04_B, MAT04_BAD, MAT04_P, MAT04_Q, MAT04_SUM, MAT04_X,
} from '../class12PilotSections';
import { authoredLearnCatalogueForGrade } from '../authoredLearnCatalogue';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { validateVisual, type VisualSpec } from '../visualSpecification';
import { contractProblems } from '../representationContract';
import { MatrixArrayFigure } from '../../features/learn/MatrixArrayFigure';
import { artifactText } from './helpers/class12PilotLedger';

type F = [number, number];
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const f = (n: number, d = 1): F => { const g = gcd(n, d) || 1; const s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
const fAdd = (a: F, b: F): F => f(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const fMul = (a: F, b: F): F => f(a[0] * b[0], a[1] * b[1]);
/** Same rational value — by cross-multiplication, independent of any normal form. */
const same = (r: { num: number; den: number }, o: F) => r.num * o[1] === o[0] * r.den;
const expectGrid = (A: M.Matrix, grid: F[][]) => {
  expect([A.rows, A.cols]).toEqual([grid.length, grid[0].length]);
  grid.forEach((row, i) => row.forEach((o, j) => expect(same(M.entry(A, i + 1, j + 1), o), `(${i + 1},${j + 1})`).toBe(true)));
};
const gridOf = (rows: Array<Array<number | F>>): F[][] => rows.map((r) => r.map((x) => (typeof x === 'number' ? f(x) : f(x[0], x[1]))));
const byId = (id: string) => C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === id)!;
const MAT_IDS = ['ncert_lemh1_s3_2_matrix_order_lesson', 'ncert_lemh1_s3_3_types_lesson', 'ncert_lemh1_s3_3_1_equality_lesson',
  'ncert_lemh1_s3_4_1_addition_lesson', 'ncert_lemh1_s3_4_2_scalar_multiple_lesson'];

describe('c12.16 B · matrix construction and rejection', () => {
  it('B1 · order, 1-based entries, rows and columns match hand-written arrays', () => {
    expectGrid(MAT01_SALES, gridOf([[12, 7], [9, 15], [14, 10]]));
    expect(M.formatOrder(M.orderOf(MAT01_SALES))).toBe('3 × 2');
    expect(M.entryCount(MAT01_SALES)).toBe(6);
    // a_ij = 2i − j for a 2 × 3 matrix, by hand
    expectGrid(MAT01_RULE, gridOf([[1, 0, -1], [3, 2, 1]]));
    expect(M.ordersWithEntryCount(6).map(M.formatOrder)).toEqual(['1 × 6', '2 × 3', '3 × 2', '6 × 1']);
    expect(M.entryName('a', 2, 3)).toBe('a₂₃');
  });

  it('B2 · invalid dimensions, ragged arrays, empty arrays, bad indices and inexact entries are refused with codes', () => {
    const code = (fn: () => unknown) => { try { fn(); return 'NONE'; } catch (e) { return (e as M.MatrixError).code; } };
    expect(code(() => M.matrix([]))).toBe('EMPTY_ARRAY');
    expect(code(() => M.matrix([[]]))).toMatch(/EMPTY_ARRAY|INVALID_DIMENSION/);
    expect(code(() => M.matrix([[1, 2], [3]]))).toBe('RAGGED_ARRAY');
    expect(code(() => M.matrixFromRule(0, 2, () => 1))).toBe('INVALID_DIMENSION');
    expect(code(() => M.matrixFromRule(2, 1.5, () => 1))).toBe('INVALID_DIMENSION');
    expect(code(() => M.matrixFromRule(-1, 2, () => 1))).toBe('INVALID_DIMENSION');
    expect(code(() => M.matrix([[0.1, 2]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([[Number.NaN]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.matrix([['3' as unknown as number]]))).toBe('NON_EXACT_ENTRY');
    expect(code(() => M.entry(MAT01_SALES, 0, 1))).toBe('INVALID_INDEX');
    expect(code(() => M.entry(MAT01_SALES, 2, 3))).toBe('INVALID_INDEX');
    expect(code(() => M.entry(MAT01_SALES, 1.5, 1))).toBe('INVALID_INDEX');
    expect(code(() => M.qDiv(M.q(1), M.q(0)))).toBe('DIVISION_BY_ZERO');
  });

  it('B3 · the model has no determinant, adjugate, rank, inverse COMPUTATION or solver (lifecycle-aware)', () => {
    // c12.16: product, transpose and inverse were all banned. c12.22 (checkpoint 130,
    // OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION) authorizes multiplication, transpose and VERIFYING a
    // supplied inverse — exactly these exports, and no others with those stems.
    const C1222_AUTHORIZED = ['multiply', 'trymultiply', 'productorder', 'productentry', 'productentryterms',
      'transpose', 'transposesymbolic', 'verifysuppliedinverse',
      // the product figure (L-3.ROWBYCOL): builder, validator and formatters of the c12.22 visual
      'matrixproduct', 'matrixproductorder', 'validatematrixproduct', 'formatproductterms'];
    const names = Object.keys(M).map((k) => k.toLowerCase());
    for (const banned of ['multiply', 'product', 'matmul', 'det', 'determinant', 'adjugate', 'adjoint', 'inverse', 'rank', 'transpose', 'gauss', 'solvelinear']) {
      expect(names.filter((n) => (n === banned || n.startsWith(banned)) && !C1222_AUTHORIZED.includes(n)), banned).toEqual([]);
    }
    // still banned at c12.22 anywhere in a name: determinant, adjugate, rank, solving, inverse computation
    for (const banned of ['det', 'adjugate', 'adjoint', 'rank', 'gauss', 'solvelinear', 'computeinverse', 'findinverse', 'inverseof', 'invert', 'echelon', 'rowreduce']) {
      expect(names.filter((n) => n.includes(banned)), banned).toEqual([]);
    }
    expect(names.filter((n) => n.includes('inverse'))).toEqual(['verifysuppliedinverse']);
  });
});

describe('c12.16 B · classification allows overlaps', () => {
  const props = (A: M.Matrix) => M.propertiesOf(A).sort();
  it('B4 · each property is judged independently; overlaps are reported, not suppressed', () => {
    expect(props(MAT02_COLUMN)).toEqual(['column']);
    expect(props(MAT02_ROW)).toEqual(['row']);
    expect(props(MAT02_SQUARE)).toEqual(['square']);
    expect(props(MAT02_DIAG)).toEqual(['diagonal', 'square']);
    expect(props(MAT02_SCALAR)).toEqual(['diagonal', 'scalar', 'square']);
    expect(props(MAT02_I3)).toEqual(['diagonal', 'identity', 'scalar', 'square']);
    // rectangular zero: zero, but not square/diagonal/scalar
    expect(props(MAT02_ZERO23)).toEqual(['zero']);
    // square zero: zero AND diagonal AND scalar (k = 0), not identity
    expect(props(MAT02_ZERO22)).toEqual(['diagonal', 'scalar', 'square', 'zero']);
    // 1 × 1: every property at once except zero
    expect(props(MAT02_ONE_BY_ONE)).toEqual(['column', 'diagonal', 'row', 'scalar', 'square']);
    expect(props(M.matrix([[1]]))).toEqual(['column', 'diagonal', 'identity', 'row', 'scalar', 'square']);
    expect(props(M.matrix([[0]]))).toEqual(['column', 'diagonal', 'row', 'scalar', 'square', 'zero']);
    expect(M.diagonalEntries(MAT02_DIAG).map((r) => r.num)).toEqual([4, 0, 7]);
  });
});

describe('c12.16 B · equality and unknown entries', () => {
  it('B5 · different orders are never equal; same entries in different places are not equal', () => {
    const [Z22, Z23] = MAT03_ORDERS;
    expect(M.compareMatrices(Z22, Z23)).toMatchObject({ equal: false, reason: 'ORDER_MISMATCH' });
    const r = M.compareMatrices(M.matrix([[2, 3], [0, 1]]), M.matrix([[3, 2], [0, 1]]));
    expect(r).toMatchObject({ equal: false, reason: 'ENTRY_MISMATCH' });
    expect(M.matricesEqual(M.matrix([[M.q(1, 2)]]), M.matrix([[M.q(2, 4)]]))).toBe(true);
  });

  it('B6 · entrywise solving matches values worked by hand, and reports inconsistency/undetermined honestly', () => {
    const vals = (s: M.EntrySolution) => (s.status === 'SOLVED' ? Object.fromEntries(Object.entries(s.values).map(([k, v]) => [k, [v.num, v.den]])) : s.status);
    // 2 + x = 7, 2y − 3 = 9
    expect(vals(MAT03_S1)).toEqual({ x: [5, 1], y: [6, 1] });
    // a = 3, a + b = 8, 2c = 10, c − d = 1
    expect(vals(MAT03_S2)).toEqual({ a: [3, 1], b: [5, 1], c: [5, 1], d: [4, 1] });
    // x = 3 and x + 1 = 5 cannot both hold
    expect(MAT03_S3.status).toBe('INCONSISTENT');
    expect(vals(MAT03_I1)).toEqual({ p: [4, 1], q: [-4, 1] });
    expect(vals(MAT03_I2)).toEqual({ k: [4, 1], m: [5, 1], n: [4, 1] });
    expect(MAT03_I3.status).toBe('INCONSISTENT');
    expect(vals(MAT03_G2)).toEqual({ x: [-4, 1], y: [1, 2] });
    // two unknowns in one entry with no other information → UNDETERMINED, not guessed
    const u = M.solveEntrywise(M.symbolicMatrix([[M.lin(0, { x: 1, y: 1 })]]), M.symbolicMatrix([[4]]));
    expect(u).toMatchObject({ status: 'UNDETERMINED', unresolved: ['x', 'y'] });
    // order mismatch never produces equations
    expect(M.solveEntrywise(M.symbolicMatrix([[M.lin(0, { x: 1 })]]), M.symbolicMatrix([[1, 2]])).status).toBe('ORDER_MISMATCH');
    // substituting the solution back reproduces the right-hand matrix
    if (MAT03_S2.status === 'SOLVED') {
      expectGrid(M.evaluateSymbolic(M.symbolicMatrix([[M.lin(0, { a: 1 }), M.lin(0, { a: 1, b: 1 })], [M.lin(0, { c: 2 }), M.lin(0, { c: 1, d: -1 })]]), MAT03_S2.values), gridOf([[3, 8], [10, 1]]));
    }
    expect(() => M.lin(0, { xy: 1 })).toThrow();
  });
});

describe('c12.16 B · addition and scalar multiplication against an independent oracle', () => {
  const A = [[f(1, 2), f(-3), f(4)], [f(2), f(0), f(-5, 3)]];
  const B = [[f(3, 2), f(1), f(-4)], [f(-2), f(5), f(2, 3)]];
  const C = [[f(1), f(1), f(1)], [f(0), f(-1), f(2)]];
  const add = (X: F[][], Y: F[][]) => X.map((r, i) => r.map((x, j) => fAdd(x, Y[i][j])));
  const sc = (k: F, X: F[][]) => X.map((r) => r.map((x) => fMul(k, x)));
  const mA = M.matrix(A.map((r) => r.map(([n, d]) => M.q(n, d))));
  const mB = M.matrix(B.map((r) => r.map(([n, d]) => M.q(n, d))));
  const mC = M.matrix(C.map((r) => r.map(([n, d]) => M.q(n, d))));

  it('B7 · rational sums, differences and the lesson matrices', () => {
    expectGrid(MAT04_A, A); expectGrid(MAT04_B, B);
    expectGrid(MAT04_SUM, add(A, B));
    expectGrid(M.subtract(mA, mB), add(A, sc(f(-1), B)));
    expectGrid(MAT04_SUM, gridOf([[2, -2, 0], [0, 5, [-1, 1]]]));
  });

  it('B8 · incompatible addition is refused, never padded', () => {
    expect(MAT04_BAD).toMatchObject({ ok: false, code: 'INCOMPATIBLE_ORDER', left: { rows: 2, cols: 2 }, right: { rows: 2, cols: 3 } });
    expect(() => M.add(M.matrix([[1, 2]]), M.matrix([[1], [2]]))).toThrow(M.MatrixError);
    expect(M.trySubtract(M.zeroMatrix(2, 2), M.zeroMatrix(2, 3)).ok).toBe(false);
  });

  it('B9 · identity, inverse, commutative, associative and distributive laws hold exactly', () => {
    const O = M.zeroMatrix(2, 3);
    expect(M.matricesEqual(M.add(mA, O), mA)).toBe(true);
    expect(M.matricesEqual(M.add(mA, M.negate(mA)), O)).toBe(true);
    expect(M.matricesEqual(M.add(mA, mB), M.add(mB, mA))).toBe(true);
    expect(M.matricesEqual(M.add(M.add(mA, mB), mC), M.add(mA, M.add(mB, mC)))).toBe(true);
    for (const [kn, kd, ln, ld] of [[3, 1, -2, 1], [1, 2, 2, 3], [0, 1, -1, 1], [-5, 4, 7, 3]]) {
      const k = M.q(kn, kd); const l = M.q(ln, ld);
      // k(A + B) = kA + kB, both sides checked against the oracle
      expectGrid(M.scale(k, M.add(mA, mB)), sc(f(kn, kd), add(A, B)));
      expect(M.matricesEqual(M.scale(k, M.add(mA, mB)), M.add(M.scale(k, mA), M.scale(k, mB)))).toBe(true);
      // (k + l)A = kA + lA
      expectGrid(M.add(M.scale(k, mA), M.scale(l, mA)), sc(fAdd(f(kn, kd), f(ln, ld)), A));
    }
  });

  it('B10 · negative and zero scalars, and the lesson’s X = (1/3)(5Q − 2P)', () => {
    expectGrid(M.scale(-2, MAT04_P), gridOf([[-4, 2], [0, -6], [-1, -8]]));
    expectGrid(M.scale(0, MAT04_P), gridOf([[0, 0], [0, 0], [0, 0]]));
    expect(M.classify(M.scale(0, MAT04_P)).zero).toBe(true);
    // P = [[2,−1],[0,3],[1/2,4]], Q = [[1,1],[−2,0],[3/2,−1]] — by hand
    // 5Q − 2P = [[1, 7], [−10, −6], [13/2, −13]], then divide by 3
    expectGrid(MAT04_X, gridOf([[[1, 3], [7, 3]], [[-10, 3], -2], [[13, 6], [-13, 3]]]));
    expectGrid(M.add(M.scale(2, MAT04_P), M.scale(3, MAT04_X)), gridOf([[5, 5], [-10, 0], [[15, 2], -5]]));
  });
});

describe('c12.16 B · representation, product presence and catalogue', () => {
  it('B11 · every matrix_array figure validates, states its order, and renders as an accessible table', () => {
    for (const id of MAT_IDS) {
      const a = byId(id);
      expect(a, id).toBeTruthy();
      expect(contractProblems(a)).toEqual([]);
      const figs = (a.visuals as VisualSpec[]).filter((v) => (v as { type: string }).type === 'matrix_array') as unknown as M.MatrixArraySpec[];
      expect(figs.length, id).toBeGreaterThan(0);
      for (const s of figs) {
        expect(validateVisual(s as unknown as VisualSpec)).toEqual([]);
        expect(s.altText).toContain(M.matrixArrayOrder(s));
        const { container, unmount } = render(<MatrixArrayFigure spec={s} />);
        const table = container.querySelector('table')!;
        expect(table, s.id).toBeTruthy();
        expect(within(table).getAllByRole('columnheader').length).toBeGreaterThanOrEqual(s.matrix.cols);
        expect(within(table).getAllByRole('rowheader').length).toBe(s.matrix.rows);
        expect(container.querySelectorAll('[data-entry]').length).toBe(s.matrix.rows * s.matrix.cols);
        unmount();
      }
    }
    // a malformed spec is refused
    const bad = { ...(byId(MAT_IDS[0]).visuals[0] as unknown as M.MatrixArraySpec), altText: 'a matrix' };
    expect(M.validateMatrixArray(bad).length).toBeGreaterThan(0);
  });

  it('B12 · MAT-01 uses the row/column representation; MAT-03 alone uses unknown entries', () => {
    const rowcol = (byId(MAT_IDS[0]).visuals as unknown as M.MatrixArraySpec[]).find((v) => v.id === 'mat01_fig_rowcol')!;
    expect(rowcol.labelRowsAndColumns).toBe(true);
    const hasUnknowns = (id: string) => (byId(id).visuals as unknown as M.MatrixArraySpec[])
      .some((v) => v.matrix.entries.some((r) => r.some((e) => Object.keys(e.terms).length > 0)));
    expect(MAT_IDS.filter(hasUnknowns)).toEqual(['ncert_lemh1_s3_3_1_equality_lesson']);
  });

  it('B13 · Chapter 3 appears in the preview catalogue with all five pilot lessons first, and nowhere in the public one', () => {
    __setAuthoredLearnPreviewForTests(true);
    try {
      const ch3 = authoredLearnCatalogueForGrade('class12').chapters.find((c) => c.officialChapterId === 'ncert_lemh1_ch03')!;
      expect(ch3).toBeTruthy();
      // lifecycle-aware (c12.22): the Chapter 3 completion (checkpoint 130) adds its lessons AFTER the five pilot lessons,
      // which keep their place and relative order
      const ids = ch3.lessons.map((l) => l.contentArtifactId);
      expect(ids.slice(0, MAT_IDS.length).sort()).toEqual([...MAT_IDS].sort());
      expect(ids.slice(MAT_IDS.length)).toEqual(CLASS12_MATRICES_SECTIONS.map((a) => a.contentArtifactId));
    } finally { __setAuthoredLearnPreviewForTests(false); }
    try {
      expect(authoredLearnCatalogueForGrade('class12').lessonCount).toBe(0);
    } finally { __setAuthoredLearnPreviewForTests(null); }
  });

  it('B14 · granularity: MAT-02/03 stay separate with identifiable objectives; MAT-04 splits with a prerequisite link', () => {
    const d = Object.fromEntries(GRANULARITY_DECISIONS.map((g) => [g.id, { ...g, measured: Object.fromEntries(g.measure(C12_PILOT_SECTIONS)) }]));
    expect(d['GD-C12-MAT0203'].decision).toBe('SEPARATE_ARTIFACTS');
    expect(d['GD-C12-MAT0203'].measured.eachObjectiveIdentifiable).toBe(true);
    expect(d['GD-C12-MAT04'].decision).toBe('SPLIT_INTO_COMPLEMENTARY_ARTIFACTS');
    const scalar = byId('ncert_lemh1_s3_4_2_scalar_multiple_lesson');
    expect(scalar.sequence.prerequisiteSectionIds).toContain('ncert_lemh1_s3_4_1_addition_lesson');
    const reqs = (d['GD-C12-MAT04'].measured.requirementsByArtifact as Array<{ requirements: string[] }>).map((x) => x.requirements);
    expect(reqs[0].filter((r) => reqs[1].includes(r))).toEqual([]); // no objective duplicated
    for (const g of GRANULARITY_DECISIONS) expect(g.rationale.join(' ')).not.toMatch(/target (count|number)|page length/i);
  });

  it('B15 · every lesson number is consistent with its model (no stray decimals; MAT-03 order wording fixed)', () => {
    for (const id of MAT_IDS) expect(artifactText(byId(id))).not.toMatch(/\d\.\d{3,}/);
    const t = artifactText(byId('ncert_lemh1_s3_3_1_equality_lesson'));
    expect(t).toContain('the 2 × 3 matrix has a third column with nothing in the 2 × 2 matrix to pair it with');
    expect(t).not.toContain('or rather');
    expect(M.matricesEqual(MAT04_Q, MAT04_Q)).toBe(true);
  });
});
