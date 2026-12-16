# Checkpoint 134 report — Class 12 representative calculus pilot: CTY-01 to CTY-03 (v0.84.0-c12.26)

AI work only. No human review was initiated or recorded, and nothing was published or deployed. Three canonical units
were authored as drafts: C12-CTY-01, C12-CTY-02 and C12-CTY-03. No other unit was authored. Granularity question C12-Q4 stays OPEN.
`SECURITY_SCAN_NOT_EXECUTED`: no authorized security scan was performed. No HawkScan credentials were requested,
invented or exposed. Passing mathematical, browser or build tests is not application security verification.

## A. Complete base archive verification
The base was `pragati-c12_25-determinants-HARDENED.zip`, delivered as `.part0` and `.part1` with `.parts.sha256`.
- Both part checksums matched, and the two parts are distinct files.
- `cat part0 part1` reproduces SHA-256 `3c5155698a285917d47a7fecae36dd2ed11a5db2f5f66115be423906300427ea`
  (424,578,931 bytes). The ZIP integrity test passed, and the result is byte-identical to the packaged archive.
- The checkpoint 133 manifest verified: 4,318 files, aggregate `6159551b…`, nothing changed.
- `npm ci` exited 0 in the fresh extraction.

Our verification here is not the external auditor's. The external auditor has not yet independently inspected the
complete c12.25 package, because part1 was unavailable to them, and this report does not claim that they did.

## B. Exact owner authorization
The decision `OWNER_AUTHORIZED_CLASS_12_CALCULUS_PILOT` is recorded in three places:
- As policy C12-Q18 (`tools/class12/buildPolicyRegister.py`), with history 133 NOT_AUTHORIZED → 134 OWNER_DECISION_RECORDED.
- As a batch record in `tools/class12/sequencingException.py`, appended after the c132 record, with history
  133 NOT_AUTHORIZED → 134 AUTHORIZED.
- As `CLASS12_C134_AUTHORIZATION` in `src/curriculum/class12Pilot.ts`.

What it authorizes and excludes:
- **Units:** exactly C12-CTY-01, C12-CTY-02 and C12-CTY-03.
- **Modules:** `class12ContinuitySections.ts`, `calculusExpression.ts`, `continuity.ts` and `continuityFigures.ts`.
- **Not authorized:** CTY-04 to CTY-10, later chapters, a universal CAS, speculative differentiation or integration,
  publication and deployment.

Every earlier record is preserved. The package version is `0.84.0-c12.26-calculus-pilot`.

## C. Confirmed CTY-01 to CTY-03 objectives
The scope was confirmed against the records before any code was written; it is documented in
`docs/CALCULUS_PILOT_SCOPE.md` §1.

| Unit | Topic | Requirements | Restriction | Safeguards and representations |
|---|---|---|---|---|
| CTY-01 | Continuity at a point via one-sided limits | III.1#01.a–b | c must be in the domain | ERR-19 and ERR-20; required figures Fig 5.1 and Fig 5.2 |
| CTY-02 | Continuity on a domain, with the algebra and composition rules | III.1#01.c–e | f/g needs g ≠ 0 | — |
| CTY-03 | Differentiability, Theorem 3 and its false converse | III.1#02.a–b | end-point derivatives are one-sided | ERR-21 |

## D. Existing mathematical infrastructure audit
See `docs/CALCULUS_PILOT_SCOPE.md` §2.
- `exactRational.ts` and `exactProvenance.ts` were reused unchanged.
- The `RealFunctionContract` was adapted through a narrow interface. The float-sampled `real_function_graph` was left
  unchanged, and a new graph family was added beside it.
- The Class 11 `limits.ts` and `derivative.ts` decide limits from float offsets. They were not used as evidence and
  were not changed.
- `polynomial.ts` was not reused: it supports integer coefficients only.

## E. Shared expression architecture
The approach is `HYBRID_TYPED_EXPRESSION_CORE_AND_DOMAIN_SPECIFIC_SEMANTIC_MODELS`:
- `calculusExpression.ts` is the shared core: typed nodes, binding, validation, exact evaluation, composition and
  formatting.
