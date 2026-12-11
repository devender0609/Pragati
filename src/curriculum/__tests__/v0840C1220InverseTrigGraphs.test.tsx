// v0.84.0-c12.20 checkpoint 128: ITF-03, graphs of the inverse trigonometric functions (NCERT Fig 2.1–2.6).
// The graph contract (brief §18–§22) is checked on the data, on negative controls that break it, and on the
// rendered SVG: no undefined points, no line across a gap, asymptotes not part of the function, and the
// reflection (x, y) → (y, x) on equal axes.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CLASS12_INVERSE_TRIG_SECTIONS, C12_ITF_SAFEGUARDS, ITF03_FIGURE_MAP, ITF03_GRAPHS, ITF03_ID } from '../class12InverseTrigSections';
import { type InverseTrigGraphSpec, INVERSE_NAMES, approximateForward, buildInverseTrigGraph, validateInverseTrigGraph } from '../inverseTrig';
import { type VisualSpec, validateVisual } from '../visualSpecification';
import { contractProblems, declaredFamilies } from '../representationContract';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { LearnSectionView } from '../../features/learn/LearnSectionView';
import { learnContentFor } from '../../features/learn/learnSectionContent';
import { artifactText } from './helpers/class12PilotLedger';

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ROOT = path.resolve(__dirname, '../../..');
const rd = (f: string): J => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source', f), 'utf8'));
const withPreview = <T,>(on: boolean, f: () => T): T => { __setAuthoredLearnPreviewForTests(on); try { return f(); } finally { __setAuthoredLearnPreviewForTests(null); } };
const itf03 = () => CLASS12_INVERSE_TRIG_SECTIONS.find((s) => s.contentArtifactId === ITF03_ID)!;
const PI = Math.PI;

