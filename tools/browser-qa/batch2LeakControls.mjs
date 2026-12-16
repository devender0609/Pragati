// ===========================================================================
// v0.84.0-c12.28 checkpoint 136 — DRAFT-ISOLATION CONTROLS FOR THE CALCULUS BATCH 2 (brief §15).
//
// Run under serveBuild.mjs against a served build:
//   node tools/browser-qa/serveBuild.mjs dist public -- node tools/browser-qa/batch2LeakControls.mjs public DIST <evidence.json>
//   node tools/browser-qa/serveBuild.mjs dist-preview preview -- node tools/browser-qa/batch2LeakControls.mjs preview DIST <evidence.json>
//
// For the two batch 2 artifacts (CTY-04, CTY-09), with markers taken from the authored registry (artifact id, goal,
// first explanation, first worked example, summary, every visual id, every mastery prompt, the title):
//   1. STATIC ASSETS, GENERATED DATA, BUNDLED CONTENT: every file of the build directory, of every type, scanned in raw
//      and escaped forms.
//   2. METADATA AND INDEXING: the HTML entry points' <title>, meta description and any robots.txt / sitemap.xml /
//      web manifest, as fetched from the server (what a crawler or a link preview sees).
//   3. DIRECT ROUTES: URL forms a student might try (query, hash, path, the concepts page's query) loaded in a real
//      browser; the DOM must hold no marker and no [data-lesson-route] for these artifacts.
// public  : every check must find NOTHING.
// preview : NEGATIVE CONTROL — the file scan must FIND the markers (proving the scan can fail). Direct routes stay
//           empty in both builds: lessons have no URL route at all (the preview reaches them through the catalogue,
//           which publicSafeAuthored.mjs checks).
// A string scan and these probes are draft-isolation evidence, not a security assessment (SECURITY_SCAN_NOT_EXECUTED).
// ===========================================================================
import fs from 'node:fs';
import path from 'node:path';
import pup from 'puppeteer';
import { loadAuthoredRegistry, payloadMarkers } from '../build/authoredRegistrySnapshot.mjs';
import { scanDirectoryForMarkers, markerForms } from '../build/scanBundleForDrafts.mjs';
import { requireServedBuild } from './servedBuild.mjs';

const [mode, dir, evidenceFile] = process.argv.slice(2);
if (!['public', 'preview'].includes(mode) || !dir || !evidenceFile) { console.error('usage: batch2LeakControls.mjs public|preview DIST <evidence.json>'); process.exit(2); }
const SERVED = await requireServedBuild(mode);
const IDS = ['ncert_lemh1_s5_3_1_composite_derivatives_lesson', 'ncert_lemh1_s5_6_parametric_derivatives_lesson'];
const registry = await loadAuthoredRegistry(process.cwd());
const sections = registry.chapters.flatMap((c) => c.sections).filter((s) => IDS.includes(s.contentArtifactId));
if (sections.length !== 2) { console.error(`expected the 2 batch 2 artifacts in the registry, found ${sections.length}`); process.exit(3); }
const frag = (t) => (typeof t === 'string' && t.trim().length >= 12 ? t.trim().slice(0, 48) : null);
const markers = sections.flatMap((s) => [
  ...payloadMarkers(s),
  ...(s.visuals ?? []).map((v) => ({ kind: 'visualId', text: v.id })),
  ...(s.masteryCheck ?? []).map((m) => ({ kind: 'mastery', text: frag(m.prompt) })),
  { kind: 'title', text: frag(s.title) },
].filter((m) => m.text).map((m) => ({ ...m, artifact: s.contentArtifactId })));

const out = { checkpoint: '136', mode, servedBuild: SERVED, artifacts: IDS, markers: markers.length, checks: {}, problems: [],
  limit: 'draft-isolation evidence for these payloads, not a security assessment; SECURITY_SCAN_NOT_EXECUTED' };

