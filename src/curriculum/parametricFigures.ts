// ===========================================================================
// v0.84.0-c12.28 checkpoint 136 — THE PARAMETRIC CURVE FIGURE (C12-CTY-09).
//
// A curve x = x(t), y = y(t) drawn FROM ITS PARAMETRIZATION, never from an equation the author eliminated by hand:
//  * samples are taken at EXACT parameter values t_j = from + (to − from)·j/N and evaluated exactly; floats appear only
//    as drawing coordinates;
//  * a branch is a run of consecutive j whose points exist and lie in the window: no segment is drawn across a
//    parameter value where x or y is undefined, nor across a part of the curve outside the window;
//  * arrows show the direction of increasing t (shape, not colour);
//  * a marked point is computed at its parameter value(s); a point reached at several values says so;
//  * a TANGENT IS DRAWN ONLY WHERE derivativeChecker.checkParametricPoint ESTABLISHES ONE: a finite slope
//    (GRAPH_DIFFERENTIABLE) or a vertical tangent (VERTICAL_TANGENT). A cusp, a turning-back point or an
//    undetermined point gets no tangent; asking for one throws.
// verifyParametricCurve re-derives every element from the parametrization (the figure is built only if it passes).
// The figure illustrates; it never decides a derivative (the lesson's verdicts come from the checker and the ledger).
// ===========================================================================
import { type Expr, type ExpressionFunction, evaluateExpr, formatExpr, ownFunction } from './calculusExpression';
import { type Rational, exact, formatExactMath, rAdd, rCompare, rMul, rSub } from './exactRational';
import { checkParametricPoint } from './derivativeChecker';

export type ParametricMarker = { readonly tTexts: readonly string[]; readonly x: number; readonly y: number; readonly xText: string; readonly yText: string; readonly label: string };
export type ParametricTangent = { readonly tText: string; readonly x: number; readonly y: number; readonly kind: 'SLOPE' | 'VERTICAL'; readonly slope: number | null; readonly slopeText: string | null; readonly label: string };
export type ParametricBranch = { readonly jFrom: number; readonly jTo: number; readonly points: readonly (readonly [number, number])[] };
export type ParametricCurveSpec = {
  readonly type: 'parametric_curve'; readonly status: 'concept_specific'; readonly id: string;
  readonly parameter: string;
  /** "x = t²", "y = t³" — formatted from the parametrization */
  readonly definition: readonly string[];
  readonly tRange: { readonly fromText: string; readonly toText: string; readonly from: number; readonly to: number };
  readonly steps: number;
  readonly window: { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number };
  readonly branches: readonly ParametricBranch[];
  /** an arrow from sample j to sample j + 1 (increasing t) */
  readonly arrows: readonly number[];
  readonly markers: readonly ParametricMarker[];
  readonly tangents: readonly ParametricTangent[];
  readonly caption: string; readonly altText: string;
};
const fr = <T extends object>(x: T): T => Object.freeze(x);
const q = (r: Rational) => r.num / r.den;
export const PARAMETRIC_SAMPLE_TOLERANCE = 1e-6;

const tAt = (from: Rational, to: Rational, N: number, j: number): Rational => rAdd(from, rMul(rSub(to, from), exact(j, N)));
function pointAt(x: ExpressionFunction, y: ExpressionFunction, t: Rational): { x: Rational; y: Rational } | null {
  const a = evaluateExpr(x.expr, t), b = evaluateExpr(y.expr, t);
  return a.kind === 'EXACT_VALUE' && b.kind === 'EXACT_VALUE' ? { x: a.value, y: b.value } : null;
}
const inWindow = (w: ParametricCurveSpec['window'], px: number, py: number) => px >= w.xMin - 1e-12 && px <= w.xMax + 1e-12 && py >= w.yMin - 1e-12 && py <= w.yMax + 1e-12;
const tangentKind = (x: ExpressionFunction, y: ExpressionFunction, t: Rational) => {
  const s = checkParametricPoint(x, y, t).shape;
  return s.kind === 'GRAPH_DIFFERENTIABLE' ? { kind: 'SLOPE' as const, slope: s.slope } : s.kind === 'VERTICAL_TANGENT' ? { kind: 'VERTICAL' as const, slope: null } : null;
};
const markerLabel = (ts: Rational[], X: Rational, Y: Rational) => `(${formatExactMath(X)}, ${formatExactMath(Y)}) at t = ${ts.map(formatExactMath).join(' and t = ')}`;

