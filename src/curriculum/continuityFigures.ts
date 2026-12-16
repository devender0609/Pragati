/**
 * v0.84.0-c12.26 (checkpoint 134) — THE CONTINUITY GRAPH, derived from the exact model (continuity.ts).
 *
 * The graph is a REPRESENTATION, not evidence. Every key point is decided exactly by the model: an end of a branch is a
 * FILLED dot when the function is defined there with that value, and an OPEN circle otherwise; an isolated value is a
 * filled dot; a removable hole is an open circle at the exact limit; an excluded point with an infinite limit gets a
 * dashed guide and no dot. Branches are separate polylines that END at every piece boundary, excluded point and jump,
 * so no segment ever joins across a discontinuity or a gap and no vertical segment suggests intermediate values.
 * Between key points the curve is SAMPLED for drawing (c12.27: each sample is the EXACT value at an exact rational x,
 * converted to a float only for drawing and rounded to 9 decimals; the sample abscissa matches its exact x within
 * 1e-12). A rule whose excluded points cannot be listed exactly and completely (excludedPointsIn returns null: an
 * irrational exclusion, a greatest integer of a non-variable, a nowhere-defined rule) is REFUSED, never drawn joined.
 * The spec holds plain numbers and display strings only (no expression nodes, no Rational objects, no BigInt).
 */
import { type Rational, exact, rCompare, formatExactMath, rAdd, rMul, rSub } from './exactRational';
import { type Expr, evaluateExpr, fn, formatExpr } from './calculusExpression';
import {
  type RealFn, type Condition, type Side, everywhere, excludedPointsIn, oneSidedLimit, valueAt, oneSidedDerivative, contains, ownRealFn, continuityAt,
} from './continuity';

export type GraphPoint = { readonly x: number; readonly y: number; readonly xText: string; readonly yText: string; readonly kind: 'filled' | 'open'; readonly label: string | null };
export type GraphBranch = { readonly from: number; readonly to: number; readonly points: readonly (readonly [number, number])[] };
export type SlopeRay = { readonly x: number; readonly y: number; readonly side: Side; readonly slope: number; readonly slopeText: string };
export type ContinuityGraphSpec = {
  readonly type: 'continuity_graph'; readonly status: 'concept_specific'; readonly id: string;
  readonly functionName: string;
  /** the definition as the lesson writes it: one line per case, from the structure */
  readonly definition: readonly string[];
  readonly window: { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number };
  readonly branches: readonly GraphBranch[];
  readonly points: readonly GraphPoint[];
  /** x-values where the graph must not be joined: piece boundaries, excluded points, jumps */
  readonly breaks: readonly number[];
  readonly asymptotes: readonly number[];
  readonly slopes: readonly SlopeRay[];
  readonly caption: string; readonly altText: string;
};

const q = (r: Rational) => r.num / r.den; // drawing coordinates only
const cmp = rCompare;
const fmtCond = (k: Condition, v: string): string => {
  if (k.lo && k.hi && cmp(k.lo, k.hi) === 0) return `${v} = ${formatExactMath(k.lo)}`;
  const lo = k.lo ? `${formatExactMath(k.lo)} ${k.loClosed ? '≤' : '<'} ` : '';
  const hi = k.hi ? ` ${k.hiClosed ? '≤' : '<'} ${formatExactMath(k.hi)}` : '';
  if (!k.lo && !k.hi) return 'all real x';
  if (k.lo && !k.hi) return `${v} ${k.loClosed ? '≥' : '>'} ${formatExactMath(k.lo)}`;
  return `${lo}${v}${hi}`;
};
/** "x + 2, if x ≤ 1" — one line per case, from the structure */
export function definitionLines(f: RealFn): string[] {
  if (f.kind === 'expression_function') return [formatExpr(f.expr)];
  return f.pieces.map((p) => `${formatExpr(p.expr)}, if ${fmtCond(p.when, f.variable)}`);
}

/** Integer arguments where [·] of a bare variable jumps inside (a, b); other greatest-integer arguments are not drawn. */
function floorJumps(e: Expr, a: number, b: number): number[] | null {
  const out: number[] = []; let unsupported = false;
  const walk = (n: Expr): void => {
    switch (n.op) {
      case 'floor': if (n.arg.op === 'var') { for (let k = Math.ceil(a); k <= Math.floor(b); k++) if (k > a && k < b) out.push(k); } else unsupported = true; walk(n.arg); break;
      case 'add': case 'sub': case 'mul': case 'div': walk(n.left); walk(n.right); break;
      case 'neg': case 'abs': walk(n.arg); break;
      case 'pow': walk(n.base); break;
      case 'given': walk(n.value); walk(n.requires); break;
      default:
    }
  };
  walk(e);
  return unsupported ? null : out;
}

