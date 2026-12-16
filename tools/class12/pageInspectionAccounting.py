#!/usr/bin/env python3
"""v0.84.0-c12.11 — page-level inspection accounting (brief §18).

Six facts are recorded separately for every one of the 484 NCERT PDF pages and
are never collapsed into one 'inspected' flag:
  filePresent      — the file is on disk with the manifest digest;
  readable         — the page yields a text layer;
  textInspected    — CHAPTER_TEXT_SEGMENTED (assigned to a verified section/subsection
                     body and searched) | STRUCTURE_CLASSIFIED (back matter, by role) | NO;
  visualInspected  — LEGIBLE_RENDER (≥ 60 dpi, read) | CONTACT_SHEET (42 dpi, type and
                     purpose only) | NO;
  notationVerified — NOT_APPLICABLE (no hazardous family detected) | VERIFIED | NOT_VERIFIED;
  meaningInspected — EVIDENCED (a validated verbatim quote from this page backs a
                     recorded judgement) | NOT_EVIDENCED.
c12.12 (checkpoint 120): meaning inspection, visual inspection and notation
verification come from the authored page readings (inspection/readings). A
rendered page is NOT an inspected page: only a page with a reading counts.
Each page also gets a ROLE (instructional, optional enrichment, non-instructional
narrative inside a chapter, prelims, answers, blank notes) and the accounting
reconciles: instructional pages requiring meaning inspection + non-instructional
/reference pages accounted + unresolved = 484.
Usage (from repo root): python3 -I tools/class12/pageInspectionAccounting.py
"""
import hashlib
import json
import os
import re
import subprocess
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
import readingsLib as RL
import notationContract as NC  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
INS = os.path.join(SRC, "inspection")
PDF = os.path.join(SRC, "pdfs")
GEN = "tools/class12/pageInspectionAccounting.py (checkpoint 119, c12.11)"
LEGIBLE = {"lemh105.pdf": {1, 16}, "lemh201.pdf": {3, 29, 33}}
LEGIBLE_FOLIOS = {244, 247, 266, 267, 296}


INSTRUCTIONAL_ROLES = ("INSTRUCTIONAL_CHAPTER", "INSTRUCTIONAL_SUPPLEMENTARY", "OPTIONAL_ENRICHMENT_APPENDIX")
REFERENCE_ROLES = ("NON_INSTRUCTIONAL_PRELIMS", "REFERENCE_ANSWERS", "BLANK_NOTES_PAGE")
_RD = RL.chapters()
_BYFILE = {d["file"]: d for d in _RD.values()}
_BM = RL.backmatter()["files"]
_REF = RL.reference()["dispositions"]
_NOTA = None


def _range(spec):
    a, _, b = spec.partition("-")
    return range(int(a), int(b or a) + 1)


def role_of(f, p):
    if f in _BYFILE:
        e = _BYFILE[f]["pages"].get(p)
        if e and ("Non-instructional" in e.get("meaning", "") or e.get("nonInstructional")):
            return "NON_INSTRUCTIONAL_NARRATIVE", e, _BYFILE[f]["renderDpi"]
        return "INSTRUCTIONAL_CHAPTER", e, _BYFILE[f]["renderDpi"]
    for key, d in _BM.items():
        if key.split("#")[0] == f and str(p) in d["pages"]:
            role = "INSTRUCTIONAL_SUPPLEMENTARY" if "#" in key else "OPTIONAL_ENRICHMENT_APPENDIX"
            return role, d["pages"][str(p)], d["renderDpi"]
    for key, d in _REF.items():
        if key.split("#")[0] == f and p in _range(d["pages"]) and d["disposition"] in REFERENCE_ROLES:
            return d["disposition"], None, 30
    return "UNRESOLVED", None, 0


