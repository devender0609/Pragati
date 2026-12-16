// ===========================================================================
// v0.84.0-c12.20 checkpoint 128: CLASS 12 INVERSE TRIGONOMETRIC FUNCTIONS (CHAPTER 2).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY for exactly three canonical units:
// C12-ITF-01, C12-ITF-02 and C12-ITF-03.
//
// RULES THESE LESSONS FOLLOW
//   * Every principal value, branch, domain and range shown is read from `inverseTrig.ts`: the single
//     branch table (BRANCH_TABLE), the exact special-value evaluator (principalValue), and the exact
//     periodic reduction (inverseOfForward). A computed value is interpolated, never typed. If a value
//     were not exact, building the lesson throws.
//   * Exact values (π/6, 2π/3, ...) are kept separate from approximations. Graph coordinates are
//     sampled numbers and are never shown as answers.
//   * "Not defined" (outside the domain) is kept separate from "defined, but not a special angle"
//     (sin⁻¹(1/3) exists).
//   * Cancellation is never taught without its condition: sin(sin⁻¹ x) = x needs x ∈ [−1, 1], and
//     sin⁻¹(sin θ) = θ needs θ ∈ [−π/2, π/2].
//   * Only §2.2, §2.3 fragment F1 (the two cancellation facts) and Miscellaneous Example 6 are
//     taught. The properties of §2.3 fragment F2 stay optional enrichment and do not appear.
//   * Typed safeguards consumed: ERR-03 (the §2.1 preview is not reproduced), ERR-11 (the secant
//     restriction is R − (−1, 1), an interval removed), ERR-12 (no exercise numbers are cited), and
//     ERR-56 (the non-principal sine branch is [−3π/2, −π/2], and each listed branch is checked for
//     being one-one by `sineIsOneOneOn`).
//   * Prose, examples and checks are original. Sources are cited by section and page; no textbook
//     passage is reproduced.
//   * Status is `authored_draft`. Nothing is reviewed or published.
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import { INSPECTED, PART_I, type PL, type AppliedSafeguard, type GranularityDecision, pilotLesson } from './class12PilotSections';
import { piMultiple, formatAngle } from './angleMeasure';
import {
  type InverseName, type InverseTrigGraphSpec, branchOf, buildInverseBranchTable, buildInverseTrigGraph, inDomain, inverseOfForward, notation,
  principalValue, sineIsOneOneOn, sineIsOntoMinusOneToOneOn, specialArgument,
} from './inverseTrig';
import { exact as q, rAdd } from './exactRational';

export const CH02 = 'ncert_lemh1_ch02';
export const ITF01_ID = 'ncert_lemh1_s2_2_inverse_domains_lesson';
export const ITF02_ID = 'ncert_lemh1_s2_2_principal_values_lesson';
export const ITF03_ID = 'ncert_lemh1_s2_2_inverse_graphs_lesson';
const REL06_ID = 'ncert_lemh1_s1_4_f2_invertible_lesson';

const section22 = (title: string, ref: string): AuthoredSection['source'] => ({
  officialChapterId: CH02, officialSectionId: 'ncert_lemh1_s2_2', sectionNumber: '2.2',
  exactTitle: title, startPage: 18, textbook: PART_I, inspectionDate: INSPECTED,
  sourceReference: `lemh102 ${ref}; class12-source/inspection/readings/ch02.json`,
});

// ---------------------------------------------------------------------------
// Exact values used in the lessons. A helper that cannot produce an exact value throws,
// so a wrong or missing value stops the build instead of reaching a student.
// ---------------------------------------------------------------------------
const X = (p: number, d = 1, k = 1) => {
  const x = specialArgument(p, d, k);
  if (!x) throw new Error(`malformed special argument ${p}/${d}√${k}`);
  return x;
};
/** The exact principal value of f⁻¹((p/d)√k), as text. */
export const PV = (f: InverseName, p: number, d = 1, k = 1): string => {
  const r = principalValue(f, X(p, d, k));
  if (r.kind !== 'value') throw new Error(`${notation(f)}(${p}/${d}√${k}) is ${r.kind}`);
  return r.text;
};
/** The exact principal value of f⁻¹(f(nπ/d)), as text. */
export const IOF = (f: InverseName, n: number, d = 1): string => {
  const r = inverseOfForward(f, piMultiple(n, d));
  if (r.kind !== 'value') throw new Error(`${notation(f)}(${f}(${n}π/${d})) is undefined`);
  return r.text;
};
const A = (n: number, d = 1) => formatAngle(piMultiple(n, d));
const D = (f: InverseName) => branchOf(f).domain.display;
const RG = (f: InverseName) => branchOf(f).range.display;
const S = (f: InverseName) => notation(f);
/** Whether f⁻¹ is defined at (p/d)√k: "is" or "is not". */
const defined = (f: InverseName, p: number, d = 1, k = 1) => (inDomain(f, X(p, d, k)) ? 'is' : 'is not');
const oneOne = (lo: [number, number], hi: [number, number]) => sineIsOneOneOn(piMultiple(...lo), piMultiple(...hi));
const ontoPM1 = (lo: [number, number], hi: [number, number]) => sineIsOntoMinusOneToOneOn(piMultiple(...lo), piMultiple(...hi));

/** The three sine branches §2.2 lists, checked: each must be one-one and onto [−1, 1]. ERR-56. */
export const SINE_BRANCHES_CHECKED = [
  { lo: [-3, 2] as [number, number], hi: [-1, 2] as [number, number], principal: false },
  { lo: [-1, 2] as [number, number], hi: [1, 2] as [number, number], principal: true },
  { lo: [1, 2] as [number, number], hi: [3, 2] as [number, number], principal: false },
].map((b) => ({ ...b, interval: `[${A(...b.lo)}, ${A(...b.hi)}]`, oneOne: oneOne(b.lo, b.hi), onto: ontoPM1(b.lo, b.hi) }));
/** Two intervals on which sin is not one-one, used as non-examples. (The source file's mis-rendered
 *  interval, ERR-56, is never reproduced in student text; the model test checks that it fails.) */
export const SINE_NOT_BRANCHES = [
  { lo: [-1, 1] as [number, number], hi: [1, 1] as [number, number] },
  { lo: [0, 1] as [number, number], hi: [1, 1] as [number, number] },
].map((b) => ({ ...b, interval: `[${A(...b.lo)}, ${A(...b.hi)}]`, oneOne: oneOne(b.lo, b.hi) }));
const branchList = SINE_BRANCHES_CHECKED.map((b) => b.interval);
const allBranchesOk = SINE_BRANCHES_CHECKED.every((b) => b.oneOne && b.onto);

export const ITF_TABLE = buildInverseBranchTable('itf01_branch_table',
  'Domains and principal value branches of the six inverse trigonometric functions (the relationship of NCERT §2.2, table on p. 25).');
export const ITF_TABLE_RECALL = buildInverseBranchTable('itf02_branch_table',
  'The principal value branches, recalled: a principal value must lie in the branch of its function.');

