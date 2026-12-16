// ===========================================================================
// v0.84.0-c12.17 checkpoint 125 — BUILD-TIME EXCLUSION OF UNPUBLISHED
// AUTHORED LESSONS.
//
// THE DEFECT
//
// Draft lessons were hidden at runtime only (authoredLearnAccess.ts): the
// catalogue omitted them and a direct lookup refused them. But the registry
// imported every lesson module, and coverage/admin modules the app uses for
// other purposes imported the registry, so every draft's full prose (all
// grades: 266 sections) shipped in the public JavaScript. A runtime gate
// cannot stop anyone reading files they have already downloaded.
//
// WHAT THIS DOES
//
// In `vite build` WITHOUT VITE_ENABLE_AUTHORED_LEARN_PREVIEW=true (resolved
// exactly as the app resolves it: Vite's env loading, only the string
// 'true' enables), the one payload registry module
// (src/curriculum/authoredSectionPayloads.ts) is replaced by a generated
// module holding:
//   • every chapter's id and title (public curriculum metadata), and
//   • only the sections whose reviewStatus is 'published' — today none.
// Draft lesson modules are therefore not in the module graph through the
// registry. The app's public API (authoredSections.ts) is unchanged, so
// published lessons keep working; drafts simply do not exist in that build.
//
// Then, after the files are written, the build scans EVERY file in the
// output directory for markers of every draft (artifact id plus prose from
// several parts of each lesson) and FAILS the build if any is found. So a
// future direct import of a lesson module that bypasses the registry cannot
// leak silently. Source maps are forced off in public builds.
//
// The preview build (flag 'true') is untouched: the real registry is used
// and the local draft-preview workflow works exactly as before.
// Grade-agnostic: nothing here names a class.
// ===========================================================================
import path from 'node:path';
import { loadEnv } from 'vite';
import { DEMONSTRATION_PAYLOAD, IDENTITY_REFERENCES, isPublished, loadAuthoredRegistry, payloadMarkers, PAYLOAD_MODULES, PAYLOAD_REGISTRY } from './authoredRegistrySnapshot.mjs';
import { classifyHits, scanDirectoryForMarkers } from './scanBundleForDrafts.mjs';

export const PREVIEW_FLAG = 'VITE_ENABLE_AUTHORED_LEARN_PREVIEW';
const VIRTUAL_PREFIX = '\0pragati:public-payload:';

/** The same rule as previewFlagValueEnables() in authoredLearnAccess.ts. */
export const previewEnabled = (value) => value === 'true';

// c12.18 — a preview build (drafts included) needs a SECOND, explicit
// confirmation that only `npm run build:preview` (tools/build/buildVerified.mjs
// preview) sets. It is deliberately NOT a VITE_ variable, so it never reaches
// client code. A raw `vite build` that merely inherits the preview flag (from a
// .env file or the shell) therefore fails closed instead of silently shipping
// drafts. Dev serving (`vite`) and tests are unaffected: the guard is build-only.
export const PREVIEW_BUILD_CONFIRMATION = 'PRAGATI_AUTHORIZED_PREVIEW_BUILD';
export const previewBuildConfirmed = (value) => value === '1';
export function previewBuildRefusal(flagValue, confirmationValue) {
  if (!previewEnabled(flagValue) || previewBuildConfirmed(confirmationValue)) return null;
  return `[authored-draft-exclusion] REFUSED: ${PREVIEW_FLAG}=true reached a production build without ${PREVIEW_BUILD_CONFIRMATION}=1. `
    + 'Draft lessons would be bundled. Use "npm run build" (public, the default) or "npm run build:preview" (internal preview).';
}

/**
 * Pure: the source of the replacement module, from a loaded registry.
 * Exported for tests.
 */
export function publishedOnlyModuleSource(registry) {
  const chapters = registry.chapters.map((c) => ({
    officialChapterId: c.officialChapterId,
    title: c.title,
    sections: c.sections.filter(isPublished),
  }));
  const withheld = registry.chapters.reduce((n, c) => n + c.sections.filter((s) => !isPublished(s)).length, 0);
  return [
    '// GENERATED at build time by tools/build/authoredDraftExclusion.mjs.',
    '// Public build: published authored sections only; drafts are not included.',
    `const CHAPTERS = JSON.parse(${JSON.stringify(JSON.stringify(chapters))});`,
    'export const AUTHORED_PAYLOAD_CHAPTERS = CHAPTERS.map((c) => ({',
    '  officialChapterId: c.officialChapterId, title: c.title, sections: () => c.sections,',
    '}));',
    `export const AUTHORED_PAYLOAD_SCOPE = { draftsIncluded: false, withheldDraftSections: ${withheld} };`,
    '',
  ].join('\n');
}

/** All sections, flattened. */
const allSections = (registry) => registry.chapters.flatMap((c) => c.sections);

/**
 * Pure: the public replacement of the §7.4 demonstration payload module.
 * Every payload export is null unless the §7.4 artifact is published; the
 * artifact id stays, and the review fingerprint computed from the real
 * payload at build time is carried so review codes match in every build.
 */
