#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Lane 160. Writes the ATL4S field-check vectors: atlas.delivery/v1 packages and atlas.delivery-local-policy/v1 trust
// files (the merged AETHER-ATLAS formats), atlas.delivery-arrival/v1 receipts and atlas.delivery-result/v1 retest
// records, and cases.json, which records what `predator-verify delivery` prints for each case.
//
//   node tools/atl4s-field-vectors/generate.mjs           # write every file; cases.json output comes from the Python shell
//   node tools/atl4s-field-vectors/generate.mjs --check   # rebuild in memory and fail on any byte difference
//
// Ed25519 is deterministic and the keys come from the fixed public seeds below, so every file reproduces byte for
// byte. These are fixture keys: never enroll them anywhere.
import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const check = process.argv.includes('--check');
const python = process.argv.includes('--python') ? process.argv[process.argv.indexOf('--python') + 1] : 'python3';

export const SEEDS = { operator: '11'.repeat(32), other: '22'.repeat(32) };
export const AT = 1796346000000; // 2026-12-04T01:00:00Z, the time every case is checked at
const LATER = 1830297600; // 2028-01-01T00:00:00Z
const EARLIER = 1790000000; // 2026-09-21T14:13:20Z, before AT
const CHECKER = 'predator-field-check ' + '0'.repeat(40);

const sha = bytes => 'sha256:' + createHash('sha256').update(bytes).digest('hex');
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const canonical = v => (Array.isArray(v) ? '[' + v.map(canonical).join(',') + ']'
  : isObject(v) ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}'
    : JSON.stringify(v));
const bytes = v => Buffer.from(canonical(v), 'ascii');
const keyOf = seed => createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'),
  Buffer.from(seed, 'hex')]), format: 'der', type: 'pkcs8' });
const pem = seed => createPublicKey(keyOf(seed)).export({ type: 'spki', format: 'pem' });
const signed = (manifest, seed) => ({ manifest, signature: sign(null, bytes(manifest), keyOf(seed)).toString('hex') });

const files = {};
const put = (name, value) => { files[name] = Buffer.isBuffer(value) ? value : Buffer.from(value); };

const manifest = (over = {}) => ({
  schema: 'atlas.delivery/v1',
  operation: 'verify-release-zip-sha256/v1',
  audience: 'site-a',
  evidence_kind: 'synthetic',
  capability_id: 'atlas.package-manifest-integrity:' + '3'.repeat(64),
  capability_revision: sha('fixture capability revision 1'),
  trust_receipt: sha('fixture trust receipt'),
  source_verifier: sha('fixture source verifier'),
  expected_files: { 'MANIFEST.json': sha('fixture manifest bytes'), 'release.tar': sha('fixture release bytes') },
  expires_at: LATER,
  max_archive_bytes: 1048576,
  ...over,
});
const policy = (over = {}) => ({
  schema: 'atlas.delivery-local-policy/v1', audience: 'site-a', evidence_kind: 'synthetic', expires_at: LATER,
  max_archive_bytes: 1048576, revoked_revisions: [], ...over,
});

put('trust/atlas.pub', pem(SEEDS.operator));
put('trust/policy.json', bytes(policy()));
put('trust/policy-expired.json', bytes(policy({ expires_at: EARLIER })));
put('trust/policy-site-b.json', bytes(policy({ audience: 'site-b' })));
put('trust/policy-revoked.json', bytes(policy({ revoked_revisions: [manifest().capability_revision] })));
put('trust/policy-historical.json', bytes(policy({ evidence_kind: 'historical' })));
put('trust/other.pub', pem(SEEDS.other));

const good = signed(manifest(), SEEDS.operator);
put('valid/package.json', bytes(good));
const tampered = structuredClone(good);
tampered.manifest.expected_files['release.tar'] = sha('a different release');
put('refusals/tampered.json', bytes(tampered));
put('refusals/other-site.json', bytes(signed(manifest({ audience: 'site-b' }), SEEDS.operator)));
put('refusals/expired-package.json', bytes(signed(manifest({ expires_at: EARLIER }), SEEDS.operator)));
put('refusals/other-key.json', bytes(signed(manifest(), SEEDS.other)));
put('refusals/noncanonical.json', Buffer.from(JSON.stringify(good, null, 1)));
put('refusals/unknown-member.json', bytes({ ...good, note: 'x' }));

// The retest record, as `atlas-delivery check` prints it after an approved apply.
const jdigest = v => sha(bytes(v));
function result(observed) {
  const m = good.manifest;
  const planBody = { schema: 'atlas.delivery-plan/v1', operation: m.operation, package_digest: sha(files['valid/package.json']),
    policy_digest: sha(files['trust/policy.json']), target_digest: sha('fixture release archive'),
    file_sizes: { 'MANIFEST.json': 512, 'release.tar': 40960 } };
  const plan = { ...planBody, plan_digest: jdigest(planBody) };
  const comparisons = Object.keys(m.expected_files).sort().map(file => ({ file, expected: m.expected_files[file],
    observed: observed[file] ?? m.expected_files[file], matches: (observed[file] ?? m.expected_files[file]) === m.expected_files[file] }));
  const body = { schema: 'atlas.delivery-result/v1', operation: m.operation, capability_revision: m.capability_revision, plan,
    status: comparisons.every(c => c.matches) ? 'MATCH' : 'MISMATCH', comparisons };
  return { ...body, result_digest: jdigest(body) };
}
put('valid/result-match.json', canonical(result({})) + '\n');
put('valid/result-mismatch.json', canonical(result({ 'release.tar': sha('what the retest saw') })) + '\n');
const forged = result({});
forged.status = 'MISMATCH';
put('refusals/result-status-forged.json', canonical(forged) + '\n');