// ===========================================================================
// C12-ITF-01: inverse trigonometric functions, their domains and ranges.
// ===========================================================================
const itf01 = pilotLesson({
  id: ITF01_ID,
  source: section22('Basic Concepts', 'pp1–8 (folios 18–25): §2.1 recall that an inverse needs a bijection; §2.2 restrictions of the six functions, their inverses, the principal value branches and the table on folio 25; the Note on folio 26 distinguishing sin⁻¹ x from (sin x)⁻¹'),
  units: ['C12-ITF-01'],
  prereq: [REL06_ID],
  assume: ['A function is invertible exactly when it is one-one and onto (Class 12, Chapter 1)',
    'Domains, ranges and graphs of sin, cos, tan, cosec, sec and cot, with angles in radians (Class 11)',
    'Interval notation, including open and closed endpoints'],
  notIntroduce: [['Principal values of expressions such as sin⁻¹(sin 3π/5)', 'C12-ITF-02 (§2.2, §2.3)'],
    ['Graphs of the inverse functions', 'C12-ITF-03 (§2.2)'],
    ['Properties and identities of inverse trigonometric functions', 'optional enrichment (§2.3, fragment F2)']],
  goal: 'You will explain why a trigonometric function must be restricted before it has an inverse, and state the domain and the principal value branch (range) of each of the six inverse trigonometric functions.',
  checks: ['Say when a function has an inverse.', 'Give the domain and range of sin x, cos x and tan x.', 'Read an interval such as (−π/2, π/2] and say which endpoints belong to it.'],
  ifNot: 'Revisit invertible functions (Chapter 1) and the graphs of the trigonometric functions (Class 11) first.',
  vocab: [
    ['restriction', 'The same rule used on a smaller domain, chosen so that the function becomes one-one and onto.'],
    [`inverse sine, ${S('sin')} x`, `For x in ${D('sin')}, the angle in ${RG('sin')} whose sine is x. Also written arcsin x.`],
    ['branch', 'An interval on which the restricted function is a bijection; each branch gives its own inverse.'],
    ['principal value branch', 'The branch chosen by convention for each inverse function; its values are called principal values.'],
    [`R − (−1, 1)`, 'All real numbers x with x ≤ −1 or x ≥ 1: the open interval (−1, 1) removed, so −1 and 1 remain.'],
  ],
  expl: [
    `An inverse needs a bijection. sin: R → R is neither one-one nor onto: sin 0 = sin π = 0, every value repeats every 2π, and no real number has sine 2. So sin, as it stands, has no inverse, and the same is true of the other five trigonometric functions. Each of them repeats its values, so none can be undone until its domain is cut down.`,
    `Restrict the domain to make sin a bijection. On ${RG('sin')}, sin increases from −1 to 1 and takes every value in ${D('sin')} exactly once. So sin: ${RG('sin')} → ${D('sin')} is one-one and onto, and it has an inverse: ${S('sin')}: ${D('sin')} → ${RG('sin')}. For x in ${D('sin')}, ${S('sin')} x is the angle in ${RG('sin')} whose sine is x. The domain and the range swap places: the domain of ${S('sin')} is the range ${D('sin')} of the restricted sine, and the range of ${S('sin')} is its domain ${RG('sin')}. The same swap holds for all six functions.`,
    `Other restrictions work too. Each of the intervals ${branchList.join(', ')} ${allBranchesOk ? 'is' : '[CHECK FAILED] is'} one on which sin is one-one and onto ${D('sin')}, and each gives its own inverse, called a branch of ${S('sin')}. Not every interval works: it must not be too long, and it must sit where sin keeps rising or keeps falling. On ${SINE_NOT_BRANCHES[0].interval} sin is ${SINE_NOT_BRANCHES[0].oneOne ? '[CHECK FAILED]' : 'not one-one'}: sin(−π) = sin 0 = sin π = 0. ${SINE_NOT_BRANCHES[1].interval} is no longer than [−π/2, π/2], but sin rises and then falls on it, so it is ${SINE_NOT_BRANCHES[1].oneOne ? '[CHECK FAILED]' : 'not one-one'} either: sin(π/6) = sin(5π/6). Of the possible branches, ${RG('sin')} is chosen by convention. It is the principal value branch, and "${S('sin')}" always means this branch.`,
    `Cosine is restricted to ${RG('cos')}, where it decreases from 1 to −1 and takes each value in ${D('cos')} once. So ${S('cos')}: ${D('cos')} → ${RG('cos')}. The interval is different from the one for sine because sine is not one-one on ${RG('cos')}, and cosine is not one-one on ${RG('sin')}.`,
    `Tangent is not defined at ±π/2, so it is restricted to the OPEN interval ${RG('tan')}. There it increases and takes every real value once. So ${S('tan')}: ${D('tan')} → ${RG('tan')}. Similarly, cotangent is restricted to ${RG('cot')}, where it decreases through every real value: ${S('cot')}: ${D('cot')} → ${RG('cot')}. Both domains are all of R, and both ranges are open intervals. The endpoints are left out because tan and cot have no value there.`,
    `Cosecant and secant take only values with |y| ≥ 1, so their inverses have the domain ${D('sec')}: the real numbers with x ≤ −1 or x ≥ 1. This removes the open interval (−1, 1), not just the two points −1 and 1, so −1 and 1 stay in the domain. Cosecant is restricted to ${RG('cosec')}, which leaves out 0 because cosec 0 is not defined. Secant is restricted to ${RG('sec')}, which leaves out π/2 because sec(π/2) is not defined. So ${S('cosec')}: ${D('cosec')} → ${RG('cosec')} and ${S('sec')}: ${D('sec')} → ${RG('sec')}. The domain is in two pieces, and each range has one point removed.`,
    `${S('sin')} x is not (sin x)⁻¹. The −1 names the inverse function; it is not a power. (sin x)⁻¹ means 1/sin x, which is cosec x. ${S('sin')}(1/2) = ${PV('sin', 1, 2)} is an angle; 1/sin(π/6) = 2 is a number. In the same way, ${S('cosec')} is the inverse of cosec, not the reciprocal of sin.`,
    `Read the domain before writing anything. The domain of an inverse trigonometric function contains numbers (values of the trigonometric function), and its range contains angles. ${S('sin')} 2 ${defined('sin', 2)} defined, because no angle has sine 2. ${S('sec')}(1/2) ${defined('sec', 1, 2)} defined, because |sec θ| ≥ 1 for every θ. ${S('tan')} x is defined for every real x. The table below lists all six functions. A principal value must always lie in the branch shown for its function.`,
  ],
  rep: ['The table of domains and principal value branches (NCERT §2.2, p. 25)', 'Three branches of sine, each checked for being one-one, and two intervals that fail'],
  representationFamilies: ['table:inverse-branches' as never],
  visuals: [ITF_TABLE as unknown as Record<string, unknown>],
  we: [
    { id: 'itf01.we1', prompt: `Is sin one-one on ${SINE_BRANCHES_CHECKED[2].interval}, and does it take every value in [−1, 1] there? What does this tell you?`,
      steps: [
        ['On [π/2, 3π/2], sin decreases from sin(π/2) = 1 to sin(3π/2) = −1.', 'A strictly decreasing function cannot repeat a value, so it is one-one.'],
        ['Every value from 1 down to −1 is passed through once.', 'So it is onto [−1, 1].'],
        [`It ${SINE_BRANCHES_CHECKED[2].oneOne && SINE_BRANCHES_CHECKED[2].onto ? 'is' : '[CHECK FAILED] is'} a bijection from [π/2, 3π/2] to [−1, 1], so it has an inverse.`, 'That inverse is a branch of sin⁻¹, but not the principal one.'],
      ],
      answer: `Yes to both. [π/2, 3π/2] gives a branch of ${S('sin')}, but the principal value branch is ${RG('sin')}.` },
    { id: 'itf01.we2', prompt: `Decide whether each is defined: ${S('sec')}(1/2), ${S('sec')}(−1), ${S('sec')} 2.`,
      steps: [
        [`The domain of ${S('sec')} is ${D('sec')}: x ≤ −1 or x ≥ 1.`, 'Read the domain first.'],
        [`1/2 lies in (−1, 1), which is removed, so ${S('sec')}(1/2) ${defined('sec', 1, 2)} defined.`, 'No angle has secant 1/2.'],
        [`−1 and 2 are in the domain, so ${S('sec')}(−1) and ${S('sec')} 2 ${defined('sec', -1) === 'is' && defined('sec', 2) === 'is' ? 'are' : '[CHECK FAILED]'} defined.`, 'Only the open interval (−1, 1) is removed, so −1 stays.'],
      ],
      answer: `${S('sec')}(1/2) is not defined; ${S('sec')}(−1) and ${S('sec')} 2 are defined.` },
    { id: 'itf01.we3', prompt: `Why is the branch of ${S('tan')} the open interval ${RG('tan')}, while the branch of ${S('sin')} is the closed interval ${RG('sin')}?`,
      steps: [
        ['sin(±π/2) = ±1 exist, so the endpoints ±π/2 can belong to the restricted sine.', 'They are the angles for x = ±1.'],
        ['tan(±π/2) is not defined, so ±π/2 cannot belong to the restricted tangent.', 'A function cannot be restricted to points where it has no value.'],
        [`So the range of ${S('tan')} is open, and no real number has ${S('tan')} equal to ±π/2.`, 'As x grows, tan⁻¹ x gets close to π/2 but never reaches it.'],
      ],
      answer: `tan is undefined at ±π/2 while sin is defined there; so ${S('tan')} has range ${RG('tan')}, and ${S('sin')} has range ${RG('sin')}.` },
    { id: 'itf01.we4', prompt: `Can sin be restricted to ${SINE_NOT_BRANCHES[0].interval} to get an inverse? What about ${SINE_BRANCHES_CHECKED[0].interval}?`,
      steps: [
        [`${SINE_NOT_BRANCHES[0].interval} has length 2π, and sin(−π) = sin 0 = sin π = 0.`, 'Three angles in the interval share a value.'],
        [`So sin is ${SINE_NOT_BRANCHES[0].oneOne ? '[CHECK FAILED]' : 'not one-one'} there, and no inverse exists on it.`, 'A restriction must be one-one.'],
        [`On ${SINE_BRANCHES_CHECKED[0].interval}, sin decreases from sin(−3π/2) = 1 to sin(−π/2) = −1, passing each value once.`, 'Check the values at both ends and the direction in between.'],
        [`So sin ${SINE_BRANCHES_CHECKED[0].oneOne && SINE_BRANCHES_CHECKED[0].onto ? 'is' : '[CHECK FAILED] is'} a bijection from ${SINE_BRANCHES_CHECKED[0].interval} onto [−1, 1].`, 'This is a branch, though not the principal one.'],
      ],
      answer: `${SINE_NOT_BRANCHES[0].interval}: no, sin is not one-one there. ${SINE_BRANCHES_CHECKED[0].interval}: yes, it gives a (non-principal) branch.` },
    { id: 'itf01.we5', prompt: `Find ${S('sin')}(1/2) and (sin(π/6))⁻¹. Are they the same kind of thing?`,
      steps: [
        [`${S('sin')}(1/2) is the angle in ${RG('sin')} whose sine is 1/2: ${PV('sin', 1, 2)}.`, 'The inverse function returns an angle.'],
        ['(sin(π/6))⁻¹ = 1/sin(π/6) = 1/(1/2) = 2.', 'Here −1 is a power: the reciprocal of a number.'],
        ['One is an angle, the other a number; (sin x)⁻¹ is cosec x.', 'Read the brackets: sin⁻¹ x applies the inverse to x, (sin x)⁻¹ takes the reciprocal of sin x.'],
      ],
      answer: `${S('sin')}(1/2) = ${PV('sin', 1, 2)}, an angle; (sin(π/6))⁻¹ = 2, a number. They are different things.` },
  ],
  g: [
    { id: 'itf01.g1', prompt: `What are the domain and the principal value branch of ${S('cos')}?`, hint: 'Cosine takes values between −1 and 1; it is restricted to where it decreases once.', answer: `Domain ${D('cos')}; branch ${RG('cos')}.`, why: `cos is one-one on ${RG('cos')} and takes every value in ${D('cos')} there.` },
    { id: 'itf01.g2', prompt: `Is ${S('sin')}(−3/2) defined?`, hint: `Look at the domain of ${S('sin')}.`, answer: `No: ${S('sin')}(−3/2) ${defined('sin', -3, 2)} defined.`, why: `−3/2 is not in ${D('sin')}; no angle has sine −3/2.` },
    { id: 'itf01.g3', prompt: `Does the range of ${S('cot')} contain π/2? Does it contain 0?`, hint: 'Check where cot is defined on (0, π).', answer: 'π/2: yes. 0: no.', why: `cot(π/2) = 0, so ${S('cot')} 0 = ${PV('cot', 0)}; cot 0 is not defined, so 0 is not in ${RG('cot')}.` },
  ],
  i: [
    { id: 'itf01.i1', prompt: `Is 0 in the domain of ${S('cosec')}?`, answer: 'No.', why: `The domain is ${D('cosec')}, which leaves out (−1, 1); no angle has cosecant 0.` },
    { id: 'itf01.i2', prompt: `Which of 0 and π/2 lie in the range of ${S('sec')}?`, answer: '0 does; π/2 does not.', why: `sec 0 = 1, so ${S('sec')} 1 = ${PV('sec', 1)}; sec(π/2) is not defined, so π/2 is removed from ${RG('sec')}.` },
    { id: 'itf01.i3', prompt: `Is ${S('sin')} x the same as 1/sin x?`, answer: 'No.', why: `1/sin x is (sin x)⁻¹ = cosec x, a number. ${S('sin')} x is an angle. For example, ${S('sin')}(1/2) = ${PV('sin', 1, 2)}, an angle, while 1/sin(π/6) = 2, a number.` },
    { id: 'itf01.i4', prompt: 'Can sin be inverted on [0, π]?', answer: 'No.', why: `sin is ${SINE_NOT_BRANCHES[1].oneOne ? '[CHECK FAILED]' : 'not one-one'} on [0, π]: sin(π/6) = sin(5π/6) = 1/2.` },
    { id: 'itf01.i5', prompt: `Write the domain of ${S('tan')} and its principal value branch, with the correct brackets.`, answer: `Domain ${D('tan')}; branch ${RG('tan')}.`, why: 'tan takes every real value on the open interval; the endpoints are excluded because tan is undefined at ±π/2.' },
  ],
  td: [
    { id: 'itf01.td1', prompt: `Why is the domain of ${S('sec')} written R − (−1, 1) and not R − {−1, 1}?`,
      reasoning: `R − {−1, 1} would remove only the two numbers −1 and 1 and keep 0 and 1/2, but no angle has secant 0 or 1/2. In fact −1 and 1 must stay: sec π = −1 and sec 0 = 1. What has to go is every x with −1 < x < 1, the open interval (−1, 1). So the domain is R − (−1, 1), which is x ≤ −1 or x ≥ 1.` },
    { id: 'itf01.td2', prompt: 'Why is a branch needed at all? Could the inverse of sin give "all angles with sine 1/2"?',
      reasoning: `A function gives exactly one output for each input. The angles with sine 1/2 are π/6, 5π/6, π/6 + 2π, and so on: infinitely many. A rule that returned all of them would not be a function. Restricting sin to a branch makes it a bijection. Its inverse then picks exactly one of these angles, and for the principal branch that is ${PV('sin', 1, 2)}.` },
  ],
  summary: `A trigonometric function has an inverse only after its domain is restricted to an interval where it is one-one and onto. The principal value branches are ${S('sin')}: ${D('sin')} → ${RG('sin')}; ${S('cos')}: ${D('cos')} → ${RG('cos')}; ${S('cosec')}: ${D('cosec')} → ${RG('cosec')}; ${S('sec')}: ${D('sec')} → ${RG('sec')}; ${S('tan')}: ${D('tan')} → ${RG('tan')}; ${S('cot')}: ${D('cot')} → ${RG('cot')}. The domain contains numbers, and the range contains angles. ${S('sin')} x is the inverse, not 1/sin x.`,
  next: 'Next: finding principal values, such as sin⁻¹(−1/2), and simplifying expressions such as sin⁻¹(sin 3π/5).',
  t: ['Explain why each trigonometric function is restricted before inversion, and state the domain and principal value branch of each inverse function.',
    ['Invertible exactly when bijective (Chapter 1, the invertible-functions lesson)', 'Graphs, domains and ranges of the six trigonometric functions (Class 11)'],
    ['"sine inverse of x", never "sine to the minus one"', '"the angle in [−π/2, π/2] whose sine is x"', '"R minus the open interval from −1 to 1"'],
    ['Do not read or show the §2.1 chapter preview; teach from §2.2 (ERR-03).',
      'The secant and cosecant domain removes the open interval (−1, 1). Write R − (−1, 1), never a set of two points (ERR-11).',
      `§2.2 lists ${branchList.filter((_, k) => !SINE_BRANCHES_CHECKED[k].principal).join(' and ')} as other, non-principal branches of sin⁻¹; the principal branch is [−π/2, π/2]. In the digital source file the first of these is rendered with its second minus sign missing, as an interval of length 2π: an encoding defect (ERR-56), not a branch. Teach it as [−3π/2, −π/2], and never present it as the principal branch.`,
      'Separate "not defined" (outside the domain) from "a value that is not a special angle". sin⁻¹(1/3) exists.',
      'The properties of §2.3 (fragment F2) are optional enrichment and are not part of this lesson.'],
    ['Ask for the domain AND the branch of a named function, with brackets.', 'Ask whether an endpoint belongs, and why.'],
    ['Use the graph of sin from Class 11: shade [−π/2, π/2] and trace each value once.'],
    ['Find a fourth interval on which sin is a bijection onto [−1, 1], and explain why it is not used as the principal branch.']],
  objectives: [
    { unitId: 'C12-ITF-01', objective: 'Explain why a trigonometric function must be restricted to a branch before it has an inverse', requirements: ['I.2#01.a'], explanationIdx: [0, 1, 2], workedExampleIds: ['itf01.we1', 'itf01.we4'], checkIds: ['itf01.i4'] },
    { unitId: 'C12-ITF-01', objective: 'Define each inverse trigonometric function as the inverse of a restricted trigonometric function, in NCERT notation', requirements: ['I.2#01.a'], explanationIdx: [1, 3, 4, 5], workedExampleIds: ['itf01.we3'], checkIds: ['itf01.g1'] },
    { unitId: 'C12-ITF-01', objective: 'State the domain and principal value branch of each of the six functions, with correct endpoints and the disconnected domains', requirements: ['I.2#01.b'], explanationIdx: [3, 4, 5, 7], workedExampleIds: ['itf01.we2'], checkIds: ['itf01.g2', 'itf01.g3', 'itf01.i1', 'itf01.i2', 'itf01.i5'] },
    { unitId: 'C12-ITF-01', objective: 'Distinguish sin⁻¹ x from (sin x)⁻¹ = 1/sin x, and an inverse from a reciprocal', requirements: ['I.2#01.c'], explanationIdx: [6], workedExampleIds: ['itf01.we5'], checkIds: ['itf01.i3'] },
  ],
  mistakes: [
    { id: 'itf01.m1', misconception: 'Reading sin⁻¹ x as 1/sin x.', feedback: 'The −1 names the inverse function. 1/sin x is cosec x; sin⁻¹ x is an angle.' },
    { id: 'itf01.m2', misconception: 'Inverting sin on all of R.', feedback: 'sin repeats its values, so it is not one-one on R. Restrict it to a branch first.' },
    { id: 'itf01.m3', misconception: 'Writing the domain of sec⁻¹ as R − {−1, 1}.', feedback: 'Every x strictly between −1 and 1 must go, and ±1 stay: the domain is R − (−1, 1).' },
    { id: 'itf01.m4', misconception: 'Closing the range of tan⁻¹ at ±π/2.', feedback: 'tan has no value at ±π/2, so the branch is the open interval (−π/2, π/2).' },
    { id: 'itf01.m5', misconception: 'Swapping the domain and the range.', feedback: 'The inverse takes numbers (values of the trigonometric function) and returns angles.' },
  ],
} as unknown as PL);

