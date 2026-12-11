/**
 * v0.84.0-c12.10 checkpoint 118 — CBSE bytes archived; source set closed;
 * correspondence and policy questions resolved from the primary syllabus.
 *
 * The CBSE file that arrived is not the recorded 5121a0fb… bytes: that
 * record was a browser print. The official Word export was archived instead,
 * with the discrepancy recorded. Decomposition has not started.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validatePdf } from '../../../tools/class12/generateSourceManifest';

const root = path.join(__dirname, '../../..');
const rd = (p: string): Record<string, any> => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const CBSE_PDF = path.join(root, 'class12-source/pdfs/Maths_SecP2_2026-27.pdf');
const CBSE = rd('class12-source/CLASS12_CBSE_SOURCE.json');
const MANIFEST = rd('class12-source/CLASS12_SOURCE_MANIFEST.json');
const REREAD = rd('class12-source/CLASS12_CBSE_REREAD.json');
const CORR = rd('class12-source/CLASS12_CBSE_NCERT_CORRESPONDENCE.json');
const POLICY = rd('class12-source/CLASS12_POLICY_RESOLUTIONS.json');
const APX = rd('class12-source/CLASS12_APPENDIX_CLASSIFICATION.json');
const EXT = rd('class12-source/CLASS12_SECTION_EXTENTS.json');
const OFFICIAL = '5bf4105d4076189fe00b879fd6d41ffadec87a894a078a7fb912b2f219769572';
const PRINT_RECORD = '5121a0fb9456269fad833abf173090b99232220bd4acfc8f5907f9edc9b405c0';

describe('the CBSE syllabus is physically archived', () => {
  it('is a valid PDF whose bytes match the record', () => {
    expect(validatePdf(CBSE_PDF).valid).toBe(true);
    expect(crypto.createHash('sha256').update(fs.readFileSync(CBSE_PDF)).digest('hex')).toBe(OFFICIAL);
    expect(CBSE.sha256).toBe(OFFICIAL);
    expect(MANIFEST.cbseSource.status).toBe('AVAILABLE');
  });

  it('records the checksum discrepancy instead of silently replacing the record', () => {
    const d = CBSE.shaDiscrepancy;
    expect(d.recordedAtCheckpoint111.sha256).toBe(PRINT_RECORD);
    expect(d.finding).toMatch(/SAME_CONTENT_BYTE_LEVEL_CHANGE/);
    expect(d.variantsSeen.map((v: { sha256: string }) => v.sha256)).toEqual(
      expect.arrayContaining([PRINT_RECORD, OFFICIAL]));
  });

  it('leaves the frozen Class 11 CBSE records untouched', () => {
    expect(rd('class11-source/CBSE_SOURCE.json').sha256 ?? JSON.stringify(rd('class11-source/CBSE_SOURCE.json')))
      .toMatch(new RegExp(PRINT_RECORD));
    expect(CBSE.shaDiscrepancy.class11FrozenRecords.action).toMatch(/NOT CHANGED/);
  });
});

describe('source set', () => {
  it('is COMPLETE, derived from physical presence', () => {
    expect(MANIFEST.status).toBe('SOURCE_SET_COMPLETE');
    expect(MANIFEST.ncertSource.acquired).toBe(15);
    expect(MANIFEST.backMatter.status).toBe('AVAILABLE');
    expect(rd('class12-source/CLASS12_SOURCE_MODEL.json').sourceSetCompleteness.missing).toEqual([]);
  });

  it('keeps 13 / 65 / 47 / 484 unchanged', () => {
    const d = rd('class12-source/CLASS12_SOURCE_MODEL.json').denominators;
    expect([d.chapters.value, d.sections.value, d.subsections.value, d.pages.value]).toEqual([13, 65, 47, 484]);
  });
});

describe('re-read from the bytes', () => {
  it('confirms six units, thirteen topics, 80 + 20', () => {
    expect(REREAD.source.sha256).toBe(OFFICIAL);
    expect(REREAD.units.map((u: { marks: number }) => u.marks)).toEqual([8, 10, 35, 14, 5, 8]);
    expect(REREAD.unitMarksTotal).toBe(80);
    expect(REREAD.paperMarks).toBe(80);
    expect(REREAD.internalAssessmentMarks).toBe(20);
    expect(REREAD.topicCount).toBe(13);
  });

  it('reads the internal-assessment split exactly', () => {
    expect(REREAD.internalAssessment.periodicTests).toBe(10);
    expect(REREAD.internalAssessment.mathematicsActivities).toBe(10);
    expect(REREAD.internalAssessment.activitiesRequired).toBe(10);
    expect(REREAD.internalAssessment.activitySource).toBe('NCERT Laboratory Manual');
  });

  it('finds formative-only wording only under Class XI', () => {
    expect(REREAD.policyPhrases.length).toBeGreaterThan(0);
    for (const p of REREAD.policyPhrases) expect(p.class).toBe('XI');
    expect(REREAD.classXIIPolicyPhrases).toEqual([]);
  });

  it('names neither appendix topic', () => {
    expect(Object.values(REREAD.appendixTopicsNamed).every((v) => v === false)).toBe(true);
  });

  it('matches every checkpoint-112 scope in prose, and restores the integral forms the print variant lost', () => {
    for (const c of REREAD.checkpoint112ExtractionCheck) expect(c.recordedScopeWordsFoundContiguously, c.topic).toBe(true);
    expect(REREAD.visualCorrections[0].standardIntegralForms).toHaveLength(10);
    const scope = rd('class12-source/CLASS12_CBSE_TOPIC_SCOPE.json');
    expect(scope.sourceSha256).toBe(OFFICIAL);
    expect(scope.sourceSha256AtExtraction).toBe(PRINT_RECORD);
  });
});

describe('CBSE ↔ NCERT correspondence', () => {
  it('finds every CBSE item in the NCERT text', () => {
    expect(CORR.itemsFound).toBe(CORR.itemsTotal);
    expect(CORR.itemsTotal).toBeGreaterThanOrEqual(80);
  });

  it('computes each topic status, and none is CBSE_ONLY or UNRESOLVED', () => {
    expect(CORR.topics).toHaveLength(13);
    expect(CORR.cbseOnlyTopics).toEqual([]);
    expect(CORR.statusCounts.UNRESOLVED).toBe(0);
    for (const t of CORR.topics) expect(t.ncertOwner).not.toBeNull();
  });

  it('gives every section and subsection exactly one disposition, with none unresolved', () => {
    const ids = CORR.ncertDispositions.map((d: { id: string }) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(EXT.sections.length + EXT.subsections.length);
    expect(CORR.unresolved).toEqual([]);
    // c12.11 — §1.4 re-classified by body inspection (required prerequisite),
    // and introductions now carry their inspected disposition.
    expect(CORR.dispositionCounts.section).toEqual(
      { CBSE_OWNED: 50, INTRODUCTION: 13, NCERT_ENRICHMENT: 1, NCERT_ONLY_REQUIRED_PREREQUISITE: 1 });
    // c12.11: 7.2.1 reclassified to CBSE_OWNED after full reading (Property (I) = 'inverse process').
    expect(CORR.dispositionCounts.subsection).toEqual({ CBSE_OWNED: 44, IN_SCOPE_SUPPORTING: 3 });
  });

  it('identifies 1.4 and 2.3 as NCERT-only, without hiding a required prerequisite', () => {
    // c12.10 called both NCERT_ENRICHMENT from title absence. Body inspection
    // (c12.11) found §1.4's definitions required by §2.2 and §5.2–5.3.
    const get = (id: string) => CORR.ncertDispositions.find((d: { id: string }) => d.id === id);
    expect(get('1.4').disposition).toBe('NCERT_ONLY_REQUIRED_PREREQUISITE');
    expect(get('1.4').basis).toMatch(/One to one and onto functions/);
    expect(get('2.3').disposition).toBe('NCERT_ENRICHMENT');
  });

  it('establishes the chapter-level one-to-one mapping by evidence, not by count', () => {
    const m = POLICY.chapterLevelCorrespondence.cbseTopicToNcertChapters as Record<string, number[]>;
    const chapters = Object.values(m).map((c) => { expect(c).toHaveLength(1); return c[0]; });
    expect(chapters.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect(POLICY.chapterLevelCorrespondence.finding).toMatch(/does NOT hold at section level/);
  });
});

describe('policy questions', () => {
  it('resolves C12-Q2: no CBSE-only scope', () => {
    expect(POLICY['C12-Q2'].status).toBe('RESOLVED');
    expect(POLICY['C12-Q2'].answer).toBe('NO');
    expect(POLICY['C12-Q2'].cbseOnlyScope).toEqual([]);
  });

  it('resolves C12-Q3, keeping assessment and instructional status apart', () => {
    const q = POLICY['C12-Q3'];
    expect(q.status).toBe('RESOLVED');
    const c = q.internalAssessment.classification;
    expect(c.assessmentStatus).toBe('INTERNAL_ASSESSMENT_ONLY');
    expect(c.instructionalStatus).toBe('REQUIRED_ACTIVITY_WORK');
    expect(c.assessmentStatus).not.toBe(c.instructionalStatus);
  });

  it('leaves the Exemplar / Lab Manual question open for the owner', () => {
    expect(POLICY['C12-Q6 (NEW)'].status).toMatch(/OPEN/);
  });

  it('finalises both appendices from the bytes', () => {
    expect(APX.status).toBe('FINAL');
    for (const a of APX.appendices) expect(a.classification).toBe('OPTIONAL_ENRICHMENT');
    expect(APX.finalisingEvidence).toMatch(/Periodic Tests and Lab Manual activities only/);
  });
});

describe('decomposition has not started', () => {
  it('creates none of the decomposition artifacts', () => {
    for (const f of ['CLASS12_DECOMPOSITION.json', 'CLASS12_GRANULARITY_RISK.json', 'CLASS12_PREREQUISITE_GRAPH.json',
      'CLASS11_TO_CLASS12_TRANSITION_AUDIT.json']) {
      // c12.14 (checkpoint 122): these exist exactly when the owner has authorized decomposition
      expect(fs.existsSync(path.join(root, 'class12-source', f)), f).toBe((JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8')).decompositionAuthorization?.status === 'AUTHORIZED'));
    }
    // c12.11 (checkpoint 119B): section intents and the visual/notation
    // inventories are SOURCE-INSPECTION outputs the brief requires (§9, §12,
    // §13). They describe the source; they define no canonical unit.
    for (const f of ['CLASS12_SECTION_INTENTS.json', 'CLASS12_VISUAL_INVENTORY.json', 'CLASS12_NOTATION_INVENTORY.json']) {
      const txt = fs.readFileSync(path.join(root, 'class12-source', f), 'utf8');
      expect(txt, f).not.toMatch(/"(canonicalUnit|unitId|lessonId)"/);
    }
  });
});
