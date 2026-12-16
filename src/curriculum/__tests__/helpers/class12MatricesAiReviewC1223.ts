/**
 * v0.84.0-c12.23 checkpoint 131: FOCUSED AI INSTRUCTIONAL REVIEW OF THE FIVE CHAPTER 3 COMPLETION DRAFTS, after
 * hardening. AI (Claude), automated; NOT a human review; it sets no lifecycle state.
 *
 * History is kept, not rewritten. The c12.22 review (CLASS12_MATRICES_AI_REVIEW.c12_22.json) stays as it was:
 * 13 findings (1 MAJOR, 12 MINOR), all corrected. This is a new pass; its findings are new and counted
 * separately, never added to the c12.22 ones.
 *
 * Method: each artifact was dumped in full from the registry (every field, teacher notes, objectives,
 * figure captions and alt text), every worked example and check answer was re-derived by hand (pinned in
 * v0840C1222MatricesLessons S1, C1–C3 and v0840C1223Lessons L1), and the two theorems of MAT-09 were checked
 * line by line. Each finding records its evidence, the mathematical or instructional consequence, the
 * corrective action and what remains.
 */
import type { Evidence, Judgement } from './class12PilotAiReview';
import { C1222_CRITERIA, type C1222Criterion } from './class12MatricesAiReviewC1222';

export const C1223_CRITERIA = C1222_CRITERIA;
export type C1223Finding = {
  id: string; severity: 'MAJOR' | 'MINOR' | 'OBSERVATION'; criterion: C1222Criterion;
  evidence: Evidence; found: string; consequence: string;
  correction: { status: 'CORRECTED' | 'OPEN'; change: string; pinnedBy?: string };
};
export type C1223Review = {
  contentArtifactId: string; units: string[]; statusBefore: string; statusAfter: string;
  criteria: Record<C1222Criterion, Judgement>; findings: C1223Finding[]; remainingLimitations: string[];
};

/** Quotations in the c12.22 review whose text a c12.23 correction replaced, with the c12.23 finding id. */
export const C1223_SUPERSEDED_QUOTES: Record<string, string> = { 'One order alone is not the definition': 'AIR23-MAT09-1' };

const M = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS', evidence, note });
const MC = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS_AFTER_CORRECTION', evidence, note });

