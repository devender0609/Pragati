/**
 * v0.84.0-c12.16 checkpoint 124 — the authorized Class 12 authoring pilot.
 *
 * Mathematics is checked against ORACLES written here from first principles
 * (hand-written maps, arithmetic, Pythagoras), never against the function
 * under test. Governance is checked against the Python-generated records,
 * so the application and the evidence cannot disagree.
 */
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { allAuthoredSections } from '../authoredSections';
import { authoredLearnCatalogueForGrade, authoredLessonById } from '../authoredLearnCatalogue';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { CLASS12_PILOT_AUTHORIZATION, CLASS12_C126_AUTHORIZATION, CLASS12_C128_AUTHORIZATION, CLASS12_C130_AUTHORIZATION, CLASS12_C132_AUTHORIZATION, CLASS12_C134_AUTHORIZATION, CLASS12_C136_AUTHORIZATION, CLASS12_AUTHORIZED_UNITS, isClass12Artifact } from '../class12Pilot'; // c12.28: + CLASS12_C136_AUTHORIZATION
import { CLASS12_SAFEGUARDS_APPLIED } from '../class12RelationsSections';
import {
  C12_PILOT_SECTIONS, REL05_GOF, REL05_FOG, REL05_GOH, REL05_POR, REL05_ROP,
  REL05_VOU, REL05_UOV, REL05_UV_PRODUCT, REL05_LOGOW, REL05_FIG, REL05_FIG_FAIL, REL05_F, REL05_G,
} from '../class12PilotSections';
import { composeFinite, imageOf, pair, relation } from '../relationsFunctions';
import { contractProblems, declaredFamilies } from '../representationContract';
import { validateVisual, type VisualSpec } from '../visualSpecification';
import { LearnSectionView } from '../../features/learn/LearnSectionView';
import { learnContentFor } from '../../features/learn/learnSectionContent';
import { AuthoredLessonList, AuthoredLessonRoute } from '../../features/student/AuthoredLearn';
import { artifactText, buildLedgers, C12, emitLedgers, LEDGER_FILES, pilotArtifacts, ROOT, serialise } from './helpers/class12PilotLedger';

type J = Record<string, any>;
const rd = (p: string): J => JSON.parse(fs.readFileSync(path.join(C12, p), 'utf8'));
const SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json');
const REG = rd('CLASS12_POLICY_REGISTER.json');
const DEC = rd('CLASS12_DECOMPOSITION.json');
const UNIT: Record<string, J> = Object.fromEntries((DEC.records as J[]).map((u) => [u.unitId, u]));

if (process.env.PRAGATI_EMIT_C12 === '1') emitLedgers();
const QUEUE = rd('CLASS12_AUTHORING_QUEUE.json');

const withPreview = <T,>(on: boolean, fn: () => T): T => {
  __setAuthoredLearnPreviewForTests(on);
  try { return fn(); } finally { __setAuthoredLearnPreviewForTests(null); }
};
const byId = (id: string) => C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === id)!;
const REL05_ID = 'ncert_lemh1_s1_4_f1_composition_lesson';

import * as MatrixModel from '../matrix';
import * as CoordinateSpaceModel from '../coordinateSpace';
import * as RelationsModel from '../relationsFunctions';
import * as InverseTrigModel from '../inverseTrig';
import * as DeterminantModel from '../determinant';
import * as ContinuityModel from '../continuity'; // c12.26
import * as DerivativeCheckerModel from '../derivativeChecker'; // c12.28
import { obligationStateOk } from './helpers/obligationLifecycle'; // c12.24 lifecycle
const MODEL_MODULES: Record<string, Record<string, unknown>> = {
  matrix: MatrixModel, coordinateSpace: CoordinateSpaceModel, relationsFunctions: RelationsModel,
  // c12.20 (lifecycle-aware): the Chapter 2 model
  inverseTrig: InverseTrigModel,
  // c12.24 (lifecycle-aware): the Chapter 4 determinant domain
  determinant: DeterminantModel,
  // c12.26 (lifecycle-aware): the Chapter 5 continuity and derivative domain
  continuity: ContinuityModel,
  // c12.28 (lifecycle-aware): the Option A derivative checker used by CTY-04 and CTY-09
  derivativeChecker: DerivativeCheckerModel,
};

