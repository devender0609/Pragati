// ===========================================================================
// v0.84.0-c12.17 checkpoint 125 — RUN THE PUPPETEER WALKS IN OTHER ENGINES.
//
// WALK_ENGINE=firefox|webkit (with PLAYWRIGHT_CORE=/path/to/playwright-core)
// launches Playwright's Firefox or WebKit and wraps each page in the small
// subset of the Puppeteer page API the walks use. Default (unset): Chrome via
// Puppeteer, unchanged. WebKit here is Playwright's Linux WebKit build — an
// engine-level check, NOT Safari on macOS or iOS, and not a real device.
// ===========================================================================
import pup from 'puppeteer';

export const ENGINE = process.env.WALK_ENGINE || 'chrome';

function adapt(pg) {
  const wait = (o) => ({ ...(o || {}), waitUntil: o && /networkidle/.test(o.waitUntil || '') ? 'networkidle' : (o && o.waitUntil) || 'load' });
  return {
    on: (ev, cb) => pg.on(ev, cb),
    setViewport: ({ width, height }) => pg.setViewportSize({ width, height }),
    goto: (url, o) => pg.goto(url, wait(o)),
    reload: (o) => pg.reload(wait(o)),
    // Puppeteer passes several arguments; Playwright one. Serialise the call.
    evaluate: (fn, ...args) => (typeof fn === 'function' ? pg.evaluate(`(${fn.toString()})(...${JSON.stringify(args)})`) : pg.evaluate(fn)),
    keyboard: { press: (k) => pg.keyboard.press(k) },
    mouse: { move: (x, y) => pg.mouse.move(x, y), wheel: (o, dy) => (typeof o === 'object' ? pg.mouse.wheel(o.deltaX ?? 0, o.deltaY ?? 0) : pg.mouse.wheel(o, dy)) },
    screenshot: (o) => pg.screenshot(o),
    close: () => pg.close(),
  };
}

export async function launchEngine(args) {
  if (ENGINE === 'chrome') return pup.launch({ args });
  const pw = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
  const b = await pw[ENGINE].launch();
  return {
    version: () => b.version(),
    newPage: async () => adapt(await b.newPage()),
    close: () => b.close(),
  };
}
