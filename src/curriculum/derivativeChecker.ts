/**
 * v0.84.0-c12.28 (checkpoint 136) — ARCHITECTURE OPTION A: a bounded, exact CHECKER for authored derivative claims
 * (OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2, policy C12-Q20; units C12-CTY-04 and C12-CTY-09 only).
 *
 * WHAT IT IS. A verification tool. It receives a function and a CLAIM an author made about its derivative and reports
 * what can be established exactly, and how. It never writes a derivative for a learner and never "simplifies".
 * It is NOT a symbolic differentiation engine and NOT a computer algebra system.
 *
 * WHAT IT CAN ESTABLISH, AND HOW — kept apart in every result:
 *  1. POINTWISE (any supported function, including |·|, [·] and piecewise rules): at each listed point c, the exact
 *     derivative is the limit of the difference quotient built with the ACTUAL f(c) (continuity.ts), compared with
 *     the claim's exact value at c. This says NOTHING about other points.
 *  2. ALGEBRAIC IDENTITY (only functions and claims WITHOUT |·| and [·]): continuity.ts derivativeIdentity proves
 *     "claim = f′ on f's whole domain" as an exact polynomial identity, and compares the two domains exactly (zero
 *     sets via square-free parts, gcd and Sturm counts; irrational exclusions are counted, not approximated).
 *  3. DOMAINS: f's domain, the claim's domain (after any exclusions the author states), and — for the identity
 *     fragment only — the domain of differentiability, which for that fragment equals f's domain (an open set on
 *     which f is a rational function). For |·|, [·] and piecewise functions the domain of differentiability is NOT
 *     established; only listed points are decided.
 *  4. UNSUPPORTED: anything else is reported as unsupported with a code — never as invalid, never as "no derivative".
 *
 * CHAIN RULE (checkChainRule). The standard hypotheses — inner differentiable at c, outer differentiable at g(c) — are
 * SUFFICIENT. When they hold, the formula's value is compared with the composite's exact derivative (they must agree;
 * a disagreement is a defect and throws). When they FAIL, nothing follows from the formula: the composite is decided
 * independently (|x|² at 0 is differentiable although |x| is not), or reported as undetermined.
 *
 * PARAMETRIC CURVES (checkParametricPoint). The quotient (dy/dt)/(dx/dt) is AVAILABLE only where both derivatives
 * exist and dx/dt ≠ 0. Where it is unavailable, that alone proves nothing about the curve: a separate exact local
 * analysis of the chord slope (y(t) − y₀)/(x(t) − x₀) on each side of t₀ decides what it can (x = t³, y = t³ has slope 1
 * at t = 0 although the quotient is 0/0) and reports the rest as requiring analysis.
 *
 * No floating point is used for any verdict. Budgets are those of CALCULUS_BUDGETS; exceeding one is UNSUPPORTED
 * (RESOURCE_LIMIT). Inputs are validated (typed errors) and owned (frozen snapshots), as in continuity.ts.
 */
import { type Rational, exact, rCompare, rDiv, rMul, toExact } from './exactRational';
import { type Expr, type ExpressionFunction, ExprError, assertPoint, compose, cst, div, evaluateExpr, fn, num, ownExpr, ownFunction, sub } from './calculusExpression';
import {
  type ClaimIdentity, type DifferentiabilityVerdict, type LimitState, type RealFn, type Side, derivativeIdentity, differentiabilityAt,
  excludedPointsIn, oneSidedLimit, ownRealFn, parametricQuotientIdentity, valueAt,
} from './continuity';

const fr = <T extends object>(x: T): T => Object.freeze(x);
const eq = (a: Rational, b: Rational) => rCompare(a, b) === 0;

// ============================================================================ verification categories
/** The verification categories of the claim ledger, with their exact meaning. The checker produces the first two,
 *  PARTIALLY_VERIFIED, UNSUPPORTED_BY_MODEL and REFUTED; the AI and UNRESOLVED categories belong to the ledger only. */
