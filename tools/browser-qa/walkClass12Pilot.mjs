// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — BROWSER WALK OF THE CLASS 12 PILOT ROUTES.
//
// Runs against a PREVIEW build served on :4173 (authored drafts are only
// reachable there; the public build is checked separately). For every pilot
// lesson and every viewport it proves, in the real product:
//
//   * catalogue discovery (chapter row → lesson row with data-artifact-id);
//   * route identity (data-lesson-route equals the requested id, the
//     catalogue is gone, the rendered goal matches the authored goal);
//   * active student authority (the seeded Class 12 student is the one shown);
//   * every stage becomes active (aria-current="step") and keyboard focus
//     lands on the stage control used;
//   * hit-testing: the centre of each primary control is that control;
//   * required figures are VISIBLE (non-zero box, inside the viewport or in
//     a legitimate local scroller), SVG labels do not collide, no clipping;
//   * worked examples step through to an answer band;
//   * student checks reveal feedback;
//   * completion, persistence across reload, bottom-nav clearance;
//   * no console errors and no leaked implementation values.
//
// Usage: node tools/browser-qa/walkClass12Pilot.mjs <stage-label> <id[:kind,kind]> ...
// Writes class12-source/inspection/CLASS12_PILOT_BROWSER_QA.<stage>.json
// ===========================================================================
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE, launchEngine } from './engineAdapter.mjs';
import { seedStudentForBrowserQa, clickByText } from './studentFixture.mjs';
import { measureBottomClearance } from './bottomClearance.mjs';
import { requireServedBuild } from './servedBuild.mjs';

// c12.19: no result is accepted until the served build is proved to be the intended preview build
const SERVED = await requireServedBuild('preview');
const ORIGIN = SERVED.origin;

