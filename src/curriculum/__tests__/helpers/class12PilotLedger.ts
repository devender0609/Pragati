// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — PILOT LEDGERS, DERIVED FROM THE REGISTRY.
//
// Three durable records are computed here from the application's own
// authored registry and the generated decomposition, never typed:
//
//   CLASS12_PILOT_ARTIFACT_LEDGER.json   artifact ↔ unit mapping, objectives,
//                                        examples, checks, representations,
//                                        consumed safeguards (read by the
//                                        Python builder for the queue)
//   CLASS12_PILOT_GRANULARITY_LEDGER.json the MAT-02/03 and MAT-04 evidence
//   CLASS12_LEARN_COVERAGE.json          86 units vs authorized vs authored
//
// Emitted with PRAGATI_EMIT_C12=1; otherwise the test asserts the files on
// disk equal a fresh computation, so the records cannot drift silently.
// ===========================================================================

import fs from 'node:fs';
import path from 'node:path';
import { allAuthoredSections } from '../../authoredSections';
import type { AuthoredSection } from '../../authoredSection';
import { CLASS12_PILOT_AUTHORIZATION, CLASS12_C126_AUTHORIZATION, CLASS12_C128_AUTHORIZATION, CLASS12_C130_AUTHORIZATION, CLASS12_AUTHORIZED_UNITS, isClass12Artifact } from '../../class12Pilot';
import { createHash } from 'node:crypto';
import { GRANULARITY_DECISIONS as PILOT_GRANULARITY_DECISIONS } from '../../class12PilotSections';
import { GRANULARITY_DECISIONS_C126 } from '../../class12RelationsSections';
import { GRANULARITY_DECISIONS_C128 } from '../../class12InverseTrigSections';
import { GRANULARITY_DECISIONS_C130 } from '../../class12MatricesSections';
import { GRANULARITY_DECISIONS_C132 } from '../../class12DeterminantsSections'; // c12.24
import { GRANULARITY_DECISIONS_C134 } from '../../class12ContinuitySections'; // c12.26 (lifecycle-aware): the calculus pilot's decisions
import { GRANULARITY_DECISIONS_C136 } from '../../class12CalculusBatch2Sections'; // c12.28 (lifecycle-aware): the calculus batch 2 decisions
const GRANULARITY_DECISIONS = [...PILOT_GRANULARITY_DECISIONS, ...GRANULARITY_DECISIONS_C126, ...GRANULARITY_DECISIONS_C128, ...GRANULARITY_DECISIONS_C130, ...GRANULARITY_DECISIONS_C132, ...GRANULARITY_DECISIONS_C134, ...GRANULARITY_DECISIONS_C136];
/** c12.18 — a stable digest of an artifact's content, so a content change is visible in the ledger. */
const stable = (v: unknown): unknown => Array.isArray(v) ? v.map(stable) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])])) : v;
export const contentDigest = (a: AuthoredSection): string => createHash('sha256').update(JSON.stringify(stable(a))).digest('hex');
import { CLASS12_SAFEGUARDS_APPLIED as SAFEGUARDS_APPLIED } from '../../class12RelationsSections';
import { checkRepresentationContract, declaredFamilies } from '../../representationContract';
import { validateVisual, type VisualSpec } from '../../visualSpecification';

type J = Record<string, any>;
export const ROOT = path.join(__dirname, '../../../..');
export const C12 = path.join(ROOT, 'class12-source');
const rd = (p: string): J => JSON.parse(fs.readFileSync(path.join(C12, p), 'utf8'));

/** Every piece of student-facing text in an artifact, for evidence checks. */
export function artifactText(a: AuthoredSection): string {
  const v = (a.visuals ?? []) as unknown as Array<{ caption?: string; altText?: string }>;
  return [
    a.learningGoal, ...a.priorKnowledgeCheck.checks, ...a.vocabulary.flatMap((x) => [x.term, x.meaning]),
    ...a.explanation, ...a.representations,
    ...a.workedExamples.flatMap((w) => [w.prompt, w.answer, ...w.steps.flatMap((st) => [st.text, st.reasoning])]),
    ...a.guidedPractice.flatMap((g) => [g.prompt, g.hint, g.answer, g.rationale]),
    ...a.independentPractice.flatMap((x) => [x.prompt, x.answer, x.rationale]),
    ...a.reasoningApplication.flatMap((r) => [r.prompt, r.expectedReasoning]),
    ...(a.misconceptionGuidance ?? []).flatMap((m) => [m.misconception, m.feedback]),
    ...v.flatMap((x) => [x.caption ?? '', x.altText ?? '']),
    a.summary, a.nextStep,
    ...Object.values(a.teacher).flatMap((x) => (Array.isArray(x) ? x : [x])),
  ].join('\n')
    // c12.17: no-break spaces keep expressions on one line; text checks read them as spaces
    .replace(/\u00a0/g, ' ');
}