export type ParametricOptions = {
  from: Rational; to: Rational; steps?: number;
  window: { xMin: number; xMax: number; yMin: number; yMax: number };
  /** each marker: the parameter values that give ONE point (one value, or several when the curve returns there) */
  markers?: Rational[][]; tangentsAt?: Rational[]; arrowsAt?: number[];
  caption: string; altText: string;
};
export function parametricCurve(id: string, x0: ExpressionFunction, y0: ExpressionFunction, o: ParametricOptions): ParametricCurveSpec {
  const x = ownFunction(x0), y = ownFunction(y0);
  if (x.variable !== y.variable) throw new Error(`parametric figure ${id}: x and y use different parameters`);
  const N = o.steps ?? 96; if (!Number.isInteger(N) || N < 8 || N > 400) throw new Error(`parametric figure ${id}: steps must be an integer in [8, 400]`);
  if (rCompare(o.from, o.to) >= 0) throw new Error(`parametric figure ${id}: empty parameter range`);
  const branches: ParametricBranch[] = []; let cur: { jFrom: number; pts: [number, number][] } | null = null;
  for (let j = 0; j <= N; j++) {
    const p = pointAt(x, y, tAt(o.from, o.to, N, j));
    const ok = p && inWindow(o.window, q(p.x), q(p.y));
    if (ok) { if (!cur) cur = { jFrom: j, pts: [] }; cur.pts.push(fr([q(p!.x), q(p!.y)]) as [number, number]); }
    if ((!ok || j === N) && cur) { const jTo = ok ? j : j - 1; if (cur.pts.length >= 2) branches.push(fr({ jFrom: cur.jFrom, jTo, points: fr(cur.pts) })); cur = null; }
  }
  const markers = (o.markers ?? []).map((ts) => {
    const p = pointAt(x, y, ts[0]); if (!p) throw new Error(`parametric figure ${id}: a marker at a parameter value outside the domain`);
    return fr({ tTexts: fr(ts.map(formatExactMath)), x: q(p.x), y: q(p.y), xText: formatExactMath(p.x), yText: formatExactMath(p.y), label: markerLabel(ts, p.x, p.y) });
  });
  const tangents = (o.tangentsAt ?? []).map((t) => {
    const p = pointAt(x, y, t); const k = tangentKind(x, y, t);
    if (!p || !k) throw new Error(`parametric figure ${id}: no tangent is established at t = ${formatExactMath(t)}; none may be drawn`);
    return fr({ tText: formatExactMath(t), x: q(p.x), y: q(p.y), kind: k.kind, slope: k.slope ? q(k.slope) : null, slopeText: k.slope ? formatExactMath(k.slope) : null,
      label: k.kind === 'SLOPE' ? `slope ${formatExactMath(k.slope!)}` : 'vertical tangent' });
  });
  const spec: ParametricCurveSpec = fr({ type: 'parametric_curve' as const, status: 'concept_specific' as const, id, parameter: x.variable,
    definition: fr([`x = ${formatExpr(x.expr)}`, `y = ${formatExpr(y.expr)}`]),
    tRange: fr({ fromText: formatExactMath(o.from), toText: formatExactMath(o.to), from: q(o.from), to: q(o.to) }), steps: N, window: fr({ ...o.window }),
    branches: fr(branches), arrows: fr([...(o.arrowsAt ?? [])]), markers: fr(markers), tangents: fr(tangents), caption: o.caption, altText: o.altText });
  const problems = verifyParametricCurve(spec, x, y);
  if (problems.length) throw new Error(`parametric figure ${id} disagrees with its parametrization: ${problems.slice(0, 3).join('; ')}`);
  return spec;
}

const ratOf = (t: string): Rational => { const [n, d] = t.replace('−', '-').split('/'); return exact(Number(n), d ? Number(d) : 1); };
/**
 * The MATHEMATICAL check of a parametric figure against x(t) and y(t): every sample at its exact parameter value; no
 * branch across a missing value or out of the window; every drawable sample drawn; arrows in the direction of
 * increasing t; markers exact; tangents only where checkParametricPoint establishes them, with the established slope.
 */
