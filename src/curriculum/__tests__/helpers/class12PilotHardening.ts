/**
 * v0.84.0-c12.17 checkpoint 125 — HARDENING LEDGERS, built from the live
 * registry and the review data, so the files on disk can always be
 * recomputed and compared (as the c12.16 ledgers are).
 *
 *   CLASS12_PILOT_AI_REVIEW.json          the seven-artifact AI review (not human review)
 *   CLASS12_PILOT_GRANULARITY_CHALLENGE.json  independent challenge of the first-green decisions
 *   CLASS12_PILOT_ARCHITECTURE_AUDIT.json   what the pilot models establish, and what they do not
 */
import fs from 'node:fs';
import path from 'node:path';
import { C12_PILOT_SECTIONS, GRANULARITY_DECISIONS } from '../../class12PilotSections';
import { AI_REVIEW, AI_REVIEW_CRITERIA } from './class12PilotAiReview';
import { C12 } from './class12PilotLedger';

type J = Record<string, unknown>;
const GEN = 'src/curriculum/__tests__/helpers/class12PilotHardening.ts (checkpoint 125, c12.17)';

export function buildAiReviewLedger(): J {
  const counts = (k: 'statusBefore' | 'statusAfter') =>
    AI_REVIEW.reduce<Record<string, number>>((m, a) => ({ ...m, [a[k]]: (m[a[k]] ?? 0) + 1 }), {});
  const findings = AI_REVIEW.flatMap((a) => a.findings.map((f) => ({ artifact: a.contentArtifactId, ...f })));
  return {
    generatedBy: GEN,
    reviewKind: 'AI_INSTRUCTIONAL_REVIEW',
    reviewer: 'Claude (AI), automated structured review',
    notHumanReview: 'This review changes no lifecycle state. Every artifact remains authored_draft; human review, adjudication and publication are 0.',
    method: 'Each artifact read in full from the registry; each mapped objective judged separately against the criteria; every defect corrected in this checkpoint (with the regression that pins it) or left OPEN with a reason. Evidence pointers and quotations are verified against the artifacts by tests.',
    criteria: AI_REVIEW_CRITERIA,
    artifacts: AI_REVIEW.length,
    objectivesReviewed: AI_REVIEW.reduce((n, a) => n + a.objectives.length, 0),
    statusBefore: counts('statusBefore'),
    statusAfter: counts('statusAfter'),
    findingCounts: {
      total: findings.length,
      major: findings.filter((f) => f.severity === 'MAJOR').length,
      minor: findings.filter((f) => f.severity === 'MINOR').length,
      observations: findings.filter((f) => f.severity === 'OBSERVATION').length,
      corrected: findings.filter((f) => f.correction.status === 'CORRECTED').length,
      open: findings.filter((f) => f.correction.status === 'OPEN').length,
    },
    openFindings: findings.filter((f) => f.correction.status === 'OPEN'),
    reviews: AI_REVIEW,
  };
}

export function buildGranularityChallenge(): J {
  const measured = Object.fromEntries(GRANULARITY_DECISIONS.map((g) => [g.id, Object.fromEntries(g.measure(C12_PILOT_SECTIONS))]));
  return {
    generatedBy: GEN,
    purpose: 'Independent challenge (c12.17) of the first-green granularity decisions, from the corrected artifacts.',
    decisions: [
      {
        id: 'GD-C12-MAT0203', firstGreen: 'SEPARATE_ARTIFACTS', outcome: 'CONFIRMED',
        evidence: [
          'Distinct objectives: MAT-02 recognises properties of numeric matrices; MAT-03 forms and solves equations from symbolic entries.',
          'Different reasoning actions: checking conditions in a fixed order versus generating mn entry equations and solving them (now including simultaneous pairs).',
          'Prerequisites: each depends only on MAT-01; neither depends on the other, so a shared artifact would invent a dependency.',
          'Check design: "list every property" items versus "find the unknowns / no solution" items; a shared Try-it stage would interleave the two.',
          'After correction MAT-03 is larger (a shared-unknowns explanation, example and check), which strengthens the case.',
        ],
        measured: measured['GD-C12-MAT0203'],
      },
      {
        id: 'GD-C12-MAT04', firstGreen: 'SPLIT_INTO_COMPLEMENTARY_ARTIFACTS', outcome: 'CONFIRMED',
        evidence: [
          'Complete and non-duplicated: II.1#06.a and #08.a in the addition artifact, #07.a and #08.b in the scalar artifact, no requirement in both (v0840C1217PilotMath M11).',
          'The scalar artifact\'s prerequisite on the addition artifact is justified by its own content: both distributive laws and 2P + 3X = 5Q use addition. It is artifact progression INSIDE MAT-04, not a canonical unit edge.',
          'The only shared notion, the negative matrix, is met as −A (addition) and as (−1)A (scalar); each lesson links the other rather than re-teaching it.',
        ],
        measured: measured['GD-C12-MAT04'],
      },
      {
        id: 'GD-C12-REL05', firstGreen: 'ONE_UNIT_ONE_ARTIFACT', outcome: 'CONFIRMED',
        evidence: [
          'Placed in Chapter 1 (Relations and Functions), the chapter the textbook places it in, with canonicalRole REQUIRED_PREREQUISITE and assessment scope NOT_SUMMATIVE_SCOPE unchanged.',
          'Discoverable: the lesson row carries "Required groundwork for later chapters" (browser walk lessonRowRoleTag at all five widths).',
          'It is not optional: it is a REQUIRED prerequisite of invertible functions and the chain rule.',
        ],
        measured: measured['GD-C12-REL05'],
      },
      {
        id: 'GD-C12-VEC01', firstGreen: 'ONE_UNIT_ONE_ARTIFACT', outcome: 'CONFIRMED',
        evidence: ['The three requirements build on one another; the added axis-aligned check did not change the shape.'],
        measured: measured['GD-C12-VEC01'],
      },
    ],
    pilotLimitation: {
      oneUnitToSeveralArtifacts: 'PRODUCT_VALIDATED (MAT-04 → two artifacts, both in the product and walked in the browser)',
      severalUnitsToOneArtifact: 'NOT_PRODUCT_VALIDATED — evaluated only as a measured candidate (MAT-02 + MAT-03) and rejected on evidence. No artifact in the product teaches two canonical units. Neither mapping direction should be described as validated in both directions.',
      openQuestion: 'The granularity question stays OPEN in the policy register; this pilot supplies evidence for four decisions and no general rule.',
    },
  };
}

