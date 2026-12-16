"""Two-package evidence retention (checkpoint 134, v0.84.0-c12.26; brief §39–§40).

Screenshots are INSPECTION evidence: no test, build or tool reads them (consumers inspected at c12.26 and recorded
in the index under "consumerInspection"). They are moved, byte for byte, out of the application tree into a sibling
evidence tree, so the application archive (Package A) is reproducible on its own and the screenshots travel in
Package B, linked by EVIDENCE_INDEX (path, SHA-256, size, part) and, for this checkpoint's walks, by linkage records
(engine, viewport, artifact, stage, served build identity, walk result).

Only PNG files under the listed evidence roots move. Nothing else is excluded, nothing is deleted, and historical
manifests are not rewritten: a historical manifest that lists a moved PNG is satisfied by extracting Package B over
Package A (verified by --verify-retrieval).

Usage:
  python3 -I tools/class12/evidencePackage134.py --plan
  python3 -I tools/class12/evidencePackage134.py --move EVIDENCE_ROOT
  python3 -I tools/class12/evidencePackage134.py --verify-retrieval APP_ROOT EVIDENCE_ROOT [EVIDENCE_ROOT ...]
  python3 -I tools/class12/evidencePackage134.py --check-history
"""
import hashlib, json, os, re, shutil, sys
sys.dont_write_bytecode = True

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
INDEX = 'qa-results/c12_26-evidence/EVIDENCE_INDEX.json'
# Part 1: the older evidence; part 2: c12.23 onwards. Distinct contents, each its own archive.
PART2 = re.compile(r'^qa-results/c12_2[3-9]-')
ROOTS = ['screenshots', 'screenshots-v073', 'comparisons', 'qa-results']
CONSUMERS = {
    'searched': 'src/**/*.ts(x), tools/**/*.mjs|py|sh for .png, "shots", "screenshots" and directory reads',
    'readers': [],
    'producersOnly': ['tools/browser-qa/walkClass12Pilot.mjs (writes shots)', 'tools/visualQa.mjs, tools/*Shots.mjs (write screenshots, screenshots-v073)'],
    'mentions': 'test files and AI-review helpers mention screenshots in prose (findings), never read them',
    'conclusion': 'no executable consumer reads a PNG; the application archive does not depend on them',
}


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


def idx_bundle(part):
    return f'pragati-c12_26-calculus-pilot-EVIDENCE-{part}.zip'


def linkage(root):
    """Link each c12.26 screenshot to its walk record: engine, viewport, artifact, stage, build identity, result."""
    recs = []
    insp = os.path.join(root, 'class12-source/inspection')
    for f in sorted(os.listdir(insp)):
        m = re.match(r'^CLASS12_PILOT_BROWSER_QA\.(c12_26[a-z0-9_]*)(?:\.(firefox|webkit))?\.json$', f)
        if not m:
            continue
        qa = json.load(open(os.path.join(insp, f), encoding='utf-8'))
        engine = m.group(2) or 'chrome'
        shots_dir = 'qa-results/c12_26-browser/' + ('shots-ch5-all-widths' if m.group(1).endswith('_ch5') else 'shots')
        for r in qa['results']:
            w = r['viewport'].split('x')[0]
            for stage in ('Seeit', 'Tryit'):
                name = f"{'' if engine == 'chrome' else engine + '_'}{r['id'][6:30]}_{w}_{stage}.png"
                rel = f'{shots_dir}/{name}'
                if os.path.exists(os.path.join(root, rel)):
                    recs.append({'checkpoint': '134', 'walk': m.group(1), 'engine': engine, 'viewport': r['viewport'], 'artifact': r['id'],
                                 'stage': stage, 'buildIndexSha256': qa['servedBuild']['indexSha256'], 'path': rel,
                                 'sha256': sha(os.path.join(root, rel)), 'walkResult': 'PASS' if not r['problems'] else 'PROBLEMS'})
    return recs


