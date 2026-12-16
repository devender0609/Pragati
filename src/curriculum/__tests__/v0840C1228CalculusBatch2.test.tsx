// v0.84.0-c12.28 checkpoint 136 — CALCULUS BATCH 2 (C12-CTY-04, C12-CTY-09): scope, the claim-level verification
// ledger, graphs checked against their functions and parametrizations (with negative controls and the layer that
// catches each), the AI instructional review (NOT human review), and prior-artifact integrity.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, fireEvent, screen } from '@testing-library/react';
import { LearnSectionView } from '../../features/learn/LearnSectionView';
import { learnContentFor } from '../../features/learn/learnSectionContent';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import * as B from '../class12CalculusBatch2Sections';
import * as S from '../class12ContinuitySections';
import { type ParametricCurveSpec, parametricCurve, verifyParametricCurve, validateParametricCurve } from '../parametricFigures';
import { verifyContinuityGraph, validateContinuityGraph } from '../continuityFigures';
import { VERIFICATION_CATEGORIES } from '../derivativeChecker';
import { validateVisual, type VisualSpec } from '../visualSpecification';
import { fn, num, add, div, pow, v } from '../calculusExpression';
import { exact } from '../exactRational';
import { ParametricCurveFigure } from '../../features/learn/ParametricCurveFigure';
import { ContinuityGraphFigure } from '../../features/learn/ContinuityGraphFigure';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import { artifactText, contentDigest, ROOT } from './helpers/class12PilotLedger';
import { ANALYTICAL_CLAIMS_C1228 } from './helpers/class12CalculusClaimsC1228';

type J = Record<string, any>;
const ARTS = B.CLASS12_CALCULUS_BATCH2_SECTIONS;
const [A04, A09] = ARTS;
const R = (n: number, d = 1) => exact(n, d);
const t = v('t');
const fullText = (a: (typeof ARTS)[number]) => (artifactText(a) + ' ' + JSON.stringify(a.masteryCheck ?? []) + ' ' + a.teacher.teachingNotes.join(' ')).replace(/ /g, ' ');
const itemsOf = (a: (typeof ARTS)[number]) => [
  ...a.explanation.map((_, i) => `expl.${i}`), ...a.workedExamples.map((w) => w.id), ...a.guidedPractice.map((g) => (g as J).id),
  ...a.independentPractice.map((g) => (g as J).id), ...a.reasoningApplication.map((g) => (g as J).id), ...(a.masteryCheck ?? []).map((m) => m.id)];

