// v0.84.0-c12.23 checkpoint 131 — Stage B: Chapter 3 instructional hardening (brief §17–§22, §26, §32–§33).
// Expected answers are typed from hand derivation (comment beside each); the lessons interpolate values from the
// model, so this is an independent check.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as C from '../class12MatricesSections';
import { C12_PILOT_SECTIONS } from '../class12PilotSections';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import { CLASS12_C131_AUTHORIZATION } from '../class12Pilot';
import { artifactText, contentDigest } from './helpers/class12PilotLedger';
import { AI_REVIEW_C1223, C1223_CRITERIA, C1223_SUPERSEDED_QUOTES } from './helpers/class12MatricesAiReviewC1223';

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ROOT = path.resolve(__dirname, '../../..');
const rd = (f: string): J => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const byId = (id: string) => C.CLASS12_MATRICES_SECTIONS.find((s) => s.contentArtifactId === id)!;
const nb = (t: string) => t.replace(/ /g, ' ');
const text = (id: string) => nb(artifactText(byId(id)));
const answers = (id: string) => Object.fromEntries([...byId(id).guidedPractice, ...byId(id).independentPractice].map((c) => [c.id, nb(c.answer)]));

export const AI_REVIEW_FILE_C1223 = 'CLASS12_MATRICES_AI_REVIEW.c12_23.json';
const count = (sev: string) => AI_REVIEW_C1223.flatMap((r) => r.findings).filter((f) => f.severity === sev).length;
const buildLedger = () => ({
  checkpoint: 131, version: 'c12.23', reviewKind: 'AI_INSTRUCTIONAL_REVIEW', reviewer: 'Claude (AI), automated',
  notHumanReview: 'This is an AI review. It sets no lifecycle state: human review, adjudication and publication are 0 for every Class 12 artifact.',
  history: { previous: 'CLASS12_MATRICES_AI_REVIEW.c12_22.json', previousFindings: 'c12.22: 13 findings (1 MAJOR, 12 MINOR), all corrected. Not recounted here.' },
  criteria: C1223_CRITERIA,
  artifacts: AI_REVIEW_C1223,
  totals: { artifacts: AI_REVIEW_C1223.length, findings: AI_REVIEW_C1223.reduce((n, r) => n + r.findings.length, 0),
    MAJOR: count('MAJOR'), MINOR: count('MINOR'), OBSERVATION: count('OBSERVATION'),
    corrected: AI_REVIEW_C1223.flatMap((r) => r.findings).filter((f) => f.correction.status === 'CORRECTED').length,
    open: AI_REVIEW_C1223.flatMap((r) => r.findings).filter((f) => f.correction.status === 'OPEN').length },
});
const serialise = (d: unknown) => `${JSON.stringify(d, null, 1)}\n`;
if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1223), serialise(buildLedger()));