- `continuity.ts` is the domain model: pieces, limits, continuity and one-sided derivatives.
- `continuityFigures.ts` builds the graph specification from the model.

This is not a CAS. Expressions are never simplified generally; the only rewrite is exact cancellation of (x − c)
inside a limit.

## F. Supported expression forms and variable binding
Supported nodes:
- rational constants;
- one bound variable;
- `+`, `−`, `×` and `÷`;
- negation;
- integer powers from 0 to 12;
- `|·|` and `[·]`.

Validation rejects, with typed `ExprError` codes:
- unknown operators and missing operands;
- cycles;
- unbound or malformed variables;
- invalid exponents;
- non-exact or approximate constants;
- anything beyond depth 24 or 200 nodes.

Composition substitutes the inner function into the outer one, and the variable is explicit throughout.

## G. Exact arithmetic and provenance boundaries
Every value goes through the shared exactRational:
- An out-of-range value becomes REPRESENTATION_LIMIT; it is never rounded.
- `[·]` uses BigInt floor.
- Floats occur only in `approximateExpr`, which is used for drawing samples. Test X2 proves that `continuity.ts`
  contains no `approximateExpr`, `Math.abs(` or `Math.floor(`.
- Approximate constants are refused through exactProvenance.

## H. Domain preservation
- f(x) = (x² − 1)/(x − 1): f(1) is UNDEFINED and the limit at 1 is 2.
- `cancelCommonFactor` returns the same function as a piecewise rule with a gap at 1. It never returns the bare
  x + 1 as the function, and the bare rule is labelled as a different function.
- The lesson states this, the graph draws an open circle, and test L2 checks it.
- Adversarial control 1 ("simplification loses the excluded point") is detected by O5.

## I. Piecewise-function semantics
- Conditions are explicit (`below`, `above`, `between`, `at`, `everywhere`).
- Overlaps are refused with PIECEWISE_OVERLAP, even where the rules agree.
- Gaps stay outside the domain and are never filled silently.
- Malformed or empty conditions and closed infinite ends are refused.

## J. Supported limit reasoning
One-sided limits are found by side resolution:
1. |e| becomes ±e from the exact local sign of e.
2. [e] becomes a constant from its limit and local sign.
3. The result is turned into a rational function P/Q, and (x − c) factors are cancelled exactly.

There is no general solver, no L'Hôpital's rule and no sampling. Outcomes:
- FINITE;
- ±∞, named as behaviour and never treated as a real limit;
- DOES_NOT_EXIST;
- NOT_DEFINED_NEAR;
- UNSUPPORTED (roots, transcendental functions, limits at ±∞, a greatest integer of an unbounded quantity);
- REPRESENTATION_LIMIT.

## K. One-sided limits and continuity classification
Possible verdicts:
- CONTINUOUS, with basis BOTH_SIDES, RIGHT_SIDE_AT_LEFT_END, LEFT_SIDE_AT_RIGHT_END or ISOLATED_POINT;
- NOT_IN_DOMAIN, which is never called a discontinuity;
- DISCONTINUOUS, because LIMIT_DOES_NOT_EXIST or LIMIT_DIFFERS_FROM_VALUE;
- UNSUPPORTED;
- REPRESENTATION_LIMIT.

Fixtures A–D give the expected results: A removable, B continuous with f(1) = 2, C discontinuous with f(1) = 3,
and D a jump at 0.

## L. Algebra of continuous functions
`algebraCertificate` is a sufficient condition only: a greatest-integer node breaks it.
- `continuityOnDomain` returns `true`, `false` or `null`, together with discontinuities, checked boundaries and
  uncertified pieces.
- [x] + (−[x]) is CONTINUOUS while it is not certified. Both parts are discontinuous at 1. This is taught in CTY-02
  and checked by test L4.

