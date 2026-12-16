// ===========================================================================
// v0.84.0-c12.24 checkpoint 132 — CLASS 12 DETERMINANTS (C12-DET-01 to C12-DET-07).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION (C12-Q16). Built like the earlier batches
// (pilotLesson):
//   * every determinant, minor, cofactor, adjoint, inverse, area, classification and solution in a lesson is
//     COMPUTED by determinant.ts (exact, private BigInt arithmetic; refused, never rounded, if a displayed value
//     cannot be stored) — prose quotes the model, it never types a result;
//   * prose, examples and checks are original; NCERT is cited by section and folio and no textbook example is
//     reproduced; the removed "properties of determinants" curriculum is not taught (ERR-03, ERR-18);
//   * the definitions and theorems are stated for real matrices; the examples use exact rationals — that is a
//     limit of the computation here, not of determinant theory;
//   * status is `authored_draft`. Nothing is reviewed by a human or published.
// Stage B: DET-01 (order 1 and 2), DET-02 (order 3 by expansion), DET-03 (area, collinearity), DET-04 (minors and
// cofactors). Stage C: DET-05 (adjoint, singularity, inverse), DET-06 (consistency), DET-07 (X = A⁻¹B).
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import { INSPECTED, PART_I, type AppliedSafeguard, type GranularityDecision, type PL, pilotLesson } from './class12PilotSections';
import { type Matrix, bracketForm, formatEntry, formatOrder, identityMatrix, matrix, matrixArray, multiply, q, transpose } from './matrix';
import {
  adjugate, classifySystem, cofactor, cofactorMatrix, determinant, determinantFacts, expansion, inverse, minor, solveByInverse,
  submatrixDeleting, triangleArea, tryInverse, type ExpansionLine, type Point,
} from './determinant';
import { determinantExpansion, equationOf, matrixEquation, triangleAreaFigure } from './determinantFigures';
import { type Rational, rMul, rSumOfProducts } from './exactRational';

export const CH04 = 'ncert_lemh1_ch04';
const TITLES: Record<string, string> = {
  '4.2': 'Determinant', '4.3': 'Area of a Triangle', '4.4': 'Minors and Cofactors', '4.5': 'Adjoint and Inverse of a Matrix',
  '4.6': 'Applications of Determinants and Matrices',
};
/** NCERT Class XII Part I, lemh104.pdf: folio = PDF page + 75. */
export const detSource = (sub: string, folio: number, label: string, ref: string): AuthoredSection['source'] => {
  const parent = sub.split('.').slice(0, 2).join('.');
  return {
    officialChapterId: CH04, officialSectionId: `ncert_lemh1_s${parent.replace('.', '_')}`,
    ...(sub !== parent ? { officialSubsectionNumber: sub } : {}),
    sectionNumber: parent, exactTitle: TITLES[parent], startPage: folio, textbook: PART_I, inspectionDate: INSPECTED,
    sourceLabel: label, sourceReference: `${ref}; class12-source/inspection/readings/ch04.json`,
  };
};

export const fmt = formatEntry;
export const br = (A: Matrix) => bracketForm(A);
/** "|3 2; 4 5|": determinant bars, never matrix brackets. */
export const bars = (A: Matrix) => `|${bracketForm(A).slice(1, -1)}|`;
export const ord = (A: Matrix) => formatOrder({ rows: A.rows, cols: A.cols });
/** A signed term written for addition: "+ 3", "− 4". */
const signed = (r: Rational, first = false) => (r.num < 0 ? (first ? `−${fmt(r).replace('−', '')}` : `− ${fmt(r).replace('−', '')}`) : first ? fmt(r) : `+ ${fmt(r)}`);
const paren = (r: Rational) => (r.num < 0 || r.den !== 1 ? `(${fmt(r)})` : fmt(r));
/**
 * "2 · 5 − 3 · 4 = 10 − 12 = −2". c12.25 (checkpoint 133): the two diagonal products are now SHOWN (the c12.24 text
 * jumped from the factors to |A| although this comment promised the products). Each displayed product is computed
 * with the shared exact rMul, which throws OUT_OF_SAFE_RANGE rather than round: a representable |A| does not make the
 * displayed products representable (|M M−1; M+1 M| = 1 with M = 2⁵² has products M² and M² − 1), so such an example
 * is refused at build time, never shown with rounded arithmetic.
 */
export function cross(A: Matrix): string {
  const [[a, b], [c, d]] = A.entries;
  const p1 = rMul(a, d), p2 = rMul(b, c);
  return `${paren(a)} · ${paren(d)} − ${paren(b)} · ${paren(c)} = ${fmt(p1)} − ${paren(p2)} = ${fmt(determinant(A))}`;
}
/** "a₁₁A₁₁ + a₁₂A₁₂ + a₁₃A₁₃ = 2 · (−5) + … = −52", read from expansion(). */
export function expandOut(A: Matrix, along: ExpansionLine): string {
  const e = expansion(A, along);
  const terms = e.terms.map((t) => `${paren(t.entry)} · ${paren(t.cofactor)}`).join(' + ');
  const vals = e.terms.map((t, k) => signed(t.term, k === 0)).join(' ');
  return `${terms} = ${vals} = ${fmt(e.value)}`;
}
/**
 * c12.25 (checkpoint 133): the same expansion written with MINORS and explicit signs, for DET-02 and DET-03, which come
 * before cofactors are named: "2 · 20 − (−1) · 5 + 3 · 0 = 40 + 5 + 0 = 45". The c12.24 text wrote entry · cofactor
 * there ("(−1) · (−5)"), so a student who had just computed the minor 5 met a −5 that the lesson had not yet named.
 */
export function expandMinors(A: Matrix, along: ExpansionLine): string {
  const e = expansion(A, along);
  const terms = e.terms.map((t, k) => `${t.sign === 1 ? (k === 0 ? '' : '+ ') : k === 0 ? '−' : '− '}${paren(t.entry)} · ${paren(t.minor)}`).join(' ');
  const vals = e.terms.map((t, k) => signed(t.term, k === 0)).join(' ');
  return `${terms} = ${vals} = ${fmt(e.value)}`;
}
/** Each minor written out: "M₁₂ = |−1 0; 4 0| = 0". */
/** Unicode superscript digits for (−1)²⁺³ (no flattened ^ in student text). */
const sup = (n: number) => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('');
const sub = (n: number) => String(n).split('').map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]).join('');
export const minorOut = (A: Matrix, i: number, j: number) => `M${sub(i)}${sub(j)} = ${bars(submatrixDeleting(A, i, j))} = ${fmt(minor(A, i, j))}`;
export const cofOut = (A: Matrix, i: number, j: number) => `A${sub(i)}${sub(j)} = (−1)${sup(i)}⁺${sup(j)} · ${paren(minor(A, i, j))} = ${fmt(cofactor(A, i, j))}`;

// ===========================================================================
// STAGE B — C12-DET-01: determinants of order 1 and 2 (NCERT §4.1–§4.2.2)
// ===========================================================================
export const DET01_ID = 'ncert_lemh1_s4_2_order_one_two_lesson';
export const DET01_ONE = matrix([[-7]]);
export const DET01_A = matrix([[3, 2], [4, 5]]);
export const DET01_N = matrix([[1, 3], [2, 4]]);
export const DET01_F = matrix([[q(1, 2), 3], [q(1, 3), 4]]);
export const DET01_S = matrix([[2, 4], [3, 6]]);
export const DET01_RECT = matrix([[1, 2, 3], [4, 5, 6]]);
/** Whether a determinant exists is decided by the model's refusal for a non-square matrix. */
export const DET01_RECT_REFUSED = (() => { try { determinant(DET01_RECT); return 'NOT_REFUSED'; } catch (e) { return (e as { code?: string }).code ?? 'UNCODED'; } })();

export const DET01_FIG = determinantExpansion('det01_fig_cross', 'A', DET01_A, {
  mode: 'cross',
  caption: 'For an order-2 determinant, multiply down the main diagonal, multiply down the other diagonal, and subtract the second product from the first.',
  altText: `The determinant of A, a matrix of order ${ord(DET01_A)}, written between vertical bars. The main diagonal entries ${fmt(DET01_A.entries[0][0])} and ${fmt(DET01_A.entries[1][1])} are shaded one colour and the other diagonal ${fmt(DET01_A.entries[0][1])} and ${fmt(DET01_A.entries[1][0])} another: |A| = ${cross(DET01_A)}.`,
});
export const DET01_FIG_NEG = determinantExpansion('det01_fig_negative', 'N', DET01_N, {
  mode: 'cross',
  caption: 'A determinant can be negative. The vertical bars are NOT absolute-value signs: nothing makes the answer positive.',
  altText: `The determinant of N, of order ${ord(DET01_N)}: |N| = ${cross(DET01_N)}, a negative number.`,
});

