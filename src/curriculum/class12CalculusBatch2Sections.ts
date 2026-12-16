// ===========================================================================
// v0.84.0-c12.28 checkpoint 136 — CLASS 12 CALCULUS BATCH 2: THE CHAIN RULE (C12-CTY-04) AND PARAMETRIC DERIVATIVES
// (C12-CTY-09).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2 (C12-Q20), for these two units only. Built like the pilot
// (pilotLesson), with one addition — every derivative the lessons state is CHECKED when this module loads:
//   * a derivative formula is passed to derivativeChecker.checkDerivativeClaim (or checkParametricClaim) with the
//     exclusions the prose states; the module throws unless the expected category is returned (normally
//     EXACT_ALGEBRAIC_IDENTITY_VERIFIED: an exact identity on the whole domain, domains compared exactly). A value at a
//     point is the exact derivative at that point;
//   * a statement about the chain rule's hypotheses is checkChainRule's conclusion, never inferred from the formula;
//   * a statement about a parametric point is checkParametricPoint's result: quotient availability and the curve's
//     local shape decided separately;
//   * trigonometric statements are OUTSIDE the exact model. They are derived by hand and recorded, claim by claim, as
//     AI_ANALYTICAL_DERIVATION_VERIFIED in the claim ledger (class12-source/CLASS12_CALCULUS_CLAIM_LEDGER.c12_28.json);
//     no human mathematical review has taken place;
//   * every model claim is registered (CTY04_MODEL_CLAIMS, CTY09_MODEL_CLAIMS) so the ledger records what was checked;
//   * explanations, examples and checks are original; NCERT is cited by section and folio, not reproduced. The Class 11
//     formative chain-rule lesson's examples ((x² + 1)³, (3x + 2)⁵, sin(x²)) are not repeated;
//   * status is `authored_draft`. Nothing is reviewed by a human or published.
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import { INSPECTED, PART_I, type AppliedSafeguard, type GranularityDecision, pilotLesson } from './class12PilotSections';
import { type Expr, type ExpressionFunction, abs, add, compose, div, fn, formatExpr, mul, neg, num, pow, sub, v } from './calculusExpression';
import { type DifferentiabilityVerdict } from './continuity';
import { continuityGraph } from './continuityFigures';
import { parametricCurve } from './parametricFigures';
import {
  type ChainRuleCheck, type ParametricPointCheck, type VerificationCategory, checkChainRule, checkDerivativeClaim, checkParametricClaim,
  checkParametricPoint, parameterValuesAt,
} from './derivativeChecker';
import { CH05, CTY02_ID, CTY03_ID } from './class12ContinuitySections';
import { type Rational, exact, formatExactMath } from './exactRational';

const fmt = formatExactMath;
const R = (n: number, d = 1): Rational => exact(n, d);
const x = v('x'), t = v('t'), u = v('u');
const REL05_ID = 'ncert_lemh1_s1_4_f1_composition_lesson';
const C11_ALGEBRA_OF_DERIVATIVES = 'ncert_kemh1_s12_5_1_algebra_of_derivatives_lesson';
const C11_CHAIN_FORMATIVE = 'cbse_fo11_chain_rule_lesson';
export const CTY04_ID = 'ncert_lemh1_s5_3_1_composite_derivatives_lesson';
export const CTY09_ID = 'ncert_lemh1_s5_6_parametric_derivatives_lesson';

const TITLES: Record<string, string> = { '5.3': 'Differentiability', '5.6': 'Derivatives of Functions in Parametric Forms' };
/** NCERT Class XII Part I, lemh105.pdf: folio = PDF page + 103 (as in the pilot). */
const ctySource = (sub_: string, folio: number, label: string, ref: string): AuthoredSection['source'] => {
  const parent = sub_.split('.').slice(0, 2).join('.');
  return {
    officialChapterId: CH05, officialSectionId: `ncert_lemh1_s${parent.replace('.', '_')}`,
    ...(sub_ !== parent ? { officialSubsectionNumber: sub_ } : {}),
    sectionNumber: parent, exactTitle: TITLES[parent], startPage: folio, textbook: PART_I, inspectionDate: INSPECTED,
    sourceLabel: label, sourceReference: `${ref}; class12-source/inspection/readings/ch05.json`,
  };
};

// ---------------------------------------------------------------------------- checked claims (the ledger's model half)
export type ModelClaim = { readonly id: string; readonly item: string; readonly statement: string; readonly expected: VerificationCategory | string; readonly run: () => { category: string; detail: unknown } };
const claims04: ModelClaim[] = [], claims09: ModelClaim[] = [];
const fail = (id: string, got: string, want: string): never => { throw new Error(`calculus batch 2: claim ${id} — the checker says ${got}, the lesson needs ${want}`); };

type Derived = { readonly text: string; readonly at: (c: Rational) => string };
/** A derivative formula the lesson states: checked exactly (identity + domains) before it can be quoted. */
function derivative(reg: ModelClaim[], id: string, item: string, f: ExpressionFunction, claim: Expr, stated: Rational[] = [], points: Rational[] = [],
  expected: VerificationCategory = 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED'): Derived {
  const run = () => checkDerivativeClaim(f, { expr: claim, statedExclusions: stated }, points);
  const r = run(); if (r.category !== expected) fail(id, r.category, expected);
  const statement = `d/dx ${formatExpr(f.expr)} = ${formatExpr(claim)}${stated.length ? ` for x ≠ ${stated.map(fmt).join(', ')}` : ''}${points.length ? `; checked at x = ${points.map(fmt).join(', ')}` : ''}`;
  reg.push({ id, item, statement, expected, run: () => { const q = run(); return { category: q.category, detail: { identity: q.identity, points: q.points.map((p) => ({ point: fmt(p.point), agreement: p.agreement, claimValue: p.claimValue && fmt(p.claimValue) })) } }; } });
  const at = (c: Rational) => { const p = r.points.find((z) => z.point.num === c.num && z.point.den === c.den); if (!p || !p.claimValue || (p.agreement !== 'AGREES' && p.agreement !== 'AGREES_ONE_SIDED')) throw new Error(`claim ${id}: no checked value at ${fmt(c)}`); return fmt(p.claimValue); };
  return { text: formatExpr(claim), at };
}
/** A claim that a student's formula is WRONG: the checker must refute it. */
function refuted(reg: ModelClaim[], id: string, item: string, f: ExpressionFunction, wrong: Expr, stated: Rational[] = []): string {
  const run = () => checkDerivativeClaim(f, { expr: wrong, statedExclusions: stated });
  const r = run(); if (r.category !== 'REFUTED') fail(id, r.category, 'REFUTED');
  reg.push({ id, item, statement: `the student's d/dx ${formatExpr(f.expr)} = ${formatExpr(wrong)} is wrong`, expected: 'REFUTED', run: () => { const q = run(); return { category: q.category, detail: q.identity }; } });
  return formatExpr(wrong);
}
/** The chain rule at a point: the conclusion the lesson states must be the checker's. */
function chain(reg: ModelClaim[], id: string, item: string, outer: ExpressionFunction, inner: ExpressionFunction, c: Rational, expected: ChainRuleCheck['conclusion']): ChainRuleCheck {
  const run = () => checkChainRule(outer, inner, c);
  const r = run(); if (r.conclusion !== expected) fail(id, r.conclusion, expected);
  reg.push({ id, item, statement: `chain rule for (${formatExpr(outer.expr)}) ∘ (${formatExpr(inner.expr)}) at ${fmt(c)}: ${expected}`, expected,
    run: () => { const q = run(); return { category: q.conclusion, detail: { hypotheses: q.hypotheses, formulaValue: q.formulaValue && fmt(q.formulaValue), composite: q.composite.verdict } }; } });
  return r;
}
const derivOf = (d: DifferentiabilityVerdict) => { if (d.verdict !== 'DIFFERENTIABLE') throw new Error('not differentiable'); return fmt(d.derivative); };

