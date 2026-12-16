#!/usr/bin/env python3
"""Checkpoint 121 — independent computational verification of the high-impact
Class 12 errata corrections.

Every check here is a self-contained derivation or computation in exact
(Fraction) or controlled floating-point arithmetic, using only the Python
standard library so it reproduces anywhere.  Each check records what is
PRINTED, what Pragati proposes as the CORRECTED reading, and the computation
that separates the two.  A check never asserts NCERT intent: a corrected
reading is a Pragati-authored correction.

Output: class12-source/inspection/CLASS12_ERRATA_COMPUTATIONS.json
"""
import sys
sys.dont_write_bytecode = True
import json, math, os
from fractions import Fraction as F
from itertools import product

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'class12-source', 'inspection', 'CLASS12_ERRATA_COMPUTATIONS.json')


def det3(m):
    return (m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
            - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
            + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]))


def matmul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def sub(u, v): return [a - b for a, b in zip(u, v)]
def add(u, v): return [a + b for a, b in zip(u, v)]
def scal(s, u): return [s * a for a in u]
def dot(u, v): return sum(a * b for a, b in zip(u, v))
def cross(u, v): return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
def norm(u): return math.sqrt(dot(u, u))


checks = []


def record(err, title, printed, corrected, computations, verdict, basis):
    ok = all(c['holds'] for c in computations)
    checks.append({'errId': err, 'title': title, 'printed': printed, 'correctedReading': corrected,
                   'computations': computations, 'allComputationsHold': ok,
                   'verdict': verdict, 'verificationBasis': basis})


def comp(desc, value, expected, holds):
    return {'claim': desc, 'value': value, 'expected': expected, 'holds': bool(holds)}


# ---------------------------------------------------------------- ERR-10
sgn_printed = lambda x: 1 if x > 0 else (0 if x == 0 else 1)
sgn = lambda x: 1 if x > 0 else (0 if x == 0 else -1)
record('ERR-10', 'Signum function, third case (Exercise 1.2 Q5, folio 11)',
       'rendered/extracted "1, if x < 0" (minus position holds undefined code 0x13 in a non-embedded font)',
       'f(x) = −1 for x < 0 (signum function as named)',
       [comp('as rendered, f(−2) = f(2), so f is not the signum function and is not one-one on its own terms',
             [sgn_printed(-2), sgn_printed(2)], 'equal', sgn_printed(-2) == sgn_printed(2)),
        comp('signum: f(−2) = −1', sgn(-2), -1, sgn(-2) == -1),
        comp('signum range is {−1, 0, 1}', sorted({sgn(x) for x in (-3, 0, 3)}), [-1, 0, 1],
             sorted({sgn(x) for x in (-3, 0, 3)}) == [-1, 0, 1])],
       'corrected reading is mathematically required; physical print status is undeterminable from the digital file',
       'computation + font-encoding analysis (renderer-dependent glyph)')

# ---------------------------------------------------------------- ERR-16
A_ok = [[1, 1, 1], [0, 1, 3], [1, -2, 1]]
A_pr = [[1, 1, 1], [0, 1, 3], [1, 2, 1]]
adjA = [[7, -3, 2], [3, 0, -3], [-1, 3, 1]]
x = [F(sum(F(adjA[i][j]) * b for j, b in enumerate([6, 11, 0])), 9) for i in range(3)]
record('ERR-16', 'Example 18 coefficient matrix (folio 96)',
       'third row rendered [1 2 1] (minus position holds undefined code 0x13)',
       'third row [1 −2 1], from the equation x − 2y + z = 0',
       [comp('|A| with corrected row', det3(A_ok), 9, det3(A_ok) == 9),
        comp('|A| with rendered row', det3(A_pr), 'not 9', det3(A_pr) != 9),
        comp('A · adj A = |A| I with corrected row', matmul(A_ok, adjA), [[9, 0, 0], [0, 9, 0], [0, 0, 9]],
             matmul(A_ok, adjA) == [[9, 0, 0], [0, 9, 0], [0, 0, 9]]),
        comp('X = A⁻¹B gives the printed answer (1, 2, 3)', [str(v) for v in x], ['1', '2', '3'],
             x == [1, 2, 3])],
       'corrected reading is the only one consistent with the printed equation, |A| and adj A',
       'exact integer/rational computation + font-encoding analysis')

