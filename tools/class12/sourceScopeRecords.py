#!/usr/bin/env python3
"""v0.84.0-c12.11 — inspected dispositions for source scope outside the
section-to-CBSE mapping: chapter introductions, NCERT-only content and its
prerequisite fragments, Miscellaneous Examples, Miscellaneous Exercises,
the Supplementary Material, all other unnumbered material, and source errata.

Every evidence citation is "segment pPAGE:LINE" + verbatim quote and is
machine-checked against the extracted bodies (same rule as the atomic audit).
Visual checks are recorded where the text layer was not trusted.

Writes (class12-source/):
  CLASS12_INTRODUCTION_DISPOSITIONS.json   CLASS12_NCERT_ONLY_DISPOSITIONS.json
  CLASS12_MISC_EXERCISE_DISPOSITIONS.json  CLASS12_SUPPLEMENTARY_MATERIAL.json
  CLASS12_UNNUMBERED_SOURCE_ACCOUNTING.json CLASS12_SOURCE_ERRATA.json
Usage (from repo root): python3 -I tools/class12/sourceScopeRecords.py
"""
import json
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from atomicAuditVerdicts import check  # noqa: E402
import readingsLib as RL  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
INS = os.path.join(SRC, "inspection")
GEN = "tools/class12/sourceScopeRecords.py (checkpoint 119, c12.11; errata ledger c121)"
FAILED = []


def ev(at, quote):
    ok = check(at, quote)
    if not ok:
        FAILED.append({"at": at, "quote": quote})
    return {"at": at, "quote": quote, "verified": ok}


INTROS = {
 "1.1": ("INSTRUCTIONAL_DEFINITION", ev("1.1 p1:24", "we define mathematically a relation R from A to B as an arbitrary subset"), "Defines a relation as a subset of A × B and the notation a R b; §1.2 builds on it.", ["STALE_PREVIEW: promises 'binary operations', absent from the 2026-27 chapter"]),
 "2.1": ("PREREQUISITE_RECALL", ev("2.1 p1:6", "In Chapter 1, we have studied that the inverse of a function"), "Recalls that f⁻¹ exists iff f is one-one and onto, and that trig functions need restricted domains — the premise of §2.2.", ["STALE_PREVIEW: 'some elementary properties will also be discussed' refers to §2.3, which is NCERT-only"]),
 "3.1": ("MOTIVATIONAL_FRAMING", ev("3.1 p1:2", "The knowledge of matrices is necessary in various branches of mathematics"), "Applications of matrices; no definition or procedure.", []),
 "4.1": ("INSTRUCTIONAL_DEFINITION", ev("4.1 p1:20", "which determines uniqueness of solution is associated with the matrix A"), "Introduces det A as the number a1b2 − a2b1 that decides uniqueness of a 2 × 2 system; states the order-3, real-entries scope.", ["STALE_PREVIEW: 'we will study various properties of determinants' — no such section in the 2026-27 chapter"]),
 "5.1": ("PREREQUISITE_RECALL", ev("5.1 p1:6", "This chapter is essentially a continuation of our study of"), "Places the chapter after Class XI differentiation of polynomial and trigonometric functions.", []),
 "6.1": ("MOTIVATIONAL_FRAMING", ev("6.1 p1:10", "how the derivative can be used (i) to determine rate of change of quantities"), "Lists applications.", ["STALE_PREVIEW: promises 'equations of tangent and normal' and 'approximate value of certain quantities', absent from the 2026-27 chapter"]),
 "7.1": ("INSTRUCTIONAL_DEFINITION", ev("7.1 p1:17", "function as a derivative are called anti derivatives (or"), "Defines antiderivative/primitive, indefinite integral and integration, and frames the two problems (antiderivative, area).", []),
 "8.1": ("MOTIVATIONAL_FRAMING", ev("8.1 p1:19", "area between lines and arcs of circles, parabolas and"), "States the chapter's curve scope (standard forms only).", ["STALE_PREVIEW: says the previous chapter computed area 'while calculating definite integral as the limit of a sum' — §7.7 only mentions limit of a sum", "PROMISE_NOT_TAUGHT: parabolas are promised but no worked parabola example exists (see atomic audit III.4#02.b)"]),
 "9.1": ("INSTRUCTIONAL_DEFINITION", ev("9.1 p1:16", "An equation of the form (1) is known as a differential"), "Informal definition of a differential equation as dy/dx = g(x).", ["STALE_PREVIEW: promises 'formation of differential equations' and applications, absent from the 2026-27 chapter"]),
 "10.1": ("INSTRUCTIONAL_DEFINITION", ev("10.1 p1:12", "is a real number. Such quantities are called scalars"), "Defines scalar and vector quantities — the only place NCERT does (atomic audit IV.1#01.a).", []),
 "11.1": ("PREREQUISITE_RECALL", ev("11.1 p1:5", "dimensions, and the introduction to three dimensional"), "Recalls Class XI 3-D coordinates and Chapter 10 vectors.", ["STALE_PREVIEW: promises planes, angle between planes / line and plane, distance of a point from a plane — the 2026-27 chapter covers lines only"]),
 "12.1": ("MOTIVATING_PROBLEM", ev("12.1 p1:12", "A furniture dealer deals in only two items–tables and"), "Poses the furniture-dealer problem that §12.2 formalises; names optimisation problems.", []),
 "13.1": ("PREREQUISITE_RECALL", ev("13.1 p1:5", "In earlier Classes, we have studied the probability as a"), "Recalls axiomatic and classical probability and the addition rule.", ["STALE_PREVIEW: promises random variables, probability distributions, mean/variance and the Binomial distribution — absent from the 2026-27 chapter"]),
}

