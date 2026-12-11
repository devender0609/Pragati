/**
 * v0.84.0-c12.16 checkpoint 124, Stage C — the vector extension of
 * coordinateSpace and the C12-VEC-01 pilot artifact.
 *
 * ORACLE RULE: magnitudes are checked against sums of squares written out by
 * hand and against hand-simplified surds, never against `magnitude` itself.
 */
import { describe, expect, it } from 'vitest';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import { render } from '@testing-library/react';
import * as CS from '../coordinateSpace';
import {
  C12_PILOT_SECTIONS, GRANULARITY_DECISIONS, VEC01_FIG_ORIGIN, VEC01_FIG_POSITION, VEC01_FIG_SEVERAL, VEC01_QUANTITIES,
} from '../class12PilotSections';
import { rational } from '../coordinateGeometry';
import { authoredLearnCatalogueForGrade } from '../authoredLearnCatalogue';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { validateVisual, type VisualSpec } from '../visualSpecification';
import { contractProblems } from '../representationContract';
import { PositionVectorFigure } from '../../features/learn/PositionVectorFigure';
import { artifactText } from './helpers/class12PilotLedger';
import { MathText, VecText } from '../../design/LessonBlocks';

const VEC_ID = 'ncert_lemh2_s10_2_vectors_lesson';
const lesson = () => C12_PILOT_SECTIONS.find((s) => s.contentArtifactId === VEC_ID)!;
const r = (n: number, d = 1) => rational(n, d);
const v = (x: number, y: number, z: number) => CS.vector3D(r(x), r(y), r(z));
/** coefficient·√radicand, compared by value of the square (exact). */
const isSurd = (R: { coefficient: { num: number; den: number }; radicand: number }, c: [number, number], k: number) =>
  R.coefficient.num * c[1] === c[0] * R.coefficient.den && R.radicand === k;

describe('c12.16 C · vector model', () => {
  it('V1 · magnitudes match hand computation: zero, negative, rational and irrational components', () => {
    // 2² + 3² + 6² = 49 → 7
    expect(isSurd(CS.magnitude(v(2, 3, 6)), [7, 1], 1)).toBe(true);
    // 1 + 4 + 4 = 9 → 3 (negative component)
    expect(isSurd(CS.magnitude(v(1, -2, 2)), [3, 1], 1)).toBe(true);
    // 9 + 0 + 16 = 25 → 5 (negative and zero components)
    expect(isSurd(CS.magnitude(v(-3, 0, 4)), [5, 1], 1)).toBe(true);
    // 4 + 1 + 1 = 6 → √6 (irrational, stays exact)
    expect(isSurd(CS.magnitude(v(2, -1, 1)), [1, 1], 6)).toBe(true);
    // 9 + 16 + 25 = 50 → 5√2
    expect(isSurd(CS.magnitude(v(3, 4, 5)), [5, 1], 2)).toBe(true);
    // 4/9 + 1/9 + 4/9 = 1 → 1 (rational components)
    expect(isSurd(CS.magnitude(CS.vector3D(r(2, 3), r(1, 3), r(2, 3))), [1, 1], 1)).toBe(true);
    // 1/4 + 1/4 + 1/4 = 3/4 → √3/2
    const m = CS.magnitude(CS.vector3D(r(1, 2), r(-1, 2), r(1, 2)));
    expect(m.coefficient.num * m.coefficient.num * m.radicand * 4).toBe(3 * m.coefficient.den * m.coefficient.den);
    // the squared magnitude is exact
    const s = CS.magnitudeSquared(CS.vector3D(r(2, 3), r(1, 3), r(2, 3)));
    expect(s.num / s.den).toBe(1);
  });

  it('V2 · the zero vector has magnitude exactly 0 and no direction', () => {
    const z = CS.positionVector(CS.ORIGIN_3D);
    expect(CS.isZeroVector(z)).toBe(true);
    expect(CS.directionDefined(z)).toBe(false);
    expect(CS.magnitude(z)).toMatchObject({ radicand: 1 });
    expect(CS.magnitude(z).coefficient.num).toBe(0);
    expect(CS.formatMagnitude(z)).toBe('0');
    expect(CS.directionDefined(v(0, 0, 1))).toBe(true);
  });

  it('V3 · a point is not a vector; a position vector carries its origin and changes with it', () => {
    const P = CS.p3('P', 4, 5, 6, 'P');
    // @ts-expect-error — a Point3D has no `kind: 'vector'`, so it is not a Vector3D
    const notAVector: CS.Vector3D = P;
    expect((notAVector as unknown as { kind?: string }).kind).toBeUndefined();
    const fromO = CS.positionVector(P);
    expect(fromO.kind).toBe('vector');
    expect(fromO.origin.id).toBe('O');
    expect([fromO.x, fromO.y, fromO.z].map((q) => q.num)).toEqual([4, 5, 6]);
    const O2 = CS.p3('O2', 1, 1, 1, 'O′');
    const fromO2 = CS.positionVector(P, O2);
    expect(fromO2.origin).toBe(O2);
    expect(fromO2.of).toBe(P);
    expect([fromO2.x, fromO2.y, fromO2.z].map((q) => q.num)).toEqual([3, 4, 5]); // hand: 4−1, 5−1, 6−1
    expect(CS.vectorsEqual(fromO, fromO2)).toBe(false);
    // the point itself is unchanged by the choice of origin
    expect([P.x.num, P.y.num, P.z.num]).toEqual([4, 5, 6]);
    expect(CS.vectorsEqual(CS.displacement(O2, P), fromO2)).toBe(true);
  });

  it('V4 · scalars carry no direction; vectors must state one', () => {
    for (const q of VEC01_QUANTITIES) expect(CS.validateQuantity(q), q.name).toEqual([]);
    expect(CS.validateQuantity({ kind: 'vector', name: 'force', example: '10 N', direction: ' ' })).toHaveLength(1);
    expect(CS.validateQuantity({ kind: 'scalar', name: 'mass', example: '5 kg', direction: 'up' } as unknown as CS.Quantity)).toHaveLength(1);
    expect(VEC01_QUANTITIES.some((q) => q.kind === 'scalar') && VEC01_QUANTITIES.some((q) => q.kind === 'vector')).toBe(true);
  });

  it('V5 · the model adds no vector addition, products, unit vectors, direction cosines or section formula', () => {
    const names = Object.keys(CS).map((k) => k.toLowerCase());
    for (const banned of ['addvector', 'vectorsum', 'sumvector', 'dot', 'cross', 'scalarproduct', 'vectorproduct', 'unitvector',
      'directioncosine', 'directionratio', 'scalevector', 'normalize', 'normalise', 'externaldivision', 'sectionvector']) {
      expect(names.filter((n) => n.startsWith(banned)), banned).toEqual([]);
    }
  });
});