// ============================================================================ C12-CTY-04 — THE CHAIN RULE
const sq = (e: Expr) => pow(e, 2);
// the motivating composite, checked against its expansion
export const CTY04_MOTIVATE = fn(sq(sub(mul(num(3), x), num(1))));
export const CTY04_MOTIVATE_EXPANDED = fn(add(sub(mul(num(9), pow(x, 2)), mul(num(6), x)), num(1)));
const d04Motivate = derivative(claims04, 'C04-01', 'expl.3', CTY04_MOTIVATE, mul(mul(num(2), sub(mul(num(3), x), num(1))), num(3)));
const d04MotivateExp = derivative(claims04, 'C04-02', 'expl.3', CTY04_MOTIVATE_EXPANDED, sub(mul(num(18), x), num(6)));
export const CTY04_POWER12 = fn(pow(sub(mul(num(3), x), num(1)), 12));
const d04Power12 = derivative(claims04, 'C04-27', 'expl.3', CTY04_POWER12, mul(mul(num(12), pow(sub(mul(num(3), x), num(1)), 11)), num(3)), [], [R(0), R(1, 3)]);
// worked examples
export const CTY04_WE1 = fn(pow(sub(num(1), mul(num(2), x)), 5));
const d04we1 = derivative(claims04, 'C04-03', 'cty04.we1', CTY04_WE1, mul(num(-10), pow(sub(num(1), mul(num(2), x)), 4)), [], [R(1)]);
export const CTY04_WE2 = fn(div(num(1), sub(pow(x, 2), num(4))));
const d04we2 = derivative(claims04, 'C04-04', 'cty04.we2', CTY04_WE2, div(mul(num(-2), x), sq(sub(pow(x, 2), num(4)))), [], [R(1)]);
export const CTY04_WE2_OUTER = fn(div(num(1), u), 'u');
export const CTY04_WE2_INNER = fn(sub(pow(x, 2), num(4)));
const c04we2At2 = chain(claims04, 'C04-05', 'cty04.we2', CTY04_WE2_OUTER, CTY04_WE2_INNER, R(2), 'NOT_IN_DOMAIN');
const N_INNER = add(pow(add(pow(x, 2), num(1)), 3), num(1));
export const CTY04_WE3 = fn(sq(N_INNER));
const d04we3 = derivative(claims04, 'C04-06', 'cty04.we3,expl.6', CTY04_WE3, mul(mul(mul(num(2), N_INNER), mul(num(3), sq(add(pow(x, 2), num(1))))), mul(num(2), x)), [], [R(1)]);
export const CTY04_ABS = fn(abs(x));
export const CTY04_ABS_SQUARED = compose(fn(sq(u), 'u'), CTY04_ABS);
const c04we5 = chain(claims04, 'C04-07', 'cty04.we5', fn(sq(u), 'u'), CTY04_ABS, R(0), 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE');
export const CTY04_LIN = fn(sub(mul(num(2), x), num(1)));
const c04corner = chain(claims04, 'C04-08', 'cty04.we5', fn(abs(u), 'u'), CTY04_LIN, R(1, 2), 'HYPOTHESES_FAIL_COMPOSITE_NOT_DIFFERENTIABLE');
const c04cube = chain(claims04, 'C04-09', 'expl.7', fn(pow(u, 3), 'u'), fn(abs(sub(mul(num(2), x), num(1)))), R(1, 2), 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE');
export const CTY04_CONST = compose(fn(num(5), 'u'), fn(div(num(1), x)));
const d04const = derivative(claims04, 'C04-10', 'expl.4', CTY04_CONST, num(0), [R(0)], [R(0), R(2)]);
const c04const = chain(claims04, 'C04-11', 'expl.4', fn(num(5), 'u'), fn(div(num(1), x)), R(0), 'NOT_IN_DOMAIN');
export const CTY04_HIDDEN = fn(pow(div(sub(pow(x, 2), num(1)), sub(x, num(1))), 3));
const d04hidden = derivative(claims04, 'C04-12', 'cty04.we6,expl.5', CTY04_HIDDEN, mul(num(3), sq(add(x, num(1)))), [R(1)], [R(1), R(2)]);
const d04hiddenNoStated = derivative(claims04, 'C04-13', 'cty04.we6', CTY04_HIDDEN, mul(num(3), sq(add(x, num(1)))), [], [], 'PARTIALLY_VERIFIED');
// guided
export const CTY04_G1 = fn(pow(add(pow(x, 3), mul(num(2), x)), 4));
const d04g1 = derivative(claims04, 'C04-14', 'cty04.g1', CTY04_G1, mul(mul(num(4), pow(add(pow(x, 3), mul(num(2), x)), 3)), add(mul(num(3), pow(x, 2)), num(2))), [], [R(1)]);
export const CTY04_G2 = fn(div(num(1), pow(add(num(1), pow(x, 2)), 3)));
const d04g2 = derivative(claims04, 'C04-15', 'cty04.g2', CTY04_G2, div(mul(num(-6), x), pow(add(num(1), pow(x, 2)), 4)), [], [R(1)]);
const c04g3 = chain(claims04, 'C04-16', 'cty04.g3', fn(abs(u), 'u'), fn(pow(x, 3)), R(0), 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE');
// independent
export const CTY04_I1 = fn(pow(sub(mul(num(2), pow(x, 2)), num(3)), 3));
const d04i1 = derivative(claims04, 'C04-17', 'cty04.i1', CTY04_I1, mul(mul(num(12), x), sq(sub(mul(num(2), pow(x, 2)), num(3)))), [], [R(1)]);
export const CTY04_I2 = fn(div(num(1), sq(sub(mul(num(3), x), num(1)))));
const d04i2 = derivative(claims04, 'C04-18', 'cty04.i2', CTY04_I2, div(num(-6), pow(sub(mul(num(3), x), num(1)), 3)));
export const CTY04_I3 = fn(pow(sub(num(5), pow(x, 3)), 4));
const d04i3 = derivative(claims04, 'C04-19', 'cty04.i3', CTY04_I3, mul(mul(num(-12), pow(x, 2)), pow(sub(num(5), pow(x, 3)), 3)), [], [R(1)]);
const w04i3 = refuted(claims04, 'C04-20', 'cty04.i3', CTY04_I3, mul(num(4), pow(sub(num(5), pow(x, 3)), 3)));
const d04i5 = derivative(claims04, 'C04-21', 'cty04.i5', CTY04_CONST, num(0), [], [R(0)], 'REFUTED');
// mastery
export const CTY04_M1 = fn(pow(sub(num(4), pow(x, 2)), 3));
const d04m1 = derivative(claims04, 'C04-22', 'cty04.mc1', CTY04_M1, mul(mul(num(-6), x), sq(sub(num(4), pow(x, 2)))), [], [R(1)]);
export const CTY04_M2 = fn(div(num(2), sq(sub(x, num(3)))));
const d04m2 = derivative(claims04, 'C04-23', 'cty04.mc2', CTY04_M2, div(num(-4), pow(sub(x, num(3)), 3)), [R(3)]);
const c04m3 = chain(claims04, 'C04-24', 'cty04.mc3', fn(sq(u), 'u'), fn(abs(sub(x, num(2)))), R(2), 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE');
const c04m5 = chain(claims04, 'C04-25', 'cty04.mc5', fn(div(num(1), u), 'u'), fn(sub(pow(x, 2), num(1))), R(1), 'NOT_IN_DOMAIN');
const c04m5ok = chain(claims04, 'C04-26', 'cty04.mc5', fn(div(num(1), u), 'u'), fn(sub(pow(x, 2), num(1))), R(2), 'CHAIN_RULE_APPLIES');
void d04i2; void d04hiddenNoStated; void c04we2At2; void c04const; void d04const; void d04i5; void c04m5;

const R0 = R(0);
export const CTY04_FIG_ABS_SQUARED = continuityGraph('cty04_fig_abs_squared', CTY04_ABS_SQUARED, { window: { xMin: -2, xMax: 2, yMin: -1, yMax: 4 }, marks: [R0], slopesAt: [R0],
  caption: `y = |x|², drawn with the two one-sided slopes at 0. Both are ${derivOf(c04we5.composite)}, so the composite is differentiable at 0 — although the inner function |x| is not. The chain rule's hypotheses fail here; the derivative was found directly from the difference quotient.`,
  altText: 'An upward parabola through the origin (a filled dot), with a dashed ray of slope 0 on each side of the origin, both lying along the x-axis.' });
export const CTY04_FIG_CONST = continuityGraph('cty04_fig_constant_composite', CTY04_CONST, { window: { xMin: -3, xMax: 3, yMin: -1, yMax: 6 }, label: [R0],
  caption: 'g(u) = 5 after f(x) = 1/x. The composite is 5 wherever 1/x exists, so its graph is the line y = 5 with the point at x = 0 missing (an open circle at (0, 5)): there is no value at 0, and so no derivative there.',
  altText: 'A horizontal line at height 5 with an open circle at (0, 5) on the y-axis; the line is drawn on both sides of the circle.' });

const cty04 = pilotLesson({
  id: CTY04_ID,
  source: ctySource('5.3.1', 120, '§5.3.1 Derivatives of composite functions: a composite compared with its expansion, Theorem 4 (the chain rule) and its extension to three functions',
    'lemh105 pp17–19 (folios 120–122): §5.3.1 begins at the foot of folio 120 with a composite compared with its expansion; Theorem 4 (chain rule; the proof is omitted in the source) and the three-function extension on folio 121; Example 21 and Exercise 5.2 on folios 121–122. ERR-23 (Miscellaneous Example 40, folio 141, an inverse trigonometric composite simplified without its domain) belongs to inverse trigonometric derivatives (CTY-06) and is not used; its principle — a simplification holds only on its domain — is taught with algebraic composites. No textbook example is reproduced'),
  units: ['C12-CTY-04'],
  prereq: [REL05_ID, CTY03_ID, C11_CHAIN_FORMATIVE, C11_ALGEBRA_OF_DERIVATIVES],
  assume: ['Composition of functions and its domain (C12-REL-05)', 'Differentiability at a point and one-sided derivatives (C12-CTY-03)',
    'The derivatives of polynomials, of sin x and cos x (radians), and the product and quotient rules (Class 11)', 'The chain rule met informally in Class 11'],
  notIntroduce: [['Implicit, inverse trigonometric, exponential, logarithmic and second-order differentiation', 'C12-CTY-05 to C12-CTY-08 and C12-CTY-10, not authorized'],
    ['Derivatives of curves given by a parameter', 'C12-CTY-09 (the next authorized lesson)']],
  goal: 'You will differentiate composite functions with the chain rule, say exactly when the rule applies, and keep track of where the derivative exists.',
  checks: ['Write (x³ + 1)⁵ as an outer function applied to an inner one.', 'Is |x| differentiable at 0?', 'Differentiate x⁴ − 3x and sin x.'],
  ifNot: 'Revisit composition (C12-REL-05), differentiability (C12-CTY-03) and the Class 11 chain-rule lesson.',
  vocab: [
    ['inner function', 'In f(g(x)), the function g, applied first to x.'],
    ['outer function', 'In f(g(x)), the function f, applied to the value g(x).'],
    ['chain rule', 'If g is differentiable at c and f is differentiable at g(c), then f ∘ g is differentiable at c and (f ∘ g)′(c) = f′(g(c))·g′(c).'],
    ['hypotheses', 'The conditions a theorem needs. If they fail, the theorem says nothing — it does not say the opposite.'],
  ],
  expl: [
    'A composite is built in stages. y = (x³ + 1)⁵ is u = x³ + 1 (the inner function, applied first) followed by y = u⁵ (the outer function). Read the expression from the inside out: the last operation applied is the outer function. A product such as x³·(x + 1)⁵ is not a composite of these two pieces — nothing is put inside anything.',
    'Why the derivatives multiply. When x changes by a small amount Δx, the inner value changes by Δu, and then y changes by Δy. If Δu ≠ 0, Δy/Δx = (Δy/Δu)·(Δu/Δx). As Δx → 0, Δu → 0 as well (the inner function is continuous), so the first factor tends to dy/du and the second to du/dx. Rates of change along a chain multiply. This sketch needs Δu ≠ 0 for Δx near 0; a complete proof deals with the other case too, and NCERT states the theorem without proof.',
    'The chain rule (NCERT Theorem 4). Suppose g is differentiable at c and f is differentiable at g(c). Then f ∘ g is differentiable at c, and (f ∘ g)′(c) = f′(g(c))·g′(c). With u = g(x) and y = f(u) this is dy/dx = (dy/du)·(du/dx) — a product of two rates, not a cancellation of fractions. Notice the order of evaluation: the outer derivative is taken at the inner value g(c), not at c.',
    `A check you can do by hand. (3x − 1)² expands to ${formatExpr(CTY04_MOTIVATE_EXPANDED.expr)}, whose derivative is ${d04MotivateExp.text}. The chain rule gives ${d04Motivate.text} — the same function. For (3x − 1)¹² expanding means thirteen terms; the chain rule gives ${d04Power12.text} at once.`,
    `A derivative can exist only at points where the composite is defined, and the chain rule may be used only where its hypotheses hold. For 1/(x² − 4), the outer function 1/u is differentiable only for u ≠ 0, so the chain rule gives ${d04we2.text} for every x except ±2 — and at ±2 the function itself is not defined, so there is no derivative there. A constant outer function does not remove the inner restriction: if g(u) = 5 and f(x) = 1/x, then g(f(x)) = 5 only for x ≠ 0. Its derivative is ${formatExpr(num(0))} for x ≠ 0, and at 0 there is no value and so no derivative (the graph is y = 5 with a gap at x = 0).`,
    'A rule obtained by simplifying is the same function only where the original is defined. ((x² − 1)/(x − 1))³ equals (x + 1)³ for x ≠ 1 but is not defined at 1. So its derivative is 3(x + 1)² for x ≠ 1, and at 1 there is no derivative. Writing "3(x + 1)²" without "x ≠ 1" claims a derivative at a point that is not in the domain.',
    `Several layers: apply the rule once per layer, from the outside in. y = ((x² + 1)³ + 1)² has three: squaring, then "cube and add 1", then x² + 1. dy/dx = ${d04we3.text}. At x = 1 this is ${d04we3.at(R(1))}.`,
    `The hypotheses are sufficient, not necessary. If they fail, decide the composite directly. |x|² at 0: the inner function |x| is not differentiable at 0, so the chain rule does not apply — yet the composite is differentiable there, with derivative ${derivOf(c04we5.composite)} (its difference quotient is |h|²/h, which tends to 0). By contrast |2x − 1| at 1/2 fails the outer hypothesis (|u| at 0) and really is not differentiable: its one-sided derivatives are ${c04corner.composite.verdict === 'NOT_DIFFERENTIABLE' && c04corner.composite.left?.kind === 'FINITE' ? fmt(c04corner.composite.left.value) : '?'} and ${c04corner.composite.verdict === 'NOT_DIFFERENTIABLE' && c04corner.composite.right?.kind === 'FINITE' ? fmt(c04corner.composite.right.value) : '?'}. And |2x − 1|³ at 1/2 is differentiable (derivative ${derivOf(c04cube.composite)}) although its inner function is not. A failed hypothesis is a reason to look again, never a proof of non-differentiability.`,
    'Trigonometric composites (angles in radians). From Class 11, d/dx sin x = cos x and d/dx cos x = −sin x. With the chain rule: d/dx sin(g(x)) = cos(g(x))·g′(x) and d/dx cos(g(x)) = −sin(g(x))·g′(x), wherever g is differentiable. For example d/dx cos(3x² − 1) = −6x sin(3x² − 1) for every real x, and d/dx sin³x = 3 sin²x · cos x (here sin³x means (sin x)³: the cube is the outer function).',
  ],
  rep: ['Leibniz form dy/dx = (dy/du)·(du/dx) beside the prime form f′(g(x))·g′(x)', 'Graphs drawn from the model: |x|² with its two one-sided slopes at 0; 5 ∘ (1/x) as a line with a gap'],
  representationFamilies: ['graph:continuity' as never],
  visuals: [CTY04_FIG_ABS_SQUARED, CTY04_FIG_CONST] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'cty04.we1', prompt: 'Differentiate (1 − 2x)⁵ and find its derivative at x = 1.',
      steps: [['Inner u = 1 − 2x, with du/dx = −2. Outer y = u⁵, with dy/du = 5u⁴.', 'Name the layers before differentiating.'],
        [`dy/dx = 5(1 − 2x)⁴ · (−2) = ${d04we1.text}.`, 'The outer derivative is evaluated at the inner function.'],
        [`At x = 1: ${d04we1.at(R(1))}.`, 'Substitute after differentiating.']],
      answer: `${d04we1.text}; at x = 1 it is ${d04we1.at(R(1))}.` },
    { id: 'cty04.we2', prompt: 'Differentiate 1/(x² − 4). Where does the derivative exist?',
      steps: [['Inner u = x² − 4 (du/dx = 2x); outer y = 1/u (dy/du = −1/u², for u ≠ 0).', 'The outer function has its own restriction.'],
        [`dy/dx = −1/(x² − 4)² · 2x = ${d04we2.text}.`, 'Multiply the two rates.'],
        ['The outer hypothesis needs x² − 4 ≠ 0, so x ≠ ±2. At ±2 the function is not defined, so there is no derivative there.', 'The answer comes with its domain.']],
      answer: `${d04we2.text}, for every real x except 2 and −2.` },
    { id: 'cty04.we3', prompt: 'Differentiate y = ((x² + 1)³ + 1)² and evaluate dy/dx at x = 1.',
      steps: [['Outermost: squaring, giving 2((x² + 1)³ + 1).', 'Peel the layers from the outside.'],
        ['Next: (x² + 1)³ + 1, whose derivative is 3(x² + 1)² times the derivative of x² + 1.', 'The "+ 1" contributes nothing.'],
        [`Innermost: x² + 1, derivative 2x. Altogether dy/dx = ${d04we3.text}.`, 'One factor per layer.'],
        [`At x = 1: 2·9 · 3·4 · 2 = ${d04we3.at(R(1))}.`, 'Evaluate each factor, then multiply.']],
      answer: `${d04we3.text}; at x = 1 it is ${d04we3.at(R(1))}.` },
    { id: 'cty04.we4', prompt: 'Differentiate cos(3x² − 1), with x in radians.',
      steps: [['Inner u = 3x² − 1, du/dx = 6x; outer y = cos u, dy/du = −sin u.', 'Class 11 gives the derivative of cos.'],
        ['dy/dx = −sin(3x² − 1) · 6x.', 'Every real x: both functions are differentiable everywhere.']],
      answer: '−6x sin(3x² − 1), for every real x.' },
    { id: 'cty04.we5', prompt: 'Is |x|² differentiable at 0? Can the chain rule decide it?',
      steps: [['Outer y = u², inner u = |x|. The inner function is not differentiable at 0, so the chain rule\'s hypotheses fail.', 'The theorem does not apply — it does not say "no".'],
        [`Decide directly: the difference quotient is (|h|² − 0)/h = |h|·(|h|/h), which tends to 0 from both sides. So the derivative at 0 is ${derivOf(c04we5.composite)}.`, 'Use the definition when the rule is silent.'],
        [`Contrast: |2x − 1| at 1/2 has one-sided derivatives ${c04corner.composite.verdict === 'NOT_DIFFERENTIABLE' && c04corner.composite.left?.kind === 'FINITE' ? fmt(c04corner.composite.left.value) : '?'} and ${c04corner.composite.verdict === 'NOT_DIFFERENTIABLE' && c04corner.composite.right?.kind === 'FINITE' ? fmt(c04corner.composite.right.value) : '?'}: not differentiable.`, 'Failed hypotheses can go either way.']],
      answer: `Yes: |x|² is differentiable at 0 with derivative ${derivOf(c04we5.composite)}. The chain rule cannot decide it, because |x| is not differentiable at 0.` },
    { id: 'cty04.we6', prompt: 'A classmate simplifies ((x² − 1)/(x − 1))³ to (x + 1)³ and writes the derivative 3(x + 1)². What is missing?',
      steps: [['(x² − 1)/(x − 1) = x + 1 only for x ≠ 1; at 1 the original is not defined.', 'Simplifying does not extend the domain.'],
        [`So d/dx ((x² − 1)/(x − 1))³ = ${d04hidden.text} for x ≠ 1; at x = 2 this is ${d04hidden.at(R(2))}.`, 'The formula is right where it applies.'],
        ['At x = 1 there is no value, so there is no derivative: "for x ≠ 1" must be part of the answer.', 'A derivative is stated with where it holds.']],
      answer: `${d04hidden.text} for x ≠ 1; there is no derivative at 1.` },
  ],
  g: [
    { id: 'cty04.g1', prompt: 'Differentiate (x³ + 2x)⁴ and find the derivative at x = 1.', hint: 'Inner x³ + 2x; its derivative is 3x² + 2.',
      answer: `${d04g1.text}; at x = 1 it is ${d04g1.at(R(1))}.`, why: `Outer derivative 4u³ at u = x³ + 2x, times the inner derivative 3x² + 2. At 1: 4·3³·5 = ${d04g1.at(R(1))}.` },
    { id: 'cty04.g2', prompt: 'Differentiate 1/(1 + x²)³. Is any real x excluded?', hint: 'Write it as u⁻³ with u = 1 + x². Can u be 0?',
      answer: `${d04g2.text}; no real x is excluded.`, why: `dy/du = −3u⁻⁴ and du/dx = 2x, so the derivative is −3(1 + x²)⁻⁴·2x. Since 1 + x² ≥ 1, it is never 0. At x = 1 the derivative is ${d04g2.at(R(1))}.` },
    { id: 'cty04.g3', prompt: 'Can the chain rule show that |x³| is differentiable at 0? Is it differentiable there?', hint: 'Outer |u|, inner x³. Check the outer function at u = 0.',
      answer: `The chain rule cannot (|u| is not differentiable at u = 0), but |x³| is differentiable at 0 with derivative ${derivOf(c04g3.composite)}.`,
      why: 'The outer hypothesis fails, so the theorem is silent. Directly: |h³|/h = h·|h|, which tends to 0 from both sides.' },
    { id: 'cty04.g4', prompt: 'Differentiate sin(4x − 1), with x in radians.', hint: 'The derivative of sin is cos; the inner derivative is 4.',
      answer: '4 cos(4x − 1), for every real x.', why: 'dy/du = cos u at u = 4x − 1, times du/dx = 4.' },
  ],
  i: [
    { id: 'cty04.i1', prompt: 'Find the derivative of (2x² − 3)³ at x = 1.', answer: `${d04i1.text}; at x = 1 it is ${d04i1.at(R(1))}.`,
      why: `3(2x² − 3)²·4x. At x = 1: 3·(−1)²·4 = ${d04i1.at(R(1))}.` },
    { id: 'cty04.i2', prompt: 'Differentiate 1/(3x − 1)² and state where the derivative exists.', answer: `${d04i2.text}, for x ≠ 1/3.`,
      why: 'Write it as u⁻² with u = 3x − 1: −2u⁻³·3. At x = 1/3 the function is not defined, so there is no derivative.' },
    { id: 'cty04.i3', prompt: `A student writes d/dx (5 − x³)⁴ = ${w04i3}. What is wrong, and what is the derivative?`,
      answer: `The inner derivative −3x² is missing: the derivative is ${d04i3.text}.`, why: `At x = 1 the student's formula gives 4·4³ = 256, but the derivative is ${d04i3.at(R(1))}.` },
    { id: 'cty04.i4', prompt: 'Differentiate sin³x, with x in radians.', answer: '3 sin²x · cos x, for every real x.',
      why: 'sin³x = (sin x)³: the cube is the outer function, so 3(sin x)² times the derivative of sin x, which is cos x.' },
    { id: 'cty04.i5', prompt: 'If g(u) = 5 and f(x) = 1/x, is the derivative of g ∘ f equal to 0 for every real x?', answer: 'No — it is 0 for every x ≠ 0, and there is no derivative at 0.',
      why: 'g ∘ f is not defined at 0, because 1/0 does not exist. A derivative needs a value at the point.' },
  ],
  td: [
    { id: 'cty04.td1', prompt: 'dy/dx = (dy/du)·(du/dx) looks like cancelling du. Why is that not a proof?',
      reasoning: 'dy/du and du/dx are limits, not fractions, so there is nothing to cancel. The real argument writes Δy/Δx = (Δy/Δu)·(Δu/Δx) for small, non-zero changes and lets Δx → 0; it needs Δu ≠ 0, and the complete proof handles the case Δu = 0 separately. The notation is a good memory aid because it matches that argument, not because it is arithmetic.' },
    { id: 'cty04.td2', prompt: 'A classmate argues: "|x| is not differentiable at 0, so (|x|)² cannot be." Where is the mistake?',
      reasoning: 'The chain rule says: IF both hypotheses hold, THEN the composite is differentiable. When a hypothesis fails it says nothing at all. (|x|)² = x² is differentiable at 0 with derivative 0. Sometimes a failed hypothesis does come with a non-differentiable composite (|2x − 1| at 1/2), so each case must be checked directly.' },
  ],
  summary: 'For a composite f(g(x)): if g is differentiable at c and f is differentiable at g(c), then (f ∘ g)′(c) = f′(g(c))·g′(c) — the outer derivative taken at the inner value, times the inner derivative. Apply it once per layer. State every derivative with the set where it holds: a derivative can exist only where the composite is defined, and simplifying never enlarges that set. The rule may be used only where its hypotheses hold; where one fails, decide the composite directly from the difference quotient.',
  next: 'Next: curves given by a parameter, where the chain rule gives dy/dx = (dy/dt)/(dx/dt) (C12-CTY-09). Implicit differentiation (§5.3.2) uses the chain rule too; it is not yet authorized.',
  t: ['Differentiate composites with the chain rule, checking its hypotheses and the domain of the result.',
    ['Composition and its domain (C12-REL-05)', 'Differentiability (C12-CTY-03)', 'Class 11 derivatives of polynomials, sin and cos; the Class 11 chain-rule lesson'],
    ['"outer at the inner, times the inner"', '"one factor per layer"', '"hypotheses fail → look again, not \'no\'"', '"a derivative comes with where it holds"'],
    ['Every algebraic derivative in this lesson is checked by Pragati\'s exact derivative checker as an identity on the whole domain, with the domains compared exactly; values at points are exact derivatives. The trigonometric results (cos(3x² − 1), sin(4x − 1), sin³x) are outside the checker and were derived by hand by the AI reviewer, independently of the lesson text; no human mathematical review has taken place.',
      'NCERT gives the chain rule (Theorem 4) without proof. The lesson gives the usual sketch and says what it leaves out (the case Δu = 0).',
      'ERR-23 (Miscellaneous Example 40, folio 141) simplifies an inverse trigonometric composite "for all real numbers" without its domain. It belongs to CTY-06 and is not used here; the same principle is taught with ((x² − 1)/(x − 1))³. PRAGATI_PROPOSED correction, not an official NCERT erratum.',
      'The |x| examples go beyond the textbook on purpose: they separate "the rule applies" from "the function is differentiable".'],
    ['Ask learners to say the outer and inner function before writing anything.'], ['For a layered composite, write one factor per layer in a column, then multiply.'],
    ['Find where d/dx (1/(x² − a)) exists for different values of a (including a ≤ 0).']],
  objectives: [
    { unitId: 'C12-CTY-04', objective: 'State the chain rule with its hypotheses, explain why the rates multiply, and decide when the rule applies (and that a failed hypothesis does not prove non-differentiability)', requirements: ['III.1#03.a'], explanationIdx: [1, 2, 7], workedExampleIds: ['cty04.we5'], checkIds: ['cty04.g3', 'cty04.td1', 'cty04.td2', 'cty04.mc3', 'cty04.mc5'] },
    { unitId: 'C12-CTY-04', objective: 'Differentiate composite functions — polynomial, rational, nested and trigonometric — with the chain rule, stating where each derivative holds', requirements: ['III.1#03.b'], explanationIdx: [0, 3, 4, 5, 6, 8], workedExampleIds: ['cty04.we1', 'cty04.we2', 'cty04.we3', 'cty04.we4', 'cty04.we6'], checkIds: ['cty04.g1', 'cty04.g2', 'cty04.g4', 'cty04.i1', 'cty04.i2', 'cty04.i3', 'cty04.i4', 'cty04.i5', 'cty04.mc1', 'cty04.mc2', 'cty04.mc4'] },
  ],
  mastery: [
    { id: 'cty04.mc1', prompt: 'Find the derivative of (4 − x²)³ at x = 1.', answer: `${d04m1.at(R(1))}`, why: `The derivative is ${d04m1.text}: 3(4 − x²)² times −2x. At x = 1: 3·9·(−2) = ${d04m1.at(R(1))}.`, objective: 'III.1#03.b' },
    { id: 'cty04.mc2', prompt: 'Differentiate 2/(x − 3)² and say where the derivative exists.', answer: `${d04m2.text}, for x ≠ 3.`, why: 'Write it as 2u⁻² with u = x − 3: −4u⁻³·1. At 3 the function is not defined.', objective: 'III.1#03.b' },
    { id: 'cty04.mc3', prompt: 'Does the chain rule apply to |x − 2|² at x = 2? Is the function differentiable there?', answer: `The chain rule does not apply (|x − 2| is not differentiable at 2), but |x − 2|² is differentiable at 2 with derivative ${derivOf(c04m3.composite)}.`,
      why: 'The difference quotient is |h|²/h, which tends to 0 from both sides. A failed hypothesis is not a "no".', objective: 'III.1#03.a' },
    { id: 'cty04.mc4', prompt: 'A student writes d/dx cos(x²) = −sin(x²). Correct it.', answer: '−2x sin(x²).', why: 'The inner derivative 2x is missing: −sin(x²) is the outer derivative at the inner value, and it must be multiplied by d/dx (x²) = 2x.', objective: 'III.1#03.b' },
    { id: 'cty04.mc5', prompt: 'With f(u) = 1/u and g(x) = x² − 1, can the chain rule give (f ∘ g)′(1)? What about (f ∘ g)′(2)?',
      answer: `Not at 1: g(1) = 0 and f is not defined at 0, so f ∘ g has no value at 1. At 2 it applies: f′(g(2))·g′(2) = (−1/9)·4 = ${c04m5ok.formulaValue ? fmt(c04m5ok.formulaValue) : '?'}.`,
      why: 'The outer hypothesis is checked at the inner value g(c), not at c.', objective: 'III.1#03.a' },
  ],
  mistakes: [
    { id: 'cty04.m1', misconception: 'Forgetting the inner derivative.', feedback: 'd/dx (5 − x³)⁴ is 4(5 − x³)³ · (−3x²): the rate of the inner function is part of the answer.' },
    { id: 'cty04.m2', misconception: 'Evaluating the outer derivative at x instead of at the inner value.', feedback: 'The outer function receives g(x), so its derivative is taken at g(x): f′(g(x)), not f′(x).' },
    { id: 'cty04.m3', misconception: 'Treating a failed hypothesis as proof that the composite is not differentiable.', feedback: '|x|² is differentiable at 0 although |x| is not. When a hypothesis fails, decide the composite directly.' },
    { id: 'cty04.m4', misconception: 'Dropping a domain restriction after simplifying.', feedback: '((x² − 1)/(x − 1))³ has derivative 3(x + 1)² only for x ≠ 1; at 1 it has no value at all.' },
    { id: 'cty04.m5', misconception: 'Justifying dy/dx = (dy/du)(du/dx) by cancelling du.', feedback: 'They are limits, not fractions. The justification is the limit of (Δy/Δu)(Δu/Δx).' },
  ],
});

// ============================================================================ C12-CTY-09 — PARAMETRIC DERIVATIVES
const pfn = (e: Expr) => fn(e, 't');
/** A parametric slope formula the lesson states: (dy/dt)/(dx/dt) checked as an exact identity where the quotient exists. */
function slopeFormula(id: string, item: string, X: ExpressionFunction, Y: ExpressionFunction, claim: Expr, stated: Rational[] = [], ts: Rational[] = []): Derived {
  const run = () => checkParametricClaim(X, Y, { expr: claim, statedExclusions: stated }, ts);
  const r = run(); if (r.category !== 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED') fail(id, r.category, 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED');
  claims09.push({ id, item, statement: `x = ${formatExpr(X.expr)}, y = ${formatExpr(Y.expr)}: dy/dx = ${formatExpr(claim)}${stated.length ? ` for t ≠ ${stated.map(fmt).join(', ')}` : ''}`, expected: 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED',
    run: () => { const q = run(); return { category: q.category, detail: { identity: q.identity, points: q.points.map((p) => ({ t: fmt(p.t), status: p.quotient.status, agrees: p.agrees })) } }; } });
  const at = (c: Rational) => { const p = r.points.find((z) => z.t.num === c.num && z.t.den === c.den); if (!p || !p.agrees || !p.claimValue) throw new Error(`claim ${id}: no checked value at t = ${fmt(c)}`); return fmt(p.claimValue); };
  return { text: formatExpr(claim), at };
}
/** A statement about the curve at one parameter value: the quotient's status and the local shape, as the checker finds them. */
function atPoint(id: string, item: string, X: ExpressionFunction, Y: ExpressionFunction, t0: Rational, quotient: string, shape: string): ParametricPointCheck {
  const run = () => checkParametricPoint(X, Y, t0);
  const r = run(); if (r.quotient.status !== quotient || r.shape.kind !== shape) fail(id, `${r.quotient.status}/${r.shape.kind}`, `${quotient}/${shape}`);
  claims09.push({ id, item, statement: `x = ${formatExpr(X.expr)}, y = ${formatExpr(Y.expr)} at t = ${fmt(t0)}: quotient ${quotient}, curve ${shape}`, expected: `${quotient}/${shape}`,
    run: () => { const q = run(); return { category: `${q.quotient.status}/${q.shape.kind}`, detail: { point: q.point && `(${fmt(q.point.x)}, ${fmt(q.point.y)})`, quotient: q.quotient, shape: q.shape } }; } });
  return r;
}
const slopeOf = (r: ParametricPointCheck): string => {
  if (r.shape.kind === 'GRAPH_DIFFERENTIABLE') return fmt(r.shape.slope);
  if (r.quotient.status === 'AVAILABLE') return fmt(r.quotient.slope);
  throw new Error('no slope');
};
const ptOf = (r: ParametricPointCheck) => (r.point ? `(${fmt(r.point.x)}, ${fmt(r.point.y)})` : '?');

export const CTY09_P1_X = pfn(pow(t, 2)), CTY09_P1_Y = pfn(pow(t, 3));
const s09p1 = slopeFormula('C09-01', 'cty09.we1,expl.3', CTY09_P1_X, CTY09_P1_Y, div(mul(num(3), t), num(2)), [R(0)], [R(1), R(2)]);
const p09cusp = atPoint('C09-02', 'cty09.we1', CTY09_P1_X, CTY09_P1_Y, R(0), 'UNAVAILABLE_BOTH_ZERO', 'X_TURNS_BACK');
const p09p1at1 = atPoint('C09-03', 'cty09.we1,expl.3', CTY09_P1_X, CTY09_P1_Y, R(1), 'AVAILABLE', 'GRAPH_DIFFERENTIABLE');
export const CTY09_P2_X = pfn(t), CTY09_P2_Y = pfn(sub(pow(t, 2), mul(num(2), t)));
const s09p2 = slopeFormula('C09-04', 'cty09.we2,expl.4', CTY09_P2_X, CTY09_P2_Y, sub(mul(num(2), t), num(2)), [], [R(1)]);
const p09hor = atPoint('C09-05', 'cty09.we2,expl.4', CTY09_P2_X, CTY09_P2_Y, R(1), 'AVAILABLE', 'GRAPH_DIFFERENTIABLE');
export const CTY09_P3_X = pfn(div(num(1), add(num(1), t))), CTY09_P3_Y = pfn(div(t, add(num(1), t)));
const s09p3 = slopeFormula('C09-06', 'cty09.we3', CTY09_P3_X, CTY09_P3_Y, num(-1), [R(-1)], [R(0), R(3)]);
export const CTY09_P5_X = pfn(pow(t, 3)), CTY09_P5_Y = pfn(pow(t, 3));
const p09line = atPoint('C09-07', 'cty09.we5,cty09.i4', CTY09_P5_X, CTY09_P5_Y, R(0), 'UNAVAILABLE_BOTH_ZERO', 'GRAPH_DIFFERENTIABLE');
const s09p5 = slopeFormula('C09-08', 'cty09.we5', CTY09_P5_X, CTY09_P5_Y, num(1), [R(0)], [R(1)]);
export const CTY09_P6_X = pfn(sub(pow(t, 2), num(1))), CTY09_P6_Y = pfn(sub(pow(t, 3), t));
const p09nodeTs = parameterValuesAt(CTY09_P6_X, CTY09_P6_Y, { x: R(0), y: R(0) }, R(-10), R(10));
if (!p09nodeTs || p09nodeTs.length !== 2) throw new Error('calculus batch 2: the node must be reached at exactly two parameter values');
claims09.push({ id: 'C09-09', item: 'cty09.we6', statement: 'x = t² − 1, y = t³ − t passes through (0, 0) exactly at t = −1 and t = 1 (for −10 ≤ t ≤ 10)', expected: '−1,1',
  run: () => { const r = parameterValuesAt(CTY09_P6_X, CTY09_P6_Y, { x: R(0), y: R(0) }, R(-10), R(10)); return { category: (r ?? []).map(fmt).join(','), detail: r }; } });
const p09nodeA = atPoint('C09-10', 'cty09.we6', CTY09_P6_X, CTY09_P6_Y, R(-1), 'AVAILABLE', 'GRAPH_DIFFERENTIABLE');
const p09nodeB = atPoint('C09-11', 'cty09.we6', CTY09_P6_X, CTY09_P6_Y, R(1), 'AVAILABLE', 'GRAPH_DIFFERENTIABLE');
const s09p6 = slopeFormula('C09-12', 'cty09.we6', CTY09_P6_X, CTY09_P6_Y, div(sub(mul(num(3), pow(t, 2)), num(1)), mul(num(2), t)), [R(0)], [R(-1), R(1)]);
export const CTY09_VT_X = pfn(pow(t, 3)), CTY09_VT_Y = pfn(t);
const p09vt = atPoint('C09-13', 'expl.5,cty09.i4', CTY09_VT_X, CTY09_VT_Y, R(0), 'UNAVAILABLE_DX_ZERO', 'VERTICAL_TANGENT');
export const CTY09_FOLD_X = pfn(pow(t, 2)), CTY09_FOLD_Y = pfn(t);
const p09fold = atPoint('C09-14', 'cty09.g2', CTY09_FOLD_X, CTY09_FOLD_Y, R(0), 'UNAVAILABLE_DX_ZERO', 'X_TURNS_BACK');
// guided / independent / mastery
export const CTY09_G1_X = pfn(add(mul(num(2), t), num(1))), CTY09_G1_Y = pfn(pow(t, 2));
const s09g1 = slopeFormula('C09-15', 'cty09.g1', CTY09_G1_X, CTY09_G1_Y, t, [], [R(3)]);
export const CTY09_G3_X = pfn(pow(t, 2)), CTY09_G3_Y = pfn(mul(num(4), t));
const s09g3 = slopeFormula('C09-16', 'cty09.g3', CTY09_G3_X, CTY09_G3_Y, div(num(2), t), [R(0)], [R(1)]);
const g3wrong = checkParametricClaim(CTY09_G3_X, CTY09_G3_Y, { expr: div(t, num(2)), statedExclusions: [R(0)] });
if (g3wrong.category !== 'REFUTED') fail('C09-17', g3wrong.category, 'REFUTED');
claims09.push({ id: 'C09-17', item: 'cty09.g3', statement: 'the reversed quotient (dx/dt)/(dy/dt) = t/2 is not dy/dx for x = t², y = 4t', expected: 'REFUTED',
  run: () => { const q = checkParametricClaim(CTY09_G3_X, CTY09_G3_Y, { expr: div(t, num(2)), statedExclusions: [R(0)] }); return { category: q.category, detail: q.identity }; } });
export const CTY09_I1_X = pfn(add(pow(t, 3), t)), CTY09_I1_Y = pfn(pow(t, 2));
const s09i1 = slopeFormula('C09-18', 'cty09.i1', CTY09_I1_X, CTY09_I1_Y, div(mul(num(2), t), add(mul(num(3), pow(t, 2)), num(1))), [], [R(1)]);
export const CTY09_I2_X = pfn(div(num(1), t)), CTY09_I2_Y = pfn(pow(t, 2));
const s09i2 = slopeFormula('C09-19', 'cty09.i2', CTY09_I2_X, CTY09_I2_Y, mul(num(-2), pow(t, 3)), [R(0)], [R(1)]);
export const CTY09_I3_X = pfn(pow(t, 3)), CTY09_I3_Y = pfn(pow(t, 2));
const p09vcusp = atPoint('C09-20', 'cty09.i3', CTY09_I3_X, CTY09_I3_Y, R(0), 'UNAVAILABLE_BOTH_ZERO', 'VERTICAL_CUSP');
export const CTY09_M1_X = pfn(add(pow(t, 2), num(1))), CTY09_M1_Y = pfn(mul(num(2), pow(t, 3)));
const s09m1 = slopeFormula('C09-21', 'cty09.mc1', CTY09_M1_X, CTY09_M1_Y, mul(num(3), t), [R(0)], [R(1)]);
export const CTY09_M2_X = pfn(pow(t, 3)), CTY09_M2_Y = pfn(pow(t, 5));
const p09m2 = atPoint('C09-22', 'cty09.mc2', CTY09_M2_X, CTY09_M2_Y, R(0), 'UNAVAILABLE_BOTH_ZERO', 'GRAPH_DIFFERENTIABLE');
export const CTY09_M3_X = pfn(sub(pow(t, 2), num(4))), CTY09_M3_Y = pfn(sub(pow(t, 3), mul(num(4), t)));
const p09m3a = atPoint('C09-23', 'cty09.mc3', CTY09_M3_X, CTY09_M3_Y, R(-2), 'AVAILABLE', 'GRAPH_DIFFERENTIABLE');
const p09m3b = atPoint('C09-24', 'cty09.mc3', CTY09_M3_X, CTY09_M3_Y, R(2), 'AVAILABLE', 'GRAPH_DIFFERENTIABLE');
const m3ts = parameterValuesAt(CTY09_M3_X, CTY09_M3_Y, { x: R(0), y: R(0) }, R(-10), R(10));
if (!m3ts || m3ts.map(fmt).join(',') !== '−2,2') throw new Error('calculus batch 2: mc3 node');
claims09.push({ id: 'C09-25', item: 'cty09.mc3', statement: 'x = t² − 4, y = t³ − 4t passes through (0, 0) exactly at t = −2 and t = 2 (for −10 ≤ t ≤ 10)', expected: '−2,2',
  run: () => { const r = parameterValuesAt(CTY09_M3_X, CTY09_M3_Y, { x: R(0), y: R(0) }, R(-10), R(10)); return { category: (r ?? []).map(fmt).join(','), detail: r }; } });
void p09p1at1; void p09hor;

export const CTY09_FIG_CUSP = parametricCurve('cty09_fig_cusp', CTY09_P1_X, CTY09_P1_Y, { from: R(-3, 2), to: R(3, 2), window: { xMin: -1, xMax: 3, yMin: -4, yMax: 4 },
  markers: [[R(-1)], [R(0)], [R(1)]], tangentsAt: [R(1)], arrowsAt: [20, 76],
  caption: `x = t², y = t³. The arrows show the direction of increasing t. At t = 1 the tangent has slope ${s09p1.at(R(1))}. At t = 0 both dx/dt and dy/dt are 0: the curve has a cusp at the origin — two branches, y = x^(3/2) above and y = −x^(3/2) below, both touching the x-axis — so no tangent line with a slope dy/dx is drawn there.`,
  altText: 'A cusp opening to the right: the lower branch comes in from (2.25, −3.4) to the origin, the upper branch leaves the origin up to (2.25, 3.4). Dots mark (1, −1), the origin and (1, 1); a dashed tangent of slope 3/2 touches the curve at (1, 1).' });
export const CTY09_FIG_LINE = parametricCurve('cty09_fig_line', CTY09_P5_X, CTY09_P5_Y, { from: R(-3, 2), to: R(3, 2), window: { xMin: -4, xMax: 4, yMin: -4, yMax: 4 },
  markers: [[R(0)]], tangentsAt: [R(0)], arrowsAt: [24, 72],
  caption: `x = t³, y = t³. At t = 0 the quotient (dy/dt)/(dx/dt) is 0/0, so the formula gives nothing there. But every point of the curve has y = x: it is the line through the origin, with slope ${slopeOf(p09line)} everywhere, including at t = 0. The parametrization, not the curve, is singular at t = 0.`,
  altText: 'A straight line through the origin at 45 degrees, with arrows pointing up and to the right; a dot at the origin with a dashed tangent of slope 1 along the line.' });
export const CTY09_FIG_NODE = parametricCurve('cty09_fig_node', CTY09_P6_X, CTY09_P6_Y, { from: R(-8, 5), to: R(8, 5), window: { xMin: -2, xMax: 2, yMin: -3, yMax: 3 },
  // c12.28 screenshot review (320 px): the middle arrow was at t = 0, the point (−1, 0), on top of the "−1" tick label; moved to t = −4/15
  markers: [[R(-1), R(1)]], tangentsAt: [R(-1), R(1)], arrowsAt: [14, 40, 82],
  caption: `x = t² − 1, y = t³ − t. The curve passes through the origin twice, at t = −1 and t = 1, crossing itself. Each passage has its own tangent: slope ${slopeOf(p09nodeA)} at t = −1 and slope ${slopeOf(p09nodeB)} at t = 1. A point of the curve can have more than one parameter value — and more than one tangent.`,
  altText: 'A loop crossing itself at the origin: the curve comes up from the lower right, loops through the left side, and leaves to the upper right. Two dashed tangents through the origin, of slopes −1 and 1.' });

const cty09 = pilotLesson({
  id: CTY09_ID,
  source: ctySource('5.6', 134, '§5.6 Derivatives of functions in parametric forms: the quotient (dy/dt)/(dx/dt) where dx/dt ≠ 0, and its examples',
    'lemh105 pp31–34 (folios 134–137): §5.6 begins at the foot of folio 134; the parametric form and dy/dx = g′(t)/f′(t) "whenever f′(t) ≠ 0" with Examples 31–32 on folio 135; Examples 33–34 and a note on folio 136; Exercise 5.6 on folio 137. The printed examples use trigonometric parametrizations of circles and related curves; the lesson\'s curves and numbers are its own. No textbook example is reproduced'),
  units: ['C12-CTY-09'],
  prereq: [CTY04_ID, CTY03_ID, C11_ALGEBRA_OF_DERIVATIVES],
  assume: ['The chain rule and its hypotheses (C12-CTY-04)', 'Differentiability and one-sided derivatives (C12-CTY-03)', 'Derivatives of polynomials, quotients, sin and cos (Class 11)'],
  notIntroduce: [['Second derivatives of parametric curves', 'C12-CTY-10, not authorized'], ['Implicit, inverse trigonometric, exponential and logarithmic differentiation', 'C12-CTY-05 to C12-CTY-08, not authorized']],
  goal: 'You will find the slope dy/dx of a curve given by x = x(t), y = y(t) using (dy/dt)/(dx/dt), say where that formula applies, and decide what happens at a point where dx/dt = 0.',
  checks: ['Differentiate t³ − 4t and 1/(1 + t).', 'Use the chain rule on y = h(x(t)).', 'What does a vertical tangent mean for a slope?'],
  ifNot: 'Revisit the chain rule (C12-CTY-04) and the Class 11 derivative rules.',
  vocab: [
    ['parameter', 'A third variable, often t, on which both coordinates depend: the point (x(t), y(t)) moves as t changes.'],
    ['parametric form', 'A curve written as x = x(t), y = y(t) for t in some set.'],
    ['dy/dx of a curve', 'The slope of the tangent line at a point of the curve, where the curve is near that point the graph of a differentiable function of x.'],
    ['vertical tangent', 'A tangent line parallel to the y-axis: the slope is unbounded, and dy/dx is not a real number there.'],
  ],
  expl: [
    'Some curves are easiest to describe by saying where a moving point is at each moment. With x = t + 1 and y = t², the point is at (1, 0) when t = 0 and at (3, 4) when t = 2. Here t can be eliminated: t = x − 1, so y = (x − 1)². Many curves cannot be written as one function y = h(x) at all — a curve that crosses itself, for example — but every point of them still comes from a value of t.',
    'A parameter value and a point are different things. The point at t is (x(t), y(t)), and two different values of t can give the same point. For x = t² − 1, y = t³ − t, both t = −1 and t = 1 give the origin: the curve passes through it twice.',
    'The formula. Suppose x and y are differentiable at t₀ and dx/dt ≠ 0 there. Then for t close to t₀ (t ≠ t₀), x(t) ≠ x(t₀), and the slope of the chord from the point at t₀ to the point at t is (y(t) − y(t₀))/(x(t) − x(t₀)) = [(y(t) − y(t₀))/(t − t₀)] ÷ [(x(t) − x(t₀))/(t − t₀)]. As t → t₀ the numerator tends to dy/dt and the denominator to dx/dt, which is not 0. So the chord slopes tend to dy/dx = (dy/dt)/(dx/dt), where dx/dt ≠ 0. For the curves in this lesson dx/dt is itself continuous, so near such a point x moves in one direction only and the curve is the graph of a function y = h(x); the chain rule applied to y(t) = h(x(t)) gives dy/dt = h′(x)·dx/dt, the same result.',
    `Using it. For x = t², y = t³: dx/dt = 2t and dy/dt = 3t², so dy/dx = ${s09p1.text} for t ≠ 0. At t = 1 the point is ${ptOf(p09p1at1)} and the slope is ${s09p1.at(R(1))}. The answer is a function of t: to know the slope at a point, find the value of t that gives it.`,
    `Horizontal tangents: dy/dt = 0 while dx/dt ≠ 0 gives slope 0. For x = t, y = t² − 2t, dy/dx = ${s09p2.text}, which is 0 at t = 1, the lowest point ${ptOf(p09hor)}.`,
    'When dx/dt = 0, the formula is unavailable — it divides by zero — and that is ALL it says. The curve itself must be looked at, by finding what the chord slopes (y(t) − y(t₀))/(x(t) − x(t₀)) do as t → t₀ from each side. Four curves with dx/dt = 0 at t = 0 behave in four different ways: x = t³, y = t has a vertical tangent (it is y = ∛x); x = t², y = t turns back, and is the parabola x = y², with a vertical tangent line at the origin; x = t², y = t³ has a cusp; and x = t³, y = t³ is the line y = x, with slope 1 at the origin although the quotient is 0/0.',
    'Division by zero is never "0" and never "infinity". At a value where dx/dt = 0, write "the formula is unavailable here" and then decide the point another way: by the chord slopes, or by finding the curve\'s equation.',
    'Trigonometric parametrizations (angles in radians). x = 3 cos t, y = 2 sin t traces the ellipse x²/9 + y²/4 = 1. dx/dt = −3 sin t and dy/dt = 2 cos t, so dy/dx = −(2 cos t)/(3 sin t) = −(2/3) cot t wherever sin t ≠ 0. At t = π/4 the slope is −2/3. At t = 0 (the point (3, 0)) dx/dt = 0 and dy/dt = 2: the tangent there is vertical.',
  ],
  rep: ['The pair x = x(t), y = y(t) with the parameter range written beside the curve', 'Curves drawn from the parametrization with the direction of increasing t; tangents drawn only where a slope or a vertical tangent is established'],
  representationFamilies: ['graph:parametric' as never],
  visuals: [CTY09_FIG_CUSP, CTY09_FIG_LINE, CTY09_FIG_NODE] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'cty09.we1', prompt: 'For x = t², y = t³, find dy/dx, and the slope at t = 1. What happens at t = 0?',
      steps: [['dx/dt = 2t and dy/dt = 3t².', 'Differentiate each coordinate with respect to t.'],
        [`dy/dx = 3t²/(2t) = ${s09p1.text}, for t ≠ 0. At t = 1: ${s09p1.at(R(1))}.`, 'Divide only where dx/dt ≠ 0.'],
        ['At t = 0 both are 0: the formula is unavailable. The curve is y² = x³, two branches y = ±x^(3/2) meeting at the origin in a cusp, both touching the x-axis; there is no single function y = h(x) near the origin, so no slope dy/dx there.', 'Look at the curve, not at the 0/0.']],
      answer: `dy/dx = ${s09p1.text} for t ≠ 0; the slope at t = 1 is ${s09p1.at(R(1))}. At t = 0 there is a cusp.` },
    { id: 'cty09.we2', prompt: 'For x = t, y = t² − 2t, where is the tangent horizontal?',
      steps: [[`dx/dt = 1 (never 0) and dy/dt = 2t − 2, so dy/dx = ${s09p2.text}.`, 'The formula applies for every t.'],
        ['dy/dx = 0 when t = 1, at the point (1, −1).', 'A horizontal tangent needs dy/dt = 0 with dx/dt ≠ 0.']],
      answer: `At t = 1, the point ${ptOf(p09hor)}.` },
    { id: 'cty09.we3', prompt: 'For x = 1/(1 + t), y = t/(1 + t) with t ≠ −1, find dy/dx.',
      steps: [['dx/dt = −1/(1 + t)² and dy/dt = 1/(1 + t)² (quotient rule).', 'Both exist for every t ≠ −1.'],
        [`dx/dt is never 0, so dy/dx = ${s09p3.text} for every t ≠ −1.`, 'The (1 + t)² cancels between two non-zero numbers.'],
        ['Check: x + y = (1 + t)/(1 + t) = 1, so the points lie on the line x + y = 1, of slope −1 — except (0, 1), since x = 1/(1 + t) is never 0.', 'The parameter\'s restriction removes a point of the line.']],
      answer: `dy/dx = ${s09p3.text} for every t ≠ −1.` },
    { id: 'cty09.we4', prompt: 'For x = 3 cos t, y = 2 sin t, find dy/dx and the slope at t = π/4. What happens at t = 0?',
      steps: [['dx/dt = −3 sin t, dy/dt = 2 cos t.', 'Radians: d/dt cos t = −sin t, d/dt sin t = cos t.'],
        ['dy/dx = (2 cos t)/(−3 sin t) = −(2/3) cot t, where sin t ≠ 0. At t = π/4, cot t = 1, so the slope is −2/3.', 'Divide only where dx/dt ≠ 0.'],
        ['At t = 0: dx/dt = 0, dy/dt = 2. The point is (3, 0), the rightmost point of the ellipse x²/9 + y²/4 = 1, where the tangent is vertical.', 'Unavailable formula; the curve decides.']],
      answer: 'dy/dx = −(2/3) cot t for sin t ≠ 0; the slope at t = π/4 is −2/3; at t = 0 the tangent is vertical.' },
    { id: 'cty09.we5', prompt: 'For x = t³, y = t³, is there a slope at t = 0?',
      steps: [['dx/dt = 3t² and dy/dt = 3t² are both 0 at t = 0: the quotient is 0/0, unavailable.', 'Do not call 0/0 "0", and do not conclude "no slope".'],
        [`For t ≠ 0 the quotient is ${s09p5.text}; and the chord slope (t³ − 0)/(t³ − 0) is 1 for every t ≠ 0.`, 'Look at the curve itself.'],
        [`Every point has y = x: the curve is a line of slope ${slopeOf(p09line)}.`, 'The parametrization, not the curve, is singular at t = 0.']],
      answer: `Yes: the slope at t = 0 is ${slopeOf(p09line)}, although the quotient formula is unavailable there.` },
    { id: 'cty09.we6', prompt: 'x = t² − 1, y = t³ − t. Which values of t give the origin, and what are the tangent slopes there?',
      steps: [['x = 0 gives t = ±1; both make y = t(t² − 1) = 0.', 'Solve x(t) = 0 and check y.'],
        [`dy/dx = ${s09p6.text} for t ≠ 0.`, 'dx/dt = 2t, dy/dt = 3t² − 1.'],
        [`At t = −1 the slope is ${slopeOf(p09nodeA)}; at t = 1 it is ${slopeOf(p09nodeB)}.`, 'One point, two passages, two tangents.']],
      answer: `t = −1 and t = 1; the slopes are ${slopeOf(p09nodeA)} and ${slopeOf(p09nodeB)}: the curve crosses itself at the origin.` },
  ],
  g: [
    { id: 'cty09.g1', prompt: 'For x = 2t + 1, y = t², find dy/dx and its value at t = 3.', hint: 'dx/dt = 2, never 0.',
      answer: `dy/dx = ${s09g1.text}; at t = 3 it is ${s09g1.at(R(3))}.`, why: '(dy/dt)/(dx/dt) = 2t/2.' },
    { id: 'cty09.g2', prompt: 'For x = t², y = t, what happens at t = 0?', hint: 'dx/dt = 2t. Then look at the curve: what is x in terms of y?',
      answer: 'The formula is unavailable (dx/dt = 0, dy/dt = 1). The curve is x = y², a parabola opening to the right; at the origin its tangent line is vertical, and near the origin it is not the graph of a function of x.',
      why: 'Both halves (t < 0 and t > 0) lie on the side x > 0 and their chord slopes tend to −∞ and +∞: a vertical tangent line.' },
    { id: 'cty09.g3', prompt: `A student writes, for x = t², y = 4t, "dy/dx = (dx/dt)/(dy/dt) = t/2". Correct it, and find the slope at t = 1.`, hint: 'Which goes on top?',
      answer: `dy/dx = (dy/dt)/(dx/dt) = 4/(2t) = ${s09g3.text} for t ≠ 0; at t = 1 the slope is ${s09g3.at(R(1))}.`, why: 'The change in y goes on top: dy/dx is the rate of y per unit of x. The student\'s t/2 is dx/dy.' },
    { id: 'cty09.g4', prompt: 'For x = 2 sin t, y = cos t, find dy/dx.', hint: 'dx/dt = 2 cos t; dy/dt = −sin t.',
      answer: '−(1/2) tan t, wherever cos t ≠ 0.', why: '(−sin t)/(2 cos t). Where cos t = 0 the formula is unavailable (those are the points (±2, 0), where the tangent is vertical).' },
  ],
  i: [
    { id: 'cty09.i1', prompt: 'For x = t³ + t, y = t², find the slope at t = 1.', answer: `${s09i1.at(R(1))}`,
      why: `dy/dx = ${s09i1.text}; dx/dt = 3t² + 1 is never 0. At t = 1: 2/4.` },
    { id: 'cty09.i2', prompt: 'For x = 1/t, y = t² (t ≠ 0), find dy/dx.', answer: `${s09i2.text}, for t ≠ 0.`,
      why: 'dx/dt = −1/t² and dy/dt = 2t, so dy/dx = 2t ÷ (−1/t²). Check: the curve is y = 1/x², whose slope −2/x³ equals −2t³.' },
    { id: 'cty09.i3', prompt: 'For x = t³, y = t², describe the curve at t = 0.', answer: 'The formula is unavailable (both derivatives are 0). The curve is y = x^(2/3): its chord slopes tend to −∞ from the left and +∞ from the right — a vertical cusp at the origin, with no derivative.',
      why: `The chord slope t²/t³ = 1/t. The checker's local analysis agrees: ${p09vcusp.shape.kind === 'VERTICAL_CUSP' ? 'a vertical cusp' : '?'}.` },
    { id: 'cty09.i4', prompt: 'True or false: "If dx/dt = 0 at t₀, the curve has no tangent there."', answer: 'False.',
      why: `x = t³, y = t³ has slope ${slopeOf(p09line)} at t = 0, and x = t³, y = t has a vertical tangent at t = 0. dx/dt = 0 only means the formula cannot be used.` },
    { id: 'cty09.i5', prompt: 'For x = cos t, y = sin²t, find dy/dx where it exists.', answer: '−2 cos t, wherever sin t ≠ 0.',
      why: 'dy/dt = 2 sin t cos t and dx/dt = −sin t; their quotient is −2 cos t where sin t ≠ 0. Check: y = 1 − x², whose slope −2x is −2 cos t.' },
  ],
  td: [
    { id: 'cty09.td1', prompt: 'Explain why dy/dx = (dy/dt)/(dx/dt) needs dx/dt ≠ 0 — and why dx/dt = 0 does not mean there is no slope.',
      reasoning: 'The formula comes from dividing the two difference quotients; when dx/dt ≠ 0 the chord slopes tend to the quotient. When dx/dt = 0 the division is impossible, so the formula says nothing. The curve may still have a slope (x = t³, y = t³ has slope 1 at t = 0), a vertical tangent, a cusp, or turn back on itself; the chord slopes, or the curve\'s equation, decide which.' },
    { id: 'cty09.td2', prompt: 'Why can a curve have two different tangents at one point?',
      reasoning: 'Because a point can be reached at two parameter values. For x = t² − 1, y = t³ − t the origin comes at t = −1 and at t = 1, and the curve passes through it in two directions, with slopes −1 and 1. A slope belongs to a passage of the curve (a value of t), not just to a point.' },
  ],
  summary: 'For a curve x = x(t), y = y(t): where x and y are differentiable and dx/dt ≠ 0, dy/dx = (dy/dt)/(dx/dt). It is a function of t — find the t that gives the point. Where dx/dt = 0 the formula is unavailable, and nothing more: the curve may have a slope, a vertical tangent or a cusp, or may turn back, and its chord slopes decide which. One point can be reached at several values of t, with a tangent for each.',
  next: 'This completes the two authorized lessons of this batch (C12-CTY-04 and C12-CTY-09). Implicit differentiation (§5.3.2) and second-order derivatives (§5.7) are not yet authorized.',
  t: ['Find dy/dx for parametric curves with (dy/dt)/(dx/dt) where dx/dt ≠ 0, and analyse the points where the formula is unavailable.',
    ['The chain rule (C12-CTY-04)', 'Differentiability (C12-CTY-03)', 'Class 11 derivatives of polynomials, quotients, sin and cos'],
    ['"y-rate over x-rate"', '"dx/dt = 0: formula unavailable, look at the curve"', '"a slope belongs to a value of t"'],
    ['The polynomial and rational slope formulas are checked by Pragati\'s exact derivative checker as identities wherever dx/dt ≠ 0, with the excluded parameter values compared exactly; each statement about a point where dx/dt = 0 (vertical tangent, cusp, turning back, slope 1 for x = t³, y = t³) comes from the checker\'s exact local analysis of the chord slopes, and the kind of point (cusp, parabola) from an analytical derivation by the AI reviewer. The trigonometric results are AI analytical derivations; no human mathematical review has taken place.',
      'NCERT states the formula "whenever f′(t) ≠ 0" without discussing what happens otherwise. The lesson adds the four standard behaviours at dx/dt = 0, because "0 in the denominator, so no tangent" is a common and wrong conclusion.',
      'The graphs illustrate; they never decide a slope. A tangent is drawn only where a slope or a vertical tangent has been established.'],
    ['Ask learners to state the value of t before quoting a slope.'], ['Tabulate t, x, y, dx/dt, dy/dt for a few values before dividing.'],
    ['Find all points of x = t² − 4, y = t³ − 4t where the tangent is horizontal or vertical.']],
  objectives: [
    { unitId: 'C12-CTY-09', objective: 'Find dy/dx = (dy/dt)/(dx/dt) for curves given parametrically, where dx/dt ≠ 0, including slopes at given parameter values and horizontal tangents', requirements: ['III.1#09.a'], explanationIdx: [0, 1, 2, 3, 4, 7], workedExampleIds: ['cty09.we1', 'cty09.we2', 'cty09.we3', 'cty09.we4', 'cty09.we6'], checkIds: ['cty09.g1', 'cty09.g3', 'cty09.g4', 'cty09.i1', 'cty09.i2', 'cty09.i5', 'cty09.td2', 'cty09.mc1', 'cty09.mc3', 'cty09.mc4'] },
    { unitId: 'C12-CTY-09', objective: 'Explain why the quotient needs dx/dt ≠ 0, and decide what happens at a parameter value where dx/dt = 0 without treating division by zero as a verdict', requirements: ['III.1#09.a'], explanationIdx: [2, 5, 6], workedExampleIds: ['cty09.we5'], checkIds: ['cty09.g2', 'cty09.i3', 'cty09.i4', 'cty09.td1', 'cty09.mc2'] },
  ],
  mastery: [
    { id: 'cty09.mc1', prompt: 'For x = t² + 1, y = 2t³, find the slope at t = 1.', answer: `${s09m1.at(R(1))}`, why: `dy/dx = 6t²/(2t) = ${s09m1.text} for t ≠ 0; at t = 1 it is ${s09m1.at(R(1))}.`, objective: 'III.1#09.a' },
    { id: 'cty09.mc2', prompt: 'For x = t³, y = t⁵, the quotient is 0/0 at t = 0. Does the curve have a slope there?', answer: `Yes: ${slopeOf(p09m2)}.`,
      why: 'The chord slope t⁵/t³ = t² tends to 0 from both sides, and x = t³ increases through 0, so near the origin the curve is the graph y = x^(5/3), with slope 0 at the origin.', objective: 'III.1#09.a' },
    { id: 'cty09.mc3', prompt: 'For x = t² − 4, y = t³ − 4t, which values of t give the origin, and what are the slopes there?', answer: `t = −2 and t = 2; slopes ${slopeOf(p09m3a)} and ${slopeOf(p09m3b)}.`,
      why: 'dx/dt = 2t, dy/dt = 3t² − 4. At t = −2: 8/(−4); at t = 2: 8/4. The curve crosses itself at the origin.', objective: 'III.1#09.a' },
    { id: 'cty09.mc4', prompt: 'For x = 3 cos t, y = 2 sin t a student writes dy/dx = (−3 sin t)/(2 cos t). What is wrong?', answer: 'The quotient is upside down: dy/dx = (2 cos t)/(−3 sin t) = −(2/3) cot t, where sin t ≠ 0.',
      why: 'dy/dx is the rate of change of y per unit change of x, so dy/dt goes on top.', objective: 'III.1#09.a' },
  ],
  mistakes: [
    { id: 'cty09.m1', misconception: 'Dividing the wrong way: (dx/dt)/(dy/dt).', feedback: 'dy/dx has the y-rate on top: (dy/dt)/(dx/dt).' },
    { id: 'cty09.m2', misconception: 'Treating dx/dt = 0 as "no tangent" or "slope 0".', feedback: 'It only makes the formula unavailable. x = t³, y = t³ has slope 1 at t = 0; x = t³, y = t has a vertical tangent.' },
    { id: 'cty09.m3', misconception: 'Treating 0/0 as 0.', feedback: '0/0 is not a number. Decide the point from the chord slopes or the curve\'s equation.' },
    { id: 'cty09.m4', misconception: 'Confusing a parameter value with a point.', feedback: 'The point at t is (x(t), y(t)); several values of t can give the same point, each with its own tangent.' },
    { id: 'cty09.m5', misconception: 'Reading a slope off a drawn curve as proof.', feedback: 'A graph illustrates; the slope comes from the derivatives (or the chord-slope limit).' },
  ],
});
void s09p3; void p09cusp; void p09fold; void p09vt; void s09i2;

