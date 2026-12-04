// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — THE CLASS 12 AUTHORING PILOT, AS DATA.
//
// The owner's record OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT names six
// canonical units and no others. The authoritative copy lives in
// class12-source/CLASS12_SEQUENCING_EXCEPTION.json (written by the Python
// sequencing generator); this constant mirrors it for the application, and a
// test requires the two to be identical, so neither can drift.
//
// Nothing here grants publication: every pilot artifact is `authored_draft`
// and reaches a student only through the existing authored-Learn preview
// gate (`authoredLearnAccess`). There is no Class 12 bypass.
// ===========================================================================

import type { AuthoredSection } from './authoredSection';

export const CLASS12_PILOT_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT',
  decidedAt: 'checkpoint 124 owner brief, section 1',
  authorizedUnits: ['C12-REL-05', 'C12-MAT-01', 'C12-MAT-02', 'C12-MAT-03', 'C12-MAT-04', 'C12-VEC-01'],
  authorizedModules: ['class12PilotSections.ts', 'class12Pilot.ts'],
} as const;

export type PilotUnitId = (typeof CLASS12_PILOT_AUTHORIZATION.authorizedUnits)[number];

export const isPilotUnit = (u: string): u is PilotUnitId =>
  (CLASS12_PILOT_AUTHORIZATION.authorizedUnits as readonly string[]).includes(u);

/** Class 12 artifacts are recognised by their NCERT Class XII book ids. */
export const isClass12Artifact = (a: AuthoredSection): boolean =>
  /^ncert_lemh[12]_/.test(a.source.officialChapterId);

/**
 * The pilot stages, in the order the owner set. Stage membership is by
 * canonical unit, so an artifact belongs to the stage of the units it teaches.
 */
export const PILOT_STAGES: Array<{ stage: 'A' | 'B' | 'C'; units: PilotUnitId[] }> = [
  { stage: 'A', units: ['C12-REL-05'] },
  { stage: 'B', units: ['C12-MAT-01', 'C12-MAT-02', 'C12-MAT-03', 'C12-MAT-04'] },
  { stage: 'C', units: ['C12-VEC-01'] },
];

/**
 * The pilot's DECLARED source footprint: every non-test file under src/ the
 * pilot created or changed. Everything else under src/ must stay
 * byte-identical to the c12.15 hardened baseline, and a test proves it by
 * hashing the remainder against a digest pinned from that archive.
 */
export const PILOT_SOURCE_FOOTPRINT = {
  created: [
    'curriculum/class12Pilot.ts', 'curriculum/class12PilotSections.ts', 'curriculum/matrix.ts',
    'features/learn/CompositionDiagram.tsx', 'features/learn/MatrixArrayFigure.tsx', 'features/learn/PositionVectorFigure.tsx',
  ],
  changed: [
    'curriculum/relationsFunctions.ts', 'curriculum/coordinateSpace.ts', 'curriculum/visualSpecification.ts',
    'curriculum/representationContract.ts', 'curriculum/authoredSection.ts', 'curriculum/authoredSections.ts',
    'features/learn/LearnSectionView.tsx', 'features/learn/learnSectionContent.ts', 'features/student/AuthoredLearn.tsx',
    // Stage C: MathText draws vector names (U+20D7 is not in the UI font); text without the mark renders exactly as before.
    'design/LessonBlocks.tsx', 'index.css',
  ],
} as const;

/**
 * v0.84.0-c12.17 checkpoint 125 — FILES THE HARDENING CHANGED OUTSIDE THE
 * PILOT FOOTPRINT, each for a stated reason. Declared so the c12.14 source
 * pin can still prove that NOTHING ELSE in src changed.
 *   • build-time draft protection: the payload registry split
 *     (authoredSectionPayloads, authoredChapterIds, authoredSections), the
 *     §7.4 payload moved verbatim out of demonstrationSection into its own
 *     replaceable module (demonstrationSectionPayload; fractionsChapter and
 *     contentArtifact read it there), modules that bypassed the registry now
 *     read through it (chapterQuality, distractorAudit, productionStage,
 *     curriculumCompletenessAudit, ChapterReviewPreview), and admin surfaces
 *     that say "not in this build" (DraftsNotInThisBuild, DemonstrationSection-
 *     Preview, App's Admin & Research banner);
 *   • pilot figure layout: labelPlacement (new).
 */
export const C12_17_HARDENING_FOOTPRINT = {
  created: [
    'curriculum/authoredSectionPayloads.ts', 'curriculum/authoredChapterIds.ts', 'curriculum/demonstrationSectionPayload.ts',
    'features/admin/DraftsNotInThisBuild.tsx', 'features/learn/labelPlacement.ts',
  ],
  changed: [
    'App.tsx', 'curriculum/demonstrationSection.ts', 'curriculum/fractionsChapter.ts', 'curriculum/contentArtifact.ts',
    'curriculum/chapterQuality.ts', 'curriculum/distractorAudit.ts', 'curriculum/productionStage.ts',
    'curriculum/curriculumCompletenessAudit.ts', 'features/admin/ChapterReviewPreview.tsx',
    'features/admin/DemonstrationSectionPreview.tsx',
  ],
} as const;
