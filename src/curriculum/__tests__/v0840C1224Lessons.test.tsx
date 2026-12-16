// v0.84.0-c12.24 checkpoint 132 — the Chapter 4 (Determinants) lessons: independent re-derivation of every worked
// answer and check, safeguards, source non-reproduction, rendering, the figure audit and its planted-defect controls.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { AuthoredLessonRoute } from '../../features/student/AuthoredLearn';
import * as S from '../class12DeterminantsSections';
import { bracketForm } from '../matrix';
import { validateVisual, type VisualSpec } from '../visualSpecification';
import { checkRepresentationContract, contractProblems } from '../representationContract';
import { DeterminantExpansionFigure, TriangleAreaFigure } from '../../features/learn/DeterminantFigures';
import { MatrixArrayFigure } from '../../features/learn/MatrixArrayFigure';
import { artifactText } from './helpers/class12PilotLedger';
import { auditDeterminantFigure, detF, parseF, showF } from './helpers/determinantFigureAudit';
import type { AuthoredSection } from '../authoredSection';

const ROOT = process.cwd();
type J = Record<string, any>;
const rd = (f: string): J => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source', f), 'utf8'));
import { CLASS12_CONTINUITY_SECTIONS } from '../class12ContinuitySections'; // c12.26 lifecycle
import { CLASS12_CALCULUS_BATCH2_SECTIONS } from '../class12CalculusBatch2Sections'; // c12.28 lifecycle
const ARTS = S.CLASS12_DETERMINANTS_SECTIONS as AuthoredSection[];
const byId = (id: string) => ARTS.find((a) => a.contentArtifactId === id)!;
const units = (rd('CLASS12_DECOMPOSITION.json').records as J[]);
const D = (rows: (number | string)[][]) => showF(detF(rows.map((r) => r.map((x) => parseF(String(x))))));
const area = (P: (number | string)[][]) => { const d = detF(P.map(([x, y]) => [parseF(String(x)), parseF(String(y)), parseF('1')])); const n = d[0] < 0n ? -d[0] : d[0]; return showF(parseF(`${n}/${d[1] * 2n}`)); };
const item = (a: AuthoredSection, id: string) => [...a.guidedPractice, ...a.independentPractice].find((x) => x.id === id)!;
const nb = (t: string) => t.replace(/ /g, ' ');

