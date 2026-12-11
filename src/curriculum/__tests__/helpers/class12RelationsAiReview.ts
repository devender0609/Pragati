/**
 * v0.84.0-c12.18 checkpoint 126 — STRUCTURED AI INSTRUCTIONAL REVIEW OF THE
 * SIX NEW RELATIONS-AND-FUNCTIONS ARTIFACTS AND THE CHANGED REL-05 ARTIFACT.
 *
 * THIS IS AN AI REVIEW (Claude, automated), NOT A HUMAN REVIEW. It sets no
 * lifecycle state: every artifact stays authored_draft, with zero sent,
 * reviewed, adjudicated or published.
 *
 * Method (same as c12.17): every field of each artifact was dumped and read in
 * full; each canonical objective was judged separately; every defect found was
 * corrected in this checkpoint (with the test that pins it) or left OPEN with a
 * reason. Findings include defects found and corrected during authoring QA
 * (browser walks, renderer tests), not only those found in the final reading,
 * so the ledger records everything that was wrong at some point after first
 * drafting. Evidence pointers and quotations are verified by
 * v0840C1218Relations (R1–R4).
 *
 * REL-05 was reviewed in full in c12.17 (class12PilotAiReview.ts). In c12.18
 * only its figure changed (a stacked narrow layout, §4 of the brief); its
 * instructional text is unchanged except a no-break space in one caption, so
 * its objectives are re-judged against the c12.17 judgement and its
 * representation and accessibility criteria are judged afresh.
 */
import { C12_PILOT_SECTIONS, REL05_ARTIFACT_ID } from '../../class12PilotSections';
import type { ArtifactReview, Evidence, Judgement } from './class12PilotAiReview';

const M = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS', evidence, note });
const MC = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS_AFTER_CORRECTION', evidence, note });

const SRC = 'NCERT Class 12 Part I, Chapter 1 (inspection readings §1.2 pp 2–7, §1.3 pp 7–11, §1.4 pp 12–15).';

const rel05 = C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === REL05_ARTIFACT_ID)!;

