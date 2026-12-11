/**
 * v0.84.0-c12.19 checkpoint 127 — served-build identity (brief §21). The browser harnesses accept no
 * result until the server in front of them is proved to serve the intended build. These tests run the
 * same check (tools/browser-qa/servedBuild.mjs) against a scratch build served on a random local port.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { type AddressInfo } from 'node:net';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — plain ESM tool module without type declarations
import { verifyServedBuild } from '../../../tools/browser-qa/servedBuild.mjs';

const ROOT = path.resolve(__dirname, '../../..');
let tmp = '';
let server: http.Server;
let origin = '';
let serveDir = '';

const makeBuild = (name: string, mode: string, script: string) => {
  const d = path.join(tmp, name);
  fs.mkdirSync(path.join(d, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(d, 'index.html'), `<html><script type="module" src="/assets/${name}.js"></script></html>`);
  fs.writeFileSync(path.join(d, 'assets', `${name}.js`), script);
  fs.writeFileSync(`${d}.build-evidence.json`, JSON.stringify({ mode, scan: { ok: true, registry: { draftSections: 3 } } }));
  return d;
};

beforeAll(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'served-'));
  makeBuild('dist', 'public', 'console.log("public")');
  makeBuild('dist-preview', 'preview', 'console.log("preview")');
  serveDir = path.join(tmp, 'dist-preview'); // the server serves the PREVIEW build
  server = http.createServer((req, res) => {
    const f = path.join(serveDir, req.url === '/' ? 'index.html' : req.url!.replace(/^\//, ''));
    if (fs.existsSync(f)) { res.writeHead(200); res.end(fs.readFileSync(f)); } else { res.writeHead(404); res.end(); }
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
});
afterAll(() => { server?.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

describe('c12.19 · S — served-build identity', () => {
  it('S1 · accepts the build that is actually served, and records its identity', async () => {
    const id = await verifyServedBuild({ origin, dir: 'dist-preview', mode: 'preview', root: tmp });
    expect(id.mode).toBe('preview');
    expect(id.entryScripts).toHaveLength(1);
    expect(id.evidence).toMatchObject({ mode: 'preview', scanOk: true, draftSections: 3 });
  });

  it('S2 · refuses when the served build is not the one named (the c12.18 stale-server situation)', async () => {
    await expect(verifyServedBuild({ origin, dir: 'dist', mode: 'public', root: tmp })).rejects.toThrow(/does not serve dist: index\.html differs/);
  });

  it('S3 · refuses a build whose evidence records another mode, and a run with no identification', async () => {
    await expect(verifyServedBuild({ origin, dir: 'dist-preview', mode: 'public', root: tmp })).rejects.toThrow(/built as preview, expected public/);
    await expect(verifyServedBuild({ origin: null, dir: null, mode: null, root: tmp })).rejects.toThrow(/served build not identified/);
  });

  it('S4 · refuses when an entry script differs even though index.html matches', async () => {
    const d = path.join(tmp, 'dist-preview');
    fs.copyFileSync(path.join(d, 'index.html'), path.join(tmp, 'index.copy'));
    const other = makeBuild('dist-x', 'preview', 'console.log("other")');
    fs.writeFileSync(path.join(other, 'index.html'), fs.readFileSync(path.join(d, 'index.html')));
    fs.mkdirSync(path.join(other, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(other, 'assets', 'dist-preview.js'), 'console.log("tampered")');
    await expect(verifyServedBuild({ origin, dir: 'dist-x', mode: 'preview', root: tmp })).rejects.toThrow(/differs/);
  });

  it('S5 · every Class 12 browser harness requires the identified build before producing results', () => {
    for (const [f, mode] of [['walkClass12Pilot', "'preview'"], ['publicSafeClass12', "'public'"], ['allFamilyPresence', "'preview'"], ['publicSafeAuthored', 'mode'], ['glyphDetectorControl', 'null']]) {
      const s = fs.readFileSync(path.join(ROOT, `tools/browser-qa/${f}.mjs`), 'utf8');
      expect(s, f).toMatch(new RegExp(`await requireServedBuild\\(${mode}\\)`));
      expect(s, f).not.toMatch(/localhost:4173/);
    }
  });
});
