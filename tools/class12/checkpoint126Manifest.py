"""Writes CHECKPOINT_126_MANIFEST.json (v0.84.0-c12.18, relations and functions), or with --verify re-checks a tree against it.

Digest rule (per tree): sha256 over sorted relative paths, each as path NUL bytes,
skipping __pycache__ directories. The manifest itself is never digested.
"""
import hashlib, json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TREES = ['src', 'class12-source', 'tools', 'class11-source', 'class11-review', 'docs',
         'qa-results/c12_17-public-bundle', 'qa-results/c12_17-browser', 'qa-results/c12_17-deps',
         'qa-results/c12_18-default-build', 'qa-results/c12_18-browser', 'qa-results/c12_18-final']
FILES = ['package.json', 'package-lock.json', 'vite.config.ts', 'V0.84.0_C12_18_CHECKPOINT_REPORT.md',
         'V0.84.0_C12_17_CHECKPOINT_REPORT.md', 'CHECKPOINT_125_MANIFEST.json',
         'CHECKPOINT_126_STAGE_A.json', 'CHECKPOINT_126_STAGE_B.json',
         'tools/build/adversarialDefaultBuild.mjs', 'docs/BUILD_AND_PUBLIC_SAFETY.md', 'docs/EXACT_NUMBER_CONSOLIDATION_PROPOSAL.md',
         'src/curriculum/class12RelationsSections.ts', 'src/features/learn/RelationFigures.tsx',
         'src/curriculum/__tests__/helpers/class12RelationsAiReview.ts',
         'class12-source/CLASS12_RELATIONS_AI_REVIEW.c12_18.json', 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json',
         'class12-source/inspection/CLASS12_REL05_FINGERPRINT_RECONCILIATION.c12_18.json',
         'tools/build/authoredDraftExclusion.mjs', 'tools/build/authoredRegistrySnapshot.mjs',
         'tools/build/scanBundleForDrafts.mjs', 'tools/build/buildVerified.mjs',
         'src/curriculum/authoredSectionPayloads.ts', 'src/curriculum/demonstrationSectionPayload.ts',
         'src/curriculum/authoredSections.ts', 'src/features/admin/DraftsNotInThisBuild.tsx',
         'src/curriculum/matrix.ts', 'src/curriculum/relationsFunctions.ts',
         'src/curriculum/class12Pilot.ts', 'src/curriculum/class12PilotSections.ts',
         'src/features/learn/CompositionDiagram.tsx', 'src/features/learn/MatrixArrayFigure.tsx',
         'src/features/learn/PositionVectorFigure.tsx', 'src/features/learn/labelPlacement.ts',
         'class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json', 'class12-source/CLASS12_PILOT_GRANULARITY_LEDGER.json',
         'class12-source/CLASS12_PILOT_AI_REVIEW.json', 'class12-source/CLASS12_PILOT_GRANULARITY_CHALLENGE.json',
         'class12-source/CLASS12_PILOT_ARCHITECTURE_AUDIT.json',
         'class12-source/CLASS12_LEARN_COVERAGE.json', 'class12-source/CLASS12_AUTHORING_QUEUE.json',
         'class12-source/CLASS12_DECOMPOSITION.json', 'class12-source/CLASS12_POLICY_REGISTER.json']

def tree(rel):
    base = os.path.join(ROOT, rel); out = []
    for d, ds, fs in os.walk(base):
        ds[:] = sorted(x for x in ds if x != '__pycache__')
        for f in fs: out.append(os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/'))
    h = hashlib.sha256()
    for p in sorted(out):
        h.update(p.encode()); h.update(b'\0'); h.update(open(os.path.join(ROOT, p), 'rb').read())
    return {'files': len(out), 'sha256': h.hexdigest()}

def sha(p): return hashlib.sha256(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()

def checksums():
    return {'trees': {t: tree(t) for t in TREES}, 'files': {f: sha(f) for f in FILES}}

if __name__ == '__main__':
    path = os.path.join(ROOT, 'CHECKPOINT_126_MANIFEST.json')
    if '--verify' in sys.argv:
        m = json.load(open(path)); now = checksums(); bad = []
        for k in ('trees', 'files'):
            for n, v in m['checksums'][k].items():
                if now[k][n] != v: bad.append(n)
        print('checksum mismatches:', bad or 'none'); sys.exit(1 if bad else 0)
    meta = json.load(open(os.path.join(ROOT, 'tools', 'class12', 'checkpoint126Facts.json')))
    meta['checksums'] = checksums()
    open(path, 'w').write(json.dumps(meta, indent=1, ensure_ascii=False) + '\n')
    print('manifest written')