export function verifyParametricCurve(s: ParametricCurveSpec, x0: ExpressionFunction, y0: ExpressionFunction): string[] {
  const x = ownFunction(x0), y = ownFunction(y0); const out: string[] = [];
  const from = ratOf(s.tRange.fromText), to = ratOf(s.tRange.toText), N = s.steps;
  if (Math.abs(q(from) - s.tRange.from) > 1e-12 || Math.abs(q(to) - s.tRange.to) > 1e-12) out.push('the parameter range is drawn wrongly');
  if (JSON.stringify(s.definition) !== JSON.stringify([`x = ${formatExpr(x.expr)}`, `y = ${formatExpr(y.expr)}`])) out.push('the written parametrization differs from the one drawn');
  const covered = new Set<number>();
  let prevTo = -1;
  for (const b of s.branches) {
    if (b.jFrom <= prevTo) out.push('branches overlap or are out of order'); prevTo = b.jTo;
    if (b.points.length !== b.jTo - b.jFrom + 1) out.push(`a branch skips parameter values (${b.jFrom}..${b.jTo})`);
    b.points.forEach(([px, py], i) => {
      const j = b.jFrom + i; covered.add(j);
      const p = pointAt(x, y, tAt(from, to, N, j));
      if (!p) { out.push(`a sample at j = ${j} lies where the curve is not defined`); return; }
      if (Math.abs(q(p.x) - px) > PARAMETRIC_SAMPLE_TOLERANCE || Math.abs(q(p.y) - py) > PARAMETRIC_SAMPLE_TOLERANCE) out.push(`the sample at j = ${j} is not (x(t), y(t))`);
      if (!inWindow(s.window, px, py)) out.push(`the sample at j = ${j} is outside the window`);
    });
  }
  // completeness: a drawable sample (defined, in the window) next to another drawable sample must be drawn — only a
  // lone drawable sample (both neighbours missing or outside) can be left out, since it forms no segment
  const drawable = (j: number) => { if (j < 0 || j > N) return false; const r = pointAt(x, y, tAt(from, to, N, j)); return !!r && inWindow(s.window, q(r.x), q(r.y)); };
  for (let j = 0; j <= N; j++) if (!covered.has(j) && drawable(j) && (drawable(j - 1) || drawable(j + 1))) out.push(`part of the curve is missing at j = ${j}`);
  for (const a of s.arrows) if (!s.branches.some((b) => a >= b.jFrom && a + 1 <= b.jTo)) out.push(`the arrow at j = ${a} does not lie on one branch in the direction of increasing t`);
  for (const m of s.markers) {
    const ts = m.tTexts.map(ratOf);
    for (const t of ts) {
      const p = pointAt(x, y, t);
      if (!p || rCompare(p.x, ratOf(m.xText)) !== 0 || rCompare(p.y, ratOf(m.yText)) !== 0) out.push(`the marker (${m.xText}, ${m.yText}) is not the point at t = ${formatExactMath(t)}`);
    }
    if (Math.abs(q(ratOf(m.xText)) - m.x) > 1e-12 || Math.abs(q(ratOf(m.yText)) - m.y) > 1e-12) out.push(`the marker (${m.xText}, ${m.yText}) is drawn at the wrong place`);
    if (m.label !== markerLabel(ts, ratOf(m.xText), ratOf(m.yText))) out.push(`the marker (${m.xText}, ${m.yText}) is labelled "${m.label}"`);
  }
  for (const tg of s.tangents) {
    const t = ratOf(tg.tText); const p = pointAt(x, y, t); const k = tangentKind(x, y, t);
    if (!p || !k) { out.push(`a tangent is drawn at t = ${tg.tText}, where none is established`); continue; }
    if (Math.abs(q(p.x) - tg.x) > 1e-12 || Math.abs(q(p.y) - tg.y) > 1e-12) out.push(`the tangent at t = ${tg.tText} is not drawn at the curve's point`);
    if (k.kind !== tg.kind) out.push(`the tangent at t = ${tg.tText} is drawn ${tg.kind === 'VERTICAL' ? 'vertical' : 'with a slope'} but is ${k.kind === 'VERTICAL' ? 'vertical' : 'not vertical'}`);
    if (k.kind === 'SLOPE' && (tg.slopeText !== formatExactMath(k.slope!) || tg.slope === null || Math.abs(tg.slope - q(k.slope!)) > 1e-12)) out.push(`the tangent at t = ${tg.tText} has the wrong slope`);
    const want = k.kind === 'SLOPE' ? `slope ${formatExactMath(k.slope!)}` : 'vertical tangent';
    if (tg.label !== want) out.push(`the tangent at t = ${tg.tText} is labelled "${tg.label}"`);
  }
  if (!s.caption || !s.altText) out.push('caption and alt text are required');
  return [...new Set(out)];
}
/** Structural validation (used by visualSpecification). */
export function validateParametricCurve(s: ParametricCurveSpec): string[] {
  const e: string[] = [];
  if (!s.branches.length) e.push('nothing is drawn');
  for (const b of s.branches) for (let i = 0; i < b.points.length; i++) if (!Number.isFinite(b.points[i][0]) || !Number.isFinite(b.points[i][1])) e.push('a malformed sample');
  if (s.definition.length !== 2) e.push('the parametrization must be written as x = … and y = …');
  if (!s.altText || !s.caption) e.push('caption and alt text are required');
  return e;
}
export type { Expr };