export type GraphOptions = {
  window: { xMin: number; xMax: number; yMin: number; yMax: number };
  caption: string; altText: string; functionName?: string;
  /** exact points to label with their coordinates (only points the graph actually marks or passes through) */
  label?: Rational[];
  /** draw the one-sided derivative rays at these points (CTY-03) */
  slopesAt?: Rational[];
  /** exact x-values at which the graph's own point (x, f(x)) is marked and labelled; f must be defined there */
  marks?: Rational[];
};
export function continuityGraph(id: string, f0: RealFn, o: GraphOptions): ContinuityGraphSpec {
  const f = ownRealFn(f0); // c12.27: an owned snapshot — later mutation of the caller's objects cannot change the graph
  const W = o.window; const lo = exact(W.xMin, 1), hi = exact(W.xMax, 1);
  const pieces = f.kind === 'expression_function' ? [{ when: everywhere(), expr: f.expr }] : f.pieces;
  const branches: GraphBranch[] = []; const marks = new Map<string, GraphPoint>(); const breaks = new Set<number>(); const asym = new Set<number>();
  const keyOf = (x: Rational, y: Rational) => `${x.num}/${x.den},${y.num}/${y.den}`;
  const mark = (x: Rational, y: Rational) => {
    if (q(y) < W.yMin || q(y) > W.yMax || q(x) < W.xMin || q(x) > W.xMax) return;
    const v = valueAt(f, x);
    const filled = v.kind === 'EXACT_VALUE' && cmp(v.value, y) === 0;
    const k = keyOf(x, y); const prev = marks.get(k);
    if (prev && prev.kind === 'filled') return;
    marks.set(k, Object.freeze({ x: q(x), y: q(y), xText: formatExactMath(x), yText: formatExactMath(y), kind: filled ? 'filled' as const : 'open' as const, label: null }));
  };
  for (const p of pieces) {
    const k = p.when;
    if (k.lo && k.hi && cmp(k.lo, k.hi) === 0) { const v = valueAt(f, k.lo); if (v.kind === 'EXACT_VALUE') mark(k.lo, v.value); breaks.add(q(k.lo)); continue; }
    const a = k.lo && cmp(k.lo, lo) > 0 ? k.lo : lo, b = k.hi && cmp(k.hi, hi) < 0 ? k.hi : hi;
    if (cmp(a, b) >= 0) continue;
    if (k.lo && cmp(k.lo, lo) > 0) breaks.add(q(k.lo)); if (k.hi && cmp(k.hi, hi) < 0) breaks.add(q(k.hi));
    const ex = excludedPointsIn(p.expr, a, b); const jumps = floorJumps(p.expr, q(a), q(b));
    if (ex === null || jumps === null) throw new Error(`continuity graph ${id}: this rule cannot be drawn exactly (unsupported)`);
    const cuts: Rational[] = [a, ...ex.filter((z) => cmp(z, a) > 0 && cmp(z, b) < 0), ...jumps.map((j) => exact(j, 1)), b].sort(cmp)
      .filter((z, i, arr) => i === 0 || cmp(z, arr[i - 1]) !== 0);
    for (const z of cuts.slice(1, -1)) breaks.add(q(z));
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s = cuts[i], t = cuts[i + 1];
      // exact ends from inside the sub-interval; asymptote where the limit is infinite
      for (const [end, side] of [[s, 'right'], [t, 'left']] as const) {
        const atWindowEdge = (cmp(end, lo) === 0 && (!k.lo || cmp(k.lo, lo) < 0)) || (cmp(end, hi) === 0 && (!k.hi || cmp(k.hi, hi) > 0));
        if (atWindowEdge) continue;
        const L = oneSidedLimit(pieceFn(f, p.expr), end, side);
        if (L.kind === 'FINITE') mark(end, L.value);
        else if (L.kind === 'POSITIVE_INFINITY' || L.kind === 'NEGATIVE_INFINITY') asym.add(q(end));
      }
      // float samples for drawing, broken where the curve leaves the window
      const N = 64, xs = q(s), xt = q(t); let cur: [number, number][] = [];
      const flush = () => { if (cur.length > 1) branches.push(Object.freeze({ from: cur[0][0], to: cur[cur.length - 1][0], points: Object.freeze(cur) })); cur = []; };
      for (let j = 0; j <= N; j++) {
        const xv = xs + ((xt - xs) * j) / N;
        const inside = (j > 0 && j < N) || (j === 0 && endIncluded(p.when, s)) || (j === N && endIncluded(p.when, t));
        // at an excluded/open end the curve is drawn up to the exact limit point (the circle marks it)
        const exactEnd = j === 0 ? s : j === N ? t : null;
        let y: number | null;
        if (exactEnd) { const L = oneSidedLimit(pieceFn(f, p.expr), exactEnd, j === 0 ? 'right' : 'left'); y = L.kind === 'FINITE' ? q(L.value) : null; }
        else {
          // c12.27: every interior sample is the EXACT value at the exact rational x = s + (t − s)·j/N, converted to a
          // float only for drawing (error at most one rounding, then 9 decimals): samples come from the function itself
          const xr = rAdd(s, rMul(rSub(t, s), exact(j, N)));
          const val = evaluateExpr(p.expr, xr);
          if (val.kind === 'REPRESENTATION_LIMIT' || val.kind === 'RESOURCE_LIMIT') throw new Error(`continuity graph ${id}: a sample could not be evaluated exactly`);
          y = val.kind === 'EXACT_VALUE' ? q(val.value) : null;
          if (y !== null && Math.abs(xv - q(xr)) > 1e-12) throw new Error('internal: sample abscissa drift');
        }
        void inside;
        if (y === null || y < W.yMin - 0.5 || y > W.yMax + 0.5) { flush(); continue; }
        cur.push(Object.freeze([Number(xv.toFixed(9)), Number(y.toFixed(9))]) as unknown as [number, number]);
      }
      flush();
    }
  }
  for (const x of o.marks ?? []) {
    const val = valueAt(f, x);
    if (val.kind !== 'EXACT_VALUE') throw new Error(`continuity graph ${id}: a marked point is not in the domain`);
    mark(x, val.value);
  }
  const lab = [...(o.label ?? []), ...(o.marks ?? [])].map((x) => `${x.num}/${x.den}`);
  const points = [...marks.values()].map((m) => (lab.some((l) => { const [n, d] = l.split('/').map(Number); return Math.abs(n / d - m.x) < 1e-12; })
    ? Object.freeze({ ...m, label: `(${m.xText}, ${m.yText})` }) : m));
  const slopes: SlopeRay[] = [];
  for (const c of o.slopesAt ?? []) {
    const v = valueAt(f, c); if (v.kind !== 'EXACT_VALUE') continue;
    for (const side of ['left', 'right'] as const) {
      const d = oneSidedDerivative(f, c, side);
      if (d.kind === 'FINITE') slopes.push(Object.freeze({ x: q(c), y: q(v.value), side, slope: q(d.value), slopeText: formatExactMath(d.value) }));
    }
  }
  const spec: ContinuityGraphSpec = Object.freeze({ type: 'continuity_graph' as const, status: 'concept_specific' as const, id, functionName: o.functionName ?? 'f',
    definition: Object.freeze(definitionLines(f)), window: Object.freeze({ ...W }), branches: Object.freeze(branches), points: Object.freeze(points),
    breaks: Object.freeze([...breaks].sort((a, b) => a - b)), asymptotes: Object.freeze([...asym].sort((a, b) => a - b)), slopes: Object.freeze(slopes),
    caption: o.caption, altText: o.altText });
  // c12.27: every graph is checked against the FUNCTION before it is returned (not only for internal consistency)
  const problems = [...validateContinuityGraph(spec), ...verifyContinuityGraph(spec, f)];
  if (problems.length) throw new Error(`continuity graph ${id} disagrees with its function: ${problems.slice(0, 3).join('; ')}`);
  return spec;
}

