/**
 * v0.84.0-c12.26 (checkpoint 134) — THE CONTINUITY DOMAIN MODEL for the calculus pilot (C12-CTY-01 … C12-CTY-03).
 * v0.84.0-c12.27 (checkpoint 135) — HARDENED (OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING, policy C12-Q19).
 *
 * The domain-specific half of the hybrid architecture (calculusExpression.ts is the shared core). It decides, EXACTLY:
 * values at a point, one-sided and two-sided limits, continuity at a point and on a domain, one-sided derivatives and
 * differentiability — for the supported forms only. Everything else is an honest UNSUPPORTED (with a code saying
 * whether the FORM is unsupported or a RESOURCE budget was reached), never "undefined", never "does not exist",
 * never a guess from samples.
 *
 * SUPPORTED REASONING
 *  - rational functions: exact one-sided limits by cancelling (x − c) factors with exact polynomial division;
 *  - |e| and [e] on ONE SIDE of c: replaced by ±e or by a constant after deciding e's exact local sign / limit on that
 *    side ("side resolution"), KEEPING e's domain requirement; a greatest integer of an unbounded quantity is UNSUPPORTED;
 *  - piecewise functions with explicit, validated, non-overlapping conditions;
 *  - derivatives only as limits of the difference quotient (f(x) − f(c))/(x − c), built from the ACTUAL f(c).
 * NOT SUPPORTED: roots, trigonometric, exponential and logarithmic functions, limits at ±∞, L'Hôpital's rule, general
 * symbolic simplification, general discontinuity solving.
 *
 * DOMAINS THROUGH TRANSFORMATIONS (c12.27). Four objects are kept apart:
 *   (1) the polynomial pair p/q used for local algebra;
 *   (2) the ORIGINAL expression's domain — carried as an explicit list `z` of restriction polynomials (the value of
 *       every denominator met, including denominators inside denominators and inside composition requirements); the
 *       expression is defined exactly where every z is non-zero, and NOWHERE when some z is the zero polynomial;
 *   (3) a transformed expression equal to the original on the original domain (cancelCommonFactor().restricted, which
 *       keeps EVERY original exclusion as a gap);
 *   (4) a NEW function on a possibly larger domain (cancelCommonFactor().simplifiedRule), never presented as the same.
 * c12.26 tracked only p and q: 1/(1/(x − x)) — nowhere defined — got a finite limit 0 and was called continuous on
 * its domain (defect D135-02). Corrected.
 *
 * ARITHMETIC AND RESOURCES (c12.27). Polynomial coefficients are exact BigInt fractions; degree, coefficient size and
 * work are bounded by CALCULUS_BUDGETS and checked BEFORE expansion. A final limit that does not fit the shared
 * Rational is REPRESENTATION_LIMIT; work over budget is UNSUPPORTED with code RESOURCE_LIMIT.
 *
 * OWNERSHIP (c12.27). Every exported function validates its input at run time and works on an owned, frozen snapshot
 * (calculusExpression.ts OWNERSHIP); piece arrays are read by index, so sparse arrays are refused, not skipped.
 *
 * CONVENTIONS (NCERT §5.2–§5.3, as read in class12-source/inspection/readings/ch05.json): continuity is judged only at
 * points of the domain ("c must be in the domain"); at an end point of the domain only the one-sided limit from inside
 * is used; a function defined at an isolated point is continuous there (the relative-domain convention); at the end
 * points a and b of [a, b] the RIGHT derivative is used at a and the LEFT derivative at b (ERR-21: the printed wording
 * inverts this pairing). A point outside the domain is not a point of discontinuity in this convention; in wider usage
 * the same point may be called a hole or a removable singularity, which does not contradict it.
 */
import { type Rational, exact, rAdd, rDiv, rMul, rSub, rCompare, toExact, ZERO, ONE } from './exactRational';
import {
  type Expr, type ExpressionFunction, type BQ, ExprError, CalcResourceLimit, CALCULUS_BUDGETS, assertPoint, cst, div, evaluateExpr, fn,
  given, neg, num, sub, v, validateExpr, ownExpr, ownFunction, type ExactValue,
  bq, BQ0, BQ1, bqAdd, bqSub, bqMul, bqDiv, bqNeg, bqSign, bqCmp, bqIsZero, bqFromRational, bqToRational, bqFloor, bitLen,
} from './calculusExpression';

// ============================================================================ piecewise functions
export type Condition = { readonly lo: Rational | null; readonly loClosed: boolean; readonly hi: Rational | null; readonly hiClosed: boolean };
export type Piece = { readonly when: Condition; readonly expr: Expr };
export type PiecewiseFunction = { readonly kind: 'piecewise_function'; readonly variable: string; readonly pieces: readonly Piece[] };
export type RealFn = ExpressionFunction | PiecewiseFunction;
export type Side = 'left' | 'right';

const fr = <T extends object>(x: T): T => Object.freeze(x);
const R = (x: Rational | number): Rational => (typeof x === 'number' ? exact(x, 1) : toExact(x));
/** x < a (open) or x ≤ a (closed) */
export const below = (a: Rational | number, closed: boolean): Condition => fr({ lo: null, loClosed: false, hi: R(a), hiClosed: closed });
/** x > a (open) or x ≥ a (closed) */
export const above = (a: Rational | number, closed: boolean): Condition => fr({ lo: R(a), loClosed: closed, hi: null, hiClosed: false });
export const between = (a: Rational | number, b: Rational | number, loClosed: boolean, hiClosed: boolean): Condition => fr({ lo: R(a), loClosed, hi: R(b), hiClosed });
export const at = (a: Rational | number): Condition => fr({ lo: R(a), loClosed: true, hi: R(a), hiClosed: true });
export const everywhere = (): Condition => fr({ lo: null, loClosed: false, hi: null, hiClosed: false });
/** x ≠ a is written as TWO pieces (x < a and x > a): a gap is never filled silently. */

const cmp = (a: Rational, b: Rational) => rCompare(a, b);
/** An exact evaluation point: a whole number, or an exact Rational. A non-integer JS number is refused (it may be a float). */
function pt(c: unknown): Rational {
  if (typeof c === 'number') { if (!Number.isSafeInteger(c)) throw new ExprError('MALFORMED_POINT', 'a non-integer number is not an exact point; pass a Rational'); return exact(c, 1); }
  return assertPoint(c);
}
const inCond = (k: Condition, x: Rational): boolean =>
  (k.lo === null || cmp(x, k.lo) > 0 || (k.loClosed && cmp(x, k.lo) === 0)) && (k.hi === null || cmp(x, k.hi) < 0 || (k.hiClosed && cmp(x, k.hi) === 0));
/** Does condition k contain x? (validated at run time) */
export const contains = (k: Condition, x: Rational): boolean => inCond(ownCondition(k), assertPoint(x));
const coversSide = (k: Condition, c: Rational, s: Side): boolean => s === 'left'
  ? (k.lo === null || cmp(k.lo, c) < 0) && (k.hi === null || cmp(k.hi, c) >= 0)
  : (k.lo === null || cmp(k.lo, c) <= 0) && (k.hi === null || cmp(k.hi, c) > 0);
