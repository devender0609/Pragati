// ===========================================================================
// v0.84.0-c11.10 checkpoint 81 — ORDERED PAIRS, RELATIONS AND FUNCTIONS.
//
// WHAT THIS BUILDS ON
//
// Sets come from `setTheory` (checkpoint 79) unchanged — there is no second
// set implementation here. A relation IS a subset of a Cartesian product, so
// it is built from those sets rather than from a parallel list of strings.
//
// WHAT IT DELIBERATELY DOES NOT DO
//
// It does not absorb `circularFunctions` (checkpoint 80). Those six functions
// carry exact trigonometric semantics — exact values, periods, branch-safe
// graphs — and flattening them into a generic callable would lose all of it.
// Instead a small CONTRACT is declared here that any function can satisfy:
// domain, range, evaluation, graphability. A compatibility test shows the
// circular functions already satisfy it without a line of them changing.
//
// THE DISTINCTIONS THIS MODULE EXISTS TO HOLD
//
//   * (a,b) is not {a,b}: order is identity, so (1,2) and (2,1) differ.
//   * A x B is not B x A, and equal cardinality proves nothing.
//   * codomain is declared; range is attained. They are not the same field.
//   * a function needs EXACTLY one image for EVERY element of its domain —
//     not at most one, not at least one.
//   * a domain is part of a function, not a remark beside it. Two rules that
//     agree everywhere they are both defined are still different functions
//     if their domains differ.
// ===========================================================================

import {
  type ExplicitSet, type Member, canonicalMembers, cardinality, isMember, setsEqual,
} from './setTheory';
// c12.19: exact affine maps use the shared exact Rational core directly. Before
// c12.19 they borrowed matrix.ts's arithmetic, which made function semantics
// depend on the matrix module and inherited its rounded-intermediate defect.
import {
  type Rational, exact as q, formatExact as formatRational, rAdd as qAdd, rDiv as qDiv, rEq as ratEq,
  rIsZero, rMul as qMul, rNeg as qNeg, toExact as toExactRational,
} from './exactRational';

// ---------------------------------------------------------------------------
// Ordered tuples. Order is identity.
// ---------------------------------------------------------------------------

/** An ordered tuple. Two tuples are equal only coordinate by coordinate. */
export type Tuple = { readonly coordinates: readonly Member[] };

export const tuple = (...coordinates: Member[]): Tuple => ({ coordinates });
export const pair = (a: Member, b: Member): Tuple => tuple(a, b);

export const tuplesEqual = (x: Tuple, y: Tuple): boolean =>
  x.coordinates.length === y.coordinates.length &&
  x.coordinates.every((c, i) => c === y.coordinates[i]);

export const formatTuple = (t: Tuple): string => `(${t.coordinates.join(', ')})`;

/**
 * The Cartesian product of two or more sets, as the set of tuples. Derived
 * from the factors — never authored — so duplicate roster entries in a factor
 * cannot produce duplicate tuples, because `canonicalMembers` removed them.
 */
export function cartesianProduct(...factors: ExplicitSet[]): Tuple[] {
  if (!factors.length) return [];
  return factors.reduce<Tuple[]>(
    (acc, f) =>
      acc.flatMap((t) => canonicalMembers(f).map((m) => tuple(...t.coordinates, m))),
    [tuple()]
  );
}

export const productCardinality = (...factors: ExplicitSet[]): number =>
  factors.reduce((n, f) => n * cardinality(f), 1);

export const inProduct = (t: Tuple, ...factors: ExplicitSet[]): boolean =>
  t.coordinates.length === factors.length &&
  t.coordinates.every((c, i) => isMember(factors[i], c));

/** Whether two products contain the same tuples. Usually false when swapped. */
export const productsEqual = (a: Tuple[], b: Tuple[]): boolean =>
  a.length === b.length && a.every((t) => b.some((u) => tuplesEqual(t, u)));

// ---------------------------------------------------------------------------
// Relations: a subset of A x B, with A and B carried, not inferred.
// ---------------------------------------------------------------------------

export type Relation = {
  id: string;
  label: string;
  /** The set the relation is FROM. */
  source: ExplicitSet;
  /** The set the relation is TO. This is the codomain. */
  target: ExplicitSet;
  pairs: Tuple[];
};

export const relation = (
  id: string, label: string, source: ExplicitSet, target: ExplicitSet, pairs: Tuple[]
): Relation => ({ id, label, source, target, pairs });

/** Every pair must lie inside A x B. A stray pair is a defect, not a quirk. */
export function validateRelation(r: Relation): string[] {
  const e: string[] = [];
  for (const p of r.pairs) {
    if (p.coordinates.length !== 2) {
      e.push(`${formatTuple(p)} is not an ordered pair`); continue;
    }
    if (!isMember(r.source, p.coordinates[0])) {
      e.push(`${formatTuple(p)} has a first coordinate outside ${r.source.label}`);
    }
    if (!isMember(r.target, p.coordinates[1])) {
      e.push(`${formatTuple(p)} has a second coordinate outside ${r.target.label}`);
    }
  }
  return e;
}

const derivedSet = (id: string, label: string, members: Member[]): ExplicitSet =>
  ({ kind: 'explicit', id, label, members });

/** The first coordinates that actually appear. Derived, never authored. */
export const relationDomain = (r: Relation): ExplicitSet =>
  derivedSet(`${r.id}_dom`, `domain of ${r.label}`, r.pairs.map((p) => p.coordinates[0]));

/** The declared target set. Not the same thing as the range. */
export const relationCodomain = (r: Relation): ExplicitSet => r.target;

/** The second coordinates that actually appear. A subset of the codomain. */
export const relationRange = (r: Relation): ExplicitSet =>
  derivedSet(`${r.id}_ran`, `range of ${r.label}`, r.pairs.map((p) => p.coordinates[1]));

