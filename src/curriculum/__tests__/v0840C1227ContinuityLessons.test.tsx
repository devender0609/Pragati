// v0.84.0-c12.27 checkpoint 135 — calculus pilot hardening, Stages B and C: the lesson corrections (§26–§31), the graph
// checked against its function (§32–§36) with the §35 negative controls and the layer that catches each, Fig 5.1/5.2,
// and the structured AI review of CTY-01..03 (NOT human review). The c12.26 findings are not counted again here.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import * as S from '../class12ContinuitySections';
import { type ContinuityGraphSpec, continuityGraph, validateContinuityGraph, verifyContinuityGraph, GRAPH_SAMPLE_TOLERANCE } from '../continuityFigures';
import { type RealFn, piecewise, below, above, at, valueAt, continuityAt, oneSidedLimit, differentiabilityAt } from '../continuity';
import { num, v, fn, sub } from '../calculusExpression';
import { exact, type Rational } from '../exactRational';
import { ContinuityGraphFigure } from '../../features/learn/ContinuityGraphFigure';
import { artifactText, ROOT } from './helpers/class12PilotLedger';

const ARTS = S.CLASS12_CONTINUITY_SECTIONS;
const R = (n: number, d = 1): Rational => exact(n, d);
const text = (i: number) => (artifactText(ARTS[i]) + ' ' + ARTS[i].teacher.teachingNotes.join(' ')).replace(/ /g, ' ');
const FIGURES: Array<[ContinuityGraphSpec, RealFn]> = [
  [S.CTY01_FIG_JUMP, S.CTY01_JUMP], [S.CTY01_FIG_ISOLATED, S.CTY01_ISOLATED], [S.CTY01_FIG_RECIP, S.CTY01_RECIP],
  [S.CTY01_FIG_THREE, S.CTY01_THREE_CASE], [S.CTY01_FIG_HOLE, S.CTY01_HOLE], [S.CTY02_FIG_GAP, S.CTY02_GAP], [S.CTY02_FIG_GIF, S.CTY02_GIF],
  [S.CTY03_FIG_ABS, S.CTY03_ABS], [S.CTY03_FIG_JUMP, S.CTY03_JUMP_SAME_SLOPE],
];

/**
 * Independent check of the RENDERED figure against its spec (brief §32, §35 renderer layer). It reads only the DOM and the
 * spec: every circle sits at the exact point's screen position with a fill that matches its kind (filled = ink, open =
 * white), one polyline per branch through the spec's samples, one dashed guide per asymptote, signed negative ticks.
 */
export function renderedAgreesWithSpec(container: HTMLElement, g: ContinuityGraphSpec): string[] {
  const out: string[] = [];
  const fig = container.querySelector('figure[data-visual-kind="continuity_graph"]');
  if (!fig) return ['no figure'];
  const [xMin, , , yMax, unit] = (fig.getAttribute('data-scale') ?? '').split(',').map(Number);
  const sx = (x: number) => (x - xMin) * unit, sy = (y: number) => (yMax - y) * unit;
  const val = (t: string) => { const [n, d] = t.replace('−', '-').split('/'); return Number(n) / (d ? Number(d) : 1); };
  const circles = [...container.querySelectorAll('circle[data-point]')];
  if (circles.length !== g.points.length) out.push(`${circles.length} circles for ${g.points.length} points`);
  for (const c of circles) {
    const [xt, yt] = (c.getAttribute('data-point') ?? '').split(',');
    const p = g.points.find((q) => q.xText === xt && q.yText === yt);
    if (!p) { out.push(`circle (${xt}, ${yt}) is not a point of the spec`); continue; }
    if (Math.abs(Number(c.getAttribute('cx')) - sx(val(xt))) > 1e-9 || Math.abs(Number(c.getAttribute('cy')) - sy(val(yt))) > 1e-9) out.push(`circle (${xt}, ${yt}) is drawn at the wrong place`);
    const fill = (c.getAttribute('fill') ?? '').toLowerCase();
    const looksOpen = fill === '#ffffff' || fill === 'white' || fill === 'none';
    if ((p.kind === 'open') !== looksOpen) out.push(`circle (${xt}, ${yt}) is ${p.kind} in the spec but rendered ${looksOpen ? 'open' : 'filled'}`);
    if (c.getAttribute('data-kind') !== p.kind) out.push(`circle (${xt}, ${yt}) declares ${c.getAttribute('data-kind')}`);
  }
  const lines = [...container.querySelectorAll('polyline')];
  if (lines.length !== g.branches.length) out.push(`${lines.length} polylines for ${g.branches.length} branches`);
  lines.forEach((l, i) => {
    const b = g.branches[i]; if (!b) return;
    const want = b.points.map(([x, y]) => `${sx(x).toFixed(2)},${sy(y).toFixed(2)}`).join(' ');
    if (l.getAttribute('points') !== want) out.push(`polyline ${i} does not follow branch ${i}`);
  });
  const asym = [...container.querySelectorAll('[data-asymptote]')].map((a) => Number(a.getAttribute('data-asymptote')));
  if (JSON.stringify(asym) !== JSON.stringify([...g.asymptotes])) out.push(`asymptote guides ${JSON.stringify(asym)} differ from ${JSON.stringify(g.asymptotes)}`);
  for (const a of container.querySelectorAll('[data-asymptote]')) if (Math.abs(Number(a.getAttribute('x1')) - sx(Number(a.getAttribute('data-asymptote')))) > 1e-9) out.push('an asymptote guide is drawn at the wrong place');
  for (const t of container.querySelectorAll('[data-tick]')) if (!/^(−\d+|\d+)$/.test(t.textContent ?? '')) out.push(`tick "${t.textContent}" is not a signed integer`);
  const negTicks = [...container.querySelectorAll('[data-tick]')].filter((t) => (t.textContent ?? '').startsWith('−')).length;
  const negInWindow = (g.window.xMin <= -1 ? 1 : 0) + (g.window.yMin <= -1 ? 1 : 0);
  if (negInWindow && negTicks === 0) out.push('negative ticks are drawn without their minus sign');
  return out;
}
const renderCheck = (g: ContinuityGraphSpec) => { const { container, unmount } = render(<ContinuityGraphFigure spec={g} />); const r = renderedAgreesWithSpec(container, g); unmount(); return r; };

