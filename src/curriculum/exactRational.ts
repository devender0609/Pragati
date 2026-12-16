// ===========================================================================
// v0.84.0-c12.19 checkpoint 127 — THE SHARED EXACT RATIONAL CORE.
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_RELATIONS_HARDENING_AND_EXACT_RATIONAL_CORE.
// Design: docs/EXACT_NUMBER_CONSOLIDATION_PROPOSAL.md (c12.18).
//
// WHY. c12.18 showed that `matrix.ts` multiplied rationals in JavaScript
// numbers, reduced the (already rounded) product, and only then checked that
// the reduced parts were safe integers. 1073741825/1073741824 ×
// 1073741827/1073741825 came back as 1073741828/1073741825 — both parts safe,
// the value wrong. The same rounding made `ratEq` call two unequal fractions
// equal. Checking the RESULT cannot catch an error made in an INTERMEDIATE.
//
// CONTRACT.
//   * Values keep the serialized shape every Pragati module already stores:
//     `{ num: number; den: number }`. No BigInt ever leaves this module.
//   * Every value this module returns is NORMALIZED and FROZEN: den > 0,
//     gcd(|num|, den) = 1, zero is exactly { num: 0, den: 1 } (never −0),
//     and both parts are safe integers (|n| ≤ 2⁵³ − 1).
//   * Every intermediate (cross products, sums, the gcd) is computed in
//     BigInt, then reduced EXACTLY, then converted back. If the reduced
//     result does not fit in safe integers the operation throws
//     ExactRationalError('OUT_OF_SAFE_RANGE'). It never rounds.
//   * Inputs are validated at RUN TIME (TypeScript types are not a runtime
//     check): NaN, ±Infinity, non-integers, unsafe integers, zero
//     denominators and malformed objects are refused with a typed code.
//     Operands need not be normalized (2/4 and 1/−2 are accepted and
//     normalized), but their parts must be safe integers.
//   * Equality and ordering are decided by BigInt cross-multiplication, so
//     two unequal fractions can never compare equal through rounding.
//
// SCOPE (c12.19). Consumers migrated: matrix.ts (through thin wrappers that
// keep MatrixError codes) and the affine-function arithmetic of
// relationsFunctions.ts. Every other module keeps its own Rational for now;
// see docs/EXACT_ARITHMETIC_DEBT_REGISTER.md. This is not a consolidation of
// all Pragati arithmetic. Radicals, expressions and complex numbers are out
// of scope.
// ===========================================================================

/** The serialized rational every Pragati module stores. */
export type Rational = { readonly num: number; readonly den: number };

import { isMarkedApproximate } from './exactProvenance';

export type ExactRationalErrorCode =
  | 'NOT_A_NUMBER'        // NaN, or a value that is not a number at all
  | 'NOT_FINITE'          // ±Infinity
  | 'NOT_INTEGER'         // 0.5, 1e-3 …: a part of a rational must be an integer
  | 'UNSAFE_INTEGER'      // an input part outside ±(2⁵³ − 1)
  | 'ZERO_DENOMINATOR'    // constructing n/0
  | 'MALFORMED_RATIONAL'  // not an object with numeric num and den
  | 'DIVISION_BY_ZERO'    // dividing by a zero rational
  | 'OUT_OF_SAFE_RANGE'   // the exact, reduced result does not fit in safe integers
  // c12.23 (checkpoint 131): a value recorded as approximate (exactProvenance.ts) is refused as an operand,
  // so a legacy wrapper (matrix qAdd, qMul …) can no longer turn it into a fresh, unmarked "exact" result.
  | 'APPROXIMATE_INPUT';

export class ExactRationalError extends Error {
  readonly code: ExactRationalErrorCode;
  constructor(code: ExactRationalErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'ExactRationalError';
  }
}

const MAX = BigInt(Number.MAX_SAFE_INTEGER);

function checkPart(v: unknown, what: string): number {
  if (typeof v !== 'number') throw new ExactRationalError('NOT_A_NUMBER', `${what} is not a number`);
  if (Number.isNaN(v)) throw new ExactRationalError('NOT_A_NUMBER', `${what} is NaN`);
  if (!Number.isFinite(v)) throw new ExactRationalError('NOT_FINITE', `${what} is not finite`);
  if (!Number.isInteger(v)) throw new ExactRationalError('NOT_INTEGER', `${what} is not an integer`);
  if (!Number.isSafeInteger(v)) throw new ExactRationalError('UNSAFE_INTEGER', `${what} is outside the safe-integer range`);
  return v;
}