// c12.28: marked pure so that a bundle which only reaches this module through a figure validator drops the table
// (checkpoint 136, §15: the public bundle scan found it in the public build before this annotation)
export const VERIFICATION_CATEGORIES = /*#__PURE__*/ fr({
  EXACT_ALGEBRAIC_IDENTITY_VERIFIED: 'The claim was proved equal to the derivative (or parametric quotient) at EVERY point where that exists, by an exact polynomial identity, and the claim is defined exactly there (the domains were compared exactly). Only for functions and claims without |·| and [·].',
  EXACT_MODEL_POINTWISE_VERIFIED: 'At each LISTED point the exact derivative (limit of the difference quotient built with the actual function value) equals the claim exactly. Nothing is established at any other point.',
  AI_ANALYTICAL_DERIVATION_VERIFIED: 'Outside the exact model (for example trigonometric functions): a complete analytical derivation written by the AI reviewer, independently of the authored solution, with every rule’s hypotheses and the domain checked. Not human review; not checked by the model.',
  PARTIALLY_VERIFIED: 'Part of the claim was verified exactly (an identity on a different domain, or some listed points), and the rest was not established by the model.',
  UNSUPPORTED_BY_MODEL: 'The exact model cannot decide the claim. This says nothing about whether the claim is correct.',
  UNRESOLVED: 'Verification is incomplete. Not permitted for authored instructional content.',
  REFUTED: 'An exact counterexample was found: the claim is wrong somewhere (or gives a value where no derivative exists, or none where one does). Not permitted for authored instructional content.',
} as const);
export type VerificationCategory = keyof typeof VERIFICATION_CATEGORIES;

// ============================================================================ pointwise
export type PointAgreement =
  | 'AGREES'                          // differentiable at c and the claim has exactly that value
  | 'AGREES_ONE_SIDED'                // an end point: the one-sided derivative equals the claim
  | 'AGREES_NO_DERIVATIVE'            // no derivative at c and the claim gives no value there
  | 'DISAGREES'                       // both exist and differ
  | 'CLAIM_MISSES_POINT'              // the derivative exists but the claim gives no value
  | 'CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE'
  | 'UNSUPPORTED';
export type PointCheck = { readonly point: Rational; readonly exact: DifferentiabilityVerdict; readonly claimValue: Rational | null; readonly agreement: PointAgreement };

function claimValueAt(claim: Expr, c: Rational, stated: readonly Rational[]): Rational | null | 'UNSUPPORTED' {
  if (stated.some((s) => eq(s, c))) return null;
  const r = evaluateExpr(claim, c);
  if (r.kind === 'EXACT_VALUE') return r.value;
  if (r.kind === 'UNDEFINED') return null;
  return 'UNSUPPORTED';
}
function agreement(d: DifferentiabilityVerdict, cv: Rational | null | 'UNSUPPORTED'): PointAgreement {
  if (cv === 'UNSUPPORTED' || d.verdict === 'UNSUPPORTED' || d.verdict === 'REPRESENTATION_LIMIT') return 'UNSUPPORTED';
  if (d.verdict === 'DIFFERENTIABLE') return cv === null ? 'CLAIM_MISSES_POINT' : eq(cv, d.derivative) ? 'AGREES' : 'DISAGREES';
  if (d.verdict === 'DIFFERENTIABLE_ONE_SIDED') return cv === null ? 'CLAIM_MISSES_POINT' : eq(cv, d.derivative) ? 'AGREES_ONE_SIDED' : 'DISAGREES';
  return cv === null ? 'AGREES_NO_DERIVATIVE' : 'CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE';
}
const ownPoints = (points: unknown, what: string): Rational[] => {
  if (!Array.isArray(points)) throw new ExprError('MALFORMED_POINT', `${what} must be an array of exact points`);
  const out: Rational[] = [];
  for (let i = 0; i < points.length; i++) { if (!(i in points)) throw new ExprError('MALFORMED_POINT', `${what} must not have holes`); out.push(assertPoint(points[i] as Rational)); }
  if (out.length > 256) throw new ExprError('RESOURCE_LIMIT', `more than 256 ${what} (an implementation limit)`);
  return out;
};

