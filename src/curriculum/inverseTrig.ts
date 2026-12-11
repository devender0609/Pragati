/**
 * Inverse trigonometric functions: principal branches, exact principal values, reduction of
 * f⁻¹(f(θ)), and a separate numeric evaluator for graph sampling. This is checkpoint 128
 * (v0.84.0-c12.20), Class 12 Chapter 2, units C12-ITF-01, C12-ITF-02 and C12-ITF-03.
 *
 * Scope, as limited by the brief (§6 and §7):
 *  - An angle is a rational multiple of π. It reuses `angleMeasure.RadianAngle`, and its coefficient
 *    arithmetic goes through the exact core (`exactRational`, with BigInt intermediates).
 *  - An argument is a special value (p/q)√k. It reuses `specialAngles.Exact` and is compared exactly
 *    with BigInt. Supported arguments are 0, ±1, ±1/2, ±√2/2, ±√3/2, ±√3, ±√3/3 and their
 *    reciprocals (±2, ±√2, ±2√3/3). A radical is never stored as a Rational, and this is not an
 *    algebraic-number system.
 *  - Exact values, numeric approximations, graph-sampling coordinates and display text are kept as
 *    separate things. `approximateInverse` exists only for sampling. It never feeds a result that is
 *    presented as exact.
 *
 * Results are tagged and never NaN:
 *  - `value`: the exact principal value.
 *  - `outside_domain`: the expression is mathematically undefined.
 *  - `unsupported`: the expression is defined, but this exact evaluator cannot express its value.
 *    That is a limitation of the evaluator, not a domain restriction.
 *  - `malformed`: the input is not a valid exact value.
 */
import { type RadianAngle, formatAngle, piMultiple } from './angleMeasure';
import { type Exact, exact as exactSpecial } from './specialAngles';
import { type FunctionName, valueAt } from './circularFunctions';
import { type Rational, exact as q, rCompare, rIsInteger, rSub } from './exactRational';

// ---------------------------------------------------------------------------
// Sets of reals with explicit open and closed endpoints. "Unbounded" is a tag, never Infinity.
// ---------------------------------------------------------------------------

export type Bound<T> = { readonly at: T; readonly closed: boolean };
export type Interval<T> = { readonly lower: Bound<T> | 'unbounded'; readonly upper: Bound<T> | 'unbounded' };
/** A finite union of disjoint intervals, listed left to right. A single excluded point splits an interval. */
export type RealSet<T> = { readonly pieces: readonly Interval<T>[]; readonly display: string };

export type InverseName = 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'cosec';
export const INVERSE_NAMES: readonly InverseName[] = ['sin', 'cos', 'tan', 'cot', 'sec', 'cosec'];

/** NCERT notation, e.g. sin⁻¹. The −1 is not an exponent: sin⁻¹ x is not (sin x)⁻¹. */
export const notation = (f: InverseName): string => `${f}⁻¹`;
/** The reciprocal, which is a different function. */
export const reciprocalNotation = (f: InverseName): string => `1/${f} x = (${f} x)⁻¹`;

export type BranchRow = {
  readonly name: InverseName;
  readonly notation: string;
  /** The forward function, restricted to `range`, is one-one and onto `domain`. */
  readonly forward: FunctionName;
  readonly domain: RealSet<Rational>;
  readonly range: RealSet<RadianAngle>;
};

const R = (n: number, d = 1): Rational => q(n, d);
const A = (n: number, d = 1): RadianAngle => piMultiple(n, d);
const closed = <T>(at: T): Bound<T> => ({ at, closed: true });
const open = <T>(at: T): Bound<T> => ({ at, closed: false });

/**
 * The single authoritative principal-branch table, from NCERT lemh102 §2.2 and its table (L-2.TABLE).
 * Lessons, graphs and checks all read this table and never restate it.
 */
export const BRANCH_TABLE: readonly BranchRow[] = Object.freeze([
  { name: 'sin', notation: notation('sin'), forward: 'sin',
    domain: { pieces: [{ lower: closed(R(-1)), upper: closed(R(1)) }], display: '[−1, 1]' },
    range: { pieces: [{ lower: closed(A(-1, 2)), upper: closed(A(1, 2)) }], display: '[−π/2, π/2]' } },
  { name: 'cos', notation: notation('cos'), forward: 'cos',
    domain: { pieces: [{ lower: closed(R(-1)), upper: closed(R(1)) }], display: '[−1, 1]' },
    range: { pieces: [{ lower: closed(A(0)), upper: closed(A(1)) }], display: '[0, π]' } },
  { name: 'cosec', notation: notation('cosec'), forward: 'cosec',
    domain: { pieces: [{ lower: 'unbounded', upper: closed(R(-1)) }, { lower: closed(R(1)), upper: 'unbounded' }], display: 'R − (−1, 1)' },
    range: { pieces: [{ lower: closed(A(-1, 2)), upper: open(A(0)) }, { lower: open(A(0)), upper: closed(A(1, 2)) }], display: '[−π/2, π/2] − {0}' } },
  { name: 'sec', notation: notation('sec'), forward: 'sec',
    domain: { pieces: [{ lower: 'unbounded', upper: closed(R(-1)) }, { lower: closed(R(1)), upper: 'unbounded' }], display: 'R − (−1, 1)' },
    range: { pieces: [{ lower: closed(A(0)), upper: open(A(1, 2)) }, { lower: open(A(1, 2)), upper: closed(A(1)) }], display: '[0, π] − {π/2}' } },
  { name: 'tan', notation: notation('tan'), forward: 'tan',
    domain: { pieces: [{ lower: 'unbounded', upper: 'unbounded' }], display: 'R' },
    range: { pieces: [{ lower: open(A(-1, 2)), upper: open(A(1, 2)) }], display: '(−π/2, π/2)' } },
  { name: 'cot', notation: notation('cot'), forward: 'cot',
    domain: { pieces: [{ lower: 'unbounded', upper: 'unbounded' }], display: 'R' },
    range: { pieces: [{ lower: open(A(0)), upper: open(A(1)) }], display: '(0, π)' } },
] as BranchRow[]);