export const AI_REVIEW_C1223: C1223Review[] = [
  {
    contentArtifactId: 'ncert_lemh1_s3_4_5_matrix_product_lesson', units: ['C12-MAT-05'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: M({ workedExamples: ['mat05.we1', 'mat05.we2', 'mat05.we3', 'mat05.we4'] }, 'Every entry re-derived by hand (C1223 L1) and by the oracle; compatible orders, output order and each entry are taught and computed.'),
      sourceAlignment: M({ explanation: [1, 2] }, '§3.4.5 (folios 50–53); L-3.ROWBYCOL is the required representation.'),
      conceptualExplanation: M({ explanation: [0, 1, 3, 5] }, 'Rectangular products are the default; square-only reasoning is not assumed.'),
      workedExamples: M({ workedExamples: ['mat05.we1', 'mat05.we2'] }, ''),
      studentChecks: M({ checks: ['mat05.g1', 'mat05.i1', 'mat05.i4'] }, 'i1 contrasts the product with the entrywise matrix, computed.'),
      feedback: M({ checks: ['mat05.g2', 'mat05.g3'] }, 'Sums are generated from the model.'),
      representationQuality: MC({ visuals: ['mat05_fig_rowbycol'] }, 'The four panels were correct, but the validator would have accepted a figure missing a panel or with panels reordered.'),
      misconceptions: M({}, 'Entrywise product; same order/entry count; inner numbers as the order; BA assumed.'),
      prerequisiteUse: M({}, 'MAT-01 order used first in every example.'),
    },
    findings: [
      { id: 'AIR23-MAT05-1', severity: 'MINOR', criterion: 'representationQuality', evidence: { visuals: ['mat05_fig_rowbycol'] },
        found: 'validateMatrixProduct checked only that panels were inside the product and not repeated. A copy of the required figure with a panel removed, or with panels out of row-major order, validated.',
        consequence: 'The required L-3.ROWBYCOL representation could silently lose the derivation of an entry of AB while every check still passed.',
        correction: { status: 'CORRECTED', change: 'The spec carries requireAllPanels; the validator then requires every entry of AB once, in row-major order. The MAT-05 figure sets it.', pinnedBy: 'v0840C1223Representation K1' } },
    ],
    remainingLimitations: ['Entries are rational; the row-by-column method itself is the same for real entries.'],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_4_6_product_properties_lesson', units: ['C12-MAT-06'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: M({ explanation: [0, 2, 3, 4] }, 'The four AB-versus-BA cases, zero products (2 × 2 only) and the absence of cancellation re-checked.'),
      sourceAlignment: M({ explanation: [4] }, '§3.4.6 states the laws without proof; the lesson says which it proves and which it only checks.'),
      conceptualExplanation: MC({ explanation: [5], quote: ['column k of A Iₙ is column k of A'] }, 'The proof covered only Iₘ A = A while saying both identity laws were proved.'),
      workedExamples: M({ workedExamples: ['mat06.we3'] }, 'we3 labels itself a check, not a proof.'),
      studentChecks: M({ checks: ['mat06.td1'] }, 'td1 separates example, counterexample and proof.'),
      feedback: M({ checks: ['mat06.i2', 'mat06.i3'] }, 'No cancellation law is implied anywhere.'),
      representationQuality: M({ visuals: ['mat06_fig_zero'] }, ''),
      misconceptions: M({}, '"Never commute" is explicitly rejected.'),
      prerequisiteUse: M({}, ''),
    },
    findings: [
      { id: 'AIR23-MAT06-1', severity: 'MINOR', criterion: 'conceptualExplanation', evidence: { explanation: [5] },
        found: 'Explanation 5 said "The identity law is proved the same way" but proved only Iₘ A = A; A Iₙ = A was asserted, not shown.',
        consequence: 'Half of a required identity rested on assertion in a paragraph that distinguishes proof from example.',
        correction: { status: 'CORRECTED', change: 'The column argument for A Iₙ = A is added beside the row argument.', pinnedBy: 'v0840C1223Lessons L2' } },
    ],
    remainingLimitations: ['Associativity is checked, not proved (the lesson says so). An implementation storage limit can refuse one grouping of a product while the other fits; that is a limit of the representation, not of the law (model test C1223 M3).'],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_5_transpose_lesson', units: ['C12-MAT-07'],
    statusBefore: 'AI_REVIEW_ACCEPTABLE', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: M({ explanation: [3, 4] }, '(AB)′ = B′A′ proof checked index by index; A′B′ shown undefined, of another order and of another value.'),
      sourceAlignment: M({ explanation: [1] }, 'NCERT’s prime notation is kept and its relation to Aᵀ is stated in the vocabulary.'),
      conceptualExplanation: M({ explanation: [0, 2] }, 'Defined for every order.'),
      workedExamples: M({ workedExamples: ['mat07.we3', 'mat07.we4'] }, ''),
      studentChecks: M({ checks: ['mat07.i1', 'mat07.i2'] }, ''),
      feedback: M({ checks: ['mat07.i4'] }, ''),
      representationQuality: M({ visuals: ['mat07_fig_a', 'mat07_fig_at'] }, 'Subscripts rendered as subscripts (checked at 320 px in three engines).'),
      misconceptions: M({}, ''),
      prerequisiteUse: M({}, ''),
    },
    findings: [],
    remainingLimitations: ['No new finding in this pass; the c12.22 corrections hold.'],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_6_symmetric_skew_lesson', units: ['C12-MAT-08'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: M({ workedExamples: ['mat08.we2'] }, 'P = ½(A + A′), Q = ½(A − A′), P′ = P, Q′ = −Q and P + Q = A checked by hand and by the model.'),
      sourceAlignment: MC({}, 'ERR-14 re-inspected on the page images (qa-results/c12_23-matrices/ERR14_SOURCE_REINSPECTION.json): printed 5/3 on folio 66, 5/2 required by Q (folio 65) and by Q′ = −Q. The note did not say the correction is Pragati’s.'),
      conceptualExplanation: MC({ explanation: [0], quote: ['The transpose itself exists for a matrix of any order'] }, 'The square-only restriction was not separated from the transpose, which is defined for every order.'),
      workedExamples: M({ workedExamples: ['mat08.we1', 'mat08.we3'] }, ''),
      studentChecks: M({ checks: ['mat08.g1', 'mat08.g2', 'mat08.i3'] }, ''),
      feedback: M({ checks: ['mat08.i1'] }, ''),
      representationQuality: M({ visuals: ['mat08_fig_s', 'mat08_fig_q'] }, '3 × 3 fractions fully visible at 320 px.'),
      misconceptions: M({}, ''),
      prerequisiteUse: M({}, ''),
    },
    findings: [
      { id: 'AIR23-MAT08-1', severity: 'MINOR', criterion: 'conceptualExplanation', evidence: { explanation: [0] },
        found: 'The lesson said both classifications are for square matrices only but did not say that the transpose itself exists for every order.',
        consequence: 'A student could carry the square-only restriction back to the transpose (MAT-07), where it does not apply.',
        correction: { status: 'CORRECTED', change: 'A sentence distinguishes the operation (any order) from the classifications (square only).', pinnedBy: 'v0840C1223Lessons L2' } },
      { id: 'AIR23-MAT08-2', severity: 'OBSERVATION', criterion: 'sourceAlignment', evidence: {},
        found: 'The ERR-14 teacher note gave the corrected entry and the reason but did not say whose correction it is.',
        consequence: 'A reader could take the note for an official NCERT erratum.',
        correction: { status: 'CORRECTED', change: 'The note says the correction is Pragati’s, derived from the printed mathematics, and not an official NCERT erratum notice.', pinnedBy: 'v0840C1223Lessons L3' } },
    ],
    remainingLimitations: ['The uniqueness of the decomposition is offered only as an extension task.'],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_7_invertible_lesson', units: ['C12-MAT-09'],
    statusBefore: 'AI_REVIEW_MAJOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    criteria: {
      mathematicalAccuracy: MC({ explanation: [1, 4, 5], quote: ['a square matrix never has an inverse on one side only'] }, 'Uniqueness (B = BI = B(AC) = (BA)C = IC = C) and (AB)⁻¹ = B⁻¹A⁻¹ (both products, then uniqueness) are sound. The two-product emphasis did not say that over the reals a one-sided inverse of a square matrix is two-sided.'),
      sourceAlignment: M({ explanation: [0] }, '§3.7 Definition 6, Theorems 3–4.'),
      conceptualExplanation: MC({ explanation: [1] }, 'The definition, Pragati’s two-product verification and the one-sided theorem are now three separate statements.'),
      workedExamples: M({ workedExamples: ['mat09.we1', 'mat09.we2', 'mat09.we3'] }, 'No inverse is computed; every inverse is supplied and verified.'),
      studentChecks: MC({ checks: ['mat09.i1'] }, 'i1 asked what else "must be checked"; its rationale now says the second product follows for square matrices, by a theorem not proved here.'),
      feedback: M({ checks: ['mat09.i3'] }, 'Non-invertible examples with nonzero entries; the zero matrix.'),
      representationQuality: M({ visuals: ['mat09_fig_ab'] }, ''),
      misconceptions: MC({}, 'A misconception about one-sided inverses of square matrices is added (m5).'),
      prerequisiteUse: M({}, 'Associativity (MAT-06) is the key step of both proofs.'),
    },
    findings: [
      { id: 'AIR23-MAT09-1', severity: 'MAJOR', criterion: 'mathematicalAccuracy', evidence: { explanation: [1], checks: ['mat09.i1'], visuals: ['mat09_fig_ab'] },
        found: 'Explanation 1 ("One order alone is not the definition"), the figure caption ("The other order, BA, must be checked too"), check i1 and misconception m3 all stressed checking BA = I, and the only example where one product is I and the other is not was rectangular. Nothing said that for SQUARE real matrices AB = I already forces BA = I.',
        consequence: 'A student could conclude that a square matrix can have AB = I but BA ≠ I over the real numbers, which is false.',
        correction: { status: 'CORRECTED', change: 'Explanation 1 states the three things separately (the two-sided definition; checking both products as the definition applied literally; the theorem, not proved in this course, that for square real matrices one product forces the other); i1, m3 and the caption are aligned with it; misconception m5 is added. No new theorem is added to the required content.', pinnedBy: 'v0840C1223Lessons L2' } },
      { id: 'AIR23-MAT09-2', severity: 'OBSERVATION', criterion: 'sourceAlignment', evidence: {},
        found: 'The lesson defines invertibility for real entries; the application verifies rational entries. Only the safeguard note said so.',
        consequence: 'A teacher could read the checker as covering every real matrix.',
        correction: { status: 'CORRECTED', change: 'A teacher note states the distinction and that nothing computes an inverse.', pinnedBy: 'v0840C1223Lessons L3' } },
    ],
    remainingLimitations: ['The one-sided-inverse theorem is mentioned, not proved (it needs later chapters).', 'Invertibility is never decided in general; that is Chapter 4.'],
  },
];
