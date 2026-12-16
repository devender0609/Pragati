// v0.84.0-c11.18 checkpoint 86B — the permanent shared-renderer gate.
// Checkpoint 84C found VennSpec semantically valid but invisible since 79.
// A renderer was touched here, so every family is re-asserted, oldest first.
import pup from 'puppeteer';
import { seedStudentForBrowserQa, clickByText } from './studentFixture.mjs';
import { requireServedBuild } from './servedBuild.mjs';

// c12.19: drafts appear only in a preview build; prove that is what is served
const SERVED = await requireServedBuild('preview');
console.log(`served build: ${SERVED.dir} (${SERVED.mode}) ${SERVED.origin} index ${SERVED.indexSha256}`);

const BATCHES = [
  [['venn', 'Sets', 7], ['real_function_graph', 'Relations', 3], ['circular_graph', 'Trigonometric', 4]],
  [['argand_plane', 'Complex', 4], ['coordinate_line_graph', 'Straight Lines', 0], ['cone_section', 'Conic Sections', 0]],
  [['conic_graph', 'Conic Sections', 6], ['secant_graph', 'Limits and Derivatives', 0],
   ['limit_table', 'Limits and Derivatives', 1], ['limit_table (hole)', 'Limits and Derivatives', 2]],
  // v0.84.0-c11.23 checkpoint 88E — the three newest families. The rule is
  // all families, oldest included; these are the ones most recently added
  // and so the ones least proven in the product.
  [['proof_layout', 'Before you continue', 0],
   ['stage_tree', 'Permutations and Combinations', 0],
   ['arrangement', 'Permutations and Combinations', 3]],
  // v0.84.0-c11.36 checkpoint 93I — the families added since. The rule is
  // all families, oldest included, so these join the permanent harness
  // rather than resting on the Statistics walkthrough alone.
  [['indexed_sequence', 'Sequences and Series', 5],
   ['deviation_table', 'Statistics', 0],
   ['grouped_table', 'Statistics', 5],
   ['method_comparison', 'Statistics', 6]],
  // v0.84.0-c11.39 checkpoint 96 — registered in the authoring checkpoint,
  // not deferred to hardening: checkpoint 93 proved an omission here can
  // survive many checkpoints unnoticed.
  [['number_line_region', 'Linear Inequalities', 1],
   ['coordinate_3d', 'Introduction to Three Dimensional Geometry', 0]],
  // FO-6 is chapter-less: it is reached from the "Also required" group, not
  // from a Chapter 5 row, so the walk opens it by artifact id.
  [['half_plane_region', null, 'cbse_fo6_half_plane_lesson']],
  // v0.84.0-c12.16 checkpoint 124 — the Class 12 pilot families, registered in
  // the authoring checkpoint. They are reached as a Class 12 student.
  [['composition_diagram', 'Relations and Functions', 'ncert_lemh1_s1_4_f1_composition_lesson', 'class12'],
   ['matrix_array', 'Matrices', 'ncert_lemh1_s3_2_matrix_order_lesson', 'class12'],
   ['position_vector_3d', 'Vector Algebra', 'ncert_lemh2_s10_2_vectors_lesson', 'class12']],
  // v0.84.0-c12.18 checkpoint 126 — Chapter 1 relation and function families, registered in the authoring checkpoint.
  [['relation_digraph', 'Relations and Functions', 'ncert_lemh1_s1_2_relation_types_lesson', 'class12'],
   ['equivalence_partition', 'Relations and Functions', 'ncert_lemh1_s1_2_equivalence_lesson', 'class12'],
   ['function_mapping', 'Relations and Functions', 'ncert_lemh1_s1_3_one_one_lesson', 'class12'],
   // the Class 11 real_function_graph family reached as a Class 12 student (rel03_fig_square)
   ['real_function_graph (Class 12)', 'Relations and Functions', 'ncert_lemh1_s1_3_one_one_lesson', 'class12']],
  // v0.84.0-c12.20 checkpoint 128: Chapter 2 inverse trigonometric families, registered in the authoring checkpoint.
  [['inverse_branch_table', 'Inverse Trigonometric Functions', 'ncert_lemh1_s2_2_inverse_domains_lesson', 'class12'],
   ['inverse_trig_graph', 'Inverse Trigonometric Functions', 'ncert_lemh1_s2_2_inverse_graphs_lesson', 'class12']],
  // v0.84.0-c12.22 checkpoint 130: the row-by-column product family (L-3.ROWBYCOL), registered in the authoring checkpoint.
  [['matrix_product', 'Matrices', 'ncert_lemh1_s3_4_5_matrix_product_lesson', 'class12']],
  // v0.84.0-c12.26 checkpoint 134: the Chapter 4 families (not listed here at c12.24/c12.25 — found while adding Chapter 5)
  // and the Chapter 5 continuity graph, registered in the calculus pilot.
  [['determinant_expansion', 'Determinants', 'ncert_lemh1_s4_2_order_one_two_lesson', 'class12'],
   ['triangle_area', 'Determinants', 'ncert_lemh1_s4_3_triangle_area_lesson', 'class12'],
   ['matrix_equation', 'Determinants', 'ncert_lemh1_s4_6_1_inverse_method_lesson', 'class12']],
  [['continuity_graph', 'Continuity and Differentiability', 'ncert_lemh1_s5_2_continuity_point_lesson', 'class12']],
  // v0.84.0-c12.28 checkpoint 136: the parametric curve family, registered in the calculus batch 2.
  [['parametric_curve', 'Continuity and Differentiability', 'ncert_lemh1_s5_6_parametric_derivatives_lesson', 'class12']],
];
const CLASS12_STUDENT = { id: 'browser-qa-class12', name: 'QA Student', grade: 'class12', createdAt: 1_700_000_000_000 };
let missing = 0;
for (const batch of BATCHES) {
  const b = await pup.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  for (const [family, chapter, idx, grade] of batch) {
    if (grade === 'class12') await seedStudentForBrowserQa(p, { student: CLASS12_STUDENT, expectGradeLabel: /CLASS 12/i });
    else await seedStudentForBrowserQa(p);
    if (chapter) await clickByText(p, chapter);
    if (typeof idx === 'string') {
      // A chapter-less lesson, opened by its own artifact id.
      await p.evaluate((id) => {
        const r = document.querySelector(`[data-artifact-id="${id}"]`);
        (r instanceof HTMLElement ? r : r?.querySelector('button,a,[role=button]'))?.click();
      }, idx);
    } else {
      await p.evaluate((n) => { const r = [...document.querySelectorAll('[data-artifact-id]')][n]; (r?.querySelector('button,a,[role=button]') || r)?.click(); }, idx);
    }
    await new Promise((r) => setTimeout(r, 550));
    await clickByText(p, 'See it', 300);
    const g = await p.evaluate((kind) => {
      // v0.84.0-c11.23 checkpoint 88E — find the family by WHAT IT IS, then
      // check content that fits it. The old matcher required an
      // `svg[role=img]`, which made two families that are semantic HTML on
      // purpose look absent: a proof is real headings, an arrangement is a
      // list. A mathematical visual is not synonymous with SVG.
      const roots = [...document.querySelectorAll(`[data-visual-kind="${kind}"]`)];
      const drawn = (x) => x.querySelectorAll('polyline,polygon,circle,ellipse,line,path,rect').length;
      const described = (x) => {
        const svg = x.querySelector('svg[aria-label]');
        const grp = x.querySelector('figure[aria-label], [role=group][aria-label]');
        // v0.84.0-c11.36 checkpoint 93I — the root itself may carry the
        // label. The table families ARE the <figure>, so searching only
        // descendants found nothing and read them as undescribed.
        const label = svg?.getAttribute('aria-label') || grp?.getAttribute('aria-label')
          || x.getAttribute('aria-label') || x.querySelector('.sr-only')?.textContent || '';
        // Headings are accessibility structure in their own right; semantic
        // HTML is not made to impersonate an image to satisfy a test.
        const headings = x.querySelectorAll('h1,h2,h3,h4,h5').length;
        return { label, ok: label.length > 80 || headings >= 3, headings };
      };
      const meaningful = roots.map((x) => {
        const d = described(x);
        return {
          primitives: drawn(x),
          cells: x.querySelectorAll('td').length,
          entries: x.querySelectorAll('li').length,
          headings: d.headings,
          altLen: d.label.length,
          colour: /\b(red|blue|green|colour|color)\b/i.test(d.label),
          // Empty container is not presence: a root must carry real content.
          hasContent: drawn(x) >= 3 || x.querySelectorAll('td').length > 0
            || x.querySelectorAll('li').length > 0 || d.headings >= 3,
          describedOk: d.ok,
        };
      });
      const present = meaningful.filter((m) => m.hasContent);
      // Decorative icons carry no visual-kind root, so they never count.
      const iconsOnPage = [...document.querySelectorAll('svg')]
        .filter((x) => !x.closest('[data-visual-kind]')).length;
      return {
        roots: roots.length,
        figures: present.length,
        primitives: present.map((m) => m.primitives).filter((n) => n > 0),
        cells: present.map((m) => m.cells).filter((n) => n > 0),
        entries: present.map((m) => m.entries).filter((n) => n > 0),
        headings: present.map((m) => m.headings).filter((n) => n > 0),
        described: present.length > 0 && present.every((m) => m.describedOk),
        colour: present.some((m) => m.colour),
        decorativeExcluded: iconsOnPage,
      };
    }, family.split(' ')[0]);
    if (!g.figures) missing += 1;
    const content = [
      g.primitives.length ? `primitives ${JSON.stringify(g.primitives)}` : '',
      g.cells.length ? `cells ${JSON.stringify(g.cells)}` : '',
      g.entries.length ? `entries ${JSON.stringify(g.entries)}` : '',
      g.headings.length ? `headings ${JSON.stringify(g.headings)}` : '',
    ].filter(Boolean).join(' | ');
    console.log(`  ${family.padEnd(22)} roots ${g.roots} | present ${g.figures} | ${content} | described ${g.described} | colour ${g.colour} | icons excluded ${g.decorativeExcluded}`);
  }
  await b.close();
}
console.log('FAMILIES WITH NO FIGURE:', missing);
