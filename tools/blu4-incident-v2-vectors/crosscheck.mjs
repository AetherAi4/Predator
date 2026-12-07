import { createHash, webcrypto } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { memoryFs, run, setCrypto } from '../../packages/predator-verify-web/src/core.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const fromRepo = path => readFileSync(join(repo, path));
const noble = runInThisContext(fromRepo(
  'packages/predator-verify-web/vendor/ml-dsa65.noble-post-quantum-0.7.1.js').toString() + '\nPredatorMlDsa');
setCrypto({ subtle: webcrypto.subtle, mlDsa65: noble.ml_dsa65 });
const prefix = 'tools/blu4-incident-v2-vectors/';
const refusals = new Set(['budget-count-below-ceiling', 'budget-record-missing', 'budget-version-downgrade',
  'swarm-bad-admission', 'swarm-terminal-missing']);
const files = readdirSync(here).filter(name => name.endsWith('.json') &&
  !name.endsWith('trust.json') && name !== 'manifest.json');
const cases = files.map(file => {
  const name = file.slice(0, -5);
  const trust = name.startsWith('replay-') ? name + '-trust.json' :
    name.startsWith('swarm-') ? 'swarm-trust.json' : 'trust.json';
  return { name, bundle: prefix + file, trust: prefix + trust, expected: refusals.has(name) ? 1 : 0 };
});
cases.push({ name: 'historical-v1', bundle: 'tools/blu4-incident-vectors/valid/bundle.json',
  trust: 'tools/blu4-incident-vectors/trust.json', expected: 0 });
function runProcess(command, args) {
  const child = spawnSync(command, args, { cwd: repo, encoding: 'utf8' });
  if (child.error) throw child.error;
  if (child.stderr) process.stderr.write(child.stderr);
  return { code: child.status, out: child.stdout.trimEnd().split(/\r?\n/) };
}
// --python NAME picks the interpreter, as in the other cross-checks. PREDATOR_VERIFY_PYTHON still works.
const flag = process.argv.indexOf('--python');
const python = flag > -1 ? process.argv[flag + 1] : (process.env.PREDATOR_VERIFY_PYTHON ?? 'python');
const matrix = [];
for (const row of cases) {
  const args = ['blu4-incident', row.bundle, '--trust', row.trust];
  const py = runProcess(python, ['-c',
    'import sys; sys.path.insert(0,"packages/predator-verify-py"); from predator_verify.verify_core.cli import main; sys.exit(main(sys.argv[1:]))', ...args]);
  const cli = runProcess(process.execPath, ['packages/predator-verify.mjs', ...args]);
  const web = await run(args, { fs: memoryFs({
    [row.bundle]: Uint8Array.from(fromRepo(row.bundle)),
    [row.trust]: Uint8Array.from(fromRepo(row.trust)),
  }) });
  const equal = JSON.stringify(py.out) === JSON.stringify(cli.out) &&
    JSON.stringify(cli.out) === JSON.stringify(web.out);
  matrix.push({ name: row.name, expected: row.expected, python: py.code, node: cli.code, web: web.code, equal });
  if ([py.code, cli.code, web.code].some(code => code !== row.expected) || !equal) {
    process.exitCode = 1;
    process.stderr.write(JSON.stringify({ name: row.name, py, cli, web }) + '\n');
  }
}
const hashes = new Map();
const sha = value => 'sha256:' + createHash('sha256').update(value).digest('hex');
for (const { bundle, trust } of cases) {
  hashes.set(bundle, sha(fromRepo(bundle)));
  hashes.set(trust, sha(fromRepo(trust)));
}
const spec = 'docs/research/blu4-incident-bundle-v2.md';
hashes.set(spec, sha(fromRepo(spec)));
const manifest = {
  schema: 'blu4.incident-v2-vectors/v1',
  digests: Object.fromEntries([...hashes.entries()].sort(([left], [right]) => left.localeCompare(right))),
  matrix,
};
const text = JSON.stringify(manifest, null, 2) + '\n';
if (!process.exitCode && process.argv.includes('--write-manifest')) {
  writeFileSync(join(here, 'manifest.json'), text);
}
if (process.argv.includes('--check')) {
  // The manifest pins every vector, its trust file, the format note and the expected exit codes.
  // Without this the pin was written but never compared.
  if (readFileSync(join(here, 'manifest.json'), 'utf8') !== text) {
    process.exitCode = 1;
    console.error('manifest.json does not match the vectors, the format note or the results');
  }
  console.log(process.exitCode ? 'incident v2 cross-check FAIL'
    : `all ${matrix.length} cases identical in the Python shell, the Node shell and the web core; manifest current`);
} else {
  console.log(text.trimEnd());
}
