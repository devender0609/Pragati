#!/usr/bin/env python3
"""Checkpoint 121 — generate the risk-stratified provenance audit of the inherited
readings (chapters 1–6, chapter 7 pages 1–40) from the authored audit input.

For every audited page the generator derives, from the actual files:
  * the source file's SHA-256 and the page's printed folio,
  * the claims compared (the reading's meaning, each figure, each layout and each
    notation family reading), so the claim list cannot drift from the readings,
  * matches = claims − discrepancies (a NOTE is not a discrepancy).
It refuses to run if a page is outside the inherited block or has no reading.

Output: class12-source/inspection/CLASS12_PROVENANCE_AUDIT_C1213.json
"""
import sys
sys.dont_write_bytecode = True
import hashlib, json, os
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import readingsLib as RL  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'class12-source')
INS = os.path.join(SRC, 'inspection')


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as fh:
        for b in iter(lambda: fh.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def main():
    inp = json.load(open(os.path.join(INS, 'CLASS12_PROVENANCE_AUDIT_INPUT_C1213.json'), encoding='utf-8'))
    rd = RL.chapters()
    cons = json.load(open(os.path.join(SRC, 'CLASS12_WHOLE_BOOK_CONSISTENCY.json')))
    start = {c['chapter']: c['startFolio'] for c in cons['folioContinuity']}
    inherited = sum(len(rd[c]['pages']) for c in range(1, 7)) + sum(1 for p in rd[7]['pages'] if int(p) <= 40)
    digests, rows = {}, []
    for pg in inp['pages']:
        c, p = pg['chapter'], pg['pdfPage']
        if not (1 <= c <= 6 or (c == 7 and p <= 40)):
            sys.exit('page outside the inherited block: ch%d p%d' % (c, p))
        d = rd[c]
        e = d['pages'].get(p)
        if e is None:
            sys.exit('no reading for ch%d p%d' % (c, p))
        f = d['file']
        if f not in digests:
            digests[f] = sha(os.path.join(SRC, 'pdfs', f))
        claims = ['meaning']
        claims += ['figure %s (labels, relationship)' % k for k in (e.get('figures') or {})]
        claims += ['layout %s' % k for k in RL.page_layouts(e)]
        claims += ['notation %s' % k for k in (e.get('notation') or {})]
        claims += ['finding %s' % (RL.err_ids(x)[0] if RL.err_ids(x) else 'note') for x in RL.findings(e)]
        disc = [x for x in pg['discrepancies'] if x['severity'] != 'NONE']
        sev = max((x['severity'] for x in disc), key=['LOW', 'MEDIUM', 'HIGH'].index) if disc else 'NONE'
        types = sorted({('figure' if e.get('figures') else None), ('layout' if RL.page_layouts(e) else None),
                        ('erratum' if RL.findings(e) else None)} - {None} | {k for k in (e.get('notation') or {})})
        rows.append({'file': f, 'sha256': digests[f], 'chapter': c, 'pdfPage': p, 'folio': start[c] + p - 1,
                     'render': pg['render'], 'contentTypes': types, 'claimsChecked': claims,
                     'claimCount': len(claims), 'matches': len(claims) - len(disc),
                     'discrepancies': pg['discrepancies'], 'severity': sev,
                     'action': '; '.join(x['action'] for x in pg['discrepancies']) or 'none'})
    per = Counter(r['chapter'] for r in rows)
    minimum = {c: (6 if c == 7 else 3) for c in range(1, 8)}
    short = {c: per[c] for c in minimum if per[c] < minimum[c]}
    if short:
        sys.exit('below the per-chapter minimum: %s' % short)
    out = {'generatedBy': 'tools/class12/provenanceAudit.py (checkpoint 121)',
           'scope': inp['scope'], 'selection': inp['selection'],
           'inheritedPages': inherited, 'auditedPages': len(rows),
           'auditedPerChapter': {str(k): v for k, v in sorted(per.items())},
           'perChapterMinimum': {str(k): v for k, v in minimum.items()},
           'claimsChecked': sum(r['claimCount'] for r in rows),
           'claimsMatched': sum(r['matches'] for r in rows),
           'discrepanciesBySeverity': dict(Counter(x['severity'] for r in rows for x in r['discrepancies'] if x['severity'] != 'NONE')),
           'pagesWithDiscrepancy': sum(1 for r in rows if r['severity'] != 'NONE'),
           'expansion': inp['expansion'], 'relatedFindings': inp.get('relatedFindings', []), 'limits': inp['limits'],
           'exhaustive': False,
           'provenanceDisclosure': 'readings/PROVENANCE.json remains ACCEPTED_WITH_DISCLOSED_PROVENANCE; this sample does not upgrade it to independent verification of every page',
           'historyNotCounted': inp['historyNotCounted'],
           'fileDigests': digests, 'pages': rows}
    with open(os.path.join(INS, 'CLASS12_PROVENANCE_AUDIT_C1213.json'), 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    print(json.dumps({k: out[k] for k in ('inheritedPages', 'auditedPages', 'auditedPerChapter', 'claimsChecked', 'claimsMatched',
                                          'discrepanciesBySeverity', 'pagesWithDiscrepancy')}))


if __name__ == '__main__':
    main()
