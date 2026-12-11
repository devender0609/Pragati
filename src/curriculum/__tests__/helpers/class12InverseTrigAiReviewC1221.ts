/**
 * v0.84.0-c12.21 checkpoint 129: FOCUSED AI INSTRUCTIONAL REVIEW OF THE THREE CHAPTER 2 DRAFTS, after
 * hardening. AI (Claude), automated; NOT a human review; it sets no lifecycle state.
 *
 * History is kept, not rewritten. The c12.20 review (CLASS12_INVERSE_TRIG_AI_REVIEW.c12_20.json) stays as
 * it was: 8 MINOR findings, all corrected. 6 were found at Stage B (ITF-01: 4, ITF-02: 2) and 2 at Stage C
 * (ITF-03). This review is a new pass. Its findings are new and are counted separately, never added to
 * the c12.20 ones.
 *
 * Method: each artifact was dumped in full (every field, the teacher notes included), and every worked
 * example and check answer was re-derived independently (C1220 Y1, C1221 L1). Each artifact is recorded
 * against the twelve criteria of the brief, §19.
 */
import type { Evidence, Judgement } from './class12PilotAiReview';

export type C1221Criterion = 'mathematicalAccuracy' | 'sourceAlignment' | 'conceptualExplanation' | 'workedExamples' | 'studentChecks'
  | 'feedback' | 'representationQuality' | 'misconceptions' | 'prerequisiteUse';
export const C1221_CRITERIA: C1221Criterion[] = ['mathematicalAccuracy', 'sourceAlignment', 'conceptualExplanation', 'workedExamples', 'studentChecks',
  'feedback', 'representationQuality', 'misconceptions', 'prerequisiteUse'];
export type C1221Finding = {
  id: string; severity: 'MAJOR' | 'MINOR' | 'OBSERVATION'; criterion: C1221Criterion; found: string;
  correction: { status: 'CORRECTED' | 'OPEN'; change: string; pinnedBy?: string };
};
export type C1221Review = {
  contentArtifactId: string; units: string[]; statusBefore: string; statusAfter: string;
  criteria: Record<C1221Criterion, Judgement>; findings: C1221Finding[]; remainingLimitations: string[];
};

const M = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS', evidence, note });
const MC = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS_AFTER_CORRECTION', evidence, note });