describe('c12.28 · L — scope and structure (brief §1, §7, §8, §13)', () => {
  it('L1 · exactly two new artifacts, for CTY-04 and CTY-09 only; drafts; nothing taught for CTY-05..08 or CTY-10', () => {
    expect(ARTS.map((a) => a.canonicalUnitIds)).toEqual([['C12-CTY-04'], ['C12-CTY-09']]);
    for (const a of ARTS) expect(a.reviewStatus).toBe('authored_draft');
    expect(CLASS12_AUTHORED_SECTIONS.flatMap((a) => a.canonicalUnitIds ?? []).filter((u) => /^C12-CTY-(0[5-8]|10)$/.test(u))).toEqual([]);
    for (const a of ARTS) expect(fullText(a)).not.toMatch(/implicit(ly)? differentiat(e|ing|ion) (gives|of)|logarithmic differentiation (gives|of)|second derivative (is|of)|d²y\/dx²/i);
    // CTY-09 depends on CTY-04, never on an unauthorized unit
    expect(A09.sequence.prerequisiteSectionIds).toContain(B.CTY04_ID);
    const order = CLASS12_AUTHORED_SECTIONS.map((a) => a.contentArtifactId);
    expect(order.indexOf(B.CTY04_ID)).toBe(order.indexOf(S.CTY03_ID) + 1);
    expect(order.indexOf(B.CTY09_ID)).toBe(order.indexOf(B.CTY04_ID) + 1);
  });
  it('L2 · every objective cites real explanations, worked examples and checks (mastery items included), and covers the unit\'s CBSE requirements', () => {
    const need: Record<string, string[]> = { 'C12-CTY-04': ['III.1#03.a', 'III.1#03.b'], 'C12-CTY-09': ['III.1#09.a'] };
    for (const a of ARTS) {
      const ids = new Set(itemsOf(a));
      const objs = (a.objectivesTaught ?? []) as J[];
      for (const o of objs) {
        for (const i of o.explanationIdx) expect(ids.has(`expl.${i}`), `${a.contentArtifactId} expl.${i}`).toBe(true);
        for (const w of o.workedExampleIds) expect(ids.has(w), w).toBe(true);
        for (const c of o.checkIds) expect(ids.has(c), c).toBe(true);
      }
      expect([...new Set(objs.flatMap((o) => o.requirements))].sort()).toEqual(need[a.canonicalUnitIds![0]]);
      expect((a.masteryCheck ?? []).length).toBeGreaterThanOrEqual(4);
      for (const m of a.masteryCheck ?? []) expect(objs.some((o) => o.checkIds.includes(m.id)), m.id).toBe(true);
    }
  });
  it('L3 · conceptual applicability and error-identification questions are present, not only computations', () => {
    expect(fullText(A04)).toMatch(/Does the chain rule apply/); expect(fullText(A04)).toMatch(/A student writes/);
    expect(fullText(A09)).toMatch(/True or false/); expect(fullText(A09)).toMatch(/A student writes/);
    expect(fullText(A09)).toContain('the formula is unavailable');
  });
  it('L4 · no internal representation reaches a learner; the Class 11 formative examples are not repeated', () => {
    for (const a of ARTS) {
      const s = JSON.stringify({ ...a, source: null });
      expect(s, a.contentArtifactId).not.toMatch(/"op":|"num":|"den":|BigInt|\[object |NaN|UNSUPPORTED_FORM|REPRESENTATION_LIMIT|NOT_IN_DOMAIN|GRAPH_DIFFERENTIABLE|X_TURNS_BACK|VERTICAL_CUSP|EXACT_ALGEBRAIC|undefined/);
    }
    const t4 = artifactText(A04);
    for (const fo11 of ['(x² + 1)³ ×', '(3x + 2)⁵', 'sin(x²)']) expect(t4).not.toContain(fo11);
  });
});

describe('c12.28 · M — the mastery check reaches the student (brief §7.15, §8.10, §14)', () => {
  it('L5 · rendered in "Think deeper": every item, each revealing its answer with its reasoning; a lesson without one shows none', () => {
    __setAuthoredLearnPreviewForTests(true);
    for (const a of ARTS) {
      const { container, unmount } = render(<LearnSectionView content={learnContentFor(a)} visualsById={a.visualsById} />);
      fireEvent.click(screen.getAllByRole('button', { name: /Think deeper/i })[0]);
      const sec = container.querySelector('[data-mastery-check]');
      expect(sec, a.contentArtifactId).not.toBeNull();
      expect(sec!.querySelectorAll('[data-mastery-item]')).toHaveLength(a.masteryCheck!.length);
      for (const b of sec!.querySelectorAll('[data-feedback-toggle]')) fireEvent.click(b);
      const shown = [...sec!.querySelectorAll('[data-feedback]')];
      expect(shown).toHaveLength(a.masteryCheck!.length);
      for (const s of shown) expect(s.textContent).toMatch(/Why:/);
      unmount();
    }
    const { container, unmount } = render(<LearnSectionView content={learnContentFor(S.CLASS12_CONTINUITY_SECTIONS[2])} visualsById={S.CLASS12_CONTINUITY_SECTIONS[2].visualsById} />);
    fireEvent.click(screen.getAllByRole('button', { name: /Think deeper/i })[0]);
    expect(container.querySelector('[data-mastery-check]')).toBeNull();
    unmount();
    __setAuthoredLearnPreviewForTests(false);
  });
});

describe('c12.28 · V — claim-level mathematical verification (brief §9)', () => {
  const model = [...B.CTY04_MODEL_CLAIMS.map((c) => ({ ...c, artifact: 'CTY-04' })), ...B.CTY09_MODEL_CLAIMS.map((c) => ({ ...c, artifact: 'CTY-09' }))];
  const ledgerEntries = () => [
    ...model.map((c) => { const r = c.run(); return { id: c.id, artifact: c.artifact, items: c.item.split(','), statement: c.statement, method: 'EXACT_MODEL', expected: c.expected, outcome: r.category, detail: r.detail,
      // the category of the LESSON'S statement: an identity (or a failed identity, or an exact domain over-claim) is an exact
      // algebraic verification; a refutation found only at a point, a chain-rule decision at a point and a parametric point
      // analysis are pointwise
      category: r.category === 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED' || r.category === 'PARTIALLY_VERIFIED' ? 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED'
        : r.category === 'REFUTED' && JSON.stringify(r.detail).includes('"IDENTITY_FAILS"') ? 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED' : 'EXACT_MODEL_POINTWISE_VERIFIED',
      note: r.category === 'REFUTED' ? 'the lesson says this (student\'s or over-broad) statement is wrong; the checker refutes it exactly, which verifies the lesson\'s claim' : r.category === 'PARTIALLY_VERIFIED' ? 'the lesson says this unqualified formula over-claims (it omits an exclusion); the checker\'s PARTIALLY_VERIFIED with CLAIM_DEFINED_ON_MORE verifies that' : null }; }),
    ...ANALYTICAL_CLAIMS_C1228.map((c) => ({ id: c.id, artifact: c.artifact, items: c.items, statement: c.statement, method: 'AI_ANALYTICAL', category: 'AI_ANALYTICAL_DERIVATION_VERIFIED',
      assumptions: c.assumptions, domain: c.domain, derivation: c.derivation, verifiedBy: 'AI (Claude), analytical derivation written independently of the lesson text', humanReview: 'NONE' })),
  ];
  it('V1 · every model claim re-runs with the outcome the lesson states; no authored claim is UNRESOLVED', () => {
    for (const c of model) expect(c.run().category, c.id).toBe(c.expected);
    const L = ledgerEntries();
    expect(L.some((e) => e.category === 'UNRESOLVED')).toBe(false);
    expect(new Set(L.map((e) => e.id)).size).toBe(L.length);
  });
  it('V2 · every explanation, worked example, practice item and mastery item of both lessons has at least one verification entry', () => {
    const L = ledgerEntries();
    for (const [a, tag] of [[A04, 'CTY-04'], [A09, 'CTY-09']] as const) {
      const covered = new Set(L.filter((e) => e.artifact === tag).flatMap((e) => e.items));
      const missing = itemsOf(a).filter((i) => !covered.has(i));
      expect(missing, tag).toEqual([]);
    }
  });
  it('V3 · every analytical result appears in its lesson; the analytical entries name their assumptions and domain and are never called human review', () => {
    for (const c of ANALYTICAL_CLAIMS_C1228) {
      expect(fullText(c.artifact === 'CTY-04' ? A04 : A09), c.id).toContain(c.result);
      expect(c.derivation.length, c.id).toBeGreaterThan(0); expect(c.domain.length).toBeGreaterThan(0);
    }
    for (const k of ['EXACT_MODEL_POINTWISE_VERIFIED', 'EXACT_ALGEBRAIC_IDENTITY_VERIFIED', 'AI_ANALYTICAL_DERIVATION_VERIFIED', 'PARTIALLY_VERIFIED', 'UNSUPPORTED_BY_MODEL', 'UNRESOLVED'])
      expect(k in VERIFICATION_CATEGORIES).toBe(true);
  });
  it('V4 · the claim ledger is emitted (regenerate) and matches this run', () => {
    const L = ledgerEntries();
    const count = (k: string) => L.filter((e) => e.category === k).length;
    const ledger = { checkpoint: '136', generatedBy: 'v0840C1228CalculusBatch2 V4', humanReview: 'NONE — every analytical entry is AI analytical verification',
      categories: VERIFICATION_CATEGORIES,
      method: { EXACT_MODEL: 'derivativeChecker (Option A) on the very expressions the lesson quotes; the lesson module throws at load if a claim does not have the expected outcome', AI_ANALYTICAL: 'helpers/class12CalculusClaimsC1228.ts' },
      counts: { total: L.length, EXACT_ALGEBRAIC_IDENTITY_VERIFIED: count('EXACT_ALGEBRAIC_IDENTITY_VERIFIED'), EXACT_MODEL_POINTWISE_VERIFIED: count('EXACT_MODEL_POINTWISE_VERIFIED'),
        AI_ANALYTICAL_DERIVATION_VERIFIED: count('AI_ANALYTICAL_DERIVATION_VERIFIED'), PARTIALLY_VERIFIED: count('PARTIALLY_VERIFIED'), UNSUPPORTED_BY_MODEL: count('UNSUPPORTED_BY_MODEL'), UNRESOLVED: count('UNRESOLVED') },
      entries: L };
    const rel = 'class12-source/CLASS12_CALCULUS_CLAIM_LEDGER.c12_28.json'; const text = `${JSON.stringify(ledger, null, 1)}\n`;
    if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, rel), text);
    expect(fs.readFileSync(path.join(ROOT, rel), 'utf8')).toBe(text);
  });
});