describe('c12.20 · G — ITF-03 graphs (brief §18–§22)', () => {
  it('G1 · Fig 2.1–2.6 each map to one verified equivalent in the lesson, and every graph validates', () => {
    const inv = rd('CLASS12_VISUAL_INVENTORY.json');
    const figs = (inv.figures as J[]).filter((f) => f.file === 'lemh102.pdf').map((f) => f.figure);
    expect(figs).toEqual(['Fig 2.1', 'Fig 2.2', 'Fig 2.3', 'Fig 2.4', 'Fig 2.5', 'Fig 2.6']);
    expect(ITF03_FIGURE_MAP.map((m) => [m.figure, m.fn])).toEqual([
      ['Fig 2.1', 'sin'], ['Fig 2.2', 'cos'], ['Fig 2.3', 'cosec'], ['Fig 2.4', 'sec'], ['Fig 2.5', 'tan'], ['Fig 2.6', 'cot']]);
    const vis = itf03().visuals as unknown as J[];
    expect(vis.map((v) => v.id)).toEqual(ITF03_FIGURE_MAP.map((m) => m.visualId));
    for (const v of vis) expect(validateVisual(v as VisualSpec), v.id).toEqual([]);
    expect(contractProblems(itf03())).toEqual([]);
    expect(declaredFamilies(itf03())).toEqual(['graph:inverse-trig']);
    // every REQUIRED_REPRESENTATION of the unit points at its figure's graph
    for (const m of ITF03_FIGURE_MAP) expect(C12_ITF_SAFEGUARDS.find((s) => s.type === 'REQUIRED_REPRESENTATION' && s.ref === m.figure)!.evidence).toBe(m.visualId);
  });

  it('G2 · the data contract: finite points on their curves, restricted points in the branch, inverse points reflect back', () => {
    for (const f of INVERSE_NAMES) {
      const g = ITF03_GRAPHS[f];
      const pts = [...g.restricted, ...g.inverse, ...g.context].flat();
      expect(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)), f).toBe(true);
      // independent reflection check (not the validator): each inverse point (x, y) gives f(y) = x
      for (const p of g.inverse.flat()) expect(Math.abs((approximateForward(f, p.y) as number) - p.x), `${f} (${p.x}, ${p.y})`).toBeLessThan(1e-6 * Math.max(1, Math.abs(p.x)));
      // one window for both axes: equal scaling
      expect(g.window.max - g.window.min).toBeGreaterThan(3);
    }
    // the pieces: two for sec⁻¹ and cosec⁻¹ (disconnected domain), one for the others
    expect(INVERSE_NAMES.map((f) => [f, ITF03_GRAPHS[f].inverse.length, ITF03_GRAPHS[f].restricted.length])).toEqual([
      ['sin', 1, 1], ['cos', 1, 1], ['tan', 1, 1], ['cot', 1, 1], ['sec', 2, 2], ['cosec', 2, 2]]);
    // the asymptotes, mirrored: tan x = ±π/2 → y = ±π/2; cot x = 0, π; sec x = π/2; cosec x = 0
    const asy = (f: string) => ITF03_GRAPHS[f as 'sin'].asymptotes.map((a) => `${a.orientation[0]}${(a.at / PI).toFixed(2)}`).sort();
    expect(asy('tan')).toEqual(['h-0.50', 'h0.50', 'v-0.50', 'v0.50']);
    expect(asy('cot')).toEqual(['h0.00', 'h1.00', 'v0.00', 'v1.00']);
    expect(asy('sec')).toEqual(['h0.50', 'v0.50']);
    expect(asy('cosec')).toEqual(['h0.00', 'v0.00']);
    expect(asy('sin')).toEqual([]); expect(asy('cos')).toEqual([]);
    // closed endpoints (inverse side): sin⁻¹ (±1, ±π/2), cos⁻¹ (1, 0) and (−1, π), sec⁻¹ (1, 0) and (−1, π), cosec⁻¹ (1, π/2) and (−1, −π/2)
    const ends = (f: string) => ITF03_GRAPHS[f as 'sin'].endpoints.filter((e) => e.on === 'inverse').map((e) => `${e.x.toFixed(0)},${(e.y / PI).toFixed(2)}`).sort();
    expect(ends('sin')).toEqual(['-1,-0.50', '1,0.50']);
    expect(ends('cos')).toEqual(['-1,1.00', '1,0.00']);
    expect(ends('sec')).toEqual(['-1,1.00', '1,0.00']);
    expect(ends('cosec')).toEqual(['-1,-0.50', '1,0.50']);
    expect(ends('tan')).toEqual([]); expect(ends('cot')).toEqual([]);
  });

  it('G3 · negative controls: each broken contract is refused', () => {
    const g = buildInverseTrigGraph('neg', 'sec');
    const bad = (patch: Partial<InverseTrigGraphSpec>) => validateInverseTrigGraph({ ...g, ...patch });
    // an undefined point
    expect(bad({ inverse: [[...g.inverse[0], { x: 0.5, y: Number.NaN }]] }).join(' ')).toMatch(/not finite/);
    // a line across the gap (−1, 1): join the two inverse pieces
    expect(bad({ inverse: [[...g.inverse[0], ...g.inverse[1]]] }).join(' ')).toMatch(/crosses a gap|joins distant points/);
    // a line across the asymptote x = π/2 of the restricted function
    expect(bad({ restricted: [[...g.restricted[0], ...g.restricted[1]]] }).join(' ')).toMatch(/crosses a gap|joins distant points/);
    // an asymptote where the function is defined
    expect(bad({ asymptotes: [...g.asymptotes, { orientation: 'vertical', at: 0, label: 'x = 0', of: 'restricted' }] }).join(' ')).toMatch(/not an asymptote/);
    // the reflection of the UNRESTRICTED graph: a point of y = sec x outside the branch, swapped
    const t = 4 * PI / 3, y = 1 / Math.cos(t); // sec(4π/3) = −2, but 4π/3 is not in [0, π]
    expect(bad({ inverse: [...g.inverse, [{ x: y, y: t }, { x: y - 0.01, y: t }]] }).length).toBeGreaterThan(0);
    // a restricted point outside the principal branch
    expect(bad({ restricted: [...g.restricted, [{ x: -0.5, y: 1 / Math.cos(-0.5) }, { x: -0.49, y: 1 / Math.cos(-0.49) }]] }).join(' ')).toMatch(/outside the principal branch/);
    // an inverse that is not the reflection (cot⁻¹ x sampled as tan⁻¹(1/x))
    const c = buildInverseTrigGraph('negcot', 'cot');
    const wrong = c.inverse.map((piece) => piece.filter((p) => p.x !== 0).map((p) => ({ x: p.x, y: Math.atan(1 / p.x) })));
    expect(validateInverseTrigGraph({ ...c, inverse: wrong }).join(' ')).toMatch(/not on y = cot⁻¹ x/);
    // an endpoint that is not on the branch
    expect(bad({ endpoints: [...g.endpoints, { x: PI / 2, y: 0, closed: true, on: 'restricted' }] }).join(' ')).toMatch(/not a closed endpoint/);
  });

  it('G4 · the renderer: six figures, every piece its own polyline, asymptotes as guides, filled endpoints, equal scale', () => {
    const a = itf03();
    const { container, unmount } = withPreview(true, () => render(<LearnSectionView content={learnContentFor(a)} visualsById={a.visualsById} />));
    fireEvent.click(screen.getAllByRole('button', { name: /See it/i })[0]);
    const figs = [...container.querySelectorAll('figure[data-visual-kind="inverse_trig_graph"]')];
    expect(figs.map((f) => f.getAttribute('data-figure-ref'))).toEqual(['Fig 2.1', 'Fig 2.2', 'Fig 2.3', 'Fig 2.4', 'Fig 2.5', 'Fig 2.6']);
    for (const [i, fig] of figs.entries()) {
      const g = ITF03_GRAPHS[ITF03_FIGURE_MAP[i].fn];
      const count = (s: string) => fig.querySelectorAll(`[data-series="${s}"]`).length;
      expect([count('restricted'), count('inverse'), count('context'), count('mirror'), count('asymptote')], g.fn)
        .toEqual([g.restricted.length, g.inverse.length, g.context.length, 1, g.asymptotes.length]);
      // asymptotes are <line> guides, never polylines of a curve
      for (const el of fig.querySelectorAll('[data-series="asymptote"]')) expect(el.tagName.toLowerCase()).toBe('line');
      expect(fig.querySelectorAll('[data-endpoint="closed"]').length).toBe(g.endpoints.length);
      // equal scaling: the viewBox is square and one scale serves both axes
      const svg = fig.querySelector('svg')!;
      const [, , vw, vh] = svg.getAttribute('viewBox')!.split(' ').map(Number);
      expect(vw).toBe(vh);
      const k = Number(svg.getAttribute('data-equal-scale'));
      // pixel-space reflection: every drawn restricted vertex, mirrored in y = x, lies on the drawn inverse
      const PAD = 28;
      const toData = (px: number, py: number) => ({ x: g.window.min + (px - PAD) / k, y: g.window.min + (vw - PAD - py) / k });
      const invPts = [...fig.querySelectorAll('[data-series="inverse"]')].flatMap((el) => el.getAttribute('points')!.split(' ').map((s) => s.split(',').map(Number)))
        .map(([px, py]) => toData(px, py));
      const resPts = [...fig.querySelectorAll('[data-series="restricted"]')].flatMap((el) => el.getAttribute('points')!.split(' ').map((s) => s.split(',').map(Number)))
        .map(([px, py]) => toData(px, py));
      let worst = 0;
      for (const p of resPts.filter((_, j) => j % 7 === 0)) {
        if (p.y < g.window.min + 0.05 || p.y > g.window.max - 0.05) continue;
        const d = Math.min(...invPts.map((q) => Math.hypot(q.x - p.y, q.y - p.x)));
        worst = Math.max(worst, d * k); // in pixels
      }
      expect(worst, `${g.fn} reflection off by ${worst.toFixed(2)} px`).toBeLessThan(3);
      // glyphs and labels
      expect(fig.textContent).toMatch(/⁻¹/); expect(fig.textContent).toMatch(/π/);
      expect(fig.querySelectorAll('[data-legend] li').length).toBeGreaterThanOrEqual(4);
      expect(fig.getAttribute('aria-label')!.length).toBeGreaterThan(150);
      expect(fig.getAttribute('aria-label')).not.toMatch(/\b(red|blue|green|colour|color)\b/i);
      // tick text is at least 15 user units (≥ 12 px once the 250-unit viewBox is drawn at 200 px or wider)
      for (const t of fig.querySelectorAll('[data-tick]')) expect(Number(t.getAttribute('font-size'))).toBeGreaterThanOrEqual(15);
    }
    unmount();
  });

  it('G5 · the lesson states and enforces "only the principal branch is drawn"; mandatory checks consumed', () => {
    const t = artifactText(itf03()) + itf03().teacher.teachingNotes.join(' ');
    expect(t).toContain('Only the principal branch is drawn for each inverse');
    expect(t).toContain('That curve is not the graph of a function');
    const dec = rd('CLASS12_DECOMPOSITION.json');
    const u = (dec.records as J[]).find((r) => r.unitId === 'C12-ITF-03')!;
    for (const c of u.authoringReadiness.mandatoryChecks as J[]) expect(C12_ITF_SAFEGUARDS.some((s) => s.unitId === 'C12-ITF-03' && s.type === c.type && s.ref === c.ref), `${c.type} ${c.ref}`).toBe(true);
    const led = rd('CLASS12_PILOT_ARTIFACT_LEDGER.json');
    expect((led.units as J[]).find((x) => x.unitId === 'C12-ITF-03')!.materiallyAuthored).toBe(true);
  });

  it('G6 · AI review corrections hold', () => {
    const t = artifactText(itf03());
    expect(t).not.toContain('from below and from above');
    expect(t).toContain('The right piece starts at the filled dot (1, 0) and rises towards the asymptote y = π/2');
    expect(t).toContain('on the graphs of this lesson the curve never reaches it');
  });
});