// ============================================================================ derivative claims
export type DerivativeClaim = { readonly expr: Expr; readonly statedExclusions?: readonly Rational[] };
export type DerivativeClaimCheck = {
  readonly category: VerificationCategory;
  /** the exact identity on the whole domain, or why it was not attempted */
  readonly identity: ClaimIdentity | { readonly kind: 'NOT_ATTEMPTED'; readonly reason: string };
  /** for the identity fragment: established, and equal to f's domain; otherwise only the listed points are decided */
  readonly differentiabilityDomain: { readonly status: 'ESTABLISHED_EQUALS_FUNCTION_DOMAIN' } | { readonly status: 'NOT_ESTABLISHED'; readonly reason: string };
  readonly points: readonly PointCheck[];
  readonly scope: string;
};
function categorize(identity: DerivativeClaimCheck['identity'], points: readonly PointCheck[]): VerificationCategory {
  const bad = points.some((p) => p.agreement === 'DISAGREES' || p.agreement === 'CLAIM_MISSES_POINT' || p.agreement === 'CLAIM_GIVES_VALUE_WHERE_NO_DERIVATIVE');
  if (bad || identity.kind === 'IDENTITY_FAILS' || identity.kind === 'CLAIM_NOWHERE_DEFINED') return 'REFUTED';
  if (identity.kind === 'IDENTITY_HOLDS') return identity.domainRelation === 'EQUAL' ? 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED' : 'PARTIALLY_VERIFIED';
  const decided = points.filter((p) => p.agreement !== 'UNSUPPORTED').length;
  if (points.length > 0 && decided === points.length) return 'EXACT_MODEL_POINTWISE_VERIFIED';
  return decided > 0 ? 'PARTIALLY_VERIFIED' : 'UNSUPPORTED_BY_MODEL';
}
/**
 * Check an authored claim "f′(x) = claim(x)" (except at the stated points). The identity is attempted only for an
 * expression function; `points` are always decided pointwise and exactly.
 */
export function checkDerivativeClaim(f: RealFn, claim: DerivativeClaim, points: readonly (Rational | number)[] = []): DerivativeClaimCheck {
  const g = ownRealFn(f);
  if (!claim || typeof claim !== 'object') throw new ExprError('MALFORMED_EXPRESSION', 'a claim must be { expr, statedExclusions? }');
  const cl = ownExpr(claim.expr, g.variable);
  const stated = ownPoints(claim.statedExclusions ?? [], 'stated exclusions');
  const pts = ownPoints(points.map((p) => (typeof p === 'number' ? exact(p, 1) : p)), 'points');
  const identity: DerivativeClaimCheck['identity'] = g.kind === 'expression_function'
    ? derivativeIdentity(g, cl, stated)
    : fr({ kind: 'NOT_ATTEMPTED' as const, reason: 'a function given by cases: no single global identity is checked; only listed points are decided' });
  const checks = pts.map((c) => { const d = differentiabilityAt(g, c); const cv = claimValueAt(cl, c, stated); return fr({ point: c, exact: d, claimValue: cv === 'UNSUPPORTED' ? null : cv, agreement: agreement(d, cv) }); });
  const differentiabilityDomain = identity.kind === 'IDENTITY_HOLDS' || identity.kind === 'IDENTITY_FAILS'
    ? fr({ status: 'ESTABLISHED_EQUALS_FUNCTION_DOMAIN' as const })
    : fr({ status: 'NOT_ESTABLISHED' as const, reason: identity.kind === 'NOT_ATTEMPTED' || identity.kind === 'UNSUPPORTED' ? identity.reason : identity.kind });
  const category = categorize(identity, checks);
  const scope = category === 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED' ? 'every point of the domain (exact identity; domains compared exactly)'
    : category === 'EXACT_MODEL_POINTWISE_VERIFIED' ? `the ${checks.length} listed point(s) only` : 'see identity and points';
  return fr({ category, identity, differentiabilityDomain, points: fr(checks), scope });
}

// ============================================================================ chain rule
export type ChainRuleConclusion =
  | 'CHAIN_RULE_APPLIES'                          // hypotheses hold; formula value = composite derivative (asserted)
  | 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE'    // the formula does not apply, yet the composite is independently differentiable
  | 'HYPOTHESES_FAIL_COMPOSITE_ONE_SIDED'         // an end point of the composite's domain
  | 'HYPOTHESES_FAIL_COMPOSITE_NOT_DIFFERENTIABLE'// independently proven
  | 'NOT_IN_DOMAIN'                               // the composite is not defined at c
  | 'UNDETERMINED';                               // the model cannot decide
