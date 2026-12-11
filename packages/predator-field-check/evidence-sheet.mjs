#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Lane 160. The evidence sheet: one printable page per ATL4S delivery that says what was sent, its digests, who
// signed it with which parameter set, each stage with its time, the retest result, and how a third party re-checks
// all of it with predator-verify. Every digest on the sheet is read from the output of `predator-verify delivery`
// (the browser core, the same code as the field check), never computed separately, so the sheet cannot say
// something the verifier did not.
//
// What the sheet leaves out on purpose: thresholds (archive size limits), key fingerprints, expiry times of the
// trust file and package, and any host name. The only names on it are the owner's own labels and the file names.
//
//   node packages/predator-field-check/evidence-sheet.mjs --package P --trust POLICY --key PEM --labels LABELS.json \
//     [--arrival ARRIVAL.json] [--retest RESULT.json] [--out sheet.html]
//
// renderSheet() and sheetModel() are plain functions, so the Deliver package page can call them with the same files.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash, webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { memoryFs, run, setCrypto } from '../predator-verify-web/src/core.mjs';

export const LABELS = 'predator.evidence-sheet-labels/v1';
const STAGES = { sealed: 'Sealed and signed', sent: 'Sent', arrived: 'Checked on arrival', applied: 'Applied',
  retested: 'Retested', 'rolled-back': 'Rolled back' };
const LABEL = /^[\x20-\x7e]{1,80}$/;
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/;
const DIGEST = /sha256:[0-9a-f]{64}/;

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const iso = ms => new Date(ms).toISOString().replace(/\.(\d{3})Z$/, (m, f) => (f === '000' ? 'Z' : '.' + f + 'Z'));

export function checkLabels(labels) {
  const fields = ['schema', 'owner', 'delivery', 'signer', 'stages'];
  if (!isObject(labels) || labels.schema !== LABELS || Object.keys(labels).sort().join() !== [...fields].sort().join()) {
    throw new Error('labels must be exactly a ' + LABELS + ' record: ' + fields.join(', '));
  }
  for (const k of ['owner', 'delivery', 'signer']) {
    if (typeof labels[k] !== 'string' || !LABEL.test(labels[k])) throw new Error(k + ' must be 1-80 printable ASCII characters');
  }
  if (!Array.isArray(labels.stages)) throw new Error('stages must be a list');
  let last = -1;
  for (const s of labels.stages) {
    if (!isObject(s) || Object.keys(s).sort().join() !== 'at_ms,stage' || !Object.hasOwn(STAGES, s.stage) ||
        !Number.isSafeInteger(s.at_ms) || s.at_ms < 0) {
      throw new Error('each stage is exactly {stage, at_ms} with stage one of ' + Object.keys(STAGES).join(', '));
    }
    if (s.at_ms < last) throw new Error('stages must be listed in the order they happened');
    last = s.at_ms;
  }
  return labels;
}