// ===========================================================================
// C12-ITF-02: principal value branches and principal values.
// ===========================================================================
const sumParts = [PV('tan', 1), PV('cos', -1, 2), PV('sin', -1, 2)];
/** tan⁻¹ 1 + cos⁻¹(−1/2) + sin⁻¹(−1/2), added exactly as multiples of π. */
const SUM = (() => {
  const coef = [principalValue('tan', X(1)), principalValue('cos', X(-1, 2)), principalValue('sin', X(-1, 2))]
    .map((r) => { if (r.kind !== 'value') throw new Error('sum part'); return q(r.angle.piNum, r.angle.piDen); });
  const s = coef.reduce((a, b) => rAdd(a, b));
  return formatAngle(piMultiple(s.num, s.den));
})();

const itf02 = pilotLesson({
  id: ITF02_ID,
  source: { ...section22('Basic Concepts', 'pp2–9 (folios 19–26): principal value branches, the Note on principal values and Examples 1–2; with §2.3 fragment F1 (folio 27: sin(sin⁻¹ x) = x on [−1, 1] and sin⁻¹(sin x) = x on [−π/2, π/2]) and Miscellaneous Example 6 (folio 30: sin⁻¹(sin 3π/5))'),
    sourceLabel: '§2.2 with §2.3 fragment F1 and Miscellaneous Example 6' },
  units: ['C12-ITF-02'],
  prereq: [ITF01_ID],
  assume: ['The domain and principal value branch of each inverse trigonometric function', 'Values of the trigonometric functions at multiples of π/6 and π/4, with their signs in each quadrant (Class 11)', 'The periods of sin, cos and tan'],
  notIntroduce: [['Graphs of the inverse functions', 'C12-ITF-03 (§2.2)'], ['Properties and identities of inverse trigonometric functions', 'optional enrichment (§2.3, fragment F2)']],
  goal: 'You will find the principal value of an inverse trigonometric function at a special value, and simplify expressions such as sin⁻¹(sin 3π/5) by finding the angle in the principal branch.',
  checks: [`State the principal value branch of each of ${S('sin')}, ${S('cos')} and ${S('tan')}.`, 'Give sin, cos and tan of π/6, π/4 and π/3, and their signs in each quadrant.'],
  ifNot: 'Work through the lesson on domains and ranges first, and revise trigonometric values at special angles.',
  vocab: [
    ['principal value', `The value of an inverse trigonometric function that lies in its principal value branch. For example, ${S('sin')}(1/2) = ${PV('sin', 1, 2)}.`],
    ['reference angle', 'The angle between 0 and π/2 whose trigonometric value has the same size as the one given; the branch then decides the sign and the quadrant.'],
  ],
  expl: [
    `To find a principal value, find the ONE angle in the principal branch with the given value. ${S('sin')}(1/2) asks for the angle in ${RG('sin')} whose sine is 1/2. sin(π/6) = 1/2 and π/6 lies in ${RG('sin')}, so ${S('sin')}(1/2) = ${PV('sin', 1, 2)}. Other angles have sine 1/2, such as 5π/6 and 13π/6, but they lie outside the branch, so they are not the principal value.`,
    `For a negative argument, the branch decides the quadrant. sin is negative in ${RG('sin')} only for negative angles, so ${S('sin')}(−1/2) = ${PV('sin', -1, 2)}. It is not 7π/6 or 11π/6: they have sine −1/2 but lie outside the branch. In the same way, ${S('tan')}(−1) = ${PV('tan', -1)}, because tan(−π/4) = −1 and −π/4 lies in ${RG('tan')}.`,
    `For cos⁻¹, cot⁻¹ and sec⁻¹ the branch starts at 0, so a negative argument gives an angle greater than π/2 and at most π, never a negative angle. cos is negative on (π/2, π], and cos(2π/3) = −1/2, so ${S('cos')}(−1/2) = ${PV('cos', -1, 2)}, not −π/3. cot(3π/4) = −1 and 3π/4 lies in ${RG('cot')}, so ${S('cot')}(−1) = ${PV('cot', -1)}. Note that −π/4 is not in ${RG('cot')}.`,
    `For cosec⁻¹ and sec⁻¹, turn the question into one about sin or cos. sec θ = −2 means cos θ = −1/2. In ${RG('sec')} that is θ = 2π/3, so ${S('sec')}(−2) = ${PV('sec', -2)}. cosec θ = −2 means sin θ = −1/2. In ${RG('cosec')} that is θ = −π/6, so ${S('cosec')}(−2) = ${PV('cosec', -2)}.`,
    `"Not defined" and "not a special angle" are different. ${S('sin')} 2 ${defined('sin', 2)} defined: 2 is outside the domain. ${S('sin')}(1/3) ${defined('sin', 1, 3)} defined: it is the angle in ${RG('sin')} whose sine is 1/3. That angle is simply not one of the special angles, so it has no short exact form such as π/6. Its value can only be approximated.`,
    `An inverse cancels a function only on the right set. sin(${S('sin')} x) = x for every x in ${D('sin')}. ${S('sin')} x is the angle in the branch whose sine is x, so its sine is x. Outside ${D('sin')}, ${S('sin')} x is not defined, so the left side is not defined either. The other order needs its own condition: ${S('sin')}(sin θ) = θ only when θ lies in ${RG('sin')}. The output of ${S('sin')} always lies in the branch, so it cannot return an angle outside it.`,
    `Simplify ${S('sin')}(sin θ) by finding the angle in the branch with the same sine. Take θ = 3π/5, which is not in ${RG('sin')}. sin(π − θ) = sin θ, and π − 3π/5 = 2π/5, which IS in ${RG('sin')}. So ${S('sin')}(sin 3π/5) = ${IOF('sin', 3, 5)}, not 3π/5. Negative angles and several turns are handled the same way: sin(−7π/6) = sin(5π/6) = sin(π/6), so ${S('sin')}(sin(−7π/6)) = ${IOF('sin', -7, 6)}.`,
    `The same reasoning works for the other functions, each with its own branch and symmetry. cos(2π − θ) = cos θ, so ${S('cos')}(cos 7π/6) = ${S('cos')}(cos 5π/6) = ${IOF('cos', 7, 6)}. tan repeats every π, so ${S('tan')}(tan 3π/4) = ${S('tan')}(tan(3π/4 − π)) = ${IOF('tan', 3, 4)}. If the inner function has no value, neither does the whole expression: tan(π/2) is not defined, so ${S('tan')}(tan π/2) is not defined.`,
    `Finding a principal value is not the same as solving an equation. The equation sin θ = 1/2 has infinitely many solutions: θ = π/6 + 2nπ and θ = 5π/6 + 2nπ for every integer n (the general solution from Class 11). ${S('sin')}(1/2) is ONE number, ${PV('sin', 1, 2)}: the only solution that lies in ${RG('sin')}. When a question asks for every θ, or for θ in another interval, use the general solution; when it asks for ${S('sin')}, give the principal value.`,
  ],
  rep: ['The table of principal value branches, recalled', 'Each principal value located in its branch, with its quadrant'],
  representationFamilies: ['table:inverse-branches' as never],
  visuals: [ITF_TABLE_RECALL as unknown as Record<string, unknown>],
  we: [
    { id: 'itf02.we1', prompt: `Find ${S('sin')}(−1/2).`,
      steps: [
        ['sin(π/6) = 1/2, so the reference angle is π/6.', 'Find the size first.'],
        [`The branch ${RG('sin')} contains negative angles, and sin is negative there only for θ < 0.`, 'The branch decides the sign.'],
        [`sin(−π/6) = −1/2 and −π/6 lies in ${RG('sin')}.`, 'Check that the answer is in the branch.'],
      ],
      answer: `${S('sin')}(−1/2) = ${PV('sin', -1, 2)}.` },
    { id: 'itf02.we2', prompt: `Find ${S('cos')}(−√3/2).`,
      steps: [
        ['cos(π/6) = √3/2, so the reference angle is π/6.', 'Find the size first.'],
        [`The branch is ${RG('cos')}; cos is negative there for angles in (π/2, π].`, 'A negative argument gives a second-quadrant angle.'],
        ['The angle is π − π/6 = 5π/6, and cos(5π/6) = −√3/2.', 'Check the value and the branch.'],
      ],
      answer: `${S('cos')}(−√3/2) = ${PV('cos', -1, 2, 3)}.` },
    { id: 'itf02.we3', prompt: `Find ${S('cot')}(−1/√3).`,
      steps: [
        ['cot(π/3) = 1/√3, so the reference angle is π/3.', 'Find the size first.'],
        [`The branch is ${RG('cot')}; cot is negative there for angles in (π/2, π).`, 'A negative argument gives a second-quadrant angle.'],
        ['The angle is π − π/3 = 2π/3, and cot(2π/3) = −1/√3.', 'Check the value and the branch.'],
      ],
      answer: `${S('cot')}(−1/√3) = ${PV('cot', -1, 3, 3)}.` },
    { id: 'itf02.we4', prompt: `Find ${S('sin')}(sin 3π/5).`,
      steps: [
        [`3π/5 is not in ${RG('sin')}, so the answer is NOT 3π/5.`, 'Check the branch before cancelling.'],
        ['sin(π − x) = sin x, so sin(3π/5) = sin(2π/5).', 'Look for an angle with the same sine.'],
        [`2π/5 lies in ${RG('sin')}.`, 'This is the angle the inverse returns.'],
      ],
      answer: `${S('sin')}(sin 3π/5) = ${IOF('sin', 3, 5)}.` },
    { id: 'itf02.we5', prompt: `Find ${S('cos')}(cos 7π/6).`,
      steps: [
        [`7π/6 is not in ${RG('cos')}.`, 'So the answer is not 7π/6.'],
        ['cos(2π − x) = cos x, so cos(7π/6) = cos(5π/6).', 'Reflect into [0, π].'],
        [`5π/6 lies in ${RG('cos')}.`, 'This is the principal value.'],
      ],
      answer: `${S('cos')}(cos 7π/6) = ${IOF('cos', 7, 6)}.` },
  ],
  g: [
    { id: 'itf02.g1', prompt: `Find ${S('sin')}(√3/2).`, hint: 'Which special angle has sine √3/2, and is it in the branch?', answer: PV('sin', 1, 2, 3), why: `sin(π/3) = √3/2 and π/3 lies in ${RG('sin')}.` },
    { id: 'itf02.g2', prompt: `Find ${S('cos')}(−1).`, hint: 'Look at the endpoints of [0, π].', answer: PV('cos', -1), why: `cos π = −1 and π lies in ${RG('cos')} (a closed endpoint).` },
    { id: 'itf02.g3', prompt: `Find ${S('tan')}(tan 3π/4).`, hint: 'tan repeats every π.', answer: IOF('tan', 3, 4), why: `tan(3π/4) = tan(3π/4 − π) = tan(−π/4), and −π/4 lies in ${RG('tan')}.` },
  ],
  i: [
    { id: 'itf02.i1', prompt: `Find ${S('sec')}(−2).`, answer: PV('sec', -2), why: `sec θ = −2 means cos θ = −1/2; in ${RG('sec')} that is 2π/3.` },
    { id: 'itf02.i2', prompt: `Find ${S('cosec')}(−2).`, answer: PV('cosec', -2), why: `cosec θ = −2 means sin θ = −1/2; in ${RG('cosec')} that is −π/6.` },
    { id: 'itf02.i3', prompt: `Find ${S('cot')}(−1).`, answer: PV('cot', -1), why: `cot(3π/4) = −1 and 3π/4 lies in ${RG('cot')}. −π/4 is not in the branch.` },
    { id: 'itf02.i4', prompt: `Find ${S('tan')} 1 + ${S('cos')}(−1/2) + ${S('sin')}(−1/2).`, answer: SUM, why: `The three principal values are ${sumParts.join(', ')}; their sum is ${SUM}.` },
    { id: 'itf02.i5', prompt: `Find ${S('sin')}(sin(−7π/6)).`, answer: IOF('sin', -7, 6), why: `sin(−7π/6) = sin(5π/6) = sin(π/6) = 1/2, and π/6 lies in ${RG('sin')}.` },
    { id: 'itf02.i6', prompt: `Is ${S('sec')}(1/2) defined? Is ${S('sin')}(1/3) defined?`, answer: 'The first is not; the second is.', why: `1/2 is outside ${D('sec')}. 1/3 is in ${D('sin')}, so ${S('sin')}(1/3) exists; it is just not a special angle.` },
    { id: 'itf02.i7', prompt: `Find sin(${S('sin')}(1/3)).`, answer: '1/3', why: `1/3 is in ${D('sin')}, so sin(${S('sin')} x) = x applies, even though ${S('sin')}(1/3) itself is not a special angle.` },
    { id: 'itf02.i8', prompt: `Find ${S('tan')}(tan π/2).`, answer: 'It is not defined.', why: 'tan(π/2) has no value, so there is nothing for tan⁻¹ to act on.' },
    { id: 'itf02.i9', prompt: `Solve sin θ = −1/2 for θ in [0, 2π). Then give ${S('sin')}(−1/2).`, answer: `θ = 7π/6 or θ = 11π/6; ${S('sin')}(−1/2) = ${PV('sin', -1, 2)}.`, why: `In [0, 2π), sine is negative in the third and fourth quadrants, at π + π/6 and 2π − π/6. The principal value is the solution in ${RG('sin')}, which is −π/6: it is not in [0, 2π) at all.` },
    { id: 'itf02.i10', prompt: `Find ${S('sin')}(sin 7π/6).`, answer: IOF('sin', 7, 6), why: `sin(7π/6) = −1/2, and the angle in ${RG('sin')} with sine −1/2 is −π/6, not 7π/6.` },
  ],
  td: [
    { id: 'itf02.td1', prompt: `A student writes ${S('cot')}(−1) = −π/4. Explain the error.`,
      reasoning: `cot(−π/4) = −1 is true, but −π/4 is not in the principal value branch ${RG('cot')} of ${S('cot')}. The principal value must lie in the branch. cot(3π/4) = −1 and 3π/4 is in ${RG('cot')}, so ${S('cot')}(−1) = ${PV('cot', -1)}. Thinking of cot⁻¹ x as tan⁻¹(1/x) gives the wrong answer for negative x for the same reason: tan⁻¹ returns angles in ${RG('tan')}.` },
    { id: 'itf02.td2', prompt: `"${S('sin')}(sin θ) = θ, because inverse and function cancel." When is this true?`,
      reasoning: `Only when θ lies in ${RG('sin')}. ${S('sin')} always returns an angle in that branch, so it can return θ only if θ is there. For θ = 3π/5, sin θ = sin(2π/5) and ${S('sin')}(sin θ) = ${IOF('sin', 3, 5)} ≠ 3π/5. The other order, sin(${S('sin')} x) = x, holds for every x in ${D('sin')} and is undefined outside it.` },
  ],
  summary: `A principal value is the one angle in the principal branch with the given value: find the reference angle, then use the branch to choose the quadrant. For cos⁻¹, cot⁻¹ and sec⁻¹, a negative argument gives an angle greater than π/2 and at most π. sin(${S('sin')} x) = x needs x ∈ ${D('sin')}, and ${S('sin')}(sin θ) = θ needs θ ∈ ${RG('sin')}. Otherwise, find the angle in the branch with the same value, as in ${S('sin')}(sin 3π/5) = ${IOF('sin', 3, 5)}.`,
  next: 'Next: the graphs of the inverse trigonometric functions, as reflections of the restricted graphs in the line y = x.',
  t: ['Find principal values at special arguments, and simplify a function composed with an inverse, using the branch.',
    ['The principal value branches (previous lesson)', 'Special-angle values, quadrant signs and periods (Class 11)'],
    ['"the angle in the branch whose sine is…"', '"reference angle, then quadrant from the branch"', '"cancel only inside the branch"'],
    ['Insist that every answer is checked against the branch; most errors are angles outside it.',
      'cot⁻¹ x is not tan⁻¹(1/x) for negative x; the branches differ.',
      'Keep "not defined" separate from "not a special angle": sin⁻¹(1/3) exists.',
      'Exercise items from the textbook may be used, but cite them by their own numbers (10 to 15), never by a stale instruction line (ERR-12).',
      'The identities of §2.3 (fragment F2) are optional enrichment and are not part of this lesson.'],
    ['Ask for the branch before the value.', 'Ask whether an expression is defined before simplifying it.'],
    ['Draw the unit circle with the branch shaded; mark the reference angle and reflect it into the branch.'],
    [`Find ${S('cos')}(cos 13π/6) and ${S('tan')}(tan 7π/6), and explain each step.`]],
  objectives: [
    { unitId: 'C12-ITF-02', objective: 'Define the principal value of an inverse trigonometric function as the value in its principal value branch', requirements: ['I.2#02.a'], explanationIdx: [0, 4, 8], workedExampleIds: ['itf02.we1'], checkIds: ['itf02.g1', 'itf02.i6', 'itf02.i9'] },
    { unitId: 'C12-ITF-02', objective: 'Find principal values at special arguments, including negative arguments and the reciprocal functions', requirements: ['I.2#02.b'], explanationIdx: [1, 2, 3], workedExampleIds: ['itf02.we2', 'itf02.we3'], checkIds: ['itf02.g2', 'itf02.i1', 'itf02.i2', 'itf02.i3', 'itf02.i4'] },
    { unitId: 'C12-ITF-02', objective: 'Use f(f⁻¹(x)) = x only for x in the domain, and f⁻¹(f(θ)) = θ only for θ in the branch; simplify expressions such as sin⁻¹(sin 3π/5)', requirements: ['I.2#02.b'], explanationIdx: [5, 6, 7], workedExampleIds: ['itf02.we4', 'itf02.we5'], checkIds: ['itf02.g3', 'itf02.i5', 'itf02.i7', 'itf02.i8', 'itf02.i10'] },
  ],
  mistakes: [
    { id: 'itf02.m1', misconception: 'Giving an angle outside the principal branch, such as cos⁻¹(−1/2) = −π/3 or cot⁻¹(−1) = −π/4.', feedback: 'Every principal value must lie in its branch: [0, π] for cos⁻¹ and (0, π) for cot⁻¹, so never a negative angle.' },
    { id: 'itf02.m2', misconception: 'Cancelling sin⁻¹(sin θ) to θ for every θ.', feedback: 'It holds only for θ in [−π/2, π/2]. Otherwise find the angle in the branch with the same sine.' },
    { id: 'itf02.m3', misconception: 'Computing cot⁻¹ x as tan⁻¹(1/x).', feedback: 'For negative x this gives a negative angle, outside (0, π). Use the branch of cot⁻¹ directly.' },
    { id: 'itf02.m4', misconception: 'Calling sin⁻¹(1/3) "undefined" because it is not a special angle.', feedback: '1/3 is in the domain, so the angle exists. It just has no short exact form.' },
    { id: 'itf02.m5', misconception: 'Giving every solution of sin θ = x when asked for sin⁻¹ x, or only the principal value when asked to solve the equation.', feedback: 'sin⁻¹ x is one number in [−π/2, π/2]; an equation has a family of solutions.' },
  ],
} as unknown as PL);

