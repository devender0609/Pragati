// ===========================================================================
// v0.84.0-c12.18 checkpoint 126 — CLASS 12 RELATIONS AND FUNCTIONS (CHAPTER 1).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_RELATIONS_AND_FUNCTIONS_COMPLETION
// for exactly five canonical units: C12-REL-01, C12-REL-02, C12-REL-03,
// C12-REL-04 and C12-REL-06. (C12-REL-05 is the checkpoint-124 pilot artifact
// and is reused, not re-authored.)
//
// RULES THESE LESSONS FOLLOW (the same as the pilot's)
//   * Every verdict on a finite set — reflexive, symmetric, transitive,
//     equivalence classes, one-one, onto, inverse — is DERIVED from the
//     predicates in `relationsFunctions` (the Class 11 model, extended), and
//     every counterexample shown is the model's witness.
//   * Claims about relations or functions on INFINITE sets (Z, R, lines) are
//     authored arguments for arbitrary elements. Their counterexamples are
//     specific numbers that tests check exactly; no claim is supported by
//     trying a few values.
//   * Prose, examples and checks are original. Sources are cited by section
//     and page; no textbook passage is reproduced. The data of Fig 1.2 (its
//     sets and arrows) is used, because the decomposition requires the figure
//     "or a verified equivalent with its labels and relationships".
//   * Typed safeguards consumed: ERR-03 (no chapter preview reproduced),
//     ERR-10 (the signum function's value for x < 0 is −1, from its
//     definition and the model), the domain/codomain restrictions, the Fig
//     1.2 requirement, and REL-06's "inverse only for bijections".
//   * Status is `authored_draft`. Nothing is reviewed or published.
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import type { ExplicitSet, Member } from './setTheory';
import { roster } from './setTheory';
import {
  type Relation, type RelationDigraphSpec, type EquivalencePartitionSpec, type FunctionMappingSpec, type RealFunction,
  cartesianProduct, checkReflexive, checkSymmetric, checkTransitive, classifyRelation, distinctPairs,
  equivalenceClassOf, equivalenceClasses, isPartitionOf, pair, relation, relationOn,
  checkInjective, checkSurjective, classifyFunction, withCodomain, inverseOf, inverseIdentitiesHold, reverseRelation,
  affine, affineApply, affineCompose, affineInverse, affineIsBijectionOfR, affineIsIdentity,
  polynomialFunction, signumFunction, greatestIntegerFunction, buildFunctionGraph, compositionDiagram,
} from './relationsFunctions';
import { exact as q } from './exactRational';

/** A real function with the name the lesson uses for it. */
const named = (f: RealFunction, name: string, rule: string): RealFunction => ({ ...f, name, rule });
import { INSPECTED, PART_I, type PL, type AppliedSafeguard, type GranularityDecision, pilotLesson, C12_PILOT_SECTIONS, REL05_ARTIFACT_ID, SAFEGUARDS_APPLIED } from './class12PilotSections';

export const CH01 = 'ncert_lemh1_ch01';
// c12.20: Chapter 2 joins the Class 12 authored set (see class12InverseTrigSections.ts)
import { CH02, CH02_ORDER, CLASS12_INVERSE_TRIG_SECTIONS, C12_ITF_SAFEGUARDS } from './class12InverseTrigSections';
// c12.22: Chapter 3 completion (MAT-05 to MAT-09) joins the Class 12 authored set (see class12MatricesSections.ts)
import { CH03, CH03_ORDER, CLASS12_MATRICES_SECTIONS, C12_MAT_SAFEGUARDS } from './class12MatricesSections';
// c12.24 (checkpoint 132): Chapter 4, Determinants
import { CH04, CH04_ORDER, CLASS12_DETERMINANTS_SECTIONS, C12_DET_SAFEGUARDS } from './class12DeterminantsSections';
// c12.26 (checkpoint 134): Chapter 5 calculus pilot, Continuity and Differentiability (CTY-01 to CTY-03 only)
import { CH05, CH05_ORDER, CLASS12_CONTINUITY_SECTIONS, C12_CTY_SAFEGUARDS } from './class12ContinuitySections';
// c12.28: the calculus batch 2 (CTY-04, CTY-09), after CTY-03 in Chapter 5
import { CH05_BATCH2_ORDER, CLASS12_CALCULUS_BATCH2_SECTIONS, C12_CTY_B2_SAFEGUARDS } from './class12CalculusBatch2Sections';
const set = (id: string, label: string, members: Member[]): ExplicitSet => ({ kind: 'explicit', id, label, members });

/** {(1, 2), (2, 1)} with no-break spaces inside each pair. */
export const listPairs = (r: Relation): string =>
  distinctPairs(r).length ? `{${distinctPairs(r).map((p) => `(${p.coordinates[0]}, ${p.coordinates[1]})`).join(', ')}}` : '∅';
const yes = (b: boolean, t: string, f: string) => (b ? t : f);
/** "a", "a and b", "a, b and c" (c12.18 review: computed lists read as English). */
export const andList = (xs: ReadonlyArray<string | number>): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** An integer pair with true minus signs (U+2212), e.g. (3, −2). */
export const ip = (t: ReadonlyArray<number | string>): string => `(${t.map((n) => String(n).replace('-', '\u2212')).join(', ')})`;

const section12 = (title: string, page: number, ref: string): AuthoredSection['source'] => ({
  officialChapterId: CH01, officialSectionId: 'ncert_lemh1_s1_2', sectionNumber: '1.2',
  exactTitle: title, startPage: page, textbook: PART_I, inspectionDate: INSPECTED,
  sourceReference: `lemh101 ${ref}; class12-source/inspection/readings/ch01.json`,
});

// ===========================================================================
// STAGE B — C12-REL-01 (two complementary artifacts) and C12-REL-02.
// ===========================================================================

// ---- REL-01a: types of relations on a finite set --------------------------
export const REL01_A = set('A', 'A', [1, 2, 3]);
export const REL01_EMPTY = relationOn('E', 'E', REL01_A, []);
export const REL01_UNIVERSAL = relationOn('U', 'U', REL01_A, cartesianProduct(REL01_A, REL01_A));
/** Reflexive and transitive, not symmetric. */
export const REL01_R = relationOn('R', 'R', REL01_A, [pair(1, 1), pair(2, 2), pair(3, 3), pair(1, 2)]);
/** Symmetric, not reflexive, not transitive: the chain returns to its start. */
export const REL01_S = relationOn('S', 'S', REL01_A, [pair(1, 2), pair(2, 1)]);
/** Not reflexive, not symmetric, not transitive. */
export const REL01_T = relationOn('T', 'T', REL01_A, [pair(1, 2), pair(2, 3)]);
/** Transitive only because no chain exists. */
export const REL01_V = relationOn('V', 'V', REL01_A, [pair(1, 2)]);
/** The SAME pairs on two different sets: not reflexive on A, reflexive on B = {1}. */
export const REL01_B = set('B', 'B', [1]);
export const REL01_W_ON_A = relationOn('W', 'W', REL01_A, [pair(1, 1)]);
export const REL01_W_ON_B = relationOn('W', 'W', REL01_B, [pair(1, 1)]);

const cls = (r: Relation) => classifyRelation(r);
const refl = (r: Relation) => checkReflexive(r);
const symm = (r: Relation) => checkSymmetric(r);
const trans = (r: Relation) => checkTransitive(r);
const rT = trans(REL01_R); const sT = trans(REL01_S); const sS = symm(REL01_S); const rS = symm(REL01_R);
const tT = trans(REL01_T);
const witnessChain = (v: ReturnType<typeof checkTransitive>) => (v.holds ? null : v.witness);
const sChain = witnessChain(sT)!; const tChain = witnessChain(tT)!;
const rSym = rS.holds ? null : rS.witness.pair;
const propsOf = (r: Relation): string => {
  const c = cls(r);
  const names = (['reflexive', 'symmetric', 'transitive'] as const).filter((k) => c[k]);
  return names.length ? andList(names) : 'none of the three properties';
};

export const REL01_FIG_R = {
  type: 'relation_digraph', status: 'concept_specific', id: 'rel01_fig_r', relation: REL01_R, showFailure: 'symmetric',
  caption: 'Each dot is an element of A and each arrow is a pair of R; a loop is a pair (a, a). The dashed arrow is the reverse pair that R does not contain.',
  altText: `Relation diagram on A = ${roster(REL01_A)}. Loops at 1, 2 and 3 show the pairs (1, 1), (2, 2) and (3, 3). A solid arrow from 1 to 2 shows the pair (1, 2). A dashed arrow from 2 back to 1 marks the pair (2, 1), which is not in R, so R is not symmetric.`,
} satisfies RelationDigraphSpec;
export const REL01_FIG_S = {
  type: 'relation_digraph', status: 'concept_specific', id: 'rel01_fig_s', relation: REL01_S, showFailure: 'transitive',
  caption: 'S goes from 1 to 2 and back again, so transitivity asks for the pair joining 1 to itself.',
  altText: `Relation diagram on A = ${roster(REL01_A)}. Arrows from 1 to 2 and from 2 to 1 show the pairs (1, 2) and (2, 1). The element 3 has no arrows. A dashed loop at 1 marks the pair (1, 1), which is missing, so S is not transitive.`,
} satisfies RelationDigraphSpec;

