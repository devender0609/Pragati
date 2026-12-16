// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — CLASS 12 AUTHORING PILOT LESSONS.
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT for exactly six
// canonical units: C12-REL-05, C12-MAT-01 … C12-MAT-04 and C12-VEC-01.
//
// RULES THESE LESSONS FOLLOW
//
//   * Every number, image, entry, composite and magnitude in a lesson is
//     DERIVED from a semantic model — finite and real composition from
//     `relationsFunctions` (the Class 11 model, reused), the exact matrix
//     model in `matrix`, and the vector extension of `coordinateSpace`.
//   * Prose, examples and checks are original. Sources are cited by section
//     and page; no textbook passage or example is reproduced.
//   * Each artifact names the canonical units it MATERIALLY teaches and,
//     objective by objective, which explanation paragraphs, worked examples
//     and student checks carry each objective.
//   * Every typed authoring safeguard from the hardened decomposition is
//     consumed (domain restrictions, required representations, ERR-13,
//     ERR-07, ERR-40); a test reads the safeguards from the generated
//     decomposition and checks each one here.
//   * Status is `authored_draft`. Nothing is reviewed or published.
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import { type L, makeLesson } from './class11Lesson';
import type { ExplicitSet } from './setTheory';
import {
  combine, compose, composeFinite, composeFiniteOnNaturalDomain, compositionDiagram, finiteFunctionsAgree, imageOf, pair,
  polynomialFunction, logarithmicFunction, relation, relationRange, type Relation, type RealFunction,
} from './relationsFunctions';
import { roster } from './setTheory';
import {
  type EntrySolution, type Matrix, add, evaluateSymbolic, matricesEqual, classify, compareMatrices, describeRows, diagonalEntries, entry, entryCount,
  formatEntry, formatOrder, identityMatrix, lin, matrix, matrixArray, matrixFromRule, negate, orderOf,
  ordersWithEntryCount, propertiesOf, q, row, scale, solveEntrywise, subtract, symbolicMatrix, tryAdd, zeroMatrix,
} from './matrix';
import {
  type Quantity, type Vector3D, ORIGIN_3D, formatMagnitude, magnitudeSquared, orderedTriple, p3, point3D,
  positionVector, positionVectorFigure,
} from './coordinateSpace';
import { formatRational, rational } from './coordinateGeometry';

export const INSPECTED = '2026-12-01';
export const PART_I = 'Mathematics, Textbook for Class XII, Part I (NCERT, Reprint 2026-27)';
export const PART_II = 'Mathematics, Textbook for Class XII, Part II (NCERT, Reprint 2026-27)';

export type Objective = { unitId: string; objective: string; requirements?: string[]; explanationIdx: number[]; workedExampleIds: string[]; checkIds: string[] };

/** A pilot lesson: the Class 11 lesson shape plus explicit unit mapping. */
export type PL = Omit<L, 'sec' | 'page' | 'title'> & {
  source: AuthoredSection['source'];
  units: string[];
  objectives: Objective[];
  mistakes: Array<{ id: string; misconception: string; feedback: string }>;
  role?: 'REQUIRED_PREREQUISITE';
  /** c12.28: an optional mastery check (see AuthoredSection.masteryCheck) */
  mastery?: Array<{ id: string; prompt: string; answer: string; why: string; objective: string }>;
};

/**
 * c12.17 — KEEP SHORT MATHEMATICAL EXPRESSIONS ON ONE LINE.
 *
 * The 390 px screenshots broke "3 × 4", "A + C" and "(0, −1, 2)" across
 * lines. In the pilot's student-visible prose, the spaces inside an order
 * (m × n), between single-letter matrix operands and inside a numeric tuple
 * become no-break spaces (U+00A0). Nothing else changes: the words, numbers
 * and the shared MathText renderer are untouched, and screen readers read a
 * no-break space as a space.
 */
const NBSP = '\u00a0';
export function keepMathTogether(t: string): string {
  return t
    .replace(/(\d) × (\d)/g, `$1${NBSP}×${NBSP}$2`)
    .replace(/\b([A-Z]) ([+−=]) (?=[A-Z(]|\d?[A-Z])/g, `$1${NBSP}$2${NBSP}`)
    .replace(/\(([−\d/., ]+)\)/g, (m) => m.replace(/, /g, `,${NBSP}`))
    // c12.17: short numeric set literals such as {1, 3} as well.
    .replace(/\{([−\d/., ]+)\}/g, (m) => m.replace(/, /g, `,${NBSP}`));
}
const VISIBLE_SKIP = new Set(['id', 'type', 'status', 'kind', 'contentArtifactId', 'source', 'sequence', 'canonicalUnitIds',
  'objectivesTaught', 'visuals', 'visualsById', 'misconceptionIds', 'reviewStatus', 'canonicalRole', 'studentFeedback', 'visualRef']);
function keepTogetherDeep<T>(o: T, key = ''): T {
  if (VISIBLE_SKIP.has(key)) return o;
  if (typeof o === 'string') return keepMathTogether(o) as unknown as T;
  if (Array.isArray(o)) return o.map((v) => keepTogetherDeep(v, key)) as unknown as T;
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, keepTogetherDeep(v, k)])) as T;
  return o;
}

/** c12.18: exported so the Relations-and-Functions batch builds its lessons the same way. */
export function pilotLesson(p: PL): AuthoredSection {
  return keepTogetherDeep(pilotLessonRaw(p));
}

function pilotLessonRaw(p: PL): AuthoredSection {
  const base = makeLesson(
    { ...(p as unknown as L), sec: p.source.sectionNumber, title: p.source.exactTitle, page: p.source.startPage },
    () => p.source,
  );
  return {
    ...base,
    source: p.source,
    canonicalUnitIds: p.units,
    objectivesTaught: p.objectives,
    misconceptionGuidance: p.mistakes,
    studentFeedback: 'reveal_on_request',
    ...(p.role ? { canonicalRole: p.role } : {}),
    ...(p.mastery ? { masteryCheck: p.mastery.map((m) => ({ id: m.id, prompt: m.prompt, answer: m.answer, rationale: m.why, objective: m.objective })) } : {}),
  };
}

const set = (id: string, label: string, members: (string | number)[]): ExplicitSet =>
  ({ kind: 'explicit', id, label, members });

/** A real function with the name the lesson uses for it. */
const named = (f: RealFunction, name: string, rule: string): RealFunction => ({ ...f, name, rule });
const val = (y: number | null): string => (y === null ? 'no value' : String(Number(y.toFixed(6))));

// ===========================================================================
// STAGE A — C12-REL-05: composition of functions (NCERT §1.4, fragment F1).
// A REQUIRED_PREREQUISITE, NOT_SUMMATIVE_SCOPE unit: it is needed by
// invertible functions (§1.4 F2) and by the chain rule (§5.2), and it is
// taught here, in the chapter the textbook places it in.
// ===========================================================================

export const REL05_CHAPTER_ID = 'ncert_lemh1_ch01';

// The finite functions behind the arrow diagram (the relationship of Fig 1.5).
export const REL05_A = set('A', 'A', [1, 2, 3]);
export const REL05_B = set('B', 'B', [2, 4, 6]);
export const REL05_C = set('C', 'C', [5, 9, 13]);
/** f doubles. */
export const REL05_F: Relation = relation('f', 'f', REL05_A, REL05_B, [pair(1, 2), pair(2, 4), pair(3, 6)]);
/** g doubles and adds one. */
export const REL05_G: Relation = relation('g', 'g', REL05_B, REL05_C, [pair(2, 5), pair(4, 9), pair(6, 13)]);
export const REL05_GOF = composeFinite(REL05_G, REL05_F);
/** f ∘ g would need g's images 5, 9, 13 to lie in A = {1, 2, 3}. They do not. */
export const REL05_FOG = composeFinite(REL05_F, REL05_G);

// A map whose range escapes the domain of g: composition is refused.
export const REL05_B_WIDE = set('B2', 'B', [2, 4, 6, 8]);
export const REL05_H: Relation = relation('h', 'h', REL05_A, REL05_B_WIDE, [pair(1, 2), pair(2, 8), pair(3, 6)]);
export const REL05_GOH = composeFinite(REL05_G, REL05_H);
/** c12.17 — g ∘ h IS defined on the elements whose image lies in the domain of g. */
export const REL05_GOH_NATURAL = composeFiniteOnNaturalDomain(REL05_G, REL05_H);
const gohNat = REL05_GOH_NATURAL.ok && REL05_GOH_NATURAL.composite ? REL05_GOH_NATURAL : null;
const natDomain = gohNat ? `{${gohNat.domain.join(', ')}}` : '';
const natPairs = gohNat ? gohNat.composite!.pairs.map((t) => `${t.coordinates[0]} to ${t.coordinates[1]}`).join(' and ') : '';

// Two functions on one set where BOTH orders exist and still differ.
export const REL05_S = set('S', 'S', [1, 2, 3]);
export const REL05_P: Relation = relation('p', 'p', REL05_S, REL05_S, [pair(1, 2), pair(2, 3), pair(3, 1)]);
export const REL05_R: Relation = relation('r', 'r', REL05_S, REL05_S, [pair(1, 1), pair(2, 1), pair(3, 3)]);
export const REL05_POR = composeFinite(REL05_P, REL05_R, 'p ∘ r');
export const REL05_ROP = composeFinite(REL05_R, REL05_P, 'r ∘ p');

// Real functions: order, and composition versus multiplication.
export const REL05_U = named(polynomialFunction([1, 2], 'u(x) = x + 2'), 'u', 'u(x) = x + 2');
export const REL05_V = named(polynomialFunction([1, 0, 0], 'v(x) = x²'), 'v', 'v(x) = x²');
export const REL05_VOU = compose(REL05_V, REL05_U);
export const REL05_UOV = compose(REL05_U, REL05_V);
export const REL05_UV_PRODUCT = combine('product', REL05_U, REL05_V);
// A domain restriction inherited through the inner function.
export const REL05_W = named(polynomialFunction([1, -3], 'w(x) = x − 3'), 'w', 'w(x) = x − 3');
export const REL05_LOG = named(logarithmicFunction(), 'log', 'log x');
export const REL05_LOGOW = compose(REL05_LOG, REL05_W);

const gofPairs = REL05_GOF.ok ? REL05_GOF.composite.pairs : [];
const listPairs = (r: Relation) => r.pairs.map((t) => `${t.coordinates[0]} → ${t.coordinates[1]}`).join(', ');
const porOk = REL05_POR.ok && REL05_ROP.ok;
const por = REL05_POR.ok ? REL05_POR.composite : null;
const rop = REL05_ROP.ok ? REL05_ROP.composite : null;

export const REL05_FIG = compositionDiagram('rel05_fig_compose', REL05_F, REL05_G, {
  showComposite: true, trace: 2,
  caption: 'f takes each element of A into B, g takes B into C, and g ∘ f goes straight from A to C.',
  altText: `Arrow diagram with three sets. A = ${roster(REL05_A)}, B = ${roster(REL05_B)}, C = ${roster(REL05_C)}. Arrows labelled f go from A to B: ${listPairs(REL05_F)}. Arrows labelled g go from B to C: ${listPairs(REL05_G)}. A dashed arrow labelled g ∘ f goes from the set A straight to the set C; g ∘ f sends ${gofPairs.map((t) => `${t.coordinates[0]} → ${t.coordinates[1]}`).join(', ')}. The path of 2 is emphasised: f sends 2 to 4 and g sends 4 to 9.`,
});

export const REL05_FIG_FAIL = compositionDiagram('rel05_fig_fail', REL05_H, REL05_G, {
  showComposite: false, trace: 2,
  // c12.18: captions are not passed through keepTogetherDeep, so the set is kept on one line here
  caption: keepMathTogether(`h sends 2 to 8, but 8 is not in the domain of g, so g ∘ h has no value at 2: it is not defined on the whole of A, only on ${natDomain}.`),
  altText: `Arrow diagram. A = ${roster(REL05_A)}. Arrows labelled h go from A: ${listPairs(REL05_H)}. The domain of g is ${roster(REL05_B)}; the image 8 lies outside it and is marked as not in the domain of g. Arrows labelled g go from ${roster(REL05_B)} to ${roster(REL05_C)}. No composite arrows are drawn, because g ∘ h is not defined on the whole of A; it is defined only on ${natDomain}.`,
});

