/**
 * v0.84.0-c12.14 checkpoint 122 — Class 12 canonical instructional decomposition.
 *
 * Every assertion is recomputed from the generated records and their inputs.
 * Planned unit coverage is never treated as authored Learn coverage.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { C12_17_HARDENING_FOOTPRINT, C12_18_BATCH_FOOTPRINT, C12_19_EXACT_CORE_FOOTPRINT, C12_20_INVERSE_TRIG_FOOTPRINT, C12_22_MATRICES_FOOTPRINT, C12_24_DETERMINANTS_FOOTPRINT, C12_25_HARDENING_FOOTPRINT, C12_26_CALCULUS_PILOT_FOOTPRINT, C12_28_CALCULUS_BATCH2_FOOTPRINT, PILOT_SOURCE_FOOTPRINT } from '../class12Pilot'; // c12.28: + C12_28_CALCULUS_BATCH2_FOOTPRINT
import { runInCopy, withIsolatedClass12Copy } from './helpers/isolatedClass12Tools';
import { obligationStateOk } from './helpers/obligationLifecycle'; // c12.24 lifecycle

/** c12.15 non-test src, minus the declared pilot footprint (computed from pragati-c12_15-decomposition-HARDENED.zip). */
const C1215_MINUS_FOOTPRINT: [number, string] = [381, 'fb18cbd21de3b42bcb9cb2af36970f171620d4dc929bec8200dab5a319b37368'];
/** c12.17: c12.15 non-test src minus BOTH footprints (computed from the c12.15 archive). */
const C1215_MINUS_FOOTPRINTS_C1217: [number, string] = [371, 'bd8922c798b00e2b36b4763f6e698008f7588c1a4280344f4f1882dd19b5e138'];
// c12.20: coordinateGeometry.ts (which existed at c12.15) joins the declared footprint, so the source pin is
// recomputed from the c12.19 archive (pragati-c12_19-relations-HARDENED-exact-core.zip, sha256 dcd65bf6…) minus
// all footprints through c12.20. The same archive minus the c12.19 footprints reproduces the c12.17 pin above.
const C1215_MINUS_FOOTPRINTS_C1220: [number, string] = [370, 'b83d101a7ddf41eb557a10d8f01b86cdcfc76e0e8f77029d7d6b3bf88aa13dba'];

const root = path.join(__dirname, '../../..');
const SRC = path.join(root, 'class12-source');
type J = Record<string, any>;
const rd = (p: string): J => JSON.parse(fs.readFileSync(path.join(SRC, p), 'utf8'));
const DEC = rd('CLASS12_DECOMPOSITION.json');
const ACC = rd('CLASS12_SOURCE_SCOPE_ACCOUNTING.json');
const COV = rd('CLASS12_REQUIREMENT_UNIT_COVERAGE.json');
const GRAPH = rd('CLASS12_PREREQUISITE_GRAPH.json');
const GRAN = rd('CLASS12_GRANULARITY_RISK.json');
const TRANS = rd('CLASS11_TO_CLASS12_TRANSITION_AUDIT.json');
const AMAP = rd('CLASS12_ARCHITECTURE_REQUIREMENTS_MAP.json');
const SAFE = rd('CLASS12_ERRATA_UNIT_SAFEGUARDS.json');
const QUEUE = rd('CLASS12_AUTHORING_QUEUE.json');
const SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json');
const REG = rd('CLASS12_POLICY_REGISTER.json');
const OBL = rd('CLASS12_AUTHORING_OBLIGATIONS.json');
const ARCH = rd('CLASS12_ARCHITECTURE_GAP_AUDIT.json');
const SI = rd('CLASS12_SECTION_INTENTS.json');
const SSI = rd('CLASS12_SUBSECTION_INTENTS.json');
const AUD = rd('CLASS12_ATOMIC_AUDIT.json');
const ERR = rd('CLASS12_SOURCE_ERRATA.json');
const UNITS = DEC.records as J[];
const byId: Record<string, J> = Object.fromEntries(UNITS.map((u) => [u.unitId, u]));
const q = (id: string) => (REG.questions as J[]).find((x) => x.id === id)!;
const hasPython = (() => { try { execFileSync('python3', ['-V'], { stdio: 'ignore' }); return true; } catch { return false; } })();
const sha = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const C11 = JSON.parse(fs.readFileSync(path.join(root, 'class11-source/CLASS11_DECOMPOSITION.json'), 'utf8')) as J[];

