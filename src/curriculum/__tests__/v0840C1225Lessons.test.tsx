// v0.84.0-c12.25 checkpoint 133 — Stage B/C: Chapter 4 instructional hardening (brief §17–§30).
// Obligation II.2#05 evidence (machine-checkable part) and its negative controls, prerequisite reconciliation, the
// corrected text, figure naming, square brackets versus determinant bars, DET-05 granularity, and the new AI review.
// AI review only — never human review.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { AuthoredSection } from '../authoredSection';
import * as L from '../class12DeterminantsSections';
import { matrix, matrixArray } from '../matrix';
import { keepMathTogether } from '../class12PilotSections';
import { MatrixArrayFigure } from '../../features/learn/MatrixArrayFigure';
import { DeterminantExpansionFigure } from '../../features/learn/DeterminantFigures';
import { citedCases, falseDecisiveRules, validateII205, type EvidenceRecord } from './helpers/obligationEvidenceC1225';
import { AI_FINDINGS_C1225, AI_REVIEW_C1225, C1225_CRITERIA, HISTORY_C1224 } from './helpers/class12DeterminantsAiReviewC1225';

const ROOT = process.cwd();
const ARTS = L.CLASS12_DETERMINANTS_SECTIONS as AuthoredSection[];
const art = (id: string) => ARTS.find((a) => a.contentArtifactId === id)!;
const DET06 = art(L.DET06_ID);
const REC = (JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/inspection/CLASS12_OBLIGATION_SATISFACTION_C132.json'), 'utf8')) as { dispositions: Record<string, EvidenceRecord> }).dispositions['II.2#05'];
const CASES = citedCases(L as unknown as Record<string, unknown>);
const clone = <T,>(x: T): T => structuredClone(x);
const studentText = (a: AuthoredSection) => JSON.stringify({ ...a, teacher: undefined });
const EMIT = process.env.PRAGATI_EMIT_C12 === '1';
const out: Record<string, unknown> = {};

describe('c12.25 · O — obligation II.2#05: machine-checkable evidence and negative controls (brief §21–§22)', () => {
  it('O1 · the real artifact satisfies every structural evidence check; the status stays SATISFIED_IN_DRAFT_AUTHORING', () => {
    expect(validateII205(DET06, REC, CASES)).toEqual([]);
    const obl = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_AUTHORING_OBLIGATIONS.json'), 'utf8')).obligations as { requirementId: string; status: string; satisfiedBy: { humanReviewed: boolean; published: boolean } | null }[];
    expect(obl.map((o) => [o.requirementId, o.status])).toEqual([['II.2#05', 'SATISFIED_IN_DRAFT_AUTHORING'], ['III.4#02', 'OPEN_AUTHORING_OBLIGATION'],
      ['IV.1#03', 'OPEN_AUTHORING_OBLIGATION'], ['IV.1#08', 'OPEN_AUTHORING_OBLIGATION']]);
    expect(obl[0].satisfiedBy).toMatchObject({ humanReviewed: false, published: false });
  });
  const strip = (ids: string[]) => (a: AuthoredSection) => {
    a.workedExamples = a.workedExamples.filter((w) => !ids.includes(w.id));
    a.guidedPractice = a.guidedPractice.filter((c) => !ids.includes(c.id));
    a.independentPractice = a.independentPractice.filter((c) => !ids.includes(c.id));
  };
  const CONTROLS: Array<{ control: string; plant: (a: AuthoredSection, r: EvidenceRecord) => void; expect: RegExp | null; layer: string }> = [
    { control: 'remove a singular consistent example (det06.we3)', plant: (a) => strip(['det06.we3'])(a), expect: /cited item det06\.we3 is not in the artifact/, layer: 'TS evidence validator + generator (cited item missing from the ledger)' },
    { control: 'remove a singular inconsistent example (det06.we2)', plant: (a) => strip(['det06.we2'])(a), expect: /cited item det06\.we2 is not in the artifact/, layer: 'TS evidence validator + generator' },
    { control: 'replace the inconclusive explanation with a false decisive rule', plant: (a) => { a.explanation[3] = 'Step 3 — if |A| = 0 and (adj A)B = O, the system has infinitely many solutions.'; a.explanation[5] = ''; }, expect: /false decisive rule/, layer: 'TS evidence validator (sentence rule)' },
    { control: 'remove the relevant student check (det06.g3)', plant: (a) => strip(['det06.g3'])(a), expect: /cited item det06\.g3 is not in the artifact/, layer: 'TS evidence validator + generator' },
    { control: 'keep the obligation ID but delete the substantive instruction of det06.we4', plant: (a) => { const w = a.workedExamples.find((x) => x.id === 'det06.we4')!; w.prompt = 'See the textbook.'; w.answer = 'See the textbook.'; w.steps = [{ text: 'Discussed in class.', reasoning: 'Review.' }] as typeof w.steps; }, expect: /det06\.we4: its student-facing text does not show the cited system/, layer: 'TS evidence validator (system and outcome must appear in the item)' },
    { control: 'point the satisfaction evidence at an unrelated artifact', plant: (_a, r) => { r.artifactId = 'ncert_lemh1_s3_7_invertible_lesson'; }, expect: /record names ncert_lemh1_s3_7_invertible_lesson/, layer: 'TS evidence validator + generator + decomposition validator' },
    { control: 'REVIEW-ONLY: replace the elimination reasoning of det06.we5 with a plausible but irrelevant sentence, keeping the system and the outcome', plant: (a) => { const w = a.workedExamples.find((x) => x.id === 'det06.we5')!; w.steps = [w.steps[0], { text: 'So the system has no solution, since the coefficients repeat.', reasoning: 'Look at the coefficients.' }] as typeof w.steps; }, expect: null, layer: 'NOT DETECTED automatically: needs instructional review (the reason given is wrong; repeated coefficients alone decide nothing)' },
  ];
  for (const c of CONTROLS) it(`O2 · ${c.control}`, () => {
    const a = clone(DET06), r = clone(REC);
    c.plant(a, r);
    const p = validateII205(a, r, CASES).join(' | ');
    if (c.expect) expect(p).toMatch(c.expect); else expect(p).toBe('');
    (out.tsControls as unknown[] ?? (out.tsControls = [])).push({ control: c.control, detected: p !== '', problems: p || null, layer: c.layer });
  });
  it('O3 · structural controls on the generator and the decomposition validator (python, in-memory copies, nothing written)', () => {
    const r = JSON.parse(execFileSync('python3', ['-I', 'tools/class12/c1225ObligationNegativeControls.py'], { cwd: ROOT, encoding: 'utf8' }));
    expect(r.baseline).toEqual({ generatorAccepts: true, validatorAccepts: true });
    expect(r.allDetected).toBe(true);
    expect(r.controls).toHaveLength(6);
    out.pythonControls = r;
  });
  it('O4 · the false-rule detector accepts every true statement in the lesson and refuses planted decisive rules', () => {
    expect(falseDecisiveRules([...DET06.explanation, DET06.summary].join(' '))).toEqual([]);
    for (const bad of ['If |A| = 0 and (adj A)B = O, the system is consistent.', 'Since (adj A)B = O, it has infinitely many solutions.'])
      expect(falseDecisiveRules(bad)).toHaveLength(1);
  });
});

describe('c12.25 · Q — prerequisite reconciliation for DET-07 (brief §24)', () => {
  const graph = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_PREREQUISITE_GRAPH.json'), 'utf8'));
  it('Q1 · the canonical edge DET-06 → DET-07 stays HELPFUL (not silently promoted); DET-05 → DET-07 stays REQUIRED', () => {
    const e = (f: string, t: string) => graph.edges.find((x: { from: string; to: string }) => x.from === f && x.to === t);
    expect(e('C12-DET-06', 'C12-DET-07').strength).toBe('HELPFUL');
    expect(e('C12-DET-05', 'C12-DET-07').strength).toBe('REQUIRED');
  });
  it('Q2 · the artifact-level dependency is recorded separately and matches the artifact’s actual references', () => {
    const d07 = art(L.DET07_ID);
    expect(d07.sequence.prerequisiteSectionIds).toContain(L.DET06_ID);
    const dep = L.C12_DET_ARTIFACT_DEPENDENCIES[0];
    expect(dep).toMatchObject({ artifactId: L.DET07_ID, assumes: L.DET06_ID, kind: 'MAY_ASSUME_VOCABULARY', canonicalEdge: { strength: 'HELPFUL' } });
    const txt = JSON.stringify(d07);
    expect(txt).toMatch(/When a system has exactly one solution \(DET-06\)/);
    expect(d07.independentPractice.find((c) => c.id === 'det07.i3')!.rationale).toMatch(/DET-06/);
    expect(d07.misconceptionGuidance!.find((m) => m.id === 'det07.m3')!.feedback).toMatch(/DET-06/);
    for (const w of d07.workedExamples.slice(0, 4)) expect(w.steps.map((s) => s.text).join(' ')).toMatch(/\|A\| = /); // existence decided from |A| itself
  });
  it('Q3 · no student-facing code gates a lesson on prerequisiteSectionIds; the catalogue order is a recommendation (DET-06 before DET-07)', () => {
    const offenders: string[] = [];
    const walk = (d: string) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== '__tests__') walk(p); } else if (/\.tsx?$/.test(f.name) && fs.readFileSync(p, 'utf8').includes('prerequisiteSectionIds')) offenders.push(p); } };
    walk(path.join(ROOT, 'src/features'));
    expect(offenders).toEqual([]);
    expect(L.CH04_ORDER.indexOf(L.DET06_ID)).toBeLessThan(L.CH04_ORDER.indexOf(L.DET07_ID));
    expect(L.GRANULARITY_DECISIONS_C132.find((g) => g.id === 'GD-C12-DET0607')!.rationale.join(' ')).toMatch(/MAY ASSUME.*not an access condition/);
    out.prerequisites = { canonicalEdge: 'HELPFUL (unchanged)', artifactDependency: L.C12_DET_ARTIFACT_DEPENDENCIES, featureCodeReadingPrerequisites: offenders,
      classification: 'a helpful canonical prerequisite used by the DET-07 artifact as a may-assume reading dependency; not a required dependency and not an access blocker' };
  });
});