const bigGcd = (a: bigint, b: bigint): bigint => {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
};

/** Reduce n/d (d ≠ 0) exactly and convert back, or throw OUT_OF_SAFE_RANGE. */
function fromBig(n: bigint, d: bigint): Rational {
  if (d === 0n) throw new ExactRationalError('ZERO_DENOMINATOR', 'zero denominator');
  if (n === 0n) return ZERO;
  if (d < 0n) { n = -n; d = -d; }
  const g = bigGcd(n, d);
  n /= g; d /= g;
  if (n > MAX || -n > MAX || d > MAX) {
    throw new ExactRationalError('OUT_OF_SAFE_RANGE', `the exact result ${n}/${d} does not fit in safe integers`);
  }
  return Object.freeze({ num: Number(n), den: Number(d) });
}

/** Validated construction: exact(3, 4) is 3/4; exact(5) is 5. */
export function exact(num: number, den = 1): Rational {
  const n = checkPart(num, 'numerator');
  const d = checkPart(den, 'denominator');
  if (d === 0) throw new ExactRationalError('ZERO_DENOMINATOR', 'zero denominator');
  return fromBig(BigInt(n), BigInt(d));
}

/** Validate a stored or received rational object and return it normalized. */
export function toExact(r: unknown): Rational {
  if (typeof r !== 'object' || r === null || Array.isArray(r)) {
    throw new ExactRationalError('MALFORMED_RATIONAL', 'not a rational object');
  }
  // c12.23: two safe-integer parts are not proof of exactness. The record is per object: a field copy carries
  // none and is accepted (stated limitation, docs/EXACT_ARITHMETIC_DEBT_REGISTER.md §7).
  if (isMarkedApproximate(r)) throw new ExactRationalError('APPROXIMATE_INPUT', 'a value recorded as approximate (floating-point) is not an exact operand');
  const o = r as { num?: unknown; den?: unknown };
  if (!('num' in o) || !('den' in o)) throw new ExactRationalError('MALFORMED_RATIONAL', 'a rational needs num and den');
  if (typeof o.num !== 'number' || typeof o.den !== 'number') {
    throw new ExactRationalError('MALFORMED_RATIONAL', 'num and den must be numbers');
  }
  return exact(o.num, o.den);
}

/** True when the value already satisfies the contract (normalized, safe, frozen not required). */
export function isNormalizedRational(r: unknown): r is Rational {
  try {
    const n = toExact(r);
    const o = r as Rational;
    return n.num === o.num && n.den === o.den && !Object.is(o.num, -0);
  } catch {
    return false;
  }
}

const big = (r: Rational): [bigint, bigint] => {
  const v = toExact(r);
  return [BigInt(v.num), BigInt(v.den)];
};

export const ZERO: Rational = Object.freeze({ num: 0, den: 1 });
export const ONE: Rational = Object.freeze({ num: 1, den: 1 });

export function rAdd(a: Rational, b: Rational): Rational {
  const [an, ad] = big(a); const [bn, bd] = big(b);
  return fromBig(an * bd + bn * ad, ad * bd);
}
export function rSub(a: Rational, b: Rational): Rational {
  const [an, ad] = big(a); const [bn, bd] = big(b);
  return fromBig(an * bd - bn * ad, ad * bd);
}
export function rMul(a: Rational, b: Rational): Rational {
  const [an, ad] = big(a); const [bn, bd] = big(b);
  return fromBig(an * bn, ad * bd);
}
export function rDiv(a: Rational, b: Rational): Rational {
  const [an, ad] = big(a); const [bn, bd] = big(b);
  if (bn === 0n) throw new ExactRationalError('DIVISION_BY_ZERO', 'division by zero');
  return fromBig(an * bd, ad * bn);
}
export function rNeg(a: Rational): Rational {
  const [n, d] = big(a);
  return fromBig(-n, d);
}
export function rAbs(a: Rational): Rational {
  const [n, d] = big(a);
  return fromBig(n < 0n ? -n : n, d);
}

