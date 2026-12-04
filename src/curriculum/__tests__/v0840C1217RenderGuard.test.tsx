/**
 * v0.84.0-c12.17 checkpoint 125 — RAW-VALUE, NOTATION, LABEL AND
 * REPRESENTATION REGRESSIONS.
 *
 * The raw-value guard is DYNAMIC: it reads every artifact from the authored
 * registry (no list of module files) and, for the pilot, renders every stage
 * of the real lesson route and every revealed answer, then inspects what a
 * student would actually see.
 */
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { allAuthoredSections } from '../authoredSections';
import { __setAuthoredLearnPreviewForTests } from '../authoredLearnAccess';
import { contractProblems, declaredFamilies } from '../representationContract';
import { validateVisual, type VisualSpec } from '../visualSpecification';
import { isClass12Artifact } from '../class12Pilot';
import { C12_PILOT_SECTIONS, VEC01_FIG_ORIGIN, VEC01_FIG_POSITION, VEC01_FIG_SEVERAL } from '../class12PilotSections';
import { AuthoredLessonRoute } from '../../features/student/AuthoredLearn';
import { layoutPositionVectorFigure } from '../../features/learn/PositionVectorFigure';
import { boxesOverlap, segmentHitsBox } from '../../features/learn/labelPlacement';
import { MathText, VecName, VecText } from '../../design/LessonBlocks';

/** Keys whose values are identifiers or metadata, never shown as prose. */
const INTERNAL_KEYS = new Set(['id', 'type', 'status', 'kind', 'ref', 'contentArtifactId', 'officialSectionId', 'officialChapterId',
  'scopeFragmentId', 'sourceKind', 'requirements', 'canonicalUnitIds', 'unitId', 'visualRef', 'canonicalRole', 'studentFeedback',
  'purpose', 'reviewStatus', 'competencyMappingStatus', 'family', 'representationFamilies', 'misconceptionIds', 'prerequisiteSectionIds',
  'chapterlessRole', 'format', 'belongsToSection', 'entryLetter', 'name', 'label', 'trace', 'boxFor']);
/**
 * What raw values look like when they leak into prose — in ANY grade. Long
 * decimals and capitalised words are NOT here: Class 9 teaches 0.272727…
 * and π ≈ 3.1415926 on purpose, and Class 10 writes CONSISTENT/INCONSISTENT
 * as vocabulary. Those are mathematical prose, not leaks (checked in G1's
 * first run: 15 such strings, all intended).
 */
