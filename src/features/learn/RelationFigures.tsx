// ===========================================================================
// v0.84.0-c12.18 checkpoint 126 — RENDERERS FOR CHAPTER 1 RELATION AND
// FUNCTION FIGURES (C12-REL-01 … REL-04, REL-06).
//
//   * RelationDigraph — a relation on one finite set: dots, arrows, loops.
//   * EquivalencePartition — the classes of an equivalence relation as the
//     parts of its set (HTML boxes, so they wrap on any width).
//   * FunctionMappingDiagram — a map from X to Y (the relationship of NCERT
//     Class 12 Fig 1.2).
//
// Nothing a figure highlights is authored: every counterexample, shared
// image, missed codomain element and class is computed here by the SAME
// predicates the lesson prose uses (relationsFunctions). Each figure also
// states its relation and its verdict in text, read from the model.
// Font sizes are chosen so that the smallest label renders at 10 px or more
// at a 320 px screen (checked in the browser walk).
// ===========================================================================

import { canonicalMembers } from '../../curriculum/setTheory';
import {
  type EquivalencePartitionSpec, type FunctionMappingSpec, type RelationDigraphSpec, checkFunction, checkInjective,
  checkReflexive, checkSurjective, checkSymmetric, checkTransitive, distinctPairs, equivalenceClasses, imageOf, isPartitionOf,
} from '../../curriculum/relationsFunctions';

type M = string | number;
const fmtPairs = (ps: Array<{ coordinates: readonly M[] }>) => `{${ps.map((p) => `(${p.coordinates[0]}, ${p.coordinates[1]})`).join(', ')}}`;
const fmtSet = (ms: M[]) => `{${ms.join(', ')}}`;
/** "a", "a and b", "a, b and c": lists inside a sentence read as English (c12.18 review). */
const andList = (xs: ReadonlyArray<string | number>): string => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

// ---------------------------------------------------------------------------
// Relation on one set.
// ---------------------------------------------------------------------------
const DW = 240; const DH = 224; const CX = 120; const CY = 114; const NODE_R = 17;

