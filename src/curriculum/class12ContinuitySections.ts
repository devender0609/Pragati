// ===========================================================================
// v0.84.0-c12.26 checkpoint 134 — CLASS 12 CALCULUS PILOT: CONTINUITY AND DIFFERENTIABILITY (C12-CTY-01 to C12-CTY-03).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT (C12-Q18), for these three units only. Built like the earlier
// batches (pilotLesson):
//   * every value, one-sided limit, continuity verdict and one-sided derivative quoted in a lesson is COMPUTED by
//     continuity.ts on typed expressions (calculusExpression.ts) with exact rationals; prose quotes the model, it never
//     types a result. Tables of values are shown only as illustrations: they never decide a limit;
//   * a domain restriction is never lost: a rule simplified by cancelling a factor is a DIFFERENT function unless the
//     excluded point is kept out (cancelCommonFactor keeps it out);
//   * graphs are drawn from the model (continuityFigures.ts): filled and open points are decided exactly and no branch
//     is joined across a break;
//   * explanations, examples and checks are original; NCERT is cited by section and folio. Printed figure and text
//     errors (ERR-19, ERR-20, ERR-21) are corrected as PRAGATI_PROPOSED corrections — never as official NCERT errata;
//   * the trigonometric continuity examples of §5.2.1 are cited, not computed: the pilot's checker handles polynomial,
//     rational, modulus and greatest-integer rules only (docs/CALCULUS_PILOT_SCOPE.md);
//   * status is `authored_draft`. Nothing is reviewed by a human or published.
// Stage B: CTY-01 (continuity at a point), CTY-02 (continuous functions; algebra and composition).
// Stage C: CTY-03 (differentiability and its relation to continuity).
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import { INSPECTED, PART_I, type AppliedSafeguard, type GranularityDecision, pilotLesson } from './class12PilotSections';
import { type ExpressionFunction, add, abs, div, floor, fn, formatExpr, mul, neg, num, pow, sub, v, compose, combine, evaluateExpr } from './calculusExpression';
import {
  type LimitState, type RealFn, above, algebraCertificate, at, below, between, cancelCommonFactor, continuityAt, continuityOnDomain,
  excludedPointsIn, limitAt, oneSidedLimit, piecewise, valueAt, differentiabilityAt, oneSidedDerivative, differenceQuotient, type DerivativeState,
} from './continuity';
import { continuityGraph, definitionLines } from './continuityFigures';
import { type Rational, exact, formatExactMath } from './exactRational';

export const CH05 = 'ncert_lemh1_ch05';
const TITLES: Record<string, string> = { '5.2': 'Continuity', '5.3': 'Differentiability' };
/** NCERT Class XII Part I, lemh105.pdf: folio = PDF page + 103. */
export const ctySource = (sub: string, folio: number, label: string, ref: string): AuthoredSection['source'] => {
  const parent = sub.split('.').slice(0, 2).join('.');
  return {
    officialChapterId: CH05, officialSectionId: `ncert_lemh1_s${parent.replace('.', '_')}`,
    ...(sub !== parent ? { officialSubsectionNumber: sub } : {}),
    sectionNumber: parent, exactTitle: TITLES[parent], startPage: folio, textbook: PART_I, inspectionDate: INSPECTED,
    sourceLabel: label, sourceReference: `${ref}; class12-source/inspection/readings/ch05.json`,
  };
};

export const CTY01_ID = 'ncert_lemh1_s5_2_continuity_point_lesson';
export const CTY02_ID = 'ncert_lemh1_s5_2_1_continuous_functions_lesson';
export const CTY03_ID = 'ncert_lemh1_s5_3_differentiability_lesson';
const REL05_ID = 'ncert_lemh1_s1_4_f1_composition_lesson';
const C11_INTUITIVE_LIMIT = 'ncert_kemh1_s12_3_intuitive_limit_lesson';
const C11_POLY_RATIONAL_LIMIT = 'ncert_kemh1_s12_3_1_polynomial_rational_lesson';
const C11_FIRST_PRINCIPLES = 'ncert_kemh1_s12_5_first_principles_lesson';

// ---------------------------------------------------------------------------- quoting the model
const x = v('x');
const R = (n: number, d = 1): Rational => exact(n, d);
const fmt = formatExactMath;
/** a limit state in words: a real number, +∞/−∞ (named, not real numbers), or why there is none */
export function limText(L: LimitState): string {
  switch (L.kind) {
    case 'FINITE': return fmt(L.value);
    case 'POSITIVE_INFINITY': return '+∞';
    case 'NEGATIVE_INFINITY': return '−∞';
    case 'DOES_NOT_EXIST': return `no limit (left ${limText(L.left)}, right ${limText(L.right)})`;
    case 'NOT_DEFINED_NEAR': return 'not defined on that side';
    default: throw new Error(`continuity lesson: a limit the model could not decide was quoted (${L.kind})`);
  }
}
const left = (f: RealFn, c: Rational) => limText(oneSidedLimit(f, c, 'left'));
const right = (f: RealFn, c: Rational) => limText(oneSidedLimit(f, c, 'right'));
const valText = (f: RealFn, c: Rational): string => { const r = valueAt(f, c); if (r.kind === 'EXACT_VALUE') return fmt(r.value); if (r.kind === 'UNDEFINED') return 'not defined'; throw new Error('representation limit'); };
/** the model's verdict in the lesson's words, including the point: "continuous at 2", "not continuous at 0 (…)" */
export function verdictText(f: RealFn, c: Rational): string {
  const k = continuityAt(f, c); const p = fmt(c);
  switch (k.verdict) {
    case 'CONTINUOUS': return k.basis === 'BOTH_SIDES' ? `continuous at ${p}` : `continuous at ${p} (from the one side inside the domain)`;
    case 'DISCONTINUOUS': return k.because === 'LIMIT_DOES_NOT_EXIST' ? `not continuous at ${p} (the limit does not exist as a real number)` : `not continuous at ${p} (the limit is not the value)`;
    case 'NOT_IN_DOMAIN': return `not defined at ${p}, so continuity is not asked there`;
    default: throw new Error(`continuity lesson: verdict ${k.verdict} quoted`);
  }
}
/** "x + 2, if x < 1; 0, if x = 1; x − 2, if x > 1" — the rule as the brace lists it */
const rule = (f: RealFn) => definitionLines(f).join('; ');
const cases = (f: RealFn) => (f.kind === 'expression_function' ? formatExpr(f.expr) : `{ ${rule(f)} }`);
// c12.27: an exclusion list that cannot be established is an error here, never silently empty (c12.26 used `?? []`)
const domainOf = (f: ExpressionFunction, from: number, to: number) => { const ex = excludedPointsIn(f.expr, R(from), R(to)); if (ex === null) throw new Error('continuity lesson: the excluded points could not be listed exactly'); return ex.map(fmt); };

// ---------------------------------------------------------------------------- CTY-01 functions (all original)
/** Fig 5.1 equivalent: a jump; the left part carries the value. */
export const CTY01_JUMP = piecewise([[below(0, true), num(1)], [above(0, false), num(2)]]);
/** Fig 5.2 equivalent: limit 1 everywhere, but one isolated value. */
export const CTY01_ISOLATED = piecewise([[below(0, false), num(1)], [at(0), num(2)], [above(0, false), num(1)]]);
/** the reciprocal (Fig 5.3, redrawn: ERR-19) */
export const CTY01_RECIP = fn(div(num(1), x));
/** Fig 5.5 equivalent (ERR-20): the value at 1 is DRAWN */
export const CTY01_THREE_CASE = piecewise([[below(1, false), add(x, num(2))], [at(1), num(0)], [above(1, false), sub(x, num(2))]]);
/** the domain-preservation case of §10: (x² − 1)/(x − 1) */
export const CTY01_HOLE = fn(div(sub(pow(x, 2), num(1)), sub(x, num(1))));
export const CTY01_HOLE_CANCELLED = cancelCommonFactor(CTY01_HOLE, 1);
// worked examples
export const CTY01_WE1 = piecewise([[below(2, true), sub(mul(num(2), x), num(1))], [above(2, false), add(x, num(1))]]);
export const CTY01_WE2 = piecewise([[below(1, false), pow(x, 2)], [at(1), num(3)], [above(1, false), sub(mul(num(2), x), num(1))]]);
export const CTY01_WE3 = piecewise([[below(0, false), div(abs(x), x)], [at(0), num(1)], [above(0, false), div(abs(x), x)]]);
export const CTY01_WE4 = fn(div(sub(pow(x, 2), num(4)), sub(x, num(2))));
// checks
export const CTY01_G1 = piecewise([[below(0, false), add(mul(num(3), x), num(1))], [above(0, true), num(1)]]);
export const CTY01_GIF = fn(floor(x));
export const CTY01_G3 = (k: number) => piecewise([[below(1, true), add(mul(num(k), x), num(1))], [above(1, false), num(3)]]);
export const CTY01_I1 = piecewise([[below(-1, true), sub(pow(x, 2), num(1))], [above(-1, false), add(x, num(1))]]);
export const CTY01_I2 = fn(div(num(1), sub(x, num(3))));
/** c12.27: the end-point example of the checklist (x² with domain [0, 2]) */
export const CTY01_ENDPOINT = piecewise([[between(0, 2, true, true), pow(x, 2)]]);
export const CTY01_I3 = piecewise([[below(1, false), mul(num(2), x)], [at(1), num(1)], [above(1, false), add(x, num(1))]]);

const W3 = { xMin: -3, xMax: 3, yMin: -3, yMax: 3 };
export const CTY01_FIG_JUMP = continuityGraph('cty01_fig_jump', CTY01_JUMP, { window: W3, label: [R(0)],
  caption: `A jump (the relationship of NCERT Fig 5.1, redrawn from the model). Coming from the left the values stay at ${left(CTY01_JUMP, R(0))}; coming from the right they stay at ${right(CTY01_JUMP, R(0))}. The filled dot shows f(0) = ${valText(CTY01_JUMP, R(0))}; the open circle shows a height the right-hand part approaches but never takes.`,
  altText: 'Two horizontal rays: on the left at height 1 ending in a filled dot at (0, 1); on the right at height 2 starting from an open circle at (0, 2).' });
