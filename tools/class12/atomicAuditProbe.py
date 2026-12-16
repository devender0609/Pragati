#!/usr/bin/env python3
"""v0.84.0-c12.11 — candidate evidence for the atomic CBSE audit.

Each of the 83 parent items of CLASS12_CBSE_NCERT_CORRESPONDENCE.json is split
into atomic child requirements (CBSE restrictions such as 'order 2',
'up to 3 x 3', 'without proof', 'standard form only' become children of
their own). For each child this tool searches only the named section bodies
(class12-source/inspection/bodies) and returns candidate lines with context
and the nearest worked Example. It decides NOTHING: a hit is a candidate.
Verdicts are made by reading these snippets and are recorded, with quoted
evidence and rationale, in tools/class12/atomicAuditVerdicts.py.

Usage (from repo root): python3 -I tools/class12/atomicAuditProbe.py [parentPrefix]
Writes class12-source/inspection/CLASS12_ATOMIC_PROBES.json
"""
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
INS = os.path.join(ROOT, "class12-source", "inspection")

# parent -> [(childId, requirement, [sections], [regex])]
C = {
 "I.1#01": [("a", "reflexive relation: definition", ["1.2"], [r"reflexive, if"]),
            ("b", "symmetric relation: definition", ["1.2"], [r"symmetric, if"]),
            ("c", "transitive relation: definition", ["1.2"], [r"transitive, if"]),
            ("d", "checking each property on given relations", ["1.2"], [r"(not|is) (reflexive|symmetric|transitive)"])],
 "I.1#02": [("a", "equivalence relation: definition", ["1.2"], [r"equivalence relation if"]),
            ("b", "verifying an equivalence relation", ["1.2"], [r"is an equivalence relation"]),
            ("c", "equivalence classes", ["1.2"], [r"equivalence class"])],
 "I.1#03": [("a", "one-one (injective): definition", ["1.3"], [r"one-one \(or injective\)"]),
            ("b", "deciding one-one on stated domain", ["1.3"], [r"is (not )?one-one"])],
 "I.1#04": [("a", "onto (surjective): definition, codomain", ["1.3"], [r"onto \(or surjective\)"]),
            ("b", "deciding onto for stated codomain", ["1.3"], [r"is (not )?onto"]),
            ("c", "bijective: one-one and onto", ["1.3"], [r"bijective"])],
 "I.2#01": [("a", "inverse trig function as inverse of a restricted trig function", ["2.2"], [r"restrict"]),
            ("b", "domain and range of each inverse trig function", ["2.2"], [r"domain .{0,40}range|range .{0,40}domain"]),
            ("c", "sin^-1 x is not (sin x)^-1 (inverse vs reciprocal)", ["2.2"], [r"1\s*/\s*sin|reciprocal|\(sin x\)"])],
 "I.2#02": [("a", "principal value branch: definition", ["2.2"], [r"principal value branch"]),
            ("b", "principal value: finding it", ["2.2"], [r"principal value of"])],
 "I.2#03": [("a", "graphs of inverse trig functions (reflection in y = x)", ["2.2"], [r"graph", r"y\s*=\s*x"])],
 "II.1#01": [("a", "matrix: definition and notation", ["3.2"], [r"A matrix is an ordered rectangular array"]),
             ("b", "order m x n", ["3.2"], [r"order m\s*[×x]\s*n|m\s*[×x]\s*n matrix"])],
 "II.1#02": [("a", "equality of matrices: same order and corresponding entries", ["3.3"], [r"said to be equal if"])],
 "II.1#03": [("a", "column/row/square/diagonal/scalar matrix types", ["3.3"], [r"column matrix", r"row matrix", r"square matrix", r"diagonal matrix", r"scalar matrix"]),
             ("b", "identity matrix", ["3.3"], [r"identity matrix"]),
             ("c", "zero matrix", ["3.3"], [r"zero matrix"])],
 "II.1#04": [("a", "transpose: definition", ["3.5"], [r"transpose of A"])],
 "II.1#05": [("a", "symmetric matrix: definition", ["3.6"], [r"symmetric matrix if"]),
             ("b", "skew symmetric matrix: definition", ["3.6"], [r"skew symmetric matrix if"]),
             ("c", "sum decomposition theorem", ["3.6"], [r"Theorem 2"])],
 "II.1#06": [("a", "addition defined only for same order", ["3.4", "3.4.1"], [r"same order"])],
 "II.1#07": [("a", "scalar multiplication: definition", ["3.4", "3.4.2"], [r"multiplication of a matrix by a scalar"])],
 "II.1#08": [("a", "properties of addition", ["3.4.3"], [r"Commutative Law", r"Associative Law"]),
             ("b", "properties of scalar multiplication", ["3.4.4"], [r"k\s*\(A\s*\+\s*B\)"])],
 "II.1#09": [("a", "product defined when columns of A = rows of B", ["3.4", "3.4.5"], [r"number of columns"]),
             ("b", "properties of multiplication (associative, distributive, identity)", ["3.4", "3.4.6"], [r"[Aa]ssociative law", r"[Dd]istributive law"])],
 "II.1#10": [("a", "non-commutativity, with example", ["3.4", "3.4.5"], [r"not commutative|AB\s*≠\s*BA"])],
 "II.1#11": [("a", "nonzero A, B with AB = O", ["3.4", "3.4.5"], [r"zero matrix|AB\s*=\s*O"]),
             ("b", "CBSE restriction: square matrices of order 2", ["3.4", "3.4.5"], [r"2\s*[×x]\s*2|order 2"])],
 "II.1#12": [("a", "invertible matrix: definition", ["3.7"], [r"invertible"]),
             ("b", "proof of uniqueness of inverse", ["3.7"], [r"unique"]),
             ("c", "CBSE restriction: real entries", ["3.2", "3.7"], [r"real (numbers|entries)"])],
 "II.2#01": [("a", "determinant of order 1 and 2", ["4.2"], [r"order (one|two|1|2)"]),
             ("b", "determinant of order 3 (expansion)", ["4.2"], [r"order (three|3)"]),
             ("c", "determinant only for square matrices", ["4.2"], [r"square matrix"])],
 "II.2#02": [("a", "minor: definition", ["4.4"], [r"Minor of an element"]),
             ("b", "cofactor: definition", ["4.4"], [r"Cofactor of an element"]),
             ("c", "determinant via cofactors of a row/column", ["4.4"], [r"sum of the product"])],
 "II.2#03": [("a", "area formula via determinant", ["4.3"], [r"[Aa]rea of a triangle"]),
             ("b", "absolute value of the determinant", ["4.3"], [r"absolute value"]),
             ("c", "collinearity as zero area", ["4.3"], [r"collinear"])],
 "II.2#04": [("a", "adjoint: definition", ["4.5"], [r"adjoint of"]),
             ("b", "A(adj A) = |A| I", ["4.5"], [r"Theorem 1"]),
             ("c", "singular / non-singular", ["4.5"], [r"singular"]),
             ("d", "inverse exists iff |A| ≠ 0; A^-1 = adj A / |A|", ["4.5"], [r"Theorem 4|if and only if"])],
 "II.2#05": [("a", "consistent / inconsistent: definitions", ["4.6"], [r"\bconsistent\b", r"\binconsistent\b"]),
             ("b", "number of solutions by cases on |A| and (adj A)B", ["4.6"], [r"\(adj A\)\s*B"])],
 "II.2#06": [("a", "solving AX = B by X = A^-1 B", ["4.6"], [r"X\s*=\s*A\s*[–−-]\s*1\s*B"]),
             ("b", "CBSE restriction: two or three variables, unique solution", ["4.6"], [r"unique solution"])],
 "III.1#01": [("a", "continuity at a point via limits", ["5.2"], [r"continuous at x\s*=\s*c if"]),
              ("b", "left and right hand limits", ["5.2"], [r"left hand limit|right hand limit"]),
              ("c", "continuous function on its domain", ["5.2"], [r"continuous function"]),
              ("d", "algebra of continuous functions", ["5.2", "5.2.1"], [r"Theorem 1"]),
              ("e", "composite of continuous functions", ["5.2"], [r"Theorem 2"])],
 "III.1#02": [("a", "differentiability at a point (derivative as limit)", ["5.3"], [r"differentiable at"]),
              ("b", "differentiable implies continuous; converse false", ["5.3"], [r"Theorem 3", r"converse"])],
 "III.1#03": [("a", "chain rule statement", ["5.3", "5.3.1"], [r"[Cc]hain [Rr]ule"]),
              ("b", "derivatives of composite functions worked", ["5.3", "5.3.1"], [r"composite"])],
 "III.1#04": [("a", "derivatives of sin^-1, cos^-1, tan^-1", ["5.3", "5.3.3"], [r"sin\s*[–−-]\s*1\s*x", r"tan\s*[–−-]\s*1\s*x"]),
              ("b", "domain restrictions of these derivatives", ["5.3", "5.3.3"], [r"[–−-]\s*1\s*<\s*x\s*<\s*1|\|x\|\s*<\s*1"])],
 "III.1#05": [("a", "implicit differentiation", ["5.3", "5.3.2"], [r"implicit"])],
 "III.1#06": [("a", "exponential function: definition", ["5.4"], [r"exponential function with positive base"]),
              ("b", "logarithm: definition", ["5.4"], [r"logarithm of"]),
              ("c", "properties of log (laws)", ["5.4"], [r"log\w*\s*\(?\s*pq|log\s*b?\s*pq"])],
 "III.1#07": [("a", "d/dx e^x = e^x and d/dx log x = 1/x (Theorem 5)", ["5.4"], [r"Theorem 5"]),
              ("b", "proof status: proof skipped in §5.4 (supplementary material)", ["5.4"], [r"proof we skip|supplementary"])],
 "III.1#08": [("a", "logarithmic differentiation method", ["5.5"], [r"logarithm"]),
              ("b", "functions of form u^v", ["5.5"], [r"\[u\s*\(x\)\]\s*v|u\s*\(x\)\s*v\s*\(x\)|f\s*\(x\)\s*=\s*\[u"])],
 "III.1#09": [("a", "dy/dx = (dy/dt)/(dx/dt), dx/dt ≠ 0", ["5.6"], [r"parametric", r"≠\s*0"])],
 "III.1#10": [("a", "second order derivative: definition and notation", ["5.7"], [r"second order derivative"])],
 "III.2#01": [("a", "dy/dx as rate of change", ["6.2"], [r"rate of change"])],
 "III.2#02": [("a", "increasing/decreasing: definitions on an interval", ["6.3"], [r"increasing on", r"decreasing on"]),
              ("b", "derivative sign test (Theorem 1)", ["6.3"], [r"Theorem 1"])],
 "III.2#03": [("a", "local maxima/minima: definitions", ["6.4"], [r"local maxim", r"local minim"]),
              ("b", "critical points (f'(c)=0 or not differentiable)", ["6.4"], [r"critical point"]),
              ("c", "absolute max/min on a closed interval", ["6.4", "6.4.1"], [r"absolute maxim", r"closed interval"])],
 "III.2#04": [("a", "first derivative test (Theorem 3), geometric motivation", ["6.4"], [r"\(First Derivative Test\)"])],
 "III.2#05": [("a", "second derivative test (Theorem 4) incl. inconclusive case", ["6.4"], [r"\(Second Derivative Test\)", r"fails|inconclusive"])],
 "III.3#01": [("a", "antiderivative / indefinite integral, constant of integration", ["7.2"], [r"arbitrary constant|constant of integration"]),
              ("b", "table of standard integrals", ["7.2"], [r"[Ff]ormulae|standard formulae"])],
 "III.3#02": [("a", "substitution method", ["7.3", "7.3.1"], [r"substitution"])],
 "III.3#03": [("a", "partial fractions: proper rational functions", ["7.5"], [r"proper rational function"]),
              ("b", "partial-fraction forms table", ["7.5"], [r"[Ff]orm of the rational function"])],
 "III.3#04": [("a", "integration by parts rule", ["7.6"], [r"integration by parts"]),
              ("b", "choice of first function (ILATE-type guidance)", ["7.6"], [r"first function"])],
 "III.3#05": [("a", "∫ e^x[f(x)+f'(x)]dx = e^x f(x) + C", ["7.6.1"], [r"e\s*x\s*f\s*\(x\)\s*\+\s*C"])],
 "III.3#06": [("a", "∫ dx/(x²−a²)", ["7.4"], [r"x\s*2\s*[–−-]\s*a\s*2"]),
              ("b", "∫ dx/(a²−x²)", ["7.4"], [r"a\s*2\s*[–−-]\s*x\s*2"]),
              ("c", "∫ dx/(x²+a²)", ["7.4"], [r"x\s*2\s*\+\s*a\s*2"]),
              ("d", "∫ dx/√(x²±a²)", ["7.4"], [r"x\s*2\s*±\s*a\s*2|x\s*2\s*\+\s*a\s*2"]),
              ("e", "∫ dx/√(a²−x²)", ["7.4"], [r"a\s*2\s*[–−-]\s*x\s*2"]),
              ("f", "∫ dx/(ax²+bx+c)", ["7.4"], [r"ax\s*2\s*\+\s*bx\s*\+\s*c"]),
              ("g", "∫ dx/√(ax²+bx+c)", ["7.4"], [r"ax\s*2\s*\+\s*bx\s*\+\s*c"]),
              ("h", "∫ (px+q)/(ax²+bx+c) dx", ["7.4"], [r"px\s*\+\s*q"]),
              ("i", "∫ (px+q)/√(ax²+bx+c) dx", ["7.4"], [r"px\s*\+\s*q"])],
 "III.3#07": [("a", "∫ √(x²−a²) dx", ["7.6", "7.6.2"], [r"x\s*2\s*[–−-]\s*a\s*2"]),
              ("b", "∫ √(x²+a²) dx", ["7.6", "7.6.2"], [r"x\s*2\s*\+\s*a\s*2"]),
              ("c", "∫ √(a²−x²) dx", ["7.6", "7.6.2"], [r"a\s*2\s*[–−-]\s*x\s*2"]),
              ("d", "∫ √(ax²+bx+c) dx", ["7.6", "7.6.2"], [r"ax\s*2\s*\+\s*bx\s*\+\s*c"])],
 "III.3#08": [("a", "definite integral notation, limits, F(b) − F(a)", ["7.7"], [r"lower limit", r"F\s*\(b\)"])],
 "III.3#09": [("a", "area function", ["7.8", "7.8.1"], [r"area function"]),
              ("b", "First FTC statement", ["7.8", "7.8.2"], [r"Theorem 1"]),
              ("c", "Second FTC statement", ["7.8", "7.8.3"], [r"Theorem 2"]),
              ("d", "CBSE restriction: without proof", ["7.8"], [r"proof|beyond the scope"])],
 "III.3#10": [("a", "properties P0-P7 of definite integrals", ["7.10"], [r"P\s*[0-7]\s*:|P\s*[0-7]\b"])],
 "III.3#11": [("a", "evaluation via F(b)−F(a) and by substitution (limits change)", ["7.8", "7.9"], [r"limits? of integration|change the limits|new limits"])],
 "III.4#01": [("a", "area bounded by curve, x-axis and ordinates", ["8.2"], [r"x\s*=\s*a\s+and\s+x\s*=\s*b|ordinates"]),
              ("b", "area with respect to y (between curve, y-axis, abscissae)", ["8.2"], [r"y-axis"]),
              ("c", "region below the x-axis: area is |integral| (signed vs area)", ["8.2"], [r"below (the )?x-axis|negative"])],
 "III.4#02": [("a", "circle in standard form", ["8.2"], [r"circle"]),
              ("b", "parabola in standard form", ["8.2", "8.END_MATTER"], [r"parabola|y\s*2?\s*=\s*4x|y\s*=\s*x2"]),
              ("c", "ellipse in standard form", ["8.2"], [r"ellipse"]),
              ("d", "line", ["8.2"], [r"\bline\b"])],
 "III.5#01": [("a", "differential equation: definition", ["9.2"], [r"involving derivative"])],
 "III.5#02": [("a", "order: definition", ["9.2", "9.2.1"], [r"[Oo]rder of a differential equation is"]),
              ("b", "degree: definition, defined only for polynomial equations in derivatives", ["9.2", "9.2.2"], [r"polynomial equation"])],
 "III.5#03": [("a", "general solution", ["9.3"], [r"general solution"]),
              ("b", "particular solution", ["9.3"], [r"particular solution"])],
 "III.5#04": [("a", "variables separable method", ["9.4", "9.4.1"], [r"variables? separable|separat"])],
 "III.5#05": [("a", "homogeneous function of degree n", ["9.4", "9.4.2"], [r"homogeneous function of degree"]),
              ("b", "substitution y = vx", ["9.4", "9.4.2"], [r"y\s*=\s*v\s*x"]),
              ("c", "x = vy for dx/dy form", ["9.4", "9.4.2"], [r"x\s*=\s*v\s*y"])],
 "III.5#06": [("a", "dy/dx + Py = Q, integrating factor", ["9.4", "9.4.3"], [r"Integrating Factor"]),
              ("b", "dx/dy + P1 x = Q1 (functions of y)", ["9.4", "9.4.3"], [r"functions of y"])],
 "IV.1#01": [("a", "scalar vs vector quantities", ["10.1", "10.2"], [r"scalar"]),
             ("b", "magnitude of a vector", ["10.2"], [r"magnitude"])],
 "IV.1#02": [("a", "direction cosines l, m, n of a vector", ["10.2"], [r"direction cosines"]),
             ("b", "direction ratios a, b, c", ["10.2"], [r"direction ratios"])],
 "IV.1#03": [("a", "zero vector", ["10.3"], [r"Zero Vector"]),
             ("b", "unit vector", ["10.3"], [r"Unit Vector"]),
             ("c", "coinitial / collinear / equal vectors", ["10.3"], [r"Collinear", r"Equal Vectors"]),
             ("d", "negative of a vector", ["10.3"], [r"Negative of a Vector"]),
             ("e", "parallel vectors (as named by CBSE)", ["10.3", "10.5"], [r"parallel"])],
 "IV.1#04": [("a", "position vector of a point", ["10.2"], [r"position vector"])],
 "IV.1#05": [("a", "components along i, j, k", ["10.5", "10.5.1"], [r"components"])],
 "IV.1#06": [("a", "triangle law", ["10.4"], [r"triangle law"]),
             ("b", "parallelogram law", ["10.4"], [r"parallelogram law"]),
             ("c", "properties: commutative, associative", ["10.4"], [r"[Cc]ommutative", r"[Aa]ssociative"])],
 "IV.1#07": [("a", "scalar multiple: magnitude and direction", ["10.5"], [r"λ"])],
 "IV.1#08": [("a", "internal division formula", ["10.5", "10.5.3"], [r"internally"]),
             ("b", "external division formula", ["10.5", "10.5.3"], [r"externally"])],
 "IV.1#09": [("a", "scalar product: definition", ["10.6", "10.6.1"], [r"scalar product of two"]),
             ("b", "geometric interpretation: angle, projection", ["10.6", "10.6.1", "10.6.2"], [r"projection"]),
             ("c", "properties of dot product", ["10.6", "10.6.1"], [r"Property"]),
             ("d", "applications (angle, perpendicularity)", ["10.6", "10.6.1"], [r"perpendicular"])],
 "IV.1#10": [("a", "vector product: definition (right-handed)", ["10.6", "10.6.3"], [r"vector product of two"]),
             ("b", "magnitude = area of parallelogram", ["10.6", "10.6.3"], [r"area of (a|the) parallelogram"]),
             ("c", "component formula of a × b in terms of i, j, k", ["10.6", "10.6.3"], [r"a1b2|a\s*1\s*b\s*2"])],
 "IV.2#01": [("a", "direction cosines of a line, l²+m²+n²=1", ["11.2"], [r"l\s*2\s*\+\s*m\s*2\s*\+\s*n\s*2\s*=\s*1"]),
             ("b", "direction ratios of a line through two points", ["11.2", "11.2.1"], [r"x\s*2\s*[–−-]\s*x\s*1"])],
 "IV.2#02": [("a", "vector equation r = a + λb", ["11.3", "11.3.1"], [r"λ\s*=\s*r\s*[−-]\s*a|r\s*=\s*a\s*\+\s*λ"]),
             ("b", "Cartesian (symmetric) form", ["11.3", "11.3.1"], [r"[Cc]artesian"])],
 "IV.2#03": [("a", "skew lines: definition", ["11.5"], [r"skew lines"])],
 "IV.2#04": [("a", "shortest distance between skew lines", ["11.5", "11.5.1"], [r"shortest distance"]),
             ("b", "distance between parallel lines", ["11.5", "11.5.2"], [r"parallel lines"])],
 "IV.2#05": [("a", "angle via direction ratios/cosines", ["11.4"], [r"cos\s*θ"]),
             ("b", "perpendicular and parallel conditions", ["11.4"], [r"perpendicular", r"parallel"])],
 "V.1#01": [("a", "constraints, non-negative restrictions", ["12.2"], [r"constraints", r"non-negative"]),
            ("b", "objective function, optimisation", ["12.2"], [r"objective function"])],
 "V.1#02": [("a", "graphical method: corner point method", ["12.2"], [r"[Cc]orner [Pp]oint"])],
 "V.1#03": [("a", "feasible / infeasible region", ["12.2"], [r"feasible region", r"infeasible"]),
            ("b", "bounded vs unbounded region and the open half-plane check", ["12.2"], [r"unbounded"]),
            ("c", "CBSE restriction: up to three non-trivial constraints", ["12.2"], [r"[≤≥]"])],
 "V.1#04": [("a", "feasible/infeasible solutions; optimal (feasible) solution", ["12.2"], [r"optimal"]),
            ("b", "Theorems 1 and 2 (optimum at a corner; existence when bounded)", ["12.2"], [r"Theorem 1", r"Theorem 2"])],
 "VI.1#01": [("a", "P(E|F) definition with P(F) ≠ 0", ["13.2"], [r"P\s*\(\s*E\s*\|\s*F\s*\)|P\(F\)\s*≠\s*0"]),
             ("b", "properties of conditional probability", ["13.2", "13.2.1"], [r"Property"])],
 "VI.1#02": [("a", "P(E∩F) = P(E)P(F|E); extension to three events", ["13.3"], [r"[Mm]ultiplication (rule|theorem)"])],
 "VI.1#03": [("a", "independence: P(E∩F) = P(E)P(F)", ["13.4"], [r"independent"]),
             ("b", "independent vs mutually exclusive", ["13.4"], [r"mutually exclusive"]),
             ("c", "three events mutually independent", ["13.4"], [r"three events|mutually independent"])],
 "VI.1#04": [("a", "partition of a sample space", ["13.5", "13.5.1"], [r"partition"]),
             ("b", "theorem of total probability", ["13.5", "13.5.2"], [r"[Tt]otal [Pp]robability"])],
 "VI.1#05": [("a", "Bayes' theorem statement and use", ["13.5"], [r"Bayes"]),
             ("b", "prior / posterior terminology", ["13.5"], [r"posteriori|priori"])],
}


