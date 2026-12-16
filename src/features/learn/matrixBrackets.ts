// v0.84.0-c12.25 checkpoint 133 — MATRIX SQUARE BRACKETS, shared by the matrix renderers.
//
// c12.24 drew a matrix's brackets as a top and bottom border across the WHOLE first and last cells, with rounded
// corners. On a 3-column matrix the result looked like two closed boxes around columns 1 and 3 with an open middle,
// not like square brackets (seen in the c12.24 screenshots of the adjoint lesson at every width). A square bracket is a
// vertical stroke with two SHORT horizontal serifs. The vertical strokes stay as the outer cells' side borders; the
// serifs are short background strokes in the four corner cells, so no cell gets a full-width top or bottom border.
// Determinant BARS are unchanged (side borders only, no serifs): the two delimiters stay visibly different.
import type { CSSProperties } from 'react';

const INK = '#1e293b'; // slate-800, the same colour as the side borders
const SERIF = '0.45rem';
const STROKE = '2px';

/** Side-border classes for an outer cell of a bracketed matrix (the vertical strokes). */
export const bracketSideClass = (first: boolean, last: boolean): string => [first ? 'border-l-2' : '', last ? 'border-r-2' : ''].join(' ');

/** The short corner serifs of a square bracket, for the cell at (first/last column, top/bottom row); undefined elsewhere. */
export function bracketSerifs(first: boolean, last: boolean, top: boolean, bottom: boolean): { style?: CSSProperties; corners?: string } {
  const at: string[] = [];
  if (first && top) at.push('left top');
  if (last && top) at.push('right top');
  if (first && bottom) at.push('left bottom');
  if (last && bottom) at.push('right bottom');
  if (!at.length) return {};
  return {
    corners: at.map((p) => p.split(' ').map((w) => w[0]).join('')).join(' '), // "lt rt lb rb"
    style: {
      backgroundImage: at.map(() => `linear-gradient(${INK}, ${INK})`).join(', '),
      backgroundSize: at.map(() => `${SERIF} ${STROKE}`).join(', '),
      backgroundPosition: at.join(', '),
      backgroundRepeat: 'no-repeat',
    },
  };
}
