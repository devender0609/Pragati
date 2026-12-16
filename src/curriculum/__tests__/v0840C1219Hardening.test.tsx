/**
 * v0.84.0-c12.19 checkpoint 127 — Class 12 Relations hardening and exact core.
 * A: authorization and lifecycle. (Stage B/C sections are added below as the work lands.)
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { CLASS12_AUTHORIZED_UNITS, CLASS12_C127_AUTHORIZATION } from '../class12Pilot';
import * as L from '../class12RelationsSections';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import * as RF from '../relationsFunctions';
import type { ExplicitSet } from '../setTheory';
import { exact, rDiv, rEq } from '../exactRational';
import { artifactText } from './helpers/class12PilotLedger';
import { C1219_ARTIFACTS, C1219_FINDINGS } from './helpers/class12RelationsAiReviewC1219';
import { render } from '@testing-library/react';
import { PositionVectorFigure, coordinateKey, layoutPositionVectorFigure } from '../../features/learn/PositionVectorFigure';
import { VEC01_FIG_ORIGIN, VEC01_FIG_POSITION, VEC01_FIG_SEVERAL } from '../class12PilotSections';
import { boxesOverlap, segmentHitsBox } from '../../features/learn/labelPlacement';
import * as CS from '../coordinateSpace';
import { obligationStateOk, stillOpen } from './helpers/obligationLifecycle'; // c12.24 lifecycle

const ROOT = path.resolve(__dirname, '../../..');
/** SHA-256 of CLASS12_RELATIONS_AI_REVIEW.c12_18.json in pragati-c12_18-relations-FIRST-GREEN.zip */
const C1218_REVIEW_SHA256 = 'bcae16f81ca801608f0d8fbbcc9896f970a05c98a177d5541bdc40d46cd5b4ee';
type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const rd = (f: string): J => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source', f), 'utf8'));

