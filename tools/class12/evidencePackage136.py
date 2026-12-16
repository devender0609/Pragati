"""Incremental evidence package (checkpoint 136, v0.84.0-c12.28; brief §17). Adapted from evidencePackage135.py.

Only the screenshots NEW at c12.28 move out of the application tree, into one evidence bundle
(pragati-c12_28-calculus-batch2-EVIDENCE.zip). Everything older is not re-packaged: it stays in the two c12.26 bundles and
the c12.27 bundle, which are REFERENCED here by name, SHA-256, size and delivered path; their per-file SHA-256 values
remain in the c12.27 cumulative index (unchanged, itself referenced by its SHA-256).

A cumulative index lists every externalized evidence file of checkpoints 134–136 with the bundle that holds it.
No circular hashes: the indexes record per-file SHA-256 values only; the SHA-256 of the c12.27 bundle is recorded
outside the application, in DELIVERY.json, after the bundle is made.

Usage:
  python3 -I tools/class12/evidencePackage136.py --plan
  python3 -I tools/class12/evidencePackage136.py --move EVIDENCE_ROOT
  python3 -I tools/class12/evidencePackage136.py --verify-retrieval APP_ROOT EVIDENCE_ROOT [EVIDENCE_ROOT ...]
"""
import hashlib, json, os, re, shutil, sys
sys.dont_write_bytecode = True

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
INDEX = 'qa-results/c12_28-evidence/EVIDENCE_INDEX.json'
CUMULATIVE = 'qa-results/c12_28-evidence/CUMULATIVE_EVIDENCE_INDEX.json'
PREV_INDEX = 'qa-results/c12_27-evidence/CUMULATIVE_EVIDENCE_INDEX.json'
BUNDLE = 'pragati-c12_28-calculus-batch2-EVIDENCE.zip'
ROOTS = ['screenshots', 'screenshots-v073', 'comparisons', 'qa-results']
# the c12.26 bundles, as delivered (checkpoint 134 DELIVERY.json); not re-packaged
PREVIOUS = [
    {'bundle': 'pragati-c12_26-calculus-pilot-EVIDENCE-1.zip', 'part': 1, 'bytes': 208158204,
     'sha256': 'b950242f5e52203d496d0f5694c29ef7b97bffba2a060e343c095e77e63ab036', 'deliveredPath': '/mnt/user-data/outputs/pragati-c12_26-calculus-pilot-EVIDENCE-1.zip'},
    {'bundle': 'pragati-c12_26-calculus-pilot-EVIDENCE-2.zip', 'part': 2, 'bytes': 220955209,
     'sha256': '2781bd0ceb1360de79a5d14d10774a2c65fe5b08e2e86766f941f420188e8ed4', 'deliveredPath': '/mnt/user-data/outputs/pragati-c12_26-calculus-pilot-EVIDENCE-2.zip'},
    {'bundle': 'pragati-c12_27-calculus-pilot-EVIDENCE.zip', 'part': 3, 'bytes': 55635675,
     'sha256': '135f9118a31d6389280f1e6e2dfba813e18efa1d398b3e588360b14cbfac2a62', 'deliveredPath': '/mnt/user-data/outputs/pragati-c12_27-calculus-pilot-EVIDENCE.zip'},
]