// ------------------------------------------------------------------------------------------------ graphs
/** Independent check of the RENDERED parametric figure against its spec. */
export function renderedParametricAgrees(container: HTMLElement, g: ParametricCurveSpec): string[] {
  const out: string[] = [];
  const fig = container.querySelector('figure[data-visual-kind="parametric_curve"]'); if (!fig) return ['no figure'];
  const [xMin, , , yMax, unit] = (fig.getAttribute('data-scale') ?? '').split(',').map(Number);
  const sx = (x: number) => (x - xMin) * unit, sy = (y: number) => (yMax - y) * unit;
  const lines = [...container.querySelectorAll('polyline')];
  if (lines.length !== g.branches.length) out.push(`${lines.length} polylines for ${g.branches.length} branches`);
  lines.forEach((l, i) => { const b = g.branches[i]; if (b && l.getAttribute('points') !== b.points.map(([x, y]) => `${sx(x).toFixed(2)},${sy(y).toFixed(2)}`).join(' ')) out.push(`polyline ${i} does not follow branch ${i}`); });
  const circles = [...container.querySelectorAll('circle[data-point]')];
  if (circles.length !== g.markers.length) out.push('markers missing');
  circles.forEach((c, i) => { const m = g.markers[i]; if (!m) return;
    if (Math.abs(Number(c.getAttribute('cx')) - sx(m.x)) > 1e-9 || Math.abs(Number(c.getAttribute('cy')) - sy(m.y)) > 1e-9) out.push(`marker ${m.label} drawn at the wrong place`); });
  const labels = [...container.querySelectorAll('[data-marker-label]')].map((e) => e.textContent);
  if (JSON.stringify(labels) !== JSON.stringify(g.markers.map((m) => m.label))) out.push('marker labels differ from the spec');
  const tg = [...container.querySelectorAll('[data-tangent]')];
  if (tg.length !== g.tangents.length) out.push(`${tg.length} tangents drawn for ${g.tangents.length} established`);
  tg.forEach((e, i) => { const s = g.tangents[i]; if (!s) return;
    if (e.getAttribute('data-tangent-kind') !== s.kind || (e.getAttribute('data-slope') ?? '') !== (s.slopeText ?? '')) out.push(`tangent at t = ${s.tText} drawn differently`);
    if ((e.querySelector('[data-tangent-label]')?.textContent ?? '') !== s.label) out.push(`tangent label at t = ${s.tText} differs`);
    const l = e.querySelector('line')!; const x1 = Number(l.getAttribute('x1')), y1 = Number(l.getAttribute('y1')), x2 = Number(l.getAttribute('x2')), y2 = Number(l.getAttribute('y2'));
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (Math.abs(mx - sx(s.x)) > 1e-6 || Math.abs(my - sy(s.y)) > 1e-6) out.push(`tangent at t = ${s.tText} is not centred on its point`);
    if (s.kind === 'SLOPE' && Math.abs(((y1 - y2) / (x2 - x1)) - (s.slope ?? 0)) > 1e-9) out.push(`tangent at t = ${s.tText} drawn with the wrong slope`);
    if (s.kind === 'VERTICAL' && Math.abs(x1 - x2) > 1e-9) out.push(`vertical tangent at t = ${s.tText} is not vertical`);
  });
  const arrows = [...container.querySelectorAll('[data-arrow]')];
  if (arrows.length !== g.arrows.length) out.push('direction arrows missing');
  for (const a of arrows) {
    const j = Number(a.getAttribute('data-arrow')); const br = g.branches.find((b) => j >= b.jFrom && j + 1 <= b.jTo); if (!br) { out.push(`arrow ${j} off the curve`); continue; }
    const [p0, p1] = [br.points[j - br.jFrom], br.points[j + 1 - br.jFrom]];
    const pts = (a.getAttribute('points') ?? '').trim().split(' ').map((p) => p.split(',').map(Number));
    const tip = pts[0], back = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
    const dir = [tip[0] - back[0], tip[1] - back[1]], want = [sx(p1[0]) - sx(p0[0]), sy(p1[1]) - sy(p0[1])];
    if (dir[0] * want[0] + dir[1] * want[1] <= 0) out.push(`arrow ${j} points against increasing t`);
  }
  for (const k of container.querySelectorAll('[data-tick]')) if (!/^(−\d+|\d+)$/.test(k.textContent ?? '')) out.push(`tick "${k.textContent}" is not a signed integer`);
  if (g.window.xMin <= -1 && ![...container.querySelectorAll('[data-tick]')].some((k) => (k.textContent ?? '').startsWith('−'))) out.push('negative ticks without their minus sign');
  if (container.querySelector('[data-trange]')?.textContent !== `${g.tRange.fromText} ≤ ${g.parameter} ≤ ${g.tRange.toText}`) out.push('parameter range not written');
  return out;
}
const renderP = (g: ParametricCurveSpec, mutate?: (c: HTMLElement) => void) => { const { container, unmount } = render(<ParametricCurveFigure spec={g} />); mutate?.(container); const r = renderedParametricAgrees(container, g); unmount(); return r; };
const PFIGS: Array<[ParametricCurveSpec, J, J]> = [[B.CTY09_FIG_CUSP, B.CTY09_P1_X, B.CTY09_P1_Y], [B.CTY09_FIG_LINE, B.CTY09_P5_X, B.CTY09_P5_Y], [B.CTY09_FIG_NODE, B.CTY09_P6_X, B.CTY09_P6_Y]];

