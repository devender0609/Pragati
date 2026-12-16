// v0.84.0-c12.20 checkpoint 128: INVERSE TRIGONOMETRIC FUNCTIONS (Chapter 2), lessons ITF-01 and ITF-02.
// Every expected value is hand-derived from the unit circle and the NCERT branch table (comments give the
// derivation). The lessons interpolate values from inverseTrig.ts, so these tests check the lesson against
// an independent oracle, not against itself.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CLASS12_AUTHORIZED_UNITS, CLASS12_C128_AUTHORIZATION } from '../class12Pilot';
import {
  C12_ITF_STAGE_B, C12_ITF_SAFEGUARDS, CH02, CLASS12_INVERSE_TRIG_SECTIONS, ITF01_ID, ITF02_ID, ITF_TABLE,
  SINE_BRANCHES_CHECKED, SINE_NOT_BRANCHES,
} from '../class12InverseTrigSections';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import { sineIsOneOneOn } from '../inverseTrig';
import { piMultiple } from '../angleMeasure';
import { type VisualSpec, validateVisual } from '../visualSpecification';
import { contractProblems, declaredFamilies } from '../representationContract';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { LearnSectionView } from '../../features/learn/LearnSectionView';
import { learnContentFor } from '../../features/learn/learnSectionContent';
import { artifactText } from './helpers/class12PilotLedger';

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ROOT = path.resolve(__dirname, '../../..');
const rd = (f: string): J => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source', f), 'utf8'));
const withPreview = <T,>(on: boolean, f: () => T): T => { __setAuthoredLearnPreviewForTests(on); try { return f(); } finally { __setAuthoredLearnPreviewForTests(null); } };
const byId = (id: string) => CLASS12_INVERSE_TRIG_SECTIONS.find((s) => s.contentArtifactId === id)!;
const text = (id: string) => artifactText(byId(id));
const allText = () => CLASS12_INVERSE_TRIG_SECTIONS.map((a) => artifactText(a)).join('\n');
const INV = (f: string) => `${f}⁻¹`;

describe('c12.20 · W — authorization, scope and lifecycle (brief §1, §23, §25)', () => {
  it('W1 · the c128 record is recorded with history; only C12-ITF units are authored in Chapter 2; every artifact is a draft', () => {
    const seq = rd('CLASS12_SEQUENCING_EXCEPTION.json');
    const b = (seq.learnAuthoringBatchAuthorizations as J[]).find((x) => x.record === CLASS12_C128_AUTHORIZATION.record)!;
    expect(b.authorizedUnits).toEqual(['C12-ITF-01', 'C12-ITF-02', 'C12-ITF-03']);
    expect(b.history.map((h: J) => [h.checkpoint, h.status])).toEqual([['127', 'NOT_AUTHORIZED'], ['128', 'AUTHORIZED']]);
    const reg = rd('CLASS12_POLICY_REGISTER.json');
    expect(JSON.stringify(reg)).toContain('OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY');
    for (const a of CLASS12_INVERSE_TRIG_SECTIONS) {
      expect(a.source.officialChapterId).toBe(CH02);
      expect(a.reviewStatus).toBe('authored_draft');
      for (const u of a.canonicalUnitIds ?? []) { expect(u).toMatch(/^C12-ITF-0[123]$/); expect(CLASS12_AUTHORIZED_UNITS).toContain(u); }
    }
    // Chapter 2 sits after Chapter 1 in the Class 12 set, in teaching order
    const ids = CLASS12_AUTHORED_SECTIONS.map((s) => s.contentArtifactId);
    expect(ids.indexOf(ITF01_ID)).toBeGreaterThan(ids.indexOf('ncert_lemh1_s1_4_f2_invertible_lesson'));
    expect(ids.indexOf(ITF02_ID)).toBe(ids.indexOf(ITF01_ID) + 1);
    expect(byId(ITF01_ID).sequence.prerequisiteSectionIds).toEqual(['ncert_lemh1_s1_4_f2_invertible_lesson']);
    expect(byId(ITF02_ID).sequence.prerequisiteSectionIds).toEqual([ITF01_ID]);
  });

  it('W2 · no generated placeholder, NaN, Infinity, undefined value or failed check reaches the text', () => {
    // the word "undefined" is used in prose (tan is undefined at ±π/2); a leaked JS value would read "= undefined" or "(undefined"
    expect(allText()).not.toMatch(/\[CHECK FAILED\]|NaN|Infinity|\bnull\b|object Object|= undefined|\(undefined|undefined\)/);
  });
});

