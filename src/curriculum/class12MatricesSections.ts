// ===========================================================================
// v0.84.0-c12.22 checkpoint 130 — CLASS 12 MATRICES, COMPLETION (C12-MAT-05 to C12-MAT-09).
//
// Authorized by OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION (checkpoint 130
// owner brief, section 1). This module holds the Learn artifacts for those five
// units only, built the way the pilot lessons are (pilotLesson):
//
//   * every matrix, product, transpose and check in a lesson is COMPUTED by
//     the exact matrix model (matrix.ts) — prose quotes the model's results,
//     it never types them;
//   * prose, examples and checks are original; NCERT is cited by section and
//     folio, and no textbook example is reproduced;
//   * an example is called an example and a proof a proof: a numerical check
//     of a property is never presented as its proof;
//   * status is `authored_draft`. Nothing is reviewed by a human or published.
//
// Stage B: C12-MAT-05 (multiplication) and C12-MAT-06 (its properties).
// Stage C: C12-MAT-07 (transpose), -08 (symmetric / skew-symmetric) and -09
// (invertible matrices; a supplied inverse is VERIFIED, never computed).
// ===========================================================================

import type { AuthoredSection } from './authoredSection';
import { INSPECTED, PART_I, type AppliedSafeguard, type GranularityDecision, type PL, pilotLesson } from './class12PilotSections';
import {
  type Matrix, add, bracketForm, classify, describeRows, entry, formatEntry, formatOrder, formatProductTerms, identityMatrix,
  formatLinear, isSkewSymmetric, isSymmetric, lin, matricesEqual, matrix, matrixArray, matrixFromRule, matrixProduct, multiply, orderOf,
  productEntryTerms, productOrder, q, qMul, row, scale, solveEntrywise, symbolicMatrix, symmetricSkewDecomposition, transpose, transposeSymbolic,
  tryMultiply, verifySuppliedInverse, zeroMatrix,
} from './matrix';

export const CH03 = 'ncert_lemh1_ch03';

const matSource = (sub: string, page: number, label: string, ref: string): AuthoredSection['source'] => {
  const parent = sub.split('.').slice(0, 2).join('.');
  return {
    officialChapterId: CH03,
    officialSectionId: `ncert_lemh1_s${parent.replace('.', '_')}`,
    ...(sub !== parent ? { officialSubsectionNumber: sub } : {}),
    sectionNumber: parent,
    exactTitle: parent === '3.4' ? 'Operations on Matrices' : parent === '3.5' ? 'Transpose of a Matrix'
      : parent === '3.6' ? 'Symmetric and Skew Symmetric Matrices' : 'Invertible Matrices',
    startPage: page, textbook: PART_I, inspectionDate: INSPECTED,
    sourceLabel: label, sourceReference: `${ref}; class12-source/inspection/readings/ch03.json`,
  };
};

const ord = (A: Matrix) => formatOrder(orderOf(A));
/** "[1 2; 3 4]" with true minus signs — the compact form used in prose. */
const br = (A: Matrix) => bracketForm(A);
const fmt = formatEntry;
const same = (A: Matrix, B: Matrix) => matricesEqual(A, B);
const isZeroM = (A: Matrix) => classify(A).zero;

// ===========================================================================
// STAGE B — C12-MAT-05: multiplication of matrices (NCERT §3.4.5)
// ===========================================================================
export const MAT05_ID = 'ncert_lemh1_s3_4_5_matrix_product_lesson';

/** The required example: a 2 × 3 matrix times a 3 × 2 matrix. */
export const MAT05_A = matrix([[1, 2, 3], [4, 5, 6]]);
export const MAT05_B = matrix([[7, 8], [9, 10], [11, 12]]);
export const MAT05_AB = multiply(MAT05_A, MAT05_B);
export const MAT05_BA = multiply(MAT05_B, MAT05_A);
/** Orders: two shoppers' baskets (rows) of notebooks and pens (columns); prices at two shops. */
export const MAT05_BASKET = matrix([[3, 4], [5, 2]]);
export const MAT05_PRICE1 = matrix([[40], [15]]);
export const MAT05_PRICES = matrix([[40, 35], [15, 20]]);
export const MAT05_COST1 = multiply(MAT05_BASKET, MAT05_PRICE1);
export const MAT05_COSTS = multiply(MAT05_BASKET, MAT05_PRICES);
/** Fractions and negatives. */
export const MAT05_F = matrix([[q(1, 2), -1], [2, q(1, 3)]]);
export const MAT05_G = matrix([[4, 0], [3, 6]]);
export const MAT05_FG = multiply(MAT05_F, MAT05_G);
/** A row times a column, and a column times a row. */
export const MAT05_ROW = matrix([[2, -1, 3]]);
export const MAT05_COL = matrix([[4], [0], [-2]]);
export const MAT05_ROWCOL = multiply(MAT05_ROW, MAT05_COL);
export const MAT05_COLROW = multiply(MAT05_COL, MAT05_ROW);
/** Entrywise "multiplication" is NOT the product. */
export const MAT05_E1 = matrix([[1, 2], [3, 4]]);
export const MAT05_E2 = matrix([[5, 6], [7, 8]]);
export const MAT05_E1E2 = multiply(MAT05_E1, MAT05_E2);
/** What a student who multiplies matching entries would get — computed, so the contrast is exact. */
const ENTRYWISE = (A: Matrix, B: Matrix) => matrixFromRule(A.rows, A.cols, (i, j) => qMul(entry(A, i, j), entry(B, i, j)));
export const MAT05_E1_TIMES_E2_ENTRYWISE = ENTRYWISE(MAT05_E1, MAT05_E2);
/** AA is not defined for the 2 × 3 matrix A. */
export const MAT05_AA = tryMultiply(MAT05_A, MAT05_A);

/** "3 · 35 + 4 · 20 = 105 + 80 = 185": the (i, k) entry of AB written out, every number from the model. */
export function sumOut(A: Matrix, B: Matrix, i: number, k: number): string {
  const terms = productEntryTerms(A, B, i, k);
  const prods = terms.map(([a, b]) => fmt(qMul(a, b)));
  const mid = terms.length > 1 ? ` = ${prods.join(' + ').replace(/\+ −/g, '− ')}` : '';
  return `${formatProductTerms(terms)}${mid} = ${fmt(entry(multiply(A, B), i, k))}`;
}
const t11 = formatProductTerms(productEntryTerms(MAT05_A, MAT05_B, 1, 1));
const t21 = formatProductTerms(productEntryTerms(MAT05_A, MAT05_B, 2, 1));

export const MAT05_FIG = matrixProduct('mat05_fig_rowbycol', 'A', MAT05_A, 'B', MAT05_B, {
  requireAllPanels: true,
  caption: 'Each entry of AB comes from ONE row of A and ONE column of B: multiply them entry by entry and add. Row i of A with column k of B gives the entry in row i, column k of AB.',
  altText: `Four panels for the product of A, of order ${ord(MAT05_A)}, and B, of order ${ord(MAT05_B)}, which gives AB of order ${ord(MAT05_AB)}. `
    + `Panel 1 highlights row 1 of A and column 1 of B: ${t11} = ${fmt(entry(MAT05_AB, 1, 1))}. `
    + `Panel 2 highlights row 1 of A and column 2 of B: ${fmt(entry(MAT05_AB, 1, 2))}. `
    + `Panel 3 highlights row 2 of A and column 1 of B: ${t21} = ${fmt(entry(MAT05_AB, 2, 1))}. `
    + `Panel 4 highlights row 2 of A and column 2 of B: ${fmt(entry(MAT05_AB, 2, 2))}.`,
});
export const MAT05_FIG_SHOP = matrixProduct('mat05_fig_shop', 'Q', MAT05_BASKET, 'P', MAT05_PRICES, {
  panels: [{ i: 1, k: 2 }],
  caption: `Asha’s row of quantities meets Shop 2’s column of prices: ${fmt(entry(MAT05_BASKET, 1, 1))} notebooks at ₹${fmt(entry(MAT05_PRICES, 1, 2))} and ${fmt(entry(MAT05_BASKET, 1, 2))} pens at ₹${fmt(entry(MAT05_PRICES, 2, 2))} cost ₹${fmt(entry(MAT05_COSTS, 1, 2))}.`,
  altText: `The quantities Q, of order ${ord(MAT05_BASKET)}, times the prices P, of order ${ord(MAT05_PRICES)}, give the costs QP of order ${ord(MAT05_COSTS)}. Row 1 of Q and column 2 of P are highlighted: ${sumOut(MAT05_BASKET, MAT05_PRICES, 1, 2)}.`,
});

