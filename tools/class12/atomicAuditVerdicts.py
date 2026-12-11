#!/usr/bin/env python3
"""v0.84.0-c12.11 — atomic CBSE audit: verdicts from reading the source bodies.

Every child requirement produced by atomicAuditProbe.py gets a verdict here,
made by reading its candidate evidence (and, where flagged, the rendered page).
Each verdict cites:
  teach    — where the requirement is taught: "section pPAGE:LINE" + a verbatim quote
  practice — a worked example or exercise that exercises it (same form), unless
             the verdict says why there is none
and gives a rationale. The build REJECTS any quote that does not occur verbatim
(whitespace-normalised) at the cited location (±2 lines). Keyword hits from the
probe are never accepted as evidence on their own.

Statuses: SUBSTANTIVE_SOURCE_MATCH, PARTIAL_SOURCE_MATCH,
REFERENCE_OR_MENTION_ONLY, SUPPORTING_PREREQUISITE, CBSE_ONLY, UNRESOLVED.
A parent is SUBSTANTIVE only if every child is.

Usage (from repo root): python3 -I tools/class12/atomicAuditVerdicts.py
Writes class12-source/CLASS12_ATOMIC_AUDIT.json
"""
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
INS = os.path.join(SRC, "inspection")
GEN = "tools/class12/atomicAuditVerdicts.py (checkpoint 119, c12.11)"
S, P, M = "SUBSTANTIVE_SOURCE_MATCH", "PARTIAL_SOURCE_MATCH", "REFERENCE_OR_MENTION_ONLY"