/** True when some element of the codomain is never reached. */
export const rangeIsProperSubsetOfCodomain = (r: Relation): boolean =>
  cardinality(relationRange(r)) < cardinality(relationCodomain(r));

// ---------------------------------------------------------------------------
// Functions. The exactly-one rule is enforced, not described.
// ---------------------------------------------------------------------------

export type FunctionCheck = {
  isFunction: boolean;
  /** Elements of the source with no image at all. */
  unmapped: Member[];
  /** Elements of the source with more than one image. */
  multiplyMapped: Array<{ input: Member; images: Member[] }>;
};

export function checkFunction(r: Relation): FunctionCheck {
  const unmapped: Member[] = [];
  const multiplyMapped: Array<{ input: Member; images: Member[] }> = [];
  for (const a of canonicalMembers(r.source)) {
    const images = r.pairs.filter((p) => p.coordinates[0] === a).map((p) => p.coordinates[1]);
    const distinct = [...new Set(images)];
    if (distinct.length === 0) unmapped.push(a);
    else if (distinct.length > 1) multiplyMapped.push({ input: a, images: distinct });
  }
  return { isFunction: !unmapped.length && !multiplyMapped.length, unmapped, multiplyMapped };
}

/** Why a relation fails to be a function, in words a lesson can use. */
export function functionFailureReason(r: Relation): string | null {
  const c = checkFunction(r);
  if (c.isFunction) return null;
  if (c.unmapped.length) {
    return `${c.unmapped[0]} belongs to ${r.source.label} but has no image, so not every element is assigned one`;
  }
  const m = c.multiplyMapped[0];
  return `${m.input} is assigned ${m.images.join(' and ')}, so it has more than one image`;
}

/** Many-to-one is allowed, and this says so explicitly. */
export const isManyToOne = (r: Relation): boolean => {
  const images = r.pairs.map((p) => p.coordinates[1]);
  return checkFunction(r).isFunction && new Set(images).size < images.length;
};

// ---------------------------------------------------------------------------
// Real functions. A domain is part of the function.
// ---------------------------------------------------------------------------

/**
 * The general contract. `circularFunctions` already satisfies this shape
 * without being changed; a compatibility test checks that rather than this
 * module reaching in and rewriting it.
 */
export type RealFunctionContract = {
  name: string;
  /** Whether a real number lies in the domain. */
  inDomain: (x: number) => boolean;
  /** The value, or null when the argument is outside the domain. */
  evaluate: (x: number) => number | null;
  domainDescription: string;
  rangeDescription: string;
};

export type FunctionFamily =
  | 'constant' | 'identity' | 'polynomial' | 'rational'
  | 'modulus' | 'signum' | 'exponential' | 'logarithmic' | 'greatest_integer';

export type RealFunction = RealFunctionContract & {
  family: FunctionFamily;
  rule: string;
  /** Arguments inside a plotted range where the function has no value. */
  excluded: (from: number, to: number) => number[];
  /** True where the family's graph genuinely jumps rather than flowing. */
  stepwise: boolean;
};

const ALL_REALS = 'all real numbers';

export function constantFunction(c: number): RealFunction {
  return { name: `constant ${c}`, family: 'constant', rule: `f(x) = ${c}`,
    inDomain: () => true, evaluate: () => c, excluded: () => [],
    domainDescription: ALL_REALS, rangeDescription: `{${c}}`, stepwise: false };
}

export function identityFunction(): RealFunction {
  return { name: 'identity', family: 'identity', rule: 'f(x) = x',
    inDomain: () => true, evaluate: (x) => x, excluded: () => [],
    domainDescription: ALL_REALS, rangeDescription: ALL_REALS, stepwise: false };
}

/** Coefficients highest power first, so [1,0,-1] is x squared minus 1. */
export function polynomialFunction(coefficients: number[], rule: string): RealFunction {
  const evaluate = (x: number) => coefficients.reduce((acc, c) => acc * x + c, 0);
  return { name: 'polynomial', family: 'polynomial', rule,
    inDomain: () => true, evaluate, excluded: () => [],
    domainDescription: ALL_REALS, rangeDescription: 'depends on the polynomial', stepwise: false };
}

/**
 * A rational function excludes the zeros of its denominator STRUCTURALLY.
 * The restriction is in `inDomain`, not appended to the prose.
 */
export function rationalFunction(
  numerator: (x: number) => number, denominator: (x: number) => number,
  rule: string, excludedPoints: number[], rangeDescription = ALL_REALS
): RealFunction {
  const inDomain = (x: number) => !excludedPoints.some((e) => Math.abs(x - e) < 1e-9);
  return { name: 'rational', family: 'rational', rule, inDomain,
    evaluate: (x) => (inDomain(x) ? numerator(x) / denominator(x) : null),
    excluded: (from, to) => excludedPoints.filter((e) => e >= from && e <= to),
    domainDescription: `all real numbers except ${excludedPoints.join(', ')}`,
    rangeDescription, stepwise: false };
}

export function modulusFunction(): RealFunction {
  return { name: 'modulus', family: 'modulus', rule: 'f(x) = |x|',
    inDomain: () => true, evaluate: (x) => Math.abs(x), excluded: () => [],
    domainDescription: ALL_REALS, rangeDescription: 'all non-negative real numbers', stepwise: false };
}

/** The source convention: minus one below zero, zero at zero, one above. */
export function signumFunction(): RealFunction {
  return { name: 'signum', family: 'signum', rule: 'f(x) = \u22121 for x < 0, 0 for x = 0, 1 for x > 0',
    inDomain: () => true, evaluate: (x) => (x < 0 ? -1 : x > 0 ? 1 : 0), excluded: () => [],
    domainDescription: ALL_REALS, rangeDescription: '{\u22121, 0, 1}', stepwise: true };
}

