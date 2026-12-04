// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — RENDERER FOR A MATRIX WITH ITS ROWS AND
// COLUMNS NAMED (the layout of NCERT Class 12 L-3.ROWCOL).
//
// A real <table>, not a picture: a screen reader announces "row 2, column 1"
// with the entry, which is exactly the indexing the unit teaches. Brackets
// are drawn as borders on the entry block. Every value is read from the
// spec's semantic matrix through the model's formatter, never from a string
// typed beside it.
//
// A wide matrix scrolls INSIDE its own frame on a narrow phone (legitimate
// local scrolling) rather than pushing the page sideways. c12.17: header
// labels may wrap ("Column" over "1") and padding tightens below the sm
// breakpoint so that the pilot's matrices fit at 320 px with no column hidden;
// the walk harness now fails any matrix whose frame still overflows.
// ===========================================================================

import { type MatrixArraySpec, entryName, formatLinear, matrixArrayOrder, symbolicEntry } from '../../curriculum/matrix';

export function MatrixArrayFigure({ spec }: { spec: MatrixArraySpec }) {
  const m = spec.matrix;
  const rowsIdx = Array.from({ length: m.rows }, (_, i) => i + 1);
  const colsIdx = Array.from({ length: m.cols }, (_, j) => j + 1);
  const hi = (i: number, j: number) =>
    (spec.highlight ?? []).some((h) => h.i === i && h.j === j) || spec.highlightRow === i || spec.highlightColumn === j;
  const rowLabel = (i: number) => spec.rowLabels?.[i - 1] ?? `Row ${i}`;
  const colLabel = (j: number) => spec.columnLabels?.[j - 1] ?? `Column ${j}`;
  const showHeaders = spec.labelRowsAndColumns;

  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4"
      data-visual-kind="matrix_array" aria-label={spec.altText}>
      <div className="overflow-x-auto" tabIndex={0} aria-label={`Matrix ${spec.name}, order ${matrixArrayOrder(spec)}`}>
        <table className="mx-auto border-separate border-spacing-0 text-center">
          <caption className="sr-only">{spec.altText}</caption>
          {showHeaders && (
            <thead>
              <tr>
                <th scope="col" className="px-1 pb-1 text-left align-bottom text-xs font-semibold text-slate-500 sm:px-2">
                  <span className="text-base font-bold text-slate-900">{spec.name}</span>{' '}
                  <span className="whitespace-nowrap text-xs font-medium text-slate-500">({matrixArrayOrder(spec)})</span>
                </th>
                {colsIdx.map((j) => (
                  <th key={j} scope="col"
                    className={`px-1 pb-1 align-bottom text-xs font-semibold leading-tight sm:px-2 ${spec.highlightColumn === j ? 'text-violet-700' : 'text-slate-500'}`}>
                    {colLabel(j)}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rowsIdx.map((i) => (
              <tr key={i}>
                {showHeaders ? (
                  <th scope="row"
                    className={`pr-2 text-right text-xs font-semibold leading-tight sm:pr-3 ${spec.highlightRow === i ? 'text-violet-700' : 'text-slate-500'}`}>
                    {rowLabel(i)}
                  </th>
                ) : i === 1 ? (
                  <th scope="row" rowSpan={m.rows} className="pr-3 text-right align-middle text-base font-bold text-slate-900">
                    {spec.name} =
                  </th>
                ) : null}
                {colsIdx.map((j) => {
                  const first = j === 1; const last = j === m.cols;
                  const top = i === 1; const bottom = i === m.rows;
                  // Bracket borders on the outer cells only.
                  const br = [
                    first ? 'border-l-2' : '', last ? 'border-r-2' : '',
                    first && top ? 'rounded-tl-md border-t-2' : '', last && top ? 'rounded-tr-md border-t-2' : '',
                    first && bottom ? 'rounded-bl-md border-b-2' : '', last && bottom ? 'rounded-br-md border-b-2' : '',
                  ].join(' ');
                  return (
                    <td key={j} data-entry={`${i},${j}`}
                      className={`min-w-[2.5rem] border-slate-800 px-2 py-1.5 sm:min-w-[3rem] sm:px-3 ${br} ${hi(i, j) ? 'bg-violet-100 font-bold text-violet-900' : 'text-slate-900'}`}>
                      <span className="block text-base tabular-nums">{formatLinear(symbolicEntry(m, i, j))}</span>
                      {spec.showEntryNames && (
                        <span className="block text-[0.7rem] text-slate-500">{entryName(spec.entryLetter, i, j)}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-2 text-sm text-slate-700">{spec.caption}</figcaption>
    </figure>
  );
}