/** Do two conditions share at least one real number? (lower end of the intersection vs its upper end) */
function overlap(a: Condition, b: Condition): boolean {
  const lower = (): [Rational | null, boolean] => {
    if (a.lo === null) return [b.lo, b.loClosed]; if (b.lo === null) return [a.lo, a.loClosed];
    const d = cmp(a.lo, b.lo); return d > 0 ? [a.lo, a.loClosed] : d < 0 ? [b.lo, b.loClosed] : [a.lo, a.loClosed && b.loClosed];
  };
  const upper = (): [Rational | null, boolean] => {
    if (a.hi === null) return [b.hi, b.hiClosed]; if (b.hi === null) return [a.hi, a.hiClosed];
    const d = cmp(a.hi, b.hi); return d < 0 ? [a.hi, a.hiClosed] : d > 0 ? [b.hi, b.hiClosed] : [a.hi, a.hiClosed && b.hiClosed];
  };
  const [lo, loC] = lower(), [hi, hiC] = upper();
  if (lo === null || hi === null) return true;
  const d = cmp(lo, hi);
  return d < 0 || (d === 0 && loC && hiC);
}
/** A validated, frozen COPY of a condition (the caller's object is neither kept nor frozen). */
function ownCondition(k: unknown): Condition {
  if (typeof k !== 'object' || k === null) throw new ExprError('MALFORMED_PIECEWISE', 'a piece needs an explicit condition');
  const o = k as Record<string, unknown>;
  for (const key of ['lo', 'hi', 'loClosed', 'hiClosed']) if (!(key in o)) throw new ExprError('MALFORMED_PIECEWISE', `a condition needs ${key} (explicit ends and inclusion flags)`);
  if (typeof o.loClosed !== 'boolean' || typeof o.hiClosed !== 'boolean') throw new ExprError('MALFORMED_PIECEWISE', 'each end needs an explicit inclusion flag');
  const end = (b: unknown, closed: boolean): Rational | null => {
    if (b === null) { if (closed) throw new ExprError('MALFORMED_PIECEWISE', 'an infinite end cannot be included'); return null; }
    const r = assertPoint(b); return exact(r.num, r.den);
  };
  const lo = end(o.lo, o.loClosed), hi = end(o.hi, o.hiClosed);
  if (lo !== null && hi !== null) {
    const d = cmp(lo, hi);
    if (d > 0) throw new ExprError('MALFORMED_PIECEWISE', 'a condition has its ends reversed');
    if (d === 0 && !(o.loClosed && o.hiClosed)) throw new ExprError('MALFORMED_PIECEWISE', 'a condition must contain at least one number');
  }
  return fr({ lo, loClosed: o.loClosed, hi, hiClosed: o.hiClosed });
}
const OWNED_PW = new WeakSet<object>();
/**
 * A piecewise function: explicit variable, explicit conditions, one expression per condition, deterministic selection.
 * OVERLAPPING conditions are REJECTED, even when the overlapping rules agree there (so the selected rule is never an
 * accident of order). GAPS are allowed and stay outside the domain: x ≠ a is two pieces with nothing at a.
 * c12.27: read by index (a sparse array, a null piece or a missing part is a typed MALFORMED_PIECEWISE error, never a
 * TypeError and never skipped); at most CALCULUS_BUDGETS.maxPieces pieces; conditions and expressions are copied.
 */
export function piecewise(pieces: Array<[Condition, Expr]>, variable = 'x'): PiecewiseFunction {
  if (!Array.isArray(pieces)) throw new ExprError('MALFORMED_PIECEWISE', 'the pieces must be an array of [condition, expression]');
  const n = pieces.length;
  if (n === 0) throw new ExprError('MALFORMED_PIECEWISE', 'a piecewise function needs at least one piece');
  if (n > CALCULUS_BUDGETS.maxPieces) throw new ExprError('RESOURCE_LIMIT', `more than ${CALCULUS_BUDGETS.maxPieces} pieces (an implementation limit)`);
  const ps: Piece[] = [];
  for (let i = 0; i < n; i++) {
    if (!(i in pieces)) throw new ExprError('MALFORMED_PIECEWISE', `piece ${i + 1} is missing (a sparse array)`);
    const p = pieces[i] as unknown;
    if (!Array.isArray(p) || p.length !== 2 || !(0 in p) || !(1 in p)) throw new ExprError('MALFORMED_PIECEWISE', `piece ${i + 1} must be [condition, expression]`);
    const when = ownCondition(p[0]);
    if (typeof p[1] !== 'object' || p[1] === null) throw new ExprError('MALFORMED_PIECEWISE', `piece ${i + 1} needs an expression`);
    ps.push(fr({ when, expr: ownExpr(p[1], variable) }));
  }
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    if (overlap(ps[i].when, ps[j].when)) throw new ExprError('PIECEWISE_OVERLAP', `pieces ${i + 1} and ${j + 1} overlap: a value must be chosen by exactly one condition`);
  }
  const f = fr({ kind: 'piecewise_function' as const, variable, pieces: fr(ps) });
  OWNED_PW.add(f); return f;
}
/** The owned, validated snapshot of a real function (expression or piecewise). */
export function ownRealFn(f: unknown): RealFn {
  if (typeof f === 'object' && f !== null && OWNED_PW.has(f)) return f as PiecewiseFunction;
  if (typeof f === 'object' && f !== null && (f as { kind?: string }).kind === 'piecewise_function') {
    const raw = (f as { pieces?: unknown }).pieces; const variable = (f as { variable?: unknown }).variable;
    if (!Array.isArray(raw)) throw new ExprError('MALFORMED_PIECEWISE', 'a piecewise function needs an array of pieces');
    if (typeof variable !== 'string') throw new ExprError('MALFORMED_VARIABLE', 'a function needs its bound variable');
    const arr: Array<[Condition, Expr]> = [];
    for (let i = 0; i < raw.length; i++) {
      if (!(i in raw)) throw new ExprError('MALFORMED_PIECEWISE', `piece ${i + 1} is missing (a sparse array)`);
      const pc = raw[i] as { when?: unknown; expr?: unknown } | null;
      if (typeof pc !== 'object' || pc === null) throw new ExprError('MALFORMED_PIECEWISE', `piece ${i + 1} must have a condition and an expression`);
      arr.push([pc.when as Condition, pc.expr as Expr]);
    }
    return piecewise(arr, variable);
  }
  return ownFunction(f);
}
export function assertRealFn(f: unknown): asserts f is RealFn { ownRealFn(f); }
const pieceAtOwn = (f: PiecewiseFunction, x: Rational): Piece | null => f.pieces.find((p) => inCond(p.when, x)) ?? null;
const ruleOnSideOwn = (f: RealFn, c: Rational, s: Side): Expr | null =>
  f.kind === 'expression_function' ? f.expr : f.pieces.find((p) => coversSide(p.when, c, s))?.expr ?? null;
/** The one piece whose condition contains x (or null: x is in a gap). */
export function pieceAt(f: PiecewiseFunction, x: Rational): Piece | null {
  const g = ownRealFn(f); if (g.kind !== 'piecewise_function') throw new ExprError('MALFORMED_PIECEWISE', 'not a piecewise function');
  return pieceAtOwn(g, assertPoint(x));
}
/** The rule used just to one side of c, or null when the function has no rule there (outside the domain). */
export function ruleOnSide(f: RealFn, c: Rational, s: Side): Expr | null {
  if (s !== 'left' && s !== 'right') throw new ExprError('MALFORMED_POINT', 'side must be left or right');
  return ruleOnSideOwn(ownRealFn(f), assertPoint(c), s);
}

// ============================================================================ exact values
/** f(c) exactly: EXACT_VALUE, UNDEFINED (zero denominator, or c in no piece), REPRESENTATION_LIMIT or RESOURCE_LIMIT. */
export function valueAt(f: RealFn, c: Rational | number): ExactValue {
  const g = ownRealFn(f); const x = pt(c);
  return valueOwn(g, x);
}
function valueOwn(g: RealFn, x: Rational): ExactValue {
  if (g.kind === 'expression_function') return evaluateExpr(g.expr, x);
  const p = pieceAtOwn(g, x);
  return p ? evaluateExpr(p.expr, x) : fr({ kind: 'UNDEFINED' as const, reason: 'NOT_IN_ANY_PIECE' as const });
}