const det01 = pilotLesson({
  id: DET01_ID,
  source: detSource('4.2.2', 76, '§4.1 Introduction, §4.2 Determinant, §4.2.1 order 1 and §4.2.2 order 2 (with the cross-product layout L-4.CROSS)',
    'lemh104 pp1–2 (folios 76–77): §4.1 (a system written as a matrix equation), §4.2 (the determinant as a number attached to a square matrix; notation |A|, det A, Δ; the Remarks that |A| is not a modulus and that only square matrices have determinants), §4.2.1, §4.2.2 and Examples 1–2'),
  units: ['C12-DET-01'],
  prereq: ['ncert_lemh1_s3_2_matrix_order_lesson', 'ncert_lemh1_s3_3_types_lesson'],
  assume: ['A square matrix and its order', 'Multiplying and subtracting fractions and negative numbers'],
  notIntroduce: [['Determinants of order 3', 'C12-DET-02 (§4.2.3)'], ['Minors and cofactors', 'C12-DET-04 (§4.4)'], ['Properties of determinants (no longer in the syllabus)', 'not taught']],
  goal: 'You will attach to every square matrix of order 1 or 2 a single number, its determinant, and compute it exactly — including when it is negative, fractional or zero.',
  checks: ['Which of a 2 × 2 and a 2 × 3 matrix is square?', 'Work out 3 · 5 − 2 · 4.'],
  ifNot: 'Revisit square matrices first: a determinant is defined only for them.',
  vocab: [
    ['determinant', 'A single number attached to a square matrix A, written |A|, det A or Δ. It is a number, not an array.'],
    ['|A| (determinant bars)', 'Vertical bars around the entries of a square matrix mean "the determinant of". They do not mean absolute value: a determinant may be negative.'],
    ['order of a determinant', 'The order of the square matrix it belongs to: a 2 × 2 matrix has a determinant of order 2.'],
  ],
  expl: [
    'A matrix is an array of numbers. A determinant is something different: it is ONE number calculated from a square array. Every square matrix A, with real entries, has exactly one determinant, written |A|, det A or Δ. Writing the entries between vertical bars instead of square brackets is how the page says "this is a number, the determinant", not "this is the matrix".',
    `Only square matrices have determinants. A ${ord(DET01_RECT)} matrix such as ${br(DET01_RECT)} has no determinant at all — not zero, not undefined because of its entries, simply not defined for that shape (the model refuses it: ${DET01_RECT_REFUSED}).`,
    `Order 1. The determinant of the 1 × 1 matrix [a] is the number a itself. So |${fmt(DET01_ONE.entries[0][0])}| here means the determinant of [${fmt(DET01_ONE.entries[0][0])}], which is ${fmt(determinant(DET01_ONE))} — the bars have not turned it into 7. This is the clearest case where determinant bars and absolute-value bars disagree.`,
    `Order 2. For A = [a b; c d], |A| = ad − bc: the product down the main diagonal minus the product down the other diagonal. For A = ${br(DET01_A)}, |A| = ${cross(DET01_A)}.`,
    `The result can be negative, fractional or zero. ${bars(DET01_N)} = ${cross(DET01_N)}. ${bars(DET01_F)} = ${cross(DET01_F)}. And ${bars(DET01_S)} = ${cross(DET01_S)} even though no entry is zero: a zero determinant does not mean a zero matrix.`,
    'Why should one number be worth attaching to a matrix? For the system a₁x + b₁y = c₁, a₂x + b₂y = c₂, the number a₁b₂ − a₂b₁ — the determinant of the coefficient matrix — decides whether the system has exactly one solution. Later lessons use it for areas, for inverses and for systems of equations.',
  ],
  rep: ['The order-2 determinant with its two diagonal products marked (the cross layout L-4.CROSS, optional support in the source)'],
  representationFamilies: ['determinant:expansion' as never],
  visuals: [DET01_FIG, DET01_FIG_NEG] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det01.we1', prompt: `Find |A| for A = ${br(DET01_A)}.`, visualRef: 'det01_fig_cross',
      steps: [[`A is ${ord(DET01_A)}, so it has a determinant of order 2.`, 'Check the matrix is square first.'],
        [`Main diagonal: ${fmt(DET01_A.entries[0][0])} · ${fmt(DET01_A.entries[1][1])}; other diagonal: ${fmt(DET01_A.entries[0][1])} · ${fmt(DET01_A.entries[1][0])}.`, 'ad first, then bc.'],
        [`|A| = ${cross(DET01_A)}.`, 'Subtract the second product from the first.']],
      answer: `|A| = ${fmt(determinant(DET01_A))}.` },
    { id: 'det01.we2', prompt: `Evaluate ${bars(DET01_N)} and ${bars(DET01_ONE)}.`, visualRef: 'det01_fig_negative',
      steps: [[`${bars(DET01_N)} = ${cross(DET01_N)}.`, 'Keep the sign: the bars are not absolute value.'],
        [`${bars(DET01_ONE)} is the determinant of the 1 × 1 matrix [${fmt(DET01_ONE.entries[0][0])}], which is ${fmt(determinant(DET01_ONE))}.`, 'For order 1 the determinant is the entry itself.']],
      answer: `${fmt(determinant(DET01_N))} and ${fmt(determinant(DET01_ONE))}.` },
    { id: 'det01.we3', prompt: `Evaluate ${bars(DET01_F)}.`,
      steps: [[`Main diagonal: ${paren(DET01_F.entries[0][0])} · ${fmt(DET01_F.entries[1][1])}; other diagonal: ${fmt(DET01_F.entries[0][1])} · ${paren(DET01_F.entries[1][0])}.`, 'Multiply the fractions exactly.'],
        [`${cross(DET01_F)}.`, 'A determinant of a matrix with fractional entries may be any rational number.']],
      answer: `${fmt(determinant(DET01_F))}.` },
    { id: 'det01.we4', prompt: `Which of ${br(DET01_S)} and ${br(DET01_RECT)} have determinants, and what are they?`,
      steps: [[`${br(DET01_S)} is square: its determinant is ${cross(DET01_S)}.`, 'A zero determinant is still a determinant.'],
        [`${br(DET01_RECT)} is ${ord(DET01_RECT)}: it is not square, so it has no determinant.`, 'Shape decides existence.']],
      answer: `The first has determinant ${fmt(determinant(DET01_S))}; the ${ord(DET01_RECT)} matrix has none.` },
  ],
  g: [
    { id: 'det01.g1', prompt: 'Evaluate |[5]|, the determinant of the 1 × 1 matrix [5].', hint: 'An order-1 determinant is its only entry.', answer: `${fmt(determinant(matrix([[5]])))}.`, why: 'det [a] = a.' },
    { id: 'det01.g2', prompt: `Evaluate ${bars(matrix([[4, 1], [2, 3]]))}.`, hint: 'Main-diagonal product first, then subtract the other one.', answer: `${fmt(determinant(matrix([[4, 1], [2, 3]])))}.`, why: `${cross(matrix([[4, 1], [2, 3]]))}.` },
    { id: 'det01.g3', prompt: `Evaluate ${bars(matrix([[-2, 5], [1, -3]]))}.`, hint: 'Two negatives multiply to a positive; watch the subtraction.', answer: `${fmt(determinant(matrix([[-2, 5], [1, -3]])))}.`, why: `${cross(matrix([[-2, 5], [1, -3]]))}.` },
  ],
  i: [
    { id: 'det01.i1', prompt: `Evaluate ${bars(matrix([[3, -1], [6, -2]]))}. Is the matrix the zero matrix?`, answer: `${fmt(determinant(matrix([[3, -1], [6, -2]])))}; no.`, why: `${cross(matrix([[3, -1], [6, -2]]))}. The second row is twice the first; the determinant is zero although every entry is nonzero.` },
    { id: 'det01.i2', prompt: 'Does a 3 × 2 matrix have a determinant?', answer: 'No.', why: 'Determinants are defined only for square matrices; a 3 × 2 matrix is not square.' },
    { id: 'det01.i3', prompt: `Evaluate ${bars(matrix([[q(2, 3), 1], [q(1, 2), 3]]))}.`, answer: `${fmt(determinant(matrix([[q(2, 3), 1], [q(1, 2), 3]])))}.`, why: `${cross(matrix([[q(2, 3), 1], [q(1, 2), 3]]))}.` },
    { id: 'det01.i4', prompt: 'A student writes |−4| = 4 for the determinant of the 1 × 1 matrix [−4]. Correct the student.', answer: `${fmt(determinant(matrix([[-4]])))}.`, why: 'Here the bars mean determinant, and the determinant of [a] is a; the absolute value of −4 would be a different question.' },
  ],
  td: [
    { id: 'det01.td1', prompt: 'Why can a determinant be negative when the same bars mean absolute value elsewhere?',
      reasoning: 'The bars are a notation that has two different meanings, and the object inside decides which. Around a single real number they mean absolute value. Around a square array of entries they mean the determinant, which is ad − bc for order 2 — a difference of two products, which is negative whenever bc > ad. The order-1 case is the trap: |−4| as a determinant is −4, so the context (a matrix or a number) must be stated.' },
  ],
  summary: 'A determinant is one number attached to a square matrix. det [a] = a; for order 2, |a b; c d| = ad − bc. A determinant may be negative, fractional or zero, and determinant bars are not absolute-value bars. A non-square matrix has no determinant.',
  next: 'Next: determinants of order 3, found by expanding along a row or a column.',
  t: ['Evaluate order-1 and order-2 determinants and explain why only square matrices have them.', ['Square matrices and order (MAT-01, MAT-02)'], ['"main diagonal minus the other diagonal"', '"bars on an array: a number, not a modulus"'],
    ['Start with |−7| for the matrix [−7] to separate determinant bars from absolute value at once.', 'Ask for the order of the matrix before any arithmetic.', 'The removed "properties of determinants" section is not taught; the chapter introduction still previews it (ERR-03), so do not use that preview as a lesson plan.'],
    ['Ask whether a 2 × 3 matrix has a determinant before computing anything.'], ['Shade the two diagonals in two colours before multiplying.'],
    ['Find a 2 × 2 matrix with no zero entries and determinant 0.']],
  objectives: [
    { unitId: 'C12-DET-01', objective: 'Explain that only square matrices have determinants and distinguish determinant bars from absolute value', requirements: ['II.2#01.a'], explanationIdx: [0, 1, 2], workedExampleIds: ['det01.we4'], checkIds: ['det01.i2', 'det01.i4'] },
    { unitId: 'C12-DET-01', objective: 'Evaluate determinants of order 1 and 2 exactly, including negative, fractional and zero values', requirements: ['II.2#01.c'], explanationIdx: [3, 4, 5], workedExampleIds: ['det01.we1', 'det01.we2', 'det01.we3'], checkIds: ['det01.g1', 'det01.g2', 'det01.g3', 'det01.i1', 'det01.i3'] },
  ],
  mistakes: [
    { id: 'det01.m1', misconception: 'Reading |A| as the absolute value, so a determinant is never negative.', feedback: 'Around a square array the bars mean "determinant". |1 3; 2 4| = 4 − 6 = −2.' },
    { id: 'det01.m2', misconception: 'Treating the determinant as a matrix.', feedback: 'A matrix is an array; its determinant is one number calculated from it.' },
    { id: 'det01.m3', misconception: 'Computing bc − ad, or ab − cd.', feedback: 'Main diagonal (top-left to bottom-right) first: ad − bc.' },
    { id: 'det01.m4', misconception: 'Assuming a zero determinant means a zero matrix, or giving a determinant to a non-square matrix.', feedback: 'A nonzero matrix can have determinant 0; a non-square matrix has no determinant at all.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE B — C12-DET-02: determinants of order 3 by expansion (NCERT §4.2.3)
// ===========================================================================
export const DET02_ID = 'ncert_lemh1_s4_2_3_order_three_lesson';
export const DET02_A = matrix([[2, -1, 3], [1, 4, -2], [0, 0, 5]]);
export const DET02_B = matrix([[2, -1, 3], [0, 4, -2], [1, 5, 1]]);
export const DET02_F = matrix([[q(1, 2), 0, 1], [3, q(2, 3), 0], [-1, 2, 4]]);
export const DET02_S = matrix([[1, 2, 3], [2, 4, 6], [5, -1, 0]]);
export const DET02_SIGNS = matrix([[1, -1, 1], [-1, 1, -1], [1, -1, 1]]);
export const DET02_LINES = (['row', 'column'] as const).flatMap((kind) => [1, 2, 3].map((index) => ({ kind, index, value: expansion(DET02_B, { kind, index }).value })));

export const DET02_FIG_R1 = determinantExpansion('det02_fig_row1', 'A', DET02_A, {
  mode: 'expansion', along: { kind: 'row', index: 1 },
  caption: 'Expanding along row 1: for each entry, cross out its row and column; what survives is a 2 × 2 determinant (its minor). Attach the sign (−1)ⁱ⁺ʲ, multiply, and add the three terms.',
  altText: `Three panels for |A|, A of order ${ord(DET02_A)}, expanded along row 1. ${expansion(DET02_A, { kind: 'row', index: 1 }).terms.map((t) => `Entry (${t.at[0]}, ${t.at[1]}) = ${fmt(t.entry)}: its row and column are crossed out, the minor is ${bars(t.submatrix)} = ${fmt(t.minor)}, the sign is ${t.sign === 1 ? '+' : '−'}, the term is ${fmt(t.term)}.`).join(' ')} Sum: |A| = ${fmt(determinant(DET02_A))}.`,
});
export const DET02_FIG_R3 = determinantExpansion('det02_fig_row3', 'A', DET02_A, {
  mode: 'expansion', along: { kind: 'row', index: 3 },
  caption: 'The same determinant along row 3, which has two zeros: two of the three terms vanish, and the answer is the same.',
  altText: `Three panels for |A|, of order ${ord(DET02_A)}, expanded along row 3. ${expansion(DET02_A, { kind: 'row', index: 3 }).terms.map((t) => `Entry (${t.at[0]}, ${t.at[1]}) = ${fmt(t.entry)}, minor ${fmt(t.minor)}, sign ${t.sign === 1 ? '+' : '−'}, term ${fmt(t.term)}.`).join(' ')} Sum: |A| = ${fmt(determinant(DET02_A))}.`,
});
export const DET02_FIG_SIGNS = matrixArray('det02_fig_signs', 'S', DET02_SIGNS, {
  labelRowsAndColumns: true,
  caption: 'S, the sign (−1)ⁱ⁺ʲ of each position: +1 where i + j is even, −1 where it is odd — a chessboard pattern starting with + in the top-left corner.',
  altText: `The sign pattern S of order ${ord(DET02_SIGNS)}: row 1 is +1, −1, +1; row 2 is −1, +1, −1; row 3 is +1, −1, +1.`,
});

const det02 = pilotLesson({
  id: DET02_ID,
  source: detSource('4.2.3', 77, '§4.2.3 Determinant of a matrix of order 3 × 3: expansion along a row or a column, the sign (−1)ⁱ⁺ʲ, and the Remarks on choosing a row or column with zeros',
    'lemh104 pp2–6 (folios 77–81): expansion along R1, R2 and C1 shown equal; the Remarks; Examples 3–5. Exercise headings on folio 100 carry stale references (ERR-18); properties of determinants are not in this edition'),
  units: ['C12-DET-02'],
  prereq: [DET01_ID],
  assume: ['Order-2 determinants ad − bc', 'Signed arithmetic with fractions'],
  notIntroduce: [['The names minor and cofactor as objects in their own right', 'C12-DET-04 (§4.4)'], ['Determinants of order 4 or more', 'beyond CBSE (up to 3 × 3)'], ['Properties of determinants', 'not in the syllabus']],
  goal: 'You will evaluate any determinant of order 3 by expanding along a row or a column, with the correct alternating signs, and choose the line that makes the work shortest.',
  checks: [`Evaluate ${bars(matrix([[3, 0], [1, 2]]))}.`, 'Is (−1)⁴ equal to +1 or −1?'],
  ifNot: 'Revisit order-2 determinants: an order-3 expansion is three order-2 determinants.',
  vocab: [
    ['expansion along a row (or column)', 'Writing a 3 × 3 determinant as the sum, over the three entries of that row (or column), of entry × sign × the 2 × 2 determinant left when that entry’s row and column are deleted.'],
    ['sign of position (i, j)', '(−1)ⁱ⁺ʲ: +1 when i + j is even, −1 when it is odd.'],
  ],
  expl: [
    'For a determinant of order 3 there is no single "diagonal rule" that this course uses. Instead it is reduced to 2 × 2 determinants. Choose one row. For each of its three entries aᵢⱼ: delete row i and column j; four entries survive, forming a 2 × 2 determinant; multiply it by aᵢⱼ and by the sign (−1)ⁱ⁺ʲ. Add the three results.',
    `The signs follow a chessboard pattern: position (i, j) carries + when i + j is even and − when it is odd, so a row alternates + − + or − + −. The pattern is shown as the matrix S = ${br(DET02_SIGNS)}.`,
    `Example: A = ${br(DET02_A)}. Along row 1: |A| = ${expandMinors(DET02_A, { kind: 'row', index: 1 })}.`,
    `Any row or any column gives the same value — that is a theorem, not a coincidence. For B = ${br(DET02_B)}, the three rows and three columns give ${DET02_LINES.map((l) => `${l.kind} ${l.index}: ${fmt(l.value)}`).join('; ')}. So pick the line that is easiest: one with zeros. Row 3 of A has two zeros: |A| = ${expandMinors(DET02_A, { kind: 'row', index: 3 })}, the same answer with one 2 × 2 determinant to compute.`,
    `Determinants of order 3 can be negative, fractional or zero too: ${bars(DET02_F)} = ${fmt(determinant(DET02_F))}, and ${bars(DET02_S)} = ${fmt(determinant(DET02_S))} (its second row is twice its first).`,
    'This course works up to 3 × 3, as CBSE requires. Square matrices of every order have determinants; larger ones are simply outside this course. The older "properties of determinants" section is no longer in the chapter, so its shortcuts are not used here.',
  ],
  rep: ['One panel per term of an expansion: the deleted row and column, the surviving 2 × 2 determinant, the sign and the term; the chessboard of signs'],
  representationFamilies: ['determinant:expansion' as never, 'matrix:array' as never],
  visuals: [DET02_FIG_R1, DET02_FIG_R3, DET02_FIG_SIGNS] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det02.we1', prompt: `Evaluate |A| for A = ${br(DET02_A)} by expanding along row 1.`, visualRef: 'det02_fig_row1',
      steps: expansion(DET02_A, { kind: 'row', index: 1 }).terms.map((t) => [`Entry (${t.at[0]}, ${t.at[1]}) = ${fmt(t.entry)}: delete row ${t.at[0]} and column ${t.at[1]} to leave ${bars(t.submatrix)} = ${fmt(t.minor)}; sign ${t.sign === 1 ? '+' : '−'}; term ${paren(t.entry)} · ${t.sign === 1 ? '' : '(−1) · '}${paren(t.minor)} = ${fmt(t.term)}.`, 'Delete, evaluate, sign, multiply.'] as [string, string]).concat([[`Add: ${expansion(DET02_A, { kind: 'row', index: 1 }).terms.map((t, k) => signed(t.term, k === 0)).join(' ')} = ${fmt(determinant(DET02_A))}.`, 'The determinant is the sum of the three terms.']]),
      answer: `|A| = ${fmt(determinant(DET02_A))}.` },
    { id: 'det02.we2', prompt: `Evaluate the same determinant along the row with the most zeros.`, visualRef: 'det02_fig_row3',
      steps: [['Row 3 is (0, 0, 5): two zeros.', 'Zeros remove whole terms.'],
        [`Only entry (3, 3) = 5 contributes, with sign (−1)³⁺³ = +1 and minor ${minorOut(DET02_A, 3, 3)}.`, 'The other two terms are 0 times something.'],
        [`|A| = ${expandMinors(DET02_A, { kind: 'row', index: 3 })}.`, 'Same value as along row 1.']],
      answer: `|A| = ${fmt(determinant(DET02_A))}, with one 2 × 2 determinant instead of three.` },
    { id: 'det02.we3', prompt: `Evaluate ${bars(DET02_F)}.`,
      steps: [['Row 1 has a zero in position (1, 2), so expand along row 1.', 'Choose a line with a zero.'],
        [`${expandMinors(DET02_F, { kind: 'row', index: 1 })}.`, 'Keep fractions exact.']],
      answer: `${fmt(determinant(DET02_F))}.` },
  ],
  g: [
    { id: 'det02.g1', prompt: 'What sign goes with the entry in row 2, column 3 of a 3 × 3 determinant?', hint: 'Add the two indices and look at the parity.', answer: '−', why: '2 + 3 = 5 is odd, so (−1)⁵ = −1.' },
    { id: 'det02.g2', prompt: `Evaluate ${bars(matrix([[2, 0, 0], [5, 3, 1], [7, 4, 2]]))}.`, hint: 'Row 1 has two zeros; only its first entry contributes.', answer: `${fmt(determinant(matrix([[2, 0, 0], [5, 3, 1], [7, 4, 2]])))}.`, why: `Along row 1: ${expandMinors(matrix([[2, 0, 0], [5, 3, 1], [7, 4, 2]]), { kind: 'row', index: 1 })}.` },
    { id: 'det02.g3', prompt: `Evaluate |B| for B = ${br(DET02_B)} along row 2.`, hint: 'Row 2 starts with a zero; its signs are − + −.', answer: `${fmt(determinant(DET02_B))}.`, why: `${expandMinors(DET02_B, { kind: 'row', index: 2 })}.` },
  ],
  i: [
    { id: 'det02.i1', prompt: `Evaluate |B| for B = ${br(DET02_B)} along column 1, and compare with row 2.`, answer: `${fmt(expansion(DET02_B, { kind: 'column', index: 1 }).value)}; the same.`, why: `${expandMinors(DET02_B, { kind: 'column', index: 1 })}. Every row and column gives the same determinant.` },
    { id: 'det02.i2', prompt: `Evaluate ${bars(DET02_S)}.`, answer: `${fmt(determinant(DET02_S))}.`, why: `Along row 3: ${expandMinors(DET02_S, { kind: 'row', index: 3 })}.` },
    { id: 'det02.i3', prompt: `Evaluate ${bars(matrix([[3, -2, 1], [0, 1, 4], [0, 0, -2]]))}.`, answer: `${fmt(determinant(matrix([[3, -2, 1], [0, 1, 4], [0, 0, -2]])))}.`, why: `Column 1 has two zeros: ${expandMinors(matrix([[3, -2, 1], [0, 1, 4], [0, 0, -2]]), { kind: 'column', index: 1 })}.` },
    { id: 'det02.i4', prompt: 'A student expands along row 2 using the signs + − +. What goes wrong?', answer: 'Every term has the wrong sign, so the answer has the wrong sign.', why: 'Row 2 starts at position (2, 1), where 2 + 1 = 3 is odd: its signs are − + −.' },
  ],
  td: [
    { id: 'det02.td1', prompt: 'Why is it worth looking for zeros before choosing the row or column?',
      reasoning: 'Each term of the expansion is entry × sign × minor. A zero entry makes its whole term zero, so its 2 × 2 determinant never needs computing. Because every row and every column gives the same value, the choice of line cannot change the answer — only the amount of work, and the number of places an arithmetic slip can happen.' },
  ],
  summary: 'A determinant of order 3 is evaluated by expanding along a row or column: for each entry aᵢⱼ, delete row i and column j, evaluate the 2 × 2 determinant that survives, multiply by aᵢⱼ and by (−1)ⁱ⁺ʲ, and add. Every row and every column gives the same value, so choose one with zeros.',
  next: 'Next: the area of a triangle as a determinant.',
  t: ['Evaluate a 3 × 3 determinant by expanding along any row or column.', ['Order-2 determinants (DET-01)'], ['"delete, evaluate, sign, multiply, add"', '"chessboard of signs, + in the corner"'],
    ['Have students write the sign pattern before expanding.', 'Show the same determinant along two different lines; the agreement is a theorem students can rely on.', 'Folio 100 refers to "Exercises 11 to 15" on properties of determinants and to MCQs "17 to 19"; neither exists in this edition (ERR-18). Do not set those references.'],
    ['Ask for the sign at (3, 2) before any expansion.'], ['Cover the deleted row and column with two strips of paper.'],
    ['Build a 3 × 3 matrix with no zero entries whose determinant is 0.']],
  objectives: [
    { unitId: 'C12-DET-02', objective: 'Expand a 3 × 3 determinant along any row or column with the correct signs', requirements: ['II.2#01.b'], explanationIdx: [0, 1, 2, 3], workedExampleIds: ['det02.we1', 'det02.we2'], checkIds: ['det02.g1', 'det02.g3', 'det02.i1', 'det02.i4'] },
    { unitId: 'C12-DET-02', objective: 'Evaluate 3 × 3 determinants efficiently and exactly, including fractional and zero values', requirements: ['II.2#01.b'], explanationIdx: [3, 4, 5], workedExampleIds: ['det02.we3'], checkIds: ['det02.g2', 'det02.i2', 'det02.i3'] },
  ],
  mistakes: [
    { id: 'det02.m1', misconception: 'Using + + + (no alternating signs) or starting every row with +.', feedback: 'The sign of (i, j) is (−1)ⁱ⁺ʲ: row 2 runs − + −.' },
    { id: 'det02.m2', misconception: 'Deleting the wrong row or column, or the entry’s row only.', feedback: 'Delete both the row and the column of the chosen entry; four entries survive.' },
    { id: 'det02.m3', misconception: 'Thinking different rows give different determinants.', feedback: 'Every row and every column gives the same value; if two lines disagree, there is an arithmetic error.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE B — C12-DET-03: area of a triangle; collinearity (NCERT §4.3)
// ===========================================================================
export const DET03_ID = 'ncert_lemh1_s4_3_triangle_area_lesson';
export const DET03_T: [Point, Point, Point] = [[0, 0], [4, 0], [0, 3]];
export const DET03_T_REV: [Point, Point, Point] = [[0, 3], [4, 0], [0, 0]];
export const DET03_COL: [Point, Point, Point] = [[1, 2], [3, 6], [-2, -4]];
export const DET03_DUP: [Point, Point, Point] = [[1, 1], [1, 1], [5, 7]];
export const DET03_RAT: [Point, Point, Point] = [[q(1, 2), 0], [q(3, 2), 0], [0, q(2, 3)]];
export const DET03_GEN: [Point, Point, Point] = [[-1, 2], [3, -1], [2, 4]];
/** Unknown vertex: (k, 0), (4, 0), (0, 2) with area 4. Δ = −2k + 8, so |8 − 2k| = 8: k = 0 or k = 8 (both verified). */
export const DET03_K = [0, 8].map((k) => ({ k, r: triangleArea([k, 0], [4, 0], [0, 2]) }));
const vtx = (P: [Point, Point, Point]) => P.map(([x, y]) => `(${fmt(typeof x === 'number' ? q(x) : x)}, ${fmt(typeof y === 'number' ? q(y) : y)})`).join(', ');
const vdet = (P: [Point, Point, Point]) => bars(matrix(P.map(([x, y]) => [x, y, 1])));
const area = (P: [Point, Point, Point]) => triangleArea(...P);

export const DET03_FIG = triangleAreaFigure('det03_fig_area', DET03_T, {
  caption: `The determinant of the vertex coordinates, each row ending in 1, is ${fmt(triangleArea(...DET03_T).signedDeterminant!)} for this order of vertices; half its absolute value is the area.`,
  altText: `A right triangle with vertices A(0, 0), B(4, 0) and C(0, 3) on a grid. Beside it, Δ = ${vdet(DET03_T)} = ${fmt(area(DET03_T).signedDeterminant!)}, and the area is ${fmt(area(DET03_T).area)}.`,
});
export const DET03_FIG_REV = triangleAreaFigure('det03_fig_reversed', DET03_T_REV, {
  caption: 'Listing the same vertices in the other order changes the sign of Δ, not the area.',
  altText: `The same triangle with its vertices listed as A(0, 3), B(4, 0), C(0, 0). Δ = ${fmt(area(DET03_T_REV).signedDeterminant!)}; the area is ${fmt(area(DET03_T_REV).area)}.`,
});
export const DET03_FIG_COL = triangleAreaFigure('det03_fig_collinear', DET03_COL, {
  caption: 'Three points on one line: the "triangle" is flat, Δ = 0 and the area is 0.',
  altText: `Points A(1, 2), B(3, 6) and C(−2, −4) on the line y = 2x, joined by a segment. Δ = ${fmt(area(DET03_COL).signedDeterminant!)}, so the area is ${fmt(area(DET03_COL).area)}: the points are collinear.`,
});

const det03 = pilotLesson({
  id: DET03_ID,
  source: detSource('4.3', 82, '§4.3 Area of a triangle: Δ = ½|x₁ y₁ 1; x₂ y₂ 1; x₃ y₃ 1|, the Remarks (area is the absolute value; both signs when an area is given; collinear points give 0) and Examples 6–7',
    'lemh104 pp7–8 (folios 82–83): §4.3, the Remarks, Example 6, Example 7 (a line through two points via a zero-area determinant; an unknown coordinate from a given area)'),
  units: ['C12-DET-03'],
  prereq: [DET02_ID],
  assume: ['Plotting points (x, y)', 'Evaluating 3 × 3 determinants (DET-02)'],
  notIntroduce: [['Other area formulas (base × height, Heron)', 'used only as checks here']],
  goal: 'You will find the area of a triangle from its vertices with a determinant, take the absolute value so the area is never negative, and use a zero area to test whether three points are collinear or to find an unknown coordinate.',
  checks: [`Evaluate ${bars(matrix([[1, 0, 1], [0, 1, 1], [0, 0, 1]]))}.`, 'What is the area of a right triangle with legs 4 and 3?'],
  ifNot: 'Revisit 3 × 3 determinants: the area formula is one of them.',
  vocab: [
    ['area by determinant', 'For vertices (x₁, y₁), (x₂, y₂), (x₃, y₃): Area = ½ |Δ|, where Δ is the determinant with rows (x₁, y₁, 1), (x₂, y₂, 1), (x₃, y₃, 1).'],
    ['collinear', 'Lying on one straight line. Three points are collinear exactly when Δ = 0, i.e. the triangle they form has area 0.'],
  ],
  expl: [
    'Put the three vertices into the rows of a 3 × 3 determinant, each row ending in 1: Δ = |x₁ y₁ 1; x₂ y₂ 1; x₃ y₃ 1|. Then the area of the triangle is ½ |Δ|.',
    `The ½ and the absolute value both matter. Δ itself is a SIGNED number: listing the vertices in the opposite order changes its sign. For (0, 0), (4, 0), (0, 3), Δ = ${fmt(area(DET03_T).signedDeterminant!)}; for (0, 3), (4, 0), (0, 0), Δ = ${fmt(area(DET03_T_REV).signedDeterminant!)}. An area cannot be negative, so the area is ½ |Δ| = ${fmt(area(DET03_T).area)} either way — the same as ½ · 4 · 3 for this right triangle.`,
    `If the three points lie on one line, the "triangle" has no area, so Δ = 0. For (1, 2), (3, 6), (−2, −4), Δ = ${fmt(area(DET03_COL).signedDeterminant!)}. Conversely Δ = 0 means the points are collinear. A repeated vertex, such as ${vtx(DET03_DUP)}, also gives Δ = ${fmt(area(DET03_DUP).signedDeterminant!)} (two identical rows) — but those are not three distinct points and they form no triangle at all; Δ = 0 then says nothing more than that two of the points coincide.`,
    `Because the area is an absolute value, a given area leads to TWO equations. If (k, 0), (4, 0), (0, 2) enclose area 4, then ½ |8 − 2k| = 4, so 8 − 2k = 8 or 8 − 2k = −8, giving k = 0 or k = 8. Both are correct: ${DET03_K.map(({ k, r }) => `k = ${k} gives area ${fmt(r.area)}`).join(' and ')}.`,
    `Coordinates may be fractions; the arithmetic stays exact. For (1/2, 0), (3/2, 0), (0, 2/3): Δ = ${fmt(area(DET03_RAT).signedDeterminant!)} and the area is ${fmt(area(DET03_RAT).area)}.`,
  ],
  rep: ['The triangle drawn on a grid from its exact vertices, beside its vertex determinant and ½|Δ|; the collinear case drawn as a segment'],
  representationFamilies: ['coordinate:triangle-area' as never],
  visuals: [DET03_FIG, DET03_FIG_REV, DET03_FIG_COL] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det03.we1', prompt: `Find the area of the triangle with vertices ${vtx(DET03_GEN)}.`,
      steps: [[`Δ = ${vdet(DET03_GEN)}.`, 'One row per vertex, each ending in 1.'],
        [`Along column 3 (all ones): Δ = ${expandMinors(matrix(DET03_GEN.map(([x, y]) => [x, y, 1])), { kind: 'column', index: 3 })}.`, 'Any row or column works.'],
        [`Area = ½ |${fmt(area(DET03_GEN).signedDeterminant!)}| = ${fmt(area(DET03_GEN).area)}.`, 'Halve the absolute value.']],
      answer: `${fmt(area(DET03_GEN).area)} square units.` },
    { id: 'det03.we2', prompt: 'Find the area of the triangle (0, 0), (4, 0), (0, 3), then list the vertices in the reverse order.', visualRef: 'det03_fig_area',
      steps: [[`Δ = ${vdet(DET03_T)} = ${fmt(area(DET03_T).signedDeterminant!)}; area ${fmt(area(DET03_T).area)}.`, 'Check: ½ · base 4 · height 3 = 6.'],
        [`Reversed: Δ = ${vdet(DET03_T_REV)} = ${fmt(area(DET03_T_REV).signedDeterminant!)}; area ½ · |${fmt(area(DET03_T_REV).signedDeterminant!)}| = ${fmt(area(DET03_T_REV).area)}.`, 'The sign of Δ follows the order of the vertices.']],
      answer: `Area ${fmt(area(DET03_T).area)} in both orders; Δ changes sign.` },
    { id: 'det03.we3', prompt: 'Are (1, 2), (3, 6) and (−2, −4) collinear?', visualRef: 'det03_fig_collinear',
      steps: [[`Δ = ${vdet(DET03_COL)} = ${fmt(area(DET03_COL).signedDeterminant!)}.`, 'Zero area means one line.']],
      answer: 'Yes: the area is 0, so the three points lie on one line (here y = 2x).' },
    { id: 'det03.we4', prompt: 'The triangle (k, 0), (4, 0), (0, 2) has area 4. Find k.',
      steps: [['Δ = |k 0 1; 4 0 1; 0 2 1|. Along column 2 (two zeros): only (3, 2) = 2 contributes, with sign − and minor |k 1; 4 1| = k − 4. So Δ = −2(k − 4) = 8 − 2k.', 'Choose the column with zeros.'],
        ['½ |8 − 2k| = 4 means 8 − 2k = 8 or 8 − 2k = −8.', 'An absolute value gives two cases.'],
        [`k = 0 or k = 8. Check: ${DET03_K.map(({ k, r }) => `k = ${k}: area ${fmt(r.area)}`).join('; ')}.`, 'Check both in the original area.']],
      answer: 'k = 0 or k = 8.' },
  ],
  g: [
    { id: 'det03.g1', prompt: 'Find the area of the triangle (1, 1), (4, 1), (1, 5).', hint: 'Fill the vertex determinant; the ones go in column 3.', answer: `${fmt(triangleArea([1, 1], [4, 1], [1, 5]).area)}.`, why: `Δ = ${vdet([[1, 1], [4, 1], [1, 5]])} = ${fmt(triangleArea([1, 1], [4, 1], [1, 5]).signedDeterminant!)}; half its absolute value.` },
    { id: 'det03.g2', prompt: 'Are (0, 1), (2, 5) and (−1, −1) collinear?', hint: 'Compute Δ and compare it with zero.', answer: triangleArea([0, 1], [2, 5], [-1, -1]).collinear ? 'Yes.' : 'No.', why: `Δ = ${fmt(triangleArea([0, 1], [2, 5], [-1, -1]).signedDeterminant!)}: all three lie on y = 2x + 1.` },
    { id: 'det03.g3', prompt: `A student finds Δ = −14 for a triangle and writes "area = −7". Correct it.`, hint: 'An area is never negative.', answer: '7 square units.', why: 'Area = ½ |Δ| = ½ · 14 = 7. The sign of Δ only records the order in which the vertices were listed.' },
  ],
  i: [
    { id: 'det03.i1', prompt: `Find the area of the triangle with vertices ${vtx(DET03_RAT)}.`, answer: `${fmt(area(DET03_RAT).area)}.`, why: `Δ = ${fmt(area(DET03_RAT).signedDeterminant!)}; ½ · |Δ| = ${fmt(area(DET03_RAT).area)} (base 1, height 2/3).` },
    { id: 'det03.i2', prompt: 'What is the area of the "triangle" (1, 1), (1, 1), (5, 7)?', answer: `${fmt(area(DET03_DUP).area)}.`, why: 'Two vertices coincide; the determinant has two equal rows and is 0.' },
    { id: 'det03.i3', prompt: 'Find the values of k for which (k, 0), (4, 0), (0, 2) form a triangle of area 4.', answer: 'k = 0 or k = 8.', why: 'Δ = 8 − 2k and ½|8 − 2k| = 4 has two solutions; both are valid triangles.' },
    { id: 'det03.i4', prompt: 'For which y is the point (3, y) on the line through (0, 0) and (1, 3)?', answer: `y = 9.`, why: `Collinear means Δ = |0 0 1; 1 3 1; 3 y 1| = 0; expanding along row 1 gives 1 · (y − 9) = 0. Check: Δ for y = 9 is ${fmt(triangleArea([0, 0], [1, 3], [3, 9]).signedDeterminant!)}.` },
  ],
  td: [
    { id: 'det03.td1', prompt: 'Why does the determinant change sign when the vertices are listed in the opposite order, while the area does not?',
      reasoning: 'Reversing the list swaps the first and third rows of the determinant. Expanding both versions shows what happens: for (0, 0), (4, 0), (0, 3) the two orders give 12 and −12 (worked example 2), and checking more triangles the same way gives the same pattern — swapping two vertices changes the sign of Δ. (This course computes it rather than proving it from properties of determinants, which are no longer in the syllabus.) The determinant records both the size of the triangle and the direction in which its vertices go round — anticlockwise gives one sign, clockwise the other. An area measures only size, which is why the formula takes the absolute value.' },
  ],
  summary: 'Area of the triangle with vertices (x₁, y₁), (x₂, y₂), (x₃, y₃) = ½ |Δ|, Δ = |x₁ y₁ 1; x₂ y₂ 1; x₃ y₃ 1|. Δ may be negative (it depends on the order of the vertices); the area never is. Δ = 0 exactly when the points are collinear. A given area gives two equations, ±.',
  next: 'Next: minors and cofactors — the 2 × 2 determinants inside an expansion, as objects in their own right.',
  t: ['Find triangle areas by determinants, test collinearity and find an unknown coordinate.', ['3 × 3 determinants (DET-02)', 'Coordinates (Class 11)'], ['"one row per vertex, ones in the last column"', '"half the absolute value"'],
    ['Check the first example against ½ · base · height so students trust the formula.', 'Insist on both signs when an area is given.', 'Collinearity is the same computation with the answer 0.'],
    ['Ask for the sign of Δ when two vertices are swapped.'], ['Plot the points first; a flat triangle should look flat.'],
    ['Find all points (x, 0) that form a triangle of area 6 with (0, 0) and (0, 4).']],
  objectives: [
    { unitId: 'C12-DET-03', objective: 'Compute the area of a triangle from its vertices as ½|Δ|, with exact rational coordinates', requirements: ['II.2#03.a'], explanationIdx: [0, 1, 4], workedExampleIds: ['det03.we1', 'det03.we2'], checkIds: ['det03.g1', 'det03.g3', 'det03.i1'] },
    { unitId: 'C12-DET-03', objective: 'Test collinearity by a zero determinant', requirements: ['II.2#03.b'], explanationIdx: [2], workedExampleIds: ['det03.we3'], checkIds: ['det03.g2', 'det03.i2', 'det03.i4'] },
    { unitId: 'C12-DET-03', objective: 'Find an unknown vertex coordinate from a given area, taking both signs', requirements: ['II.2#03.c'], explanationIdx: [3], workedExampleIds: ['det03.we4'], checkIds: ['det03.i3'] },
  ],
  mistakes: [
    { id: 'det03.m1', misconception: 'Giving a negative area, or forgetting the ½.', feedback: 'Area = ½ |Δ|: halve it, and drop the sign.' },
    { id: 'det03.m2', misconception: 'Taking only one sign when an area is given.', feedback: '½ |Δ| = a means Δ = 2a or Δ = −2a; solve both.' },
    { id: 'det03.m3', misconception: 'Thinking a negative determinant means a negative area.', feedback: 'The sign of Δ tells the order of the vertices, not the size of the triangle.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE B — C12-DET-04: minors and cofactors (NCERT §4.4)
// ===========================================================================
export const DET04_ID = 'ncert_lemh1_s4_4_minors_cofactors_lesson';
export const DET04_C = matrix([[3, 1, -2], [0, 4, 5], [-1, 2, 6]]);
export const DET04_TWO = matrix([[5, -2], [3, 7]]);
export const DET04_COF = cofactorMatrix(DET04_C);
/** Row 1 entries with the cofactors of row 2: always 0 (the source's Note). */
export const DET04_ALIEN: Rational = rSumOfProducts(DET04_C.entries[0].map((a, j) => [a, cofactor(DET04_C, 2, j + 1)] as const));

export const DET04_FIG_MINOR = determinantExpansion('det04_fig_minor', 'C', DET04_C, {
  mode: 'minor', at: { i: 2, j: 3 },
  caption: 'The minor M₂₃: delete row 2 and column 3; the 2 × 2 determinant that survives is M₂₃. Its cofactor A₂₃ attaches the sign (−1)²⁺³ = −1.',
  altText: `The determinant of C, order ${ord(DET04_C)}, with row 2 and column 3 crossed out. The surviving determinant is ${bars(submatrixDeleting(DET04_C, 2, 3))}, so M₂₃ = ${fmt(minor(DET04_C, 2, 3))} and A₂₃ = ${fmt(cofactor(DET04_C, 2, 3))}.`,
});
export const DET04_FIG_ROW2 = determinantExpansion('det04_fig_row2', 'C', DET04_C, {
  mode: 'expansion', along: { kind: 'row', index: 2 },
  caption: '|C| = a₂₁A₂₁ + a₂₂A₂₂ + a₂₃A₂₃: each entry of row 2 times its own cofactor.',
  altText: `Three panels for |C|, order ${ord(DET04_C)}, along row 2, each showing a minor and its cofactor. ${expansion(DET04_C, { kind: 'row', index: 2 }).terms.map((t) => `a${sub(t.at[0])}${sub(t.at[1])} = ${fmt(t.entry)}, A${sub(t.at[0])}${sub(t.at[1])} = ${fmt(t.cofactor)}.`).join(' ')} Sum: |C| = ${fmt(determinant(DET04_C))}.`,
});
export const DET04_FIG_COF = matrixArray('det04_fig_cofactors', 'K', DET04_COF, {
  labelRowsAndColumns: true,
  caption: 'K, the matrix of cofactors of C: all nine cofactors, each in the position of its entry. (In the next lesson this matrix is transposed to make the adjoint.)',
  altText: `The matrix K of cofactors of C, of order ${ord(DET04_COF)}: row 1 is ${DET04_COF.entries[0].map(fmt).join(', ')}; row 2 is ${DET04_COF.entries[1].map(fmt).join(', ')}; row 3 is ${DET04_COF.entries[2].map(fmt).join(', ')}.`,
});

const det04 = pilotLesson({
  id: DET04_ID,
  source: detSource('4.4', 84, '§4.4 Minors and cofactors: Definitions 1–2, the Remarks, and the expansion of a determinant as Σ entry × cofactor along a row, with the Note that a row times the cofactors of a different row gives 0',
    'lemh104 pp9–12 (folios 84–87): Definition 1 (Mᵢⱼ), Definition 2 (Aᵢⱼ = (−1)ⁱ⁺ʲ Mᵢⱼ), Examples 8–11; the Remark on folio 85 that names "Example 21" refers to Example 10 on the same page (ERR-15)'),
  units: ['C12-DET-04'],
  prereq: [DET02_ID],
  assume: ['Expanding a 3 × 3 determinant (DET-02)'],
  notIntroduce: [['The adjoint (transpose of the cofactor matrix) and the inverse', 'C12-DET-05 (§4.5)']],
  goal: 'You will find the minor and the cofactor of any entry of a 2 × 2 or 3 × 3 determinant, tell them apart, and rebuild the determinant from the entries and cofactors of one row or column.',
  checks: [`In ${bars(DET04_C)}, which entries survive when row 1 and column 2 are deleted?`, 'What is (−1)⁵?'],
  ifNot: 'Revisit the order-3 expansion: each of its 2 × 2 determinants is a minor.',
  vocab: [
    ['minor Mᵢⱼ', 'The determinant left after deleting row i and column j of a determinant. For order 3 it is a 2 × 2 determinant; for order 2 it is a single entry.'],
    ['cofactor Aᵢⱼ', 'Aᵢⱼ = (−1)ⁱ⁺ʲ Mᵢⱼ: the minor with the sign of its position attached.'],
    ['submatrix (for Mᵢⱼ)', 'The array that survives the deletion. The minor is its determinant, a number.'],
  ],
  expl: [
    `In the order-3 expansion, each entry was multiplied by a sign (−1)ⁱ⁺ʲ and by a 2 × 2 determinant. Those numbers get names. The MINOR Mᵢⱼ of the entry aᵢⱼ is the determinant left after deleting row i and column j. For C = ${br(DET04_C)}: deleting row 2 and column 3 leaves the submatrix ${br(submatrixDeleting(DET04_C, 2, 3))}, and ${minorOut(DET04_C, 2, 3)}.`,
    `Four things should not be confused: the submatrix ${br(submatrixDeleting(DET04_C, 2, 3))} (an array), its determinant ${bars(submatrixDeleting(DET04_C, 2, 3))} (a number), the minor M₂₃ (that same number, named by position) and the COFACTOR A₂₃ = (−1)²⁺³ M₂₃ = ${fmt(cofactor(DET04_C, 2, 3))} (the minor with the position’s sign).`,
    'The sign (−1)ⁱ⁺ʲ follows the chessboard pattern: where i + j is even the cofactor equals the minor; where it is odd the cofactor is minus the minor. So a cofactor can be positive when its minor is negative, and the other way round.',
    `For order 2, deleting a row and a column leaves one entry. For D = ${br(DET04_TWO)}: M₁₁ = ${fmt(minor(DET04_TWO, 1, 1))}, M₁₂ = ${fmt(minor(DET04_TWO, 1, 2))}, M₂₁ = ${fmt(minor(DET04_TWO, 2, 1))}, M₂₂ = ${fmt(minor(DET04_TWO, 2, 2))}; the cofactors are A₁₁ = ${fmt(cofactor(DET04_TWO, 1, 1))}, A₁₂ = ${fmt(cofactor(DET04_TWO, 1, 2))}, A₂₁ = ${fmt(cofactor(DET04_TWO, 2, 1))}, A₂₂ = ${fmt(cofactor(DET04_TWO, 2, 2))}.`,
    `With these names, the expansion is short to state: the determinant equals the sum of the entries of any row (or column) times THEIR OWN cofactors. Along row 2 of C: |C| = a₂₁A₂₁ + a₂₂A₂₂ + a₂₃A₂₃ = ${expandOut(DET04_C, { kind: 'row', index: 2 })}.`,
    `"Their own" matters. For every square matrix (of order 2 or 3 here), multiplying the entries of one row by the cofactors of a DIFFERENT row — or one column by another column’s cofactors — gives 0. (NCERT states this as a remark; it is the expansion of a determinant with two equal rows.) For row 1 of C with the cofactors of row 2: ${DET04_C.entries[0].map((a, j) => `${paren(a)} · ${paren(cofactor(DET04_C, 2, j + 1))}`).join(' + ')} = ${fmt(DET04_ALIEN)}. (The next lesson uses exactly this fact.) All nine cofactors of C, placed in the positions of their entries, form the cofactor matrix ${br(DET04_COF)}.`,
  ],
  rep: ['The deleted row and column of one entry, with its minor and cofactor; an expansion by cofactors; the full matrix of cofactors'],
  representationFamilies: ['determinant:expansion' as never, 'matrix:array' as never],
  visuals: [DET04_FIG_MINOR, DET04_FIG_ROW2, DET04_FIG_COF] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det04.we1', prompt: `For C = ${br(DET04_C)}, find M₂₃ and A₂₃.`, visualRef: 'det04_fig_minor',
      steps: [[`Delete row 2 and column 3: the submatrix is ${br(submatrixDeleting(DET04_C, 2, 3))}.`, 'Delete the entry’s row AND column.'],
        [`${minorOut(DET04_C, 2, 3)}.`, 'The minor is a 2 × 2 determinant.'],
        [`${cofOut(DET04_C, 2, 3)}.`, '2 + 3 = 5 is odd: change the sign.']],
      answer: `M₂₃ = ${fmt(minor(DET04_C, 2, 3))}, A₂₃ = ${fmt(cofactor(DET04_C, 2, 3))}.` },
    { id: 'det04.we2', prompt: `Find all four minors and cofactors of D = ${br(DET04_TWO)}.`,
      steps: [[`M₁₁ = ${fmt(minor(DET04_TWO, 1, 1))}, M₁₂ = ${fmt(minor(DET04_TWO, 1, 2))}, M₂₁ = ${fmt(minor(DET04_TWO, 2, 1))}, M₂₂ = ${fmt(minor(DET04_TWO, 2, 2))}.`, 'Deleting a row and a column of a 2 × 2 leaves one entry.'],
        [`A₁₁ = ${fmt(cofactor(DET04_TWO, 1, 1))}, A₁₂ = ${fmt(cofactor(DET04_TWO, 1, 2))}, A₂₁ = ${fmt(cofactor(DET04_TWO, 2, 1))}, A₂₂ = ${fmt(cofactor(DET04_TWO, 2, 2))}.`, 'Positions (1, 2) and (2, 1) change sign.'],
        [`Check along row 1: ${expandOut(DET04_TWO, { kind: 'row', index: 1 })} = ${bars(DET04_TWO)}.`, 'Entries times their own cofactors give the determinant.']],
      answer: `Minors ${fmt(minor(DET04_TWO, 1, 1))}, ${fmt(minor(DET04_TWO, 1, 2))}, ${fmt(minor(DET04_TWO, 2, 1))}, ${fmt(minor(DET04_TWO, 2, 2))}; cofactors ${fmt(cofactor(DET04_TWO, 1, 1))}, ${fmt(cofactor(DET04_TWO, 1, 2))}, ${fmt(cofactor(DET04_TWO, 2, 1))}, ${fmt(cofactor(DET04_TWO, 2, 2))}.` },
    { id: 'det04.we3', prompt: `Evaluate |C| from the entries and cofactors of row 2.`, visualRef: 'det04_fig_row2',
      steps: [[[1, 2, 3].map((j) => cofOut(DET04_C, 2, j)).join('; ') + '.', 'Find the three cofactors of row 2.'],
        [`|C| = ${expandOut(DET04_C, { kind: 'row', index: 2 })}.`, 'Entries of row 2 times their own cofactors.']],
      answer: `|C| = ${fmt(determinant(DET04_C))}.` },
  ],
  g: [
    { id: 'det04.g1', prompt: `For C above, find M₁₁ and A₁₁.`, hint: 'Position (1, 1) has an even index sum.', answer: `${fmt(minor(DET04_C, 1, 1))} and ${fmt(cofactor(DET04_C, 1, 1))}.`, why: `${minorOut(DET04_C, 1, 1)}; 1 + 1 is even, so A₁₁ = M₁₁.` },
    { id: 'det04.g2', prompt: `For C above, find M₃₂ and A₃₂.`, hint: 'Cross out row 3 and column 2; 3 + 2 is odd.', answer: `${fmt(minor(DET04_C, 3, 2))} and ${fmt(cofactor(DET04_C, 3, 2))}.`, why: `${minorOut(DET04_C, 3, 2)}; ${cofOut(DET04_C, 3, 2)}.` },
    { id: 'det04.g3', prompt: 'A minor is −6 at position (1, 2). What is the cofactor?', hint: 'Attach (−1)¹⁺².', answer: '6.', why: 'A₁₂ = (−1)³ · (−6) = 6: the cofactor can be positive when the minor is negative.' },
  ],
  i: [
    { id: 'det04.i1', prompt: `Evaluate |C| along column 1 using cofactors.`, answer: `${fmt(expansion(DET04_C, { kind: 'column', index: 1 }).value)}.`, why: `${expandOut(DET04_C, { kind: 'column', index: 1 })}; the same as along row 2.` },
    { id: 'det04.i2', prompt: `Find the cofactor matrix of ${br(matrix([[2, -1], [4, 3]]))}.`, answer: `${br(cofactorMatrix(matrix([[2, -1], [4, 3]])))}.`, why: `A₁₁ = ${fmt(cofactor(matrix([[2, -1], [4, 3]]), 1, 1))}, A₁₂ = ${fmt(cofactor(matrix([[2, -1], [4, 3]]), 1, 2))}, A₂₁ = ${fmt(cofactor(matrix([[2, -1], [4, 3]]), 2, 1))}, A₂₂ = ${fmt(cofactor(matrix([[2, -1], [4, 3]]), 2, 2))}, each in its own position.` },
    { id: 'det04.i3', prompt: 'Multiply the entries of row 1 of C by the cofactors of row 2 and add. What do you get, and what does that say?', answer: `${fmt(DET04_ALIEN)}.`, why: 'A row times the cofactors of a DIFFERENT row gives 0 for every square matrix; only a row with its own cofactors gives the determinant.' },
    { id: 'det04.i4', prompt: 'Is the minor M₂₃ an array or a number?', answer: 'A number.', why: 'The deleted-row-and-column array is the submatrix; M₂₃ is its determinant.' },
  ],
  td: [
    { id: 'det04.td1', prompt: 'Why give the signed minors a name of their own?',
      reasoning: 'With cofactors the expansion becomes one uniform rule — a row (or column) times its own cofactors gives the determinant — with no sign to remember at the moment of adding, because the sign already lives inside each cofactor. And the cofactors, arranged in a matrix, are the raw material for the adjoint and the inverse in the next lesson, where the fact that a row times another row’s cofactors gives 0 becomes essential.' },
  ],
  summary: 'The minor Mᵢⱼ is the determinant left after deleting row i and column j; the cofactor is Aᵢⱼ = (−1)ⁱ⁺ʲ Mᵢⱼ. A determinant equals the sum of the entries of any row or column times their own cofactors; a row times the cofactors of a different row gives 0.',
  next: 'Next: the adjoint, singular matrices and the inverse of a matrix.',
  t: ['Find minors and cofactors and expand a determinant by cofactors.', ['3 × 3 expansion (DET-02)'], ['"delete, evaluate → minor; attach the sign → cofactor"', '"own cofactors give the determinant; other rows give 0"'],
    ['Do not re-teach the expansion procedure; name its parts.', 'Keep "submatrix", "minor" and "cofactor" separate on the board.', 'NCERT’s Remark on folio 85 says "Example 21"; the determinant meant is that of Example 10 on the same page (ERR-15, a stale cross-reference; Pragati’s correction, not an official NCERT erratum).'],
    ['Ask for A₂₃ when M₂₃ = 4.'], ['Write the sign chessboard above the determinant before finding cofactors.'],
    ['Show that, for a 2 × 2 matrix, the cofactor matrix is [d −c; −b a].']],
  objectives: [
    { unitId: 'C12-DET-04', objective: 'Find minors of entries and distinguish the submatrix, its determinant and the minor', requirements: ['II.2#02.a'], explanationIdx: [0, 1, 3], workedExampleIds: ['det04.we1', 'det04.we2'], checkIds: ['det04.g1', 'det04.i4'] },
    { unitId: 'C12-DET-04', objective: 'Find cofactors with the sign (−1)ⁱ⁺ʲ, and the matrix of cofactors', requirements: ['II.2#02.b'], explanationIdx: [1, 2, 3, 5], workedExampleIds: ['det04.we1', 'det04.we2'], checkIds: ['det04.g2', 'det04.g3', 'det04.i2'] },
    { unitId: 'C12-DET-04', objective: 'Evaluate a determinant as the sum of entries times their own cofactors along a row or column', requirements: ['II.2#02.c'], explanationIdx: [4, 5], workedExampleIds: ['det04.we3'], checkIds: ['det04.i1', 'det04.i3'] },
  ],
  mistakes: [
    { id: 'det04.m1', misconception: 'Using the minor where the cofactor is needed (dropping the sign).', feedback: 'Aᵢⱼ = (−1)ⁱ⁺ʲ Mᵢⱼ; at odd positions they differ in sign.' },
    { id: 'det04.m2', misconception: 'Multiplying the entries of one row by the cofactors of another row.', feedback: 'That sum is always 0. Use each entry’s own cofactor.' },
    { id: 'det04.m3', misconception: 'Calling the deleted-row-and-column array the minor.', feedback: 'The array is the submatrix; the minor is its determinant, a number.' },
  ],
} as unknown as PL);

export const C12_DET_STAGE_B: AuthoredSection[] = [det01, det02, det03, det04];

const ARCH = 'determinants, minors, cofactors, adjoint, inverse';
export const C12_DET_SAFEGUARDS_B: AppliedSafeguard[] = [
  { unitId: 'C12-DET-01', type: 'ERRATUM', ref: 'ERR-03', artifactId: DET01_ID, appliedAs: 'TEXT',
    evidence: 'The removed "properties of determinants" section is not taught; the chapter introduction still previews it (ERR-03)',
    note: 'the §4.1 preview is not reproduced; the lesson cites §4.1 only for the matrix form of a system' },
  { unitId: 'C12-DET-01', type: 'DOMAIN_RESTRICTION', ref: 'C12-DET-01', artifactId: DET01_ID, appliedAs: 'TEXT', evidence: 'Only square matrices have determinants',
    note: 'enforced by determinant(), which refuses a non-square matrix with NOT_SQUARE (the lesson quotes the refusal code it computes)' },
  { unitId: 'C12-DET-01', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH, artifactId: DET01_ID, appliedAs: 'MODEL', evidence: 'determinant: determinant',
    note: 'every determinant in the lesson is computed exactly; the cross figure computes its diagonal products from the matrix' },
  { unitId: 'C12-DET-02', type: 'ERRATUM', ref: 'ERR-18', artifactId: DET02_ID, appliedAs: 'TEXT',
    evidence: 'Folio 100 refers to "Exercises 11 to 15" on properties of determinants and to MCQs "17 to 19"; neither exists in this edition (ERR-18)',
    note: 'the stale exercise references are not reproduced; the teacher note names the defect' },
  { unitId: 'C12-DET-02', type: 'DOMAIN_RESTRICTION', ref: 'C12-DET-02', artifactId: DET02_ID, appliedAs: 'TEXT',
    evidence: 'This course works up to 3 × 3, as CBSE requires. Square matrices of every order have determinants',
    note: 'enforced by determinant(), which refuses order 4 or more with UNSUPPORTED_ORDER (never "no determinant"); properties of determinants are not used' },
  { unitId: 'C12-DET-02', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH, artifactId: DET02_ID, appliedAs: 'MODEL', evidence: 'determinant: expansion, determinant',
    note: 'every expansion line, minor, sign and term is computed; the six lines of one determinant are computed and agree' },
  { unitId: 'C12-DET-03', type: 'DOMAIN_RESTRICTION', ref: 'C12-DET-03', artifactId: DET03_ID, appliedAs: 'TEXT',
    evidence: 'An area cannot be negative, so the area is ½ |Δ|',
    note: 'enforced by triangleArea(), which returns the signed Δ and the nonnegative area separately' },
  { unitId: 'C12-DET-03', type: 'ARCHITECTURE_DEPENDENCY', ref: 'area of a triangle by determinant', artifactId: DET03_ID, appliedAs: 'MODEL', evidence: 'determinant: triangleArea',
    note: 'vertices are built with exact matrix(); floating or known-approximate coordinates are refused' },
  { unitId: 'C12-DET-04', type: 'ERRATUM', ref: 'ERR-15', artifactId: DET04_ID, appliedAs: 'TEXT',
    evidence: 'NCERT’s Remark on folio 85 says "Example 21"; the determinant meant is that of Example 10 on the same page (ERR-15',
    note: 'the stale cross-reference is not reproduced; the correction is Pragati’s, not an official NCERT erratum' },
  { unitId: 'C12-DET-04', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH, artifactId: DET04_ID, appliedAs: 'MODEL', evidence: 'determinant: minor, cofactor, cofactorMatrix, submatrixDeleting, expansion',
    note: 'every minor, cofactor and cofactor matrix is computed; the alien-row sum 0 is computed' },
];

// ===========================================================================
// STAGE C — C12-DET-05: the adjoint (NCERT §4.5.1) — first of two complementary artifacts
// ===========================================================================
export const DET05A_ID = 'ncert_lemh1_s4_5_adjoint_lesson';
export const DET05B_ID = 'ncert_lemh1_s4_5_inverse_lesson';
export const DET05_P = matrix([[4, 1], [3, 2]]);
export const DET05_Q = matrix([[1, 2, 0], [-1, 1, 3], [2, 0, 1]]);
export const DET05_S = matrix([[1, 2, 3], [0, 1, 4], [1, 3, 7]]);
export const DET05_S2 = matrix([[2, 6], [1, 3]]);
const scalarI = (A: Matrix) => { const d = determinant(A); return identityMatrix(A.rows).entries.map((r) => r.map((x) => (x.num ? d : x))); };
export const DET05_Q_ADJ = adjugate(DET05_Q);
export const DET05_Q_PROD = multiply(DET05_Q, DET05_Q_ADJ);
export const DET05_Q_PROD2 = multiply(DET05_Q_ADJ, DET05_Q);
export const DET05_S_PROD = multiply(DET05_S, adjugate(DET05_S));

export const DET05_FIG_COF = matrixArray('det05_fig_cofactors', 'K', cofactorMatrix(DET05_Q), {
  labelRowsAndColumns: true,
  caption: 'Step 1: K, the matrix of cofactors of Q — the cofactor of every entry of Q, in that entry’s position.',
  altText: `The matrix K of cofactors of Q, of order ${ord(DET05_Q)}: ${br(cofactorMatrix(DET05_Q))}.`,
});
export const DET05_FIG_ADJ = matrixArray('det05_fig_adjoint', 'J', DET05_Q_ADJ, {
  labelRowsAndColumns: true,
  caption: 'Step 2: J = adj Q, the TRANSPOSE of K — row 1 of J is column 1 of K.',
  altText: `The matrix J = adj Q, the adjoint of Q, of order ${ord(DET05_Q_ADJ)}: ${br(DET05_Q_ADJ)}, the transpose of the cofactor matrix.`,
});
export const DET05_FIG_ID = matrixArray('det05_fig_identity', 'M', DET05_Q_PROD, {
  labelRowsAndColumns: false,
  caption: `M = Q (adj Q) is ${fmt(determinant(DET05_Q))} times the identity: each row of Q meets its own cofactors on the diagonal (giving |Q|) and another row’s cofactors elsewhere (giving 0).`,
  altText: `The matrix M = Q times adj Q, of order ${ord(DET05_Q_PROD)}: ${br(DET05_Q_PROD)}, which is ${fmt(determinant(DET05_Q))} I.`,
});

const det05a = pilotLesson({
  id: DET05A_ID,
  source: detSource('4.5.1', 87, '§4.5 and §4.5.1 Adjoint of a matrix: Definition 3 (the transpose of the matrix of cofactors), the 2 × 2 Remark (layout L-4.ADJ2, optional support) and Theorem 1, A(adj A) = (adj A)A = |A|I (stated without proof)',
    'lemh104 pp12–14 (folios 87–89): Definition 3, Example 12, the Remark with L-4.ADJ2, Theorem 1 and its verification'),
  units: ['C12-DET-05'],
  prereq: [DET04_ID, 'ncert_lemh1_s3_5_transpose_lesson'],
  assume: ['Cofactors and the cofactor matrix (DET-04)', 'The transpose A′ (MAT-07)', 'Multiplying matrices (MAT-05)'],
  notIntroduce: [['Singular matrices and the inverse A⁻¹ = adj A / |A|', 'the companion artifact on the inverse (C12-DET-05)']],
  goal: 'You will build the adjoint of a square matrix of order 2 or 3 — the transpose of its matrix of cofactors — and see why A(adj A) = (adj A)A = |A| I.',
  checks: [`Write the transpose of ${br(matrix([[1, 2], [3, 4]]))}.`, 'What is the cofactor A₁₂ of a 2 × 2 matrix [a b; c d]?'],
  ifNot: 'Revisit cofactors (DET-04) and the transpose (MAT-07): the adjoint is made from both.',
  vocab: [
    ['adjoint, adj A', 'For a square matrix A, the transpose of the matrix of its cofactors: the entry in row i, column j of adj A is the cofactor Aⱼᵢ. (Also called the classical adjugate; it is not the conjugate transpose used in other branches of mathematics.)'],
    ['matrix of cofactors', 'The matrix [Aᵢⱼ] that puts each cofactor in the position of its own entry.'],
  ],
  expl: [
    `Building the adjoint takes two steps. Step 1: replace every entry by its cofactor, giving the matrix of cofactors. Step 2: transpose it. For P = ${br(DET05_P)}, the cofactors give ${br(cofactorMatrix(DET05_P))}, and transposing gives adj P = ${br(adjugate(DET05_P))}.`,
    `For a 2 × 2 matrix [a b; c d] the two steps collapse into a pattern (the source’s layout L-4.ADJ2): swap the diagonal entries and change the signs of the other two, giving [d −b; −c a]. Check with P: ${br(adjugate(DET05_P))}.`,
    `Forgetting Step 2 is the most common slip, and it matters: for Q = ${br(DET05_Q)}, the cofactor matrix is ${br(cofactorMatrix(DET05_Q))} but adj Q = ${br(DET05_Q_ADJ)}. The two are different matrices whenever the cofactor matrix is not symmetric.`,
    `The adjoint is built so that A(adj A) = (adj A)A = |A| I. Row i of A times column j of adj A is row i of A times the cofactors of row j. When i = j, that is the expansion of |A| along row i; when i ≠ j, it is a row times another row’s cofactors, which is 0 (DET-04). For Q: Q (adj Q) = ${br(DET05_Q_PROD)} and (adj Q) Q = ${br(DET05_Q_PROD2)}, both ${fmt(determinant(DET05_Q))} I.`,
    `The identity holds for every square matrix, including one with |A| = 0. For S = ${br(DET05_S)}, |S| = ${fmt(determinant(DET05_S))} and S (adj S) = ${br(DET05_S_PROD)} = O, the zero matrix — which is 0 · I. NCERT states this theorem without proof; the row-and-cofactor argument above is the reason it holds.`,
  ],
  rep: ['The two steps as two matrices: the matrix of cofactors, then its transpose; the product A(adj A) as a multiple of I'],
  representationFamilies: ['matrix:array' as never],
  visuals: [DET05_FIG_COF, DET05_FIG_ADJ, DET05_FIG_ID] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det05a.we1', prompt: `Find adj P for P = ${br(DET05_P)}, and check P (adj P) = |P| I.`,
      steps: [[`Cofactors: ${[1, 2].flatMap((i) => [1, 2].map((j) => cofOut(DET05_P, i, j))).join('; ')}. Matrix of cofactors: ${br(cofactorMatrix(DET05_P))}.`, 'Each cofactor goes in its own entry’s position.'],
        [`Transpose: adj P = ${br(adjugate(DET05_P))}.`, 'Rows become columns.'],
        [`P (adj P) = ${br(multiply(DET05_P, adjugate(DET05_P)))}, and |P| = ${cross(DET05_P)}.`, 'The product is |P| on the diagonal, 0 elsewhere.']],
      answer: `adj P = ${br(adjugate(DET05_P))}; P (adj P) = ${fmt(determinant(DET05_P))} I.` },
    { id: 'det05a.we2', prompt: `Find adj Q for Q = ${br(DET05_Q)}.`, visualRef: 'det05_fig_adjoint',
      steps: [[`Row 1 cofactors: ${[1, 2, 3].map((j) => cofOut(DET05_Q, 1, j)).join('; ')}.`, 'Minor, then the sign of the position.'],
        [`Rows 2 and 3 in the same way give the matrix of cofactors ${br(cofactorMatrix(DET05_Q))}.`, 'Nine cofactors in all.'],
        [`Transpose it: adj Q = ${br(DET05_Q_ADJ)}.`, 'Column 1 of the cofactor matrix becomes row 1 of adj Q.']],
      answer: `adj Q = ${br(DET05_Q_ADJ)}.` },
    { id: 'det05a.we3', prompt: `Verify Q (adj Q) = (adj Q) Q = |Q| I for Q above.`, visualRef: 'det05_fig_identity',
      steps: [[`|Q| = ${expandOut(DET05_Q, { kind: 'row', index: 1 })}.`, 'Row 1 times its own cofactors.'],
        [`Q (adj Q) = ${br(DET05_Q_PROD)}; (adj Q) Q = ${br(DET05_Q_PROD2)}.`, 'Both orders.']],
      answer: `Both products equal ${br(matrix(scalarI(DET05_Q)))} = ${fmt(determinant(DET05_Q))} I.` },
  ],
  g: [
    { id: 'det05a.g1', prompt: `Find adj ${br(matrix([[3, -1], [5, 2]]))}.`, hint: 'For order 2: swap the diagonal entries, negate the other pair.', answer: `${br(adjugate(matrix([[3, -1], [5, 2]])))}.`, why: `Cofactors ${br(cofactorMatrix(matrix([[3, -1], [5, 2]])))}, transposed.` },
    { id: 'det05a.g2', prompt: `The matrix of cofactors of a matrix is ${br(matrix([[2, 0, -1], [5, 3, 4], [1, -2, 6]]))}. What is its adjoint?`, hint: 'The adjoint is one transpose away from the cofactors.', answer: `${br(transpose(matrix([[2, 0, -1], [5, 3, 4], [1, -2, 6]])))}.`, why: 'adj A is the transpose of the matrix of cofactors.' },
    { id: 'det05a.g3', prompt: `For S = ${br(DET05_S2)}, find S (adj S).`, hint: 'First find |S|.', answer: `${br(multiply(DET05_S2, adjugate(DET05_S2)))}.`, why: `|S| = ${cross(DET05_S2)}, so S (adj S) = 0 · I = O.` },
  ],
  i: [
    { id: 'det05a.i1', prompt: `For Q above, which entry of adj Q is the cofactor A₂₃?`, answer: 'The entry in row 3, column 2.', why: `adj Q is the transpose, so Aᵢⱼ sits at (j, i): A₂₃ = ${fmt(cofactor(DET05_Q, 2, 3))} is entry (3, 2) of adj Q.` },
    { id: 'det05a.i2', prompt: `Find adj ${br(matrix([[2, 0, 0], [0, 3, 0], [0, 0, 5]]))}.`, answer: `${br(adjugate(matrix([[2, 0, 0], [0, 3, 0], [0, 0, 5]])))}.`, why: 'Each diagonal cofactor is the product of the other two diagonal entries; every off-diagonal cofactor is 0.' },
    { id: 'det05a.i3', prompt: 'A matrix A of order 3 has |A| = 4. What is A (adj A)?', answer: '4 I, the diagonal matrix with 4 on the diagonal.', why: 'A (adj A) = |A| I for every square matrix.' },
  ],
  td: [
    { id: 'det05a.td1', prompt: 'Why does the transpose appear in the definition of the adjoint?',
      reasoning: 'In the product A (adj A), row i of A meets column j of adj A. For the diagonal to come out as |A|, column i of adj A must hold the cofactors of ROW i of A, so that row i meets its own cofactors (an expansion of |A|). Putting the cofactors of row i into column i is exactly transposing the cofactor matrix. Without the transpose, row i would meet the cofactors of a column, and the product would not be |A| I in general.' },
  ],
  summary: 'adj A is the transpose of the matrix of cofactors: first find every cofactor in place, then transpose. For order 2, adj [a b; c d] = [d −b; −c a]. For every square matrix, A(adj A) = (adj A)A = |A| I, because a row meets its own cofactors on the diagonal and another row’s cofactors elsewhere.',
  next: 'Next: singular matrices, and the inverse A⁻¹ = adj A / |A|.',
  t: ['Form the adjoint and use A(adj A) = |A| I.', ['Cofactors (DET-04)', 'Transpose (MAT-07)', 'Products (MAT-05)'], ['"cofactors in place, then transpose"', '"own cofactors on the diagonal, others give 0"'],
    ['Ask students to label the two steps every time; the transpose is what is forgotten.', 'Use a matrix whose cofactor matrix is not symmetric, so that the missing transpose shows.', 'NCERT calls adj A the "adjoint"; elsewhere it is the classical adjugate. Do not confuse it with the conjugate transpose.'],
    ['Ask where the cofactor A₃₁ appears in adj A.'], ['Write the cofactor matrix and its transpose side by side.'],
    ['Show that adj (adj P) = P for any 2 × 2 matrix P.']],
  objectives: [
    { unitId: 'C12-DET-05', objective: 'Form the adjoint as the transpose of the matrix of cofactors, for orders 2 and 3', requirements: ['II.2#04.a'], explanationIdx: [0, 1, 2], workedExampleIds: ['det05a.we1', 'det05a.we2'], checkIds: ['det05a.g1', 'det05a.g2', 'det05a.i1', 'det05a.i2'] },
    { unitId: 'C12-DET-05', objective: 'Use and verify A(adj A) = (adj A)A = |A| I', requirements: ['II.2#04.b'], explanationIdx: [3, 4], workedExampleIds: ['det05a.we3'], checkIds: ['det05a.g3', 'det05a.i3'] },
  ],
  mistakes: [
    { id: 'det05a.m1', misconception: 'Returning the matrix of cofactors as the adjoint (forgetting to transpose).', feedback: 'adj A is the TRANSPOSE of the cofactor matrix: Aᵢⱼ goes to position (j, i).' },
    { id: 'det05a.m2', misconception: 'Using minors instead of cofactors.', feedback: 'Attach (−1)ⁱ⁺ʲ to each minor first.' },
    { id: 'det05a.m3', misconception: 'Thinking A(adj A) = |A| I only for non-singular A.', feedback: 'It holds for every square matrix; when |A| = 0 the product is the zero matrix.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE C — C12-DET-05: singular matrices and the inverse (NCERT §4.5, Definitions 4–5, Theorems 2–4)
// ===========================================================================
export const DET05_P_INV = inverse(DET05_P);
export const DET05_Q_INV = inverse(DET05_Q);
export const DET05_S_INV = tryInverse(DET05_S);
export const DET05_F = matrix([[q(1, 2), 1], [-1, 4]]);
export const DET05_F_INV = inverse(DET05_F);

export const DET05_FIG_INV = matrixArray('det05_fig_inverse', 'N', DET05_P_INV, {
  labelRowsAndColumns: false,
  caption: `N = P⁻¹ = (1/${fmt(determinant(DET05_P))}) adj P: every entry of adj P divided by |P|. Fractions are kept exact.`,
  altText: `The matrix N = P⁻¹, the inverse of P, of order ${ord(DET05_P_INV)}: ${br(DET05_P_INV)}, which is adj P divided by |P| = ${fmt(determinant(DET05_P))}.`,
});
export const DET05_FIG_QINV = matrixArray('det05_fig_q_inverse', 'R', DET05_Q_INV, {
  labelRowsAndColumns: false,
  caption: `R = Q⁻¹ = (1/${fmt(determinant(DET05_Q))}) adj Q, checked in both orders: Q Q⁻¹ = Q⁻¹ Q = I.`,
  altText: `The matrix R = Q⁻¹, the inverse of Q, of order ${ord(DET05_Q_INV)}: ${br(DET05_Q_INV)}.`,
});

const det05b = pilotLesson({
  id: DET05B_ID,
  source: detSource('4.5', 89, '§4.5 Definitions 4–5 (singular and non-singular matrices), Theorems 2–3 (stated without proof, including |AB| = |A||B|), Theorem 4 (A is invertible if and only if A is non-singular) and A⁻¹ = (1/|A|) adj A',
    'lemh104 pp14–18 (folios 89–93): Definitions 4–5, Theorems 2–4, Examples 13–15'),
  units: ['C12-DET-05'],
  prereq: [DET05A_ID, 'ncert_lemh1_s3_7_invertible_lesson'],
  assume: ['The adjoint and A(adj A) = |A| I (previous artifact)', 'The two-sided definition of the inverse and its uniqueness (MAT-09)'],
  notIntroduce: [['Solving systems with the inverse', 'C12-DET-07 (§4.6.1)'], ['Elementary row operations for inverses', 'not in this course']],
  goal: 'You will decide exactly whether a square matrix is singular, show that an inverse exists precisely when |A| ≠ 0, compute A⁻¹ = adj A / |A| for orders 2 and 3, and verify it in both orders.',
  checks: [`Evaluate ${bars(matrix([[2, 4], [1, 2]]))}.`, 'State the definition of an inverse B of A from MAT-09.'],
  ifNot: 'Revisit the adjoint and the definition of the inverse (MAT-09) first.',
  vocab: [
    ['singular matrix', 'A square matrix A with |A| = 0.'],
    ['non-singular matrix', 'A square matrix A with |A| ≠ 0.'],
    ['A⁻¹ = (1/|A|) adj A', 'The inverse of a non-singular matrix: every entry of the adjoint divided by the determinant.'],
  ],
  expl: [
    'From MAT-09: B is an inverse of a square matrix A when AB = BA = I, and an inverse, if it exists, is unique. That lesson could only check an inverse someone supplied. The adjoint now lets us FIND one, and the determinant tells us in advance whether one exists.',
    'A square matrix is singular if |A| = 0 and non-singular if |A| ≠ 0. A singular matrix is not the zero matrix: [2 4; 1 2] has no zero entry and determinant 0.',
    `If |A| ≠ 0, divide A(adj A) = (adj A)A = |A| I by the number |A|: A · (adj A / |A|) = (adj A / |A|) · A = I. So A⁻¹ = (1/|A|) adj A exists. For P = ${br(DET05_P)}: |P| = ${fmt(determinant(DET05_P))} and P⁻¹ = (1/${fmt(determinant(DET05_P))}) ${br(adjugate(DET05_P))} = ${br(DET05_P_INV)}.`,
    'If |A| = 0, there is no inverse. NCERT states (without proof) that |AB| = |A| |B|. If A had an inverse B, then |A| |B| = |AB| = |I| = 1, which is impossible when |A| = 0. So: a square matrix has an inverse if and only if it is non-singular.',
    `Singularity is decided by the exact determinant, never by a rounded one. S = ${br(DET05_S)} has |S| = ${expandOut(DET05_S, { kind: 'row', index: 2 })}; it is singular (its third row is the sum of the first two) and has no inverse${DET05_S_INV.status === 'SINGULAR' ? '' : ' (CHECK FAILED)'}.`,
    `Every computed inverse should be checked in BOTH orders, as the definition asks. For Q = ${br(DET05_Q)}: |Q| = ${fmt(determinant(DET05_Q))}, Q⁻¹ = ${br(DET05_Q_INV)}, and Q Q⁻¹ = ${br(multiply(DET05_Q, DET05_Q_INV))}, Q⁻¹ Q = ${br(multiply(DET05_Q_INV, DET05_Q))}. Inverse entries are often fractions even when A has whole-number entries.`,
  ],
  rep: ['The inverse as a matrix with exact fractional entries, beside the determinant it was divided by'],
  representationFamilies: ['matrix:array' as never],
  visuals: [DET05_FIG_INV, DET05_FIG_QINV] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det05b.we1', prompt: `Find P⁻¹ for P = ${br(DET05_P)}, and check it.`, visualRef: 'det05_fig_inverse',
      steps: [[`|P| = ${cross(DET05_P)} ≠ 0, so P is non-singular and P⁻¹ exists.`, 'Decide existence first.'],
        [`adj P = ${br(adjugate(DET05_P))}; P⁻¹ = (1/${fmt(determinant(DET05_P))}) adj P = ${br(DET05_P_INV)}.`, 'Divide every entry by |P|.'],
        [`P P⁻¹ = ${br(multiply(DET05_P, DET05_P_INV))} and P⁻¹ P = ${br(multiply(DET05_P_INV, DET05_P))}.`, 'Check both orders.']],
      answer: `P⁻¹ = ${br(DET05_P_INV)}.` },
    { id: 'det05b.we2', prompt: `Find Q⁻¹ for Q = ${br(DET05_Q)}.`, visualRef: 'det05_fig_q_inverse',
      steps: [[`|Q| = ${expandOut(DET05_Q, { kind: 'row', index: 1 })} ≠ 0.`, 'Non-singular, so the inverse exists.'],
        [`adj Q = ${br(DET05_Q_ADJ)} (previous artifact).`, 'Reuse the adjoint.'],
        [`Q⁻¹ = (1/${fmt(determinant(DET05_Q))}) adj Q = ${br(DET05_Q_INV)}; Q Q⁻¹ = Q⁻¹ Q = I.`, 'Divide, then check both orders.']],
      answer: `Q⁻¹ = ${br(DET05_Q_INV)}.` },
    { id: 'det05b.we3', prompt: `Is S = ${br(DET05_S)} invertible?`,
      steps: [[`|S| = ${fmt(determinant(DET05_S))}.`, 'Compute the determinant exactly.'],
        ['S is singular, so it has no inverse: if B were an inverse, |S| |B| = |I| = 1, impossible with |S| = 0.', 'No adjoint division is attempted.']],
      answer: 'No: S is singular.' },
  ],
  g: [
    { id: 'det05b.g1', prompt: `Is ${br(matrix([[6, 9], [4, 6]]))} singular?`, hint: 'Compare ad − bc with zero.', answer: determinantFacts(matrix([[6, 9], [4, 6]])).singular ? 'Yes.' : 'No.', why: `${cross(matrix([[6, 9], [4, 6]]))}.` },
    { id: 'det05b.g2', prompt: `Find the inverse of ${br(DET05_F)}.`, hint: 'Halves stay exact; divide the adjoint by the determinant.', answer: `${br(DET05_F_INV)}.`, why: `|F| = ${cross(DET05_F)}; adj F = ${br(adjugate(DET05_F))}; divide by ${fmt(determinant(DET05_F))}.` },
    { id: 'det05b.g3', prompt: 'A 3 × 3 matrix has |A| = −2. Does A⁻¹ exist, and what is A⁻¹ in terms of adj A?', hint: 'Non-singular means the determinant is not zero.', answer: 'Yes; A⁻¹ = −(1/2) adj A.', why: '|A| ≠ 0, so A⁻¹ = (1/|A|) adj A = (1/(−2)) adj A.' },
  ],
  i: [
    { id: 'det05b.i1', prompt: `Find the inverse of ${br(matrix([[2, 0, 1], [0, 1, 0], [1, 0, 1]]))}.`, answer: `${br(inverse(matrix([[2, 0, 1], [0, 1, 0], [1, 0, 1]])))}.`, why: `The determinant is ${fmt(determinant(matrix([[2, 0, 1], [0, 1, 0], [1, 0, 1]])))}; the inverse is the adjoint divided by it, and the product with the matrix is I in both orders.` },
    { id: 'det05b.i2', prompt: `Is ${br(matrix([[1, 2, -1], [2, 4, -2], [0, 1, 3]]))} invertible?`, answer: 'No.', why: `Its determinant is ${fmt(determinant(matrix([[1, 2, -1], [2, 4, -2], [0, 1, 3]])))}: row 2 is twice row 1.` },
    { id: 'det05b.i3', prompt: 'True or false: a matrix with no zero entries always has an inverse.', answer: 'False.', why: '[2 4; 1 2] has no zero entry and determinant 0, so it is singular and has no inverse.' },
    { id: 'det05b.i4', prompt: 'A calculator app reports that it cannot display the inverse of some matrix with very large entries, although |A| = 1. Is the matrix singular?', answer: 'No.', why: 'Invertibility depends only on |A| ≠ 0. An app that cannot store some entries of A⁻¹ has met a limit of its number format, not a property of the matrix.' },
  ],
  td: [
    { id: 'det05b.td1', prompt: 'Why is |A| ≠ 0 exactly the right condition — neither too strong nor too weak?',
      reasoning: 'It is enough: when |A| ≠ 0, the identity A(adj A) = (adj A)A = |A| I can be divided by |A|, which produces a matrix that works on both sides. It is necessary: an inverse B would give |A| |B| = |AB| = |I| = 1, so |A| cannot be 0. Entries, size of entries or the absence of zeros play no part; only the determinant does.' },
  ],
  summary: 'A square matrix is singular when |A| = 0 and non-singular when |A| ≠ 0. A has an inverse if and only if it is non-singular, and then A⁻¹ = (1/|A|) adj A. Decide singularity from the exact determinant, divide the adjoint by it, and check AA⁻¹ = A⁻¹A = I.',
  next: 'Next: what the determinant and the adjoint say about systems of linear equations.',
  t: ['Decide singularity and compute A⁻¹ = adj A / |A|, checked both ways.', ['Adjoint (previous artifact)', 'Definition of the inverse (MAT-09)'], ['"existence first: is |A| ≠ 0?"', '"divide the adjoint, check both orders"'],
    ['Begin with the decision, not the computation: a singular matrix needs no adjoint.', 'MAT-09 proved uniqueness; here the inverse is FOUND. Do not repeat that lesson.', 'Definitions and theorems hold for real matrices; the examples here use exact rationals. If software cannot display an inverse because of storage limits, that is not singularity.'],
    ['Ask for |A| before the adjoint in every inverse question.'], ['Keep each inverse entry as a fraction over |A| until the end.'],
    ['Show that (A⁻¹)⁻¹ = A using A⁻¹ = adj A / |A| for a 2 × 2 matrix.']],
  objectives: [
    { unitId: 'C12-DET-05', objective: 'Classify square matrices as singular or non-singular from the exact determinant', requirements: ['II.2#04.c'], explanationIdx: [1, 4], workedExampleIds: ['det05b.we3'], checkIds: ['det05b.g1', 'det05b.i2', 'det05b.i3'] },
    { unitId: 'C12-DET-05', objective: 'State and use: A⁻¹ exists if and only if |A| ≠ 0, and then A⁻¹ = (1/|A|) adj A; verify both products', requirements: ['II.2#04.d'], explanationIdx: [0, 2, 3, 5], workedExampleIds: ['det05b.we1', 'det05b.we2'], checkIds: ['det05b.g2', 'det05b.g3', 'det05b.i1', 'det05b.i4'] },
  ],
  mistakes: [
    { id: 'det05b.m1', misconception: 'Trying to invert a singular matrix (dividing by |A| = 0).', feedback: 'Check |A| first: if it is 0, there is no inverse.' },
    { id: 'det05b.m2', misconception: 'Confusing a zero determinant with the zero matrix.', feedback: 'A matrix full of nonzero entries can be singular.' },
    { id: 'det05b.m3', misconception: 'Dividing the cofactor matrix (untransposed) by |A|.', feedback: 'A⁻¹ = adj A / |A|, and adj A is the transpose of the cofactor matrix.' },
    { id: 'det05b.m4', misconception: 'Treating a "cannot display" or overflow message as proof that no inverse exists.', feedback: 'Existence is decided by |A| ≠ 0, not by whether a program can store the entries.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE C — C12-DET-06: consistency and the number of solutions (NCERT §4.6) — obligation II.2#05
// ===========================================================================
export const DET06_ID = 'ncert_lemh1_s4_6_consistency_lesson';
type Sys = { A: Matrix; B: Matrix };
const sysOf = (A: number[][], B: number[]): Sys => ({ A: matrix(A), B: matrix(B.map((x) => [x])) });
export const DET06_U = sysOf([[2, -1], [1, 3]], [4, 9]);
export const DET06_N = sysOf([[1, 2], [2, 4]], [3, 7]);
export const DET06_I = sysOf([[1, 2], [2, 4]], [3, 6]);
export const DET06_D1 = sysOf([[1, 0, 0], [0, 0, 0], [0, 0, 0]], [1, 1, 0]);
export const DET06_D2 = sysOf([[1, 0, 0], [0, 0, 0], [0, 0, 0]], [1, 0, 0]);
export const DET06_R1 = sysOf([[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 2, 4]);
export const DET06_R2a = sysOf([[1, -1, 2], [2, 1, 1], [3, 0, 3]], [1, 4, 5]);
export const DET06_R2b = sysOf([[1, -1, 2], [2, 1, 1], [3, 0, 3]], [1, 4, 6]);
export const classify = (s: Sys) => classifySystem(s.A, s.B);
const eqs = (s: Sys) => Array.from({ length: s.A.rows }, (_, i) => equationOf({ A: s.A, B: s.B, variables: ['x', 'y', 'z'].slice(0, s.A.cols) }, i + 1)).join(', ');
const adjB = (s: Sys) => multiply(adjugate(s.A), s.B);
const KIND: Record<string, string> = { UNIQUE: 'exactly one solution', NONE: 'no solution (inconsistent)', INFINITE: 'infinitely many solutions' };
/** "−2 × (equation 1) + 1 × (equation 2)" gives "0 = 1": the contradiction, read from the classifier's evidence. */
const contradictionOut = (s: Sys) => {
  const c = classify(s).contradiction!;
  const used = c.multipliers.map((m, k) => [m, k + 1] as const).filter(([m]) => m.num !== 0);
  return `${used.map(([m, k]) => `${paren(m)} × (equation ${k})`).join(' + ')} gives 0 = ${fmt(c.constant)}`;
};

export const DET06_FIG_U = matrixEquation('det06_fig_unique', DET06_U.A, DET06_U.B, {
  caption: 'The system and its matrix form AX = B: the coefficient matrix A, the column of unknowns X and the column of constants B.',
  altText: `The system ${eqs(DET06_U)} beside its matrix form AX = B with A = ${br(DET06_U.A)} and B = ${br(DET06_U.B)}.`,
});
export const DET06_FIG_D1 = matrixEquation('det06_fig_diag', DET06_D1.A, DET06_D1.B, {
  caption: '|A| = 0 and (adj A)B = O, yet the second equation says 0 = 1: the adjoint test cannot detect this contradiction.',
  altText: `The system ${eqs(DET06_D1)} beside AX = B with A = ${br(DET06_D1.A)} and B = ${br(DET06_D1.B)}.`,
});

const det06 = pilotLesson({
  id: DET06_ID,
  source: detSource('4.6', 93, '§4.6 Applications: consistent and inconsistent systems; §4.6.1 Case I (|A| ≠ 0) and Case II (|A| = 0, with (adj A)B ≠ O or = O). The source leaves the (adj A)B = O case undecided (ERR-57, a teaching gap); this lesson decides it by elimination',
    'lemh104 pp18–20 (folios 93–95): definitions, Note, Case I, Case II; no worked example of a singular system appears (obligation II.2#05)'),
  units: ['C12-DET-06'],
  prereq: [DET05B_ID],
  assume: ['Determinants and adjoints (DET-01 to DET-05)', 'Eliminating an unknown by adding multiples of equations (Class 10)'],
  notIntroduce: [['Solving a unique-solution system by X = A⁻¹B', 'C12-DET-07 (§4.6.1)'], ['Rank of a matrix', 'not in this course']],
  goal: 'You will decide, by examples and with a complete procedure, whether a system AX = B of two or three equations has exactly one solution, no solution or infinitely many — including the singular cases the determinant alone cannot settle.',
  checks: ['Does x + y = 2 together with x + y = 3 have a solution?', `Evaluate ${bars(matrix([[1, 2], [2, 4]]))}.`],
  ifNot: 'Revisit determinants and the adjoint first.',
  vocab: [
    ['consistent system', 'A system of equations that has at least one solution.'],
    ['inconsistent system', 'A system of equations that has no solution.'],
    ['matrix form AX = B', 'A is the square matrix of coefficients (one row per equation, one column per unknown, in a fixed order), X the column of unknowns, B the column of constants.'],
  ],
  expl: [
    `A system of linear equations is consistent if it has at least one solution and inconsistent if it has none. Every system of two equations in two unknowns (or three in three) has one of exactly three outcomes: exactly one solution, no solution, or infinitely many solutions. Writing it as AX = B lets the determinant and the adjoint help decide which. For example, ${eqs(DET06_U)} is AX = B with A = ${br(DET06_U.A)}, X = [x; y] and B = ${br(DET06_U.B)}.`,
    `Step 1 — the determinant. If |A| ≠ 0, A has an inverse, and AX = B has exactly one solution, X = A⁻¹B (found in the next lesson). Here |A| = ${cross(DET06_U.A)} ≠ 0: ${KIND[classify(DET06_U).kind]}.`,
    `Step 2 — if |A| = 0, compute (adj A)B. If (adj A)B ≠ O, the system is inconsistent. For ${eqs(DET06_N)}: |A| = ${fmt(determinant(DET06_N.A))} and (adj A)B = ${br(adjB(DET06_N))} ≠ O, so there is no solution. Elimination confirms it: ${contradictionOut(DET06_N)}. (Reason: if a solution X existed, (adj A)B = (adj A)AX = |A| X = O.)`,
    `Step 3 — if |A| = 0 and (adj A)B = O, the adjoint test is INCONCLUSIVE: such a system may have infinitely many solutions or none. Decide it by elimination: combine the equations to remove unknowns. If you reach an impossible equation such as 0 = 1, there is no solution; if every equation is satisfied with at least one unknown free to take any value, there are infinitely many solutions.`,
    `Two systems with the same coefficient matrix A = ${br(DET06_D1.A)} show why Step 3 is needed. For both, |A| = ${fmt(determinant(DET06_D1.A))} and (adj A)B = O (here adj A itself is O). With B = ${br(DET06_D1.B)} the second equation reads 0x + 0y + 0z = 1, that is 0 = 1: no solution. With B = ${br(DET06_D2.B)} the equations say only x = 1, so y and z can be anything: infinitely many solutions, such as (1, 0, 0) and (1, 5, −2).`,
    `Never conclude "consistent" or "infinitely many" from (adj A)B = O alone. Another example: ${eqs(DET06_R1)} has |A| = ${fmt(determinant(DET06_R1.A))} and (adj A)B = ${br(adjB(DET06_R1))}, but ${contradictionOut(DET06_R1)}: no solution.`,
  ],
  rep: ['Each system beside its matrix form AX = B, with the equations generated from the coefficient matrix'],
  representationFamilies: ['matrix:system' as never],
  visuals: [DET06_FIG_U, DET06_FIG_D1] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det06.we1', prompt: `How many solutions has ${eqs(DET06_U)}?`, visualRef: 'det06_fig_unique',
      steps: [[`A = ${br(DET06_U.A)}, |A| = ${cross(DET06_U.A)}.`, 'Step 1: the determinant.'],
        ['|A| ≠ 0, so A⁻¹ exists and X = A⁻¹B is the only solution.', 'Non-singular: exactly one solution.']],
      answer: `Exactly one solution (it is x = ${fmt(classify(DET06_U).solution!.entries[0][0])}, y = ${fmt(classify(DET06_U).solution!.entries[1][0])}; the next lesson finds it).` },
    { id: 'det06.we2', prompt: `Decide whether ${eqs(DET06_N)} is consistent.`,
      steps: [[`|A| = ${cross(DET06_N.A)}: singular, so Step 2.`, 'The determinant does not decide it.'],
        [`adj A = ${br(adjugate(DET06_N.A))}; (adj A)B = ${br(adjB(DET06_N))} ≠ O.`, '(adj A)B ≠ O means no solution.'],
        [`Check by elimination: ${contradictionOut(DET06_N)}.`, 'The contradiction confirms it.']],
      answer: 'Inconsistent: no solution.' },
    { id: 'det06.we3', prompt: `Decide whether ${eqs(DET06_I)} is consistent, and describe its solutions.`,
      steps: [[`|A| = ${cross(DET06_I.A)}; (adj A)B = ${br(adjB(DET06_I))}.`, 'Singular and (adj A)B = O: the test is inconclusive.'],
        ['Eliminate: (equation 2) − 2 × (equation 1) gives 0 = 0, always true. The system says only x + 2y = 3.', 'No contradiction appears.'],
        [`y is free: put y = t, then x = 3 − 2t. For t = 0 this is (${fmt(classify(DET06_I).solution!.entries[0][0])}, ${fmt(classify(DET06_I).solution!.entries[1][0])}); for t = 1, (1, 1). Both satisfy both equations.`, 'A free unknown means infinitely many solutions.']],
      answer: 'Consistent, with infinitely many solutions: x = 3 − 2t, y = t for any number t.' },
    { id: 'det06.we4', prompt: `A = ${br(DET06_D1.A)}. Classify AX = B for B₁ = ${br(DET06_D1.B)} and for B₂ = ${br(DET06_D2.B)}.`, visualRef: 'det06_fig_diag',
      steps: [[`|A| = ${fmt(determinant(DET06_D1.A))} and adj A = ${br(adjugate(DET06_D1.A))}, so (adj A)B₁ = (adj A)B₂ = O.`, 'Both systems are in the inconclusive case.'],
        [`With B₁ the equations are ${eqs(DET06_D1)}. The second says 0 = 1: impossible.`, 'A contradiction: no solution.'],
        [`With B₂ they are ${eqs(DET06_D2)}: only x = 1 is required; y and z are free.`, 'No contradiction, and free unknowns.']],
      answer: 'B₁: no solution. B₂: infinitely many solutions (x = 1, y and z arbitrary). The same |A| and the same (adj A)B = O gave opposite answers.' },
    { id: 'det06.we5', prompt: `Decide whether ${eqs(DET06_R1)} has a solution.`,
      steps: [[`|A| = ${fmt(determinant(DET06_R1.A))} and (adj A)B = ${br(adjB(DET06_R1))}.`, 'Inconclusive: go to elimination.'],
        [`${contradictionOut(DET06_R1)[0].toUpperCase()}${contradictionOut(DET06_R1).slice(1)}.`, 'Equation 3 minus 3 × equation 1 removes every unknown.']],
      answer: 'No solution: the system is inconsistent although (adj A)B = O.' },
  ],
  g: [
    { id: 'det06.g1', prompt: `How many solutions has ${eqs(sysOf([[3, 1], [1, 2]], [5, 5]))}?`, hint: 'A nonzero determinant settles it at once.', answer: 'Exactly one.', why: `|A| = ${cross(matrix([[3, 1], [1, 2]]))} ≠ 0.` },
    { id: 'det06.g2', prompt: `For ${eqs(DET06_R2b)}: |A| = ${fmt(determinant(DET06_R2b.A))}. Find (adj A)B and classify the system.`, hint: 'If (adj A)B has any nonzero entry, stop: no solution.', answer: `(adj A)B = ${br(adjB(DET06_R2b))} ≠ O: no solution.`, why: `${contradictionOut(DET06_R2b)}.` },
    { id: 'det06.g3', prompt: `For ${eqs(DET06_R2a)}: |A| = 0 and (adj A)B = ${br(adjB(DET06_R2a))}. What can you conclude so far, and what must you do?`, hint: 'A zero adjoint product proves nothing by itself.', answer: 'Nothing yet: the test is inconclusive; use elimination.', why: `Elimination finds no contradiction (equation 3 is the sum of equations 1 and 2), so the system has ${KIND[classify(DET06_R2a).kind]}: for example (${classify(DET06_R2a).solution!.entries.map((r) => fmt(r[0])).join(', ')}).` },
  ],
  i: [
    { id: 'det06.i1', prompt: 'A student says: "|A| = 0 and (adj A)B = O, so the system has infinitely many solutions." Is the reasoning valid?', answer: 'No.', why: 'That case is inconclusive. A = diag(1, 0, 0) with B = (1, 1, 0) has |A| = 0 and (adj A)B = O but no solution (its second equation is 0 = 1).' },
    { id: 'det06.i2', prompt: 'A student says: "|A| = 0, so the system has no solution." Is that right?', answer: 'Not necessarily.', why: `A singular system may have no solution or infinitely many: ${eqs(DET06_I)} is singular and has infinitely many solutions.` },
    { id: 'det06.i3', prompt: `Classify ${eqs(sysOf([[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 2, 3]))}.`, answer: 'Infinitely many solutions.', why: 'Equation 2 is 2 × equation 1 and equation 3 is 3 × equation 1 (constants included), so only x + y + z = 1 remains, with two free unknowns.' },
    { id: 'det06.i4', prompt: `Classify the system 0x + 0y = 0, 0x + 0y = 5 (here A = ${br(matrix([[0, 0], [0, 0]]))} and B = ${br(matrix([[0], [5]]))}).`, answer: `${KIND[classify(sysOf([[0, 0], [0, 0]], [0, 5])).kind] === KIND.NONE ? 'No solution.' : 'CHECK FAILED'}`, why: 'The second equation reads 0 = 5 whatever x and y are.' },
  ],
  td: [
    { id: 'det06.td1', prompt: 'Why can (adj A)B ≠ O prove that there is no solution, while (adj A)B = O proves nothing?',
      reasoning: 'If some X solves AX = B, then (adj A)B = (adj A)AX = |A| X, which is O when |A| = 0. So every consistent singular system has (adj A)B = O; finding (adj A)B ≠ O therefore rules out any solution. The converse fails: (adj A)B = O can also happen when there is no solution — for instance when adj A is itself the zero matrix, as for diag(1, 0, 0), every B gives (adj A)B = O, including B with 0 = 1 hidden inside. Only elimination, which finds either a contradiction or a free unknown, settles that case.' },
  ],
  summary: 'A system AX = B has exactly one solution, no solution or infinitely many. If |A| ≠ 0: exactly one. If |A| = 0 and (adj A)B ≠ O: none. If |A| = 0 and (adj A)B = O: the test is inconclusive — eliminate; a contradiction such as 0 = 1 means no solution, otherwise a free unknown gives infinitely many.',
  next: 'Next: finding the unique solution by X = A⁻¹B.',
  t: ['Classify square systems of order 2 and 3 by |A|, (adj A)B and, when needed, elimination.', ['Inverse and adjoint (DET-05)', 'Elimination (Class 10)'], ['"determinant first; adjoint product second; elimination decides the rest"', '"(adj A)B = O is necessary for a solution, not enough"'],
    ['This lesson meets CBSE’s "number of solutions by examples" with worked singular systems of both kinds — the source has none (II.2#05).', 'The source’s Case II leaves (adj A)B = O undecided (ERR-57, a teaching gap, not an error); never state that (adj A)B = O implies consistency or infinitely many solutions.', 'Elimination here only classifies; solving unique systems is the inverse-matrix method of the next lesson. No rank theory is needed.'],
    ['Ask students to label each example with the step that decided it.'], ['Write the equations again under the matrix form before eliminating.'],
    ['Find B so that the system with A = [1 2; 2 4] has infinitely many solutions; then one with none.']],
  objectives: [
    { unitId: 'C12-DET-06', objective: 'Define consistent and inconsistent systems and write a system as AX = B', requirements: ['II.2#05.a'], explanationIdx: [0], workedExampleIds: ['det06.we1'], checkIds: ['det06.i4'] },
    { unitId: 'C12-DET-06', objective: 'Decide the number of solutions by cases on |A| and (adj A)B, treating (adj A)B = O as inconclusive', requirements: ['II.2#05.b'], explanationIdx: [1, 2, 3], workedExampleIds: ['det06.we1', 'det06.we2'], checkIds: ['det06.g1', 'det06.g2', 'det06.i1', 'det06.i2'] },
    { unitId: 'C12-DET-06', objective: 'Settle singular systems by worked examples: no solution and infinitely many, including (adj A)B = O both ways', requirements: ['II.2#05.c'], explanationIdx: [3, 4, 5], workedExampleIds: ['det06.we3', 'det06.we4', 'det06.we5'], checkIds: ['det06.g3', 'det06.i1', 'det06.i3'] },
  ],
  mistakes: [
    { id: 'det06.m1', misconception: 'Concluding "no solution" whenever |A| = 0.', feedback: 'A singular system may have infinitely many solutions; continue to Step 2.' },
    { id: 'det06.m2', misconception: 'Concluding "consistent" or "infinitely many" because (adj A)B = O.', feedback: 'That case is inconclusive; eliminate and look for a contradiction such as 0 = 1.' },
    { id: 'det06.m3', misconception: 'Thinking "singular" and "inconsistent" mean the same thing.', feedback: 'Singular describes the matrix A (|A| = 0); inconsistent describes the system (no solution).' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE C — C12-DET-07: solving AX = B by X = A⁻¹B (NCERT §4.6.1)
// ===========================================================================
export const DET07_ID = 'ncert_lemh1_s4_6_1_inverse_method_lesson';
export const DET07_A = sysOf([[3, -2], [1, 4]], [4, 6]);
export const DET07_F = sysOf([[2, 1], [1, -3]], [1, 2]);
export const DET07_O = sysOf([[0, 1, 2], [1, 0, -1], [1, 1, 3]], [5, -1, 6]);
export const DET07_T = sysOf([[1, 1, -1], [2, -1, 3], [1, 2, 1]], [0, 9, 8]);
export const solveOf = (s: Sys) => { const r = solveByInverse(s.A, s.B); if (r.status !== 'SOLVED' || !r.inverse) throw new Error('a DET-07 example must be uniquely solvable with a displayable inverse'); return r; };
const xyz = (s: Sys) => { const X = solveOf(s).solution; return ['x', 'y', 'z'].slice(0, X.rows).map((v, k) => `${v} = ${fmt(X.entries[k][0])}`).join(', '); };
const verify = (s: Sys) => { const X = solveOf(s).solution; const AX = multiply(s.A, X); return `AX = ${br(AX)} = B${br(AX) === br(s.B) ? '' : ' (CHECK FAILED)'}`; };

export const DET07_FIG = matrixEquation('det07_fig_order', DET07_O.A, DET07_O.B, {
  caption: 'An unknown missing from an equation still has a column: its coefficient is 0. Keep the order x, y, z in every row.',
  altText: `The system ${eqs(DET07_O)} beside AX = B with A = ${br(DET07_O.A)} and B = ${br(DET07_O.B)}.`,
});
/** c12.24 (320 px): the fractional 3 × 3 inverse overflowed a phone frame, so the figure shows the integer adjoint and
 * the scalar 1/|A| — the form A⁻¹ = (1/|A|) adj A the method uses; the fractional A⁻¹ is written in the steps. */
export const DET07_FIG_INV = matrixArray('det07_fig_inverse', 'J', adjugate(DET07_T.A), {
  labelRowsAndColumns: false,
  caption: `For the system of worked example 4 (${eqs(DET07_T)}): this matrix J is adj A, and |A| = ${fmt(determinant(DET07_T.A))}, so A⁻¹ = (1/(${fmt(determinant(DET07_T.A))})) J. The figure shows J, not A⁻¹ itself; A⁻¹ is written out in the steps, and X = A⁻¹B.`,
  altText: `The adjoint J of the coefficient matrix, of order ${ord(adjugate(DET07_T.A))}: ${br(adjugate(DET07_T.A))}. A⁻¹ is J divided by |A| = ${fmt(determinant(DET07_T.A))}, which is ${br(solveOf(DET07_T).inverse!)}.`,
});

const det07 = pilotLesson({
  id: DET07_ID,
  source: detSource('4.6.1', 94, '§4.6.1 Solution of a system of linear equations using the inverse of a matrix: Case I, X = A⁻¹B, and Examples 16–19',
    'lemh104 pp19–24 (folios 94–99): Case I; Examples 16–18; Miscellaneous Example 19 (folios 98–99). Example 18 and Example 19 carry rendering defects (ERR-16, ERR-17): this lesson does not reuse their renderings'),
  units: ['C12-DET-07'],
  prereq: [DET05B_ID, DET06_ID, 'ncert_lemh1_s3_4_5_matrix_product_lesson'],
  assume: ['A⁻¹ = adj A / |A| (DET-05)', 'Multiplying a matrix by a column (MAT-05)', 'When a system has exactly one solution (DET-06)'],
  notIntroduce: [['Systems with no solution or infinitely many', 'C12-DET-06 (classification only)'], ['Elimination as the solving method', 'not the required method here']],
  goal: 'You will solve a system of two or three linear equations that has exactly one solution by writing it as AX = B, checking |A| ≠ 0, finding A⁻¹ and computing X = A⁻¹B — and you will check the answer in the original equations.',
  checks: [`Find ${br(matrix([[1, 2], [3, 4]]))} times ${br(matrix([[1], [1]]))}.`, `Find the inverse of ${br(matrix([[2, 0], [0, 4]]))}.`],
  ifNot: 'Revisit the inverse (DET-05) and multiplying a matrix by a column (MAT-05).',
  vocab: [
    ['inverse-matrix method', 'For AX = B with |A| ≠ 0: multiply both sides on the LEFT by A⁻¹ to get X = A⁻¹B.'],
    ['coefficient matrix', 'The square matrix A whose row i holds the coefficients of equation i, in one fixed order of the unknowns.'],
  ],
  expl: [
    'If AX = B and A⁻¹ exists, multiply both sides on the left by A⁻¹: A⁻¹(AX) = A⁻¹B, and A⁻¹A = I, so X = A⁻¹B. The order matters: A⁻¹ must be on the LEFT of B. (BA⁻¹ is not even defined, since B is a column.)',
    'The method works only when |A| ≠ 0 — exactly the systems with one solution (CBSE: two or three variables, a unique solution). So the first step is always the determinant.',
    `Writing the matrix form needs care. Fix the order of the unknowns (x, y, z) and use it in every row; a missing unknown gets coefficient 0; constants go to the right. For y + 2z = 5, x − z = −1, x + y + 3z = 6: A = ${br(DET07_O.A)}, B = ${br(DET07_O.B)}.`,
    `Example: ${eqs(DET07_A)}. A = ${br(DET07_A.A)}, |A| = ${cross(DET07_A.A)} ≠ 0, A⁻¹ = ${br(solveOf(DET07_A).inverse!)}, and X = A⁻¹B = ${br(solveOf(DET07_A).solution)}: ${xyz(DET07_A)}.`,
    'Always check: substitute the values into the ORIGINAL equations (or compute AX and compare with B). A check catches a sign slip in the adjoint or a misplaced coefficient.',
    'Solutions can be fractions even when every coefficient is a whole number; keep them exact.',
  ],
  rep: ['The equations beside AX = B, with missing unknowns shown as 0 coefficients; the inverse that X = A⁻¹B uses'],
  representationFamilies: ['matrix:system' as never, 'matrix:array' as never],
  visuals: [DET07_FIG, DET07_FIG_INV] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'det07.we1', prompt: `Solve ${eqs(DET07_A)} by the inverse-matrix method.`,
      steps: [[`A = ${br(DET07_A.A)}, X = [x; y], B = ${br(DET07_A.B)}.`, 'Matrix form, in the order x, y.'],
        [`|A| = ${cross(DET07_A.A)} ≠ 0, so A⁻¹ exists.`, 'Check the condition first.'],
        [`adj A = ${br(adjugate(DET07_A.A))}; A⁻¹ = ${br(solveOf(DET07_A).inverse!)}.`, 'Adjoint divided by |A|.'],
        [`X = A⁻¹B = ${br(solveOf(DET07_A).solution)}. Check: ${verify(DET07_A)}.`, 'Multiply on the left, then check.']],
      answer: `${xyz(DET07_A)}.` },
    { id: 'det07.we2', prompt: `Solve ${eqs(DET07_F)}.`,
      steps: [[`|A| = ${cross(DET07_F.A)} ≠ 0.`, 'Non-singular.'],
        [`A⁻¹ = ${br(solveOf(DET07_F).inverse!)}.`, 'Negative determinant: watch the signs.'],
        [`X = A⁻¹B = ${br(solveOf(DET07_F).solution)}. Check: ${verify(DET07_F)}.`, 'Fractions are kept exact.']],
      answer: `${xyz(DET07_F)}.` },
    { id: 'det07.we3', prompt: 'Solve y + 2z = 5, x − z = −1, x + y + 3z = 6.', visualRef: 'det07_fig_order',
      steps: [[`In the order x, y, z: A = ${br(DET07_O.A)}, B = ${br(DET07_O.B)}.`, 'Missing unknowns get 0; equation 1 has no x, equation 2 no y.'],
        [`|A| = ${expandOut(DET07_O.A, { kind: 'row', index: 1 })} ≠ 0.`, 'Row 1 starts with 0.'],
        [`A⁻¹ = ${br(solveOf(DET07_O).inverse!)}.`, 'Adjoint divided by |A|.'],
        [`X = A⁻¹B = ${br(solveOf(DET07_O).solution)}. Check: ${verify(DET07_O)}.`, 'Check in the original equations.']],
      answer: `${xyz(DET07_O)}.` },
    { id: 'det07.we4', prompt: `Solve ${eqs(DET07_T)}.`, visualRef: 'det07_fig_inverse',
      steps: [[`|A| = ${expandOut(DET07_T.A, { kind: 'row', index: 1 })} ≠ 0.`, 'A unique solution exists.'],
        [`adj A = ${br(adjugate(DET07_T.A))}, so A⁻¹ = ${br(solveOf(DET07_T).inverse!)}.`, 'Transpose of the cofactors, divided by |A|.'],
        [`X = A⁻¹B = ${br(solveOf(DET07_T).solution)}. Check: ${verify(DET07_T)}.`, 'All three equations hold.']],
      answer: `${xyz(DET07_T)}.` },
  ],
  g: [
    { id: 'det07.g1', prompt: `Write ${eqs(sysOf([[0, 2, -1], [1, 0, 3], [4, -1, 0]], [3, 5, 2]))} as AX = B (order x, y, z).`, hint: 'A missing unknown still has a column, with coefficient 0.', answer: `A = ${br(matrix([[0, 2, -1], [1, 0, 3], [4, -1, 0]]))}, B = ${br(matrix([[3], [5], [2]]))}.`, why: 'Each row lists the coefficients of x, y, z in that order; missing unknowns have coefficient 0.' },
    { id: 'det07.g2', prompt: `Solve ${eqs(sysOf([[2, 1], [5, 3]], [3, 7]))}.`, hint: 'The determinant is 1, so the inverse is the adjoint itself.', answer: `${xyz(sysOf([[2, 1], [5, 3]], [3, 7]))}.`, why: `|A| = ${cross(matrix([[2, 1], [5, 3]]))}; A⁻¹ = ${br(solveOf(sysOf([[2, 1], [5, 3]], [3, 7])).inverse!)}; X = A⁻¹B. ${verify(sysOf([[2, 1], [5, 3]], [3, 7]))}.` },
    { id: 'det07.g3', prompt: 'A student computes X = BA⁻¹. What is wrong?', hint: 'Which side must the inverse go on, and is BA⁻¹ defined?', answer: 'A⁻¹ must multiply B on the left: X = A⁻¹B.', why: 'From AX = B, multiplying on the left by A⁻¹ gives X = A⁻¹B. B is a column, so BA⁻¹ is not even defined.' },
  ],
  i: [
    { id: 'det07.i1', prompt: `Solve ${eqs(sysOf([[1, 2], [3, -1]], [8, 3]))}.`, answer: `${xyz(sysOf([[1, 2], [3, -1]], [8, 3]))}.`, why: `|A| = ${cross(matrix([[1, 2], [3, -1]]))}; X = A⁻¹B; ${verify(sysOf([[1, 2], [3, -1]], [8, 3]))}.` },
    { id: 'det07.i2', prompt: `Solve ${eqs(sysOf([[1, 0, 1], [0, 2, 1], [1, 1, 0]], [3, 4, 1]))}.`, answer: `${xyz(sysOf([[1, 0, 1], [0, 2, 1], [1, 1, 0]], [3, 4, 1]))}.`, why: `|A| = ${fmt(determinant(matrix([[1, 0, 1], [0, 2, 1], [1, 1, 0]])))}; A⁻¹ = ${br(solveOf(sysOf([[1, 0, 1], [0, 2, 1], [1, 1, 0]], [3, 4, 1])).inverse!)}; ${verify(sysOf([[1, 0, 1], [0, 2, 1], [1, 1, 0]], [3, 4, 1]))}.` },
    { id: 'det07.i3', prompt: 'Can x + 2y = 3, 2x + 4y = 7 be solved by the inverse-matrix method?', answer: 'No.', why: '|A| = 0, so A⁻¹ does not exist. (DET-06 shows this system has no solution.)' },
  ],
  td: [
    { id: 'det07.td1', prompt: 'Why does the method need |A| ≠ 0, and what does it tell you when it works?',
      reasoning: 'The method multiplies by A⁻¹, which exists exactly when |A| ≠ 0. When it does, X = A⁻¹B is a solution (A(A⁻¹B) = B) and the only one (any solution X satisfies X = A⁻¹AX = A⁻¹B). So the same condition that makes the method possible also guarantees exactly one solution — which is why the method is used only for unique-solution systems.' },
  ],
  summary: 'For a system of two or three equations with |A| ≠ 0: write AX = B with the unknowns in a fixed order (zeros for missing unknowns), find A⁻¹ = adj A / |A|, compute X = A⁻¹B with A⁻¹ on the left, and check the values in the original equations.',
  next: 'This completes Chapter 4. In the textbook, Chapter 5 (Continuity and Differentiability) comes next.',
  t: ['Solve unique-solution systems by X = A⁻¹B and check the answer.', ['Inverse (DET-05)', 'Consistency (DET-06)', 'Products (MAT-05)'], ['"fixed order, zeros for missing unknowns"', '"A⁻¹ on the left, then check"'],
    ['The required method is X = A⁻¹B; elimination belongs to DET-06 classification and is not taught here as the solving method.', 'NCERT Example 18 (folio 96) renders the third row as [1 2 1]; the equation x − 2y + z = 0 needs [1 −2 1], and then |A| = 9 (ERR-16, a source-file encoding defect; print status undetermined). Author the matrix with [1 −2 1].', 'Miscellaneous Example 19 (folios 98–99) renders both 3 × 3 matrices without their minus signs; the solution requires [1 −1 2; 0 2 −3; 3 −2 4] and [−2 0 1; 9 2 −3; 6 1 −2], whose product is I (ERR-17). Author both matrices with their minus signs. These are Pragati’s corrections, not official NCERT errata.', 'An inverse that software cannot display because of number-format limits does not make the system unsolvable; every example here has a displayable inverse.'],
    ['Ask for the order of the unknowns before writing A.'], ['Write the 0 coefficients explicitly in the equations first.'],
    ['Solve a system whose solution has fractional values and check it exactly.']],
  objectives: [
    { unitId: 'C12-DET-07', objective: 'Write a system in two or three variables as AX = B with a fixed order of unknowns', requirements: ['II.2#06.a'], explanationIdx: [2], workedExampleIds: ['det07.we3'], checkIds: ['det07.g1'] },
    { unitId: 'C12-DET-07', objective: 'Solve unique-solution systems by X = A⁻¹B after checking |A| ≠ 0, and verify the solution', requirements: ['II.2#06.a', 'II.2#06.b'], explanationIdx: [0, 1, 3, 4, 5], workedExampleIds: ['det07.we1', 'det07.we2', 'det07.we4'], checkIds: ['det07.g2', 'det07.g3', 'det07.i1', 'det07.i2', 'det07.i3'] },
  ],
  mistakes: [
    { id: 'det07.m1', misconception: 'Computing BA⁻¹ instead of A⁻¹B.', feedback: 'Multiply AX = B on the LEFT by A⁻¹: X = A⁻¹B.' },
    { id: 'det07.m2', misconception: 'Writing coefficients in a different order in different rows, or skipping a missing unknown.', feedback: 'One order for every row; a missing unknown is a 0 in its column.' },
    { id: 'det07.m3', misconception: 'Using the method when |A| = 0.', feedback: 'Then A⁻¹ does not exist; classify the system instead (DET-06).' },
  ],
} as unknown as PL);

export const C12_DET_STAGE_C: AuthoredSection[] = [det05a, det05b, det06, det07];

const SYS = 'consistency and solution of AX = B';
export const C12_DET_SAFEGUARDS_C: AppliedSafeguard[] = [
  { unitId: 'C12-DET-05', type: 'DOMAIN_RESTRICTION', ref: 'C12-DET-05', artifactId: DET05B_ID, appliedAs: 'TEXT',
    evidence: 'a square matrix has an inverse if and only if it is non-singular',
    note: 'enforced by tryInverse()/inverse(): SINGULAR (exact |A| = 0) is never confused with UNREPRESENTABLE (an inverse exists but cannot be stored)' },
  { unitId: 'C12-DET-05', type: 'ARCHITECTURE_DEPENDENCY', ref: ARCH, artifactId: DET05A_ID, appliedAs: 'MODEL', evidence: 'determinant: adjugate, cofactorMatrix, tryInverse, inverse',
    note: 'the adjoint is the transpose of the computed cofactor matrix; every inverse is verified in both orders before it is returned' },
  { unitId: 'C12-DET-06', type: 'ERRATUM', ref: 'ERR-57', artifactId: DET06_ID, appliedAs: 'TEXT',
    evidence: 'Never conclude "consistent" or "infinitely many" from (adj A)B = O alone',
    note: 'the three outcomes are taught; the inconclusive case is decided by elimination (a contradiction such as 0 = 1, or a free unknown)' },
  { unitId: 'C12-DET-06', type: 'PARTIAL_CBSE_REQUIREMENT', ref: 'II.2#05', artifactId: DET06_ID, appliedAs: 'TEXT',
    evidence: 'This lesson meets CBSE’s "number of solutions by examples" with worked singular systems of both kinds — the source has none (II.2#05).',
    note: 'worked examples det06.we2–we5 are singular systems of both kinds; the obligation disposition is recorded separately with its evidence' },
  { unitId: 'C12-DET-06', type: 'MATHEMATICAL_FIXTURE', ref: 'inspection/CLASS12_DECOMPOSITION_MATH_FIXTURES.json#DET-06', artifactId: DET06_ID, appliedAs: 'MODEL',
    evidence: 'determinant: classifySystem, adjugate, determinant',
    note: 'every classification in the lesson is computed by the exact classifier; the C1224 tests check it against the fixture file and an independent rank oracle' },
  { unitId: 'C12-DET-06', type: 'DOMAIN_RESTRICTION', ref: 'C12-DET-06', artifactId: DET06_ID, appliedAs: 'TEXT',
    evidence: 'Elimination here only classifies; solving unique systems is the inverse-matrix method of the next lesson. No rank theory is needed.',
    note: 'classifySystem accepts square systems of order 2 or 3 only and exports no rank' },
  { unitId: 'C12-DET-06', type: 'ARCHITECTURE_DEPENDENCY', ref: SYS, artifactId: DET06_ID, appliedAs: 'MODEL', evidence: 'determinant: classifySystem',
    note: 'returns checkable evidence: the multipliers of a contradiction, or a solution with a free direction' },
  { unitId: 'C12-DET-07', type: 'ERRATUM', ref: 'ERR-16', artifactId: DET07_ID, appliedAs: 'TEXT',
    evidence: 'the equation x − 2y + z = 0 needs [1 −2 1], and then |A| = 9 (ERR-16',
    note: 'the example is not reproduced; the teacher note states the corrected row; v0840C1224DeterminantOracle S2 recomputes |A| = 9' },
  { unitId: 'C12-DET-07', type: 'UNRESOLVED_SOURCE_ELEMENT', ref: 'ERR-16', artifactId: DET07_ID, appliedAs: 'TEXT',
    evidence: 'Author the matrix with [1 −2 1].', note: 'physical print status undeterminable from the file' },
  { unitId: 'C12-DET-07', type: 'ERRATUM', ref: 'ERR-17', artifactId: DET07_ID, appliedAs: 'TEXT',
    evidence: 'the solution requires [1 −1 2; 0 2 −3; 3 −2 4] and [−2 0 1; 9 2 −3; 6 1 −2], whose product is I (ERR-17)',
    note: 'v0840C1224DeterminantOracle S2 verifies the product and the solution (0, 5, 3)' },
  { unitId: 'C12-DET-07', type: 'UNRESOLVED_SOURCE_ELEMENT', ref: 'ERR-17', artifactId: DET07_ID, appliedAs: 'TEXT',
    evidence: 'Author both matrices with their minus signs.', note: 'physical print status undeterminable from the file' },
  { unitId: 'C12-DET-07', type: 'DOMAIN_RESTRICTION', ref: 'C12-DET-07', artifactId: DET07_ID, appliedAs: 'TEXT',
    evidence: 'CBSE: two or three variables, a unique solution',
    note: 'solveByInverse accepts orders 2 and 3 only and returns SINGULAR for |A| = 0; every example is built with solveOf, which refuses a non-unique or undisplayable case' },
  { unitId: 'C12-DET-07', type: 'ARCHITECTURE_DEPENDENCY', ref: SYS, artifactId: DET07_ID, appliedAs: 'MODEL', evidence: 'determinant: solveByInverse, inverse',
    note: 'X = A⁻¹B is computed exactly and AX = B is checked before it is returned; the lesson also shows AX computed by multiply' },
];

const byUnitD = (arts: AuthoredSection[], u: string) => arts.filter((a) => (a.canonicalUnitIds ?? []).includes(u));
const checksOfD = (x: AuthoredSection) => x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length;
const summaryOfD = (xs: AuthoredSection[]) => xs.map((x) => ({ id: x.contentArtifactId, explanation: x.explanation.length,
  workedExamples: x.workedExamples.length, checks: checksOfD(x), visuals: x.visuals.length, objectives: (x.objectivesTaught ?? []).length,
  requirements: [...new Set((x.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []))].sort(),
  prerequisites: x.sequence.prerequisiteSectionIds }));

export const GRANULARITY_DECISIONS_C132: GranularityDecision[] = [
  { id: 'GD-C12-DET0102', units: ['C12-DET-01', 'C12-DET-02'],
    question: 'Should order 1–2 determinants (DET-01) and order-3 expansion (DET-02) share one artifact?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: ['DET-01 is conceptual (what a determinant is; bars are not modulus; square only) with a short procedure; DET-02 is a long procedure (expansion along any line, signs, choosing a line). Sharing was evaluated and not adopted: the order-3 procedure would crowd out the conceptual distinctions.',
      'Each has its own CBSE child (II.2#01.a/c; II.2#01.b) and its own safeguard (ERR-03; ERR-18). DET-02 lists DET-01 as its prerequisite.', 'Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = [...byUnitD(arts, 'C12-DET-01'), ...byUnitD(arts, 'C12-DET-02')]; return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfD(a)]]; } },
  { id: 'GD-C12-DET04', units: ['C12-DET-04', 'C12-DET-02'],
    question: 'Minors and cofactors (DET-04) are the parts of the order-3 expansion (DET-02). Merge them, or keep a separate artifact without duplicating DET-02?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: ['DET-02 teaches the expansion procedure; DET-04 names its parts (submatrix, minor, cofactor), builds the matrix of cofactors and the "own row versus another row" fact that DET-05 needs. DET-04 recalls the procedure in one sentence and does not repeat it (duplication risk controlled).',
      'Omission risk: merging would hide II.2#02.a–c inside a procedural lesson. Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = [...byUnitD(arts, 'C12-DET-02'), ...byUnitD(arts, 'C12-DET-04')]; return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfD(a)]]; } },
  { id: 'GD-C12-DET05', units: ['C12-DET-05'],
    question: 'DET-05 has four requirements and HIGH/HIGH demand (GR-030). One artifact, or complementary artifacts?',
    decision: 'SPLIT_INTO_COMPLEMENTARY_ARTIFACTS',
    rationale: ['The adjoint artifact teaches the construction (cofactors in place, then transpose) and A(adj A) = |A| I (II.2#04.a–b); the inverse artifact teaches singularity and A⁻¹ = adj A / |A| with its existence condition and two-sided checks (II.2#04.c–d). Each needs its own order-2 and order-3 worked examples; together they would be the longest artifact in the course.',
      'The two artifacts share one matrix (Q) so the second reuses the first’s adjoint rather than recomputing it — complementary, not duplicated. Union coverage of II.2#04.a–d is tested.',
      'This is the validated one-unit-to-multiple-artifact direction (as MAT-04). Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = byUnitD(arts, 'C12-DET-05'); return [['artifacts', a.map((x) => x.contentArtifactId)], ['split', summaryOfD(a)],
      ['unionRequirements', [...new Set(a.flatMap((x) => (x.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? [])))].sort()]]; } },
  { id: 'GD-C12-DET0607', units: ['C12-DET-06', 'C12-DET-07'],
    question: 'Consistency (DET-06) and the inverse-matrix method (DET-07) both use AX = B. One artifact or two?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: ['DET-06 classifies (three outcomes, with elimination for the inconclusive case and the II.2#05 worked singular examples); DET-07 solves unique systems by the required method X = A⁻¹B. One artifact would mix a classification procedure that uses elimination with a solving method that must not be elimination.',
      'NCERT orders them §4.6 then §4.6.1. Canonically DET-06 → DET-07 is HELPFUL, not REQUIRED (CLASS12_PREREQUISITE_GRAPH.json: uniqueness for solving needs only |A| ≠ 0, from DET-05). The DET-07 artifact lists the DET-06 artifact among the sections whose content it MAY ASSUME, because it reuses DET-06 vocabulary in three places (C12_DET_ARTIFACT_DEPENDENCIES); that is an artifact-level reading assumption, not an access condition — no product code gates a lesson on prerequisiteSectionIds (reconciled at c12.25).',
      'Granularity question C12-Q4 stays OPEN.'],
    measure: (arts) => { const a = [...byUnitD(arts, 'C12-DET-06'), ...byUnitD(arts, 'C12-DET-07')]; return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfD(a)]]; } },
];

/**
 * c12.25 (checkpoint 133, brief §24): ARTIFACT-LEVEL dependencies, recorded separately from canonical-unit prerequisites.
 * `prerequisiteSectionIds` means "sections whose content may be assumed" (authoredSection.ts SequenceRules); it is
 * read by authoring checks and the admin preview, and no student-facing code locks a lesson on it.
 */
export const C12_DET_ARTIFACT_DEPENDENCIES = [
  { artifactId: 'ncert_lemh1_s4_6_1_inverse_method_lesson', assumes: 'ncert_lemh1_s4_6_consistency_lesson',
    kind: 'MAY_ASSUME_VOCABULARY' as const, canonicalEdge: { from: 'C12-DET-06', to: 'C12-DET-07', strength: 'HELPFUL' as const },
    usedIn: ['sequence.mayAssume "When a system has exactly one solution (DET-06)"', 'det07.i3 rationale (refers back to the DET-06 classification)',
      'det07.m3 feedback ("classify the system instead (DET-06)")'],
    notRequiredBecause: 'the inverse-matrix method needs only |A| ≠ 0 and A⁻¹ = adj A / |A| (DET-05); every DET-07 worked example decides existence from |A| itself',
    studentAccess: 'not gated: catalogue order places DET-06 before DET-07 as a recommended sequence only' },
] as const;

export const CH04_ORDER: string[] = [DET01_ID, DET02_ID, DET03_ID, DET04_ID, DET05A_ID, DET05B_ID, DET06_ID, DET07_ID];
export const C12_DET_SAFEGUARDS: AppliedSafeguard[] = [...C12_DET_SAFEGUARDS_B, ...C12_DET_SAFEGUARDS_C];

/** Every authored Chapter 4 artifact, in teaching order. */
export const CLASS12_DETERMINANTS_SECTIONS: readonly AuthoredSection[] = [...C12_DET_STAGE_B, ...C12_DET_STAGE_C];
