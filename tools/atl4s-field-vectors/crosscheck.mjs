#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Lane 160. Runs `predator-verify delivery` over every field-check vector in the Python shell, the Node shell and the
// web core (the code inside the browser page and the field check), and requires all three to print exactly what
// cases.json records, with the recorded exit code. Also requires every file to match manifest.json and to
// reproduce from generate.mjs, and that no refusal prints an apply command.
//
//   node tools/atl4s-field-vectors/crosscheck.mjs [--python python3]
//
// Ed25519 only, so it runs on Node 22 and 24 alike.
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { memoryFs, run as webRun, setCrypto } from '../../packages/predator-verify-web/src/core.mjs';
import { pythonRun } from './generate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const sha = bytes => 'sha256:' + createHash('sha256').update(bytes).digest('hex');
let failures = 0;
const fail = message => { failures += 1; console.log('FAIL ' + message); };

function listFiles(dir, base = dir, acc = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) listFiles(full, base, acc);
    else acc.push(relative(base, full).split('\\').join('/'));
  }
  return acc;
}

const gen = spawnSync(process.execPath, [join(here, 'generate.mjs'), '--check'], { encoding: 'utf8' });
if (gen.status !== 0) fail('generate.mjs --check: ' + gen.stdout.trim());

const manifest = JSON.parse(readFileSync(join(here, 'manifest.json'), 'utf8'));
const pinned = listFiles(here).filter(f => !['generate.mjs', 'crosscheck.mjs', 'cases.json', 'manifest.json'].includes(f));
for (const f of pinned) {
  if (!Object.hasOwn(manifest.files, f)) fail('manifest: ' + f + ' is not pinned');
  else if (sha(readFileSync(join(here, f))) !== manifest.files[f]) fail('manifest: ' + f + ' differs from its pin');
}

setCrypto({ subtle: webcrypto.subtle, mlDsa65: null });
const files = Object.fromEntries(pinned.map(f => [f, new Uint8Array(readFileSync(join(here, f)))]));
const { cases } = JSON.parse(readFileSync(join(here, 'cases.json'), 'utf8'));
const same = (label, name, got, want) => {
  if (got.exit !== want.exit || got.out.join('\n') !== want.out.join('\n')) {
    const at = got.out.findIndex((l, i) => l !== want.out[i]);
    fail(name + ': ' + label + ' exit ' + got.exit + ' (want ' + want.exit + '), first differing line ' + at + ': ' +
      JSON.stringify(got.out[at]) + ' vs ' + JSON.stringify(want.out[at]));
    return false;
  }
  return true;
};
for (const c of cases) {
  const py = pythonRun(c.argv);
  const node = spawnSync(process.execPath, [join(root, 'tools/verify-core/predator-verify.mjs'), ...c.argv], { cwd: here, encoding: 'utf8' });
  const web = await webRun(c.argv, { fs: memoryFs(files) });
  const ok = [same('python', c.name, py, c),
    same('node', c.name, { exit: node.status, out: node.stdout.split('\n').slice(0, -1) }, c),
    same('web core', c.name, { exit: web.code, out: web.out }, c)].every(Boolean);
  if (c.exit !== 0 && c.out.some(l => l.startsWith('Apply '))) fail(c.name + ': a refusal printed an apply command');
  if (c.exit === 0 && !c.out.some(l => l.startsWith('Apply 2 | atlas-delivery check '))) fail(c.name + ': a pass printed no apply command');
  console.log((ok ? 'ok ' : 'MISMATCH ') + c.name);
}
console.log(failures ? 'crosscheck: ' + failures + ' failure(s)' : 'crosscheck: ' + cases.length + ' cases identical in Python, Node and the web core');
process.exitCode = failures ? 1 : 0;
