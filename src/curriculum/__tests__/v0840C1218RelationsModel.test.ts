// v0.84.0-c12.18 checkpoint 126 — INDEPENDENT ORACLES for the relation and
// function predicates (brief §7–8).
//
// Nothing here compares the model with values the model produced. Each
// predicate is checked against
//   (a) definitions written again below in plain logic over string keys, and
//   (b) counts known independently of this code: on a 3-element set there are
//       512 relations, 64 reflexive, 64 symmetric, 171 transitive (OEIS
//       A006905: 1, 2, 13, 171) and 5 equivalence relations (Bell number B₃);
//       from an m-set to an n-set there are nᵐ functions, n!/(n−m)! one-one
//       and n!·S(m, n) onto (S = Stirling numbers of the second kind).
// Scope and limits: exhaustive for relations on sets of size 0–3 and for
// functions between sets of size 1–3 (0 for the codomain-empty edge), plus
// deliberate malformed input. Real functions are decided only for exact
// affine maps, by algebra; nothing on an infinite domain is decided by sampling.
import { describe, expect, it } from 'vitest';
import type { ExplicitSet, Member } from '../setTheory';
import {
  RelationModelError, affine, affineApply, affineCompose, affineInverse, affineIsBijectionOfR, affineIsIdentity,
  checkFunction, checkInjective, checkReflexive, checkSurjective, checkSymmetric, checkTransitive, classifyFunction,
  classifyRelation, distinctPairs, equivalenceClassOf, equivalenceClasses, formatAffine, identityOn, imageOf,
  inverseIdentitiesHold, inverseOf, isEmptyRelation, isPartitionOf, isUniversalRelation, pair, relation, relationOn,
  reverseRelation, tuple, withCodomain,
} from '../relationsFunctions';
import { q } from '../matrix';

const S = (id: string, members: Member[]): ExplicitSet => ({ kind: 'explicit', id, label: id, members });
const key = (a: Member, b: Member) => `${a}|${b}`;

/** Every subset of A × A, as pair lists. */
function allRelations(A: Member[]): Array<Array<[Member, Member]>> {
  const P: Array<[Member, Member]> = A.flatMap((a) => A.map((b) => [a, b] as [Member, Member]));
  const out: Array<Array<[Member, Member]>> = [];
  for (let mask = 0; mask < 2 ** P.length; mask++) out.push(P.filter((_, i) => (mask >> i) & 1));
  return out;
}

// Independent definitions, written from the textbook statements (§1.2), over string keys.
const oracle = (A: Member[], R: Array<[Member, Member]>) => {
  const in_ = new Set(R.map(([a, b]) => key(a, b)));
  const reflexive = A.every((a) => in_.has(key(a, a)));
  const symmetric = R.every(([a, b]) => in_.has(key(b, a)));
  let transitive = true;
  for (const a of A) for (const b of A) for (const c of A) if (in_.has(key(a, b)) && in_.has(key(b, c)) && !in_.has(key(a, c))) transitive = false;
  return { reflexive, symmetric, transitive, equivalence: reflexive && symmetric && transitive, empty: R.length === 0, universal: in_.size === A.length * A.length };
};