describe('c12.14 · owner decisions and authorization', () => {
  it('1 · canonical decomposition is explicitly authorized, and only decomposition', () => {
    const a = SEQ.decompositionAuthorization;
    expect(a.status).toBe('AUTHORIZED');
    expect(a.record).toBe('OWNER_AUTHORIZED_CLASS_12_CANONICAL_DECOMPOSITION_WITH_CLASS_11_REVIEW_DEFERRED');
    expect(a.doesNotAuthorize).toEqual(expect.arrayContaining(['Class 12 Learn authoring', 'implementation of semantic models', 'deployment',
      'Class 11 publication', 'fabricated human-review outcomes']));
    expect(q('C12-Q8').status).toBe('OWNER_DECISION_RECORDED');
    expect(q('C12-Q8').current).toBe(a.record);
    expect(q('C12-Q8').history.map((h: J) => h.status)).toEqual(['OPEN_OWNER_DECISION', 'OWNER_DECISION_RECORDED']);
    expect(DEC.authorization).toBe(a.record);
  });

  it('2 · Class 11 review state is unchanged and not classified', () => {
    expect(SEQ.class11Gate.stateAsRead).toBe('AWAITING_HUMAN_REVIEW');
    const gate = JSON.parse(fs.readFileSync(path.join(root, 'class11-review/CLASS12_GATE.json'), 'utf8'));
    expect(gate.state).toBe('AWAITING_HUMAN_REVIEW');
    expect(sha(path.join(root, 'class11-review/CLASS12_GATE.json'))).toBe(SEQ.class11Gate.sha256);
    expect(JSON.stringify(SEQ)).not.toMatch(/"(CLEAR|MANAGEABLE|BLOCKING)"/);
    expect(SEQ.decompositionAuthorization.class11ReviewDeferred).toBe(true);
  });

  it('9 · external division is required by an owner decision, never by a claimed CBSE statement', () => {
    expect(q('C12-Q7').status).toBe('OWNER_DECISION_RECORDED');
    expect(q('C12-Q7').cbseExplicitlyNamesExternalDivision).toBe(false);
    expect(q('C12-Q7').ownerDecision.notClaimed).toMatch(/does not explicitly name external division/);
    const o = (OBL.obligations as J[]).find((x) => x.requirementId === 'IV.1#08')!;
    expect(o.dispositionC1213.cbseExplicit).toBe(false);
    expect(o.dispositionC1213.ownerDecision.scope).toMatch(/REQUIRED/);
    expect(o.status).toBe('OPEN_AUTHORING_OBLIGATION');
    expect(JSON.stringify(rd('CLASS12_CBSE_REREAD.json'))).not.toMatch(/[Ee]xternal/);
    expect(byId['C12-VEC-06'].cbse.primaryRequirements).toContain('IV.1#08.b');
  });

  it('18 · hybrid architecture is a direction only; nothing beyond the authorized pilot minimum is implemented', () => {
    const d = ARCH.semanticArchitectureTradeoffsC1213.ownerDecisionC1214;
    expect(d.selected).toBe('HYBRID_TYPED_EXPRESSION_CORE_AND_DOMAIN_SPECIFIC_SEMANTIC_MODELS');
    expect([d.status, d.implemented]).toEqual(['DESIGN_DIRECTION_ONLY', false]);
    expect(ARCH.counts).toEqual({ REUSABLE: 4, EXTENDABLE: 12, NEW_MODEL_REQUIRED: 10, UNRESOLVED: 1 });
    // c12.16 (checkpoint 124, lifecycle-aware): before the owner's pilot authorization nothing was implemented;
    // after it, exactly the pilot minimum is, and every other non-test source file is untouched.
    const pilot = SEQ.learnAuthoringPilotAuthorization?.status === 'AUTHORIZED';
    expect([AMAP.implemented, AMAP.notAComputerAlgebraSystem]).toEqual([pilot ? 'PILOT_MINIMUM_ONLY' : false, true]);
    expect(TRANS.implementsNothing).toBe(true);
    expect(q('C12-Q9').implemented).toBe(pilot ? 'PILOT_MINIMUM_ONLY' : false);
    expect(q('C12-Q4').status).toBe('OPEN');
    const files: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) { if (e.name !== '__tests__') walk(path.join(d, e.name)); } else files.push(path.join(d, e.name)); } };
    walk(path.join(root, 'src'));
    // c12.17: the hardening footprint is declared too (build-time draft protection, figure layout).
    const footprint = new Set<string>(pilot ? [...PILOT_SOURCE_FOOTPRINT.created, ...PILOT_SOURCE_FOOTPRINT.changed,
      ...C12_17_HARDENING_FOOTPRINT.created, ...C12_17_HARDENING_FOOTPRINT.changed,
      // c12.18: the Relations-and-Functions batch adds two files and changes none outside the footprints above
      ...C12_18_BATCH_FOOTPRINT.created, ...C12_18_BATCH_FOOTPRINT.changed,
      // c12.19: the shared exact Rational core (one created file)
      ...C12_19_EXACT_CORE_FOOTPRINT.created, ...C12_19_EXACT_CORE_FOOTPRINT.changed,
      // c12.20: the coordinateGeometry migration and the Chapter 2 modules
      ...C12_20_INVERSE_TRIG_FOOTPRINT.created, ...C12_20_INVERSE_TRIG_FOOTPRINT.changed,
      // c12.22: Matrices completion (created files only; every changed file is inside an earlier footprint)
      ...C12_22_MATRICES_FOOTPRINT.created, ...C12_22_MATRICES_FOOTPRINT.changed,
      // c12.24: Determinants completion (created files only; matrix.ts and class12Pilot.ts are inside earlier footprints)
      ...C12_24_DETERMINANTS_FOOTPRINT.created, ...C12_24_DETERMINANTS_FOOTPRINT.changed,
      // c12.25 (lifecycle-aware, checkpoint 133): the determinants hardening creates one shared renderer helper
      ...C12_25_HARDENING_FOOTPRINT.created, ...C12_25_HARDENING_FOOTPRINT.changed,
      // c12.26 (lifecycle-aware, checkpoint 134): the calculus pilot's created files
      ...C12_26_CALCULUS_PILOT_FOOTPRINT.created, ...C12_26_CALCULUS_PILOT_FOOTPRINT.changed,
      // c12.28 (lifecycle-aware, checkpoint 136): the calculus batch 2 — Option A checker, parametric curve family, two lessons,
      // and the shared files it changes (declared in class12Pilot.ts C12_28_CALCULUS_BATCH2_FOOTPRINT)
      ...C12_28_CALCULUS_BATCH2_FOOTPRINT.created, ...C12_28_CALCULUS_BATCH2_FOOTPRINT.changed] : []);
    const rel = files.map((x) => path.relative(path.join(root, 'src'), x).split(path.sep).join('/')).filter((f) => !footprint.has(f)).sort();
    const h = crypto.createHash('sha256');
    for (const f of rel) { h.update(f); h.update(Buffer.from([0])); h.update(fs.readFileSync(path.join(root, 'src', f))); }
    // c12.15: 392 files, 625039de…50c7. c12.16: the same tree minus the declared pilot footprint, pinned from the c12.15 archive.
    void C1215_MINUS_FOOTPRINT; // the c12.16 pin, superseded by the c12.17 one below (kept for the record)
    void C1215_MINUS_FOOTPRINTS_C1217; // superseded at c12.20 (kept for the record)
    expect([rel.length, h.digest('hex')]).toEqual(pilot ? C1215_MINUS_FOOTPRINTS_C1220 : [392, '625039de1727075a1a6b4eb6d738cc6e0075e6bc3f19d73ab11ac202960d50c7']);
    for (const f of [...PILOT_SOURCE_FOOTPRINT.created, ...C12_17_HARDENING_FOOTPRINT.created, ...C12_18_BATCH_FOOTPRINT.created, ...C12_19_EXACT_CORE_FOOTPRINT.created, ...C12_20_INVERSE_TRIG_FOOTPRINT.created, ...C12_22_MATRICES_FOOTPRINT.created, ...C12_24_DETERMINANTS_FOOTPRINT.created, ...C12_25_HARDENING_FOOTPRINT.created, ...C12_26_CALCULUS_PILOT_FOOTPRINT.created, ...C12_28_CALCULUS_BATCH2_FOOTPRINT.created]) /* c12.28: + batch 2 created files */ expect(files.map((x) => path.relative(path.join(root, 'src'), x).split(path.sep).join('/'))).toContain(f);
  });
});