const mat05 = pilotLesson({
  id: MAT05_ID,
  source: matSource('3.4.5', 50, '§3.4.5 Multiplication of matrices (definition, the row-by-column layout L-3.ROWBYCOL and the Remark on when AB and BA are defined)',
    'lemh103 pp17–20 (folios 50–53): §3.4.5, the motivating price example, the definition cᵢₖ = aᵢ₁ b₁ₖ + … + aᵢₙ bₙₖ, L-3.ROWBYCOL (folio 52), Example 12 and the Remark'),
  units: ['C12-MAT-05'],
  prereq: ['ncert_lemh1_s3_2_matrix_order_lesson', 'ncert_lemh1_s3_4_2_scalar_multiple_lesson'],
  assume: ['The order m × n of a matrix and the entry aᵢⱼ', 'Adding and multiplying fractions and negative numbers'],
  notIntroduce: [['Properties of the product (associativity, distributivity, non-commutativity)', 'C12-MAT-06 (§3.4.6)'], ['Transpose of a product', 'C12-MAT-07 (§3.5)']],
  goal: 'You will decide from their orders whether a product AB exists, find its order, and compute every entry of AB row by column.',
  checks: ['State the order of a matrix with 2 rows and 3 columns.', 'Work out 1 · 7 + 2 · 9 + 3 · 11.'],
  ifNot: 'Revisit the order of a matrix first: whether a product exists is decided by orders alone.',
  vocab: [
    ['product AB', 'For A of order m × n and B of order n × p, the m × p matrix whose entry in row i, column k is aᵢ₁ b₁ₖ + aᵢ₂ b₂ₖ + … + aᵢₙ bₙₖ.'],
    ['row-by-column', 'The way each entry of AB is made: one row of A is paired, entry by entry, with one column of B, and the products are added.'],
    ['conformable (for AB)', 'A and B can be multiplied in the order AB: the number of columns of A equals the number of rows of B.'],
  ],
  expl: [
    'Multiplying two matrices is NOT done position by position. The product is built from rows of the first matrix and columns of the second. To find the entry in row i, column k of AB, take row i of A and column k of B, multiply their entries in order — first with first, second with second, and so on — and add the results.',
    `For this to work, a row of A and a column of B must have the same number of entries. A row of A has as many entries as A has columns; a column of B has as many entries as B has rows. So AB is defined only when the number of columns of A equals the number of rows of B. If A is m × n and B is n × p, then AB is m × p: the matching inner numbers disappear, the outer numbers give the order.`,
    `Take A = ${br(MAT05_A)}, of order ${ord(MAT05_A)}, and B = ${br(MAT05_B)}, of order ${ord(MAT05_B)}. A has 3 columns and B has 3 rows, so AB exists, and its order is ${ord(MAT05_AB)}. Its entry in row 1, column 1 is ${t11} = ${fmt(entry(MAT05_AB, 1, 1))}. Doing the same for each row of A and each column of B gives AB = ${br(MAT05_AB)}.`,
    `A product can exist in one order and not the other, and when both exist they need not even have the same order. Here BA also exists (B has 2 columns and A has 2 rows), but BA is ${ord(MAT05_BA)}: BA = ${br(MAT05_BA)}. And AA does not exist at all: A has 3 columns but only 2 rows${MAT05_AA.ok ? ' (CHECK FAILED)' : ''}. A matrix is never turned on its side or padded to make a product fit; if the inner numbers differ, the product is simply not defined.`,
    `Rows and columns have meaning, which is why the rule is built this way. If Q = ${br(MAT05_BASKET)} lists what two shoppers buy (rows: Asha, Ravi; columns: notebooks, pens) and P = ${br(MAT05_PRICES)} lists prices (rows: notebook, pen; columns: Shop 1, Shop 2), then each shopper’s row meets each shop’s column, and QP = ${br(MAT05_COSTS)} gives every shopper’s bill at every shop. The inner dimension — the items — is what is matched and summed away.`,
    `The same rule covers every shape. A 1 × 3 row times a 3 × 1 column is a 1 × 1 matrix: ${br(MAT05_ROW)} times ${br(MAT05_COL)} is ${br(MAT05_ROWCOL)}. A 3 × 1 column times a 1 × 3 row is a 3 × 3 matrix: ${br(MAT05_COLROW)}. The number of entries does not decide anything; only the orders do.`,
  ],
  rep: ['The row-by-column layout (L-3.ROWBYCOL): for each entry of AB, the row of A and the column of B it comes from are highlighted, with the sum written out'],
  representationFamilies: ['matrix:row-by-column' as never],
  visuals: [MAT05_FIG, MAT05_FIG_SHOP] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat05.we1', prompt: `Find AB for A = ${br(MAT05_A)} and B = ${br(MAT05_B)}.`, visualRef: 'mat05_fig_rowbycol',
      steps: [
        [`A is ${ord(MAT05_A)} and B is ${ord(MAT05_B)}: the inner numbers are both 3, so AB exists and is ${ord(MAT05_AB)}.`, 'Check the orders before computing anything.'],
        [`Row 1 of A with column 1 of B: ${t11} = ${fmt(entry(MAT05_AB, 1, 1))}. Row 1 with column 2: ${formatProductTerms(productEntryTerms(MAT05_A, MAT05_B, 1, 2))} = ${fmt(entry(MAT05_AB, 1, 2))}.`, 'Row 1 of A makes row 1 of AB.'],
        [`Row 2 of A with column 1 of B: ${t21} = ${fmt(entry(MAT05_AB, 2, 1))}. Row 2 with column 2: ${formatProductTerms(productEntryTerms(MAT05_A, MAT05_B, 2, 2))} = ${fmt(entry(MAT05_AB, 2, 2))}.`, 'Row 2 of A makes row 2 of AB.'],
      ],
      answer: `AB = ${br(MAT05_AB)}, of order ${ord(MAT05_AB)}.` },
    { id: 'mat05.we2', prompt: `Two shoppers buy Q = ${br(MAT05_BASKET)} (rows Asha and Ravi; columns notebooks and pens). Prices are P = ${br(MAT05_PRICES)} (rows notebook and pen; columns Shop 1 and Shop 2). Find QP and say what its entries mean.`, visualRef: 'mat05_fig_shop',
      steps: [
        [`Q is ${ord(MAT05_BASKET)} and P is ${ord(MAT05_PRICES)}: QP exists and is ${ord(MAT05_COSTS)}.`, 'Q has a column per item; P has a row per item. The items are matched.'],
        [`Asha at Shop 1: ${sumOut(MAT05_BASKET, MAT05_PRICES, 1, 1)}; Asha at Shop 2: ${sumOut(MAT05_BASKET, MAT05_PRICES, 1, 2)}.`, 'Row 1 (Asha) with each shop’s column.'],
        [`Ravi at Shop 1: ${sumOut(MAT05_BASKET, MAT05_PRICES, 2, 1)}; Ravi at Shop 2: ${sumOut(MAT05_BASKET, MAT05_PRICES, 2, 2)}.`, 'Row 2 (Ravi) with each column.'],
      ],
      answer: `QP = ${br(MAT05_COSTS)}: row = shopper, column = shop, entry = that shopper’s bill in rupees at that shop.` },
    { id: 'mat05.we3', prompt: `Find FG for F = ${br(MAT05_F)} and G = ${br(MAT05_G)}.`,
      steps: [
        ['Both are 2 × 2, so FG exists and is 2 × 2.', 'Square matrices of the same order can always be multiplied.'],
        [`Row 1 of F: ${formatProductTerms(productEntryTerms(MAT05_F, MAT05_G, 1, 1))} = ${fmt(entry(MAT05_FG, 1, 1))}; ${formatProductTerms(productEntryTerms(MAT05_F, MAT05_G, 1, 2))} = ${fmt(entry(MAT05_FG, 1, 2))}.`, 'A negative factor is written in brackets so its sign is not lost.'],
        [`Row 2 of F: ${formatProductTerms(productEntryTerms(MAT05_F, MAT05_G, 2, 1))} = ${fmt(entry(MAT05_FG, 2, 1))}; ${formatProductTerms(productEntryTerms(MAT05_F, MAT05_G, 2, 2))} = ${fmt(entry(MAT05_FG, 2, 2))}.`, 'Fractions are kept exact: (1/3) · 6 = 2.'],
      ],
      answer: `FG = ${br(MAT05_FG)}.` },
    { id: 'mat05.we4', prompt: `A = ${br(MAT05_A)} is ${ord(MAT05_A)}. Is AA defined? Is AB defined for B = ${br(MAT05_B)}, and is BA?`,
      steps: [
        ['AA needs the columns of A (3) to equal the rows of A (2). They do not.', 'Compare the inner numbers: (2 × 3)(2 × 3).'],
        [`AB: (2 × 3)(3 × 2) — inner numbers 3 and 3 agree, so AB is ${ord(MAT05_AB)}. BA: (3 × 2)(2 × 3) — inner numbers 2 and 2 agree, so BA is ${ord(MAT05_BA)}.`, 'The outer numbers give the order of the product.'],
      ],
      answer: `AA is not defined. AB is defined (${ord(MAT05_AB)}) and BA is defined (${ord(MAT05_BA)}); they are matrices of different orders.` },
  ],
  g: [
    { id: 'mat05.g1', prompt: 'A is 3 × 4 and B is 4 × 2. Is AB defined, and what is its order?', hint: 'Compare the inner numbers; read the outer ones.', answer: `Yes; ${formatOrder(productOrder({ rows: 3, cols: 4 }, { rows: 4, cols: 2 })!)}.`, why: 'A has 4 columns and B has 4 rows, so each row of A pairs with each column of B. The product has A’s 3 rows and B’s 2 columns.' },
    { id: 'mat05.g2', prompt: `Find the entry in row 2, column 2 of QP for the shoppers above.`, hint: 'Ravi’s row meets Shop 2’s column.', answer: `${fmt(entry(MAT05_COSTS, 2, 2))}.`, why: `${sumOut(MAT05_BASKET, MAT05_PRICES, 2, 2)}: Ravi’s bill at Shop 2.` },
    { id: 'mat05.g3', prompt: `Find ${br(MAT05_ROW)} times ${br(MAT05_COL)}.`, hint: 'A 1 × 3 row times a 3 × 1 column has one entry.', answer: `${br(MAT05_ROWCOL)}.`, why: `${sumOut(MAT05_ROW, MAT05_COL, 1, 1)}, a 1 × 1 matrix.` },
  ],
  i: [
    { id: 'mat05.i1', prompt: `Compute ${br(MAT05_E1)} times ${br(MAT05_E2)}.`, answer: `${br(MAT05_E1E2)}.`, why: `Row by column: ${[[1, 1], [1, 2], [2, 1], [2, 2]].map(([i, k]) => sumOut(MAT05_E1, MAT05_E2, i, k)).join('; ')}. Multiplying matching entries would give ${br(MAT05_E1_TIMES_E2_ENTRYWISE)}, which is NOT the product.` },
    { id: 'mat05.i2', prompt: 'A is 2 × 5. For which orders of B is AB defined?', answer: 'Any order 5 × p, for p = 1, 2, 3, …', why: 'Only the number of rows of B is fixed (it must equal 5, the number of columns of A); B can have any number of columns.' },
    { id: 'mat05.i3', prompt: `Find ${br(MAT05_COL)} times ${br(MAT05_ROW)}. What is its order?`, answer: `${br(MAT05_COLROW)}, of order ${ord(MAT05_COLROW)}.`, why: 'A 3 × 1 column times a 1 × 3 row: the inner numbers are 1 and 1, and the outer numbers give 3 × 3. Each entry is a single product.' },
    { id: 'mat05.i4', prompt: 'A 2 × 3 matrix and a 3 × 2 matrix both have 6 entries. Does that decide whether their product exists?', answer: 'No. The orders decide it.', why: 'A 2 × 3 matrix times another 2 × 3 matrix has 6 entries in each and is still not defined; what matters is that columns of the first equal rows of the second.' },
  ],
  td: [
    { id: 'mat05.td1', prompt: 'Why is the product defined row by column instead of position by position, like addition?',
      reasoning: 'Because the row-by-column rule is what makes a product of matrices mean something. In the shopping example, a shopper’s row lists amounts of each item and a shop’s column lists the price of each item; the bill is exactly “amount times price, added over the items”. The same pattern — combine across a shared middle index and add — is what makes matrix products describe substitutions and combined transformations later. A position-by-position product would only multiply numbers that happen to sit in the same place, and it would not combine information across rows and columns at all.' },
  ],
  summary: 'AB is defined exactly when the number of columns of A equals the number of rows of B; then (m × n)(n × p) is m × p. The entry in row i, column k of AB is row i of A times column k of B, entry by entry, added up. AB may exist when BA does not, and when both exist they may have different orders.',
  next: 'Next you will see which laws of multiplication of numbers still hold for matrices — and which do not.',
  t: ['Decide whether AB exists from the orders and compute every entry row by column.', ['Order of a matrix (MAT-01)', 'Scalar multiples and sums (MAT-04)'], ['"inner numbers match, outer numbers give the order"', '"row of the first, column of the second"'],
    ['Insist that students write the two orders before any arithmetic; most errors come from multiplying matrices that are not conformable.', 'Use the panel layout: trace row i with one finger and column k with the other.', 'The required example is a 2 × 3 times a 3 × 2, so that AB and BA have different orders from the start.'],
    ['Give A (2 × 3) and B (2 × 3): ask whether AB exists before anything is computed.'], ['Colour the active row and column before writing the sum.'],
    ['Ask for a matrix B with AB defined but BA not defined, for A of order 2 × 3.']],
  objectives: [
    { unitId: 'C12-MAT-05', objective: 'Decide from the orders whether AB is defined and state its order', requirements: ['II.1#09.a'], explanationIdx: [1, 3, 5], workedExampleIds: ['mat05.we4'], checkIds: ['mat05.g1', 'mat05.i2', 'mat05.i4'] },
    { unitId: 'C12-MAT-05', objective: 'Compute the product row by column, with integer, fractional and negative entries', requirements: ['II.1#09.a'], explanationIdx: [0, 2, 4], workedExampleIds: ['mat05.we1', 'mat05.we2', 'mat05.we3'], checkIds: ['mat05.g2', 'mat05.g3', 'mat05.i1', 'mat05.i3'] },
  ],
  mistakes: [
    { id: 'mat05.m1', misconception: 'Multiplying matrices entry by entry, like addition.', feedback: 'Each entry of AB is a whole row of A times a whole column of B, added up.' },
    { id: 'mat05.m2', misconception: 'Multiplying whenever the two matrices have the same order, or the same number of entries.', feedback: 'Only one thing decides it: the number of columns of A must equal the number of rows of B.' },
    { id: 'mat05.m3', misconception: 'Reading the order of AB from the inner numbers.', feedback: 'The inner numbers must agree and then disappear; the product has the rows of A and the columns of B.' },
    { id: 'mat05.m4', misconception: 'Assuming that if AB exists, so does BA, with the same order.', feedback: 'BA needs the columns of B to equal the rows of A; and a 2 × 3 times a 3 × 2 gives 2 × 2 one way and 3 × 3 the other.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE B — C12-MAT-06: properties of multiplication (NCERT §3.4.6, with the
// non-commutativity and zero-product discussion that ends §3.4.5)
// ===========================================================================
export const MAT06_ID = 'ncert_lemh1_s3_4_6_product_properties_lesson';

// Square 2 × 2 pairs (CBSE: zero-divisor examples are restricted to square matrices of order 2)
export const MAT06_P = matrix([[2, 1], [0, 3]]);
export const MAT06_Q = matrix([[1, 0], [4, 1]]);
export const MAT06_R = matrix([[2, 0], [1, -1]]);
export const MAT06_PQ = multiply(MAT06_P, MAT06_Q);
export const MAT06_QP = multiply(MAT06_Q, MAT06_P);
/** The required zero product. */
export const MAT06_Z1 = matrix([[1, 0], [0, 0]]);
export const MAT06_Z2 = matrix([[0, 0], [0, 1]]);
export const MAT06_Z1Z2 = multiply(MAT06_Z1, MAT06_Z2);
/** AB = O but BA ≠ O. */
export const MAT06_N1 = matrix([[0, 1], [0, 0]]);
export const MAT06_N2 = matrix([[1, 0], [0, 0]]);
export const MAT06_N1N2 = multiply(MAT06_N1, MAT06_N2);
export const MAT06_N2N1 = multiply(MAT06_N2, MAT06_N1);
/** No cancellation: Z1·X = Z1·Y with X ≠ Y. */
export const MAT06_X = matrix([[2, 3], [5, 7]]);
export const MAT06_Y = matrix([[2, 3], [-1, 4]]);
/** Commuting cases. */
export const MAT06_D1 = matrix([[2, 0], [0, -3]]);
export const MAT06_D2 = matrix([[5, 0], [0, q(1, 2)]]);
export const MAT06_P2 = multiply(MAT06_P, MAT06_P);
/** The identity with a rectangular matrix. */
export const MAT06_RECT = matrix([[1, -2, 0], [3, 1, 4]]);
/** Orders for the four cases: (a) AB defined, BA not; (b) both defined, different orders. */
export const MAT06_A23 = matrix([[1, 0, 2], [-1, 3, 1]]);
export const MAT06_C31 = matrix([[2], [1], [0]]);
export const MAT06_B32 = matrix([[1, 2], [0, 1], [3, -1]]);

export const MAT06_FIG_ZERO = matrixProduct('mat06_fig_zero', 'A', MAT06_Z1, 'B', MAT06_Z2, {
  caption: 'Neither A nor B is the zero matrix, yet every row of A meets every column of B in a sum that is 0, so AB = O.',
  altText: `Four panels for A = ${br(MAT06_Z1)} times B = ${br(MAT06_Z2)}, both of order ${ord(MAT06_Z1)}, giving AB of order ${ord(MAT06_Z1Z2)}. In every panel the highlighted row of A and column of B never have nonzero entries in the same place, so each entry of AB is 0: AB is the 2 × 2 zero matrix${isZeroM(MAT06_Z1Z2) ? '' : ' (CHECK FAILED)'}.`,
});
export const MAT06_FIG_PQ = matrixArray('mat06_fig_pq', 'M', MAT06_PQ, {
  caption: `PQ = ${br(MAT06_PQ)}. Compare QP = ${br(MAT06_QP)}: the same two matrices, multiplied in the other order, give a different matrix.`,
  altText: `The matrix M = PQ of order ${ord(MAT06_PQ)} with ${describeRows(MAT06_PQ)}. The caption compares it with QP, which has ${describeRows(MAT06_QP)}.`,
});

const mat06 = pilotLesson({
  id: MAT06_ID,
  source: matSource('3.4.6', 54, '§3.4.6 Properties of multiplication of matrices, with the non-commutativity and zero-product discussion that ends §3.4.5',
    'lemh103 pp20–24 (folios 53–57): the Remark and Examples 13–15 at the end of §3.4.5 (non-commutativity, diagonal matrices, a zero product); §3.4.6 (associative, distributive, identity), Examples 16–18'),
  units: ['C12-MAT-06'],
  prereq: [MAT05_ID],
  assume: ['Computing AB row by column, and deciding whether it exists'],
  notIntroduce: [['Inverse of a matrix', 'C12-MAT-09 (§3.7)'], ['Determinants', 'Chapter 4']],
  goal: 'You will use the laws that matrix multiplication does obey (associative, distributive, identity, scalars) and recognise the two familiar laws it breaks: AB need not equal BA, and AB = O does not force A = O or B = O.',
  checks: ['Compute a 2 × 2 product row by column.', 'Say when AB is defined.'], ifNot: 'Revisit the product lesson: every property here is about products you can already compute.',
  vocab: [
    ['commute', 'A and B commute when AB and BA are both defined and AB = BA.'],
    ['identity matrix Iₙ', 'The n × n matrix with 1 on the diagonal and 0 elsewhere; Iₘ A = A = A Iₙ for every m × n matrix A.'],
    ['zero matrix O', 'A matrix with every entry 0. A product can be O although neither factor is O.'],
    ['A², A³', 'For a SQUARE matrix A, A² = AA and A³ = AAA: repeated products, not squares of the entries.'],
  ],
  expl: [
    `With numbers, ab = ba always. With matrices, the order of the factors matters, in four different ways. (a) A product can exist in one order only: K = ${br(MAT06_A23)} (${ord(MAT06_A23)}) times C = ${br(MAT06_C31)} (${ord(MAT06_C31)}) is defined, but CK is (3 × 1)(2 × 3) — not defined${tryMultiply(MAT06_A23, MAT06_C31).ok && !tryMultiply(MAT06_C31, MAT06_A23).ok ? '' : ' (CHECK FAILED)'}. (b) Both can exist with different orders: for K and L = ${br(MAT06_B32)} (${ord(MAT06_B32)}), KL is ${ord(multiply(MAT06_A23, MAT06_B32))} and LK is ${ord(multiply(MAT06_B32, MAT06_A23))}. (c) Both can exist with the same order and still differ: for P = ${br(MAT06_P)} and Q = ${br(MAT06_Q)}, PQ = ${br(MAT06_PQ)} but QP = ${br(MAT06_QP)}. (d) And sometimes AB = BA does hold — so the honest statement is "AB need not equal BA", not "AB never equals BA".`,
    `Some pairs do commute. Every square matrix commutes with the identity of its order and with itself. Two diagonal matrices of the same order commute: ${br(MAT06_D1)} and ${br(MAT06_D2)} give ${br(multiply(MAT06_D1, MAT06_D2))} in either order${same(multiply(MAT06_D1, MAT06_D2), multiply(MAT06_D2, MAT06_D1)) ? '' : ' (CHECK FAILED)'}. And a square matrix commutes with its own powers: P · P² = P² · P${same(multiply(MAT06_P, MAT06_P2), multiply(MAT06_P2, MAT06_P)) ? '' : ' (CHECK FAILED)'}.`,
    `The second surprise is the zero product. Every zero-product example in this lesson is a square matrix of order 2, as the CBSE syllabus asks. For A = ${br(MAT06_Z1)} and B = ${br(MAT06_Z2)}, neither matrix is O, yet AB = ${br(MAT06_Z1Z2)} = O. With numbers, ab = 0 forces a = 0 or b = 0; with matrices it does not. And AB = O does not even give BA = O: for E = ${br(MAT06_N1)} and F = ${br(MAT06_N2)}, EF = ${br(MAT06_N1N2)} but FE = ${br(MAT06_N2N1)}.`,
    `So there is no cancellation law. A · X = A · Y does not let you cancel A: with A = ${br(MAT06_Z1)}, X = ${br(MAT06_X)} and Y = ${br(MAT06_Y)}, both AX and AY equal ${br(multiply(MAT06_Z1, MAT06_X))}${same(multiply(MAT06_Z1, MAT06_X), multiply(MAT06_Z1, MAT06_Y)) ? '' : ' (CHECK FAILED)'}, yet X ≠ Y. Do not "divide" by a matrix.`,
    'The laws that DO hold, whenever the products involved are defined: (AB)C = A(BC) (associative); A(B + C) = AB + AC and (A + B)C = AC + BC (distributive); k(AB) = (kA)B = A(kB) for a scalar k; and Iₘ A = A = A Iₙ for A of order m × n. Note the two different identities when A is not square: a 2 × 3 matrix needs I₂ on the left and I₃ on the right.',
    'Examples check a law; they do not prove it. One distributive law can be proved directly from the definition: the entry in row i, column k of A(B + C) is aᵢ₁(b₁ₖ + c₁ₖ) + … + aᵢₙ(bₙₖ + cₙₖ), and expanding each bracket regroups it as (aᵢ₁ b₁ₖ + … + aᵢₙ bₙₖ) + (aᵢ₁ c₁ₖ + … + aᵢₙ cₙₖ), the (i, k) entry of AB + AC. The identity laws are proved the same way: row i of Iₘ has a single 1, in position i, so row i of Iₘ A is row i of A; and column k of Iₙ has a single 1, in position k, so column k of A Iₙ is column k of A. Associativity is true in general, but its proof (re-ordering a double sum) is beyond this lesson: here it is only checked on examples, and the textbook states it without proof.',
  ],
  rep: ['The row-by-column layout applied to a zero product: every panel shows a highlighted row and column whose sum is 0', 'A product matrix set beside the product in the other order'],
  representationFamilies: ['matrix:row-by-column' as never, 'matrix:array' as never],
  visuals: [MAT06_FIG_ZERO, MAT06_FIG_PQ] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat06.we1', prompt: `For P = ${br(MAT06_P)} and Q = ${br(MAT06_Q)}, find PQ and QP. Do P and Q commute?`, visualRef: 'mat06_fig_pq',
      steps: [
        [`PQ: row 1 of P with each column of Q gives ${formatProductTerms(productEntryTerms(MAT06_P, MAT06_Q, 1, 1))} = ${fmt(entry(MAT06_PQ, 1, 1))} and ${fmt(entry(MAT06_PQ, 1, 2))}; row 2 gives ${fmt(entry(MAT06_PQ, 2, 1))} and ${fmt(entry(MAT06_PQ, 2, 2))}. So PQ = ${br(MAT06_PQ)}.`, 'Row by column, in the order P then Q.'],
        [`QP: row 1 of Q with each column of P gives ${fmt(entry(MAT06_QP, 1, 1))} and ${fmt(entry(MAT06_QP, 1, 2))}; row 2 gives ${fmt(entry(MAT06_QP, 2, 1))} and ${fmt(entry(MAT06_QP, 2, 2))}. So QP = ${br(MAT06_QP)}.`, 'Now the rows come from Q.'],
        [`The two products ${same(MAT06_PQ, MAT06_QP) ? 'are equal' : 'differ'}.`, 'One unequal pair is enough to show that multiplication is not commutative.'],
      ],
      answer: `PQ = ${br(MAT06_PQ)} and QP = ${br(MAT06_QP)}: P and Q do not commute.` },
    { id: 'mat06.we2', prompt: `Show that A = ${br(MAT06_Z1)} and B = ${br(MAT06_Z2)} are not zero matrices, but AB = O.`, visualRef: 'mat06_fig_zero',
      steps: [
        ['A has a 1 in row 1, column 1, and B has a 1 in row 2, column 2; neither is O.', 'One nonzero entry is enough.'],
        [`Row 1 of A is (1, 0). Each column of B starts with 0, so each entry of row 1 of AB is 1 · 0 + 0 · (its second entry) = 0.`, 'The 1 in A’s row meets a 0 in every column of B.'],
        ['Row 2 of A is (0, 0), so row 2 of AB is 0 as well.', 'A zero row of A always gives a zero row of AB.'],
      ],
      answer: `AB = ${br(MAT06_Z1Z2)} = O, although A ≠ O and B ≠ O.` },
    { id: 'mat06.we3', prompt: `Check (PQ)R = P(QR) and P(Q + R) = PQ + PR for P, Q above and R = ${br(MAT06_R)}.`,
      steps: [
        [`(PQ)R = ${br(MAT06_PQ)} · R = ${br(multiply(MAT06_PQ, MAT06_R))}; P(QR) = P · ${br(multiply(MAT06_Q, MAT06_R))} = ${br(multiply(MAT06_P, multiply(MAT06_Q, MAT06_R)))}.`, 'Group the product two ways; the order P, Q, R is never changed.'],
        [`P(Q + R) = P · ${br(add(MAT06_Q, MAT06_R))} = ${br(multiply(MAT06_P, add(MAT06_Q, MAT06_R)))}; PQ + PR = ${br(add(MAT06_PQ, multiply(MAT06_P, MAT06_R)))}.`, 'Distribute P over the sum, keeping P on the left.'],
        ['Both pairs agree. This checks the two laws for these matrices; it is not a proof for all matrices.', 'A check is an example; the proof is general.'],
      ],
      answer: `(PQ)R = P(QR) = ${br(multiply(MAT06_PQ, MAT06_R))} and P(Q + R) = PQ + PR = ${br(multiply(MAT06_P, add(MAT06_Q, MAT06_R)))}.` },
    { id: 'mat06.we4', prompt: `For the 2 × 3 matrix A = ${br(MAT06_RECT)}, which identity matrices give I·A = A and A·I = A?`,
      steps: [
        ['On the left, I must have as many columns as A has rows: I₂.', 'I₂ (2 × 2) times A (2 × 3) is 2 × 3.'],
        ['On the right, I must have as many rows as A has columns: I₃.', 'A (2 × 3) times I₃ (3 × 3) is 2 × 3.'],
        [`I₂A = ${br(multiply(identityMatrix(2), MAT06_RECT))} and AI₃ = ${br(multiply(MAT06_RECT, identityMatrix(3)))}: both equal A. I₃A and AI₂ are not even defined.`, 'For a rectangular matrix the two identities have different orders.'],
      ],
      answer: 'I₂A = A = AI₃: two different identity matrices.' },
  ],
  g: [
    { id: 'mat06.g1', prompt: 'A is 2 × 3 and B is 3 × 2. What are the orders of AB and BA? Can AB = BA?', hint: 'Read the outer numbers each way round.', answer: 'AB is 2 × 2 and BA is 3 × 3, so AB = BA is impossible.', why: 'Matrices of different orders are never equal, so these two products can never be equal.' },
    { id: 'mat06.g2', prompt: `Compute EF and FE for E = ${br(MAT06_N1)} and F = ${br(MAT06_N2)}.`, hint: 'Row by column, in each order.', answer: `EF = ${br(MAT06_N1N2)} = O and FE = ${br(MAT06_N2N1)}.`, why: 'A zero product in one order says nothing about the other order.' },
    { id: 'mat06.g3', prompt: `Find P² for P = ${br(MAT06_P)}.`, hint: 'P² means P times P, row by column.', answer: `${br(MAT06_P2)}.`, why: `P² = PP. Squaring each entry would give ${br(matrixFromRule(2, 2, (i, j) => qMul(entry(MAT06_P, i, j), entry(MAT06_P, i, j))))}, which is not P².` },
  ],
  i: [
    { id: 'mat06.i1', prompt: `Do D = ${br(MAT06_D1)} and E = ${br(MAT06_D2)} commute?`, answer: `Yes: DE = ED = ${br(multiply(MAT06_D1, MAT06_D2))}.`, why: 'For diagonal matrices each product simply multiplies the matching diagonal entries, and those numbers commute.' },
    { id: 'mat06.i2', prompt: `A = ${br(MAT06_Z1)}, X = ${br(MAT06_X)}, Y = ${br(MAT06_Y)}. Compute AX and AY. May you conclude X = Y?`, answer: `AX = AY = ${br(multiply(MAT06_Z1, MAT06_X))}, but X ≠ Y, so no.`, why: 'Matrices have no cancellation law: A has no "reciprocal" that would undo it, so AX = AY does not give X = Y.' },
    { id: 'mat06.i3', prompt: 'True or false: if A and B are 2 × 2 matrices with AB = O, then A = O or B = O.', answer: 'False.', why: `A = ${br(MAT06_Z1)} and B = ${br(MAT06_Z2)} are both nonzero and AB = O.` },
    { id: 'mat06.i4', prompt: 'For a scalar k and conformable A, B, write two other expressions equal to k(AB).', answer: '(kA)B and A(kB).', why: 'A scalar multiplies every term of every row-by-column sum, so it can be applied to either factor.' },
  ],
  td: [
    { id: 'mat06.td1', prompt: 'A classmate checks AB = BA for one pair of 2 × 2 matrices and concludes that matrix multiplication is commutative. A second classmate finds one pair with AB ≠ BA and concludes that AB = BA never happens. Who is right?',
      reasoning: 'Neither conclusion follows. A general law ("for ALL A and B, AB = BA") is refuted by a single counterexample, so the second classmate’s pair shows that multiplication is not commutative — but it does not show that every pair fails. Some pairs do commute: any matrix with the identity of its order, any square matrix with itself, two diagonal matrices of the same order. One example can disprove a universal statement; it can never prove one, and it cannot show that something never happens.' },
  ],
  summary: 'Matrix multiplication is associative and distributive over addition, it works with scalars, and Iₘ A = A = A Iₙ. It is NOT commutative: BA may be undefined, of another order, or a different matrix — though some pairs do commute. A product can be O with neither factor O (shown here only with 2 × 2 matrices), so there is no cancellation law.',
  next: 'Next you will turn a matrix on its side — the transpose — and see how it treats a product.',
  t: ['Use the laws of matrix multiplication and the two failures: non-commutativity and zero products.', ['Computing AB (MAT-05)'], ['"order matters"', '"AB = O does not mean A = O or B = O"'],
    ['Teach the four cases of AB versus BA explicitly; do not teach that AB can never equal BA.', 'Keep every zero-product example 2 × 2, as CBSE specifies (II.1#11).', 'Separate the three kinds of argument: an example, a counterexample, and a proof from the definition.'],
    ['Ask for two nonzero 2 × 2 matrices whose product is O.'], ['Have students mark which factor is on the left in every distributive law.'],
    ['Ask why I₂ and I₃ are both needed for a 2 × 3 matrix.']],
  objectives: [
    { unitId: 'C12-MAT-06', objective: 'Use the associative, distributive, scalar and identity properties of the product', requirements: ['II.1#09.b'], explanationIdx: [4, 5], workedExampleIds: ['mat06.we3', 'mat06.we4'], checkIds: ['mat06.i4', 'mat06.g3'] },
    { unitId: 'C12-MAT-06', objective: 'Show by example that matrix multiplication is not commutative, and recognise the cases where AB = BA', requirements: ['II.1#10.a'], explanationIdx: [0, 1], workedExampleIds: ['mat06.we1'], checkIds: ['mat06.g1', 'mat06.i1', 'mat06.td1'] },
    { unitId: 'C12-MAT-06', objective: 'Give nonzero 2 × 2 matrices A, B with AB = O, and explain why there is no cancellation law', requirements: ['II.1#11.a', 'II.1#11.b'], explanationIdx: [2, 3], workedExampleIds: ['mat06.we2'], checkIds: ['mat06.g2', 'mat06.i2', 'mat06.i3'] },
  ],
  mistakes: [
    { id: 'mat06.m1', misconception: 'Assuming AB = BA, as with numbers.', feedback: 'Order matters: BA may not exist, may have another order, or may be a different matrix.' },
    { id: 'mat06.m2', misconception: 'Believing that AB can never equal BA.', feedback: 'Some pairs commute — a matrix with I, with itself, two diagonal matrices. "Need not" is not "never".' },
    { id: 'mat06.m3', misconception: 'Concluding A = O or B = O from AB = O.', feedback: `${br(MAT06_Z1)} times ${br(MAT06_Z2)} is O although neither factor is O.` },
    { id: 'mat06.m4', misconception: 'Cancelling a matrix: from AX = AY concluding X = Y.', feedback: 'There is no cancellation law for matrices; a counterexample exists already for 2 × 2 matrices.' },
    { id: 'mat06.m5', misconception: 'Reading A² as the matrix of squared entries.', feedback: 'A² = AA, a row-by-column product, defined only for a square A.' },
  ],
} as unknown as PL);

