// v0.84.0-c12.22 checkpoint 130: Chapter 3 completion lessons (C12-MAT-05 to C12-MAT-09).
// Expected answers are typed here from hand derivation (the comment beside each gives it); the lessons
// interpolate values from matrix.ts, so this is an independent check, not the code checking itself.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { AuthoredLessonRoute } from '../../features/student/AuthoredLearn';
import * as C from '../class12MatricesSections';
import * as M from '../matrix';
import { MatrixProductFigure } from '../../features/learn/MatrixProductFigure';
import { artifactText, contentDigest } from './helpers/class12PilotLedger';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import { CLASS12_DETERMINANTS_SECTIONS } from '../class12DeterminantsSections'; // c12.24 lifecycle
import { CLASS12_CONTINUITY_SECTIONS } from '../class12ContinuitySections'; // c12.26 lifecycle
import { CLASS12_CALCULUS_BATCH2_SECTIONS } from '../class12CalculusBatch2Sections'; // c12.28 lifecycle
import { AI_REVIEW_C1222_STAGE_B, AI_REVIEW_C1222_STAGE_C, C1222_CRITERIA } from './helpers/class12MatricesAiReviewC1222';
import { C1223_SUPERSEDED_QUOTES } from './helpers/class12MatricesAiReviewC1223';
import { validateVisual, type VisualSpec } from '../visualSpecification';

type Jx = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ROOT = path.resolve(__dirname, '../../..');
const byId = (id: string) => C.CLASS12_MATRICES_SECTIONS.find((s) => s.contentArtifactId === id)!;
const answers = (id: string) => Object.fromEntries([...byId(id).guidedPractice, ...byId(id).independentPractice].map((c) => [c.id, c.answer.replace(/\u00a0/g, ' ')]));
const text = (id: string) => artifactText(byId(id)) + '\n' + byId(id).teacher.teachingNotes.join('\n');

export const AI_REVIEW_FILE_C1222 = 'CLASS12_MATRICES_AI_REVIEW.c12_22.json';
const AI_REVIEW_ALL = [...AI_REVIEW_C1222_STAGE_B, ...AI_REVIEW_C1222_STAGE_C];

const buildLedger = () => ({
  checkpoint: 130, version: 'c12.22', reviewKind: 'AI_INSTRUCTIONAL_REVIEW', reviewer: 'Claude (AI), automated',
  notHumanReview: 'This is an AI review. It sets no lifecycle state: human review, adjudication and publication are 0 for every Class 12 artifact.',
  criteria: C1222_CRITERIA,
  artifacts: AI_REVIEW_ALL.map((r) => ({ ...r, findingCounts: { MAJOR: r.findings.filter((f) => f.severity === 'MAJOR').length, MINOR: r.findings.filter((f) => f.severity === 'MINOR').length, OBSERVATION: r.findings.filter((f) => f.severity === 'OBSERVATION').length } })),
  totals: {
    artifacts: AI_REVIEW_ALL.length,
    findings: AI_REVIEW_ALL.reduce((n, r) => n + r.findings.length, 0),
    corrected: AI_REVIEW_ALL.flatMap((r) => r.findings).filter((f) => f.correction.status === 'CORRECTED').length,
    open: AI_REVIEW_ALL.flatMap((r) => r.findings).filter((f) => f.correction.status === 'OPEN').length,
  },
});
const serialise = (d: unknown) => `${JSON.stringify(d, null, 1)}\n`;
if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1222), serialise(buildLedger()));

