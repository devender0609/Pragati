/**
 * v0.84.0-c12.12 checkpoint 120 — visual, notation and source-inspection closure (brief §15, items 1–13).
 *
 * Completion is never asserted by hand: every "complete" must be derivable from
 * page readings (inspection/readings/*.json, authored from rendered pages), and
 * every denominator must be recomputable from the records themselves.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { obligationStateOk } from './helpers/obligationLifecycle'; // c12.24 lifecycle

const root = path.join(__dirname, '../../..');
const SRC = path.join(root, 'class12-source');
type J = Record<string, any>;
const rd = (p: string): J => JSON.parse(fs.readFileSync(path.join(SRC, p), 'utf8'));
const VIS = rd('CLASS12_VISUAL_INVENTORY.json');
const NOT = rd('CLASS12_NOTATION_INVENTORY.json');
const PAGE = rd('CLASS12_PAGE_INSPECTION_ACCOUNTING.json');
const SI = rd('CLASS12_SECTION_INTENTS.json');
const SSI = rd('CLASS12_SUBSECTION_INTENTS.json');
const AUD = rd('CLASS12_ATOMIC_AUDIT.json');
const OBL = rd('CLASS12_AUTHORING_OBLIGATIONS.json');
const ERR = rd('CLASS12_SOURCE_ERRATA.json');
const MAN = rd('CLASS12_SOURCE_MANIFEST.json');
const MISC = rd('CLASS12_MISC_EXERCISE_DISPOSITIONS.json');
const SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json');
const NCO = rd('CLASS12_NCERT_ONLY_DISPOSITIONS.json');
const ARCH = rd('CLASS12_ARCHITECTURE_GAP_AUDIT.json');

/** the authored readings, keyed by file → page → entry */
const READ: Record<string, Record<number, J>> = {};
for (let c = 1; c <= 13; c++) {
  const d = JSON.parse(fs.readFileSync(path.join(SRC, `inspection/readings/ch${String(c).padStart(2, '0')}.json`), 'utf8'));
  READ[d.file] = Object.fromEntries(Object.entries(d.pages).map(([k, v]) => [Number(k), v as J]));
}
const FAM: Record<string, string> = {
  INVERSE_SUPERSCRIPT: 'INV', FLATTENED_EXPONENT: 'EXP', MATRIX_OR_DETERMINANT_ARRAY: 'MAT', STACKED_FRACTION_OR_LEIBNIZ: 'FRAC',
  PRIME_DERIVATIVE: 'PRIME', INTEGRAL_WITH_LIMITS: 'INT', RADICAL_OR_SQUARE_FORM: 'RAD', VECTOR_ARROW_HAT: 'VEC', PIECEWISE_BRACE: 'PIECE',
  GREATEST_INTEGER_BRACKET: 'GIF', CONDITIONAL_PROBABILITY_BAR: 'COND', COMPOSITION_RING: 'COMP', LIMIT_SUBSCRIPT: 'LIM',
};

