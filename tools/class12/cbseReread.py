#!/usr/bin/env python3
"""v0.84.0-c12.10 — re-read the archived CBSE 041 2026-27 syllabus from its bytes.

Parses class12-source/pdfs/Maths_SecP2_2026-27.pdf and writes
CLASS12_CBSE_REREAD.json:
  * Class XII units and marks, paper marks, internal-assessment split;
  * the topic list per unit, with each topic's scope text;
  * every page's class context, and every formative-only / project /
    excluded phrase with the page and class it sits under;
  * whether either NCERT appendix topic is named;
  * a word-level check of the checkpoint-112 extraction
    (CLASS12_CBSE_TOPIC_SCOPE.json) against the bytes.
Math glyphs are ignored in the word comparison (they are encoded differently
in print variants of the same document; see CLASS12_CBSE_SOURCE.json).
Usage (from repo root): python3 -I tools/class12/cbseReread.py
"""
import hashlib
import json
import os
import re
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
PDF = os.path.join(SRC, "pdfs", "Maths_SecP2_2026-27.pdf")
GEN = "tools/class12/cbseReread.py (checkpoint 118, c12.10)"

# Read from the rendered page, not from text extraction: the stacked fractions
# come out of pdftotext scrambled (and the browser-print variant drops them).
VISUAL_CORRECTIONS = [{"topic": "Integrals", "page": 8, "evidence": "rendered page 8 of the archived Word export (checkpoint 118); text extraction scrambles the stacked fractions", "standardIntegralForms": ["∫ dx/(x²±a²)", "∫ dx/√(x²±a²)", "∫ dx/√(a²−x²)", "∫ dx/(ax²+bx+c)", "∫ dx/√(ax²+bx+c)", "∫ (px+q)/(ax²+bx+c) dx", "∫ (px+q)/√(ax²+bx+c) dx", "∫ √(a²±x²) dx", "∫ √(x²−a²) dx", "∫ √(ax²+bx+c) dx"]}]


def page(n):
    return subprocess.run(["pdftotext", "-layout", "-f", str(n), "-l", str(n), PDF, "-"],
                          capture_output=True, check=True).stdout.decode("utf-8", "replace")


def words(t):
    return re.findall(r"[A-Za-z]{2,}|\d+", t)


