#!/usr/bin/env python3
"""v0.84.0-c12.11 — Class XII notation inventory.

The text layer cannot be trusted for 2-D mathematics. This tool finds, per
section/subsection/end-matter segment, every NOTATION FAMILY whose extraction is
hazardous (detected from the extracted text with explicit patterns), and records
for each (segment, family):
  pages             — where it occurs (pdfPage + printed folio);
  extractionHazard  — what the text layer does to it (observed on rendered pages);
  verifiedInterpretation — the reading confirmed on a rendered page, or null;
  status            — VISUALLY_VERIFIED only when at least one occurrence page was
                      rendered and read; otherwise TEXT_DETECTED_NOT_VISUALLY_VERIFIED;
  semanticModelImplication — what a future model must represent explicitly.
Required == the detected (segment, family) set. COMPLETE only when every record
is VISUALLY_VERIFIED.
c12.13 (checkpoint 121): 'states what is printed' is enforced by the evidence
contract in notationContract.py — family-appropriate semantics, no generic text.
c12.12 (checkpoint 120): a record is VISUALLY_VERIFIED only when EVERY one of
its pages has a page reading (inspection/readings/chNN.json) whose 'notation'
entry for that family states what is printed. One sample page never verifies a
multi-page record. Detector false positives are verified facts too (the reading
says what is actually on the page). Notation the detector cannot see (radicals
over non-quadratic radicands, unflagged exponents, primes outside the pattern)
is recorded from the readings' 'otherNotation' as undetectedOccurrencePages. Printed errors and extraction defects are kept apart by
pointing to CLASS12_SOURCE_ERRATA.json kinds.
Usage (from repo root): python3 -I tools/class12/notationInventory.py
"""
import json
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
import readingsLib as RL  # noqa: E402
import notationContract as NC  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
INS = os.path.join(SRC, "inspection")
GEN = "tools/class12/notationInventory.py (checkpoints 119–121, c12.11–c12.13; evidence contract c121)"

