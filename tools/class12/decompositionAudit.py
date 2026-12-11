#!/usr/bin/env python3
"""Checkpoint 123 — AUTHORED independent decomposition-hardening audit (data).

Every judgment here was made by re-reading the hardened source evidence (page
readings, atomic-audit teach quotes, the CBSE re-read and the NCERT pages where
noted), not by comparing generator outputs with each other. The builder attaches
the page-reading evidence for each audited unit from inspection/readings and
validates every reference. Sampling is NOT exhaustive mathematical review.
"""

# selection tags: REUSE, EXTENSION, NEW_MODEL, MULTI_SECTION, SHARED_KEY, PREREQ_FRAGMENT, HIGH_MATH_RISK, OBLIGATION, BRIEF_NAMED
AUDIT = [
    ("C12-REL-01", ["MULTI_SECTION", "EXTENSION", "BRIEF_NAMED"], [2, 3],
     "Definitions 1–3 and Example 1 (§1.2, p2) define empty, universal, reflexive, symmetric, transitive; p3 begins equivalence",
     "decide each property with proof or counterexample", "I.1#01.a–d taught at 1.2 p2", "RETAIN: §1.1 merged as its definitional introduction; equivalence split off (new object)",
     "C11-RF-02 relation as subset of A × B", "roster / set-builder; Fig 1.1 optional", "properties are relative to the stated set", "RETAIN"),
    ("C12-REL-05", ["PREREQ_FRAGMENT", "REUSE"], [12],
     "Definition 8 (gof) with Examples 15–16 inside §1.4 (p12); no exercise set in §1.4",
     "form g∘f and its domain condition; g∘f ≠ f∘g", "no CBSE child (NOT_SUMMATIVE); required by §5.2 Theorem 2 and the chain rule", "RETAIN as REQUIRED_PREREQUISITE",
     "Class 11 composition is helpful review only (edge downgraded to HELPFUL): §1.4 re-teaches it", "Fig 1.5 arrow diagram REQUIRED", "range(f) ⊆ domain(g)", "RETAIN"),
    ("C12-REL-06", ["PREREQ_FRAGMENT", "EXTENSION"], [12, 13],
     "Definition 9 (invertible ⇔ one-one and onto) with Example 17 (§1.4)",
     "explain invertibility; find a simple inverse", "no CBSE child; required by §2.2 (2.2 p2:0 quote)", "RETAIN",
     "REL-04 (bijectivity) is a genuine REQUIRED prerequisite: invertibility is characterised by it", "f⁻¹ notation (INV family)", "inverse exists only for bijections", "RETAIN"),
    ("C12-ITF-01", ["HIGH_MATH_RISK", "SHARED_KEY", "EXTENSION"], [1, 2, 9],
     "§2.1 recall and §2.2 restriction of each trig function; Note on p9 that sin⁻¹x ≠ (sin x)⁻¹",
     "define each inverse trig function on its branch; state domain and range", "I.2#01.a–c", "RETAIN: definitions/domains vs principal values vs graphs are three actions",
     "REL-06, C11-TRG-05", "table L-2.TABLE required", "branch intervals; ERR-56 rendered interval defect", "RETAIN"),
    ("C12-ITF-02", ["SHARED_KEY", "HIGH_MATH_RISK"], [2, 9, 13],
     "principal branches (§2.2), §2.3/F1 recall, Misc Example 6 on p13 (sin⁻¹(sin 3π/5))",
     "find principal values incl. compositions on restricted ranges", "I.2#02.a–b", "RETAIN; the §2.3 properties stay OPTIONAL_ENRICHMENT",
     "ITF-01, C11-TRG-04", "branch table", "sin⁻¹(sin x) = x only on [−π/2, π/2]", "RETAIN"),
    ("C12-MAT-02", ["SHARED_KEY", "NEW_MODEL"], [6, 7, 8],
     "column, row, square, diagonal, scalar, identity, zero (pp6–8)", "classify matrices by shape and entry pattern", "II.1#03.a–c",
     "RETAIN as a canonical unit; whether it shares an artifact with MAT-03 is a pilot question (C12-Q4)", "MAT-01", "arrays only", "none", "RETAIN"),
    ("C12-MAT-03", ["SHARED_KEY", "NEW_MODEL"], [8, 9],
     "§3.3.1 Definition 2 (equality) and Examples 4–5 (solve entry equations)", "use equality to solve for unknown entries", "II.1#02.a",
     "RETAIN: a solving action distinct from classification", "MAT-01", "arrays with unknown entries", "orders must match", "RETAIN"),
    ("C12-MAT-04", ["MULTI_SECTION", "NEW_MODEL", "BRIEF_NAMED"], [11, 12, 13, 14, 15],
     "§3.4.1–3.4.4: sum, scalar multiple, negative, difference and their properties (pp11–15)", "linear operations on matrices and their properties",
     "II.1#06.a, #07.a, #08.a, #08.b", "RETAIN: one linear-structure objective; multiplication split off", "MAT-01", "arrays", "addition only for equal orders", "RETAIN"),
    ("C12-MAT-06", ["HIGH_MATH_RISK", "NEW_MODEL", "BRIEF_NAMED"], [20, 21, 22, 23],
     "non-commutativity Examples 13–14, zero product Example 15, §3.4.6 properties (pp20–23)", "use product properties; construct counterexamples",
     "II.1#09.b, #10.a, #11.a, #11.b", "RETAIN: misconception load justifies separation from computing products", "MAT-05", "2 × 2 arrays", "zero-divisor examples restricted to order 2 (CBSE)", "RETAIN"),
    ("C12-DET-05", ["HIGH_MATH_RISK", "MULTI_SECTION", "NEW_MODEL", "BRIEF_NAMED"], [12, 13, 14, 15, 16],
     "§4.5.1 adjoint, Theorem 1 A(adj A) = |A|I, singular/non-singular, Theorem 4 with proof, Examples 12–15",
     "adjoint and inverse by formula", "II.2#04.a–d", "RETAIN: the adjoint exists only to reach the inverse", "DET-04, MAT-09, MAT-07", "arrays; L-4.ADJ2 optional", "inverse iff |A| ≠ 0", "RETAIN"),
    ("C12-DET-06", ["OBLIGATION", "HIGH_MATH_RISK", "BRIEF_NAMED"], [19, 20, 22],
     "§4.6 definitions, Case I, Case II: (adj A)B ≠ O inconsistent; (adj A)B = O 'may be either consistent or inconsistent' (p20, folio 95); Exercise 4.5 Q1–6",
     "classify a system as unique / none / infinitely many; decide the inconclusive case by elimination",
     "II.2#05.a–c (c partial: no worked singular example)",
     "CORRECT: objective over-claimed the adjugate test; now distinguishes four cases and adds elimination (no rank theory)",
     "DET-05 (|A|, adj A); elimination of simple systems is assumed prior knowledge", "system ↔ matrix equation", "(adj A)B = O is inconclusive", "CORRECTED"),
    ("C12-DET-07", ["HIGH_MATH_RISK"], [19, 20, 21, 22],
     "§4.6.1 Case I and Examples 16–18 (unique solutions only; Note p19)", "solve AX = B by X = A⁻¹B", "II.2#06.a–b",
     "RETAIN; DET-06 → DET-07 downgraded to HELPFUL (|A| ≠ 0 from DET-05 suffices for uniqueness)", "DET-05, MAT-05", "matrix equation", "two or three variables, unique solution", "RETAIN"),
    ("C12-CTY-01", ["HIGH_MATH_RISK", "MULTI_SECTION", "EXTENSION"], [1, 2, 3, 7, 8],
     "§5.2 informal step examples, Definition 1, Examples 1–13 incl. piecewise (pp1–9)", "continuity at a point via one-sided limits",
     "III.1#01.a–b", "RETAIN; global/algebraic continuity split (CTY-02)", "C11-LIM-02, C11-LIM-03", "Figs 5.1–5.2 required; 5.3–5.5 optional", "c in the domain; ERR-19/ERR-20 figures", "RETAIN"),
    ("C12-CTY-07", ["REUSE", "BRIEF_NAMED"], [23, 24, 25, 26],
     "§5.4 Definitions 3–4, log properties (1)–(6), Theorem 5* stated (proof skipped, footnote to folio 223)",
     "use exp/log definitions and laws and the two derivatives", "III.1#06.a–c, #07.a–b",
     "RETAIN as one canonical objective; lesson-level split (concept vs derivatives) is a C12-Q4 pilot question. ARCHITECTURE CORRECTED: primary capability is derivatives (EXTENDABLE), exp/log reuse is secondary",
     "C11-LIM-06 REQUIRED (added); chain rule HELPFUL (downgraded)", "Figs 5.9–5.11 optional", "log x needs x > 0", "CORRECTED"),
    ("C12-AOD-03", ["SHARED_KEY", "HIGH_MATH_RISK"], [14, 17, 18, 19],
     "Definition 4 local extrema with h > 0 (p17), Theorem 2, first derivative test, Example 17 with sign table",
     "find and classify local extrema by the first test", "III.2#03.a–b, #04.a", "RETAIN", "AOD-02", "L-6.FDT required", "local: inequality only near c (ERR-25)", "RETAIN"),
    ("C12-AOD-05", ["SHARED_KEY", "HIGH_MATH_RISK"], [25, 26, 27, 28],
     "§6.4.1, Fig 6.19, Theorems 5–6, working rule, Examples 27–28", "absolute extrema on closed intervals", "III.2#03.c",
     "RETAIN; it carries the global (≥/≤) vs strict vs local distinction of ERR-25", "AOD-03", "Fig 6.19 REQUIRED", "closed bounded interval; continuity", "RETAIN"),
    ("C12-AOD-06", ["BRIEF_NAMED"], [22, 23, 24, 25, 36, 37],
     "Examples 22–26 inside §6.4 and Misc Examples 36–37 (optimisation in context)", "model a context, restrict the domain, justify the global optimum",
     "no child; CBSE III.2 topic text 'Simple problems … real-life situations'",
     "CORRECT: assessment SUMMATIVE_CORE → SUMMATIVE_SUPPORTING (no owned child); objective refined so it applies, not repeats, the tests; AOD-05 prerequisite upgraded to REQUIRED",
     "AOD-04, AOD-05", "Figs 6.16–6.18, 6.23 optional", "physical domain", "CORRECTED"),
    ("C12-INT-04", ["BRIEF_NAMED"], [17, 18],
     "§7.3.2 Example 7: cos²x, sin 2x cos 3x, sin³x by identities (p18 also shows the substitution alternative)",
     "rewrite with an identity, then use standard integrals; no change of variable", "supporting III.3 (no child)",
     "CORRECT: objective refined to exclude substitution; INT-02 added as REQUIRED", "C11-TRG-07, INT-02", "none", "none", "CORRECTED"),
    ("C12-INT-05", ["HIGH_MATH_RISK", "SHARED_KEY", "BRIEF_NAMED"], [19, 20, 21, 22],
     "§7.4 formulae (1)–(6) and their proofs (pp19–22)", "derive and apply six standard forms", "III.3#06.a–e",
     "RETAIN: one family (standard reciprocal/radical denominators); the 5 children are forms of one objective, not 5 objectives", "INT-03, ITF-01", "radical extent (ERR-05)", "a > 0; |x| conditions", "RETAIN"),
    ("C12-INT-11", ["MULTI_SECTION", "BRIEF_NAMED"], [40, 41, 42],
     "§7.6 (first two radical forms) and §7.6.2 (iii), Examples 23–24, Exercise 7.7", "the radical-integrand family", "III.3#07.a–d",
     "RETAIN", "INT-09, INT-06", "radicals", "|x| ≤ a for √(a² − x²)", "RETAIN"),
    ("C12-INT-13", ["MULTI_SECTION", "BRIEF_NAMED"], [43, 44],
     "§7.8.1 area function with Fig 7.1; Theorems 1–2 stated without proof", "state and use FTC", "III.3#09.a–d",
     "RETAIN; redundant edge INT-01 → INT-13 removed (implied through INT-12)", "INT-12", "Fig 7.1 REQUIRED", "f continuous on [a, b]; without proof", "RETAIN"),
    ("C12-INT-15", ["HIGH_MATH_RISK", "BRIEF_NAMED"], [50, 51, 52],
     "P0–P7 printed on pp49–50 with proofs pp51–52 (P7 even/odd on [−a, a])", "apply the properties with their conditions",
     "III.3#10.a — label corrected P0–P6 → P0–P7 (history kept)", "RETAIN; no extra unit", "INT-14", "bounds", "each property's condition (fixture-verified)", "CORRECTED"),
    ("C12-AOI-01", ["MULTI_SECTION", "BRIEF_NAMED"], [1, 2, 3, 6],
     "§8.2 vertical/horizontal strips, Remark on curves below the axis, Fig 8.4, Misc Example 3 (line)", "set up and evaluate areas; |∫| below the axis",
     "III.4#01.a–c, #02.d", "RETAIN; prerequisite corrected: INT-12 REQUIRED, INT-13 HELPFUL", "INT-12", "Figs 8.1–8.3 REQUIRED", "simple curves only", "CORRECTED"),
    ("C12-AOI-02", ["OBLIGATION", "HIGH_MATH_RISK", "BRIEF_NAMED"], [3, 4, 5],
     "Examples 1–2 circle and ellipse (Figs 8.5–8.8); parabola only in Exercise 8.1 Q4 (y² = 4x, folio 296)", "conic regions in standard form",
     "III.4#02.a–c (b partial)", "RETAIN; obligation III.4#02 needs a NEW parabola figure — the source has none", "AOI-01, INT-11, C11-CON-03/04/05",
     "Figs 8.5, 8.7 REQUIRED; a parabola region figure must be authored", "standard form only", "RETAIN"),
    ("C12-DE-04", ["NEW_MODEL", "BRIEF_NAMED"], [14, 15, 18, 21],
     "homogeneity test, y = vx (and x = vy) method, Examples 10–13", "test homogeneity and solve", "III.5#05.a–c",
     "RETAIN", "DE-03", "symbolic", "none", "RETAIN"),
    ("C12-DE-05", ["HIGH_MATH_RISK", "NEW_MODEL", "BRIEF_NAMED"], [24, 25, 27],
     "integrating-factor derivation (p24), Steps (p25), dx/dy form Example 16 (p27)", "solve linear first-order DEs in both forms",
     "III.5#06.a–b", "RETAIN; prerequisites corrected (INT-02 REQUIRED, INT-09 HELPFUL)", "DE-02, INT-02, CTY-07", "e^(∫P dx)", "C inside the bracket (ERR-32); ∫ in I.F. (ERR-33)", "CORRECTED"),
    ("C12-VEC-03", ["OBLIGATION", "BRIEF_NAMED"], [4, 5],
     "§10.3 types incl. collinear 'parallel to the same line' (p4); Example 3 with Fig 10.5", "classify vector types; parallel = collinear explained",
     "IV.1#03.a–e (e partial)", "RETAIN", "VEC-01", "Fig 10.5 REQUIRED", "none", "RETAIN"),
    ("C12-VEC-06", ["OBLIGATION", "EXTENSION", "BRIEF_NAMED"], [15, 16],
     "§10.5.3 internal division (Fig 10.16, p15) and Case II external (Fig 10.17, p16, derivation left to reader); Example 11",
     "derive and apply both formulas with their conditions", "IV.1#08.a explicit; IV.1#08.b owner interpretation (C12-Q7)",
     "CORRECT: figure linkage restored (Figs 10.16–10.17 were indexed under §10.5); assessment recorded per fragment", "VEC-05", "Figs 10.16–10.17 REQUIRED",
     "m, n > 0; m ≠ n for external", "CORRECTED"),
    ("C12-VEC-09", ["HIGH_MATH_RISK", "NEW_MODEL", "BRIEF_NAMED"], [26, 27, 28, 29],
     "Definition 3, Observations, component determinant (p29)", "define and compute a × b; areas", "IV.1#10.a–c",
     "RETAIN; prerequisite corrected: VEC-05 REQUIRED, VEC-07 HELPFUL", "VEC-05, DET-02", "Fig 10.23 REQUIRED", "right-handed system", "CORRECTED"),
    ("C12-3DG-02", ["HIGH_MATH_RISK"], [6, 7],
     "vector equation r = a + λb (with ERR-45 glyph) and Cartesian form, Example 6", "write and convert line equations", "IV.2#02.a–b",
     "RETAIN", "3DG-01, VEC-05", "Fig 11.3 REQUIRED", "parameter λ (ERR-45)", "RETAIN"),
    ("C12-3DG-04", ["HIGH_MATH_RISK", "NEW_MODEL", "BRIEF_NAMED"], [10, 11],
     "skew lines (Fig 11.5–11.6), shortest distance derivation and the boxed formula (ERR-49)", "compute the skew distance", "IV.2#03.a, #04.a",
     "RETAIN", "3DG-02, VEC-09, VEC-07", "Fig 11.6 REQUIRED", "b⃗₁ × b⃗₂ ≠ 0⃗", "RETAIN"),
    ("C12-LP-02", ["SHARED_KEY", "EXTENSION", "BRIEF_NAMED"], [4, 5, 6, 7, 8],
     "§12.2.2 graphical method, Theorems 1–2, corner point method, Examples 1–3", "corner-point method on bounded regions", "V.1#02.a, #03.a, #04.a–b",
     "RETAIN", "LP-01, C11-INQ-FO6", "Fig 12.2 and L-12.CORNER REQUIRED", "bounded region", "RETAIN"),
    ("C12-LP-03", ["SHARED_KEY", "EXTENSION"], [9, 10],
     "Example 4 unbounded (Fig 12.5 with open half-plane test) and Example 5 infeasible (Fig 12.6)", "existence check on unbounded regions; infeasibility",
     "V.1#03.b, #04.c", "CORRECT: required figure linkage (Figs 12.5–12.6, L-12.CORNER.EX4) was absent", "LP-02", "Figs 12.5–12.6 REQUIRED", "check needed only when unbounded", "CORRECTED"),
    ("C12-PRB-04", ["BRIEF_NAMED"], [12, 13, 14, 16],
     "Definition 2 via P(F|E) = P(F); three events; Example 14; Note on complements", "test and use independence", "VI.1#03.a–c",
     "RETAIN; ERR-54 bridge stays an authoring safeguard (no binomial unit)", "PRB-03, C11-PRB-03", "Fig 13.3 optional", "four conditions for three events", "RETAIN"),
    ("C12-PRB-06", ["HIGH_MATH_RISK"], [21, 22, 23, 26],
     "Remark on priors/posteriors (p21), Examples 16–21; p26 also holds a random-variables Remark", "apply Bayes' theorem", "VI.1#05.a–b",
     "RETAIN; the random-variables Remark is recorded as a NON_REQUIRED_REMARK sub-scope of §13.5 (no unit)", "PRB-05", "L-13.BOXES optional", "P(A) ≠ 0", "RETAIN"),
]