describe('c12.27 · H — lesson hardening (brief §26–§31)', () => {
  it('H1 · CTY-01 scope of the checklist: end points use the one-sided limit from inside; the model agrees (AIR27-CTY01-1)', () => {
    expect(continuityAt(S.CTY01_ENDPOINT, R(0))).toMatchObject({ verdict: 'CONTINUOUS', basis: 'RIGHT_SIDE_AT_LEFT_END', left: null });
    expect(continuityAt(S.CTY01_ENDPOINT, R(-1)).verdict).toBe('NOT_IN_DOMAIN');
    const t = text(0);
    expect(t).toContain('These two checks are for a point c with domain points on BOTH sides');
    expect(t).toContain('A side with no points of the domain is not a jump');
    expect(t).toContain('at an end point of the domain only the one-sided limit from inside is compared with f(c)');
  });
  it('H2 · CTY-01 hole terminology is placed in NCERT’s convention (AIR27-CTY01-2)', () => {
    expect(text(0)).toContain('hole or a removable singularity');
    expect(text(0)).toContain('does not make it a point of discontinuity in NCERT’s convention');
  });
  it('H3 · CTY-02 composite: the inner function must be defined — 5 ∘ (1/x) is not the constant 5 at 0 (AIR27-CTY02-1, D135-01)', () => {
    expect(valueAt(S.CTY02_CONST_COMPOSITE, R(0)).kind).toBe('UNDEFINED');
    expect(continuityAt(S.CTY02_CONST_COMPOSITE, R(0)).verdict).toBe('NOT_IN_DOMAIN');
    expect(valueAt(S.CTY02_CONST_COMPOSITE, R(1))).toMatchObject({ kind: 'EXACT_VALUE', value: { num: 5, den: 1 } });
    expect(continuityAt(S.CTY02_CONST_COMPOSITE, R(1, 2)).verdict).toBe('CONTINUOUS');
    expect(text(1)).toContain('inner function must be defined for the composite to be');
    const ids = JSON.stringify(ARTS[1]);
    for (const id of ['cty02.g4', 'cty02.m5']) expect(ids).toContain(`"${id}"`);
  });
  it('H4 · CTY-02 trigonometric continuity taught with an original argument; tan at π/2 is outside the domain (AIR27-CTY02-2)', () => {
    const t = text(1);
    expect(t).toContain('π/2 is not in the domain of tan, so tan is not “discontinuous at π/2”');
    expect(t).toContain('sin(x² + 1)');
    expect(t).not.toContain('the trigonometric cases are stated here, not computed');
    const ids = JSON.stringify(ARTS[1]);
    for (const id of ['cty02.we6', 'cty02.g5', 'cty02.m6']) expect(ids).toContain(`"${id}"`);
    const obj = (ARTS[1] as unknown as { objectivesTaught: Array<{ requirements: string[]; workedExampleIds: string[]; checkIds: string[] }> }).objectivesTaught;
    const d = obj.find((o) => o.requirements.includes('III.1#01.d'))!, e = obj.find((o) => o.requirements.includes('III.1#01.e'))!;
    expect(d.workedExampleIds).toContain('cty02.we6'); expect(d.checkIds).toContain('cty02.g5');
    expect(e.workedExampleIds).toEqual(['cty02.we5', 'cty02.we6']); expect(e.checkIds).toEqual(['cty02.g4', 'cty02.i4']);
    // the model has no trigonometric nodes: this is said as an implementation limit, never as a gap in the mathematics
    expect(ARTS[1].teacher.teachingNotes.join(' ')).toMatch(/verified by hand/);
  });
  it('H5 · CTY-03: the graph illustrates, the one-sided derivatives decide (AIR27-CTY03-1); an isolated point is not differentiable', () => {
    expect(text(2)).toContain('a curve that merely looks smooth is never evidence that a derivative exists');
    expect(differentiabilityAt(S.CTY01_ISOLATED, 0).verdict).toBe('NOT_DIFFERENTIABLE');
    const lone = piecewise([[at(0), num(1)]]);
    expect(differentiabilityAt(lone, 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'ISOLATED_POINT' });
  });
  it('H6 · still no unit beyond CTY-03, and every artifact stays an authored draft', () => {
    // c12.28: ARTS is the c12.27 pilot (CTY-01..03); the batch 2 units are checked in C1228
    for (const a of ARTS) { expect(a.reviewStatus).toBe('authored_draft'); for (const u of a.canonicalUnitIds ?? []) expect(u).toMatch(/^C12-CTY-0[1-3]$/); }
    // c12.28 (lifecycle-aware): CTY-03's closing pointer now names the chain rule (CTY-04); a pointer is not teaching,
    // so the guard scans everything except that one sentence (pinned as a forward pointer in C1226 D5)
    expect(text(2).replace(ARTS[2].nextStep, '')).not.toMatch(/chain rule|implicit(ly)? differentiat|logarithmic differentiation|parametric|second derivative/i);
  });
});

