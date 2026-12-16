// c12.24 (checkpoint 132): the lifecycle-aware reading of an authoring obligation, shared by earlier tests that pinned
// "all four obligations stay OPEN". An obligation is acceptable in exactly two states:
//   * OPEN_AUTHORING_OBLIGATION with nothing claimed; or
//   * II.2#05 only, SATISFIED_IN_DRAFT_AUTHORING by the checkpoint 132 DET-06 artifact — draft content, AI-inspected,
//     never human-reviewed and never published (class12-source/inspection/CLASS12_OBLIGATION_SATISFACTION_C132.json).
// Anything else — another obligation moving, another status, a bare unit id, a reviewed or published claim — fails.
type O = { requirementId: string; status: string; satisfiedBy: unknown };
export const DET06_ARTIFACT = 'ncert_lemh1_s4_6_consistency_lesson';
export function obligationStateOk(x: unknown): boolean {
  const o = x as O;
  if (o.status === 'OPEN_AUTHORING_OBLIGATION' && o.satisfiedBy === null) return true;
  const s = o.satisfiedBy as { artifactId?: string; unitId?: string; humanReviewed?: boolean; published?: boolean } | null;
  return o.requirementId === 'II.2#05' && o.status === 'SATISFIED_IN_DRAFT_AUTHORING' && !!s && s.artifactId === DET06_ARTIFACT
    && s.unitId === 'C12-DET-06' && s.humanReviewed === false && s.published === false;
}
export const stillOpen = (os: unknown[]) => (os as O[]).filter((o) => o.status === 'OPEN_AUTHORING_OBLIGATION');