## M. Introductory differentiability
- One-sided derivatives are limits of (rule(x) − f(c))/(x − c), always built with the **actual** f(c).
- At end points, the right derivative is used at a and the left at b (ERR-21 corrected).
- Theorem 3 is asserted on every differentiable result.
- Fixture E: |x| at 0 gives −1 and 1, so it is not differentiable. Fixture F: x² at 2 gives 4.
- A jump whose two formulas both have slope 2 is NOT_DIFFERENTIABLE: its right quotient is unbounded.

## N. Independent mathematical oracle results
Recorded in `qa-results/c12_26-calculus/ORACLE_COVERAGE.json`. The generator used seed 20261211.

Generated families:
- 300 rational functions;
- 200 polynomials;
- 150 step functions;
- 120 piecewise-linear cases.

The oracles are independent of the production code. They use:
- known factorizations;
- the coefficient power rule;
- constructed steps;
- hand-derived fixtures.

Outcome counts:
- limits: 378 finite, 113 +∞, 109 −∞;
- step functions: 138 jumps, 3 limits that differ from the value, 9 continuous;
- piecewise-linear cases: 119 not differentiable, 1 differentiable.

These are bounded families, not a proof.

## O. Adversarial mathematical controls
All 10 were detected (`ADVERSARIAL_MATH_CONTROLS.json`). For each planted defect, the layer that caught it and the
tests that failed:

| Planted defect | Detected by | Tests |
|---|---|---|
| Simplification loses the excluded point | model validation | O5 |
| Zero denominator returns 0 | semantic evaluation | X1, O1 and others |
| Overlap accepted | semantic validation | V3 |
| Open end treated as closed | validation / model | O5 |
| Jump reported as continuous | model | O3, O4 |
| Isolated value ignored | model | O3, O4 |
| Finite sample taken as the limit | model | D1–D5 |
| Corner reported as differentiable | model | D1, D5, O4 |
| Matching formulas accepted at a discontinuity | Theorem 3 assertion and model | D2, D4, D5 |
| Unsupported reported as undefined | model | D3, O6 |

## P. Source safeguards
Each correction below is labelled `PRAGATI_PROPOSED correction, not an official NCERT erratum`, and test L5 checks
the labels.
- **ERR-19** (printed figure error, Fig 5.3): the figure is redrawn with the point (−1/3, −3) and signed negative
  ticks. The printed tick-sign question stays UNRESOLVED, and the redraw does not depend on it.
- **ERR-20** (printed figure error, Fig 5.5): the figure is redrawn with the value f(1) = 0 as a filled dot.
- **ERR-21** (printed mathematical error, folio 119): the left and right derivatives at the end points are taught
  correctly. The printed wording is not copied; test D3 checks for it.

## Q. CTY-01 instructional coverage
`ncert_lemh1_s5_2_continuity_point_lesson` contains:
- 8 explanation paragraphs, 4 worked examples, 3 guided and 3 independent checks, and 2 reasoning tasks;
- 5 model-drawn graphs and 6 misconceptions;
- objectives III.1#01.a and #01.b, both complete;
- its prerequisites: Class 11 intuitive limits, and limits of polynomial and rational functions.

## R. CTY-02 instructional coverage
`ncert_lemh1_s5_2_1_continuous_functions_lesson` contains:
- 8 explanation paragraphs, 5 worked examples, 3 guided and 4 independent checks, and 2 reasoning tasks;
- 2 graphs and 4 misconceptions;
- objectives III.1#01.c, #01.d and #01.e. The composite objective has its own check, cty02.i4. Its absence at first
  was caught by the ledger: the unit was not materially authored until the check was added.

Trigonometric continuity (§5.2.1 Examples 17–18) is stated, not computed. This is a documented deferral.

## S. CTY-03 instructional coverage
`ncert_lemh1_s5_3_differentiability_lesson` contains:
- 7 explanation paragraphs, 5 worked examples, 3 guided and 3 independent checks, and 2 reasoning tasks;
- 2 graphs and 4 misconceptions;
- objectives III.1#02.a and #02.b.

No technique of CTY-04 onwards is taught; test D5 checks this.

## T. Required representation mappings