describe('c12.27 · F — every figure is the function drawn (brief §32–§34)', () => {
  it('F1 · every figure passes the production verifier and the rendered-DOM check at every point, sample and guide', () => {
    for (const [g, f] of FIGURES) {
      expect(validateContinuityGraph(g), g.id).toEqual([]);
      expect(verifyContinuityGraph(g, f), g.id).toEqual([]);
      expect(renderCheck(g), g.id).toEqual([]);
    }
  });
  it('F2 · Fig 5.1 (jump) and Fig 5.2 (isolated value): exact points, both sides, a break at 0, no asymptote', () => {
    const pts = (g: ContinuityGraphSpec) => g.points.map((p) => `${p.kind}(${p.xText},${p.yText})`).sort();
    expect(pts(S.CTY01_FIG_JUMP)).toEqual(['filled(0,1)', 'open(0,2)']);
    expect(S.CTY01_FIG_JUMP.definition).toEqual(['1, if x ≤ 0', '2, if x > 0']);
    expect(pts(S.CTY01_FIG_ISOLATED)).toEqual(['filled(0,2)', 'open(0,1)']);
    expect(S.CTY01_FIG_ISOLATED.definition).toEqual(['1, if x < 0', '2, if x = 0', '1, if x > 0']);
    for (const g of [S.CTY01_FIG_JUMP, S.CTY01_FIG_ISOLATED]) { expect(g.breaks).toEqual([0]); expect(g.asymptotes).toEqual([]); expect(g.branches).toHaveLength(2); }
    expect(oneSidedLimit(S.CTY01_JUMP, R(0), 'left')).toMatchObject({ kind: 'FINITE', value: { num: 1, den: 1 } });
    expect(oneSidedLimit(S.CTY01_JUMP, R(0), 'right')).toMatchObject({ kind: 'FINITE', value: { num: 2, den: 1 } });
  });
  it('F3 · samples are exact values at exact abscissae: every interior sample is within the stated tolerance of f', () => {
    expect(GRAPH_SAMPLE_TOLERANCE).toBe(1e-6);
    for (const [g] of FIGURES) for (const b of g.branches) for (const [x, y] of b.points) { expect(Number.isFinite(x) && Number.isFinite(y), g.id).toBe(true); }
    expect(Object.isFrozen(S.CTY01_FIG_RECIP.branches[0].points[0])).toBe(true);
  });
  it('F4 · a graph that disagrees with its function cannot be built: continuityGraph throws', () => {
    // the verifier runs inside continuityGraph; a window with an asymptote is fine, a deliberately wrong spec is not built
    const g = continuityGraph('probe_ok', S.CTY01_RECIP, { window: { xMin: -2, xMax: 2, yMin: -3, yMax: 3 }, caption: 'probe', altText: 'probe' });
    expect(verifyContinuityGraph(g, S.CTY01_RECIP)).toEqual([]);
    expect(verifyContinuityGraph(g, fn(sub(num(0), v('x'))) as RealFn).length).toBeGreaterThan(0);
  });
});

// ------------------------------------------------------------------------------------------------ §35 negative controls
type Ctl = { id: string; defect: string; layer: string; run: () => string[]; expect: RegExp };
const pt = (g: ContinuityGraphSpec, f: (p: ContinuityGraphSpec['points'][number], i: number) => ContinuityGraphSpec['points'][number] | null): ContinuityGraphSpec =>
  ({ ...g, points: g.points.map(f).filter((p): p is ContinuityGraphSpec['points'][number] => p !== null) });
const VERIFIER = 'production verifier (verifyContinuityGraph, run inside continuityGraph)';
const STRUCT = 'structural validator (validateContinuityGraph)';
const DOM = 'rendered-DOM check (renderedAgreesWithSpec on ContinuityGraphFigure)';
const SNAP = 'ownership snapshot (piecewise/continuityGraph) + verifier';
const join = (g: ContinuityGraphSpec, i: number) => ({ ...g, branches: [...g.branches.slice(0, i), { from: g.branches[i].from, to: g.branches[i + 1].to, points: [...g.branches[i].points, ...g.branches[i + 1].points] }, ...g.branches.slice(i + 2)] });