export const CTY01_FIG_ISOLATED = continuityGraph('cty01_fig_isolated', CTY01_ISOLATED, { window: W3, label: [R(0)],
  caption: `One isolated value (the relationship of NCERT Fig 5.2, redrawn from the model). Both one-sided limits at 0 are ${left(CTY01_ISOLATED, R(0))}, but f(0) = ${valText(CTY01_ISOLATED, R(0))}: the open circle is where the line is missing, the filled dot is the value.`,
  altText: 'A horizontal line at height 1 with an open circle at (0, 1), and a separate filled dot at (0, 2).' });
export const CTY01_FIG_RECIP = continuityGraph('cty01_fig_recip', CTY01_RECIP, { window: { xMin: -3, xMax: 3, yMin: -4, yMax: 4 }, functionName: 'f',
  marks: [R(-1, 3), R(-1), R(1, 3), R(1)],
  caption: `f(x) = 1/x, redrawn (NCERT Fig 5.3; ERR-19). 0 is not in the domain, so there is no point on the y-axis. Near 0 the right-hand values grow without bound (+∞) and the left-hand values fall without bound (−∞); these name a behaviour, not real numbers. The third-quadrant point is (−1/3, −3), and every negative tick carries its minus sign.`,
  altText: 'Two branches of y = 1/x, one in the first quadrant through (1/3, 3) and (1, 1), one in the third quadrant through (−1, −1) and (−1/3, −3), with a dashed guide on the y-axis and no point at x = 0.' });
export const CTY01_FIG_THREE = continuityGraph('cty01_fig_three_case', CTY01_THREE_CASE, { window: { xMin: -3, xMax: 4, yMin: -3, yMax: 4 }, label: [R(1)],
  caption: `A three-case rule (the relationship of NCERT Fig 5.5, redrawn with the value drawn; ERR-20). At 1 the left-hand limit is ${left(CTY01_THREE_CASE, R(1))}, the right-hand limit is ${right(CTY01_THREE_CASE, R(1))}, and the value f(1) = ${valText(CTY01_THREE_CASE, R(1))} is a separate filled dot. Neither line includes its end at x = 1.`,
  altText: 'The line y = x + 2 for x < 1 ending in an open circle at (1, 3), the line y = x − 2 for x > 1 starting from an open circle at (1, −1), and a filled dot at (1, 0).' });
// unlabelled: at narrow widths a label on the rising line sat across it; the caption gives the point (1, 2)
export const CTY01_FIG_HOLE = continuityGraph('cty01_fig_hole', CTY01_HOLE, { window: { xMin: -3, xMax: 3, yMin: -2, yMax: 4 },
  caption: `g(x) = (x² − 1)/(x − 1) is not defined at 1 (the denominator is 0 there), so its graph is the line y = x + 1 with one point missing: an open circle at (1, ${limText(limitAt(CTY01_HOLE, 1))}). The limit at 1 exists; the value does not.`,
  altText: 'A straight line rising through (0, 1) with an open circle at (1, 2) and no filled point above x = 1.' });

const CTY01_TABLE = [R(9, 10), R(99, 100), R(999, 1000)].map((t) => { const r = evaluateExpr(CTY01_HOLE.expr, t); return `${fmt(t)} ↦ ${r.kind === 'EXACT_VALUE' ? fmt(r.value) : '—'}`; }).join(', ');

