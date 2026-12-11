// SPDX-License-Identifier: MIT
// The field check around the predator-verify core: take the package, the trust file and the key the operator was
// handed, run `predator-verify delivery` on them in this page, and say in plain words whether the package is genuine
// and for this site. Only a yes shows the apply command. Either way the page can save an arrival receipt
// (atlas.delivery-arrival/v1) for the operator to carry back. build.mjs inlines this after the core, inside one
// function, so the names below are the core's.
/* global BUILD, DATA, run, memoryFs, setCrypto, normalizePath, sha256hex, canonicalJson, keyFromPem,
   loadDeliveryPolicy, loadDeliveryPackage, Refusal, DELIVERY_ARRIVAL, shellQuote */

const MAX_FILE = 1024 * 1024;
const $ = id => document.getElementById(id);
const DEC = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function fromBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------- what is this file? ----------

function classify(bytes) {
  let text;
  try {
    text = DEC.decode(bytes);
  } catch {
    return 'other';
  }
  if (/PRIVATE KEY-----/.test(text)) return 'private';
  if (text.trimStart().startsWith('-----BEGIN PUBLIC KEY-----')) return 'key';
  let v;
  try {
    v = JSON.parse(text);
  } catch {
    return 'other';
  }
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  if (!obj(v)) return 'other';
  if (v.schema === 'atlas.delivery-local-policy/v1') return 'trust';
  if (obj(v.manifest) && ('signature' in v)) return 'package';
  if (v.schema === DELIVERY_ARRIVAL) return 'arrival';
  return 'other';
}

const WHAT = { package: 'package', trust: 'trust file', key: 'key' };
const state = { items: [], last: null };

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function sentence(text) {
  return text.charAt(0).toUpperCase() + text.slice(1) + (/[.!?]$/.test(text) ? '' : '.');
}

// What the person in the field should do about each refusal. The reasons are the verifier's own words.
function advice(reason) {
  if (/signature does not verify/.test(reason)) {
    return 'The package was changed after it was signed, or it was signed by someone other than the key in your ' +
      'trust folder. Do not use it. Report it and ask for the package again through your own channel.';
  }
  if (/is for site/.test(reason)) {
    return 'This package was made for a different site. Do not apply it here. Check that you brought the right ' +
      'package and the right trust folder.';
  }
  if (/trust file expired/.test(reason)) {
    return 'Your trust file is out of date. Ask the operator for a current one; do not change the date on this machine.';
  }
  if (/package expired/.test(reason)) return 'The package is past its use-by time. Ask the operator for a fresh one.';
  if (/revokes/.test(reason)) return 'The operator has withdrawn this package. Do not apply it.';
  if (/evidence/.test(reason)) return 'The package and the trust file do not agree on what kind of evidence this is. Do not apply it.';
  return 'The files could not be checked as given. Do not apply anything; ask the operator for the package and trust folder again.';
}

// ---------- the check ----------

function pick(kind) {
  return state.items.filter(i => i.kind === kind);
}