def main():
    npages = int(re.search(r"^Pages:\s+(\d+)", subprocess.run(["pdfinfo", PDF], capture_output=True).stdout.decode(), re.M).group(1))
    pages = {i: page(i) for i in range(1, npages + 1)}
    # class context per page: the last "CLASS XI"/"CLASS XII" header seen so far
    ctx, cur = {}, None
    for i in range(1, npages + 1):
        for m in re.finditer(r"CLASS\s*[–-]?\s*(XII|XI)\b", pages[i]):
            cur = m.group(1)
        ctx[i] = cur
    # first header on a page decides that page when present
    for i in range(1, npages + 1):
        m = re.search(r"CLASS\s*[–-]?\s*(XII|XI)\b", pages[i])
        if m and pages[i].find(m.group(0)) < 400:
            ctx[i] = m.group(1)
    xii_pages = [i for i in pages if ctx[i] == "XII"]
    xii = "\n".join(pages[i] for i in xii_pages)

    # units table
    units = []
    for m in re.finditer(r"^\s*(I|II|III|IV|V|VI)\.\s+([A-Za-z][A-Za-z \-]+?)\s*(\d{2})?\s*$", xii, re.M):
        units.append({"unit": m.group(1), "title": re.sub(r"\s+", " ", m.group(2)).strip(), "marks": int(m.group(3)) if m.group(3) else None})
    # marks may sit on the next line in the layout
    lines = [l for l in xii.splitlines() if l.strip()]
    for u in units:
        if u["marks"] is None:
            for k, l in enumerate(lines):
                if re.match(r"^\s*%s\.\s" % u["unit"], l):
                    nxt = lines[k + 1].strip()
                    if re.fullmatch(r"\d{2}", nxt):
                        u["marks"] = int(nxt)
                    break
    # topics: "Unit-X: ..." then "n. Title" then scope text
    topics = []
    unit_re = re.compile(r"^Unit-([IVX]+):\s*(.+)$")
    topic_re = re.compile(r"^\s*(\d)\.\s+([A-Z][A-Za-z \-]+)\s*$")
    cur_unit, cur_topic = None, None
    body_end = re.compile(r"QUESTION PAPER DESIGN")
    for l in xii.splitlines():
        if body_end.search(l):
            break
        s = l.strip()
        if not s:
            continue
        m = unit_re.match(s)
        if m:
            cur_unit = m.group(1); cur_topic = None; continue
        m = topic_re.match(l)
        if m and cur_unit:
            cur_topic = {"unit": cur_unit, "n": int(m.group(1)), "title": m.group(2).strip(), "scope": ""}
            topics.append(cur_topic); continue
        if cur_topic:
            cur_topic["scope"] += " " + s
    for t in topics:
        t["scope"] = re.sub(r"\s+", " ", t["scope"]).strip()
    # internal assessment
    ia = {}
    m = re.search(r"Periodic Tests[^\n]*?(\d+)\s*Marks", xii); ia["periodicTests"] = int(m.group(1)) if m else None
    m = re.search(r"Mathematics Activities\s*(\d+)\s*Marks", xii); ia["mathematicsActivities"] = int(m.group(1)) if m else None
    m = re.search(r"any\s+(\d+)\s+activities", xii); ia["activitiesRequired"] = int(m.group(1)) if m else None
    ia["activitySource"] = "NCERT Laboratory Manual" if "Laboratory Manual" in xii else None
    split = re.findall(r"\s(record\s+keeping|year end test|Viva-voce)[^\n]*?(\d)\s*marks", xii, re.I)
    ia["activityWeightage"] = {a.lower(): int(b) for a, b in split}
    # policy phrases by page and class
    policy = []
    for i, t in pages.items():
        for m in re.finditer(r"[^\n]*(formativ|project|exclud|deleted|not be assessed|only for reading)[^\n]*", t, re.I):
            policy.append({"page": i, "class": ctx[i], "text": re.sub(r"\s+", " ", m.group(0)).strip()})
    appendix_named = {k: bool(re.search(k, "\n".join(pages.values()), re.I))
                      for k in ("proofs? in mathematics", "mathematical modell?ing", "appendix")}
    # compare with checkpoint-112 extraction
    rec = json.load(open(os.path.join(SRC, "CLASS12_CBSE_TOPIC_SCOPE.json")))
    # Prose only: words of 3+ ASCII letters. No math token qualifies, so the
    # comparison is immune to how a variant encodes formulae; the formulae are
    # checked visually instead (VISUAL_CORRECTIONS).
    def prose(t):
        return " ".join(re.findall(r"[A-Za-z]{3,}", t))
    xw = prose(xii)
    cmp = []
    for u in rec["units"]:
        for t in u["topics"]:
            ws = prose(t["scope"])
            cmp.append({"unit": u["unit"], "topic": t.get("topic") or t.get("title"),
                        "recordedScopeWordsFoundContiguously": ws in xw})
    out = {
        "generatedBy": GEN,
        "source": {"file": "class12-source/pdfs/Maths_SecP2_2026-27.pdf", "sha256": hashlib.sha256(open(PDF, "rb").read()).hexdigest(), "pdfPages": npages},
        "pageClassContext": ctx, "classXIIPages": xii_pages,
        "paperMarks": int(re.search(r"Max\.\s*Marks:\s*(\d+)", xii).group(1)),
        "internalAssessmentMarks": int(re.search(r"INTERNAL ASSESSMENT\s+(\d+)\s*MARKS", xii).group(1)),
        "units": units, "unitMarksTotal": sum(u["marks"] or 0 for u in units),
        "topics": topics, "topicCount": len(topics),
        "internalAssessment": ia,
        "policyPhrases": policy,
        "classXIIPolicyPhrases": [p for p in policy if p["class"] == "XII"],
        "appendixTopicsNamed": appendix_named,
        "checkpoint112ExtractionCheck": cmp,
        "visualCorrections": VISUAL_CORRECTIONS,
        "noChapterWeightage": bool(re.search(r"No chapter wise weightage", xii)),
    }
    with open(os.path.join(SRC, "CLASS12_CBSE_REREAD.json"), "w") as fh:
        json.dump(out, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({"units": [(u["unit"], u["marks"]) for u in units], "topics": len(topics),
                      "paper": out["paperMarks"], "ia": out["internalAssessmentMarks"], "iaSplit": ia,
                      "xiiPolicy": out["classXIIPolicyPhrases"], "allPolicy": [(p["page"], p["class"]) for p in policy],
                      "appendixNamed": appendix_named,
                      "extractionMismatches": [c for c in cmp if not c["recordedScopeWordsFoundContiguously"]]}, indent=1))


if __name__ == "__main__":
    main()
