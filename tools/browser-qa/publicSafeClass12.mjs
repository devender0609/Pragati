// ===========================================================================
// v0.84.0-c12.16 checkpoint 124 — PUBLIC-SAFE CHECK OF THE CLASS 12 PILOT.
//
// Runs against a build made WITHOUT VITE_ENABLE_AUTHORED_LEARN_PREVIEW,
// served on :4173. As the same seeded Class 12 student the preview walk
// uses, it opens Learn and proves that no pilot chapter, lesson row or
// lesson route is reachable, and that no "Internal preview" notice shows.
//
// Usage: node tools/browser-qa/publicSafeClass12.mjs
// Writes class12-source/inspection/CLASS12_PILOT_PUBLIC_SAFE.json
// ===========================================================================
import fs from 'node:fs';
import pup from 'puppeteer';
import { seedStudentForBrowserQa, clickByText } from './studentFixture.mjs';
import { requireServedBuild } from './servedBuild.mjs';

// c12.19: this check is meaningful only against an identified PUBLIC build
const SERVED = await requireServedBuild('public');

const STUDENT = { id: 'browser-qa-class12', name: 'QA Student', grade: 'class12', createdAt: 1_700_000_000_000 };
// c12.20: Chapter 2 joins; the artifact ids are read from the generated ledger as well as the pilot list
const CHAPTER_TITLES = ['Relations and Functions', 'Inverse Trigonometric Functions', 'Matrices', 'Vector Algebra'];
const PILOT_IDS = ['ncert_lemh1_s1_4_f1_composition_lesson', 'ncert_lemh1_s3_2_matrix_order_lesson', 'ncert_lemh1_s3_3_types_lesson',
  'ncert_lemh1_s3_3_1_equality_lesson', 'ncert_lemh1_s3_4_1_addition_lesson', 'ncert_lemh1_s3_4_2_scalar_multiple_lesson',
  'ncert_lemh2_s10_2_vectors_lesson',
  ...JSON.parse(fs.readFileSync('class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json', 'utf8')).artifacts.map((a) => a.contentArtifactId)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const out = { ranAt: new Date().toISOString(), server: SERVED.origin, servedBuild: SERVED, results: [], problems: [] };
const b = await pup.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const p = await b.newPage();
  await p.setViewport({ width: w, height: h });
  await seedStudentForBrowserQa(p, { student: STUDENT, expectGradeLabel: /CLASS 12/i });
  await p.goto(SERVED.origin, { waitUntil: 'networkidle2' });
  await sleep(400);
  await clickByText(p, 'Learn');
  await sleep(500);
  const seen = await p.evaluate((titles, ids) => {
    const t = document.body.innerText;
    return {
      student: /QA Student/.test(t) && /CLASS 12/i.test(t),
      previewNotice: /Internal preview/i.test(t),
      // a chapter row shows its title as a line of its own; the pre-existing
      // practice topic "Matrices, Derivatives & Integrals" must not count.
      chapterButtons: titles.filter((title) => [...document.querySelectorAll('button')]
        .some((e) => (e.innerText || '').split('\n').some((line) => line.trim() === title))),
      artifactRows: ids.filter((id) => document.querySelector(`[data-artifact-id="${id}"]`)),
      anyLemhRow: document.querySelectorAll('[data-artifact-id^="ncert_lemh"]').length,
      lessonRoute: document.querySelector('[data-lesson-route]')?.getAttribute('data-lesson-route') || null,
      learnText: t.slice(0, 400),
    };
  }, CHAPTER_TITLES, PILOT_IDS);
  const r = { viewport: `${w}x${h}`, ...seen };
  if (!seen.student) out.problems.push(`${r.viewport}: seeded Class 12 student not active`);
  if (seen.previewNotice) out.problems.push(`${r.viewport}: preview notice visible in the public build`);
  if (seen.chapterButtons.length) out.problems.push(`${r.viewport}: pilot chapters listed: ${seen.chapterButtons}`);
  if (seen.artifactRows.length || seen.anyLemhRow) out.problems.push(`${r.viewport}: pilot lesson rows present`);
  if (seen.lessonRoute) out.problems.push(`${r.viewport}: a lesson route is open`);
  out.results.push(r);
  await p.close();
}
await b.close();
fs.writeFileSync('class12-source/inspection/CLASS12_PILOT_PUBLIC_SAFE.json', `${JSON.stringify(out, null, 1)}\n`);
for (const r of out.results) console.log(r.viewport, 'chapters', r.chapterButtons.length, 'rows', r.artifactRows.length, 'route', r.lessonRoute, 'preview', r.previewNotice);
console.log('problems', out.problems.length);
process.exit(out.problems.length ? 1 : 0);
