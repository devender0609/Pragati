"""c12.25 (checkpoint 133, brief §22): structural negative controls for the II.2#05 satisfaction rule.

Runs on IN-MEMORY copies of the generated records; reads files, writes nothing (prints JSON to stdout). Each control
plants one defect and reports whether the structural rule (authoringObligations.satisfaction_ok and
buildDecomposition.obligation_disposition_ok) still accepts the claim. Content-level defects (a false rule in prose,
a removed example whose ID is still cited, deleted instruction) are tested in v0840C1225Lessons with the TS evidence
validator; defects of teaching quality are reported there as requiring review.
Usage: python3 -I tools/class12/c1225ObligationNegativeControls.py
"""
import copy
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import authoringObligations as AO  # noqa: E402
import buildDecomposition as BD  # noqa: E402

SRC = os.path.join(HERE, "..", "..", "class12-source")
led = json.load(open(os.path.join(SRC, "CLASS12_PILOT_ARTIFACT_LEDGER.json"), encoding="utf-8"))
rec = json.load(open(os.path.join(SRC, "inspection", "CLASS12_OBLIGATION_SATISFACTION_C132.json"), encoding="utf-8"))["dispositions"]["II.2#05"]
obl = next(o for o in json.load(open(os.path.join(SRC, "CLASS12_AUTHORING_OBLIGATIONS.json"), encoding="utf-8"))["obligations"] if o["requirementId"] == "II.2#05")
row = {"partialChildren": obl["partialChildren"]}
art_of = lambda L, i: next((a for a in L["artifacts"] if a["contentArtifactId"] == i), None)


def both(x, L, o):
    return {"generatorAccepts": AO.satisfaction_ok(x, art_of(L, x["artifactId"]), row), "validatorAccepts": BD.obligation_disposition_ok(o, L)}


out = {"baseline": both(rec, led, obl), "controls": []}


def control(name, fn):
    x, L, o = copy.deepcopy(rec), copy.deepcopy(led), copy.deepcopy(obl)
    fn(x, L, o)
    r = both(x, L, o)
    out["controls"].append({"control": name, **r, "detected": not (r["generatorAccepts"] and r["validatorAccepts"])})


def unrelated(x, L, o):
    x["artifactId"] = "ncert_lemh1_s3_7_invertible_lesson"
    o["satisfiedBy"]["artifactId"] = "ncert_lemh1_s3_7_invertible_lesson"


def drop_ledger_item(item):
    def f(x, L, o):
        for ob in art_of(L, x["artifactId"])["objectives"]:
            for k in ("workedExamples", "checks"):
                ob[k] = [i for i in (ob.get(k) or []) if i != item]
    return f


def strip_child(x, L, o):
    for ob in art_of(L, x["artifactId"])["objectives"]:
        ob["requirements"] = [q for q in ob.get("requirements") or [] if q != x["child"]]


def human(x, L, o):
    x["humanReviewed"] = True
    o["satisfiedBy"]["humanReviewed"] = True


control("satisfaction evidence pointed at an unrelated artifact (Chapter 3 invertible lesson)", unrelated)
control("cited singular consistent example det06.we3 removed from the artifact", drop_ledger_item("det06.we3"))
control("cited singular inconsistent example det06.we2 removed from the artifact", drop_ledger_item("det06.we2"))
control("cited student check det06.g3 removed from the artifact", drop_ledger_item("det06.g3"))
control("obligation child II.2#05.c no longer carried by any objective", strip_child)
control("record claims human review", human)
out["allDetected"] = all(c["detected"] for c in out["controls"])
print(json.dumps(out, indent=1, ensure_ascii=False))
