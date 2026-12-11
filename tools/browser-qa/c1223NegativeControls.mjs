// c12.23 (checkpoint 131) — browser-layer NEGATIVE CONTROLS for the matrix representations (brief §24).
// Each control plants one known defect into the SERVED PAGE ONLY (C12_INJECT_CSS / C12_INJECT_JS, applied after
// route identity), runs the ordinary Class 12 walker on one artifact at all five widths, and must be REPORTED.
// The build, the registry and every tracked evidence file are untouched; the walker's per-run output is moved into
// qa-results/c12_23-matrices/negative-controls/. These runs prove the checks can fail; they are not acceptance runs.
// usage: node tools/browser-qa/c1223NegativeControls.mjs   (needs dist-preview built; Chrome engine)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const OUTDIR = path.join(ROOT, 'qa-results/c12_23-matrices/negative-controls');
fs.mkdirSync(OUTDIR, { recursive: true });
const LEDGER = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json'), 'utf8'));
const spec = (pred) => { const a = LEDGER.artifacts.find(pred); if (!a) throw new Error('artifact not found'); return `${a.contentArtifactId}:${[...new Set((a.visuals || []).map((v) => v.type))].join(',')}`; };
const PRODUCT = spec((a) => (a.visuals || []).some((v) => v.type === 'matrix_product'));
const ARRAY = spec((a) => (a.visuals || []).some((v) => v.type === 'matrix_array'));

// An idempotent re-applier: React may re-render the figure while the walker moves between stages, so the defect
// is (re)planted on every DOM change and only when it is not already present (no observer loop).
const persist = (body) => `(() => { const F = () => { ${body} }; F(); new MutationObserver(F).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-active', 'data-panel'] }); })()`;
const P = (c) => `document.querySelector('[data-visual-kind="matrix_product"] [data-panel="${c}"]')`;
const moveActive = (panel, role, from, to) => persist(`const p = ${P(panel)}; if (!p) return;
  const cells = [...p.querySelectorAll('[data-matrix-role="${role}"] td')];
  if (cells.some((c) => ${to}(c) && c.getAttribute('data-active') === 'true')) return;
  for (const c of cells) { if (${from}(c)) c.removeAttribute('data-active'); if (${to}(c)) c.setAttribute('data-active', 'true'); }`);
const row = (n) => `((c) => c.getAttribute('data-entry').split(',')[0] === '${n}')`;
const col = (n) => `((c) => c.getAttribute('data-entry').split(',')[1] === '${n}')`;
const ent = (e) => `((c) => c.getAttribute('data-entry') === '${e}')`;

const CONTROLS = [
  { control: 'c125 hidden matrix column (retained control)', artifact: ARRAY, css: '[data-visual-kind="matrix_array"] .overflow-x-auto{max-width:72px}', expect: /columns hidden/,
    defect: 'a 3-column matrix frame narrowed so columns are hidden' },
  { control: 'c12.22 product figure: hidden column of the left matrix (retained control)', artifact: PRODUCT, css: '[data-visual-kind="matrix_product"] [data-matrix-role="left"] td[data-entry$=",3"]{display:none}', expect: /left cell 1,3 not fully visible/,
    defect: 'column 3 of A not rendered in any panel' },
  { control: 'clipped matrix column (left-matrix wrapper narrowed to 70 px with overflow hidden, at every width including 320 px)', artifact: PRODUCT, css: '[data-visual-kind="matrix_product"] [data-matrix-role="left"]{max-width:70px !important;overflow:hidden !important}', expect: /left cell \d,3 (clipped by its container|not fully visible)/,
    defect: 'column 3 of A is cut off inside the figure (a 2 × 3 matrix would look 2 × 2)' },
  { control: 'missing bracket', artifact: PRODUCT, css: '[data-visual-kind="matrix_product"] [data-matrix-role="right"] td{border-left-width:0 !important;border-right-width:0 !important}', expect: /right brackets not drawn/,
    defect: 'the bracket borders of B are not drawn' },
  { control: 'missing matrix entry', artifact: PRODUCT, js: persist(`const c = ${P('1,1')}?.querySelector('[data-matrix-role="left"] td[data-entry="1,3"]'); if (c && c.textContent) c.textContent = '';`), expect: /left entry 1,3 is empty/,
    defect: 'entry (1,3) of A rendered with no text in panel (1,1)' },
  { control: 'incorrect highlighted row', artifact: PRODUCT, js: moveActive('1,2', 'left', row(1), row(2)), expect: /panel 1,2: left highlight/,
    defect: 'panel (1,2) highlights row 2 of A' },
  { control: 'incorrect highlighted column', artifact: PRODUCT, js: moveActive('2,1', 'right', col(1), col(2)), expect: /panel 2,1: right highlight/,
    defect: 'panel (2,1) highlights column 2 of B' },
  { control: 'wrong result-entry highlight', artifact: PRODUCT, js: moveActive('1,1', 'product', ent('1,1'), ent('2,2')), expect: /panel 1,1: product highlight/,
    defect: 'panel (1,1) highlights entry (2,2) of AB' },
  { control: 'written arithmetic inconsistent with the model', artifact: PRODUCT, js: persist(`const v = ${P('2,2')}?.querySelector('[data-value]'); if (v && v.textContent !== ' = 155') v.textContent = ' = 155';`), expect: /panel 2,2: written value differs/,
    defect: 'panel (2,2) writes 155 for 154' },
  { control: 'omitted required panel', artifact: PRODUCT, js: persist(`const p = ${P('2,1')}; if (p) p.removeAttribute('data-panel');`), expect: /required panels 1,1 1,2 2,1 2,2, rendered 1,1 1,2 2,2/,
    defect: 'the panel for entry (2,1) is not rendered as a panel' },
  { control: 'duplicated panel', artifact: PRODUCT, js: persist(`const p = ${P('2,1')}; if (p) p.setAttribute('data-panel', '1,2');`), expect: /duplicated panel/,
    defect: 'two panels claim entry (1,2)' },
  { control: 'invalid panel coordinate', artifact: PRODUCT, js: persist(`const p = ${P('2,2')}; if (p) p.setAttribute('data-panel', '3,2');`), expect: /panel 3,2: outside the 2 × 2 product/,
    defect: 'a panel claims entry (3,2) of a 2 × 2 product' },
];