async function check() {
  const box = $('result');
  box.replaceChildren();
  box.hidden = false;
  const missing = ['package', 'trust', 'key'].filter(k => pick(k).length === 0);
  const extra = ['package', 'trust', 'key'].filter(k => pick(k).length > 1);
  const priv = pick('private');
  if (priv.length) {
    box.className = 'result refused';
    box.append(el('p', 'verdict', 'Stop: that is a private key'));
    box.append(el('p', 'why', priv.map(i => i.path).join(', ') + ' holds a private key. The page did not read it and ' +
      'never needs one. Keep private keys off this media.'));
    state.last = null;
    box.focus();
    return;
  }
  if (missing.length || extra.length) {
    box.className = 'result waiting';
    const need = extra.length ? 'Give exactly one ' + extra.map(k => WHAT[k]).join(' and one ') + '.'
      : 'Still needed: ' + missing.map(k => WHAT[k] + (k === 'trust' ? ' (policy.json)' : k === 'key' ? ' (atlas.pub)' : '')).join(', ') + '.';
    box.append(el('p', 'why', need));
    box.append(el('p', 'note', 'Nothing has been checked yet, so there is no verdict and no command.'));
    state.last = null;
    return;
  }
  const [pkg, trust, key] = [pick('package')[0], pick('trust')[0], pick('key')[0]];
  const at = Date.now();
  const argv = ['delivery', pkg.path, '--trust', trust.path, '--trusted-key', key.path, '--at', String(at)];
  const fs = memoryFs({ [pkg.path]: pkg.bytes, [trust.path]: trust.bytes, [key.path]: key.bytes });
  const r = await run(argv, { fs });
  const genuine = r.code === 0;
  const failLine = r.out.find(l => / FAIL \| /.test(l));
  const reason = genuine ? null : failLine ? failLine.slice(failLine.indexOf(' FAIL | ') + 8) : 'the check did not pass';
  const arrival = await arrivalReceipt({ pkg, trust, key, at, genuine, reason });
  state.last = { genuine, arrival };

  if (genuine) {
    const site = /\| site (\S+) \|/.exec(r.out.find(l => l.includes(' PASS | ')))[1];
    box.className = 'result genuine';
    box.append(el('p', 'verdict', 'Genuine, and for this site'));
    box.append(el('p', 'why', 'Signed by the key in ' + key.path + ', unchanged since signing, made for site ' + site +
      ', and in date. You may apply it.'));
    const apply = r.out.filter(l => l.startsWith('Apply '));
    const steps = [
      ['Step 1: see the plan', 'Replace RELEASE_ARCHIVE with the path of the release archive this repairs. Nothing changes yet; it prints a plan and its plan_digest.'],
      ['Step 2: apply the approved plan', 'Read the plan first. Then run this with the same archive, and replace PLAN_DIGEST with the plan_digest step 1 printed.'],
    ];
    apply.forEach((line, i) => {
      const block = el('div', 'step');
      block.append(el('h3', '', steps[i][0]));
      const cmd = el('code', 'cmd', line.slice(line.indexOf(' | ') + 3));
      cmd.id = 'apply-' + (i + 1);
      block.append(cmd);
      block.append(el('p', 'note', steps[i][1]));
      box.append(block);
    });
  } else {
    box.className = 'result refused';
    box.append(el('p', 'verdict', 'Do not apply this package'));
    box.append(el('p', 'why', sentence(reason)));
    box.append(el('p', 'todo', advice(reason)));
  }

  const receipt = el('div', 'receipt');
  receipt.append(el('h3', '', 'Arrival receipt'));
  receipt.append(el('p', 'note', 'Save this and carry it back to the operator. It records what this check saw: the ' +
    'package and trust file digests, the verdict and the time on this machine. It is not signed; the operator ' +
    're-checks it with predator-verify delivery.'));
  const save = el('button', 'act', 'Save arrival receipt');
  save.id = 'save-receipt';
  save.type = 'button';
  save.addEventListener('click', saveReceipt);
  receipt.append(save);
  box.append(receipt);

  const more = el('details');
  more.append(el('summary', '', 'What was checked'));
  more.append(el('pre', 'lines', r.out.filter(l => !l.startsWith('Apply ')).join('\n')));
  const same = el('p', 'note');
  same.append('Same check on the command line: ', el('code', '', 'predator-verify ' + argv.map(shellQuote).join(' ')));
  more.append(same);
  box.append(more);
  box.focus();
}

async function digestOf(bytes) {
  return 'sha256:' + await sha256hex(bytes);
}

// The receipt holds what this check saw, computed the way the shells compute it, so `predator-verify delivery`
// with the same files reproduces every member (docs/research/atl4s-field-arrival-v1.md).
async function arrivalReceipt({ pkg, trust, key, at, genuine, reason }) {
  const quietly = async f => {
    try {
      return await f();
    } catch (error) {
      if (error instanceof Refusal) return null;
      throw error;
    }
  };
  const policy = await quietly(() => loadDeliveryPolicy(trust.bytes));
  const pem = policy ? await quietly(async () => {
    let text;
    try {
      text = DEC.decode(key.bytes);
    } catch {
      return null;
    }
    return keyFromPem(text);
  }) : null;
  const record = policy && pem ? await quietly(() => loadDeliveryPackage(pkg.bytes)) : null;
  const doc = {
    schema: DELIVERY_ARRIVAL,
    checked_at_ms: at,
    checker: 'predator-field-check ' + BUILD.commit,
    verdict: genuine ? 'accepted' : 'refused',
    reason,
    site: policy ? policy.audience : null,
    package_digest: policy && pem ? await digestOf(pkg.bytes) : null,
    trust_digest: await digestOf(trust.bytes),
    key_fingerprint: pem ? pem.fingerprint : null,
    capability_revision: record ? record.manifest.capability_revision : null,
  };
  return canonicalJson(doc);
}

