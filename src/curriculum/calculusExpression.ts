/**
 * v0.84.0-c12.26 (checkpoint 134) — THE MINIMUM TYPED EXPRESSION CORE for the calculus pilot (C12-CTY-01 … C12-CTY-03).
 * v0.84.0-c12.27 (checkpoint 135) — HARDENED (OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING, policy C12-Q19).
 *
 * Authorized by OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT (policy C12-Q18). Architecture:
 * HYBRID_TYPED_EXPRESSION_CORE_AND_DOMAIN_SPECIFIC_SEMANTIC_MODELS — this file only REPRESENTS, VALIDATES, EVALUATES
 * exactly, evaluates approximately (for drawing) and FORMATS. Limit, continuity and derivative reasoning live in the
 * domain model `continuity.ts`. Being representable here says nothing about whether an expression can be simplified,
 * have its limit found, or be differentiated.
 *
 * SUPPORTED NODES: exact rational constants; ONE bound variable; + − × ÷; unary minus; non-negative integer powers
 * (≤ 12); modulus |e|; greatest integer [e]; and (c12.27) `given` — a value that exists only where a REQUIRED
 * expression is defined (see DOMAIN below). No roots, trigonometric, exponential or logarithmic nodes.
 *
 * DOMAIN (c12.27). The natural domain of an expression is the set of x at which EVERY subexpression is defined:
 * evaluation is STRICT (both operands of every operator are evaluated, a factor 0 does not skip the other factor, a
 * power evaluates its base even for exponent 0). Composition g ∘ f substitutes f into g; when g never mentions its
 * variable (a constant outer function) substitution would drop f, so compose() records f as the requirement of a
 * `given` node: Dom(g ∘ f) = {x ∈ Dom f : f(x) ∈ Dom g} is then carried by the structure itself, not by the accident
 * that f's expression still appears. Transformations in continuity.ts carry every requirement as an explicit
 * restriction list (they never rely on the transformed expression alone).
 *   Conventions: a power is defined where its base is (so (1/x)⁰ is undefined at 0); 0⁰ is taken as 1 (the polynomial
 *   convention — a convention, never used to extend a domain); |e| and [e] are defined where e is.
 *
 * OWNERSHIP (c12.27). The builders (num, v, add, …) are construction helpers: they do not validate and do not own
 * their children. The VALIDATION BOUNDARIES are fn(), compose(), combine() and every exported function that receives
 * an expression (evaluateExpr, approximateExpr, formatExpr, assertFunction, asRealFunctionContract, floorRational): each
 * validates at run time (TypeScript types are not trusted) and works on a deep, frozen SNAPSHOT it owns, so a caller
 * mutating its own objects afterwards cannot change a validated function, its domain or a value. Caller objects are
 * never frozen as a side effect.
 *
 * EXACTNESS. Intermediate arithmetic is exact BigInt fractions (bounded by CALCULUS_BUDGETS.maxBits); only a FINAL
 * value is converted to the shared exact Rational. A final value that does not fit the Rational format is
 * REPRESENTATION_LIMIT; an intermediate that exceeds the bit budget is RESOURCE_LIMIT; neither is "undefined", and
 * nothing is rounded. Floating point appears only in `approximateExpr`, which is for drawing and never evidence.
 */
import { type Rational, exact, rNeg, toExact, formatExactMath, ZERO, ONE } from './exactRational';
import { isMarkedApproximate } from './exactProvenance';
import type { RealFunctionContract } from './relationsFunctions';

export type Expr =
  | { readonly op: 'const'; readonly value: Rational }
  | { readonly op: 'var'; readonly name: string }
  | { readonly op: 'add' | 'sub' | 'mul' | 'div'; readonly left: Expr; readonly right: Expr }
  | { readonly op: 'neg' | 'abs' | 'floor'; readonly arg: Expr }
  | { readonly op: 'pow'; readonly base: Expr; readonly exponent: number }
  /** c12.27: `value`, defined only where `requires` is also defined (the domain requirement of a composition) */
  | { readonly op: 'given'; readonly value: Expr; readonly requires: Expr };

export type ExpressionFunction = { readonly kind: 'expression_function'; readonly variable: string; readonly expr: Expr };