describe('c12.16 C · Fig 10.2 representation', () => {
  it('V6 · the figures validate; coordinates are semantic, never pixels; bad specs are refused', () => {
    for (const f of [VEC01_FIG_POSITION, VEC01_FIG_SEVERAL, VEC01_FIG_ORIGIN]) {
      expect(validateVisual(f as unknown as VisualSpec), f.id).toEqual([]);
      expect(Object.keys(f).sort()).toEqual(['altText', 'boxFor', 'caption', 'extent', 'id', 'origin', 'status', 'type', 'vectors']);
      for (const { point } of f.vectors) for (const q of [point.x, point.y, point.z]) expect(Number.isInteger(q.num) && Number.isInteger(q.den)).toBe(true);
    }
    const zero = CS.positionVectorFigure('z', [{ point: CS.ORIGIN_3D, name: 'z' }], { altText: 'an arrow' });
    expect(CS.validatePositionVectorFigure(zero).some((e) => /no direction/.test(e))).toBe(true);
    const far = CS.positionVectorFigure('f', [{ point: CS.p3('F', 9, 0, 0, 'F'), name: 'f' }], { extent: 5, altText: 'x' });
    expect(CS.validatePositionVectorFigure(far).some((e) => /outside/.test(e))).toBe(true);
  });

  it('V7 · the renderer draws one arrow per nonzero vector and states exact magnitudes in text', () => {
    const { container, unmount } = render(<PositionVectorFigure spec={VEC01_FIG_SEVERAL} />);
    expect(container.querySelector('[data-visual-kind="position_vector_3d"]')).toBeTruthy();
    const items = [...container.querySelectorAll('li[data-vector]')].map((x) => x.textContent ?? '');
    expect(items).toHaveLength(3);
    expect(items.join(' ')).toContain('√6');
    expect(items.join(' ')).toMatch(/A\(1, −2, 2\)/);
    unmount();
    const zero = CS.positionVectorFigure('zero', [{ point: CS.ORIGIN_3D, name: 'z' }], { altText: 'The zero vector has no direction.' });
    const z = render(<PositionVectorFigure spec={zero} />);
    expect(z.container.querySelectorAll('line[marker-end]')).toHaveLength(0);
    expect(z.container.textContent).toMatch(/no direction/);
    z.unmount();
  });
});