describe('c12.20 · X — ITF-01 domains and ranges (brief §10–§12)', () => {
  it('X1 · the table shows the six NCERT rows exactly, and validates', () => {
    expect(ITF_TABLE.rows.map((r) => [r.notation, r.domain, r.range])).toEqual([
      [INV('sin'), '[−1, 1]', '[−π/2, π/2]'], [INV('cos'), '[−1, 1]', '[0, π]'],
      [INV('cosec'), 'R − (−1, 1)', '[−π/2, π/2] − {0}'], [INV('sec'), 'R − (−1, 1)', '[0, π] − {π/2}'],
      [INV('tan'), 'R', '(−π/2, π/2)'], [INV('cot'), 'R', '(0, π)'],
    ]);
    expect(validateVisual(ITF_TABLE as unknown as VisualSpec)).toEqual([]);
    const tampered = { ...ITF_TABLE, rows: ITF_TABLE.rows.map((r) => (r.name === 'tan' ? { ...r, range: '[−π/2, π/2]' } : r)) };
    expect(validateVisual(tampered as unknown as VisualSpec)).toEqual([`the ${INV('tan')} row differs from the branch table`]);
    for (const a of C12_ITF_STAGE_B) expect(contractProblems(a), a.contentArtifactId).toEqual([]);
    for (const a of C12_ITF_STAGE_B) expect(declaredFamilies(a)).toEqual(['table:inverse-branches']);
  });

  it('X2 · every listed sine branch is one-one and onto [−1, 1]; the non-examples, and the ERR-56 rendered interval, are not', () => {
    expect(SINE_BRANCHES_CHECKED.map((b) => [b.interval, b.oneOne, b.onto, b.principal])).toEqual([
      ['[−3π/2, −π/2]', true, true, false], ['[−π/2, π/2]', true, true, true], ['[π/2, 3π/2]', true, true, false]]);
    expect(SINE_NOT_BRANCHES.map((b) => [b.interval, b.oneOne])).toEqual([['[−π, π]', false], ['[0, π]', false]]);
    // ERR-56: the source file renders [−3π/2, π/2]; sin(−3π/2) = sin(π/2) = 1, so it is not a branch
    expect(sineIsOneOneOn(piMultiple(-3, 2), piMultiple(1, 2))).toBe(false);
    // the digital rendering is never reproduced in student text
    expect(allText()).not.toContain('[−3π/2, π/2]');
    expect(text(ITF01_ID)).toContain('[−3π/2, −π/2]');
  });

  it('X3 · ERR-11: the secant/cosecant domain is R − (−1, 1); the two-point form appears only where it is named as wrong', () => {
    const a = byId(ITF01_ID);
    expect(text(ITF01_ID)).toContain('R − (−1, 1)');
    const twoPoint = 'R − {−1, 1}';
    const where = [...a.explanation, ...a.reasoningApplication.flatMap((r) => [r.prompt, r.expectedReasoning]),
      ...(a.misconceptionGuidance ?? []).flatMap((m) => [m.misconception, m.feedback])].map((t) => t.replace(/\u00a0/g, ' ')).filter((t) => t.includes(twoPoint));
    expect(where.length).toBeGreaterThan(0);
    for (const t of where) expect(t, t).toMatch(/not R − \{−1, 1\}|R − \{−1, 1\} would|Writing the domain of sec⁻¹ as R − \{−1, 1\}/);
    expect(allText()).not.toMatch(/R\s*[–-]\s*\{\s*[–-]1,\s*1\s*\}/); // the printed en-dash form, never
  });

  it('X4 · inverse versus reciprocal; domain versus undefined; ERR-03 preview not reproduced', () => {
    const t = text(ITF01_ID);
    expect(t).toContain(`${INV('sin')} x is not (sin x)⁻¹`);
    expect(t).toMatch(/\(sin x\)⁻¹ means 1\/sin x, which is cosec x/);
    expect(t).toContain(`${INV('sin')}(1/2) = π/6`); // sin(π/6) = 1/2, π/6 ∈ [−π/2, π/2]
    expect(t).toContain(`${INV('sin')} 2 is not defined`);
    expect(t).toContain(`${INV('sec')}(1/2) is not defined`);
    expect(t).toContain(`${INV('cot')} 0 = π/2`); // cot(π/2) = 0
    expect(t).toContain(`${INV('sec')} 1 = 0`);
    expect(byId(ITF01_ID).teacher.teachingNotes.join(' ')).toMatch(/§2\.1 chapter preview.*ERR-03/);
  });
});

