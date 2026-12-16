// v0.61 §12 — THE DEMONSTRATION SECTION.
//
// Ganita Prakash Grade 6, Chapter 7 Fractions,
// Section 7.4 "Marking Fraction Lengths on the Number Line" (p. 160).
//
// WHY THIS SECTION
//
// 1. It is a genuine gap. Pragati's `fractions` module has 104 items
//    and 7 lessons and NO coverage of 7.4.
// 2. It realises a NAMED Middle Stage competency — C-1.4 explicitly
//    says "visualises them on the number line". This is not an
//    inferred mapping.
// 3. It is inherently visual, so it forces the visual specification
//    system to be built rather than deferred.
// 4. It is small enough to complete properly. The objective is to
//    prove the standard, not to cover the chapter.
//
// v0.84.0-c12.17 checkpoint 125 — this module now holds the section's
// METADATA only (source, competencies, status). The lesson payload (visuals,
// student and teacher content) moved to demonstrationSectionPayload.ts, one
// of the payload modules a public build replaces, so the draft prose is not
// shipped. The content itself is unchanged, byte for byte.
//
// STATUS: authored_draft. NOT published, NOT student-ready.
// No educator has reviewed this. `v061DemonstrationSection.test.ts`
// asserts it cannot be marked published.

import type { StagedCompetencyId } from './ncfStages';
import { emptyUnitStatus, type UnitContentStatus } from './contentStatus';


// ---------------------------------------------------------------------------
// Source and mapping
// ---------------------------------------------------------------------------

import { officialStartPage } from './officialSections';

export const DEMO_SECTION_SOURCE = {
  officialSectionId: 'ncert_gp_c6_s7_4',
  officialChapterId: 'ncert_gp_c6_ch07_fractions',
  chapterNumber: 7,
  chapterTitle: 'Fractions',
  sectionNumber: '7.4',
  exactTitle: 'Marking Fraction Lengths on the Number Line',
  // v0.83.1 §C — was 160. The printed folio is 159, confirmed by the
  // page itself and by the typesetting marker on it. Read from the
  // official registry so the two can never disagree again.
  startPage: officialStartPage('ncert_gp_c6_s7_4'),
  textbook: 'Ganita Prakash, Grade 6 (NCERT, Reprint 2026-27)',
  sourceReference: 'https://ncert.nic.in/textbook/pdf/fegp1dd.zip',
  chapterFile: 'fegp107.pdf',
  inspectionDate: '2026-08-24',
  evidenceProvenance: 'primary_source_verified' as const,
} as const;

export const DEMO_SECTION_COMPETENCIES: Array<{
  id: StagedCompetencyId;
  text: string;
  justification: string;
}> = [
  {
    id: 'MIDDLE:C-1.4',
    text: 'Explores and understands sets of numbers — whole numbers, fractions, integers, rational numbers, real numbers — and their properties, and visualises them on the number line',
    justification:
      'Direct: the competency names the number line explicitly, and this section is its Grade 6 realisation for fractions. Among the least interpretive mappings available.',
  },
  {
    id: 'MIDDLE:C-1.6',
    text: 'Explores and applies fractions (both as ratios and in decimal form) in daily-life situations',
    justification:
      'Supporting: the section treats a fraction as a LENGTH, which is the measurement sense underpinning ratio use. Weaker than C-1.4 and offered for educator confirmation, not asserted.',
  },
];

/** Every mapping above is a maintainer's proposal. */
export const DEMO_SECTION_MAPPING_STATUS = 'competency_proposed' as const;

export type WorkedExample = {
  id: string;
  prompt: string;
  steps: Array<{ text: string; reasoning: string }>;
  answer: string;
  /** Which visual supports it, if any. */
  visualRef?: string;
};

export type MisconceptionRecord = {
  id: string;
  misconception: string;
  whyItHappens: string;
  studentFeedback: string;
  teacherNote: string;
};

// ---------------------------------------------------------------------------
// Status — deliberately NOT published
// ---------------------------------------------------------------------------

/**
 * v0.61 §12 — the honest status of this section.
 *
 * Lesson, worked examples and visuals are authored and concept-specific.
 * NOTHING is reviewed. No educator has seen it. It is not student-ready
 * and it is not a complete unit, and the axes say so individually
 * rather than being summarised into one optimistic flag.
 */
export function demonstrationSectionStatus(): UnitContentStatus {
  const s = emptyUnitStatus(DEMO_SECTION_SOURCE.officialSectionId);
  s.officialCurriculum = 'mapped';
  s.lesson = 'authored_draft';
  s.workedExamples = 'draft';
  s.visuals = 'concept_specific';
  s.guidedPractice = 'draft';
  s.independentPractice = 'draft';
  s.mixedApplicationPractice = 'draft';
  s.teacherResources = 'draft';
  // No blueprint exists for this section.
  s.unitCheck = 'unavailable';
  return s;
}
