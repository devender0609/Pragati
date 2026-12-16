// ===========================================================================
// v0.84.0-c12.17 checkpoint 125 — PUBLIC-SAFE BROWSER CHECK, ALL AUTHORED
// GRADES, CATALOGUE + DIRECT NAVIGATION + LOOKUP + ADMIN SURFACES.
//
// Run against a served build on :4173.
//   node tools/browser-qa/publicSafeAuthored.mjs public   <evidence.json>
//   node tools/browser-qa/publicSafeAuthored.mjs preview  <evidence.json>
//
// public: a student of every grade with authored lessons (6, 9, 10, 11, 12)
//   • Learn shows no authored lesson rows and no lesson route;
//   • DIRECT NAVIGATION: lessons have no URL route, so the only other
//     entries are persisted state and the admin previews. Every draft id is
//     seeded as completed progress and the page reloaded: still no row, no
//     route, no prose;
//   • LOOKUP: the rendered DOM and every script the page downloaded are
//     searched for draft prose markers;
//   • teacher → Admin & Research → Curriculum coverage: the public-build
//     banner shows, the page does not crash, the §7.4 and Chapter 7 draft
//     previews say "not available in this build" and render no prose.
// preview: NEGATIVE CONTROL — the same checks must FIND the drafts (rows,
//   prose, working previews), proving the checks can fail.
// Viewports: 390x844 and 1440x900. Headless Chrome only.
// ===========================================================================
import fs from 'node:fs';
import pup from 'puppeteer';
import { clickByText } from './studentFixture.mjs';
import { loadAuthoredRegistry, isPublished, payloadMarkers } from '../build/authoredRegistrySnapshot.mjs';
import { markerForms } from '../build/scanBundleForDrafts.mjs';
import { requireServedBuild } from './servedBuild.mjs';

const [mode, evidenceFile] = process.argv.slice(2);
if (!['public', 'preview'].includes(mode)) { console.error('usage: publicSafeAuthored.mjs public|preview <evidence.json>'); process.exit(2); }
// c12.19: the served build must be proved to be the build this run claims to check (public or preview)
const SERVED = await requireServedBuild(mode);
const ORIGIN = SERVED.origin;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const registry = await loadAuthoredRegistry(process.cwd());
const drafts = registry.chapters.flatMap((c) => c.sections.filter((s) => !isPublished(s)));
const proseMarkers = drafts.flatMap((s) => payloadMarkers(s).filter((m) => m.kind !== 'artifactId').map((m) => ({ ...m, artifact: s.contentArtifactId })));
const draftIds = drafts.map((s) => s.contentArtifactId);
const GRADES = ['class6', 'class9', 'class10', 'class11', 'class12'];

// c12.25 (checkpoint 133): the renderer keeps short mathematical phrases together with NO-BREAK SPACES ("3 × 3"),
// so the rendered text of a leaked draft can differ from its source marker only in U+00A0. Both sides are normalized
// before matching; the formatting is not weakened to suit the check. (A marker scan is leak evidence for these
// payloads, not a general application-security guarantee.)
const nbsp = (t) => t.replace(/\u00a0|\u202f/g, ' ');
const findProse = (text) => { const t = nbsp(text); return proseMarkers.filter((m) => markerForms(nbsp(m.text)).some((f) => t.includes(f))); };

async function fresh(page, { appMode, grade, progress }) {
  await page.goto(ORIGIN, { waitUntil: 'networkidle2' });
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('pragati.onboarding.v1', JSON.stringify({ completed: true, completedAt: Date.now() }));
    if (a.grade) localStorage.setItem('pragati.students.v1', JSON.stringify([{ id: `qa-${a.grade}`, name: 'QA Student', grade: a.grade, createdAt: 1_700_000_000_000 }]));
    localStorage.setItem('pragati.app_mode.v1', JSON.stringify(a.appMode));
    if (a.progress) localStorage.setItem('pragati.learnProgress.v1', JSON.stringify(a.progress));
  }, { appMode, grade, progress });
  await page.goto(ORIGIN, { waitUntil: 'networkidle2' });
  await sleep(500);
}

