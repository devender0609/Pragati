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

/**
 * v0.84.0-c12.18 checkpoint 126 — THE SECOND OWNER AUTHORIZATION, kept as a
 * separate record. It mirrors learnAuthoringBatchAuthorizations[0] in
 * class12-source/CLASS12_SEQUENCING_EXCEPTION.json; a test requires the two to
 * agree. The pilot record above is not rewritten.
 */
export const CLASS12_C126_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_RELATIONS_AND_FUNCTIONS_COMPLETION',
  decidedAt: 'checkpoint 126 owner brief, section 1',
  authorizedUnits: ['C12-REL-01', 'C12-REL-02', 'C12-REL-03', 'C12-REL-04', 'C12-REL-06'],
  authorizedModules: ['class12RelationsSections.ts'],
} as const;

/**
 * v0.84.0-c12.19 checkpoint 127 — hardening and exact-core authorization. It
 * authorizes NO unit (so it adds nothing to CLASS12_AUTHORIZED_UNITS).
 */
export const CLASS12_C127_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_RELATIONS_HARDENING_AND_EXACT_RATIONAL_CORE',
  decidedAt: 'checkpoint 127 owner brief, section 1',
  authorizedUnits: [] as string[],
  covers: ['Chapter 1 hardening', 'shared exact Rational core', 'matrix and affine-function migration', 'VEC-01 narrow-screen figure', 'non-mutating verification'],
} as const;

/** Every unit any owner record authorizes: derived from the records, never listed by hand. */
/** v0.84.0-c12.20 checkpoint 128 — Inverse Trigonometric Functions (Chapter 2). */
export const CLASS12_C128_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY',
  decidedAt: 'checkpoint 128 owner brief, section 1',
  authorizedUnits: ['C12-ITF-01', 'C12-ITF-02', 'C12-ITF-03'],
  authorizedModules: ['class12InverseTrigSections.ts'],
  covers: ['minimum semantic infrastructure for these units', 'coordinateGeometry rational migration to exactRational',
    'narrow exact-angle and radical-value representation', 'Learn artifacts, representations and renderer integration', 'local verification'],
} as const;

/** c12.21 (checkpoint 129): the Chapter 2 hardening authorization. Like c12.19, it authorizes no unit. */
export const CLASS12_C129_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY_HARDENING',
  decidedAt: 'checkpoint 129 owner brief, section 1',
  authorizedUnits: [] as string[],
} as const;

/** c12.22 (checkpoint 130): complete Class 12 Matrices — exactly MAT-05 to MAT-09. */
export const CLASS12_C130_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION',
  decidedAt: 'checkpoint 130 owner brief, section 1',
  authorizedUnits: ['C12-MAT-05', 'C12-MAT-06', 'C12-MAT-07', 'C12-MAT-08', 'C12-MAT-09'],
  authorizedModules: ['class12MatricesSections.ts'],
  covers: ['minimum matrix semantic-model extensions', 'narrowly scoped exact-arithmetic extensions',
    'Learn artifacts and required representations', 'local instructional, mathematical, browser and build verification'],
  doesNotAuthorize: ['Chapter 4 Determinants', 'determinant, adjugate, rank, linear solving or inverse computation',
    'a universal symbolic algebra system', 'publication', 'deployment'],
} as const;

/** c12.23 (checkpoint 131): the Chapter 3 hardening authorization. Like c12.19 and c12.21, it authorizes no unit. */
export const CLASS12_C131_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING',
  decidedAt: 'checkpoint 131 owner brief, section 1',
  authorizedUnits: [] as string[],
} as const;

/** c12.24 (checkpoint 132): complete Class 12 Determinants — exactly DET-01 to DET-07 (policy C12-Q16). */
export const CLASS12_C132_AUTHORIZATION = {
  record: 'OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION',
  decidedAt: 'checkpoint 132 owner brief, section 1',
  authorizedUnits: ['C12-DET-01', 'C12-DET-02', 'C12-DET-03', 'C12-DET-04', 'C12-DET-05', 'C12-DET-06', 'C12-DET-07'],
  authorizedModules: ['class12DeterminantsSections.ts', 'determinant.ts'],
  covers: ['exact determinants of order 1–3, minors, cofactors, adjugates, singularity and inverses', 'triangle area and collinearity',
    'exact consistency classification of square systems of order 2–3', 'unique solutions by X = A⁻¹B',
    'Learn artifacts and representations', 'local verification'],
  doesNotAuthorize: ['general rank', 'determinants of order 4 or more', 'a general-purpose linear-algebra solver',
    'a universal symbolic algebra engine', 'removed determinant-property curriculum', 'publication', 'deployment'],
} as const;