export const REL05_ARTIFACT_ID = 'ncert_lemh1_s1_4_f1_composition_lesson';
const rel05 = pilotLesson({
  id: 'ncert_lemh1_s1_4_f1_composition_lesson',
  source: {
    officialChapterId: REL05_CHAPTER_ID, sourceKind: 'scope_fragment', scopeFragmentId: '1.4/F1',
    officialSectionId: 'ncert_lemh1_s1_4', sectionNumber: '1.4',
    exactTitle: 'Composition of Functions and Invertible Function', startPage: 12,
    textbook: PART_I, sourceReference: 'lemh101 p12 (Definition 8, Fig 1.5, Examples 15–16); class12-source/inspection/readings/ch01.json',
    inspectionDate: INSPECTED,
  },
  units: ['C12-REL-05'], role: 'REQUIRED_PREREQUISITE',
  assume: ['A function assigns exactly one image to every element of its domain', 'Domain, codomain and range'],
  notIntroduce: [['Invertible functions and inverses', 'C12-REL-06 (§1.4, fragment F2)'], ['The chain rule', 'C12-CTY-04 (§5.3)']],
  goal: 'You will compose two functions, decide when the composite exists, and see why the order of composing matters.',
  checks: ['Find the image of an element under a function given by a rule or an arrow diagram.', 'State the domain and the range of a function.'],
  ifNot: 'Revisit functions and their domains; composing needs both.',
  vocab: [
    ['composite function', 'g ∘ f, read "g composed with f" or "g after f": the function sending x to g(f(x)).'],
    ['inner function', 'In g ∘ f, the function f, which acts first.'],
    ['outer function', 'In g ∘ f, the function g, which acts on the output of f.'],
  ],
  expl: [
    'Two functions can be chained: first apply one, then apply the other to its output. The result is a single new function, the composite.',
    `For f from A to B and g from B to C, the composite g ∘ f sends each x in A to g(f(x)), so it goes from A to C. With A = ${roster(REL05_A)}, f doubling and g doubling-and-adding-one, the element 2 goes to f(2) = ${imageOf(REL05_F, 2)} and then to g(${imageOf(REL05_F, 2)}) = ${imageOf(REL05_G, imageOf(REL05_F, 2)!)}. In all, g ∘ f sends ${gofPairs.map((t) => `${t.coordinates[0]} to ${t.coordinates[1]}`).join(', ')}.`,
    'Read the symbol from the right. In g ∘ f the function written second, f, acts first; g then acts on what f produced. The textbook prints the symbol as the letters "gof"; it means exactly g ∘ f.',
    `g ∘ f is defined on the whole domain of f exactly when every output of f can be fed to g: the range of f must lie inside the domain of g. When the codomain of f is the domain of g, as for f: A → B and g: B → C, this holds automatically. If f sends an element outside the domain of g, then g(f(x)) has no value at that element. For example, h: A → ${roster(REL05_B_WIDE)} sends 2 to 8, and 8 is not in the domain ${roster(REL05_B)} of g, so ${REL05_GOH.ok ? 'g ∘ h is defined on all of A' : 'g ∘ h is not defined on the whole of A'}. It is still a function on the smaller set ${natDomain}, where every image does lie in the domain of g: there it sends ${natPairs}. A composite is always defined exactly on the elements whose image the outer function accepts.`,
    `Order matters. Reversing it can destroy the composite altogether: f ∘ g would need g's outputs ${roster(relationRange(REL05_G))} to lie in A = ${roster(REL05_A)}, and they do not, so ${REL05_FOG.ok ? 'f ∘ g exists' : 'f ∘ g does not exist'}. Even when both orders exist they usually differ: for u(x) = x + 2 and v(x) = x², (v ∘ u)(1) = v(3) = ${val(REL05_VOU.evaluate(1))} but (u ∘ v)(1) = u(1) = ${val(REL05_UOV.evaluate(1))}.`,
    `Composition is not multiplication. The product u · v multiplies the two values at the same x, giving (1 + 2) × 1² = ${val(REL05_UV_PRODUCT.evaluate(1))} at x = 1, while v ∘ u feeds one function's value into the other, giving ${val(REL05_VOU.evaluate(1))}. They are different functions.`,
    `With real functions the same condition appears as a domain restriction. log(x − 3) is log ∘ w with w(x) = x − 3; the logarithm needs a positive input, so the composite is defined only where x − 3 > 0, that is for x > 3. At x = 5 it has the value log 2, while at x = 2 it has ${val(REL05_LOGOW.evaluate(2))}.`,
  ],
  rep: ['An arrow diagram of three sets: arrows f from A to B, arrows g from B to C, and dashed arrows g ∘ f straight from A to C'],
  representationFamilies: ['diagram:composition' as never],
  visuals: [REL05_FIG as unknown as Record<string, unknown>, REL05_FIG_FAIL as unknown as Record<string, unknown>],
  we: [
    { id: 'rel05.we1', prompt: `With A = ${roster(REL05_A)}, f: A → B given by ${listPairs(REL05_F)} and g: B → C given by ${listPairs(REL05_G)}, find g ∘ f.`,
      steps: [
        ['Check that g ∘ f exists: the outputs of f are 2, 4 and 6, and all of them lie in the domain of g.', 'The composite needs every f(x) to be an input g accepts.'],
        [`Follow each element: ${gofPairs.map((t) => `${t.coordinates[0]} → ${imageOf(REL05_F, t.coordinates[0])} → ${t.coordinates[1]}`).join('; ')}.`, 'Apply f first, then g to the result.'],
        ['So g ∘ f goes from A to C.', 'It starts where f starts and ends where g ends.'],
      ],
      answer: `g ∘ f sends ${gofPairs.map((t) => `${t.coordinates[0]} → ${t.coordinates[1]}`).join(', ')}.` },
    { id: 'rel05.we2', prompt: `Is g ∘ h defined on A when h sends ${listPairs(REL05_H)} and g is defined only on ${roster(REL05_B)}?`,
      steps: [
        ['List the outputs of h: 2, 8 and 6.', 'The test is about the range of the inner function.'],
        ['8 is not in the domain of g.', 'g has no rule for 8, so g(h(2)) = g(8) has no value.'],
        ['So g ∘ h is not defined on the whole of A.', 'One escaping output is enough: a function on A must give a value at every element of A.'],
        [`Restrict to the elements whose image g accepts: ${natDomain}. There g ∘ h sends ${natPairs}.`, 'The composite is still a function, on a smaller domain; say which domain.'],
      ],
      answer: `Not on the whole of A, because h(2) = 8 lies outside the domain of g. On ${natDomain} it is defined: it sends ${natPairs}.` },
    { id: 'rel05.we3', prompt: 'For u(x) = x + 2 and v(x) = x², compare (v ∘ u)(x) and (u ∘ v)(x).',
      steps: [
        ['v ∘ u: add 2 first, then square, giving (x + 2)².', 'The inner function u acts first.'],
        ['u ∘ v: square first, then add 2, giving x² + 2.', 'Now v is the inner function.'],
        [`At x = 1 these give ${val(REL05_VOU.evaluate(1))} and ${val(REL05_UOV.evaluate(1))}.`, 'One argument where they differ is enough to show the functions are different.'],
      ],
      answer: '(v ∘ u)(x) = (x + 2)² and (u ∘ v)(x) = x² + 2, which are different functions.' },
    { id: 'rel05.we4', prompt: 'A student says (v ∘ u)(1) = u(1) × v(1). What has gone wrong?',
      steps: [
        [`u(1) × v(1) = 3 × 1 = ${val(REL05_UV_PRODUCT.evaluate(1))}, the value of the PRODUCT u · v.`, 'A product evaluates both functions at the same input and multiplies.'],
        [`(v ∘ u)(1) = v(u(1)) = v(3) = ${val(REL05_VOU.evaluate(1))}.`, 'A composite feeds the output of u into v.'],
      ],
      answer: `The student multiplied instead of composing; the composite value is ${val(REL05_VOU.evaluate(1))}.` },
  ],
  g: [
    { id: 'rel05.g1', prompt: 'In g ∘ f, which function acts first?', hint: 'Read g(f(x)) from the inside.', answer: 'f.', why: 'f(x) has to be found before g can be applied to it, even though f is written second.' },
    { id: 'rel05.g2', prompt: `Using the diagram, find (g ∘ f)(3).`, hint: 'Follow 3 along f, then along g.', answer: `${REL05_GOF.ok ? imageOf(REL05_GOF.composite, 3) : ''}.`, why: `f(3) = ${imageOf(REL05_F, 3)} and g(${imageOf(REL05_F, 3)}) = ${imageOf(REL05_G, 6)}.` },
    { id: 'rel05.g3', prompt: 'What must be true of the range of f for g ∘ f to be defined on the whole domain of f?', hint: 'Every output of f becomes an input of g.', answer: 'The range of f must lie inside the domain of g.', why: 'If some f(x) is outside the domain of g, then g(f(x)) has no value at that x.' },
  ],
  i: [
    { id: 'rel05.i1', prompt: `On S = ${roster(REL05_S)}, p sends ${listPairs(REL05_P)} and r sends ${listPairs(REL05_R)}. Find p ∘ r and r ∘ p.`,
      answer: porOk ? `p ∘ r sends ${listPairs(por!)}; r ∘ p sends ${listPairs(rop!)}.` : '',
      why: `Both composites exist because every function here maps S into S, but they ${porOk && !finiteFunctionsAgree(por!, rop!) ? 'differ' : 'agree'}: order matters even when both orders are defined.` },
    { id: 'rel05.i2', prompt: 'For u(x) = x + 2 and v(x) = x², find (v ∘ u)(−2) and (u ∘ v)(−2).', answer: `${val(REL05_VOU.evaluate(-2))} and ${val(REL05_UOV.evaluate(-2))}.`, why: 'v(u(−2)) = v(0) = 0, while u(v(−2)) = u(4) = 6.' },
    { id: 'rel05.i3', prompt: 'For which real x is log(x − 3) defined?', answer: 'For x > 3.', why: 'The inner value x − 3 must lie in the domain of the logarithm, which is the positive reals.' },
    { id: 'rel05.i5', prompt: `On which subset of A = ${roster(REL05_A)} is g ∘ h defined, for h sending ${listPairs(REL05_H)} and g defined on ${roster(REL05_B)}?`, answer: `${natDomain}.`,
      why: `h(1) = 2 and h(3) = 6 lie in the domain of g, but h(2) = 8 does not, so g ∘ h is defined on ${natDomain} and nowhere else in A.` },
    { id: 'rel05.i4', prompt: 'Is (v ∘ u)(x) the same as u(x) · v(x) for u(x) = x + 2 and v(x) = x²?', answer: 'No.', why: `At x = 1 the composite gives ${val(REL05_VOU.evaluate(1))} but the product gives ${val(REL05_UV_PRODUCT.evaluate(1))}.` },
  ],
  td: [
    { id: 'rel05.td1', prompt: 'g ∘ f can exist while f ∘ g does not. What does that tell you about composition?',
      reasoning: 'Composition is an operation on functions in which order is part of the meaning. g ∘ f only needs the outputs of f to be acceptable inputs for g; f ∘ g needs the opposite. Those are different conditions, so one can hold without the other, and even when both hold the two composites usually send elements to different places. That is why the symbol must always be read from the inside out.' },
  ],
  summary: 'g ∘ f sends x to g(f(x)): f acts first. It is defined on the whole domain of f when every output of f lies in the domain of g; otherwise only on the elements whose output does. Changing the order usually changes the function or destroys it, and a composite is not the product of the two functions.',
  next: 'Composition is the tool needed next: an invertible function is one that a second function can undo by composing.',
  t: ['Compose two functions, test whether the composite exists from the range of the inner function, and show that order matters.',
    ['Functions with domains (Class 11)'], ['"g after f" when reading g ∘ f', '"the outputs of f must be inputs of g"'],
    ['This is a required prerequisite (for invertible functions in §1.4 and for the chain rule in Chapter 5), not summative content on its own.', 'The textbook prints the composite as "gof"; say aloud that the letter o is the composition sign, not a variable.', 'Insist that every composition starts with the existence check.'],
    ['Ask which function acts first in g ∘ f.', 'Ask for one element where g ∘ f fails to exist.'],
    ['Trace one element along the arrows with a finger before writing anything.'],
    ['Find two functions on {1, 2, 3} that DO commute, and explain why that is unusual.']],
  objectives: [
    { unitId: 'C12-REL-05', objective: 'Form g ∘ f (order of composition)', explanationIdx: [0, 1, 2], workedExampleIds: ['rel05.we1'], checkIds: ['rel05.g1', 'rel05.g2'] },
    { unitId: 'C12-REL-05', objective: 'State where the composite is defined (range inside domain; otherwise the restricted domain)', explanationIdx: [3, 6], workedExampleIds: ['rel05.we2'], checkIds: ['rel05.g3', 'rel05.i3', 'rel05.i5'] },
    { unitId: 'C12-REL-05', objective: 'Show that g ∘ f and f ∘ g generally differ', explanationIdx: [4], workedExampleIds: ['rel05.we3'], checkIds: ['rel05.i1', 'rel05.i2'] },
    { unitId: 'C12-REL-05', objective: 'Distinguish composition from multiplication of function values', explanationIdx: [5], workedExampleIds: ['rel05.we4'], checkIds: ['rel05.i4'] },
  ],
  mistakes: [
    { id: 'rel05.m1', misconception: 'Applying the outer function first because it is written first.', feedback: 'In g ∘ f the inner function f acts first; read g(f(x)) from the inside out.' },
    { id: 'rel05.m2', misconception: 'Composing without checking that every output of f lies in the domain of g.', feedback: 'Check the range of the inner function first; one escaping output means the composite is not defined on the whole domain of f.' },
    { id: 'rel05.m5', misconception: 'Deciding that the composite does not exist at all when one output escapes.', feedback: 'It is still defined on the elements whose output the outer function accepts; name that smaller domain.' },
    { id: 'rel05.m3', misconception: 'Assuming g ∘ f = f ∘ g.', feedback: 'Compare them at a single argument: they usually differ, and one may not exist at all.' },
    { id: 'rel05.m4', misconception: 'Treating g ∘ f as the product g · f.', feedback: 'A product multiplies two values at the same x; a composite feeds one value into the other function.' },
  ],
} as unknown as PL);


// ===========================================================================
// STAGE B — C12-MAT-01 … C12-MAT-04: matrices (NCERT §3.2–§3.4.4).
// Every entry, order, classification, equality and sum below is computed
// by the exact matrix model; nothing is typed beside it.
// ===========================================================================

export const MAT_CHAPTER_ID = 'ncert_lemh1_ch03';
const matSource = (sec: string, title: string, page: number, opts: Partial<AuthoredSection['source']> = {}): AuthoredSection['source'] => {
  const parent = sec.split('.').slice(0, 2).join('.');
  return {
    officialChapterId: MAT_CHAPTER_ID,
    officialSectionId: `ncert_lemh1_s${parent.replace('.', '_')}`,
    ...(sec !== parent ? { officialSubsectionNumber: sec } : {}),
    sectionNumber: parent, exactTitle: title, startPage: page,
    textbook: PART_I, inspectionDate: INSPECTED,
    sourceReference: `lemh103 (Chapter 3); class12-source/inspection/readings/ch03.json`,
    ...opts,
  };
};
const fmt = formatEntry;
const ord = (A: Matrix) => formatOrder(orderOf(A));

// ---- MAT-01: notation, rows, columns, order, entries ----------------------
/** Fruit sold at a stall over three days: rows are days, columns are fruits. */
export const MAT01_SALES = matrix([[12, 7], [9, 15], [14, 10]]);
/** a_ij = 2i − j, a 2 × 3 matrix. */
export const MAT01_RULE = matrixFromRule(2, 3, (i, j) => 2 * i - j);
/** a_ij = (i + j)²/2, a 2 × 2 matrix with exact fractional entries. */
export const MAT01_HALF = matrixFromRule(2, 2, (i, j) => q((i + j) ** 2, 2));
/** b_ij = i + j, a 3 × 2 matrix (an independent check). */
export const MAT01_SUM = matrixFromRule(3, 2, (i, j) => i + j);

export const MAT01_FIG_SALES = matrixArray('mat01_fig_rowcol', 'M', MAT01_SALES, {
  rowLabels: ['Monday', 'Tuesday', 'Wednesday'], columnLabels: ['Mangoes', 'Bananas'], highlight: [{ i: 3, j: 2 }],
  caption: 'Each row is a day and each column is a fruit, so every number is located by its row and its column. The highlighted entry is in row 3, column 2.',
  altText: `A matrix M of order ${ord(MAT01_SALES)} with rows labelled Monday, Tuesday and Wednesday and columns labelled Mangoes and Bananas. Monday: 12 mangoes, 7 bananas. Tuesday: 9 mangoes, 15 bananas. Wednesday: 14 mangoes, 10 bananas. The entry in row 3, column 2, which is 10, is highlighted.`,
});
export const MAT01_FIG_NAMES = matrixArray('mat01_fig_names', 'A', MAT01_RULE, {
  showEntryNames: true,
  caption: 'Each entry carries its name aᵢⱼ: the first index is the row, the second is the column.',
  altText: `A matrix A of order ${ord(MAT01_RULE)} built from the rule a sub i j equals 2i minus j. Row 1: ${row(MAT01_RULE, 1).map(fmt).join(', ')}. Row 2: ${row(MAT01_RULE, 2).map(fmt).join(', ')}. Under each value its name is shown, from a₁₁ to a₂₃.`,
});