export const C12_MAT_STAGE_B: AuthoredSection[] = [mat05, mat06];

export const C12_MAT_SAFEGUARDS_B: AppliedSafeguard[] = [
  { unitId: 'C12-MAT-05', type: 'DOMAIN_RESTRICTION', ref: 'C12-MAT-05', artifactId: MAT05_ID, appliedAs: 'TEXT',
    evidence: 'AB is defined only when the number of columns of A equals the number of rows of B',
    note: 'stated in the explanation and enforced by tryMultiply, which returns INCOMPATIBLE_ORDER and never transposes or pads' },
  { unitId: 'C12-MAT-05', type: 'REQUIRED_REPRESENTATION', ref: 'L-3.ROWBYCOL', artifactId: MAT05_ID, appliedAs: 'VISUAL', evidence: 'mat05_fig_rowbycol',
    note: 'a verified equivalent of the four-panel layout: each panel highlights row i of A and column k of B, writes out the sum and highlights entry (i, k) of AB, all computed by the model' },
  { unitId: 'C12-MAT-05', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew', artifactId: MAT05_ID,
    appliedAs: 'MODEL', evidence: 'matrix: multiply, tryMultiply, productOrder, productEntryTerms, productEntry',
    note: 'exact row-by-column accumulation (rSumOfProducts): one conversion after the whole sum; an unrepresentable entry is refused, never rounded' },
  { unitId: 'C12-MAT-06', type: 'DOMAIN_RESTRICTION', ref: 'C12-MAT-06', artifactId: MAT06_ID, appliedAs: 'TEXT',
    evidence: 'Every zero-product example in this lesson is a square matrix of order 2, as the CBSE syllabus asks',
    note: 'every zero-product and cancellation example is 2 × 2; a test checks the orders of the lesson’s zero-divisor matrices' },
  { unitId: 'C12-MAT-06', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew', artifactId: MAT06_ID,
    appliedAs: 'MODEL', evidence: 'matrix: multiply, matricesEqual, identityMatrix, classify, add, scale',
    note: 'every product, comparison and law in the lesson is computed; no property is asserted from a typed matrix' },
];

