/**
 * v0.84.0-c12.15 checkpoint 123 — Class 12 canonical decomposition hardening.
 *
 * Every invariant is recomputed here from the written records and their upstream
 * evidence; generator-produced validation booleans are never taken as proof.
 * No count is pinned as a target: where a number appears it is recomputed or
 * is a mathematical fact (determinants, ratios).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { obligationStateOk } from './helpers/obligationLifecycle'; // c12.24 lifecycle

const root = path.join(__dirname, '../../..');
const SRC = path.join(root, 'class12-source');
type J = Record<string, any>;
const rd = (p: string): J => JSON.parse(fs.readFileSync(path.join(SRC, p), 'utf8'));
const DEC = rd('CLASS12_DECOMPOSITION.json');
const ACC = rd('CLASS12_SOURCE_SCOPE_ACCOUNTING.json');
const COV = rd('CLASS12_REQUIREMENT_UNIT_COVERAGE.json');
const GRAPH = rd('CLASS12_PREREQUISITE_GRAPH.json');
const GRAN = rd('CLASS12_GRANULARITY_RISK.json');
const AMAP = rd('CLASS12_ARCHITECTURE_REQUIREMENTS_MAP.json');
const SAFE = rd('CLASS12_ERRATA_UNIT_SAFEGUARDS.json');
const QUEUE = rd('CLASS12_AUTHORING_QUEUE.json');
const SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json');
const REG = rd('CLASS12_POLICY_REGISTER.json');
const OBL = rd('CLASS12_AUTHORING_OBLIGATIONS.json');
const ARCH = rd('CLASS12_ARCHITECTURE_GAP_AUDIT.json');
const SI = rd('CLASS12_SECTION_INTENTS.json');
const SSI = rd('CLASS12_SUBSECTION_INTENTS.json');
const AUD = rd('CLASS12_ATOMIC_AUDIT.json');
const ERR = rd('CLASS12_SOURCE_ERRATA.json');
const VIS = rd('CLASS12_VISUAL_INVENTORY.json');
const LINK = rd('CLASS12_REPRESENTATION_LINKAGE.json');
const HAUD = rd('CLASS12_DECOMPOSITION_AUDIT_C1215.json');
const PILOT = rd('CLASS12_AUTHORING_PILOT_PROPOSAL.json');
const FIX = rd('inspection/CLASS12_DECOMPOSITION_MATH_FIXTURES.json');
const UNITS = DEC.records as J[];
const byId: Record<string, J> = Object.fromEntries(UNITS.map((u) => [u.unitId, u]));
const hasPython = (() => { try { execFileSync('python3', ['-V'], { stdio: 'ignore' }); return true; } catch { return false; } })();
const sha = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const edge = (f: string, t: string) => (GRAPH.edges as J[]).find((e) => e.from === f && e.to === t);
const cited = (u: J): string[] => [u.sourceOwnership.primary.scope, ...u.sourceOwnership.additional.map((a: J) => a.scope)];

// ---------- exact rational arithmetic for the DET-06 fixtures (independent of the Python fixture) ----------
type Q = [bigint, bigint];
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
const norm = ([n, d]: Q): Q => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
const q = (n: number): Q => [BigInt(n), 1n];
const add = (a: Q, b: Q): Q => norm([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]);
const sub = (a: Q, b: Q): Q => add(a, [-b[0], b[1]]);
const mul = (a: Q, b: Q): Q => norm([a[0] * b[0], a[1] * b[1]]);
const div = (a: Q, b: Q): Q => norm([a[0] * b[1], a[1] * b[0]]);
const isZero = (a: Q) => a[0] === 0n;
const det3 = (A: Q[][]): Q => [0, 1, 2].reduce((s: Q, j) =>
  add(s, mul(A[0][j], sub(mul(A[1][(j + 1) % 3], A[2][(j + 2) % 3]), mul(A[1][(j + 2) % 3], A[2][(j + 1) % 3])))), q(0));
const adjB = (A: Q[][], B: Q[]): Q[] => [0, 1, 2].map((i) => [0, 1, 2].reduce((s: Q, j) => add(s, mul(
  sub(mul(A[(j + 1) % 3][(i + 1) % 3], A[(j + 2) % 3][(i + 2) % 3]), mul(A[(j + 1) % 3][(i + 2) % 3], A[(j + 2) % 3][(i + 1) % 3])), B[j])), q(0)));
/** Gauss–Jordan elimination: UNIQUE / NONE / INFINITE. */
const classify = (A0: number[][], B0: number[]): string => {
  const n = A0.length, m = A0[0].length;
  const M: Q[][] = A0.map((r, i) => [...r.map(q), q(B0[i])]);
  let row = 0;
  for (let c = 0; c < m && row < n; c++) {
    const p = M.findIndex((r, i) => i >= row && !isZero(r[c]));
    if (p < 0) continue;
    [M[row], M[p]] = [M[p], M[row]];
    for (let i = 0; i < n; i++) if (i !== row && !isZero(M[i][c])) {
      const f = div(M[i][c], M[row][c]);
      M[i] = M[i].map((x, k) => sub(x, mul(f, M[row][k])));
    }
    row++;
  }
  if (M.some((r) => r.slice(0, m).every(isZero) && !isZero(r[m]))) return 'NONE';
  return row === m ? 'UNIQUE' : 'INFINITE';
};
const sourceRule = (A0: number[][], B0: number[]): string => {
  const A = A0.map((r) => r.map(q)); const B = B0.map(q);
  if (!isZero(det3(A))) return 'UNIQUE';
  return adjB(A, B).some((x) => !isZero(x)) ? 'NONE' : 'INCONCLUSIVE';
};