describe('c12.25 · C — corrected instructional text and figure naming (brief §18–§23, §26)', () => {
  it('C1 · every corrected finding’s new text is present and its superseded text absent', () => {
    for (const f of AI_FINDINGS_C1225) {
      const ids = [f.artifact, ...(f.alsoAffects ?? []).filter((x) => x.startsWith('ncert_'))];
      if (f.correction.now) expect(ids.some((id) => studentText(art(id)).includes(f.correction.now!)), f.id).toBe(true);
      if (f.correction.was) for (const id of ids) expect(studentText(art(id)).includes(f.correction.was), `${f.id} in ${id}`).toBe(false);
    }
  });
  it('C2 · before cofactors are named (DET-02, DET-03), no expansion writes a signed minor as a second factor', () => {
    for (const id of [L.DET02_ID, L.DET03_ID]) {
      const t = studentText(art(id));
      expect(t).not.toMatch(/\(−1\) · \(−5\)|1 · 8 \+ 1 · \(−5\)/);
    }
    expect(L.expandMinors(L.DET02_A, { kind: 'row', index: 1 })).toBe('2 · 20 − (−1) · 5 + 3 · 0 = 40 + 5 + 0 = 45');
  });
  it('C3 · every matrix_array figure in Chapter 4 names its matrix in its caption (no unexplained letter)', () => {
    const bad: string[] = [];
    for (const a of ARTS) for (const v of a.visuals as Array<{ type: string; id: string; name?: string; caption: string }>) {
      if (v.type !== 'matrix_array') continue;
      if (!new RegExp(`(^|[^A-Za-z])${v.name}( =|,| is|\\b.*= ${v.name}\\b)`).test(v.caption)) bad.push(`${v.id}: ${v.name} — ${v.caption.slice(0, 60)}`);
    }
    expect(bad).toEqual([]);
  });
  it('C4 · DET-07: the J figure is tied to worked example 4 and does not claim to show A⁻¹; DET-05 inverse figures remain N = P⁻¹, R = Q⁻¹', () => {
    const v = (id: string) => ARTS.flatMap((a) => a.visuals as Array<{ id: string; caption: string; name?: string }>).find((x) => x.id === id)!;
    expect(v('det07_fig_inverse').caption).toMatch(/worked example 4 \(x \+ y − z = 0, 2x − y \+ 3z = 9, x \+ 2y \+ z = 8\)/);
    expect(v('det07_fig_inverse').caption).toMatch(/The figure shows J, not A⁻¹ itself/);
    expect(art(L.DET07_ID).workedExamples.find((w) => w.id === 'det07.we4')!.prompt).toContain('x + y − z = 0');
    expect([v('det05_fig_inverse').name, v('det05_fig_q_inverse').name]).toEqual(['N', 'R']);
    expect(v('det05_fig_inverse').caption).toMatch(/^N = P⁻¹/);
  });
});