# Decomposition defects found in c12.15 (distinct from source errata)
DEFECTS = [
    ("DD-01", "C12-DET-06", "MATHEMATICAL", "objective said consistency is decided 'using |A| and (adj A)B' — the test is inconclusive when (adj A)B = O (A = diag(1,0,0), B = (1,1,0)ᵀ is inconsistent)", "objective, restrictions, misconceptions and safeguards corrected; ERR-57 added; exact fixtures"),
    ("DD-02", "C12-AOD-06", "ASSESSMENT_METADATA", "SUMMATIVE_CORE without any owned CBSE child, contradicting the vocabulary", "SUMMATIVE_SUPPORTING with the CBSE topic quote; builder now enforces SUMMATIVE_CORE ⇔ owned child"),
    ("DD-03", "C12-VEC-06", "SCOPE_GOVERNANCE", "unit-level SUMMATIVE_CORE treated the external-division fragment as explicitly prescribed", "per-fragment and per-child scope basis and summative eligibility recorded"),
    ("DD-04", "C12-INT-15", "EVIDENCE_LABEL", "atomic child III.3#10.a still said P0–P6", "label corrected to P0–P7 at the generator, history kept; properties fixture-verified"),
    ("DD-05", "C12-VEC-06", "REPRESENTATION_LINKAGE", "figuresInSourceScope empty although Figs 10.16–10.17 are on its pages (figures were indexed at section level only)", "figure presence now derived from page extents of every cited scope; required/optional links authored and validated for all units"),
    ("DD-06", "C12-LP-03", "REPRESENTATION_LINKAGE", "visually dependent unit had no required figure link", "Figs 12.5–12.6 and L-12.CORNER.EX4 linked as REQUIRED"),
    ("DD-07", "(graph)", "PREREQUISITE", "REQUIRED edges that were helpful, redundant or wrong (see edge audit)", "13 edge changes; queue now ordered by REQUIRED edges only"),
    ("DD-08", "C12-DET-03", "PREREQUISITE", "HELPFUL edge from C11-STL-01 (slope) justified as 'coordinates of points' — wrong object", "edge removed"),
    ("DD-09", "C12-REL-05 / C12-CTY-07", "ARCHITECTURE", "REL-05 classed EXTENDABLE though compose() exists; CTY-07 classed REUSABLE though it differentiates", "REL-05 → REUSABLE, CTY-07 → EXTENDABLE (derivatives), verified against src/curriculum"),
    ("DD-10", "(readiness)", "READINESS", "readiness derived from errataRefs only; units with obligations, owner decisions, restrictions or required representations looked unconditioned", "typed mandatory checks per unit; readiness derived from all check types"),
    ("DD-11", "§13.5", "SOURCE_ACCOUNTING", "random-variables Remark inside §13.5 not accounted", "recorded as NON_REQUIRED_REMARK sub-scope; no unit"),
    ("DD-12", "(tests)", "TEST_QUALITY", "c12.14 test asserted that 86 differs from unrelated denominators", "replaced by rationale and accounting checks"),
]

