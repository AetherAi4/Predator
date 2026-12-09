#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Lane 112. Runs the predator-verify shells over every effect-cost vector (docs/research/blu4-effect-cost-v1.md:
// incident bundles v2 carrying sensor-signed blu4.effect-cost/v1 records) and requires: every file matching
// manifest.json; the Python shell printing exactly expected/<case>.txt with exit 0 for the valid bundles and 1
// for every refusal; every refusal showing at least one UNVERIFIED, MISSING or Seal FAIL line; no network address
// or trust key anywhere in the vectors; the web core (the browser page's code) printing the same bytes and exit
// code as the Python shell; and, where Node.js has ML-DSA-65, byte-identical stdout and exit codes from the Node
// shell.
//
//   node tools/blu4-effect-cost-vectors/crosscheck.mjs [--python python3] [--write-expected]
//
// The bundles are written by AETHER-PREDATOR-M scripts/blu4_lane112_vectors.py from the published fixture keys in
// tools/blu4-vectors/keys.json; ML-DSA-65 signing is randomized, so the committed set and this manifest are the
// pin. --write-expected rewrites expected/ from the Python shell and the manifest from the files; use it only
// after the bundles themselves changed.
import { createHash, generateKeyPairSync, webcrypto } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { memoryFs, run as webRun, setCrypto } from '../../packages/predator-verify-web/src/core.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const arg = name => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const python = arg('--python') ?? 'python3';
const write = process.argv.includes('--write-expected');
const rel = name => relative(root, join(here, name)).split('\\').join('/');
const sha = bytes => 'sha256:' + createHash('sha256').update(bytes).digest('hex');
let failures = 0;
const fail = message => { failures += 1; console.log('FAIL ' + message); };

function files(dir, base = dir, acc = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) files(full, base, acc);
    else acc.push(relative(base, full).split('\\').join('/'));
  }
  return acc;
}

let nodeHasMlDsa;
try {
  const [major, minor] = process.versions.node.split('.').map(Number);
  nodeHasMlDsa = (major > 24 || (major === 24 && minor >= 18)) && Boolean(generateKeyPairSync('ml-dsa-65'));
} catch {
  nodeHasMlDsa = false;
}

const cases = JSON.parse(readFileSync(join(here, 'cases.json'), 'utf8'));
const runs = [...cases.valid.map(c => ({ name: c.name, file: c.file, code: 0 })),
  ...cases.refusals.map(c => ({ name: c.name, file: c.file, code: 1 }))];
const noble = runInThisContext(readFileSync(join(root,
  'packages/predator-verify-web/vendor/ml-dsa65.noble-post-quantum-0.7.1.js')).toString() + '\nPredatorMlDsa');
setCrypto({ subtle: webcrypto.subtle, mlDsa65: noble.ml_dsa65 });
const trust = rel(cases.trust);

function run(file) {
  const args = ['blu4-incident', rel(file), '--trust', trust];
  const py = spawnSync(python, ['-I', '-c',
    'import sys; sys.path.insert(0, "tools"); from verify_core.cli import main; sys.exit(main(sys.argv[1:]))',
    ...args], { cwd: root, encoding: 'utf8' });
  const node = nodeHasMlDsa
    ? spawnSync(process.execPath, [join(root, 'tools/verify-core/predator-verify.mjs'), ...args],
      { cwd: root, encoding: 'utf8' })
    : null;
  return { py, node };
}

if (write) {
  mkdirSync(join(here, 'expected'), { recursive: true });
  for (const r of runs) writeFileSync(join(here, 'expected', r.name + '.txt'), run(r.file).py.stdout);
  const pinned = files(here).filter(f => !['manifest.json', 'crosscheck.mjs'].includes(f));
  const manifest = { schema: 'blu4.vectors-manifest/v1', contract: 'docs/research/blu4-effect-cost-v1.md',
    producer: 'AETHER-PREDATOR-M scripts/blu4_lane112_vectors.py', trust: cases.trust,
    files: Object.fromEntries(pinned.map(f => [f, sha(readFileSync(join(here, f)))])) };
  writeFileSync(join(here, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log('wrote expected/ and manifest.json');
}

const manifest = JSON.parse(readFileSync(join(here, 'manifest.json'), 'utf8'));
for (const [name, digest] of Object.entries(manifest.files)) {
  const actual = sha(readFileSync(join(here, name)));
  if (actual !== digest) fail('manifest: ' + name + ' is ' + actual + ', pinned ' + digest);
}
for (const f of files(here)) {
  if (!['manifest.json', 'crosscheck.mjs'].includes(f) && !Object.hasOwn(manifest.files, f)) fail('manifest: ' + f + ' is not pinned');
}

// No address and no key: the bundles carry names, digests, counts and times only.
const trustDoc = JSON.parse(readFileSync(join(root, trust), 'utf8'));
const keys = trustDoc.keys.flatMap(k => Object.values(k.public_keys));
for (const f of files(here).filter(f => f.endsWith('.json') && f !== 'trust.json' && f !== 'manifest.json')) {
  const text = readFileSync(join(here, f), 'utf8');
  if (/(?<![0-9.])(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?![0-9.])/.test(text)) fail(f + ': holds what reads as an IPv4 address');
  if (keys.some(k => text.includes(k)) || /PRIVATE KEY|PUBLIC KEY/.test(text)) fail(f + ': holds key material');
}

for (const r of runs) {
  const { py, node } = run(r.file);
  const args = ['blu4-incident', rel(r.file), '--trust', trust];
  const web = await webRun(args, { fs: memoryFs({ [rel(r.file)]: Uint8Array.from(readFileSync(join(root, rel(r.file)))),
    [trust]: Uint8Array.from(readFileSync(join(root, trust))) }) });
  const webText = web.out.length ? web.out.join('\n') + '\n' : '';
  if (webText !== py.stdout || web.code !== py.status) {
    fail(r.name + ': web core differs from the Python shell\n--- web (' + web.code + ')\n' + webText +
      '--- python (' + py.status + ')\n' + py.stdout + py.stderr);
    continue;
  }
  if (node && (node.stdout !== py.stdout || node.status !== py.status)) {
    fail(r.name + ': shells differ\n--- node (' + node.status + ')\n' + node.stdout + node.stderr +
      '--- python (' + py.status + ')\n' + py.stdout + py.stderr);
    continue;
  }
  if (py.status !== r.code) { fail(r.name + ': exit ' + py.status + ', expected ' + r.code + '\n' + py.stdout + py.stderr); continue; }
  const expected = readFileSync(join(here, 'expected', r.name + '.txt'), 'utf8');
  if (py.stdout !== expected) { fail(r.name + ': output differs from expected/' + r.name + '.txt'); continue; }
  const lines = py.stdout.trimEnd().split('\n');
  const flagged = lines.filter(l => /^(UNVERIFIED|MISSING) |^Seal FAIL /.test(l));
  if (r.code === 1 && flagged.length === 0) { fail(r.name + ': refused without naming a record'); continue; }
  console.log('ok   ' + r.name + ' | ' + (r.code ? flagged.length + ' flagged | ' : '') + lines.at(-1).slice(0, 60));
}
if (!nodeHasMlDsa) console.log('node shell: skipped (needs Node.js 24.18+ for ML-DSA-65); Python checked against expected/');
console.log(failures ? failures + ' failure(s)' : 'all ' + runs.length + ' runs ' +
  (nodeHasMlDsa ? 'identical in the Python shell, the Node shell and the web core, and as expected'
    : 'identical in the Python shell and the web core, and as expected'));
process.exitCode = failures ? 1 : 0;
