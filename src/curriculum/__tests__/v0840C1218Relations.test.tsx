// v0.84.0-c12.18 checkpoint 126 — RELATIONS AND FUNCTIONS (Chapter 1): authorization,
// scope, lesson mathematics, representations, placement, coverage.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  CLASS12_AUTHORIZED_UNITS, CLASS12_C126_AUTHORIZATION, CLASS12_PILOT_AUTHORIZATION, isClass12Artifact,
} from '../class12Pilot';
import {
  C12_REL_SECTIONS, CH01_ORDER, CLASS12_AUTHORED_SECTIONS, REL01_EMPTY, REL01_LE, REL01_LE_SYM, REL01_P, REL01_P_CHAIN,
  REL01_Q, REL01_Q_CHAIN, REL01_Q_SYM, REL01_R, REL01_S, REL01_T, REL01_UNIVERSAL, REL01_V, REL01_W_ON_A, REL01_W_ON_B,
  REL02_A, REL02_M, REL02_N, REL02_PAR,
  FIG12_F1, FIG12_F2, FIG12_F3, FIG12_F4, REL03_LIN, REL03_SQ, REL03_SGN, REL03_FLOOR, REL04_DOUBLE, REL04_DOUBLE_ONTO,
  REL06_F4_INV, REL06_IDS, REL06_F3_INV, REL06_F1_INV, REL06_F3_REVERSED, REL06_AFF, REL06_AFF_INV, REL06_AFF_IDS, andList,
} from '../class12RelationsSections';
import { C12_PILOT_SECTIONS, REL05_ARTIFACT_ID } from '../class12PilotSections';
import {
  affineApply, affineIsBijectionOfR, checkFunction, checkSurjective, checkTransitive, classifyFunction, classifyRelation, distinctPairs,
  equivalenceClasses, formatAffine, isPartitionOf,
} from '../relationsFunctions';
import { q } from '../matrix';
import { type VisualSpec, validateVisual } from '../visualSpecification';
import { contractProblems, declaredFamilies } from '../representationContract';
import { allAuthoredSections } from '../authoredSections';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { LearnSectionView } from '../../features/learn/LearnSectionView';
import { learnContentFor } from '../../features/learn/learnSectionContent';
import { artifactText } from './helpers/class12PilotLedger';
import { AI_REVIEW_CRITERIA, type Criterion } from './helpers/class12PilotAiReview';
import { AI_REVIEW_C1218 } from './helpers/class12RelationsAiReview';
import { obligationStateOk } from './helpers/obligationLifecycle'; // c12.24 lifecycle

type J = Record<string, any>;
const ROOT = path.resolve(__dirname, '../../..');
const rd = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source', f), 'utf8'));
const SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json');
const REG = rd('CLASS12_POLICY_REGISTER.json');
const withPreview = <T,>(on: boolean, f: () => T): T => { __setAuthoredLearnPreviewForTests(on); try { return f(); } finally { __setAuthoredLearnPreviewForTests(null); } };
const byId = (id: string) => C12_REL_SECTIONS.find((s) => s.contentArtifactId === id)!;
const REL01A = 'ncert_lemh1_s1_2_relation_types_lesson';
const REL01B = 'ncert_lemh1_s1_2_relation_rules_lesson';
const REL02 = 'ncert_lemh1_s1_2_equivalence_lesson';
const text = (id: string) => artifactText(byId(id)).replace(/ /g, ' ');