// ===========================================================================
// STAGE C — C12-MAT-07: transpose of a matrix and its properties (NCERT §3.5)
// ===========================================================================
export const MAT07_ID = 'ncert_lemh1_s3_5_transpose_lesson';

export const MAT07_A = matrix([[2, -1, 0], [q(1, 2), 3, 4]]);
export const MAT07_AT = transpose(MAT07_A);
export const MAT07_B = matrix([[1, 0, -2], [3, 5, 1]]);
export const MAT07_P = matrix([[1, 2], [0, -1]]);
export const MAT07_Q = matrix([[3, 1], [2, 4]]);
export const MAT07_PQ = multiply(MAT07_P, MAT07_Q);
/** A column times a row: (CD)′ = D′C′ is 3 × 3, while C′D′ is 1 × 1. */
export const MAT07_C = matrix([[1], [-2], [3]]);
export const MAT07_D = matrix([[2, 0, -1]]);
/** K′L′ is not even defined. */
export const MAT07_K = matrix([[1, 2, 3], [4, 5, 6]]);
export const MAT07_L = matrix([[1], [0], [-1]]);

export const MAT07_FIG_A = matrixArray('mat07_fig_a', 'A', MAT07_A, {
  highlightRow: 1,
  caption: 'A, with row 1 highlighted. In the transpose this row becomes column 1.',
  altText: `The matrix A of order ${ord(MAT07_A)} with ${describeRows(MAT07_A)}. Row 1 is highlighted.`,
});
export const MAT07_FIG_AT = matrixArray('mat07_fig_at', 'T', MAT07_AT, {
  highlightColumn: 1,
  caption: `T = A′, of order ${ord(MAT07_AT)}: row 1 of A is now column 1, and every entry aᵢⱼ has moved to row j, column i.`,
  altText: `The matrix T = A′ of order ${ord(MAT07_AT)} with ${describeRows(MAT07_AT)}. Column 1 is highlighted: it holds row 1 of A.`,
});

