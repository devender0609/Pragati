#!/usr/bin/env python3
"""Checkpoint 123 — deliberate-breakage harness for the Class 12 decomposition gate.

Each case copies the evidence into an isolated temporary tree, applies ONE semantic
mutation (to authored decisions, upstream evidence or a generated record), runs the
builder and the independent validator there, and requires a rejection whose message
names the broken evidence (an expected diagnostic substring) — never a changed total.
A control run on an unmutated copy must pass first. The real tree is hashed before and
after; it must be byte-identical.

Prints the report as JSON on stdout. It WRITES
class12-source/inspection/CLASS12_DECOMPOSITION_BREAKAGE_REPORT.json only when asked to,
with --write (c12.19, checkpoint 127): ordinary verification, including the test suite,
must leave archived evidence unchanged; regenerating the archived report is a separate,
deliberate operation.
Usage (from repo root):
  python3 -I tools/class12/decompositionMutationHarness.py            # verify, print only
  python3 -I tools/class12/decompositionMutationHarness.py --write    # regenerate the archived report
"""
import sys
sys.dont_write_bytecode = True
import hashlib, json, os, shutil, subprocess, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'class12-source', 'inspection', 'CLASS12_DECOMPOSITION_BREAKAGE_REPORT.json')
GUARDED = ['class12-source', 'tools/class12', 'src/curriculum', 'class11-source']


def tree_digest():
    h = hashlib.sha256()
    for top in GUARDED:
        for d, dirs, files in os.walk(os.path.join(ROOT, top)):
            dirs[:] = sorted(x for x in dirs if x not in ('__pycache__', 'pdfs'))
            for f in sorted(files):
                p = os.path.join(d, f)
                if os.path.abspath(p) == OUT:
                    continue
                h.update(os.path.relpath(p, ROOT).encode() + b'\0')
                with open(p, 'rb') as fh:
                    h.update(fh.read())
    return h.hexdigest()


def make_copy():
    t = tempfile.mkdtemp(prefix='c12mut-')
    shutil.copytree(os.path.join(ROOT, 'tools', 'class12'), os.path.join(t, 'tools', 'class12'),
                    ignore=shutil.ignore_patterns('__pycache__'))
    shutil.copytree(os.path.join(ROOT, 'class12-source'), os.path.join(t, 'class12-source'),
                    ignore=shutil.ignore_patterns('pdfs', 'history'))
    os.symlink(os.path.join(ROOT, 'class11-source'), os.path.join(t, 'class11-source'))  # read-only use
    shutil.copytree(os.path.join(ROOT, 'src'), os.path.join(t, 'src'))
    return t


def run(t, script):
    p = subprocess.run([sys.executable, '-I', os.path.join(t, 'tools', 'class12', script), t] if script.startswith('validate')
                       else [sys.executable, '-I', os.path.join(t, 'tools', 'class12', script)],
                       cwd=t, capture_output=True, text=True, env={**os.environ, 'PYTHONDONTWRITEBYTECODE': '1'})
    return p.returncode, (p.stdout + p.stderr)


def patch_units(t, code):
    with open(os.path.join(t, 'tools', 'class12', 'decompositionUnits.py'), 'a', encoding='utf-8') as fh:
        fh.write('\n# --- mutation ---\n_u = {x["id"]: x for x in UNITS}\n' + code + '\n')


def patch_json(t, rel, fn):
    p = os.path.join(t, 'class12-source', rel)
    with open(p, encoding='utf-8') as fh:
        d = json.load(fh)
    fn(d)
    with open(p, 'w', encoding='utf-8') as fh:
        json.dump(d, fh, ensure_ascii=False, indent=1)


def _queue_swap(d):
    q = d['queue']
    i = next(k for k, e in enumerate(q) if e['unitId'] == 'C12-MAT-01')
    j = next(k for k, e in enumerate(q) if e['unitId'] == 'C12-MAT-05')
    q[i], q[j] = q[j], q[i]


def _obl_sat(d):
    d['obligations'][0]['satisfiedBy'] = 'C12-DET-06'
    d['obligations'][0]['status'] = 'SATISFIED'


def _obl_orphan(d):
    d['obligations'][1]['partialChildren'][0]['child'] = 'III.4#99.z'


def _ledger(t, fn):
    p = os.path.join(t, 'class12-source', 'CLASS12_PILOT_ARTIFACT_LEDGER.json')
    d = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'artifacts': [], 'units': []}
    fn(d)
    with open(p, 'w', encoding='utf-8') as fh:
        json.dump(d, fh, ensure_ascii=False, indent=1)