/** Stage B artifacts (C12-ITF-01, C12-ITF-02). */
export const C12_ITF_STAGE_B: AuthoredSection[] = [itf01, itf02];

// ===========================================================================
// Every typed mandatory check of the Stage B units, with its evidence.
// ===========================================================================
export const C12_ITF_SAFEGUARDS_B: AppliedSafeguard[] = [
  { unitId: 'C12-ITF-01', type: 'ERRATUM', ref: 'ERR-03', artifactId: ITF01_ID, appliedAs: 'TEXT', evidence: 'Do not read or show the §2.1 chapter preview',
    note: 'no chapter preview is reproduced; §2.1 is used only for its recall that an inverse needs a bijection, which the lesson authors itself' },
  { unitId: 'C12-ITF-01', type: 'ERRATUM', ref: 'ERR-11', artifactId: ITF01_ID, appliedAs: 'TEXT', evidence: 'This removes the open interval (−1, 1), not just the two points −1 and 1',
    note: 'the secant and cosecant domain is authored as R − (−1, 1) from BRANCH_TABLE; the printed two-point form is never reproduced' },
  { unitId: 'C12-ITF-01', type: 'ERRATUM', ref: 'ERR-56', artifactId: ITF01_ID, appliedAs: 'MODEL', evidence: 'inverseTrig: sineIsOneOneOn, sineIsOntoMinusOneToOneOn',
    note: `the non-principal branch is authored as ${SINE_BRANCHES_CHECKED[0].interval}, checked by the model; the digital rendering is not reused` },
  { unitId: 'C12-ITF-01', type: 'UNRESOLVED_SOURCE_ELEMENT', ref: 'ERR-56', artifactId: ITF01_ID, appliedAs: 'MODEL', evidence: 'inverseTrig: sineIsOneOneOn',
    note: 'each listed branch is checked: sineIsOneOneOn and sineIsOntoMinusOneToOneOn hold for all three, and fail for the rendered interval of length 2π' },
  { unitId: 'C12-ITF-01', type: 'DOMAIN_RESTRICTION', ref: 'C12-ITF-01', artifactId: ITF01_ID, appliedAs: 'MODEL', evidence: 'inverseTrig: inDomain',
    note: 'domains [−1, 1], R and R − (−1, 1) are stated in the lesson and enforced by inDomain, which returns outside_domain rather than a value' },
  { unitId: 'C12-ITF-01', type: 'REQUIRED_REPRESENTATION', ref: 'L-2.TABLE', artifactId: ITF01_ID, appliedAs: 'VISUAL', evidence: 'itf01_branch_table',
    note: 'all six rows of the table, each cell read from BRANCH_TABLE (buildInverseBranchTable); rendered as an HTML table' },
  { unitId: 'C12-ITF-01', type: 'ARCHITECTURE_DEPENDENCY', ref: 'principal-value branches of inverse trigonometric functions', artifactId: ITF01_ID, appliedAs: 'MODEL',
    evidence: 'inverseTrig: branchOf, inDomain, inPrincipalRange', note: 'the branch table is the single source; the interval sets carry open, closed and excluded endpoints without Infinity' },
  { unitId: 'C12-ITF-02', type: 'ERRATUM', ref: 'ERR-12', artifactId: ITF02_ID, appliedAs: 'TEXT', evidence: 'cite them by their own numbers (10 to 15)',
    note: 'no exercise is cited in student text; the teacher note names the items by their actual numbers and never repeats the stale instruction line' },
  { unitId: 'C12-ITF-02', type: 'ERRATUM', ref: 'ERR-56', artifactId: ITF02_ID, appliedAs: 'MODEL', evidence: 'inverseTrig: inverseOfForward, inPrincipalRange',
    note: 'principal values are computed only in the principal branches of BRANCH_TABLE; no alternative branch is used for a principal value' },
  { unitId: 'C12-ITF-02', type: 'UNRESOLVED_SOURCE_ELEMENT', ref: 'ERR-56', artifactId: ITF02_ID, appliedAs: 'MODEL', evidence: 'inverseTrig: inPrincipalRange',
    note: 'every principal value is checked against its branch (inPrincipalRange) by the evaluator itself' },
  { unitId: 'C12-ITF-02', type: 'DOMAIN_RESTRICTION', ref: 'C12-ITF-02', artifactId: ITF02_ID, appliedAs: 'TEXT', evidence: 'only when θ lies in',
    note: 'both cancellation facts are stated with their conditions; inverseOfForward returns θ only when equalsInput is true, and forward_undefined at asymptotic points' },
  { unitId: 'C12-ITF-02', type: 'REQUIRED_REPRESENTATION', ref: 'L-2.TABLE', artifactId: ITF02_ID, appliedAs: 'VISUAL', evidence: 'itf02_branch_table',
    note: 'the table is shown again so that every principal value can be checked against its branch' },
  { unitId: 'C12-ITF-02', type: 'ARCHITECTURE_DEPENDENCY', ref: 'principal-value branches of inverse trigonometric functions', artifactId: ITF02_ID, appliedAs: 'MODEL',
    evidence: 'inverseTrig: principalValue, inverseOfForward, forwardOfInverse', note: 'exact principal values and exact periodic reduction; results are tagged and never NaN' },
];