const mat07 = pilotLesson({
  id: MAT07_ID,
  source: matSource('3.5', 61, '§3.5 Transpose of a matrix (Definition 3) with §3.5.1 properties of the transpose',
    'lemh103 pp28–30 (folios 61–63): §3.5 Definition 3, §3.5.1 (properties stated without proof), Examples 20–21'),
  units: ['C12-MAT-07'],
  prereq: [MAT05_ID],
  assume: ['Order and entries of a matrix', 'Computing AB row by column'],
  notIntroduce: [['Symmetric and skew-symmetric matrices', 'C12-MAT-08 (§3.6)']],
  goal: 'You will form the transpose A′ of a matrix and use its four properties, including the order reversal (AB)′ = B′A′.',
  checks: ['How many rows and how many columns does a 2 × 3 matrix have?', 'Compute a 2 × 2 product.'], ifNot: 'Revisit the product lesson: one of the four properties is about products.',
  vocab: [
    ['transpose A′ (also written Aᵀ)', 'For A of order m × n, the n × m matrix whose entry in row i, column j is aⱼᵢ: the rows of A become the columns of A′.'],
    ['the prime ′', 'In this chapter the prime means transpose. It is not a derivative.'],
  ],
  expl: [
    `The transpose of a matrix is obtained by turning its rows into columns: row 1 of A becomes column 1 of A′, row 2 becomes column 2, and so on. Entry by entry, the entry in row i, column j of A′ is aⱼᵢ. So an m × n matrix has an n × m transpose. For A = ${br(MAT07_A)}, of order ${ord(MAT07_A)}, A′ = ${br(MAT07_AT)}, of order ${ord(MAT07_AT)}.`,
    `A row matrix transposes to a column matrix and a column to a row: ${br(MAT07_D)}′ = ${br(transpose(MAT07_D))}. The textbook writes A′ or Aᵀ; the prime here is the transpose, not a derivative.`,
    'Three properties follow directly from the definition, by looking at one entry. (A′)′ = A: transposing twice moves aᵢⱼ to position (j, i) and back. (kA)′ = kA′: multiplying every entry by k and moving it are independent. (A + B)′ = A′ + B′ for A, B of the same order: the (i, j) entry of both sides is aⱼᵢ + bⱼᵢ.',
    `The fourth property reverses the order: (AB)′ = B′A′. Proof: the entry in row k, column i of (AB)′ is the entry in row i, column k of AB, namely aᵢ₁ b₁ₖ + … + aᵢₙ bₙₖ. Each term aᵢⱼ bⱼₖ equals bⱼₖ aᵢⱼ, the product of the entry in row k, column j of B′ and the entry in row j, column i of A′. Adding over j gives the entry in row k, column i of B′A′.`,
    `The order really does matter. For P = ${br(MAT07_P)} and Q = ${br(MAT07_Q)}, (PQ)′ = ${br(transpose(MAT07_PQ))} equals Q′P′ = ${br(multiply(transpose(MAT07_Q), transpose(MAT07_P)))}${same(transpose(MAT07_PQ), multiply(transpose(MAT07_Q), transpose(MAT07_P))) ? '' : ' (CHECK FAILED)'}, but P′Q′ = ${br(multiply(transpose(MAT07_P), transpose(MAT07_Q)))} is a different matrix. For the column C = ${br(MAT07_C)} and the row D = ${br(MAT07_D)}, (CD)′ is ${ord(transpose(multiply(MAT07_C, MAT07_D)))}, while C′D′ = ${br(multiply(transpose(MAT07_C), transpose(MAT07_D)))} is 1 × 1. And for K = ${br(MAT07_K)} and L = ${br(MAT07_L)}, K′L′ is not even defined${tryMultiply(transpose(MAT07_K), transpose(MAT07_L)).ok ? ' (CHECK FAILED)' : ''}: K′ is 3 × 2 and L′ is 1 × 3.`,
  ],
  rep: ['A matrix and its transpose side by side, with a row of A and the matching column of A′ highlighted'],
  representationFamilies: ['matrix:array' as never],
  visuals: [MAT07_FIG_A, MAT07_FIG_AT] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat07.we1', prompt: `Find the transpose of A = ${br(MAT07_A)} and its order.`, visualRef: 'mat07_fig_at',
      steps: [
        [`A is ${ord(MAT07_A)}, so A′ is ${ord(MAT07_AT)}.`, 'The numbers in the order swap.'],
        [`Row 1 of A, (${row(MAT07_A, 1).map(fmt).join(', ')}), becomes column 1 of A′; row 2, (${row(MAT07_A, 2).map(fmt).join(', ')}), becomes column 2.`, 'Write each row of A downwards.'],
        [`Check one entry: the entry in row 3, column 2 of A′ is ${fmt(entry(MAT07_AT, 3, 2))} = a₂₃.`, 'The (i, j) entry of A′ is aⱼᵢ.'],
      ],
      answer: `A′ = ${br(MAT07_AT)}, of order ${ord(MAT07_AT)}.` },
    { id: 'mat07.we2', prompt: `For A above and B = ${br(MAT07_B)}, check (A + B)′ = A′ + B′ and find (3A)′.`,
      steps: [
        [`A + B = ${br(add(MAT07_A, MAT07_B))}, so (A + B)′ = ${br(transpose(add(MAT07_A, MAT07_B)))}.`, 'Add first, then transpose.'],
        [`A′ + B′ = ${br(MAT07_AT)} + ${br(transpose(MAT07_B))} = ${br(add(MAT07_AT, transpose(MAT07_B)))}.`, 'Transpose first, then add; the orders still match (3 × 2).'],
        [`(3A)′ = ${br(transpose(scale(3, MAT07_A)))} = 3A′.`, 'A scalar does not care where an entry sits.'],
      ],
      answer: `(A + B)′ = A′ + B′ = ${br(transpose(add(MAT07_A, MAT07_B)))}; (3A)′ = ${br(transpose(scale(3, MAT07_A)))}.` },
    { id: 'mat07.we3', prompt: `For P = ${br(MAT07_P)} and Q = ${br(MAT07_Q)}, compare (PQ)′, Q′P′ and P′Q′.`,
      steps: [
        [`PQ = ${br(MAT07_PQ)}, so (PQ)′ = ${br(transpose(MAT07_PQ))}.`, 'Multiply, then transpose.'],
        [`Q′P′ = ${br(transpose(MAT07_Q))} · ${br(transpose(MAT07_P))} = ${br(multiply(transpose(MAT07_Q), transpose(MAT07_P)))}.`, 'Transpose each factor and REVERSE the order.'],
        [`P′Q′ = ${br(multiply(transpose(MAT07_P), transpose(MAT07_Q)))}, which is not (PQ)′.`, 'Keeping the order gives the wrong matrix.'],
      ],
      answer: `(PQ)′ = Q′P′ = ${br(transpose(MAT07_PQ))}; P′Q′ is different.` },
    { id: 'mat07.we4', prompt: `For the column C = ${br(MAT07_C)} and the row D = ${br(MAT07_D)}, find (CD)′ and D′C′. What is C′D′?`,
      steps: [
        [`CD is (3 × 1)(1 × 3) = 3 × 3: ${br(multiply(MAT07_C, MAT07_D))}. Its transpose is ${br(transpose(multiply(MAT07_C, MAT07_D)))}.`, 'Every entry of CD is a single product.'],
        [`D′C′ is (3 × 1)(1 × 3): ${br(multiply(transpose(MAT07_D), transpose(MAT07_C)))}, the same matrix.`, 'The reversal rule at work.'],
        [`C′D′ is (1 × 3)(3 × 1) = 1 × 1: ${br(multiply(transpose(MAT07_C), transpose(MAT07_D)))}.`, 'Not even the same order as (CD)′.'],
      ],
      answer: `(CD)′ = D′C′ = ${br(transpose(multiply(MAT07_C, MAT07_D)))}; C′D′ = ${br(multiply(transpose(MAT07_C), transpose(MAT07_D)))} is a 1 × 1 matrix.` },
  ],
  g: [
    { id: 'mat07.g1', prompt: 'What is the order of the transpose of a 4 × 1 matrix?', hint: 'Swap the two numbers of the order.', answer: '1 × 4.', why: 'A column of 4 entries becomes a row of 4 entries.' },
    { id: 'mat07.g2', prompt: `For A = ${br(MAT07_A)}, what is the entry in row 2, column 1 of A′?`, hint: 'The (i, j) entry of A′ is aⱼᵢ.', answer: `${fmt(entry(MAT07_AT, 2, 1))}.`, why: `It is a₁₂, the entry in row 1, column 2 of A.` },
    { id: 'mat07.g3', prompt: 'Simplify ((A′)′)′.', hint: 'Transposing twice changes nothing.', answer: 'A′.', why: '(A′)′ = A, so ((A′)′)′ = A′.' },
  ],
  i: [
    { id: 'mat07.i1', prompt: 'Write (ABC)′ in terms of A′, B′ and C′.', answer: 'C′B′A′.', why: '(ABC)′ = ((AB)C)′ = C′(AB)′ = C′B′A′: the reversal applies one product at a time.' },
    { id: 'mat07.i2', prompt: `For K = ${br(MAT07_K)} and L = ${br(MAT07_L)}, find (KL)′. Is K′L′ defined?`, answer: `(KL)′ = ${br(transpose(multiply(MAT07_K, MAT07_L)))}; K′L′ is not defined.`, why: `KL = ${br(multiply(MAT07_K, MAT07_L))}, so (KL)′ = L′K′. K′ is 3 × 2 and L′ is 1 × 3, so K′L′ has unequal inner numbers.` },
    { id: 'mat07.i3', prompt: 'True or false: (A + B)′ = B′ + A′ for A, B of the same order.', answer: 'True.', why: '(A + B)′ = A′ + B′, and matrix addition is commutative; only PRODUCTS reverse.' },
    { id: 'mat07.i4', prompt: `Find (2P − Q)′ for P = ${br(MAT07_P)} and Q = ${br(MAT07_Q)}.`, answer: `${br(transpose(add(scale(2, MAT07_P), scale(-1, MAT07_Q))))}.`, why: `(2P − Q)′ = 2P′ − Q′; or compute 2P − Q = ${br(add(scale(2, MAT07_P), scale(-1, MAT07_Q)))} and transpose it.` },
  ],
  td: [
    { id: 'mat07.td1', prompt: 'Why must the order reverse in (AB)′ = B′A′? Give a reason that does not need any entries.',
      reasoning: 'Look at the orders. If A is m × n and B is n × p, then AB is m × p and (AB)′ is p × m. Now B′ is p × n and A′ is n × m, so B′A′ is defined and is p × m — exactly the right order. In the other order, A′B′ would need the columns of A′ (m) to equal the rows of B′ (p), which fails whenever m ≠ p. So the orders alone show that only the reversed product can be the transpose; the entry-by-entry proof then shows that it is.' },
  ],
  summary: 'A′ turns the rows of A into columns: its (i, j) entry is aⱼᵢ, and an m × n matrix has an n × m transpose. (A′)′ = A, (kA)′ = kA′ and (A + B)′ = A′ + B′. For products the order reverses: (AB)′ = B′A′; A′B′ may be a different matrix or not defined at all.',
  next: 'Next you will meet matrices that equal their own transpose, or its negative.',
  t: ['Form A′ and use its four properties, especially the reversal in (AB)′ = B′A′.', ['Product of matrices (MAT-05)'], ['"rows become columns"', '"the transpose of a product reverses the order"'],
    ['Say early that the prime is a transpose here, not a derivative; NCERT uses the prime throughout Chapter 3.', 'Prove the three easy properties at one entry; for (AB)′ = B′A′ show the order argument (mat07.td1) before the entry proof.', 'Show both failures of A′B′: a different matrix (square case) and not defined (rectangular case).'],
    ['Ask for the order of A′ for a 2 × 5 matrix.'], ['Have students rewrite each row of A as a column, one colour per row.'],
    ['Ask whether (A′A) is always defined, and what its order is.']],
  objectives: [
    { unitId: 'C12-MAT-07', objective: 'Form the transpose of a matrix and state its order', requirements: ['II.1#04.a'], explanationIdx: [0, 1], workedExampleIds: ['mat07.we1'], checkIds: ['mat07.g1', 'mat07.g2'] },
    { unitId: 'C12-MAT-07', objective: 'Use (A′)′ = A, (kA)′ = kA′ and (A + B)′ = A′ + B′', requirements: ['II.1#04.a'], explanationIdx: [2], workedExampleIds: ['mat07.we2'], checkIds: ['mat07.g3', 'mat07.i3', 'mat07.i4'] },
    { unitId: 'C12-MAT-07', objective: 'Use and justify (AB)′ = B′A′, and recognise that A′B′ is generally different or undefined', requirements: ['II.1#04.a'], explanationIdx: [3, 4], workedExampleIds: ['mat07.we3', 'mat07.we4'], checkIds: ['mat07.i1', 'mat07.i2', 'mat07.td1'] },
  ],
  mistakes: [
    { id: 'mat07.m1', misconception: 'Writing (AB)′ = A′B′ (transpose reversal forgotten).', feedback: 'The order reverses: (AB)′ = B′A′. A′B′ can be a different matrix or not defined.' },
    { id: 'mat07.m2', misconception: 'Keeping the order m × n for A′.', feedback: 'A′ has the rows and columns swapped: it is n × m.' },
    { id: 'mat07.m3', misconception: 'Reading the prime as a derivative.', feedback: 'In this chapter A′ is the transpose of A.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE C — C12-MAT-08: symmetric and skew-symmetric matrices (NCERT §3.6)
// ===========================================================================
export const MAT08_ID = 'ncert_lemh1_s3_6_symmetric_skew_lesson';

export const MAT08_S = matrix([[1, -2, 4], [-2, 0, 5], [4, 5, 3]]);
export const MAT08_K = matrix([[0, 3, -1], [-3, 0, 2], [1, -2, 0]]);
export const MAT08_NEITHER = matrix([[3, 5], [1, -1]]);
export const MAT08_N3 = matrix([[2, 4, -1], [0, 3, 5], [7, -2, 1]]);
export const MAT08_DEC2 = symmetricSkewDecomposition(MAT08_NEITHER);
export const MAT08_DEC3 = symmetricSkewDecomposition(MAT08_N3);
export const MAT08_NOT_SKEW = matrix([[1, 2], [-2, 0]]);
export const MAT08_RECT = matrix([[1, 2, 3], [2, 5, 6]]);

/** A matrix with an unknown entry: skew-symmetry gives one entry equation per position (entrywise, no solver). */
export const MAT08_XM = symbolicMatrix([[0, lin(0, { x: 1 })], [-3, 0]]);
const MAT08_XM_NEG = symbolicMatrix([[0, lin(0, { x: -1 })], [3, 0]]);
const MAT08_X_SOL = solveEntrywise(transposeSymbolic(MAT08_XM), MAT08_XM_NEG);
const MAT08_X_SHOW = `[${MAT08_XM.entries.map((r) => r.map((e) => formatLinear(e)).join(' ')).join('; ')}]`.replace(/-/g, '−');
const MAT08_X_SOLVED = MAT08_X_SOL.status === 'SOLVED' ? fmt(MAT08_X_SOL.values.x) : '(CHECK FAILED)';
const MAT08_X_EQUATION = MAT08_X_SOL.status === 'SOLVED' ? MAT08_X_SOL.steps[0].equation : '(CHECK FAILED)';
export const MAT08_FIG_S = matrixArray('mat08_fig_s', 'S', MAT08_S, {
  highlight: [{ i: 1, j: 3 }, { i: 3, j: 1 }],
  caption: `S is symmetric: each entry equals its mirror image across the diagonal. The highlighted pair are s₁₃ and s₃₁, both ${fmt(entry(MAT08_S, 1, 3))}.${isSymmetric(MAT08_S) ? '' : ' (CHECK FAILED)'}`,
  altText: `The symmetric matrix S of order ${ord(MAT08_S)} with ${describeRows(MAT08_S)}. The entries in row 1, column 3 and row 3, column 1 are highlighted; both are ${fmt(entry(MAT08_S, 1, 3))}.`,
});
export const MAT08_FIG_P = matrixArray('mat08_fig_p', 'P', MAT08_DEC3.symmetric, {
  caption: `P = ½(A + A′), the symmetric part of A = ${br(MAT08_N3)}.`,
  altText: `The matrix P = ½(A + A′) of order ${ord(MAT08_DEC3.symmetric)} with ${describeRows(MAT08_DEC3.symmetric)}. It is symmetric.`,
});
export const MAT08_FIG_Q = matrixArray('mat08_fig_q', 'Q', MAT08_DEC3.skewSymmetric, {
  highlight: [{ i: 1, j: 1 }, { i: 2, j: 2 }, { i: 3, j: 3 }],
  caption: 'Q = ½(A − A′), the skew-symmetric part. Its diagonal entries, highlighted, are all 0, and P + Q = A.',
  altText: `The matrix Q = ½(A − A′) of order ${ord(MAT08_DEC3.skewSymmetric)} with ${describeRows(MAT08_DEC3.skewSymmetric)}. Its three diagonal entries are highlighted; each is 0.`,
});

const mat08 = pilotLesson({
  id: MAT08_ID,
  source: matSource('3.6', 63, '§3.6 Symmetric and skew symmetric matrices: Definitions 4–5, Theorems 1–2 and Example 22',
    'lemh103 pp30–33 (folios 63–66): §3.6 Definitions 4–5, Theorem 1 and Theorem 2 with proofs, Example 22 (ERR-14 at folio 66)'),
  units: ['C12-MAT-08'],
  prereq: [MAT07_ID],
  assume: ['The transpose and its properties (A′)′ = A, (kA)′ = kA′, (A + B)′ = A′ + B′'],
  notIntroduce: [['Inverse of a matrix', 'C12-MAT-09 (§3.7)']],
  goal: 'You will recognise symmetric and skew-symmetric matrices and write any square matrix as the sum of a symmetric and a skew-symmetric matrix.',
  checks: ['Find the transpose of a 3 × 3 matrix.', 'Use (A + B)′ = A′ + B′.'], ifNot: 'Revisit the transpose lesson: both definitions here compare A with A′.',
  vocab: [
    ['symmetric matrix', 'A square matrix A with A′ = A, that is aᵢⱼ = aⱼᵢ for every i and j.'],
    ['skew-symmetric matrix', 'A square matrix A with A′ = −A, that is aᵢⱼ = −aⱼᵢ for every i and j.'],
  ],
  expl: [
    `Both ideas are defined for square matrices only. (The transpose itself exists for a matrix of any order; it is these two classifications that need A′ and A to have the same order.) A symmetric matrix equals its transpose: A′ = A, so each entry equals its mirror image across the main diagonal, aᵢⱼ = aⱼᵢ. For example S = ${br(MAT08_S)} is symmetric${isSymmetric(MAT08_S) ? '' : ' (CHECK FAILED)'}. A rectangular matrix can never be symmetric, because A′ and A have different orders: ${br(MAT08_RECT)} is 2 × 3 and its transpose is 3 × 2.`,
    `A skew-symmetric matrix equals the negative of its transpose: A′ = −A, so aᵢⱼ = −aⱼᵢ. Putting i = j gives aᵢᵢ = −aᵢᵢ, so 2aᵢᵢ = 0 and every diagonal entry of a skew-symmetric matrix is 0. K = ${br(MAT08_K)} is skew-symmetric${isSkewSymmetric(MAT08_K) ? '' : ' (CHECK FAILED)'}; ${br(MAT08_NOT_SKEW)} is not, although its off-diagonal entries are negatives of each other, because its diagonal entry 1 is not 0${isSkewSymmetric(MAT08_NOT_SKEW) ? ' (CHECK FAILED)' : ''}.`,
    `The two classes are not opposites. A square zero matrix is both symmetric and skew-symmetric${isSymmetric(zeroMatrix(3, 3)) && isSkewSymmetric(zeroMatrix(3, 3)) ? '' : ' (CHECK FAILED)'}, and many matrices are neither: ${br(MAT08_NEITHER)} has ${fmt(entry(MAT08_NEITHER, 1, 2))} and ${fmt(entry(MAT08_NEITHER, 2, 1))} in mirror positions, which are neither equal nor opposite.`,
    'For every square matrix A, the matrix A + A′ is symmetric and A − A′ is skew-symmetric. Proof, using only transpose properties: (A + A′)′ = A′ + (A′)′ = A′ + A = A + A′; and (A − A′)′ = A′ − (A′)′ = A′ − A = −(A − A′).',
    `Therefore every square matrix is the sum of a symmetric and a skew-symmetric matrix: A = ½(A + A′) + ½(A − A′). The first part, P, is symmetric and the second, Q, is skew-symmetric, by the previous paragraph (a scalar multiple keeps both properties), and P + Q = ½A + ½A′ + ½A − ½A′ = A. For A = ${br(MAT08_NEITHER)}: P = ${br(MAT08_DEC2.symmetric)} and Q = ${br(MAT08_DEC2.skewSymmetric)}.`,
  ],
  rep: ['A symmetric matrix with a mirrored pair highlighted', 'A matrix split into its symmetric part P and skew-symmetric part Q, with the zero diagonal of Q highlighted'],
  representationFamilies: ['matrix:array' as never],
  visuals: [MAT08_FIG_S, MAT08_FIG_P, MAT08_FIG_Q] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat08.we1', prompt: `Show that S = ${br(MAT08_S)} is symmetric and K = ${br(MAT08_K)} is skew-symmetric.`, visualRef: 'mat08_fig_s',
      steps: [
        [`S′ = ${br(transpose(MAT08_S))}, which is S.`, 'Rows of S, written as columns, give S back.'],
        [`K′ = ${br(transpose(MAT08_K))}, and −K = ${br(scale(-1, MAT08_K))}: they are equal.`, 'Compare K′ with −K, not with K.'],
        ['K has 0 on its diagonal, as every skew-symmetric matrix must.', 'aᵢᵢ = −aᵢᵢ forces aᵢᵢ = 0.'],
      ],
      answer: 'S′ = S, so S is symmetric; K′ = −K, so K is skew-symmetric.' },
    { id: 'mat08.we2', prompt: `Write A = ${br(MAT08_N3)} as P + Q with P symmetric and Q skew-symmetric.`, visualRef: 'mat08_fig_q',
      steps: [
        [`A′ = ${br(transpose(MAT08_N3))}.`, 'Transpose first.'],
        [`P = ½(A + A′) = ½ · ${br(add(MAT08_N3, transpose(MAT08_N3)))} = ${br(MAT08_DEC3.symmetric)}.`, 'Halves stay exact fractions.'],
        [`Q = ½(A − A′) = ½ · ${br(add(MAT08_N3, scale(-1, transpose(MAT08_N3))))} = ${br(MAT08_DEC3.skewSymmetric)}.`, 'The diagonal of A − A′ is always 0.'],
        [`Check: P′ = P, Q′ = −Q, and P + Q = ${br(add(MAT08_DEC3.symmetric, MAT08_DEC3.skewSymmetric))} = A${same(add(MAT08_DEC3.symmetric, MAT08_DEC3.skewSymmetric), MAT08_N3) ? '' : ' (CHECK FAILED)'}.`, 'Always reconstruct A to catch an arithmetic slip.'],
      ],
      answer: `P = ${br(MAT08_DEC3.symmetric)}, Q = ${br(MAT08_DEC3.skewSymmetric)}.` },
    { id: 'mat08.we3', prompt: `Is ${br(MAT08_NOT_SKEW)} skew-symmetric? Is ${br(MAT08_RECT)} symmetric?`,
      steps: [
        [`In the first, a₁₂ = ${fmt(entry(MAT08_NOT_SKEW, 1, 2))} and a₂₁ = ${fmt(entry(MAT08_NOT_SKEW, 2, 1))} are opposite, but a₁₁ = ${fmt(entry(MAT08_NOT_SKEW, 1, 1))}. A skew-symmetric matrix needs a₁₁ = −a₁₁, that is a₁₁ = 0.`, 'Check the diagonal as well as the mirrored pairs.'],
        ['The second is 2 × 3; its transpose is 3 × 2. Matrices of different orders are never equal.', 'Symmetry is defined only for square matrices.'],
      ],
      answer: 'Neither: the first has a nonzero diagonal entry; the second is not square.' },
  ],
  g: [
    { id: 'mat08.g1', prompt: 'A 3 × 3 matrix is skew-symmetric. What are its diagonal entries?', hint: 'Put i = j in aᵢⱼ = −aⱼᵢ.', answer: 'All 0.', why: 'aᵢᵢ = −aᵢᵢ gives 2aᵢᵢ = 0.' },
    { id: 'mat08.g2', prompt: 'Can a matrix be both symmetric and skew-symmetric?', hint: 'Combine A′ = A and A′ = −A.', answer: 'Yes, but only a square zero matrix.', why: 'A = A′ = −A gives 2A = O, so A = O; and a square zero matrix satisfies both.' },
    { id: 'mat08.g3', prompt: `For A = ${br(MAT08_NEITHER)}, find ½(A + A′).`, hint: 'Transpose, add, halve.', answer: `${br(MAT08_DEC2.symmetric)}.`, why: `A + A′ = ${br(add(MAT08_NEITHER, transpose(MAT08_NEITHER)))}; halving gives the symmetric part.` },
  ],
  i: [
    { id: 'mat08.i1', prompt: `For the same A = ${br(MAT08_NEITHER)}, find ½(A − A′) and check that the two parts add up to A.`, answer: `${br(MAT08_DEC2.skewSymmetric)}; and ${br(MAT08_DEC2.symmetric)} + ${br(MAT08_DEC2.skewSymmetric)} = ${br(MAT08_NEITHER)}.`, why: 'A − A′ has 0 on the diagonal and opposite mirrored entries; adding the two parts cancels the A′ terms.' },
    { id: 'mat08.i2', prompt: 'True or false: if A is square, then A + A′ is symmetric.', answer: 'True.', why: '(A + A′)′ = A′ + (A′)′ = A′ + A = A + A′.' },
    { id: 'mat08.i3', prompt: `For which value of x is ${MAT08_X_SHOW} skew-symmetric?`, answer: `x = ${MAT08_X_SOLVED}.`, why: `The mirrored entries must be opposite, so the condition M′ = −M gives one equation per entry; the one with x reads ${MAT08_X_EQUATION}. The diagonal entries are already 0.` },
    { id: 'mat08.i4', prompt: 'Is every square matrix either symmetric or skew-symmetric?', answer: 'No.', why: `${br(MAT08_NEITHER)} is neither — but every square matrix is a SUM of one of each.` },
  ],
  td: [
    { id: 'mat08.td1', prompt: 'A student writes the skew-symmetric part of a matrix and finds a diagonal entry 3. Without redoing the calculation, what can you say?',
      reasoning: 'There is a slip. The skew-symmetric part ½(A − A′) has diagonal entries ½(aᵢᵢ − aᵢᵢ) = 0, whatever A is; and any skew-symmetric matrix must have a zero diagonal, because aᵢᵢ = −aᵢᵢ. A nonzero diagonal entry therefore proves the part was computed wrongly — for example A + A′ was used, or a row was transposed incorrectly. Reconstructing A from P + Q is the check that finds such a slip.' },
  ],
  summary: 'For square matrices only: A is symmetric when A′ = A and skew-symmetric when A′ = −A; a skew-symmetric matrix has a zero diagonal. The square zero matrix is both, and many matrices are neither. Every square matrix can be written as A = ½(A + A′) + ½(A − A′), a symmetric part plus a skew-symmetric part.',
  next: 'Next you will meet the inverse of a square matrix, defined through products with the identity.',
  t: ['Recognise symmetric and skew-symmetric matrices and decompose a square matrix into the two.', ['Transpose and its properties (MAT-07)'], ['"symmetric: mirror equal"', '"skew: mirror opposite, diagonal zero"'],
    ['Keep the square restriction explicit; ask why a 2 × 3 matrix cannot be symmetric.', 'NCERT Example 22 (folio 66) prints the transpose of its skew-symmetric part with 5/3 in row 1, column 3. The correct entry is 5/2: Q = ½(B − B′) has 5/2 in row 3, column 1, and Q′ = −Q (ERR-14). If the example is used in class, correct that entry; this lesson does not reproduce the example. The correction is Pragati’s, derived from the printed mathematics on folios 65–66; it is not an official NCERT erratum notice.', 'Insist on reconstructing A from P + Q after every decomposition.'],
    ['Ask for the diagonal of any skew-symmetric matrix.'], ['Colour each mirrored pair of entries before deciding.'],
    ['Ask students to prove that the decomposition is unique (if A = P + Q = P₁ + Q₁, then P − P₁ = Q₁ − Q is both symmetric and skew-symmetric).']],
  objectives: [
    { unitId: 'C12-MAT-08', objective: 'Recognise a symmetric matrix (square, A′ = A)', requirements: ['II.1#05.a'], explanationIdx: [0, 2], workedExampleIds: ['mat08.we1', 'mat08.we3'], checkIds: ['mat08.g2', 'mat08.i4'] },
    { unitId: 'C12-MAT-08', objective: 'Recognise a skew-symmetric matrix (square, A′ = −A, zero diagonal)', requirements: ['II.1#05.b'], explanationIdx: [1, 2], workedExampleIds: ['mat08.we1', 'mat08.we3'], checkIds: ['mat08.g1', 'mat08.i3', 'mat08.td1'] },
    { unitId: 'C12-MAT-08', objective: 'Prove that A + A′ is symmetric and A − A′ skew-symmetric, and write A as the sum of its symmetric and skew-symmetric parts', requirements: ['II.1#05.c'], explanationIdx: [3, 4], workedExampleIds: ['mat08.we2'], checkIds: ['mat08.g3', 'mat08.i1', 'mat08.i2'] },
  ],
  mistakes: [
    { id: 'mat08.m1', misconception: 'Allowing a nonzero diagonal entry in a skew-symmetric matrix.', feedback: 'aᵢᵢ = −aᵢᵢ forces aᵢᵢ = 0.' },
    { id: 'mat08.m2', misconception: 'Calling a rectangular matrix symmetric.', feedback: 'A′ and A must have the same order; symmetry is for square matrices only.' },
    { id: 'mat08.m3', misconception: 'Thinking symmetric and skew-symmetric are opposite classes covering every matrix.', feedback: 'The zero matrix is both, and many matrices are neither.' },
  ],
} as unknown as PL);

