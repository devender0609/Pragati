#!/usr/bin/env python3
"""v0.84.0-c12.11/c12.12 — Class XII visual inventory (completed checkpoint 120).

REQUIRED: every numbered figure (caption 'Fig N.k' in chapter N's file), plus
mathematically meaningful non-figure layouts found while inspecting (tables
whose layout carries meaning). Decorative chapter-opening portraits are listed
separately as EXCLUDED with justification.

Location (pdfPage, folio, owning section) is computed: the caption line is
found in the extracted bodies and assigned through the BOUNDARY_VERIFIED line
anchors. Type and mathematical purpose were recorded by looking at the
rendered pages (contact sheets of all 88 figure pages, 42 dpi, checkpoint
119). Two inspection tiers are kept apart:
  typeAndPurposeInspected — seen on the rendered page;
  labelsVerified          — labels/quantities read at legible resolution.
The inventory is COMPLETE only when required == labelsVerified.
c12.12 (checkpoint 120): every chapter page was rendered at 120 dpi (crops at
220–300 dpi where needed) and read; labels, quantities and relationships are
taken from inspection/readings/chNN.json (authored). A figure is labelsVerified
only when its reading on the caption page records both 'labels' and
'relationship'. Layouts (tables, sign charts, annotated arrays) are required
items too; uncaptioned ones discovered while reading are added to the
denominator from the readings. Appendix figures (OPTIONAL_ENRICHMENT) are
recorded separately and are not part of the required denominator.
Usage (from repo root): python3 -I tools/class12/visualInventory.py
"""
import json
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
import readingsLib as RL
import notationContract as NC  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
INS = os.path.join(SRC, "inspection")
GEN = "tools/class12/visualInventory.py (checkpoints 119–120, c12.11–c12.12)"

G, AR, NL, AREA, VEC, D3, LP, TREE, VENN, GEO = ("FUNCTION_GRAPH", "ARROW_DIAGRAM", "NUMBER_LINE_SIGN_CHART",
    "SHADED_AREA_REGION", "VECTOR_DIAGRAM", "THREE_D_DIAGRAM", "FEASIBLE_REGION", "TREE_DIAGRAM", "VENN_DIAGRAM",
    "GEOMETRIC_MODEL")