export const AI_REVIEW_C1221: C1221Review[] = [
  {
    contentArtifactId: 'ncert_lemh1_s2_2_inverse_domains_lesson', units: ['C12-ITF-01'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: M({ explanation: [1, 2, 3, 4, 5], visuals: ['itf01_branch_table'] }, 'All six branches re-derived independently (C1221 C1–C3); each listed sine branch is checked one-one and onto exactly.'),
      sourceAlignment: MC({ explanation: [2] }, '§2.2 branches and the folio-25 table. The teacher note on ERR-56 was vague ("a longer interval") and did not place the defect in its source context; it now names the listed non-principal branches and the encoding defect.'),
      conceptualExplanation: MC({ explanation: [0, 1], quote: ['The domain and the range swap places'] }, 'Periodicity → not one-one → no inverse (REL-06). The interchange of domain and range was implicit in the arrow notation only; it is now stated.'),
      workedExamples: M({ workedExamples: ['itf01.we1', 'itf01.we2', 'itf01.we3', 'itf01.we4', 'itf01.we5'] }, 'Each re-derived.'),
      studentChecks: M({ checks: ['itf01.g1', 'itf01.g2', 'itf01.g3', 'itf01.i1', 'itf01.i2', 'itf01.i3', 'itf01.i4', 'itf01.i5'] }, ''),
      feedback: M({ checks: ['itf01.i3'] }, 'Feedback values interpolated from the evaluator; re-checked by hand.'),
      representationQuality: M({ visuals: ['itf01_branch_table'] }, 'Real table: six rows, column and row headers; brackets and removed sets readable at 320 px (screenshots inspected).'),
      misconceptions: M({}, 'Inverse as reciprocal; unrestricted domain; two-point secant domain; closed tan⁻¹ range; swapped domain and range.'),
      prerequisiteUse: M({}, 'REL-06 is the listed prerequisite and is used (invertible exactly when bijective).'),
    },
    findings: [
      { id: 'AIR21-ITF01-1', severity: 'MINOR', criterion: 'conceptualExplanation', found: 'The swap of domain and range between the restricted function and its inverse was shown only in arrow notation, never said.', correction: { status: 'CORRECTED', change: 'Explanation 1 states it for sin and says the same holds for all six.', pinnedBy: 'v0840C1221Lessons L2' } },
      { id: 'AIR21-ITF01-2', severity: 'MINOR', criterion: 'sourceAlignment', found: 'The ERR-56 teacher note ("if a copy of the text shows a longer interval") did not say which interval, in which list, or that it is a non-principal branch.', correction: { status: 'CORRECTED', change: 'The note names the two non-principal branches listed in §2.2, the encoding defect of the first in the digital file, and that it is never the principal branch.', pinnedBy: 'v0840C1221Lessons L2' } },
    ],
    remainingLimitations: ['Only the principal branches are evaluated; the alternative branches are shown as restrictions, not as inverse functions to compute with.'],
  },
  {
    contentArtifactId: 'ncert_lemh1_s2_2_principal_values_lesson', units: ['C12-ITF-02'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: M({ explanation: [1, 2, 3, 5, 6, 7], quote: ['sin⁻¹(sin 3π/5) = 2π/5'] }, 'Every value equals the independent symmetry oracle (C1221 E1–E2) and the hand table (C1220 Y1, C1221 L1).'),
      sourceAlignment: M({ explanation: [5, 6] }, '§2.2, §2.3 fragment F1 and Miscellaneous Example 6; no §2.3 F2 identity.'),
      conceptualExplanation: MC({ explanation: [8], quote: ['Finding a principal value is not the same as solving an equation'] }, 'Principal value versus the general solution of an equation was not addressed; added with a check.'),
      workedExamples: M({ workedExamples: ['itf02.we1', 'itf02.we2', 'itf02.we3', 'itf02.we4', 'itf02.we5'] }, 'Each re-derived.'),
      studentChecks: MC({ checks: ['itf02.i9', 'itf02.i10'] }, 'Two checks added: one separating the equation from the principal value, and one (sin⁻¹(sin 7π/6)) with an answer outside [0, 2π).'),
      feedback: MC({ checks: ['itf02.i9'] }, 'Misconception feedback m1 said "between 0 and π" for both cos⁻¹ and cot⁻¹; it now gives the closed and open intervals.'),
      representationQuality: M({ visuals: ['itf02_branch_table'] }, 'The table is recalled for checking answers.'),
      misconceptions: MC({}, 'Five misconceptions, one (m5, equation versus principal value) added.'),
      prerequisiteUse: M({}, 'ITF-01 listed and used; Class 11 special values and quadrant signs in the readiness check.'),
    },
    findings: [
      { id: 'AIR21-ITF02-1', severity: 'MINOR', criterion: 'conceptualExplanation', found: 'The lesson did not separate finding a principal value from solving a trigonometric equation for all its solutions.', correction: { status: 'CORRECTED', change: 'Explanation 8, check i9 and misconception m5.', pinnedBy: 'v0840C1221Lessons L2' } },
      { id: 'AIR21-ITF02-2', severity: 'OBSERVATION', criterion: 'feedback', found: 'Misconception feedback m1 said "between 0 and π" for cos⁻¹ and cot⁻¹ alike, blurring the closed and open endpoints.', correction: { status: 'CORRECTED', change: '"[0, π] for cos⁻¹ and (0, π) for cot⁻¹".', pinnedBy: 'v0840C1221Lessons L2' } },
      { id: 'AIR21-ITF02-3', severity: 'OBSERVATION', criterion: 'studentChecks', found: 'No check had a composition whose answer is a negative angle beyond the obvious, such as sin⁻¹(sin 7π/6) = −π/6.', correction: { status: 'CORRECTED', change: 'Check i10 added; its answer is read from the evaluator and pinned by the hand oracle.', pinnedBy: 'v0840C1221Lessons L1' } },
    ],
    remainingLimitations: ['Arguments that are not special values are discussed but not evaluated; their principal values are described, not computed.'],
  },
  {
    contentArtifactId: 'ncert_lemh1_s2_2_inverse_graphs_lesson', units: ['C12-ITF-03'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: M({ visuals: ['itf03_fig_sin', 'itf03_fig_cos', 'itf03_fig_tan'] }, 'Graphs pass the hardened validator (direction, required endpoints and asymptotes, identity) and ten adversarial controls (C1221 M1–M10).'),
      sourceAlignment: MC({}, 'The second objective read "each inverse trigonometric function", which widened the unit objective (graphs of sin⁻¹, cos⁻¹, tan⁻¹). It now names those three as the objective and the other three as required figures.'),
      conceptualExplanation: M({ explanation: [0, 1], quote: ['On axes with the SAME scale, swapping coordinates is the reflection in the line y = x'] }, 'Restriction, coordinate interchange, reflection, endpoints and asymptotes are each taught.'),
      workedExamples: M({ workedExamples: ['itf03.we1', 'itf03.we2', 'itf03.we3', 'itf03.we4'] }, ''),
      studentChecks: M({ checks: ['itf03.g1', 'itf03.g2', 'itf03.g3', 'itf03.i1', 'itf03.i2', 'itf03.i3', 'itf03.i4', 'itf03.i5'] }, ''),
      feedback: M({ checks: ['itf03.i3'] }, ''),
      representationQuality: MC({ visuals: ['itf03_fig_sin'] }, 'Eight sampled coordinates were stored as −0; normalized to 0 (no meaning, but it is not tidy content). Screen geometry: the mirror line has slope −1 and endpoints reflect within 1.5 px at every width (walker).'),
      misconceptions: M({}, 'Whole-graph reflection; asymptote as part of the graph; joining the sec⁻¹ pieces; unequal scales.'),
      prerequisiteUse: M({}, 'ITF-01 listed; Class 11 graphs in the readiness check.'),
    },
    findings: [
      { id: 'AIR21-ITF03-1', severity: 'MINOR', criterion: 'sourceAlignment', found: 'Objective 2 ("each inverse trigonometric function") widened the unit objective, whose mathematical objects are the graphs of sin⁻¹, cos⁻¹ and tan⁻¹.', correction: { status: 'CORRECTED', change: 'Objective names sin⁻¹, cos⁻¹, tan⁻¹ as the objective and the other three as required figures; a teacher note states the scope.', pinnedBy: 'v0840C1221Lessons L3' } },
      { id: 'AIR21-ITF03-2', severity: 'OBSERVATION', criterion: 'representationQuality', found: 'Eight sampled graph coordinates were −0.', correction: { status: 'CORRECTED', change: 'Sampling normalizes −0 to 0.', pinnedBy: 'v0840C1221Audit A4' } },
    ],
    remainingLimitations: ['The window of each graph is narrower than the printed figure (ticks beyond ±π are not drawn); listed in FIGURE_MAPPING.json.', 'No screen-reader testing was performed; the alt text and legend were checked as text only.'],
  },
];