describe('c12.20 · Y — ITF-02 principal values (brief §13–§16)', () => {
  // Hand-derived oracle: (expression, value, derivation)
  const ORACLE: Array<[string, string]> = [
    [`${INV('sin')}(1/2) = π/6`, 'sin(π/6) = 1/2'],
    [`${INV('sin')}(−1/2) = −π/6`, 'sin(−π/6) = −1/2, −π/6 ∈ [−π/2, π/2]'],
    [`${INV('cos')}(−1/2) = 2π/3`, 'cos(2π/3) = −1/2, 2π/3 ∈ [0, π]'],
    [`${INV('tan')}(−1) = −π/4`, 'tan(−π/4) = −1'],
    [`${INV('cot')}(−1) = 3π/4`, 'cot(3π/4) = −1, 3π/4 ∈ (0, π)'],
    [`${INV('sec')}(−2) = 2π/3`, 'cos(2π/3) = −1/2'],
    [`${INV('cosec')}(−2) = −π/6`, 'sin(−π/6) = −1/2'],
    [`${INV('sin')}(sin 3π/5) = 2π/5`, 'sin(3π/5) = sin(π − 3π/5)'],
    [`${INV('sin')}(sin(−7π/6)) = π/6`, '−7π/6 + 2π = 5π/6, π − 5π/6 = π/6'],
    [`${INV('cos')}(cos 7π/6) = ${INV('cos')}(cos 5π/6) = 5π/6`, '2π − 7π/6 = 5π/6'],
  ];
  it('Y1 · every principal value stated in the lesson equals the hand-derived value', () => {
    const t = text(ITF02_ID);
    for (const [claim] of ORACLE) expect(t, claim).toContain(claim);
    const a = byId(ITF02_ID);
    const ans = Object.fromEntries([...a.guidedPractice, ...a.independentPractice].map((c) => [c.id, c.answer]));
    expect(ans).toMatchObject({
      'itf02.g1': 'π/3', 'itf02.g2': 'π', 'itf02.g3': '−π/4', 'itf02.i1': '2π/3', 'itf02.i2': '−π/6', 'itf02.i3': '3π/4',
      // π/4 + 2π/3 − π/6 = (3 + 8 − 2)π/12 = 9π/12
      'itf02.i4': '3π/4', 'itf02.i5': 'π/6', 'itf02.i7': '1/3', 'itf02.i8': 'It is not defined.',
    });
    const we = Object.fromEntries(a.workedExamples.map((w) => [w.id, w.answer]));
    expect(we['itf02.we2']).toContain('= 5π/6'); // cos(5π/6) = −√3/2
    expect(we['itf02.we3']).toContain('= 2π/3'); // cot(2π/3) = −1/√3
    expect(we['itf02.we4']).toContain('= 2π/5');
  });

  it('Y2 · cancellation is never taught without its condition', () => {
    const a = byId(ITF02_ID);
    const t = text(ITF02_ID);
    expect(t).toContain(`sin(${INV('sin')} x) = x for every x in [−1, 1]`);
    expect(t).toContain(`${INV('sin')}(sin θ) = θ only when θ lies in [−π/2, π/2]`);
    // every sentence stating a cancellation carries a condition (in, only, needs, when)
    const sentences = [...a.explanation, a.summary, ...a.reasoningApplication.map((r) => r.expectedReasoning)]
      .flatMap((p) => p.split(/(?<=\.)\s/)).filter((s) => /sin⁻¹\(sin θ\) = θ|sin\(sin⁻¹ x\) = x/.test(s));
    expect(sentences.length).toBeGreaterThan(2);
    for (const s of sentences) expect(s, s).toMatch(/only|needs|for every x in|holds for every x in|when/);
    expect(t).toContain('3π/5'); expect(t).toContain('not 3π/5');
  });

  it('Y3 · "not defined" and "not a special angle" are kept apart; asymptotic points are undefined', () => {
    const t = text(ITF02_ID);
    expect(t).toContain(`${INV('sin')}(1/3) is defined`);
    expect(t).toContain(`${INV('sin')} 2 is not defined`);
    expect(t).toContain(`${INV('tan')}(tan π/2) is not defined`);
    expect(t).toMatch(/cot⁻¹ x is not tan⁻¹\(1\/x\)|Computing cot⁻¹ x as tan⁻¹\(1\/x\)/);
  });

  it('Y4 · optional §2.3/F2 properties and calculus are not taught; ERR-12 stale reference not reproduced', () => {
    const t = allText();
    expect(t).not.toMatch(/sin⁻¹\(−x\) = −sin⁻¹|tan⁻¹ x \+ cot⁻¹ x|sin⁻¹ x \+ cos⁻¹ x|2 ?tan⁻¹|derivative|d\/dx|∫/);
    expect(t).not.toMatch(/Exercises 16 to 18/);
    expect(byId(ITF02_ID).teacher.teachingNotes.join(' ')).toMatch(/10 to 15.*ERR-12/);
  });
});