describe('c12.12 source-inspection closure (§15)', () => {
  it('1 · a figure is complete only with label and relationship evidence in a page reading', () => {
    for (const f of VIS.figures as J[]) {
      const reading = READ[f.file]?.[f.pdfPage]?.figures?.[f.figure];
      const has = Boolean(reading?.labels && reading?.relationship);
      expect(f.labelsVerified, f.figure).toBe(has);
      if (f.labelsVerified) expect(f.labelsSeen, f.figure).toBe(reading.labels);
    }
    expect(VIS.labelsVerified).toBe(VIS.requiredFigures);
  });

  it('2 · each required layout has its own contents evidence', () => {
    expect(VIS.requiredLayouts).toBe((VIS.layouts as J[]).length);
    for (const l of VIS.layouts as J[]) {
      expect(l.contentsVerified, l.id).toBe(true);
      const e = READ[l.file][l.pdfPage];
      const inLayouts = e.layouts?.[l.id];
      const inUncaptioned = (e.uncaptionedVisuals ?? []).some((s: string) => s.startsWith(l.id));
      expect(Boolean(inLayouts || inUncaptioned), l.id).toBe(true);
    }
    // the layout denominator grew from discovery, not by fiat
    expect(VIS.denominatorChange['c12.11']).toBe(109);
    expect(VIS.required).toBe(VIS.requiredFigures + VIS.requiredLayouts);
    expect(VIS.layoutsReadButNotInventoried).toEqual([]);
  });

  it('3 · a rendered page is not an inspected page', () => {
    for (const r of PAGE.rows as J[]) {
      const reading = READ[r.file]?.[r.pdfPage];
      if (r.role === 'INSTRUCTIONAL_CHAPTER') {
        expect(r.meaningInspected === 'READ', `${r.file} p${r.pdfPage}`).toBe(Boolean(reading?.meaning));
        expect(/^READ_AT_\d+DPI$/.test(r.visualInspected), `${r.file} p${r.pdfPage}`).toBe(Boolean(reading?.meaning));
      }
      if (['REFERENCE_ANSWERS', 'NON_INSTRUCTIONAL_PRELIMS', 'BLANK_NOTES_PAGE'].includes(r.role)) {
        expect(r.meaningInspected, `${r.file} p${r.pdfPage}`).toMatch(/^NOT_APPLICABLE_/);
      }
    }
    const rendered = rd('inspection/CLASS12_RENDERED_PAGES.json');
    expect(rendered.pages.length).toBeGreaterThan(0); // the old render list is history, not evidence of reading
  });

  it('4 · a multi-page notation record cannot pass on one inspected occurrence', () => {
    for (const r of NOT.records as J[]) {
      const pages = (r.pages as J[]).map((p) => p.pdfPage);
      const read = pages.filter((p) => Boolean(READ[r.file]?.[p]?.notation?.[FAM[r.family]]));
      expect(r.status === 'VISUALLY_VERIFIED', `${r.segment}|${r.family}`).toBe(read.length === pages.length);
      expect(r.verifiedPages).toBe(read.length);
      expect(r.requiredPages).toBe(pages.length);
    }
    expect((NOT.records as J[]).some((r) => r.requiredPages > 1)).toBe(true);
  });

  it('5 · required and verified inventories reconcile exactly', () => {
    expect(VIS.verifiedTotal).toBe(VIS.required);
    expect(NOT.visuallyVerified).toBe(NOT.required);
    expect(NOT.recordPageOccurrencesRead).toBe(NOT.recordPageOccurrences);
    expect(VIS.complete && NOT.complete).toBe(true);
  });

  it('6 · inspection denominators are derived from the records', () => {
    expect(NOT.required).toBe(NOT.records.length);
    expect(NOT.recordPageOccurrences).toBe((NOT.records as J[]).reduce((a, r) => a + r.pages.length, 0));
    const hazard = new Set((NOT.records as J[]).flatMap((r) => r.pages.map((p: J) => `${r.file}#${p.pdfPage}`)));
    expect(NOT.hazardPages).toBe(hazard.size);
    expect(VIS.requiredFigures).toBe(VIS.figures.length);
    const d = PAGE.denominators;
    const inst = (PAGE.rows as J[]).filter((r) => ['INSTRUCTIONAL_CHAPTER', 'INSTRUCTIONAL_SUPPLEMENTARY', 'OPTIONAL_ENRICHMENT_APPENDIX'].includes(r.role));
    expect(d.instructionalPagesRequiringMeaningInspection).toBe(inst.length);
    expect(PAGE.pages).toBe(MAN.denominators.pages.value);
  });

  it('7 · instructional page accounting is complete and reconciles to all pages', () => {
    const d = PAGE.denominators;
    expect(d.instructionalPagesMeaningInspected).toBe(d.instructionalPagesRequiringMeaningInspection);
    expect(d.instructionalPagesRequiringMeaningInspection + d.nonInstructionalNarrativePagesReadAndAccounted
      + d.referenceOrNonInstructionalPagesAccounted).toBe(PAGE.pages);
    expect(d.unresolvedPages).toBe(0);
    expect(PAGE.complete).toBe(true);
    expect((PAGE.rows as J[]).filter((r) => r.role === 'UNRESOLVED')).toEqual([]);
  });

  it('8 · unresolved intent issues cannot be cleared without linked evidence', () => {
    for (const r of [...SI.records, ...SSI.records] as J[]) {
      for (const x of r.resolvedIssues) {
        expect(Array.isArray(x.evidence) && x.evidence.length > 0, r.id).toBe(true);
        for (const e of x.evidence) expect(String(e), r.id).toMatch(/readings|NOTATION_INVENTORY/);
      }
      for (const g of r.governedSourceIssues) expect(g.authoring, `${r.id} ${g.erratum}`).toBeTruthy();
      // a record with figures or notation must have resolved them with evidence, or still list them
      if (r.figures.length) {
        expect(r.resolvedIssues.some((x: J) => /figure labels/.test(x.issue))
          || r.unresolvedIssues.some((x: string) => /figure labels/.test(x)), r.id).toBe(true);
      }
    }
    expect(SI.recordsWithUnresolvedIssues + SSI.recordsWithUnresolvedIssues).toBe(0);
  });

  it('9 · partial CBSE requirements remain future-authoring obligations', () => {
    const partial = (AUD.parents as J[]).filter((p) => p.status !== 'SUBSTANTIVE_SOURCE_MATCH').map((p) => p.parent).sort();
    expect(partial).toEqual(['II.2#05', 'III.4#02', 'IV.1#03', 'IV.1#08']);
    expect((OBL.obligations as J[]).map((o) => o.requirementId).sort()).toEqual(partial);
    for (const o of OBL.obligations as J[]) {
      expect(o.instructionalScope).toBe('REQUIRED_CORE');
      // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
      expect(obligationStateOk(o), o.requirementId).toBe(true);
    }
    expect(JSON.stringify(OBL)).not.toContain('OPTIONAL_ENRICHMENT"');
  });

  it('10 · source errata stay distinguishable from extraction defects', () => {
    const ids = (ERR.entries as J[]).map((e) => e.id);
    for (let i = 1; i <= 9; i++) expect(ids).toContain(`ERR-0${i}`);
    const byId = Object.fromEntries((ERR.entries as J[]).map((e) => [e.id, e]));
    expect(byId['ERR-09'].printed).toContain('Table 2.2(5)');
    for (const e of ERR.entries as J[]) {
      expect(ERR.kinds, e.id).toContain(e.kind);
      expect(e.category, e.id).toBeTruthy();
    }
    expect((ERR.entries as J[]).filter((e) => e.kind === 'EXTRACTION_DEFECT').map((e) => e.id)).toEqual(['ERR-04', 'ERR-05', 'ERR-06', 'ERR-07']);
    for (const e of (ERR.entries as J[]).filter((x) => Number(x.id.slice(4)) >= 10)) {
      expect(e.kind, e.id).not.toBe('EXTRACTION_DEFECT');
      expect(e.evidence[0].renderedPage, e.id).toMatch(/\.pdf p\d+$/);
    }
  });

  it('11 · all 65 sections and 47 subsections remain accounted for', () => {
    expect([SI.count, SSI.count]).toEqual([MAN.denominators.sections.value, MAN.denominators.subsections.value]);
    expect([SI.count, SSI.count]).toEqual([65, 47]);
    expect(SSI.supportingReverification['7.2.1']).toBe('RECLASSIFIED_CBSE_OWNED');
    expect((MISC.chapters as J[]).filter((c) => c.exists)).toHaveLength(12);
    expect(Object.values(NCO.sections as J).flatMap((s: J) => s.fragments).filter((f: J) => f.id.startsWith('1.4/'))
      .every((f: J) => f.instructionalStatus === 'REQUIRED_PREREQUISITE')).toBe(true);
  });

  it('12 · no canonical units or lessons are created', () => {
    // c12.14 (checkpoint 122): decomposition artifacts exist exactly when the owner has authorized decomposition
    for (const f of ['CLASS12_DECOMPOSITION.json', 'CLASS12_GRANULARITY_RISK.json', 'CLASS12_PREREQUISITE_GRAPH.json']) {
      expect(fs.existsSync(path.join(SRC, f)), f).toBe((JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8')).decompositionAuthorization?.status === 'AUTHORIZED'));
    }
    // c12.16 (checkpoint 124, lifecycle-aware): Class-12-named modules exist exactly as the owner's
    // OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT lists them, and none before it
    expect(fs.readdirSync(path.join(root, 'src/curriculum')).filter((f) => /class12/i.test(f)).sort()).toEqual((() => { const sq = JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8')); const pa = sq.learnAuthoringPilotAuthorization; /* c12.18: every owner record counts */ return pa?.status === 'AUTHORIZED' ? [...(sq.effectiveLearnAuthoring ?? pa).authorizedModules].sort() : []; })());
    expect(ARCH.implementsNothing).toBe(true);
    expect(SEQ.scope).toMatch(/SOURCE INSPECTION/);
    if (SEQ.decompositionAuthorization?.status === 'AUTHORIZED') expect(SEQ.scope).toMatch(/CANONICAL INSTRUCTIONAL DECOMPOSITION/);
  });

  it('13 · prior classes remain unchanged and the Class XI gate is untouched', () => {
    expect(SEQ.class11Gate.stateAsRead).toBe('AWAITING_HUMAN_REVIEW');
    expect(SEQ.humanReviewCounts).toEqual({ sent: 0, reviewed: 0, adjudicated: 0, published: 0, source: expect.any(String) });
    // the byte-level freeze digest is pinned in v0840C1211Class12SourceInspection item 17
    expect(fs.readFileSync(path.join(__dirname, 'v0840C1211Class12SourceInspection.test.ts'), 'utf8'))
      .toContain('f3d2f242b5752487cee74e1c19d7acfde44b5df15f990484485c18f531b9b4aa');
  });
});