describe('c12.15 · mathematics (brief §4, §6, §7)', () => {
  it('1 · DET-06 counterexample: |A| = 0 and (adj A)B = O, yet the system is inconsistent', () => {
    const A = [[1, 0, 0], [0, 0, 0], [0, 0, 0]], B = [1, 1, 0];
    expect(isZero(det3(A.map((r) => r.map(q))))).toBe(true);
    expect(adjB(A.map((r) => r.map(q)), B.map(q)).every(isZero)).toBe(true);
    expect(sourceRule(A, B)).toBe('INCONCLUSIVE');
    expect(classify(A, B)).toBe('NONE');               // second equation reads 0 = 1
  });

  it('2 · the four required cases are distinguished, and the adjugate rule is never wrong when it decides', () => {
    const cases: [string, number[][], number[], string][] = [
      ['nonsingular unique', [[1, 2, 3], [0, 1, 4], [5, 6, 0]], [1, 2, 3], 'UNIQUE'],
      ['singular inconsistent (adj A)B ≠ O', [[1, 1, 1], [1, 1, 1], [0, 0, 1]], [1, 2, 3], 'NONE'],
      ['singular consistent, infinitely many', [[1, 1, 1], [1, 1, 1], [1, 1, 1]], [1, 1, 1], 'INFINITE'],
      ['(adj A)B = O but inconsistent', [[1, 0, 0], [0, 0, 0], [0, 0, 0]], [1, 1, 0], 'NONE'],
    ];
    const seen = new Set<string>();
    for (const [name, A, B, want] of cases) {
      expect(classify(A, B), name).toBe(want);
      const s = sourceRule(A, B);
      if (s !== 'INCONCLUSIVE') expect(s, name).toBe(want);
      seen.add(want + '/' + (s === 'INCONCLUSIVE' ? 'INC' : 'DEC'));
    }
    expect(seen).toEqual(new Set(['UNIQUE/DEC', 'NONE/DEC', 'INFINITE/INC', 'NONE/INC']));
    // the Python fixture agrees with this independent TypeScript recomputation
    for (const s of FIX['DET-06'].systems as J[]) expect(classify(s.A, s.B), s.system).toBe(s.byElimination);
    expect(FIX['DET-06'].counterexampleVerified).toBe(true);
  });

  it('3 · DET-06 objective and safeguards no longer present the adjugate test as decisive; DET-07 stays separate', () => {
    const u = byId['C12-DET-06'];
    expect(u.objective).toMatch(/elimination/i);
    expect(u.objective).toMatch(/inconclusive/i);
    expect(u.restrictions).toMatch(/diag\(1, ?0, ?0\)/);
    expect(u.errataRefs).toContain('ERR-57');
    const e57 = (ERR.entries as J[]).find((e) => e.id === 'ERR-57')!;
    expect(e57.classification).toBe('TEACHING_GAP');     // NCERT's rule is correct but incomplete: a source teaching gap, not a printed error
    expect(u.authoringReadiness.mandatoryChecks.map((c: J) => c.type)).toEqual(expect.arrayContaining(['ERRATUM', 'PARTIAL_CBSE_REQUIREMENT', 'MATHEMATICAL_FIXTURE']));
    expect(byId['C12-DET-07'].cbse.primaryRequirements).toEqual(['II.2#06.a', 'II.2#06.b']);
    expect(edge('C12-DET-06', 'C12-DET-07')!.strength).toBe('HELPFUL');
    expect(edge('C12-DET-05', 'C12-DET-07')!.strength).toBe('REQUIRED');
  });

  it('4 · section formula: internal (m, n > 0) and external (m ≠ n) conditions hold; m = n has no external point', () => {
    const P: Q[] = [q(1), q(2), q(-1)], R: Q[] = [q(4), q(-3), q(5)];
    for (const [m, n] of [[1, 2], [3, 1], [2, 5]]) {
      const M = q(m), N = q(n);
      const ins = P.map((p, i) => div(add(mul(M, R[i]), mul(N, p)), add(M, N)));
      const ext = P.map((p, i) => div(sub(mul(M, R[i]), mul(N, p)), sub(M, N)));
      const d2 = (X: Q[], Y: Q[]) => X.reduce((s: Q, x, i) => add(s, mul(sub(x, Y[i]), sub(x, Y[i]))), q(0));
      for (const X of [ins, ext]) expect(mul(d2(P, X), mul(N, N))).toEqual(mul(d2(X, R), mul(M, M)));   // |PX| : |XR| = m : n
      const t = (X: Q[]) => div(sub(X[0], P[0]), sub(R[0], P[0]));
      const between = (x: Q) => x[0] >= 0n && x[0] <= x[1];
      expect(between(t(ins))).toBe(true);
      expect(between(t(ext))).toBe(false);
    }
    expect(isZero(sub(q(2), q(2)))).toBe(true);           // m − n = 0: the external formula divides by zero
    const frag = byId['C12-VEC-06'].fragments as J[];
    expect(frag.find((f) => f.cbse === 'IV.1#08.a')!.conditions).toMatch(/m, n > 0/);
    expect(frag.find((f) => f.cbse === 'IV.1#08.b')!.conditions).toMatch(/m ≠ n/);
  });

  it('5 · external division: owner interpretation is never presented as explicit CBSE scope; obligation stays open', () => {
    const b = (COV.records as J[]).find((x) => x.child === 'IV.1#08.b')!;
    const a = (COV.records as J[]).find((x) => x.child === 'IV.1#08.a')!;
    expect(a.scopeBasis).toBe('EXPLICIT_CBSE');
    expect(b.scopeBasis).toMatch(/^OWNER_CONSERVATIVE_INTERPRETATION/);
    expect(b.summativeEligibility).toMatch(/^NOT_ESTABLISHED_BY_CBSE_TEXT/);
    expect(b.authoringObligation).toBe('IV.1#08');
    for (const x of COV.records as J[]) if (x.scopeBasis !== 'EXPLICIT_CBSE') expect(x.summativeEligibility, x.child).not.toMatch(/^ELIGIBLE/);
    const counted = (COV.records as J[]).reduce((m: J, x) => ({ ...m, [x.scopeBasis]: (m[x.scopeBasis] ?? 0) + 1 }), {});
    expect(COV.scopeBasisCounts).toEqual(counted);
    expect(byId['C12-VEC-06'].instructionalStatus).toBe('REQUIRED_CORE');   // owner's instructional decision preserved
    expect(byId['C12-VEC-06'].authoringReadiness.mandatoryChecks.some((c: J) => c.type === 'OWNER_SCOPE_DECISION' && c.ref === 'IV.1#08.b')).toBe(true);
  });

  it('6 · definite-integral properties: label corrected P0–P6 → P0–P7 with history; each property checked numerically', () => {
    const c = (AUD.children as J[]).find((x) => x.child === 'III.3#10.a')!;
    expect(c.requirement).toMatch(/P0-P7/);
    expect(c.labelHistory[0]).toEqual(expect.objectContaining({ requirement: 'properties P0-P6 of definite integrals', correctedIn: 'checkpoint 123 (c12.15)' }));
    expect((COV.records as J[]).find((x) => x.child === 'III.3#10.a')!.labelHistory).toBeTruthy();
    expect(byId['C12-INT-15'].cbse.primaryRequirements).toEqual(['III.3#10.a']);
    // independent Simpson checks of P4 and P7 (conditional properties also fail without their condition)
    const simpson = (f: (x: number) => number, a: number, b: number, n = 2000) => {
      const h = (b - a) / n; let s = f(a) + f(b);
      for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
      return (s * h) / 3;
    };
    const f = (x: number) => x * x + Math.sin(x) + 1;
    expect(simpson(f, 0, 2)).toBeCloseTo(simpson((x) => f(2 - x), 0, 2), 9);                       // P3/P4 shape
    expect(simpson((x) => x ** 3 * Math.cos(x), -1.3, 1.3)).toBeCloseTo(0, 9);                    // P7 odd
    expect(simpson((x) => x * x, -1, 1)).toBeCloseTo(2 * simpson((x) => x * x, 0, 1), 9);          // P7 even
    expect(Math.abs(simpson((x) => x ** 3 + x * x, -1, 1))).toBeGreaterThan(0.1);                  // neither: P7 does not apply
    expect(FIX['INT-15'].properties).toEqual(['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']);
    for (const p of FIX['INT-15'].properties as string[]) expect((FIX['INT-15'].checks as J[]).some((c) => c.property.startsWith(p)), p).toBe(true);
    for (const c of FIX['INT-15'].checks as J[]) { expect(c.holds, c.property).toBe(true); expect(c.condition.length).toBeGreaterThan(3); }
    for (const c of FIX['INT-15'].checks as J[]) if (c.failsWithoutCondition !== null) expect(c.failsWithoutCondition, c.property).toBe(true);
  });
});

