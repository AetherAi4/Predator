// SPDX-License-Identifier: MIT
// Lane 115 vectors: group answers and rule bindings, checked by every predator-verify shell.
//
//   node tools/blu4-answer-queue-vectors/crosscheck.mjs --check --python python
//
// Runs the Python package, the Node single file and the web core on every case in cases.json and requires the
// same output from each and the expected exit code. The valid run's blu4-why output (Python and Node; the web
// page has no why view) and every case's output are pinned in expected/. Every key is Ed25519, so this runs on
// Node 22. The vectors are written by AETHER-PREDATOR-M scripts/blu4_lane115_vectors.py; --write-expected
// rewrites expected/ from the Python shell after the shells agree.
import { createHash, webcrypto } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { memoryFs, run, setCrypto } from '../../packages/predator-verify-web/src/core.mjs';

setCrypto({ subtle: webcrypto.subtle });
const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const prefix = 'tools/blu4-answer-queue-vectors/';
const read = path => readFileSync(join(repo, path));
const trust = prefix + 'trust.json';
const chain = read(prefix + 'chain.txt').toString().trim().split('\n');
const base = chain.filter(f => !f.includes('group-answer'));
const cases = JSON.parse(read(prefix + 'cases.json'));
const rows = [];
for (const [name, c] of Object.entries(cases).sort(([a], [b]) => a.localeCompare(b))) {
  if (name === 'valid') {
    rows.push({ name: 'valid-blu4', args: ['blu4', '--trust', trust, ...chain], expect: 0, web: true });
    rows.push({ name: 'valid-why', args: ['blu4-why', '--trust', trust, ...chain], expect: 0, web: false });
  } else if (name.startsWith('bundle-')) {
    rows.push({ name, args: ['blu4-incident', prefix + c.files, '--trust', trust], expect: c.expect, web: true });
  } else {
    rows.push({ name, args: ['blu4', '--trust', trust, ...base, prefix + 'refusals/' + name + '.json'],
      expect: c.expect, web: true });
  }
}
function runProcess(command, args) {
  const child = spawnSync(command, args, { cwd: repo, encoding: 'utf8' });
  if (child.error) throw child.error;
  if (child.stderr) process.stderr.write(child.stderr);
  return { code: child.status, out: child.stdout.trimEnd().split(/\r?\n/) };
}
const flag = process.argv.indexOf('--python');
const python = flag > -1 ? process.argv[flag + 1] : (process.env.PREDATOR_VERIFY_PYTHON ?? 'python');
const write = process.argv.includes('--write-expected');
const results = [];
for (const row of rows) {
  const py = runProcess(python, ['-c',
    'import sys; sys.path.insert(0,"packages/predator-verify-py"); from predator_verify.verify_core.cli import main; sys.exit(main(sys.argv[1:]))',
    ...row.args]);
  const cli = runProcess(process.execPath, ['packages/predator-verify.mjs', ...row.args]);
  const files = Object.fromEntries(row.args.filter(a => a.endsWith('.json')).map(a => [a, Uint8Array.from(read(a))]));
  const web = row.web ? await run(row.args, { fs: memoryFs(files) }) : null;
  const same = JSON.stringify(py.out) === JSON.stringify(cli.out) && (web === null ||
    JSON.stringify(cli.out) === JSON.stringify(web.out));
  const codes = [py.code, cli.code, ...(web ? [web.code] : [])];
  const text = py.out.join('\n') + '\n';
  const golden = prefix + 'expected/' + row.name + '.txt';
  if (write && same && codes.every(code => code === row.expect)) {
    mkdirSync(join(repo, prefix, 'expected'), { recursive: true });
    writeFileSync(join(repo, golden), text);
  }
  let pinned = false;
  try { pinned = read(golden).toString() === text; } catch { pinned = false; }
  results.push({ name: row.name, expect: row.expect, python: py.code, node: cli.code, web: web ? web.code : 'n/a',
    same, pinned, sha256: 'sha256:' + createHash('sha256').update(text).digest('hex') });
  if (!same || !pinned || codes.some(code => code !== row.expect)) {
    process.exitCode = 1;
    process.stderr.write(JSON.stringify({ name: row.name, py, cli, web }) + '\n');
  }
}
console.log(JSON.stringify(results, null, 1));
console.log(process.exitCode ? 'group answer cross-check FAIL'
  : `all ${results.length} cases identical in every shell that reads them, with the expected exit codes; expected/ current`);