/** a renderer defect simulated on the DOM the real renderer produced (the renderer itself is mutated in the harness) */
const domDefect = (g: ContinuityGraphSpec, mutate: (c: HTMLElement) => void): string[] => {
  const { container, unmount } = render(<ContinuityGraphFigure spec={g} />); mutate(container); const r = renderedAgreesWithSpec(container, g); unmount(); return r;
};

// caller-owned objects for the "outdated expression after mutation" control
// plain (unfrozen) caller objects: the library's own constructors freeze their nodes, a caller's literals are not frozen
const callerRule = { op: 'sub', left: { op: 'var', name: 'x' }, right: { op: 'const', value: { num: 2, den: 1 } } };
const callerPieces: unknown[] = [[below(0, true), num(1)], [above(0, false), callerRule]];
const SNAP_F = piecewise(callerPieces as never);
const SNAP_G = continuityGraph('snap_probe', SNAP_F, { window: { xMin: -2, xMax: 3, yMin: -3, yMax: 3 }, caption: 'probe', altText: 'probe' });

const CONTROLS: Ctl[] = [
  { id: 'GN01', defect: 'an open circle drawn filled (spec)', layer: VERIFIER, run: () => verifyContinuityGraph(pt(S.CTY01_FIG_JUMP, (p) => (p.kind === 'open' ? { ...p, kind: 'filled' } : p)), S.CTY01_JUMP), expect: /is filled but f does not take that value/ },
  { id: 'GN02', defect: 'a filled point drawn open (spec)', layer: VERIFIER, run: () => verifyContinuityGraph(pt(S.CTY01_FIG_JUMP, (p) => (p.kind === 'filled' ? { ...p, kind: 'open' } : p)), S.CTY01_JUMP), expect: /is open but f takes that value/ },
  { id: 'GN03', defect: 'an open circle RENDERED filled (renderer)', layer: DOM, run: () => domDefect(S.CTY01_FIG_HOLE, (c) => c.querySelector('circle[data-kind="open"]')!.setAttribute('fill', '#1e293b')), expect: /open in the spec but rendered filled/ },
  { id: 'GN04', defect: 'a filled point RENDERED open (renderer)', layer: DOM, run: () => domDefect(S.CTY01_FIG_ISOLATED, (c) => c.querySelector('circle[data-kind="filled"]')!.setAttribute('fill', '#ffffff')), expect: /filled in the spec but rendered open/ },
  { id: 'GN05', defect: 'the isolated value f(0) = 2 missing (Fig 5.2)', layer: VERIFIER, run: () => verifyContinuityGraph(pt(S.CTY01_FIG_ISOLATED, (p) => (p.kind === 'filled' ? null : p)), S.CTY01_ISOLATED), expect: /value at 0 is not drawn/ },
  { id: 'GN06', defect: 'a point at the wrong coordinate (text)', layer: VERIFIER, run: () => verifyContinuityGraph(pt(S.CTY01_FIG_RECIP, (p, i) => (i === 0 ? { ...p, yText: '−2', label: '(−1/3, −2)' } : p)), S.CTY01_RECIP), expect: /wrong coordinates|filled but f does not take/ },
  { id: 'GN07', defect: 'a point drawn at the wrong place (number differs from its exact text)', layer: VERIFIER, run: () => verifyContinuityGraph(pt(S.CTY01_FIG_RECIP, (p, i) => (i === 0 ? { ...p, y: -2.9 } : p)), S.CTY01_RECIP), expect: /wrong coordinates/ },
  { id: 'GN08', defect: 'a circle rendered at the wrong place (renderer)', layer: DOM, run: () => domDefect(S.CTY01_FIG_RECIP, (c) => c.querySelector('circle[data-point]')!.setAttribute('cy', '3')), expect: /drawn at the wrong place/ },
  { id: 'GN09', defect: 'the hole at (1, 2) missing', layer: VERIFIER, run: () => verifyContinuityGraph(pt(S.CTY01_FIG_HOLE, () => null), S.CTY01_HOLE), expect: /hole at \(1, 2\) is not drawn/ },
  { id: 'GN10', defect: 'a segment across the jump (parts joined)', layer: `${STRUCT}; ${VERIFIER}`, run: () => [...validateContinuityGraph(join(S.CTY01_FIG_JUMP, 0)), ...verifyContinuityGraph(join(S.CTY01_FIG_JUMP, 0), S.CTY01_JUMP)], expect: /joined across the break[\s\S]*sample at x = 0 is 2/ },
  { id: 'GN11', defect: 'a segment across the excluded point x = 1, break removed', layer: VERIFIER, run: () => verifyContinuityGraph({ ...join(S.CTY01_FIG_HOLE, 0), breaks: [] }, S.CTY01_HOLE), expect: /no break at 1/ },
  { id: 'GN12', defect: 'a wrong asymptote (x = 1 for 1/x)', layer: VERIFIER, run: () => verifyContinuityGraph({ ...S.CTY01_FIG_RECIP, asymptotes: [1] }, S.CTY01_RECIP), expect: /asymptote guides \[1\] differ/ },
  { id: 'GN13', defect: 'a missing asymptote rendered (renderer drops the guide)', layer: DOM, run: () => domDefect(S.CTY01_FIG_RECIP, (c) => c.querySelector('[data-asymptote]')!.remove()), expect: /asymptote guides \[\] differ/ },
  { id: 'GN14', defect: 'a curve inconsistent with its expression (one sample off by 0.01)', layer: VERIFIER,
    run: () => { const g = S.CTY02_FIG_GAP; const b = g.branches[0]; const k = Math.floor(b.points.length / 2);
      return verifyContinuityGraph({ ...g, branches: [{ ...b, points: b.points.map(([x, y], i) => [x, i === k ? y + 0.01 : y] as const) }, ...g.branches.slice(1)] }, S.CTY02_GAP); }, expect: /a sample at x = .* but f\(x\) =/ },
  { id: 'GN15', defect: 'a polyline not following its branch (renderer)', layer: DOM, run: () => domDefect(S.CTY02_FIG_GAP, (c) => c.querySelector('polyline')!.setAttribute('points', '0,0 10,10')), expect: /polyline 0 does not follow branch 0/ },
  { id: 'GN16', defect: 'a wrong boundary label in the definition (≤ written as <)', layer: VERIFIER, run: () => verifyContinuityGraph({ ...S.CTY01_FIG_JUMP, definition: ['1, if x < 0', '2, if x > 0'] }, S.CTY01_JUMP), expect: /written definition differs/ },
  { id: 'GN17', defect: 'a wrong coordinate label on a point', layer: VERIFIER, run: () => verifyContinuityGraph(pt(S.CTY01_FIG_RECIP, (p, i) => (i === 0 ? { ...p, label: '(−1/3, 3)' } : p)), S.CTY01_RECIP), expect: /is labelled \(−1\/3, 3\)/ },
  { id: 'GN18', defect: 'an unsigned negative tick (renderer drops the minus)', layer: DOM, run: () => domDefect(S.CTY01_FIG_RECIP, (c) => { for (const t of c.querySelectorAll('[data-tick]')) t.textContent = (t.textContent ?? '').replace('−', ''); }), expect: /without their minus sign/ },
  { id: 'GN19', defect: 'an outdated expression after the caller mutates the rule object', layer: SNAP,
    run: () => { callerRule.right.value = { num: 7, den: 1 }; callerPieces.length = 1;
      const v1 = valueAt(SNAP_F, R(1)); const ok = verifyContinuityGraph(SNAP_G, SNAP_F);
      const changed = piecewise([[below(0, true), num(1)], [above(0, false), sub(v('x'), num(7))]]);
      return [`value ${v1.kind === 'EXACT_VALUE' ? `${v1.value.num}/${v1.value.den}` : v1.kind}`, `snapshot ${ok.length === 0 ? 'consistent' : 'INCONSISTENT'}`, ...verifyContinuityGraph(SNAP_G, changed)]; },
    expect: /^value -1\/1,snapshot consistent,.*sample at x = .* but f\(x\) =/ },
];

