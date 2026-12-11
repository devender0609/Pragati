// ===========================================================================
// v0.84.0-c12.17 checkpoint 125 — LABEL PLACEMENT FOR SMALL SVG FIGURES.
//
// The c12.16 position-vector figure put every point label at a fixed offset
// (+6, −6), so "C(−3, 0, 4)" ran across the z-axis and "O(0, 0, 0)" sat on
// the dashed y-axis. This chooses, for each label, the candidate position
// around its anchor that crosses the fewest drawn segments, overlaps no
// earlier label and stays inside the view box. It moves INK only: the anchor
// (the projected point) and every number in the label are untouched.
//
// Text width is estimated (0.6 × font size per character, a deliberate
// over-estimate for the UI font), because SVG text cannot be measured before
// it is rendered. The browser walk measures the real boxes afterwards.
// ===========================================================================

export type Seg = { x1: number; y1: number; x2: number; y2: number };
export type Box = { x: number; y: number; w: number; h: number };
export type LabelRequest = { id: string; text: string; ax: number; ay: number; fontSize: number };
export type PlacedLabel = LabelRequest & { x: number; y: number; anchor: 'start' | 'end' | 'middle'; box: Box; crossings: number };

export const estimateWidth = (text: string, fontSize: number) => [...text].length * fontSize * 0.6;

/** Segment–rectangle intersection (Liang–Barsky clip, with a small margin). */
export function segmentHitsBox(s: Seg, b: Box, margin = 1.5): boolean {
  const x0 = b.x - margin; const y0 = b.y - margin; const x1 = b.x + b.w + margin; const y1 = b.y + b.h + margin;
  let t0 = 0; let t1 = 1;
  const dx = s.x2 - s.x1; const dy = s.y2 - s.y1;
  const clip = (p: number, q: number) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, s.x1 - x0) && clip(dx, x1 - s.x1) && clip(-dy, s.y1 - y0) && clip(dy, y1 - s.y1) && t0 <= t1;
}

export const boxesOverlap = (a: Box, b: Box, margin = 1) =>
  a.x < b.x + b.w + margin && b.x < a.x + a.w + margin && a.y < b.y + b.h + margin && b.y < a.y + a.h + margin;

/** Candidate offsets around the anchor, nearest first: right-above, left-above, right-below, left-below, above, below, then farther. */
const CANDIDATES: Array<{ dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }> = [];
for (const r of [7, 13, 20]) {
  CANDIDATES.push(
    { dx: r, dy: -r, anchor: 'start' }, { dx: -r, dy: -r, anchor: 'end' },
    { dx: r, dy: r + 9, anchor: 'start' }, { dx: -r, dy: r + 9, anchor: 'end' },
    { dx: 0, dy: -r - 2, anchor: 'middle' }, { dx: 0, dy: r + 11, anchor: 'middle' },
    { dx: r + 2, dy: 4, anchor: 'start' }, { dx: -r - 2, dy: 4, anchor: 'end' },
  );
}

function boxFor(text: string, fontSize: number, x: number, y: number, anchor: 'start' | 'end' | 'middle'): Box {
  const w = estimateWidth(text, fontSize);
  const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  // Height covers the full em box (ascent + descent) as Firefox reports it,
  // not just the ink: a label must clear lines in every engine.
  return { x: left, y: y - fontSize * 1.0, w, h: fontSize * 1.35 };
}

/**
 * Place labels in order. Score: segment crossings ×10, overlap with an
 * earlier label ×20, leaving the view box ×50, then distance. Deterministic.
 */
export function placeLabels(requests: LabelRequest[], segments: Seg[], view: Box, avoid: Box[] = []): PlacedLabel[] {
  const placed: PlacedLabel[] = [];
  for (const req of requests) {
    let best: PlacedLabel | null = null;
    let bestScore = Infinity;
    CANDIDATES.forEach((c, k) => {
      const x = req.ax + c.dx; const y = req.ay + c.dy;
      const box = boxFor(req.text, req.fontSize, x, y, c.anchor);
      const crossings = segments.filter((s) => segmentHitsBox(s, box, 2.5)).length;
      const overlaps = [...placed.map((p) => p.box), ...avoid].filter((b) => boxesOverlap(b, box)).length;
      const outside = box.x < view.x || box.y < view.y || box.x + box.w > view.x + view.w || box.y + box.h > view.y + view.h ? 1 : 0;
      const score = crossings * 10 + overlaps * 20 + outside * 50 + k * 0.01;
      if (score < bestScore) { bestScore = score; best = { ...req, x, y, anchor: c.anchor, box, crossings }; }
    });
    placed.push(best!);
  }
  return placed;
}
