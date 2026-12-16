#!/usr/bin/env python3
"""v0.84.0-c12.10 — CBSE 041 Class XII topics ↔ verified NCERT hierarchy.

Each of the 13 CBSE topic scopes (as re-read from the archived bytes) is
broken into atomic items in CBSE's own words. Each item carries patterns for
how NCERT phrases it. Every occurrence is located in the chapter files and
assigned to its section through the BOUNDARY_VERIFIED line anchors in
CLASS12_SECTION_EXTENTS.json. The owner of an item is (1) the section whose
heading, or one of whose subsection headings, names it; otherwise (2) the
section of the FIRST occurrence inside the chapter with most occurrences,
ignoring introductions (x.1, which preview) and chapter end matter
(miscellaneous exercises and summaries, which revisit). A first-occurrence
rule was tried and rejected: incidental mentions ("magnitude" in 4.3,
"angle between two lines" in 6.4) won ownership.

Statuses are computed, never typed:
  item:   FOUND (owner section) | NOT_FOUND
  topic:  DIRECT_MATCH   all items owned inside one chapter, and that chapter's
                         non-introduction sections are all owners
          MULTI_SECTION  all items owned inside one chapter, but some of its
                         sections own none of this topic's items
          MULTI_CHAPTER  items owned across chapters
          PARTIAL_MATCH  some items NOT_FOUND
          CBSE_ONLY      no item found anywhere
  NCERT section never an owner of any CBSE item (introductions excepted)
          -> NCERT_ENRICHMENT candidate, listed for review.
The patterns are the only judgement here; they are listed in the output so
each can be checked.
Usage (from repo root): python3 -I tools/class12/buildCorrespondence.py
"""
import json
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verifyBoundaries import body_and_folio, pages_of  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
PDFS = os.path.join(SRC, "pdfs")
GEN = "tools/class12/buildCorrespondence.py (checkpoint 118, c12.10)"
FILES = {1: "lemh101.pdf", 2: "lemh102.pdf", 3: "lemh103.pdf", 4: "lemh104.pdf", 5: "lemh105.pdf",
         6: "lemh106.pdf", 7: "lemh201.pdf", 8: "lemh202.pdf", 9: "lemh203.pdf", 10: "lemh204.pdf",
         11: "lemh205.pdf", 12: "lemh206.pdf", 13: "lemh207.pdf"}