// ===========================================================================
// C12-ITF-03: graphs of the inverse trigonometric functions (NCERT Fig 2.1–2.6).
// ===========================================================================
/** One graph per function, in the figure order of §2.2. Every point is checked by validateInverseTrigGraph. */
export const ITF03_GRAPHS: Record<InverseName, InverseTrigGraphSpec> = {
  sin: buildInverseTrigGraph('itf03_fig_sin', 'sin'),
  cos: buildInverseTrigGraph('itf03_fig_cos', 'cos'),
  cosec: buildInverseTrigGraph('itf03_fig_cosec', 'cosec'),
  sec: buildInverseTrigGraph('itf03_fig_sec', 'sec'),
  tan: buildInverseTrigGraph('itf03_fig_tan', 'tan'),
  cot: buildInverseTrigGraph('itf03_fig_cot', 'cot'),
};
/** NCERT figure → the verified equivalent in this lesson. */
export const ITF03_FIGURE_MAP: Array<{ figure: string; fn: InverseName; visualId: string }> =
  (['sin', 'cos', 'cosec', 'sec', 'tan', 'cot'] as InverseName[]).map((fn) => ({ figure: ITF03_GRAPHS[fn].figureRef, fn, visualId: ITF03_GRAPHS[fn].id }));

const itf03 = pilotLesson({
  id: ITF03_ID,
  source: section22('Basic Concepts', 'pp2–8 (folios 19–25): Remarks (i)–(ii) on folio 20 (the graph of an inverse is the reflection in y = x, obtained by interchanging the axes) and Fig 2.1–2.6'),
  units: ['C12-ITF-03'],
  prereq: [ITF01_ID],
  assume: ['The domain and principal value branch of each inverse trigonometric function', 'The graphs of the six trigonometric functions, with their asymptotes (Class 11)', 'Plotting points (a, b) on coordinate axes'],
  notIntroduce: [['Properties and identities of inverse trigonometric functions', 'optional enrichment (§2.3, fragment F2)']],
  goal: 'You will sketch the graph of an inverse trigonometric function by reflecting the restricted trigonometric graph in the line y = x, and read its domain, range, endpoints and asymptotes from the graph.',
  checks: ['State the principal value branch of each inverse trigonometric function.', 'Sketch y = sin x and y = tan x, with the asymptotes of tan x.'],
  ifNot: 'Work through the lesson on domains and ranges first, and revise the trigonometric graphs.',
  vocab: [
    ['reflection in y = x', 'The map that sends each point (a, b) to (b, a); on axes with equal scales it mirrors the plane in the line y = x.'],
    ['asymptote', 'A line that a graph gets closer and closer to as it runs off to infinity; on the graphs of this lesson the curve never reaches it. It is drawn as a guide; it is not part of the graph.'],
    ['closed endpoint', 'An end of a graph that belongs to it, drawn as a filled dot.'],
  ],
  expl: [
    `If the point (a, b) lies on y = f(x), then f(a) = b, so f⁻¹(b) = a and the point (b, a) lies on y = f⁻¹(x). Swapping the two coordinates of every point turns the graph of f into the graph of f⁻¹. On axes with the SAME scale, swapping coordinates is the reflection in the line y = x. That is why the graphs here use one scale for both axes.`,
    `Reflect only the restricted function. Reflecting the whole graph of y = sin x would give a curve with many points above each x between −1 and 1: (1/2, π/6), (1/2, 5π/6), (1/2, 13π/6) and so on. That curve is not the graph of a function. Only the piece on the principal branch ${RG('sin')} is reflected; the rest of y = sin x is drawn faintly and has no image.`,
    `y = ${S('sin')} x is the reflection of y = sin x on ${RG('sin')}. It rises from the filled dot (−1, −π/2) to the filled dot (1, π/2) and passes through the origin. Nothing is drawn for x < −1 or x > 1, because ${S('sin')} is not defined there. y = ${S('cos')} x is the reflection of y = cos x on ${RG('cos')}. It falls from (−1, π) to (1, 0) and crosses the y-axis at (0, ${PV('cos', 0)}).`,
    `tan has vertical asymptotes at x = ±π/2, so its reflection has HORIZONTAL asymptotes y = ±π/2. y = ${S('tan')} x is defined for every x and rises from near −π/2 to near π/2, but it never reaches either line. That is why the range ${RG('tan')} is open. In the same way, y = ${S('cot')} x falls from near π to near 0 between the horizontal asymptotes y = π and y = 0, with ${S('cot')} 0 = ${PV('cot', 0)}.`,
    `y = ${S('sec')} x has two pieces, one for x ≤ −1 and one for x ≥ 1, and nothing between −1 and 1. Its domain ${D('sec')} is in two pieces. The right piece starts at the filled dot (1, 0) and rises towards the asymptote y = π/2; the left piece starts at (−1, π) and falls towards it. Neither reaches it, because π/2 is removed from the range ${RG('sec')}. y = ${S('cosec')} x also has two pieces, starting at (1, π/2) and (−1, −π/2) and approaching y = 0, which is removed from ${RG('cosec')}.`,
    `Read the domain and range from the graph. The domain is the set of x-values the graph covers, and the range is the set of y-values it covers. A filled dot belongs to the graph, so its coordinate is included. An asymptote does not belong, so its value is excluded. The graph never crosses a gap: where the function is undefined, the curve stops.`,
  ],
  rep: ['The six graphs of NCERT Fig 2.1–2.6 as verified equivalents: each restricted function, its inverse and the line y = x on equal axes'],
  representationFamilies: ['graph:inverse-trig' as never],
  visuals: ITF03_FIGURE_MAP.map((m) => ITF03_GRAPHS[m.fn] as unknown as Record<string, unknown>),
  we: [
    { id: 'itf03.we1', prompt: 'The point (π/6, 1/2) lies on y = sin x. Which point does it give on the graph of y = sin⁻¹ x?',
      steps: [
        ['π/6 lies in the principal branch [−π/2, π/2], so the point is on the restricted graph.', 'Only restricted points are reflected.'],
        ['Swap the coordinates: (1/2, π/6).', 'Reflection in y = x swaps x and y.'],
        [`Check: ${S('sin')}(1/2) = ${PV('sin', 1, 2)}.`, 'The reflected point lies on the inverse graph.'],
      ],
      answer: '(1/2, π/6).' },
    { id: 'itf03.we2', prompt: `Read the domain and range of ${S('cos')} from its graph.`,
      steps: [
        ['The graph runs from x = −1 to x = 1, with filled dots at both ends.', 'The ends belong to the graph.'],
        ['Its y-values run from 0 (at x = 1) up to π (at x = −1), again with filled ends.', 'Read the lowest and highest points.'],
      ],
      answer: `Domain ${D('cos')}; range ${RG('cos')}.` },
    { id: 'itf03.we3', prompt: 'The point (5π/6, 1/2) is on y = sin x. Why is (1/2, 5π/6) NOT on the graph of y = sin⁻¹ x?',
      steps: [
        ['5π/6 is outside the principal branch [−π/2, π/2].', 'That part of y = sin x is not reflected.'],
        [`The inverse already gives ${S('sin')}(1/2) = ${PV('sin', 1, 2)}; a second point above x = 1/2 would give two outputs.`, 'A function has one output for each input.'],
      ],
      answer: '5π/6 is not in the principal branch, so the point is not reflected; sin⁻¹(1/2) is π/6 only.' },
    { id: 'itf03.we4', prompt: `Describe the graph of y = ${S('sec')} x.`,
      steps: [
        [`Its domain is ${D('sec')}: one piece for x ≤ −1 and one for x ≥ 1.`, 'There is nothing between −1 and 1.'],
        ['The pieces start at the filled dots (1, 0) and (−1, π).', 'sec 0 = 1 and sec π = −1, reflected.'],
        ['Both pieces approach the line y = π/2 without reaching it.', 'π/2 is removed from the range, because sec is undefined at π/2.'],
      ],
      answer: `Two pieces, from (1, 0) and (−1, π), each approaching the asymptote y = π/2; range ${RG('sec')}.` },
  ],
  g: [
    { id: 'itf03.g1', prompt: 'The point (π/4, 1) lies on y = tan x. Which point lies on y = tan⁻¹ x?', hint: 'Is π/4 in the branch? Then swap.', answer: '(1, π/4)', why: `π/4 lies in ${RG('tan')}, so swap the coordinates; indeed ${S('tan')} 1 = ${PV('tan', 1)}.` },
    { id: 'itf03.g2', prompt: 'Does the graph of y = tan⁻¹ x ever reach the line y = π/2?', hint: 'Is tan defined at π/2?', answer: 'No.', why: 'tan has no value at π/2, so π/2 is not in the range of tan⁻¹; y = π/2 is an asymptote.' },
    { id: 'itf03.g3', prompt: 'Where does the graph of y = cos⁻¹ x cross the y-axis?', hint: 'Put x = 0.', answer: `At (0, ${PV('cos', 0)}).`, why: `${S('cos')} 0 = ${PV('cos', 0)}, because cos(π/2) = 0 and π/2 lies in ${RG('cos')}.` },
  ],
  i: [
    { id: 'itf03.i1', prompt: 'Is the origin on the graph of y = cot⁻¹ x?', answer: 'No.', why: `${S('cot')} 0 = ${PV('cot', 0)}, so the graph crosses the y-axis at (0, π/2); 0 is not in the range ${RG('cot')}.` },
    { id: 'itf03.i2', prompt: 'Does the graph of y = sec⁻¹ x have a point with x = 1/2?', answer: 'No.', why: `1/2 is not in the domain ${D('sec')}, so nothing is drawn there.` },
    { id: 'itf03.i3', prompt: 'Where does the left piece of y = cosec⁻¹ x start, and is that point on the graph?', answer: '(−1, −π/2), a filled dot: yes.', why: `cosec(−π/2) = −1 and −π/2 is in ${RG('cosec')}, so ${S('cosec')}(−1) = ${PV('cosec', -1)}.` },
    { id: 'itf03.i4', prompt: 'Why do these graphs use the same scale on both axes?', answer: 'So that swapping coordinates is a reflection in y = x.', why: 'With different scales the swapped graph is still the inverse, but it no longer looks like the mirror image in y = x.' },
    { id: 'itf03.i5', prompt: 'If the whole graph of y = sin x were reflected in y = x, would the result be the graph of a function?', answer: 'No.', why: 'Each x between −1 and 1 would have infinitely many points above it, such as (1/2, π/6) and (1/2, 5π/6).' },
  ],
  td: [
    { id: 'itf03.td1', prompt: 'Explain why y = tan⁻¹ x has two horizontal asymptotes.',
      reasoning: 'Restricted to (−π/2, π/2), tan x grows without bound as x approaches π/2 from below, and falls without bound as x approaches −π/2 from above: the lines x = ±π/2 are vertical asymptotes. Reflecting in y = x swaps x and y, so a vertical line x = π/2 becomes the horizontal line y = π/2, and likewise for −π/2. So tan⁻¹ x gets closer and closer to π/2 for large positive x and to −π/2 for large negative x, without reaching either.' },
  ],
  summary: 'The graph of an inverse trigonometric function is the reflection in y = x of the trigonometric graph RESTRICTED to its principal branch; the rest of the trigonometric graph is not reflected. On equal axes, a point (a, b) of the restricted graph gives the point (b, a) of the inverse. Read the domain from the x-values and the range from the y-values. Filled endpoints belong to the graph; asymptotes do not, and the graph stops wherever the function is undefined.',
  next: 'This completes the inverse trigonometric functions of §2.2. The properties in §2.3 are optional enrichment.',
  t: ['Sketch each inverse trigonometric graph as the reflection of the restricted graph in y = x, and read its domain, range, endpoints and asymptotes.',
    ['The principal value branches', 'The trigonometric graphs and their asymptotes (Class 11)'],
    ['"swap the coordinates"', '"reflect only the restricted piece"', '"the asymptote is a guide line, not part of the graph"'],
    ['Draw on squared paper with the same scale on both axes before reflecting; otherwise the mirror image is distorted.',
      'Only the principal branch is drawn for each inverse. Showing the reflection of the whole graph of sin x is a non-example, not a graph of sin⁻¹.',
      'Each figure here is a verified equivalent of NCERT Fig 2.1–2.6: the restricted function, its inverse and the line y = x on common axes, with the same ticks.',
      'Scope: the unit objective concerns the graphs of sin⁻¹, cos⁻¹ and tan⁻¹. The other three graphs are shown because Fig 2.3, 2.4 and 2.6 are required representations; their checks are practice in reading a graph, not extra assessed content.'],
    ['Give a point on the restricted graph and ask for the point on the inverse.', 'Ask which endpoints are filled and which lines are asymptotes.'],
    ['Trace the restricted piece of y = sin x on tracing paper, flip it about y = x, and compare.'],
    [`Sketch y = ${S('cot')} x and y = ${S('tan')} x on the same axes and describe how they are related.`]],
  objectives: [
    { unitId: 'C12-ITF-03', objective: 'Sketch the graph of an inverse trigonometric function as the reflection in y = x of the restricted trigonometric graph, drawing only the principal branch', requirements: ['I.2#03.a'], explanationIdx: [0, 1], workedExampleIds: ['itf03.we1', 'itf03.we3'], checkIds: ['itf03.g1', 'itf03.i4', 'itf03.i5'] },
    { unitId: 'C12-ITF-03', objective: 'Read the domain, range, endpoints and asymptotes of sin⁻¹, cos⁻¹ and tan⁻¹ from their graphs, and of cosec⁻¹, sec⁻¹ and cot⁻¹ from the required figures', requirements: ['I.2#03.a'], explanationIdx: [2, 3, 4, 5], workedExampleIds: ['itf03.we2', 'itf03.we4'], checkIds: ['itf03.g2', 'itf03.g3', 'itf03.i1', 'itf03.i2', 'itf03.i3'] },
  ],
  mistakes: [
    { id: 'itf03.m1', misconception: 'Reflecting the whole trigonometric graph.', feedback: 'Only the restricted piece is reflected; the whole reflection is not a function.' },
    { id: 'itf03.m2', misconception: 'Drawing the asymptote as part of the graph, or letting the curve touch it.', feedback: 'The curve approaches the line but never reaches it; the line is only a guide.' },
    { id: 'itf03.m3', misconception: 'Joining the two pieces of sec⁻¹ or cosec⁻¹ across −1 < x < 1.', feedback: 'Those x-values are not in the domain; the graph has a gap there.' },
    { id: 'itf03.m4', misconception: 'Using different scales on the two axes and expecting a mirror image.', feedback: 'Swapping coordinates is a reflection in y = x only when both axes use the same scale.' },
  ],
} as unknown as PL);