export const branchOf = (f: InverseName): BranchRow => BRANCH_TABLE.find((r) => r.name === f)!;

// ---------------------------------------------------------------------------
// Exact comparisons.
// ---------------------------------------------------------------------------

const piCoef = (a: RadianAngle): Rational => q(a.piNum, a.piDen);

/** The sign of x − b, for x = (p/q)√k and a rational b, computed exactly with BigInt. */
export function compareSpecialToRational(x: Exact, b: Rational): -1 | 0 | 1 {
  const p = BigInt(x.p), qq = BigInt(x.q), k = BigInt(x.k), n = BigInt(b.num), d = BigInt(b.den);
  const sx = p === 0n ? 0 : p > 0n ? 1 : -1, sb = n === 0n ? 0 : n > 0n ? 1 : -1;
  if (sx !== sb) return sx > sb ? 1 : -1;
  if (sx === 0) return 0;
  // Same sign: compare the squares x² = p²k/q² and b² = n²/d². For negative values the order flips.
  const lhs = p * p * k * d * d, rhs = n * n * qq * qq;
  const mag = lhs === rhs ? 0 : lhs > rhs ? 1 : -1;
  return (sx > 0 ? mag : -mag) as -1 | 0 | 1;
}

function inSet<T>(set: RealSet<T>, cmp: (bound: T) => -1 | 0 | 1): boolean {
  return set.pieces.some((iv) => {
    const okLower = iv.lower === 'unbounded' || (() => { const c = cmp(iv.lower.at); return c > 0 || (c === 0 && iv.lower.closed); })();
    const okUpper = iv.upper === 'unbounded' || (() => { const c = cmp(iv.upper.at); return c < 0 || (c === 0 && iv.upper.closed); })();
    return okLower && okUpper;
  });
}

export const inDomain = (f: InverseName, x: Exact): boolean => inSet(branchOf(f).domain, (b) => compareSpecialToRational(x, b));
export const inPrincipalRange = (f: InverseName, theta: RadianAngle): boolean =>
  inSet(branchOf(f).range, (b) => rCompare(piCoef(theta), piCoef(b)));

// ---------------------------------------------------------------------------
// Exact principal values for special arguments.
// ---------------------------------------------------------------------------

export type InverseResult =
  | { readonly kind: 'value'; readonly angle: RadianAngle; readonly text: string }
  | { readonly kind: 'outside_domain'; readonly reason: string }
  | { readonly kind: 'unsupported'; readonly reason: string }
  | { readonly kind: 'malformed'; readonly reason: string }
  /** c12.21: the argument is well formed but too large to normalize exactly (radicand > 2^31, or parts beyond 2^53). */
  | { readonly kind: 'representation_overflow'; readonly reason: string };

/** c12.21: radicands above this are not normalized (normalizing costs √k steps); no special value needs one. */
export const MAX_RADICAND = 2 ** 31;
const safeExact = (e: Exact): boolean => [e.p, e.q, e.k].every(Number.isSafeInteger);

const valueResult = (angle: RadianAngle): InverseResult => ({ kind: 'value', angle, text: formatAngle(angle) });

/** Build a special argument (p/q)√k. A malformed argument gives null; it is never coerced. */
export function specialArgument(p: number, qd = 1, k = 1): Exact | null {
  if (![p, qd, k].every(Number.isSafeInteger) || qd === 0 || k <= 0 || k > MAX_RADICAND) return null;
  const e = exactSpecial(p, qd, k);
  return safeExact(e) ? e : null; // c12.21: a normalization that leaves the safe range is refused, not rounded
}

export const formatArgument = (x: Exact): string => {
  if (x.p === 0) return '0';
  const sign = x.p < 0 ? '−' : '';
  const a = Math.abs(x.p);
  const top = x.k === 1 ? String(a) : a === 1 ? `√${x.k}` : `${a}√${x.k}`;
  return `${sign}${x.q === 1 ? top : `${top}/${x.q}`}`;
};

const sameSpecial = (a: Exact, b: Exact): boolean => a.p === b.p && a.q === b.q && a.k === b.k;

/**
 * The principal value of f⁻¹(x). It is found by searching the principal branch for the special
 * angle whose forward value equals x exactly. Because the restricted function is one-one, at most
 * one angle matches. Nothing here uses Math.asin or any other floating-point inverse.
 */