# child: (status, teach=(at, quote), practice=(at, quote) | None, rationale)
V = {
 "I.1#01.a": (S, ("1.2 p2:31", "reflexive, if (a, a) ∈ R, for every a ∈ A"), ("1.2 p3:4", "Show that R is an equivalence relation"), "Definition 3(i); applied in Example 2 and onward."),
 "I.1#01.b": (S, ("1.2 p2:32", "symmetric, if (a1, a2) ∈ R implies that (a2, a1) ∈ R"), ("1.2 p3:6", "R is symmetric"), "Definition 3(ii); Example 2 checks it separately, not by implication from reflexivity."),
 "I.1#01.c": (S, ("1.2 p2:33", "transitive, if (a1, a2) ∈ R and (a2, a3) ∈ R implies that (a1, a3) ∈ R"), ("1.2 p3:7", "Moreover, (T1, T2), (T2, T3) ∈ R"), "Definition 3(iii); Example 2 verifies it."),
 "I.1#01.d": (S, ("1.2 p3:5", "Solution R is reflexive, since every triangle is congruent to itself"), ("1.2 p3:6", "R is symmetric"), "Each property is checked separately on given relations; 21 candidate occurrences including 'not reflexive/symmetric/transitive' cases."),
 "I.1#02.a": (S, ("1.2 p3:1", "said to be an equivalence relation if R is"), ("1.2 p3:4", "Show that R is an equivalence relation"), "Definition 4 = reflexive ∧ symmetric ∧ transitive."),
 "I.1#02.b": (S, ("1.2 p3:4", "Show that R is an equivalence relation"), ("1.2 p3:4", "Show that R is an equivalence relation"), "Worked verification in Example 2 (the example is itself the practice evidence)."),
 "I.1#02.c": (S, ("1.2 p4:10", "is called the equivalence class containing zero"), ("1.2 p4:11", "[0] ≠ [1]"), "Equivalence classes constructed for congruence mod 2 on Z; not named by CBSE but part of 'equivalence relations' treatment."),
 "I.1#03.a": (S, ("1.3 p7:25", "is defined to be one-one (or injective), if the images"), ("1.3 p8:7", "Show that f is one-one"), "Definition 5 with explicit domain X and codomain Y."),
 "I.1#03.b": (S, ("1.3 p8:7", "Show that f is one-one"), ("1.3 p11:13", "state whether the function is one-one, onto or"), "Example 7 decides injectivity on a stated domain; Exercise 1.2 Q7 practises it."),
 "I.1#04.a": (S, ("1.3 p7:30", "is said to be onto (or surjective), if every element"), ("1.3 p8:12", "Hence, f is not onto"), "Definition 6; onto relative to the stated codomain (Remark: onto iff Range f = Y)."),
 "I.1#04.b": (S, ("1.3 p8:2", "onto if and only if Range of f = Y"), ("1.3 p8:12", "Hence, f is not onto"), "Codomain dependence made explicit by the Remark and Example 7 (N as codomain)."),
 "I.1#04.c": (S, ("1.3 p8:3", "is said to be one-one and onto (or bijective), if f is"), ("1.3 p11:13", "state whether the function is one-one, onto or"), "Definition 7; Exercise 1.2 Q7."),
 "I.2#01.a": (S, ("2.2 p2:10", "If we restrict its domain to"), ("2.2 p9:12", "Example 1 Find the principal value of sin–1"), "Inverse defined only after restricting sin to a one-one onto branch."),
 "I.2#01.b": (S, ("2.2 p2:19", "domain is [– 1, 1] and range could be any of the intervals"), ("2.2 p9:12", "Example 1 Find the principal value of sin–1"), "Domain and range given per function; NCERT tabulates all six (rendered check pending in the notation inventory)."),
 "I.2#01.c": (S, ("2.2 p9:2", "sin–1x should not be confused with (sin x)–1"), None, "Note 1 states the inverse/reciprocal distinction explicitly. No exercise targets it; a statement-level requirement."),
 "I.2#02.a": (S, ("2.2 p2:25", "is called the principal value branch"), ("2.2 p9:12", "Example 1 Find the principal value of sin–1"), "Principal branch defined; dark portion of graphs marks it."),
 "I.2#02.b": (S, ("2.2 p9:8", "principal branch is called the principal value of that inverse trigonometric"), ("2.2 p9:12", "Example 1 Find the principal value of sin–1"), "Defined in Note 3; Examples 1–2 and Exercise 2.1."),
 "I.2#03.a": (S, ("2.2 p2:39", "Thus, the graph of sin–1 function can be obtained from the graph of original"), None, "Graphs of all six inverse functions drawn (Fig 2.1–2.6, 14 figure references in §2.2) as reflections; no exercise asks for a graph — graph reading is visual, see visual inventory."),
 "II.1#01.a": (S, ("3.2 p3:6", "A matrix is an ordered rectangular array of numbers or functions"), ("3.2 p3:6", "A matrix is an ordered rectangular array"), "Definition 1 and the [aij] notation; Examples 1–3."),
 "II.1#01.b": (S, ("3.2 p3:22", "is called a matrix of order m × n"), ("3.2 p3:23", "have A as 3 × 2 matrix"), "§3.2.1 Order of a matrix."),
 "II.1#02.a": (S, ("3.3 p8:8", "are said to be equal if"), ("3.3 p8:9", "they are of the same order"), "Definition 2: same order AND corresponding entries equal; Example 4 uses it."),
 "II.1#03.a": (S, ("3.3 p6:4", "A matrix is said to be a column matrix if it has only one column"), ("3.3 p6:4", "column matrix if it has only one column"), "Column, row, square, diagonal, scalar matrices each defined with examples (19 candidates)."),
 "II.1#03.b": (S, ("3.3 p7:23", "is called an identity matrix"), ("3.3 p7:26", "We denote the identity matrix of order n by In"), "Defined with notation In."),
 "II.1#03.c": (S, ("3.3 p8:2", "A matrix is said to be zero matrix or null matrix if all its elements are zero"), ("3.3 p8:5", "zero matrix by O"), "Defined with notation O."),
 "II.1#04.a": (S, ("3.5 p28:15", "the matrix obtained by interchanging"), ("3.5 p28:16", "the rows and columns of A is called the transpose of A"), "Definition 3; Examples 19–20 in §3.5."),
 "II.1#05.a": (S, ("3.6 p30:24", "Definition 4 A square matrix A = [aij] is said to be symmetric if A′ = A"), ("3.6 p31:21", "Theorem 2 Any square matrix can be expressed as the sum of a symmetric and a"), "Definition 4 (checked directly: the probe had surfaced Definition 5)."),
 "II.1#05.b": (S, ("3.6 p30:32", "is said to be skew symmetric matrix if"), ("3.6 p30:34", "Therefore 2aii = 0"), "Definition 5, with the diagonal-zero consequence derived."),
 "II.1#05.c": (S, ("3.6 p31:21", "Any square matrix can be expressed as the sum of a symmetric and a"), ("3.6 p31:24", "Proof Let A be a square matrix"), "Theorem 2 proved; Example 22 applies it."),
 "II.1#06.a": (S, ("3.4 p11:3", "the two matrices have to be of the same order"), ("3.4 p11:18", "Since A, B are of the same order 2 × 3"), "Compatibility condition stated and used."),
 "II.1#07.a": (S, ("3.4 p12:12", "In general, we may define multiplication of a matrix by a scalar as follows"), ("3.4.4 p14:10", "k(A +B) = k A + kB"), "kA defined entrywise; §3.4.4 properties."),
 "II.1#08.a": (S, ("3.4.3 p13:25", "The addition of matrices satisfy the following properties"), ("3.4.3 p13:26", "Commutative Law"), "Commutative and associative laws proved entrywise; additive identity and inverse."),
 "II.1#08.b": (S, ("3.4.4 p14:10", "k(A +B) = k A + kB"), ("3.4.4 p14:11", "(ii) k (A + B) = k ([aij] + [bij])"), "Distributive properties of scalar multiplication, proved."),
 "II.1#09.a": (S, ("3.4 p18:20", "The product of two matrices A and B is defined if the number of columns of A is"), ("3.4 p20:13", "Hence AB and BA are both"), "Dimension compatibility stated before the entry formula."),
 "II.1#09.b": (S, ("3.4 p21:21", "The associative law For any three matrices A, B and C"), ("3.4 p21:23", "The distributive law For three matrices A, B and C"), "§3.4.6: associative, distributive, multiplicative identity (stated without proof)."),
 "II.1#10.a": (S, ("3.4 p20:26", "Clearly AB ≠ BA"), ("3.4 p20:27", "In the above example both AB and BA are of different order"), "Example 13 plus the follow-up showing AB ≠ BA even for same-order square matrices."),
 "II.1#11.a": (S, ("3.4 p21:16", "if the product of two matrices is a zero matrix, it is not necessary that one of"), ("3.4 p21:11", "Example 15 Find AB, if A"), "Example 15: A = [0 −1; 0 2], B = [3 5; 0 0], AB = O."),
 "II.1#11.b": (S, ("3.4 p21:11", "Example 15 Find AB, if A"), None, "The only AB = O example uses 2 × 2 matrices, within the CBSE restriction 'square matrices of order 2'."),
 "II.1#12.a": (S, ("3.7 p35:27", "matrix of A and it is denoted by A– 1. In that case A is said to be invertible"), ("3.7 p36:14", "Theorem 4 If A and B are invertible matrices of the same order"), "Definition with AB = BA = I."),
 "II.1#12.b": (S, ("3.7 p36:6", "Theorem 3 (Uniqueness of inverse) Inverse of a square matrix, if it exists, is unique"), ("3.7 p36:7", "Proof Let A = [aij] be a square matrix of order m"), "Theorem 3 with proof — CBSE requires the proof."),
 "II.1#12.c": (S, ("3.2 p4:4", "We shall consider only those matrices whose elements are real numbers or"), None, "The CBSE 'real entries' convention is stated by NCERT itself."),
 "II.2#01.a": (S, ("4.2 p2:11", "Determinant of a matrix of order one"), ("4.2 p2:13", "Determinant of a matrix of order two"), "§4.2.1–4.2.2; Example 1."),
 "II.2#01.b": (S, ("4.2 p2:32", "Determinant of a matrix of order 3 × 3"), ("4.2 p2:34", "This is known as expansion of a determinant along"), "§4.2.3 expansion along any row/column; CBSE bound 'up to 3 × 3' matches NCERT's ceiling."),
 "II.2#01.c": (S, ("4.2 p2:10", "Only square matrices have determinants"), None, "Explicit remark."),
 "II.2#02.a": (S, ("4.4 p9:4", "Minor of an element aij of a determinant is the determinant obtained by"), ("4.4 p9:4", "Definition 1 Minor"), "Definition 1; Examples 9–10."),
 "II.2#02.b": (S, ("4.4 p9:16", "Cofactor of an element aij , denoted by Aij is defined by"), ("4.4 p9:16", "Definition 2 Cofactor"), "Definition 2, Aij = (−1)^(i+j) Mij."),
 "II.2#02.c": (S, ("4.4 p10:26", "sum of the product of elements of any row (or column) with their"), ("4.4 p10:28", "A Note If elements of a row (or column) are multiplied with cofactors of any"), "Expansion by cofactors, and the zero result for alien cofactors."),
 "II.2#03.a": (S, ("4.3 p7:16", "4.3 Area of a Triangle"), ("4.3 p7:33", "Example 6 Find the area of the triangle whose vertices are"), "Area as ½|det|; Examples 6–7, Exercise 4.2."),
 "II.2#03.b": (S, ("4.3 p7:28", "Since area is a positive quantity, we always take the absolute value of the"), ("4.3 p7:30", "If area is given, use both positive and negative values of the determinant for"), "Signed determinant vs area made explicit, including the ± case when area is given."),
 "II.2#03.c": (S, ("4.3 p7:32", "The area of the triangle formed by three collinear points is zero"), ("4.3 p8:33", "are collinear"), "Collinearity test; Exercise 4.2 Q2."),
 "II.2#04.a": (S, ("4.5 p12:25", "Definition 3 The adjoint of a square matrix A = [aij]n × n is defined as the transpose of"), ("4.5 p12:26", "the matrix [Aij]n × n, where Aij is the cofactor"), "adj A = transpose of the cofactor matrix."),
 "II.2#04.b": (S, ("4.5 p13:18", "We state the following theorem without proof"), ("4.5 p13:19", "Theorem 1 If A be any given square matrix of order n"), "Theorem 1 A(adj A) = (adj A)A = |A|I, stated without proof (CBSE does not require one)."),
 "II.2#04.c": (S, ("4.5 p14:8", "Definition 4 A square matrix A is said to be singular if"), ("4.5 p14:12", "Definition 5 A square matrix A is said to be non-singular if"), "Both definitions with examples."),
 "II.2#04.d": (S, ("4.5 p15:8", "Theorem 4 A square matrix A is invertible if and only if A is nonsingular matrix"), ("4.5 p15:9", "Proof Let A be invertible matrix of order n"), "Existence criterion proved; A⁻¹ = adj A / |A| derived."),
 "II.2#05.a": (S, ("4.6 p19:1", "A system of equations is said to be consistent if its solution"), ("4.6 p22:19", "Examine the consistency of the system of equations in Exercises 1 to 6"), "Both definitions; Exercise 4.5 Q1–6."),
 "II.2#05.b": (S, ("4.6 p19:37", "In this case, we calculate (adj A) B"), ("4.6 p22:19", "Examine the consistency of the system of equations in Exercises 1 to 6"), "Case analysis on |A| and (adj A)B; practised in Exercise 4.5 Q1–6 (Q3 is inconsistent)."),
 "II.2#05.c": (P, ("4.6 p19:39", "If (adj A) B ≠ O, (O being zero matrix), then solution does not exist and the"), ("4.6 p22:19", "Examine the consistency of the system of equations in Exercises 1 to 6"), "CBSE says 'number of solutions by examples'. Worked Examples 16–19 all have unique solutions; the singular (inconsistent / infinitely many) case is taught only by the rule and practised only in exercises — no worked example."),
 "II.2#06.a": (S, ("4.6 p19:32", "or X = A–1 B"), ("4.6 p20:3", "Example 16 Solve the system of equations"), "Matrix method; Examples 16–18; Exercise 4.5 Q7–14."),
 "II.2#06.b": (S, ("4.6 p19:6", "having unique solutions only"), ("4.6 p20:3", "Example 16 Solve the system of equations"), "NCERT restricts itself to unique solutions — matches CBSE '(having unique solution)'; two- and three-variable examples."),
 "III.1#01.a": (S, ("5.2 p2:34", "continuity as follows: a function is continuous at x = c if the function is defined at"), ("5.2 p5:1", "Example 7 Is the function defined by f (x) = | x |, a continuous function?"), "Definition via limit = value; 20 examples."),
 "III.1#01.b": (S, ("5.2 p2:1", "the left (respectively right) hand limit of f at 0"), ("5.2 p5:1", "Example 7 Is the function defined by f (x) = | x |, a continuous function?"), "One-sided limits used to test continuity of piecewise functions."),
 "III.1#01.c": (S, ("5.2 p4:38", "domain of f is a singleton, f is a continuous function"), ("5.2 p5:1", "Example 7 Is the function defined by f (x) = | x |, a continuous function?"), "Continuity on the domain, including the singleton-domain edge case."),
 "III.1#01.d": (S, ("5.2 p10:18", "Theorem 1 Suppose f and g be two real functions continuous at a real number c"), ("5.2 p11:23", "Example 17 Discuss the continuity of sine function"), "Algebra of continuous functions."),
 "III.1#01.e": (S, ("5.2 p12:16", "Theorem 2 Suppose f and g are real valued functions such that (f o g) is defined at c"), ("5.2 p12:22", "g (x) = sin x and h (x) = x2"), "Stated without proof; applied."),
 "III.1#02.a": (S, ("5.3 p16:28", "we say that a function f is differentiable at a point c in its domain if both"), ("5.3 p16:27", "we say that f is not differentiable at c"), "Two one-sided difference quotients finite and equal."),
 "III.1#02.b": (S, ("5.3 p17:1", "Theorem 3 If a function f is differentiable at a point c, then it is also continuous at that"), ("5.3 p17:23", "We remark that the converse of the above statement is not true"), "Proved; |x| as counterexample to the converse."),
 "III.1#03.a": (S, ("5.3 p18:20", "Theorem 4 (Chain Rule) Let f be a real valued function which is a composite of two"), ("5.3 p17:39", "f (x) = (2x + 1)3"), "Chain rule stated after a motivating example."),
 "III.1#03.b": (S, ("5.3 p17:38", "5.3.1 Derivatives of composite functions"), ("5.3 p17:39", "f (x) = (2x + 1)3"), "§5.3.1 with Examples 21–23."),
 "III.1#04.a": (S, ("5.3 p21:4", "Example 24 Find the derivative of f given by f (x) = sin–1 x assuming it exists"), ("5.3 p22:20", "y = cos −1"), "Derived via chain rule; table for sin⁻¹, cos⁻¹, tan⁻¹; Exercise 5.3 Q9–15."),
 "III.1#04.b": (S, ("5.3 p22:20", "−1 < x < 1"), ("5.3 p22:20", "y = cos −1"), "Domain conditions carried with the exercises; existence assumed ('assuming it exists') — recorded as a proof restriction."),
 "III.1#05.a": (S, ("5.3 p19:23", "5.3.2 Derivatives of implicit functions"), ("5.3 p20:1", "is implicit that y is a function of x"), "Explicit vs implicit; Examples and Exercise 5.3 Q1–8."),
 "III.1#06.a": (S, ("5.4 p23:25", "The exponential function with positive base b > 1 is the function"), ("5.4 p23:27", "The graph of y = 10x is given in the Fig 5.9"), "Definition 3 with graph."),
 "III.1#06.b": (S, ("5.4 p24:14", "Then we say logarithm of a to base b is x if"), ("5.4 p25:1", "We cannot make a meaningful definition of logarithm of non-positive numbers"), "Definition 4; domain R+ and range R stated."),
 "III.1#06.c": (S, ("5.4 p25:35", "logb pq = logb p + logb q"), ("5.4 p25:32", "Another interesting property of the log function is its effect on products"), "Log laws derived from exponent laws."),
 "III.1#07.a": (S, ("5.4 p26:19", "Theorem 5*"), ("5.4 p27:0", "Let y = cos–1 (ex). Using chain rule, we have"), "Derivatives of e^x and log x stated and used (Example 26)."),
 "III.1#07.b": (S, ("5.4 p26:18", "in the following theorem whose proof we skip"), ("5.4 p26:36", "Please see supplementary material on Page 222"), "Proof deferred to the Supplementary Material (actually folio 223 — see errata). CBSE does not require the proof."),
 "III.1#08.a": (S, ("5.5 p27:26", "By taking logarithm (to base e) the above may be rewritten as"), ("5.5 p27:37", "positive as otherwise their logarithms are not defined"), "Method with its positivity condition; Examples 27–30."),
 "III.1#08.b": (S, ("5.5 p27:25", "y = f (x) = [u(x)]v (x)"), ("5.5 p27:26", "By taking logarithm"), "Functions of the form u^v."),
 "III.1#09.a": (S, ("5.6 p32:3", "is said to be parametric form with t as a parameter"), ("5.6 p32:10", "whenever ≠ 0"), "dy/dx = (dy/dt)/(dx/dt) with dx/dt ≠ 0; Examples 31–34."),
 "III.1#10.a": (S, ("5.7 p34:28", "which is called the second order derivative of y w.r.t. x and"), ("5.7 p34:31", "The second order derivative of f (x) is denoted by f ″(x)"), "Notations d²y/dx², f″, D²y, y″, y₂."),
 "III.2#01.a": (S, ("6.2 p1:26", "represents the rate of change"), ("6.2 p1:19", "rate of change of distance s with"), "dy/dx and its value at x0 as rates; Examples 1–6."),
 "III.2#02.a": (S, ("6.3 p6:32", "Let I be an interval contained in the domain of a real valued function f"), ("6.3 p6:34", "increasing on I if x1 < x2 in I"), "Definition 1 on an interval."),
 "III.2#02.b": (S, ("6.3 p7:19", "Theorem 1 Let f be continuous on [a, b] and differentiable on the open interval"), ("6.3 p11:2", "Therefore, by Theorem 1"), "Sign test applied. ERRATUM: its proof cites 'Mean Value Theorem (Theorem 8 in Chapter 5)', absent from the 2026-27 Chapter 5."),
 "III.2#03.a": (S, ("6.4 p17:5", "points B and D may be regarded as points of local maximum value"), ("6.4 p18:24", "Theorem 3 (First Derivative Test)"), "Local maxima/minima defined geometrically and formally."),
 "III.2#03.b": (S, ("6.4 p18:17", "which either f ′(c) = 0 or f is not differentiable is"), ("6.4 p18:24", "Theorem 3 (First Derivative Test)"), "Critical point includes non-differentiable points."),
 "III.2#03.c": (S, ("6.4 p16:28", "Every continuous function on a closed interval has a maximum and a minimum"), ("6.4 p16:28", "Every continuous function on a closed interval"), "§6.4.1 absolute extrema on a closed interval."),
 "III.2#04.a": (S, ("6.4 p18:23", "Theorem 3 (First Derivative Test) Let f be a function defined on an open interval I"), ("6.4 p19:2", "Figures 6.13 and 6.14, geometrically explain Theorem 3"), "CBSE 'motivated geometrically' is met by Figures 6.13–6.14."),
 "III.2#05.a": (S, ("6.4 p20:17", "Theorem 4 (Second Derivative Test) Let f be a function defined on an interval I"), ("6.4 p20:23", "The test fails if f ′(c) = 0 and f ″(c) = 0"), "Includes the inconclusive case and the fall-back to the first derivative test."),
 "III.3#01.a": (S, ("7.2 p2:39", "then for any arbitrary real number C, (also called constant of integration)"), ("7.2 p2:34", "C is customarily referred to as arbitrary constant"), "Antiderivative family and constant of integration."),
 "III.3#01.b": (S, ("7.2 p4:1", "We already know the formulae for the derivatives of many important functions"), ("7.2 p4:3", "referred to as standard formulae"), "Standard integrals read off from derivatives."),
 "III.3#02.a": (S, ("7.3 p11:41", "In this section, we consider the method of integration by substitution"), ("7.3 p11:42", "can be transformed into another form by changing"), "§7.3.1 with examples and Exercise 7.2."),
 "III.3#03.a": (S, ("7.5 p28:46", "is called proper, otherwise, it"), ("7.5 p29:5", "how to integrate polynomials, the integration of any rational function is reduced to the"), "Proper/improper, reduction by long division."),
 "III.3#03.b": (S, ("7.5 p29:18", "Table 7.2"), ("7.5 p29:19", "Form of the rational function"), "Table 7.2 of partial-fraction forms; Examples 11–16."),
 "III.3#04.a": (S, ("7.6 p36:4", "If we take f as the first function and g as the second function, then this formula"), ("7.6 p36:11", "Then, integration by parts gives"), "Rule stated in words and symbols; Examples 18–21."),
 "III.3#04.b": (S, ("7.6 p36:5", "may be stated as follows"), ("7.6 p36:25", "integration by parts is not applicable to product of"), "Choice of first function and the case where the method fails."),
 "III.3#05.a": (S, ("7.6.1 p39:0", "∫ e [ f ( x ) + f ′( x )] dx = e x f ( x ) + C"), ("7.6.1 p39:0", "e x f ( x ) + C"), "§7.6.1 derived and applied (Example 22)."),
 "III.3#06.a": (S, ("7.4 p20:31", "Therefore, ∫ x2 – a 2 = 2a"), ("7.4 p20:31", "∫ x – a – ∫ x + a"), "Form ∫dx/(x²−a²), formula (1), proved; Example 8(i). Verified on the rendered folio 244/247."),
 "III.3#06.b": (S, ("7.4 p20:1", "∫ a 2 – x 2 = 2a log a – x + C"), None, "Formula (2), proved on folio 244 (rendered)."),
 "III.3#06.c": (S, ("7.4 p20:3", "∫ x 2 + a 2 = a tan"), None, "Formula (3), folio 244 (rendered); Example 9(i) uses it."),
 "III.3#06.d": (S, ("7.4 p20:15", "∫ x 2 + a 2 = log x + x + a + C"), None, "Formulae (4) ∫dx/√(x²−a²) and (6) ∫dx/√(x²+a²): radicals lost in extraction, verified on rendered folio 244."),
 "III.3#06.e": (S, ("7.4 p20:12", "∫ a 2 – x 2 = sin a"), None, "Formula (5) = sin⁻¹(x/a): verified on rendered folio 244; Example 8(ii)."),
 "III.3#06.f": (S, ("7.4 p23:3", "as in (9) and transform the integral into known standard forms"), None, "Formula (7) ∫dx/(ax²+bx+c) by completing the square; Example 9(i)(ii) (rendered folio 247)."),
 "III.3#06.g": (S, ("7.4 p23:3", "as in (9) and transform the integral into known standard forms"), None, "Formula (8) ∫dx/√(ax²+bx+c); Example 9(iii) (rendered folio 247)."),
 "III.3#06.h": (S, ("7.4 p22:33", "To find the integral of the type"), ("7.4 p22:39", "px + q = A (ax 2 + bx + c) + B = A (2ax + b) + B"), "Formula (9) with the A·(derivative)+B split; Example 10(i)."),
 "III.3#06.i": (S, ("7.4 p23:2", "For the evaluation of the integral of the type"), ("7.4 p25:32", "(i)   ∫ 2 x 2 + 6 x + 5 dx"), "Formula (10) (rendered folio 247); Example 10(ii)."),
 "III.3#07.a": (S, ("7.6 p40:43", "x2 x2 − a 2 + a2"), None, "§7.6.2 (i) ∫√(x²−a²)dx derived by parts with 1 as second function (rendered folio 265/266)."),
 "III.3#07.b": (S, ("7.6 p41:21", "∫ x 2 + a 2 dx ="), None, "§7.6.2 (ii) ∫√(x²+a²)dx."),
 "III.3#07.c": (S, ("7.6.2 p40:26", "Here, we discuss some special types of standard integrals based on the technique of"), None, "§7.6.2 (iii) ∫√(a²−x²)dx; the radicand is lost in extraction (zero probe hits) and was verified on the rendered page; used in the worked example on folio 266."),
 "III.3#07.d": (S, ("7.6.2 p42:13", "x2 + 4x + 1"), None, "∫√(ax²+bx+c)dx: worked example ∫√(3−2x−x²)dx by completing the square 'using 7.6.2 (iii)' and Exercise 7.7 Q3–8 — verified on rendered folio 266 (radicals lost in extraction)."),
 "III.3#08.a": (S, ("7.7 p43:8", "lower limit of the integral and b is called the upper limit of the integral"), ("7.7 p43:11", "points, i.e., F(b) – F(a)"), "One-paragraph definition presupposed by 'evaluation of definite integrals'."),
 "III.3#09.a": (S, ("7.8 p43:37", "the area function. Then A′′(x) = f (x), for all x ∈ [a, b]"), None, "Area function defined in §7.8.1 and used in Theorem 1. The extracted 'A′′(x)' is an EXTRACTION defect: the rendered folio 267 prints A′(x) = f(x) (see errata)."),
 "III.3#09.b": (S, ("7.8 p43:36", "Theorem 1 Let f be a continuous function on the closed interval [a, b] and let A (x) be"), None, "First FTC stated."),
 "III.3#09.c": (S, ("7.8 p44:4", "Theorem 2 Let f be continuous function defined on the closed interval [a, b] and F be"), ("7.8 p44:10", "of f at the upper limit b – value of the same anti derivative at the lower limit a"), "Second FTC stated and applied (Example 25, Exercise 7.9)."),
 "III.3#09.d": (S, ("7.8 p43:34", "However, we only state them as their proofs are beyond the scope of this text book"), None, "NCERT omits the proofs, matching CBSE '(without proof)'."),
 "III.3#10.a": (S, ("7.10 p49:49", "P0 : ∫ a f ( x) dx = ∫ a f (t ) dt"), ("7.10 p49:51", "P1 : ∫ a f ( x) dx = – ∫ b f ( x) dx"), "Properties P0–P7 (P7: even/odd functions on [−a, a]; corrected c12.15 from a stale P0–P6 label) with Examples 28–42 (15 examples)."),
 "III.3#11.a": (S, ("7.9 p48:39", "with new limits"), ("7.9 p49:2", "The new limits are, when x = 0, t = 0 and"), "Evaluation by F(b)−F(a) and by substitution with changed limits."),
 "III.4#01.a": (S, ("8.2 p1:30", "y = f (x), x-axis and the ordinates x = a and"), ("8.2 p3:2", "Example 1 Find the area enclosed by the circle x2 + y2 = a2"), "Vertical-strip derivation."),
 "III.4#01.b": (S, ("8.2 p2:9", "the curve x = g (y), y-axis and the lines y = c"), ("8.2 p5:30", "Area of the region bounded by the curve y = 4x, y-axis and the line y = 3 is"), "Horizontal strips; also used in the ellipse 'alternatively' solution."),
 "III.4#01.c": (S, ("8.2 p2:15", "Remark If the position of the curve under consideration is below the x-axis, then since"), ("8.2 p6:7", "Area of the region ADEA"), "Signed integral vs area; Misc Example 3 splits at the axis crossing."),
 "III.4#02.a": (S, ("8.2 p3:2", "Example 1 Find the area enclosed by the circle x2 + y2 = a2"), ("8.2 p5:24", "bounded by the circle x2 + y2 = 4 and the lines"), "Worked and practised."),
 "III.4#02.b": (P, ("8.1 p1:19", "area between lines and arcs of circles, parabolas and"), ("8.2 p5:30", "Area of the region bounded by the curve y = 4x, y-axis and the line y = 3 is"), "The general method is taught, but no worked example uses a parabola. Parabolas appear only in practice: Exercise 8.1 Q4 (y² = 4x, verified on the rendered folio 296) and Miscellaneous Exercise Q1(i) (y = x²). The introduction promises them; the section body does not teach one."),
 "III.4#02.c": (S, ("8.2 p4:16", "Example 2 Find the area enclosed by the ellipse"), ("8.2 p5:18", "Find the area of the region bounded by the ellipse"), "Worked by vertical and horizontal strips; Exercise 8.1 Q1–2."),
 "III.4#02.d": (S, ("8.2 p5:36", "Example 3 Find the area of the region bounded by the line y = 3x + 2, the x-axis and"), ("8.2 p5:24", "bounded by the circle x2 + y2 = 4 and the lines"), "Line worked in Misc Example 3."),
 "III.5#01.a": (S, ("9.2 p2:9", "In general, an equation involving derivative (derivatives) of the dependent variable"), ("9.2 p2:11", "A differential equation involving derivatives of the dependent variable with respect"), "Definition; ordinary DE."),
 "III.5#02.a": (S, ("9.2 p2:32", "Order of a differential equation is defined as the order of the highest order derivative of"), None, "§9.2.1 with examples; Exercise 9.1."),
 "III.5#02.b": (S, ("9.2 p3:12", "equation must be a polynomial equation in derivatives"), ("9.2 p3:28", "is a polynomial equation in y′ (not a polynomial in y though)"), "Degree defined only for polynomial equations in derivatives; non-example given."),
 "III.5#03.a": (S, ("9.3 p6:5", "The solution which contains arbitrary constants is called the general solution"), ("9.3 p7:30", "The number of arbitrary constants in the particular solution of a differential equation"), "§9.3; Exercise 9.2."),
 "III.5#03.b": (S, ("9.3 p6:4", "is called a particular solution of the given differential equation"), ("9.3 p7:30", "The number of arbitrary constants in the particular solution"), "Particular solutions from initial conditions."),
 "III.5#04.a": (S, ("9.4 p8:7", "If h (y) ≠ 0, separating the variables, (2) can be rewritten as"), ("9.4 p7:36", "9.4.1 Differential equations with variables separable"), "Method with its h(y) ≠ 0 condition; Examples 4–9, Exercise 9.3."),
 "III.5#05.a": (S, ("9.4 p13:31", "A function F(x, y) is said to be homogeneous function of degree n if"), ("9.4 p14:26", "Therefore, a function F (x, y) is a homogeneous function of degree n if"), "Definition with λ-scaling and the x^n g(y/x) form."),
 "III.5#05.b": (S, ("9.4 p16:16", "To solve it we make the substitution"), ("9.4 p16:17", "y = vx"), "Examples 10–12."),
 "III.5#05.c": (S, ("9.4 p19:40", "To solve it, we make the substitution"), ("9.4 p19:41", "x = vy"), "Both variable conventions (dy/dx and dx/dy forms), Example 13."),
 "III.5#06.a": (S, ("9.4 p24:22", "is called Integrating Factor"), ("9.4 p25:6", "Find the Integrating Factor (I.F) ="), "dy/dx + Py = Q with I.F. = e^∫P dx; Examples 14–19, Exercise 9.4."),
 "III.5#06.b": (S, ("9.4 p25:11", "where, P1 and Q1 are constants or functions of y only"), ("9.4 p25:13", "x . (I.F) = ∫ ( Q1 × I.F ) dy + C"), "The dx/dy + P1x = Q1 convention CBSE names separately."),
 "IV.1#01.a": (S, ("10.1 p1:12", "is a real number. Such quantities are called scalars"), ("10.1 p1:19", "quantities, namely, scalar quantities such as length, mass"), "In §10.1 — the introduction carries this instruction."),
 "IV.1#01.b": (S, ("10.2 p2:4", "line segment (Fig 10.1(iii)). Thus, a directed line segment has magnitude as well as"), ("10.2 p2:21", "| |= x2 + y 2 + z2"), "Magnitude defined and computed."),
 "IV.1#02.a": (S, ("10.2 p3:6", "cos γ are called direction cosines of the vector"), ("10.2 p3:6", "direction cosines of the vector"), "Direction angles and cosines of a vector."),
 "IV.1#02.b": (S, ("10.2 p3:29", "cosines are called as direction ratios of vector"), ("10.2 p4:0", "ANote One may note that"), "Direction ratios proportional to the cosines."),
 "IV.1#03.a": (S, ("10.3 p4:4", "A vector whose initial and terminal points coincide, is called a zero vector"), ("10.3 p4:5", "Zero vector can not be assigned a definite direction"), "Defined with the no-direction caveat."),
 "IV.1#03.b": (S, ("10.3 p4:8", "A vector whose magnitude is unity (i.e., 1 unit) is called a unit vector"), ("10.3 p4:8", "unit vector"), "Defined; Exercise 10.1."),
 "IV.1#03.c": (S, ("10.3 p4:12", "Collinear Vectors Two or more vectors are said to be collinear if they are parallel to"), ("10.3 p4:14", "Equal Vectors Two vectors are said to be equal, if they have the same"), "Collinear, equal, coinitial defined."),
 "IV.1#03.d": (S, ("10.3 p4:17", "Negative of a Vector A vector whose magnitude is the same as that of a given vector"), None, "Defined."),
 "IV.1#03.e": (P, ("10.3 p4:12", "Collinear Vectors Two or more vectors are said to be collinear if they are parallel to"), None, "CBSE lists 'parallel' and 'collinear' vectors as distinct types. NCERT never defines parallel vectors as a type: 'parallel' appears only inside the definition of collinear vectors (and of free vectors). Covered through collinearity only."),
 "IV.1#04.a": (S, ("10.2 p2:18", "is called the position vector of the point P with respect"), None, "Position vector and its magnitude by the distance formula; negative of a vector in §10.3."),
 "IV.1#05.a": (S, ("10.5 p11:6", "as the scalar components of"), ("10.5 p11:5", "This form of any vector is called its component form"), "§10.5.1 component form; Examples 4–8."),
 "IV.1#06.a": (S, ("10.4 p6:9", "This is known as the triangle law of vector addition"), None, "Triangle law with figures (Fig 10.8)."),
 "IV.1#06.b": (S, ("10.4 p7:22", "the parallelogram law of vector addition"), None, "Parallelogram law and its equivalence to the triangle law."),
 "IV.1#06.c": (S, ("10.4 p7:30", "Property 1 For any two vectors"), ("10.4 p8:12", "Property 2 For any three vectors a , b and c"), "Commutative and associative, proved geometrically."),
 "IV.1#07.a": (S, ("10.5 p9:10", "λ, denoted as λ , is called the multiplication of vector by the scalar λ"), ("10.5 p9:11", "is also a vector, collinear to t"), "Magnitude |λ||a|, direction by sign of λ."),
 "IV.1#08.a": (S, ("10.5 p15:16", "Case I When R divides PQ internally (Fig 10.16)"), ("10.5 p16:1", "Case II When R divides PQ externally (Fig 10.17)"), "Section formula; Example 11."),
 "IV.1#08.b": (P, ("10.5 p16:1", "Case II When R divides PQ externally (Fig 10.17)"), ("10.5 p16:2", "We leave it to the reader as an exercise to verify"), "External division is stated but its derivation is left to the reader. CBSE names only 'dividing a line segment in a given ratio', so the internal case meets the requirement; recorded as partial only for the external case."),
 "IV.1#09.a": (S, ("10.6 p18:28", "Definition 2 The scalar product of two nonzero vectors"), ("10.6 p19:8", "perpendicular to each other"), "Definition with the angle θ."),
 "IV.1#09.b": (S, ("10.6 p20:12", "Then the projection of on l is a vector"), ("10.6 p21:1", "is called the projection vector, and its magnitude"), "Geometric interpretation via projection (§10.6.2)."),
 "IV.1#09.c": (S, ("10.6 p19:23", "Property 1 (Distributivity of scalar product over addition)"), ("10.6 p20:1", "Property 2 Let be any two vectors, and l be any scalar"), "Properties and the component formula."),
 "IV.1#09.d": (S, ("10.6 p19:8", "perpendicular to each other"), ("10.6 p19:14", "for mutually perpendicular unit vectors"), "Angle and perpendicularity applications; Examples 13–21."),
 "IV.1#10.a": (S, ("10.6 p26:7", "Definition 3 The vector product of two nonzero vectors"), ("10.6 p31:1", "Example 25 Find the area of a parallelogram whose adjacent sides are given"), "Right-handed system (Fig 10.22)."),
 "IV.1#10.b": (S, ("10.6 p31:1", "Example 25 Find the area of a parallelogram whose adjacent sides are given"), ("10.6 p31:3", "Solution The area of a parallelogram with as its adjacent sides is given"), "Area application."),
 "IV.1#10.c": (S, ("10.6 p29:7", "= (a1iˆ + a2 ˆj + a3kˆ ) × (b1iˆ + b2 ˆj + b3kˆ )"), ("10.6 p31:3", "Solution The area of a parallelogram"), "Component formula derived from the unit-vector products."),
 "IV.2#01.a": (S, ("11.2 p2:20", "But l2 + m2 + n2 = 1"), ("11.2 p2:21", "Therefore k (a2 + b2 + c2) = 1"), "Direction cosines of a line, the identity, and ratios ↔ cosines."),
 "IV.2#01.b": (S, ("11.2 p4:1", "x2 − x1 y2 − y1 z2 − z1"), ("11.2 p3:25", "Similarly cos α = and cos β ="), "§11.2.1 line through two points; Examples 1–5."),
 "IV.2#02.a": (S, ("11.3 p6:8", "i.e. λ = r −a"), ("11.3 p6:9", "Conversely, for each value of the"), "Vector form r = a + λb (arrows lost in extraction; notation inventory)."),
 "IV.2#02.b": (S, ("11.3 p6:20", "Derivation of cartesian form from vector form"), ("11.3 p6:21", "Let the coordinates of the given point A be (x1, y1, z1) and the direction ratios of"), "Cartesian form derived; Example 6."),
 "IV.2#03.a": (S, ("11.5 p9:43", "such pair of lines are non coplanar and"), ("11.5 p10:7", "For skew lines, the line of the shortest distance will be perpendicular to both"), "Skew lines defined with the room illustration (Fig 11.5)."),
 "IV.2#04.a": (S, ("11.5 p10:8", "11.5.1 Distance between two skew lines"), ("11.5 p12:7", "Example 9 Find the shortest distance between the lines l1 and l2 whose vector"), "Vector and Cartesian formulas; Examples 9–10, Exercise 11.2."),
 "IV.2#04.b": (S, ("11.5 p11:19", "11.5.2 Distance between parallel lines"), ("11.5 p12:6", "Hence, the distance between the given parallel lines is"), "Parallel case derived."),
 "IV.2#05.a": (S, ("11.4 p7:22", "cos θ = ... (1)"), ("11.4 p8:7", "cos θ = | l1 l2 + m1m2 + n1n2 |"), "Via direction ratios and via cosines; Examples 7–8."),
 "IV.2#05.b": (S, ("11.4 p8:11", "Two lines with direction ratios a1, b1, c1 and a2, b2, c2 are"), ("11.4 p8:13", "a1a2 + b1b2 + c1c2 = 0"), "Perpendicular and parallel conditions."),
 "V.1#01.a": (S, ("12.2 p2:27", "x≥0 ... (1)"), ("12.2 p2:29", "(Non-negative constraints)"), "Constraints and non-negativity named."),
 "V.1#01.b": (S, ("12.2 p3:25", "Objective function Linear function Z = ax + by, where a, b are constants, which has"), ("12.2 p3:3", "Z = 250x + 75y (called objective function)"), "Optimisation terminology."),
 "V.1#02.a": (S, ("12.2 p5:12", "by linear inequalities, this optimal value must occur at a corner point* (vertex) of the"), ("12.2 p6:21", "Example 1 Solve the following linear programming problem graphically"), "Corner point method with steps; Examples 1–5, Exercise 12.1."),
 "V.1#03.a": (S, ("12.2 p4:17", "region, therefore, is called the feasible region for the problem"), ("12.2 p4:22", "feasible region for the problem. The region other than feasible region is called an"), "Feasible and infeasible regions."),
 "V.1#03.b": (S, ("12.2 p5:33", "A feasible region of a system of linear inequalities is said to be bounded if it can be enclosed within a"), ("12.2 p6:13", "M is the maximum value of Z, if the open half plane determined by"), "Bounded/unbounded, with the open-half-plane check for unbounded regions."),
 "V.1#03.c": (S, ("12.2 p8:5", "subject to the constraints: x + 3y ≤ 60"), ("12.2 p11:12", "subject to x + 2y ≤ 120, x + y ≥ 60, x – 2y ≥ 0, x, y ≥ 0."), "Every worked example and exercise read: none exceeds three non-trivial constraints (Examples 3–4 and Exercises 7–9 have exactly three)."),
 "V.1#04.a": (S, ("12.2 p5:1", "Optimal (feasible) solution: Any point in the feasible region that gives the optimal"), ("12.2 p4:18", "Every point of this"), "Feasible, infeasible and optimal solutions defined."),
 "V.1#04.b": (S, ("12.2 p5:9", "Theorem 1 Let R be the feasible region (convex polygon) for a linear programming"), ("12.2 p5:14", "Theorem 2 Let R be the feasible region for a linear programming problem, and let"), "Stated; proofs 'beyond the scope of the book'."),
 "V.1#04.c": (S, ("12.2 p10:15", "problem is having no feasible region and"), ("12.2 p11:18", "10. Maximise Z = x + y, subject to x – y ≤ –1, –x + y ≤ 0, x, y ≥ 0."), "Worked Example 5 (x + y ≥ 8, 3x + 5y ≤ 15; Fig 12.6) has no feasible region and hence no feasible solution; Exercise 12.1 Q10 practises it. CORRECTED at checkpoint 119: an earlier verdict called this exercise-only — the probe had searched only for 'optimal', and the figure inspection of folio 403 exposed the error."),
 "VI.1#01.a": (S, ("13.2 p2:37", "that F has already occurred, and is denoted by P (E|F)"), ("13.2 p2:39", "Thus P(E|F) ="), "Definition with P(F) ≠ 0; Examples 1–7."),
 "VI.1#01.b": (S, ("13.2 p3:25", "Property 1 P (S|F) = P(F|F) = 1"), ("13.2 p3:34", "Property 2 If A and B are any two events of a sample space S and F is an event"), "Properties with proofs."),
 "VI.1#02.a": (S, ("13.3 p10:30", "The above result is known as the multiplication rule of probability"), ("13.3 p11:11", "By multiplication rule of probability, we have"), "Two-event rule and the three-event extension; Examples 8–9."),
 "VI.1#03.a": (S, ("13.4 p13:1", "Definition 2 Two events E and F are said to be independent, if"), ("13.4 p13:30", "Three events A, B and C are said to be mutually independent, if"), "Definition via conditional probability and the product form."),
 "VI.1#03.b": (S, ("13.4 p13:19", "Moreover, mutually exclusive events never have an outcome common, but"), ("13.4 p13:18", "whereas mutually exclusive is defined in term of events"), "Independent vs mutually exclusive contrasted explicitly."),
 "VI.1#03.c": (S, ("13.4 p13:30", "Three events A, B and C are said to be mutually independent, if"), None, "All four conditions stated."),
 "VI.1#04.a": (S, ("13.5 p18:37", "A set of events E1, E2, ..., En is said to represent a partition of the sample space S if"), ("13.5 p19:4", "S if they are pairwise disjoint, exhaustive and have nonzero probabilities"), "§13.5.1."),
 "VI.1#04.b": (S, ("13.5 p19:12", "13.5.2 Theorem of total probability"), ("13.5 p19:13", "Let {E1, E2,...,En} be a partition of the sample space S, and suppose that each of the"), "Proved; used in Bayes examples."),
 "VI.1#05.a": (S, ("13.5 p18:31", "of finding reverse probability b"), ("13.5 p18:20", "Consider that there are two bags I and II"), "Bayes' theorem proved; Examples 13–19, Exercise 13.3."),
 "VI.1#05.b": (S, ("13.5 p21:3", "The probability P(Ei) is called the priori probability of the hypothesis Ei"), ("13.5 p21:4", "The conditional probability P(Ei |A) is called a posteriori probability of the"), "Prior/posterior terminology."),
}
NEW_CHILDREN = {
    "II.2#05.c": "worked example of a singular (inconsistent / non-unique) system — CBSE 'number of solutions by examples'",
    "V.1#04.c": "infeasible problem (empty feasible region) — CBSE 'infeasible solutions'",
}


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def load(sec):
    p = os.path.join(INS, "bodies", f"{sec}.txt")
    out = {}
    for raw in open(p).read().splitlines():
        m = re.match(r"\[p(\d+):(\d+)\] (.*)$", raw)
        if m:
            out[(int(m.group(1)), int(m.group(2)))] = m.group(3)
    return out