// 1. every file of the build
const scan = scanDirectoryForMarkers(dir, markers);
const byKind = {}; for (const h of scan.hits) byKind[h.kind] = (byKind[h.kind] ?? 0) + 1;
out.checks.files = { dir, files: scan.files, bytes: scan.bytes, types: [...new Set(scan.fileList.map((f) => path.extname(f.file) || '(none)'))].sort(), hits: scan.hits.length, hitsByKind: byKind, sample: scan.hits.slice(0, 6) };
if (mode === 'public' && scan.hits.length) out.problems.push(`public build files carry ${scan.hits.length} batch 2 markers`);
if (mode === 'preview' && !['artifactId', 'explanation', 'mastery', 'visualId'].every((k) => byKind[k])) out.problems.push(`negative control: the preview build should carry every marker kind, found ${JSON.stringify(byKind)}`);

// 2. metadata and indexing, as served
const has = (t) => markers.filter((m) => markerForms(m.text).some((f) => t.includes(f))).map((m) => `${m.artifact}:${m.kind}`);
const meta = [];
for (const u of ['', 'index.html', 'concepts.html', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'site.webmanifest']) {
  const r = await fetch(SERVED.origin + u); const body = await r.text();
  meta.push({ url: '/' + u, status: r.status, contentType: r.headers.get('content-type'), title: (body.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? null,
    description: (body.match(/name="description"\s+content="([^"]*)"/) ?? [])[1] ?? null, isSpaFallback: /<div id="root">/.test(body) && !u.endsWith('.html') && u !== '', hits: has(body) });
}
out.checks.metadata = meta;
const metaHits = meta.flatMap((m) => m.hits);
if (metaHits.length) out.problems.push(`metadata exposes ${metaHits.join(', ')}`);
if (fs.readdirSync(dir).some((f) => /^(robots\.txt|sitemap.*\.xml)$/.test(f))) out.problems.push('a robots or sitemap file exists in the build (not expected; review its content)');

// 3. direct routes, in a real browser
const browser = await pup.launch({ headless: 'new', args: ['--no-sandbox'] });
const routes = [];
try {
  for (const id of IDS) {
    for (const u of [`?lesson=${id}`, `?section=${id}`, `#${id}`, `#/learn/${id}`, `learn/${id}`, id, `concepts.html?lesson=${id}`]) {
      const p = await browser.newPage(); await p.setViewport({ width: 390, height: 844 });
      const errors = []; p.on('pageerror', (e) => errors.push(String(e).slice(0, 120)));
      const resp = await p.goto(SERVED.origin + u, { waitUntil: 'networkidle0', timeout: 30000 }).catch((e) => ({ status: () => `ERR ${String(e).slice(0, 60)}` }));
      await new Promise((r) => setTimeout(r, 300));
      const dom = await p.evaluate(() => ({ html: document.documentElement.outerHTML, route: [...document.querySelectorAll('[data-lesson-route]')].map((e) => e.getAttribute('data-lesson-route')) }));
      routes.push({ url: '/' + u, status: resp.status(), domHits: has(dom.html), lessonRoutes: dom.route.filter((r) => IDS.some((i) => (r ?? '').includes(i))), pageErrors: errors });
      await p.close();
    }
  }
} finally { await browser.close(); }
out.checks.directRoutes = routes;
const routeHits = routes.filter((r) => r.domHits.length || r.lessonRoutes.length);
if (routeHits.length) out.problems.push(`${mode}: ${routeHits.length} direct URL forms opened batch 2 content (lessons are not expected to have URL routes in either build)`);

out.pass = out.problems.length === 0;
fs.mkdirSync(path.dirname(evidenceFile), { recursive: true });
fs.writeFileSync(evidenceFile, JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify({ mode, files: scan.files, fileHits: scan.hits.length, metaHits: metaHits.length, routes: routes.length, routeHits: routeHits.length, problems: out.problems }));
process.exit(out.pass ? 0 : 1);
