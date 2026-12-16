"""Checkpoint 134 (c12.26): scan a built public bundle for calculus-pilot payloads (brief §35).
Checkpoint 136 (c12.28): extended to the calculus batch 2 (CTY-04, CTY-09): artifact ids, visual ids, lesson prose,
mastery items, and the derivative checker's verdict codes.

Looks for artifact ids, visual ids, lesson prose and model records/error codes of the CTY-01..03 pilot in every file of
the build directory. The renderer's family name may appear (it is code, as every family name is). A string scan is
leak evidence for these payloads, not application security verification (SECURITY_SCAN_NOT_EXECUTED).

Usage: python3 -I tools/class12/publicBundleCalculusScan.py DIST OUT.json
"""
import hashlib, json, os, sys
sys.dont_write_bytecode = True
TOKENS = {
    'artifact ids': ['ncert_lemh1_s5_2_continuity_point_lesson', 'ncert_lemh1_s5_2_1_continuous_functions_lesson', 'ncert_lemh1_s5_3_differentiability_lesson',
                     'ncert_lemh1_s5_3_1_composite_derivatives_lesson', 'ncert_lemh1_s5_6_parametric_derivatives_lesson'],
    'visual ids': ['cty01_fig_jump', 'cty01_fig_recip', 'cty02_fig_gap', 'cty03_fig_abs',
                   'cty04_fig_abs_squared', 'cty04_fig_constant_composite', 'cty09_fig_cusp', 'cty09_fig_line', 'cty09_fig_node'],
    'lesson prose': ['Continuity at c is asked only when', 'matching formula slopes do not repair a jump', 'sufficient condition, not a necessary one', 'PRAGATI_PROPOSED correction',
                     'A rule obtained by simplifying is the same function only where', 'The hypotheses are sufficient, not necessary', 'the formula is unavailable here',
                     'The parametrization, not the curve, is singular', 'Does the chain rule apply to |x − 2|²', 'For x = t³, y = t⁵, the quotient is 0/0'],
    'model records and error codes': ['PIECEWISE_OVERLAP', 'NOT_IN_DOMAIN', 'NOT_DEFINED_NEAR', 'DIFFERENTIABLE_ONE_SIDED', 'REPRESENTATION_LIMIT', 'expression_function', 'piecewise_function',
                                      'EXACT_ALGEBRAIC_IDENTITY_VERIFIED', 'HYPOTHESES_FAIL_COMPOSITE_DIFFERENTIABLE', 'X_TURNS_BACK', 'UNAVAILABLE_BOTH_ZERO', 'TARGET_NOWHERE_DEFINED'],
}
PERMITTED = {'renderer family name (code, not content)': ['continuity_graph', 'parametric_curve'], 'renderer heading (code, not content)': ['Mastery check']}
dist, out = sys.argv[1], sys.argv[2]
files = sorted(os.path.join(d, f) for d, _, fs in os.walk(dist) for f in fs)
blob = {f: open(f, 'rb').read().decode('utf8', 'replace') for f in files}
hits = {k: {t: sorted(os.path.relpath(f, dist) for f, b in blob.items() if t in b) for t in v} for k, v in {**TOKENS, **PERMITTED}.items()}
problems = [t for k in TOKENS for t, h in hits[k].items() if h]
res = {'checkpoint': '136', 'build': dist, 'indexSha256': hashlib.sha256(open(os.path.join(dist, 'index.html'), 'rb').read()).hexdigest(),
       'files': len(files), 'hits': hits, 'problems': problems,
       'limit': 'string scan of shipped files: leak evidence for these payloads, not application security verification; SECURITY_SCAN_NOT_EXECUTED'}
open(out, 'w', encoding='utf-8').write(json.dumps(res, indent=1, ensure_ascii=False) + '\n')
print(json.dumps({'problems': problems, 'index': res['indexSha256'][:12]}))
sys.exit(1 if problems else 0)
