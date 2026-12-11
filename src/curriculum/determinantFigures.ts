/**
 * v0.84.0-c12.24 (checkpoint 132) — MODEL-BACKED FIGURES for Chapter 4 (Determinants).
 *
 * Three original representation families (the decomposition lists no mandatory figure for DET-01..07; L-4.CROSS and
 * L-4.ADJ2 are optional support only, so nothing here claims a source-mandated visual):
 *   determinant:expansion  — determinant bars (never matrix brackets), the cross products of an order-2 determinant,
 *                            or one panel per term of an expansion: the deleted row and column, the surviving minor,
 *                            the sign, the cofactor and the term;
 *   coordinate:triangle-area — the actual vertices on a grid, the vertex determinant and ½|Δ|;
 *   matrix:system          — a system of equations beside its matrix form AX = B.
 * A spec carries only the mathematical data. Every displayed number is computed by determinant.ts / matrix.ts in the
 * renderer and the validator, never typed beside the figure.
 */
import { expansion, determinant, triangleArea, type ExpansionLine, type Point } from './determinant';
import { assertNumericMatrix, formatEntry, formatOrder, type Matrix } from './matrix';
import type { Rational } from './exactRational';

// ---------------------------------------------------------------------------
export type DeterminantExpansionSpec = {
  type: 'determinant_expansion';
  status: 'concept_specific';
  id: string;
  /** the matrix's name, e.g. "A" — the figure shows |A| */
  name: string;
  matrix: Matrix;
  /** 'cross': ad − bc for order 2; 'expansion': every term along `along`; 'minor': one entry's minor and cofactor */
  mode: 'cross' | 'expansion' | 'minor';
  along?: ExpansionLine;
  /** one-based entry for mode 'minor' */
  at?: { i: number; j: number };
  caption: string;
  altText: string;
};

export function determinantExpansion(id: string, name: string, A: Matrix,
  opts: { mode: DeterminantExpansionSpec['mode']; along?: ExpansionLine; at?: { i: number; j: number }; caption: string; altText: string }): DeterminantExpansionSpec {
  return { type: 'determinant_expansion', status: 'concept_specific', id, name, matrix: A, mode: opts.mode, along: opts.along, at: opts.at, caption: opts.caption, altText: opts.altText };
}

/** The panels a figure shows, computed from the model (used by the renderer and the validator alike). */
export function expansionPanels(s: DeterminantExpansionSpec) {
  if (s.mode === 'minor') {
    const at = s.at!;
    const row = expansion(s.matrix, { kind: 'row', index: at.i });
    return { value: row.value, terms: row.terms.filter((t) => t.at[1] === at.j) };
  }
  if (s.mode === 'cross') return { value: determinant(s.matrix), terms: [] };
  return expansion(s.matrix, s.along!);
}

export function validateDeterminantExpansion(s: DeterminantExpansionSpec): string[] {
  const e: string[] = [];
  try { assertNumericMatrix(s.matrix, 'the matrix'); } catch (x) { return [`the matrix is malformed: ${(x as Error).message}`]; }
  const n = s.matrix.rows;
  if (s.matrix.cols !== n) return ['a determinant figure needs a square matrix'];
  if (!/^[A-Z]$/.test(s.name)) e.push('a matrix is named by one capital letter');
  if (s.mode === 'cross' && n !== 2) e.push('the cross layout is for order 2');
  if (s.mode === 'expansion' && (!s.along || n < 2)) e.push('an expansion needs order 2 or 3 and a row or column');
  if (s.mode === 'minor' && (!s.at || n < 2 || !(s.at.i >= 1 && s.at.i <= n && s.at.j >= 1 && s.at.j <= n && Number.isInteger(s.at.i) && Number.isInteger(s.at.j)))) e.push('the entry for a minor must lie inside the matrix');
  if (e.length) return e;
  let value: Rational;
  try { value = expansionPanels(s).value; } catch (x) { return [`a displayed quantity cannot be shown exactly: ${(x as Error).message}`]; }
  if (!s.altText.trim()) e.push('altText is required');
  if (!s.altText.includes(formatOrder({ rows: n, cols: n }))) e.push(`altText does not state the order ${formatOrder({ rows: n, cols: n })}`);
  if (s.mode !== 'minor' && !s.altText.includes(`= ${formatEntry(value)}`)) e.push(`altText does not state the value = ${formatEntry(value)}`);
  return e;
}