const cty01 = pilotLesson({
  id: CTY01_ID,
  source: ctySource('5.2', 104, '§5.1 Introduction (recall of limits) and §5.2 Continuity: Definition 1, one-sided limits, Figs 5.1–5.5 and Examples 1–4, 9–11',
    'lemh105 pp1–7 (folios 104–110): §5.1; §5.2 with Fig 5.1 and Fig 5.2 (required), Definition 1 (folio 105), the reciprocal with Tables 5.1–5.2 and Fig 5.3 (folio 109; ERR-19), Examples 10–11 with Figs 5.4–5.5 (folio 110; ERR-20). No textbook example is reproduced; the figures are redrawn from the model'),
  units: ['C12-CTY-01'],
  prereq: [C11_INTUITIVE_LIMIT, C11_POLY_RATIONAL_LIMIT],
  assume: ['Left-hand and right-hand limits, written x → c⁻ and x → c⁺ (Class 11)', 'Limits of polynomial and rational functions (Class 11)', 'Reading a rule given in cases (a brace)'],
  notIntroduce: [['Continuity on a whole domain; sums, products, quotients and composites', 'C12-CTY-02 (§5.2, §5.2.1)'], ['Differentiability', 'C12-CTY-03 (§5.3)'], ['Continuity of sine, cosine and tangent', 'cited in C12-CTY-02, not computed in this pilot']],
  goal: 'You will decide whether a function is continuous at a point c of its domain by finding the left-hand limit, the right-hand limit and the value f(c) exactly, and comparing them — including for rules given in cases.',
  checks: [`Find the limit of x² + 1 as x → 2.`, 'For f(x) = x + 1 if x < 0 and f(x) = 5 if x ≥ 0, what is f(0)?'],
  ifNot: 'Revisit one-sided limits (Class 11, limits): continuity is defined through them.',
  vocab: [
    ['continuous at c', 'f is continuous at a point c of its domain when the limit of f(x) as x → c exists and equals f(c).'],
    ['left-hand limit', 'The number f(x) approaches as x approaches c through values smaller than c: lim as x → c⁻.'],
    ['right-hand limit', 'The number f(x) approaches as x approaches c through values larger than c: lim as x → c⁺.'],
    ['point of discontinuity', 'A point c of the domain at which f is not continuous. A point outside the domain is not called one.'],
    ['filled dot / open circle', 'On a graph, a filled dot is a point that belongs to the graph; an open circle marks a point the graph approaches but does not contain.'],
  ],
  expl: [
    'Informally, a function is continuous at a point if its graph passes through that point without a break. That picture helps, but it is not the definition: the definition is about limits, and it can be checked exactly even when you cannot draw the graph.',
    `Definition. Let c be a point in the domain of f. Then f is continuous at c if the limit of f(x) as x → c exists and equals f(c). In practice: first make sure c is in the domain, so that f(c) is defined — if it is not, continuity at c is not asked. Then check (1) the left-hand and right-hand limits at c exist as real numbers and are equal, and (2) that common limit equals f(c). If (1) or (2) fails, f is not continuous at c, and c is called a point of discontinuity. These two checks are for a point c with domain points on BOTH sides. At an end point only one side belongs to the domain, so only that one-sided limit is used: for x² with domain [0, 2], at 0 only the right-hand limit is taken, and it is ${right(CTY01_ENDPOINT, R(0))} = f(0), so the function is ${verdictText(CTY01_ENDPOINT, R(0))}. A side with no points of the domain is not a jump.`,
    `A jump. Take f(x) = 1 if x ≤ 0 and f(x) = 2 if x > 0. At 0 the left-hand limit is ${left(CTY01_JUMP, R(0))} and the right-hand limit is ${right(CTY01_JUMP, R(0))}. They differ, so the limit at 0 does not exist, and f is ${verdictText(CTY01_JUMP, R(0))} — even though f(0) = ${valText(CTY01_JUMP, R(0))} is perfectly well defined. Being defined at a point is not the same as being continuous there.`,
    `One wrong value. Take f(x) = 1 for every x ≠ 0, and f(0) = 2. Both one-sided limits at 0 are ${left(CTY01_ISOLATED, R(0))}, so the limit exists. But it is not f(0) = ${valText(CTY01_ISOLATED, R(0))}: f is ${verdictText(CTY01_ISOLATED, R(0))}.`,
    `Continuity at c is asked only when c is in the domain of f. The rule g(x) = (x² − 1)/(x − 1) has no value at 1, so the question "is g continuous at 1?" does not arise — and 1 is not called a point of discontinuity. The limit still exists: near 1 (but not at 1) g(x) = x + 1, so the limit at 1 is ${limText(limitAt(CTY01_HOLE, 1))}. Writing g(x) = x + 1 without the condition x ≠ 1 would change the function: the simplified rule ${formatExpr(CTY01_HOLE_CANCELLED.simplifiedRule)} is defined at 1, but g is not. (Outside this course such a point is often called a hole or a removable singularity of g; that name does not make it a point of discontinuity in NCERT’s convention, which judges continuity only at points of the domain.)`,
    `The reciprocal f(x) = 1/x is not defined at 0. Near 0 the values are unbounded: as x → 0⁺ the limit is ${right(CTY01_RECIP, R(0))}, and as x → 0⁻ it is ${left(CTY01_RECIP, R(0))}. These symbols say the values grow (or fall) without bound; they are not real numbers, so a one-sided limit of +∞ or −∞ is not a limit in the sense of the definition. At every point of its domain 1/x is continuous; for example it is ${verdictText(CTY01_RECIP, R(2))}.`,
    `A table of values can suggest a limit but cannot decide it. For g above, ${CTY01_TABLE}: the values approach 2, but a table only shows finitely many inputs. The limit is decided by the exact reasoning (cancel x − 1 for x ≠ 1, then substitute), not by the table.`,
    `At the boundary of a rule given in cases, use the case that applies on each side. For f(x) = x + 2 if x < 1, f(1) = 0, f(x) = x − 2 if x > 1: the left-hand limit at 1 uses x + 2 and is ${left(CTY01_THREE_CASE, R(1))}; the right-hand limit uses x − 2 and is ${right(CTY01_THREE_CASE, R(1))}; the value uses the middle case and is ${valText(CTY01_THREE_CASE, R(1))}. So f is ${verdictText(CTY01_THREE_CASE, R(1))}. Away from 1, each case is a polynomial on an open interval, and f is continuous there.`,
  ],
  rep: [
    'Function graphs drawn from the exact model: filled dots for values, open circles for missing points, no line drawn across a break (Fig 5.1 and Fig 5.2 relationships, required)',
    'The reciprocal redrawn with the point (−1/3, −3) and explicitly signed negative ticks (Fig 5.3, ERR-19); the three-case rule redrawn with its value drawn (Fig 5.5, ERR-20)',
    'Rules given in cases, written with a brace, one line per case',
  ],
  representationFamilies: ['graph:continuity' as never],
  visuals: [CTY01_FIG_JUMP, CTY01_FIG_ISOLATED, CTY01_FIG_HOLE, CTY01_FIG_RECIP, CTY01_FIG_THREE] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'cty01.we1', prompt: `Is f(x) = ${cases(CTY01_WE1)} continuous at 2?`,
      steps: [[`f(2) uses the first case (2 ≤ 2): f(2) = ${valText(CTY01_WE1, R(2))}.`, 'Find the value with the case that contains the point.'],
        [`Left-hand limit (x < 2, first case): ${left(CTY01_WE1, R(2))}. Right-hand limit (x > 2, second case): ${right(CTY01_WE1, R(2))}.`, 'Each side uses its own case.'],
        [`Both limits are ${left(CTY01_WE1, R(2))} and equal f(2).`, 'Both checks pass.']],
      answer: `Yes: f is ${verdictText(CTY01_WE1, R(2))}.` },
    { id: 'cty01.we2', prompt: `Is g(x) = ${cases(CTY01_WE2)} continuous at 1?`,
      steps: [[`g(1) = ${valText(CTY01_WE2, R(1))} (the middle case).`, 'The value is given separately.'],
        [`Left-hand limit (x² near 1): ${left(CTY01_WE2, R(1))}. Right-hand limit (2x − 1 near 1): ${right(CTY01_WE2, R(1))}.`, 'The limits agree, so the limit at 1 exists.'],
        [`The limit ${left(CTY01_WE2, R(1))} is not g(1) = ${valText(CTY01_WE2, R(1))}.`, 'Check (2) fails.']],
      answer: `No: g is ${verdictText(CTY01_WE2, R(1))}.` },
    { id: 'cty01.we3', prompt: `Let h(x) = |x|/x for x ≠ 0 and h(0) = 1. Is h continuous at 0?`,
      steps: [[`For x < 0, |x| = −x, so h(x) = −1; for x > 0, |x| = x, so h(x) = 1.`, 'Replace |x| by what it equals on each side.'],
        [`Left-hand limit ${left(CTY01_WE3, R(0))}, right-hand limit ${right(CTY01_WE3, R(0))}.`, 'They differ.'],
        ['The limit at 0 does not exist, whatever value h(0) is given.', 'No choice of h(0) can repair a jump.']],
      answer: `No: h is ${verdictText(CTY01_WE3, R(0))}.` },
    { id: 'cty01.we4', prompt: `Discuss continuity of q(x) = ${formatExpr(CTY01_WE4.expr)} at 2 and at 3.`,
      steps: [[`At 2 the denominator is 0: q is ${verdictText(CTY01_WE4, R(2))}.`, 'Check the domain before anything else.'],
        [`For x ≠ 2, q(x) = x + 2, so the limit at 2 is ${limText(limitAt(CTY01_WE4, 2))} — a limit without a value.`, 'The simplification holds only for x ≠ 2.'],
        [`At 3: q(3) = ${valText(CTY01_WE4, R(3))}, and both one-sided limits are ${left(CTY01_WE4, R(3))}.`, 'Both checks pass.']],
      answer: `2 is not in the domain (continuity is not asked there); q is ${verdictText(CTY01_WE4, R(3))}.` },
  ],
  g: [
    { id: 'cty01.g1', prompt: `Is f(x) = ${cases(CTY01_G1)} continuous at 0?`, hint: 'Which case gives f(0)? Which case gives each one-sided limit?',
      answer: `Yes: f is ${verdictText(CTY01_G1, R(0))}.`, why: `f(0) = ${valText(CTY01_G1, R(0))}; left-hand limit ${left(CTY01_G1, R(0))}; right-hand limit ${right(CTY01_G1, R(0))}.` },
    { id: 'cty01.g2', prompt: 'For the greatest integer function f(x) = [x], is f continuous at 2? At 5/2?', hint: 'Just left of 2, [x] = 1; at 2 and just right of it, [x] = 2.',
      answer: `[x] is ${verdictText(CTY01_GIF, R(2))}, and ${verdictText(CTY01_GIF, R(5, 2))}.`, why: `At 2 the one-sided limits are ${left(CTY01_GIF, R(2))} and ${right(CTY01_GIF, R(2))}. Near 5/2, [x] = ${valText(CTY01_GIF, R(5, 2))} on both sides, which is the value.` },
    { id: 'cty01.g3', prompt: 'Find k so that f(x) = kx + 1 if x ≤ 1 and f(x) = 3 if x > 1 is continuous at 1.', hint: 'f(1) and the left-hand limit are both k + 1; the right-hand limit is 3.',
      answer: 'k = 2.', why: `With k = 2: f(1) = ${valText(CTY01_G3(2), R(1))}, the left-hand limit is ${left(CTY01_G3(2), R(1))} and the right-hand limit is ${right(CTY01_G3(2), R(1))}, so f is ${verdictText(CTY01_G3(2), R(1))}. Any other k gives k + 1 ≠ 3.` },
  ],
  i: [
    { id: 'cty01.i1', prompt: `Is f(x) = ${cases(CTY01_I1)} continuous at −1?`, answer: `Yes: f is ${verdictText(CTY01_I1, R(-1))}.`,
      why: `f(−1) = ${valText(CTY01_I1, R(-1))}; left-hand limit ${left(CTY01_I1, R(-1))}; right-hand limit ${right(CTY01_I1, R(-1))}.` },
    { id: 'cty01.i2', prompt: `Is f(x) = ${formatExpr(CTY01_I2.expr)} discontinuous at 3?`, answer: '3 is not in the domain, so it is not a point of discontinuity; continuity is not asked there.',
      why: `f(3) is ${valText(CTY01_I2, R(3))}. Near 3 the one-sided limits are ${left(CTY01_I2, R(3))} and ${right(CTY01_I2, R(3))}; at every point of the domain f is continuous.` },
    { id: 'cty01.i3', prompt: `Is f(x) = ${cases(CTY01_I3)} continuous at 1?`, answer: `No: f is ${verdictText(CTY01_I3, R(1))}.`,
      why: `Both one-sided limits are ${left(CTY01_I3, R(1))}, but f(1) = ${valText(CTY01_I3, R(1))}.` },
  ],
  td: [
    { id: 'cty01.td1', prompt: 'A classmate says: "f is defined at c, so f is continuous at c." Give a counterexample and say which check fails.',
      reasoning: `The jump f(x) = 1 if x ≤ 0, 2 if x > 0 is defined at 0 (f(0) = ${valText(CTY01_JUMP, R(0))}), but its one-sided limits ${left(CTY01_JUMP, R(0))} and ${right(CTY01_JUMP, R(0))} differ, so check (1) fails. Being defined is only the starting point: the limit must exist and equal the value.` },
    { id: 'cty01.td2', prompt: 'Why is 1 not called a point of discontinuity of (x² − 1)/(x − 1), even though its graph has a hole there?',
      reasoning: 'Continuity is defined only at points of the domain, and 1 is not in the domain (the denominator is 0). The graph has a hole because there is no value, not because a value disagrees with a limit. If the function is given a value at 1, a new function is made, and its continuity at 1 can then be asked.' },
  ],
  summary: 'f is continuous at a point c of its domain when the left-hand limit, the right-hand limit and f(c) are all equal; at an end point of the domain only the one-sided limit from inside is compared with f(c). Find each one exactly, using the case of the rule that applies on each side. Being defined is not enough, a table of values is not a proof, and a point outside the domain is not a point of discontinuity.',
  next: 'Next: continuity on a whole domain, and how sums, products, quotients and composites of continuous functions behave (C12-CTY-02).',
  t: ['Decide continuity at a point exactly from the two one-sided limits and the value, including at the boundaries of rules in cases.',
    ['One-sided limits (Class 11)', 'Limits of polynomial and rational functions (Class 11)', 'Modulus and greatest-integer functions (Class 11, helpful)'],
    ['"value, left, right — all three equal" (at an end point: value and the inside side)', '"no value, no question"', '"open circle: approached, not taken"'],
    ['The redrawn reciprocal shows the point (−1/3, −3) and signed negative ticks. Whether the printed negative tick labels of Fig 5.3 carry a minus sign cannot be decided from the page (ERR-19): the tick-sign question stays UNRESOLVED, and the redraw does not depend on it. This is a PRAGATI_PROPOSED correction, not an official NCERT erratum.',
      'The printed Fig 5.5 does not draw the value f(1) = 0 (ERR-20). The redraw shows it as a filled dot. This is a PRAGATI_PROPOSED correction, not an official NCERT erratum.',
      'Avoid the "lift the pen" test as a definition: it fails for points outside the domain and for functions that cannot be drawn.'],
    ['Ask for f(c) first; then each one-sided limit with the case used.'], ['Shade the interval of each case on a number line before taking limits.'],
    ['Find a and b so that a three-case rule is continuous at both boundaries.']],
  objectives: [
    { unitId: 'C12-CTY-01', objective: 'Decide continuity at a point of the domain by comparing the limit with the value', requirements: ['III.1#01.a'], explanationIdx: [1, 2, 3, 4], workedExampleIds: ['cty01.we1', 'cty01.we2', 'cty01.we4'], checkIds: ['cty01.g1', 'cty01.i1', 'cty01.i2', 'cty01.td2'] },
    { unitId: 'C12-CTY-01', objective: 'Find left-hand and right-hand limits exactly, including at the boundaries of rules in cases', requirements: ['III.1#01.b'], explanationIdx: [5, 6, 7], workedExampleIds: ['cty01.we3'], checkIds: ['cty01.g2', 'cty01.g3', 'cty01.i3', 'cty01.td1'] },
  ],
  mistakes: [
    { id: 'cty01.m1', misconception: 'If f(c) is defined, f is continuous at c.', feedback: 'Defined is only the first check: the two one-sided limits must also agree and equal f(c).' },
    { id: 'cty01.m2', misconception: 'Checking only one side.', feedback: 'At a boundary between cases the two sides use different rules; find both one-sided limits.' },
    { id: 'cty01.m3', misconception: 'Cancelling a factor and forgetting the excluded point.', feedback: '(x² − 1)/(x − 1) equals x + 1 only for x ≠ 1; the cancelled rule is a different function.' },
    { id: 'cty01.m4', misconception: 'Calling a point outside the domain a point of discontinuity.', feedback: 'Continuity is asked only at points of the domain.' },
    { id: 'cty01.m5', misconception: 'Treating a table of values as the limit.', feedback: 'A table shows finitely many inputs; the exact reasoning decides the limit.' },
    { id: 'cty01.m6', misconception: 'Treating +∞ as a value the limit can equal.', feedback: '+∞ and −∞ describe unbounded values; a limit "equal to ∞" is not a real limit.' },
  ],
});

