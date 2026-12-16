#!/usr/bin/env python3
"""v0.84.0-c12.12 — durable future-authoring obligation ledger (checkpoint 120 §9).

Every CBSE requirement the atomic audit records as PARTIAL_SOURCE_MATCH stays in
REQUIRED instructional scope; the NCERT text treats it more thinly than the
syllabus wording, so future Learn authoring must supply what is missing. Nothing
here claims that any lesson already satisfies an obligation.
Usage (from repo root): python3 -I tools/class12/authoringObligations.py
"""
import json
import re
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decompositionUnits as DU  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
GEN = "tools/class12/authoringObligations.py (checkpoint 120, c12.12; dispositions c121; unit assignment c122)"
LABEL = {"II.2#05": "singular-system worked example", "III.4#02": "parabola-related area application",
         "IV.1#03": "parallel-vector reasoning", "IV.1#08": "external division using vectors"}
SOURCE_CHECK = {  # what the full page reading of checkpoint 120 confirmed
 "II.2#05": "chapter 4 pages read in full: §4.6 decides |A| = 0 cases in prose; no worked example of a singular system appears",
 "III.4#02": "chapter 8 pages read in full: the parabola appears only in Exercise 8.1 Q4 (y² = 4x, folio 296) and Miscellaneous Exercise Q1; no worked parabola area example",
 "IV.1#03": "chapter 10 folio 349 (Remark (i)): collinearity b⃗ = λa⃗ and component ratios are taught; 'parallel' is not treated as its own idea",
 "IV.1#08": "chapter 10 folio 353: external division 'We leave it to the reader as an exercise to verify' (ERR-08)"}


def missing_evidence_items(x, art):
    """c12.25 (checkpoint 133): every worked example or check the satisfaction record cites (ids such as det06.we3, det06.g2)
    must still be listed by one of the artifact's objectives in the generated ledger. Structural only: it proves the cited
    items exist and are attached to objectives, not that they teach well (that is instructional review)."""
    listed = set()
    for o in (art or {}).get("objectives", []):
        listed.update(o.get("workedExamples") or [])
        listed.update(o.get("checks") or [])
    cited = set()
    for v in (x.get("evidence") or {}).values():
        if isinstance(v, list):
            cited.update(i for i in v if re.match(r"^[a-z0-9]+\.(we|g|i)\d+$", i))
    return sorted(cited - listed)


def satisfaction_ok(x, art, r):
    """The whole structural rule for leaving OPEN (shared with the c12.25 negative-control harness)."""
    carries = art is not None and any(x["child"] in (o.get("requirements") or []) for o in art.get("objectives", []))
    return bool(art) and x["unitId"] in art["canonicalUnitIds"] and art.get("reviewStatus") == "authored_draft" and carries \
        and x["child"] in [c["child"] for c in r["partialChildren"]] and not x["humanReviewed"] and not x["published"] \
        and not missing_evidence_items(x, art)