# Edge audit: every REQUIRED edge is reviewed; listed edges changed, the rest CONFIRMED
EDGE_CHANGES = [
    ("C11-RF-FO2", "C12-REL-05", "DOWNGRADED_TO_HELPFUL", "Class 11 composition vs Class 12 recall: §1.4 re-teaches composition"),
    ("C12-MAT-04", "C12-MAT-05", "DOWNGRADED_TO_HELPFUL", "a product needs orders and number arithmetic, not matrix addition"),
    ("C12-MAT-01", "C12-MAT-05", "ADDED_REQUIRED", "conformability comes from the orders"),
    ("C12-DET-06", "C12-DET-07", "DOWNGRADED_TO_HELPFUL", "uniqueness for solving needs only |A| ≠ 0 (DET-05); keeps consistency analysis and solving separate"),
    ("C12-CTY-04", "C12-CTY-07", "DOWNGRADED_TO_HELPFUL", "d/dx eˣ and d/dx log x do not need the chain rule; composite cases do"),
    ("C11-LIM-06", "C12-CTY-07", "ADDED_REQUIRED", "derivatives of eˣ, log x extend the algebra of derivatives"),
    ("C12-AOD-05", "C12-AOD-06", "UPGRADED_TO_REQUIRED", "optimisation and endpoint analysis: a global optimum on a restricted domain"),
    ("C12-CTY-07", "C12-INT-01", "MOVED", "antiderivative concept does not need exp/log; the TABLE does (moved to INT-02)"),
    ("C12-CTY-07", "C12-INT-02", "ADDED_REQUIRED", "∫eˣ dx and ∫dx/x in the table"),
    ("C12-CTY-06", "C12-INT-02", "ADDED_REQUIRED", "∫dx/√(1 − x²), ∫dx/(1 + x²) in the table"),
    ("C12-INT-02", "C12-INT-04", "ADDED_REQUIRED", "rewritten integrands are standard integrals"),
    ("C12-INT-01", "C12-INT-13", "REMOVED_REDUNDANT", "antiderivatives versus definite integration: implied through INT-12 → INT-02 → INT-01"),
    ("C12-INT-13", "C12-AOI-01", "DOWNGRADED_TO_HELPFUL", "area methods need definite-integral evaluation (INT-12), not the area-function theorem"),
    ("C12-INT-12", "C12-AOI-01", "ADDED_REQUIRED", "areas are evaluated as F(b) − F(a)"),
    ("C12-INT-03", "C12-DE-03", "DOWNGRADED_TO_HELPFUL", "separation needs integration of both sides; substitution only for some"),
    ("C12-INT-02", "C12-DE-03", "ADDED_REQUIRED", "both sides are integrated"),
    ("C12-INT-09", "C12-DE-05", "DOWNGRADED_TO_HELPFUL", "the method does not need by-parts; only some ∫Q·I.F. integrals do"),
    ("C12-INT-02", "C12-DE-05", "ADDED_REQUIRED", "∫P dx and ∫Q·I.F. dx"),
    ("C12-VEC-07", "C12-VEC-09", "DOWNGRADED_TO_HELPFUL", "the cross product is defined from |a||b| sin θ n̂, not from the dot product"),
    ("C12-VEC-05", "C12-VEC-09", "ADDED_REQUIRED", "component formula"),
    ("C12-3DG-04", "C12-3DG-05", "DOWNGRADED_TO_HELPFUL", "the parallel-line distance has its own formula; contrast only"),
    ("C12-3DG-02", "C12-3DG-05", "ADDED_REQUIRED", "lines in vector form with a common direction"),
    ("C11-STL-01", "C12-DET-03", "REMOVED_WRONG_OBJECT", "slope of a line is not 'coordinates of points'"),
    ("C12-DET-02", "C12-DET-04", "RATIONALE_CORRECTED", "determinant minors/cofactors versus order-three expansion: cofactor evaluation restates the expansion"),
]
EDGE_REVIEW_NOTE = ("every REQUIRED edge was read against the dependent objective in checkpoint 123; edges not listed in EDGE_CHANGES "
                    "were CONFIRMED as essential student prerequisites")

