// SPDX-License-Identifier: MIT
// Tests for the evidence sheet. Run from the repository root:
//
//   node packages/predator-field-check/test/evidence-sheet.test.mjs [--python python3]
//
// Needs playwright with Chromium (as for the field check's browser test). Reads the printed text back with
// pdftotext (poppler-utils) when it is installed, and otherwise with the page's text under print media; it says which.
//
// What it proves:
//   1. the sheet prints on one page, A4 and US Letter, for an accepted and for a refused delivery;
//   2. the printed sheet's digests re-verify with the Python shell: the re-check command is read off the printed
//      page, run as printed in a folder holding the delivery's files, and every sha256 digest on the printed page
//      appears in the Python shell's output, each on the line the sheet says it belongs to;
//   3. the sheet carries no threshold, no key fingerprint, no expiry time and no host name;
//   4. labels outside the closed record are refused.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkLabels, sheetFromPaths } from '../evidence-sheet.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');
const VEC = join(repo, 'tools', 'atl4s-field-vectors');
const python = process.argv.includes('--python') ? process.argv[process.argv.indexOf('--python') + 1] : 'python3';
const v = rel => join(VEC, ...rel.split('/'));
const LABELS = join(here, 'fixtures', 'labels.json');

let playwright;
try {
  playwright = await import('playwright');
} catch {
  playwright = createRequire(join(repo, 'packages', 'predator-verify-web', 'package.json'))('playwright');
}
const hasPdftotext = spawnSync('pdftotext', ['-v']).error === undefined;

let failures = 0;
const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push('ok ' + name);
  } catch (error) {
    failures += 1;
    results.push('FAIL ' + name + '\n  ' + String(error && error.stack || error).split('\n').slice(0, 5).join('\n  '));
  }
}

const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const work = mkdtempSync(join(tmpdir(), 'sheet-'));

async function printed(html, format) {
  const page = await browser.newPage();
  const file = join(work, 'sheet.html');
  writeFileSync(file, html);
  await page.goto(pathToFileURL(file).href);
  await page.emulateMedia({ media: 'print' });
  const pdf = join(work, 'sheet-' + format + '.pdf');
  await page.pdf({ path: pdf, format });
  const fallback = await page.evaluate(() => document.body.innerText);
  await page.close();
  const pages = (readFileSync(pdf).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  const text = hasPdftotext ? spawnSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).stdout : fallback;
  return { pages, text };
}

// The command as printed: from "predator-verify delivery" to the line before "It must end", with the page's line wraps
// undone (a wrap inside an option like "--\ntrusted-key" joins without a space).
function commandFrom(text) {
  const start = text.indexOf('predator-verify delivery');
  const end = text.indexOf('It must end', start);
  assert.ok(start >= 0 && end > start, 'no re-check command on the printed sheet');
  const lines = text.slice(start, end).split('\n').map(l => l.trim()).filter(Boolean);
  const joined = lines.reduce((acc, l) => (acc.endsWith('-') ? acc + l : acc + ' ' + l), '').trim();
  return joined.split(/\s+/);
}

function pythonRecheck(argv, files) {
  const dir = mkdtempSync(join(work, 'recheck-'));
  for (const f of files) copyFileSync(f, join(dir, f.split(/[\\/]/).pop()));
  const py = spawnSync(python, ['-I', '-c', 'import sys; sys.path.insert(0, sys.argv.pop(1)); from verify_core.cli import main; ' +
    'sys.exit(main(sys.argv[1:]))', join(repo, 'tools'), ...argv.slice(1)], { cwd: dir, encoding: 'utf8' });
  assert.equal(py.error, undefined, 'cannot run ' + python);
  return { code: py.status, out: py.stdout.split('\n').slice(0, -1) };
}

const accepted = {
  package: v('valid/package.json'), trust: v('trust/policy.json'), key: v('trust/atlas.pub'),
  arrival: v('valid/arrival-accepted.json'), retest: v('valid/result-match.json'), labels: LABELS,
};
const refused = {
  package: v('refusals/tampered.json'), trust: v('trust/policy.json'), key: v('trust/atlas.pub'),
  arrival: v('valid/arrival-refused.json'), labels: LABELS,
};
const filesOf = d => ['package', 'trust', 'key', 'arrival', 'retest'].map(k => d[k]).filter(Boolean);