T = {  # figure -> (type, mathematical purpose)
 "1.1": (GEO, "perpendicular lines L1, L2, L3: counter-example to transitivity of 'perpendicular'"),
 "1.2": (AR, "four arrow diagrams f1–f4 contrasting one-one, many-one, onto and bijective"),
 "1.3": (G, "graph of f(x) = 2x: one-one and onto on R"),
 "1.4": (G, "graph of f(x) = x²: images of 1 and −1 coincide (not one-one)"),
 "1.5": (AR, "composition g∘f as two chained maps A → B → C"),
 "2.1": (G, "graphs of y = sin x and y = sin⁻¹x; principal branch highlighted; reflection in y = x"),
 "2.2": (G, "graphs of y = cos x and y = cos⁻¹x with principal branch"),
 "2.3": (G, "graphs of y = cosec x and y = cosec⁻¹x with principal branch"),
 "2.4": (G, "graphs of y = sec x and y = sec⁻¹x with principal branch"),
 "2.5": (G, "graphs of y = tan x and y = tan⁻¹x with asymptotes and principal branch"),
 "2.6": (G, "graphs of y = cot x and y = cot⁻¹x with principal branch"),
 "5.1": (G, "step function jumping at x = 0: left and right limits differ"),
 "5.2": (G, "function with a removable point value at x = 0: limit ≠ value"),
 "5.3": (G, "graph of 1/x: unbounded one-sided behaviour at 0"),
 "5.4": (G, "piecewise-linear function continuous everywhere (Example 10)"),
 "5.5": (G, "piecewise function with a jump at x = 1 (Example 11)"),
 "5.6": (G, "piecewise function continuous on its domain (Example 12)"),
 "5.7": (G, "piecewise function with three cases (Example 13)"),
 "5.8": (G, "greatest integer function: discontinuities at every integer"),
 "5.9": (G, "growth of xⁿ versus 10ˣ: exponential overtakes polynomial"),
 "5.10": (G, "logarithm curves for bases 2, e, 10 through (1, 0)"),
 "5.11": (G, "y = eˣ and y = logₑx as reflections in y = x"),
 "6.1": (G, "y = x² with tables of values: decreasing left of 0, increasing right"),
 "6.2": (G, "strictly increasing, strictly decreasing, neither"),
 "6.3": (NL, "sign of f′ on intervals split at a critical point (Example 10)"),
 "6.4": (NL, "sign chart with two critical points (Example 11)"),
 "6.5": (NL, "trigonometric critical points on [0, π/2] (Example 12)"),
 "6.6": (NL, "critical points π/4, 5π/4 on [0, 2π] (Example 13)"),
 "6.7": (G, "maximum, minimum and neither on an interval"),
 "6.8": (G, "parabola with minimum at x = 0 (Example 14)"),
 "6.9": (G, "|x|: minimum at a non-differentiable point (Example 15)"),
 "6.10": (G, "f(x) = x on (0, 1): no max or min on an open interval (Example 16)"),
 "6.11": (G, "hills and valleys: local maxima/minima and turning points"),
 "6.12": (G, "sign change of f′ around a local max / min"),
 "6.13": (G, "x³: f′(0) = 0 but a point of inflection"),
 "6.14": (G, "first derivative test: local max, min, and non-differentiable extrema"),
 "6.15": (G, "function whose second derivative test fails (Example 19)"),
 "6.16": (GEO, "two poles and a point on the ground: minimise distance sum (Example 24)"),
 "6.17": (GEO, "trapezium with equal sides: maximise area (Example 25)"),
 "6.18": (D3, "cylinder inscribed in a cone: maximise curved surface (Example 26)"),
 "6.19": (G, "absolute vs local extrema on a closed interval [a, d]"),
 "6.20": (D3, "inverted conical tank filling: related rates (Example 31)"),
 "6.21": (GEO, "lamp post and shadow: related rates (Example 32)"),
 "6.22": (NL, "sign chart with three critical points (Example 33)"),
 "6.23": (D3, "open box from a square sheet: maximise volume (Example 36)"),
 "7.1": (AREA, "area function A(x) under y = f(x) from a to x"),
 "8.1": (AREA, "area under y = f(x) by vertical strips"),
 "8.2": (AREA, "area against the y-axis by horizontal strips"),
 "8.3": (AREA, "curve below the x-axis: integral negative, area = |integral|"),
 "8.4": (AREA, "curve partly above and partly below: A = |A1| + A2"),
 "8.5": (AREA, "area of the circle x² + y² = a² by symmetry"),
 "8.6": (AREA, "circle area by horizontal strips"),
 "8.7": (AREA, "area of the ellipse by symmetry"),
 "8.8": (AREA, "ellipse area by horizontal strips"),
 "8.9": (AREA, "line y = 3x + 2 crossing the x-axis: split the region (Misc Example 3)"),
 "8.10": (AREA, "y = cos x on [0, 2π]: three signed pieces (Misc Example 4)"),
 "10.1": (VEC, "line, directed line, directed segment"),
 "10.2": (D3, "position vector OP of P(x, y, z)"),
 "10.3": (D3, "direction angles α, β, γ of a vector"),
 "10.4": (VEC, "displacement 40 km, 30° west of south (Example 1) — corrected c12.12 from the page"),
 "10.5": (VEC, "collinear, equal and coinitial vectors (Example 3)"),
 "10.6": (VEC, "square ABCD for Exercise 10.1 Q4 — the exercise cannot be read without it"),
 "10.7": (VEC, "displacement A → B → C: triangle law"),
 "10.8": (VEC, "triangle law and the difference a − b"),
 "10.9": (VEC, "parallelogram law of addition"),
 "10.10": (VEC, "commutativity of addition"),
 "10.11": (VEC, "associativity of addition"),
 "10.12": (VEC, "scalar multiples of a vector"),
 "10.13": (D3, "unit vectors î, ĵ, k̂ along the axes"),
 "10.14": (D3, "component form of OP in a box"),
 "10.15": (D3, "vector joining two points P1P2"),
 "10.16": (VEC, "internal division of PQ in m : n"),
 "10.17": (VEC, "external division of PQ"),
 "10.18": (VEC, "triangle ABC for Exercise 10.2 Q18"),
 "10.19": (VEC, "angle θ between a and b in the dot product"),
 "10.20": (VEC, "projection of AB on a directed line in four angle ranges"),
 "10.21": (VEC, "triangle inequality via a triangle"),
 "10.22": (D3, "right-handed system and screw rule for a × b"),
 "10.23": (D3, "a × b perpendicular to both, with n̂"),
 "10.24": (VEC, "cyclic order î → ĵ → k̂ for cross products"),
 "10.25": (D3, "orientation of n̂ reversing for b × a"),
 "10.26": (VEC, "triangle area as ½|a × b|"),
 "10.27": (VEC, "parallelogram area as |a × b|"),
 "10.28": (G, "unit vectors in the XY-plane tracing the unit circle (Misc Example 26)"),
 "11.1": (D3, "direction angles of a line in space"),
 "11.2": (D3, "line through P and Q with projections"),
 "11.3": (D3, "line through A parallel to b: r = a + λb"),
 "11.4": (D3, "angle between two lines via parallel lines through O"),
 "11.5": (D3, "room 1 × 3 × 2: skew diagonals"),
 "11.6": (D3, "shortest distance between skew lines along the common perpendicular"),
 "11.7": (D3, "distance between parallel lines"),
 "12.1": (LP, "feasible region OABC of the dealer problem"),
 "12.2": (LP, "bounded region, Example 1 (corner points)"),
 "12.3": (LP, "bounded region, Example 2"),
 "12.4": (LP, "bounded region with multiple optima on an edge, Example 3"),
 "12.5": (LP, "unbounded region and the open half-plane test, Example 4"),
 "12.6": (LP, "no feasible region (infeasible problem), Example 5"),
 "13.1": (TREE, "tree diagram: coin then die (Example 7)"),
 "13.2": (TREE, "tree diagram with branch probabilities"),
 "13.3": (VENN, "E, F and complements: independence of E and F′"),
 "13.4": (VENN, "partition E1…En and an event A for total probability"),
}
LAYOUTS = [
 {"id": "L-2.TABLE", "file": "lemh102.pdf", "pdfPage": 8, "section": "2.2", "type": "TABLE",
  "purpose": "domains and principal-value ranges of all six inverse trigonometric functions", "typeAndPurposeInspected": True},
 {"id": "L-5.TABLES", "file": "lemh105.pdf", "pdfPage": 6, "section": "5.2", "type": "TABLE",
  "purpose": "Tables 5.1–5.2: values of 1/x near 0 from each side (behaviour of a one-sided limit)", "typeAndPurposeInspected": True},
 {"id": "L-6.SIGN", "file": "lemh106.pdf", "pdfPage": 10, "section": "6.3", "type": "TABLE",
  "purpose": "interval / sign of f′ / nature of f table", "typeAndPurposeInspected": True},
 {"id": "L-6.FDT", "file": "lemh106.pdf", "pdfPage": 19, "section": "6.4", "type": "TABLE",
  "purpose": "first derivative test: sign of f′ to the left and right of each critical point", "typeAndPurposeInspected": True},
 {"id": "L-7.2", "file": "lemh201.pdf", "pdfPage": 29, "section": "7.5", "type": "TABLE",
  "purpose": "Table 7.2: five forms of proper rational functions and their partial-fraction templates (A, B, C to be determined)",
  "typeAndPurposeInspected": True, "labelsSeen": "rows 1–5 incl. the irreducible-quadratic condition on x² + bx + c (rendered at 70 dpi)"},
 {"id": "L-7.1", "file": "lemh201.pdf", "pdfPage": 3, "section": "7.2", "type": "TABLE",
  "purpose": "Table 7.1: integration vocabulary (integrand, variable of integration, constant of integration)",
  "typeAndPurposeInspected": True, "labelsSeen": "8 term/meaning rows (rendered at 60 dpi)"},
 {"id": "L-5.3", "file": "lemh105.pdf", "pdfPage": 16, "section": "5.3", "type": "TABLE",
  "purpose": "Table 5.3: derivatives of xⁿ, sin x, cos x, tan x recalled from Class XI",
  "typeAndPurposeInspected": True, "labelsSeen": "xⁿ→nxⁿ⁻¹, sin→cos, cos→−sin, tan→sec² (rendered at 60 dpi)"},
 {"id": "L-12.CORNER", "file": "lemh206.pdf", "pdfPage": 7, "section": "12.2", "type": "TABLE",
  "purpose": "corner point / value of Z tables for Examples 1 and 2 (folio 400), optimum marked", "typeAndPurposeInspected": True},
]
# uncaptioned layouts discovered in checkpoint 120 (purpose authored; content read in the readings)
DISCOVERED = {
 "L-3.ROWCOL": ("3.2", "ANNOTATED_ARRAY", "rows and columns of a matrix named by arrows on worked arrays"),
 "L-3.ROWBYCOL": ("3.4", "ANNOTATED_ARRAY", "row-by-column product rule shown entry by entry in four panels"),
 "L-4.CROSS": ("4.2", "ANNOTATED_ARRAY", "2×2 determinant as the difference of the two diagonal products"),
 "L-4.ADJ2": ("4.5", "ANNOTATED_ARRAY", "adjoint of a 2×2 matrix: interchange the diagonal, change sign off it"),
 "L-5.INVTRIG": ("5.3", "TABLE", "derivatives and domains of sin⁻¹, cos⁻¹, tan⁻¹ (with ERR-22 on its row label)"),
 "L-6.SIGN13": ("6.3", "TABLE", "sign of f′ on [0, 2π] split at π/4, 5π/4 (Example 13)"),
 "L-12.DEALER": ("12.2", "TABLE", "corner values of Z for the dealer problem; maximum 6250 at B(10, 50)"),
 "L-12.CORNER.EX3": ("12.2", "TABLE", "corner values for Example 3; minimum 60; maximum 180 at two corners (multiple optima)"),
 "L-12.CORNER.EX4": ("12.2", "TABLE", "corner values for Example 4 on an unbounded region; −300 marked 'smallest', not minimum"),
 "L-13.BOXES": ("13.5", "TABLE", "ball colours in four boxes: data for Miscellaneous Example 22 (Bayes)"),
 "L-13.MARBLES": ("13.5", "TABLE", "marble colours in boxes A–D: data for Miscellaneous Exercise 13 Q6"),
}