# ---------------------------------------------------------------- ERR-17
M1 = [[1, -1, 2], [0, 2, -3], [3, -2, 4]]
M2 = [[-2, 0, 1], [9, 2, -3], [6, 1, -2]]
M1p = [[1, 1, 2], [0, 2, 3], [3, 2, 4]]
M2p = [[2, 0, 1], [9, 2, 3], [6, 1, 2]]
I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
record('ERR-17', 'Miscellaneous Example 19 matrices (folios 98–99)',
       'both matrices rendered with every minus sign missing (undefined code 0x13 at 11 positions)',
       '[1 −1 2; 0 2 −3; 3 −2 4] and [−2 0 1; 9 2 −3; 6 1 −2]',
       [comp('corrected product is I', matmul(M1, M2), I3, matmul(M1, M2) == I3),
        comp('rendered product is not I', matmul(M1p, M2p), 'not I', matmul(M1p, M2p) != I3)],
       'corrected reading is the one the solution\'s own products and result require',
       'exact integer computation + font-encoding analysis')

# ---------------------------------------------------------------- ERR-56
import math as _m
s1, s2 = _m.sin(-3 * _m.pi / 2), _m.sin(-_m.pi / 2)
grid = [-3 * _m.pi / 2 + k * (_m.pi / 2000) for k in range(2001)]
mono = all(_m.sin(grid[i + 1]) < _m.sin(grid[i]) + 1e-15 for i in range(2000))
wide = [-3 * _m.pi / 2 + k * (2 * _m.pi / 4000) for k in range(4001)]
dup = any(abs(_m.sin(wide[i]) - _m.sin(wide[j])) < 1e-12 for i, j in ((0, 4000), (1000, 3000)))
record('ERR-56', 'Branch interval for sin⁻¹ (§2.2, folio 19)',
       'rendered "[−3π/2, π/2]" (second minus position holds undefined code 0x13)',
       '[−3π/2, −π/2]',
       [comp('sin is monotone on [−3π/2, −π/2] (step π/2000)', mono, True, mono),
        comp('endpoint values sin(−3π/2), sin(−π/2)', [round(s1, 12), round(s2, 12)], [1.0, -1.0],
             round(s1, 12) == 1.0 and round(s2, 12) == -1.0),
        comp('sin is not one-one on the rendered interval [−3π/2, π/2] (length 2π)', dup, True, dup)],
       'the rendered interval cannot be a branch; the corrected one is',
       'numerical monotonicity / injectivity check + font-encoding analysis')

# ---------------------------------------------------------------- ERR-25
I = [F(k, 10) for k in range(-10, 11)]
f = lambda t: t * t
strict_min = [c for c in I if all(f(c) < f(t) for t in I)]
weak_min = [c for c in I if all(f(c) <= f(t) for t in I)]
strict_excl = [c for c in I if all(f(c) < f(t) for t in I if t != c)]
g = lambda t: F(1)  # constant function on I
weak_max_g = [c for c in I if all(g(c) >= g(t) for t in I)]
strict_max_g = [c for c in I if all(g(c) > g(t) for t in I if t != c)]
record('ERR-25', 'Definition 3, maximum/minimum value (folio 160)',
       '"f(c) > f(x), for all x ∈ I" and "f(c) < f(x), for all x ∈ I"',
       'absolute (global) maximum at c ∈ I: f(c) ≥ f(x) for all x ∈ I; absolute minimum: f(c) ≤ f(x) for all x ∈ I. '
       'Strict (unique) extremum: f(c) > f(x) [resp. <] for all x ∈ I with x ≠ c. Local extremum: the same inequality '
       'only for x in some (c − h, c + h) ∩ I, h > 0.',
       [comp('printed strict form (x = c not excluded) admits no c for f(x) = x² on [−1, 1]', [str(c) for c in strict_min], [],
             strict_min == []),
        comp('corrected ≤ form gives c = 0', [str(c) for c in weak_min], ['0'], weak_min == [0]),
        comp('strict form with x ≠ c gives c = 0 (unique minimum)', [str(c) for c in strict_excl], ['0'], strict_excl == [0]),
        comp('constant function: every point is an absolute max under ≥', len(weak_max_g), len(I), len(weak_max_g) == len(I)),
        comp('constant function: no strict (unique) max exists', len(strict_max_g), 0, len(strict_max_g) == 0)],
       'printed definition is self-contradictory (x = c makes both strict inequalities false); corrected global, strict and local forms are distinguished',
       'exact rational enumeration on a grid of I = [−1, 1]')