const results = [];
for (const [n, c] of CONTROLS.entries()) {
  const label = `nc1223_${n + 1}`;
  const env = { ...process.env, WALK_ENGINE: 'chrome' };
  delete env.C12_SHOTS;
  if (c.css) env.C12_INJECT_CSS = c.css; else delete env.C12_INJECT_CSS;
  if (c.js) env.C12_INJECT_JS = c.js; else delete env.C12_INJECT_JS;
  const run = spawnSync('node', ['tools/browser-qa/serveBuild.mjs', 'dist-preview', 'preview', '--', 'node', 'tools/browser-qa/walkClass12Pilot.mjs', label, c.artifact], { env, encoding: 'utf8', timeout: 900000 });
  const src = path.join(ROOT, 'class12-source/inspection', `CLASS12_PILOT_BROWSER_QA.${label}.json`);
  if (!fs.existsSync(src)) { results.push({ control: c.control, pass: false, error: `no walker output (exit ${run.status})`, tail: (run.stderr || run.stdout || '').slice(-600) }); continue; }
  const dst = path.join(OUTDIR, `${label}.json`);
  fs.renameSync(src, dst);
  const out = JSON.parse(fs.readFileSync(dst, 'utf8'));
  const probs = out.results.flatMap((r) => r.problems);
  const runsWithProblems = out.results.filter((r) => r.problems.length).length;
  const runsWithExpected = out.results.filter((r) => r.problems.some((p) => c.expect.test(p))).length;
  results.push({ control: c.control, layer: 'browser walkthrough (headless Chrome, served preview build)', defect: c.defect, artifact: c.artifact.split(':')[0],
    ...(c.css ? { injectedCss: c.css } : { injectedJs: c.js }), servedBuild: out.servedBuild, walkerExit: run.status,
    runs: out.runs, problems: out.problems, runsWithProblems, runsWithExpectedProblem: runsWithExpected, expectedProblem: String(c.expect),
    firstProblems: probs.slice(0, 4), expected: 'every run reports the expected problem', pass: out.runs === 5 && runsWithExpected === out.runs, file: path.relative(ROOT, dst) });
  console.log(`${results.at(-1).pass ? 'FIRES ' : 'SILENT'} ${c.control} (${runsWithExpected}/${out.runs})`);
}
const record = { generatedBy: 'tools/browser-qa/c1223NegativeControls.mjs (checkpoint 131, c12.23)',
  note: 'Defects are injected into the served page only. The build, registry and tracked evidence are unchanged. These are not acceptance runs.',
  controls: results, allControlsFire: results.length === CONTROLS.length && results.every((r) => r.pass) };
fs.writeFileSync(path.join(OUTDIR, 'BROWSER_NEGATIVE_CONTROLS.json'), JSON.stringify(record, null, 1) + '\n');
console.log(`allControlsFire ${record.allControlsFire}`);
process.exit(record.allControlsFire ? 0 : 1);