// ===========================================================================
// STAGE C — C12-MAT-09: invertible matrices and uniqueness of the inverse (NCERT §3.7)
// A supplied inverse is VERIFIED (both AB = I and BA = I); nothing computes an inverse. Finding
// inverses (adjoints, determinants, elementary operations) is Chapter 4 and later.
// ===========================================================================
export const MAT09_ID = 'ncert_lemh1_s3_7_invertible_lesson';

export const MAT09_A = matrix([[3, 1], [5, 2]]);
export const MAT09_B = matrix([[2, -1], [-5, 3]]);
export const MAT09_CHECK = verifySuppliedInverse(MAT09_A, MAT09_B);
export const MAT09_C = matrix([[1, 2], [1, 3]]);
export const MAT09_CI = matrix([[3, -2], [-1, 1]]);
export const MAT09_AC = multiply(MAT09_A, MAT09_C);
export const MAT09_REV = multiply(MAT09_CI, MAT09_B);          // C⁻¹A⁻¹
export const MAT09_SAME_ORDER = multiply(MAT09_B, MAT09_CI);   // A⁻¹C⁻¹ (wrong)
/** Entrywise reciprocals are not the inverse. */
export const MAT09_RECIP = matrix([[q(1, 3), 1], [q(1, 5), q(1, 2)]]);
/** Every entry nonzero, yet no inverse: S·x = O for a nonzero column x. */
export const MAT09_S = matrix([[1, 2], [2, 4]]);
export const MAT09_X = matrix([[2], [-1]]);
export const MAT09_SX = multiply(MAT09_S, MAT09_X);
export const MAT09_D = matrix([[2, 0, 0], [0, -1, 0], [0, 0, q(1, 4)]]);
export const MAT09_DI = matrix([[q(1, 2), 0, 0], [0, -1, 0], [0, 0, 4]]);

