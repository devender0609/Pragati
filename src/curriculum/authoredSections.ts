// ===========================================================================
// v0.81 §A — ONE REGISTRY, EVERY CHAPTER.
//
// THE DEFECT THIS FIXES
//
// The review-package system reached `fractionsChapterSections()` and
// `authoredSectionById()` directly from `fractionsChapter.ts`. Both
// names say "fractions" and both were the only way in, so the entire
// apparatus — package generation, fingerprinting, the reviewer
// questions, the readiness assessment — could only see one chapter.
//
// That was invisible while Fractions was the only authored chapter. The
// moment Number Play §3.1 and §3.2 were written, they became content
// with no route to a reviewer: complete drafts that the packaging
// system did not know existed, and therefore would never report as
// waiting. A backlog you cannot see is worse than a long one.
//
// WHAT THIS DOES NOT DO
//
// It does not merge the chapters into one pile. Review is chapter-scoped
// in practice — a reviewer reads a chapter, not a product — so every
// function here takes or reports a chapter, and the callers that were
// legitimately Fractions-scoped stay Fractions-scoped. What changes is
// that the scope is now a parameter instead of a hard-coded import.
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import { AUTHORED_PAYLOAD_CHAPTERS } from './authoredSectionPayloads';

import { FRACTIONS_CHAPTER_ID } from './authoredChapterIds';

export { FRACTIONS_CHAPTER_ID, NUMBER_PLAY_CHAPTER_ID } from './authoredChapterIds';

/**
 * Chapters whose instructional sequence deliberately departs from source
 * page order, with the reason. The page-order invariant stays active for
 * every chapter not named here, and each entry has to justify itself.
 */
export const INSTRUCTIONAL_ORDER_OVERRIDES_SOURCE_ORDER: Record<string, string> = {
  ncert_kemh1_ch06:
    'C11-PNC-02 factorial notation (§6.3.1, p119) is a frozen prerequisite of '
    + 'C11-PNC-03 permutations (§6.3, p118), so the book introduces the parent '
    + 'section before the subsection the formula depends on. The pages stay as '
    + 'printed; only the teaching order differs.',
};

/**
 * Every chapter that has authored content, with its sections.
 *
 * v0.84.0-c12.17 checkpoint 125 — the list itself now lives in
 * authoredSectionPayloads.ts, the one module a public build replaces with a
 * published-only version. Adding a chapter still means adding one line there;
 * `v081ReviewCoverage.test.ts` still catches a chapter authored into
 * invisibility.
 */
export const AUTHORED_CHAPTERS: Array<{
  officialChapterId: string;
  title: string;
  sections: () => AuthoredSection[];
}> = AUTHORED_PAYLOAD_CHAPTERS;

/** Every authored section in the product, across chapters. */
export function allAuthoredSections(): AuthoredSection[] {
  return AUTHORED_CHAPTERS.flatMap((c) => c.sections());
}

export function authoredSectionsForChapter(
  officialChapterId: string
): AuthoredSection[] {
  return (
    AUTHORED_CHAPTERS.find((c) => c.officialChapterId === officialChapterId)
      ?.sections() ?? []
  );
}

/**
 * Look a section up by id, anywhere.
 *
 * This is the function the packaging system needed and did not have.
 * The Fractions-scoped one of the same name still exists in
 * `fractionsChapter.ts` and is still correct for its own callers; this
 * one is the cross-chapter reading.
 */
export function anyAuthoredSectionById(
  officialSectionId: string
): AuthoredSection | null {
  return (
    allAuthoredSections().find(
      (s) => s.source.officialSectionId === officialSectionId
    ) ?? null
  );
}

export function chapterIdForSection(officialSectionId: string): string | null {
  return (
    anyAuthoredSectionById(officialSectionId)?.source.officialChapterId ?? null
  );
}

/**
 * v0.84.0-c12.17 checkpoint 125 — the Fractions chapter, read THROUGH the
 * registry. Admin and audit modules used to import fractionsChapter.ts
 * directly, which put the Fractions draft prose into the public bundle by a
 * route that bypassed the registry. They now read here, so a public build
 * (which replaces the payload registry) gives them published sections only.
 * Identical to fractionsChapterSections() wherever drafts are present.
 */
export function registryFractionsSections(): AuthoredSection[] {
  return authoredSectionsForChapter(FRACTIONS_CHAPTER_ID);
}

/** Fractions-scoped lookup through the registry (was fractionsChapter.authoredSectionById). */
export function registryFractionsSectionById(officialSectionId: string): AuthoredSection | null {
  return registryFractionsSections().find((s) => s.source.officialSectionId === officialSectionId) ?? null;
}