export function buildArchitectureAudit(): J {
  return {
    generatedBy: GEN,
    scope: 'The matrix (matrix.ts), vector (coordinateSpace.ts) and composition (relationsFunctions.ts) models used by the six pilot units, against the owner-selected hybrid direction.',
    establishes: [
      'Exact arithmetic on ONE Rational type (coordinateGeometry) across matrices, vectors and points; no floats in any pilot number shown to students.',
      'Entrywise matrix semantics (order, equality, addition, scalar multiples) with rejection codes, immutable values (frozen in c12.17) and a safe-integer guard.',
      'Linear unknown entries (LinearExpr) sufficient for the textbook\'s equality examples, including an unknown on both sides; solving stops at entrywise substitution and checks hand solutions by substitution.',
      'A Vector3D type distinct from Point3D, position vectors that carry their origin, displacement as endpoint difference, exact radical magnitudes, and an explicit "no direction" for the zero vector.',
      'Finite composition on Relations, with the strict whole-domain composite and (c12.17) the explicit natural-domain composite, consistent with the real-function compose.',
      'Representations registered by family with a model-level validator, renderer consumption via data-visual-kind, and browser visibility.',
    ],
    doesNotEstablish: [
      'Any symbolic expression system: LinearExpr is linear, single-letter, matrix-local. It is not evidence that the calculus expression architecture is solved.',
      'Irrational or function-valued matrix entries (the textbook uses √6 and, later, entries such as cos x): entries are rational only.',
      'Elimination or any general solver (deliberately absent; simultaneous pairs are taught, not computed).',
      'Real-function composition with exact values: RealFunction evaluates in floating point; the lesson prints values from it only where they are exact small integers or a named expression (log 2).',
      'Vector algebra beyond position vectors and magnitude (no addition, scalar multiples, components î ĵ k̂, direction cosines or products).',
    ],
    reusable: ['Rational (coordinateGeometry)', 'Matrix value + entrywise operations', 'LinearExpr substitution/formatting', 'composeFiniteOnNaturalDomain', 'Vector3D/PositionVector/magnitude', 'labelPlacement (generic SVG label placement)', 'keepMathTogether (prose line-break control)'],
    narrowAssumptions: [
      'Matrix entries are Rationals within the safe-integer range.',
      'Unknown names are single lower-case letters; expressions are linear.',
      'Vector components are rational; magnitudes are coefficient·√radicand.',
    ],
    avoidableDuplication: [
      'Rational add/sub/mul are re-implemented privately in coordinateGeometry, coordinateSpace, circleRegion, probabilitySpace, conicSections, straightLine and matrix; only matrix has an overflow guard. Consolidating them into one exact-number module is a candidate BEFORE calculus work; it was not done here because the other modules serve frozen prior-class content.',
    ],
    extensionPoints: ['matrix product/transpose/determinant would extend matrix.ts (not authorized)', 'vector addition would extend coordinateSpace Vector3D (not authorized)', 'entries beyond rationals would need an exact-number type with radicals (not designed)'],
    sharedExpressionRequirementsObserved: 'Only linear forms in matrix entries (MAT-03). No pilot unit required a shared expression representation across models.',
  };
}

export const HARDENING_FILES = {
  aiReview: 'CLASS12_PILOT_AI_REVIEW.json',
  granularityChallenge: 'CLASS12_PILOT_GRANULARITY_CHALLENGE.json',
  architectureAudit: 'CLASS12_PILOT_ARCHITECTURE_AUDIT.json',
} as const;

export function buildHardeningLedgers(): Record<keyof typeof HARDENING_FILES, J> {
  return { aiReview: buildAiReviewLedger(), granularityChallenge: buildGranularityChallenge(), architectureAudit: buildArchitectureAudit() };
}
export const serialiseJ = (d: J) => `${JSON.stringify(d, null, 1)}\n`;
export function emitHardeningLedgers(): void {
  const l = buildHardeningLedgers();
  for (const [k, f] of Object.entries(HARDENING_FILES)) fs.writeFileSync(path.join(C12, f), serialiseJ(l[k as keyof typeof HARDENING_FILES]));
}