const [stageLabel, ...argSpecs] = process.argv.slice(2);
// c12.18 — with no explicit specs, the artifact list is DERIVED from the
// generated ledger (class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json, built
// from the application registry): every authored Class 12 artifact, with the
// figure kinds it declares. No count is hard-coded. An empty list, or a run
// that does not complete artifacts × viewports, fails (c12.17: an empty walk
// once reported "runs 0 problems 0").
const LEDGER = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json'), 'utf8'));
const LEDGER_SPECS = LEDGER.artifacts.map((a) => `${a.contentArtifactId}:${[...new Set((a.visuals || []).map((v) => v.type))].join(',')}`);
const CHAPTER_OF = Object.fromEntries(LEDGER.artifacts.map((a) => [a.contentArtifactId, a.chapter]));
const MASTERY_OF = Object.fromEntries(LEDGER.artifacts.map((a) => [a.contentArtifactId, a.masteryItems || 0])); // c12.28
const specs = argSpecs.length ? argSpecs : LEDGER_SPECS;
if (!stageLabel) { console.error('usage: walkClass12Pilot.mjs <stageLabel> [lessonId:kind,...]'); process.exit(2); }
if (!specs.length) { console.error('no artifacts to walk: an empty walkthrough is a failure'); process.exit(3); }
const LESSONS = specs.map((s) => {
  const [id, kinds = ''] = s.split(':');
  return { id, kinds: kinds ? kinds.split(',') : [], mastery: MASTERY_OF[id] || 0 };
});
// Diagram kinds whose labels must stay readable at every width (rendered px, not SVG units).
const READABLE_MIN_PX = 12;
// c12.19: position_vector_3d joins the list (its narrow arrangement), and the floor rises to 12 px. The
// floor is a guard, not proof of readability: the 320 px screenshots are inspected as well (brief §19).
// c12.20: the Chapter 2 graph family joins (its tick labels must stay readable at 320 px)
const READABLE_KINDS = ['composition_diagram', 'relation_digraph', 'function_mapping', 'equivalence_partition', 'function_graph_c12', 'position_vector_3d', 'inverse_trig_graph', 'continuity_graph', 'parametric_curve']; // c12.26: + continuity_graph; c12.28: + parametric_curve
const STAGES = ['Learn the idea', 'See it', 'Worked examples', 'Try it', 'Think deeper'];
const VIEWPORTS = [[320, 700], [390, 844], [768, 1024], [1024, 768], [1440, 900]];
const STUDENT = { id: 'browser-qa-class12', name: 'QA Student', grade: 'class12', createdAt: 1_700_000_000_000 };
const CHAPTERS = { ncert_lemh1_ch01: 'Relations and Functions', ncert_lemh1_ch02: 'Inverse Trigonometric Functions', ncert_lemh1_ch03: 'Matrices', ncert_lemh1_ch04: 'Determinants', ncert_lemh1_ch05: 'Continuity and Differentiability', ncert_lemh2_ch10: 'Vector Algebra' }; // c12.24: Chapter 4; c12.26: Chapter 5
const chapterOf = (id) => CHAPTER_OF[id] ?? (id.startsWith('ncert_lemh1_s1') ? 'ncert_lemh1_ch01' : id.startsWith('ncert_lemh1_s2') ? 'ncert_lemh1_ch02' : id.startsWith('ncert_lemh1_s3') ? 'ncert_lemh1_ch03' : id.startsWith('ncert_lemh1_s4') ? 'ncert_lemh1_ch04' : id.startsWith('ncert_lemh1_s5') ? 'ncert_lemh1_ch05' : 'ncert_lemh2_ch10');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const b = await launchEngine(['--no-sandbox', '--disable-dev-shm-usage']);
for (const [w, h] of VIEWPORTS) {
  const p = await b.newPage();
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 90)); });
  p.on('pageerror', (e) => errs.push('UNCAUGHT: ' + String(e.message).slice(0, 90)));
  await p.setViewport({ width: w, height: h });
  const seeded = await seedStudentForBrowserQa(p, { student: STUDENT, expectGradeLabel: /CLASS 12/i });

  for (const L of LESSONS) {
    const r = { viewport: `${w}x${h}`, id: L.id, problems: [] };
    const chapterTitle = CHAPTERS[chapterOf(L.id)];
    // ---- catalogue discovery ----
    await p.evaluate(() => localStorage.removeItem('pragati.learnProgress.v1'));
    await p.goto(ORIGIN, { waitUntil: 'networkidle2' });
    await sleep(400);
    await clickByText(p, 'Learn');
    const cat = await p.evaluate((title) => {
      const t = document.body.innerText;
      const btn = [...document.querySelectorAll('button')].find((e) => (e.textContent || '').includes(title));
      return { student: /QA Student/.test(t) && /CLASS 12/i.test(t), preview: /Internal preview/.test(t), hasChapter: Boolean(btn) };
    }, chapterTitle);
    r.activeStudent = cat.student; r.previewNotice = cat.preview; r.chapterDiscovered = cat.hasChapter;
    if (!cat.hasChapter) { r.problems.push('chapter not in catalogue'); results.push(r); continue; }
    await clickByText(p, chapterTitle, 500);
    const row = await p.evaluate((id) => {
      const el = document.querySelector(`[data-artifact-id="${id}"]`);
      return el ? { found: true, role: Boolean(el.querySelector('[data-lesson-role]')), text: el.innerText.replace(/\n/g, ' | ') } : { found: false };
    }, L.id);
    r.lessonRowDiscovered = row.found; r.lessonRowRoleTag = row.role || false;
    if (!row.found) { r.problems.push('lesson row not found'); results.push(r); continue; }
    await p.evaluate((id) => document.querySelector(`[data-artifact-id="${id}"]`).click(), L.id);
    await sleep(600);
    // ---- route identity ----
    const ident = await p.evaluate(() => ({
      route: document.querySelector('[data-lesson-route]')?.getAttribute('data-lesson-route') || null,
      catalogueGone: document.querySelectorAll('[data-artifact-id]').length === 0,
    }));
    r.routeIdentity = ident.route === L.id && ident.catalogueGone;
    if (!r.routeIdentity) r.problems.push(`route identity ${ident.route}`);
    // c12.22 NEGATIVE CONTROLS ONLY: C12_INJECT_CSS plants a known rendering defect (e.g. a hidden matrix column)
    // so that a run can prove the checks below catch it. Never set for an acceptance walk; the output records it.
    if (process.env.C12_INJECT_CSS) { await p.addStyleTag({ content: process.env.C12_INJECT_CSS }); r.injectedDefectCss = process.env.C12_INJECT_CSS; }
    // c12.23 NEGATIVE CONTROLS ONLY: C12_INJECT_JS installs a script (typically a MutationObserver) that corrupts the
    // rendered DOM — e.g. moves a highlight — so a run can prove the in-browser checks catch DOM-level defects.
    if (process.env.C12_INJECT_JS) { await p.evaluate(process.env.C12_INJECT_JS); r.injectedDefectJs = process.env.C12_INJECT_JS.slice(0, 200); }

    // ---- stages ----
    r.stages = {}; r.figures = []; r.overflowPx = 0; r.clipped = 0; r.labelCollisions = 0; r.leaks = [];
    for (const s of STAGES) {
      // keyboard: focus the stage control and press Enter
      const focused = await p.evaluate((label) => {
        const btn = [...document.querySelectorAll('nav[aria-label="Lesson stages"] button')].find((e) => (e.textContent || '').includes(label));
        if (!btn) return false;
        btn.focus();
        return document.activeElement === btn;
      }, s);
      await p.keyboard.press('Enter');
      await sleep(260);
      const st = await p.evaluate((label) => {
        const btn = [...document.querySelectorAll('nav[aria-label="Lesson stages"] button')].find((e) => (e.textContent || '').includes(label));
        // The stage bar scrolls locally on a narrow phone; bring the control
        // into its scroller's view first, as a student would.
        btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const rect = btn?.getBoundingClientRect();
        const hit = rect ? document.elementFromPoint(rect.left + rect.width / 2, Math.max(1, rect.top + rect.height / 2)) : null;
        return { active: btn?.getAttribute('aria-current') === 'step', focusStays: document.activeElement === btn,
          hit: Boolean(hit && btn && (hit === btn || btn.contains(hit))) };
      }, s);
      r.stages[s] = { focused, ...st };
      if (!st.active) r.problems.push(`stage "${s}" not active`);
      // c12.16: a raw combining over-arrow (U+20D7) in visible text draws a
      // missing-glyph box in the UI font; every vector name must go through
      // VecName. <title> and aria text are not visible and are excluded.
      const rawArrows = await p.evaluate(() => {
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n = 0; let t;
        while ((t = w.nextNode())) if (t.nodeValue.includes('\u20d7') && !t.parentElement.closest('title')) n += 1;
        return n;
      });
      r.rawCombiningArrows = (r.rawCombiningArrows || 0) + rawArrows;
      if (rawArrows) r.problems.push(`stage "${s}": ${rawArrows} text nodes with a raw combining arrow`);
      const g = await p.evaluate(() => {
        const vw = window.innerWidth;
        const over = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
        let clip = 0; let coll = 0; const figs = [];
        for (const f of document.querySelectorAll('figure[data-visual-kind]')) {
          const box = f.getBoundingClientRect();
          if (box.width === 0) continue;
          for (const n of f.querySelectorAll('*')) {
            const rr = n.getBoundingClientRect();
            if (rr.width === 0) continue;
            if (rr.right > vw + 1 || rr.left < -1) {
              let sc = n.parentElement; let scrollable = false;
              while (sc && sc !== f.parentElement) { if (sc.scrollWidth > sc.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowX)) { scrollable = true; break; } sc = sc.parentElement; }
              if (!scrollable) clip += 1;
            }
          }
          const tnodes = [...f.querySelectorAll('svg text')].filter((t) => t.getBoundingClientRect().width > 0);
          const texts = tnodes.map((t) => t.getBoundingClientRect());
          for (let i = 0; i < texts.length; i += 1) for (let j = i + 1; j < texts.length; j += 1) {
            const a = texts[i]; const z = texts[j];
            const ox = Math.min(a.right, z.right) - Math.max(a.left, z.left);
            const oy = Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top);
            // c12.18 — record which labels collide, with the overlap, so a finding is inspectable
            if (ox > 3 && oy > 3) { coll += 1; (f.__collPairs ||= []).push(`"${tnodes[i].textContent}" × "${tnodes[j].textContent}" (${ox.toFixed(1)}×${oy.toFixed(1)} px)`); }
          }
          // c12.17 — point/coordinate labels must not lie across a drawn line
          // (axis, arrow, coordinate box). Real rendered boxes, real segments.
          const kindHere = f.getAttribute('data-visual-kind');
          // c12.18 — rendered size of SVG text: attribute size × (drawn width / viewBox width), visible SVGs only
          let minSvgPx = 99;
          for (const sv of f.querySelectorAll('svg')) {
            const sb = sv.getBoundingClientRect(); const vb = sv.viewBox && sv.viewBox.baseVal;
            if (!sb.width || !vb || !vb.width) continue;
            const k = sb.width / vb.width;
            for (const t of sv.querySelectorAll('text')) {
              if (!t.getBoundingClientRect().width) continue;
              minSvgPx = Math.min(minSvgPx, (parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize) || 99) * k);
            }
          }
          f.__minSvgPx = minSvgPx;
          // c12.18 — an SVG label that runs past its own SVG is clipped by it (invisible to the viewport check above)
          let svgClip = 0;
          for (const sv of f.querySelectorAll('svg')) {
            const sb = sv.getBoundingClientRect(); if (!sb.width) continue;
            for (const t of sv.querySelectorAll('text')) {
              const tb = t.getBoundingClientRect(); if (!tb.width) continue;
              if (tb.left < sb.left - 1 || tb.right > sb.right + 1 || tb.top < sb.top - 1 || tb.bottom > sb.bottom + 1) svgClip += 1;
            }
          }
          f.__svgClip = svgClip;
          if (kindHere === 'position_vector_3d' || ['composition_diagram', 'relation_digraph', 'function_mapping', 'equivalence_partition', 'function_graph_c12'].includes(kindHere)) {
            const svg = [...f.querySelectorAll('svg')].find((sv) => sv.getBoundingClientRect().width > 0);
            const ctm = svg ? svg.getScreenCTM() : null;
            const segs = !svg || !ctm ? [] : [...svg.querySelectorAll('line')].map((l) => {
              const P = (x, y) => { const q = svg.createSVGPoint(); q.x = x; q.y = y; return q.matrixTransform(ctm); };
              const a = P(+l.getAttribute('x1'), +l.getAttribute('y1')); const b = P(+l.getAttribute('x2'), +l.getAttribute('y2'));
              return [a.x, a.y, b.x, b.y];
            });
            const hits = (sg, bx) => {
              const [x1, y1, x2, y2] = sg; let t0 = 0; let t1 = 1; const dx = x2 - x1; const dy = y2 - y1;
              const m = -1; const X0 = bx.left - m; const Y0 = bx.top - m; const X1 = bx.right + m; const Y1 = bx.bottom + m;
              const c = (pp, qq) => { if (pp === 0) return qq >= 0; const rr = qq / pp; if (pp < 0) { if (rr > t1) return false; if (rr > t0) t0 = rr; } else { if (rr < t0) return false; if (rr < t1) t1 = rr; } return true; };
              return c(-dx, x1 - X0) && c(dx, X1 - x1) && c(-dy, y1 - Y0) && c(dy, Y1 - y1) && t0 <= t1;
            };
            const labels = !svg ? [] : [...svg.querySelectorAll(kindHere === 'position_vector_3d' ? 'text[data-point-label], g[data-vector-label] text' : 'text')];
            for (const t of labels) {
              if (!t.getBoundingClientRect().width) continue;
              const bx = t.getBoundingClientRect();
              for (const sg of segs) if (hits(sg, bx)) { window.__labelLine = (window.__labelLine || 0) + 1; (window.__labelLineDetail = window.__labelLineDetail || []).push(`${t.textContent} × line(${sg.map((v) => Math.round(v)).join(',')}) box(${[bx.left, bx.top, bx.right, bx.bottom].map(Math.round).join(',')})`); }
            }
          }
          const minFont = Math.min(99, ...[...f.querySelectorAll('svg text, td, th')].map((t) => parseFloat(getComputedStyle(t).fontSize) || 99));
          // c12.20: an inverse-trigonometric graph is drawn on equal axes (a square plot), with its filled endpoints visible
          let squareRatio = null; let endpointsVisible = null; let tableRows = null; let tableCellsClipped = null;
          if (kindHere === 'inverse_trig_graph') {
            const sv = [...f.querySelectorAll('svg')].find((x) => x.getBoundingClientRect().width > 0);
            const sb = sv ? sv.getBoundingClientRect() : null;
            squareRatio = sb ? Math.round((sb.width / sb.height) * 1000) / 1000 : null;
            endpointsVisible = [...f.querySelectorAll('[data-endpoint="closed"]')].filter((c) => c.getBoundingClientRect().width > 0).length;
            // c12.21: the drawn mirror line must have screen slope −1 (45°), and every closed endpoint of the restricted
            // graph must have its reflection, mirrored in that line, on screen (within 1.5 px)
            if (sv) {
              const ctm = sv.getScreenCTM(); const P = (x, y) => { const q = sv.createSVGPoint(); q.x = x; q.y = y; return q.matrixTransform(ctm); };
              const m = f.querySelector('[data-series="mirror"]');
              const a = P(+m.getAttribute('x1'), +m.getAttribute('y1')), b = P(+m.getAttribute('x2'), +m.getAttribute('y2'));
              f.__mirrorSlope = Math.round(((b.y - a.y) / (b.x - a.x)) * 10000) / 10000;
              const ends = [...f.querySelectorAll('[data-endpoint="closed"]')].map((c) => ({ on: c.getAttribute('data-on'), p: P(+c.getAttribute('cx'), +c.getAttribute('cy')) }));
              // mirror in the line through a and b
              const refl = (p) => { const dx = b.x - a.x, dy = b.y - a.y; const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
                const fx = a.x + t * dx, fy = a.y + t * dy; return { x: 2 * fx - p.x, y: 2 * fy - p.y }; };
              let worst = 0;
              for (const e of ends.filter((x) => x.on === 'restricted')) {
                const r = refl(e.p);
                worst = Math.max(worst, Math.min(...ends.filter((x) => x.on === 'inverse').map((x) => Math.hypot(x.p.x - r.x, x.p.y - r.y))));
              }
              f.__reflectPx = ends.length ? Math.round(worst * 100) / 100 : 0;
            }
          }
          if (kindHere === 'inverse_branch_table') {
            tableRows = f.querySelectorAll('tbody tr').length;
            tableCellsClipped = [...f.querySelectorAll('td, th')].filter((c) => c.scrollWidth > c.clientWidth + 1 || c.getBoundingClientRect().right > f.getBoundingClientRect().right + 1).length;
          }
          // c12.22: the row-by-column product. In every panel: every entry of each matrix is rendered and visible
          // (no column lost), the outer cells carry the bracket borders, the highlighted cells are exactly row i of
          // the left matrix, column k of the right one and entry (i, k) of the product, the highlighted factors are
          // the written terms, and nothing inside the figure is clipped by the figure or the viewport.
          let productPanels = null; let productProblems = [];
          if (kindHere === 'matrix_product') {
            productPanels = 0;
            const fb = f.getBoundingClientRect();
            for (const pn of f.querySelectorAll('[data-panel]')) {
              productPanels += 1;
              const [pi, pk] = pn.getAttribute('data-panel').split(',').map(Number);
              const tables = {};
              for (const role of ['left', 'right', 'product']) {
                const cells = [...pn.querySelectorAll(`[data-matrix-role="${role}"] td`)];
                const rows = pn.querySelectorAll(`[data-matrix-role="${role}"] tr`).length;
                const cols = rows ? cells.length / rows : 0;
                tables[role] = { cells, rows, cols };
                for (const c of cells) {
                  const r = c.getBoundingClientRect();
                  if (r.width === 0 || r.left < fb.left - 1 || r.right > fb.right + 1 || r.right > vw + 1 || c.scrollWidth > c.clientWidth + 1) productProblems.push(`${role} cell ${c.getAttribute('data-entry')} not fully visible`);
                  // c12.23: a cell can also be cut off by any ancestor inside the figure that clips or scrolls
                  // (a column hidden by a narrowed matrix wrapper stays inside the figure's own box)
                  else for (let a = c.parentElement; a && a !== f.parentElement; a = a.parentElement) {
                    const ov = getComputedStyle(a); if (ov.overflowX === 'visible' && ov.overflowY === 'visible') continue;
                    const ar = a.getBoundingClientRect();
                    if (r.left < ar.left - 1 || r.right > ar.right + 1 || r.top < ar.top - 1 || r.bottom > ar.bottom + 1) { productProblems.push(`${role} cell ${c.getAttribute('data-entry')} clipped by its container`); break; }
                  }
                }
                const corner = (e) => { const cs = getComputedStyle(e); return [cs.borderLeftWidth, cs.borderRightWidth].map(parseFloat); };
                const first = cells.find((c) => c.getAttribute('data-entry') === '1,1'); const last = cells.find((c) => c.getAttribute('data-entry') === `${rows},${cols}`);
                if (!first || !last || corner(first)[0] < 1.5 || corner(last)[1] < 1.5) productProblems.push(`${role} brackets not drawn`);
              }
              const act = (role) => tables[role].cells.filter((c) => c.getAttribute('data-active') === 'true').map((c) => c.getAttribute('data-entry'));
              const L = tables.left; const R = tables.right;
              const wantL = Array.from({ length: L.cols }, (_, j) => `${pi},${j + 1}`);
              const wantR = Array.from({ length: R.rows }, (_, j) => `${j + 1},${pk}`);
              if (JSON.stringify(act('left')) !== JSON.stringify(wantL)) productProblems.push(`panel ${pi},${pk}: left highlight ${act('left')}`);
              if (JSON.stringify(act('right')) !== JSON.stringify(wantR)) productProblems.push(`panel ${pi},${pk}: right highlight ${act('right')}`);
              if (JSON.stringify(act('product')) !== JSON.stringify([`${pi},${pk}`])) productProblems.push(`panel ${pi},${pk}: product highlight ${act('product')}`);
              const lv = L.cells.filter((c) => c.getAttribute('data-active') === 'true').map((c) => c.textContent);
              const rv = R.cells.filter((c) => c.getAttribute('data-active') === 'true').map((c) => c.textContent);
              const br = (t) => (/^−|\//.test(t) ? `(${t})` : t);
              const terms = lv.map((a, t) => `${br(a)} · ${br(rv[t])}`).join(' + ');
              if ((pn.querySelector('[data-terms]')?.textContent || '') !== terms) productProblems.push(`panel ${pi},${pk}: written terms do not match the highlighted entries`);
              const pv = tables.product.cells.find((c) => c.getAttribute('data-active') === 'true')?.textContent;
              if ((pn.querySelector('[data-value]')?.textContent || '').replace(/^ = /, '') !== pv) productProblems.push(`panel ${pi},${pk}: written value differs from the highlighted entry`);
              // c12.23: every rendered entry has visible text (a missing entry is not a narrower matrix); the panel
              // coordinate lies inside the product's order
              for (const role of ['left', 'right', 'product']) for (const c of tables[role].cells) if (!(c.textContent || '').trim()) productProblems.push(`${role} entry ${c.getAttribute('data-entry')} is empty`);
              const PT = tables.product;
              if (!(Number.isInteger(pi) && Number.isInteger(pk) && pi >= 1 && pk >= 1 && pi <= PT.rows && pk <= PT.cols)) productProblems.unshift(`panel ${pi},${pk}: outside the ${PT.rows} × ${PT.cols} product`);
            }
            // c12.23 (structural problems are listed FIRST, so the summary's first three always include them): panels are unique; a figure marked data-require-all-panels="RxC" shows every entry once, row-major
            const coords = [...f.querySelectorAll('[data-panel]')].map((pn) => pn.getAttribute('data-panel'));
            if (new Set(coords).size !== coords.length) productProblems.unshift(`duplicated panel(s): ${coords.join(' ')}`);
            const need = f.getAttribute('data-require-all-panels');
            if (need) {
              const [nr, nc] = need.split('x').map(Number);
              const want = []; for (let a = 1; a <= nr; a++) for (let c = 1; c <= nc; c++) want.push(`${a},${c}`);
              if (coords.join(' ') !== want.join(' ')) productProblems.unshift(`required panels ${want.join(' ')}, rendered ${coords.join(' ') || 'none'}`);
            }
          }
          // c12.24 (checkpoint 132): the Chapter 4 figures — every entry present and visible (not clipped by any
          // ancestor), determinant BARS drawn as side borders only and matrix BRACKETS with corners (computed style),
          // deleted row/column and pivot of each term correct, the shown minor equal to the surviving entries, every
          // minor/cofactor/term and the written total re-derived with exact BigInt fractions, the triangle's area, and
          // one equation per row of A.
          let detProblems = null;
          if (['determinant_expansion', 'triangle_area', 'matrix_equation'].includes(kindHere)) {
            detProblems = [];
            const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
            const F = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const k = gcd(n, d) || 1n; return [n / k, d / k]; };
            const parse = (t) => { const [n, d] = t.trim().replace('−', '-').split('/'); return F(BigInt(n), BigInt(d ?? '1')); };
            const show = (x) => `${x[0] < 0n ? '−' : ''}${x[0] < 0n ? -x[0] : x[0]}${x[1] === 1n ? '' : `/${x[1]}`}`;
            const add = (x, y) => F(x[0] * y[1] + y[0] * x[1], x[1] * y[1]), mul = (x, y) => F(x[0] * y[0], x[1] * y[1]);
            const det = (a) => { if (a.length === 1) return a[0][0]; let t = [0n, 1n]; for (let j = 0; j < a.length; j++) { const m = det(a.slice(1).map((r) => r.filter((_, c) => c !== j))); t = add(t, mul(a[0][j], j % 2 ? F(-m[0], m[1]) : m)); } return t; };
            const grid = (t) => [...t.querySelectorAll('tr')].map((r) => [...r.querySelectorAll('td')].map((c) => parse(c.textContent || '0')));
            const fbx = f.getBoundingClientRect();
            for (const t of f.querySelectorAll('table[data-delimiter]')) {
              const role = t.getAttribute('data-matrix-role'), rows = [...t.querySelectorAll('tr')];
              const cells = [...t.querySelectorAll('td')];
              for (const c of cells) {
                if (!(c.textContent || '').trim()) detProblems.unshift(`${role} entry ${c.getAttribute('data-entry')} is empty`);
                const r = c.getBoundingClientRect();
                if (r.width === 0 || r.left < fbx.left - 1 || r.right > fbx.right + 1 || r.right > vw + 1) detProblems.unshift(`${role} cell ${c.getAttribute('data-entry')} not fully visible`);
                else for (let a = c.parentElement; a && a !== f.parentElement; a = a.parentElement) {
                  const ov = getComputedStyle(a); if (ov.overflowX === 'visible' && ov.overflowY === 'visible') continue;
                  const ar = a.getBoundingClientRect();
                  if (r.left < ar.left - 1 || r.right > ar.right + 1) { detProblems.unshift(`${role} cell ${c.getAttribute('data-entry')} clipped by its container`); break; }
                }
              }
              // c12.25: bars versus brackets is now checked for every matrix figure by delimProblems below
            }
            try {
              if (kindHere === 'determinant_expansion' && f.getAttribute('data-mode') === 'cross') {
                const A = grid(f.querySelector('[data-matrix-role="determinant"]'));
                if ((f.querySelector('[data-value]')?.textContent || '') !== show(det(A))) detProblems.unshift('cross: written value differs from the determinant');
              } else if (kindHere === 'determinant_expansion') {
                const panels = [...f.querySelectorAll('[data-term]')]; let sum = [0n, 1n], n = 0;
                for (const pn of panels) {
                  const [i, j] = pn.getAttribute('data-term').split(',').map(Number);
                  const big = pn.querySelector('[data-matrix-role="determinant"]'), A = grid(big); n = A.length;
                  for (const c of big.querySelectorAll('td')) {
                    const [r, k] = c.getAttribute('data-entry').split(',').map(Number);
                    if ((c.getAttribute('data-deleted') === 'true') !== (r === i || k === j)) detProblems.unshift(`term ${i},${j}: cell ${r},${k} wrongly ${c.getAttribute('data-deleted') === 'true' ? 'crossed out' : 'kept'}`);
                    if ((c.getAttribute('data-pivot') === 'true') !== (r === i && k === j)) detProblems.unshift(`term ${i},${j}: pivot highlight on ${r},${k}`);
                  }
                  const surv = A.filter((_, r) => r !== i - 1).map((row) => row.filter((_, k) => k !== j - 1));
                  if (JSON.stringify(grid(pn.querySelector('[data-matrix-role="minor"]')).map((r) => r.map(show))) !== JSON.stringify(surv.map((r) => r.map(show)))) detProblems.unshift(`term ${i},${j}: minor array differs from the surviving entries`);
                  const m = det(surv), cof = (i + j) % 2 ? F(-m[0], m[1]) : m;
                  if ((pn.querySelector('[data-minor-value]')?.textContent || '') !== show(m)) detProblems.push(`term ${i},${j}: minor value`);
                  if ((pn.querySelector('[data-cofactor-value]')?.textContent || '') !== show(cof)) detProblems.push(`term ${i},${j}: cofactor value`);
                  if (pn.getAttribute('data-sign') !== ((i + j) % 2 ? '−' : '+')) detProblems.push(`term ${i},${j}: sign`);
                  const tv = pn.querySelector('[data-term-value]');
                  if (tv) { const tt = mul(A[i - 1][j - 1], cof); sum = add(sum, tt); if (tv.textContent !== show(tt)) detProblems.push(`term ${i},${j}: term value`); }
                }
                if (f.getAttribute('data-mode') === 'expansion') {
                  const [lk, li] = (f.getAttribute('data-along') || ',').split(',');
                  const want = Array.from({ length: n }, (_, t) => (lk === 'row' ? `${li},${t + 1}` : `${t + 1},${li}`)).join(' ');
                  if (panels.map((pn) => pn.getAttribute('data-term')).join(' ') !== want) detProblems.unshift(`expansion terms ${panels.map((pn) => pn.getAttribute('data-term')).join(' ')} differ from the line ${want}`);
                  if ((f.querySelector('[data-sum] [data-value]')?.textContent || '') !== show(sum)) detProblems.unshift('written total differs from the sum of the terms');
                }
              } else if (kindHere === 'triangle_area') {
                const V = grid(f.querySelector('[data-matrix-role="determinant"]')), d = det(V), ar = mul([1n, 2n], d[0] < 0n ? F(-d[0], d[1]) : d);
                if ((f.querySelector('[data-value]')?.textContent || '') !== show(ar)) detProblems.unshift('written area differs from ½|Δ|');
                if (f.querySelectorAll('[data-vertex]').length !== 3) detProblems.unshift('three vertices are not drawn');
                if (!f.querySelector(d[0] === 0n ? '[data-shape="segment"]' : '[data-shape="triangle"]')) detProblems.unshift('the drawn shape does not match collinearity');
                for (const tx of f.querySelectorAll('[data-vertex-label]')) { const r = tx.getBoundingClientRect(); if (r.width === 0 || r.left < fbx.left - 1 || r.right > fbx.right + 1) detProblems.unshift(`vertex label "${tx.textContent}" clipped`); }
                // c12.25: each drawn vertex label must name the coordinates in its row of Δ, and the written Δ must be det V
                [...f.querySelectorAll('[data-vertex-label]')].forEach((tx, k) => {
                  const m = (tx.textContent || '').replace(/\u2212/g, '-').match(/\(\s*([^,]+),\s*([^)]+)\)/);
                  if (!m || !V[k] || show(parse(m[1].replace(/-/g, '−'))) !== show(V[k][0]) || show(parse(m[2].replace(/-/g, '−'))) !== show(V[k][1])) detProblems.unshift(`vertex ${k + 1} label "${tx.textContent}" differs from row ${k + 1} of Δ`);
                });
                const sg = f.querySelector('[data-signed]')?.textContent || '';
                if (sg !== '—' && sg !== show(d)) detProblems.unshift('written Δ differs from the vertex determinant');
              } else if (kindHere === 'matrix_equation') {
                if (f.querySelectorAll('[data-equation]').length !== Number(f.getAttribute('data-equations'))) detProblems.unshift('an equation is missing');
                if (f.querySelectorAll('[data-matrix-role="coefficients"] tr').length !== Number(f.getAttribute('data-equations'))) detProblems.unshift('A does not have one row per equation');
                // c12.25: every written equation must say exactly what its row of A and its entry of B say (a plausible
                // equation with one wrong coefficient or constant is a mathematically different system)
                const Ag = grid(f.querySelector('[data-matrix-role="coefficients"]')), Bg = grid(f.querySelector('[data-matrix-role="constants"]'));
                const vars = [...f.querySelectorAll('[data-matrix-role="unknowns"] td')].map((c) => (c.textContent || '').trim());
                [...f.querySelectorAll('[data-equation]')].forEach((li, k) => {
                  const [lhs, rhs] = (li.textContent || '').split('=');
                  const coef = vars.map(() => [0n, 1n]);
                  for (const t of (lhs || '').replace(/\s+/g, '').matchAll(/([+−-]?)(\(?[0-9/]*\)?)([a-z])/g)) {
                    const v = vars.indexOf(t[3]); if (v < 0) continue;
                    const mag = t[2].replace(/[()]/g, ''); let c = mag ? parse(mag) : [1n, 1n];
                    if (t[1] === '−' || t[1] === '-') c = F(-c[0], c[1]);
                    coef[v] = c;
                  }
                  const want = Ag[k] || []; const cst = parse((rhs || '').trim());
                  if (coef.length !== want.length || coef.some((c, j) => show(c) !== show(want[j])) || !Bg[k] || show(cst) !== show(Bg[k][0])) detProblems.unshift(`equation ${k + 1} "${(li.textContent || '').trim()}" differs from row ${k + 1} of A and B`);
                });
              }
            } catch (e) { detProblems.unshift(`figure could not be read: ${String(e).slice(0, 80)}`); }
          }
          // c12.26 (checkpoint 134): the Chapter 5 continuity graph, from what is drawn — every circle sits where its
          // data-point says (within 0.5 user units); a filled dot is filled and an open circle is white (computed
          // style); no polyline segment crosses a declared break; every negative tick carries a minus sign; a
          // definition with several cases has a brace.
          if (kindHere === 'continuity_graph') {
            detProblems = [];
            try {
              const [xMin, , , yMax, unit] = (f.getAttribute('data-scale') || '').split(',').map(Number);
              const breaks = (f.getAttribute('data-breaks') || '').split(',').filter(Boolean).map(Number);
              const num = (t) => { const [n, d] = t.replace('−', '-').split('/').map(Number); return d ? n / d : n; };
              for (const c of f.querySelectorAll('circle[data-point]')) {
                const [xs, ys] = c.getAttribute('data-point').split(',');
                const cx = parseFloat(c.getAttribute('cx')), cy = parseFloat(c.getAttribute('cy'));
                if (Math.abs(cx - (num(xs) - xMin) * unit) > 0.5 || Math.abs(cy - (yMax - num(ys)) * unit) > 0.5) detProblems.push(`point (${xs}, ${ys}) drawn at the wrong place`);
                const fill = getComputedStyle(c).fill; const white = /rgb\(255, 255, 255\)|#fff/i.test(fill);
                if ((c.getAttribute('data-kind') === 'open') !== white) detProblems.push(`point (${xs}, ${ys}) ${c.getAttribute('data-kind')} but drawn ${white ? 'open' : 'filled'}`);
                if (!c.getBoundingClientRect().width) detProblems.push(`point (${xs}, ${ys}) not visible`);
              }
              for (const pl of f.querySelectorAll('polyline')) {
                const xsv = (pl.getAttribute('points') || '').trim().split(/\s+/).map((pp) => parseFloat(pp.split(',')[0]) / unit + xMin);
                for (let i = 1; i < xsv.length; i += 1) for (const z of breaks) if (xsv[i - 1] < z - 1e-6 && xsv[i] > z + 1e-6) detProblems.push(`a branch is drawn across the break at ${z}`);
              }
              const ticks = [...f.querySelectorAll('[data-tick]')].map((t) => t.textContent || '');
              if (ticks.some((t) => !/^(−\d+|\d+)$/.test(t))) detProblems.push(`tick label malformed: ${ticks.filter((t) => !/^(−\d+|\d+)$/.test(t)).join(' ')}`);
              if (f.querySelectorAll('[data-case]').length > 1 && !f.querySelector('[data-brace]')) detProblems.push('a definition in cases has no brace');
            } catch (e) { detProblems.unshift(`figure could not be read: ${String(e).slice(0, 80)}`); }
          }
          // c12.28 (checkpoint 136): the parametric curve, from what is drawn — every marker sits where its data-point says;
          // every tangent is centred on a marker and, when it carries a slope, is drawn with that slope; every negative tick
          // carries a minus sign; the parameter range is written; arrows exist.
          if (kindHere === 'parametric_curve') {
            detProblems = [];
            try {
              const [xMin, , , yMax, unit] = (f.getAttribute('data-scale') || '').split(',').map(Number);
              const num = (t) => { const [n, d] = t.replace('−', '-').split('/').map(Number); return d ? n / d : n; };
              const marks = [];
              for (const c of f.querySelectorAll('circle[data-point]')) {
                const [xs, ys] = c.getAttribute('data-point').split(',');
                const cx = parseFloat(c.getAttribute('cx')), cy = parseFloat(c.getAttribute('cy'));
                if (Math.abs(cx - (num(xs) - xMin) * unit) > 0.5 || Math.abs(cy - (yMax - num(ys)) * unit) > 0.5) detProblems.push(`marker (${xs}, ${ys}) drawn at the wrong place`);
                if (!c.getBoundingClientRect().width) detProblems.push(`marker (${xs}, ${ys}) not visible`);
                marks.push([cx, cy]);
              }
              for (const g of f.querySelectorAll('[data-tangent]')) {
                const l = g.querySelector('line'); const x1 = +l.getAttribute('x1'), y1 = +l.getAttribute('y1'), x2 = +l.getAttribute('x2'), y2 = +l.getAttribute('y2');
                const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
                if (!marks.some(([a, b]) => Math.abs(a - mx) < 0.5 && Math.abs(b - my) < 0.5)) detProblems.push(`tangent at t = ${g.getAttribute('data-tangent')} not at a marked point`);
                const st = g.getAttribute('data-slope'); if (st && Math.abs((y1 - y2) / (x2 - x1) - num(st)) > 1e-6) detProblems.push(`tangent at t = ${g.getAttribute('data-tangent')} drawn with the wrong slope`);
              }
              const ticks = [...f.querySelectorAll('[data-tick]')].map((t) => t.textContent || '');
              if (ticks.some((t) => !/^(−\d+|\d+)$/.test(t))) detProblems.push('tick label malformed');
              if (!f.querySelector('[data-trange]')) detProblems.push('parameter range not written');
              if (!f.querySelector('[data-arrow]')) detProblems.push('no direction arrow');
            } catch (e) { detProblems.unshift(`figure could not be read: ${String(e).slice(0, 80)}`); }
          }
          // c12.25 (checkpoint 133): DELIMITERS, by computed style, in every figure that draws a matrix or a determinant.
          // Matrix brackets = both side strokes + four short corner serifs and NO full-width top/bottom border (the
          // c12.24 "closed box"); determinant bars = side strokes only. matrix_array and matrix_product tables are
          // brackets by definition; other tables declare data-delimiter.
          const delimProblems = [];
          // c12.25: in a matrix_array, every entry cell must be fully visible (a clipped fractional entry is a wrong number)
          if (kindHere === 'matrix_array') {
            for (const c of f.querySelectorAll('td[data-entry]')) {
              const r = c.getBoundingClientRect(), fb2 = f.getBoundingClientRect();
              const inner = c.querySelector('span') || c;
              if (r.width === 0 || r.right > fb2.right + 1 || r.right > vw + 1 || inner.scrollWidth > inner.clientWidth + 1 || c.scrollWidth > c.clientWidth + 1) delimProblems.push(`entry ${c.getAttribute('data-entry')} not fully visible`);
            }
          }
          for (const t of f.querySelectorAll('table')) {
            const tds = [...t.querySelectorAll('td[data-entry]')]; if (!tds.length) continue;
            const delim = t.getAttribute('data-delimiter') || (['matrix_array', 'matrix_product'].includes(kindHere) ? 'brackets' : null);
            if (!delim) continue;
            const role = t.getAttribute('data-matrix-role') || kindHere;
            const bw2 = (c, side) => parseFloat(getComputedStyle(c)[`border${side}Width`]) || 0;
            const trs = [...t.querySelectorAll('tr')].filter((r) => r.querySelector('td[data-entry]'));
            const firsts = trs.map((r) => r.querySelector('td[data-entry]')), lasts = trs.map((r) => [...r.querySelectorAll('td[data-entry]')].at(-1));
            const sides = firsts.every((c) => bw2(c, 'Left') >= 1.5) && lasts.every((c) => bw2(c, 'Right') >= 1.5);
            const boxed = tds.some((c) => bw2(c, 'Top') > 0 || bw2(c, 'Bottom') > 0);
            const serif = (c, k) => (c.getAttribute('data-bracket-corners') || '').split(' ').includes(k) && /gradient/.test(getComputedStyle(c).backgroundImage);
            if (delim === 'brackets') {
              if (!sides) delimProblems.push(`${role}: matrix bracket side missing`);
              else if (boxed) delimProblems.push(`${role}: matrix drawn as a closed box, not square brackets`);
              else if (!serif(firsts[0], 'lt') || !serif(lasts[0], 'rt') || !serif(firsts.at(-1), 'lb') || !serif(lasts.at(-1), 'rb')) delimProblems.push(`${role}: matrix bracket corners missing (reads as determinant bars)`);
            } else if (delim === 'bars' && (!sides || boxed || tds.some((c) => c.hasAttribute('data-bracket-corners')))) {
              delimProblems.push(`${role}: determinant bars missing or drawn as brackets`);
            }
          }
          const sc = f.querySelector('.overflow-x-auto');
          figs.push({ delimProblems, kind: f.getAttribute('data-visual-kind'), w: Math.round(box.width), h: Math.round(box.height),
            alt: (f.getAttribute('aria-label') || '').length, minFont: Math.round(minFont * 10) / 10,
            minSvgTextPx: f.__minSvgPx === 99 ? null : Math.round(f.__minSvgPx * 10) / 10,
            svgTextClipped: f.__svgClip || 0,
            collisionPairs: f.__collPairs || [],
            detProblems,
            localScroll: sc ? sc.scrollWidth > sc.clientWidth + 1 : false, squareRatio, endpointsVisible, tableRows, tableCellsClipped,
            mirrorSlope: f.__mirrorSlope ?? null, reflectedEndpointErrorPx: f.__reflectPx ?? null, productPanels, productProblems });
        }
        const main = document.querySelector('main')?.innerText || '';
        const leak = main.match(/:\s*(?:true|false|undefined|NaN|Infinity|null)\b|\[object [A-Z]|\{"[a-z]+":/);
        const labelLine = window.__labelLine || 0; window.__labelLine = 0;
        const labelLineDetail = window.__labelLineDetail || []; window.__labelLineDetail = [];
        // c12.17 — vector names: the drawn arrow must sit above ITS name and span it.
        let vecBad = 0; let vecCount = 0;
        for (const v of document.querySelectorAll('.vec-name')) {
          const n = v.getBoundingClientRect(); const a = v.querySelector('.vec-arrow')?.getBoundingClientRect();
          if (n.width === 0) continue;
          vecCount += 1;
          if (!a || a.width < n.width * 0.5 || a.left < n.left - 2 || a.right > n.right + 4 || a.top > n.top + n.height * 0.45) vecBad += 1;
        }
        // c12.17 — missing glyphs. A character the fonts cannot draw renders
        // like a private-use code point (a box or nothing). Draw each distinct
        // non-ASCII character of the visible text with the page font and
        // compare pixels with U+E000 and U+10FFFD.
        const vis = (document.querySelector('main')?.innerText || '');
        const chars = [...new Set([...vis].filter((ch) => ch.codePointAt(0) > 127 && !/\s/.test(ch)))];
        const font = getComputedStyle(document.querySelector('main') || document.body).font;
        const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const cx = cv.getContext('2d', { willReadFrequently: true });
        const sig = (ch) => { cx.clearRect(0, 0, 40, 40); cx.font = font.replace(/\d+(\.\d+)?px/, '28px'); cx.fillStyle = '#000'; cx.textBaseline = 'middle'; cx.fillText(`a${ch}`, 2, 20); return cx.getImageData(0, 0, 40, 40).data.join(','); };
        const tofu = new Set([sig('\uE000'), sig(String.fromCodePoint(0x10FFFD))]);
        const missing = chars.filter((ch) => tofu.has(sig(ch)));
        return { over, clip, coll, figs, leak: leak ? leak[0] : null, labelLine, labelLineDetail, vecBad, vecCount, missing, chars: chars.length };
      });
      r.overflowPx = Math.max(r.overflowPx, g.over); r.clipped += g.clip; r.labelCollisions += g.coll;
      for (const fg of g.figs) for (const cp of fg.collisionPairs || []) (r.collisionDetail ||= []).push(`${fg.kind}: ${cp}`);
      r.labelLineCrossings = (r.labelLineCrossings || 0) + g.labelLine;
      if (g.labelLineDetail.length) r.labelLineDetail = [...(r.labelLineDetail || []), ...g.labelLineDetail.map((d) => `${s}: ${d}`)];
      r.vectorNames = (r.vectorNames || 0) + g.vecCount; r.vectorArrowMisplaced = (r.vectorArrowMisplaced || 0) + g.vecBad;
      r.missingGlyphs = [...new Set([...(r.missingGlyphs || []), ...g.missing])]; r.glyphsChecked = Math.max(r.glyphsChecked || 0, g.chars);
      if (g.leak) r.leaks.push(`${s}: ${g.leak}`);
      r.figures.push(...g.figs.map((x) => ({ stage: s, ...x })));
      // c12.18 — the shared Visual wrapper (display: contents) carries the kind for families whose own root is
      // not a figure[data-visual-kind] (e.g. real_function_graph). Its box is empty, so measure its first child.
      const wrapped = await p.evaluate(() => [...document.querySelectorAll('div[data-visual-kind]')]
        .filter((d) => !d.querySelector('figure[data-visual-kind]'))
        .map((d) => ({ kind: d.getAttribute('data-visual-kind'), w: Math.round((d.firstElementChild?.getBoundingClientRect().width) || 0) }))
        .filter((x) => x.w > 0));
      r.figures.push(...wrapped.map((x) => ({ stage: s, kind: x.kind, w: x.w, viaWrapper: true })));
      // c12.17 — a matrix whose frame needs sideways scrolling hides columns with
      // no visible cue (a 3 × 3 read as 3 × 2). Recorded before, now a failure.
      for (const x of g.figs) if (x.kind === 'matrix_array' && x.localScroll) r.problems.push(`stage "${s}": matrix frame overflows (columns hidden) at ${x.w}px`);
      // c12.18 — Chapter 1 diagrams must stay readable: smallest rendered label at least READABLE_MIN_PX
      for (const x of g.figs) if (x.svgTextClipped) r.problems.push(`stage "${s}": ${x.svgTextClipped} SVG label(s) clipped by their figure in ${x.kind} at ${w}px`);
      for (const x of g.figs) if (READABLE_KINDS.includes(x.kind) && x.minSvgTextPx !== null && x.minSvgTextPx < READABLE_MIN_PX) r.problems.push(`stage "${s}": ${x.kind} label renders at ${x.minSvgTextPx}px (< ${READABLE_MIN_PX}px) at ${w}px`);
      // c12.20: Chapter 2 families
      for (const x of g.figs) if (x.kind === 'inverse_trig_graph' && (x.squareRatio === null || Math.abs(x.squareRatio - 1) > 0.01)) r.problems.push(`stage "${s}": inverse graph not drawn on equal axes (ratio ${x.squareRatio}) at ${w}px`);
      for (const x of g.figs) if (x.kind === 'inverse_trig_graph' && (x.mirrorSlope === null || Math.abs(x.mirrorSlope + 1) > 0.01 || x.reflectedEndpointErrorPx > 1.5)) r.problems.push(`stage "${s}": mirror line slope ${x.mirrorSlope}, reflected endpoints off by ${x.reflectedEndpointErrorPx}px at ${w}px`);
      // c12.22: the row-by-column product family
      for (const x of g.figs) if (x.delimProblems && x.delimProblems.length) r.problems.push(`stage "${s}": ${x.kind}: ${x.delimProblems.slice(0, 3).join('; ')} at ${w}px`);
      for (const x of g.figs) if (x.detProblems && x.detProblems.length) r.problems.push(`stage "${s}": ${x.kind}: ${x.detProblems.slice(0, 3).join('; ')} at ${w}px`);
      for (const x of g.figs) if (x.kind === 'matrix_product' && (!x.productPanels || x.productProblems.length)) r.problems.push(`stage "${s}": matrix product (${x.productPanels} panels): ${x.productProblems.slice(0, 3).join('; ') || 'no panels'} at ${w}px`);
      for (const x of g.figs) if (x.kind === 'inverse_branch_table' && (x.tableRows !== 6 || x.tableCellsClipped > 0 || x.minFont < READABLE_MIN_PX)) r.problems.push(`stage "${s}": branch table rows ${x.tableRows}, clipped cells ${x.tableCellsClipped}, smallest text ${x.minFont}px at ${w}px`);

      // c12.19: C12_SHOTS_WIDTHS=320,1440 chooses the widths; default 390 and 1440 (C12_SHOTS_ALL_WIDTHS: every width)
      const shotWidths = process.env.C12_SHOTS_WIDTHS ? process.env.C12_SHOTS_WIDTHS.split(',').map(Number) : [390, 1440];
      if (process.env.C12_SHOTS && (process.env.C12_SHOTS_ALL_WIDTHS || shotWidths.includes(w)) && (s === 'See it' || s === 'Try it')) {
        fs.mkdirSync(process.env.C12_SHOTS, { recursive: true });
        await p.screenshot({ path: path.join(process.env.C12_SHOTS, `${ENGINE === 'chrome' ? '' : `${ENGINE}_`}${L.id.slice(6, 30)}_${w}_${s.replace(/ /g, '')}.png`), fullPage: true });
      }
      if (s === 'Worked examples') {
        // step every example to its answer band
        let guard = 0;
        while (guard < 60 && await p.evaluate(() => {
          const btn = [...document.querySelectorAll('button')].find((e) => /^Next step/.test((e.textContent || '').trim()));
          if (!btn) return false; btn.click(); return true;
        })) { guard += 1; await sleep(60); }
        r.answerBands = await p.evaluate(() => [...document.querySelectorAll('.bg-correct-50')].filter((e) => /^Answer/.test((e.textContent || '').trim())).length);
        r.workedExampleCards = await p.evaluate(() => [...document.querySelectorAll('p')].filter((e) => /^Worked example \d+$/.test((e.textContent || '').trim())).length);
        if (r.answerBands !== r.workedExampleCards) r.problems.push(`answer bands ${r.answerBands} for ${r.workedExampleCards} worked examples`);
        const g2 = await p.evaluate(() => [...document.querySelectorAll('figure[data-visual-kind]')].filter((f) => f.getBoundingClientRect().width > 0).map((f) => f.getAttribute('data-visual-kind')));
        r.figures.push(...g2.map((k) => ({ stage: 'Worked examples', kind: k })));
      }
      if (s === 'Try it') {
        const fb = await p.evaluate(async () => {
          const toggles = [...document.querySelectorAll('[data-feedback-toggle]')];
          toggles.forEach((t) => t.click());
          await new Promise((res) => setTimeout(res, 150));
          const shown = [...document.querySelectorAll('[data-feedback]')];
          return { toggles: toggles.length, shown: shown.length, withWhy: shown.filter((x) => /Why:/.test(x.textContent || '')).length };
        });
        r.feedback = fb;
        if (fb.toggles === 0 || fb.shown !== fb.toggles) r.problems.push('feedback not revealed');
      }
      // c12.28 (checkpoint 136): a lesson with a mastery check shows it in "Think deeper", and every item reveals an answer
      // with its reasoning. Lessons without one must not show an empty section.
      if (s === 'Think deeper') {
        const mc = await p.evaluate(async () => {
          const sec = document.querySelector('[data-mastery-check]');
          if (!sec) return { present: false, items: 0, shown: 0, withWhy: 0 };
          const items = sec.querySelectorAll('[data-mastery-item]').length;
          const toggles = [...sec.querySelectorAll('[data-feedback-toggle]')]; toggles.forEach((t) => t.click());
          await new Promise((res) => setTimeout(res, 150));
          const shown = [...sec.querySelectorAll('[data-feedback]')];
          return { present: true, items, shown: shown.length, withWhy: shown.filter((x) => /Why:/.test(x.textContent || '')).length };
        });
        r.mastery = mc;
        if (L.mastery && (!mc.present || mc.items !== L.mastery || mc.shown !== mc.items || mc.withWhy !== mc.items)) r.problems.push(`mastery check: ${JSON.stringify(mc)} for ${L.mastery} items`);
        if (!L.mastery && mc.present) r.problems.push('mastery check shown on a lesson without one');
      }
    }
    // ---- primary control hit test (Finish lesson) and bottom clearance ----
    const finish = await p.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((e) => /^Finish lesson/.test((e.textContent || '').trim()));
      if (!btn) return { present: false };
      btn.scrollIntoView({ block: 'center' });
      const rr = btn.getBoundingClientRect();
      const hit = document.elementFromPoint(rr.left + rr.width / 2, rr.top + rr.height / 2);
      return { present: true, hit: hit === btn || btn.contains(hit) };
    });
    r.finishControl = finish;
    if (w < 768) r.bottomClearance = await measureBottomClearance(p);
    // ---- completion and persistence across reload ----
    await clickByText(p, 'Finish lesson', 500);
    await p.reload({ waitUntil: 'networkidle2' });
    await sleep(500);
    await clickByText(p, 'Learn');
    await clickByText(p, chapterTitle, 500);
    r.completedAfterReload = await p.evaluate((id) => /Completed/.test(document.querySelector(`[data-artifact-id="${id}"]`)?.innerText || ''), L.id);
    r.persistedKey = await p.evaluate((id) => (localStorage.getItem('pragati.learnProgress.v1') || '').includes(id), L.id);
    // ---- required figure kinds visible ----
    const seenKinds = new Set(r.figures.filter((f) => f.w === undefined || f.w > 0).map((f) => f.kind));
    r.requiredKindsVisible = L.kinds.every((k) => seenKinds.has(k));
    if (!r.requiredKindsVisible) r.problems.push(`required kinds missing: ${L.kinds.filter((k) => !seenKinds.has(k))}`);
    if (r.overflowPx > 0) r.problems.push(`page overflow ${r.overflowPx}px`);
    if (r.clipped > 0) r.problems.push(`${r.clipped} clipped figure elements`);
    if (r.labelCollisions > 0) r.problems.push(`${r.labelCollisions} label collisions`);
    if (r.labelLineCrossings > 0) r.problems.push(`${r.labelLineCrossings} point labels cross a drawn line`);
    if (r.vectorArrowMisplaced > 0) r.problems.push(`${r.vectorArrowMisplaced} vector names with a misplaced arrow`);
    if (r.missingGlyphs.length) r.problems.push(`missing glyphs: ${r.missingGlyphs.map((c) => `U+${c.codePointAt(0).toString(16)}`).join(' ')}`);
    if (r.leaks.length) r.problems.push('implementation values leaked');
    if (!r.completedAfterReload) r.problems.push('completion not persisted across reload');
    if (r.bottomClearance && r.bottomClearance.pass === false) r.problems.push('bottom-nav clearance');
    if (!finish.present || !finish.hit) r.problems.push('finish control not hit-testable');
    results.push(r);
  }
  for (const r of results.filter((x) => x.viewport === `${w}x${h}`)) r.consoleErrors = errs.length;
  if (errs.length) for (const r of results.filter((x) => x.viewport === `${w}x${h}`)) r.problems.push(`console errors: ${errs.slice(0, 3).join(' / ')}`);
  void seeded;
  await p.close();
}
await b.close();
const out = { generatedBy: 'tools/browser-qa/walkClass12Pilot.mjs (checkpoint 124)', stage: stageLabel, ...(process.env.C12_INJECT_CSS ? { NEGATIVE_CONTROL_injectedCss: process.env.C12_INJECT_CSS } : {}), ...(process.env.C12_INJECT_JS ? { NEGATIVE_CONTROL_injectedJs: process.env.C12_INJECT_JS } : {}), servedBuild: SERVED, build: 'vite preview build with VITE_ENABLE_AUTHORED_LEARN_PREVIEW=true, served on :4173',
  browser: ENGINE === 'chrome' ? 'headless Chrome via puppeteer' : `Playwright ${ENGINE} (Linux build; not a real device${ENGINE === 'webkit' ? ', not Safari' : ''})`, viewports: VIEWPORTS.map(([w, h]) => `${w}x${h}`), lessons: LESSONS,
  runs: results.length, problems: results.reduce((n, r) => n + r.problems.length, 0), results };
const file = path.join('class12-source', 'inspection', `CLASS12_PILOT_BROWSER_QA.${stageLabel}${ENGINE === 'chrome' ? '' : `.${ENGINE}`}.json`);
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
for (const r of results) console.log(`${r.viewport.padEnd(9)} ${r.id.slice(0, 44).padEnd(46)} ${r.problems.length ? 'PROBLEMS: ' + r.problems.join('; ') : 'ok'}`);
console.log(`runs ${out.runs} problems ${out.problems} -> ${file}`);
if (out.runs !== LESSONS.length * VIEWPORTS.length) { console.error(`expected ${LESSONS.length * VIEWPORTS.length} runs, got ${out.runs}`); process.exit(3); }
process.exit(out.problems ? 1 : 0);