| Requirement | Visual | Checked |
|---|---|---|
| Fig 5.1 | `cty01_fig_jump` | filled (0, 1), open (0, 2) |
| Fig 5.2 | `cty01_fig_isolated` | open (0, 1), filled (0, 2) |
| ERR-19 | `cty01_fig_recip` | the point (−1/3, −3), labelled; asymptote at 0; no point at x = 0 |
| ERR-20 | `cty01_fig_three_case` | filled (1, 0), open (1, 3), open (1, −1) |

All of these are checked by G1–G2 against the model and by the browser walker.
Optional figures: Fig 5.6 is `cty02_fig_gap` and Fig 5.8 is `cty02_fig_gif`.

## U. Semantic data, renderer and browser product presence
- The new family `continuity_graph` (`graph:continuity`) is registered in visualSpecification, representationContract
  and LearnSectionView.
- Graph semantics: a point is filled only where f(x) = y, and open only at a one-sided limit. Every discontinuity and
  every excluded point is a break, and no branch crosses one.
- The model consistency check `graphAgainstModel` and the structural validator together catch negative controls
  N1–N6 (`qa-results/c12_26-calculus/GRAPH_NEGATIVE_CONTROLS.json`).
- The browser walker gained continuity-graph checks: circle position, filled or open by computed style, no polyline
  segment across a declared break, signed ticks, and the brace.
- The all-family presence harness now lists `continuity_graph`. It also lists the Chapter 4 families, which had been
  missing (AF-D4).

Browser findings during this checkpoint (all corrected and re-walked):
- **BW-1:** at 320–390 px, graph labels rendered at 9.6–11.3 px, below the walker's 12 px floor. Labels are now sized
  from the viewBox and the SVG fits its card without a minimum width.
- **BW-2:** a point label collided with a y-axis tick in the reciprocal graph, and two more point-label/tick
  collisions appeared after the labels grew. Ticks now take the free side of their axis, avoid point labels, and are
  left out where a labelled point on that axis already states the value.
- **BW-3:** screenshot review found a branch hiding the negative ticks near the asymptote (an ERR-19 concern). Tick
  labels are now drawn last, with a white halo, on the side of the axis where nothing is drawn.
- **BW-4:** at narrow widths the |x| slope labels ran off the figure; a label lay across the line in the hole graph.
  The slope labels are shorter and placed below each ray, and the hole graph is unlabelled (its caption gives the point).
- **BW-5 (Firefox only):** the x-tick "−1", the y-tick "−1" and "O" collided below-left of the origin, and a top tick
  was clipped at 390 px. A corner rule now moves the y-tick, "O" is drawn only when its corner is free, and the top
  margin of the SVG is larger.

## V. Responsive graph evidence
All three Chapter 5 artifacts were walked at 320/390/768/1024/1440 with screenshots at every width: 15 runs,
0 problems (`CLASS12_PILOT_BROWSER_QA.c12_26_ch5.json`; screenshots `qa-results/c12_26-browser/shots-ch5-all-widths`, now in
evidence bundle 2). Before the final runs, the same three artifacts were probe-walked at every width in Chrome, Firefox and
WebKit: 0 problems in each engine.

I inspected screenshots by eye at 320 and 390 px (Chrome, Firefox and WebKit) and at 1440 px (Chrome):
- every filled and open point is drawn as the model decides;
- no branch is joined across a break;
- the reciprocal shows (−1/3, −3) with −1 to −4 signed and readable;
- the three-case rule shows the filled (1, 0);
- the |x| corner shows both slopes.

Some tick labels sit over a line behind a white halo. This is legible, and it is listed in AK.

## W. Structured AI instructional review
`class12-source/CLASS12_CALCULUS_AI_REVIEW.c12_26.json` records the review:
- Every criterion has evidence specific to each artifact, across 12 criteria × 3 artifacts.
- Every value was re-derived by hand and by the model.
- Findings: 1 MAJOR, 2 MINOR and 2 OBSERVATION. Four were corrected and one is a documented deferral.
  - **AIR26-CTY01-1 (MAJOR):** the three-check list contradicted the domain rule. Corrected.
  - **AIR26-CTY01-2 (MINOR):** ±∞ was phrased as if compared with a value that does not exist. Corrected.
  - **AIR26-CTY02-1 (MINOR):** the end-point domain wording was loose. Corrected.
  - **AIR26-CTY02-2 (OBSERVATION):** the trigonometric deferral. Documented.
  - **AIR26-CTY03-1 (OBSERVATION):** the substitution between h and x is now stated. Corrected.
