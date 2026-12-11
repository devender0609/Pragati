"""Writes CHECKPOINT_124_MANIFEST.json, or with --verify re-checks a tree against it.

Digest rule (per tree): sha256 over sorted relative paths, each as path NUL bytes,
skipping __pycache__ directories. The manifest itself is never digested.
"""
import hashlib, json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TREES = ['src', 'class12-source', 'tools', 'class11-source', 'class11-review', 'docs']
FILES = ['package.json', 'package-lock.json', 'V0.84.0_C12_16_CHECKPOINT_REPORT.md', 'CHECKPOINT_124_STAGE_A.json',
         'CHECKPOINT_124_STAGE_B.json', 'src/index.css', 'src/design/LessonBlocks.tsx',
         'src/curriculum/matrix.ts', 'src/curriculum/coordinateSpace.ts', 'src/curriculum/relationsFunctions.ts',
         'src/curriculum/class12Pilot.ts', 'src/curriculum/class12PilotSections.ts',
         'src/features/learn/CompositionDiagram.tsx', 'src/features/learn/MatrixArrayFigure.tsx',
         'src/features/learn/PositionVectorFigure.tsx', 'src/features/learn/LearnSectionView.tsx',
         'class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json', 'class12-source/CLASS12_PILOT_GRANULARITY_LEDGER.json',
         'class12-source/CLASS12_LEARN_COVERAGE.json', 'class12-source/CLASS12_AUTHORING_QUEUE.json',
         'class12-source/CLASS12_DECOMPOSITION.json', 'class12-source/CLASS12_POLICY_REGISTER.json',
         'class12-source/CLASS12_SEQUENCING_EXCEPTION.json']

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
    path = os.path.join(ROOT, 'CHECKPOINT_124_MANIFEST.json')
    if '--verify' in sys.argv:
        m = json.load(open(path)); now = checksums(); bad = []
        for k in ('trees', 'files'):
            for n, v in m['checksums'][k].items():
                if now[k][n] != v: bad.append(n)
        print('checksum mismatches:', bad or 'none'); sys.exit(1 if bad else 0)
    meta = json.load(open(os.path.join(ROOT, 'tools', 'class12', 'checkpoint124Facts.json')))
    meta['checksums'] = checksums()
    open(path, 'w').write(json.dumps(meta, indent=1, ensure_ascii=False) + '\n')
    print('manifest written')
