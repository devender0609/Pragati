// c12.24 (checkpoint 132): the component-layer audit of the Chapter 4 figures — the same rules the browser walker
// applies, read from a rendered DOM. Brackets and bars are read from border classes here (jsdom computes no CSS).
// Values are re-derived with an independent exact oracle (BigInt fractions), never with determinant.ts.
type F = [bigint, bigint];
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const fr = (n: bigint, d = 1n): F => { if (d < 0n) { n = -n; d = -d; } const k = g(n, d) || 1n; return [n / k, d / k]; };
export const parseF = (t: string): F => { const s = t.trim().replace('−', '-'); const [n, d] = s.split('/'); return fr(BigInt(n), BigInt(d ?? '1')); };
export const showF = (x: F): string => `${x[0] < 0n ? '−' : ''}${x[0] < 0n ? -x[0] : x[0]}${x[1] === 1n ? '' : `/${x[1]}`}`;
const add = (x: F, y: F) => fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const mul = (x: F, y: F) => fr(x[0] * y[0], x[1] * y[1]);
export function detF(a: F[][]): F {
  if (a.length === 1) return a[0][0];
  let s: F = [0n, 1n];
  for (let j = 0; j < a.length; j++) {
    const m = detF(a.slice(1).map((r) => r.filter((_, c) => c !== j)));
    s = add(s, mul(a[0][j], j % 2 ? fr(-m[0], m[1]) : m));
  }
  return s;
}
const cells = (t: Element) => [...t.querySelectorAll('td')];
const grid = (t: Element): F[][] => [...t.querySelectorAll('tr')].map((r) => [...r.querySelectorAll('td')].map((c) => parseF(c.textContent ?? '')));
const barsOk = (t: Element) => {
  const cs = cells(t); if (!cs.length) return false;
  const rows = t.querySelectorAll('tr').length, cols = cs.length / rows;
  const first = cs.filter((_, k) => k % cols === 0), last = cs.filter((_, k) => k % cols === cols - 1);
  return t.getAttribute('data-delimiter') === 'bars' && first.every((c) => c.className.includes('border-l-2')) && last.every((c) => c.className.includes('border-r-2'))
    && cs.every((c) => !c.className.includes('border-t-2') && !c.className.includes('border-b-2') && !c.hasAttribute('data-bracket-corners'));
};
// c12.25 (lifecycle-aware): square brackets are side borders plus short corner serifs (matrixBrackets.ts); a full-width
// top or bottom border on any cell is the c12.24 "closed box" look and is reported as a defect.
const bracketsOk = (t: Element) => { const cs = cells(t); return t.getAttribute('data-delimiter') === 'brackets' && !!cs[0]?.className.includes('border-l-2')
  && (cs[0]?.getAttribute('data-bracket-corners') ?? '').includes('lt') && cs.every((c) => !/border-[tb]-2/.test(c.className)); };