export type ExprErrorCode =
  | 'MALFORMED_EXPRESSION' | 'UNKNOWN_OPERATOR' | 'MISSING_OPERAND' | 'CYCLIC_EXPRESSION' | 'UNBOUND_VARIABLE'
  | 'MALFORMED_VARIABLE' | 'INVALID_EXPONENT' | 'NON_EXACT_CONSTANT' | 'APPROXIMATE_CONSTANT'
  | 'RESOURCE_LIMIT'          // an implementation limit (depth / size / work), not mathematical invalidity
  | 'MALFORMED_POINT' | 'MALFORMED_PIECEWISE' | 'PIECEWISE_OVERLAP'
  | 'UNSUPPORTED_TRANSFORMATION'; // c12.27: a transformation that cannot preserve the complete domain is refused
export class ExprError extends Error {
  readonly code: ExprErrorCode;
  constructor(code: ExprErrorCode, message: string) { super(message); this.code = code; this.name = 'ExprError'; }
}

export const EXPR_LIMITS = Object.freeze({ maxDepth: 24, maxNodes: 200, maxExponent: 12 });
/**
 * c12.27: computational budgets for the algorithms that act on validated expressions (an expression can be small as a
 * tree yet enormous once expanded: (((x¹²)¹²)¹²)¹² has degree 20,736). Work that would exceed a budget is refused
 * BEFORE allocation, with a RESOURCE_LIMIT result — a limit of this implementation, not a mathematical verdict.
 */
export const CALCULUS_BUDGETS = Object.freeze({
  /** bit length of any exact numerator or denominator during evaluation or polynomial algebra */
  maxBits: 4096,
  /** degree of any polynomial built by rational conversion */
  maxDegree: 96,
  /** coefficient multiplications in one public operation (a limit, an exclusion search, a cancellation) */
  maxPolyOps: 2_000_000,
  /** rational-root candidates p/q tried in one root search */
  maxRootCandidates: 20_000,
  /** largest |constant| or |leading| integer coefficient whose divisors are enumerated */
  maxRootBound: 1_000_000_000n,
  /** pieces of one piecewise function */
  maxPieces: 64,
});
const VARIABLE = /^[a-z]$/;
const OPS = new Set(['const', 'var', 'add', 'sub', 'mul', 'div', 'neg', 'abs', 'floor', 'pow', 'given']);

// ---------------------------------------------------------------------------- exact BigInt fractions (internal)
/** An exact fraction with BigInt parts, reduced, denominator > 0. Internal to the calculus model (also used by continuity.ts). */
export type BQ = { readonly n: bigint; readonly d: bigint };
/** Thrown when exact work would exceed CALCULUS_BUDGETS (mapped to RESOURCE_LIMIT results, never "undefined"). */
export class CalcResourceLimit extends Error { constructor(m: string) { super(m); this.name = 'CalcResourceLimit'; } }
const babs = (a: bigint) => (a < 0n ? -a : a);
export const bitLen = (a: bigint): number => (a === 0n ? 0 : babs(a).toString(2).length);
const bgcd = (a: bigint, b: bigint): bigint => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };
export function bq(n: bigint, d: bigint = 1n): BQ {
  if (d === 0n) throw new Error('internal: zero denominator in an exact fraction');
  if (d < 0n) { n = -n; d = -d; }
  const g = bgcd(n, d) || 1n; n /= g; d /= g;
  if (bitLen(n) > CALCULUS_BUDGETS.maxBits || bitLen(d) > CALCULUS_BUDGETS.maxBits) throw new CalcResourceLimit(`an exact intermediate exceeds ${CALCULUS_BUDGETS.maxBits} bits`);
  return { n, d };
}
export const BQ0 = bq(0n), BQ1 = bq(1n);
export const bqAdd = (a: BQ, b: BQ) => bq(a.n * b.d + b.n * a.d, a.d * b.d);
export const bqSub = (a: BQ, b: BQ) => bq(a.n * b.d - b.n * a.d, a.d * b.d);
export const bqMul = (a: BQ, b: BQ) => bq(a.n * b.n, a.d * b.d);
export const bqDiv = (a: BQ, b: BQ) => { if (b.n === 0n) throw new Error('internal: exact division by zero'); return bq(a.n * b.d, a.d * b.n); };
export const bqNeg = (a: BQ): BQ => ({ n: -a.n, d: a.d });
export const bqSign = (a: BQ): -1 | 0 | 1 => (a.n > 0n ? 1 : a.n < 0n ? -1 : 0);
export const bqCmp = (a: BQ, b: BQ): number => bqSign(bqSub(a, b));
export const bqIsZero = (a: BQ) => a.n === 0n;
export const bqFromRational = (r: Rational): BQ => bq(BigInt(r.num), BigInt(r.den));
/** ⌊a⌋ exactly (toward −∞, not toward zero) */
export const bqFloor = (a: BQ): BQ => { let q = a.n / a.d; if (a.n % a.d !== 0n && a.n < 0n) q -= 1n; return bq(q); };
const SAFE = BigInt(Number.MAX_SAFE_INTEGER);
/** The shared Rational if the FINAL value fits it; null otherwise (a representation limit, not a mathematical fact). */
export const bqToRational = (a: BQ): Rational | null => (babs(a.n) > SAFE || a.d > SAFE ? null : exact(Number(a.n), Number(a.d)));

