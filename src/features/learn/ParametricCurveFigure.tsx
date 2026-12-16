// v0.84.0-c12.28 checkpoint 136 — RENDERER FOR THE PARAMETRIC CURVE (parametricFigures.ts).
//
// Draws exactly what the spec holds: one polyline per branch (never joined across a gap), arrowheads in the direction
// of increasing t (a shape, so the direction does not depend on colour), filled dots at the marked points with their
// parameter values, and dashed tangent lines ONLY where the spec has one (the spec holds a tangent only where the
// checker established it). Negative tick labels carry an explicit minus sign. The parametrization and the parameter
// range are written beside the graph. data-* attributes expose the exact key points to tests and the browser walker.
import type { ParametricCurveSpec } from '../../curriculum/parametricFigures';

const INK = '#1e293b';
const minus = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n));

export function ParametricCurveFigure({ spec }: { spec: ParametricCurveSpec }) {
  const { xMin, xMax, yMin, yMax } = spec.window;
  const unit = Math.max(24, Math.min(40, 360 / (xMax - xMin)));
  const W = unit * (xMax - xMin), H = unit * (yMax - yMin), pad = 30;
  const sx = (x: number) => (x - xMin) * unit, sy = (y: number) => (yMax - y) * unit;
  const ticksX: number[] = []; for (let k = Math.ceil(xMin); k <= xMax; k++) ticksX.push(k);
  const ticksY: number[] = []; for (let k = Math.ceil(yMin); k <= yMax; k++) ticksY.push(k);
  const vbW = W + 2 * pad, fs = Math.round((vbW / 16.5) * 10) / 10;
  const axisY = sy(Math.max(yMin, Math.min(yMax, 0))), axisX = sx(Math.max(xMin, Math.min(xMax, 0)));
  const sample = (j: number) => { for (const b of spec.branches) if (j >= b.jFrom && j <= b.jTo) return b.points[j - b.jFrom]; return null; };
  const arrowHead = (j: number) => {
    const a = sample(j), b = sample(j + 1); if (!a || !b) return null;
    const ax = sx(a[0]), ay = sy(a[1]), bx = sx(b[0]), by = sy(b[1]); const dx = bx - ax, dy = by - ay; const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L, mx = (ax + bx) / 2, my = (ay + by) / 2, s = 7;
    return `${mx + ux * s},${my + uy * s} ${mx - ux * s - uy * s * 0.7},${my - uy * s + ux * s * 0.7} ${mx - ux * s + uy * s * 0.7},${my - uy * s - ux * s * 0.7}`;
  };
  // a tangent segment of length 2.4 units centred on its point (clipped to the window by the SVG viewBox)
  // c12.28 (Firefox walk, checkpoint 136): label boxes are estimated in SVG units — 0.62 em per character, an upper bound
  // for these digits and signs in the app's fonts — so placement does not depend on the browser's text metrics.
  type Box = { l: number; r: number; t: number; b: number };
  const box = (x: number, y: number, text: string, anchor: 'start' | 'middle' | 'end'): Box => {
    const w = text.length * 0.62 * fs, l = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    return { l, r: l + w, t: y - fs * 0.85, b: y + fs * 0.25 };
  };
  // c12.28 (second Firefox walk): boxes that merely did not intersect still touched in Firefox (glyph extents and the white
  // halo exceed the estimate), so a label must clear every other label by a quarter em
  const gap = 0.25 * fs;
  const hit = (a: Box, b: Box) => a.l < b.r + gap && a.r > b.l - gap && a.t < b.b + gap && a.b > b.t - gap;
  const inView = (b: Box) => b.l >= -pad && b.r <= W + pad && b.t >= -pad && b.b <= H + pad;
  const xTickBoxes = ticksX.filter((k) => k !== 0).map((k) => box(sx(k), axisY + fs + 2, minus(k), 'middle'));
  // a y-tick label that would overlap an x-tick label is left out (its grid line stays); the x-axis label is kept
  const yTickShown = (k: number) => !xTickBoxes.some((b) => hit(b, box(axisX - 6, sy(k) + fs / 3, minus(k), 'end')));
  const placed: Box[] = [];
  const tangentLine = (t: ParametricCurveSpec['tangents'][number]) => {
    if (t.kind === 'VERTICAL') return { x1: sx(t.x), y1: sy(t.y) - 1.2 * unit, x2: sx(t.x), y2: sy(t.y) + 1.2 * unit };
    const s = t.slope ?? 0, L = Math.hypot(1, s), dx = 1.2 / L, dy = (1.2 * s) / L;
    return { x1: sx(t.x - dx), y1: sy(t.y - dy), x2: sx(t.x + dx), y2: sy(t.y + dy) };
  };
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4" data-visual-kind="parametric_curve" aria-label={spec.altText}
      data-scale={`${xMin},${xMax},${yMin},${yMax},${unit},${pad}`}>
      <div className="flex flex-col items-center gap-3 md:flex-row md:items-start md:justify-center">
        <div className="flex flex-col gap-0.5 text-base" data-definition="true" aria-label={`${spec.definition.join(', ')}, for ${spec.tRange.fromText} ≤ ${spec.parameter} ≤ ${spec.tRange.toText}`}>
          {spec.definition.map((d, i) => <span key={i} data-case={String(i + 1)} className="whitespace-nowrap tabular-nums">{d}</span>)}
          <span className="whitespace-nowrap text-sm text-slate-600" data-trange="true">{spec.tRange.fromText} ≤ {spec.parameter} ≤ {spec.tRange.toText}</span>
        </div>
        <div className="w-full max-w-[22rem] overflow-x-auto">
          <svg viewBox={`${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`} className="block w-full" role="img" aria-label={spec.altText}>
            {ticksX.map((k) => <line key={`gx${k}`} x1={sx(k)} x2={sx(k)} y1={0} y2={H} stroke={k === 0 ? INK : '#e2e8f0'} strokeWidth={k === 0 ? 1.5 : 1} />)}
            {ticksY.map((k) => <line key={`gy${k}`} y1={sy(k)} y2={sy(k)} x1={0} x2={W} stroke={k === 0 ? INK : '#e2e8f0'} strokeWidth={k === 0 ? 1.5 : 1} />)}
            {spec.branches.map((b, i) => (
              <polyline key={`b${i}`} data-branch={`${b.jFrom},${b.jTo}`} fill="none" stroke="#7c3aed" strokeWidth={2.5} strokeLinejoin="round"
                points={b.points.map(([x, y]) => `${sx(x).toFixed(2)},${sy(y).toFixed(2)}`).join(' ')} />
            ))}
            {spec.arrows.map((j) => { const p = arrowHead(j); return p ? <polygon key={`a${j}`} data-arrow={String(j)} points={p} fill={INK} /> : null; })}
            {spec.tangents.map((t, i) => {
              const l = tangentLine(t);
              // first position, from a fixed list, whose estimated box overlaps no tick label and no earlier tangent label
              const tickBoxes = [...xTickBoxes, ...ticksY.filter((k) => k !== 0 && yTickShown(k)).map((k) => box(axisX - 6, sy(k) + fs / 3, minus(k), 'end'))];
              const cands: Array<[number, number, 'start' | 'end']> = [[l.x2 + 4, l.y2 - 4, 'start'], [l.x2 + 4, l.y2 + fs + 4, 'start'], [l.x1 - 4, l.y1 - 4, 'end'], [l.x1 - 4, l.y1 + fs + 4, 'end']];
              const [lx, ly, la] = cands.find(([x, y, a]) => { const b = box(x, y, t.label, a); return inView(b) && ![...tickBoxes, ...placed].some((o) => hit(o, b)); }) ?? cands[0];
              placed.push(box(lx, ly, t.label, la));
              return (
                <g key={`t${i}`} data-tangent={t.tText} data-tangent-kind={t.kind} data-slope={t.slopeText ?? ''}>
                  <line {...l} stroke="#0f766e" strokeWidth={2} strokeDasharray="6 3" />
                  <text x={lx} y={ly} textAnchor={la} fontSize={fs} fill="#0f766e" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }} data-tangent-label="true">{t.label}</text>
                </g>
              );
            })}
            {ticksX.filter((k) => k !== 0).map((k) => <text key={`tx${k}`} x={sx(k)} y={axisY + fs + 2} fontSize={fs} textAnchor="middle" fill="#475569" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }} data-tick="x">{minus(k)}</text>)}
            {ticksY.filter((k) => k !== 0 && yTickShown(k)).map((k) => <text key={`ty${k}`} x={axisX - 6} y={sy(k) + fs / 3} fontSize={fs} textAnchor="end" fill="#475569" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }} data-tick="y">{minus(k)}</text>)}
            {spec.markers.map((m, i) => (
              <g key={`m${i}`}>
                <circle cx={sx(m.x)} cy={sy(m.y)} r={5} data-point={`${m.xText},${m.yText}`} data-t={m.tTexts.join(' ')} fill={INK} stroke={INK} strokeWidth={2} />
              </g>
            ))}
          </svg>
        </div>
      </div>
      {spec.markers.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-sm text-slate-700" data-marker-list="true">
          {spec.markers.map((m, i) => <li key={i} data-marker-label="true">{m.label}</li>)}
        </ul>
      )}
      <figcaption className="mt-2 text-sm leading-relaxed text-slate-700">{spec.caption}</figcaption>
    </figure>
  );
}