# (CBSE unit, topic no.) -> list of (CBSE item text, [NCERT regexes])
ITEMS = {
 ("I", 1): [("reflexive, symmetric, transitive relations", [r"reflexive", r"transitive"]),
            ("equivalence relations", [r"equivalence relation"]),
            ("one to one functions", [r"one-one|one to one|injective"]),
            ("onto functions", [r"\bonto\b|surjective"])],
 ("I", 2): [("definition, range, domain of inverse trigonometric functions", [r"domain .{0,60}range|range .{0,60}domain"]),
            ("principal value branch", [r"principal value branch"]),
            ("graphs of inverse trigonometric functions", [r"graph of (the )?(function )?y\s*=\s*sin\s*[–−-]\s*1|graphs? of (the )?inverse"])],
 ("II", 1): [("concept, notation, order of a matrix", [r"order of (a|the) matrix|matrix of order"]),
             ("equality of matrices", [r"equality of matrices|equal matrices|two matrices .{0,30}are said to be equal"]),
             ("types of matrices; zero and identity matrix", [r"identity matrix"]),
             ("transpose of a matrix", [r"transpose of (a|the) matrix"]),
             ("symmetric and skew symmetric matrices", [r"skew symmetric"]),
             ("addition of matrices", [r"addition of matrices"]),
             ("multiplication of a matrix by a scalar", [r"multiplication of a matrix by a scalar|scalar multiple"]),
             ("simple properties of addition and scalar multiplication", [r"properties of matrix addition", r"properties of scalar multiplication"]),
             ("multiplication of matrices", [r"multiplication of matrices"]),
             ("non-commutativity of multiplication", [r"(not|non)[ -]?commutative"]),
             ("non-zero matrices whose product is the zero matrix", [r"product of two non-?zero matrices|zero matrix as the product|AB\s*=\s*O"]),
             ("invertible matrices and uniqueness of inverse", [r"uniqueness of inverse|inverse of a square matrix, if it exists, is unique"])],
 ("II", 2): [("determinant of a square matrix (up to 3 x 3)", [r"determinant of a matrix of order (three|3)"]),
             ("minors and co-factors", [r"\bminor\b", r"cofactor|co-factor"]),
             ("area of a triangle", [r"area of (a|the) triangle"]),
             ("adjoint and inverse of a square matrix", [r"adjoint"]),
             ("consistency/inconsistency of a system of linear equations", [r"\binconsistent\b"]),
             ("solving linear equations using inverse of a matrix", [r"solution of (a )?system of linear equations using inverse"])],
 ("III", 1): [("continuity", [r"\bcontinuous at\b"]),
              ("differentiability", [r"differentiable at"]),
              ("chain rule / derivative of composite functions", [r"chain rule"]),
              ("derivatives of inverse trigonometric functions", [r"derivatives? of inverse trigonometric"]),
              ("derivative of implicit functions", [r"implicit function"]),
              ("concept of exponential and logarithmic functions", [r"exponential function"]),
              ("derivatives of logarithmic and exponential functions", [r"derivative of (e\s*x|log)"]),
              ("logarithmic differentiation", [r"logarithmic differentiation"]),
              ("derivative of functions in parametric form", [r"parametric form"]),
              ("second order derivatives", [r"second order derivative"])],
 ("III", 2): [("rate of change of quantities", [r"rate of change"]),
              ("increasing/decreasing functions", [r"increasing (function|on)", r"decreasing"]),
              ("maxima and minima", [r"local maxim"]),
              ("first derivative test (for local extrema)", [r"\(first derivative test\)"]),
              ("second derivative test", [r"second derivative test"])],
 ("III", 3): [("integration as inverse process of differentiation", [r"inverse process of differentiation"]),
              ("integration by substitution", [r"integration by substitution"]),
              ("integration by partial fractions", [r"partial fractions"]),
              ("integration by parts", [r"integration by parts"]),
              ("∫ eˣ[f(x)+f′(x)]dx (a case of integration by parts)", [r"integral of the type"]),
              ("integrals of the listed standard types (x²±a², a²−x², ax²+bx+c, px+q)", [r"ax\s*2\s*\+\s*bx\s*\+\s*c"]),
              ("integrals of √(a²±x²), √(x²−a²), √(ax²+bx+c)", [r"integrals? of some more types"]),
              ("definite integral: notation, limits, value F(b) − F(a) [presupposed by 'evaluation of definite integrals']", [r"lower limit of the integral"]),
              ("Fundamental Theorem of Calculus (without proof)", [r"fundamental theorem of (integral )?calculus"]),
              ("basic properties of definite integrals", [r"properties of definite integrals"]),
              ("evaluation of definite integrals", [r"evaluation of definite integral|evaluate the (following )?definite integral"])],
 ("III", 4): [("area under simple curves", [r"area under"]),
              ("area for lines, circles, parabolas, ellipses (standard form)", [r"ellipse", r"parabola"])],
 ("III", 5): [("definition of a differential equation", [r"differential equation"]),
              ("order and degree", [r"order of a differential equation", r"degree of a differential equation"]),
              ("general and particular solutions", [r"general solution", r"particular solution"]),
              ("separation of variables", [r"variables?\s+separable|separation of variables"]),
              ("homogeneous differential equations of first order and first degree", [r"homogeneous differential equation"]),
              ("linear differential equations dy/dx + py = q and dx/dy + px = q", [r"linear differential equation"])],
 ("IV", 1): [("vectors and scalars; magnitude and direction", [r"\bmagnitude\b"]),
             ("direction cosines and direction ratios of a vector", [r"direction cosines of (a|the) vector"]),
             ("types of vectors (equal, unit, zero, parallel, collinear)", [r"unit vector", r"collinear"]),
             ("position vector of a point; negative of a vector", [r"position vector"]),
             ("components of a vector", [r"components? of (a|the) vector|scalar components"]),
             ("addition of vectors", [r"addition of vectors|triangle law"]),
             ("multiplication of a vector by a scalar", [r"multiplication of a vector by a scalar"]),
             ("section formula (position vector dividing a segment in a ratio)", [r"section formula|divid\w* .{0,40}in the ratio"]),
             ("scalar (dot) product: definition, geometry, properties, application", [r"scalar \(or dot\) product|dot product"]),
             ("vector (cross) product", [r"vector \(or cross\) product|cross product"])],
 ("IV", 2): [("direction cosines and direction ratios of a line joining two points", [r"direction ratios of the line (segment )?joining"]),
             ("Cartesian and vector equation of a line", [r"vector (and cartesian )?equation of (a|the) line|cartesian equation"]),
             ("skew lines", [r"skew lines"]),
             ("shortest distance between two lines", [r"shortest distance"]),
             ("angle between two lines", [r"angle between (the )?two lines"])],
 ("V", 1): [("constraints, objective function, optimisation terminology", [r"objective function"]),
            ("graphical method of solution in two variables", [r"graphical method"]),
            ("feasible and infeasible regions (bounded or unbounded)", [r"feasible region"], ),
            ("feasible and infeasible solutions; optimal feasible solution", [r"optimal (feasible )?solution"])],
 ("VI", 1): [("conditional probability", [r"conditional probability"]),
             ("multiplication theorem on probability", [r"multiplication theorem"]),
             ("independent events", [r"independent events"]),
             ("total probability", [r"total probability"]),
             ("Bayes' theorem", [r"bayes"])],
}


