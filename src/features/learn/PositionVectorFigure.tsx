// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — RENDERER FOR POSITION VECTORS IN SPACE
// (the relationship of NCERT Class 12 Fig 10.2).
//
// Arrows start at the chosen origin and end at each point. The projection is
// the SAME deterministic oblique projection `coordinate_3d` uses, and it is
// used only to place ink: every number printed — components and the exact
// magnitude — comes from the vector model, never from a pixel.
//
// A zero vector is not drawn as an arrow (it has no direction); the text
// beneath says so.
// ===========================================================================

import {
  type PositionVectorSpec, formatMagnitude, isZeroVector, orderedTriple as asciiTriple, p3,
  positionVector, project3D,
} from '../../curriculum/coordinateSpace';
import { VecText } from '../../design/LessonBlocks';
import { type Box, type PlacedLabel, type Seg, boxesOverlap, placeLabels, segmentHitsBox } from './labelPlacement';

const SIZE = 280;
/** Coordinates with a true minus sign (U+2212), as the lesson text prints them. */
const orderedTriple = (p: Parameters<typeof asciiTriple>[0]) => asciiTriple(p).replace(/-/g, '−');

/**
 * c12.19 — two arrangements of ONE figure. Below the `sm` breakpoint the
 * wide figure, scaled into a phone-width card, printed its coordinate labels
 * at about 8 px (checkpoint 127 screenshots). The narrow arrangement keeps
 * every piece of geometry — origin, axes, arrows, endpoints, coordinate box,
 * projection — and changes only the typography: the point labels inside the
 * drawing become the point's letter alone, axis letters and vector names grow,
 * and the full coordinates move to a key printed under the drawing at body
 * size. Point and vector stay distinct: points are upright letters at a dot,
 * vectors are bold italic names with an arrow, beside their arrow.
 */
type Mode = 'wide' | 'narrow';
const TYPE: Record<Mode, { axis: number; name: number; point: number }> = {
  wide: { axis: 12, name: 12, point: 11.5 },
  narrow: { axis: 20, name: 20, point: 20 },
};

