// ===========================================================================
// v0.84.0-c12.20 checkpoint 128: RENDERERS FOR CHAPTER 2 (INVERSE TRIGONOMETRIC FUNCTIONS).
//
//   * InverseBranchTable: the domains and principal value branches of the six functions
//     (NCERT L-2.TABLE). It is an HTML table, so it stays complete and readable at 320 px.
//     Every cell is read from the spec, which `buildInverseBranchTable` fills from the
//     single authoritative branch table in `inverseTrig.ts`.
//   * InverseTrigGraph: Fig 2.1–2.6, the restricted function and its inverse on equal axes.
// ===========================================================================

import type { GraphPoint, InverseBranchTableSpec, InverseTrigGraphSpec } from '../../curriculum/inverseTrig';

export function InverseBranchTable({ spec }: { spec: InverseBranchTableSpec }) {
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white p-3" data-visual-kind="inverse_branch_table" aria-label={spec.altText}>
      <table className="w-full border-collapse text-left" style={{ fontSize: 14 }}>
        <caption className="sr-only">{spec.caption}</caption>
        <thead>
          <tr className="border-b border-slate-300">
            <th scope="col" className="py-1 pr-2 font-semibold">Function</th>
            <th scope="col" className="py-1 pr-2 font-semibold">Domain</th>
            <th scope="col" className="py-1 font-semibold">Principal value branch (range)</th>
          </tr>
        </thead>
        <tbody>
          {spec.rows.map((r) => (
            <tr key={r.name} className="border-b border-slate-100 align-top" data-row={r.name}>
              <th scope="row" className="py-1 pr-2 font-medium" style={{ whiteSpace: 'nowrap' }}>{r.notation}</th>
              <td className="py-1 pr-2" style={{ whiteSpace: 'nowrap' }}>{r.domain}</td>
              {/* c12.20: at 320 px the range may wrap after a comma; keeping intervals unbroken overflowed the cell (walk finding) */}
              <td className="py-1">{r.range}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-2 text-sm text-slate-700">{spec.caption}</figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// InverseTrigGraph: the restricted function and its inverse on equal axes, with the mirror line y = x
// (NCERT Fig 2.1–2.6). Each piece of a curve is its own polyline, so no line is drawn across a gap;
// asymptotes are separate guide lines that are not part of either graph. Line style, not colour alone,
// tells the series apart, and a text legend names each one.
// ---------------------------------------------------------------------------

// c12.20 (320 px walk): a 250-unit square keeps 15-unit labels at 12 px or more when the figure is about 210 px wide
const GW = 250; const GPAD = 28;
export function InverseTrigGraph({ spec }: { spec: InverseTrigGraphSpec }) {
  const { min, max } = spec.window;
  const k = (GW - 2 * GPAD) / (max - min); // the same scale on both axes
  const sx = (x: number) => GPAD + (x - min) * k;
  const sy = (y: number) => GW - GPAD - (y - min) * k;
  const path = (pts: readonly GraphPoint[]) => pts.map((p) => `${sx(p.x).toFixed(2)},${sy(p.y).toFixed(2)}`).join(' ');
  const ox = sx(0), oy = sy(0);
  // c12.20 (Firefox walk): estimated label boxes; a y-axis label that would overlap an x-axis label is left out
  // (its value is still on the other axis and in the caption). Text is 15 units high, about 0.62 × 15 per character.
  const FS = 15; const box = (cx: number, cy: number, text: string, anchor: 'middle' | 'start' | 'end') => {
    const wdt = text.length * 0.62 * FS; const left = anchor === 'middle' ? cx - wdt / 2 : anchor === 'start' ? cx : cx - wdt;
    return { l: left - 1, r: left + wdt + 1, t: cy - FS + 2, b: cy + 4 };
  };
  const xBoxes = spec.xTicks.map((t) => box(sx(t.at), t.kind === 'num' ? oy + 17 : oy - 7, t.label, 'middle'));
  const yTicksShown = spec.yTicks.filter((t) => {
    const bx = box(t.kind === 'pi' ? ox - 6 : ox + 6, sy(t.at) + 5, t.label, t.kind === 'pi' ? 'end' : 'start');
    return !xBoxes.some((a) => a.l < bx.r && bx.l < a.r && a.t < bx.b && bx.t < a.b);
  });
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white p-1 sm:p-3" data-visual-kind="inverse_trig_graph" data-figure-ref={spec.figureRef}
      aria-label={spec.altText}>
      <svg viewBox={`0 0 ${GW} ${GW}`} width="100%" style={{ maxWidth: 380, height: 'auto' }} role="img" aria-label={spec.altText}
        data-equal-scale={k.toFixed(6)}>
        <title>{spec.altText}</title>
        {/* axes */}
        <line x1={GPAD} y1={oy} x2={GW - GPAD} y2={oy} stroke="#64748b" strokeWidth={1} data-axis="x" />
        <line x1={ox} y1={GPAD} x2={ox} y2={GW - GPAD} stroke="#64748b" strokeWidth={1} data-axis="y" />
        {/* the mirror line y = x */}
        <line x1={sx(min)} y1={sy(min)} x2={sx(max)} y2={sy(max)} stroke="#475569" strokeWidth={1.2} strokeDasharray="6 4" data-series="mirror" />
        {/* asymptotes: guide lines only */}
        {spec.asymptotes.map((a, i) => (a.orientation === 'vertical'
          ? <line key={`as${i}`} x1={sx(a.at)} y1={GPAD} x2={sx(a.at)} y2={GW - GPAD} stroke="#94a3b8" strokeWidth={1} strokeDasharray="2 3" data-series="asymptote" data-of={a.of} />
          : <line key={`as${i}`} x1={GPAD} y1={sy(a.at)} x2={GW - GPAD} y2={sy(a.at)} stroke="#94a3b8" strokeWidth={1} strokeDasharray="2 3" data-series="asymptote" data-of={a.of} />))}
        {spec.context.map((pts, i) => <polyline key={`c${i}`} points={path(pts)} fill="none" stroke="#94a3b8" strokeWidth={1.2} strokeDasharray="1 3" data-series="context" />)}
        {spec.restricted.map((pts, i) => <polyline key={`r${i}`} points={path(pts)} fill="none" stroke="#0f172a" strokeWidth={2} data-series="restricted" />)}
        {spec.inverse.map((pts, i) => <polyline key={`v${i}`} points={path(pts)} fill="none" stroke="#1d4ed8" strokeWidth={3.2} data-series="inverse" />)}
        {spec.endpoints.map((p, i) => (
          <circle key={`e${i}`} cx={sx(p.x)} cy={sy(p.y)} r={4} fill={p.closed ? (p.on === 'inverse' ? '#1d4ed8' : '#0f172a') : '#ffffff'}
            stroke={p.on === 'inverse' ? '#1d4ed8' : '#0f172a'} strokeWidth={1.5} data-endpoint={p.closed ? 'closed' : 'open'} data-on={p.on} />
        ))}
        {/* tick labels last, with a white halo, so no curve or guide line runs through them */}
        {spec.xTicks.map((t) => (
          <g key={`xt${t.at}`}>
            <line x1={sx(t.at)} y1={oy - 3} x2={sx(t.at)} y2={oy + 3} stroke="#64748b" />
            {/* numbers below the x-axis, multiples of π above it */}
            <text x={sx(t.at)} y={t.kind === 'num' ? oy + 17 : oy - 7} fontSize={15} stroke="#ffffff" strokeWidth={3} paintOrder="stroke" textAnchor="middle" fill="#334155" data-tick="x" data-kind={t.kind}>{t.label}</text>
          </g>
        ))}
        {yTicksShown.map((t) => (
          <g key={`yt${t.at}`}>
            <line x1={ox - 3} y1={sy(t.at)} x2={ox + 3} y2={sy(t.at)} stroke="#64748b" />
            {/* multiples of π left of the y-axis, numbers right of it */}
            <text x={t.kind === 'pi' ? ox - 6 : ox + 6} y={sy(t.at) + 5} fontSize={15} stroke="#ffffff" strokeWidth={3} paintOrder="stroke" textAnchor={t.kind === 'pi' ? 'end' : 'start'} fill="#334155" data-tick="y" data-kind={t.kind}>{t.label}</text>
          </g>
        ))}
      </svg>
      <ul className="mt-2 space-y-0.5 text-sm text-slate-700" data-legend>
        <li><span aria-hidden="true">— </span>{spec.forwardLabel} (thin solid)</li>
        <li><span aria-hidden="true">━ </span>{spec.inverseLabel} (thick solid)</li>
        <li><span aria-hidden="true">- - </span>y = x, the mirror line (dashed)</li>
        <li><span aria-hidden="true">· · </span>the rest of y = {spec.fn} x, not reflected (faint dotted)</li>
        {spec.asymptotes.length > 0 && <li>Guide lines {spec.asymptotes.map((a) => a.label).join(', ')}: asymptotes, not part of either graph</li>}
        {spec.endpoints.length > 0 && <li>Filled dots: endpoints that belong to the graph</li>}
      </ul>
      <figcaption className="mt-1 text-sm text-slate-700">{spec.figureRef} equivalent. {spec.caption}</figcaption>
    </figure>
  );
}