// ============================================================================ exact rational-function algebra (internal)
// Coefficients are exact BigInt fractions (BQ). Every multiplication is charged against a work budget and every
// product's degree is checked BEFORE it is formed.
type Poly = BQ[]; // ascending coefficients, trimmed; [] is the zero polynomial
/** p/q, valid wherever every restriction polynomial in z is non-zero; the expression's domain is exactly that set. */
type Rat = { p: Poly; q: Poly; z: Poly[] };
let work = 0, depth = 0;
const charge = (k: number) => { work += k; if (work > CALCULUS_BUDGETS.maxPolyOps) throw new CalcResourceLimit(`more than ${CALCULUS_BUDGETS.maxPolyOps} exact coefficient operations`); };
/** Run one public operation under a fresh work budget (nested calls share the outer budget). */
function budgeted<T>(f: () => T): T { if (depth++ === 0) work = 0; try { return f(); } finally { depth--; } }
const deg = (a: Poly) => a.length - 1;
const trim = (a: Poly): Poly => { const b = [...a]; while (b.length && bqIsZero(b[b.length - 1])) b.pop(); return b; };
const isZeroP = (a: Poly) => a.length === 0;
const pAdd = (a: Poly, b: Poly): Poly => { charge(Math.max(a.length, b.length)); return trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => bqAdd(a[i] ?? BQ0, b[i] ?? BQ0))); };
const pNeg = (a: Poly): Poly => a.map(bqNeg);
function pMul(a: Poly, b: Poly): Poly {
  if (!a.length || !b.length) return [];
  if (deg(a) + deg(b) > CALCULUS_BUDGETS.maxDegree) throw new CalcResourceLimit(`a polynomial of degree above ${CALCULUS_BUDGETS.maxDegree}`);
  charge(a.length * b.length);
  const r: BQ[] = Array(a.length + b.length - 1).fill(BQ0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] = bqAdd(r[i + j], bqMul(a[i], b[j]));
  return trim(r);
}
const pScale = (a: Poly, k: BQ): Poly => { charge(a.length); return trim(a.map((x) => bqMul(x, k))); };
const pEval = (a: Poly, x: BQ): BQ => { charge(a.length); let s = BQ0; for (let i = a.length - 1; i >= 0; i--) s = bqAdd(bqMul(s, x), a[i]); return s; };
/** Divide by (x − c) when c is a root (synthetic division); the remainder must be exactly 0. */
function divLinear(a: Poly, c: BQ): Poly {
  charge(a.length);
  const n = a.length - 1; const out: BQ[] = Array(n).fill(BQ0); let carry = BQ0;
  for (let k = n; k >= 1; k--) { carry = bqAdd(a[k], bqMul(carry, c)); out[k - 1] = carry; }
  if (!bqIsZero(bqAdd(a[0], bqMul(carry, c)))) throw new Error('internal: divLinear on a non-root');
  return trim(out);
}
/** (multiplicity of the root c, the quotient after removing (x − c)^m); at most deg(a) iterations. */
function strip(a: Poly, c: BQ): [number, Poly] { let m = 0, b = a; while (!isZeroP(b) && bqIsZero(pEval(b, c))) { b = divLinear(b, c); m++; } return [m, b]; }
class Unsupported { constructor(readonly reason: string) {} }
class NotDefinedNear { }
const P1: Poly = [BQ1];
function toRat(e: Expr): Rat {
  switch (e.op) {
    case 'const': return { p: trim([bqFromRational(e.value)]), q: P1, z: [] };
    case 'var': return { p: [BQ0, BQ1], q: P1, z: [] };
    case 'add': case 'sub': { const a = toRat(e.left), b = toRat(e.right); const bp = e.op === 'sub' ? pNeg(b.p) : b.p; return { p: pAdd(pMul(a.p, b.q), pMul(bp, a.q)), q: pMul(a.q, b.q), z: [...a.z, ...b.z] }; }
    case 'mul': { const a = toRat(e.left), b = toRat(e.right); return { p: pMul(a.p, b.p), q: pMul(a.q, b.q), z: [...a.z, ...b.z] }; }
    // the value of the denominator (b.p, where b is defined) must be non-zero: kept as a restriction even if p/q later cancels it
    case 'div': { const a = toRat(e.left), b = toRat(e.right); return { p: pMul(a.p, b.q), q: pMul(a.q, b.p), z: [...a.z, ...b.z, b.p] }; }
    case 'neg': { const a = toRat(e.arg); return { p: pNeg(a.p), q: a.q, z: a.z }; }
    case 'pow': {
      const a = toRat(e.base);
      if (Math.max(deg(a.p), deg(a.q), 0) * e.exponent > CALCULUS_BUDGETS.maxDegree) throw new CalcResourceLimit(`a power of degree above ${CALCULUS_BUDGETS.maxDegree}`);
      let p: Poly = P1, q: Poly = P1; for (let k = 0; k < e.exponent; k++) { p = pMul(p, a.p); q = pMul(q, a.q); }
      return { p, q, z: a.z }; // the base's restrictions survive, even for exponent 0
    }
    case 'given': { const val = toRat(e.value), req = toRat(e.requires); return { p: val.p, q: val.q, z: [...val.z, ...req.z] }; }
    case 'abs': case 'floor': throw new Unsupported('internal: unresolved modulus or greatest integer');
  }
}
const nowhere = (r: Rat) => r.z.some(isZeroP);
type InternalLimit = { kind: 'FINITE'; value: BQ } | { kind: 'POSITIVE_INFINITY' } | { kind: 'NEGATIVE_INFINITY' };
/** exact one-sided limit of a rational expression with its restrictions (restrictions only exclude finitely many points unless one is identically zero) */
function ratLimit(r: Rat, c: BQ, s: Side): InternalLimit {
  if (nowhere(r) || isZeroP(r.q)) throw new NotDefinedNear();
  if (isZeroP(r.p)) return { kind: 'FINITE', value: BQ0 };
  const [m, p1] = strip(r.p, c), [n, q1] = strip(r.q, c);
  if (m >= n) return { kind: 'FINITE', value: m > n ? BQ0 : bqDiv(pEval(p1, c), pEval(q1, c)) };
  let sign = bqSign(pEval(p1, c)) * bqSign(pEval(q1, c));
  if (s === 'left' && (n - m) % 2 === 1) sign = -sign;
  return sign > 0 ? { kind: 'POSITIVE_INFINITY' } : { kind: 'NEGATIVE_INFINITY' };
}
/** exact sign of r(x) for x close to c on side s */
function ratLocalSign(r: Rat, c: BQ, s: Side): -1 | 0 | 1 {
  if (nowhere(r) || isZeroP(r.q)) throw new NotDefinedNear();
  if (isZeroP(r.p)) return 0;
  const [m, p1] = strip(r.p, c), [n, q1] = strip(r.q, c);
  let sign = bqSign(pEval(p1, c)) * bqSign(pEval(q1, c));
  if (s === 'left' && (m + n) % 2 === 1) sign = -sign; // parity of m − n, on integers
  return sign as -1 | 1;
}
const fromBQ = (a: BQ): Expr => { const r = bqToRational(a); if (!r) throw new CalcResourceLimit('a constant from side resolution does not fit the stored format'); return cst(r); };
/**
 * Side resolution: an expression WITHOUT |·| or [·], equal to e on a punctured interval just to side s of c. The domain
 * requirement of every resolved argument is KEPT (as `given`): |a| ≡ 0 becomes "0 where a is defined", not a bare 0.
 */
function resolve(e: Expr, c: BQ, s: Side): Expr {
  switch (e.op) {
    case 'const': case 'var': return e;
    case 'add': case 'sub': case 'mul': case 'div': return fr({ op: e.op, left: resolve(e.left, c, s), right: resolve(e.right, c, s) });
    case 'neg': return neg(resolve(e.arg, c, s));
    case 'pow': return fr({ op: 'pow' as const, base: resolve(e.base, c, s), exponent: e.exponent });
    case 'given': return given(resolve(e.value, c, s), resolve(e.requires, c, s));
    case 'abs': {
      const a = resolve(e.arg, c, s); const sign = ratLocalSign(toRat(a), c, s);
      return sign > 0 ? a : sign < 0 ? neg(a) : given(num(0), a);
    }
    case 'floor': {
      const a = resolve(e.arg, c, s); const ra = toRat(a); const L = ratLimit(ra, c, s);
      if (L.kind !== 'FINITE') throw new Unsupported('the greatest integer of an unbounded quantity is not supported');
      if (L.value.d !== 1n) return given(fromBQ(bqFloor(L.value)), a);
      const d: Rat = { p: pAdd(ra.p, pNeg(pScale(ra.q, L.value))), q: ra.q, z: ra.z };
      const sign = ratLocalSign(d, c, s);
      return given(fromBQ(sign < 0 ? bqSub(L.value, BQ1) : L.value), a);
    }
  }
}

// ============================================================================ limits
export type UnsupportedCode = 'UNSUPPORTED_FORM' | 'RESOURCE_LIMIT';
export type LimitState =
  | { readonly kind: 'FINITE'; readonly value: Rational }
  | { readonly kind: 'POSITIVE_INFINITY' }
  | { readonly kind: 'NEGATIVE_INFINITY' }
  | { readonly kind: 'DOES_NOT_EXIST'; readonly left: LimitState; readonly right: LimitState }
  /** no point of the domain approaches c from that side (an end point, a gap, or a nowhere-defined rule) */
  | { readonly kind: 'NOT_DEFINED_NEAR'; readonly side: Side | 'both' }
  | { readonly kind: 'UNSUPPORTED'; readonly reason: string; readonly code: UnsupportedCode }
  | { readonly kind: 'REPRESENTATION_LIMIT' };

