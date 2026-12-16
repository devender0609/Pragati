// v0.84.0-c12.23 checkpoint 131 — evidence for the corrected Chapter 4 hand-off (brief §27–§29).
// Nothing here is a product determinant: the helpers below are test-local, unexported BigInt oracles used only to
// verify the two hand-off fixtures and the DET-06 counterexample. The export-name bans (C1216 B3, C1219 C5) still
// forbid any determinant, adjugate, inverse computation, rank or solver in src/curriculum.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as M from '../matrix';
import * as Q from '../exactRational';
import { obligationStateOk, stillOpen } from './helpers/obligationLifecycle'; // c12.24 lifecycle

type BM = bigint[][];
const SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const safe = (x: bigint) => x <= SAFE && x >= -SAFE;
const minorOf = (a: BM, r: number, c: number): BM => a.filter((_, i) => i !== r).map((row) => row.filter((_, j) => j !== c));
const sign = (r: number, c: number) => ((r + c) % 2 === 0 ? 1n : -1n);

/** Oracle 1: the Leibniz permutation sum (no minors, no expansion order). */
function leibniz(a: BM): bigint {
  const n = a.length;
  const perms = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
  let s = 0n;
  for (const p of perms([...Array(n).keys()])) {
    let inv = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (p[i] > p[j]) inv++;
    s += (inv % 2 ? -1n : 1n) * p.reduce((t, pj, i) => t * a[i][pj], 1n);
  }
  return s;
}
/** Oracle 2: Laplace expansion along a chosen row, with every minor recorded. */
function expandRow(a: BM, r: number, log: bigint[]): bigint {
  if (a.length === 1) return a[0][0];
  if (a.length === 2) return a[0][0] * a[1][1] - a[0][1] * a[1][0];
  let s = 0n;
  for (let c = 0; c < a.length; c++) { const m = expandRow(minorOf(a, r, c), 0, log); log.push(m); s += sign(r, c) * a[r][c] * m; }
  return s;
}
const transposeB = (a: BM): BM => a[0].map((_, j) => a.map((row) => row[j]));
/** Oracle 3: Bareiss fraction-free elimination (exact divisions). */
function bareiss(a0: BM): bigint {
  const a = a0.map((r) => [...r]); const n = a.length; let prev = 1n; let s = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === 0n) { const p = a.findIndex((row, i) => i > k && row[k] !== 0n); if (p < 0) return 0n; [a[k], a[p]] = [a[p], a[k]]; s = -s; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) {
      const num = a[i][j] * a[k][k] - a[i][k] * a[k][j]; expect(num % prev).toBe(0n); a[i][j] = num / prev;
    }
    prev = a[k][k];
  }
  return s * a[n - 1][n - 1];
}
const cofactors = (a: BM): BM => a.map((row, r) => row.map((_, c) => sign(r, c) * leibniz(minorOf(a, r, c))));

const Mb = 2n ** 52n;
const FA: BM = [[1n, 0n, 0n], [0n, Mb, Mb - 1n], [0n, Mb + 1n, Mb]];
const FB: BM = [[1n, 1n, 0n], [Mb, Mb, 1n], [Mb, Mb - 1n, Mb]];

