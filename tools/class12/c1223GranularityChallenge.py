import json, sys
R = sys.argv[1]
dec = json.load(open(f'{R}/class12-source/CLASS12_DECOMPOSITION.json'))
led = json.load(open(f'{R}/class12-source/CLASS12_PILOT_ARTIFACT_LEDGER.json'))
units = {}
def walk(o):
    if isinstance(o, dict):
        if str(o.get('unitId','')).startswith('C12-MAT-0') and 'cbse' in o: units[o['unitId']] = o
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(dec)
def reqs(u):
    c = units[u]['cbse']; s = json.dumps(c)
    import re; return sorted(set(re.findall(r'II\.1#\d+\.[a-z]', s)))
arts = [a for a in led['artifacts'] if a['contentArtifactId'].startswith('ncert_lemh1_s3')]
by_unit = {}
for a in arts:
    for u in a['canonicalUnitIds']: by_unit.setdefault(u, []).append(a)
rows = []
for u in sorted(units):
    need = reqs(u); got = sorted({r for a in by_unit.get(u, []) for o in a['objectives'] for r in o['requirements']})
    rows.append({'unitId': u, 'artifacts': [a['contentArtifactId'] for a in by_unit.get(u, [])], 'unitRequirements': need,
                 'requirementsTaughtByObjectives': got, 'missing': [r for r in need if r not in got],
                 'actions': units[u].get('mathematicalActions')})
judg = {
 'MAT-05 vs MAT-06': 'Different reasoning actions. MAT-05 teaches deciding definedness from orders and computing entries row by column (procedure). MAT-06 uses already-computed products to reason about laws: associativity/distributivity/identity, non-commutativity in the four AB/BA cases, and zero products without cancellation (2 × 2 only). Merging would put a law-level argument before the student can compute the products it is about. Keep separate.',
 'MAT-07 vs MAT-08': 'MAT-07 is an operation defined for every m × n matrix, with its algebraic laws including (AB)′ = B′A′. MAT-08 is a pair of classifications defined only for square matrices plus the decomposition theorem (and the ERR-14 safeguard). The order restriction is the conceptual boundary the AI review (AIR23-MAT08-1) asked the lesson to state. Keep separate.',
 'MAT-09': 'Coherent independent lesson: the two-sided definition, verification of a supplied inverse, recognition of non-invertible matrices without determinants, uniqueness proof and (AB)⁻¹ = B⁻¹A⁻¹. It depends on MAT-05/06 and computes no inverse. Keep as one artifact.',
 'MAT-04 split': 'One unit, two complementary artifacts (addition/negative/difference/properties; scalar multiples/properties). The union of their objectives covers every MAT-04 requirement (see rows). This is the validated one-unit-to-multiple-artifact direction.',
}
out = {'generatedBy': 'checkpoint 131 (c12.23) granularity challenge, derived from CLASS12_DECOMPOSITION.json and CLASS12_PILOT_ARTIFACT_LEDGER.json',
       'chapter3Units': len(units), 'chapter3Artifacts': len(arts), 'rows': rows, 'judgements': judg,
       'mergesProposed': 0, 'splitsProposed': 0,
       'openQuestion': 'Granularity question C12-Q4 stays OPEN: the multiple-unit-to-one-artifact direction is still unvalidated for Class 12; nothing here validates it.',
       'allUnitRequirementsTaught': all(not r['missing'] for r in rows)}
json.dump(out, open(f'{R}/qa-results/c12_23-matrices/GRANULARITY_CHALLENGE.json', 'w'), indent=1, ensure_ascii=False)
print(out['chapter3Units'], out['chapter3Artifacts'], out['allUnitRequirementsTaught'], [ (r['unitId'], r['unitRequirements'], r['missing']) for r in rows])
