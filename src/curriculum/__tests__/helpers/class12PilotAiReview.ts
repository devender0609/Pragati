/**
 * v0.84.0-c12.17 checkpoint 125 — STRUCTURED AI INSTRUCTIONAL REVIEW OF THE
 * SEVEN CLASS 12 PILOT DRAFTS.
 *
 * THIS IS AN AI REVIEW (Claude, automated), NOT A HUMAN REVIEW. It sets no
 * lifecycle state: every artifact stays authored_draft, with zero sent,
 * reviewed, adjudicated or published.
 *
 * Method: each artifact was read in full from the registry (a dump of every
 * field, not test summaries), each canonical objective was judged separately
 * against the criteria below, and every defect found was either corrected in
 * this checkpoint (with the test that pins the correction) or left OPEN with
 * a reason. Evidence is given as pointers into the artifact (explanation
 * indices, worked-example and check ids, visual ids) and short quotations;
 * `class12PilotAiReview` tests verify every pointer exists and every
 * quotation is present, so the review cannot drift from the content.
 *
 * Source alignment is judged against the c12 inspection readings already in
 * class12-source/inspection/readings (no new sources were acquired).
 */
export const AI_REVIEW_CRITERIA = [
  'sourceAlignment', 'mathematicalCorrectness', 'conceptualExplanation', 'prerequisiteActivation', 'workedExamples',
  'misconceptionHandling', 'requiredRepresentations', 'studentCheckQuality', 'answerFeedbackCorrectness', 'summary',
  'accessibility', 'duplication',
] as const;
export type Criterion = (typeof AI_REVIEW_CRITERIA)[number];
export type ReviewStatus = 'AI_REVIEW_ACCEPTABLE' | 'AI_REVIEW_MINOR_EDITS_REQUIRED' | 'AI_REVIEW_MAJOR_EDITS_REQUIRED' | 'AI_REVIEW_UNRESOLVED';
export type Evidence = { explanation?: number[]; workedExamples?: string[]; checks?: string[]; visuals?: string[]; quote?: string[] };
export type Judgement = { status: 'MEETS' | 'MEETS_AFTER_CORRECTION' | 'PARTIAL' | 'NOT_MET'; evidence: Evidence; note: string };
export type Finding = {
  id: string; severity: 'MAJOR' | 'MINOR' | 'OBSERVATION'; criterion: Criterion; found: string;
  correction: { status: 'CORRECTED' | 'OPEN'; change: string; pinnedBy?: string };
};
export type ObjectiveReview = { objective: string; criteria: Partial<Record<Criterion, Judgement>> };
export type ArtifactReview = {
  contentArtifactId: string; units: string[]; statusBefore: ReviewStatus; statusAfter: ReviewStatus;
  objectives: ObjectiveReview[]; artifactCriteria: Partial<Record<Criterion, Judgement>>; findings: Finding[];
};

const M = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS', evidence, note });
const MC = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS_AFTER_CORRECTION', evidence, note });

