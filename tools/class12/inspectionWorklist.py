#!/usr/bin/env python3
"""v0.84.0-c12.12 — unique page-level inspection worklist (checkpoint 120 §6).

One row per chapter PDF page, keyed by source digest + PDF page + printed folio,
carrying every inspection obligation that lands on the page: linked figures,
layouts, notation records and section/subsection segments. Each page is rendered
once and read once against all of them. Readings are recorded separately in
inspection/readings/chNN.json (authored evidence, never generated).
Usage (from repo root): python3 -I tools/class12/inspectionWorklist.py
"""
import hashlib
import json
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
INS = os.path.join(SRC, "inspection")
GEN = "tools/class12/inspectionWorklist.py (checkpoint 120, c12.12)"


def main():
    cons = json.load(open(os.path.join(SRC, "CLASS12_WHOLE_BOOK_CONSISTENCY.json")))
    start = {c["chapter"]: c["startFolio"] for c in cons["folioContinuity"]}
    segs = json.load(open(os.path.join(INS, "CLASS12_SECTION_BODIES.json")))["segments"]
    vis = json.load(open(os.path.join(SRC, "CLASS12_VISUAL_INVENTORY.json")))
    nota = json.load(open(os.path.join(SRC, "CLASS12_NOTATION_INVENTORY.json")))
    rows = {}
    files = {}
    for s in segs:
        f, ch = s["sourceFile"], s["chapter"]
        files[ch] = f
        for ln in open(os.path.join(SRC, s["bodyFile"])):
            m = re.match(r"\[p(\d+):", ln)
            if m:
                p = int(m.group(1))
                r = rows.setdefault((ch, p), {"chapter": ch, "file": f, "pdfPage": p, "printedFolio": start[ch] + p - 1,
                                              "segments": set(), "figures": set(), "layouts": set(), "notationRecords": set()})
                r["segments"].add(s["id"])
    for fg in vis["figures"]:
        ch = int(fg["figure"].split()[1].split(".")[0])
        if fg.get("pdfPage") and (ch, fg["pdfPage"]) in rows:
            rows[(ch, fg["pdfPage"])]["figures"].add(fg["figure"])
    for l in vis["layouts"]:
        ch = int(l["section"].split(".")[0])
        rows[(ch, l["pdfPage"])]["layouts"].add(l["id"])
    for r in nota["records"]:
        for p in r["pages"]:
            rows[(r["chapter"], p["pdfPage"])]["notationRecords"].add(f"{r['segment']}|{r['family']}")
    digests = {}
    for ch, f in files.items():
        digests[f] = hashlib.sha256(open(os.path.join(SRC, "pdfs", f), "rb").read()).hexdigest()
    out = []
    for k in sorted(rows):
        r = rows[k]
        out.append({**{x: r[x] for x in ("chapter", "file", "pdfPage", "printedFolio")},
                    "sourceSha256": digests[r["file"]],
                    **{x: sorted(r[x]) for x in ("segments", "figures", "layouts", "notationRecords")}})
    doc = {"generatedBy": GEN, "pages": len(out),
           "byChapter": {str(c): sum(1 for r in out if r["chapter"] == c) for c in sorted({r["chapter"] for r in out})},
           "pagesWithFigures": sum(1 for r in out if r["figures"]), "pagesWithNotation": sum(1 for r in out if r["notationRecords"]),
           "rows": out}
    with open(os.path.join(INS, "CLASS12_INSPECTION_WORKLIST.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print({k: v for k, v in doc.items() if k != "rows"})


if __name__ == "__main__":
    main()