describe('c12.15 · assessment and representation (brief §5, §8)', () => {
  it('7 · SUMMATIVE_CORE ⇔ the unit owns a named CBSE child, for all units; AOD-06 is SUMMATIVE_SUPPORTING with a basis', () => {
    for (const u of UNITS) {
      expect(u.assessmentStatus === 'SUMMATIVE_CORE', u.unitId).toBe(u.cbse.primaryRequirements.length > 0);
      if (u.assessmentStatus === 'SUMMATIVE_SUPPORTING') {
        expect(u.assessmentBasis.length, u.unitId).toBeGreaterThan(30);
        expect(u.cbse.supportingRequirements.length, u.unitId).toBeGreaterThan(0);
      }
    }
    expect(byId['C12-AOD-06'].assessmentStatus).toBe('SUMMATIVE_SUPPORTING');
    expect(byId['C12-AOD-06'].instructionalStatus).toBe('REQUIRED_CORE');   // not downgraded
    expect(byId['C12-AOD-06'].assessmentBasis).toMatch(/real-life situations/);
    const dist = UNITS.reduce((m: J, u) => ({ ...m, [u.assessmentStatus]: (m[u.assessmentStatus] ?? 0) + 1 }), {});
    expect(DEC.distributions.assessmentStatus).toEqual(Object.fromEntries(Object.entries(dist).sort()));
  });

  it('8 · figure presence is recomputed from caption page/line against the extents of every cited scope', () => {
    const scopes: Record<string, J> = Object.fromEntries([...SI.records, ...SSI.records].map((s: J) => [s.id, s]));
    const items: Record<string, [string, number, number | null]> = {};
    for (const f of VIS.figures as J[]) { const [, p, l] = f.captionLine.match(/p(\d+):(\d+)/); items[f.figure] = [f.file, +p, +l]; }
    for (const l of VIS.layouts as J[]) items[l.id] = [l.file, l.pdfPage, null];
    const inside = (i: string, k: string) => {
      const s = scopes[k]; if (!s) return false; const [f, p, l] = items[i]; const e = s.verifiedExtent;
      if (f !== s.sourceFile) return false;
      if (l === null) return e.start.pdfPage <= p && p <= e.end.pdfPage;
      const a = e.start.pdfPage * 1e4 + e.start.bodyLine, b = e.end.pdfPage * 1e4 + e.end.bodyLine, x = p * 1e4 + l;
      return a <= x && x <= b;
    };
    for (const u of UNITS) {
      const own = cited(u).filter((k) => scopes[k]);
      const want = Object.keys(items).filter((i) => items[i][2] !== null && own.some((k) => inside(i, k))).sort();
      expect(u.representation.figuresInSourceScope, u.unitId).toEqual(want);
    }
    // the reported defect: VEC-06 cites §10.5.3 and now sees and requires Figs 10.16–10.17
    expect(byId['C12-VEC-06'].representation.figuresInSourceScope).toEqual(expect.arrayContaining(['Fig 10.16', 'Fig 10.17']));
    expect(byId['C12-VEC-06'].representation.requiredRepresentations).toEqual(['Fig 10.16', 'Fig 10.17']);
  });

  it('9 · broad sections do not auto-require figures; visually dependent units have required links; every visual is accounted', () => {
    const lp3 = byId['C12-LP-03'].representation;
    expect(lp3.requiredRepresentations).toEqual(expect.arrayContaining(['Fig 12.5', 'Fig 12.6']));
    expect(lp3.presentButNotLinked.length).toBeGreaterThan(0);              // present in §12.2, not required
    for (const u of UNITS) {
      const r = u.representation;
      if (r.visuallyDependent) expect(r.requiredRepresentations.length, u.unitId).toBeGreaterThan(0);
      for (const i of [...r.requiredRepresentations, ...r.optionalSupport]) {
        expect([...r.figuresInSourceScope, ...r.layoutsInSourceScope, ...r.inheritedContext, ...Object.keys(r.crossScopeLinks)], `${u.unitId} ${i}`).toContain(i);
      }
      for (const [i, why] of Object.entries(r.crossScopeLinks)) expect((why as string).length, i).toBeGreaterThan(30);
    }
    const linked = new Set(UNITS.flatMap((u) => [...u.representation.requiredRepresentations, ...u.representation.optionalSupport]));
    const all = [...(VIS.figures as J[]).map((f) => f.figure), ...(VIS.layouts as J[]).map((l) => l.id)];
    for (const i of all) expect(linked.has(i) || i in LINK.withoutUnit, i).toBe(true);
    expect(LINK.visualItems).toBe(all.length);
  });
});

