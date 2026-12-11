// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — RENDERER FOR THE COMPOSITION ARROW DIAGRAM
// (the relationship of NCERT Class 12 Fig 1.5).
//
// Three sets side by side: the domain of f, the middle set, and the codomain
// of g. Every arrow is read from the relations in the spec, and the g ∘ f
// arrows are computed by `composeFinite` — the SAME operation the lesson
// prose uses — so the picture cannot show a composite the model refuses.
//
// The figure also carries the composite as a list of pairs, so a reader who
// cannot see the SVG still receives the mathematics.
//
// c12.17: the diagram scales to fit its card instead of scrolling (at 320 px
// the third set used to sit off-screen); padding tightens below sm.
//
// c12.18: below the sm breakpoint the SAME diagram is drawn STACKED — A on
// top, the middle set below it, C at the bottom, arrows running downward —
// so it uses the card's full width and its smallest label stays readable
// (the c12.17 scaled side-by-side layout rendered labels at about 7 px at
// 320 px). Both layouts read every set, element, arrow, escape and the
// composite from the same spec and the same model calls; only positions
// differ. The inactive layout is display:none, so it is neither seen nor
// announced.
// ===========================================================================

import { canonicalMembers, isMember } from '../../curriculum/setTheory';
import {
  type CompositionDiagramSpec, composeFinite, composeFiniteOnNaturalDomain, imageOf, relationRange,
} from '../../curriculum/relationsFunctions';

const W = 340;
const COL_X = [60, 170, 280];
const ROW_H = 30;
const TOP = 46;