# 17 LIKELY_MULTIPLE_LEARN_ARTIFACTS cases: (unit, risk sources, decision, why)
MULTI_ARTIFACT_REVIEW = [
    ("C12-REL-01", ["MULTIPLE_OBJECTS"], "RETAIN", "five properties of one object (a relation) with one reasoning pattern (quantified test vs counterexample); a lesson may need two passes, the canonical objective is one"),
    ("C12-MAT-04", ["HIGH_REQUIREMENT_COUNT_ONLY"], "RETAIN", "four children are two operations and their properties: one linear-structure objective"),
    ("C12-MAT-06", ["MISCONCEPTION_LOAD", "PROOF_APPLICATION_SEPARATION"], "RETAIN", "properties and the two counterexample phenomena share one goal (what matrix products do and do not obey)"),
    ("C12-DET-05", ["PROCEDURAL_BREADTH"], "RETAIN", "adjoint, singularity and inverse are one algorithm; lesson split possible at pilot"),
    ("C12-CTY-07", ["MULTIPLE_OBJECTS", "MULTIPLE_DISTINCT_OBJECTIVES"], "RETAIN_WITH_PILOT_QUESTION", "CBSE lists 'concept of exp/log' and 'derivatives of exp/log' separately; kept as one canonical unit because §5.4 teaches them as one sequence, but this is the strongest split candidate for C12-Q4"),
    ("C12-AOD-06", ["REPRESENTATION_CHANGE", "PROCEDURAL_BREADTH"], "RETAIN", "modelling contexts vary (geometry, cost, volume) but the objective is one modelling-and-justification pattern"),
    ("C12-INT-05", ["HIGH_REQUIREMENT_COUNT_ONLY", "PROOF_APPLICATION_SEPARATION"], "RETAIN", "six forms of one family; derivation vs application may need two artifacts"),
    ("C12-INT-11", ["HIGH_REQUIREMENT_COUNT_ONLY"], "RETAIN", "four radical forms of one family"),
    ("C12-INT-13", ["PROOF_APPLICATION_SEPARATION"], "RETAIN", "the theorems are stated without proof; one conceptual link"),
    ("C12-AOI-01", ["REPRESENTATION_CHANGE"], "RETAIN", "vertical and horizontal strips are two representations of one method"),
    ("C12-AOI-02", ["MULTIPLE_OBJECTS", "REPRESENTATION_CHANGE"], "RETAIN", "three conics share the symmetry-and-radical method; the parabola needs a new worked example (obligation), not a new unit"),
    ("C12-DE-04", ["PROCEDURAL_BREADTH"], "RETAIN", "test + substitution + separation is one method"),
    ("C12-DE-05", ["PROCEDURAL_BREADTH", "MISCONCEPTION_LOAD"], "RETAIN", "two forms (in x and in y) of one method; four source defects are safeguards, not objectives"),
    ("C12-VEC-03", ["HIGH_REQUIREMENT_COUNT_ONLY", "MULTIPLE_OBJECTS"], "RETAIN", "a classification objective; five children are five type names"),
    ("C12-VEC-09", ["REPRESENTATION_CHANGE", "MULTIPLE_OBJECTS"], "RETAIN", "definition, orientation, component formula and area belong to one product"),
    ("C12-3DG-04", ["PROOF_APPLICATION_SEPARATION"], "RETAIN", "derivation and computation of one distance"),
    ("C12-LP-02", ["PROCEDURAL_BREADTH", "REPRESENTATION_CHANGE"], "RETAIN", "graph + corner table is one method"),
]