export function RelationDigraph({ spec }: { spec: RelationDigraphSpec }) {
  const r = spec.relation;
  const A = canonicalMembers(r.source);
  const n = A.length;
  const radius = n <= 2 ? 58 : 74;
  const pos = (m: M) => {
    const i = A.indexOf(m);
    const t = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 1);
    return { x: CX + (n === 1 ? 0 : radius * Math.cos(t)), y: CY + (n === 1 ? 0 : radius * Math.sin(t)), t };
  };
  const pairs = distinctPairs(r);
  const has = (a: M, b: M) => pairs.some((p) => p.coordinates[0] === a && p.coordinates[1] === b);
  // the counterexample, from the model
  let missing: Array<[M, M]> = []; let emphasised: Array<[M, M]> = []; let verdict = '';
  if (spec.showFailure === 'reflexive') {
    const v = checkReflexive(r);
    if (!v.holds) { missing = [[v.witness.element, v.witness.element]]; verdict = `(${v.witness.element}, ${v.witness.element}) is not in ${r.label}, so ${r.label} is not reflexive on ${r.source.label}.`; }
  } else if (spec.showFailure === 'symmetric') {
    const v = checkSymmetric(r);
    if (!v.holds) {
      const [a, b] = v.witness.pair; emphasised = [[a, b]]; missing = [[b, a]];
      verdict = `(${a}, ${b}) is in ${r.label} but (${b}, ${a}) is not, so ${r.label} is not symmetric.`;
    }
  } else if (spec.showFailure === 'transitive') {
    const v = checkTransitive(r);
    if (!v.holds) {
      const w = v.witness; emphasised = [w.first, w.second]; missing = [w.missing];
      verdict = `(${w.first[0]}, ${w.first[1]}) and (${w.second[0]}, ${w.second[1]}) are in ${r.label} but (${w.missing[0]}, ${w.missing[1]}) is not, so ${r.label} is not transitive.`;
    }
  }
  const isEmph = (a: M, b: M) => emphasised.some(([x, y]) => x === a && y === b);
  const mk = `${spec.id}-arr`; const mkR = `${spec.id}-arr-r`;

  const edge = (a: M, b: M, key: string, style: 'plain' | 'emph' | 'missing') => {
    const p = pos(a); const q = pos(b);
    const stroke = style === 'missing' ? '#dc2626' : style === 'emph' ? '#0f172a' : '#475569';
    const width = style === 'plain' ? 1.5 : 2.4;
    const dash = style === 'missing' ? '5 4' : undefined;
    const marker = `url(#${style === 'missing' ? mkR : mk})`;
    if (a === b) {
      // a loop outside the dot, pointing away from the centre
      const ox = n === 1 ? 0 : Math.cos(p.t); const oy = n === 1 ? -1 : Math.sin(p.t);
      const cx = p.x + ox * (NODE_R + 9); const cy = p.y + oy * (NODE_R + 9);
      return <circle key={key} cx={cx} cy={cy} r={10} fill="none" stroke={stroke} strokeWidth={width} strokeDasharray={dash} data-edge={`${a},${b}`} />;
    }
    const dx = q.x - p.x; const dy = q.y - p.y; const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L; const uy = dy / L;
    const sx = p.x + ux * (NODE_R + 2); const sy = p.y + uy * (NODE_R + 2);
    const ex = q.x - ux * (NODE_R + 4); const ey = q.y - uy * (NODE_R + 4);
    // a pair whose reverse is also drawn (or shown missing) is curved, so the two arrows stay apart
    const twoWay = has(b, a) || missing.some(([x, y]) => x === b && y === a) || missing.some(([x, y]) => x === a && y === b);
    if (!twoWay) return <line key={key} x1={sx} y1={sy} x2={ex} y2={ey} stroke={stroke} strokeWidth={width} strokeDasharray={dash} markerEnd={marker} data-edge={`${a},${b}`} />;
    const mx = (sx + ex) / 2 - uy * 14; const my = (sy + ey) / 2 + ux * 14;
    return <path key={key} d={`M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`} fill="none" stroke={stroke} strokeWidth={width} strokeDasharray={dash} markerEnd={marker} data-edge={`${a},${b}`} />;
  };

  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4" data-visual-kind="relation_digraph" aria-label={spec.altText}>
      <svg viewBox={`0 0 ${DW} ${DH}`} width="100%" style={{ maxWidth: 320, height: 'auto' }} role="img" aria-label={spec.altText} className="mx-auto block">
        <title>{spec.altText}</title>
        <defs>
          <marker id={mk} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#334155" />
          </marker>
          <marker id={mkR} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#dc2626" />
          </marker>
        </defs>
        {pairs.map((p) => edge(p.coordinates[0], p.coordinates[1], `e-${p.coordinates.join('-')}`, isEmph(p.coordinates[0], p.coordinates[1]) ? 'emph' : 'plain'))}
        {missing.map(([a, b]) => edge(a, b, `m-${a}-${b}`, 'missing'))}
        {A.map((m) => {
          const p = pos(m);
          return (
            <g key={`n-${m}`}>
              <circle cx={p.x} cy={p.y} r={NODE_R} fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
              <text x={p.x} y={p.y + 5} fontSize="15" textAnchor="middle" fill="#0f172a">{String(m)}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-sm text-slate-700">{spec.caption}</figcaption>
      <p className="mt-1 text-sm text-slate-700" data-relation-pairs>
        {`${r.label} = ${pairs.length ? fmtPairs(pairs) : '∅ (no pairs)'} on ${r.source.label} = ${fmtSet(A)}.`}
        {missing.length ? <span className="text-red-700"> {verdict} The dashed arrow is the missing pair.</span> : null}
      </p>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Equivalence classes as the parts of the set.
// ---------------------------------------------------------------------------
export function EquivalencePartition({ spec }: { spec: EquivalencePartitionSpec }) {
  const r = spec.relation;
  const c = equivalenceClasses(r);
  const A = canonicalMembers(r.source);
  if (!c.ok) return null; // refused by the validator; never drawn
  const partition = isPartitionOf(c.classes.map((k) => k.members), r.source);
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-3 py-3 sm:p-4" data-visual-kind="equivalence_partition" aria-label={spec.altText}>
      <div role="img" aria-label={spec.altText} className="rounded-xl border-2 border-slate-500 bg-slate-50 p-2">
        <p className="mb-2 text-sm font-semibold text-slate-800">{r.source.label} = {fmtSet(A)}</p>
        {/* c12.18: semantic lists — a list of classes, each a list of its members */}
        <ul className="flex flex-wrap gap-2" aria-label={`Equivalence classes of ${r.label}`}>
          {c.classes.map((k) => (
            <li key={String(k.representative)} className="min-w-[6.5rem] flex-1 rounded-lg border border-indigo-300 bg-white p-2" data-class={String(k.representative)}>
              <p className="text-sm font-semibold text-indigo-800">[{String(k.representative)}]{spec.classNames?.[String(k.representative)] ? ` · ${spec.classNames[String(k.representative)]}` : ''}</p>
              <ul className="mt-1 flex flex-wrap gap-1" aria-label={`members of [${String(k.representative)}]`}>
                {k.members.map((m) => <li key={String(m)} className="rounded-md bg-indigo-50 px-2 py-0.5 text-base text-slate-900">{String(m)}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-1 text-sm text-slate-700">{spec.caption}</figcaption>
      <p className="mt-1 text-sm text-slate-700" data-partition-statement>
        {`${c.classes.length} class${c.classes.length === 1 ? '' : 'es'}: ${c.classes.map((k) => `[${k.representative}] = ${fmtSet(k.members)}`).join('; ')}. `}
        {partition ? `No two classes share an element, and together they contain every element of ${r.source.label}.` : ''}
      </p>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// A map from X to Y (Fig 1.2).
// ---------------------------------------------------------------------------
const MW = 250; const XCOL = 64; const YCOL = 186; const ROW = 34; const MTOP = 46;

export function FunctionMappingDiagram({ spec }: { spec: FunctionMappingSpec }) {
  const f = spec.map;
  const X = canonicalMembers(f.source); const Y = canonicalMembers(f.target);
  const rows = Math.max(X.length, Y.length, 1);
  const H = MTOP + rows * ROW + 14;
  const yOf = (list: M[], m: M) => MTOP + (rows - list.length) * (ROW / 2) + list.indexOf(m) * ROW + ROW / 2;
  const isFn = spec.mode === 'function' && checkFunction(f).isFunction;
  const inj = isFn && spec.show.includes('one-one') ? checkInjective(f) : null;
  const sur = isFn && spec.show.includes('onto') ? checkSurjective(f) : null;
  const shared = inj && !inj.holds ? inj.witness : null;
  const missed = sur && !sur.holds ? sur.witness.missed : [];
  const fc = checkFunction(f);
  const badInputs = spec.mode === 'relation' ? [...fc.unmapped, ...fc.multiplyMapped.map((m) => m.input)] : [];
  const mk = `${spec.id}-arr`; const mkR = `${spec.id}-arr-r`;
  const ovalFor = (list: M[], col: number) => {
    const ys = list.map((m) => yOf(list, m)); const top = Math.min(...ys, MTOP + ROW / 2); const bottom = Math.max(...ys, MTOP + ROW / 2);
    return <ellipse cx={col} cy={(top + bottom) / 2} rx={30} ry={(bottom - top) / 2 + 20} fill="#f8fafc" stroke="#475569" strokeWidth="1.4" />;
  };
  const lines: string[] = [];
  if (!isFn && spec.mode === 'relation') {
    lines.push(fc.isFunction ? `Every element of ${f.source.label} has exactly one image, so this IS a function.`
      : fc.unmapped.length ? `${andList(fc.unmapped)} ${fc.unmapped.length === 1 ? 'has' : 'have'} no arrow, so this is not a function from ${f.source.label}.`
        : `${fc.multiplyMapped[0].input} has ${fc.multiplyMapped[0].images.length} arrows (to ${fc.multiplyMapped[0].images.join(' and ')}), so this is not a function.`);
  }
  if (inj) lines.push(inj.holds ? `One-one: no two elements of ${f.source.label} share an image.` : `Not one-one: ${shared!.inputs[0]} and ${shared!.inputs[1]} both go to ${shared!.image}.`);
  if (sur) lines.push(sur.holds ? `Onto: every element of the codomain ${f.target.label} = ${fmtSet(Y)} is reached.` : `Not onto: ${andList(missed)} in the codomain ${f.target.label} ${missed.length === 1 ? 'is' : 'are'} never reached.`);
  return (
    <figure className="my-4 rounded-2xl border border-slate-200 bg-white px-2 py-3 sm:p-4" data-visual-kind="function_mapping" aria-label={spec.altText}>
      <svg viewBox={`0 0 ${MW} ${H}`} width="100%" style={{ maxWidth: 320, height: 'auto' }} role="img" aria-label={spec.altText} className="mx-auto block">
        <title>{spec.altText}</title>
        <defs>
          <marker id={mk} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#334155" />
          </marker>
          <marker id={mkR} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#dc2626" />
          </marker>
        </defs>
        {ovalFor(X, XCOL)}{ovalFor(Y, YCOL)}
        <text x={XCOL} y={20} fontSize="15" fontWeight="700" textAnchor="middle" fill="#0f172a">{f.source.label}</text>
        <text x={YCOL} y={20} fontSize="15" fontWeight="700" textAnchor="middle" fill="#0f172a">{f.target.label}</text>
        <text x={(XCOL + YCOL) / 2} y={20} fontSize="15" fontStyle="italic" textAnchor="middle" fill="#334155">{f.label}</text>
        {distinctPairs(f).map((p) => {
          const [a, b] = p.coordinates;
          const red = (shared && b === shared.image && shared.inputs.includes(a)) || badInputs.includes(a);
          return <line key={`m-${a}-${b}`} x1={XCOL + 12} y1={yOf(X, a)} x2={YCOL - 14} y2={yOf(Y, b)} stroke={red ? '#dc2626' : '#475569'}
            strokeWidth={red ? 2.4 : 1.5} markerEnd={`url(#${red ? mkR : mk})`} data-arrow={`${a},${b}`} />;
        })}
        {X.map((m) => <text key={`x-${m}`} x={XCOL} y={yOf(X, m) + 5} fontSize="15" textAnchor="middle" fill={badInputs.includes(m) ? '#b91c1c' : '#0f172a'}>{String(m)}</text>)}
        {Y.map((m) => (
          <g key={`y-${m}`}>
            {missed.includes(m) && <circle cx={YCOL} cy={yOf(Y, m)} r={11} fill="none" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3 3" />}
            <text x={YCOL} y={yOf(Y, m) + 5} fontSize="15" textAnchor="middle" fill={missed.includes(m) ? '#b91c1c' : '#0f172a'}>{String(m)}</text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-sm text-slate-700">{spec.caption}</figcaption>
      {lines.length ? <p className="mt-1 text-sm text-slate-700" data-mapping-verdict>{lines.join(' ')}</p> : null}
      {isFn ? <p className="sr-only">{`${f.label} sends ${andList(X.map((x) => `${x} to ${imageOf(f, x)}`))}.`}</p> : null}
    </figure>
  );
}