describe('c12.25 · N — model-level representation negative controls on isolated copies (brief §29)', () => {
  // the two rules the browser cannot check: a figure's letter must be explained in its caption, and an "X = [...]"
  // statement in the lesson must show the same entries as the figure that uses the letter X
  const unnamed = (a: AuthoredSection) => (a.visuals as Array<{ type: string; id: string; name?: string; caption: string }>)
    .filter((v) => v.type === 'matrix_array' && !new RegExp(`(^|[^A-Za-z])${v.name}( =|,| is|\\b.*= ${v.name}\\b)`).test(v.caption)).map((v) => v.id);
  const shownAs = (v: { matrix: { entries: Array<Array<{ constant: { num: number; den: number } }>> } }) => `[${v.matrix.entries.map((r) => r.map((e) => { const c = e.constant; const x = c.den === 1 ? `${Math.abs(c.num)}` : `${Math.abs(c.num)}/${c.den}`; return c.num < 0 ? `−${x}` : x; }).join(' ')).join('; ')}]`;
  const misnamed = (a: AuthoredSection) => {
    const t = JSON.stringify(a).replace(/\u00a0/g, ' '); const bad: string[] = [];
    for (const v of a.visuals as Array<{ type: string; id: string; name?: string; matrix?: never }>) {
      if (v.type !== 'matrix_array' || !v.name || !v.matrix) continue;
      for (const m of t.matchAll(new RegExp(`\\b${v.name} = (\\[[^\\]]*\\])`, 'g'))) if (m[1] !== shownAs(v as never)) bad.push(`${v.id}: ${v.name} = ${m[1]}`);
    }
    return bad;
  };
  it('N0 · the real artifacts pass both rules', () => { for (const a of ARTS) { expect(unnamed(a)).toEqual([]); expect(misnamed(a)).toEqual([]); } });
  it('N1 · a caption that drops the figure’s letter is detected', () => {
    const a = clone(art(L.DET05A_ID)); (a.visuals as Array<{ id: string; caption: string }>).find((v) => v.id === 'det05_fig_adjoint')!.caption = 'Step 2: the transpose of the cofactor matrix.';
    expect(unnamed(a)).toEqual(['det05_fig_adjoint']); (out.modelControls as unknown[] ?? (out.modelControls = [])).push({ control: 'caption omits the matrix identity', detected: true, layer: 'model test C3/N1' });
  });
  it('N2 · an inverse figure shown under the name of a different matrix (P instead of N) is detected', () => {
    const a = clone(art(L.DET05B_ID)); (a.visuals as Array<{ id: string; name: string }>).find((v) => v.id === 'det05_fig_inverse')!.name = 'P';
    expect(misnamed(a).join(' ')).toMatch(/det05_fig_inverse: P = \[4 1; 3 2\]/);
    ((out.modelControls ??= []) as unknown[]).push({ control: 'incorrect inverse name (P for P⁻¹)', detected: true, layer: 'model test N2 (and C1224 B8)' });
  });
  it('N3 · REVIEW-ONLY: a wrong identity that keeps the letter ("J = adj P" for adj Q) is NOT detected by the structural rules', () => {
    const a = clone(art(L.DET05A_ID)); (a.visuals as Array<{ id: string; caption: string }>).find((v) => v.id === 'det05_fig_adjoint')!.caption = 'Step 2: J = adj P, the TRANSPOSE of K.';
    expect(unnamed(a)).toEqual([]); expect(misnamed(a)).toEqual([]);
    ((out.modelControls ??= []) as unknown[]).push({ control: 'wrong matrix identity in a caption that keeps the letter', detected: false, layer: 'not detected automatically — needs instructional review or screenshot reading' });
  });
});