// ---------------------------------------------------------------------------- safeguards, decisions, order
const ARCH_DIFF = 'chain, implicit, inverse-trig, log, parametric, second derivatives';
export const C12_CTY_B2_SAFEGUARDS: AppliedSafeguard[] = [
  { unitId: 'C12-CTY-04', type: 'ERRATUM', ref: 'ERR-23', artifactId: CTY04_ID, appliedAs: 'TEXT',
    evidence: 'A rule obtained by simplifying is the same function only where the original is defined',
    note: 'ERR-23 (Miscellaneous Example 40, folio 141) drops the domain of an inverse trigonometric simplification; that item belongs to CTY-06 and is not used. The corrected principle is taught with an algebraic composite and checked by derivativeChecker (C04-12, C04-13). PRAGATI_PROPOSED, not an official NCERT erratum' },
  { unitId: 'C12-CTY-04', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH_DIFF, artifactId: CTY04_ID, appliedAs: 'MODEL', evidence: 'derivativeChecker: checkDerivativeClaim, checkChainRule',
    note: 'Architecture Option A (a bounded exact checker of authored claims, not a differentiation engine); only the chain rule of this capability is used' },
  { unitId: 'C12-CTY-09', type: 'DOMAIN_RESTRICTION', ref: 'C12-CTY-09', artifactId: CTY09_ID, appliedAs: 'TEXT',
    evidence: 'So the chord slopes tend to dy/dx = (dy/dt)/(dx/dt), where dx/dt ≠ 0',
    note: 'stated in the derivation; enforced by checkParametricPoint (the quotient is UNAVAILABLE where dx/dt = 0, and the curve is then analysed separately) and by parametricQuotientIdentity (the zeros of dx/dt are excluded exactly)' },
  { unitId: 'C12-CTY-09', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH_DIFF, artifactId: CTY09_ID, appliedAs: 'MODEL', evidence: 'derivativeChecker: checkParametricPoint, checkParametricClaim, parameterValuesAt',
    note: 'Architecture Option A; only the parametric derivative of this capability is used' },
];
const byUnit = (arts: AuthoredSection[], u_: string) => arts.filter((a) => (a.canonicalUnitIds ?? []).includes(u_));
const summaryOf = (xs: AuthoredSection[]) => xs.map((y) => ({ id: y.contentArtifactId, explanation: y.explanation.length,
  workedExamples: y.workedExamples.length, checks: y.guidedPractice.length + y.independentPractice.length + y.reasoningApplication.length + (y.masteryCheck ?? []).length, visuals: y.visuals.length,
  objectives: (y.objectivesTaught ?? []).length, requirements: [...new Set((y.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []))].sort(),
  prerequisites: y.sequence.prerequisiteSectionIds }));
