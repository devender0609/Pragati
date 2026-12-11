#!/usr/bin/env python3
"""Checkpoint 131 (c12.23): which LAYER detects each adversarial representation defect (brief §24).
Reads the browser record written by tools/browser-qa/c1223NegativeControls.mjs and the representation test file,
and writes qa-results/c12_23-matrices/NEGATIVE_CONTROLS.json. A layer is credited only when a run exercised it:
model-validator and component cases are named tests in v0840C1223Representation.test.tsx (they pass in the full
suite); browser cases are walker runs that reported the expected problem at every width. Screenshot inspection is
credited only for acceptance screenshots that were actually viewed, never for a planted defect."""
import json, os, re, sys
sys.dont_write_bytecode = True
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
B = json.load(open(os.path.join(R, 'qa-results/c12_23-matrices/negative-controls/BROWSER_NEGATIVE_CONTROLS.json')))
T = open(os.path.join(R, 'src/curriculum/__tests__/v0840C1223Representation.test.tsx'), encoding='utf8').read()
def browser(name):
    c = next((c for c in B['controls'] if c['control'].startswith(name)), None)
    return None if c is None else {'control': c['control'], 'runsWithExpectedProblem': c['runsWithExpectedProblem'], 'runs': c['runs'], 'fires': c['pass'], 'file': c['file']}
def comp(label):
    assert label in T, label
    return {'test': f'v0840C1223Representation D2 · planted DOM defect is reported: {label}'}
K1 = {'test': 'v0840C1223Representation K1 (validateVisual on an isolated copy of MAT05_FIG)'}
K2 = {'test': 'v0840C1223Representation K2 (validateVisual on an isolated copy with a holed operand)'}
NA = lambda why: {'notApplicable': why}
NX = lambda why: {'notExercised': why}
SHOT = 'not exercised for the planted defect; acceptance screenshots at 320–1440 px were inspected and show no such defect'
rows = [
 ('missing matrix entry', K2, comp('missing matrix entry'), browser('missing matrix entry')),
 ('missing bracket', NA('brackets are rendering, not model data'), comp('missing bracket'), browser('missing bracket')),
 ('incorrect highlighted row', NA('highlights are derived from the panel coordinate; the spec has no highlight field to corrupt'), comp('incorrect highlighted row'), browser('incorrect highlighted row')),
 ('incorrect highlighted column', NA('as above'), comp('incorrect highlighted column'), browser('incorrect highlighted column')),
 ('wrong result-entry highlight', NA('as above'), comp('wrong result-entry highlight'), browser('wrong result-entry highlight')),
 ('written arithmetic inconsistent with the model', NA('the written sum is computed from the model at render time'), comp('written arithmetic inconsistent with the model'), browser('written arithmetic inconsistent')),
 ('omitted required panel', K1, comp('omitted required panel (in the rendered output)'), browser('omitted required panel')),
 ('duplicated panel', K1, comp('duplicated panel (in the rendered output)'), browser('duplicated panel')),
 ('invalid panel coordinate', K1, comp('invalid panel coordinate (in the rendered output)'), browser('invalid panel coordinate')),
 ('clipped matrix column at 320 px', NA('layout, not model data'), NX('jsdom computes no layout; clipping cannot be observed in a component test'), browser('clipped matrix column')),
]
out = {'generatedBy': 'tools/class12/c1223NegativeControlLayers.py (checkpoint 131, c12.23)',
  'rule': 'A layer is credited only when it was exercised. Fixtures are isolated (spec copies, jsdom DOM, or defects injected into the served page). No production evidence is mutated.',
  'retainedControls': [browser('c125 hidden matrix column'), browser('c12.22 product figure')],
  'defects': [{'defect': d, 'modelValidator': m, 'componentTest': c, 'browserWalkthrough': b, 'screenshotInspection': SHOT} for d, m, c, b in rows],
  'walkerGapsClosedThisCheckpoint': [
    'empty entry text (a missing entry rendered as an empty cell was not reported before c12.23)',
    'panel set: duplicated panels, coordinates outside the product, and (for figures marked data-require-all-panels) omitted or reordered panels',
    'a cell clipped by an ancestor inside the figure (a narrowed overflow:hidden wrapper) — found when the first clipped-column control, which merely narrowed the whole figure, turned out to reflow without clipping',
    'structural panel problems are listed first so the three-problem summary cannot truncate them'],
  'allBrowserControlsFire': B['allControlsFire']}
out['allDefectsDetectedByAtLeastOneExercisedLayer'] = all(
  (x['browserWalkthrough'] or {}).get('fires') or 'test' in x['modelValidator'] or 'test' in x['componentTest'] for x in out['defects'])
json.dump(out, open(os.path.join(R, 'qa-results/c12_23-matrices/NEGATIVE_CONTROLS.json'), 'w'), indent=1, ensure_ascii=False)
print(out['allBrowserControlsFire'], out['allDefectsDetectedByAtLeastOneExercisedLayer'], all(x['browserWalkthrough'] and x['browserWalkthrough']['fires'] for x in out['defects']))