await check('accepted delivery: one page on A4 and Letter, and every printed digest re-verifies in the Python shell', async () => {
  const { html, model } = await sheetFromPaths(accepted);
  assert.equal(model.verdict, 'PASS');
  assert.match(html, /Verified on arrival: Yes/);
  for (const format of ['A4', 'Letter']) {
    const { pages, text } = await printed(html, format);
    assert.equal(pages, 1, format + ' prints on ' + pages + ' pages');
    const argv = commandFrom(text);
    assert.equal(argv[0], 'predator-verify');
    const py = pythonRecheck(argv, filesOf(accepted));
    assert.equal(py.code, 0, py.out.join('\n'));
    assert.ok(py.out.some(l => l.startsWith('Arrival arrival-accepted.json MATCH | ')));
    const printedDigests = [...new Set(text.match(/sha256:[0-9a-f]{64}/g))];
    assert.equal(printedDigests.length, 8, 'revision, package, trust file, two release files, arrival, archive, result, and no other');
    for (const d of printedDigests) assert.ok(py.out.some(l => l.includes(d)), d + ' is on the sheet but not in the Python output');
  }
  // Each digest sits where the sheet says it belongs.
  const py = pythonRecheck(commandFrom((await printed(html, 'A4')).text), filesOf(accepted)).out;
  const at = (what, re) => {
    const d = new RegExp('data-digest="' + what + '">(sha256:[0-9a-f]{64})<').exec(html)[1];
    assert.ok(py.some(l => re.test(l) && l.includes(d)), what + ' ' + d + ' is not on its line');
  };
  at('package', /^package\.json PASS \| .* \| sha256:[0-9a-f]{64}$/);
  at('revision', /^package\.json PASS \| .* \| revision /);
  at('trust', /^Trust policy\.json \| /);
  at('file:MANIFEST.json', /^File MANIFEST\.json \| /);
  at('file:release.tar', /^File release\.tar \| /);
  at('arrival', /^Arrival arrival-accepted\.json MATCH \| /);
  at('target', /^Retest result-match\.json \| MATCH \| .* \| target /);
  at('result', /^Retest result-match\.json \| MATCH \| .* \| result /);
});

await check('refused delivery: one page, says No with the reason, and the refusal reproduces in the Python shell', async () => {
  const { html, model } = await sheetFromPaths(refused);
  assert.equal(model.verdict, 'FAIL');
  assert.match(html, /Verified on arrival: No, refused \(the package signature does not verify under the trusted key\)/);
  for (const format of ['A4', 'Letter']) {
    const { pages, text } = await printed(html, format);
    assert.equal(pages, 1);
    const py = pythonRecheck(commandFrom(text), filesOf(refused));
    assert.equal(py.code, 1);
    assert.ok(py.out.some(l => l.startsWith('Arrival arrival-refused.json MATCH | refused at ')));
    for (const d of new Set(text.match(/sha256:[0-9a-f]{64}/g))) assert.ok(py.out.some(l => l.includes(d)), d);
  }
});

await check('no thresholds, key fingerprints, expiry times or host names on the sheet', async () => {
  const { html } = await sheetFromPaths(accepted);
  const key = pythonRecheck(['predator-verify', 'delivery', 'package.json', '--trust', 'policy.json', '--trusted-key', 'atlas.pub', '--at', '1796346000000'],
    filesOf(accepted)).out.find(l => l.startsWith('Key ')).split(' | ')[1];
  const policy = JSON.parse(readFileSync(accepted.trust, 'utf8'));
  const manifest = JSON.parse(readFileSync(accepted.package, 'utf8')).manifest;
  const forbidden = [key, key.slice(7, 23), String(policy.max_archive_bytes), String(manifest.max_archive_bytes),
    String(policy.expires_at), String(manifest.expires_at), new Date(policy.expires_at * 1000).toISOString().slice(0, 10),
    '://', 'github.com', 'localhost', '127.0.0.1'];
  for (const f of forbidden) assert.ok(!html.includes(f), 'the sheet contains ' + f);
  assert.ok(!/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(html), 'the sheet contains an IPv4 address');
});

await check('labels outside the closed record are refused', async () => {
  const good = JSON.parse(readFileSync(LABELS, 'utf8'));
  assert.doesNotThrow(() => checkLabels(good));
  assert.throws(() => checkLabels({ ...good, host: 'atlas-01.example' }), /exactly/);
  assert.throws(() => checkLabels({ ...good, stages: [{ stage: 'sent', at_ms: 1, host: 'x' }] }), /exactly/);
  assert.throws(() => checkLabels({ ...good, stages: [{ stage: 'sent', at_ms: 2 }, { stage: 'sealed', at_ms: 1 }] }), /order/);
  assert.throws(() => checkLabels({ ...good, owner: 'x'.repeat(81) }), /1-80/);
});

await browser.close();
rmSync(work, { recursive: true, force: true });
console.log(results.join('\n'));
console.log('printed text read with ' + (hasPdftotext ? 'pdftotext' : 'the page text under print media (pdftotext not installed)'));
console.log(failures ? failures + ' failure(s)' : 'evidence sheet: every test passed');
process.exitCode = failures ? 1 : 0;
