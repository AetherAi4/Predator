// SPDX-License-Identifier: MIT
// Lane 186b: every signed-target vector (real study-mission runs and operator records, changed one way
// each) through the Python shell, the Node shell and the browser core.
// Fails on any difference in output or exit code between the shells, or on an exit code, verdict line or named
// line other than the ones cases.json gives.
//   node tools/signed-target-vectors/crosscheck.mjs [--python python3] [--check | --write-manifest]
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { memoryFs, run, setCrypto } from '../../packages/predator-verify-web/src/core.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
setCrypto({ subtle: webcrypto.subtle, mlDsa65: null }); // a mission chain and an operator record carry no ML-DSA-65 signature

const spec = JSON.parse(readFileSync(join(here, 'cases.json'), 'utf8'));
const flag = process.argv.indexOf('--python');
const python = flag > -1 ? process.argv[flag + 1] : (process.env.PREDATOR_VERIFY_PYTHON ?? 'python');

function listFiles(dir, acc = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) listFiles(full, acc);
    else acc.push(relative(here, full).split('\\').join('/'));
  }
  return acc;
}
const vectorFiles = listFiles(here).filter(f => f !== 'manifest.json' && f !== 'crosscheck.mjs');
const fsFiles = {};
for (const f of vectorFiles) fsFiles[f] = Uint8Array.from(readFileSync(join(here, f)));

function runProcess(command, args) {
  const child = spawnSync(command, args, { cwd: here, encoding: 'utf8' });
  if (child.error) throw child.error;
  return { code: child.status, out: child.stdout.trimEnd().split(/\r?\n/) };
}

const matrix = [];
for (const row of spec.cases) {
  const py = runProcess(python, ['-c',
    'import sys; sys.path.insert(0, sys.argv[1]); from tools.verify_core.cli import main; sys.exit(main(sys.argv[2:]))',
    repo, ...row.argv]);
  const node = runProcess(process.execPath, [join(repo, 'tools/verify-core/predator-verify.mjs'), ...row.argv]);
  const web = await run(row.argv, { fs: memoryFs(fsFiles) });
  const equal = JSON.stringify(py.out) === JSON.stringify(node.out) && JSON.stringify(node.out) === JSON.stringify(web.out);
  const lastOk = [py, node, web].every(r => r.out.at(-1) === row.last && (row.line === null || r.out.includes(row.line)));
  matrix.push({ name: row.name, expected: row.exit, python: py.code, node: node.code, web: web.code, equal,
    last: node.out.at(-1) });
  if ([py.code, node.code, web.code].some(code => code !== row.exit) || !equal || !lastOk) {
    process.exitCode = 1;
    process.stderr.write(JSON.stringify({ name: row.name, py, node, web }) + '\n');
  }
}
const sha = value => 'sha256:' + createHash('sha256').update(value).digest('hex');
const pinned = [...vectorFiles.map(f => 'tools/signed-target-vectors/' + f), 'docs/research/r4d-signed-target-v1.md'].sort();
const manifest = {
  schema: 'predator.signed-target-vectors-manifest/v1',
  producer: 'AETHER-PREDATOR-M scripts/study_target_vectors.py',
  digests: Object.fromEntries(pinned.map(f => [f, sha(readFileSync(join(repo, f)))])),
  matrix,
};
const text = JSON.stringify(manifest, null, 2) + '\n';
if (!process.exitCode && process.argv.includes('--write-manifest')) writeFileSync(join(here, 'manifest.json'), text);
if (process.argv.includes('--check') && readFileSync(join(here, 'manifest.json'), 'utf8') !== text) {
  process.exitCode = 1;
  console.error('manifest.json does not match the vectors, the format note or the results');
}
console.log(process.exitCode ? 'signed target vectors cross-check FAIL'
  : `all ${matrix.length} cases identical in the Python shell, the Node shell and the web core`);