describe('c12.18 · relation properties against an independent oracle (brief §8)', () => {
  it('O1 · all 512 relations on {1, 2, 3}: every property agrees with the independent definitions; counts 64/64/171/5', () => {
    const A = [1, 2, 3]; const SA = S('A', A);
    const rels = allRelations(A);
    expect(rels).toHaveLength(512);
    let refl = 0, sym = 0, trans = 0, eq = 0;
    for (const R of rels) {
      const r = relationOn('R', 'R', SA, R.map(([a, b]) => pair(a, b)));
      const want = oracle(A, R);
      const got = classifyRelation(r);
      expect(got, JSON.stringify(R)).toEqual(want);
      refl += +want.reflexive; sym += +want.symmetric; trans += +want.transitive; eq += +want.equivalence;
    }
    // independently known counts, not produced by the model
    expect([refl, sym, trans, eq]).toEqual([64, 64, 171, 5]);
  });

  it('O2 · sets of size 0, 1 and 2: counts 1/2/13 transitive and 1/1/2 equivalence; the empty set is handled', () => {
    const counts = [[], [1], [1, 2]].map((A) => {
      const SA = S('A', A);
      const rels = allRelations(A);
      let t = 0, e = 0;
      for (const R of rels) {
        const r = relationOn('R', 'R', SA, R.map(([a, b]) => pair(a, b)));
        expect(classifyRelation(r)).toEqual(oracle(A, R));
        t += +checkTransitive(r).holds; e += +classifyRelation(r).equivalence;
      }
      return [rels.length, t, e];
    });
    expect(counts).toEqual([[1, 1, 1], [2, 2, 1], [16, 13, 2]]);
    // on the empty set the empty relation is reflexive, symmetric and transitive, all vacuously, with no classes
    const E = relationOn('R', 'R', S('E', []), []);
    expect(checkReflexive(E)).toEqual({ holds: true, vacuous: true, checked: 0 });
    expect(equivalenceClasses(E)).toEqual({ ok: true, classes: [] });
  });

  it('O3 · every failing verdict carries a witness that really violates the definition', () => {
    const A = [1, 2, 3]; const SA = S('A', A);
    for (const R of allRelations(A)) {
      const r = relationOn('R', 'R', SA, R.map(([a, b]) => pair(a, b)));
      const in_ = new Set(R.map(([a, b]) => key(a, b)));
      const rf = checkReflexive(r); if (!rf.holds) expect(in_.has(key(rf.witness.element, rf.witness.element))).toBe(false);
      const sy = checkSymmetric(r);
      if (!sy.holds) { const [a, b] = sy.witness.pair; expect([in_.has(key(a, b)), in_.has(key(b, a))]).toEqual([true, false]); }
      const tr = checkTransitive(r);
      if (!tr.holds) {
        const w = tr.witness;
        expect([in_.has(key(...w.first)), in_.has(key(...w.second)), w.first[1] === w.second[0], in_.has(key(...w.missing))]).toEqual([true, true, true, false]);
        expect(w.missing).toEqual([w.first[0], w.second[1]]);
      }
    }
  });

  it('O4 · vacuous truth is reported as vacuous, and properties are not exclusive', () => {
    const SA = S('A', [1, 2, 3]);
    const empty = relationOn('E', 'E', SA, []);
    expect(checkSymmetric(empty)).toEqual({ holds: true, vacuous: true, checked: 0 });
    expect(checkTransitive(empty)).toEqual({ holds: true, vacuous: true, checked: 0 });
    expect(checkReflexive(empty).holds).toBe(false); // A is not empty, so the empty relation misses (1, 1)
    const noChain = relationOn('N', 'N', SA, [pair(1, 2)]);
    expect(checkTransitive(noChain)).toEqual({ holds: true, vacuous: true, checked: 0 });
    expect(checkSymmetric(noChain).holds).toBe(false);
    // the universal relation has every property at once
    const U = relationOn('U', 'U', SA, [1, 2, 3].flatMap((a) => [1, 2, 3].map((b) => pair(a, b))));
    expect(classifyRelation(U)).toEqual({ empty: false, universal: true, reflexive: true, symmetric: true, transitive: true, equivalence: true });
    // {(1,1), (1,2)}: the chains are (1,1)→(1,1) and (1,1)→(1,2), through the same element; nothing starts at 2
    expect(checkTransitive(relationOn('C', 'C', SA, [pair(1, 1), pair(1, 2)])).checked).toBe(2);
  });
});

