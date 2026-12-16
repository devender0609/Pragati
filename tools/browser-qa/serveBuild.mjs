// v0.84.0-c12.19 checkpoint 127 — run a browser harness against ONE identified build.
//
//   node tools/browser-qa/serveBuild.mjs <dir> <public|preview> -- <command> [args…]
//
// Starts `vite preview --outDir <dir>` on a fresh free port (--strictPort: if
// the port is taken the run fails instead of silently reusing another server),
// proves with servedBuild.mjs that the server serves <dir>, then runs the
// command with PRAGATI_QA_ORIGIN / PRAGATI_QA_BUILD_DIR / PRAGATI_QA_BUILD_MODE
// set, and always stops the server afterwards. Exit code: the command's, or 4
// if the build could not be identified.
import { spawn } from 'node:child_process';
import net from 'node:net';
import { verifyServedBuild } from './servedBuild.mjs';

const args = process.argv.slice(2);
const sep = args.indexOf('--');
const [dir, mode] = args.slice(0, sep < 0 ? args.length : sep);
const cmd = sep < 0 ? [] : args.slice(sep + 1);
if (!dir || !mode || cmd.length === 0) { console.error('usage: serveBuild.mjs <dir> <public|preview> -- <command…>'); process.exit(2); }

const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on('error', rej); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const port = await freePort();
const origin = `http://localhost:${port}/`;
const server = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(port), '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
let log = '';
server.stdout.on('data', (d) => { log += d; });
server.stderr.on('data', (d) => { log += d; });
const stop = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch { /* already gone */ } };
process.on('exit', stop);

let identity = null;
for (let i = 0; i < 60 && !identity; i += 1) {
  await new Promise((r) => setTimeout(r, 500));
  if (server.exitCode !== null) break;
  try { identity = await verifyServedBuild({ origin, dir, mode }); } catch (e) { if (!/ECONNREFUSED|fetch failed/.test(String(e.cause ?? e.message))) { console.error(`SERVED BUILD NOT VERIFIED: ${e.message}`); stop(); process.exit(4); } }
}
if (!identity) { console.error(`SERVED BUILD NOT VERIFIED: server for ${dir} did not come up on ${origin}\n${log}`); stop(); process.exit(4); }
console.error(`served build verified: ${dir} (${mode}) on ${origin}, index ${identity.indexSha256.slice(0, 12)}…`);
const child = spawn(cmd[0], cmd.slice(1), { stdio: 'inherit', env: { ...process.env, PRAGATI_QA_ORIGIN: origin, PRAGATI_QA_BUILD_DIR: dir, PRAGATI_QA_BUILD_MODE: mode } });
child.on('exit', (code) => { stop(); process.exit(code ?? 1); });