def notation_state(f, p):
    global _NOTA
    if _NOTA is None:
        _NOTA = {}
        for r in json.load(open(os.path.join(SRC, "CLASS12_NOTATION_INVENTORY.json")))["records"]:
            for o in r["occurrences"]:
                _NOTA.setdefault((r["file"], o["pdfPage"]), []).append(o["read"])
    v = _NOTA.get((f, p))
    if v is None:
        return "NOT_APPLICABLE"
    return "VERIFIED" if all(v) else "NOT_VERIFIED"


def main():
    man = json.load(open(os.path.join(SRC, "CLASS12_SOURCE_MANIFEST.json")))
    digests = {}
    def walk(o):
        if isinstance(o, dict):
            f = o.get("filename") or o.get("file")
            if isinstance(f, str) and f.endswith(".pdf") and "sha256" in o:
                digests[os.path.basename(f)] = o["sha256"]
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(man)
    ext = json.load(open(os.path.join(SRC, "CLASS12_SECTION_EXTENTS.json")))
    cons = json.load(open(os.path.join(SRC, "CLASS12_WHOLE_BOOK_CONSISTENCY.json")))
    start = {c["chapter"]: c["startFolio"] for c in cons["folioContinuity"]}
    chfile = {s["chapter"]: s["sourceFile"] for s in ext["sections"]}
    legible = {f: set(p) for f, p in LEGIBLE.items()}
    for fol in LEGIBLE_FOLIOS:
        ch = max(c for c in start if start[c] <= fol)
        legible.setdefault(chfile[ch], set()).add(fol - start[ch] + 1)
    vis = json.load(open(os.path.join(SRC, "CLASS12_VISUAL_INVENTORY.json")))
    contact = {}
    for r in json.load(open(os.path.join(INS, "CLASS12_RENDERED_PAGES.json")))["pages"]:
        (legible if r["tier"] == "LEGIBLE_RENDER" else contact).setdefault(r["file"], set()).add(r["pdfPage"])
    nota = json.load(open(os.path.join(SRC, "CLASS12_NOTATION_INVENTORY.json")))
    hazard, nver = {}, {}
    for r in nota["records"]:
        for p in r["pages"]:
            hazard.setdefault(r["file"], set()).add(p["pdfPage"])
        if r["status"] == "VISUALLY_VERIFIED":
            for p in r["renderedOccurrencePages"]:
                nver.setdefault(r["file"], set()).add(p)
    segs = json.load(open(os.path.join(INS, "CLASS12_SECTION_BODIES.json")))["segments"]
    segfile = {s["id"]: s["sourceFile"] for s in segs}
    text_pages = {}
    for s in segs:
        for ln in open(os.path.join(SRC, s["bodyFile"])):
            m = re.match(r"\[p(\d+):", ln)
            if m:
                text_pages.setdefault(s["sourceFile"], set()).add(int(m.group(1)))
    evid = {}
    for name in sorted(os.listdir(SRC)):
        if not name.endswith(".json") or name == "CLASS12_PAGE_INSPECTION_ACCOUNTING.json":
            continue
        def w(o):
            if isinstance(o, dict):
                at, q = o.get("at"), o.get("quote")
                if isinstance(at, str) and isinstance(q, str) and o.get("verified") is not False:
                    m = re.match(r"(\S+) p(\d+):\d+$", at)
                    if m and m.group(1) in segfile:
                        evid.setdefault(segfile[m.group(1)], set()).add(int(m.group(2)))
                for v in o.values():
                    w(v)
            elif isinstance(o, list):
                for v in o:
                    w(v)
        w(json.load(open(os.path.join(SRC, name))))
    files = sorted(f for f in os.listdir(PDF) if f.startswith("lemh"))
    rows, totals = [], {}
    for f in files:
        path = os.path.join(PDF, f)
        sha = hashlib.sha256(open(path, "rb").read()).hexdigest()
        txt = subprocess.run(["pdftotext", "-layout", path, "-"], capture_output=True, text=True).stdout.split("\f")
        n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", path], capture_output=True, text=True).stdout).group(1))
        chapter = f in text_pages
        for p in range(1, n + 1):
            page_text = txt[p - 1] if p - 1 < len(txt) else ""
            role, reading, dpi = role_of(f, p)
            meaning = bool(reading and NC.substantive(reading.get("meaning"), 15))
            r = {"file": f, "pdfPage": p,
                 "filePresent": digests.get(f) == sha,
                 "readable": bool(page_text.strip()),
                 "textInspected": "CHAPTER_TEXT_SEGMENTED" if p in text_pages.get(f, set()) else ("NO" if chapter else "STRUCTURE_CLASSIFIED"),
                 "role": role,
                 "visualInspected": ("READ_AT_%dDPI" % dpi) if meaning else ("CONTACT_SHEET_ROLE_CHECK" if role in REFERENCE_ROLES else "NO"),
                 "notationVerified": notation_state(f, p),
                 "meaningInspected": ("READ" if meaning else "NOT_READ") if role in INSTRUCTIONAL_ROLES + ("NON_INSTRUCTIONAL_NARRATIVE",) else "NOT_APPLICABLE_" + role,
                 "quoteEvidenced": p in evid.get(f, set())}
            rows.append(r)
            for k in ("filePresent", "readable", "textInspected", "role", "visualInspected", "notationVerified", "meaningInspected"):
                key = json.dumps(r[k]) if isinstance(r[k], bool) else r[k]
                totals.setdefault(k, {}).setdefault(key, 0)
                totals[k][key] += 1
    # c121: a reading keyed to a page the source file does not have is a wrong page id, never evidence
    npages = {}
    for r in rows:
        npages[r["file"]] = max(npages.get(r["file"], 0), r["pdfPage"])
    orphan = sorted({(f, p) for f, d in _BYFILE.items() for p in d["pages"] if p > npages.get(f, 0) or p < 1}
                    | {(k.split("#")[0], int(p)) for k, d in _BM.items() for p in d["pages"] if not (1 <= int(p) <= npages.get(k.split("#")[0], 0))})
    inst = [r for r in rows if r["role"] in INSTRUCTIONAL_ROLES]
    narr = [r for r in rows if r["role"] == "NON_INSTRUCTIONAL_NARRATIVE"]
    ref = [r for r in rows if r["role"] in REFERENCE_ROLES]
    unresolved = [(r["file"], r["pdfPage"]) for r in rows if r["role"] == "UNRESOLVED"
                  or (r["role"] in INSTRUCTIONAL_ROLES and r["meaningInspected"] != "READ")
                  or r["notationVerified"] == "NOT_VERIFIED" or not r["filePresent"]]
    den = {"instructionalPagesRequiringMeaningInspection": len(inst),
           "instructionalPagesMeaningInspected": sum(1 for r in inst if r["meaningInspected"] == "READ"),
           "nonInstructionalNarrativePagesReadAndAccounted": len(narr),
           "referenceOrNonInstructionalPagesAccounted": len(ref),
           "unresolvedPages": len(unresolved)}
    den["reconciles"] = den["instructionalPagesRequiringMeaningInspection"] + den["nonInstructionalNarrativePagesReadAndAccounted"] + den["referenceOrNonInstructionalPagesAccounted"] == len(rows)
    doc = {"generatedBy": GEN, "pages": len(rows), "files": len(files),
           "rule": "Six facts per page are kept distinct; a readable or rendered page is not an inspected page. Reference and blank pages are accounted by role and get no manufactured instructional evidence.",
           "denominators": den,
           "totals": totals,
           "chapterPagesWithoutSegmentText": [(r["file"], r["pdfPage"]) for r in rows if r["textInspected"] == "NO"],
           "unresolved": unresolved,
           "orphanReadings": orphan,
           "complete": den["reconciles"] and not unresolved and not orphan and den["instructionalPagesMeaningInspected"] == den["instructionalPagesRequiringMeaningInspection"],
           "rows": rows}
    with open(os.path.join(SRC, "CLASS12_PAGE_INSPECTION_ACCOUNTING.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({k: doc[k] for k in ("pages", "files", "denominators", "complete")}), doc["unresolved"][:10])


if __name__ == "__main__":
    main()