describe('c12.24 · B — Stage B lessons (DET-01 … DET-04)', () => {
  it('B1 · every visual validates against the model; declared families are satisfied by a visual actually present', () => {
    for (const a of ARTS) {
      const vis = (a.visuals ?? []) as unknown as VisualSpec[];
      expect(vis.length, a.contentArtifactId).toBeGreaterThan(0);
      for (const v of vis) expect(validateVisual(v), `${a.contentArtifactId} ${(v as { id: string }).id}`).toEqual([]);
      expect(checkRepresentationContract(a).length, a.contentArtifactId).toBeGreaterThan(0);
      expect(contractProblems(a), a.contentArtifactId).toEqual([]);
      for (const we of a.workedExamples) if ((we as { visualRef?: string }).visualRef) expect(vis.some((v) => (v as { id: string }).id === (we as { visualRef?: string }).visualRef)).toBe(true);
    }
  });

  it('B2 · every typed mandatory check of each authored DET unit has an applied safeguard whose evidence is in the artifact', () => {
    const authored = new Set(ARTS.flatMap((a) => a.canonicalUnitIds ?? []));
    for (const u of units.filter((x) => authored.has(x.unitId))) {
      for (const c of u.authoringReadiness.mandatoryChecks as J[]) {
        const sg = S.C12_DET_SAFEGUARDS.find((s) => s.unitId === u.unitId && s.type === c.type && s.ref === c.ref);
        expect(sg, `${u.unitId} ${c.type} ${c.ref}`).toBeTruthy();
        if (sg!.appliedAs === 'TEXT') expect(nb(artifactText(byId(sg!.artifactId))), `${u.unitId} ${c.ref}`).toContain(sg!.evidence);
      }
    }
  });

  it('B3 · DET-01 and DET-02: every worked answer and check re-derived by the independent oracle', () => {
    const a1 = byId(S.DET01_ID), a2 = byId(S.DET02_ID);
    expect(a1.workedExamples[0].answer).toContain(D([[3, 2], [4, 5]]));                 // 15 − 8 = 7
    expect(nb(a1.workedExamples[1].answer)).toBe(`${D([[1, 3], [2, 4]])} and ${D([[-7]])}.`); // −2 and −7 (bars are not modulus)
    expect(a1.workedExamples[2].answer).toBe(`${D([['1/2', 3], ['1/3', 4]])}.`);
    expect(item(a1, 'det01.g1').answer).toBe('5.');
    expect(item(a1, 'det01.g2').answer).toBe(`${D([[4, 1], [2, 3]])}.`);
    expect(item(a1, 'det01.g3').answer).toBe(`${D([[-2, 5], [1, -3]])}.`);
    expect(item(a1, 'det01.i1').answer).toMatch(new RegExp(`^${D([[3, -1], [6, -2]])};`));
    expect(item(a1, 'det01.i3').answer).toBe(`${D([['2/3', 1], ['1/2', 3]])}.`);
    expect(item(a1, 'det01.i4').answer).toBe('−4.');
    expect(S.DET01_RECT_REFUSED).toBe('NOT_SQUARE');
    const A = [[2, -1, 3], [1, 4, -2], [0, 0, 5]];
    expect(D(A)).toBe('45');
    expect(a2.workedExamples[0].answer).toContain(`= ${D(A)}`);
    expect(a2.workedExamples[1].answer).toContain(D(A));
    expect(a2.workedExamples[2].answer).toBe(`${D([['1/2', 0, 1], [3, '2/3', 0], [-1, 2, 4]])}.`);
    expect(item(a2, 'det02.g2').answer).toBe(`${D([[2, 0, 0], [5, 3, 1], [7, 4, 2]])}.`);
    expect(item(a2, 'det02.g3').answer).toBe(`${D([[2, -1, 3], [0, 4, -2], [1, 5, 1]])}.`);
    expect(item(a2, 'det02.i2').answer).toBe(`${D([[1, 2, 3], [2, 4, 6], [5, -1, 0]])}.`);
    expect(item(a2, 'det02.i3').answer).toBe(`${D([[3, -2, 1], [0, 1, 4], [0, 0, -2]])}.`);
    // the six lines of B: one value, by the oracle
    for (const l of S.DET02_LINES) expect(showF(parseF(`${l.value.num}/${l.value.den}`))).toBe(D([[2, -1, 3], [0, 4, -2], [1, 5, 1]]));
  });

  it('B4 · DET-03: areas, orientation, collinearity, the unknown vertex (both signs) and the rational triangle, by the shoelace oracle', () => {
    const a = byId(S.DET03_ID);
    expect(area([[0, 0], [4, 0], [0, 3]])).toBe('6');
    expect(a.workedExamples[1].answer).toContain('6');
    expect(a.workedExamples[0].answer).toBe(`${area([[-1, 2], [3, -1], [2, 4]])} square units.`);
    expect(D([[1, 2, 1], [3, 6, 1], [-2, -4, 1]])).toBe('0');
    expect(nb(a.workedExamples[3].answer)).toBe('k = 0 or k = 8.');
    for (const k of [0, 8]) expect(area([[k, 0], [4, 0], [0, 2]])).toBe('4');
    for (const k of [1, 4, -8, 16]) expect(area([[k, 0], [4, 0], [0, 2]])).not.toBe('4'); // and no other tried value
    expect(item(a, 'det03.g1').answer).toBe(`${area([[1, 1], [4, 1], [1, 5]])}.`);
    expect(item(a, 'det03.g2').answer).toBe('Yes.'); // (0,1),(2,5),(−1,−1) on y = 2x + 1
    expect(D([[0, 1, 1], [2, 5, 1], [-1, -1, 1]])).toBe('0');
    expect(item(a, 'det03.i1').answer).toBe(`${area([['1/2', 0], ['3/2', 0], [0, '2/3']])}.`);
    expect(area([['1/2', 0], ['3/2', 0], [0, '2/3']])).toBe('1/3');
    expect(D([[0, 0, 1], [1, 3, 1], [3, 9, 1]])).toBe('0');                                   // y = 9 makes (3, y) collinear
    expect(D([[0, 0, 1], [1, 3, 1], [3, 8, 1]])).not.toBe('0');
  });

  it('B5 · DET-04: minors, cofactors, the cofactor matrix, expansion by cofactors and the alien-row sum, by the oracle', () => {
    const a = byId(S.DET04_ID);
    const C = [[3, 1, -2], [0, 4, 5], [-1, 2, 6]];
    const minorO = (M: number[][], i: number, j: number) => D(M.filter((_, r) => r !== i - 1).map((row) => row.filter((_, c) => c !== j - 1)));
    const cofO = (M: number[][], i: number, j: number) => { const m = parseF(minorO(M, i, j).replace('−', '-')); return showF((i + j) % 2 ? [-m[0], m[1]] : m); };
    expect(nb(a.workedExamples[0].answer)).toBe(`M₂₃ = ${minorO(C, 2, 3)}, A₂₃ = ${cofO(C, 2, 3)}.`);
    expect(a.workedExamples[2].answer).toBe(`|C| = ${D(C)}.`);
    expect(item(a, 'det04.g1').answer).toBe(`${minorO(C, 1, 1)} and ${cofO(C, 1, 1)}.`);
    expect(item(a, 'det04.g2').answer).toBe(`${minorO(C, 3, 2)} and ${cofO(C, 3, 2)}.`);
    expect(item(a, 'det04.i1').answer).toBe(`${D(C)}.`);
    expect(item(a, 'det04.i3').answer).toBe('0.');
    const T = [[5, -2], [3, 7]];
    expect(nb(a.workedExamples[1].answer)).toBe(`Minors ${minorO(T, 1, 1)}, ${minorO(T, 1, 2)}, ${minorO(T, 2, 1)}, ${minorO(T, 2, 2)}; cofactors ${cofO(T, 1, 1)}, ${cofO(T, 1, 2)}, ${cofO(T, 2, 1)}, ${cofO(T, 2, 2)}.`);
    expect(bracketForm(S.DET04_COF)).toBe(`[${[1, 2, 3].map((i) => [1, 2, 3].map((j) => cofO(C, i, j)).join(' ')).join('; ')}]`);
    expect(item(a, 'det04.i2').answer).toBe('[3 −4; 1 2].');                                // cofactors of [2 −1; 4 3]
  });

  it('B7 · the build scanner can see every lesson: its prose markers (first 48 characters of goal, first explanation, summary) occur verbatim in the module source', async () => {
    const { payloadMarkers } = await import('../../../tools/build/authoredRegistrySnapshot.mjs');
    const src = fs.readFileSync(path.join(ROOT, 'src/curriculum/class12DeterminantsSections.ts'), 'utf8');
    for (const a of ARTS) {
      const prose = (payloadMarkers(a) as Array<{ kind: string; text: string }>).filter((m) => m.kind !== 'artifactId');
      const literal = prose.filter((m) => src.includes(m.text) || src.includes(m.text.replace(/'/g, "\\'")));
      expect(literal.length, `${a.contentArtifactId}: ${prose.map((m) => m.text).join(' | ')}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('B8 · a matrix figure never shows a matrix under the name of a DIFFERENT matrix of the lesson (AIR24-DET05B-1)', () => {
    for (const a of ARTS) {
      const t = nb(artifactText(a));
      for (const v of (a.visuals ?? []) as unknown as Array<{ type: string; name?: string; matrix?: { rows: number; cols: number; entries: Array<Array<{ constant: { num: number; den: number } }>> } }>) {
        if (v.type !== 'matrix_array' || !v.name || !v.matrix) continue;
        const shown = `[${v.matrix.entries.map((r) => r.map((e) => { const c = e.constant; const x = c.den === 1 ? `${Math.abs(c.num)}` : `${Math.abs(c.num)}/${c.den}`; return c.num < 0 ? `−${x}` : x; }).join(' ')).join('; ')}]`;
        // any "X = [...]" statement in the lesson that names this figure's letter must show the same entries
        for (const m of t.matchAll(new RegExp(`\\b${v.name} = (\\[[^\\]]*\\])`, 'g'))) expect(m[1], `${a.contentArtifactId} ${v.name}`).toBe(shown);
      }
    }
  });

  it('B6 · no NCERT Chapter 4 matrix or determinant is reproduced; stale references are not repeated as instructions', () => {
    const reading = JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/inspection/readings/ch04.json'), 'utf8')));
    const lessonMats = [S.DET01_A, S.DET01_N, S.DET01_F, S.DET01_S, S.DET02_A, S.DET02_B, S.DET02_F, S.DET02_S, S.DET04_C, S.DET04_TWO];
    for (const m of lessonMats) {
      const b = bracketForm(m);
      expect(reading.includes(b) || reading.includes(b.replace(/^\[/, '|').replace(/\]$/, '|')), b).toBe(false);
    }
    for (const a of ARTS) {
      const t = nb(artifactText(a));
      expect(t).not.toMatch(/Using properties of determinants in Exercises/);
      expect(t.replace(/"Example 21"/g, '')).not.toMatch(/Example 21/); // ERR-15 is named only as the quoted stale reference
      expect(t.match(/\b[a-zA-Z]_[a-z0-9]/)?.[0] ?? null, a.contentArtifactId).toBeNull();
      expect(t.match(/\^\(/)?.[0] ?? null, `${a.contentArtifactId}: flattened exponent`).toBeNull(); // AIR24-DET02-2
    }
  });
});

describe('c12.24 · V — rendered lessons and figures (brief §20, §32, §35 raw-value guard)', () => {
  const RAW = /\[object |"(num|den|kind|entries|n|d)"\s*:|\bkind:\s*'matrix'|\b\d+n\b|MatrixError|ExactRationalError|OUT_OF_SAFE_RANGE|UNREPRESENTABLE_RESULT|SINGULAR_MATRIX|[:=]\s*(undefined|null)\b|\bNaN\b/;
  it('V0 · POSITIVE CONTROL: the guard fires on each kind of raw value', () => {
    for (const bad of ['{"n":1,"d":2}', '{"num":1,"den":2}', '[object Object]', '45n', 'SINGULAR_MATRIX', 'UNREPRESENTABLE_RESULT', 'x: undefined', 'NaN']) expect(RAW.test(bad), bad).toBe(true);
    expect(RAW.test('|A| = 45, of order 3 × 3.')).toBe(false);
  });
  for (const a of ARTS) {
    it(`V1 · ${a.contentArtifactId}: all five stages render, figures pass the audit, no raw value appears`, () => {
      __setAuthoredLearnPreviewForTests(true);
      try {
        const { container, unmount } = render(<AuthoredLessonRoute grade="class12" studentId="qa-c12-24" contentArtifactId={a.contentArtifactId} onBack={() => {}} onFinished={() => {}} />);
        expect(container.querySelector(`[data-lesson-route="${a.contentArtifactId}"]`)).not.toBeNull();
        let figs = 0;
        for (const stage of ['Learn the idea', 'See it', 'Worked examples', 'Try it', 'Think deeper']) {
          fireEvent.click(screen.getAllByRole('button', { name: new RegExp(stage, 'i') })[0]);
          const t = container.textContent ?? '';
          expect(t.length, stage).toBeGreaterThan(50);
          expect(t.match(RAW)?.[0] ?? null, `${a.contentArtifactId} ${stage}`).toBeNull();
          // the lesson route wraps each figure in a display:contents div with the same data-visual-kind: audit the figure itself
          figs += container.querySelectorAll('figure[data-visual-kind]').length;
          for (const f of container.querySelectorAll('figure[data-visual-kind="determinant_expansion"], figure[data-visual-kind="triangle_area"], figure[data-visual-kind="matrix_equation"]')) {
            expect(auditDeterminantFigure(f), `${a.contentArtifactId} ${stage}`).toEqual([]);
          }
        }
        expect(figs, 'a figure is actually rendered').toBeGreaterThan(0);
        unmount();
      } finally { __setAuthoredLearnPreviewForTests(null); }
    });
  }
  it('V2 · determinant bars and matrix brackets are drawn differently (DOM classes) in the same lesson', () => {
    const { container: c1, unmount: u1 } = render(<DeterminantExpansionFigure spec={S.DET02_FIG_R1} />);
    const bars = c1.querySelector('[data-delimiter="bars"]')!;
    expect(bars.querySelector('td')!.className).not.toMatch(/border-t-2/);
    u1();
    const { container: c2, unmount: u2 } = render(<MatrixArrayFigure spec={S.DET02_FIG_SIGNS} />);
    // Lifecycle-aware (c12.25, checkpoint 133): matrix brackets are now side borders plus SHORT corner serifs
    // (matrixBrackets.ts) instead of a full-width top border, which made 3-column matrices look like closed boxes.
    expect(c2.querySelector('td[data-entry="1,1"]')!.getAttribute('data-bracket-corners')).toBe('lt');
    expect(c2.querySelector('td[data-entry="1,1"]')!.className).not.toMatch(/border-t-2/);
    u2();
  });
});

describe('c12.24 · P — planted defects in an isolated rendered figure are reported by the component audit (brief §32)', () => {
  const plant = (fig: JSX.Element, f: (root: HTMLElement) => void) => { const { container, unmount } = render(fig); f(container); const r = auditDeterminantFigure(container.querySelector('figure')!); unmount(); return r.join(' | '); };
  const E = <DeterminantExpansionFigure spec={S.DET02_FIG_R1} />;
  const cases: Array<[string, JSX.Element, (r: HTMLElement) => void, RegExp]> = [
    ['missing determinant entry', E, (r) => { r.querySelector('[data-term="1,2"] [data-matrix-role="determinant"] td[data-entry="3,3"]')!.textContent = ''; }, /entry 3,3 is empty/],
    ['missing determinant bar', E, (r) => { const c = r.querySelector('[data-term="1,1"] [data-matrix-role="minor"] td[data-entry="1,1"]')!; c.className = c.className.replace('border-l-2', ''); }, /bars missing/],
    ['bars drawn as brackets', E, (r) => { const c = r.querySelector('[data-term="1,1"] [data-matrix-role="minor"] td[data-entry="1,1"]')!; c.className += ' border-t-2'; }, /bars missing or drawn as brackets/],
    ['wrong deleted row', E, (r) => { r.querySelector('[data-term="1,2"] td[data-entry="2,1"]')!.setAttribute('data-deleted', 'true'); }, /cell 2,1 wrongly deleted/],
    ['wrong pivot highlight', E, (r) => { const p = r.querySelector('[data-term="1,3"]')!; p.querySelector('[data-pivot]')!.removeAttribute('data-pivot'); p.querySelector('td[data-entry="1,1"]')!.setAttribute('data-pivot', 'true'); }, /pivot highlight/],
    ['minor array ≠ surviving entries', E, (r) => { r.querySelector('[data-term="1,1"] [data-matrix-role="minor"] td[data-entry="2,2"]')!.textContent = '6'; }, /minor array/],
    ['wrong minor value', E, (r) => { r.querySelector('[data-term="1,2"] [data-minor-value]')!.textContent = '−5'; }, /minor value/],
    ['wrong cofactor sign', E, (r) => { r.querySelector('[data-term="1,2"]')!.setAttribute('data-sign', '+'); }, /sign/],
    ['written total inconsistent', E, (r) => { r.querySelector('[data-sum] [data-value]')!.textContent = '46'; }, /written total/],
    ['omitted term panel', E, (r) => { r.querySelector('[data-term="1,3"]')!.remove(); }, /shows 2 terms for order 3/],
    ['wrong area', <TriangleAreaFigure spec={S.DET03_FIG} />, (r) => { r.querySelector('[data-value]')!.textContent = '12'; }, /area value/],
    ['collinear points drawn as a triangle', <TriangleAreaFigure spec={S.DET03_FIG_COL} />, (r) => { r.querySelector('[data-shape]')!.setAttribute('data-shape', 'triangle'); }, /shape does not match/],
  ];
  it('P0 · the unmodified figures pass', () => { for (const [, fig] of cases) expect(plant(fig, () => {})).toBe(''); });
  for (const [what, fig, f, want] of cases) it(`P1 · ${what}`, () => { expect(plant(fig, f)).toMatch(want); });
});

// ===========================================================================
// Stage C (DET-05 … DET-07), obligation II.2#05, granularity and the AI review
// ===========================================================================
import { AI_REVIEW_C1224, C1224_CRITERIA } from './helpers/class12DeterminantsAiReviewC1224';
import { GRANULARITY_DECISIONS_C132 } from '../class12DeterminantsSections';

type Fr = [bigint, bigint];
const P_ = (x: number | string) => parseF(String(x));
/** test-only: rank by minors (largest nonzero k × k minor) */
function rankO(a: Fr[][]): number {
  const m = a.length, n = a[0].length;
  const combos = (N: number, k: number): number[][] => (k === 0 ? [[]] : [...Array(N).keys()].flatMap((i) => combos(N, k - 1).filter((c) => c.every((x) => x > i)).map((c) => [i, ...c])));
  for (let k = Math.min(m, n); k > 0; k--) for (const rs of combos(m, k)) for (const cs of combos(n, k)) if (detF(rs.map((i) => cs.map((j) => a[i][j])))[0] !== 0n) return k;
  return 0;
}
const kindO = (A: (number | string)[][], B: (number | string)[]) => {
  const a = A.map((r) => r.map(P_)), aug = a.map((r, i) => [...r, P_(B[i])]);
  return rankO(a) === a.length ? 'UNIQUE' : rankO(aug) > rankO(a) ? 'NONE' : 'INFINITE';
};
/** test-only Cramer's rule */
const cramer = (A: number[][], B: number[]) => { const d = detF(A.map((r) => r.map(P_))); return A[0].map((_, j) => { const dj = detF(A.map((r, i) => r.map((x, k) => P_(k === j ? B[i] : x)))); return showF(parseF(`${dj[0] * d[1]}/${dj[1] * d[0]}`)); }); };

describe('c12.24 · S — Stage C lessons (DET-05 … DET-07), re-derived independently', () => {
  it('S1 · DET-05: adjoints, A(adj A) = |A| I, singularity and inverses, by the oracle', () => {
    const a = byId(S.DET05A_ID), b = byId(S.DET05B_ID);
    const cof = (M: number[][]) => M.map((r, i) => r.map((_, j) => { if (M.length === 1) return P_(1); const m = detF(M.filter((_, x) => x !== i).map((row) => row.filter((_, y) => y !== j)).map((rr) => rr.map(P_))); return (i + j) % 2 ? [-m[0], m[1]] as Fr : m; }));
    const adjO = (M: number[][]) => { const C = cof(M); return C[0].map((_, j) => C.map((r) => r[j])); };
    const show = (X: Fr[][]) => `[${X.map((r) => r.map(showF).join(' ')).join('; ')}]`;
    const Q = [[1, 2, 0], [-1, 1, 3], [2, 0, 1]], P = [[4, 1], [3, 2]];
    expect(nb(a.workedExamples[0].answer)).toBe(`adj P = ${show(adjO(P))}; P (adj P) = ${D(P)} I.`);
    expect(a.workedExamples[1].answer).toBe(`adj Q = ${show(adjO(Q))}.`);
    expect(nb(a.workedExamples[2].answer)).toContain(`= ${D(Q)} I.`);
    expect(item(a, 'det05a.g1').answer).toBe(`${show(adjO([[3, -1], [5, 2]]))}.`);
    expect(item(a, 'det05a.i2').answer).toBe(`${show(adjO([[2, 0, 0], [0, 3, 0], [0, 0, 5]]))}.`);
    expect(D([[2, 6], [1, 3]])).toBe('0');
    const inv = (M: number[][]) => { const d = detF(M.map((r) => r.map(P_))); return show(adjO(M).map((r) => r.map((x) => parseF(`${x[0] * d[1]}/${x[1] * d[0]}`)))); };
    expect(b.workedExamples[0].answer).toBe(`P⁻¹ = ${inv(P)}.`);
    expect(b.workedExamples[1].answer).toBe(`Q⁻¹ = ${inv(Q)}.`);
    expect(D([[1, 2, 3], [0, 1, 4], [1, 3, 7]])).toBe('0');
    expect(item(b, 'det05b.g1').answer).toBe(D([[6, 9], [4, 6]]) === '0' ? 'Yes.' : 'No.');
    expect(item(b, 'det05b.g2').answer).toBe(`${(() => { const F = [['1/2', 1], [-1, 4]]; const d = detF(F.map((r) => r.map(P_))); const A = [[F[1][1], -1 * Number(F[0][1])], [-1 * Number(F[1][0]), F[0][0]]].map((r) => r.map(P_)); return show(A.map((r) => r.map((x) => parseF(`${x[0] * d[1]}/${x[1] * d[0]}`)))); })()}.`);
    expect(item(b, 'det05b.i1').answer).toBe(`${inv([[2, 0, 1], [0, 1, 0], [1, 0, 1]])}.`);
    expect(D([[1, 2, -1], [2, 4, -2], [0, 1, 3]])).toBe('0');
    // GD-C12-DET05: the two artifacts together carry every DET-05 child, and only DET-05
    const req = (x: AuthoredSection) => (x.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []);
    expect([...new Set([...req(a), ...req(b)])].sort()).toEqual(['II.2#04.a', 'II.2#04.b', 'II.2#04.c', 'II.2#04.d']);
    expect([a, b].every((x) => JSON.stringify(x.canonicalUnitIds) === '["C12-DET-05"]')).toBe(true);
  });

  it('S2 · DET-06: every classification agrees with the rank oracle and with the decomposition math fixtures; contradictions and solutions are real', () => {
    const fx = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/inspection/CLASS12_DECOMPOSITION_MATH_FIXTURES.json'), 'utf8'))['DET-06'].systems as J[];
    for (const s of fx) expect(kindO(s.A, s.B), s.system).toBe(s.byElimination);
    const cases: Array<[(number | string)[][], (number | string)[], string]> = [
      [[[2, -1], [1, 3]], [4, 9], 'UNIQUE'], [[[1, 2], [2, 4]], [3, 7], 'NONE'], [[[1, 2], [2, 4]], [3, 6], 'INFINITE'],
      [[[1, 0, 0], [0, 0, 0], [0, 0, 0]], [1, 1, 0], 'NONE'], [[[1, 0, 0], [0, 0, 0], [0, 0, 0]], [1, 0, 0], 'INFINITE'],
      [[[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 2, 4], 'NONE'], [[[1, -1, 2], [2, 1, 1], [3, 0, 3]], [1, 4, 5], 'INFINITE'],
      [[[1, -1, 2], [2, 1, 1], [3, 0, 3]], [1, 4, 6], 'NONE'], [[[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 2, 3], 'INFINITE'],
      [[[0, 0], [0, 0]], [0, 5], 'NONE'], [[[3, 1], [1, 2]], [5, 5], 'UNIQUE'],
    ];
    for (const [A, B, k] of cases) expect(kindO(A, B), JSON.stringify([A, B])).toBe(k);
    const a = byId(S.DET06_ID);
    const ans = (id: string) => nb(a.workedExamples.find((w) => w.id === id)!.answer);
    expect(ans('det06.we1')).toMatch(/^Exactly one solution \(it is x = 3, y = 2/);
    expect(ans('det06.we2')).toBe('Inconsistent: no solution.');
    expect(ans('det06.we3')).toMatch(/^Consistent, with infinitely many solutions: x = 3 − 2t, y = t/);
    for (const t of [0, 1, 7, -3]) { expect((3 - 2 * t) + 2 * t).toBe(3); expect(2 * (3 - 2 * t) + 4 * t).toBe(6); } // x = 3 − 2t, y = t solves both
    expect(ans('det06.we4')).toMatch(/^B₁: no solution\. B₂: infinitely many solutions/);
    expect(ans('det06.we5')).toMatch(/^No solution/);
    expect(item(a, 'det06.g2').answer).toMatch(/no solution\.$/);
    expect(item(a, 'det06.g3').answer).toMatch(/inconclusive/);
    expect(item(a, 'det06.i3').answer).toBe('Infinitely many solutions.');
    expect(item(a, 'det06.i4').answer).toBe('No solution.');
    // (1, 5, −2) really solves the B₂ system; (5/3, 2/3, 0) really solves the g3 system
    expect([1, 0, 0].map((c, i) => c * [1, 5, -2][i]).reduce((s, x) => s + x, 0)).toBe(1);
    const g3 = [[1, -1, 2], [2, 1, 1], [3, 0, 3]].map((r) => r.reduce((s, c, j) => s + c * [5 / 3, 2 / 3, 0][j], 0));
    expect(g3.map((x) => Math.round(x * 3))).toEqual([3, 12, 15]); // = 3 × (1, 4, 5): a small-integer check of an exact fact
  });

  it('S3 · DET-07: every solution by Cramer’s rule; the corrected ERR-16 and ERR-17 data; X = A⁻¹B, not elimination', () => {
    const a = byId(S.DET07_ID);
    const sol = (A: number[][], B: number[]) => cramer(A, B).map((v, k) => `${'xyz'[k]} = ${v}`).join(', ') + '.';
    expect(nb(a.workedExamples[0].answer)).toBe(sol([[3, -2], [1, 4]], [4, 6]));
    expect(nb(a.workedExamples[1].answer)).toBe(sol([[2, 1], [1, -3]], [1, 2]));
    expect(nb(a.workedExamples[2].answer)).toBe(sol([[0, 1, 2], [1, 0, -1], [1, 1, 3]], [5, -1, 6]));
    expect(nb(a.workedExamples[3].answer)).toBe(sol([[1, 1, -1], [2, -1, 3], [1, 2, 1]], [0, 9, 8]));
    expect(nb(item(a, 'det07.g2').answer)).toBe(sol([[2, 1], [5, 3]], [3, 7]));
    expect(nb(item(a, 'det07.i1').answer)).toBe(sol([[1, 2], [3, -1]], [8, 3]));
    expect(nb(item(a, 'det07.i2').answer)).toBe(sol([[1, 0, 1], [0, 2, 1], [1, 1, 0]], [3, 4, 1]));
    expect(D([[1, 2], [2, 4]])).toBe('0'); // i3: not solvable by the method
    // the typed system in explanation 2 is the same system as the matrices
    expect(nb(a.explanation[2])).toContain('y + 2z = 5, x − z = −1, x + y + 3z = 6');
    expect(D([[1, 1, 1], [0, 1, 3], [1, -2, 1]])).toBe('9'); // ERR-16 corrected row
    const t = nb(artifactText(a));
    expect(t).toContain('[1 −1 2; 0 2 −3; 3 −2 4]'); expect(t).toContain('[−2 0 1; 9 2 −3; 6 1 −2]');
    expect(t).not.toMatch(/\[1 1 2; 0 2 3; 3 2 4\]|\[2 0 1; 9 2 3; 6 1 2\]/); // the defective renderings are never shown
    for (const w of a.workedExamples) expect(w.steps.some((s) => /A⁻¹B/.test(s.text)), w.id).toBe(true);
  });

  it('S4 · granularity: DET-05 is split into two complementary artifacts; every other unit has one; C12-Q4 stays OPEN; no many-units-to-one artifact', () => {
    const det5 = ARTS.filter((a) => a.canonicalUnitIds!.includes('C12-DET-05'));
    expect(det5.map((a) => a.contentArtifactId)).toEqual([S.DET05A_ID, S.DET05B_ID]);
    for (const u of ['C12-DET-01', 'C12-DET-02', 'C12-DET-03', 'C12-DET-04', 'C12-DET-06', 'C12-DET-07']) expect(ARTS.filter((a) => a.canonicalUnitIds!.includes(u)), u).toHaveLength(1);
    expect(ARTS.every((a) => a.canonicalUnitIds!.length === 1)).toBe(true);
    expect(ARTS).toHaveLength(8);
    expect(GRANULARITY_DECISIONS_C132.find((g) => g.id === 'GD-C12-DET05')!.decision).toBe('SPLIT_INTO_COMPLEMENTARY_ARTIFACTS');
    for (const g of GRANULARITY_DECISIONS_C132) expect(g.rationale.join(' ')).toContain('Granularity question C12-Q4 stays OPEN');
    expect((rd('CLASS12_POLICY_REGISTER.json').questions as J[]).find((q) => q.id === 'C12-Q4')!.status).toBe('OPEN');
  });
});

describe('c12.24 · O — obligation II.2#05 and the lifecycle (brief §28, §37)', () => {
  it('O1 · II.2#05 is SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact, with evidence that exists; the other three stay OPEN; nothing is reviewed or published', () => {
    const ob = rd('CLASS12_AUTHORING_OBLIGATIONS.json').obligations as J[];
    const o = ob.find((x) => x.requirementId === 'II.2#05')!;
    expect(o.status).toBe('SATISFIED_IN_DRAFT_AUTHORING');
    expect(o.satisfiedBy).toMatchObject({ artifactId: S.DET06_ID, unitId: 'C12-DET-06', child: 'II.2#05.c', humanReviewed: false, published: false });
    expect(ob.filter((x) => x.status === 'OPEN_AUTHORING_OBLIGATION').map((x) => x.requirementId).sort()).toEqual(['III.4#02', 'IV.1#03', 'IV.1#08']);
    const ev = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/inspection/CLASS12_OBLIGATION_SATISFACTION_C132.json'), 'utf8')).dispositions['II.2#05'].evidence as J;
    const a = byId(S.DET06_ID);
    const ids = new Set([...a.workedExamples.map((w) => w.id), ...a.guidedPractice.map((g) => g.id), ...a.independentPractice.map((i) => i.id), ...a.reasoningApplication.map((r) => r.id)]);
    for (const k of ['singularInconsistent', 'singularConsistentInfinitelyMany', 'studentChecksWithFeedback']) for (const id of ev[k]) expect(ids.has(id), `${k} ${id}`).toBe(true);
    expect(ev.singularInconsistent.filter((id: string) => id.includes('.we')).length).toBeGreaterThanOrEqual(2); // worked, not only practice
    expect(ev.singularConsistentInfinitelyMany.filter((id: string) => id.includes('.we')).length).toBeGreaterThanOrEqual(2);
    // both mandatory counterexamples are student-facing worked content, not a teacher note
    const we4 = nb(JSON.stringify(a.workedExamples.find((w) => w.id === 'det06.we4')));
    expect(we4).toContain('[1; 1; 0]'); expect(we4).toContain('[1; 0; 0]'); expect(we4).toContain('0 = 1');
    // the only occurrence allowed is the teacher note's own prohibition ("never state that … implies …")
    expect(nb(artifactText(a)).replace(/never state that \(adj A\)B = O implies/g, '')).not.toMatch(/\(adj A\)B = O (implies|means|shows) (consisten|infinitely)/);
    const cov = rd('CLASS12_LEARN_COVERAGE.json');
    expect(cov.humanReviewLifecycle).toEqual({ sent: 0, reviewed: 0, adjudicated: 0 });
    expect(cov.publication).toEqual({ published: 0, deployed: false });
  });
  it('O2 · lifecycle: 86 units, 26 drafts, 60 NOT_STARTED, Chapter 4 at 7/7, artifacts derived from the registry', () => {
    const cov = rd('CLASS12_LEARN_COVERAGE.json');
    // c12.26 (lifecycle-aware): the checkpoint 134 calculus pilot (CTY-01..03) adds its materially authored units and its artifacts
    // c12.28 (lifecycle-aware): and the checkpoint 136 calculus batch 2 (CTY-04, CTY-09) the same way
    const cty = (rd('CLASS12_PILOT_ARTIFACT_LEDGER.json').units as J[]).filter((u) => u.materiallyAuthored && (/^C12-CTY-0[1-3]$/.test(u.unitId) || /^C12-CTY-0[49]$/.test(u.unitId))).length;
    const ctyArtifacts = CLASS12_CONTINUITY_SECTIONS.length + CLASS12_CALCULUS_BATCH2_SECTIONS.length;
    expect([cov.canonicalUnits, cov.materiallyAuthoredUnits, cov.remainingUncoveredUnits]).toEqual([86, 26 + cty, 60 - cty]);
    expect(cov.distinctArtifacts).toBe(21 + ARTS.length + ctyArtifacts);
    expect(rd('CLASS12_AUTHORING_QUEUE.json').stateCounts).toEqual({ AUTHORED_DRAFT: 26 + cty, NOT_STARTED: 60 - cty });
    const led = rd('CLASS12_PILOT_ARTIFACT_LEDGER.json');
    const ch4 = units.filter((u) => u.chapter === 4).map((u) => u.unitId);
    expect(ch4).toHaveLength(7);
    expect(ch4.every((u) => (led.units as J[]).some((x) => x.unitId === u && x.materiallyAuthored))).toBe(true);
    for (const a of ARTS) expect(a.reviewStatus).toBe('authored_draft');
  });
});

describe('c12.24 · R — AI instructional review (brief §31)', () => {
  it('R1 · covers all eight artifacts and every criterion; each correction is present and each superseded wording is gone', () => {
    expect(AI_REVIEW_C1224.map((r) => r.contentArtifactId)).toEqual(ARTS.map((a) => a.contentArtifactId));
    for (const r of AI_REVIEW_C1224) {
      const a = byId(r.contentArtifactId), t = nb(artifactText(a));
      expect(r.units).toEqual(a.canonicalUnitIds);
      for (const c of C1224_CRITERIA) expect(r.criteria[c], `${r.contentArtifactId} ${c}`).toBeTruthy();
      for (const f of r.findings) {
        if (f.correction.now) expect(t, f.id).toContain(f.correction.now);
        if (f.correction.was) expect(t, f.id).not.toContain(f.correction.was);
      }
    }
    const all = AI_REVIEW_C1224.flatMap((r) => r.findings);
    expect(all.every((f) => f.correction.status === 'CORRECTED' || f.correction.status === 'NO_CHANGE_NEEDED')).toBe(true);
    expect(JSON.stringify(AI_REVIEW_C1224)).not.toMatch(/human[- ]review(ed)? (complete|passed)|HUMAN_REVIEWED/);
  });
});

if (process.env.PRAGATI_EMIT_C12 === '1') {
  const all = AI_REVIEW_C1224.flatMap((r) => r.findings);
  const out = { generatedBy: 'src/curriculum/__tests__/v0840C1224Lessons.test.tsx (checkpoint 132, c12.24)', notHumanReview: true,
    review: 'structured AI instructional review of the eight Chapter 4 artifacts; earlier AI review histories are preserved in their own files',
    counts: { artifacts: AI_REVIEW_C1224.length, findings: all.length, major: all.filter((f) => f.severity === 'MAJOR').length,
      minor: all.filter((f) => f.severity === 'MINOR').length, observation: all.filter((f) => f.severity === 'OBSERVATION').length,
      corrected: all.filter((f) => f.correction.status === 'CORRECTED').length },
    reviews: AI_REVIEW_C1224 };
  fs.writeFileSync(path.join(ROOT, 'class12-source', 'CLASS12_DETERMINANTS_AI_REVIEW.c12_24.json'), JSON.stringify(out, null, 1) + '\n');
}
