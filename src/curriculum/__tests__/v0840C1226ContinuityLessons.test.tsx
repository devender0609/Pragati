// v0.84.0-c12.26 checkpoint 134 — the calculus pilot lessons (CTY-01, CTY-02; CTY-03 in Stage C) and the continuity graph.
// The lessons quote the exact model; the graphs are derived from it. These tests re-derive what the lessons and graphs
// say from continuity.ts and check that nothing internal (expression nodes, Rationals, error codes) reaches a learner.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import * as S from '../class12ContinuitySections';
import { type ContinuityGraphSpec, validateContinuityGraph } from '../continuityFigures';
import { type RealFn, valueAt, oneSidedLimit, continuityAt, differentiabilityAt, oneSidedDerivative } from '../continuity';
import { exact, rCompare, type Rational } from '../exactRational';
import { ContinuityGraphFigure } from '../../features/learn/ContinuityGraphFigure';
import { validateVisual, type VisualSpec } from '../visualSpecification';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import { artifactText, ROOT } from './helpers/class12PilotLedger';

const ARTS = S.CLASS12_CONTINUITY_SECTIONS;
const FIGURES: Array<[ContinuityGraphSpec, RealFn]> = [
  [S.CTY01_FIG_JUMP, S.CTY01_JUMP], [S.CTY01_FIG_ISOLATED, S.CTY01_ISOLATED], [S.CTY01_FIG_RECIP, S.CTY01_RECIP],
  [S.CTY01_FIG_THREE, S.CTY01_THREE_CASE], [S.CTY01_FIG_HOLE, S.CTY01_HOLE], [S.CTY02_FIG_GAP, S.CTY02_GAP], [S.CTY02_FIG_GIF, S.CTY02_GIF],
  [S.CTY03_FIG_ABS, S.CTY03_ABS], [S.CTY03_FIG_JUMP, S.CTY03_JUMP_SAME_SLOPE],
];
const ratOf = (text: string): Rational => { const t = text.replace('−', '-'); const [n, d] = t.split('/'); return exact(Number(n), d ? Number(d) : 1); };

/** Independent check of a graph against the model: every point's kind, and every break. Returns the problems found. */
export function graphAgainstModel(g: ContinuityGraphSpec, f: RealFn): string[] {
  const out: string[] = [];
  for (const p of g.points) {
    const x = ratOf(p.xText), y = ratOf(p.yText); const v = valueAt(f, x);
    const filled = v.kind === 'EXACT_VALUE' && rCompare(v.value, y) === 0;
    if ((p.kind === 'filled') !== filled) out.push(`point (${p.xText}, ${p.yText}) is ${p.kind} but the model says ${filled ? 'filled' : 'open'}`);
    if (p.kind === 'open') {
      const near = (['left', 'right'] as const).some((s) => { const L = oneSidedLimit(f, x, s); return L.kind === 'FINITE' && rCompare(L.value, y) === 0; });
      if (!near && !(v.kind === 'EXACT_VALUE')) out.push(`open circle (${p.xText}, ${p.yText}) is not a one-sided limit`);
    }
  }
  for (const z of g.breaks) for (const b of g.branches) if (b.from < z - 1e-9 && b.to > z + 1e-9) out.push(`branch joined across ${z}`);
  // at every break where f has a value inside the window, that value must be drawn as a filled dot (the ERR-20 defect)
  for (const z of g.breaks) {
    const zr = exact(Math.round(z * 6), 6); const v = valueAt(f, zr);
    if (v.kind !== 'EXACT_VALUE') continue;
    const y = v.value.num / v.value.den; if (y < g.window.yMin || y > g.window.yMax) continue;
    if (!g.points.some((p) => p.kind === 'filled' && Math.abs(p.x - z) < 1e-12 && Math.abs(p.y - y) < 1e-12)) out.push(`value at ${z} not drawn`);
  }
  // every discontinuity and every excluded point inside the window must be a break
  for (let k = Math.ceil(g.window.xMin * 6); k <= Math.floor(g.window.xMax * 6); k++) {
    const c = exact(k, 6); const verdict = continuityAt(f, c).verdict;
    if ((verdict === 'DISCONTINUOUS' || verdict === 'NOT_IN_DOMAIN') && c.num / c.den > g.window.xMin && c.num / c.den < g.window.xMax
      && !g.breaks.some((z) => Math.abs(z - c.num / c.den) < 1e-12)) out.push(`no break at ${c.num}/${c.den} (${verdict})`);
  }
  return out;
}