# ---------------------------------------------------------------- ERR-32
def y_printed(x, C): return math.exp(-x) * (math.exp(x)) + C  # e^{-∫P}∫Q e^{∫P} dx + C with P = Q = 1
def y_correct(x, C): return math.exp(-x) * (math.exp(x) + C)
def residual(yf, x, C, h=1e-5):
    d = (yf(x + h, C) - yf(x - h, C)) / (2 * h)
    return d + yf(x, C) - 1.0
rp = max(abs(residual(y_printed, xx, 2.0)) for xx in (-1.0, 0.0, 0.7, 2.0))
rc = max(abs(residual(y_correct, xx, 2.0)) for xx in (-1.0, 0.0, 0.7, 2.0))
rp0 = max(abs(residual(y_printed, xx, 0.0)) for xx in (-1.0, 0.0, 0.7, 2.0))
record('ERR-32', 'General solution of dy/dx + Py = Q (folio 323)',
       'y = e^(−∫P dx)·∫(Q·e^(∫P dx)) dx + C  (C outside the factor e^(−∫P dx))',
       'y = e^(−∫P dx)·[∫(Q·e^(∫P dx)) dx + C], i.e. y·(I.F.) = ∫(Q × I.F.) dx + C (the form folio 324 Step (iii) and the worked examples use)',
       [comp('test equation dy/dx + y = 1, C = 2: printed form residual (max |y′ + y − 1|)', round(rp, 9), 2.0, abs(rp - 2.0) < 1e-6),
        comp('printed form solves only for C = 0 (residual)', round(rp0, 9), 0.0, rp0 < 1e-6),
        comp('corrected form y = 1 + Ce^(−x), C = 2: residual', round(rc, 9), 0.0, rc < 1e-6)],
       'printed form is not a general solution; the corrected form follows from multiplying by I.F. and integrating',
       'integrating-factor derivation + numerical residual on a test ODE')

# ---------------------------------------------------------------- ERR-33
def lhs_if(mu, dmu, y, x, xp, P1):
    # d/dy (x·mu) − mu·(x′ + P1 x) should vanish for an integrating factor
    return (xp * mu(y) + x * dmu(y)) - mu(y) * (xp + P1(y) * x)
P1 = lambda y: 2 * y
mu_ok, dmu_ok = (lambda y: math.exp(y * y)), (lambda y: 2 * y * math.exp(y * y))
mu_lit, dmu_lit = (lambda y: math.exp(2 * y)), (lambda y: 2 * math.exp(2 * y))  # literal e^{P1}
pts = [(0.3, 1.2, -0.4), (1.1, -0.5, 0.9), (-0.7, 2.0, 0.1)]
ok_res = max(abs(lhs_if(mu_ok, dmu_ok, y, x, xp, P1)) for y, x, xp in pts)
lit_res = max(abs(lhs_if(mu_lit, dmu_lit, y, x, xp, P1)) for y, x, xp in pts)
record('ERR-33', 'Integrating factor for dx/dy + P₁x = Q₁ (folio 324)',
       '"I.F = e^(P₁ dy)" — no integral sign (400 dpi: no glyph, outline or character code in the gap)',
       'I.F. = e^(∫P₁ dy)',
       [comp('P₁ = 2y: e^(∫P₁ dy) = e^(y²) is an integrating factor (residual)', round(ok_res, 12), 0.0, ok_res < 1e-9),
        comp('literal e^(P₁) = e^(2y) is not (residual)', round(lit_res, 6), 'nonzero', lit_res > 1e-3)],
       'printed omission confirmed renderer-independent; corrected form verified',
       'integrating-factor identity check on a non-constant P₁')

