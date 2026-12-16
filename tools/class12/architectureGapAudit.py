#!/usr/bin/env python3
"""v0.84.0-c12.11 — preliminary architecture gap audit (brief §20). No models are implemented.

Each Class XII capability is classed REUSABLE | EXTENDABLE | NEW_MODEL_REQUIRED | UNRESOLVED.
REUSABLE and EXTENDABLE must name existing exports; the build checks every named
export really exists in the named file (so the evidence cannot go stale silently).
Catalogue/starter-data text mentioning a topic is NOT counted as a model.
Usage (from repo root): python3 -I tools/class12/architectureGapAudit.py
"""
import json
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CUR = os.path.join(ROOT, "src", "curriculum")
OUT = os.path.join(ROOT, "class12-source", "CLASS12_ARCHITECTURE_GAP_AUDIT.json")
GEN = "tools/class12/architectureGapAudit.py (checkpoints 119–120, c12.11–c12.12)"

R, E, N, U = "REUSABLE", "EXTENDABLE", "NEW_MODEL_REQUIRED", "UNRESOLVED"
CAP = [
 ("sets as domains/codomains", ["1.2", "1.3"], R, {"setTheory.ts": ["MathSet", "ExplicitSet", "IntervalSet"]}, ""),
 ("relation properties: reflexive, symmetric, transitive, equivalence classes", ["1.2"], E,
  {"relationsFunctions.ts": ["Relation", "validateRelation", "cartesianProduct"]}, "Relation exists; no property predicates or class partition"),
 ("one-one / onto / bijective; inverse of a function", ["1.3", "1.4"], E,
  {"relationsFunctions.ts": ["checkFunction", "isManyToOne", "rangeIsProperSubsetOfCodomain", "compose"]}, "isManyToOne and range ⊂ codomain exist; inverse construction absent"),
 ("principal-value branches of inverse trigonometric functions", ["2.2"], E,
  {"circularFunctions.ts": ["FunctionName", "FUNCTION_NAMES"]}, "six circular functions modelled; restricted branches and inverse values absent"),
 ("matrices: order, types, equality, operations, transpose, symmetric/skew", ["3.2", "3.3", "3.4", "3.5", "3.6", "3.7"], N, {}, "no MATRIX type in src/curriculum (mentions are catalogue text)"),
 ("determinants, minors, cofactors, adjoint, inverse", ["4.2", "4.4", "4.5"], N, {}, "no determinant model"),
 ("area of a triangle by determinant", ["4.3"], E, {"coordinateSpace.ts": ["point3D"], "straightLine.ts": ["Line"]}, "points/lines exist; determinant needed (depends on the new matrix model)"),
 ("consistency and solution of AX = B", ["4.6"], E, {"linearSystem.ts": ["LinearSystem", "Consistency"]}, "consistency vocabulary exists for 2-variable systems; matrix method absent"),
 ("continuity at a point / on a set", ["5.2"], E, {"limits.ts": ["oneSidedLimit", "LimitResult"]}, "one-sided limits exist; continuity judgement and piecewise functions to add"),
 ("chain, implicit, inverse-trig, log, parametric, second derivatives", ["5.3", "5.4", "5.5", "5.6", "5.7"], E,
  {"derivative.ts": ["chainRule", "productRule", "quotientRule", "DerivativeRule"]}, "rules engine exists; implicit/parametric/higher-order absent"),
 ("exp and log functions", ["5.4"], R, {"relationsFunctions.ts": ["exponentialFunction", "logarithmicFunction"]}, ""),
 ("greatest integer function", ["5.2"], R, {"relationsFunctions.ts": ["greatestIntegerFunction"]}, ""),
 ("monotonicity, critical points, extrema tests", ["6.3", "6.4"], N, {}, "no sign-chart or extremum model; derivative.ts gives derivatives only"),
 ("rates of change", ["6.2"], E, {"derivative.ts": ["derivativeAt"]}, "pointwise derivative exists; units/related-rates framing absent"),
 ("indefinite integration (antiderivative families + C)", ["7.2", "7.3", "7.4", "7.5", "7.6"], N, {}, "no integral model"),
 ("definite integrals, FTC, properties", ["7.7", "7.8", "7.9", "7.10"], N, {}, ""),
 ("area under simple curves", ["8.2"], N, {}, "needs integral model + region geometry"),
 ("differential equations: order, degree, solutions, three methods", ["9.2", "9.3", "9.4"], N, {}, "no model"),
 ("free vectors, components, section formula", ["10.2", "10.3", "10.4", "10.5"], E,
  {"coordinateSpace.ts": ["Point3D", "sectionPoint3D", "distance3D"]}, "3-D points and internal section exist; vectors as free objects absent"),
 ("dot product, projection, cross product", ["10.6"], N, {}, "no vector products"),
 ("lines in space: DCs/DRs, equations, angle, shortest distance", ["11.2", "11.3", "11.4", "11.5"], N, {}, "3-D points exist (coordinateSpace.ts) but no line object"),
 ("linear programming: feasible region, corner points, unbounded/infeasible", ["12.2"], E,
  {"inequality.ts": ["HalfPlane", "InequalitySystem", "systemContains", "testPoint"]}, "half-planes and systems exist; objective, corners, boundedness absent"),
 ("probability base: rational probabilities, events, complements, partitions", ["13.2", "13.5"], R,
  {"sampleSpace.ts": ["Rational", "Event", "complement", "partitionsSampleSpace"], "probabilitySpace.ts": ["andEvent", "orEvent", "additionRule"]}, ""),
 ("conditional probability, independence, total probability, Bayes", ["13.2", "13.3", "13.4", "13.5"], E,
  {"probabilitySpace.ts": ["andEvent", "complementRule"]}, "joint events exist; conditional/Bayes absent"),
 ("visual types: shaded area, feasible region, vector/3-D, tree, Venn", ["2.2", "6.4", "8.2", "10", "11", "12.2", "13"], E,
  {"visualSpecification.ts": ["VISUAL_TYPES", "VisualPurpose"]}, "graph, coordinate_plane, number_line, data_table exist; the listed Class XII types do not"),
 ("notation nodes INVERSE vs POWER, ROOT, DERIVATIVE(order), INTEGRAL(limits), VECTOR (CLASS12_NOTATION_INVENTORY)", ["all"], N,
  {"relationsFunctions.ts": ["RealFunctionContract", "RealFunction"], "../components/common/MathText.tsx": ["MathText"]},
  "c12.12 investigation: no shared expression/notation model exists. Functions carry their formula only as a display string ('rule'/'name') beside numeric closures (evaluate, inDomain); MathText renders LaTeX strings with KaTeX and holds no semantics. The KaTeX renderer is reusable for DISPLAY; the semantic distinctions the notation inventory requires (inverse vs power, radical extent, derivative order, integral limits, vector vs scalar, conditioning bar) need a new model. Was UNRESOLVED in c12.11."),
 ("unit-to-lesson decomposition approach", ["all"], U, {}, "depends on the Class XI human-review gate (AWAITING_HUMAN_REVIEW); a BLOCKING outcome would change it"),
]


