"""v0.84.0-c12.12 — loader for the authored page readings (checkpoint 120).

inspection/readings/chNN.json, backmatter.json and reference.json are AUTHORED
evidence: each chapter page was rendered (120 dpi, crops at 220–300 dpi where a
reading says so) and read in full. Generators consume them; nothing here
generates readings. A page counts as read only if it has an entry with a
non-empty 'meaning'.
"""
import json
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RD = os.path.join(ROOT, "class12-source", "inspection", "readings")
FAMILY_KEY = {"INVERSE_SUPERSCRIPT": "INV", "FLATTENED_EXPONENT": "EXP", "MATRIX_OR_DETERMINANT_ARRAY": "MAT",
              "STACKED_FRACTION_OR_LEIBNIZ": "FRAC", "PRIME_DERIVATIVE": "PRIME", "INTEGRAL_WITH_LIMITS": "INT",
              "RADICAL_OR_SQUARE_FORM": "RAD", "VECTOR_ARROW_HAT": "VEC", "PIECEWISE_BRACE": "PIECE",
              "GREATEST_INTEGER_BRACKET": "GIF", "CONDITIONAL_PROBABILITY_BAR": "COND", "COMPOSITION_RING": "COMP",
              "LIMIT_SUBSCRIPT": "LIM"}


def chapters():
    """{chapter: {'file', 'renderDpi', 'pages': {int: entry}, ...}}"""
    out = {}
    for c in range(1, 14):
        p = os.path.join(RD, "ch%02d.json" % c)
        if os.path.exists(p):
            d = json.load(open(p))
            d["pages"] = {int(k): v for k, v in d["pages"].items()}
            out[c] = d
    return out


def backmatter():
    return json.load(open(os.path.join(RD, "backmatter.json")))


def reference():
    return json.load(open(os.path.join(RD, "reference.json")))


def page_layouts(entry):
    """{layoutId: description} from both recording styles used in the readings"""
    out = dict(entry.get("layouts", {}))
    for s in entry.get("uncaptionedVisuals", []):
        m = re.match(r"(L-[A-Z0-9.]+)\s*(.*)$", s)
        if m:
            out.setdefault(m.group(1), m.group(2).strip(" :—-") or s)
    return out


def findings(entry):
    return list(entry.get("findings", []))


def err_ids(text):
    return ["ERR-%02d" % int(x) for x in re.findall(r"ERR-(\d+)", text)]
