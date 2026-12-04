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

const [stageLabel, ...argSpecs] = process.argv.slice(2);
// With no explicit specs, walk all seven authorized pilot artifacts (c12.17: an
// empty spec list previously produced "runs 0 problems 0", which is not a pass).
const PILOT_SPECS = [
  'ncert_lemh1_s1_4_f1_composition_lesson:composition_diagram',
  'ncert_lemh1_s3_2_matrix_order_lesson:matrix_array',
  'ncert_lemh1_s3_3_types_lesson:matrix_array',
  'ncert_lemh1_s3_3_1_equality_lesson:matrix_array',
  'ncert_lemh1_s3_4_1_addition_lesson:matrix_array',
  'ncert_lemh1_s3_4_2_scalar_multiple_lesson:matrix_array',
  'ncert_lemh2_s10_2_vectors_lesson:position_vector_3d',
];
const specs = argSpecs.length ? argSpecs : PILOT_SPECS;
if (!stageLabel) { console.error('usage: walkClass12Pilot.mjs <stageLabel> [lessonId:kind,...]'); process.exit(2); }
const LESSONS = specs.map((s) => {
  const [id, kinds = ''] = s.split(':');
  return { id, kinds: kinds ? kinds.split(',') : [] };
});
const STAGES = ['Learn the idea', 'See it', 'Worked examples', 'Try it', 'Think deeper'];
const VIEWPORTS = [[320, 700], [390, 844], [768, 1024], [1024, 768], [1440, 900]];
const STUDENT = { id: 'browser-qa-class12', name: 'QA Student', grade: 'class12', createdAt: 1_700_000_000_000 };
const CHAPTERS = { ncert_lemh1_ch01: 'Relations and Functions', ncert_lemh1_ch03: 'Matrices', ncert_lemh2_ch10: 'Vector Algebra' };
const chapterOf = (id) => (id.startsWith('ncert_lemh1_s1') ? 'ncert_lemh1_ch01' : id.startsWith('ncert_lemh1_s3') ? 'ncert_lemh1_ch03' : 'ncert_lemh2_ch10');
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
    await p.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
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
          const texts = [...f.querySelectorAll('svg text')].map((t) => t.getBoundingClientRect()).filter((x) => x.width > 0);
          for (let i = 0; i < texts.length; i += 1) for (let j = i + 1; j < texts.length; j += 1) {
            const a = texts[i]; const z = texts[j];
            const ox = Math.min(a.right, z.right) - Math.max(a.left, z.left);
            const oy = Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top);
            if (ox > 3 && oy > 3) coll += 1;
          }
          // c12.17 — point/coordinate labels must not lie across a drawn line
          // (axis, arrow, coordinate box). Real rendered boxes, real segments.
          if (f.getAttribute('data-visual-kind') === 'position_vector_3d') {
            const svg = f.querySelector('svg');
            const ctm = svg.getScreenCTM();
            const segs = [...svg.querySelectorAll('line')].map((l) => {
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
            for (const t of f.querySelectorAll('svg text[data-point-label], svg g[data-vector-label] text')) {
              const bx = t.getBoundingClientRect();
              for (const sg of segs) if (hits(sg, bx)) { window.__labelLine = (window.__labelLine || 0) + 1; (window.__labelLineDetail = window.__labelLineDetail || []).push(`${t.textContent} × line(${sg.map((v) => Math.round(v)).join(',')}) box(${[bx.left, bx.top, bx.right, bx.bottom].map(Math.round).join(',')})`); }
            }
          }
          const minFont = Math.min(99, ...[...f.querySelectorAll('svg text, td, th')].map((t) => parseFloat(getComputedStyle(t).fontSize) || 99));
          const sc = f.querySelector('.overflow-x-auto');
          figs.push({ kind: f.getAttribute('data-visual-kind'), w: Math.round(box.width), h: Math.round(box.height),
            alt: (f.getAttribute('aria-label') || '').length, minFont: Math.round(minFont * 10) / 10,
            localScroll: sc ? sc.scrollWidth > sc.clientWidth + 1 : false });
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
      r.labelLineCrossings = (r.labelLineCrossings || 0) + g.labelLine;
      if (g.labelLineDetail.length) r.labelLineDetail = [...(r.labelLineDetail || []), ...g.labelLineDetail.map((d) => `${s}: ${d}`)];
      r.vectorNames = (r.vectorNames || 0) + g.vecCount; r.vectorArrowMisplaced = (r.vectorArrowMisplaced || 0) + g.vecBad;
      r.missingGlyphs = [...new Set([...(r.missingGlyphs || []), ...g.missing])]; r.glyphsChecked = Math.max(r.glyphsChecked || 0, g.chars);
      if (g.leak) r.leaks.push(`${s}: ${g.leak}`);
      r.figures.push(...g.figs.map((x) => ({ stage: s, ...x })));
      // c12.17 — a matrix whose frame needs sideways scrolling hides columns with
      // no visible cue (a 3 × 3 read as 3 × 2). Recorded before, now a failure.
      for (const x of g.figs) if (x.kind === 'matrix_array' && x.localScroll) r.problems.push(`stage "${s}": matrix frame overflows (columns hidden) at ${x.w}px`);

      if (process.env.C12_SHOTS && (process.env.C12_SHOTS_ALL_WIDTHS || w === 390 || w === 1440) && (s === 'See it' || s === 'Try it')) {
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
const out = { generatedBy: 'tools/browser-qa/walkClass12Pilot.mjs (checkpoint 124)', stage: stageLabel, build: 'vite preview build with VITE_ENABLE_AUTHORED_LEARN_PREVIEW=true, served on :4173',
  browser: ENGINE === 'chrome' ? 'headless Chrome via puppeteer' : `Playwright ${ENGINE} (Linux build; not a real device${ENGINE === 'webkit' ? ', not Safari' : ''})`, viewports: VIEWPORTS.map(([w, h]) => `${w}x${h}`), lessons: LESSONS,
  runs: results.length, problems: results.reduce((n, r) => n + r.problems.length, 0), results };
const file = path.join('class12-source', 'inspection', `CLASS12_PILOT_BROWSER_QA.${stageLabel}${ENGINE === 'chrome' ? '' : `.${ENGINE}`}.json`);
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
for (const r of results) console.log(`${r.viewport.padEnd(9)} ${r.id.slice(0, 44).padEnd(46)} ${r.problems.length ? 'PROBLEMS: ' + r.problems.join('; ') : 'ok'}`);
console.log(`runs ${out.runs} problems ${out.problems} -> ${file}`);
if (out.runs !== LESSONS.length * VIEWPORTS.length) { console.error(`expected ${LESSONS.length * VIEWPORTS.length} runs, got ${out.runs}`); process.exit(3); }
process.exit(out.problems ? 1 : 0);