// ---------------------------------------------------------------------------
export type TriangleAreaSpec = {
  type: 'triangle_area';
  status: 'concept_specific';
  id: string;
  vertices: [Point, Point, Point];
  labels: [string, string, string];
  caption: string;
  altText: string;
};
export function triangleAreaFigure(id: string, vertices: [Point, Point, Point], opts: { labels?: [string, string, string]; caption: string; altText: string }): TriangleAreaSpec {
  return { type: 'triangle_area', status: 'concept_specific', id, vertices, labels: opts.labels ?? ['A', 'B', 'C'], caption: opts.caption, altText: opts.altText };
}
export function validateTriangleArea(s: TriangleAreaSpec): string[] {
  const e: string[] = [];
  let r;
  try { r = triangleArea(...s.vertices); } catch (x) { return [`the vertices are not exact: ${(x as Error).message}`]; }
  if (s.labels.length !== 3 || new Set(s.labels).size !== 3) e.push('three distinct vertex labels are needed');
  if (r.signedDeterminant === null) e.push('the vertex determinant must be displayable');
  if (!s.altText.includes(`area ${formatEntry(r.area)}`) && !s.altText.includes(`area is ${formatEntry(r.area)}`)) e.push(`altText does not state the area ${formatEntry(r.area)}`);
  return e;
}

// ---------------------------------------------------------------------------
export type MatrixEquationSpec = {
  type: 'matrix_equation';
  status: 'concept_specific';
  id: string;
  A: Matrix;
  B: Matrix;
  variables: string[];
  caption: string;
  altText: string;
};
export function matrixEquation(id: string, A: Matrix, B: Matrix, opts: { variables?: string[]; caption: string; altText: string }): MatrixEquationSpec {
  return { type: 'matrix_equation', status: 'concept_specific', id, A, B, variables: opts.variables ?? ['x', 'y', 'z'].slice(0, A.cols), caption: opts.caption, altText: opts.altText };
}
/** "2x − 5y = 1", built from row i of A and B — the equations are read from the matrices, never typed.
 * A fractional coefficient is bracketed, (1/2)x, so it cannot be read as 1/(2x). Zero terms are omitted. */
export function equationOf(s: Pick<MatrixEquationSpec, 'A' | 'B' | 'variables'>, i: number): string {
  const parts: string[] = [];
  s.A.entries[i - 1].forEach((c, j) => {
    if (c.num === 0) return;
    const v = s.variables[j], neg = c.num < 0, a = { num: Math.abs(c.num), den: c.den };
    const coef = a.num === 1 && a.den === 1 ? '' : a.den === 1 ? String(a.num) : `(${a.num}/${a.den})`;
    parts.push(parts.length === 0 ? `${neg ? '−' : ''}${coef}${v}` : `${neg ? '− ' : '+ '}${coef}${v}`);
  });
  // an all-zero row keeps its unknowns visible ("0x + 0y = 5"), so it still reads as an equation in x and y
  const zero = s.variables.map((v, k) => (k === 0 ? `0${v}` : `+ 0${v}`)).join(' ');
  return `${parts.length ? parts.join(' ') : zero} = ${formatEntry(s.B.entries[i - 1][0])}`;
}
export function validateMatrixEquation(s: MatrixEquationSpec): string[] {
  const e: string[] = [];
  try { assertNumericMatrix(s.A, 'A'); assertNumericMatrix(s.B, 'B'); } catch (x) { return [`malformed: ${(x as Error).message}`]; }
  if (s.A.rows !== s.A.cols || s.A.rows < 2 || s.A.rows > 3) e.push('A must be square of order 2 or 3');
  if (s.B.cols !== 1 || s.B.rows !== s.A.rows) e.push('B must be a column with one entry per equation');
  if (s.variables.length !== s.A.cols || new Set(s.variables).size !== s.variables.length || !s.variables.every((v) => /^[a-z]$/.test(v))) e.push('one distinct lower-case letter per unknown, in column order');
  if (e.length) return e;
  for (let i = 1; i <= s.A.rows; i++) if (!s.altText.includes(equationOf(s, i))) e.push(`altText does not state equation ${i}: ${equationOf(s, i)}`);
  return e;
}