export function demonstrationModuleSource(registry) {
  const d = registry.demonstration;
  const section = allSections(registry).find((s) => s.contentArtifactId === d.artifactId);
  if (!section) throw new Error(`[authored-draft-exclusion] §7.4 artifact ${d.artifactId} not found in the registry`);
  const published = isPublished(section);
  const lines = ['// GENERATED at build time by tools/build/authoredDraftExclusion.mjs.',
    `// Public build: §7.4 payload ${published ? 'INCLUDED (published)' : 'EXCLUDED (unpublished)'}.`];
  for (const [name, value] of Object.entries(d.exports)) {
    let v;
    if (name === 'DEMONSTRATION_ARTIFACT_ID') v = value;
    else if (name === 'DEMONSTRATION_ARTIFACT_PRECOMPUTED') v = published ? null : { contentFingerprint: d.contentFingerprint };
    else v = published ? value : null;
    lines.push(`export const ${name} = JSON.parse(${JSON.stringify(JSON.stringify(v ?? null))});`);
  }
  return `${lines.join('\n')}\n`;
}

const GENERATORS = {
  [PAYLOAD_REGISTRY]: publishedOnlyModuleSource,
  [DEMONSTRATION_PAYLOAD]: demonstrationModuleSource,
};

export function authoredDraftExclusion() {
  let active = false;
  let isBuild = false;
  let root = process.cwd();
  let outDir = 'dist';
  let registry = null;
  let payloadFiles = new Map(); // absolute path -> registry key
  return {
    name: 'pragati:authored-draft-exclusion',
    enforce: 'pre',
    config(config, { command, mode }) {
      root = config.root ? path.resolve(config.root) : process.cwd();
      const env = loadEnv(mode, config.envDir ? path.resolve(root, config.envDir) : root, 'VITE_');
      isBuild = command === 'build';
      if (isBuild) {
        const refusal = previewBuildRefusal(env[PREVIEW_FLAG], process.env[PREVIEW_BUILD_CONFIRMATION]);
        if (refusal) throw new Error(refusal);
      }
      active = isBuild && !previewEnabled(env[PREVIEW_FLAG]);
      if (active) return { build: { sourcemap: false } };
      return undefined;
    },
    configResolved(c) {
      root = c.root;
      outDir = path.resolve(c.root, c.build.outDir);
      payloadFiles = new Map(PAYLOAD_MODULES.map((m) => [path.resolve(c.root, `.${m}`), m]));
      if (active) c.logger.info(`[authored-draft-exclusion] public build: unpublished authored lessons excluded (${PREVIEW_FLAG} is not 'true')`);
      else if (isBuild) c.logger.warn(`[authored-draft-preview] PREVIEW BUILD: ${PREVIEW_FLAG}=true (from the environment or a .env file) — unpublished draft lessons ARE included. Internal use only; never deploy publicly. Use "npm run build" (public) for anything that leaves this machine.`);
    },
    async buildStart() {
      if (!active) return;
      registry = await loadAuthoredRegistry(root);
    },
    async resolveId(source, importer, options) {
      if (!active || source.startsWith(VIRTUAL_PREFIX)) return null;
      if (!/(authoredSectionPayloads|demonstrationSectionPayload)(\.ts)?$/.test(source)) return null;
      const r = await this.resolve(source, importer, { ...options, skipSelf: true });
      const key = r && payloadFiles.get(path.resolve(r.id));
      return key ? `${VIRTUAL_PREFIX}${key}` : null;
    },
    load(id) {
      if (!active || !id.startsWith(VIRTUAL_PREFIX)) return null;
      const key = id.slice(VIRTUAL_PREFIX.length);
      return GENERATORS[key](registry);
    },
    closeBundle() {
      if (!active || !registry) return;
      const drafts = registry.chapters.flatMap((c) => c.sections.filter((s) => !isPublished(s)));
      const markers = drafts.flatMap((s) => payloadMarkers(s).map((m) => ({ ...m, artifact: s.contentArtifactId })));
      const result = scanDirectoryForMarkers(outDir, markers);
      const { permitted, violations } = classifyHits(result.hits, IDENTITY_REFERENCES);
      if (violations.length) {
        const sample = violations.slice(0, 5).map((h) => `${h.file}: ${h.artifact} (${h.kind})`).join('; ');
        throw new Error(`[authored-draft-exclusion] PUBLIC BUILD CONTAINS UNPUBLISHED AUTHORED CONTENT — ${violations.length} marker hits, e.g. ${sample}`);
      }
      // eslint-disable-next-line no-console
      console.log(`[authored-draft-exclusion] scanned ${result.files} files (${result.bytes} bytes) for ${markers.length} markers of ${drafts.length} draft sections: 0 violations (${permitted.length} permitted identity references: ${[...new Set(permitted.map((h) => h.artifact))].join(', ') || 'none'})`);
    },
  };
}
