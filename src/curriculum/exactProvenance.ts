// ===========================================================================
// v0.84.0-c12.22 checkpoint 130 — APPROXIMATE PROVENANCE, SHARED.
//
// c12.21 recorded, in a WeakSet private to coordinateGeometry.ts, every
// rational its approximate (floating-point, figure-projection) path produced.
// Such a value can have two safe-integer parts — 2.6 is stored as
// 5854679515581645/2251799813685248 — so the shape of a value is NOT proof
// that it is exact. Checkpoint 130 needs the same record at a second boundary
// (exact matrix entries), so the record moved here, unchanged, and both
// modules consult it.
//
// WHAT THIS ENFORCES. A value produced by coordinateGeometry's approximate
// path (or computed from one there) is refused as a matrix entry.
//
// WHAT IT DOES NOT ENFORCE — stated, not hidden. The record belongs to the
// object. A consumer that copies the fields into a fresh object
// ({ num: r.num, den: r.den }) or serializes and parses the value loses it,
// and the copy is indistinguishable from an exact rational. No universal
// enforcement is claimed. Exactness of authored content rests on authoring
// exact values through the controlled constructors (integers, exact(n, d),
// exactFromDecimalString), which this checkpoint's tests exercise.
// ===========================================================================

const APPROXIMATE = new WeakSet<object>();

/** Record that a value came from an approximate (floating-point) computation. */
export function markApproximate<T extends object>(v: T): T {
  APPROXIMATE.add(v);
  return v;
}

/** True when THIS object was recorded as approximate. A field-copy is not. */
export const isMarkedApproximate = (v: unknown): boolean =>
  typeof v === 'object' && v !== null && APPROXIMATE.has(v);
