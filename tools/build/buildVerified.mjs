// ===========================================================================
// v0.84.0-c12.17 checkpoint 125 — BUILD A PUBLIC OR PREVIEW BUNDLE FROM A
// STATED, CHECKED CONFIGURATION, THEN SCAN THE FILES IT PRODUCED.
//
//   node tools/build/buildVerified.mjs public  <outDir> [--evidence file]
//   node tools/build/buildVerified.mjs preview <outDir> [--evidence file]
//
// public:  VITE_ENABLE_AUTHORED_LEARN_PREVIEW is set to 'false' in the
//          process environment, which Vite gives precedence over every
//          .env file — so a stray .env.local cannot turn a public build into
//          a preview build. Then: draft prose must be ABSENT from every file.
// preview: the flag is set to 'true' explicitly. Then: every draft section's
//          prose must be PRESENT (positive control: the scanner detects, and
//          the preview build really carries the lessons).
//
// In both modes: env files that mention the flag are reported, the output
// directory is deleted first (no stale files), and the exact command,
// environment and results are written to the evidence file.
// ===========================================================================
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [mode, outDirArg, ...rest] = process.argv.slice(2);
if (!['public', 'preview'].includes(mode) || !outDirArg) {
  console.error('usage: buildVerified.mjs public|preview <outDir> [--evidence file]');
  process.exit(2);
}
const ev = rest.indexOf('--evidence') >= 0 ? rest[rest.indexOf('--evidence') + 1] : null;
const root = process.cwd();
const outDir = path.resolve(outDirArg);
const FLAG = 'VITE_ENABLE_AUTHORED_LEARN_PREVIEW';

const envFiles = fs.readdirSync(root).filter((f) => /^\.env(\..+)?$/.test(f)).map((f) => {
  const text = fs.readFileSync(path.join(root, f), 'utf8');
  const line = text.split('\n').find((l) => l.trim().startsWith(`${FLAG}=`));
  return { file: f, setsFlag: line ? line.trim() : null };
});

fs.rmSync(outDir, { recursive: true, force: true });
const env = { ...process.env, [FLAG]: mode === 'preview' ? 'true' : 'false' };
const started = Date.now();
let buildLog = '';
let buildExit = 0;
try {
  buildLog = execFileSync('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir'], { env, cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
} catch (e) {
  buildExit = e.status ?? 1;
  buildLog = `${e.stdout ?? ''}\n${e.stderr ?? ''}`;
}
const pluginLines = buildLog.split('\n').filter((l) => l.includes('[authored-draft-exclusion]'));
let scanExit = null;
let scanEvidence = null;
if (buildExit === 0) {
  const scanOut = `${outDir}.scan.json`;
  try {
    execFileSync('node', ['tools/build/scanBundleForDrafts.mjs', outDir, '--expect', mode === 'preview' ? 'present' : 'absent', '--out', scanOut], { cwd: root, stdio: 'inherit' });
    scanExit = 0;
  } catch (e) { scanExit = e.status ?? 1; }
  scanEvidence = JSON.parse(fs.readFileSync(scanOut, 'utf8'));
  fs.rmSync(scanOut);
}
const evidence = {
  tool: 'tools/build/buildVerified.mjs', mode, ranAt: new Date().toISOString(), durationMs: Date.now() - started,
  command: `${FLAG}=${env[FLAG]} npx vite build --outDir ${outDir} --emptyOutDir`,
  envFilesInRoot: envFiles, staleOutputDeleted: true,
  buildExit, pluginLines, scanExit, scan: scanEvidence,
};
if (ev) fs.writeFileSync(ev, `${JSON.stringify(evidence, null, 1)}\n`);
console.log(`${mode}: build exit ${buildExit}, scan exit ${scanExit}`);
process.exit(buildExit === 0 && scanExit === 0 ? 0 : 1);