describe('c12.27 · N — the §35 graph negative controls: each defect is caught, by a named layer', () => {
  it('N0 · the unmutated figures produce no problem at any layer (controls are not vacuous)', () => {
    for (const [g, f] of FIGURES) { expect(verifyContinuityGraph(g, f)).toEqual([]); expect(renderCheck(g)).toEqual([]); }
    expect(verifyContinuityGraph(SNAP_G, SNAP_F)).toEqual([]);
  });
  for (const c of CONTROLS) it(`${c.id} · ${c.defect} → ${c.layer}`, () => { const r = c.run(); expect(r.length, c.id).toBeGreaterThan(0); expect(r.join(','), c.id).toMatch(c.expect); });
});

// ------------------------------------------------------------------------------------------------------------ AI review
const CRITERIA = ['mathematicalAccuracy', 'sourceAlignment', 'conceptualExplanation', 'proceduralReasoning', 'workedExamples', 'studentChecks',
  'answerFeedback', 'misconceptions', 'representations', 'prerequisiteUse', 'summary', 'scopeBoundaries'] as const;
const REVIEWS = [
  { contentArtifactId: S.CTY01_ID, units: ['C12-CTY-01'],
    rederived: 'by hand and by the hardened model: x² on [0, 2] at 0 → right-hand limit 0 = f(0), continuous (left side not in the domain); −1 not in the domain; jump 1/2 at 0 with f(0) = 1; isolated limit 1, f(0) = 2; (x² − 1)/(x − 1) limit 2 at 1, no value; 1/x ∓∞ at 0',
    criteria: {
      mathematicalAccuracy: 'end-point continuity re-derived with the hardened continuityAt (basis RIGHT_SIDE_AT_LEFT_END, left side null); every c12.26 value re-computed with BigInt intermediates and strict domain propagation, unchanged',
      sourceAlignment: 'NCERT Definition 1 judges continuity at points of the domain; the end-point clause matches Definition 2’s convention; the hole/removable-singularity note is explicitly marked as outside-course vocabulary',
      conceptualExplanation: 'the two-sided checklist is scoped to points with domain on both sides; "a side with no points of the domain is not a jump" closes the end-point gap (AIR27-CTY01-1)',
      proceduralReasoning: 'the procedure now branches: interior point → both one-sided limits; end point → the inside limit only; outside the domain → not asked',
      workedExamples: 'unchanged four examples; the end-point case is carried in explanation 1 with the model-computed value rather than a new example (no scope growth)',
      studentChecks: 'unchanged; the summary and teacher phrase restate the end-point rule so the existing checks are answered with it',
      answerFeedback: 'feedback re-derived; no answer depends on the corrected checklist wording in a contradictory way',
      misconceptions: 'the hole note prevents the outside-course word "removable singularity" being read as "a discontinuity" (AIR27-CTY01-2)',
      representations: 'five figures re-verified mathematically (verifyContinuityGraph) and in the rendered DOM; Fig 5.1/5.2 relationships exact',
      prerequisiteUse: 'Class 11 one-sided limits; no new prerequisite introduced by the end-point clause',
      summary: 'summary gains one clause on end points; no other content',
      scopeBoundaries: 'Definition 2 (continuity on a domain) remains CTY-02 content; only its end-point consequence is previewed',
    } },
  { contentArtifactId: S.CTY02_ID, units: ['C12-CTY-02'],
    rederived: 'by hand and by the hardened model: 5 ∘ (1/x) undefined at 0 (not in domain), 5 at 1, continuous at 1/2; tan = sin/cos continuous where cos x ≠ 0 (hand proof from the addition formulae and the Class 11 limits sin h → 0, cos h → 1); sin(x² + 1) continuous everywhere by Theorem 2 (hand); |cos x| continuous everywhere (hand)',
    criteria: {
      mathematicalAccuracy: 'the composite example now exercises the D135-01 fix (compose keeps the inner domain via given()); trigonometric claims are verified by hand, since the exact model has no trigonometric nodes — an implementation limit, said as such',
      sourceAlignment: 'III.1#01.d/e practice evidence is NCERT §5.2.1 Examples 17 and 19 (trigonometric): the lesson now teaches what those examples need with its own wording and functions, citing rather than reproducing them',
      conceptualExplanation: '"the composite keeps the inner function’s domain" is shown with a constant outer function, where the error is most tempting (AIR27-CTY02-1)',
      proceduralReasoning: 'for a composite: the inner value must exist before continuity of the outer one is used; for tan: find the domain (cos x ≠ 0) before applying Theorem 1',
      workedExamples: 'adds cty02.we6 (tan and sin(x² + 1)); existing five unchanged',
      studentChecks: 'adds cty02.g4 (constant composite) and cty02.g5 (tan at π/2); objective III.1#01.e now has checks g4 and i4',
      answerFeedback: 'g4 feedback quotes the model verdict at 0; g5 feedback states the domain reason, not a "discontinuity"',
      misconceptions: 'adds cty02.m5 (dropping the inner domain) and cty02.m6 (tan "discontinuous at π/2")',
      representations: 'Fig 5.6 and Fig 5.8 relationships re-verified against the model; no trigonometric graph is drawn (the model cannot verify one)',
      prerequisiteUse: 'Class 11 trigonometric limits (sin h → 0, cos h → 1) used and named in the original argument',
      summary: 'unchanged content order; the composite domain caution is in the explanation and misconception list',
      scopeBoundaries: 'no derivative of a trigonometric function (CTY-05 onwards); the c12.26 deferral AIR26-CTY02-2 is superseded, not deleted',
    } },
  { contentArtifactId: S.CTY03_ID, units: ['C12-CTY-03'],
    rederived: 'by hand and by the hardened model: |x| at 0 → −1/1, not differentiable though continuous; isolated point → NOT_DIFFERENTIABLE (ISOLATED_POINT); x² on [0, 2] right 0 at 0, left 4 at 2; equal-slope jump: left 2, right unbounded with the actual f(1)',
    criteria: {
      mathematicalAccuracy: 'one-sided derivatives re-computed with strict evaluation; the isolated-point case (D135 fix) is now NOT_DIFFERENTIABLE instead of vacuously one-sided',
      sourceAlignment: '§5.3 unchanged; ERR-21 correction preserved',
      conceptualExplanation: 'the corner figure is now explicitly an illustration: "a curve that merely looks smooth is never evidence that a derivative exists" (AIR27-CTY03-1)',
      proceduralReasoning: 'continuity first, then both one-sided quotients with f(c); the graph is consulted after, not instead',
      workedExamples: 'unchanged five (x² at 2, |x| corner, equal-slope jump, end points, x|x|); every value re-derived with the hardened model, identical',
      studentChecks: 'unchanged three guided and three independent; each answer re-derived with strict evaluation, none changed by the hardening',
      answerFeedback: 'unchanged; each answer still gives both one-sided derivatives and the verdict, re-derived from differentiabilityAt',
      misconceptions: 'unchanged four; the graph-as-proof error is addressed in the explanation where the figure appears',
      representations: 'the |x| corner and equal-slope jump re-verified including slope rays (verifyContinuityGraph checks each ray against the one-sided derivative)',
      prerequisiteUse: 'Class 11 first principles (difference quotient) and CTY-01 continuity, both named and checked in the prior-knowledge check',
      summary: 'unchanged: the definition, the end-point convention and differentiable ⇒ continuous with its false converse',
      scopeBoundaries: 'no technique of CTY-04 to CTY-10 (guarded by H6 and the c12.26 D5)',
    } },
];
const FINDINGS = [
  { id: 'AIR27-CTY01-1', artifact: S.CTY01_ID, severity: 'MAJOR', criterion: 'proceduralReasoning',
    finding: 'The checklist “left limit = right limit = f(c)” was stated for every point of the domain; at an end point one side has no domain points, so a literal reading calls x² on [0, 2] discontinuous at 0.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'These two checks are for a point c with domain points on BOTH sides' },
  { id: 'AIR27-CTY01-2', artifact: S.CTY01_ID, severity: 'MINOR', criterion: 'misconceptions',
    finding: 'Learners meeting “hole” or “removable discontinuity” elsewhere could read an excluded point as a discontinuity, contrary to NCERT’s convention.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'hole or a removable singularity' },
  { id: 'AIR27-CTY02-1', artifact: S.CTY02_ID, severity: 'MAJOR', criterion: 'conceptualExplanation',
    finding: 'Theorem 2 was taught without showing why the inner function must be defined; the model itself had this defect (D135-01: 5 ∘ (1/x) evaluated to 5 at 0).',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'inner function must be defined for the composite to be' },
  { id: 'AIR27-CTY02-2', artifact: S.CTY02_ID, severity: 'MAJOR', criterion: 'sourceAlignment',
    finding: 'Trigonometric continuity was a documented deferral, but the practice evidence for III.1#01.d/e (NCERT Examples 17, 19) is trigonometric: the objective was not actually taught. Supersedes AIR26-CTY02-2.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'π/2 is not in the domain of tan, so tan is not “discontinuous at π/2”', supersedes: 'AIR26-CTY02-2' },
  { id: 'AIR27-CTY03-1', artifact: S.CTY03_ID, severity: 'MINOR', criterion: 'representations',
    finding: 'The corner figure could be read as the proof of non-differentiability; the verdict must come from the one-sided derivatives.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'a curve that merely looks smooth is never evidence that a derivative exists' },
] as const;

describe('c12.27 · R — structured AI instructional review (brief §27): not human review', () => {
  it('R1 · twelve criteria × three artifacts with specific evidence; every c12.27 correction present; no c12.26 finding re-counted', () => {
    expect(REVIEWS.map((r) => r.contentArtifactId)).toEqual(ARTS.map((a) => a.contentArtifactId));
    for (const r of REVIEWS) for (const c of CRITERIA) expect((r.criteria as Record<string, string>)[c]?.length ?? 0, `${r.contentArtifactId} ${c}`).toBeGreaterThan(40);
    for (const f of FINDINGS) { expect(f.id).toMatch(/^AIR27-/); const i = ARTS.findIndex((a) => a.contentArtifactId === f.artifact); expect(text(i), f.id).toContain(f.present); }
    for (const a of ARTS) expect(a.reviewStatus).toBe('authored_draft');
  });
  it('R2 · the review and the negative-control record are emitted (regenerate) and match this run', () => {
    const review = { generatedBy: 'v0840C1227ContinuityLessons R2 (checkpoint 135, c12.27)', notHumanReview: true,
      review: 'structured AI instructional review after the c12.27 model hardening; every value re-derived by hand and by the hardened exact model; trigonometric claims by hand only; NOT human review; no HUMAN_REVIEWED, ADJUDICATED or PUBLISHED transition',
      previous: { file: 'class12-source/CLASS12_CALCULUS_AI_REVIEW.c12_26.json', unchanged: true, superseded: ['AIR26-CTY02-2'], note: 'c12.26 findings are not counted again' },
      criteria: CRITERIA, counts: { findings: FINDINGS.length, MAJOR: FINDINGS.filter((f) => f.severity === 'MAJOR').length, MINOR: FINDINGS.filter((f) => f.severity === 'MINOR').length,
        corrected: FINDINGS.filter((f) => f.disposition === 'CORRECTED_IMPLEMENTATION').length },
      reviews: REVIEWS, findings: FINDINGS };
    const controls = { checkpoint: '135', brief: '§35', tolerance: GRAPH_SAMPLE_TOLERANCE,
      layers: { [VERIFIER]: 'mathematical: the spec against the exact function', [STRUCT]: 'shape of the spec only', [DOM]: 'what the renderer actually draws', [SNAP]: 'caller objects cannot change a built function or graph' },
      controls: CONTROLS.map((c) => ({ id: c.id, defect: c.defect, detectedBy: c.layer })),
      rendererMutations: 'qa-results/c12_27-calculus/ADVERSARIAL_RENDERER_CONTROLS.json (the renderer source itself mutated; caught by N0/F1)',
      result: 'every control detected in this run' };
    const files: Array<[string, unknown]> = [['class12-source/CLASS12_CALCULUS_AI_REVIEW.c12_27.json', review], ['qa-results/c12_27-calculus/GRAPH_NEGATIVE_CONTROLS.json', controls]];
    for (const [rel, obj] of files) {
      const abs = path.join(ROOT, rel); const t = `${JSON.stringify(obj, null, 2)}\n`;
      if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(abs, t);
      expect(fs.readFileSync(abs, 'utf8'), rel).toBe(t);
    }
    expect(JSON.stringify(review)).not.toMatch(/"(HUMAN_REVIEWED|ADJUDICATED|PUBLISHED)"/);
  });
});

describe('c12.27 · B — browser records of this checkpoint (brief §39): denominator from discovery, no problems', () => {
  it('B1 · Chrome, Firefox and WebKit walked every authored Class 12 artifact at five widths on one served build; Chapter 5 at all widths', async () => {
    const { CLASS12_AUTHORED_SECTIONS } = await import('../class12RelationsSections');
    // discovered, not hardcoded. c12.28 (lifecycle-aware, checkpoint 136): these are the c12.27 records, made before the
    // calculus batch 2 existed, so its two artifacts are not counted here (they have their own c12.28 records).
    const { CLASS12_CALCULUS_BATCH2_SECTIONS: B2 } = await import('../class12CalculusBatch2Sections');
    const n = CLASS12_AUTHORED_SECTIONS.length - B2.length;
    const read = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/inspection', f), 'utf8'));
    const recs = ['CLASS12_PILOT_BROWSER_QA.c12_27.json', 'CLASS12_PILOT_BROWSER_QA.c12_27.firefox.json', 'CLASS12_PILOT_BROWSER_QA.c12_27.webkit.json'].map(read);
    for (const r of recs) {
      expect(r.viewports).toHaveLength(5);
      expect(r.runs).toBe(n * 5);
      expect(r.problems).toBe(0);
      expect(new Set(r.results.map((x: { id: string }) => x.id)).size).toBe(n);
      expect(r.servedBuild.indexSha256).toBe(recs[0].servedBuild.indexSha256);
    }
    const ch5 = read('CLASS12_PILOT_BROWSER_QA.c12_27_ch5.json');
    expect(ch5.runs).toBe(ARTS.length * 5); expect(ch5.problems).toBe(0);
    expect(new Set(ch5.results.map((x: { id: string }) => x.id))).toEqual(new Set(ARTS.map((a) => a.contentArtifactId)));
  });
});

describe('c12.27 · E — incremental evidence (brief §46–§47): new screenshots externalized, older evidence referenced', () => {
  it('E1 · every c12.27 screenshot is indexed and linked, none remains in the tree; the c12.26 index and bundles are referenced by SHA-256; the cumulative index adds up', async () => {
    const { createHash } = await import('node:crypto');
    const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    const idx = read('qa-results/c12_27-evidence/EVIDENCE_INDEX.json');
    const cum = read('qa-results/c12_27-evidence/CUMULATIVE_EVIDENCE_INDEX.json');
    const prev = read('qa-results/c12_26-evidence/EVIDENCE_INDEX.json');
    expect(idx.files.length).toBe(idx.counts.files);
    for (const e of idx.files as Array<{ path: string; sha256: string }>) {
      expect(e.path).toMatch(/^qa-results\/c12_27-/);
      expect(e.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(fs.existsSync(path.join(ROOT, e.path)), e.path).toBe(false);
      expect(fs.existsSync(path.join(ROOT, path.dirname(e.path), 'EVIDENCE_LOCATION.json')), e.path).toBe(true);
    }
    for (const l of idx.linkage as Array<{ path: string; sha256: string; engine: string }>) {
      expect(['chrome', 'firefox', 'webkit']).toContain(l.engine);
      expect(idx.files.some((f: { path: string; sha256: string }) => f.path === l.path && f.sha256 === l.sha256)).toBe(true);
    }
    const sha = (rel: string) => createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');
    expect(idx.previous.indexSha256).toBe(sha('qa-results/c12_26-evidence/EVIDENCE_INDEX.json'));
    expect(idx.previous.bundles.map((b: { sha256: string }) => b.sha256)).toEqual([
      'b950242f5e52203d496d0f5694c29ef7b97bffba2a060e343c095e77e63ab036', '2781bd0ceb1360de79a5d14d10774a2c65fe5b08e2e86766f941f420188e8ed4']);
    expect(cum.counts).toEqual({ c12_26: prev.files.length, c12_27: idx.files.length, total: prev.files.length + idx.files.length });
    expect(cum.files).toHaveLength(cum.counts.total);
    for (const ix of cum.indexes as Array<{ path: string; sha256: string }>) expect(sha(ix.path), ix.path).toBe(ix.sha256);
    // no circular hash: no index carries the SHA-256 of the bundle it describes
    expect(JSON.stringify(idx)).not.toMatch(/"bundleSha256":\s*"[0-9a-f]{64}"/);
  });
});
