#!/usr/bin/env python3
"""Checkpoint 122 — build the canonical Class 12 instructional decomposition.

Input:  tools/class12/decompositionUnits.py (authored units) and the hardened
        records in class12-source/ (section/subsection intents, atomic audit,
        NCERT-only dispositions, unnumbered accounting, introductions, errata,
        obligations, architecture audit) plus the frozen Class 11 decomposition
        (read-only, for prerequisite IDs).
Output (class12-source/):
  CLASS12_DECOMPOSITION.json               canonical units, full schema
  CLASS12_SOURCE_SCOPE_ACCOUNTING.json     every numbered section and subsection, fragments, unnumbered segments
  CLASS12_REQUIREMENT_UNIT_COVERAGE.json   every CBSE child requirement → units
  CLASS12_PREREQUISITE_GRAPH.json          validated DAG incl. Class 11 units
  CLASS11_TO_CLASS12_TRANSITION_AUDIT.json per-unit transition
  CLASS12_ARCHITECTURE_REQUIREMENTS_MAP.json hybrid-direction capability map (nothing implemented)
  CLASS12_GRANULARITY_RISK.json            planning findings (no artifact denominator)
  CLASS12_ERRATA_UNIT_SAFEGUARDS.json      56 errata → units
  CLASS12_AUTHORING_QUEUE.json             generated from unit statuses; not consumed
Every total is counted from the records; the script refuses to write if any
validation fails. Planned unit coverage is never authored Learn coverage.
Usage (from repo root): python3 -I tools/class12/buildDecomposition.py
"""
import sys
sys.dont_write_bytecode = True
import json, os, re
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decompositionUnits as DU  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'class12-source')
GEN = 'tools/class12/buildDecomposition.py (checkpoints 122–124, c12.14–c12.16)'
COVERAGE_RULE = ('planned assignment of a requirement to a canonical unit only; it is NOT authored Learn coverage and '
                 'NOT material lesson coverage (authored Learn coverage is recorded only in CLASS12_LEARN_COVERAGE.json)')
ERRORS = []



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

def rd(name):
    with open(os.path.join(SRC, name), encoding='utf-8') as fh:
        return json.load(fh)


def fail(msg):
    ERRORS.append(msg)


CAPABILITY = {
    'relations': 'relation properties: reflexive, symmetric, transitive, equivalence classes',
    'functions': 'one-one / onto / bijective; inverse of a function',
    'inverse-trig': 'principal-value branches of inverse trigonometric functions',
    'matrices': 'matrices: order, types, equality, operations, transpose, symmetric/skew',
    'determinants': 'determinants, minors, cofactors, adjoint, inverse',
    'det-area': 'area of a triangle by determinant',
    'linear-systems': 'consistency and solution of AX = B',
    'continuity': 'continuity at a point / on a set',
    'derivatives': 'chain, implicit, inverse-trig, log, parametric, second derivatives',
    'exp-log': 'exp and log functions',
    'extrema': 'monotonicity, critical points, extrema tests',
    'rates': 'rates of change',
    'indefinite': 'indefinite integration (antiderivative families + C)',
    'definite': 'definite integrals, FTC, properties',
    'area': 'area under simple curves',
    'diffeq': 'differential equations: order, degree, solutions, three methods',
    'vectors': 'free vectors, components, section formula',
    'vector-products': 'dot product, projection, cross product',
    'lines3d': 'lines in space: DCs/DRs, equations, angle, shortest distance',
    'lp': 'linear programming: feasible region, corner points, unbounded/infeasible',
    'conditional': 'conditional probability, independence, total probability, Bayes',
}
IMPL = {'REUSABLE': 'A', 'EXTENDABLE': 'B', 'NEW_MODEL_REQUIRED': 'C'}
IMPL_MEANING = {'A': 'existing semantic model reused', 'B': 'existing model must be extended', 'C': 'new domain model required'}
LEVEL = ['LOW', 'MEDIUM', 'HIGH']
ASSESS_VOCAB = ('SUMMATIVE_CORE', 'SUMMATIVE_SUPPORTING', 'NOT_SUMMATIVE_SCOPE')
CONTEXT_INTROS = {'MOTIVATIONAL_FRAMING', 'MOTIVATING_PROBLEM'}
UNNUMBERED_DISPOSITION = {
    'MISC_EXAMPLES': 'SYNTHESIS', 'MISC_EXERCISE': 'PRACTICE', 'SUMMARY': 'REVIEW', 'HISTORICAL_NOTE': 'NON_INSTRUCTIONAL',
    'SUPPLEMENTARY_MATERIAL': 'OPTIONAL_ENRICHMENT', 'APPENDICES': 'OPTIONAL_ENRICHMENT', 'ANSWERS': 'REFERENCE_ONLY',
    'NOTES_PAGES': 'NON_INSTRUCTIONAL', 'PRELIMS': 'NON_INSTRUCTIONAL', 'PORTRAIT_CAPTIONS': 'NON_INSTRUCTIONAL',
}


_SRC_INDEX = None


def symbol_exists(fname, sym):
    """True if a non-test file named fname under src/ exports or declares sym (verified against the repository)."""
    global _SRC_INDEX
    if _SRC_INDEX is None:
        _SRC_INDEX = {}
        for d, dirs, files in os.walk(os.path.join(ROOT, 'src')):
            dirs[:] = [x for x in dirs if x != '__tests__']
            for f in files:
                _SRC_INDEX.setdefault(f, []).append(os.path.join(d, f))
    paths = ([os.path.normpath(os.path.join(ROOT, 'src', 'curriculum', fname))] if '/' in fname else _SRC_INDEX.get(fname, []))
    for path in paths:
        if not os.path.isfile(path):
            continue
        with open(path, encoding='utf-8') as fh:
            text = fh.read()
        if re.search(r'(export\s+(declare\s+)?(async\s+)?(function|const|class|interface|type|let)\s+%s\b)|(export\s*\{[^}]*\b%s\b)' % (re.escape(sym), re.escape(sym)), text):
            return True
    return False


def topo_order(ids, edges, order_key):
    indeg = {i: 0 for i in ids}
    out = defaultdict(list)
    for a, b in edges:          # a must come before b
        indeg[b] += 1
        out[a].append(b)
    ready = sorted([i for i in ids if indeg[i] == 0], key=order_key)
    res = []
    while ready:
        n = ready.pop(0)
        res.append(n)
        for m in out[n]:
            indeg[m] -= 1
            if indeg[m] == 0:
                ready.append(m)
                ready.sort(key=order_key)
    return res if len(res) == len(ids) else None


