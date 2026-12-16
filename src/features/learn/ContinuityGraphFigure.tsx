// v0.84.0-c12.26 checkpoint 134 — RENDERER FOR THE CONTINUITY GRAPH (continuityFigures.ts).
//
// Draws exactly what the model decided: separate branches (never joined across a break), FILLED dots where the function
// is defined with that value, OPEN circles where it is not (holes, open ends), isolated values, dashed guides at
// infinite limits, and one-sided slope rays (CTY-03). Tick labels carry an explicit minus sign (ERR-19: the source
// figure's negative ticks are ambiguous). The definition is written beside the graph with a brace for piecewise rules.
// data-* attributes expose the exact key points to the browser walker; they are not mathematical truth themselves.
import type { ContinuityGraphSpec } from '../../curriculum/continuityFigures';

const INK = '#1e293b';
const minus = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n));

export function ContinuityGraphFigure({ spec }: { spec: ContinuityGraphSpec }) {
  const { xMin, xMax, yMin, yMax } = spec.window;
  const unit = Math.max(24, Math.min(40, 360 / (xMax - xMin)));
  const W = unit * (xMax - xMin), H = unit * (yMax - yMin), pad = 30;
  const sx = (x: number) => (x - xMin) * unit, sy = (y: number) => (yMax - y) * unit;
  const ticksX: number[] = []; for (let k = Math.ceil(xMin); k <= xMax; k++) ticksX.push(k);
  const ticksY: number[] = []; for (let k = Math.ceil(yMin); k <= yMax; k++) ticksY.push(k);
  const piecewise = spec.definition.length > 1;
  // c12.26 (browser walk): labels must render at ≥ 12 px at 320 px, where the SVG is about 272 px wide; size them
  // from the viewBox width instead of a fixed 12 user units.
  // (no minimum width: at 320 px the SVG fits its card, about 240 px, so nothing scrolls or is cut off)
  const vbW = W + 2 * pad, fs = Math.round((vbW / 16.5) * 10) / 10;
  // c12.26 (screenshot review): put each tick label on the side of its axis where nothing is drawn near it, so a branch
  // or a point never hides a tick (ERR-19: every negative tick must be readable). Decided from the drawn data.
  const drawn: Array<[number, number]> = [...spec.branches.flatMap((b) => b.points as Array<[number, number]>), ...spec.points.map((q) => [q.x, q.y] as [number, number])];
  // point labels are text: a tick must never sit on one (they are weighted far above a line, which the tick's halo covers)
  // a point label goes away from the y-axis, unless that would run past the figure's edge (then it flips sides)
  const labelLeft = (q: { x: number; label: string | null }) => {
    const w = (q.label ?? '').length * 0.6 * fs;
    if (q.x < 0) return sx(q.x) - 8 - w >= -pad + 2;
    return sx(q.x) + 8 + w > W + pad - 2;
  };
  const labelBox = (q: { x: number; y: number; label: string | null }) => {
    if (!q.label) return null;
    const w = (q.label.length * 0.6 * fs) / unit, h = fs / unit, gap = 8 / unit;
    const x0 = labelLeft(q) ? q.x - gap - w : q.x + gap, y0 = q.y < 0 ? q.y - gap - h : q.y + gap;
    return [x0, x0 + w, y0, y0 + h] as const;
  };
  const labelBoxes = spec.points.map(labelBox).filter((z): z is readonly [number, number, number, number] => z !== null);
  const overlaps = (x0: number, x1: number, y0: number, y1: number) => labelBoxes.filter(([a0, a1, b0, b1]) => a0 < x1 && a1 > x0 && b0 < y1 && b1 > y0).length;
  const busy = (x0: number, x1: number, y0: number, y1: number) => drawn.filter(([a, b]) => a >= x0 && a <= x1 && b >= y0 && b <= y1).length + 1000 * overlaps(x0, x1, y0, y1);
  // a labelled point on an axis already states its coordinate: the tick there is left out rather than drawn under it
  const labelledOnAxis = (axis: 'x' | 'y', k: number) => spec.points.some((q) => q.label && (axis === 'x' ? q.y === 0 && q.x === k : q.x === 0 && q.y === k));
  const yTickRight = (k: number) => busy(-0.9, 0, k - 0.45, k + 0.45) > busy(0, 0.9, k - 0.45, k + 0.45);
  const xTickAbove = (k: number) => busy(k - 0.45, k + 0.45, -0.9, 0) > busy(k - 0.45, k + 0.45, 0, 0.9);
  const axisY = sy(Math.max(yMin, Math.min(yMax, 0))), axisX = sx(Math.max(xMin, Math.min(xMax, 0)));
  // the corner below-left of the origin: an x-tick "−1" below the axis and a y-tick "−1" left of it collide in some
  // engines (c12.26 Firefox walk); move the y-tick to the right when that side has no label, and draw "O" only when
  // neither neighbouring tick is in its corner
  const yRight = (k: number) => (k === -1 && ticksX.includes(-1) && !xTickAbove(-1) && overlaps(0, 0.9, k - 0.45, k + 0.45) === 0 ? true : yTickRight(k));
  const showO = (!ticksX.includes(-1) || xTickAbove(-1)) && (!ticksY.includes(-1) || yRight(-1));
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4" data-visual-kind="continuity_graph" aria-label={spec.altText}
      data-scale={`${xMin},${xMax},${yMin},${yMax},${unit},${pad}`} data-breaks={spec.breaks.join(',')}>
      <div className="flex flex-col items-center gap-3 md:flex-row md:items-start md:justify-center">
        <div className="flex items-center gap-2 text-base" data-definition="true" aria-label={`${spec.functionName}(x) defined by ${spec.definition.join('; ')}`}>
          <span className="whitespace-nowrap font-semibold">{spec.functionName}(x) =</span>
          {piecewise ? (
            <span className="flex items-stretch">
              <span aria-hidden="true" className="mr-1 w-2 rounded-l-md border-y-2 border-l-2 border-slate-800" data-brace="left" />
              <span className="flex flex-col gap-0.5">
                {spec.definition.map((d, i) => <span key={i} data-case={String(i + 1)} className="whitespace-nowrap tabular-nums">{d}</span>)}
              </span>
            </span>
          ) : <span data-case="1" className="tabular-nums">{spec.definition[0]}</span>}
        </div>
        <div className="w-full max-w-[22rem] overflow-x-auto">
          <svg viewBox={`${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`} className="block w-full" role="img" aria-label={spec.altText}>
            {ticksX.map((k) => <line key={`gx${k}`} x1={sx(k)} x2={sx(k)} y1={0} y2={H} stroke={k === 0 ? INK : '#e2e8f0'} strokeWidth={k === 0 ? 1.5 : 1} />)}
            {ticksY.map((k) => <line key={`gy${k}`} y1={sy(k)} y2={sy(k)} x1={0} x2={W} stroke={k === 0 ? INK : '#e2e8f0'} strokeWidth={k === 0 ? 1.5 : 1} />)}
            {spec.asymptotes.map((a) => <line key={`as${a}`} data-asymptote={String(a)} x1={sx(a)} x2={sx(a)} y1={0} y2={H} stroke="#94a3b8" strokeDasharray="5 4" strokeWidth={1.5} />)}
            {spec.branches.map((b, i) => (
              <polyline key={`b${i}`} data-branch={`${b.from},${b.to}`} fill="none" stroke="#7c3aed" strokeWidth={2.5} strokeLinejoin="round"
                points={b.points.map(([x, y]) => `${sx(x).toFixed(2)},${sy(y).toFixed(2)}`).join(' ')} />
            ))}
            {spec.slopes.map((s, i) => {
              const dx = s.side === 'left' ? -1.3 : 1.3, len = Math.hypot(1, s.slope), ux = dx / len, uy = (dx * s.slope) / len;
              const x2 = s.x + ux * 1.6, y2 = s.y + uy * 1.6;
              // c12.28 (checkpoint 136, browser walk): a label placed below a ray that ends on the x-axis lands in the tick-label
              // row (|x|² at 0: both rays lie along the axis, and "slope 0" overprinted the ±2 ticks at every width). Such a
              // label goes above its ray; every other label keeps its c12.26 place.
              const onAxisRow = Math.abs(sy(y2) - axisY) < fs + 4;
              const labelY = onAxisRow ? sy(y2) - 8 : sy(y2) + fs + 6;
              return (
                <g key={`s${i}`} data-slope={s.slopeText} data-side={s.side}>
                  <line x1={sx(s.x)} y1={sy(s.y)} x2={sx(x2)} y2={sy(y2)} stroke="#0f766e" strokeWidth={2} strokeDasharray="6 3" />
                  <text x={sx(x2)} y={labelY} fontSize={fs} textAnchor="middle" fill="#0f766e" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }} data-slope-label="true" aria-label={`${s.side}-hand slope ${s.slopeText}`}>
                    {'slope '}{s.slopeText}
                  </text>
                </g>
              );
            })}
            {/* c12.26 (screenshot review): tick labels are drawn after the curves, with a white halo, so a branch close to an
                axis never hides a tick (ERR-19 requires every negative tick to be readable) */}
            {ticksX.filter((k) => k !== 0 && !labelledOnAxis('x', k)).map((k) => <text key={`tx${k}`} x={sx(k)} y={xTickAbove(k) ? axisY - 6 : axisY + fs + 2} fontSize={fs} textAnchor="middle" fill="#475569" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }} data-tick="x">{minus(k)}</text>)}
            {ticksY.filter((k) => k !== 0 && !labelledOnAxis('y', k)).map((k) => <text key={`ty${k}`} x={yRight(k) ? axisX + 6 : axisX - 6} y={sy(k) + fs / 3} fontSize={fs} textAnchor={yRight(k) ? 'start' : 'end'} fill="#475569" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }} data-tick="y">{minus(k)}</text>)}
            {showO && <text x={axisX - 6} y={axisY + fs + 2} fontSize={fs} textAnchor="end" fill="#475569" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }}>O</text>}
            {spec.points.map((p, i) => (
              <g key={`p${i}`}>
                <circle cx={sx(p.x)} cy={sy(p.y)} r={5} data-point={`${p.xText},${p.yText}`} data-kind={p.kind}
                  fill={p.kind === 'filled' ? INK : '#ffffff'} stroke={INK} strokeWidth={2} />
                {/* a label sits on the side away from the y-axis and away from the x-axis, clear of the tick labels */}
                {p.label && <text x={sx(p.x) + (labelLeft(p) ? -8 : 8)} y={sy(p.y) + (p.y < 0 ? fs + 6 : -8)} fontSize={fs} textAnchor={labelLeft(p) ? 'end' : 'start'} fill="#1e1b4b" stroke="#ffffff" strokeWidth={3} style={{ paintOrder: 'stroke' }} data-point-label="true">{p.label}</text>}
              </g>
            ))}
          </svg>
        </div>
      </div>
      <figcaption className="mt-2 text-sm leading-relaxed text-slate-700">{spec.caption}</figcaption>
    </figure>
  );
}