// ---------------------------------------------------------------------------- CTY-02 functions (all original)
export const CTY02_POLY = fn(add(sub(pow(x, 3), mul(num(2), x)), num(5)));
export const CTY02_RATIONAL = fn(div(add(x, num(1)), sub(pow(x, 2), num(4))));
export const CTY02_GLUED = piecewise([[below(1, true), pow(x, 2)], [above(1, false), sub(mul(num(2), x), num(1))]]);
/** two discontinuous functions with a continuous sum: [x] and −[x] */
export const CTY02_GIF = fn(floor(x));
export const CTY02_NEG_GIF = fn(neg(floor(x)));
export const CTY02_GIF_SUM = combine(CTY02_GIF, 'add', CTY02_NEG_GIF);
/** |2 − |x|| = f(g(x)) with f(u) = |u| and g(x) = 2 − |x| */
/** c12.27: g(u) = 5 after f(x) = 1/x — defined only where f is (the composite keeps f's domain) */
export const CTY02_CONST_COMPOSITE = compose(fn(num(5)), fn(div(num(1), x)));
export const CTY02_OUTER = fn(abs(v('x')));
export const CTY02_INNER = fn(sub(num(2), abs(x)));
export const CTY02_COMPOSITE = compose(CTY02_OUTER, CTY02_INNER);
/** Fig 5.6 relationship: undefined at 0, continuous on its domain */
export const CTY02_GAP = piecewise([[below(0, false), add(x, num(2))], [above(0, false), add(neg(x), num(2))]]);
/** a closed interval: end points are one-sided */
export const CTY02_CLOSED = piecewise([[between(0, 2, true, true), pow(x, 2)]]);
// checks
export const CTY02_G1 = fn(div(sub(x, num(1)), add(pow(x, 2), num(1))));
export const CTY02_G2 = piecewise([[below(2, false), add(x, num(1))], [above(2, true), sub(pow(x, 2), num(1))]]);
export const CTY02_G3 = fn(div(num(1), sub(x, num(1))));
export const CTY02_I1 = fn(mul(x, abs(x)));
export const CTY02_I2 = fn(sub(x, floor(x)));
export const CTY02_I3 = fn(div(num(1), sub(pow(x, 2), num(9))));
/** a composite with a restricted inner function: |u| after 1/(x − 2) */
export const CTY02_I4 = compose(CTY02_OUTER, fn(div(num(1), sub(x, num(2)))));

const dom = (f: RealFn) => continuityOnDomain(f);
const onDomain = (f: RealFn): string => { const d = dom(f); return d.continuousOnDomain === true ? 'continuous at every point of its domain' : d.continuousOnDomain === false ? `not continuous at ${d.discontinuities.map(fmt).join(', ')}` : 'not decided by the checker'; };
/** whether Theorem 1 alone certifies the rule (a sufficient condition only) */
export const certifiedByAlgebra = (f: ExpressionFunction) => algebraCertificate(f.expr).certified;

export const CTY02_FIG_GAP = continuityGraph('cty02_fig_gap', CTY02_GAP, { window: { xMin: -3, xMax: 3, yMin: -1, yMax: 3 }, label: [R(0)],
  caption: 'A function that is not defined at 0 (the relationship of NCERT Fig 5.6, redrawn from the model). The graph breaks at 0 only because there is no value there; at every point of its domain the function is continuous, so it is a continuous function.',
  altText: 'Two line segments forming an inverted V that meet at an open circle at (0, 2); no point is drawn above x = 0.' });
export const CTY02_FIG_GIF = continuityGraph('cty02_fig_gif', CTY02_GIF, { window: { xMin: -2, xMax: 3, yMin: -3, yMax: 3 },
  caption: `The greatest integer function [x] (the relationship of NCERT Fig 5.8, redrawn from the model). Each step has a filled left end and an open right end: at an integer n the left-hand limit is n − 1 and the value is n. It is continuous at every non-integer and not continuous at every integer.`,
  altText: 'Horizontal unit steps; each step starts with a filled dot at an integer and ends with an open circle at the next integer, one unit lower than the next step.' });