const arrival = over => bytes({ schema: 'atlas.delivery-arrival/v1', checked_at_ms: AT, checker: CHECKER, verdict: 'accepted',
  reason: null, site: 'site-a', package_digest: sha(files['valid/package.json']), trust_digest: sha(files['trust/policy.json']),
  key_fingerprint: sha(createPublicKey(keyOf(SEEDS.operator)).export({ type: 'spki', format: 'der' })),
  capability_revision: good.manifest.capability_revision, ...over });
put('valid/arrival-accepted.json', arrival({}));
put('valid/arrival-refused.json', arrival({ verdict: 'refused', reason: 'the package signature does not verify under the trusted key',
  package_digest: sha(files['refusals/tampered.json']) }));
put('refusals/arrival-wrong-package.json', arrival({ package_digest: sha(files['refusals/other-site.json']) }));

const at = ['--at', String(AT)];
const base = (pkg, pol = 'trust/policy.json', key = 'trust/atlas.pub') => ['delivery', pkg, '--trust', pol, '--trusted-key', key];
const plan = [
  { name: 'genuine', argv: [...base('valid/package.json'), ...at] },
  { name: 'genuine-with-arrival-and-retest', argv: base('valid/package.json').toSpliced(2, 0, 'valid/arrival-accepted.json', 'valid/result-match.json') },
  { name: 'retest-mismatch-is-reported', argv: [...base('valid/package.json').toSpliced(2, 0, 'valid/result-mismatch.json'), ...at] },
  { name: 'tampered', argv: [...base('refusals/tampered.json'), ...at] },
  { name: 'other-site', argv: [...base('refusals/other-site.json'), ...at] },
  { name: 'trust-file-for-another-site', argv: [...base('valid/package.json', 'trust/policy-site-b.json'), ...at] },
  { name: 'expired-trust-file', argv: [...base('valid/package.json', 'trust/policy-expired.json'), ...at] },
  { name: 'expired-package', argv: [...base('refusals/expired-package.json'), ...at] },
  { name: 'signed-by-another-key', argv: [...base('refusals/other-key.json'), ...at] },
  { name: 'wrong-trusted-key', argv: [...base('valid/package.json', 'trust/policy.json', 'trust/other.pub'), ...at] },
  { name: 'revoked', argv: [...base('valid/package.json', 'trust/policy-revoked.json'), ...at] },
  { name: 'evidence-kind', argv: [...base('valid/package.json', 'trust/policy-historical.json'), ...at] },
  { name: 'noncanonical', argv: [...base('refusals/noncanonical.json'), ...at] },
  { name: 'unknown-member', argv: [...base('refusals/unknown-member.json'), ...at] },
  { name: 'refused-arrival-reproduces', argv: base('refusals/tampered.json').toSpliced(2, 0, 'valid/arrival-refused.json') },
  { name: 'arrival-for-another-package', argv: base('valid/package.json').toSpliced(2, 0, 'refusals/arrival-wrong-package.json') },
  { name: 'retest-status-forged', argv: [...base('valid/package.json').toSpliced(2, 0, 'refusals/result-status-forged.json'), ...at] },
  { name: 'retest-not-checked-after-refusal', argv: [...base('refusals/tampered.json').toSpliced(2, 0, 'valid/result-match.json'), ...at] },
];

function listFiles(dir, base = dir, acc = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) listFiles(full, base, acc);
    else acc.push(relative(base, full).split('\\').join('/'));
  }
  return acc;
}

export function pythonRun(argv, cwd = here) {
  const py = spawnSync(python, ['-I', '-c', 'import sys; sys.path.insert(0, sys.argv.pop(1)); from verify_core.cli import main; ' +
    'sys.exit(main(sys.argv[1:]))', join(root, 'tools'), ...argv], { cwd, encoding: 'utf8' });
  if (py.error) throw py.error;
  return { exit: py.status, out: py.stdout.split('\n').slice(0, -1) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let bad = 0;
  for (const [name, data] of Object.entries(files)) {
    const path = join(here, name);
    if (check) {
      let now = null;
      try { now = readFileSync(path); } catch { /* missing */ }
      if (!now || !now.equals(data)) { bad += 1; console.log('DIFFERS ' + name); }
    } else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, data);
    }
  }
  const committed = listFiles(here).filter(f => !['generate.mjs', 'crosscheck.mjs', 'cases.json', 'manifest.json'].includes(f));
  for (const f of committed) if (!(f in files)) { bad += 1; console.log('NOT GENERATED ' + f); }
  if (!check) {
    const cases = plan.map(c => ({ ...c, ...pythonRun(c.argv) }));
    writeFileSync(join(here, 'cases.json'), JSON.stringify({ schema: 'atl4s.field-vectors/v1',
      contract: 'docs/research/atl4s-field-arrival-v1.md', cwd: 'tools/atl4s-field-vectors', cases }, null, 2) + '\n');
    const manifest = Object.fromEntries(Object.keys(files).sort().map(f => [f, sha(files[f])]));
    writeFileSync(join(here, 'manifest.json'), JSON.stringify({ schema: 'atl4s.field-vectors-manifest/v1', files: manifest }, null, 2) + '\n');
    console.log('wrote ' + Object.keys(files).length + ' files and ' + cases.length + ' cases');
  } else {
    console.log(bad ? 'generate --check: ' + bad + ' difference(s)' : 'generate --check: every file reproduces byte for byte');
    process.exitCode = bad ? 1 : 0;
  }
}