class ReprLimit { }
function guard<T>(f: () => T, unsupported: (r: string, code: UnsupportedCode) => T, notNear: () => T, repr: () => T): T {
  try { return budgeted(f); } catch (e) {
    if (e instanceof Unsupported) return unsupported(e.reason, 'UNSUPPORTED_FORM');
    if (e instanceof CalcResourceLimit) return unsupported(e.message, 'RESOURCE_LIMIT');
    if (e instanceof NotDefinedNear) return notNear();
    if (e instanceof ReprLimit) return repr();
    throw e;
  }
}
const toPublic = (L: InternalLimit): LimitState => {
  if (L.kind !== 'FINITE') return fr({ kind: L.kind });
  const r = bqToRational(L.value); if (!r) throw new ReprLimit();
  return fr({ kind: 'FINITE' as const, value: r });
};
/** lim x→c⁻ or x→c⁺ of f, decided exactly. The value f(c) is never used. */
export function oneSidedLimit(f: RealFn, c: Rational | number, s: Side): LimitState {
  const g = ownRealFn(f); const x = pt(c);
  if (s !== 'left' && s !== 'right') throw new ExprError('MALFORMED_POINT', 'side must be left or right');
  return oneSidedOwn(g, x, s);
}
function oneSidedOwn(g: RealFn, x: Rational, s: Side): LimitState {
  const rule = ruleOnSideOwn(g, x, s);
  if (!rule) return fr({ kind: 'NOT_DEFINED_NEAR' as const, side: s });
  const c = bqFromRational(x);
  return guard(() => toPublic(ratLimit(toRat(resolve(rule, c, s)), c, s)),
    (reason, code) => fr({ kind: 'UNSUPPORTED' as const, reason, code }), () => fr({ kind: 'NOT_DEFINED_NEAR' as const, side: s }), () => fr({ kind: 'REPRESENTATION_LIMIT' as const }));
}
/** lim x→c of f: FINITE only when both one-sided limits are finite and equal. */
export function limitAt(f: RealFn, c: Rational | number): LimitState {
  const g = ownRealFn(f); const x = pt(c);
  const L = oneSidedOwn(g, x, 'left'), Rr = oneSidedOwn(g, x, 'right');
  for (const k of ['UNSUPPORTED', 'REPRESENTATION_LIMIT'] as const) { if (L.kind === k) return L; if (Rr.kind === k) return Rr; }
  if (L.kind === 'NOT_DEFINED_NEAR' && Rr.kind === 'NOT_DEFINED_NEAR') return fr({ kind: 'NOT_DEFINED_NEAR' as const, side: 'both' as const });
  if (L.kind === 'NOT_DEFINED_NEAR') return L; if (Rr.kind === 'NOT_DEFINED_NEAR') return Rr;
  if (L.kind === 'FINITE' && Rr.kind === 'FINITE' && cmp(L.value, Rr.value) === 0) return L;
  if (L.kind === Rr.kind && L.kind !== 'FINITE') return L; // both +∞ or both −∞: a named infinite limit, not a real number
  return fr({ kind: 'DOES_NOT_EXIST' as const, left: L, right: Rr });
}

// ============================================================================ continuity
export type ContinuityVerdict =
  | { readonly verdict: 'CONTINUOUS'; readonly basis: 'BOTH_SIDES' | 'RIGHT_SIDE_AT_LEFT_END' | 'LEFT_SIDE_AT_RIGHT_END' | 'ISOLATED_POINT'; readonly value: Rational; readonly left: LimitState | null; readonly right: LimitState | null }
  | { readonly verdict: 'NOT_IN_DOMAIN'; readonly reason: 'DIVISION_BY_ZERO' | 'NOT_IN_ANY_PIECE' }
  | { readonly verdict: 'DISCONTINUOUS'; readonly because: 'LIMIT_DOES_NOT_EXIST' | 'LIMIT_DIFFERS_FROM_VALUE'; readonly value: Rational; readonly left: LimitState | null; readonly right: LimitState | null }
  | { readonly verdict: 'UNSUPPORTED'; readonly reason: string; readonly code: UnsupportedCode }
  | { readonly verdict: 'REPRESENTATION_LIMIT' };

/**
 * Continuity at c, with the requirements decided separately: f(c) exists; the limit from EVERY SIDE ON WHICH f IS
 * DEFINED NEAR c exists as a finite real number (both sides at an interior point; the inside side at an end point;
 * none at an isolated point, which is continuous by the relative-domain convention); and it equals f(c). A point
 * outside the domain is NOT_IN_DOMAIN — not a point of discontinuity in NCERT's convention. A side with no points of
 * the domain is never treated as a jump.
 */
export function continuityAt(f: RealFn, c: Rational | number): ContinuityVerdict {
  const g = ownRealFn(f); const x = pt(c);
  return budgeted(() => continuityOwn(g, x));
}
function continuityOwn(g: RealFn, x: Rational): ContinuityVerdict {
  const val = valueOwn(g, x);
  if (val.kind === 'REPRESENTATION_LIMIT') return fr({ verdict: 'REPRESENTATION_LIMIT' as const });
  if (val.kind === 'RESOURCE_LIMIT') return fr({ verdict: 'UNSUPPORTED' as const, reason: val.reason, code: 'RESOURCE_LIMIT' as const });
  if (val.kind === 'UNDEFINED') return fr({ verdict: 'NOT_IN_DOMAIN' as const, reason: val.reason });
  const L = oneSidedOwn(g, x, 'left'), Rr = oneSidedOwn(g, x, 'right');
  for (const s of [L, Rr]) { if (s.kind === 'UNSUPPORTED') return fr({ verdict: 'UNSUPPORTED' as const, reason: s.reason, code: s.code }); if (s.kind === 'REPRESENTATION_LIMIT') return fr({ verdict: 'REPRESENTATION_LIMIT' as const }); }
  const lIn = L.kind !== 'NOT_DEFINED_NEAR', rIn = Rr.kind !== 'NOT_DEFINED_NEAR';
  const basis = lIn && rIn ? 'BOTH_SIDES' as const : rIn ? 'RIGHT_SIDE_AT_LEFT_END' as const : lIn ? 'LEFT_SIDE_AT_RIGHT_END' as const : 'ISOLATED_POINT' as const;
  const sides: LimitState[] = []; if (lIn) sides.push(L); if (rIn) sides.push(Rr);
  const left = lIn ? L : null, right = rIn ? Rr : null;
  if (sides.some((s) => s.kind !== 'FINITE') || (sides.length === 2 && cmp((sides[0] as { value: Rational }).value, (sides[1] as { value: Rational }).value) !== 0)) {
    return fr({ verdict: 'DISCONTINUOUS' as const, because: 'LIMIT_DOES_NOT_EXIST' as const, value: val.value, left, right });
  }
  if (sides.some((s) => cmp((s as { value: Rational }).value, val.value) !== 0)) return fr({ verdict: 'DISCONTINUOUS' as const, because: 'LIMIT_DIFFERS_FROM_VALUE' as const, value: val.value, left, right });
  return fr({ verdict: 'CONTINUOUS' as const, basis, value: val.value, left, right });
}

// ============================================================================ continuity on the domain (CTY-02)
export type AlgebraCertificate = { readonly certified: boolean; readonly reasons: readonly string[] };
/**
 * A SUFFICIENT condition (Theorems 1–2 of §5.2.1): an expression built from constants and x with +, −, ×, ÷, powers,
 * |·| and composition requirements is continuous at every point of ITS OWN natural domain (the same domain the
 * expression is evaluated on). A greatest integer breaks the certificate. NOT certified does NOT mean discontinuous —
 * two discontinuous parts can add up (or multiply) to a continuous function. A certificate says nothing about whether
 * the domain is empty: continuityOnDomain reports that separately.
 */
