/**
 * v0.84.0-c12.17 checkpoint 125 — BUILD-TIME EXCLUSION OF UNPUBLISHED
 * AUTHORED LESSONS FROM PUBLIC BUILDS.
 *
 * Runtime gating (authoredLearnAccess) hides drafts but cannot stop anyone
 * reading downloaded files. These tests cover the build-time protection:
 * the generators, the scanner, the module-graph rule, and — in P9 — two
 * REAL builds (preview positive control and public) scanned file by file.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
// Build tooling is plain .mjs; vitest imports it directly.
import {
  demonstrationModuleSource, previewEnabled, publishedOnlyModuleSource,
} from '../../../tools/build/authoredDraftExclusion.mjs';
import { classifyHits, markerForms, scanDirectoryForMarkers } from '../../../tools/build/scanBundleForDrafts.mjs';
import { IDENTITY_REFERENCES, isPublished, PAYLOAD_MODULES, payloadMarkers } from '../../../tools/build/authoredRegistrySnapshot.mjs';
import { previewFlagValueEnables } from '../authoredLearnAccess';
import { AUTHORED_PAYLOAD_SCOPE } from '../authoredSectionPayloads';
import { allAuthoredSections, AUTHORED_CHAPTERS } from '../authoredSections';
import { DEMONSTRATION_ARTIFACT_ID, DEMONSTRATION_ARTIFACT_PRECOMPUTED, DEMONSTRATION_SECTION_PAYLOAD } from '../demonstrationSectionPayload';
import { computeContentFingerprint, section74Artifact } from '../contentArtifact';
import type { AuthoredSection } from '../authoredSection';

const ROOT = path.resolve(__dirname, '../../..');
/** Evaluate a generated ES module source and return its exports. */
async function evalModule(src: string): Promise<Record<string, unknown>> {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'c1217-')), 'm.mjs');
  fs.writeFileSync(f, src);
  return import(/* @vite-ignore */ `file://${f}`);
}
const fake = (id: string, status: string, prose: string) => ({
  contentArtifactId: id, reviewStatus: status, learningGoal: `${prose} — goal sentence long enough to be a marker`,
  explanation: [`${prose} explanation paragraph that is long enough`], workedExamples: [{ prompt: `${prose} worked example prompt text here` }],
  summary: `${prose} summary sentence long enough for a marker`, source: { officialChapterId: 'x_ch01' },
}) as unknown as AuthoredSection;

