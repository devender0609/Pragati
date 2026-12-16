// c12.24 (checkpoint 132): the structured AI instructional review of the eight Chapter 4 artifacts (brief §31).
// AI review only — never human review. Every finding records evidence, consequence, severity, correction and the
// remaining limitation; `now` is a quotation that must be present in the artifact and `was` one that must be absent.
export type C1224Finding = {
  id: string; severity: 'MAJOR' | 'MINOR' | 'OBSERVATION'; foundBy: 'AI_REVIEW' | 'AUTHOR_SELF_CHECK_BEFORE_FIRST_GATE' | 'SCREENSHOT_INSPECTION';
  evidence: string; finding: string; mathematicalConsequence: string; instructionalConsequence: string;
  correction: { status: 'CORRECTED' | 'NO_CHANGE_NEEDED'; action: string; now?: string; was?: string };
  remainingLimitation: string;
};
export type C1224Review = {
  contentArtifactId: string; units: string[];
  rederived: string; criteria: Record<string, string>; findings: C1224Finding[];
};
export const C1224_CRITERIA = ['mathematicalAccuracy', 'workedExamplesRederived', 'checksAndFeedback', 'misconceptions', 'representations', 'sourceSafeguards', 'scopeBoundaries'] as const;
const ok = (x: string) => Object.fromEntries(C1224_CRITERIA.map((c) => [c, x])) as Record<string, string>;

