#!/usr/bin/env python3
"""v0.84.0-c12.11 — Class XII section intents and subsection intents (one per verified heading).

One record per printed section / subsection. Computed fields come from the
verified hierarchy, bodies, atomic audit, correspondence, visual and notation
inventories. Authored fields (objects, actions, demand, misconceptions,
prerequisites, novelty, decomposition pressure) were written from reading the
body text of each segment (inspection/bodies/<id>.txt) in checkpoints 116–119;
every record carries at least one verbatim body quote validated against the
body file (same validator as the atomic audit) — the build fails otherwise.

Demand levels: N none, L low, M medium, H high.
Novelty vs Class XI: NEW | EXTENDS_CLASS11 | RECALL_CLASS11.
Usage (from repo root): python3 -I tools/class12/sectionIntents.py
"""
import json
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
from atomicAuditVerdicts import check  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
INS = os.path.join(SRC, "inspection")
GEN = "tools/class12/sectionIntents.py (checkpoints 119–120, c12.11–c12.12)"

# id: (objects, actions, (conceptual, procedural, proof), restrictions, representations,
#      misconceptions, prerequisites, novelty, (pressure, reason))
A = {
 "1.1": ("relation as a subset of A × B", "recall Cartesian product; read 'a R b'", "MLN", "", "set notation",
         "", "C11 relations", "RECALL_CLASS11", ("L", "single definition reused by 1.2")),
 "1.2": ("empty, universal, reflexive, symmetric, transitive and equivalence relations; equivalence classes",
         "test each property on a given relation; prove a relation is an equivalence; find equivalence classes", "HMH",
         "every property is relative to the set A on which R is defined", "roster, set-builder, geometric (Fig 1.1)",
         "symmetric read as requiring (a, a); transitivity thought violated when the premise never holds; 'one example' taken as proof",
         "1.1; C11 sets", "NEW", ("H", "five properties + classes; each needs a definition, a test, a counter-example skill")),
 "1.3": ("one-one, onto, bijective functions", "test injectivity via f(x₁) = f(x₂) ⇒ x₁ = x₂; test surjectivity by solving y = f(x) in the codomain",
         "HMM", "answers depend on the stated domain and codomain", "arrow diagrams, graphs (Fig 1.2–1.4)",
         "onto judged without reference to the codomain; finite-set counting used on infinite sets",
         "1.2; C11 functions", "NEW", ("H", "two independent properties, each with algebraic and diagrammatic tests")),
 "1.4": ("composition g∘f; invertible function and its inverse", "compose functions; show f is invertible via bijection; find f⁻¹",
         "MMM", "g∘f needs range(f) ⊆ domain(g); f invertible iff bijective", "arrow diagram (Fig 1.5)",
         "order of composition reversed; f⁻¹ read as 1/f", "1.3", "NEW", ("M", "REQUIRED_PREREQUISITE, not CBSE-owned (see NCERT-only dispositions)")),
 "2.1": ("restriction of a function to make it invertible", "recall inverse functions and trigonometric graphs", "LNN", "", "prose",
         "", "1.4; C11 trigonometric functions", "RECALL_CLASS11", ("L", "prerequisite recall")),
 "2.2": ("sin⁻¹, cos⁻¹, tan⁻¹, cosec⁻¹, sec⁻¹, cot⁻¹; principal value branches", "state domains and principal ranges; read and sketch branch graphs; find principal values",
         "HML", "values must lie in the principal range", "graphs Fig 2.1–2.6; domain/range table",
         "sin⁻¹x read as 1/sin x; principal value taken outside the principal range", "1.4; C11 trigonometric functions",
         "NEW", ("H", "six functions × domain, range, branch, graph")),
 "2.3": ("identities among inverse trigonometric functions", "simplify expressions to simplest form; apply identities",
         "MHM", "identities hold only on stated intervals", "algebraic", "identities applied outside their intervals", "2.2",
         "NEW", ("M", "MIXED: core recall vs optional enrichment fragments (NCERT-only dispositions)")),
 "3.1": ("matrix as a tool", "motivate", "LNN", "", "prose", "", "", "NEW", ("L", "framing only")),
 "3.2": ("matrix, entries aᵢⱼ, order m × n", "read and construct matrices from rules aᵢⱼ = f(i, j)", "MLN",
         "order is rows × columns", "rectangular arrays", "order written columns × rows; aᵢⱼ indices swapped", "", "NEW",
         ("M", "array representation is a new semantic object")),
 "3.3": ("column, row, square, diagonal, scalar, identity, zero matrices; equality", "classify matrices; solve equality for unknown entries",
         "MMN", "equality needs equal order", "arrays", "diagonal and scalar conflated", "3.2", "NEW", ("M", "seven types + equality")),
 "3.4": ("addition, scalar multiple, difference, product; their properties", "add, scale and multiply matrices; check conformability; verify properties",
         "HHM", "AB defined only when columns of A = rows of B", "arrays", "AB = BA assumed; AB = O taken to force A = O or B = O",
         "3.3", "NEW", ("H", "four operations and two property sets; non-commutativity is a central idea")),
 "3.5": ("transpose A′ and its properties", "compute transposes; verify (AB)′ = B′A′", "MMM", "", "arrays", "(AB)′ = A′B′", "3.4",
         "NEW", ("M", "one object, four properties")),
 "3.6": ("symmetric and skew-symmetric matrices", "classify; express a square matrix as P + Q", "MMH",
         "square matrices only", "arrays", "diagonal of a skew-symmetric matrix assumed arbitrary", "3.5", "NEW",
         ("M", "two theorems with proofs")),
 "3.7": ("invertible matrix; uniqueness of inverse; (AB)⁻¹ = B⁻¹A⁻¹", "verify an inverse; reason about uniqueness", "MLM",
         "square matrices only", "arrays", "(AB)⁻¹ = A⁻¹B⁻¹", "3.4", "NEW", ("M", "definition + two theorems")),
 "4.1": ("determinant as a number attached to a square matrix", "motivate via systems of equations", "MNN", "", "prose",
         "", "3.7", "NEW", ("L", "instructional definition")),
 "4.2": ("determinants of order 1, 2, 3; expansion along any row or column", "evaluate determinants", "MHL",
         "defined for square matrices only", "bars |A|", "|A| read as modulus; non-square determinants attempted", "3.2",
         "NEW", ("H", "three orders + six expansions")),
 "4.3": ("area of a triangle by determinant; collinearity", "compute area; test collinearity; find unknown vertex", "MML",
         "take the absolute value; area 0 ⇔ collinear", "coordinates, determinant", "negative area reported", "4.2; C11 coordinate geometry",
         "EXTENDS_CLASS11", ("M", "")),
 "4.4": ("minors Mᵢⱼ and cofactors Aᵢⱼ", "compute minors/cofactors; expand by cofactors", "MHL", "", "arrays",
         "sign (−1)^(i+j) dropped", "4.2", "NEW", ("M", "")),
 "4.5": ("adjoint; singular/non-singular matrices; A⁻¹ = adj A / |A|", "compute adjoint and inverse; use A(adj A) = |A|I", "HHM",
         "inverse exists iff |A| ≠ 0", "arrays", "adj A taken as cofactor matrix without transposing", "4.4; 3.7", "NEW",
         ("H", "four theorems; inverse algorithm")),
 "4.6": ("consistency of AX = B; solution X = A⁻¹B", "decide consistency; solve 2- and 3-variable systems", "MHL",
         "method needs |A| ≠ 0; |A| = 0 splits into (adj A)B = O / ≠ O", "matrix equation", "|A| = 0 taken to mean no solution",
         "4.5", "NEW", ("H", "decision procedure with three outcomes")),
 "5.1": ("differentiation recalled", "recall derivatives of polynomial and trigonometric functions", "LNN", "", "prose",
         "", "C11 limits and derivatives", "RECALL_CLASS11", ("L", "prerequisite recall")),
 "5.2": ("continuity at a point and on a set; algebra of continuous functions; composition", "test continuity via limits; locate discontinuities; find constants for continuity",
         "HHM", "continuity is judged only at points of the domain", "graphs Fig 5.1–5.8; piecewise definitions",
         "a point outside the domain called a discontinuity; one-sided limits ignored", "C11 limits; 1.4", "NEW",
         ("H", "definition, many function families, piecewise work")),
 "5.3": ("differentiability; chain rule; implicit and inverse-trig derivatives", "differentiate composite, implicit and inverse-trig functions; relate differentiability and continuity",
         "HHM", "differentiable ⇒ continuous, not conversely", "Leibniz and prime notation", "continuity taken to imply differentiability (|x| at 0)",
         "5.2; C11 derivatives; 2.2", "EXTENDS_CLASS11", ("H", "three subsections, three new techniques")),
 "5.4": ("eˣ, logₑx and their derivatives", "differentiate exponential/log functions", "MML", "log defined for positive arguments",
         "graphs Fig 5.9–5.11", "log(a + b) = log a + log b", "C11 (exponents)", "NEW", ("M", "")),
 "5.5": ("logarithmic differentiation", "differentiate products/quotients/powers f(x)^g(x)", "MHL", "f(x) > 0", "algebraic",
         "power rule applied to xˣ", "5.4", "NEW", ("M", "")),
 "5.6": ("parametric functions", "find dy/dx = (dy/dt)/(dx/dt)", "LML", "dx/dt ≠ 0", "Leibniz", "", "5.3", "NEW", ("L", "")),
 "5.7": ("second order derivative", "compute d²y/dx²; verify differential relations", "LML", "", "Leibniz, primes",
         "d²y/dx² taken as (dy/dx)²", "5.3", "NEW", ("L", "")),
 "6.1": ("applications of derivatives", "motivate", "LNN", "", "prose", "", "5", "NEW", ("L", "framing only")),
 "6.2": ("derivative as rate of change", "compute rates; related rates", "MML", "units", "word problems", "", "5.3", "NEW", ("M", "")),
 "6.3": ("increasing/decreasing (strict) functions on intervals", "find intervals via the sign of f′", "HHM",
         "intervals split at critical points", "sign charts Fig 6.3–6.6, graphs", "f′ > 0 at a point taken as increasing on an interval",
         "5.3", "NEW", ("M", "")),
 "6.4": ("local and absolute maxima/minima; critical points; first and second derivative tests", "locate and classify extrema; optimise in applications",
         "HHM", "absolute extrema on closed intervals; tests need differentiability", "graphs Fig 6.7–6.23, sign charts",
         "f′(c) = 0 taken as sufficient; endpoints forgotten", "6.3", "NEW", ("H", "two tests, absolute extrema, word problems")),
 "7.1": ("integration as inverse of differentiation; definite integral as area", "motivate", "MNN", "", "prose", "", "5", "NEW",
         ("L", "instructional definition")),
 "7.2": ("antiderivative, indefinite integral, standard formulae", "find antiderivatives; verify by differentiation", "HML",
         "family + C", "Table 7.1 vocabulary", "constant of integration omitted", "5.3", "NEW", ("M", "")),
 "7.3": ("substitution; trigonometric identities", "integrate by substitution", "MHL", "", "algebraic", "dx not transformed", "7.2", "NEW",
         ("H", "large technique space")),
 "7.4": ("ten standard integral forms", "reduce integrals to the standard forms", "MHL", "radicals vs squares distinguish forms (ERR-05)", "algebraic",
         "√ dropped, picking the wrong form", "7.3", "NEW", ("H", "ten forms")),
 "7.5": ("partial fractions of proper rational functions", "decompose and integrate", "MHL", "proper fraction; factorisable denominators",
         "Table 7.2", "improper fractions not divided first", "7.3; C11 algebra", "NEW", ("H", "five decomposition forms")),
 "7.6": ("integration by parts; eˣ[f + f′]; special radical forms", "integrate products", "MHL", "", "algebraic", "wrong choice of first function",
         "7.3", "NEW", ("H", "")),
 "7.7": ("definite integral", "interpret ∫ₐᵇ as F(b) − F(a)", "MLN", "", "notation", "", "7.2", "NEW", ("L", "")),
 "7.8": ("area function; first and second fundamental theorems", "evaluate definite integrals via antiderivatives", "HML",
         "theorems stated without proof (CBSE)", "Fig 7.1", "C added in definite integrals", "7.7", "NEW", ("M", "")),
 "7.9": ("substitution in definite integrals", "change the limits with the variable", "MML", "", "notation", "limits not changed", "7.8; 7.3",
         "NEW", ("M", "")),
 "7.10": ("properties P₀–P₇ of definite integrals (c12.12: the page lists P₇ even/odd on [−a, a]; c12.11 wrote P0–P6)", "apply properties to evaluate", "MHM", "", "notation", "property applied without its condition",
          "7.8", "NEW", ("H", "eight properties P₀–P₇, many examples")),
 "8.1": ("area by integration", "motivate", "LNN", "", "prose", "", "7", "NEW", ("L", "framing")),
 "8.2": ("area bounded by simple curves and axes", "set up strips; compute areas under lines, circles, parabolas, ellipses", "MHL",
         "simple curves only (CBSE)", "shaded regions Fig 8.1–8.10", "signed integral reported as area", "7.8; C11 conics", "NEW",
         ("H", "region modelling + computation")),
 "9.1": ("differential equation", "define", "MNN", "", "prose", "", "5", "NEW", ("L", "instructional definition")),
 "9.2": ("order and degree", "determine order/degree", "MML", "degree defined only for polynomial equations in derivatives", "Leibniz",
         "degree of a non-polynomial equation given", "5.7", "NEW", ("M", "")),
 "9.3": ("general and particular solutions", "verify solutions", "MML", "", "", "", "9.2", "NEW", ("L", "")),
 "9.4": ("separable, homogeneous, linear first-order equations", "classify and solve", "MHL", "first order, first degree", "",
         "integrating factor misapplied", "7; 9.3", "NEW", ("H", "three methods")),
 "10.1": ("vectors vs scalars", "distinguish", "MNN", "", "prose", "", "", "NEW", ("L", "instructional definition")),
 "10.2": ("position vector, magnitude, direction cosines", "compute magnitude and direction cosines", "MML", "", "Fig 10.1–10.3",
          "", "C11 3-D coordinates", "NEW", ("M", "")),
 "10.3": ("zero, unit, coinitial, collinear, equal, negative vectors", "classify", "MLN", "", "diagrams", "equal vectors thought to need the same initial point",
          "10.2", "NEW", ("M", "")),
 "10.4": ("vector addition (triangle, parallelogram laws)", "add vectors; use properties", "MML", "", "diagrams Fig 10.7–10.11", "", "10.3", "NEW", ("M", "")),
 "10.5": ("scalar multiple; components; vector joining two points; section formula", "compute components; divide a segment internally/externally",
          "MHM", "", "component form", "external division sign error", "10.4", "NEW", ("H", "three subsections")),
 "10.6": ("dot product; projection; cross product", "compute products, angles, projections, areas", "HHM", "", "diagrams Fig 10.19–10.27",
          "cross product taken as commutative", "10.5", "NEW", ("H", "two products and projection")),
 "11.1": ("3-D geometry recalled", "recall", "LNN", "", "prose", "", "C11 intro to 3-D", "RECALL_CLASS11", ("L", "prerequisite recall")),
 "11.2": ("direction cosines and ratios of a line", "compute DCs/DRs", "MML", "l² + m² + n² = 1", "Fig 11.1–11.2", "DRs treated as unique",
          "10.2", "EXTENDS_CLASS11", ("M", "")),
 "11.3": ("vector and Cartesian equations of a line", "write equations", "MML", "", "Fig 11.3", "", "11.2", "NEW", ("M", "")),
 "11.4": ("angle between two lines", "compute angles", "LML", "", "Fig 11.4", "", "11.3; 10.6", "NEW", ("L", "")),
 "11.5": ("shortest distance (skew, parallel lines)", "compute distances", "HHM", "", "Fig 11.6–11.7", "skew lines assumed to intersect",
          "11.3; 10.6", "NEW", ("M", "")),
 "12.1": ("optimisation with linear constraints", "motivating problem", "MNN", "", "prose", "", "C11 linear inequalities", "EXTENDS_CLASS11",
          ("L", "motivating problem")),
 "12.2": ("LPP: objective, constraints, feasible region, corner points", "formulate; solve graphically; handle unbounded/infeasible cases",
          "HHL", "two variables; non-negativity", "feasible regions Fig 12.1–12.6, corner tables", "optimum sought inside the region; unbounded max claimed without the half-plane test",
          "C11 linear inequalities", "EXTENDS_CLASS11", ("H", "formulation + method + special cases")),
 "13.1": ("probability recalled", "recall", "LNN", "", "prose", "", "C11 probability", "RECALL_CLASS11", ("L", "prerequisite recall")),
 "13.2": ("conditional probability", "compute P(E|F)", "HML", "P(F) ≠ 0", "Venn, tree", "P(E|F) = P(F|E)", "13.1", "NEW", ("M", "")),
 "13.3": ("multiplication theorem", "compute joint probabilities", "MML", "", "tree", "", "13.2", "NEW", ("L", "")),
 "13.4": ("independent events", "test independence", "HML", "", "Venn", "independent confused with mutually exclusive", "13.3", "NEW", ("M", "")),
 "13.5": ("partition; total probability; Bayes' theorem", "compute posterior probabilities", "HHM", "partition must be exhaustive and disjoint",
          "tree, partition diagram", "prior and posterior swapped", "13.4", "NEW", ("H", "")),
}
LV = {"N": "NONE", "L": "LOW", "M": "MEDIUM", "H": "HIGH"}
# subsection: (content, conditions) — written from reading each subsection body
SUB = {
 "3.2.1": ("order m × n; counts entries", None), "3.3.1": ("equality of matrices entry by entry; solving for unknown entries", "same order"),
 "3.4.1": ("sum of matrices entrywise", "same order"), "3.4.2": ("scalar multiple kA", None),
 "3.4.3": ("commutative, associative, identity and inverse laws of addition", "same order"),
 "3.4.4": ("distributive laws for scalar multiplication", "same order"),
 "3.4.5": ("row-by-column product AB", "columns of A = rows of B"),
 "3.4.6": ("associative and distributive laws; identity; non-commutativity", "products defined"),
 "3.5.1": ("(A′)′ = A, (kA)′ = kA′, (A + B)′ = A′ + B′, (AB)′ = B′A′ (stated without proof)", "suitable orders"),
 "4.2.1": ("|[a]| = a", None), "4.2.2": ("2 × 2 determinant a₁₁a₂₂ − a₂₁a₁₂", "square of order 2"),
 "4.2.3": ("3 × 3 determinant by expansion along any row or column", "square of order 3"),
 "4.5.1": ("adjoint = transpose of the cofactor matrix", "square matrix"),
 "4.6.1": ("solving AX = B by X = A⁻¹B; consistency cases", "|A| ≠ 0 for a unique solution"),
 "5.2.1": ("sum, difference, product, quotient and composition of continuous functions are continuous", "quotient: denominator ≠ 0"),
 "5.3.1": ("chain rule", "inner and outer functions differentiable"),
 "5.3.2": ("implicit differentiation", None),
 "5.3.3": ("derivatives of inverse trigonometric functions", "on the stated domains"),
 "6.4.1": ("absolute maximum/minimum on a closed interval: compare critical points and endpoints", "f continuous on [a, b]"),
 "7.2.1": ("integration and differentiation as inverse processes; linearity; equivalence of integrals", None),
 "7.3.1": ("substitution x = g(t)", "g differentiable"),
 "7.3.2": ("integrals via trigonometric identities (cos²x, sin2x cos3x, sin³x)", None),
 "7.6.1": ("∫ eˣ[f(x) + f′(x)] dx = eˣ f(x) + C", None),
 "7.6.2": ("∫ √(x² ± a²) dx, ∫ √(a² − x²) dx and reducible forms", "radicand forms as printed (ERR-05)"),
 "7.8.1": ("area function A(x) = ∫ₐˣ f(t) dt (Fig 7.1)", "f continuous on [a, b]"),
 "7.8.2": ("first fundamental theorem A′(x) = f(x)", "f continuous on [a, b]; stated without proof"),
 "7.8.3": ("second fundamental theorem ∫ₐᵇ f = F(b) − F(a)", "F an antiderivative of continuous f"),
 "9.2.1": ("order = highest derivative present", None),
 "9.2.2": ("degree = power of highest-order derivative", "equation polynomial in its derivatives"),
 "9.4.1": ("separable equations", None), "9.4.2": ("homogeneous equations via y = vx", "F(λx, λy) = λ⁰F(x, y)"),
 "9.4.3": ("linear equations dy/dx + Py = Q via integrating factor", "first order, first degree"),
 "10.5.1": ("components xî + yĵ + zk̂; magnitude", None), "10.5.2": ("vector P₁P₂ = OP₂ − OP₁", None),
 "10.5.3": ("internal and external division in m : n", "external: m ≠ n; derivation left to the reader (ERR-08)"),
 "10.6.1": ("a · b = |a||b| cos θ and its properties", None), "10.6.2": ("projection of a on b", "b ≠ 0"),
 "10.6.3": ("a × b = |a||b| sin θ n̂; areas of triangle and parallelogram", "right-handed system"),
 "11.2.1": ("direction cosines of the line through two points", None),
 "11.3.1": ("line through a point parallel to a vector: r = a + λb; Cartesian form", None),
 "11.5.1": ("shortest distance between skew lines", "lines not parallel and not intersecting"),
 "11.5.2": ("distance between parallel lines", "same direction vector"),
 "12.2.1": ("formulating an LPP from a word problem", "two decision variables; non-negativity"),
 "12.2.2": ("corner point method; bounded and unbounded regions", "feasible region non-empty"),
 "13.2.1": ("properties P(S|F) = P(F|F) = 1, union, complement", "P(F) ≠ 0"),
 "13.5.1": ("partition of a sample space", "pairwise disjoint, exhaustive, non-zero probabilities"),
 "13.5.2": ("theorem of total probability", "partition of S"),
}
# segments whose opening prose is all displayed mathematics: quote chosen by reading
QUOTE_OVERRIDE = {"4.2.2": ("4.2.2 p2:16", "then the determinant of A is defined as")}
SUB_ROLE = {"3.5.1": "SUPPORTING", "7.3.2": "SUPPORTING", "7.8.1": "SUPPORTING"}