const cty02 = pilotLesson({
  id: CTY02_ID,
  source: ctySource('5.2.1', 107, '§5.2 Definition 2 (continuous function, end points) and §5.2.1 Algebra of continuous functions: Theorem 1, Theorem 2 (composition), Examples 12–20',
    'lemh105 pp4–12 (folios 107–115): Definition 2 and the end-point convention (folio 107); Fig 5.6 (folio 111); Fig 5.8 (folio 112); Theorem 1 with proof of the sum case (folio 113); remarks and rational functions (folio 114); Theorem 2 and the composition examples (folio 115). The trigonometric Examples 17–18 are cited, not computed. No textbook example is reproduced'),
  units: ['C12-CTY-02'],
  prereq: [CTY01_ID, REL05_ID],
  assume: ['Continuity at a point (C12-CTY-01)', 'Composition g ∘ f (C12-REL-05)', 'Polynomials and rational functions; the domain of a rational function'],
  notIntroduce: [['Differentiability', 'C12-CTY-03 (§5.3)'], ['A proof of Theorem 2', 'stated without proof in the source'], ['Exact checking of trigonometric continuity', 'cited from §5.2.1, not computed in this pilot']],
  goal: 'You will decide where a function is continuous on its domain, using that polynomials and rational functions are continuous, that sums, differences, products and quotients (where the denominator is not zero) of continuous functions are continuous, and that composites of continuous functions are continuous.',
  checks: ['Is x² + 1 continuous at 3?', 'Which real numbers are not in the domain of 1/(x − 4)?'],
  ifNot: 'Revisit continuity at a point (C12-CTY-01) and composition (C12-REL-05).',
  vocab: [
    ['continuous function', 'A function that is continuous at every point of its domain.'],
    ['continuous on a closed interval [a, b]', 'Continuous at each interior point, right-continuous at a (lim x → a⁺ equals f(a)) and left-continuous at b (lim x → b⁻ equals f(b)).'],
    ['composite', 'f ∘ g is the function x ↦ f(g(x)), defined where g(x) is in the domain of f.'],
  ],
  expl: [
    'Definition. A function is continuous (a continuous function) if it is continuous at every point of its domain. The phrase is about the domain only: a function can be a continuous function even if its graph has a gap where the function is not defined.',
    `At an end point of a closed interval only one side exists. For the function x² with domain [0, 2], f is continuous at 0 if the right-hand limit at 0 equals f(0), and continuous at 2 if the left-hand limit equals f(2). Both hold: it is ${verdictText(CTY02_CLOSED, R(0))} and ${verdictText(CTY02_CLOSED, R(2))}. Left-hand limits at 0 and right-hand limits at 2 are not asked: the function is not defined there.`,
    'Algebra of continuous functions (Theorem 1). If f and g are continuous at c, then f + g, f − g and f·g are continuous at c, and f/g is continuous at c provided g(c) ≠ 0. The reason is the limit rules: the limit of a sum is the sum of the limits, and so on — and for a quotient, the limit rule needs a non-zero denominator. So f/g is continuous at every point where g(x) ≠ 0; where g(x) = 0, f/g is not defined, and continuity is not asked.',
    `Consequences. Constants and x are continuous everywhere, so every polynomial is continuous everywhere (sums and products). A rational function p/q is continuous at every x with q(x) ≠ 0 — that is, at every point of its domain. For example ${formatExpr(CTY02_RATIONAL.expr)} is not defined at ${domainOf(CTY02_RATIONAL, -10, 10).join(' and ')}, and it is ${onDomain(CTY02_RATIONAL)}.`,
    `Theorem 1 gives a sufficient condition, not a necessary one. [x] is not continuous at any integer, and neither is −[x]; but their sum [x] + (−[x]) is the constant 0, which is continuous everywhere — the sum is ${verdictText(CTY02_GIF_SUM, R(1))}, where both parts are not. So "f and g continuous" guarantees f + g continuous, but f + g can be continuous without f and g being so. (The exact checker confirms the sum directly; the algebra rule alone could not, because its parts are not continuous.)`,
    `Composition (Theorem 2). If g is continuous at c and f is continuous at g(c), then f ∘ g is continuous at c. NCERT states this without proof. Example: |2 − |x|| is f(g(x)) with g(x) = 2 − |x| and f(u) = |u|. Both are continuous everywhere (|x| is: its one-sided limits at 0 are both 0 = |0|), so the composite is ${onDomain(CTY02_COMPOSITE)}. The inner function must be defined for the composite to be: if g(u) = 5 for every u and f(x) = 1/x, then (g ∘ f)(x) = g(1/x) = 5 only for x ≠ 0, because at 0 there is no f(0) to put into g. So g ∘ f is ${valText(CTY02_CONST_COMPOSITE, R(3))} at every x ≠ 0 and is ${verdictText(CTY02_CONST_COMPOSITE, R(0))} — it is not the constant function 5 on all real numbers.`,
    `Where rules in cases meet, Theorem 1 says nothing: each case is a polynomial on its own interval, but the boundary must be checked with one-sided limits. f(x) = x² if x ≤ 1 and 2x − 1 if x > 1: at 1 the one-sided limits are ${left(CTY02_GLUED, R(1))} and ${right(CTY02_GLUED, R(1))} and f(1) = ${valText(CTY02_GLUED, R(1))}, so f is ${onDomain(CTY02_GLUED)}.`,
    'Sine and cosine are continuous at every real number. For sine: sin(c + h) = sin c · cos h + cos c · sin h, and as h → 0, sin h → 0 and cos h → 1, so sin(c + h) → sin c; the same idea with cos(c + h) = cos c · cos h − sin c · sin h gives cosine. Then tan x = sin x/cos x is a quotient of continuous functions, so by Theorem 1 it is continuous wherever cos x ≠ 0 — that is, at every point of its domain. π/2 is not in the domain of tan, so tan is not “discontinuous at π/2”; continuity is simply not asked there.',
    'Composites with trigonometric functions follow Theorem 2. For example sin(x² + 1) is sine after the polynomial x² + 1; both are continuous everywhere, so sin(x² + 1) is continuous at every real number. Likewise |cos x| is the modulus after cosine, continuous everywhere.',
  ],
  rep: [
    'Function rules, with the condition that a quotient needs a non-zero denominator written beside it',
    'Graphs drawn from the model for a function undefined at one point (Fig 5.6 relationship) and for [x] (Fig 5.8 relationship), optional support',
  ],
  representationFamilies: ['graph:continuity' as never],
  visuals: [CTY02_FIG_GAP, CTY02_FIG_GIF] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'cty02.we1', prompt: `Where is p(x) = ${formatExpr(CTY02_POLY.expr)} continuous?`,
      steps: [['p is built from constants and x by sums, differences and products.', 'A polynomial.'],
        ['Each building block is continuous everywhere, so by Theorem 1 so is p.', 'No denominators, so no restriction.']],
      answer: `Everywhere: p is ${onDomain(CTY02_POLY)}, and its domain is all real numbers.` },
    { id: 'cty02.we2', prompt: `Where is r(x) = ${formatExpr(CTY02_RATIONAL.expr)} continuous?`,
      steps: [[`The denominator x² − 4 is 0 at ${domainOf(CTY02_RATIONAL, -10, 10).join(' and ')}, so these are not in the domain.`, 'f/g needs g ≠ 0.'],
        ['At every other x, numerator and denominator are continuous and the denominator is not 0.', 'Theorem 1, quotient case.']],
      answer: `r is ${onDomain(CTY02_RATIONAL)}; at ${domainOf(CTY02_RATIONAL, -10, 10).join(' and ')} it is not defined, so continuity is not asked there.` },
    { id: 'cty02.we3', prompt: `Is f(x) = ${cases(CTY02_GLUED)} a continuous function?`,
      steps: [['For x < 1 and for x > 1, f is a polynomial on an open interval, so continuous there.', 'Away from the boundary.'],
        [`At 1: f(1) = ${valText(CTY02_GLUED, R(1))}; left-hand limit ${left(CTY02_GLUED, R(1))}; right-hand limit ${right(CTY02_GLUED, R(1))}.`, 'The boundary needs one-sided limits.']],
      answer: `Yes: f is ${onDomain(CTY02_GLUED)}.` },
    { id: 'cty02.we4', prompt: 'Is [x] + (−[x]) continuous at 1? Does Theorem 1 tell you so?',
      steps: [[`[x] is ${verdictText(CTY02_GIF, R(1))}; −[x] is ${verdictText(CTY02_NEG_GIF, R(1))}.`, 'Neither part is continuous at 1.'],
        [`The sum is 0 for every x, so it is ${verdictText(CTY02_GIF_SUM, R(1))}.`, 'Check the sum itself.'],
        ['Theorem 1 needs both parts continuous, so it does not apply; it is silent, not contradicted.', 'Sufficient, not necessary.']],
      answer: 'Yes, the sum is continuous at 1, but not because of Theorem 1.' },
    { id: 'cty02.we6', prompt: 'Where is tan x continuous? Where is sin(x² + 1) continuous?',
      steps: [['tan x = sin x/cos x, and sine and cosine are continuous everywhere.', 'A quotient of continuous functions.'],
        ['By Theorem 1 the quotient is continuous wherever cos x ≠ 0, which is exactly its domain (x ≠ π/2 + nπ).', 'f/g needs g ≠ 0.'],
        ['sin(x² + 1) is sine after the polynomial x² + 1; both are continuous everywhere (Theorem 2).', 'A composite of continuous functions.']],
      answer: 'tan x is continuous at every point of its domain; it is not defined at x = π/2 + nπ, so continuity is not asked there. sin(x² + 1) is continuous at every real number.' },
    { id: 'cty02.we5', prompt: 'Show that h(x) = |2 − |x|| is continuous everywhere.',
      steps: [['Write h = f ∘ g with g(x) = 2 − |x| and f(u) = |u|.', 'Find the inner and the outer function.'],
        ['g is continuous everywhere (a constant minus |x|); f is continuous everywhere.', 'Both parts are continuous.'],
        ['By Theorem 2, f ∘ g is continuous at every real number.', 'Composition of continuous functions.']],
      answer: `h is ${onDomain(CTY02_COMPOSITE)} — every real number.` },
  ],
  g: [
    { id: 'cty02.g1', prompt: `Where is ${formatExpr(CTY02_G1.expr)} continuous?`, hint: 'Can the denominator be 0 for a real x?',
      answer: 'Everywhere.', why: `x² + 1 ≥ 1 for every real x, so the quotient is defined everywhere and is ${onDomain(CTY02_G1)}.` },
    { id: 'cty02.g2', prompt: `Is f(x) = ${cases(CTY02_G2)} a continuous function?`, hint: 'Only the boundary 2 needs a check.',
      answer: `Yes: f is ${onDomain(CTY02_G2)}.`, why: `At 2: f(2) = ${valText(CTY02_G2, R(2))}, left-hand limit ${left(CTY02_G2, R(2))}, right-hand limit ${right(CTY02_G2, R(2))}.` },
    { id: 'cty02.g4', prompt: 'Let g(u) = 5 for every u and f(x) = 1/x. Is g ∘ f the constant function 5 on all real numbers?', hint: 'What is (g ∘ f)(0)? What would you have to put into g?',
      answer: `No: (g ∘ f)(x) = 5 only for x ≠ 0, and g ∘ f is ${verdictText(CTY02_CONST_COMPOSITE, R(0))}.`, why: 'A composite needs the inner function first: f(0) does not exist, so g(f(0)) does not either. On its domain (x ≠ 0) the composite is the constant 5 and is continuous there.' },
    { id: 'cty02.g5', prompt: 'Is tan x discontinuous at π/2?', hint: 'Is π/2 in the domain of tan?',
      answer: 'No: π/2 is not in the domain of tan (cos(π/2) = 0), so continuity is not asked there. tan is continuous at every point of its domain.', why: 'tan = sin/cos is continuous wherever cos x ≠ 0 (Theorem 1). A point outside the domain is not a point of discontinuity in NCERT’s convention.' },
    { id: 'cty02.g3', prompt: `Is f(x) = ${formatExpr(CTY02_G3.expr)} a continuous function?`, hint: 'What is its domain?',
      answer: 'Yes.', why: `Its domain leaves out 1, and f is ${onDomain(CTY02_G3)}. The gap in its graph at 1 is not a discontinuity.` },
  ],
  i: [
    { id: 'cty02.i1', prompt: 'Is x|x| continuous everywhere?', answer: `Yes: it is ${onDomain(CTY02_I1)}.`, why: 'x and |x| are continuous everywhere, so their product is (Theorem 1).' },
    { id: 'cty02.i2', prompt: 'Where is x − [x] continuous?', answer: `At every non-integer; at an integer it is not: x − [x] is ${verdictText(CTY02_I2, R(2))}.`,
      why: `At 2 the left-hand limit is ${left(CTY02_I2, R(2))} and the value is ${valText(CTY02_I2, R(2))}. It is ${verdictText(CTY02_I2, R(5, 2))}.` },
    { id: 'cty02.i3', prompt: `Is ${formatExpr(CTY02_I3.expr)} continuous at 3?`, answer: '3 is not in the domain, so continuity is not asked there.',
      why: `The denominator x² − 9 is 0 at ${domainOf(CTY02_I3, -10, 10).join(' and ')}; at every other point the quotient is continuous.` },
    { id: 'cty02.i4', prompt: `Where is ${formatExpr(CTY02_I4.expr)} continuous?`, answer: `At every real number except 2: it is ${onDomain(CTY02_I4)}, and 2 is not in its domain.`,
      why: 'It is f(g(x)) with g(x) = 1/(x − 2), continuous at every x ≠ 2, and f(u) = |u|, continuous everywhere; by Theorem 2 the composite is continuous wherever g is defined. At 2, g has no value, so neither does the composite.' },
  ],
  td: [
    { id: 'cty02.td1', prompt: 'True or false: if f + g is continuous at c, then f and g are both continuous at c.',
      reasoning: 'False. [x] and −[x] are both not continuous at 1, but their sum is the constant 0, continuous at 1. Theorem 1 goes one way only: continuous parts give a continuous sum.' },
    { id: 'cty02.td2', prompt: 'Why does the quotient part of Theorem 1 need g(c) ≠ 0?',
      reasoning: 'If g(c) = 0, then f(c)/g(c) is not defined, so c is not in the domain of f/g and continuity at c cannot be asked. The limit rule for quotients also needs a non-zero limit of the denominator.' },
  ],
  summary: 'A continuous function is continuous at every point of its domain; at an end point of a closed interval only the one side inside the interval counts. Sums, differences, products, and quotients where the denominator is not 0, of continuous functions are continuous; so are composites. These rules are sufficient, not necessary, and they say nothing at the boundary of a rule in cases — check that with one-sided limits.',
  next: 'Next: differentiability, and why every differentiable function is continuous but not conversely (C12-CTY-03).',
  t: ['Decide continuity on a whole domain with the algebra and composition rules, and check boundaries of rules in cases directly.',
    ['Continuity at a point (C12-CTY-01)', 'Composition (C12-REL-05)'],
    ['"continuous on its domain"', '"f/g needs g ≠ 0"', '"sufficient, not necessary"'],
    ['Sine, cosine and tangent continuity (NCERT §5.2.1, Examples 17–18; the CBSE practice evidence for III.1#01.d and #01.e) is taught here with an original argument and checks, verified by hand. Pragati’s exact model has no trigonometric functions yet (an implementation limitation recorded for the next authorized batch), so these statements are not computed by it — the mathematics is complete; only the automatic computation is absent.',
      'NCERT prints composition with the letter o (f o g); Pragati uses the ring ∘.',
      'Insist that "1/x is discontinuous at 0" is not correct in NCERT’s convention: 0 is not in the domain.'],
    ['Ask learners to name the domain before any continuity claim.'], ['Build the function from its parts on paper (a tree of + − × ÷ ∘) before applying Theorem 1 or 2.'],
    ['Give two functions, both discontinuous at 0, whose product is continuous at 0.']],
  objectives: [
    { unitId: 'C12-CTY-02', objective: 'Decide whether a function is continuous on its domain, including at end points of a closed interval', requirements: ['III.1#01.c'], explanationIdx: [0, 1, 6], workedExampleIds: ['cty02.we3'], checkIds: ['cty02.g2', 'cty02.g3', 'cty02.i3'] },
    { unitId: 'C12-CTY-02', objective: 'Use the algebra of continuous functions, with the restriction that a quotient needs a non-zero denominator, and know it is sufficient, not necessary', requirements: ['III.1#01.d'], explanationIdx: [2, 3, 4, 7], workedExampleIds: ['cty02.we1', 'cty02.we2', 'cty02.we4', 'cty02.we6'], checkIds: ['cty02.g1', 'cty02.g5', 'cty02.i1', 'cty02.i2', 'cty02.td1', 'cty02.td2'] },
    { unitId: 'C12-CTY-02', objective: 'Use the continuity of composites of continuous functions', requirements: ['III.1#01.e'], explanationIdx: [5, 8], workedExampleIds: ['cty02.we5', 'cty02.we6'], checkIds: ['cty02.g4', 'cty02.i4'] },
  ],
  mistakes: [
    { id: 'cty02.m1', misconception: 'Calling 1/x discontinuous at 0.', feedback: '0 is not in the domain of 1/x; it is a continuous function.' },
    { id: 'cty02.m2', misconception: 'Using Theorem 1 backwards: a continuous sum means continuous parts.', feedback: '[x] + (−[x]) is continuous though neither part is.' },
    { id: 'cty02.m3', misconception: 'Forgetting g ≠ 0 in f/g.', feedback: 'A quotient is continuous at each point where the denominator is not 0; elsewhere it is not defined.' },
    { id: 'cty02.m5', misconception: 'Simplifying g ∘ f to g’s rule and forgetting that f must be defined.', feedback: 'If g(u) = 5 and f(x) = 1/x, then g ∘ f is 5 only for x ≠ 0: the composite keeps the inner function’s domain.' },
    { id: 'cty02.m6', misconception: 'Calling tan discontinuous at π/2.', feedback: 'π/2 is not in the domain of tan; tan is continuous at every point of its domain.' },
    { id: 'cty02.m4', misconception: 'Assuming a rule in cases is continuous because each case is a polynomial.', feedback: 'Each case is continuous on its own interval; the boundaries must be checked with one-sided limits.' },
  ],
});