def main():
    ext = json.load(open(os.path.join(SRC, "CLASS12_SECTION_EXTENTS.json")))
    reread = json.load(open(os.path.join(SRC, "CLASS12_CBSE_REREAD.json")))
    secs = ext["sections"]
    # line stream per chapter
    stream = []  # (chapter, pdfPage, bodyLine, text)
    for ch, f in FILES.items():
        for i, pg in enumerate(pages_of(os.path.join(PDFS, f)), start=1):
            _, _, body = body_and_folio(pg)
            for li, line in enumerate(body):
                stream.append((ch, i, li, line))

    def owner(ch, p, li):
        best = None
        for s in secs:
            if s["chapter"] != ch:
                continue
            a, b = s["start"], s["end"]
            if (a["pdfPage"], a["bodyLine"]) <= (p, li) <= (b["pdfPage"], b["bodyLine"]):
                best = s["printed"]
        return best or f"{ch}.END_MATTER"

    headings = [(s["printed"], s["title"]) for s in secs] + [(s["parent"], s["title"]) for s in ext["subsections"]]

    def choose_owner(pats, hits_all):
        # 1. a heading that names the item owns it
        for pat in pats:
            rx = re.compile(pat, re.I)
            hs = [sec for sec, title in headings if rx.search(title)]
            if hs:
                return sorted(hs, key=lambda x: [int(v) for v in x.split(".")])[0], "HEADING"
        # 2. concentration: the chapter with most hits, then its section with
        #    most hits, ignoring introductions (x.1) and chapter end matter
        cnt = {}
        for hs in hits_all:
            for h in hs:
                o = owner(*h)
                if o.endswith(".1") or "END_MATTER" in o:
                    continue
                cnt[o] = cnt.get(o, 0) + 1
        if not cnt:
            first = min(h for hs in hits_all for h in hs)
            return owner(*first), "ONLY_IN_INTRODUCTION_OR_END_MATTER"
        by_ch = {}
        for o, n in cnt.items():
            by_ch[int(o.split(".")[0])] = by_ch.get(int(o.split(".")[0]), 0) + n
        main_ch = max(by_ch, key=lambda c: (by_ch[c], -c))
        firsts = [h for hs in hits_all for h in hs
                  if h[0] == main_ch and not owner(*h).endswith(".1") and "END_MATTER" not in owner(*h)]
        return owner(*min(firsts)), "FIRST_IN_MAIN_CHAPTER"

    topics = {(t["unit"], t["n"]): t for t in reread["topics"]}
    out_topics, owned = [], {}
    for key, items in ITEMS.items():
        t = topics[key]
        rows = []
        for text, pats in items:
            hits_all = []
            for pat in pats:
                rx = re.compile(pat, re.I)
                hits = [(ch, p, li) for ch, p, li, line in stream if rx.search(line)]
                hits_all.append(hits)
            if all(hits_all):
                own, basis = choose_owner(pats, hits_all)
                uses = sorted({owner(*h) for hs in hits_all for h in hs})
                rows.append({"cbseItem": text, "patterns": pats, "status": "FOUND", "ownerSection": own,
                             "ownershipBasis": basis,
                             "alsoMentionedIn": [u for u in uses if u != own]})
                owned.setdefault(own, []).append(f"{key[0]}.{key[1]}")
            else:
                rows.append({"cbseItem": text, "patterns": pats, "status": "NOT_FOUND",
                             "patternsWithoutHits": [p for p, h in zip(pats, hits_all) if not h]})
        found = [r for r in rows if r["status"] == "FOUND"]
        chapters = sorted({int(r["ownerSection"].split(".")[0]) for r in found})
        owners = sorted({r["ownerSection"] for r in found}, key=lambda s: [int(x) if x.isdigit() else 99 for x in s.split(".")])
        if not found:
            status = "CBSE_ONLY"
        elif len(found) < len(rows):
            status = "PARTIAL_MATCH"
        elif len(chapters) > 1:
            status = "MULTI_CHAPTER"
        else:
            ch_secs = [s["printed"] for s in secs if s["chapter"] == chapters[0] and not s["printed"].endswith(".1")]
            status = "DIRECT_MATCH" if set(ch_secs) <= set(owners) else "MULTI_SECTION"
        out_topics.append({"cbseUnit": key[0], "cbseTopicNo": key[1], "cbseTopic": t["title"],
                           "status": status, "ncertChapters": chapters, "ownerSections": owners,
                           "sourceKind": "CBSE_ONLY" if status == "CBSE_ONLY" else "NCERT",
                           "ncertOwner": None if status == "CBSE_ONLY" else owners,
                           "items": rows})
    # NCERT sections owning no CBSE item
    unowned = []
    for s in secs:
        if s["printed"] in owned:
            continue
        unowned.append({"section": s["printed"], "title": s["title"],
                        "kind": "INTRODUCTION" if s["printed"].endswith(".1") else "NCERT_ENRICHMENT_CANDIDATE"})
    # subsections: owned if an item's owner-chain hits it (heading rule) or any
    # FOUND item has an occurrence inside it
    subs = ext["subsections"]
    def in_range(rec, ch, p, li):
        a_, b_ = rec["start"], rec["end"]
        return rec["chapter"] == ch and (a_["pdfPage"], a_["bodyLine"]) <= (p, li) <= (b_["pdfPage"], b_["bodyLine"])
    sub_rows = []
    for sub in subs:
        topics_here = sorted({f"{t['cbseUnit']}.{t['cbseTopicNo']}" for t in out_topics for r in t["items"]
                              if r["status"] == "FOUND" and any(
                                  in_range(sub, ch, p, li) for pat in r["patterns"]
                                  for ch, p, li, line in stream if re.search(pat, line, re.I))})
        sub_rows.append({"subsection": sub["printed"], "title": sub["title"], "parent": sub["parent"],
                         "cbseTopicsMentioned": topics_here})
    doc = {
        "generatedBy": GEN,
        "invariant": "13 CBSE topics are not assumed to be 13 NCERT chapters; every status below is computed from where the topic's items are found in the NCERT text.",
        "cbseSource": reread["source"],
        "topics": out_topics,
        "statusCounts": {s: sum(1 for t in out_topics if t["status"] == s) for s in
                         ["DIRECT_MATCH", "PARTIAL_MATCH", "MULTI_SECTION", "MULTI_CHAPTER", "SCOPE_FRAGMENT",
                          "CBSE_ONLY", "NCERT_ENRICHMENT", "UNRESOLVED"]},
        "ncertSectionsOwningNoCbseItem": unowned,
        "subsections": sub_rows,
        "itemsFound": sum(1 for t in out_topics for r in t["items"] if r["status"] == "FOUND"),
        "itemsTotal": sum(len(t["items"]) for t in out_topics),
    }
    # Every section and subsection gets one disposition. Computed where an
    # item owns or is found in it; the rest are judged here, each with its
    # reason, and nothing is left without one.
    JUDGED = {
        # c12.11 (checkpoint 119): §1.4 was NCERT_ENRICHMENT at c12.10 by
        # title absence. Body inspection showed both definitions are
        # prerequisites of CBSE-required content — see
        # CLASS12_NCERT_ONLY_DISPOSITIONS.json. Not CBSE-owned, but required.
        "1.4": ("NCERT_ONLY_REQUIRED_PREREQUISITE", "Composition (Definition 8) and invertible functions (Definition 9). CBSE I.1 stops at 'One to one and onto functions', but §5.2 Theorem 2 and the chain rule use f∘g, and §2.2 builds inverse trig functions on Definition 9. Fragment dispositions: CLASS12_NCERT_ONLY_DISPOSITIONS.json."),
        "2.3": ("NCERT_ENRICHMENT", "Properties of inverse trigonometric functions (Examples 3-5, Exercise 2.2: simplest-form problems). CBSE I.2 lists only definition, range, domain, principal value branch and graphs; the one core identity it recalls is introduced in §2.2. Practice dependency (Exercise 5.3 Q9-15) recorded in CLASS12_NCERT_ONLY_DISPOSITIONS.json."),
        # c12.11 (checkpoint 119): the four supporting subsections were read
        # in full (CLASS12_SUBSECTION_INTENTS.json). 7.2.1 is reclassified:
        # its Property (I) IS the CBSE phrase 'integration as inverse process
        # of differentiation'. The other three remain supporting, re-verified.
        "3.5.1": ("IN_SCOPE_SUPPORTING", "Verified c12.11: properties (A′)′ = A and (A + B)′ = A′ + B′ are cited line-by-line in the 3.6 proof that every square matrix is a sum of symmetric and skew-symmetric parts (3.6 p31:10-11)."),
        "7.2.1": ("CBSE_OWNED", "Reclassified c12.11 from IN_SCOPE_SUPPORTING after reading: Property (I) states that differentiation and integration are inverse processes (7.2.1 p5:14) — CBSE III.3 'Integration as inverse process of differentiation'."),
        "7.3.2": ("IN_SCOPE_SUPPORTING", "Verified c12.11: integrals of cos²x, sin2x cos3x, sin³x via identities (Example 7). CBSE III.3 names 'a variety of functions' without listing identities — supporting under that interpretation, recorded as such."),
        "7.8.1": ("IN_SCOPE_SUPPORTING", "Verified c12.11: Theorem 1 of 7.8.2 is stated about the area function A(x) defined here (Fig 7.1); CBSE asks for the Fundamental Theorem without proof, which cannot be stated without A(x)."),
    }
    ip = os.path.join(SRC, "CLASS12_INTRODUCTION_DISPOSITIONS.json")
    INTRO_DISP = {x["section"]: x["disposition"] for x in json.load(open(ip))["introductions"]} if os.path.exists(ip) else {}
    disp = []
    for s_ in secs:
        k = s_["printed"]
        if k in owned:
            disp.append({"id": k, "level": "section", "title": s_["title"], "disposition": "CBSE_OWNED",
                         "cbseTopics": sorted(set(owned[k])), "basis": "computed"})
        elif k in JUDGED:
            disp.append({"id": k, "level": "section", "title": s_["title"], "disposition": JUDGED[k][0],
                         "cbseTopics": [], "basis": JUDGED[k][1]})
        elif k.endswith(".1"):
            intro = INTRO_DISP.get(k, "UNINSPECTED")
            disp.append({"id": k, "level": "section", "title": s_["title"], "disposition": "INTRODUCTION",
                         "introductionDisposition": intro, "cbseTopics": [],
                         "basis": "chapter introduction, read in full (CLASS12_INTRODUCTION_DISPOSITIONS.json); owns no CBSE item by the ownership rule, which skips introductions"})
        else:
            disp.append({"id": k, "level": "section", "title": s_["title"], "disposition": "UNRESOLVED",
                         "cbseTopics": [], "basis": "no item and no judgement"})
    parent_disp = {d["id"]: d["disposition"] for d in disp}
    for r in sub_rows:
        k = r["subsection"]
        if k in JUDGED:
            d_, why = JUDGED[k]
        elif r["cbseTopicsMentioned"]:
            d_, why = "CBSE_OWNED", "computed: a CBSE item occurs inside it"
        elif parent_disp.get(r["parent"]) in ("NCERT_ENRICHMENT",):
            d_, why = "NCERT_ENRICHMENT", "inherits its parent section's disposition"
        else:
            d_, why = "UNRESOLVED", "no item and no judgement"
        disp.append({"id": k, "level": "subsection", "title": r["title"], "disposition": d_,
                     "cbseTopics": r["cbseTopicsMentioned"], "basis": why})
    doc["ncertDispositions"] = disp
    doc["dispositionCounts"] = {lv: {x: sum(1 for d in disp if d["level"] == lv and d["disposition"] == x)
                                     for x in sorted({d["disposition"] for d in disp if d["level"] == lv})}
                             for lv in ("section", "subsection")}
    doc["unresolved"] = [d["id"] for d in disp if d["disposition"] == "UNRESOLVED"]
    doc["cbseOnlyTopics"] = [f"{t['cbseUnit']}.{t['cbseTopicNo']}" for t in out_topics if t["status"] == "CBSE_ONLY"]
    with open(os.path.join(SRC, "CLASS12_CBSE_NCERT_CORRESPONDENCE.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print("dispositions:", doc["dispositionCounts"], "unresolved:", doc["unresolved"])
    for t in out_topics:
        print(t["cbseUnit"], t["cbseTopicNo"], t["cbseTopic"][:28].ljust(28), t["status"].ljust(14), t["ownerSections"])
        for r in t["items"]:
            if r["status"] != "FOUND":
                print("     NOT FOUND:", r["cbseItem"], r["patternsWithoutHits"])
    print("unowned:", [(u["section"], u["kind"][:5]) for u in unowned])
    print("items", doc["itemsFound"], "/", doc["itemsTotal"])
    print("subsections mentioning no CBSE item:", [r["subsection"] for r in sub_rows if not r["cbseTopicsMentioned"]])


if __name__ == "__main__":
    main()