/** Tolerance for comparing a drawn float sample with the exact value at its (9-decimal) abscissa. */
export const GRAPH_SAMPLE_TOLERANCE = 1e-6;
/** a float written with at most 9 decimals, as an exact rational */
const decimalRational = (t: number): Rational => exact(Math.round(t * 1e9), 1e9);
/**
 * c12.27 (brief §32): the MATHEMATICAL check of a graph against its function — not merely its internal consistency.
 *  - every point: filled iff f(x) = y exactly; an open circle only at an exact finite one-sided limit;
 *  - every value at a break (a piece boundary or an isolated piece) inside the window is drawn as a filled point;
 *  - every removable hole (an excluded point with a finite one-sided limit) has its open circle;
 *  - the breaks include every piece boundary and every excluded point in the window (exact), and every point of a
 *    1/12 grid where the model finds a discontinuity; no branch crosses a break;
 *  - the asymptote guides are exactly the breaks where a one-sided limit is infinite;
 *  - every drawn sample lies on the function: |y − f(x)| ≤ GRAPH_SAMPLE_TOLERANCE at its exact abscissa;
 *  - the written definition and the slope rays are re-derived from the function.
 * Returns the problems found (empty when the graph agrees with the function).
 */
export function verifyContinuityGraph(s: ContinuityGraphSpec, f0: RealFn): string[] {
  const f = ownRealFn(f0); const out: string[] = []; const W = s.window;
  const inWin = (x: number, y?: number) => x > W.xMin - 1e-12 && x < W.xMax + 1e-12 && (y === undefined || (y >= W.yMin - 1e-12 && y <= W.yMax + 1e-12));
  const ratOf = (t: string): Rational => { const [n, d] = t.replace('−', '-').split('/'); return exact(Number(n), d ? Number(d) : 1); };
  const has = (x: number, y: number, kind?: 'filled' | 'open') => s.points.some((p) => Math.abs(p.x - x) < 1e-12 && Math.abs(p.y - y) < 1e-12 && (!kind || p.kind === kind));
  for (const p of s.points) {
    const xr = ratOf(p.xText), yr = ratOf(p.yText);
    if (Math.abs(q(xr) - p.x) > 1e-12 || Math.abs(q(yr) - p.y) > 1e-12) out.push(`point (${p.xText}, ${p.yText}) is drawn at the wrong coordinates`);
    // c12.27 (§35 "wrong label"): a printed coordinate label must state the point's own exact coordinates
    if (p.label !== null && p.label !== `(${p.xText}, ${p.yText})`) out.push(`point (${p.xText}, ${p.yText}) is labelled ${p.label}`);
    const v = valueAt(f, xr); const filled = v.kind === 'EXACT_VALUE' && cmp(v.value, yr) === 0;
    if (p.kind === 'filled' && !filled) out.push(`point (${p.xText}, ${p.yText}) is filled but f does not take that value there`);
    if (p.kind === 'open') {
      if (filled) out.push(`point (${p.xText}, ${p.yText}) is open but f takes that value there`);
      const isLimit = (['left', 'right'] as const).some((sd) => { const L = oneSidedLimit(f, xr, sd); return L.kind === 'FINITE' && cmp(L.value, yr) === 0; });
      if (!isLimit) out.push(`open circle (${p.xText}, ${p.yText}) is not a one-sided limit`);
    }
  }
  const pieces = f.kind === 'expression_function' ? [{ when: everywhere(), expr: f.expr }] : f.pieces;
  const lo = decimalRational(W.xMin), hi = decimalRational(W.xMax);
  const required: Rational[] = [];
  for (const p of pieces) {
    for (const b of [p.when.lo, p.when.hi]) if (b && inWin(q(b)) && q(b) > W.xMin && q(b) < W.xMax) required.push(b);
    const a = p.when.lo && cmp(p.when.lo, lo) > 0 ? p.when.lo : lo, b = p.when.hi && cmp(p.when.hi, hi) < 0 ? p.when.hi : hi;
    if (cmp(a, b) < 0) {
      const ex = excludedPointsIn(p.expr, a, b);
      if (ex === null) out.push('the excluded points of a piece cannot be listed exactly: the graph cannot be complete');
      else required.push(...ex.filter((z) => cmp(z, a) > 0 && cmp(z, b) < 0));
    }
  }
  for (let k = Math.ceil(W.xMin * 12) + 1; k < Math.floor(W.xMax * 12); k++) { const c = exact(k, 12); if (continuityAt(f, c).verdict === 'DISCONTINUOUS') required.push(c); }
  for (const z of required) if (!s.breaks.some((b) => Math.abs(b - q(z)) < 1e-12)) out.push(`no break at ${formatExactMath(z)}`);
  for (const z of required) {
    const v = valueAt(f, z);
    if (v.kind === 'EXACT_VALUE' && inWin(q(z), q(v.value)) && !has(q(z), q(v.value), 'filled')) out.push(`the value at ${formatExactMath(z)} is not drawn`);
    if (v.kind === 'UNDEFINED') for (const sd of ['left', 'right'] as const) {
      const L = oneSidedLimit(f, z, sd);
      if (L.kind === 'FINITE' && inWin(q(z), q(L.value)) && !has(q(z), q(L.value))) out.push(`the hole at (${formatExactMath(z)}, ${formatExactMath(L.value)}) is not drawn`);
    }
  }
  const wantAsym = required.filter((z) => (['left', 'right'] as const).some((sd) => { const k = oneSidedLimit(f, z, sd).kind; return k === 'POSITIVE_INFINITY' || k === 'NEGATIVE_INFINITY'; })).map(q);
  const gotAsym = [...s.asymptotes];
  if (wantAsym.some((z) => !gotAsym.some((g) => Math.abs(g - z) < 1e-12)) || gotAsym.some((g) => !wantAsym.some((z) => Math.abs(g - z) < 1e-12))) out.push(`asymptote guides ${JSON.stringify(gotAsym)} differ from the infinite limits at ${JSON.stringify(wantAsym)}`);
  // a break, or the window's own edge (a branch leaving the window ends there at its inside one-sided limit)
  const isBreak = (t: number) => s.breaks.some((z) => Math.abs(z - t) < 1e-12) || Math.abs(t - W.xMin) < 1e-12 || Math.abs(t - W.xMax) < 1e-12;
  for (const br of s.branches) br.points.forEach(([px, py], i) => {
    const xr = decimalRational(px);
    // an end of a branch AT a break is drawn at the one-sided limit from the branch's own side (its circle marks it)
    const endSide = i === 0 && isBreak(px) ? 'right' as const : i === br.points.length - 1 && isBreak(px) ? 'left' as const : null;
    if (endSide) {
      const L = oneSidedLimit(f, xr, endSide);
      if (L.kind !== 'FINITE' || Math.abs(q(L.value) - py) > GRAPH_SAMPLE_TOLERANCE) out.push(`the branch end at x = ${px} is ${py}, not the ${endSide}-hand limit`);
      return;
    }
    const v = valueAt(f, xr);
    if (v.kind !== 'EXACT_VALUE') { out.push(`a sample at x = ${px} lies where f is not defined`); return; }
    if (Math.abs(q(v.value) - py) > GRAPH_SAMPLE_TOLERANCE) out.push(`a sample at x = ${px} is ${py}, but f(x) = ${q(v.value)}`);
  });
  if (JSON.stringify(s.definition) !== JSON.stringify(definitionLines(f))) out.push('the written definition differs from the function');
  for (const r of s.slopes) {
    const d = oneSidedDerivative(f, decimalRational(r.x), r.side);
    if (d.kind !== 'FINITE' || Math.abs(q(d.value) - r.slope) > 1e-12 || r.slopeText !== formatExactMath(d.value)) out.push(`the ${r.side} slope at ${r.x} differs from the one-sided derivative`);
  }
  return [...new Set(out)];
}
const endIncluded = (k: Condition, z: Rational) => contains(k, z);
/** the piece's rule as a function on its own (limits of ONE rule from inside its interval) */
function pieceFn(f: RealFn, e: Expr): RealFn { return fn(e, f.variable); }

/** Structural validation of a spec (used by visualSpecification). The mathematical check is verifyContinuityGraph. */
export function validateContinuityGraph(s: ContinuityGraphSpec): string[] {
  const e: string[] = [];
  if (!s.definition.length) e.push('no definition');
  if (!s.branches.length && !s.points.length) e.push('nothing is drawn');
  for (const b of s.branches) {
    for (let i = 1; i < b.points.length; i++) if (!(b.points[i][0] > b.points[i - 1][0])) e.push('a branch is not drawn left to right');
    for (const z of s.breaks) if (b.from < z - 1e-9 && b.to > z + 1e-9) e.push(`a branch is joined across the break at ${z}`);
  }
  for (const p of s.points) if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || (p.kind !== 'filled' && p.kind !== 'open')) e.push('a malformed point');
  if (!s.altText || !s.caption) e.push('caption and alt text are required');
  return e;
}