/** Stage C artifact (C12-ITF-03). */
export const C12_ITF_STAGE_C: AuthoredSection[] = [itf03];

export const C12_ITF_SAFEGUARDS_C: AppliedSafeguard[] = [
  { unitId: 'C12-ITF-03', type: 'DOMAIN_RESTRICTION', ref: 'C12-ITF-03', artifactId: ITF03_ID, appliedAs: 'TEXT', evidence: 'Only the principal branch is drawn for each inverse',
    note: 'stated in the lesson and enforced by validateInverseTrigGraph: every restricted point lies in the branch, every inverse point maps back into it, and the rest of the graph is context that is never reflected' },
  ...ITF03_FIGURE_MAP.map((m): AppliedSafeguard => ({ unitId: 'C12-ITF-03', type: 'REQUIRED_REPRESENTATION', ref: m.figure, artifactId: ITF03_ID, appliedAs: 'VISUAL', evidence: m.visualId,
    note: `${m.figure} as a verified equivalent: y = ${m.fn} x on its principal branch, y = ${notation(m.fn)} x and the line y = x on equal axes, with the inventoried ticks that fall inside its window (numbers ±1, ±2 and multiples of π/2), closed endpoints and asymptotes` })),
  { unitId: 'C12-ITF-03', type: 'ARCHITECTURE_DEPENDENCY', ref: 'principal-value branches of inverse trigonometric functions', artifactId: ITF03_ID, appliedAs: 'MODEL',
    evidence: 'inverseTrig: buildInverseTrigGraph, validateInverseTrigGraph, approximateInverse, approximateForward', note: 'the branch table drives the sampled pieces; the reflection is checked point by point, not constructed' },
];