OVERLAP_REVIEW = [
    ("C12-AOD-05", "C12-AOD-06", "DELIBERATE_APPLICATION", "AOD-06 applies endpoint/global reasoning to modelled domains; AOD-05 teaches it on given intervals"),
    ("C12-AOD-03", "C12-AOD-06", "DELIBERATE_APPLICATION", "the first derivative test is used as a tool in AOD-06; its objective is modelling and justification, not the test"),
    ("C12-AOD-04", "C12-AOD-06", "DELIBERATE_APPLICATION", "the second derivative test is used as a tool; the refined objective forbids re-teaching it"),
    ("C12-INT-03", "C12-INT-04", "COMPLEMENTARY_REASONING", "INT-04 rewrites with identities and makes no change of variable; INT-03 changes the variable (the source shows both routes for sin³x)"),
    ("C12-MAT-02", "C12-MAT-03", "UNDECIDED_PENDING_PILOT", "classification vs solving: two canonical units; whether they share one artifact is tested by the pilot, not decided here"),
]

# Representative authoring pilot (proposal only — nothing authored)
PILOT = {
    "sequence": [
        {"step": 1, "units": ["C12-REL-05"], "tests": ["reuse of an existing semantic model (compose)", "a REQUIRED_PREREQUISITE, NOT_SUMMATIVE unit placed in the Learn flow", "required visual product presence (Fig 1.5 arrow diagram)", "domain restriction range(f) ⊆ dom(g)"]},
        {"step": 2, "units": ["C12-MAT-01", "C12-MAT-02", "C12-MAT-03", "C12-MAT-04"], "tests": ["a NEW domain model (exact rectangular matrices: dimensions, equality, entrywise operations, incompatible operations)", "multiple-units-to-one-artifact risk (MAT-02 + MAT-03)", "one-unit-to-multiple-artifacts risk (MAT-04, flagged LIKELY_MULTIPLE_LEARN_ARTIFACTS)", "required layout L-3.ROWCOL"]},
        {"step": 3, "units": ["C12-VEC-01"], "tests": ["EXTENSION of existing coordinateSpace.ts (Point3D, distance3D) to a vector object", "required 3-D visual (Fig 10.2)", "vector vs scalar typing (ERR-07, ERR-40 safeguards)"]},
    ],
    "whyFirst": ("It is the smallest set whose prerequisites are already satisfied by authored Class 11 units or by units inside the pilot, "
                 "and it exercises reuse (REL-05), extension (VEC-01), a new domain model (matrices), both granularity directions "
                 "(MAT-02/03 sharing, MAT-04 splitting) and required visuals — without needing the shared symbolic expression core, "
                 "so the riskiest architecture (calculus transformations) is not committed before evidence exists."),
    "notChosen": [("Pilot C (integration)", "needs the symbolic expression core (variable binding, antiderivative families) — commit only after pilot evidence on simpler semantics"),
                  ("Pilot D (VEC-06 / AOI-02)", "depends on VEC-05/VEC-04/VEC-03 or on the whole integration chain; its obligations are better tested after the vector model exists"),
                  ("Pilot A in full (REL-06 + ITF)", "REL-06 requires REL-03/REL-04 first; ITF needs a branch model — a second wave")],
    "minimumSharedExpressionCapabilities": ["numeric constants and variables", "exact rational values", "arithmetic operations",
                                            "function application", "mathematical conditions and restrictions"],
    "notNeededYet": ["derivatives with variable and order", "indefinite integrals", "definite integrals with bounds", "powers and radicals (beyond the magnitude √ already in coordinateSpace)"],
}