describe('c12.28 · G — every figure is checked against its function or parametrization (brief §11)', () => {
  it('G1 · CTY-04 graphs pass the continuity verifier; CTY-09 curves pass the parametric verifier and the rendered-DOM check', () => {
    for (const [g, f] of [[B.CTY04_FIG_ABS_SQUARED, B.CTY04_ABS_SQUARED], [B.CTY04_FIG_CONST, B.CTY04_CONST]] as const) {
      expect(validateContinuityGraph(g)).toEqual([]); expect(verifyContinuityGraph(g, f)).toEqual([]); expect(validateVisual(g as unknown as VisualSpec)).toEqual([]);
    }
    for (const [g, X, Y] of PFIGS) {
      expect(validateParametricCurve(g)).toEqual([]); expect(verifyParametricCurve(g, X as never, Y as never), g.id).toEqual([]);
      expect(validateVisual(g as unknown as VisualSpec)).toEqual([]); expect(renderP(g), g.id).toEqual([]);
    }
  });
  it('G2 · the established geometry: slope 3/2 at t = 1 on the cusp (no tangent at the cusp); slope 1 at the 0/0 point of x = t³, y = t³; slopes −1 and 1 at the node', () => {
    expect(B.CTY09_FIG_CUSP.tangents.map((x) => [x.tText, x.slopeText])).toEqual([['1', '3/2']]);
    expect(B.CTY09_FIG_LINE.tangents.map((x) => [x.tText, x.slopeText])).toEqual([['0', '1']]);
    expect(B.CTY09_FIG_NODE.tangents.map((x) => [x.tText, x.slopeText])).toEqual([['−1', '−1'], ['1', '1']]);
    expect(B.CTY09_FIG_NODE.markers[0]).toMatchObject({ tTexts: ['−1', '1'], xText: '0', yText: '0' });
    expect(B.CTY04_FIG_ABS_SQUARED.slopes.map((s) => `${s.side}${s.slopeText}`).sort()).toEqual(['left0', 'right0']);
    expect(B.CTY04_FIG_CONST.points).toEqual([expect.objectContaining({ xText: '0', yText: '5', kind: 'open' })]);
  });
  it('G3 · a curve across an excluded parameter value is split, never joined', () => {
    const g = parametricCurve('probe_split', fn(div(num(1), add(num(1), t)), 't'), fn(div(t, add(num(1), t)), 't'), { from: R(-3), to: R(3), steps: 60, window: { xMin: -4, xMax: 4, yMin: -4, yMax: 4 }, caption: 'p', altText: 'p' });
    expect(g.branches.length).toBe(2);
    expect(g.branches[0].jTo).toBeLessThan(g.branches[1].jFrom - 1);
    expect(renderP(g)).toEqual([]); // two polylines, each its own branch
  });
  it('G5 · no slope label is drawn in the x-axis tick row (browser walk, checkpoint 136: |x|² put "slope 0" on the ±2 ticks)', () => {
    const figs = [B.CTY04_FIG_ABS_SQUARED, B.CTY04_FIG_CONST, ...S.CLASS12_CONTINUITY_SECTIONS.flatMap((a) => a.visuals as unknown as Array<{ type?: string }>).filter((x) => x.type === 'continuity_graph')];
    let labels = 0;
    for (const g of figs) {
      const { container, unmount } = render(<ContinuityGraphFigure spec={g as never} />);
      const fs = Number(container.querySelector('[data-tick="x"]')?.getAttribute('font-size'));
      const tickYs = [...container.querySelectorAll('[data-tick="x"]')].map((e) => Number(e.getAttribute('y')));
      for (const l of container.querySelectorAll('[data-slope-label]')) {
        labels++;
        const ly = Number(l.getAttribute('y'));
        for (const ty of tickYs) expect(Math.abs(ly - ty), `${(g as { id: string }).id}: slope label in the tick row`).toBeGreaterThanOrEqual(fs);
      }
      unmount();
    }
    expect(labels).toBeGreaterThanOrEqual(4); // |x|² (two) and CTY-03's |x| figure (two) at least
  });
  it('G6 · no direction arrowhead covers an axis tick label (screenshot review, checkpoint 136: the node figure hid "−1")', () => {
    let arrows = 0;
    for (const [g] of PFIGS) {
      const { container, unmount } = render(<ParametricCurveFigure spec={g} />);
      const fs = Number(container.querySelector('[data-tick]')?.getAttribute('font-size'));
      const ticks = [...container.querySelectorAll('[data-tick]')].map((e) => ({ x: Number(e.getAttribute('x')), y: Number(e.getAttribute('y')), anchor: e.getAttribute('text-anchor'), w: (e.textContent ?? '').length * fs * 0.6 }));
      for (const a of container.querySelectorAll('[data-arrow]')) {
        arrows++;
        const pts = (a.getAttribute('points') ?? '').trim().split(' ').map((p) => p.split(',').map(Number));
        const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))], [y0, y1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
        for (const t of ticks) {
          const left = t.anchor === 'end' ? t.x - t.w : t.anchor === 'middle' ? t.x - t.w / 2 : t.x;
          const overlap = x0 < left + t.w && x1 > left && y0 < t.y + 2 && y1 > t.y - fs;
          expect(overlap, `${g.id}: arrow ${a.getAttribute('data-arrow')} over tick "${t.x},${t.y}"`).toBe(false);
        }
      }
      unmount();
    }
    expect(arrows).toBeGreaterThanOrEqual(5);
  });
  it('G7 · tick and tangent labels do not overlap, by a browser-independent box estimate (Firefox walk, checkpoint 136)', () => {
    let labels = 0;
    for (const [g] of PFIGS) {
      const { container, unmount } = render(<ParametricCurveFigure spec={g} />);
      const fs = Number(container.querySelector('[data-tick]')?.getAttribute('font-size'));
      const boxes = [...container.querySelectorAll('[data-tick], [data-tangent-label]')].map((e) => {
        const x = Number(e.getAttribute('x')), y = Number(e.getAttribute('y')), a = e.getAttribute('text-anchor') ?? 'start', w = (e.textContent ?? '').length * 0.62 * fs;
        const l = a === 'end' ? x - w : a === 'middle' ? x - w / 2 : x;
        return { text: e.textContent, l, r: l + w, t: y - fs * 0.85, b: y + fs * 0.25 };
      });
      labels += boxes.length;
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const [p, q] = [boxes[i], boxes[j]];
        const m = 0.25 * fs; // the clearance the renderer guarantees (second Firefox walk: touching boxes still collided there)
        expect(p.l < q.r + m && p.r > q.l - m && p.t < q.b + m && p.b > q.t - m, `${g.id}: "${p.text}" × "${q.text}"`).toBe(false);
      }
      expect(container.querySelectorAll('[data-tangent-label]')).toHaveLength(g.tangents.length); // every established tangent keeps its label
      unmount();
    }
    expect(labels).toBeGreaterThan(20);
  });
  it('G4 · a vertical tangent (x = t³, y = t at t = 0) is drawn vertical; a corner-free graph point gets a sloped tangent', () => {
    const g = parametricCurve('probe_vertical', fn(pow(t, 3), 't'), fn(t, 't'), { from: R(-3, 2), to: R(3, 2), window: { xMin: -4, xMax: 4, yMin: -2, yMax: 2 }, markers: [[R(0)]], tangentsAt: [R(0), R(1)], arrowsAt: [30], caption: 'p', altText: 'p' });
    expect(g.tangents.map((x) => [x.tText, x.kind, x.slopeText])).toEqual([['0', 'VERTICAL', null], ['1', 'SLOPE', '1/3']]);
    expect(renderP(g)).toEqual([]);
  });
});

