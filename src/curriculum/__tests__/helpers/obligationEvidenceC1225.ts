// c12.25 (checkpoint 133, brief §21–§22): a MACHINE-CHECKABLE reading of the II.2#05 satisfaction evidence.
// It checks what structure can check: that the cited items exist in the artifact, that each cited system really has
// the claimed exact classification (by the production classifier AND an independent rank comparison), that the item's
// own student-facing text shows that system and states the right outcome, that the inconclusive case is taught both
// ways, that no sentence states a false decisive rule, and that the record names this artifact. It CANNOT judge whether
// the explanation is clear, well paced or pedagogically sound — that remains instructional review (and, later, human
// review). Passing this check is structural completeness, not instructional quality.
import type { AuthoredSection } from '../../authoredSection';
import { type Matrix, matrix, bracketForm } from '../../matrix';
import { classifySystem } from '../../determinant';
import { equationOf } from '../../determinantFigures';

export type EvidenceRecord = {
  status: string; unitId: string; child: string; artifactId: string;
  evidence: Record<string, string[] | string>; humanReviewed: boolean; published: boolean;
};
export type CitedSystem = { A: Matrix; B: Matrix };

type F = [bigint, bigint];
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const fr = (n: bigint, d = 1n): F => { if (d < 0n) { n = -n; d = -d; } const k = g(n, d) || 1n; return [n / k, d / k]; };
const fsub = (x: F, y: F): F => fr(x[0] * y[1] - y[0] * x[1], x[1] * y[1]);
const fmul = (x: F, y: F): F => fr(x[0] * y[0], x[1] * y[1]);
const fdiv = (x: F, y: F): F => fr(x[0] * y[1], x[1] * y[0]);
/** independent rank by fraction elimination (test-only; not product code) */
function rank(rows: F[][]): number {
  const R = rows.map((r) => [...r]); let rk = 0;
  for (let c = 0; c < (R[0]?.length ?? 0) && rk < R.length; c++) {
    const p = R.findIndex((r, i) => i >= rk && r[c][0] !== 0n); if (p < 0) continue;
    [R[rk], R[p]] = [R[p], R[rk]];
    for (let i = 0; i < R.length; i++) if (i !== rk && R[i][c][0] !== 0n) { const f = fdiv(R[i][c], R[rk][c]); R[i] = R[i].map((x, j) => fsub(x, fmul(f, R[rk][j]))); }
    rk++;
  }
  return rk;
}
export function oracleKind(s: CitedSystem): 'UNIQUE' | 'NONE' | 'INFINITE' {
  const a = s.A.entries.map((r) => r.map((x) => fr(BigInt(x.num), BigInt(x.den))));
  const ab = a.map((r, i) => [...r, fr(BigInt(s.B.entries[i][0].num), BigInt(s.B.entries[i][0].den))]);
  const rA = rank(a), rAB = rank(ab);
  return rA < rAB ? 'NONE' : rA === a.length ? 'UNIQUE' : 'INFINITE';
}
const sysOf = (A: number[][], B: number[]): CitedSystem => ({ A: matrix(A), B: matrix(B.map((x) => [x])) });
export const eqsOf = (s: CitedSystem) => Array.from({ length: s.A.rows }, (_, i) => equationOf({ A: s.A, B: s.B, variables: ['x', 'y', 'z'].slice(0, s.A.cols) }, i + 1)).join(', ');

type Item = { id: string; text: string };
function items(a: AuthoredSection): Item[] {
  const we = a.workedExamples.map((w) => ({ id: w.id, text: [w.prompt, w.answer, ...w.steps.flatMap((s) => [s.text, s.reasoning])].join(' ') }));
  const ch = [...a.guidedPractice, ...a.independentPractice].map((c) => ({ id: c.id, text: [c.prompt, c.answer, (c as { rationale?: string }).rationale ?? '', (c as { hint?: string }).hint ?? ''].join(' ') }));
  const ra = (a.reasoningApplication ?? []).map((r) => ({ id: r.id, text: [r.prompt, (r as { expectedReasoning?: string }).expectedReasoning ?? ''].join(' ') }));
  return [...we, ...ch, ...ra];
}
/** a sentence that makes (adj A)B = O decisive for consistency, without saying it is inconclusive */
export function falseDecisiveRules(text: string): string[] {
  // the zero adjoint product used as a PREMISE (it comes first) for a consistency conclusion (it comes after)
  return text.split(/(?<=[.:;])\s+/).filter((s) => /\(adj A\)B = O.*(consistent|infinitely many|has a solution)/i.test(s)
    && !/(inconclusive|never|not|nothing|may|cannot|can also|alone|necessary|undecided|unless|either|or none|both ways|opposite)/i.test(s));
}