describe('c12.18 · equivalence classes and partitions (brief §5, REL-02)', () => {
  it('O5 · the five equivalence relations on {1, 2, 3} give exactly the five partitions of {1, 2, 3}', () => {
    const A = [1, 2, 3]; const SA = S('A', A);
    const partitions = new Set<string>();
    for (const R of allRelations(A)) {
      const r = relationOn('R', 'R', SA, R.map(([a, b]) => pair(a, b)));
      const cls = equivalenceClasses(r);
      if (!oracle(A, R).equivalence) { expect(cls.ok).toBe(false); continue; }
      expect(cls.ok).toBe(true);
      if (!cls.ok) continue;
      const parts = cls.classes.map((c) => c.members);
      expect(isPartitionOf(parts, SA)).toBe(true);
      // independent: b is in [a] exactly when (a, b) is a pair
      for (const a of A) for (const b of A) expect(equivalenceClassOf(r, a).includes(b)).toBe(R.some(([x, y]) => x === a && y === b));
      // two classes are identical or disjoint
      for (const a of A) for (const b of A) {
        const ca = equivalenceClassOf(r, a), cb = equivalenceClassOf(r, b);
        const same = JSON.stringify(ca) === JSON.stringify(cb);
        expect(same || ca.every((m) => !cb.includes(m))).toBe(true);
      }
      partitions.add(JSON.stringify(parts.map((p) => [...p].sort()).sort()));
    }
    expect(partitions.size).toBe(5);
  });

  it('O6 · classes are refused for a relation that is not an equivalence, naming every failing property', () => {
    const SA = S('A', [1, 2, 3]);
    const lessEq = relationOn('L', '≤', SA, [1, 2, 3].flatMap((a) => [1, 2, 3].filter((b) => a <= b).map((b) => pair(a, b))));
    expect(equivalenceClasses(lessEq)).toEqual({ ok: false, failing: ['symmetric'] });
    expect(() => equivalenceClassOf(lessEq, 1)).toThrow(RelationModelError);
    const lessThan = relationOn('T', '<', SA, [pair(1, 2), pair(1, 3), pair(2, 3)]);
    expect(equivalenceClasses(lessThan)).toEqual({ ok: false, failing: ['reflexive', 'symmetric'] });
    expect(isPartitionOf([[1, 2], [2, 3]], SA)).toBe(false); // overlap
    expect(isPartitionOf([[1, 2]], SA)).toBe(false); // does not cover
    expect(isPartitionOf([[1, 2, 3], []], SA)).toBe(false); // an empty part
  });
});