// ---------------------------------------------------------------------------- validation and ownership
const OWNED = new WeakSet<object>(); // roots of snapshots made by this module (validated, deep-frozen)
const fr = <T extends object>(x: T): T => Object.freeze(x);

/** Full structural validation: operators, operands, variable binding, constants, exponents, cycles, depth and size. */
export function validateExpr(e: unknown, variable: string): asserts e is Expr {
  if (typeof variable !== 'string' || !VARIABLE.test(variable)) throw new ExprError('MALFORMED_VARIABLE', 'the bound variable must be one lower-case letter');
  let nodes = 0;
  const onPath = new Set<object>();
  const walk = (n: unknown, depth: number): void => {
    if (typeof n !== 'object' || n === null) throw new ExprError('MISSING_OPERAND', 'an operand is missing or is not an expression');
    if (onPath.has(n)) throw new ExprError('CYCLIC_EXPRESSION', 'the expression refers to itself');
    if (depth > EXPR_LIMITS.maxDepth) throw new ExprError('RESOURCE_LIMIT', `deeper than ${EXPR_LIMITS.maxDepth} levels (an implementation limit, not a mathematical one)`);
    if (++nodes > EXPR_LIMITS.maxNodes) throw new ExprError('RESOURCE_LIMIT', `more than ${EXPR_LIMITS.maxNodes} nodes (an implementation limit, not a mathematical one)`);
    const o = n as Record<string, unknown>;
    if (typeof o.op !== 'string' || !OPS.has(o.op)) throw new ExprError('UNKNOWN_OPERATOR', `unknown operator ${String(o.op)}`);
    onPath.add(n);
    switch (o.op) {
      case 'const': {
        if (isMarkedApproximate(o.value)) throw new ExprError('APPROXIMATE_CONSTANT', 'a constant recorded as approximate is not exact');
        let r: Rational;
        try { r = toExact(o.value); } catch { throw new ExprError('NON_EXACT_CONSTANT', 'a constant must be an exact normalized rational'); }
        const v = o.value as Rational; if (r.num !== v.num || r.den !== v.den) throw new ExprError('NON_EXACT_CONSTANT', 'a constant must be normalized');
        break;
      }
      case 'var':
        if (typeof o.name !== 'string' || !VARIABLE.test(o.name)) throw new ExprError('MALFORMED_VARIABLE', 'a variable node needs a one-letter name');
        if (o.name !== variable) throw new ExprError('UNBOUND_VARIABLE', `${o.name} is not the bound variable ${variable}`);
        break;
      case 'add': case 'sub': case 'mul': case 'div': walk(o.left, depth + 1); walk(o.right, depth + 1); break;
      case 'neg': case 'abs': case 'floor': walk(o.arg, depth + 1); break;
      case 'pow':
        if (typeof o.exponent !== 'number' || !Number.isInteger(o.exponent) || o.exponent < 0 || o.exponent > EXPR_LIMITS.maxExponent) {
          throw new ExprError('INVALID_EXPONENT', `exponents are whole numbers from 0 to ${EXPR_LIMITS.maxExponent}`);
        }
        walk(o.base, depth + 1); break;
      case 'given': walk(o.value, depth + 1); walk(o.requires, depth + 1); break;
    }
    onPath.delete(n);
  };
  walk(e, 0);
}
/** A deep, frozen copy of a VALIDATED expression (fresh nodes and fresh Rationals; caller objects are untouched). */
function snapshot(e: Expr): Expr {
  const s = (n: Expr): Expr => {
    switch (n.op) {
      case 'const': return fr({ op: 'const' as const, value: exact(n.value.num, n.value.den) });
      case 'var': return fr({ op: 'var' as const, name: n.name });
      case 'add': case 'sub': case 'mul': case 'div': return fr({ op: n.op, left: s(n.left), right: s(n.right) });
      case 'neg': case 'abs': case 'floor': return fr({ op: n.op, arg: s(n.arg) });
      case 'pow': return fr({ op: 'pow' as const, base: s(n.base), exponent: n.exponent });
      case 'given': return fr({ op: 'given' as const, value: s(n.value), requires: s(n.requires) });
    }
  };
  return s(e);
}
/** The one variable an expression uses (or 'x' when it uses none); used to validate expressions given without a function. */
function variableOf(e: unknown): string {
  const seen = new Set<object>();
  const find = (n: unknown): string | null => {
    if (typeof n !== 'object' || n === null || seen.has(n)) return null; seen.add(n);
    const o = n as Record<string, unknown>;
    if (o.op === 'var') return typeof o.name === 'string' ? o.name : null;
    for (const k of ['left', 'right', 'arg', 'base', 'value', 'requires']) { const r = find(o[k]); if (r) return r; }
    return null;
  };
  return find(e) ?? 'x';
}
/**
 * The validated, owned snapshot of an expression: returned as is when this module already owns it, otherwise
 * validated at run time and copied. Every exported operation goes through this (or through ownFunction).
 */