describe('c12.25 · B — square brackets versus determinant bars in the shared renderers (brief §27)', () => {
  it('B1 · a 3-column matrix: side strokes on the outer columns, serifs only in the four corners, no full-width top/bottom border', () => {
    const { container, unmount } = render(<MatrixArrayFigure spec={L.DET05_FIG_ADJ} />);
    const td = (e: string) => container.querySelector(`td[data-entry="${e}"]`)!;
    expect([td('1,1'), td('1,3'), td('3,1'), td('3,3')].map((c) => c.getAttribute('data-bracket-corners'))).toEqual(['lt', 'rt', 'lb', 'rb']);
    for (const e of ['1,2', '2,1', '2,2', '3,2']) expect(td(e).getAttribute('data-bracket-corners')).toBeNull();
    for (const c of container.querySelectorAll('td[data-entry]')) expect(c.className).not.toMatch(/border-[tb]-2|rounded-/);
    expect(td('1,1').className).toMatch(/border-l-2/); expect(td('2,3').className).toMatch(/border-r-2/);
    expect((td('1,1') as HTMLElement).style.backgroundImage).toMatch(/gradient/);
    unmount();
  });
  it('B2 · determinant bars keep side strokes only, never serifs; a column matrix gets all four corners in its end cells', () => {
    const { container, unmount } = render(<DeterminantExpansionFigure spec={L.DET02_FIG_R1} />);
    for (const c of container.querySelectorAll('[data-delimiter="bars"] td')) { expect(c.getAttribute('data-bracket-corners')).toBeNull(); expect(c.className).not.toMatch(/border-[tb]-2/); }
    unmount();
    const col = render(<MatrixArrayFigure spec={matrixArray('col', 'X', matrix([[1], [2], [3]]), { caption: 'X, a column', altText: 'X' })} />);
    expect(col.container.querySelector('td[data-entry="1,1"]')!.getAttribute('data-bracket-corners')).toBe('lt rt');
    expect(col.container.querySelector('td[data-entry="3,1"]')!.getAttribute('data-bracket-corners')).toBe('lb rb');
    col.unmount();
  });
});