export function exponentialFunction(base = Math.E, rule = 'f(x) = e^x'): RealFunction {
  return { name: 'exponential', family: 'exponential', rule,
    inDomain: () => true, evaluate: (x) => base ** x, excluded: () => [],
    domainDescription: ALL_REALS, rangeDescription: 'all positive real numbers', stepwise: false };
}

/** Logarithm excludes every non-positive argument, structurally. */
export function logarithmicFunction(base = Math.E, rule = 'f(x) = log x'): RealFunction {
  const inDomain = (x: number) => x > 0;
  return { name: 'logarithmic', family: 'logarithmic', rule, inDomain,
    evaluate: (x) => (inDomain(x) ? Math.log(x) / Math.log(base) : null),
    excluded: () => [],
    domainDescription: 'all positive real numbers', rangeDescription: ALL_REALS, stepwise: false };
}

export function greatestIntegerFunction(): RealFunction {
  return { name: 'greatest integer', family: 'greatest_integer', rule: 'f(x) = [x]',
    inDomain: () => true, evaluate: (x) => Math.floor(x), excluded: () => [],
    domainDescription: ALL_REALS, rangeDescription: 'all integers', stepwise: true };
}

// ---------------------------------------------------------------------------
// Graphs. Branch-safe, like the trigonometric graphs, for the same reason.
// ---------------------------------------------------------------------------

export type FunctionBranch = { points: Array<{ x: number; y: number }> };

export type RealFunctionGraph = {
  type: 'real_function_graph';
  id: string;
  functionName: string;
  rule: string;
  from: number;
  to: number;
  branches: FunctionBranch[];
  /** Arguments inside the range where the function has no value. */
  breaks: number[];
  altText: string;
  caption: string;
  status: 'verified' | 'unverified';
};

export function sampleFunction(
  f: RealFunction, from: number, to: number, step = 0.05, clamp = 10
): { branches: FunctionBranch[]; breaks: number[] } {
  const branches: FunctionBranch[] = [];
  const breaks = f.excluded(from, to);
  let current: Array<{ x: number; y: number }> = [];
  let lastY: number | null = null;
  for (let x = from; x <= to + 1e-9; x += step) {
    const rx = Number(x.toFixed(10));
    const y = f.evaluate(rx);
    // Leave the domain, exceed the plot, or jump: each ends the branch.
    const jumped = f.stepwise && lastY !== null && y !== null && Math.abs(y - lastY) > 1e-9;
    if (y === null || Math.abs(y) > clamp || jumped) {
      if (current.length) { branches.push({ points: current }); current = []; }
      if (y === null || Math.abs(y) > clamp) { lastY = null; continue; }
    }
    current.push({ x: rx, y: Number(y.toFixed(10)) });
    lastY = y;
  }
  if (current.length) branches.push({ points: current });
  return { branches, breaks };
}

export function buildFunctionGraph(
  id: string, f: RealFunction, from: number, to: number, altText: string
): RealFunctionGraph {
  const { branches, breaks } = sampleFunction(f, from, to);
  return { type: 'real_function_graph', id, functionName: f.name, rule: f.rule,
    from, to, branches, breaks, altText, caption: altText, status: 'verified' };
}

export function validateFunctionGraph(g: RealFunctionGraph, f: RealFunction): string[] {
  const e: string[] = [];
  if (!g.branches.length) e.push('the graph has no sampled points');
  for (const b of g.branches) {
    for (const p of b.points) {
      if (!f.inDomain(p.x)) { e.push(`a plotted point at ${p.x} is outside the domain`); continue; }
      const y = f.evaluate(p.x);
      if (y === null || Math.abs(y - p.y) > 1e-6) {
        e.push(`a plotted point at ${p.x} does not come from ${f.name}`);
      }
    }
    for (const br of g.breaks) {
      if (b.points.some((p) => p.x < br) && b.points.some((p) => p.x > br)) {
        e.push(`a branch crosses the excluded argument at ${br}`);
      }
    }
  }
  if (f.stepwise && g.branches.length < 2) {
    e.push(`${f.name} jumps, so its graph must be drawn in separate pieces`);
  }
  if (!g.altText.trim()) e.push('altText is required');
  return e;
}

// ---------------------------------------------------------------------------
// Algebra of functions. The domain of the result is DERIVED.
// ---------------------------------------------------------------------------

export type Operation = 'sum' | 'difference' | 'product' | 'quotient';
const SYMBOL: Record<Operation, string> = { sum: '+', difference: '\u2212', product: '\u00d7', quotient: '/' };

/**
 * Pointwise operations. The domain of a sum, difference or product is the
 * intersection of the two domains; a quotient removes in addition every
 * argument where the divisor is zero. That restriction lives in `inDomain`,
 * so it cannot be lost by someone rewriting the prose.
 */
export function combine(
  op: Operation, f: RealFunction, g: RealFunction, zerosOfG: number[] = []
): RealFunction {
  const base = (x: number) => f.inDomain(x) && g.inDomain(x);
  const inDomain = op === 'quotient'
    ? (x: number) => base(x) && !zerosOfG.some((z) => Math.abs(x - z) < 1e-9)
    : base;
  const evaluate = (x: number): number | null => {
    if (!inDomain(x)) return null;
    const a = f.evaluate(x), b = g.evaluate(x);
    if (a === null || b === null) return null;
    switch (op) {
      case 'sum': return a + b;
      case 'difference': return a - b;
      case 'product': return a * b;
      case 'quotient': return a / b;
    }
  };
  const extra = op === 'quotient' && zerosOfG.length
    ? `, and excluding ${zerosOfG.join(', ')} where the divisor is zero` : '';
  return {
    name: `${f.name} ${SYMBOL[op]} ${g.name}`, family: 'rational',
    rule: `(${f.rule.replace('f(x) = ', '')}) ${SYMBOL[op]} (${g.rule.replace('f(x) = ', '')})`,
    inDomain, evaluate,
    excluded: (from, to) => [
      ...f.excluded(from, to), ...g.excluded(from, to),
      ...(op === 'quotient' ? zerosOfG.filter((z) => z >= from && z <= to) : []),
    ],
    domainDescription: `where both ${f.name} and ${g.name} are defined${extra}`,
    rangeDescription: 'depends on the operands', stepwise: f.stepwise || g.stepwise,
  };
}