export function PositionVectorFigure({ spec }: { spec: PositionVectorSpec }) {
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white p-4"
      data-visual-kind="position_vector_3d" aria-label={spec.altText}>
      <div className="sm:hidden" data-layout="narrow">
        <FigureSvg spec={spec} mode="narrow" />
        <p className="mt-1 text-center text-sm text-slate-800" data-coordinate-key>
          {/* each point stays on one line; the "; " between points is ordinary text, so the key wraps between points */}
          {coordinateKey(spec).map((k, i) => (
            <span key={k}>{i > 0 ? '; ' : ''}<span className="whitespace-nowrap">{k}</span></span>
          ))}
        </p>
      </div>
      <div className="hidden sm:block" data-layout="wide">
        <FigureSvg spec={spec} mode="wide" />
      </div>
      <figcaption className="mt-1 text-sm text-slate-700"><VecText>{spec.caption}</VecText></figcaption>
      <ul className="mt-1 space-y-0.5 text-sm text-slate-700">
        {spec.vectors.map(({ point, name }) => {
          const v = positionVector(point, spec.origin);
          return (
            <li key={name} data-vector={name}>
              <VecText>{isZeroVector(v)
                ? `${name}⃗ = ${spec.origin.label}${point.label}⃗ starts and ends at the same point, so its magnitude is 0 and it has no direction.`
                : `${name}⃗ = ${spec.origin.label}${point.label}⃗ runs from ${spec.origin.label}${orderedTriple(spec.origin)} to ${point.label}${orderedTriple(point)}; its magnitude is |${name}⃗| = ${formatMagnitude(v)}.`}</VecText>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

/** The points named in the narrow drawing, with their exact coordinates (from the model). */
export function coordinateKey(spec: PositionVectorSpec): string[] {
  const out = [`${spec.origin.label}${orderedTriple(spec.origin)}`];
  if (spec.origin.id !== 'O') out.push('O(0, 0, 0)');
  for (const { point } of spec.vectors) {
    const k = `${point.label}${orderedTriple(point)}`;
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

function FigureSvg({ spec, mode }: { spec: PositionVectorSpec; mode: Mode }) {
  const at = (x: number, y: number, z: number) => project3D(p3('_', x, y, z, ''), spec.extent, SIZE);
  const o = at(0, 0, 0);
  const num = (r: { num: number; den: number }) => r.num / r.den;
  const axis = (which: 'x' | 'y' | 'z', k = 1) =>
    at(which === 'x' ? spec.extent * k : 0, which === 'y' ? spec.extent * k : 0, which === 'z' ? spec.extent * k : 0);
  const origin = at(num(spec.origin.x), num(spec.origin.y), num(spec.origin.z));
  const box = spec.boxFor ? spec.vectors.find((v) => v.point.id === spec.boxFor)?.point : undefined;
  const mid = `${spec.id}-${mode}-head`;
  const lay = layoutPositionVectorFigure(spec, mode);
  const T = TYPE[mode];
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-sm" role="img" aria-label={spec.altText}>
      <title>{spec.altText}</title>
      <defs>
        <marker id={mid} viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#7c3aed" />
        </marker>
      </defs>
      {(['x', 'y', 'z'] as const).map((w) => {
        const e = axis(w); const l = axis(w, 1.16);
        return (
          <g key={w}>
            <line x1={o.sx} y1={o.sy} x2={e.sx} y2={e.sy} stroke="#334155" strokeWidth="1.4" strokeDasharray={w === 'y' ? '4 3' : undefined} />
            <text x={l.sx} y={l.sy + T.axis / 3} fontSize={T.axis} textAnchor="middle" fill="#334155" data-axis-label={w}>{w.toUpperCase()}</text>
          </g>
        );
      })}
      {box && (() => {
        // The coordinate box: drop from P to the xy-plane, then to each axis.
        const [x, y, z] = [num(box.x), num(box.y), num(box.z)];
        const P = at(x, y, z); const F = at(x, y, 0); const X = at(x, 0, 0); const Y = at(0, y, 0);
        return (
          <g stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3">
            <line x1={P.sx} y1={P.sy} x2={F.sx} y2={F.sy} />
            <line x1={F.sx} y1={F.sy} x2={X.sx} y2={X.sy} />
            <line x1={F.sx} y1={F.sy} x2={Y.sx} y2={Y.sy} />
          </g>
        );
      })()}
      {spec.vectors.map(({ point, name }) => {
        const v = positionVector(point, spec.origin);
        const P = at(num(point.x), num(point.y), num(point.z));
        return (
          <g key={name}>
            {!isZeroVector(v) && (
              <line x1={origin.sx} y1={origin.sy} x2={P.sx} y2={P.sy} stroke="#7c3aed" strokeWidth="2.2" markerEnd={`url(#${mid})`} />
            )}
            <circle cx={P.sx} cy={P.sy} r="3.2" fill="#0f172a" />
            {(() => { const L = lay.labels.find((l) => l.id === `pt-${point.id}`)!; return (
              <text x={L.x} y={L.y} fontSize={L.fontSize} textAnchor={L.anchor} fill="#0f172a" data-point-label={point.id}
                stroke="#ffffff" strokeWidth="3" paintOrder="stroke">{L.text}</text>); })()}
            {!isZeroVector(v) && (
              (() => {
                const N = lay.labels.find((l) => l.id === `name-${name}`)!;
                const lx = N.box.x + N.box.w / 2;
                // baseline and arrow scale with the type size (12 wide, 20 narrow)
                const k = T.name / 12; const ly = N.box.y + 12 * k;
                return (
                  <g data-vector-label={name}>
                    {/* the name with an explicit arrow above it (U+20D7 is not in the UI font) */}
                    <text x={lx} y={ly + 4 * k} fontSize={T.name} fontStyle="italic" fontWeight="700" fill="#6d28d9" textAnchor="middle">{name}</text>
                    <path d={`M${lx - 4 * k} ${ly - 7 * k} H${lx + 3 * k}`} stroke="#6d28d9" strokeWidth={1.2 * Math.min(k, 1.4)} />
                    <path d={`M${lx + 2 * k} ${ly - 9 * k} L${lx + 5 * k} ${ly - 7 * k} L${lx + 2 * k} ${ly - 5 * k} z`} fill="#6d28d9" aria-hidden="true" />
                  </g>
                );
              })()
            )}
          </g>
        );
      })}
      {lay.labels.filter((l) => l.id.startsWith('origin')).map((L) => (
        <text key={L.id} x={L.x} y={L.y} fontSize={L.fontSize} textAnchor={L.anchor} fill="#0f172a" data-point-label={L.id}
          stroke="#ffffff" strokeWidth="3" paintOrder="stroke">{L.text}</text>
      ))}
      {spec.origin.id !== 'O' && (() => { const c = at(0, 0, 0); return <circle cx={c.sx} cy={c.sy} r="2.6" fill="#334155" />; })()}
      {spec.origin.id !== 'O' && <circle cx={origin.sx} cy={origin.sy} r="3.2" fill="#0f172a" />}
    </svg>
  );
}

/**
 * c12.17 — where every piece of ink goes, computed once from the spec. The
 * vector-name labels sit beside their arrows (perpendicular, 60% along);
 * point and origin labels are then placed by placeLabels() so that none
 * crosses an axis, an arrow, the coordinate box or another label. Exported
 * for tests; the mathematics (coordinates, magnitudes) is never touched.
 */
export function layoutPositionVectorFigure(spec: PositionVectorSpec, mode: Mode = 'wide') {
  const T = TYPE[mode]; const ks = T.name / 12; // type scale (1 wide, 5/3 narrow)
  const at = (x: number, y: number, z: number) => project3D(p3('_', x, y, z, ''), spec.extent, SIZE);
  const num = (r: { num: number; den: number }) => r.num / r.den;
  const o = at(0, 0, 0);
  const origin = at(num(spec.origin.x), num(spec.origin.y), num(spec.origin.z));
  const segments: Seg[] = [];
  const avoid: Box[] = [];
  for (const w of ['x', 'y', 'z'] as const) {
    const e = at(w === 'x' ? spec.extent : 0, w === 'y' ? spec.extent : 0, w === 'z' ? spec.extent : 0);
    segments.push({ x1: o.sx, y1: o.sy, x2: e.sx, y2: e.sy });
    const l = at(w === 'x' ? spec.extent * 1.16 : 0, w === 'y' ? spec.extent * 1.16 : 0, w === 'z' ? spec.extent * 1.16 : 0);
    avoid.push({ x: l.sx - 6 * (T.axis / 12), y: l.sy - 8 * (T.axis / 12), w: 12 * (T.axis / 12), h: 14 * (T.axis / 12) });
  }
  const boxPoint = spec.boxFor ? spec.vectors.find((v) => v.point.id === spec.boxFor)?.point : undefined;
  if (boxPoint) {
    const [x, y, z] = [num(boxPoint.x), num(boxPoint.y), num(boxPoint.z)];
    const P = at(x, y, z); const F = at(x, y, 0); const X = at(x, 0, 0); const Y = at(0, y, 0);
    segments.push({ x1: P.sx, y1: P.sy, x2: F.sx, y2: F.sy }, { x1: F.sx, y1: F.sy, x2: X.sx, y2: X.sy }, { x1: F.sx, y1: F.sy, x2: Y.sx, y2: Y.sy });
  }
  const arrows: Array<{ name: string; from: { sx: number; sy: number }; to: { sx: number; sy: number } }> = [];
  for (const { point, name } of spec.vectors) {
    const P = at(num(point.x), num(point.y), num(point.z));
    if (isZeroVector(positionVector(point, spec.origin))) continue;
    segments.push({ x1: origin.sx, y1: origin.sy, x2: P.sx, y2: P.sy });
    arrows.push({ name, from: origin, to: P });
  }
  // A vector's name must read as belonging to ITS arrow: it is placed beside
  // that arrow, a short perpendicular distance from the shaft, at the point
  // along it that crosses nothing and overlaps no other label.
  const names: PlacedLabel[] = [];
  for (const a of arrows) {
    const dx = a.to.sx - a.from.sx; const dy = a.to.sy - a.from.sy; const len = Math.hypot(dx, dy) || 1;
    const nx = dy / len; const ny = -dx / len;
    let best: PlacedLabel | null = null; let bestScore = Infinity; let k = 0;
    for (const d0 of [10, 13, 16, 19, 22, 25]) for (const t of [0.55, 0.45, 0.65, 0.35, 0.75, 0.25, 0.85, 0.15]) for (const side of [ny <= 0 ? 1 : -1, ny <= 0 ? -1 : 1]) {
      const d = d0 * ks;
      const cx = a.from.sx + t * dx + side * nx * d; const cy = a.from.sy + t * dy + side * ny * d;
      // Box covers the letter, its drawn arrow and the descent of the em box
      // in every engine (Firefox reports taller text boxes than Chrome).
      const box: Box = { x: cx - 6 * ks, y: cy - 11 * ks, w: 12 * ks, h: 20 * ks };
      const crossings = segments.filter((sg) => segmentHitsBox(sg, box, 2)).length;
      const overlaps = [...avoid, ...names.map((n) => n.box)].filter((b) => boxesOverlap(b, box)).length;
      const outside = box.x < 0 || box.y < 0 || box.x + box.w > SIZE || box.y + box.h > SIZE ? 1 : 0;
      const score = crossings * 10 + overlaps * 20 + outside * 50 + k * 0.01; k += 1;
      if (score < bestScore) { bestScore = score; best = { id: `name-${a.name}`, text: `${a.name}→`, ax: cx, ay: cy, fontSize: T.name, x: cx, y: cy + 4 * ks, anchor: 'middle', box, crossings }; }
    }
    names.push(best!);
  }
  for (const n of names) avoid.push(n.box);
  // c12.19: in the narrow arrangement a label must not sit on any point's dot either
  if (mode === 'narrow') {
    for (const { point } of spec.vectors) { const P = at(num(point.x), num(point.y), num(point.z)); avoid.push({ x: P.sx - 4, y: P.sy - 4, w: 8, h: 8 }); }
    avoid.push({ x: origin.sx - 4, y: origin.sy - 4, w: 8, h: 8 }, { x: o.sx - 4, y: o.sy - 4, w: 8, h: 8 });
  }
  // wide: "P(2, 3, 6)"; narrow: "P" (the coordinates are in the key under the drawing)
  const tag = (label: string, triple: string) => (mode === 'narrow' ? label : `${label}${triple}`);
  const requests = [
    ...spec.vectors.map(({ point }) => {
      const P = at(num(point.x), num(point.y), num(point.z));
      return { id: `pt-${point.id}`, text: tag(point.label, orderedTriple(point)), ax: P.sx, ay: P.sy, fontSize: T.point };
    }),
    { id: 'origin', text: tag(spec.origin.label, orderedTriple(spec.origin)), ax: origin.sx, ay: origin.sy, fontSize: T.point },
    ...(spec.origin.id !== 'O' ? [{ id: 'origin-coordinate', text: tag('O', '(0, 0, 0)'), ax: o.sx, ay: o.sy, fontSize: T.point }] : []),
  ];
  const labels = placeLabels(requests, segments, { x: 0, y: 0, w: SIZE, h: SIZE }, avoid);
  return { segments, avoid, names, labels: [...names, ...labels] };
}