describe('c12.22 · S — Stage B lessons (MAT-05, MAT-06)', () => {
  it('S1 · every MAT-05 check answer equals its hand derivation; sums are bracketed and derived', () => {
    expect(answers(C.MAT05_ID)).toEqual({
      'mat05.g1': 'Yes; 3 × 2.',                         // (3 × 4)(4 × 2)
      'mat05.g2': '215.',                                // 5·35 + 2·20 = 175 + 40
      'mat05.g3': '[2].',                                // 2·4 + (−1)·0 + 3·(−2) = 8 − 6
      'mat05.i1': '[19 22; 43 50].',                     // 5+14, 6+16, 15+28, 18+32
      'mat05.i2': 'Any order 5 × p, for p = 1, 2, 3, …',
      'mat05.i3': '[8 −4 12; 0 0 0; −4 2 −6], of order 3 × 3.', // 4·(2, −1, 3), 0·(…), −2·(2, −1, 3)
      'mat05.i4': 'No. The orders decide it.',
    });
    // the required example, by hand: 7+18+33, 8+20+36, 28+45+66, 32+50+72
    expect(M.bracketForm(C.MAT05_AB)).toBe('[58 64; 139 154]');
    expect(text(C.MAT05_ID)).toContain('AB = [58 64; 139 154]');
    // AIR22-MAT05-1: a fraction factor is bracketed; AIR22-MAT05-2: the shop sums are generated
    expect(text(C.MAT05_ID)).toContain('(1/2) · 4 + (−1) · 3 = −1');
    expect(text(C.MAT05_ID)).not.toMatch(/(^|[^(\d])1\/2 · 4/);
    expect(text(C.MAT05_ID)).toContain('3 · 35 + 4 · 20 = 105 + 80 = 185');
    expect(text(C.MAT05_ID)).toContain('5 · 35 + 2 · 20 = 175 + 40 = 215');
    // AIR22-MAT06-3
    expect(answers(C.MAT06_ID)['mat06.g3']).toBe('[4 5; 0 9].'); // [2·2+1·0, 2·1+1·3; 0, 9]
    expect(text(C.MAT06_ID)).toContain('Squaring each entry would give [4 1; 0 9]');
  });

  it('S2 · the L-3.ROWBYCOL figure: each panel highlights exactly row i of A, column k of B and entry (i, k) of AB, with the computed sum', () => {
    const { container, unmount } = render(<MatrixProductFigure spec={C.MAT05_FIG} />);
    // hand values of each panel: the terms of row i · column k and the entry
    const HAND: Record<string, [string, string]> = {
      '1,1': ['1 · 7 + 2 · 9 + 3 · 11', '58'], '1,2': ['1 · 8 + 2 · 10 + 3 · 12', '64'],
      '2,1': ['4 · 7 + 5 · 9 + 6 · 11', '139'], '2,2': ['4 · 8 + 5 · 10 + 6 · 12', '154'],
    };
    const panels = [...container.querySelectorAll('[data-panel]')];
    expect(panels.map((p) => p.getAttribute('data-panel'))).toEqual(['1,1', '1,2', '2,1', '2,2']);
    for (const p of panels) {
      const [i, k] = p.getAttribute('data-panel')!.split(',').map(Number);
      const act = (role: string) => [...p.querySelectorAll(`[data-matrix-role="${role}"] td[data-active="true"]`)];
      const A = act('left'), B = act('right'), AB = act('product');
      expect(A.map((c) => c.getAttribute('data-entry'))).toEqual([1, 2, 3].map((j) => `${i},${j}`));
      expect(B.map((c) => c.getAttribute('data-entry'))).toEqual([1, 2, 3].map((j) => `${j},${k}`));
      expect(AB.map((c) => c.getAttribute('data-entry'))).toEqual([`${i},${k}`]);
      // the highlighted values ARE the factors of the written sum, in order
      const factors = A.map((a, t) => `${a.textContent} · ${B[t].textContent}`).join(' + ');
      expect(p.querySelector('[data-terms]')!.textContent).toBe(factors);
      expect(factors).toBe(HAND[`${i},${k}`][0]);
      expect(p.querySelector('[data-value]')!.textContent).toBe(` = ${HAND[`${i},${k}`][1]}`);
      expect(AB[0].textContent).toBe(HAND[`${i},${k}`][1]);
      // every entry of every matrix is present (no column lost), brackets drawn on the outer cells
      for (const [role, n] of [['left', 6], ['right', 6], ['product', 4]] as const) expect(p.querySelectorAll(`[data-matrix-role="${role}"] td`).length).toBe(n);
    }
    // nothing raw leaks into the figure
    expect(container.textContent).not.toMatch(/\[object|"num"|undefined|NaN|\d+n\b/);
    unmount();
  });

  it('S3 · MAT-06: every zero-divisor example is 2 × 2 (CBSE); the four cases of AB versus BA; no false cancellation; no "never"', () => {
    for (const Z of [C.MAT06_Z1, C.MAT06_Z2, C.MAT06_N1, C.MAT06_N2, C.MAT06_X, C.MAT06_Y]) expect(M.orderOf(Z)).toEqual({ rows: 2, cols: 2 });
    expect(M.classify(C.MAT06_Z1Z2).zero && !M.classify(C.MAT06_Z1).zero && !M.classify(C.MAT06_Z2).zero).toBe(true);
    expect(M.classify(C.MAT06_N1N2).zero && !M.classify(C.MAT06_N2N1).zero).toBe(true);
    expect(M.matricesEqual(M.multiply(C.MAT06_Z1, C.MAT06_X), M.multiply(C.MAT06_Z1, C.MAT06_Y)) && !M.matricesEqual(C.MAT06_X, C.MAT06_Y)).toBe(true);
    // (a) one order only; (b) different orders; (c) same order, different values; (d) commuting pairs
    expect(M.tryMultiply(C.MAT06_A23, C.MAT06_C31).ok && !M.tryMultiply(C.MAT06_C31, C.MAT06_A23).ok).toBe(true);
    expect([M.orderOf(M.multiply(C.MAT06_A23, C.MAT06_B32)), M.orderOf(M.multiply(C.MAT06_B32, C.MAT06_A23))]).toEqual([{ rows: 2, cols: 2 }, { rows: 3, cols: 3 }]);
    expect(M.bracketForm(C.MAT06_PQ)).toBe('[6 1; 12 3]');  // [2+4, 1; 12, 3]
    expect(M.bracketForm(C.MAT06_QP)).toBe('[2 1; 8 7]');   // [2, 1; 8, 4+3]
    expect(M.matricesEqual(M.multiply(C.MAT06_D1, C.MAT06_D2), M.multiply(C.MAT06_D2, C.MAT06_D1))).toBe(true);
    const t = text(C.MAT06_ID);
    expect(t).toContain('Every zero-product example in this lesson is a square matrix of order 2');
    expect(t).not.toContain('Every example in this lesson is a square matrix');
    expect(t).toMatch(/sometimes AB = BA does hold/);
    // what the lesson TEACHES (explanations, summary, teacher notes) never says "never"; the misconception list may name it
    const taught = [...byId(C.MAT06_ID).explanation, byId(C.MAT06_ID).summary].join('\n').replace(/\u00a0/g, ' ');
    expect(taught).not.toMatch(/AB (can )?never equals? BA(?!")/);
    expect(byId(C.MAT06_ID).teacher.teachingNotes.join(' ').replace(/\u00a0/g, ' ')).toContain('do not teach that AB can never equal BA');
    // AIR22-MAT06-2: the 2 × 3 example is K, not A
    expect(byId(C.MAT06_ID).explanation[0].replace(/\u00a0/g, ' ')).toContain('K = [1 0 2; −1 3 1]');
    // an example is not called a proof
    expect(t).toContain('This checks the two laws for these matrices; it is not a proof for all matrices.');
  });

  it('S4 · every figure validates; the required representation is the row-by-column family; misconceptions of the brief are addressed', () => {
    for (const a of C.CLASS12_MATRICES_SECTIONS) for (const v of a.visuals as VisualSpec[]) expect(validateVisual(v), (v as Jx).id).toEqual([]);
    expect((byId(C.MAT05_ID) as Jx).representationFamilies).toContain('matrix:row-by-column');
    const all = C.CLASS12_MATRICES_SECTIONS.flatMap((a) => (a.misconceptionGuidance ?? []).map((m) => m.misconception)).join(' | ');
    for (const re of [/entry by entry/i, /same number of entries|same order/i, /AB = BA/, /AB = O/, /cancel/i]) expect(all).toMatch(re);
    // AIR22-*-representationQuality: no index is written with an underscore in anything a student or teacher sees
    for (const a of C.CLASS12_MATRICES_SECTIONS) expect(text(a.contentArtifactId).match(/\b[a-zA-Z]_[a-z0-9]/)?.[0] ?? null, a.contentArtifactId).toBeNull();
  });

  it('S5 · the sixteen artifacts that existed at c12.21 are byte-for-byte unchanged (content digests from a fresh c12.21 extraction)', () => {
    const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_22-matrices/LESSON_FINGERPRINTS_c12_21.json'), 'utf8')).contentDigests as Record<string, string>;
    expect(Object.keys(pinned)).toHaveLength(16);
    const now = Object.fromEntries(CLASS12_AUTHORED_SECTIONS.map((a) => [a.contentArtifactId, contentDigest(a)]));
    expect(Object.fromEntries(Object.keys(pinned).map((k) => [k, now[k]]))).toEqual(pinned);
    const added = Object.keys(now).filter((k) => !(k in pinned));
    // c12.24 (lifecycle-aware): the Chapter 4 completion (checkpoint 132) adds its own artifacts after these
    // c12.26 (lifecycle-aware): and the calculus pilot (checkpoint 134) adds CTY-01..03 artifacts after them
    // c12.28 (lifecycle-aware): and the calculus batch 2 (checkpoint 136) adds the CTY-04 and CTY-09 artifacts after them
    const det = new Set([...CLASS12_DETERMINANTS_SECTIONS, ...CLASS12_CONTINUITY_SECTIONS, ...CLASS12_CALCULUS_BATCH2_SECTIONS].map((a) => a.contentArtifactId));
    expect(added.filter((k) => !det.has(k)).sort()).toEqual(C.CLASS12_MATRICES_SECTIONS.map((a) => a.contentArtifactId).sort());
    // Chapter 3 order: the five pilot artifacts first and unchanged in relative order
    const ch3 = CLASS12_AUTHORED_SECTIONS.filter((a) => a.source.officialChapterId === C.CH03).map((a) => a.contentArtifactId);
    expect(ch3).toEqual(C.CH03_ORDER.filter((id) => ch3.includes(id)));
    expect(ch3.slice(0, 5)).toEqual(C.CH03_ORDER.slice(0, 5));
  });
});

describe('c12.22 · C — Stage C lessons (MAT-07, MAT-08, MAT-09)', () => {
  it('C1 · MAT-07: every check answer equals its hand derivation; the reversal and its two failures', () => {
    expect(answers(C.MAT07_ID)).toEqual({
      'mat07.g1': '1 × 4.',
      'mat07.g2': '−1.',                                   // a₁₂ of [2 −1 0; 1/2 3 4]
      'mat07.g3': 'A′.',
      'mat07.i1': 'C′B′A′.',
      'mat07.i2': '(KL)′ = [−2 −2]; K′L′ is not defined.', // KL = [1−3; 4−6]
      'mat07.i3': 'True.',
      'mat07.i4': '[−1 −2; 3 −6].',                         // 2P − Q = [−1 3; −2 −6]
    });
    expect(M.bracketForm(C.MAT07_AT)).toBe('[2 1/2; −1 3; 0 4]');
    // (PQ)′ = Q′P′ ≠ P′Q′ (hand: PQ = [3+4, 1+8; −2, −4] = [7 9; −2 −4]; P′Q′ = [3 2; 6−1 4−4])
    expect(M.bracketForm(M.transpose(C.MAT07_PQ))).toBe('[7 −2; 9 −4]');
    expect(M.bracketForm(M.multiply(M.transpose(C.MAT07_P), M.transpose(C.MAT07_Q)))).toBe('[3 2; 5 0]');
    expect(M.tryMultiply(M.transpose(C.MAT07_K), M.transpose(C.MAT07_L)).ok).toBe(false);
    expect(M.bracketForm(M.multiply(M.transpose(C.MAT07_C), M.transpose(C.MAT07_D)))).toBe('[−1]'); // 2 + 0 − 3
    // AIR22-MAT07-1
    expect(byId(C.MAT07_ID).priorKnowledgeCheck.checks[0].replace(/\u00a0/g, ' ')).toBe('How many rows and how many columns does a 2 × 3 matrix have?');
    expect(text(C.MAT07_ID)).toContain('the prime here is the transpose, not a derivative');
  });

  it('C2 · MAT-08: square only; zero diagonal; the decomposition reconstructs A; the unknown entry is solved entry by entry', () => {
    expect(answers(C.MAT08_ID)).toEqual({
      'mat08.g1': 'All 0.',
      'mat08.g2': 'Yes, but only a square zero matrix.',
      'mat08.g3': '[3 3; 3 −1].',                                         // ½[6 6; 6 −2]
      'mat08.i1': '[0 2; −2 0]; and [3 3; 3 −1] + [0 2; −2 0] = [3 5; 1 −1].', // ½[0 4; −4 0]
      'mat08.i2': 'True.',
      'mat08.i3': 'x = 3.',                                               // x = −(−3)
      'mat08.i4': 'No.',
    });
    // hand: A = [2 4 −1; 0 3 5; 7 −2 1]; A + A′ = [4 4 6; 4 6 3; 6 3 2]; A − A′ = [0 4 −8; −4 0 7; 8 −7 0]
    expect(M.bracketForm(C.MAT08_DEC3.symmetric)).toBe('[2 2 3; 2 3 3/2; 3 3/2 1]');
    expect(M.bracketForm(C.MAT08_DEC3.skewSymmetric)).toBe('[0 2 −4; −2 0 7/2; 4 −7/2 0]');
    expect(M.isSymmetric(C.MAT08_S) && M.isSkewSymmetric(C.MAT08_K) && !M.isSkewSymmetric(C.MAT08_NOT_SKEW)).toBe(true);
    expect(M.isSymmetric(C.MAT08_RECT)).toBe(false);
    expect(text(C.MAT08_ID)).toContain('Both ideas are defined for square matrices only');
    // AIR22-MAT08-1 / -2
    expect(byId(C.MAT08_ID).summary).not.toMatch(/uniquely/);
    expect(text(C.MAT08_ID)).toContain('a₁₂ = 2 and a₂₁ = −2 are opposite, but a₁₁ = 1');
    // minimal symbolic support: the unknown is found from ONE entry equation, by substitution, not elimination
    expect(M.formatLinear(M.symbolicEntry(C.MAT08_XM, 1, 2))).toBe('x');
  });

  it('C3 · MAT-09: an inverse is VERIFIED in both orders, never computed; no invertibility from nonzero entries; uniqueness and reversal', () => {
    expect(answers(C.MAT09_ID)).toEqual({
      'mat09.g1': 'No.', 'mat09.g2': 'No.', 'mat09.g3': 'Yes: both products are I₃.',
      'mat09.i1': 'That BA = I as well.', 'mat09.i2': 'Not in general; (AB)⁻¹ = B⁻¹A⁻¹.', 'mat09.i3': 'No.', 'mat09.i4': 'A.',
    });
    // hand: [3 1; 5 2][2 −1; −5 3] = [6−5, −3+3; 10−10, −5+6]
    expect(M.verifySuppliedInverse(C.MAT09_A, C.MAT09_B).status).toBe('VERIFIED');
    // (AC)⁻¹ = C⁻¹A⁻¹ = [3 −2; −1 1][2 −1; −5 3] = [6+10, −3−6; −2−5, 1+3]
    expect(M.bracketForm(C.MAT09_REV)).toBe('[16 −9; −7 4]');
    expect(M.verifySuppliedInverse(C.MAT09_AC, C.MAT09_REV).status).toBe('VERIFIED');
    expect(M.verifySuppliedInverse(C.MAT09_AC, C.MAT09_SAME_ORDER).status).toBe('NOT_AN_INVERSE');
    expect(M.classify(C.MAT09_SX).zero && !M.classify(C.MAT09_X).zero).toBe(true);
    expect(C.MAT09_S.entries.flat().every((e) => e.num !== 0)).toBe(true);
    const t = text(C.MAT09_ID);
    expect(t).toContain('B = BI = B(AC) = (BA)C = IC = C');
    expect(t).toContain('(AB)⁻¹ = B⁻¹A⁻¹');
    expect(t).toContain('2 · (1/2)'); // AIR22-MAT09-1
    expect(t).not.toMatch(/determinant of|\|A\||adj ?A|elementary (row )?(operation|transformation)s? (to|give)/i);
    // the lesson module never computes an inverse
    const src = fs.readFileSync(path.join(ROOT, 'src/curriculum/class12MatricesSections.ts'), 'utf8');
    expect(src).not.toMatch(/inverseOf|computeInverse|invert\(|determinant\(|adjugate\(/);
  });

  it('C4 · ERR-14: the printed Q′ entry 5/3 is wrong; the model gives 5/2; the example is not reproduced in any student-facing text', () => {
    const B = M.matrix([[2, -2, -4], [-1, 3, 4], [1, -2, -3]]); // NCERT Example 22 (for the check only)
    const Qt = M.transpose(M.skewSymmetricPart(B));
    expect(M.entry(Qt, 1, 3)).toEqual({ num: 5, den: 2 });
    expect(M.entry(M.skewSymmetricPart(B), 3, 1)).toEqual({ num: 5, den: 2 });
    const a = byId(C.MAT08_ID);
    const student = artifactText({ ...a, teacher: { ...a.teacher, teachingNotes: [] } } as typeof a);
    expect(student).not.toContain('[2 −2 −4; −1 3 4; 1 −2 −3]');
    expect(student).not.toMatch(/5\/3/);
    expect(a.teacher.teachingNotes.join(' ').replace(/\u00a0/g, ' ')).toContain('The correct entry is 5/2');
  });

  it('C5 · lifecycle: 19 drafts, 67 remaining, Chapter 3 at 9/9; 4 obligations open; DET-06 not satisfied; nothing reviewed or published', () => {
    const rd = (f: string): Jx => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source', f), 'utf8'));
    const cov = rd('CLASS12_LEARN_COVERAGE.json');
    // c12.24 (lifecycle-aware): the Chapter 4 units (DET-01..07, checkpoint 132) add to these counts, and DET-06
    // may dispose of obligation II.2#05 once its artifact materially teaches the singular cases
    const led = rd('CLASS12_PILOT_ARTIFACT_LEDGER.json');
    // c12.26 (lifecycle-aware): and the calculus pilot units (C12-CTY-01..03, checkpoint 134)
    // c12.28 (lifecycle-aware): and the calculus batch 2 units (C12-CTY-04, C12-CTY-09, checkpoint 136)
    const det = (led.units as Jx[]).filter((u) => u.materiallyAuthored && (/^C12-DET-0[1-7]$/.test(u.unitId) || /^C12-CTY-0[1-49]$/.test(u.unitId))).length;
    expect([cov.canonicalUnits, cov.materiallyAuthoredUnits, cov.remainingUncoveredUnits]).toEqual([86, 19 + det, 67 - det]);
    expect(cov.distinctArtifacts).toBe(CLASS12_AUTHORED_SECTIONS.length);
    expect(rd('CLASS12_AUTHORING_QUEUE.json').stateCounts).toEqual({ AUTHORED_DRAFT: 19 + det, NOT_STARTED: 67 - det });
    const ch3 = (rd('CLASS12_DECOMPOSITION.json').records as Jx[]).filter((u) => u.chapter === 3).map((u) => u.unitId);
    expect(ch3).toHaveLength(9);
    expect(ch3.every((u) => (led.units as Jx[]).some((x) => x.unitId === u && x.materiallyAuthored))).toBe(true);
    const ob = rd('CLASS12_AUTHORING_OBLIGATIONS.json').obligations as Jx[];
    const disposed = ob.filter((o) => o.status !== 'OPEN_AUTHORING_OBLIGATION');
    expect(disposed.every((o) => o.requirementId === 'II.2#05')).toBe(true); // only the DET-06 obligation can move
    expect(ob.filter((o) => o.status === 'OPEN_AUTHORING_OBLIGATION')).toHaveLength(4 - disposed.length);
    expect(cov.humanReviewLifecycle).toEqual({ sent: 0, reviewed: 0, adjudicated: 0 });
    expect(cov.publication).toEqual({ published: 0, deployed: false });
    expect(rd('CLASS12_POLICY_REGISTER.json').questions.find((q: Jx) => q.id === 'C12-Q4').status).toBe('OPEN');
  });
});

describe('c12.22 · V — rendered lessons: every stage renders and no raw value leaks (brief §29 raw-value guard)', () => {
  // A raw matrix object, a Rational object, a BigInt literal, an error object or a JS placeholder in the visible text.
  const RAW = /\[object |"(num|den|kind|entries)"\s*:|\bkind:\s*'matrix'|\b\d+n\b|MatrixError|ExactRationalError|OUT_OF_SAFE_RANGE|UNREPRESENTABLE_RESULT|[:=]\s*(undefined|null)\b|\bNaN\b/;
  // ("undefined" alone is ordinary English here — "BA may be undefined" — so only a JS placeholder after ':' or '=' counts)
  it('V0 · POSITIVE CONTROL: the guard fires on each kind of raw value', () => {
    for (const bad of ['{"num":1,"den":2}', '[object Object]', '9007199254740993n', 'MatrixError: x', 'UNREPRESENTABLE_RESULT', "{ kind: 'matrix' }", 'entry: undefined', 'NaN'])
      expect(RAW.test(bad), bad).toBe(true);
    expect(RAW.test('AB = [58 64; 139 154], of order 2 × 2.')).toBe(false);
  });
  for (const id of [C.MAT05_ID, C.MAT06_ID, C.MAT07_ID, C.MAT08_ID, C.MAT09_ID]) {
    it(`V1 · ${id}: all five stages render through the shared lesson route with no raw value`, () => {
      __setAuthoredLearnPreviewForTests(true);
      try {
        const { container, unmount } = render(<AuthoredLessonRoute grade="class12" studentId="qa-c12-22" contentArtifactId={id} onBack={() => {}} onFinished={() => {}} />);
        expect(container.querySelector(`[data-lesson-route="${id}"]`)).not.toBeNull();
        for (const stage of ['Learn the idea', 'See it', 'Worked examples', 'Try it', 'Think deeper']) {
          fireEvent.click(screen.getAllByRole('button', { name: new RegExp(stage, 'i') })[0]);
          const t = container.textContent ?? '';
          expect(t.length, stage).toBeGreaterThan(50);
          expect(t.match(RAW)?.[0] ?? null, `${id} ${stage}`).toBeNull();
        }
        unmount();
      } finally { __setAuthoredLearnPreviewForTests(null); }
    });
  }
});

describe('c12.22 · R — AI review (brief §24)', () => {
  it('R1 · covers each new artifact and every criterion; evidence pointers and quotations exist', () => {
    expect(AI_REVIEW_ALL.map((r) => r.contentArtifactId)).toEqual(C.CLASS12_MATRICES_SECTIONS.map((a) => a.contentArtifactId));
    for (const r of AI_REVIEW_ALL) {
      const a = byId(r.contentArtifactId);
      expect(r.units).toEqual(a.canonicalUnitIds);
      const t = artifactText(a);
      const checkIds = new Set([...a.guidedPractice, ...a.independentPractice, ...a.reasoningApplication].map((x) => x.id));
      const weIds = new Set(a.workedExamples.map((w) => w.id));
      const visIds = new Set((a.visuals as unknown as Array<{ id: string }>).map((v) => v.id));
      for (const c of C1222_CRITERIA) {
        const j = r.criteria[c];
        expect(j, `${r.contentArtifactId} ${c}`).toBeTruthy();
        for (const i of j.evidence.explanation ?? []) expect(i).toBeLessThan(a.explanation.length);
        for (const id of j.evidence.workedExamples ?? []) expect(weIds.has(id), id).toBe(true);
        for (const id of j.evidence.checks ?? []) expect(checkIds.has(id), id).toBe(true);
        for (const id of j.evidence.visuals ?? []) expect(visIds.has(id), id).toBe(true);
        // lifecycle-aware (c12.23): a quotation the c12.23 review replaced is history; the c12.23 finding that replaced it is checked in C1223
        for (const q of j.evidence.quote ?? []) if (!(q in C1223_SUPERSEDED_QUOTES)) expect(t, q).toContain(q);
      }
      expect(r.remainingLimitations.length).toBeGreaterThan(0);
    }
  });

  it('R2 · no material finding open; status follows the worst finding; the ledger on disk equals the review; it is not human review', () => {
    const all = AI_REVIEW_ALL.flatMap((r) => r.findings);
    expect(all.filter((f) => f.severity !== 'OBSERVATION' && f.correction.status === 'OPEN')).toEqual([]);
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
    for (const r of AI_REVIEW_ALL) {
      const sev = new Set(r.findings.map((f) => f.severity));
      expect(r.statusBefore).toBe(sev.has('MAJOR') ? 'AI_REVIEW_MAJOR_EDITS_REQUIRED' : sev.has('MINOR') ? 'AI_REVIEW_MINOR_EDITS_REQUIRED' : 'AI_REVIEW_ACCEPTABLE');
      expect(r.statusAfter).toBe('AI_REVIEW_ACCEPTABLE');
    }
    expect(fs.readFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1222), 'utf8')).toBe(serialise(buildLedger()));
    for (const a of C.CLASS12_MATRICES_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
  });
});