- Test R1 checks that every correction is present and that every superseded wording is gone.

This is not human review.

## X. Artifact-granularity findings
- GD-C12-CTY0102: SEPARATE_ARTIFACTS.
- GD-C12-CTY03: ONE_UNIT_ONE_ARTIFACT. The boundary is recorded: the lesson stops before Table 5.3 is used as a
  technique.

Granularity question C12-Q4 stays OPEN.

## Y. Architecture findings and unsupported cases
`docs/CALCULUS_ARCHITECTURE_FINDINGS.md` (with JSON) records:
- AF-01 to AF-05: what the pilot established;
- what CTY-04 to CTY-10 would need: trigonometric and inverse-trigonometric nodes, a symbolic derivative operator,
  a second variable, exponentials and logarithms with a symbolic constant layer, and parametric pairs;
- debts AF-D1 to AF-D5.

**None of this is implemented.** Unsupported cases are reported as UNSUPPORTED, never as undefined.

## Z. Actual authored coverage and remaining queue
- 86 canonical units: 29 authored drafts and 57 NOT_STARTED.
- Chapter 5 at 3 of 10.
- 32 distinct artifacts.
- Obligation II.2#05 is satisfied in draft; 3 obligations remain OPEN, and C12-Q4 remains OPEN.
- 0 artifacts reviewed, adjudicated or published.

## AA. Prior-grade protection
- The 29 artifacts of c12.25 keep their content digests. Test P1 pins them from a fresh extraction of the c12.25
  archive in `qa-results/c12_26-calculus/LESSON_FINGERPRINTS_c12_25.json`.
- The only additions are the three CTY artifacts, after Chapter 4.
- Class 11 is unchanged: 93 units, 90 artifacts, 93 of 93 covered, an empty queue, 0 everywhere, 25 packets, and
  the gate at AWAITING_HUMAN_REVIEW. The existing C11 immutability tests pass.

## AB. Human-review and publication lifecycle
- All 32 Class 12 artifacts are `authored_draft`.
- There are no HUMAN_REVIEWED, ADJUDICATED or PUBLISHED transitions.
- Nothing was deployed.

## AC. Public-build verification
Default and explicit public builds (index `f46adc512e47`):
- 0 of 291 draft sections found, 0 problems;
- the Class 12 public-safe check reported 0 problems;
- the adversarial environment cases 1, 2, 3, 3b and 4–8 passed (9/9).

The preview positive control (index `b75e081b0d41`) found 291 of 291. The denominator is derived by the scanner (288 + 3).
The c12.25 no-break-space marker normalisation is kept, and the raw-value guard runs inside the build scan.

`PUBLIC_BUNDLE_CALCULUS_SCAN.json` (tool `tools/class12/publicBundleCalculusScan.py`) found none of the following in the
public bundle:
- CTY artifact ids or visual ids;
- lesson prose;
- model records or error codes (PIECEWISE_OVERLAP, NOT_IN_DOMAIN, NOT_DEFINED_NEAR, DIFFERENTIABLE_ONE_SIDED,
  REPRESENTATION_LIMIT, expression_function, piecewise_function).

Only the renderer family name `continuity_graph` appears, in code, as every family name does. Test L3 checks that no
expression nodes, Rationals, BigInt values, variable identifiers, domain records or internal error codes reach the
learner text.

A string scan is leak evidence for these payloads, not application security verification
(`SECURITY_SCAN_NOT_EXECUTED`). Nothing was deployed.

## AD. Non-mutating verification
- The manifest was verified before and after every full suite run.
- Emission into tracked evidence happens only through `regenerate.sh` (PRAGATI_EMIT_C12=1). Ordinary runs compare
  against the tracked files and do not write them.