describe('c12.18 · owner authorization and scope (brief §1, §19.1–2)', () => {
  it('A1 · the c126 record is exact, separate from the pilot record, and recorded in sequencing and policy with history', () => {
    const b = SEQ.learnAuthoringBatchAuthorizations[0];
    expect(b.record).toBe('OWNER_AUTHORIZED_CLASS_12_RELATIONS_AND_FUNCTIONS_COMPLETION');
    expect(b.authorizedUnits).toEqual([...CLASS12_C126_AUTHORIZATION.authorizedUnits]);
    expect(b.authorizedUnits).toEqual(['C12-REL-01', 'C12-REL-02', 'C12-REL-03', 'C12-REL-04', 'C12-REL-06']);
    expect(b.authorizedModules).toEqual([...CLASS12_C126_AUTHORIZATION.authorizedModules]);
    expect(b.history.map((h: J) => [h.checkpoint, h.status])).toEqual([['125', 'NOT_AUTHORIZED'], ['126', 'AUTHORIZED']]);
    expect(b.doesNotAuthorize).toEqual(expect.arrayContaining(['publication', 'deployment', 'calculus infrastructure', 'later matrix or vector operations']));
    // the pilot record is untouched; the effective scope is derived from both
    expect(SEQ.learnAuthoringPilotAuthorization.authorizedUnits).toEqual([...CLASS12_PILOT_AUTHORIZATION.authorizedUnits]);
    expect(SEQ.effectiveLearnAuthoring.authorizedUnits).toEqual([...CLASS12_AUTHORIZED_UNITS]);
    const q11 = (REG.questions as J[]).find((x) => x.id === 'C12-Q11')!;
    expect(q11.status).toBe('OWNER_DECISION_RECORDED');
    expect(q11.ownerDecision.authorizedUnits).toEqual([...CLASS12_C126_AUTHORIZATION.authorizedUnits]);
    expect(q11.history.map((h: J) => h.status)).toEqual(['NOT_AUTHORIZED', 'OWNER_DECISION_RECORDED']);
    expect((REG.questions as J[]).find((x) => x.id === 'C12-Q4')!.status).toBe('OPEN');
    expect(SEQ.class11Gate.stateAsRead).toBe('AWAITING_HUMAN_REVIEW');
  });

  it('A2 · the batch authors only its five units; nothing in Chapter 2 or beyond Chapter 1 is new; every artifact is a draft', () => {
    for (const a of C12_REL_SECTIONS) {
      expect(a.source.officialChapterId).toBe('ncert_lemh1_ch01');
      for (const u of a.canonicalUnitIds ?? ['(none)']) expect(CLASS12_C126_AUTHORIZATION.authorizedUnits as readonly string[], a.contentArtifactId).toContain(u);
      expect(a.reviewStatus).toBe('authored_draft');
    }
    const all = withPreview(true, () => allAuthoredSections().filter(isClass12Artifact));
    expect(all.map((a) => a.contentArtifactId).sort()).toEqual(CLASS12_AUTHORED_SECTIONS.map((a) => a.contentArtifactId).sort());
    // c12.20 (lifecycle-aware): Chapter 2 artifacts exist only for the later owner batch's units (C12-ITF-01…03)
    const ch2 = all.filter((a) => /lemh1_s2_|inverse_trig/i.test(a.contentArtifactId));
    for (const a of ch2) for (const u of a.canonicalUnitIds ?? ['(none)']) expect(u).toMatch(/^C12-ITF-0[123]$/);
    // c12.22 (lifecycle-aware): beyond Chapters 1–2, an artifact is a pilot artifact or teaches only C12-MAT-05..09 (checkpoint 130)
    expect(all.filter((a) => a.source.officialChapterId !== 'ncert_lemh1_ch01' && a.source.officialChapterId !== 'ncert_lemh1_ch02')
      .every((a) => C12_PILOT_SECTIONS.some((p) => p.contentArtifactId === a.contentArtifactId)
        // c12.24 (lifecycle-aware): or teaches only C12-DET-01..07 (checkpoint 132)
        // c12.26 (lifecycle-aware): or teaches only C12-CTY-01..03 (checkpoint 134, the calculus pilot)
        // c12.28 (lifecycle-aware): or only C12-CTY-04 / C12-CTY-09 (checkpoint 136, OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2)
        || (a.canonicalUnitIds ?? []).every((u) => /^C12-MAT-0[5-9]$/.test(u) || /^C12-DET-0[1-7]$/.test(u) || /^C12-CTY-0[1-3]$/.test(u) || /^C12-CTY-0[49]$/.test(u)))).toBe(true);
    for (const a of all) for (const u of a.canonicalUnitIds ?? []) expect(CLASS12_AUTHORIZED_UNITS).toContain(u);
  });
});

