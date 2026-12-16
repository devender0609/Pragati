#!/usr/bin/env python3
"""Checkpoint 121 — adversarial mutation tests for Class 12 inspection closure.

Each mutation is applied to an ISOLATED COPY of class12-source (the PDFs are
symlinked read-only, everything else is copied) and tools/class12; the closure
generators are re-run inside the copy and closure is re-evaluated there. The
production tree is never written: its readings digest is checked before and
after. No mutated or fabricated reading ever enters production.

Closure (what the c12.12 closure tests rely on):
  notation inventory complete, evidence contract with 0 rejected readings,
  visual inventory complete, page-inspection accounting complete.

Usage: python3 -I tools/class12/mutationHarness.py   (prints a JSON report)
Exit 0 only if the unmutated copy closes and every mutation breaks closure.
"""
import sys
sys.dont_write_bytecode = True
import hashlib, json, os, shutil, subprocess, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
GENS = ['visualInventory', 'notationInventory', 'pageInspectionAccounting']


def tree_digest(path):
    h = hashlib.sha256()
    for dp, dn, fn in sorted(os.walk(path)):
        dn.sort()
        for f in sorted(fn):
            p = os.path.join(dp, f)
            h.update(os.path.relpath(p, path).encode())
            with open(p, 'rb') as fh:
                h.update(fh.read())
    return h.hexdigest()


def load(root, rel):
    with open(os.path.join(root, rel), encoding='utf-8') as fh:
        return json.load(fh)


def save(root, rel, doc):
    with open(os.path.join(root, rel), 'w', encoding='utf-8') as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=1)


RD = 'class12-source/inspection/readings/'


def m_delete_family_reading(root):
    d = load(root, RD + 'ch07.json'); del d['pages']['45']['notation']['INT']; save(root, RD + 'ch07.json', d)
    return 'deleted ch07 p45 notation INT'


def m_generic_reading(root):
    d = load(root, RD + 'ch07.json'); d['pages']['45']['notation']['INT'] = 'verified on the rendered page'; save(root, RD + 'ch07.json', d)
    return "ch07 p45 INT replaced by 'verified on the rendered page'"


def m_generic_reading_checked(root):
    d = load(root, RD + 'ch10.json')
    pg = next(p for p, e in d['pages'].items() if (e.get('notation') or {}).get('VEC'))
    d['pages'][pg]['notation']['VEC'] = 'checked'; save(root, RD + 'ch10.json', d)
    return "ch10 p%s VEC replaced by 'checked'" % pg


def m_empty_figure_label(root):
    d = load(root, RD + 'ch05.json'); d['pages']['6']['figures']['Fig 5.3']['labels'] = ''; save(root, RD + 'ch05.json', d)
    return 'Fig 5.3 labels emptied'


def m_generic_figure_label(root):
    d = load(root, RD + 'ch05.json'); d['pages']['6']['figures']['Fig 5.3']['labels'] = 'verified'; save(root, RD + 'ch05.json', d)
    return "Fig 5.3 labels replaced by 'verified'"


def m_wrong_page_id(root):
    d = load(root, RD + 'ch05.json'); d['pages']['600'] = d['pages'].pop('6'); save(root, RD + 'ch05.json', d)
    return 'ch05 reading for p6 re-keyed to p600 (a page lemh105.pdf does not have)'


def m_swapped_page_id(root):
    d = load(root, RD + 'ch05.json'); d['pages']['6'], d['pages']['7'] = d['pages']['7'], d['pages']['6']; save(root, RD + 'ch05.json', d)
    return 'ch05 readings for p6 and p7 swapped'


def m_layout_removed(root):
    for c in range(1, 14):
        rel = RD + 'ch%02d.json' % c
        d = load(root, rel)
        for p, e in d['pages'].items():
            if e.get('layouts'):
                e['layouts'] = {}
                save(root, rel, d)
                return 'layouts removed from ch%02d p%s' % (c, p)
    raise SystemExit('no layout found to mutate')


def m_meaning_removed(root):
    d = load(root, RD + 'ch07.json'); del d['pages']['10']['meaning']; save(root, RD + 'ch07.json', d)
    return 'meaning removed from ch07 p10 (instructional page)'


def m_meaning_generic(root):
    d = load(root, RD + 'ch07.json'); d['pages']['10']['meaning'] = 'Read.'; save(root, RD + 'ch07.json', d)
    return "meaning of ch07 p10 replaced by 'Read.'"