export function principalValue(f: InverseName, x: Exact): InverseResult {
  if (![x.p, x.q, x.k].every(Number.isSafeInteger) || x.q === 0 || x.k <= 0) {
    return { kind: 'malformed', reason: 'the argument is not an exact value (p/q)√k with integer parts' };
  }
  if (x.k > MAX_RADICAND) return { kind: 'representation_overflow', reason: `the radicand ${x.k} is too large to normalize exactly` };
  const arg = exactSpecial(x.p, x.q, x.k);
  if (!safeExact(arg)) return { kind: 'representation_overflow', reason: 'the normalized argument does not fit in safe integers' };
  if (!inDomain(f, arg)) {
    return { kind: 'outside_domain', reason: `${notation(f)} x is defined only for x in ${branchOf(f).domain.display}, and ${formatArgument(arg)} is not in it` };
  }
  const row = branchOf(f);
  let found: RadianAngle | null = null;
  for (let k = -12; k <= 12; k += 1) {
    const theta = A(k, 12);
    if (!inPrincipalRange(f, theta)) continue;
    let v;
    try { v = valueAt(theta, row.forward); } catch { continue; } // not a special angle of the model
    if (v.kind === 'defined' && sameSpecial(v.exact, arg)) {
      if (found) throw new Error(`branch table defect: ${notation(f)} has two principal values for ${formatArgument(arg)}`);
      found = theta;
    }
  }
  if (found) return valueResult(found);
  return { kind: 'unsupported', reason: `${notation(f)}(${formatArgument(arg)}) is defined, but its value is not one of the special angles this exact evaluator can express` };
}

// ---------------------------------------------------------------------------
// f⁻¹(f(θ)) for any rational multiple of π, by exact periodic reduction (no special-value limit).
// ---------------------------------------------------------------------------

export type CompositionResult =
  | { readonly kind: 'value'; readonly angle: RadianAngle; readonly text: string; readonly equalsInput: boolean }
  /** The ORIGINAL function has no value at θ (tan π/2, cot 0, sec 3π/2, cosec π, …): nothing to invert. */
  | { readonly kind: 'forward_undefined'; readonly reason: string }
  /** θ is not a valid exact angle (non-integer or unsafe parts, zero denominator). */
  | { readonly kind: 'malformed'; readonly reason: string }
  /** The reduced angle is mathematically fine but its reduced fraction does not fit in safe integers. */
  | { readonly kind: 'representation_overflow'; readonly reason: string };

const MAXB = BigInt(Number.MAX_SAFE_INTEGER);
const bgcd = (x: bigint, y: bigint): bigint => { let a = x < 0n ? -x : x; let b = y < 0n ? -y : y; while (b) [a, b] = [b, a % b]; return a; };
/** x mod m in [0, m), for m > 0 (BigInt). */
const bmod = (x: bigint, m: bigint): bigint => ((x % m) + m) % m;

/**
 * The principal value of f⁻¹(f(θ)). It equals θ only when θ is in the principal branch. Otherwise
 * it is the angle in the branch with the same value of f. For example, sin⁻¹(sin 3π/5) = 2π/5.
 *
 * c12.21 (checkpoint 129): the reduction is done entirely in BigInt, in units of π/(2d) for θ = nπ/d,
 * so no intermediate can overflow; only the final reduced fraction must fit in safe integers.
 * The singularity test is made on θ itself, BEFORE any reduction, so periodic reduction can never
 * turn an undefined original-function input into a principal value.
 */
export function inverseOfForward(f: InverseName, theta: RadianAngle): CompositionResult {
  if (!Number.isSafeInteger(theta.piNum) || !Number.isSafeInteger(theta.piDen) || theta.piDen === 0) {
    return { kind: 'malformed', reason: 'the angle is not an exact rational multiple of π with safe-integer parts' };
  }
  let n = BigInt(theta.piNum), d = BigInt(theta.piDen);
  if (d < 0n) { n = -n; d = -d; }
  const g0 = bgcd(n, d) || 1n; n /= g0; d /= g0;
  // θ = nπ/d = (T/(2d))·π with T = 2n. Half a turn is 2d units, a quarter turn d units.
  const T = 2n * n, Q = d, H = 2n * d, F = 4n * d;
  const undefinedMsg = (why: string): CompositionResult => ({ kind: 'forward_undefined', reason: `${f} ${formatAngle(theta)} is not defined (${why}), so ${notation(f)}(${f} ${formatAngle(theta)}) has no value` });
  const sinZero = bmod(T, H) === 0n;          // θ an integer multiple of π
  const cosZero = bmod(T - Q, H) === 0n;      // θ an odd multiple of π/2
  if ((f === 'cosec' || f === 'cot') && sinZero) return undefinedMsg('sin is zero there');
  if ((f === 'sec' || f === 'tan') && cosZero) return undefinedMsg('cos is zero there');
  let u: bigint; // the answer in units of π/(2d)
  switch (f) {
    case 'sin': case 'cosec': { const w = bmod(T + Q, F) - Q; u = w <= Q ? w : H - w; break; } // w in [−d, 3d)
    case 'cos': case 'sec': { const w = bmod(T, F); u = w <= H ? w : F - w; break; }           // w in [0, 4d)
    case 'tan': { u = bmod(T + Q, H) - Q; break; }                                               // [−d, d)
    case 'cot': { u = bmod(T, H); break; }                                                       // [0, 2d)
  }
  const g = bgcd(u, H) || 1n;
  const un = u / g, ud = H / g;
  if (un > MAXB || -un > MAXB || ud > MAXB) {
    return { kind: 'representation_overflow', reason: `the reduced angle ${un}π/${ud} does not fit in safe integers` };
  }
  const angle = A(Number(un), Number(ud));
  if (!inPrincipalRange(f, angle)) throw new Error(`reduction defect: ${formatAngle(angle)} is outside the ${notation(f)} branch`);
  return { kind: 'value', angle, text: formatAngle(angle), equalsInput: un * d === n * ud };
}

