/**
 * v0.84.0-c12.19 checkpoint 127 — FOCUSED AI INSTRUCTIONAL REVIEW OF THE SEVEN
 * CHAPTER 1 DRAFTS (brief §18).
 *
 * AI REVIEW (Claude, automated), NOT HUMAN REVIEW. No reviewer identity, no
 * lifecycle change: every artifact stays authored_draft; sent, reviewed,
 * adjudicated and published stay 0.
 *
 * Relation to c12.18. The c12.18 ledger (CLASS12_RELATIONS_AI_REVIEW.c12_18.json)
 * is history and is NOT rewritten. This ledger records what the c12.19 review
 * re-checked and what it found. Its history block is computed from the c12.18
 * file at emit time, not typed in.
 *
 * Method. All seven artifacts were dumped field by field and read in full.
 * Every worked example, check answer, feedback line, caption and alt text was
 * re-derived by hand. The finite claims were then re-derived by the
 * independent oracle in v0840C1219Hardening (B3, Q1–Q2, F1–F3). The verdict per
 * objective cites the tests that now pin it.
 */
export type C1219Severity = 'MAJOR' | 'MINOR' | 'OBSERVATION';
export type C1219Finding = {
  id: string; severity: C1219Severity; scope: 'ARTIFACT' | 'MODEL' | 'REPRESENTATION';
  artifact: string | null; found: string;
  correction: { status: 'CORRECTED' | 'OPEN'; change: string; pinnedBy?: string };
};
export type C1219ArtifactReview = {
  contentArtifactId: string; units: string[];
  objectivesVerified: Array<{ objective: string; verdict: 'MEETS' | 'MEETS_AFTER_CORRECTION'; pinnedBy: string }>;
  statusAfter: 'AI_REVIEW_ACCEPTABLE';
};

export const C1219_FINDINGS: C1219Finding[] = [
  { id: 'AIR19-ARITH-1', severity: 'MAJOR', scope: 'MODEL', artifact: null,
    found: 'Rational multiplication in matrix.ts (used by scalar multiplication, unknown-entry substitution and, until c12.19, the exact affine maps of REL-06) rounded its intermediates: 1073741825/1073741824 × 1073741827/1073741825 gave 1073741828/1073741825, and the overflow guard accepted it. Number cross-multiplication also called unequal fractions equal. No shipped lesson value was affected (every authored value is small), but the exactness contract was false.',
    correction: { status: 'CORRECTED', change: 'Shared exact core with BigInt intermediates (exactRational.ts); matrix.ts and the affine maps migrated; the c12.18 code is kept as a failing negative control.', pinnedBy: 'v0840C1219ExactRational X1–X4, G1–G4, C1–C5, F1–F4, L1' } },
  { id: 'AIR19-MODEL-1', severity: 'MINOR', scope: 'MODEL', artifact: null,
    found: 'A pair given as a bare array (or null) instead of { coordinates } made checkReflexive/classifyRelation/checkInjective crash with a TypeError rather than refuse with a code; a set with no member list likewise. The TypeScript type was the only guard.',
    correction: { status: 'CORRECTED', change: 'requireWellFormed refuses such input with RelationModelError NOT_A_PAIR / NOT_EXPLICIT_SET.', pinnedBy: 'v0840C1219Hardening B2' } },
  { id: 'AIR19-REL02-1', severity: 'MINOR', scope: 'ARTIFACT', artifact: 'ncert_lemh1_s1_2_equivalence_lesson',
    found: 'Representative independence was shown only by example ("[4] and [7] are the same set as [1]") although a check (rel02.i1) and the teacher quick-check ask students to use it generally.',
    correction: { status: 'CORRECTED', change: 'Explanation now states: "In general, [a] = [b] exactly when a is related to b, so it does not matter which member is used to name a class."', pinnedBy: 'v0840C1219Hardening Q2' } },
  { id: 'AIR19-VEC01-1', severity: 'MAJOR', scope: 'REPRESENTATION', artifact: 'ncert_lemh2_s10_2_vectors_lesson',
    found: 'At 320 px the position-vector figures (the wide figure scaled into a phone card) printed every coordinate label at 8 px (c12.18 walk, screenshots re-inspected in c12.19): unreadable. Recorded in c12.18 as an out-of-scope observation; authorized for correction in c12.19.',
    correction: { status: 'CORRECTED', change: 'A narrow arrangement below the sm breakpoint: identical geometry (axes, arrows, endpoints, coordinate box, origin), point labels reduced to the point letter at 20 units (14 px at 320 px), vector names and axis letters at 20 units, and every exact coordinate in a key printed under the drawing at body size. Point/vector distinction, components, origin, direction and magnitude unchanged.', pinnedBy: 'v0840C1219Hardening V1–V3; browser walks minSvgTextPx ≥ 12 for position_vector_3d in three engines' } },
  { id: 'AIR19-REL05-2', severity: 'MINOR', scope: 'REPRESENTATION', artifact: 'ncert_lemh1_s1_4_f1_composition_lesson',
    found: 'The c12.18 stacked composition figure passed the 10 px floor (10.9 px at 320 px), but in the 320 px screenshot the red note "not in the domain of g" was squeezed against the right edge and the map letters f, g, h were small: legible, not comfortably readable.',
    correction: { status: 'CORRECTED', change: 'Every stacked label is now at least 16 units (13.5 px at 320 px); the note moved to two centred lines under row C, clear of every arrow; the walker floor rose from 10 px to 12 px. The side-by-side layout (≥ 640 px) is unchanged.', pinnedBy: 'browser walks minSvgTextPx, labelCollisions, labelLineCrossings and svgTextClipped in three engines; screenshots qa-results/c12_19-figures/after' } },
  { id: 'AIR19-VEC01-2', severity: 'OBSERVATION', scope: 'REPRESENTATION', artifact: 'ncert_lemh2_s10_2_vectors_lesson',
    found: 'Carried from c12.17 (AIR-VEC01-4): stacked fractions in a coordinate tuple such as D(2/3, 1/3, 2/3) align on the numerator line, so the commas sit high.',
    correction: { status: 'OPEN', change: 'Kept as formatting debt: it is the shared .frac typography that every grade uses, and no change could be isolated to Class 12 coordinate tuples without altering prior-class rendering (brief §19 allows this).' } },
  { id: 'AIR19-REL05-1', severity: 'OBSERVATION', scope: 'ARTIFACT', artifact: 'ncert_lemh1_s1_4_f1_composition_lesson',
    found: 'The independent-practice ids run i1, i2, i3, i5, i4 (i5 was inserted in c12.17).',
    correction: { status: 'OPEN', change: 'Not a defect: ids are internal and never displayed (checks render by position), and renumbering would change the fingerprint for no instructional gain. Recorded so a later editor is not surprised.' } },
];