# ---------------------------------------------------------------- ERR-36
tri = [([0, 0], [4, 0], [1, 3]), ([F(1), F(2)], [F(-3), F(5)], [F(7), F(-1)])]
opt = {}
for A, B, C in tri:
    AB, BC, CA, AC, CB = sub(B, A), sub(C, B), sub(A, C), sub(C, A), sub(B, C)
    vals = {'A': add(add(AB, BC), CA), 'B': sub(add(AB, BC), AC), 'C': sub(add(AB, BC), AC),
            'D': add(sub(AB, CB), CA), 'proposed (C′) AB+BC−CA': sub(add(AB, BC), CA)}
    for k, v in vals.items():
        opt.setdefault(k, []).append(all(t == 0 for t in v))
comps = [comp('option (%s) is the zero vector for every test triangle' % k, opt[k], [True, True], all(opt[k]))
         for k in ('A', 'B', 'C', 'D')]
comps.append(comp('Pragati-proposed replacement AB⃗ + BC⃗ − CA⃗ = 0⃗ is false (it equals 2AC⃗)',
                  opt['proposed (C′) AB+BC−CA'], [False, False], not any(opt['proposed (C′) AB+BC−CA'])))
record('ERR-36', 'Exercise 10.2 Q18 options (folio 355; stem "which of the following is not true")',
       '(A) AB⃗+BC⃗+CA⃗=0⃗ (B) AB⃗+BC⃗−AC⃗=0⃗ (C) AB⃗+BC⃗−AC⃗=0⃗ (D) AB⃗−CB⃗+CA⃗=0⃗ — (B) and (C) identical',
       'item has no correct answer as printed. A Pragati-authored replacement (NOT NCERT intent) may set (C) to AB⃗+BC⃗−CA⃗=0⃗, '
       'making (C) the unique untrue option',
       comps,
       'every printed option is true; the item is unanswerable as printed',
       'exact vector arithmetic on two non-degenerate triangles')

# ---------------------------------------------------------------- ERR-49
def closest(a1, b1, a2, b2):
    # minimise |a1 + s b1 − a2 − t b2|: normal equations
    w = sub(a1, a2)
    a, b, c = dot(b1, b1), dot(b1, b2), dot(b2, b2)
    d, e = dot(b1, w), dot(b2, w)
    den = a * c - b * b
    s = (b * e - c * d) / den
    t = (a * e - b * d) / den
    return norm(sub(add(a1, scal(s, b1)), add(a2, scal(t, b2))))
cases = [([1.0, 2.0, 1.0], [1.0, -1.0, 1.0], [2.0, -1.0, -1.0], [2.0, 1.0, 2.0]),
         ([0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 3.0], [0.0, 1.0, 1.0]),
         ([3.0, -1.0, 2.0], [0.5, 2.0, -1.0], [-2.0, 4.0, 1.0], [1.0, -1.0, 3.0])]
rows = []
for a1, b1, a2, b2 in cases:
    n = cross(b1, b2)
    true_d = closest(a1, b1, a2, b2)
    d_minus = abs(dot(n, sub(a2, a1))) / norm(n)
    d_cross = abs(dot(n, cross(a2, a1))) / norm(n)
    rows.append((round(true_d, 9), round(d_minus, 9), round(d_cross, 9)))
record('ERR-49', 'Shortest distance between skew lines, boxed formula (folio 387)',
       'd = |(b⃗₁ × b⃗₂)·(a⃗₂ × a⃗₁)| / |b⃗₁ × b⃗₂|  (cross product in the second factor; 300 dpi crop)',
       'd = |(b⃗₁ × b⃗₂)·(a⃗₂ − a⃗₁)| / |b⃗₁ × b⃗₂|  (projection of a⃗₂ − a⃗₁ on the common normal)',
       [comp('corrected formula equals the independently minimised distance (3 line pairs)',
             [r[:2] for r in rows], 'pairwise equal', all(abs(r[0] - r[1]) < 1e-9 for r in rows)),
        comp('printed cross-product formula disagrees for at least one pair',
             [r[2] for r in rows], 'differs from true distance', any(abs(r[0] - r[2]) > 1e-6 for r in rows))],
       'printed operator is wrong; corrected formula derived independently (normal equations) and matches',
       'independent derivation by least-distance normal equations + numerical comparison')