def main():
    ext = json.load(open(os.path.join(SRC, "CLASS12_SECTION_EXTENTS.json")))
    cons = json.load(open(os.path.join(SRC, "CLASS12_WHOLE_BOOK_CONSISTENCY.json")))
    start = {c["chapter"]: c["startFolio"] for c in cons["folioContinuity"]}
    segs = json.load(open(os.path.join(INS, "CLASS12_SECTION_BODIES.json")))["segments"]
    files = {s["chapter"]: s["sourceFile"] for s in ext["sections"]}
    # caption line: the LAST mention of 'Fig N.k' that stands alone or ends a line, else the first mention
    hits = {}
    for s in segs:
        if s["level"] == "subsection":
            continue
        for raw in open(os.path.join(SRC, s["bodyFile"])).read().splitlines():
            m0 = re.match(r"\[p(\d+):(\d+)\] (.*)$", raw)
            if not m0:
                continue
            for m in re.finditer(r"Fig\.?\s*(\d+)\.(\d+)", m0.group(3)):
                if int(m.group(1)) != s["chapter"]:
                    continue
                k = f"{m.group(1)}.{int(m.group(2))}"
                alone = bool(re.search(r"Fig\.?\s*%s\.%s\s*(\(.*\))?\s*$" % (m.group(1), m.group(2)), m0.group(3)))
                hits.setdefault(k, []).append((alone, int(m0.group(1)), int(m0.group(2)), s["id"]))
    rd = RL.chapters()
    recs = []
    for k in sorted(T, key=lambda x: [int(v) for v in x.split(".")]):
        h = hits.get(k, [])
        cap = next((x for x in h if x[0]), h[0] if h else None)
        ch = int(k.split(".")[0])
        rec = {"figure": f"Fig {k}", "file": files[ch], "type": T[k][0], "mathematicalPurpose": T[k][1],
               "typeAndPurposeInspected": True}
        if cap:
            rec.update({"pdfPage": cap[1], "printedFolio": start[ch] + cap[1] - 1, "segment": cap[3],
                        "captionLine": f"p{cap[1]}:{cap[2]}", "captionStandsAlone": cap[0]})
        else:
            rec.update({"pdfPage": None, "segment": None})
        reading = (rd.get(ch, {}).get("pages", {}).get(rec["pdfPage"], {}).get("figures", {}) or {}).get(rec["figure"])
        ok = bool(isinstance(reading, dict) and NC.substantive(reading.get("labels")) and NC.substantive(reading.get("relationship")))
        rec.update({"labelsVerified": ok,
                    "labelsSeen": reading.get("labels") if ok else None,
                    "relationshipSeen": reading.get("relationship") if ok else None,
                    "correction": (reading or {}).get("correction") if ok else None,
                    "evidence": f"inspection/readings/ch{ch:02d}.json pages[{rec['pdfPage']}].figures['{rec['figure']}']" if ok else None,
                    "unresolved": None if ok else "no page reading records this figure's labels and relationship"})
        recs.append(rec)
    figure_ids_in_text = sorted(hits, key=lambda x: [int(v) for v in x.split(".")])
    missing_from_T = [k for k in figure_ids_in_text if k not in T]
    # layouts: base list + discovered; each needs a reading on its page
    found = {}
    for ch, d in rd.items():
        for pg, e in d["pages"].items():
            for lid, txt in RL.page_layouts(e).items():
                found.setdefault(lid, (ch, pg, txt))
    layouts = []
    for l in LAYOUTS:
        layouts.append(dict(l, origin="c12.11 inventory"))
    for lid, (sec, typ, purpose) in DISCOVERED.items():
        ch, pg, _ = found.get(lid, (int(sec.split(".")[0]), None, None))
        layouts.append({"id": lid, "file": files[ch], "pdfPage": pg, "section": sec, "type": typ, "purpose": purpose,
                        "typeAndPurposeInspected": pg is not None, "origin": "discovered while reading (checkpoint 120)"})
    for l in layouts:
        ch = int(l["section"].split(".")[0])
        hit = found.get(l["id"])
        ok = bool(hit and hit[0] == ch and hit[1] == l["pdfPage"] and NC.substantive(hit[2] if isinstance(hit[2], str) else json.dumps(hit[2], ensure_ascii=False)))
        l["printedFolio"] = start[ch] + l["pdfPage"] - 1 if l["pdfPage"] else None
        l["contentsVerified"] = ok
        l["contentsSeen"] = hit[2] if ok else None
        l["evidence"] = f"inspection/readings/ch{ch:02d}.json pages[{l['pdfPage']}] layout '{l['id']}'" if ok else None
        l["unresolved"] = None if ok else "layout contents not recorded in a page reading"
        l.pop("labelsSeen", None)
    undiscovered = sorted(set(found) - {l["id"] for l in layouts})
    req = len(recs) + len(layouts)
    insp = sum(r["typeAndPurposeInspected"] for r in recs) + sum(l["typeAndPurposeInspected"] for l in layouts)
    lab = sum(r["labelsVerified"] for r in recs)
    lay = sum(l["contentsVerified"] for l in layouts)
    bm = RL.backmatter()["files"]
    enrich = []
    for f, d in bm.items():
        for pg, e in d["pages"].items():
            for fid, desc in e.get("figures", {}).items():
                enrich.append({"figure": fid, "file": f.split("#")[0], "pdfPage": int(pg), "labelsSeen": desc,
                               "disposition": "OPTIONAL_ENRICHMENT (appendix)", "required": False})
    complete = insp == req and lab == len(recs) and lay == len(layouts) and not undiscovered and not missing_from_T
    doc = {"generatedBy": GEN,
           "method": "c12.11: all 88 caption pages on 42 dpi contact sheets (type and purpose). c12.12: every chapter page rendered at 120 dpi and read; labels, quantities, relationships and layout contents recorded per page in inspection/readings/chNN.json, with 220–300 dpi crops where noted. Location is computed from the text layer and verified line anchors.",
           "requiredFigures": len(recs), "requiredLayouts": len(layouts), "required": req,
           "denominatorChange": {"c12.11": 109, "c12.12": req,
                                 "reason": "%d uncaptioned meaningful layouts found while reading every page" % len(DISCOVERED)},
           "typeAndPurposeInspected": insp, "labelsVerified": lab, "layoutContentsVerified": lay,
           "verifiedTotal": lab + lay,
           "complete": complete,
           "status": "COMPLETE" if complete else "INCOMPLETE",
           "figuresInTextNotInventoried": missing_from_T,
           "layoutsReadButNotInventoried": undiscovered,
           "chaptersWithoutFigures": [c for c in range(1, 14) if c not in {int(k.split('.')[0]) for k in T}],
           "excluded": [{"what": "chapter-opening portraits of mathematicians: %d (recorded as 'decorative' in the page-1 readings; chapters %s have none)" % (sum(1 for d in rd.values() if d["pages"][1].get("decorative")), [c for c, d in rd.items() if not d["pages"][1].get("decorative")]), "why": "decorative; carry no mathematical content"},
                        {"what": "answer-key vector diagram on lemh2an.pdf page 9 (Exercise 10.1 Q1)", "why": "REFERENCE material (Answers), not an instructional figure"}],
           "optionalEnrichmentFigures": enrich,
           "findingsFromInspection": [
               "Fig 12.6 / Example 5 is a worked infeasible LP — it corrected atomic-audit child V.1#04.c from PARTIAL to SUBSTANTIVE (c12.11).",
               "Fig 10.6 and Fig 10.18 belong to exercises that cannot be answered from the text alone; Fig 10.18's exercise (Q18) has duplicated options (ERR-36).",
               "Fig 10.4's purpose was mis-recorded in c12.11 as '30° east of north'; the page prints 30° west of south.",
               "Fig 8.7 is printed on folio 295, not 296 as c12.11's label note said; its labels are confirmed.",
               "Printed figure errors: Fig 5.3 labels (ERR-19), Fig 5.5 omitted point (ERR-20), Fig 12.5 swapped X′/Y′ (ERR-51).",
               "Fig 13.2 labels second-level branches with outcome (joint) probabilities, not conditional branch probabilities."],
           "typeCounts": {t: sum(1 for r in recs if r["type"] == t) for t in sorted({r["type"] for r in recs})},
           "figures": recs, "layouts": layouts}
    with open(os.path.join(SRC, "CLASS12_VISUAL_INVENTORY.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({k: doc[k] for k in ("required", "typeAndPurposeInspected", "labelsVerified", "layoutContentsVerified",
                                           "complete", "status", "figuresInTextNotInventoried", "layoutsReadButNotInventoried")}),
          [r["figure"] for r in recs if r["pdfPage"] is None], len(enrich))


if __name__ == "__main__":
    main()