export function algebraCertificate(e: Expr): AlgebraCertificate {
  const own = ownExpr(e);
  const reasons = new Set<string>(); let ok = true;
  const walk = (n: Expr): void => {
    switch (n.op) {
      case 'const': reasons.add('constant functions are continuous'); break;
      case 'var': reasons.add('the identity function is continuous'); break;
      case 'add': case 'sub': reasons.add('sums and differences of continuous functions are continuous'); walk(n.left); walk(n.right); break;
      case 'mul': reasons.add('products of continuous functions are continuous'); walk(n.left); walk(n.right); break;
      case 'div': reasons.add('a quotient of continuous functions is continuous wherever the denominator is not 0'); walk(n.left); walk(n.right); break;
      case 'neg': walk(n.arg); break;
      case 'pow': reasons.add('powers are repeated products'); walk(n.base); break;
      case 'abs': reasons.add('the modulus of a continuous function is a composite of continuous functions'); walk(n.arg); break;
      case 'given': reasons.add('a composite of continuous functions is continuous wherever it is defined'); walk(n.value); walk(n.requires); break;
      case 'floor': ok = false; reasons.add('the greatest integer function is not continuous everywhere: no certificate (this is not a proof of discontinuity)'); walk(n.arg); break;
    }
  };
  walk(own);
  return fr({ certified: ok, reasons: fr([...reasons]) });
}
export type DomainContinuity = {
  /**
   * true: continuous at every point of a NON-EMPTY domain; false: a point of discontinuity was found; null: not
   * decided (an uncertified piece, an unsupported boundary, or an empty or unknown domain — never reported as true)
   */
  readonly continuousOnDomain: boolean | null;
  /** c12.27: EMPTY (nowhere defined), NONEMPTY, or UNKNOWN (the domain could not be described exactly) */
  readonly domain: 'EMPTY' | 'NONEMPTY' | 'UNKNOWN';
  readonly discontinuities: readonly Rational[];
  /**
   * c12.27: COMPLETE — every piece interior was certified and every boundary decided, so `discontinuities` lists ALL
   * points of discontinuity; PARTIAL — the list holds only the points found (known counterexamples); others may exist.
   */
  readonly discontinuityEvidence: 'COMPLETE' | 'PARTIAL';
  readonly checkedBoundaries: readonly { readonly at: Rational; readonly verdict: ContinuityVerdict['verdict'] }[];
  readonly uncertifiedPieces: readonly number[];
};
/** Continuity on the whole domain: every piece interior by the algebra certificate, every finite piece boundary exactly. */
export function continuityOnDomain(f: RealFn): DomainContinuity {
  const g = ownRealFn(f);
  return budgeted(() => {
    const pieces = g.kind === 'expression_function' ? [{ when: everywhere(), expr: g.expr }] : g.pieces;
    const status = pieces.map((p) => pieceDomain(p));
    const domain = status.includes('NONEMPTY') ? 'NONEMPTY' as const : status.includes('UNKNOWN') ? 'UNKNOWN' as const : 'EMPTY' as const;
    const unc = pieces.map((p, i) => (status[i] === 'EMPTY' || algebraCertificate(p.expr).certified ? -1 : i)).filter((i) => i >= 0);
    const bounds: Rational[] = [];
    for (const p of pieces) for (const b of [p.when.lo, p.when.hi]) if (b && !bounds.some((y) => cmp(y, b) === 0)) bounds.push(b);
    bounds.sort(cmp);
    const checked = bounds.map((b) => ({ at: b, verdict: continuityOwn(g, b).verdict }));
    const disc = checked.filter((x) => x.verdict === 'DISCONTINUOUS').map((x) => x.at);
    const undecided = unc.length > 0 || checked.some((x) => x.verdict === 'UNSUPPORTED' || x.verdict === 'REPRESENTATION_LIMIT') || domain === 'UNKNOWN';
    return fr({
      continuousOnDomain: disc.length ? false : undecided || domain === 'EMPTY' ? null : true,
      domain, discontinuities: fr(disc), discontinuityEvidence: undecided ? 'PARTIAL' as const : 'COMPLETE' as const,
      checkedBoundaries: fr(checked.map(fr)), uncertifiedPieces: fr(unc),
    });
  });
}
/** Is a piece's rule defined somewhere on its condition? EMPTY / NONEMPTY decided exactly; UNKNOWN when it cannot be. */
function pieceDomain(p: { when: Condition; expr: Expr }): 'EMPTY' | 'NONEMPTY' | 'UNKNOWN' {
  const k = p.when;
  if (k.lo !== null && k.hi !== null && cmp(k.lo, k.hi) === 0) { const r = evaluateExpr(p.expr, k.lo); return r.kind === 'EXACT_VALUE' ? 'NONEMPTY' : r.kind === 'UNDEFINED' ? 'EMPTY' : 'UNKNOWN'; }
  try {
    const rs = restrictionPolys(p.expr);
    return rs.some(isZeroP) ? 'EMPTY' : 'NONEMPTY'; // finitely many exclusions in an interval leave it non-empty
  } catch (e) { if (e instanceof Unsupported || e instanceof CalcResourceLimit) return 'UNKNOWN'; throw e; }
}

// ============================================================================ derivatives (CTY-03)
export type DerivativeState =
  | { readonly kind: 'FINITE'; readonly value: Rational }
  | { readonly kind: 'INFINITE_SLOPE'; readonly direction: 'POSITIVE' | 'NEGATIVE' }
  | { readonly kind: 'NOT_DEFINED_AT_POINT' }
  | { readonly kind: 'SIDE_NOT_IN_DOMAIN' }
  | { readonly kind: 'UNSUPPORTED'; readonly reason: string; readonly code: UnsupportedCode }
  | { readonly kind: 'REPRESENTATION_LIMIT' };
/** The difference quotient (rule(x) − f(c))/(x − c), built from the ACTUAL value f(c) and the rule on side s. */
export function differenceQuotient(rule: Expr, fc: Rational, c: Rational, variable = 'x'): ExpressionFunction {
  return fn(div(sub(ownExpr(rule, variable), cst(assertPoint(fc))), sub(v(variable), cst(assertPoint(c)))), variable);
}
/** Left-hand (s = 'left', h → 0⁻) or right-hand derivative at c: the one-sided limit of the difference quotient. */
export function oneSidedDerivative(f: RealFn, c: Rational | number, s: Side): DerivativeState {
  const g = ownRealFn(f); const x = pt(c);
  if (s !== 'left' && s !== 'right') throw new ExprError('MALFORMED_POINT', 'side must be left or right');
  return budgeted(() => derivOwn(g, x, s));
}
function derivOwn(g: RealFn, x: Rational, s: Side): DerivativeState {
  const val = valueOwn(g, x);
  if (val.kind === 'REPRESENTATION_LIMIT') return fr({ kind: 'REPRESENTATION_LIMIT' as const });
  if (val.kind === 'RESOURCE_LIMIT') return fr({ kind: 'UNSUPPORTED' as const, reason: val.reason, code: 'RESOURCE_LIMIT' as const });
  if (val.kind === 'UNDEFINED') return fr({ kind: 'NOT_DEFINED_AT_POINT' as const });
  const rule = ruleOnSideOwn(g, x, s);
  if (!rule) return fr({ kind: 'SIDE_NOT_IN_DOMAIN' as const });
  const L = oneSidedOwn(differenceQuotient(rule, val.value, x, g.variable), x, s);
  switch (L.kind) {
    case 'FINITE': return fr({ kind: 'FINITE' as const, value: L.value });
    case 'POSITIVE_INFINITY': return fr({ kind: 'INFINITE_SLOPE' as const, direction: 'POSITIVE' as const });
    case 'NEGATIVE_INFINITY': return fr({ kind: 'INFINITE_SLOPE' as const, direction: 'NEGATIVE' as const });
    case 'UNSUPPORTED': return fr({ kind: 'UNSUPPORTED' as const, reason: L.reason, code: L.code });
    case 'REPRESENTATION_LIMIT': return fr({ kind: 'REPRESENTATION_LIMIT' as const });
    default: return fr({ kind: 'SIDE_NOT_IN_DOMAIN' as const });
  }
}
export type DifferentiabilityVerdict =
  | { readonly verdict: 'DIFFERENTIABLE'; readonly derivative: Rational; readonly left: DerivativeState; readonly right: DerivativeState; readonly continuity: ContinuityVerdict }
  | { readonly verdict: 'DIFFERENTIABLE_ONE_SIDED'; readonly side: Side; readonly derivative: Rational; readonly continuity: ContinuityVerdict }
  | { readonly verdict: 'NOT_DIFFERENTIABLE'; readonly because: 'ONE_SIDED_DERIVATIVES_DIFFER' | 'INFINITE_SLOPE' | 'ISOLATED_POINT'; readonly left: DerivativeState | null; readonly right: DerivativeState | null; readonly continuity: ContinuityVerdict }
  | { readonly verdict: 'NOT_IN_DOMAIN' }
  | { readonly verdict: 'UNSUPPORTED'; readonly reason: string; readonly code: UnsupportedCode }
  | { readonly verdict: 'REPRESENTATION_LIMIT' };
/**
 * Differentiability at c from the one-sided derivatives. At an interior point both must be finite and equal. At a
 * left end point of the domain the RIGHT derivative is used, at a right end point the LEFT one (ERR-21 corrected).
 * At an ISOLATED point no point of the domain approaches c, so there is no difference quotient to take a limit of:
 * NOT_DIFFERENTIABLE (ISOLATED_POINT) — continuity there (by convention) never yields a derivative.
 * Theorem 3 (differentiable ⇒ continuous) is ASSERTED on every DIFFERENTIABLE result: a violation is a defect here.
 */