def m_multipage_missing_one(root):
    inv = load(root, 'class12-source/CLASS12_NOTATION_INVENTORY.json')
    rec = next(r for r in inv['records'] if r['requiredPages'] >= 3 and r['chapter'] == 7 and r['family'] == 'INTEGRAL_WITH_LIMITS')
    p = rec['pages'][1]['pdfPage']
    d = load(root, RD + 'ch07.json'); del d['pages'][str(p)]['notation']['INT']; save(root, RD + 'ch07.json', d)
    return 'record %s/%s (%d pages): INT reading removed from its page %d only' % (rec['segment'], rec['family'], rec['requiredPages'], p)


MUTATIONS = [
    ('deleted_family_reading', m_delete_family_reading),
    ('generic_reading_text', m_generic_reading),
    ('generic_reading_checked', m_generic_reading_checked),
    ('figure_label_emptied', m_empty_figure_label),
    ('figure_label_generic', m_generic_figure_label),
    ('wrong_source_page_id', m_wrong_page_id),
    ('swapped_source_page_ids', m_swapped_page_id),
    ('layout_contents_removed', m_layout_removed),
    ('instructional_page_without_meaning', m_meaning_removed),
    ('instructional_page_generic_meaning', m_meaning_generic),
    ('multipage_record_missing_one_page', m_multipage_missing_one),
]


def make_copy():
    tmp = tempfile.mkdtemp(prefix='pragati-mut-')
    src = os.path.join(ROOT, 'class12-source')
    dst = os.path.join(tmp, 'class12-source')
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns('pdfs'))
    os.symlink(os.path.join(src, 'pdfs'), os.path.join(dst, 'pdfs'))
    os.makedirs(os.path.join(tmp, 'tools'))
    shutil.copytree(os.path.join(ROOT, 'tools', 'class12'), os.path.join(tmp, 'tools', 'class12'),
                    ignore=shutil.ignore_patterns('__pycache__'))
    return tmp


def closure(root):
    for g in GENS:
        r = subprocess.run([sys.executable, '-I', os.path.join(root, 'tools', 'class12', g + '.py')],
                           capture_output=True, text=True, cwd=root)
        if r.returncode != 0:
            return {'closes': False, 'generatorFailed': g, 'stderr': r.stderr[-400:]}
    nota = load(root, 'class12-source/CLASS12_NOTATION_INVENTORY.json')
    vis = load(root, 'class12-source/CLASS12_VISUAL_INVENTORY.json')
    pia = load(root, 'class12-source/CLASS12_PAGE_INSPECTION_ACCOUNTING.json')
    facts = {'notationComplete': nota['complete'],
             'notationVerified': '%d/%d' % (nota['visuallyVerified'], nota['required']),
             'contractRejected': nota['evidenceContract']['familyReadingsRejected'],
             'visualComplete': vis['complete'],
             'visualVerified': '%d+%d/%d' % (vis['labelsVerified'], vis['layoutContentsVerified'], vis['required']),
             'pageAccountingComplete': pia['complete'],
             'unresolvedPages': len(pia['unresolved']), 'orphanReadings': len(pia.get('orphanReadings', []))}
    facts['closes'] = bool(facts['notationComplete'] and facts['contractRejected'] == 0 and facts['visualComplete']
                           and facts['pageAccountingComplete'])
    return facts


def main():
    prod_before = tree_digest(os.path.join(ROOT, 'class12-source', 'inspection', 'readings'))
    out = {'generatedBy': 'tools/class12/mutationHarness.py (checkpoint 121)', 'isolation': 'temporary copies; PDFs symlinked; production never written',
           'baseline': None, 'mutations': []}
    tmp = make_copy()
    try:
        out['baseline'] = closure(tmp)
    finally:
        shutil.rmtree(tmp)
    for name, fn in MUTATIONS:
        tmp = make_copy()
        try:
            what = fn(tmp)
            res = closure(tmp)
        finally:
            shutil.rmtree(tmp)
        out['mutations'].append({'mutation': name, 'applied': what, 'result': res, 'closureFails': not res['closes']})
    prod_after = tree_digest(os.path.join(ROOT, 'class12-source', 'inspection', 'readings'))
    out['productionReadingsDigestBefore'] = prod_before
    out['productionReadingsDigestAfter'] = prod_after
    out['productionUntouched'] = prod_before == prod_after
    out['allMutationsBreakClosure'] = all(m['closureFails'] for m in out['mutations'])
    out['ok'] = bool(out['baseline']['closes'] and out['allMutationsBreakClosure'] and out['productionUntouched'])
    print(json.dumps(out, ensure_ascii=False, indent=1))
    if '--write' in sys.argv:
        with open(os.path.join(ROOT, 'class12-source', 'inspection', 'CLASS12_MUTATION_TEST_REPORT.json'), 'w', encoding='utf-8') as fh:
            json.dump(out, fh, ensure_ascii=False, indent=1); fh.write('\n')
    sys.exit(0 if out['ok'] else 1)


if __name__ == '__main__':
    main()
