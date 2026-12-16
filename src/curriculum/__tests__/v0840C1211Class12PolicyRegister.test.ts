/**
 * v0.84.0-c12.11 checkpoint 119 — one authoritative policy register.
 *
 * An independent inspection found CLASS12_OPEN_POLICY_QUESTIONS.json still in
 * the active folder, describing a truncated Chapter 7 and missing appendices
 * long after both were fixed. It now lives verbatim under history/, and the
 * current state of every C12 question comes from a generated register. These
 * regressions stop active records contradicting each other again.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { runInCopy, withIsolatedClass12Copy } from './helpers/isolatedClass12Tools';

const root = path.join(__dirname, '../../..');
const SRC = path.join(root, 'class12-source');
const rd = (p: string): Record<string, any> => JSON.parse(fs.readFileSync(path.join(SRC, p), 'utf8'));
const REG = rd('CLASS12_POLICY_REGISTER.json');
const DEF = rd('CLASS12_DEFERRED_SOURCES.json');
const MAN = rd('CLASS12_SOURCE_MANIFEST.json');
const RR = rd('CLASS12_CBSE_REREAD.json');
const q = (id: string) => (REG.questions as Array<Record<string, any>>).find((x) => x.id === id)!;
const hasPython = (() => { try { execFileSync('python3', ['-V'], { stdio: 'ignore' }); return true; } catch { return false; } })();

describe('one authoritative register', () => {
  it('is the only active file that states current C12 question status', () => {
    const active = fs.readdirSync(SRC).filter((f) => f.endsWith('.json'));
    const claiming = active.filter((f) => /"C12-Q\d/.test(fs.readFileSync(path.join(SRC, f), 'utf8')));
    expect(claiming.sort()).toEqual(['CLASS12_POLICY_REGISTER.json', 'CLASS12_POLICY_RESOLUTIONS.json']);
    expect(rd('CLASS12_POLICY_RESOLUTIONS.json').snapshotOf).toMatch(/do not read statuses from this file as current/);
    expect(REG.authoritative).toBe(true);
  });

  it('keeps the superseded file verbatim in history, not in the active folder', () => {
    expect(fs.existsSync(path.join(SRC, 'CLASS12_OPEN_POLICY_QUESTIONS.json'))).toBe(false);
    const h = JSON.parse(fs.readFileSync(path.join(SRC, 'history/CLASS12_OPEN_POLICY_QUESTIONS.c108-c109.json'), 'utf8'));
    expect(h.questions.find((x: { id: string }) => x.id === 'C12-Q5').status).toBe('PARTIALLY_RESOLVED');
    for (const x of REG.questions) if (x.id !== 'C12-Q6') expect(x.history.length, x.id).toBeGreaterThan(0);
  });

  it.skipIf(!hasPython)('is reproduced exactly by its generator', () => {
    const before = fs.readFileSync(path.join(SRC, 'CLASS12_POLICY_REGISTER.json'), 'utf8');
    const beforeDef = fs.readFileSync(path.join(SRC, 'CLASS12_DEFERRED_SOURCES.json'), 'utf8');
    // c12.19: regenerate in an isolated copy; the archived records are only read
    const [reg, def] = withIsolatedClass12Copy(root, (tmp) => {
      runInCopy(tmp, 'buildPolicyRegister');
      return ['CLASS12_POLICY_REGISTER.json', 'CLASS12_DEFERRED_SOURCES.json'].map((f) => fs.readFileSync(path.join(tmp, 'class12-source', f), 'utf8'));
    });
    expect(reg).toBe(before);
    expect(def).toBe(beforeDef);
  });

  it('carries the current package version, so a stale register is caught', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    expect(REG.version).toBe(pkg.version);
  });
});

describe('required statuses', () => {
  it('records each question as the owner directed', () => {
    expect(q('C12-Q1').status).toBe('RESOLVED');
    // Q2/Q3 were RESOLVED_SUBJECT_TO_VERIFICATION until the checkpoint-119
    // verification ran; they may now be RESOLVED only on that evidence.
    for (const id of ['C12-Q2', 'C12-Q3']) {
      expect(['RESOLVED_SUBJECT_TO_VERIFICATION', 'RESOLVED']).toContain(q(id).status);
      expect(q(id).history.some((h: { status: string }) => h.status === 'RESOLVED_SUBJECT_TO_VERIFICATION')).toBe(true);
    }
    if (q('C12-Q2').status === 'RESOLVED') expect(q('C12-Q2').verifiedBy).toMatch(/CLASS12_ATOMIC_AUDIT\.json/);
    if (q('C12-Q3').status === 'RESOLVED') expect(q('C12-Q3').verification.classXIIFormativeOrExcludedPhrases).toEqual([]);
    expect(q('C12-Q4').status).toBe('OPEN');
    expect(q('C12-Q5').status).toBe('RESOLVED_FOR_CORE_SOURCE_SET');
    expect(q('C12-Q6').status).toBe('OWNER_SCOPE_DECISION_RECORDED');
    expect(q('C12-Q6').current).toBe('CORE_LEARN_SOURCE_SET_COMPLETE — SUPPLEMENTARY_SOURCE_ACQUISITION_DEFERRED');
  });
});

describe('no contradiction between register and manifest', () => {
  it('resolves C12-Q5 exactly when the manifest says the source set is complete', () => {
    expect(REG.sourceSetStatus).toBe(MAN.status);
    expect(q('C12-Q5').status === 'RESOLVED_FOR_CORE_SOURCE_SET').toBe(MAN.status === 'SOURCE_SET_COMPLETE');
  });

  it('describes no defect the manifest says is fixed', () => {
    const text = JSON.stringify(REG.questions.map((x: Record<string, unknown>) => ({ ...x, history: undefined })));
    if (MAN.ncertSource.acquired === 15) expect(text).not.toMatch(/truncated|re-?download/i);
    if (MAN.backMatter.status === 'AVAILABLE') expect(text).not.toMatch(/appendi\w+ (are )?missing|never part of the 15/i);
  });
});

describe('supplementary sources are deferred, not waived', () => {
  const lab = DEF.sources.find((s: Record<string, any>) => /Laboratory Manual/.test(s.source));
  const ex = DEF.sources.find((s: Record<string, any>) => /Exemplar/.test(s.source));

  it('classifies both source families as the owner decided', () => {
    expect(ex.classification).toBe('PRACTICE_AND_PROBLEM_SOLVING_SOURCE');
    expect(lab.classification).toBe('REQUIRED_INTERNAL_ASSESSMENT_ACTIVITY_SOURCE');
    expect(lab.status).toBe('DEFERRED_NOT_WAIVED');
    expect(JSON.stringify(lab)).not.toMatch(/"classification":"OPTIONAL/);
  });

  it('carries the internal-assessment figures from the syllabus bytes', () => {
    const c = lab.requiredComponent;
    expect([c.periodicTests, c.mathematicsActivities, c.activitiesRequired]).toEqual([10, 10, 10]);
    expect(c.weightage).toEqual(RR.internalAssessment.activityWeightage);
  });

  it('invents no activity titles, denominators or tasks', () => {
    for (const s of DEF.sources) {
      expect(s.acquired).toBe(false);
      for (const k of ['activities', 'activityTitles', 'activityCount', 'tasks']) expect(s[k], k).toBeUndefined();
    }
  });

  it('does not present the whole CBSE programme as complete while the Lab Manual is deferred', () => {
    expect(REG.coreLearnSourceSetComplete).toBe(true);
    expect(REG.cbseProgrammeComplete).toBe(lab.acquired === true);
  });

  it('records what each deferred source will block', () => {
    expect(ex.blocks).toEqual(expect.arrayContaining(['Exemplar-aligned practice']));
    expect(lab.blocks.join(' ')).toMatch(/internal-assessment component completeness/);
    for (const s of DEF.sources) expect(s.doesNotBlock).toContain('core Learn decomposition');
  });
});