NCERT_ONLY = {
 "1.4": {
  "title": "Composition of Functions and Invertible Function",
  "previousDisposition": "NCERT_ENRICHMENT (c12.10 correspondence, by CBSE-title absence)",
  "fragments": [
   {"id": "1.4/F1", "scope": "Definition 8 (composition gof) with Examples 15–16 (gof ≠ fog)",
    "evidence": ev("1.4 p12:1", "Definition 8 Let f : A → B and g : B → C be two functions. Then the composition of"),
    "instructionalStatus": "REQUIRED_PREREQUISITE", "assessmentStatus": "NOT_SUMMATIVE_SCOPE",
    "requiredBy": [ev("5.2 p12:15", "Theorem 2 Suppose f and g are real valued functions such that (f o g) is defined at c"),
                   ev("5.END_MATTER p43:12", "Chain rule is rule to differentiate composites of functions. If f = v o u, t = u (x)")],
    "why": "The CBSE-required continuity of composites (§5.2 Theorem 2) and chain rule (§5.3, CBSE III.1 'derivative of composite functions') are stated in f∘g notation."},
   {"id": "1.4/F2", "scope": "Definition 9 (invertible function; invertible ⇔ one-one and onto) with Example 17",
    "evidence": ev("1.4 p12:15", "Definition 9 A function f : X → Y is defined to be invertible, if there exists a function"),
    "instructionalStatus": "REQUIRED_PREREQUISITE", "assessmentStatus": "NOT_SUMMATIVE_SCOPE",
    "requiredBy": [ev("2.2 p2:0", "We have also learnt in Chapter 1 that if f : X→Y such that f (x) = y is one-one and"),
                   ev("2.2 p2:38", "We know from Chapter 1, that if y = f (x) is an invertible function, then x = f –1 (y)")],
    "why": "CBSE I.2 defines inverse trigonometric functions; §2.2 builds them on the inverse-function concept of Definition 9."}],
  "segmentsInsideExtent": [{"id": "1.MISC_EXAMPLES", "note": "Examples 18–26 sit inside §1.4's verified extent but are chapter-level; see Miscellaneous Examples"}],
  "exercises": "none — the 2026-27 §1.4 has no exercise set",
  "finding": "NOT optional enrichment. Both definitions are prerequisites of CBSE-required content. The section is outside CBSE summative scope but inside required instructional scope as REQUIRED_PREREQUISITE (Class 11 governance definitions)."},
 "2.3": {
  "title": "Properties of Inverse Trigonometric Functions",
  "previousDisposition": "NCERT_ENRICHMENT (c12.10 correspondence)",
  "fragments": [
   {"id": "2.3/F1", "scope": "recall of sin(sin⁻¹x) = x and sin⁻¹(sin x) = x on the principal ranges",
    "evidence": ev("2.3 p10:27", "Let us recall that if y = sin–1x, then x = sin y and if x = sin y, then y = sin–1x"),
    "instructionalStatus": "REQUIRED_CORE_RECALL", "assessmentStatus": "SUMMATIVE_VIA_I.2",
    "requiredBy": [ev("2.2 p2:34", "if – 1 ≤ x ≤ 1 and sin–1 (sin x) = x if")],
    "why": "The identity itself is introduced in §2.2 (CBSE I.2); §2.3 only recalls it, so nothing core first appears here."},
   {"id": "2.3/F2", "scope": "properties and 'simplest form' technique, Examples 3–5, Exercise 2.2",
    "evidence": ev("2.3 p10:20", "In this section, we shall prove some important properties of inverse trigonometric"),
    "instructionalStatus": "OPTIONAL_ENRICHMENT", "assessmentStatus": "NOT_SUMMATIVE_SCOPE",
    "practiceDependency": [ev("5.3 p22:7", "9. y = sin–1")],
    "why": "CBSE I.2 lists definition, range, domain, principal branch and graphs only. Exercise 5.3 Q9–15 (and Miscellaneous Exercise 5 Q13, Miscellaneous Exercise 2) are designed for this simplification but are solvable by the chain rule alone, so the dependency is one of convenience, not of logical necessity."}],
  "segmentsInsideExtent": [{"id": "2.MISC_EXAMPLES", "note": "Example 6 (principal value of sin⁻¹(sin 3π/5)) is core I.2 reasoning, inside §2.3's extent"}],
  "finding": "MIXED. The numbered body beyond the recall is OPTIONAL_ENRICHMENT with a recorded practice dependency; the chapter's Miscellaneous Examples inside the same extent are core."},
}