// ---------------------------------------------------------------------------
// Composition. Separate, because the curriculum treats it separately.
// ---------------------------------------------------------------------------

/**
 * g after f. An argument belongs to the domain only when x is in the domain
 * of f AND f(x) is in the domain of g — the second condition is the one a
 * careless implementation drops.
 */
export function compose(g: RealFunction, f: RealFunction): RealFunction {
  const inDomain = (x: number) => {
    if (!f.inDomain(x)) return false;
    const inner = f.evaluate(x);
    return inner !== null && g.inDomain(inner);
  };
  return {
    name: `${g.name} after ${f.name}`, family: 'rational',
    rule: `(${g.name} \u2218 ${f.name})(x) = ${g.name}(${f.name}(x))`,
    inDomain,
    evaluate: (x) => {
      if (!inDomain(x)) return null;
      const inner = f.evaluate(x);
      return inner === null ? null : g.evaluate(inner);
    },
    excluded: (from, to) => f.excluded(from, to),
    domainDescription: `the arguments x where f is defined and f(x) lies in the domain of ${g.name}`,
    rangeDescription: 'depends on both functions', stepwise: f.stepwise || g.stepwise,
  };
}

/** Whether two compositions agree on a sample. Used to show order matters. */
export function compositionsAgree(a: RealFunction, b: RealFunction, xs: number[]): boolean {
  return xs.every((x) => {
    const u = a.evaluate(x), v = b.evaluate(x);
    if (u === null || v === null) return u === v;
    return Math.abs(u - v) < 1e-9;
  });
}

export { canonicalMembers, cardinality, setsEqual };

// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — FINITE COMPOSITION (C12-REL-05).
//
// The SAME composition semantics as `compose` above, applied to functions
// given as relations between finite sets — the setting of Class 12 §1.4 and
// its arrow diagram. It is built on `Relation` and `checkFunction` from this
// module, so a composite is itself a Relation and every Class 11 check
// (domain, range, exactly-one-image) applies to it unchanged. No second
// function model is introduced.
//
// THE RULE, as `compose` states it for real functions: x is in the domain of
// g ∘ f exactly when f(x) exists AND f(x) lies in the domain of g. Here every
// element of A has an image (f is a function on A), so g ∘ f is defined on
// the whole of A exactly when the RANGE of f lies inside the domain of g. If
// any image escapes, the composite is refused and the escaping element is
// named — it is not quietly defined on a smaller set. (c12.17: the smaller
// set is available EXPLICITLY through composeFiniteOnNaturalDomain below.)
// ===========================================================================

/** The image of a under a finite function, or null if a has none. */
export function imageOf(f: Relation, a: Member): Member | null {
  const hit = f.pairs.find((p) => p.coordinates[0] === a);
  return hit ? hit.coordinates[1] : null;
}

export type FiniteComposition =
  | { ok: true; composite: Relation }
  | { ok: false; reason: 'NOT_A_FUNCTION'; which: 'f' | 'g'; detail: string }
  | { ok: false; reason: 'RANGE_OUTSIDE_DOMAIN'; element: Member; image: Member; detail: string };

/**
 * g ∘ f for functions f: A → B and g: B' → C on finite sets. Defined when
 * every image f(a) lies in B' (the domain of g); the result maps A to C.
 */
export function composeFinite(g: Relation, f: Relation, label?: string): FiniteComposition {
  for (const [which, h] of [['f', f], ['g', g]] as const) {
    const why = functionFailureReason(h);
    if (why) return { ok: false, reason: 'NOT_A_FUNCTION', which, detail: why };
  }
  const pairs: Tuple[] = [];
  for (const a of canonicalMembers(f.source)) {
    const b = imageOf(f, a)!;
    if (!isMember(g.source, b)) {
      return {
        ok: false, reason: 'RANGE_OUTSIDE_DOMAIN', element: a, image: b,
        detail: `${f.label} sends ${a} to ${b}, which is not in the domain of ${g.label}, so ${g.label}(${f.label}(${a})) has no value`,
      };
    }
    pairs.push(pair(a, imageOf(g, b)!));
  }
  return {
    ok: true,
    composite: relation(`${g.id}_o_${f.id}`, label ?? `${g.label} ∘ ${f.label}`, f.source, g.target, pairs),
  };
}

/**
 * v0.84.0-c12.17 checkpoint 125 — COMPOSITION ON A RESTRICTED DOMAIN.
 *
 * `composeFinite` answers "is g ∘ f defined on the WHOLE domain of f?" and
 * refuses when an image escapes. That is the textbook's g ∘ f : A → C, but it
 * is not the whole story: g ∘ f is still a perfectly good function on the
 * set of elements whose image DOES lie in the domain of g — the same natural
 * domain `compose` uses for real functions (where log(x − 3) is defined for
 * x > 3). This makes that restriction explicit instead of quiet: the
 * escaping elements are named, and the composite says which set it is on.
 */
export type RestrictedComposition =
  | { ok: true; domain: Member[]; excluded: Array<{ element: Member; image: Member }>; composite: Relation | null }
  | { ok: false; reason: 'NOT_A_FUNCTION'; which: 'f' | 'g'; detail: string };