# family -> (pattern, chapters or None, hazard, interpretation, implication)
F = {
 "INVERSE_SUPERSCRIPT": (r"\b(sin|cos|tan|cot|sec|cosec|f|g|A|B)\s?[–-]\s?1\b", None,
   "superscript −1 flattened onto the baseline: 'sin –1 x', 'A–1' read like subtraction",
   "inverse function / inverse matrix, never reciprocal or subtraction",
   "operator node INVERSE(f) distinct from POWER(f, −1) and from x − 1"),
 "FLATTENED_EXPONENT": (r"\b[a-zA-Z]\s?[2-9]\s*[–+=-]", None,
   "superscripts drop to the baseline: 'x2 + y2', 'a2 – x2'",
   "power (x², a²), not juxtaposed digit",
   "explicit POWER nodes; never infer from glyph adjacency"),
 "MATRIX_OR_DETERMINANT_ARRAY": (r"(\bA\s*=\s*,|\|\s*A\s*\||det\s*\(|\bmatrix\b|\bdeterminant\b)", [3, 4, 5, 13],
   "displayed arrays lose their entries or scatter them over several lines; bracket/bar glyphs vanish",
   "m×n array of entries in row-major order; bars mean determinant",
   "first-class MATRIX(m, n, entries) and DET(M) types; |A| ≠ ABS"),
 "STACKED_FRACTION_OR_LEIBNIZ": (r"(^\s*\[p\d+:\d+\]\s*(dy|dx|d 2 y)\s*$|\bd\s?2\s?y\b|dy\s*$)", None,
   "numerator and denominator extracted on separate lines; d²y/dx² flattened to 'd 2 y'",
   "derivative dy/dx and higher orders dⁿy/dxⁿ",
   "DERIVATIVE(order, of, wrt) node; order must not be parsed from a stray digit"),
 "PRIME_DERIVATIVE": (r"′", None,
   "primes survive, but doubled primes can appear spuriously (ERR-04: A′′ extracted where A′ is printed)",
   "f′, f′′ as derivative orders",
   "order counted from the rendered page, not glyph count"),
 "INTEGRAL_WITH_LIMITS": (r"∫", [7, 8, 9],
   "limits of definite integrals are placed on lines above/below or lost; dx can detach",
   "∫ₐᵇ f(x) dx vs indefinite ∫ f(x) dx",
   "INTEGRAL(integrand, var, lower?, upper?) with optional limits"),
 "RADICAL_OR_SQUARE_FORM": (r"(square root|√|\bsqrt\b|[xa]\s?2\s*[–+-]\s*[xa]\s?2|a\s?x\s?2\s*\+\s*b\s?x)", [7, 8],
   "radical signs are dropped entirely (ERR-05): radical signs are undetectable in text, so the detector flags the quadratic forms a² ± x², ax² + bx + c under which a radical may or may not stand",
   "√(radicand) vs bare quadratic — decided only on the rendered page",
   "ROOT(radicand, index) node; integral-form identity must include the radical"),
 "VECTOR_ARROW_HAT": (r"(vector|î|ĵ|k̂|ˆ|→)", [10, 11],
   "over-arrows and hats lost: a vector a and a scalar a extract identically (ERR-07)",
   "vector vs scalar vs unit vector",
   "VECTOR and UNIT_VECTOR types distinct from SCALAR"),
 "PIECEWISE_BRACE": (r"\bif\s+x\s*[<>≤≥=]", None,
   "the left brace disappears; cases extract as unrelated lines",
   "piecewise definition by cases",
   "PIECEWISE([(condition, expression)])"),
 "GREATEST_INTEGER_BRACKET": (r"\[\s*x\s*\]", None,
   "square brackets indistinguishable from grouping",
   "greatest integer function [x]",
   "FLOOR(x) distinct from GROUP(x)"),
 "CONDITIONAL_PROBABILITY_BAR": (r"P\s*\(\s*[A-Z]\s*\|", [13],
   "vertical bar shares a glyph with absolute value and determinant",
   "P(E|F) conditional probability",
   "COND_PROB(E, F) node"),
 "COMPOSITION_RING": (r"\b[fgh]\s+o\s+[fgh]\b", [1, 2, 5],
   "composition ring ∘ extracted as the letter 'o'",
   "g ∘ f composition",
   "COMPOSE(g, f) with order preserved"),
 "LIMIT_SUBSCRIPT": (r"\blim\b", [5, 6, 7],
   "the approach subscript (h → 0, x → c⁻) moves to its own line",
   "one-sided and two-sided limits",
   "LIMIT(expr, var, point, side)"),
}
# pages actually rendered and read in checkpoints 116–119 (file -> pdf pages)
RENDERED = {
 "lemh105.pdf": {1, 16},
 "lemh201.pdf": {3, 29, 33},
}
RENDERED_FOLIOS = {244, 247, 266, 267, 296}  # read at 80–130 dpi; mapped to files below
VERIFIED = {  # (segment, family) -> what was read on the rendered page
 ("7.8.2", "PRIME_DERIVATIVE"): "Theorem 1 prints A′(x) = f(x); the extracted A′′ is an artifact (ERR-04)",
 ("7.5", "FLATTENED_EXPONENT"): "Table 7.2 and Example 15–16 print (x − a)², x² + bx + c, (y − 2)²",
 ("7.5", "STACKED_FRACTION_OR_LEIBNIZ"): "Example 15 prints the substitution as a stacked fraction (3y − 2)/(y − 2)²",
 ("7.5", "INTEGRAL_WITH_LIMITS"): "folio 257 has indefinite integrals only; ∫ with dφ/dy correctly attached",
 ("7.2", "INTEGRAL_WITH_LIMITS"): "Table 7.1 prints ∫ f(x) dx with no limits (indefinite)",
 ("5.3", "PRIME_DERIVATIVE"): "Table 5.3 / folio 119 print f′(c) and f′(x) correctly",
 ("5.3", "LIMIT_SUBSCRIPT"): "folio 119 prints lim with subscripts h→0, h→0⁻, h→0⁺ under 'lim'",
 ("5.3", "STACKED_FRACTION_OR_LEIBNIZ"): "folio 119 prints d/dx (f(x)) and dy/dx stacked",
 ("7.4", "RADICAL_OR_SQUARE_FORM"): "rendered folios 244 and 247 show radicals over x² ± a² and a² − x² that the text layer drops (ERR-05)",
 ("8.2", "FLATTENED_EXPONENT"): "folio 296 prints x²/a² + y²/b² = 1 and y² = 4x (ERR-06)",
}