describe('c12.16 · authorization and scope', () => {
  it('1 · the application mirrors the owner record exactly, with history, in sequencing and policy', () => {
    const pa = SEQ.learnAuthoringPilotAuthorization;
    expect(pa.status).toBe('AUTHORIZED');
    expect(pa.record).toBe('OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT');
    expect(pa.authorizedUnits).toEqual([...CLASS12_PILOT_AUTHORIZATION.authorizedUnits]);
    expect(pa.authorizedModules).toEqual([...CLASS12_PILOT_AUTHORIZATION.authorizedModules]);
    expect(pa.history.map((h: J) => [h.checkpoint, h.status])).toEqual([['123', 'NOT_AUTHORIZED'], ['124', 'AUTHORIZED']]);
    expect(pa.doesNotAuthorize).toEqual(expect.arrayContaining(['publication', 'deployment', 'authoring of the remaining Class 12 units']));
    expect(SEQ.class11Gate.stateAsRead).toBe('AWAITING_HUMAN_REVIEW');
    const q10 = (REG.questions as J[]).find((x) => x.id === 'C12-Q10')!;
    expect(q10.ownerDecision.authorizedUnits).toEqual([...CLASS12_PILOT_AUTHORIZATION.authorizedUnits]);
    expect((REG.questions as J[]).find((x) => x.id === 'C12-Q4')!.status).toBe('OPEN');
    for (const u of CLASS12_PILOT_AUTHORIZATION.authorizedUnits) expect(UNIT[u], u).toBeTruthy();
  });

  // c12.18 (lifecycle-aware): the checkpoint-126 owner record adds five units and one module; nothing else may appear
  it('2 · nothing outside the owner-authorized units is authored; only authorized modules exist; every artifact is a draft', () => {
    const files = fs.readdirSync(path.join(ROOT, 'src/curriculum')).filter((f) => /class12/i.test(f)).sort();
    // c12.20 (lifecycle-aware): each later owner batch adds its own modules
    const modules = [...CLASS12_PILOT_AUTHORIZATION.authorizedModules, ...CLASS12_C126_AUTHORIZATION.authorizedModules, ...CLASS12_C128_AUTHORIZATION.authorizedModules,
      ...CLASS12_C130_AUTHORIZATION.authorizedModules, // c12.22: the Matrices completion module
      ...CLASS12_C132_AUTHORIZATION.authorizedModules, // c12.24: the Determinants completion modules
      ...CLASS12_C134_AUTHORIZATION.authorizedModules, // c12.26 (lifecycle-aware): the calculus pilot modules
      ...CLASS12_C136_AUTHORIZATION.authorizedModules] as readonly string[]; // c12.28 (lifecycle-aware): the calculus batch 2 modules
    expect(files.every((f) => modules.includes(f))).toBe(true);
    const arts = withPreview(true, () => allAuthoredSections().filter((s) => isClass12Artifact(s) || /lemh|class12|_c12_/i.test(s.contentArtifactId)));
    expect(arts.length).toBeGreaterThan(0);
    for (const a of arts) {
      expect(a.canonicalUnitIds?.length, a.contentArtifactId).toBeGreaterThan(0);
      for (const u of a.canonicalUnitIds!) expect(CLASS12_AUTHORIZED_UNITS, a.contentArtifactId).toContain(u);
      expect(a.reviewStatus).toBe('authored_draft');
    }
  });
});

