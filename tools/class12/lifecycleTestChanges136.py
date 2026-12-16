"""Checkpoint 136 (c12.28): record every test file changed since c12.27 (standing rule: lifecycle-aware test changes are
commented in place, and the previous version is preserved in evidence).

For each test file under src/ that differs from the c12.27 tree it writes the c12.27 version verbatim to
qa-results/c12_28-batch2/superseded/tests/<path>.c12_27.txt and records, in LIFECYCLE_TEST_CHANGES.json, both SHA-256
values, the unified diff, and whether every changed hunk carries a `c12.28` comment. New test files are listed.

Usage: python3 -I tools/class12/lifecycleTestChanges136.py PREVIOUS_ROOT
"""
import difflib, hashlib, json, os, sys
sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = 'qa-results/c12_28-batch2'
prev = os.path.abspath(sys.argv[1])
sha = lambda b: hashlib.sha256(b).hexdigest()


def tests(root):
    out = []
    for d, ds, fs in os.walk(os.path.join(root, 'src')):
        ds.sort()
        for f in sorted(fs):
            rel = os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/')
            if '/__tests__/' in rel:
                out.append(rel)
    return out


cur, old = tests(ROOT), set(tests(prev))
changed, added = [], [r for r in cur if r not in old]
for rel in cur:
    if rel not in old:
        continue
    a, b = open(os.path.join(prev, rel), 'rb').read(), open(os.path.join(ROOT, rel), 'rb').read()
    if a == b:
        continue
    keep = os.path.join(OUT, 'superseded', 'tests', rel + '.c12_27.txt')
    os.makedirs(os.path.dirname(os.path.join(ROOT, keep)), exist_ok=True)
    open(os.path.join(ROOT, keep), 'wb').write(a)
    diff = list(difflib.unified_diff(a.decode().splitlines(), b.decode().splitlines(), 'c12.27/' + rel, 'c12.28/' + rel, n=2, lineterm=''))
    hunks, h = [], None
    for line in diff[2:]:
        if line.startswith('@@'):
            h = []; hunks.append(h)
        elif h is not None:
            h.append(line)
    commented = [any('c12.28' in x for x in hk if x.startswith('+')) for hk in hunks]
    changed.append({'path': rel, 'previousSha256': sha(a), 'currentSha256': sha(b), 'previousVersion': keep, 'hunks': len(hunks),
                    'hunksWithC1228Comment': sum(commented), 'allHunksCommented': all(commented), 'diff': diff})
removed = sorted(old - set(cur))
res = {'checkpoint': '136', 'previousTree': 'c12.27 (pragati-c12_27-calculus-pilot-HARDENED.zip, manifest re-verified)',
       'counts': {'changed': len(changed), 'added': len(added), 'removed': len(removed),
                  'changedWithEveryHunkCommented': sum(c['allHunksCommented'] for c in changed)},
       'added': added, 'removed': removed, 'changed': changed}
open(os.path.join(ROOT, OUT, 'LIFECYCLE_TEST_CHANGES.json'), 'w', encoding='utf-8').write(json.dumps(res, indent=1, ensure_ascii=False) + '\n')
print(json.dumps({**res['counts'], 'uncommented': [c['path'] for c in changed if not c['allHunksCommented']]}))