def main():
    if '--plan' in sys.argv:
        fs = evidence_files(ROOT)
        size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in fs)
        print(json.dumps({'files': len(fs), 'bytes': size, 'part2': sum(1 for f in fs if PART2.match(f))}))
        return
    if '--move' in sys.argv:
        dest = os.path.abspath(sys.argv[sys.argv.index('--move') + 1])
        links = linkage(ROOT)
        fs = evidence_files(ROOT)
        entries = []
        for rel in fs:
            src = os.path.join(ROOT, rel)
            entries.append({'path': rel, 'sha256': sha(src), 'bytes': os.path.getsize(src), 'part': 2 if PART2.match(rel) else 1})
        for e in entries:
            target = os.path.join(dest, f"part{e['part']}", 'pragati', e['path'])
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.move(os.path.join(ROOT, e['path']), target)
            if sha(target) != e['sha256']:
                raise SystemExit(f'moved file changed: {e["path"]}')
        idx = {'checkpoint': '134', 'rule': __doc__.strip().splitlines()[2].strip(), 'consumerInspection': CONSUMERS,
               'packages': {'A': 'pragati-c12_26-calculus-pilot-FIRST-GREEN.zip (application, no externalized PNG)',
                            'B1': 'pragati-c12_26-calculus-pilot-EVIDENCE-1.zip (evidence bundle 1: screenshots before c12.23)',
                            'B2': 'pragati-c12_26-calculus-pilot-EVIDENCE-2.zip (evidence bundle 2: c12.23 onwards, including this checkpoint)',
                            'why two bundles': 'one evidence archive would be about 380 MB; two independently verified bundles keep each delivery well below 400 MiB'},
               'retrieval': 'extract A, then B1 and B2 into the same directory; every path below then exists with its SHA-256',
               'counts': {'files': len(entries), 'bytes': sum(e['bytes'] for e in entries),
                          'part1': sum(1 for e in entries if e['part'] == 1), 'part2': sum(1 for e in entries if e['part'] == 2),
                          'linkedC1226': len(links)},
               'linkage': links, 'files': entries}
        # a pointer in every directory that lost files, so no historical reference becomes an unexplained broken path
        dirs = {}
        for e in entries:
            dirs.setdefault(os.path.dirname(e['path']), []).append(e)
        for d, es in dirs.items():
            ptr = {'checkpoint': '134', 'note': 'The PNG files of this directory were moved byte for byte into an evidence bundle; extract it over this tree to restore them.',
                   'bundle': idx_bundle(es[0]['part']), 'index': INDEX, 'files': len(es), 'sha256OfFileList': hashlib.sha256('\n'.join(f"{e['path']} {e['sha256']}" for e in es).encode()).hexdigest()}
            with open(os.path.join(ROOT, d, 'EVIDENCE_LOCATION.json'), 'w', encoding='utf-8') as fh:
                json.dump(ptr, fh, indent=1); fh.write('\n')
        os.makedirs(os.path.dirname(os.path.join(ROOT, INDEX)), exist_ok=True)
        with open(os.path.join(ROOT, INDEX), 'w', encoding='utf-8') as fh:
            json.dump(idx, fh, indent=1, ensure_ascii=False); fh.write('\n')
        print(json.dumps(idx['counts']))
        return
    if '--verify-retrieval' in sys.argv:
        i = sys.argv.index('--verify-retrieval')
        app, evs = sys.argv[i + 1], sys.argv[i + 2:]
        idx = json.load(open(os.path.join(app, INDEX), encoding='utf-8'))
        missing, bad, inapp = [], [], []
        for e in idx['files']:
            if os.path.exists(os.path.join(app, e['path'])):
                inapp.append(e['path'])
            hits = [os.path.join(r, e['path']) for r in evs if os.path.exists(os.path.join(r, e['path']))]
            if not hits:
                missing.append(e['path'])
            elif sha(hits[0]) != e['sha256']:
                bad.append(e['path'])
        for lk in idx['linkage']:
            if not any(x['path'] == lk['path'] and x['sha256'] == lk['sha256'] for x in idx['files']):
                bad.append('linkage:' + lk['path'])
        ok = not (missing or bad or inapp)
        print(json.dumps({'ok': ok, 'indexed': len(idx['files']), 'missing': missing[:5], 'mismatched': bad[:5], 'stillInApplication': inapp[:5]}))
        sys.exit(0 if ok else 1)
    if '--check-history' in sys.argv:
        # every moved file that a historical manifest lists must carry that manifest's SHA-256 (nothing was altered)
        idx = json.load(open(os.path.join(ROOT, INDEX), encoding='utf-8'))
        out = {}
        for name in sorted(f for f in os.listdir(ROOT) if re.match(r'^CHECKPOINT_\d+_MANIFEST\.json$', f) and f != 'CHECKPOINT_134_MANIFEST.json'):
            hist = json.load(open(os.path.join(ROOT, name), encoding='utf-8')).get('files', {})
            listed = [e for e in idx['files'] if e['path'] in hist]
            out[name] = {'movedFilesListed': len(listed), 'sha256Matches': sum(1 for e in listed if hist[e['path']] == e['sha256']),
                         'mismatches': [e['path'] for e in listed if hist[e['path']] != e['sha256']][:5]}
        newer = [e for e in idx['files'] if e['path'].startswith('qa-results/c12_26-')]
        res = {'historicalManifests': out, 'newAtC1226': len(newer), 'ok': all(v['movedFilesListed'] == v['sha256Matches'] for v in out.values())}
        print(json.dumps(res)); sys.exit(0 if res['ok'] else 1)
    print(__doc__); sys.exit(2)


if __name__ == '__main__':
    main()