const mat01 = pilotLesson({
  id: 'ncert_lemh1_s3_2_matrix_order_lesson',
  source: matSource('3.2', 'Matrix', 34, { additionalOfficialSectionIds: [], sourceLabel: '§3.2 with §3.2.1 (order); §3.1 as context', sourceReference: 'lemh103 pp1–5 (folios 34–38): §3.2, Definition 1, §3.2.1, Examples 1–3; class12-source/inspection/readings/ch03.json' }),
  units: ['C12-MAT-01'],
  assume: ['Reading data from a table', 'Integers and fractions'],
  notIntroduce: [['Types of matrices', 'C12-MAT-02 (§3.3)'], ['Equality of matrices', 'C12-MAT-03 (§3.3.1)'], ['Operations on matrices', 'C12-MAT-04 (§3.4)']],
  goal: 'You will read a matrix by its rows and columns, state its order, and name any entry by its position.',
  checks: ['Read a value from a table by its row and column headings.', 'Multiply two whole numbers.'],
  ifNot: 'Practise reading tables first: a matrix is a table with the headings taken away.',
  vocab: [
    ['matrix', 'A rectangular arrangement of numbers in rows and columns, written inside brackets.'],
    ['row', 'A horizontal line of entries.'], ['column', 'A vertical line of entries.'],
    ['order', 'm × n for a matrix with m rows and n columns, rows always first.'],
    ['entry', 'One number in a matrix; aᵢⱼ is the entry in row i and column j.'],
  ],
  expl: [
    'A matrix is a rectangular arrangement of numbers in rows and columns. It is a way of keeping information organised so that the position of a number tells you what it means.',
    `A fruit stall records what it sells: on Monday ${fmt(entry(MAT01_SALES, 1, 1))} mangoes and ${fmt(entry(MAT01_SALES, 1, 2))} bananas, on Tuesday ${fmt(entry(MAT01_SALES, 2, 1))} and ${fmt(entry(MAT01_SALES, 2, 2))}, on Wednesday ${fmt(entry(MAT01_SALES, 3, 1))} and ${fmt(entry(MAT01_SALES, 3, 2))}. Put each day in a row and each fruit in a column and you get a matrix M. Rows run across; columns run down.`,
    `A matrix with m rows and n columns has order m × n, said "m by n", and the rows always come first. M has ${MAT01_SALES.rows} rows and ${MAT01_SALES.cols} columns, so its order is ${ord(MAT01_SALES)}, and it holds ${MAT01_SALES.rows} × ${MAT01_SALES.cols} = ${entryCount(MAT01_SALES)} entries. Writing the same sales with fruits as rows and days as columns gives a different matrix, of order ${formatOrder({ rows: MAT01_SALES.cols, cols: MAT01_SALES.rows })}; ${ord(MAT01_SALES)} and ${formatOrder({ rows: MAT01_SALES.cols, cols: MAT01_SALES.rows })} are different orders.`,
    `Each entry is named by its position. In a matrix A, aᵢⱼ is the entry in row i and column j — row first, then column — and the whole matrix is written A = [aᵢⱼ] with its order. In M, m₃₂ = ${fmt(entry(MAT01_SALES, 3, 2))} (Wednesday, bananas), while m₂₃ does not exist, because M has only ${MAT01_SALES.cols} columns.`,
    `The number of entries fixes the possible shapes. A matrix with 6 entries can have order ${ordersWithEntryCount(6).map(formatOrder).join(', ')}: one order for each way of writing 6 as rows × columns. A matrix with 7 entries can only be ${ordersWithEntryCount(7).map(formatOrder).join(' or ')}, because 7 is prime.`,
    `A matrix can also be built from a rule for its entries. If aᵢⱼ = 2i − j for a ${ord(MAT01_RULE)} matrix, then row 1 is (${row(MAT01_RULE, 1).map(fmt).join(', ')}) and row 2 is (${row(MAT01_RULE, 2).map(fmt).join(', ')}). A rule may produce fractions, and they are kept exactly: aᵢⱼ = (i + j)²/2 gives a₁₂ = ${fmt(entry(MAT01_HALF, 1, 2))}, not a rounded decimal.`,
    'In this course every entry of a matrix is a real number. Matrices can hold other objects, but the syllabus restricts matrices to real entries, and every matrix here follows that restriction.',
  ],
  rep: ['A matrix laid out with its rows and columns named, the layout the textbook uses to introduce rows and columns'],
  representationFamilies: ['matrix:array' as never],
  visuals: [MAT01_FIG_SALES as unknown as Record<string, unknown>, MAT01_FIG_NAMES as unknown as Record<string, unknown>],
  we: [
    { id: 'mat01.we1', prompt: 'For the sales matrix M, state its order and find the entry in row 3, column 2. What does it mean?', visualRef: 'mat01_fig_rowcol',
      steps: [
        [`Count the rows: ${MAT01_SALES.rows}. Count the columns: ${MAT01_SALES.cols}.`, 'Rows run across, one per day; columns run down, one per fruit.'],
        [`So the order is ${ord(MAT01_SALES)}, rows first.`, 'The order is a pair, and its first number is always the number of rows.'],
        [`Row 3, column 2 holds ${fmt(entry(MAT01_SALES, 3, 2))}.`, 'Go down to the third row, then across to the second column.'],
      ],
      answer: `Order ${ord(MAT01_SALES)}; m₃₂ = ${fmt(entry(MAT01_SALES, 3, 2))}, the bananas sold on Wednesday.` },
    { id: 'mat01.we2', prompt: 'What orders can a matrix with 6 entries have? And one with 7?',
      steps: [
        ['An m × n matrix has m × n entries, so list the ways of writing the number as a product of two positive integers.', 'Every row has the same number of entries, so the count is rows × columns.'],
        [`6 = 1 × 6 = 2 × 3 = 3 × 2 = 6 × 1, giving ${ordersWithEntryCount(6).map(formatOrder).join(', ')}.`, '2 × 3 and 3 × 2 are listed separately because they are different shapes.'],
        [`7 is prime, so only ${ordersWithEntryCount(7).map(formatOrder).join(' and ')}.`, 'A prime has no other factorisation.'],
      ],
      answer: `6 entries: ${ordersWithEntryCount(6).map(formatOrder).join(', ')}. 7 entries: ${ordersWithEntryCount(7).map(formatOrder).join(', ')}.` },
    { id: 'mat01.we3', prompt: 'Construct the 2 × 3 matrix A with aᵢⱼ = 2i − j.', visualRef: 'mat01_fig_names',
      steps: [
        ['There are 2 rows (i = 1, 2) and 3 columns (j = 1, 2, 3), so six entries to compute.', 'The order tells you exactly which pairs (i, j) occur.'],
        [`Row 1: a₁₁ = 2 − 1 = ${fmt(entry(MAT01_RULE, 1, 1))}, a₁₂ = 2 − 2 = ${fmt(entry(MAT01_RULE, 1, 2))}, a₁₃ = 2 − 3 = ${fmt(entry(MAT01_RULE, 1, 3))}.`, 'With i = 1 fixed, j runs across the row.'],
        [`Row 2: a₂₁ = ${fmt(entry(MAT01_RULE, 2, 1))}, a₂₂ = ${fmt(entry(MAT01_RULE, 2, 2))}, a₂₃ = ${fmt(entry(MAT01_RULE, 2, 3))}.`, 'Now i = 2: 4 − 1, 4 − 2 and 4 − 3.'],
      ],
      answer: `A has ${describeRows(MAT01_RULE)}.` },
    { id: 'mat01.we4', prompt: 'A student says a matrix with 2 rows and 3 columns has order 3 × 2, and that its entry a₃₂ is in the last row. What has gone wrong?',
      steps: [
        ['The order is written rows × columns, so 2 rows and 3 columns is 2 × 3.', '3 × 2 describes a different shape: 3 rows and 2 columns.'],
        ['The first index of a₃₂ names the row, so it asks for row 3 — which a 2 × 3 matrix does not have.', 'Indices are always row first, then column.'],
      ],
      answer: 'The order is 2 × 3, and a₃₂ does not exist in this matrix (a₂₃ does).' },
  ],
  g: [
    { id: 'mat01.g1', prompt: 'What is the order of a matrix with one row and four columns?', hint: 'Rows first.', answer: '1 × 4.', why: 'The order lists the number of rows, then the number of columns.' },
    { id: 'mat01.g2', prompt: `In the sales matrix M, which entry is m₂₁, and what does it mean?`, hint: 'Row 2 is Tuesday; column 1 is mangoes.', answer: `${fmt(entry(MAT01_SALES, 2, 1))}: mangoes sold on Tuesday.`, why: 'The first index picks the row and the second picks the column.' },
    { id: 'mat01.g3', prompt: 'How many entries does a 4 × 5 matrix have?', hint: 'Every row has the same length.', answer: '20.', why: '4 rows of 5 entries each make 4 × 5 = 20.' },
  ],
  i: [
    { id: 'mat01.i1', prompt: 'Construct the 3 × 2 matrix B with bᵢⱼ = i + j.', answer: `B has ${describeRows(MAT01_SUM)}.`, why: 'Each entry adds its row number and its column number; i runs from 1 to 3 and j from 1 to 2.' },
    { id: 'mat01.i2', prompt: 'How many different orders can a matrix with 12 entries have?', answer: `${ordersWithEntryCount(12).length}: ${ordersWithEntryCount(12).map(formatOrder).join(', ')}.`, why: 'Each ordered factorisation of 12 as rows × columns gives one order.' },
    { id: 'mat01.i3', prompt: 'Does a₃₁ exist in a 2 × 3 matrix?', answer: 'No.', why: 'The first index is the row, and a 2 × 3 matrix has only rows 1 and 2.' },
    { id: 'mat01.i4', prompt: 'For the 2 × 2 matrix with aᵢⱼ = (i + j)²/2, find a₂₁ exactly.', answer: `${fmt(entry(MAT01_HALF, 2, 1))}.`, why: 'With i = 2 and j = 1, (2 + 1)²/2 = 9/2, kept as an exact fraction.' },
  ],
  td: [
    { id: 'mat01.td1', prompt: 'Why does it matter that the order and the index are always written row first?',
      reasoning: 'Because both are pairs of numbers whose meaning depends on position. 2 × 3 and 3 × 2 describe different shapes, and a₁₂ and a₂₁ are usually different entries. If people could write either number first, every statement about a matrix would be ambiguous. Fixing the convention once — rows first — is what makes a single symbol like a₃₂ point to exactly one place.' },
  ],
  summary: `A matrix arranges numbers in rows and columns. Its order is m × n, rows first, and aᵢⱼ is the entry in row i and column j. An m × n matrix has mn entries, and in this course every entry is a real number.`,
  next: 'Next you will meet matrices with special shapes and special entries, and the names they are given.',
  t: ['Represent information as a matrix, state its order and name entries by position.', ['Reading tables'], ['"order m by n, rows first"', '"a i j: row i, column j"'],
    ['Use the labelled layout before the bare brackets: students who see the headings understand that position carries meaning.', 'Insist on "rows first" for both the order and the indices; it is the most common early error.', 'The syllabus restricts entries to real numbers; complex entries are outside the course.'],
    ['Ask for the order of a 1 × 1 matrix and what it contains.', 'Ask whether a₂₃ exists in a 3 × 2 matrix.'],
    ['Point to a row with one finger and a column with another; the entry is where they meet.'],
    ['How many matrices of order 2 × 2 have entries chosen only from 0 and 1?']],
  objectives: [
    { unitId: 'C12-MAT-01', objective: 'Represent information as a matrix of rows and columns', requirements: ['II.1#01.a'], explanationIdx: [0, 1], workedExampleIds: ['mat01.we1'], checkIds: ['mat01.g2'] },
    { unitId: 'C12-MAT-01', objective: 'State the order m × n and count entries', requirements: ['II.1#01.b'], explanationIdx: [2, 4], workedExampleIds: ['mat01.we2', 'mat01.we4'], checkIds: ['mat01.g1', 'mat01.g3', 'mat01.i2'] },
    { unitId: 'C12-MAT-01', objective: 'Name entries aᵢⱼ and construct a matrix from a rule', requirements: ['II.1#01.a'], explanationIdx: [3, 5], workedExampleIds: ['mat01.we3'], checkIds: ['mat01.i1', 'mat01.i3', 'mat01.i4'] },
    { unitId: 'C12-MAT-01', objective: 'Respect the real-entries restriction', requirements: ['II.1#12.c'], explanationIdx: [6], workedExampleIds: ['mat01.we3'], checkIds: ['mat01.i4'] },
  ],
  mistakes: [
    { id: 'mat01.m1', misconception: 'Writing the order as columns × rows.', feedback: 'The order is always rows × columns: count across-lines first.' },
    { id: 'mat01.m2', misconception: 'Reading aᵢⱼ as column i, row j.', feedback: 'The first index is the row and the second is the column, the same convention as the order.' },
    { id: 'mat01.m3', misconception: 'Rounding fractional entries produced by a rule.', feedback: 'Entries are exact: keep 9/2 as 9/2.' },
  ],
} as unknown as PL);

// ---- MAT-02: types of matrices, as OVERLAPPING properties -----------------
export const MAT02_COLUMN = matrix([[2], [-1], [5]]);
export const MAT02_ROW = matrix([[3, 0, -2, 1]]);
export const MAT02_SQUARE = matrix([[1, 4, 0], [2, 5, 7], [3, 6, 9]]);
export const MAT02_DIAG = matrix([[4, 0, 0], [0, 0, 0], [0, 0, 7]]);
export const MAT02_SCALAR = matrix([[5, 0], [0, 5]]);
export const MAT02_I3 = identityMatrix(3);
export const MAT02_ZERO23 = zeroMatrix(2, 3);
export const MAT02_ZERO22 = zeroMatrix(2, 2);
export const MAT02_ONE_BY_ONE = matrix([[7]]);
export const MAT02_ALL_ONES = matrix([[1, 1], [1, 1]]);
const props = (A: Matrix) => propertiesOf(A).join(', ');

export const MAT02_FIG_SQUARE = matrixArray('mat02_fig_square', 'S', MAT02_SQUARE, {
  highlight: diagonalEntries(MAT02_SQUARE).map((_, k) => ({ i: k + 1, j: k + 1 })),
  caption: 'A square matrix has a diagonal: the entries whose row number equals their column number.',
  altText: `A square matrix S of order ${ord(MAT02_SQUARE)} with ${describeRows(MAT02_SQUARE)}. The diagonal entries s₁₁, s₂₂, s₃₃, which are ${diagonalEntries(MAT02_SQUARE).map(fmt).join(', ')}, are highlighted.`,
});
export const MAT02_FIG_DIAG = matrixArray('mat02_fig_diag', 'D', MAT02_DIAG, {
  highlight: [{ i: 1, j: 1 }, { i: 2, j: 2 }, { i: 3, j: 3 }],
  caption: 'Every entry off the diagonal is 0, so D is a diagonal matrix — even though one diagonal entry is 0 too.',
  altText: `A ${ord(MAT02_DIAG)} matrix D with ${describeRows(MAT02_DIAG)}. Every entry off the diagonal is zero; the diagonal entries are 4, 0 and 7. It is diagonal but not scalar.`,
});
export const MAT02_FIG_ZERO = matrixArray('mat02_fig_zero', 'O', MAT02_ZERO23, {
  caption: 'A zero matrix of order 2 × 3: every entry is 0, and it is not square, so it has no diagonal.',
  altText: `A zero matrix O of order ${ord(MAT02_ZERO23)}: two rows of three zeros. It is not square, so it is not a diagonal matrix.`,
});
export const MAT02_FIG_ONE = matrixArray('mat02_fig_one', 'P', MAT02_ONE_BY_ONE, {
  caption: 'A 1 × 1 matrix is at once a row, a column, square, diagonal and scalar.',
  altText: `A matrix P of order ${ord(MAT02_ONE_BY_ONE)} holding the single entry 7. It is a row matrix, a column matrix, square, diagonal and scalar, but not identity and not zero.`,
});