export const CLASS12_AUTHORIZED_UNITS: readonly string[] = [
  ...CLASS12_PILOT_AUTHORIZATION.authorizedUnits, ...CLASS12_C126_AUTHORIZATION.authorizedUnits, ...CLASS12_C128_AUTHORIZATION.authorizedUnits,
  ...CLASS12_C130_AUTHORIZATION.authorizedUnits, ...CLASS12_C132_AUTHORIZATION.authorizedUnits,
];
export const isAuthorizedClass12Unit = (u: string): boolean => CLASS12_AUTHORIZED_UNITS.includes(u);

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

/**
 * v0.84.0-c12.18 checkpoint 126 — FILES THE RELATIONS-AND-FUNCTIONS BATCH
 * ADDED. Every other file it touched (relationsFunctions, visualSpecification,
 * representationContract, LearnSectionView, CompositionDiagram,
 * class12PilotSections, class12Pilot, authoredSectionPayloads) is already
 * inside the two footprints above, so the c12.14 source pin still proves that
 * nothing else under src changed.
 */
export const C12_18_BATCH_FOOTPRINT = {
  created: ['curriculum/class12RelationsSections.ts', 'features/learn/RelationFigures.tsx'],
  changed: [] as string[],
} as const;

/**
 * v0.84.0-c12.19 checkpoint 127 — the shared exact Rational core
 * (OWNER_AUTHORIZED_CLASS_12_RELATIONS_HARDENING_AND_EXACT_RATIONAL_CORE).
 * matrix.ts, relationsFunctions.ts, class12RelationsSections.ts and every
 * figure this checkpoint touches are already inside the footprints above, so
 * the c12.14 source pin still proves that nothing else under src changed.
 */
export const C12_19_EXACT_CORE_FOOTPRINT = {
  created: ['curriculum/exactRational.ts', 'test/trackedTreeGuard.ts'],
  changed: [] as string[],
} as const;

/**
 * v0.84.0-c12.20 checkpoint 128 — Inverse Trigonometric Functions and the
 * limited exact-number extension. coordinateGeometry.ts is a Class 10 module
 * outside every earlier Class 12 footprint: its migration to the exact core is
 * declared here so the c12.14 source pin still proves nothing ELSE changed.
 */
export const C12_20_INVERSE_TRIG_FOOTPRINT = {
  created: ['curriculum/inverseTrig.ts', 'curriculum/class12InverseTrigSections.ts', 'features/learn/InverseTrigFigures.tsx'] as string[],
  changed: ['curriculum/coordinateGeometry.ts', 'curriculum/exactRational.ts', 'curriculum/visualSpecification.ts',
    'curriculum/representationContract.ts', 'features/learn/LearnSectionView.tsx', 'curriculum/class12RelationsSections.ts',
    'curriculum/authoredSectionPayloads.ts'],
};

/**
 * v0.84.0-c12.22 checkpoint 130 — Class 12 Matrices completion (MAT-05 to MAT-09).
 * matrix.ts, exactRational.ts, coordinateGeometry.ts, visualSpecification.ts,
 * representationContract.ts, LearnSectionView.tsx, class12RelationsSections.ts
 * and authoredSectionPayloads.ts are already inside earlier footprints; the
 * files below are the ones this checkpoint adds, so the c12.14 source pin
 * still proves that nothing ELSE under src changed.
 */
/** c12.24 (checkpoint 132): Determinants completion — the determinant domain and the Chapter 4 lessons and figures. */
export const C12_24_DETERMINANTS_FOOTPRINT = {
  created: ['curriculum/determinant.ts', 'curriculum/class12DeterminantsSections.ts', 'curriculum/determinantFigures.ts', 'features/learn/DeterminantFigures.tsx'] as string[],
  changed: [] as string[],
};

export const C12_22_MATRICES_FOOTPRINT = {
  created: ['curriculum/exactProvenance.ts', 'curriculum/class12MatricesSections.ts', 'features/learn/MatrixProductFigure.tsx'] as string[],
  changed: [] as string[],
};