describe('c12.14 · units and accounting', () => {
  it('3 · unit IDs are unique and every unit carries the full schema', () => {
    const ids = UNITS.map((u) => u.unitId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEC.units).toBe(ids.length);
    for (const u of UNITS) {
      for (const f of ['chapter', 'title', 'objective', 'sourceOwnership', 'cbse', 'mathematicalObjects', 'mathematicalActions', 'conceptualDemand',
        'proceduralDemand', 'proofExpectation', 'representation', 'prerequisites', 'misconceptionRisks', 'assessmentStatus', 'instructionalStatus',
        'risk', 'errataRefs', 'authoringObligationRefs', 'authoringReadiness', 'boundaryRationale']) expect(u[f], `${u.unitId}.${f}`).toBeDefined();
      expect('restrictions' in u && 'summativeEligible' in u).toBe(true);
      expect(u.unitId).toMatch(/^C12-[A-Z0-9]+-\d{2}$/);
      expect(u.objective.length, u.unitId).toBeGreaterThan(40);
      expect(u.boundaryRationale.length, u.unitId).toBeGreaterThanOrEqual(30);
    }
    const counted = UNITS.reduce((m: J, u) => ({ ...m, [u.chapter]: (m[u.chapter] ?? 0) + 1 }), {});
    expect(DEC.distributions.byChapter).toEqual(Object.fromEntries(Object.entries(counted).map(([k, v]) => [String(k), v])));
  });

  it('4 · all 65 sections are accounted for, none silently', () => {
    expect(ACC.sections).toBe(65);
    expect(ACC.sectionRecords.map((s: J) => s.section).sort()).toEqual((SI.records as J[]).map((s) => s.id).sort());
    for (const s of ACC.sectionRecords as J[]) {
      expect(s.disposition, s.section).toBeTruthy();
      if (s.disposition === 'INTRODUCTORY_CONTEXT') expect(s.justification, s.section).toMatch(/CLASS12_INTRODUCTION_DISPOSITIONS/);
      if (s.disposition.startsWith('CANONICAL_UNITS')) expect(s.units.length + s.fragments.length, s.section).toBeGreaterThan(0);
    }
    // introductions were not all dismissed: definitional/recall introductions feed units
    const intro = (ACC.sectionRecords as J[]).filter((s) => s.introductionDisposition);
    expect(intro.length).toBe(13);
    expect(intro.filter((s) => s.disposition === 'INTRODUCTORY_CONTEXT').every((s) => /MOTIVAT/.test(s.introductionDisposition))).toBe(true);
    expect(intro.filter((s) => s.disposition === 'CANONICAL_UNITS').length).toBeGreaterThan(0);
  });

  it('5 · all 47 subsections map to canonical units', () => {
    expect(ACC.subsections).toBe(47);
    expect(ACC.subsectionRecords.map((s: J) => s.subsection).sort()).toEqual((SSI.records as J[]).map((s) => s.id).sort());
    for (const s of ACC.subsectionRecords as J[]) expect(s.units.length, s.subsection).toBeGreaterThan(0);
  });

  it('6 · every one of the 185 CBSE child requirements has exactly one planned unit', () => {
    expect(COV.children).toBe(185);
    expect(COV.parents).toBe(83);
    expect(COV.childrenWithPlannedUnit).toBe(185);
    expect(COV.unresolvedScopeIssues).toEqual([]);
    expect((COV.records as J[]).map((r) => r.child).sort()).toEqual((AUD.children as J[]).map((c) => c.child).sort());
    const owned = UNITS.flatMap((u) => u.cbse.primaryRequirements);
    expect(owned.length).toBe(185);
    expect(new Set(owned).size).toBe(185);
    expect(COV.coverageRule).toMatch(/NOT authored Learn coverage/);
  });

  it('7 · no false NCERT ownership: each child is owned by a unit citing the scope that teaches it', () => {
    for (const r of COV.records as J[]) {
      expect(r.ncertOwnershipConsistent, r.child).toBe(true);
      const u = byId[r.primaryUnit];
      const scopes = [u.sourceOwnership.primary.scope, ...u.sourceOwnership.additional.map((a: J) => a.scope)];
      expect(scopes.some((s: string) => s === r.ncertTeachSegment || s.startsWith(r.ncertTeachSegment + '.') || r.ncertTeachSegment.startsWith(s + '.')), r.child).toBe(true);
    }
    for (const u of UNITS) expect(u.sourceOwnership.primary.file).toMatch(/^lemh\d{3}\.pdf$/);
  });

  it('8 · assessment and instructional statuses are independent and reconciled', () => {
    const pre = UNITS.filter((u) => u.instructionalStatus === 'REQUIRED_PREREQUISITE');
    expect(pre.map((u) => u.unitId).sort()).toEqual(['C12-REL-05', 'C12-REL-06']);
    for (const u of pre) expect(u.assessmentStatus).toBe('NOT_SUMMATIVE_SCOPE');
    for (const u of UNITS) {
      if (u.cbse.primaryRequirements.length) expect(u.assessmentStatus, u.unitId).toBe('SUMMATIVE_CORE');
      expect(u.summativeEligible).toBe(u.assessmentStatus.startsWith('SUMMATIVE'));
      expect(u.assessmentStatus).not.toBe('FORMATIVE_ONLY');
      expect(u.instructionalStatus).not.toBe('OPTIONAL_ENRICHMENT'); // optional material has no-unit dispositions
    }
    // not-summative ≠ optional; supporting scope is still required core
    expect(byId['C12-INT-04'].instructionalStatus).toBe('REQUIRED_CORE');
    expect(byId['C12-INT-04'].assessmentStatus).toBe('SUMMATIVE_SUPPORTING');
    // Lab Manual: required but deferred; no activity units
    expect(UNITS.some((u) => /activit|lab manual/i.test(u.title))).toBe(false);
    expect(DEC.statusVocabulary.independence).toMatch(/Lab Manual activity work is a required, deferred/);
  });

  it('10 · the four obligations are assigned to the units that own them and remain open', () => {
    const want: Record<string, string> = { 'II.2#05': 'C12-DET-06', 'III.4#02': 'C12-AOI-02', 'IV.1#03': 'C12-VEC-03', 'IV.1#08': 'C12-VEC-06' };
    expect(OBL.count).toBe(4);
    for (const o of OBL.obligations as J[]) {
      expect(o.assignedUnits).toEqual([want[o.requirementId]]);
      // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
      expect(obligationStateOk(o), o.requirementId).toBe(true);
      expect(byId[want[o.requirementId]].authoringObligationRefs).toContain(o.requirementId);
    }
    // consistency analysis is kept apart from inverse-method solving
    expect(byId['C12-DET-06'].cbse.primaryRequirements).toEqual(['II.2#05.a', 'II.2#05.b', 'II.2#05.c']);
    expect(byId['C12-DET-07'].cbse.primaryRequirements).toEqual(['II.2#06.a', 'II.2#06.b']);
    expect(byId['C12-DET-07'].restrictions).toMatch(/unique solution/);
  });

  it('12 · no silent source omissions: fragments and unnumbered segments all have dispositions', () => {
    expect(ACC.silentOmissions).toEqual([]);
    const frag = (ACC.sectionRecords as J[]).flatMap((s) => s.fragments);
    expect(frag.map((f: J) => f.fragment).sort()).toEqual(['1.4/F1', '1.4/F2', '2.3/F1', '2.3/F2']);
    expect(frag.find((f: J) => f.fragment === '2.3/F2').disposition).toBe('OPTIONAL_ENRICHMENT');
    for (const f of frag) expect(f.disposition, f.fragment).toBeTruthy();
    for (const s of ACC.unnumberedRecords as J[]) expect(s.disposition, s.segment).toBeTruthy();
    const unn = ACC.unnumberedRecords as J[];
    expect(unn.find((s) => s.segment === 'SUPPLEMENTARY_MATERIAL')!.disposition).toBe('OPTIONAL_ENRICHMENT');
    expect(unn.filter((s) => s.kind === 'APPENDICES').every((s) => s.disposition === 'OPTIONAL_ENRICHMENT')).toBe(true);
    expect(unn.filter((s) => s.kind === 'MISC_EXERCISE').length).toBe(12);
  });

  it('13 · no arbitrary unit-count target: every unit carries a split/merge rationale and the count follows from accounting', () => {
    // c12.15: the c12.14 assertion that the unit count differs from unrelated denominators was removed (brief §18) —
    // coincidental inequality proves nothing. The count must instead follow from per-unit rationales and source accounting.
    expect(DEC.unitCountRule).toMatch(/not derived from chapters, sections, subsections or CBSE requirements/);
    expect(DEC.units).toBe(UNITS.length);
    for (const u of UNITS) expect(u.boundaryRationale.length, u.unitId).toBeGreaterThanOrEqual(30);
    const cited = new Set(UNITS.flatMap((u) => [u.sourceOwnership.primary.scope, ...u.sourceOwnership.additional.map((a: J) => a.scope)]));
    for (const s of ACC.subsectionRecords as J[]) expect(cited.has(s.subsection), s.subsection).toBe(true);
    for (const s of ACC.sectionRecords as J[]) expect(cited.has(s.section) || s.fragments.some((f: J) => f.units.length) || !!s.justification, s.section).toBe(true);
    // split/merge evidence: some sections hold several units, some units span several scopes
    expect(GRAN.caseCounts.SHARED_SOURCE_KEY).toBeGreaterThan(0);
    expect(GRAN.caseCounts.UNIT_SPANS_MULTIPLE_SCOPES).toBeGreaterThan(0);
  });
});