export function differentiabilityAt(f: RealFn, c: Rational | number): DifferentiabilityVerdict {
  const g = ownRealFn(f); const x = pt(c);
  return budgeted(() => {
    const cont = continuityOwn(g, x);
    if (cont.verdict === 'NOT_IN_DOMAIN') return fr({ verdict: 'NOT_IN_DOMAIN' as const });
    if (cont.verdict === 'REPRESENTATION_LIMIT') return fr({ verdict: 'REPRESENTATION_LIMIT' as const });
    const L = derivOwn(g, x, 'left'), Rr = derivOwn(g, x, 'right');
    for (const s of [L, Rr]) { if (s.kind === 'UNSUPPORTED') return fr({ verdict: 'UNSUPPORTED' as const, reason: s.reason, code: s.code }); if (s.kind === 'REPRESENTATION_LIMIT') return fr({ verdict: 'REPRESENTATION_LIMIT' as const }); }
    const lIn = L.kind !== 'SIDE_NOT_IN_DOMAIN', rIn = Rr.kind !== 'SIDE_NOT_IN_DOMAIN';
    let out: DifferentiabilityVerdict;
    if (lIn && rIn) {
      if (L.kind === 'FINITE' && Rr.kind === 'FINITE') out = cmp(L.value, Rr.value) === 0
        ? fr({ verdict: 'DIFFERENTIABLE' as const, derivative: L.value, left: L, right: Rr, continuity: cont })
        : fr({ verdict: 'NOT_DIFFERENTIABLE' as const, because: 'ONE_SIDED_DERIVATIVES_DIFFER' as const, left: L, right: Rr, continuity: cont });
      else out = fr({ verdict: 'NOT_DIFFERENTIABLE' as const, because: 'INFINITE_SLOPE' as const, left: L, right: Rr, continuity: cont });
    } else if (lIn || rIn) {
      const S = lIn ? L : Rr;
      out = S.kind === 'FINITE' ? fr({ verdict: 'DIFFERENTIABLE_ONE_SIDED' as const, side: lIn ? 'left' as const : 'right' as const, derivative: S.value, continuity: cont })
        : fr({ verdict: 'NOT_DIFFERENTIABLE' as const, because: 'INFINITE_SLOPE' as const, left: lIn ? L : null, right: rIn ? Rr : null, continuity: cont });
    } else out = fr({ verdict: 'NOT_DIFFERENTIABLE' as const, because: 'ISOLATED_POINT' as const, left: null, right: null, continuity: cont });
    if ((out.verdict === 'DIFFERENTIABLE' || out.verdict === 'DIFFERENTIABLE_ONE_SIDED') && cont.verdict !== 'CONTINUOUS') {
      throw new Error('internal: a differentiable result at a point where the function is not continuous (Theorem 3 violated)');
    }
    return out;
  });
}

// ============================================================================ exact root finding (graphs and cancellation)
const pDeriv = (a: Poly): Poly => { charge(a.length); return trim(a.slice(1).map((c, i) => bqMul(c, bq(BigInt(i + 1))))); };
/** polynomial long division: [quotient, remainder] */
function pDivMod(a: Poly, b: Poly): [Poly, Poly] {
  if (isZeroP(b)) throw new Error('internal: polynomial division by zero');
  let r = [...a]; const q: BQ[] = Array(Math.max(a.length - b.length + 1, 0)).fill(BQ0);
  const lead = b[b.length - 1];
  while (r.length >= b.length && r.length) {
    const k = r.length - b.length; const t = bqDiv(r[r.length - 1], lead); q[k] = t;
    charge(b.length);
    for (let i = 0; i < b.length; i++) r[i + k] = bqSub(r[i + k], bqMul(t, b[i]));
    r = trim(r);
  }
  return [trim(q), r];
}
const monic = (a: Poly): Poly => (isZeroP(a) ? a : pScale(a, bqDiv(BQ1, a[a.length - 1])));
function pGcd(a: Poly, b: Poly): Poly { while (!isZeroP(b)) { const [, r] = pDivMod(a, b); a = b; b = r; } return monic(a); }
/** ALL rational roots of a non-zero polynomial (rational-root theorem on the integer form), within the budgets. */
function rationalRootsAll(p: Poly): BQ[] {
  let a = trim(p); const roots: BQ[] = [];
  if (isZeroP(a)) throw new Error('internal: roots of the zero polynomial');
  while (a.length > 1 && bqIsZero(a[0])) { if (!roots.some((y) => bqIsZero(y))) roots.push(BQ0); a = a.slice(1); }
  if (a.length <= 1) return roots;
  const l = a.reduce((m, x) => { const g = ((u: bigint, w: bigint): bigint => { while (w) [u, w] = [w, u % w]; return u; })(m, x.d); return (m * x.d) / g; }, 1n);
  const ints = a.map((x) => (x.n * l) / x.d);
  const a0 = ints[0] < 0n ? -ints[0] : ints[0], an = ints[ints.length - 1] < 0n ? -ints[ints.length - 1] : ints[ints.length - 1];
  if (a0 > CALCULUS_BUDGETS.maxRootBound || an > CALCULUS_BUDGETS.maxRootBound) throw new CalcResourceLimit('rational-root candidates beyond the enumeration bound');
  const divisors = (n: bigint): bigint[] => { const r: bigint[] = []; for (let k = 1n; k * k <= n; k++) { charge(1); if (n % k === 0n) { r.push(k); if (k * k !== n) r.push(n / k); } } return r; };
  const D0 = divisors(a0), Dn = divisors(an);
  if (D0.length * Dn.length * 2 > CALCULUS_BUDGETS.maxRootCandidates) throw new CalcResourceLimit('too many rational-root candidates');
  for (const pp of D0) for (const qq of Dn) for (const s of [1n, -1n]) {
    const z = bq(s * pp, qq);
    if (!roots.some((y) => bqCmp(y, z) === 0) && bqIsZero(pEval(a, z))) roots.push(z);
  }
  return roots;
}
/** Number of IRRATIONAL real roots of p strictly between a and b (Sturm's theorem on the square-free part with every rational root removed). */
function irrationalRootsBetween(p: Poly, a: BQ, b: BQ): number {
  let s = trim(p); if (isZeroP(s)) throw new Error('internal: zero polynomial');
  const g = pGcd(s, pDeriv(s)); if (deg(g) > 0) s = pDivMod(s, g)[0];
  for (const r of rationalRootsAll(s)) { if (bqIsZero(pEval(s, r))) s = divLinear(s, r); }
  if (deg(s) <= 0) return 0;
  const seq: Poly[] = [s, pDeriv(s)];
  while (!isZeroP(seq[seq.length - 1]) && deg(seq[seq.length - 1]) > 0) { const [, r] = pDivMod(seq[seq.length - 2], seq[seq.length - 1]); if (isZeroP(r)) break; seq.push(pNeg(r)); }
  const changes = (t: BQ) => { let n = 0, prev = 0; for (const q of seq) { const sg = bqSign(pEval(q, t)); if (sg === 0) continue; if (prev !== 0 && sg !== prev) n++; prev = sg; } return n; };
  return changes(a) - changes(b);
}
/** Cauchy bound: every real root lies strictly inside (−B, B). */
const rootBound = (p: Poly): BQ => { const lead = p[p.length - 1]; let m = BQ0; for (const c of p.slice(0, -1)) { const t = bqDiv(c, lead); const at = t.n < 0n ? bqNeg(t) : t; if (bqCmp(at, m) > 0) m = at; } return bqAdd(m, bq(2n)); };
/** Polynomials whose zeros are exactly the zeros of e's VALUE (on e's domain); throws Unsupported when that set is not finite-polynomial. */
function zeroPolys(e: Expr): Poly[] {
  const plain = (n: Expr): boolean => { switch (n.op) { case 'abs': case 'floor': return false; case 'const': case 'var': return true; case 'add': case 'sub': case 'mul': case 'div': return plain(n.left) && plain(n.right); case 'neg': return plain(n.arg); case 'pow': return plain(n.base); case 'given': return plain(n.value) && plain(n.requires); } };
  if (plain(e)) return [toRat(e).p];
  switch (e.op) {
    case 'abs': case 'neg': return zeroPolys(e.arg);
    case 'mul': return [...zeroPolys(e.left), ...zeroPolys(e.right)];
    case 'div': return zeroPolys(e.left);
    case 'pow': return e.exponent > 0 ? zeroPolys(e.base) : [];
    case 'given': return zeroPolys(e.value);
    default: throw new Unsupported('the zeros of this denominator cannot be listed exactly (it contains a greatest integer or a sum involving a modulus)');
  }
}
/** Restriction polynomials of e (the value of every denominator, at every depth, must be non-zero). */
function restrictionPolys(e: Expr): Poly[] {
  const out: Poly[] = [];
  const walk = (n: Expr): void => {
    switch (n.op) {
      case 'div': out.push(...zeroPolys(n.right)); walk(n.left); walk(n.right); break;
      case 'add': case 'sub': case 'mul': walk(n.left); walk(n.right); break;
      case 'neg': case 'abs': case 'floor': walk(n.arg); break;
      case 'pow': walk(n.base); break;
      case 'given': walk(n.value); walk(n.requires); break;
      default:
    }
  };
  walk(e); return out;
}
/**
 * The points of [from, to] where e is undefined, EXACTLY and COMPLETELY — or null when that cannot be established:
 * e is nowhere defined, a denominator's zeros cannot be listed (greatest integer, modulus inside a sum), an excluded
 * point is irrational (counted by Sturm's theorem; only rational points are supported), or a budget is reached.
 * c12.26 listed rational roots only and could not tell when one was missing.
 */