MISC_EX = {
 1: ("SYNTHESIS", ["I.1"], "Relations and functions across §1.2–1.3: injectivity, onto-counting, equivalence-relation counting.", ev("1.END_MATTER p15:21", "Show that the function f : R → R given by f (x) = x3 is injective"), None),
 2: ("MIXED_CORE_AND_ENRICHMENT_PRACTICE", ["I.2"], "Q1–2 are principal-value items (core I.2); most remaining items prove identities that need §2.3 properties (enrichment).", ev("2.END_MATTER p14:35", "2tan–1 (cos x) = tan–1 (2 cosec x)"), "depends on §2.3/F2 (OPTIONAL_ENRICHMENT)"),
 3: ("SYNTHESIS", ["II.1"], "Symmetric/skew-symmetric proofs (Q1–2, Q10), matrix equations, an application (Q7).", ev("3.END_MATTER p39:4", "If A and B are symmetric matrices, prove that AB – BA is a skew symmetric"), None),
 4: ("PRACTICE", ["II.2", "II.1"], "Determinant evaluation, (AB)⁻¹ from given inverses, solving a system, inverse of a diagonal matrix.", ev("4.END_MATTER p25:1", "Solve the system of equations"), None),
 5: ("SYNTHESIS_WITH_NEW_REASONING", ["III.1"], "Differentiation across all techniques; Q18 (f″ of |x|³), Q19 (derive the derivative of cos from sin(A+B)) and Q20 (continuous but non-differentiable existence) ask for reasoning beyond the worked examples.", ev("5.END_MATTER p42:31", "Does there exist a function which is continuous everywhere but not differentiable"), "Q13 needs an inverse-trig property (§2.3/F2)"),
 6: ("SYNTHESIS", ["III.2"], "Optimisation and monotonicity word problems; Q13 is a statement about f′ > 0.", ev("6.END_MATTER p38:11", "A window is in the form of a rectangle surmounted by a semicircular opening"), None),
 7: ("PRACTICE", ["III.3"], "Integrals of all taught types and definite-integral properties; Q31 splits |x−1|+|x−2|+|x−3| by property P2.", ev("7.END_MATTER p62:32", "[| x −1| + | x − 2 | + | x − 3 |] dx"), None),
 8: ("PRACTICE", ["III.4"], "Area under y = x², x⁴, sin x, x³, x|x|; includes one of the two parabola items and signed-area reasoning.", ev("8.END_MATTER p7:5", "Find the area bounded by the curve y = sin x between x = 0 and x = 2π"), None),
 9: ("SYNTHESIS", ["III.5"], "Order/degree, verifying solutions, curves from a DE with a point condition, all three solution methods incl. dx/dy form.", ev("9.END_MATTER p34:40", "For each of the differential equations given below, indicate its order and degree"), None),
 10: ("PRACTICE", ["IV.1"], "Unit vectors, components, section formula, dot and cross products; Q18 evaluates î·(ĵ×k̂)+… from definitions only.", ev("10.END_MATTER p35:14", "Show that the points A (1, – 2, – 8), B (5, 0, – 2) and C (11, 3, 7) are collinear, an"), None),
 11: ("PRACTICE", ["IV.2"], "Angle between lines, line equations, perpendicularity, shortest distance.", ev("11.END_MATTER p14:42", "Find the equation of a line parallel to x-axis and passing through the origin"), None),
 13: ("SYNTHESIS_CROSS_CHAPTER", ["VI.1", "II.2"], "Conditional probability, total probability and Bayes; Q8 asks the probability that a random 0/1 second-order determinant is positive (combines Chapter 4 and Chapter 13).", ev("13.END_MATTER p31:16", "If each element of a second order determinant is either zero or one, what is the"), None),
}