# c12.22 (checkpoint 130): C12-MAT-05 became an AUTHORIZED unit, so it can no longer stand for an unauthorized
# one. The mutations now use C12-DET-01 (Chapter 4), which no owner record authorizes.
# c12.24 (checkpoint 132): DET-01..07 are now owner-authorized (C12-Q16), so the example of an unauthorized
# unit moves to the first unit of the next chapter (lifecycle-aware; the mutation itself is unchanged)
# c12.26: CTY-01..03 are authorized at checkpoint 134; CTY-04 was not (previous value: 'C12-CTY-04').
# c12.28 (lifecycle-aware, checkpoint 136): CTY-04 and CTY-09 are now authorized (C12-Q20); CTY-05 is not. The mutation
# itself is unchanged — an artifact / queue entry for a unit OUTSIDE the authorization — only its example unit moves.
UNAUTHORIZED_UNIT = 'C12-CTY-05'


def _unauthorized_artifact(d):
    d['artifacts'].append({'contentArtifactId': 'mutation_cty05_lesson', 'canonicalUnitIds': [UNAUTHORIZED_UNIT], 'reviewStatus': 'authored_draft'})


def _reviewed_artifact(d):
    d['artifacts'].append({'contentArtifactId': 'mutation_reviewed', 'canonicalUnitIds': ['C12-MAT-01'], 'reviewStatus': 'educator_reviewed'})


def _start_unauthorized(d):
    for e in d['queue']:
        if e['unitId'] == UNAUTHORIZED_UNIT:
            e['state'] = 'AUTHORED_DRAFT'


CASES = [
    # (id, brief wording, stage, mutation, expected diagnostic substring)
    ('M01', 'duplicate unit ID', 'units', lambda t: patch_units(t, 'UNITS.append(dict(_u["C12-MAT-02"]))'), 'duplicate unit ids'),
    ('M02', 'omitted required CBSE child', 'units', lambda t: patch_units(t, '_u["C12-MAT-02"]["cbse"].remove("II.1#03.a")'), 'II.1#03.a has 0 primary owners'),
    ('M03', 'incorrectly assigned source owner', 'units',
     lambda t: patch_units(t, '_u["C12-REL-01"]["cbse"].remove("I.1#01.a"); _u["C12-REL-03"]["cbse"].append("I.1#01.a")'), 'does not cite that scope'),
    ('M04', 'omitted subsection', 'units', lambda t: patch_units(t, '_u["C12-VEC-05"]["src"].remove("10.5.2")'), 'subsection 10.5.2 has no unit'),
    ('M05', 'unjustified no-unit disposition', 'units', lambda t: patch_units(t, '_u["C12-ITF-02"]["src"].remove("2.3/F1")'), 'fragment 2.3/F1 unaccounted'),
    ('M06', 'missing prerequisite', 'units',
     lambda t: patch_units(t, '_u["C12-MAT-03"]["pre"].append(("C12-MAT-99", R, "an invented prerequisite unit"))'), 'does not exist'),
    ('M07', 'prerequisite cycle', 'units',
     lambda t: patch_units(t, '_u["C12-MAT-01"]["pre"].append(("C12-MAT-05", R, "deliberate back-edge to form a cycle"))'), 'has a cycle'),
    ('M08', 'required prerequisite classified optional', 'units',
     lambda t: patch_units(t, '_u["C12-MAT-05"]["pre"] = [(p, H if p == "C12-MAT-01" else s, r) for p, s, r in _u["C12-MAT-05"]["pre"]]'),
     'audited essential prerequisite C12-MAT-01→C12-MAT-05'),
    ('M09', 'obligation without an owning unit', 'evidence', lambda t: patch_json(t, 'CLASS12_AUTHORING_OBLIGATIONS.json', _obl_orphan), 'has no owning unit'),
    ('M10', 'obligation falsely marked satisfied', 'evidence', lambda t: patch_json(t, 'CLASS12_AUTHORING_OBLIGATIONS.json', _obl_sat), 'is marked satisfied'),
    ('M11', 'unresolved safeguard silently removed', 'units', lambda t: patch_units(t, '_u["C12-ITF-02"]["err"].remove("ERR-56")'),
     'unresolved safeguard ERR-56 silently removed from C12-ITF-02'),
    ('M12', 'invalid assessment-status metadata', 'units', lambda t: patch_units(t, '_u["C12-AOD-06"]["assess"] = "SUMMATIVE_CORE"'),
     'SUMMATIVE_CORE but owns no CBSE child'),
    ('M13', 'missing required figure linkage', 'units', lambda t: patch_units(t, 'FIGURES["C12-VEC-06"] = ([], [])'),
     'C12-VEC-06: visually dependent unit has no REQUIRED representation link'),
    ('M14', 'authoring queue missing a required unit', 'record',
     lambda t: patch_json(t, 'CLASS12_AUTHORING_QUEUE.json', lambda d: d['queue'].pop(5)), 'QUEUE_MISSING_UNIT'),
    ('M15', 'authoring queue violating required dependency order', 'record',
     lambda t: patch_json(t, 'CLASS12_AUTHORING_QUEUE.json', _queue_swap), 'QUEUE_ORDER_VIOLATION'),
    ('M16', 'unauthorized Class 12 Learn authoring', 'tree',
     lambda t: open(os.path.join(t, 'src', 'curriculum', 'class12Relations.ts'), 'w').write('export const x = 1;\n'),
     'Class 12 Learn/curriculum files exist'),
    ('M17', 'falsely satisfied obligation in a generated record (validator)', 'record', lambda t: patch_json(t, 'CLASS12_AUTHORING_OBLIGATIONS.json', _obl_sat),
     'OBLIGATION_FALSELY_SATISFIED'),
    ('M19', 'pilot artifact authoring a unit outside the owner authorization', 'evidence',
     lambda t: _ledger(t, _unauthorized_artifact), 'authors unauthorized units'),
    ('M20', 'pilot artifact claiming human review', 'evidence', lambda t: _ledger(t, _reviewed_artifact), 'no Class 12 human review'),
    ('M21', 'queue entry started for a unit outside the authorization (validator)', 'record',
     lambda t: patch_json(t, 'CLASS12_AUTHORING_QUEUE.json', _start_unauthorized), 'QUEUE_UNAUTHORIZED_START'),
    ('M18', 'unsafe DET-06 objective restored (adjugate rule as decisive)', 'record',
     lambda t: patch_json(t, 'CLASS12_DECOMPOSITION.json', lambda d: [r.update(objective='Decide consistency and the number of solutions using |A| and (adj A)B.', mathematicalActions='apply the adjugate test')
                                                                       for r in d['records'] if r['unitId'] == 'C12-DET-06']),
     'MATH_UNSAFE_OBJECTIVE'),
]