def main():
    rows, bad = [], []
    for name, secs, cls, ev, note in CAP:
        found = {}
        for f, syms in ev.items():
            src = open(os.path.join(CUR, f)).read()
            for s in syms:
                ok = bool(re.search(r"^export (?:interface|type|function|const|class) %s\b" % re.escape(s), src, re.M))
                found.setdefault(f, {})[s] = ok
                if not ok:
                    bad.append((f, s))
        if cls in (R, E, N) and name.startswith("notation") and not ev:
            bad.append((name, "no code evidence"))
        if cls in (R, E) and not ev:
            bad.append((name, "no code evidence"))
        rows.append({"capability": name, "sections": secs, "class": cls, "codeEvidence": found, "note": note or None})
    if bad:
        raise SystemExit(f"EVIDENCE NOT FOUND: {bad}")
    tradeoffs = {
        "recordedAt": "checkpoint 121",
        "implementsNothing": True,
        "decided": True,
        "decidedIn": "checkpoint 122 (option HYBRID; the record of checkpoint 121 was undecided)",
        "question": "How should the 10 NEW_MODEL_REQUIRED capabilities (and the notation-node capability in particular) be modelled?",
        "evidenceFromInspection": [
            "the c121 errata show defects that only a semantic model would catch: inverted operator in the skew-lines formula (ERR-49), "
            "missing integral sign in an integrating factor (ERR-33), C outside the factor (ERR-32), sign errors in an identity (ERR-47), "
            "vectors equated to scalars (ERR-39, ERR-40, ERR-42), inverse vs reciprocal and prime vs superscript (ERR-22)",
            "notation is verified at (page, family) granularity only; no expression-level identity exists yet (CLASS12_NOTATION_INVENTORY.json evidenceContract)"],
        "options": [
            {"option": "SHARED_TYPED_EXPRESSION_ARCHITECTURE",
             "what": "one typed expression tree (POWER, INVERSE, ROOT, DERIVATIVE(order, wrt), INTEGRAL(var, lower?, upper?), VECTOR/SCALAR, MATRIX(m, n), PIECEWISE, COND_PROB …) shared by every chapter",
             "for": ["one validator catches type errors such as vector = scalar across Chapters 10–11 and 4", "notation hazards (13 families) map onto node types once",
                     "consistent rendering and checking for practice later"],
             "against": ["largest up-front design; risk of over-generalising before any Class XII lesson exists",
                         "every existing narrow contract (relationsFunctions.ts, circularFunctions.ts …) would need adapters"],
             "risk": "schedule: blocks all Class XII modelling on one design"},
            {"option": "NARROW_SEMANTIC_MODELS",
             "what": "a separate small model per capability (matrix arithmetic, antiderivative family + C, line-in-space, Bayes tree …), as earlier classes did",
             "for": ["matches the existing code style (EXTENDABLE capabilities extend in place)", "each model can be finished and tested independently"],
             "against": ["cross-chapter notation rules (inverse vs reciprocal, vector vs scalar) are re-implemented in each model",
                         "no single place enforces the type distinctions the errata show are error-prone"],
             "risk": "drift between models; the same defect class caught in one chapter and missed in another"},
            {"option": "HYBRID",
             "what": "a minimal shared notation/type core (scalar, vector, matrix, function, operator nodes and their invariants) plus narrow capability models that use it",
             "for": ["type distinctions enforced once where the errata cluster", "capability models stay small and incremental"],
             "against": ["the boundary of the shared core must be decided and defended", "two layers to maintain"],
             "risk": "core creep toward the full shared architecture"}],
        "ownerDecisionNeeded": "choose one option (or another) before any Class XII mathematical model is implemented; nothing is implemented in checkpoint 121",
        "ownerDecisionC1214": {"selected": "HYBRID_TYPED_EXPRESSION_CORE_AND_DOMAIN_SPECIFIC_SEMANTIC_MODELS",
                               "decidedAt": "checkpoint 122 owner brief, section 1",
                               "meaning": "a small, incrementally developed shared typed expression core alongside domain-specific models; preserve proven existing semantic infrastructure",
                               "status": "DESIGN_DIRECTION_ONLY", "implemented": False,
                               "notAuthorized": "no expression engine, matrix model, calculus model or other semantic model is implemented in checkpoint 122",
                               "requirementsMap": "CLASS12_ARCHITECTURE_REQUIREMENTS_MAP.json (decomposition-linked, preliminary)"},
        "unitToLesson": "the UNRESOLVED capability 'unit-to-lesson decomposition approach' stays UNRESOLVED (policy question C12-Q4 stays OPEN)"}
    doc = {"generatedBy": GEN, "status": "PRELIMINARY", "implementsNothing": True,
           "semanticArchitectureTradeoffsC1213": tradeoffs,
           "changesC1212": [{"capability": "notation nodes", "from": "UNRESOLVED", "to": "NEW_MODEL_REQUIRED",
                             "evidence": "src/curriculum/relationsFunctions.ts RealFunctionContract (rule as string); src/components/common/MathText.tsx (display-only KaTeX)"}],
           "counts": {c: sum(1 for r in rows if r["class"] == c) for c in (R, E, N, U)}, "capabilities": rows}
    with open(OUT, "w") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(doc["counts"])


if __name__ == "__main__":
    main()