// ---------------------------------------------------------------------------- CTY-03 (Stage C): differentiability
export type { DerivativeState } from './continuity';
const dText = (d: DerivativeState): string => {
  switch (d.kind) {
    case 'FINITE': return fmt(d.value);
    case 'INFINITE_SLOPE': return d.direction === 'POSITIVE' ? 'unbounded (+∞)' : 'unbounded (−∞)';
    case 'SIDE_NOT_IN_DOMAIN': return 'not asked (that side is outside the domain)';
    case 'NOT_DEFINED_AT_POINT': return 'not defined (no value at the point)';
    default: throw new Error(`continuity lesson: a derivative the model could not decide was quoted (${d.kind})`);
  }
};
const lDer = (f: RealFn, c: Rational) => dText(oneSidedDerivative(f, c, 'left'));
const rDer = (f: RealFn, c: Rational) => dText(oneSidedDerivative(f, c, 'right'));
/** the model's differentiability verdict in words, including the point */
export function diffText(f: RealFn, c: Rational): string {
  const d = differentiabilityAt(f, c); const p = fmt(c);
  switch (d.verdict) {
    case 'DIFFERENTIABLE': return `differentiable at ${p}, with f′(${p}) = ${fmt(d.derivative)}`;
    case 'DIFFERENTIABLE_ONE_SIDED': return `differentiable at the end point ${p} (${d.side === 'right' ? 'right' : 'left'}-hand derivative ${fmt(d.derivative)})`;
    case 'NOT_DIFFERENTIABLE': return d.continuity.verdict !== 'CONTINUOUS' ? `not differentiable at ${p} (it is not even continuous there)`
      : d.because === 'ONE_SIDED_DERIVATIVES_DIFFER' ? `not differentiable at ${p} (the one-sided derivatives differ)`
      : d.because === 'ISOLATED_POINT' ? `not differentiable at ${p} (no other point of the domain is near it)` : `not differentiable at ${p} (a difference quotient is unbounded)`;
    case 'NOT_IN_DOMAIN': return `not defined at ${p}, so differentiability is not asked there`;
    default: throw new Error(`continuity lesson: verdict ${d.verdict} quoted`);
  }
}
const dq = (f: ExpressionFunction, c: number) => { const val = valueAt(f, c); if (val.kind !== 'EXACT_VALUE') throw new Error('no value'); return differenceQuotient(f.expr, val.value, R(c)); };

/** fixture F: x² at 2 */
export const CTY03_SQUARE = fn(pow(x, 2));
/** fixture E: |x| at 0 */
export const CTY03_ABS = fn(abs(x));
export const CTY03_CORNER = fn(abs(sub(x, num(1))));
/** a jump whose two formulas have the SAME slope 2: the actual f(1) must be used */
export const CTY03_JUMP_SAME_SLOPE = piecewise([[below(1, true), mul(num(2), x)], [above(1, false), add(mul(num(2), x), num(1))]]);
export const CTY03_CLOSED = piecewise([[between(0, 2, true, true), pow(x, 2)]]);
export const CTY03_XABSX = fn(mul(x, abs(x)));
// checks
export const CTY03_G1 = piecewise([[below(1, true), pow(x, 2)], [above(1, false), sub(mul(num(2), x), num(1))]]);
export const CTY03_G2 = fn(add(abs(x), x));
export const CTY03_I1 = fn(sub(pow(x, 2), mul(num(3), x)));
export const CTY03_I2 = fn(abs(add(x, num(2))));
export const CTY03_I3 = piecewise([[below(0, false), x], [above(0, true), add(x, num(1))]]);

export const CTY03_FIG_ABS = continuityGraph('cty03_fig_abs', CTY03_ABS, { window: W3, marks: [R(0)], slopesAt: [R(0)],
  caption: `y = |x| near 0, with the two one-sided slopes drawn. The left-hand derivative at 0 is ${lDer(CTY03_ABS, R(0))} and the right-hand derivative is ${rDer(CTY03_ABS, R(0))}: the graph has a corner. |x| is continuous at 0 but not differentiable there.`,
  altText: 'A V-shaped graph with its corner at the origin (a filled dot), a dashed ray of slope −1 to the left and a dashed ray of slope 1 to the right.' });
export const CTY03_FIG_JUMP = continuityGraph('cty03_fig_jump_same_slope', CTY03_JUMP_SAME_SLOPE, { window: { xMin: -1, xMax: 3, yMin: -1, yMax: 6 }, label: [R(1)],
  caption: `Two parallel pieces: 2x up to 1 (value f(1) = ${valText(CTY03_JUMP_SAME_SLOPE, R(1))}, filled) and 2x + 1 after 1 (open circle at ${right(CTY03_JUMP_SAME_SLOPE, R(1))}). Both formulas have slope 2, but the function jumps at 1, so it is not continuous there and cannot be differentiable.`,
  altText: 'Two parallel rising line segments: the left one ends in a filled dot at (1, 2), the right one starts from an open circle at (1, 3).' });