export const GRANULARITY_DECISIONS_C136: GranularityDecision[] = [
  { id: 'GD-C12-CTY04', units: ['C12-CTY-04'],
    question: 'Should the chain rule (CTY-04) be one artifact, or be merged with differentiability (CTY-03) or with the parametric derivative (CTY-09) that uses it?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: ['CTY-04 is a technique with its own hypotheses, domain behaviour and failure cases (III.1#03.a–b); merging it into CTY-03 would mix a conceptual unit with a procedural one, and merging it with CTY-09 would hide the chain rule inside its first application. Both were evaluated and not adopted.',
      'Class 11 prerequisite recall (the formative chain-rule lesson) is limited to the prior-knowledge check and one sentence; none of its examples are repeated. Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = byUnit(arts, 'C12-CTY-04'); return [['artifacts', a.map((y) => y.contentArtifactId)], ['single', summaryOf(a)]]; } },
  { id: 'GD-C12-CTY09', units: ['C12-CTY-09'],
    question: 'Should parametric derivatives (CTY-09) be one artifact?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: ['CTY-09 changes the object (a curve given by a parameter, not a function of x) and adds a restriction (dx/dt ≠ 0) with its own analysis; it has one CBSE child (III.1#09.a). Its only prerequisite is CTY-04, recalled in the derivation, not re-taught.',
      'Second derivatives of parametric curves stay in CTY-10 (not authorized). Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = byUnit(arts, 'C12-CTY-09'); return [['artifacts', a.map((y) => y.contentArtifactId)], ['single', summaryOf(a)]]; } },
];

export const CTY04_MODEL_CLAIMS: readonly ModelClaim[] = claims04;
export const CTY09_MODEL_CLAIMS: readonly ModelClaim[] = claims09;
export const CH05_BATCH2_ORDER: string[] = [CTY04_ID, CTY09_ID];
/** The two artifacts of the batch, in teaching order (after CTY-03). */
export const CLASS12_CALCULUS_BATCH2_SECTIONS: AuthoredSection[] = [cty04, cty09];
void CTY02_ID; void neg;