export function ownExpr(e: unknown, variable?: string): Expr {
  if (typeof e === 'object' && e !== null && OWNED.has(e)) {
    if (variable !== undefined) validateExpr(e, variable); // an owned tree may still be bound to another variable
    return e as Expr;
  }
  validateExpr(e, variable ?? variableOf(e));
  const s = snapshot(e); OWNED.add(s); return s;
}

// ---------------------------------------------------------------------------- builders (construction helpers)
// Builders do not validate and do not take ownership: fn() and the other boundaries validate and snapshot.
export const num = (n: number, d = 1): Expr => fr({ op: 'const' as const, value: exact(n, d) });
export const cst = (r: Rational): Expr => fr({ op: 'const' as const, value: toExact(r) });
export const v = (name = 'x'): Expr => fr({ op: 'var' as const, name });
export const add = (a: Expr, b: Expr): Expr => fr({ op: 'add' as const, left: a, right: b });
export const sub = (a: Expr, b: Expr): Expr => fr({ op: 'sub' as const, left: a, right: b });
export const mul = (a: Expr, b: Expr): Expr => fr({ op: 'mul' as const, left: a, right: b });
export const div = (a: Expr, b: Expr): Expr => fr({ op: 'div' as const, left: a, right: b });
export const neg = (a: Expr): Expr => fr({ op: 'neg' as const, arg: a });
export const abs = (a: Expr): Expr => fr({ op: 'abs' as const, arg: a });
export const floor = (a: Expr): Expr => fr({ op: 'floor' as const, arg: a });
export const pow = (a: Expr, n: number): Expr => fr({ op: 'pow' as const, base: a, exponent: n });
/** c12.27: `value`, defined only where `requires` is defined too. */
export const given = (value: Expr, requires: Expr): Expr => fr({ op: 'given' as const, value, requires });