/**
 * f(f⁻¹(x)) = x holds exactly when x is in the domain of f⁻¹, whether or not the exact evaluator
 * can express f⁻¹(x) itself. Outside the domain the expression is undefined.
 */
export function forwardOfInverse(f: InverseName, x: Exact): { kind: 'value'; value: Exact } | { kind: 'outside_domain'; reason: string } {
  if (!inDomain(f, x)) return { kind: 'outside_domain', reason: `${notation(f)}(${formatArgument(x)}) is not defined, so ${f}(${notation(f)}(${formatArgument(x)})) is not defined either` };
  return { kind: 'value', value: exactSpecial(x.p, x.q, x.k) };
}

// ---------------------------------------------------------------------------
// Numeric evaluation, for graph sampling only.
// ---------------------------------------------------------------------------

/**
 * A floating-point principal value, used only to sample graph coordinates. It returns null outside
 * the domain and never NaN. Note that cot⁻¹ x = π/2 − tan⁻¹ x. It is not tan⁻¹(1/x), which gives
 * values in (−π/2, 0) for negative x, outside the principal branch (0, π).
 */
export function approximateInverse(f: InverseName, x: number): number | null {
  if (!Number.isFinite(x)) return null;
  switch (f) {
    case 'sin': return x >= -1 && x <= 1 ? Math.asin(x) : null;
    case 'cos': return x >= -1 && x <= 1 ? Math.acos(x) : null;
    case 'tan': return Math.atan(x);
    case 'cot': return Math.PI / 2 - Math.atan(x);
    case 'sec': return Math.abs(x) >= 1 ? Math.acos(1 / x) : null;
    case 'cosec': return Math.abs(x) >= 1 ? Math.asin(1 / x) : null;
  }
}

/**
 * Restrictions of sine other than the principal one, shown only to contrast with it. Source note
 * ERR-56: the source file's encoding of [−3π/2, −π/2] is one of these restricted sine branches.
 * It is not the principal range.
 */
export const OTHER_SINE_BRANCHES: readonly { readonly range: string; readonly principal: false }[] = Object.freeze([
  { range: '[−3π/2, −π/2]', principal: false },
  { range: '[π/2, 3π/2]', principal: false },
] as const);


// ---------------------------------------------------------------------------
// Which restrictions of sine are one-one (ITF-01 safeguard ERR-56: check that each listed branch is a bijection).
// ---------------------------------------------------------------------------

/**
 * Whether sin is one-one on [lo, hi], with lo and hi given as multiples of π. On [kπ − π/2, kπ + π/2]
 * sin is strictly monotonic, and sin takes each value in [−1, 1] once there. So a closed interval is a
 * one-one restriction exactly when it lies inside one such interval. Example: the rendered
 * [−3π/2, π/2] has length 2π and is refused; the corrected [−3π/2, −π/2] passes.
 */
export function sineIsOneOneOn(lo: RadianAngle, hi: RadianAngle): boolean {
  const a = piCoef(lo), b = piCoef(hi);
  if (rCompare(a, b) >= 0) return false;
  // k = floor(a + 1/2) in BigInt; then [a, b] must sit inside [k − 1/2, k + 1/2], i.e. 2b ≤ 2k + 1
  const an = BigInt(a.num), ad = BigInt(a.den);
  const k = (() => { const x = 2n * an + ad, y = 2n * ad; let fl = x / y; if (x % y !== 0n && x < 0n) fl -= 1n; return fl; })();
  return 2n * BigInt(b.num) <= (2n * k + 1n) * BigInt(b.den);
}
/** Whether sin maps [lo, hi] onto all of [−1, 1]: the interval must contain an odd multiple of π/2 at each end. */
export function sineIsOntoMinusOneToOneOn(lo: RadianAngle, hi: RadianAngle): boolean {
  const a = rSub(piCoef(lo), q(-1, 2)), b = rSub(piCoef(hi), q(-1, 2)); // a + 1/2, b + 1/2
  return rIsInteger(a) && rIsInteger(b) && rCompare(rSub(b, a), q(1)) === 0;
}

// ---------------------------------------------------------------------------
// The branch table as a visual (L-2.TABLE). Every cell is read from BRANCH_TABLE.
// ---------------------------------------------------------------------------

export type InverseBranchTableSpec = {
  readonly type: 'inverse_branch_table';
  readonly id: string;
  readonly status: 'concept_specific';
  /** NCERT order: sin⁻¹, cos⁻¹, cosec⁻¹, sec⁻¹, tan⁻¹, cot⁻¹. */
  readonly rows: readonly { readonly name: InverseName; readonly notation: string; readonly domain: string; readonly range: string }[];
  readonly caption: string;
  readonly altText: string;
};