const rel01a = pilotLesson({
  id: 'ncert_lemh1_s1_2_relation_types_lesson',
  source: section12('Types of Relations', 2, 'pp1–3 (§1.1 the definition of a relation; §1.2 empty and universal relations, reflexive, symmetric and transitive relations)'),
  units: ['C12-REL-01'],
  assume: ['A relation from A to B is a subset of A × B (Class 11)', 'Roster and set-builder notation'],
  notIntroduce: [['Equivalence relations and equivalence classes', 'C12-REL-02 (§1.2)'], ['One-one and onto functions', 'C12-REL-03 and C12-REL-04 (§1.3)']],
  goal: 'You will decide whether a relation on a set is empty, universal, reflexive, symmetric or transitive, by checking every pair the definition asks about, and name a counterexample when a property fails.',
  checks: ['List the ordered pairs of a relation given in roster form.', 'Write down A × A for a small set A.'],
  ifNot: 'Revisit relations as subsets of a Cartesian product (Class 11) before going on.',
  vocab: [
    ['relation on A', 'A relation from a set A to the same set A: a subset of A × A.'],
    ['reflexive', 'R is reflexive on A if (a, a) ∈ R for every a in A.'],
    ['symmetric', 'R is symmetric if (a, b) ∈ R always forces (b, a) ∈ R.'],
    ['transitive', 'R is transitive if (a, b) ∈ R and (b, c) ∈ R always force (a, c) ∈ R.'],
    ['counterexample', 'One specific choice of elements for which a "for every" statement fails.'],
  ],
  expl: [
    `A relation on a set A is a subset of A × A: a collection of ordered pairs whose entries both come from A. Every question in this lesson is asked about a relation TOGETHER WITH its set, so always write the set down first. For A = ${roster(REL01_A)}, the set A × A has ${cartesianProduct(REL01_A, REL01_A).length} pairs, and a relation on A is any choice of some of them.`,
    `Two relations sit at the extremes. The empty relation contains no pair at all: on A it is ∅. The universal relation contains every pair of A × A: on A it has all ${REL01_UNIVERSAL.pairs.length} pairs. "Empty" and "universal" describe how many pairs are present; the next three words describe how the pairs fit together.`,
    `Reflexive on A means every element is related to itself: (a, a) must be in R for EVERY a in A. To test it, go through the elements of A one by one. R = ${listPairs(REL01_R)} is reflexive on A because ${REL01_A.members.map((a) => `(${a}, ${a})`).join(', ')} are all present. W = {(1, 1)} is not reflexive on A, because (2, 2) is missing; one missing pair is enough. But the same set of pairs on the set B = {1} IS reflexive: reflexive is a property of a relation on a stated set, never of the pairs alone.`,
    `Symmetric means that every pair can be turned round: whenever (a, b) is in R, (b, a) must be too. To test it, take each pair of R and look for its reverse. ${rSym ? `R above is not symmetric: (${rSym[0]}, ${rSym[1]}) is in R but (${rSym[1]}, ${rSym[0]}) is not.` : ''} A single pair without its reverse settles the question. A loop (a, a) is its own reverse, so it never spoils symmetry. "Not symmetric" does not mean that NO pair has its reverse: R contains every loop, each its own reverse, and is still not symmetric because of the one pair (1, 2).`,
    `Transitive means that a two-step path can always be shortcut: whenever (a, b) and (b, c) are in R, then (a, c) must be too. To test it, list every CHAIN — every two pairs where the second begins with the element the first ends with — including chains that pass through a loop or return to where they started. For S = ${listPairs(REL01_S)} the chain (${sChain.first.join(', ')}), (${sChain.second.join(', ')}) needs (${sChain.missing.join(', ')}), which S does not contain, so S is not transitive. Looking at a diagram is not a check: count the chains. R above has ${rT.checked} chains and every one has its shortcut, so R is transitive.`,
    `A "for every" statement with nothing to check is TRUE. The empty relation on A is symmetric and transitive, because it has no pair to turn round and no chain to shortcut; it is not reflexive, because A is not empty and (1, 1) is missing. V = {(1, 2)} has no chain at all, so it is transitive for the same reason, even though it is not symmetric.`,
    `The properties are independent and can occur in any combination. R is ${propsOf(REL01_R)}; S is ${propsOf(REL01_S)}; T = ${listPairs(REL01_T)} has ${propsOf(REL01_T)}; the universal relation has all three. Never conclude one property from another: check each against its own definition.`,
  ],
  rep: ['A relation diagram: one dot for each element of the set, an arrow for each pair, and a loop for each pair (a, a); a dashed arrow marks a missing pair'],
  representationFamilies: ['diagram:relation' as never],
  visuals: [REL01_FIG_R as unknown as Record<string, unknown>, REL01_FIG_S as unknown as Record<string, unknown>],
  we: [
    { id: 'rel01a.we1', prompt: `On A = ${roster(REL01_A)}, is R = ${listPairs(REL01_R)} reflexive, symmetric, transitive?`,
      steps: [
        ['Reflexive: check (1, 1), (2, 2) and (3, 3). All three are in R.', 'Every element of A must be related to itself; there are exactly three to check.'],
        [`Symmetric: the pair (1, 2) is in R, but (2, 1) is not.`, 'One pair whose reverse is missing is a counterexample.'],
        [`Transitive: R has ${rT.checked} chains, for example (1, 1), (1, 2), whose shortcut (1, 2) is present, and (1, 2), (2, 2), whose shortcut is again (1, 2). Every chain has its shortcut.`, 'Count the chains so that none is skipped; the ones through a loop count too.'],
      ],
      answer: `R is ${yes(refl(REL01_R).holds, 'reflexive', 'not reflexive')} and ${yes(rT.holds, 'transitive', 'not transitive')}, but not symmetric, because (2, 1) is missing.` },
    { id: 'rel01a.we2', prompt: `On A = ${roster(REL01_A)}, is S = ${listPairs(REL01_S)} symmetric? Transitive?`,
      steps: [
        ['Symmetric: (1, 2) and (2, 1) are each other’s reverse, and both are present.', 'Every pair of S has its reverse in S.'],
        [`Transitive: the chain (${sChain.first.join(', ')}), (${sChain.second.join(', ')}) needs (${sChain.missing.join(', ')}).`, 'A chain may come back to where it started; its shortcut is then a loop.'],
        [`(${sChain.missing.join(', ')}) is not in S.`, 'So the "for every chain" condition fails at this chain.'],
      ],
      answer: `S is ${sS.holds ? 'symmetric' : 'not symmetric'} but not transitive: (1, 2) and (2, 1) are in S, while (1, 1) is not.` },
    { id: 'rel01a.we3', prompt: 'Is W = {(1, 1)} reflexive? Answer on A = {1, 2, 3} and then on B = {1}.',
      steps: [
        ['On A: reflexive needs (1, 1), (2, 2) and (3, 3). Only (1, 1) is present.', 'Missing (2, 2) is enough to fail.'],
        ['On B: reflexive needs only (1, 1), and it is present.', 'B has one element, so there is one pair to check.'],
      ],
      answer: `Not reflexive on A, but reflexive on B. ${refl(REL01_W_ON_A).holds === false && refl(REL01_W_ON_B).holds ? 'The same pairs give different answers on different sets.' : ''}` },
    { id: 'rel01a.we4', prompt: 'Classify the empty relation and the universal relation on A = {1, 2, 3}.',
      steps: [
        ['Empty relation: symmetric and transitive, because there is no pair to reverse and no chain to shortcut.', 'A condition that never applies cannot fail.'],
        ['Empty relation: not reflexive, because (1, 1) is missing and A is not empty.', 'Reflexive asks for pairs to BE present.'],
        [`Universal relation: every pair is present, so every reverse and every shortcut is present too.`, `It contains all ${REL01_UNIVERSAL.pairs.length} pairs of A × A.`],
      ],
      answer: `The empty relation is symmetric and transitive but not reflexive; the universal relation is ${propsOf(REL01_UNIVERSAL)}.` },
  ],
  g: [
    { id: 'rel01a.g1', prompt: 'What must be true for a relation R on A to be reflexive?', hint: 'Look at the pairs (a, a).', answer: '(a, a) ∈ R for every a in A.', why: 'Reflexive asks every element of A to be related to itself; one missing (a, a) breaks it.' },
    { id: 'rel01a.g2', prompt: `Using the first diagram, name a pair of R whose reverse is missing.`, hint: 'Look for an arrow with no arrow back.', answer: '(1, 2).', why: '(2, 1) is not in R, so R is not symmetric.' },
    { id: 'rel01a.g3', prompt: `How many pairs does the universal relation on A = ${roster(REL01_A)} contain?`, hint: 'It is the whole of A × A.', answer: `${cartesianProduct(REL01_A, REL01_A).length}.`, why: `A has 3 elements, so A × A has 3 × 3 = ${cartesianProduct(REL01_A, REL01_A).length} pairs, and the universal relation contains all of them.` },
  ],
  i: [
    { id: 'rel01a.i1', prompt: `On A = ${roster(REL01_A)}, is T = ${listPairs(REL01_T)} transitive? If not, give the chain that fails.`,
      answer: `No: (${tChain.first.join(', ')}) and (${tChain.second.join(', ')}) are in T but (${tChain.missing.join(', ')}) is not.`,
      why: 'Transitivity needs the shortcut of every chain; this chain has none.' },
    { id: 'rel01a.i2', prompt: 'On A = {1, 2, 3}, is V = {(1, 2)} transitive?', answer: `${trans(REL01_V).holds ? 'Yes.' : 'No.'}`,
      why: 'V has no chain at all: no pair begins with 2. With nothing to check, the condition holds.' },
    { id: 'rel01a.i3', prompt: 'Can a relation be symmetric and transitive without being reflexive? Use A = {1, 2, 3}.',
      answer: `Yes: W = {(1, 1)} is ${propsOf(REL01_W_ON_A)} on A.`,
      why: 'W has its only reverse and its only shortcut, but (2, 2) and (3, 3) are missing.' },
    { id: 'rel01a.i4', prompt: 'A relation on A = {1, 2, 3} contains (2, 3) and (3, 1). Which pair must it also contain to be transitive?', answer: '(2, 1).', why: 'The chain (2, 3), (3, 1) needs its shortcut (2, 1).' },
  ],
  td: [
    { id: 'rel01a.td1', prompt: 'A student argues: "if (a, b) and (b, a) are in R, transitivity gives (a, a); so every symmetric, transitive relation is reflexive." Where does the argument fail?',
      reasoning: 'The argument only produces (a, a) for an element a that appears in SOME pair of R. Reflexive asks for (a, a) for EVERY element of A, including elements that appear in no pair at all. On A = {1, 2, 3}, the relation {(1, 1)} is symmetric and transitive, yet 2 and 3 appear in no pair, so (2, 2) and (3, 3) are never produced. The empty relation on a non-empty set fails in the same way.' },
  ],
  summary: 'A relation on A is a subset of A × A, and every property is decided relative to that set. Reflexive: every (a, a) is present. Symmetric: every pair has its reverse. Transitive: every chain (a, b), (b, c) has its shortcut (a, c). Check every element, pair or chain the definition names, and disprove with one counterexample. A condition with nothing to check holds, and the properties occur in any combination.',
  next: 'A relation with all three properties at once is an equivalence relation; the next lesson shows how it splits its set into classes.',
  t: ['Define the empty and universal relations and the three properties on a stated set, and decide each one exhaustively on a finite relation.',
    ['Relations as subsets of A × B (Class 11)'], ['"for every a in A"', '"one counterexample is enough"', '"a chain and its shortcut"'],
    ['Always ask "on which set?" before any property: the same pairs can be reflexive on one set and not on another.',
      'Have students count the chains for transitivity; inspecting the diagram misses chains through loops and chains that return to their start.',
      'Vacuous truth is the common surprise: the empty relation is symmetric and transitive.',
      'Antisymmetry is not part of this unit; "not symmetric" only means one pair lacks its reverse.',
      'Do not reproduce the chapter preview from the textbook’s opening page (ERR-03); this lesson starts from the definition of a relation.'],
    ['Ask for the counterexample whenever a property fails.', 'Ask which pairs must be added to make a relation reflexive, then symmetric.'],
    ['Draw the dots first, then one arrow per pair; tick off pairs as they are drawn.'],
    ['How many relations on a two-element set are transitive? (There are 13 of the 16.)']],
  objectives: [
    { unitId: 'C12-REL-01', objective: 'Recognise the empty and the universal relation on a set', requirements: ['I.1#01.d'], explanationIdx: [1, 5], workedExampleIds: ['rel01a.we4'], checkIds: ['rel01a.g3'] },
    { unitId: 'C12-REL-01', objective: 'State the definitions of reflexive, symmetric and transitive relations on a stated set', requirements: ['I.1#01.a', 'I.1#01.b', 'I.1#01.c'], explanationIdx: [0, 2, 3, 4], workedExampleIds: ['rel01a.we3'], checkIds: ['rel01a.g1', 'rel01a.i3'] },
    { unitId: 'C12-REL-01', objective: 'Check each property on a finite relation, element by element, pair by pair and chain by chain, and give a counterexample when it fails', requirements: ['I.1#01.d'], explanationIdx: [3, 4, 6], workedExampleIds: ['rel01a.we1', 'rel01a.we2'], checkIds: ['rel01a.g2', 'rel01a.i1', 'rel01a.i2', 'rel01a.i4'] },
  ],
  mistakes: [
    { id: 'rel01a.m1', misconception: 'Deciding a property from one example pair instead of all of them.', feedback: 'A "for every" property needs every element, pair or chain checked; only a failure can be shown by one example.' },
    { id: 'rel01a.m2', misconception: 'Confusing symmetric with reflexive: thinking a symmetric relation must contain every loop (a, a).', feedback: 'Reflexive is about loops (a, a) for every element; symmetric is about turning each pair round.' },
    { id: 'rel01a.m3', misconception: 'Thinking the empty relation cannot be transitive because "nothing happens".', feedback: 'With no chain, there is nothing that can fail, so the condition holds.' },
    { id: 'rel01a.m4', misconception: 'Calling a relation reflexive without saying on which set.', feedback: 'Reflexive is relative to the stated set: {(1, 1)} is reflexive on {1} but not on {1, 2, 3}.' },
    { id: 'rel01a.m5', misconception: 'Missing a chain that returns to its start, such as (1, 2), (2, 1).', feedback: 'That chain needs the loop (1, 1); list chains systematically from each pair.' },
  ],
} as unknown as PL);

// ---- REL-01b: properties of relations given by a rule -----------------------
/** A relation on an infinite set given by a rule. Only the rule is code; every verdict is an argument. */
export type RuleRelation = { id: string; set: string; rule: string; holds: (a: number, b: number) => boolean };
export const REL01_P: RuleRelation = { id: 'P', set: 'Z', rule: '(a, b) ∈ P when ab ≥ 0', holds: (a, b) => a * b >= 0 };
export const REL01_LE: RuleRelation = { id: 'L', set: 'R', rule: '(a, b) ∈ L when a ≤ b', holds: (a, b) => a <= b };
export const REL01_Q: RuleRelation = { id: 'Q', set: 'Z', rule: '(a, b) ∈ Q when a ≤ b + 1', holds: (a, b) => a <= b + 1 };
/** Counterexamples, checked exactly by tests (integer arithmetic). */
export const REL01_P_CHAIN = { first: [3, 0], second: [0, -2], missing: [3, -2] } as const;
export const REL01_LE_SYM = [1, 2] as const;
export const REL01_Q_SYM = [0, 5] as const;
export const REL01_Q_CHAIN = { first: [2, 1], second: [1, 0], missing: [2, 0] } as const;

