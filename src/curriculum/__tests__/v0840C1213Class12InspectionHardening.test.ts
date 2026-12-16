/**
 * v0.84.0-c12.13 checkpoint 121 — Class 12 source-inspection hardening.
 *
 * Nothing here is asserted by hand: every total is recounted from the records,
 * every correction is backed by a stored computation, and closure is shown to
 * FAIL under adversarial mutation of isolated copies (production untouched).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { runInCopy, withIsolatedClass12Copy } from './helpers/isolatedClass12Tools';
import { obligationStateOk } from './helpers/obligationLifecycle'; // c12.24 lifecycle

const root = path.join(__dirname, '../../..');
const SRC = path.join(root, 'class12-source');
const INS = path.join(SRC, 'inspection');
type J = Record<string, any>;
const rd = (p: string): J => JSON.parse(fs.readFileSync(path.join(SRC, p), 'utf8'));
const ERR = rd('CLASS12_SOURCE_ERRATA.json');
const COMP = rd('inspection/CLASS12_ERRATA_COMPUTATIONS.json');
const NOT = rd('CLASS12_NOTATION_INVENTORY.json');
const PROV = rd('inspection/CLASS12_PROVENANCE_AUDIT_C1213.json');
const OBL = rd('CLASS12_AUTHORING_OBLIGATIONS.json');
const REG = rd('CLASS12_POLICY_REGISTER.json');
const SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json');
const ARCH = rd('CLASS12_ARCHITECTURE_GAP_AUDIT.json');
const SCOPE = rd('CLASS12_CBSE_TOPIC_SCOPE.json');
const byId: Record<string, J> = Object.fromEntries((ERR.entries as J[]).map((e) => [e.id, e]));
const q = (id: string) => (REG.questions as J[]).find((x) => x.id === id)!;
const hasPython = (() => { try { execFileSync('python3', ['-V'], { stdio: 'ignore' }); return true; } catch { return false; } })();
const sha = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const reading = (c: number) => JSON.parse(fs.readFileSync(path.join(INS, `readings/ch${String(c).padStart(2, '0')}.json`), 'utf8'));

describe('c12.13 · errata verification ledger (§5–§7)', () => {
  it('1 · every entry carries the full ledger record and printed content is kept apart from the correction', () => {
    // c12.15 (lifecycle-aware): the 56 c12.13 findings must survive unchanged in identity; later checkpoints may only append (ERR-57 …)
    const ids = (ERR.entries as J[]).map((e) => e.id);
    expect(ids.slice(0, 56)).toEqual(Array.from({ length: 56 }, (_, i) => `ERR-${String(i + 1).padStart(2, '0')}`));
    expect(ids.slice(56).every((x, i) => x === `ERR-${57 + i}`)).toBe(true);
    for (const e of ERR.entries as J[]) {
      for (const f of ['id', 'where', 'printed', 'correct', 'evidence', 'verificationBasis', 'classification', 'sourceStatus',
        'authoringConsequence', 'confidence', 'correctionAuthority']) expect(e[f], `${e.id}.${f}`).toBeTruthy();
      expect('unresolved' in e, e.id).toBe(true);
      expect(e.kind, e.id).toBe(e.classification);
      expect(ERR.classificationVocabulary[e.classification], e.id).toBeTruthy();
      expect(['HIGH', 'MEDIUM', 'LOW']).toContain(e.confidence);
      // an extraction artifact's page is correct as printed; every other class separates printed from corrected
      if (e.classification === 'EXTRACTION_DEFECT') expect(e.extracted ?? e.printed, e.id).toBeTruthy();
      else expect(e.printed, e.id).not.toBe(e.correct);
    }
  });

  it('2 · totals are generated from the entries, and not all 55+ are called mathematical errors', () => {
    const count = (k: string) => (ERR.entries as J[]).reduce((m: J, e) => ({ ...m, [e[k]]: (m[e[k]] ?? 0) + 1 }), {});
    expect(ERR.totals.entries).toBe(ERR.entries.length);
    expect(ERR.totals.byClassification).toEqual(count('classification'));
    expect(ERR.totals.bySourceStatus).toEqual(count('sourceStatus'));
    expect(ERR.totals.confirmedPrintedErrors).toBe((ERR.entries as J[]).filter((e) => e.classification.startsWith('PRINTED_')).length);
    expect(ERR.totals.confirmedPrintedErrors).toBeLessThan(ERR.entries.length);
    expect(ERR.notAllMathematicalErrors).toMatch(/only the PRINTED_\* classes/);
    expect(ERR.totals.withUnresolvedElement).toBe((ERR.entries as J[]).filter((e) => e.unresolved).length);
  });

  it('3 · undefined glyph codes are encoding defects, never "printed" errors (ERR-10/16/17/56)', () => {
    for (const id of ['ERR-10', 'ERR-16', 'ERR-17', 'ERR-56']) {
      expect(byId[id].classification, id).toBe('SOURCE_ENCODING_DEFECT');
      expect(byId[id].sourceStatus, id).toBe('RENDERED_ONLY_ENCODING_DEFECT');
      expect(byId[id].unresolved, id).toMatch(/undeterminable|cannot be determined/);
    }
    expect(byId['ERR-56'].where).toMatch(/lemh102\.pdf p2/);
    const r1 = reading(1).pages['11'];
    expect(r1.correctionC1213.superseded.findings[0]).toMatch(/printed '1, if x < 0'/);
    expect(r1.findings[0]).toMatch(/undefined code 0x13/);
  });

  it('4 · every correction cited by the ledger is backed by a computation that holds', () => {
    expect(COMP.allHold).toBe(true);
    expect(COMP.rule).toMatch(/not an official NCERT erratum/);
    const ids = new Set((COMP.checks as J[]).map((c) => c.errId));
    for (const e of ERR.entries as J[]) if (e.computation) {
      const ref = e.computation.ref.split('#')[1];
      expect(ids.has(ref), e.id).toBe(true);
    }
    for (const id of ['ERR-25', 'ERR-32', 'ERR-33', 'ERR-36', 'ERR-45', 'ERR-49', 'ERR-54']) expect(ids.has(id), id).toBe(true);
    for (const c of COMP.checks as J[]) expect(c.allComputationsHold, c.errId).toBe(true);
  });

  it('5 · mandatory checks: ERR-25, 32, 33, 36, 45, 49 resolved as required', () => {
    expect(byId['ERR-25'].authoringConsequence).toMatch(/f\(c\) ≥ f\(x\) for all x ∈ I/);
    expect(byId['ERR-25'].authoringConsequence).toMatch(/strict/);
    expect(byId['ERR-25'].authoringConsequence).toMatch(/local/);
    expect(byId['ERR-32'].printedAndCorrect).not.toMatch(/to be confirmed/);
    expect(byId['ERR-32'].printedAndCorrect).toMatch(/y = 1 \+ Ce\^\(−x\)/);
    expect(byId['ERR-33'].printedAndCorrect).toMatch(/renderer-independent/);
    expect(byId['ERR-36'].correctionAuthority).toMatch(/PRAGATI_PROPOSED/);
    expect(byId['ERR-36'].printedAndCorrect).toMatch(/NCERT's intended option is unknown/);
    expect(byId['ERR-36'].printedAndCorrect).not.toMatch(/evidently intended/);
    expect(byId['ERR-45'].verificationBasis).toMatch(/EMBEDDED/);
    expect(byId['ERR-49'].printed).toMatch(/a⃗₂ × a⃗₁/);
    expect(byId['ERR-49'].correct).toMatch(/a⃗₂ − a⃗₁/);
  });

  it('6 · ERR-54 is a teaching gap; the binomial distribution is not added to required scope', () => {
    expect(byId['ERR-54'].classification).toBe('TEACHING_GAP');
    expect(byId['ERR-54'].printedAndCorrect).toMatch(/not out-of-scope knowledge/);
    expect(JSON.stringify(SCOPE)).not.toMatch(/[Bb]inomial/);
    const c = (COMP.checks as J[]).find((x) => x.errId === 'ERR-54')!;
    expect(c.computations[2].value).toBeCloseTo(0.012795, 5);
    // c12.14: no unit is a binomial-distribution unit
    if (fs.existsSync(path.join(SRC, 'CLASS12_DECOMPOSITION.json')))
      expect(JSON.stringify(rd('CLASS12_DECOMPOSITION.json').records.map((u: J) => [u.title, u.objective]))).not.toMatch(/[Bb]inomial distribution/);
  });

  it.skipIf(!hasPython)('7 · the computations regenerate byte-identically', () => {
    const f = path.join(INS, 'CLASS12_ERRATA_COMPUTATIONS.json');
    const before = sha(f);
    // c12.19: regenerate in an isolated copy; the archived record is only read
    const regenerated = withIsolatedClass12Copy(root, (tmp) => {
      runInCopy(tmp, 'errataComputations');
      return sha(path.join(tmp, 'class12-source/inspection/CLASS12_ERRATA_COMPUTATIONS.json'));
    });
    expect(regenerated).toBe(before);
  });
});

describe('c12.13 · notation evidence contract (§3)', () => {
  it('8 · every detected occurrence is backed by family-specific semantics, with granularity stated', () => {
    const c = NOT.evidenceContract;
    expect(c.familyReadingsRejected).toBe(0);
    expect(c.granularity).toBe('PAGE_FAMILY');
    expect(c.expressionLevel).toBe(false);
    const occ = (NOT.records as J[]).flatMap((r) => r.occurrences);
    expect(occ.length).toBe(976);
    for (const o of occ) expect(['FAMILY_SEMANTICS_STATED', 'FALSE_POSITIVE_ACCOUNTED'], String(o.pdfPage)).toContain(o.evidence);
    expect(NOT.visuallyVerified).toBe(289);
  });

  it.skipIf(!hasPython)('9 · generic, empty and family-inappropriate strings are rejected', () => {
    const cases: Array<[string, string, boolean]> = [
      ['INT', 'checked', false], ['INT', 'verified.', false], ['INT', 'Verified on the page', false], ['INT', '', false],
      ['INT', 'indefinite', false], ['INT', '∫₀¹ x dx with bounds 0 and 1', true],
      ['MAT', 'matrix present', false], ['MAT', '[1 2; 3 4]', true],
      ['FRAC', 'fraction', false], ['FRAC', 'dy/dx stacked', true],
      ['RAD', 'radical ok', false], ['RAD', '√(x² + a²) over the whole quadratic', true],
      ['VEC', 'see above', false], ['VEC', 'a⃗ vector vs scalar a', true],
      ['INV', 'looks fine', false], ['INV', 'sin⁻¹ inverse, not reciprocal', true],
      ['PIECE', 'FALSE POSITIVE', false], ['PIECE', 'FALSE POSITIVE: the "if x" is a parametric condition, no brace printed', true],
      ['PRIME', 'derivative', false], ['PRIME', "f′(x), first order", true],
      ['LIM', 'limit', false], ['LIM', 'x → 0⁺ one-sided', true],
    ];
    const prog = `import json,sys\nsys.dont_write_bytecode = True\nsys.path.insert(0,${JSON.stringify(path.join(root, 'tools/class12'))})\nimport notationContract as NC\n` +
      `print(json.dumps([NC.assess(k,t)[0] for k,t,_ in json.loads(sys.argv[1])]))`;
    const got = JSON.parse(execFileSync('python3', ['-I', '-c', prog, JSON.stringify(cases)], { encoding: 'utf8' }));
    expect(got).toEqual(cases.map((x) => x[2]));
  });

  it('10 · re-read pages keep their superseded weak readings', () => {
    const p = reading(7).pages['9'];
    expect(p.correctionC1213.supersededNotation.INT).toBe('indefinite');
    expect(p.notation.INT).toMatch(/dx/);
  });
});

describe('c12.13 · adversarial mutation (§4)', () => {
  it.skipIf(!hasPython)('11 · closure fails under every mutation of an isolated copy; production is untouched', () => {
    const out = JSON.parse(execFileSync('python3', ['-I', path.join(root, 'tools/class12/mutationHarness.py')],
      { cwd: root, encoding: 'utf8', maxBuffer: 1 << 24 }));
    expect(out.baseline.closes).toBe(true);
    expect(out.productionUntouched).toBe(true);
    const names = (out.mutations as J[]).map((m) => m.mutation);
    for (const n of ['deleted_family_reading', 'generic_reading_text', 'figure_label_emptied', 'wrong_source_page_id',
      'layout_contents_removed', 'instructional_page_without_meaning', 'multipage_record_missing_one_page']) expect(names).toContain(n);
    for (const m of out.mutations as J[]) expect(m.closureFails, m.mutation).toBe(true);
    expect(out.ok).toBe(true);
  }, 240_000);

  it('12 · the stored mutation report agrees and no mutated text reached production', () => {
    const rep = rd('inspection/CLASS12_MUTATION_TEST_REPORT.json');
    expect(rep.ok).toBe(true);
    const ch07 = JSON.stringify(reading(7));
    expect(ch07).not.toContain('verified on the rendered page');
    expect(JSON.stringify(reading(5).pages['6'].figures['Fig 5.3'].labels)).not.toBe('""');
  });
});

describe('c12.13 · provenance audit (§2)', () => {
  it('13 · risk-stratified sample meets per-chapter minima with real file digests', () => {
    const per = PROV.auditedPerChapter;
    for (let c = 1; c <= 6; c++) expect(per[String(c)], `ch${c}`).toBeGreaterThanOrEqual(3);
    expect(per['7']).toBeGreaterThanOrEqual(6);
    for (const [f, d] of Object.entries(PROV.fileDigests)) expect(sha(path.join(SRC, 'pdfs', f)), f).toBe(d);
    for (const p of PROV.pages as J[]) {
      expect(p.folio).toBeGreaterThan(0);
      expect(p.matches).toBe(p.claimCount - p.discrepancies.filter((d: J) => d.severity !== 'NONE').length);
      expect(p.chapter <= 6 || p.pdfPage <= 40).toBe(true);
    }
    const old = new Set(['lemh101.pdf:8', 'lemh104.pdf:10', 'lemh106.pdf:25', 'lemh103.pdf:33']);
    expect((PROV.pages as J[]).filter((p) => !old.has(`${p.file}:${p.pdfPage}`)).length).toBe(PROV.pages.length);
  });

  it('14 · sampling is never presented as exhaustive and the disclosure stands', () => {
    expect(PROV.exhaustive).toBe(false);
    expect(PROV.limits).toMatch(/does not prove/);
    expect(rd('inspection/readings/PROVENANCE.json').chapters01to07pages01to40.status).toBe('ACCEPTED_WITH_DISCLOSED_PROVENANCE');
    expect(fs.existsSync(path.join(INS, 'readings/PROVENANCE_AUDIT_C1213.json'))).toBe(false);
    const h = rd('inspection/history/PROVENANCE_AUDIT_C1213_DRAFT_UNATTRIBUTED.json');
    expect(h.disclosure).toMatch(/NOT counted as evidence/);
    expect(PROV.discrepanciesBySeverity.MEDIUM).toBeGreaterThan(0);
    expect(PROV.expansion.result).toMatch(/exactly 7 pages, 18 occurrences/);
  });
});

describe('c12.13 · obligations, architecture, sequencing and freeze (§8–§12)', () => {
  it('15 · the four obligations stay open and required, with syllabus basis and gap kind', () => {
    expect(OBL.count).toBe(4);
    for (const o of OBL.obligations as J[]) {
      // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
      expect(obligationStateOk(o), o.requirementId).toBe(true);
      expect(o.instructionalScope).toBe('REQUIRED_CORE');
      expect(o.dispositionC1213.syllabusQuoteVerified).toBe(true);
    }
    const ext = (OBL.obligations as J[]).find((o) => o.requirementId === 'IV.1#08')!;
    expect(ext.dispositionC1213.cbseExplicit).toBe(false);
    // raised OPEN in c121; decided by the owner in c122 (history preserved)
    expect(q('C12-Q7').history.map((h: J) => h.status)).toContain('OPEN_OWNER_DECISION');
    expect(['OPEN_OWNER_DECISION', 'OWNER_DECISION_RECORDED']).toContain(q('C12-Q7').status);
    expect(JSON.stringify(rd('CLASS12_CBSE_REREAD.json'))).not.toMatch(/[Ee]xternal/);
  });

  it('16 · architecture stays 4/12/10/1, records tradeoffs only, implements nothing', () => {
    expect(ARCH.counts).toEqual({ REUSABLE: 4, EXTENDABLE: 12, NEW_MODEL_REQUIRED: 10, UNRESOLVED: 1 });
    const t = ARCH.semanticArchitectureTradeoffsC1213;
    expect(t.options.map((o: J) => o.option)).toEqual(['SHARED_TYPED_EXPRESSION_ARCHITECTURE', 'NARROW_SEMANTIC_MODELS', 'HYBRID']);
    // undecided in c121; the owner selected HYBRID in c122 as a direction only
    if (t.decided) expect(t.ownerDecisionC1214.implemented).toBe(false);
    expect(ARCH.implementsNothing).toBe(true);
    expect(q('C12-Q4').status).toBe('OPEN');
  });

  it('17 · the c121 authorization record (NOT_AUTHORIZED + exact decision) is preserved in history', () => {
    expect(SEQ.class11Gate.stateAsRead).toBe('AWAITING_HUMAN_REVIEW');
    // c121 recorded NOT_AUTHORIZED and the exact decision needed; c122 records the owner's authorization (history kept)
    const a = SEQ.decompositionAuthorization;
    if (a.status === 'NOT_AUTHORIZED') expect(a.exactOwnerDecisionNeeded).toMatch(/CLASS_12_DECOMPOSITION_START/);
    else expect(a.history[0]).toEqual(expect.objectContaining({ checkpoint: '121', status: 'NOT_AUTHORIZED' }));
    expect(q('C12-Q8').history.map((h: J) => h.status)).toContain('OPEN_OWNER_DECISION');
    // c12.16 (checkpoint 124, lifecycle-aware): Class-12-named modules exist exactly as the owner's
    // OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT lists them, and none before it
    expect(fs.readdirSync(path.join(root, 'src/curriculum')).filter((f) => /class12/i.test(f)).sort()).toEqual((() => { const sq = JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8')); const pa = sq.learnAuthoringPilotAuthorization; /* c12.18: every owner record counts */ return pa?.status === 'AUTHORIZED' ? [...(sq.effectiveLearnAuthoring ?? pa).authorizedModules].sort() : []; })());
  });

  it('18 · Class 11 freeze verified from the actual files', () => {
    const r = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
    const fin = r('class11-source/CLASS11_FINAL_STATUS_MATRIX.json');
    expect([fin.requiredUnits, fin.authoredArtifacts, fin.requiredCoverage]).toEqual([93, 90, '93 / 93']);
    expect([fin.sentForHumanReview, fin.humanReviewed, fin.adjudicated, fin.published]).toEqual([0, 0, 0, 0]);
    expect(r('class11-source/CLASS11_REQUIRED_AUTHORING_QUEUE.json').queue).toEqual([]);
    const led = r('class11-source/CLASS11_COMPLETENESS_LEDGER.json');
    expect([led.units, led.covered, led.artifacts]).toEqual([93, 93, 90]);
    expect(r('class11-review/WAVE1_REVIEW_INTAKE.json').totals).toEqual({ prepared: 25, sent: 0, humanReviewed: 0, adjudicated: 0, published: 0 });
    expect(fs.readdirSync(path.join(root, 'class11-review/packets')).length).toBe(25);
  });
});