def check(at, quote):
    sec, loc = at.split(" ")
    pg, ln = map(int, loc[1:].split(":"))
    body = load(sec)
    window = " ".join(body.get((pg, ln + d), "") for d in (-2, -1, 0, 1, 2))
    return norm(quote) in norm(window)


# c12.15 (checkpoint 123): corrected labels keep their earlier wording here
LABEL_HISTORY = {
    "III.3#10.a": [{"requirement": "properties P0-P6 of definite integrals", "through": "checkpoint 122 (c12.14)",
                    "correctedIn": "checkpoint 123 (c12.15)",
                    "reason": "§7.10 prints eight properties P0–P7 (P7: even/odd on [−a, a]); the c12.11 label stopped at P6"}],
}


def main():
    probes = json.load(open(os.path.join(INS, "CLASS12_ATOMIC_PROBES.json")))["probes"]
    corr = json.load(open(os.path.join(SRC, "CLASS12_CBSE_NCERT_CORRESPONDENCE.json")))
    parents = {}
    for t in corr["topics"]:
        for k, r in enumerate(t["items"], 1):
            parents[f"{t['cbseUnit']}.{t['cbseTopicNo']}#{k:02d}"] = {"cbseItem": r["cbseItem"], "discoveryOwner": r.get("ownerSection")}
    children = dict(probes)
    for cid, req in NEW_CHILDREN.items():
        children[cid] = {"requirement": req, "hitCount": None, "addedByReading": True}
    missing = [c for c in children if c not in V]
    extra = [c for c in V if c not in children]
    bad = []
    rows = []
    for cid in sorted(children, key=lambda c: (c.split("#")[0], c)):
        st, teach, prac, why = V[cid]
        ok_t = check(*teach)
        ok_p = check(*prac) if prac else None
        if not ok_t or ok_p is False:
            bad.append({"child": cid, "teach": ok_t, "practice": ok_p})
        rows.append({"child": cid, "parent": cid.rsplit(".", 1)[0], "requirement": children[cid]["requirement"],
                     "status": st, "teach": {"at": teach[0], "quote": teach[1], "verified": ok_t},
                     "practice": None if not prac else {"at": prac[0], "quote": prac[1], "verified": ok_p},
                     "rationale": why, "probeHits": children[cid].get("hitCount"),
                     "addedByReading": children[cid].get("addedByReading", False)})
        if cid in LABEL_HISTORY:
            rows[-1]["labelHistory"] = LABEL_HISTORY[cid]
    if missing or extra or bad:
        print(json.dumps({"missing": missing, "extra": extra, "unverifiedQuotes": bad}, indent=1, ensure_ascii=False))
        sys.exit(1)
    by_parent = {}
    for r in rows:
        by_parent.setdefault(r["parent"], []).append(r["status"])
    order = [S, "SUPPORTING_PREREQUISITE", P, M, "UNRESOLVED", "CBSE_ONLY"]
    prow = []
    for pid, info in parents.items():
        sts = by_parent[pid]
        worst = max(sts, key=lambda s: order.index(s))
        prow.append({"parent": pid, "cbseItem": info["cbseItem"], "discoveryOwner": info["discoveryOwner"],
                     "children": len(sts), "status": worst})
    count = lambda xs, k: sum(1 for x in xs if x["status"] == k)
    doc = {"generatedBy": GEN,
           "method": "Discovery (keyword) evidence from CLASS12_CBSE_NCERT_CORRESPONDENCE.json is retained but is not accepted as verification. Every child requirement was judged by reading its source body; each verdict quotes the teaching location verbatim (machine-checked) and, where it exists, a worked example or exercise. Notation-sensitive items were checked on rendered pages.",
           "denominators": {"parents": len(prow), "children": len(rows), "childrenAddedByReading": len(NEW_CHILDREN)},
           "parentStatusCounts": {k: count(prow, k) for k in order if count(prow, k)},
           "childStatusCounts": {k: count(rows, k) for k in order if count(rows, k)},
           "allQuotesVerified": True,
           "parents": prow, "children": rows}
    with open(os.path.join(SRC, "CLASS12_ATOMIC_AUDIT.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({k: doc[k] for k in ("denominators", "parentStatusCounts", "childStatusCounts")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
