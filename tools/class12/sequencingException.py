#!/usr/bin/env python3
"""v0.84.0-c12.11 — Class XI review deferral (brief §4). Reads the Class XI gate
read-only and records the owner-authorized sequencing exception. Writes nothing
under class11-review/. Never classifies the gate.
Usage (from repo root): python3 -I tools/class12/sequencingException.py
"""
import hashlib
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GATE = os.path.join(ROOT, "class11-review", "CLASS12_GATE.json")
OUT = os.path.join(ROOT, "class12-source", "CLASS12_SEQUENCING_EXCEPTION.json")

raw = open(GATE, "rb").read()
gate = json.loads(raw)
# checkpoint 124 — the owner's pilot authorization names these units exactly
PILOT_UNITS = ["C12-REL-05", "C12-MAT-01", "C12-MAT-02", "C12-MAT-03", "C12-MAT-04", "C12-VEC-01"]
# the only Class-12-named application modules the pilot may add (the builder rejects any other)
PILOT_MODULES = ["class12PilotSections.ts", "class12Pilot.ts"]
# checkpoint 126 — the owner's second, separate authorization: complete Relations and Functions
BATCH_C126_UNITS = ["C12-REL-01", "C12-REL-02", "C12-REL-03", "C12-REL-04", "C12-REL-06"]
BATCH_C126_MODULES = ["class12RelationsSections.ts"]
# checkpoint 128 — Inverse Trigonometric Functions (Chapter 2)
BATCH_C128_UNITS = ["C12-ITF-01", "C12-ITF-02", "C12-ITF-03"]
BATCH_C128_MODULES = ["class12InverseTrigSections.ts"]
# checkpoint 130 — complete Class 12 Matrices (Chapter 3): exactly MAT-05..MAT-09
BATCH_C130_UNITS = ["C12-MAT-05", "C12-MAT-06", "C12-MAT-07", "C12-MAT-08", "C12-MAT-09"]
BATCH_C130_MODULES = ["class12MatricesSections.ts"]
# checkpoint 132 — complete Class 12 Determinants (Chapter 4): exactly DET-01..DET-07
BATCH_C132_UNITS = ["C12-DET-01", "C12-DET-02", "C12-DET-03", "C12-DET-04", "C12-DET-05", "C12-DET-06", "C12-DET-07"]
BATCH_C132_MODULES = ["class12DeterminantsSections.ts"]
doc = {"generatedBy": "tools/class12/sequencingException.py (checkpoint 119, c12.11; authorization record c121; decomposition authorized c122; consequence reconciled c123; pilot authorization recorded c124; Relations-and-Functions batch authorization recorded c126)",
       "class11Gate": {"file": "class11-review/CLASS12_GATE.json", "sha256": hashlib.sha256(raw).hexdigest(),
                       "gate": gate["gate"], "stateAsRead": gate["state"]},
       "exception": "OWNER_AUTHORIZED_SEQUENCING_EXCEPTION",
       "scope": "Class XII SOURCE INSPECTION (checkpoints 116–121) and, by owner authorization in checkpoint 122, CANONICAL INSTRUCTIONAL DECOMPOSITION and its verification. No lessons, Learn artifacts or semantic models are created under this exception.",
       "scopeHistory": [{"through": "checkpoint 121", "scope": "Class XII SOURCE INSPECTION only (checkpoints 116–121)"},
                        {"from": "checkpoint 122", "scope": "source inspection + canonical decomposition and decomposition verification"},
                        {"from": "checkpoint 124", "scope": "unchanged for this exception; a SEPARATE owner authorization (learnAuthoringPilotAuthorization) covers Learn authoring of six named pilot units"},
                        {"from": "checkpoint 126", "scope": "unchanged for this exception; a further SEPARATE owner authorization (learnAuthoringBatchAuthorizations) covers five more named units"}],
       "notAJudgement": "The Class XI gate is not classified CLEAR, MANAGEABLE or BLOCKING by this record or by any automation; it stays as read.",
       "consequenceIfBlocking": "A future BLOCKING Class 11 human-review outcome may require revisiting completed Class 12 decomposition and future artifact-granularity decisions.",
       "consequenceIfBlockingHistory": [{"through": "checkpoint 122 (c12.14)", "text": "A BLOCKING human outcome would require revisiting the decomposition approach before Class XII canonical decomposition begins (architecture audit capability 'unit-to-lesson decomposition approach' is UNRESOLVED for this reason).",
                                         "supersededIn": "checkpoint 123 (c12.15)", "why": "decomposition has begun and reached first-green; the wording described a state that no longer exists"}],
       "hardeningCheckpoint": "checkpoint 123 hardened the decomposition under the same exception (verification only)",
       "humanReviewCounts": {"sent": 0, "reviewed": 0, "adjudicated": 0, "published": 0, "source": "frozen Class XI record; not re-derived here"},
       "scopeExtendedThrough": "checkpoint 122 (canonical decomposition)",
       "decompositionAuthorization": {
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_CANONICAL_DECOMPOSITION_WITH_CLASS_11_REVIEW_DEFERRED",
           "decidedAt": "checkpoint 122 owner brief, section 1",
           "registerQuestion": "see CLASS12_POLICY_REGISTER.json question C12-Q8",
           "covers": ["canonical instructional decomposition", "decomposition verification"],
           "doesNotAuthorize": ["Class 12 Learn authoring", "implementation of semantic models", "Class 11 publication",
                                "fabricated human-review outcomes", "deployment"],
           "class11ReviewDeferred": True,
           "acceptedRisk": "a future BLOCKING Class 11 human-review outcome may require revisiting Class 12 decomposition or artifact-granularity decisions",
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "121", "status": "NOT_AUTHORIZED",
                        "exactOwnerDecisionNeeded": "(a) complete the Class XI human review so the gate clears, or (b) explicitly extend this exception to canonical decomposition"},
                       {"checkpoint": "122", "status": "AUTHORIZED", "optionChosen": "(b) exception extended; Class XI review deliberately deferred"}]},
       "learnAuthoringPilotAuthorization": {
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT",
           "decidedAt": "checkpoint 124 owner brief, section 1",
           "authorizedUnits": PILOT_UNITS,
           "covers": ["Learn artifacts for the authorized units only", "the minimum semantic models those units need",
                      "their mathematical representations", "application integration", "local verification"],
           "doesNotAuthorize": ["authoring of the remaining Class 12 units", "publication", "deployment",
                                "fabricated human-review outcomes", "a universal expression engine or general symbolic system",
                                "matrix-by-matrix multiplication, determinants, inverses, rank or linear-system solving",
                                "vector addition, dot or cross products, section formula or external division",
                                "CAT, Growth, Exemplar or Lab Manual development"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "acceptedRisk": "possible future rework arising from Class 11 human-review findings, accepted by the owner",
           "authorizedModules": PILOT_MODULES,
           "proposal": "class12-source/CLASS12_AUTHORING_PILOT_PROPOSAL.json",
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "123", "status": "NOT_AUTHORIZED", "recordNeeded": "OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT",
                        "why": "this exception covers canonical decomposition and its verification only; Learn authoring and semantic-model implementation need a separate, explicit owner decision",
                        "mustName": ["the exact pilot units", "the minimum semantic support that may be implemented for them",
                                     "that Class 11 human review stays deferred (or is completed first)", "that nothing is published or deployed"]},
                       {"checkpoint": "124", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT"}]},
       # checkpoint 126 — later owner authorizations are ADDED here; the pilot record above is never rewritten.
       "learnAuthoringBatchAuthorizations": [{
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_RELATIONS_AND_FUNCTIONS_COMPLETION",
           "decidedAt": "checkpoint 126 owner brief, section 1",
           "authorizedUnits": BATCH_C126_UNITS,
           "covers": ["the minimum mathematical semantic extensions these units need", "their Learn artifacts and representations",
                      "application integration", "local verification"],
           "alsoAuthorizes": ["correcting the default public-build command", "improving the responsive representation in the existing C12-REL-05 artifact",
                              "PLANNING (not implementing) shared exact-number arithmetic consolidation"],
           "preserves": "the six-unit pilot authorized in checkpoint 124",
           "doesNotAuthorize": ["other Class 12 instructional units", "later matrix or vector operations", "calculus infrastructure",
                                "broad prior-grade refactoring", "human-review approval", "publication", "deployment",
                                "inverse trigonometric functions (Chapter 2)", "CAT, Growth, Exemplar or Lab Manual development"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "acceptedRisk": "possible future rework arising from Class 11 human-review findings, accepted by the owner",
           "authorizedModules": BATCH_C126_MODULES,
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "125", "status": "NOT_AUTHORIZED", "verdict": "CLASS_12_AUTHORIZED_AUTHORING_PILOT_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION"},
                       {"checkpoint": "126", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_RELATIONS_AND_FUNCTIONS_COMPLETION"}]},
          {
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY",
           "decidedAt": "checkpoint 128 owner brief, section 1",
           "authorizedUnits": BATCH_C128_UNITS,
           "covers": ["the minimum semantic infrastructure these three units need", "a controlled migration of coordinateGeometry rational operations to exactRational",
                      "a narrowly scoped exact-angle and radical-value representation", "their Learn artifacts", "mathematical representations and renderer integration",
                      "local mathematical, instructional, browser and build verification"],
           "preserves": "every earlier authorization record (pilot 124, batch 126, hardening 127)",
           "doesNotAuthorize": ["other Class 12 instructional units", "a broad radical migration across frozen grades", "migration of the remaining ten independent arithmetic modules",
                                "a universal symbolic expression engine", "human-review approval", "publication", "deployment",
                                "CAT, Growth, Exemplar or Lab Manual development"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "acceptedRisk": "possible future rework arising from human-review findings, accepted by the owner",
           "authorizedModules": BATCH_C128_MODULES,
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "127", "status": "NOT_AUTHORIZED", "verdict": "CLASS_12_RELATIONS_HARDENED_EXACT_CORE_VERIFIED — AWAITING_NEXT_AUTHORING_AUTHORIZATION"},
                       {"checkpoint": "128", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY"}]},
          {
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION",
           "decidedAt": "checkpoint 130 owner brief, section 1",
           "authorizedUnits": BATCH_C130_UNITS,
           "covers": ["minimum matrix semantic-model extensions these five units need (multiplication, transpose, symmetric/skew-symmetric classification and decomposition, verification of a supplied inverse)",
                      "narrowly scoped exact-arithmetic extensions (exact sum-of-products accumulation)",
                      "their Learn artifacts", "required mathematical representations",
                      "local instructional, mathematical, browser and build verification"],
           "preserves": "every earlier authorization record (pilot 124, batch 126, hardening 127, batch 128, hardening 129)",
           "doesNotAuthorize": ["Chapter 4 Determinants or any later Class 12 unit", "determinant, adjugate, rank, linear-system solving or elementary-transformation inversion",
                                "computing an inverse (only verifying a supplied one)", "unrelated matrix capabilities", "a universal symbolic algebra system",
                                "migration of the remaining ten independent arithmetic modules", "a coordinateGeometry redesign",
                                "human-review approval", "publication", "deployment", "CAT, Growth, Exemplar or Lab Manual development"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "aiReview": "a structured AI instructional review is permitted and is never recorded as human review",
           "acceptedRisk": "possible future rework arising from human-review findings, accepted by the owner",
           "authorizedModules": BATCH_C130_MODULES,
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "129", "status": "NOT_AUTHORIZED", "verdict": "CLASS_12_INVERSE_TRIGONOMETRY_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION"},
                       {"checkpoint": "130", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_MATRICES_COMPLETION"}]},
          {
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION",
           "decidedAt": "checkpoint 132 owner brief, section 1",
           "authorizedUnits": BATCH_C132_UNITS,
           "covers": ["exact determinants of order one to three", "minors and cofactors", "adjugates (NCERT: adjoint)",
                      "exact singularity determination", "inverse computation", "triangle area and collinearity",
                      "exact consistency classification of the authorized square linear systems (order two and three)",
                      "unique-solution systems by the inverse-matrix method",
                      "their Learn artifacts and mathematical representations",
                      "local mathematical, instructional, browser and build verification"],
           "ownerDecisions": {"A": "exact BigInt-backed intermediates are authorized; displayed quantities must be exactly representable; nothing is rounded",
                              "B": "numerical matrix computation stays Rational-only; definitions and proofs remain valid for real matrices",
                              "C": "a narrowly scoped exact elimination-based consistency classifier for square systems of order two or three; no rank curriculum"},
           "liftsBans": "only as far as these seven units require (determinant, minor, cofactor, adjugate, inverse, area, consistency, inverse-method solving)",
           "preserves": "every earlier authorization record (pilot 124, batch 126, hardening 127, batch 128, hardening 129, batch 130, hardening 131)",
           "doesNotAuthorize": ["general matrix rank", "determinants of order four or more", "a general-purpose linear-algebra solver",
                                "arbitrary-order linear-system solving", "a universal symbolic algebra engine", "removed determinant-property curriculum",
                                "migration of the remaining ten independent arithmetic modules", "any later Class 12 unit",
                                "human-review approval", "publication", "deployment", "CAT, Growth, Exemplar or Lab Manual development"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "aiReview": "a structured AI instructional review is permitted and is never recorded as human review",
           "acceptedRisk": "possible future rework arising from human-review findings, accepted by the owner",
           "authorizedModules": BATCH_C132_MODULES,
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "131", "status": "NOT_AUTHORIZED", "verdict": "CLASS_12_MATRICES_HARDENED — AWAITING_NEXT_AUTHORING_AUTHORIZATION"},
                       {"checkpoint": "132", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_DETERMINANTS_COMPLETION"}]}],
       # checkpoint 127 — an authorization that is NOT an authoring batch: it authorizes no unit, so it never enters
       # effectiveLearnAuthoring. Kept separate so the authoring scope stays derivable from authoring records alone.
       "hardeningAuthorizations": [{
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_RELATIONS_HARDENING_AND_EXACT_RATIONAL_CORE",
           "decidedAt": "checkpoint 127 owner brief, section 1",
           "authorizedUnits": [],
           "covers": ["targeted hardening of the existing Class 12 Chapter 1 instructional artifacts",
                      "a shared exact Rational arithmetic core",
                      "migration of matrix.ts and its affine-function arithmetic consumers to that core",
                      "correction of the existing VEC-01 narrow-screen representation",
                      "correction of test-generated evidence mutation",
                      "local mathematical, instructional, browser and build verification"],
           "doesNotAuthorize": ["new canonical units (the remaining units stay NOT_STARTED)", "matrix-by-matrix multiplication",
                                "migration of the other rational modules", "external human review", "publication", "deployment"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "126", "status": "NOT_AUTHORIZED", "verdict": "CLASS_12_RELATIONS_AND_FUNCTIONS_AUTHORING_FIRST_GREEN"},
                       {"checkpoint": "127", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_RELATIONS_HARDENING_AND_EXACT_RATIONAL_CORE"}]},
           # checkpoint 129 — the Chapter 2 hardening authorization; like checkpoint 127 it authorizes no unit
           {
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY_HARDENING",
           "decidedAt": "checkpoint 129 owner brief, section 1",
           "authorizedUnits": [],
           "covers": ["targeted mathematical and instructional hardening of ITF-01, ITF-02 and ITF-03",
                      "verification and necessary correction of inverseTrig.ts",
                      "limited correction of the exact-angle and radical-value infrastructure",
                      "verification of the coordinateGeometry migration",
                      "graph and table representation hardening",
                      "local application, browser and build verification"],
           "doesNotAuthorize": ["new canonical units (the remaining units stay NOT_STARTED)", "migration of the remaining ten independent arithmetic modules",
                                "a project-wide radical redesign", "a universal symbolic mathematics engine", "external human review", "publication", "deployment"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "aiReview": "a structured AI instructional review is permitted and is never recorded as human review",
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "128", "status": "NOT_AUTHORIZED", "verdict": "CLASS_12_INVERSE_TRIGONOMETRY_AUTHORING_FIRST_GREEN"},
                       {"checkpoint": "129", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_INVERSE_TRIGONOMETRY_HARDENING"}]},
           # checkpoint 131 — the Chapter 3 (Matrices) hardening authorization; like checkpoints 127 and 129 it authorizes no unit
           {
           "status": "AUTHORIZED",
           "record": "OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING",
           "decidedAt": "checkpoint 131 owner brief, section 1",
           "authorizedUnits": [],
           "covers": ["mathematical hardening of the existing matrix semantic model",
                      "exact-arithmetic verification and necessary corrections",
                      "targeted hardening of the MAT-01 to MAT-09 instructional artifacts",
                      "matrix representation and responsive-layout corrections",
                      "refinement of the Determinants architecture handoff",
                      "local mathematical, instructional, browser and build verification"],
           "doesNotAuthorize": ["new canonical units (the remaining units stay NOT_STARTED)", "Chapter 4 Determinants",
                                "determinants, adjugates, inverse computation, rank or linear-system solving",
                                "a universal symbolic mathematics engine", "migration of unrelated arithmetic modules",
                                "external human review", "publication", "deployment"],
           "class11Review": "remains deliberately deferred; Class 11 stays AWAITING_HUMAN_REVIEW",
           "aiReview": "a structured AI instructional review is permitted and is never recorded as human review",
           "notDecidedByAutomation": True,
           "history": [{"checkpoint": "130", "status": "NOT_AUTHORIZED", "verdict": "CLASS_12_MATRICES_AUTHORING_FIRST_GREEN"},
                       {"checkpoint": "131", "status": "AUTHORIZED", "record": "OWNER_AUTHORIZED_CLASS_12_MATRICES_HARDENING"}]}]}
# The effective scope is DERIVED from the records, never authored: the union of every AUTHORIZED record.
_records = [doc["learnAuthoringPilotAuthorization"]] + doc["learnAuthoringBatchAuthorizations"]
_auth = [r for r in _records if r["status"] == "AUTHORIZED"]
doc["effectiveLearnAuthoring"] = {
    "rule": "union of learnAuthoringPilotAuthorization and every AUTHORIZED entry of learnAuthoringBatchAuthorizations; derived, not authored",
    "records": [r["record"] for r in _auth],
    "authorizedUnits": [u for r in _auth for u in r["authorizedUnits"]],
    "authorizedModules": sorted({m for r in _auth for m in r["authorizedModules"]}),
}
assert len(set(doc["effectiveLearnAuthoring"]["authorizedUnits"])) == len(doc["effectiveLearnAuthoring"]["authorizedUnits"]), "a unit is authorized twice"
assert doc["class11Gate"]["stateAsRead"] == "AWAITING_HUMAN_REVIEW", "gate state changed — do not proceed under this exception"
with open(OUT, "w") as fh:
    json.dump(doc, fh, indent=1, ensure_ascii=False); fh.write("\n")
print(doc["class11Gate"])
