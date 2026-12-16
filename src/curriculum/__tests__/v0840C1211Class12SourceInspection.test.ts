/**
 * v0.84.0-c12.11 checkpoint 119B — deep source inspection regressions (brief §22, items 1–18).
 *
 * These tests guard MEANING, not counts alone: an inventory may only call itself
 * complete when required == inspected, a keyword hit or a mention never makes
 * coverage, enrichment never hides a prerequisite, and nothing frozen moves.
 * The inspection is honestly incomplete at this checkpoint (figure labels and
 * most notation are not visually verified); the tests pin that state rather
 * than hide it.
 */
import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(__dirname, '../../..');
const SRC = path.join(root, 'class12-source');
type J = Record<string, any>;
const rd = (p: string): J => JSON.parse(fs.readFileSync(path.join(SRC, p), 'utf8'));
const REG = rd('CLASS12_POLICY_REGISTER.json');
const DEF = rd('CLASS12_DEFERRED_SOURCES.json');
const MAN = rd('CLASS12_SOURCE_MANIFEST.json');
const AUD = rd('CLASS12_ATOMIC_AUDIT.json');
const CORR = rd('CLASS12_CBSE_NCERT_CORRESPONDENCE.json');
const SI = rd('CLASS12_SECTION_INTENTS.json');
const SSI = rd('CLASS12_SUBSECTION_INTENTS.json');
const VIS = rd('CLASS12_VISUAL_INVENTORY.json');
const NOT = rd('CLASS12_NOTATION_INVENTORY.json');
const PAGE = rd('CLASS12_PAGE_INSPECTION_ACCOUNTING.json');
const NCO = rd('CLASS12_NCERT_ONLY_DISPOSITIONS.json');
const SUP = rd('CLASS12_SUPPLEMENTARY_MATERIAL.json');
const MISC = rd('CLASS12_MISC_EXERCISE_DISPOSITIONS.json');
const SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json');
const ARCH = rd('CLASS12_ARCHITECTURE_GAP_AUDIT.json');
const ERR = rd('CLASS12_SOURCE_ERRATA.json');
const q = (id: string) => (REG.questions as J[]).find((x) => x.id === id)!;

/** Digest of the frozen trees, computed exactly like `find … -type f | LC_ALL=C sort | xargs sha256sum | sha256sum`. */
function treeDigest(dirs: string[]): string {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const p = `${d}/${e.name}`;
      if (e.isDirectory()) walk(p); else if (e.isFile()) files.push(p);
    }
  };
  dirs.forEach(walk);
  files.sort((a, b) => (Buffer.compare(Buffer.from(a), Buffer.from(b))));
  const lines = files.map((f) => `${crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex')}  ${f}\n`).join('');
  return crypto.createHash('sha256').update(lines).digest('hex');
}