def load_body(sec):
    p = os.path.join(INS, "bodies", f"{sec}.txt")
    if not os.path.exists(p):
        return []
    out = []
    for raw in open(p).read().splitlines():
        m = re.match(r"\[p(\d+):(\d+)\] (.*)$", raw)
        if m:
            out.append((int(m.group(1)), int(m.group(2)), m.group(3)))
    return out


def main(prefix=""):
    res = {}
    for parent, kids in C.items():
        if not parent.startswith(prefix):
            continue
        for cid, req, secs, pats in kids:
            hits = []
            for sec in secs:
                body = load_body(sec)
                for i, (p, li, line) in enumerate(body):
                    if any(re.search(pt, line) for pt in pats):
                        ctx = " ⏎ ".join(re.sub(r"\s+", " ", body[j][2].strip()) for j in range(max(0, i - 1), min(len(body), i + 3)))
                        nxt = next((re.sub(r"\s+", " ", b[2].strip())[:20] for b in body[i:] if re.match(r"\s*Example\s+\d+", b[2])), None)
                        hits.append({"section": sec, "pdfPage": p, "bodyLine": li, "context": ctx[:300], "nextExample": nxt})
            res[f"{parent}.{cid}"] = {"requirement": req, "sections": secs, "patterns": pats, "hitCount": len(hits),
                                      "candidates": hits[:3]}
    os.makedirs(INS, exist_ok=True)
    if not prefix:
        with open(os.path.join(INS, "CLASS12_ATOMIC_PROBES.json"), "w") as fh:
            json.dump({"generatedBy": "tools/class12/atomicAuditProbe.py (checkpoint 119)",
                       "parents": len(C), "children": len(res), "probes": res}, fh, indent=1, ensure_ascii=False)
            fh.write("\n")
    for k, v in res.items():
        print(f"## {k} [{v['hitCount']}] {v['requirement']}")
        for h in v["candidates"][:2]:
            print(f"   {h['section']} p{h['pdfPage']}:{h['bodyLine']} | {h['context'][:230]} | next:{h['nextExample']}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
