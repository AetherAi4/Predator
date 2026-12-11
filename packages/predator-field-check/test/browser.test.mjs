// SPDX-License-Identifier: MIT
// Headless tests for field-check.html. Run from the repository root:
//
//   node packages/predator-field-check/test/browser.test.mjs --browsers chromium,firefox [--python python3]
//
// Needs playwright (npm install --no-save playwright@1.63.0 in packages/predator-verify-web) and a Python 3.10+.
// CHROMIUM_PATH or FIREFOX_PATH point Playwright at a browser it did not download itself.
//
// What it proves, in every browser named, with the page opened from disk as it would be from removable media and
// the browser's clock fixed at the vectors' check time:
//   1. the page's self-test runs every Lane 160 case and matches what the shells print;
//   2. a genuine package for this site reads "Genuine, and for this site" and shows exactly the two apply commands
//      the shells print, and its arrival receipt re-verifies with the Python shell (Arrival MATCH, exit 0);
//   3. a tampered package, a package for another site and an expired trust file are each refused in plain words,
//      with no apply command anywhere on the page, and each refused arrival receipt reproduces in the Python shell;
//   4. the page makes zero network requests, recorded two ways (a HAR of the whole context, and every request event),
//      and when served over HTTP a local server sees exactly one request even while a script inside it tries fetch,
//      image, script, iframe, WebSocket, EventSource and beacon;
//   5. the whole flow works from the keyboard alone: Tab to "Choose files", Space, Tab to "Save arrival receipt", Enter;
//   6. at 200% zoom (a 1280 px window is a 640 CSS px viewport at device scale 2) nothing scrolls sideways and the
//      apply commands wrap inside their boxes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pkg = join(here, '..');
const repo = join(pkg, '..', '..');
const PAGE = join(pkg, 'field-check.html');
const VEC = join(repo, 'tools', 'atl4s-field-vectors');
const argValue = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const browsers = argValue('--browsers', 'chromium').split(',');
const python = argValue('--python', 'python3');
const AT = 1796346000000;

let playwright;
try {
  playwright = await import('playwright');
} catch {
  playwright = createRequire(join(repo, 'packages', 'predator-verify-web', 'package.json'))('playwright');
}
const engines = {
  chromium: () => playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }),
  firefox: () => playwright.firefox.launch({ executablePath: process.env.FIREFOX_PATH || undefined }),
};
const { cases } = JSON.parse(readFileSync(join(VEC, 'cases.json'), 'utf8'));