/** The largest subset of the domain of f on which g ∘ f is defined, and the composite there. */
export function composeFiniteOnNaturalDomain(g: Relation, f: Relation): RestrictedComposition {
  for (const [which, h] of [['f', f], ['g', g]] as const) {
    const why = functionFailureReason(h);
    if (why) return { ok: false, reason: 'NOT_A_FUNCTION', which, detail: why };
  }
  const domain: Member[] = [];
  const excluded: Array<{ element: Member; image: Member }> = [];
  const pairs: Tuple[] = [];
  for (const a of canonicalMembers(f.source)) {
    const b = imageOf(f, a)!;
    if (isMember(g.source, b)) { domain.push(a); pairs.push(pair(a, imageOf(g, b)!)); } else excluded.push({ element: a, image: b });
  }
  const D = derivedSet(`${g.id}_o_${f.id}_dom`, `{${domain.join(', ')}}`, domain);
  return {
    ok: true, domain, excluded,
    // An empty natural domain gives no function worth naming.
    composite: domain.length ? relation(`${g.id}_o_${f.id}_restricted`, `${g.label} ∘ ${f.label}`, D, g.target, pairs) : null,
  };
}

/** Whether two finite functions with the same domain assign the same image everywhere. */
export function finiteFunctionsAgree(a: Relation, b: Relation): boolean {
  if (!setsEqual(a.source, b.source)) return false;
  return canonicalMembers(a.source).every((x) => imageOf(a, x) === imageOf(b, x));
}

/** The arrow diagram of Fig 1.5: three sets, the maps f and g, and g ∘ f. */
export type CompositionDiagramSpec = {
  type: 'composition_diagram';
  status: 'concept_specific';
  id: string;
  f: Relation;
  g: Relation;
  /** Draw the composite arrows A → C as well. Refused when g ∘ f does not exist. */
  showComposite: boolean;
  /** One element of A whose path x → f(x) → g(f(x)) is emphasised. */
  trace?: Member;
  caption: string;
  altText: string;
};

export function compositionDiagram(
  id: string, f: Relation, g: Relation,
  opts: Partial<Omit<CompositionDiagramSpec, 'type' | 'status' | 'id' | 'f' | 'g'>> = {},
): CompositionDiagramSpec {
  return {
    type: 'composition_diagram', status: 'concept_specific', id, f, g,
    showComposite: opts.showComposite ?? true, trace: opts.trace,
    caption: opts.caption ?? '', altText: opts.altText ?? '',
  };
}

export function validateCompositionDiagram(s: CompositionDiagramSpec): string[] {
  const e: string[] = [];
  e.push(...validateRelation(s.f).map((x) => `f: ${x}`));
  e.push(...validateRelation(s.g).map((x) => `g: ${x}`));
  const c = composeFinite(s.g, s.f);
  if (s.showComposite && !c.ok) e.push(`the diagram draws g ∘ f, but it does not exist: ${c.detail}`);
  if (s.trace !== undefined && !isMember(s.f.source, s.trace)) e.push(`the traced element ${s.trace} is not in the domain of f`);
  if (!s.altText.trim()) e.push('altText is required');
  return e;
}

// ===========================================================================
// v0.84.0-c12.18 checkpoint 126 — RELATION PROPERTIES, EQUIVALENCE CLASSES,
// ONE-ONE / ONTO / BIJECTIVE AND INVERSES (C12-REL-01 … REL-04, REL-06).
//
// Built on the SAME `Relation` (a subset of A × B with A and B carried) and
// the SAME `checkFunction`; no second relation or function model exists.
//
// RULES
//   * Properties are RELATIVE TO A STATED SET. Reflexive, symmetric,
//     transitive and equivalence are asked only of a relation ON ONE SET
//     (source and target the same explicit set). A relation from A to a
//     different B is refused with NOT_ON_ONE_SET, never classified.
//   * Malformed input is refused, never repaired: a non-pair, a pair outside
//     A × B, or a set that is not explicit throws RelationModelError.
//   * NORMALISATION (documented, deliberate): a relation is a SET of pairs, so
//     a pair written twice is the same pair. Repetition never changes a
//     verdict, and `distinctPairs` exposes the normalised list. This is the
//     only normalisation; nothing else is silently discarded.
//   * A function is never coerced: a relation that gives some element two
//     images, or none, is refused by injectivity, surjectivity and inverse
//     with NOT_A_FUNCTION.
//   * The codomain is DECLARED (the relation's target). Onto is decided
//     against that set; it is never inferred from the formula or the range.
//   * An inverse is built only for a bijection. Otherwise the refusal names
//     the reason and a witness.
//   * Every verdict on a FINITE set is decided by checking every element or
//     every pair. For real functions on infinite domains this module decides
//     nothing by sampling: only the exact affine maps below are decided
//     (their algebra is exact), and other real-function claims are authored
//     arguments that carry their own reasoning.
// ===========================================================================

export type RelationModelErrorCode = 'NOT_EXPLICIT_SET' | 'NOT_A_PAIR' | 'OUTSIDE_PRODUCT' | 'NOT_ON_ONE_SET' | 'NOT_A_FUNCTION' | 'NOT_IN_SET' | 'NOT_EQUIVALENCE';

export class RelationModelError extends Error {
  constructor(public readonly code: RelationModelErrorCode, message: string) {
    super(`${code}: ${message}`);
    this.name = 'RelationModelError';
  }
}

/** A relation from a set to ITSELF: the only setting in which reflexive, symmetric and transitive are asked. */
export const relationOn = (id: string, label: string, A: ExplicitSet, pairs: Tuple[]): Relation => relation(id, label, A, A, pairs);