export type ChainRuleCheck = {
  readonly innerValue: Rational | null;
  readonly inner: DifferentiabilityVerdict;
  readonly outer: DifferentiabilityVerdict | null;
  readonly hypotheses: 'HOLD' | 'FAIL' | 'UNDECIDED';
  /** f′(g(c))·g′(c), only when the hypotheses hold */
  readonly formulaValue: Rational | null;
  readonly composite: DifferentiabilityVerdict;
  readonly conclusion: ChainRuleConclusion;
};
const undecided = (d: DifferentiabilityVerdict) => d.verdict === 'UNSUPPORTED' || d.verdict === 'REPRESENTATION_LIMIT';
/** The chain rule at c for outer ∘ inner, with the hypotheses checked and the composite decided independently. */
export function checkChainRule(outer: ExpressionFunction, inner: ExpressionFunction, c: Rational | number): ChainRuleCheck {
  const o = ownFunction(outer), i = ownFunction(inner); const x = assertPoint(typeof c === 'number' ? exact(c, 1) : c);
  const comp = compose(o, i);
  const composite = differentiabilityAt(comp, x);
  const iv = valueAt(i, x);
  const di = differentiabilityAt(i, x);
  if (iv.kind === 'UNDEFINED') return fr({ innerValue: null, inner: di, outer: null, hypotheses: 'FAIL' as const, formulaValue: null, composite, conclusion: 'NOT_IN_DOMAIN' as const });
  if (iv.kind !== 'EXACT_VALUE') return fr({ innerValue: null, inner: di, outer: null, hypotheses: 'UNDECIDED' as const, formulaValue: null, composite, conclusion: 'UNDETERMINED' as const });
  const dout = differentiabilityAt(o, iv.value);
  const hypotheses = di.verdict === 'DIFFERENTIABLE' && dout.verdict === 'DIFFERENTIABLE' ? 'HOLD' as const
    : undecided(di) || undecided(dout) ? 'UNDECIDED' as const : 'FAIL' as const;
  if (hypotheses === 'HOLD' && di.verdict === 'DIFFERENTIABLE' && dout.verdict === 'DIFFERENTIABLE') {
    const formulaValue = rMul(dout.derivative, di.derivative);
    if (composite.verdict === 'UNSUPPORTED' || composite.verdict === 'REPRESENTATION_LIMIT') {
      return fr({ innerValue: iv.value, inner: di, outer: dout, hypotheses, formulaValue, composite, conclusion: 'UNDETERMINED' as const });
    }
    if (composite.verdict !== 'DIFFERENTIABLE' || !eq(composite.derivative, formulaValue)) {
      throw new Error('internal: the chain rule\'s hypotheses hold but the composite\'s exact derivative disagrees with the formula');
    }
    return fr({ innerValue: iv.value, inner: di, outer: dout, hypotheses, formulaValue, composite, conclusion: 'CHAIN_RULE_APPLIES' as const });
  }
  const conclusion: ChainRuleConclusion = composite.verdict === 'DIFFERENTIABLE' ? 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE'
    : composite.verdict === 'DIFFERENTIABLE_ONE_SIDED' ? 'HYPOTHESES_FAIL_COMPOSITE_ONE_SIDED'
    : composite.verdict === 'NOT_DIFFERENTIABLE' ? 'HYPOTHESES_FAIL_COMPOSITE_NOT_DIFFERENTIABLE'
    : composite.verdict === 'NOT_IN_DOMAIN' ? 'NOT_IN_DOMAIN' : 'UNDETERMINED';
  return fr({ innerValue: iv.value, inner: di, outer: dout, hypotheses, formulaValue: null, composite, conclusion });
}

// ============================================================================ parametric curves
export type QuotientStatus =
  | { readonly status: 'AVAILABLE'; readonly dxdt: Rational; readonly dydt: Rational; readonly slope: Rational }
  | { readonly status: 'AVAILABLE_ONE_SIDED'; readonly side: Side; readonly dxdt: Rational; readonly dydt: Rational; readonly slope: Rational }
  | { readonly status: 'UNAVAILABLE_DX_ZERO'; readonly dydt: Rational }
  | { readonly status: 'UNAVAILABLE_BOTH_ZERO' }
  | { readonly status: 'UNAVAILABLE_NOT_DIFFERENTIABLE' }
  | { readonly status: 'UNDETERMINED' };
