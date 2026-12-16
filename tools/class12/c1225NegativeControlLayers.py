#!/usr/bin/env python3
"""Checkpoint 133 (c12.25): which LAYER detects each Chapter 4 representation defect (brief §29). Reads the browser
record written by tools/browser-qa/c1225NegativeControls.mjs and the model controls emitted by v0840C1225Lessons;
a layer is credited only when it was exercised. Screenshot reading is never credited for a planted defect.
Writes qa-results/c12_25-determinants/NEGATIVE_CONTROLS.json."""
import json, os, sys
sys.dont_write_bytecode = True
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
B = json.load(open(os.path.join(R, 'qa-results/c12_25-determinants/negative-controls/BROWSER_NEGATIVE_CONTROLS.json')))
MC = json.load(open(os.path.join(R, 'qa-results/c12_25-determinants/MODEL_REPRESENTATION_CONTROLS.json')))['controls']
def browser(name):
    c = next((c for c in B['controls'] if c['control'].startswith(name)), None)
    return None if c is None else {'control': c['control'], 'runsWithExpectedProblem': c['runsWithExpectedProblem'], 'runs': c['runs'], 'fires': c['pass'], 'file': c['file']}
def model(name):
    c = next((c for c in MC if c['control'].startswith(name)), None)
    return None if c is None else c
rows = [  # brief §29 list, in order
 ('wrong matrix identity in a caption (letter dropped)', model('caption omits'), None),
 ('wrong matrix identity in a caption (letter kept, wrong matrix)', model('wrong matrix identity'), None),
 ('a determinant displayed with matrix brackets', None, browser('c12.25 determinant displayed with matrix brackets')),
 ('a matrix displayed with determinant bars', None, browser('c12.25 matrix displayed with determinant bars')),
 ('a matrix drawn as a closed box (c12.24 rendering)', None, browser('c12.25 matrix drawn as a closed box')),
 ('wrong selected expansion row', None, browser('c12.25 wrong selected expansion row')),
 ('wrong deleted column', None, browser('c12.25 wrong deleted column')),
 ('incorrect cofactor sign', None, browser('wrong cofactor sign')),
 ('incorrect surviving submatrix', None, browser('minor array differs')),
 ('omitted expansion term', None, browser('omitted term panel')),
 ('inconsistent displayed sum', None, browser('written total inconsistent')),
 ('clipped fractional entry', None, browser('c12.25 clipped fractional entry')),
 ('incorrect inverse name', model('incorrect inverse name'), None),
 ('wrong triangle coordinates', None, browser('c12.25 wrong triangle coordinates')),
 ('visually plausible but mathematically incorrect matrix equation', None, browser('c12.25 plausible but wrong matrix equation')),
]
out = {'generatedBy': 'tools/class12/c1225NegativeControlLayers.py (checkpoint 133, c12.25)',
       'rule': 'A layer is credited only when exercised: model rules on isolated in-memory copies; browser defects injected into the served page only. No production evidence is mutated.',
       'retainedC1224Controls': [c['control'] for c in B['controls'] if not c['control'].startswith('c12.25')],
       'defects': [{'defect': d, 'modelControl': m, 'browserWalkthrough': b,
                    'detected': bool((b or {}).get('fires') or (m or {}).get('detected'))} for d, m, b in rows],
       'allBrowserControlsFire': B['allControlsFire']}
out['notDetectedAutomatically'] = [x['defect'] for x in out['defects'] if not x['detected']]
json.dump(out, open(os.path.join(R, 'qa-results/c12_25-determinants/NEGATIVE_CONTROLS.json'), 'w'), indent=1, ensure_ascii=False)
print(out['allBrowserControlsFire'], out['notDetectedAutomatically'])