export function excludedPointsIn(e: Expr, from: Rational, to: Rational): Rational[] | null {
  const own = ownExpr(e); const a = bqFromRational(assertPoint(from)), b = bqFromRational(assertPoint(to));
  try {
    return budgeted(() => {
      const polys = restrictionPolys(own);
      if (polys.some(isZeroP)) return null;
      const out: Rational[] = [];
      for (const p of polys) {
        if (deg(p) <= 0) continue;
        const roots = rationalRootsAll(p);
        if (irrationalRootsBetween(p, a, b) > 0) return null; // an irrational exclusion inside the interval: not supported
        for (const z of roots) {
          if (bqCmp(z, a) < 0 || bqCmp(z, b) > 0) continue;
          const zr = bqToRational(z); if (!zr) return null;
          const val = evaluateExpr(own, zr);
          if (val.kind === 'UNDEFINED') { if (!out.some((y) => cmp(y, zr) === 0)) out.push(zr); } else if (val.kind !== 'EXACT_VALUE') return null;
        }
      }
      return out.sort(cmp);
    });
  } catch (err) { if (err instanceof Unsupported || err instanceof CalcResourceLimit) return null; throw err; }
}

// ============================================================================ domain-preserving simplification
export type CancelledForm = {
  /** the SAME function as the original, written with the common factor removed: a piecewise function with a gap at
   *  EVERY point the original excludes (not only at the cancelled point) */
  readonly restricted: PiecewiseFunction;
  /** the simplified rule as an expression; on its own it is a DIFFERENT function (defined on a larger set) */
  readonly simplifiedRule: Expr;
  /** the point whose factor (x − c) was cancelled */
  readonly cancelledAt: Rational;
  /** every real number the ORIGINAL excludes, exact and complete (c12.26 reported only the cancelled point) */
  readonly originalExclusions: readonly Rational[];
  readonly factorRemoved: number;
};
/**
 * Cancel (x − c) from numerator and denominator of a rational function. The result keeps the original domain: every
 * original exclusion stays a gap. Refused (UNSUPPORTED_TRANSFORMATION) when the complete domain cannot be preserved:
 * a modulus or greatest integer, a nowhere-defined expression, or an irrational exclusion. The bare simplified rule is
 * returned separately and is NOT the same function. No other simplification is performed.
 */
export function cancelCommonFactor(f: ExpressionFunction, c: Rational | number): CancelledForm {
  const g = ownFunction(f); const x = pt(c); const cb = bqFromRational(x);
  const refuse = (why: string): never => { throw new ExprError('UNSUPPORTED_TRANSFORMATION', why); };
  let r: Rat; let exclusions: BQ[];
  try {
    ({ r, exclusions } = budgeted(() => {
      const rr = toRat(g.expr);
      if (nowhere(rr)) refuse('the expression is nowhere defined: there is no function to rewrite');
      const ex: BQ[] = [];
      for (const z of rr.z) {
        if (deg(z) <= 0) continue;
        const B = rootBound(z);
        if (irrationalRootsBetween(z, bqNeg(B), B) > 0) refuse('an excluded point is irrational: the complete domain cannot be kept exactly');
        for (const root of rationalRootsAll(z)) if (!ex.some((y) => bqCmp(y, root) === 0)) ex.push(root);
      }
      return { r: rr, exclusions: ex.sort(bqCmp) };
    }));
  } catch (err) {
    if (err instanceof Unsupported) refuse('a modulus or greatest integer cannot be cancelled exactly');
    if (err instanceof CalcResourceLimit) throw new ExprError('RESOURCE_LIMIT', err.message);
    throw err;
  }
  const [m, p1] = budgeted(() => strip(r.p, cb)), [n, q1] = budgeted(() => strip(r.q, cb));
  const k = Math.min(m, n);
  if (k === 0) throw new ExprError('MALFORMED_EXPRESSION', 'there is no common factor (x − c) to cancel');
  let P = p1, Q = q1;
  budgeted(() => { for (let i = 0; i < m - k; i++) P = pMul(P, [bqNeg(cb), BQ1]); for (let i = 0; i < n - k; i++) Q = pMul(Q, [bqNeg(cb), BQ1]); });
  const rat = (a: BQ): Rational => { const t = bqToRational(a); if (!t) throw new ExprError('RESOURCE_LIMIT', 'a coefficient of the cancelled form does not fit the stored format'); return t; };
  const polyExpr = (a: Poly): Expr => {
    let e: Expr | null = null;
    for (let i = a.length - 1; i >= 0; i--) {
      if (bqIsZero(a[i])) continue;
      const negc = a[i].n < 0n; const mag = rat(negc ? bqNeg(a[i]) : a[i]);
      const xp: Expr = i === 1 ? v(g.variable) : fr({ op: 'pow' as const, base: v(g.variable), exponent: i });
      const term: Expr = i === 0 ? cst(mag) : (mag.num === 1 && mag.den === 1 ? xp : fr({ op: 'mul' as const, left: cst(mag), right: xp }));
      e = e === null ? (negc ? neg(term) : term) : fr({ op: negc ? 'sub' as const : 'add' as const, left: e, right: term });
    }
    return e ?? num(0);
  };
  const lead = (a: Poly) => (a.length === 1 ? a[0] : null);
  const simplifiedRule = lead(Q) && lead(Q)!.n === 1n && lead(Q)!.d === 1n ? polyExpr(P) : div(polyExpr(P), polyExpr(Q));
  validateExpr(simplifiedRule, g.variable);
  const ex = exclusions.map(rat);
  if (ex.length + 1 > CALCULUS_BUDGETS.maxPieces) throw new ExprError('RESOURCE_LIMIT', 'too many excluded points to write as pieces');
  const pieces: Array<[Condition, Expr]> = [];
  pieces.push([below(ex[0], false), simplifiedRule]);
  for (let i = 0; i + 1 < ex.length; i++) pieces.push([between(ex[i], ex[i + 1], false, false), simplifiedRule]);
  pieces.push([above(ex[ex.length - 1], false), simplifiedRule]);
  return fr({ restricted: piecewise(pieces, g.variable), simplifiedRule: ownExpr(simplifiedRule, g.variable), cancelledAt: x, originalExclusions: fr(ex), factorRemoved: k });
}
// ============================================================================ Option A kernel (c12.28, checkpoint 136)
// EXACT ALGEBRAIC IDENTITY CHECKING of an authored derivative claim, for the fragment WITHOUT |·| and [·] only.
// It never produces a derivative expression for anyone to read: it compares a CLAIM with the target in normal form
// and reports a verdict, the two domains and their exact relation. It never calls side resolution (`resolve`): the
// scope argument for the H05 equivalent mutant (qa-results/c12_28-batch2/H05_INVESTIGATION.json) depends on that.
//
// Why the fragment is decidable here: for an expression e without |·| and [·], toRat(e) = {p, q, z} with every factor
// of q among the restriction polynomials z, so on Dom e = {x : every z(x) ≠ 0} — an open set (ℝ minus finitely many
// points, or empty) — e equals the rational function p/q. A rational function is differentiable at every point of an
// open set on which its denominator is non-zero, with derivative (p′q − pq′)/q². So for this fragment the domain of
// differentiability IS the domain, and "claim = derivative on the domain" is a polynomial identity plus a comparison
// of two finite zero sets. Zero sets are compared WITHOUT listing roots (square-free parts, gcd and Sturm counts), so
// irrational exclusions are handled; they are listed only where they are rational.