const mat02 = pilotLesson({
  id: 'ncert_lemh1_s3_3_types_lesson',
  source: matSource('3.3', 'Types of Matrices', 39, { sourceReference: 'lemh103 pp6–8 (folios 39–41): §3.3 (i)–(vii); class12-source/inspection/readings/ch03.json' }),
  units: ['C12-MAT-02'],
  prereq: ['ncert_lemh1_s3_2_matrix_order_lesson'],
  assume: ['Order m × n and entries aᵢⱼ'],
  notIntroduce: [['Equality of matrices', 'C12-MAT-03 (§3.3.1)'], ['Operations on matrices', 'C12-MAT-04 (§3.4)']],
  goal: 'You will recognise row, column, square, diagonal, scalar, identity and zero matrices, knowing that one matrix can be several of these at once.',
  checks: ['State the order of a matrix.', 'Name the entry aᵢⱼ of a matrix.'],
  ifNot: 'Revisit order and entries: every type is defined by one or the other.',
  vocab: [
    ['row matrix', 'A matrix with exactly one row (order 1 × n).'], ['column matrix', 'A matrix with exactly one column (order m × 1).'],
    ['square matrix', 'A matrix with as many rows as columns (order n × n).'],
    ['diagonal (of a square matrix)', 'The entries a₁₁, a₂₂, …, aₙₙ, where row number equals column number.'],
    ['diagonal matrix', 'A square matrix whose entries off the diagonal are all 0.'],
    ['scalar matrix', 'A diagonal matrix whose diagonal entries are all equal.'],
    ['identity matrix', 'A diagonal matrix whose diagonal entries are all 1, written I or Iₙ.'],
    ['zero matrix', 'A matrix, of any order, whose entries are all 0, written O.'],
  ],
  expl: [
    'Some matrices have shapes or entries special enough to be named. Each name records a property, and a matrix can have several properties at once: the names are labels, not separate boxes.',
    `Three names come from the order alone. A row matrix has one row, a column matrix has one column, and a square matrix has as many rows as columns. The ${ord(MAT02_ROW)} matrix with ${describeRows(MAT02_ROW)} is a row matrix; the ${ord(MAT02_COLUMN)} matrix with ${describeRows(MAT02_COLUMN)} is a column matrix. A ${ord(MAT02_ONE_BY_ONE)} matrix such as [7] is a row, a column and square, all at once.`,
    `Only a square matrix has a diagonal: the entries a₁₁, a₂₂, …, whose row number equals their column number. In S, with ${describeRows(MAT02_SQUARE)}, the diagonal is ${diagonalEntries(MAT02_SQUARE).map(fmt).join(', ')}.`,
    `A diagonal matrix is a square matrix in which every entry off the diagonal is 0. Nothing is required of the diagonal entries themselves — they may be anything, including 0. D, with ${describeRows(MAT02_DIAG)}, is ${classify(MAT02_DIAG).diagonal ? 'a diagonal matrix' : 'not a diagonal matrix'}: every entry off its diagonal is 0, and the 0 on its diagonal is allowed.`,
    `A scalar matrix is a diagonal matrix with all its diagonal entries equal, such as the one with ${describeRows(MAT02_SCALAR)}. An identity matrix is a scalar matrix whose diagonal entries are all 1; the ${ord(MAT02_I3)} identity I₃ has ${describeRows(MAT02_I3)}. So every identity matrix is scalar, and every scalar matrix is diagonal, but not the other way round.`,
    `A zero matrix has every entry 0 and may have any order. A ${ord(MAT02_ZERO23)} zero matrix is a zero matrix but not square, so it is not diagonal. A ${ord(MAT02_ZERO22)} zero matrix is square, so it is also diagonal and scalar: its properties are ${props(MAT02_ZERO22)}.`,
    'To classify a matrix, check the order first (row? column? square?), then, only if it is square, the entries off the diagonal, then the diagonal entries themselves, and finally whether every entry is 0.',
  ],
  rep: ['Matrices laid out with the diagonal highlighted, and a set of examples each listed with every property it has'],
  representationFamilies: ['matrix:array' as never],
  visuals: [MAT02_FIG_SQUARE, MAT02_FIG_DIAG, MAT02_FIG_ZERO, MAT02_FIG_ONE] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat02.we1', prompt: 'List every property of the 1 × 1 matrix [7].', visualRef: 'mat02_fig_one',
      steps: [
        ['It has one row and one column, so it is a row matrix, a column matrix, and square.', 'All three conditions are about the order, and 1 × 1 meets each of them.'],
        ['It has no entries off the diagonal, so the condition "every off-diagonal entry is 0" holds: it is diagonal.', 'A condition about every entry of an empty collection is satisfied.'],
        ['Its diagonal entries are all equal (there is only one), so it is scalar; it is not 1, so not identity; it is not 0, so not zero.', 'Each remaining name is checked separately.'],
      ],
      answer: `${props(MAT02_ONE_BY_ONE)}.` },
    { id: 'mat02.we2', prompt: 'Compare a 2 × 3 zero matrix with a 2 × 2 zero matrix.', visualRef: 'mat02_fig_zero',
      steps: [
        ['Both have every entry 0, so both are zero matrices.', 'The zero-matrix condition is about entries only, and allows any order.'],
        ['The 2 × 3 matrix is not square, so it has no diagonal and cannot be diagonal or scalar.', 'Those names need a square matrix.'],
        ['The 2 × 2 one is square with every off-diagonal entry 0 and equal diagonal entries (both 0), so it is also diagonal and scalar.', 'Same entries, different order, different properties.'],
      ],
      answer: `2 × 3: ${props(MAT02_ZERO23)}. 2 × 2: ${props(MAT02_ZERO22)}.` },
    { id: 'mat02.we3', prompt: `Is D, with ${describeRows(MAT02_DIAG)}, a diagonal matrix? A scalar matrix?`, visualRef: 'mat02_fig_diag',
      steps: [
        ['D is square (3 × 3), so it has a diagonal.', 'Check the order before anything else.'],
        ['Every entry off the diagonal is 0, so D is diagonal — the 0 on the diagonal does not matter.', 'The definition places no condition on the diagonal entries.'],
        ['Its diagonal entries 4, 0 and 7 are not all equal, so it is not scalar.', 'Scalar is the stronger condition.'],
      ],
      answer: `Diagonal, not scalar: ${props(MAT02_DIAG)}.` },
    { id: 'mat02.we4', prompt: 'A student says the 2 × 2 matrix with every entry 1 is the identity matrix. What has gone wrong?',
      steps: [
        ['The identity matrix is diagonal: its entries off the diagonal must be 0.', 'Having 1s everywhere breaks that condition.'],
        [`The matrix with ${describeRows(MAT02_ALL_ONES)} is square, but not diagonal, so it cannot be the identity.`, 'The identity is the diagonal matrix with 1s on the diagonal and 0s elsewhere.'],
      ],
      answer: 'It is not the identity. I₂ has rows (1, 0) and (0, 1).' },
  ],
  g: [
    { id: 'mat02.g1', prompt: 'List every property of the 1 × 1 matrix [1].', hint: 'Check each name in turn; one more applies than for [7].', answer: `${props(matrix([[1]]))}.`, why: 'It meets every order condition, has no off-diagonal entries, and its single diagonal entry is 1, so it is also the identity of order 1.' },
    { id: 'mat02.g2', prompt: 'Is a column matrix with 3 rows square?', hint: 'Compare rows and columns.', answer: 'No.', why: 'It is 3 × 1, and 3 ≠ 1.' },
    { id: 'mat02.g3', prompt: `Which properties does the matrix with ${describeRows(MAT02_SCALAR)} have?`, hint: 'It is square; look off the diagonal, then on it.', answer: `${props(MAT02_SCALAR)}.`, why: 'Off-diagonal entries are 0 and both diagonal entries are 5, so it is diagonal and scalar, but not identity.' },
  ],
  i: [
    { id: 'mat02.i1', prompt: 'List every property of the 1 × 3 zero matrix.', answer: `${props(zeroMatrix(1, 3))}.`, why: 'It has one row and every entry is 0; it is not square, so diagonal, scalar and identity do not apply.' },
    { id: 'mat02.i2', prompt: 'Can a matrix that is not square be diagonal?', answer: 'No.', why: 'Only a square matrix has a diagonal, so the condition cannot even be stated otherwise.' },
    { id: 'mat02.i3', prompt: 'Write I₂ by its rows.', answer: `${describeRows(identityMatrix(2))}.`, why: 'Diagonal entries 1, every other entry 0.' },
    { id: 'mat02.i4', prompt: 'Is every scalar matrix an identity matrix?', answer: 'No.', why: `The matrix with ${describeRows(MAT02_SCALAR)} is scalar, but its diagonal entries are 5, not 1.` },
  ],
  td: [
    { id: 'mat02.td1', prompt: 'Why are these matrix "types" not a way of sorting every matrix into exactly one group?',
      reasoning: 'Because each name records a different property — some about the order, some about where zeros sit, some about the values on the diagonal — and one matrix can have several properties at once. A 1 × 1 matrix is a row, a column and square together; a square zero matrix is also diagonal and scalar. Treating the names as exclusive boxes would force you to deny true statements about a matrix. The useful picture is a set of nested and overlapping conditions: identity inside scalar inside diagonal inside square.' },
  ],
  summary: 'Row, column and square describe the order; diagonal, scalar and identity describe the entries of a square matrix, each stricter than the last; zero means every entry is 0, in any order. One matrix can carry several of these names at once.',
  next: 'Next you will ask when two matrices are equal, and use that to find unknown entries.',
  t: ['Classify matrices by overlapping properties of order and entries.', ['Order and entries (MAT-01)'], ['"diagonal: zero OFF the diagonal"', '"identity is scalar is diagonal"'],
    ['Avoid presenting the seven names as a sorting exercise with one answer each; ask for EVERY property a matrix has.', 'The 1 × 1 and zero-matrix cases are where the overlap becomes visible.'],
    ['Ask whether a diagonal matrix can have a 0 on its diagonal.'], ['Use a checklist: row? column? square? off-diagonal zeros? equal diagonal? all ones on it? all zeros?'],
    ['Draw the nesting of square, diagonal, scalar and identity as a diagram of conditions.']],
  objectives: [
    { unitId: 'C12-MAT-02', objective: 'Recognise row, column, square, diagonal and scalar matrices', requirements: ['II.1#03.a'], explanationIdx: [1, 2, 3, 4], workedExampleIds: ['mat02.we1', 'mat02.we3'], checkIds: ['mat02.g2', 'mat02.g3', 'mat02.i2'] },
    { unitId: 'C12-MAT-02', objective: 'Recognise the identity matrix', requirements: ['II.1#03.b'], explanationIdx: [4], workedExampleIds: ['mat02.we4'], checkIds: ['mat02.g1', 'mat02.i3', 'mat02.i4'] },
    { unitId: 'C12-MAT-02', objective: 'Recognise zero matrices of any order', requirements: ['II.1#03.c'], explanationIdx: [5], workedExampleIds: ['mat02.we2'], checkIds: ['mat02.i1'] },
    { unitId: 'C12-MAT-02', objective: 'Treat the types as overlapping properties', requirements: [], explanationIdx: [0, 6], workedExampleIds: ['mat02.we1', 'mat02.we2'], checkIds: ['mat02.g1', 'mat02.i1'] },
  ],
  mistakes: [
    { id: 'mat02.m1', misconception: 'Each matrix belongs to exactly one type.', feedback: 'List every property: [7] is a row, a column, square, diagonal and scalar.' },
    { id: 'mat02.m2', misconception: 'A diagonal matrix must have nonzero diagonal entries.', feedback: 'Only the entries OFF the diagonal must be 0; the diagonal may hold anything.' },
    { id: 'mat02.m3', misconception: 'A zero matrix must be square.', feedback: 'A zero matrix can have any order; only the square ones are also diagonal.' },
    { id: 'mat02.m4', misconception: 'The identity matrix has 1 in every entry.', feedback: 'The identity has 1s on the diagonal and 0s everywhere else.' },
  ],
} as unknown as PL);

// ---- MAT-03: equality, and unknown entries found entry by entry -----------
export const MAT03_L1 = symbolicMatrix([[lin(2, { x: 1 }), 5], [-1, lin(-3, { y: 2 })]]);
export const MAT03_R1 = symbolicMatrix([[7, 5], [-1, 9]]);
export const MAT03_S1 = solveEntrywise(MAT03_L1, MAT03_R1);
export const MAT03_L2 = symbolicMatrix([[lin(0, { a: 1 }), lin(0, { a: 1, b: 1 })], [lin(0, { c: 2 }), lin(0, { c: 1, d: -1 })]]);
export const MAT03_R2 = symbolicMatrix([[3, 8], [10, 1]]);
export const MAT03_S2 = solveEntrywise(MAT03_L2, MAT03_R2);
export const MAT03_L3 = symbolicMatrix([[lin(0, { x: 1 }), 4], [2, lin(1, { x: 1 })]]);
export const MAT03_R3 = symbolicMatrix([[3, 4], [2, 5]]);
export const MAT03_S3 = solveEntrywise(MAT03_L3, MAT03_R3);
/**
 * c12.17 — entries that SHARE unknowns (the situation of the textbook's
 * Example 5). No entry has a single unknown, so the entrywise procedure
 * stops: the model reports UNDETERMINED rather than eliminating — it is not
 * a general solver. The lesson solves the pair of equations by hand, and
 * the model CHECKS the hand solution by substituting it back into every
 * position.
 */
export const MAT03_L4 = symbolicMatrix([[lin(0, { a: 2, b: 1 }), lin(0, { a: 1, b: -2 })], [lin(0, { c: 1, d: 1 }), lin(0, { c: 1, d: -1 })]]);
export const MAT03_R4 = symbolicMatrix([[7, -4], [6, 2]]);
export const MAT03_S4 = solveEntrywise(MAT03_L4, MAT03_R4);
export const MAT03_S4_HAND = { a: q(2), b: q(3), c: q(4), d: q(2) };
export const MAT03_S4_CHECK = matricesEqual(evaluateSymbolic(MAT03_L4, MAT03_S4_HAND), evaluateSymbolic(MAT03_R4, {}));
export const MAT03_L5 = symbolicMatrix([[lin(0, { x: 1, y: 1 }), 2], [lin(0, { x: 1, y: -1 }), 0]]);
export const MAT03_R5 = symbolicMatrix([[5, 2], [1, 0]]);
export const MAT03_S5_HAND = { x: q(3), y: q(2) };
export const MAT03_S5_CHECK = matricesEqual(evaluateSymbolic(MAT03_L5, MAT03_S5_HAND), evaluateSymbolic(MAT03_R5, {}));
const checked = (ok: boolean, text: string) => (ok ? text : 'CHECK FAILED');
export const MAT03_SAME_NUMBERS = [matrix([[2, 3], [0, 1]]), matrix([[3, 2], [0, 1]])] as const;
export const MAT03_ORDERS = [zeroMatrix(2, 2), zeroMatrix(2, 3)] as const;
// independent checks
export const MAT03_I1 = solveEntrywise(symbolicMatrix([[lin(-1, { p: 2 }), 6], [lin(4, { q: 1 }), 3]]), symbolicMatrix([[7, 6], [0, 3]]));
export const MAT03_I2 = solveEntrywise(symbolicMatrix([[lin(0, { m: 1 }), lin(0, { m: 1, n: -1 })], [lin(0, { k: 3 }), 2]]), symbolicMatrix([[5, 1], [12, 2]]));
export const MAT03_I3 = solveEntrywise(symbolicMatrix([[lin(0, { x: 1 }), 1], [2, lin(0, { x: 1 })]]), symbolicMatrix([[2, 1], [2, 3]]));
export const MAT03_G2 = solveEntrywise(symbolicMatrix([[lin(0, { x: 1 }), 0], [1, lin(0, { y: 1 })]]), symbolicMatrix([[-4, 0], [1, q(1, 2)]]));