- Browser runs write only their own outputs under `c12_26` names.
- Lifecycle-aware test updates carry comments: C1218 A2/K1, C1219 A2/L1, C1221 L5, C1222 S5/C5, C1223 L6, C1224 O2,
  C1216 test 10 (MODEL_MODULES) and the ledger helper.

## AE. QA results
**Browser.** One served preview build (index `b75e081b0d41`), 32 artifacts × 5 widths, with the denominator taken
from the registry ledger:

| Engine | Runs | Problems |
|---|---|---|
| headless Chrome (Puppeteer) | 160 | 0 |
| Playwright Firefox | 160 | 0 |
| Playwright WebKit | 160 | 0 |

That is 480 runs in all, plus 15 Chapter 5 runs at every width.
- **Glyph control:** every glyph in use is drawn, including the new ↦, ⇒ and ÷. The three positive controls were
  reported missing, as intended.
- **All-family presence:** 0 families with no figure. `continuity_graph` had 10 roots, all present and described.

The walks were interrupted twice when the cloud environment restarted. Each interrupted engine was rerun from the
start against the same build; no partial run was counted.

**Stage gates:**
- Stage A: 193 files / 3,925 tests.
- Stage B: 194 / 3,939.
- Stage C: 194 / 3,944, then 3,947.

**Final gate**, run after the evidence move: regenerate, docs, manifest stage and verify, `tsc`, full suite, manifest verify.
- Typecheck clean.
- 194 test files discovered and each executed once: 3,948 tests, 0 failures, 0 skipped, suite exit 0.
- The manifest verified before and after the suite, with nothing changed or added: 1,845 files, since the PNG evidence
  now lives in the bundles.

## AF. Stage archive filenames and SHA-256 values
- **Stage A:** `pragati-c12_26-calculus-infrastructure-FIRST-GREEN.zip`,
  `cd58c55b20b9fa51034436add6169255d4404ecef14e7ce1d672cc89f1bc58f0`, 424,791,967 bytes.
- **Stage B WIP:** `pragati-c12_26-calculus-pilot-STAGE-B-WIP.zip`,
  `43ba35abb151227407670dc5e8f6cc8719ca3c9bfc7f2a4e292d03fccacb4963`, 424,820,240 bytes.

Both were packaged before the evidence split, so they exceed the delivery limit. They are kept in the outputs folder
with `.sha256` sidecars as internal checkpoints and were not delivered.

## AG. Final application archive size and SHA-256
`pragati-c12_26-calculus-pilot-FIRST-GREEN.zip` (single `pragati/` root; node_modules, dist*, `__pycache__` and
`*.build-evidence.json` excluded; no PNG). An archive cannot contain its own hash, so the size and SHA-256 are recorded
outside it:
- in the `.sha256` sidecar;
- in `pragati-c12_26-calculus-pilot-DELIVERY.json`;
- in the delivery message.

The application tree inside is described completely by `CHECKPOINT_134_MANIFEST.json` (per-file SHA-256 and aggregate).

## AH. Linked evidence archive size and SHA-256
The screenshots move to two independently verified bundles, because one evidence archive would be about 380 MB:
- `pragati-c12_26-calculus-pilot-EVIDENCE-1.zip`: 1,224 PNG files from before c12.23.
- `pragati-c12_26-calculus-pilot-EVIDENCE-2.zip`: 1,722 PNG files from c12.23 onwards, including the 414 of this
  checkpoint.

Each has its own `.sha256` sidecar, and each is well below 400 MiB. They are linked to Package A by
`qa-results/c12_26-evidence/EVIDENCE_INDEX.json`. For each of the 2,946 files, the index records:
- the path;
- the SHA-256;
- the size;
- the bundle.

For each of the 414 c12.26 screenshots, it also records the engine, viewport, artifact, stage, served build index and
walk result. The sizes and SHA-256 values are in the sidecars and the delivery record.

## AI. Historical evidence-retention verification
`tools/class12/evidencePackage134.py` performs the move. Before moving anything, I inspected the consumers:
- No test, build, generator or tool reads a PNG.
- The walkers and screenshot tools only write them.
- Test files and AI-review helpers mention screenshots in prose findings only.