/** −1, 0 or 1 as a < b, a = b, a > b — exact, by BigInt cross-multiplication. */
export function rCompare(a: Rational, b: Rational): -1 | 0 | 1 {
  const [an, ad] = big(a); const [bn, bd] = big(b);
  const l = an * bd, r = bn * ad; // both denominators are positive after toExact
  return l < r ? -1 : l > r ? 1 : 0;
}
export const rEq = (a: Rational, b: Rational): boolean => rCompare(a, b) === 0;
export const rSign = (a: Rational): -1 | 0 | 1 => rCompare(a, ZERO);
export const rIsZero = (a: Rational): boolean => toExact(a).num === 0;
export const rIsInteger = (a: Rational): boolean => toExact(a).den === 1;

/**
 * "n" or "n/d", with the ASCII hyphen-minus — the same text the older
 * `formatRational` gives for a normalized value, so existing captions and
 * fingerprints do not change.
 */
export function formatExact(a: Rational): string {
  const v = toExact(a);
  return v.den === 1 ? String(v.num) : `${v.num}/${v.den}`;
}
/** The same, with a true minus sign (U+2212) for display in lessons. */
export const formatExactMath = (a: Rational): string => formatExact(a).replace(/^-/, '−');

/**
 * c12.20 (checkpoint 128) — an EXACT decimal, written as text. "0.1" is 1/10,
 * "−2.75" (or "-2.75") is −11/4. A JavaScript number is NOT accepted: 0.1 as a
 * binary float is 3602879701896397/36028797018963968, and inferring that the
 * author meant 1/10 would be a guess. Three cases stay distinct:
 *   * exact decimal intention     → exactFromDecimalString('0.1')
 *   * approximate numeric input   → coordinateGeometry.legacyApproximateRational (figure projection only)
 *   * a float passed to an exact interface → refused (NOT_INTEGER)
 * Plain positional notation only; exponents, separators and spaces are refused.
 */
export function exactFromDecimalString(text: string): Rational {
  if (typeof text !== 'string') throw new ExactRationalError('MALFORMED_RATIONAL', 'an exact decimal must be given as text');
  const m = /^([+\-−]?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!m) throw new ExactRationalError('MALFORMED_RATIONAL', `"${text}" is not a plain decimal`);
  const digits = BigInt(`${m[2]}${m[3] ?? ''}`);
  const scale = 10n ** BigInt((m[3] ?? '').length);
  return fromBig(m[1] === '-' || m[1] === '−' ? -digits : digits, scale);
}

/**
 * c12.22 (checkpoint 130) — EXACT SUM OF PRODUCTS: a₁b₁ + a₂b₂ + … + aₖbₖ.
 *
 * The row-by-column entry of a matrix product. Every product and every
 * partial sum is kept in BigInt (reduced by its gcd as it goes, so the
 * intermediates stay small), and the conversion back to safe integers
 * happens ONCE, after the whole sum. So a sum whose partial results would
 * overflow but whose final value fits is returned exactly —
 * MAX·2 + MAX·(−2) is 0 — and a final value that does not fit throws
 * OUT_OF_SAFE_RANGE. Nothing is ever rounded. The empty sum is 0.
 */
export function rSumOfProducts(pairs: ReadonlyArray<readonly [Rational, Rational]>): Rational {
  if (!Array.isArray(pairs)) throw new ExactRationalError('MALFORMED_RATIONAL', 'a sum of products needs an array of pairs');
  let n = 0n, d = 1n;
  // c12.23: an explicit index loop, so a hole in the term list or in a pair is reported, not skipped
  for (let t = 0; t < pairs.length; t++) {
    if (!(t in pairs)) throw new ExactRationalError('MALFORMED_RATIONAL', `term ${t + 1} is missing (a hole in the term list)`);
    const p = pairs[t];
    if (!Array.isArray(p) || p.length !== 2) throw new ExactRationalError('MALFORMED_RATIONAL', `term ${t + 1} must be a pair [a, b]`);
    if (!(0 in p) || !(1 in p)) throw new ExactRationalError('MALFORMED_RATIONAL', `term ${t + 1} has a missing factor`);
    const [an, ad] = big(p[0]); const [bn, bd] = big(p[1]);
    const tn = an * bn, td = ad * bd;
    n = n * td + tn * d; d = d * td;
    const g = bigGcd(n, d);
    if (g > 1n) { n /= g; d /= g; }
  }
  return fromBig(n, d);
}