describe('c12.25 · D — granularity reconciliation (brief §20, §30)', () => {
  it('D1 · seven units, eight artifacts; DET-05 split stays: complementary II.2#04.a–d with distinct objectives and checks in each', () => {
    expect(ARTS).toHaveLength(8);
    expect(new Set(ARTS.flatMap((a) => a.canonicalUnitIds ?? [])).size).toBe(7);
    const [adj, inv] = [art(L.DET05A_ID), art(L.DET05B_ID)];
    const req = (a: AuthoredSection) => (a.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []);
    expect(req(adj).sort()).toEqual(['II.2#04.a', 'II.2#04.b']); expect(req(inv).sort()).toEqual(['II.2#04.c', 'II.2#04.d']);
    expect([...new Set([...req(adj), ...req(inv)])].sort()).toEqual(['II.2#04.a', 'II.2#04.b', 'II.2#04.c', 'II.2#04.d']);
    for (const a of [adj, inv]) expect(a.guidedPractice.length + a.independentPractice.length).toBeGreaterThanOrEqual(6);
    expect(adj.learningGoal).not.toEqual(inv.learningGoal);
    // continuity: the inverse lesson reuses adj Q from the adjoint lesson rather than re-teaching cofactor construction
    expect(inv.workedExamples.find((w) => w.id === 'det05b.we2')!.steps.map((s) => s.text).join(' ')).toMatch(/adj Q = .*\(previous artifact\)/);
    expect(studentText(inv)).not.toMatch(/Step 1: replace every entry by its cofactor/);
  });
  it('D2 · the granularity records keep C12-Q4 OPEN and state the validated direction only', () => {
    for (const g of L.GRANULARITY_DECISIONS_C132) expect(g.rationale.join(' ')).toMatch(/C12-Q4 stays OPEN/);
    out.granularity = {
      structure: { units: 7, artifacts: 8, det05: 'SPLIT_INTO_COMPLEMENTARY_ARTIFACTS (preserved)' },
      reviewed: ['DET-01/DET-02: conceptual vs long procedure; kept separate', 'DET-02/DET-04: procedure vs naming its parts; DET-04 recalls DET-02 in one sentence', 'DET-06/DET-07: classify (elimination allowed) vs solve (inverse method only); kept separate', 'DET-05: two artifacts with disjoint II.2#04 children; shared Q gives continuity without re-teaching'],
      limitation: 'Class 12 one-unit-to-multiple-artifact mapping is product-validated (MAT-04, DET-05); multiple-unit-to-one-artifact implementation has not been validated in the current authoring programme',
      c12Q4: 'OPEN',
    };
  });
});

