/**
 * v0.84.0-c12.20 checkpoint 128 — coordinateGeometry migrated to the exact core: the prior-grade
 * compatibility gate (brief §3–§5). Expected values are hand-derived or computed by the BigInt oracle in
 * this file. "Legacy" is the c12.19 module, kept verbatim as a fixture (digest 0c4494ce…).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as CG from '../coordinateGeometry';
import * as OLD from './fixtures/legacyCoordinateGeometryC1219';
import { ExactRationalError, exactFromDecimalString } from '../exactRational';
import { allAuthoredSections } from '../authoredSections';

const ROOT = path.resolve(__dirname, '../../..');
const MAX = Number.MAX_SAFE_INTEGER;
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const red = (n: bigint, d: bigint) => { if (d < 0n) { n = -n; d = -d; } const k = g(n, d) || 1n; return { n: n / k, d: d / k }; };
const same = (r: { num: number; den: number }, o: { n: bigint; d: bigint }) => BigInt(r.num) === o.n && BigInt(r.den) === o.d;
const errCode = (f: () => unknown) => { try { f(); return 'NO_ERROR'; } catch (e) { return (e as { code?: string }).code ?? `Error:${(e as Error).message}`; } };
const J = (v: unknown) => JSON.stringify(v); // −0 and 0 serialize alike, as in stored content
function mulberry32(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

describe('c12.20 · K — coordinateGeometry compatibility gate', () => {
  it('K1 · the legacy fixture is the c12.19 module byte for byte', () => {
    expect(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'fixtures/legacyCoordinateGeometryC1219.ts'))).digest('hex'))
      .toBe('0c4494ce636e7bb78733ccafe723d02c6bb03ca40b2acdc6022f21ed5535354b');
  });

  it('K2 · construction contract: exact for safe integers, legacy for decimals, same zero-denominator error', () => {
    expect(CG.rational(6, -4)).toEqual({ num: -3, den: 2 });
    expect(CG.rational(0, -5)).toEqual({ num: 0, den: 1 });
    expect(Object.is(CG.rational(0, -5).num, -0)).toBe(false); // equivalent normalization (old: −0)
    expect(J(CG.rational(0, -5))).toBe(J(OLD.rational(0, -5)));
    expect(() => CG.rational(1, 0)).toThrow('rational with zero denominator');
    // decimals are NOT reinterpreted: byte-identical legacy results (approximate path)
    for (const [n, d] of [[0.1, 1], [0.1, 0.3], [8.12, 1], [2.6, 1], [-1.25, 3], [5, 0.5]] as const) expect(CG.rational(n, d)).toEqual(OLD.rational(n, d));
    // integer-valued but unsafe: also the legacy (approximate) path, never a rounded "exact" value
    expect(J(CG.rational(2 ** 60, 3))).toBe(J(OLD.rational(2 ** 60, 3)));
    // the explicit exact decimal conversion
    expect(exactFromDecimalString('0.1')).toEqual({ num: 1, den: 10 });
    expect(exactFromDecimalString('−2.75')).toEqual({ num: -11, den: 4 });
    expect(exactFromDecimalString('007.50')).toEqual({ num: 15, den: 2 });
    for (const bad of ['1e5', '1,000', ' 1', '.5', '1.', 'abc', '']) expect(errCode(() => exactFromDecimalString(bad)), bad).toBe('MALFORMED_RATIONAL');
    expect(errCode(() => exactFromDecimalString(0.1 as unknown as string))).toBe('MALFORMED_RATIONAL');
  });

  it('K3 · defect corrected: Number cross-multiplication and rounded intermediates (legacy wrong, live exact)', () => {
    const P = 2 ** 30;
    const x = { num: P + 3, den: P }, y = { num: P + 4, den: P + 1 };
    expect(OLD.ratEq(x, y)).toBe(true); // legacy: wrong
    expect(CG.ratEq(x, y)).toBe(false); // (2^30+3)(2^30+1) − (2^30+4)·2^30 = 3
    // squared distance between points with large coordinates: the oracle decides
    const A = CG.ratPt('A', { num: P + 1, den: P }, { num: 0, den: 1 }), B = CG.ratPt('B', { num: P + 3, den: P + 1 }, { num: 0, den: 1 });
    const dxo = red(BigInt(P + 3) * BigInt(P) - BigInt(P + 1) * BigInt(P + 1), BigInt(P + 1) * BigInt(P));
    const want = red(dxo.n * dxo.n, dxo.d * dxo.d);
    const live = (() => { try { return CG.distanceSquared(A, B); } catch (e) { return e as Error; } })();
    if (live instanceof Error) expect((live as CG.CoordinateArithmeticError).code).toBe('OUT_OF_SAFE_RANGE');
    else expect(same(live, want)).toBe(true);
    const old = OLD.distanceSquared(A, B);
    expect(same(old, want)).toBe(false); // legacy: rounded
  });

  it('K4 · generated safe-integer inputs: equal to the BigInt oracle, or refused — never a wrong value', () => {
    const r = mulberry32(128);
    const int = (k: number) => Math.floor(r() * 2 * k) - k;
    let ok = 0, refused = 0;
    for (let i = 0; i < 4000; i += 1) {
      const k = [12, 100, 2 ** 20, 2 ** 45][i % 4]; // lesson-scale through near-limit
      const a = CG.ratPt('A', CG.rational(int(k), 1 + Math.abs(int(k))), CG.rational(int(k), 1 + Math.abs(int(k))));
      const b = CG.ratPt('B', CG.rational(int(k), 1 + Math.abs(int(k))), CG.rational(int(k), 1 + Math.abs(int(k))));
      const big = (q: { num: number; den: number }) => [BigInt(q.num), BigInt(q.den)] as const;
      const [axn, axd] = big(a.x), [ayn, ayd] = big(a.y), [bxn, bxd] = big(b.x), [byn, byd] = big(b.y);
      const dX = red(bxn * axd - axn * bxd, bxd * axd), dY = red(byn * ayd - ayn * byd, byd * ayd);
      const d2 = red(dX.n * dX.n * dY.d * dY.d + dY.n * dY.n * dX.d * dX.d, dX.d * dX.d * dY.d * dY.d);
      try {
        expect(same(CG.distanceSquared(a, b), d2)).toBe(true);
        const m = CG.midpoint(a, b);
        expect(same(m.x, red(axn * bxd + bxn * axd, 2n * axd * bxd))).toBe(true);
        ok += 1;
      } catch (e) {
        if (!(e instanceof CG.CoordinateArithmeticError) || e.code !== 'OUT_OF_SAFE_RANGE') throw e;
        refused += 1;
      }
      // equality: always exact for safe integers (never throws)
      expect(CG.ratEq(a.x, b.x)).toBe(axn * bxd === bxn * axd);
    }
    console.log(`K4 ok=${ok} refused=${refused}`);
    expect(ok).toBeGreaterThan(1000); // the small buckets are always representable
    expect(refused).toBeGreaterThan(100); // the large buckets exercise the refusal path
  });

  it('K5 · lesson-scale historical inputs: every exported calculation equals the c12.19 result', () => {
    const r = mulberry32(2026);
    const n = (k = 20) => Math.floor(r() * 2 * k) - k;
    let checked = 0;
    for (let i = 0; i < 2500; i += 1) {
      const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((id) => CG.pt(id, n(), n()));
      const [oa, ob, oc, od] = [a, b, c, d].map((p) => OLD.pt(p.id, p.x.num, p.y.num));
      expect(J(CG.distanceSquared(a, b))).toBe(J(OLD.distanceSquared(oa, ob)));
      expect(J(CG.distance(a, b))).toBe(J(OLD.distance(oa, ob)));
      expect(CG.formatRadical(CG.distance(a, b))).toBe(OLD.formatRadical(OLD.distance(oa, ob)));
      const m1 = 1 + Math.floor(r() * 5), m2 = 1 + Math.floor(r() * 5);
      const s = CG.sectionPoint(a, b, m1, m2), os = OLD.sectionPoint(oa, ob, m1, m2);
      expect(J(s)).toBe(J(os));
      expect(CG.formatPoint(s)).toBe(OLD.formatPoint(os));
      expect(J(CG.ratioOf(a, b, s))).toBe(J(OLD.ratioOf(oa, ob, os)));
      expect(CG.isInternalPoint(a, b, s)).toBe(OLD.isInternalPoint(oa, ob, os));
      expect(CG.isInternalPoint(a, b, c)).toBe(OLD.isInternalPoint(oa, ob, oc));
      expect(J(CG.ratioOf(a, b, c))).toBe(J(OLD.ratioOf(oa, ob, oc)));
      expect(CG.classifyQuadrilateral(a, b, c, d)).toBe(OLD.classifyQuadrilateral(oa, ob, oc, od));
      expect(CG.isEquidistant(c, a, b)).toBe(OLD.isEquidistant(oc, oa, ob));
      expect(J(CG.collinearByDistance(a, b, c))).toBe(J(OLD.collinearByDistance(oa, ob, oc)));
      expect(CG.validateSection(a, b, s, m1, m2)).toEqual(OLD.validateSection(oa, ob, os, m1, m2));
      checked += 1;
    }
    expect(checked).toBe(2500);
  });

  it('K6 · every authored section in every grade has its pre-migration digest (no frozen content changed)', () => {
    const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_20-arith/AUTHORED_SECTION_DIGESTS_pre_migration.json'), 'utf8'));
    const stable = (v: unknown): unknown => Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])])) : v;
    const now = Object.fromEntries(allAuthoredSections().map((a) => [a.contentArtifactId, crypto.createHash('sha256').update(JSON.stringify(stable(a))).digest('hex')]));
    expect(pinned.sections).toBe(272);
    for (const [id, dg] of Object.entries(pinned.digests as Record<string, string>)) expect(now[id], id).toBe(dg);
  });

  it('K7 · the Class 10 inconsistent-ratio case is decided exactly (no rounding, no exception)', () => {
    const p = CG.pt('P', 13 / 5 * 5 / 5, 99); // a float coordinate, stored as its exact binary value
    expect(p.x).toEqual({ num: 5854679515581645, den: 2251799813685248 });
    expect(CG.ratioOf(CG.pt('A', 1, 3), CG.pt('B', 5, 7), p)).toBeNull();
    expect(CG.isInternalPoint(CG.pt('A', 1, 3), CG.pt('B', 5, 7), p)).toBe(false);
    expect(errCode(() => CG.rational(MAX, 1))).toBe('NO_ERROR');
    expect(ExactRationalError).toBeDefined();
  });
});