const O = (objective: string, pinnedBy: string, after = false) => ({ objective, verdict: after ? 'MEETS_AFTER_CORRECTION' as const : 'MEETS' as const, pinnedBy });

export const C1219_ARTIFACTS: C1219ArtifactReview[] = [
  { contentArtifactId: 'ncert_lemh1_s1_2_relation_types_lesson', units: ['C12-REL-01'], statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectivesVerified: [
      O('Recognise the empty and the universal relation on a set', 'v0840C1219Hardening B1, B3 (empty and universal on A; empty set ∅ and singleton in the model)'),
      O('State the definitions of reflexive, symmetric and transitive relations on a stated set', 'v0840C1219Hardening B3 (W on A and on B)'),
      O('Check each property on a finite relation, element by element, pair by pair and chain by chain, and give a counterexample when it fails', 'v0840C1219Hardening B3 (R: 5 chains; S, T, V); v0840C1218RelationsModel O1 (512 relations)'),
    ] },
  { contentArtifactId: 'ncert_lemh1_s1_2_relation_rules_lesson', units: ['C12-REL-01'], statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectivesVerified: [
      O('Prove a property of a relation given by a rule, for arbitrary elements', 'v0840C1219Hardening B4 (proof language; finite checks labelled as no proof)'),
      O('Refute a property with one specific counterexample checked in the rule', 'v0840C1219Hardening B4 (P, Q constants; perpendicular lines incl. L₁ = L₃)'),
    ] },
  { contentArtifactId: 'ncert_lemh1_s1_2_equivalence_lesson', units: ['C12-REL-02'], statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectivesVerified: [
      O('State that an equivalence relation is reflexive, symmetric and transitive at once', 'v0840C1219Hardening B3 (M equivalence, N not)'),
      O('Verify, or refute, that a relation is an equivalence relation', 'v0840C1219Hardening B3, Q1'),
      O('Find and describe equivalence classes and explain why they partition the set', 'v0840C1219Hardening Q1 (15 partitions of a 4-set; classes only for equivalences among 65,536 relations), Q2', true),
    ] },
  { contentArtifactId: 'ncert_lemh1_s1_3_one_one_lesson', units: ['C12-REL-03'], statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectivesVerified: [
      O('Define one-one (injective), distinguishing domain, codomain and range', 'v0840C1219Hardening F1'),
      O('Decide one-one on a stated domain: prove it from f(x₁) = f(x₂) ⇒ x₁ = x₂, or refute it with two inputs', 'v0840C1219Hardening F1, F3 (sampling never a proof)'),
      O('Show that whether a function is one-one depends on its domain', 'v0840C1219Hardening F3; v0840C1218Relations D-series'),
    ] },
  { contentArtifactId: 'ncert_lemh1_s1_3_onto_bijective_lesson', units: ['C12-REL-04'], statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectivesVerified: [
      O('Define onto relative to the declared codomain (range equals codomain)', 'v0840C1219Hardening F1 (same rule, two codomains)'),
      O('Decide onto for a stated codomain: solve y = f(x) and check the solution lies in the domain', 'v0840C1219Hardening F1'),
      O('Classify a function as bijective (one-one and onto), with all four combinations', 'v0840C1219Hardening F1 (Fig 1.2, all four)'),
    ] },
  { contentArtifactId: 'ncert_lemh1_s1_4_f1_composition_lesson', units: ['C12-REL-05'], statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectivesVerified: [], // filled from the artifact at emit time (see buildC1219Ledger)
  },
  { contentArtifactId: 'ncert_lemh1_s1_4_f2_invertible_lesson', units: ['C12-REL-06'], statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectivesVerified: [
      O('Explain that f is invertible exactly when it is one-one and onto', 'v0840C1219Hardening F2'),
      O('State the domain, codomain and notation of f⁻¹, distinguishing it from 1/f and from the reverse relation', 'v0840C1219Hardening F2, F3 (f⁻¹(11) = 2 vs 1/47)'),
      O('Verify f⁻¹ ∘ f = I_X and f ∘ f⁻¹ = I_Y, each on its own set', 'v0840C1219Hardening F2 (incl. one-sided g), F3; v0840C1219ExactRational F2, F4'),
      O('Find the inverse of a simple bijection, and make a function invertible by restricting its domain', 'v0840C1219Hardening F3; v0840C1219ExactRational F2–F4'),
    ] },
];