const rel01b = pilotLesson({
  id: 'ncert_lemh1_s1_2_relation_rules_lesson',
  source: section12('Types of Relations', 2, 'pp2–7 (§1.2 relations given by a rule, Fig 1.1, Exercise 1.1)'),
  units: ['C12-REL-01'],
  prereq: ['ncert_lemh1_s1_2_relation_types_lesson'],
  assume: ['The definitions of reflexive, symmetric and transitive on a stated set', 'Integers and inequalities'],
  notIntroduce: [['Equivalence relations and equivalence classes', 'C12-REL-02 (§1.2)']],
  goal: 'You will prove that a relation given by a rule has a property, for every element of an infinite set, or show it fails with one specific counterexample.',
  checks: ['Decide whether a relation on a three-element set is reflexive, symmetric or transitive.', 'Rearrange an inequality such as a ≤ b + 1.'],
  ifNot: 'Work through the lesson on types of relations first; this one uses its definitions.',
  vocab: [
    ['relation given by a rule', 'A relation on a set described by a condition, such as "(a, b) ∈ R when a ≤ b", rather than by listing pairs.'],
    ['arbitrary element', 'An element chosen without any special property, so that what is shown for it is shown for every element.'],
  ],
  expl: [
    'Many relations are given by a rule on a set too large to list, such as the integers Z or the real numbers R. The definitions do not change, but checking them does: there are infinitely many pairs, so they cannot be ticked off one at a time.',
    'To PROVE a property, argue about arbitrary elements: let a be any element of the set (for reflexive), or let (a, b) be any pair in R (for symmetric), or let (a, b) and (b, c) be any two pairs in R (for transitive), and use only the rule to reach the conclusion. Trying ten, or a thousand, particular numbers proves nothing about all of them.',
    'To DISPROVE a property, one specific counterexample is enough: actual numbers that satisfy the "if" part and break the "then" part. Write it down and check it in the rule.',
    `Take P on Z with ${REL01_P.rule}. Reflexive: for any integer a, a · a = a² ≥ 0, so (a, a) ∈ P. Symmetric: if ab ≥ 0 then ba = ab ≥ 0. Transitive fails: ${ip(REL01_P_CHAIN.first)} ∈ P because 3 · 0 = 0 ≥ 0, and ${ip(REL01_P_CHAIN.second)} ∈ P because 0 · (−2) = 0 ≥ 0, but 3 · (−2) = −6 < 0, so ${ip(REL01_P_CHAIN.missing)} ∉ P. Zero is related to everything, which lets a chain join numbers of opposite sign.`,
    `Take L on R with ${REL01_LE.rule}. Reflexive: a ≤ a for every real a. Transitive: if a ≤ b and b ≤ c, then a ≤ c. Not symmetric: 1 ≤ 2 but 2 ≤ 1 is false. One relation can therefore be reflexive and transitive without being symmetric.`,
    'Relations need not be about numbers. On the set of lines in a plane, let two lines be related when they are perpendicular (the situation of Fig 1.1). It is symmetric: if L₁ ⊥ L₂ then L₂ ⊥ L₁. It is not reflexive: no line is perpendicular to itself. It is not transitive: if L₁ ⊥ L₂ and L₂ ⊥ L₃, then L₁ and L₃ are parallel (or are the same line), so L₁ is not perpendicular to L₃.',
  ],
  rep: ['A two-column check: what the rule says for arbitrary elements (a proof), or the numbers of one counterexample substituted into the rule'],
  we: [
    { id: 'rel01b.we1', prompt: `Show that P on Z, where ${REL01_P.rule}, is reflexive and symmetric but not transitive.`,
      steps: [
        ['Reflexive: let a be any integer. a · a = a², and a square is never negative.', 'Arguing for an arbitrary a covers every integer at once.'],
        ['Symmetric: let (a, b) ∈ P, so ab ≥ 0. Then ba = ab ≥ 0, so (b, a) ∈ P.', 'Multiplication does not depend on order.'],
        [`Not transitive: ${ip(REL01_P_CHAIN.first)} ∈ P and ${ip(REL01_P_CHAIN.second)} ∈ P, since both products are 0.`, 'Pick numbers that satisfy the "if" part.'],
        [`But 3 · (−2) = −6 < 0, so ${ip(REL01_P_CHAIN.missing)} ∉ P.`, 'The "then" part fails: one counterexample settles it.'],
      ],
      answer: 'P is reflexive and symmetric; it is not transitive, as (3, 0), (0, −2) shows.' },
    { id: 'rel01b.we2', prompt: `For Q on Z, where ${REL01_Q.rule}, decide each property.`,
      steps: [
        ['Reflexive: for any integer a, a ≤ a + 1. Yes.', 'Substitute b = a into the rule.'],
        [`Symmetric: (${REL01_Q_SYM.join(', ')}) ∈ Q since 0 ≤ 6, but (5, 0) ∉ Q since 5 ≤ 1 is false. No.`, 'A counterexample to symmetry is one pair whose reverse breaks the rule.'],
        [`Transitive: (${REL01_Q_CHAIN.first.join(', ')}) ∈ Q since 2 ≤ 2, and (${REL01_Q_CHAIN.second.join(', ')}) ∈ Q since 1 ≤ 1, but 2 ≤ 0 + 1 is false. No.`, 'The "+ 1" can be used twice along a chain, but only once in the shortcut.'],
      ],
      answer: 'Q is reflexive but neither symmetric nor transitive.' },
    { id: 'rel01b.we3', prompt: 'Prove that L on R, where (a, b) ∈ L when a ≤ b, is transitive.',
      steps: [
        ['Let (a, b) ∈ L and (b, c) ∈ L, where a, b, c are any real numbers.', 'Start from arbitrary pairs that satisfy the "if" part.'],
        ['Then a ≤ b and b ≤ c.', 'Translate each pair into the rule.'],
        ['So a ≤ c, which means (a, c) ∈ L.', 'Inequalities chain in the same direction.'],
      ],
      answer: 'L is transitive: a ≤ b and b ≤ c give a ≤ c for all real a, b, c.' },
  ],
  g: [
    { id: 'rel01b.g1', prompt: 'A student checks a ≤ a + 1 for a = 1, 2, …, 100 and concludes Q is reflexive on Z. Is that a proof?', hint: 'Z is infinite.', answer: 'No.', why: 'A hundred cases leave infinitely many unchecked. The proof is one line for an arbitrary integer a: a ≤ a + 1.' },
    { id: 'rel01b.g2', prompt: 'How many counterexamples are needed to show that a relation is not symmetric?', hint: 'Symmetric is a "for every" statement.', answer: 'One.', why: 'A single pair whose reverse is missing breaks "for every pair".' },
  ],
  i: [
    { id: 'rel01b.i1', prompt: 'Is L on R, where (a, b) ∈ L when a ≤ b, symmetric? Give a reason.', answer: 'No.', why: `${REL01_LE_SYM[0]} ≤ ${REL01_LE_SYM[1]} but ${REL01_LE_SYM[1]} ≤ ${REL01_LE_SYM[0]} is false, so (1, 2) ∈ L while (2, 1) ∉ L.` },
    { id: 'rel01b.i2', prompt: 'On the set of lines in a plane, is "is perpendicular to" transitive?', answer: 'No.', why: 'If L₁ ⊥ L₂ and L₂ ⊥ L₃, then L₁ is parallel to L₃ or is the same line, so L₁ is not perpendicular to L₃.' },
    { id: 'rel01b.i3', prompt: 'On Z, let (a, b) ∈ D when a − b is even. Prove that D is symmetric.', answer: 'If a − b is even, then b − a = −(a − b) is even too.', why: 'The negative of an even integer is even, so (b, a) ∈ D whenever (a, b) ∈ D.' },
  ],
  td: [
    { id: 'rel01b.td1', prompt: 'Why can one example disprove a property but no number of examples prove it on Z?',
      reasoning: 'Each property says "for every element" or "for every pair". A single failing case contradicts "for every", so one counterexample is decisive. Agreeing cases only show the statement for those cases; Z has infinitely many others, any of which might fail. A proof avoids the problem by reasoning about an arbitrary element, using only the rule, so the argument applies to all of them at once.' },
  ],
  summary: 'For a relation given by a rule on an infinite set, prove a property by reasoning about arbitrary elements using only the rule, and disprove it with one specific counterexample checked in the rule. Checking many examples is never a proof.',
  next: 'The next lesson puts all three properties together: equivalence relations and the classes they create.',
  t: ['Prove or refute reflexive, symmetric and transitive for relations given by a rule on Z, R or a set of lines.',
    ['Definitions of the three properties on a finite set'], ['"let a be any integer"', '"a counterexample: these numbers"'],
    ['Keep proofs and counterexamples visibly different on the board: a proof starts "let … be any …"; a counterexample names numbers.',
      'The perpendicular-lines relation is the situation of Fig 1.1; it is optional support, described in words here.',
      'Expect students to "prove" by trying values; ask what happens for the values they did not try.'],
    ['Ask for the "if" part and the "then" part of each property before the argument starts.'],
    ['Substitute the counterexample into the rule line by line.'],
    ['Find a relation on Z that is symmetric and transitive but not reflexive.']],
  objectives: [
    { unitId: 'C12-REL-01', objective: 'Prove a property of a relation given by a rule, for arbitrary elements', requirements: ['I.1#01.d'], explanationIdx: [0, 1, 3, 4], workedExampleIds: ['rel01b.we1', 'rel01b.we3'], checkIds: ['rel01b.g1', 'rel01b.i3'] },
    { unitId: 'C12-REL-01', objective: 'Refute a property with one specific counterexample checked in the rule', requirements: ['I.1#01.d'], explanationIdx: [2, 3, 5], workedExampleIds: ['rel01b.we2'], checkIds: ['rel01b.g2', 'rel01b.i1', 'rel01b.i2'] },
  ],
  mistakes: [
    { id: 'rel01b.m1', misconception: 'Proving a "for every" property by checking several numbers.', feedback: 'Argue for an arbitrary element using the rule; examples can only disprove.' },
    { id: 'rel01b.m2', misconception: 'Giving a counterexample that does not satisfy the "if" part.', feedback: 'Check that both pairs of the chain really are in the relation before showing the shortcut fails.' },
    { id: 'rel01b.m3', misconception: 'Assuming a relation like "ab ≥ 0" is transitive because it is reflexive and symmetric.', feedback: 'The properties are independent; zero is related to every integer and breaks transitivity.' },
  ],
} as unknown as PL);

// ---- REL-02: equivalence relations and classes -------------------------------
export const REL02_A = set('A', 'A', [1, 2, 3, 4, 5, 6, 7, 8, 9]);
/** (a, b) ∈ M when 3 divides a − b: built from its rule over the finite set, then checked as a set of pairs. */
export const REL02_M = relationOn('M', 'M', REL02_A, cartesianProduct(REL02_A, REL02_A).filter((t) => (Number(t.coordinates[0]) - Number(t.coordinates[1])) % 3 === 0));
export const REL02_M_CLASSES = equivalenceClasses(REL02_M);
export const REL02_B = set('B', 'B', [1, 2, 3, 4]);
/** (a, b) ∈ N when the numbers differ by at most 1: reflexive and symmetric, not transitive. */
export const REL02_N = relationOn('N', 'N', REL02_B, cartesianProduct(REL02_B, REL02_B).filter((t) => Math.abs(Number(t.coordinates[0]) - Number(t.coordinates[1])) <= 1));
export const REL02_N_CLASSES = equivalenceClasses(REL02_N);
/** What N relates to 1 and to 2: overlapping, different sets, so they cannot be classes. */
export const REL02_N_NEAR = (a: number) => REL02_B.members.filter((b) => REL02_N.pairs.some((p) => p.coordinates[0] === a && p.coordinates[1] === b));
export const REL02_C = set('C', 'C', [1, 2, 3, 4, 5, 6]);
/** Same parity. */
export const REL02_PAR = relationOn('E', 'E', REL02_C, cartesianProduct(REL02_C, REL02_C).filter((t) => (Number(t.coordinates[0]) - Number(t.coordinates[1])) % 2 === 0));
export const REL02_PAR_CLASSES = equivalenceClasses(REL02_PAR);

const mCls = REL02_M_CLASSES.ok ? REL02_M_CLASSES.classes : [];
const fmtClass = (ms: Member[]) => `{${ms.join(', ')}}`;
const mChain = checkTransitive(REL02_N); const nChain = mChain.holds ? null : mChain.witness;
const nFail = REL02_N_CLASSES.ok ? [] : REL02_N_CLASSES.failing;

export const REL02_FIG_PART = {
  type: 'equivalence_partition', status: 'concept_specific', id: 'rel02_fig_partition', relation: REL02_M,
  classNames: { 1: 'remainder 1', 2: 'remainder 2', 3: 'remainder 0' },
  caption: 'The relation M splits A into its equivalence classes, named by the remainder on division by 3: every element lies in exactly one class.',
  altText: `The set A = ${roster(REL02_A)} drawn as one box divided into ${mCls.length} parts, one for each equivalence class of M: ${mCls.map((k) => `[${k.representative}] = ${fmtClass(k.members)}`).join(', ')}. The parts do not overlap and together contain every element of A.`,
} satisfies EquivalencePartitionSpec;
export const REL02_FIG_N = {
  type: 'relation_digraph', status: 'concept_specific', id: 'rel02_fig_near', relation: REL02_N, showFailure: 'transitive',
  caption: 'N relates numbers that differ by at most 1. It is reflexive and symmetric, but a chain of two steps can reach a number that differs by 2.',
  altText: `Relation diagram on B = ${roster(REL02_B)}. Each element has a loop. Arrows run both ways between 1 and 2, between 2 and 3, and between 3 and 4. A dashed arrow from ${nChain ? nChain.missing[0] : ''} to ${nChain ? nChain.missing[1] : ''} marks the missing pair (${nChain ? nChain.missing.join(', ') : ''}), so N is not transitive.`,
} satisfies RelationDigraphSpec;