export function CompositionDiagram({ spec }: { spec: CompositionDiagramSpec }) {
  const A = canonicalMembers(spec.f.source);
  // The middle column is the domain of g; any image of f that escapes it is
  // drawn OUTSIDE the oval, which is exactly why g ∘ f would fail there.
  const middleIn = canonicalMembers(spec.g.source);
  const escaped = canonicalMembers(relationRange(spec.f)).filter((b) => !isMember(spec.g.source, b));
  const middle = [...middleIn, ...escaped];
  const C = canonicalMembers(spec.g.target);
  const rows = Math.max(A.length, middle.length, C.length);
  const H = TOP + rows * ROW_H + 64;
  const y = (k: number, n: number) => TOP + (rows - n) * (ROW_H / 2) + k * ROW_H + ROW_H / 2;
  const pos = (col: number, list: Array<string | number>, m: string | number) =>
    ({ x: COL_X[col], y: y(list.indexOf(m), list.length) });
  const comp = composeFinite(spec.g, spec.f);
  // c12.17 — when g ∘ f is not defined on the whole domain, say where it IS
  // defined, from the same model the lesson uses.
  const natural = composeFiniteOnNaturalDomain(spec.g, spec.f);
  const fName = spec.f.label;
  const gName = spec.g.label;
  const traced = spec.trace;
  const tracedB = traced !== undefined ? imageOf(spec.f, traced) : null;
  const tracedC = tracedB !== null && isMember(spec.g.source, tracedB) ? imageOf(spec.g, tracedB) : null;

  const markerId = `${spec.id}-arrow`;
  const compMarkerId = `${spec.id}-arrow-c`;

  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4"
      data-visual-kind="composition_diagram" aria-label={spec.altText}>
      <div className="sm:hidden" data-layout="stacked">
        <StackedComposition spec={spec} />
      </div>
      <div className="hidden overflow-x-auto sm:block" data-layout="side-by-side">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 420, height: 'auto' }}
          role="img" aria-label={spec.altText}>
          <title>{spec.altText}</title>
          <defs>
            <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
            </marker>
            <marker id={compMarkerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="#7c3aed" />
            </marker>
          </defs>
          {/* the three sets */}
          {([[A, A, spec.f.source.label], [middle, middleIn, spec.g.source.label], [C, C, spec.g.target.label]] as const).map(([list, inside, label], col) => {
            const ys = (inside as Array<string | number>).map((m) => pos(col, list as Array<string | number>, m).y);
            const top = Math.min(...ys); const bottom = Math.max(...ys);
            return (
              <g key={col}>
                <ellipse cx={COL_X[col]} cy={(top + bottom) / 2} rx="30" ry={(bottom - top) / 2 + 20}
                  fill="#f8fafc" stroke="#475569" strokeWidth="1.4" />
                <text x={COL_X[col]} y={18} fontSize="13" fontWeight="700" textAnchor="middle" fill="#0f172a">{label as string}</text>
              </g>
            );
          })}
          {/* f arrows A → B */}
          {A.map((a) => {
            const b = imageOf(spec.f, a);
            if (b === null) return null;
            const p = pos(0, A, a); const q0 = pos(1, middle, b);
            // An image outside the domain of g is drawn beside the oval, and
            // its arrow ends there, so the escape is visible.
            const q = isMember(spec.g.source, b) ? q0 : { x: q0.x + 34, y: q0.y };
            const on = traced === a;
            return <line key={`f-${a}`} x1={p.x + 10} y1={p.y} x2={q.x - 15} y2={q.y} stroke={on ? '#0f172a' : '#64748b'}
              strokeWidth={on ? 2.4 : 1.4} markerEnd={`url(#${markerId})`} />;
          })}
          {/* g arrows B → C */}
          {middleIn.map((b) => {
            const c = imageOf(spec.g, b);
            if (c === null) return null;
            const p = pos(1, middle, b); const q = pos(2, C, c);
            const on = tracedB === b;
            return <line key={`g-${b}`} x1={p.x + 12} y1={p.y} x2={q.x - 15} y2={q.y} stroke={on ? '#0f172a' : '#64748b'}
              strokeWidth={on ? 2.4 : 1.4} markerEnd={`url(#${markerId})`} />;
          })}
          {/* g ∘ f: ONE arrow from set A to set C, beneath the sets (as in the
              textbook figure). The element-by-element composite is stated in
              the text below, read from the model. */}
          {spec.showComposite && comp.ok && (() => {
            const yA = Math.max(...A.map((a) => pos(0, A, a).y)) + 24;
            const yC = Math.max(...C.map((c) => pos(2, C, c).y)) + 24;
            const dip = H - 10;
            return (
              <g data-composite-arrow>
                <path d={`M ${COL_X[0]} ${yA} Q ${COL_X[1]} ${dip + 6} ${COL_X[2]} ${yC}`} fill="none" stroke="#7c3aed"
                  strokeWidth="1.8" strokeDasharray="6 4" markerEnd={`url(#${compMarkerId})`} />
                <text x={COL_X[1]} y={dip - 4} fontSize="12" fontStyle="italic" fontWeight="700" textAnchor="middle" fill="#6d28d9">{`${gName} \u2218 ${fName}`}</text>
              </g>
            );
          })()}
          {/* members */}
          {A.map((a) => { const p = pos(0, A, a); return <text key={`a-${a}`} x={p.x} y={p.y + 4} fontSize="13" textAnchor="middle" fill="#0f172a">{String(a)}</text>; })}
          {middle.map((b) => {
            const p = pos(1, middle, b);
            const out = !isMember(spec.g.source, b);
            return (
              <g key={`b-${b}`}>
                <text x={out ? p.x + 34 : p.x} y={p.y + 4} fontSize="13" textAnchor="middle" fill={out ? '#b91c1c' : '#0f172a'}>{String(b)}</text>
                {out && <text x={p.x + 34} y={p.y + 20} fontSize="11" textAnchor="middle" fill="#b91c1c">not in the domain of {gName}</text>}
              </g>
            );
          })}
          {C.map((c) => { const p = pos(2, C, c); return <text key={`c-${c}`} x={p.x} y={p.y + 4} fontSize="13" textAnchor="middle" fill="#0f172a">{String(c)}</text>; })}
          <text x={(COL_X[0] + COL_X[1]) / 2} y={34} fontSize="12" fontStyle="italic" textAnchor="middle" fill="#334155">{fName}</text>
          <text x={(COL_X[1] + COL_X[2]) / 2} y={34} fontSize="12" fontStyle="italic" textAnchor="middle" fill="#334155">{gName}</text>
        </svg>
      </div>
      <figcaption className="mt-1 text-sm text-slate-700">{spec.caption}</figcaption>
      <p className="mt-1 text-sm text-slate-700" data-composite-pairs>
        {comp.ok
          ? `${gName} ∘ ${fName} sends ${A.map((a) => `${a} to ${imageOf(comp.composite, a)}`).join(', ')}.`
          : comp.reason === 'RANGE_OUTSIDE_DOMAIN'
            ? `${gName} ∘ ${fName} is not defined on the whole of ${spec.f.source.label}: ${comp.detail}.${natural.ok && natural.composite
              ? ` It is defined on {${natural.domain.join(',\u00a0')}}, where it sends ${natural.composite.pairs.map((t) => `${t.coordinates[0]} to ${t.coordinates[1]}`).join(' and ')}.`
              : ''}`
            : `${gName} ∘ ${fName} is not defined: ${comp.detail}.`}
        {tracedC !== null && traced !== undefined ? ` Follow ${traced}: ${fName} gives ${tracedB}, then ${gName} gives ${tracedC}.` : ''}
      </p>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// The stacked layout (narrow screens). Same sets, same arrows, same escape
// marking, same composite rule; rows instead of columns.
// ---------------------------------------------------------------------------
const SW = 252;
const ROW_Y = [52, 152, 252];
const ROW_LABEL_X = 16;
const FIRST_X = 52;
const ESCAPE_X = 212;

function StackedComposition({ spec }: { spec: CompositionDiagramSpec }) {
  const A = canonicalMembers(spec.f.source);
  const middleIn = canonicalMembers(spec.g.source);
  const escaped = canonicalMembers(relationRange(spec.f)).filter((b) => !isMember(spec.g.source, b));
  const C = canonicalMembers(spec.g.target);
  const comp = composeFinite(spec.g, spec.f);
  const fName = spec.f.label;
  const gName = spec.g.label;
  const traced = spec.trace;
  const tracedB = traced !== undefined ? imageOf(spec.f, traced) : null;
  const inside = Math.max(A.length, middleIn.length, C.length, 1);
  // the room inside a row ends earlier when the right margin is needed: for an
  // escaped image, or for the g ∘ f arrow and its label
  const drawComposite = spec.showComposite && comp.ok;
  const lastX = escaped.length || drawComposite ? 160 : 200;
  const step = inside > 1 ? Math.min(60, (lastX - FIRST_X) / (inside - 1)) : 0;
  const xs = (list: Array<string | number>) => {
    const span = step * (list.length - 1);
    const start = FIRST_X + ((lastX - FIRST_X) - span) / 2;
    return (m: string | number) => start + list.indexOf(m) * step;
  };
  const xA = xs(A), xB = xs(middleIn), xC = xs(C);
  // c12.19: an escaped image is explained in two lines UNDER the last row, full width, clear of every arrow
  const H = ROW_Y[2] + 44 + (escaped.length ? 52 : 0);
  const markerId = `${spec.id}-s-arrow`;
  const compMarkerId = `${spec.id}-s-arrow-c`;
  const rowBox = (list: Array<string | number>, x: (m: string | number) => number, y: number) => {
    const lo = list.length ? x(list[0]) : FIRST_X; const hi = list.length ? x(list[list.length - 1]) : FIRST_X;
    return <rect x={lo - 24} y={y - 18} width={hi - lo + 48} height={36} rx={18} fill="#f8fafc" stroke="#475569" strokeWidth="1.4" />;
  };
  return (
    <svg viewBox={`0 0 ${SW} ${H}`} width="100%" style={{ height: 'auto' }} role="img" aria-label={spec.altText}>
      <title>{spec.altText}</title>
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
        </marker>
        <marker id={compMarkerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#7c3aed" />
        </marker>
      </defs>
      {rowBox(A, xA, ROW_Y[0])}
      {rowBox(middleIn, xB, ROW_Y[1])}
      {rowBox(C, xC, ROW_Y[2])}
      {/* set names in the left margin */}
      {[spec.f.source.label, spec.g.source.label, spec.g.target.label].map((l, i) => (
        <text key={`set-${i}`} x={ROW_LABEL_X} y={ROW_Y[i] + 5} fontSize="16" fontWeight="700" textAnchor="middle" fill="#0f172a">{l}</text>
      ))}
      {/* map names between the rows, in the left margin */}
      <text x={ROW_LABEL_X} y={(ROW_Y[0] + ROW_Y[1]) / 2 + 5} fontSize="17" fontStyle="italic" textAnchor="middle" fill="#334155">{fName}</text>
      <text x={ROW_LABEL_X} y={(ROW_Y[1] + ROW_Y[2]) / 2 + 5} fontSize="17" fontStyle="italic" textAnchor="middle" fill="#334155">{gName}</text>
      {/* f arrows, downward */}
      {A.map((a) => {
        const b = imageOf(spec.f, a);
        if (b === null) return null;
        const out = !isMember(spec.g.source, b);
        const x2 = out ? ESCAPE_X : xB(b);
        const on = traced === a;
        return <line key={`sf-${a}`} x1={xA(a)} y1={ROW_Y[0] + 11} x2={x2} y2={ROW_Y[1] - 13} stroke={on ? '#0f172a' : '#64748b'}
          strokeWidth={on ? 2.4 : 1.4} markerEnd={`url(#${markerId})`} />;
      })}
      {/* g arrows, downward */}
      {middleIn.map((b) => {
        const c = imageOf(spec.g, b);
        if (c === null) return null;
        const on = tracedB === b;
        return <line key={`sg-${b}`} x1={xB(b)} y1={ROW_Y[1] + 11} x2={xC(c)} y2={ROW_Y[2] - 13} stroke={on ? '#0f172a' : '#64748b'}
          strokeWidth={on ? 2.4 : 1.4} markerEnd={`url(#${markerId})`} />;
      })}
      {/* g ∘ f: one dashed arrow from row A to row C, down the right margin */}
      {drawComposite && (
        <g data-composite-arrow>
          <path d={`M ${lastX + 30} ${ROW_Y[0]} Q ${lastX + 64} ${ROW_Y[1]} ${lastX + 30} ${ROW_Y[2]}`} fill="none" stroke="#7c3aed"
            strokeWidth="1.8" strokeDasharray="6 4" markerEnd={`url(#${compMarkerId})`} />
          {/* c12.18: the label sits above the first row, right-aligned, so a long name such as f₄⁻¹ ∘ f₄ is never clipped */}
          <text x={SW - 4} y={ROW_Y[0] - 26} fontSize="16" fontStyle="italic" fontWeight="700" textAnchor="end" fill="#6d28d9">{`${gName} \u2218 ${fName}`}</text>
        </g>
      )}
      {/* members */}
      {A.map((a) => <text key={`sa-${a}`} x={xA(a)} y={ROW_Y[0] + 5} fontSize="16" textAnchor="middle" fill="#0f172a">{String(a)}</text>)}
      {middleIn.map((b) => <text key={`sb-${b}`} x={xB(b)} y={ROW_Y[1] + 5} fontSize="16" textAnchor="middle" fill="#0f172a">{String(b)}</text>)}
      {escaped.map((b) => (
        <g key={`se-${b}`} data-escaped={String(b)}>
          <text x={ESCAPE_X} y={ROW_Y[1] + 5} fontSize="16" fontWeight="700" textAnchor="middle" fill="#b91c1c">{String(b)}</text>
          {/* c12.19: the explanation moved below row C (at 320 px the note beside 8 printed at 10.9 px against the edge);
              two centred lines, 24 units apart (c12.18: Firefox needs more than 15 between line boxes) */}
          <text x={SW / 2} y={ROW_Y[2] + 52} fontSize="16" textAnchor="middle" fill="#b91c1c" data-escape-note>{`${String(b)} is not in`}</text>
          <text x={SW / 2} y={ROW_Y[2] + 76} fontSize="16" textAnchor="middle" fill="#b91c1c" data-escape-note>{`the domain of ${gName}`}</text>
        </g>
      ))}
      {C.map((c) => <text key={`sc-${c}`} x={xC(c)} y={ROW_Y[2] + 5} fontSize="16" textAnchor="middle" fill="#0f172a">{String(c)}</text>)}
    </svg>
  );
}