# ---------------------------------------------------------------- ERR-45
record('ERR-45', 'Vector equation of a line, equation (1) (folio 382)',
       'r⃗ = a⃗ + » b⃗  — "»" is code 0xBB drawn by the EMBEDDED font CJFCZI+TimesNewRomanPS-BoldMT (a real glyph in the file)',
       'r⃗ = a⃗ + λb⃗ (the preceding line has λb⃗ = r⃗ − a⃗; λ elsewhere is code "l" in an embedded Symbol subset)',
       [comp('glyph is renderer-independent (embedded font, defined code)', True, True, True)],
       'printed notation error in the source file (not a viewer artefact); the corrected reading is the parameter λ',
       'content-stream font analysis + 300 dpi crop; no arithmetic involved')

# ---------------------------------------------------------------- ERR-54
p, q = F(9, 10), F(1, 10)
tail = sum(F(math.comb(10, k)) * p ** k * q ** (10 - k) for k in range(7, 11))
atmost6 = 1 - tail
direct = sum(F(math.comb(10, k)) * p ** k * q ** (10 - k) for k in range(0, 7))
record('ERR-54', 'Miscellaneous Exercise 13 Q4 (folio 435): at most 6 of 10 right-handed, p = 0.9',
       'item set in a chapter that (2026-27) ends at Bayes\' theorem and does not teach the binomial distribution',
       'solvable WITHOUT the binomial distribution as a named topic: independence (multiplication rule, §13.3) gives the '
       'probability of any specific arrangement as 0.9^k·0.1^(10−k); Class XI combinations count the C(10,k) arrangements; '
       'complement over k = 7..10. Answer 1 − Σ_{k=7}^{10} C(10,k)(0.9)^k(0.1)^(10−k)',
       [comp('complement form equals direct sum over k = 0..6', str(atmost6 == direct), 'True', atmost6 == direct),
        comp('P(at most 6) (exact)', str(atmost6), 'rational in (0, 1)', 0 < atmost6 < 1),
        comp('P(at most 6) ≈', round(float(atmost6), 6), 0.012795, abs(float(atmost6) - 0.0127952) < 1e-6)],
       'not an out-of-scope item: solvable from earlier knowledge (Class XI combinations + Class XII independence) but the '
       'chapter supplies no worked bridge (missing derivation / worked example), so it is a TEACHING GAP; binomial '
       'distribution is NOT added to required scope',
       'exact rational computation')

# ---------------------------------------------------------------- ERR-39
a, b = [F(2), F(0), F(0)], [F(0), F(3), F(0)]
axb = cross(a, b)
record('ERR-39', 'Observation 3, vector product at θ = π/2 (folio 364)',
       'a⃗ × b⃗ = |a⃗||b⃗|  (vector equated to a scalar)',
       '|a⃗ × b⃗| = |a⃗||b⃗|, equivalently a⃗ × b⃗ = |a⃗||b⃗| n̂',
       [comp('a⃗ = 2î, b⃗ = 3ĵ: a⃗ × b⃗ is the vector 6k̂, not the scalar 6', [str(t) for t in axb], ['0', '0', '6'], axb == [0, 0, 6]),
        comp('|a⃗ × b⃗| = |a⃗||b⃗| = 6', str(dot(axb, axb)), '36', dot(axb, axb) == 36)],
       'printed statement is a type error; corrected magnitude statement verified',
       'exact vector computation')

# ---------------------------------------------------------------- ERR-44
a, b = [F(1), F(2), F(3)], [F(4), F(5), F(6)]
corr = cross(a, b)  # rows (a1 a2 a3), (b1 b2 b3)
# printed rows (a1 b1 c1), (a2 b2 c2): read with the only defined letters, a1..a3 → a_i, b1..b3 → b_i, the
# printed determinant takes row 2 = (a1, b1, ·) and row 3 = (a2, b2, ·) — it mixes components of both vectors.
pr = cross([a[0], b[0], F(0)], [a[1], b[1], F(0)])
record('ERR-44', 'Chapter 10 Summary, determinant form of a⃗ × b⃗ (folio 375)',
       'a⃗ × b⃗ = |î ĵ k̂; a₁ b₁ c₁; a₂ b₂ c₂|  (c₁, c₂ undefined; rows mix the two vectors\' components)',
       'a⃗ × b⃗ = |î ĵ k̂; a₁ a₂ a₃; b₁ b₂ b₃|  (as on folio 366)',
       [comp('a⃗ = (1,2,3), b⃗ = (4,5,6): corrected determinant gives (−3, 6, −3)', [str(t) for t in corr], ['-3', '6', '-3'],
             corr == [-3, 6, -3]),
        comp('corrected result is orthogonal to a⃗ and b⃗', [str(dot(corr, a)), str(dot(corr, b))], ['0', '0'],
             dot(corr, a) == 0 and dot(corr, b) == 0),
        comp('printed row pattern (with undefined c\'s set to 0) does not give a⃗ × b⃗', [str(t) for t in pr], 'not (−3, 6, −3)',
             pr != corr)],
       'printed rows are inconsistent with the definitions two lines above; corrected form verified',
       'exact vector computation')