/** A function of one explicitly bound variable: validated at run time and held as an owned, frozen snapshot. */
export function fn(expr: Expr, variable = 'x'): ExpressionFunction {
  validateExpr(expr, variable);
  const f = fr({ kind: 'expression_function' as const, variable, expr: ownExpr(expr, variable) });
  OWNED.add(f); return f;
}
/** Validate a function object at run time (throws a typed ExprError otherwise). */
export function assertFunction(f: unknown): asserts f is ExpressionFunction { ownFunction(f); }
/** The owned snapshot of a function: itself when made by fn(), otherwise validated and copied. */
export function ownFunction(f: unknown): ExpressionFunction {
  if (typeof f === 'object' && f !== null && OWNED.has(f)) return f as ExpressionFunction;
  if (typeof f !== 'object' || f === null || (f as { kind?: unknown }).kind !== 'expression_function') throw new ExprError('MALFORMED_EXPRESSION', 'not an expression function');
  const o = f as { variable?: unknown; expr?: unknown };
  if (typeof o.variable !== 'string') throw new ExprError('MALFORMED_VARIABLE', 'a function needs its bound variable');
  return fn(o.expr as Expr, o.variable);
}
const mentions = (e: Expr, name: string): boolean => {
  switch (e.op) {
    case 'const': return false;
    case 'var': return e.name === name;
    case 'add': case 'sub': case 'mul': case 'div': return mentions(e.left, name) || mentions(e.right, name);
    case 'neg': case 'abs': case 'floor': return mentions(e.arg, name);
    case 'pow': return mentions(e.base, name);
    case 'given': return mentions(e.value, name) || mentions(e.requires, name);
  }
};

/**
 * Composition g ∘ f (outer g, inner f): x ↦ g(f(x)). Every variable of g is replaced by f's expression, and the
 * domain {x ∈ Dom f : f(x) ∈ Dom g} is kept STRUCTURALLY:
 *  - when g mentions its variable, every occurrence carries f, and strict evaluation requires f to be defined;
 *  - when g does not (a constant outer function), the result is `given(g, f)`: still undefined wherever f is.
 * c12.26 returned a bare constant here (5 ∘ 1/x was defined at 0): defect D135-01, corrected.
 */
export function compose(outer: ExpressionFunction, inner: ExpressionFunction): ExpressionFunction {
  const g = ownFunction(outer), f = ownFunction(inner);
  const sub_ = (e: Expr): Expr => {
    switch (e.op) {
      case 'const': return e;
      case 'var': return f.expr;
      case 'add': case 'sub': case 'mul': case 'div': return fr({ op: e.op, left: sub_(e.left), right: sub_(e.right) });
      case 'neg': case 'abs': case 'floor': return fr({ op: e.op, arg: sub_(e.arg) });
      case 'pow': return fr({ op: 'pow' as const, base: sub_(e.base), exponent: e.exponent });
      case 'given': return fr({ op: 'given' as const, value: sub_(e.value), requires: sub_(e.requires) });
    }
  };
  const body = sub_(g.expr);
  return fn(mentions(g.expr, g.variable) ? body : given(body, f.expr), f.variable);
}
/** f ⊕ g for two functions of the same variable (the algebra of functions). The domain is Dom f ∩ Dom g (strict evaluation). */
export function combine(f: ExpressionFunction, op: 'add' | 'sub' | 'mul' | 'div', g: ExpressionFunction): ExpressionFunction {
  const a = ownFunction(f), b = ownFunction(g);
  if (a.variable !== b.variable) throw new ExprError('UNBOUND_VARIABLE', 'both functions must use the same variable');
  if (op !== 'add' && op !== 'sub' && op !== 'mul' && op !== 'div') throw new ExprError('UNKNOWN_OPERATOR', `unknown operator ${String(op)}`);
  return fn(fr({ op, left: a.expr, right: b.expr }), a.variable);
}

// ---------------------------------------------------------------------------- exact evaluation
export type ExactValue =
  | { readonly kind: 'EXACT_VALUE'; readonly value: Rational }
  | { readonly kind: 'UNDEFINED'; readonly reason: 'DIVISION_BY_ZERO' | 'NOT_IN_ANY_PIECE' }
  /** the exact FINAL value does not fit the shared Rational format (not a mathematical verdict) */
  | { readonly kind: 'REPRESENTATION_LIMIT' }
  /** c12.27: exact intermediate work exceeded CALCULUS_BUDGETS (not a mathematical verdict) */
  | { readonly kind: 'RESOURCE_LIMIT'; readonly reason: string };