describe('c12.18 · REL-01 on a finite set: the lesson states what the model decides (brief §5)', () => {
  it('B1 · every relation the lesson classifies has the classification the lesson claims', () => {
    const expected: Array<[typeof REL01_R, Partial<Record<string, boolean>>]> = [
      [REL01_R, { reflexive: true, symmetric: false, transitive: true }],
      [REL01_S, { reflexive: false, symmetric: true, transitive: false }],
      [REL01_T, { reflexive: false, symmetric: false, transitive: false }],
      [REL01_V, { reflexive: false, symmetric: false, transitive: true }],
      [REL01_EMPTY, { empty: true, reflexive: false, symmetric: true, transitive: true }],
      [REL01_UNIVERSAL, { universal: true, reflexive: true, symmetric: true, transitive: true }],
      [REL01_W_ON_A, { reflexive: false, symmetric: true, transitive: true }],
      [REL01_W_ON_B, { reflexive: true, symmetric: true, transitive: true }],
    ];
    for (const [r, want] of expected) expect(classifyRelation(r), `${r.label} on ${r.source.label}`).toMatchObject(want);
    expect(REL01_UNIVERSAL.pairs).toHaveLength(9);
  });

  it('B2 · the prose carries the model’s counterexamples and its exhaustive chain count', () => {
    const t = text(REL01A);
    expect(t).toMatch(/\(1, 2\) is in R but \(2, 1\) is not/);
    expect(t).toMatch(/the chain \(1, 2\), \(2, 1\) needs \(1, 1\)/);
    const rChains = checkTransitive(REL01_R);
    expect(rChains.holds).toBe(true);
    expect(t).toContain(`R above has ${rChains.checked} chains`);
    expect(t).toMatch(/\{\(1, 1\)\} is reflexive on \{1\} but not on \{1, 2, 3\}/);
    expect(t).toMatch(/symmetric and transitive but not reflexive/);
    expect(t).toMatch(/every property is decided relative to that set/);
    // no classification is presented as exclusive of another
    expect(t).not.toMatch(/(cannot|can't) be both (reflexive|symmetric|transitive)/i);
  });

  it('B3 · ERR-03: no chapter preview is reproduced; the teacher note says so', () => {
    const a = byId(REL01A);
    expect(artifactText(a)).toMatch(/Do not reproduce the chapter preview/);
    // the textbook's opening preview names later topics; this lesson does not promise them
    expect(a.learningGoal).not.toMatch(/binary operation|in this chapter we will/i);
  });
});

describe('c12.18 · REL-01 on rule-given relations: proof versus counterexample (brief §5)', () => {
  it('C1 · every counterexample in the lesson is checked exactly in its rule', () => {
    const P = REL01_P.holds, L = REL01_LE.holds, Q = REL01_Q.holds;
    expect([P(...REL01_P_CHAIN.first), P(...REL01_P_CHAIN.second), P(...REL01_P_CHAIN.missing)]).toEqual([true, true, false]);
    expect([L(REL01_LE_SYM[0], REL01_LE_SYM[1]), L(REL01_LE_SYM[1], REL01_LE_SYM[0])]).toEqual([true, false]);
    expect([Q(REL01_Q_SYM[0], REL01_Q_SYM[1]), Q(REL01_Q_SYM[1], REL01_Q_SYM[0])]).toEqual([true, false]);
    expect([Q(...REL01_Q_CHAIN.first), Q(...REL01_Q_CHAIN.second), Q(...REL01_Q_CHAIN.missing)]).toEqual([true, true, false]);
  });

  it('C2 · the claimed properties have no counterexample in a finite window (consistency only: the PROOFS are the arguments in the lesson)', () => {
    const win = Array.from({ length: 21 }, (_, i) => i - 10);
    const all3 = (f: (a: number, b: number) => boolean) => ({
      reflexive: win.every((a) => f(a, a)),
      symmetric: win.every((a) => win.every((b) => !f(a, b) || f(b, a))),
      transitive: win.every((a) => win.every((b) => win.every((c) => !(f(a, b) && f(b, c)) || f(a, c)))),
    });
    expect(all3(REL01_P.holds)).toEqual({ reflexive: true, symmetric: true, transitive: false });
    expect(all3(REL01_LE.holds)).toEqual({ reflexive: true, symmetric: false, transitive: true });
    expect(all3(REL01_Q.holds)).toEqual({ reflexive: true, symmetric: false, transitive: false });
  });

  it('C3 · the lesson says that examples cannot prove a property on an infinite set, and every proof argues for arbitrary elements', () => {
    const t = text(REL01B);
    expect(t).toMatch(/Trying ten, or a thousand, particular numbers proves nothing/);
    expect(t).toMatch(/one specific counterexample is enough/);
    for (const w of byId(REL01B).workedExamples.filter((x) => /Show|Prove/.test(x.prompt))) {
      expect(JSON.stringify(w)).toMatch(/any (integer|real)|arbitrary/);
    }
  });
});

describe('c12.18 · REL-02 equivalence relations and classes (brief §5)', () => {
  it('D1 · M is an equivalence relation whose classes partition A; N and its "neighbourhoods" are refused', () => {
    expect(classifyRelation(REL02_M).equivalence).toBe(true);
    const c = equivalenceClasses(REL02_M);
    expect(c.ok && c.classes.map((k) => k.members)).toEqual([[1, 4, 7], [2, 5, 8], [3, 6, 9]]);
    expect(c.ok && isPartitionOf(c.classes.map((k) => k.members), REL02_A)).toBe(true);
    expect(equivalenceClasses(REL02_N)).toEqual({ ok: false, failing: ['transitive'] });
    expect(equivalenceClasses(REL02_PAR).ok && (equivalenceClasses(REL02_PAR) as J).classes.map((k: J) => k.members)).toEqual([[1, 3, 5], [2, 4, 6]]);
    const t = text(REL02);
    expect(t).toMatch(/\[1\] = \{1, 4, 7\}/);
    expect(t).toMatch(/they overlap without being equal/);
    expect(t).toMatch(/it has no equivalence classes/);
    expect(t).toMatch(/identical or share no element/);
  });

  it('D2 · classes on Z are described by rule, with negative numbers in the right class', () => {
    const t = text(REL02);
    // −5 = 3(−2) + 1 and −2 = 3(−1) + 1 leave remainder 1; −4 and −1 leave remainder 2
    expect(t).toMatch(/remainder 1 \{…, −5, −2, 1, 4, 7, …\}/);
    expect(t).toMatch(/remainder 2 \{…, −4, −1, 2, 5, …\}/);
    for (const [n, r] of [[-5, 1], [-2, 1], [-4, 2], [-1, 2]]) expect(((n % 3) + 3) % 3).toBe(r);
  });
});

describe('c12.18 · representations: model, renderer, product (brief §10)', () => {
  it('E1 · every new visual validates, and a figure that would show a failure the relation does not have is refused', () => {
    for (const a of C12_REL_SECTIONS) {
      for (const v of a.visuals as VisualSpec[]) expect(validateVisual(v), `${a.contentArtifactId} ${(v as J).id}`).toEqual([]);
      expect(contractProblems(a)).toEqual([]);
    }
    const fig = (byId(REL01A).visuals as J[])[0];
    expect(validateVisual({ ...fig, showFailure: 'reflexive' } as VisualSpec).join(' ')).toMatch(/is reflexive/);
    const part = (byId(REL02).visuals as J[])[0];
    expect(validateVisual({ ...part, relation: REL02_N } as VisualSpec).join(' ')).toMatch(/not an equivalence relation/);
    expect(declaredFamilies(byId(REL02))).toEqual(['diagram:equivalence-classes', 'diagram:relation']);
  });

  it('E2 · the renderer draws exactly the relation’s pairs and the model’s witness, and the partition’s classes', () => {
    const a = byId(REL01A);
    const { container, unmount } = withPreview(true, () => render(<LearnSectionView content={learnContentFor(a)} visualsById={a.visualsById} />));
    fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
    const figs = container.querySelectorAll('figure[data-visual-kind="relation_digraph"]');
    expect(figs.length).toBe(2);
    const edges = [...figs[0].querySelectorAll('[data-edge]')].map((e) => e.getAttribute('data-edge'));
    // R's four pairs plus the dashed missing reverse (2, 1)
    expect(edges.sort()).toEqual(['1,1', '1,2', '2,1', '2,2', '3,3']);
    expect(figs[0].textContent).toMatch(/\(1,\s2\) is in R but \(2,\s1\) is not/);
    unmount();
    const b = byId(REL02);
    const r2 = withPreview(true, () => render(<LearnSectionView content={learnContentFor(b)} visualsById={b.visualsById} />));
    fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
    const part = r2.container.querySelector('figure[data-visual-kind="equivalence_partition"]')!;
    expect([...part.querySelectorAll('[data-class]')].map((e) => e.textContent?.replace(/\s/g, ''))).toEqual(
      ['[1]·remainder1147', '[2]·remainder2258', '[3]·remainder0369']);
    expect(part.textContent).toMatch(/No two classes share an element/);
    r2.unmount();
  });

  it('E3 · REL-05 (responsive): the composition diagram has a stacked narrow layout and a side-by-side wide layout of the same arrows', () => {
    const a = CLASS12_AUTHORED_SECTIONS.find((s) => s.contentArtifactId === REL05_ARTIFACT_ID)!;
    const { container, unmount } = withPreview(true, () => render(<LearnSectionView content={learnContentFor(a)} visualsById={a.visualsById} />));
    fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
    const f = container.querySelector('figure[data-visual-kind="composition_diagram"]')!;
    const stacked = f.querySelector('[data-layout="stacked"]')!; const side = f.querySelector('[data-layout="side-by-side"]')!;
    expect(stacked.className).toMatch(/sm:hidden/);
    expect(side.className).toMatch(/hidden.*sm:block/);
    expect(stacked.querySelectorAll('line').length).toBe(side.querySelectorAll('line').length);
    // the stacked layout is drawn in a narrower coordinate system with larger type: smallest SVG font 13 units in 252
    const sizes = [...stacked.querySelectorAll('text')].map((t) => Number(t.getAttribute('font-size')));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
    expect(stacked.querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 252 296');
    unmount();
  });
});

describe('c12.18 · placement in Chapter 1 (brief §12)', () => {
  it('F1 · Chapter 1 lessons are in teaching order; prerequisites point backwards; REL-05 keeps its required-prerequisite role', () => {
    const ch1 = withPreview(true, () => allAuthoredSections().filter((s) => s.source.officialChapterId === 'ncert_lemh1_ch01').map((s) => s.contentArtifactId));
    expect(ch1).toEqual(CH01_ORDER.filter((id) => ch1.includes(id)));
    for (const a of C12_REL_SECTIONS) {
      for (const p of a.sequence.prerequisiteSectionIds) expect(CH01_ORDER.indexOf(p), `${a.contentArtifactId} → ${p}`).toBeLessThan(CH01_ORDER.indexOf(a.contentArtifactId));
    }
    expect(byId(REL01B).sequence.prerequisiteSectionIds).toEqual([REL01A]);
    expect(byId(REL02).sequence.prerequisiteSectionIds).toEqual([REL01A]);
    expect((CLASS12_AUTHORED_SECTIONS.find((s) => s.contentArtifactId === REL05_ARTIFACT_ID) as J).canonicalRole).toBe('REQUIRED_PREREQUISITE');
  });
});

// ===========================================================================
// Stage C — C12-REL-03, C12-REL-04, C12-REL-06.
// ===========================================================================
const REL03 = 'ncert_lemh1_s1_3_one_one_lesson';
const REL04 = 'ncert_lemh1_s1_3_onto_bijective_lesson';
const REL06 = 'ncert_lemh1_s1_4_f2_invertible_lesson';

describe('c12.18 · REL-03 one-one: Fig 1.2, real functions, ERR-10 (brief §6)', () => {
  it('G1 · the four maps carry exactly the inventoried labels of Fig 1.2, and their one-one verdicts are the model’s', () => {
    const inv = rd('CLASS12_VISUAL_INVENTORY.json');
    const fig = (inv.figures ?? inv.records ?? inv.visuals ?? []).find((x: J) => x.figure === 'Fig 1.2') ?? JSON.stringify(inv).includes('Fig 1.2');
    expect(fig).toBeTruthy();
    expect(FIG12_F1.pairs.map((p) => p.coordinates.join('→'))).toEqual(['1→a', '2→b', '3→d', '4→c']);
    expect(FIG12_F2.pairs.map((p) => p.coordinates.join('→'))).toEqual(['1→b', '2→b', '3→c', '4→d']);
    expect(FIG12_F3.pairs.map((p) => p.coordinates.join('→'))).toEqual(['1→a', '2→a', '3→b', '4→c']);
    expect(FIG12_F4.pairs.map((p) => p.coordinates.join('→'))).toEqual(['1→b', '2→c', '3→a', '4→d']);
    expect([FIG12_F1, FIG12_F2, FIG12_F3, FIG12_F4].map((f) => classifyFunction(f))).toEqual([
      { injective: true, surjective: false, bijective: false },
      { injective: false, surjective: false, bijective: false },
      { injective: false, surjective: true, bijective: false },
      { injective: true, surjective: true, bijective: true },
    ]);
  });

  it('G2 · the renderer draws every arrow of each map and marks exactly the model’s shared-image witness', () => {
    const a = byId(REL03);
    const { container, unmount } = withPreview(true, () => render(<LearnSectionView content={learnContentFor(a)} visualsById={a.visualsById} />));
    fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
    const figs = [...container.querySelectorAll('figure[data-visual-kind="function_mapping"]')];
    expect(figs.length).toBe(4);
    expect(container.querySelectorAll('div[data-visual-kind="real_function_graph"] svg').length).toBe(1); // the shared Visual wrapper carries the kind
    const f2 = figs[1];
    const arrows = [...f2.querySelectorAll('[data-arrow]')];
    expect(arrows.map((x) => x.getAttribute('data-arrow'))).toEqual(['1,b', '2,b', '3,c', '4,d']);
    const thick = arrows.filter((x) => Number(x.getAttribute('stroke-width')) > 2).map((x) => x.getAttribute('data-arrow'));
    expect(thick).toEqual(['1,b', '2,b']);
    expect(f2.textContent).toMatch(/Not one-one: 1 and 2 both go to b/);
    expect(figs[0].textContent).toMatch(/One-one: no two elements of X₁ share an image/);
    unmount();
  });

  it('G3 · real-function claims are exact: 3x − 5 is a bijection of R by algebra; x² collides at ±2; ERR-10: sgn is −1 for x < 0', () => {
    expect(affineIsBijectionOfR(REL03_LIN)).toBe(true);
    expect([REL03_SQ.evaluate(-2), REL03_SQ.evaluate(2)]).toEqual([4, 4]);
    expect([REL03_SGN.evaluate(-7), REL03_SGN.evaluate(0), REL03_SGN.evaluate(5)]).toEqual([-1, 0, 1]);
    expect([REL03_FLOOR.evaluate(1.2), REL03_FLOOR.evaluate(1.7)]).toEqual([1, 1]);
    const t = text(REL03);
    expect(t).toContain('−1 for x < 0');
    expect(t).not.toMatch(/-1 for x < 0/); // a true minus sign, not a hyphen
    // ERR-10: never described as a printed error, and the digital rendering is not reused
    expect(t).not.toMatch(/printed error|misprint|erratum|digital rendering/i);
  });

  it('G4 · sampling is not proof; the horizontal-line idea is presented as the definition on a graph, not a separate test', () => {
    const t = text(REL03);
    expect(t).toMatch(/Checking a few values never proves one-one on an infinite domain/);
    expect(t).toMatch(/This is the definition read off a picture, not a separate test/);
    expect(t).toMatch(/depends on its domain/);
  });
});

describe('c12.18 · REL-04 onto and bijective (brief §6)', () => {
  it('H1 · onto is decided against the declared codomain; one rule, two codomains, two verdicts', () => {
    expect(checkSurjective(REL04_DOUBLE)).toEqual({ holds: false, witness: { missed: [8] }, checked: 4 });
    expect(checkSurjective(REL04_DOUBLE_ONTO).holds).toBe(true);
    const t = text(REL04);
    expect(t).toMatch(/With codomain Y = \{2, 4, 6, 8\} it is not onto, because 8 is never reached; with codomain Y′ = \{2, 4, 6\} it is onto/);
    expect(t).toMatch(/Never decide onto from the formula alone/);
    expect(t).toMatch(/n = y\/2, which is not a natural number when y = 3/);
  });

  it('H2 · all four combinations appear, each with a finite map and a real function, and the classification agrees with the model', () => {
    const t = text(REL04);
    expect(t).toMatch(/f₄ is both; f₁ is one-one but not onto; f₃ is onto but not one-one; f₂ is neither/);
    expect(t).toMatch(/3x − 5 from R to R is both; 2n from N to N is one-one but not onto; x² from R to \[0, ∞\) is onto but not one-one; x² from R to R is neither/);
    const we1 = byId(REL04).workedExamples[0].answer;
    expect(we1).toBe('Bijective: f₄. One-one only: f₁. Onto only: f₃. Neither: f₂.');
    expect(text(REL04)).toContain('−1 for x < 0'); // ERR-10 applies here too
  });
});

describe('c12.18 · REL-06 invertible functions (brief §6)', () => {
  it('I1 · an inverse is built only for a bijection, and both identities hold, each on its own set', () => {
    expect(REL06_F4_INV && distinctPairs(REL06_F4_INV).map((p) => p.coordinates.join('→'))).toEqual(['b→1', 'c→2', 'a→3', 'd→4']);
    expect(REL06_IDS).toEqual({ onX: true, onY: true });
    expect(REL06_F3_INV).toEqual({ ok: false, reason: 'NOT_INJECTIVE', inputs: [1, 2], image: 'a' });
    expect(REL06_F1_INV).toEqual({ ok: false, reason: 'NOT_SURJECTIVE', missed: ['e', 'f'] });
    expect(checkFunction(REL06_F3_REVERSED).isFunction).toBe(false);
    expect(REL06_AFF_IDS).toEqual({ left: true, right: true });
    expect(formatAffine(REL06_AFF_INV!, 'y')).toBe('(1/4)y − 3/4');
  });

  it('I2 · f⁻¹ is distinguished from 1/f, the reverse relation and the reversed procedure; the inverse depends on the chosen domain', () => {
    const t = text(REL06);
    expect(affineApply(REL06_AFF_INV!, q(11))).toEqual(q(2));
    expect(affineApply(REL06_AFF, q(11))).toEqual(q(47));
    expect(t).toMatch(/f⁻¹\(11\) = 2, because f\(2\) = 11, while 1\/f\(11\) = 1\/47/);
    expect(t).toMatch(/the reverse relation, but it is a function only for a bijection/);
    expect(t).toMatch(/That procedure finds the RULE; the inverse function is f⁻¹ itself, with domain Y/);
    expect(t).toMatch(/inverse y ↦ √y/);
    expect(t).toMatch(/y ↦ −√y, a different function/);
    expect(t).toMatch(/for one fixed function, though, the inverse is unique/);
  });

  it('I3 · REL-06 is a required prerequisite, placed after REL-04 and REL-05, reusing the composition family; no inverse trigonometry', () => {
    const a = byId(REL06) as J;
    expect(a.canonicalRole).toBe('REQUIRED_PREREQUISITE');
    expect(a.sequence.prerequisiteSectionIds).toEqual([REL04, REL05_ARTIFACT_ID]);
    expect(CH01_ORDER.indexOf(REL06)).toBeGreaterThan(CH01_ORDER.indexOf(REL05_ARTIFACT_ID));
    expect((a.visuals as J[]).map((v) => v.type)).toContain('composition_diagram');
    for (const v of a.visuals as VisualSpec[]) expect(validateVisual(v)).toEqual([]);
    const t = text(REL06);
    expect(t).not.toMatch(/sin⁻¹|cos⁻¹|tan⁻¹|arcsin|principal value/);
    expect(a.sequence.mustNotIntroduce.map((x: J) => x.concept)).toContain('Inverse trigonometric functions');
    // not presented as summative content, nor as optional
    expect(t).toMatch(/required prerequisite/);
    expect(t).not.toMatch(/\boptional\b/i);
  });
});

describe('c12.18 · coverage and lifecycle (brief §17)', () => {
  it('K1 · Chapter 1 is 6/6; 11 authored-draft units; 75 uncovered; artifacts derived; 4 obligations open; nothing reviewed or published', () => {
    const cov = rd('CLASS12_LEARN_COVERAGE.json');
    const led = rd('CLASS12_PILOT_ARTIFACT_LEDGER.json');
    const ch1 = (rd('CLASS12_DECOMPOSITION.json').records as J[]).filter((u) => u.chapter === 1).map((u) => u.unitId);
    expect(ch1.sort()).toEqual(['C12-REL-01', 'C12-REL-02', 'C12-REL-03', 'C12-REL-04', 'C12-REL-05', 'C12-REL-06']);
    const authored = new Set((led.units as J[]).filter((u) => u.materiallyAuthored).map((u) => u.unitId));
    expect(ch1.every((u) => authored.has(u))).toBe(true);
    // c12.20 (lifecycle-aware): 11 units at c12.18, plus each later-batch unit that is materially authored
    // c12.22: the Chapter 3 completion units (C12-MAT-05..09) are later-batch units too
    // c12.24: and the Chapter 4 completion units (C12-DET-01..07, checkpoint 132)
    // c12.26 (lifecycle-aware): and the calculus pilot units (C12-CTY-01..03, checkpoint 134)
    // c12.28 (lifecycle-aware): and the calculus batch 2 units (C12-CTY-04, C12-CTY-09, checkpoint 136)
    const later = (led.units as J[]).filter((u) => u.materiallyAuthored && (/^C12-ITF-/.test(u.unitId) || /^C12-MAT-0[5-9]$/.test(u.unitId) || /^C12-DET-0[1-7]$/.test(u.unitId) || /^C12-CTY-0[1-49]$/.test(u.unitId))).length;
    expect([cov.canonicalUnits, cov.materiallyAuthoredUnits, cov.remainingUncoveredUnits]).toEqual([86, 11 + later, 75 - later]);
    expect(cov.distinctArtifacts).toBe(CLASS12_AUTHORED_SECTIONS.length);
    expect(rd('CLASS12_AUTHORING_QUEUE.json').stateCounts).toEqual({ AUTHORED_DRAFT: 11 + later, NOT_STARTED: 75 - later });
    const ob = rd('CLASS12_AUTHORING_OBLIGATIONS.json').obligations as J[];
    expect(ob.length).toBe(4);
    // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
    expect(ob.every((o) => obligationStateOk(o as never))).toBe(true);
    for (const o of ob) for (const u of o.assignedUnits ?? []) expect(CLASS12_C126_AUTHORIZATION.authorizedUnits as readonly string[]).not.toContain(u);
    expect(cov.humanReviewLifecycle).toEqual({ sent: 0, reviewed: 0, adjudicated: 0 });
    expect(cov.publication).toEqual({ published: 0, deployed: false });
    for (const a of CLASS12_AUTHORED_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
  });
});

// ---------------------------------------------------------------------------
// brief §14 — structured AI instructional review (AI, not human; no lifecycle change)
// PRAGATI_EMIT_C12=1 writes the ledger (tools/class12/regenerate.sh).
const AI_REVIEW_FILE = 'CLASS12_RELATIONS_AI_REVIEW.c12_18.json';
const buildAiReviewLedger = () => ({
  checkpoint: 126, version: 'c12.18', reviewKind: 'AI_INSTRUCTIONAL_REVIEW', reviewer: 'Claude (AI), automated',
  notHumanReview: 'This is an AI review. It sets no lifecycle state: human review, adjudication and publication are 0 for every Class 12 artifact.',
  criteria: AI_REVIEW_CRITERIA,
  artifacts: AI_REVIEW_C1218.map((r) => ({ ...r, findingCounts: { MAJOR: r.findings.filter((f) => f.severity === 'MAJOR').length, MINOR: r.findings.filter((f) => f.severity === 'MINOR').length, OBSERVATION: r.findings.filter((f) => f.severity === 'OBSERVATION').length } })),
  totals: {
    artifacts: AI_REVIEW_C1218.length,
    objectives: AI_REVIEW_C1218.reduce((n, r) => n + r.objectives.length, 0),
    findings: AI_REVIEW_C1218.reduce((n, r) => n + r.findings.length, 0),
    corrected: AI_REVIEW_C1218.flatMap((r) => r.findings).filter((f) => f.correction.status === 'CORRECTED').length,
    openObservations: AI_REVIEW_C1218.flatMap((r) => r.findings).filter((f) => f.correction.status === 'OPEN').length,
  },
});
const serialiseLedger = (d: unknown) => `${JSON.stringify(d, null, 1)}\n`;
if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE), serialiseLedger(buildAiReviewLedger()));

describe('c12.18 · AI instructional review (brief §14)', () => {
  const OBJ: Criterion[] = ['sourceAlignment', 'mathematicalCorrectness', 'conceptualExplanation', 'workedExamples', 'studentCheckQuality', 'answerFeedbackCorrectness'];
  const ART = AI_REVIEW_CRITERIA.filter((c) => !OBJ.includes(c));
  const all = [...C12_REL_SECTIONS, ...C12_PILOT_SECTIONS];
  const find = (id: string) => all.find((s) => s.contentArtifactId === id)!;

  it('R1 · reviews the six new artifacts and the changed REL-05 artifact, every mapped objective, every criterion', () => {
    expect(AI_REVIEW_C1218.map((r) => r.contentArtifactId).sort()).toEqual([...C12_REL_SECTIONS.map((s) => s.contentArtifactId), REL05_ARTIFACT_ID].sort());
    for (const r of AI_REVIEW_C1218) {
      const a = find(r.contentArtifactId);
      expect(r.units).toEqual(a.canonicalUnitIds);
      expect(r.objectives.map((o) => o.objective)).toEqual((a.objectivesTaught ?? []).map((o) => o.objective));
      for (const o of r.objectives) for (const c of OBJ) expect(o.criteria[c], `${r.contentArtifactId} / ${o.objective} / ${c}`).toBeTruthy();
      for (const c of ART) expect(r.artifactCriteria[c], `${r.contentArtifactId} / ${c}`).toBeTruthy();
    }
  });

  it('R2 · every evidence pointer exists and every quotation is in the artifact text', () => {
    for (const r of AI_REVIEW_C1218) {
      const a = find(r.contentArtifactId);
      const t = artifactText(a);
      const checkIds = new Set([...a.guidedPractice, ...a.independentPractice, ...a.reasoningApplication].map((x) => x.id));
      const weIds = new Set(a.workedExamples.map((w) => w.id));
      const visIds = new Set((a.visuals as unknown as Array<{ id: string }>).map((v) => v.id));
      for (const j of [...r.objectives.flatMap((o) => Object.values(o.criteria)), ...Object.values(r.artifactCriteria)]) {
        for (const i of j!.evidence.explanation ?? []) expect(i, r.contentArtifactId).toBeLessThan(a.explanation.length);
        for (const id of j!.evidence.workedExamples ?? []) expect(weIds.has(id), `${r.contentArtifactId} ${id}`).toBe(true);
        for (const id of j!.evidence.checks ?? []) expect(checkIds.has(id), `${r.contentArtifactId} ${id}`).toBe(true);
        for (const id of j!.evidence.visuals ?? []) expect(visIds.has(id), `${r.contentArtifactId} ${id}`).toBe(true);
        for (const qt of j!.evidence.quote ?? []) expect(t, `${r.contentArtifactId} quote`).toContain(qt);
      }
    }
  });

  it('R3 · no material finding is open; status before follows the worst finding; every artifact ends ACCEPTABLE', () => {
    const findings = AI_REVIEW_C1218.flatMap((r) => r.findings);
    expect(findings.filter((f) => f.severity !== 'OBSERVATION' && f.correction.status === 'OPEN')).toEqual([]);
    for (const f of findings.filter((x) => x.correction.status === 'OPEN')) expect(f.correction.change.length).toBeGreaterThan(40);
    expect(new Set(findings.map((f) => f.id)).size).toBe(findings.length);
    for (const r of AI_REVIEW_C1218) {
      const sev = new Set(r.findings.map((f) => f.severity));
      const expected = sev.has('MAJOR') ? 'AI_REVIEW_MAJOR_EDITS_REQUIRED' : sev.has('MINOR') ? 'AI_REVIEW_MINOR_EDITS_REQUIRED' : 'AI_REVIEW_ACCEPTABLE';
      expect([r.contentArtifactId, r.statusBefore]).toEqual([r.contentArtifactId, expected]);
      expect(r.statusAfter).toBe('AI_REVIEW_ACCEPTABLE');
    }
  });

  it('R4 · the ledger on disk equals a fresh computation, is marked AI-only, and changes no lifecycle state', () => {
    expect(fs.readFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE), 'utf8')).toBe(serialiseLedger(buildAiReviewLedger()));
    const l = rd(AI_REVIEW_FILE);
    expect(l.reviewKind).toBe('AI_INSTRUCTIONAL_REVIEW');
    expect(JSON.stringify(l)).not.toMatch(/HUMAN_REVIEWED|ADJUDICATED"|"PUBLISHED"|"C12-Q/);
    for (const a of CLASS12_AUTHORED_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
  });

  it('R5 · the corrections hold: English lists, true minus signs, no colour words in alt text, the drawn-line claim, the perpendicular case', () => {
    expect(andList(['a'])).toBe('a');
    expect(andList(['a', 'b'])).toBe('a and b');
    expect(andList(['a', 'b', 'c'])).toBe('a, b and c');
    const t01 = artifactText(byId(REL01A));
    expect(t01).not.toMatch(/\b(is|are) (reflexive|symmetric|transitive), (reflexive|symmetric|transitive)[.;:]/);
    expect(t01).toMatch(/reflexive and transitive/);
    const t01b = artifactText(byId(REL01B));
    expect(t01b).not.toMatch(/\(-?\d+,[ \u00a0]-\d+\)/);
    expect(t01b).toMatch(/\(3,[ \u00a0]\u22122\)/);
    expect(t01b).toMatch(/parallel \(or are the same line\)/);
    expect(t01b).toMatch(/parallel to L₃ or is the same line/);
    const t04 = artifactText(byId('ncert_lemh1_s1_3_onto_bijective_lesson'));
    expect(t04).toContain('f₂ misses a, e and f');
    expect(t04).not.toMatch(/misses [a-f], [a-f], [a-f]/);
    const t03 = artifactText(byId('ncert_lemh1_s1_3_one_one_lesson'));
    expect(t03).not.toMatch(/drawn on the graph|graph of x² below/);
    for (const a of C12_REL_SECTIONS) for (const v of a.visuals as unknown as Array<{ altText?: string }>) expect(v.altText ?? '', a.contentArtifactId).not.toMatch(/\b(red|green|blue|orange|purple|grey|gray)\b/i);
    expect(artifactText(byId(REL02))).not.toMatch(/Classes are only defined/);
    expect(artifactText(byId('ncert_lemh1_s1_4_f2_invertible_lesson'))).not.toMatch(/reversed in reverse order/);
    // no alt text or caption lists three or more items with commas only
    for (const a of C12_REL_SECTIONS) for (const v of a.visuals as unknown as Array<{ id: string; caption?: string; altText?: string }>) {
      for (const t of [v.caption ?? '', v.altText ?? ''].map((x) => x.replace(/\{[^}]*\}/g, '{…}'))) expect(t, v.id).not.toMatch(/\b[a-f], [a-f], [a-f]\b(?!,| and)/);
    }
    expect(artifactText(byId('ncert_lemh1_s1_3_one_one_lesson'))).toMatch(/the images a, b, d and c are all different/);
    // each digraph caption names the relation it draws
    for (const v of byId(REL01A).visuals as unknown as Array<{ id: string; caption: string }>) {
      const name = v.id === 'rel01_fig_r' ? 'R' : 'S';
      expect(v.caption, v.id).toMatch(new RegExp(`\\b${name}\\b`));
      expect(v.caption, v.id).not.toMatch(new RegExp(`\\b${name === 'R' ? 'S' : 'R'}\\b`));
    }
    // the mapping figure's own verdict text (found in the 390 px screenshots)
    const a4 = byId('ncert_lemh1_s1_3_onto_bijective_lesson');
    const { container, unmount } = withPreview(true, () => render(<LearnSectionView content={learnContentFor(a4)} visualsById={a4.visualsById} />));
    fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
    const verdicts = [...container.querySelectorAll('[data-mapping-verdict]')].map((x) => x.textContent ?? '');
    expect(verdicts.join(' | ')).toMatch(/Not onto: e and f in the codomain/);
    expect(verdicts.join(' | ')).toMatch(/Not onto: a, e and f in the codomain/);
    expect(verdicts.join(' | ')).not.toMatch(/Not onto: [a-z], [a-z] in/);
    expect(container.textContent).toMatch(/sends 1 to a, 2 to b, 3 to d and 4 to c\./);
    unmount();
  });
});