const rel02 = pilotLesson({
  id: 'ncert_lemh1_s1_2_equivalence_lesson',
  source: section12('Types of Relations', 3, 'pp3–7 (§1.2: the definition of an equivalence relation, its examples and equivalence classes)'),
  units: ['C12-REL-02'],
  prereq: ['ncert_lemh1_s1_2_relation_types_lesson'],
  assume: ['Reflexive, symmetric and transitive relations on a stated set', 'Divisibility of integers'],
  notIntroduce: [['Functions and their types', 'C12-REL-03 and C12-REL-04 (§1.3)']],
  goal: 'You will verify that a relation is an equivalence relation and describe its equivalence classes as a partition of the set.',
  checks: ['Decide whether a relation on a small set is reflexive, symmetric and transitive.', 'Say when 3 divides a difference such as 7 − 1.'],
  ifNot: 'Work through the lesson on types of relations first.',
  vocab: [
    ['equivalence relation', 'A relation on a set that is reflexive, symmetric and transitive, all three at once.'],
    ['equivalence class', 'For an equivalence relation R on A and an element a, the class [a] is the set of all elements of A related to a.'],
    ['partition', 'A splitting of a set into non-empty parts, no two of which share an element, that together contain every element.'],
  ],
  expl: [
    'A relation on a set is an equivalence relation when it is reflexive, symmetric AND transitive. All three must be checked; two out of three is not enough. Such a relation behaves like "is the same as, in some respect": every element is the same as itself, sameness works both ways, and two things the same as a third are the same as each other.',
    `Take A = ${roster(REL02_A)} and let (a, b) ∈ M when 3 divides a − b. M is reflexive (a − a = 0 is divisible by 3), symmetric (b − a = −(a − b)) and transitive (a − c = (a − b) + (b − c), a sum of two multiples of 3). Checked pair by pair over all ${REL02_M.pairs.length} of its pairs, M is ${classifyRelation(REL02_M).equivalence ? 'an equivalence relation' : 'not an equivalence relation'}.`,
    `For an equivalence relation, the class of an element a is [a], the set of everything related to a. Here [1] = ${fmtClass(mCls[0]?.members ?? [])}: the numbers that leave remainder 1 on division by 3. The other classes are [2] = ${fmtClass(mCls[1]?.members ?? [])} and [3] = ${fmtClass(mCls[2]?.members ?? [])}. A class can be named by any of its members: [4] and [7] are the same set as [1]. In general, [a] = [b] exactly when a is related to b, so it does not matter which member is used to name a class.`,
    `The classes form a partition of A: each is non-empty, two classes are either identical or share no element, and together they contain every element of A. ${isPartitionOf(mCls.map((k) => k.members), REL02_A) ? `Here the ${mCls.length} classes cover all ${REL02_A.members.length} elements with no overlap.` : ''} This is exactly what the three properties guarantee: reflexive puts a in [a], so no class is empty and nothing is left out; symmetric and transitive make any two classes that share an element equal.`,
    'On an infinite set, describe a class by its rule rather than by listing members. On Z with the same rule, there are three classes: the multiples of 3 {…, −3, 0, 3, 6, …}, the numbers leaving remainder 1 {…, −5, −2, 1, 4, 7, …}, and the numbers leaving remainder 2 {…, −4, −1, 2, 5, …}.',
    `Equivalence classes are defined only for an equivalence relation. On B = ${roster(REL02_B)}, let (a, b) ∈ N when a and b differ by at most 1. N is reflexive and symmetric but not transitive: (${nChain?.first.join(', ')}) and (${nChain?.second.join(', ')}) are in N but (${nChain?.missing.join(', ')}) is not. The sets of elements related to 1 and to 2 are ${fmtClass(REL02_N_NEAR(1))} and ${fmtClass(REL02_N_NEAR(2))}: they overlap without being equal, so they could not be the parts of a partition. Because N is not ${nFail.join(' or ')}, it has no equivalence classes.`,
  ],
  rep: ['The set drawn as one box divided into its equivalence classes', 'A relation diagram showing the chain that breaks transitivity'],
  representationFamilies: ['diagram:equivalence-classes' as never, 'diagram:relation' as never],
  visuals: [REL02_FIG_PART as unknown as Record<string, unknown>, REL02_FIG_N as unknown as Record<string, unknown>],
  we: [
    { id: 'rel02.we1', prompt: 'On Z, let (a, b) ∈ R when 3 divides a − b. Show that R is an equivalence relation.',
      steps: [
        ['Reflexive: for any integer a, a − a = 0 = 3 · 0, so (a, a) ∈ R.', 'Use an arbitrary integer.'],
        ['Symmetric: if 3 divides a − b, say a − b = 3k, then b − a = 3(−k), so 3 divides b − a.', 'The negative of a multiple of 3 is a multiple of 3.'],
        ['Transitive: if a − b = 3k and b − c = 3m, then a − c = (a − b) + (b − c) = 3(k + m).', 'Add the two differences; the middle element cancels.'],
      ],
      answer: 'R is reflexive, symmetric and transitive, so it is an equivalence relation.' },
    { id: 'rel02.we2', prompt: `Find the equivalence classes of M on A = ${roster(REL02_A)}, where (a, b) ∈ M when 3 divides a − b.`,
      steps: [
        [`[1]: the elements b with 3 dividing 1 − b, which are ${fmtClass(equivalenceClassOf(REL02_M, 1))}.`, 'Collect every element related to 1.'],
        [`2 is not in [1], so start a new class: [2] = ${fmtClass(equivalenceClassOf(REL02_M, 2))}.`, 'Pick an element not yet placed.'],
        [`3 is in neither, so [3] = ${fmtClass(equivalenceClassOf(REL02_M, 3))}.`, 'Continue until every element has been placed.'],
        ['Every element of A now lies in exactly one class.', 'The classes partition A.'],
      ],
      answer: `${mCls.length} classes: ${andList(mCls.map((k) => fmtClass(k.members)))}.` },
    { id: 'rel02.we3', prompt: `Is N on B = ${roster(REL02_B)}, where (a, b) ∈ N when |a − b| ≤ 1, an equivalence relation?`,
      steps: [
        ['Reflexive: |a − a| = 0 ≤ 1. Yes.', 'Every element is within 1 of itself.'],
        ['Symmetric: |b − a| = |a − b|. Yes.', 'Distance does not depend on order.'],
        [`Transitive: (${nChain?.first.join(', ')}) and (${nChain?.second.join(', ')}) are in N, but |${nChain?.missing[0]} − ${nChain?.missing[1]}| = 2, so (${nChain?.missing.join(', ')}) is not. No.`, 'One failing chain is enough.'],
      ],
      answer: 'No. N is reflexive and symmetric but not transitive, so it is not an equivalence relation and has no equivalence classes.' },
  ],
  g: [
    { id: 'rel02.g1', prompt: 'Which properties must a relation have to be an equivalence relation?', hint: 'There are three.', answer: 'Reflexive, symmetric and transitive.', why: 'All three are required; a relation missing any one of them is not an equivalence relation.' },
    { id: 'rel02.g2', prompt: 'In the partition diagram, which class contains 8?', hint: 'Divide 8 by 3 and look at the remainder.', answer: `${fmtClass(equivalenceClassOf(REL02_M, 8))}.`, why: '8 leaves remainder 2 on division by 3, so it is in [2].' },
  ],
  i: [
    { id: 'rel02.i1', prompt: 'With M as above, are [1] and [7] the same class?', answer: `${equivalenceClassOf(REL02_M, 1).join() === equivalenceClassOf(REL02_M, 7).join() ? 'Yes.' : 'No.'}`, why: '1 − 7 = −6 is divisible by 3, so 7 is related to 1 and the two classes are the same set.' },
    { id: 'rel02.i2', prompt: `On C = ${roster(REL02_C)}, let (a, b) ∈ E when a − b is even. Find the equivalence classes.`,
      answer: `${REL02_PAR_CLASSES.ok ? REL02_PAR_CLASSES.classes.map((k) => fmtClass(k.members)).join(' and ') : ''}.`, why: 'Numbers with the same parity differ by an even number; the odd ones form one class and the even ones the other.' },
    { id: 'rel02.i3', prompt: 'Can two different equivalence classes of the same relation share an element?', answer: 'No.', why: 'If c is in both [a] and [b], then a is related to c and c to b, so a is related to b and the classes are equal.' },
    { id: 'rel02.i4', prompt: 'On Z with (a, b) ∈ R when 3 divides a − b, describe the class of 0.', answer: 'The multiples of 3: {…, −6, −3, 0, 3, 6, …}.', why: 'b is related to 0 exactly when 3 divides 0 − b, that is when b is a multiple of 3.' },
  ],
  td: [
    { id: 'rel02.td1', prompt: 'Why does transitivity matter for the classes to form a partition?',
      reasoning: 'Without transitivity, the set of things related to a and the set of things related to b can overlap without being equal: in N on {1, 2, 3, 4}, 1 is related to {1, 2} and 2 to {1, 2, 3}. Transitivity, together with symmetry, rules this out: if some c is related to both a and b, then a is related to b, and then everything related to b is related to a and conversely, so the two sets coincide. That is why only an equivalence relation has classes.' },
  ],
  summary: 'An equivalence relation is reflexive, symmetric and transitive. Its class [a] is the set of elements related to a. The classes partition the set: none is empty, two are identical or disjoint, and together they contain every element. A relation that fails any of the three properties has no equivalence classes.',
  next: 'Next, functions: when does a function send different inputs to different outputs?',
  t: ['Verify that a relation is an equivalence relation and construct its classes as a partition.',
    ['Reflexive, symmetric and transitive relations'], ['"the class of a"', '"identical or disjoint"', '"together they cover the set"'],
    ['Insist on all three checks; students often stop after reflexive and symmetric.',
      'On an infinite set, ask for a class to be described by its rule, not listed.',
      'Use the near-relation N to show why classes need transitivity, rather than stating it.'],
    ['Ask for the class of a given element, then for a different name of the same class.'],
    ['Place elements one at a time into classes, starting a new class only when an element fits no existing one.'],
    ['How many equivalence relations are there on {1, 2, 3}? (Five, one for each partition.)']],
  objectives: [
    { unitId: 'C12-REL-02', objective: 'State that an equivalence relation is reflexive, symmetric and transitive at once', requirements: ['I.1#02.a'], explanationIdx: [0], workedExampleIds: ['rel02.we1'], checkIds: ['rel02.g1'] },
    { unitId: 'C12-REL-02', objective: 'Verify, or refute, that a relation is an equivalence relation', requirements: ['I.1#02.b'], explanationIdx: [1, 5], workedExampleIds: ['rel02.we1', 'rel02.we3'], checkIds: ['rel02.i1'] },
    { unitId: 'C12-REL-02', objective: 'Find and describe equivalence classes and explain why they partition the set', requirements: ['I.1#02.c'], explanationIdx: [2, 3, 4], workedExampleIds: ['rel02.we2'], checkIds: ['rel02.g2', 'rel02.i2', 'rel02.i3', 'rel02.i4'] },
  ],
  mistakes: [
    { id: 'rel02.m1', misconception: 'Treating every relation as an equivalence relation, or stopping after two of the three checks.', feedback: 'Check reflexive, symmetric and transitive; one failure means it is not an equivalence relation.' },
    { id: 'rel02.m2', misconception: 'Drawing classes that overlap.', feedback: 'Two classes of an equivalence relation are either the same set or share no element.' },
    { id: 'rel02.m3', misconception: 'Listing elements instead of describing the class on an infinite set.', feedback: 'Describe it by its rule, such as "the multiples of 3".' },
    { id: 'rel02.m4', misconception: 'Building "classes" for a relation that is not an equivalence relation.', feedback: 'Establish all three properties first; without them the sets of related elements need not form a partition.' },
  ],
} as unknown as PL);

/** Stage B artifacts of this batch, in catalogue order. */
export const C12_REL_STAGE_B: AuthoredSection[] = [rel01a, rel01b, rel02];

// ===========================================================================
// STAGE C — C12-REL-03, C12-REL-04, C12-REL-06 (NCERT §1.3, §1.4 fragment F2).
// ===========================================================================
const section13 = (title: string, page: number, ref: string): AuthoredSection['source'] => ({
  officialChapterId: CH01, officialSectionId: 'ncert_lemh1_s1_3', sectionNumber: '1.3',
  exactTitle: title, startPage: page, textbook: PART_I, inspectionDate: INSPECTED,
  sourceReference: `lemh101 ${ref}; class12-source/inspection/readings/ch01.json`,
});

// ---- Fig 1.2: the four maps, from the inventoried labels -------------------
export const X1 = set('X1', 'X₁', [1, 2, 3, 4]);
export const X2 = set('X2', 'X₂', ['a', 'b', 'c', 'd', 'e', 'f']);
export const X3 = set('X3', 'X₃', ['a', 'b', 'c']);
export const X4 = set('X4', 'X₄', ['a', 'b', 'c', 'd']);
export const FIG12_F1: Relation = relation('f1', 'f₁', X1, X2, [pair(1, 'a'), pair(2, 'b'), pair(3, 'd'), pair(4, 'c')]);
export const FIG12_F2: Relation = relation('f2', 'f₂', X1, X2, [pair(1, 'b'), pair(2, 'b'), pair(3, 'c'), pair(4, 'd')]);
export const FIG12_F3: Relation = relation('f3', 'f₃', X1, X3, [pair(1, 'a'), pair(2, 'a'), pair(3, 'b'), pair(4, 'c')]);
export const FIG12_F4: Relation = relation('f4', 'f₄', X1, X4, [pair(1, 'b'), pair(2, 'c'), pair(3, 'a'), pair(4, 'd')]);
const FIG12 = [FIG12_F1, FIG12_F2, FIG12_F3, FIG12_F4] as const;
const verdict = (f: Relation) => classifyFunction(f);
const inj = (f: Relation) => checkInjective(f);
const sur = (f: Relation) => checkSurjective(f);
const injWit = (f: Relation) => { const v = inj(f); return v.holds ? null : v.witness; };
const surMiss = (f: Relation) => { const v = sur(f); return v.holds ? [] : v.witness.missed; };
const mapList = (f: Relation) => distinctPairs(f).map((p) => `${p.coordinates[0]} → ${p.coordinates[1]}`).join(', ');
const fig12Alt = (f: Relation, extra: string) => `Arrow diagram of ${f.label} from ${f.source.label} = ${roster(f.source)} to ${f.target.label} = ${roster(f.target)}: ${mapList(f)}. ${extra}`;
const mapping = (id: string, f: Relation, show: FunctionMappingSpec['show'], caption: string, alt: string): FunctionMappingSpec =>
  ({ type: 'function_mapping', status: 'concept_specific', id, map: f, mode: 'function', show, caption, altText: alt });

// ---- real functions: values from the models; claims proved in the prose ----
export const REL03_LIN = affine(q(3), q(-5));                 // x ↦ 3x − 5 on R
export const REL03_SQ = named(polynomialFunction([1, 0, 0], 'x²'), 'g', 'g(x) = x²');
export const REL03_SGN = signumFunction();
export const REL03_FLOOR = greatestIntegerFunction();
export const REL03_FIG_SQ = buildFunctionGraph('rel03_fig_square', REL03_SQ, -3, 3,
  'Graph of g(x) = x² for x from −3 to 3: a U-shaped curve through the origin, symmetric about the vertical axis. No line is drawn on it; the curve passes through (−2, 4) and (2, 4), two points at the same height, so a horizontal line at height 4 would meet it twice.');
const sq = (x: number) => REL03_SQ.evaluate(x);
/** A number with a true minus sign (U+2212). */
const mm = (n: number | null) => String(n).replace('-', '\u2212');

export const REL03_FIG_F1 = mapping('rel03_fig_f1', FIG12_F1, ['one-one'], 'f₁: different elements of X₁ go to different elements of X₂.',
  fig12Alt(FIG12_F1, 'No two arrows meet at the same element, so f₁ is one-one.'));
export const REL03_FIG_F2 = mapping('rel03_fig_f2', FIG12_F2, ['one-one'], 'f₂: two arrows end at the same element.',
  fig12Alt(FIG12_F2, `The arrows from ${injWit(FIG12_F2)?.inputs.join(' and ')} both end at ${injWit(FIG12_F2)?.image}, drawn thicker, so f₂ is not one-one.`));
export const REL03_FIG_F3 = mapping('rel03_fig_f3', FIG12_F3, ['one-one'], 'f₃: two arrows end at the same element.',
  fig12Alt(FIG12_F3, `The arrows from ${injWit(FIG12_F3)?.inputs.join(' and ')} both end at ${injWit(FIG12_F3)?.image}, drawn thicker, so f₃ is not one-one.`));
export const REL03_FIG_F4 = mapping('rel03_fig_f4', FIG12_F4, ['one-one'], 'f₄: every element of X₁ has its own image.',
  fig12Alt(FIG12_F4, 'No two arrows meet at the same element, so f₄ is one-one.'));