describe('c12.16 C · VEC-01 artifact', () => {
  it('V8 · objectives, requirements, contract and scope', () => {
    const a = lesson();
    expect(a.canonicalUnitIds).toEqual(['C12-VEC-01']);
    expect(a.source.officialChapterId).toBe('ncert_lemh2_ch10');
    expect(contractProblems(a)).toEqual([]);
    const reqs = new Set((a.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []));
    expect([...reqs].sort()).toEqual(['IV.1#01.a', 'IV.1#01.b', 'IV.1#04.a']);
    const text = artifactText(a);
    for (const banned of ['î', 'ĵ', 'k̂', 'direction cosine', 'dot product', 'cross product', 'section formula', 'a⃗ + b⃗']) {
      const inNotIntroduce = a.sequence.mustNotIntroduce.some((m) => m.concept.toLowerCase().includes(banned.toLowerCase()));
      if (!inNotIntroduce) expect(text, banned).not.toContain(banned);
    }
  });

  it('V9 · ERR-40/ERR-07: no worked step, answer, caption or summary equates a vector with a number or a root', () => {
    const a = lesson();
    const checked = [
      ...a.workedExamples.flatMap((w) => [w.answer, ...w.steps.map((s) => s.text)]),
      ...a.guidedPractice.map((g) => g.answer), ...a.independentPractice.map((x) => x.answer),
      a.summary, ...(a.visuals as unknown as Array<{ caption: string; altText: string }>).flatMap((x) => [x.caption, x.altText]),
      // explanation, with the deliberately quoted wrong form removed
      ...a.explanation.map((e) => e.replace(/never a⃗ = 5/g, '')),
    ].join('\n');
    // a vector name (letters with an over-arrow) not inside |…| followed by "= <number or √>"
    expect(checked).not.toMatch(/(?<!\|)\b[A-Za-z]{1,2}′?[A-Za-z]?⃗\s*=\s*[−\d√]/u);
    expect(checked).toContain('|OP⃗| = √(x² + y² + z²)');
    // every vector name keeps its arrow in the magnitude formula (never a bare "OP =")
    expect(checked).not.toMatch(/\bOP = /);
  });

  it('V10 · Chapter 10 appears in the preview catalogue only; granularity is one artifact for the unit', () => {
    __setAuthoredLearnPreviewForTests(true);
    try {
      const ch10 = authoredLearnCatalogueForGrade('class12').chapters.find((c) => c.officialChapterId === 'ncert_lemh2_ch10')!;
      expect(ch10.lessons.map((l) => l.contentArtifactId)).toEqual([VEC_ID]);
      // c12.18 (lifecycle-aware): the catalogue holds every authored Class 12 artifact, derived from the registry
      expect(authoredLearnCatalogueForGrade('class12').lessonCount).toBe(CLASS12_AUTHORED_SECTIONS.length);
    } finally { __setAuthoredLearnPreviewForTests(false); }
    try {
      expect(authoredLearnCatalogueForGrade('class12').lessonCount).toBe(0);
    } finally { __setAuthoredLearnPreviewForTests(null); }
    const g = GRANULARITY_DECISIONS.find((x) => x.id === 'GD-C12-VEC01')!;
    expect(g.decision).toBe('ONE_UNIT_ONE_ARTIFACT');
    expect(Object.fromEntries(g.measure(C12_PILOT_SECTIONS)).artifacts).toEqual([VEC_ID]);
  });
});

describe('c12.16 C · vector names are drawn, not left to the font', () => {
  const rawArrowNodes = (root: Node) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n = 0; let t: Node | null;
    while ((t = w.nextNode())) if ((t.nodeValue ?? '').includes('\u20d7')) n += 1;
    return n;
  };
  it('V11 · VecText turns every arrowed name into a VecName and leaves arrow-free text untouched', () => {
    const { container, unmount } = render(<p><VecText>{'|O′Q⃗| = 5√2 and r⃗ = OP⃗'}</VecText></p>);
    expect([...container.querySelectorAll('[data-vector-name]')].map((x) => x.getAttribute('data-vector-name'))).toEqual(['O′Q', 'r', 'OP']);
    expect(rawArrowNodes(container)).toBe(0);
    unmount();
    const plain = render(<p><MathText>{'Find 3/4 of 12.'}</MathText></p>);
    expect(plain.container.querySelectorAll('[data-vector-name]')).toHaveLength(0);
    expect(plain.container.querySelectorAll('.frac')).toHaveLength(1); // the fraction path is unchanged
    plain.unmount();
  });

  it('V12 · every string of the VEC-01 artifact, and its figures, render without a raw combining arrow', () => {
    const text = artifactText(lesson()).split('\n').filter(Boolean);
    const { container, unmount } = render(<div>{text.map((t, i) => <p key={i}><MathText>{t}</MathText></p>)}</div>);
    expect(rawArrowNodes(container)).toBe(0);
    expect(container.querySelectorAll('[data-vector-name]').length).toBeGreaterThan(30);
    unmount();
    for (const f of [VEC01_FIG_POSITION, VEC01_FIG_SEVERAL, VEC01_FIG_ORIGIN]) {
      const r2 = render(<PositionVectorFigure spec={f} />);
      const visible = [...r2.container.querySelectorAll('figcaption, li, svg text')];
      expect(visible.filter((n) => (n.textContent ?? '').includes('\u20d7')), f.id).toHaveLength(0);
      r2.unmount();
    }
  });
});
