// v0.84.0-c12.23 checkpoint 131 — Stage C: the matrix:row-by-column representation, audited at each layer
// (brief §23–§24). Each deliberate defect is planted in an ISOLATED fixture (a copy of a spec, or a rendered DOM
// in jsdom); no production instructional evidence is changed. The browser-layer controls are separate runs of
// the walker (qa-results/c12_23-matrices/NEGATIVE_CONTROLS.json); this file never claims browser detection.
/* eslint-disable no-sparse-arrays */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import * as M from '../matrix';
import * as C from '../class12MatricesSections';
import { MatrixProductFigure } from '../../features/learn/MatrixProductFigure';
import { validateVisual } from '../visualSpecification';

type Spec = M.MatrixProductSpec;
const clone = (s: Spec, patch: Partial<Spec>): Spec => ({ ...s, ...patch });

/**
 * The component-layer audit: the same rules the browser walker applies, read from the rendered DOM. Brackets are
 * read from the border classes here (jsdom computes no CSS); the walker reads computed border widths.
 */
function auditDom(root: HTMLElement): string[] {
  const out: string[] = [];
  for (const pn of root.querySelectorAll('[data-panel]')) {
    const [i, k] = pn.getAttribute('data-panel')!.split(',').map(Number);
    const tab = (role: string) => {
      const cells = [...pn.querySelectorAll(`[data-matrix-role="${role}"] td`)];
      const rows = pn.querySelectorAll(`[data-matrix-role="${role}"] tr`).length;
      return { cells, rows, cols: rows ? cells.length / rows : 0 };
    };
    const L = tab('left'), R = tab('right'), P = tab('product');
    for (const [role, t] of [['left', L], ['right', R], ['product', P]] as const) {
      if (!Number.isInteger(t.cols) || t.cols === 0) out.push(`${i},${k}: ${role} has an incomplete row`);
      for (const c of t.cells) if (!(c.textContent ?? '').trim()) out.push(`${i},${k}: ${role} entry ${c.getAttribute('data-entry')} is empty`);
      const first = t.cells.find((c) => c.getAttribute('data-entry') === '1,1');
      const last = t.cells.find((c) => c.getAttribute('data-entry') === `${t.rows},${t.cols}`);
      if (!first?.className.includes('border-l-2') || !last?.className.includes('border-r-2')) out.push(`${i},${k}: ${role} bracket missing`);
    }
    const act = (t: typeof L) => t.cells.filter((c) => c.getAttribute('data-active') === 'true').map((c) => c.getAttribute('data-entry'));
    if (act(L).join() !== Array.from({ length: L.cols }, (_, j) => `${i},${j + 1}`).join()) out.push(`${i},${k}: left highlight ${act(L)}`);
    if (act(R).join() !== Array.from({ length: R.rows }, (_, j) => `${j + 1},${k}`).join()) out.push(`${i},${k}: right highlight ${act(R)}`);
    if (act(P).join() !== `${i},${k}`) out.push(`${i},${k}: product highlight ${act(P)}`);
    const lv = L.cells.filter((c) => c.getAttribute('data-active') === 'true').map((c) => c.textContent);
    const rv = R.cells.filter((c) => c.getAttribute('data-active') === 'true').map((c) => c.textContent);
    const br = (t: string | null) => (/^−|\//.test(t ?? '') ? `(${t})` : t);
    if (pn.querySelector('[data-terms]')?.textContent !== lv.map((a, t) => `${br(a)} · ${br(rv[t])}`).join(' + ')) out.push(`${i},${k}: written terms ≠ highlighted entries`);
    const pv = P.cells.find((c) => c.getAttribute('data-active') === 'true')?.textContent;
    if ((pn.querySelector('[data-value]')?.textContent ?? '').replace(/^ = /, '') !== pv) out.push(`${i},${k}: written value ≠ highlighted entry`);
    if (!(i >= 1 && k >= 1 && i <= P.rows && k <= P.cols)) out.push(`${i},${k}: outside the product`);
  }
  const coords = [...root.querySelectorAll('[data-panel]')].map((pn) => pn.getAttribute('data-panel'));
  if (new Set(coords).size !== coords.length) out.push(`duplicated panel: ${coords.join(' ')}`);
  const need = root.querySelector('[data-require-all-panels]')?.getAttribute('data-require-all-panels');
  if (need) {
    const [nr, nc] = need.split('x').map(Number);
    const want: string[] = []; for (let a = 1; a <= nr; a++) for (let c = 1; c <= nc; c++) want.push(`${a},${c}`);
    if (coords.join(' ') !== want.join(' ')) out.push(`required panels ${want.join(' ')}, rendered ${coords.join(' ')}`);
  }
  return out;
}

describe('c12.23 · K — model-validator layer', () => {
  const F = C.MAT05_FIG;
  it('K1 · the required L-3.ROWBYCOL figure: all four panels, once each, in row-major order; omission, duplication, reordering and invalid coordinates fail', () => {
    expect(F.requireAllPanels).toBe(true);
    expect(F.panels).toEqual([{ i: 1, k: 1 }, { i: 1, k: 2 }, { i: 2, k: 1 }, { i: 2, k: 2 }]);
    expect(validateVisual(F)).toEqual([]);
    const errs = (p: Partial<Spec>) => validateVisual(clone(F, p)).join(' | ');
    expect(errs({ panels: F.panels.slice(0, 3) })).toMatch(/every entry of the product must have its panel/); // omitted
    expect(errs({ panels: [...F.panels, { i: 1, k: 1 }] })).toMatch(/is repeated/);                       // duplicated
    expect(errs({ panels: [F.panels[1], F.panels[0], F.panels[2], F.panels[3]] })).toMatch(/row-major order/); // reordered
    expect(errs({ panels: [{ i: 0, k: 1 }, ...F.panels.slice(1)] })).toMatch(/outside the product/);        // invalid coordinate
    expect(errs({ panels: [{ i: 1, k: 3 }, ...F.panels.slice(1)] })).toMatch(/outside the product/);
    expect(errs({ panels: [{ i: 1.5, k: 1 }, ...F.panels.slice(1)] })).toMatch(/outside the product/);
    expect(errs({ panels: [, ...F.panels.slice(1)] as unknown as Spec['panels'] })).toMatch(/panel 1 is missing/);
    expect(errs({ panels: [] })).toMatch(/at least one entry/);
    // a figure that explains only some entries is still allowed when completeness is not required (e.g. the shop figure)
    expect(validateVisual(C.MAT05_FIG_SHOP)).toEqual([]);
    expect(C.MAT05_FIG_SHOP.requireAllPanels).toBeUndefined();
  });

  it('K2 · a missing or malformed operand entry, a non-conformable pair or a wrong stated order in the alt text fails validation', () => {
    const holed = { kind: 'matrix', rows: 2, cols: 3, entries: [[{ num: 1, den: 1 }, , { num: 3, den: 1 }], C.MAT05_A.entries[1]] } as unknown as M.Matrix;
    expect(validateVisual(clone(F, { left: holed })).join()).toMatch(/missing/);
    expect(validateVisual(clone(F, { right: C.MAT05_A })).join()).toMatch(/not defined/);
    expect(validateVisual(clone(F, { altText: F.altText.replace('2 × 3', '3 × 2') })).join()).toMatch(/does not state the order 2 × 3/);
  });
});

describe('c12.23 · D — component layer (rendered DOM in jsdom)', () => {
  const renderFig = () => render(<MatrixProductFigure spec={C.MAT05_FIG} />);
  it('D1 · the production figure passes the DOM audit; every panel computes the hand value', () => {
    const { container, unmount } = renderFig();
    expect(auditDom(container)).toEqual([]);
    const vals = [...container.querySelectorAll('[data-value]')].map((v) => v.textContent);
    expect(vals).toEqual([' = 58', ' = 64', ' = 139', ' = 154']); // 7+18+33, 8+20+36, 28+45+66, 32+50+72
    expect(container.querySelector('[data-visual-kind="matrix_product"]')!.getAttribute('data-require-all-panels')).toBe('2x2');
    unmount();
  });

  // each planted DOM defect must be reported by the audit (a renderer bug of that kind would be caught here)
  const DEFECTS: Array<[string, (root: HTMLElement) => void, RegExp]> = [
    ['missing matrix entry', (r) => { r.querySelector('[data-panel="1,1"] [data-matrix-role="left"] td[data-entry="1,3"]')!.textContent = ''; }, /left entry 1,3 is empty/],
    ['missing bracket', (r) => { const c = r.querySelector('[data-panel="2,2"] [data-matrix-role="right"] td[data-entry="1,1"]')!; c.className = c.className.replace('border-l-2', ''); }, /right bracket missing/],
    ['incorrect highlighted row', (r) => { const p = r.querySelector('[data-panel="1,2"]')!;
      p.querySelectorAll('[data-matrix-role="left"] td').forEach((c) => { const row = c.getAttribute('data-entry')!.split(',')[0]; if (row === '1') c.removeAttribute('data-active'); else c.setAttribute('data-active', 'true'); }); }, /1,2: left highlight/],
    ['incorrect highlighted column', (r) => { const p = r.querySelector('[data-panel="2,1"]')!;
      p.querySelectorAll('[data-matrix-role="right"] td').forEach((c) => { const col = c.getAttribute('data-entry')!.split(',')[1]; if (col === '1') c.removeAttribute('data-active'); else c.setAttribute('data-active', 'true'); }); }, /2,1: right highlight/],
    ['wrong result-entry highlight', (r) => { const p = r.querySelector('[data-panel="1,1"]')!;
      p.querySelector('[data-matrix-role="product"] td[data-entry="1,1"]')!.removeAttribute('data-active'); p.querySelector('[data-matrix-role="product"] td[data-entry="2,2"]')!.setAttribute('data-active', 'true'); }, /1,1: product highlight/],
    ['written arithmetic inconsistent with the model', (r) => { r.querySelector('[data-panel="2,2"] [data-value]')!.textContent = ' = 155'; }, /2,2: written value/],
    ['written terms inconsistent with the highlight', (r) => { r.querySelector('[data-panel="1,2"] [data-terms]')!.textContent = '1 · 8 + 2 · 10 + 3 · 11'; }, /1,2: written terms/],
    ['omitted required panel (in the rendered output)', (r) => { r.querySelector('[data-panel="2,1"]')!.remove(); }, /required panels 1,1 1,2 2,1 2,2, rendered 1,1 1,2 2,2/],
    ['duplicated panel (in the rendered output)', (r) => { const p = r.querySelector('[data-panel="1,1"]')!; p.after(p.cloneNode(true)); }, /duplicated panel/],
    ['invalid panel coordinate (in the rendered output)', (r) => { r.querySelector('[data-panel="2,2"]')!.setAttribute('data-panel', '3,2'); }, /3,2: outside the product/],
  ];
  for (const [what, plant, want] of DEFECTS) {
    it(`D2 · planted DOM defect is reported: ${what}`, () => {
      const { container, unmount } = renderFig();
      plant(container);
      expect(auditDom(container).join(' | ')).toMatch(want);
      unmount();
    });
  }
});
