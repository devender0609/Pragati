// ===========================================================================
// v0.84.0-c12.18 checkpoint 126 — ADVERSARIAL CHECKS OF THE DEFAULT BUILD.
//
//   node tools/build/adversarialDefaultBuild.mjs <evidence.json>
//
// Runs real builds through the real npm scripts and scans the files each one
// produced (tools/build/scanBundleForDrafts.mjs; the expected draft count is
// derived from the live registry, never hard-coded):
//
//   1  npm run build, no preview flag anywhere             → public, 0 drafts
//   2  npm run build, .env.local sets the flag 'true'       → public, 0 drafts
//   3  npm run build, the shell exports the flag 'true'     → public, 0 drafts
//   3b npm run build, shell exports the flag AND the build
//      confirmation                                         → public, 0 drafts
//   4  npm run build:public                                 → public, 0 drafts
//   5  npm run build:preview                                → every draft present
//   6  raw vite build, .env.local sets the flag 'true'      → REFUSED, no bundle
//   7  raw vite build, shell exports the flag 'true'        → REFUSED, no bundle
//   8  raw vite build, nothing set                          → public, 0 drafts
//
// A temporary .env.local is created only for the cases that need it and is
// always removed (an existing .env.local is refused, not overwritten). The
// shell environment of the caller is scrubbed of both variables first.
// ===========================================================================
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FLAG = 'VITE_ENABLE_AUTHORED_LEARN_PREVIEW';
const CONFIRM = 'PRAGATI_AUTHORIZED_PREVIEW_BUILD';
const root = process.cwd();
const evidenceFile = process.argv[2];
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) { console.error('refusing: a .env.local already exists; move it away first'); process.exit(2); }

const baseEnv = { ...process.env };
delete baseEnv[FLAG]; delete baseEnv[CONFIRM];

function scan(dir, expect) {
  const out = `${dir}.adv-scan.json`;
  const r = spawnSync('node', ['tools/build/scanBundleForDrafts.mjs', dir, '--expect', expect, '--out', out], { cwd: root, encoding: 'utf8' });
  const s = JSON.parse(fs.readFileSync(out, 'utf8')); fs.rmSync(out);
  return { exit: r.status, ok: s.ok, files: s.scanned.files, bytes: s.scanned.bytes, drafts: s.registry.draftSections,
    draftsFound: s.draftSectionsFound, violations: s.violations ?? null,
    permittedIdentityReferences: (s.permittedIdentityReferences ?? []).length,
    sourceMaps: fs.readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith('.map')).length };
}

const CASES = [
  { id: '1', what: 'npm run build, no preview flag anywhere', cmd: ['npm', ['run', 'build']], out: 'dist', expect: 'absent' },
  { id: '2', what: 'npm run build, .env.local sets the preview flag', cmd: ['npm', ['run', 'build']], out: 'dist', expect: 'absent', envLocal: `${FLAG}=true\n` },
  { id: '3', what: 'npm run build, inherited shell variable sets the preview flag', cmd: ['npm', ['run', 'build']], out: 'dist', expect: 'absent', env: { [FLAG]: 'true' } },
  { id: '3b', what: 'npm run build, inherited flag AND inherited preview-build confirmation', cmd: ['npm', ['run', 'build']], out: 'dist', expect: 'absent', env: { [FLAG]: 'true', [CONFIRM]: '1' } },
  { id: '4', what: 'npm run build:public', cmd: ['npm', ['run', 'build:public']], out: 'dist', expect: 'absent' },
  { id: '5', what: 'npm run build:preview (explicit preview)', cmd: ['npm', ['run', 'build:preview']], out: 'dist-preview', expect: 'present' },
  { id: '6', what: 'raw vite build, .env.local sets the preview flag', cmd: ['npx', ['vite', 'build', '--outDir', 'dist-raw', '--emptyOutDir']], out: 'dist-raw', expect: 'refused', envLocal: `${FLAG}=true\n` },
  { id: '7', what: 'raw vite build, inherited shell variable sets the preview flag', cmd: ['npx', ['vite', 'build', '--outDir', 'dist-raw', '--emptyOutDir']], out: 'dist-raw', expect: 'refused', env: { [FLAG]: 'true' } },
  { id: '8', what: 'raw vite build, nothing set (low-level developer command)', cmd: ['npx', ['vite', 'build', '--outDir', 'dist-raw', '--emptyOutDir']], out: 'dist-raw', expect: 'absent' },
];

const results = [];
for (const c of CASES) {
  const outDir = path.join(root, c.out);
  fs.rmSync(outDir, { recursive: true, force: true });
  if (c.envLocal) fs.writeFileSync(envLocal, c.envLocal);
  let r;
  try {
    r = spawnSync(c.cmd[0], c.cmd[1], { cwd: root, env: { ...baseEnv, ...(c.env ?? {}) }, encoding: 'utf8', maxBuffer: 64 << 20 });
  } finally {
    if (c.envLocal) fs.rmSync(envLocal, { force: true });
  }
  const log = `${r.stdout}\n${r.stderr}`;
  const res = { id: c.id, what: c.what, command: `${c.cmd[0]} ${c.cmd[1].join(' ')}`, envLocal: c.envLocal ? c.envLocal.trim() : null,
    inheritedEnv: c.env ?? {}, expect: c.expect, exit: r.status,
    pluginLines: log.split('\n').filter((l) => /authored-draft-(exclusion|preview)/.test(l)).map((l) => l.trim()).slice(0, 4) };
  if (c.expect === 'refused') {
    const assets = fs.existsSync(outDir) ? fs.readdirSync(outDir, { recursive: true }).filter((f) => String(f).endsWith('.js')).length : 0;
    res.outputJsFiles = assets;
    res.refusedMessage = /REFUSED/.test(log);
    res.pass = r.status !== 0 && res.refusedMessage && assets === 0;
  } else {
    res.scan = r.status === 0 && fs.existsSync(outDir) ? scan(outDir, c.expect) : null;
    res.pass = r.status === 0 && !!res.scan && res.scan.ok && res.scan.exit === 0 && res.scan.sourceMaps === 0
      && (c.expect === 'absent' ? res.scan.draftsFound === 0 : res.scan.draftsFound === res.scan.drafts && res.scan.drafts > 0);
  }
  console.log(`case ${c.id}: ${res.pass ? 'PASS' : 'FAIL'} — ${c.what}`);
  results.push(res);
}
fs.rmSync(path.join(root, 'dist-raw'), { recursive: true, force: true });
const out = { tool: 'tools/build/adversarialDefaultBuild.mjs', ranAt: new Date().toISOString(), node: process.version,
  envLocalLeftBehind: fs.existsSync(envLocal), cases: results, allPass: results.every((x) => x.pass) };
if (evidenceFile) fs.writeFileSync(evidenceFile, `${JSON.stringify(out, null, 1)}\n`);
console.log(out.allPass ? 'ALL CASES PASS' : 'SOME CASES FAIL');
process.exit(out.allPass ? 0 : 1);
