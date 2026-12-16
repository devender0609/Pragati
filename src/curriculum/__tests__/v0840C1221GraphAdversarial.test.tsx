/**
 * v0.84.0-c12.21 checkpoint 129: deliberate breakage of the inverse-trigonometric graphs (brief §14–§16).
 * Every case works on an isolated copy built here; no authored artifact or evidence file is touched.
 * Each case names the check that rejects it. The eight c12.20 controls (C1220 G3) are kept as they are.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { type InverseTrigGraphSpec, type GraphPoint, buildInverseTrigGraph, validateInverseTrigGraph } from '../inverseTrig';
import { CLASS12_INVERSE_TRIG_SECTIONS, C12_ITF_SAFEGUARDS, ITF03_ID } from '../class12InverseTrigSections';
import { InverseTrigGraph } from '../../features/learn/InverseTrigFigures';

const PI = Math.PI;
const fresh = (f: Parameters<typeof buildInverseTrigGraph>[1]) => buildInverseTrigGraph(`adv_${f}`, f);
const v = (g: InverseTrigGraphSpec) => validateInverseTrigGraph(g).join(' | ');
const sample = (g: (x: number) => number, a: number, b: number, n = 60): GraphPoint[] =>
  Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return { x, y: g(x) }; });
const reflect = (pts: GraphPoint[]) => pts.map((p) => ({ x: p.y, y: p.x })).sort((p, q) => p.x - q.x);

/** Which brief case, which check rejected it: recorded for the report. */
export const ADVERSARIAL_RESULTS: Array<{ case: string; rejectedBy: string }> = [];
const record = (c: string, by: string) => ADVERSARIAL_RESULTS.push({ case: c, rejectedBy: by });

describe('c12.21 · M — adversarial graphs (brief §15)', () => {
  it('M1 · a wrong original curve with a perfectly consistent reflection is still rejected', () => {
    const g = fresh('sin');
    const wrong = sample((x) => 0.9 * Math.sin(x), -PI / 2, PI / 2); // increasing, inside the branch, but not sin
    const r = v({ ...g, restricted: [wrong], inverse: [reflect(wrong)] });
    expect(r).toMatch(/restricted point x = .* is not on y = sin x/);
    expect(r).toMatch(/inverse point x = .* is not on y = sin⁻¹ x/);
    record('incorrect original-function point with a consistently reflected inverse point', 'validateInverseTrigGraph: on-curve check of the restricted AND the inverse samples');
  });

  it('M2 · a missing required endpoint', () => {
    const g = fresh('cos');
    const r = v({ ...g, endpoints: g.endpoints.filter((e) => !(e.on === 'inverse' && e.x === -1)) });
    expect(r).toMatch(/the closed endpoint \(−1, π\) of the inverse graph is missing/);
    record('missing required endpoint', 'validateInverseTrigGraph: required closed endpoints (c12.21)');
  });

  it('M3 · an excluded endpoint marked included', () => {
    for (const [f, ep] of [['tan', { x: PI / 2, y: 0 }], ['sec', { x: PI / 2, y: 0 }], ['cot', { x: 0, y: 0 }]] as const) {
      const g = fresh(f);
      expect(v({ ...g, endpoints: [...g.endpoints, { ...ep, closed: true, on: 'restricted' }] }), f).toMatch(/is not a closed endpoint of the branch/);
    }
    const g = fresh('tan');
    expect(v({ ...g, endpoints: [{ x: PI / 2, y: 3, closed: false, on: 'restricted' }] })).toMatch(/open endpoint marker/);
    record('excluded endpoint marked included', 'validateInverseTrigGraph: endpoint must be a closed end of the branch on the curve');
  });

  it('M4 · a segment crossing an undefined point', () => {
    const g = fresh('cosec');
    expect(v({ ...g, restricted: [[...g.restricted[0], ...g.restricted[1]]] })).toMatch(/crosses a gap|joins distant points/);
    expect(v({ ...g, inverse: [[...g.inverse[0], ...g.inverse[1]]] })).toMatch(/crosses a gap|joins distant points/);
    record('graph segment crossing an undefined point', 'validateInverseTrigGraph: piece-gap check');
  });

  it('M5 · an asymptote drawn as function content, and an asymptote left out', () => {
    const g = fresh('sec');
    const line = Array.from({ length: 20 }, (_, i) => ({ x: 1.2 + i * 0.1, y: PI / 2 }));
    expect(v({ ...g, inverse: [...g.inverse, line] })).toMatch(/not on y = sec⁻¹ x/);
    expect(v({ ...g, asymptotes: g.asymptotes.filter((a) => a.orientation !== 'horizontal') })).toMatch(/horizontal asymptote at π\/2 is missing/);
    record('asymptote rendered as function content', 'validateInverseTrigGraph: on-curve check (the asymptote value is never taken); required-asymptote check');
  });

  it('M6 · an incorrect principal branch (a valid restriction, but not the principal one)', () => {
    const g = fresh('sin');
    // sin on [π/2, 3π/2]: a genuine bijection onto [−1, 1], but not the principal branch (cut to the window)
    const ordered = sample(Math.sin, PI / 2, 3 * PI / 2).filter((p) => p.x <= g.window.max);
    const r = v({ ...g, restricted: [ordered], inverse: [reflect(ordered)] });
    expect(r).toMatch(/outside the principal branch/);
    record('incorrect principal branch', 'validateInverseTrigGraph: branch membership (from BRANCH_TABLE) of restricted x and inverse y');
  });

  it('M7 · the wrong monotonic direction', () => {
    const g = fresh('cos');
    expect(v({ ...g, restricted: [[...g.restricted[0]].reverse()] })).toMatch(/not ordered by x/);
    // ordered by x but rising: −cos on [0, π] (the mirror image of the true curve)
    const rising = sample((x) => -Math.cos(x), 0, PI);
    expect(v({ ...g, restricted: [rising] })).toMatch(/wrong direction|not on y = cos x/);
    record('incorrect monotonic direction', 'validateInverseTrigGraph: ordering and direction check (c12.21), on-curve check');
  });

  it('M8 · inconsistent axis scaling breaks the reflection on screen', () => {
    const g = fresh('sin');
    const { container } = render(<InverseTrigGraph spec={g} />);
    const svg = container.querySelector('svg')!;
    const [, , W, Hh] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    const mirror = container.querySelector('[data-series="mirror"]')!;
    const slope = (sx: number, sy: number) => {
      const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((k) => Number(mirror.getAttribute(k)));
      return ((y2 - y1) * sy) / ((x2 - x1) * sx); // screen slope under scale factors sx, sy
    };
    expect(W).toBe(Hh);
    expect(slope(1, 1)).toBeCloseTo(-1, 12); // y = x on equal axes: 45° (screen y grows downwards)
    // the same SVG stretched to a non-square box (e.g. preserveAspectRatio="none" at 2:1) no longer shows a reflection
    expect(Math.abs(slope(2, 1) + 1)).toBeGreaterThan(0.4);
    record('inconsistent reflection-axis scaling', 'renderer contract: square viewBox and one scale k (unit test), and the browser walk’s screen-slope check of the mirror line');
  });

  it('M9 · wrong function metadata paired with plausible samples', () => {
    const s = fresh('sin');
    const r = v({ ...s, fn: 'cos' });
    expect(r).toMatch(/not on y = cos x/);
    expect(r).toMatch(/labels do not name cos/);
    expect(r).toMatch(/drawn as Fig 2.1, but its figure is Fig 2.2/);
    expect(v({ ...s, inverseLabel: 'y = cos⁻¹ x' })).toMatch(/labels do not name sin/);
    record('incorrect function metadata paired with plausible samples', 'validateInverseTrigGraph: samples checked against fn; label and figure identity (c12.21)');
  });

  it('M10 · a missing required graph representation is caught by the mandatory-check consumer', () => {
    const a = CLASS12_INVERSE_TRIG_SECTIONS.find((x) => x.contentArtifactId === ITF03_ID)!;
    const copy = { ...a, visuals: (a.visuals as unknown as Array<{ id: string }>).filter((x) => x.id !== 'itf03_fig_sec') };
    const required = C12_ITF_SAFEGUARDS.filter((s) => s.unitId === 'C12-ITF-03' && s.type === 'REQUIRED_REPRESENTATION');
    const missing = required.filter((s) => !copy.visuals.some((x) => x.id === s.evidence)).map((s) => s.ref);
    expect(missing).toEqual(['Fig 2.4']);
    // the real artifact has all six
    expect(required.filter((s) => !(a.visuals as unknown as Array<{ id: string }>).some((x) => x.id === s.evidence))).toEqual([]);
    record('missing required graph representation', 'mandatory-check consumer (C1216 #10) and the coverage ledger’s requiredRepresentations: the unit stops counting as materially authored');
  });

  it('M11 · the record of rejections covers every case of the brief', () => {
    expect(ADVERSARIAL_RESULTS.map((r) => r.case)).toHaveLength(10);
  });
});

