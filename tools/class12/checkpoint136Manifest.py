"""Writes CHECKPOINT_136_MANIFEST.json (v0.84.0-c12.28, Class 12 calculus batch 2: CTY-04, CTY-09, Option A checker),
or with --verify re-checks a tree against it.

c12.19 rule, kept at c12.20: the manifest lists EVERY file of the archive tree with its SHA-256 (not only selected
trees), so a verification before and after a test run can name any file that was added,
removed or changed. Excluded: node_modules, build output (dist, dist-*), __pycache__, .git,
*.build-evidence.json (written by builds), and the manifest itself.

Usage: python3 -I tools/class12/checkpoint136Manifest.py [--verify] [--stage LABEL]
"""
import hashlib, json, os, sys
sys.dont_write_bytecode = True

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
NAME = 'CHECKPOINT_136_MANIFEST.json'
SKIP = {'node_modules', '.git', '__pycache__'}


def files():
    out = {}
    for d, ds, fs in os.walk(ROOT):
        ds[:] = sorted(x for x in ds if x not in SKIP and x != 'dist' and not x.startswith('dist-'))
        for f in fs:
            rel = os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/')
            if rel == NAME or rel.endswith('.build-evidence.json'):
                continue
            with open(os.path.join(d, f), 'rb') as fh:
                out[rel] = hashlib.sha256(fh.read()).hexdigest()
    return dict(sorted(out.items()))


def aggregate(m):
    h = hashlib.sha256()
    for k, v in m.items():
        h.update(k.encode()); h.update(b'\0'); h.update(v.encode()); h.update(b'\n')
    return h.hexdigest()


def main():
    path = os.path.join(ROOT, NAME)
    now = files()
    if '--verify' in sys.argv:
        man = json.load(open(path, encoding='utf-8'))
        want = man['files']
        changed = sorted(k for k in want if k in now and now[k] != want[k])
        removed = sorted(k for k in want if k not in now)
        added = sorted(k for k in now if k not in want)
        ok = not (changed or removed or added) and aggregate(now) == man['aggregateSha256']
        print(json.dumps({'ok': ok, 'files': len(now), 'aggregateSha256': aggregate(now),
                          'changed': changed, 'removed': removed, 'added': added}))
        sys.exit(0 if ok else 1)
    stage = sys.argv[sys.argv.index('--stage') + 1] if '--stage' in sys.argv else 'final'
    package = json.load(open(os.path.join(ROOT, 'package.json'), encoding='utf-8'))
    man = {'checkpoint': '136', 'version': package['version'], 'stage': stage,
           'rule': 'sha256 of each file; aggregate = sha256 over sorted "path NUL sha256 LF" lines; exclusions in the tool docstring',
           'fileCount': len(now), 'aggregateSha256': aggregate(now), 'files': now}
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(man, fh, indent=1, ensure_ascii=False); fh.write('\n')
    print(json.dumps({'written': NAME, 'stage': stage, 'files': len(now), 'aggregateSha256': man['aggregateSha256']}))


if __name__ == '__main__':
    main()