export const AI_REVIEW: ArtifactReview[] = [
  {
    contentArtifactId: 'ncert_lemh1_s1_4_f1_composition_lesson', units: ['C12-REL-05'],
    statusBefore: 'AI_REVIEW_MAJOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Form g ∘ f (order of composition)', criteria: {
        sourceAlignment: M({ explanation: [1, 2], quote: ['The textbook prints the symbol as the letters "gof"'] }, 'Matches §1.4 Definition: f: A → B, g: B → C, (g ∘ f)(x) = g(f(x)); the "gof" print form is named.'),
        mathematicalCorrectness: M({ workedExamples: ['rel05.we1'], checks: ['rel05.g2'] }, 'Pairs 1→5, 2→9, 3→13 re-derived by hand; g2 answer 13 = g(f(3)) = g(6).'),
        conceptualExplanation: M({ explanation: [0, 2] }, 'Inner/outer roles and right-to-left reading are stated before any computation.'),
        workedExamples: M({ workedExamples: ['rel05.we1'] }, 'Existence check first, then element tracing, then the domain and codomain of the result.'),
        studentCheckQuality: M({ checks: ['rel05.g1', 'rel05.g2'] }, 'One conceptual (which acts first) and one computational check.'),
        answerFeedbackCorrectness: M({ checks: ['rel05.g1', 'rel05.g2'] }, 'Answers and reasons verified.'),
      } },
      { objective: 'State where the composite is defined (range inside domain; otherwise the restricted domain)', criteria: {
        sourceAlignment: M({ explanation: [3, 6] }, 'The textbook defines g ∘ f for g: B → C; the restricted natural domain is the same rule the real-function example (log(x − 3), x > 3) already uses.'),
        mathematicalCorrectness: MC({ explanation: [3], workedExamples: ['rel05.we2'], checks: ['rel05.i5'], quote: ['It is still a function on the smaller set {1, 3}'] }, 'First green said only "g ∘ h is not defined on A". Corrected: not defined on the whole of A, defined on {1, 3} (1 → 5, 3 → 13).'),
        conceptualExplanation: MC({ explanation: [3], quote: ['When the codomain of f is the domain of g'] }, 'Now separates codomain from range and states when the condition is automatic.'),
        workedExamples: MC({ workedExamples: ['rel05.we2'] }, 'A restriction step was added to the failing example.'),
        studentCheckQuality: MC({ checks: ['rel05.g3', 'rel05.i3', 'rel05.i5'] }, 'i5 (new) asks for the subset on which g ∘ h is defined.'),
        answerFeedbackCorrectness: M({ checks: ['rel05.i3', 'rel05.i5'] }, 'x > 3 and {1, 3} verified by hand.'),
      } },
      { objective: 'Show that g ∘ f and f ∘ g generally differ', criteria: {
        sourceAlignment: M({ explanation: [4] }, 'Order dependence is §1.4 content.'),
        mathematicalCorrectness: M({ workedExamples: ['rel05.we3'], checks: ['rel05.i1', 'rel05.i2'] }, 'p ∘ r and r ∘ p on {1, 2, 3} and (v ∘ u)(−2) = 0, (u ∘ v)(−2) = 6 re-derived.'),
        conceptualExplanation: M({ explanation: [4] }, 'Two distinct failure modes: one order undefined; both defined but different.'),
        workedExamples: M({ workedExamples: ['rel05.we3'] }, 'Symbolic forms plus a single distinguishing argument.'),
        studentCheckQuality: M({ checks: ['rel05.i1', 'rel05.i2'] }, 'Finite and real cases.'),
        answerFeedbackCorrectness: M({ checks: ['rel05.i1', 'rel05.i2'] }, 'Verified.'),
      } },
      { objective: 'Distinguish composition from multiplication of function values', criteria: {
        sourceAlignment: M({ explanation: [5] }, 'Supports the later chain rule; consistent with Class 11 algebra of functions.'),
        mathematicalCorrectness: M({ workedExamples: ['rel05.we4'], checks: ['rel05.i4'] }, '(u·v)(1) = 3 vs (v ∘ u)(1) = 9.'),
        conceptualExplanation: M({ explanation: [5] }, 'Same-input multiplication vs feeding an output in.'),
        workedExamples: M({ workedExamples: ['rel05.we4'] }, 'Error-analysis example.'),
        studentCheckQuality: M({ checks: ['rel05.i4'] }, 'Yes/no with a counterexample as feedback.'),
        answerFeedbackCorrectness: M({ checks: ['rel05.i4'] }, 'Verified.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({ quote: ['Find the image of an element under a function given by a rule or an arrow diagram.'] }, 'Images, domain and range checked first.'),
      misconceptionHandling: MC({ quote: ['name that smaller domain'] }, 'Four first-green misconceptions plus m5 (declaring the composite undefined everywhere).'),
      requiredRepresentations: MC({ visuals: ['rel05_fig_compose', 'rel05_fig_fail'] }, 'Fig 1.5 relationship; the failing diagram now states where g ∘ h is defined.'),
      summary: MC({ quote: ['otherwise only on the elements whose output does'] }, 'Summary updated to the restricted-domain rule.'),
      accessibility: M({ visuals: ['rel05_fig_compose', 'rel05_fig_fail'] }, 'Alt text lists every arrow; the composite is also given as text under the figure.'),
      duplication: M({}, 'No overlap with other pilot artifacts; inverses are deferred to REL-06 by mustNotIntroduce.'),
    },
    findings: [
      { id: 'AIR-REL05-1', severity: 'MAJOR', criterion: 'mathematicalCorrectness', found: 'Treated composition as all-or-nothing: "g ∘ h is not defined on A" with no mention that g ∘ h is a function on {1, 3}, inconsistent with the lesson\'s own log(x − 3) example.', correction: { status: 'CORRECTED', change: 'composeFiniteOnNaturalDomain added to the model; explanation 3, rel05.we2, rel05.i5, summary and m5 teach the restricted domain.', pinnedBy: 'v0840C1217PilotMath M1–M4' } },
      { id: 'AIR-REL05-2', severity: 'MINOR', criterion: 'requiredRepresentations', found: 'The failing diagram\'s text said "g ∘ h does not exist".', correction: { status: 'CORRECTED', change: 'CompositionDiagram states "not defined on the whole of A … It is defined on {1, 3}".', pinnedBy: 'v0840C1216Class12Pilot 6' } },
      { id: 'AIR-REL05-3', severity: 'MINOR', criterion: 'accessibility', found: 'At 320 px the three-set diagram scrolled sideways inside its card; set C was off-screen until scrolled, with no cue. (First recorded as an OBSERVATION; raised to MINOR in the final 320 px screenshot review because the codomain of the composite was hidden.)', correction: { status: 'CORRECTED', change: 'The diagram scales to fit its card (no minimum width) and padding tightens below the sm breakpoint; all three sets are visible at 320 px. Limit: at 320 px the smallest SVG label renders at about 7 px; the caption repeats every mapping at body size.', pinnedBy: 'browser walk: composition_diagram localScroll false at all five widths; screenshots' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_2_matrix_order_lesson', units: ['C12-MAT-01'],
    statusBefore: 'AI_REVIEW_MAJOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Represent information as a matrix of rows and columns', criteria: {
        sourceAlignment: M({ explanation: [0, 1] }, '§3.2 introduces matrices through tabulated data; an original fruit-stall table is used.'),
        mathematicalCorrectness: M({ visuals: ['mat01_fig_rowcol'], workedExamples: ['mat01.we1'] }, 'Displayed grid equals the semantic matrix cell by cell (M9).'),
        conceptualExplanation: M({ explanation: [1] }, 'Position carries meaning.'),
        workedExamples: M({ workedExamples: ['mat01.we1'] }, 'Order and one entry with its meaning.'),
        studentCheckQuality: M({ checks: ['mat01.g2'] }, 'Entry with its meaning.'),
        answerFeedbackCorrectness: M({ checks: ['mat01.g2'] }, 'm₂₁ = 9 verified.'),
      } },
      { objective: 'State the order m × n and count entries', criteria: {
        sourceAlignment: M({ explanation: [2, 4] }, 'Order and possible orders for a given number of entries.'),
        mathematicalCorrectness: M({ workedExamples: ['mat01.we2', 'mat01.we4'], checks: ['mat01.i2'] }, 'Orders for 6, 7, 12 entries enumerated by hand.'),
        conceptualExplanation: M({ explanation: [2] }, '3 × 2 vs 2 × 3 distinguished.'),
        workedExamples: M({ workedExamples: ['mat01.we2', 'mat01.we4'] }, 'Includes an error analysis.'),
        studentCheckQuality: M({ checks: ['mat01.g1', 'mat01.g3', 'mat01.i2'] }, 'Graded.'),
        answerFeedbackCorrectness: M({ checks: ['mat01.g1', 'mat01.g3', 'mat01.i2'] }, 'Verified.'),
      } },
      { objective: 'Name entries aᵢⱼ and construct a matrix from a rule', criteria: {
        sourceAlignment: M({ explanation: [3, 5] }, 'aᵢⱼ notation and construction from a rule (Exercise 3.1 style).'),
        mathematicalCorrectness: M({ workedExamples: ['mat01.we3'], checks: ['mat01.i1', 'mat01.i3', 'mat01.i4'] }, 'aᵢⱼ = 2i − j, bᵢⱼ = i + j and (i + j)²/2 re-derived; indices 1-based on screen (M9).'),
        conceptualExplanation: M({ explanation: [3] }, 'Row index first, non-existent entries named.'),
        workedExamples: M({ workedExamples: ['mat01.we3'] }, 'Every entry computed with i fixed per row.'),
        studentCheckQuality: M({ checks: ['mat01.i1', 'mat01.i3', 'mat01.i4'] }, 'Construction, existence and an exact fraction.'),
        answerFeedbackCorrectness: M({ checks: ['mat01.i4'] }, '9/2 exact.'),
      } },
      { objective: 'Respect the real-entries restriction', criteria: {
        sourceAlignment: M({ explanation: [6] }, 'CBSE restriction to real entries.'),
        mathematicalCorrectness: M({ explanation: [6] }, 'Statement only.'),
        conceptualExplanation: M({ explanation: [6] }, 'Brief, as appropriate.'),
        workedExamples: M({ workedExamples: ['mat01.we3'] }, 'Rule-built entries are real.'),
        studentCheckQuality: M({ checks: ['mat01.i4'] }, 'Indirect.'),
        answerFeedbackCorrectness: M({ checks: ['mat01.i4'] }, 'Verified.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({ quote: ['Read a value from a table by its row and column headings.'] }, 'Table reading.'),
      misconceptionHandling: M({}, 'Columns-first order, transposed indices, rounding.'),
      requiredRepresentations: M({ visuals: ['mat01_fig_rowcol', 'mat01_fig_names'] }, 'L-3.ROWCOL with row and column headers; entry names.'),
      summary: M({}, 'Complete.'),
      accessibility: MC({ visuals: ['mat01_fig_rowcol'] }, 'Semantic table with headers; "3 × 4" no longer breaks across lines (no-break spaces).'),
      duplication: M({}, 'Types, equality and operations deferred by mustNotIntroduce.'),
    },
    findings: [
      { id: 'AIR-MAT01-1', severity: 'MINOR', criterion: 'accessibility', found: 'Orders such as "3 × 4" and tuples broke across lines at 390 px (all matrix artifacts).', correction: { status: 'CORRECTED', change: 'keepMathTogether: no-break spaces inside orders, single-letter sums and numeric tuples of pilot prose.', pinnedBy: 'v0840C1217PilotMath M14' } },
      { id: 'AIR-MAT01-2', severity: 'MAJOR', criterion: 'requiredRepresentations', found: 'Found in the final 320 px screenshot review, after an earlier walk had passed: matrices with three columns (and the fruit-labelled table M) were wider than the card, so the last column scrolled out of view with no cue and a 3 × 3 matrix read as 3 × 2 with a stray bracket mark. The walk recorded localScroll but did not treat it as a failure. Affects every matrix artifact at 320 px; this unit teaches order, so it is MAJOR.', correction: { status: 'CORRECTED', change: 'MatrixArrayFigure: header labels may wrap ("Column" over "1"), the order "(3 × 3)" is kept together, cell padding and minimum width tighten below the sm breakpoint. Presentation only: no value, order or structure changed. The walk now fails any matrix frame that overflows.', pinnedBy: 'walkClass12Pilot matrix-frame check; qa-results/c12_17-browser/MATRIX_OVERFLOW_NEGATIVE_CONTROL_before_fix.json (5 failures at 320 px before the fix)' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_3_types_lesson', units: ['C12-MAT-02'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Recognise row, column, square, diagonal and scalar matrices', criteria: {
        sourceAlignment: M({ explanation: [1, 2, 3, 4] }, 'Definitions match §3.3 (diagonal: off-diagonal entries zero; scalar: equal diagonal).'),
        mathematicalCorrectness: MC({ explanation: [3], workedExamples: ['mat02.we1', 'mat02.we3'], quote: ['and the 0 on its diagonal is allowed'] }, 'Classifications agree with the model (M7, M8); the printed "(the model agrees)" was replaced.'),
        conceptualExplanation: M({ explanation: [6] }, 'Teaches the checking ORDER (order, then off-diagonal, then diagonal, then zeros), i.e. conditions not just names.'),
        workedExamples: M({ workedExamples: ['mat02.we1', 'mat02.we3'] }, '1 × 1 and a diagonal matrix with a zero on its diagonal.'),
        studentCheckQuality: M({ checks: ['mat02.g2', 'mat02.g3', 'mat02.i2'] }, 'Conditions, not memorised pictures.'),
        answerFeedbackCorrectness: M({ checks: ['mat02.g3'] }, 'Property lists equal the model\'s.'),
      } },
      { objective: 'Recognise the identity matrix', criteria: {
        sourceAlignment: M({ explanation: [4] }, 'I and Iₙ as in §3.3.'),
        mathematicalCorrectness: M({ workedExamples: ['mat02.we4'], checks: ['mat02.g1', 'mat02.i3', 'mat02.i4'] }, '[1] is the identity of order 1.'),
        conceptualExplanation: M({ explanation: [4] }, 'Identity ⊂ scalar ⊂ diagonal.'),
        workedExamples: M({ workedExamples: ['mat02.we4'] }, 'All-ones error analysis.'),
        studentCheckQuality: M({ checks: ['mat02.i4'] }, 'Converse question.'),
        answerFeedbackCorrectness: M({ checks: ['mat02.g1'] }, 'Verified against the model.'),
      } },
      { objective: 'Recognise zero matrices of any order', criteria: {
        sourceAlignment: M({ explanation: [5] }, 'Zero matrix of any order.'),
        mathematicalCorrectness: M({ workedExamples: ['mat02.we2'], checks: ['mat02.i1'] }, 'Rectangular zero: zero only; square zero: square, diagonal, scalar, zero.'),
        conceptualExplanation: M({ explanation: [5] }, 'Same entries, different order, different properties.'),
        workedExamples: M({ workedExamples: ['mat02.we2'] }, 'Direct comparison.'),
        studentCheckQuality: M({ checks: ['mat02.i1'] }, '1 × 3 zero matrix: row and zero.'),
        answerFeedbackCorrectness: M({ checks: ['mat02.i1'] }, 'Verified.'),
      } },
      { objective: 'Treat the types as overlapping properties', criteria: {
        sourceAlignment: M({ explanation: [0, 6] }, 'Consistent with the textbook definitions, which are conditions, not a partition.'),
        mathematicalCorrectness: M({ workedExamples: ['mat02.we1', 'mat02.we2'] }, 'Overlaps verified (M7).'),
        conceptualExplanation: M({ explanation: [0] }, '"labels, not separate boxes".'),
        workedExamples: M({ workedExamples: ['mat02.we1', 'mat02.we2'] }, 'Several properties at once.'),
        studentCheckQuality: M({ checks: ['mat02.g1', 'mat02.i1'] }, '"List every property" format prevents single-answer sorting.'),
        answerFeedbackCorrectness: M({ checks: ['mat02.g1', 'mat02.i1'] }, 'No asserted text implies exclusive types (M8).'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({ quote: ['State the order of a matrix.'] }, 'Order and entries.'),
      misconceptionHandling: M({}, 'Exclusive types, nonzero diagonal, square-only zero, all-ones identity.'),
      requiredRepresentations: M({ visuals: ['mat02_fig_square', 'mat02_fig_diag', 'mat02_fig_zero', 'mat02_fig_one'] }, 'Diagonal highlighted; the edge cases drawn.'),
      summary: M({}, 'Nesting stated.'),
      accessibility: M({ visuals: ['mat02_fig_diag'] }, 'Alt text states order and properties.'),
      duplication: M({}, 'No equality or operations content.'),
    },
    findings: [
      { id: 'AIR-MAT02-1', severity: 'MINOR', criterion: 'mathematicalCorrectness', found: 'Explanation 3 printed "(the model agrees)" — implementation language shown to students.', correction: { status: 'CORRECTED', change: 'Replaced by the mathematical reason.', pinnedBy: 'v0840C1217PilotMath M8' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_3_1_equality_lesson', units: ['C12-MAT-03'],
    statusBefore: 'AI_REVIEW_MAJOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Decide equality: same order and equal corresponding entries', criteria: {
        sourceAlignment: M({ explanation: [0, 1, 2] }, '§3.3.1 Definition 2.'),
        mathematicalCorrectness: M({ workedExamples: ['mat03.we4'], checks: ['mat03.g1', 'mat03.i4'] }, 'Order mismatch and position mismatch both covered.'),
        conceptualExplanation: M({ explanation: [1, 2] }, 'Equality is not array comparison of contents: position matters.'),
        workedExamples: M({ workedExamples: ['mat03.we4'] }, 'Order first.'),
        studentCheckQuality: M({ checks: ['mat03.g1', 'mat03.i4'] }, '1 × 2 vs 2 × 1; same numbers different places.'),
        answerFeedbackCorrectness: M({ checks: ['mat03.g1', 'mat03.i4'] }, 'Verified.'),
      } },
      { objective: 'Find unknown entries from an equality: entry by entry, and together when entries share unknowns', criteria: {
        sourceAlignment: MC({ explanation: [6], workedExamples: ['mat03.we5'], quote: ['solve them together by substitution or elimination'] }, 'The textbook\'s Example 5 ([2a + b, a − 2b; 5c − d, 4c + 3d]) needs simultaneous equations; first green taught only one-unknown-at-a-time and the teacher note forbade simultaneous equations.'),
        mathematicalCorrectness: MC({ workedExamples: ['mat03.we1', 'mat03.we2', 'mat03.we5'], checks: ['mat03.i1', 'mat03.i2', 'mat03.i5'] }, 'All solutions re-derived by hand; we5/i5 checked by substitution in the model, which refuses to eliminate (UNDETERMINED).'),
        conceptualExplanation: MC({ explanation: [3, 4, 6] }, 'mn equations; single-unknown entries first; shared unknowns solved together; check every position.'),
        workedExamples: MC({ workedExamples: ['mat03.we2', 'mat03.we5'], quote: ['With a = 3 this is 3 + b = 8, so b = 5.'] }, 'Steps now show the substitution made (first green printed "a = 3, so a = 3" and one reason for every step).'),
        studentCheckQuality: MC({ checks: ['mat03.g2', 'mat03.g3', 'mat03.i1', 'mat03.i2', 'mat03.i5'] }, 'i5 (new) needs a pair of equations.'),
        answerFeedbackCorrectness: M({ checks: ['mat03.i2', 'mat03.i5'] }, 'Verified.'),
      } },
      { objective: 'Recognise when no values make two matrices equal', criteria: {
        sourceAlignment: M({ explanation: [5] }, 'Follows from the definition.'),
        mathematicalCorrectness: M({ workedExamples: ['mat03.we3'], checks: ['mat03.i3'] }, 'x = 3 and x = 4; x = 2 and x = 3.'),
        conceptualExplanation: M({ explanation: [5] }, '"No solution" is a legitimate answer.'),
        workedExamples: M({ workedExamples: ['mat03.we3'] }, 'Substitution exposes the contradiction.'),
        studentCheckQuality: M({ checks: ['mat03.i3'] }, 'Parallel to the example.'),
        answerFeedbackCorrectness: M({ checks: ['mat03.i3'] }, 'Verified.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: MC({ quote: ['Solve the pair x + y = 5, x − y = 1.'] }, 'Now also activates pairs of linear equations (Class 10).'),
      misconceptionHandling: MC({}, 'm3 feedback now covers entries that share unknowns.'),
      requiredRepresentations: M({ visuals: ['mat03_fig_left', 'mat03_fig_right', 'mat03_fig_chain'] }, 'Symbolic unknown entries with highlighted corresponding positions.'),
      summary: MC({}, 'Summary covers single-unknown, shared-unknown and inconsistent cases.'),
      accessibility: M({ visuals: ['mat03_fig_left'] }, 'Alt text spells out each entry.'),
      duplication: M({}, 'No overlap with MAT-02.'),
    },
    findings: [
      { id: 'AIR-MAT03-1', severity: 'MAJOR', criterion: 'sourceAlignment', found: 'Claimed unknowns can always be found one entry at a time and told teachers not to use simultaneous equations; the textbook\'s own Example 5 and Exercise 3.1 Q7 need them.', correction: { status: 'CORRECTED', change: 'Explanation 6, mat03.we5, mat03.i5, prior-knowledge check, teacher note, summary and m3; the model still does not eliminate and checks the hand solution.', pinnedBy: 'v0840C1217PilotMath M10' } },
      { id: 'AIR-MAT03-2', severity: 'MINOR', criterion: 'workedExamples', found: 'Generated steps read "Entry (1, 1): a = 3, so a = 3." with one generic reason repeated on every step.', correction: { status: 'CORRECTED', change: 'Solver records what each step substituted; steps and reasons are specific.', pinnedBy: 'v0840C1217PilotMath M10' } },
      { id: 'AIR-MAT03-3', severity: 'MINOR', criterion: 'conceptualExplanation', found: 'Explanation 3 said each entry equation "can be solved", which is false for shared unknowns.', correction: { status: 'CORRECTED', change: 'Rephrased.' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_4_1_addition_lesson', units: ['C12-MAT-04'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Add matrices of the same order; recognise when addition is undefined', criteria: {
        sourceAlignment: M({ explanation: [0, 1, 2] }, '§3.4.1.'),
        mathematicalCorrectness: MC({ explanation: [2], workedExamples: ['mat04a.we1', 'mat04a.we2'], checks: ['mat04a.g2'] }, 'Rational sums verified by an independent oracle; explanation 2 no longer prints the model\'s error message.'),
        conceptualExplanation: M({ explanation: [2] }, 'No padding rule.'),
        workedExamples: M({ workedExamples: ['mat04a.we1', 'mat04a.we2'] }, 'Defined and undefined case.'),
        studentCheckQuality: M({ checks: ['mat04a.g1', 'mat04a.g2', 'mat04a.i3'] }, 'Order, exact entry, compatibility.'),
        answerFeedbackCorrectness: M({ checks: ['mat04a.g2'] }, '1/3 exact.'),
      } },
      { objective: 'Form the negative and the difference', criteria: {
        sourceAlignment: M({ explanation: [3] }, 'Difference as A + (−B).'),
        mathematicalCorrectness: M({ workedExamples: ['mat04a.we3'], checks: ['mat04a.i4'] }, '−7/3 verified.'),
        conceptualExplanation: M({ explanation: [3] }, ''),
        workedExamples: M({ workedExamples: ['mat04a.we3'] }, ''),
        studentCheckQuality: M({ checks: ['mat04a.i4'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['mat04a.i4'] }, ''),
      } },
      { objective: 'Use and justify the properties of addition', criteria: {
        sourceAlignment: M({ explanation: [4, 5] }, '§3.4.3 properties of addition: commutative, associative, identity, inverse.'),
        mathematicalCorrectness: M({ workedExamples: ['mat04a.we4'], checks: ['mat04a.i1', 'mat04a.i2'] }, 'Laws checked exactly by an independent oracle (B9).'),
        conceptualExplanation: M({ explanation: [5] }, 'Proof at one position (i, j).'),
        workedExamples: M({ workedExamples: ['mat04a.we4'] }, 'Additive inverse justified.'),
        studentCheckQuality: M({ checks: ['mat04a.g3', 'mat04a.i1', 'mat04a.i2'] }, 'Identity of the right order.'),
        answerFeedbackCorrectness: M({ checks: ['mat04a.i2'] }, 'Rows (3, −1, 1), (0, 4, 1) verified.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({ quote: ['Add 1/2 and 3/2 exactly.'] }, 'Order and fraction arithmetic.'),
      misconceptionHandling: M({}, 'Padding, partial subtraction, one zero matrix for every order.'),
      requiredRepresentations: M({ visuals: ['mat04_fig_sum'] }, 'Sum with one position traced.'),
      summary: M({}, ''),
      accessibility: MC({}, 'No-break spaces for "A + C", "3 × 4", tuples.'),
      duplication: M({}, 'Negative −A here and (−1)A in the scalar lesson are the same object met from two directions; each lesson links rather than re-teaches.'),
    },
    findings: [
      { id: 'AIR-MAT04A-1', severity: 'MINOR', criterion: 'mathematicalCorrectness', found: 'Explanation 2 printed the model\'s error string ("addition needs matrices of the same order; these are 2 × 2 and 2 × 3") inside a sentence.', correction: { status: 'CORRECTED', change: 'Rewritten as prose from the model\'s orders.', pinnedBy: 'v0840C1217PilotMath M11' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s3_4_2_scalar_multiple_lesson', units: ['C12-MAT-04'],
    statusBefore: 'AI_REVIEW_ACCEPTABLE', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Multiply a matrix by a scalar (including 0, negative and fractional scalars)', criteria: {
        sourceAlignment: M({ explanation: [0, 1, 2] }, '§3.4.2.'),
        mathematicalCorrectness: M({ workedExamples: ['mat04s.we1', 'mat04s.we2'], checks: ['mat04s.i1'] }, '3P, (1/2)P, 0·P, −2P verified by oracle.'),
        conceptualExplanation: M({ explanation: [0, 2] }, '1·P = P, 0·P = O, (−1)P = −P stated.'),
        workedExamples: M({ workedExamples: ['mat04s.we1', 'mat04s.we2'] }, ''),
        studentCheckQuality: M({ checks: ['mat04s.g1', 'mat04s.g3', 'mat04s.i1', 'mat04s.i2', 'mat04s.i4'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['mat04s.i1'] }, '4 × 1/2 = 2.'),
      } },
      { objective: 'Use the properties of scalar multiplication with addition', criteria: {
        sourceAlignment: M({ explanation: [3] }, '§3.4.3 (i), (ii); ERR-13 handled in the teacher note.'),
        mathematicalCorrectness: M({ workedExamples: ['mat04s.we3', 'mat04s.we4'], checks: ['mat04s.g2', 'mat04s.i3'] }, 'X = (1/3)(5Q − 2P) re-derived by hand.'),
        conceptualExplanation: M({ explanation: [3, 4] }, 'Both distributive laws, proved position by position.'),
        workedExamples: M({ workedExamples: ['mat04s.we3', 'mat04s.we4'] }, ''),
        studentCheckQuality: M({ checks: ['mat04s.g2', 'mat04s.i3'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['mat04s.i3'] }, '3A.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({ quote: ['Add two matrices of the same order.'] }, 'Justified: both distributive laws and the matrix equation use addition. This is artifact progression inside MAT-04, not a canonical unit edge.'),
      misconceptionHandling: M({}, ''),
      requiredRepresentations: M({ visuals: ['mat04_fig_p', 'mat04_fig_scaled'] }, ''),
      summary: M({}, ''),
      accessibility: M({}, ''),
      duplication: M({}, 'See the addition artifact.'),
    },
    findings: [],
  },
  {
    contentArtifactId: 'ncert_lemh2_s10_2_vectors_lesson', units: ['C12-VEC-01'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Distinguish scalar quantities from vector quantities', criteria: {
        sourceAlignment: M({ explanation: [0, 1] }, '§10.1.'),
        mathematicalCorrectness: M({ workedExamples: ['vec01.we1'], checks: ['vec01.g1', 'vec01.i1'] }, ''),
        conceptualExplanation: M({ explanation: [1] }, 'Speed vs velocity, distance vs displacement.'),
        workedExamples: M({ workedExamples: ['vec01.we1'] }, ''),
        studentCheckQuality: M({ checks: ['vec01.g1', 'vec01.i1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['vec01.i1'] }, ''),
      } },
      { objective: 'Describe a vector as a directed line segment whose magnitude is a non-negative scalar', criteria: {
        sourceAlignment: M({ explanation: [2, 3] }, '§10.2; ERR-40 (vector never equated with a number).'),
        mathematicalCorrectness: M({ workedExamples: ['vec01.we2'], checks: ['vec01.g2', 'vec01.i4'] }, ''),
        conceptualExplanation: M({ explanation: [3] }, 'Vector vs magnitude.'),
        workedExamples: M({ workedExamples: ['vec01.we2'] }, ''),
        studentCheckQuality: M({ checks: ['vec01.g2', 'vec01.i4'] }, 'Error correction "OP⃗ = 7".'),
        answerFeedbackCorrectness: M({ checks: ['vec01.i4'] }, ''),
      } },
      { objective: 'Write the position vector of a point relative to a stated origin', criteria: {
        sourceAlignment: M({ explanation: [4, 7] }, '§10.2 position vector.'),
        mathematicalCorrectness: M({ workedExamples: ['vec01.we4'], checks: ['vec01.i3'] }, 'Displacement components (3, 4, 5) are endpoint differences, not the coordinates of Q (M12).'),
        conceptualExplanation: MC({ explanation: [6], quote: ['it is the only position vector of length 0, and a vector of length 0 has no direction'] }, 'First green said "the one case with no direction at all", which reads as if only OO⃗ lacks direction.'),
        workedExamples: M({ workedExamples: ['vec01.we4'] }, 'Origin change.'),
        studentCheckQuality: M({ checks: ['vec01.i3', 'vec01.td1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['vec01.i3'] }, 'No direction is assigned to the zero vector.'),
      } },
      { objective: 'Find the magnitude of a position vector exactly', criteria: {
        sourceAlignment: M({ explanation: [5] }, '|OP⃗| = √(x² + y² + z²) (ERR-40 form).'),
        mathematicalCorrectness: M({ workedExamples: ['vec01.we3', 'vec01.we4'], checks: ['vec01.g3', 'vec01.i2', 'vec01.i5'] }, '7, 3, √6, 5, 1, 4, √77, 5√2 re-derived.'),
        conceptualExplanation: M({ explanation: [5, 6] }, ''),
        workedExamples: M({ workedExamples: ['vec01.we3', 'vec01.we4'] }, 'Negative, zero, irrational components.'),
        studentCheckQuality: MC({ checks: ['vec01.g3', 'vec01.i2', 'vec01.i5'] }, 'i5 (new): an axis-aligned point with a negative coordinate.'),
        answerFeedbackCorrectness: M({ checks: ['vec01.i2', 'vec01.i5'] }, ''),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({ quote: ['Find the distance from O(0, 0, 0) to (2, 3, 6) with the distance formula.'] }, 'Class 11 distance formula.'),
      misconceptionHandling: M({}, 'Vector as magnitude, point as vector, negative magnitude, zero vector direction, wrong origin.'),
      requiredRepresentations: MC({ visuals: ['vec01_fig_position', 'vec01_fig_several', 'vec01_fig_origin'] }, 'Fig 10.2; point labels no longer cross axes, vector names sit beside their own arrows, the coordinate origin is labelled when a second origin is used.'),
      summary: M({}, ''),
      accessibility: MC({}, 'Vector names drawn with an explicit arrow and read as "vector OP"; no missing glyphs at any width (browser walk).'),
      duplication: M({}, 'Types of vectors deferred to VEC-02.'),
    },
    findings: [
      { id: 'AIR-VEC01-1', severity: 'MINOR', criterion: 'conceptualExplanation', found: '"the one case with no direction at all" (ambiguous about other zero vectors).', correction: { status: 'CORRECTED', change: 'Reworded.' } },
      { id: 'AIR-VEC01-2', severity: 'MINOR', criterion: 'studentCheckQuality', found: 'No axis-aligned example.', correction: { status: 'CORRECTED', change: 'vec01.i5 added.' } },
      { id: 'AIR-VEC01-3', severity: 'MINOR', criterion: 'requiredRepresentations', found: 'Coordinate labels crossed axis lines (C(−3, 0, 4) across Z; O(0, 0, 0) on the dashed Y axis); the name b sat on its arrowhead.', correction: { status: 'CORRECTED', change: 'labelPlacement chooses label positions that cross no drawn line; names placed beside their own arrows.', pinnedBy: 'v0840C1217RenderGuard L1; browser walk labelLineCrossings' } },
      { id: 'AIR-VEC01-4', severity: 'OBSERVATION', criterion: 'accessibility', found: 'Stacked fractions in a coordinate tuple, D(2/3, 1/3, 2/3), align on the numerator line, so the commas sit high.', correction: { status: 'OPEN', change: 'This is the shared MathText fraction typography used by every grade; changing it would alter prior-class rendering, so it is recorded rather than changed.' } },
    ],
  },
];
