/**
 * v0.84.0-c12.19 checkpoint 127 — run Class 12 generators WITHOUT touching
 * the real tree.
 *
 * Before c12.19 several tests ran generators with the repository as their
 * root, comparing a record before and after. Even when the bytes came back
 * identical this rewrote archived evidence during an ordinary test run, and
 * one generator (the decomposition breakage harness) wrote a different tree
 * digest each time. A test must only READ archived evidence.
 *
 * Each call makes a temporary root holding a COPY of tools/class12 and of
 * class12-source (the PDFs and history are linked read-only: no generator
 * writes them), plus read-only links to the other inputs the generators read.
 * Every generator resolves its output paths from its own location, so it
 * writes into the copy. The copy is removed afterwards.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export function withIsolatedClass12Copy<T>(root: string, fn: (tmp: string) => T): T {
  const SRC = path.join(root, 'class12-source');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c12-isolated-'));
  try {
    fs.cpSync(path.join(root, 'tools/class12'), path.join(tmp, 'tools/class12'), {
      recursive: true, filter: (f) => !/__pycache__/.test(f),
    });
    fs.cpSync(SRC, path.join(tmp, 'class12-source'), { recursive: true, filter: (f) => !/[\\/](pdfs|history)$/.test(f) });
    for (const d of ['pdfs', 'history']) if (fs.existsSync(path.join(SRC, d))) fs.symlinkSync(path.join(SRC, d), path.join(tmp, 'class12-source', d));
    for (const d of ['class11-source', 'class11-review', 'src', 'package.json']) {
      if (fs.existsSync(path.join(root, d))) fs.symlinkSync(path.join(root, d), path.join(tmp, d));
    }
    return fn(tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** Run tools/class12/<name>.py inside an isolated copy; return stdout. */
export const runInCopy = (tmp: string, name: string, args: string[] = [], timeout = 240000): string =>
  execFileSync('python3', ['-I', path.join(tmp, `tools/class12/${name}.py`), ...args], {
    cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 26, timeout, stdio: ['ignore', 'pipe', 'ignore'],
  });
