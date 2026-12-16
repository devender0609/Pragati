#!/usr/bin/env bash
# v0.84.0-c12.16 checkpoint 124 (extended c12.17) — regenerate every Class 12 record, in order.
#   1. the Python evidence chain (source records → decomposition);
#   2. the pilot ledgers, emitted from the application's authored registry;
#   3. the decomposition builder again, which reads the pilot ledger to
#      reconcile the authoring queue (records do not depend on the ledger,
#      so a single second pass reaches a fixed point).
set -euo pipefail
cd "${1:-$(dirname "$0")/../..}"
export PYTHONDONTWRITEBYTECODE=1
for t in errataComputations sectionBodies atomicAuditVerdicts buildCorrespondence sourceScopeRecords visualInventory \
         notationInventory inspectionWorklist authoringObligations sectionIntents architectureGapAudit sequencingException \
         buildPolicyRegister pageInspectionAccounting provenanceAudit decompositionMathFixtures buildDecomposition; do
  python3 -I "tools/class12/$t.py" >/dev/null
done
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1216Class12Pilot.test.tsx >/dev/null 2>&1 || true
# c12.17: the hardening ledgers (AI review, granularity challenge, architecture audit)
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1217Hardening.test.ts >/dev/null 2>&1 || true
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1218Relations.test.tsx >/dev/null 2>&1 || true
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1219Hardening.test.tsx >/dev/null 2>&1 || true
# c12.20: the Chapter 2 AI review ledger
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1220InverseTrigLessons.test.tsx >/dev/null 2>&1 || true
# c12.21: the Chapter 2 hardening review ledger
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1221Lessons.test.tsx >/dev/null 2>&1 || true
# c12.22: the Chapter 3 completion AI review ledger
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1222MatricesLessons.test.tsx >/dev/null 2>&1 || true
# c12.23: the Chapter 3 hardening AI review ledger
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1223Lessons.test.tsx >/dev/null 2>&1 || true
# c12.24: the Chapter 4 AI review ledger
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1224Lessons.test.tsx >/dev/null 2>&1 || true
# c12.25: the determinant oracle coverage record (deterministic: fixed seed, fixed bounds)
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1225DeterminantHardening.test.ts >/dev/null 2>&1 || true
# c12.25: the Chapter 4 AI review c12_25, obligation/model negative controls, prerequisite and granularity records
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1225Lessons.test.tsx >/dev/null 2>&1 || true
# c12.26: the calculus model oracle coverage record
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1226CalculusModel.test.ts >/dev/null 2>&1 || true
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1226ContinuityLessons.test.tsx >/dev/null 2>&1 || true
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1227CalculusHardening.test.ts >/dev/null 2>&1 || true
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1227ContinuityLessons.test.tsx >/dev/null 2>&1 || true
# c12.28: the derivative oracle coverage, the calculus batch 2 claim ledger, AI review and graph controls
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1228DerivativeChecker.test.ts >/dev/null 2>&1 || true
PRAGATI_EMIT_C12=1 npx vitest run src/curriculum/__tests__/v0840C1228CalculusBatch2.test.tsx >/dev/null 2>&1 || true
python3 -I tools/class12/buildDecomposition.py >/dev/null
python3 -I tools/class12/validateDecomposition.py >/dev/null
find . -name __pycache__ -not -path "./node_modules/*" -prune -exec rm -rf {} +
echo "class12 records regenerated"
