#!/usr/bin/env python3
"""Checkpoint 123 — INDEPENDENT validation of the generated Class 12 decomposition.

It imports neither the builder nor the authored unit module. It re-derives every
invariant from the written records and the upstream hardened evidence (atomic audit,
section/subsection intents, visual inventory, obligations, errata, the frozen Class 11
decomposition, the repository tree), never from the builder's own validation booleans
or summary counts, and it pins no totals.

Usage: python3 -I tools/class12/validateDecomposition.py [repoRoot]
Exit 0 = valid; exit 1 = violations (printed as JSON).
"""
import sys
sys.dont_write_bytecode = True
import json, os, re
from collections import Counter, defaultdict
from fractions import Fraction

ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'class12-source')
V = []



def obligation_disposition_ok(o, ledger):
    """c12.24 (checkpoint 132): OPEN with nothing claimed, or SATISFIED_IN_DRAFT_AUTHORING backed by a ledger artifact that
    teaches the obligation's owning unit as a draft through an objective carrying the partial child. Anything else
    (another status, a bare unit id, a missing or reviewed artifact) is a false claim."""
    if o.get('status') == 'OPEN_AUTHORING_OBLIGATION' and o.get('satisfiedBy') is None:
        return True
    sb = o.get('satisfiedBy')
    if o.get('status') != 'SATISFIED_IN_DRAFT_AUTHORING' or not isinstance(sb, dict) or sb.get('humanReviewed') or sb.get('published'):
        return False
    art = next((a for a in (ledger or {}).get('artifacts', []) if a.get('contentArtifactId') == sb.get('artifactId')), None)
    return bool(art) and sb.get('unitId') in (o.get('assignedUnits') or []) and sb.get('unitId') in art.get('canonicalUnitIds', []) \
        and art.get('reviewStatus') == 'authored_draft' and any(sb.get('child') in (ob.get('requirements') or []) for ob in art.get('objectives', []))

def rd(*p):
    with open(os.path.join(SRC, *p), encoding='utf-8') as fh:
        return json.load(fh)


def bad(code, msg):
    V.append({'code': code, 'detail': msg})


def pos(s):
    a, b = re.match(r'p(\d+):(\d+)', s).groups()
    return int(a), int(b)