export function buildInverseBranchTable(id: string, caption: string): InverseBranchTableSpec {
  const rows = BRANCH_TABLE.map((r) => ({ name: r.name, notation: r.notation, domain: r.domain.display, range: r.range.display }));
  const altText = `Table of the six inverse trigonometric functions with the domain and the principal value branch of each: ${rows
    .map((r) => `${r.notation} has domain ${r.domain} and principal value branch ${r.range}`).join('; ')}.`;
  return { type: 'inverse_branch_table', id, status: 'concept_specific', rows, caption, altText };
}

export function validateInverseBranchTable(spec: InverseBranchTableSpec): string[] {
  const e: string[] = [];
  if (spec.rows.length !== BRANCH_TABLE.length) e.push(`the table has ${spec.rows.length} rows; the branch table has ${BRANCH_TABLE.length}`);
  for (const r of spec.rows) {
    const b = BRANCH_TABLE.find((x) => x.name === r.name);
    if (!b) { e.push(`${r.name} is not an inverse trigonometric function`); continue; }
    if (r.notation !== b.notation || r.domain !== b.domain.display || r.range !== b.range.display) e.push(`the ${b.notation} row differs from the branch table`);
  }
  if (spec.altText.trim().length < 80) e.push('altText must describe every row');
  return e;
}

// ---------------------------------------------------------------------------
// Graphs (ITF-03, NCERT Fig 2.1–2.6): the restricted function and its inverse on the SAME axes with
// EQUAL scaling, so that the inverse is the reflection of the restricted graph in y = x. Graph
// coordinates are floating-point samples, for drawing only. They are never shown as values.
//
// The data contract (checked by validateInverseTrigGraph):
//  * no undefined point: every point is finite and on its curve;
//  * a piece never crosses a gap: pieces end at excluded points, asymptotes and the edge of the window;
//  * an asymptote is drawn as a separate guide line and is never part of a curve;
//  * the inverse is sampled independently of the restricted curve (approximateInverse), and every
//    inverse point (x, y) satisfies f(y) = x: the reflection is checked, not constructed.
// ---------------------------------------------------------------------------

export type GraphPoint = { readonly x: number; readonly y: number };
export type GraphEndpoint = GraphPoint & { readonly closed: boolean; readonly on: 'restricted' | 'inverse' };
export type GraphAsymptote = { readonly orientation: 'vertical' | 'horizontal'; readonly at: number; readonly label: string; readonly of: 'restricted' | 'inverse' };
/** A tick. Multiples of π and plain numbers are drawn on opposite sides of an axis, so labels never collide. */
export type GraphTick = { readonly at: number; readonly label: string; readonly kind: 'pi' | 'num' };

export type InverseTrigGraphSpec = {
  readonly type: 'inverse_trig_graph';
  readonly id: string;
  readonly status: 'concept_specific';
  readonly fn: InverseName;
  /** The NCERT figure this graph is a verified equivalent of. */
  readonly figureRef: string;
  /** One window for BOTH axes: equal scaling, so the reflection in y = x is a true reflection. */
  readonly window: { readonly min: number; readonly max: number };
  /** The rest of the trigonometric graph inside the window, shown faintly and NOT reflected. */
  readonly context: readonly (readonly GraphPoint[])[];
  readonly restricted: readonly (readonly GraphPoint[])[];
  readonly inverse: readonly (readonly GraphPoint[])[];
  readonly endpoints: readonly GraphEndpoint[];
  readonly asymptotes: readonly GraphAsymptote[];
  readonly xTicks: readonly GraphTick[];
  readonly yTicks: readonly GraphTick[];
  readonly forwardLabel: string;
  readonly inverseLabel: string;
  readonly caption: string;
  readonly altText: string;
};

const FORWARD: Record<InverseName, (t: number) => number | null> = {
  sin: Math.sin, cos: Math.cos,
  tan: (t) => (Math.abs(Math.cos(t)) < 1e-12 ? null : Math.tan(t)),
  cot: (t) => (Math.abs(Math.sin(t)) < 1e-12 ? null : Math.cos(t) / Math.sin(t)),
  sec: (t) => (Math.abs(Math.cos(t)) < 1e-12 ? null : 1 / Math.cos(t)),
  cosec: (t) => (Math.abs(Math.sin(t)) < 1e-12 ? null : 1 / Math.sin(t)),
};
/** A numeric value of the forward function, for sampling and checks only. */
export const approximateForward = (f: InverseName, t: number): number | null => {
  const v = FORWARD[f](t);
  return v === null || !Number.isFinite(v) ? null : v;
};

const PI = Math.PI;
const coefNum = (a: RadianAngle) => (a.piNum / a.piDen) * PI;
/** Numeric description of the principal branch, read from BRANCH_TABLE. */
function branchPieces(f: InverseName): Array<{ lo: number; hi: number; loClosed: boolean; hiClosed: boolean }> {
  return branchOf(f).range.pieces.map((iv) => {
    if (iv.lower === 'unbounded' || iv.upper === 'unbounded') throw new Error('principal branches are bounded');
    return { lo: coefNum(iv.lower.at), hi: coefNum(iv.upper.at), loClosed: iv.lower.closed, hiClosed: iv.upper.closed };
  });
}
/** Numeric description of the domain, read from BRANCH_TABLE ('unbounded' becomes the window edge). */
function domainPieces(f: InverseName, w: { min: number; max: number }) {
  return branchOf(f).domain.pieces.map((iv) => ({
    lo: iv.lower === 'unbounded' ? w.min : iv.lower.at.num / iv.lower.at.den,
    hi: iv.upper === 'unbounded' ? w.max : iv.upper.at.num / iv.upper.at.den,
    loClosed: iv.lower === 'unbounded' ? true : iv.lower.closed,
    hiClosed: iv.upper === 'unbounded' ? true : iv.upper.closed,
  }));
}