describe('c12.18 · malformed and out-of-context input is refused, never repaired (brief §7)', () => {
  it('O7 · a cross-set relation is not classified; non-pairs, stray pairs and non-explicit sets are refused', () => {
    const A = S('A', [1, 2]), B = S('B', ['a', 'b']);
    const cross = relation('R', 'R', A, B, [pair(1, 'a')]);
    expect(() => checkReflexive(cross)).toThrow(/NOT_ON_ONE_SET/);
    expect(() => classifyRelation(cross)).toThrow(/NOT_ON_ONE_SET/);
    expect(() => checkSymmetric(relationOn('R', 'R', A, [tuple(1, 2, 1)]))).toThrow(/NOT_A_PAIR/);
    expect(() => checkSymmetric(relationOn('R', 'R', A, [pair(1, 3)]))).toThrow(/OUTSIDE_PRODUCT/);
    const interval = { kind: 'interval', id: 'I', label: '[0, 1]', low: 0, high: 1, lowClosed: true, highClosed: true } as unknown as ExplicitSet;
    expect(() => checkReflexive(relationOn('R', 'R', interval, []))).toThrow(/NOT_EXPLICIT_SET/);
    // equal sets written in different orders ARE one set
    expect(checkReflexive(relation('R', 'R', S('A', [1, 2]), S('A2', [2, 1, 1]), [pair(1, 1), pair(2, 2)])).holds).toBe(true);
  });

  it('O8 · NORMALISATION: a repeated pair is the same pair and never changes a verdict', () => {
    const SA = S('A', [1, 2]);
    const once = relationOn('R', 'R', SA, [pair(1, 2), pair(2, 1)]);
    const twice = relationOn('R', 'R', SA, [pair(1, 2), pair(2, 1), pair(1, 2)]);
    expect(classifyRelation(twice)).toEqual(classifyRelation(once));
    expect(distinctPairs(twice)).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Functions: independent counting formulas.
// ---------------------------------------------------------------------------
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const stirling2 = (m: number, n: number): number => {
  if (m === 0 && n === 0) return 1;
  if (m === 0 || n === 0) return 0;
  return n * stirling2(m - 1, n) + stirling2(m - 1, n - 1);
};
function allFunctions(X: Member[], Y: Member[]): Array<Array<[Member, Member]>> {
  let acc: Array<Array<[Member, Member]>> = [[]];
  for (const x of X) acc = acc.flatMap((f) => Y.map((y) => [...f, [x, y] as [Member, Member]]));
  return X.length && !Y.length ? [] : acc;
}

describe('c12.18 · one-one, onto, bijective and inverse against independent counts (brief §6, §8)', () => {
  it('O9 · every function between sets of sizes 1–3: counts match n!/(n−m)! and n!·S(m, n); verdicts match the definitions', () => {
    for (const m of [1, 2, 3]) for (const n of [1, 2, 3]) {
      const X = Array.from({ length: m }, (_, i) => i + 1), Y = ['a', 'b', 'c'].slice(0, n);
      const fs = allFunctions(X, Y);
      expect(fs).toHaveLength(n ** m);
      let inj = 0, sur = 0, bij = 0;
      for (const F of fs) {
        const f = relation('f', 'f', S('X', X), S('Y', Y), F.map(([a, b]) => pair(a, b)));
        const images = F.map(([, y]) => y);
        const wantInj = new Set(images).size === images.length;
        const wantSur = Y.every((y) => images.includes(y));
        expect(classifyFunction(f)).toEqual({ injective: wantInj, surjective: wantSur, bijective: wantInj && wantSur });
        inj += +wantInj; sur += +wantSur; bij += +(wantInj && wantSur);
      }
      expect([inj, sur, bij], `m=${m} n=${n}`).toEqual([m <= n ? fact(n) / fact(n - m) : 0, fact(n) * stirling2(m, n), m === n ? fact(n) : 0]);
    }
  });

  it('O10 · an inverse exists exactly for the bijections, and then both identities hold on their own sets', () => {
    for (const n of [1, 2, 3]) {
      const X = Array.from({ length: n }, (_, i) => i + 1), Y = ['a', 'b', 'c'].slice(0, n);
      for (const F of allFunctions(X, Y)) {
        const f = relation('f', 'f', S('X', X), S('Y', Y), F.map(([a, b]) => pair(a, b)));
        const inv = inverseOf(f);
        const bij = new Set(F.map(([, y]) => y)).size === n;
        expect(inv.ok).toBe(bij);
        if (inv.ok) {
          // independent: f⁻¹(f(x)) = x for every x and f(f⁻¹(y)) = y for every y
          for (const x of X) expect(imageOf(inv.inverse, imageOf(f, x)!)).toBe(x);
          for (const y of Y) expect(imageOf(f, imageOf(inv.inverse, y)!)).toBe(y);
          expect(inverseIdentitiesHold(f, inv.inverse)).toEqual({ onX: true, onY: true });
          expect([inv.inverse.source.id, inv.inverse.target.id]).toEqual(['Y', 'X']);
        }
      }
    }
    // a function from a 2-set into a 3-set is never invertible: the refusal names the missed element
    const f = relation('f', 'f', S('X', [1, 2]), S('Y', ['a', 'b', 'c']), [pair(1, 'a'), pair(2, 'b')]);
    expect(inverseOf(f)).toEqual({ ok: false, reason: 'NOT_SURJECTIVE', missed: ['c'] });
    const g = relation('g', 'g', S('X', [1, 2]), S('Y', ['a']), [pair(1, 'a'), pair(2, 'a')]);
    expect(inverseOf(g)).toEqual({ ok: false, reason: 'NOT_INJECTIVE', inputs: [1, 2], image: 'a' });
  });

  it('O11 · a relation that is not a function is refused by every function predicate, never coerced', () => {
    const X = S('X', [1, 2]), Y = S('Y', ['a', 'b']);
    const twoImages = relation('h', 'h', X, Y, [pair(1, 'a'), pair(1, 'b'), pair(2, 'a')]);
    const missing = relation('k', 'k', X, Y, [pair(1, 'a')]);
    for (const r of [twoImages, missing]) {
      expect(checkFunction(r).isFunction).toBe(false);
      expect(() => checkInjective(r)).toThrow(/NOT_A_FUNCTION/);
      expect(() => checkSurjective(r)).toThrow(/NOT_A_FUNCTION/);
      expect(() => inverseOf(r)).toThrow(/NOT_A_FUNCTION/);
    }
    // the reverse relation of a non-injective function exists but is not a function
    const many = relation('m', 'm', X, S('Y1', ['a']), [pair(1, 'a'), pair(2, 'a')]);
    expect(checkFunction(reverseRelation(many)).isFunction).toBe(false);
  });

  it('O12 · onto is decided against the DECLARED codomain: one rule, two codomains, two verdicts', () => {
    const f = relation('f', 'f', S('X', [1, 2, 3]), S('Y', [2, 4, 6, 8]), [pair(1, 2), pair(2, 4), pair(3, 6)]);
    expect(checkSurjective(f)).toEqual({ holds: false, witness: { missed: [8] }, checked: 4 });
    expect(checkSurjective(withCodomain(f, S('Y2', [2, 4, 6]))).holds).toBe(true);
    expect(identityOn(S('A', [1, 2])).pairs).toEqual([pair(1, 1), pair(2, 2)]);
  });
});

describe('c12.18 · real functions: exact algebra, never sampling (brief §8)', () => {
  it('O13 · affine maps: inverse and both identities exact for a grid of rational a, b; a = 0 has no inverse', () => {
    const vals = [q(-3), q(-1), q(-1, 2), q(0), q(1, 3), q(1), q(2), q(7, 4)];
    for (const a of vals) for (const b of vals) {
      const f = affine(a, b);
      const inv = affineInverse(f);
      expect(inv === null).toBe(a.num === 0);
      expect(affineIsBijectionOfR(f)).toBe(a.num !== 0);
      if (inv) {
        // the composites are the identity MAP (coefficients 1 and 0): exact, for every real x at once
        expect(affineIsIdentity(affineCompose(inv, f))).toBe(true);
        expect(affineIsIdentity(affineCompose(f, inv))).toBe(true);
        // and, independently, at rational points
        for (const x of vals) expect(affineApply(inv, affineApply(f, x))).toEqual(x);
      }
    }
    expect(formatAffine(affineInverse(affine(q(4), q(3)))!, 'y')).toBe('(1/4)y − 3/4');
    expect(formatAffine(affine(q(2), q(0)))).toBe('2x');
  });

  it('O14 · nothing in the model decides one-one or onto for a set given by an interval or a rule', () => {
    const R = { kind: 'interval', id: 'R', label: 'R', low: -Infinity, high: Infinity, lowClosed: false, highClosed: false } as unknown as ExplicitSet;
    const f = relation('f', 'f', R, R, []);
    expect(() => checkInjective(f)).toThrow(/NOT_EXPLICIT_SET/);
    expect(() => checkSurjective(f)).toThrow(/NOT_EXPLICIT_SET/);
    expect(isEmptyRelation(relationOn('E', 'E', S('A', [1]), []))).toBe(true);
    expect(isUniversalRelation(relationOn('U', 'U', S('A', [1]), [pair(1, 1)]))).toBe(true);
  });
});