const cty03 = pilotLesson({
  id: CTY03_ID,
  source: ctySource('5.3', 118, '§5.3 Differentiability: the derivative as a limit, one-sided derivatives, differentiability on [a, b] and (a, b), Theorem 3 and Corollary 1, and the |x| counterexample',
    'lemh105 pp15–17 (folios 118–120): the derivative f′(c) as a limit (folio 118); left-hand and right-hand derivatives and the end-point convention (folio 119; the printed wording swaps left and right at the end points, ERR-21, corrected here); Theorem 3 with proof, Corollary 1 and the converse counterexample |x| (folio 120). The rules of Table 5.3 and §5.3.1 onwards (CTY-04 to CTY-10) are not taught. No textbook example is reproduced'),
  units: ['C12-CTY-03'],
  prereq: [CTY01_ID, C11_FIRST_PRINCIPLES],
  assume: ['The derivative from first principles, f′(c) = lim h → 0 of (f(c + h) − f(c))/h (Class 11)', 'Continuity at a point (C12-CTY-01)', 'One-sided limits'],
  notIntroduce: [['Derivatives of composite, implicit, inverse trigonometric, exponential, logarithmic and parametric functions; second derivatives', 'C12-CTY-04 to C12-CTY-10 (§5.3.1 onwards), not authorized in this pilot'], ['The derivative rules of Table 5.3 as a technique', 'later units']],
  goal: 'You will decide whether a function is differentiable at a point by finding its left-hand and right-hand derivatives exactly from the difference quotient, and explain why a differentiable function is continuous while a continuous function need not be differentiable.',
  checks: ['Find the limit of (2 + h)² − 4, divided by h, as h → 0.', 'Is |x| continuous at 0?'],
  ifNot: 'Revisit the derivative from first principles (Class 11) and continuity at a point (C12-CTY-01).',
  vocab: [
    ['derivative at c', 'f′(c) = lim h → 0 of (f(c + h) − f(c))/h, when this limit exists as a real number.'],
    ['left-hand derivative', 'The limit of (f(c + h) − f(c))/h as h → 0⁻ (h negative): the slope from the left.'],
    ['right-hand derivative', 'The limit of (f(c + h) − f(c))/h as h → 0⁺ (h positive): the slope from the right.'],
    ['differentiable at c', 'Both one-sided derivatives exist as real numbers and are equal; their common value is f′(c).'],
  ],
  expl: [
    'The derivative of f at a point c of its domain is f′(c) = lim h → 0 of (f(c + h) − f(c))/h, provided this limit exists as a real number. The fraction is the slope of the chord from (c, f(c)) to (c + h, f(c + h)); the derivative is the slope those chords settle on.',
    'Because it is a limit, it has two sides. The left-hand derivative uses h → 0⁻ (points to the left of c), the right-hand derivative uses h → 0⁺. f is differentiable at c exactly when both exist as real numbers and are equal.',
    `Example: f(x) = x² at 2. For h ≠ 0, ((2 + h)² − 4)/h = 4 + h, so both one-sided derivatives are ${lDer(CTY03_SQUARE, R(2))} and f is ${diffText(CTY03_SQUARE, R(2))}.`,
    `A corner. For |x| at 0: when h < 0, (|h| − 0)/h = −1; when h > 0 it is 1. The left-hand derivative is ${lDer(CTY03_ABS, R(0))}, the right-hand derivative is ${rDer(CTY03_ABS, R(0))}, so |x| is ${diffText(CTY03_ABS, R(0))} — yet |x| is ${verdictText(CTY03_ABS, R(0))}. A continuous function need not be differentiable. The graph shows the corner, but the verdict comes from the two one-sided derivatives; a curve that merely looks smooth is never evidence that a derivative exists.`,
    'Theorem 3: if f is differentiable at c, then f is continuous at c. Reason: for x ≠ c, f(x) − f(c) = ((f(x) − f(c))/(x − c))·(x − c). As x → c the first factor tends to f′(c) and the second to 0, so f(x) − f(c) → 0, that is, the limit of f(x) is f(c). Corollary: a function that is not continuous at c is not differentiable at c. The converse of Theorem 3 is false, and |x| at 0 shows it.',
    `Always use the actual value f(c) in the difference quotient. f(x) = 2x for x ≤ 1 and 2x + 1 for x > 1: both formulas have slope 2, so it is tempting to say the derivative at 1 is 2. But f(1) = ${valText(CTY03_JUMP_SAME_SLOPE, R(1))}, and from the right (2(1 + h) + 1 − 2)/h = 2 + 1/h, which is ${rDer(CTY03_JUMP_SAME_SLOPE, R(1))}. f is ${diffText(CTY03_JUMP_SAME_SLOPE, R(1))}: matching formula slopes do not repair a jump.`,
    `At an end point of the domain only one side exists, so the derivative there is one-sided: at the left end point a only the right-hand derivative is used, and at the right end point b only the left-hand derivative. For x² on [0, 2], f is ${diffText(CTY03_CLOSED, R(0))} and ${diffText(CTY03_CLOSED, R(2))}. "Differentiable on [a, b]" means differentiable at every interior point, with these one-sided derivatives at a and b.`,
  ],
  rep: ['The difference quotient written with the actual value f(c), and its one-sided limits', 'Graphs drawn from the model: a corner with its two one-sided slopes; a jump whose pieces have equal slopes'],
  representationFamilies: ['graph:continuity' as never],
  visuals: [CTY03_FIG_ABS, CTY03_FIG_JUMP] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'cty03.we1', prompt: 'Is f(x) = x² differentiable at 2? Find f′(2).',
      steps: [[`f(2) = ${valText(CTY03_SQUARE, R(2))}. Writing x for 2 + h, the difference quotient is ${formatExpr(dq(CTY03_SQUARE, 2).expr)}.`, 'Use the actual value f(2).'],
        [`For x ≠ 2 it equals x + 2, so the left-hand and right-hand limits are ${lDer(CTY03_SQUARE, R(2))} and ${rDer(CTY03_SQUARE, R(2))}.`, 'Both sides agree.']],
      answer: `f is ${diffText(CTY03_SQUARE, R(2))}.` },
    { id: 'cty03.we2', prompt: 'Is g(x) = |x − 1| differentiable at 1?',
      steps: [[`g(1) = ${valText(CTY03_CORNER, R(1))}. For h < 0, |h|/h = −1; for h > 0, |h|/h = 1.`, 'Replace |h| by −h or h.'],
        [`Left-hand derivative ${lDer(CTY03_CORNER, R(1))}, right-hand derivative ${rDer(CTY03_CORNER, R(1))}.`, 'They differ: a corner.']],
      answer: `g is ${diffText(CTY03_CORNER, R(1))}, although it is ${verdictText(CTY03_CORNER, R(1))}.` },
    { id: 'cty03.we3', prompt: `Is f(x) = ${cases(CTY03_JUMP_SAME_SLOPE)} differentiable at 1?`,
      steps: [[`f(1) = ${valText(CTY03_JUMP_SAME_SLOPE, R(1))}; the right-hand limit of f is ${right(CTY03_JUMP_SAME_SLOPE, R(1))}, so f is ${verdictText(CTY03_JUMP_SAME_SLOPE, R(1))}.`, 'Check continuity first.'],
        [`Left-hand derivative ${lDer(CTY03_JUMP_SAME_SLOPE, R(1))}; right-hand difference quotient 2 + 1/h, ${rDer(CTY03_JUMP_SAME_SLOPE, R(1))}.`, 'The actual f(1) is used, not the right-hand formula at 1.']],
      answer: `No: f is ${diffText(CTY03_JUMP_SAME_SLOPE, R(1))}.` },
    { id: 'cty03.we4', prompt: 'f(x) = x² on [0, 2]. What is its derivative at the end points?',
      steps: [['At 0 only h > 0 is allowed, so use the right-hand derivative; at 2 only h < 0, so use the left-hand derivative.', 'End points are one-sided.'],
        [`Right-hand derivative at 0: ${rDer(CTY03_CLOSED, R(0))}. Left-hand derivative at 2: ${lDer(CTY03_CLOSED, R(2))}.`, 'The other side is not asked.']],
      answer: `f is ${diffText(CTY03_CLOSED, R(0))}, and ${diffText(CTY03_CLOSED, R(2))}.` },
    { id: 'cty03.we5', prompt: 'Is x|x| differentiable at 0?',
      steps: [['f(0) = 0, and (h|h| − 0)/h = |h|.', 'Simplify the quotient for h ≠ 0.'],
        [`|h| → 0 from both sides: left-hand derivative ${lDer(CTY03_XABSX, R(0))}, right-hand derivative ${rDer(CTY03_XABSX, R(0))}.`, 'Both sides agree.']],
      answer: `Yes: x|x| is ${diffText(CTY03_XABSX, R(0))} — a modulus does not always make a corner.` },
  ],
  g: [
    { id: 'cty03.g1', prompt: `Is f(x) = ${cases(CTY03_G1)} differentiable at 1?`, hint: 'Check continuity first, then each one-sided derivative with f(1).',
      answer: `Yes: f is ${diffText(CTY03_G1, R(1))}.`, why: `f is ${verdictText(CTY03_G1, R(1))}; left-hand derivative ${lDer(CTY03_G1, R(1))}, right-hand derivative ${rDer(CTY03_G1, R(1))}.` },
    { id: 'cty03.g2', prompt: 'Is |x| + x differentiable at 0?', hint: 'For h < 0, |h| + h = 0; for h > 0, it is 2h.',
      answer: `No: it is ${diffText(CTY03_G2, R(0))}.`, why: `Left-hand derivative ${lDer(CTY03_G2, R(0))}, right-hand derivative ${rDer(CTY03_G2, R(0))}.` },
    { id: 'cty03.g3', prompt: 'True or false: if f is continuous at c, then f is differentiable at c.', hint: 'Think of |x| at 0.',
      answer: 'False.', why: `|x| is ${verdictText(CTY03_ABS, R(0))} but ${diffText(CTY03_ABS, R(0))}. Only the other direction holds (Theorem 3).` },
  ],
  i: [
    { id: 'cty03.i1', prompt: `Find f′(1) for f(x) = ${formatExpr(CTY03_I1.expr)} from the definition.`, answer: `f is ${diffText(CTY03_I1, R(1))}.`,
      why: `(f(1 + h) − f(1))/h = h − 1 for h ≠ 0; both one-sided limits are ${lDer(CTY03_I1, R(1))}.` },
    { id: 'cty03.i2', prompt: 'Is |x + 2| differentiable at −2?', answer: `No: it is ${diffText(CTY03_I2, R(-2))}.`,
      why: `Left-hand derivative ${lDer(CTY03_I2, R(-2))}, right-hand derivative ${rDer(CTY03_I2, R(-2))}; it is ${verdictText(CTY03_I2, R(-2))}.` },
    { id: 'cty03.i3', prompt: `Is f(x) = ${cases(CTY03_I3)} differentiable at 0?`, answer: `No: f is ${diffText(CTY03_I3, R(0))}.`,
      why: `f is ${verdictText(CTY03_I3, R(0))}: the left-hand limit is ${left(CTY03_I3, R(0))} but f(0) = ${valText(CTY03_I3, R(0))}. By the Corollary of Theorem 3 it cannot be differentiable.` },
  ],
  td: [
    { id: 'cty03.td1', prompt: 'Explain why differentiable at c implies continuous at c, and why the converse fails.',
      reasoning: 'Write f(x) − f(c) as the difference quotient times (x − c). If f′(c) exists, the product tends to f′(c)·0 = 0, so f(x) → f(c). The converse fails: |x| is continuous at 0, but its one-sided derivatives are −1 and 1.' },
    { id: 'cty03.td2', prompt: 'A classmate says: "Both pieces of f have slope 2, so f′(1) = 2." When is this wrong?',
      reasoning: 'When the pieces do not meet at the point. The difference quotient must use the actual f(1); if f jumps at 1, one side of the quotient is unbounded and f is not differentiable (it is not even continuous). Matching slopes help only after continuity at 1 is established.' },
  ],
  summary: 'f is differentiable at c when the left-hand and right-hand limits of (f(c + h) − f(c))/h exist and are equal, using the actual value f(c). At an end point of the domain only the one side inside it counts. Differentiable implies continuous (Theorem 3); continuous does not imply differentiable (|x| at 0).',
  // c12.28 (checkpoint 136): the next step names the now-authored chain-rule lesson (it said §5.3.1 was not authorized)
  next: 'Next: derivatives of composite functions — the chain rule (§5.3.1, C12-CTY-04), which uses the one-sided derivatives and the actual value f(c) exactly as here.',
  t: ['Decide differentiability from exact one-sided derivatives and use Theorem 3 and its false converse.',
    ['Derivative from first principles (Class 11)', 'Continuity at a point (C12-CTY-01)'],
    ['"slope from the left, slope from the right"', '"use the real f(c)"', '"differentiable ⇒ continuous, not back"'],
    ['NCERT folio 119 says that at the end points a and b the right-hand and left-hand limits are "left hand derivative and right hand derivative" respectively, swapping the names (ERR-21). The lesson is written from the corrected mathematics: at a the right-hand derivative, at b the left-hand derivative. This is a PRAGATI_PROPOSED correction, not an official NCERT erratum.',
      'Table 5.3 and the techniques of §5.3.1 onwards are later units (CTY-04 to CTY-10) and are not taught here.',
      'Continuity first: a quick discontinuity check settles many differentiability questions by the Corollary.'],
    ['Ask learners to write the difference quotient with the number f(c), not with the right-hand formula.'], ['Sketch the chords from the left and from the right before computing.'],
    ['Find a and b so that a two-case rule is differentiable at its boundary.']],
  objectives: [
    { unitId: 'C12-CTY-03', objective: 'Decide differentiability at a point from the one-sided derivatives, using the actual value f(c) and one-sided derivatives at end points', requirements: ['III.1#02.a'], explanationIdx: [0, 1, 2, 5, 6], workedExampleIds: ['cty03.we1', 'cty03.we3', 'cty03.we4', 'cty03.we5'], checkIds: ['cty03.g1', 'cty03.g2', 'cty03.i1', 'cty03.td2'] },
    { unitId: 'C12-CTY-03', objective: 'Explain that differentiability implies continuity and that the converse is false (|x| at 0)', requirements: ['III.1#02.b'], explanationIdx: [3, 4], workedExampleIds: ['cty03.we2'], checkIds: ['cty03.g3', 'cty03.i2', 'cty03.i3', 'cty03.td1'] },
  ],
  mistakes: [
    { id: 'cty03.m1', misconception: 'Continuous at c, so differentiable at c.', feedback: '|x| at 0 is continuous with one-sided derivatives −1 and 1: not differentiable.' },
    { id: 'cty03.m2', misconception: 'Reading the derivative off the formulas on each side without using f(c).', feedback: 'The difference quotient uses the actual value f(c); a jump makes one side unbounded.' },
    { id: 'cty03.m3', misconception: 'Swapping the one-sided derivatives at end points.', feedback: 'At a left end point only the right-hand derivative exists; at a right end point only the left-hand one.' },
    { id: 'cty03.m4', misconception: 'Every modulus makes a corner.', feedback: 'x|x| is differentiable at 0 with derivative 0.' },
  ],
});