const mat09V = (s: ReturnType<typeof verifySuppliedInverse>) => s.status;
export const MAT09_FIG_AB = matrixProduct('mat09_fig_ab', 'A', MAT09_A, 'B', MAT09_B, {
  caption: 'Checking a supplied inverse: every row of A meets every column of B, and the result is the identity I₂. The definition also asks for BA = I, so the lesson checks that product too.',
  altText: `Four panels for A = ${br(MAT09_A)}, of order ${ord(MAT09_A)}, times B = ${br(MAT09_B)}, of order ${ord(MAT09_B)}, giving AB of order ${ord(MAT09_AC)}. The diagonal panels give 1 and the off-diagonal panels give 0, so AB = I₂.${mat09V(MAT09_CHECK) === 'VERIFIED' ? '' : ' (CHECK FAILED)'}`,
});

const mat09 = pilotLesson({
  id: MAT09_ID,
  source: matSource('3.7', 68, '§3.7 Invertible matrices: Definition 6, the Note, Theorem 3 (uniqueness) and Theorem 4 ((AB)⁻¹ = B⁻¹A⁻¹)',
    'lemh103 pp35–36 (folios 68–69): §3.7 Definition 6 with its 2 × 2 example, the Note on rectangular matrices, Theorems 3 and 4 with proofs'),
  units: ['C12-MAT-09'],
  prereq: [MAT06_ID],
  assume: ['Products of square matrices', 'The identity matrix and I A = A = A I', 'Associativity (AB)C = A(BC)'],
  notIntroduce: [['Finding an inverse (adjoint and determinant)', 'Chapter 4, Determinants'], ['Solving systems of equations with inverses', 'Chapter 4']],
  goal: 'You will use the definition of an invertible matrix, check a supplied inverse in both orders, prove that an inverse is unique, and use (AB)⁻¹ = B⁻¹A⁻¹.',
  checks: ['Compute a 2 × 2 product.', 'Recall I₂ and what IA = A means.'], ifNot: 'Revisit the properties lesson: the definition uses products with the identity.',
  vocab: [
    ['invertible matrix', 'A square matrix A of order n for which some square matrix B of order n satisfies AB = BA = Iₙ.'],
    ['inverse A⁻¹', 'That matrix B. The −1 is notation for the inverse matrix; it is not 1/A and not the matrix of reciprocals of the entries.'],
  ],
  expl: [
    'A square matrix A of order n, with real entries, is invertible if there is a square matrix B of the same order with AB = I and BA = I. Then B is called the inverse of A, written A⁻¹, and A is the inverse of B. An inverse is defined only for a square matrix, and BOTH products must equal the identity.',
    `To check that a supplied matrix is the inverse, multiply in both orders. For A = ${br(MAT09_A)} and B = ${br(MAT09_B)}: AB = ${br(multiply(MAT09_A, MAT09_B))} and BA = ${br(multiply(MAT09_B, MAT09_A))}, both equal to I₂, so B = A⁻¹. The definition asks for both products. For SQUARE matrices of real numbers, AB = I in fact forces BA = I — a theorem this course does not prove — so a square matrix never has an inverse on one side only, and checking both products is simply applying the definition as written. For rectangular matrices the two products can differ: for R = ${br(matrix([[1, 0, 0]]))} and the column ${br(matrix([[1], [5], [7]]))}, the product in one order is ${br(multiply(matrix([[1, 0, 0]]), matrix([[1], [5], [7]])))} = I₁ but in the other order it is the 3 × 3 matrix ${br(multiply(matrix([[1], [5], [7]]), matrix([[1, 0, 0]])))}, which is not I₃.`,
    `A⁻¹ is not "1/A" and not the matrix of reciprocals. For A above, the reciprocals give ${br(MAT09_RECIP)}, and multiplying A by it does not give I₂${mat09V(verifySuppliedInverse(MAT09_A, MAT09_RECIP)) === 'NOT_AN_INVERSE' ? '' : ' (CHECK FAILED)'}. There is no division of matrices; the inverse is defined only through products.`,
    `Not every square matrix is invertible — not even one whose entries are all nonzero. For S = ${br(MAT09_S)}, the nonzero column x = ${br(MAT09_X)} gives Sx = ${br(MAT09_SX)}. If S had an inverse B, then x = Ix = (BS)x = B(Sx) = B·O = O, which is false. So S has no inverse. The zero matrix O has none either, since OB = O ≠ I. (How to decide invertibility in general, and how to find an inverse, is the work of the next chapter; here an inverse is only ever checked.)`,
    'An inverse is unique. Suppose B and C are both inverses of A. Then B = BI = B(AC) = (BA)C = IC = C. The step B(AC) = (BA)C is associativity; nothing else is needed. So it is correct to speak of THE inverse A⁻¹.',
    `If A and B are invertible matrices of the same order, then AB is invertible and (AB)⁻¹ = B⁻¹A⁻¹ — the order reverses, as with the transpose. Proof: (AB)(B⁻¹A⁻¹) = A(BB⁻¹)A⁻¹ = AIA⁻¹ = AA⁻¹ = I, and (B⁻¹A⁻¹)(AB) = B⁻¹(A⁻¹A)B = B⁻¹IB = B⁻¹B = I. By uniqueness, B⁻¹A⁻¹ is the inverse of AB.`,
  ],
  rep: ['The row-by-column layout used to CHECK a supplied inverse: every panel of AB is an entry of the identity'],
  representationFamilies: ['matrix:row-by-column' as never],
  visuals: [MAT09_FIG_AB] as unknown as Array<Record<string, unknown>>,
  we: [
    { id: 'mat09.we1', prompt: `Verify that B = ${br(MAT09_B)} is the inverse of A = ${br(MAT09_A)}.`, visualRef: 'mat09_fig_ab',
      steps: [
        ['Both are 2 × 2, so both products exist and are 2 × 2.', 'An inverse pair must be square and of the same order.'],
        [`AB: ${sumOut(MAT09_A, MAT09_B, 1, 1)}; ${sumOut(MAT09_A, MAT09_B, 1, 2)}; ${sumOut(MAT09_A, MAT09_B, 2, 1)}; ${sumOut(MAT09_A, MAT09_B, 2, 2)}. So AB = ${br(multiply(MAT09_A, MAT09_B))} = I₂.`, 'Row by column.'],
        [`BA: ${sumOut(MAT09_B, MAT09_A, 1, 1)}; ${sumOut(MAT09_B, MAT09_A, 1, 2)}; ${sumOut(MAT09_B, MAT09_A, 2, 1)}; ${sumOut(MAT09_B, MAT09_A, 2, 2)}. So BA = I₂.`, 'The definition needs the other order too.'],
      ],
      answer: `AB = BA = I₂, so B = A⁻¹${mat09V(MAT09_CHECK) === 'VERIFIED' ? '' : ' (CHECK FAILED)'}.` },
    { id: 'mat09.we2', prompt: `Show that S = ${br(MAT09_S)} has no inverse, although none of its entries is 0.`,
      steps: [
        [`Take the column x = ${br(MAT09_X)}: Sx = ${br(MAT09_SX)}.`, 'Look for a nonzero column that S sends to zero.'],
        ['If B were an inverse, x = Ix = (BS)x = B(Sx) = B · O = O.', 'Associativity again.'],
        ['But x is not the zero column, so no such B exists.', 'A contradiction rules the inverse out.'],
      ],
      answer: 'S is not invertible: nonzero entries do not make a matrix invertible.' },
    { id: 'mat09.we3', prompt: `A⁻¹ = ${br(MAT09_B)} for A = ${br(MAT09_A)}, and C⁻¹ = ${br(MAT09_CI)} for C = ${br(MAT09_C)}. Find (AC)⁻¹ and check it.`,
      steps: [
        [`(AC)⁻¹ = C⁻¹A⁻¹ = ${br(MAT09_CI)} · ${br(MAT09_B)} = ${br(MAT09_REV)}.`, 'Reverse the order.'],
        [`AC = ${br(MAT09_AC)}; multiplying it by ${br(MAT09_REV)} in both orders gives I₂${mat09V(verifySuppliedInverse(MAT09_AC, MAT09_REV)) === 'VERIFIED' ? '' : ' (CHECK FAILED)'}.`, 'Check both orders.'],
        [`The same order, A⁻¹C⁻¹ = ${br(MAT09_SAME_ORDER)}, is not the inverse of AC${mat09V(verifySuppliedInverse(MAT09_AC, MAT09_SAME_ORDER)) === 'NOT_AN_INVERSE' ? '' : ' (CHECK FAILED)'}.`, 'Keeping the order gives a wrong answer.'],
      ],
      answer: `(AC)⁻¹ = C⁻¹A⁻¹ = ${br(MAT09_REV)}.` },
  ],
  g: [
    { id: 'mat09.g1', prompt: 'Can a 2 × 3 matrix have an inverse?', hint: 'Look at the definition.', answer: 'No.', why: 'An inverse is defined only for a square matrix: AB = BA = I needs A and B square of the same order.' },
    { id: 'mat09.g2', prompt: `Is ${br(MAT09_RECIP)} the inverse of ${br(MAT09_A)}?`, hint: 'Multiply the two matrices row by column and compare the result with I₂.', answer: 'No.', why: `Their product is ${br(multiply(MAT09_A, MAT09_RECIP))}, not I₂. Reciprocals of the entries are not the inverse.` },
    { id: 'mat09.g3', prompt: `Verify that ${br(MAT09_DI)} is the inverse of ${br(MAT09_D)}.`, hint: 'For diagonal matrices, multiply the diagonal entries.', answer: `Yes: both products are I₃${mat09V(verifySuppliedInverse(MAT09_D, MAT09_DI)) === 'VERIFIED' ? '' : ' (CHECK FAILED)'}.`, why: `On the diagonal ${[1, 2, 3].map((k) => formatProductTerms([[entry(MAT09_D, k, k), entry(MAT09_DI, k, k)]])).join(', ')} are each 1, and every other entry is 0, in either order.` },
  ],
  i: [
    { id: 'mat09.i1', prompt: 'If AB = I for square matrices A and B, what else must be checked before calling B the inverse of A, according to the definition?', answer: 'That BA = I as well.', why: 'The definition asks for both AB = I and BA = I. (For square matrices of real numbers the second in fact follows from the first, but that is a theorem not proved in this course, so the definition is applied as written.)' },
    { id: 'mat09.i2', prompt: 'If A and B are invertible of the same order, is (AB)⁻¹ equal to A⁻¹B⁻¹?', answer: 'Not in general; (AB)⁻¹ = B⁻¹A⁻¹.', why: `For the matrices of worked example 3, A⁻¹C⁻¹ = ${br(MAT09_SAME_ORDER)} is not the inverse of AC.` },
    { id: 'mat09.i3', prompt: 'Is every square matrix invertible?', answer: 'No.', why: `The zero matrix is not, and neither is ${br(MAT09_S)}, although all of its entries are nonzero.` },
    { id: 'mat09.i4', prompt: 'What is the inverse of A⁻¹?', answer: 'A.', why: 'AA⁻¹ = A⁻¹A = I says exactly that A is the inverse of A⁻¹; by uniqueness it is THE inverse.' },
  ],
  td: [
    { id: 'mat09.td1', prompt: 'Explain, with the uniqueness proof, why a matrix cannot have two different inverses, and point to the step that needs associativity.',
      reasoning: 'If B and C were both inverses of A, then BA = I and AC = I. Starting from B: B = BI = B(AC). Associativity regroups this as (BA)C, which is IC = C. So B = C. The regrouping B(AC) = (BA)C is the only step that is not a definition, and it is exactly the associative property of matrix multiplication; matrix multiplication is not commutative, but the proof never needs to swap two factors.' },
  ],
  summary: 'A square matrix A is invertible when some B of the same order gives AB = BA = I; B is then A⁻¹, which is unique (B = B(AC) = (BA)C = C). A⁻¹ is not 1/A or the reciprocals of the entries; not every square matrix is invertible, even with all entries nonzero; and (AB)⁻¹ = B⁻¹A⁻¹. Here an inverse is only checked — finding one is the next chapter.',
  next: 'Next comes Chapter 4, Determinants, where you will learn how to decide whether a square matrix is invertible and how to find its inverse.',
  t: ['Use the definition AB = BA = I, check supplied inverses in both orders, prove uniqueness and use (AB)⁻¹ = B⁻¹A⁻¹.', ['Properties of the product (MAT-06)', 'Invertible functions, as an analogy (REL-06)'], ['"both orders"', '"B = B(AC) = (BA)C = C"'],
    ['Do not compute inverses here (adjoints and determinants are Chapter 4); every inverse in the lesson is supplied and then verified.', 'Never infer invertibility from the entries; show the all-nonzero example S.', 'In the printed proof of Theorem 4 the line (AB)(AB)⁻¹ = I may read "= 1" in a copied text layer; that is an extraction defect of the digital file, not a printed error — the identity matrix I is meant.', 'The definition is for square matrices with REAL entries; Pragati’s checker verifies supplied inverses whose entries are rational numbers, and it never computes an inverse.', 'If a student asks whether AB = I alone is enough: for square matrices it is (a one-sided inverse of a square matrix is two-sided), but the proof needs ideas from later chapters, so the lesson keeps the definition’s two checks.'],
    ['Ask for both products before accepting any inverse.'], ['Write I explicitly at every step of the uniqueness proof.'],
    ['Ask students to prove (A′)⁻¹ = (A⁻¹)′ for invertible A, using (AB)′ = B′A′.']],
  objectives: [
    { unitId: 'C12-MAT-09', objective: 'Use the definition AB = BA = I: verify a supplied inverse in both orders, and recognise matrices with no inverse', requirements: ['II.1#12.a'], explanationIdx: [0, 1, 2, 3], workedExampleIds: ['mat09.we1', 'mat09.we2'], checkIds: ['mat09.g1', 'mat09.g2', 'mat09.g3', 'mat09.i1', 'mat09.i3'] },
    { unitId: 'C12-MAT-09', objective: 'Prove that an inverse is unique, and use (AB)⁻¹ = B⁻¹A⁻¹', requirements: ['II.1#12.b'], explanationIdx: [4, 5], workedExampleIds: ['mat09.we3'], checkIds: ['mat09.i2', 'mat09.i4', 'mat09.td1'] },
  ],
  mistakes: [
    { id: 'mat09.m1', misconception: 'Reading A⁻¹ as 1/A or as the reciprocals of the entries.', feedback: 'A⁻¹ is the matrix with AA⁻¹ = A⁻¹A = I; the entrywise reciprocals generally fail this.' },
    { id: 'mat09.m2', misconception: 'Believing every square matrix is invertible, or that nonzero entries guarantee an inverse.', feedback: `${br(MAT09_S)} has only nonzero entries and no inverse.` },
    { id: 'mat09.m3', misconception: 'Checking only AB = I.', feedback: 'The definition needs both AB = I and BA = I; check both rather than rely on a theorem this course does not prove.' },
    { id: 'mat09.m5', misconception: 'Thinking a square matrix can have an inverse on one side only.', feedback: 'For square matrices of real numbers, AB = I forces BA = I; one-sided inverses that are not two-sided happen only for rectangular matrices.' },
    { id: 'mat09.m4', misconception: 'Writing (AB)⁻¹ = A⁻¹B⁻¹.', feedback: 'The order reverses: (AB)⁻¹ = B⁻¹A⁻¹.' },
  ],
} as unknown as PL);