describe('c12.23 · L — Chapter 3 lessons re-read and re-derived', () => {
  it('L1 · every MAT-06 check answer equals its hand derivation (MAT-05, 07, 08, 09 are pinned in C1222 S1 and C1–C3)', () => {
    expect(answers(C.MAT06_ID)).toEqual({
      'mat06.g1': 'AB is 2 × 2 and BA is 3 × 3, so AB = BA is impossible.',
      'mat06.g2': 'EF = [0 0; 0 0] = O and FE = [0 1; 0 0].',   // [0·1+1·0, 0; 0, 0] and [1·0+0·0, 1·1+0·0; 0, 0]
      'mat06.g3': '[4 5; 0 9].',                                  // [4+0, 2+3; 0, 9]
      'mat06.i1': 'Yes: DE = ED = [10 0; 0 −3/2].',              // 2·5, (−3)(1/2)
      'mat06.i2': 'AX = AY = [2 3; 0 0], but X ≠ Y, so no.',     // row 1 of A picks row 1 of X and Y
      'mat06.i3': 'False.',
      'mat06.i4': '(kA)B and A(kB).',
    });
    // worked-example answers of all five lessons, by hand
    const we = (id: string) => Object.fromEntries(byId(id).workedExamples.map((w) => [w.id, nb(w.answer)]));
    expect(we(C.MAT05_ID)['mat05.we3']).toBe('FG = [−1 −6; 9 2].'); // [2 − 3, 0 − 6; 8 + 1, 0 + 2]
    expect(we(C.MAT06_ID)['mat06.we3']).toBe('(PQ)R = P(QR) = [13 −1; 27 −3] and P(Q + R) = PQ + PR = [11 0; 15 0].'); // [6·2+1·1, −1; 24+3, −3]
    expect(we(C.MAT07_ID)['mat07.we4']).toBe('(CD)′ = D′C′ = [2 −4 6; 0 0 0; −1 2 −3]; C′D′ = [−1] is a 1 × 1 matrix.');
    expect(we(C.MAT08_ID)['mat08.we2']).toBe('P = [2 2 3; 2 3 3/2; 3 3/2 1], Q = [0 2 −4; −2 0 7/2; 4 −7/2 0].');
    expect(we(C.MAT09_ID)['mat09.we3']).toBe('(AC)⁻¹ = C⁻¹A⁻¹ = [16 −9; −7 4].');
  });

  it('L2 · the c12.23 corrections are in place (AIR23-MAT06-1, MAT08-1, MAT09-1)', () => {
    expect(text(C.MAT06_ID)).toContain('column k of Iₙ has a single 1, in position k, so column k of A Iₙ is column k of A');
    expect(text(C.MAT08_ID)).toContain('The transpose itself exists for a matrix of any order');
    const t9 = text(C.MAT09_ID);
    expect(t9).toContain('For SQUARE matrices of real numbers, AB = I in fact forces BA = I');
    expect(t9).toContain('a square matrix never has an inverse on one side only');
    expect(t9).not.toContain('One order alone is not the definition');
    expect(t9).not.toContain('The other order, BA, must be checked too');
    expect(nb(byId(C.MAT09_ID).independentPractice.find((x) => x.id === 'mat09.i1')!.rationale)).toContain('the second in fact follows from the first');
    expect((byId(C.MAT09_ID).misconceptionGuidance ?? []).map((m) => m.id)).toContain('mat09.m5');
    // the only one-sided example is rectangular
    expect(t9).toMatch(/For rectangular matrices the two products can differ/);
  });

  it('L3 · ERR-14 and the real/rational distinction in the teacher notes; the correction is not called an NCERT erratum', () => {
    const n8 = nb(byId(C.MAT08_ID).teacher.teachingNotes.join(' '));
    expect(n8).toContain('The correct entry is 5/2');
    expect(n8).toContain('it is not an official NCERT erratum notice');
    expect(n8).not.toMatch(/NCERT (has )?(corrected|errat(um|a) states)/i);
    const n9 = nb(byId(C.MAT09_ID).teacher.teachingNotes.join(' '));
    expect(n9).toContain('square matrices with REAL entries');
    expect(n9).toContain('it never computes an inverse');
    const ev = rd('qa-results/c12_23-matrices/ERR14_SOURCE_REINSPECTION.json');
    expect(ev.observations.map((o: J) => [o.folio, o.entry31 ?? o.entry13])).toEqual([[65, '5/2'], [66, '5/3']]);
    expect(ev.classification).toMatch(/^PRINTED_MATHEMATICAL_ERROR/);
    expect(ev.pragatiCorrection).toMatch(/NOT an official NCERT erratum/);
  });

  it('L4 · MAT-01 to MAT-04 behave as before under the hardened model: their digests equal the fresh-c12.21 fingerprints', () => {
    const pinned = rd('qa-results/c12_22-matrices/LESSON_FINGERPRINTS_c12_21.json').contentDigests as Record<string, string>;
    const mats = C12_PILOT_SECTIONS.filter((a) => a.source.officialChapterId === C.CH03);
    expect(mats).toHaveLength(5);
    for (const a of mats) expect(contentDigest(a), a.contentArtifactId).toBe(pinned[a.contentArtifactId]);
    // and all 16 pre-c12.22 artifacts
    const now = Object.fromEntries(CLASS12_AUTHORED_SECTIONS.map((a) => [a.contentArtifactId, contentDigest(a)]));
    expect(Object.fromEntries(Object.keys(pinned).map((k) => [k, now[k]]))).toEqual(pinned);
  });

  it('L5 · granularity: one unit per artifact for MAT-05..09; MAT-04 split coverage complete; C12-Q4 OPEN', () => {
    for (const a of C.CLASS12_MATRICES_SECTIONS) expect(a.canonicalUnitIds).toHaveLength(1);
    const mat04 = CLASS12_AUTHORED_SECTIONS.filter((a) => (a.canonicalUnitIds ?? []).includes('C12-MAT-04'));
    expect(mat04.map((a) => a.contentArtifactId).sort()).toEqual(['ncert_lemh1_s3_4_1_addition_lesson', 'ncert_lemh1_s3_4_2_scalar_multiple_lesson']);
    const reqs = new Set(mat04.flatMap((a) => (a.objectivesTaught ?? []).flatMap((o) => (o as J).requirements ?? [])));
    const dec = (rd('class12-source/CLASS12_DECOMPOSITION.json').records as J[]).find((u) => u.unitId === 'C12-MAT-04')!;
    for (const r of dec.cbse.primaryRequirements as string[]) expect(reqs.has(r), r).toBe(true);
    const led = rd('class12-source/CLASS12_PILOT_GRANULARITY_LEDGER.json');
    expect(led.c12Q4).toMatch(/^OPEN/);
    expect((led.decisions as J[]).filter((d) => /^GD-C12-MAT0[5-9]/.test(d.id)).map((d) => d.decision)).toEqual(['SEPARATE_ARTIFACTS', 'SEPARATE_ARTIFACTS', 'ONE_UNIT_ONE_ARTIFACT']);
  });

  it('L6 · lifecycle: 86 units, 19 drafts, 67 NOT_STARTED, 21 artifacts; 4 obligations OPEN; nothing reviewed or published; c131 authorizes no unit', () => {
    const cov = rd('class12-source/CLASS12_LEARN_COVERAGE.json');
    // c12.24 (lifecycle-aware): the checkpoint 132 Determinants batch (DET-01..07) may add drafts, artifacts and the
    // disposition of obligation II.2#05; everything that existed at c12.23 is still counted exactly.
    const led = rd('class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json');
    // c12.26 (lifecycle-aware): and the checkpoint 134 calculus pilot (CTY-01..03) the same way
    // c12.28 (lifecycle-aware): and the checkpoint 136 calculus batch 2 (CTY-04, CTY-09) the same way
    const det = (led.units as J[]).filter((u) => u.materiallyAuthored && (/^C12-DET-0[1-7]$/.test(u.unitId) || /^C12-CTY-0[1-3]$/.test(u.unitId) || /^C12-CTY-0[49]$/.test(u.unitId))).length;
    const detArtifacts = (led.artifacts as J[]).filter((a) => a.canonicalUnitIds.some((u: string) => /^C12-DET-/.test(u) || /^C12-CTY-0[1-3]$/.test(u) || /^C12-CTY-0[49]$/.test(u))).length;
    expect([cov.canonicalUnits, cov.materiallyAuthoredUnits, cov.remainingUncoveredUnits, cov.distinctArtifacts]).toEqual([86, 19 + det, 67 - det, 21 + detArtifacts]);
    expect(rd('class12-source/CLASS12_AUTHORING_QUEUE.json').stateCounts).toEqual({ AUTHORED_DRAFT: 19 + det, NOT_STARTED: 67 - det });
    const obl = rd('class12-source/CLASS12_AUTHORING_OBLIGATIONS.json').obligations as J[];
    const det06Disposed = obl.some((o) => o.requirementId === 'II.2#05' && o.status !== 'OPEN_AUTHORING_OBLIGATION');
    expect(obl.filter((o) => o.status === 'OPEN_AUTHORING_OBLIGATION')).toHaveLength(det06Disposed ? 3 : 4);
    expect(cov.humanReviewLifecycle).toEqual({ sent: 0, reviewed: 0, adjudicated: 0 });
    const seq = rd('class12-source/CLASS12_SEQUENCING_EXCEPTION.json');
    const h = (seq.hardeningAuthorizations as J[]).find((x) => x.record === CLASS12_C131_AUTHORIZATION.record)!;
    expect(h.authorizedUnits).toEqual([]);
    expect(h.history.map((x: J) => [x.checkpoint, x.status])).toEqual([['130', 'NOT_AUTHORIZED'], ['131', 'AUTHORIZED']]);
    const c132 = (seq.learnAuthoringBatchAuthorizations as J[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION');
    // c12.26 (lifecycle-aware): 29 once the checkpoint 134 calculus pilot record (exactly CTY-01..03) exists
    const c134 = (seq.learnAuthoringBatchAuthorizations as J[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT');
    // c12.28 (lifecycle-aware): 31 once the checkpoint 136 calculus batch 2 record (exactly CTY-04 and CTY-09) exists
    const c136 = (seq.learnAuthoringBatchAuthorizations as J[]).some((b) => b.record === 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2');
    expect(seq.effectiveLearnAuthoring.authorizedUnits).toHaveLength(c136 ? 31 : c134 ? 29 : c132 ? 26 : 19);
    const q = (rd('class12-source/CLASS12_POLICY_REGISTER.json').questions as J[]);
    expect(q.find((x) => x.id === 'C12-Q15')?.current).toBe('OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING');
    expect(q.find((x) => x.id === 'C12-Q4')?.status).toBe('OPEN');
  });
});

describe('c12.23 · R — focused AI review (brief §22)', () => {
  it('R1 · covers the five artifacts and every criterion; evidence pointers and quotations exist; each finding has evidence, consequence and correction', () => {
    expect(AI_REVIEW_C1223.map((r) => r.contentArtifactId)).toEqual(C.CLASS12_MATRICES_SECTIONS.map((a) => a.contentArtifactId));
    for (const r of AI_REVIEW_C1223) {
      const a = byId(r.contentArtifactId);
      const t = nb(artifactText(a));
      const ids = { checks: new Set([...a.guidedPractice, ...a.independentPractice, ...a.reasoningApplication].map((x) => x.id)),
        we: new Set(a.workedExamples.map((w) => w.id)), vis: new Set((a.visuals as unknown as Array<{ id: string }>).map((v) => v.id)) };
      const ev = (e: J) => {
        for (const i of e.explanation ?? []) expect(i).toBeLessThan(a.explanation.length);
        for (const id of e.workedExamples ?? []) expect(ids.we.has(id), id).toBe(true);
        for (const id of e.checks ?? []) expect(ids.checks.has(id), id).toBe(true);
        for (const id of e.visuals ?? []) expect(ids.vis.has(id), id).toBe(true);
        for (const q of e.quote ?? []) expect(t, q).toContain(q);
      };
      for (const c of C1223_CRITERIA) { expect(r.criteria[c], `${r.contentArtifactId} ${c}`).toBeTruthy(); ev(r.criteria[c].evidence); }
      for (const f of r.findings) { ev(f.evidence); expect(f.consequence.length).toBeGreaterThan(30); expect(f.correction.change.length).toBeGreaterThan(20); }
      expect(r.remainingLimitations.length).toBeGreaterThan(0);
    }
  });

  it('R2 · no material finding open; status follows the worst finding; c12.22 history kept and not recounted; superseded c12.22 quotes point at c12.23 findings', () => {
    const all = AI_REVIEW_C1223.flatMap((r) => r.findings);
    expect(all.filter((f) => f.severity !== 'OBSERVATION' && f.correction.status === 'OPEN')).toEqual([]);
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
    for (const r of AI_REVIEW_C1223) {
      const sev = new Set(r.findings.map((f) => f.severity));
      expect(r.statusBefore).toBe(sev.has('MAJOR') ? 'AI_REVIEW_MAJOR_EDITS_REQUIRED' : sev.has('MINOR') ? 'AI_REVIEW_MINOR_EDITS_REQUIRED' : 'AI_REVIEW_ACCEPTABLE');
      expect(r.statusAfter).toBe('AI_REVIEW_ACCEPTABLE');
    }
    const prev = rd('class12-source/CLASS12_MATRICES_AI_REVIEW.c12_22.json');
    expect(prev.totals).toEqual({ artifacts: 5, findings: 13, corrected: 13, open: 0 });
    const prevIds = new Set((prev.artifacts as J[]).flatMap((a) => a.findings.map((f: J) => f.id)));
    for (const f of all) expect(prevIds.has(f.id), f.id).toBe(false);
    for (const id of Object.values(C1223_SUPERSEDED_QUOTES)) expect(all.some((f) => f.id === id), id).toBe(true);
    expect(fs.readFileSync(path.join(ROOT, 'class12-source', AI_REVIEW_FILE_C1223), 'utf8')).toBe(serialise(buildLedger()));
    for (const a of C.CLASS12_MATRICES_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
  });
});