describe('c12.20 · Z — safeguards and product rendering (brief §12, §22, §26)', () => {
  it('Z1 · every mandatory check of ITF-01 and ITF-02 is consumed with evidence present in the artifact', () => {
    const dec = rd('CLASS12_DECOMPOSITION.json');
    for (const uid of ['C12-ITF-01', 'C12-ITF-02']) {
      const u = (dec.records as J[]).find((r) => r.unitId === uid)!;
      for (const c of u.authoringReadiness.mandatoryChecks as J[]) {
        const s = C12_ITF_SAFEGUARDS.find((x) => x.unitId === uid && x.type === c.type && x.ref === c.ref);
        expect(s, `${uid} ${c.type} ${c.ref}`).toBeTruthy();
        const a = byId(s!.artifactId);
        if (s!.appliedAs === 'TEXT') expect(artifactText(a) + a.teacher.teachingNotes.join(' '), `${uid} ${c.ref}`).toContain(s!.evidence);
        if (s!.appliedAs === 'VISUAL') expect((a.visuals as unknown as J[]).map((v) => v.id)).toContain(s!.evidence);
      }
    }
  });

  it('Z2 · the renderer shows the full table: six rows, header cells, inverse superscripts, π, brackets and the removed interval', () => {
    for (const id of [ITF01_ID, ITF02_ID]) {
      const a = byId(id);
      const { container, unmount } = withPreview(true, () => render(<LearnSectionView content={learnContentFor(a)} visualsById={a.visualsById} />));
      fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
      const fig = container.querySelector('figure[data-visual-kind="inverse_branch_table"]')!;
      expect(fig, id).toBeTruthy();
      const rows = [...fig.querySelectorAll('tbody tr')];
      expect(rows.map((r) => r.getAttribute('data-row'))).toEqual(['sin', 'cos', 'cosec', 'sec', 'tan', 'cot']);
      expect(rows.map((r) => [...r.querySelectorAll('th,td')].map((c) => c.textContent))).toEqual(
        ITF_TABLE.rows.map((r) => [r.notation, r.domain, r.range]));
      expect(fig.querySelectorAll('th[scope=col]').length).toBe(3);
      expect(fig.getAttribute('aria-label')!.length).toBeGreaterThan(200);
      expect(fig.textContent).toMatch(/⁻¹/); expect(fig.textContent).toMatch(/π/); expect(fig.textContent).toContain('R − (−1, 1)');
      unmount();
    }
  });
});

