/**
 * v0.84.0-c12.19 checkpoint 127 — ORDINARY TEST RUNS MUST NOT WRITE THE TREE.
 *
 * Vitest global setup. Before any test file runs it records, for every file
 * in the repository except dependencies and build output, its SHA-256 and its
 * modification time. After the whole run it records them again. Any file
 * added, removed, rewritten (even with identical bytes) or changed fails the
 * run, and the list is written to the OS temp directory.
 *
 * Exempt: runs that deliberately regenerate evidence, signalled by
 * PRAGATI_EMIT_DOCS or PRAGATI_EMIT_C12 (tools/class12/regenerate.sh and the
 * documented emit commands). Those are explicit, separate operations.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const SKIP_DIRS = new Set(['node_modules', '.git', '__pycache__', '.vite', '.vitest', 'coverage']);
const isBuildOutput = (name: string) => name === 'dist' || name.startsWith('dist-') || name.startsWith('dist.');

export type TreeState = Map<string, string>;

export function snapshotTree(root = ROOT): TreeState {
  const out: TreeState = new Map();
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !isBuildOutput(e.name)) walk(p); continue; }
      if (!e.isFile()) continue;
      if (e.name.endsWith('.build-evidence.json')) continue; // written by builds, never by tests
      const st = fs.statSync(p);
      out.set(path.relative(root, p).split(path.sep).join('/'),
        `${crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')}:${st.mtimeMs}`);
    }
  };
  walk(root);
  return out;
}

export function diffTrees(a: TreeState, b: TreeState): string[] {
  const d: string[] = [];
  for (const [k, v] of a) if (!b.has(k)) d.push(`removed ${k}`); else if (b.get(k) !== v) d.push(`${b.get(k)!.split(':')[0] === v.split(':')[0] ? 'rewritten' : 'changed'} ${k}`);
  for (const k of b.keys()) if (!a.has(k)) d.push(`added ${k}`);
  return d.sort();
}

export default function setup() {
  if (process.env.PRAGATI_EMIT_DOCS || process.env.PRAGATI_EMIT_C12) return undefined;
  const before = snapshotTree();
  return () => {
    const changes = diffTrees(before, snapshotTree());
    if (changes.length) {
      const f = path.join(os.tmpdir(), `pragati-tree-guard-${process.pid}.txt`);
      fs.writeFileSync(f, `${changes.join('\n')}\n`);
      throw new Error(`TRACKED TREE CHANGED during an ordinary test run (${changes.length} files; list in ${f}):\n${changes.slice(0, 20).join('\n')}`);
    }
  };
}
