/**
 * v0.84.0-c12.20 checkpoint 128: STRUCTURED AI INSTRUCTIONAL REVIEW OF THE CHAPTER 2 DRAFTS
 * (C12-ITF-01, C12-ITF-02 and C12-ITF-03).
 *
 * THIS IS AN AI REVIEW (Claude, automated), NOT A HUMAN REVIEW. It sets no lifecycle state: every
 * artifact stays authored_draft, with zero sent, reviewed, adjudicated or published.
 *
 * Method, as in c12.17 and c12.18: each artifact was dumped in full from the registry and read
 * field by field. Each mapped objective was judged against the six objective criteria, and the
 * artifact as a whole against the other six. Every defect was corrected in this checkpoint, with
 * the test that pins the correction named, or left OPEN with a reason. Evidence pointers and
 * quotations are verified by the C1220 lesson tests, so the review cannot drift from the content.
 * Source alignment is judged against class12-source/inspection/readings/ch02.json; no new sources
 * were acquired.
 */
import type { ArtifactReview, Evidence, Judgement } from './class12PilotAiReview';

const M = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS', evidence, note });
const MC = (evidence: Evidence, note: string): Judgement => ({ status: 'MEETS_AFTER_CORRECTION', evidence, note });

export const AI_REVIEW_C1220: ArtifactReview[] = [
  {
    contentArtifactId: 'ncert_lemh1_s2_2_inverse_domains_lesson', units: ['C12-ITF-01'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Explain why a trigonometric function must be restricted to a branch before it has an inverse', criteria: {
        sourceAlignment: M({ explanation: [0, 1, 2] }, '§2.1 recall (inverse needs a bijection) and §2.2 restrictions and branches (readings p1–p2). The §2.1 preview is not used (ERR-03).'),
        mathematicalCorrectness: MC({ explanation: [2], workedExamples: ['itf01.we4'], quote: ['sin(−π) = sin 0 = sin π = 0', 'sin rises and then falls on it'] }, 'Every branch claim is decided by sineIsOneOneOn and sineIsOntoMinusOneToOneOn, exactly. The first draft called [0, π] "too long". It has length π, so the reason was wrong; it fails because sin rises and then falls on it.'),
        conceptualExplanation: M({ explanation: [0, 2], checks: ['itf01.td2'], quote: ['A rule that returned all of them would not be a function'] }, 'Links to REL-06 (invertible exactly when bijective) and says why "all angles with sine 1/2" cannot be a function.'),
        workedExamples: MC({ workedExamples: ['itf01.we1', 'itf01.we4'] }, 'A non-principal branch checked for one-one and onto. The first draft of we4 contained a self-questioning step ("increases ... ? No:"), rewritten as a direct statement. It also used the interval the source file renders by mistake (ERR-56) as a non-example; replaced by [−π, π] so the rendering is never reproduced.'),
        studentCheckQuality: M({ checks: ['itf01.i4'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['itf01.i4'], quote: ['sin(π/6) = sin(5π/6) = 1/2'] }, ''),
      } },
      { objective: 'Define each inverse trigonometric function as the inverse of a restricted trigonometric function, in NCERT notation', criteria: {
        sourceAlignment: M({ explanation: [1, 3, 4, 5] }, '§2.2 restrictions of all six functions (readings p2–p8).'),
        mathematicalCorrectness: M({ explanation: [3, 4, 5], visuals: ['itf01_branch_table'] }, 'Every domain and range is interpolated from BRANCH_TABLE; the oracle test (X1) pins the six rows.'),
        conceptualExplanation: M({ explanation: [4], workedExamples: ['itf01.we3'], quote: ['The endpoints are left out because tan and cot have no value there'] }, 'Open versus closed endpoints are explained from where each function is defined.'),
        workedExamples: M({ workedExamples: ['itf01.we3'] }, ''),
        studentCheckQuality: M({ checks: ['itf01.g1'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['itf01.g1'] }, ''),
      } },
      { objective: 'State the domain and principal value branch of each of the six functions, with correct endpoints and the disconnected domains', criteria: {
        sourceAlignment: M({ explanation: [5, 7], visuals: ['itf01_branch_table'] }, 'The table on folio 25 (L-2.TABLE) and the secant/cosecant domains; ERR-11 applied: an interval removed, not two points.'),
        mathematicalCorrectness: M({ explanation: [5], quote: ['This removes the open interval (−1, 1), not just the two points −1 and 1'] }, 'The domain R − (−1, 1) keeps ±1; the excluded range points 0 and π/2 are explained by where cosec and sec are undefined.'),
        conceptualExplanation: M({ explanation: [7], quote: ['The domain of an inverse trigonometric function contains numbers'] }, 'Domain (numbers) and range (angles) kept apart.'),
        workedExamples: M({ workedExamples: ['itf01.we2'] }, 'Interior, boundary and removed inputs to sec⁻¹.'),
        studentCheckQuality: M({ checks: ['itf01.g2', 'itf01.g3', 'itf01.i1', 'itf01.i2', 'itf01.i5'] }, 'Excluded points, endpoints and brackets are each asked.'),
        answerFeedbackCorrectness: M({ checks: ['itf01.g3', 'itf01.i2'] }, 'Values read from the evaluator: cot⁻¹ 0 = π/2, sec⁻¹ 1 = 0.'),
      } },
      { objective: 'Distinguish sin⁻¹ x from (sin x)⁻¹ = 1/sin x, and an inverse from a reciprocal', criteria: {
        sourceAlignment: M({ explanation: [6] }, 'The Note on folio 26 (readings p9).'),
        mathematicalCorrectness: M({ explanation: [6], quote: ['(sin x)⁻¹ means 1/sin x, which is cosec x'] }, ''),
        conceptualExplanation: M({ explanation: [6] }, 'The −1 names a function, not a power.'),
        workedExamples: MC({ workedExamples: ['itf01.we5'] }, 'The objective had no worked example in the first draft (found by the coverage ledger: the unit was not materially authored). Added we5, which computes both and compares an angle with a number.'),
        studentCheckQuality: M({ checks: ['itf01.i3'] }, ''),
        answerFeedbackCorrectness: MC({ checks: ['itf01.i3'], quote: ['while 1/sin(π/6) = 2, a number'] }, 'The first draft compared sin⁻¹(1/2) with "the reciprocal of the sine of 1/2 radian", which mixed the argument with an angle and confused the point. It now compares with 1/sin(π/6) = 2.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Invertible functions (REL-06) is the listed prerequisite; Class 11 trigonometric graphs and interval notation are in the readiness check.'),
      misconceptionHandling: M({}, 'Five misconceptions: inverse as reciprocal, unrestricted domain, the two-point secant domain, a closed tan⁻¹ range, domain and range swapped.'),
      requiredRepresentations: M({ visuals: ['itf01_branch_table'] }, 'L-2.TABLE as an HTML table, every cell from BRANCH_TABLE; validator refuses a tampered row (X1).'),
      summary: M({}, 'All six principal branches stated; inverse versus reciprocal.'),
      accessibility: M({ visuals: ['itf01_branch_table'] }, 'Real table with column and row headers; aria-label lists every row; no colour words; Unicode superscripts and true minus signs.'),
      duplication: M({}, 'Principal values of expressions are left to ITF-02, and graphs to ITF-03; the table is the only shared representation and is drawn from one source.'),
    },
    findings: [
      { id: 'AIR20-ITF01-1', severity: 'MINOR', criterion: 'mathematicalCorrectness', found: 'Explanation 2 said "An interval that is too long does not work", then gave [0, π] as an example. [0, π] has length π, so length is not why it fails.', correction: { status: 'CORRECTED', change: 'States both conditions (not too long, and sin must keep rising or keep falling) and says [0, π] fails because sin rises and then falls on it.', pinnedBy: 'v0840C1220InverseTrigLessons R5' } },
      { id: 'AIR20-ITF01-2', severity: 'MINOR', criterion: 'answerFeedbackCorrectness', found: 'Check i3 feedback compared sin⁻¹(1/2) with "the reciprocal of the sine of 1/2 radian", using the argument 1/2 as an angle.', correction: { status: 'CORRECTED', change: 'Compares sin⁻¹(1/2) = π/6, an angle, with 1/sin(π/6) = 2, a number.', pinnedBy: 'v0840C1220InverseTrigLessons R5' } },
      { id: 'AIR20-ITF01-3', severity: 'MINOR', criterion: 'workedExamples', found: 'Worked example we4 contained a self-questioning step ("sin increases from sin(−3π/2) = 1? No: it decreases") and used the ERR-56 rendered interval as its non-example.', correction: { status: 'CORRECTED', change: 'Direct statement of the decreasing values; the non-example is [−π, π], and the student text never contains the rendered interval.', pinnedBy: 'v0840C1220InverseTrigLessons X2' } },
      { id: 'AIR20-ITF01-4', severity: 'MINOR', criterion: 'workedExamples', found: 'The inverse-versus-reciprocal objective (I.2#01.c) had no worked example, so the coverage ledger did not count the unit as materially authored.', correction: { status: 'CORRECTED', change: 'Added itf01.we5 and mapped it to the objective.', pinnedBy: 'v0840C1220InverseTrigLessons R1' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s2_2_principal_values_lesson', units: ['C12-ITF-02'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Define the principal value of an inverse trigonometric function as the value in its principal value branch', criteria: {
        sourceAlignment: M({ explanation: [0] }, '§2.2 principal value branch and the Note on principal values (readings p2, p9).'),
        mathematicalCorrectness: M({ explanation: [0, 4], quote: ['sin⁻¹(1/3) is defined'] }, '"Not defined" and "not a special angle" are kept apart, as the evaluator keeps outside_domain and unsupported apart.'),
        conceptualExplanation: M({ explanation: [0], quote: ['find the ONE angle in the principal branch with the given value'] }, ''),
        workedExamples: M({ workedExamples: ['itf02.we1'] }, ''),
        studentCheckQuality: M({ checks: ['itf02.g1', 'itf02.i6'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['itf02.i6'] }, ''),
      } },
      { objective: 'Find principal values at special arguments, including negative arguments and the reciprocal functions', criteria: {
        sourceAlignment: M({ explanation: [1, 2, 3], workedExamples: ['itf02.we3'] }, 'Examples 1–2 (readings p9) and Exercise 2.1 types; cot⁻¹(−1/√3) is computed independently.'),
        mathematicalCorrectness: MC({ explanation: [2], quote: ['a negative argument gives an angle greater than π/2 and at most π'] }, 'Every value is interpolated from principalValue and checked against a hand-derived oracle (Y1). The first draft said a negative argument always gives a second-quadrant angle, which is false for cos⁻¹(−1) = π and sec⁻¹(−1) = π (on the axis).'),
        conceptualExplanation: MC({ explanation: [1, 2] }, 'Reference angle, then the branch picks the quadrant. The vocabulary called the reference angle "acute", which fails for arguments 0 and ±1; now "between 0 and π/2".'),
        workedExamples: M({ workedExamples: ['itf02.we2', 'itf02.we3'] }, ''),
        studentCheckQuality: M({ checks: ['itf02.g2', 'itf02.i1', 'itf02.i2', 'itf02.i3', 'itf02.i4'] }, 'Includes an endpoint (cos⁻¹(−1)), both reciprocal inverses and a three-term sum.'),
        answerFeedbackCorrectness: M({ checks: ['itf02.i4'], quote: ['their sum is 3π/4'] }, 'π/4 + 2π/3 − π/6 = 9π/12, added exactly.'),
      } },
      { objective: 'Use f(f⁻¹(x)) = x only for x in the domain, and f⁻¹(f(θ)) = θ only for θ in the branch; simplify expressions such as sin⁻¹(sin 3π/5)', criteria: {
        sourceAlignment: M({ explanation: [5, 6], workedExamples: ['itf02.we4'] }, '§2.3 fragment F1 (folio 27) and Miscellaneous Example 6 (folio 30); §2.3 F2 properties are not taught.'),
        mathematicalCorrectness: M({ explanation: [5, 6, 7], quote: ['only when θ lies in [−π/2, π/2]', 'sin⁻¹(sin 3π/5) = 2π/5'] }, 'Values come from the exact periodic reduction inverseOfForward, which agrees with a numeric oracle on 3,000 generated angles for each of the six functions (V5).'),
        conceptualExplanation: M({ explanation: [5], quote: ['The output of sin⁻¹ always lies in the branch'] }, 'Says why cancellation fails outside the branch, not just that it does.'),
        workedExamples: M({ workedExamples: ['itf02.we4', 'itf02.we5'] }, ''),
        studentCheckQuality: M({ checks: ['itf02.g3', 'itf02.i5', 'itf02.i7', 'itf02.i8'] }, 'A negative angle beyond a full turn, an argument that is not a special angle, and an asymptotic point.'),
        answerFeedbackCorrectness: M({ checks: ['itf02.i8'] }, ''),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Requires ITF-01 (branches); special-angle values and quadrant signs are in the readiness check.'),
      misconceptionHandling: M({}, 'Four misconceptions: angles outside the branch, unconditional cancellation, cot⁻¹ x as tan⁻¹(1/x), and "undefined" for a value that exists.'),
      requiredRepresentations: M({ visuals: ['itf02_branch_table'] }, 'The table is recalled so that each answer can be checked against its branch.'),
      summary: MC({}, 'Same correction as objective 2: "greater than π/2 and at most π".'),
      accessibility: M({ visuals: ['itf02_branch_table'] }, 'As ITF-01.'),
      duplication: M({}, 'Domains are not re-taught: the lesson lists ITF-01 as its prerequisite and only recalls the table.'),
    },
    findings: [
      { id: 'AIR20-ITF02-1', severity: 'MINOR', criterion: 'mathematicalCorrectness', found: 'Explanation 2 and the summary said a negative argument to cos⁻¹, cot⁻¹ or sec⁻¹ gives an angle "in the second quadrant", but cos⁻¹(−1) = π and sec⁻¹(−1) = π lie on an axis.', correction: { status: 'CORRECTED', change: '"an angle greater than π/2 and at most π", in the explanation and the summary.', pinnedBy: 'v0840C1220InverseTrigLessons R5' } },
      { id: 'AIR20-ITF02-2', severity: 'MINOR', criterion: 'conceptualExplanation', found: 'The vocabulary defined the reference angle as "the acute angle", which has no meaning for the arguments 0 and ±1 (reference angles 0 and π/2).', correction: { status: 'CORRECTED', change: '"The angle between 0 and π/2 whose trigonometric value has the same size".', pinnedBy: 'v0840C1220InverseTrigLessons R5' } },
    ],
  },
  {
    contentArtifactId: 'ncert_lemh1_s2_2_inverse_graphs_lesson', units: ['C12-ITF-03'],
    statusBefore: 'AI_REVIEW_MINOR_EDITS_REQUIRED', statusAfter: 'AI_REVIEW_ACCEPTABLE',
    objectives: [
      { objective: 'Sketch the graph of an inverse trigonometric function as the reflection in y = x of the restricted trigonometric graph, drawing only the principal branch', criteria: {
        sourceAlignment: M({ explanation: [0, 1], visuals: ['itf03_fig_sin'] }, 'Remarks (i)–(ii) on folio 20 and Fig 2.1 (readings p3): the inverse graph by interchanging the axes, the reflection in y = x.'),
        mathematicalCorrectness: M({ explanation: [0], visuals: ['itf03_fig_sin', 'itf03_fig_tan'], quote: ['On axes with the SAME scale, swapping coordinates is the reflection in the line y = x'] }, 'The inverse is sampled independently and every point (x, y) is checked to satisfy f(y) = x with y in the branch (validateInverseTrigGraph); equal scaling is in the data (one window for both axes).'),
        conceptualExplanation: M({ explanation: [1], quote: ['That curve is not the graph of a function'] }, 'Says why only the restricted piece is reflected, with the points that would collide.'),
        workedExamples: M({ workedExamples: ['itf03.we1', 'itf03.we3'] }, 'One point that is reflected and one that is not.'),
        studentCheckQuality: M({ checks: ['itf03.g1', 'itf03.i4', 'itf03.i5'] }, ''),
        answerFeedbackCorrectness: M({ checks: ['itf03.g1'] }, 'tan⁻¹ 1 = π/4 read from the evaluator.'),
      } },
      { objective: 'Read the domain, range, endpoints and asymptotes of each inverse trigonometric function from its graph', criteria: {
        sourceAlignment: M({ explanation: [2, 3, 4], visuals: ['itf03_fig_cos', 'itf03_fig_cosec', 'itf03_fig_sec', 'itf03_fig_tan', 'itf03_fig_cot'] }, 'Fig 2.2–2.6 (readings p4–p8), with the inventoried ticks and asymptote positions.'),
        mathematicalCorrectness: MC({ explanation: [4], quote: ['The right piece starts at the filled dot (1, 0) and rises towards the asymptote y = π/2'] }, 'Endpoints and asymptotes are computed from the branch table and validated. The first draft said the sec⁻¹ graph approaches y = π/2 "from below and from above" without saying which piece does which.'),
        conceptualExplanation: MC({ explanation: [3, 5] }, 'Vertical asymptotes of the restricted function become horizontal asymptotes of the inverse. The vocabulary defined an asymptote as a line a graph never reaches, which is false in general; it is now qualified to the graphs of this lesson.'),
        workedExamples: M({ workedExamples: ['itf03.we2', 'itf03.we4'] }, ''),
        studentCheckQuality: M({ checks: ['itf03.g2', 'itf03.g3', 'itf03.i1', 'itf03.i2', 'itf03.i3'] }, 'An asymptote, an intercept, a point not on the graph, a gap in the domain, and a closed endpoint.'),
        answerFeedbackCorrectness: M({ checks: ['itf03.i3'] }, 'cosec⁻¹(−1) = −π/2 read from the evaluator.'),
      } },
    ],
    artifactCriteria: {
      prerequisiteActivation: M({}, 'Requires ITF-01 (branches); the Class 11 graphs and their asymptotes are in the readiness check.'),
      misconceptionHandling: M({}, 'Four misconceptions: reflecting the whole graph, the asymptote as part of the graph, joining the sec⁻¹ pieces, unequal scales.'),
      requiredRepresentations: M({ visuals: ['itf03_fig_sin', 'itf03_fig_cos', 'itf03_fig_cosec', 'itf03_fig_sec', 'itf03_fig_tan', 'itf03_fig_cot'] }, 'Fig 2.1–2.6 as verified equivalents; each validates (no undefined points, no piece across a gap, asymptotes separate, reflection checked).'),
      summary: M({}, ''),
      accessibility: M({ visuals: ['itf03_fig_sin'] }, 'Series are told apart by line style and named in a text legend; the alt text describes every series, endpoint and asymptote without colour words.'),
      duplication: M({}, 'Domains and ranges are read from the graphs, not re-taught; the lesson lists ITF-01 as its prerequisite.'),
    },
    findings: [
      { id: 'AIR20-ITF03-1', severity: 'MINOR', criterion: 'mathematicalCorrectness', found: 'Explanation 4 said the sec⁻¹ graph approaches y = π/2 "from below and from above" without saying which piece does which.', correction: { status: 'CORRECTED', change: 'The right piece rises from (1, 0) towards y = π/2; the left piece falls from (−1, π) towards it.', pinnedBy: 'v0840C1220InverseTrigGraphs G6' } },
      { id: 'AIR20-ITF03-2', severity: 'MINOR', criterion: 'conceptualExplanation', found: 'The vocabulary defined an asymptote as a line a graph "approaches without reaching", which is false for graphs in general.', correction: { status: 'CORRECTED', change: 'Qualified: a line the graph gets closer and closer to as it runs off to infinity; on the graphs of this lesson the curve never reaches it.', pinnedBy: 'v0840C1220InverseTrigGraphs G6' } },
    ],
  },
];