describe('c12.16 · Stage A — composition of functions (C12-REL-05)', () => {
  it('3 · finite composition agrees with a hand-computed oracle, and refuses an escaping range', () => {
    // oracle: f(x) = 2x on {1,2,3}; g(y) = 2y + 1 on {2,4,6}
    const oracle = [1, 2, 3].map((x) => [x, 2 * (2 * x) + 1]);
    expect(REL05_GOF.ok).toBe(true);
    if (REL05_GOF.ok) expect(REL05_GOF.composite.pairs.map((p) => [...p.coordinates])).toEqual(oracle);
    // f ∘ g needs {5, 9, 13} ⊆ {1, 2, 3}: false
    expect(REL05_FOG.ok).toBe(false);
    if (!REL05_FOG.ok) expect(REL05_FOG.reason).toBe('RANGE_OUTSIDE_DOMAIN');
    expect(REL05_GOH.ok).toBe(false);
    if (!REL05_GOH.ok && REL05_GOH.reason === 'RANGE_OUTSIDE_DOMAIN') expect([REL05_GOH.element, REL05_GOH.image]).toEqual([2, 8]);
    // p: 1→2, 2→3, 3→1 ; r: 1→1, 2→1, 3→3 ; oracle tables
    const p: Record<number, number> = { 1: 2, 2: 3, 3: 1 }; const r: Record<number, number> = { 1: 1, 2: 1, 3: 3 };
    if (REL05_POR.ok && REL05_ROP.ok) {
      expect(REL05_POR.composite.pairs.map((t) => t.coordinates[1])).toEqual([1, 2, 3].map((x) => p[r[x]]));
      expect(REL05_ROP.composite.pairs.map((t) => t.coordinates[1])).toEqual([1, 2, 3].map((x) => r[p[x]]));
      expect([1, 2, 3].some((x) => p[r[x]] !== r[p[x]])).toBe(true);
    } else throw new Error('both orders must exist on S');
    // a non-function is refused rather than composed
    const S = { kind: 'explicit' as const, id: 'S', label: 'S', members: [1, 2] };
    const notFn = relation('n', 'n', S, S, [pair(1, 1), pair(1, 2), pair(2, 2)]);
    const res = composeFinite(notFn, notFn);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe('NOT_A_FUNCTION');
  });

  it('4 · real composition: order, product versus composite, and the inherited domain restriction', () => {
    for (const x of [-3, -2, -1, 0, 0.5, 1, 2, 7]) {
      expect(REL05_VOU.evaluate(x)).toBeCloseTo((x + 2) ** 2, 12);
      expect(REL05_UOV.evaluate(x)).toBeCloseTo(x * x + 2, 12);
      expect(REL05_UV_PRODUCT.evaluate(x)).toBeCloseTo((x + 2) * x * x, 12);
    }
    expect(REL05_VOU.evaluate(1)).not.toBe(REL05_UOV.evaluate(1));
    expect(REL05_VOU.evaluate(1)).not.toBe(REL05_UV_PRODUCT.evaluate(1));
    // log(x − 3): defined exactly for x > 3
    expect(REL05_LOGOW.evaluate(3)).toBeNull();
    expect(REL05_LOGOW.evaluate(2)).toBeNull();
    expect(REL05_LOGOW.evaluate(5)).toBeCloseTo(Math.log(2), 12);
    expect(REL05_LOGOW.evaluate(3.0001)).not.toBeNull();
  });

  it('5 · the lesson teaches every objective, keeps its statuses, and its prose agrees with the model', () => {
    const s = byId(REL05_ID);
    expect(UNIT['C12-REL-05'].instructionalStatus).toBe('REQUIRED_PREREQUISITE');
    expect(UNIT['C12-REL-05'].assessmentStatus).toBe('NOT_SUMMATIVE_SCOPE');
    expect(s.canonicalRole).toBe('REQUIRED_PREREQUISITE');
    expect(s.source.sourceKind).toBe('scope_fragment');
    expect(s.source.scopeFragmentId).toBe('1.4/F1');
    expect(s.objectivesTaught!.map((o) => o.objective)).toEqual([
      // c12.17 hardening: the existence objective now also teaches the restricted domain.
      'Form g ∘ f (order of composition)', 'State where the composite is defined (range inside domain; otherwise the restricted domain)',
      'Show that g ∘ f and f ∘ g generally differ', 'Distinguish composition from multiplication of function values']);
    const text = artifactText(s);
    expect(text).toMatch(/In g ∘ f the function written second, f, acts first/);
    expect(text).toMatch(/Composition is not multiplication/);
    expect(text).toMatch(/g ∘ h is not defined on the whole of A/);
    expect(text).toMatch(/still a function on the smaller set \{1, 3\}/);
    expect(text).toMatch(/f ∘ g does not exist/);
    // later-unit content is not introduced
    expect(text).not.toMatch(/inverse function|f⁻¹|chain rule says/i);
    expect(s.misconceptionGuidance!.length).toBeGreaterThanOrEqual(3);
  });

  it('6 · the composition diagram validates, is consumed by the renderer, and states the composite', () => {
    expect(validateVisual(REL05_FIG as VisualSpec)).toEqual([]);
    expect(validateVisual(REL05_FIG_FAIL as VisualSpec)).toEqual([]);
    // a diagram claiming a composite that does not exist is refused
    expect(validateVisual({ ...REL05_FIG_FAIL, showComposite: true } as VisualSpec).join(' ')).toMatch(/does not exist/);
    const s = byId(REL05_ID);
    expect(declaredFamilies(s)).toContain('diagram:composition');
    expect(contractProblems(s)).toEqual([]);
    const { container, unmount } = withPreview(true, () => render(<LearnSectionView content={learnContentFor(s)} visualsById={s.visualsById} />));
    fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
    const figs = container.querySelectorAll('figure[data-visual-kind="composition_diagram"]');
    expect(figs.length).toBe(2);
    const f0 = figs[0];
    // c12.18: two layouts of the SAME diagram (stacked below sm, side by side above); each draws every arrow once
    const layouts = [...f0.querySelectorAll('[data-layout]')];
    expect(layouts.map((l) => l.getAttribute('data-layout'))).toEqual(['stacked', 'side-by-side']);
    for (const l of layouts) {
      expect(l.querySelectorAll('svg line').length).toBe(REL05_F.pairs.length + REL05_G.pairs.length);
      expect(l.querySelectorAll('[data-composite-arrow]').length).toBe(1);
    }
    expect(f0.textContent).toMatch(/g ∘ f sends 1 to 5, 2 to 9, 3 to 13/);
    // c12.17: the failing diagram now also states where g ∘ h IS defined
    expect(figs[1].textContent).toMatch(/is not defined on the whole of A/);
    expect((figs[1].textContent ?? '').replace(/\u00a0/g, ' ')).toMatch(/It is defined on \{1, 3\}, where it sends 1 to 5 and 3 to 13/);
    expect(figs[1].querySelectorAll('[data-composite-arrow]').length).toBe(0);
    for (const fg of figs) expect((fg.getAttribute('aria-label') ?? '').length).toBeGreaterThan(80);
    unmount();
    // oracle for the drawn arrows: the diagram's f-arrows are exactly f's pairs
    expect(REL05_F.pairs.map((p) => [p.coordinates[0], imageOf(REL05_F, p.coordinates[0])])).toEqual([[1, 2], [2, 4], [3, 6]]);
    expect(REL05_G.pairs.map((p) => p.coordinates[1])).toEqual([5, 9, 13]);
  });
});