function requireWellFormed(r: Relation): void {
  for (const s of [r.source, r.target]) {
    if ((s as { kind?: string }).kind !== 'explicit') throw new RelationModelError('NOT_EXPLICIT_SET', `${s.label} is not an explicit finite set`);
    // c12.19: the TypeScript type is not a runtime check — a set without a member list is refused, not crashed on
    if (!Array.isArray((s as { members?: unknown }).members)) throw new RelationModelError('NOT_EXPLICIT_SET', `${s.label} has no member list`);
  }
  if (!Array.isArray(r.pairs)) throw new RelationModelError('NOT_A_PAIR', `${r.label} has no list of pairs`);
  for (const p of r.pairs as unknown[]) {
    // c12.19: a pair must be { coordinates: [a, b] }; a bare array or other value is refused with a code
    const c = (p as { coordinates?: unknown } | null)?.coordinates;
    if (!Array.isArray(c)) throw new RelationModelError('NOT_A_PAIR', `${JSON.stringify(p)} is not an ordered pair`);
    if (c.length !== 2) throw new RelationModelError('NOT_A_PAIR', `${formatTuple(p as Tuple)} is not an ordered pair`);
  }
  const bad = validateRelation(r);
  if (bad.length) throw new RelationModelError('OUTSIDE_PRODUCT', bad[0]);
}

function requireOnOneSet(r: Relation): void {
  requireWellFormed(r);
  if (!setsEqual(r.source, r.target)) {
    throw new RelationModelError('NOT_ON_ONE_SET', `${r.label} goes from ${r.source.label} to ${r.target.label}; reflexive, symmetric and transitive are defined only for a relation on one set`);
  }
}

const has = (r: Relation, a: Member, b: Member): boolean => r.pairs.some((p) => p.coordinates[0] === a && p.coordinates[1] === b);

/** The pairs of R with repetition removed (a relation is a set of pairs). Order: first appearance. */
export function distinctPairs(r: Relation): Tuple[] {
  const out: Tuple[] = [];
  for (const p of r.pairs) if (!out.some((q_) => tuplesEqual(p, q_))) out.push(p);
  return out;
}

export type PropertyVerdict<W> =
  | { holds: true; vacuous: boolean; checked: number }
  | { holds: false; witness: W; checked: number };

/** Empty: no pair at all. */
export function isEmptyRelation(r: Relation): boolean {
  requireWellFormed(r);
  return r.pairs.length === 0;
}

/** Universal: every pair of A × A (or A × B) is in R. */
export function isUniversalRelation(r: Relation): boolean {
  requireWellFormed(r);
  return cartesianProduct(r.source, r.target).every((t) => has(r, t.coordinates[0], t.coordinates[1]));
}

/** Reflexive on A: (a, a) ∈ R for EVERY a in A. The witness is an a whose (a, a) is missing. */
export function checkReflexive(r: Relation): PropertyVerdict<{ element: Member }> {
  requireOnOneSet(r);
  const A = canonicalMembers(r.source);
  for (const a of A) if (!has(r, a, a)) return { holds: false, witness: { element: a }, checked: A.length };
  return { holds: true, vacuous: A.length === 0, checked: A.length };
}

/** Symmetric: (a, b) ∈ R ⇒ (b, a) ∈ R. The witness is a pair whose reverse is missing. */
export function checkSymmetric(r: Relation): PropertyVerdict<{ pair: [Member, Member] }> {
  requireOnOneSet(r);
  const P = distinctPairs(r);
  for (const p of P) {
    const [a, b] = p.coordinates;
    if (!has(r, b, a)) return { holds: false, witness: { pair: [a, b] }, checked: P.length };
  }
  return { holds: true, vacuous: P.length === 0, checked: P.length };
}

/**
 * Transitive: (a, b) ∈ R and (b, c) ∈ R ⇒ (a, c) ∈ R. EVERY composable pair
 * of pairs is checked (a chain), including chains through the same element
 * such as (a, a), (a, c). Vacuous when R contains no chain at all.
 */
export function checkTransitive(r: Relation): PropertyVerdict<{ first: [Member, Member]; second: [Member, Member]; missing: [Member, Member] }> {
  requireOnOneSet(r);
  const P = distinctPairs(r);
  let chains = 0;
  for (const p of P) {
    for (const q_ of P) {
      if (p.coordinates[1] !== q_.coordinates[0]) continue;
      chains += 1;
      const [a, b] = p.coordinates; const c = q_.coordinates[1];
      if (!has(r, a, c)) return { holds: false, witness: { first: [a, b], second: [b, c], missing: [a, c] }, checked: chains };
    }
  }
  return { holds: true, vacuous: chains === 0, checked: chains };
}

/** Every property at once. The properties are NOT exclusive: a relation may have several, all, or none. */
export type RelationClassification = {
  empty: boolean; universal: boolean; reflexive: boolean; symmetric: boolean; transitive: boolean; equivalence: boolean;
};
export function classifyRelation(r: Relation): RelationClassification {
  requireOnOneSet(r);
  const reflexive = checkReflexive(r).holds, symmetric = checkSymmetric(r).holds, transitive = checkTransitive(r).holds;
  return { empty: isEmptyRelation(r), universal: isUniversalRelation(r), reflexive, symmetric, transitive, equivalence: reflexive && symmetric && transitive };
}

/** The equivalence class [a] = { b ∈ A : (a, b) ∈ R }, asked only of an equivalence relation. */
export function equivalenceClassOf(r: Relation, a: Member): Member[] {
  const c = classifyRelation(r);
  if (!c.equivalence) throw new RelationModelError('NOT_EQUIVALENCE', `${r.label} is not an equivalence relation, so it has no equivalence classes`);
  if (!isMember(r.source, a)) throw new RelationModelError('NOT_IN_SET', `${a} is not in ${r.source.label}`);
  return canonicalMembers(r.source).filter((b) => has(r, a, b));
}

export type EquivalenceClasses =
  | { ok: true; classes: Array<{ representative: Member; members: Member[] }> }
  | { ok: false; failing: Array<'reflexive' | 'symmetric' | 'transitive'> };

