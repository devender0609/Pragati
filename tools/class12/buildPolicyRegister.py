#!/usr/bin/env python3
"""v0.84.0-c12.11 — the single authoritative Class 12 policy register.

Generates class12-source/CLASS12_POLICY_REGISTER.json from:
  * OWNER_DECISIONS below (owner rulings, quoted with the checkpoint they came in);
  * CLASS12_POLICY_RESOLUTIONS.json (the checkpoint-118 evidence snapshot);
  * CLASS12_SOURCE_MANIFEST.json (live physical source status);
  * CLASS12_CBSE_REREAD.json (internal-assessment figures, read from the bytes);
  * history/ (superseded policy files, carried verbatim as per-question history).

Every current status is either an owner ruling or derived from a generated
record; none is typed independently of its evidence. The stale c108/c109
file lives on under history/ and is never read as current state.
Usage (from repo root): python3 -I tools/class12/buildPolicyRegister.py
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "class12-source")
HIST = os.path.join(SRC, "history")
GEN = "tools/class12/buildPolicyRegister.py (checkpoint 119, c12.11)"
CHECKPOINT = "119"

OWNER_DECISIONS = {
    "C12-Q6": {
        "decision": "CORE_LEARN_SOURCE_SET_COMPLETE — SUPPLEMENTARY_SOURCE_ACQUISITION_DEFERRED",
        "decidedAt": "checkpoint 119 owner brief, section 2",
        "coreLearnSourceSet": ["NCERT Mathematics Part I", "NCERT Mathematics Part II",
                               "their complete back matter", "official CBSE Mathematics 041 syllabus"],
    },
    "C12-Q8": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_CANONICAL_DECOMPOSITION_WITH_CLASS_11_REVIEW_DEFERRED",
        "decidedAt": "checkpoint 122 owner brief, section 1",
        "covers": ["canonical instructional decomposition", "decomposition verification"],
        "doesNotAuthorize": ["Class 12 Learn authoring", "implementation of semantic models", "Class 11 publication",
                             "fabricated human-review outcomes", "deployment"],
        "acceptedRisk": "a future BLOCKING Class 11 human-review outcome may require revisiting Class 12 decomposition or artifact-granularity decisions",
        "class11Gate": "remains AWAITING_HUMAN_REVIEW; not classified CLEAR, MANAGEABLE or BLOCKING",
    },
    "C12-Q7": {
        "decision": "REQUIRED — internal and external division using vectors stay in required Pragati Class 12 instructional scope as an "
                    "owner-approved conservative interpretation of the CBSE division-in-a-given-ratio requirement",
        "decidedAt": "checkpoint 122 owner brief, section 1",
        "support": "NCERT §10.5 Case II, Example 11 and Exercise 10.2",
        "notClaimed": "the CBSE syllabus does not explicitly name external division",
        "obligationPreserved": "IV.1#08 stays OPEN: a mathematically valid explanation or derivation must be authored, not just the formula",
    },
    "C12-Q9": {
        "decision": "HYBRID_TYPED_EXPRESSION_CORE_AND_DOMAIN_SPECIFIC_SEMANTIC_MODELS",
        "decidedAt": "checkpoint 122 owner brief, section 1",
        "scope": "architectural direction only: a small, incrementally developed shared typed expression core alongside domain-specific "
                 "models, preserving proven existing semantic infrastructure",
        "notAuthorized": "implementation of an expression engine, matrix model, calculus model or any other semantic model in checkpoint 122",
    },
    "C12-Q10": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT",
        "decidedAt": "checkpoint 124 owner brief, section 1",
        "authorizedUnits": ["C12-REL-05", "C12-MAT-01", "C12-MAT-02", "C12-MAT-03", "C12-MAT-04", "C12-VEC-01"],
        "covers": ["the minimum semantic models, Learn artifacts, representations, application integration and local verification for those six units"],
        "doesNotAuthorize": ["authoring of the remaining 80 Class 12 units", "publication", "deployment", "fabricated human-review outcomes"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from Class 11 human-review findings",
    },
    "C12-Q11": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_RELATIONS_AND_FUNCTIONS_COMPLETION",
        "decidedAt": "checkpoint 126 owner brief, section 1",
        "authorizedUnits": ["C12-REL-01", "C12-REL-02", "C12-REL-03", "C12-REL-04", "C12-REL-06"],
        "covers": ["the minimum mathematical semantic extensions, Learn artifacts, representations, application integration and verification for those five units",
                   "correcting the default public-build command", "improving the responsive representation in the existing C12-REL-05 artifact",
                   "planning, but not implementing, shared exact-number arithmetic consolidation"],
        "preserves": "the six-unit pilot of checkpoint 124 (C12-Q10)",
        "doesNotAuthorize": ["other Class 12 instructional units", "later matrix or vector operations", "calculus infrastructure",
                             "broad prior-grade refactoring", "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from Class 11 human-review findings",
    },
    "C12-Q12": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY",
        "decidedAt": "checkpoint 128 owner brief, section 1",
        "authorizedUnits": ["C12-ITF-01", "C12-ITF-02", "C12-ITF-03"],
        "covers": ["the minimum semantic infrastructure required by those three units",
                   "a controlled migration of coordinateGeometry rational operations to exactRational",
                   "a narrowly scoped exact-angle and radical-value representation",
                   "Learn artifact authoring, mathematical representations and renderer integration, and local verification"],
        "preserves": "the pilot (C12-Q10), the Chapter 1 batch (C12-Q11) and the checkpoint 127 hardening authorization",
        "doesNotAuthorize": ["other Class 12 instructional units", "broad radical migration across frozen grades",
                             "migration of the remaining ten independent arithmetic modules", "a universal symbolic expression engine",
                             "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q13": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY_HARDENING",
        "decidedAt": "checkpoint 129 owner brief, section 1",
        "authorizedUnits": [],
        "covers": ["targeted mathematical and instructional hardening of ITF-01, ITF-02 and ITF-03",
                   "verification and necessary correction of inverseTrig.ts",
                   "limited correction of the exact-angle and radical-value infrastructure",
                   "verification of the coordinateGeometry migration", "graph and table representation hardening",
                   "local application, browser and build verification"],
        "preserves": "every earlier authorization (C12-Q10, C12-Q11, C12-Q12 and the checkpoint 127 hardening authorization)",
        "doesNotAuthorize": ["additional canonical units", "migration of the remaining ten independent arithmetic modules",
                             "a project-wide radical redesign", "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q14": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION",
        "decidedAt": "checkpoint 130 owner brief, section 1",
        "authorizedUnits": ["C12-MAT-05", "C12-MAT-06", "C12-MAT-07", "C12-MAT-08", "C12-MAT-09"],
        "covers": ["minimum matrix semantic-model extensions required by those five units",
                   "narrowly scoped exact-arithmetic extensions",
                   "Learn artifact authoring and the required representations",
                   "local instructional, mathematical, browser and build verification"],
        "preserves": "every earlier authorization (C12-Q10, C12-Q11, C12-Q12, C12-Q13 and the checkpoint 127 hardening authorization)",
        "doesNotAuthorize": ["Chapter 4 Determinants", "determinant, adjugate, rank or linear-system solving", "unrelated matrix capabilities",
                             "a universal symbolic algebra system", "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q15": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING",
        "decidedAt": "checkpoint 131 owner brief, section 1",
        "authorizedUnits": [],
        "covers": ["mathematical hardening of the matrix semantic model", "exact-arithmetic verification and necessary corrections",
                   "targeted hardening of MAT-01 to MAT-09", "matrix representation and responsive-layout corrections",
                   "refinement of the Determinants architecture handoff", "local mathematical, instructional, browser and build verification"],
        "preserves": "every earlier authorization (C12-Q10 to C12-Q14 and the checkpoint 127 hardening authorization)",
        "doesNotAuthorize": ["additional canonical units", "Chapter 4 Determinants", "determinants, adjugates, inverse computation, rank or linear-system solving",
                             "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q16": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION",
        "decidedAt": "checkpoint 132 owner brief, sections 1-2",
        "authorizedUnits": ["C12-DET-01", "C12-DET-02", "C12-DET-03", "C12-DET-04", "C12-DET-05", "C12-DET-06", "C12-DET-07"],
        "covers": ["exact determinants of order one to three, minors, cofactors and adjugates", "exact singularity and inverse computation",
                   "triangle area and collinearity", "exact consistency classification of square systems of order two and three",
                   "unique-solution systems by X = A⁻¹B", "Learn artifacts and mathematical representations",
                   "local mathematical, instructional, browser and build verification"],
        "arithmeticDecisions": {"A_largeIntermediates": "exact BigInt-backed intermediates; a representable final result is never rejected because an intermediate is large; displayed quantities must be representable; nothing is rounded",
                                "B_irrationalEntries": "Rational-only numerical computation; definitions and proofs stay valid for real matrices; no irrational, polynomial or algebraic-number system",
                                "C_consistency": "a narrowly scoped exact elimination classifier for square systems of order two or three; DET-07 solving stays the inverse-matrix method; no rank curriculum"},
        "preserves": "every earlier authorization (C12-Q10 to C12-Q15 and the checkpoint 127 hardening authorization)",
        "doesNotAuthorize": ["general rank", "determinants of order four or more", "a general-purpose linear-algebra solver", "a universal symbolic algebra engine",
                             "removed determinant-property curriculum", "any later Class 12 unit", "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q17": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_HARDENING",
        "decidedAt": "checkpoint 133 owner brief, section 1",
        "authorizedUnits": [],
        "covers": ["mathematical hardening of determinant.ts", "targeted exact-arithmetic corrections",
                   "independent instructional review and correction of the eight Chapter 4 artifacts",
                   "verification of the II.2#05 authoring obligation", "mathematical representation and responsive-layout corrections",
                   "narrowly scoped matrix-bracket presentation corrections", "prerequisite and granularity reconciliation",
                   "planning for the first calculus authoring pilot", "local mathematical, instructional, browser and build verification"],
        "preserves": "every earlier authorization (C12-Q10 to C12-Q16 and the checkpoint 127 hardening authorization)",
        "doesNotAuthorize": ["additional canonical units", "Continuity and Differentiability", "any calculus functionality",
                             "a universal symbolic mathematics engine", "migration of unrelated arithmetic modules",
                             "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q18": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT",
        "decidedAt": "checkpoint 134 owner brief, section 1",
        "authorizedUnits": ["C12-CTY-01", "C12-CTY-02", "C12-CTY-03"],
        "covers": ["minimum shared typed expression infrastructure for these units", "domain-aware expression representation",
                   "exact evaluation of supported expressions", "narrowly scoped limit reasoning", "piecewise-function semantics",
                   "continuity reasoning", "introductory differentiability and one-sided derivatives where the objectives require it",
                   "representations and Learn artifacts", "local verification", "a controlled evidence-packaging improvement"],
        "architecture": "HYBRID_TYPED_EXPRESSION_CORE_AND_DOMAIN_SPECIFIC_SEMANTIC_MODELS",
        "preserves": "every earlier authorization (C12-Q10 to C12-Q17 and the checkpoint 127 hardening authorization)",
        "doesNotAuthorize": ["C12-CTY-04 to C12-CTY-10", "later calculus chapters", "a universal computer algebra system",
                             "speculative differentiation or integration", "migration of unrelated arithmetic modules",
                             "human-review approval", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q19": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT_HARDENING",
        "decidedAt": "checkpoint 135 owner brief, section 1",
        "authorizedUnits": [],
        "covers": ["hardening calculusExpression.ts", "hardening continuity.ts", "correcting verified expression-domain defects",
                      "targeted exact-arithmetic and computational-resource safeguards", "hardening CTY-01, CTY-02 and CTY-03",
                      "continuity graph and renderer verification", "mathematical and instructional AI review",
                      "local browser and build verification", "continued separate application and evidence packaging"],
        "preserves": "every earlier authorization (C12-Q10 to C12-Q18 and the checkpoint 127 hardening authorization)",
        "doesNotAuthorize": ["additional canonical units (the remaining 57 stay NOT_STARTED)", "C12-CTY-04 to C12-CTY-10",
                                "the remaining symbolic differentiation programme", "a universal computer algebra system",
                                "migration of unrelated arithmetic modules", "external human review", "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q20": {
        "decision": "OWNER_AUTHORIZED_CLASS_12_CALCULUS_BATCH_2",
        "decidedAt": "checkpoint 136 owner brief, section 1",
        "authorizedUnits": ["C12-CTY-04", "C12-CTY-09"],
        "covers": ["C12-CTY-04 (chain rule)", "C12-CTY-09 (parametric derivatives)",
                      "architecture Option A: a bounded, exact derivative checker for supported expressions",
                      "AI analytical verification of claims outside the supported expression model",
                      "directly associated mathematical, instructional, accessibility, rendering, integration and regression corrections"],
        "preserves": "every earlier authorization (C12-Q10 to C12-Q19 and the checkpoint 127 hardening authorization); C12-Q19 is not reinterpreted",
        "doesNotAuthorize": ["C12-CTY-05, C12-CTY-06, C12-CTY-07, C12-CTY-08 and C12-CTY-10", "any other Class 12 unit (the remaining 55 stay NOT_STARTED)",
                                "a general-purpose computer algebra system", "a general symbolic differentiation engine", "Option C transcendental expansion",
                                "resolving C12-Q4", "human-review certification", "security certification", "starting HawkScan or another scanner",
                                "publication", "deployment"],
        "class11Review": "remains deliberately deferred",
        "acceptedRisk": "possible future rework arising from human-review findings",
    },
    "C12-Q4": {
        "decision": "remains OPEN until representative authoring pilots; one canonical unit is not forced to equal one Learn artifact",
        "decidedAt": "checkpoint 122 owner brief, section 1",
    },
    "C12-Q2/Q3 verification": {
        "decision": "C12-Q2 stands subject to material source verification in checkpoint 119; "
                    "C12-Q3 stands subject to verification of the component classification",
        "decidedAt": "checkpoint 119 owner brief, section 3",
    },
}


def rd(name):
    return json.load(open(os.path.join(SRC, name)))


def main():
    res = rd("CLASS12_POLICY_RESOLUTIONS.json")
    man = rd("CLASS12_SOURCE_MANIFEST.json")
    rr = rd("CLASS12_CBSE_REREAD.json")
    hist_file = os.path.join(HIST, "CLASS12_OPEN_POLICY_QUESTIONS.c108-c109.json")
    hist = {q["id"]: q for q in json.load(open(hist_file))["questions"]}
    set_complete = man["status"] == "SOURCE_SET_COMPLETE"
    ia = rr["internalAssessment"]

    q = []
    q.append({"id": "C12-Q1", "question": hist["C12-Q1"]["question"], "status": "RESOLVED",
              "current": hist["C12-Q1"]["resolution"], "basis": "prelims of both NCERT parts"})
    # C12-Q2 — derived from the body-verified atomic audit (checkpoint 119),
    # not from the keyword correspondence.
    audit_path = os.path.join(SRC, "CLASS12_ATOMIC_AUDIT.json")
    audit = json.load(open(audit_path)) if os.path.exists(audit_path) else None
    if audit and audit.get("allQuotesVerified"):
        cbse_only = [c["child"] for c in audit["children"] if c["status"] == "CBSE_ONLY"]
        unresolved = [c["child"] for c in audit["children"] if c["status"] == "UNRESOLVED"]
        partial = [{"child": c["child"], "requirement": c["requirement"], "rationale": c["rationale"]}
                   for c in audit["children"] if c["status"] in ("PARTIAL_SOURCE_MATCH", "REFERENCE_OR_MENTION_ONLY")]
        q2_status = "OPEN" if unresolved else "RESOLVED"
        q2_current = (("YES — CBSE-only scope: " + ", ".join(cbse_only)) if cbse_only else
                      "NO — every CBSE-required component has NCERT instructional treatment") + \
                     f"; {len(partial)} component(s) are taught more thinly than the syllabus wording (authoring obligations)"
        q2 = {"status": q2_status, "current": q2_current, "cbseOnlyScope": cbse_only, "unresolved": unresolved,
              "thinTreatment": partial,
              "verifiedBy": f"CLASS12_ATOMIC_AUDIT.json: {audit['denominators']['parents']} parents / "
                            f"{audit['denominators']['children']} children judged from source bodies, every quote machine-checked"}
    else:
        q2 = {"status": "RESOLVED_SUBJECT_TO_VERIFICATION", "current": f"{res['C12-Q2']['answer']}: {res['C12-Q2']['evidence']}",
              "pendingVerification": "material source verification of the correspondence (checkpoint 119)"}
    q.append({"id": "C12-Q2", "question": hist["C12-Q2"]["question"], **q2,
              "ownerRuling": OWNER_DECISIONS["C12-Q2/Q3 verification"]})
    # C12-Q3 — re-verified against the syllabus bytes (CLASS12_CBSE_REREAD.json)
    xii_policy = rr["classXIIPolicyPhrases"]
    ia_ok = (ia["periodicTests"], ia["mathematicsActivities"], ia["activitiesRequired"]) == (10, 10, 10) \
        and ia["activitySource"] == "NCERT Laboratory Manual"
    q3_verified = xii_policy == [] and ia_ok and all(p["class"] == "XI" for p in rr["policyPhrases"])
    q.append({"id": "C12-Q3", "question": hist["C12-Q3"]["question"],
              "status": "RESOLVED" if q3_verified else "RESOLVED_SUBJECT_TO_VERIFICATION",
              "current": res["C12-Q3"]["answer"],
              "componentClassification": res["C12-Q3"]["internalAssessment"]["classification"],
              "verification": {"classXIIFormativeOrExcludedPhrases": xii_policy,
                               "formativeClauseLocatedUnderClass": sorted({p["class"] for p in rr["policyPhrases"]}),
                               "internalAssessmentSplitMatchesBytes": ia_ok,
                               "labManualStatus": "DEFERRED_NOT_WAIVED (CLASS12_DEFERRED_SOURCES.json)",
                               "materialUncertainty": "Activity content cannot be inspected until the Lab Manual is acquired; the component's existence and weight are certain, its topics are not."},
              "ownerRuling": OWNER_DECISIONS["C12-Q2/Q3 verification"]})
    q.append({"id": "C12-Q4", "question": hist["C12-Q4"]["question"], "status": "OPEN",
              "current": "future artifact granularity; arrives at authoring, not decomposition. " + OWNER_DECISIONS["C12-Q4"]["decision"],
              "ownerDecision": hist["C12-Q4"].get("ownerDecision"),
              "evidencePlan": {"checkpoint": 123, "proposal": "class12-source/CLASS12_AUTHORING_PILOT_PROPOSAL.json",
                               "note": "the representative pilot gathers granularity evidence; it does not decide this question, and pilot authoring itself needs a separate owner authorization",
                               "pilotEvidence": "class12-source/CLASS12_PILOT_GRANULARITY_LEDGER.json (checkpoint 124); the question stays OPEN pending pilot hardening"}})
    q.append({"id": "C12-Q5", "question": hist["C12-Q5"]["question"],
              "status": "RESOLVED_FOR_CORE_SOURCE_SET" if set_complete else "OPEN",
              "current": ("all 19 NCERT files and the CBSE syllabus are archived and valid; manifest status "
                          f"{man['status']}" if set_complete else f"manifest status {man['status']}"),
              "derivedFrom": "CLASS12_SOURCE_MANIFEST.json status",
              "scopeNote": "resolved for the core textbook + syllabus set only; supplementary sources are C12-Q6"})
    q.append({"id": "C12-Q6", "question": res["C12-Q6 (NEW)"]["question"],
              "status": "OWNER_SCOPE_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q6"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q6"],
              "deferredWork": "CLASS12_DEFERRED_SOURCES.json"})
    q.append({"id": "C12-Q7", "question": "Does the CBSE requirement 'position vector of a point dividing a line segment in a given ratio' include EXTERNAL division as required scope?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q7"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q7"],
              "cbseExplicitlyNamesExternalDivision": False,
              "evidence": "CLASS12_AUTHORING_OBLIGATIONS.json IV.1#08 dispositionC1213; NCERT §10.5 Case II states the external formula, Example 11 works it, Exercise 10.2 practises it, the derivation is left to the reader (ERR-08)",
              "raisedAt": "checkpoint 121"})
    q.append({"id": "C12-Q8", "question": "May Class XII canonical instructional decomposition begin while the Class XI gate CLASS_12_DECOMPOSITION_START is AWAITING_HUMAN_REVIEW?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q8"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q8"],
              "class11GateUnchanged": "AWAITING_HUMAN_REVIEW",
              "raisedAt": "checkpoint 121"})
    q.append({"id": "C12-Q9", "question": "Which mathematical-architecture direction should Class XII semantic modelling follow?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q9"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q9"],
              "implemented": "PILOT_MINIMUM_ONLY",
              "implementedScope": "checkpoint 124: only the minimum domain support for the six authorized pilot units (finite composition reusing relationsFunctions, an exact matrix model on the shared Rational, a vector extension of coordinateSpace); no expression engine",
              "implementedHistory": [{"through": "checkpoint 123", "implemented": False}],
              "implementedScopeC126": "checkpoint 126: relation-property, equivalence-class, injective/surjective/bijective and finite-inverse predicates added to the same relationsFunctions model, plus exact affine maps for real-function inverses; still minimum-only, no expression engine",
              "raisedAt": "checkpoint 121 (CLASS12_ARCHITECTURE_GAP_AUDIT.json semanticArchitectureTradeoffsC1213)"})
    q.append({"id": "C12-Q10", "question": "May Learn authoring begin for a representative Class 12 pilot while Class 11 human review stays deferred?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q10"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q10"],
              "raisedAt": "checkpoint 123 (CLASS12_AUTHORING_PILOT_PROPOSAL.json)"})
    q.append({"id": "C12-Q11", "question": "May Learn authoring continue to complete Class 12 Relations and Functions (Chapter 1) while Class 11 human review stays deferred?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q11"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q11"],
              "raisedAt": "checkpoint 125 (verdict AWAITING_NEXT_AUTHORING_AUTHORIZATION)"})
    q.append({"id": "C12-Q12", "question": "May Learn authoring continue to Class 12 Inverse Trigonometric Functions (Chapter 2) while human review stays deferred?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q12"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q12"],
              "raisedAt": "checkpoint 127 (verdict AWAITING_NEXT_AUTHORING_AUTHORIZATION)"})
    q.append({"id": "C12-Q13", "question": "May the Class 12 Chapter 2 (inverse trigonometry) drafts and their infrastructure be hardened, without authoring further units?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q13"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q13"],
              "raisedAt": "checkpoint 128 (verdict CLASS_12_INVERSE_TRIGONOMETRY_AUTHORING_FIRST_GREEN)"})
    q.append({"id": "C12-Q14", "question": "May Learn authoring continue to complete Class 12 Matrices (Chapter 3, MAT-05 to MAT-09) while human review stays deferred?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q14"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q14"],
              "raisedAt": "checkpoint 129 (verdict CLASS_12_INVERSE_TRIGONOMETRY_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION)"})
    q.append({"id": "C12-Q15", "question": "May the Class 12 Chapter 3 (Matrices) drafts and the exact matrix infrastructure be hardened, without authoring further units?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q15"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q15"],
              "raisedAt": "checkpoint 130 (verdict CLASS_12_MATRICES_AUTHORING_FIRST_GREEN)"})
    q.append({"id": "C12-Q16", "question": "May Learn authoring continue to complete Class 12 Determinants (Chapter 4, DET-01 to DET-07), with the exact arithmetic and consistency decisions this needs, while human review stays deferred?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q16"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q16"],
              "raisedAt": "checkpoint 131 (verdict CLASS_12_MATRICES_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION)"})
    q.append({"id": "C12-Q17", "question": "May the Class 12 Chapter 4 (Determinants) drafts and the determinant domain be hardened, and the first calculus pilot planned, without authoring further units?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q17"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q17"],
              "raisedAt": "checkpoint 132 (verdict CLASS_12_DETERMINANTS_AUTHORING_FIRST_GREEN)"})
    q.append({"id": "C12-Q18", "question": "May Learn authoring begin Chapter 5 with a three-unit representative calculus pilot (CTY-01 to CTY-03) and the minimum exact expression, limit and continuity infrastructure it needs?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q18"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q18"],
              "raisedAt": "checkpoint 133 (verdict CLASS_12_DETERMINANTS_HARDENED — AWAITING_CALCULUS_PILOT_AUTHORIZATION)"})
    q.append({"id": "C12-Q19", "question": "May the three-unit calculus pilot (expression core, continuity model, CTY-01 to CTY-03) be hardened without authoring further units?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q19"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q19"],
              "raisedAt": "checkpoint 134 (verdict CLASS_12_CALCULUS_PILOT_FIRST_GREEN)"})
    q.append({"id": "C12-Q20", "question": "May the chain rule (CTY-04) and parametric derivatives (CTY-09) be authored, with a bounded exact derivative checker (Option A)?",
              "status": "OWNER_DECISION_RECORDED",
              "current": OWNER_DECISIONS["C12-Q20"]["decision"],
              "ownerDecision": OWNER_DECISIONS["C12-Q20"],
              "raisedAt": "checkpoint 135 (verdict CLASS_12_CALCULUS_PILOT_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION)"})
    for item in q:
        h = hist.get(item["id"])
        item["history"] = ([{"recordedIn": "checkpoints 108-109 (history/CLASS12_OPEN_POLICY_QUESTIONS.c108-c109.json)",
                             "status": h.get("status", "OPEN"), "resolution": h.get("resolution")}] if h else [])
        if item["id"] in ("C12-Q2", "C12-Q3"):
            item["history"].append({"recordedIn": "checkpoint 118 (CLASS12_POLICY_RESOLUTIONS.json)",
                                    "status": res[item["id"]]["status"]})
            item["history"].append({"recordedIn": "checkpoint 119 owner brief", "status": "RESOLVED_SUBJECT_TO_VERIFICATION"})
        if item["id"] in ("C12-Q7", "C12-Q8"):
            item["history"].append({"recordedIn": "checkpoint 121 (source-inspection hardening)", "status": "OPEN_OWNER_DECISION"})
        if item["id"] == "C12-Q9":
            item["history"].append({"recordedIn": "checkpoint 121 (architecture tradeoffs recorded, undecided)", "status": "UNDECIDED"})
        if item["id"] in ("C12-Q7", "C12-Q8", "C12-Q9"):
            item["history"].append({"recordedIn": "checkpoint 122 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q10":
            item["history"].append({"recordedIn": "checkpoint 123 (pilot proposal)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 124 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q11":
            item["history"].append({"recordedIn": "checkpoint 125 (hardened pilot)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 126 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q12":
            item["history"].append({"recordedIn": "checkpoint 127 (hardened Chapter 1, exact core)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 128 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q13":
            item["history"].append({"recordedIn": "checkpoint 128 (Chapter 2 first green)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 129 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q15":
            item["history"].append({"recordedIn": "checkpoint 130 (Chapter 3 first green)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 131 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q16":
            item["history"].append({"recordedIn": "checkpoint 131 (Chapter 3 hardened)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 132 owner brief, sections 1-2", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q17":
            item["history"].append({"recordedIn": "checkpoint 132 (Chapter 4 first green)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 133 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q18":
            item["history"].append({"recordedIn": "checkpoint 133 (Chapter 4 hardened; pilot proposed)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 134 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q19":
            item["history"].append({"recordedIn": "checkpoint 134 (calculus pilot first green)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 135 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q20":
            item["history"].append({"recordedIn": "checkpoint 135 (calculus pilot hardened)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 136 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q14":
            item["history"].append({"recordedIn": "checkpoint 129 (Chapter 2 hardened)", "status": "NOT_AUTHORIZED"})
            item["history"].append({"recordedIn": "checkpoint 130 owner brief, section 1", "status": "OWNER_DECISION_RECORDED"})
        if item["id"] == "C12-Q4":
            item["history"].append({"recordedIn": "checkpoint 122 owner brief, section 1", "status": "OPEN",
                                    "note": OWNER_DECISIONS["C12-Q4"]["decision"]})
        if item["id"] == "C12-Q6":
            item["history"].append({"recordedIn": "checkpoint 118 (CLASS12_POLICY_RESOLUTIONS.json)",
                                    "status": res["C12-Q6 (NEW)"]["status"]})

    deferred = {
        "generatedBy": GEN,
        "purpose": "Durable register of source families outside the core Learn set, and of the gates they will block.",
        "sources": [
            {"source": "NCERT Exemplar Problems, Mathematics, Class XII",
             "classification": "PRACTICE_AND_PROBLEM_SOLVING_SOURCE",
             "status": "DEFERRED", "acquired": False,
             "prescribedBy": "CBSE 041 2026-27 prescribed-book list",
             "blocks": ["Exemplar-aligned practice", "advanced problem sets", "assessment content"],
             "doesNotBlock": ["core Learn decomposition"],
             "prohibitions": ["do not claim Exemplar coverage"]},
            {"source": "NCERT Laboratory Manual, Mathematics, Class XII",
             "classification": "REQUIRED_INTERNAL_ASSESSMENT_ACTIVITY_SOURCE",
             "status": "DEFERRED_NOT_WAIVED", "acquired": False,
             "prescribedBy": "CBSE 041 2026-27 internal assessment: activities from the NCERT Laboratory Manual",
             "requiredComponent": {"periodicTests": ia["periodicTests"],
                                   "mathematicsActivities": ia["mathematicsActivities"],
                                   "activitiesRequired": ia["activitiesRequired"],
                                   "weightage": ia["activityWeightage"],
                                   "readFrom": "CLASS12_CBSE_REREAD.json (archived syllabus bytes)"},
             "blocks": ["any activity authoring or activity unit", "internal-assessment component completeness",
                        "any claim that the full CBSE instructional and assessment programme is complete"],
             "doesNotBlock": ["core Learn decomposition"],
             "prohibitions": ["do not classify the activity component as optional enrichment",
                              "do not invent activity titles, activity denominators or assessment tasks without the actual Lab Manual"]},
        ],
    }
    register = {
        "generatedBy": GEN,
        "authoritative": True,
        "checkpoint": CHECKPOINT,
        "version": json.load(open(os.path.join(ROOT, "package.json")))["version"],
        "scope": "The single current-state register for Class 12 policy questions. "
                 "CLASS12_POLICY_RESOLUTIONS.json is the checkpoint-118 evidence snapshot it draws on; "
                 "history/ holds superseded files verbatim.",
        "sourceSetStatus": man["status"],
        "coreLearnSourceSetComplete": set_complete,
        "cbseProgrammeComplete": False,
        "cbseProgrammeCompleteWhyNot": "the required Lab Manual activity component is deferred, not waived (C12-Q6)",
        "questions": q,
    }
    for name, doc in [("CLASS12_POLICY_REGISTER.json", register), ("CLASS12_DEFERRED_SOURCES.json", deferred)]:
        with open(os.path.join(SRC, name), "w") as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
    print(json.dumps({x["id"]: x["status"] for x in q}))


if __name__ == "__main__":
    main()
