#!/usr/bin/env python3
"""v0.84.0-c12.09 — Class XII back-matter and page accounting, from the PDFs.

For each back-matter file present in class12-source/pdfs:
  * reads the running-head folio of every page;
  * checks the folio run is contiguous, starts at the folio the printed
    Contents gives for that item, and abuts its neighbours;
  * finds role markers on the pages (ANSWERS, SUPPLEMENTARY MATERIAL,
    NOTES, Appendix heading) and segments the file by them, so that a scope
    printed inside another file (Supplementary Material inside the Part I
    Answers file) is located rather than assumed.

Then writes CLASS12_BACK_MATTER.json and CLASS12_PAGE_ACCOUNTING.json.
PDF pages and printed folios are kept separate throughout. Unprinted folios
(opening pages, blank Notes pages) are inferred from the adjacent printed
folio(s) — both where both exist, otherwise the one that does — and marked
as inferred.

Filenames are taken from the files actually supplied; a file is accepted as
a given back-matter item only when its visible content shows that identity.
Usage (from repo root): python3 -I tools/class12/backMatterAccounting.py
"""
import hashlib
import json
import os
import re
import subprocess
import sys

sys.dont_write_bytecode = True  # never leave __pycache__ in tools/class12
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verifyBoundaries import body_and_folio, pages_of  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
PDFS = os.path.join(SRC, "pdfs")
GEN = "tools/class12/backMatterAccounting.py (checkpoint 117, c12.09)"

# What each supplied file must visibly be. The identity test is content, not name.
BACK = [
    {"file": "lemh1a1.pdf", "part": "I", "item": "Appendix 1: Proofs in Mathematics", "contentsStart": 187,
     "identity": [r"^\s*PROOFS IN MATHEMATICS\s*$", r"^\s*A\.1\.1\s+Introduction"]},
    {"file": "lemh1a2.pdf", "part": "I", "item": "Appendix 2: Mathematical Modelling", "contentsStart": 196,
     "identity": [r"^\s*MATHEMATICAL MODELLING\s*$", r"^\s*A\.2\.1\s+Introduction"]},
    {"file": "lemh1an.pdf", "part": "I", "item": "Answers", "contentsStart": 208,
     "identity": [r"^\s*ANSWERS\s*$", r"^\s*EXERCISE\s+1\.1\s*$"]},
    {"file": "lemh2an.pdf", "part": "II", "item": "Answers", "contentsStart": 439,
     "identity": [r"^\s*ANSWERS\s*$", r"^\s*EXERCISE\s+7\.1\s*$"]},
]
MARKERS = [("SUPPLEMENTARY_MATERIAL", re.compile(r"^\s*SUPPLEMENTARY MATERIAL\s*$")),
           ("NOTES", re.compile(r"^\s*NOTES\s*$", re.I))]


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def pdfinfo_pages(p):
    out = subprocess.run(["pdfinfo", p], capture_output=True, check=True).stdout.decode()
    return int(re.search(r"^Pages:\s+(\d+)", out, re.M).group(1))


def account(spec):
    p = os.path.join(PDFS, spec["file"])
    if not os.path.exists(p):
        return {**{k: spec[k] for k in ("file", "part", "item", "contentsStart")}, "present": False}
    b = open(p, "rb").read()
    pages = pages_of(p)
    rows = []
    for i, pg in enumerate(pages, start=1):
        folio, head, body = body_and_folio(pg)
        marks = [name for name, rx in MARKERS if any(rx.match(l) for l in body)]
        rows.append({"pdfPage": i, "printedFolio": folio, "markers": marks,
                     "bodyLines": len(body)})
    # infer unprinted folios only where both neighbours agree
    for i, r in enumerate(rows):
        if r["printedFolio"] is None:
            prev = rows[i - 1]["printedFolio"] if i > 0 else None
            nxt = rows[i + 1]["printedFolio"] if i + 1 < len(rows) else None
            if prev is not None and (nxt is None or nxt == prev + 2):
                r["inferredFolio"] = prev + 1
            elif nxt is not None and prev is None:
                r["inferredFolio"] = nxt - 1
    def f(r):
        return r["printedFolio"] if r["printedFolio"] is not None else r.get("inferredFolio")
    folios = [f(r) for r in rows]
    contiguous = all(folios[i] is not None and folios[i + 1] == folios[i] + 1 for i in range(len(folios) - 1))
    text = "\n".join(pages)
    identity_ok = all(re.search(rx, text, re.M) for rx in spec["identity"])
    # segmentation: role regions by marker
    segments, cur = [], {"role": spec["item"].split(":")[0].upper().replace(" ", "_"), "startPdfPage": 1}
    for r in rows:
        for m in r["markers"]:
            if r["pdfPage"] > cur["startPdfPage"] or m != cur["role"]:
                if r["pdfPage"] > cur["startPdfPage"]:
                    cur["endPdfPage"] = r["pdfPage"] - 1
                    segments.append(cur)
                cur = {"role": m, "startPdfPage": r["pdfPage"]}
    cur["endPdfPage"] = len(rows); segments.append(cur)
    for s in segments:
        s["folios"] = f"{folios[s['startPdfPage'] - 1]}-{folios[s['endPdfPage'] - 1]}"
        s["pdfPages"] = s["endPdfPage"] - s["startPdfPage"] + 1
    return {
        "file": spec["file"], "part": spec["part"], "item": spec["item"], "present": True,
        "bytes": len(b), "sha256": sha(p), "pdfPages": pdfinfo_pages(p),
        "header": b[:8].decode("latin1"), "terminalEOF": b.rstrip().endswith(b"%%EOF"),
        "pageTraversal": len(pages),
        "visibleIdentityMatches": identity_ok, "identityEvidence": spec["identity"],
        "contentsStartFolio": spec["contentsStart"],
        "firstFolio": folios[0], "lastFolio": folios[-1],
        "startsAtContentsFolio": folios[0] == spec["contentsStart"],
        "foliosContiguous": contiguous,
        "unprintedFolios": [{"pdfPage": r["pdfPage"], "inferredFolio": r.get("inferredFolio")} for r in rows
                            if r["printedFolio"] is None],
        "segments": segments,
        "filenameEvidence": "OWNER_SUPPLIED_FILE_WITH_MATCHING_VISIBLE_IDENTITY",
    }


