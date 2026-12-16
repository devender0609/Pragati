// v0.84.0-c12.17 — POSITIVE CONTROL for the missing-glyph check in
// walkClass12Pilot.mjs: in the served app, with the app's own font, the
// detector must flag characters known to be undrawable (private-use code
// points; U+20D7 after a letter, which the first-green screenshots showed as
// a box) and must not flag characters the lessons use and the font draws.
import fs from 'node:fs';
import pup from 'puppeteer';
import { requireServedBuild } from './servedBuild.mjs';

const SERVED = await requireServedBuild(null);
const b = await pup.launch({ args: ['--no-sandbox'] });
const p = await b.newPage();
await p.goto(SERVED.origin, { waitUntil: 'networkidle2' });
const r = await p.evaluate(() => {
  const font = getComputedStyle(document.querySelector('main') || document.body).font;
  const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const cx = cv.getContext('2d', { willReadFrequently: true });
  const sig = (ch) => { cx.clearRect(0, 0, 40, 40); cx.font = font.replace(/\d+(\.\d+)?px/, '28px'); cx.fillStyle = '#000'; cx.textBaseline = 'middle'; cx.fillText(`a${ch}`, 2, 20); return cx.getImageData(0, 0, 40, 40).data.join(','); };
  const tofu = new Set([sig(''), sig(String.fromCodePoint(0x10FFFD))]);
  const probe = { '': 'private use', '': 'private use', '⃗': 'combining right arrow above', '−': 'minus', '√': 'root', '∘': 'ring', '×': 'times', '′': 'prime', '₁': 'subscript 1', '²': 'superscript 2', 'ᵢ': 'subscript i', 'ⱼ': 'subscript j', '→': 'arrow',
    // c12.20: the Chapter 2 glyphs
    '\u207b': 'superscript minus', '\u00b9': 'superscript 1', 'π': 'pi', '∞': 'infinity', 'θ': 'theta', '±': 'plus-minus', '≤': 'less or equal', '≥': 'greater or equal', '∈': 'element of', '━': 'heavy line', '·': 'middle dot',
    // c12.22: the Chapter 3 completion glyphs (index subscripts, transpose, halves, rupee)
    'ₖ': 'subscript k', 'ₘ': 'subscript m', 'ₙ': 'subscript n', '₂': 'subscript 2', '₃': 'subscript 3', 'ᵀ': 'superscript T', '½': 'one half', '≠': 'not equal', '…': 'ellipsis', '₹': 'rupee',
    // c12.24: the Chapter 4 glyphs (cofactor signs (−1)ⁱ⁺ʲ, (−1)²⁺³, determinant subscripts, Δ, |, ⁻¹)
    'ⁱ': 'superscript i', 'ʲ': 'superscript j', '⁺': 'superscript plus', '³': 'superscript 3', '⁴': 'superscript 4', '⁵': 'superscript 5', '⁶': 'superscript 6', 'Δ': 'capital delta', '|': 'vertical bar', '₄': 'subscript 4',
    // c12.26: the Chapter 5 calculus-pilot glyphs (maps-to in tables, the derivative prime and one-sided arrows are above)
    '↦': 'maps to', '⇒': 'implies', '÷': 'division sign' };
  return { font, results: Object.entries(probe).map(([ch, name]) => ({ ch, code: `U+${ch.codePointAt(0).toString(16).toUpperCase()}`, name, missing: tofu.has(sig(ch)) })) };
});
await b.close();
fs.writeFileSync(process.argv[2] ?? '/dev/stdout', JSON.stringify(r, null, 1) + '\n');
for (const x of r.results) console.log(x.code, x.name, x.missing ? 'MISSING' : 'drawn');
