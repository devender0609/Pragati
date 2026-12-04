// v0.84.0-c12.17 — POSITIVE CONTROL for the missing-glyph check in
// walkClass12Pilot.mjs: in the served app, with the app's own font, the
// detector must flag characters known to be undrawable (private-use code
// points; U+20D7 after a letter, which the first-green screenshots showed as
// a box) and must not flag characters the lessons use and the font draws.
import fs from 'node:fs';
import pup from 'puppeteer';
const b = await pup.launch({ args: ['--no-sandbox'] });
const p = await b.newPage();
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
const r = await p.evaluate(() => {
  const font = getComputedStyle(document.querySelector('main') || document.body).font;
  const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const cx = cv.getContext('2d', { willReadFrequently: true });
  const sig = (ch) => { cx.clearRect(0, 0, 40, 40); cx.font = font.replace(/\d+(\.\d+)?px/, '28px'); cx.fillStyle = '#000'; cx.textBaseline = 'middle'; cx.fillText(`a${ch}`, 2, 20); return cx.getImageData(0, 0, 40, 40).data.join(','); };
  const tofu = new Set([sig(''), sig(String.fromCodePoint(0x10FFFD))]);
  const probe = { '': 'private use', '': 'private use', '⃗': 'combining right arrow above', '−': 'minus', '√': 'root', '∘': 'ring', '×': 'times', '′': 'prime', '₁': 'subscript 1', '²': 'superscript 2', 'ᵢ': 'subscript i', 'ⱼ': 'subscript j', '→': 'arrow' };
  return { font, results: Object.entries(probe).map(([ch, name]) => ({ ch, code: `U+${ch.codePointAt(0).toString(16).toUpperCase()}`, name, missing: tofu.has(sig(ch)) })) };
});
await b.close();
fs.writeFileSync(process.argv[2] ?? '/dev/stdout', JSON.stringify(r, null, 1) + '\n');
for (const x of r.results) console.log(x.code, x.name, x.missing ? 'MISSING' : 'drawn');