describe('c12.16 · product route, catalogue and feedback', () => {
  it('7 · preview catalogue places REL-05 in Chapter 1 as required groundwork; the public catalogue excludes it', () => {
    withPreview(true, () => {
      const cat = authoredLearnCatalogueForGrade('class12');
      const ch1 = cat.chapters.find((c) => c.officialChapterId === 'ncert_lemh1_ch01')!;
      expect(ch1.number).toBe(1);
      expect(ch1.lessons.map((l) => l.contentArtifactId)).toContain(REL05_ID);
      expect(cat.prerequisiteLessons).toEqual([]); // chapter-owned, not chapterless
      expect(authoredLessonById('class12', REL05_ID)).not.toBeNull();
      const { container, unmount } = render(<AuthoredLessonList grade="class12" studentId="t" officialChapterId="ncert_lemh1_ch01" onOpenLesson={() => {}} onBack={() => {}} />);
      expect(container.querySelector(`[data-artifact-id="${REL05_ID}"] [data-lesson-role="required-prerequisite"]`)).not.toBeNull();
      unmount();
    });
    withPreview(false, () => {
      expect(authoredLearnCatalogueForGrade('class12').lessonCount).toBe(0);
      expect(authoredLessonById('class12', REL05_ID)).toBeNull();
      const { container } = render(<AuthoredLessonRoute grade="class12" studentId="t" contentArtifactId={REL05_ID} onBack={() => {}} onFinished={() => {}} />);
      expect(container.innerHTML).toBe('');
    });
  });

  it('8 · student checks reveal answer and reasoning on request; Class 11 lessons are unchanged (no reveal)', () => {
    const s = byId(REL05_ID);
    const { container, unmount } = render(<LearnSectionView content={learnContentFor(s)} visualsById={s.visualsById} />);
    fireEvent.click(screen.getAllByRole('button', { name: /Try it/i })[0]);
    expect(container.querySelectorAll('[data-feedback]').length).toBe(0);
    const toggles = container.querySelectorAll('[data-feedback-toggle]');
    expect(toggles.length).toBe(s.guidedPractice.length + s.independentPractice.length);
    fireEvent.click(toggles[1]);
    const fb = container.querySelector('[data-feedback]')!;
    expect(fb.textContent).toContain(s.guidedPractice[1].answer);
    expect(fb.textContent).toContain(s.guidedPractice[1].rationale);
    unmount();
    const c11 = withPreview(true, () => allAuthoredSections().find((x) => x.contentArtifactId === 'ncert_kemh1_fo2_composition_lesson'))!;
    const r2 = render(<LearnSectionView content={learnContentFor(c11)} visualsById={c11.visualsById} />);
    fireEvent.click(within(r2.container).getAllByRole('button', { name: /Try it/i })[0]);
    expect(r2.container.querySelectorAll('[data-feedback-toggle]').length).toBe(0);
    r2.unmount();
  });

  it('9 · the lesson route renders through the shared renderer and completion is recorded', () => {
    withPreview(true, () => {
      let finished = false;
      const { container, unmount } = render(<AuthoredLessonRoute grade="class12" studentId="qa-c12" contentArtifactId={REL05_ID} onBack={() => {}} onFinished={() => { finished = true; }} />);
      expect(container.querySelector(`[data-lesson-route="${REL05_ID}"]`)).not.toBeNull();
      fireEvent.click(screen.getAllByRole('button', { name: /Think deeper/i })[0]);
      fireEvent.click(screen.getByRole('button', { name: /Finish lesson/i }));
      expect(finished).toBe(true);
      unmount();
    });
  });
});

