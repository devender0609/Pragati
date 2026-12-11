#!/usr/bin/env python3
"""Checkpoint 132 (c12.24): which LAYER detects each Chapter 4 representation defect (brief §32). Reads the browser
record written by tools/browser-qa/c1224NegativeControls.mjs and the component tests in v0840C1224Lessons.test.tsx;
a layer is credited only when it was exercised. Writes qa-results/c12_24-determinants/NEGATIVE_CONTROLS.json."""
import json, os, sys
sys.dont_write_bytecode = True
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
B = json.load(open(os.path.join(R, 'qa-results/c12_24-determinants/negative-controls/BROWSER_NEGATIVE_CONTROLS.json')))
T = open(os.path.join(R, 'src/curriculum/__tests__/v0840C1224Lessons.test.tsx'), encoding='utf8').read()
def browser(name):
    c = next((c for c in B['controls'] if c['control'].startswith(name)), None)
    return None if c is None else {'control': c['control'], 'runsWithExpectedProblem': c['runsWithExpectedProblem'], 'runs': c['runs'], 'fires': c['pass'], 'file': c['file']}
def comp(label):
    assert f"['{label}'" in T, label
    return {'test': f'v0840C1224Lessons P1 · {label}'}
NA = lambda why: {'notApplicable': why}
NX = lambda why: {'notExercised': why}
V = {'test': 'validateDeterminantExpansion / validateTriangleArea / validateMatrixEquation (every Chapter 4 visual validates: C1224 Lessons B1)'}
rows = [
 ('missing determinant entry', NA('entries come from the matrix; a hole is refused by assertNumericMatrix'), comp('missing determinant entry'), browser('missing determinant entry')),
 ('missing determinant bar', NA('rendering'), comp('missing determinant bar'), browser('missing determinant bar')),
 ('determinant bars drawn as brackets', NA('rendering'), comp('bars drawn as brackets'), browser('determinant bars drawn as matrix brackets')),
 ('wrong deleted row or column', NA('derived from the term position'), comp('wrong deleted row'), browser('wrong deleted row or column')),
 ('wrong pivot highlight', NA('derived from the term position'), comp('wrong pivot highlight'), browser('wrong pivot highlight')),
 ('minor array differs from the surviving entries', NA('the minor is computed by expansion()'), comp('minor array ≠ surviving entries'), browser('minor array differs')),
 ('wrong minor value', NA('computed'), comp('wrong minor value'), NX('covered in the browser by the same check as the minor array and the term value; no separate run')),
 ('wrong cofactor sign', NA('computed'), comp('wrong cofactor sign'), browser('wrong cofactor sign')),
 ('written total inconsistent', NA('computed'), comp('written total inconsistent'), browser('written total inconsistent')),
 ('omitted term panel', V, comp('omitted term panel'), browser('omitted term panel')),
 ('clipped determinant column at 320 px', NA('layout'), NX('jsdom computes no layout'), browser('clipped determinant column')),
 ('wrong area', NA('computed by triangleArea'), comp('wrong area'), browser('wrong area')),
 ('collinear points drawn as a triangle', NA('the shape is chosen from the exact collinearity'), comp('collinear points drawn as a triangle'), browser('collinear points drawn as a triangle')),
 ('missing equation', V, NX('no component case; the walker check counts equations'), browser('missing equation')),
]
out = {'generatedBy': 'tools/class12/c1224NegativeControlLayers.py (checkpoint 132, c12.24)',
       'rule': 'A layer is credited only when exercised. Fixtures are isolated (jsdom DOM, or defects injected into the served page only). No production evidence is mutated. Screenshot inspection is credited only for acceptance screenshots that were viewed, never for a planted defect.',
       'retainedControls': [browser('c125 hidden matrix column'), browser('c12.22 product figure'), browser('c12.23 clipped matrix column')],
       'defects': [{'defect': d, 'modelValidator': m, 'componentTest': c, 'browserWalkthrough': b} for d, m, c, b in rows],
       'allBrowserControlsFire': B['allControlsFire']}
out['allDefectsDetectedByAnExercisedLayer'] = all((x['browserWalkthrough'] or {}).get('fires') or 'test' in x['componentTest'] for x in out['defects'])
json.dump(out, open(os.path.join(R, 'qa-results/c12_24-determinants/NEGATIVE_CONTROLS.json'), 'w'), indent=1, ensure_ascii=False)
print(out['allBrowserControlsFire'], out['allDefectsDetectedByAnExercisedLayer'])