const RAW_UNIVERSAL = [
  /\[object [A-Z][a-z]+\]/, /:\s*(null|undefined|NaN|true|false)\b/, /\bNaN\b/, /"num"\s*:|\{\s*num\s*:/, /CHECK FAILED/,
  /\b(symbolic_matrix|matrix_array|position_vector_3d|composition_diagram)\b/,
];
/**
 * Additionally for the pilot, whose every number comes from an exact model:
 * a long decimal can only be a float leak, and a model error code can only
 * be an error message shown to a student.
 */
const RAW_MODEL = [
  /\d\.\d{4,}/,
  /\b(INCOMPATIBLE_ORDER|ORDER_MISMATCH|ENTRY_MISMATCH|RANGE_OUTSIDE_DOMAIN|NOT_A_FUNCTION|NON_EXACT_ENTRY|INVALID_INDEX|UNDETERMINED|INCONSISTENT)\b/,
];
const RAW = [...RAW_UNIVERSAL, ...RAW_MODEL];
function proseStrings(o: unknown, key = '', out: string[] = []): string[] {
  if (typeof o === 'string') { if (!INTERNAL_KEYS.has(key)) out.push(o); }
  else if (Array.isArray(o)) o.forEach((v) => proseStrings(v, key, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) proseStrings(v, k, out);
  return out;
}
const rawHits = (t: string) => RAW.filter((r) => r.test(t)).map(String);

describe('c12.17 · dynamic raw-value guard', () => {
  it('G1 · no authored artifact in the registry, of any grade, carries a raw value in its prose', () => {
    const all = allAuthoredSections();
    expect(all.length).toBeGreaterThan(200);
    const bad: string[] = [];
    const hits = (t: string) => RAW_UNIVERSAL.filter((r) => r.test(t)).map(String);
    for (const a of all) for (const t of proseStrings(a)) if (hits(t).length) bad.push(`${a.contentArtifactId}: ${hits(t)} in "${t.slice(0, 80)}"`);
    expect(bad).toEqual([]);
    // the pilot meets the stricter, model-specific guard too
    for (const a of C12_PILOT_SECTIONS) for (const t of proseStrings(a)) expect(rawHits(t), `${a.contentArtifactId}: ${t.slice(0, 60)}`).toEqual([]);
  });

  it('G2 · every stage and every revealed answer of every pilot lesson, as rendered, is free of raw values and stray glyphs', () => {
    __setAuthoredLearnPreviewForTests(true);
    try {
      for (const a of C12_PILOT_SECTIONS) {
        const { container, unmount, getAllByRole } = render(
          <AuthoredLessonRoute grade="class12" studentId="qa-guard" contentArtifactId={a.contentArtifactId} onBack={() => {}} onFinished={() => {}} />);
        const stageNames = [...container.querySelectorAll('[aria-current], nav button, [data-stage]')].length;
        expect(stageNames, a.contentArtifactId).toBeGreaterThan(0);
        const seen: string[] = [];
        const collect = () => {
          for (const t of container.querySelectorAll('[data-feedback-toggle]')) fireEvent.click(t);
          const w = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
          let n: Node | null; let text = '';
          while ((n = w.nextNode())) {
            if ((n.parentElement?.closest('title'))) continue;
            text += `${n.nodeValue}\n`;
            expect(n.nodeValue ?? '', `${a.contentArtifactId}: raw combining arrow in a text node`).not.toContain('⃗');
          }
          seen.push(text);
        };
        for (const label of ['Learn the idea', 'See it', 'Worked examples', 'Try it', 'Think deeper']) {
          const b = getAllByRole('button').find((x) => (x.textContent ?? '').includes(label));
          if (b) { fireEvent.click(b); collect(); }
        }
        const all = seen.join('\n');
        expect(all.length, a.contentArtifactId).toBeGreaterThan(1500);
        expect(rawHits(all), a.contentArtifactId).toEqual([]);
        // a mathematical minus is U+2212; an ASCII hyphen before a digit in a coordinate or entry is a formatting leak
        expect(all.match(/[(,=]\s?-\d/g) ?? [], a.contentArtifactId).toEqual([]);
        expect(all, a.contentArtifactId).not.toMatch(/\b(REQUIRED_PREREQUISITE|NOT_SUMMATIVE_SCOPE|AUTHORED_DRAFT|authored_draft)\b/);
        unmount();
      }
    } finally { __setAuthoredLearnPreviewForTests(null); }
  });
});

describe('c12.17 · vector notation', () => {
  it('N1 · VecText draws every arrowed name with VecName; the arrow is decorative and the name is read as "vector OP"', () => {
    const { container, unmount } = render(<p><VecText>{'|OP⃗| = √(x² + y² + z²) and r⃗ = OP⃗; O′Q⃗ differs.'}</VecText></p>);
    const names = [...container.querySelectorAll('.vec-name')];
    expect(names.map((n) => n.getAttribute('data-vector-name'))).toEqual(['OP', 'r', 'OP', 'O′Q']);
    for (const n of names) {
      expect(n.querySelector('.sr-only')!.textContent).toBe('vector ');
      expect(n.querySelector('.vec-arrow')!.getAttribute('aria-hidden')).toBe('true');
      expect(n.querySelector('.vec-arrow')!.textContent).toBe('');
    }
    // reading order: the surrounding expression stays in place around each name
    expect(container.textContent).toBe('|vector OP| = √(x² + y² + z²) and vector r = vector OP; vector O′Q differs.');
    unmount();
    const one = render(<VecName name="a" />);
    expect(one.container.textContent).toBe('vector a');
    one.unmount();
  });

  it('N2 · ordinary MathText is unchanged: no prior-grade string contains the vector mark, and fractions still render as before', () => {
    const prior = allAuthoredSections().filter((s) => !isClass12Artifact(s));
    expect(prior.length).toBeGreaterThan(200);
    expect(prior.filter((s) => proseStrings(s).some((t) => t.includes('⃗'))).map((s) => s.contentArtifactId)).toEqual([]);
    const { container, unmount } = render(<p><MathText>{'Mark 3/4 on the line; 2 − 1 = 1.'}</MathText></p>);
    expect(container.querySelectorAll('.vec-name')).toHaveLength(0);
    expect(container.querySelector('[role="math"]')!.getAttribute('aria-label')).toBe('3 over 4');
    expect(container.textContent).toContain('on the line; 2 − 1 = 1.');
    unmount();
  });
});

describe('c12.17 · figure label placement', () => {
  it('L1 · no point or vector-name label crosses an axis, an arrow or the coordinate box; none overlap; all inside the figure', () => {
    for (const f of [VEC01_FIG_POSITION, VEC01_FIG_SEVERAL, VEC01_FIG_ORIGIN]) {
      const lay = layoutPositionVectorFigure(f);
      for (const l of lay.labels) {
        expect(lay.segments.filter((s) => segmentHitsBox(s, l.box, 0)).length, `${f.id} ${l.id}`).toBe(0);
        expect(l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= 280 && l.box.y + l.box.h <= 280, `${f.id} ${l.id} inside`).toBe(true);
      }
      for (let i = 0; i < lay.labels.length; i++) for (let j = i + 1; j < lay.labels.length; j++) {
        expect(boxesOverlap(lay.labels[i].box, lay.labels[j].box, 0), `${f.id} ${lay.labels[i].id} / ${lay.labels[j].id}`).toBe(false);
      }
      // every vector name sits close to its own arrow (association)
      for (const v of f.vectors) {
        const n = lay.labels.find((l) => l.id === `name-${v.name}`)!;
        const seg = lay.segments[lay.segments.length - f.vectors.length + f.vectors.indexOf(v)];
        const cx = n.box.x + n.box.w / 2; const cy = n.box.y + n.box.h / 2;
        const dx = seg.x2 - seg.x1; const dy = seg.y2 - seg.y1;
        const t = Math.max(0, Math.min(1, ((cx - seg.x1) * dx + (cy - seg.y1) * dy) / (dx * dx + dy * dy)));
        expect(Math.hypot(cx - (seg.x1 + t * dx), cy - (seg.y1 + t * dy)), `${f.id} ${v.name} near its arrow`).toBeLessThan(24);
      }
      // a second origin is labelled, and the coordinate origin keeps its own label
      if (f.origin.id !== 'O') expect(lay.labels.map((l) => l.text)).toEqual(expect.arrayContaining(['O′(1, 1, 1)', 'O(0, 0, 0)']));
    }
  });
});

describe('c12.17 · representation integrity', () => {
  it('I1 · every pilot artifact meets its contract, every visual validates, and each declared family reaches the lesson route', () => {
    __setAuthoredLearnPreviewForTests(true);
    try {
      for (const a of C12_PILOT_SECTIONS) {
        expect(contractProblems(a), a.contentArtifactId).toEqual([]);
        for (const v of a.visuals as VisualSpec[]) expect(validateVisual(v), `${a.contentArtifactId} ${(v as { id: string }).id}`).toEqual([]);
        const kinds = new Set((a.visuals as Array<{ type: string }>).map((v) => v.type));
        const { container, unmount, getAllByRole } = render(
          <AuthoredLessonRoute grade="class12" studentId="qa-rep" contentArtifactId={a.contentArtifactId} onBack={() => {}} onFinished={() => {}} />);
        fireEvent.click(getAllByRole('button').find((x) => (x.textContent ?? '').includes('See it'))!);
        const shown = new Set([...container.querySelectorAll('[data-visual-kind]')].map((x) => x.getAttribute('data-visual-kind')));
        for (const k of kinds) expect(shown.has(k), `${a.contentArtifactId}: ${k} rendered on the route`).toBe(true);
        expect(declaredFamilies(a).length, a.contentArtifactId).toBeGreaterThan(0);
        unmount();
      }
    } finally { __setAuthoredLearnPreviewForTests(null); }
  });
});
