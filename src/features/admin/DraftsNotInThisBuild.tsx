import { AUTHORED_PAYLOAD_SCOPE } from '../../curriculum/authoredSectionPayloads';

// v0.84.0-c12.17 checkpoint 125 — what an admin/review surface shows in a
// PUBLIC build, which does not contain unpublished lesson payloads
// (tools/build/authoredDraftExclusion.mjs). Draft review tooling needs a
// preview build (VITE_ENABLE_AUTHORED_LEARN_PREVIEW=true); this says so
// instead of rendering an empty or misleading surface.
export function DraftsNotInThisBuild({ what, onBack }: { what: string; onBack?: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6" data-drafts-not-in-build>
      {onBack && (
        <button type="button" onClick={onBack} className="min-h-11 text-sm font-medium text-slate-700">
          ← Back
        </button>
      )}
      <div className="mt-2 rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm text-slate-800">
        <p className="font-semibold">{what} is not available in this build.</p>
        <p className="mt-1">
          This is a public build. Unpublished lesson drafts are excluded from public builds, so draft
          content cannot be previewed or reviewed here. Use an internal preview build for draft review.
        </p>
      </div>
    </div>
  );
}

/**
 * Admin & Research banner: renders nothing when drafts are in the build
 * (dev, tests, preview builds); in a public build, states that authoring and
 * review figures exclude the withheld drafts.
 */
export function AuthoredBuildScopeNotice() {
  if (AUTHORED_PAYLOAD_SCOPE.draftsIncluded) return null;
  return (
    <div className="rounded-xl2 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" data-authored-build-scope="public">
      <p className="font-semibold">Public build: unpublished lesson drafts are not included.</p>
      <p className="mt-1">
        {AUTHORED_PAYLOAD_SCOPE.withheldDraftSections} draft lesson sections were excluded when this build was made. Authoring
        coverage, review packages and draft previews on this page therefore show published lessons only. Use an internal
        preview build to review drafts.
      </p>
    </div>
  );
}