// The Python shell, run on files named exactly as the page saw them.
function pythonDelivery(files, extra = []) {
  const dir = mkdtempSync(join(tmpdir(), 'field-'));
  try {
    for (const f of files) copyFileSync(f, join(dir, basename(f)));
    for (const [name, text] of extra) writeFileSync(join(dir, name), text);
    const [p, t, k] = files.map(f => basename(f));
    const py = spawnSync(python, ['-I', '-c', 'import sys; sys.path.insert(0, sys.argv.pop(1)); from verify_core.cli import main; ' +
      'sys.exit(main(sys.argv[1:]))', join(repo, 'tools'), 'delivery', p, ...extra.map(e => e[0]), '--trust', t, '--trusted-key', k],
    { cwd: dir, encoding: 'utf8' });
    assert.equal(py.error, undefined, 'cannot run ' + python);
    return { code: py.status, out: py.stdout.split('\n').slice(0, -1) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const v = rel => join(VEC, ...rel.split('/'));
const trustFiles = (policy = 'trust/policy.json') => [v(policy), v('trust/atlas.pub')];
const flows = [
  { name: 'genuine', files: [v('valid/package.json'), ...trustFiles()], genuine: true },
  { name: 'tampered package', files: [v('refusals/tampered.json'), ...trustFiles()],
    why: /signature does not verify under the trusted key/ },
  { name: 'package for another site', files: [v('refusals/other-site.json'), ...trustFiles()],
    why: /package is for site "site-b"; this trust file is for site "site-a"/ },
  { name: 'expired trust file', files: [v('valid/package.json'), ...trustFiles('trust/policy-expired.json')],
    why: /trust file expired at 2026-09-21T14:13:20Z/ },
];

let failures = 0;
const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push('ok ' + name);
  } catch (error) {
    failures += 1;
    results.push('FAIL ' + name + '\n  ' + String(error && error.stack || error).split('\n').slice(0, 4).join('\n  '));
  }
}

async function openPage(browser, opts = {}) {
  const harPath = join(mkdtempSync(join(tmpdir(), 'har-')), 'net.har');
  const context = await browser.newContext({ acceptDownloads: true, recordHar: { path: harPath, content: 'omit' }, ...opts });
  const page = await context.newPage();
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await page.clock.setFixedTime(new Date(AT));
  await page.goto(pathToFileURL(PAGE).href);
  await page.waitForSelector('body[data-ready="yes"]');
  return { context, page, requests, harPath };
}

async function readDownload(download) {
  const path = await download.path();
  return { name: download.suggestedFilename(), text: readFileSync(path, 'utf8') };
}

async function runFlow(page, flow) {
  await page.setInputFiles('#files', flow.files);
  await page.waitForSelector('#result .verdict');
  const verdict = await page.textContent('#result .verdict');
  const why = await page.textContent('#result .why');
  const body = await page.evaluate(() => document.body.innerText);
  const applies = await page.$$eval('[id^="apply-"]', n => n.map(e => e.textContent));
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save-receipt')]);
  return { verdict, why, body, applies, receipt: await readDownload(download) };
}

for (const browserName of browsers) {
  const browser = await engines[browserName]();
  const fileUrl = pathToFileURL(PAGE).href;

  await check(browserName + ': self-test runs every Lane 160 case and agrees with the shells', async () => {
    const { context, page } = await openPage(browser);
    const r = await page.evaluate(() => window.predatorFieldCheck.selfTest());
    assert.equal(r.total, cases.length);
    assert.equal(r.ok, cases.length, r.out.join('\n'));
    await context.close();
  });

  for (const flow of flows) {
    await check(browserName + ': ' + flow.name + (flow.genuine ? ' is accepted with the apply command' : ' is refused with no apply command'), async () => {
      const { context, page } = await openPage(browser);
      const r = await runFlow(page, flow);
      const receipt = JSON.parse(r.receipt.text);
      const shell = pythonDelivery(flow.files, [['arrival.json', r.receipt.text]]);
      if (flow.genuine) {
        assert.equal(r.verdict, 'Genuine, and for this site');
        const want = pythonDelivery(flow.files).out.filter(l => l.startsWith('Apply ')).map(l => l.slice(l.indexOf(' | ') + 3));
        assert.deepEqual(r.applies, want, 'the page shows exactly the shells\' apply commands');
        assert.equal(receipt.verdict, 'accepted');
        assert.equal(shell.code, 0, shell.out.join('\n'));
      } else {
        assert.equal(r.verdict, 'Do not apply this package');
        assert.match(r.why, flow.why);
        assert.deepEqual(r.applies, []);
        assert.ok(!/atlas-delivery|RELEASE_ARCHIVE|PLAN_DIGEST/.test(r.body), 'a refusal shows no apply command anywhere');
        assert.equal(receipt.verdict, 'refused');
        assert.match(receipt.reason, flow.why);
        assert.equal(shell.code, 1);
      }
      assert.ok(shell.out.some(l => /^Arrival arrival\.json MATCH \| /.test(l)), 'the Python shell reproduces the receipt:\n' + shell.out.join('\n'));
      assert.match(r.receipt.name, /^arrival-site-a-20261204T010000Z\.json$/);
      assert.equal(receipt.checked_at_ms, AT);
      await context.close();
    });
  }

  await check(browserName + ': zero network requests, recorded as a HAR and as request events', async () => {
    const { context, page, requests, harPath } = await openPage(browser);
    await runFlow(page, flows[0]);
    await runFlow(page, flows[1]);
    await page.evaluate(() => window.predatorFieldCheck.selfTest());
    await context.close();
    const har = JSON.parse(readFileSync(harPath, 'utf8'));
    const others = har.log.entries.map(e => e.request.url).filter(u => u !== fileUrl);
    assert.deepEqual(others, [], 'HAR entries other than the page itself');
    assert.deepEqual(requests.filter(u => u !== fileUrl && !u.startsWith('blob:')), []);
  });

  await check(browserName + ': served over HTTP, the server sees one request while scripts in the page try every kind', async () => {
    const hits = [];
    const server = createServer((req, res) => {
      hits.push(req.url);
      if (req.url === '/field-check.html') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(readFileSync(PAGE));
      } else {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(base + '/field-check.html');
    await page.waitForSelector('body[data-ready="yes"]');
    await page.setInputFiles('#files', flows[0].files);
    await page.waitForSelector('#result .verdict');
    await page.evaluate(async b => {
      const tries = [
        () => fetch(b + '/fetch'),
        () => { const i = new Image(); i.src = b + '/img'; document.body.append(i); },
        () => { const s = document.createElement('script'); s.src = b + '/script'; document.body.append(s); },
        () => { const f = document.createElement('iframe'); f.src = b + '/frame'; document.body.append(f); },
        () => new WebSocket(b.replace('http', 'ws') + '/ws'),
        () => new EventSource(b + '/events'),
        () => navigator.sendBeacon(b + '/beacon', 'x'),
      ];
      for (const t of tries) {
        try { await t(); } catch { /* blocked */ }
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }, base);
    await context.close();
    server.close();
    assert.deepEqual(hits, ['/field-check.html']);
  });

  await check(browserName + ': keyboard only, from opening to a saved receipt', async () => {
    const { context, page } = await openPage(browser);
    let focused = '';
    for (let i = 0; i < 10 && focused !== 'files'; i += 1) {
      await page.keyboard.press('Tab');
      focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
    }
    assert.equal(focused, 'files', 'Tab reaches "Choose files"');
    const ring = await page.evaluate(() => getComputedStyle(document.querySelector('label[for="files"]')).outlineStyle);
    assert.notEqual(ring, 'none', 'the focused picker shows a focus ring');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Space')]);
    await chooser.setFiles(flows[0].files);
    await page.waitForSelector('#result .verdict');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'result', 'the verdict takes focus');
    for (let i = 0; i < 10 && focused !== 'save-receipt'; i += 1) {
      await page.keyboard.press('Tab');
      focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
    }
    assert.equal(focused, 'save-receipt', 'Tab reaches "Save arrival receipt"');
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    assert.equal(JSON.parse((await readDownload(download)).text).verdict, 'accepted');
    await context.close();
  });

  await check(browserName + ': at 200% zoom nothing scrolls sideways and commands wrap', async () => {
    for (const flow of [flows[0], flows[2]]) {
      const { context, page } = await openPage(browser, { viewport: { width: 640, height: 450 }, deviceScaleFactor: 2 });
      await runFlow(page, flow);
      const m = await page.evaluate(() => ({
        page: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
        boxes: [...document.querySelectorAll('.cmd, .lines, .why, .verdict')].map(e => [e.scrollWidth, e.clientWidth]),
      }));
      assert.ok(m.page[0] <= m.page[1], 'page scrolls sideways: ' + m.page);
      for (const [s, c] of m.boxes) assert.ok(s <= c, 'a box overflows: ' + s + ' > ' + c);
      await context.close();
    }
  });

  await browser.close();
}

console.log(results.join('\n'));
console.log(failures ? failures + ' failure(s)' : 'field check: every browser test passed');
process.exitCode = failures ? 1 : 0;