C12_Q4_QUESTIONS = [
    "Can MAT-02 and MAT-03 be taught in one artifact without hiding the solving action of equality?",
    "Does MAT-04 (four children, two operations) need one artifact or two?",
    "Does a REQUIRED_PREREQUISITE, NOT_SUMMATIVE unit (REL-05) work as a standalone artifact or as a section of another?",
    "Is CTY-07 one artifact or two (concept of exp/log vs their derivatives)?",
    "How do units that share a source key (e.g. the four §6.4 units) map to artifacts without duplicating objectives?",
]

# The owner authorization the first pilot would need (recorded, not granted)
PILOT_AUTHORIZATION_NEEDED = (
    "OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT — the project owner must explicitly authorize Learn authoring for the named pilot units "
    "only (C12-REL-05; C12-MAT-01, C12-MAT-02, C12-MAT-03, C12-MAT-04; C12-VEC-01), including implementation of ONLY the minimum "
    "semantic support they need (a matrix domain model; an extension of coordinateSpace.ts for vectors; reuse of compose), with Class 11 "
    "human review still deferred and with no publication or deployment. The current sequencing exception covers decomposition and "
    "verification only.")

# REQUIRED edges implied by another REQUIRED path, kept because the dependent objective uses the prerequisite DIRECTLY
TRANSITIVE_KEPT = {
    ("C12-MAT-05", "C12-DET-07"): "X = A⁻¹B is itself a matrix product computed in every example",
    ("C12-CTY-04", "C12-INT-03"): "substitution is taught as the chain rule read backwards",
    ("C12-ITF-01", "C12-INT-05"): "the six standard forms produce inverse trigonometric functions whose branches must be known",
    ("C12-INT-03", "C12-INT-07"): "the first step of each worked example is a substitution",
    ("C12-CTY-10", "C12-DE-02"): "verifying a solution differentiates the candidate twice",
    ("C12-CTY-07", "C12-DE-05"): "the integrating factor e^(∫P dx) and e^(log g) = g are used directly",
    ("C12-VEC-01", "C12-VEC-05"): "AB⃗ = OB⃗ − OA⃗ uses position vectors directly",
}