def main():
    D = rd('CLASS12_DECOMPOSITION.json'); recs = D['records']
    ACC = rd('CLASS12_SOURCE_SCOPE_ACCOUNTING.json'); COV = rd('CLASS12_REQUIREMENT_UNIT_COVERAGE.json')
    G = rd('CLASS12_PREREQUISITE_GRAPH.json'); Q = rd('CLASS12_AUTHORING_QUEUE.json')
    AUD = rd('CLASS12_ATOMIC_AUDIT.json'); SI = rd('CLASS12_SECTION_INTENTS.json'); SSI = rd('CLASS12_SUBSECTION_INTENTS.json')
    VIS = rd('CLASS12_VISUAL_INVENTORY.json'); OBL = rd('CLASS12_AUTHORING_OBLIGATIONS.json'); ERR = rd('CLASS12_SOURCE_ERRATA.json')
    SAF = rd('CLASS12_ERRATA_UNIT_SAFEGUARDS.json'); SEQ = rd('CLASS12_SEQUENCING_EXCEPTION.json')
    FIX = rd('inspection', 'CLASS12_DECOMPOSITION_MATH_FIXTURES.json')
    with open(os.path.join(ROOT, 'class11-source', 'CLASS11_DECOMPOSITION.json'), encoding='utf-8') as fh:
        C11 = {u['unitId'] for u in json.load(fh)}

    # 1 identity
    ids = [r['unitId'] for r in recs]
    for k, n in Counter(ids).items():
        if n > 1: bad('DUPLICATE_UNIT_ID', k)
    R = {r['unitId']: r for r in recs}
    if D['units'] != len(recs): bad('SUMMARY_MISMATCH', 'units field %s vs %d records' % (D['units'], len(recs)))
    for r in recs:
        if not r.get('boundaryRationale') or len(r['boundaryRationale']) < 30:
            bad('MISSING_SPLIT_MERGE_RATIONALE', r['unitId'])

    # 2 requirement ownership, re-derived from unit records against the atomic audit
    owners = defaultdict(list)
    for r in recs:
        for c in r['cbse']['primaryRequirements']: owners[c].append(r['unitId'])
    scopes = {s['id']: s for s in SI['records'] + SSI['records']}
    for c in AUD['children']:
        cid = c['child']; own = owners.get(cid, [])
        if len(own) != 1:
            bad('CBSE_CHILD_OWNERSHIP', '%s owned by %s' % (cid, own)); continue
        seg = c['teach']['at'].split(' ')[0] if c.get('teach') else None
        cited = [x['scope'] for x in [R[own[0]]['sourceOwnership']['primary']] + R[own[0]]['sourceOwnership']['additional']]
        if seg and not (seg in cited or any(s.startswith(seg + '.') or s.startswith(seg + '/') for s in cited) or seg.rsplit('.', 1)[0] in cited):
            bad('WRONG_SOURCE_OWNER', '%s taught at %s but owner %s cites %s' % (cid, seg, own[0], cited))
    for c in owners:
        if c not in {x['child'] for x in AUD['children']}: bad('UNKNOWN_CBSE_CHILD', c)
    for r in recs:
        a = r['assessmentStatus']; prim = r['cbse']['primaryRequirements']
        if a not in ('SUMMATIVE_CORE', 'SUMMATIVE_SUPPORTING', 'NOT_SUMMATIVE_SCOPE'): bad('ASSESSMENT_METADATA', '%s: %s' % (r['unitId'], a))
        if (a == 'SUMMATIVE_CORE') != bool(prim): bad('ASSESSMENT_METADATA', '%s: %s with %d owned children' % (r['unitId'], a, len(prim)))
        if a == 'SUMMATIVE_SUPPORTING' and not (r.get('assessmentBasis') and r['cbse']['supportingRequirements']):
            bad('ASSESSMENT_METADATA', '%s: SUMMATIVE_SUPPORTING without basis/support' % r['unitId'])
        if r['humanReviewed'] if 'humanReviewed' in r else r['authoringReadiness'].get('humanReviewed'):
            bad('MANUFACTURED_REVIEW', r['unitId'])
    for x in COV['records']:
        if x['scopeBasis'] != 'EXPLICIT_CBSE' and x['summativeEligibility'].startswith('ELIGIBLE'):
            bad('OWNER_SCOPE_PRESENTED_AS_EXPLICIT', x['child'])

    # 3 source accounting, re-derived from the intents
    sec_rows = {s['section']: s for s in ACC['sectionRecords']}
    sub_rows = {s['subsection']: s for s in ACC['subsectionRecords']}
    cited_scopes = defaultdict(list)
    for r in recs:
        for x in [r['sourceOwnership']['primary']] + r['sourceOwnership']['additional']:
            cited_scopes[x['scope']].append(r['unitId'])
    for s in SI['records']:
        row = sec_rows.get(s['id'])
        if row is None: bad('OMITTED_SECTION', s['id']); continue
        if not row['disposition']: bad('OMITTED_SECTION', s['id'])
        has_units = bool(cited_scopes.get(s['id'])) or any(f['units'] for f in row['fragments'])
        if not has_units and not row.get('justification'):
            bad('UNJUSTIFIED_NO_UNIT', s['id'])
        if row['disposition'] in ('CANONICAL_UNITS',) and not cited_scopes.get(s['id']):
            bad('UNJUSTIFIED_NO_UNIT', '%s claims units but none cites it' % s['id'])
    for s in SSI['records']:
        if s['id'] not in sub_rows or not cited_scopes.get(s['id']):
            bad('OMITTED_SUBSECTION', s['id'])

    # 4 prerequisites, re-derived from unit records
    edges = [(p['unitId'], r['unitId'], p['strength']) for r in recs for p in r['prerequisites']]
    gedges = {(e['from'], e['to']): e['strength'] for e in G['edges']}
    if set(gedges) != {(a, b) for a, b, _ in edges}: bad('GRAPH_RECORD_MISMATCH', 'graph edges differ from unit prerequisites')
    for a, b, s in edges:
        if a.startswith('C11-'):
            if a not in C11: bad('MISSING_PREREQUISITE', '%s→%s (no such Class 11 unit)' % (a, b))
        elif a not in R: bad('MISSING_PREREQUISITE', '%s→%s' % (a, b))
        if gedges.get((a, b)) != s: bad('GRAPH_RECORD_MISMATCH', '%s→%s' % (a, b))
    req = [(a, b) for a, b, s in edges if s == 'REQUIRED' and a in R]
    indeg = Counter(b for _, b in req); out = defaultdict(list)
    for a, b in req: out[a].append(b)
    ready = [n for n in R if indeg[n] == 0]; seen = 0
    while ready:
        n = ready.pop(); seen += 1
        for m in out[n]:
            indeg[m] -= 1
            if indeg[m] == 0: ready.append(m)
    if seen != len(R): bad('PREREQUISITE_CYCLE', 'REQUIRED subgraph is not acyclic')
    audited = set(map(tuple, G['edgeAudit'].get('auditedRequiredEdges', []))) if 'edgeAudit' in G else set()
    for a, b in audited:
        if gedges.get((a, b)) != 'REQUIRED': bad('REQUIRED_EDGE_WEAKENED', '%s→%s' % (a, b))

    # 5 queue
    qids = [q['unitId'] for q in Q['queue']]
    for n in set(R) - set(qids): bad('QUEUE_MISSING_UNIT', n)
    for k, n in Counter(qids).items():
        if n > 1: bad('QUEUE_DUPLICATE', k)
    qp = {n: i for i, n in enumerate(qids)}
    for a, b in req:
        if a in qp and b in qp and qp[a] > qp[b]: bad('QUEUE_ORDER_VIOLATION', '%s must precede %s' % (a, b))
    PA = SEQ.get('learnAuthoringPilotAuthorization', {})
    pilot = PA.get('status') == 'AUTHORIZED'
    led_path = os.path.join(SRC, 'CLASS12_PILOT_ARTIFACT_LEDGER.json')
    LED = rd('CLASS12_PILOT_ARTIFACT_LEDGER.json') if os.path.exists(led_path) else {'artifacts': [], 'units': []}
    authored = {x['unitId'] for x in LED.get('units', []) if x.get('materiallyAuthored')}
    if Q.get('consumed'): bad('QUEUE_CONSUMED', 'queue marked consumed')
    for qe in Q['queue']:
        if qe['state'] == 'NOT_STARTED':
            if qe['unitId'] in authored: bad('QUEUE_STALE', '%s is authored but still NOT_STARTED' % qe['unitId'])
            continue
        # c12.18: any owner record may authorize a unit; the effective set is their union
        if not pilot or qe['unitId'] not in (SEQ.get('effectiveLearnAuthoring') or PA).get('authorizedUnits', []):
            bad('QUEUE_UNAUTHORIZED_START', '%s is %s without authorization' % (qe['unitId'], qe['state']))
        elif qe['state'] != 'AUTHORED_DRAFT' or qe['unitId'] not in authored:
            bad('QUEUE_UNAUTHORIZED_START', '%s is %s without a materially authored pilot artifact' % (qe['unitId'], qe['state']))

    # 6 obligations
    for o in OBL['obligations']:
        if not obligation_disposition_ok(o, LED):
            bad('OBLIGATION_FALSELY_SATISFIED', o['requirementId'])
        for pc in o['partialChildren']:
            if len(owners.get(pc['child'], [])) != 1: bad('OBLIGATION_WITHOUT_UNIT', o['requirementId'])
            elif o['requirementId'] not in R[owners[pc['child']][0]]['authoringObligationRefs']:
                bad('OBLIGATION_NOT_ON_UNIT', o['requirementId'])
            elif not any(c['type'] == 'PARTIAL_CBSE_REQUIREMENT' and c['ref'] == o['requirementId']
                         for c in R[owners[pc['child']][0]]['authoringReadiness']['mandatoryChecks']):
                bad('OBLIGATION_CHECK_MISSING', o['requirementId'])

    # 7 errata and unresolved safeguards
    unit_err = defaultdict(list)
    for r in recs:
        for e in r['errataRefs']: unit_err[e].append(r['unitId'])
    srows = {x['erratum']: x for x in SAF['records']}
    for e in ERR['entries']:
        if e['id'] not in srows: bad('ERRATUM_DROPPED', e['id']); continue
        if not unit_err.get(e['id']) and not srows[e['id']].get('noUnitReason'):
            bad('ERRATUM_UNLINKED', e['id'])
        if e.get('unresolved'):
            if not unit_err.get(e['id']):
                bad('UNRESOLVED_SAFEGUARD_REMOVED', '%s has no unit' % e['id'])
            for u in unit_err.get(e['id'], []):
                if not any(c['type'] == 'UNRESOLVED_SOURCE_ELEMENT' and c['ref'] == e['id'] for c in R[u]['authoringReadiness']['mandatoryChecks']):
                    bad('UNRESOLVED_SAFEGUARD_REMOVED', '%s on %s' % (e['id'], u))
    for r in recs:
        types = {c['type'] for c in r['authoringReadiness']['mandatoryChecks']}
        if types & {'ERRATUM', 'UNRESOLVED_SOURCE_ELEMENT', 'PARTIAL_CBSE_REQUIREMENT', 'OWNER_SCOPE_DECISION', 'MATHEMATICAL_FIXTURE'} \
                and r['authoringReadiness']['status'] == 'READY_FOR_AUTHORING':
            bad('READINESS_HIDES_SAFEGUARD', r['unitId'])

    # 8 representation linkage, presence recomputed from raw extents
    items = {}
    for f in VIS['figures']:
        p, l = pos(f['captionLine']); items[f['figure']] = (f['file'], p, l)
    for l in VIS['layouts']:
        items[l['id']] = (l['file'], l['pdfPage'], None)
    linked = set()
    for r in recs:
        rep = r['representation']
        for i in rep['requiredRepresentations'] + rep['optionalSupport']:
            linked.add(i)
            if i not in items: bad('FIGURE_LINK_UNKNOWN', '%s: %s' % (r['unitId'], i))
        if rep.get('visuallyDependent') and not rep['requiredRepresentations']:
            bad('MISSING_REQUIRED_FIGURE_LINK', r['unitId'])
        own = [x['scope'] for x in [r['sourceOwnership']['primary']] + r['sourceOwnership']['additional'] if x['scope'] in scopes]
        for i in rep['figuresInSourceScope']:
            f, p, l = items[i]
            if not any(scopes[k]['sourceFile'] == f and
                       (scopes[k]['verifiedExtent']['start']['pdfPage'], scopes[k]['verifiedExtent']['start']['bodyLine']) <= (p, l) <=
                       (scopes[k]['verifiedExtent']['end']['pdfPage'], scopes[k]['verifiedExtent']['end']['bodyLine']) for k in own):
                bad('FIGURE_PRESENCE_WRONG', '%s: %s' % (r['unitId'], i))
        for i in rep['requiredRepresentations']:
            if i in items and i not in rep['figuresInSourceScope'] + rep['layoutsInSourceScope'] + rep['inheritedContext'] and i not in rep['crossScopeLinks']:
                bad('FIGURE_LINK_OUT_OF_SCOPE', '%s: %s' % (r['unitId'], i))
    vl = rd('CLASS12_REPRESENTATION_LINKAGE.json')
    for i in items:
        if i not in linked and i not in vl['withoutUnit']: bad('FIGURE_UNACCOUNTED', i)
    vec06 = R.get('C12-VEC-06')
    if vec06 and not {'Fig 10.16', 'Fig 10.17'} <= set(vec06['representation']['requiredRepresentations']):
        bad('MISSING_REQUIRED_FIGURE_LINK', 'C12-VEC-06 must require Figs 10.16–10.17')

    # 9 mathematics recomputed here (not read from the fixture's own booleans)
    A = [[Fraction(1), 0, 0], [0, 0, 0], [0, 0, 0]]; B = [Fraction(1), Fraction(1), Fraction(0)]
    det = sum(A[0][j] * (A[1][(j + 1) % 3] * A[2][(j + 2) % 3] - A[1][(j + 2) % 3] * A[2][(j + 1) % 3]) for j in range(3))
    cof = [[(A[(i + 1) % 3][(j + 1) % 3] * A[(i + 2) % 3][(j + 2) % 3] - A[(i + 1) % 3][(j + 2) % 3] * A[(i + 2) % 3][(j + 1) % 3]) for j in range(3)] for i in range(3)]
    adjB = [sum(cof[j][i] * B[j] for j in range(3)) for i in range(3)]
    inconsistent = any(all(A[i][j] == 0 for j in range(3)) and B[i] != 0 for i in range(3))
    if not (det == 0 and all(x == 0 for x in adjB) and inconsistent):
        bad('MATH_COUNTEREXAMPLE', 'DET-06 counterexample did not reproduce')
    det06 = R.get('C12-DET-06')
    if det06 and not re.search(r'elimination', det06['objective'] + ' '.join(det06['mathematicalActions'] if isinstance(det06['mathematicalActions'], list) else [det06['mathematicalActions']]), re.I):
        bad('MATH_UNSAFE_OBJECTIVE', 'DET-06 objective does not decide the inconclusive case by elimination')
    if not FIX.get('allHold'): bad('MATH_FIXTURE', 'fixture file reports a failure')
    m, n = 2, 5
    P, Qp = (Fraction(1), Fraction(2)), (Fraction(7), Fraction(-3))
    ext = tuple((m * q - n * p) / (m - n) for p, q in zip(P, Qp))
    # external point R: |PR| : |RQ| = m : n and R is NOT between P and Q (P lies between R and Q since m < n)
    d = lambda X, Y: sum((x - y) ** 2 for x, y in zip(X, Y))
    if d(P, ext) * n * n != d(ext, Qp) * m * m: bad('MATH_FIXTURE', 'external division ratio')
    t = (ext[0] - P[0]) / (Qp[0] - P[0])
    if 0 <= t <= 1: bad('MATH_FIXTURE', 'external division point lies between P and Q')

    # 10 governance
    if SEQ['decompositionAuthorization']['status'] != 'AUTHORIZED': bad('UNAUTHORIZED', 'decomposition not authorized')
    learn = [f for f in os.listdir(os.path.join(ROOT, 'src', 'curriculum')) if re.search(r'class12', f, re.I)]
    if not pilot:
        if PA.get('status') != 'NOT_AUTHORIZED':
            bad('UNAUTHORIZED_LEARN_AUTHORING', 'pilot authorization status changed without an owner record')
        if learn: bad('UNAUTHORIZED_LEARN_AUTHORING', str(learn))
        if D.get('learnArtifacts') != 0 or LED['artifacts']: bad('UNAUTHORIZED_LEARN_AUTHORING', 'learn artifacts exist')
    else:
        if PA.get('record') != 'OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT' or [h.get('status') for h in PA.get('history', [])] != ['NOT_AUTHORIZED', 'AUTHORIZED']:
            bad('UNAUTHORIZED_LEARN_AUTHORING', 'pilot authorization lacks the owner record or its history')
        EFF = SEQ.get('effectiveLearnAuthoring') or {'authorizedUnits': PA.get('authorizedUnits', []), 'authorizedModules': PA.get('authorizedModules', [])}
        recs_ = [PA] + [b_ for b_ in SEQ.get('learnAuthoringBatchAuthorizations', []) if b_.get('status') == 'AUTHORIZED']
        if sorted(EFF['authorizedUnits']) != sorted(u for r_ in recs_ for u in r_['authorizedUnits']):
            bad('UNAUTHORIZED_LEARN_AUTHORING', 'effective authorized units are not the union of the owner records')
        for b_ in recs_[1:]:
            if [h.get('status') for h in b_.get('history', [])] != ['NOT_AUTHORIZED', 'AUTHORIZED']:
                bad('UNAUTHORIZED_LEARN_AUTHORING', 'batch authorization %s lacks its history' % b_.get('record'))
        stray = [f for f in learn if f not in EFF['authorizedModules']]
        if stray: bad('UNAUTHORIZED_LEARN_AUTHORING', 'modules outside the authorization: %s' % stray)
        for a in LED['artifacts']:
            outside = [u for u in a['canonicalUnitIds'] if u not in EFF['authorizedUnits']]
            if outside: bad('UNAUTHORIZED_LEARN_AUTHORING', '%s authors %s' % (a['contentArtifactId'], outside))
            if a.get('reviewStatus') != 'authored_draft': bad('MANUFACTURED_REVIEW', a['contentArtifactId'])
        if D.get('learnArtifacts') != len(LED['artifacts']): bad('SUMMARY_MISMATCH', 'learnArtifacts disagrees with the pilot ledger')

    print(json.dumps({'valid': not V, 'violations': V, 'units': len(recs), 'checkedEdges': len(edges)}, ensure_ascii=False, indent=1))
    sys.exit(1 if V else 0)


if __name__ == '__main__':
    main()
