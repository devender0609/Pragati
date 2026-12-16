#!/usr/bin/env python3
"""Checkpoint 123 — exact mathematical verification fixtures for decomposition safeguards.

These are VERIFICATION TOOLS, not production semantic models: they check the
mathematics that canonical objectives and authoring safeguards rely on, in exact
(Fraction) arithmetic or with controlled numerics, using only the standard library.

  DET-06   consistency / number of solutions of AX = B (Gaussian elimination as the
           independent classifier; |A| and (adj A)B as the source's test)
  VEC-06   section formula: internal and external division and their conditions
  INT-15   definite-integral properties P0–P7 with their conditions (and that each
           conditional property fails when its condition is dropped)

Output: class12-source/inspection/CLASS12_DECOMPOSITION_MATH_FIXTURES.json
"""
import sys
sys.dont_write_bytecode = True
import json, math, os
from fractions import Fraction as F

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'class12-source', 'inspection', 'CLASS12_DECOMPOSITION_MATH_FIXTURES.json')


def det(m):
    n = len(m)
    if n == 1: return m[0][0]
    if n == 2: return m[0][0] * m[1][1] - m[0][1] * m[1][0]
    return sum((-1) ** j * m[0][j] * det([r[:j] + r[j + 1:] for r in m[1:]]) for j in range(n))


def adj(m):
    n = len(m)
    if n == 1: return [[F(1)]]
    cof = [[(-1) ** (i + j) * det([r[:j] + r[j + 1:] for k, r in enumerate(m) if k != i]) for j in range(n)] for i in range(n)]
    return [[cof[j][i] for j in range(n)] for i in range(n)]


def matvec(m, v): return [sum(a * b for a, b in zip(r, v)) for r in m]


def classify_by_elimination(A, B):
    """Independent classifier: row-reduce [A|B] exactly. Returns UNIQUE, NONE or INFINITE and the evidence row."""
    n, m = len(A), len(A[0])
    M = [[F(x) for x in r] + [F(b)] for r, b in zip(A, B)]
    row, pivots = 0, []
    for col in range(m):
        p = next((r for r in range(row, n) if M[r][col] != 0), None)
        if p is None: continue
        M[row], M[p] = M[p], M[row]
        for r in range(n):
            if r != row and M[r][col] != 0:
                f = M[r][col] / M[row][col]
                M[r] = [a - f * b for a, b in zip(M[r], M[row])]
        pivots.append(col); row += 1
    for r in M:
        if all(x == 0 for x in r[:m]) and r[m] != 0:
            return 'NONE', '0 = %s after elimination' % r[m]
    return ('UNIQUE' if len(pivots) == m else 'INFINITE'), '%d pivot(s) for %d unknown(s)' % (len(pivots), m)


def source_rule(A, B):
    """NCERT §4.6 Case I/II exactly as printed: |A| ≠ 0 ⇒ unique; |A| = 0 and (adj A)B ≠ O ⇒ inconsistent;
    |A| = 0 and (adj A)B = O ⇒ 'may be either consistent or inconsistent' (INCONCLUSIVE)."""
    A = [[F(x) for x in r] for r in A]
    d = det(A)
    if d != 0: return 'UNIQUE', d, None
    ab = matvec(adj(A), [F(b) for b in B])
    return ('NONE' if any(x != 0 for x in ab) else 'INCONCLUSIVE'), d, [str(x) for x in ab]