export const C12_MAT_STAGE_C: AuthoredSection[] = [mat07, mat08, mat09];

export const C12_MAT_SAFEGUARDS_C: AppliedSafeguard[] = [
  { unitId: 'C12-MAT-07', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew', artifactId: MAT07_ID,
    appliedAs: 'MODEL', evidence: 'matrix: transpose, multiply, tryMultiply, add, scale',
    note: 'every transpose and every product in the lesson is computed; the failures of A′B′ are computed too (a different matrix, a different order, undefined)' },
  { unitId: 'C12-MAT-08', type: 'ERRATUM', ref: 'ERR-14', artifactId: MAT08_ID, appliedAs: 'TEXT',
    evidence: 'The correct entry is 5/2: Q = ½(B − B′) has 5/2 in row 3, column 1, and Q′ = −Q (ERR-14)',
    note: 'a printed mathematical error (not an encoding or extraction defect): the example is not reproduced; the teacher note states the corrected entry and the reason, and C1222 C4 recomputes it' },
  { unitId: 'C12-MAT-08', type: 'DOMAIN_RESTRICTION', ref: 'C12-MAT-08', artifactId: MAT08_ID, appliedAs: 'TEXT', evidence: 'Both ideas are defined for square matrices only',
    note: 'enforced by isSymmetric/isSkewSymmetric (false for a non-square matrix) and by symmetricPart, which refuses a non-square matrix' },
  { unitId: 'C12-MAT-08', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew', artifactId: MAT08_ID,
    appliedAs: 'MODEL', evidence: 'matrix: isSymmetric, isSkewSymmetric, symmetricPart, skewSymmetricPart, symmetricSkewDecomposition',
    note: 'the decomposition is exact and verified before it is returned (P′ = P, Q′ = −Q, P + Q = A)' },
  { unitId: 'C12-MAT-09', type: 'DOMAIN_RESTRICTION', ref: 'C12-MAT-09', artifactId: MAT09_ID, appliedAs: 'TEXT',
    evidence: 'A square matrix A of order n, with real entries, is invertible if there is a square matrix B of the same order',
    note: 'verifySuppliedInverse returns NOT_SQUARE / ORDER_MISMATCH; entries in the lesson are rational, a subset of the real entries the definition allows' },
  { unitId: 'C12-MAT-09', type: 'ARCHITECTURE_DEPENDENCY', ref: 'matrices: order, types, equality, operations, transpose, symmetric/skew', artifactId: MAT09_ID,
    appliedAs: 'MODEL', evidence: 'matrix: verifySuppliedInverse, multiply, identityMatrix',
    note: 'an inverse is only verified in both orders; no inverse is computed and invertibility is never inferred from the entries' },
];


// ===========================================================================
// Chapter 3 teaching order: the c12.16 pilot artifacts first, unchanged in their relative order.
// ===========================================================================
export const CH03_ORDER: string[] = [
  'ncert_lemh1_s3_2_matrix_order_lesson', 'ncert_lemh1_s3_3_types_lesson', 'ncert_lemh1_s3_3_1_equality_lesson',
  'ncert_lemh1_s3_4_1_addition_lesson', 'ncert_lemh1_s3_4_2_scalar_multiple_lesson',
  MAT05_ID, MAT06_ID, MAT07_ID, MAT08_ID, MAT09_ID,
];

export const C12_MAT_SAFEGUARDS: AppliedSafeguard[] = [...C12_MAT_SAFEGUARDS_B, ...C12_MAT_SAFEGUARDS_C];
// ===========================================================================
// Granularity decisions for this batch, with measured evidence. They are teaching decisions, not artifact-count
// targets; C12-Q4 stays OPEN. No many-units-to-one artifact is manufactured.
// ===========================================================================
const byUnitM = (arts: AuthoredSection[], u: string) => arts.filter((a) => (a.canonicalUnitIds ?? []).includes(u));
const checksOfM = (x: AuthoredSection) => x.guidedPractice.length + x.independentPractice.length + x.reasoningApplication.length;
const summaryOfM = (xs: AuthoredSection[]) => xs.map((x) => ({ id: x.contentArtifactId, explanation: x.explanation.length,
  workedExamples: x.workedExamples.length, checks: checksOfM(x), visuals: x.visuals.length, objectives: (x.objectivesTaught ?? []).length,
  requirements: [...new Set((x.objectivesTaught ?? []).flatMap((o) => (o as { requirements?: string[] }).requirements ?? []))].sort(),
  prerequisites: x.sequence.prerequisiteSectionIds }));
const sharedM = (a: AuthoredSection[]) => ({ explanation: a.reduce((n, x) => n + x.explanation.length, 0),
  workedExamples: a.reduce((n, x) => n + x.workedExamples.length, 0), checks: a.reduce((n, x) => n + checksOfM(x), 0) });

export const GRANULARITY_DECISIONS_C130: GranularityDecision[] = [
  {
    id: 'GD-C12-MAT0506', units: ['C12-MAT-05', 'C12-MAT-06'],
    question: 'MAT-05 (computing AB) and MAT-06 (its properties) share §3.4 and the same row-by-column operation. Should they share one artifact?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: [
      'Sharing was evaluated and not adopted. The units ask for different actions: MAT-05 is a procedure (decide conformability, compute row by column), MAT-06 is reasoning about a whole operation (which laws hold, which fail, and the difference between a check, a counterexample and a proof). CBSE lists them as separate requirements (II.1#09.a; II.1#09.b, #10.a, #11.a, #11.b).',
      'MAT-06 needs MAT-05: every property is about products the student can already compute. The properties artifact lists the product artifact as its only prerequisite and does not re-teach the rule.',
      'A shared artifact would hold the measured totals in measured.sharedCandidate in one lesson, with the counterexamples of MAT-06 competing with the procedure of MAT-05 in one "Try it" stage.',
      'No multiple-unit-to-one-artifact implementation is manufactured to close C12-Q4; it stays OPEN.',
    ],
    measure: (arts) => {
      const a = [...byUnitM(arts, 'C12-MAT-05'), ...byUnitM(arts, 'C12-MAT-06')];
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfM(a)], ['sharedCandidate', sharedM(a)],
        ['onePerUnit', a.every((x) => (x.canonicalUnitIds ?? []).length === 1)]];
    },
  },
  {
    id: 'GD-C12-MAT0708', units: ['C12-MAT-07', 'C12-MAT-08'],
    question: 'MAT-08 (symmetric and skew-symmetric matrices) is defined entirely through the transpose (MAT-07). Should the two share one artifact?',
    decision: 'SEPARATE_ARTIFACTS',
    rationale: [
      'Sharing was evaluated and not adopted. MAT-07 is an operation and its four laws (one of them the order reversal (AB)′ = B′A′); MAT-08 is a classification and a theorem (the decomposition) built on those laws. NCERT gives them separate sections (§3.5, §3.6) and CBSE separate requirements (II.1#04.a; II.1#05.a–c).',
      'MAT-08 carries an erratum safeguard (ERR-14) and a square-only restriction that MAT-07 does not have; in one artifact the restriction would appear to apply to the transpose, which is defined for every order.',
      'The symmetric-skew artifact lists the transpose artifact as its prerequisite and only recalls the properties it uses.',
      'Granularity question C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const a = [...byUnitM(arts, 'C12-MAT-07'), ...byUnitM(arts, 'C12-MAT-08')];
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfM(a)], ['sharedCandidate', sharedM(a)],
        ['onePerUnit', a.every((x) => (x.canonicalUnitIds ?? []).length === 1)]];
    },
  },
  {
    id: 'GD-C12-MAT09', units: ['C12-MAT-09'],
    question: 'Should invertible matrices (MAT-09) be its own artifact, or a closing section of the properties artifact (MAT-06)?',
    decision: 'ONE_UNIT_ONE_ARTIFACT',
    rationale: [
      'The unit has its own definition, a proof the syllabus requires (uniqueness, II.1#12.b) and a second theorem ((AB)⁻¹ = B⁻¹A⁻¹); it is a full lesson, not a sidebar.',
      'Placing it inside MAT-06 was evaluated and not adopted: MAT-06 is already the longest artifact of the batch, and the inverse is the hand-off to Chapter 4, where finding inverses begins. Its own artifact keeps that boundary visible: here an inverse is only verified.',
      'Granularity question C12-Q4 stays OPEN.',
    ],
    measure: (arts) => {
      const a = byUnitM(arts, 'C12-MAT-09');
      return [['artifacts', a.map((x) => x.contentArtifactId)], ['separate', summaryOfM(a)]];
    },
  },
];

/** Every authored Chapter 3 completion artifact, in teaching order. */
export const CLASS12_MATRICES_SECTIONS: readonly AuthoredSection[] = [...C12_MAT_STAGE_B, ...C12_MAT_STAGE_C];