// ---------------------------------------------------------------------------
// brief §25: structured AI instructional review (AI, not human; no lifecycle change).
// PRAGATI_EMIT_C12=1 writes the ledger (tools/class12/regenerate.sh).
import { AI_REVIEW_CRITERIA, type Criterion } from './helpers/class12PilotAiReview';
import { AI_REVIEW_C1220 } from './helpers/class12InverseTrigAiReview';

export const AI_REVIEW_FILE_C1220 = 'CLASS12_INVERSE_TRIG_AI_REVIEW.c12_20.json';
const buildAiReviewLedgerC1220 = () => ({
  checkpoint: 128, version: 'c12.20', reviewKind: 'AI_INSTRUCTIONAL_REVIEW', reviewer: 'Claude (AI), automated',
  notHumanReview: 'This is an AI review. It sets no lifecycle state: human review, adjudication and publication are 0 for every Class 12 artifact.',
  criteria: AI_REVIEW_CRITERIA,
  artifacts: AI_REVIEW_C1220.map((r) => ({ ...r, findingCounts: { MAJOR: r.findings.filter((f) => f.severity === 'MAJOR').length, MINOR: r.findings.filter((f) => f.severity === 'MINOR').length, OBSERVATION: r.findings.filter((f) => f.severity === 'OBSERVATION').length } })),
  totals: {
    artifacts: AI_REVIEW_C1220.length,
    objectives: AI_REVIEW_C1220.reduce((n, r) => n + r.objectives.length, 0),
    findings: AI_REVIEW_C1220.reduce((n, r) => n + r.findings.length, 0),
    corrected: AI_REVIEW_C1220.flatMap((r) => r.findings).filter((f) => f.correction.status === 'CORRECTED').length,
    openObservations: AI_REVIEW_C1220.flatMap((r) => r.findings).filter((f) => f.correction.status === 'OPEN').length,
  },
});
const serialiseLedger = (d: unknown) => `${JSON.stringify(d, null, 1)}\n`;
if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1220), serialiseLedger(buildAiReviewLedgerC1220()));