const values = (s: EntrySolution): string => (s.status === 'SOLVED' || s.status === 'UNDETERMINED')
  ? Object.entries(s.values).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k} = ${fmt(v)}`).join(', ') : '';
const stepsOf = (s: EntrySolution) => (s.status === 'SOLVED' || s.status === 'UNDETERMINED' || s.status === 'INCONSISTENT') ? s.steps : [];
const valuesOf = (s: EntrySolution) => (s.status === 'SOLVED' || s.status === 'UNDETERMINED') ? s.values : {};
/**
 * c12.17 — each solving step as a worked line and its reason. A step that
 * needed an earlier value says which one and shows the equation after
 * substituting it; a step with one unknown from the start says so. (The
 * first-green wording printed "a = 3, so a = 3" and one reason for all.)
 */
const solvedSteps = (s: EntrySolution): Array<[string, string]> => stepsOf(s).map((st) => {
  const at = `Entry (${st.at[0]}, ${st.at[1]})`;
  const vals = valuesOf(s);
  if (st.substituted.length) {
    const used = st.substituted.map((n) => `${n} = ${fmt(vals[n])}`).join(' and ');
    return [`${at}: ${st.equation}. With ${used} this is ${st.reduced}, so ${st.unknown} = ${fmt(st.value)}.`,
      `${st.substituted.join(' and ')} ${st.substituted.length > 1 ? 'are' : 'is'} already known, so this entry now has one unknown, ${st.unknown}.`];
  }
  return st.equation === `${st.unknown} = ${fmt(st.value)}`
    ? [`${at}: ${st.equation}.`, `The entry is the unknown itself, so its value is read off directly.`]
    : [`${at}: ${st.equation}, so ${st.unknown} = ${fmt(st.value)}.`, `This entry contains only one unknown, ${st.unknown}, so it can be solved directly.`];
});

export const MAT03_FIG_L1 = matrixArray('mat03_fig_left', 'A', MAT03_L1, {
  highlight: [{ i: 1, j: 1 }, { i: 2, j: 2 }],
  caption: 'The two highlighted entries contain unknowns; each must equal the entry in the same position of the other matrix.',
  altText: `A matrix A of order 2 × 2 with row 1: x + 2, 5 and row 2: −1, 2y − 3. The entries containing x and y are highlighted.`,
});
export const MAT03_FIG_R1 = matrixArray('mat03_fig_right', 'B', MAT03_R1, {
  highlight: [{ i: 1, j: 1 }, { i: 2, j: 2 }],
  caption: 'B has the same order, so A = B gives one equation for each of the four positions.',
  altText: 'A matrix B of order 2 × 2 with row 1: 7, 5 and row 2: −1, 9. The entries in positions (1, 1) and (2, 2) are highlighted.',
});
export const MAT03_FIG_L2 = matrixArray('mat03_fig_chain', 'C', MAT03_L2, {
  caption: 'Two entries contain two unknowns each; they can only be used after the other entries have supplied a and c.',
  altText: 'A matrix C of order 2 × 2 with row 1: a, a + b and row 2: 2c, c − d.',
});

const mat03 = pilotLesson({
  id: 'ncert_lemh1_s3_3_1_equality_lesson',
  source: matSource('3.3.1', 'Types of Matrices', 39, { sourceLabel: '§3.3.1 Equality of matrices (folio 41)', sourceReference: 'lemh103 pp8–9 (folios 41–42): §3.3.1, Definition 2, Examples 4–5; class12-source/inspection/readings/ch03.json' }),
  units: ['C12-MAT-03'],
  prereq: ['ncert_lemh1_s3_2_matrix_order_lesson'],
  assume: ['Order m × n and entries aᵢⱼ', 'Solving a linear equation in one unknown', 'Solving a pair of linear equations in two unknowns (Class 10)'],
  notIntroduce: [['Addition and scalar multiplication of matrices', 'C12-MAT-04 (§3.4)']],
  goal: 'You will decide whether two matrices are equal, and use equality to find unknown entries.',
  checks: ['State the order of a matrix.', 'Solve an equation such as 2y − 3 = 9.', 'Solve the pair x + y = 5, x − y = 1.'],
  ifNot: 'Revisit order and entries, linear equations in one unknown, and pairs of linear equations in two unknowns.',
  vocab: [
    ['equal matrices', 'Two matrices of the same order whose corresponding entries are equal.'],
    ['corresponding entries', 'Entries in the same position (same row and same column) of two matrices of the same order.'],
  ],
  expl: [
    'Two matrices are equal when they have the same order AND every entry equals the entry in the same position of the other. Both conditions are needed.',
    `The order is checked first. Matrices of different orders are never equal, whatever their entries: a 2 × 2 zero matrix and a 2 × 3 zero matrix are both full of zeros, yet they are ${compareMatrices(...MAT03_ORDERS).equal ? 'equal' : 'not equal'}: the 2 × 3 matrix has a third column with nothing in the 2 × 2 matrix to pair it with.`,
    `Position matters, not just the collection of numbers. The matrices with ${describeRows(MAT03_SAME_NUMBERS[0])} and with ${describeRows(MAT03_SAME_NUMBERS[1])} contain the same four numbers and are ${compareMatrices(...MAT03_SAME_NUMBERS).equal ? 'equal' : 'not equal'}: the entries in position (1, 1) are 2 and 3.`,
    'Because equality is entry by entry, an equation between two m × n matrices is really mn ordinary equations, one for each position. If some entries contain unknowns, those equations are what you solve to find them.',
    'Sometimes an entry contains two unknowns. It cannot be solved on its own, but if another entry gives the value of one of them, substituting that value leaves a single unknown. So start with the entries that contain one unknown, and use each value you find in the entries that are left.',
    'If an entry equation becomes false after substitution — for example 4 = 5 — then no choice of the unknowns makes the matrices equal, and that is the answer.',
    `Sometimes no entry contains a single unknown: the entries 2a + b and a − 2b, for example, share both a and b. Then the entry equations are simultaneous linear equations — here 2a + b = 7 and a − 2b = −4 — and you solve them together by substitution or elimination, as you did for pairs of linear equations. Whatever method you use, the values must make every position agree; substituting them back is the check.`,
  ],
  rep: ['Two matrices side by side with the positions being compared highlighted, and the equation each position gives'],
  representationFamilies: ['matrix:array' as never],
  visuals: [MAT03_FIG_L1, MAT03_FIG_R1, MAT03_FIG_L2] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat03.we1', prompt: 'Find x and y if A = B, where A has rows (x + 2, 5) and (−1, 2y − 3) and B has rows (7, 5) and (−1, 9).', visualRef: 'mat03_fig_left',
      steps: [
        ['Both matrices are 2 × 2, so equality is possible and gives four entry equations.', 'Check the order before writing any equation.'],
        ['Positions (1, 2) and (2, 1) give 5 = 5 and −1 = −1, which are already true.', 'Entries without unknowns must still agree; here they do.'],
        ...solvedSteps(MAT03_S1),
      ],
      answer: `${values(MAT03_S1)}.` },
    { id: 'mat03.we2', prompt: 'Find a, b, c and d if C has rows (a, a + b) and (2c, c − d) and equals the matrix with rows (3, 8) and (10, 1).', visualRef: 'mat03_fig_chain',
      steps: [
        ['Same order (2 × 2), so there are four entry equations: a = 3, a + b = 8, 2c = 10, c − d = 1.', 'One equation per position.'],
        ...solvedSteps(MAT03_S2),
      ],
      answer: `${values(MAT03_S2)}.` },
    { id: 'mat03.we3', prompt: 'Is there a value of x for which the matrix with rows (x, 4) and (2, x + 1) equals the matrix with rows (3, 4) and (2, 5)?',
      steps: [
        ['Position (1, 1) gives x = 3.', 'A single unknown, so solve it at once.'],
        [MAT03_S3.status === 'INCONSISTENT' ? `Substituting into position ${`(${MAT03_S3.at[0]}, ${MAT03_S3.at[1]})`}, ${MAT03_S3.equation} becomes 3 + 1 = 5, which is false.` : '', 'Every position must agree at the same time.'],
      ],
      answer: 'No. x would have to be 3 and 4 at once, so the matrices are never equal.' },
    { id: 'mat03.we5', prompt: 'Find a, b, c and d if the matrix with rows (2a + b, a − 2b) and (c + d, c − d) equals the matrix with rows (7, −4) and (6, 2).',
      steps: [
        ['Same order (2 × 2). The four entry equations are 2a + b = 7, a − 2b = −4, c + d = 6 and c − d = 2.', 'One equation per position.'],
        [`No entry has a single unknown: ${MAT03_S4.status === 'UNDETERMINED' ? 'a and b appear together in two entries, and so do c and d' : ''}.`, 'So the entries cannot be taken one at a time; each pair is solved together.'],
        ['From a − 2b = −4, a = 2b − 4. Substituting into 2a + b = 7 gives 2(2b − 4) + b = 7, so 5b = 15 and b = 3; then a = 2.', 'Substitution turns two equations in two unknowns into one equation in one unknown.'],
        ['Adding c + d = 6 and c − d = 2 gives 2c = 8, so c = 4; then d = 2.', 'Elimination: adding the equations removes d.'],
        [checked(MAT03_S4_CHECK, 'Check: with a = 2, b = 3, c = 4, d = 2 the entries are 2·2 + 3 = 7, 2 − 6 = −4, 4 + 2 = 6 and 4 − 2 = 2, matching every position.'), 'A solution of the entry equations is a solution only if every position agrees.'],
      ],
      answer: checked(MAT03_S4_CHECK, 'a = 2, b = 3, c = 4, d = 2.') },
    { id: 'mat03.we4', prompt: 'Can a 2 × 2 matrix equal a 2 × 3 matrix if their shared entries agree?',
      steps: [
        ['Equality needs the same order first.', 'Entry comparisons only make sense between matrices of one shape.'],
        [`2 × 2 and 2 × 3 differ, so the answer is no, ${compareMatrices(...MAT03_ORDERS).equal ? '' : 'whatever the entries'}.`, 'The third column of one has no partner in the other.'],
      ],
      answer: 'No. Different orders, so never equal.' },
  ],
  g: [
    { id: 'mat03.g1', prompt: 'Are the 1 × 2 matrix [1 2] and the 2 × 1 matrix with column (1, 2) equal?', hint: 'Compare the orders first.', answer: 'No.', why: 'One is 1 × 2 and the other 2 × 1, so they are different orders.' },
    { id: 'mat03.g2', prompt: 'Find x and y if the matrix with rows (x, 0) and (1, y) equals the matrix with rows (−4, 0) and (1, 1/2).', hint: 'Compare positions (1, 1) and (2, 2).', answer: `${values(MAT03_G2)}.`, why: 'Each unknown sits alone in its position, so its value is the entry in the same position of the other matrix.' },
    { id: 'mat03.g3', prompt: 'How many entry equations does an equality between two 3 × 2 matrices give?', hint: 'One per position.', answer: '6.', why: 'A 3 × 2 matrix has 3 × 2 = 6 positions.' },
  ],
  i: [
    { id: 'mat03.i1', prompt: 'Find p and q if the matrix with rows (2p − 1, 6) and (q + 4, 3) equals the matrix with rows (7, 6) and (0, 3).', answer: `${values(MAT03_I1)}.`, why: 'Position (1, 1) gives 2p − 1 = 7 and position (2, 1) gives q + 4 = 0.' },
    { id: 'mat03.i2', prompt: 'Find m, n and k if the matrix with rows (m, m − n) and (3k, 2) equals the matrix with rows (5, 1) and (12, 2).', answer: `${values(MAT03_I2)}.`, why: 'm comes first from position (1, 1); then m − n = 1 gives n; position (2, 1) gives 3k = 12.' },
    { id: 'mat03.i3', prompt: 'Is there an x making the matrix with rows (x, 1) and (2, x) equal to the matrix with rows (2, 1) and (2, 3)?', answer: MAT03_I3.status === 'INCONSISTENT' ? 'No.' : 'Yes.', why: 'Position (1, 1) needs x = 2 but position (2, 2) needs x = 3.' },
    { id: 'mat03.i5', prompt: 'Find x and y if the matrix with rows (x + y, 2) and (x − y, 0) equals the matrix with rows (5, 2) and (1, 0).', answer: checked(MAT03_S5_CHECK, 'x = 3, y = 2.'),
      why: 'The entries give x + y = 5 and x − y = 1, which share both unknowns. Adding them gives 2x = 6, so x = 3 and y = 2; then every position agrees.' },
    { id: 'mat03.i4', prompt: 'Two matrices contain exactly the same numbers. Must they be equal?', answer: 'No.', why: 'Equality compares entries position by position, so the same numbers in different places give different matrices.' },
  ],
  td: [
    { id: 'mat03.td1', prompt: 'Why does a single matrix equation let you find several unknowns at once?',
      reasoning: 'Because "A = B" is not one condition but one condition per position. A 2 × 2 equality says four separate things, and each can pin down an unknown. That is why the order must match first: it decides how many conditions there are, and which entries are paired. When an entry holds two unknowns it simply waits until another entry has supplied one of them.' },
  ],
  summary: 'Two matrices are equal exactly when they have the same order and every pair of corresponding entries is equal. An equality between m × n matrices gives mn entry equations: solve the single-unknown ones first and substitute; solve entries that share unknowns together; and if an equation becomes false, the matrices are never equal.',
  next: 'Next you will add matrices and multiply them by numbers — operations that also work entry by entry.',
  t: ['Use equality of matrices (same order, equal corresponding entries) to find unknown entries.', ['Order and entries (MAT-01)', 'Linear equations in one unknown'], ['"same order, then position by position"'],
    ['Always start by checking the orders aloud.', 'Take single-unknown entries first and substitute what they give; only when the remaining entries share unknowns, solve those together as simultaneous equations, and check the answer in every position.', 'The inconsistent example shows that "no solution" is a legitimate answer.'],
    ['Ask whether [0 0] equals the 2 × 1 zero matrix.'], ['Write the four entry equations in a column before solving any of them.'],
    ['Make up two matrices with an unknown that must take two different values, so they are never equal.']],
  objectives: [
    { unitId: 'C12-MAT-03', objective: 'Decide equality: same order and equal corresponding entries', requirements: ['II.1#02.a'], explanationIdx: [0, 1, 2], workedExampleIds: ['mat03.we4'], checkIds: ['mat03.g1', 'mat03.i4'] },
    { unitId: 'C12-MAT-03', objective: 'Find unknown entries from an equality: entry by entry, and together when entries share unknowns', requirements: ['II.1#02.a'], explanationIdx: [3, 4, 6], workedExampleIds: ['mat03.we1', 'mat03.we2', 'mat03.we5'], checkIds: ['mat03.g2', 'mat03.g3', 'mat03.i1', 'mat03.i2', 'mat03.i5'] },
    { unitId: 'C12-MAT-03', objective: 'Recognise when no values make two matrices equal', requirements: ['II.1#02.a'], explanationIdx: [5], workedExampleIds: ['mat03.we3'], checkIds: ['mat03.i3'] },
  ],
  mistakes: [
    { id: 'mat03.m1', misconception: 'Comparing entries before checking the orders.', feedback: 'Different orders mean the matrices are never equal; check the order first.' },
    { id: 'mat03.m2', misconception: 'Treating matrices with the same numbers as equal.', feedback: 'Equality is position by position: the entry in (1, 1) must match the entry in (1, 1).' },
    { id: 'mat03.m3', misconception: 'Trying to solve an entry with two unknowns on its own.', feedback: 'Use another entry first to find one of the unknowns, then substitute; if every entry shares its unknowns, solve those equations together.' },
  ],
} as unknown as PL);

// ---- MAT-04: addition (and negative, difference) | scalar multiplication --
export const MAT04_A = matrix([[q(1, 2), -3, 4], [2, 0, q(-5, 3)]]);
export const MAT04_B = matrix([[q(3, 2), 1, -4], [-2, 5, q(2, 3)]]);
export const MAT04_C = matrix([[1, 1, 1], [0, -1, 2]]);
export const MAT04_SUM = add(MAT04_A, MAT04_B);
export const MAT04_DIFF = subtract(MAT04_A, MAT04_B);
export const MAT04_NEG = negate(MAT04_B);
export const MAT04_SQUARE = matrix([[1, 2], [3, 4]]);
export const MAT04_BAD = tryAdd(MAT04_SQUARE, MAT04_A);
export const MAT04_O = zeroMatrix(2, 3);
// scalar
export const MAT04_P = matrix([[2, -1], [0, 3], [q(1, 2), 4]]);
export const MAT04_Q = matrix([[1, 1], [-2, 0], [q(3, 2), -1]]);
export const MAT04_3P = scale(3, MAT04_P);
export const MAT04_HALF_P = scale(q(1, 2), MAT04_P);
export const MAT04_NEG2P = scale(-2, MAT04_P);
export const MAT04_ZERO_P = scale(0, MAT04_P);
// 2P + 3X = 5Q  ⇒  X = (1/3)(5Q − 2P)
export const MAT04_X = scale(q(1, 3), subtract(scale(5, MAT04_Q), scale(2, MAT04_P)));

export const MAT04_FIG_SUM = matrixArray('mat04_fig_sum', 'S', MAT04_SUM, {
  highlight: [{ i: 1, j: 1 }],
  caption: 'A + B: each entry is the sum of the entries in the same position of A and B. The highlighted entry is 1/2 + 3/2.',
  altText: `The matrix S = A + B of order ${ord(MAT04_SUM)} with ${describeRows(MAT04_SUM)}. The entry in row 1, column 1 is highlighted: it comes from 1/2 + 3/2.`,
});
export const MAT04_FIG_SCALED = matrixArray('mat04_fig_scaled', 'K', MAT04_3P, {
  caption: '3P: every entry of P multiplied by 3. The order does not change.',
  altText: `The matrix K = 3P of order ${ord(MAT04_3P)} with ${describeRows(MAT04_3P)}, obtained by multiplying every entry of P by 3.`,
});
export const MAT04_FIG_P = matrixArray('mat04_fig_p', 'P', MAT04_P, {
  caption: 'P, the matrix the scalar multiples are taken of.',
  altText: `The matrix P of order ${ord(MAT04_P)} with ${describeRows(MAT04_P)}.`,
});

const mat04add = pilotLesson({
  id: 'ncert_lemh1_s3_4_1_addition_lesson',
  source: matSource('3.4.1', 'Operations on Matrices', 43, { sourceLabel: '§3.4.1 Addition of matrices, with the negative and difference (§3.4.2) and §3.4.3 properties of addition', sourceReference: 'lemh103 pp10–14 (folios 43–47): §3.4.1, Example 6, Note; negative and difference; §3.4.3; class12-source/inspection/readings/ch03.json' }),
  units: ['C12-MAT-04'],
  prereq: ['ncert_lemh1_s3_2_matrix_order_lesson'],
  assume: ['Order and entries of a matrix', 'Adding and subtracting fractions'],
  notIntroduce: [['Multiplication of matrices', 'C12-MAT-05 (§3.4.5)']],
  goal: 'You will add and subtract matrices of the same order, form the negative of a matrix, and use the properties of matrix addition.',
  checks: ['State the order of a matrix.', 'Add 1/2 and 3/2 exactly.'], ifNot: 'Revisit order and entries, and fraction arithmetic.',
  vocab: [
    ['sum A + B', 'For A and B of the same order, the matrix whose (i, j) entry is aᵢⱼ + bᵢⱼ.'],
    ['negative −A', 'The matrix whose entries are the negatives of the entries of A.'],
    ['difference A − B', 'A + (−B): subtract corresponding entries.'],
    ['zero matrix O', 'The matrix of the same order with every entry 0; adding it changes nothing.'],
  ],
  expl: [
    'Two matrices of the same order are added by adding corresponding entries: the (i, j) entry of A + B is aᵢⱼ + bᵢⱼ. The sum has the same order as A and B.',
    `With A having ${describeRows(MAT04_A)} and B having ${describeRows(MAT04_B)}, the sum A + B has ${describeRows(MAT04_SUM)}. Fractions are added exactly: 1/2 + 3/2 = ${fmt(entry(MAT04_SUM, 1, 1))}.`,
    `Addition is defined only for matrices of the same order. A ${ord(MAT04_SQUARE)} matrix and a ${ord(MAT04_A)} matrix cannot be added: the ${ord(MAT04_A)} matrix has positions the ${ord(MAT04_SQUARE)} matrix does not${MAT04_BAD.ok ? ' (CHECK FAILED)' : ''}. There is no rule for filling the missing positions, so the sum simply does not exist.`,
    `The negative −A changes the sign of every entry. The difference A − B is A + (−B), so corresponding entries are subtracted: here A − B has ${describeRows(MAT04_DIFF)}. It, too, needs equal orders.`,
    'Because each entry is an ordinary sum of numbers, addition of matrices inherits the properties of addition of numbers, position by position. For matrices of the same order: A + B = B + A (commutative); (A + B) + C = A + (B + C) (associative); A + O = A, where O is the zero matrix of that order (additive identity); and A + (−A) = O (additive inverse).',
    'To justify a property, look at a single position (i, j). For example, the (i, j) entry of A + B is aᵢⱼ + bᵢⱼ and that of B + A is bᵢⱼ + aᵢⱼ; these are equal numbers, and since this holds in every position, the matrices are equal.',
  ],
  rep: ['The sum laid out as a matrix, with one entry traced back to the two entries it came from'],
  representationFamilies: ['matrix:array' as never],
  visuals: [MAT04_FIG_SUM] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat04a.we1', prompt: `Find A + B for A with ${describeRows(MAT04_A)} and B with ${describeRows(MAT04_B)}.`, visualRef: 'mat04_fig_sum',
      steps: [
        [`Both are ${ord(MAT04_A)}, so the sum exists and is ${ord(MAT04_A)}.`, 'Check the orders first.'],
        [`Row 1: 1/2 + 3/2 = ${fmt(entry(MAT04_SUM, 1, 1))}, −3 + 1 = ${fmt(entry(MAT04_SUM, 1, 2))}, 4 + (−4) = ${fmt(entry(MAT04_SUM, 1, 3))}.`, 'Add entries in the same position.'],
        [`Row 2: 2 + (−2) = ${fmt(entry(MAT04_SUM, 2, 1))}, 0 + 5 = ${fmt(entry(MAT04_SUM, 2, 2))}, −5/3 + 2/3 = ${fmt(entry(MAT04_SUM, 2, 3))}.`, 'Fractions with a common denominator add directly.'],
      ],
      answer: `A + B has ${describeRows(MAT04_SUM)}.` },
    { id: 'mat04a.we2', prompt: `Can the 2 × 2 matrix with ${describeRows(MAT04_SQUARE)} be added to A?`,
      steps: [
        [`The orders are ${ord(MAT04_SQUARE)} and ${ord(MAT04_A)}.`, 'Addition needs equal orders.'],
        ['They differ, so the sum is not defined.', 'A has a third column with nothing to add to it.'],
      ],
      answer: 'No: the orders differ, so the sum does not exist.' },
    { id: 'mat04a.we3', prompt: 'Find −B and A − B for the same A and B.',
      steps: [
        [`−B changes every sign: ${describeRows(MAT04_NEG)}.`, 'The negative is (−1) times each entry.'],
        [`A − B = A + (−B): ${describeRows(MAT04_DIFF)}.`, 'Subtract corresponding entries, exactly.'],
      ],
      answer: `A − B has ${describeRows(MAT04_DIFF)}.` },
    { id: 'mat04a.we4', prompt: 'Explain why A + (−A) = O for any matrix A, and check it for A.',
      steps: [
        ['At position (i, j), the entry of A + (−A) is aᵢⱼ + (−aᵢⱼ) = 0.', 'Each position is an ordinary sum of a number and its negative.'],
        [`For our A the sum is ${compareMatrices(add(MAT04_A, negate(MAT04_A)), MAT04_O).equal ? 'the 2 × 3 zero matrix' : 'not zero'}.`, 'The zero matrix must have the same order as A.'],
      ],
      answer: 'Every entry is a number plus its negative, so every entry is 0: A + (−A) = O.' },
  ],
  g: [
    { id: 'mat04a.g1', prompt: 'What is the order of the sum of two 3 × 4 matrices?', hint: 'Addition works position by position.', answer: '3 × 4.', why: 'The sum has an entry for each position of the two matrices, so it keeps their order.' },
    { id: 'mat04a.g2', prompt: `Find the entry in row 2, column 3 of A + C, where C has ${describeRows(MAT04_C)}.`, hint: 'Add the two entries in that position.', answer: `${fmt(entry(add(MAT04_A, MAT04_C), 2, 3))}.`, why: '−5/3 + 2 = 1/3, kept as an exact fraction.' },
    { id: 'mat04a.g3', prompt: 'Which matrix O satisfies A + O = A for a 2 × 3 matrix A?', hint: 'What do you add to a number to leave it unchanged?', answer: 'The 2 × 3 zero matrix.', why: 'Adding 0 in every position changes nothing, and O must have the same order as A for the sum to exist.' },
  ],
  i: [
    { id: 'mat04a.i1', prompt: `Check that A + B = B + A for the matrices above.`, answer: compareMatrices(add(MAT04_A, MAT04_B), add(MAT04_B, MAT04_A)).equal ? 'They are equal.' : 'They differ.', why: 'Each entry is a sum of two numbers in either order, and addition of numbers is commutative.' },
    { id: 'mat04a.i2', prompt: `Find (A + B) + C and A + (B + C), with C having ${describeRows(MAT04_C)}.`, answer: `Both have ${describeRows(add(add(MAT04_A, MAT04_B), MAT04_C))}.`, why: 'Grouping does not change a sum of numbers, so it does not change a sum of matrices either.' },
    { id: 'mat04a.i3', prompt: 'Can a 3 × 2 matrix be subtracted from a 2 × 3 matrix?', answer: 'No.', why: 'Subtraction is addition of the negative, and it needs equal orders, which 3 × 2 and 2 × 3 are not.' },
    { id: 'mat04a.i4', prompt: 'What is B − B?', answer: 'The 2 × 3 zero matrix.', why: 'Each entry is a number minus itself.' },
  ],
  td: [
    { id: 'mat04a.td1', prompt: 'Why can matrices of different orders not be added, even by padding the smaller one with zeros?',
      reasoning: 'Because a sum must add entries that mean the same thing, and entries mean the same thing when they sit in the same position. Padding invents entries that were never there and gives them a value, which would turn a missing number into a claim. The definition therefore stops: if the orders differ, positions do not pair up, and no sum exists.' },
  ],
  summary: 'Matrices of the same order are added, subtracted and negated entry by entry, and the result has the same order. Addition is commutative and associative, has the zero matrix as identity and −A as the inverse of A. Matrices of different orders cannot be added.',
  next: 'Next you will multiply a matrix by a number, and see how that interacts with addition.',
  t: ['Add and subtract matrices of the same order and justify the properties of addition entrywise.', ['Order and entries (MAT-01)'], ['"same order, then position by position"'],
    ['Reject every attempt to add matrices of different orders; there is no padding rule.', 'Prove one property at a single position (i, j) and let students prove the others the same way.'],
    ['Ask for the order of A + B and of A − B.'], ['Shade matching positions in the same colour before adding.'],
    ['Show that A − B and B − A are negatives of each other.']],
  objectives: [
    { unitId: 'C12-MAT-04', objective: 'Add matrices of the same order; recognise when addition is undefined', requirements: ['II.1#06.a'], explanationIdx: [0, 1, 2], workedExampleIds: ['mat04a.we1', 'mat04a.we2'], checkIds: ['mat04a.g1', 'mat04a.g2', 'mat04a.i3'] },
    { unitId: 'C12-MAT-04', objective: 'Form the negative and the difference', requirements: ['II.1#06.a'], explanationIdx: [3], workedExampleIds: ['mat04a.we3'], checkIds: ['mat04a.i4'] },
    { unitId: 'C12-MAT-04', objective: 'Use and justify the properties of addition', requirements: ['II.1#08.a'], explanationIdx: [4, 5], workedExampleIds: ['mat04a.we4'], checkIds: ['mat04a.g3', 'mat04a.i1', 'mat04a.i2'] },
  ],
  mistakes: [
    { id: 'mat04a.m1', misconception: 'Adding matrices of different orders by padding with zeros.', feedback: 'Addition is defined only for equal orders; otherwise the sum does not exist.' },
    { id: 'mat04a.m2', misconception: 'Subtracting only some entries, or subtracting in the wrong order.', feedback: 'A − B subtracts every entry of B from the entry of A in the same position.' },
    { id: 'mat04a.m3', misconception: 'Thinking the zero matrix O is a single object for every order.', feedback: 'There is a zero matrix of each order; the one in A + O = A has the order of A.' },
  ],
} as unknown as PL);

const mat04scalar = pilotLesson({
  id: 'ncert_lemh1_s3_4_2_scalar_multiple_lesson',
  source: matSource('3.4.2', 'Operations on Matrices', 43, { sourceLabel: '§3.4.2 Multiplication of a matrix by a scalar, with §3.4.4 properties of scalar multiplication', sourceReference: 'lemh103 pp11–15 (folios 44–48): §3.4.2, §3.4.4, Examples 7–8; class12-source/inspection/readings/ch03.json' }),
  units: ['C12-MAT-04'],
  prereq: ['ncert_lemh1_s3_4_1_addition_lesson'],
  assume: ['Adding matrices of the same order', 'Multiplying fractions'],
  notIntroduce: [['Multiplication of matrices', 'C12-MAT-05 (§3.4.5)']],
  goal: 'You will multiply a matrix by a number, including zero, negative and fractional scalars, and use the properties that connect this with addition.',
  checks: ['Add two matrices of the same order.', 'Multiply 3 by 1/2 exactly.'], ifNot: 'Revisit adding matrices first: the properties here connect the two operations.',
  vocab: [
    ['scalar', 'A number, as opposed to a matrix.'],
    ['scalar multiple kA', 'The matrix whose (i, j) entry is k · aᵢⱼ.'],
  ],
  expl: [
    'A matrix is multiplied by a number k — a scalar — by multiplying every entry by k: the (i, j) entry of kA is k·aᵢⱼ. Unlike addition, this is defined for a matrix of any order, and kA has the same order as A.',
    `With P having ${describeRows(MAT04_P)}, 3P has ${describeRows(MAT04_3P)} and (1/2)P has ${describeRows(MAT04_HALF_P)}. Fractions are kept exact.`,
    `Special scalars behave as you would expect from numbers. 1·P = P. 0·P is the zero matrix of the same order (${describeRows(MAT04_ZERO_P)}). (−1)P is the negative −P, and a negative scalar such as −2 changes every sign: −2P has ${describeRows(MAT04_NEG2P)}.`,
    'Two properties connect scalar multiplication with addition. For matrices A and B of the same order and scalars k and l: k(A + B) = kA + kB, and (k + l)A = kA + lA. These are the two distributive properties. Each is proved position by position, from the distributive law for numbers: k(aᵢⱼ + bᵢⱼ) = kaᵢⱼ + kbᵢⱼ.',
    `The properties let you solve equations between matrices. If 2P + 3X = 5Q, subtract 2P from both sides and multiply by 1/3: X = (1/3)(5Q − 2P). With Q having ${describeRows(MAT04_Q)}, X has ${describeRows(MAT04_X)}.`,
  ],
  rep: ['A matrix and its scalar multiple side by side, showing that every entry is multiplied and the order is unchanged'],
  representationFamilies: ['matrix:array' as never],
  visuals: [MAT04_FIG_P, MAT04_FIG_SCALED] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat04s.we1', prompt: `Find 3P and (1/2)P for P with ${describeRows(MAT04_P)}.`, visualRef: 'mat04_fig_scaled',
      steps: [
        ['Multiply every entry by the scalar; the order stays 3 × 2.', 'Scalar multiplication reaches every position.'],
        [`3P has ${describeRows(MAT04_3P)}.`, '3 × 1/2 = 3/2 stays exact.'],
        [`(1/2)P has ${describeRows(MAT04_HALF_P)}.`, 'Halving each entry, including the fraction 1/2.'],
      ],
      answer: `3P has ${describeRows(MAT04_3P)}; (1/2)P has ${describeRows(MAT04_HALF_P)}.` },
    { id: 'mat04s.we2', prompt: 'What are 0·P and −2P?',
      steps: [
        [`0 times every entry is 0, so 0·P is the ${ord(MAT04_ZERO_P)} zero matrix.`, 'The order is kept, so the zero matrix has the order of P.'],
        [`−2P doubles every entry and changes its sign: ${describeRows(MAT04_NEG2P)}.`, 'A negative scalar flips every sign.'],
      ],
      answer: `0·P = O (3 × 2); −2P has ${describeRows(MAT04_NEG2P)}.` },
    { id: 'mat04s.we3', prompt: 'Check that 2(P + Q) = 2P + 2Q for the matrices above.',
      steps: [
        [`P + Q has ${describeRows(add(MAT04_P, MAT04_Q))}, so 2(P + Q) has ${describeRows(scale(2, add(MAT04_P, MAT04_Q)))}.`, 'Add first, then multiply.'],
        [`2P + 2Q has ${describeRows(add(scale(2, MAT04_P), scale(2, MAT04_Q)))}.`, 'Multiply first, then add.'],
        [`The two are ${compareMatrices(scale(2, add(MAT04_P, MAT04_Q)), add(scale(2, MAT04_P), scale(2, MAT04_Q))).equal ? 'equal' : 'different'}, as k(A + B) = kA + kB says.`, 'At each position, 2(p + q) = 2p + 2q.'],
      ],
      answer: '2(P + Q) = 2P + 2Q.' },
    { id: 'mat04s.we4', prompt: `Find X if 2P + 3X = 5Q, with Q having ${describeRows(MAT04_Q)}.`,
      steps: [
        ['Subtract 2P from both sides: 3X = 5Q − 2P.', 'Matrices of the same order can be subtracted from both sides like numbers.'],
        [`5Q − 2P has ${describeRows(subtract(scale(5, MAT04_Q), scale(2, MAT04_P)))}.`, 'Compute each scalar multiple, then subtract entry by entry.'],
        [`Multiply by 1/3: X has ${describeRows(MAT04_X)}.`, 'Multiplying both sides by the scalar 1/3 isolates X.'],
      ],
      answer: `X has ${describeRows(MAT04_X)}.` },
  ],
  g: [
    { id: 'mat04s.g1', prompt: 'What is the order of 5A if A is 2 × 4?', hint: 'Does multiplying by a number change the shape?', answer: '2 × 4.', why: 'Every entry is multiplied, and none is added or removed.' },
    { id: 'mat04s.g2', prompt: 'Find (2 + 3)P and 2P + 3P in row 1 only.', hint: 'Compute both; compare.', answer: `Both give row 1 = (${row(scale(5, MAT04_P), 1).map(fmt).join(', ')}).`, why: 'This is (k + l)A = kA + lA at work, position by position.' },
    { id: 'mat04s.g3', prompt: 'Is −P the same as (−1)P?', hint: 'Compare entries.', answer: 'Yes.', why: 'Both change the sign of every entry of P.' },
  ],
  i: [
    { id: 'mat04s.i1', prompt: 'Find the entry in row 3, column 1 of 4P.', answer: `${fmt(entry(scale(4, MAT04_P), 3, 1))}.`, why: 'It is 4 times 1/2.' },
    { id: 'mat04s.i2', prompt: 'Can a 2 × 3 matrix be multiplied by the scalar 7?', answer: 'Yes.', why: 'Scalar multiplication is defined for a matrix of every order.' },
    { id: 'mat04s.i3', prompt: 'Simplify 3(A + B) − 3B for A and B of the same order.', answer: '3A.', why: 'By k(A + B) = kA + kB this is 3A + 3B − 3B, and 3B − 3B = O.' },
    { id: 'mat04s.i4', prompt: `What is 0·P + P?`, answer: 'P.', why: '0·P is the zero matrix of the order of P, and adding it changes nothing.' },
  ],
  td: [
    { id: 'mat04s.td1', prompt: 'Scalar multiplication works for every order, but addition does not. Why the difference?',
      reasoning: 'Scalar multiplication combines a matrix with a single number, and that number can meet every entry, whatever the shape. Addition combines two matrices, which only makes sense when every position of one has a partner in the other — that is, when the orders are equal. The distributive properties then hold exactly when both sides are defined: k(A + B) needs A + B to exist, so A and B must have the same order.' },
  ],
  summary: 'kA multiplies every entry of A by the scalar k and keeps the order, for a matrix of any order. 1A = A, 0A = O, (−1)A = −A, and the distributive properties k(A + B) = kA + kB and (k + l)A = kA + lA hold entry by entry; they let you solve equations such as 2P + 3X = 5Q.',
  next: 'Later in the chapter you will meet a different kind of product: multiplying one matrix by another.',
  t: ['Multiply matrices by scalars, use the distributive properties and solve simple matrix equations.', ['Matrix addition (the companion lesson)'], ['"every entry, same order"'],
    ['When pointing students to the textbook’s proofs of these two properties, name the properties by their statements — k(A + B) = kA + kB and (k + l)A = kA + lA — rather than by the labels printed beside the proofs, which do not match the list above them (ERR-13).', 'Prove each property at one position (i, j).'],
    ['Ask for 0·A for a 2 × 3 matrix A.'], ['Write k beside every entry before multiplying.'],
    ['Show that (kl)A = k(lA) position by position.']],
  objectives: [
    { unitId: 'C12-MAT-04', objective: 'Multiply a matrix by a scalar (including 0, negative and fractional scalars)', requirements: ['II.1#07.a'], explanationIdx: [0, 1, 2], workedExampleIds: ['mat04s.we1', 'mat04s.we2'], checkIds: ['mat04s.g1', 'mat04s.g3', 'mat04s.i1', 'mat04s.i2', 'mat04s.i4'] },
    { unitId: 'C12-MAT-04', objective: 'Use the properties of scalar multiplication with addition', requirements: ['II.1#08.b'], explanationIdx: [3, 4], workedExampleIds: ['mat04s.we3', 'mat04s.we4'], checkIds: ['mat04s.g2', 'mat04s.i3'] },
  ],
  mistakes: [
    { id: 'mat04s.m1', misconception: 'Multiplying only the first row (or one entry) by the scalar.', feedback: 'kA multiplies every entry of A by k.' },
    { id: 'mat04s.m2', misconception: 'Thinking 0·A is the number 0.', feedback: '0·A is the zero matrix with the order of A.' },
    { id: 'mat04s.m3', misconception: 'Thinking a scalar multiple needs another matrix of the same order.', feedback: 'A scalar is a number; kA is defined for a matrix of any order.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE C — C12-VEC-01: scalars and vectors; magnitude; position vector
// (NCERT Part II §10.2 with §10.1 as its introduction). A vector here is a
// typed object, never a point and never a number. Out of scope (later
// units): types of vectors, addition, scalar multiples, components î ĵ k̂,
// direction cosines, products and the section formula.
// ===========================================================================

export const VEC_CHAPTER_ID = 'ncert_lemh2_ch10';

/** Quantities sorted by kind; a vector quantity must carry its direction. */
export const VEC01_QUANTITIES: Quantity[] = [
  { kind: 'scalar', name: 'mass', example: 'a parcel of 5 kg' },
  { kind: 'scalar', name: 'temperature', example: 'a room at 30 °C' },
  { kind: 'scalar', name: 'distance', example: 'a 40 km journey' },
  { kind: 'scalar', name: 'speed', example: 'a car at 60 km/h' },
  { kind: 'vector', name: 'displacement', example: 'a move of 40 km', direction: 'due north' },
  { kind: 'vector', name: 'velocity', example: 'a car at 60 km/h', direction: 'towards the east' },
  { kind: 'vector', name: 'force', example: 'a push of 10 N', direction: 'vertically downwards' },
];
const qOf = (name: string) => VEC01_QUANTITIES.find((x) => x.name === name)!;
const scalarNames = VEC01_QUANTITIES.filter((x) => x.kind === 'scalar').map((x) => x.name);
const vectorNames = VEC01_QUANTITIES.filter((x) => x.kind === 'vector').map((x) => x.name);

export const VEC01_P = p3('P', 2, 3, 6, 'P');
export const VEC01_A = p3('A', 1, -2, 2, 'A');
export const VEC01_B = p3('B', 2, -1, 1, 'B');
export const VEC01_C = p3('C', -3, 0, 4, 'C');
export const VEC01_D = point3D('D', rational(2, 3), rational(1, 3), rational(2, 3), 'D');
export const VEC01_O2 = p3('O2', 1, 1, 1, 'O′');
export const VEC01_Q = p3('Q', 4, 5, 6, 'Q');

export const VEC01_OP = positionVector(VEC01_P);
export const VEC01_OA = positionVector(VEC01_A);
export const VEC01_OB = positionVector(VEC01_B);
export const VEC01_OC = positionVector(VEC01_C);
export const VEC01_OD = positionVector(VEC01_D);
export const VEC01_OQ = positionVector(VEC01_Q);
/** The position vector of Q relative to O′ — a different vector from OQ→. */
export const VEC01_O2Q = positionVector(VEC01_Q, VEC01_O2);
/** The origin's own position vector: magnitude 0, no direction. */
export const VEC01_OO = positionVector(ORIGIN_3D);
/** c12.17 — an axis-aligned point: one nonzero coordinate, negative. */
export const VEC01_E = p3('E', 0, -4, 0, 'E');
export const VEC01_OE = positionVector(VEC01_E);

const mag = formatMagnitude;
const sq = (v: Vector3D) => formatRational(magnitudeSquared(v));
/** The arithmetic under the root, written out from the components. */
const under = (v: Vector3D) => [v.x, v.y, v.z].map((r) => {
  const s = formatRational(r);
  return r.num < 0 || r.den !== 1 ? `(${s})²` : `${s}²`;
}).join(' + ').replace(/-/g, '−');
const neat = (s: string) => s.replace(/-/g, '−');
/** √(x² + y² + z²) worked out: the sum, then the simplified root only when it differs. */
const root = (v: Vector3D) => {
  const r = `√${sq(v)}`;
  return r === mag(v) ? `√(${under(v)}) = ${r}` : `√(${under(v)}) = ${r} = ${mag(v)}`;
};
/** The moves along the axes, in words. */
const moves = (v: Vector3D) => `${neat(formatRational(v.x))} along x, ${neat(formatRational(v.y))} along y and ${neat(formatRational(v.z))} along z`;

export const VEC01_FIG_POSITION = positionVectorFigure('vec01_fig_position', [{ point: VEC01_P, name: 'r' }], {
  boxFor: 'P', extent: 7,
  caption: `The position vector r⃗ = OP⃗ starts at the origin O and ends at P${orderedTriple(VEC01_P)}. Its length is |r⃗| = ${mag(VEC01_OP)}.`,
  altText: `Three axes X, Y and Z meet at the origin O(0, 0, 0). An arrow r⃗ runs from O to the point P${orderedTriple(VEC01_P)}; dashed lines drop from P to the XY-plane and across to the X and Y axes, showing its coordinates ${neat(orderedTriple(VEC01_P))}. The magnitude of the arrow is ${mag(VEC01_OP)}.`,
});
export const VEC01_FIG_SEVERAL = positionVectorFigure('vec01_fig_several', [
  { point: VEC01_A, name: 'a' }, { point: VEC01_B, name: 'b' }, { point: VEC01_C, name: 'c' },
], {
  extent: 4,
  caption: 'Several points, one origin: a⃗, b⃗ and c⃗ are the position vectors of A, B and C, all measured from the same O.',
  altText: `Axes X, Y and Z from the origin O(0, 0, 0). Three arrows start at O: a⃗ ends at A${neat(orderedTriple(VEC01_A))} with magnitude ${mag(VEC01_OA)}, b⃗ ends at B${neat(orderedTriple(VEC01_B))} with magnitude ${mag(VEC01_OB)}, and c⃗ ends at C${neat(orderedTriple(VEC01_C))} with magnitude ${mag(VEC01_OC)}.`,
});
export const VEC01_FIG_ORIGIN = positionVectorFigure('vec01_fig_origin', [{ point: VEC01_Q, name: 's' }], {
  origin: VEC01_O2, extent: 7,
  caption: `Measured from O′${orderedTriple(VEC01_O2)} instead of O, the point Q${orderedTriple(VEC01_Q)} has a different position vector: s⃗ = O′Q⃗, of magnitude ${mag(VEC01_O2Q)}.`,
  altText: `Axes X, Y and Z from O(0, 0, 0). A different origin O′${orderedTriple(VEC01_O2)} is marked, and an arrow s⃗ runs from O′ to Q${orderedTriple(VEC01_Q)}. Relative to O′, Q is reached by moving ${moves(VEC01_O2Q)}, so |s⃗| = ${mag(VEC01_O2Q)}.`,
});

const vec01 = pilotLesson({
  id: 'ncert_lemh2_s10_2_vectors_lesson',
  source: {
    officialChapterId: VEC_CHAPTER_ID, officialSectionId: 'ncert_lemh2_s10_2', sectionNumber: '10.2',
    exactTitle: 'Some Basic Concepts', startPage: 338, textbook: PART_II, inspectionDate: INSPECTED,
    sourceLabel: '§10.2 (directed line segment, vector, magnitude, position vector) with §10.1 (scalars and vectors) as its introduction',
    sourceReference: 'lemh204 pp1–3 (folios 338–340): §10.1, §10.2, Definition 1, Fig 10.1, Fig 10.2; class12-source/inspection/readings/ch10.json',
  },
  units: ['C12-VEC-01'],
  assume: ['Coordinates of a point in space, P(x, y, z) (Class 11, three-dimensional geometry)', 'The distance formula in space (Class 11)', 'Simplifying square roots'],
  notIntroduce: [['Types of vectors (zero, unit, equal, collinear)', 'C12-VEC-02 (§10.3)'], ['Addition of vectors and multiplication by a scalar', 'C12-VEC-03, C12-VEC-04 (§10.4–10.5)'], ['Components with î, ĵ, k̂ and direction cosines', 'later units of Chapter 10'], ['Scalar and vector products', 'C12-VEC-07 onwards (§10.6)']],
  goal: 'You will tell scalar quantities from vector quantities, find the magnitude of a vector, and write and measure the position vector of a point relative to a chosen origin.',
  checks: ['Plot or read the point P(x, y, z) in space.', `Find the distance from O(0, 0, 0) to (2, 3, 6) with the distance formula.`],
  ifNot: 'Revisit coordinates and the distance formula in space (Class 11): the magnitude of a position vector is that distance.',
  vocab: [
    ['scalar', 'A quantity described completely by one real number (with its unit), such as mass or temperature.'],
    ['vector', 'A quantity with a magnitude and a direction, drawn as a directed line segment, such as displacement or force.'],
    ['directed line segment AB⃗', 'The segment from its initial point A to its terminal point B, with the direction from A to B.'],
    ['magnitude |a⃗|', 'The length of the vector a⃗: a non-negative real number, written with bars. Without the arrow, a alone often denotes this number.'],
    ['position vector OP⃗', 'The vector from a chosen origin O to the point P.'],
  ],
  expl: [
    `Some quantities are settled by a single number and a unit: ${scalarNames.map((n) => `${n} (${qOf(n).example})`).join(', ')}. These are scalars. Others need a direction as well: ${vectorNames.map((n) => { const x = qOf(n) as Quantity & { direction: string }; return `${n} (${x.example} ${x.direction})`; }).join(', ')}. These are vectors.`,
    `The same number can belong to either kind. "60 km/h" is a speed, a scalar; "60 km/h towards the east" is a velocity, a vector. Distance and displacement differ in the same way: 40 km is a distance, but 40 km due north is a displacement. Ask: would the statement change if the direction changed? If so, the quantity is a vector.`,
    'A vector is drawn as a directed line segment AB⃗: a segment from an initial point A to a terminal point B, with an arrowhead showing the direction from A to B. It is written AB⃗, or with a single letter carrying an arrow, a⃗. The arrow is part of the name. Without it the letter means something else.',
    'The magnitude of a vector is its length, written with bars: |AB⃗| or |a⃗|. It is a scalar, and it is never negative: a statement such as |a⃗| = −3 has no meaning. A vector and its magnitude are different objects, so a vector is never set equal to a number. The correct statements are |a⃗| = 5, or "a⃗ has magnitude 5", never a⃗ = 5.',
    'Now fix an origin O. For any point P in space, the vector OP⃗ that starts at O and ends at P is called the position vector of P relative to O. A point is a location; its position vector is the arrow that reaches it from the origin. They are different kinds of object, even though, when O is the coordinate origin, the position vector of P(x, y, z) has the same three numbers x, y, z as the point\'s coordinates.',
    `Because O is (0, 0, 0), the length of OP⃗ is the distance from O to P, and the distance formula gives |OP⃗| = √(x² + y² + z²). For P${orderedTriple(VEC01_P)}: |OP⃗| = ${root(VEC01_OP)}.`,
    `Squares remove signs, so negative coordinates still give a positive magnitude: for C${neat(orderedTriple(VEC01_C))}, |OC⃗| = ${root(VEC01_OC)}. The magnitude need not be a whole number: for B${neat(orderedTriple(VEC01_B))}, |OB⃗| = ${root(VEC01_OB)}, which stays exact rather than being rounded to a decimal. And the origin's own position vector OO⃗ has magnitude ${mag(VEC01_OO)}: it is the only position vector of length 0, and a vector of length 0 has no direction.`,
    `A position vector depends on the origin chosen. Measured from O, the point Q${orderedTriple(VEC01_Q)} has |OQ⃗| = ${mag(VEC01_OQ)}. Measured from O′${orderedTriple(VEC01_O2)}, the arrow reaching Q moves ${moves(VEC01_O2Q)}, so |O′Q⃗| = ${root(VEC01_O2Q)}. Same point, two origins, two different position vectors, so the origin must always be stated.`,
  ],
  rep: ['Position vectors drawn as arrows from one origin in space to the points they locate, with the coordinate box of one point (the relationship of Fig 10.2)'],
  representationFamilies: ['vector:position' as never],
  visuals: [VEC01_FIG_POSITION as unknown as Record<string, unknown>, VEC01_FIG_SEVERAL as unknown as Record<string, unknown>, VEC01_FIG_ORIGIN as unknown as Record<string, unknown>],
  we: [
    { id: 'vec01.we1', prompt: 'Sort these into scalars and vectors: a mass of 5 kg; a push of 10 N vertically downwards; a car at 60 km/h; a car at 60 km/h towards the east.',
      steps: [
        ['Ask of each one: does it state, or need, a direction?', 'A vector is incomplete without a direction; a scalar has no direction to give.'],
        ['5 kg and 60 km/h are complete as numbers with units.', 'Mass and speed are scalars.'],
        ['10 N downwards and 60 km/h towards the east each carry a direction.', 'Force and velocity are vectors.'],
      ],
      answer: 'Scalars: the mass and the speed. Vectors: the force and the velocity.' },
    { id: 'vec01.we2', prompt: `Write the position vector of P${orderedTriple(VEC01_P)} relative to the origin O and find its magnitude.`, visualRef: 'vec01_fig_position',
      steps: [
        [`The position vector is r⃗ = OP⃗, the arrow from O(0, 0, 0) to P${orderedTriple(VEC01_P)}.`, 'It starts at the origin and ends at the point.'],
        [`|OP⃗| = √(x² + y² + z²) = ${root(VEC01_OP)}.`, 'The magnitude is the distance from O to P; 49 is a perfect square.'],
      ],
      answer: `r⃗ = OP⃗ and |r⃗| = |OP⃗| = ${mag(VEC01_OP)}.` },
    { id: 'vec01.we3', prompt: `Find the magnitudes of the position vectors of A${neat(orderedTriple(VEC01_A))}, B${neat(orderedTriple(VEC01_B))} and C${neat(orderedTriple(VEC01_C))}.`, visualRef: 'vec01_fig_several',
      steps: [
        [`|OA⃗| = ${root(VEC01_OA)}.`, 'The square of −2 is 4: a negative coordinate does not make the magnitude negative.'],
        [`|OB⃗| = ${root(VEC01_OB)}.`, `${sq(VEC01_OB)} is not a perfect square, so the magnitude stays exact as a surd.`],
        [`|OC⃗| = ${root(VEC01_OC)}.`, 'A zero coordinate contributes nothing to the sum.'],
      ],
      answer: `|a⃗| = ${mag(VEC01_OA)}, |b⃗| = ${mag(VEC01_OB)}, |c⃗| = ${mag(VEC01_OC)}.` },
    { id: 'vec01.we4', prompt: `The point Q${orderedTriple(VEC01_Q)} is measured first from O(0, 0, 0) and then from O′${orderedTriple(VEC01_O2)}. Find the magnitude of its position vector in each case.`, visualRef: 'vec01_fig_origin',
      steps: [
        [`From O: |OQ⃗| = ${root(VEC01_OQ)}.`, 'With the coordinate origin, the coordinates of Q go straight into the formula.'],
        [`From O′, the arrow reaching Q moves ${moves(VEC01_O2Q)}: each coordinate of Q minus the same coordinate of O′.`, 'This is the distance formula between O′ and Q, not the coordinates of Q.'],
        [`|O′Q⃗| = ${root(VEC01_O2Q)}.`, 'Simplify the surd: 50 = 25 × 2.'],
      ],
      answer: `Relative to O, |OQ⃗| = ${mag(VEC01_OQ)}; relative to O′, |O′Q⃗| = ${mag(VEC01_O2Q)}. The point is the same; the position vectors differ.` },
  ],
  g: [
    { id: 'vec01.g1', prompt: 'A train travels 120 km. Is "120 km" a scalar or a vector?', hint: 'Is a direction given?', answer: 'A scalar (a distance).', why: 'No direction is stated; "120 km due west" would be a displacement, a vector.' },
    { id: 'vec01.g2', prompt: 'Can the magnitude of a vector be −4?', hint: 'A magnitude is a length.', answer: 'No.', why: 'A magnitude is a length, so it is never negative; |a⃗| = −4 has no meaning.' },
    { id: 'vec01.g3', prompt: `Find the magnitude of the position vector of A${neat(orderedTriple(VEC01_A))}.`, hint: 'Square each coordinate, add, then take the square root.', answer: `|OA⃗| = ${mag(VEC01_OA)}.`, why: `${root(VEC01_OA)}.` },
  ],
  i: [
    { id: 'vec01.i1', prompt: 'Classify: (a) a temperature of 30 °C, (b) a force of 10 N vertically downwards, (c) a displacement of 40 km due north, (d) a time of 5 seconds.', answer: 'Scalars: (a) and (d). Vectors: (b) and (c).', why: 'Force and displacement need a direction; temperature and time do not.' },
    { id: 'vec01.i2', prompt: `Find |OD⃗| for D${orderedTriple(VEC01_D)}.`, answer: `${mag(VEC01_OD)}.`, why: `${root(VEC01_OD)}: fractions are squared exactly, not rounded.` },
    { id: 'vec01.i5', prompt: `Find |OE⃗| for E${neat(orderedTriple(VEC01_E))}, a point on the y-axis.`, answer: `${mag(VEC01_OE)}.`, why: `${root(VEC01_OE)}: only one coordinate is nonzero, and its sign disappears when it is squared.` },
    { id: 'vec01.i3', prompt: 'What is the position vector of the origin O itself, relative to O? What is its magnitude, and what is its direction?', answer: `OO⃗, with magnitude ${mag(VEC01_OO)} and no direction.`, why: 'It starts and ends at the same point, so it has length 0 and points nowhere.' },
    { id: 'vec01.i4', prompt: `A student writes "OP⃗ = ${mag(VEC01_OP)}" for P${orderedTriple(VEC01_P)}. Correct the statement.`, answer: `|OP⃗| = ${mag(VEC01_OP)}.`, why: 'OP⃗ is a vector and 7 is a number; the magnitude bars are what make the statement true.' },
  ],
  td: [
    { id: 'vec01.td1', prompt: 'Why is a point not the same thing as its position vector, even though, with the coordinate origin, both are described by the same three numbers?',
      reasoning: 'A point is a location; its position vector is the arrow from a chosen origin to that location. The three numbers agree only because the origin is (0, 0, 0). Move the origin and the point stays where it is, but the arrow reaching it — and so its components and its magnitude — changes. The point depends only on where it is; the position vector depends on where it is measured from.' },
  ],
  summary: `A scalar is described by a number alone; a vector needs a magnitude and a direction and is drawn as a directed line segment. The magnitude |a⃗| is a non-negative scalar, so a vector is never equated to a number. The position vector OP⃗ of P relative to the origin O has magnitude |OP⃗| = √(x² + y² + z²), and it depends on the origin chosen.`,
  next: 'Next you will meet the different types of vectors — zero, unit, equal and collinear — and how to compare them.',
  t: ['Distinguish scalars from vectors, find magnitudes, and write position vectors relative to a stated origin.', ['Coordinates and distance in space (Class 11)'], ['"a⃗ has magnitude 5", never "a⃗ is 5"', '"the position vector of P relative to O"'],
    ['Write the arrow every time a vector is named, on the board and in students\' work: in this chapter the arrow alone separates a⃗ from the number a, and copied text often loses it (ERR-07).', 'Where a printed line equates a vector with a square root, read it as the magnitude |OP⃗| (ERR-40); the formula is |OP⃗| = √(x² + y² + z²).', 'Keep "point" and "position vector" as separate words from the first lesson.'],
    ['Ask whether "speed 60 km/h" is a vector.', 'Ask for |OP⃗| when P has a negative coordinate.'],
    ['Walk the arrow on the axes: along x, then y, then z, from the origin to the point.'],
    ['Find all points with integer coordinates whose position vector has magnitude 3.']],
  objectives: [
    { unitId: 'C12-VEC-01', objective: 'Distinguish scalar quantities from vector quantities', requirements: ['IV.1#01.a'], explanationIdx: [0, 1], workedExampleIds: ['vec01.we1'], checkIds: ['vec01.g1', 'vec01.i1'] },
    { unitId: 'C12-VEC-01', objective: 'Describe a vector as a directed line segment whose magnitude is a non-negative scalar', requirements: ['IV.1#01.b'], explanationIdx: [2, 3], workedExampleIds: ['vec01.we2'], checkIds: ['vec01.g2', 'vec01.i4'] },
    { unitId: 'C12-VEC-01', objective: 'Write the position vector of a point relative to a stated origin', requirements: ['IV.1#04.a'], explanationIdx: [4, 7], workedExampleIds: ['vec01.we2', 'vec01.we4'], checkIds: ['vec01.i3', 'vec01.td1'] },
    { unitId: 'C12-VEC-01', objective: 'Find the magnitude of a position vector exactly', requirements: ['IV.1#01.b', 'IV.1#04.a'], explanationIdx: [5, 6], workedExampleIds: ['vec01.we3', 'vec01.we4'], checkIds: ['vec01.g3', 'vec01.i2', 'vec01.i5'] },
  ],
  mistakes: [
    { id: 'vec01.m1', misconception: 'Treating a vector as its magnitude, e.g. writing OP⃗ = 7.', feedback: 'A vector has a direction as well as a length. Write the length with bars: |OP⃗| = 7.' },
    { id: 'vec01.m2', misconception: 'Calling the point P a vector.', feedback: 'P is a location. Its position vector is the arrow OP⃗ from the chosen origin to P.' },
    { id: 'vec01.m3', misconception: 'Giving a negative magnitude when a coordinate is negative.', feedback: 'Each coordinate is squared before adding, so the magnitude is never negative.' },
    { id: 'vec01.m4', misconception: 'Assuming every vector has a direction, including OO⃗.', feedback: 'A vector of magnitude 0 starts and ends at the same point; it has no direction.' },
    { id: 'vec01.m5', misconception: 'Using the coordinates of Q as its position vector when the origin is not O.', feedback: 'Relative to O′, subtract the coordinates of O′ from those of Q first.' },
  ],
} as unknown as PL);