describe('c12.23 · H — determinants hand-off fixtures, verified independently (no product determinant)', () => {
  it('H1 · both fixtures are valid Pragati matrices today: every entry is a safe integer', () => {
    for (const f of [FA, FB]) {
      const m = M.matrix(f.map((r) => r.map(Number)));
      expect(M.orderOf(m)).toEqual({ rows: 3, cols: 3 });
      for (const r of f) for (const x of r) expect(safe(x)).toBe(true);
    }
  });

  it('H2 · Fixture A: det = 1 by Leibniz, by Bareiss and by expansion along every row and column; temporary products overflow, every minor and cofactor is safe', () => {
    for (const r of [0, 1, 2]) { const log: bigint[] = []; expect(expandRow(FA, r, log)).toBe(1n); expect(log.every(safe)).toBe(true); }
    for (const c of [0, 1, 2]) expect(expandRow(transposeB(FA), c, [])).toBe(1n);
    expect(leibniz(FA)).toBe(1n);
    expect(bareiss(FA)).toBe(1n);
    expect(safe(Mb * Mb)).toBe(false);            // a temporary product M·M
    expect(safe((Mb - 1n) * (Mb + 1n))).toBe(false);
    expect(cofactors(FA).flat().every(safe)).toBe(true); // so adj A and A⁻¹ = adj A are representable
    // the existing exact accumulator already returns this 2×2 minor although both products overflow
    expect(Q.rSumOfProducts([[M.q(2 ** 52), M.q(2 ** 52)], [M.q(-(2 ** 52 - 1)), M.q(2 ** 52 + 1)]])).toEqual(M.q(1));
  });

  it('H3 · Fixture B: det = 1, but expansion along row 1 needs minors M² − M + 1 and M² − M that cannot be stored; along column 3 every minor is safe', () => {
    const log: bigint[] = [];
    expect(expandRow(FB, 0, log)).toBe(1n);
    expect(log).toContain(Mb * Mb - Mb + 1n);
    expect(log).toContain(Mb * Mb - Mb);
    expect(safe(Mb * Mb - Mb + 1n) || safe(Mb * Mb - Mb)).toBe(false);
    const col3: bigint[] = [];
    expect(expandRow(transposeB(FB), 2, col3)).toBe(1n);
    expect(col3.every(safe)).toBe(true);           // the instructional expansion choice changes the intermediates, not the value
    expect(leibniz(FB)).toBe(1n);
    expect(bareiss(FB)).toBe(1n);
    // storing a row-1 minor through the safe-integer path is refused — never rounded
    let err: unknown;
    try { Q.rSumOfProducts([[M.q(2 ** 52), M.q(2 ** 52)], [M.q(-1), M.q(2 ** 52 - 1)]]); } catch (e) { err = e; }
    expect((err as { code?: string })?.code).toBe('OUT_OF_SAFE_RANGE');
  });

  it('H4 · Fixture B: |B| = 1 yet B⁻¹ = adj B is not representable (cofactor (1,1) = M² − M + 1): a representable determinant does not make the inverse representable', () => {
    const C = cofactors(FB);
    expect(C[0][0]).toBe(Mb * Mb - Mb + 1n);
    expect(C.flat().some((x) => !safe(x))).toBe(true);
    // adj B · B = |B| I, checked in BigInt
    const adj = transposeB(C);
    const prod = adj.map((row) => FB[0].map((_, k) => row.reduce((s, x, j) => s + x * FB[j][k], 0n)));
    expect(prod).toEqual([[1n, 0n, 0n], [0n, 1n, 0n], [0n, 0n, 1n]]);
  });
});

describe('c12.23 · T — DET-06 safeguard, with a concrete counterexample (obligation stays OPEN)', () => {
  const A: BM = [[1n, 0n, 0n], [0n, 0n, 0n], [0n, 0n, 0n]];
  it('T1 · A = diag(1, 0, 0): |A| = 0 and adj A = O, so adj(A)B = 0 for every B — including an inconsistent and a consistent right side', () => {
    expect(leibniz(A)).toBe(0n);
    const adj = transposeB(cofactors(A));
    expect(adj.flat().every((x) => x === 0n)).toBe(true);
    const inconsistent = [1n, 1n, 0n]; // row 2 reads 0 = 1
    const consistent = [1n, 0n, 0n];   // x = 1, y and z free
    for (const b of [inconsistent, consistent]) expect(adj.map((r) => r.reduce((s, x, j) => s + x * b[j], 0n))).toEqual([0n, 0n, 0n]);
    // the contradiction is exhibited by a row, not by the adjugate test
    expect(A[1].every((x) => x === 0n) && inconsistent[1] !== 0n).toBe(true);
    // a solution is exhibited for the consistent side, checked with the existing exact multiply
    const X = M.matrix([[1], [7], [-3]]);
    expect(M.compareMatrices(M.multiply(M.matrix(A.map((r) => r.map(Number))), X), M.matrix(consistent.map((x) => [Number(x)]))).equal).toBe(true);
  });

  it('T2 · the four authoring obligations are all still OPEN; DET-06 is not satisfied', () => {
    const ob = JSON.parse(readFileSync(join(process.cwd(), 'class12-source', 'CLASS12_AUTHORING_OBLIGATIONS.json'), 'utf8'));
    const list = (ob.obligations ?? ob) as Array<{ status: string; unitIds?: string[]; unitId?: string }>;
    // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
    // (at c12.23 all four were OPEN and nothing was SATISFIED; checkpoint 132 authored DET-06)
    expect(list.every((o) => obligationStateOk(o as never))).toBe(true);
    expect(stillOpen(list as never).map((o: { requirementId: string }) => o.requirementId).sort()).toEqual(
      list.some((o) => o.status !== 'OPEN_AUTHORING_OBLIGATION') ? ['III.4#02', 'IV.1#03', 'IV.1#08'] : ['II.2#05', 'III.4#02', 'IV.1#03', 'IV.1#08']);
    expect(JSON.stringify(list)).toContain('C12-DET-06');
  });
});
