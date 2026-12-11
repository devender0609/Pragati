// ===========================================================================
// v0.84.0-c12.22 checkpoint 130 — RENDERER FOR THE PRODUCT RULE, ROW BY
// COLUMN (the layout of NCERT Class 12 L-3.ROWBYCOL, folio 52).
//
// One panel per chosen entry (i, k) of AB. Each panel shows A with row i
// highlighted, B with column k highlighted and AB with entry (i, k)
// highlighted, and writes the row-by-column sum out underneath. EVERY value —
// the highlighted entries, each term, each partial product and the entry of
// AB — is read from the model (productEntryTerms, qMul, multiply) through the
// model's formatter. Nothing is typed beside the figure, so the highlight and
// the arithmetic cannot drift apart.
//
// The matrices are real <table>s (a screen reader announces each entry with
// its row and column). The three matrices of a panel sit in one flex row that
// WRAPS: on a narrow phone they stack (A, then B, then AB) instead of being
// squeezed, so no column is hidden and no entry is clipped.
// ===========================================================================

import {
  type Matrix, type MatrixProductSpec, entry, formatEntry, formatOrder, formatProductTerms, multiply, orderOf,
  productEntryTerms, qMul,
} from '../../curriculum/matrix';

type Active = { row?: number; col?: number; at?: [number, number] };

function MiniMatrix({ name, m, active, role }: { name: string; m: Matrix; active: Active; role: 'left' | 'right' | 'product' }) {
  const rows = Array.from({ length: m.rows }, (_, i) => i + 1);
  const cols = Array.from({ length: m.cols }, (_, j) => j + 1);
  const isActive = (i: number, j: number) =>
    active.row === i || active.col === j || (active.at !== undefined && active.at[0] === i && active.at[1] === j);
  return (
    <div className="flex flex-col items-center" data-matrix-role={role}>
      <span className="mb-1 text-xs font-semibold text-slate-600">
        <span className="text-sm font-bold text-slate-900">{name}</span>{' '}
        <span className="whitespace-nowrap">({formatOrder(orderOf(m))})</span>
      </span>
      <table className="border-separate border-spacing-0 text-center" aria-label={`${name}, order ${formatOrder(orderOf(m))}`}>
        <tbody>
          {rows.map((i) => (
            <tr key={i}>
              {cols.map((j) => {
                const first = j === 1; const last = j === m.cols; const top = i === 1; const bottom = i === m.rows;
                const br = [
                  first ? 'border-l-2' : '', last ? 'border-r-2' : '',
                  first && top ? 'rounded-tl-md border-t-2' : '', last && top ? 'rounded-tr-md border-t-2' : '',
                  first && bottom ? 'rounded-bl-md border-b-2' : '', last && bottom ? 'rounded-br-md border-b-2' : '',
                ].join(' ');
                const on = isActive(i, j);
                return (
                  <td key={j} data-entry={`${i},${j}`} data-active={on ? 'true' : undefined}
                    aria-label={`row ${i}, column ${j}: ${formatEntry(entry(m, i, j))}${on ? ' (highlighted)' : ''}`}
                    className={`min-w-[2rem] border-slate-800 px-1.5 py-1 text-sm tabular-nums sm:min-w-[2.5rem] sm:px-2 ${br} ${on ? 'bg-violet-100 font-bold text-violet-900' : 'text-slate-900'}`}>
                    {formatEntry(entry(m, i, j))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MatrixProductFigure({ spec }: { spec: MatrixProductSpec }) {
  const A = spec.left; const B = spec.right;
  const AB = multiply(A, B);
  const P = `${spec.leftName}${spec.rightName}`;
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4"
      data-visual-kind="matrix_product" aria-label={spec.altText}
      data-require-all-panels={spec.requireAllPanels ? `${A.rows}x${B.cols}` : undefined}>
      <ol className="space-y-4">
        {spec.panels.map(({ i, k }) => {
          const terms = productEntryTerms(A, B, i, k);
          const products = terms.map(([a, b]) => qMul(a, b));
          const value = entry(AB, i, k);
          return (
            <li key={`${i},${k}`} data-panel={`${i},${k}`} className="rounded-xl bg-slate-50 px-2 py-3 sm:px-3">
              <p className="mb-2 text-sm font-semibold text-slate-800">
                Entry in row {i}, column {k} of {P}
              </p>
              <div className="flex flex-wrap items-end justify-center gap-x-4 gap-y-3">
                <MiniMatrix name={spec.leftName} m={A} active={{ row: i }} role="left" />
                <MiniMatrix name={spec.rightName} m={B} active={{ col: k }} role="right" />
                <MiniMatrix name={P} m={AB} active={{ at: [i, k] }} role="product" />
              </div>
              <p className="mt-2 text-center text-sm text-slate-800" data-expansion={`${i},${k}`}>
                <span className="text-slate-600">Row {i} of {spec.leftName} with column {k} of {spec.rightName}: </span>
                <span className="whitespace-normal tabular-nums" data-terms>{formatProductTerms(terms)}</span>
                {terms.length > 1 && (
                  <span className="tabular-nums" data-products>{' = '}{products.map((x) => formatEntry(x)).join(' + ').replace(/\+ −/g, '− ')}</span>
                )}
                <span className="font-bold tabular-nums text-violet-900" data-value>{' = '}{formatEntry(value)}</span>
              </p>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-3 text-sm text-slate-700">{spec.caption}</figcaption>
    </figure>
  );
}