describe('c12.16 · safeguards, ledgers, queue and lifecycle', () => {
  it('10 · every mandatory check of every authored unit is consumed with verifiable evidence', () => {
    const authored = new Set(pilotArtifacts().flatMap((a) => a.canonicalUnitIds ?? []));
    for (const uid of authored) {
      for (const c of UNIT[uid].authoringReadiness.mandatoryChecks as J[]) {
        const s = CLASS12_SAFEGUARDS_APPLIED.find((x) => x.unitId === uid && x.type === c.type && x.ref === c.ref);
        expect(s, `${uid} ${c.type} ${c.ref}`).toBeTruthy();
        const a = pilotArtifacts().find((x) => x.contentArtifactId === s!.artifactId)!;
        expect(a.canonicalUnitIds).toContain(uid);
        if (s!.appliedAs === 'TEXT') expect(artifactText(a), `${uid} ${c.type}`).toContain(s!.evidence);
        if (s!.appliedAs === 'VISUAL') {
          const v = (a.visuals as VisualSpec[]).find((x) => (x as J).id === s!.evidence);
          expect(v, `${uid} ${c.ref}`).toBeTruthy();
          expect(validateVisual(v!)).toEqual([]);
        }
        if (s!.appliedAs === 'MODEL') {
          const [mod, names] = s!.evidence.split(': ');
          const m = MODEL_MODULES[mod];
          expect(m, `${uid} model module ${mod}`).toBeTruthy();
          for (const n of names.split(', ')) expect(typeof m[n], `${uid} ${mod}.${n}`).toBe('function');
        }
      }
      for (const e of UNIT[uid].errataRefs as string[]) {
        expect(CLASS12_SAFEGUARDS_APPLIED.some((x) => x.unitId === uid && x.ref === e), `${uid} ${e}`).toBe(true);
      }
    }
  });

  it('11 · the generated ledgers on disk equal a fresh computation from the registry', () => {
    const l = buildLedgers() as J;
    for (const [k, f] of Object.entries(LEDGER_FILES)) {
      expect(fs.readFileSync(path.join(C12, f), 'utf8'), f).toBe(serialise(l[k]));
    }
    // no artifact-count target is encoded anywhere
    expect(l.granularity.noArtifactCountTarget).toBe(true);
    expect(l.coverage.canonicalUnits).toBe((DEC.records as J[]).length);
  });

  // c12.18 (lifecycle-aware): any owner-authorized unit (pilot or batch) may leave NOT_STARTED, and only when materially authored
  it('12 · queue reconciliation: only materially authored, owner-authorized units leave NOT_STARTED', () => {
    const led = rd(LEDGER_FILES.artifactLedger);
    const authored = new Set((led.units as J[]).filter((u) => u.materiallyAuthored).map((u) => u.unitId));
    for (const qe of QUEUE.queue as J[]) {
      expect(qe.state, qe.unitId).toBe(authored.has(qe.unitId) ? 'AUTHORED_DRAFT' : 'NOT_STARTED');
      if (!CLASS12_AUTHORIZED_UNITS.includes(qe.unitId)) expect(qe.state).toBe('NOT_STARTED');
    }
    expect(DEC.learnArtifacts).toBe((led.artifacts as J[]).length);
    expect(QUEUE.consumed).toBe(false);
  });

  it('13 · no fabricated review or publication; obligations stay open and none belongs to a pilot unit', () => {
    const cov = rd(LEDGER_FILES.coverage);
    expect(cov.humanReviewLifecycle).toEqual({ sent: 0, reviewed: 0, adjudicated: 0 });
    expect(cov.publication).toEqual({ published: 0, deployed: false });
    expect(DEC.humanReviewed).toBe(0);
    for (const a of pilotArtifacts()) expect(a.reviewStatus).toBe('authored_draft');
    const obl = rd('CLASS12_AUTHORING_OBLIGATIONS.json').obligations as J[];
    expect(obl).toHaveLength(4);
    for (const o of obl) {
      // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
      expect(obligationStateOk(o), o.requirementId).toBe(true);
      for (const u of o.assignedUnits) expect(CLASS12_PILOT_AUTHORIZATION.authorizedUnits as readonly string[]).not.toContain(u);
    }
    const gate = JSON.parse(fs.readFileSync(path.join(ROOT, 'class11-review/CLASS12_GATE.json'), 'utf8'));
    expect(gate.state).toBe('AWAITING_HUMAN_REVIEW');
  });
});
