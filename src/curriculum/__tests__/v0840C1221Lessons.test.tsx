// v0.84.0-c12.21 checkpoint 129: Chapter 2 instructional hardening (brief §11–§13, §19–§20, §26).
// Expected answers are typed here from hand derivation (the comment beside each gives it); the lessons
// interpolate values from inverseTrig.ts, so this is an independent check, not the code checking itself.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLASS12_INVERSE_TRIG_SECTIONS, ITF01_ID, ITF02_ID, ITF03_ID, GRANULARITY_DECISIONS_C128 } from '../class12InverseTrigSections';
import { CLASS12_MATRICES_SECTIONS } from '../class12MatricesSections';
import { CLASS12_DETERMINANTS_SECTIONS } from '../class12DeterminantsSections'; // c12.24 lifecycle
import { CLASS12_CONTINUITY_SECTIONS } from '../class12ContinuitySections'; // c12.26 lifecycle
import { CLASS12_CALCULUS_BATCH2_SECTIONS } from '../class12CalculusBatch2Sections'; // c12.28 lifecycle
import { CLASS12_C129_AUTHORIZATION } from '../class12Pilot';
import { artifactText } from './helpers/class12PilotLedger';
import { AI_REVIEW_C1221, C1221_CRITERIA } from './helpers/class12InverseTrigAiReviewC1221';

type Jx = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ROOT = path.resolve(__dirname, '../../..');
const rd = (f: string): Jx => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source', f), 'utf8'));
const byId = (id: string) => CLASS12_INVERSE_TRIG_SECTIONS.find((s) => s.contentArtifactId === id)!;
const t = (id: string) => artifactText(byId(id)) + '\n' + byId(id).teacher.teachingNotes.join('\n');
const answers = (id: string) => Object.fromEntries([...byId(id).guidedPractice, ...byId(id).independentPractice].map((c) => [c.id, c.answer]));

export const AI_REVIEW_FILE_C1221 = 'CLASS12_INVERSE_TRIG_AI_REVIEW.c12_21.json';
const buildLedger = () => ({
  checkpoint: 129, version: 'c12.21', reviewKind: 'AI_INSTRUCTIONAL_REVIEW', reviewer: 'Claude (AI), automated',
  notHumanReview: 'This is an AI review. It sets no lifecycle state: human review, adjudication and publication are 0 for every Class 12 artifact.',
  history: {
    previous: 'CLASS12_INVERSE_TRIG_AI_REVIEW.c12_20.json',
    previousFindings: 'c12.20: 8 MINOR findings, all corrected (Stage B 6: ITF-01 4, ITF-02 2; Stage C 2: ITF-03). Not recounted here.',
  },
  criteria: C1221_CRITERIA,
  artifacts: AI_REVIEW_C1221.map((r) => ({ ...r, findingCounts: { MAJOR: r.findings.filter((f) => f.severity === 'MAJOR').length, MINOR: r.findings.filter((f) => f.severity === 'MINOR').length, OBSERVATION: r.findings.filter((f) => f.severity === 'OBSERVATION').length } })),
  totals: {
    artifacts: AI_REVIEW_C1221.length,
    findings: AI_REVIEW_C1221.reduce((n, r) => n + r.findings.length, 0),
    corrected: AI_REVIEW_C1221.flatMap((r) => r.findings).filter((f) => f.correction.status === 'CORRECTED').length,
    open: AI_REVIEW_C1221.flatMap((r) => r.findings).filter((f) => f.correction.status === 'OPEN').length,
  },
});
const serialise = (d: unknown) => `${JSON.stringify(d, null, 1)}\n`;
if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1221), serialise(buildLedger()));