const out = { mode, ranAt: new Date().toISOString(), server: ORIGIN, servedBuild: SERVED, engine: 'headless Google Chrome (Puppeteer), Linux', drafts: drafts.length, results: [], problems: [] };
const b = await pup.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const vp = `${w}x${h}`;
  for (const grade of GRADES) {
    const p = await b.newPage();
    await p.setViewport({ width: w, height: h });
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    const scripts = new Map();
    p.on('response', async (res) => {
      if (/\.(js|css|json|map)$/.test(res.url())) { try { scripts.set(res.url(), await res.text()); } catch { /* ignore */ } }
    });
    // 1. catalogue
    await fresh(p, { appMode: 'student', grade });
    await clickByText(p, 'Learn');
    await sleep(400);
    // Open a chapter where the grade has one with authored lessons (rows
    // live inside chapters). In a public build there is no such chapter.
    const prefix = { class6: 'ncert_gp_c6', class9: 'ncert_iemh', class10: 'ncert_jemh', class11: 'ncert_kemh', class12: 'ncert_lemh' }[grade];
    const chapterTitle = registry.chapters.find((c) => c.officialChapterId.startsWith(prefix) && c.sections.length)?.title;
    const chapterOpened = await p.evaluate((t) => {
      const el = [...document.querySelectorAll('button')].find((e) => (e.innerText || '').split('\n').some((l) => l.trim() === t));
      if (el) el.click();
      return Boolean(el);
    }, chapterTitle);
    await sleep(400);
    const cat = await p.evaluate(() => ({
      rows: document.querySelectorAll('[data-artifact-id]').length,
      route: document.querySelector('[data-lesson-route]')?.getAttribute('data-lesson-route') ?? null,
      preview: /Internal preview/i.test(document.body.innerText),
      html: document.body.innerHTML,
    }));
    // 2. direct navigation through persisted progress for every draft id
    // learnProgress.ts schema: { [studentId]: { completed: string[], last?: string } }.
    const progress = { [`qa-${grade}`]: { completed: draftIds, last: draftIds[draftIds.length - 1] } };
    await fresh(p, { appMode: 'student', grade, progress });
    await clickByText(p, 'Learn');
    await sleep(400);
    const nav = await p.evaluate(() => ({
      rows: document.querySelectorAll('[data-artifact-id]').length,
      route: document.querySelector('[data-lesson-route]')?.getAttribute('data-lesson-route') ?? null,
      html: document.body.innerHTML,
    }));
    const downloaded = [...scripts.values()].join('\n');
    const r = {
      viewport: vp, grade,
      catalogue: { chapterOpened, rows: cat.rows, route: cat.route, previewNotice: cat.preview, proseInDom: findProse(cat.html).length },
      seededProgress: { rows: nav.rows, route: nav.route, proseInDom: findProse(nav.html).length },
      downloadedFiles: scripts.size, proseInDownloadedFiles: findProse(downloaded).length,
      pageErrors: errors,
    };
    out.results.push(r);
    await p.close();
  }
  // 3. admin surfaces
  const p = await b.newPage();
  await p.setViewport({ width: w, height: h });
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const toAdmin = async () => {
    await fresh(p, { appMode: 'student' });
    await clickByText(p, 'Switch to teacher mode →', 700);
    await clickByText(p, 'Admin & Research');
    await clickByText(p, 'Curriculum coverage', 1200);
  };
  await toAdmin();
  const adminPage = await p.evaluate(() => ({ banner: Boolean(document.querySelector('[data-authored-build-scope="public"]')), html: document.body.innerHTML, heading: /Curriculum evidence/.test(document.body.innerText) }));
  const openedDemo = await clickByText(p, 'Open the Section 7.4 reviewer preview', 700);
  const demo = await p.evaluate(() => ({ notice: Boolean(document.querySelector('[data-drafts-not-in-build]')), html: document.body.innerHTML }));
  await toAdmin();
  const openedCh7 = await clickByText(p, 'Open the Chapter 7 draft review', 700);
  const ch7 = await p.evaluate(() => ({ notice: Boolean(document.querySelector('[data-drafts-not-in-build]')), html: document.body.innerHTML }));
  out.results.push({
    viewport: vp, grade: 'admin',
    adminCoverage: { reached: adminPage.heading, publicBanner: adminPage.banner, proseInDom: findProse(adminPage.html).length },
    demonstrationPreview: { opened: openedDemo, notInBuildNotice: demo.notice, proseInDom: findProse(demo.html).length },
    chapter7Preview: { opened: openedCh7, notInBuildNotice: ch7.notice, proseInDom: findProse(ch7.html).length },
    pageErrors: errors,
  });
  await p.close();
}
await b.close();