/** Every problem found in one rendered figure (an empty list means it passed). */
export function auditDeterminantFigure(fig: Element): string[] {
  const out: string[] = [];
  const kind = fig.getAttribute('data-visual-kind');
  for (const t of fig.querySelectorAll('table')) {
    for (const c of cells(t)) if (!(c.textContent ?? '').trim()) out.push(`${t.getAttribute('data-matrix-role')} entry ${c.getAttribute('data-entry')} is empty`);
    const d = t.getAttribute('data-delimiter');
    if (d === 'bars' && !barsOk(t)) out.push(`${t.getAttribute('data-matrix-role')}: determinant bars missing or drawn as brackets`);
    if (d === 'brackets' && !bracketsOk(t)) out.push(`${t.getAttribute('data-matrix-role')}: matrix brackets missing`);
  }
  if (kind === 'determinant_expansion') {
    const mode = fig.getAttribute('data-mode');
    if (mode === 'cross') {
      const A = grid(fig.querySelector('[data-matrix-role="determinant"]')!);
      const v = fig.querySelector('[data-value]')?.textContent ?? '';
      if (v !== showF(detF(A))) out.push(`cross: written value ${v} ≠ ${showF(detF(A))}`);
      return out;
    }
    const panels = [...fig.querySelectorAll('[data-term]')];
    let sum: F = [0n, 1n];
    let n = 0;
    for (const p of panels) {
      const [i, j] = p.getAttribute('data-term')!.split(',').map(Number);
      const big = p.querySelector('[data-matrix-role="determinant"]')!;
      const A = grid(big); n = A.length;
      for (const c of cells(big)) {
        const [r, k] = c.getAttribute('data-entry')!.split(',').map(Number);
        const del = c.getAttribute('data-deleted') === 'true', piv = c.getAttribute('data-pivot') === 'true';
        if (del !== (r === i || k === j)) out.push(`term ${i},${j}: cell ${r},${k} wrongly ${del ? 'deleted' : 'kept'}`);
        if (piv !== (r === i && k === j)) out.push(`term ${i},${j}: pivot highlight on ${r},${k}`);
      }
      const surv = A.filter((_, r) => r !== i - 1).map((row) => row.filter((_, k) => k !== j - 1));
      const shown = grid(p.querySelector('[data-matrix-role="minor"]')!);
      if (JSON.stringify(shown.map((r) => r.map(showF))) !== JSON.stringify(surv.map((r) => r.map(showF)))) out.push(`term ${i},${j}: minor array ≠ surviving entries`);
      const m = detF(surv), sign = (i + j) % 2 ? -1n : 1n, cof = fr(sign * m[0], m[1]);
      if ((p.querySelector('[data-minor-value]')?.textContent ?? '') !== showF(m)) out.push(`term ${i},${j}: minor value`);
      if ((p.querySelector('[data-cofactor-value]')?.textContent ?? '') !== showF(cof)) out.push(`term ${i},${j}: cofactor value`);
      if (p.getAttribute('data-sign') !== (sign === 1n ? '+' : '−')) out.push(`term ${i},${j}: sign`);
      const tv = p.querySelector('[data-term-value]');
      if (tv) { const t = mul(A[i - 1][j - 1], cof); sum = add(sum, t); if (tv.textContent !== showF(t)) out.push(`term ${i},${j}: term value`); }
    }
    if (mode === 'expansion') {
      const [kind2, idx] = (fig.getAttribute('data-along') ?? ',').split(',');
      if (panels.length !== n) out.push(`expansion shows ${panels.length} terms for order ${n}`);
      const want = Array.from({ length: n }, (_, t) => (kind2 === 'row' ? `${idx},${t + 1}` : `${t + 1},${idx}`));
      if (panels.map((p) => p.getAttribute('data-term')).join(' ') !== want.join(' ')) out.push(`expansion terms ${panels.map((p) => p.getAttribute('data-term')).join(' ')} ≠ line ${want.join(' ')}`);
      if ((fig.querySelector('[data-sum] [data-value]')?.textContent ?? '') !== showF(sum)) out.push('written total ≠ sum of terms');
    }
  }
  if (kind === 'triangle_area') {
    const V = grid(fig.querySelector('[data-matrix-role="determinant"]')!);
    const d = detF(V), area = mul([1n, 2n], d[0] < 0n ? fr(-d[0], d[1]) : d);
    if ((fig.querySelector('[data-value]')?.textContent ?? '') !== showF(area)) out.push('area value');
    if (fig.querySelectorAll('[data-vertex]').length !== 3) out.push('three vertices are not drawn');
    if (!fig.querySelector(d[0] === 0n ? '[data-shape="segment"]' : '[data-shape="triangle"]')) out.push('shape does not match collinearity');
    if (V.some((r) => showF(r[2]) !== '1')) out.push('vertex determinant column 3 must be ones');
  }
  if (kind === 'matrix_equation') {
    const rows = fig.querySelectorAll('[data-equation]').length;
    if (rows !== Number(fig.getAttribute('data-equations'))) out.push('an equation is missing');
  }
  return out;
}