def main():
    ext = json.load(open(os.path.join(SRC, "CLASS12_SECTION_EXTENTS.json")))
    cons = json.load(open(os.path.join(SRC, "CLASS12_WHOLE_BOOK_CONSISTENCY.json")))
    start = {c["chapter"]: c["startFolio"] for c in cons["folioContinuity"]}
    files = {s["chapter"]: s["sourceFile"] for s in ext["sections"]}
    rendered = {f: set(p) for f, p in RENDERED.items()}
    for fol in RENDERED_FOLIOS:
        ch = max(c for c in start if start[c] <= fol)
        rendered.setdefault(files[ch], set()).add(fol - start[ch] + 1)
    segs = json.load(open(os.path.join(INS, "CLASS12_SECTION_BODIES.json")))["segments"]
    rd = RL.chapters()
    recs, hazard_pages = [], set()
    for s in segs:
        if s["level"] == "section" and any(x["id"].startswith(s["id"] + ".") for x in segs if x["level"] == "subsection"):
            pass  # sections keep their own text; subsections are separate files — both scanned, records keyed by segment
        ch = s["chapter"]
        lines = open(os.path.join(SRC, s["bodyFile"])).read().splitlines()
        for fam, (pat, chs, hz, interp, impl) in F.items():
            if chs and ch not in chs:
                continue
            pages = sorted({int(m.group(1)) for ln in lines for m in [re.match(r"\[p(\d+):", ln)]
                            if m and re.search(pat, ln, re.M)})
            if not pages:
                continue
            seen = sorted(set(pages) & rendered.get(files[ch], set()))
            key = (s["id"], fam)
            fk = RL.FAMILY_KEY[fam]
            occ = []
            for p in pages:
                hazard_pages.add((files[ch], p))
                txt = (rd.get(ch, {}).get("pages", {}).get(p, {}).get("notation") or {}).get(fk)
                accepted, why = NC.assess(fk, txt)
                occ.append({"pdfPage": p, "printedFolio": start[ch] + p - 1, "read": accepted, "printed": txt,
                            "evidence": why,
                            "detectorFalsePositive": bool(accepted and txt and "FALSE POSITIVE" in txt)})
            unread = [o["pdfPage"] for o in occ if not o["read"]]
            ok = not unread
            recs.append({"segment": s["id"], "chapter": ch, "file": files[ch], "family": fam,
                         "pages": [{"pdfPage": o["pdfPage"], "printedFolio": o["printedFolio"]} for o in occ],
                         "occurrences": occ,
                         "extractionHazard": hz, "expectedInterpretation": interp,
                         "c1211LegibleRenderNote": VERIFIED.get(key),
                         "status": "VISUALLY_VERIFIED" if ok else "TEXT_DETECTED_NOT_VISUALLY_VERIFIED",
                         "verifiedPages": len(occ) - len(unread), "requiredPages": len(occ),
                         "renderedOccurrencePages": seen,
                         "unresolved": None if ok else "pages without a reading of this family: %s" % unread,
                         "semanticModelImplication": impl})
    stale = [k for k in VERIFIED if not any((r["segment"], r["family"]) == k for r in recs)]
    errata = json.load(open(os.path.join(SRC, "CLASS12_SOURCE_ERRATA.json")))
    kinds = {}
    for e in errata["entries"]:
        kinds.setdefault(e["kind"], []).append(e["id"])
    req, ver = len(recs), sum(r["status"] == "VISUALLY_VERIFIED" for r in recs)
    chfile = {d["file"]: c for c, d in rd.items()}
    read_hp = sum(1 for f, p in hazard_pages if rd.get(chfile.get(f), {}).get("pages", {}).get(p, {}).get("meaning"))
    undetected = []
    for c, d in rd.items():
        for p, e in d["pages"].items():
            on = e.get("otherNotation")
            if on:
                undetected.append({"file": d["file"], "pdfPage": p, "printedFolio": start[c] + p - 1,
                                   "radical": bool(re.search(r"√|radical", on)), "reading": on})
    fp = sum(1 for r in recs for o in r["occurrences"] if o["detectorFalsePositive"])
    # c121 evidence contract: every family reading in the readings is assessed, not only the detected ones
    assessed, rejected, nonfamily, observed = 0, [], [], []
    for c, d in rd.items():
        for p, e in d["pages"].items():
            for k, v in (e.get("notation") or {}).items():
                b = NC.base_key(k)
                if b not in NC.FAMILY_RULES:
                    nonfamily.append({"file": d["file"], "pdfPage": p, "key": k})
                    continue
                ok, why = NC.assess(k, v)
                assessed += 1
                if k != b:
                    observed.append({"file": d["file"], "pdfPage": p, "key": k, "accepted": ok, "evidence": why})
                if not ok:
                    rejected.append({"file": d["file"], "pdfPage": p, "key": k, "evidence": why})
    contract = {"rule": "a reading counts only if it states family-appropriate semantics (tools/class12/notationContract.py); a non-empty or generic string is not evidence",
                "granularity": "PAGE_FAMILY",
                "expressionLevel": False,
                "granularityNote": "the unit of verification is (page, notation family); one reading may describe several expressions on the page, and no expression-level identity (which printed expression, its position) is established",
                "familyReadingsAssessed": assessed, "familyReadingsRejected": len(rejected), "rejected": rejected,
                "evidenceReasons": dict(sorted(__import__("collections").Counter(o["evidence"] for r in recs for o in r["occurrences"]).items())),
                "observedKeys": {"count": len(observed), "rule": "*_OBSERVED keys record notation on pages the detector did not flag; they are assessed for content but never satisfy a detected record", "items": observed},
                "nonFamilyKeys": {"count": len(nonfamily), "rule": "keys outside the 13 detector families (e.g. ABS) are observations only; they verify nothing", "items": nonfamily}}
    occ_total = sum(r["requiredPages"] for r in recs)
    occ_read = sum(r["verifiedPages"] for r in recs)
    doc = {"generatedBy": GEN,
           "method": "Pattern detection over the extracted bodies of %d sections, %d subsections and %d end-matter segments (subsection text also appears in its parent section, so a family can be recorded at both levels); verification only by reading rendered pages." % tuple(sum(1 for s in segs if s["level"] == lv) for lv in ("section", "subsection", "unnumbered")),
           "required": req, "visuallyVerified": ver, "complete": req == ver,
           "status": "COMPLETE" if req == ver else "DETECTED_NOT_VERIFIED",
           "hazardPages": len(hazard_pages), "hazardPagesRead": read_hp,
           "recordPageOccurrences": occ_total, "recordPageOccurrencesRead": occ_read,
           "detectorFalsePositivePageOccurrences": fp,
           "undetectedOccurrencePages": len(undetected),
           "undetectedRadicalPages": sum(1 for u in undetected if u["radical"]),
           "undetected": undetected,
           "staleVerificationKeys": [list(k) for k in stale],
           "evidenceContract": contract,
           "printedErrorsVsExtractionArtifacts": {
               "rule": "A defect is PRINTED only when the rendered page shows it; otherwise text-layer defects are EXTRACTION artifacts. Unread occurrences are neither — they are unverified.",
               "byKind": kinds},
           "familyCounts": {f: sum(1 for r in recs if r["family"] == f) for f in F},
           "families": {f: {"extractionHazard": v[2], "expectedInterpretation": v[3], "semanticModelImplication": v[4]} for f, v in F.items()},
           "records": recs}
    with open(os.path.join(SRC, "CLASS12_NOTATION_INVENTORY.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({k: doc[k] for k in ("required", "visuallyVerified", "complete", "hazardPages", "hazardPagesRead", "recordPageOccurrences", "recordPageOccurrencesRead", "detectorFalsePositivePageOccurrences", "undetectedOccurrencePages", "undetectedRadicalPages", "staleVerificationKeys")}))


if __name__ == "__main__":
    main()