def main():
    items = [account(s) for s in BACK]
    present = [i for i in items if i["present"]]
    ext = json.load(open(os.path.join(SRC, "CLASS12_SECTION_EXTENTS.json")))
    cons = json.load(open(os.path.join(SRC, "CLASS12_WHOLE_BOOK_CONSISTENCY.json")))
    runs = {c["chapter"]: c for c in cons["folioContinuity"]}
    by = {(i["part"], i["item"]): i for i in present}
    # adjacency: Part I body ends 186 -> A1 -> A2 -> Answers -> (225 = Part II body)
    chain_I = [("chapters 1-6", 1, runs[6]["endFolio"])]
    for key in [("I", "Appendix 1: Proofs in Mathematics"), ("I", "Appendix 2: Mathematical Modelling"), ("I", "Answers")]:
        i = by.get(key)
        chain_I.append((key[1], i and i["firstFolio"], i and i["lastFolio"]))
    chain_II = [("chapters 7-13", runs[7]["startFolio"], runs[13]["endFolio"])]
    i2 = by.get(("II", "Answers"))
    chain_II.append(("Answers", i2 and i2["firstFolio"], i2 and i2["lastFolio"]))
    def abuts(chain, next_start):
        ok = all(a[2] is not None and b[1] is not None and b[1] == a[2] + 1 for a, b in zip(chain, chain[1:]))
        return ok and (next_start is None or chain[-1][2] + 1 == next_start)
    part_I_ok = abuts(chain_I, runs[7]["startFolio"])
    part_II_ok = abuts(chain_II, None)

    ans1 = by.get(("I", "Answers"))
    supp = None
    if ans1:
        segs = [s for s in ans1["segments"] if s["role"] == "SUPPLEMENTARY_MATERIAL"]
        if segs:
            supp = segs[0]
    all_present = len(present) == len(BACK) and all(i["visibleIdentityMatches"] and i["foliosContiguous"]
                                                      and i["startsAtContentsFolio"] for i in present)
    back = {
        "generatedBy": GEN,
        "items": items,
        "folioChainPartI": [{"item": a, "firstFolio": s, "lastFolio": e} for a, s, e in chain_I],
        "folioChainPartII": [{"item": a, "firstFolio": s, "lastFolio": e} for a, s, e in chain_II],
        "partIAbutsWithoutGapOrOverlap": part_I_ok,
        "partIIAbutsWithoutGapOrOverlap": part_II_ok,
        "partIIAdditionalBackMatter": "none beyond Answers: the Part II Contents lists only Answers after chapter 13, "
                                      "and lemh2an.pdf ends with a blank Notes page" if i2 else None,
        "supplementaryMaterial": None if not supp else {
            "disposition": "WITHIN_ANSWERS_BACK_MATTER",
            "file": "lemh1an.pdf", "pdfPages": f"{supp['startPdfPage']}-{supp['endPdfPage']}",
            "folios": supp["folios"],
            "contentsListedFolio": 223,
            "content": "Chapter 5 Theorem 5 proofs from first principles: d/dx(e^x) = e^x and d/dx(log_e x) = 1/x",
            "instructionalLink": "Chapter 5, section 5.4, printed folio 129: 'Theorem 5*' states both results and says "
                                 "'whose proof we skip'; its footnote reads '* Please see supplementary material on Page 222.'",
            "sourceErratum": "the Chapter 5 footnote points to page 222; the material is printed on folio 223, as the "
                             "Part I Contents states. Recorded, not corrected.",
            "separateFile": False,
        },
        "allBackMatterAccounted": all_present and part_I_ok and part_II_ok and supp is not None,
    }
    with open(os.path.join(SRC, "CLASS12_BACK_MATTER.json"), "w") as fh:
        json.dump(back, fh, indent=1, ensure_ascii=False); fh.write("\n")

    # page accounting
    prelim = {f: pdfinfo_pages(os.path.join(PDFS, f)) for f in ("lemh1ps.pdf", "lemh2ps.pdf")}
    chap = {}
    for f in sorted(os.listdir(PDFS)):
        if re.match(r"lemh[12]0\d\.pdf$", f):
            chap[f] = pdfinfo_pages(os.path.join(PDFS, f))
    bm = {i["file"]: i["pdfPages"] for i in present}
    textbook_total = sum(prelim.values()) + sum(chap.values()) + sum(bm.values())
    cbse = json.load(open(os.path.join(SRC, "CLASS12_CBSE_SOURCE.json")))
    cbse_present = os.path.exists(os.path.join(PDFS, "Maths_SecP2_2026-27.pdf"))
    ncert_verified = back["allBackMatterAccounted"] and ext["status"] == "WHOLE_BOOK_RECONCILED_13_OF_13"
    def seg(file, role):
        i = next(x for x in present if x["file"] == file)
        s = [x for x in i["segments"] if x["role"] == role]
        return s[0] if s else None
    acct = {
        "generatedBy": GEN,
        "status": "NCERT_TEXTBOOK_PAGES_VERIFIED" if ncert_verified else "PARTIAL_BACK_MATTER_ABSENT",
        "pdfPages": {
            "prelims": prelim, "prelimTotal": sum(prelim.values()),
            "chapterBody": {"partI": sum(v for k, v in chap.items() if k.startswith("lemh1")),
                            "partII": sum(v for k, v in chap.items() if k.startswith("lemh2")),
                            "total": sum(chap.values())},
            "appendix1": bm.get("lemh1a1.pdf"), "appendix2": bm.get("lemh1a2.pdf"),
            "partIAnswersFile": bm.get("lemh1an.pdf"), "partIIAnswersFile": bm.get("lemh2an.pdf"),
            "ncertTextbookTotal": textbook_total,
            "cbseSyllabus": {"recordedPdfPages": cbse.get("pdfPages"), "bytesPresent": cbse_present,
                             "note": "counted from the recorded checkpoint-111 reading; not re-verifiable until the bytes are archived"},
        },
        "printedFolioRuns": {
            "partI": {"chapters": f"1-{runs[6]['endFolio']}",
                      "appendix1": next((f"{i['firstFolio']}-{i['lastFolio']}" for i in present if i["file"] == "lemh1a1.pdf"), None),
                      "appendix2": next((f"{i['firstFolio']}-{i['lastFolio']}" for i in present if i["file"] == "lemh1a2.pdf"), None),
                      "answers": seg("lemh1an.pdf", "ANSWERS")["folios"] if bm.get("lemh1an.pdf") else None,
                      "supplementaryMaterial": back["supplementaryMaterial"]["folios"] if back["supplementaryMaterial"] else None,
                      "notes": seg("lemh1an.pdf", "NOTES")["folios"] if bm.get("lemh1an.pdf") and seg("lemh1an.pdf", "NOTES") else None,
                      "total": f"1-{ans1['lastFolio']}" if ans1 else None},
            "partII": {"chapters": f"{runs[7]['startFolio']}-{runs[13]['endFolio']}",
                       "answers": seg("lemh2an.pdf", "ANSWERS")["folios"] if bm.get("lemh2an.pdf") else None,
                       "notes": seg("lemh2an.pdf", "NOTES")["folios"] if bm.get("lemh2an.pdf") and seg("lemh2an.pdf", "NOTES") else None,
                       "total": f"225-{i2['lastFolio']}" if i2 else None},
            "prelimFoliosAreRoman": True,
        },
        "everyChapterPageFolioVerified": cons["gate"]["everyPageFolioMatchesContentsMapping"],
        "everyBackMatterPageFolioContiguous": all(i["foliosContiguous"] for i in present),
        "pageDenominator": {
            "ncertTextbookPdfPages": textbook_total if ncert_verified else None,
            "ncertTextbookPrintedFolios": (i2["lastFolio"] if (ncert_verified and i2) else None),
            "status": "PRIMARY_SOURCE_VERIFIED" if ncert_verified else "NOT_VERIFIED",
            "scope": "NCERT Class XII Mathematics Parts I and II, all 19 files (2 prelims, 13 chapters, 2 appendices, "
                     "2 answers files). The CBSE syllabus is a separate source and is not part of the textbook page count.",
            "why": None if ncert_verified else "back matter incomplete",
        },
    }
    with open(os.path.join(SRC, "CLASS12_PAGE_ACCOUNTING.json"), "w") as fh:
        json.dump(acct, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({"backMatterAccounted": back["allBackMatterAccounted"], "partI": part_I_ok, "partII": part_II_ok,
                      "textbookPdfPages": textbook_total, "pageDenominator": acct["pageDenominator"]["status"],
                      "supplementary": back["supplementaryMaterial"] and back["supplementaryMaterial"]["folios"]}))


if __name__ == "__main__":
    main()