describe('c12.17 · public-build payload generators', () => {
  it('P1 · the flag rule is the app’s rule: only the exact string "true" enables preview', () => {
    for (const v of ['true', 'TRUE', '1', 'yes', '', undefined, 'false', ' true']) {
      expect(previewEnabled(v), String(v)).toBe(previewFlagValueEnables(v));
    }
  });

  it('P2 · the registry replacement keeps chapter metadata, drops every draft and keeps every published section', async () => {
    const registry = { chapters: [
      { officialChapterId: 'a_ch01', title: 'Chapter A', sections: [fake('a1', 'authored_draft', 'DRAFT-ALPHA'), fake('a2', 'published', 'PUBLISHED-BETA')] },
      { officialChapterId: 'b_ch02', title: 'Chapter B', sections: [fake('b1', 'reviewed', 'DRAFT-GAMMA')] },
    ] };
    const src = publishedOnlyModuleSource(registry);
    expect(src).not.toContain('DRAFT-ALPHA');
    expect(src).not.toContain('DRAFT-GAMMA');
    expect(src).toContain('PUBLISHED-BETA');
    const m = await evalModule(src);
    const chapters = m.AUTHORED_PAYLOAD_CHAPTERS as Array<{ officialChapterId: string; title: string; sections: () => AuthoredSection[] }>;
    expect(chapters.map((c) => [c.officialChapterId, c.title, c.sections().map((s) => s.contentArtifactId)]))
      .toEqual([['a_ch01', 'Chapter A', ['a2']], ['b_ch02', 'Chapter B', []]]);
    expect(m.AUTHORED_PAYLOAD_SCOPE).toEqual({ draftsIncluded: false, withheldDraftSections: 2 });
  });

  it('P3 · the §7.4 replacement nulls every payload export while unpublished, keeps identity and the real fingerprint', async () => {
    const real = { DEMONSTRATION_ARTIFACT_ID, DEMONSTRATION_SECTION_PAYLOAD, DEMONSTRATION_ARTIFACT_PRECOMPUTED, DEMO_SECTION_STUDENT: { learningGoal: 'SECRET-PROSE' } };
    const reg = (status: string) => ({ chapters: [{ officialChapterId: 'c', title: 'C', sections: [fake(DEMONSTRATION_ARTIFACT_ID, status, 'X')] }],
      demonstration: { artifactId: DEMONSTRATION_ARTIFACT_ID, exports: real, contentFingerprint: computeContentFingerprint() } });
    const draft = await evalModule(demonstrationModuleSource(reg('authored_draft')));
    expect(draft.DEMONSTRATION_SECTION_PAYLOAD).toBeNull();
    expect(draft.DEMO_SECTION_STUDENT).toBeNull();
    expect(draft.DEMONSTRATION_ARTIFACT_ID).toBe(DEMONSTRATION_ARTIFACT_ID);
    expect(draft.DEMONSTRATION_ARTIFACT_PRECOMPUTED).toEqual({ contentFingerprint: section74Artifact().contentFingerprint });
    expect(demonstrationModuleSource(reg('authored_draft'))).not.toContain('SECRET-PROSE');
    const pub = await evalModule(demonstrationModuleSource(reg('published')));
    expect(pub.DEMO_SECTION_STUDENT).toEqual({ learningGoal: 'SECRET-PROSE' });
    expect(pub.DEMONSTRATION_ARTIFACT_PRECOMPUTED).toBeNull();
  });

  it('P4 · in dev, tests and preview the real registry is used: every draft present, scope says so', () => {
    expect(AUTHORED_PAYLOAD_SCOPE).toEqual({ draftsIncluded: true, withheldDraftSections: 0 });
    expect(DEMONSTRATION_SECTION_PAYLOAD).not.toBeNull();
    expect(DEMONSTRATION_ARTIFACT_PRECOMPUTED).toBeNull();
    expect(allAuthoredSections().length).toBeGreaterThan(200);
    // Every authored section today is unpublished, so a public build withholds all of them.
    expect(allAuthoredSections().filter(isPublished)).toEqual([]);
    expect(AUTHORED_CHAPTERS.length).toBeGreaterThan(40);
  });
});