/** The distinct classes, each named by its least member. Refused (with the failing properties) unless R is an equivalence. */
export function equivalenceClasses(r: Relation): EquivalenceClasses {
  const c = classifyRelation(r);
  if (!c.equivalence) {
    return { ok: false, failing: (['reflexive', 'symmetric', 'transitive'] as const).filter((k) => !c[k]) };
  }
  const classes: Array<{ representative: Member; members: Member[] }> = [];
  for (const a of canonicalMembers(r.source)) {
    if (classes.some((k) => k.members.includes(a))) continue;
    classes.push({ representative: a, members: equivalenceClassOf(r, a) });
  }
  return { ok: true, classes };
}

/**
 * Whether a family of subsets is a partition of A: no part empty, any two
 * parts identical or disjoint (here: distinct parts disjoint), and together
 * they cover A. Checked from the definition, independently of how the parts
 * were produced.
 */
export function isPartitionOf(parts: Member[][], A: ExplicitSet): boolean {
  const all = canonicalMembers(A);
  if (parts.some((p) => p.length === 0)) return false;
  if (parts.some((p) => p.some((m) => !all.includes(m)))) return false;
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) if (parts[i].some((m) => parts[j].includes(m))) return false;
  }
  return all.every((m) => parts.some((p) => p.includes(m)));
}

// ---------------------------------------------------------------------------
// One-one, onto, bijective, inverse (finite functions).
// ---------------------------------------------------------------------------

function requireFunction(f: Relation): void {
  requireWellFormed(f);
  const why = functionFailureReason(f);
  if (why) throw new RelationModelError('NOT_A_FUNCTION', `${f.label} is not a function: ${why}`);
}

/** One-one: distinct inputs have distinct images. The witness is two inputs sharing an image. */
export function checkInjective(f: Relation): PropertyVerdict<{ inputs: [Member, Member]; image: Member }> {
  requireFunction(f);
  const X = canonicalMembers(f.source);
  for (let i = 0; i < X.length; i++) {
    for (let j = i + 1; j < X.length; j++) {
      const y = imageOf(f, X[i]);
      if (y === imageOf(f, X[j])) return { holds: false, witness: { inputs: [X[i], X[j]], image: y! }, checked: X.length };
    }
  }
  return { holds: true, vacuous: X.length < 2, checked: X.length };
}

/** Onto the DECLARED codomain: every element of the target is an image. The witness lists the elements missed. */
export function checkSurjective(f: Relation): PropertyVerdict<{ missed: Member[] }> {
  requireFunction(f);
  const Y = canonicalMembers(f.target);
  const missed = Y.filter((y) => !f.pairs.some((p) => p.coordinates[1] === y));
  return missed.length ? { holds: false, witness: { missed }, checked: Y.length } : { holds: true, vacuous: Y.length === 0, checked: Y.length };
}

export type FunctionClassification = { injective: boolean; surjective: boolean; bijective: boolean };
export function classifyFunction(f: Relation): FunctionClassification {
  const injective = checkInjective(f).holds, surjective = checkSurjective(f).holds;
  return { injective, surjective, bijective: injective && surjective };
}

/** The same rule with a different declared codomain: a new function (onto may change). */
export const withCodomain = (f: Relation, Y: ExplicitSet, id = `${f.id}_to_${Y.id}`): Relation => relation(id, f.label, f.source, Y, f.pairs);

/** The identity function on A. */
export const identityOn = (A: ExplicitSet, label = `I_${A.label}`): Relation =>
  relation(`id_${A.id}`, label, A, A, canonicalMembers(A).map((a) => pair(a, a)));

/** The reverse (converse) relation: every pair turned round. It always exists, but it is a function only when f is a bijection. */
export const reverseRelation = (r: Relation, label = `${r.label} reversed`): Relation =>
  relation(`${r.id}_rev`, label, r.target, r.source, r.pairs.map((p) => pair(p.coordinates[1], p.coordinates[0])));

export type InverseResult =
  | { ok: true; inverse: Relation }
  | { ok: false; reason: 'NOT_INJECTIVE'; inputs: [Member, Member]; image: Member }
  | { ok: false; reason: 'NOT_SURJECTIVE'; missed: Member[] };

/**
 * f⁻¹ : Y → X, built only when f : X → Y is a bijection, as the reverse
 * relation. A non-function is refused by throwing (NOT_A_FUNCTION); a
 * function that is not one-one or not onto is refused with a witness.
 */
export function inverseOf(f: Relation, label = `${f.label}⁻¹`): InverseResult {
  const inj = checkInjective(f);
  if (!inj.holds) return { ok: false, reason: 'NOT_INJECTIVE', inputs: inj.witness.inputs, image: inj.witness.image };
  const sur = checkSurjective(f);
  if (!sur.holds) return { ok: false, reason: 'NOT_SURJECTIVE', missed: sur.witness.missed };
  return { ok: true, inverse: reverseRelation(f, label) };
}

/** Both identities, each on its own set: f⁻¹ ∘ f = I_X and f ∘ f⁻¹ = I_Y. */
export function inverseIdentitiesHold(f: Relation, g: Relation): { onX: boolean; onY: boolean } {
  const gf = composeFinite(g, f), fg = composeFinite(f, g);
  return {
    onX: gf.ok && finiteFunctionsAgree(gf.composite, identityOn(f.source)),
    onY: fg.ok && finiteFunctionsAgree(fg.composite, identityOn(f.target)),
  };
}

// ---------------------------------------------------------------------------
// Exact affine maps x ↦ a·x + b on R (a, b rational). Their one-one, onto
// and inverse questions are decided EXACTLY by algebra, for every real x —
// no sampling: f(x₁) = f(x₂) ⇔ a(x₁ − x₂) = 0, so f is one-one iff a ≠ 0;
// y = ax + b is solved by x = (y − b)/a, so f is onto R iff a ≠ 0.
// ---------------------------------------------------------------------------