// §11 / §35-style negative controls for the new family
type Ctl = { id: string; defect: string; layer: string; run: () => string[] | (() => unknown); expect: RegExp };
const VER = 'parametric verifier (verifyParametricCurve, run inside parametricCurve)';
const BUILD = 'figure builder (parametricCurve refuses)';
const DOMC = 'rendered-DOM check (renderedParametricAgrees on ParametricCurveFigure)';
const cusp = B.CTY09_FIG_CUSP, node = B.CTY09_FIG_NODE;
const vC = (g: ParametricCurveSpec) => verifyParametricCurve(g, B.CTY09_P1_X, B.CTY09_P1_Y);
const vN = (g: ParametricCurveSpec) => verifyParametricCurve(g, B.CTY09_P6_X, B.CTY09_P6_Y);
const P_CONTROLS: Ctl[] = [
  { id: 'GP01', defect: 'a tangent requested at the cusp (t = 0), where none is established', layer: BUILD, run: () => () => parametricCurve('bad', B.CTY09_P1_X, B.CTY09_P1_Y, { from: R(-1), to: R(1), window: cusp.window as J as never, tangentsAt: [R(0)], caption: 'c', altText: 'a' }), expect: /no tangent is established at t = 0/ },
  { id: 'GP02', defect: 'a tangent drawn at the cusp anyway (spec edited)', layer: VER, run: () => vC({ ...cusp, tangents: [...cusp.tangents, { ...cusp.tangents[0], tText: '0', x: 0, y: 0 }] }), expect: /tangent is drawn at t = 0, where none is established/ },
  { id: 'GP03', defect: 'a tangent with the wrong slope', layer: VER, run: () => vC({ ...cusp, tangents: [{ ...cusp.tangents[0], slope: 2 / 3, slopeText: '2/3', label: 'slope 2/3' }] }), expect: /wrong slope/ },
  { id: 'GP04', defect: 'the reversed slope (dx/dy) labelled on the tangent', layer: VER, run: () => vC({ ...cusp, tangents: [{ ...cusp.tangents[0], label: 'slope 2/3' }] }), expect: /labelled "slope 2\/3"/ },
  { id: 'GP05', defect: 'a marker at the wrong coordinates', layer: VER, run: () => vC({ ...cusp, markers: cusp.markers.map((m, i) => (i === 2 ? { ...m, yText: '2', y: 2 } : m)) }), expect: /is not the point at t = 1/ },
  { id: 'GP06', defect: 'a marker label naming the wrong parameter value', layer: VER, run: () => vN({ ...node, markers: [{ ...node.markers[0], label: '(0, 0) at t = 1' }] }), expect: /is labelled/ },
  { id: 'GP07', defect: 'one point claimed at a parameter value that does not give it', layer: VER, run: () => vN({ ...node, markers: [{ ...node.markers[0], tTexts: ['−1', '1', '0'] }] }), expect: /is not the point at t = 0/ },
  { id: 'GP08', defect: 'a sample off the curve', layer: VER, run: () => vC({ ...cusp, branches: [{ ...cusp.branches[0], points: cusp.branches[0].points.map((p, i) => (i === 30 ? [p[0], p[1] + 0.01] as const : p)) }] }), expect: /is not \(x\(t\), y\(t\)\)/ },
  { id: 'GP09', defect: 'part of the curve left out', layer: VER, run: () => vC({ ...cusp, branches: [{ ...cusp.branches[0], jTo: 60, points: cusp.branches[0].points.slice(0, 61) }] }), expect: /part of the curve is missing/ },
  { id: 'GP10', defect: 'a segment across a skipped parameter range (samples glued)', layer: VER, run: () => vC({ ...cusp, branches: [{ ...cusp.branches[0], points: [...cusp.branches[0].points.slice(0, 40), ...cusp.branches[0].points.slice(50)] }] }), expect: /skips parameter values/ },
  { id: 'GP11', defect: 'an arrow off the curve / against the direction of t', layer: VER, run: () => vC({ ...cusp, arrows: [96] }), expect: /arrow at j = 96/ },
  { id: 'GP12', defect: 'the parametrization written wrongly', layer: VER, run: () => vC({ ...cusp, definition: ['x = t²', 'y = t²'] }), expect: /written parametrization differs/ },
  { id: 'GP13', defect: 'a tangent rendered with the wrong slope (renderer)', layer: DOMC, run: () => renderP(cusp, (c) => { const l = c.querySelector('[data-tangent] line')!; l.setAttribute('y2', String(Number(l.getAttribute('y2')) + 20)); }), expect: /wrong slope|not centred/ },
  { id: 'GP14', defect: 'a marker rendered at the wrong place (renderer)', layer: DOMC, run: () => renderP(cusp, (c) => c.querySelector('circle[data-point]')!.setAttribute('cy', '0')), expect: /drawn at the wrong place/ },
  { id: 'GP15', defect: 'a direction arrow reversed (renderer)', layer: DOMC, run: () => renderP(cusp, (c) => { const a = c.querySelector('[data-arrow]')!; const p = (a.getAttribute('points') ?? '').split(' '); const tip = p[0].split(',').map(Number), b1 = p[1].split(',').map(Number), b2 = p[2].split(',').map(Number); const bx = (b1[0] + b2[0]) / 2, by = (b1[1] + b2[1]) / 2; a.setAttribute('points', `${2 * bx - tip[0]},${2 * by - tip[1]} ${p[1]} ${p[2]}`); }), expect: /points against increasing t/ },
  { id: 'GP16', defect: 'a minus sign dropped from a tick (renderer)', layer: DOMC, run: () => renderP(cusp, (c) => { for (const k of c.querySelectorAll('[data-tick]')) k.textContent = (k.textContent ?? '').replace('−', ''); }), expect: /without their minus sign/ },
  { id: 'GP17', defect: 'a tangent drawn that the spec does not hold (renderer)', layer: DOMC, run: () => renderP(cusp, (c) => { const g = c.querySelector('[data-tangent]')!; g.parentNode!.appendChild(g.cloneNode(true)); }), expect: /tangents drawn for 1 established/ },
  { id: 'GP18', defect: 'branches merged into one polyline (renderer)', layer: DOMC, run: () => renderP(node, (c) => { const l = c.querySelector('polyline')!; l.setAttribute('points', (l.getAttribute('points') ?? '') + ' 0,0'); }), expect: /does not follow branch/ },
];

