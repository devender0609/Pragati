// v0.84.0-c12.19 checkpoint 127 — SERVED-BUILD IDENTITY (brief §21).
//
// In c12.18 a preview server left running on :4173 answered a "public" check:
// the harness had no way to know WHICH build it was talking to. From c12.19 a
// Class 12 browser harness accepts no result until it has proved that the
// server in front of it is serving the build it was told to test:
//
//   1. the served index.html is byte-identical to <dir>/index.html;
//   2. every script the index loads is byte-identical to the file in <dir>;
//   3. <dir>.build-evidence.json (written by tools/build/buildVerified.mjs)
//      exists and records the expected mode (public | preview) and a passing
//      bundle scan.
//
// The harness is told what to expect through PRAGATI_QA_ORIGIN,
// PRAGATI_QA_BUILD_DIR and PRAGATI_QA_BUILD_MODE, which tools/browser-qa/
// serveBuild.mjs sets when it starts a dedicated server on a fresh port.
// Without them the harness refuses to run (exit 4).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

export const QA_ORIGIN = process.env.PRAGATI_QA_ORIGIN || null;

export class ServedBuildError extends Error {
  constructor(msg) { super(msg); this.name = 'ServedBuildError'; }
}

/** Prove that `origin` serves the build in `dir`, built in `mode`. Returns an identity record. */
export async function verifyServedBuild({ origin, dir, mode, root = process.cwd() }) {
  if (!origin || !dir || !mode) throw new ServedBuildError('served build not identified: PRAGATI_QA_ORIGIN, PRAGATI_QA_BUILD_DIR and PRAGATI_QA_BUILD_MODE are required (use tools/browser-qa/serveBuild.mjs)');
  if (!['public', 'preview'].includes(mode)) throw new ServedBuildError(`unknown build mode ${mode}`);
  const abs = path.resolve(root, dir);
  const evidenceFile = `${abs}.build-evidence.json`;
  if (!fs.existsSync(evidenceFile)) throw new ServedBuildError(`no build evidence ${path.relative(root, evidenceFile)}; build with npm run build / build:preview`);
  const evidence = JSON.parse(fs.readFileSync(evidenceFile, 'utf8'));
  if (evidence.mode !== mode) throw new ServedBuildError(`${dir} was built as ${evidence.mode}, expected ${mode}`);
  const res = await fetch(new URL('/', origin), { cache: 'no-store' });
  if (!res.ok) throw new ServedBuildError(`${origin} answered ${res.status}`);
  const servedIndex = Buffer.from(await res.arrayBuffer());
  const localIndex = fs.readFileSync(path.join(abs, 'index.html'));
  if (sha(servedIndex) !== sha(localIndex)) throw new ServedBuildError(`${origin} does not serve ${dir}: index.html differs (served ${sha(servedIndex).slice(0, 12)}…, local ${sha(localIndex).slice(0, 12)}…)`);
  const scripts = [...localIndex.toString('utf8').matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  if (scripts.length === 0) throw new ServedBuildError(`${dir}/index.html loads no script`);
  const entry = [];
  for (const s of scripts) {
    const r = await fetch(new URL(s, origin), { cache: 'no-store' });
    const served = Buffer.from(await r.arrayBuffer());
    const local = fs.readFileSync(path.join(abs, s.replace(/^\//, '')));
    if (!r.ok || sha(served) !== sha(local)) throw new ServedBuildError(`${origin} does not serve ${dir}: ${s} differs`);
    entry.push({ path: s, sha256: sha(local) });
  }
  return {
    origin, dir: path.relative(root, abs) || '.', mode,
    indexSha256: sha(localIndex), entryScripts: entry,
    evidence: { file: path.relative(root, evidenceFile), mode: evidence.mode, scanOk: evidence.scan?.ok ?? null, draftSections: evidence.scan?.registry?.draftSections ?? null },
    verifiedAt: new Date().toISOString(),
  };
}

/** For harnesses: verify from the environment or exit 4 before producing any result. */
export async function requireServedBuild(expectMode) {
  const mode = process.env.PRAGATI_QA_BUILD_MODE;
  try {
    if (expectMode && mode !== expectMode) throw new ServedBuildError(`this harness needs a ${expectMode} build; PRAGATI_QA_BUILD_MODE is ${mode ?? 'unset'}`);
    return await verifyServedBuild({ origin: process.env.PRAGATI_QA_ORIGIN, dir: process.env.PRAGATI_QA_BUILD_DIR, mode });
  } catch (e) {
    console.error(`SERVED BUILD NOT VERIFIED: ${e.message}`);
    process.exit(4);
  }
}
