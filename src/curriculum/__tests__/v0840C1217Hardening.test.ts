/**
 * v0.84.0-c12.17 checkpoint 125 — AI REVIEW, GRANULARITY CHALLENGE,
 * ARCHITECTURE AUDIT, COVERAGE AND LIFECYCLE RECONCILIATION.
 *
 * PRAGATI_EMIT_C12=1 writes the hardening ledgers (tools/class12/regenerate.sh).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { C12_PILOT_SECTIONS } from '../class12PilotSections';
import { allAuthoredSections } from '../authoredSections';
import { isClass12Artifact } from '../class12Pilot';
import { AI_REVIEW, AI_REVIEW_CRITERIA, type Criterion } from './helpers/class12PilotAiReview';
import { buildHardeningLedgers, emitHardeningLedgers, HARDENING_FILES, serialiseJ } from './helpers/class12PilotHardening';
import { artifactText, C12 } from './helpers/class12PilotLedger';

if (process.env.PRAGATI_EMIT_C12 === '1') emitHardeningLedgers();
type J = Record<string, any>;
const rd = (f: string): J => JSON.parse(fs.readFileSync(path.join(C12, f), 'utf8'));
const OBJECTIVE_CRITERIA: Criterion[] = ['sourceAlignment', 'mathematicalCorrectness', 'conceptualExplanation', 'workedExamples', 'studentCheckQuality', 'answerFeedbackCorrectness'];
const ARTIFACT_CRITERIA = AI_REVIEW_CRITERIA.filter((c) => !OBJECTIVE_CRITERIA.includes(c));

describe('c12.17 · AI instructional review', () => {
  it('H1 · reviews exactly the seven pilot artifacts, every mapped objective separately, against every criterion', () => {
    expect(AI_REVIEW.map((r) => r.contentArtifactId).sort()).toEqual(C12_PILOT_SECTIONS.map((s) => s.contentArtifactId).sort());
    for (const r of AI_REVIEW) {
      const a = C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === r.contentArtifactId)!;
      expect(r.units).toEqual(a.canonicalUnitIds);
      expect(r.objectives.map((o) => o.objective)).toEqual((a.objectivesTaught ?? []).map((o) => o.objective));
      for (const o of r.objectives) for (const c of OBJECTIVE_CRITERIA) expect(o.criteria[c], `${r.contentArtifactId} / ${o.objective} / ${c}`).toBeTruthy();
      for (const c of ARTIFACT_CRITERIA) expect(r.artifactCriteria[c], `${r.contentArtifactId} / ${c}`).toBeTruthy();
    }
  });

  it('H2 · every evidence pointer exists in the artifact and every quotation is in its text', () => {
    for (const r of AI_REVIEW) {
      const a = C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === r.contentArtifactId)!;
      const text = artifactText(a);
      const checkIds = new Set([...a.guidedPractice, ...a.independentPractice, ...a.reasoningApplication].map((x) => x.id));
      const weIds = new Set(a.workedExamples.map((w) => w.id));
      const visIds = new Set((a.visuals as unknown as Array<{ id: string }>).map((v) => v.id));
      const judgements = [...r.objectives.flatMap((o) => Object.values(o.criteria)), ...Object.values(r.artifactCriteria)];
      for (const j of judgements) {
        for (const i of j!.evidence.explanation ?? []) expect(i, r.contentArtifactId).toBeLessThan(a.explanation.length);
        for (const id of j!.evidence.workedExamples ?? []) expect(weIds.has(id), `${r.contentArtifactId} ${id}`).toBe(true);
        for (const id of j!.evidence.checks ?? []) expect(checkIds.has(id), `${r.contentArtifactId} ${id}`).toBe(true);
        for (const id of j!.evidence.visuals ?? []) expect(visIds.has(id), `${r.contentArtifactId} ${id}`).toBe(true);
        for (const q of j!.evidence.quote ?? []) expect(text, `${r.contentArtifactId} quote`).toContain(q);
      }
    }
  });

  it('H3 · no material finding is left open; every artifact ends ACCEPTABLE; open items are observations with reasons', () => {
    const findings = AI_REVIEW.flatMap((r) => r.findings);
    expect(findings.filter((f) => f.severity !== 'OBSERVATION' && f.correction.status === 'OPEN')).toEqual([]);
    for (const f of findings.filter((x) => x.correction.status === 'OPEN')) expect(f.correction.change.length).toBeGreaterThan(40);
    expect(new Set(AI_REVIEW.map((r) => r.statusAfter))).toEqual(new Set(['AI_REVIEW_ACCEPTABLE']));
    expect(findings.filter((f) => f.severity === 'MAJOR').map((f) => f.id)).toEqual(['AIR-REL05-1', 'AIR-MAT01-2', 'AIR-MAT03-1']);
    // each artifact's status before correction follows from its worst finding
    for (const r of AI_REVIEW) {
      const sev = new Set(r.findings.map((f) => f.severity));
      const expected = sev.has('MAJOR') ? 'AI_REVIEW_MAJOR_EDITS_REQUIRED' : sev.has('MINOR') ? 'AI_REVIEW_MINOR_EDITS_REQUIRED' : 'AI_REVIEW_ACCEPTABLE';
      expect([r.contentArtifactId, r.statusBefore]).toEqual([r.contentArtifactId, expected]);
    }
  });

  it('H4 · the AI review is not a human review and changes no lifecycle state', () => {
    for (const a of allAuthoredSections().filter(isClass12Artifact)) expect(a.reviewStatus).toBe('authored_draft');
    const l = rd(HARDENING_FILES.aiReview);
    expect(l.reviewKind).toBe('AI_INSTRUCTIONAL_REVIEW');
    expect(l.notHumanReview).toMatch(/human review, adjudication and publication are 0/);
    expect(JSON.stringify(l)).not.toMatch(/HUMAN_REVIEWED|ADJUDICATED"|"PUBLISHED"/);
  });

  it('H5 · the hardening ledgers on disk equal a fresh computation', () => {
    const fresh = buildHardeningLedgers();
    for (const [k, f] of Object.entries(HARDENING_FILES)) {
      expect(fs.readFileSync(path.join(C12, f), 'utf8'), f).toBe(serialiseJ(fresh[k as keyof typeof fresh]));
      // only the policy register may hold a string starting with the question prefix
      expect(fs.readFileSync(path.join(C12, f), 'utf8'), f).not.toMatch(/"C12-Q/);
    }
  });
});

describe('c12.17 · granularity and coverage', () => {
  it('H6 · the pilot validated one-unit-to-several-artifacts only; no product artifact teaches two units', () => {
    const multi = C12_PILOT_SECTIONS.filter((s) => (s.canonicalUnitIds ?? []).length > 1);
    expect(multi).toEqual([]);
    const byUnit = C12_PILOT_SECTIONS.reduce<Record<string, number>>((m, s) => { for (const u of s.canonicalUnitIds ?? []) m[u] = (m[u] ?? 0) + 1; return m; }, {});
    expect(Object.entries(byUnit).filter(([, n]) => n > 1)).toEqual([['C12-MAT-04', 2]]);
    const g = rd(HARDENING_FILES.granularityChallenge);
    expect(g.pilotLimitation.severalUnitsToOneArtifact).toMatch(/^NOT_PRODUCT_VALIDATED/);
    expect(g.decisions.map((d: J) => [d.id, d.outcome])).toEqual([
      ['GD-C12-MAT0203', 'CONFIRMED'], ['GD-C12-MAT04', 'CONFIRMED'], ['GD-C12-REL05', 'CONFIRMED'], ['GD-C12-VEC01', 'CONFIRMED']]);
    expect(rd('CLASS12_POLICY_REGISTER.json').questions.find((q: J) => q.id === 'C12-Q4').status).toBe('OPEN');
  });

  it('H7 · coverage, queue and obligations reconcile: 86 units, 6 authored drafts, 7 artifacts, 80 not started, 4 obligations open', () => {
    const cov = rd('CLASS12_LEARN_COVERAGE.json');
    expect([cov.canonicalUnits ?? cov.totalCanonicalUnits, cov.remainingUncoveredUnits, cov.distinctArtifacts]).toEqual([86, 80, 7]);
    const q = rd('CLASS12_AUTHORING_QUEUE.json');
    expect(q.stateCounts).toEqual({ AUTHORED_DRAFT: 6, NOT_STARTED: 80 });
    const obligations = rd('CLASS12_AUTHORING_OBLIGATIONS.json').obligations as J[];
    expect(obligations.length).toBe(4);
    expect(obligations.every((o) => o.status === 'OPEN_AUTHORING_OBLIGATION')).toBe(true);
    const dec = rd('CLASS12_DECOMPOSITION.json');
    expect([dec.units, dec.learnArtifacts, dec.humanReviewed]).toEqual([86, 7, 0]);
  });
});