// Expectations
for (const r of out.results) {
  const tag = `${r.viewport} ${r.grade}`;
  if (r.pageErrors.length) out.problems.push(`${tag}: page errors ${r.pageErrors.slice(0, 2)}`);
  if (r.grade === 'admin') {
    if (!r.adminCoverage.reached) out.problems.push(`${tag}: admin coverage page not reached`);
    if (!r.demonstrationPreview.opened || !r.chapter7Preview.opened) out.problems.push(`${tag}: a draft preview control was not found`);
    if (mode === 'public') {
      if (!r.adminCoverage.publicBanner) out.problems.push(`${tag}: public-build banner missing`);
      if (!r.demonstrationPreview.notInBuildNotice || !r.chapter7Preview.notInBuildNotice) out.problems.push(`${tag}: a draft preview did not say "not in this build"`);
      for (const k of ['adminCoverage', 'demonstrationPreview', 'chapter7Preview']) if (r[k].proseInDom) out.problems.push(`${tag}: draft prose in ${k}`);
    } else {
      if (r.adminCoverage.publicBanner) out.problems.push(`${tag}: preview build shows the public banner`);
      if (r.demonstrationPreview.proseInDom === 0) out.problems.push(`${tag}: preview build §7.4 preview shows no draft prose (control failed)`);
      if (r.chapter7Preview.notInBuildNotice) out.problems.push(`${tag}: preview build says Chapter 7 drafts are not in the build (control failed)`);
    }
    continue;
  }
  if (mode === 'public') {
    if (r.catalogue.rows || r.catalogue.route || r.catalogue.previewNotice || r.catalogue.proseInDom) out.problems.push(`${tag}: catalogue exposes drafts ${JSON.stringify(r.catalogue)}`);
    if (r.seededProgress.rows || r.seededProgress.route || r.seededProgress.proseInDom) out.problems.push(`${tag}: seeded progress exposes drafts`);
    if (r.proseInDownloadedFiles) out.problems.push(`${tag}: ${r.proseInDownloadedFiles} prose markers in downloaded files`);
  }
}
if (mode === 'preview') {
  const s = out.results.filter((r) => r.grade !== 'admin');
  if (!s.some((r) => r.grade === 'class12' && r.catalogue.rows > 0)) out.problems.push('preview control: no Class 12 rows in the preview catalogue');
  if (!s.every((r) => r.proseInDownloadedFiles > 0)) out.problems.push('preview control: downloaded files lack draft prose');
}
if (evidenceFile) fs.writeFileSync(evidenceFile, `${JSON.stringify(out, null, 1)}\n`);
for (const r of out.results) console.log(r.viewport, r.grade, JSON.stringify(r.grade === 'admin' ? { cov: r.adminCoverage, demo: r.demonstrationPreview, ch7: r.chapter7Preview } : { cat: r.catalogue, nav: r.seededProgress, files: r.downloadedFiles, prose: r.proseInDownloadedFiles }));
console.log(`${mode}: problems ${out.problems.length}`, out.problems.slice(0, 6));
process.exit(out.problems.length ? 1 : 0);