export const pilotArtifacts = (): AuthoredSection[] => allAuthoredSections().filter(isClass12Artifact);

const checkIds = (a: AuthoredSection) => [
  ...a.guidedPractice.map((g) => g.id), ...a.independentPractice.map((i) => i.id), ...a.reasoningApplication.map((r) => r.id),
  // c12.28 (lifecycle-aware): an artifact's optional mastery check items are student checks too (absent before checkpoint 136)
  ...(a.masteryCheck ?? []).map((m) => m.id)];

export function buildLedgers(): { artifactLedger: J; granularity: J; coverage: J } {
  const DEC = rd('CLASS12_DECOMPOSITION.json');
  const units: Record<string, J> = Object.fromEntries((DEC.records as J[]).map((u) => [u.unitId, u]));
  const arts = pilotArtifacts();
  const artifactRows = arts.map((a) => {
    const vis = (a.visuals ?? []) as VisualSpec[];
    return {
      contentArtifactId: a.contentArtifactId,
      chapter: a.source.officialChapterId,
      canonicalUnitIds: a.canonicalUnitIds ?? [],
      reviewStatus: a.reviewStatus,
      sourceKind: a.source.sourceKind ?? 'official_section',
      sourceScope: a.source.scopeFragmentId ?? a.source.officialSubsectionNumber ?? a.source.sectionNumber,
      sourceLabel: a.source.sourceLabel ?? null,
      sourceReference: a.source.sourceReference,
      textbook: a.source.textbook,
      objectives: (a.objectivesTaught ?? []).map((o) => ({
        unitId: o.unitId, objective: o.objective, requirements: (o as J).requirements ?? [],
        explanations: o.explanationIdx.length, workedExamples: o.workedExampleIds, checks: o.checkIds,
      })),
      counts: {
        explanation: a.explanation.length, workedExamples: a.workedExamples.length, guided: a.guidedPractice.length,
        independent: a.independentPractice.length, reasoning: a.reasoningApplication.length,
        misconceptions: (a.misconceptionGuidance ?? []).length, vocabulary: a.vocabulary.length,
      },
      representationFamilies: declaredFamilies(a),
      contract: checkRepresentationContract(a).map((c) => ({ family: c.family, satisfied: c.satisfied })),
      visuals: vis.map((v) => ({ id: (v as J).id, type: v.type, modelValid: validateVisual(v).length === 0 })),
      studentFeedback: a.studentFeedback ?? null,
      // c12.28: recorded only for artifacts that have a mastery check (earlier records are unchanged)
      ...(a.masteryCheck && a.masteryCheck.length ? { masteryItems: a.masteryCheck.length } : {}),
      safeguardsApplied: SAFEGUARDS_APPLIED.filter((s) => s.artifactId === a.contentArtifactId)
        .map((s) => ({ type: s.type, ref: s.ref, appliedAs: s.appliedAs, evidence: s.evidence })),
      contentDigest: contentDigest(a),
    };
  });

  const unitRows = CLASS12_AUTHORIZED_UNITS.map((uid) => {
    const u = units[uid];
    const mine = arts.filter((a) => (a.canonicalUnitIds ?? []).includes(uid));
    const objs = mine.flatMap((a) => (a.objectivesTaught ?? []).filter((o) => o.unitId === uid).map((o) => ({ a, o })));
    const reqCovered = [...new Set(objs.flatMap(({ o }) => ((o as J).requirements ?? []) as string[]))].sort();
    const reqNeeded = [...(u.cbse.primaryRequirements as string[])].sort();
    const objectivesComplete = objs.length > 0 && objs.every(({ a, o }) =>
      o.explanationIdx.length > 0 && o.explanationIdx.every((i) => i >= 0 && i < a.explanation.length)
      && o.workedExampleIds.length > 0 && o.workedExampleIds.every((id) => a.workedExamples.some((w) => w.id === id))
      && o.checkIds.length > 0 && o.checkIds.every((id) => checkIds(a).includes(id)));
    const requiredReps = u.representation.requiredRepresentations as string[];
    const repEvidence = requiredReps.map((ref) => {
      const s = SAFEGUARDS_APPLIED.find((x) => x.unitId === uid && x.type === 'REQUIRED_REPRESENTATION' && x.ref === ref);
      const a = s ? mine.find((m) => m.contentArtifactId === s.artifactId) : undefined;
      const v = a ? ((a.visuals ?? []) as VisualSpec[]).find((x) => (x as J).id === s!.evidence) : undefined;
      return { ref, artifactId: s?.artifactId ?? null, visualId: v ? (v as J).id : null, visualKind: v?.type ?? null,
        modelValid: v ? validateVisual(v).length === 0 : false };
    });
    const checks = (u.authoringReadiness.mandatoryChecks as J[]);
    const consumed = checks.map((c) => ({ type: c.type, ref: c.ref,
      applied: SAFEGUARDS_APPLIED.some((s) => s.unitId === uid && s.type === c.type && s.ref === c.ref) }));
    const errataApplied = (u.errataRefs as string[]).map((e) => ({ erratum: e,
      applied: SAFEGUARDS_APPLIED.some((s) => s.unitId === uid && s.ref === e) }));
    const materiallyAuthored = mine.length > 0 && objectivesComplete
      && reqNeeded.every((r) => reqCovered.includes(r))
      && repEvidence.every((r) => r.modelValid)
      && consumed.every((c) => c.applied) && errataApplied.every((e) => e.applied);
    return {
      unitId: uid, title: u.title, instructionalStatus: u.instructionalStatus, assessmentStatus: u.assessmentStatus,
      artifacts: mine.map((a) => a.contentArtifactId), objectives: objs.map(({ a, o }) => ({ artifactId: a.contentArtifactId, objective: o.objective })),
      cbseRequirements: { needed: reqNeeded, covered: reqCovered },
      requiredRepresentations: repEvidence, mandatoryChecks: consumed, errata: errataApplied,
      materiallyAuthored,
    };
  });

  const artifactLedger = {
    generatedBy: 'src/curriculum/__tests__/helpers/class12PilotLedger.ts (checkpoint 124, c12.16; batch added checkpoint 126, c12.18; Chapter 2 batch added checkpoint 128, c12.20; Chapter 3 completion added checkpoint 130, c12.22)',
    authorization: CLASS12_PILOT_AUTHORIZATION.record,
    authorizations: [CLASS12_PILOT_AUTHORIZATION.record, CLASS12_C126_AUTHORIZATION.record, CLASS12_C128_AUTHORIZATION.record, CLASS12_C130_AUTHORIZATION.record],
    authorizedUnits: [...CLASS12_AUTHORIZED_UNITS],
    artifacts: artifactRows,
    units: unitRows,
    implementedModels: [
      { module: 'src/curriculum/relationsFunctions.ts', kind: 'REUSE + minimal extension', adds: ['imageOf', 'composeFinite', 'finiteFunctionsAgree', 'CompositionDiagramSpec'] },
      { module: 'src/curriculum/matrix.ts', kind: 'NEW domain model on the shared Rational', adds: ['matrix', 'classify', 'compareMatrices', 'tryAdd', 'scale', 'solveEntrywise', 'MatrixArraySpec'] },
      { module: 'src/curriculum/coordinateSpace.ts', kind: 'EXTENSION', adds: ['Vector3D', 'displacement', 'positionVector', 'magnitude', 'directionDefined', 'PositionVectorSpec'] },
      { module: 'src/curriculum/relationsFunctions.ts', kind: 'EXTENSION (c12.18)', adds: ['checkReflexive', 'checkSymmetric', 'checkTransitive', 'classifyRelation', 'equivalenceClasses', 'isPartitionOf',
        'checkInjective', 'checkSurjective', 'classifyFunction', 'inverseOf', 'reverseRelation', 'identityOn', 'AffineMap', 'RelationDigraphSpec', 'EquivalencePartitionSpec', 'FunctionMappingSpec'] },
      { module: 'src/curriculum/inverseTrig.ts', kind: 'NEW narrow domain model (c12.20) reusing angleMeasure, specialAngles, circularFunctions and exactRational',
        adds: ['BRANCH_TABLE', 'inDomain', 'inPrincipalRange', 'principalValue', 'inverseOfForward', 'forwardOfInverse', 'approximateInverse', 'sineIsOneOneOn', 'InverseBranchTableSpec'] },
      { module: 'src/curriculum/coordinateGeometry.ts', kind: 'MIGRATION (c12.20) to the exact core for exact inputs', adds: ['CoordinateArithmeticError', 'divR'] },
      { module: 'src/curriculum/matrix.ts', kind: 'EXTENSION (c12.22) for MAT-05 to MAT-09; no determinant, adjugate, rank, solver or inverse computation',
        adds: ['tryMultiply', 'multiply', 'productOrder', 'productEntryTerms', 'productEntry', 'transpose', 'transposeSymbolic', 'isSymmetric', 'isSkewSymmetric',
          'symmetricPart', 'skewSymmetricPart', 'symmetricSkewDecomposition', 'verifySuppliedInverse', 'assertNumericMatrix', 'MatrixProductSpec'] },
      { module: 'src/curriculum/exactRational.ts', kind: 'EXTENSION (c12.22)', adds: ['rSumOfProducts'] },
      { module: 'src/curriculum/exactProvenance.ts', kind: 'NEW (c12.22): the approximate-provenance record, moved from coordinateGeometry and shared', adds: ['markApproximate', 'isMarkedApproximate'] },
    ],
    humanReviewed: 0, published: 0,
  };

  const granularity = {
    generatedBy: artifactLedger.generatedBy,
    c12Q4: 'OPEN — pilot evidence recorded; the question is not decided here',
    artifacts: artifactRows.map((a) => ({ contentArtifactId: a.contentArtifactId, canonicalUnitIds: a.canonicalUnitIds,
      sourceScope: a.sourceScope, objectives: a.objectives.map((o: J) => o.objective), counts: a.counts,
      visuals: a.visuals.map((v: J) => v.type) })),
    unitToArtifacts: Object.fromEntries(unitRows.map((u) => [u.unitId, u.artifacts])),
    decisions: GRANULARITY_DECISIONS.map((d) => ({
      ...d,
      measured: Object.fromEntries(d.measure(arts).map(([k, v]) => [k, v])),
    })).map(({ measure: _m, ...rest }) => rest),
    noArtifactCountTarget: true,
  };

  const coverage = {
    generatedBy: artifactLedger.generatedBy,
    canonicalUnits: (DEC.records as J[]).length,
    authorizedPilotUnits: unitRows.length,
    materiallyAuthoredUnits: unitRows.filter((u) => u.materiallyAuthored).length,
    distinctArtifacts: artifactRows.length,
    requiredAuthoredCoverage: `${unitRows.filter((u) => u.materiallyAuthored).length}/${(DEC.records as J[]).length}`,
    remainingUncoveredUnits: (DEC.records as J[]).length - unitRows.filter((u) => u.materiallyAuthored).length,
    remainingUnitIds: (DEC.records as J[]).map((u) => u.unitId).filter((id) => !unitRows.some((x) => x.unitId === id && x.materiallyAuthored)),
    representationCompleteness: unitRows.map((u) => ({ unitId: u.unitId, required: u.requiredRepresentations.length,
      modelValid: u.requiredRepresentations.filter((r: J) => r.modelValid).length,
      // c12.17: points at the hardening evidence; the artifact count is computed, not typed.
      rendererAndBrowser: `inspection/CLASS12_PILOT_BROWSER_QA.c12_22{,.firefox,.webkit}.json (${arts.length} artifacts x 5 viewports x 3 engines, served build identified) and qa-results/c12_22-browser/ALL_FAMILY_PRESENCE.txt` })),
    sourceAlignment: artifactRows.map((a) => ({ contentArtifactId: a.contentArtifactId, sourceKind: a.sourceKind, scope: a.sourceScope,
      reference: a.sourceReference })),
    reviewReadiness: 'NOT_ASSESSED — no human review packet is built for Class 12',
    aiReview: 'CLASS12_PILOT_AI_REVIEW.json (c12.17, the seven pilot artifacts), CLASS12_RELATIONS_AI_REVIEW.c12_18.json (c12.18, the six new artifacts and the changed REL-05 artifact) CLASS12_RELATIONS_AI_REVIEW.c12_19.json (c12.19, the seven Chapter 1 artifacts) CLASS12_INVERSE_TRIG_AI_REVIEW.c12_20.json (c12.20, the Chapter 2 artifacts) and CLASS12_MATRICES_AI_REVIEW.c12_22.json (c12.22, the five Chapter 3 completion artifacts): AI instructional reviews, NOT human review; they change no lifecycle state',
    humanReviewLifecycle: { sent: 0, reviewed: 0, adjudicated: 0 },
    publication: { published: 0, deployed: false },
    // c12.18: derived, not typed — n of m authorized units materially authored
    status: `${unitRows.filter((u) => u.materiallyAuthored).length}_OF_${unitRows.length}_AUTHORIZED_UNITS_MATERIALLY_AUTHORED`,
  };
  return { artifactLedger, granularity, coverage };
}

export const LEDGER_FILES = {
  artifactLedger: 'CLASS12_PILOT_ARTIFACT_LEDGER.json',
  granularity: 'CLASS12_PILOT_GRANULARITY_LEDGER.json',
  coverage: 'CLASS12_LEARN_COVERAGE.json',
} as const;

export const serialise = (d: J) => `${JSON.stringify(d, null, 1)}\n`;

export function emitLedgers(): void {
  const l = buildLedgers();
  for (const [k, f] of Object.entries(LEDGER_FILES)) fs.writeFileSync(path.join(C12, f), serialise((l as J)[k]));
}
