// ===========================================================================
// v0.84.0-c12.17 checkpoint 125 — SCAN BUILT FILES FOR UNPUBLISHED
// AUTHORED CONTENT.
//
// Inspects the downloadable files themselves (every file under the output
// directory: entry bundles, lazy chunks, CSS, HTML, JSON, source maps,
// copied static assets), not browser routes. Markers come from the real
// authored registry (artifact identity plus prose from several parts of
// each draft lesson) — no hand-kept list.
//
// Each marker is searched in its raw form, its JSON-string-escaped form and
// its \uXXXX-escaped form, because a bundler may emit any of them.
//
// CLI:
//   node tools/build/scanBundleForDrafts.mjs <outDir> --expect present|absent [--out evidence.json]
//     present: POSITIVE CONTROL — every draft section must be found (proves
//              the scanner detects, and that the preview build carries the
//              lessons);
//     absent:  no marker of any draft may be found.
//   Exit 0 when the expectation holds, 1 otherwise.
// ===========================================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const uEscape = (t) => t.replace(/[\u007f-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
export function markerForms(text) {
  const json = JSON.stringify(text).slice(1, -1);
  return [...new Set([text, json, uEscape(json), uEscape(text)])];
}

export function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.isFile()) out.push(p);
    }
  };
  walk(dir);
  return out.sort();
}

/**
 * Splits hits into violations and permitted identity references: an
 * artifactId hit is permitted only if the id is in `identityAllowlist` AND no
 * prose marker of that artifact was found anywhere. Every prose hit violates.
 */
export function classifyHits(hits, identityAllowlist = {}) {
  const proseArtifacts = new Set(hits.filter((h) => h.kind !== 'artifactId').map((h) => h.artifact));
  const permitted = [];
  const violations = [];
  for (const h of hits) {
    if (h.kind === 'artifactId' && identityAllowlist[h.artifact] && !proseArtifacts.has(h.artifact)) permitted.push(h);
    else violations.push(h);
  }
  return { permitted, violations };
}

/** Pure scan: { files, bytes, fileList:[{file,bytes,sha256}], hits:[{file, artifact, kind, form}] }. */
export function scanDirectoryForMarkers(dir, markers) {
  const files = listFiles(dir);
  const hits = [];
  let bytes = 0;
  const fileList = [];
  const prepared = markers.map((m) => ({ ...m, forms: markerForms(m.text) }));
  for (const f of files) {
    const buf = fs.readFileSync(f);
    bytes += buf.length;
    fileList.push({ file: path.relative(dir, f), bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') });
    const text = buf.toString('utf8');
    for (const m of prepared) {
      const form = m.forms.find((x) => text.includes(x));
      if (form !== undefined) hits.push({ file: path.relative(dir, f), artifact: m.artifact, kind: m.kind, form: form === m.text ? 'raw' : 'escaped' });
    }
  }
  return { files: files.length, bytes, fileList, hits };
}

async function main() {
  const [outDir, ...rest] = process.argv.slice(2);
  const expect = rest[rest.indexOf('--expect') + 1];
  const outIdx = rest.indexOf('--out');
  const outFile = outIdx >= 0 ? rest[outIdx + 1] : null;
  if (!outDir || !['present', 'absent'].includes(expect)) {
    console.error('usage: scanBundleForDrafts.mjs <outDir> --expect present|absent [--out file]');
    process.exit(2);
  }
  const { loadAuthoredRegistry, isPublished, payloadMarkers, IDENTITY_REFERENCES } = await import('./authoredRegistrySnapshot.mjs');
  const registry = await loadAuthoredRegistry(process.cwd());
  const drafts = registry.chapters.flatMap((c) => c.sections.filter((s) => !isPublished(s)));
  const published = registry.chapters.flatMap((c) => c.sections.filter(isPublished));
  const markers = drafts.flatMap((s) => payloadMarkers(s).map((m) => ({ ...m, artifact: s.contentArtifactId })));
  const r = scanDirectoryForMarkers(path.resolve(outDir), markers);
  const { permitted, violations } = classifyHits(r.hits, IDENTITY_REFERENCES);
  // "found" = draft sections whose PROSE is present (identity alone is not content).
  const found = new Set(r.hits.filter((h) => h.kind !== 'artifactId').map((h) => h.artifact));
  const byGrade = {};
  for (const s of drafts) {
    const g = s.source.officialChapterId.replace(/_ch\d+.*$|_c\d+.*$/, '');
    byGrade[g] = byGrade[g] ?? { drafts: 0, found: 0 };
    byGrade[g].drafts += 1;
    if (found.has(s.contentArtifactId)) byGrade[g].found += 1;
  }
  const kinds = {};
  for (const h of r.hits) kinds[h.kind] = (kinds[h.kind] ?? 0) + 1;
  const missing = drafts.filter((s) => !found.has(s.contentArtifactId)).map((s) => s.contentArtifactId);
  const ok = expect === 'present' ? missing.length === 0 : violations.length === 0;
  const evidence = {
    tool: 'tools/build/scanBundleForDrafts.mjs', ranAt: new Date().toISOString(), outDir: path.resolve(outDir), expect, ok,
    registry: { draftSections: drafts.length, publishedSections: published.length, markers: markers.length },
    scanned: { files: r.files, bytes: r.bytes },
    draftSectionsFound: found.size, draftSectionsMissing: missing.length, missingSample: missing.slice(0, 10),
    hitsByKind: kinds, byGrade, violations: violations.length, violationSample: violations.slice(0, 20),
    permittedIdentityReferences: permitted.map((h) => ({ ...h, reason: IDENTITY_REFERENCES[h.artifact] })),
    hitSample: r.hits.slice(0, 20), fileList: r.fileList,
  };
  if (outFile) fs.writeFileSync(outFile, `${JSON.stringify(evidence, null, 1)}\n`);
  console.log(`expect ${expect}: ${r.files} files, ${r.bytes} bytes; prose of ${found.size}/${drafts.length} draft sections found; ${r.hits.length} marker hits (${violations.length} violations, ${permitted.length} permitted identity references) -> ${ok ? 'OK' : 'FAIL'}`);
  process.exit(ok ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