describe('c12.21 · L — Chapter 2 lessons, hardened', () => {
  it('L1 · every ITF-02 and ITF-03 check answer equals its hand derivation', () => {
    expect(answers(ITF02_ID)).toEqual({
      'itf02.g1': 'π/3',                 // sin(π/3) = √3/2
      'itf02.g2': 'π',                   // cos π = −1, π ∈ [0, π]
      'itf02.g3': '−π/4',                // tan(3π/4 − π) = tan(−π/4)
      'itf02.i1': '2π/3',                // cos(2π/3) = −1/2
      'itf02.i2': '−π/6',                // sin(−π/6) = −1/2
      'itf02.i3': '3π/4',                // cot(3π/4) = −1
      'itf02.i4': '3π/4',                // π/4 + 2π/3 − π/6 = 9π/12
      'itf02.i5': 'π/6',                 // −7π/6 + 2π = 5π/6; π − 5π/6 = π/6
      'itf02.i6': 'The first is not; the second is.',
      'itf02.i7': '1/3',                 // 1/3 ∈ [−1, 1]
      'itf02.i8': 'It is not defined.',  // tan(π/2) undefined
      'itf02.i9': 'θ = 7π/6 or θ = 11π/6; sin⁻¹(−1/2) = −π/6.', // π + π/6, 2π − π/6
      'itf02.i10': '−π/6',               // sin(7π/6) = −1/2
    });
    expect(answers(ITF03_ID)).toMatchObject({
      'itf03.g1': '(1, π/4)', 'itf03.g3': 'At (0, π/2).', 'itf03.i3': '(−1, −π/2), a filled dot: yes.',
    });
  });

  it('L2 · ITF-01 states the domain/range swap and ERR-56 in context; ITF-02 separates principal values from equations', () => {
    expect(t(ITF01_ID)).toContain('The domain and the range swap places');
    expect(t(ITF01_ID)).toMatch(/§2\.2 lists \[−3π\/2, −π\/2\] and \[π\/2, 3π\/2\] as other, non-principal branches/);
    expect(t(ITF01_ID)).toContain('never present it as the principal branch');
    expect(t(ITF01_ID)).not.toContain('[−3π/2, π/2]');
    expect(t(ITF02_ID)).toContain('Finding a principal value is not the same as solving an equation');
    expect(t(ITF02_ID)).toContain('θ = π/6 + 2nπ and θ = 5π/6 + 2nπ');
    expect(t(ITF02_ID)).toContain('[0, π] for cos⁻¹ and (0, π) for cot⁻¹');
    // conditional identities are never stated unconditionally (a claim in quotation marks, given to be refuted, is allowed)
    expect(t(ITF02_ID)).not.toMatch(/(?<!")sin⁻¹\(sin θ\) = θ(?! only)(?=[.,;])/);
    expect(t(ITF02_ID)).toContain('"sin⁻¹(sin θ) = θ, because inverse and function cancel." When is this true?');
  });

  it('L3 · ITF-03 keeps the unit objective to sin⁻¹, cos⁻¹, tan⁻¹ and says why the other three figures are present', () => {
    const objs = (byId(ITF03_ID).objectivesTaught ?? []).map((o) => o.objective);
    expect(objs[1]).toBe('Read the domain, range, endpoints and asymptotes of sin⁻¹, cos⁻¹ and tan⁻¹ from their graphs, and of cosec⁻¹, sec⁻¹ and cot⁻¹ from the required figures');
    expect(t(ITF03_ID)).toMatch(/Scope: the unit objective concerns the graphs of sin⁻¹, cos⁻¹ and tan⁻¹/);
    const dec = rd('CLASS12_DECOMPOSITION.json');
    expect((dec.records as Jx[]).find((u) => u.unitId === 'C12-ITF-03')!.mathematicalObjects).toBe('graphs of sin⁻¹, cos⁻¹, tan⁻¹');
  });

  it('L4 · granularity: three artifacts, one per unit, distinct actions; no explanation paragraph is repeated across them', () => {
    expect(CLASS12_INVERSE_TRIG_SECTIONS.map((a) => [a.contentArtifactId, a.canonicalUnitIds])).toEqual([
      [ITF01_ID, ['C12-ITF-01']], [ITF02_ID, ['C12-ITF-02']], [ITF03_ID, ['C12-ITF-03']]]);
    const paras = CLASS12_INVERSE_TRIG_SECTIONS.flatMap((a) => a.explanation.map((e) => e.replace(/ /g, ' ')));
    expect(new Set(paras).size).toBe(paras.length);
    // ITF-02 and ITF-03 recall ITF-01 as a prerequisite rather than re-teaching it
    expect(byId(ITF02_ID).sequence.prerequisiteSectionIds).toEqual([ITF01_ID]);
    expect(byId(ITF03_ID).sequence.prerequisiteSectionIds).toEqual([ITF01_ID]);
    expect(GRANULARITY_DECISIONS_C128.map((d) => d.decision)).toEqual(['SEPARATE_ARTIFACTS', 'ONE_UNIT_ONE_ARTIFACT']);
    expect(rd('CLASS12_POLICY_REGISTER.json').questions.find((q: Jx) => q.id === 'C12-Q4').status).toBe('OPEN');
  });

  it('L5 · lifecycle: 86 units, 14 drafts, 16 artifacts, 72 NOT_STARTED, 4 obligations open, nothing reviewed by a human or published; the c129 record authorizes no unit', () => {
    const cov = rd('CLASS12_LEARN_COVERAGE.json');
    // lifecycle-aware (c12.22): the c12.21 state was 14 drafts / 16 artifacts; the checkpoint 130 Matrices
    // module may add drafts. The c12.21 figures plus exactly what that module authors must hold.
    // c12.24: and the checkpoint 132 Determinants module may add drafts the same way
    // c12.26: and the checkpoint 134 calculus pilot (CTY-01..03) the same way
    // c12.28 (lifecycle-aware): and the checkpoint 136 calculus batch 2 (CTY-04, CTY-09) the same way
    const later = [...CLASS12_MATRICES_SECTIONS, ...CLASS12_DETERMINANTS_SECTIONS, ...CLASS12_CONTINUITY_SECTIONS, ...CLASS12_CALCULUS_BATCH2_SECTIONS];
    const matUnits = new Set(later.flatMap((a) => a.canonicalUnitIds ?? [])).size;
    const matArtifacts = later.length;
    expect([cov.canonicalUnits, cov.materiallyAuthoredUnits, cov.remainingUncoveredUnits, cov.distinctArtifacts]).toEqual([86, 14 + matUnits, 72 - matUnits, 16 + matArtifacts]);
    expect(rd('CLASS12_AUTHORING_QUEUE.json').stateCounts).toEqual({ AUTHORED_DRAFT: 14 + matUnits, NOT_STARTED: 72 - matUnits });
    // c12.24: only II.2#05 (the DET-06 obligation) can leave OPEN, and only through checkpoint 132
    const ob = rd('CLASS12_AUTHORING_OBLIGATIONS.json').obligations as Jx[];
    const disposed = ob.filter((o) => o.status !== 'OPEN_AUTHORING_OBLIGATION');
    expect(disposed.every((o) => o.requirementId === 'II.2#05')).toBe(true);
    expect(ob.filter((o) => o.status === 'OPEN_AUTHORING_OBLIGATION')).toHaveLength(4 - disposed.length);
    expect(cov.humanReviewLifecycle).toEqual({ sent: 0, reviewed: 0, adjudicated: 0 });
    expect(cov.publication).toEqual({ published: 0, deployed: false });
    const seq = rd('CLASS12_SEQUENCING_EXCEPTION.json');
    const h = (seq.hardeningAuthorizations as Jx[]).find((x) => x.record === CLASS12_C129_AUTHORIZATION.record)!;
    expect(h.authorizedUnits).toEqual([]);
    expect(h.history.map((x: Jx) => [x.checkpoint, x.status])).toEqual([['128', 'NOT_AUTHORIZED'], ['129', 'AUTHORIZED']]);
    // 14 at c12.21; 19 once the checkpoint 130 record (exactly MAT-05..MAT-09) exists
    const c130 = (seq.learnAuthoringBatchAuthorizations as Jx[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION');
    // c12.24 (lifecycle-aware): 26 once the checkpoint 132 record (exactly DET-01..DET-07) also exists
    const c132 = (seq.learnAuthoringBatchAuthorizations as Jx[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION');
    // c12.26 (lifecycle-aware): 29 once the checkpoint 134 record (exactly CTY-01..CTY-03) also exists
    const c134 = (seq.learnAuthoringBatchAuthorizations as Jx[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT');
    // c12.28 (lifecycle-aware): 31 once the checkpoint 136 record (exactly CTY-04 and CTY-09) also exists
    const c136 = (seq.learnAuthoringBatchAuthorizations as Jx[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2');
    expect(seq.effectiveLearnAuthoring.authorizedUnits).toHaveLength(c136 ? 31 : c134 ? 29 : c132 ? 26 : c130 ? 19 : 14);
    for (const a of CLASS12_INVERSE_TRIG_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
  });
});

describe('c12.21 · R — focused AI review (brief §19)', () => {
  it('R1 · covers the three artifacts and every criterion; evidence pointers and quotations exist', () => {
    expect(AI_REVIEW_C1221.map((r) => r.contentArtifactId)).toEqual([ITF01_ID, ITF02_ID, ITF03_ID]);
    for (const r of AI_REVIEW_C1221) {
      const a = byId(r.contentArtifactId);
      expect(r.units).toEqual(a.canonicalUnitIds);
      const text = artifactText(a);
      const checkIds = new Set([...a.guidedPractice, ...a.independentPractice, ...a.reasoningApplication].map((x) => x.id));
      const weIds = new Set(a.workedExamples.map((w) => w.id));
      const visIds = new Set((a.visuals as unknown as Array<{ id: string }>).map((v) => v.id));
      for (const c of C1221_CRITERIA) {
        const j = r.criteria[c];
        expect(j, `${r.contentArtifactId} ${c}`).toBeTruthy();
        for (const i of j.evidence.explanation ?? []) expect(i).toBeLessThan(a.explanation.length);
        for (const id of j.evidence.workedExamples ?? []) expect(weIds.has(id), id).toBe(true);
        for (const id of j.evidence.checks ?? []) expect(checkIds.has(id), id).toBe(true);
        for (const id of j.evidence.visuals ?? []) expect(visIds.has(id), id).toBe(true);
        for (const q of j.evidence.quote ?? []) expect(text, q).toContain(q);
      }
      expect(r.remainingLimitations.length).toBeGreaterThan(0);
    }
  });

  it('R2 · no material finding open; status follows the worst finding; c12.20 history kept and not double-counted', () => {
    const all = AI_REVIEW_C1221.flatMap((r) => r.findings);
    expect(all.filter((f) => f.severity !== 'OBSERVATION' && f.correction.status === 'OPEN')).toEqual([]);
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
    for (const r of AI_REVIEW_C1221) {
      const sev = new Set(r.findings.map((f) => f.severity));
      expect(r.statusBefore).toBe(sev.has('MAJOR') ? 'AI_REVIEW_MAJOR_EDITS_REQUIRED' : sev.has('MINOR') ? 'AI_REVIEW_MINOR_EDITS_REQUIRED' : 'AI_REVIEW_ACCEPTABLE');
      expect(r.statusAfter).toBe('AI_REVIEW_ACCEPTABLE');
    }
    const prev = rd('CLASS12_INVERSE_TRIG_AI_REVIEW.c12_20.json');
    expect(prev.totals).toMatchObject({ artifacts: 3, findings: 8, corrected: 8 });
    const prevIds = new Set((prev.artifacts as Jx[]).flatMap((a) => a.findings.map((f: Jx) => f.id)));
    for (const f of all) expect(prevIds.has(f.id), f.id).toBe(false);
    // the Stage B record counted 6 of the 8: ITF-01 (4) and ITF-02 (2)
    const stageB = (prev.artifacts as Jx[]).filter((a) => a.contentArtifactId !== ITF03_ID).reduce((n, a) => n + a.findings.length, 0);
    expect(stageB).toBe(6);
  });

  it('R3 · the ledger on disk equals a fresh computation and changes no lifecycle state', () => {
    expect(fs.readFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1221), 'utf8')).toBe(serialise(buildLedger()));
    expect(fs.readFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1221), 'utf8')).not.toMatch(/HUMAN_REVIEWED|ADJUDICATED"|"PUBLISHED"|"C12-Q/);
  });
});
