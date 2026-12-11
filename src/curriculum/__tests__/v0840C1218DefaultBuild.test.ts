// v0.84.0-c12.18 checkpoint 126 — Stage A: the default build is the verified
// public build, and a preview build cannot happen by accident.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PREVIEW_BUILD_CONFIRMATION, PREVIEW_FLAG, authoredDraftExclusion, previewBuildRefusal,
} from '../../../tools/build/authoredDraftExclusion.mjs';

const ROOT = path.resolve(__dirname, '../../..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
type ConfigHook = (c: object, e: { command: 'build' | 'serve'; mode: string }) => unknown;

const saved = { flag: process.env[PREVIEW_FLAG], confirm: process.env[PREVIEW_BUILD_CONFIRMATION] };
afterEach(() => {
  for (const [k, v] of [[PREVIEW_FLAG, saved.flag], [PREVIEW_BUILD_CONFIRMATION, saved.confirm]] as const) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});
const tmpRoot = (envLocal?: string) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'c1218-'));
  if (envLocal) fs.writeFileSync(path.join(d, '.env.local'), envLocal);
  return d;
};
const runConfig = (root: string, command: 'build' | 'serve') =>
  (authoredDraftExclusion().config as unknown as ConfigHook)({ root }, { command, mode: 'production' });

describe('c12.18 · Stage A — safe default build', () => {
  it('D1 · npm run build IS the verified public build; build:public aliases it; no script runs a bare vite build', () => {
    expect(pkg.scripts.build).toBe('tsc -p tsconfig.build.json && node tools/build/buildVerified.mjs public dist --evidence dist.build-evidence.json');
    expect(pkg.scripts['build:public']).toBe('npm run build');
    expect(pkg.scripts['build:preview']).toContain('buildVerified.mjs preview dist-preview');
    for (const [name, cmd] of Object.entries(pkg.scripts as Record<string, string>)) {
      expect(/\bvite build\b/.test(cmd), `${name}: ${cmd}`).toBe(false);
    }
  });

  it('D2 · a preview build needs the flag AND the separate confirmation', () => {
    expect(previewBuildRefusal(undefined, undefined)).toBeNull();
    expect(previewBuildRefusal('false', undefined)).toBeNull();
    expect(previewBuildRefusal('TRUE', undefined)).toBeNull(); // not the app's enabling value: a public build
    expect(previewBuildRefusal('true', undefined)).toMatch(/REFUSED/);
    expect(previewBuildRefusal('true', 'true')).toMatch(/REFUSED/);
    expect(previewBuildRefusal('true', '0')).toMatch(/REFUSED/);
    expect(previewBuildRefusal('true', '1')).toBeNull();
    expect(PREVIEW_BUILD_CONFIRMATION.startsWith('VITE_')).toBe(false); // never exposed to client code
  });

  it('D3 · the plugin refuses a build whose flag comes from .env.local or the shell; dev serving is unaffected', () => {
    delete process.env[PREVIEW_FLAG]; delete process.env[PREVIEW_BUILD_CONFIRMATION];
    expect(() => runConfig(tmpRoot(`${PREVIEW_FLAG}=true\n`), 'build')).toThrow(/REFUSED/);
    expect(() => runConfig(tmpRoot(`${PREVIEW_FLAG}=true\n`), 'serve')).not.toThrow();
    expect(runConfig(tmpRoot(), 'build')).toEqual({ build: { sourcemap: false } }); // public: maps off
    process.env[PREVIEW_FLAG] = 'true';
    expect(() => runConfig(tmpRoot(), 'build')).toThrow(/REFUSED/);
    process.env[PREVIEW_BUILD_CONFIRMATION] = '1';
    expect(runConfig(tmpRoot(), 'build')).toBeUndefined(); // explicit preview: drafts kept
  });

  it('D4 · the public wrapper strips an inherited confirmation; only preview sets it', () => {
    const src = fs.readFileSync(path.join(ROOT, 'tools/build/buildVerified.mjs'), 'utf8');
    expect(src).toContain("if (mode === 'preview') env[CONFIRM] = '1'; else delete env[CONFIRM];");
    expect(src).toContain("[FLAG]: mode === 'preview' ? 'true' : 'false'");
  });

  it('D5 · adversarial evidence: real builds through the real scripts, outputs scanned, denominator from the registry', () => {
    const ev = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-results/c12_18-default-build/ADVERSARIAL_DEFAULT_BUILD.json'), 'utf8'));
    expect(ev.allPass).toBe(true);
    expect(ev.envLocalLeftBehind).toBe(false);
    const byId = Object.fromEntries(ev.cases.map((c: { id: string }) => [c.id, c]));
    expect(ev.cases.map((c: { id: string }) => c.id)).toEqual(['1', '2', '3', '3b', '4', '5', '6', '7', '8']);
    const drafts = byId['5'].scan.drafts;
    expect(drafts).toBeGreaterThan(0);
    for (const id of ['1', '2', '3', '3b', '4', '8']) {
      expect(byId[id].scan.draftsFound, id).toBe(0);
      expect(byId[id].scan.drafts, id).toBe(drafts);
      expect(byId[id].scan.sourceMaps, id).toBe(0);
    }
    expect(byId['5'].scan.draftsFound).toBe(drafts); // positive control
    for (const id of ['6', '7']) { expect(byId[id].exit, id).not.toBe(0); expect(byId[id].outputJsFiles, id).toBe(0); }
  });

  it('D6 · documentation names npm run build as the public path and states the trust boundary', () => {
    const doc = fs.readFileSync(path.join(ROOT, 'docs/BUILD_AND_PUBLIC_SAFETY.md'), 'utf8');
    expect(doc).toMatch(/npm run build`\s*\|\s*\*\*The default and supported public build/);
    expect(doc).toMatch(/not\*\* a supported public path/);
    expect(doc).toMatch(/Not a security audit/);
    expect(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')).toContain('do not\n     replace it with `vite build`');
    expect(fs.readFileSync(path.join(ROOT, 'DEPLOY_WINDOWS_POWERSHELL.md'), 'utf8')).toContain('Do not override it with `vite build`');
  });
});
