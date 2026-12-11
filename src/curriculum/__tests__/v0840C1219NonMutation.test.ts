/**
 * v0.84.0-c12.19 checkpoint 127 — ordinary verification must not mutate archived evidence (brief §20).
 * The suite-wide guard is src/test/trackedTreeGuard.ts (vitest globalSetup). These tests pin its logic
 * on a scratch directory, and pin that no test runs a generator against the real tree.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { diffTrees, snapshotTree } from '../../test/trackedTreeGuard';

const ROOT = path.resolve(__dirname, '../../..');

describe('c12.19 · N — non-mutating verification', () => {
  it('N1 · the guard detects an added, removed, changed or rewritten file, and ignores build output and dependencies', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
    try {
      for (const f of ['a.json', 'b.json', 'c.json']) fs.writeFileSync(path.join(d, f), f);
      fs.mkdirSync(path.join(d, 'node_modules')); fs.mkdirSync(path.join(d, 'dist-preview'));
      const before = snapshotTree(d);
      expect([...before.keys()].sort()).toEqual(['a.json', 'b.json', 'c.json']);
      fs.writeFileSync(path.join(d, 'node_modules', 'x.js'), '1');
      fs.writeFileSync(path.join(d, 'dist-preview', 'y.js'), '1');
      expect(diffTrees(before, snapshotTree(d))).toEqual([]);
      fs.rmSync(path.join(d, 'a.json'));
      fs.writeFileSync(path.join(d, 'b.json'), 'changed');
      const t = fs.statSync(path.join(d, 'c.json')).mtimeMs;
      fs.writeFileSync(path.join(d, 'c.json'), 'c.json'); // identical bytes
      fs.utimesSync(path.join(d, 'c.json'), new Date(), new Date(t + 5000)); // make the rewrite visible even on a coarse clock
      fs.writeFileSync(path.join(d, 'new.json'), 'n');
      expect(diffTrees(before, snapshotTree(d))).toEqual(['added new.json', 'changed b.json', 'removed a.json', 'rewritten c.json']);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });

  it('N2 · the guard is wired into every ordinary run, and only deliberate emit runs are exempt', () => {
    const cfg = fs.readFileSync(path.join(ROOT, 'vitest.config.ts'), 'utf8');
    expect(cfg).toMatch(/globalSetup: \['src\/test\/trackedTreeGuard\.ts'\]/);
    const g = fs.readFileSync(path.join(ROOT, 'src/test/trackedTreeGuard.ts'), 'utf8');
    expect(g).toMatch(/if \(process\.env\.PRAGATI_EMIT_DOCS \|\| process\.env\.PRAGATI_EMIT_C12\) return undefined;/);
  });

  it('N3 · no test runs a Class 12 generator with the real repository as its root', () => {
    const dir = path.join(ROOT, 'src/curriculum/__tests__');
    // generators that WRITE records; the read-only validator and the stdout-only harnesses are allowed at the root
    const writers = ['buildDecomposition', 'authoringObligations', 'buildPolicyRegister', 'errataComputations', 'sequencingException',
      'decompositionMathFixtures', 'atomicAuditVerdicts', 'sourceScopeRecords'];
    for (const f of fs.readdirSync(dir).filter((x) => /\.test\.tsx?$/.test(x))) {
      const s = fs.readFileSync(path.join(dir, f), 'utf8');
      for (const w of writers) expect(s, `${f} runs ${w} at the root`).not.toMatch(new RegExp(`path\\.join\\(root, [\`'"]tools/class12/(\\$\\{t\\}|${w})\\.py`));
    }
  });

  it('N4 · the breakage harness writes its archived report only with --write', () => {
    const s = fs.readFileSync(path.join(ROOT, 'tools/class12/decompositionMutationHarness.py'), 'utf8');
    expect(s).toMatch(/if '--write' in sys\.argv:\n\s+with open\(OUT, 'w'/);
    expect((s.match(/open\(OUT, 'w'/g) ?? []).length).toBe(1);
    const reg = fs.readFileSync(path.join(ROOT, 'tools/class12/regenerate.sh'), 'utf8');
    expect(reg).not.toMatch(/decompositionMutationHarness\.py(?! --write)/);
  });
});