/** Sample y = g(x) on [lo, hi], keeping only points inside the window; split wherever the curve leaves it. */
function samplePieces(g: (x: number) => number | null, lo: number, hi: number, w: { min: number; max: number },
  opts: { loClosed: boolean; hiClosed: boolean; n?: number }): GraphPoint[][] {
  const n = opts.n ?? 240, eps = 1e-6 * (hi - lo);
  const a = Math.max(lo, w.min), b = Math.min(hi, w.max);
  if (!(b > a)) return [];
  const xs: number[] = [];
  for (let i = 0; i <= n; i += 1) xs.push(a + ((b - a) * i) / n);
  // open ends are approached but not reached
  if (xs[0] === lo && !opts.loClosed) xs[0] = lo + eps;
  if (xs[xs.length - 1] === hi && !opts.hiClosed) xs[xs.length - 1] = hi - eps;
  const out: GraphPoint[][] = [];
  let cur: GraphPoint[] = [];
  for (const x of xs) {
    const y = g(x);
    if (y === null || !Number.isFinite(y) || y < w.min || y > w.max) { if (cur.length > 1) out.push(cur); cur = []; continue; }
    // c12.21: + 0 turns a sampled −0 into 0 (sampling coordinates are approximate; −0 carries no meaning)
    cur.push({ x: Number(x.toFixed(9)) + 0, y: Number(y.toFixed(9)) + 0 });
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

const PI_TICKS: GraphTick[] = [
  { at: -PI, label: '−π', kind: 'pi' }, { at: -PI / 2, label: '−π/2', kind: 'pi' }, { at: PI / 2, label: 'π/2', kind: 'pi' }, { at: PI, label: 'π', kind: 'pi' },
];
// the inventoried number ticks of Fig 2.1–2.6 are ±1 and ±2 (c12.20: ±3 was dropped after the 320 px walk showed crowding)
const NUM_TICKS: GraphTick[] = [{ at: -2, label: '−2', kind: 'num' }, { at: -1, label: '−1', kind: 'num' },
  { at: 1, label: '1', kind: 'num' }, { at: 2, label: '2', kind: 'num' }];

const FIGURE_OF: Record<InverseName, string> = { sin: 'Fig 2.1', cos: 'Fig 2.2', cosec: 'Fig 2.3', sec: 'Fig 2.4', tan: 'Fig 2.5', cot: 'Fig 2.6' };
const WINDOW_OF: Record<InverseName, { min: number; max: number }> = {
  sin: { min: -2, max: 2 }, cos: { min: -1.6, max: 3.6 }, tan: { min: -3.6, max: 3.6 },
  cot: { min: -1.6, max: 3.6 }, sec: { min: -3.6, max: 3.6 }, cosec: { min: -3.6, max: 3.6 },
};

export function buildInverseTrigGraph(id: string, f: InverseName): InverseTrigGraphSpec {
  const w = WINDOW_OF[f];
  const fwd = (t: number) => approximateForward(f, t);
  const inv = (x: number) => approximateInverse(f, x);
  const branch = branchPieces(f);
  const restricted = branch.flatMap((p) => samplePieces(fwd, p.lo, p.hi, w, { loClosed: p.loClosed, hiClosed: p.hiClosed }));
  const inverse = domainPieces(f, w).flatMap((p) => samplePieces(inv, p.lo, p.hi, w, { loClosed: p.loClosed, hiClosed: p.hiClosed, n: 320 }));
  // context: the forward graph outside the principal branch, sampled finely and broken at every undefined point
  const ctxRaw = samplePieces(fwd, w.min, w.max, w, { loClosed: true, hiClosed: true, n: 720 });
  const inBranch = (t: number) => branch.some((p) => t > p.lo + 1e-9 && t < p.hi - 1e-9);
  const context: GraphPoint[][] = [];
  for (const piece of ctxRaw) {
    let cur: GraphPoint[] = [];
    for (let i = 0; i < piece.length; i += 1) {
      const pnt = piece[i];
      // a large jump means the samples straddle an asymptote: break there
      const jump = i > 0 && Math.abs(pnt.y - piece[i - 1].y) > (w.max - w.min) / 2;
      if (inBranch(pnt.x) || jump) { if (cur.length > 1) context.push(cur); cur = []; if (inBranch(pnt.x)) continue; }
      cur.push(pnt);
    }
    if (cur.length > 1) context.push(cur);
  }
  // closed endpoints of the restricted branch, and their mirror images on the inverse
  const endpoints: GraphEndpoint[] = [];
  for (const p of branch) for (const [t, closedEnd] of [[p.lo, p.loClosed], [p.hi, p.hiClosed]] as const) {
    if (!closedEnd) continue;
    const y = fwd(t);
    if (y === null || y < w.min || y > w.max) continue;
    endpoints.push({ x: t, y, closed: true, on: 'restricted' }, { x: y, y: t, closed: true, on: 'inverse' });
  }
  // asymptotes: where the forward function is undefined inside or at the edge of the branch, and their mirrors
  const asymptotes: GraphAsymptote[] = [];
  const undefinedAt: Record<InverseName, Array<[number, string]>> = {
    sin: [], cos: [], tan: [[-PI / 2, '−π/2'], [PI / 2, 'π/2']], cot: [[0, '0'], [PI, 'π']], sec: [[PI / 2, 'π/2']], cosec: [[0, '0']],
  };
  for (const [t, lab] of undefinedAt[f]) {
    asymptotes.push({ orientation: 'vertical', at: t, label: `x = ${lab}`, of: 'restricted' });
    asymptotes.push({ orientation: 'horizontal', at: t, label: `y = ${lab}`, of: 'inverse' });
  }
  const within = (t: GraphTick) => t.at > w.min && t.at < w.max;
  const tidy = [...PI_TICKS, ...NUM_TICKS].filter(within).sort((a, b) => a.at - b.at);
  const N = notation(f);
  const r = branchOf(f);
  const asym = asymptotes.length ? ` Dotted guide lines mark the asymptotes ${asymptotes.map((a) => a.label).join(', ')}; they are not part of either graph.` : '';
  const ends = endpoints.length ? ` Filled dots mark the closed endpoints ${endpoints.filter((e) => e.on === 'restricted').map((e) => `(${fmtNum(e.x)}, ${fmtNum(e.y)})`).join(' and ')} and their reflections.` : '';
  return {
    type: 'inverse_trig_graph', id, status: 'concept_specific', fn: f, figureRef: FIGURE_OF[f], window: w,
    context, restricted, inverse, endpoints, asymptotes, xTicks: tidy, yTicks: tidy,
    forwardLabel: `y = ${f} x on ${r.range.display}`, inverseLabel: `y = ${N} x`,
    caption: `${N}: the graph of ${f} restricted to ${r.range.display}, reflected in the line y = x. Domain of ${N}: ${r.domain.display}; range: ${r.range.display}.`,
    altText: `Graph on equal axes of y = ${f} x for x in ${r.range.display} (solid), its reflection y = ${N} x for x in ${r.domain.display} (thick solid), and the line y = x (dashed). The rest of the graph of y = ${f} x is drawn faintly and is not reflected.${ends}${asym}`,
  };
}
function fmtNum(v: number): string {
  for (const [val, lab] of [[PI, 'π'], [PI / 2, 'π/2'], [-PI / 2, '−π/2'], [-PI, '−π'], [0, '0'], [1, '1'], [-1, '−1']] as const) if (Math.abs(v - val) < 1e-9) return lab;
  return String(Number(v.toFixed(3))).replace('-', '−');
}

/** Checks the graph contract above. Returns problems, never throws. */
export function validateInverseTrigGraph(g: InverseTrigGraphSpec): string[] {
  const e: string[] = [];
  const f = g.fn, w = g.window, tol = 1e-6;
  if (!(w.max > w.min)) e.push('the window is empty');
  const branch = branchPieces(f);
  // inside the branch: strictly between its ends, or at a CLOSED end (to within tol)
  const inBranch = (t: number) => branch.some((p) => (t > p.lo || (p.loClosed && t >= p.lo - tol)) && (t < p.hi || (p.hiClosed && t <= p.hi + tol)));
  const all = (s: readonly (readonly GraphPoint[])[]) => s.flatMap((x) => x);
  for (const p of [...all(g.context), ...all(g.restricted), ...all(g.inverse)]) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) { e.push('a point is not finite'); break; }
    if (p.x < w.min - tol || p.x > w.max + tol || p.y < w.min - tol || p.y > w.max + tol) { e.push(`a point (${p.x}, ${p.y}) lies outside the window`); break; }
  }
  if (!g.restricted.length || !g.inverse.length) e.push('the graph has no sampled points');
  for (const p of all(g.restricted)) {
    const y = approximateForward(f, p.x);
    if (y === null || Math.abs(y - p.y) > 1e-6 * Math.max(1, Math.abs(y))) { e.push(`restricted point x = ${p.x} is not on y = ${f} x`); break; }
    if (!inBranch(p.x)) { e.push(`restricted point x = ${p.x} is outside the principal branch`); break; }
  }
  for (const p of all(g.inverse)) {
    const y = approximateInverse(f, p.x);
    if (y === null || Math.abs(y - p.y) > 1e-6) { e.push(`inverse point x = ${p.x} is not on y = ${notation(f)} x`); break; }
    // the reflection: (x, y) on the inverse means (y, x) on the restricted function
    const back = approximateForward(f, p.y);
    if (back === null || Math.abs(back - p.x) > 1e-6 * Math.max(1, Math.abs(p.x))) { e.push(`(${p.y}, ${p.x}) is not on y = ${f} x, so the inverse is not the reflection`); break; }
    if (!inBranch(p.y)) { e.push(`inverse point has y = ${p.y} outside the principal branch`); break; }
  }
  for (const p of all(g.context)) if (branch.some((b) => p.x > b.lo + 1e-9 && p.x < b.hi - 1e-9)) { e.push('a context point lies inside the principal branch'); break; }
  // pieces never cross a gap: consecutive points are close and no excluded abscissa lies strictly between them
  const gapsX = g.asymptotes.filter((a) => a.orientation === 'vertical').map((a) => a.at);
  const gapsInvX = f === 'sec' || f === 'cosec' ? [0] : []; // (−1, 1) is outside the domain: the inverse must not cross it
  const check = (s: readonly (readonly GraphPoint[])[], gaps: number[], name: string) => {
    for (const piece of s) for (let i = 1; i < piece.length; i += 1) {
      const a = piece[i - 1], b = piece[i];
      if (gaps.some((x0) => (a.x - x0) * (b.x - x0) < 0)) { e.push(`a ${name} piece crosses a gap`); return; }
      if (Math.abs(b.x - a.x) > (w.max - w.min) / 20) { e.push(`a ${name} piece joins distant points`); return; }
    }
  };
  check(g.restricted, gapsX, 'restricted'); check(g.inverse, gapsInvX, 'inverse'); check(g.context, gapsX, 'context');
  for (const ep of g.endpoints) {
    const onR = ep.on === 'restricted';
    const t = onR ? ep.x : ep.y, v = onR ? ep.y : ep.x;
    const y = approximateForward(f, t);
    if (y === null || Math.abs(y - v) > 1e-9 || !inBranch(t)) e.push(`endpoint (${ep.x}, ${ep.y}) is not a closed endpoint of the branch`);
  }
  for (const a of g.asymptotes) {
    const t = a.at;
    if (approximateForward(f, t) !== null) e.push(`${a.label} is not an asymptote: ${f} is defined there`);
  }
  // ---- c12.21 (checkpoint 129): checks that do not follow from "every point is on its curve" ----
  // Tolerances: sampled coordinates are rounded to 9 decimals, so on-curve checks above allow 1e-6.
  // Exact metadata (endpoints, asymptotes) is compared with the analytic value of an exact multiple of π
  // at 1e-12: a rendering tolerance is never used to accept wrong exact metadata.
  const EXACT_TOL = 1e-12;
  // function identity: the labels name the function the samples are checked against
  if (g.inverseLabel !== `y = ${notation(f)} x` || !g.forwardLabel.startsWith(`y = ${f} x on `)) e.push(`the labels do not name ${f} and ${notation(f)}`);
  if (g.figureRef !== FIGURE_OF[f]) e.push(`${notation(f)} is drawn as ${g.figureRef}, but its figure is ${FIGURE_OF[f]}`);
  // ordering and monotonic direction: x strictly increasing in each piece, y moving in the function's direction
  const DIRECTION: Record<InverseName, 1 | -1> = { sin: 1, tan: 1, sec: 1, cos: -1, cot: -1, cosec: -1 };
  const dirCheck = (s: readonly (readonly GraphPoint[])[], name: string) => {
    for (const piece of s) for (let i = 1; i < piece.length; i += 1) {
      if (!(piece[i].x > piece[i - 1].x)) { e.push(`a ${name} piece is not ordered by x`); return; }
      if (Math.sign(piece[i].y - piece[i - 1].y) !== DIRECTION[f] && Math.abs(piece[i].y - piece[i - 1].y) > 1e-12) { e.push(`a ${name} piece of ${f} runs in the wrong direction`); return; }
    }
  };
  dirCheck(g.restricted, 'restricted'); dirCheck(g.inverse, 'inverse');
  // required closed endpoints: every closed end of the branch inside the window, and its reflection, must be marked
  const expectedEnds: Array<[number, number, 'restricted' | 'inverse']> = [];
  for (const p of branch) for (const [t, c] of [[p.lo, p.loClosed], [p.hi, p.hiClosed]] as const) {
    if (!c) continue;
    const v = approximateForward(f, t);
    if (v === null || v < w.min || v > w.max) continue;
    expectedEnds.push([t, v, 'restricted'], [v, t, 'inverse']);
  }
  for (const [x, y, on] of expectedEnds) {
    if (!g.endpoints.some((ep) => ep.closed && ep.on === on && Math.abs(ep.x - x) < EXACT_TOL && Math.abs(ep.y - y) < EXACT_TOL)) e.push(`the closed endpoint (${fmtNum(x)}, ${fmtNum(y)}) of the ${on} graph is missing`);
  }
  for (const ep of g.endpoints) if (!ep.closed) e.push(`an open endpoint marker (${ep.x}, ${ep.y}) is drawn; open ends are shown by asymptotes or by stopping`);
  // required asymptotes: every point of the branch's closure where f is undefined, vertical, with its horizontal mirror
  const expectedAsy: Array<[number, 'vertical' | 'horizontal']> = [];
  for (const p of branch) for (const t of [p.lo, p.hi]) if (approximateForward(f, t) === null && !expectedAsy.some(([a]) => Math.abs(a - t) < EXACT_TOL)) expectedAsy.push([t, 'vertical']);
  for (const [t] of [...expectedAsy]) expectedAsy.push([t, 'horizontal']);
  for (const [t, o] of expectedAsy) if (!g.asymptotes.some((a) => a.orientation === o && Math.abs(a.at - t) < EXACT_TOL)) e.push(`the ${o} asymptote at ${fmtNum(t)} is missing`);
  if (g.asymptotes.length !== expectedAsy.length) e.push(`the graph has ${g.asymptotes.length} asymptotes; ${notation(f)} needs ${expectedAsy.length}`);
  if (g.altText.trim().length < 80) e.push('altText must describe the graph');
  return e;
}
