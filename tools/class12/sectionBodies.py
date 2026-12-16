#!/usr/bin/env python3
"""v0.84.0-c12.11 — exact section/subsection bodies and their structural catalogue.

Uses the BOUNDARY_VERIFIED line anchors in CLASS12_SECTION_EXTENTS.json to
cut each numbered section and subsection out of its chapter file (running
heads and footers removed, as in verifyBoundaries.py). Also cuts each
chapter's end matter (Miscellaneous Exercise / Summary / historical note).

For every body it catalogues, with (pdfPage, bodyLine) locations:
  Definitions, Theorems, Notes/Remarks/Observations, Examples, Exercise
  headers, figure captions ('Fig'), boxed formula lines, and the count of
  body lines. Nothing is interpreted here; this is the evidence layer the
  intents, the audit and the inventories cite.

Writes class12-source/inspection/CLASS12_SECTION_BODIES.json (catalogue) and
one text file per segment under class12-source/inspection/bodies/.
Usage (from repo root): python3 -I tools/class12/sectionBodies.py
"""
import hashlib
import json
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verifyBoundaries import body_and_folio, pages_of  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
OUT = os.path.join(SRC, "inspection")
GEN = "tools/class12/sectionBodies.py (checkpoint 119, c12.11)"

PATTERNS = {
    "definition": re.compile(r"^\s*Definition\s*\d*\b"),
    "theorem": re.compile(r"^\s*(Theorem|Corollary|Lemma|Proposition)\s*\d*\b"),
    "note": re.compile(r"^\s*(Note|Remark|Remarks|Observe|Observation|Caution)\b"),
    "example": re.compile(r"^\s*Example\s+\d+"),
    "exercise": re.compile(r"^\s*EXERCISE\s+\d+\.\d+"),
    "figure": re.compile(r"\bFig\.?\s*\d+\.\d+"),
}


def main():
    ext = json.load(open(os.path.join(SRC, "CLASS12_SECTION_EXTENTS.json")))
    misc = json.load(open(os.path.join(SRC, "CLASS12_MISC_EXERCISE_SCOPES.json")))
    os.makedirs(os.path.join(OUT, "bodies"), exist_ok=True)
    files = {}
    for s in ext["sections"]:
        files[s["chapter"]] = s["sourceFile"]
    cache = {}
    for ch, f in files.items():
        p = os.path.join(SRC, "pdfs", f)
        bodies = [body_and_folio(pg)[2] for pg in pages_of(p)]
        cache[ch] = {"file": f, "sha256": hashlib.sha256(open(p, "rb").read()).hexdigest(), "bodies": bodies}

    def cut(ch, start, end):
        b = cache[ch]["bodies"]
        lines = []
        for p in range(start["pdfPage"], end["pdfPage"] + 1):
            lo = start["bodyLine"] if p == start["pdfPage"] else 0
            hi = end["bodyLine"] if p == end["pdfPage"] else len(b[p - 1]) - 1
            for li in range(lo, hi + 1):
                lines.append((p, li, b[p - 1][li]))
        return lines

    def catalogue(lines):
        cat = {k: [] for k in PATTERNS}
        for p, li, line in lines:
            for k, rx in PATTERNS.items():
                m = rx.search(line)
                if m:
                    cat[k].append({"pdfPage": p, "bodyLine": li, "text": re.sub(r"\s+", " ", line.strip())[:140]})
        return cat

    segs = []
    for level, recs in (("section", ext["sections"]), ("subsection", ext["subsections"])):
        for r in recs:
            lines = cut(r["chapter"], r["start"], r["end"])
            name = f"{r['printed']}.txt"
            with open(os.path.join(OUT, "bodies", name), "w") as fh:
                fh.write("\n".join(f"[p{p}:{li}] {t}" for p, li, t in lines) + "\n")
            cat = catalogue(lines)
            segs.append({"id": r["printed"], "level": level, "chapter": r["chapter"], "title": r["title"],
                         "sourceFile": cache[r["chapter"]]["file"], "sourceSha256": cache[r["chapter"]]["sha256"],
                         "start": r["start"], "end": {"pdfPage": r["end"]["pdfPage"], "bodyLine": r["end"]["bodyLine"]},
                         "bodyLines": len(lines), "bodyFile": f"inspection/bodies/{name}",
                         "counts": {k: len(v) for k, v in cat.items()}, "catalogue": cat})
    # chapter end matter (unnumbered): from line after last section's end to file end
    for c in misc["chapters"]:
        ch = c["chapter"]
        last = [s for s in ext["sections"] if s["chapter"] == ch][-1]
        b = cache[ch]["bodies"]
        st = {"pdfPage": last["end"]["pdfPage"], "bodyLine": last["end"]["bodyLine"] + 1}
        if st["bodyLine"] >= len(b[st["pdfPage"] - 1]):
            st = {"pdfPage": st["pdfPage"] + 1, "bodyLine": 0}
        en = {"pdfPage": len(b), "bodyLine": len(b[-1]) - 1}
        lines = cut(ch, st, en)
        name = f"{ch}.END_MATTER.txt"
        with open(os.path.join(OUT, "bodies", name), "w") as fh:
            fh.write("\n".join(f"[p{p}:{li}] {t}" for p, li, t in lines) + "\n")
        cat = catalogue(lines)
        markers = [{"pdfPage": p, "bodyLine": li, "text": t.strip()[:80]} for p, li, t in lines
                   if re.match(r"^\s*(Miscellaneous Examples|Miscellaneous Exercise|Summary|Historical Note)\b", t, re.I)]
        segs.append({"id": f"{ch}.END_MATTER", "level": "unnumbered", "chapter": ch, "title": "chapter end matter",
                     "sourceFile": cache[ch]["file"], "sourceSha256": cache[ch]["sha256"], "start": st, "end": en,
                     "bodyLines": len(lines), "bodyFile": f"inspection/bodies/{name}", "markers": markers,
                     "counts": {k: len(v) for k, v in cat.items()}, "catalogue": cat})
    doc = {"generatedBy": GEN, "segments": segs,
           "totals": {lv: sum(1 for s in segs if s["level"] == lv) for lv in ("section", "subsection", "unnumbered")}}
    with open(os.path.join(OUT, "CLASS12_SECTION_BODIES.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps(doc["totals"]))
    for s in segs:
        if s["level"] == "section":
            c = s["counts"]
            print(f"{s['id']:6} L{s['bodyLines']:4} def{c['definition']} thm{c['theorem']} ex{c['example']:2} exer{c['exercise']} fig{c['figure']:2} note{c['note']}  {s['title'][:40]}")


if __name__ == "__main__":
    main()
