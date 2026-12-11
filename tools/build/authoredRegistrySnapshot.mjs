// ===========================================================================
// v0.84.0-c12.17 checkpoint 125 — ONE READING OF THE AUTHORED REGISTRY FOR
// BUILD TOOLING.
//
// The authored Learn registry is TypeScript (src/curriculum/
// authoredSectionPayloads.ts). Build tooling needs to know, before Rollup
// runs, which sections are published (may ship) and which are drafts (must
// not ship in a public build). Rather than parse TypeScript or keep a second
// hand-maintained list, this evaluates the real registry once through Vite's
// own module loader — the same transforms the app is built with — and
// returns plain data.
//
// Used by: the draft-exclusion Vite plugin (tools/build/
// authoredDraftExclusion.mjs) and the bundle scanner (tools/build/
// scanBundleForDrafts.mjs). Neither keeps its own list of lesson files.
// ===========================================================================
import { createServer } from 'vite';

export const PAYLOAD_REGISTRY = '/src/curriculum/authoredSectionPayloads.ts';
/** The older §7.4 demonstration lesson keeps its own payload module. */
export const DEMONSTRATION_PAYLOAD = '/src/curriculum/demonstrationSectionPayload.ts';
/**
 * Every PAYLOAD MODULE: a module that holds unpublished-capable lesson prose
 * and is replaced in a public build. Code outside these modules must reach
 * lesson payloads only through them; the build's output scan enforces it.
 */
export const PAYLOAD_MODULES = [PAYLOAD_REGISTRY, DEMONSTRATION_PAYLOAD];

/**
 * Loads AUTHORED_PAYLOAD_CHAPTERS and resolves every chapter's sections.
 * Returns { chapters: [{officialChapterId, title, sections}], demonstration: {artifactId, exports, contentFingerprint} }.
 */
export async function loadAuthoredRegistry(root) {
  const server = await createServer({
    root, configFile: false, logLevel: 'error', appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const m = await server.ssrLoadModule(PAYLOAD_REGISTRY);
    const chapters = m.AUTHORED_PAYLOAD_CHAPTERS.map((c) => ({
      officialChapterId: c.officialChapterId,
      title: c.title,
      sections: c.sections(),
    }));
    // The payload must be plain data: a function or class instance inside a
    // section could not be serialized into a public build and would mean the
    // registry is not what this tooling assumes.
    const bad = [];
    const walk = (o, path) => {
      if (typeof o === 'function') bad.push(path);
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
    };
    chapters.forEach((c) => c.sections.forEach((s) => walk(s, s.contentArtifactId)));
    if (bad.length) throw new Error(`authored sections contain non-data values: ${bad.slice(0, 5).join(', ')}`);
    // §7.4: its payload exports, and the review fingerprint computed from the
    // real payload, so a public build can keep the same review code.
    const demo = await server.ssrLoadModule(DEMONSTRATION_PAYLOAD);
    const artifact = await server.ssrLoadModule('/src/curriculum/contentArtifact.ts');
    const demonstration = {
      artifactId: demo.DEMONSTRATION_ARTIFACT_ID,
      exports: Object.fromEntries(Object.entries(demo)),
      contentFingerprint: artifact.computeContentFingerprint(),
    };
    return { chapters, demonstration };
  } finally {
    await server.close();
  }
}

/**
 * Artifact ids that may appear in a public build as IDENTITY ONLY — names in
 * publication policy, review records or build-time review metadata — never
 * with any of the artifact's prose. Each entry states why. Prose markers of
 * these artifacts are still forbidden; an id not listed here is forbidden too.
 */
export const IDENTITY_REFERENCES = {
  ncert_gp_c6_s7_4_lesson:
    'The §7.4 publication policy (publicationGate/publicationTransition), the review records (educatorReview) '
    + 'and the build-time §7.4 artifact metadata (DEMONSTRATION_ARTIFACT_ID, review fingerprint) name this artifact. '
    + 'They carry no lesson prose; the payload itself is excluded.',
};

/** The publication rule the app already applies (authoredLearnAccess.ts). */
export const isPublished = (section) => section.reviewStatus === 'published';

/**
 * Distinctive markers of one section's instructional payload, used to prove
 * presence (preview build) or absence (public build). Artifact identity plus
 * several prose fragments from different parts of the lesson, so a partial
 * leak (say, only worked examples) is still caught.
 */
export function payloadMarkers(section) {
  const frag = (t) => (typeof t === 'string' && t.trim().length >= 24 ? t.trim().slice(0, 48) : null);
  const we = section.workedExamples?.[0];
  return [
    { kind: 'artifactId', text: section.contentArtifactId },
    { kind: 'goal', text: frag(section.learningGoal ?? section.goal) },
    { kind: 'explanation', text: frag(section.explanation?.[0]) },
    { kind: 'workedExample', text: frag(we?.prompt) },
    { kind: 'summary', text: frag(section.summary) },
  ].filter((m) => m.text);
}