/**
 * How each typed authoring safeguard from the hardened decomposition is
 * consumed. A test reads the mandatory checks from CLASS12_DECOMPOSITION.json
 * and requires an entry here for every one, with evidence it can verify:
 * TEXT (the exact words appear in the artifact), VISUAL (a visual of a
 * compatible family is present), or MODEL (a named guard exists in a model).
 */
export type AppliedSafeguard = {
  unitId: string; type: string; ref: string; artifactId: string;
  appliedAs: 'TEXT' | 'VISUAL' | 'MODEL'; evidence: string; note: string;
};

export const SAFEGUARDS_APPLIED: AppliedSafeguard[] = [
  { unitId: 'C12-REL-05', type: 'DOMAIN_RESTRICTION', ref: 'C12-REL-05', artifactId: 'ncert_lemh1_s1_4_f1_composition_lesson',
    appliedAs: 'TEXT', evidence: 'the range of f must lie inside the domain of g',
    note: 'stated in the explanation and enforced by composeFinite, which refuses g ∘ f when an image escapes' },
  { unitId: 'C12-REL-05', type: 'REQUIRED_REPRESENTATION', ref: 'Fig 1.5', artifactId: 'ncert_lemh1_s1_4_f1_composition_lesson',
    appliedAs: 'VISUAL', evidence: 'rel05_fig_compose',
    note: 'the arrow diagram A → B → C with f, g and g ∘ f, generated from the relations' },
  // ---- Stage B ----
  { unitId: 'C12-MAT-01', type: 'DOMAIN_RESTRICTION', ref: 'C12-MAT-01', artifactId: 'ncert_lemh1_s3_2_matrix_order_lesson',
    appliedAs: 'TEXT', evidence: 'every entry of a matrix is a real number',
    note: 'stated as the course restriction; the model accepts only exact rational entries, a subset of the reals, and refuses inexact floats' },
  { unitId: 'C12-MAT-01', type: 'REQUIRED_REPRESENTATION', ref: 'L-3.ROWCOL', artifactId: 'ncert_lemh1_s3_2_matrix_order_lesson',
    appliedAs: 'VISUAL', evidence: 'mat01_fig_rowcol',
    note: 'a matrix with its rows and columns named, read from the semantic matrix (the relationship of L-3.ROWCOL)' },
  { unitId: 'C12-MAT-01', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew',
    artifactId: 'ncert_lemh1_s3_2_matrix_order_lesson', appliedAs: 'MODEL', evidence: 'matrix: matrix, orderOf, entry, matrixFromRule',
    note: 'the new exact matrix model, pilot minimum only (no transpose or symmetric matrices: later units)' },
  { unitId: 'C12-MAT-02', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew',
    artifactId: 'ncert_lemh1_s3_3_types_lesson', appliedAs: 'MODEL', evidence: 'matrix: classify, propertiesOf, diagonalEntries',
    note: 'classification returns every property at once, never a single exclusive type' },
  { unitId: 'C12-MAT-03', type: 'DOMAIN_RESTRICTION', ref: 'C12-MAT-03', artifactId: 'ncert_lemh1_s3_3_1_equality_lesson',
    appliedAs: 'TEXT', evidence: 'Matrices of different orders are never equal',
    note: 'compareMatrices returns ORDER_MISMATCH before any entry is compared' },
  { unitId: 'C12-MAT-03', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew',
    artifactId: 'ncert_lemh1_s3_3_1_equality_lesson', appliedAs: 'MODEL', evidence: 'matrix: compareMatrices, solveEntrywise, lin, symbolicMatrix',
    note: 'unknown entries are explicit linear expressions; solving is entry by entry, never a general solver' },
  { unitId: 'C12-MAT-04', type: 'ERRATUM', ref: 'ERR-13', artifactId: 'ncert_lemh1_s3_4_2_scalar_multiple_lesson',
    appliedAs: 'TEXT', evidence: 'rather than by the labels printed beside the proofs',
    note: 'the properties are cited by their statements, never by the mismatched printed labels' },
  { unitId: 'C12-MAT-04', type: 'DOMAIN_RESTRICTION', ref: 'C12-MAT-04', artifactId: 'ncert_lemh1_s3_4_1_addition_lesson',
    appliedAs: 'TEXT', evidence: 'Addition is defined only for matrices of the same order',
    note: 'tryAdd returns INCOMPATIBLE_ORDER; add throws rather than padding' },
  { unitId: 'C12-MAT-04', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew',
    artifactId: 'ncert_lemh1_s3_4_1_addition_lesson', appliedAs: 'MODEL', evidence: 'matrix: tryAdd, add, subtract, negate, scale',
    note: 'entrywise operations on the shared Rational; this artifact uses no matrix-by-matrix product (the product was added to the model only at c12.22, for C12-MAT-05)' },
  // ---- Stage C ----
  { unitId: 'C12-VEC-01', type: 'ERRATUM', ref: 'ERR-40', artifactId: 'ncert_lemh2_s10_2_vectors_lesson',
    appliedAs: 'TEXT', evidence: '|OP⃗| = √(x² + y² + z²)',
    note: 'the magnitude carries its bars everywhere; no line equates a vector with a number, and the model types a magnitude as a Radical, never a Vector3D' },
  { unitId: 'C12-VEC-01', type: 'ERRATUM', ref: 'ERR-07', artifactId: 'ncert_lemh2_s10_2_vectors_lesson',
    appliedAs: 'TEXT', evidence: 'the arrow alone separates a⃗ from the number a',
    note: 'authored from the rendered pages; every vector name carries its arrow, and the teacher notes say why' },
  { unitId: 'C12-VEC-01', type: 'REQUIRED_REPRESENTATION', ref: 'Fig 10.2', artifactId: 'ncert_lemh2_s10_2_vectors_lesson',
    appliedAs: 'VISUAL', evidence: 'vec01_fig_position',
    note: 'position vector r⃗ = OP⃗ from O to P(x, y, z) with its coordinate box (Fig 10.2(i)); vec01_fig_several gives Fig 10.2(ii)' },
  { unitId: 'C12-VEC-01', type: 'ARCHITECTURE_DEPENDENCY', ref: 'free vectors, components, section formula',
    artifactId: 'ncert_lemh2_s10_2_vectors_lesson', appliedAs: 'MODEL', evidence: 'coordinateSpace: positionVector, displacement, magnitude, magnitudeSquared, directionDefined, isZeroVector',
    note: 'pilot minimum only: a typed Vector3D distinct from Point3D, the position vector carrying its origin, and an exact magnitude; no addition, products, components î ĵ k̂ or section formula' },
];