const rel03 = pilotLesson({
  id: 'ncert_lemh1_s1_3_one_one_lesson',
  source: section13('Types of Functions', 7, 'pp7–11 (§1.3: the definition of one-one, Fig 1.2, Figs 1.3–1.4; Exercise 1.2, the signum function)'),
  units: ['C12-REL-03'],
  assume: ['A function f: X → Y assigns exactly one element of Y to every element of X', 'Domain, codomain and range (Class 11)'],
  notIntroduce: [['Onto and bijective functions', 'C12-REL-04 (§1.3)'], ['Inverse of a function', 'C12-REL-06 (§1.4)']],
  goal: 'You will decide whether a function is one-one on its stated domain: proving it from f(x₁) = f(x₂) ⇒ x₁ = x₂, or refuting it with two inputs that share an image.',
  checks: ['Name the domain, codomain and range of a function given by an arrow diagram.', 'Evaluate a function given by a rule, such as x² at x = −2.'],
  ifNot: 'Revisit functions, domain, codomain and range (Class 11).',
  vocab: [
    ['one-one (injective)', 'f: X → Y is one-one if different elements of X always have different images: f(x₁) = f(x₂) implies x₁ = x₂.'],
    ['many-one', 'A function that is not one-one: at least two different inputs share an image.'],
    ['codomain', 'The set Y named in f: X → Y, where the images are allowed to lie.'],
    ['range', 'The set of images actually reached, a subset of the codomain.'],
  ],
  expl: [
    'A function f: X → Y has a domain X, a codomain Y, and a range: the images it actually produces, which lie in Y but need not fill it. One-one is a question about the domain: do different inputs always produce different outputs?',
    'f is one-one (injective) if different elements of X never share an image: whenever x₁ ≠ x₂, f(x₁) ≠ f(x₂). The same statement turned round is the form used in proofs: if f(x₁) = f(x₂), then x₁ = x₂. A function that is not one-one is called many-one.',
    `On a finite domain, check every element: list the images and look for a repeat. In the four maps of Fig 1.2, f₁ (${mapList(FIG12_F1)}) is ${yes(verdict(FIG12_F1).injective, 'one-one', 'not one-one')}; f₂ sends ${injWit(FIG12_F2)?.inputs.join(' and ')} both to ${injWit(FIG12_F2)?.image}, so it is not one-one; f₃ sends ${injWit(FIG12_F3)?.inputs.join(' and ')} both to ${injWit(FIG12_F3)?.image}, so it is not one-one; f₄ is ${yes(verdict(FIG12_F4).injective, 'one-one', 'not one-one')}. One-one says nothing about the codomain: f₁ never reaches ${surMiss(FIG12_F1).join(' or ')}, and is still one-one.`,
    `For a real function on an infinite domain, prove it with the algebra. For f: R → R, f(x) = 3x − 5: suppose f(x₁) = f(x₂). Then 3x₁ − 5 = 3x₂ − 5, so 3x₁ = 3x₂ and x₁ = x₂. This covers every pair of real numbers at once${affineIsBijectionOfR(REL03_LIN) ? '' : ' [CHECK FAILED]'}.`,
    `Whether a function is one-one depends on its domain. g(x) = x² on R is not one-one: g(−2) = ${sq(-2)} = g(2), two different inputs with one image. On the domain N, or on [0, ∞), the same rule IS one-one: if x₁² = x₂², then (x₁ − x₂)(x₁ + x₂) = 0; with x₁, x₂ ≥ 0, the factor x₁ + x₂ is 0 only when both are 0, so in every case x₁ = x₂.`,
    `Checking a few values never proves one-one on an infinite domain. g(1) = ${sq(1)}, g(2) = ${sq(2)} and g(3) = ${sq(3)} are all different, yet g is not one-one on R, as g(−1) = g(1) shows. A proof must work for EVERY pair of inputs; a counterexample needs only one pair.`,
    'On a graph of a function from a subset of R to R, one-one means that no horizontal line meets the graph more than once: two meeting points at the same height y would be two inputs with the image y. This is the definition read off a picture, not a separate test, and a drawing shows only part of the domain, so the proof is still the algebra. On the graph of x² in this lesson, imagine the horizontal line y = 4: it meets the curve at x = −2 and at x = 2.',
    `Two functions met in Class 11 are not one-one. The signum function is sgn(x) = 1 for x > 0, 0 for x = 0 and ${mm(REL03_SGN.evaluate(-1))} for x < 0; sgn(1) = sgn(5) = ${REL03_SGN.evaluate(1)}. The greatest integer function sends 1.2 and 1.7 both to ${REL03_FLOOR.evaluate(1.2)}.`,
  ],
  rep: ['Fig 1.2: four arrow diagrams f₁–f₄ from X₁ to X₂, X₃ and X₄', 'The graph of x² with two points at the same height'],
  representationFamilies: ['diagram:function-mapping' as never, 'graph:function'],
  visuals: [REL03_FIG_F1, REL03_FIG_F2, REL03_FIG_F3, REL03_FIG_F4, REL03_FIG_SQ] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'rel03.we1', prompt: 'Decide which of the four maps of Fig 1.2 are one-one.',
      steps: [
        [`f₁: the images ${andList(FIG12_F1.pairs.map((p) => String(p.coordinates[1])))} are all different. One-one.`, 'Four inputs, four different images.'],
        [`f₂: 1 and 2 both go to b. Not one-one.`, 'One repeated image is enough.'],
        [`f₃: 1 and 2 both go to a. Not one-one.`, 'Again a shared image.'],
        [`f₄: the images ${andList(FIG12_F4.pairs.map((p) => String(p.coordinates[1])))} are all different. One-one.`, 'Every element of X₁ has an image of its own.'],
      ],
      answer: `${FIG12.filter((f) => verdict(f).injective).map((f) => f.label).join(' and ')} are one-one; ${FIG12.filter((f) => !verdict(f).injective).map((f) => f.label).join(' and ')} are not.` },
    { id: 'rel03.we2', prompt: 'Prove that f: R → R, f(x) = 3x − 5, is one-one.',
      steps: [
        ['Suppose f(x₁) = f(x₂) for real numbers x₁, x₂.', 'Start from equal images; this is the form of the definition used in proofs.'],
        ['Then 3x₁ − 5 = 3x₂ − 5.', 'Write out the rule for each input.'],
        ['Add 5 and divide by 3: x₁ = x₂.', 'Each step is reversible, and dividing by 3 is allowed because 3 ≠ 0.'],
      ],
      answer: 'Equal images force equal inputs, so f is one-one on R.' },
    { id: 'rel03.we3', prompt: 'Is g(x) = x² one-one on R? On N?',
      steps: [
        [`On R: g(−2) = ${sq(-2)} and g(2) = ${sq(2)}.`, 'Two different inputs with the same image are a counterexample.'],
        ['On N: if x₁² = x₂² then (x₁ − x₂)(x₁ + x₂) = 0, and x₁ + x₂ > 0 for natural numbers, so x₁ = x₂.', 'Negative inputs are no longer available.'],
      ],
      answer: 'Not one-one on R; one-one on N. The same rule gives different answers on different domains.' },
    { id: 'rel03.we4', prompt: 'A student computes g(1) = 1, g(2) = 4, g(3) = 9 for g(x) = x² on R and concludes that g is one-one. Explain the error.',
      steps: [
        ['Three different values show only that these three inputs have different images.', 'One-one is a claim about every pair of inputs.'],
        [`g(−1) = ${sq(-1)} = g(1).`, 'One pair with a shared image settles it.'],
      ],
      answer: 'Examples cannot prove one-one on an infinite domain; −1 and 1 share the image 1, so g is not one-one on R.' },
  ],
  g: [
    { id: 'rel03.g1', prompt: 'Complete the definition: f is one-one if f(x₁) = f(x₂) implies …', hint: 'What must be true of the inputs?', answer: 'x₁ = x₂.', why: 'Equal images may only come from equal inputs.' },
    { id: 'rel03.g2', prompt: 'In the diagram of f₂, which two elements of X₁ share an image?', hint: 'Find two arrows ending at the same point.', answer: `${injWit(FIG12_F2)?.inputs.join(' and ')}.`, why: `Both are sent to ${injWit(FIG12_F2)?.image}, which is why f₂ is not one-one.` },
  ],
  i: [
    { id: 'rel03.i1', prompt: 'Is h: R → R, h(x) = 7 − 2x, one-one?', answer: 'Yes.', why: 'If 7 − 2x₁ = 7 − 2x₂, then −2x₁ = −2x₂, so x₁ = x₂.' },
    { id: 'rel03.i2', prompt: 'Is the signum function one-one on R?', answer: 'No.', why: `sgn(1) = sgn(5) = ${REL03_SGN.evaluate(5)}: two different inputs, one image.` },
    { id: 'rel03.i3', prompt: 'Is g(x) = x² one-one on [0, ∞)?', answer: 'Yes.', why: 'For x₁, x₂ ≥ 0, x₁² = x₂² gives (x₁ − x₂)(x₁ + x₂) = 0, and x₁ + x₂ = 0 only when both are 0; in every case x₁ = x₂.' },
    { id: 'rel03.i4', prompt: 'Is the greatest integer function x ↦ [x] one-one on R?', answer: 'No.', why: `[1.2] = [1.7] = ${REL03_FLOOR.evaluate(1.7)}.` },
    { id: 'rel03.i5', prompt: 'f: {1, 2, 3} → {1, 2, 3, 4} sends n to n + 1. Is f one-one?', answer: 'Yes.', why: 'The images 2, 3 and 4 are all different; every element of the domain has been checked.' },
  ],
  td: [
    { id: 'rel03.td1', prompt: 'Why can the same rule be one-one on one domain and not on another?',
      reasoning: 'One-one compares images of inputs that belong to the domain. Shrinking the domain removes inputs, and with them possible collisions: x² sends −2 and 2 to 4, but on [0, ∞) the input −2 is gone, and no other collision remains. So "is x² one-one?" has no answer until the domain is stated; the domain is part of the function.' },
  ],
  summary: 'f: X → Y is one-one when f(x₁) = f(x₂) forces x₁ = x₂. On a finite domain, check every element for a repeated image. On an infinite domain, prove it with algebra for arbitrary inputs, or refute it with two inputs that share an image. Whether a function is one-one depends on its domain, and a few sample values never prove it.',
  next: 'The companion question is about the codomain: does the function reach every element of it? That is onto.',
  t: ['Define one-one, decide it on finite and real domains, and show that it depends on the domain.',
    ['Domain, codomain and range'], ['"equal images force equal inputs"', '"two inputs, one image"'],
    ['Use all four maps of Fig 1.2; they recur in the next lesson for onto.',
      'Expect "I tried some numbers" as a proof; ask what happens at the numbers not tried (x² at −1).',
      'Present the horizontal-line idea as the definition seen on a graph, not as a separate rule; a drawing shows only part of the domain.',
      'Define the signum function from its definition: its value for x < 0 is −1.'],
    ['Ask for the domain before asking whether a function is one-one.'],
    ['For finite maps, list the images in a row and look for a repeat.'],
    ['Find the largest domain containing 3 on which x² − 4x is one-one.']],
  objectives: [
    { unitId: 'C12-REL-03', objective: 'Define one-one (injective), distinguishing domain, codomain and range', requirements: ['I.1#03.a'], explanationIdx: [0, 1], workedExampleIds: ['rel03.we1'], checkIds: ['rel03.g1', 'rel03.g2'] },
    { unitId: 'C12-REL-03', objective: 'Decide one-one on a stated domain: prove it from f(x₁) = f(x₂) ⇒ x₁ = x₂, or refute it with two inputs', requirements: ['I.1#03.b'], explanationIdx: [2, 3, 5, 6, 7], workedExampleIds: ['rel03.we2', 'rel03.we4'], checkIds: ['rel03.i1', 'rel03.i2', 'rel03.i4', 'rel03.i5'] },
    { unitId: 'C12-REL-03', objective: 'Show that whether a function is one-one depends on its domain', requirements: ['I.1#03.b'], explanationIdx: [4], workedExampleIds: ['rel03.we3'], checkIds: ['rel03.i3'] },
  ],
  mistakes: [
    { id: 'rel03.m1', misconception: 'Concluding that a function is one-one from a few values.', feedback: 'Prove it for every pair of inputs with algebra; examples can only refute it.' },
    { id: 'rel03.m2', misconception: 'Ignoring the domain (x² on R versus on N).', feedback: 'State the domain first: removing inputs can remove collisions.' },
    { id: 'rel03.m3', misconception: 'Thinking a one-one function must reach every element of the codomain.', feedback: 'That is onto, a different property: f₁ is one-one but misses e and f.' },
    { id: 'rel03.m4', misconception: 'Reading the horizontal-line picture as a proof.', feedback: 'It illustrates the definition; a drawing shows only part of the domain, so prove it with the rule.' },
  ],
} as unknown as PL);

// ---- REL-04: onto and bijective -------------------------------------------
export const REL04_X = set('X', 'X', [1, 2, 3]);
export const REL04_Y = set('Y', 'Y', [2, 4, 6, 8]);
export const REL04_Y2 = set('Y2', 'Y′', [2, 4, 6]);
export const REL04_DOUBLE: Relation = relation('d', 'd', REL04_X, REL04_Y, [pair(1, 2), pair(2, 4), pair(3, 6)]);
export const REL04_DOUBLE_ONTO: Relation = withCodomain(REL04_DOUBLE, REL04_Y2);
export const REL04_LIN = affine(q(3), q(-5));
export const REL04_FIG_F1 = mapping('rel04_fig_f1', FIG12_F1, ['onto'], 'f₁: some elements of X₂ receive no arrow.',
  fig12Alt(FIG12_F1, `The elements ${andList(surMiss(FIG12_F1))} of X₂ receive no arrow and are circled with a dashed line, so f₁ is not onto.`));
export const REL04_FIG_F2 = mapping('rel04_fig_f2', FIG12_F2, ['one-one', 'onto'], 'f₂: neither one-one nor onto.',
  fig12Alt(FIG12_F2, `1 and 2 both go to b, and ${andList(surMiss(FIG12_F2))} receive no arrow, so f₂ is neither one-one nor onto.`));
export const REL04_FIG_F3 = mapping('rel04_fig_f3', FIG12_F3, ['one-one', 'onto'], 'f₃: onto but not one-one.',
  fig12Alt(FIG12_F3, 'Every element of X₃ receives an arrow, so f₃ is onto; 1 and 2 both go to a, so it is not one-one.'));
export const REL04_FIG_F4 = mapping('rel04_fig_f4', FIG12_F4, ['one-one', 'onto'], 'f₄: one-one and onto, so bijective.',
  fig12Alt(FIG12_F4, 'Every element of X₄ receives exactly one arrow, so f₄ is one-one and onto.'));
export const REL04_FIG_CODOMAINS = mapping('rel04_fig_codomain', REL04_DOUBLE, ['onto'], 'The same rule with the codomain Y = {2, 4, 6, 8}: 8 is never reached.',
  `Arrow diagram of d from X = ${roster(REL04_X)} to Y = ${roster(REL04_Y)}: ${mapList(REL04_DOUBLE)}. The element 8 receives no arrow and is circled with a dashed line, so d is not onto Y.`);