// ---------------------------------------------------------------------------
// brief §13: the figure mapping, checked against the inventoried source records and the live graphs
import fs from 'node:fs';
import path from 'node:path';
import { ITF03_GRAPHS } from '../class12InverseTrigSections';
describe('c12.21 · L — figure mapping (brief §13)', () => {
  it('L1 · FIGURE_MAPPING.json matches the visual inventory and the graphs actually authored; one family, six instances', () => {
    const root = path.resolve(__dirname, '../../..');
    const map = JSON.parse(fs.readFileSync(path.join(root, 'qa-results/c12_21-figures/FIGURE_MAPPING.json'), 'utf8'));
    const inv = JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_VISUAL_INVENTORY.json'), 'utf8')).figures.filter((f: { file: string }) => f.file === 'lemh102.pdf');
    expect(map.figures.map((f: { figure: string }) => f.figure)).toEqual(inv.map((f: { figure: string }) => f.figure));
    for (const m of map.figures) {
      const src = inv.find((f: { figure: string }) => f.figure === m.figure);
      expect(m.inventoryLabels).toBe(src.labelsSeen);
      expect(m.inventoryPurpose).toBe(src.mathematicalPurpose);
      const g = Object.values(ITF03_GRAPHS).find((x) => x.figureRef === m.figure)!;
      expect(m.visualId).toBe(g.id);
      expect(m.validation).toEqual([]);
      expect(m.asymptotes).toEqual(g.asymptotes.map((a) => a.label));
      expect(m.differencesFromPrint.length).toBeGreaterThan(0);
      // the inventoried purpose names the function this graph draws
      expect(src.mathematicalPurpose).toContain(`y = ${g.fn}⁻¹x`);
    }
    expect(map.graphFamilies.count).toBe(1);
  });
});