def main():
    aud = json.load(open(os.path.join(SRC, "CLASS12_ATOMIC_AUDIT.json")))
    rows = []
    for p in aud["parents"]:
        if p["status"] == "SUBSTANTIVE_SOURCE_MATCH":
            continue
        kids = [c for c in aud["children"] if c["parent"] == p["parent"] and c["status"] != "SUBSTANTIVE_SOURCE_MATCH"]
        rows.append({"requirementId": p["parent"], "label": LABEL.get(p["parent"]), "parentStatus": p["status"],
                     "partialChildren": [{"child": c["child"], "status": c["status"], "rationale": c["rationale"],
                                          "teach": c.get("teach"), "practice": c.get("practice")} for c in kids],
                     "instructionalScope": "REQUIRED_CORE",
                     "notOptionalEnrichment": True,
                     "obligation": "future Learn authoring must teach the missing component explicitly",
                     "satisfiedBy": None,
                     "status": "OPEN_AUTHORING_OBLIGATION",
                     "sourceCheckC1212": SOURCE_CHECK.get(p["parent"])})
    # c12.24 (checkpoint 132): an obligation leaves OPEN only through an inspected, artifact-specific record, and only
    # if the generated ledger shows that artifact teaching the owning unit as a draft with an objective carrying the child.
    sat_path = os.path.join(SRC, "inspection", "CLASS12_OBLIGATION_SATISFACTION_C132.json")
    led_path = os.path.join(SRC, "CLASS12_PILOT_ARTIFACT_LEDGER.json")
    SAT = json.load(open(sat_path, encoding="utf-8"))["dispositions"] if os.path.exists(sat_path) else {}
    LED = json.load(open(led_path, encoding="utf-8")) if os.path.exists(led_path) else {"artifacts": []}
    for r in rows:
        x = SAT.get(r["requirementId"])
        if not x:
            continue
        art = next((a for a in LED["artifacts"] if a["contentArtifactId"] == x["artifactId"]), None)
        if satisfaction_ok(x, art, r):
            r["status"] = "SATISFIED_IN_DRAFT_AUTHORING"
            r["satisfiedBy"] = {"artifactId": x["artifactId"], "unitId": x["unitId"], "child": x["child"],
                                "evidenceRecord": "inspection/CLASS12_OBLIGATION_SATISFACTION_C132.json",
                                "inspection": "AI instructional inspection (not human review)",
                                "humanReviewed": False, "published": False}
    disp = json.load(open(os.path.join(SRC, "inspection", "CLASS12_OBLIGATION_DISPOSITIONS_INPUT.json"), encoding="utf-8"))
    rr = json.dumps(json.load(open(os.path.join(SRC, "CLASS12_CBSE_REREAD.json"), encoding="utf-8")), ensure_ascii=False)
    if sorted(disp["dispositions"]) != sorted(r["requirementId"] for r in rows):
        raise SystemExit("obligation dispositions do not match the obligations")
    for r in rows:
        x = disp["dispositions"][r["requirementId"]]
        if x["syllabusQuote"] not in rr:
            raise SystemExit("syllabus quote not found verbatim in CLASS12_CBSE_REREAD.json: %s" % r["requirementId"])
        if x["gapKind"] not in disp["gapKindVocabulary"]:
            raise SystemExit("unknown gapKind")
        r["dispositionC1213"] = {k: x[k] for k in ("syllabusTopic", "syllabusQuote", "syllabusReading", "sourceTreatment",
                                                    "gapKind", "cbseExplicit", "decisionQuestion")}
        r["dispositionC1213"]["syllabusQuoteVerified"] = True
        if x.get("ownerDecision"):
            r["dispositionC1213"]["ownerDecision"] = x["ownerDecision"]
        kids = [c["child"] for c in r["partialChildren"]]
        r["assignedUnits"] = sorted(u["id"] for u in DU.UNITS if set(u["cbse"]) & set(kids))
        if not r["assignedUnits"]:
            raise SystemExit("obligation %s has no unit" % r["requirementId"])
        r["assignmentRule"] = "the unit that owns the partially matched CBSE child; the obligation stays OPEN until a future authored artifact teaches it"
        if x.get("statusWhileUndecided"):
            r["dispositionC1213"]["statusWhileUndecided"] = x["statusWhileUndecided"]
    doc = {"generatedBy": GEN, "count": len(rows),
           "gapKinds": {k: sum(1 for r in rows if r["dispositionC1213"]["gapKind"] == k) for k in disp["gapKindVocabulary"]},
           "rule": "A partially treated official requirement remains required scope; it is never hidden under OPTIONAL_ENRICHMENT and no lesson is claimed to satisfy it.",
           "obligations": rows}
    with open(os.path.join(SRC, "CLASS12_AUTHORING_OBLIGATIONS.json"), "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(doc["count"], [r["requirementId"] for r in rows])


if __name__ == "__main__":
    main()