/** ⌊r⌋ for an exact rational, in BigInt (toward −∞: ⌊−1/2⌋ = −1). Validated at run time. */
export function floorRational(r: Rational): Rational {
  let x: Rational;
  try { x = toExact(r); } catch { throw new ExprError('NON_EXACT_CONSTANT', 'floorRational needs an exact normalized rational'); }
  if (isMarkedApproximate(r)) throw new ExprError('APPROXIMATE_CONSTANT', 'an approximate number is not exact');
  return bqToRational(bqFloor(bqFromRational(x)))!;
}
const DIV0 = Symbol('div0');
/** Strict exact evaluation in BigInt fractions: every subexpression is evaluated (no short-circuit). */
function ev(e: Expr, x: BQ): BQ {
  switch (e.op) {
    case 'const': return bqFromRational(e.value);
    case 'var': return x;
    case 'add': return bqAdd(ev(e.left, x), ev(e.right, x));
    case 'sub': return bqSub(ev(e.left, x), ev(e.right, x));
    case 'mul': return bqMul(ev(e.left, x), ev(e.right, x));
    case 'div': { const n = ev(e.left, x); const d = ev(e.right, x); if (bqIsZero(d)) throw DIV0; return bqDiv(n, d); }
    case 'neg': return bqNeg(ev(e.arg, x));
    case 'abs': { const a = ev(e.arg, x); return a.n < 0n ? bqNeg(a) : a; }
    case 'floor': return bqFloor(ev(e.arg, x));
    case 'pow': {
      const b = ev(e.base, x); // evaluated even for exponent 0: a power is defined only where its base is
      if (bitLen(b.n) * e.exponent > CALCULUS_BUDGETS.maxBits || bitLen(b.d) * e.exponent > CALCULUS_BUDGETS.maxBits) throw new CalcResourceLimit('a power would exceed the exact size budget');
      let r = BQ1; for (let k = 0; k < e.exponent; k++) r = bqMul(r, b); return r;
    }
    case 'given': ev(e.requires, x); return ev(e.value, x);
  }
}
/** Exact value as a BigInt fraction (internal; throws the DIV0 marker or CalcResourceLimit). */
export function evaluateExactInternal(e: Expr, x: BQ): BQ { return ev(e, x); }
export const isDivisionByZero = (err: unknown) => err === DIV0;
/** The exact value at a rational point: EXACT_VALUE, UNDEFINED (a zero denominator), REPRESENTATION_LIMIT or RESOURCE_LIMIT. */
export function evaluateExpr(e: Expr, x: Rational): ExactValue {
  const own = ownExpr(e); const at = bqFromRational(assertPoint(x));
  try {
    const r = bqToRational(ev(own, at));
    return r ? fr({ kind: 'EXACT_VALUE' as const, value: r }) : fr({ kind: 'REPRESENTATION_LIMIT' as const });
  } catch (err) {
    if (err === DIV0) return fr({ kind: 'UNDEFINED' as const, reason: 'DIVISION_BY_ZERO' as const });
    if (err instanceof CalcResourceLimit) return fr({ kind: 'RESOURCE_LIMIT' as const, reason: err.message });
    throw err;
  }
}
export function assertPoint(c: unknown): Rational {
  if (isMarkedApproximate(c)) throw new ExprError('MALFORMED_POINT', 'an approximate number is not an exact point');
  try { return toExact(c); } catch { throw new ExprError('MALFORMED_POINT', 'the point must be an exact rational'); }
}

// ---------------------------------------------------------------------------- approximate evaluation (drawing only)
/** A FLOAT value for drawing a graph or showing an observation table. Never evidence for a limit or a verdict. */
export function approximateExpr(e: Expr, x: number): number | null {
  const own = ownExpr(e);
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new ExprError('MALFORMED_POINT', 'a drawing coordinate must be a finite number');
  const go = (n: Expr): number => {
    switch (n.op) {
      case 'const': return n.value.num / n.value.den;
      case 'var': return x;
      case 'add': return go(n.left) + go(n.right);
      case 'sub': return go(n.left) - go(n.right);
      case 'mul': { const a = go(n.left), b = go(n.right); return a * b; }
      case 'div': { const a = go(n.left), d = go(n.right); if (d === 0) throw DIV0; return a / d; }
      case 'neg': return -go(n.arg);
      case 'abs': return Math.abs(go(n.arg));
      case 'floor': return Math.floor(go(n.arg));
      case 'pow': return go(n.base) ** n.exponent;
      case 'given': go(n.requires); return go(n.value);
    }
  };
  try { const y = go(own); return Number.isFinite(y) ? y : null; } catch (err) { if (err === DIV0) return null; throw err; }
}

