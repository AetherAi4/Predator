// SPDX-License-Identifier: MIT
// Builds field-check.html: one self-contained file that runs from removable media. It holds the predator-verify
// browser core (packages/predator-verify-web/src/core.mjs), the field-check page around it, the Lane 160 vectors for
// its self-test, and a Content-Security-Policy that allows only this file's own script and style, by hash.
//
//   node packages/predator-field-check/build.mjs           # build, and record the checksum
//   node packages/predator-field-check/build.mjs --check   # rebuild and fail on any byte difference
//
// The page records the Predator commit it was built from. Uncommitted inputs mark it "+dirty".
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const OUT = join(here, 'field-check.html');
const SUMS = join(here, '..', 'SHA256SUMS.txt');
const SUMS_NAME = 'predator-field-check/field-check.html';

const sha256 = bytes => createHash('sha256').update(bytes).digest();
const hex = bytes => sha256(bytes).toString('hex');
const read = rel => readFileSync(join(repo, ...rel.split('/')));
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();

function listFiles(dir, base = dir, acc = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) listFiles(full, base, acc);
    else acc.push(relative(base, full).split('\\').join('/'));
  }
  return acc;
}

const VECTORS = 'tools/atl4s-field-vectors';
const inputs = ['packages/predator-field-check/src', 'packages/predator-field-check/build.mjs',
  'packages/predator-verify-web/src/core.mjs', VECTORS];

function sourceCommit() {
  const commit = git('rev-parse', 'HEAD');
  return git('status', '--porcelain', '--', ...inputs) ? commit + '+dirty' : commit;
}

export function build(commit) {
  if (!/^[0-9a-f]{40}(\+dirty)?$/.test(commit)) throw new Error('not a commit: ' + commit);
  const vectors = {};
  for (const rel of listFiles(join(repo, VECTORS))) {
    if (/^(valid|refusals|trust)\//.test(rel)) vectors[rel] = read(VECTORS + '/' + rel).toString('base64');
  }
  const { cases } = JSON.parse(read(VECTORS + '/cases.json'));
  const core = read('packages/predator-verify-web/src/core.mjs').toString('utf8')
    .replace(/^export (?=(?:async function|function|const|let|class) )/gm, '');
  if (/^\s*(?:export|import)\b/m.test(core)) throw new Error('core.mjs still has an import or export after stripping');
  const app = read('packages/predator-field-check/src/app.mjs').toString('utf8');
  const json = v => JSON.stringify(v).replace(/</g, '\\u003c');
  const script = '\n(() => {\n\'use strict\';\n' + core + '\nconst BUILD = ' + json({ commit }) +
    ';\nconst DATA = ' + json({ vectors, cases }) + ';\n' + app + '})();\n';
  const style = '\n' + read('packages/predator-field-check/src/page.css').toString('utf8');
  for (const [name, text] of [['script', script], ['style', style]]) {
    if (/<\/(script|style)|<!--/i.test(text)) throw new Error(name + ' contains a sequence that would end its tag early');
  }
  const b64hash = text => "'sha256-" + sha256(Buffer.from(text, 'utf8')).toString('base64') + "'";
  const csp = [
    "default-src 'none'",
    'script-src ' + b64hash(script),
    'style-src ' + b64hash(style),
    'img-src data:',
    "connect-src 'none'",
    "font-src 'none'",
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "worker-src 'none'",
    "manifest-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
  const template = read('packages/predator-field-check/src/page.html').toString('utf8');
  const parts = template.split(/@@(CSP|STYLE|SCRIPT)@@/);
  if (parts.length !== 7) throw new Error('page.html must hold each placeholder once');
  const fill = { CSP: csp, STYLE: style, SCRIPT: script };
  return Buffer.from(parts.map((p, i) => (i % 2 ? fill[p] : p)).join(''), 'utf8');
}

function sumsWith(digest) {
  const prior = readFileSync(SUMS, 'utf8').split('\n').filter(l => l && !l.endsWith('  ' + SUMS_NAME));
  return [...prior, digest + '  ' + SUMS_NAME].sort().join('\n') + '\n';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const committed = readFileSync(OUT);
    const m = /const BUILD = \{"commit":"([^"]+)"/.exec(committed.toString('utf8'));
    if (!m) throw new Error('no build record in ' + OUT);
    const rebuilt = build(m[1]);
    const sumsOk = readFileSync(SUMS, 'utf8') === sumsWith(hex(committed));
    console.log('built from ' + m[1]);
    console.log('rebuild ' + (rebuilt.equals(committed) ? 'MATCH' : 'MISMATCH') + ', SHA256SUMS ' + (sumsOk ? 'MATCH' : 'MISMATCH'));
    process.exitCode = rebuilt.equals(committed) && sumsOk ? 0 : 1;
  } else {
    const commit = sourceCommit();
    const page = build(commit);
    writeFileSync(OUT, page);
    writeFileSync(SUMS, sumsWith(hex(page)));
    console.log('wrote ' + relative(repo, OUT) + ' (' + page.length + ' bytes) from ' + commit + ', sha256 ' + hex(page));
  }
}
