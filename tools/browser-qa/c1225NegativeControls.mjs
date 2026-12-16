// c12.25 (checkpoint 133) — browser-layer NEGATIVE CONTROLS: the 16 c12.24 controls (retained) plus the c12.25 representation
// controls (brief §29): bracket/bar confusion, closed boxes, wrong line or column, clipped fraction, wrong vertex, wrong equation.
// Each control plants one known defect into the SERVED PAGE ONLY (C12_INJECT_CSS / C12_INJECT_JS, applied after
// route identity), runs the ordinary Class 12 walker on one artifact at all five widths, and must be REPORTED.
// The build, the registry and every tracked evidence file are untouched; the walker's per-run output is moved into
// qa-results/c12_25-determinants/negative-controls/. These runs prove the checks can fail; they are not acceptance runs.
// usage: node tools/browser-qa/c1225NegativeControls.mjs   (needs dist-preview built; Chrome engine)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const OUTDIR = path.join(ROOT, 'qa-results/c12_25-determinants/negative-controls');
fs.mkdirSync(OUTDIR, { recursive: true });
const LEDGER = JSON.parse(fs.readFileSync(path.join(ROOT, 'class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json'), 'utf8'));
const spec = (pred) => { const a = LEDGER.artifacts.find(pred); if (!a) throw new Error('artifact not found'); return `${a.contentArtifactId}:${[...new Set((a.visuals || []).map((v) => v.type))].join(',')}`; };
const PRODUCT = spec((a) => (a.visuals || []).some((v) => v.type === 'matrix_product'));
const ARRAY = spec((a) => (a.visuals || []).some((v) => v.type === 'matrix_array'));
const EXPANSION = spec((a) => a.contentArtifactId === 'ncert_lemh1_s4_2_3_order_three_lesson');
const ADJOINT = spec((a) => a.contentArtifactId === 'ncert_lemh1_s4_5_adjoint_lesson');
const INVERSE = spec((a) => a.contentArtifactId === 'ncert_lemh1_s4_5_inverse_lesson');
const AREA = spec((a) => a.contentArtifactId === 'ncert_lemh1_s4_3_triangle_area_lesson');
const SYSTEM = spec((a) => a.contentArtifactId === 'ncert_lemh1_s4_6_consistency_lesson');
const T = (c) => `document.querySelector('figure[data-visual-kind="determinant_expansion"] [data-term="${c}"]')`;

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
  // retained matrix controls
  { control: 'c125 hidden matrix column (retained control)', artifact: ARRAY, css: '[data-visual-kind="matrix_array"] .overflow-x-auto{max-width:72px}', expect: /columns hidden/, defect: 'a 3-column matrix frame narrowed so columns are hidden' },
  { control: 'c12.22 product figure: hidden column of the left matrix (retained control)', artifact: PRODUCT, css: '[data-visual-kind="matrix_product"] [data-matrix-role="left"] td[data-entry$=",3"]{display:none}', expect: /left cell 1,3 not fully visible/, defect: 'column 3 of A not rendered in any panel' },
  { control: 'c12.23 clipped matrix column (retained control)', artifact: PRODUCT, css: '[data-visual-kind="matrix_product"] [data-matrix-role="left"]{max-width:70px !important;overflow:hidden !important}', expect: /left cell \d,3 (clipped by its container|not fully visible)/, defect: 'column 3 of A cut off inside the figure' },
  // Chapter 4: determinant expansion (DET-02, order 3)
  { control: 'missing determinant entry', artifact: EXPANSION, js: persist(`const c = ${T('1,2')}?.querySelector('[data-matrix-role="determinant"] td[data-entry="3,3"]'); if (c && c.textContent) c.textContent = '';`), expect: /determinant entry 3,3 is empty/, defect: 'entry (3, 3) rendered with no text in the panel for (1, 2)' },
  { control: 'missing determinant bar', artifact: EXPANSION, css: '[data-visual-kind="determinant_expansion"] [data-matrix-role="minor"] td{border-left-width:0 !important}', expect: /minor: determinant bars missing/, defect: 'the left bar of every minor is not drawn' },
  { control: 'determinant bars drawn as matrix brackets', artifact: EXPANSION, css: '[data-visual-kind="determinant_expansion"] [data-matrix-role="minor"] td{border-top:2px solid #000 !important}', expect: /bars missing or drawn as brackets/, defect: 'a minor drawn with top borders (bracket-like)' },
  { control: 'wrong deleted row or column', artifact: EXPANSION, js: persist(`const c = ${T('1,2')}?.querySelector('td[data-entry="2,1"]'); if (c && !c.hasAttribute('data-deleted')) c.setAttribute('data-deleted', 'true');`), expect: /term 1,2: cell 2,1 wrongly crossed out/, defect: 'a surviving entry marked as deleted' },
  { control: 'wrong pivot highlight', artifact: EXPANSION, js: persist(`const p = ${T('1,3')}; if (!p || p.querySelector('td[data-entry="1,1"][data-pivot]')) return; p.querySelector('[data-pivot]')?.removeAttribute('data-pivot'); p.querySelector('td[data-entry="1,1"]').setAttribute('data-pivot', 'true');`), expect: /term 1,3: pivot highlight/, defect: 'the panel for (1, 3) highlights (1, 1)' },
  { control: 'minor array differs from the surviving entries', artifact: EXPANSION, js: persist(`const c = ${T('1,1')}?.querySelector('[data-matrix-role="minor"] td[data-entry="2,2"]'); if (c && c.textContent !== '6') c.textContent = '6';`), expect: /term 1,1: minor array differs/, defect: 'the minor shows 6 where 5 survives' },
  { control: 'wrong cofactor sign', artifact: EXPANSION, js: persist(`const p = ${T('1,2')}; if (p && p.getAttribute('data-sign') !== '+') p.setAttribute('data-sign', '+');`), expect: /term 1,2: sign/, defect: 'position (1, 2) marked +' },
  { control: 'written total inconsistent with the terms', artifact: EXPANSION, js: persist(`const v = document.querySelector('figure[data-visual-kind="determinant_expansion"] [data-sum] [data-value]'); if (v && v.textContent !== '46') v.textContent = '46';`), expect: /written total differs/, defect: 'the total written as 46 for 45' },
  { control: 'omitted term panel', artifact: EXPANSION, js: persist(`const p = ${T('1,3')}; if (p) p.removeAttribute('data-term');`), expect: /expansion terms 1,1 1,2 differ from the line/, defect: 'the panel for (1, 3) is not a term panel' },
  { control: 'clipped determinant column (320 px and every width)', artifact: EXPANSION, css: '[data-visual-kind="determinant_expansion"] [data-matrix-role="determinant"]{display:block !important;max-width:60px !important;overflow:hidden !important}', expect: /determinant cell \d,3 (clipped by its container|not fully visible)/, defect: 'column 3 of the determinant cut off' },
  // Chapter 4: triangle area and the matrix equation
  { control: 'wrong area', artifact: AREA, js: persist(`const v = document.querySelector('figure[data-visual-kind="triangle_area"] [data-value]'); if (v && v.textContent !== '12') v.textContent = '12';`), expect: /written area differs/, defect: 'area written as 12 (the signed Δ) instead of 6' },
  { control: 'collinear points drawn as a triangle', artifact: AREA, js: persist(`const s = [...document.querySelectorAll('figure[data-visual-kind="triangle_area"] [data-shape="segment"]')][0]; if (s) s.setAttribute('data-shape', 'triangle');`), expect: /drawn shape does not match collinearity/, defect: 'the collinear figure claims a triangle' },
  { control: 'missing equation', artifact: SYSTEM, js: persist(`const l = document.querySelector('figure[data-visual-kind="matrix_equation"] [data-equation="2"]'); if (l) l.removeAttribute('data-equation');`), expect: /an equation is missing/, defect: 'equation 2 not rendered as an equation' },
  // c12.25 (checkpoint 133, brief §29): representation controls added at this checkpoint
  { control: 'c12.25 determinant displayed with matrix brackets (corner serifs on a minor)', artifact: EXPANSION, js: persist(`for (const c of document.querySelectorAll('figure[data-visual-kind="determinant_expansion"] [data-term="1,1"] [data-matrix-role="minor"] td')) if (!c.hasAttribute('data-bracket-corners')) { c.setAttribute('data-bracket-corners', 'lt'); c.style.backgroundImage = 'linear-gradient(#000,#000)'; }`), expect: /minor: determinant bars missing or drawn as brackets/, defect: 'a minor drawn with bracket corners' },
  { control: 'c12.25 matrix displayed with determinant bars (corner serifs removed)', artifact: ADJOINT, css: '[data-visual-kind="matrix_array"] td{background-image:none !important}', expect: /matrix bracket corners missing/, defect: 'K, J and M drawn with side strokes only, as if they were determinants' },
  { control: 'c12.25 matrix drawn as a closed box (the c12.24 rendering)', artifact: ADJOINT, css: '[data-visual-kind="matrix_array"] td[data-entry^="1,"]{border-top:2px solid #1e293b !important}', expect: /matrix drawn as a closed box/, defect: 'full-width top borders on the first row' },
  { control: 'c12.25 wrong selected expansion row', artifact: EXPANSION, js: persist(`const f = document.querySelector('figure[data-visual-kind="determinant_expansion"][data-along="row,1"]'); if (f) f.setAttribute('data-along', 'row,2');`), expect: /expansion terms 1,1 1,2 1,3 differ from the line 2,1 2,2 2,3/, defect: 'the figure claims row 2 while its panels expand row 1' },
  { control: 'c12.25 wrong deleted column', artifact: EXPANSION, js: persist(`const c = ${T('1,3')}?.querySelector('[data-matrix-role="determinant"] td[data-entry="3,2"]'); if (c && !c.hasAttribute('data-deleted')) c.setAttribute('data-deleted', 'true');`), expect: /term 1,3: cell 3,2 wrongly crossed out/, defect: 'column 2 crossed out in the panel for (1, 3)' },
  { control: 'c12.25 clipped fractional entry', artifact: INVERSE, css: '[data-visual-kind="matrix_array"] td[data-entry="1,1"] span{display:block !important;max-width:6px !important;overflow:hidden !important;white-space:nowrap !important}', expect: /entry 1,1 not fully visible/, defect: 'the fraction in entry (1, 1) of N cut to one character' },
  { control: 'c12.25 wrong triangle coordinates', artifact: AREA, js: persist(`const t = document.querySelector('figure[data-visual-kind="triangle_area"] [data-vertex-label]'); if (t && !t.textContent.startsWith('A(1,')) t.textContent = 'A(1, 0)';`), expect: /vertex 1 label "A\(1, 0\)" differs from row 1 of Δ/, defect: 'the first vertex labelled (1, 0) while Δ uses (0, 0)' },
  { control: 'c12.25 plausible but wrong matrix equation', artifact: SYSTEM, js: persist(`const c = document.querySelector('figure[data-visual-kind="matrix_equation"] [data-matrix-role="coefficients"] td[data-entry="1,2"]'); if (c && c.textContent !== '1') c.textContent = '1';`), expect: /equation 1 .* differs from row 1 of A and B/, defect: 'A shows 1 where the equation 2x − y = 4 needs −1' },
];

const results = [];
for (const [n, c] of CONTROLS.entries()) {
  const label = `nc1225_${n + 1}`;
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
const record = { generatedBy: 'tools/browser-qa/c1225NegativeControls.mjs (checkpoint 133, c12.25)',
  note: 'Defects are injected into the served page only. The build, registry and tracked evidence are unchanged. These are not acceptance runs.',
  controls: results, allControlsFire: results.length === CONTROLS.length && results.every((r) => r.pass) };
fs.writeFileSync(path.join(OUTDIR, 'BROWSER_NEGATIVE_CONTROLS.json'), JSON.stringify(record, null, 1) + '\n');
console.log(`allControlsFire ${record.allControlsFire}`);
process.exit(record.allControlsFire ? 0 : 1);
