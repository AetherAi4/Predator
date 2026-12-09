// SPDX-License-Identifier: MIT
// Lane 113: every signed stop record vector through the Python shell, the Node shell and the browser core.
// Fails on any difference in output or exit code, or on an exit code other than the one cases.json implies.
//   node tools/blu4-stop-vectors/crosscheck.mjs [--python python3] [--check | --write-manifest]
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { memoryFs, run, setCrypto } from '../../packages/predator-verify-web/src/core.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const prefix = 'tools/blu4-stop-vectors/';
const fromRepo = path => readFileSync(join(repo, path));
const noble = runInThisContext(fromRepo(
  'packages/predator-verify-web/vendor/ml-dsa65.noble-post-quantum-0.7.1.js').toString() + '\nPredatorMlDsa');
setCrypto({ subtle: webcrypto.subtle, mlDsa65: noble.ml_dsa65 });

const spec = JSON.parse(readFileSync(join(here, 'cases.json'), 'utf8'));
const trust = prefix + spec.trust;
const cases = [];
for (const file of spec.bundles.valid) cases.push({ name: file, args: ['blu4-incident', prefix + file], expected: 0 });
for (const r of spec.bundles.refusals) cases.push({ name: r.name, args: ['blu4-incident', prefix + r.file], expected: 1 });
for (const key of ['ladder', 'route']) {
  cases.push({ name: key, args: ['blu4', ...spec[key].valid.map(f => prefix + f)], expected: 0 });
  for (const r of spec[key].refusals) cases.push({ name: r.name, args: ['blu4', ...r.files.map(f => prefix + f)], expected: 1 });
}

function runProcess(command, args) {
  const child = spawnSync(command, args, { cwd: repo, encoding: 'utf8' });
  if (child.error) throw child.error;
  if (child.stderr) process.stderr.write(child.stderr);
  return { code: child.status, out: child.stdout.trimEnd().split(/\r?\n/) };
}
const flag = process.argv.indexOf('--python');
const python = flag > -1 ? process.argv[flag + 1] : (process.env.PREDATOR_VERIFY_PYTHON ?? 'python');
const matrix = [];
const files = new Set([trust]);
for (const row of cases) {
  const args = [...row.args, '--trust', trust];
  for (const a of row.args.slice(1)) files.add(a);
  const py = runProcess(python, ['-c',
    'import sys; sys.path.insert(0,"packages/predator-verify-py"); from predator_verify.verify_core.cli import main; sys.exit(main(sys.argv[1:]))', ...args]);
  const node = runProcess(process.execPath, ['tools/verify-core/predator-verify.mjs', ...args]);
  const fs = {};
  for (const f of [...row.args.slice(1), trust]) fs[f] = Uint8Array.from(fromRepo(f));
  const web = await run(args, { fs: memoryFs(fs) });
  const equal = JSON.stringify(py.out) === JSON.stringify(node.out) && JSON.stringify(node.out) === JSON.stringify(web.out);
  matrix.push({ name: row.name, expected: row.expected, python: py.code, node: node.code, web: web.code, equal });
  if ([py.code, node.code, web.code].some(code => code !== row.expected) || !equal) {
    process.exitCode = 1;
    process.stderr.write(JSON.stringify({ name: row.name, py, node, web }) + '\n');
  }
}
const sha = value => 'sha256:' + createHash('sha256').update(value).digest('hex');
const pinned = [...files, prefix + 'cases.json', 'docs/research/blu4-stop-records-v1.md'].sort();
const manifest = {
  schema: 'blu4.stop-vectors/v1',
  producer: 'AETHER-PREDATOR-M scripts/blu4_lane113_vectors.py',
  digests: Object.fromEntries(pinned.map(f => [f, sha(fromRepo(f))])),
  matrix,
};
const text = JSON.stringify(manifest, null, 2) + '\n';
if (!process.exitCode && process.argv.includes('--write-manifest')) writeFileSync(join(here, 'manifest.json'), text);
if (process.argv.includes('--check') && readFileSync(join(here, 'manifest.json'), 'utf8') !== text) {
  process.exitCode = 1;
  console.error('manifest.json does not match the vectors, the format note or the results');
}
console.log(process.exitCode ? 'stop vectors cross-check FAIL'
  : `all ${matrix.length} cases identical in the Python shell, the Node shell and the web core`);