// brief §13 — exact-number consolidation is PLANNED, not implemented.
describe('c12.18 · exact-number consolidation proposal (brief §13)', () => {
  // c12.19 (checkpoint 127), lifecycle-aware: c12.18 pinned "nothing migrated" and the defect on the live code.
  // After the owner's exact-core authorization the proposal carries a status note, the core exists, the
  // c12.18 results reproduce on the verbatim legacy fixture, and the live matrix arithmetic is exact.
  it('S1 · the proposal covers every required topic; its observed failures reproduce on the c12.18 code; c12.19 implemented only the authorized steps', async () => {
    const doc = fs.readFileSync(path.join(ROOT, 'docs/EXACT_NUMBER_CONSOLIDATION_PROPOSAL.md'), 'utf8');
    expect(doc).toMatch(/\*\*Status: PROPOSAL ONLY\.\*\* Nothing here is implemented/); // the c12.18 text, kept as history
    expect(doc).toMatch(/c12\.19 \(checkpoint 127\) status note/);
    for (const topic of ['Representation', 'Sign', 'Zero denominator', '−0', 'Safe-integer range and overflow', 'Equality', 'Radical', 'Incompatible assumptions', 'shared-module boundary', 'BigInt', 'Risks', 'regression requirements', 'Migration plan']) expect(doc, topic).toContain(topic);
    expect(fs.existsSync(path.join(ROOT, 'src/curriculum/exactRational.ts'))).toBe(true);
    const { rational } = await import('../coordinateGeometry');
    const Legacy = await import('./fixtures/legacyMatrixC1218');
    const { qMul } = await import('../matrix');
    const P = 2 ** 30;
    expect(Legacy.qMul(Legacy.q(P + 1, P), Legacy.q(P + 3, P + 1))).toEqual({ num: 1073741828, den: 1073741825 });
    expect(qMul(q(P + 1, P), q(P + 3, P + 1))).toEqual({ num: 1073741827, den: 1073741824 });
    expect(doc).toContain('1073741828/1073741825');
    // c12.20 (checkpoint 128), lifecycle-aware: coordinateGeometry was migrated to the core. −0 is now 0/1;
    // a decimal input keeps its legacy (approximate) result, so the documented 0.1/0.3 value is unchanged.
    expect(Object.is(rational(0, -5).num, -0)).toBe(false);
    expect(rational(0.1, 0.3)).toEqual({ num: 3602879701896397, den: 10808639105689190 });
  });
});

describe('c12.18 · REL-05 fingerprint reconciliation (brief §4)', () => {
  it('T1 · REL-05 keeps its id; its digest differs from c12.17 only by no-break spaces in one caption', async () => {
    const { contentDigest } = await import('./helpers/class12PilotLedger');
    const { createHash } = await import('node:crypto');
    const rec = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/inspection/CLASS12_REL05_FINGERPRINT_RECONCILIATION.c12_18.json'), 'utf8'));
    const a = C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === REL05_ARTIFACT_ID)!;
    expect(rec.artifact).toBe(REL05_ARTIFACT_ID);
    expect(contentDigest(a)).toBe(rec.c12_18.contentDigest);
    const stable = (v: unknown): unknown => Array.isArray(v) ? v.map(stable) : v && typeof v === 'object'
      ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])])) : v;
    const norm = createHash('sha256').update(JSON.stringify(stable(a)).replace(/ /g, ' ')).digest('hex');
    expect(norm).toBe(rec.c12_17.digestWithNoBreakSpacesAsSpaces);
    expect(rec.reconciled).toBe(true);
  });
});