describe('c12.15 · prerequisites and queue (brief §9)', () => {
  it('10 · brief-named edges carry their audited meaning', () => {
    expect(edge('C11-RF-FO2', 'C12-REL-05')!.strength).toBe('HELPFUL');       // C12 §1.4 re-teaches composition
    expect(edge('C12-REL-04', 'C12-REL-06')!.strength).toBe('REQUIRED');      // bijectivity before invertibility
    expect(edge('C12-CTY-01', 'C12-CTY-03')!.strength).toBe('REQUIRED');      // continuity before differentiability
    expect(edge('C12-INT-01', 'C12-INT-13')).toBeUndefined();                 // removed: implied via INT-12
    expect(edge('C12-INT-12', 'C12-AOI-01')!.strength).toBe('REQUIRED');
    expect(edge('C12-INT-13', 'C12-AOI-01')!.strength).toBe('HELPFUL');
    expect(edge('C12-AOD-05', 'C12-AOD-06')!.strength).toBe('REQUIRED');      // endpoints in optimisation
    expect(edge('C12-INT-02', 'C12-DE-05')!.strength).toBe('REQUIRED');
    expect(edge('C12-VEC-05', 'C12-VEC-09')!.strength).toBe('REQUIRED');
    expect(edge('C12-PRB-05', 'C12-PRB-06')!.strength).toBe('REQUIRED');
    expect(edge('C11-STL-01', 'C12-DET-03')).toBeUndefined();                 // wrong object, removed
    const c11 = new Set((JSON.parse(fs.readFileSync(path.join(root, 'class11-source/CLASS11_DECOMPOSITION.json'), 'utf8')) as J[]).map((u) => u.unitId));
    for (const e of GRAPH.edges as J[]) if (e.from.startsWith('C11-')) expect(c11.has(e.from), e.from).toBe(true);
    for (const c of GRAPH.edgeAudit.changes as J[]) expect(c.reflectedInGraph, `${c.from}→${c.to}`).toBe(true);
  });

  it('11 · transitive REQUIRED edges are recomputed and each kept one names a direct use', () => {
    const req = (GRAPH.edges as J[]).filter((e) => e.strength === 'REQUIRED' && e.from.startsWith('C12-'));
    const preds: Record<string, string[]> = {};
    for (const e of req) (preds[e.to] ??= []).push(e.from);
    const reach = (n: string, skip: string) => {
      const seen = new Set<string>(); const st = (preds[n] ?? []).filter((p) => p !== skip);
      while (st.length) { const x = st.pop()!; if (!seen.has(x)) { seen.add(x); st.push(...(preds[x] ?? [])); } }
      return seen;
    };
    const redundant = req.filter((e) => reach(e.to, e.from).has(e.from)).map((e) => `${e.from}→${e.to}`).sort();
    expect((GRAPH.transitiveRedundancy.redundantRequiredEdges as J[]).map((x) => `${x.from}→${x.to}`).sort()).toEqual(redundant);
    for (const x of GRAPH.transitiveRedundancy.redundantRequiredEdges as J[]) expect(x.keptBecause.length).toBeGreaterThan(20);
  });

  it('12 · the queue holds every unit once, honours every REQUIRED edge, and treats HELPFUL edges as preferences', () => {
    const ids = (QUEUE.queue as J[]).map((x) => x.unitId);
    expect(new Set(ids)).toEqual(new Set(UNITS.map((u) => u.unitId)));
    expect(ids.length).toBe(UNITS.length);
    const pos = Object.fromEntries(ids.map((n, i) => [n, i]));
    for (const u of UNITS) for (const p of u.prerequisites as J[])
      if (p.strength === 'REQUIRED' && p.unitId.startsWith('C12-')) expect(pos[p.unitId], `${p.unitId}→${u.unitId}`).toBeLessThan(pos[u.unitId]);
    expect(QUEUE.rule).toMatch(/REQUIRED .*only/);
    expect(QUEUE.rule).toMatch(/never eligibility blockers/);
    const helpful = (GRAPH.edges as J[]).filter((e) => e.strength === 'HELPFUL' && e.from.startsWith('C12-'));
    expect(QUEUE.helpfulPreferences.edges).toBe(helpful.length);
    expect(QUEUE.consumed).toBe(false);
    // c12.16 (lifecycle-aware): an entry leaves NOT_STARTED only as AUTHORED_DRAFT, only for an owner-authorized pilot unit
    const pa = SEQ.learnAuthoringPilotAuthorization;
    for (const x of QUEUE.queue as J[]) {
      if (x.state !== 'NOT_STARTED') {
        expect(pa.status, x.unitId).toBe('AUTHORIZED');
        // c12.18: any owner record may authorize the unit; the effective set is their union
        expect((SEQ.effectiveLearnAuthoring ?? pa).authorizedUnits).toContain(x.unitId);
        expect(x.state).toBe('AUTHORED_DRAFT');
      }
    }
  });
});