/** how x moves on one side of t₀ (x(t) − x₀ near t₀): it is decided exactly, never sampled */
export type XSide = 'X_ABOVE' | 'X_BELOW' | 'X_CONSTANT' | 'SIDE_ABSENT' | 'UNDETERMINED';
export type Branch = { readonly side: Side; readonly x: XSide; readonly chordSlope: LimitState | null };
export type LocalShape =
  /** x strictly monotone through t₀, so near the point the curve is the graph y = h(x); h′(x₀) exists */
  | { readonly kind: 'GRAPH_DIFFERENTIABLE'; readonly slope: Rational }
  | { readonly kind: 'VERTICAL_TANGENT'; readonly direction: 'POSITIVE' | 'NEGATIVE' }  // graph y = h(x), h′(x₀) = ±∞
  | { readonly kind: 'VERTICAL_CUSP' }                                                     // graph y = h(x), slopes −∞ and +∞
  | { readonly kind: 'CORNER'; readonly left: Rational; readonly right: Rational }         // graph y = h(x), finite one-sided slopes differ
  | { readonly kind: 'ONE_SIDED'; readonly branch: Branch }                               // an end point of the parameter domain
  /** x turns back at t₀: both parameter sides lie on the same side of x₀, so the curve is not the graph of a function of x
   *  across x₀; `commonTangentLine` says whether both branches approach one line (slope, or vertical) — the analysis of
   *  what kind of point it is (cusp, fold, …) is left to the author and recorded in the claim ledger */
  | { readonly kind: 'X_TURNS_BACK'; readonly commonTangentLine: { readonly slope: Rational } | { readonly vertical: true } | null }
  | { readonly kind: 'REQUIRES_ANALYSIS'; readonly reason: string };