# The c12.15 edge review: every REQUIRED edge below was judged an essential student prerequisite.
# The gate rejects any of them being downgraded to HELPFUL or removed without a recorded audit change.
AUDITED_REQUIRED_EDGES = [
    ("C11-3DG-02", "C12-VEC-01"), ("C11-3DG-03", "C12-3DG-01"), ("C11-3DG-03", "C12-VEC-01"),
    ("C11-CON-03", "C12-AOI-02"), ("C11-CON-04", "C12-AOI-02"), ("C11-CON-05", "C12-AOI-02"),
    ("C11-INQ-FO6", "C12-LP-01"), ("C11-INQ-FO6", "C12-LP-02"), ("C11-LIM-01", "C12-AOD-01"),
    ("C11-LIM-02", "C12-CTY-01"), ("C11-LIM-03", "C12-CTY-01"), ("C11-LIM-05", "C12-CTY-03"),
    ("C11-LIM-06", "C12-CTY-04"), ("C11-LIM-06", "C12-CTY-07"), ("C11-LIM-06", "C12-INT-01"),
    ("C11-LIM-06", "C12-INT-09"), ("C11-PRB-03", "C12-PRB-04"), ("C11-PRB-03", "C12-PRB-05"),
    ("C11-PRB-05", "C12-PRB-01"), ("C11-PRB-06", "C12-PRB-01"), ("C11-RF-02", "C12-REL-01"),
    ("C11-RF-03", "C12-REL-03"), ("C11-RF-03", "C12-REL-04"), ("C11-RF-03", "C12-REL-05"),
    ("C11-TRG-04", "C12-ITF-02"), ("C11-TRG-05", "C12-ITF-01"), ("C11-TRG-05", "C12-ITF-03"),
    ("C11-TRG-07", "C12-INT-04"), ("C12-3DG-01", "C12-3DG-02"), ("C12-3DG-02", "C12-3DG-03"),
    ("C12-3DG-02", "C12-3DG-04"), ("C12-3DG-02", "C12-3DG-05"), ("C12-AOD-02", "C12-AOD-03"),
    ("C12-AOD-03", "C12-AOD-04"), ("C12-AOD-03", "C12-AOD-05"), ("C12-AOD-04", "C12-AOD-06"),
    ("C12-AOD-05", "C12-AOD-06"), ("C12-AOI-01", "C12-AOI-02"), ("C12-CTY-01", "C12-CTY-02"),
    ("C12-CTY-01", "C12-CTY-03"), ("C12-CTY-03", "C12-AOD-02"), ("C12-CTY-04", "C12-AOD-01"),
    ("C12-CTY-04", "C12-CTY-05"), ("C12-CTY-04", "C12-CTY-09"), ("C12-CTY-04", "C12-CTY-10"),
    ("C12-CTY-04", "C12-INT-03"), ("C12-CTY-05", "C12-CTY-06"), ("C12-CTY-05", "C12-CTY-08"),
    ("C12-CTY-06", "C12-INT-02"), ("C12-CTY-07", "C12-CTY-08"), ("C12-CTY-07", "C12-DE-05"),
    ("C12-CTY-07", "C12-INT-02"), ("C12-CTY-10", "C12-AOD-04"), ("C12-CTY-10", "C12-DE-01"),
    ("C12-CTY-10", "C12-DE-02"), ("C12-DE-01", "C12-DE-02"), ("C12-DE-02", "C12-DE-03"),
    ("C12-DE-02", "C12-DE-05"), ("C12-DE-03", "C12-DE-04"), ("C12-DET-01", "C12-DET-02"),
    ("C12-DET-02", "C12-DET-03"), ("C12-DET-02", "C12-DET-04"), ("C12-DET-02", "C12-VEC-09"),
    ("C12-DET-04", "C12-DET-05"), ("C12-DET-05", "C12-DET-06"), ("C12-DET-05", "C12-DET-07"),
    ("C12-INT-01", "C12-INT-02"), ("C12-INT-02", "C12-DE-03"), ("C12-INT-02", "C12-DE-05"),
    ("C12-INT-02", "C12-INT-03"), ("C12-INT-02", "C12-INT-04"), ("C12-INT-02", "C12-INT-08"),
    ("C12-INT-02", "C12-INT-09"), ("C12-INT-02", "C12-INT-12"), ("C12-INT-03", "C12-INT-05"),
    ("C12-INT-03", "C12-INT-07"), ("C12-INT-03", "C12-INT-14"), ("C12-INT-05", "C12-INT-06"),
    ("C12-INT-06", "C12-INT-07"), ("C12-INT-06", "C12-INT-11"), ("C12-INT-09", "C12-INT-10"),
    ("C12-INT-09", "C12-INT-11"), ("C12-INT-11", "C12-AOI-02"), ("C12-INT-12", "C12-AOI-01"),
    ("C12-INT-12", "C12-INT-13"), ("C12-INT-12", "C12-INT-14"), ("C12-INT-14", "C12-INT-15"),
    ("C12-ITF-01", "C12-INT-05"), ("C12-ITF-01", "C12-ITF-02"), ("C12-ITF-01", "C12-ITF-03"),
    ("C12-ITF-02", "C12-CTY-06"), ("C12-LP-01", "C12-LP-02"), ("C12-LP-02", "C12-LP-03"),
    ("C12-MAT-01", "C12-MAT-02"), ("C12-MAT-01", "C12-MAT-03"), ("C12-MAT-01", "C12-MAT-04"),
    ("C12-MAT-01", "C12-MAT-05"), ("C12-MAT-02", "C12-DET-01"), ("C12-MAT-05", "C12-DET-07"),
    ("C12-MAT-05", "C12-MAT-06"), ("C12-MAT-05", "C12-MAT-07"), ("C12-MAT-06", "C12-MAT-09"),
    ("C12-MAT-07", "C12-DET-05"), ("C12-MAT-07", "C12-MAT-08"), ("C12-MAT-09", "C12-DET-05"),
    ("C12-PRB-01", "C12-PRB-02"), ("C12-PRB-01", "C12-PRB-03"), ("C12-PRB-03", "C12-PRB-04"),
    ("C12-PRB-03", "C12-PRB-05"), ("C12-PRB-05", "C12-PRB-06"), ("C12-REL-01", "C12-REL-02"),
    ("C12-REL-03", "C12-REL-04"), ("C12-REL-04", "C12-REL-06"), ("C12-REL-05", "C12-CTY-02"),
    ("C12-REL-05", "C12-CTY-04"), ("C12-REL-05", "C12-REL-06"), ("C12-REL-06", "C12-ITF-01"),
    ("C12-VEC-01", "C12-VEC-02"), ("C12-VEC-01", "C12-VEC-03"), ("C12-VEC-01", "C12-VEC-05"),
    ("C12-VEC-02", "C12-3DG-01"), ("C12-VEC-03", "C12-VEC-04"), ("C12-VEC-04", "C12-VEC-05"),
    ("C12-VEC-05", "C12-3DG-02"), ("C12-VEC-05", "C12-VEC-06"), ("C12-VEC-05", "C12-VEC-07"),
    ("C12-VEC-05", "C12-VEC-09"), ("C12-VEC-07", "C12-3DG-03"), ("C12-VEC-07", "C12-3DG-04"),
    ("C12-VEC-07", "C12-VEC-08"), ("C12-VEC-09", "C12-3DG-04"), ("C12-VEC-09", "C12-3DG-05"),
]

# c12.15 review of the eight unresolved source elements: each listed unit was judged to need the safeguard.
# The gate rejects a listed unit silently losing it.
UNRESOLVED_LINKS_REVIEWED = {
    "ERR-10": ["C12-REL-03", "C12-REL-04"], "ERR-16": ["C12-DET-07"], "ERR-17": ["C12-DET-07"], "ERR-19": ["C12-CTY-01"],
    "ERR-36": ["C12-VEC-04"], "ERR-37": ["C12-VEC-07"], "ERR-43": ["C12-VEC-07"], "ERR-56": ["C12-ITF-01", "C12-ITF-02"],
}