def lines_of(seg):
    out = []
    for raw in open(os.path.join(INS, "bodies", f"{seg}.txt")).read().splitlines():
        m = re.match(r"\[p(\d+):(\d+)\] (.*)$", raw)
        if m:
            out.append((int(m.group(1)), int(m.group(2)), m.group(3)))
    return out


def prose_quote(seg):
    """first prose line of ≥ 45 chars after the heading — validated like every other quote"""
    for p, l, t in lines_of(seg)[1:]:
        t2 = re.sub(r"\s+", " ", t).strip()
        if len(t2) >= 45 and re.search(r"[a-z]{4}", t2) and not re.search(r"\s{3,}", t):
            return (f"{seg} p{p}:{l}", t2[:90].rsplit(" ", 1)[0])
    return None


def main():
    bodies = {s["id"]: s for s in json.load(open(os.path.join(INS, "CLASS12_SECTION_BODIES.json")))["segments"]}
    audit = json.load(open(os.path.join(SRC, "CLASS12_ATOMIC_AUDIT.json")))
    corr = json.load(open(os.path.join(SRC, "CLASS12_CBSE_NCERT_CORRESPONDENCE.json")))
    disp = {d["id"]: d for d in corr["ncertDispositions"]}
    intro = {x["section"]: x for x in json.load(open(os.path.join(SRC, "CLASS12_INTRODUCTION_DISPOSITIONS.json")))["introductions"]}
    nco = json.load(open(os.path.join(SRC, "CLASS12_NCERT_ONLY_DISPOSITIONS.json")))
    vis = json.load(open(os.path.join(SRC, "CLASS12_VISUAL_INVENTORY.json")))
    nota = json.load(open(os.path.join(SRC, "CLASS12_NOTATION_INVENTORY.json")))
    errata = json.load(open(os.path.join(SRC, "CLASS12_SOURCE_ERRATA.json")))["entries"]
    by_seg = {}
    for c in audit["children"]:
        for k in ("teach", "practice"):
            t = c.get(k)
            if t:
                by_seg.setdefault(t["at"].split(" ")[0], []).append((c, k, t))
    def nco_quotes(sec):
        out = []
        def walk(o):
            if isinstance(o, dict):
                if "at" in o and "quote" in o and str(o["at"]).split(" ")[0] == sec:
                    out.append((o["at"], o["quote"]))
                for v in o.values():
                    walk(v)
            elif isinstance(o, list):
                for v in o:
                    walk(v)
        walk(nco)
        return out

    def figs(seg):
        return [f["figure"] for f in vis["figures"] if f.get("segment") == seg]

    def notes(seg):
        return sorted({r["family"] for r in nota["records"] if r["segment"] == seg})

    seg_pages = {}
    for sid0, b0 in bodies.items():
        seg_pages[sid0] = (b0["sourceFile"], {int(m.group(1)) for ln in open(os.path.join(SRC, b0["bodyFile"]))
                                               for m in [re.match(r"\[p(\d+):", ln)] if m})

    def errs(seg):
        f, pages = seg_pages[seg]
        out = []
        for e in errata:
            hit = bool(re.search(r"§\s?%s\b" % re.escape(seg), e["where"]))
            for ev0 in e.get("evidence", []):
                m = re.match(r"(\S+) p(\d+)$", str(ev0.get("renderedPage", "")) if isinstance(ev0, dict) else "")
                if m and m.group(1) == f and int(m.group(2)) in pages:
                    hit = True
            if hit:
                out.append(e)
        return out

    bad, secs, subs = [], [], []
    for sid, b in bodies.items():
        if b["level"] not in ("section", "subsection"):
            continue
        ev = []
        if b["level"] == "section" and sid in intro:
            e = intro[sid]["evidence"]; ev.append((e["at"], e["quote"]))
        ev += nco_quotes(sid)[:2]
        for c, k, t in by_seg.get(sid, [])[:3]:
            ev.append((t["at"], t["quote"]))
        if not ev and sid in QUOTE_OVERRIDE:
            ev.append(QUOTE_OVERRIDE[sid])
        if not ev:
            q = prose_quote(sid)
            if q:
                ev.append(q)
        evidence = []
        for at, q in ev:
            ok = check(at, q)
            if not ok:
                bad.append((sid, at, q))
            evidence.append({"at": at, "quote": q, "verified": ok})
        cat = {k: len(v) for k, v in b["catalogue"].items()}
        children_here = sorted({c["child"] for c, k, t in by_seg.get(sid, [])})
        partial = sorted({c["child"] for c, k, t in by_seg.get(sid, []) if c["status"] != "SUBSTANTIVE_SOURCE_MATCH"})
        d = disp.get(sid, {})
        # c12.12: every issue is either still unresolved, resolved WITH linked evidence,
        # governed (errata with an authoring rule) or an authoring obligation (ledger).
        unresolved, resolved = [], []
        fs = figs(sid)
        frecs = [f for f in vis["figures"] if f.get("segment") == sid]
        if frecs:
            if all(f["labelsVerified"] for f in frecs):
                resolved.append({"issue": "figure labels not verified at legible resolution (c12.11)",
                                 "evidence": [f["evidence"] for f in frecs]})
            else:
                unresolved.append("figure labels not verified: %s" % [f["figure"] for f in frecs if not f["labelsVerified"]])
        nrecs = [r for r in nota["records"] if r["segment"] == sid]
        if nrecs:
            if all(r["status"] == "VISUALLY_VERIFIED" for r in nrecs):
                resolved.append({"issue": "hazardous notation detected but not visually verified (c12.11)",
                                 "evidence": ["CLASS12_NOTATION_INVENTORY.json %s|%s: %d/%d pages read" % (sid, r["family"], r["verifiedPages"], r["requiredPages"]) for r in nrecs]})
            else:
                unresolved.append("notation not verified: %s" % [r["family"] for r in nrecs if r["status"] != "VISUALLY_VERIFIED"])
        governed = [{"erratum": e["id"], "category": e.get("category"), "authoring": e.get("authoring")} for e in errs(sid)]
        for g in governed:
            if not g["authoring"]:
                unresolved.append("erratum %s has no authoring rule" % g["erratum"])
        obligations = [{"child": p0, "ledger": "CLASS12_AUTHORING_OBLIGATIONS.json"} for p0 in partial]
        base = {"id": sid, "title": b["title"], "chapter": b["chapter"], "sourceFile": b["sourceFile"],
                "sourceSha256": b["sourceSha256"], "verifiedExtent": {"start": b["start"], "end": b["end"], "bodyLines": b["bodyLines"]},
                "catalogue": cat, "cbseRelationship": {"disposition": d.get("disposition"), "cbseTopics": d.get("cbseTopics", []),
                                                         "atomicChildrenEvidencedHere": children_here, "basis": d.get("basis")},
                "figures": fs, "notationFamilies": notes(sid), "bodyEvidence": evidence, "unresolvedIssues": unresolved,
                "resolvedIssues": resolved, "governedSourceIssues": governed, "authoringObligations": obligations}
        if b["level"] == "section":
            o, act, dm, rs, rep, mis, pre, nov, (pr, why) = A[sid]
            base.update({"mathematicalObjects": o, "mathematicalActions": act,
                         "demand": {"conceptual": LV[dm[0]], "procedural": LV[dm[1]], "proofOrDerivation": LV[dm[2]]},
                         "restrictions": rs or None, "representationDemand": rep or None,
                         "misconceptionRisks": mis or None, "prerequisites": [x.strip() for x in pre.split(";") if x.strip()],
                         "noveltyVsClass11": nov,
                         "exampleRole": f"{cat['example']} worked example(s) teach the actions above" if cat["example"] else "no worked examples",
                         "exerciseRole": f"{cat['exercise']} exercise(s) practise the actions" if cat["exercise"] else "no exercise in this section",
                         "introductionDisposition": intro[sid]["disposition"] if sid in intro else None,
                         "decompositionPressure": {"level": LV[pr], "reason": why or None},
                         "authoredFrom": f"reading of {b['bodyFile']}"})
            secs.append(base)
        else:
            role = SUB_ROLE.get(sid, "NEW_CORE_CONTENT")
            cont, cond = SUB[sid]
            base.update({"parent": sid.rsplit(".", 1)[0], "role": role, "content": cont,
                         "reasoningDemand": "proof/derivation present" if cat["theorem"] else ("worked procedure" if cat["example"] else "statement/definition"),
                         "conditions": cond})
            subs.append(base)
    # four supporting subsections: re-verification (§10)
    REV = {
     "3.5.1": ("REMAINS_IN_SCOPE_SUPPORTING", [("3.5.1 p28:25", "We now state the following properties of transpose of matrices without proof"),
                                              ("3.6 p31:10", "(as (A + B)′ = A′ + B′)")],
               "properties stated without proof; used line-by-line in the 3.6 decomposition proof"),
     "7.2.1": ("RECLASSIFIED_CBSE_OWNED", [("7.2.1 p5:14", "The process of differentiation and integration are inverses of each other")],
               "Property (I) is the CBSE phrase 'integration as inverse process of differentiation'"),
     "7.3.2": ("REMAINS_IN_SCOPE_SUPPORTING", [("7.3.2 p17:41", "When the integrand involves some trigonometric functions, we use some known identities")],
               "CBSE III.3 'a variety of functions' — supporting under that interpretation; interpretation recorded, not hidden"),
     "7.8.1": ("REMAINS_IN_SCOPE_SUPPORTING", [("7.8.1 p43:21", "represents the area of the light shaded region"),
                                              ("7.8.2 p43:36", "the area function. Then")],
               "Theorem 1 (7.8.2) is stated about A(x); CBSE requires the theorem without proof"),
    }
    for s in subs:
        if s["id"] in REV:
            v, qs, why = REV[s["id"]]
            evs = []
            for at, q in qs:
                ok = check(at, q)
                if not ok:
                    bad.append((s["id"], at, q))
                evs.append({"at": at, "quote": q, "verified": ok})
            s["supportingReverification"] = {"verdict": v, "evidence": evs, "reason": why}
            if v == "RECLASSIFIED_CBSE_OWNED":
                s["role"] = "NEW_CORE_CONTENT"
    if bad:
        raise SystemExit(f"UNVERIFIED QUOTES: {bad}")
    key = lambda r: [int(x) for x in r["id"].split(".")]
    secs.sort(key=key); subs.sort(key=key)
    den = json.load(open(os.path.join(SRC, "CLASS12_SOURCE_MANIFEST.json")))["denominators"]
    for name, rows, n in (("CLASS12_SECTION_INTENTS.json", secs, den["sections"]["value"]),
                          ("CLASS12_SUBSECTION_INTENTS.json", subs, den["subsections"]["value"])):
        doc = {"generatedBy": GEN, "count": len(rows), "expected": n,
               "everyRecordHasVerifiedBodyEvidence": all(r["bodyEvidence"] and all(e["verified"] for e in r["bodyEvidence"]) for r in rows),
               "recordsWithUnresolvedIssues": sum(1 for r in rows if r["unresolvedIssues"]),
               "recordsWithResolvedIssues": sum(1 for r in rows if r["resolvedIssues"]),
               "recordsWithGovernedSourceIssues": sum(1 for r in rows if r["governedSourceIssues"]),
               "recordsWithAuthoringObligations": sum(1 for r in rows if r["authoringObligations"]),
               "issueRule": "c12.12: an issue leaves unresolvedIssues only into resolvedIssues with linked evidence, governedSourceIssues (an erratum with an authoring rule) or authoringObligations (CLASS12_AUTHORING_OBLIGATIONS.json).",
               "records": rows}
        if name.startswith("CLASS12_SUB"):
            doc["supportingReverification"] = {k: v[0] for k, v in REV.items()}
            doc["roleCounts"] = {r: sum(1 for x in rows if x["role"] == r) for r in sorted({x["role"] for x in rows})}
        else:
            doc["noveltyCounts"] = {k: sum(1 for x in rows if x["noveltyVsClass11"] == k) for k in ("NEW", "EXTENDS_CLASS11", "RECALL_CLASS11")}
            doc["pressureCounts"] = {k: sum(1 for x in rows if x["decompositionPressure"]["level"] == k) for k in ("HIGH", "MEDIUM", "LOW")}
        with open(os.path.join(SRC, name), "w") as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
        print(name, {k: v for k, v in doc.items() if k != "records"})


if __name__ == "__main__":
    main()