const rel04 = pilotLesson({
  id: 'ncert_lemh1_s1_3_onto_bijective_lesson',
  source: section13('Types of Functions', 7, 'pp7–11 (§1.3: the definitions of onto and bijective, Fig 1.2, Exercise 1.2)'),
  units: ['C12-REL-04'],
  prereq: ['ncert_lemh1_s1_3_one_one_lesson'],
  assume: ['One-one functions on a stated domain', 'Range and codomain (Class 11)'],
  notIntroduce: [['Inverse of a function', 'C12-REL-06 (§1.4)']],
  goal: 'You will decide whether a function is onto its stated codomain, and classify a function as bijective when it is both one-one and onto.',
  checks: ['Decide whether a function is one-one.', 'Solve y = 3x − 5 for x.'],
  ifNot: 'Work through the lesson on one-one functions first.',
  vocab: [
    ['onto (surjective)', 'f: X → Y is onto if every element of the codomain Y is the image of at least one element of X; equivalently, the range of f equals Y.'],
    ['bijective', 'Both one-one and onto: every element of Y is the image of exactly one element of X.'],
  ],
  expl: [
    'Onto is a question about the codomain: does f reach every element of Y? f: X → Y is onto (surjective) when every y in Y is the image of at least one x in X. Since the range is the set of images actually reached, onto means exactly that the range equals the codomain.',
    `The codomain is part of the function, so the same rule can be onto one set and not another. d sends 1, 2, 3 to 2, 4, 6. With codomain Y = ${roster(REL04_Y)} it is ${yes(sur(REL04_DOUBLE).holds, 'onto', 'not onto')}, because ${surMiss(REL04_DOUBLE).join(', ')} is never reached; with codomain Y′ = ${roster(REL04_Y2)} it is ${yes(sur(REL04_DOUBLE_ONTO).holds, 'onto', 'not onto')}. Never decide onto from the formula alone: first read the codomain.`,
    `On a finite codomain, check every element for an arrow arriving. In Fig 1.2, f₁ misses ${andList(surMiss(FIG12_F1))}; f₂ misses ${andList(surMiss(FIG12_F2))}; f₃ reaches all of X₃; f₄ reaches all of X₄.`,
    `To prove onto for a real function, take an arbitrary y in the codomain, solve y = f(x) for x, and check that this x lies in the domain. For f: R → R, f(x) = 3x − 5, the solution is x = (y + 5)/3, a real number for every real y, so f is onto${affineIsBijectionOfR(REL04_LIN) ? '' : ' [CHECK FAILED]'}. The last check matters: for f: N → N, f(n) = 2n, solving y = 2n gives n = y/2, which is not a natural number when y = 3, so 3 is never reached and f is not onto.`,
    'The codomain can change the verdict for real functions too. x² from R to R is not onto, because x² ≥ 0 and so −1 is never reached. The same rule from R to [0, ∞) IS onto: every y ≥ 0 is the image of x = √y.',
    'A function that is both one-one and onto is bijective: every element of the codomain is reached by exactly one element of the domain. The two properties are independent, so all four combinations occur: f₄ is both; f₁ is one-one but not onto; f₃ is onto but not one-one; f₂ is neither. Among real functions, 3x − 5 from R to R is both; 2n from N to N is one-one but not onto; x² from R to [0, ∞) is onto but not one-one; x² from R to R is neither.',
    `The signum function, sgn(x) = 1 for x > 0, 0 for x = 0 and ${mm(REL03_SGN.evaluate(-3))} for x < 0, is not onto R: its range is {−1, 0, 1}, so 1/2 is never reached. As a function from R to {−1, 0, 1} it is onto, but still not one-one.`,
  ],
  rep: ['Fig 1.2 again, now asking whether every element of each codomain receives an arrow', 'One rule drawn with two different codomains'],
  representationFamilies: ['diagram:function-mapping' as never],
  visuals: [REL04_FIG_F1, REL04_FIG_F2, REL04_FIG_F3, REL04_FIG_F4, REL04_FIG_CODOMAINS] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'rel04.we1', prompt: 'Classify each map of Fig 1.2 as one-one, onto, both or neither.',
      steps: [
        [`f₁: one-one, but ${andList(surMiss(FIG12_F1))} receive no arrow, so not onto.`, 'Check the codomain element by element.'],
        [`f₂: 1 and 2 share b, and ${andList(surMiss(FIG12_F2))} are missed: neither.`, 'Both properties fail.'],
        ['f₃: every element of X₃ is reached, but 1 and 2 share a: onto, not one-one.', 'Onto does not need different images.'],
        ['f₄: every element of X₄ is reached exactly once: both, so bijective.', 'The four elements of X₁ fill the four elements of X₄.'],
      ],
      answer: `Bijective: ${andList(FIG12.filter((f) => verdict(f).bijective).map((f) => f.label))}. One-one only: ${andList(FIG12.filter((f) => verdict(f).injective && !verdict(f).surjective).map((f) => f.label))}. Onto only: ${andList(FIG12.filter((f) => !verdict(f).injective && verdict(f).surjective).map((f) => f.label))}. Neither: ${andList(FIG12.filter((f) => !verdict(f).injective && !verdict(f).surjective).map((f) => f.label))}.` },
    { id: 'rel04.we2', prompt: 'Show that f: R → R, f(x) = 3x − 5, is bijective.',
      steps: [
        ['One-one: 3x₁ − 5 = 3x₂ − 5 gives x₁ = x₂.', 'As in the previous lesson.'],
        ['Onto: let y be any real number and solve y = 3x − 5: x = (y + 5)/3.', 'Start from an arbitrary element of the codomain.'],
        ['(y + 5)/3 is a real number, so it lies in the domain, and f((y + 5)/3) = y.', 'Always check that the solution is in the domain.'],
      ],
      answer: 'f is one-one and onto, so it is bijective.' },
    { id: 'rel04.we3', prompt: 'Is f: N → N, f(n) = 2n, onto?',
      steps: [
        ['Try to reach y = 3: 2n = 3 gives n = 3/2.', 'Solving is allowed, but the answer must be checked.'],
        ['3/2 is not a natural number, so no natural number is sent to 3.', 'The solution lies outside the domain.'],
      ],
      answer: 'No: 3 is never reached (f is one-one, though, so it is one-one but not onto).' },
    { id: 'rel04.we4', prompt: 'Is x² onto when the codomain is R? When it is [0, ∞)? (Domain R in both cases.)',
      steps: [
        ['Codomain R: x² ≥ 0 for every real x, so −1 is never reached.', 'One unreached element is enough.'],
        ['Codomain [0, ∞): for any y ≥ 0, x = √y is real and (√y)² = y.', 'Every element of this codomain is reached.'],
      ],
      answer: 'Not onto R, but onto [0, ∞): the codomain decides.' },
  ],
  g: [
    { id: 'rel04.g1', prompt: 'f: X → Y is onto when its range equals what?', hint: 'Which set is named after the arrow?', answer: 'The codomain Y.', why: 'Onto means every element of Y is reached, so the set of images is all of Y.' },
    { id: 'rel04.g2', prompt: 'In the diagram of f₁, which elements of X₂ receive no arrow?', hint: 'Look for the circled elements.', answer: `${andList(surMiss(FIG12_F1))}.`, why: 'No element of X₁ is sent to them, so f₁ is not onto.' },
  ],
  i: [
    { id: 'rel04.i1', prompt: 'Is the signum function onto R?', answer: 'No.', why: 'Its only values are −1, 0 and 1, so a number such as 1/2 is never reached.' },
    { id: 'rel04.i2', prompt: 'Is f: R → R, f(x) = 1 − 4x, bijective?', answer: 'Yes.', why: 'One-one: 1 − 4x₁ = 1 − 4x₂ gives x₁ = x₂. Onto: y = 1 − 4x gives x = (1 − y)/4, a real number for every real y.' },
    { id: 'rel04.i3', prompt: 'Give a function from {1, 2, 3} onto {a, b}. Can it be one-one?', answer: 'For example 1 → a, 2 → b, 3 → a. It cannot be one-one.', why: 'Three inputs and only two possible images force two inputs to share one.' },
    { id: 'rel04.i4', prompt: 'Is x² bijective from [0, ∞) to [0, ∞)?', answer: 'Yes.', why: 'It is one-one on [0, ∞) (previous lesson) and onto [0, ∞), since every y ≥ 0 is the image of √y.' },
  ],
  td: [
    { id: 'rel04.td1', prompt: 'For a finite set X with n elements, why is a function f: X → X one-one exactly when it is onto?',
      reasoning: 'If f is one-one, the n elements of X have n different images, all inside X, which has only n elements; so the images fill X and f is onto. If f is onto, all n elements of X are images of the n elements of X; if two inputs shared an image there would be at most n − 1 images, too few to cover X, so f is one-one. The argument uses finiteness: f(n) = 2n on N is one-one but not onto.' },
  ],
  summary: 'f: X → Y is onto when every element of the codomain Y is reached, so the range is Y; it is decided for the stated codomain. To prove onto, solve y = f(x) for arbitrary y and check that x is in the domain. Bijective means one-one and onto. The two properties are independent: all four combinations occur.',
  next: 'A bijection can be undone: the next lesson builds its inverse.',
  t: ['Decide onto for a stated codomain, prove it by solving within the domain, and classify bijections.',
    ['One-one functions'], ['"reached by at least one"', '"exactly one"', '"solve, then check the domain"'],
    ['Write the codomain on the board every time; most errors come from forgetting it.',
      'Show the four combinations with Fig 1.2 before any algebra.',
      'The signum function takes the value −1 for x < 0; use its definition.'],
    ['Ask for an element of the codomain that is not reached whenever a function is not onto.'],
    ['Draw the codomain as a column and tick each element as an arrow arrives.'],
    ['How many bijections are there from a set of 4 elements to itself? (24.)']],
  objectives: [
    { unitId: 'C12-REL-04', objective: 'Define onto relative to the declared codomain (range equals codomain)', requirements: ['I.1#04.a'], explanationIdx: [0, 1], workedExampleIds: ['rel04.we4'], checkIds: ['rel04.g1', 'rel04.g2'] },
    { unitId: 'C12-REL-04', objective: 'Decide onto for a stated codomain: solve y = f(x) and check the solution lies in the domain', requirements: ['I.1#04.b'], explanationIdx: [2, 3, 4, 6], workedExampleIds: ['rel04.we3'], checkIds: ['rel04.i1'] },
    { unitId: 'C12-REL-04', objective: 'Classify a function as bijective (one-one and onto), with all four combinations', requirements: ['I.1#04.c'], explanationIdx: [5], workedExampleIds: ['rel04.we1', 'rel04.we2'], checkIds: ['rel04.i2', 'rel04.i3', 'rel04.i4'] },
  ],
  mistakes: [
    { id: 'rel04.m1', misconception: 'Confusing the range with the codomain.', feedback: 'The codomain is declared; the range is what is reached. Onto means they are equal.' },
    { id: 'rel04.m2', misconception: 'Solving y = f(x) and forgetting to check that x lies in the domain.', feedback: 'For 2n on N, n = 3/2 solves the equation but is not in N, so 3 is not reached.' },
    { id: 'rel04.m3', misconception: 'Deciding onto from the formula without the codomain.', feedback: 'x² is onto [0, ∞) but not onto R: the same formula, two answers.' },
    { id: 'rel04.m4', misconception: 'Assuming one-one and onto go together.', feedback: 'They are independent: f₁ is one-one only, f₃ is onto only.' },
  ],
} as unknown as PL);

// ---- REL-06: invertible functions (required prerequisite) -----------------
export const REL06_INV = inverseOf(FIG12_F4, 'f₄⁻¹');
export const REL06_F4_INV: Relation | null = REL06_INV.ok ? REL06_INV.inverse : null;
export const REL06_IDS = REL06_F4_INV ? inverseIdentitiesHold(FIG12_F4, REL06_F4_INV) : { onX: false, onY: false };
export const REL06_F3_REVERSED = reverseRelation(FIG12_F3, 'f₃ reversed');
export const REL06_F3_INV = inverseOf(FIG12_F3);
export const REL06_F1_INV = inverseOf(FIG12_F1);
export const REL06_AFF = affine(q(4), q(3));                   // x ↦ 4x + 3
export const REL06_AFF_INV = affineInverse(REL06_AFF);          // y ↦ (y − 3)/4
export const REL06_AFF_IDS = REL06_AFF_INV
  ? { left: affineIsIdentity(affineCompose(REL06_AFF_INV, REL06_AFF)), right: affineIsIdentity(affineCompose(REL06_AFF, REL06_AFF_INV)) }
  : { left: false, right: false };
const at11 = REL06_AFF_INV ? affineApply(REL06_AFF_INV, q(11)) : q(0);
const f11 = affineApply(REL06_AFF, q(11));
const fr = (r: { num: number; den: number }) => (r.den === 1 ? String(r.num) : `${r.num}/${r.den}`);
const invPairs = REL06_F4_INV ? mapList(REL06_F4_INV) : '';

export const REL06_FIG_F4 = mapping('rel06_fig_f4', FIG12_F4, ['one-one', 'onto'], 'f₄ is a bijection: every element of X₄ is reached exactly once.',
  fig12Alt(FIG12_F4, 'Every element of X₄ receives exactly one arrow, so f₄ is a bijection.'));
export const REL06_FIG_F4INV = REL06_F4_INV ? mapping('rel06_fig_f4inv', REL06_F4_INV, ['one-one', 'onto'], 'f₄⁻¹ turns every arrow of f₄ round: it goes from X₄ back to X₁.',
  `Arrow diagram of f₄⁻¹ from X₄ = ${roster(X4)} to X₁ = ${roster(X1)}: ${invPairs}. Every arrow of f₄ is reversed, and the result is again a function, one-one and onto.`) : null;
export const REL06_FIG_F3REV: FunctionMappingSpec = { type: 'function_mapping', status: 'concept_specific', id: 'rel06_fig_f3rev', map: REL06_F3_REVERSED, mode: 'relation', show: [],
  caption: 'Turning the arrows of f₃ round does not give a function: a would need two images.',
  altText: `Arrow diagram of the reversed arrows of f₃, from X₃ = ${roster(X3)} to X₁ = ${roster(X1)}: ${mapList(REL06_F3_REVERSED)}. The element a has two arrows, to 1 and to 2, drawn thicker, so the reversed relation is not a function.` };
export const REL06_FIG_COMPOSE = REL06_F4_INV ? compositionDiagram('rel06_fig_compose', FIG12_F4, REL06_F4_INV, {
  showComposite: true, trace: 3,
  caption: 'f₄ followed by f₄⁻¹ returns every element of X₁ to itself: f₄⁻¹ ∘ f₄ is the identity on X₁.',
  altText: `Arrow diagram with three sets: X₁ = ${roster(X1)}, X₄ = ${roster(X4)}, and X₁ again. Arrows f₄ go from X₁ to X₄ (${mapList(FIG12_F4)}); arrows f₄⁻¹ go from X₄ back to X₁ (${invPairs}). The dashed composite arrow from the first X₁ to the last sends every element to itself. The path of 3 is emphasised: f₄ sends 3 to a and f₄⁻¹ sends a back to 3.`,
}) : null;