// Runs the verifier on the delivery's files and reads the sheet's facts from its output lines.
export async function sheetModel({ names, bytes, labels, at }) {
  checkLabels(labels);
  for (const name of Object.values(names)) if (!NAME.test(name)) throw new Error('file names must be plain: ' + name);
  const { package: pkg, trust, key, arrival, retest } = names;
  const argv = ['delivery', pkg, ...(arrival ? [arrival] : []), ...(retest ? [retest] : []), '--trust', trust, '--trusted-key', key];
  if (at !== undefined && !arrival) argv.push('--at', String(at));
  const result = await run(argv, { fs: memoryFs(bytes) });
  const lines = result.out;
  const find = re => lines.map(l => re.exec(l)).find(Boolean) || null;
  const pass = find(new RegExp('^' + pkg.replace(/\./g, '\\.') + ' PASS \\| atlas\\.delivery/v1 \\| ed25519 \\| site (\\S+) \\| capability (\\S+) \\| revision (sha256:[0-9a-f]{64}) \\| (sha256:[0-9a-f]{64})$'));
  const fail = find(/^(.*) FAIL \| (.*)$/);
  const trustLine = find(/^Trust \S+ \| site (\S+) \| (sha256:[0-9a-f]{64})$/);
  const arrivalLine = find(/^Arrival \S+ MATCH \| (accepted|refused) at (\d+) \| (sha256:[0-9a-f]{64})$/);
  const retestLine = find(/^Retest \S+ \| (MATCH|MISMATCH) \| bound to this package and trust file \| target (sha256:[0-9a-f]{64}) \| result (sha256:[0-9a-f]{64})$/);
  const stages = labels.stages.filter(s => s.stage !== 'arrived').map(s => ({ ...s, source: 'recorded by Deliver' }));
  if (labels.stages.some(s => s.stage === 'arrived') && arrival) throw new Error('the arrival time comes from the arrival receipt; leave it out of the labels');
  if (arrivalLine) stages.push({ stage: 'arrived', at_ms: Number(arrivalLine[2]), source: 'arrival receipt (field machine clock)' });
  else for (const s of labels.stages.filter(x => x.stage === 'arrived')) stages.push({ ...s, source: 'recorded by Deliver' });
  stages.sort((a, b) => a.at_ms - b.at_ms);
  return {
    labels,
    names,
    verdict: result.code === 0 ? 'PASS' : 'FAIL',
    verdictLine: lines[lines.length - 1],
    reason: fail ? fail[2] : null,
    site: pass ? pass[1] : trustLine ? trustLine[1] : null,
    capability: pass ? pass[2] : null,
    revision: pass ? pass[3] : null,
    packageDigest: pass ? pass[4] : null,
    trustDigest: trustLine ? trustLine[2] : null,
    files: lines.map(l => /^File (\S+) \| (sha256:[0-9a-f]{64})$/.exec(l)).filter(Boolean).map(m => ({ name: m[1], digest: m[2] })),
    arrival: arrivalLine ? { verdict: arrivalLine[1], at_ms: Number(arrivalLine[2]), digest: arrivalLine[3] } : null,
    retest: retestLine ? { status: retestLine[1], target: retestLine[2], result: retestLine[3] } : null,
    stages,
    argv,
  };
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dg = (what, d) => d ? '<code class="d" data-digest="' + what + '">' + esc(d) + '</code>' : '<span class="none">none</span>';
const shellQuote = a => (/^[A-Za-z0-9_./@:=+-]+$/.test(a) ? a : "'" + a.replace(/'/g, "'\\''") + "'");

const STYLE = `
@page { size: auto; margin: 12mm 14mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #111; background: #fff; font: 11pt/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
main { max-width: 190mm; margin: 0 auto; padding: 0; }
h1 { font-size: 16pt; margin: 0 0 1mm; }
h2 { font-size: 11.5pt; margin: 3mm 0 1mm; padding-bottom: .5mm; border-bottom: 1px solid #999; }
p { margin: 1mm 0; }
.sub { color: #333; }
.verdict { font-weight: 700; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; vertical-align: top; padding: .35mm 2mm .35mm 0; }
th { font-weight: 600; width: 25%; }
code { font: 8.2pt/1.3 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere; }
pre { margin: 1mm 0; padding: 1.5mm 2mm; border: 1px solid #bbb; border-radius: 1mm; white-space: pre-wrap; overflow-wrap: anywhere; }
pre code { font-size: 8.2pt; }
ol { margin: 1mm 0; padding-left: 5mm; }
.none { color: #555; font-style: italic; }
.small { font-size: 9pt; color: #333; }
`;

export function renderSheet(m) {
  const L = m.labels;
  const yesNo = m.arrival ? (m.arrival.verdict === 'accepted' ? 'Yes' : 'No, refused') : 'No arrival receipt yet';
  const rows = (pairs) => pairs.map(([k, v]) => '<tr><th>' + esc(k) + '</th><td>' + v + '</td></tr>').join('');
  const recheck = m.argv.map(shellQuote).join(' ');
  const style = STYLE;
  const csp = "default-src 'none'; style-src 'sha256-" + createHash('sha256').update(style).digest('base64') + "'; base-uri 'none'; form-action 'none'";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Evidence sheet: ${esc(L.delivery)}</title>
<style>${style}</style>
</head>
<body>
<main>
<h1>Evidence sheet: ${esc(L.delivery)}</h1>
<p class="sub">${esc(L.owner)} · site ${esc(m.site ?? 'unknown')} · ATL4S delivery package <code>atlas.delivery/v1</code></p>
<p class="verdict">Verified on arrival: ${esc(yesNo)}${m.reason ? ' (' + esc(m.reason) + ')' : ''}</p>

<h2>What was sent</h2>
<table>${rows([
    ['Capability', m.capability ? '<code>' + esc(m.capability) + '</code>' : '<span class="none">not readable</span>'],
    ['Capability revision', dg('revision', m.revision)],
    ['Package ' + m.names.package, dg('package', m.packageDigest)],
    ['Trust file ' + m.names.trust, dg('trust', m.trustDigest)],
    ...m.files.map(f => ['Release file ' + f.name, dg('file:' + f.name, f.digest)]),
  ])}</table>

<h2>Who signed, with which parameter set</h2>
<table>${rows([
    ['Package', esc(L.signer) + ': Ed25519 (pure, RFC 8032)'],
    ['Arrival receipt ' + esc(m.names.arrival ?? ''), m.arrival ? 'not signed; ' + dg('arrival', m.arrival.digest) : '<span class="none">none</span>'],
    ['Retest record', m.retest ? 'not signed; bound by its result digest' : '<span class="none">none</span>'],
  ])}</table>

<h2>Stages</h2>
<table>${m.stages.length ? rows(m.stages.map(s => [STAGES[s.stage], esc(iso(s.at_ms)) + ' <span class="small">(' + esc(s.source) + ')</span>'])) : '<tr><td class="none">No stages recorded</td></tr>'}</table>

<h2>Retest</h2>
<table>${m.retest ? rows([
    ['Result', esc(m.retest.status === 'MATCH' ? 'MATCH: both release files hash to the pinned digests' : 'MISMATCH: a release file differs from its pin')],
    ['Release archive retested', dg('target', m.retest.target)],
    ['Result digest', dg('result', m.retest.result)],
  ]) : '<tr><td class="none">Not run</td></tr>'}</table>

<h2>Re-check all of this yourself</h2>
<ol>
<li>Get the files named on this sheet${m.retest ? ', the retest record ' + esc(m.names.retest) : ''} and the key ${esc(m.names.key)} from ${esc(L.owner)} through your own channel. The sheet prints no key fingerprint.</li>
<li>Install predator-verify (<code>packages/predator-verify-py</code> in AetherAi4/Predator; Python 3.10+, no dependencies) and run:</li>
</ol>
<pre><code>predator-verify ${esc(recheck)}</code></pre>
<p>It must end <code>Verdict PASS</code>${m.arrival ? ' and print <code>Arrival … MATCH</code>. It checks at the arrival time, so a later expiry does not change the answer' : ''}. Every digest above must appear in its output.</p>
<p class="small">A PASS means the package is signed by that key, unchanged, for this site and in date at that time, and that the receipts are bound to it. It says nothing about whether the repair was the right one. Verifier's last line: <code>${esc(m.verdictLine)}</code></p>
</main>
</body>
</html>
`;
}

export async function sheetFromPaths({ package: p, trust, key, arrival, retest, labels, at }) {
  setCrypto({ subtle: webcrypto.subtle, mlDsa65: null });
  const paths = { package: p, trust, key, arrival, retest };
  const names = {};
  const bytes = {};
  for (const [role, path] of Object.entries(paths)) {
    if (!path) continue;
    names[role] = basename(path);
    if (Object.hasOwn(bytes, names[role])) throw new Error('two files are both named ' + names[role]);
    bytes[names[role]] = new Uint8Array(readFileSync(path));
  }
  const model = await sheetModel({ names, bytes, labels: JSON.parse(readFileSync(labels, 'utf8')), at });
  return { model, html: renderSheet(model) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { values } = parseArgs({ options: Object.fromEntries(['package', 'trust', 'key', 'arrival', 'retest', 'labels', 'out', 'at']
    .map(k => [k, { type: 'string' }])) });
  if (!values.package || !values.trust || !values.key || !values.labels) {
    console.error('usage: evidence-sheet.mjs --package P --trust POLICY --key PEM --labels LABELS.json [--arrival A] [--retest R] [--at MS] [--out sheet.html]');
    process.exit(2);
  }
  const { model, html } = await sheetFromPaths({ ...values, at: values.at === undefined ? undefined : Number(values.at) });
  if (values.out) writeFileSync(values.out, html);
  else process.stdout.write(html);
  console.error('evidence sheet: ' + model.verdictLine);
}