def sha(p):
    with open(p, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def evidence_files(root):
    out = []
    for top in ROOTS:
        base = os.path.join(root, top)
        if not os.path.isdir(base):
            continue
        for d, ds, fs in os.walk(base):
            ds.sort()
            for f in sorted(fs):
                if f.lower().endswith('.png'):
                    out.append(os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/'))
    return out


def linkage(root):
    recs = []
    insp = os.path.join(root, 'class12-source/inspection')
    for f in sorted(os.listdir(insp)):
        m = re.match(r'^CLASS12_PILOT_BROWSER_QA\.(c12_28[a-z0-9_]*)(?:\.(firefox|webkit))?\.json$', f)
        if not m:
            continue
        qa = json.load(open(os.path.join(insp, f), encoding='utf-8'))
        engine = m.group(2) or 'chrome'
        shots_dir = 'qa-results/c12_28-browser/' + ('shots-ch5-all-widths' if m.group(1).endswith('_ch5') else 'shots')
        for r in qa['results']:
            w = r['viewport'].split('x')[0]
            for stage in ('Seeit', 'Tryit'):
                rel = f"{shots_dir}/{'' if engine == 'chrome' else engine + '_'}{r['id'][6:30]}_{w}_{stage}.png"
                if os.path.exists(os.path.join(root, rel)):
                    recs.append({'checkpoint': '136', 'walk': m.group(1), 'engine': engine, 'viewport': r['viewport'], 'artifact': r['id'],
                                 'stage': stage, 'buildIndexSha256': qa['servedBuild']['indexSha256'], 'path': rel,
                                 'sha256': sha(os.path.join(root, rel)), 'walkResult': 'PASS' if not r['problems'] else 'PROBLEMS'})
    return recs


def main():
    if '--plan' in sys.argv:
        fs = evidence_files(ROOT)
        print(json.dumps({'files': len(fs), 'bytes': sum(os.path.getsize(os.path.join(ROOT, f)) for f in fs),
                          'outsideC1228': [f for f in fs if not f.startswith('qa-results/c12_28-')][:5]}))
        return
    if '--move' in sys.argv:
        dest = os.path.abspath(sys.argv[sys.argv.index('--move') + 1])
        fs = evidence_files(ROOT)
        stray = [f for f in fs if not f.startswith('qa-results/c12_28-')]
        if stray:
            raise SystemExit(f'a PNG outside this checkpoint is in the application tree (expected none): {stray[:3]}')
        links = linkage(ROOT)
        entries = [{'path': r, 'sha256': sha(os.path.join(ROOT, r)), 'bytes': os.path.getsize(os.path.join(ROOT, r)), 'bundle': BUNDLE} for r in fs]
        for e in entries:
            target = os.path.join(dest, 'pragati', e['path'])
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.move(os.path.join(ROOT, e['path']), target)
            if sha(target) != e['sha256']:
                raise SystemExit(f'moved file changed: {e["path"]}')
        prev_idx = json.load(open(os.path.join(ROOT, PREV_INDEX), encoding='utf-8'))
        idx = {'checkpoint': '136', 'rule': 'incremental: only screenshots new at c12.28 are in this bundle; older evidence is referenced, not re-packaged',
               'bundle': BUNDLE, 'bundleSha256': 'recorded outside the application in pragati-c12_28-calculus-batch2-DELIVERY.json (no circular hash)',
               'previous': {'index': PREV_INDEX, 'indexSha256': sha(os.path.join(ROOT, PREV_INDEX)), 'indexedFiles': prev_idx['counts']['total'], 'bundles': PREVIOUS},
               'retrieval': 'extract the application, then the c12.26 EVIDENCE-1 and EVIDENCE-2 bundles, the c12.27 EVIDENCE bundle and this bundle into the same directory',
               'counts': {'files': len(entries), 'bytes': sum(e['bytes'] for e in entries), 'linkedC1228': len(links)},
               'linkage': links, 'files': entries}
        dirs = {}
        for e in entries:
            dirs.setdefault(os.path.dirname(e['path']), []).append(e)
        for d, es in dirs.items():
            ptr = {'checkpoint': '136', 'note': 'The PNG files of this directory were moved byte for byte into an evidence bundle; extract it over this tree to restore them.',
                   'bundle': BUNDLE, 'index': INDEX, 'files': len(es),
                   'sha256OfFileList': hashlib.sha256('\n'.join(f"{e['path']} {e['sha256']}" for e in es).encode()).hexdigest()}
            with open(os.path.join(ROOT, d, 'EVIDENCE_LOCATION.json'), 'w', encoding='utf-8') as fh:
                json.dump(ptr, fh, indent=1); fh.write('\n')
        os.makedirs(os.path.dirname(os.path.join(ROOT, INDEX)), exist_ok=True)
        with open(os.path.join(ROOT, INDEX), 'w', encoding='utf-8') as fh:
            json.dump(idx, fh, indent=1, ensure_ascii=False); fh.write('\n')
        cum = {'checkpoint': '136', 'note': 'every externalized evidence file of checkpoints 134, 135 and 136, with the bundle that holds it',
               'indexes': [*prev_idx['indexes'], {'path': PREV_INDEX, 'sha256': idx['previous']['indexSha256']}, {'path': INDEX, 'sha256': sha(os.path.join(ROOT, INDEX))}],
               'bundles': [*PREVIOUS, {'bundle': BUNDLE, 'sha256': 'see pragati-c12_28-calculus-batch2-DELIVERY.json'}],
               'counts': {**{k: v for k, v in prev_idx['counts'].items() if k != 'total'}, 'c12_28': len(entries), 'total': len(prev_idx['files']) + len(entries)},
               'files': [*prev_idx['files'], *({'path': e['path'], 'sha256': e['sha256'], 'bundle': BUNDLE} for e in entries)]}
        with open(os.path.join(ROOT, CUMULATIVE), 'w', encoding='utf-8') as fh:
            json.dump(cum, fh, indent=1, ensure_ascii=False); fh.write('\n')
        print(json.dumps({**idx['counts'], 'cumulative': cum['counts']}))
        return
    if '--verify-retrieval' in sys.argv:
        i = sys.argv.index('--verify-retrieval')
        app, evs = sys.argv[i + 1], sys.argv[i + 2:]
        cum = json.load(open(os.path.join(app, CUMULATIVE), encoding='utf-8'))
        missing, bad, inapp = [], [], []
        for e in cum['files']:
            if os.path.exists(os.path.join(app, e['path'])):
                inapp.append(e['path'])
            hits = [os.path.join(r, e['path']) for r in evs if os.path.exists(os.path.join(r, e['path']))]
            if not hits:
                missing.append(e['path'])
            elif sha(hits[0]) != e['sha256']:
                bad.append(e['path'])
        for ix in cum['indexes']:
            if sha(os.path.join(app, ix['path'])) != ix['sha256']:
                bad.append('index:' + ix['path'])
        ok = not (missing or bad or inapp)
        print(json.dumps({'ok': ok, 'indexed': len(cum['files']), 'missing': len(missing), 'missingSample': missing[:3], 'mismatched': bad[:5], 'stillInApplication': inapp[:5]}))
        sys.exit(0 if ok else 1)
    print(__doc__); sys.exit(2)


if __name__ == '__main__':
    main()