describe('c12.20 · R — AI instructional review (brief §25)', () => {
  const OBJ: Criterion[] = ['sourceAlignment', 'mathematicalCorrectness', 'conceptualExplanation', 'workedExamples', 'studentCheckQuality', 'answerFeedbackCorrectness'];
  const ART = AI_REVIEW_CRITERIA.filter((c) => !OBJ.includes(c));
  const find = (id: string) => CLASS12_INVERSE_TRIG_SECTIONS.find((s) => s.contentArtifactId === id)!;

  it('R1 · reviews every Chapter 2 artifact, every mapped objective, every criterion', () => {
    expect(AI_REVIEW_C1220.map((r) => r.contentArtifactId).sort()).toEqual(CLASS12_INVERSE_TRIG_SECTIONS.map((s) => s.contentArtifactId).sort());
    for (const r of AI_REVIEW_C1220) {
      const a = find(r.contentArtifactId);
      expect(r.units).toEqual(a.canonicalUnitIds);
      // c12.21 (lifecycle-aware): the c12.20 review is history; one objective was reworded at c12.21 (AIR21-ITF03-1)
      const RENAMED_C1221: Record<string, string> = {
        'Read the domain, range, endpoints and asymptotes of sin⁻¹, cos⁻¹ and tan⁻¹ from their graphs, and of cosec⁻¹, sec⁻¹ and cot⁻¹ from the required figures':
          'Read the domain, range, endpoints and asymptotes of each inverse trigonometric function from its graph',
      };
      expect(r.objectives.map((o) => o.objective)).toEqual((a.objectivesTaught ?? []).map((o) => RENAMED_C1221[o.objective] ?? o.objective));
      for (const o of r.objectives) for (const c of OBJ) expect(o.criteria[c], `${r.contentArtifactId} / ${o.objective} / ${c}`).toBeTruthy();
      for (const c of ART) expect(r.artifactCriteria[c], `${r.contentArtifactId} / ${c}`).toBeTruthy();
    }
    // the ledger counts the unit only once every objective has an explanation, a worked example and a check
    const led = rd('CLASS12_PILOT_ARTIFACT_LEDGER.json');
    for (const u of ['C12-ITF-01', 'C12-ITF-02']) expect((led.units as J[]).find((x) => x.unitId === u)!.materiallyAuthored, u).toBe(true);
  });

  it('R2 · every evidence pointer exists and every quotation is in the artifact text', () => {
    for (const r of AI_REVIEW_C1220) {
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
        for (const qt of j!.evidence.quote ?? []) expect(t, `${r.contentArtifactId} quote ${qt}`).toContain(qt);
      }
    }
  });

  it('R3 · no material finding is open; status before follows the worst finding; every artifact ends ACCEPTABLE', () => {
    const findings = AI_REVIEW_C1220.flatMap((r) => r.findings);
    expect(findings.filter((f) => f.severity !== 'OBSERVATION' && f.correction.status === 'OPEN')).toEqual([]);
    expect(new Set(findings.map((f) => f.id)).size).toBe(findings.length);
    for (const r of AI_REVIEW_C1220) {
      const sev = new Set(r.findings.map((f) => f.severity));
      const expected = sev.has('MAJOR') ? 'AI_REVIEW_MAJOR_EDITS_REQUIRED' : sev.has('MINOR') ? 'AI_REVIEW_MINOR_EDITS_REQUIRED' : 'AI_REVIEW_ACCEPTABLE';
      expect([r.contentArtifactId, r.statusBefore]).toEqual([r.contentArtifactId, expected]);
      expect(r.statusAfter).toBe('AI_REVIEW_ACCEPTABLE');
    }
  });

  it('R4 · the ledger on disk equals a fresh computation, is marked AI-only, and changes no lifecycle state', () => {
    expect(fs.readFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1220), 'utf8')).toBe(serialiseLedger(buildAiReviewLedgerC1220()));
    const l = rd(AI_REVIEW_FILE_C1220);
    expect(l.reviewKind).toBe('AI_INSTRUCTIONAL_REVIEW');
    expect(JSON.stringify(l)).not.toMatch(/HUMAN_REVIEWED|ADJUDICATED"|"PUBLISHED"|"C12-Q/);
    for (const a of CLASS12_INVERSE_TRIG_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
  });

  it('R5 · the corrections hold', () => {
    const t1 = text(ITF01_ID), t2 = text(ITF02_ID);
    expect(t1).not.toContain('An interval that is too long does not work');
    expect(t1).toContain('sin rises and then falls on it');
    expect(t1).not.toContain('radian');
    expect(t1).not.toMatch(/\? No:/);
    expect(t2).not.toMatch(/second quadrant, never|between π\/2 and π\./);
    expect(t2).toContain('greater than π/2 and at most π');
    expect(t2).not.toMatch(/acute angle/);
  });
});