def main():
    SI, SSI = rd('CLASS12_SECTION_INTENTS.json'), rd('CLASS12_SUBSECTION_INTENTS.json')
    AUD, NCO, UNN = rd('CLASS12_ATOMIC_AUDIT.json'), rd('CLASS12_NCERT_ONLY_DISPOSITIONS.json'), rd('CLASS12_UNNUMBERED_SOURCE_ACCOUNTING.json')
    INTRO, ERR, OBL = rd('CLASS12_INTRODUCTION_DISPOSITIONS.json'), rd('CLASS12_SOURCE_ERRATA.json'), rd('CLASS12_AUTHORING_OBLIGATIONS.json')
    ARCH, SEQ, REG = rd('CLASS12_ARCHITECTURE_GAP_AUDIT.json'), rd('CLASS12_SEQUENCING_EXCEPTION.json'), rd('CLASS12_POLICY_REGISTER.json')
    with open(os.path.join(ROOT, 'class11-source', 'CLASS11_DECOMPOSITION.json'), encoding='utf-8') as fh:
        C11 = {u['unitId']: u for u in json.load(fh)}

    if SEQ['decompositionAuthorization']['status'] != 'AUTHORIZED':
        sys.exit('canonical decomposition is not authorized (CLASS12_SEQUENCING_EXCEPTION.json)')

    sections = {s['id']: s for s in SI['records']}
    subsections = {s['id']: s for s in SSI['records']}
    scopes = {**sections, **subsections}
    intros = {x['section']: x['disposition'] for x in INTRO['introductions']}
    fragments = {f['id']: dict(f, section=k) for k, s in NCO['sections'].items() for f in s['fragments']}
    unnumbered = {}
    for kind, items in UNN['segments'].items():
        for it in items:
            unnumbered[it['id']] = dict(it, kind=kind)
    children = {c['child']: c for c in AUD['children']}
    parents = {p['parent']: p for p in AUD['parents']}
    caps = {c['capability']: c for c in ARCH['capabilities']}
    errata = {e['id']: e for e in ERR['entries']}
    order_of = {}
    for i, sid in enumerate(list(sections) + list(subsections)):
        order_of[sid] = i

    def scope_key_order(k):
        parts = re.split(r'[./]', k.split('.MISC')[0])
        nums = [int(p) for p in parts if p.isdigit()]
        return nums + [0] * (4 - len(nums))

    units = DU.UNITS
    uid = [u['id'] for u in units]
    if len(set(uid)) != len(uid):
        fail('duplicate unit ids: %s' % [k for k, v in Counter(uid).items() if v > 1])
    U = {u['id']: u for u in units}

    # ---------------------------------------------------------------- unit records
    def source_kind(k):
        if k in sections: return 'NCERT_SECTION'
        if k in subsections: return 'NCERT_SUBSECTION'
        if k in fragments: return 'NCERT_SCOPE_FRAGMENT'
        if k in unnumbered: return 'NCERT_UNNUMBERED_SEGMENT'
        return None

    def source_role(k):
        if k in sections and k in intros:
            return 'CONTEXT' if intros[k] in CONTEXT_INTROS else 'INTRODUCTION_' + intros[k]
        if k in unnumbered: return 'UNNUMBERED_' + unnumbered[k]['kind']
        return 'CONTENT'

    def chapter_of(k):
        return int(re.match(r'(\d+)', k).group(1))

    def file_of(k):
        s = scopes.get(k) or scopes.get(k.split('/')[0]) or scopes.get('%d.1' % chapter_of(k))
        return s['sourceFile']

    recs = []
    for u in units:
        for k in u['src']:
            if source_kind(k) is None:
                fail('%s: unknown source scope %s' % (u['id'], k))
        prim = u['src'][0]
        if source_role(prim) != 'CONTENT' and source_kind(prim) != 'NCERT_SCOPE_FRAGMENT':
            fail('%s: primary source %s is not content' % (u['id'], prim))
        ch = chapter_of(prim)
        if any(chapter_of(k) != ch for k in u['src']):
            fail('%s: sources span chapters' % u['id'])
        status = u.get('status', 'REQUIRED_CORE')
        prim_children = u['cbse']
        for c in prim_children + u.get('supports', []):
            if c not in children:
                fail('%s: unknown CBSE child %s' % (u['id'], c))
        if u.get('assess'):
            assess = u['assess']
        elif status == 'REQUIRED_PREREQUISITE':
            assess = 'NOT_SUMMATIVE_SCOPE'
        elif prim_children:
            assess = 'SUMMATIVE_CORE'
        else:
            assess = None
            fail('%s: no assessment basis' % u['id'])
        # c12.15: assessment metadata must agree with requirement ownership (SUMMATIVE_CORE <=> owns a named child)
        if assess not in ASSESS_VOCAB:
            fail('%s: assessment status %s outside the vocabulary' % (u['id'], assess))
        if assess == 'SUMMATIVE_CORE' and not prim_children:
            fail('%s: SUMMATIVE_CORE but owns no CBSE child requirement' % u['id'])
        if prim_children and assess != 'SUMMATIVE_CORE':
            fail('%s: owns CBSE child requirements but is %s' % (u['id'], assess))
        if assess == 'SUMMATIVE_SUPPORTING' and (not u.get('assessBasis') or len(u['assessBasis']) < 30 or not u.get('supports')):
            fail('%s: SUMMATIVE_SUPPORTING needs an assessBasis citing CBSE text and at least one supported child' % u['id'])
        if assess == 'NOT_SUMMATIVE_SCOPE' and status != 'REQUIRED_PREREQUISITE' and not u.get('assessBasis'):
            fail('%s: NOT_SUMMATIVE_SCOPE without a basis' % u['id'])
        frag_rows = []
        for fr in u.get('fragments', []):
            if fr.get('cbse') not in prim_children:
                fail('%s: fragment %r cites %s which the unit does not own' % (u['id'], fr.get('fragment'), fr.get('cbse')))
            if not fr.get('scopeBasis') or not fr.get('summativeEligibility') or not fr.get('conditions'):
                fail('%s: fragment %r lacks scope basis, summative eligibility or conditions' % (u['id'], fr.get('fragment')))
            frag_rows.append(dict(fr))
        topics = sorted({c.split('#')[0] for c in prim_children + u.get('supports', [])})
        ov = DU.CAP_OVERRIDE.get(u['id'])
        cap_key = ov['capability'] if ov else u['cap']
        cap = caps.get(CAPABILITY.get(cap_key, ''))
        if cap is None:
            fail('%s: unknown capability %s' % (u['id'], cap_key))
            continue
        if ov:
            cap = dict(cap, **{'class': ov.get('class', cap['class'])})
            for f_, syms in (ov.get('evidence') or {}).items():
                for sym in syms:
                    if not symbol_exists(f_, sym):
                        fail('%s: architecture override cites %s:%s which does not exist' % (u['id'], f_, sym))
        impl = IMPL[cap['class']]
        mr = u['mrisk']
        overall = mr if impl != 'C' else LEVEL[max(LEVEL.index(mr), 1)]
        for e in u['err']:
            if e not in errata:
                fail('%s: unknown erratum %s' % (u['id'], e))
        figs = sorted({f if isinstance(f, str) else f.get('figure', str(f)) for k in u['src'] if k in scopes for f in (scopes[k].get('figures') or [])})
        fams = sorted({f for k in u['src'] if k in scopes for f in (scopes[k].get('notationFamilies') or [])})
        factors = []
        if u['restr']: factors.append('symbolic restriction: ' + u['restr'])
        if fams: factors.append('notation hazards in source scope: ' + ', '.join(fams))
        if u['err']: factors.append('source errata safeguards: ' + ', '.join(u['err']))
        factors.append('existing semantic-model maturity: %s (%s)' % (cap['class'], IMPL_MEANING[impl]))
        factors.append('prerequisite dependence: %d prerequisite(s)' % len(u['pre']))
        factors.append('misconception risk: ' + u['misc'])
        recs.append({
            'unitId': u['id'], 'chapter': ch, 'title': u['title'], 'objective': u['obj'],
            'sourceOwnership': {'primary': {'scope': prim, 'kind': source_kind(prim), 'file': file_of(prim)},
                                'additional': [{'scope': k, 'kind': source_kind(k), 'role': source_role(k)} for k in u['src'][1:]],
                                'truthfulOwnership': 'NCERT Reprint 2026-27 (verified extents in CLASS12_SECTION_INTENTS / SUBSECTION_INTENTS)'},
            'cbse': {'units': sorted({t.split('.')[0] for t in topics}), 'topics': topics,
                     'primaryRequirements': prim_children, 'supportingRequirements': u.get('supports', [])},
            'mathematicalObjects': u['objects'], 'mathematicalActions': u['actions'],
            'conceptualDemand': u['cd'], 'proceduralDemand': u['pd'], 'proofExpectation': u['proof'],
            'restrictions': u['restr'],
            'representation': {'requirement': u['repr'], 'figuresInSourceScope': figs, 'notationFamiliesInSourceScope': fams},
            'prerequisites': [{'unitId': p, 'strength': s, 'rationale': r} for p, s, r in u['pre']],
            'misconceptionRisks': u['misc'],
            'instructionalStatus': status, 'assessmentStatus': assess, 'assessmentBasis': u.get('assessBasis'),
            'summativeEligible': bool(assess and assess.startswith('SUMMATIVE')),
            'fragments': frag_rows,
            'risk': {'mathematical': mr, 'implementationClass': impl, 'implementationMeaning': IMPL_MEANING[impl],
                     'overall': overall, 'rule': 'overall = mathematical risk, raised to at least MEDIUM when a new domain model is required',
                     'rationale': u['mwhy'], 'factors': factors, 'notAReviewVerdict': True},
            'architecture': {'capability': cap['capability'], 'capabilityClass': cap['class'],
                             'allocationCorrection': ({'why': ov['why'], 'secondary': ov.get('secondary'), 'evidence': ov.get('evidence')} if ov else None),
                             'expressionNeed': DU.EXPRESSION_NEED_OVERRIDE.get(u['id'], DU.EXPRESSION_NEED_DEFAULT[u['dm']]),
                             'sharedCore': [DU.CORE_CAPS[c] for c in u['core']], 'domainModel': DU.DOMAIN_MODELS[u['dm']]},
            'errataRefs': u['err'], 'authoringObligationRefs': [],
            'boundaryRationale': u['split'],
            'transition': {'new': u['new'], 'representationDiscontinuity': u['disc']},
            'note': u.get('note'),
        })
    R = {r['unitId']: r for r in recs}

    # ---------------------------------------------------------------- representation linkage (c12.15)
    VIS = rd('CLASS12_VISUAL_INVENTORY.json')
    vitems = {}
    for f in VIS['figures']:
        pg, ln = re.match(r'p(\d+):(\d+)', f['captionLine']).groups()
        vitems[f['figure']] = {'kind': 'FIGURE', 'file': f['file'], 'page': int(pg), 'line': int(ln), 'indexedSegment': f['segment'], 'type': f['type']}
    for l in VIS['layouts']:
        vitems[l['id']] = {'kind': 'LAYOUT', 'file': l['file'], 'page': l['pdfPage'], 'line': None, 'indexedSegment': l['section'], 'type': l['type']}

    def extent(k):
        """(file, (startPage, startLine), (endPage, endLine)) of a scope, or None."""
        if k in scopes:
            e = scopes[k]['verifiedExtent']
            return scopes[k]['sourceFile'], (e['start']['pdfPage'], e['start']['bodyLine']), (e['end']['pdfPage'], e['end']['bodyLine'])
        if k in unnumbered and unnumbered[k].get('startsAt'):
            a = re.match(r'p(\d+):(\d+)', unnumbered[k]['startsAt']).groups()
            b = re.match(r'p(\d+):(\d+)', unnumbered[k]['endsAt']).groups()
            return file_of(unnumbered[k]['insideSectionExtent']), (int(a[0]), int(a[1])), (int(b[0]), int(b[1]))
        return None

    def inside(item, ext):
        if ext is None or item['file'] != ext[0]:
            return False
        if item['line'] is None:      # layouts are indexed by page only: page-level containment
            return ext[1][0] <= item['page'] <= ext[2][0]
        return ext[1] <= (item['page'], item['line']) <= ext[2]

    linked = defaultdict(list)
    for r in recs:
        u = U[r['unitId']]
        own_scopes, inherited_scopes = [], []
        for k in u['src']:
            if k in fragments:                       # a fragment is a named part of its parent section
                inherited_scopes.append(fragments[k]['section'])
            else:
                own_scopes.append(k)
            if k in subsections:                     # a subsection-owned unit keeps its parent section's figures as context
                inherited_scopes.append(subsections[k]['parent'])
        present = sorted(i for i, it in vitems.items() if any(inside(it, extent(k)) for k in own_scopes))
        context = sorted(i for i, it in vitems.items() if i not in present and any(inside(it, extent(k)) for k in inherited_scopes))
        req, opt = DU.FIGURES.get(u['id'], ([], []))
        for i in req + opt:
            if i not in vitems:
                fail('%s: linked visual %s does not exist in the visual inventory' % (u['id'], i))
            elif i not in present and i not in context and i not in DU.FIGURE_CROSS_SCOPE.get(u['id'], {}):
                fail('%s: linked visual %s lies outside its source scopes and has no cross-scope reason' % (u['id'], i))
            linked[i].append((u['id'], 'REQUIRED' if i in req else 'OPTIONAL'))
        if set(req) & set(opt):
            fail('%s: a visual is both required and optional' % u['id'])
        if u['id'] in DU.VISUALLY_DEPENDENT and not req:
            fail('%s: visually dependent unit has no REQUIRED representation link' % u['id'])
        if re.search(r'\bFigs?\b', u['repr']) and not req:
            fail('%s: representation text names a figure but no REQUIRED link exists' % u['id'])
        r['representation'] = {
            'requirement': u['repr'],
            'figuresInSourceScope': [i for i in present if vitems[i]['kind'] == 'FIGURE'],
            'layoutsInSourceScope': [i for i in present if vitems[i]['kind'] == 'LAYOUT'],
            'inheritedContext': context,
            'requiredRepresentations': list(req), 'optionalSupport': list(opt),
            'presentButNotLinked': [i for i in present if i not in req and i not in opt],
            'crossScopeLinks': DU.FIGURE_CROSS_SCOPE.get(u['id'], {}),
            'visuallyDependent': u['id'] in DU.VISUALLY_DEPENDENT,
            'notationFamiliesInSourceScope': r['representation']['notationFamiliesInSourceScope'],
            'rule': ('present = caption inside the page/line extent of a cited scope; inherited context = inside the parent section of a cited '
                     'subsection or fragment; required/optional = authored relevance. Presence never makes a figure required.')}
    vis_unlinked = sorted(i for i in vitems if not linked.get(i) and i not in DU.FIGURES_WITHOUT_UNIT)
    for i in vis_unlinked:
        fail('visual %s is linked to no unit and has no stated reason' % i)
    for i in DU.FIGURES_WITHOUT_UNIT:
        if i not in vitems:
            fail('FIGURES_WITHOUT_UNIT names unknown visual %s' % i)
    vis_ledger = {'generatedBy': GEN, 'visualItems': len(vitems), 'figures': sum(1 for v in vitems.values() if v['kind'] == 'FIGURE'),
                  'layouts': sum(1 for v in vitems.values() if v['kind'] == 'LAYOUT'),
                  'linkedRequired': sorted(i for i in vitems if any(s == 'REQUIRED' for _, s in linked.get(i, []))),
                  'linkedOptionalOnly': sorted(i for i in vitems if linked.get(i) and all(s == 'OPTIONAL' for _, s in linked[i])),
                  'withoutUnit': DU.FIGURES_WITHOUT_UNIT,
                  'indexingNote': ('the visual inventory indexes each figure under a section; c12.15 derives presence from caption page/line '
                                   'against the extents of every cited section, subsection and Miscellaneous-Examples segment, so a '
                                   'subsection-owned unit no longer loses figures indexed under its parent section'),
                  'records': [{'item': i, **vitems[i], 'links': [{'unitId': a, 'strength': b} for a, b in linked.get(i, [])]} for i in sorted(vitems)]}

    # ---------------------------------------------------------------- requirement coverage
    owner = defaultdict(list)
    support = defaultdict(list)
    for u in units:
        for c in u['cbse']: owner[c].append(u['id'])
        for c in u.get('supports', []): support[c].append(u['id'])
    obl_by_child = {}
    for o in OBL['obligations']:
        for pc in o['partialChildren']:
            obl_by_child[pc['child']] = o['requirementId']
    cov = []
    for cid, c in children.items():
        own = owner.get(cid, [])
        if len(own) != 1:
            fail('child %s has %d primary owners: %s' % (cid, len(own), own))
        teach_seg = c['teach']['at'].split(' ')[0] if c.get('teach') else None
        ncert_ok = None
        if own:
            src = U[own[0]]['src']
            ncert_ok = teach_seg in src or any(s.startswith(teach_seg + '.') for s in src) or (teach_seg.rsplit('.', 1)[0] in src)
            if not ncert_ok:
                fail('child %s taught at %s but owner %s does not cite that scope (%s)' % (cid, teach_seg, own[0], src))
        frag = next((f for x in own for f in U[x].get('fragments', []) if f['cbse'] == cid), None)
        basis = frag['scopeBasis'] if frag else 'EXPLICIT_CBSE'
        elig = frag['summativeEligibility'] if frag else ('ELIGIBLE' if own and R[own[0]]['assessmentStatus'] == 'SUMMATIVE_CORE' else 'NOT_ELIGIBLE')
        cov.append({'child': cid, 'parent': c['parent'], 'requirement': c['requirement'], 'auditStatus': c['status'],
                    'labelHistory': c.get('labelHistory'),
                    'scopeBasis': basis, 'summativeEligibility': elig,
                    'ncertTeachSegment': teach_seg, 'primaryUnit': own[0] if own else None, 'supportingUnits': sorted(support.get(cid, [])),
                    'ncertOwnershipConsistent': ncert_ok,
                    'authoringObligation': obl_by_child.get(cid),
                    'disposition': ('PLANNED_UNIT_COVERAGE_WITH_OPEN_OBLIGATION' if cid in obl_by_child else 'PLANNED_UNIT_COVERAGE') if own else 'UNRESOLVED_SCOPE_ISSUE'})
    for c, oid in obl_by_child.items():
        if owner.get(c):
            R[owner[c][0]]['authoringObligationRefs'].append(oid)
        else:
            fail('obligation %s (child %s) has no owning unit' % (oid, c))
    _led_p = os.path.join(SRC, 'CLASS12_PILOT_ARTIFACT_LEDGER.json')
    _led = json.load(open(_led_p, encoding='utf-8')) if os.path.exists(_led_p) else {'artifacts': []}
    for o in OBL['obligations']:
        if not obligation_disposition_ok(o, _led):
            fail('obligation %s is marked satisfied (%s / %s) but no Class 12 Learn artifact exists' % (o['requirementId'], o.get('status'), o.get('satisfiedBy')))
        want = sorted({owner[pc['child']][0] for pc in o['partialChildren'] if owner.get(pc['child'])})
        if sorted(o.get('assignedUnits') or []) != want:
            fail('obligation %s assignedUnits %s disagree with requirement ownership %s' % (o['requirementId'], o.get('assignedUnits'), want))
    parent_cov = []
    for pid, p in parents.items():
        kids = [x for x in cov if x['parent'] == pid]
        parent_cov.append({'parent': pid, 'cbseItem': p['cbseItem'], 'auditStatus': p['status'], 'children': len(kids),
                           'units': sorted({x['primaryUnit'] for x in kids if x['primaryUnit']}),
                           'allChildrenAssigned': all(x['primaryUnit'] for x in kids)})

    # ---------------------------------------------------------------- source scope accounting
    used = defaultdict(list)
    for u in units:
        for k in u['src']:
            used[k].append((u['id'], 'PRIMARY' if k == u['src'][0] else source_role(k)))
    sec_acc = []
    for sid, s in sections.items():
        us = used.get(sid, [])
        frag = [f for f in fragments if f.startswith(sid + '/')]
        content_units = [x for x in us if x[1] in ('PRIMARY', 'CONTENT') or x[1].startswith('INTRODUCTION_')]
        if sid in intros and intros[sid] in CONTEXT_INTROS:
            disp = 'INTRODUCTORY_CONTEXT'
        elif content_units:
            disp = 'CANONICAL_UNITS'
        elif frag:
            disp = 'CANONICAL_UNITS_VIA_FRAGMENTS'
        elif sid in DU.SECTION_NO_UNIT:
            disp = DU.SECTION_NO_UNIT[sid][0]
            if len(DU.SECTION_NO_UNIT[sid][1] or '') < 40:
                fail('section %s has a no-unit disposition without a substantive justification' % sid)
        else:
            disp = None
            fail('section %s has no units and no disposition' % sid)
        frag_rows = [{'fragment': f, 'instructionalStatus': fragments[f]['instructionalStatus'], 'assessmentStatus': fragments[f]['assessmentStatus'],
                      'units': [x[0] for x in used.get(f, [])],
                      'disposition': 'CANONICAL_UNITS' if used.get(f) else ('OPTIONAL_ENRICHMENT' if fragments[f]['instructionalStatus'] == 'OPTIONAL_ENRICHMENT' else None)} for f in frag]
        for fr in frag_rows:
            if fr['disposition'] is None:
                fail('fragment %s unaccounted' % fr['fragment'])
        sec_acc.append({'section': sid, 'title': s['title'], 'cbseDisposition': s['cbseRelationship']['disposition'],
                        'introductionDisposition': intros.get(sid), 'disposition': disp,
                        'units': [{'unitId': a, 'role': b} for a, b in us], 'fragments': frag_rows,
                        'justification': (DU.SECTION_NO_UNIT[sid][1] if sid in DU.SECTION_NO_UNIT else
                                          ('; '.join('%s: %s' % (f, fragments[f]['instructionalStatus']) for f in frag)) if frag else
                                          ('chapter introduction classed %s in CLASS12_INTRODUCTION_DISPOSITIONS.json; cited as context by %s' %
                                           (intros[sid], [a for a, _ in us])) if disp == 'INTRODUCTORY_CONTEXT' else None)})
    sub_acc = []
    for sid, s in subsections.items():
        us = used.get(sid, [])
        if not us:
            fail('subsection %s has no unit' % sid)
        sub_acc.append({'subsection': sid, 'title': s['title'], 'role': s.get('role'), 'cbseDisposition': s['cbseRelationship']['disposition'],
                        'disposition': 'CANONICAL_UNITS' if us else None, 'units': [{'unitId': a, 'role': b} for a, b in us]})
    unn_acc = []
    for k, it in unnumbered.items():
        if it['kind'] == 'CHAPTER_INTRODUCTIONS':
            continue  # accounted as numbered sections x.1
        d = UNNUMBERED_DISPOSITION.get(it['kind'])
        if d is None:
            fail('unnumbered kind %s has no disposition' % it['kind'])
        unn_acc.append({'segment': k, 'kind': it['kind'], 'sourceDisposition': it.get('disposition'), 'disposition': d,
                        'alsoSourceOf': [a for a, _ in used.get(k, [])],
                        'note': 'core reasoning inside this segment is assigned to the listed unit(s)' if used.get(k) else None})

    # ---------------------------------------------------------------- prerequisite graph
    nodes = {r['unitId'] for r in recs}
    edges, c11_used = [], set()
    for u in units:
        for p, s, rat in u['pre']:
            if p == u['id']:
                fail('%s depends on itself' % p)
            if p.startswith('C11-'):
                if p not in C11:
                    fail('%s: Class 11 prerequisite %s does not exist' % (u['id'], p))
                c11_used.add(p)
            elif p not in U:
                fail('%s: prerequisite %s does not exist' % (u['id'], p))
                continue
            if s not in (DU.R, DU.H):
                fail('%s: bad strength' % u['id'])
            if not rat or len(rat) < 12:
                fail('%s→%s: rationale missing' % (p, u['id']))
            if re.fullmatch(r'C1[12]-[A-Z0-9]+', p) or re.search(r'chapter|grade|all of', rat, re.I) and len(rat) < 25:
                fail('%s→%s: blanket dependency' % (p, u['id']))
            edges.append({'from': p, 'to': u['id'], 'strength': s, 'rationale': rat,
                          'kind': 'PRIOR_GRADE' if p.startswith('C11-') else
                                  ('WITHIN_SECTION' if U[p]['src'][0].split('.')[:2] == U[u['id']]['src'][0].split('.')[:2] else
                                   ('WITHIN_CHAPTER' if R[p]['chapter'] == R[u['id']]['chapter'] else 'CROSS_CHAPTER'))})
    pos = {r['unitId']: i for i, r in enumerate(recs)}
    topo = topo_order(sorted(nodes), [(e['from'], e['to']) for e in edges if not e['from'].startswith('C11-')], lambda x: pos[x])
    if topo is None:
        fail('prerequisite graph has a cycle')
    ordering = [{'unit': e['to'], 'prerequisite': e['from'], 'strength': e['strength'],
                 'note': 'the prerequisite\'s primary scope is numbered after the dependent unit\'s primary scope (a subsection of the same section): authoring order must follow the graph, not the numbering'}
                for e in edges if not e['from'].startswith('C11-') and scope_key_order(U[e['from']]['src'][0]) > scope_key_order(U[e['to']]['src'][0])]
    graph = {'generatedBy': GEN, 'nodes': {'class12': len(nodes), 'class11Referenced': len(c11_used)},
             'class11UnitsReferenced': {k: C11[k]['title'] for k in sorted(c11_used) if k in C11},
             'edgeCounts': dict(Counter(e['kind'] for e in edges)), 'strengthCounts': dict(Counter(e['strength'] for e in edges)),
             'validation': {'allIdsResolve': not any('does not exist' in x for x in ERRORS), 'acyclic': topo is not None,
                            'noSelfDependencies': all(e['from'] != e['to'] for e in edges),
                            'noBlanketDependencies': True, 'everyEdgeHasRationale': all(len(e['rationale']) >= 12 for e in edges)},
             'rule': 'REQUIRED = the unit cannot be taught defensibly without it; HELPFUL = useful prior knowledge only. Edges are unit-to-unit; no chapter or grade blankets.',
             'topologicalOrder': topo, 'edges': edges}

    # ---------------------------------------------------------------- errata safeguards
    by_err = defaultdict(list)
    for u in units:
        for e in u['err']: by_err[e].append(u['id'])
    saf = []
    for eid, e in errata.items():
        us = by_err.get(eid, [])
        if not us and eid not in DU.ERRATA_WITHOUT_UNIT:
            fail('erratum %s is not linked to a unit and has no stated reason' % eid)
        row = {'erratum': eid, 'classification': e['classification'], 'sourceStatus': e['sourceStatus'], 'where': e['where'],
               'units': us, 'noUnitReason': DU.ERRATA_WITHOUT_UNIT.get(eid), 'safeguard': e['authoringConsequence'],
               'correctionAuthority': e['correctionAuthority'], 'unresolved': e['unresolved']}
        if e['unresolved']:
            if eid not in DU.UNRESOLVED_ASSESSMENT:
                fail('unresolved erratum %s lacks a decomposition assessment' % eid)
            a, b, c = DU.UNRESOLVED_ASSESSMENT.get(eid, (None, None, None))
            row['decompositionAssessment'] = {'materiallyAffectsObjective': a, 'objectiveDefinableSafely': b, 'requiredAuthoringCheck': c,
                                              'blocker': a == 'YES' and b != 'YES'}
        saf.append(row)
    blockers = [r['erratum'] for r in saf if r.get('decompositionAssessment', {}).get('blocker')]
    import decompositionAudit as DA0
    for eid, ulist in DA0.UNRESOLVED_LINKS_REVIEWED.items():
        if eid not in errata or not errata[eid]['unresolved']:
            fail('reviewed unresolved element %s is no longer in the register as unresolved' % eid)
        for x in ulist:
            if eid not in U[x]['err']:
                fail('unresolved safeguard %s silently removed from %s' % (eid, x))
    for r in saf:
        if r['unresolved'] and r['erratum'] not in DA0.UNRESOLVED_LINKS_REVIEWED:
            fail('unresolved element %s has no c12.15 linkage review' % r['erratum'])
    focus = ['ERR-25', 'ERR-32', 'ERR-33', 'ERR-36', 'ERR-45', 'ERR-49', 'ERR-54', 'ERR-56']

    # ---------------------------------------------------------------- readiness and queue (c12.15: typed checks; required-only queue)
    unresolved_err = {r['erratum'] for r in saf if r['unresolved']}
    obl_text = {o['requirementId']: o for o in OBL['obligations']}
    with open(os.path.join(SRC, 'inspection', 'CLASS12_DECOMPOSITION_MATH_FIXTURES.json'), encoding='utf-8') as fh:
        FIX = json.load(fh)
    if not FIX.get('allHold'):
        fail('mathematical verification fixtures do not all hold')
    fixture_units = {'C12-DET-06': 'DET-06', 'C12-VEC-06': 'VEC-06', 'C12-INT-15': 'INT-15'}
    owner_basis = {x['child']: x['scopeBasis'] for x in cov if x['scopeBasis'] != 'EXPLICIT_CBSE'}
    CURRICULUM_TYPES = ('ERRATUM', 'UNRESOLVED_SOURCE_ELEMENT', 'PARTIAL_CBSE_REQUIREMENT', 'OWNER_SCOPE_DECISION', 'MATHEMATICAL_FIXTURE')
    for r in recs:
        u = U[r['unitId']]
        checks = []
        for e in u['err']:
            if e in errata and errata[e]['classification'] != 'EXTRACTION_DEFECT':
                checks.append({'type': 'ERRATUM', 'ref': e, 'check': errata[e]['authoringConsequence']})
        for e in u['err']:
            if e in unresolved_err:
                checks.append({'type': 'UNRESOLVED_SOURCE_ELEMENT', 'ref': e, 'check': DU.UNRESOLVED_ASSESSMENT[e][2]})
        for oid in r['authoringObligationRefs']:
            o = obl_text[oid]
            checks.append({'type': 'PARTIAL_CBSE_REQUIREMENT', 'ref': oid,
                           'check': '%s — %s; %s' % (o['label'], o['obligation'], '; '.join(pc['rationale'] for pc in o['partialChildren']))})
        for c in u['cbse']:
            if c in owner_basis:
                checks.append({'type': 'OWNER_SCOPE_DECISION', 'ref': c,
                               'check': 'teach as required instruction (%s); summative eligibility not established by the CBSE text — do not present it as explicitly examinable' % owner_basis[c]})
        if u['id'] in fixture_units:
            checks.append({'type': 'MATHEMATICAL_FIXTURE', 'ref': 'inspection/CLASS12_DECOMPOSITION_MATH_FIXTURES.json#' + fixture_units[u['id']],
                           'check': 'every worked example and claim must agree with the exact verification fixture (counterexamples included)'})
        if u['restr'] and u['restr'].strip().lower() not in ('none', '-'):
            checks.append({'type': 'DOMAIN_RESTRICTION', 'ref': u['id'], 'check': 'state and enforce: ' + u['restr']})
        for v in r['representation']['requiredRepresentations']:
            checks.append({'type': 'REQUIRED_REPRESENTATION', 'ref': v, 'check': 'the lesson must present %s (or a verified equivalent) with its labels and relationships' % v})
        if r['risk']['implementationClass'] in ('B', 'C'):
            checks.append({'type': 'ARCHITECTURE_DEPENDENCY', 'ref': r['architecture']['capability'],
                           'check': '%s: %s' % (r['risk']['implementationMeaning'], r['architecture']['domainModel'])})
        flags = {'sourceAndScopeResolved': True,
                 'needsCurriculumClarification': False,
                 'needsMathematicalSourceVerification': False,
                 'dependsOnRequiredUnits': [p for p, s_, _ in u['pre'] if s_ == DU.R and p.startswith('C12-')],
                 'architectureExtensionRequired': r['risk']['implementationClass'] in ('B', 'C')}
        status = 'READY_FOR_AUTHORING_WITH_SAFEGUARDS' if any(c['type'] in CURRICULUM_TYPES for c in checks) else 'READY_FOR_AUTHORING'
        if flags['needsMathematicalSourceVerification']: status = 'NEEDS_MATHEMATICAL_SOURCE_VERIFICATION'
        if flags['needsCurriculumClarification']: status = 'NEEDS_CURRICULUM_CLARIFICATION'
        r['authoringReadiness'] = {'status': status, 'flags': flags, 'mandatoryChecks': checks,
                                   'checkCounts': dict(Counter(c['type'] for c in checks)),
                                   'statusRule': ('WITH_SAFEGUARDS when any curriculum-level check applies (%s); domain restrictions, required '
                                                  'representations and architecture dependencies are mandatory checks but not curriculum blockers' % ', '.join(CURRICULUM_TYPES)),
                                   'architectureNote': 'a new or extended semantic model is an implementation dependency, not a curriculum blocker',
                                   'humanReviewed': False}
    req_edges = [(e['from'], e['to']) for e in edges if not e['from'].startswith('C11-') and e['strength'] == DU.R]
    qorder = topo_order(sorted(nodes), req_edges, lambda x: pos[x])
    if qorder is None:
        fail('REQUIRED prerequisite graph has a cycle')
    qpos = {n: i for i, n in enumerate(qorder or [])}
    queue = []
    for i, n in enumerate(qorder or []):
        r = R[n]
        queue.append({'position': i + 1, 'unitId': n, 'title': r['title'], 'readiness': r['authoringReadiness']['status'],
                      'awaitsRequiredUnits': r['authoringReadiness']['flags']['dependsOnRequiredUnits'],
                      'mandatoryChecks': r['authoringReadiness']['checkCounts'],
                      'architecture': r['risk']['implementationClass'], 'state': 'NOT_STARTED'})
    helpful_prefs = [{'from': e['from'], 'to': e['to'], 'honouredByQueueOrder': qpos.get(e['from'], -1) < qpos.get(e['to'], -1)}
                     for e in edges if not e['from'].startswith('C11-') and e['strength'] == DU.H]

    # ---------------------------------------------------------------- granularity risk
    cases = []
    def case(kind, units_, detail):
        cases.append({'id': 'GR-%03d' % (len(cases) + 1), 'kind': kind, 'units': units_, 'detail': detail})
    for k, us in sorted(used.items(), key=lambda kv: scope_key_order(kv[0])):
        prim_users = [a for a, b in us if b in ('PRIMARY', 'CONTENT')]
        if len(prim_users) > 1:
            case('SHARED_SOURCE_KEY', prim_users, '%d units draw content from %s' % (len(prim_users), k))
    for r in recs:
        u = U[r['unitId']]
        content = [k for k in u['src'] if source_role(k) in ('CONTENT',) or source_kind(k) == 'NCERT_SCOPE_FRAGMENT']
        if len(content) > 1:
            case('UNIT_SPANS_MULTIPLE_SCOPES', [u['id']], 'content from %s' % content)
        if len(u['cbse']) >= 4 or (u['cd'] == 'HIGH' and u['pd'] == 'HIGH'):
            case('LIKELY_MULTIPLE_LEARN_ARTIFACTS', [u['id']], '%d primary requirements; demand %s/%s' % (len(u['cbse']), u['cd'], u['pd']))
        if len(u['cbse']) >= 5:
            case('OVERLY_BROAD_LESSON_RISK', [u['id']], '%d primary requirements in one objective' % len(u['cbse']))
    by_primary = defaultdict(list)
    for u in units:
        by_primary[u['src'][0].split('.')[0] + '.' + u['src'][0].split('.')[1].split('/')[0]].append(u)
    for sec, us in by_primary.items():
        light = [u['id'] for u in us if u['cd'] == 'LOW' or (u['pd'] == 'LOW' and u['mrisk'] == 'LOW')]
        if len(light) > 1:
            case('LIKELY_SHARED_LEARN_ARTIFACT', light, 'light units in §%s may be taught in one artifact' % sec)
    for u in units:
        for c in u.get('supports', []):
            case('DUPLICATED_OBJECTIVE_RISK', sorted({u['id'], owner[c][0]}), '%s supports %s, owned by %s' % (u['id'], c, owner[c][0]))
    for o in ordering:
        case('PREREQUISITE_ORDERING_CONCERN', [o['unit'], o['prerequisite']], o['note'])
    case('PREREQUISITE_ORDERING_CONCERN', ['C12-REL-05', 'C12-REL-06'],
         'REQUIRED_PREREQUISITE units sourced in §1.4 are needed by Chapters 2 and 5; they must be authored before those units even though they are not summative')
    case('PREREQUISITE_ORDERING_CONCERN', ['C12-CTY-06'],
         '§2.3 properties are OPTIONAL_ENRICHMENT but Exercise 5.3 Q9–15 were designed around them (convenience dependency only)')
    c11_led = json.load(open(os.path.join(ROOT, 'class11-source', 'CLASS11_COMPLETENESS_LEDGER.json'), encoding='utf-8'))
    gran = {'generatedBy': GEN, 'status': 'PLANNING_FINDINGS',
            'learnArtifactDenominator': None, 'c12Q4': 'OPEN — granularity is decided by representative authoring pilots, not here',
            'class11Context': {'units': c11_led['units'], 'artifacts': c11_led['artifacts'], 'sharedSourceKeys': len(c11_led['sharedKeys']),
                               'lesson': 'Class 11 is many-to-many; this informs which Class 12 cases to watch, it does not dictate Class 12 structure'},
            'caseCounts': dict(Counter(c['kind'] for c in cases)), 'cases': cases}

    # ---------------------------------------------------------------- transition audit
    trans = []
    for r in recs:
        u = U[r['unitId']]
        cap = dict(caps[r['architecture']['capability']], **{'class': r['architecture']['capabilityClass']})
        c11p = [(p, s) for p, s, _ in u['pre'] if p.startswith('C11-')]
        trans.append({'unitId': u['id'],
                      'priorKnowledge': [{'unitId': p, 'title': C11[p]['title'], 'strength': s} for p, s in c11p if p in C11],
                      'priorKnowledgeWithinClass12': [p for p, s, _ in u['pre'] if p.startswith('C12-')],
                      'existingInfrastructure': {'capability': cap['capability'], 'class': cap['class'], 'codeEvidence': cap.get('codeEvidence'), 'note': cap.get('note')},
                      'reuse': cap['class'] == 'REUSABLE', 'extension': cap['class'] == 'EXTENDABLE', 'newModel': cap['class'] == 'NEW_MODEL_REQUIRED',
                      'genuinelyNew': u['new'], 'representationDiscontinuity': u['disc'],
                      'domainAndNotationRisks': {'restrictions': u['restr'], 'notationFamilies': r['representation']['notationFamiliesInSourceScope'],
                                                 'notationErrata': [e for e in u['err'] if errata[e]['classification'] in ('PRINTED_NOTATION_ERROR', 'SOURCE_ENCODING_DEFECT', 'EXTRACTION_DEFECT')]}})
    transition = {'generatedBy': GEN, 'implementsNothing': True, 'units': len(trans),
                  'counts': {'reuse': sum(t['reuse'] for t in trans), 'extension': sum(t['extension'] for t in trans), 'newModel': sum(t['newModel'] for t in trans),
                             'withClass11Prerequisites': sum(1 for t in trans if t['priorKnowledge'])},
                  'records': trans}

    # ---------------------------------------------------------------- architecture requirements map
    core_map = {v: sorted(u['id'] for u in units if k in u['core']) for k, v in DU.CORE_CAPS.items()}
    dm_map = {v: sorted(u['id'] for u in units if u['dm'] == k) for k, v in DU.DOMAIN_MODELS.items()}
    archmap = {'generatedBy': GEN, 'direction': 'HYBRID_TYPED_EXPRESSION_CORE_AND_DOMAIN_SPECIFIC_SEMANTIC_MODELS',
               'status': 'PRELIMINARY_ALLOCATION — not a frozen expression schema; nothing implemented',
               'implemented': False, 'notAComputerAlgebraSystem': True,
               'sharedCore': {'responsibility': 'represent and type expressions; it is not required to solve problems',
                              'capabilities': [{'capability': k, 'unitsExercising': v, 'unitCount': len(v)} for k, v in core_map.items()]},
               'domainModels': [{'model': k, 'unitsExercising': v, 'unitCount': len(v)} for k, v in dm_map.items()],
               'preserveExistingInfrastructure': sorted({f for c in caps.values() for f in (c.get('codeEvidence') or {})}),
               'unusedCapabilities': [k for k, v in {**core_map, **dm_map}.items() if not v]}
    for k, v in {**core_map, **dm_map}.items():
        if not v:
            fail('architecture capability %s exercised by no unit' % k)
    evidence_check = []
    for c in caps.values():
        for f_, syms in (c.get('codeEvidence') or {}).items():
            for sym, claimed in (syms.items() if isinstance(syms, dict) else []):
                found = symbol_exists(f_, sym)
                evidence_check.append({'capability': c['capability'], 'file': f_, 'symbol': sym, 'claimedPresent': claimed, 'foundInRepository': found})
                if claimed and not found:
                    fail('architecture audit claims %s:%s exists but the repository has no such export' % (f_, sym))
    need_vocab = {'SEMANTIC_CHECKING': 'typed representation checked for meaning (domain, conditions)',
                  'SYMBOLIC_TRANSFORMATION': 'expressions must be transformed (differentiate, integrate, substitute)',
                  'NONE_DOMAIN_MODEL_ONLY': 'the domain model carries the semantics; the expression core is not needed',
                  'PRESENTATION_ONLY': 'notation must be displayed correctly; no semantic expression model'}
    for r in recs:
        if r['architecture']['expressionNeed'] not in need_vocab:
            fail('%s: unknown expression need' % r['unitId'])
    archmap['expressionNeed'] = {'vocabulary': need_vocab, 'rendering': 'rendering of figures and layouts is a separate concern from all four needs',
                                 'counts': dict(Counter(r['architecture']['expressionNeed'] for r in recs)),
                                 'byUnit': {r['unitId']: r['architecture']['expressionNeed'] for r in recs}}
    archmap['repositoryEvidenceCheck'] = {'checked': len(evidence_check), 'claimedAndFound': sum(1 for e in evidence_check if e['claimedPresent'] and e['foundInRepository']),
                                          'claimedAbsent': sum(1 for e in evidence_check if not e['claimedPresent']),
                                          'records': evidence_check}
    archmap['allocationCorrections'] = {k: v for k, v in DU.CAP_OVERRIDE.items()}
    archmap['pilotMinimumSharedExpressionCapabilities'] = __import__('decompositionAudit').PILOT['minimumSharedExpressionCapabilities']

    # ---------------------------------------------------------------- graph hardening + audit records (c12.15)
    import decompositionAudit as DA
    req_adj = defaultdict(set)
    for a_, b_ in req_edges:
        req_adj[b_].add(a_)

    def reach(n, skip_edge):
        seen, stack = set(), [p for p in req_adj[n] if (p, n) != skip_edge]
        while stack:
            x = stack.pop()
            if x in seen: continue
            seen.add(x); stack.extend(req_adj[x])
        return seen
    redundant = [{'from': a_, 'to': b_, 'impliedVia': 'another REQUIRED path', 'keptBecause': DA.TRANSITIVE_KEPT.get((a_, b_))}
                 for a_, b_ in req_edges if a_ in reach(b_, (a_, b_))]
    for x in redundant:
        if not x['keptBecause']:
            fail('REQUIRED edge %s→%s is transitively implied and has no direct-use justification' % (x['from'], x['to']))
    edge_index = {(e['from'], e['to']): e for e in edges}
    audit_changes = []
    for frm, to, verdict, why in DA.EDGE_CHANGES:
        cur = edge_index.get((frm, to))
        expect = {'DOWNGRADED_TO_HELPFUL': DU.H, 'ADDED_REQUIRED': DU.R, 'UPGRADED_TO_REQUIRED': DU.R, 'RATIONALE_CORRECTED': DU.R}.get(verdict)
        if verdict in ('REMOVED_REDUNDANT', 'REMOVED_WRONG_OBJECT', 'MOVED'):
            ok = cur is None
        else:
            ok = cur is not None and cur['strength'] == expect
        if not ok:
            fail('edge audit %s→%s (%s) is not reflected in the authored graph' % (frm, to, verdict))
        audit_changes.append({'from': frm, 'to': to, 'verdict': verdict, 'reason': why, 'reflectedInGraph': ok})
    for a_, b_ in DA.AUDITED_REQUIRED_EDGES:
        cur = edge_index.get((a_, b_))
        if cur is None or cur['strength'] != DU.R:
            fail('audited essential prerequisite %s→%s is %s (a REQUIRED prerequisite may not be weakened without an audit change)'
                 % (a_, b_, 'missing' if cur is None else 'classified ' + cur['strength']))
    changed = {(a_, b_) for a_, b_, *_ in DA.EDGE_CHANGES}
    for e in edges:
        e['audit'] = ('CHANGED_C1215' if (e['from'], e['to']) in changed else
                      ('CONFIRMED_ESSENTIAL_C1215' if e['strength'] == DU.R else 'HELPFUL_REVIEW_ONLY'))
    first_by_model, impl_deps = {}, []
    for n in qorder or []:
        dm = U[n]['dm']
        if dm not in first_by_model:
            first_by_model[dm] = n
        elif R[n]['risk']['implementationClass'] in ('B', 'C'):
            impl_deps.append({'unit': n, 'dependsOnModelIntroducedBy': first_by_model[dm], 'domainModel': DU.DOMAIN_MODELS[dm]})
    graph['strengthCounts'] = dict(Counter(e['strength'] for e in edges))
    graph['separation'] = {
        'essentialStudentPrerequisites': {'edges': sum(1 for e in edges if e['strength'] == DU.R), 'meaning': 'REQUIRED edges; the queue is ordered by these (Class 12 to Class 12) only'},
        'helpfulReview': {'edges': sum(1 for e in edges if e['strength'] == DU.H), 'meaning': 'documented preferences; never eligibility blockers'},
        'implementationDependencies': {'records': impl_deps, 'meaning': 'a unit needing a domain model first built for an earlier unit; NOT a student prerequisite and not an edge'},
        'textbookOrdering': {'records': ordering, 'meaning': 'source numbering; it does not decide eligibility'}}
    graph['transitiveRedundancy'] = {'redundantRequiredEdges': redundant, 'count': len(redundant),
                                     'note': 'an edge implied by another REQUIRED path is reported; it is kept only where the rationale names a direct use'}
    graph['edgeAudit'] = {'checkpoint': 123, 'note': DA.EDGE_REVIEW_NOTE, 'changes': audit_changes,
                          'auditedRequiredEdges': [list(x) for x in DA.AUDITED_REQUIRED_EDGES],
                          'verdictCounts': dict(Counter(e['audit'] for e in edges))}
    graph['queueTopologicalOrderRequiredOnly'] = qorder
    graph['briefNamedPairs'] = [
        {'pair': 'Class 11 composition vs Class 12 composition recall', 'edges': [('C11-RF-FO2', 'C12-REL-05')]},
        {'pair': 'Class 11 chain rule vs Class 12 chain rule', 'edges': [x for x in [('C12-REL-05', 'C12-CTY-04'), ('C11-LIM-06', 'C12-CTY-04')]]},
        {'pair': 'injectivity/surjectivity before inverse functions', 'edges': [('C12-REL-04', 'C12-REL-06'), ('C12-REL-06', 'C12-ITF-01')]},
        {'pair': 'continuity vs differentiability', 'edges': [('C12-CTY-01', 'C12-CTY-03')]},
        {'pair': 'antiderivatives vs definite integration', 'edges': [('C12-INT-02', 'C12-INT-12'), ('C12-INT-01', 'C12-INT-13')]},
        {'pair': 'determinant minors/cofactors vs order-3 expansion', 'edges': [('C12-DET-02', 'C12-DET-04')]},
        {'pair': 'area methods and integral prerequisites', 'edges': [('C12-INT-12', 'C12-AOI-01'), ('C12-INT-13', 'C12-AOI-01'), ('C12-AOI-01', 'C12-AOI-02')]},
        {'pair': 'optimisation and endpoint analysis', 'edges': [('C12-AOD-05', 'C12-AOD-06'), ('C12-AOD-04', 'C12-AOD-06')]},
        {'pair': 'homogeneous and linear differential equations', 'edges': [('C12-DE-03', 'C12-DE-04'), ('C12-DE-02', 'C12-DE-05'), ('C12-INT-02', 'C12-DE-05')]},
        {'pair': 'vectors and 3-D lines', 'edges': [('C12-VEC-05', 'C12-3DG-02'), ('C12-VEC-09', 'C12-3DG-04'), ('C12-3DG-02', 'C12-3DG-05')]},
        {'pair': 'conditional probability → independence → total probability → Bayes', 'edges': [('C12-PRB-01', 'C12-PRB-03'), ('C12-PRB-03', 'C12-PRB-04'), ('C12-PRB-03', 'C12-PRB-05'), ('C12-PRB-05', 'C12-PRB-06')]},
    ]
    for bp in graph['briefNamedPairs']:
        bp['edges'] = [{'from': a_, 'to': b_, 'current': edge_index[(a_, b_)]['strength'] if (a_, b_) in edge_index else 'ABSENT'} for a_, b_ in bp['edges']]

    # audit ledger (authored judgments, validated against the records)
    audit_rows = []
    sel_tags = Counter()
    for (uid_, tags, pages, scope_, obj_, cbse_, boundary_, pre_, repr_, restr_, verdict_) in DA.AUDIT:
        if uid_ not in U:
            fail('audit names unknown unit %s' % uid_); continue
        if verdict_ not in ('RETAIN', 'CORRECTED', 'SPLIT', 'MERGE'):
            fail('audit verdict %s invalid' % verdict_)
        sel_tags.update(tags)
        audit_rows.append({'unitId': uid_, 'selection': tags, 'sourceScope': {'cited': U[uid_]['src'], 'pagesReread': pages, 'evidence': scope_},
                           'objective': obj_, 'cbseCorrespondence': cbse_, 'boundary': boundary_, 'prerequisiteDemand': pre_,
                           'representationDemand': repr_, 'restrictions': restr_, 'verdict': verdict_,
                           'currentObjective': U[uid_]['obj'], 'currentPrimaryRequirements': U[uid_]['cbse']})
    per_ch = Counter(R[a['unitId']]['chapter'] for a in audit_rows)
    for ch in range(1, 14):
        avail = sum(1 for r in recs if r['chapter'] == ch)
        if per_ch.get(ch, 0) < min(2, avail):
            fail('audit covers fewer than two units in chapter %d' % ch)
    gr_multi = {c['units'][0] for c in cases if c['kind'] == 'LIKELY_MULTIPLE_LEARN_ARTIFACTS'}
    reviewed_multi = {m[0] for m in DA.MULTI_ARTIFACT_REVIEW}
    if gr_multi != reviewed_multi:
        fail('multi-artifact review %s does not match the granularity ledger %s' % (sorted(reviewed_multi ^ gr_multi), ''))
    dup_pairs = {tuple(sorted(c['units'])) for c in cases if c['kind'] == 'DUPLICATED_OBJECTIVE_RISK'}
    reviewed_pairs = {tuple(sorted((a_, b_))) for a_, b_, *_ in DA.OVERLAP_REVIEW}
    if not dup_pairs <= reviewed_pairs:
        fail('overlap cases not reviewed: %s' % sorted(dup_pairs - reviewed_pairs))
    for step in DA.PILOT['sequence']:
        for n in step['units']:
            if n not in U:
                fail('pilot names unknown unit %s' % n)
    pilot_units = [n for st in DA.PILOT['sequence'] for n in st['units']]
    for n in pilot_units:
        for p_, s_, _ in U[n]['pre']:
            if s_ == DU.R and p_.startswith('C12-') and p_ not in pilot_units:
                fail('pilot unit %s needs %s outside the pilot' % (n, p_))
    for i_, n in enumerate(pilot_units):
        for p_, s_, _ in U[n]['pre']:
            if s_ == DU.R and p_ in pilot_units and pilot_units.index(p_) > i_:
                fail('pilot order violates %s → %s' % (p_, n))
    pilot_props = {'reuse': any(R[n]['risk']['implementationClass'] == 'A' for n in pilot_units),
                   'extension': any(R[n]['risk']['implementationClass'] == 'B' for n in pilot_units),
                   'newModel': any(R[n]['risk']['implementationClass'] == 'C' for n in pilot_units),
                   'oneUnitToManyArtifactsRisk': any(n in gr_multi for n in pilot_units),
                   'manyUnitsToOneArtifactRisk': any(set(p) <= set(pilot_units) for p in reviewed_pairs if 'UNDECIDED' in next(o[2] for o in DA.OVERLAP_REVIEW if tuple(sorted(o[:2])) == p)),
                   'requiredVisualPresence': any(R[n]['representation']['requiredRepresentations'] for n in pilot_units),
                   'requiredNonSummativePrerequisite': any(R[n]['instructionalStatus'] == 'REQUIRED_PREREQUISITE' for n in pilot_units)}
    for k_, v_ in pilot_props.items():
        if not v_:
            fail('pilot does not test %s' % k_)
    audit_doc = {'generatedBy': GEN + ' from tools/class12/decompositionAudit.py (authored judgments)',
                 'kind': 'INDEPENDENT_DECOMPOSITION_HARDENING_AUDIT', 'checkpoint': 123,
                 'notExhaustive': 'sample-based re-derivation from source evidence; it is NOT an exhaustive independent mathematical review',
                 'unitsAudited': len(audit_rows), 'perChapter': {str(k): v for k, v in sorted(per_ch.items())},
                 'selectionCounts': dict(sel_tags), 'verdictCounts': dict(Counter(a['verdict'] for a in audit_rows)),
                 'records': audit_rows,
                 'decompositionDefects': [{'id': d[0], 'unit': d[1], 'kind': d[2], 'defect': d[3], 'resolution': d[4]} for d in DA.DEFECTS],
                 'defectsVsSourceErrors': 'DD-xx are decomposition defects (our records); ERR-xx are source findings in CLASS12_SOURCE_ERRATA.json',
                 'multiArtifactReview': [{'unitId': m[0], 'riskSources': m[1], 'decision': m[2], 'why': m[3]} for m in DA.MULTI_ARTIFACT_REVIEW],
                 'overlapReview': [{'units': [o[0], o[1]], 'classification': o[2], 'why': o[3]} for o in DA.OVERLAP_REVIEW],
                 'learnArtifactDenominator': None}
    pilot_doc = {'generatedBy': GEN + ' from tools/class12/decompositionAudit.py', 'status': 'PROPOSAL_ONLY — nothing authored, no model implemented',
                 'sequence': DA.PILOT['sequence'], 'units': pilot_units, 'whyFirst': DA.PILOT['whyFirst'], 'notChosen': [{'group': a_, 'why': b_} for a_, b_ in DA.PILOT['notChosen']],
                 'testsVerifiedFromRecords': pilot_props,
                 'minimumSharedExpressionCapabilities': DA.PILOT['minimumSharedExpressionCapabilities'], 'notNeededYet': DA.PILOT['notNeededYet'],
                 'openGranularityQuestions': DA.C12_Q4_QUESTIONS, 'granularityDecision': 'OPEN — the pilot gathers evidence; it does not decide',
                 'ownerAuthorizationRequired': DA.PILOT_AUTHORIZATION_NEEDED, 'authorized': False}

    # ---------------------------------------------------------------- learn artifacts guard (lifecycle-aware, c12.16)
    # Before checkpoint 124 no Class 12 Learn file may exist. From the owner's
    # OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT on, Class-12-named modules may
    # exist only if the authorization lists them, every recorded artifact may
    # teach only authorized units, and none may claim review or publication.
    learn = sorted(f for f in os.listdir(os.path.join(ROOT, 'src', 'curriculum')) if re.search(r'class12', f, re.I))
    PA = SEQ.get('learnAuthoringPilotAuthorization', {})
    pilot_authorized = PA.get('status') == 'AUTHORIZED'
    ledger_path = os.path.join(SRC, 'CLASS12_PILOT_ARTIFACT_LEDGER.json')
    LEDGER = {'artifacts': [], 'units': []}
    if os.path.exists(ledger_path):
        with open(ledger_path, encoding='utf-8') as fh:
            LEDGER = json.load(fh)
    if not pilot_authorized:
        if learn:
            fail('Class 12 Learn/curriculum files exist without an owner authoring authorization: %s' % learn)
        if LEDGER['artifacts']:
            fail('Class 12 Learn artifacts are recorded without an owner authoring authorization')
    else:
        if PA.get('record') != 'OWNER_AUTHORIZED_CLASS_12_AUTHORING_PILOT':
            fail('pilot authorization does not carry the owner record')
        # c12.18: later owner authorizations are separate records; the effective scope is their union
        EFF = SEQ.get('effectiveLearnAuthoring') or {'authorizedUnits': PA.get('authorizedUnits', []), 'authorizedModules': PA.get('authorizedModules', [])}
        for b_ in SEQ.get('learnAuthoringBatchAuthorizations', []):
            if b_.get('status') == 'AUTHORIZED' and not b_.get('record', '').startswith('OWNER_AUTHORIZED_CLASS_12_'):
                fail('a batch authorization does not carry an owner record')
        allowed = set(EFF['authorizedModules'])
        stray = [f for f in learn if f not in allowed]
        if stray:
            fail('Class 12 Learn/curriculum files exist outside the authorized pilot modules: %s' % stray)
        authorized_units = set(EFF['authorizedUnits'])
        for u in authorized_units:
            if u not in U:
                fail('the pilot authorization names %s, which is not a canonical unit' % u)
        for a in LEDGER['artifacts']:
            if not a.get('canonicalUnitIds'):
                fail('artifact %s maps to no canonical unit' % a.get('contentArtifactId'))
            outside = [u for u in a.get('canonicalUnitIds', []) if u not in authorized_units]
            if outside:
                fail('artifact %s authors unauthorized units %s' % (a.get('contentArtifactId'), outside))
            if a.get('reviewStatus') != 'authored_draft':
                fail('artifact %s claims %s, but no Class 12 human review or publication exists' % (a.get('contentArtifactId'), a.get('reviewStatus')))
        for x in LEDGER.get('units', []):
            if x['unitId'] not in authorized_units:
                fail('the pilot ledger records unauthorized unit %s' % x['unitId'])
    if pilot_authorized:
        pilot_doc['authorized'] = True
        pilot_doc['authorizationRecord'] = PA.get('record')
        pilot_doc['authorizationHistory'] = [{'checkpoint': '123', 'authorized': False}, {'checkpoint': '124', 'authorized': True}]
        pilot_doc['status'] = 'AUTHORIZED BY THE OWNER (checkpoint 124); the proposal text above is the c12.15 proposal, kept verbatim'
    if pilot_authorized and LEDGER['artifacts']:
        archmap['implemented'] = 'PILOT_MINIMUM_ONLY'
        archmap['implementedModels'] = LEDGER.get('implementedModels', [])
        archmap['implementedHistory'] = [{'through': 'checkpoint 123', 'implemented': False}]
    authored_units = {x['unitId']: x['artifacts'] for x in LEDGER.get('units', []) if x.get('materiallyAuthored')}
    for qe in queue:
        if qe['unitId'] in authored_units:
            qe['state'] = 'AUTHORED_DRAFT'
            qe['artifacts'] = authored_units[qe['unitId']]

    if ERRORS:
        print(json.dumps({'errors': ERRORS}, ensure_ascii=False, indent=1))
        sys.exit(1)

    dist = lambda k: dict(sorted(Counter(k(r) for r in recs).items()))
    decomposition = {
        'generatedBy': GEN, 'authorization': SEQ['decompositionAuthorization']['record'],
        'scope': 'core textbook-based Learn scope (NCERT Reprint 2026-27 + CBSE 041 2026-27); Lab Manual activities deferred, not waived; Exemplar deferred',
        'coverageRule': COVERAGE_RULE, 'learnArtifacts': len(LEDGER['artifacts']), 'humanReviewed': 0,
        'learnArtifactsSource': 'CLASS12_PILOT_ARTIFACT_LEDGER.json (emitted from the application registry); 0 before checkpoint 124',
        'unitCountRule': 'the unit count is an outcome of the split/merge rationale per unit; it is not derived from chapters, sections, subsections or CBSE requirements',
        'units': len(recs),
        'distributions': {'byChapter': {str(k): v for k, v in dist(lambda r: r['chapter']).items()},
                          'instructionalStatus': dist(lambda r: r['instructionalStatus']),
                          'assessmentStatus': dist(lambda r: r['assessmentStatus']),
                          'mathematicalRisk': dist(lambda r: r['risk']['mathematical']),
                          'implementationClass': dist(lambda r: r['risk']['implementationClass']),
                          'overallRisk': dist(lambda r: r['risk']['overall']),
                          'authoringReadiness': dist(lambda r: r['authoringReadiness']['status'])},
        'statusVocabulary': {'instructional': ['REQUIRED_CORE', 'REQUIRED_PREREQUISITE', 'OPTIONAL_ENRICHMENT'],
                             'assessment': {'SUMMATIVE_CORE': 'owns named CBSE 041 requirements', 'SUMMATIVE_SUPPORTING': 'serves a summative topic without a named child requirement',
                                            'NOT_SUMMATIVE_SCOPE': 'required instructional scope outside CBSE summative scope'},
                             'independence': 'assessment status is never derived from instructional status; no Class XII topic is formative-only; Lab Manual activity work is a required, deferred internal-assessment component and creates no units here',
                             'readiness': ['READY_FOR_AUTHORING', 'READY_FOR_AUTHORING_WITH_SAFEGUARDS', 'NEEDS_MATHEMATICAL_SOURCE_VERIFICATION', 'NEEDS_CURRICULUM_CLARIFICATION']},
        'records': recs}
    accounting = {'generatedBy': GEN, 'sections': len(sec_acc), 'subsections': len(sub_acc),
                  'sectionDispositions': dict(Counter(s['disposition'] for s in sec_acc)),
                  'subsectionDispositions': dict(Counter(s['disposition'] for s in sub_acc)),
                  'unnumberedDispositions': dict(Counter(s['disposition'] for s in unn_acc)),
                  'silentOmissions': [], 'subScopeNotes': DU.SUBSCOPE_NOTES, 'sectionRecords': sec_acc, 'subsectionRecords': sub_acc, 'unnumberedRecords': unn_acc,
                  'rule': 'every numbered scope has canonical units or a justified no-unit disposition; no official numbers are invented'}
    coverage = {'generatedBy': GEN, 'coverageRule': COVERAGE_RULE, 'children': len(cov), 'parents': len(parent_cov),
                'childrenWithPlannedUnit': sum(1 for x in cov if x['primaryUnit']),
                'childrenWithOpenObligation': sum(1 for x in cov if x['authoringObligation']),
                'scopeBasisCounts': dict(Counter(x['scopeBasis'] for x in cov)),
                'childrenNotExplicitCbse': {x['child']: {'scopeBasis': x['scopeBasis'], 'summativeEligibility': x['summativeEligibility']} for x in cov if x['scopeBasis'] != 'EXPLICIT_CBSE'},
                'scopeBasisRule': 'EXPLICIT_CBSE = named in CBSE 041 2026-27 text; any other basis (an owner interpretation) is required instruction whose summative eligibility is NOT established by the CBSE text',
                'unresolvedScopeIssues': [x['child'] for x in cov if x['disposition'] == 'UNRESOLVED_SCOPE_ISSUE'],
                'parentsFullyAssigned': sum(1 for p in parent_cov if p['allChildrenAssigned']),
                'records': cov, 'parentRecords': parent_cov}
    safeguards = {'generatedBy': GEN, 'errata': len(saf), 'linked': sum(1 for r in saf if r['units']),
                  'withoutUnit': {r['erratum']: r['noUnitReason'] for r in saf if not r['units']},
                  'byClassification': dict(Counter(r['classification'] for r in saf)),
                  'notAllMathematicalErrors': ERR['notAllMathematicalErrors'],
                  'unresolvedElements': [r['erratum'] for r in saf if r['unresolved']], 'decompositionBlockers': blockers,
                  'focus': {e: next(r['units'] for r in saf if r['erratum'] == e) for e in focus},
                  'records': saf}
    queue_doc = {'generatedBy': GEN, 'consumed': False,
                 'rule': ('topological order over REQUIRED Class 12 edges only, ties broken by source order; HELPFUL edges are documented '
                          'preferences and never eligibility blockers; an entry leaves NOT_STARTED only when the owner-authorized pilot '
                          'ledger records its unit as materially authored (state AUTHORED_DRAFT — never reviewed or published)'),
                 'stateCounts': dict(Counter(q['state'] for q in queue)),
                 'entries': len(queue), 'readinessCounts': dict(Counter(q['readiness'] for q in queue)),
                 'mandatoryCheckCounts': dict(Counter(t for q in queue for t, n in q['mandatoryChecks'].items() for _ in range(n))),
                 'helpfulPreferences': {'edges': len(helpful_prefs), 'honoured': sum(p['honouredByQueueOrder'] for p in helpful_prefs),
                                        'notHonoured': [p for p in helpful_prefs if not p['honouredByQueueOrder']]},
                 'queue': queue}
    out = {'CLASS12_DECOMPOSITION.json': decomposition, 'CLASS12_SOURCE_SCOPE_ACCOUNTING.json': accounting,
           'CLASS12_REQUIREMENT_UNIT_COVERAGE.json': coverage, 'CLASS12_PREREQUISITE_GRAPH.json': graph,
           'CLASS11_TO_CLASS12_TRANSITION_AUDIT.json': transition, 'CLASS12_ARCHITECTURE_REQUIREMENTS_MAP.json': archmap,
           'CLASS12_GRANULARITY_RISK.json': gran, 'CLASS12_REPRESENTATION_LINKAGE.json': vis_ledger,
           'CLASS12_DECOMPOSITION_AUDIT_C1215.json': audit_doc, 'CLASS12_AUTHORING_PILOT_PROPOSAL.json': pilot_doc, 'CLASS12_ERRATA_UNIT_SAFEGUARDS.json': safeguards, 'CLASS12_AUTHORING_QUEUE.json': queue_doc}
    for name, doc in out.items():
        with open(os.path.join(SRC, name), 'w', encoding='utf-8') as fh:
            json.dump(doc, fh, ensure_ascii=False, indent=1)
            fh.write('\n')
    print(json.dumps({'units': len(recs), 'byChapter': decomposition['distributions']['byChapter'],
                      'sections': accounting['sectionDispositions'], 'subsections': accounting['subsectionDispositions'],
                      'children': coverage['childrenWithPlannedUnit'], 'edges': len(edges), 'cases': gran['caseCounts'],
                      'blockers': blockers}, ensure_ascii=False))


if __name__ == '__main__':
    main()