export type CitedCase = { id: string; system: CitedSystem; expect: 'NONE' | 'INFINITE' };
/** The systems the II.2#05 evidence cites, as the lesson defines them (the module exports are the lesson's own data). */
export function citedCases(L: Record<string, unknown>): CitedCase[] {
  const S = (k: string) => L[k] as CitedSystem;
  return [
    { id: 'det06.we2', system: S('DET06_N'), expect: 'NONE' },
    { id: 'det06.we3', system: S('DET06_I'), expect: 'INFINITE' },
    { id: 'det06.we4', system: S('DET06_D1'), expect: 'NONE' },
    { id: 'det06.we4', system: S('DET06_D2'), expect: 'INFINITE' },
    { id: 'det06.we5', system: S('DET06_R1'), expect: 'NONE' },
    { id: 'det06.g2', system: S('DET06_R2b'), expect: 'NONE' },
    { id: 'det06.g3', system: S('DET06_R2a'), expect: 'INFINITE' },
    { id: 'det06.i3', system: sysOf([[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 2, 3]), expect: 'INFINITE' },
    { id: 'det06.i4', system: sysOf([[0, 0], [0, 0]], [0, 5]), expect: 'NONE' },
  ];
}

const OUTCOME = { NONE: /(no solution|inconsistent|0 = [1-9])/i, INFINITE: /(infinitely many|free)/i };

export function validateII205(a: AuthoredSection, rec: EvidenceRecord, cases: CitedCase[]): string[] {
  const p: string[] = [];
  if (rec.artifactId !== a.contentArtifactId) p.push(`record names ${rec.artifactId}, not this artifact`);
  if (!(a.canonicalUnitIds ?? []).includes(rec.unitId)) p.push(`artifact does not teach ${rec.unitId}`);
  if (rec.humanReviewed || rec.published) p.push('record claims human review or publication');
  const its = items(a), byId = new Map(its.map((x) => [x.id, x]));
  const cited = Object.values(rec.evidence).flatMap((v) => (Array.isArray(v) ? v : [])).filter((x) => /^det06\./.test(x));
  for (const id of new Set(cited)) if (!byId.has(id)) p.push(`cited item ${id} is not in the artifact`);
  for (const c of cases) {
    const it = byId.get(c.id); if (!it) continue;
    const r = classifySystem(c.system.A, c.system.B), o = oracleKind(c.system);
    if (r.kind !== c.expect || o !== c.expect) p.push(`${c.id}: cited as ${c.expect}, classifier ${r.kind}, oracle ${o}`);
    if (!r.determinantZero) p.push(`${c.id}: not a singular system`);
    const shown = it.text.includes(eqsOf(c.system)) || it.text.includes(bracketForm(c.system.A));
    if (!shown) p.push(`${c.id}: its student-facing text does not show the cited system`);
    if (!OUTCOME[c.expect].test(it.text)) p.push(`${c.id}: its text does not state the outcome (${c.expect})`);
  }
  const inconclusive = cases.filter((c) => byId.has(c.id) && classifySystem(c.system.A, c.system.B).adjointProductZero === true);
  for (const k of ['NONE', 'INFINITE'] as const) if (!inconclusive.some((c) => c.expect === k)) p.push(`no taught (adj A)B = O case with outcome ${k}`);
  for (const k of ['NONE', 'INFINITE'] as const) {
    const checks = cases.filter((c) => c.expect === k && /^det06\.[gi]\d/.test(c.id) && byId.has(c.id));
    if (!checks.length) p.push(`no student check with outcome ${k}`);
  }
  const prose = [...a.explanation, a.summary, ...its.map((x) => x.text)].join(' ');
  if (!/inconclusive/i.test(prose)) p.push('the inconclusive case is never named');
  for (const s of falseDecisiveRules(prose)) p.push(`false decisive rule: "${s.slice(0, 120)}"`);
  const obj = (a.objectivesTaught ?? []).find((o) => ((o as { requirements?: string[] }).requirements ?? []).includes(rec.child));
  if (!obj) p.push(`no objective carries ${rec.child}`);
  return p;
}