export const CH02_ORDER: string[] = [ITF01_ID, ITF02_ID, ITF03_ID];

// ===========================================================================
// Granularity decisions for this batch, with measured evidence. They are teaching decisions, not
// artifact-count targets; C12-Q4 stays OPEN.
// ===========================================================================
const byUnitC = (arts: AuthoredSection[], u: string) => arts.filter((a) => (a.canonicalUnitIds ?? []).includes(u));
const checksOfC = (x: AuthoredSection) => x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length;
const summaryOfC = (xs: AuthoredSection[]) => xs.map((x) => ({ id: x.contentArtifactId, explanation: x.explanation.length,
  workedExamples: x.workedExamples.length, checks: checksOfC(x), visuals: x.visuals.length, objectives: (x.objectivesTaught ?? []).length,
  requirements: [...new Set((x.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []))].sort(),
  prerequisites: x.sequence.prerequisiteSectionIds }));

export const GRANULARITY_DECISIONS_C128: GranularityDecision[] = [
  {
    id: 'GD-C12-ITF0102', units: ['C12-ITF-01', 'C12-ITF-02'],
    question: 'ITF-01 (domains and ranges) and ITF-02 (principal values) share one section (§2.2) and one table. Should they share one artifact?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: [
      'Sharing was evaluated, because both units read the same branch table and the same section. It was not adopted. The two units ask for different actions: ITF-01 asks why and where each function is restricted, a conceptual reading of domains, ranges and endpoints. ITF-02 asks for a computation, the one angle in the branch, and for the conditions under which an inverse cancels its function. The decomposition split them for this reason, and CBSE lists them as separate requirements (I.2#01, I.2#02).',
      'ITF-02 needs ITF-01: a principal value is defined by its branch. So the principal-values artifact lists the domains artifact as its prerequisite and only recalls the table; no domain or range is taught twice.',
      'A shared artifact would hold fifteen explanation paragraphs, ten worked examples and over twenty checks in one lesson, with the conceptual restriction argument and the cancellation conditions in one "Try it" stage (see measured.sharedCandidate).',
      'No multiple-unit-to-one-artifact implementation is manufactured to close C12-Q4; it stays OPEN.',
    ],
    measure: (arts) => {
      const a = [...byUnitC(arts, 'C12-ITF-01'), ...byUnitC(arts, 'C12-ITF-02')];
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfC(a)],
        ['sharedCandidate', { explanation: a.reduce((n, x) => n + x.explanation.length, 0), workedExamples: a.reduce((n, x) => n + x.workedExamples.length, 0),
          checks: a.reduce((n, x) => n + checksOfC(x), 0) }],
        ['onePerUnit', a.every((x) => (x.canonicalUnitIds ?? []).length === 1)]];
    },
  },
  {
    id: 'GD-C12-ITF03', units: ['C12-ITF-03'],
    question: 'Should the six graphs (Fig 2.1–2.6) be one artifact, or should each graph join the lesson where its function is defined?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: [
      'The unit has one action, reflecting a restricted graph in y = x and reading it, applied to six functions. The six graphs share that action and that representation, so one artifact teaches it once and practises it six times.',
      'Moving the graphs into ITF-01 was evaluated and not adopted. ITF-01 already holds the table and the restriction argument. The graphs are a different representation (the decomposition split them for that reason), and they need the branches first: the artifact lists ITF-01 as its prerequisite.',
      'Granularity question C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const a = byUnitC(arts, 'C12-ITF-03');
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfC(a)],
        ['graphs', a.flatMap((x) => (x.visuals as Array<{ type?: string; id?: string }>).filter((v) => v.type === 'inverse_trig_graph').map((v) => v.id))]];
    },
  },
];

/** Every applied safeguard of the Chapter 2 batch. */
export const C12_ITF_SAFEGUARDS: AppliedSafeguard[] = [...C12_ITF_SAFEGUARDS_B, ...C12_ITF_SAFEGUARDS_C];

/** Every authored Chapter 2 artifact, in teaching order. */
export const CLASS12_INVERSE_TRIG_SECTIONS: readonly AuthoredSection[] = [...C12_ITF_STAGE_B, ...C12_ITF_STAGE_C];