describe('c12.28 · N — negative controls for the parametric family: each defect is caught, by a named layer', () => {
  it('N0 · the unmutated figures produce no problem at any layer', () => { for (const [g, X, Y] of PFIGS) { expect(verifyParametricCurve(g, X as never, Y as never)).toEqual([]); expect(renderP(g)).toEqual([]); } });
  for (const c of P_CONTROLS) it(`${c.id} · ${c.defect} → ${c.layer}`, () => {
    const r = c.run();
    if (typeof r === 'function') { expect(r).toThrow(c.expect); return; }
    expect(r.length, c.id).toBeGreaterThan(0); expect(r.join(','), c.id).toMatch(c.expect);
  });
  it('N9 · the control record is emitted (regenerate) and matches', () => {
    const rec = { checkpoint: '136', family: 'parametric_curve', controls: P_CONTROLS.map((c) => ({ id: c.id, defect: c.defect, detectedBy: c.layer })),
      previous: 'the 19 continuity-graph controls (qa-results/c12_27-calculus/GRAPH_NEGATIVE_CONTROLS.json) are retained and re-run by v0840C1227ContinuityLessons',
      rendererMutations: 'qa-results/c12_28-batch2/ADVERSARIAL_RENDERER_CONTROLS.json', result: 'every control detected in this run' };
    const rel = 'qa-results/c12_28-batch2/PARAMETRIC_GRAPH_NEGATIVE_CONTROLS.json'; const text = `${JSON.stringify(rec, null, 2)}\n`;
    if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, rel), text);
    expect(fs.readFileSync(path.join(ROOT, rel), 'utf8')).toBe(text);
  });
});