function saveReceipt() {
  if (!state.last) return;
  const doc = JSON.parse(state.last.arrival);
  const stamp = new Date(doc.checked_at_ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const name = 'arrival-' + (doc.site || 'unknown-site').replace(/[^A-Za-z0-9._-]/g, '_') + '-' + stamp + '.json';
  const url = URL.createObjectURL(new Blob([state.last.arrival], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- reading what was given ----------

async function readEntry(entry, acc) {
  if (entry.isFile) {
    const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
    acc.push({ path: normalizePath(entry.fullPath), file });
  } else if (entry.isDirectory) {
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
      if (!batch.length) break;
      for (const e of batch) await readEntry(e, acc);
    }
  }
}

async function load(records) {
  const items = [];
  for (const { path, file } of records) {
    const p = normalizePath(path) || file.name;
    if (file.size > MAX_FILE) {
      items.push({ path: p, kind: 'other' });
      continue;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = classify(bytes);
    // A private key is never kept, not even in memory for this check.
    items.push(kind === 'private' ? { path: p, kind } : { path: p, kind, bytes });
  }
  // A new package, trust file or key replaces the one given before, so files can be given one at a time.
  const kept = state.items.filter(old => !items.some(n => n.kind === old.kind && ['package', 'trust', 'key'].includes(n.kind)));
  state.items = [...kept.filter(i => i.kind !== 'private'), ...items].filter(i => ['package', 'trust', 'key', 'private'].includes(i.kind));
  const have = $('have');
  have.replaceChildren();
  const list = el('ul');
  for (const k of ['package', 'trust', 'key']) {
    const got = pick(k);
    list.append(el('li', '', WHAT[k] + ': ' + (got.length ? got.map(i => i.path).join(', ') : 'not yet')));
  }
  const ignored = items.filter(i => !['package', 'trust', 'key', 'private'].includes(i.kind));
  if (ignored.length) list.append(el('li', '', 'not used: ' + ignored.map(i => i.path).join(', ')));
  have.append(list);
  await check();
}

// ---------- self-test: the recorded field-check cases, run in this page ----------

async function selfTest() {
  const fs = memoryFs(Object.fromEntries(Object.entries(DATA.vectors).map(([k, v]) => [k, fromBase64(v)])));
  const out = [];
  let ok = 0;
  for (const c of DATA.cases) {
    const r = await run(c.argv, { fs });
    const same = r.code === c.exit && r.out.join('\n') === c.out.join('\n');
    if (same) ok += 1;
    out.push((same ? 'ok ' : 'MISMATCH ') + c.name);
  }
  const pass = ok === DATA.cases.length;
  out.push('Cases ' + ok + '/' + DATA.cases.length, 'Built from AetherAi4/Predator ' + BUILD.commit,
    pass ? 'Self-test PASS' : 'Self-test FAIL');
  return { pass, out, ok, total: DATA.cases.length };
}

// ---------- start ----------

async function ed25519Works() {
  try {
    const der = fromBase64('MCowBQYDK2VwAyEAP9ya4Yf/ko8sXuVIcCh+EvFvdcsXSXzT6cp2K6a/rz0=');
    await crypto.subtle.importKey('spki', der, { name: 'Ed25519' }, false, ['verify']);
    return true;
  } catch {
    return false;
  }
}

async function start() {
  setCrypto({ subtle: crypto.subtle, mlDsa65: null });
  $('build').textContent = BUILD.commit;
  $('case-count').textContent = String(DATA.cases.length);
  window.predatorFieldCheck = { selfTest, build: BUILD, receipt: () => (state.last ? state.last.arrival : null) };
  if (!globalThis.crypto || !crypto.subtle || !(await ed25519Works())) {
    $('unsupported').hidden = false;
    $('drop').hidden = true;
    document.body.dataset.ready = 'unsupported';
    return;
  }
  const zone = $('drop');
  zone.addEventListener('dragover', e => {
    e.preventDefault();
    zone.classList.add('over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', async e => {
    e.preventDefault();
    zone.classList.remove('over');
    const records = [];
    const entries = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    if (entries.length) for (const entry of entries) await readEntry(entry, records);
    else for (const f of e.dataTransfer.files) records.push({ path: f.name, file: f });
    await load(records);
  });
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => e.preventDefault());
  for (const id of ['files', 'folder']) {
    $(id).addEventListener('change', async e => {
      const records = [...e.target.files].map(f => ({ path: f.webkitRelativePath || f.name, file: f }));
      e.target.value = '';
      await load(records);
    });
  }
  $('selftest').addEventListener('click', async () => {
    const box = $('selftest-out');
    box.hidden = false;
    box.textContent = 'Running…';
    const r = await selfTest();
    box.textContent = r.out.slice(-3).join('\n');
  });
  document.body.dataset.ready = 'yes';
}

start();