describe('c12.19 · A — authorization and lifecycle', () => {
  it('A1 · the c12.19 authorization is recorded with history and authorizes no unit', () => {
    const seq = rd('CLASS12_SEQUENCING_EXCEPTION.json');
    const h = seq.hardeningAuthorizations;
    // c12.21 (lifecycle-aware): later hardening records may follow; the c12.19 record stays first and unchanged
    // c12.23: and the Chapter 3 hardening record (checkpoint 131); every later hardening record authorizes no unit
    // c12.25 (lifecycle-aware): and the Chapter 4 hardening record (checkpoint 133, C12-Q17), which also authorizes no unit
    // c12.27 (lifecycle-aware): and the calculus pilot hardening record (checkpoint 135, C12-Q19), which also authorizes no unit
    const LATER_H = ['OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY_HARDENING', 'OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING',
      'OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_HARDENING', 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING'];
    expect(h.slice(1).map((x: J) => x.record)).toEqual(LATER_H.slice(0, h.length - 1));
    expect(h.every((x: J) => x.authorizedUnits.length === 0)).toBe(true);
    expect(h[0].record).toBe(CLASS12_C127_AUTHORIZATION.record);
    expect(h[0].authorizedUnits).toEqual([]);
    expect(h[0].history.map((x: J) => [x.checkpoint, x.status])).toEqual([['126', 'NOT_AUTHORIZED'], ['127', 'AUTHORIZED']]);
    // earlier records unchanged; the effective authoring scope is still the eleven units
    expect(seq.learnAuthoringPilotAuthorization.record).toBe('OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT');
    // lifecycle-aware (c12.20): later batches may follow the c12.18 batch; the c12.18 batch stays first
    // and unchanged, and c12.19 itself added no unit. 11 units at c12.19; 14 once the c12.20 batch exists.
    const batches = seq.learnAuthoringBatchAuthorizations.map((b: J) => b.record);
    expect(batches[0]).toBe('OWNER_AUTHORIZED_CLASS_12_RELATIONS_AND_FUNCTIONS_COMPLETION');
    // c12.22: the Matrices batch (checkpoint 130) may follow the c12.20 batch; the order of records is history.
    // c12.24: and the Determinants batch (checkpoint 132, exactly DET-01..07) may follow it.
    // c12.26 (lifecycle-aware, checkpoint 134): and the calculus pilot batch (exactly CTY-01..03) may follow it.
    // c12.28 (lifecycle-aware, checkpoint 136): and the calculus batch 2 (exactly CTY-04 and CTY-09) may follow it.
    const LATER = ['OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY', 'OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION', 'OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION', 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT', 'OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2'];
    expect(batches.slice(1)).toEqual(LATER.slice(0, batches.length - 1));
    expect(seq.effectiveLearnAuthoring.authorizedUnits).toHaveLength([11, 14, 19, 26, 29, 31][batches.length - 1]);
    expect([...CLASS12_AUTHORIZED_UNITS].sort()).toEqual([...seq.effectiveLearnAuthoring.authorizedUnits].sort());
  });

  it('A2 · coverage and lifecycle: 86 units, 11 drafts, 75 NOT_STARTED, 13 artifacts, nothing reviewed or published', () => {
    const cov = rd('CLASS12_LEARN_COVERAGE.json');
    // c12.20 (lifecycle-aware): 11 drafts and 13 artifacts at c12.19, plus the later Chapter 2 batch
    const led = rd('CLASS12_PILOT_ARTIFACT_LEDGER.json');
    // c12.22: and the Chapter 3 completion (MAT-05..09, checkpoint 130)
    // c12.24: and the Chapter 4 completion (DET-01..07, checkpoint 132)
    // c12.26 (lifecycle-aware): and the calculus pilot units (C12-CTY-01..03, checkpoint 134)
    // c12.28 (lifecycle-aware): and the calculus batch 2 units (C12-CTY-04, C12-CTY-09, checkpoint 136)
    const later = (led.units as J[]).filter((u) => u.materiallyAuthored && (/^C12-ITF-/.test(u.unitId) || /^C12-MAT-0[5-9]$/.test(u.unitId) || /^C12-DET-0[1-7]$/.test(u.unitId) || /^C12-CTY-0[1-3]$/.test(u.unitId) || /^C12-CTY-0[49]$/.test(u.unitId))).length;
    const ch2 = CLASS12_AUTHORED_SECTIONS.filter((a) => a.source.officialChapterId === 'ncert_lemh1_ch02'
      // c12.26 (lifecycle-aware): the calculus pilot artifacts (C12-CTY-01..03, checkpoint 134) are later-batch artifacts too
      // c12.28 (lifecycle-aware): and the calculus batch 2 artifacts (C12-CTY-04, C12-CTY-09, checkpoint 136)
      || (a.canonicalUnitIds ?? []).some((u) => /^C12-MAT-0[5-9]$/.test(u) || /^C12-DET-0[1-7]$/.test(u) || /^C12-CTY-0[1-3]$/.test(u) || /^C12-CTY-0[49]$/.test(u))).length;
    expect([cov.canonicalUnits, cov.materiallyAuthoredUnits, cov.remainingUncoveredUnits, cov.distinctArtifacts]).toEqual([86, 11 + later, 75 - later, CLASS12_AUTHORED_SECTIONS.length]);
    expect(CLASS12_AUTHORED_SECTIONS).toHaveLength(13 + ch2);
    const q = rd('CLASS12_AUTHORING_QUEUE.json');
    const states = (q.queue as J[]).map((x) => x.state);
    expect(states.filter((s) => s === 'NOT_STARTED')).toHaveLength(75 - later);
    for (const a of CLASS12_AUTHORED_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
    const obl = rd('CLASS12_AUTHORING_OBLIGATIONS.json');
    // c12.24 (lifecycle-aware): II.2#05 may be SATISFIED_IN_DRAFT_AUTHORING by the DET-06 artifact (checkpoint 132); nothing else may move
    expect((obl.obligations as J[]).every((o) => obligationStateOk(o as never))).toBe(true);
    expect(stillOpen(obl.obligations as never).length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(cov)).not.toMatch(/"(HUMAN_REVIEWED|ADJUDICATED|PUBLISHED)"/);
  });
});

// ---------------------------------------------------------------------------
// B — Chapter 1 mathematical hardening (brief §13–§17). Every expectation is either hand-derived
// from the lesson text (quoted in a comment) or computed by the small oracle below, which reads
// pair lists directly and shares no code with relationsFunctions.ts.
// ---------------------------------------------------------------------------
type M = string | number;
const pairsOf = (r: RF.Relation): Array<[M, M]> => r.pairs.map((p) => [p.coordinates[0], p.coordinates[1]] as [M, M]);
const oracle = (members: M[], ps: Array<[M, M]>) => {
  const has = (a: M, b: M) => ps.some(([x, y]) => x === a && y === b);
  const chains: Array<[M, M, M]> = [];
  for (const [a, b] of ps) for (const [b2, c] of ps) if (b === b2) chains.push([a, b, c]);
  const uniq = new Set(ps.map(([a, b]) => `${a}|${b}`));
  return {
    reflexive: members.every((a) => has(a, a)),
    symmetric: ps.every(([a, b]) => has(b, a)),
    transitive: chains.every(([a, , c]) => has(a, c)),
    chains: chains.length,
    pairs: uniq.size,
  };
};
const byId = (id: string) => CLASS12_AUTHORED_SECTIONS.find((a) => a.contentArtifactId === id)!;
const S = (id: string, members: M[]): ExplicitSet => ({ kind: 'explicit', id, label: id, members });
const errCode = (f: () => unknown) => { try { f(); return 'NO_ERROR'; } catch (e) { return (e as { code?: string }).code ?? `UNCODED ${(e as Error).name}`; } };

describe('c12.19 · B — relation properties (§14)', () => {
  it('B1 · empty underlying set, singletons and vacuous truth', () => {
    const E = S('E', []);
    const r0 = RF.relationOn('r', 'r', E, []);
    // on the empty set every "for every" is vacuous: the empty relation is an equivalence relation with no classes
    expect(RF.classifyRelation(r0)).toEqual({ empty: true, universal: true, reflexive: true, symmetric: true, transitive: true, equivalence: true });
    expect(RF.checkReflexive(r0)).toEqual({ holds: true, vacuous: true, checked: 0 });
    expect(RF.equivalenceClasses(r0)).toEqual({ ok: true, classes: [] });
    // singleton {1}: the empty relation is NOT reflexive (one element to check), {(1, 1)} has all three
    const one = S('B', [1]);
    expect(RF.checkReflexive(RF.relationOn('w', 'w', one, []))).toEqual({ holds: false, witness: { element: 1 }, checked: 1 });
    const loop = RF.classifyRelation(RF.relationOn('w', 'w', one, [RF.pair(1, 1)]));
    expect([loop.reflexive, loop.symmetric, loop.transitive, loop.equivalence, loop.universal]).toEqual([true, true, true, true, true]);
  });

  it('B2 · malformed input is refused with a code, never a crash (runtime, not only TypeScript)', () => {
    const one = S('B', [1]);
    expect(errCode(() => RF.checkReflexive(RF.relationOn('w', 'w', one, [[1, 1] as unknown as RF.Tuple])))).toBe('NOT_A_PAIR');
    expect(errCode(() => RF.classifyRelation(RF.relationOn('w', 'w', one, [null as unknown as RF.Tuple])))).toBe('NOT_A_PAIR');
    expect(errCode(() => RF.checkSymmetric(RF.relationOn('w', 'w', one, [RF.pair(1, 2)])))).toBe('OUTSIDE_PRODUCT');
    expect(errCode(() => RF.checkTransitive(RF.relationOn('w', 'w', { kind: 'explicit', id: 'X', label: 'X' } as unknown as ExplicitSet, [])))).toBe('NOT_EXPLICIT_SET');
    expect(errCode(() => RF.checkInjective(RF.relation('f', 'f', one, one, [[1, 1] as unknown as RF.Tuple])))).toBe('NOT_A_PAIR');
  });

  it('B3 · every finite relation in the REL-01 and REL-02 lessons, re-derived by the independent oracle', () => {
    const A = [1, 2, 3];
    // [relation, hand-derived expectation from the lesson text]
    const cases: Array<[RF.Relation, M[], { reflexive: boolean; symmetric: boolean; transitive: boolean; chains?: number; pairs?: number }]> = [
      [L.REL01_R, A, { reflexive: true, symmetric: false, transitive: true, chains: 5 }], // "R has 5 chains and every one has its shortcut"
      [L.REL01_S, A, { reflexive: false, symmetric: true, transitive: false }], // "(1, 2), (2, 1) needs (1, 1)"
      [L.REL01_T, A, { reflexive: false, symmetric: false, transitive: false }], // "T … has none of the three properties"
      [L.REL01_V, A, { reflexive: false, symmetric: false, transitive: true, chains: 0 }], // "V … has no chain at all"
      [L.REL01_W_ON_A, A, { reflexive: false, symmetric: true, transitive: true }], // "W = {(1, 1)} is symmetric and transitive on A"
      [L.REL01_W_ON_B, [1], { reflexive: true, symmetric: true, transitive: true }], // "on the set B = {1} IS reflexive"
      [L.REL01_EMPTY, A, { reflexive: false, symmetric: true, transitive: true, pairs: 0 }],
      [L.REL01_UNIVERSAL, A, { reflexive: true, symmetric: true, transitive: true, pairs: 9 }],
      [L.REL02_M, [1, 2, 3, 4, 5, 6, 7, 8, 9], { reflexive: true, symmetric: true, transitive: true, pairs: 27 }], // "all 27 of its pairs"
      [L.REL02_N, [1, 2, 3, 4], { reflexive: true, symmetric: true, transitive: false }],
    ];
    for (const [r, members, want] of cases) {
      const o = oracle(members, pairsOf(r));
      expect(r.source.members.map(String).sort(), r.label).toEqual(members.map(String).sort());
      for (const k of Object.keys(want) as Array<keyof typeof want>) expect(o[k], `${r.label} ${k}`).toBe(want[k]);
      const c = RF.classifyRelation(r);
      expect([c.reflexive, c.symmetric, c.transitive], r.label).toEqual([o.reflexive, o.symmetric, o.transitive]);
    }
  });

  it('B4 · rule relations on infinite sets: the lesson\'s counterexample constants satisfy the "if" part and break the "then" part', () => {
    // P: ab ≥ 0 on Z. (3, 0) and (0, −2) in P; (3, −2) not.
    const P = (a: number, b: number) => a * b >= 0;
    expect([P(3, 0), P(0, -2), P(3, -2)]).toEqual([true, true, false]);
    expect(L.REL01_P_CHAIN).toMatchObject({ first: [3, 0], second: [0, -2], missing: [3, -2] });
    // Q: a ≤ b + 1 on Z. (0, 5) in Q, (5, 0) not; (2, 1), (1, 0) in Q, (2, 0) not.
    const Q = (a: number, b: number) => a <= b + 1;
    expect([Q(0, 5), Q(5, 0), Q(2, 1), Q(1, 0), Q(2, 0)]).toEqual([true, false, true, true, false]);
    // the rules lesson labels finite checks as never being a proof, and proves by arbitrary elements
    const t = artifactText(byId('ncert_lemh1_s1_2_relation_rules_lesson'));
    expect(t).toMatch(/Trying ten, or a thousand, particular numbers proves nothing about all of them/);
    expect(t).toMatch(/let a be any integer/);
    // perpendicular lines in a plane: the transitivity failure covers L₁ = L₃ (c12.18 correction kept)
    expect(t).toMatch(/parallel \(or are the same line\)/);
  });
});

describe('c12.19 · Q — equivalence relations (§15)', () => {
  // independent: all partitions of {1, 2, 3, 4} (Bell number 15), built from restricted growth strings
  const partitions = (n: number): number[][][] => {
    const out: number[][][] = [];
    const rec = (i: number, blocks: number[][]) => {
      if (i > n) { out.push(blocks.map((b) => [...b])); return; }
      for (const b of blocks) { b.push(i); rec(i + 1, blocks); b.pop(); }
      blocks.push([i]); rec(i + 1, blocks); blocks.pop();
    };
    rec(1, []);
    return out;
  };
  it('Q1 · on {1, 2, 3, 4}: exactly 15 equivalence relations among all 65,536 relations; each gives back its partition', () => {
    const X = [1, 2, 3, 4];
    const all = X.flatMap((a) => X.map((b) => [a, b] as [number, number]));
    let eq = 0;
    for (let mask = 0; mask < 1 << 16; mask += 1) {
      const ps = all.filter((_, i) => mask & (1 << i));
      const o = oracle(X, ps);
      const isEq = o.reflexive && o.symmetric && o.transitive;
      const r = RF.relationOn('R', 'R', S('X', X), ps.map(([a, b]) => RF.pair(a, b)));
      const got = RF.equivalenceClasses(r);
      expect(got.ok, String(mask)).toBe(isEq); // classes are built ONLY for an equivalence relation
      if (isEq) eq += 1;
    }
    expect(eq).toBe(15);
    const parts = partitions(4);
    expect(parts).toHaveLength(15);
    for (const part of parts) {
      const ps = part.flatMap((b) => b.flatMap((a) => b.map((c) => RF.pair(a, c))));
      const r = RF.relationOn('R', 'R', S('X', X), ps);
      const got = RF.equivalenceClasses(r);
      expect(got.ok).toBe(true);
      if (!got.ok) continue;
      const norm = (bs: M[][]) => bs.map((b) => b.map(Number).sort((u, v) => u - v).join(',')).sort();
      expect(norm(got.classes.map((c) => c.members))).toEqual(norm(part));
      // representative independence and equal-or-disjoint, checked element by element
      for (const a of X) for (const b of X) {
        const ca = RF.equivalenceClassOf(r, a).map(Number).sort().join(','), cb = RF.equivalenceClassOf(r, b).map(Number).sort().join(',');
        const related = part.some((blk) => blk.includes(a) && blk.includes(b));
        expect(ca === cb, `${a},${b}`).toBe(related);
        if (!related) expect(RF.equivalenceClassOf(r, a).some((m) => RF.equivalenceClassOf(r, b).includes(m))).toBe(false);
      }
      expect(RF.isPartitionOf(got.classes.map((c) => c.members), S('X', X))).toBe(true);
    }
  }, 60000);

  it('Q2 · the REL-02 lesson: classes of M and of parity, membership, and the rule [a] = [b] exactly when a ~ b is stated', () => {
    const classes = (r: RF.Relation) => {
      const g = RF.equivalenceClasses(r);
      return g.ok ? g.classes.map((c) => c.members.map(Number).sort((u, v) => u - v).join(',')).sort() : null;
    };
    expect(classes(L.REL02_M)).toEqual(['1,4,7', '2,5,8', '3,6,9']);
    expect(classes(L.REL02_PAR)).toEqual(['1,3,5', '2,4,6']);
    expect(classes(L.REL02_N)).toBeNull();
    const t = artifactText(byId('ncert_lemh1_s1_2_equivalence_lesson'));
    expect(t).toMatch(/In general, \[a\] = \[b\] exactly when a is related to b/);
    expect(t).toMatch(/Equivalence classes are defined only for an equivalence relation/);
    // the negative members listed for the classes on Z have the stated remainders (−5 = 3·(−2) + 1, −4 = 3·(−2) + 2)
    for (const [n, r] of [[-5, 1], [-2, 1], [-4, 2], [-1, 2], [-3, 0], [-6, 0]]) expect(((n % 3) + 3) % 3).toBe(r);
  });
});

describe('c12.19 · F — functions and inverses (§16)', () => {
  const imgs = (f: RF.Relation) => pairsOf(f);
  const isFunction = (X: M[], ps: Array<[M, M]>) => X.every((x) => ps.filter(([a]) => a === x).length === 1);
  const inj = (ps: Array<[M, M]>) => new Set(ps.map(([, y]) => y)).size === ps.length;
  const surj = (Y: M[], ps: Array<[M, M]>) => Y.every((y) => ps.some(([, b]) => b === y));

  it('F1 · Fig 1.2: each map is a function first, then classified against its DECLARED codomain', () => {
    const want: Record<string, [boolean, boolean]> = { f1: [true, false], f2: [false, false], f3: [false, true], f4: [true, true] };
    for (const f of [L.FIG12_F1, L.FIG12_F2, L.FIG12_F3, L.FIG12_F4]) {
      const ps = imgs(f);
      expect(isFunction(f.source.members, ps), f.id).toBe(true);
      expect([inj(ps), surj(f.target.members, ps)], f.id).toEqual(want[f.id]);
      const c = RF.classifyFunction(f);
      expect([c.injective, c.surjective], f.id).toEqual(want[f.id]);
    }
    // the same rule with two codomains (lesson: d onto {2, 4, 6}, not onto {2, 4, 6, 8})
    expect(RF.checkSurjective(L.REL04_DOUBLE).holds).toBe(false);
    expect(RF.checkSurjective(L.REL04_DOUBLE_ONTO).holds).toBe(true);
    // a relation that is not a function is never classified
    const notF = RF.relation('g', 'g', S('X', [1, 2]), S('Y', ['a']), [RF.pair(1, 'a')]);
    expect(errCode(() => RF.checkInjective(notF))).toBe('NOT_A_FUNCTION');
    const twice = RF.relation('h', 'h', S('X', [1]), S('Y', ['a', 'b']), [RF.pair(1, 'a'), RF.pair(1, 'b')]);
    expect(errCode(() => RF.checkSurjective(twice))).toBe('NOT_A_FUNCTION');
  });

  it('F2 · an inverse is built only for a bijection; both identities hold, each on its own set', () => {
    for (const [f, reason] of [[L.FIG12_F1, 'NOT_SURJECTIVE'], [L.FIG12_F2, 'NOT_INJECTIVE'], [L.FIG12_F3, 'NOT_INJECTIVE']] as const) {
      const r = RF.inverseOf(f);
      expect(r.ok, f.id).toBe(false);
      if (!r.ok) expect(r.reason, f.id).toBe(reason);
    }
    const inv = RF.inverseOf(L.FIG12_F4);
    expect(inv.ok).toBe(true);
    if (!inv.ok) return;
    // hand: f₄ sends 1 → b, 2 → c, 3 → a, 4 → d, so f₄⁻¹ sends b → 1, c → 2, a → 3, d → 4
    expect(pairsOf(inv.inverse).map((p) => p.join('→')).sort()).toEqual(['a→3', 'b→1', 'c→2', 'd→4']);
    expect(RF.inverseIdentitiesHold(L.FIG12_F4, inv.inverse)).toEqual({ onX: true, onY: true });
    // a one-sided inverse is not an inverse (the td1 example of the lesson): f: {1} → {a, b}, g: {a, b} → {1}
    const f = RF.relation('f', 'f', S('X', [1]), S('Y', ['a', 'b']), [RF.pair(1, 'a')]);
    const g = RF.relation('g', 'g', S('Y', ['a', 'b']), S('X', [1]), [RF.pair('a', 1), RF.pair('b', 1)]);
    expect(RF.inverseIdentitiesHold(f, g)).toEqual({ onX: true, onY: false });
  });

  it('F3 · real functions are decided by algebra; the exact affine inverse rejects slope 0; f⁻¹ is not 1/f', () => {
    const f = RF.affine(exact(4), exact(3));
    const g = RF.affineInverse(f)!;
    expect(rEq(RF.affineApply(g, exact(11)), exact(2))).toBe(true); // lesson: f⁻¹(11) = 2
    expect(rEq(rDiv(exact(1), RF.affineApply(f, exact(11))), exact(1, 47))).toBe(true); // lesson: 1/f(11) = 1/47
    expect(RF.affineIsIdentity(RF.affineCompose(g, f)) && RF.affineIsIdentity(RF.affineCompose(f, g))).toBe(true);
    expect(RF.affineInverse(RF.affine(exact(0), exact(3)))).toBeNull();
    // sampling is never a proof: the lesson's x² counterexample and the sampled values it warns about
    const sq = (x: number) => x * x;
    expect([sq(1), sq(2), sq(3)]).toEqual([1, 4, 9]); // all different …
    expect(sq(-1)).toBe(sq(1)); // … yet not one-one on R
    const t3 = artifactText(byId('ncert_lemh1_s1_3_one_one_lesson'));
    expect(t3).toMatch(/Checking a few values never proves one-one on an infinite domain/);
    // ERR-10 kept: signum authored from its definition with a true minus sign; not described as a printed error
    for (const id of ['ncert_lemh1_s1_3_one_one_lesson', 'ncert_lemh1_s1_3_onto_bijective_lesson']) {
      const t = artifactText(byId(id));
      expect(t, id).toMatch(/\u22121 for x < 0/);
      expect(t, id).not.toMatch(/misprint|erratum|printing error/i);
    }
    const ers = rd('CLASS12_ERRATA_UNIT_SAFEGUARDS.json');
    expect(ers.unresolvedElements).toContain('ERR-10'); // not silently cleared
  });
});

describe('c12.19 · G — Chapter 1 granularity (§17)', () => {
  const ch = ['ncert_lemh1_s1_2_relation_types_lesson', 'ncert_lemh1_s1_2_relation_rules_lesson', 'ncert_lemh1_s1_2_equivalence_lesson',
    'ncert_lemh1_s1_3_one_one_lesson', 'ncert_lemh1_s1_3_onto_bijective_lesson', 'ncert_lemh1_s1_4_f1_composition_lesson', 'ncert_lemh1_s1_4_f2_invertible_lesson'];
  it('G1 · seven artifacts for six units; the REL-01 split is complementary, not duplicated', () => {
    const arts = ch.map(byId);
    expect(arts.every(Boolean)).toBe(true);
    expect(new Set(arts.flatMap((a) => a.canonicalUnitIds))).toEqual(new Set(['C12-REL-01', 'C12-REL-02', 'C12-REL-03', 'C12-REL-04', 'C12-REL-05', 'C12-REL-06']));
    const [types, rules] = arts;
    // both teach REL-01 with meaningful practice of their own
    for (const a of [types, rules]) {
      expect(a.canonicalUnitIds).toEqual(['C12-REL-01']);
      expect(a.workedExamples.length).toBeGreaterThanOrEqual(3);
      expect(a.guidedPractice.length + a.independentPractice.length).toBeGreaterThanOrEqual(5);
      expect(a.reasoningApplication.length).toBeGreaterThanOrEqual(1);
    }
    // definitions live in the finite artifact; the rules artifact does not redefine them and requires it first
    const ruleTerms = rules.vocabulary.map((v) => v.term.toLowerCase());
    for (const term of ['reflexive', 'symmetric', 'transitive']) expect(ruleTerms).not.toContain(term);
    expect(rules.sequence.prerequisiteSectionIds).toContain(types.contentArtifactId);
    // finite checking versus rule-based proof
    expect(artifactText(types)).toMatch(/count the chains/i);
    expect(artifactText(rules)).toMatch(/To PROVE a property, argue about arbitrary elements/);
    // REL-03 and REL-04 separate, REL-04 after REL-03
    expect(byId('ncert_lemh1_s1_3_onto_bijective_lesson').sequence.prerequisiteSectionIds).toContain('ncert_lemh1_s1_3_one_one_lesson');
  });

  it('G2 · REL-05 and REL-06 stay discoverable required prerequisites, outside summative scope, never labelled optional', () => {
    expect(L.CH01_ORDER.slice(-2)).toEqual(['ncert_lemh1_s1_4_f1_composition_lesson', 'ncert_lemh1_s1_4_f2_invertible_lesson']);
    const dec = rd('CLASS12_DECOMPOSITION.json');
    const units = (dec.records as J[]).filter((u) => ['C12-REL-05', 'C12-REL-06'].includes(u.unitId));
    expect(units).toHaveLength(2);
    for (const u of units) expect(JSON.stringify(u), u.unitId).toMatch(/REQUIRED_PREREQUISITE/);
    for (const u of units) expect(JSON.stringify(u), u.unitId).toMatch(/NOT_SUMMATIVE_SCOPE/);
    for (const id of ch.slice(-2)) {
      const a = byId(id);
      const student = [a.learningGoal, ...a.explanation, a.summary, a.nextStep].join(' ');
      expect(student, id).not.toMatch(/\boptional\b|\bnot required\b|\bskip\b/i);
    }
    // C12-Q4 stays open: granularity in both directions is not product-validated
    const reg = rd('CLASS12_POLICY_REGISTER.json');
    expect((reg.questions as J[]).find((q) => q.id === 'C12-Q4')!.status).toBe('OPEN');
  });
});

// ---------------------------------------------------------------------------
// R — the c12.19 AI review ledger (brief §18). PRAGATI_EMIT_C12=1 writes it; an ordinary run only reads it.
// ---------------------------------------------------------------------------
const AIR19_FILE = 'CLASS12_RELATIONS_AI_REVIEW.c12_19.json';
function buildC1219Ledger() {
  const c1218 = rd('CLASS12_RELATIONS_AI_REVIEW.c12_18.json');
  const sev = (fs_: Array<{ severity: string }>, s_: string) => fs_.filter((f) => f.severity === s_).length;
  const hist = (c1218.artifacts as J[]).flatMap((a) => a.findings as J[]);
  const artifacts = C1219_ARTIFACTS.map((r) => {
    const a = byId(r.contentArtifactId);
    const objectivesVerified = r.objectivesVerified.length ? r.objectivesVerified
      : (a.objectivesTaught ?? []).map((o) => ({ objective: o.objective, verdict: 'MEETS', pinnedBy: 'v0840C1219Hardening G2; v0840C1216Class12Pilot composition tests; c12.17 and c12.18 reviews (unchanged text)' }));
    return {
      ...r, objectivesVerified,
      reread: { explanationParagraphs: a.explanation.length, workedExamples: a.workedExamples.length,
        checks: a.guidedPractice.length + a.independentPractice.length + a.reasoningApplication.length,
        misconceptions: (a.misconceptionGuidance ?? []).length, visuals: (a.visuals as unknown as unknown[]).length },
      findings: C1219_FINDINGS.filter((f) => f.artifact === r.contentArtifactId).map((f) => f.id),
    };
  });
  return {
    checkpoint: 127, version: 'c12.19', reviewKind: 'AI_INSTRUCTIONAL_REVIEW', reviewer: 'Claude (AI), automated',
    notHumanReview: 'This is an AI review. It records no reviewer identity and sets no lifecycle state: sent, human-reviewed, adjudicated and published are 0 for every Class 12 artifact.',
    history: {
      c12_18: { file: 'class12-source/CLASS12_RELATIONS_AI_REVIEW.c12_18.json', keptUnchanged: true,
        artifacts: (c1218.artifacts as J[]).length, objectives: c1218.totals.objectives, findings: hist.length,
        MAJOR: sev(hist as Array<{ severity: string }>, 'MAJOR'), MINOR: sev(hist as Array<{ severity: string }>, 'MINOR'), OBSERVATION: sev(hist as Array<{ severity: string }>, 'OBSERVATION'),
        corrected: hist.filter((f) => f.correction.status === 'CORRECTED').length, open: hist.filter((f) => f.correction.status === 'OPEN').length },
    },
    artifacts,
    findings: C1219_FINDINGS,
    totals: {
      artifacts: artifacts.length, objectives: artifacts.reduce((n, a) => n + a.objectivesVerified.length, 0), findings: C1219_FINDINGS.length,
      MAJOR: sev(C1219_FINDINGS, 'MAJOR'), MINOR: sev(C1219_FINDINGS, 'MINOR'), OBSERVATION: sev(C1219_FINDINGS, 'OBSERVATION'),
      corrected: C1219_FINDINGS.filter((f) => f.correction.status === 'CORRECTED').length, open: C1219_FINDINGS.filter((f) => f.correction.status === 'OPEN').length,
    },
  };
}
const ser = (d: unknown) => `${JSON.stringify(d, null, 1)}\n`;
if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, 'class12-source', AIR19_FILE), ser(buildC1219Ledger()));

describe('c12.19 · R — AI review ledger (§18)', () => {
  it('R1 · the c12.18 history reconciles: 22 findings, 1 MAJOR, 20 MINOR, 1 OBSERVATION, 21 corrected, 1 open — and its file is unchanged', () => {
    const l = buildC1219Ledger();
    expect(l.history.c12_18).toMatchObject({ artifacts: 7, objectives: 22, findings: 22, MAJOR: 1, MINOR: 20, OBSERVATION: 1, corrected: 21, open: 1 });
    // the archived c12.18 ledger is byte-identical to its c12.18 digest (history not rewritten)
    expect(crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_RELATIONS_AI_REVIEW.c12_18.json'))).digest('hex'))
      .toBe(C1218_REVIEW_SHA256);
  });

  it('R2 · all seven Chapter 1 artifacts, every mapped objective, each pinned by a test that exists', () => {
    const l = buildC1219Ledger();
    expect(l.artifacts.map((a) => a.contentArtifactId).sort()).toEqual([...L.CH01_ORDER].sort());
    for (const a of l.artifacts) {
      expect(a.objectivesVerified.map((o) => o.objective), a.contentArtifactId).toEqual((byId(a.contentArtifactId).objectivesTaught ?? []).map((o) => o.objective));
    }
    const testText = (f: string) => fs.readFileSync(path.join(__dirname, `${f}.test.ts${f.endsWith('Hardening') || f.endsWith('Relations') || f.endsWith('Pilot') ? 'x' : ''}`), 'utf8');
    const pins = [...l.artifacts.flatMap((a) => a.objectivesVerified.map((o) => o.pinnedBy)), ...C1219_FINDINGS.map((f) => f.correction.pinnedBy ?? '')];
    for (const p of pins) for (const m of p.matchAll(/(v0840C\d{4}[A-Za-z]+) ([A-Z]\d+)(?:–([A-Z]?\d+))?/g)) {
      expect(testText(m[1]), `${m[1]} ${m[2]}`).toMatch(new RegExp(`'${m[2]} ·`));
    }
  });

  it('R3 · no material finding is open; every open item says why; ids are unique; lifecycle untouched', () => {
    expect(C1219_FINDINGS.filter((f) => f.severity !== 'OBSERVATION' && f.correction.status === 'OPEN')).toEqual([]);
    for (const f of C1219_FINDINGS.filter((x) => x.correction.status === 'OPEN')) expect(f.correction.change.length).toBeGreaterThan(60);
    expect(new Set(C1219_FINDINGS.map((f) => f.id)).size).toBe(C1219_FINDINGS.length);
    for (const a of CLASS12_AUTHORED_SECTIONS) expect(a.reviewStatus).toBe('authored_draft');
  });

  it('R4 · the ledger on disk equals a fresh computation and claims no human review', () => {
    expect(fs.readFileSync(path.join(ROOT, 'class12-source', AIR19_FILE), 'utf8')).toBe(ser(buildC1219Ledger()));
    const t = fs.readFileSync(path.join(ROOT, 'class12-source', AIR19_FILE), 'utf8');
    expect(t).not.toMatch(/HUMAN_REVIEWED"|"ADJUDICATED"|"PUBLISHED"|"C12-Q/);
  });
});

// ---------------------------------------------------------------------------
// V — Stage C: the VEC-01 narrow arrangement (brief §19). Geometry and mathematics identical; only type changes.
// ---------------------------------------------------------------------------

describe('c12.19 · V — VEC-01 narrow-screen figure (§19)', () => {
  const FIGS = [VEC01_FIG_POSITION, VEC01_FIG_SEVERAL, VEC01_FIG_ORIGIN];

  it('V1 · the narrow layout draws the SAME geometry: identical axes, arrows, coordinate box and endpoints', () => {
    for (const f of FIGS) {
      const w = layoutPositionVectorFigure(f, 'wide'), n = layoutPositionVectorFigure(f, 'narrow');
      expect(n.segments, f.id).toEqual(w.segments);
      const { container, unmount } = render(<PositionVectorFigure spec={f} />);
      const geo = (sel: string) => [...container.querySelectorAll(`[data-layout="${sel}"] line, [data-layout="${sel}"] circle`)].map((e) => ['x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'marker-end'].map((a) => (a === 'marker-end' ? !!e.getAttribute(a) : e.getAttribute(a))).join(','));
      expect(geo('narrow'), f.id).toEqual(geo('wide'));
      unmount();
    }
  });

  it('V2 · narrow labels: larger type, nothing crosses a line, nothing overlaps, everything inside; names stay by their arrows', () => {
    for (const f of FIGS) {
      const lay = layoutPositionVectorFigure(f, 'narrow');
      for (const l of lay.labels) {
        expect(l.fontSize, `${f.id} ${l.id}`).toBeGreaterThanOrEqual(20);
        expect(lay.segments.filter((s) => segmentHitsBox(s, l.box, 0)).length, `${f.id} ${l.id}`).toBe(0);
        expect(l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= 280 && l.box.y + l.box.h <= 280, `${f.id} ${l.id} inside`).toBe(true);
      }
      for (let i = 0; i < lay.labels.length; i++) for (let j = i + 1; j < lay.labels.length; j++) {
        expect(boxesOverlap(lay.labels[i].box, lay.labels[j].box, 0), `${f.id} ${lay.labels[i].id} / ${lay.labels[j].id}`).toBe(false);
      }
      for (const v of f.vectors) {
        if (CS.isZeroVector(CS.positionVector(v.point, f.origin))) continue;
        const nm = lay.labels.find((l) => l.id === `name-${v.name}`)!;
        const seg = lay.segments[lay.segments.length - f.vectors.length + f.vectors.indexOf(v)];
        const cx = nm.box.x + nm.box.w / 2, cy = nm.box.y + nm.box.h / 2;
        const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
        const t = Math.max(0, Math.min(1, ((cx - seg.x1) * dx + (cy - seg.y1) * dy) / (dx * dx + dy * dy)));
        expect(Math.hypot(cx - (seg.x1 + t * dx), cy - (seg.y1 + t * dy)), `${f.id} ${v.name} near its arrow`).toBeLessThan(40);
      }
    }
  });

  it('V3 · every exact coordinate is still printed: the narrow key lists the origin and each endpoint from the model', () => {
    for (const f of FIGS) {
      const key = coordinateKey(f);
      const triple = (p: CS.Point3D) => CS.orderedTriple(p).replace(/-/g, '−');
      expect(key[0]).toBe(`${f.origin.label}${triple(f.origin)}`);
      for (const { point } of f.vectors) expect(key).toContain(`${point.label}${triple(point)}`);
      if (f.origin.id !== 'O') expect(key).toContain('O(0, 0, 0)');
      const { container, unmount } = render(<PositionVectorFigure spec={f} />);
      expect(container.querySelector('[data-layout="narrow"] [data-coordinate-key]')!.textContent).toBe(key.join('; '));
      // narrow drawing: letters only; vector names keep their drawn arrow; point labels upright, names italic
      const narrowPts = [...container.querySelectorAll('[data-layout="narrow"] [data-point-label]')].map((e) => e.textContent);
      for (const t of narrowPts) expect(t).toMatch(/^[A-Z]′?$/);
      for (const g of container.querySelectorAll('[data-layout="narrow"] [data-vector-label]')) {
        expect(g.querySelector('text')!.getAttribute('font-style')).toBe('italic');
        expect(g.querySelectorAll('path')).toHaveLength(2);
      }
      // the magnitude sentences under the figure are unchanged
      expect([...container.querySelectorAll('li[data-vector]')]).toHaveLength(f.vectors.length);
      unmount();
    }
  });
});