PNG files under the listed evidence roots were moved byte for byte; nothing else was excluded and nothing was deleted.
A pointer file, `EVIDENCE_LOCATION.json`, was left in each emptied directory, so no historical reference becomes an
unexplained broken path. Historical manifests were not rewritten.

`--check-history` compared every moved file with every historical manifest that lists it. All matched:

| Manifest | Moved files listed | SHA-256 matches |
|---|---|---|
| Checkpoint 127 | 720 | 720 |
| Checkpoint 128 | 848 | 848 |
| Checkpoint 129 | 1,006 | 1,006 |
| Checkpoint 130 | 1,224 | 1,224 |
| Checkpoint 131 | 1,576 | 1,576 |
| Checkpoint 132 | 2,004 | 2,004 |
| Checkpoint 133 | 2,532 | 2,532 |

`--verify-retrieval` found all 2,946 indexed files in the bundles with matching SHA-256 and none left in the
application tree. Test E1 checks the index and the pointers.

Earlier archives in the outputs folder were not modified; their SHA-256 values were re-checked at packaging.
Every historical screenshot remains recoverable from its original checkpoint archive and from the evidence bundles.

## AJ. Fresh extraction and reproducibility
After packaging, both packages were verified from fresh extractions, with `/tmp/fresh134.sh` recorded in the delivery
record. Package A was checked on its own:
- ZIP integrity and SHA-256;
- manifest verification immediately after extraction;
- `npm ci`;
- `regenerate.sh` and the docs, followed by a manifest check that showed no change;
- `tsc`;
- the full suite;
- a public build;
- manifest verification after the suite and the build;
- no PNG present.

Both evidence bundles were checked for ZIP integrity and SHA-256, and evidence retrieval from them succeeded. The
results are in the delivery record and the delivery message, not inside the archive they describe.

## AK. Remaining limitations
- The pilot's expression and reasoning architecture is limited: there are no roots, trigonometric, exponential or
  logarithmic functions, and no limits at ±∞.
- General symbolic mathematics is unsupported.
- Arithmetic consolidation is incomplete. Two exact-rational implementations remain, and the Class 11 float-based
  limit models are unmigrated.
- The trigonometric continuity results are stated, not computed.
- Graph labels are placed by a simple free-side rule, and a few tick labels sit over a line behind a white halo.
- Browser testing used headless engines only: no Safari, real-device or screen-reader testing.
- Review was AI review only.

## AL. Recommended pilot-hardening checkpoint
A focused calculus pilot-hardening checkpoint should:
- challenge the expression validator and limit engine with wider adversarial generation;
- decide whether to add a trigonometric node for the §5.2.1 examples;
- re-inspect graph label placement at every width;
- independently re-review the three lessons;
- re-verify the two-package evidence approach end to end.

Do not begin CTY-04.

## AM. Exact authorization required for further Chapter 5 authoring
Each further step needs its own owner decision:
- An owner record naming the units, for example `OWNER_AUTHORIZED_CLASS_12_CALCULUS_HARDENING` for hardening.
- A separate record for C12-CTY-04 to C12-CTY-10, stating the architecture it permits: trigonometric and
  inverse-trigonometric nodes, a symbolic derivative operator, exponentials and logarithms.

The current record authorizes none of these.

## AN. Verdict
`CLASS_12_CALCULUS_PILOT_FIRST_GREEN`, with these qualifiers:
- three-unit representative calculus pilot only (C12-CTY-01, -02 and -03);
- 29 authored draft canonical units overall;
- Chapter 5 coverage: 3/10;
- limited expression and reasoning architecture;
- general symbolic mathematics remains unsupported;
- broader arithmetic consolidation remains incomplete;
- AI instructional review only;
- no human review;
- no publication;
- no deployment;
- the remaining 57 units are not authorized;
- `SECURITY_SCAN_NOT_EXECUTED`.

Stopped after first-green packaging. A focused calculus pilot-hardening checkpoint is recommended. CTY-04 to CTY-10 were
not begun.