export const AI_REVIEW_C1224: C1224Review[] = [
  { contentArtifactId: 'ncert_lemh1_s4_2_order_one_two_lesson', units: ['C12-DET-01'],
    rederived: 'all worked answers and checks by the independent BigInt oracle (C1224 Lessons B3)',
    criteria: ok('read in full; determinant bars versus modulus, square-only existence, negative/fractional/zero values all present and correct'), findings: [] },
  { contentArtifactId: 'ncert_lemh1_s4_2_3_order_three_lesson', units: ['C12-DET-02'],
    rederived: 'every expansion line and check by the oracle; the six lines of B agree (C1224 Lessons B3)',
    criteria: ok('read in full; alternating signs, any row or column, efficient choice; properties of determinants not taught'),
    findings: [{ id: 'AIR24-DET02-1', severity: 'MINOR', foundBy: 'AUTHOR_SELF_CHECK_BEFORE_FIRST_GATE',
      evidence: 'the first main example had zeros in column 3, which forced two of the three row-1 minors to be 0',
      finding: 'the "full" row-1 expansion showed only one nonzero term, so it did not demonstrate three genuine terms',
      mathematicalConsequence: 'none (the value was correct)', instructionalConsequence: 'the contrast between a full expansion and an efficient one was lost',
      correction: { status: 'CORRECTED', action: 'main example replaced by one whose row 1 has nonzero minors and whose row 3 has two zeros',
        now: 'Row 3 of A has two zeros', was: 'Column 3 of A has two zeros' },
      remainingLimitation: 'none' },
    { id: 'AIR24-DET02-2', severity: 'MINOR', foundBy: 'SCREENSHOT_INSPECTION',
      evidence: 'the 320 px screenshot of the expansion figure showed the caption text "(−1)^(i+j)"; the same flattened exponent appeared in prose of DET-02, DET-04 and DET-05',
      finding: 'a flattened exponent (a FLATTENED_EXPONENT notation hazard of the source scope) was shown as raw caret text, while the figure panels used real superscripts',
      mathematicalConsequence: 'none', instructionalConsequence: 'inconsistent notation; "^" is not the notation students write',
      correction: { status: 'CORRECTED', action: 'every student-facing (−1)^(…) became (−1)ⁱ⁺ʲ or (−1)²⁺³ with Unicode superscripts; C1224 Lessons B6 now refuses "^(" in Chapter 4 text',
        now: 'Attach the sign (−1)ⁱ⁺ʲ', was: '(−1)^(i+j)' },
      remainingLimitation: 'superscript i, j and + depend on font coverage; the glyph detector control covers the superscript glyphs used' }] },
  { contentArtifactId: 'ncert_lemh1_s4_3_triangle_area_lesson', units: ['C12-DET-03'],
    rederived: 'areas by the shoelace oracle; both signs for the unknown vertex; collinearity (C1224 Lessons B4)',
    criteria: ok('read in full; signed Δ versus nonnegative area, vertex order, collinearity, ±cases'),
    findings: [{ id: 'AIR24-DET03-1', severity: 'OBSERVATION', foundBy: 'AI_REVIEW',
      evidence: 'TriangleAreaFigure converts coordinates to floating point to place SVG points',
      finding: 'floating point is used for drawing positions only; Δ, the area and collinearity are computed exactly by triangleArea',
      mathematicalConsequence: 'none', instructionalConsequence: 'none',
      correction: { status: 'NO_CHANGE_NEEDED', action: 'documented in the renderer ("drawing only, never arithmetic")' },
      remainingLimitation: 'very large coordinates would be drawn approximately (no lesson uses them)' }] },
  { contentArtifactId: 'ncert_lemh1_s4_4_minors_cofactors_lesson', units: ['C12-DET-04'],
    rederived: 'every minor, cofactor, the cofactor matrix and the alien-row sum by the oracle (C1224 Lessons B5)',
    criteria: ok('read in full; submatrix, minor, cofactor distinguished; procedure recalled, not repeated; ERR-15 named as Pragati’s correction'), findings: [] },
  { contentArtifactId: 'ncert_lemh1_s4_5_adjoint_lesson', units: ['C12-DET-05'],
    rederived: 'adjoints of P, Q, the diagonal check and A(adj A) = |A| I by the oracle (C1224 Lessons S1)',
    criteria: ok('read in full; two steps named; cofactor matrix versus adjoint contrasted on a non-symmetric case; identity argued, not only illustrated'),
    findings: [{ id: 'AIR24-DET05A-1', severity: 'MINOR', foundBy: 'AI_REVIEW',
      evidence: 'explanation 3 said the cofactor matrix and the adjoint "differ wherever the cofactor matrix is not symmetric"',
      finding: '"wherever" reads as an entry-by-entry statement; the claim is about the two matrices as wholes',
      mathematicalConsequence: 'imprecise (diagonal entries always agree)', instructionalConsequence: 'could suggest that every entry differs',
      correction: { status: 'CORRECTED', action: 'reworded', now: 'The two are different matrices whenever the cofactor matrix is not symmetric.', was: 'They differ wherever the cofactor matrix is not symmetric' },
      remainingLimitation: 'none' }] },
  { contentArtifactId: 'ncert_lemh1_s4_5_inverse_lesson', units: ['C12-DET-05'],
    rederived: 'every inverse by adj/|A| in the oracle and both products (C1224 Lessons S1)',
    criteria: ok('read in full; singular versus non-singular, iff argued from A(adj A) = |A|I and |AB| = |A||B| (stated without proof, as NCERT does), two-sided checks, representation limit separated from non-invertibility'),
    findings: [{ id: 'AIR24-DET05B-1', severity: 'MAJOR', foundBy: 'SCREENSHOT_INSPECTION',
      evidence: 'the 320 px screenshot showed the inverse figures labelled "P = [2/5 −1/5; −3/5 4/5]" and "Q = [1/15 …]": the figure name (one capital letter) was the original matrix’s',
      finding: 'the figure displayed a false equation, P = P⁻¹, beside the correct caption',
      mathematicalConsequence: 'a false statement on screen (P ≠ P⁻¹ here)', instructionalConsequence: 'could teach that a matrix equals its inverse or confuse the two',
      correction: { status: 'CORRECTED', action: 'the figures are named N and R and captioned N = P⁻¹ and R = Q⁻¹; C1224 Lessons B8 checks that no matrix figure reuses the name of a different matrix in the same lesson',
        now: 'N = P⁻¹ = (1/5) adj P' }, // the defect was the figure label, not prose: B8 is its regression test
      remainingLimitation: 'figure names are limited to one capital letter by the matrix_array contract, so an inverse is shown under a new letter with its identity in the caption' }] },
  { contentArtifactId: 'ncert_lemh1_s4_6_consistency_lesson', units: ['C12-DET-06'],
    rederived: 'every classification against the rank oracle; every contradiction and free direction checked (C1224 Lessons S2)',
    criteria: ok('read in full; three outcomes; |A| ≠ 0; (adj A)B ≠ O; inconclusive case decided by elimination; both mandatory counterexamples student-facing'),
    findings: [{ id: 'AIR24-DET06-1', severity: 'MINOR', foundBy: 'AI_REVIEW',
      evidence: 'check det06.i4 was generated from an all-zero coefficient matrix and displayed as "Classify 0 = 0, 0 = 5."',
      finding: 'the prompt showed no unknowns, so it did not read as a system in x and y',
      mathematicalConsequence: 'none', instructionalConsequence: 'a student could not tell what was being classified',
      correction: { status: 'CORRECTED', action: 'the prompt now writes the equations with their unknowns and names A = O and B', now: 'Classify the system 0x + 0y = 0, 0x + 0y = 5', was: 'Classify 0 = 0, 0 = 5' },
      remainingLimitation: 'none' }] },
  { contentArtifactId: 'ncert_lemh1_s4_6_1_inverse_method_lesson', units: ['C12-DET-07'],
    rederived: 'every solution by Cramer’s rule in the oracle and by substitution (C1224 Lessons S3)',
    criteria: ok('read in full; X = A⁻¹B with A⁻¹ on the left; |A| ≠ 0 first; variable order and missing unknowns; exact fractions; ERR-16/ERR-17 named as Pragati’s corrections; elimination not used as the solving method'),
    findings: [{ id: 'AIR24-DET07-1', severity: 'OBSERVATION', foundBy: 'AI_REVIEW',
      evidence: 'the next-step line said "The next chapter of the course begins Continuity and Differentiability."',
      finding: 'Chapter 5 is not authorized or authored; the line implied an available next lesson',
      mathematicalConsequence: 'none', instructionalConsequence: 'a misleading promise of content',
      correction: { status: 'CORRECTED', action: 'reworded to describe the textbook order only', now: 'In the textbook, Chapter 5 (Continuity and Differentiability) comes next.', was: 'The next chapter of the course begins' },
      remainingLimitation: 'none' }] },
];
