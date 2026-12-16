// ===========================================================================
// v0.84.0-c12.24 checkpoint 132 — RENDERERS FOR THE CHAPTER 4 FIGURES.
//
// Every number is computed here from the spec's matrix through determinant.ts and formatted by the model's
// formatter. Determinant BARS (side borders only, data-delimiter="bars") are drawn differently from matrix
// BRACKETS (with corner returns, data-delimiter="brackets"), because |A| is a number and A is an array.
// Narrow screens stack the expansion panels; entries keep their full size (nothing is shrunk to fit).
// ===========================================================================
import type { ReactNode } from 'react';
import { type DeterminantExpansionSpec, type MatrixEquationSpec, type TriangleAreaSpec, equationOf, expansionPanels } from '../../curriculum/determinantFigures';
import { triangleArea } from '../../curriculum/determinant';
import { type Matrix, formatEntry, formatOrder, matrix, subscript } from '../../curriculum/matrix';
import type { Rational } from '../../curriculum/exactRational';
import { bracketSerifs, bracketSideClass } from './matrixBrackets';

const f = formatEntry;
const paren = (r: Rational) => (r.num < 0 || r.den !== 1 ? `(${f(r)})` : f(r));

/** One array with bars or brackets. `cellClass(i, j)` and `cellData(i, j)` decorate entries (one-based). */
function Arr({ M, delimiter, role, cellClass, cellData, label }: {
  M: Matrix; delimiter: 'bars' | 'brackets'; role: string; label: string;
  cellClass?: (i: number, j: number) => string; cellData?: (i: number, j: number) => Record<string, string>;
}) {
  return (
    <table className="border-separate border-spacing-0 text-center" data-matrix-role={role} data-delimiter={delimiter} aria-label={label}>
      <tbody>
        {M.entries.map((r, a) => (
          <tr key={a}>
            {r.map((x, b) => {
              const i = a + 1, j = b + 1, first = j === 1, last = j === M.cols, top = i === 1, bottom = i === M.rows;
              // bars: side borders only; brackets: side borders plus short corner serifs (c12.25, matrixBrackets.ts)
              const edge = [bracketSideClass(first, last)];
              const serif = delimiter === 'brackets' ? bracketSerifs(first, last, top, bottom) : {};
              return (
                <td key={b} data-entry={`${i},${j}`} {...(cellData?.(i, j) ?? {})} style={serif.style} data-bracket-corners={serif.corners}
                  className={`min-w-[2.25rem] border-slate-800 px-2 py-1 text-base tabular-nums ${edge.join(' ')} ${cellClass?.(i, j) ?? 'text-slate-900'}`}>
                  {f(x)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Frame({ kind, alt, caption, children, extra }: { kind: string; alt: string; caption: string; children: ReactNode; extra?: Record<string, string> }) {
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4" data-visual-kind={kind} aria-label={alt} {...(extra ?? {})}>
      {children}
      {caption && <figcaption className="mt-3 text-sm text-slate-700">{caption}</figcaption>}
    </figure>
  );
}

// ---------------------------------------------------------------------------
export function DeterminantExpansionFigure({ spec }: { spec: DeterminantExpansionSpec }) {
  const A = spec.matrix, n = A.rows;
  const name = spec.name;
  const ent = (i: number, j: number) => `${name.toLowerCase()}${subscript(i)}${subscript(j)}`;
  if (spec.mode === 'cross') {
    const [[a, b], [c, d]] = A.entries;
    const value = expansionPanels(spec).value;
    return (
      <Frame kind="determinant_expansion" alt={spec.altText} caption={spec.caption} extra={{ 'data-mode': 'cross', 'data-total': f(value) }}>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="text-base font-bold">|{name}| =</span>
          <Arr M={A} delimiter="bars" role="determinant" label={`The determinant of ${name}, order ${formatOrder({ rows: 2, cols: 2 })}`}
            cellClass={(i, j) => (i === j ? 'bg-sky-100 font-bold text-sky-900' : 'bg-amber-100 font-bold text-amber-900')} />
        </div>
        <p className="mt-2 text-center text-base" data-cross-terms="true">
          <span className="text-sky-800">{f(a)} · {paren(d)}</span> − <span className="text-amber-800">{paren(b)} · {paren(c)}</span> = <span data-value="true" className="font-bold">{f(value)}</span>
        </p>
        <p className="text-center text-xs text-slate-600">main diagonal (blue) minus the other diagonal (amber)</p>
      </Frame>
    );
  }
  const P = expansionPanels(spec);
  const line = spec.mode === 'expansion' ? spec.along! : null;
  return (
    <Frame kind="determinant_expansion" alt={spec.altText} caption={spec.caption}
      extra={{ 'data-mode': spec.mode, 'data-order': String(n), ...(line ? { 'data-along': `${line.kind},${line.index}`, 'data-total': f(P.value) } : {}) }}>
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
        {P.terms.map((t) => {
          const [i, j] = t.at;
          return (
            <section key={`${i},${j}`} data-term={`${i},${j}`} data-sign={t.sign === 1 ? '+' : '−'}
              className="rounded-xl border border-slate-200 p-2 sm:p-3">
              <p className="mb-1 text-sm font-semibold text-slate-700">Entry {ent(i, j)} = {f(t.entry)} (row {i}, column {j})</p>
              <div className="flex flex-wrap items-center gap-2">
                <Arr M={A} delimiter="bars" role="determinant" label={`|${name}| with row ${i} and column ${j} crossed out`}
                  cellData={(r, c): Record<string, string> => (r === i && c === j ? { 'data-pivot': 'true', 'data-deleted': 'true' } : r === i || c === j ? { 'data-deleted': 'true' } : { 'data-survivor': 'true' })}
                  cellClass={(r, c) => (r === i && c === j ? 'bg-violet-200 font-bold text-violet-900 ring-2 ring-violet-500' : r === i || c === j ? 'bg-slate-100 text-slate-400 line-through' : 'font-semibold text-slate-900')} />
                <span className="text-base">→</span>
                <span className="text-sm">M{subscript(i)}{subscript(j)} =</span>
                <Arr M={t.submatrix} delimiter="bars" role="minor" label={`The minor M${subscript(i)}${subscript(j)}`} />
                <span className="text-base">= <span data-minor-value="true" className="font-semibold">{f(t.minor)}</span></span>
              </div>
              <p className="mt-1 text-sm">
                sign (−1)<sup>{i}+{j}</sup> = <span className="font-bold">{t.sign === 1 ? '+1' : '−1'}</span>; cofactor A{subscript(i)}{subscript(j)} = <span data-cofactor-value="true" className="font-semibold">{f(t.cofactor)}</span>
              </p>
              {spec.mode === 'expansion' && (
                <p className="text-sm">term: {f(t.entry)} · {paren(t.cofactor)} = <span data-term-value="true" className="font-bold">{f(t.term)}</span></p>
              )}
            </section>
          );
        })}
      </div>
      {line && (
        <p className="mt-3 text-center text-base" data-sum="true">
          |{name}| = {P.terms.map((t) => paren(t.term)).join(' + ')} = <span data-value="true" className="font-bold">{f(P.value)}</span>
        </p>
      )}
    </Frame>
  );
}

// ---------------------------------------------------------------------------
export function TriangleAreaFigure({ spec }: { spec: TriangleAreaSpec }) {
  const r = triangleArea(...spec.vertices);
  const V = matrix(spec.vertices.map(([x, y]) => [x, y, 1]));
  const pts = V.entries.map((row) => [row[0].num / row[0].den, row[1].num / row[1].den]); // drawing only, never arithmetic
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const lo = (v: number[]) => Math.floor(Math.min(0, ...v)) - 1, hi = (v: number[]) => Math.ceil(Math.max(0, ...v)) + 1;
  const [x0, x1, y0, y1] = [lo(xs), hi(xs), lo(ys), hi(ys)];
  const W = 320, H = Math.max(200, Math.round((W * (y1 - y0)) / (x1 - x0))), sx = (x: number) => ((x - x0) / (x1 - x0)) * W, sy = (y: number) => H - ((y - y0) / (y1 - y0)) * H;
  const grid: number[] = []; for (let k = Math.ceil(x0); k <= x1; k++) grid.push(k);
  const gridY: number[] = []; for (let k = Math.ceil(y0); k <= y1; k++) gridY.push(k);
  return (
    <Frame kind="triangle_area" alt={spec.altText} caption={spec.caption} extra={{ 'data-area': f(r.area), 'data-collinear': String(r.collinear) }}>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <svg viewBox={`-28 -14 ${W + 56} ${H + 28}`} className="w-full max-w-[22rem]" role="img" aria-label={spec.altText}>
          {grid.map((k) => <line key={`x${k}`} x1={sx(k)} x2={sx(k)} y1={0} y2={H} stroke={k === 0 ? '#334155' : '#e2e8f0'} strokeWidth={k === 0 ? 1.5 : 1} />)}
          {gridY.map((k) => <line key={`y${k}`} y1={sy(k)} y2={sy(k)} x1={0} x2={W} stroke={k === 0 ? '#334155' : '#e2e8f0'} strokeWidth={k === 0 ? 1.5 : 1} />)}
          {r.collinear
            ? <polyline data-shape="segment" points={pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')} fill="none" stroke="#7c3aed" strokeWidth={2.5} />
            : <polygon data-shape="triangle" points={pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')} fill="#ede9fe" stroke="#7c3aed" strokeWidth={2.5} />}
          {pts.map((p, k) => (
            <g key={k} data-vertex={spec.labels[k]}>
              <circle cx={sx(p[0])} cy={sy(p[1])} r={4} fill="#4c1d95" />
              <text x={sx(p[0]) + 6} y={sy(p[1]) - 6} fontSize="13" fill="#1e1b4b" data-vertex-label="true">
                {spec.labels[k]}({f(V.entries[k][0])}, {f(V.entries[k][1])})
              </text>
            </g>
          ))}
        </svg>
        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="text-base">Δ =</span>
            <Arr M={V} delimiter="bars" role="determinant" label="The vertex determinant" />
            <span className="text-base">= <span data-signed="true" className="font-semibold">{r.signedDeterminant ? f(r.signedDeterminant) : '—'}</span></span>
          </div>
          <p className="mt-2 text-base">Area = ½ · |Δ| = <span data-value="true" className="font-bold">{f(r.area)}</span>{r.collinear ? ' (collinear)' : ''}</p>
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------------------
export function MatrixEquationFigure({ spec }: { spec: MatrixEquationSpec }) {
  const X = { kind: 'symbolic-column', vars: spec.variables };
  return (
    <Frame kind="matrix_equation" alt={spec.altText} caption={spec.caption} extra={{ 'data-equations': String(spec.A.rows) }}>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-6">
        <ol className="space-y-1 text-base" aria-label="The equations">
          {spec.A.entries.map((_, i) => <li key={i} data-equation={String(i + 1)} className="tabular-nums">{equationOf(spec, i + 1)}</li>)}
        </ol>
        <div className="flex flex-wrap items-center justify-center gap-2" aria-label="The same system as AX = B">
          <Arr M={spec.A} delimiter="brackets" role="coefficients" label={`A, order ${formatOrder({ rows: spec.A.rows, cols: spec.A.cols })}`} />
          <table className="border-separate border-spacing-0 text-center" data-matrix-role="unknowns" data-delimiter="brackets" aria-label="X">
            <tbody>
              {X.vars.map((v, k) => (
                <tr key={v}><td data-entry={`${k + 1},1`} style={bracketSerifs(true, true, k === 0, k === X.vars.length - 1).style}
                  data-bracket-corners={bracketSerifs(true, true, k === 0, k === X.vars.length - 1).corners}
                  className="min-w-[2.25rem] border-l-2 border-r-2 border-slate-800 px-2 py-1 text-base italic">{v}</td></tr>
              ))}
            </tbody>
          </table>
          <span className="text-base">=</span>
          <Arr M={spec.B} delimiter="brackets" role="constants" label="B" />
        </div>
      </div>
    </Frame>
  );
}