describe('c12.14 · graph, granularity, safeguards, queue', () => {
  it('11 · the prerequisite graph is valid', () => {
    const v = GRAPH.validation;
    expect([v.allIdsResolve, v.acyclic, v.noSelfDependencies, v.noBlanketDependencies, v.everyEdgeHasRationale]).toEqual([true, true, true, true, true]);
    const c11 = new Set(C11.map((u) => u.unitId));
    const c12 = new Set(UNITS.map((u) => u.unitId));
    for (const e of GRAPH.edges as J[]) {
      expect(c11.has(e.from) || c12.has(e.from), e.from).toBe(true);
      expect(c12.has(e.to)).toBe(true);
      expect(e.from).not.toBe(e.to);
      expect(['REQUIRED', 'HELPFUL']).toContain(e.strength);
      expect(e.rationale.length).toBeGreaterThanOrEqual(12);
    }
    // independent cycle check
    const adj: Record<string, string[]> = {};
    for (const e of GRAPH.edges as J[]) (adj[e.from] ??= []).push(e.to);
    const state: Record<string, number> = {};
    const dfs = (n: string): boolean => { state[n] = 1; for (const m of adj[n] ?? []) { if (state[m] === 1) return false; if (!state[m] && !dfs(m)) return false; } state[n] = 2; return true; };
    for (const n of Object.keys(adj)) if (!state[n]) expect(dfs(n)).toBe(true);
    // brief §15 dependencies are present with real Class 11 IDs
    const has = (f: string, t: string) => (GRAPH.edges as J[]).some((e) => e.from === f && e.to === t);
    expect(has('C11-LIM-02', 'C12-CTY-01')).toBe(true);   // limits before continuity
    expect(has('C12-REL-05', 'C12-CTY-04')).toBe(true);   // composition before composite derivatives
    expect(has('C11-LIM-06', 'C12-CTY-04')).toBe(true);   // derivative rules before the chain rule
    expect(has('C11-PRB-06', 'C12-PRB-01')).toBe(true);   // elementary probability before conditional
    expect(has('C11-3DG-02', 'C12-VEC-01')).toBe(true);   // 3-D coordinates before vectors
  });

  it('14 · granularity ledger is consistent with the units and fixes no artifact denominator', () => {
    expect(GRAN.learnArtifactDenominator).toBeNull();
    expect(GRAN.c12Q4).toMatch(/^OPEN/);
    const ids = new Set(UNITS.map((u) => u.unitId));
    for (const c of GRAN.cases as J[]) for (const u of c.units) expect(ids.has(u), c.id).toBe(true);
    const counted = (GRAN.cases as J[]).reduce((m: J, c) => ({ ...m, [c.kind]: (m[c.kind] ?? 0) + 1 }), {});
    expect(GRAN.caseCounts).toEqual(counted);
    for (const k of ['SHARED_SOURCE_KEY', 'UNIT_SPANS_MULTIPLE_SCOPES', 'LIKELY_MULTIPLE_LEARN_ARTIFACTS', 'LIKELY_SHARED_LEARN_ARTIFACT',
      'DUPLICATED_OBJECTIVE_RISK', 'OVERLY_BROAD_LESSON_RISK', 'PREREQUISITE_ORDERING_CONCERN']) expect(counted[k], k).toBeGreaterThan(0);
  });

  it('15 · all errata (the 56 of c12.14, plus later additions) are linked or explained; focus errata reach the right units; unresolved stay visible', () => {
    expect(SAFE.errata).toBe(ERR.entries.length);
    // c12.15: the register grows by appending (ERR-57); the 56 c12.14 findings are preserved, never overwritten
    const ids = (ERR.entries as J[]).map((e) => e.id);
    for (let i = 1; i <= 56; i++) expect(ids, `ERR-${String(i).padStart(2, '0')}`).toContain(`ERR-${String(i).padStart(2, '0')}`);
    expect(SAFE.errata).toBeGreaterThanOrEqual(56);
    for (const r of SAFE.records as J[]) expect(r.units.length > 0 || !!r.noUnitReason, r.erratum).toBe(true);
    expect(SAFE.focus['ERR-25']).toEqual(expect.arrayContaining(['C12-AOD-03', 'C12-AOD-05']));
    expect(SAFE.focus['ERR-32']).toContain('C12-DE-05');
    expect(SAFE.focus['ERR-33']).toContain('C12-DE-05');
    expect(SAFE.focus['ERR-36']).toContain('C12-VEC-04');
    expect(SAFE.focus['ERR-45']).toContain('C12-3DG-02');
    expect(SAFE.focus['ERR-49']).toContain('C12-3DG-04');
    expect(SAFE.focus['ERR-54']).toContain('C12-PRB-04');
    expect(SAFE.focus['ERR-56']).toEqual(expect.arrayContaining(['C12-ITF-01', 'C12-ITF-02']));
    expect(SAFE.unresolvedElements.sort()).toEqual(['ERR-10', 'ERR-16', 'ERR-17', 'ERR-19', 'ERR-36', 'ERR-37', 'ERR-43', 'ERR-56']);
    for (const r of (SAFE.records as J[]).filter((x) => x.unresolved)) {
      expect(r.decompositionAssessment.requiredAuthoringCheck.length, r.erratum).toBeGreaterThan(20);
      expect(r.decompositionAssessment.blocker).toBe(false);
    }
    expect(SAFE.notAllMathematicalErrors).toMatch(/only the PRINTED_\* classes/);
    for (const r of SAFE.records as J[]) if (r.correctionAuthority !== 'NOT_A_CORRECTION') expect(r.correctionAuthority).toMatch(/PRAGATI_PROPOSED/);
    for (const u of UNITS) for (const e of u.errataRefs) expect((SAFE.records as J[]).find((r) => r.erratum === e)!.units).toContain(u.unitId);
  });

  it('16 · the authoring queue is generated from unit statuses, ordered by the graph, and not consumed', () => {
    expect(QUEUE.consumed).toBe(false);
    expect(QUEUE.entries).toBe(UNITS.length);
    const pos: Record<string, number> = Object.fromEntries((QUEUE.queue as J[]).map((x) => [x.unitId, x.position]));
    // c12.15: the queue is ordered by REQUIRED edges only; HELPFUL edges are preferences, not eligibility blockers
    for (const e of GRAPH.edges as J[]) if (e.from.startsWith('C12-') && e.strength === 'REQUIRED') expect(pos[e.from], `${e.from}→${e.to}`).toBeLessThan(pos[e.to]);
    // c12.16 (lifecycle-aware): only owner-authorized pilot units may leave NOT_STARTED, and only as AUTHORED_DRAFT
    // c12.18: the effective authorization is the union of every owner record
    const authorized: string[] = SEQ.learnAuthoringPilotAuthorization?.status === 'AUTHORIZED' ? (SEQ.effectiveLearnAuthoring ?? SEQ.learnAuthoringPilotAuthorization).authorizedUnits : [];
    for (const x of QUEUE.queue as J[]) {
      expect(x.state).toBe(authorized.includes(x.unitId) && x.state === 'AUTHORED_DRAFT' ? 'AUTHORED_DRAFT' : 'NOT_STARTED');
      expect(x.readiness).toBe(byId[x.unitId].authoringReadiness.status);
    }
    for (const u of UNITS) {
      expect(u.authoringReadiness.humanReviewed).toBe(false);
      expect(JSON.stringify(u.authoringReadiness)).not.toMatch(/HUMAN_REVIEWED"/);
    }
    const counted = (QUEUE.queue as J[]).reduce((m: J, x) => ({ ...m, [x.readiness]: (m[x.readiness] ?? 0) + 1 }), {});
    expect(QUEUE.readinessCounts).toEqual(counted);
    expect(DEC.distributions.authoringReadiness).toEqual(Object.fromEntries(Object.entries(counted).sort()));
  });

  it('17 · no Class 12 Learn artifacts exist outside the owner-authorized pilot', () => {
    // c12.16 (lifecycle-aware): zero before OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT; afterwards exactly the
    // ledger's artifacts, in exactly the authorized modules, and never reviewed
    const pa = SEQ.learnAuthoringPilotAuthorization;
    const ledger = fs.existsSync(path.join(SRC, 'CLASS12_PILOT_ARTIFACT_LEDGER.json')) ? rd('CLASS12_PILOT_ARTIFACT_LEDGER.json') : { artifacts: [] };
    expect(DEC.learnArtifacts).toBe(pa?.status === 'AUTHORIZED' ? ledger.artifacts.length : 0);
    expect(DEC.humanReviewed).toBe(0);
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? (['node_modules', '.git'].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
    const learn = walk(path.join(root, 'src')).filter((f) => /class12|c12[-_]/i.test(path.basename(f)) && !/__tests__/.test(f)).map((f) => path.basename(f)).sort();
    expect(learn).toEqual(pa?.status === 'AUTHORIZED' ? [...(SEQ.effectiveLearnAuthoring ?? pa).authorizedModules].sort() : []);
  });

  it('19 · prior classes remain frozen', () => {
    const r = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
    expect(C11.length).toBe(93);
    const fin = r('class11-source/CLASS11_FINAL_STATUS_MATRIX.json');
    expect([fin.requiredUnits, fin.authoredArtifacts, fin.requiredCoverage]).toEqual([93, 90, '93 / 93']);
    expect([fin.sentForHumanReview, fin.humanReviewed, fin.adjudicated, fin.published]).toEqual([0, 0, 0, 0]);
    expect(r('class11-source/CLASS11_REQUIRED_AUTHORING_QUEUE.json').queue).toEqual([]);
    expect(fs.readdirSync(path.join(root, 'class11-review/packets')).length).toBe(25);
    // byte-level freeze digest stays pinned in v0840C1211Class12SourceInspection item 17
    expect(fs.readFileSync(path.join(__dirname, 'v0840C1211Class12SourceInspection.test.ts'), 'utf8'))
      .toContain('f3d2f242b5752487cee74e1c19d7acfde44b5df15f990484485c18f531b9b4aa');
  });

  it.skipIf(!hasPython)('20 · the decomposition regenerates byte-identically', () => {
    const files = ['CLASS12_DECOMPOSITION.json', 'CLASS12_SOURCE_SCOPE_ACCOUNTING.json', 'CLASS12_REQUIREMENT_UNIT_COVERAGE.json',
      'CLASS12_PREREQUISITE_GRAPH.json', 'CLASS11_TO_CLASS12_TRANSITION_AUDIT.json', 'CLASS12_ARCHITECTURE_REQUIREMENTS_MAP.json',
      'CLASS12_GRANULARITY_RISK.json', 'CLASS12_ERRATA_UNIT_SAFEGUARDS.json', 'CLASS12_AUTHORING_QUEUE.json', 'CLASS12_AUTHORING_OBLIGATIONS.json'];
    // c12.19: regenerate in an isolated copy; the archived records are only read
    const before = files.map((f) => sha(path.join(SRC, f)));
    const regenerated = withIsolatedClass12Copy(root, (tmp) => {
      for (const t of ['authoringObligations', 'buildDecomposition']) runInCopy(tmp, t);
      return files.map((f) => sha(path.join(tmp, 'class12-source', f)));
    });
    expect(regenerated).toEqual(before);
  });
});