describe('c12.25 · W — public-build marker contract survives no-break-space formatting (brief §38)', () => {
  const nb = (t: string) => t.replace(/\u00a0|\u202f/g, ' ');
  const frag = (t?: string) => (t && t.trim().length >= 24 ? t.trim().slice(0, 48) : null);
  it('W1 · every Chapter 4 marker is still found in its rendered (keepMathTogether) text once U+00A0 is normalized', () => {
    for (const a of ARTS) for (const m of [frag(a.learningGoal), frag(a.explanation[0]), frag(a.workedExamples[0]?.prompt), frag(a.summary)]) {
      if (!m) continue;
      const src = [a.learningGoal, a.explanation[0], a.workedExamples[0]?.prompt, a.summary].find((x) => x?.trim().startsWith(m))!;
      expect(nb(keepMathTogether(src)).includes(nb(m)), `${a.contentArtifactId}: ${m}`).toBe(true);
    }
  });
  it('W2 · control: a marker containing "3 × 3" is missed by raw matching of the rendered text but found after normalization', () => {
    const src = 'Every 3 × 3 determinant here is expanded along one row or one column.';
    const m = frag(src)!, shown = keepMathTogether(src);
    expect(shown.includes(m)).toBe(false);
    expect(nb(shown).includes(nb(m))).toBe(true);
    expect(fs.readFileSync(path.join(ROOT, 'tools/browser-qa/publicSafeAuthored.mjs'), 'utf8')).toMatch(/const nbsp = \(t\) => t\.replace/);
  });
});