export const AI_REVIEW_C1218: ArtifactReview[] = [
  {
    contentArtifactId: 'ncert_lemh1_s1_2_relation_types_lesson', units: ['C12-REL-01'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Recognise the empty and the universal relation on a set', criteria: {
        sourceAlignment: M({ explanation: [1] }, `§1.2 Definitions 1 and 2. ${SRC}`),
        mathematicalCorrectness: M({ workedExamples: ['rel01a.we4'], checks: ['rel01a.g1'] }, 'Empty: not reflexive on a non-empty set, vacuously symmetric and transitive; universal: all three. Re-derived and checked by the model oracle (O-series).'),
        conceptualExplanation: M({ explanation: [1, 5] }, 'Vacuous truth is explained once, with the reason ("nothing to check is TRUE").'),
        workedExamples: M({ workedExamples: ['rel01a.we4'] }, 'Both extremes classified on the same set.'),
        studentCheckQuality: M({ checks: ['rel01a.g1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel01a.g1'] }, ''),
      } },
      { objective: 'State the definitions of reflexive, symmetric and transitive relations on a stated set', criteria: {
        sourceAlignment: MC({ explanation: [2, 3, 4] }, '§1.2 Definition 3. First draft cited definition numbers that were not verified against the reading; replaced by verified page extents.'),
        mathematicalCorrectness: M({ explanation: [2, 3, 4], quote: ['reflexive is a property of a relation on a stated set, never of the pairs alone'] }, 'The underlying set is always explicit; no reflexive classification across sets.'),
        conceptualExplanation: M({ explanation: [3, 6], quote: ['"Not symmetric" does not mean that NO pair has its reverse'] }, 'Separates "not symmetric" from "no pair reversed" (the antisymmetry confusion) without teaching antisymmetry; properties are stated to be non-exclusive.'),
        workedExamples: M({ workedExamples: ['rel01a.we3'] }, 'W = {(1, 1)} on A and on B.'),
        studentCheckQuality: M({ checks: ['rel01a.g3', 'rel01a.i3'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel01a.i3'] }, ''),
      } },
      { objective: 'Check each property on a finite relation, element by element, pair by pair and chain by chain, and give a counterexample when it fails', criteria: {
        sourceAlignment: M({ explanation: [4] }, '§1.2 checks on finite relations.'),
        mathematicalCorrectness: M({ workedExamples: ['rel01a.we1', 'rel01a.we2'], checks: ['rel01a.i4'] }, 'Every composable pair is listed (including chains that return to their start); the model counts chains and the 512-relation oracle agrees on every relation on a three-element set.'),
        conceptualExplanation: M({ explanation: [4] }, 'Chains, shortcuts and loops as shortcuts.'),
        workedExamples: M({ workedExamples: ['rel01a.we1', 'rel01a.we2'] }, 'One counterexample per failure, read from the model witness.'),
        studentCheckQuality: M({ checks: ['rel01a.g2', 'rel01a.i1', 'rel01a.i2', 'rel01a.i4'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel01a.i4'] }, '(2, 3), (3, 1) ⇒ (2, 1).'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Ordered pairs and A × A (Class 11) activated before the definitions.'),
      misconceptionHandling: MC({}, 'Five misconceptions with feedback; one statement (m2) was garbled in the first draft.'),
      requiredRepresentations: MC({ visuals: ['rel01_fig_r', 'rel01_fig_s'] }, 'Relation digraphs with the failing pair or chain drawn dashed; witness marked by line style, not colour alone.'),
      summary: M({}, ''),
      accessibility: MC({}, 'Alt text no longer depends on colour words; text ≥ 10 px at 320 px in Chrome, Firefox and WebKit.'),
      duplication: M({}, 'Rule-defined relations are in the separate REL-01 rules artifact (GD-C12-REL01 SPLIT).'),
    },
    findings: [
      { id: 'AIR-REL01A-1', severity: 'MINOR', criterion: 'sourceAlignment', found: 'Source references in the first draft of all six c12.18 artifacts cited Definition numbers that had not been checked against the inspection reading.', correction: { status: 'CORRECTED', change: 'Replaced by verified page extents; Definition 9 (p 12) verified for REL-06.' } },
      { id: 'AIR-REL01A-2', severity: 'MINOR', criterion: 'accessibility', found: 'Digraph alt text named colours ("the red arrow").', correction: { status: 'CORRECTED', change: 'Alt text describes the dashed (failing) pair by its role.', pinnedBy: 'v0840C1218Relations R5' } },
      { id: 'AIR-REL01A-3', severity: 'MINOR', criterion: 'misconceptionHandling', found: 'Misconception m2 read "Reading "symmetric" as "reflexive" (pairs with their reverses as pairs (a, a))", which is not a sentence a student can recognise.', correction: { status: 'CORRECTED', change: 'Rewritten as "thinking a symmetric relation must contain every loop (a, a)".' } },
      { id: 'AIR-REL01A-5', severity: 'MINOR', criterion: 'requiredRepresentations', found: 'Found in the 390 px screenshots of the final walk: the caption of the S figure began "R goes from 1 to 2 and back again", naming the wrong relation.', correction: { status: 'CORRECTED', change: 'Caption names S.', pinnedBy: 'v0840C1218Relations R5' } },
      { id: 'AIR-REL01A-4', severity: 'MINOR', criterion: 'conceptualExplanation', found: 'Computed property lists printed as "reflexive, transitive" (comma list without "and").', correction: { status: 'CORRECTED', change: 'andList helper: "reflexive and transitive", "reflexive, symmetric and transitive".', pinnedBy: 'v0840C1218Relations R5' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s1_2_relation_rules_lesson', units: ['C12-REL-01'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Prove a property of a relation given by a rule, for arbitrary elements', criteria: {
        sourceAlignment: M({ explanation: [0, 1] }, '§1.2 examples on Z, R and lines in a plane.'),
        mathematicalCorrectness: M({ workedExamples: ['rel01b.we1', 'rel01b.we3'], explanation: [3, 4] }, 'a² ≥ 0; ab = ba; ≤ transitive. Re-derived.'),
        conceptualExplanation: M({ explanation: [1, 2] }, 'Proof argues about arbitrary elements; finitely many cases are never a proof on Z or R.'),
        workedExamples: M({ workedExamples: ['rel01b.we1', 'rel01b.we3'] }, ''),
        studentCheckQuality: M({ checks: ['rel01b.g1', 'rel01b.i1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel01b.i1'] }, ''),
      } },
      { objective: 'Refute a property with one specific counterexample checked in the rule', criteria: {
        sourceAlignment: M({ explanation: [2] }, ''),
        mathematicalCorrectness: MC({ explanation: [3, 5], workedExamples: ['rel01b.we1', 'rel01b.we2'], quote: ['(3, −2)', 'parallel (or are the same line)'] }, 'Counterexample constants are checked by the model (3 · 0 ≥ 0, 0 · (−2) ≥ 0, 3 · (−2) < 0; Q chain 2 ≤ 2, 1 ≤ 1, 2 ≤ 1 false). First draft printed "(3, -2)" with an ASCII hyphen, and claimed L₁ ⊥ L₂, L₂ ⊥ L₃ makes L₁, L₃ "parallel", ignoring that L₁ may equal L₃.'),
        conceptualExplanation: M({ explanation: [2] }, 'A counterexample must satisfy the "if" part and break the "then" part.'),
        workedExamples: M({ workedExamples: ['rel01b.we2'] }, 'Q is reflexive but neither symmetric nor transitive.'),
        studentCheckQuality: M({ checks: ['rel01b.g2', 'rel01b.i2', 'rel01b.i3', 'rel01b.td1'] }, ''),
        answerFeedbackCorrectness: MC({ checks: ['rel01b.i2'] }, 'Perpendicular-lines answer now covers L₁ = L₃.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Requires the finite REL-01 artifact (definitions) first.'),
      misconceptionHandling: M({}, 'Finite checking as proof; counterexample that does not satisfy the hypothesis.'),
      requiredRepresentations: M({}, 'Rules on infinite sets have no finite digraph; the textbook Fig 1.1 (lines) is described in words. No figure is required by the decomposition for this artifact.'),
      summary: M({}, ''),
      accessibility: MC({}, 'True minus signs (U+2212) in every negative coordinate, so screen readers read "minus".'),
      duplication: M({}, ''),
    },
    findings: [
      { id: 'AIR-REL01B-1', severity: 'MINOR', criterion: 'mathematicalCorrectness', found: '"if L₁ ⊥ L₂ and L₂ ⊥ L₃, then L₁ and L₃ are parallel" omits the case L₁ = L₃.', correction: { status: 'CORRECTED', change: '"parallel (or are the same line), so L₁ is not perpendicular to L₃" in the explanation and in the check feedback.', pinnedBy: 'v0840C1218Relations R5' } },
      { id: 'AIR-REL01B-2', severity: 'MINOR', criterion: 'accessibility', found: 'Pairs built from the counterexample constants printed with ASCII hyphen-minus ("(3, -2)").', correction: { status: 'CORRECTED', change: 'ip() helper prints U+2212.', pinnedBy: 'v0840C1218Relations R5' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s1_2_equivalence_lesson', units: ['C12-REL-02'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'State that an equivalence relation is reflexive, symmetric and transitive at once', criteria: {
        sourceAlignment: M({ explanation: [0] }, '§1.2 Definition of equivalence relation.'),
        mathematicalCorrectness: M({ explanation: [0] }, ''),
        conceptualExplanation: M({ explanation: [0] }, '"Two out of three is not enough."'),
        workedExamples: M({ workedExamples: ['rel02.we1'] }, ''),
        studentCheckQuality: M({ checks: ['rel02.g1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel02.g1'] }, ''),
      } },
      { objective: 'Verify, or refute, that a relation is an equivalence relation', criteria: {
        sourceAlignment: M({ explanation: [1] }, 'Congruence mod 3 is the textbook’s running example.'),
        mathematicalCorrectness: M({ workedExamples: ['rel02.we1', 'rel02.we3'] }, 'a − c = (a − b) + (b − c); N fails transitivity at a model-found chain.'),
        conceptualExplanation: M({ explanation: [1, 5] }, ''),
        workedExamples: M({ workedExamples: ['rel02.we1', 'rel02.we3'] }, 'One verification, one refutation.'),
        studentCheckQuality: M({ checks: ['rel02.i1', 'rel02.i2'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel02.i1', 'rel02.i2'] }, ''),
      } },
      { objective: 'Find and describe equivalence classes and explain why they partition the set', criteria: {
        sourceAlignment: M({ explanation: [2, 3, 4] }, ''),
        mathematicalCorrectness: M({ workedExamples: ['rel02.we2'], checks: ['rel02.i3'] }, 'Classes come from the model, which refuses to build classes for a non-equivalence (G-series tests).'),
        conceptualExplanation: MC({ explanation: [5], quote: ['Equivalence classes are defined only for an equivalence relation'] }, 'First draft said "Classes are only defined …", which can be read as "only classes are defined".'),
        workedExamples: M({ workedExamples: ['rel02.we2'] }, ''),
        studentCheckQuality: M({ checks: ['rel02.i3', 'rel02.i4', 'rel02.td1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel02.i3', 'rel02.i4'] }, ''),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Requires the finite REL-01 artifact.'),
      misconceptionHandling: M({}, 'Two-of-three; overlapping "classes" from a non-equivalence.'),
      requiredRepresentations: MC({ visuals: ['rel02_fig_partition', 'rel02_fig_near'] }, 'Partition drawn as a semantic list of parts (first draft was a div grid with no list semantics); the N figure shows the failing chain, not classes.'),
      summary: M({}, ''),
      accessibility: MC({}, 'Partition is a ul/li, read as "list, 3 items".'),
      duplication: M({}, ''),
    },
    findings: [
      { id: 'AIR-REL02-1', severity: 'MINOR', criterion: 'accessibility', found: 'Partition figure was a grid of divs; a screen reader gave no indication of parts.', correction: { status: 'CORRECTED', change: 'Rendered as ul/li with class names; all-family presence counts it.', pinnedBy: 'v0840C1218Relations E2, R5' } },
      { id: 'AIR-REL02-2', severity: 'MINOR', criterion: 'conceptualExplanation', found: '"Classes are only defined for an equivalence relation" is ambiguous.', correction: { status: 'CORRECTED', change: '"Equivalence classes are defined only for an equivalence relation".' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s1_3_one_one_lesson', units: ['C12-REL-03'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Define one-one (injective), distinguishing domain, codomain and range', criteria: {
        sourceAlignment: M({ explanation: [0, 1] }, '§1.3 Definition 5; Fig 1.2.'),
        mathematicalCorrectness: M({ explanation: [1] }, 'Contrapositive form f(x₁) = f(x₂) ⇒ x₁ = x₂ stated as the same statement.'),
        conceptualExplanation: M({ explanation: [0] }, 'Range vs codomain made explicit before one-one.'),
        workedExamples: M({ workedExamples: ['rel03.we1'] }, ''),
        studentCheckQuality: M({ checks: ['rel03.g1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel03.g1'] }, ''),
      } },
      { objective: 'Decide one-one on a stated domain: prove it from f(x₁) = f(x₂) ⇒ x₁ = x₂, or refute it with two inputs', criteria: {
        sourceAlignment: M({ explanation: [2, 3] }, ''),
        mathematicalCorrectness: M({ workedExamples: ['rel03.we1', 'rel03.we2'], explanation: [2, 7] }, 'Fig 1.2 maps checked element by element by the model (exhaustive small-function oracle agrees); sgn and ⌊x⌋ counterexamples.'),
        conceptualExplanation: M({ explanation: [5], workedExamples: ['rel03.we4'] }, 'Sampling is never proof: g(1), g(2), g(3) distinct yet g not one-one on R (ERR-10).'),
        workedExamples: M({ workedExamples: ['rel03.we2', 'rel03.we4'] }, ''),
        studentCheckQuality: M({ checks: ['rel03.i1', 'rel03.i2', 'rel03.i3', 'rel03.td1'] }, ''),
        answerFeedbackCorrectness: MC({ checks: ['rel03.i2'] }, 'Signum values now print with a true minus sign.'),
      } },
      { objective: 'Show that whether a function is one-one depends on its domain', criteria: {
        sourceAlignment: M({ explanation: [4] }, ''),
        mathematicalCorrectness: MC({ explanation: [6], visuals: ['rel03_fig_square'], quote: ['On the graph of x² in this lesson'] }, 'First draft said the line y = 4 was drawn on the graph; it is not. Text and alt text now say to imagine it.'),
        conceptualExplanation: M({ explanation: [4, 6] }, 'Horizontal-line criterion given as the definition read off a picture, with the caveat that a drawing shows only part of the domain.'),
        workedExamples: M({ workedExamples: ['rel03.we3'] }, 'x² on R vs N.'),
        studentCheckQuality: M({ checks: ['rel03.i4', 'rel03.i5'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel03.i4', 'rel03.i5'] }, ''),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Function, domain and codomain (Class 11) and graphs of sgn and ⌊x⌋.'),
      misconceptionHandling: M({}, 'Sampling as proof; one-one as a property of the rule alone; codomain confused with range.'),
      requiredRepresentations: M({ visuals: ['rel03_fig_f1', 'rel03_fig_f2', 'rel03_fig_f3', 'rel03_fig_f4', 'rel03_fig_square'] }, 'Fig 1.2 as four mapping diagrams; repeated images marked by line weight and style as well as colour.'),
      summary: M({}, ''),
      accessibility: MC({}, 'U+2212 in signum; alt text states that no horizontal line is drawn.'),
      duplication: M({}, 'Onto is left to REL-04 (GD-C12-REL0304 SEPARATE).'),
    },
    findings: [
      { id: 'AIR-REL03-1', severity: 'MINOR', criterion: 'mathematicalCorrectness', found: 'Prose said "the line y = 4 drawn on the graph"; no line is drawn.', correction: { status: 'CORRECTED', change: 'Reworded to "imagine the horizontal line"; alt text says no line is drawn; "below" replaced by "in this lesson" (the graph is not necessarily below on every layout).', pinnedBy: 'v0840C1218Relations R5' } },
      { id: 'AIR-REL03-2', severity: 'MINOR', criterion: 'accessibility', found: 'Signum "−1" printed with ASCII hyphen.', correction: { status: 'CORRECTED', change: 'mm() helper (U+2212).' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s1_3_onto_bijective_lesson', units: ['C12-REL-04'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Define onto relative to the declared codomain (range equals codomain)', criteria: {
        sourceAlignment: M({ explanation: [0] }, '§1.3 Definition 6.'),
        mathematicalCorrectness: M({ explanation: [1], visuals: ['rel04_fig_codomain'] }, 'The same rule d with two codomains: onto one, not the other (model withCodomain).'),
        conceptualExplanation: M({ explanation: [0, 1] }, ''),
        workedExamples: M({ workedExamples: ['rel04.we1'] }, ''),
        studentCheckQuality: M({ checks: ['rel04.g1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel04.g1'] }, ''),
      } },
      { objective: 'Decide onto for a stated codomain: solve y = f(x) and check the solution lies in the domain', criteria: {
        sourceAlignment: M({ explanation: [3] }, ''),
        mathematicalCorrectness: MC({ explanation: [2, 3, 4], workedExamples: ['rel04.we3', 'rel04.we4'], quote: ['f₂ misses a, e and f'] }, 'Missed elements come from the model. First draft printed "f₂ misses a, e, f".'),
        conceptualExplanation: M({ explanation: [3] }, '2n = 3 gives n = 3/2 ∉ N: the domain check is the step students skip.'),
        workedExamples: M({ workedExamples: ['rel04.we2', 'rel04.we3', 'rel04.we4'] }, ''),
        studentCheckQuality: M({ checks: ['rel04.g2', 'rel04.i1', 'rel04.i2'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel04.i1', 'rel04.i2'] }, ''),
      } },
      { objective: 'Classify a function as bijective (one-one and onto), with all four combinations', criteria: {
        sourceAlignment: M({ explanation: [5] }, '§1.3 Definition 7.'),
        mathematicalCorrectness: M({ workedExamples: ['rel04.we1'], explanation: [5, 6] }, 'f₁ one-one only, f₂ neither, f₃ onto only, f₄ both (model classifyFunction).'),
        conceptualExplanation: M({ explanation: [5] }, 'Independence of the two properties.'),
        workedExamples: M({ workedExamples: ['rel04.we1', 'rel04.we2'] }, ''),
        studentCheckQuality: M({ checks: ['rel04.i3', 'rel04.i4', 'rel04.td1'] }, ''),
        answerFeedbackCorrectness: MC({ checks: ['rel04.i3'] }, 'List grammar in computed feedback corrected.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Requires REL-03.'),
      misconceptionHandling: M({}, 'Onto judged against the range; forgetting to check the solution lies in the domain; ERR-10.'),
      requiredRepresentations: M({ visuals: ['rel04_fig_f1', 'rel04_fig_f2', 'rel04_fig_f3', 'rel04_fig_f4', 'rel04_fig_codomain'] }, 'Missed codomain elements drawn with a dashed ring.'),
      summary: M({}, ''),
      accessibility: M({}, ''),
      duplication: M({}, ''),
    },
    findings: [
      { id: 'AIR-REL04-1', severity: 'MINOR', criterion: 'answerFeedbackCorrectness', found: 'Computed lists of missed elements printed as "a, e, f".', correction: { status: 'CORRECTED', change: 'andList: "a, e and f".', pinnedBy: 'v0840C1218Relations R5' } },
      { id: 'AIR-REL04-3', severity: 'MINOR', criterion: 'accessibility', found: 'Found in a full re-read of every caption and alt text after the screenshot findings: the f\u2082 alt text said "a, e, f receive no arrow"; feedback lists of images (REL-03) and class lists (REL-02) had the same comma-only form.', correction: { status: 'CORRECTED', change: 'All computed lists in the batch now use andList.', pinnedBy: 'v0840C1218Relations R5' } },
      { id: 'AIR-REL04-2', severity: 'MINOR', criterion: 'requiredRepresentations', found: 'Found in the 390 px browser screenshots of the final walk: the mapping figure\u2019s own verdict printed "Not onto: e, f in the codomain" and "a, e, f"; its screen-reader sentence listed images with commas only.', correction: { status: 'CORRECTED', change: 'FunctionMappingDiagram builds these lists with the same "and" rule (applies to REL-03, REL-04 and REL-06 figures).', pinnedBy: 'v0840C1218Relations R5' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s1_4_f2_invertible_lesson', units: ['C12-REL-06'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Explain that f is invertible exactly when it is one-one and onto', criteria: {
        sourceAlignment: M({ explanation: [0, 1] }, '§1.4 Definition 9 (p 12, verified).'),
        mathematicalCorrectness: M({ explanation: [1] }, 'Both directions argued; the model inverseOf refuses non-injective and non-surjective maps with witnesses.'),
        conceptualExplanation: M({ explanation: [1, 3] }, ''),
        workedExamples: M({ workedExamples: ['rel06.we3'] }, 'f₃ has no inverse.'),
        studentCheckQuality: M({ checks: ['rel06.g1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel06.g1'] }, ''),
      } },
      { objective: 'State the domain, codomain and notation of f⁻¹, distinguishing it from 1/f and from the reverse relation', criteria: {
        sourceAlignment: M({ explanation: [2, 5] }, ''),
        mathematicalCorrectness: M({ explanation: [5] }, 'f⁻¹(11) = 2 vs 1/f(11) = 1/47.'),
        conceptualExplanation: MC({ explanation: [3, 4, 5], quote: ['each step is undone, in the reverse order'] }, 'Inverse, reciprocal, reverse relation and reversed procedure are separated. First draft read "steps reversed in reverse order".'),
        workedExamples: M({ workedExamples: ['rel06.we1', 'rel06.we3'] }, ''),
        studentCheckQuality: M({ checks: ['rel06.i1', 'rel06.i2'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel06.i1', 'rel06.i2'] }, ''),
      } },
      { objective: 'Verify f⁻¹ ∘ f = I_X and f ∘ f⁻¹ = I_Y, each on its own set', criteria: {
        sourceAlignment: M({ explanation: [0] }, ''),
        mathematicalCorrectness: M({ explanation: [4], workedExamples: ['rel06.we1', 'rel06.we2'], visuals: ['rel06_fig_compose'] }, 'Both identities computed exactly (AffineMap with guarded rationals; finite maps by the model).'),
        conceptualExplanation: M({ explanation: [0] }, 'I_X and I_Y named separately.'),
        workedExamples: MC({ workedExamples: ['rel06.we2'] }, 'First draft justified bijectivity by "as in the previous lessons"; it now shows one-one and onto for 4x + 3 in the step.'),
        studentCheckQuality: M({ checks: ['rel06.i3'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel06.i3'] }, ''),
      } },
      { objective: 'Find the inverse of a simple bijection, and make a function invertible by restricting its domain', criteria: {
        sourceAlignment: M({ explanation: [6] }, 'Restriction is required preparation for inverse trigonometric functions (Ch 2), which are not taught here.'),
        mathematicalCorrectness: M({ workedExamples: ['rel06.we4'] }, '[0, ∞) gives √y; (−∞, 0] gives −√y: the inverse depends on the restriction chosen.'),
        conceptualExplanation: M({ explanation: [6] }, ''),
        workedExamples: M({ workedExamples: ['rel06.we2', 'rel06.we4'] }, ''),
        studentCheckQuality: M({ checks: ['rel06.i4', 'rel06.td1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['rel06.i4'] }, ''),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Requires REL-04 (bijective) and REL-05 (composition); role REQUIRED_PREREQUISITE, scope NOT_SUMMATIVE_SCOPE, not labelled optional.'),
      misconceptionHandling: M({}, 'f⁻¹ as 1/f; reverse relation always a function; inverse unique without fixing the function; reversed procedure as the function.'),
      requiredRepresentations: MC({ visuals: ['rel06_fig_f4', 'rel06_fig_f4inv', 'rel06_fig_f3rev', 'rel06_fig_compose'] }, 'The stacked composition figure clipped its composite label at 320 px and 390 px; moved inside the SVG and pinned by the walker clip check (negative control recorded).'),
      summary: M({}, ''),
      accessibility: M({}, ''),
      duplication: M({}, 'Composition is reused from REL-05, not retaught.'),
    },
    findings: [
      { id: 'AIR-REL06-1', severity: 'MINOR', criterion: 'requiredRepresentations', found: 'At 320 px and 390 px the composite label "f₄⁻¹ ∘ f₄" ran past the right edge of the stacked composition figure.', correction: { status: 'CORRECTED', change: 'Label placed above the first row, end-anchored inside the SVG.', pinnedBy: 'walkClass12Pilot svgTextClipped (negative control qa-results/c12_18-browser/SVG_LABEL_CLIP_NEGATIVE_CONTROL_before_fix.json)' } },
      { id: 'AIR-REL06-2', severity: 'MINOR', criterion: 'conceptualExplanation', found: '"steps reversed in reverse order" (redundant and unclear).', correction: { status: 'CORRECTED', change: '"each step is undone, in the reverse order".' } },
      { id: 'AIR-REL06-3', severity: 'MINOR', criterion: 'workedExamples', found: 'rel06.we2 justified bijectivity by pointing back to earlier lessons instead of showing it.', correction: { status: 'CORRECTED', change: 'Step now shows 4x₁ + 3 = 4x₂ + 3 ⇒ x₁ = x₂ and x = (y − 3)/4.' } },
    ],
  },
  {
    contentArtifactId: REL05_ARTIFACT_ID, units: ['C12-REL-05'],
    statusBefore: 'AI_REVIEW_MAJOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: (rel05.objectivesTaught ?? []).map((o) => ({
      objective: o.objective,
      criteria: Object.fromEntries((['sourceAlignment', 'mathematicalCorrectness', 'conceptualExplanation', 'workedExamples', 'studentCheckQuality', 'answerFeedbackCorrectness'] as const)
        .map((c) => [c, M({}, 'Instructional text unchanged since the c12.17 AI review (AI_REVIEW_ACCEPTABLE); re-read in full, no new finding.')])),
    })),
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Unchanged.'),
      misconceptionHandling: M({}, 'Unchanged.'),
      requiredRepresentations: MC({ visuals: ['rel05_fig_compose', 'rel05_fig_fail'] }, 'Below the sm breakpoint the composition figure is a stacked layout (A over B over C) with the same arrows, pairs and failing element; side-by-side from sm up.'),
      summary: M({}, 'Unchanged.'),
      accessibility: MC({}, 'Smallest rendered label 10.9 px at 320 px (was about 7 px when the wide figure was scaled down).'),
      duplication: M({}, 'Unchanged.'),
    },
    findings: [
      { id: 'AIR-REL05-C18-1', severity: 'MAJOR', criterion: 'requiredRepresentations', found: 'At 320 px the c12.17 composition figure was the wide figure scaled down, with labels about 7 px: unreadable on a phone.', correction: { status: 'CORRECTED', change: 'Responsive stacked layout with the same semantics (brief §4); not a rescale.', pinnedBy: 'v0840C1218Relations E3; browser walks minSvgTextPx ≥ 10 at 320 px in three engines' } },
      { id: 'AIR-REL05-C18-2', severity: 'MINOR', criterion: 'accessibility', found: 'Stacked layout first draft: labels 8.5–9.9 px at 320 px.', correction: { status: 'CORRECTED', change: 'Stacked width 252, fonts ≥ 13.' } },
      { id: 'AIR-REL05-C18-3', severity: 'MINOR', criterion: 'requiredRepresentations', found: 'Stacked layout clipped the composite label at 320 px and 390 px.', correction: { status: 'CORRECTED', change: 'Same fix as AIR-REL06-1 (shared figure).', pinnedBy: 'walkClass12Pilot svgTextClipped' } },
      { id: 'AIR-REL05-C18-5', severity: 'MINOR', criterion: 'requiredRepresentations', found: 'Found by the Firefox walk only (Chrome and WebKit clean): in the stacked failing-composition figure the two lines of the note "not in the / domain of g" had line boxes overlapping by 3.4 px at 320 px and 390 px.', correction: { status: 'CORRECTED', change: 'Line gap 15 \u2192 19 SVG units; all three engines re-walked on the rebuilt preview.', pinnedBy: 'walkClass12Pilot labelCollisions (pair now recorded); negative control qa-results/c12_18-browser/FIREFOX_LABEL_COLLISION_NEGATIVE_CONTROL_before_fix.json' } },
      { id: 'AIR-REL05-C18-4', severity: 'OBSERVATION', criterion: 'accessibility', found: 'One caption gained no-break spaces (keepMathTogether), so the content digest of the artifact changed between c12.17 and c12.18.', correction: { status: 'OPEN', change: 'Not a defect: the change keeps "g ∘ h" from wrapping. Recorded so the fingerprint difference is explained; the artifact id is unchanged.' } },
    ],
  },
];