export type AffineMap = { readonly a: Rational; readonly b: Rational };
/**
 * c12.19: coefficients are validated and normalized by the exact core, so a
 * malformed coefficient is refused when the map is built, not later.
 */
export const affine = (a: Rational, b: Rational): AffineMap => Object.freeze({ a: toExactRational(a), b: toExactRational(b) });
export const affineApply = (f: AffineMap, x: Rational): Rational => qAdd(qMul(f.a, x), f.b);
/** g ∘ f for affine maps: g(f(x)) = g.a·(f.a·x + f.b) + g.b, exactly. */
export const affineCompose = (g: AffineMap, f: AffineMap): AffineMap => affine(qMul(g.a, f.a), qAdd(qMul(g.a, f.b), g.b));
export const affineIsIdentity = (f: AffineMap): boolean => ratEq(f.a, q(1)) && rIsZero(f.b);
/** One-one and onto R exactly when a ≠ 0 (proof in the header). */
export const affineIsBijectionOfR = (f: AffineMap): boolean => !rIsZero(f.a);
/** f⁻¹(y) = (y − b)/a, defined only when a ≠ 0. */
export function affineInverse(f: AffineMap): AffineMap | null {
  if (!affineIsBijectionOfR(f)) return null;
  const inv = qDiv(q(1), f.a);
  return affine(inv, qNeg(qMul(f.b, inv)));
}
export function formatAffine(f: AffineMap, v = 'x'): string {
  const a = f.a, b = f.b;
  const aPart = ratEq(a, q(1)) ? v : ratEq(a, q(-1)) ? `−${v}` : a.num === 0 ? '' : a.den === 1 ? `${formatRational(a).replace('-', '−')}${v}` : `(${formatRational(a).replace('-', '−')})${v}`;
  if (b.num === 0) return aPart || '0';
  const bAbs = formatRational(b.num < 0 ? qNeg(b) : b);
  if (!aPart) return formatRational(b).replace('-', '−');
  return `${aPart} ${b.num < 0 ? '−' : '+'} ${bAbs}`;
}

// ---------------------------------------------------------------------------
// c12.18 — FIGURE SPECS for relations and functions. Every highlighted fact
// (a missing loop, a missing reverse, a broken chain, two inputs sharing an
// image, a codomain element never reached, the classes) is COMPUTED by the
// renderer from the predicates above; a spec only says which question to
// illustrate, and the validator refuses a spec that would illustrate a
// failure the relation does not have.
// ---------------------------------------------------------------------------

export type RelationProperty = 'reflexive' | 'symmetric' | 'transitive';

/** A relation on one finite set, drawn as dots and arrows (loops for (a, a)). */
export type RelationDigraphSpec = {
  type: 'relation_digraph'; status: 'concept_specific'; id: string;
  relation: Relation;
  /** Draw the counterexample for this property (it must fail). */
  showFailure?: RelationProperty;
  caption: string; altText: string;
};

export function validateRelationDigraph(s: RelationDigraphSpec): string[] {
  const e: string[] = [];
  try {
    requireOnOneSet(s.relation);
    if (s.showFailure) {
      const v = s.showFailure === 'reflexive' ? checkReflexive(s.relation) : s.showFailure === 'symmetric' ? checkSymmetric(s.relation) : checkTransitive(s.relation);
      if (v.holds) e.push(`the figure shows a ${s.showFailure} failure, but ${s.relation.label} is ${s.showFailure}`);
    }
  } catch (err) { e.push((err as Error).message); }
  if (cardinality(s.relation.source) > 6) e.push('a relation diagram is limited to 6 elements so that it stays readable');
  if (!s.altText.trim()) e.push('altText is required');
  return e;
}

/** An equivalence relation's classes, drawn as the parts of its set. */
export type EquivalencePartitionSpec = {
  type: 'equivalence_partition'; status: 'concept_specific'; id: string;
  relation: Relation;
  /** How each class is named in the figure, e.g. "remainder 1". Optional. */
  classNames?: Record<string, string>;
  caption: string; altText: string;
};

export function validateEquivalencePartition(s: EquivalencePartitionSpec): string[] {
  const e: string[] = [];
  try {
    const c = equivalenceClasses(s.relation);
    if (!c.ok) e.push(`${s.relation.label} is not an equivalence relation (not ${c.failing.join(', not ')}), so it has no classes to draw`);
    else if (!isPartitionOf(c.classes.map((k) => k.members), s.relation.source)) e.push('the classes do not partition the set');
  } catch (err) { e.push((err as Error).message); }
  if (!s.altText.trim()) e.push('altText is required');
  return e;
}

/** A map from X to Y as an arrow diagram (Fig 1.2). `relation` mode may draw a non-function on purpose. */
export type FunctionMappingSpec = {
  type: 'function_mapping'; status: 'concept_specific'; id: string;
  map: Relation;
  mode: 'function' | 'relation';
  /** For a function: which verdicts the figure illustrates (witnesses are computed). */
  show: Array<'one-one' | 'onto'>;
  caption: string; altText: string;
};

export function validateFunctionMapping(s: FunctionMappingSpec): string[] {
  const e: string[] = [];
  try {
    requireWellFormed(s.map);
    if (s.mode === 'function') {
      const why = functionFailureReason(s.map);
      if (why) e.push(`drawn as a function, but ${why}`);
    } else if (s.show.length) e.push('one-one and onto are shown only for a function');
  } catch (err) { e.push((err as Error).message); }
  if (Math.max(cardinality(s.map.source), cardinality(s.map.target)) > 7) e.push('a mapping diagram is limited to 7 elements per set so that it stays readable');
  if (!s.altText.trim()) e.push('altText is required');
  return e;
}