// ---------------------------------------------------------------------------- formatting (from structure only)
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).split('').map((d) => SUP[Number(d)]).join('');
const PREC: Record<string, number> = { given: 0, add: 1, sub: 1, mul: 2, div: 2, neg: 3, pow: 4, const: 5, var: 5, abs: 5, floor: 5 };
const fracConst = (e: Expr) => e.op === 'const' && e.value.den !== 1;
const negConst = (e: Expr) => e.op === 'const' && e.value.num < 0;
/**
 * Student-facing text for an expression: 2x + 3, x², |x|, [x], (x² − 1)/(x − 1). The text is produced from the
 * structure and is never parsed back. c12.27: a fractional or negative constant is bracketed wherever it could be
 * misread (x/(1/2), never x/1/2), and a `given` requirement is written out ("5, where 1/x is defined").
 */
export function formatExpr(e: Expr): string { return fmt(ownExpr(e)); }
function fmt(e: Expr): string {
  const wrap = (s: string, inner: Expr, min: number) => (PREC[inner.op] < min || (negConst(inner) && min > 1) || (fracConst(inner) && min > 2) ? `(${s})` : s);
  switch (e.op) {
    case 'const': return formatExactMath(e.value);
    case 'var': return e.name;
    case 'add': {
      const r = e.right;
      if (r.op === 'const' && r.value.num < 0) return `${wrap(fmt(e.left), e.left, 1)} − ${formatExactMath(rNeg(r.value))}`;
      if (r.op === 'neg') return `${wrap(fmt(e.left), e.left, 1)} − ${wrap(fmt(r.arg), r.arg, 2)}`;
      return `${wrap(fmt(e.left), e.left, 1)} + ${wrap(fmt(r), r, 1)}`;
    }
    case 'sub': return `${wrap(fmt(e.left), e.left, 1)} − ${wrap(fmt(e.right), e.right, 2)}`;
    case 'mul': {
      const l = e.left, r = e.right;
      if (l.op === 'const' && (r.op === 'var' || r.op === 'pow' || r.op === 'abs' || r.op === 'floor')) {
        const c = l.value;
        if (c.num === 1 && c.den === 1) return fmt(r);
        if (c.num === -1 && c.den === 1) return `−${fmt(r)}`;
        return `${c.den === 1 ? formatExactMath(c) : `(${formatExactMath(c)})`}${fmt(r)}`;
      }
      return `${wrap(fmt(l), l, 2)} · ${wrap(fmt(r), r, 3)}`;
    }
    case 'div': {
      const l = e.left, r = e.right;
      const L = PREC[l.op] < 3 || fracConst(l) || negConst(l) ? `(${fmt(l)})` : fmt(l);
      const Rt = PREC[r.op] < 5 || fracConst(r) || negConst(r) ? `(${fmt(r)})` : fmt(r);
      return `${L}/${Rt}`;
    }
    case 'neg': return `−${wrap(fmt(e.arg), e.arg, 3)}`;
    case 'abs': return `|${fmt(e.arg)}|`;
    case 'floor': return `[${fmt(e.arg)}]`;
    case 'pow': return e.exponent === 1 ? fmt(e.base) : `${wrap(fmt(e.base), e.base, 5)}${sup(e.exponent)}`;
    case 'given': return `${fmt(e.value)}, where ${fmt(e.requires)} is defined`;
  }
}

/** Adapter to the Class 11 float interface, for drawing and observation tables only (a narrow interface). */
export function asRealFunctionContract(f: ExpressionFunction, name: string): RealFunctionContract {
  const g = ownFunction(f);
  return Object.freeze({ name, inDomain: (x: number) => approximateExpr(g.expr, x) !== null, evaluate: (x: number) => approximateExpr(g.expr, x),
    domainDescription: 'see the exact model (continuity.ts)', rangeDescription: formatExpr(g.expr) });
}
export { ZERO, ONE };