describe('c12.15 · readiness, obligations, errata, architecture (brief §12–14)', () => {
  it('13 · readiness is derived from typed checks, not errata alone; no unit is human-reviewed', () => {
    const curriculum = ['ERRATUM', 'UNRESOLVED_SOURCE_ELEMENT', 'PARTIAL_CBSE_REQUIREMENT', 'OWNER_SCOPE_DECISION', 'MATHEMATICAL_FIXTURE'];
    for (const u of UNITS) {
      const t = (u.authoringReadiness.mandatoryChecks as J[]).map((c) => c.type);
      const want = t.some((x) => curriculum.includes(x)) ? 'READY_FOR_AUTHORING_WITH_SAFEGUARDS' : 'READY_FOR_AUTHORING';
      expect(u.authoringReadiness.status, u.unitId).toBe(want);
      expect(u.authoringReadiness.humanReviewed).toBe(false);
      if (u.restrictions && !/^none$/i.test(u.restrictions.trim())) expect(t, u.unitId).toContain('DOMAIN_RESTRICTION');
      for (const r of u.representation.requiredRepresentations) expect((u.authoringReadiness.mandatoryChecks as J[]).some((c) => c.type === 'REQUIRED_REPRESENTATION' && c.ref === r)).toBe(true);
      for (const c of u.authoringReadiness.mandatoryChecks as J[]) expect(c.check.length, `${u.unitId} ${c.type}`).toBeGreaterThan(15);
    }
    // a unit with no erratum can still carry mandatory safeguards
    expect(UNITS.some((u) => !u.errataRefs.length && (u.authoringReadiness.mandatoryChecks as J[]).length > 0)).toBe(true);
  });

  it('14 · the four obligations map to their owning units, stay OPEN with satisfiedBy unset, and reach the queue', () => {
    const owner: Record<string, string> = {};
    for (const u of UNITS) for (const c of u.cbse.primaryRequirements) owner[c] = u.unitId;
    for (const o of OBL.obligations as J[]) {
      // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
      expect(obligationStateOk(o), o.requirementId).toBe(true);
      const units = [...new Set((o.partialChildren as J[]).map((p) => owner[p.child]))];
      expect(o.assignedUnits).toEqual(units);
      for (const n of units) expect((byId[n].authoringReadiness.mandatoryChecks as J[]).some((c) => c.type === 'PARTIAL_CBSE_REQUIREMENT' && c.ref === o.requirementId)).toBe(true);
    }
    expect((OBL.obligations as J[]).map((o) => [o.requirementId, o.assignedUnits[0]])).toEqual(
      [['II.2#05', 'C12-DET-06'], ['III.4#02', 'C12-AOI-02'], ['IV.1#03', 'C12-VEC-03'], ['IV.1#08', 'C12-VEC-06']]);
  });

  it('15 · errata: c12.14 findings preserved, ERR-57 appended, ERR-55 accounted, unresolved visible on every unit that needs them', () => {
    const ids = (ERR.entries as J[]).map((e) => e.id);
    expect(ids.slice(0, 56)).toEqual(Array.from({ length: 56 }, (_, i) => `ERR-${String(i + 1).padStart(2, '0')}`));
    expect(ids).toContain('ERR-57');
    expect(SAFE.withoutUnit['ERR-55']).toMatch(/Appendix 2/);
    const unresolved = (ERR.entries as J[]).filter((e) => e.unresolved).map((e) => e.id).sort();
    expect(SAFE.unresolvedElements.slice().sort()).toEqual(unresolved);
    for (const e of unresolved) {
      const units = UNITS.filter((u) => u.errataRefs.includes(e));
      expect(units.length, e).toBeGreaterThan(0);
      for (const u of units) expect((u.authoringReadiness.mandatoryChecks as J[]).some((c) => c.type === 'UNRESOLVED_SOURCE_ELEMENT' && c.ref === e), `${e} ${u.unitId}`).toBe(true);
    }
    // decomposition defects are recorded apart from source errata
    for (const d of HAUD.decompositionDefects as J[]) expect(d.id).toMatch(/^DD-\d\d$/);
    expect(HAUD.defectsVsSourceErrors).toMatch(/decomposition defects/);
  });

  it('16 · architecture: claims re-verified against the repository; REL-05 reuse and CTY-07 extension corrected; expression need typed', () => {
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? (e.name === '__tests__' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
    const files = walk(path.join(root, 'src'));
    for (const c of ARCH.capabilities as J[]) for (const [f, syms] of Object.entries(c.codeEvidence ?? {}))
      for (const [sym, claimed] of Object.entries(syms as J)) if (claimed) {
        const hit = files.filter((p) => (f.includes('/') ? path.resolve(path.join(root, 'src/curriculum', f)) === p : path.basename(p) === f))
          .some((p) => new RegExp(`export\\s+(declare\\s+)?(async\\s+)?(function|const|class|interface|type|let)\\s+${sym}\\b|export\\s*\\{[^}]*\\b${sym}\\b`).test(fs.readFileSync(p, 'utf8')));
        expect(hit, `${f}:${sym}`).toBe(true);
      }
    expect(byId['C12-REL-05'].risk.implementationClass).toBe('A');
    expect(byId['C12-CTY-07'].risk.implementationClass).toBe('B');
    const dist = UNITS.reduce((m: J, u) => ({ ...m, [u.risk.implementationClass]: (m[u.risk.implementationClass] ?? 0) + 1 }), {});
    expect(DEC.distributions.implementationClass).toEqual(Object.fromEntries(Object.entries(dist).sort()));
    const needs = new Set(UNITS.map((u) => u.architecture.expressionNeed));
    expect([...needs].sort()).toEqual(['NONE_DOMAIN_MODEL_ONLY', 'PRESENTATION_ONLY', 'SEMANTIC_CHECKING', 'SYMBOLIC_TRANSFORMATION']);
    // not every notation-heavy unit needs a symbolic engine: matrices and vectors are carried by domain models
    for (const id of ['C12-MAT-05', 'C12-VEC-09', 'C12-DET-02']) expect(byId[id].architecture.expressionNeed).toBe('NONE_DOMAIN_MODEL_ONLY');
    // c12.16 (lifecycle-aware): false until the owner's pilot authorization; then only the pilot minimum
    expect(AMAP.implemented).toBe(SEQ.learnAuthoringPilotAuthorization.status === 'AUTHORIZED' ? 'PILOT_MINIMUM_ONLY' : false);
  });
});

describe('c12.15 · audit, granularity, pilot, governance (brief §3, §10–11, §15–18)', () => {
  it('17 · the independent audit covers ≥2 units per chapter, all required selection kinds, and does not claim exhaustiveness', () => {
    const per: J = {};
    for (const a of HAUD.records as J[]) per[byId[a.unitId].chapter] = (per[byId[a.unitId].chapter] ?? 0) + 1;
    for (let ch = 1; ch <= 13; ch++) expect(per[ch] ?? 0, `chapter ${ch}`).toBeGreaterThanOrEqual(2);
    const tags = new Set((HAUD.records as J[]).flatMap((a) => a.selection));
    for (const t of ['REUSE', 'EXTENSION', 'NEW_MODEL', 'MULTI_SECTION', 'SHARED_KEY', 'PREREQ_FRAGMENT', 'HIGH_MATH_RISK', 'OBLIGATION'])
      expect(tags.has(t), t).toBe(true);
    for (const a of HAUD.records as J[]) {
      expect(a.sourceScope.cited).toEqual(cited(byId[a.unitId]));
      for (const k of ['objective', 'cbseCorrespondence', 'boundary', 'prerequisiteDemand', 'representationDemand', 'restrictions']) expect(a[k], `${a.unitId}.${k}`).toBeTruthy();
    }
    expect(HAUD.notExhaustive).toMatch(/NOT an exhaustive/);
    // sub-scope finding from the audit: the §13.5 random-variables remark is accounted, with no unit
    expect(ACC.subScopeNotes['13.5'][0].disposition).toBe('NON_REQUIRED_REMARK');
    expect(ACC.silentOmissions).toEqual([]);
    // every unit tagged as carrying an obligation really does
    for (const a of HAUD.records as J[]) if (a.selection.includes('OBLIGATION')) expect(byId[a.unitId].authoringObligationRefs.length).toBeGreaterThan(0);
  });

  it('18 · all 17 multi-artifact cases and every overlap case are reviewed; no artifact denominator is set', () => {
    const multi = (GRAN.cases as J[]).filter((c) => c.kind === 'LIKELY_MULTIPLE_LEARN_ARTIFACTS').map((c) => c.units[0]).sort();
    expect((HAUD.multiArtifactReview as J[]).map((m) => m.unitId).sort()).toEqual(multi);
    const kinds = ['MULTIPLE_DISTINCT_OBJECTIVES', 'PROCEDURAL_BREADTH', 'REPRESENTATION_CHANGE', 'PROOF_APPLICATION_SEPARATION', 'MISCONCEPTION_LOAD', 'MULTIPLE_OBJECTS', 'HIGH_REQUIREMENT_COUNT_ONLY'];
    for (const m of HAUD.multiArtifactReview as J[]) { for (const s of m.riskSources) expect(kinds).toContain(s); expect(m.decision).toMatch(/^RETAIN/); }
    const dup = (GRAN.cases as J[]).filter((c) => c.kind === 'DUPLICATED_OBJECTIVE_RISK').map((c) => [...c.units].sort().join('|'));
    const rev = (HAUD.overlapReview as J[]).map((o) => [...o.units].sort().join('|'));
    for (const d of dup) expect(rev, d).toContain(d);
    expect((HAUD.overlapReview as J[]).find((o) => o.units.includes('C12-MAT-02'))!.classification).toBe('UNDECIDED_PENDING_PILOT');
    expect(byId['C12-AOD-06'].objective).toMatch(/not re-?teach|applies|appl/i);
    expect(byId['C12-INT-04'].objective).toMatch(/no change of variable|without .*substitution/i);
    expect([HAUD.learnArtifactDenominator, GRAN.learnArtifactDenominator]).toEqual([null, null]);
    expect(GRAN.c12Q4).toMatch(/^OPEN/);
  });

  it('19 · the pilot is dependency-closed, tests every required risk (recomputed), and is not authorized', () => {
    const units = PILOT.units as string[];
    for (const [i, n] of units.entries()) for (const p of byId[n].prerequisites as J[])
      if (p.strength === 'REQUIRED' && p.unitId.startsWith('C12-')) { expect(units, `${n} needs ${p.unitId}`).toContain(p.unitId); expect(units.indexOf(p.unitId)).toBeLessThan(i); }
    const cls = new Set(units.map((n) => byId[n].risk.implementationClass));
    expect([...cls].sort()).toEqual(['A', 'B', 'C']);
    const multi = new Set((GRAN.cases as J[]).filter((c) => c.kind === 'LIKELY_MULTIPLE_LEARN_ARTIFACTS').map((c) => c.units[0]));
    expect(units.some((n) => multi.has(n))).toBe(true);
    expect(units).toEqual(expect.arrayContaining(['C12-MAT-02', 'C12-MAT-03']));
    expect(units.some((n) => byId[n].representation.requiredRepresentations.length)).toBe(true);
    // c12.16 (lifecycle-aware): the c12.15 proposal was NOT_AUTHORIZED; checkpoint 124 records the owner's
    // authorization for exactly the proposed units, with the c12.15 state kept in history
    const pa = SEQ.learnAuthoringPilotAuthorization;
    expect(PILOT.authorized).toBe(pa.status === 'AUTHORIZED');
    expect(PILOT.granularityDecision).toMatch(/^OPEN/);
    if (pa.status === 'AUTHORIZED') {
      expect(pa.history[0]).toEqual(expect.objectContaining({ checkpoint: '123', status: 'NOT_AUTHORIZED', recordNeeded: 'OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT' }));
      expect(pa.record).toBe('OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT');
      expect([...pa.authorizedUnits].sort()).toEqual([...units].sort());
    } else {
      expect(pa.status).toBe('NOT_AUTHORIZED');
      expect(pa.recordNeeded).toBe('OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT');
    }
    expect((REG.questions as J[]).find((x) => x.id === 'C12-Q4')!.status).toBe('OPEN');
  });

  it('20 · sequencing: active consequence updated, old wording kept in history; historical gates stay lifecycle-aware', () => {
    expect(SEQ.consequenceIfBlocking).toBe('A future BLOCKING Class 11 human-review outcome may require revisiting completed Class 12 decomposition and future artifact-granularity decisions.');
    expect(SEQ.consequenceIfBlockingHistory[0].text).toMatch(/before Class XII canonical decomposition begins/);
    expect(SEQ.decompositionAuthorization.covers).toEqual(['canonical instructional decomposition', 'decomposition verification']);
    expect(SEQ.decompositionAuthorization.doesNotAuthorize).toEqual(expect.arrayContaining(['Class 12 Learn authoring', 'implementation of semantic models']));
    expect(SEQ.class11Gate.stateAsRead).toBe('AWAITING_HUMAN_REVIEW');
    // c12.14 relaxed six historical assertions to "exists ⇔ AUTHORIZED". Reviewed in c12.15: they only hold if AUTHORIZED is backed by
    // the owner's record and the c121 NOT_AUTHORIZED history entry, which this test pins; Learn authorization is a separate, absent record.
    const a = SEQ.decompositionAuthorization;
    expect(a.status).toBe('AUTHORIZED');
    expect(a.record).toBe('OWNER_AUTHORIZED_CLASS_12_CANONICAL_DECOMPOSITION_WITH_CLASS_11_REVIEW_DEFERRED');
    expect(a.history.map((h: J) => [h.checkpoint, h.status])).toEqual([['121', 'NOT_AUTHORIZED'], ['122', 'AUTHORIZED']]);
    for (const f of ['v0840C1208Class12WholeBook', 'v0840C1209Class12BackMatter', 'v0840C1210Class12SourceClosure', 'v0840C1211Class12SourceInspection', 'v0840C1212Class12InspectionClosure'])
      expect(fs.readFileSync(path.join(__dirname, `${f}.test.ts`), 'utf8'), f).toMatch(/decompositionAuthorization\?\.status === 'AUTHORIZED'/);
    expect(fs.readFileSync(path.join(__dirname, 'v0840C1214Class12Decomposition.test.ts'), 'utf8')).not.toMatch(/\[13, 65, 47, 112, 83, 185, 93\]/);
  });

  it.skipIf(!hasPython)('21 · independent validator passes and the breakage harness rejects every mutation with an evidence-specific diagnostic', () => {
    execFileSync('python3', ['-I', path.join(root, 'tools/class12/validateDecomposition.py')], { cwd: root, stdio: 'ignore' });
    // c12.19: the harness prints its report; without --write it writes nothing, so the archived
    // report (CLASS12_DECOMPOSITION_BREAKAGE_REPORT.json) is never rewritten by a test run.
    const archived = fs.readFileSync(path.join(SRC, 'inspection/CLASS12_DECOMPOSITION_BREAKAGE_REPORT.json'));
    const rep = JSON.parse(execFileSync('python3', ['-I', path.join(root, 'tools/class12/decompositionMutationHarness.py')],
      { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000, stdio: ['ignore', 'pipe', 'ignore'] }));
    expect(fs.readFileSync(path.join(SRC, 'inspection/CLASS12_DECOMPOSITION_BREAKAGE_REPORT.json')).equals(archived)).toBe(true);
    // the archived report records the same cases and outcomes as a fresh run (only the tree digests differ by design)
    const strip = (r: J) => ({ ...r, realTreeDigestBefore: undefined, realTreeDigestAfter: undefined, generatedBy: undefined });
    expect(strip(rd('inspection/CLASS12_DECOMPOSITION_BREAKAGE_REPORT.json'))).toEqual(strip(rep));
    expect(rep.control).toEqual({ builderExit: 0, validatorExit: 0 });
    expect(rep.realEvidenceUnchanged).toBe(true);
    const required = ['duplicate unit ID', 'omitted required CBSE child', 'incorrectly assigned source owner', 'omitted subsection', 'unjustified no-unit disposition',
      'missing prerequisite', 'prerequisite cycle', 'required prerequisite classified optional', 'obligation without an owning unit',
      'obligation falsely marked satisfied', 'unresolved safeguard silently removed', 'invalid assessment-status metadata', 'missing required figure linkage',
      'authoring queue missing a required unit', 'authoring queue violating required dependency order', 'unauthorized Class 12 Learn authoring'];
    for (const m of required) {
      const r = (rep.results as J[]).find((x) => x.mutation === m)!;
      expect(r, m).toBeTruthy();
      expect([r.rejected, r.diagnosticFound, r.pass], m).toEqual([true, true, true]);
      expect(r.diagnostic, m).not.toMatch(/expected \d+|total/i);
    }
  }, 300000);

  it.skipIf(!hasPython)('22 · hardened records regenerate byte-identically', () => {
    const files = ['CLASS12_DECOMPOSITION.json', 'CLASS12_SOURCE_SCOPE_ACCOUNTING.json', 'CLASS12_REQUIREMENT_UNIT_COVERAGE.json', 'CLASS12_PREREQUISITE_GRAPH.json',
      'CLASS11_TO_CLASS12_TRANSITION_AUDIT.json', 'CLASS12_ARCHITECTURE_REQUIREMENTS_MAP.json', 'CLASS12_GRANULARITY_RISK.json', 'CLASS12_ERRATA_UNIT_SAFEGUARDS.json',
      'CLASS12_AUTHORING_QUEUE.json', 'CLASS12_REPRESENTATION_LINKAGE.json', 'CLASS12_DECOMPOSITION_AUDIT_C1215.json', 'CLASS12_AUTHORING_PILOT_PROPOSAL.json',
      'CLASS12_SEQUENCING_EXCEPTION.json', 'inspection/CLASS12_DECOMPOSITION_MATH_FIXTURES.json', 'CLASS12_ATOMIC_AUDIT.json', 'CLASS12_SOURCE_ERRATA.json'];
    // regenerate in an isolated copy so concurrently running test files never observe a half-written record
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c1215-regen-'));
    try {
      fs.cpSync(path.join(root, 'tools/class12'), path.join(tmp, 'tools/class12'), { recursive: true });
      fs.cpSync(SRC, path.join(tmp, 'class12-source'), { recursive: true, filter: (f) => !/[\\/](pdfs|history)$/.test(f) });
      fs.symlinkSync(path.join(SRC, 'pdfs'), path.join(tmp, 'class12-source/pdfs'));
      for (const d of ['class11-source', 'class11-review', 'src', 'package.json']) fs.symlinkSync(path.join(root, d), path.join(tmp, d));
      for (const t of ['decompositionMathFixtures', 'atomicAuditVerdicts', 'sourceScopeRecords', 'sequencingException', 'authoringObligations', 'buildDecomposition'])
        execFileSync('python3', ['-I', path.join(tmp, `tools/class12/${t}.py`)], { cwd: tmp, stdio: 'ignore' });
      expect(files.map((f) => sha(path.join(tmp, 'class12-source', f)))).toEqual(files.map((f) => sha(path.join(SRC, f))));
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }, 120000);
});