describe('c12.17 · bundle scanner', () => {
  it('P5 · markers come from several parts of the lesson, and match raw, JSON-escaped and \\u-escaped forms', () => {
    const s = allAuthoredSections().find((x) => x.contentArtifactId === 'ncert_lemh2_s10_2_vectors_lesson')!;
    const kinds = payloadMarkers(s).map((m: { kind: string }) => m.kind);
    expect(kinds).toEqual(['artifactId', 'goal', 'explanation', 'workedExample', 'summary']);
    const forms = markerForms('|OP⃗| = "x"');
    expect(forms).toContain('|OP⃗| = "x"');
    expect(forms).toContain('|OP⃗| = \\"x\\"');
    expect(forms.some((f: string) => f.includes('\\u20d7'))).toBe(true);
  });

  it('P6 · the scanner finds a planted leak in any file kind, escaped or not, and passes a clean directory', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c1217scan-'));
    fs.mkdirSync(path.join(dir, 'assets'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<html></html>');
    fs.writeFileSync(path.join(dir, 'assets', 'a.js'), 'const x = 1;');
    const markers = [{ kind: 'goal', text: 'You will find the magnitude ⃗ of a vector', artifact: 'z1' }];
    expect(scanDirectoryForMarkers(dir, markers).hits).toEqual([]);
    fs.writeFileSync(path.join(dir, 'assets', 'chunk.js.map'), JSON.stringify({ sourcesContent: ['You will find the magnitude ⃗ of a vector'] }).replace('⃗', '\\u20d7'));
    const r = scanDirectoryForMarkers(dir, markers);
    expect(r.hits).toEqual([{ file: path.join('assets', 'chunk.js.map'), artifact: 'z1', kind: 'goal', form: 'escaped' }]);
    expect(r.files).toBe(3);
  });

  it('P7 · an artifact id is permitted only as an allowlisted identity reference, never alongside its prose', () => {
    const id = Object.keys(IDENTITY_REFERENCES)[0];
    expect(id).toBe('ncert_gp_c6_s7_4_lesson');
    const idHit = { file: 'a.js', artifact: id, kind: 'artifactId', form: 'raw' as const };
    expect(classifyHits([idHit], IDENTITY_REFERENCES)).toEqual({ permitted: [idHit], violations: [] });
    const prose = { file: 'b.js', artifact: id, kind: 'goal', form: 'raw' as const };
    expect(classifyHits([idHit, prose], IDENTITY_REFERENCES).violations).toHaveLength(2);
    const other = { ...idHit, artifact: 'ncert_lemh2_s10_2_vectors_lesson' };
    expect(classifyHits([other], IDENTITY_REFERENCES).violations).toEqual([other]);
  });
});

describe('c12.17 · module graph', () => {
  // A regex import walk of the application graph (both build entries).
  const resolve = (from: string, spec: string) => {
    if (!spec.startsWith('.')) return null;
    const b = path.resolve(path.dirname(from), spec);
    for (const c of [b, `${b}.ts`, `${b}.tsx`, `${b}/index.ts`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
    return null;
  };
  const importsOf = (f: string) => [...fs.readFileSync(f, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)[^'"]*?from\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/gm)]
    .map((m) => resolve(f, m[1] ?? m[2])).filter((x): x is string => Boolean(x));
  const graph = (entries: string[], stopAt: Set<string>) => {
    const seen = new Map<string, string | null>();
    const stack: Array<[string, string | null]> = entries.map((e) => [e, null]);
    while (stack.length) {
      const [f, from] = stack.pop()!;
      if (seen.has(f)) continue;
      seen.set(f, from);
      if (stopAt.has(f)) continue; // a payload module: replaced in public builds, its imports are not followed
      for (const g of importsOf(f)) stack.push([g, f]);
    }
    return seen;
  };

  it('P8 · outside the payload modules, nothing in the shipped graph imports a lesson module directly', () => {
    const payloadFiles = new Set<string>(PAYLOAD_MODULES.map((m: string) => path.join(ROOT, m)));
    const registry = path.join(ROOT, 'src/curriculum/authoredSectionPayloads.ts');
    // Lesson modules = what the payload registry imports, other than pure
    // ids/types modules it shares with the app.
    const lessonModules = new Set(importsOf(registry).filter((f) => !/authoredChapterIds|authoredSection\.ts$/.test(f)));
    expect(lessonModules.size).toBeGreaterThan(40);
    const shipped = graph([path.join(ROOT, 'src/main.tsx'), path.join(ROOT, 'src/concepts/main.tsx')], payloadFiles);
    // Pure constant imports that tree-shaking separates from the prose; the
    // real-build scan (P9) is what proves no prose follows them.
    const PERMITTED: Record<string, string> = {
      'src/curriculum/trigonometrySections.ts': 'observationModel imports STANDARD_ANGLE_RATIOS, a numeric table',
    };
    const bypass = [...shipped.keys()].filter((f) => lessonModules.has(f))
      .map((f) => path.relative(ROOT, f)).filter((f) => !PERMITTED[f]);
    expect(bypass, 'lesson modules reachable without the payload registry').toEqual([]);
  });
});

describe('c12.17 · real builds', () => {
  it('P9 · preview build carries every draft (positive control); public build carries none, in any output file', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c1217build-'));
    const run = (mode: string) => {
      const ev = path.join(tmp, `${mode}.json`);
      let exit = 0;
      try {
        execFileSync('node', ['tools/build/buildVerified.mjs', mode, path.join(tmp, mode), '--evidence', ev], { cwd: ROOT, stdio: 'pipe' });
      } catch (e) { exit = (e as { status?: number }).status ?? 1; }
      return { exit, ev: JSON.parse(fs.readFileSync(ev, 'utf8')) };
    };
    const preview = run('preview');
    expect(preview.exit).toBe(0);
    expect(preview.ev.scan.draftSectionsFound).toBe(preview.ev.scan.registry.draftSections);
    expect(preview.ev.pluginLines).toEqual([]);
    const pub = run('public');
    expect(pub.exit).toBe(0);
    expect(pub.ev.buildExit).toBe(0);
    expect(pub.ev.scan.violations).toBe(0);
    expect(pub.ev.scan.draftSectionsFound).toBe(0);
    expect(pub.ev.scan.fileList.some((f: { file: string }) => f.file.endsWith('.map'))).toBe(false);
    expect(pub.ev.pluginLines.join('\n')).toMatch(/0 violations/);
    expect(pub.ev.scan.scanned.bytes).toBeLessThan(preview.ev.scan.scanned.bytes);
    fs.rmSync(tmp, { recursive: true, force: true });
  }, 240_000);
});