const rel06 = pilotLesson({
  id: 'ncert_lemh1_s1_4_f2_invertible_lesson',
  source: {
    officialChapterId: CH01, sourceKind: 'scope_fragment', scopeFragmentId: '1.4/F2',
    officialSectionId: 'ncert_lemh1_s1_4', sectionNumber: '1.4',
    exactTitle: 'Composition of Functions and Invertible Function', startPage: 12,
    textbook: PART_I, inspectionDate: INSPECTED,
    sourceReference: 'lemh101 p12 onwards (§1.4 fragment F2: Definition 9, invertible exactly when one-one and onto, with Example 17); class12-source/inspection/readings/ch01.json',
  },
  units: ['C12-REL-06'], role: 'REQUIRED_PREREQUISITE',
  prereq: ['ncert_lemh1_s1_3_onto_bijective_lesson', REL05_ARTIFACT_ID],
  assume: ['One-one, onto and bijective functions', 'Composition g ∘ f and where it is defined'],
  notIntroduce: [['Inverse trigonometric functions', 'Chapter 2 (§2.2), which builds on this lesson']],
  goal: 'You will explain why a function is invertible exactly when it is one-one and onto, find the inverse of a simple bijection, and check it with both compositions.',
  checks: ['Decide whether a function is bijective.', 'Compose two functions and say where the composite is defined.'],
  ifNot: 'Work through the lessons on onto and bijective functions and on composition first.',
  vocab: [
    ['invertible', 'f: X → Y is invertible if there is a function g: Y → X with g ∘ f = I_X and f ∘ g = I_Y.'],
    ['inverse function f⁻¹', 'That function g: it goes from Y back to X and undoes f. The −1 is a label, not a power.'],
    ['identity function I_X', 'The function on X that sends every element to itself.'],
  ],
  expl: [
    'An inverse undoes a function. f: X → Y is invertible when there is a function g: Y → X such that g(f(x)) = x for every x in X and f(g(y)) = y for every y in Y. In the language of composition: g ∘ f = I_X, the identity on X, and f ∘ g = I_Y, the identity on Y. Each identity lives on its own set. That g is written f⁻¹; it goes from the codomain of f back to its domain.',
    'f is invertible exactly when it is a bijection. If an inverse g exists, f is one-one: f(x₁) = f(x₂) gives x₁ = g(f(x₁)) = g(f(x₂)) = x₂. It is also onto: any y in Y equals f(g(y)). Conversely, if f is a bijection, every y in Y is the image of exactly one x in X, and sending y to that x defines f⁻¹.',
    `On finite sets, reverse every arrow. f₄ from Fig 1.2 is a bijection, and reversing its arrows gives f₄⁻¹: ${invPairs}, a function from X₄ to X₁. Composing back checks it: f₄⁻¹ ∘ f₄ is ${REL06_IDS.onX ? 'the identity on X₁' : '[CHECK FAILED]'}, and f₄ ∘ f₄⁻¹ is ${REL06_IDS.onY ? 'the identity on X₄' : '[CHECK FAILED]'}.`,
    `Reversing the arrows always gives a relation, the reverse relation, but it is a function only for a bijection. Reversing f₃ sends a to both 1 and 2, so it is not a function: f₃ is not one-one${REL06_F3_INV.ok ? '' : ''}. Reversing f₁ leaves ${andList(surMiss(FIG12_F1))} with no image: f₁ is not onto. Neither has an inverse.`,
    `For a real bijection, find the inverse by solving y = f(x) for x. f: R → R, f(x) = 4x + 3: y = 4x + 3 gives x = (y − 3)/4, so f⁻¹(y) = (y − 3)/4. Check both compositions: f⁻¹(f(x)) = ((4x + 3) − 3)/4 = x, and f(f⁻¹(y)) = 4 · (y − 3)/4 + 3 = y${REL06_AFF_IDS.left && REL06_AFF_IDS.right ? '' : ' [CHECK FAILED]'}. "Subtract 3, then divide by 4" undoes "multiply by 4, then add 3": each step is undone, in the reverse order. That procedure finds the RULE; the inverse function is f⁻¹ itself, with domain Y.`,
    `f⁻¹ is not 1/f. For f(x) = 4x + 3: f⁻¹(11) = ${fr(at11)}, because f(${fr(at11)}) = 11, while 1/f(11) = 1/${fr(f11)}. The superscript −1 names the inverse function; it is not an exponent.`,
    'A function that is not invertible can become invertible on a smaller domain. x² from R to [0, ∞) is onto but not one-one (−2 and 2 share 4), so it has no inverse. Restricted to the domain [0, ∞), it is a bijection from [0, ∞) to [0, ∞), with inverse y ↦ √y: for x ≥ 0, √(x²) = x, and for y ≥ 0, (√y)² = y. Restricted instead to (−∞, 0], it has the inverse y ↦ −√y, a different function. "The inverse of x²" has no meaning until the domain and codomain are fixed; for one fixed function, though, the inverse is unique.',
  ],
  rep: ['f₄ and its inverse as arrow diagrams, with the arrows turned round', 'The reversed arrows of f₃, which do not form a function', 'f₄ followed by f₄⁻¹ as a composition diagram returning to X₁'],
  representationFamilies: ['diagram:function-mapping' as never, 'diagram:composition' as never],
  visuals: [REL06_FIG_F4, REL06_FIG_F4INV, REL06_FIG_F3REV, REL06_FIG_COMPOSE].filter(Boolean) as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'rel06.we1', prompt: 'Find the inverse of f₄ from Fig 1.2 and check it.',
      steps: [
        ['f₄ is one-one and onto, so it is invertible.', 'Check bijectivity before building anything.'],
        [`Reverse every arrow: f₄⁻¹ sends ${invPairs}.`, 'Each element of X₄ came from exactly one element of X₁.'],
        ['Check: f₄ sends 3 to a and f₄⁻¹ sends a back to 3; the same holds for every element.', 'f₄⁻¹ ∘ f₄ = I on X₁, and f₄ ∘ f₄⁻¹ = I on X₄.'],
      ],
      answer: `f₄⁻¹: X₄ → X₁ sends ${invPairs}.` },
    { id: 'rel06.we2', prompt: 'Find the inverse of f: R → R, f(x) = 4x + 3, and verify both compositions.',
      steps: [
        ['f is a bijection of R: 4x₁ + 3 = 4x₂ + 3 gives x₁ = x₂, and each real y is reached by x = (y − 3)/4.', 'One-one and onto, so an inverse exists.'],
        ['Solve y = 4x + 3 for x: x = (y − 3)/4.', 'This gives the inverse rule.'],
        ['f⁻¹(f(x)) = ((4x + 3) − 3)/4 = x for every real x.', 'The identity on the domain of f.'],
        ['f(f⁻¹(y)) = 4 · (y − 3)/4 + 3 = y for every real y.', 'The identity on the codomain of f.'],
      ],
      answer: 'f⁻¹: R → R, f⁻¹(y) = (y − 3)/4.' },
    { id: 'rel06.we3', prompt: 'Why does f₃ from Fig 1.2 have no inverse?',
      steps: [
        ['f₃ sends 1 and 2 both to a, so it is not one-one.', 'An inverse would have to send a back to 1 and to 2.'],
        ['The reversed arrows give a two images, so they do not form a function.', 'A function needs exactly one image for each element.'],
      ],
      answer: 'f₃ is not one-one, so it is not a bijection and has no inverse.' },
    { id: 'rel06.we4', prompt: 'Make x² invertible by restricting its domain, and give the inverse.',
      steps: [
        ['On R, x² is not one-one: −2 and 2 share the image 4.', 'So no inverse exists there.'],
        ['On [0, ∞), x² is one-one, and onto [0, ∞).', 'A bijection from [0, ∞) to [0, ∞).'],
        ['Its inverse is y ↦ √y: √(x²) = x for x ≥ 0 and (√y)² = y for y ≥ 0.', 'Both compositions give the identity, each on its own set.'],
      ],
      answer: 'x² restricted to [0, ∞), with codomain [0, ∞), has the inverse y ↦ √y.' },
  ],
  g: [
    { id: 'rel06.g1', prompt: 'Which functions are invertible?', hint: 'Two properties are needed.', answer: 'Exactly the bijections: one-one and onto.', why: 'One-one lets each image be traced back to one input; onto ensures every element of the codomain has something to go back to.' },
    { id: 'rel06.g2', prompt: 'If f: X → Y is invertible, what are the domain and the codomain of f⁻¹?', hint: 'f⁻¹ goes backwards.', answer: 'Domain Y, codomain X.', why: 'f⁻¹ undoes f, so it starts where f ends and ends where f starts.' },
  ],
  i: [
    { id: 'rel06.i1', prompt: 'Find the inverse of f: R → R, f(x) = 5x − 2.', answer: 'f⁻¹(y) = (y + 2)/5.', why: 'Solving y = 5x − 2 gives x = (y + 2)/5; then f⁻¹(f(x)) = x and f(f⁻¹(y)) = y.' },
    { id: 'rel06.i2', prompt: 'For f(x) = 4x + 3, find f⁻¹(11) and 1/f(11).', answer: `${fr(at11)} and 1/${fr(f11)}.`, why: `f(${fr(at11)}) = 11, so f⁻¹(11) = ${fr(at11)}; f(11) = ${fr(f11)}, whose reciprocal is 1/${fr(f11)}. The inverse is not the reciprocal.` },
    { id: 'rel06.i3', prompt: 'Is f₁ from Fig 1.2 invertible?', answer: 'No.', why: `It is not onto: ${andList(surMiss(FIG12_F1))} in X₂ are never reached, so the reversed arrows give them no image.` },
    { id: 'rel06.i4', prompt: 'On the domain (−∞, 0] with codomain [0, ∞), what is the inverse of x²?', answer: 'y ↦ −√y.', why: 'For x ≤ 0, −√(x²) = x, and for y ≥ 0, (−√y)² = y. It differs from the inverse on [0, ∞) because the function differs.' },
  ],
  td: [
    { id: 'rel06.td1', prompt: 'Why must both compositions be checked, each on its own set?',
      reasoning: 'g ∘ f = I_X says that g undoes f on the domain X; it does not say that every element of Y is reached. For example, f: {1} → {a, b} with f(1) = a and g: {a, b} → {1} give g(f(1)) = 1, so g ∘ f = I_X, yet f(g(b)) = a ≠ b, so f ∘ g is not I_Y. f is not onto, and g is not its inverse. Only when both identities hold, I_X on X and I_Y on Y, is g the inverse of f.' },
  ],
  summary: 'f: X → Y is invertible exactly when it is a bijection. Its inverse f⁻¹: Y → X undoes it: f⁻¹ ∘ f = I_X and f ∘ f⁻¹ = I_Y, each on its own set. Find it by reversing the arrows, or by solving y = f(x) for x. f⁻¹ is not 1/f, and reversing a non-bijection gives a relation that is not a function. Restricting the domain can make a function invertible, and the inverse depends on that choice.',
  next: 'Inverse trigonometric functions, in the next chapter, are inverses of trigonometric functions on restricted domains.',
  t: ['Characterise invertible functions as bijections, find inverses, verify both compositions, and restrict domains to obtain inverses.',
    ['One-one, onto, bijective; composition'], ['"undo"', '"f inverse, not one over f"', '"both compositions, each on its own set"'],
    ['This is a required prerequisite for inverse trigonometric functions (§2.2); it is not summative content on its own.',
      'Say "f inverse", never "f to the minus one", until the reciprocal confusion is settled.',
      'Separate the method (reverse the steps) from the object (the function f⁻¹ with domain Y).',
      'Use the x² restriction to prepare for the restricted domains of Chapter 2.'],
    ['Ask for the domain and codomain of f⁻¹ every time an inverse is found.'],
    ['Trace one element there and back along the arrows.'],
    ['Show that the inverse of a bijection is itself a bijection, and that (f⁻¹)⁻¹ = f.']],
  objectives: [
    { unitId: 'C12-REL-06', objective: 'Explain that f is invertible exactly when it is one-one and onto', explanationIdx: [1, 3], workedExampleIds: ['rel06.we3'], checkIds: ['rel06.g1', 'rel06.i3'] },
    { unitId: 'C12-REL-06', objective: 'State the domain, codomain and notation of f⁻¹, distinguishing it from 1/f and from the reverse relation', explanationIdx: [0, 5], workedExampleIds: ['rel06.we1'], checkIds: ['rel06.g2', 'rel06.i2'] },
    { unitId: 'C12-REL-06', objective: 'Verify f⁻¹ ∘ f = I_X and f ∘ f⁻¹ = I_Y, each on its own set', explanationIdx: [2, 4], workedExampleIds: ['rel06.we2'], checkIds: ['rel06.i1'] },
    { unitId: 'C12-REL-06', objective: 'Find the inverse of a simple bijection, and make a function invertible by restricting its domain', explanationIdx: [4, 6], workedExampleIds: ['rel06.we4'], checkIds: ['rel06.i4'] },
  ],
  mistakes: [
    { id: 'rel06.m1', misconception: 'Reading f⁻¹ as 1/f.', feedback: 'f⁻¹(11) is the input that f sends to 11; 1/f(11) is the reciprocal of an output. They are different numbers.' },
    { id: 'rel06.m2', misconception: 'Building an inverse for a function that is not a bijection.', feedback: 'Check one-one and onto first; otherwise reversing the arrows gives a relation that is not a function.' },
    { id: 'rel06.m3', misconception: 'Checking only f⁻¹ ∘ f = I.', feedback: 'Both compositions are needed: I_X on the domain and I_Y on the codomain.' },
    { id: 'rel06.m4', misconception: 'Speaking of "the inverse of x²" without a domain.', feedback: 'Fix the domain and codomain first: [0, ∞) gives √y, while (−∞, 0] gives −√y.' },
  ],
} as unknown as PL);

/** Stage C artifacts of this batch. */
export const C12_REL_STAGE_C: AuthoredSection[] = [rel03, rel04, rel06];