def main():
    before = tree_digest()
    results = []
    ctrl = make_copy()
    try:
        cb = run(ctrl, 'buildDecomposition.py'); cv = run(ctrl, 'validateDecomposition.py')
        control = {'builderExit': cb[0], 'validatorExit': cv[0]}
    finally:
        shutil.rmtree(ctrl)
    if control != {'builderExit': 0, 'validatorExit': 0}:
        print(json.dumps({'control': control}), file=sys.stderr); sys.exit(2)
    for cid, what, stage, mutate, expect in CASES:
        t = make_copy()
        try:
            if stage == 'record':                 # build first, then corrupt the written record; the validator must reject
                b0 = run(t, 'buildDecomposition.py')
                mutate(t)
                b = (None, '')
                v = run(t, 'validateDecomposition.py')
                rejectedBy = 'validator' if v[0] != 0 else None
                text = v[1]
            else:
                mutate(t)
                b = run(t, 'buildDecomposition.py')
                v = run(t, 'validateDecomposition.py') if b[0] == 0 else (None, '')
                rejectedBy = 'builder' if b[0] != 0 else ('validator' if v[0] else None)
                text = b[1] + v[1]
            ok = rejectedBy is not None and expect in text
            line = next((ln.strip() for ln in text.splitlines() if expect in ln), None)
            results.append({'case': cid, 'mutation': what, 'stage': stage, 'rejected': rejectedBy is not None, 'rejectedBy': rejectedBy,
                            'expectedDiagnostic': expect, 'diagnosticFound': expect in text, 'diagnostic': line, 'pass': ok})
        finally:
            shutil.rmtree(t)
    after = tree_digest()
    rep = {'generatedBy': 'tools/class12/decompositionMutationHarness.py (checkpoints 123–124, c12.15–c12.16)',
           'method': ('isolated temporary copies; one semantic mutation per case; rejection must carry the evidence-specific diagnostic. '
                      'Neither the builder nor the validator compares any count against a pinned total.'),
           'control': control, 'cases': len(results), 'passed': sum(r['pass'] for r in results), 'results': results,
           'realTreeDigestBefore': before, 'realTreeDigestAfter': after, 'realEvidenceUnchanged': before == after}
    if '--write' in sys.argv:
        with open(OUT, 'w', encoding='utf-8') as fh:
            json.dump(rep, fh, ensure_ascii=False, indent=1); fh.write('\n')
        print(json.dumps({k: rep[k] for k in ('control', 'cases', 'passed', 'realEvidenceUnchanged')}), file=sys.stderr)
    else:
        print(json.dumps(rep, ensure_ascii=False))
    for r in results:
        if not r['pass']:
            print('FAIL', r['case'], r['mutation'], r['rejectedBy'], file=sys.stderr)
    sys.exit(0 if rep['passed'] == rep['cases'] and rep['realEvidenceUnchanged'] else 1)


if __name__ == '__main__':
    main()