/** distinct real zeros of a non-zero polynomial: rational ones listed, irrational ones counted */
function realZeros(p: Poly): { rational: BQ[]; irrational: number } {
  if (isZeroP(p)) throw new Error('internal: zeros of the zero polynomial');
  if (deg(p) <= 0) return { rational: [], irrational: 0 };
  const s = squareFree(p); const B = rootBound(s);
  return { rational: rationalRootsAll(s), irrational: irrationalRootsBetween(s, bqNeg(B), B) };
}
function squareFree(p: Poly): Poly { const g = pGcd(p, pDeriv(p)); return monic(deg(g) > 0 ? pDivMod(p, g)[0] : p); }
/** a square-free polynomial whose REAL zeros are the union of the real zeros of the given non-zero polynomials */
function zeroUnion(polys: Poly[]): Poly {
  let acc: Poly = P1;
  for (const p of polys) { if (deg(p) <= 0) continue; const s = squareFree(p); const g = pGcd(acc, s); acc = monic(pMul(acc, pDivMod(s, g)[0])); }
  return acc;
}
const zeroCount = (p: Poly) => { const z = realZeros(p); return z.rational.length + z.irrational; };
/** real zeros of the square-free a that are NOT zeros of b, as a square-free polynomial */
const zerosMinus = (a: Poly, b: Poly): Poly => pDivMod(a, pGcd(a, b))[0];

export type ExclusionSet = { readonly rational: readonly Rational[]; readonly irrationalCount: number };
export type DomainRelation = 'EQUAL' | 'CLAIM_DEFINED_ON_MORE' | 'CLAIM_DEFINED_ON_LESS' | 'DIFFERENT';
export type ClaimIdentity =
  | { readonly kind: 'IDENTITY_HOLDS';
      /** where the target (the derivative, or the parametric quotient) is NOT defined: its excluded points */
      readonly targetExclusions: ExclusionSet;
      /** where the claim, after its stated exclusions, is not defined */
      readonly claimExclusions: ExclusionSet;
      readonly domainRelation: DomainRelation;
      /** points where the claim gives a value but the target does not exist */
      readonly claimDefinedOutsideTarget: ExclusionSet;
      /** points where the target exists but the claim gives no value */
      readonly claimUndefinedInsideTarget: ExclusionSet }
  | { readonly kind: 'IDENTITY_FAILS'; readonly witness: Rational | null }
  | { readonly kind: 'TARGET_NOWHERE_DEFINED' }
  | { readonly kind: 'CLAIM_NOWHERE_DEFINED' }
  | { readonly kind: 'UNSUPPORTED'; readonly code: UnsupportedCode; readonly reason: string };

const exclusionSet = (p: Poly): ExclusionSet => {
  const z = realZeros(p);
  const rat = z.rational.map((r) => { const t = bqToRational(r); if (!t) throw new CalcResourceLimit('an excluded point does not fit the stored format'); return t; }).sort(cmp);
  return fr({ rational: fr(rat), irrationalCount: z.irrational });
};
/**
 * Shared identity check: target T = A/B, defined exactly where every polynomial of zT is non-zero (every factor of B is
 * among them); claim given as an expression (normal form pc/qc with restrictions zc) minus explicitly stated points.
 */
function identityAgainst(A: Poly, B: Poly, zT: Poly[], claim: Expr, stated: readonly Rational[]): ClaimIdentity {
  if (zT.some(isZeroP)) return fr({ kind: 'TARGET_NOWHERE_DEFINED' as const });
  const c = toRat(claim);
  if (nowhere(c)) return fr({ kind: 'CLAIM_NOWHERE_DEFINED' as const });
  const statedPolys: Poly[] = stated.map((s) => [bqNeg(bqFromRational(s)), BQ1]);
  const T = zeroUnion(zT), C = zeroUnion([...c.z, ...statedPolys]);
  const diff = pAdd(pMul(c.p, B), pNeg(pMul(A, c.q)));
  if (!isZeroP(diff)) {
    // a concrete point where both are defined and they differ (the difference is a non-zero polynomial: such a point exists)
    let witness: Rational | null = null;
    for (let k = 0; k < 2000 && !witness; k++) {
      const t = bq(BigInt(k % 2 === 0 ? k / 2 : -(k + 1) / 2), k > 600 ? 7n : 1n);
      if (bqIsZero(pEval(T, t)) || bqIsZero(pEval(C, t)) || bqIsZero(pEval(diff, t))) continue;
      witness = bqToRational(t);
    }
    return fr({ kind: 'IDENTITY_FAILS' as const, witness });
  }
  const outside = zerosMinus(T, C), inside = zerosMinus(C, T); // zeros of T not of C: claim defined where target is not
  const nOut = zeroCount(outside), nIn = zeroCount(inside);
  const rel: DomainRelation = nOut === 0 && nIn === 0 ? 'EQUAL' : nOut > 0 && nIn === 0 ? 'CLAIM_DEFINED_ON_MORE' : nOut === 0 ? 'CLAIM_DEFINED_ON_LESS' : 'DIFFERENT';
  return fr({ kind: 'IDENTITY_HOLDS' as const, targetExclusions: exclusionSet(T), claimExclusions: exclusionSet(C), domainRelation: rel,
    claimDefinedOutsideTarget: exclusionSet(outside), claimUndefinedInsideTarget: exclusionSet(inside) });
}
function kernel(run: () => ClaimIdentity): ClaimIdentity {
  try { return budgeted(run); } catch (err) {
    if (err instanceof Unsupported) return fr({ kind: 'UNSUPPORTED' as const, code: 'UNSUPPORTED_FORM' as const, reason: 'a modulus or greatest integer: the derivative is not one rational function on the domain, so no global identity is checked' });
    if (err instanceof CalcResourceLimit) return fr({ kind: 'UNSUPPORTED' as const, code: 'RESOURCE_LIMIT' as const, reason: err.message });
    throw err;
  }
}
const ownStated = (stated: unknown): Rational[] => {
  if (!Array.isArray(stated)) throw new ExprError('MALFORMED_POINT', 'stated exclusions must be an array of exact points');
  const out: Rational[] = []; for (let i = 0; i < stated.length; i++) { if (!(i in stated)) throw new ExprError('MALFORMED_POINT', 'stated exclusions must not have holes'); out.push(assertPoint(stated[i] as Rational)); }
  return out;
};
/**
 * Is `claim` the derivative of f on f's domain? EXACT for f and claim without |·| and [·]; otherwise UNSUPPORTED (use
 * pointwise checking). `statedExclusions` are points the authored text explicitly excludes from the claim
 * ("for x ≠ 1"). The derivative's domain for this fragment is f's domain (see the kernel note above).
 */
export function derivativeIdentity(f: ExpressionFunction, claim: Expr, statedExclusions: readonly Rational[] = []): ClaimIdentity {
  const g = ownFunction(f); const cl = ownExpr(claim, g.variable); const st = ownStated(statedExclusions);
  return kernel(() => {
    const r = toRat(g.expr);
    const A = pAdd(pMul(pDeriv(r.p), r.q), pNeg(pMul(r.p, pDeriv(r.q)))), B = pMul(r.q, r.q);
    return identityAgainst(A, B, r.z, cl, st);
  });
}
/**
 * Is `claim(t)` equal to (dy/dt)/(dx/dt) wherever that quotient is available — t in the domains of x and y, and
 * dx/dt ≠ 0? EXACT for x, y and claim without |·| and [·]. "Available" is a statement about the FORMULA: where
 * dx/dt = 0 the quotient is unavailable, which does not by itself mean the curve has no slope (see derivativeChecker).
 */
export function parametricQuotientIdentity(x: ExpressionFunction, y: ExpressionFunction, claim: Expr, statedExclusions: readonly Rational[] = []): ClaimIdentity {
  const gx = ownFunction(x), gy = ownFunction(y);
  if (gx.variable !== gy.variable) throw new ExprError('UNBOUND_VARIABLE', 'x and y must use the same parameter');
  const cl = ownExpr(claim, gx.variable); const st = ownStated(statedExclusions);
  return kernel(() => {
    const rx = toRat(gx.expr), ry = toRat(gy.expr);
    const N = pAdd(pMul(pDeriv(rx.p), rx.q), pNeg(pMul(rx.p, pDeriv(rx.q)))); // dx/dt = N/qx² on the domain
    if (isZeroP(N)) return fr({ kind: 'TARGET_NOWHERE_DEFINED' as const });     // x is constant: the quotient is never available
    const Ny = pAdd(pMul(pDeriv(ry.p), ry.q), pNeg(pMul(ry.p, pDeriv(ry.q))));
    return identityAgainst(pMul(Ny, pMul(rx.q, rx.q)), pMul(pMul(ry.q, ry.q), N), [...rx.z, ...ry.z, N], cl, st);
  });
}

/** Used by graph support: whether an expression's natural domain is empty (an identically zero restriction). */
export function isNowhereDefined(e: Expr): boolean | null {
  const own = ownExpr(e);
  try { return budgeted(() => restrictionPolys(own).some(isZeroP)); } catch (err) { if (err instanceof Unsupported || err instanceof CalcResourceLimit) return null; throw err; }
}
export { rSub, rAdd, rMul, rDiv, ZERO, ONE, bitLen };