READING_ERRATA_KIND = {**{k: "PRINTED_MATHEMATICAL_ERROR" for k in (
    "ERR-10", "ERR-11", "ERR-14", "ERR-16", "ERR-17", "ERR-21", "ERR-23", "ERR-25", "ERR-27", "ERR-29", "ERR-31", "ERR-32",
    "ERR-33", "ERR-36", "ERR-37", "ERR-39", "ERR-42", "ERR-43", "ERR-44", "ERR-47", "ERR-49", "ERR-52", "ERR-53")},
    **{k: "PRINTED_NOTATION_ERROR" for k in ("ERR-22", "ERR-24", "ERR-30", "ERR-34", "ERR-35", "ERR-38", "ERR-40", "ERR-45", "ERR-48", "ERR-50")},
    **{k: "PRINTED_FIGURE_ERROR" for k in ("ERR-19", "ERR-20", "ERR-51")},
    **{k: "REFERENCE_MISMATCH" for k in ("ERR-12", "ERR-13", "ERR-15", "ERR-18", "ERR-26", "ERR-28", "ERR-41", "ERR-46", "ERR-55")},
    "ERR-54": "TEACHING_GAP"}
READING_ERRATA_AUTHORING = {
    "PRINTED_MATHEMATICAL_ERROR": "author from the corrected mathematics; never copy the printed form; if the item is used in practice, rewrite it",
    "PRINTED_NOTATION_ERROR": "use the intended notation; the semantic model must not ingest the printed glyph",
    "PRINTED_FIGURE_ERROR": "redraw with correct labels/points; do not reuse the printed figure as-is",
    "REFERENCE_MISMATCH": "cite the correct target; do not reproduce the stale reference",
    "TEACHING_GAP": "the source does not teach what the item needs; exclude the item or teach the prerequisite explicitly"}


LEDGER_AUTHORING = {
    "SOURCE_ENCODING_DEFECT": "author from the corrected mathematics; never reuse the digital rendering; do not call it a printed error",
    "UNRESOLVED_AMBIGUITY": "do not resolve silently; author without the ambiguous element or record the authored choice as Pragati's",
    "EXTRACTION_DEFECT": "author from the rendered page, never from the text layer",
    "PROPOSED_PEDAGOGICAL_IMPROVEMENT": "optional; never presented as a source correction"}
REQUIRED_LEDGER_FIELDS = ("id", "where", "printed", "evidence", "verificationBasis", "classification", "authoringConsequence",
                          "confidence", "unresolved", "sourceStatus", "correctionAuthority")


def apply_ledger(errata, ledger):
    """c121: merge the authored verification ledger into every entry and generate totals from the entries."""
    comps = json.load(open(os.path.join(INS, "CLASS12_ERRATA_COMPUTATIONS.json"), encoding="utf-8"))
    cmap = {c["errId"]: c for c in comps["checks"]}
    ids = [e["id"] for e in errata["entries"]]
    if sorted(ids) != sorted(ledger["entries"]) or len(set(ids)) != len(ids):
        sys.exit("errata ledger does not cover exactly the register's entries: %s" %
                 sorted(set(ids) ^ set(ledger["entries"])))
    vocab = ledger["classificationVocabulary"]
    for e in errata["entries"]:
        L = ledger["entries"][e["id"]]
        cls = L["classification"]
        if cls not in vocab or cls not in errata["kinds"]:
            sys.exit("unknown classification %s for %s" % (cls, e["id"]))
        e["kind"] = cls
        e["classification"] = cls
        e["category"] = errata["categories"][cls]
        if "printedContent" in L:  # ERR-10+: printed content kept separate from the corrected interpretation
            e["printed"] = L["printedContent"]
            e["correct"] = L["correctedReading"]
        if "printed" not in e or "correct" not in e:
            sys.exit("printed/corrected pair missing on %s" % e["id"])
        e["sourceStatus"] = L["sourceStatus"]
        e["verificationBasis"] = L["verificationBasis"]
        e["reverifiedC121"] = L["reverifiedC121"]
        e["confidence"] = L["confidence"]
        e["unresolved"] = L["unresolved"]
        if L["computation"]:
            c = cmap.get(L["computation"])
            if not c or not c["allComputationsHold"]:
                sys.exit("computation %s missing or failing for %s" % (L["computation"], e["id"]))
            e["computation"] = {"ref": "inspection/CLASS12_ERRATA_COMPUTATIONS.json#" + c["errId"],
                                "correctedReading": c["correctedReading"], "verdict": c["verdict"]}
        else:
            e["computation"] = None
        e["correctionAuthority"] = ("NOT_A_CORRECTION" if cls in ("TEACHING_GAP", "EXTRACTION_DEFECT") else
                                    "PRAGATI_PROPOSED (not an official NCERT erratum; no NCERT intent claimed)")
        e["authoringConsequence"] = L["authoringConsequence"] or LEDGER_AUTHORING.get(cls) or e.get("authoring")
        e["authoring"] = e["authoringConsequence"]
        for f in REQUIRED_LEDGER_FIELDS:
            if f not in e:
                sys.exit("ledger field %s missing on %s" % (f, e["id"]))
    from collections import Counter
    ents = errata["entries"]
    errata["totals"] = {
        "entries": len(ents),
        "byClassification": dict(sorted(Counter(e["classification"] for e in ents).items())),
        "bySourceStatus": dict(sorted(Counter(e["sourceStatus"] for e in ents).items())),
        "byConfidence": dict(sorted(Counter(e["confidence"] for e in ents).items())),
        "withUnresolvedElement": sum(1 for e in ents if e["unresolved"]),
        "reverifiedC121": sum(1 for e in ents if e["reverifiedC121"]),
        "computationallyVerified": sum(1 for e in ents if e["computation"]),
        "confirmedPrintedErrors": sum(1 for e in ents if e["classification"].startswith("PRINTED_")),
        "generatedFrom": "the entries themselves (no authored totals)"}
    errata["classificationVocabulary"] = vocab
    errata["sourceStatusVocabulary"] = ledger["sourceStatusVocabulary"]
    errata["ledgerRule"] = ledger["rule"]
    errata["notAllMathematicalErrors"] = ("the register mixes printed errors, encoding defects, reference mismatches, extraction "
                                          "artifacts, teaching gaps and ambiguities; only the PRINTED_* classes are confirmed printed errors")
    return errata