describe('c12.26 · G — the continuity graph is the model drawn', () => {
  it('G1 · every figure validates and agrees with the model: filled iff f(x) = y, open only at a one-sided limit, a break at every discontinuity', () => {
    for (const [g, f] of FIGURES) {
      expect(validateContinuityGraph(g), g.id).toEqual([]);
      expect(validateVisual(g as unknown as VisualSpec), g.id).toEqual([]);
      expect(graphAgainstModel(g, f), g.id).toEqual([]);
    }
  });
  it('G2 · the required relationships: Fig 5.1 jump, Fig 5.2 isolated value, Fig 5.5 value drawn (ERR-20), reciprocal with (−1/3, −3) (ERR-19), the hole', () => {
    const pts = (g: ContinuityGraphSpec) => g.points.map((p) => `${p.kind}(${p.xText},${p.yText})`).sort();
    expect(pts(S.CTY01_FIG_JUMP)).toEqual(['filled(0,1)', 'open(0,2)']);
    expect(pts(S.CTY01_FIG_ISOLATED)).toEqual(['filled(0,2)', 'open(0,1)']);
    expect(pts(S.CTY01_FIG_THREE)).toEqual(['filled(1,0)', 'open(1,3)', 'open(1,−1)']);
    expect(pts(S.CTY01_FIG_HOLE)).toEqual(['open(1,2)']);
    expect(S.CTY01_FIG_RECIP.points.find((p) => p.xText === '−1/3')).toMatchObject({ yText: '−3', kind: 'filled', label: '(−1/3, −3)' });
    expect(S.CTY01_FIG_RECIP.points.some((p) => p.x === 0)).toBe(false);
    expect(S.CTY01_FIG_RECIP.asymptotes).toEqual([0]);
  });
  it('G3 · rendered: one polyline per branch, circles carry their exact kind, negative ticks are signed, the piecewise definition has a brace', () => {
    for (const [g] of FIGURES) {
      const { container, unmount } = render(<ContinuityGraphFigure spec={g} />);
      expect(container.querySelectorAll('polyline')).toHaveLength(g.branches.length);
      const circles = [...container.querySelectorAll('circle[data-point]')].map((c) => `${c.getAttribute('data-kind')}(${c.getAttribute('data-point')})`).sort();
      expect(circles).toEqual(g.points.map((p) => `${p.kind}(${p.xText},${p.yText})`).sort());
      const ticks = [...container.querySelectorAll('[data-tick]')].map((t) => t.textContent ?? '');
      for (const t of ticks) expect(t, g.id).toMatch(/^(−\d+|\d+)$/);
      expect(ticks.some((t) => t.startsWith('−'))).toBe(true);
      if (g.definition.length > 1) expect(container.querySelector('[data-brace]')).not.toBeNull();
      expect(container.textContent).not.toMatch(/\[object|NaN|undefined|Infinity/);
      unmount();
    }
  });
});

describe('c12.26 · L — the lessons quote the model', () => {
  it('L1 · CTY-01 and CTY-02 are authored drafts of their own units only; no unit beyond CTY-03 is taught', () => {
    for (const a of ARTS) {
      expect(a.reviewStatus).toBe('authored_draft');
      for (const u of a.canonicalUnitIds ?? []) expect(u).toMatch(/^C12-CTY-0[1-3]$/);
    }
    // c12.28 (lifecycle-aware, checkpoint 136): OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2 adds exactly CTY-04 and CTY-09 (in their
    // own artifacts, class12CalculusBatch2Sections.ts); CTY-05..08 and CTY-10 are still taught nowhere. c12.26 form: /^C12-CTY-(0[4-9]|10)$/ → [].
    expect(CLASS12_AUTHORED_SECTIONS.flatMap((a) => a.canonicalUnitIds ?? []).filter((u) => /^C12-CTY-(0[5-8]|10)$/.test(u))).toEqual([]);
    expect([...new Set(CLASS12_AUTHORED_SECTIONS.flatMap((a) => a.canonicalUnitIds ?? []).filter((u) => /^C12-CTY-0[49]$/.test(u)))].sort()).toEqual(['C12-CTY-04', 'C12-CTY-09']);
  });
  it('L2 · domain preservation: the cancelled rule keeps the excluded point out; the lesson says the limit is 2 and the value does not exist', () => {
    expect(valueAt(S.CTY01_HOLE, 1).kind).toBe('UNDEFINED');
    expect(valueAt(S.CTY01_HOLE_CANCELLED.restricted, 1).kind).toBe('UNDEFINED');
    const t = artifactText(ARTS[0]).replace(/ /g, ' ');
    expect(t).toContain('so the limit at 1 is 2');
    expect(t).toContain('Continuity at c is asked only when c is in the domain of f');
    expect(t).not.toMatch(/1 is a point of discontinuity|discontinuous at 1 because it is undefined/);
  });
  it('L3 · no internal representation reaches a learner (expression nodes, Rationals, error codes, verdict tokens)', () => {
    for (const a of ARTS) {
      const t = JSON.stringify({ ...a, source: null });
      expect(t, a.contentArtifactId).not.toMatch(/"op":|"num":|"den":|BigInt|\[object |NaN|UNSUPPORTED|REPRESENTATION_LIMIT|NOT_IN_DOMAIN|DOES_NOT_EXIST|NOT_DEFINED_NEAR|ExprError|PIECEWISE_OVERLAP/);
    }
  });
  it('L4 · the sufficiency counterexample is stated and confirmed: [x] and −[x] are not continuous at 1, their sum is', () => {
    expect(continuityAt(S.CTY02_GIF, 1).verdict).toBe('DISCONTINUOUS');
    expect(continuityAt(S.CTY02_NEG_GIF, 1).verdict).toBe('DISCONTINUOUS');
    expect(continuityAt(S.CTY02_GIF_SUM, 1).verdict).toBe('CONTINUOUS');
    expect(S.certifiedByAlgebra(S.CTY02_GIF_SUM)).toBe(false);
    expect(artifactText(ARTS[1])).toContain('sufficient condition, not a necessary one');
  });
  it('L5 · corrections are labelled PRAGATI_PROPOSED and never called official NCERT errata; the ERR-19 tick question stays UNRESOLVED', () => {
    const notes = ARTS[0].teacher.teachingNotes.join(' ');
    expect(notes).toContain('UNRESOLVED');
    expect((notes.match(/PRAGATI_PROPOSED correction, not an official NCERT erratum/g) ?? []).length).toBe(2);
    for (const a of ARTS) expect(JSON.stringify(a)).not.toMatch(/official (NCERT )?(erratum|correction) (is|was) (issued|published)|NCERT has corrected/i);
  });
});

describe('c12.26 · N — graph negative controls (brief §28): each defect is caught, and by which layer', () => {
  const flip = (g: ContinuityGraphSpec, i: number): ContinuityGraphSpec => ({ ...g, points: g.points.map((p, j) => (j === i ? { ...p, kind: p.kind === 'filled' ? 'open' as const : 'filled' as const } : p)) });
  it('N1 · open and filled swapped at the jump → model consistency (graphAgainstModel)', () => {
    expect(graphAgainstModel(flip(S.CTY01_FIG_JUMP, 0), S.CTY01_JUMP).join(' ')).toMatch(/is open but the model says filled|is filled but the model says open/);
  });
  it('N2 · the two parts of the jump joined into one branch → structural validator (validateContinuityGraph)', () => {
    const g = S.CTY01_FIG_JUMP; const joined = { ...g, branches: [{ from: g.branches[0].from, to: g.branches[1].to, points: [...g.branches[0].points, ...g.branches[1].points] }] };
    expect(validateContinuityGraph(joined).join(' ')).toMatch(/joined across the break/);
  });
  it('N3 · the break itself removed and the parts joined → model consistency (a discontinuity with no break)', () => {
    const g = S.CTY01_FIG_THREE; // a vertical jump segment drawn at x = 1 would be caught structurally; this control joins the parts without one
    const joined = { ...g, breaks: [], branches: [{ from: g.branches[0].from, to: g.branches[1].to, points: [...g.branches[0].points, ...g.branches[1].points.slice(1)] }] };
    expect(validateContinuityGraph(joined)).toEqual([]);
    expect(graphAgainstModel(joined, S.CTY01_THREE_CASE).join(' ')).toMatch(/no break at 1\/1|no break at 6\/6/);
  });
  it('N4 · the value f(1) = 0 left undrawn, as printed (ERR-20) → model consistency', () => {
    const g = S.CTY01_FIG_THREE; const printed = { ...g, points: g.points.filter((p) => p.kind !== 'filled') };
    expect(graphAgainstModel(printed, S.CTY01_THREE_CASE).join(' ')).toMatch(/value at 1 not drawn/);
  });
  it('N5 · a filled dot drawn at an excluded point (the hole filled in) → model consistency', () => {
    expect(graphAgainstModel(flip(S.CTY01_FIG_HOLE, 0), S.CTY01_HOLE).join(' ')).toMatch(/is filled but the model says open/);
  });
  it('N6 · a branch drawn right to left / a malformed point → structural validator', () => {
    const g = S.CTY02_FIG_GAP;
    expect(validateContinuityGraph({ ...g, branches: [{ ...g.branches[0], points: [...g.branches[0].points].reverse() }] }).join(' ')).toMatch(/left to right/);
    expect(validateContinuityGraph({ ...g, points: [{ ...g.points[0], y: Number.NaN }] }).join(' ')).toMatch(/malformed point/);
  });
});

describe('c12.26 · D — CTY-03 differentiability quotes the model (brief §17–§19)', () => {
  it('D1 · fixtures E and F; the corner graph shows slopes −1 and 1 at a filled origin', () => {
    expect(differentiabilityAt(S.CTY03_SQUARE, 2)).toMatchObject({ verdict: 'DIFFERENTIABLE', derivative: { num: 4, den: 1 } });
    expect(differentiabilityAt(S.CTY03_ABS, 0)).toMatchObject({ verdict: 'NOT_DIFFERENTIABLE', because: 'ONE_SIDED_DERIVATIVES_DIFFER' });
    expect(S.CTY03_FIG_ABS.slopes.map((r) => `${r.side}${r.slopeText}`).sort()).toEqual(['left−1', 'right1']);
    expect(S.CTY03_FIG_ABS.points).toEqual([expect.objectContaining({ xText: '0', yText: '0', kind: 'filled' })]);
  });
  it('D2 · the jump with matching formula slopes uses the actual f(1): not differentiable, right quotient unbounded', () => {
    expect(oneSidedDerivative(S.CTY03_JUMP_SAME_SLOPE, 1, 'left')).toMatchObject({ kind: 'FINITE', value: { num: 2, den: 1 } });
    expect(oneSidedDerivative(S.CTY03_JUMP_SAME_SLOPE, 1, 'right')).toMatchObject({ kind: 'INFINITE_SLOPE' });
    expect(differentiabilityAt(S.CTY03_JUMP_SAME_SLOPE, 1).verdict).toBe('NOT_DIFFERENTIABLE');
    expect(artifactText(ARTS[2])).toContain('matching formula slopes do not repair a jump');
  });
  it('D3 · end points (ERR-21 corrected): right derivative at a, left at b; the printed swapped wording is not copied', () => {
    expect(differentiabilityAt(S.CTY03_CLOSED, 0)).toMatchObject({ verdict: 'DIFFERENTIABLE_ONE_SIDED', side: 'right' });
    expect(differentiabilityAt(S.CTY03_CLOSED, 2)).toMatchObject({ verdict: 'DIFFERENTIABLE_ONE_SIDED', side: 'left' });
    const t = artifactText(ARTS[2]);
    expect(t).toContain('at the left end point a only the right-hand derivative is used, and at the right end point b only the left-hand derivative');
    expect(t).not.toMatch(/nothing but left hand derivative and right hand derivative/);
  });
  it('D4 · Theorem 3 holds for every function the lesson uses: differentiable ⇒ continuous; and the converse fails for |x|', () => {
    const fns: Array<[RealFn, number]> = [[S.CTY03_SQUARE, 2], [S.CTY03_ABS, 0], [S.CTY03_CORNER, 1], [S.CTY03_JUMP_SAME_SLOPE, 1], [S.CTY03_XABSX, 0], [S.CTY03_G1, 1], [S.CTY03_G2, 0], [S.CTY03_I1, 1], [S.CTY03_I2, -2], [S.CTY03_I3, 0]];
    for (const [f, c] of fns) {
      const d = differentiabilityAt(f, c);
      if (d.verdict === 'DIFFERENTIABLE') expect(continuityAt(f, c).verdict).toBe('CONTINUOUS');
    }
    expect(continuityAt(S.CTY03_ABS, 0).verdict).toBe('CONTINUOUS');
  });
  it('D5 · CTY-03 teaches no technique of CTY-04 onwards (no chain, implicit, logarithmic or parametric differentiation)', () => {
    // c12.28 (lifecycle-aware): CTY-04 now exists, so CTY-03's closing pointer names it ("Next: … the chain rule
    // (§5.3.1, C12-CTY-04) …"). A pointer to the next unit is not teaching: the guard now scans everything except that
    // one sentence, and pins the sentence to be a forward pointer and nothing more.
    const next = ARTS[2].nextStep;
    expect(next).toMatch(/^Next: .*\(§5\.3\.1, C12-CTY-04\)/);
    expect(next).not.toMatch(/implicit(ly)? differentiat|logarithmic differentiation|parametric|second derivative|d²y|dy\/dx|du\/dx/i);
    const t = artifactText(ARTS[2]).replace(next, '');
    expect(t).not.toMatch(/chain rule|implicit(ly)? differentiat|logarithmic differentiation|parametric|second derivative|d²y/i);
  });
});

// ---------------------------------------------------------------------------------------------------------------- AI review
const CRITERIA = ['mathematicalAccuracy', 'sourceAlignment', 'conceptualExplanation', 'proceduralReasoning', 'workedExamples', 'studentChecks',
  'answerFeedback', 'misconceptions', 'representations', 'prerequisiteUse', 'summary', 'scopeBoundaries'] as const;
const REVIEWS = [
  { contentArtifactId: S.CTY01_ID, units: ['C12-CTY-01'],
    rederived: 'by hand and by the model: jump at 0 → left 1, right 2, f(0) = 1; isolated → limit 1, f(0) = 2; (x² − 1)/(x − 1) → limit 2 at 1, no value; 1/x → −∞ / +∞ at 0; three-case → 3, −1, f(1) = 0; we1 3/3/3; we2 1/1/3; we3 −1/1; we4 limit 4 at 2, value 5 at 3; g1 1/1/1; g2 [x] 1|2 at 2, 2 at 5/2; g3 k = 2; i1 0/0/0; i2 −∞/+∞; i3 2/2 vs 1',
    criteria: {
      mathematicalAccuracy: 'every value, limit and verdict is computed by continuityAt/oneSidedLimit/valueAt and re-derived by hand; +∞/−∞ are never treated as real limits',
      sourceAlignment: '§5.1–§5.2, Definition 1 and the Fig 5.1–5.5 relationships; Fig 5.3 and Fig 5.5 redrawn (ERR-19, ERR-20) as PRAGATI_PROPOSED corrections; no NCERT example reproduced',
      conceptualExplanation: 'continuity is defined by limits, not the pen picture; defined ≠ continuous; a point outside the domain is not a discontinuity',
      proceduralReasoning: 'domain first, then each one-sided limit with the case that applies, then compare with f(c) — corrected wording (AIR26-CTY01-1)',
      workedExamples: 'four: continuous boundary, limit ≠ value, jump that no value repairs, excluded point with a limit',
      studentChecks: 'three guided (one with a parameter) and three independent, each with its rationale from the model',
      answerFeedback: 'every answer states the verdict and the three quantities that decide it',
      misconceptions: 'six: defined ⇒ continuous; one side only; cancelling away the excluded point; outside-domain discontinuity; table as proof; ∞ as a value',
      representations: 'five model-drawn graphs (filled/open points exact, no branch across a break); signed negative ticks; brace definitions',
      prerequisiteUse: 'Class 11 one-sided limits and limits of rational functions, named and checked in the prior-knowledge check',
      summary: 'restates the test and the three cautions without new content',
      scopeBoundaries: 'continuity on a domain and the algebra rules deferred to CTY-02; differentiability to CTY-03',
    } },
  { contentArtifactId: S.CTY02_ID, units: ['C12-CTY-02'],
    rederived: 'by hand and by the model: x³ − 2x + 5 continuous everywhere; (x + 1)/(x² − 4) excluded −2, 2; glued x²/2x − 1 at 1 → 1/1/1; [x] and −[x] discontinuous at 1, sum continuous; |2 − |x|| continuous; x² on [0, 2] one-sided at 0 and 2; g1 everywhere; g2 3/3/3; g3 1 excluded; i2 left 1, value 0 at 2; i3 ±3 excluded; i4 2 excluded',
    criteria: {
      mathematicalAccuracy: 'Theorem 1 stated with g(c) ≠ 0; the sufficiency counterexample confirmed directly by the checker while the algebra certificate is not certified',
      sourceAlignment: '§5.2 Definition 2 with the end-point convention and §5.2.1 Theorems 1–2; trigonometric Examples 17–18 cited, not computed (documented deferral)',
      conceptualExplanation: 'continuity "on the domain"; rules are sufficient, not necessary; rules say nothing at boundaries of a case rule',
      proceduralReasoning: 'name the domain, decompose into + − × ÷ ∘, check case boundaries with one-sided limits; end-point wording corrected (AIR26-CTY02-1)',
      workedExamples: 'five: polynomial, rational with excluded points, glued case rule, sufficiency counterexample, composite',
      studentChecks: 'three guided and four independent; the composite objective has its own check (cty02.i4)',
      answerFeedback: 'each answer gives the domain-relative verdict and the reason',
      misconceptions: 'four: 1/x "discontinuous at 0"; Theorem 1 backwards; forgetting g ≠ 0; assuming case rules are continuous',
      representations: 'Fig 5.6 and Fig 5.8 relationships drawn from the model (optional support)',
      prerequisiteUse: 'CTY-01 and REL-05 (composition) as prerequisites',
      summary: 'restates the domain-relative definition, both theorems and the boundary caution',
      scopeBoundaries: 'no proof of Theorem 2 (stated without proof in the source); no differentiability',
    } },
  { contentArtifactId: S.CTY03_ID, units: ['C12-CTY-03'],
    rederived: 'by hand and by the model: x² at 2 → 4/4; |x| at 0 → −1/1; |x − 1| at 1 → −1/1; jump 2x/2x + 1 at 1 → left 2, right +∞ (actual f(1) = 2 used); x² on [0, 2] → right 0 at 0, left 4 at 2; x|x| at 0 → 0/0; g1 2/2; g2 0/2; i1 −1; i2 −1/1; i3 not continuous at 0',
    criteria: {
      mathematicalAccuracy: 'every one-sided derivative is the exact limit of the difference quotient built with the actual f(c); Theorem 3 asserted by the model on every differentiable result',
      sourceAlignment: '§5.3: derivative as a limit, one-sided derivatives, Theorem 3, Corollary 1, |x| counterexample; ERR-21 corrected (right derivative at a, left at b) as a PRAGATI_PROPOSED correction',
      conceptualExplanation: 'chord slopes from each side; why differentiable ⇒ continuous; why not conversely',
      proceduralReasoning: 'continuity first; then each one-sided quotient with f(c); end points one-sided',
      workedExamples: 'five: fixture F, a corner, the equal-slope jump, end points, x|x| (a modulus without a corner)',
      studentChecks: 'three guided and three independent, including the Corollary',
      answerFeedback: 'each answer gives both one-sided derivatives and the verdict',
      misconceptions: 'four: continuous ⇒ differentiable; formula slopes without f(c); swapped end-point derivatives; every modulus is a corner',
      representations: 'the |x| corner with its two slopes drawn; the equal-slope jump with filled and open ends',
      prerequisiteUse: 'Class 11 first principles and CTY-01, named and checked',
      summary: 'restates the definition, the end-point convention and the implication with its false converse',
      scopeBoundaries: 'no technique of CTY-04 to CTY-10 (guarded by D5)',
    } },
];
const FINDINGS = [
  { id: 'AIR26-CTY01-1', artifact: S.CTY01_ID, severity: 'MAJOR', criterion: 'proceduralReasoning',
    finding: 'The three-check list made "f(c) is defined" a check whose failure creates a point of discontinuity, contradicting the lesson’s own (correct) statement that a point outside the domain is not a point of discontinuity.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'first make sure c is in the domain, so that f(c) is defined — if it is not, continuity at c is not asked', gone: 'If any one fails, f is not continuous at c' },
  { id: 'AIR26-CTY01-2', artifact: S.CTY01_ID, severity: 'MINOR', criterion: 'mathematicalAccuracy',
    finding: 'For 1/x the text said infinite limits never make a limit "equal to f(0)", but f(0) does not exist; the point is that ±∞ is not a real limit.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'a one-sided limit of +∞ or −∞ is not a limit in the sense of the definition', gone: 'they never make a limit "equal to f(0)"' },
  { id: 'AIR26-CTY02-1', artifact: S.CTY02_ID, severity: 'MINOR', criterion: 'conceptualExplanation',
    finding: '"On [0, 2] the function x²" blurred the function on all reals with the function whose domain is [0, 2]; the end-point convention depends on the domain.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'For the function x² with domain [0, 2]', gone: 'On [0, 2] the function x² is continuous' },
  { id: 'AIR26-CTY02-2', artifact: S.CTY02_ID, severity: 'OBSERVATION', criterion: 'scopeBoundaries',
    finding: 'Trigonometric continuity (§5.2.1 Examples 17–18) is stated and cited, not computed: the pilot checker has no trigonometric functions.',
    disposition: 'DOCUMENTED_DEFERRAL', present: 'the trigonometric cases are stated here, not computed', gone: null },
  { id: 'AIR26-CTY03-1', artifact: S.CTY03_ID, severity: 'OBSERVATION', criterion: 'workedExamples',
    finding: 'we1 writes the model’s quotient in the variable x while the explanation uses h; the step now says which substitution links them.',
    disposition: 'CORRECTED_IMPLEMENTATION', present: 'Writing x for 2 + h, the difference quotient is', gone: 'The difference quotient (with x = 2 + h) is' },
] as const;

describe('c12.26 · R — structured AI instructional review (brief §31–§32): not human review', () => {
  it('R1 · every criterion of every CTY artifact has specific evidence; every correction is present and every superseded wording gone', () => {
    expect(REVIEWS.map((r) => r.contentArtifactId)).toEqual(ARTS.map((a) => a.contentArtifactId));
    for (const r of REVIEWS) for (const c of CRITERIA) expect((r.criteria as Record<string, string>)[c]?.length ?? 0, `${r.contentArtifactId} ${c}`).toBeGreaterThan(40);
    // c12.27 (lifecycle-aware): AIR26-CTY02-2 (the documented trigonometric deferral) is SUPERSEDED at checkpoint 135 by
    // AIR27-CTY02-2 — trigonometric continuity is now taught with an original argument (CLASS12_CALCULUS_AI_REVIEW.c12_27.json).
    // The c12.26 record itself is unchanged; only its "present" wording is no longer expected in the lesson.
    const SUPERSEDED_C1227 = new Set(['AIR26-CTY02-2']);
    for (const f of FINDINGS) {
      if (SUPERSEDED_C1227.has(f.id)) continue;
      const a = ARTS.find((x) => x.contentArtifactId === f.artifact)!;
      const t = (artifactText(a) + ' ' + a.teacher.teachingNotes.join(' ')).replace(/ /g, ' ');
      expect(t, f.id).toContain(f.present);
      if (f.gone) expect(t, f.id).not.toContain(f.gone);
    }
    for (const a of ARTS) expect(a.reviewStatus).toBe('authored_draft');
  });
  it('R2 · the review and the negative-control record are emitted (regenerate) and match this run', () => {
    const review = { generatedBy: 'v0840C1226ContinuityLessons R2 (checkpoint 134, c12.26)', notHumanReview: true,
      review: 'structured AI instructional review; every value re-derived by hand and by the exact model; NOT human review; no HUMAN_REVIEWED, ADJUDICATED or PUBLISHED transition',
      criteria: CRITERIA, counts: { findings: FINDINGS.length, MAJOR: FINDINGS.filter((f) => f.severity === 'MAJOR').length, MINOR: FINDINGS.filter((f) => f.severity === 'MINOR').length,
        OBSERVATION: FINDINGS.filter((f) => f.severity === 'OBSERVATION').length, corrected: FINDINGS.filter((f) => f.disposition === 'CORRECTED_IMPLEMENTATION').length },
      reviews: REVIEWS, findings: FINDINGS };
    const controls = { checkpoint: '134', controls: [
      { id: 'N1', defect: 'open and filled swapped at a jump', detectedBy: 'model consistency (graphAgainstModel)' },
      { id: 'N2', defect: 'two parts joined into one branch across a break', detectedBy: 'structural validator (validateContinuityGraph)' },
      { id: 'N3', defect: 'break removed and parts joined without a vertical segment', detectedBy: 'model consistency (discontinuity with no break)' },
      { id: 'N4', defect: 'value at a break not drawn (the printed ERR-20 defect)', detectedBy: 'model consistency' },
      { id: 'N5', defect: 'excluded point drawn filled', detectedBy: 'model consistency' },
      { id: 'N6', defect: 'branch right to left; malformed point', detectedBy: 'structural validator' },
      { id: 'G3', defect: 'unsigned negative tick or missing brace', detectedBy: 'rendered DOM check (ContinuityGraphFigure)' },
    ], result: 'every control detected in this run' };
    const files: Array<[string, unknown]> = [['class12-source/CLASS12_CALCULUS_AI_REVIEW.c12_26.json', review], ['qa-results/c12_26-calculus/GRAPH_NEGATIVE_CONTROLS.json', controls]];
    for (const [rel, obj] of files) {
      const abs = path.join(ROOT, rel); const text = `${JSON.stringify(obj, null, 2)}\n`;
      if (process.env.PRAGATI_EMIT_C12 === '1') fs.writeFileSync(abs, text);
      expect(fs.readFileSync(abs, 'utf8'), rel).toBe(text);
    }
    expect(JSON.stringify(review)).not.toMatch(/"(HUMAN_REVIEWED|ADJUDICATED|PUBLISHED)"/);
  });
});

describe('c12.26 · P — prior artifacts are untouched (brief §33)', () => {
  it('P1 · the 29 artifacts of c12.25 keep their content digests (pinned from a fresh extraction of the c12.25 archive)', async () => {
    const { contentDigest } = await import('./helpers/class12PilotLedger');
    const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_26-calculus/LESSON_FINGERPRINTS_c12_25.json'), 'utf8')) as Record<string, string>;
    expect(Object.keys(pinned)).toHaveLength(29);
    const now = Object.fromEntries(CLASS12_AUTHORED_SECTIONS.map((a) => [a.contentArtifactId, contentDigest(a)]));
    expect(Object.fromEntries(Object.keys(pinned).map((k) => [k, now[k]]))).toEqual(pinned);
    // the only artifacts added are the three of this pilot, and they come after Chapter 4 in teaching order
    // c12.28 (lifecycle-aware, checkpoint 136): plus the two batch 2 artifacts (CTY-04, CTY-09), which follow CTY-03.
    // c12.26 form: added == [CTY01, CTY02, CTY03]; slice(-4) of Chapter 5 == [CTY01, CTY02, CTY03].
    const { CLASS12_CALCULUS_BATCH2_SECTIONS: B2 } = await import('../class12CalculusBatch2Sections');
    const b2 = B2.map((a) => a.contentArtifactId);
    expect(Object.keys(now).filter((k) => !(k in pinned)).sort()).toEqual([S.CTY01_ID, S.CTY02_ID, S.CTY03_ID, ...b2].sort());
    expect(CLASS12_AUTHORED_SECTIONS.slice(-6).map((a) => a.contentArtifactId).filter((k) => /_s5_/.test(k))).toEqual([S.CTY01_ID, S.CTY02_ID, S.CTY03_ID, ...b2]);
  });
});

describe('c12.26 · E — two-package evidence retention (brief §39–§40)', () => {
  it('E1 · every externalized screenshot is indexed with its SHA-256 and bundle, none remains in the application tree, and each emptied directory has a pointer', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_26-evidence/EVIDENCE_INDEX.json'), 'utf8'));
    expect(idx.files.length).toBe(idx.counts.files);
    expect(idx.consumerInspection.readers).toEqual([]);
    for (const e of idx.files as Array<{ path: string; sha256: string; part: number }>) {
      expect(e.sha256, e.path).toMatch(/^[0-9a-f]{64}$/);
      expect(fs.existsSync(path.join(ROOT, e.path)), e.path).toBe(false);
      expect(fs.existsSync(path.join(ROOT, path.dirname(e.path), 'EVIDENCE_LOCATION.json')), e.path).toBe(true);
    }
    // this checkpoint's screenshots are linked to engine, viewport, artifact, stage, served build and walk result
    for (const l of idx.linkage as Array<Record<string, string>>) {
      expect(['chrome', 'firefox', 'webkit']).toContain(l.engine);
      expect(l.buildIndexSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(idx.files.some((f: { path: string; sha256: string }) => f.path === l.path && f.sha256 === l.sha256)).toBe(true);
    }
    expect(idx.counts.linkedC1226).toBeGreaterThan(0);
  });
});