// ---------------------------------------------------------------------------- safeguards, decisions, order
const ARCH = 'continuity at a point / on a set';
export const C12_CTY_SAFEGUARDS_B: AppliedSafeguard[] = [
  { unitId: 'C12-CTY-01', type: 'ERRATUM', ref: 'ERR-19', artifactId: CTY01_ID, appliedAs: 'VISUAL', evidence: 'cty01_fig_recip',
    note: 'Fig 5.3 is redrawn from the model with the third-quadrant point at (−1/3, −3) and every negative tick signed; PRAGATI_PROPOSED, not an official NCERT erratum' },
  { unitId: 'C12-CTY-01', type: 'UNRESOLVED_SOURCE_ELEMENT', ref: 'ERR-19', artifactId: CTY01_ID, appliedAs: 'VISUAL', evidence: 'cty01_fig_recip',
    note: 'whether the printed negative tick labels carry a minus sign stays UNRESOLVED; the redraw signs its own ticks and does not depend on the answer' },
  { unitId: 'C12-CTY-01', type: 'ERRATUM', ref: 'ERR-20', artifactId: CTY01_ID, appliedAs: 'VISUAL', evidence: 'cty01_fig_three_case',
    note: 'Fig 5.5 is redrawn with the value f(1) = 0 as a filled dot and both line ends open; the printed figure is not reused; PRAGATI_PROPOSED' },
  { unitId: 'C12-CTY-01', type: 'DOMAIN_RESTRICTION', ref: 'C12-CTY-01', artifactId: CTY01_ID, appliedAs: 'TEXT', evidence: 'Continuity at c is asked only when c is in the domain of f',
    note: 'stated in the explanation; enforced by continuityAt, which returns NOT_IN_DOMAIN (never DISCONTINUOUS) outside the domain' },
  { unitId: 'C12-CTY-01', type: 'REQUIRED_REPRESENTATION', ref: 'Fig 5.1', artifactId: CTY01_ID, appliedAs: 'VISUAL', evidence: 'cty01_fig_jump',
    note: 'the jump with a filled dot (value) on the left and an open circle on the right, computed by the model' },
  { unitId: 'C12-CTY-01', type: 'REQUIRED_REPRESENTATION', ref: 'Fig 5.2', artifactId: CTY01_ID, appliedAs: 'VISUAL', evidence: 'cty01_fig_isolated',
    note: 'the line with an open circle at the limit and the isolated filled value, computed by the model' },
  { unitId: 'C12-CTY-01', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH, artifactId: CTY01_ID, appliedAs: 'MODEL', evidence: 'continuity: continuityAt, oneSidedLimit, limitAt, valueAt, cancelCommonFactor',
    note: 'the continuity and derivative domain model (continuity.ts) over typed expressions (calculusExpression.ts)' },
  { unitId: 'C12-CTY-02', type: 'DOMAIN_RESTRICTION', ref: 'C12-CTY-02', artifactId: CTY02_ID, appliedAs: 'TEXT', evidence: 'f/g is continuous at every point where g(x) ≠ 0',
    note: 'stated in Theorem 1; enforced by evaluation (a zero denominator is UNDEFINED, never 0) and by excludedPointsIn' },
  { unitId: 'C12-CTY-02', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH, artifactId: CTY02_ID, appliedAs: 'MODEL', evidence: 'continuity: continuityOnDomain, algebraCertificate, excludedPointsIn, continuityAt',
    note: 'continuity on the domain, with the algebra rule as a sufficient certificate only' },
];

const ARCH_DIFF = 'chain, implicit, inverse-trig, log, parametric, second derivatives';
export const C12_CTY_SAFEGUARDS_C: AppliedSafeguard[] = [
  { unitId: 'C12-CTY-03', type: 'ERRATUM', ref: 'ERR-21', artifactId: CTY03_ID, appliedAs: 'TEXT',
    evidence: 'at the left end point a only the right-hand derivative is used, and at the right end point b only the left-hand derivative',
    note: 'authored from the corrected mathematics; the printed swapped wording is not copied; PRAGATI_PROPOSED, not an official NCERT erratum' },
  { unitId: 'C12-CTY-03', type: 'DOMAIN_RESTRICTION', ref: 'C12-CTY-03', artifactId: CTY03_ID, appliedAs: 'TEXT',
    evidence: 'At an end point of the domain only one side exists, so the derivative there is one-sided',
    note: 'stated in the explanation; enforced by differentiabilityAt, which returns DIFFERENTIABLE_ONE_SIDED with the inside side only' },
  { unitId: 'C12-CTY-03', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH_DIFF, artifactId: CTY03_ID, appliedAs: 'MODEL', evidence: 'continuity: differentiabilityAt, oneSidedDerivative, differenceQuotient',
    note: 'introductory one-sided derivatives only (the pilot authorization); the techniques this capability names belong to CTY-04 to CTY-10 and are recorded in the architecture findings ledger, not implemented' },
];

export const GRANULARITY_DECISIONS_C134: GranularityDecision[] = [
  { id: 'GD-C12-CTY0102', units: ['C12-CTY-01', 'C12-CTY-02'],
    question: 'Should continuity at a point (CTY-01) and continuity on a domain with the algebra and composition rules (CTY-02) share one artifact?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: ['CTY-01 is a pointwise test from three exact quantities (value, left-hand and right-hand limits), with the required Fig 5.1 and Fig 5.2 relationships and two printed-figure corrections; CTY-02 is global reasoning from rules (Theorem 1, Theorem 2) with a sufficiency caveat. Sharing was evaluated and not adopted: the pointwise test and its figures would crowd out the rules.',
      'Each has its own CBSE children (III.1#01.a–b; III.1#01.c–e). CTY-02 lists CTY-01 as its prerequisite and recalls the test in one sentence without repeating it.', 'Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = [...byUnitC(arts, 'C12-CTY-01'), ...byUnitC(arts, 'C12-CTY-02')]; return [['artifacts', a.map((y) => y.contentArtifactId)], ['separate', summaryOfC(a)]]; } },
  { id: 'GD-C12-CTY03', units: ['C12-CTY-03'],
    question: 'Should differentiability (CTY-03) be one artifact, or be merged into CTY-01 or into the differentiation techniques that follow (CTY-04 onwards)?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: ['CTY-03 is conceptual (the derivative as a limit, one-sided derivatives, Theorem 3 and its false converse, the end-point convention with ERR-21 corrected); the techniques of §5.3.1 onwards are procedural and are not authorized in this pilot. Merging with CTY-01 was evaluated and not adopted: it would bury III.1#02.a–b in a lesson about limits of values.',
      'Boundary recorded: CTY-03 stops before Table 5.3 is used as a technique. Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = byUnitC(arts, 'C12-CTY-03'); return [['artifacts', a.map((y) => y.contentArtifactId)], ['single', summaryOfC(a)]]; } },
];
const byUnitC = (arts: AuthoredSection[], u: string) => arts.filter((a) => (a.canonicalUnitIds ?? []).includes(u));
const summaryOfC = (xs: AuthoredSection[]) => xs.map((y) => ({ id: y.contentArtifactId, explanation: y.explanation.length,
  workedExamples: y.workedExamples.length, checks: y.guidedPractice.length + y.independentPractice.length + y.reasoningApplication.length, visuals: y.visuals.length,
  objectives: (y.objectivesTaught ?? []).length, requirements: [...new Set((y.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []))].sort(),
  prerequisites: y.sequence.prerequisiteSectionIds }));

export const C12_CTY_STAGE_B: AuthoredSection[] = [cty01, cty02];
export const C12_CTY_STAGE_C: AuthoredSection[] = [cty03];
export const CH05_ORDER: string[] = [CTY01_ID, CTY02_ID, CTY03_ID];
export const C12_CTY_SAFEGUARDS: AppliedSafeguard[] = [...C12_CTY_SAFEGUARDS_B, ...C12_CTY_SAFEGUARDS_C];

/** Every authored Chapter 5 artifact, in teaching order. */
export const CLASS12_CONTINUITY_SECTIONS: AuthoredSection[] = [...C12_CTY_STAGE_B, ...C12_CTY_STAGE_C];