def main():
    ext = json.load(open(os.path.join(SRC, "CLASS12_SECTION_EXTENTS.json")))
    misc = json.load(open(os.path.join(SRC, "CLASS12_MISC_EXERCISE_SCOPES.json")))
    bodies = json.load(open(os.path.join(INS, "CLASS12_SECTION_BODIES.json")))
    intro = {"generatedBy": GEN, "count": len(INTROS),
             "rule": "An introduction is not assumed non-instructional: each was read in full and classified.",
             "introductions": [{"section": k, "disposition": v[0], "evidence": v[1], "content": v[2], "sourceIssues": v[3]}
                               for k, v in INTROS.items()]}
    intro["dispositionCounts"] = {d: sum(1 for x in intro["introductions"] if x["disposition"] == d)
                                  for d in sorted({v[0] for v in INTROS.values()})}
    nco = {"generatedBy": GEN,
           "governance": {"REQUIRED_CORE": "official required instructional scope",
                          "REQUIRED_PREREQUISITE": "required because downstream required content depends on it",
                          "OPTIONAL_ENRICHMENT": "outside required scope and not required downstream",
                          "assessmentIndependence": "assessment status is recorded separately and never derived from instructional status"},
           "sections": NCERT_ONLY}
    # Miscellaneous Examples segments (unnumbered, inside final section extents)
    me_segments = []
    for s in bodies["segments"]:
        if s["level"] != "section":
            continue
        body = open(os.path.join(SRC, s["bodyFile"])).read().splitlines()
        for raw in body:
            m = re.match(r"\[p(\d+):(\d+)\]\s*Miscellaneous Examples\s*$", raw)
            if m:
                me_segments.append({"id": f"{s['chapter']}.MISC_EXAMPLES", "chapter": s["chapter"],
                                    "insideSectionExtent": s["id"], "startsAt": f"p{m.group(1)}:{m.group(2)}",
                                    "endsAt": f"p{s['end']['pdfPage']}:{s['end']['bodyLine']}"})
    for seg in me_segments:
        seg["disposition"] = "CHAPTER_SYNTHESIS_EXAMPLES"
        seg["note"] = "worked examples drawing on the whole chapter; excluded from the host section's intent"
    me_by_ch = {m["chapter"]: m for m in me_segments}
    mx = []
    for c in misc["chapters"]:
        ch = c["chapter"]
        if not c["miscellaneousExercise"]:
            mx.append({"chapter": ch, "exists": False, "disposition": None,
                       "note": "Chapter 12 has no Miscellaneous Exercise — none is invented"})
            continue
        d, topics, content, e, dep = MISC_EX[ch]
        em = c["chapterEndMatter"]
        mx.append({"chapter": ch, "exists": True, "segmentId": f"{ch}.MISC_EXERCISE",
                   "sourceExtent": {"file": c["file"], "startPdfPage": em["startPdfPage"]},
                   "cbseTopics": topics, "disposition": d, "constituentsAndDemand": content,
                   "evidence": e, "dependsOnEnrichment": dep, "createsUnit": False})
    supp = {"generatedBy": GEN, "segmentId": "SUPPLEMENTARY_MATERIAL", "file": "lemh1an.pdf", "pdfPage": 16, "printedFolio": 223,
            "distinctIdentity": "an instructional segment, not Answers content, although it is printed inside the Answers file",
            "content": ["Proof from first principles that d/dx(eˣ) = eˣ, using lim(h→0)(eʰ − 1)/h = 1",
                        "Proof from first principles that d/dx(logₑx) = 1/x, using lim(h→0) log(1 + h)/h = 1"],
            "contentEvidence": "rendered and read at checkpoint 117 (back-matter inspection); text-layer heading 'SUPPLEMENTARY MATERIAL' on lemh1an.pdf p16",
            "relationshipTo5_4": ev("5.4 p26:17", "in the following theorem whose proof we skip"),
            "footnote": ev("5.4 p26:36", "Please see supplementary material on Page 222"),
            "cbseRelationship": "CBSE III.1 requires 'Derivatives of logarithmic and exponential functions' — the results. Where CBSE wants a proof it says so ('proof of the uniqueness of inverse', 'second derivative test given as a provable tool'); it names no proof here, and states the Fundamental Theorem 'without proof'.",
            "proofStatus": "NOT_REQUIRED_BY_SYLLABUS",
            "assessmentStatus": "NOT_SUMMATIVE (the derivatives themselves are summative under III.1)",
            "instructionalDisposition": "OPTIONAL_ENRICHMENT",
            "prerequisiteRole": "none downstream: Theorem 5* states the results that every later use relies on. The proofs themselves presuppose the standard limits lim (eʰ−1)/h and lim log(1+h)/h (Class XI limits).",
            "erratum": "ERR-01"}
    errata = {"generatedBy": GEN, "rule": "Primary PDFs are never altered. Each entry says what is printed, what is meant, the evidence, and what authoring must do.",
              "kinds": ["PRINTED_MATHEMATICAL_ERROR", "EXTRACTION_DEFECT", "NOTATION_AMBIGUITY", "REFERENCE_MISMATCH", "UNRESOLVED_INTERPRETATION"],
              "entries": [
      {"id": "ERR-01", "kind": "REFERENCE_MISMATCH", "where": "§5.4 Theorem 5* footnote, folio 129", "printed": "Please see supplementary material on Page 222",
       "correct": "page 223", "evidence": [ev("5.4 p26:36", "Please see supplementary material on Page 222"), "Part I Contents lists Supplementary Material at 223; running head of lemh1an.pdf p16 reads 223"],
       "authoring": "cite folio 223 / the Supplementary Material segment, never 'page 222'"},
      {"id": "ERR-02", "kind": "REFERENCE_MISMATCH", "where": "§6.3, proof of Theorem 1", "printed": "by Mean Value Theorem (Theorem 8 in Chapter 5)",
       "correct": "the 2026-27 Chapter 5 contains no Mean Value Theorem and no Theorem 8 (its theorems end at Theorem 5)",
       "evidence": [ev("6.3 p7:17", "The proof of this test requires the Mean Value Theorem studied in Chapter 5"), ev("6.3 p8:1", "Then, by Mean Value Theorem (Theorem 8 in Chapter 5), there exists a point c")],
       "authoring": "do not point learners to a Chapter 5 MVT; treat the proof as outside scope or supply the MVT explicitly as a prerequisite note"},
      {"id": "ERR-03", "kind": "REFERENCE_MISMATCH", "where": "chapter introductions 1.1, 2.1, 4.1, 6.1, 8.1, 9.1, 11.1, 13.1",
       "printed": "previews of content absent from the 2026-27 chapters (binary operations; properties of determinants; tangents/normals and approximations; area as limit of a sum; formation of DEs; planes; random variables, distributions and Binomial)",
       "correct": "the chapters as printed (see CLASS12_INTRODUCTION_DISPOSITIONS.json sourceIssues)",
       "evidence": [ev("1.1 p1:32", "of functions, invertible functions and binary operations"), ev("13.1 p1:18", "an important concept of random variable and its probability")],
       "authoring": "never reproduce a chapter preview verbatim; previews promise removed content"},
      {"id": "ERR-04", "kind": "EXTRACTION_DEFECT", "where": "§7.8.2 Theorem 1, folio 267", "printed": "A′(x) = f(x) (correct as printed)",
       "extracted": "A′′(x) = f (x)", "correct": "A′(x) = f(x)", "evidence": [ev("7.8 p43:37", "the area function. Then A′′(x) = f (x), for all x ∈ [a, b]"), "rendered folio 267 at 130 dpi shows a single prime"],
       "authoring": "never take a prime count from the text layer"},
      {"id": "ERR-05", "kind": "EXTRACTION_DEFECT", "where": "§7.4 formulae (1)–(10), §7.6.2, Exercise 7.7", "printed": "radicals and squares (√(x²±a²), √(a²−x²), √(ax²+bx+c))",
       "extracted": "radicals dropped; 'x2 – a 2' indistinguishable between ∫dx/(x²−a²) and ∫dx/√(x²−a²)", "correct": "as on rendered folios 244, 247, 265–266",
       "evidence": [ev("7.4 p20:8", "∫ x 2 – a 2 = log x + x – a + C"), "rendered folios 244 and 247"],
       "authoring": "integral forms must be authored from the rendered page or the CLASS12_CBSE_REREAD visual correction"},
      {"id": "ERR-06", "kind": "EXTRACTION_DEFECT", "where": "Exercise 8.1 Q4, folio 296", "printed": "y² = 4x", "extracted": "y = 4x (exponent displaced to the line above)",
       "correct": "y² = 4x", "evidence": [ev("8.2 p5:30", "Area of the region bounded by the curve y = 4x, y-axis and the line y = 3 is"), "rendered folio 296"],
       "authoring": "the item is a parabola, not a line"},
      {"id": "ERR-07", "kind": "EXTRACTION_DEFECT", "where": "Chapters 10–11 (all vector notation)", "printed": "arrows and hats over vector symbols (→a, â)",
       "extracted": "arrows dropped; vector symbols vanish from many lines ('the scalar product of two nonzero vectors , denoted by , is')", "correct": "as rendered",
       "evidence": [ev("10.6 p18:28", "Definition 2 The scalar product of two nonzero vectors")],
       "authoring": "vector statements must be read from the rendered pages"},
      {"id": "ERR-08", "kind": "NOTATION_AMBIGUITY", "where": "§10.5 Case II (external division)", "printed": "formula stated, derivation 'left to the reader'",
       "correct": "not an error — a teaching gap", "evidence": [ev("10.5 p16:2", "We leave it to the reader as an exercise to verify")],
       "authoring": "if external division is taught, supply the derivation (atomic audit IV.1#08.b)"},
      {"id": "ERR-09", "kind": "REFERENCE_MISMATCH", "where": "§7.5 Example 16, folio 257", "printed": "Decompose the rational function into partial fraction [Table 2.2(5)]",
       "correct": "Table 7.2 (5) — no Table 2.2 exists in the book; Example 15 on the same page cites 'Table 7.2 (2)' correctly",
       "evidence": [ev("7.5 p33:33", "into partial fraction [Table 2.2(5)]. Write")],
       "verifiedBy": "rendered lemh201 p33 at 70 dpi (checkpoint 119): the page prints 'Table 2.2(5)' — a printed error, not extraction",
       "authoring": "cite Table 7.2 (5) (added c12.12: the c12.11 entry lacked an authoring rule)"},
    ]}
    errata["kinds"] = errata["kinds"] + ["PRINTED_NOTATION_ERROR", "PRINTED_FIGURE_ERROR", "TEACHING_GAP"]
    errata["categories"] = {"PRINTED_MATHEMATICAL_ERROR": "printed mathematical error", "PRINTED_NOTATION_ERROR": "printed mathematical error (notation)",
                            "PRINTED_FIGURE_ERROR": "printed mathematical error (figure)", "REFERENCE_MISMATCH": "printed reference error",
                            "EXTRACTION_DEFECT": "extraction defect (text layer only; the page is correct)",
                            "NOTATION_AMBIGUITY": "teaching gap", "TEACHING_GAP": "teaching gap",
                            "UNRESOLVED_INTERPRETATION": "unresolved interpretation",
                            "UNRESOLVED_AMBIGUITY": "unresolved ambiguity",
                            "SOURCE_ENCODING_DEFECT": "source-file encoding defect (physical print status unresolved)",
                            "PROPOSED_PEDAGOGICAL_IMPROVEMENT": "proposed pedagogical improvement"}
    errata["kinds"] = errata["kinds"] + ["UNRESOLVED_AMBIGUITY", "SOURCE_ENCODING_DEFECT", "PROPOSED_PEDAGOGICAL_IMPROVEMENT"]
    for e in errata["entries"]:
        e["category"] = errata["categories"][e["kind"]]
    # ERR-10 … : found while reading every rendered page (checkpoint 120); text authored in the readings
    rd = RL.chapters()
    cons = json.load(open(os.path.join(SRC, "CLASS12_WHOLE_BOOK_CONSISTENCY.json")))
    start = {c["chapter"]: c["startFolio"] for c in cons["folioContinuity"]}
    seen = {}
    for c, d in rd.items():
        for pg, en in sorted(d["pages"].items()):
            for f in RL.findings(en):
                ids = RL.err_ids(f)
                m = re.match(r"\s*(ERR-\d+)", f) or re.search(r"\((ERR-\d+)\)\s*$", f)
                if m and int(m.group(1)[4:]) >= 10:
                    seen.setdefault(m.group(1), []).append((c, d["file"], pg, f))
    bm = RL.backmatter()["files"]
    for fname, d in bm.items():
        for pg, en in d["pages"].items():
            for f in en.get("findings", []):
                for i in RL.err_ids(f):
                    seen.setdefault(i, []).append((None, fname, int(pg), f))
    ledger = json.load(open(os.path.join(INS, "CLASS12_ERRATA_VERIFICATION_INPUT.json"), encoding="utf-8"))
    for i in sorted(seen, key=lambda x: int(x[4:])):
        occ = seen[i]
        c, fname, pg, text = occ[0]
        kind = ledger["entries"][i]["classification"] if i in ledger["entries"] else READING_ERRATA_KIND[i]
        errata["entries"].append({
            "id": i, "kind": kind, "category": errata["categories"][kind],
            "where": "%s p%d (folio %s)" % (fname, pg, start[c] + pg - 1 if c else "appendix"),
            "printedAndCorrect": text,
            "evidence": [{"reading": "inspection/readings/%s pages[%d]" % ("ch%02d.json" % c if c else "backmatter.json", pg),
                          "renderedPage": "%s p%d" % (fname, pg)} for c, fname, pg, _ in occ],
            "authoring": READING_ERRATA_AUTHORING.get(kind)})
    errata = apply_ledger(errata, ledger)
    unn = {"generatedBy": GEN,
           "rule": "Internal segment IDs are used for unnumbered material; no official numbering is invented.",
           "segments": {
              "MISC_EXAMPLES": me_segments,
              "MISC_EXERCISE": [{"id": f"{m['chapter']}.MISC_EXERCISE", "disposition": m["disposition"]} for m in mx if m["exists"]],
              "SUMMARY": [{"id": f"{c['chapter']}.SUMMARY", "disposition": "REFERENCE_RECAP"} for c in misc["chapters"] if c["hasSummary"]],
              "HISTORICAL_NOTE": [{"id": f"{s['chapter']}.HISTORICAL_NOTE", "disposition": "NON_INSTRUCTIONAL_HISTORY"}
                                  for s in bodies["segments"] if s["level"] == "unnumbered"
                                  and any(re.match(r"Historical Note", mk["text"], re.I) for mk in s.get("markers", []))],
              "CHAPTER_INTRODUCTIONS": [{"id": k, "disposition": v[0]} for k, v in INTROS.items()],
              "SUPPLEMENTARY_MATERIAL": [{"id": "SUPPLEMENTARY_MATERIAL", "disposition": supp["instructionalDisposition"], "folio": 223}],
              "APPENDICES": [{"id": "APPENDIX_1", "disposition": "OPTIONAL_ENRICHMENT", "folios": "187-195"},
                             {"id": "APPENDIX_2", "disposition": "OPTIONAL_ENRICHMENT", "folios": "196-207"}],
              "ANSWERS": [{"id": "ANSWERS_PART_I", "disposition": "REFERENCE_ONLY", "folios": "208-222"},
                          {"id": "ANSWERS_PART_II", "disposition": "REFERENCE_ONLY", "folios": "439-457"}],
              "NOTES_PAGES": [{"id": "NOTES_224", "disposition": "NON_INSTRUCTIONAL"}, {"id": "NOTES_458", "disposition": "NON_INSTRUCTIONAL"}],
              "PRELIMS": [{"id": "PRELIMS_PART_I", "disposition": "NON_INSTRUCTIONAL_FRONT_MATTER"}, {"id": "PRELIMS_PART_II", "disposition": "NON_INSTRUCTIONAL_FRONT_MATTER"}],
              "PORTRAIT_CAPTIONS": [{"id": "PORTRAITS", "disposition": "DECORATIVE",
                                     "note": "mathematician portraits on 11 of the 13 chapter-opening pages (chapters 3 and 6 have none; verified c12.12); not instructional visuals"}]},
           "extentOverlapFinding": "Eleven chapters (1-10, 13) print 'Miscellaneous Examples' after the last numbered section and before the Miscellaneous Exercise. The c12.08 boundary rule (a section ends before the Miscellaneous Exercise) therefore places them inside the last section's extent and, where one exists, its last subsection's. The frozen extents are not changed; the segments are identified here and excluded from section intents."}
    out = {"CLASS12_INTRODUCTION_DISPOSITIONS.json": intro, "CLASS12_NCERT_ONLY_DISPOSITIONS.json": nco,
           "CLASS12_MISC_EXERCISE_DISPOSITIONS.json": {"generatedBy": GEN, "count": sum(1 for m in mx if m["exists"]),
                                                       "chapters": mx, "miscExamples": me_segments},
           "CLASS12_SUPPLEMENTARY_MATERIAL.json": supp, "CLASS12_SOURCE_ERRATA.json": errata,
           "CLASS12_UNNUMBERED_SOURCE_ACCOUNTING.json": unn}
    if FAILED:
        print(json.dumps({"unverifiedQuotes": FAILED}, indent=1, ensure_ascii=False))
        sys.exit(1)
    for name, doc in out.items():
        with open(os.path.join(SRC, name), "w") as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({"intros": intro["dispositionCounts"], "miscExercises": out["CLASS12_MISC_EXERCISE_DISPOSITIONS.json"]["count"],
                      "miscExamplesSegments": [m["id"] for m in me_segments], "errata": len(errata["entries"])}))


if __name__ == "__main__":
    main()