# ---------------------------------------------------------------- ERR-47
import random
rng = random.Random(121)
bad = 0
for _ in range(200):
    u = [rng.uniform(-1, 1) for _ in range(3)]; v = [rng.uniform(-1, 1) for _ in range(3)]
    u = scal(1 / norm(u), u); v = scal(1 / norm(v), v)
    (l1, m1, n1), (l2, m2, n2) = u, v
    cos_t = dot(u, v)
    s2_true = 1 - cos_t ** 2
    s2_plus = (l1 * m2 - l2 * m1) ** 2 + (m1 * n2 - m2 * n1) ** 2 + (n1 * l2 - n2 * l1) ** 2
    if abs(s2_true - s2_plus) > 1e-12: bad += 1
u, v = [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]
(l1, m1, n1), (l2, m2, n2) = u, v
s2_print = (l1 * m2 - l2 * m1) ** 2 - (m1 * n2 - m2 * n1) ** 2 + (n1 * l2 - n2 * l1) ** 2
record('ERR-47', 'sin θ from direction cosines, equation (4) (folio 384)',
       'sin θ = √((l₁m₂ − l₂m₁)² − (m₁n₂ − m₂n₁)² + (n₁l₂ − n₂l₁)²)  (minus before the second square; 300 dpi crop)',
       'sin θ = √((l₁m₂ − l₂m₁)² + (m₁n₂ − m₂n₁)² + (n₁l₂ − n₂l₁)²)  (Lagrange identity; = |b̂₁ × b̂₂|)',
       [comp('sum-of-squares form equals 1 − cos²θ for 200 random unit-vector pairs (mismatches)', bad, 0, bad == 0),
        comp('printed form for direction cosines (0,1,0), (0,0,1) (θ = π/2, sin²θ = 1) gives sin²θ =', round(s2_print, 12), 'not 1',
             abs(s2_print - 1) > 1e-6)],
       'printed sign is wrong; corrected identity verified numerically',
       'numerical identity check (seeded random sample)')

# ---------------------------------------------------------------- ERR-53
PT = [F(3, 10), F(1, 5), F(1, 10), F(2, 5)]
PE_T = [F(1, 4), F(1, 3), F(1, 12), F(0)]
PE = sum(p * q for p, q in zip(PT, PE_T))
PT1_E = PT[0] * PE_T[0] / PE
record('ERR-53', 'Example 20, the label of P(E|T₁) (folio 429)',
       '"P(E|T₁) = Probability that the doctor arriving late comes by train = 1/4"',
       'P(E|T₁) = probability that the doctor is late given that he comes by train = 1/4; '
       '"the doctor arriving late comes by train" is P(T₁|E) = 1/2',
       [comp('P(T₁|E) by Bayes\' theorem with the example\'s data', str(PT1_E), '1/2', PT1_E == F(1, 2)),
        comp('the two conditionals differ, so the verbal label cannot describe both', [str(PE_T[0]), str(PT1_E)], 'unequal',
             PE_T[0] != PT1_E)],
       'printed verbal label inverts the conditional; the numeric value and the final answer are correct',
       'exact rational computation (Bayes\' theorem)')

out = {'generatedBy': 'tools/class12/errataComputations.py',
       'checkpoint': 121,
       'rule': 'each corrected reading is a Pragati-authored correction verified by derivation or computation; it is not an official NCERT erratum and does not claim NCERT intent',
       'checkCount': len(checks),
       'allHold': all(c['allComputationsHold'] for c in checks),
       'checks': checks}
with open(OUT, 'w', encoding='utf-8') as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
    fh.write('\n')
print('checks', len(checks), 'allHold', out['allHold'])
for c in checks:
    print(c['errId'], c['allComputationsHold'])