// ------------------------------------------------------------------------------------------------ AI review
const CRITERIA = ['mathematicalAccuracy', 'sourceAlignment', 'conceptualExplanation', 'proceduralReasoning', 'workedExamples', 'studentChecks',
  'answerFeedback', 'misconceptions', 'representations', 'prerequisiteUse', 'summary', 'scopeBoundaries'] as const;
const REVIEWS = [
  { contentArtifactId: B.CTY04_ID, units: ['C12-CTY-04'], criteria: {
    mathematicalAccuracy: 'all 18 algebraic derivative formulas verified as exact identities with exact domain comparison (claims C04-01..27); chain-rule applicability at 8 points decided by checkChainRule; four trigonometric results AI-derived (A04-01..05)',
    sourceAlignment: '§5.3.1, Theorem 4 (stated without proof in NCERT) and the three-function extension; Example 21 and Exercise 5.2 cited by folio, not reproduced; ERR-23 handled by principle, its printed item not used',
    conceptualExplanation: 'rates multiply (with the Δu ≠ 0 caveat stated); hypotheses are sufficient, not necessary; the outer derivative is taken at the inner value',
    proceduralReasoning: 'name layers, differentiate outer at the inner value, multiply by the inner derivative, state the domain; when a hypothesis fails decide directly from the difference quotient',
    workedExamples: 'six: polynomial, rational with exclusions, three-layer nested, trigonometric, |x|² (hypotheses fail yet differentiable) with a contrasting corner, and a simplification that hides a restriction',
    studentChecks: 'four guided, five independent and five mastery items, including applicability (g3, mc3, mc5) and error identification (i3, mc4, we6)',
    answerFeedback: 'every answer states the derivative with where it holds and a reason; values at points come from the exact derivative',
    misconceptions: 'five: missing inner derivative, outer at x, failed hypothesis read as "no", dropped restriction after simplifying, Leibniz cancellation as proof',
    representations: 'Leibniz and prime notation side by side; |x|² with both one-sided slopes 0; 5 ∘ (1/x) as a line with a gap at 0 — both graphs verified against the function',
    prerequisiteUse: 'REL-05 composition and its domain, CTY-03 differentiability, Class 11 derivatives and the formative chain-rule lesson (examples not repeated)',
    summary: 'states the theorem with hypotheses, the per-layer procedure, the domain rule and what to do when a hypothesis fails',
    scopeBoundaries: 'implicit, inverse-trig, exponential, logarithmic and second derivatives excluded; CTY-09 named as next' } },
  { contentArtifactId: B.CTY09_ID, units: ['C12-CTY-09'], criteria: {
    mathematicalAccuracy: 'ten slope formulas verified as exact identities wherever dx/dt ≠ 0, with excluded parameter values compared exactly (C09-01..25); nine point analyses from checkParametricPoint; trigonometric and curve-shape statements AI-derived (A09-01..14)',
    sourceAlignment: '§5.6: dy/dx = g′(t)/f′(t) "whenever f′(t) ≠ 0"; Examples 31–34 and Exercise 5.6 cited, not reproduced; the lesson\'s curves and numbers are its own',
    conceptualExplanation: 'parameter value versus point; the quotient as the limit of chord slopes; dx/dt = 0 makes the formula unavailable and nothing more',
    proceduralReasoning: 'differentiate both coordinates, divide only where dx/dt ≠ 0, find the t that gives the point; at dx/dt = 0 analyse chord slopes or the curve\'s equation',
    workedExamples: 'six: cusp, horizontal tangent, rational with restricted domain, ellipse (trigonometric), 0/0 with slope 1, node with two tangents',
    studentChecks: 'four guided, five independent and four mastery items, including a true/false on dx/dt = 0, a reversed quotient and a 0/0 point with a slope',
    answerFeedback: 'each answer gives the slope with its parameter restriction, or the local behaviour with its reason',
    misconceptions: 'five: reversed quotient, dx/dt = 0 as "no tangent", 0/0 as 0, parameter value confused with point, graph as proof',
    representations: 'three curves drawn from the parametrization with direction arrows, exact markers (one with two parameter values) and only established tangents; verified mathematically and in the rendered DOM',
    prerequisiteUse: 'CTY-04 (the chain rule justifies the quotient) and CTY-03; no implicit, inverse-trig or logarithmic prerequisite',
    summary: 'restates the formula with its condition, the parameter-to-point step, and the four behaviours possible at dx/dt = 0',
    scopeBoundaries: 'second derivatives (CTY-10) and implicit differentiation (CTY-05) excluded' } },
];
const FINDINGS = [
  { id: 'AIR28-CTY04-1', artifact: B.CTY04_ID, severity: 'MAJOR', criterion: 'mathematicalAccuracy',
    finding: 'Explanation 4 said a composite\'s derivative "exists only where the composite is defined and the rule\'s hypotheses can be met", contradicting explanation 7 (|x|² is differentiable at 0 where the hypotheses fail).',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'A derivative can exist only at points where the composite is defined, and the chain rule may be used only where its hypotheses hold', gone: 'exists only where the composite is defined and the rule\'s hypotheses can be met' },
  { id: 'AIR28-CTY04-2', artifact: B.CTY04_ID, severity: 'MINOR', criterion: 'summary',
    finding: 'The summary said the rule\'s hypotheses "decide" where a derivative holds — the same imprecision as AIR28-CTY04-1.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'The rule may be used only where its hypotheses hold; where one fails, decide the composite directly', gone: 'the composite\'s domain and the rule\'s hypotheses decide that' },
  { id: 'AIR28-CTY04-3', artifact: B.CTY04_ID, severity: 'MINOR', criterion: 'mathematicalAccuracy',
    finding: 'Explanation 3 quoted 20(3x − 1)¹⁹·3 for (3x − 1)²⁰, which the exact model cannot represent (exponents above 12): the claim would have been unverified by the model.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'For (3x − 1)¹² expanding means thirteen terms', gone: '(3x − 1)²⁰' },
  { id: 'AIR28-CTY09-1', artifact: B.CTY09_ID, severity: 'MAJOR', criterion: 'mathematicalAccuracy',
    finding: 'The derivation said that, whenever dx/dt ≠ 0, the curve is locally the graph of a function of x. That needs dx/dt continuous (counterexample x = t + 2t² sin(1/t) at 0). True for every curve in the lesson, but stated without the hypothesis.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'For the curves in this lesson dx/dt is itself continuous', gone: '(Equivalently, near such a point the curve is the graph' },
  { id: 'AIR28-CTY03-1', artifact: S.CTY03_ID, severity: 'MINOR', criterion: 'scopeBoundaries',
    finding: 'CTY-03\'s next step said §5.3.1 "is not authorized in this pilot" — no longer true once CTY-04 is authored; the learner was sent nowhere.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'Next: derivatives of composite functions — the chain rule (§5.3.1, C12-CTY-04)', gone: 'it is not authorized in this pilot' },
  { id: 'AIR28-CTY09-2', artifact: B.CTY09_ID, severity: 'OBSERVATION', criterion: 'representations',
    finding: 'At the ellipse point (3, 0) the lesson says "the tangent is vertical"; the curve turns back there (x has a maximum), so the right statement is about the tangent LINE, which is what the lesson says. No graph of the ellipse is drawn (trigonometric parametrizations are outside the figure builder\'s exact sampling).',
    disposition: 'NO_CHANGE_REQUIRED', present: 'where the tangent is vertical', gone: null },
] as const;

describe('c12.28 · R — adversarial AI instructional review (brief §12): not human review', () => {
  it('R1 · twelve criteria × two artifacts with specific evidence; every correction present and every superseded wording gone', () => {
    for (const r of REVIEWS) for (const c of CRITERIA) expect((r.criteria as Record<string, string>)[c]?.length ?? 0, `${r.contentArtifactId} ${c}`).toBeGreaterThan(40);
    for (const f of FINDINGS) {
      const a = [...ARTS, ...S.CLASS12_CONTINUITY_SECTIONS].find((x) => x.contentArtifactId === f.artifact)!;
      const tx = (artifactText(a) + ' ' + a.nextStep + ' ' + a.teacher.teachingNotes.join(' ')).replace(/ /g, ' ');
      expect(tx, f.id).toContain(f.present); if (f.gone) expect(tx, f.id).not.toContain(f.gone);
    }
    expect(FINDINGS.filter((f) => ['MAJOR', 'CRITICAL'].includes(f.severity as string) && f.disposition !== 'CORRECTED_IMPLEMENTATION')).toEqual([]);
  });
  it('R2 · the review is emitted (regenerate) and matches; no HUMAN_REVIEWED, ADJUDICATED or PUBLISHED transition', () => {
    const review = { generatedBy: 'v0840C1228CalculusBatch2 R2 (checkpoint 136, c12.28)', notHumanReview: true,
      review: 'adversarial AI instructional review of CTY-04 and CTY-09 after authoring, with CTY-01..03 re-read for regressions; NOT human review',
      criteria: CRITERIA, counts: { findings: FINDINGS.length, MAJOR: FINDINGS.filter((f) => f.severity === 'MAJOR').length, MINOR: FINDINGS.filter((f) => f.severity === 'MINOR').length,
        OBSERVATION: FINDINGS.filter((f) => f.severity === 'OBSERVATION').length, corrected: FINDINGS.filter((f) => f.disposition === 'CORRECTED_IMPLEMENTATION').length, unresolvedMajorOrCritical: 0 },
      reviews: REVIEWS, findings: FINDINGS };
    const rel = 'class12-source/CLASS12_CALCULUS_AI_REVIEW.c12_28.json'; const text = `${JSON.stringify(review, null, 2)}\n`;
    if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(path.join(ROOT, rel), text);
    expect(fs.readFileSync(path.join(ROOT, rel), 'utf8')).toBe(text);
    expect(JSON.stringify(review)).not.toMatch(/"(HUMAN_REVIEWED|ADJUDICATED|PUBLISHED)"/);
  });
});

describe('c12.28 · P — prior artifacts (brief §14, §16)', () => {
  it('P1 · the 32 artifacts of c12.27 keep their content digests, except CTY-03 whose next step alone changed (AIR28-CTY03-1)', () => {
    const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_28-batch2/LESSON_FINGERPRINTS_c12_27.json'), 'utf8')) as Record<string, string>;
    expect(Object.keys(pinned)).toHaveLength(32);
    const now = Object.fromEntries(CLASS12_AUTHORED_SECTIONS.map((a) => [a.contentArtifactId, contentDigest(a)]));
    const changed = Object.keys(pinned).filter((k) => now[k] !== pinned[k]);
    expect(changed).toEqual([S.CTY03_ID]);
    // CTY-03 differs from its c12.27 content only in nextStep: restoring the old wording restores the digest
    const cty03 = CLASS12_AUTHORED_SECTIONS.find((a) => a.contentArtifactId === S.CTY03_ID)!;
    const old = 'This completes the calculus pilot (CTY-01 to CTY-03). In the textbook, §5.3.1 (derivatives of composite functions) comes next; it is not authorized in this pilot.';
    expect(contentDigest({ ...cty03, nextStep: old.replace(/\(CTY-01 to CTY-03\)/, '(CTY-01 to CTY-03)') })).toBe(pinned[S.CTY03_ID]);
    expect(Object.keys(now).filter((k) => !(k in pinned)).sort()).toEqual([B.CTY04_ID, B.CTY09_ID].sort());
  });
});
void pow;