/**
 * GRANULARITY EVIDENCE (C12-Q4 stays OPEN). Each decision states the
 * question, what was decided for THIS pilot, why, and a measurement taken
 * from the authored artifacts themselves — not a page-length or
 * artifact-count target.
 */
export type GranularityDecision = {
  id: string; question: string; units: string[];
  decision: 'ONE_UNIT_ONE_ARTIFACT' | 'SEPARATE_ARTIFACTS' | 'SHARED_ARTIFACT' | 'SPLIT_INTO_COMPLEMENTARY_ARTIFACTS';
  rationale: string[];
  measure: (arts: AuthoredSection[]) => Array<[string, unknown]>;
};

const byUnit = (arts: AuthoredSection[], u: string) => arts.filter((a) => (a.canonicalUnitIds ?? []).includes(u));

export const GRANULARITY_DECISIONS: GranularityDecision[] = [
  {
    id: 'GD-C12-REL05', units: ['C12-REL-05'],
    question: 'Does a REQUIRED_PREREQUISITE, NOT_SUMMATIVE unit (REL-05) work as a standalone artifact, or should it be a section of another?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: [
      'Composition is a prerequisite for two later units in different chapters (invertible functions in \u00a71.4 and the chain rule in \u00a75.3); a standalone artifact can be reached from both, while a section buried inside another lesson cannot be completed or revisited on its own.',
      'Its four objectives (order, existence, non-commutativity, composition versus product) each carry their own explanation, worked example and check, which is a full lesson rather than a sidebar.',
      'It stays in Chapter 1 where the textbook places it, marked in the lesson list as required groundwork, so its prerequisite role is visible without inventing a chapter.',
    ],
    measure: (arts) => {
      const a = byUnit(arts, 'C12-REL-05');
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['objectives', a.flatMap((x) => x.objectivesTaught ?? []).length],
        ['workedExamples', a.reduce((n, x) => n + x.workedExamples.length, 0)],
        ['studentChecks', a.reduce((n, x) => n + x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length, 0)]];
    },
  },
  {
    id: 'GD-C12-MAT0203', units: ['C12-MAT-02', 'C12-MAT-03'],
    question: 'Can MAT-02 (types of matrices) and MAT-03 (equality of matrices) share one Learn artifact without hiding either objective?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: [
      'The shared candidate was assembled from the same content blocks (see measured.sharedCandidate). In the five-stage renderer its "Worked examples" stage would hold the classification examples followed by the equation-solving examples with no division between them, and its "Try it" stage would interleave recognition checks with solving checks. Both objectives would still be present, but neither would be identifiable as a unit of work on screen.',
      'The two units are independent: each needs only MAT-01, and neither needs the other. One artifact would turn classification into a de-facto gate for equality (or the reverse), creating a dependency the decomposition does not contain.',
      'They exercise different actions on different representations: MAT-02 recognises properties of a numeric matrix, while MAT-03 solves equations from matrices containing unknown entries. MAT-03 introduces the unknown-entry representation; MAT-02 never uses it.',
      'Progress is recorded per artifact. In a shared artifact a student who can classify but cannot yet solve for unknown entries would show the same state as one who can do both.',
      'The granularity question (C12-Q4 in the policy register) stays open: this records the pilot’s evidence for this pair, not a rule for other units sharing a source key.',
    ],
    measure: (arts) => {
      const a = byUnit(arts, 'C12-MAT-02'); const b = byUnit(arts, 'C12-MAT-03');
      const shared = [...a, ...b];
      const sumOf = (xs: AuthoredSection[], f: (x: AuthoredSection) => number) => xs.reduce((n, x) => n + f(x), 0);
      return [
        ['artifacts', shared.map((x) => x.contentArtifactId)],
        ['separate', shared.map((x) => ({ id: x.contentArtifactId, explanation: x.explanation.length, workedExamples: x.workedExamples.length,
          checks: x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length, visuals: x.visuals.length }))],
        ['sharedCandidate', { explanation: sumOf(shared, (x) => x.explanation.length), workedExamples: sumOf(shared, (x) => x.workedExamples.length),
          checks: sumOf(shared, (x) => x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length),
          visuals: sumOf(shared, (x) => x.visuals.length), objectives: sumOf(shared, (x) => (x.objectivesTaught ?? []).length) }],
        ['eachObjectiveIdentifiable', shared.every((x) => (x.objectivesTaught ?? []).every((o) => o.explanationIdx.length > 0 && o.workedExampleIds.length > 0 && o.checkIds.length > 0))],
        ['unknownEntryRepresentationUsedBy', shared.filter((x) => (x.visuals as unknown as Array<{ matrix?: { entries: Array<Array<{ terms: object }>> } }>)
          .some((v) => v.matrix?.entries.some((r) => r.some((e) => Object.keys(e.terms).length > 0)))).map((x) => x.contentArtifactId)],
      ];
    },
  },
  {
    id: 'GD-C12-MAT04', units: ['C12-MAT-04'],
    question: 'Is MAT-04 (addition and scalar multiplication with their properties) better taught in one artifact or in complementary artifacts?',
    decision: 'SPLIT_INTO_COMPLEMENTARY_ARTIFACTS',
    rationale: [
      'The two operations combine different objects under different conditions: addition combines two matrices and exists only for equal orders; scalar multiplication combines a number with a matrix and exists for every order. Teaching both definitions in one artifact puts the most important restriction of one operation next to an operation that has no such restriction.',
      'Their property sets are separate CBSE requirements (II.1#08.a for addition, II.1#08.b for scalar multiplication), and the distributive properties of scalar multiplication need addition already in place. Two artifacts make that order explicit: the scalar artifact lists the addition artifact as its prerequisite.',
      'Each artifact carries complete material for its own objectives (explanations, worked examples, checks and a figure), and together they cover all four MAT-04 requirements, so the unit is taught once, in two connected parts, without duplicating any objective.',
      'This is a teaching decision for this unit, not an artifact-count target; C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const m = byUnit(arts, 'C12-MAT-04');
      return [
        ['artifacts', m.map((x) => x.contentArtifactId)],
        ['requirementsByArtifact', m.map((x) => ({ id: x.contentArtifactId,
          requirements: [...new Set((x.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []))].sort() }))],
        ['prerequisiteLink', m.map((x) => ({ id: x.contentArtifactId, prerequisites: x.sequence.prerequisiteSectionIds }))],
        ['singleCandidate', { explanation: m.reduce((n, x) => n + x.explanation.length, 0), workedExamples: m.reduce((n, x) => n + x.workedExamples.length, 0),
          checks: m.reduce((n, x) => n + x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length, 0) }],
      ];
    },
  },
  {
    id: 'GD-C12-VEC01', units: ['C12-VEC-01'],
    question: 'Does VEC-01 (scalars and vectors, magnitude, position vector) fit one artifact, given that §10.1 introduces it and §10.2 continues into types of vectors?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: [
      'The unit\u2019s three requirements (scalar versus vector, magnitude, position vector) build on one another inside a single argument: a vector is defined by having a direction, its magnitude is the scalar part, and the position vector is the first vector a student can measure. Splitting them would leave the first artifact with nothing to compute.',
      'The §10.1 introduction is used as the opening of this artifact rather than as a separate lesson, because it carries the only definition of a scalar in the book and has no material of its own beyond that definition.',
      'Types of vectors, which §10.2–10.3 continue into, belong to C12-VEC-02 and are named as not introduced; this artifact stops at the position vector and its magnitude.',
      'This is a teaching decision for this unit, not an artifact-count target; the granularity question stays open in the policy register.',
    ],
    measure: (arts) => {
      const a = byUnit(arts, 'C12-VEC-01');
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['objectives', a.flatMap((x) => x.objectivesTaught ?? []).length],
        ['workedExamples', a.reduce((n, x) => n + x.workedExamples.length, 0)],
        ['studentChecks', a.reduce((n, x) => n + x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length, 0)],
        ['visuals', a.reduce((n, x) => n + x.visuals.length, 0)]];
    },
  },
];

/** Every pilot artifact, in catalogue order within each chapter. */
export const C12_PILOT_SECTIONS: AuthoredSection[] = [rel05, mat01, mat02, mat03, mat04add, mat04scalar, vec01];