describe('c12.25 · K — calculus stays planning-only (brief §31–§35)', () => {
  it('K1 · the refined handoff exists and is planning-only; no continuity, piecewise or expression model is implemented; no CTY artifact exists', () => {
    const doc = fs.readFileSync(path.join(ROOT, 'docs/CALCULUS_ARCHITECTURE_HANDOFF.md'), 'utf8');
    expect(doc).toMatch(/\*\*Planning only\.\*\* Nothing here is implemented/);
    expect(doc).toMatch(/OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT/);
    for (const st of ['EXACT_VALUE', 'EXACT_SYMBOLIC_VALUE', 'UNDEFINED', 'LIMIT_DOES_NOT_EXIST', 'INFINITE_LIMIT', 'UNSUPPORTED_REASONING', 'APPROXIMATE_OBSERVATION', 'REPRESENTATION_LIMIT']) expect(doc).toContain(st);
    // Lifecycle-aware (c12.26, checkpoint 134): OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT (C12-Q18) authorizes exactly
    // CTY-01..03 and their minimum infrastructure. Calculus files may now exist exactly as that record lists them, and
    // no CTY artifact may teach CTY-04..10.
    const seq = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8'));
    const pilot = (seq.learnAuthoringBatchAuthorizations as { record: string }[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT');
    const files = fs.readdirSync(path.join(ROOT, 'src/curriculum'));
    // Lifecycle-aware (c12.28, checkpoint 136): OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2 (C12-Q20) adds exactly CTY-04 and CTY-09
    // and their module; still no artifact teaches CTY-05..08 or CTY-10.
    const batch2 = (seq.learnAuthoringBatchAuthorizations as { record: string }[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2');
    expect(files.filter((f) => /continuity|piecewise|expression|calculus|cty/i.test(f)).sort()).toEqual(pilot ? ['calculusExpression.ts', 'class12ContinuitySections.ts', 'continuity.ts', 'continuityFigures.ts', ...(batch2 ? ['class12CalculusBatch2Sections.ts'] : [])].filter((f) => files.includes(f)).sort() : []);
    const ledger = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json'), 'utf8'));
    const cty = ledger.artifacts.flatMap((a: { canonicalUnitIds: string[] }) => a.canonicalUnitIds.filter((u) => u.startsWith('C12-CTY')));
    expect(cty.every((u: string) => pilot && (['C12-CTY-01', 'C12-CTY-02', 'C12-CTY-03'].includes(u) || (batch2 && ['C12-CTY-04', 'C12-CTY-09'].includes(u))))).toBe(true);
  });
});

describe('c12.25 · R — the new AI review (brief §17, §25)', () => {
  it('R1 · eight artifacts × twelve criteria, each criterion specific to its artifact (no sentence repeated across criteria)', () => {
    expect(AI_REVIEW_C1225.map((r) => r.contentArtifactId).sort()).toEqual(ARTS.map((a) => a.contentArtifactId).sort());
    for (const r of AI_REVIEW_C1225) {
      expect(Object.keys(r.criteria).sort()).toEqual([...C1225_CRITERIA].sort());
      const vals = Object.values(r.criteria);
      expect(new Set(vals).size, r.contentArtifactId).toBe(vals.length);
      for (const v of vals) expect(v.length, r.contentArtifactId).toBeGreaterThan(40);
    }
  });
  it('R2 · new findings are distinct from the c12.24 history (no double counting); the history is reconciled', () => {
    expect(new Set(AI_FINDINGS_C1225.map((f) => f.id)).size).toBe(AI_FINDINGS_C1225.length);
    expect(AI_FINDINGS_C1225.every((f) => f.id.startsWith('AIR25-'))).toBe(true);
    const old = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_DETERMINANTS_AI_REVIEW.c12_24.json'), 'utf8'));
    const oldIds = old.reviews.flatMap((r: { findings: { id: string }[] }) => r.findings.map((f) => f.id)).sort();
    expect(HISTORY_C1224.filter((h) => h.id.startsWith('AIR24')).map((h) => h.id).sort()).toEqual(oldIds);
    expect(old.notHumanReview).toBe(true);
  });
  it('R3 · emits the c12.25 review (AI review only; no review lifecycle transition)', () => {
    const counts = { MAJOR: 0, MINOR: 0, OBSERVATION: 0 } as Record<string, number>;
    for (const f of AI_FINDINGS_C1225) counts[f.severity] += 1;
    expect(counts).toEqual({ MAJOR: 0, MINOR: 6, OBSERVATION: 3 });
    for (const a of ARTS) expect((a as { reviewStatus?: string }).reviewStatus).toBe('authored_draft');
    if (EMIT) {
      const review = { generatedBy: 'v0840C1225Lessons R3 (checkpoint 133, c12.25)', notHumanReview: true,
        review: 'structured AI instructional review; every worked answer and check re-derived by hand and by independent oracles; screenshots inspected for figures; NOT human review; no HUMAN_REVIEWED, ADJUDICATED or PUBLISHED transition',
        criteria: C1225_CRITERIA, counts: { new: AI_FINDINGS_C1225.length, ...counts, corrected: AI_FINDINGS_C1225.length },
        historyC1224: HISTORY_C1224, reviews: AI_REVIEW_C1225, findings: AI_FINDINGS_C1225 };
      fs.writeFileSync(path.join(ROOT, 'class12-source/CLASS12_DETERMINANTS_AI_REVIEW.c12_25.json'), `${JSON.stringify(review, null, 1)}\n`);
      const dir = path.join(ROOT, 'qa-results/c12_25-determinants'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'OBLIGATION_NEGATIVE_CONTROLS.json'), `${JSON.stringify({ generatedBy: 'v0840C1225Lessons O2–O3', obligation: 'II.2#05',
        note: 'Structural checks establish completeness of evidence, not instructional quality. The REVIEW-ONLY control shows a defect only instructional review can find.',
        tsControls: out.tsControls, pythonControls: out.pythonControls }, null, 1)}\n`);
      fs.writeFileSync(path.join(dir, 'PREREQUISITE_RECONCILIATION.json'), `${JSON.stringify(out.prerequisites, null, 1)}\n`);
      fs.writeFileSync(path.join(dir, 'GRANULARITY_RECONCILIATION.json'), `${JSON.stringify(out.granularity, null, 1)}\n`);
      fs.writeFileSync(path.join(dir, 'MODEL_REPRESENTATION_CONTROLS.json'), `${JSON.stringify({ generatedBy: 'v0840C1225Lessons N0–N3', controls: out.modelControls }, null, 1)}\n`);
    }
  });
});