SYSTEMS = [
    ('nonsingular unique solution', [[2, 5], [3, 2]], [1, 7], 'NCERT Example 16'),
    ('singular inconsistent, (adj A)B ≠ O', [[1, 3], [2, 6]], [5, 8], 'NCERT Exercise 4.5 Q3'),
    ('singular consistent, infinitely many', [[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 2, 3], 'constructed'),
    ('singular, (adj A)B = O but INCONSISTENT', [[1, 0, 0], [0, 0, 0], [0, 0, 0]], [1, 1, 0], 'owner brief counterexample A = diag(1,0,0), B = (1,1,0)ᵀ'),
    ('singular, (adj A)B = O and inconsistent (rank 1, 3×3)', [[1, 1, 1], [1, 1, 1], [1, 1, 1]], [1, 2, 3], 'constructed'),
    ('NCERT Exercise 4.5 Q1', [[1, 2], [2, 3]], [2, 3], 'source'),
    ('NCERT Exercise 4.5 Q2', [[2, -1], [1, 1]], [5, 4], 'source'),
    ('NCERT Exercise 4.5 Q5', [[3, -1, -2], [0, 2, -1], [3, -5, 0]], [2, -1, 3], 'source'),
    ('NCERT Exercise 4.5 Q6', [[5, -1, 4], [2, 3, 5], [5, -2, 6]], [5, 2, -1], 'source'),
    ('NCERT Exercise 4.5 Q4 with parameter a = 0', [[1, 1, 1], [2, 3, 2], [0, 0, 0]], [1, 2, 4], 'source item at its singular value'),
]


def det06():
    rows = []
    for name, A, B, src in SYSTEMS:
        truth, ev = classify_by_elimination(A, B)
        rule, d, ab = source_rule(A, B)
        agrees = rule == truth
        safe = agrees or rule == 'INCONCLUSIVE'
        rows.append({'system': name, 'source': src, 'A': A, 'B': B, 'det': str(d), 'adjAB': ab,
                     'sourceRule': rule, 'byElimination': truth, 'eliminationEvidence': ev,
                     'sourceRuleDecides': rule != 'INCONCLUSIVE', 'sourceRuleCorrectWhenItDecides': safe})
    # Ex 4.5 Q4 has a parameter a in the third equation ax + ay + 2az = 4: |A| = a
    a_vals = [F(-2), F(1), F(3)]
    q4 = [{'a': str(a), 'det': str(det([[F(1), F(1), F(1)], [F(2), F(3), F(2)], [a, a, 2 * a]]))} for a in a_vals]
    q4_det_equals_a = all(F(r['det']) == F(r['a']) for r in q4)
    cx = next(r for r in rows if 'diag' in r['source'])
    return {'systems': rows,
            'counterexampleVerified': cx['det'] == '0' and cx['adjAB'] == ['0', '0', '0'] and cx['byElimination'] == 'NONE',
            'adjNonzeroImpliesInconsistent': all(r['byElimination'] == 'NONE' for r in rows if r['sourceRule'] == 'NONE'),
            'adjZeroIsInconclusive': {r['byElimination'] for r in rows if r['sourceRule'] == 'INCONCLUSIVE'} == {'NONE', 'INFINITE'},
            'sourceRuleNeverWrongWhenItDecides': all(r['sourceRuleCorrectWhenItDecides'] for r in rows),
            'exercise45Q4': {'samples': q4, 'detEqualsParameterA': q4_det_equals_a,
                             'reading': 'unique solution for a ≠ 0; the coefficient matrix is singular when a = 0'},
            'finding': ('NCERT §4.6 is CORRECT as printed: (adj A)B ≠ O ⇒ inconsistent, and for (adj A)B = O it says only that the system '
                        '"may be either consistent or inconsistent". It gives no method for that case. The c12.14 objective ("decide … using |A| '
                        'and (adj A)B, including singular cases") over-claimed what the test decides: a DECOMPOSITION defect, plus a source '
                        'teaching gap (no method for the inconclusive case)'),
            'safeRule': ['|A| ≠ 0: unique solution (DET-07 solves it)',
                         '|A| = 0 and (adj A)B ≠ O: inconsistent',
                         '|A| = 0 and (adj A)B = O: INCONCLUSIVE — decide by elimination: a contradiction such as 0 = 1 means no solution; '
                         'otherwise infinitely many solutions']}


def vec06():
    a = [F(1), F(2), F(-1)]; b = [F(4), F(-1), F(5)]
    out = []
    for m, n in [(1, 2), (3, 1), (2, 5)]:
        m, n = F(m), F(n)
        internal = [(m * bi + n * ai) / (m + n) for ai, bi in zip(a, b)]
        ext = [(m * bi - n * ai) / (m - n) for ai, bi in zip(a, b)]
        d = lambda p, q: math.sqrt(float(sum((x - y) ** 2 for x, y in zip(p, q))))
        # internal: R between P and Q with PR:RQ = m:n
        ok_i = abs(d(a, internal) / d(internal, b) - float(m / n)) < 1e-12 and abs(d(a, internal) + d(internal, b) - d(a, b)) < 1e-12
        # external: R on PQ produced with PR:QR = m:n
        ok_e = abs(d(a, ext) / d(b, ext) - float(m / n)) < 1e-12 and abs(abs(d(a, ext) - d(b, ext)) - d(a, b)) < 1e-12
        out.append({'m': str(m), 'n': str(n), 'internal': [str(x) for x in internal], 'external': [str(x) for x in ext],
                    'internalRatioHolds': ok_i, 'externalRatioHolds': ok_e})
    equal = None
    try:
        _ = [(F(1) * bi - F(1) * ai) / (F(1) - F(1)) for ai, bi in zip(a, b)]
    except ZeroDivisionError:
        equal = 'm = n gives division by zero: no point divides a segment externally in the ratio 1:1'
    mid = [(ai + bi) / 2 for ai, bi in zip(a, b)]
    return {'cases': out, 'allHold': all(c['internalRatioHolds'] and c['externalRatioHolds'] for c in out),
            'equalRatioExternal': equal, 'midpoint': [str(x) for x in mid],
            'conditions': {'internal': 'm, n > 0 (positive ratio); R between P and Q', 'external': 'm, n > 0 and m ≠ n; R on PQ produced',
                           'midpoint': 'internal with m = n'}}


def simpson(f, a, b, n=4000):
    if a == b: return 0.0
    h = (b - a) / n
    s = f(a) + f(b) + sum((4 if i % 2 else 2) * f(a + i * h) for i in range(1, n))
    return s * h / 3


def int15():
    f = lambda x: x ** 3 - 2 * x + math.exp(x / 3)   # neither even nor odd, no symmetry about a
    g_even, g_odd = (lambda x: x ** 4 + math.cos(x)), (lambda x: x ** 3 - math.sin(x))
    a, b, c, A = 0.5, 2.25, 1.3, 1.7
    E = 1e-9
    chk = []
    def rec(p, cond, lhs, rhs, needs_condition=None, without=None):
        chk.append({'property': p, 'condition': cond, 'lhs': round(lhs, 10), 'rhs': round(rhs, 10), 'holds': abs(lhs - rhs) < E,
                    'failsWithoutCondition': (None if without is None else abs(without[0] - without[1]) > 1e-3)})
    rec('P0', 'none (dummy variable)', simpson(f, a, b), simpson(lambda t: f(t), a, b))
    rec('P1', 'none; in particular ∫ₐᵃ f = 0', simpson(f, a, b), -simpson(f, b, a))
    rec('P2', 'c any point where f is integrable on the intervals (a < c < b in the source)', simpson(f, a, b), simpson(f, a, c) + simpson(f, c, b))
    rec('P3', 'none', simpson(f, a, b), simpson(lambda x: f(a + b - x), a, b))
    rec('P4', 'none (special case of P3 with a = 0)', simpson(f, 0, A), simpson(lambda x: f(A - x), 0, A))
    rec('P5', 'none', simpson(f, 0, 2 * A), simpson(f, 0, A) + simpson(lambda x: f(2 * A - x), 0, A))
    h_sym = lambda x: (x - A) ** 2 + 1          # f(2a − x) = f(x)
    h_anti = lambda x: (x - A) ** 3             # f(2a − x) = −f(x)
    rec('P6(i)', 'f(2a − x) = f(x)', simpson(h_sym, 0, 2 * A), 2 * simpson(h_sym, 0, A),
        without=(simpson(f, 0, 2 * A), 2 * simpson(f, 0, A)))
    rec('P6(ii)', 'f(2a − x) = −f(x)', simpson(h_anti, 0, 2 * A), 0.0, without=(simpson(f, 0, 2 * A), 0.0))
    rec('P7(i)', 'f even: f(−x) = f(x)', simpson(g_even, -A, A), 2 * simpson(g_even, 0, A), without=(simpson(f, -A, A), 2 * simpson(f, 0, A)))
    rec('P7(ii)', 'f odd: f(−x) = −f(x)', simpson(g_odd, -A, A), 0.0, without=(simpson(f, -A, A), 0.0))
    return {'checks': chk, 'properties': sorted({c['property'][:2] for c in chk}),
            'allHold': all(c['holds'] for c in chk),
            'conditionalPropertiesFailWithoutCondition': all(c['failsWithoutCondition'] for c in chk if c['failsWithoutCondition'] is not None),
            'method': "composite Simpson's rule, n = 4000, on smooth integrands; tolerance 1e-9"}


def main():
    doc = {'generatedBy': 'tools/class12/decompositionMathFixtures.py (checkpoint 123, c12.15)',
           'kind': 'VERIFICATION_FIXTURES — not production semantic models',
           'DET-06': det06(), 'VEC-06': vec06(), 'INT-15': int15()}
    d = doc['DET-06']; v = doc['VEC-06']; i = doc['INT-15']
    doc['allHold'] = bool(d['counterexampleVerified'] and d['adjNonzeroImpliesInconsistent'] and d['adjZeroIsInconclusive']
                          and d['sourceRuleNeverWrongWhenItDecides'] and d['exercise45Q4']['detEqualsParameterA']
                          and v['allHold'] and v['equalRatioExternal'] and i['allHold'] and i['conditionalPropertiesFailWithoutCondition']
                          and i['properties'] == ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'])
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=1); fh.write('\n')
    print(json.dumps({'allHold': doc['allHold'], 'det06': [(r['system'], r['sourceRule'], r['byElimination']) for r in d['systems']]}, ensure_ascii=False))
    if not doc['allHold']:
        sys.exit(1)


if __name__ == '__main__':
    main()