export type ParametricPointCheck = {
  readonly t: Rational; readonly point: { readonly x: Rational; readonly y: Rational } | null;
  readonly quotient: QuotientStatus; readonly branches: readonly Branch[]; readonly shape: LocalShape;
};
const sideLimit = (f: ExpressionFunction, t: Rational, s: Side) => oneSidedLimit(f, t, s);
/** x(t) − x₀ on side s, decided from the limit of 1/(x(t) − x₀): ±∞ gives the sign; no points near means x ≡ x₀ there */
function xSide(xf: ExpressionFunction, x0: Rational, t: Rational, s: Side): XSide {
  const own = sideLimit(xf, t, s);
  if (own.kind === 'NOT_DEFINED_NEAR') return 'SIDE_ABSENT';
  const L = sideLimit(fn(div(num(1), sub(xf.expr, cst(x0))), xf.variable), t, s);
  return L.kind === 'POSITIVE_INFINITY' ? 'X_ABOVE' : L.kind === 'NEGATIVE_INFINITY' ? 'X_BELOW' : L.kind === 'NOT_DEFINED_NEAR' ? 'X_CONSTANT' : 'UNDETERMINED';
}
const isInf = (L: LimitState | null) => !!L && (L.kind === 'POSITIVE_INFINITY' || L.kind === 'NEGATIVE_INFINITY');
function shapeOf(b: readonly Branch[]): LocalShape {
  const present = b.filter((x) => x.x !== 'SIDE_ABSENT');
  if (present.some((x) => x.x === 'UNDETERMINED' || !x.chordSlope || x.chordSlope.kind === 'UNSUPPORTED' || x.chordSlope.kind === 'REPRESENTATION_LIMIT')) return fr({ kind: 'REQUIRES_ANALYSIS' as const, reason: 'the model could not decide the local behaviour' });
  if (present.some((x) => x.x === 'X_CONSTANT')) return fr({ kind: 'REQUIRES_ANALYSIS' as const, reason: 'x is constant on a side of t₀: a vertical piece of the curve' });
  if (present.length === 0) return fr({ kind: 'REQUIRES_ANALYSIS' as const, reason: 't₀ is an isolated parameter value' });
  if (present.length === 1) return fr({ kind: 'ONE_SIDED' as const, branch: present[0] });
  const [L, Rb] = present as [Branch, Branch];
  const l = L.chordSlope!, r = Rb.chordSlope!;
  if (L.x !== Rb.x) { // monotone through t₀: graph of y = h(x) near x₀ (x rational, so x′ has no zeros on a punctured neighbourhood)
    if (l.kind === 'FINITE' && r.kind === 'FINITE') return eq(l.value, r.value) ? fr({ kind: 'GRAPH_DIFFERENTIABLE' as const, slope: l.value }) : fr({ kind: 'CORNER' as const, left: l.value, right: r.value });
    if (isInf(l) && isInf(r)) return l.kind === r.kind ? fr({ kind: 'VERTICAL_TANGENT' as const, direction: l.kind === 'POSITIVE_INFINITY' ? 'POSITIVE' as const : 'NEGATIVE' as const }) : fr({ kind: 'VERTICAL_CUSP' as const });
    return fr({ kind: 'REQUIRES_ANALYSIS' as const, reason: 'one side has a finite chord slope and the other an infinite one' });
  }
  const line = l.kind === 'FINITE' && r.kind === 'FINITE' ? (eq(l.value, r.value) ? fr({ slope: l.value }) : null) : isInf(l) && isInf(r) ? fr({ vertical: true as const }) : null;
  return fr({ kind: 'X_TURNS_BACK' as const, commonTangentLine: line });
}
/** The parametric derivative at t₀: the quotient's availability, and the curve's local shape decided independently. */
export function checkParametricPoint(x: ExpressionFunction, y: ExpressionFunction, t0: Rational | number): ParametricPointCheck {
  const xf = ownFunction(x), yf = ownFunction(y);
  if (xf.variable !== yf.variable) throw new ExprError('UNBOUND_VARIABLE', 'x and y must use the same parameter');
  const t = assertPoint(typeof t0 === 'number' ? exact(t0, 1) : t0);
  const xv = valueAt(xf, t), yv = valueAt(yf, t);
  if (xv.kind !== 'EXACT_VALUE' || yv.kind !== 'EXACT_VALUE') {
    return fr({ t, point: null, quotient: fr({ status: xv.kind === 'UNDEFINED' || yv.kind === 'UNDEFINED' ? 'UNAVAILABLE_NOT_DIFFERENTIABLE' as const : 'UNDETERMINED' as const }), branches: fr([]),
      shape: fr({ kind: 'REQUIRES_ANALYSIS' as const, reason: xv.kind === 'UNDEFINED' || yv.kind === 'UNDEFINED' ? 'the parameter value is not in the domain' : 'not representable' }) });
  }
  const dx = differentiabilityAt(xf, t), dy = differentiabilityAt(yf, t);
  let quotient: QuotientStatus;
  if (undecided(dx) || undecided(dy)) quotient = fr({ status: 'UNDETERMINED' as const });
  else if (dx.verdict === 'DIFFERENTIABLE' && dy.verdict === 'DIFFERENTIABLE') {
    quotient = rCompare(dx.derivative, exact(0, 1)) !== 0 ? fr({ status: 'AVAILABLE' as const, dxdt: dx.derivative, dydt: dy.derivative, slope: rDiv(dy.derivative, dx.derivative) })
      : rCompare(dy.derivative, exact(0, 1)) !== 0 ? fr({ status: 'UNAVAILABLE_DX_ZERO' as const, dydt: dy.derivative }) : fr({ status: 'UNAVAILABLE_BOTH_ZERO' as const });
  } else if (dx.verdict === 'DIFFERENTIABLE_ONE_SIDED' && dy.verdict === 'DIFFERENTIABLE_ONE_SIDED' && dx.side === dy.side && rCompare(dx.derivative, exact(0, 1)) !== 0) {
    quotient = fr({ status: 'AVAILABLE_ONE_SIDED' as const, side: dx.side, dxdt: dx.derivative, dydt: dy.derivative, slope: rDiv(dy.derivative, dx.derivative) });
  } else quotient = fr({ status: 'UNAVAILABLE_NOT_DIFFERENTIABLE' as const });
  const chord = fn(div(sub(yf.expr, cst(yv.value)), sub(xf.expr, cst(xv.value))), xf.variable);
  const branches = (['left', 'right'] as const).map((s) => {
    const xs = xSide(xf, xv.value, t, s);
    return fr({ side: s, x: xs, chordSlope: xs === 'SIDE_ABSENT' || xs === 'X_CONSTANT' ? null : sideLimit(chord, t, s) });
  });
  const shape = shapeOf(branches);
  // consistency of the two independent routes: where the quotient is available, the curve's slope must equal it
  if (quotient.status === 'AVAILABLE' && !(shape.kind === 'GRAPH_DIFFERENTIABLE' && eq(shape.slope, quotient.slope)) && shape.kind !== 'REQUIRES_ANALYSIS') {
    throw new Error('internal: the parametric quotient is available but the exact local slope disagrees');
  }
  return fr({ t, point: fr({ x: xv.value, y: yv.value }), quotient, branches: fr(branches), shape });
}