// ===========================================================================
// Every typed mandatory check of the batch's units, with its evidence. A test
// reads the checks from the generated decomposition and verifies each one.
// ===========================================================================
export const C12_REL_SAFEGUARDS: AppliedSafeguard[] = [
  { unitId: 'C12-REL-01', type: 'ERRATUM', ref: 'ERR-03', artifactId: 'ncert_lemh1_s1_2_relation_types_lesson',
    appliedAs: 'TEXT', evidence: 'Do not reproduce the chapter preview',
    note: 'the lesson starts from the definition of a relation; no chapter-introduction preview is reproduced, and the teacher note says so' },
  { unitId: 'C12-REL-01', type: 'DOMAIN_RESTRICTION', ref: 'C12-REL-01', artifactId: 'ncert_lemh1_s1_2_relation_types_lesson',
    appliedAs: 'TEXT', evidence: 'every property is decided relative to that set',
    note: 'stated in the summary and enforced by the model, which refuses to classify a relation that is not on one set (NOT_ON_ONE_SET)' },
  { unitId: 'C12-REL-01', type: 'ARCHITECTURE_DEPENDENCY', ref: 'relation properties: reflexive, symmetric, transitive, equivalence classes', artifactId: 'ncert_lemh1_s1_2_relation_types_lesson',
    appliedAs: 'MODEL', evidence: 'relationsFunctions: checkReflexive, checkSymmetric, checkTransitive, classifyRelation, isEmptyRelation, isUniversalRelation',
    note: 'the Class 11 Relation model, extended with property predicates that return the counterexample' },
  { unitId: 'C12-REL-02', type: 'ARCHITECTURE_DEPENDENCY', ref: 'relation properties: reflexive, symmetric, transitive, equivalence classes', artifactId: 'ncert_lemh1_s1_2_equivalence_lesson',
    appliedAs: 'MODEL', evidence: 'relationsFunctions: equivalenceClasses, equivalenceClassOf, isPartitionOf',
    note: 'classes are refused unless the relation is an equivalence relation; the partition is checked from its definition' },
  // ---- Stage C ----
  ...(['ncert_lemh1_s1_3_one_one_lesson', 'ncert_lemh1_s1_3_onto_bijective_lesson'] as const).flatMap((art, k): AppliedSafeguard[] => {
    const u = k === 0 ? 'C12-REL-03' : 'C12-REL-04';
    return [
      { unitId: u, type: 'ERRATUM', ref: 'ERR-10', artifactId: art, appliedAs: 'TEXT', evidence: '−1 for x < 0',
        note: 'the signum function is defined from its definition, with the value −1 for x < 0 read from the model (signumFunction); the digital rendering is not reused and nothing is described as a printed error' },
      { unitId: u, type: 'UNRESOLVED_SOURCE_ELEMENT', ref: 'ERR-10', artifactId: art, appliedAs: 'TEXT', evidence: '−1 for x < 0',
        note: 'whether the physical book shows the minus cannot be determined from the digital file; the lesson does not depend on it, because the value is authored from the definition of signum' },
    ];
  }),
  { unitId: 'C12-REL-03', type: 'DOMAIN_RESTRICTION', ref: 'C12-REL-03', artifactId: 'ncert_lemh1_s1_3_one_one_lesson',
    appliedAs: 'TEXT', evidence: 'Whether a function is one-one depends on its domain',
    note: 'x² on R versus N or [0, ∞); the model decides one-one only on an explicit finite domain and refuses anything else' },
  { unitId: 'C12-REL-03', type: 'REQUIRED_REPRESENTATION', ref: 'Fig 1.2', artifactId: 'ncert_lemh1_s1_3_one_one_lesson',
    appliedAs: 'VISUAL', evidence: 'rel03_fig_f2',
    note: 'all four arrow diagrams f₁–f₄ with the inventoried labels (rel03_fig_f1 … rel03_fig_f4); the shared-image witness is computed by checkInjective' },
  { unitId: 'C12-REL-03', type: 'ARCHITECTURE_DEPENDENCY', ref: 'one-one / onto / bijective; inverse of a function', artifactId: 'ncert_lemh1_s1_3_one_one_lesson',
    appliedAs: 'MODEL', evidence: 'relationsFunctions: checkInjective, classifyFunction, affineIsBijectionOfR',
    note: 'finite one-one decided over every element; real claims are proofs in the prose, with exact affine algebra and exact counterexamples' },
  { unitId: 'C12-REL-04', type: 'DOMAIN_RESTRICTION', ref: 'C12-REL-04', artifactId: 'ncert_lemh1_s1_3_onto_bijective_lesson',
    appliedAs: 'TEXT', evidence: 'Never decide onto from the formula alone: first read the codomain',
    note: 'one rule shown with two codomains; the model decides onto against the declared target set (checkSurjective, withCodomain)' },
  { unitId: 'C12-REL-04', type: 'REQUIRED_REPRESENTATION', ref: 'Fig 1.2', artifactId: 'ncert_lemh1_s1_3_onto_bijective_lesson',
    appliedAs: 'VISUAL', evidence: 'rel04_fig_f3',
    note: 'all four arrow diagrams f₁–f₄ again (rel04_fig_f1 … rel04_fig_f4), now with the onto verdict and missed elements computed by checkSurjective' },
  { unitId: 'C12-REL-04', type: 'ARCHITECTURE_DEPENDENCY', ref: 'one-one / onto / bijective; inverse of a function', artifactId: 'ncert_lemh1_s1_3_onto_bijective_lesson',
    appliedAs: 'MODEL', evidence: 'relationsFunctions: checkSurjective, withCodomain, classifyFunction',
    note: 'onto is decided against the declared codomain, never inferred' },
  { unitId: 'C12-REL-06', type: 'DOMAIN_RESTRICTION', ref: 'C12-REL-06', artifactId: 'ncert_lemh1_s1_4_f2_invertible_lesson',
    appliedAs: 'TEXT', evidence: 'f is invertible exactly when it is a bijection',
    note: 'stated and enforced: inverseOf refuses a non-bijection with NOT_INJECTIVE or NOT_SURJECTIVE and a witness' },
  { unitId: 'C12-REL-06', type: 'ARCHITECTURE_DEPENDENCY', ref: 'one-one / onto / bijective; inverse of a function', artifactId: 'ncert_lemh1_s1_4_f2_invertible_lesson',
    appliedAs: 'MODEL', evidence: 'relationsFunctions: inverseOf, inverseIdentitiesHold, reverseRelation, affineInverse, composeFinite',
    note: 'the inverse is the reverse relation of a bijection; both identities are checked with the REL-05 composition model' },
];

// ===========================================================================
// Granularity decisions for this batch, each with measured evidence. They are
// teaching decisions, not artifact-count targets; C12-Q4 stays OPEN.
// ===========================================================================
const byUnit = (arts: AuthoredSection[], u: string) => arts.filter((a) => (a.canonicalUnitIds ?? []).includes(u));
const checksOf = (x: AuthoredSection) => x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length;
const summaryOf = (xs: AuthoredSection[]) => xs.map((x) => ({ id: x.contentArtifactId, explanation: x.explanation.length,
  workedExamples: x.workedExamples.length, checks: checksOf(x), visuals: x.visuals.length, objectives: (x.objectivesTaught ?? []).length,
  requirements: [...new Set((x.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []))].sort(),
  prerequisites: x.sequence.prerequisiteSectionIds }));

export const GRANULARITY_DECISIONS_C126: GranularityDecision[] = [
  {
    id: 'GD-C12-REL01', units: ['C12-REL-01'],
    question: 'REL-01 was flagged as a multi-artifact risk. Is it better taught in one artifact or in complementary artifacts?',
    decision: 'SPLIT_INTO_COMPLEMENTARY_ARTIFACTS',
    rationale: [
      'The unit asks for two different reasoning actions on two different representations. On a finite set each property is decided by checking every element, pair or chain, with the relation drawn as a diagram and every counterexample computed. On an infinite set given by a rule (Z, R, lines) nothing can be listed: a property is proved for arbitrary elements, or refuted with specific numbers checked in the rule.',
      'The second needs the first: the definitions, vacuous truth and the "relative to the stated set" restriction are taught once, in the finite artifact, and the rule-based artifact lists it as its prerequisite. No definition is taught twice.',
      'A single candidate would hold seven explanation paragraphs of finite checking followed by six of proof writing, with seven worked examples and over a dozen checks in one "Try it" stage; the finite checks and the proof checks would be interleaved with no division on screen (see measured.singleCandidate).',
      'Both artifacts map to C12-REL-01; the CBSE requirement for checking properties on given relations (I.1#01.d) is met by both, and the definitions (I.1#01.a–c) by the first. This is a teaching decision for this unit, not an artifact-count target; C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const a = byUnit(arts, 'C12-REL-01');
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOf(a)],
        ['singleCandidate', { explanation: a.reduce((n, x) => n + x.explanation.length, 0), workedExamples: a.reduce((n, x) => n + x.workedExamples.length, 0),
          checks: a.reduce((n, x) => n + checksOf(x), 0), objectives: a.reduce((n, x) => n + (x.objectivesTaught ?? []).length, 0) }],
        ['definitionsTaughtIn', a.filter((x) => (x.objectivesTaught ?? []).some((o) => ((o as { requirements?: string[] }).requirements ?? []).includes('I.1#01.a'))).map((x) => x.contentArtifactId)]];
    },
  },
  {
    id: 'GD-C12-REL02', units: ['C12-REL-02'],
    question: 'Does REL-02 (equivalence relations and classes) fit one artifact, and should it share one with REL-01?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: [
      'Its three requirements (definition, verification, classes) form one argument: the classes only exist once all three properties are established, and the lesson ends by showing why transitivity is what makes them a partition.',
      'It introduces a new mathematical object, the partition, with its own representation (the set divided into classes); the decomposition split it from REL-01 for this reason, and the authored content confirms it: no REL-01 artifact draws a partition.',
      'Sharing an artifact with REL-01 was not adopted: REL-01 is already two artifacts, and adding classes to either would put a new object at the end of a lesson about checking properties. C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const a = byUnit(arts, 'C12-REL-02');
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOf(a)],
        ['partitionDrawnBy', arts.filter((x) => (x.visuals as Array<{ type?: string }>).some((v) => v.type === 'equivalence_partition')).map((x) => x.contentArtifactId)]];
    },
  },
  {
    id: 'GD-C12-REL0304', units: ['C12-REL-03', 'C12-REL-04'],
    question: 'One-one (REL-03) and onto/bijective (REL-04) use the same diagrams (Fig 1.2). Should they share one artifact?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: [
      'Sharing was evaluated, because both units read the same four maps of Fig 1.2 and the same real functions. It was not adopted: the two units ask different questions of different sets. One-one compares images of DOMAIN elements (prove from f(x₁) = f(x₂), refute with two inputs); onto checks every element of the CODOMAIN (solve y = f(x), then check the solution lies in the domain). The decomposition split them for this reason, and CBSE lists them as separate requirements (I.1#03, I.1#04).',
      'REL-04 needs REL-03: bijective is defined as one-one AND onto, so the onto artifact lists the one-one artifact as its prerequisite and does not re-teach one-one; it re-uses Fig 1.2 with the onto question, which is the complementary reading of the same figure, not a duplicate objective.',
      'A shared artifact would put eight Fig 1.2 diagrams (each map asked two questions) and two proof methods in one "See it" and one "Try it" stage; progress could not show a student who can prove one-one but not yet onto.',
      'No multiple-unit-to-one-artifact implementation is manufactured to close C12-Q4; that direction remains untested in the product and C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const a = [...byUnit(arts, 'C12-REL-03'), ...byUnit(arts, 'C12-REL-04')];
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOf(a)],
        ['sharedCandidate', { explanation: a.reduce((n, x) => n + x.explanation.length, 0), workedExamples: a.reduce((n, x) => n + x.workedExamples.length, 0),
          checks: a.reduce((n, x) => n + checksOf(x), 0), visuals: a.reduce((n, x) => n + x.visuals.length, 0) }],
        ['onePerUnit', a.every((x) => (x.canonicalUnitIds ?? []).length === 1)]];
    },
  },
  {
    id: 'GD-C12-REL06', units: ['C12-REL-06'],
    question: 'Should REL-06 (invertible functions, a REQUIRED_PREREQUISITE outside summative scope) be its own artifact or a section of REL-04 or REL-05?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: [
      'It needs both REL-04 (bijective) and REL-05 (composition): an invertible function is a bijection whose inverse composes to the identities. Placing it inside either would make the other a hidden dependency; as its own artifact it lists both as prerequisites and sits after REL-05 in Chapter 1, where the textbook places §1.4 fragment F2.',
      'Its role differs from REL-03 and REL-04: it is a REQUIRED_PREREQUISITE for inverse trigonometric functions (§2.2), not summative content, and the catalogue marks it so. Folding it into a summative lesson would blur that status.',
      'It carries four objectives with their own explanations, worked examples and checks, a full lesson rather than a sidebar. C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const a = byUnit(arts, 'C12-REL-06');
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOf(a)],
        ['role', a.map((x) => (x as { canonicalRole?: string }).canonicalRole ?? null)]];
    },
  },
];

/** The pilot's safeguards and this batch's, for checks over every Class 12 artifact. */
export const CLASS12_SAFEGUARDS_APPLIED: AppliedSafeguard[] = [...SAFEGUARDS_APPLIED, ...C12_REL_SAFEGUARDS, ...C12_ITF_SAFEGUARDS, ...C12_MAT_SAFEGUARDS, ...C12_DET_SAFEGUARDS, ...C12_CTY_SAFEGUARDS, ...C12_CTY_B2_SAFEGUARDS];

// ===========================================================================
// Catalogue order for Chapter 1, and the full Class 12 authored set.
// ===========================================================================
export const C12_REL_SECTIONS: AuthoredSection[] = [...C12_REL_STAGE_B, ...C12_REL_STAGE_C];

export const CH01_ORDER: string[] = [
  'ncert_lemh1_s1_2_relation_types_lesson', 'ncert_lemh1_s1_2_relation_rules_lesson', 'ncert_lemh1_s1_2_equivalence_lesson',
  'ncert_lemh1_s1_3_one_one_lesson', 'ncert_lemh1_s1_3_onto_bijective_lesson',
  REL05_ARTIFACT_ID, 'ncert_lemh1_s1_4_f2_invertible_lesson',
];

/** Every authored Class 12 artifact (the c12.16 pilot and this batch), Chapter 1 in teaching order. */
export const CLASS12_AUTHORED_SECTIONS: AuthoredSection[] = (() => {
  // c12.20: Chapter 2 (inverse trigonometric functions) follows Chapter 1, in its own teaching order
  // c12.22: the Chapter 3 completion follows, and Chapter 3 is put in its own teaching order (the four
  // c12.16 pilot artifacts keep their relative order; MAT-05 to MAT-09 come after them)
  // c12.24: Chapter 4 (Determinants) follows, in its own teaching order
  // c12.26: the Chapter 5 calculus pilot (CTY-01 to CTY-03) follows Chapter 4, in its own teaching order
  // c12.28: the calculus batch 2 (CTY-04, CTY-09) follows CTY-03 in Chapter 5
  const all = [...C12_PILOT_SECTIONS, ...C12_REL_SECTIONS, ...CLASS12_INVERSE_TRIG_SECTIONS, ...CLASS12_MATRICES_SECTIONS, ...CLASS12_DETERMINANTS_SECTIONS, ...CLASS12_CONTINUITY_SECTIONS, ...CLASS12_CALCULUS_BATCH2_SECTIONS];
  const rank = (order: string[]) => (s: AuthoredSection) => { const i = order.indexOf(s.contentArtifactId); return i < 0 ? 1000 : i; };
  const ch1 = all.filter((s) => s.source.officialChapterId === CH01).sort((a, b) => rank(CH01_ORDER)(a) - rank(CH01_ORDER)(b));
  const ch2 = all.filter((s) => s.source.officialChapterId === CH02).sort((a, b) => rank(CH02_ORDER)(a) - rank(CH02_ORDER)(b));
  const ch3 = all.filter((s) => s.source.officialChapterId === CH03).sort((a, b) => rank(CH03_ORDER)(a) - rank(CH03_ORDER)(b));
  const ch4 = all.filter((s) => s.source.officialChapterId === CH04).sort((a, b) => rank(CH04_ORDER)(a) - rank(CH04_ORDER)(b));
  const ch5 = all.filter((s) => s.source.officialChapterId === CH05).sort((a, b) => rank([...CH05_ORDER, ...CH05_BATCH2_ORDER])(a) - rank([...CH05_ORDER, ...CH05_BATCH2_ORDER])(b));
  return [...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...all.filter((s) => ![CH01, CH02, CH03, CH04, CH05].includes(s.source.officialChapterId))];
})();