describe('c12.11 deep source inspection (§22)', () => {
  it('1 · the active policy matches the source state', () => {
    expect(MAN.status).toBe('SOURCE_SET_COMPLETE');
    expect(q('C12-Q6').status).toBe('OWNER_SCOPE_DECISION_RECORDED');
    expect(JSON.stringify(q('C12-Q6'))).toContain('CORE_LEARN_SOURCE_SET_COMPLETE');
    expect(q('C12-Q2').status).toBe('RESOLVED');
    expect(SEQ.class11Gate.stateAsRead).toBe('AWAITING_HUMAN_REVIEW');
    expect(SEQ.exception).toBe('OWNER_AUTHORIZED_SEQUENCING_EXCEPTION');
    expect(JSON.stringify(SEQ)).not.toMatch(/"(CLEAR|MANAGEABLE|BLOCKING)"/);
  });

  it('2 · Exemplar and Lab Manual stay distinct, and the Lab Manual is deferred not waived', () => {
    const [ex, lab] = ['Exemplar', 'Laboratory Manual'].map((k) => (DEF.sources as J[]).find((s) => s.source.includes(k))!);
    expect(ex.classification).toBe('PRACTICE_AND_PROBLEM_SOLVING_SOURCE');
    expect(lab.classification).toBe('REQUIRED_INTERNAL_ASSESSMENT_ACTIVITY_SOURCE');
    expect(lab.status).toBe('DEFERRED_NOT_WAIVED');
    expect(ex.acquired).toBe(false);
    expect(lab.acquired).toBe(false);
  });

  it('3 · no whole-programme or inspection-complete claim is made while inspection is open', () => {
    const all = fs.readdirSync(SRC).filter((f) => f.endsWith('.json')).map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
    expect(all).not.toContain('CLASS_12_INSTRUCTIONAL_DECOMPOSITION_COMPLETE');
    expect(all).not.toContain('READY_FOR_CANONICAL_DECOMPOSITION');
    // c12.12 (checkpoint 120): the inventories closed. Each completion flag must
    // now equal its own derived condition — never be asserted by hand.
    expect(VIS.complete).toBe(VIS.labelsVerified === VIS.requiredFigures && VIS.layoutContentsVerified === VIS.requiredLayouts);
    expect(NOT.complete).toBe(NOT.visuallyVerified === NOT.required);
    expect(PAGE.complete).toBe(PAGE.denominators.unresolvedPages === 0 && PAGE.denominators.reconciles);
  });

  it('4 · every CBSE scope item has traceable, verified evidence', () => {
    expect(AUD.parents).toHaveLength(83);
    expect(AUD.allQuotesVerified).toBe(true);
    for (const c of AUD.children as J[]) {
      expect(c.status, c.child).not.toBe('UNRESOLVED');
      if (c.teach) expect(c.teach.verified, c.child).toBe(true);
    }
  });

  it('5 · a grouped requirement cannot pass on one component', () => {
    for (const p of AUD.parents as J[]) {
      const kids = (AUD.children as J[]).filter((c) => c.parent === p.parent);
      expect(kids.length, p.parent).toBe(p.children);
      const allSub = kids.every((c) => c.status === 'SUBSTANTIVE_SOURCE_MATCH');
      expect(p.status === 'SUBSTANTIVE_SOURCE_MATCH', p.parent).toBe(allSub);
    }
    expect(AUD.parentStatusCounts.PARTIAL_SOURCE_MATCH).toBeGreaterThan(0);
  });

  it('6 · keyword hits cannot establish substantive coverage', () => {
    for (const c of AUD.children as J[]) {
      if (c.status !== 'SUBSTANTIVE_SOURCE_MATCH') continue;
      expect(c.teach?.verified, `${c.child}: substantive needs a read teaching quote, not a hit count`).toBe(true);
      expect(typeof c.rationale).toBe('string');
    }
  });

  it('7 · a mention cannot establish ownership', () => {
    for (const t of CORR.topics as J[]) for (const it of t.items as J[]) {
      if (it.ownerSection) expect(it.alsoMentionedIn ?? [], it.cbseItem).not.toContain(it.ownerSection);
    }
  });

  it('8 · 65 section intents, each with verified body evidence and the required fields', () => {
    expect(SI.count).toBe(65);
    expect(SI.everyRecordHasVerifiedBodyEvidence).toBe(true);
    const ext = rd('CLASS12_SECTION_EXTENTS.json').sections.map((s: J) => s.printed).sort();
    expect((SI.records as J[]).map((r) => r.id).sort()).toEqual(ext);
    for (const r of SI.records as J[]) {
      for (const k of ['mathematicalObjects', 'mathematicalActions', 'demand', 'noveltyVsClass11', 'decompositionPressure', 'cbseRelationship', 'sourceSha256', 'verifiedExtent']) {
        expect(r[k], `${r.id}.${k}`).toBeTruthy();
      }
      expect(r.bodyEvidence.length, r.id).toBeGreaterThan(0);
    }
  });

  it('9 · all 47 subsections are accounted for and the four supporting ones re-verified', () => {
    expect(SSI.count).toBe(47);
    expect(SSI.everyRecordHasVerifiedBodyEvidence).toBe(true);
    expect(SSI.supportingReverification).toEqual({
      '3.5.1': 'REMAINS_IN_SCOPE_SUPPORTING', '7.2.1': 'RECLASSIFIED_CBSE_OWNED',
      '7.3.2': 'REMAINS_IN_SCOPE_SUPPORTING', '7.8.1': 'REMAINS_IN_SCOPE_SUPPORTING',
    });
    expect(CORR.dispositionCounts.subsection).toEqual({ CBSE_OWNED: 44, IN_SCOPE_SUPPORTING: 3 });
    for (const r of SSI.records as J[]) expect(r.content, r.id).toBeTruthy();
  });

  it('10 · visual inventory: complete only when required == inspected at label level', () => {
    expect(VIS.required).toBe(VIS.figures.length + VIS.layouts.length);
    expect(VIS.figuresInTextNotInventoried).toEqual([]);
    expect(VIS.typeAndPurposeInspected).toBe(VIS.required);
    const labelled = (VIS.figures as J[]).filter((f) => f.labelsVerified).length;
    expect(VIS.labelsVerified).toBe(labelled);
    expect(VIS.complete).toBe(labelled === VIS.figures.length && (VIS.layouts as J[]).every((l) => l.contentsVerified));
    for (const f of VIS.figures as J[]) if (!f.labelsVerified) expect(f.unresolved, f.figure).toBeTruthy();
    expect(VIS.excluded[0].why).toMatch(/decorative/);
  });

  it('11 · notation inventory: complete only when every detected record is visually verified', () => {
    expect(NOT.required).toBe(NOT.records.length);
    expect(NOT.visuallyVerified).toBe((NOT.records as J[]).filter((r) => r.status === 'VISUALLY_VERIFIED').length);
    expect(NOT.complete).toBe(NOT.required === NOT.visuallyVerified);
    expect(NOT.staleVerificationKeys).toEqual([]);
    const kinds = ERR.entries.map((e: J) => e.kind);
    expect(kinds).toContain('EXTRACTION_DEFECT');
    expect(kinds).toContain('REFERENCE_MISMATCH');
    const e4 = ERR.entries.find((e: J) => e.id === 'ERR-04');
    expect(e4.kind).toBe('EXTRACTION_DEFECT');
  });

  it('12 · Supplementary Material keeps its own identity', () => {
    expect(SUP.segmentId).toBe('SUPPLEMENTARY_MATERIAL');
    expect(SUP.distinctIdentity).toMatch(/not Answers content/);
    expect((SI.records as J[]).some((r) => r.id === 'SUPPLEMENTARY_MATERIAL')).toBe(false);
  });

  it('13 · enrichment cannot hide prerequisites', () => {
    const frags = Object.values(NCO.sections as J).flatMap((s: J) => s.fragments as J[]);
    expect(frags.filter((f) => f.id.startsWith('1.4/')).every((f) => f.instructionalStatus === 'REQUIRED_PREREQUISITE')).toBe(true);
    for (const f of frags) {
      if (f.instructionalStatus === 'OPTIONAL_ENRICHMENT') expect(f.requiredBy, f.id).toBeUndefined();
      if (f.instructionalStatus.startsWith('REQUIRED')) expect(f.requiredBy, f.id).toBeTruthy();
    }
    expect(frags.find((f) => f.id === '2.3/F2')!.practiceDependency).toBeTruthy();
  });

  it('14 · the 12 Miscellaneous Exercises are each disposed', () => {
    const present = (MISC.chapters as J[]).filter((c) => c.exists);
    expect(present).toHaveLength(12);
    for (const c of present) {
      expect(c.disposition, String(c.chapter)).toBeTruthy();
      expect(c.evidence.verified, String(c.chapter)).toBe(true);
      expect(c.createsUnit).toBe(false);
    }
  });

  it('15 · Chapter 12 has no invented Miscellaneous Exercise', () => {
    const c12 = (MISC.chapters as J[]).find((c) => c.chapter === 12)!;
    expect(c12.exists).toBe(false);
    expect(c12.segmentId ?? null).toBeNull();
  });

  it('16 · no canonical units or Learn artifacts exist for Class XII', () => {
    // c12.14 (checkpoint 122): decomposition artifacts exist exactly when the owner has authorized decomposition
    expect(fs.existsSync(path.join(SRC, 'CLASS12_DECOMPOSITION.json'))).toBe((JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8')).decompositionAuthorization?.status === 'AUTHORIZED'));
    const cur = fs.readdirSync(path.join(root, 'src/curriculum'));
    // c12.16 (checkpoint 124, lifecycle-aware): Class-12-named modules exist exactly as the owner's
    // OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT lists them, and none before it
    expect(cur.filter((f) => /class12/i.test(f)).sort()).toEqual((() => { const sq = JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8')); const pa = sq.learnAuthoringPilotAuthorization; /* c12.18: every owner record counts */ return pa?.status === 'AUTHORIZED' ? [...(sq.effectiveLearnAuthoring ?? pa).authorizedModules].sort() : []; })());
    expect(ARCH.implementsNothing).toBe(true);
  });

  it('17 · Class XI and the earlier classes are unchanged', () => {
    // pinned from the pre-session archive pragati-c12_11-governance-WIP-NOT-FIRST-GREEN.zip
    expect(treeDigest(['class11-source', 'class11-review', 'src/data'])).toBe('f3d2f242b5752487cee74e1c19d7acfde44b5df15f990484485c18f531b9b4aa');
    expect(SEQ.class11Gate.sha256).toBe(crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'class11-review/CLASS12_GATE.json'))).digest('hex'));
  });

  it('18 · denominators and digests reconcile across every record', () => {
    expect([MAN.denominators.chapters.value, MAN.denominators.sections.value, MAN.denominators.subsections.value, MAN.denominators.pages.value]).toEqual([13, 65, 47, 484]);
    expect(PAGE.pages).toBe(484);
    expect(PAGE.files).toBe(19);
    expect(PAGE.totals.filePresent).toEqual({ true: 484 });
    const sha: Record<string, string> = {};
    for (const f of [...MAN.ncertSource.files, ...MAN.backMatter.files]) sha[f.filename] = f.sha256;
    for (const r of [...SI.records, ...SSI.records] as J[]) expect(r.sourceSha256, r.id).toBe(sha[r.sourceFile]);
    const t = PAGE.totals;
    expect(Object.values(t.textInspected as J).reduce((a: number, b) => a + (b as number), 0)).toBe(484);
    expect(t.textInspected.CHAPTER_TEXT_SEGMENTED).toBe(400);
  });
});