/** Every claim "dy/dx = claim(t)" checked: the exact identity where available, and the listed parameter values exactly. */
export type ParametricClaimCheck = { readonly category: VerificationCategory; readonly identity: ClaimIdentity; readonly points: readonly { readonly t: Rational; readonly quotient: QuotientStatus; readonly claimValue: Rational | null; readonly agrees: boolean | null }[] };
export function checkParametricClaim(x: ExpressionFunction, y: ExpressionFunction, claim: DerivativeClaim, ts: readonly (Rational | number)[] = []): ParametricClaimCheck {
  const xf = ownFunction(x), yf = ownFunction(y);
  if (!claim || typeof claim !== 'object') throw new ExprError('MALFORMED_EXPRESSION', 'a claim must be { expr, statedExclusions? }');
  const cl = ownExpr(claim.expr, xf.variable); const stated = ownPoints(claim.statedExclusions ?? [], 'stated exclusions');
  const pts = ownPoints(ts.map((p) => (typeof p === 'number' ? exact(p, 1) : p)), 'parameter values');
  const identity = parametricQuotientIdentity(xf, yf, cl, stated);
  const points = pts.map((t) => {
    const q = checkParametricPoint(xf, yf, t).quotient; const cv = claimValueAt(cl, t, stated); const claimValue = cv === 'UNSUPPORTED' ? null : cv;
    const agrees = q.status === 'AVAILABLE' ? claimValue !== null && eq(claimValue, q.slope) : q.status === 'UNDETERMINED' || cv === 'UNSUPPORTED' ? null : claimValue === null;
    return fr({ t, quotient: q, claimValue, agrees });
  });
  const category: VerificationCategory = points.some((p) => p.agrees === false) || identity.kind === 'IDENTITY_FAILS' || identity.kind === 'CLAIM_NOWHERE_DEFINED' ? 'REFUTED'
    : identity.kind === 'IDENTITY_HOLDS' ? (identity.domainRelation === 'EQUAL' ? 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED' : 'PARTIALLY_VERIFIED')
    : points.length > 0 && points.every((p) => p.agrees === true) ? 'EXACT_MODEL_POINTWISE_VERIFIED'
    : points.some((p) => p.agrees === true) ? 'PARTIALLY_VERIFIED' : 'UNSUPPORTED_BY_MODEL';
  return fr({ category, identity, points: fr(points) });
}

/**
 * Every parameter value in [from, to] at which the curve passes through (x₀, y₀), exactly — or null when they cannot
 * all be listed (an irrational solution, a constant coordinate, an unsupported form, or a budget).
 */
export function parameterValuesAt(x: ExpressionFunction, y: ExpressionFunction, p: { x: Rational; y: Rational }, from: Rational, to: Rational): Rational[] | null {
  const xf = ownFunction(x), yf = ownFunction(y);
  const px = assertPoint(toExact(p.x)), py = assertPoint(toExact(p.y)); const a = assertPoint(from), b = assertPoint(to);
  const zx = excludedPointsIn(div(num(1), sub(xf.expr, cst(px))), a, b);
  if (zx === null) return null;
  return zx.filter((t) => { const u = valueAt(xf, t), w = valueAt(yf, t); return u.kind === 'EXACT_VALUE' && eq(u.value, px) && w.kind === 'EXACT_VALUE' && eq(w.value, py); });
}
