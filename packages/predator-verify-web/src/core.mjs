// SPDX-License-Identifier: MIT
// predator-verify, browser port. Same rules and the same output lines as the Node shell in
// tools/verify-core/predator-verify.mjs and the Python shell in tools/verify_core/; see
// tools/verify-core/SPEC.md. Change a rule there first, then here, and rerun the page tests.
//
// Differences from the shells, all forced by the browser:
// - Files come from a virtual file system (`fs` below) built from what the reader dropped.
// - Ed25519 is the browser's own crypto.subtle; ML-DSA-65 is the vendored pure-JS bundle.
// - `repo --staged` needs git, so the page refuses it.
// No network code lives in this file. The page's Content-Security-Policy forbids it anyway.

export const CORE_VERSION = '0.1.0';
export const PORT_OF = 'tools/verify-core/predator-verify.mjs';

const MAX_DEPTH = 64;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const SIG_HEX = /^[0-9a-fA-F]{128}$/;
const SPKI_PREFIX = hexToBytes('302a300506032b6570032100');
const P = (1n << 255n) - 19n;
const L = (1n << 252n) + 27742317777372353535851937790883648493n;
const LEGACY = 'legacy-ed25519';
const ALG = 'ed25519';
const ATLAS_SCHEMA = 'atlas.delivery-client-receipt/v1';
const LINK_SCHEMA = 'predator.chain-link/v1';
export const TRUST_SCHEMA = 'predator.trusted-keys/v1';
export const LEGACY_REASON = 'legacy Ed25519 receipt without an alg label; pass --legacy-ed25519 to accept it';
const PASS_NOTE = 'Verdict PASS (integrity only: signatures and chain links verify under the trusted keys)';

// ---------- the two crypto providers, set once by the page or a test ----------

let SUBTLE = null;
let ML_DSA_65 = null;
export function setCrypto({ subtle, mlDsa65 }) {
  SUBTLE = subtle;
  ML_DSA_65 = mlDsa65;
}

// ---------- bytes ----------

const ENC = new TextEncoder();
const utf8 = text => ENC.encode(text);

export function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function bytesToHex(bytes) {
  let s = '';
  for (const b of bytes) s += b.toString(16).padStart(2, '0');
  return s;
}

function concatBytes(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

export async function sha256hex(bytes) {
  return bytesToHex(new Uint8Array(await SUBTLE.digest('SHA-256', bytes)));
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

// Decodes like Node's Buffer.from(text, 'base64' | 'base64url'): padding ends the data, trailing
// bits that do not fill a byte are dropped. Callers validate the alphabet first.
function b64decode(text, alphabet) {
  const out = [];
  let bits = 0;
  let value = 0;
  for (const ch of text) {
    if (ch === '=') break;
    const v = alphabet.indexOf(ch);
    if (v < 0) continue;
    value = (value << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

function b64urlEncode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2;
    for (let j = 0; j < chars; j += 1) s += B64URL[(n >> (18 - 6 * j)) & 63];
  }
  return s;
}

// ---------- small helpers ----------

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNonempty = v => typeof v === 'string' && v.length > 0;
const isDigest = v => typeof v === 'string' && DIGEST.test(v);
const isSafeInt = v => Number.isSafeInteger(v);
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function compareCodePoints(left, right) {
  const a = Array.from(left);
  const b = Array.from(right);
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    if (a[i] !== b[i]) return a[i].codePointAt(0) - b[i].codePointAt(0);
  }
  return a.length - b.length;
}

export function quote(value) {
  return JSON.stringify(value).replace(/[^\x20-\x7e]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

export function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (isObject(value)) {
    return '{' + Object.keys(value).sort(compareCodePoints)
      .map(k => quote(k) + ':' + canonicalJson(value[k])).join(',') + '}';
  }
  return quote(value);
}

export class Refusal extends Error {}
const refuse = reason => { throw new Refusal(reason); };

// ---------- virtual file system ----------
// Paths are '/'-separated and relative to the root of what was dropped. '' is the root.

export function normalizePath(path) {
  const parts = [];
  for (const part of String(path).split(/[\\/]+/)) {
    if (part === '' || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return parts.join('/');
}

export const joinPath = (...parts) => normalizePath(parts.filter(p => p !== '').join('/'));
const resolvePath = (cwd, path) => (String(path).startsWith('/') ? normalizePath(path) : joinPath(cwd, path));

// Builds the fs the commands read from: { 'a/b.json': Uint8Array, ... }.
export function memoryFs(files) {
  const map = new Map();
  for (const [path, bytes] of Object.entries(files)) map.set(normalizePath(path), bytes);
  const isDir = path => {
    const p = normalizePath(path);
    if (p === '') return true;
    for (const k of map.keys()) if (k.startsWith(p + '/')) return true;
    return false;
  };
  return {
    read: path => map.get(normalizePath(path)) ?? null,
    isFile: path => map.has(normalizePath(path)),
    isDir,
    exists: path => map.has(normalizePath(path)) || isDir(path),
    list(path) {
      const p = normalizePath(path);
      if (!isDir(p)) return null;
      const prefix = p === '' ? '' : p + '/';
      const seen = new Map();
      for (const k of map.keys()) {
        if (!k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        const slash = rest.indexOf('/');
        const name = slash === -1 ? rest : rest.slice(0, slash);
        if (!seen.has(name)) seen.set(name, slash !== -1);
      }
      return [...seen].map(([name, dir]) => ({ name, dir }));
    },
  };
}

// ---------- strict JSON ----------

function decodeUtf8(bytes) {
  try {
    // ignoreBOM keeps a leading BOM in the text, so JSON parsing refuses it like the shells do.
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return refuse('file is not valid UTF-8');
  }
}

function checkDepth(text) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (const ch of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      depth += 1;
      if (depth > MAX_DEPTH) refuse('JSON nesting too deep');
    } else if (ch === '}' || ch === ']') {
      depth -= 1;
    }
  }
}

function parseLoose(text) {
  checkDepth(text);
  try {
    return JSON.parse(text);
  } catch {
    return refuse('invalid JSON');
  }
}

const TOKEN = /"(?:[^"\\\n]|\\.)*"|[{}[\]]|-?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/g;
const MEMBER_SEP = /[ \t\r\n]*:/y;

export function parseStrict(text) {
  const value = parseLoose(text);
  const containers = [];
  for (const token of text.matchAll(TOKEN)) {
    const raw = token[0];
    switch (raw[0]) {
      case '{': containers.push(new Set()); break;
      case '[': containers.push(null); break;
      case '}': case ']': containers.pop(); break;
      case '"': {
        MEMBER_SEP.lastIndex = token.index + raw.length;
        if (!MEMBER_SEP.test(text)) break;
        const members = containers[containers.length - 1];
        const key = JSON.parse(raw);
        if (members.has(key)) refuse('duplicate JSON object key');
        members.add(key);
        break;
      }
      default:
        if (!/^-?[0-9]+$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
          refuse('JSON numbers must be safe integers');
        }
    }
  }
  return value;
}

// ---------- keys and Ed25519 ----------

function edPointBytesCanonical(bytes32) {
  let y = 0n;
  for (let i = 31; i >= 0; i -= 1) y = (y << 8n) | BigInt(i === 31 ? bytes32[i] & 0x7f : bytes32[i]);
  return y < P;
}

// The canonical encodings of the eight points whose order divides 8 (two of them have a second
// accepted spelling). Under such a key a signature nobody made can satisfy the equation, and
// crypto libraries disagree on whether to load one, so every shell refuses them by name.
// tools/verify_core/test_verify_core.py recomputes this list from the curve arithmetic.
const ED25519_SMALL_ORDER = new Set([
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000080',
  '0100000000000000000000000000000000000000000000000000000000000000',
  '0100000000000000000000000000000000000000000000000000000000000080',
  '26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc05',
  '26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc85',
  'c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac037a',
  'c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac03fa',
  'ecffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f',
  'ecffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
]);

function edPointSmallOrder(bytes32) {
  let hex = '';
  for (const byte of bytes32) hex += byte.toString(16).padStart(2, '0');
  return ED25519_SMALL_ORDER.has(hex);
}

function scalarBelowOrder(bytes32) {
  let s = 0n;
  for (let i = 31; i >= 0; i -= 1) s = (s << 8n) | BigInt(bytes32[i]);
  return s < L;
}

// The shells load a key without checking it is on the curve, and verification then fails. A browser
// may refuse to import such a key instead; both end as "does not verify".
async function importEd25519(der) {
  try {
    return await SUBTLE.importKey('spki', der, { name: 'Ed25519' }, false, ['verify']);
  } catch {
    return null;
  }
}

async function ed25519Verify(cryptoKey, message, signature) {
  if (cryptoKey === null) return false;
  try {
    return await SUBTLE.verify({ name: 'Ed25519' }, cryptoKey, signature, message);
  } catch {
    return false;
  }
}

export async function keyFromPem(text) {
  const m = /^-----BEGIN PUBLIC KEY-----\r?\n([0-9A-Za-z+/=\r\n]+?)\r?\n-----END PUBLIC KEY-----[\r\n]*$/.exec(text);
  if (!m) refuse('trusted key is not an Ed25519 public key PEM');
  const b64 = m[1].replace(/[\r\n]/g, '');
  if (b64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
    refuse('trusted key is not an Ed25519 public key PEM');
  }
  const der = b64decode(b64, B64);
  if (der.length !== 44 || !sameBytes(der.subarray(0, 12), SPKI_PREFIX)) {
    refuse('trusted key is not an Ed25519 public key PEM');
  }
  if (!edPointBytesCanonical(der.subarray(12))) refuse('trusted key is not a canonical Ed25519 point');
  if (edPointSmallOrder(der.subarray(12))) refuse('trusted key is a small-order Ed25519 point');
  return { der, raw: der.subarray(12), fingerprint: 'sha256:' + await sha256hex(der), key: await importEd25519(der) };
}

function readBytes(fs, path, what) {
  const bytes = fs.read(path);
  return bytes === null ? refuse('cannot read ' + what) : bytes;
}

export async function loadTrust({ trustedKey, trusted }, cwd, fs) {
  if (trustedKey !== undefined) {
    const text = decodeUtf8(readBytes(fs, resolvePath(cwd, trustedKey), 'trusted key file'));
    return { source: 'key ' + trustedKey, keys: [{ name: 'trusted-key', ...await keyFromPem(text) }] };
  }
  const doc = parseStrict(decodeUtf8(readBytes(fs, resolvePath(cwd, trusted), 'trusted keys file')));
  if (!isObject(doc) || doc.schema !== TRUST_SCHEMA || !Array.isArray(doc.keys) || doc.keys.length === 0) {
    refuse('trusted keys file must have schema ' + TRUST_SCHEMA + ' and a nonempty keys array');
  }
  const names = new Set();
  const keys = [];
  for (const entry of doc.keys) {
    if (!isObject(entry) || !isNonempty(entry.name) || typeof entry.public_key_pem !== 'string') {
      refuse('each trusted key needs a nonempty name and a public_key_pem');
    }
    if (names.has(entry.name)) refuse('duplicate trusted key name ' + quote(entry.name));
    names.add(entry.name);
    const k = await keyFromPem(entry.public_key_pem);
    if (entry.fingerprint !== undefined && entry.fingerprint !== k.fingerprint) {
      refuse('fingerprint mismatch for trusted key ' + quote(entry.name));
    }
    keys.push({ name: entry.name, ...k });
  }
  return { source: 'file ' + trusted, keys };
}

// ---------- receipts ----------

function checkAtlas(s) {
  if (!isNonempty(s.operation) || !isNonempty(s.challenge)) refuse('expected a nonempty operation and challenge');
  if (!isDigest(s.plan_digest) || !isDigest(s.package_digest)) refuse('expected SHA-256 plan and package digests');
  const apply = s.apply_generation;
  const rollback = hasOwn(s, 'rollback_generation') ? s.rollback_generation : undefined;
  if (!isSafeInt(apply) || apply < 1 || (rollback !== null && (!isSafeInt(rollback) || rollback <= apply))) {
    refuse('invalid apply or rollback generation');
  }
  const t = s.offline_trust;
  if (!isObject(t) || !isSafeInt(t.sequence) || t.sequence < 0 || !isDigest(t.snapshot_digest)) {
    refuse('invalid offline trust snapshot');
  }
  if (!Array.isArray(s.verified_checks) || !s.verified_checks.every(isNonempty)) {
    refuse('verified_checks must be an array of nonempty strings');
  }
}

function checkLink(s) {
  if (!isNonempty(s.chain_id) || !isNonempty(s.subject)) refuse('expected a nonempty chain_id and subject');
  if (!isSafeInt(s.seq) || s.seq < 0) refuse('seq must be a nonnegative safe integer');
  if (!hasOwn(s, 'prev') || (s.prev !== null && !isDigest(s.prev))) {
    refuse('prev must be null or a SHA-256 digest');
  }
  if (!isDigest(s.payload_digest)) refuse('expected a SHA-256 payload_digest');
}

const SCHEMAS = { [ATLAS_SCHEMA]: checkAtlas, [LINK_SCHEMA]: checkLink };
export const KNOWN_RECEIPT_SCHEMAS = Object.keys(SCHEMAS);

export function looksLikeEnvelope(value) {
  if (!isObject(value)) return false;
  const keys = Object.keys(value).sort().join(',');
  return keys === 'signature,statement' || keys === 'alg,signature,statement';
}

export async function verifyReceiptBytes(bytes, trust, { legacy = false } = {}) {
  try {
    const envelope = parseStrict(decodeUtf8(bytes));
    if (isObject(envelope) && isObject(envelope.statement) && typeof envelope.statement.schema === 'string' &&
        envelope.statement.schema.startsWith('blu4.')) {
      refuse('BLU4 object: use predator-verify blu4 --trust JSON');
    }
    if (isObject(envelope) && isObject(envelope.signatures) && isObject(envelope.statement)) {
      refuse('hybrid receipt (Ed25519 + ML-DSA): use the strict v2 verifier, node tools/verify-atlas-receipt.mjs --strict');
    }
    if (!looksLikeEnvelope(envelope) || !isObject(envelope.statement)) {
      refuse('expected a receipt envelope with a statement object and a signature');
    }
    let alg = LEGACY;
    if (hasOwn(envelope, 'alg')) {
      if (envelope.alg !== ALG) refuse('unsupported signature algorithm ' + quote(envelope.alg));
      alg = ALG;
    } else if (!legacy) {
      refuse(LEGACY_REASON);
    }
    if (typeof envelope.signature !== 'string' || !SIG_HEX.test(envelope.signature)) {
      refuse('signature must be 64 bytes in hex');
    }
    const s = envelope.statement;
    if (typeof s.schema !== 'string' || !hasOwn(SCHEMAS, s.schema)) refuse('unsupported statement schema');
    SCHEMAS[s.schema](s);
    const message = utf8(canonicalJson(s));
    const sig = hexToBytes(envelope.signature.toLowerCase());
    const digest = 'sha256:' + await sha256hex(utf8(canonicalJson(envelope)));
    if (scalarBelowOrder(sig.subarray(32))) {
      for (const k of trust.keys) {
        if (await ed25519Verify(k.key, message, sig)) {
          return { ok: true, schema: s.schema, alg, fingerprint: k.fingerprint, keyName: k.name, statement: s, digest };
        }
      }
    }
    return refuse('signature does not verify under any trusted key');
  } catch (error) {
    if (error instanceof Refusal) return { ok: false, reason: error.message };
    throw error;
  }
}

function passLine(name, r) {
  return name + ' PASS | ' + r.schema + ' | ' + r.alg + ' | key ' + r.keyName + ' ' + r.fingerprint;
}

// ---------- BLU4 contract v1 ----------

export const BLU4_TRUST = 'blu4.trust/v1';
const OBS = 'blu4.observation/v1';
const HOLD = 'blu4.hold/v1';
const WOULD = 'blu4.would-hold/v1';
const CAP = 'blu4.capability/v1';
const ACT = 'blu4.action/v1';
const REC = 'blu4.recovery/v1';
// Signed stop trace (docs/research/blu4-stop-records-v1.md, Lane 113). Additive: nothing above changes.
const LSTOP = 'blu4.ladder-stop/v1';
const LRES = 'blu4.ladder-resume/v1';
const SET_BY = ['owner', 'breaker', 'operator'];
const MAX_IN_FORCE = 256;
const SENSOR_STOP_RULE = 'blu4.sensor-stop';
// Operator answers (docs/research/blu4-why-v1.md) and group answers (docs/research/blu4-answer-queue-v1.md).
// The page checks them as the other shells do; it has no why view.
const ANS = 'blu4.answer/v1';
const GANS = 'blu4.group-answer/v1';
const ANSWER_GROUP = 'blu4.answer-group/v1';
const GROUP_MAX = 256;
// Console approvals and task starts (docs/research/console-approvals-v1.md, Lane 134). Additive: nothing above
// changes. Both are operator-signed with the contract's byte rules and carry no parent or generation. The approval
// card they answer is unsigned; given in the same run, it is hashed and the approval must bind to it.
const CARD = 'predator.approval-card/v1';
const APPR = 'predator.operator-approval/v1';
const TSTART = 'predator.task-start/v1';
// R4D missions (docs/research/r4d-mission-v1.md, Lane 164). Additive: nothing above changes. A mission and a steer
// are operator-signed with the same byte rules; a driver and a coverage record are unsigned and read like cards.
const MISSION = 'predator.mission/v1';
const STEER = 'predator.mission-steer/v1';
const DRIVER = 'predator.driver/v1';
const MCOV = 'predator.mission-coverage/v1';
const MISSION_ROLES = ['SCOUT', 'TRACE', 'FIXER', 'SKEPTIC', 'CLASSICAL_AUDITOR', 'QUANTUM_PLANNER', 'AQRC'];
const MISSION_MODES = ['full', 'category', 'picked', 'suggested'];
const MISSION_SPEEDS = ['step', 'to_finding', 'to_budget'];
const STEER_ACTIONS = ['advance', 'branch', 'hold', 'prune', 'stop'];
const DRIVER_KINDS = ['api', 'local', 'offline'];
const MCOV_STATES = ['not_tried', 'tried_nothing', 'hypothesis', 'verified', 'not_applicable'];
const DRIVER_FIELDS = ['schema', 'driver_id', 'kind', 'model_id', 'endpoint_class', 'sends_data_off_machine',
  'secret_ref'];
const MCOV_FIELDS = ['schema', 'mission_id', 'mission_digest', 'chains'];
const MISSION_SAFE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const MISSION_REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const MISSION_SHA = /^[0-9a-f]{40}$/;
const MISSION_USD = /^(0|[1-9][0-9]{0,6})\.[0-9]{2}$/;
const MISSION_PATH = /^[A-Za-z0-9_.@+-][A-Za-z0-9_.@+/-]{0,255}$/;
const DRIVER_MODEL = /^[a-z0-9][a-z0-9_.-]{0,63}\/[A-Za-z0-9][A-Za-z0-9_.-]{0,134}$/;
const DRIVER_ALIASES = ['auto', 'default', 'best', 'fast', 'cheap', 'flash', 'sol', 'master', 'captain', 'router',
  'latest'];
const SECRET_REF = /^(env|keychain|file):[A-Za-z0-9_.@/-]{1,128}$/;
const SECRET_LIKE = /(sk-|sk_|ghp_|gho_|ghs_|ghu_|github_pat_|xox[abpr]-|AKIA|AIza|glpat-|hf_|eyJ)|[A-Za-z0-9+_-]{40,}/;
const CONSOLE = [APPR, TSTART, MISSION, STEER];
const CARD_FIELDS = ['schema', 'card_id', 'kind', 'asked_by', 'action', 'argument_digest', 'rule', 'scope', 'asked_at_ms',
  'lapses_at_ms', 'subject'];
const CARD_KINDS = ['gate-hold', 'blu4-answer', 'waiver', 'promotion', 'standing-draft'];
const ANSWERED_KINDS = ['gate-hold', 'blu4-answer', 'waiver', 'standing-draft'];
const CONSOLE_ID = /^[A-Za-z0-9][A-Za-z0-9._:/@_-]{0,127}$/;
const NONCE = /^[0-9a-f]{32}$/;
const MAX_PRODUCED = 256;
const BLU4_LIMIT = 32768;
const BLU4_ID = /^[A-Za-z0-9][A-Za-z0-9._:/@-]{0,127}$/;
const BLU4_PAIR_DOMAIN = utf8('blu4.key-pair/v1\0');
const BLU4_PLANES = ['edge', 'host', 'route', 'app'];
const ED = 'Ed25519';
const ML = 'ML-DSA-65';
const BLU4_ALG = {
  [ED]: { der: 44, sig: 64, prefix: hexToBytes('302a300506032b6570032100') },
  [ML]: { der: 1974, sig: 3309, prefix: hexToBytes('308207b2300b0609608648016503040312038207a100') },
};
const ACTION_KIND = { hold: 'operation', alert: 'destination', revoke_token: 'token',
  isolate_host: 'host', rotate_route: 'route_profile' };
const MAX_LIFETIME_MS = 604800000;
const COMMON = ['schema', 'signer', 'signer_key_fingerprint', 'parent', 'generation'];
const BLU4_FIELDS = {
  [OBS]: [...COMMON, 'observation_id', 'host_id', 'plane', 'rule_id', 'state', 'at_ms', 'facts_digest'],
  [HOLD]: [...COMMON, 'incident_id', 'host_id', 'rule_id', 'evidence', 'at_ms'],
  [WOULD]: [...COMMON, 'incident_id', 'host_id', 'rule_id', 'evidence', 'at_ms'],
  [CAP]: ['schema', 'issuer', 'issuer_key_fingerprint', 'audience', 'revocation_id', 'not_before_ms',
    'expires_at_ms', 'max_distinct_hosts', 'max_distinct_tokens', 'minimum_independent_planes', 'scope',
    'parent', 'generation'],
  [ACT]: [...COMMON, 'incident_id', 'action', 'target', 'trigger', 'capability', 'operator_command',
    'effect_id', 'from_state', 'to_state', 'at_ms'],
  [REC]: [...COMMON, 'incident_id', 'action', 'target', 'trigger', 'capability', 'operator_command',
    'evidence', 'effect_id', 'from_state', 'to_state', 'at_ms'],
  [LSTOP]: [...COMMON, 'stop', 'set_by', 'by', 'by_key_fingerprint', 'limit', 'breach', 'in_force', 'at_ms'],
  [LRES]: [...COMMON, 'owner_resume', 'issuer', 'issuer_key_fingerprint', 'lifts', 'in_force', 'at_ms'],
  [ANS]: [...COMMON, 'incident_id', 'host_id', 'rule_id', 'answer', 'at_ms'],
  [GANS]: ['schema', 'signer', 'signer_key_fingerprint', 'generation', 'group', 'rule_id', 'rule_digest', 'decisions',
    'answer', 'at_ms'],
  [APPR]: ['schema', 'signer', 'signer_key_fingerprint', 'card_id', 'card_digest', 'kind', 'argument_digest', 'answer',
    'produced', 'nonce', 'shown_at_ms', 'at_ms', 'lapses_at_ms'],
  [TSTART]: ['schema', 'signer', 'signer_key_fingerprint', 'chain_id', 'catalog_digest', 'target', 'action',
    'scope_receipt_digest', 'engagement_id', 'nonce', 'shown_at_ms', 'at_ms'],
  [MISSION]: ['schema', 'signer', 'signer_key_fingerprint', 'mission_id', 'where', 'what', 'who', 'limits',
    'data_leaves_machine', 'scope_receipt_digest', 'brief', 'nonce', 'at_ms'],
  [STEER]: ['schema', 'signer', 'signer_key_fingerprint', 'mission_id', 'mission_digest', 'node_id', 'action', 'with',
    'speed', 'nonce', 'at_ms'],
};
export const BLU4_SCHEMAS = Object.keys(BLU4_FIELDS);
// Members a statement may carry or leave out (Lane 182, additive): absent means unused, never null.
const BLU4_OPTIONAL = { [STEER]: ['limits'] };
const MISSION_LIMITS = ['usd_per_role', 'usd_total', 'wrap_up_reserve_usd', 'fanout_width', 'max_depth', 'speed'];
const HOLD_LAPSE_MIN = 10;
const HOLD_LAPSE_MAX = 604800;
const STEER_LIMITS = ['usd_total', 'usd_per_role', 'fanout_width'];
const BLU4_ROLE = { [OBS]: 'sensor', [HOLD]: 'receiver', [WOULD]: 'receiver', [CAP]: 'owner',
  [ACT]: 'receiver', [REC]: 'receiver', [ANS]: 'operator', [GANS]: 'operator', [LSTOP]: 'receiver',
  [LRES]: 'receiver', [APPR]: 'operator', [TSTART]: 'operator',
  [MISSION]: 'operator', [STEER]: 'operator' };
const BLU4_PARENTS = { [OBS]: [OBS], [HOLD]: [OBS], [WOULD]: [OBS], [CAP]: [CAP], [ACT]: [HOLD, REC],
  [REC]: [ACT], [ANS]: [HOLD, WOULD], [LSTOP]: [LSTOP, LRES], [LRES]: [LSTOP] };
const CONTRACT_KINDS = [OBS, HOLD, WOULD, CAP, ACT, REC];
const BLU4_PASS = 'Verdict PASS (BLU4: signatures, parents, generations and capability scope verify under the trusted keys)';

const isId = v => typeof v === 'string' && BLU4_ID.test(v);
const isTime = v => Number.isSafeInteger(v) && v >= 0;
const isGeneration = v => Number.isSafeInteger(v) && v >= 1;
const isDigestOrNull = v => v === null || isDigest(v);
const sameMembers = (value, fields) => isObject(value) && Object.keys(value).length === fields.length &&
  fields.every(f => hasOwn(value, f));

function isDigestSet(v, min) {
  if (!Array.isArray(v) || v.length < min || v.length > 16 || !v.every(isDigest)) return false;
  return v.every((d, i) => i === 0 || v[i - 1] < d);
}

// null (the receiver had no view of its effects), or a sorted list of distinct digests.
function isInForce(v) {
  if (v === null) return true;
  if (!Array.isArray(v) || v.length > MAX_IN_FORCE || !v.every(isDigest)) return false;
  return v.every((d, i) => i === 0 || v[i - 1] < d);
}

function isTarget(t) {
  return sameMembers(t, ['host_id', 'resource_kind', 'resource_id', 'resource_generation']) &&
    isId(t.host_id) && isId(t.resource_kind) && isId(t.resource_id) && isGeneration(t.resource_generation);
}

function decodeB64url(text, length, label) {
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text)) refuse('invalid base64url or length for ' + label);
  const bytes = b64decode(text, B64URL);
  if (bytes.length !== length || b64urlEncode(bytes) !== text) {
    refuse('invalid base64url or length for ' + label);
  }
  return bytes;
}

export async function blu4KeyFingerprint(ders) {
  const parts = [BLU4_PAIR_DOMAIN];
  for (const der of ders) {
    const length = new Uint8Array(4);
    new DataView(length.buffer).setUint32(0, der.length);
    parts.push(length, der);
  }
  return 'sha256:' + await sha256hex(concatBytes(parts));
}

export async function loadBlu4Trust(path, cwd, fs) {
  const doc = parseStrict(decodeUtf8(readBytes(fs, resolvePath(cwd, path), 'trust file')));
  if (!sameMembers(doc, ['schema', 'keys']) || doc.schema !== BLU4_TRUST || !Array.isArray(doc.keys) ||
      doc.keys.length === 0) {
    refuse('trust file must have exactly schema ' + BLU4_TRUST + ' and a nonempty keys array');
  }
  const byId = new Map();
  for (const entry of doc.keys) {
    if (!sameMembers(entry, ['id', 'role', 'plane', 'public_keys', 'key_fingerprint']) || !isId(entry.id) ||
        !['owner', 'receiver', 'sensor', 'operator'].includes(entry.role) ||
        (entry.role === 'sensor' ? !BLU4_PLANES.includes(entry.plane) : entry.plane !== null)) {
      refuse('invalid trust key entry');
    }
    if (byId.has(entry.id)) refuse('duplicate trust key id ' + quote(entry.id));
    const algs = entry.role === 'owner' ? [ED, ML] : [ED];
    if (!sameMembers(entry.public_keys, algs)) refuse('invalid public keys for ' + quote(entry.id));
    const ders = algs.map(alg => {
      const der = decodeB64url(entry.public_keys[alg], BLU4_ALG[alg].der, alg + ' public key');
      if (!sameBytes(der.subarray(0, BLU4_ALG[alg].prefix.length), BLU4_ALG[alg].prefix)) {
        refuse('invalid public keys for ' + quote(entry.id));
      }
      return der;
    });
    if (!edPointBytesCanonical(ders[0].subarray(12)) || edPointSmallOrder(ders[0].subarray(12))) refuse('invalid public keys for ' + quote(entry.id));
    const fingerprint = await blu4KeyFingerprint(ders);
    if (entry.key_fingerprint !== fingerprint) refuse('trust key fingerprint mismatch for ' + quote(entry.id));
    byId.set(entry.id, { id: entry.id, role: entry.role, plane: entry.plane, ders, fingerprint,
      ed: await importEd25519(ders[0]) });
  }
  return { source: path, byId };
}

function checkBlu4Statement(s) {
  const bad = member => refuse('invalid ' + member);
  const signerKey = s.schema === CAP ? 'issuer' : 'signer';
  if (!isId(s[signerKey])) bad(signerKey);
  if (!isDigest(s[signerKey + '_key_fingerprint'])) bad(signerKey + '_key_fingerprint');
  if (CONSOLE.includes(s.schema)) {
    checkConsoleStatement(s, bad);
    return;
  }
  if (s.schema !== GANS && !isDigestOrNull(s.parent)) bad('parent');
  if (!isGeneration(s.generation)) bad('generation');
  if (s.schema === GANS) {
    if (!isId(s.rule_id)) bad('rule_id');
    if (!isDigest(s.group)) bad('group');
    if (!isDigestOrNull(s.rule_digest)) bad('rule_digest');
    const d = s.decisions;
    if (!Array.isArray(d) || d.length < 1 || d.length > GROUP_MAX || !d.every(isDigest) ||
        !d.every((x, i) => i === 0 || d[i - 1] < x)) bad('decisions');
    if (!['agree', 'disagree'].includes(s.answer)) bad('answer');
    if (!isTime(s.at_ms)) bad('at_ms');
  } else if (s.schema === ANS) {
    for (const m of ['incident_id', 'host_id', 'rule_id']) if (!isId(s[m])) bad(m);
    if (!['agree', 'disagree'].includes(s.answer)) bad('answer');
    if (!isTime(s.at_ms)) bad('at_ms');
  } else if (s.schema === OBS) {
    for (const m of ['observation_id', 'host_id', 'rule_id']) if (!isId(s[m])) bad(m);
    if (!BLU4_PLANES.includes(s.plane)) bad('plane');
    if (!['firing', 'quiet', 'healthy'].includes(s.state)) bad('state');
    if (!isTime(s.at_ms)) bad('at_ms');
    if (!isDigest(s.facts_digest)) bad('facts_digest');
  } else if (s.schema === HOLD || s.schema === WOULD) {
    for (const m of ['incident_id', 'host_id', 'rule_id']) if (!isId(s[m])) bad(m);
    if (!isDigestSet(s.evidence, 1)) bad('evidence');
    if (!isTime(s.at_ms)) bad('at_ms');
  } else if (s.schema === CAP) {
    for (const m of ['audience', 'revocation_id']) if (!isId(s[m])) bad(m);
    if (!isTime(s.not_before_ms) || !isTime(s.expires_at_ms) || s.expires_at_ms <= s.not_before_ms ||
        s.expires_at_ms - s.not_before_ms > MAX_LIFETIME_MS) {
      refuse('invalid capability validity window');
    }
    const scope = s.scope;
    if (!Array.isArray(scope) || scope.length < 1 || scope.length > 64) bad('scope');
    const seen = new Set();
    for (const e of scope) {
      if (!sameMembers(e, ['action', 'host_id', 'resource_kind', 'resource_id', 'resource_generation']) ||
          !hasOwn(ACTION_KIND, e.action) || ACTION_KIND[e.action] !== e.resource_kind ||
          !isId(e.host_id) || !isId(e.resource_id) || !isGeneration(e.resource_generation) ||
          (e.action === 'isolate_host' && e.resource_id !== e.host_id)) {
        bad('scope');
      }
      const identity = e.host_id + '\0' + e.resource_kind + '\0' + e.resource_id;
      if (seen.has(identity)) bad('scope');
      seen.add(identity);
    }
    if (scope.filter(e => e.action === 'isolate_host').length > 1) bad('scope');
    const hosts = new Set(scope.map(e => e.host_id)).size;
    const tokens = scope.filter(e => e.action === 'revoke_token').length;
    const limits = [['max_distinct_hosts', 1, hosts], ['max_distinct_tokens', tokens ? 1 : 0, tokens],
      ['minimum_independent_planes', 2, BLU4_PLANES.length]];
    for (const [m, lo, hi] of limits) {
      if (!Number.isSafeInteger(s[m]) || s[m] < lo || s[m] > hi) refuse('invalid capability limit ' + m);
    }
  } else if (s.schema === LSTOP || s.schema === LRES) {
    if ((s.parent === null) !== (s.generation === 1)) bad('parent');
    if (!isInForce(s.in_force)) bad('in_force');
    if (!isTime(s.at_ms)) bad('at_ms');
    if (s.schema === LSTOP) {
      if (!isDigest(s.stop)) bad('stop');
      if (!SET_BY.includes(s.set_by)) bad('set_by');
      if (!isId(s.by) || (s.set_by === 'breaker' && s.by !== s.signer)) bad('by');
      if (s.set_by === 'owner' ? !isDigest(s.by_key_fingerprint) : s.by_key_fingerprint !== null) bad('by_key_fingerprint');
      const breaker = s.set_by === 'breaker';
      if (breaker ? !isId(s.limit) : s.limit !== null) bad('limit');
      if (breaker ? !isDigest(s.breach) : s.breach !== null) bad('breach');
    } else {
      if (!isDigest(s.owner_resume)) bad('owner_resume');
      if (!isId(s.issuer)) bad('issuer');
      if (!isDigest(s.issuer_key_fingerprint)) bad('issuer_key_fingerprint');
      if (!isInForce(s.lifts) || s.lifts.length === 0) bad('lifts');
    }
  } else {
    if (!isId(s.incident_id)) bad('incident_id');
    if (!hasOwn(ACTION_KIND, s.action)) bad('action');
    if (!isTarget(s.target) || ACTION_KIND[s.action] !== s.target.resource_kind) bad('target');
    const triggers = s.schema === ACT ? ['hold', 'operator'] : ['recovery', 'operator'];
    if (!triggers.includes(s.trigger)) bad('trigger');
    const operator = s.trigger === 'operator';
    if (operator ? s.capability !== null : !isDigest(s.capability)) bad('capability');
    if (operator ? !isDigest(s.operator_command) : s.operator_command !== null) bad('operator_command');
    if (s.schema === REC && (operator ? !(Array.isArray(s.evidence) && s.evidence.length === 0)
      : !isDigestSet(s.evidence, 1))) {
      bad('evidence');
    }
    if (!isDigest(s.effect_id)) bad('effect_id');
    if (!isId(s.from_state)) bad('from_state');
    if (!isId(s.to_state) || s.to_state === s.from_state) bad('to_state');
    if (!isTime(s.at_ms)) bad('at_ms');
  }
}

function verifyMlDsa(der, message, context, signature) {
  if (!ML_DSA_65) refuse('ML-DSA-65 verification is not available in this runtime');
  try {
    return ML_DSA_65.verify(signature, message, der.subarray(BLU4_ALG[ML].prefix.length), { context });
  } catch {
    return false;
  }
}

export async function verifyBlu4Bytes(bytes, trust) {
  if (bytes.length > BLU4_LIMIT) refuse('object exceeds 32768 bytes');
  const envelope = parseStrict(decodeUtf8(bytes));
  if (!sameMembers(envelope, ['signatures', 'statement']) || !isObject(envelope.signatures) ||
      !isObject(envelope.statement)) {
    refuse('not a BLU4 envelope (expected exactly signatures and statement)');
  }
  const s = envelope.statement;
  if (typeof s.schema !== 'string' || !hasOwn(BLU4_FIELDS, s.schema)) refuse('unsupported BLU4 schema');
  const fields = [...BLU4_FIELDS[s.schema], ...(BLU4_OPTIONAL[s.schema] ?? []).filter(m => Object.hasOwn(s, m))];
  if (!sameMembers(s, fields)) refuse('unexpected or missing statement members');
  checkBlu4Statement(s);
  if (!sameBytes(bytes, utf8(canonicalJson(envelope)))) refuse('noncanonical JSON');
  const hybrid = s.schema === CAP;
  const algs = hybrid ? [ED, ML] : [ED];
  if (!sameMembers(envelope.signatures, algs)) {
    refuse(hybrid ? 'signatures must be exactly Ed25519 and ML-DSA-65' : 'signatures must be exactly Ed25519');
  }
  const signerId = hybrid ? s.issuer : s.signer;
  const key = trust.byId.get(signerId);
  if (!key) refuse('unknown signer ' + quote(signerId));
  if (key.role !== BLU4_ROLE[s.schema]) refuse('signer role ' + key.role + ' may not sign ' + s.schema);
  const claimed = hybrid ? s.issuer_key_fingerprint : s.signer_key_fingerprint;
  if (claimed !== key.fingerprint) refuse('signer key fingerprint does not match the trusted key');
  if (s.schema === OBS && s.plane !== key.plane) refuse('observation plane does not match the enrolled plane');
  const message = concatBytes([utf8(s.schema + '\0'), utf8(canonicalJson(s))]);
  const edSig = decodeB64url(envelope.signatures[ED], 64, 'Ed25519 signature');
  if (!scalarBelowOrder(edSig.subarray(32)) || !await ed25519Verify(key.ed, message, edSig)) {
    refuse('Ed25519 signature does not verify');
  }
  if (hybrid) {
    const mlSig = decodeB64url(envelope.signatures[ML], 3309, 'ML-DSA-65 signature');
    if (!verifyMlDsa(key.ders[1], message, utf8(s.schema), mlSig)) {
      refuse('ML-DSA-65 signature does not verify');
    }
  }
  return { statement: s, schema: s.schema, role: key.role, signer: signerId,
    profile: hybrid ? 'ed25519+ml-dsa-65' : 'ed25519',
    digest: 'sha256:' + await sha256hex(bytes) };
}

const isConsoleId = v => typeof v === 'string' && CONSOLE_ID.test(v);
// 1 to limit characters, not only spaces, no C0 or C1 control character.
function isConsoleText(v, limit) {
  if (typeof v !== 'string') return false;
  const chars = [...v];
  return chars.length > 0 && chars.length <= limit && v.replaceAll(' ', '') !== '' &&
    !chars.some(c => { const n = c.codePointAt(0); return n < 0x20 || (n >= 0x7f && n <= 0x9f); });
}
const isNonce = v => typeof v === 'string' && NONCE.test(v);

function checkConsoleStatement(s, bad) {
  if (s.schema === MISSION || s.schema === STEER) {
    checkMissionStatement(s, bad);
    return;
  }
  if (s.schema === APPR) {
    if (!isConsoleId(s.card_id)) bad('card_id');
    if (!isDigest(s.card_digest)) bad('card_digest');
    if (!ANSWERED_KINDS.includes(s.kind)) bad('kind');
    if (!isDigest(s.argument_digest)) bad('argument_digest');
    if (!['approve', 'deny'].includes(s.answer)) bad('answer');
    const p = s.produced;
    if (!Array.isArray(p) || p.length > MAX_PRODUCED || !p.every(isDigest) || !p.every((x, i) => i === 0 || p[i - 1] < x)) {
      bad('produced');
    }
    if (!isNonce(s.nonce)) bad('nonce');
    for (const m of ['shown_at_ms', 'at_ms', 'lapses_at_ms']) if (!isTime(s[m])) bad(m);
    if (s.shown_at_ms > s.at_ms) refuse('the answer is dated before its card was shown');
    if (s.at_ms >= s.lapses_at_ms) refuse('the answer is dated at or after the card lapsed');
    return;
  }
  if (!isConsoleId(s.chain_id)) bad('chain_id');
  if (!isDigest(s.catalog_digest)) bad('catalog_digest');
  if (!isConsoleText(s.target, 253)) bad('target');
  if (s.action !== 'execute_bounded') bad('action');
  if (!isDigest(s.scope_receipt_digest)) bad('scope_receipt_digest');
  if (!isConsoleText(s.engagement_id, 128)) bad('engagement_id');
  if (!isNonce(s.nonce)) bad('nonce');
  for (const m of ['shown_at_ms', 'at_ms']) if (!isTime(s[m])) bad(m);
  if (s.shown_at_ms > s.at_ms) refuse('the start is dated before it was shown');
}

// The approval card in these bytes, or null when they are not one (they are then checked as an envelope).
function approvalCard(bytes) {
  if (bytes.length > BLU4_LIMIT) return null;
  let value;
  try {
    value = parseStrict(decodeUtf8(bytes));
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return null;
  }
  if (!isObject(value) || value.schema !== CARD || Object.hasOwn(value, 'statement')) return null;
  return value;
}

// Shape of an unsigned predator.approval-card/v1. Returns its digest: sha256 over canonical JSON.
async function checkApprovalCard(card) {
  if (!sameMembers(card, CARD_FIELDS)) refuse('not a ' + CARD + ' (unexpected or missing members)');
  if (!isConsoleId(card.card_id)) refuse('invalid card card_id');
  if (!CARD_KINDS.includes(card.kind)) refuse('invalid card kind');
  for (const [m, limit] of [['asked_by', 128], ['action', 512], ['rule', 256]]) {
    if (!isConsoleText(card[m], limit)) refuse('invalid card ' + m);
  }
  if (!isDigest(card.argument_digest)) refuse('invalid card argument_digest');
  const scope = card.scope;
  if (scope !== null && (!sameMembers(scope, ['engagement_id', 'receipt_digest']) ||
      !isConsoleText(scope.engagement_id, 128) || !isDigest(scope.receipt_digest))) {
    refuse('invalid card scope');
  }
  if (!isTime(card.asked_at_ms)) refuse('invalid card asked_at_ms');
  if (!isTime(card.lapses_at_ms) || card.lapses_at_ms <= card.asked_at_ms) refuse('invalid card lapses_at_ms');
  if (!isObject(card.subject)) refuse('invalid card subject');
  return 'sha256:' + await sha256hex(utf8(canonicalJson(card)));
}

// An approval binds to its card when the card is in this run; no nonce or card is answered twice.
function checkConsoleLinks(r, cards, used) {
  const s = r.statement;
  if (used.nonces.has(s.nonce)) refuse('nonce already used in this run (replay)');
  if (s.schema === MISSION || s.schema === STEER) checkMissionLinks(r, used);
  if (s.schema === APPR) {
    if (used.cards.has(s.card_id)) refuse('card already answered in this run');
    const c = cards.get(s.card_id);
    if (c) {
      if (s.card_digest !== c.digest) refuse('card_digest is not the digest of the card in this run');
      if (s.argument_digest !== c.card.argument_digest) refuse("argument_digest is not the card's");
      if (s.kind !== c.card.kind) refuse("kind is not the card's");
      if (s.lapses_at_ms !== c.card.lapses_at_ms) refuse("lapses_at_ms is not the card's");
      if (s.shown_at_ms < c.card.asked_at_ms) refuse('the answer says the card was shown before it was asked');
    }
    used.cards.add(s.card_id);
  }
  used.nonces.add(s.nonce);
}

// ---------- R4D missions (Lane 164) ----------
// docs/research/r4d-mission-v1.md. The brief is rebuilt here from the mission's own members, exactly as the
// signer builds it, so what the operator read is what was signed.

// Contract v1 text a person reads: printable ASCII, no double quote, no backslash, not only spaces.
function missionText(v, limit) {
  if (typeof v !== 'string' || v.length === 0 || v.length > limit || v.replaceAll(' ', '') === '') return false;
  for (let i = 0; i < v.length; i++) {
    const n = v.charCodeAt(i);
    if (n < 0x20 || n > 0x7e || n === 0x22 || n === 0x5c) return false;
  }
  return true;
}
const missionSafe = v => typeof v === 'string' && MISSION_SAFE.test(v);

// Exact USD text as integer cents, or null.
function cents(v) {
  if (typeof v !== 'string' || !MISSION_USD.test(v)) return null;
  const [whole, frac] = v.split('.');
  return Number(whole) * 100 + Number(frac);
}

const sortedDistinct = (v, test, limit) => Array.isArray(v) && v.length <= limit && v.every(test) &&
  v.every((x, i) => i === 0 || v[i - 1] < x);

function some(items) {
  const more = items.length - 6;
  return items.slice(0, 6).join(', ') + (more > 0 ? ' and ' + more + ' more' : '');
}

function missionBrief(s) {
  const { where, what, limits } = s;
  const ids = what.chain_ids;
  let chains;
  if (what.mode === 'full') {
    chains = where.kind === 'target' ? 'every preregistered range chain that is not held out' : 'every chain in the library';
  } else if (what.mode === 'category') {
    chains = 'every chain in ' + (ids.length === 1 ? 'category ' : 'categories ') + some(ids);
  } else {
    chains = ids.length + ' ' + what.mode + (ids.length === 1 ? ' chain' : ' chains') + ' (' + some(ids) + ')';
  }
  const groups = [];
  for (const role of MISSION_ROLES) {
    const ds = s.who.roles[role];
    const g = groups.find(x => x[0].length === ds.length && x[0].every((d, i) => d === ds[i]));
    if (g) g[1].push(role);
    else groups.push([ds, [role]]);
  }
  const chain = ds => ds.length === 1 ? ds[0] : ds[0] + ' falling back to ' + ds.slice(1).join(' then ');
  const drivers = groups.length === 1 ? 'driver ' + chain(groups[0][0]) + ' for all seven roles'
    : 'drivers ' + groups.map(([ds, rs]) => chain(ds) + ' for ' + rs.join(' and ')).join(', ');
  let place, leaves;
  if (where.kind === 'repo') {
    place = 'analyzes a local clone of ' + where.repo + ' at commit ' + where.commit + ', ' +
      (where.paths.length === 0 ? 'the whole tree' : 'paths ' + some(where.paths));
    leaves = s.data_leaves_machine ? 'code may leave this machine for its off-machine drivers' : 'no code leaves this machine';
  } else {
    place = 'runs against owned guest ' + where.target;
    leaves = s.data_leaves_machine ? 'run data may leave this machine for its off-machine drivers'
      : 'no run data leaves this machine';
  }
  const goal = what.goal ? ' toward the goal: ' + what.goal : '';
  const stops = { step: 'it stops after every step for you to steer',
    to_finding: 'it runs until its first hypothesis, or until only the wrap-up reserve is left',
    to_budget: 'it runs until only the wrap-up reserve is left' }[limits.speed];
  const caps = 'capped at $' + limits.usd_per_role + ' per role and $' + limits.usd_total + ' in all with $' +
    limits.wrap_up_reserve_usd + ' kept to wrap up, fan-out ' + limits.fanout_width + ', depth ' + limits.max_depth;
  return 'Mission ' + s.mission_id + ' ' + place + ', with ' + chains + goal + '; ' + drivers + '; ' + caps + '; ' +
    stops + '; ' + leaves + '.';
}

const missionPath = p => typeof p === 'string' && MISSION_PATH.test(p) && !p.split('/').includes('..');

function checkMissionStatement(s, bad) {
  if (s.schema === STEER) {
    if (!missionSafe(s.mission_id)) bad('mission_id');
    if (!isDigest(s.mission_digest)) bad('mission_digest');
    if (!missionSafe(s.node_id)) bad('node_id');
    if (!STEER_ACTIONS.includes(s.action)) bad('action');
    const w = s.with;
    if (!sameMembers(w, ['chain_id', 'driver_id']) ||
        (w.chain_id !== null && !isConsoleId(w.chain_id)) ||
        (w.driver_id !== null && !missionSafe(w.driver_id)) ||
        (s.action === 'branch') !== (w.chain_id !== null) ||
        (w.driver_id !== null && !['advance', 'branch'].includes(s.action))) bad('with');
    if (s.speed !== null && !MISSION_SPEEDS.includes(s.speed)) bad('speed');
    if (Object.hasOwn(s, 'limits')) {
      const lim = s.limits;
      if (!isObject(lim) || Object.keys(lim).length === 0 || !Object.keys(lim).every(m => STEER_LIMITS.includes(m)) ||
          ['usd_total', 'usd_per_role'].some(m => Object.hasOwn(lim, m) && (cents(lim[m]) === null || cents(lim[m]) === 0)) ||
          (Object.hasOwn(lim, 'fanout_width') &&
           (!Number.isSafeInteger(lim.fanout_width) || lim.fanout_width < 1 || lim.fanout_width > 32))) bad('limits');
    }
    if (!isNonce(s.nonce)) bad('nonce');
    if (!isTime(s.at_ms)) bad('at_ms');
    return;
  }
  if (!missionSafe(s.mission_id)) bad('mission_id');
  const where = s.where;
  if (!isObject(where) || !['repo', 'target'].includes(where.kind)) bad('where');
  if (where.kind === 'repo') {
    if (!sameMembers(where, ['kind', 'repo', 'commit', 'paths']) ||
        typeof where.repo !== 'string' || !MISSION_REPO.test(where.repo) ||
        typeof where.commit !== 'string' || !MISSION_SHA.test(where.commit) ||
        !sortedDistinct(where.paths, missionPath, 64)) bad('where');
  } else if (!sameMembers(where, ['kind', 'target']) || !missionSafe(where.target)) {
    bad('where');
  }
  const what = s.what;
  if (!sameMembers(what, ['mode', 'chain_ids', 'goal']) || !MISSION_MODES.includes(what.mode) ||
      !sortedDistinct(what.chain_ids, isConsoleId, 512) || (what.mode === 'full') !== (what.chain_ids.length === 0) ||
      (what.goal !== null && !missionText(what.goal, 200))) bad('what');
  const who = s.who;
  if (!sameMembers(who, ['roles']) || !sameMembers(who.roles, MISSION_ROLES)) bad('who');
  for (const role of MISSION_ROLES) {
    const ds = who.roles[role];
    if (!Array.isArray(ds) || ds.length < 1 || ds.length > 5 || !ds.every(missionSafe) ||
        new Set(ds).size !== ds.length) bad('who');
  }
  const limits = s.limits;
  if (!sameMembers(limits, [...MISSION_LIMITS,
    ...(isObject(limits) && Object.hasOwn(limits, 'hold_lapse_seconds') ? ['hold_lapse_seconds'] : [])])) {
    bad('limits');
  }
  if (Object.hasOwn(limits, 'hold_lapse_seconds') && (!Number.isSafeInteger(limits.hold_lapse_seconds) ||
      limits.hold_lapse_seconds < HOLD_LAPSE_MIN || limits.hold_lapse_seconds > HOLD_LAPSE_MAX)) bad('limits');
  const [perRole, total, reserve] = ['usd_per_role', 'usd_total', 'wrap_up_reserve_usd'].map(m => cents(limits[m]));
  if (perRole === null || total === null || reserve === null || perRole === 0 || total === 0 ||
      total < 7 * perRole + reserve ||
      !Number.isSafeInteger(limits.fanout_width) || limits.fanout_width < 1 || limits.fanout_width > 32 ||
      !Number.isSafeInteger(limits.max_depth) || limits.max_depth < 1 || limits.max_depth > 32 ||
      !MISSION_SPEEDS.includes(limits.speed)) bad('limits');
  if (typeof s.data_leaves_machine !== 'boolean') bad('data_leaves_machine');
  if (!isDigest(s.scope_receipt_digest)) bad('scope_receipt_digest');
  if (!missionText(s.brief, 2048)) bad('brief');
  if (!isNonce(s.nonce)) bad('nonce');
  if (!isTime(s.at_ms)) bad('at_ms');
  if (s.brief !== missionBrief(s)) refuse('the brief is not the sentence this mission makes');
}

// A driver or coverage record in these bytes, or null (they are then checked as an envelope).
function missionUnsigned(bytes) {
  if (bytes.length > BLU4_LIMIT) return null;
  let value;
  try {
    value = parseStrict(decodeUtf8(bytes));
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return null;
  }
  if (!isObject(value) || ![DRIVER, MCOV].includes(value.schema) || Object.hasOwn(value, 'statement')) return null;
  return value;
}

// Shape of an unsigned predator.driver/v1.
function checkDriver(d) {
  if (!sameMembers(d, DRIVER_FIELDS)) refuse('not a ' + DRIVER + ' (unexpected or missing members)');
  if (!missionSafe(d.driver_id)) refuse('invalid driver driver_id');
  if (!DRIVER_KINDS.includes(d.kind)) refuse('invalid driver kind');
  const m = d.model_id;
  if (typeof m !== 'string' || !DRIVER_MODEL.test(m) || m.split('/')[0] === 'openrouter' ||
      DRIVER_ALIASES.includes(m.slice(m.indexOf('/') + 1).toLowerCase())) {
    refuse('invalid driver model_id (one exact provider/model id, not a router or alias)');
  }
  if (!missionSafe(d.endpoint_class)) refuse('invalid driver endpoint_class');
  const off = d.sends_data_off_machine;
  if (typeof off !== 'boolean' || (d.kind === 'api' && !off) || (d.kind === 'offline' && off)) {
    refuse('invalid driver sends_data_off_machine');
  }
  const ref = d.secret_ref;
  if (ref !== null && (typeof ref !== 'string' || !SECRET_REF.test(ref) || d.kind === 'offline')) {
    refuse('invalid driver secret_ref');
  }
  if (ref !== null && SECRET_LIKE.test(ref.slice(ref.indexOf(':') + 1))) refuse('driver secret_ref looks like a key itself');
}

// Shape of an unsigned predator.mission-coverage/v1, and its tie to a mission given earlier in the run.
function checkMissionCoverage(c, missions) {
  if (!sameMembers(c, MCOV_FIELDS)) refuse('not a ' + MCOV + ' (unexpected or missing members)');
  if (!missionSafe(c.mission_id) || !isDigest(c.mission_digest)) refuse('invalid coverage mission');
  const rows = c.chains;
  if (!Array.isArray(rows) || rows.length === 0) refuse('invalid coverage chains');
  const counts = new Map();
  rows.forEach((row, i) => {
    if (!sameMembers(row, ['chain_id', 'state', 'reason', 'records']) || !isConsoleId(row.chain_id) ||
        !MCOV_STATES.includes(row.state) || !sortedDistinct(row.records, isDigest, 64) ||
        (i > 0 && !(rows[i - 1].chain_id < row.chain_id))) refuse('invalid coverage row');
    if ((row.state === 'not_applicable') !== (row.reason !== null) ||
        (row.reason !== null && !missionText(row.reason, 256))) {
      refuse('invalid coverage reason (only not_applicable carries one)');
    }
    if (row.state === 'verified' && row.records.length === 0) {
      refuse("coverage says verified with no record: verified needs the native check's receipt");
    }
    if (row.state === 'not_tried' && row.records.length > 0) refuse('coverage says not_tried but cites records');
    counts.set(row.state, (counts.get(row.state) ?? 0) + 1);
  });
  const m = missions.get(c.mission_digest);
  let note = ' | mission not given';
  if (m !== undefined) {
    if (m.mission_id !== c.mission_id) refuse("coverage mission_id is not its mission's");
    if (['picked', 'suggested'].includes(m.what.mode) &&
        JSON.stringify(rows.map(r => r.chain_id)) !== JSON.stringify(m.what.chain_ids)) {
      refuse("coverage rows are not its mission's chains");
    }
    note = '';
  }
  return MCOV_STATES.filter(k => counts.has(k)).map(k => counts.get(k) + ' ' + k).join(', ') + note;
}

// A mission's drivers, and a steer's mission, when they are given earlier in the run.
function checkMissionLinks(r, used) {
  const s = r.statement;
  if (s.schema === MISSION) {
    const named = [...new Set(Object.values(s.who.roles).flat())].sort();
    for (const d of named) {
      const g = used.drivers.get(d);
      if (g && g.sends_data_off_machine && !s.data_leaves_machine) {
        refuse('driver ' + d + ' sends data off the machine and the mission says none leaves');
      }
    }
    used.missions.set(r.digest, s);
    return;
  }
  const m = used.missions.get(s.mission_digest);
  if (m === undefined) return;
  if (m.mission_id !== s.mission_id) refuse("steer mission_id is not its mission's");
  const w = s.with;
  if (w.chain_id !== null && ['picked', 'suggested'].includes(m.what.mode) && !m.what.chain_ids.includes(w.chain_id)) {
    refuse('steer opens a chain outside its mission');
  }
  if (w.driver_id !== null && !Object.values(m.who.roles).some(ds => ds.includes(w.driver_id))) {
    refuse('steer names a driver its mission does not');
  }
  for (const name of Object.keys(s.limits ?? {}).sort()) {
    const value = s.limits[name];
    const signed = m.limits[name];
    if (name === 'fanout_width' ? value > signed : cents(value) > cents(signed)) {
      refuse('steer raises ' + name + ' above what its mission signed');
    }
  }
}

function missionNote(r, used) {
  const s = r.statement;
  if (s.schema === MISSION) {
    const w = s.where;
    const place = w.kind === 'repo' ? w.repo + '@' + w.commit.slice(0, 12) : 'guest ' + w.target;
    const missing = [...new Set(Object.values(s.who.roles).flat())].sort().filter(d => !used.drivers.has(d));
    const hold = s.limits.hold_lapse_seconds;
    return ' | mission ' + s.mission_id + ' ' + place + ' ' + s.what.mode +
      (hold !== undefined ? ' | holds wait ' + hold + 's' : '') +
      (missing.length ? ' | drivers not given: ' + missing.join(', ') : ' | drivers given');
  }
  const lim = s.limits ?? {};
  return ' | steer ' + s.action + ' ' + s.node_id + ' of ' + s.mission_id +
    (Object.keys(lim).length ? ' | limits ' + STEER_LIMITS.filter(m => Object.hasOwn(lim, m)).map(m => m + ' ' + lim[m]).join(', ') : '') +
    (used.missions.has(s.mission_digest) ? '' : ' | mission not given');
}

function consoleNote(r, cards, used) {
  const s = r.statement;
  if (s.schema === MISSION || s.schema === STEER) return missionNote(r, used);
  if (s.schema === APPR) return ' | ' + s.answer + ' card ' + s.card_id + (cards.has(s.card_id) ? '' : ' | card not given');
  return ' | start ' + s.chain_id + ' on ' + s.target;
}

function capabilityAt(cap, at, label) {
  if (at < cap.not_before_ms) refuse('capability is not yet valid at the ' + label + ' time');
  if (at >= cap.expires_at_ms) refuse('capability expired before the ' + label + ' time');
}

// The group a decision is shown in: its rule, rule version and the facts its cited observations carry.
export async function answerGroupKey(ruleId, ruleDigest, observations) {
  const facts = observations.map(o => ({ plane: o.plane, state: o.state, facts_digest: o.facts_digest }))
    .sort((a, b) => (a.plane < b.plane ? -1 : a.plane > b.plane ? 1 : a.state < b.state ? -1 : a.state > b.state ? 1
      : a.facts_digest < b.facts_digest ? -1 : a.facts_digest > b.facts_digest ? 1 : 0));
  const group = { schema: ANSWER_GROUP, rule_id: ruleId, rule_digest: ruleDigest, facts };
  return 'sha256:' + await sha256hex(utf8(canonicalJson(group)));
}

// Every decision a group answer names is an earlier hold or would-hold in its group. The group is
// recomputed from each decision, so an answer naming a decision it was not shown is refused.
async function checkGroupAnswerLinks(s, seen) {
  for (const d of s.decisions) {
    const decision = seen.get(d);
    if (!decision || (decision.schema !== HOLD && decision.schema !== WOULD)) {
      refuse('group answer names a decision that is not an earlier hold or would-hold in this run');
    }
    const p = decision.statement;
    if (p.rule_id !== s.rule_id) refuse('group answer names a decision for another rule');
    if (s.generation <= p.generation) refuse('generation does not rise above a decision it answers');
    if (s.at_ms < p.at_ms) refuse('group answer is dated before a decision it answers');
    const cited = p.evidence.map(e => seen.get(e).statement);
    if (await answerGroupKey(s.rule_id, s.rule_digest, cited) !== s.group) {
      refuse('group answer names a decision it was not shown (its rule or cited facts differ from the group)');
    }
  }
}

function checkBlu4Links(r, seen) {
  const s = r.statement;
  if (seen.has(r.digest)) refuse('object appears twice in this run');
  if (CONSOLE.includes(s.schema)) return;
  if (s.parent === null) {
    if (s.schema === HOLD || s.schema === WOULD || s.schema === REC || s.schema === LRES || s.schema === ANS ||
        (s.schema === ACT && s.trigger !== 'operator')) {
      refuse('a root is not allowed for ' + s.schema);
    }
  } else {
    const parent = seen.get(s.parent);
    if (!parent) refuse('parent is not an earlier object in this run');
    const p = parent.statement;
    if (!BLU4_PARENTS[s.schema].includes(p.schema)) refuse('parent kind ' + p.schema + ' is not allowed for ' + s.schema);
    if (s.generation <= p.generation) refuse('generation does not rise above the parent');
    if ((s.schema === OBS || s.schema === CAP || s.schema === LSTOP || s.schema === LRES) && parent.signer !== r.signer) {
      refuse('parent has a different signer');
    }
    if (s.schema === ACT || s.schema === REC) {
      if (parent.signer !== r.signer) refuse('parent has a different signer');
      if (p.incident_id !== s.incident_id) refuse('parent has a different incident_id');
    }
    if (s.schema === ANS) {
      if (p.incident_id !== s.incident_id || p.host_id !== s.host_id || p.rule_id !== s.rule_id) {
        refuse('answer names another incident, host or rule than its decision');
      }
      if (s.at_ms < p.at_ms) refuse('answer is dated before its decision');
    }
  }
  if (s.schema === HOLD || s.schema === WOULD) {
    if (!s.evidence.includes(s.parent)) refuse('evidence must include the parent');
    for (const d of s.evidence) {
      const e = seen.get(d);
      if (!e || e.schema !== OBS) refuse('evidence names an object that is not an earlier observation');
      if (e.statement.host_id !== s.host_id || e.statement.rule_id !== s.rule_id) {
        refuse('evidence observation is for another host or rule');
      }
      if (e.statement.at_ms > s.at_ms) refuse('evidence observation is dated after the hold');
    }
  }
  if (s.schema === ACT && s.trigger === 'hold') {
    const hold = seen.get(s.parent);
    if (hold.schema !== HOLD) refuse('a hold-triggered action needs a hold as its parent');
    const capability = seen.get(s.capability);
    if (!capability || capability.schema !== CAP) refuse('capability is not an earlier capability in this run');
    const c = capability.statement;
    if (c.audience !== r.signer) refuse('capability is for another receiver');
    capabilityAt(c, s.at_ms, 'action');
    const inScope = c.scope.some(e => e.action === s.action && e.host_id === s.target.host_id &&
      e.resource_kind === s.target.resource_kind && e.resource_id === s.target.resource_id &&
      e.resource_generation === s.target.resource_generation);
    if (!inScope) refuse('action and target are outside the capability scope');
    if (s.target.host_id !== hold.statement.host_id) refuse('target host differs from the hold');
    const planes = new Set(hold.statement.evidence.map(d => seen.get(d).statement.plane)).size;
    if (planes < c.minimum_independent_planes) {
      refuse('independent plane count is ' + planes + '; the capability requires ' + c.minimum_independent_planes);
    }
  }
  if ((s.schema === LSTOP || s.schema === LRES) && s.parent !== null && s.at_ms < seen.get(s.parent).statement.at_ms) {
    refuse('parent is dated after this record');
  }
  if (s.schema === LRES) {
    if (!s.lifts.includes(s.parent)) refuse('a resume must lift the stop it follows');
    for (const d of s.lifts) {
      const stop = seen.get(d);
      if (!stop || stop.schema !== LSTOP || stop.signer !== r.signer) {
        refuse('lifts a record that is not an earlier stop by this receiver');
      }
    }
  }
  if (s.schema === REC) {
    const p = seen.get(s.parent).statement;
    if (s.action !== p.action || canonicalJson(s.target) !== canonicalJson(p.target)) {
      refuse('recovery action or target differs from its parent');
    }
    if (s.from_state !== p.to_state || s.to_state !== p.from_state) {
      refuse('recovery states are not the parent states swapped');
    }
    if (s.trigger === 'recovery') {
      if (s.capability !== p.capability) refuse('recovery capability differs from its parent');
      const capability = seen.get(s.capability);
      if (!capability) refuse('capability is not an earlier capability in this run');
      capabilityAt(capability.statement, s.at_ms, 'recovery');
    }
  }
}

async function cmdBlu4(opts, cwd, fs) {
  const trust = await loadBlu4Trust(opts.trust, cwd, fs);
  const out = ['Trusted BLU4 file ' + opts.trust + ' (' + trust.byId.size + (trust.byId.size === 1 ? ' key)' : ' keys)')];
  const seen = new Map();
  const order = [];
  const cards = new Map();
  const used = { nonces: new Set(), cards: new Set(), drivers: new Map(), missions: new Map() };
  for (const name of opts.positional) {
    try {
      const bytes = fs.read(resolvePath(cwd, name));
      if (bytes === null) refuse('cannot read file');
      const card = approvalCard(bytes);
      if (card !== null) {
        const digest = await checkApprovalCard(card);
        if (cards.has(card.card_id)) refuse('card appears twice in this run');
        cards.set(card.card_id, { card, digest });
        out.push(name + ' CARD | ' + CARD + ' | ' + card.kind + ' ' + card.card_id + ' | ' + digest);
        continue;
      }
      const extra = missionUnsigned(bytes);
      if (extra !== null && extra.schema === DRIVER) {
        checkDriver(extra);
        const digest = 'sha256:' + await sha256hex(utf8(canonicalJson(extra)));
        if (used.drivers.has(extra.driver_id)) refuse('driver appears twice in this run');
        used.drivers.set(extra.driver_id, extra);
        out.push(name + ' DRIVER | ' + DRIVER + ' | ' + extra.kind + ' ' + extra.driver_id + ' ' + extra.model_id +
          (extra.sends_data_off_machine ? ' | sends data off the machine' : '') + ' | ' + digest);
        continue;
      }
      if (extra !== null) {
        const summary = checkMissionCoverage(extra, used.missions);
        out.push(name + ' COVERAGE | ' + MCOV + ' | ' + extra.mission_id + ' | ' + summary + ' | ' + 'sha256:' + await sha256hex(utf8(canonicalJson(extra))));
        continue;
      }
      const r = await verifyBlu4Bytes(bytes, trust);
      if (r.schema === GANS) {
        if (seen.has(r.digest)) refuse('object appears twice in this run');
        await checkGroupAnswerLinks(r.statement, seen);
      } else {
        checkBlu4Links(r, seen);
      }
      if (CONSOLE.includes(r.schema)) checkConsoleLinks(r, cards, used);
      seen.set(r.digest, r);
      order.push(r);
      const note = r.schema === OBS && r.statement.rule_id === SENSOR_STOP_RULE ? ' | sensor stopped cleanly'
        : CONSOLE.includes(r.schema) ? consoleNote(r, cards, used) : '';
      out.push(name + ' PASS | ' + r.schema + ' | ' + r.profile + ' | ' + r.role + ' ' + r.signer + ' | ' + r.digest +
        note);
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      out.push(name + ' FAIL | ' + error.message);
      out.push('Verdict FAIL');
      return { code: 1, out };
    }
  }
  const parents = new Set(order.map(r => r.statement.parent ?? null));
  out.push('Heads ' + order.filter(r => !parents.has(r.digest)).map(r => r.digest).join(' '));
  out.push(BLU4_PASS);
  return { code: 0, out };
}

// ---------- commands ----------

const trustLine = trust => 'Trusted ' + trust.source + ' (' + trust.keys.length +
  (trust.keys.length === 1 ? ' key)' : ' keys)');

async function cmdReceipt(opts, cwd, fs) {
  const trust = await loadTrust(opts, cwd, fs);
  const out = [trustLine(trust)];
  const name = opts.positional[0];
  const bytes = fs.read(resolvePath(cwd, name));
  if (bytes === null) {
    out.push(name + ' FAIL | cannot read file');
    out.push('Verdict FAIL');
    return { code: 1, out };
  }
  const r = await verifyReceiptBytes(bytes, trust, opts);
  out.push(r.ok ? passLine(name, r) : name + ' FAIL | ' + r.reason);
  out.push(r.ok ? PASS_NOTE : 'Verdict FAIL');
  return { code: r.ok ? 0 : 1, out };
}

// A mission's chain (Lane 181, docs/research/r4d-mission-records-v1.md) keeps each record beside its link:
// NNNN.json next to NNNN.link.json. For those chains the record files are opened and checked against the digest
// each link signed, so a record edited after signing fails here, not only when coverage is rebuilt.
const MISSION_CHAIN_PREFIX = 'predator-mission/';
const LINK_SUFFIX = '.link.json';

async function missionChainRecords(names, results, cwd, fs, problems, notes) {
  let checked = 0;
  const seen = []; // [subject, record, digest] of every earlier link whose record matched its digest
  for (let i = 0; i < names.length; i += 1) {
    const name = names[i];
    if (!name.endsWith(LINK_SUFFIX)) {
      problems.push('link ' + i + ': a mission chain link is named NNNN.link.json, beside its record NNNN.json');
      continue;
    }
    const record = name.slice(0, -LINK_SUFFIX.length) + '.json';
    const data = fs.read(resolvePath(cwd, record));
    if (data === null) {
      problems.push('link ' + i + ': record ' + record + ' is missing');
      continue;
    }
    let value;
    try {
      value = parseStrict(decodeUtf8(data));
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      problems.push('link ' + i + ': record ' + record + ' cannot be read (' + error.message + ')');
      continue;
    }
    if ('sha256:' + await sha256hex(new TextEncoder().encode(canonicalJson(value))) !== results[i].statement.payload_digest) {
      problems.push('link ' + i + ': record ' + record + ' does not match the digest its link signed (changed after signing)');
      continue;
    }
    checked += 1;
    studyRecord(i, results[i].statement, value, results, problems, notes, seen);
    seen.push([results[i].statement.subject, value, results[i].statement.payload_digest]);
  }
  return checked;
}

// The OSS repair study's records (docs/research/r4d-registered-check-v1.md). A link whose subject names one of them
// has its record's shape checked here, and the records it rests on, so a record re-signed with a claim its own
// members do not support fails, as well as one changed after signing.
const STUDY_DIGEST = /^sha256:[0-9a-f]{64}$/;
const STUDY_SHA = /^[0-9a-f]{40}$/;
const STUDY_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const STUDY_REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const REGISTERED_CHECK = 'predator.registered-check/v1';
const REGISTERED_FIELDS = ['at_ms', 'commit', 'mission_digest', 'mission_id', 'repo', 'result', 'schema',
  'target_digest', 'target_id', 'tree'].sort();
const CHECK_RESULT_FIELDS = ['build_digest', 'build_exits', 'build_output_digest', 'program_digest', 'runs',
  'source_digest', 'verdict'];
const CHECK_VERDICTS = ['red', 'green', 'broken', 'unbuilt'];

const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const sameKeys = (v, keys) => isPlainObject(v) && JSON.stringify(Object.keys(v).sort()) === JSON.stringify(keys);
const studyInt = (v, hi) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= hi;
const studyDigest = v => typeof v === 'string' && STUDY_DIGEST.test(v);

function checkResultProblem(r) {
  if (!sameKeys(r, CHECK_RESULT_FIELDS)) return 'a check result has ' + CHECK_RESULT_FIELDS.join(', ');
  for (const k of ['source_digest', 'build_digest', 'build_output_digest']) {
    if (!studyDigest(r[k])) return k + ' is a digest';
  }
  const be = r.build_exits;
  if (!Array.isArray(be) || !be.length || be.length > 16 || !be.every(x => studyInt(x, 255)) ||
      be.slice(0, -1).some(x => x !== 0)) {
    return 'build_exits are the steps that ran; only the last may be non-zero';
  }
  if (r.program_digest !== null && !studyDigest(r.program_digest)) return 'program_digest is null or a digest';
  const runs = r.runs;
  if (!Array.isArray(runs) || runs.length > 32 ||
      !runs.every(x => sameKeys(x, ['exit_code', 'output_digest']) && studyInt(x.exit_code, 255) &&
        studyDigest(x.output_digest))) {
    return 'runs is a list of {exit_code, output_digest}';
  }
  if (!CHECK_VERDICTS.includes(r.verdict)) return 'verdict is red, green, broken or unbuilt';
  const built = be[be.length - 1] === 0 && r.program_digest !== null;
  if ((r.verdict === 'unbuilt') !== !built) return 'unbuilt exactly when a build step failed or no program was built';
  if ((r.verdict === 'unbuilt') !== !runs.length) return 'a built check runs at least once, and an unbuilt one never';
  return null;
}

function registeredCheckProblem(st, value, results) {
  const missionId = st.chain_id.slice(MISSION_CHAIN_PREFIX.length);
  if (!isPlainObject(value) || value.schema !== REGISTERED_CHECK || !sameKeys(value, REGISTERED_FIELDS)) {
    return 'not a ' + REGISTERED_CHECK + ' with ' + REGISTERED_FIELDS.join(', ');
  }
  if (value.mission_id !== missionId || value.mission_digest !== results[0].statement.payload_digest) {
    return 'names another mission than link 0';
  }
  if (value.target_id !== st.subject.slice('registered-check/'.length) || !STUDY_ID.test(String(value.target_id))) {
    return "target_id differs from its link's subject";
  }
  if (!studyDigest(value.target_digest)) return 'target_digest is a digest';
  if (typeof value.repo !== 'string' || !STUDY_REPO.test(value.repo) || typeof value.commit !== 'string' ||
      !STUDY_SHA.test(value.commit) || typeof value.tree !== 'string' || !STUDY_SHA.test(value.tree)) {
    return "names the repo, the full commit and that commit's tree";
  }
  if (!studyInt(value.at_ms, 2 ** 53 - 1)) return 'at_ms is a whole number';
  return checkResultProblem(value.result);
}

const REPAIR = 'predator.repair/v1';
const REPAIR_FIELDS = ['at_ms', 'chain_id', 'check_after', 'check_before', 'commit', 'files', 'finding_id',
  'functions', 'mission_digest', 'mission_id', 'native_check_digest', 'node_id', 'outcome', 'patch_digest', 'reason',
  'registered_check_digest', 'repo', 'schema', 'suite_after', 'suite_before', 'target_digest', 'target_id'].sort();
const STUDY_PATH = /^[A-Za-z0-9_.@+-][A-Za-z0-9_.@+/-]{0,255}$/;
const STUDY_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/;
const byCodePoint = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function suiteProblem(u, what) {
  if (!sameKeys(u, ['command_digest', 'exits', 'output_digest']) || !studyDigest(u.command_digest) ||
      !studyDigest(u.output_digest) || !Array.isArray(u.exits) || !u.exits.length || u.exits.length > 16 ||
      !u.exits.every(x => studyInt(x, 255))) {
    return what + ' is {command_digest, exits, output_digest}';
  }
  return null;
}

function repairOutcome(v) {
  if (v.check_before.verdict !== 'red') return ['failed', 'not_red_before'];
  if (v.check_after === null) return ['failed', 'not_applied'];
  const after = v.check_after.verdict;
  if (after !== 'green') return ['failed', { unbuilt: 'unbuilt_after', red: 'still_red', broken: 'broken_after' }[after]];
  if (v.suite_before === null) return ['failed', 'no_suite'];
  const pass = u => JSON.stringify(u.exits.map(x => x === 0));
  if (pass(v.suite_before) !== pass(v.suite_after)) return ['failed', 'suite_changed'];
  return ['repaired', null];
}

function repairProblem(st, v, results, seen) {
  const missionId = st.chain_id.slice(MISSION_CHAIN_PREFIX.length);
  if (!isPlainObject(v) || v.schema !== REPAIR || !sameKeys(v, REPAIR_FIELDS)) {
    return 'not a ' + REPAIR + ' with ' + REPAIR_FIELDS.join(', ');
  }
  if (v.mission_id !== missionId || v.mission_digest !== results[0].statement.payload_digest) {
    return 'names another mission than link 0';
  }
  if (v.chain_id !== st.subject.slice('repair/'.length)) return "chain_id differs from its link's subject";
  if (!['node_id', 'finding_id', 'target_id'].every(k => typeof v[k] === 'string' && STUDY_ID.test(v[k]))) {
    return 'names the node, the finding and the target';
  }
  if (!['native_check_digest', 'registered_check_digest', 'target_digest', 'patch_digest'].every(k => studyDigest(v[k]))) {
    return 'native_check_digest, registered_check_digest, target_digest and patch_digest are digests';
  }
  if (typeof v.repo !== 'string' || !STUDY_REPO.test(v.repo) || typeof v.commit !== 'string' || !STUDY_SHA.test(v.commit)) {
    return 'names the repo and the full pinned commit';
  }
  if (!studyInt(v.at_ms, 2 ** 53 - 1)) return 'at_ms is a whole number';
  const native = seen.filter(x => x[2] === v.native_check_digest);
  if (!native.length || native[0][0] !== 'native-check/' + v.chain_id || !isPlainObject(native[0][1]) ||
      native[0][1].exit_code !== 0 || native[0][1].node_id !== v.node_id || native[0][1].finding_id !== v.finding_id) {
    return 'does not rest on a passing native check for its chain, node and finding earlier in this chain';
  }
  const regd = seen.filter(x => x[2] === v.registered_check_digest);
  if (!regd.length || typeof regd[0][0] !== 'string' || !regd[0][0].startsWith('registered-check/') ||
      !isPlainObject(regd[0][1]) || regd[0][1].target_id !== v.target_id ||
      regd[0][1].target_digest !== v.target_digest || regd[0][1].commit !== v.commit ||
      !isPlainObject(regd[0][1].result) || regd[0][1].result.verdict !== 'red') {
    return 'does not rest on the red registered check of its target earlier in this chain';
  }
  const files = v.files;
  if (!Array.isArray(files) || files.length > 64 ||
      !files.every(f => sameKeys(f, ['after', 'before', 'path']) && typeof f.path === 'string' &&
        STUDY_PATH.test(f.path) && !f.path.split('/').includes('..') &&
        ['before', 'after'].every(k => f[k] === null || studyDigest(f[k])) && (f.before !== null || f.after !== null)) ||
      JSON.stringify(files.map(f => f.path)) !== JSON.stringify([...new Set(files.map(f => f.path))].sort(byCodePoint))) {
    return 'files is a list of {path, before, after}, sorted by path';
  }
  const paths = new Set(files.map(f => f.path));
  const fn = v.functions;
  const pairKey = f => JSON.stringify([f.path, f.name]);
  if (!Array.isArray(fn) || fn.length > 128 ||
      !fn.every(f => sameKeys(f, ['name', 'path']) && paths.has(f.path) && typeof f.name === 'string' &&
        STUDY_NAME.test(f.name)) ||
      JSON.stringify(fn.map(pairKey)) !== JSON.stringify([...new Set(fn.map(pairKey))].map(k => JSON.parse(k))
        .sort((a, b) => byCodePoint(a[0], b[0]) || byCodePoint(a[1], b[1])).map(p => JSON.stringify(p)))) {
    return 'functions is a sorted list of {path, name} in the files changed';
  }
  let why = checkResultProblem(v.check_before);
  if (why) return 'check_before: ' + why;
  const applied = v.check_after !== null;
  if (applied) {
    why = checkResultProblem(v.check_after);
    if (why) return 'check_after: ' + why;
  }
  if (applied !== (files.length > 0)) {
    return 'a patch that applied names the files it changed, and one that did not names none';
  }
  for (const k of ['suite_before', 'suite_after']) {
    if (v[k] !== null) {
      why = suiteProblem(v[k], k);
      if (why) return why;
    }
  }
  if ((v.suite_after !== null) !== (applied && v.suite_before !== null)) {
    return 'the suite runs after the patch exactly when it ran before and the patch applied';
  }
  if (v.suite_after !== null && (v.suite_after.exits.length !== v.suite_before.exits.length ||
      v.suite_after.command_digest !== v.suite_before.command_digest)) {
    return 'the suite after is the suite before';
  }
  const [out, reason] = repairOutcome(v);
  if (v.outcome !== out || v.reason !== reason) return "the outcome is not the one the record's checks and suite give";
  return null;
}

function studyRecord(i, st, value, results, problems, notes, seen) {
  const subject = st.subject;
  if (typeof subject !== 'string') return;
  if (subject.startsWith('repair/')) {
    const why = repairProblem(st, value, results, seen);
    if (why) {
      problems.push('link ' + i + ': repair breaks its format (' + why + ')');
      return;
    }
    const said = value.outcome === 'repaired' ? 'repaired: check red to green, suite as before'
      : 'failed attempt: ' + value.reason;
    notes.push('Repair PASS | ' + quote(value.chain_id) + ' | ' + said + ' | patch ' + value.patch_digest.slice(0, 19));
    return;
  }
  if (isPlainObject(value) && value.schema === REPAIR) {
    problems.push('link ' + i + ': a repair is linked as repair/<chain_id>');
    return;
  }
  if (subject.startsWith('registered-check/')) {
    const why = registeredCheckProblem(st, value, results);
    if (why) {
      problems.push('link ' + i + ': registered check breaks its format (' + why + ')');
      return;
    }
    const n = value.result.runs.length;
    notes.push('Registered check PASS | ' + quote(value.target_id) + ' | ' + value.result.verdict + ' at ' +
      value.commit.slice(0, 12) + ' | ' + n + (n === 1 ? ' run' : ' runs'));
  } else if (isPlainObject(value) && value.schema === REGISTERED_CHECK) {
    problems.push('link ' + i + ': a registered check is linked as registered-check/<target_id>');
  }
}

// R4D-P1 scan chains (docs/research/r4d-scan-records-v1.md). A chain whose id starts with predator-scan/ holds the
// pre-engagement scanner's records: link 0 is the signed mission record, every later link carries one
// predator.scan-result/v1 or the predator.scan-sweep/v1 that closes a sweep. Each record is opened beside its link,
// held to its format, and the chain must end in a sweep record, so a record that was changed, removed, re-signed
// with a claim its own members do not support, or cut off the end fails here.
const SCAN_CHAIN_PREFIX = 'predator-scan/';
const SCAN_RESULT = 'predator.scan-result/v1';
const SCAN_SWEEP = 'predator.scan-sweep/v1';
const SCAN_CORE = ['check_id', 'check_version', 'system', 'asset_id', 'inputs', 'baseline_digest', 'answer',
  'differences', 'reason', 'settle', 'fresh_until_ms'];
const SCAN_RESULT_FIELDS = [...SCAN_CORE, 'schema', 'mission_id', 'mission_digest', 'as_of_ms', 'result_digest',
  'cached_from'].sort();
const SCAN_SWEEP_FIELDS = ['schema', 'mission_id', 'mission_digest', 'sweep', 'pool_digest', 'registry_digest',
  'authorization_digest', 'as_of_ms', 'ended', 'results', 'skipped', 'uncovered', 'counts'].sort();
const SCAN_COUNTS = ['checks', 'ran', 'cached', 'skipped', 'matches', 'differs', 'cannot_tell', 'artifacts',
  'artifacts_covered'].sort();
const SCAN_ANSWERS = ['matches', 'differs', 'cannot_tell'];
const SCAN_SKIPS = ['no_artifact_of_its_kinds', 'stopped'];
const SCAN_MAX = 2 ** 53 - 1;
const SCAN_CHECK = /^r4d\.[a-z][a-z0-9-]{0,47}$/;
const SCAN_KIND = /^[a-z][a-z0-9]{0,31}\.[a-z][a-z0-9-]{0,31}$/;
const SCAN_WORD = /^[a-z][a-z0-9_.-]{0,63}$/;
const SCAN_NAME = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const SCAN_SUBJECT = /^(component|file|account-class):[a-z][a-z0-9-]{0,63}$/;
const SCAN_REF = /^[A-Za-z0-9_.:-]{1,128}$/;
const SCAN_FIELD = /^[a-z][a-z0-9.:\[\]{}_-]{0,95}$/;
const SCAN_QUOTED = /^(?:[ !#$&-\[\]-~]|%[0-9A-F]{2}){0,96}$/;
const SCAN_TEXT = /^[ -~]+$/;
const SCAN_TAGS = [['capec', /^CAPEC-[0-9]{1,5}$/], ['cwe', /^CWE-[0-9]{1,5}$/],
  ['mitre', /^(?:AML\.)?T[0-9]{4}(?:\.[0-9]{3})?$/]];

const scanStr = (v, pattern) => typeof v === 'string' && pattern.test(v);
const scanText = (v, limit) => typeof v === 'string' && v.length > 0 && v.length <= limit && SCAN_TEXT.test(v) &&
  v.replaceAll(' ', '') !== '' && !v.includes('"') && !v.includes('\\');
const scanRising = values => values.every((v, i) => i === 0 || values[i - 1] < v);

function scanWhere(w) {
  if (!sameKeys(w, ['at', 'index', 'name', 'quoted']) || !scanStr(w.at, SCAN_WORD)) return false;
  if (w.index !== null && !studyInt(w.index, SCAN_MAX)) return false;
  if (w.name !== null && !scanStr(w.name, SCAN_NAME)) return false;
  const q = w.quoted;
  return q === null || (sameKeys(q, ['source_field', 'text', 'text_digest', 'truncated']) &&
    scanStr(q.source_field, SCAN_FIELD) && typeof q.text === 'string' && q.text.length <= 96 &&
    SCAN_QUOTED.test(q.text) && studyDigest(q.text_digest) && typeof q.truncated === 'boolean');
}

function scanDifference(d) {
  if (!sameKeys(d, ['kind', 'more', 'subject', 'tags', 'where']) || !scanStr(d.kind, SCAN_WORD) ||
      !scanStr(d.subject, SCAN_SUBJECT) || !studyInt(d.more, SCAN_MAX) || !Array.isArray(d.where) ||
      d.where.length > 16 || !d.where.every(scanWhere) || !sameKeys(d.tags, ['capec', 'cwe', 'mitre'])) {
    return false;
  }
  for (const [name, pattern] of SCAN_TAGS) {
    const ids = d.tags[name];
    if (!Array.isArray(ids) || ids.length > 32 || !ids.every(x => scanStr(x, pattern)) || !scanRising(ids)) return false;
  }
  return true;
}

// The rules of a scan result that need no digest, in order. null when it keeps them all.
function scanResultShape(st, v, missionId, missionDigest) {
  if (!sameKeys(v, SCAN_RESULT_FIELDS) || v.schema !== SCAN_RESULT) {
    return 'not a ' + SCAN_RESULT + ' with ' + SCAN_RESULT_FIELDS.join(', ');
  }
  if (v.mission_id !== missionId || v.mission_digest !== missionDigest) return 'names another mission than link 0';
  if (!scanStr(v.check_id, SCAN_CHECK) || !scanStr(v.asset_id, STUDY_ID) ||
      st.subject !== 'scan-result/' + v.check_id + '/' + v.asset_id) {
    return "check_id and asset_id differ from its link's subject";
  }
  if (!studyInt(v.check_version, 65535) || v.check_version < 1 || !scanStr(v.system, SCAN_WORD)) {
    return 'names its check version and system';
  }
  const inputs = v.inputs;
  if (!Array.isArray(inputs) || inputs.length > 16 ||
      !inputs.every(x => sameKeys(x, ['digest', 'id', 'kind', 'role']) && scanStr(x.kind, SCAN_KIND) &&
        (x.role === 'export' || x.role === 'baseline') && scanStr(x.id, SCAN_REF) && studyDigest(x.digest)) ||
      !scanRising(inputs.map(x => x.kind))) {
    return 'inputs is a list of {kind, role, id, digest}, sorted by kind';
  }
  if (!SCAN_ANSWERS.includes(v.answer)) return 'answer is matches, differs or cannot_tell';
  const diffs = v.differences;
  if (!Array.isArray(diffs) || diffs.length > 64 || !diffs.every(scanDifference) ||
      !scanRising(diffs.map(d => d.kind))) {
    return 'differences is a list of {kind, subject, where, more, tags}, sorted by kind';
  }
  if ((v.answer === 'differs') !== (diffs.length > 0)) {
    return 'differs names at least one difference, and no other answer names any';
  }
  if (v.answer === 'cannot_tell') {
    if (!scanStr(v.reason, SCAN_WORD) || !scanText(v.settle, 256)) {
      return 'cannot_tell carries a reason and a settle line, and no other answer does';
    }
  } else if (v.reason !== null || v.settle !== null) {
    return 'cannot_tell carries a reason and a settle line, and no other answer does';
  }
  const fresh = v.fresh_until_ms;
  if (!studyInt(v.as_of_ms, SCAN_MAX) || (fresh !== null && !studyInt(fresh, SCAN_MAX)) ||
      (v.answer !== 'cannot_tell' && (!inputs.length || fresh === null || !(v.as_of_ms < fresh)))) {
    return 'matches and differs rest on inputs that were read and lapse after as_of_ms';
  }
  if (v.cached_from !== null && !studyDigest(v.cached_from)) return 'cached_from is null or a digest';
  return null;
}

const scanBaselinePairs = v => v.inputs.filter(x => x.role === 'baseline').map(x => [x.kind, x.digest]);
const scanCore = v => Object.fromEntries(SCAN_CORE.map(k => [k, v[k]]));

// The rules that need a digest: baseline is the digest of scanBaselinePairs (null when there are none), core the
// digest of scanCore, ran maps the digest of every earlier result that ran to its result digest.
function scanResultDigests(v, baseline, core, ran) {
  if (v.baseline_digest !== baseline) return 'baseline_digest is not the digest of the baseline inputs';
  if (v.result_digest !== core) return "result_digest is not the digest of this record's result";
  if (v.cached_from !== null && ran.get(v.cached_from) !== v.result_digest) {
    return 'cached_from names an earlier result of this chain that ran, with the same result digest';
  }
  return null;
}

function scanSweepProblem(v, missionId, missionDigest, since, sweeps) {
  if (!sameKeys(v, SCAN_SWEEP_FIELDS) || v.schema !== SCAN_SWEEP) {
    return 'not a ' + SCAN_SWEEP + ' with ' + SCAN_SWEEP_FIELDS.join(', ');
  }
  if (v.mission_id !== missionId || v.mission_digest !== missionDigest) return 'names another mission than link 0';
  if (!studyInt(v.sweep, SCAN_MAX) || !studyInt(v.as_of_ms, SCAN_MAX) ||
      !['pool_digest', 'registry_digest', 'authorization_digest'].every(k => studyDigest(v[k])) ||
      !['complete', 'stopped'].includes(v.ended)) {
    return 'a sweep record carries its number, three digests, as_of_ms and how it ended';
  }
  const { results, skipped, uncovered } = v;
  if (!Array.isArray(results) || results.length > 4096 ||
      !results.every(x => sameKeys(x, ['answer', 'asset_id', 'cached', 'check_id', 'record_digest']) &&
        scanStr(x.check_id, SCAN_CHECK) && scanStr(x.asset_id, STUDY_ID) && studyDigest(x.record_digest) &&
        SCAN_ANSWERS.includes(x.answer) && typeof x.cached === 'boolean') ||
      new Set(results.map(x => x.check_id + '/' + x.asset_id)).size !== results.length ||
      !Array.isArray(skipped) || skipped.length > 64 ||
      !skipped.every(x => sameKeys(x, ['check_id', 'reason']) && scanStr(x.check_id, SCAN_CHECK) &&
        SCAN_SKIPS.includes(x.reason)) ||
      !scanRising(skipped.map(x => x.check_id)) ||
      !Array.isArray(uncovered) || uncovered.length > 512 ||
      !uncovered.every(x => sameKeys(x, ['digest', 'id']) && scanStr(x.id, SCAN_REF) && studyDigest(x.digest)) ||
      !scanRising(uncovered.map(x => x.id))) {
    return 'results, skipped and uncovered are lists in their written shapes';
  }
  if (v.ended === 'complete' && skipped.some(x => x.reason === 'stopped')) {
    return 'only a stopped sweep skips a check because it stopped';
  }
  const c = v.counts;
  if (!sameKeys(c, SCAN_COUNTS) || !SCAN_COUNTS.every(k => studyInt(c[k], SCAN_MAX))) return 'counts do not add up';
  if (c.ran + c.cached !== results.length || c.cached !== results.filter(x => x.cached).length ||
      c.skipped !== skipped.length ||
      SCAN_ANSWERS.some(a => c[a] !== results.filter(x => x.answer === a).length) ||
      c.artifacts_covered + uncovered.length !== c.artifacts) {
    return 'counts do not add up';
  }
  if (v.sweep !== sweeps || canonicalJson(results) !== canonicalJson(since)) {
    return 'a sweep record lists exactly the results linked since the sweep before it, and counts sweeps from 0';
  }
  return null;
}

function scanSweepNote(v, n) {
  const c = v.counts;
  return 'Scan sweep PASS | sweep ' + v.sweep + ' | ' + v.ended + ' | ' + n + (n === 1 ? ' result' : ' results') +
    ' (' + c.cached + ' from cache), ' + c.skipped + ' skipped | matches ' + c.matches + ', differs ' + c.differs +
    ', cannot tell ' + c.cannot_tell;
}

const scanSince = (v, digest) => ({ check_id: v.check_id, asset_id: v.asset_id, record_digest: digest,
  answer: v.answer, cached: v.cached_from !== null });
const scanStarts = (subject, value, missionId) => subject === 'mission' && sameKeys(value, ['signatures', 'statement']) &&
  isPlainObject(value.statement) && value.statement.mission_id === missionId;

async function scanChainRecords(names, results, cwd, fs, problems, notes) {
  let checked = 0;
  const first = results[0].statement;
  const missionId = first.chain_id.slice(SCAN_CHAIN_PREFIX.length);
  const digestOf = async value => 'sha256:' + await sha256hex(new TextEncoder().encode(canonicalJson(value)));
  const ran = new Map(); // digest of every result that ran (not cached) -> its result digest
  let since = []; // the results linked since the last sweep record, as a sweep record lists them
  let sweeps = 0;
  let closed = false;
  for (let i = 0; i < names.length; i += 1) {
    const name = names[i];
    if (!name.endsWith(LINK_SUFFIX)) {
      problems.push('link ' + i + ': a scan chain link is named NNNN.link.json, beside its record NNNN.json');
      continue;
    }
    const record = name.slice(0, -LINK_SUFFIX.length) + '.json';
    const data = fs.read(resolvePath(cwd, record));
    if (data === null) {
      problems.push('link ' + i + ': record ' + record + ' is missing');
      continue;
    }
    let value;
    try {
      value = parseStrict(decodeUtf8(data));
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      problems.push('link ' + i + ': record ' + record + ' cannot be read (' + error.message + ')');
      continue;
    }
    const st = results[i].statement;
    if (await digestOf(value) !== st.payload_digest) {
      problems.push('link ' + i + ': record ' + record + ' does not match the digest its link signed (changed after signing)');
      continue;
    }
    checked += 1;
    if (problems.length) continue; // one format problem is enough; later links are still opened and matched
    if (i === 0) {
      if (!scanStarts(st.subject, value, missionId)) {
        problems.push('link 0: a scan chain starts with the signed mission record of its mission');
      }
      continue;
    }
    closed = st.subject === 'scan-sweep';
    let why;
    if (closed) {
      why = scanSweepProblem(value, missionId, first.payload_digest, since, sweeps);
    } else if (typeof st.subject === 'string' && st.subject.startsWith('scan-result/')) {
      why = scanResultShape(st, value, missionId, first.payload_digest);
      if (!why) {
        const pairs = scanBaselinePairs(value);
        why = scanResultDigests(value, pairs.length ? await digestOf(pairs) : null, await digestOf(scanCore(value)), ran);
      }
    } else {
      why = 'a scan chain links scan-result/<check_id>/<asset_id> and scan-sweep';
    }
    if (why) {
      problems.push('link ' + i + ': scan record breaks its format (' + why + ')');
      continue;
    }
    if (closed) {
      notes.push(scanSweepNote(value, since.length));
      sweeps += 1;
      since = [];
    } else {
      if (value.cached_from === null) ran.set(st.payload_digest, value.result_digest);
      since.push(scanSince(value, st.payload_digest));
    }
  }
  if (!problems.length && !closed) problems.push('the scan chain was cut short: it does not end in a sweep record');
  return checked;
}

// ---------- R4D-P5 tool records ----------
// docs/research/r4d-tool-records-v1.md. One file, one signed predator.driver-tool/v1 per line: every tool call a
// model's reply asked for in one driver run, run or refused. Mirrors the Python shell check for check.

const TOOL_RECORD = 'predator.driver-tool/v1';
const TOOL_FILE_SUFFIX = '.jsonl';
const TOOL_FILE_LIMIT = 8388608;
const TOOL_FIELDS = ['schema', 'signer', 'signer_key_fingerprint', 'mission_id', 'mission_digest', 'node_id',
  'chain_id', 'role', 'seq', 'prev', 'turn', 'call', 'step_record_digest', 'request_digest', 'tool', 'tool_digest',
  'arguments_digest', 'inputs', 'status', 'refusal', 'result_digest', 'result_bytes', 'budget_bytes', 'cache',
  'in_slice', 'at_ms'].sort();
const TOOL_REFUSALS = ['malformed', 'unknown_tool', 'tool_unavailable', 'outside_pool', 'outside_focus',
  'not_authorized', 'input_refused', 'not_cannot_tell', 'duplicate', 'too_many', 'no_turns_left', 'over_budget',
  'over_cap'];
const TOOL_NAME = /^[a-z][a-z0-9_]{0,23}(?:\.[a-z][a-z0-9_]{0,23}){0,2}$/;
const TOOL_DIGEST = /^sha256:[0-9a-f]{64}$/;
const TOOL_MAX_CALLS = 4;
const TOOL_MAX_TURNS = 3;
const TOOL_MAX_LINES = 64;
const TOOL_MAX_INPUTS = 16;
const TOOL_MAX_COUNT = 2 ** 31 - 1;
const toolDigest = v => typeof v === 'string' && TOOL_DIGEST.test(v);
const toolCount = (v, top) => Number.isSafeInteger(v) && v >= 0 && v <= top;
const toolSame = (a, b, keys) => keys.every(k => a[k] === b[k]);

// The first rule of the format note one statement breaks, or null.
function toolRecordProblem(s) {
  if (JSON.stringify(Object.keys(s).sort()) !== JSON.stringify(TOOL_FIELDS) || s.schema !== TOOL_RECORD) {
    return 'it is not a ' + TOOL_RECORD + ' with exactly its members';
  }
  for (const name of ['signer', 'mission_id', 'node_id', 'chain_id', 'role']) {
    if (!isNonempty(s[name])) return name + ' is a nonempty string';
  }
  if (!toolCount(s.seq, Number.MAX_SAFE_INTEGER) || !toolCount(s.at_ms, Number.MAX_SAFE_INTEGER)
      || !toolCount(s.turn, TOOL_MAX_TURNS) || !toolCount(s.call, TOOL_MAX_LINES - 1)
      || !toolCount(s.result_bytes, TOOL_MAX_COUNT) || !toolCount(s.budget_bytes, TOOL_MAX_COUNT)) {
    return 'seq, turn, call, result_bytes, budget_bytes and at_ms are counts within their bounds';
  }
  for (const name of ['signer_key_fingerprint', 'mission_digest', 'step_record_digest', 'request_digest',
    'tool_digest', 'arguments_digest']) {
    if (!toolDigest(s[name])) return name + ' is a sha256 digest';
  }
  if (s.prev !== null && !toolDigest(s.prev)) return 'prev is null or a sha256 digest';
  if (s.tool !== null && !(typeof s.tool === 'string' && TOOL_NAME.test(s.tool))) return 'tool is null or a plain tool name';
  const inputs = s.inputs;
  if (!Array.isArray(inputs) || inputs.length > TOOL_MAX_INPUTS || !inputs.every(toolDigest)
      || inputs.some((d, i) => i + 1 < inputs.length && d >= inputs[i + 1])) {
    return 'inputs is a sorted list of at most ' + TOOL_MAX_INPUTS + ' distinct digests';
  }
  if (!['ok', 'refused'].includes(s.status) || typeof s.in_slice !== 'boolean') {
    return 'status is ok or refused, and in_slice is true or false';
  }
  if (s.status === 'ok') {
    if (s.refusal !== null || !['hit', 'miss'].includes(s.cache) || s.tool === null || !toolDigest(s.result_digest)
        || !(s.result_bytes > 0 && s.result_bytes <= s.budget_bytes) || s.turn >= TOOL_MAX_TURNS
        || s.call >= TOOL_MAX_CALLS) {
      return 'a call that ran names its tool, its result digest and size within the budget, and cache hit '
        + 'or miss, inside the turn and call bounds';
    }
  } else if (!TOOL_REFUSALS.includes(s.refusal) || s.cache !== null || s.result_digest !== null
      || s.result_bytes !== 0 || s.in_slice) {
    return 'a refused call carries one fixed reason and no result';
  }
  if ((s.turn === TOOL_MAX_TURNS) !== (s.refusal === 'no_turns_left')) {
    return 'only a call refused no_turns_left sits past the last tool turn';
  }
  if (s.refusal === 'too_many' && s.call < TOOL_MAX_CALLS) return 'too_many is past the last call a reply may make';
  if (s.tool === null && !['malformed', 'unknown_tool'].includes(s.refusal)) {
    return 'only an unreadable or unknown tool name is recorded as null';
  }
  return null;
}

// The first problem of a tool record file, or null. `found` collects what a PASS line prints.
async function toolRecordsProblem(data, trust, found) {
  if (data.length > TOOL_FILE_LIMIT) return 'larger than ' + TOOL_FILE_LIMIT + ' bytes';
  const lines = [];
  for (let start = 0; start <= data.length;) {
    const end = data.indexOf(10, start);
    lines.push(data.subarray(start, end === -1 ? data.length : end));
    start = end === -1 ? data.length + 1 : end + 1;
  }
  if (lines.length && lines.at(-1).length === 0) lines.pop();
  if (!lines.length) return 'no tool records';
  const byFingerprint = new Map();
  for (const k of trust.keys) byFingerprint.set(await blu4KeyFingerprint([k.der]), k);
  let prev = null;
  let before = null;
  found.ran = 0;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const where = 'record ' + i + ': ';
    let envelope;
    try {
      envelope = parseStrict(decodeUtf8(raw));
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return where + 'not strict JSON';
    }
    if (!isObject(envelope) || JSON.stringify(Object.keys(envelope).sort()) !== '["signatures","statement"]'
        || !isObject(envelope.signatures) || JSON.stringify(Object.keys(envelope.signatures)) !== '["Ed25519"]'
        || typeof envelope.signatures.Ed25519 !== 'string' || !isObject(envelope.statement)) {
      return where + 'not a signed envelope with one Ed25519 signature';
    }
    if (!sameBytes(utf8(canonicalJson(envelope)), raw)) return where + 'not canonical JSON';
    const s = envelope.statement;
    const problem = toolRecordProblem(s);
    if (problem !== null) return where + 'breaks its format (' + problem + ')';
    if (s.seq !== i || s.prev !== prev) return where + 'does not link to the record before it';
    const key = byFingerprint.get(s.signer_key_fingerprint);
    if (key === undefined) return where + 'signer key is not a trusted key';
    let sig = null;
    try {
      sig = decodeB64url(envelope.signatures.Ed25519, 64, 'Ed25519 signature');
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
    }
    const message = concatBytes([utf8(s.schema), new Uint8Array(1), utf8(canonicalJson(s))]);
    if (sig === null || !scalarBelowOrder(sig.subarray(32)) || !await ed25519Verify(key.key, message, sig)) {
      return where + 'signature does not verify under the trusted key';
    }
    const same = before !== null && before.step_record_digest === s.step_record_digest;
    if (s.call !== (same && s.call ? before.call + 1 : 0)) return where + 'out of order: the calls of one reply count from 0';
    if (same && !toolSame(before, s, ['turn', 'node_id', 'chain_id', 'role', 'request_digest'])) {
      return where + 'names the reply of the record before it and another call';
    }
    if (before !== null && !toolSame(before, s, ['signer', 'mission_id', 'mission_digest'])) {
      return where + 'names another mission or signer than record 0';
    }
    if (before === null) Object.assign(found, { missionId: s.mission_id, key });
    found.ran += s.status === 'ok' ? 1 : 0;
    prev = 'sha256:' + await sha256hex(raw);
    before = s;
  }
  Object.assign(found, { count: lines.length, head: prev });
  return null;
}

async function cmdToolRecords(opts, cwd, fs) {
  const trust = await loadTrust(opts, cwd, fs);
  const out = [trustLine(trust)];
  const name = opts.positional[0];
  const found = {};
  const bytes = fs.read(resolvePath(cwd, name));
  const problem = bytes === null ? 'cannot read file' : await toolRecordsProblem(bytes, trust, found);
  if (problem !== null) return { code: 1, out: [...out, name + ' FAIL | ' + problem, 'Verdict FAIL'] };
  const n = found.count;
  out.push(name + ' PASS | ' + TOOL_RECORD + ' | ed25519 | key ' + found.key.name + ' ' + found.key.fingerprint
    + ' | ' + n + (n === 1 ? ' record' : ' records') + ' | ' + found.ran + ' ran | ' + (n - found.ran) + ' refused');
  if (opts.positional.length === 2) {
    const summary = opts.positional[1];
    const summaryBytes = fs.read(resolvePath(cwd, summary));
    let doc = null;
    try {
      if (summaryBytes !== null) doc = parseStrict(decodeUtf8(summaryBytes));
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
    }
    if (!isObject(doc) || doc.tool_records !== n || doc.tools_head !== found.head) {
      return { code: 1, out: [...out, summary + ' FAIL | the records do not end at the head the run summary names: the '
        + 'chain was cut or extended', 'Verdict FAIL'] };
    }
    out.push(summary + ' MATCH | the run summary names ' + n + (n === 1 ? ' tool record' : ' tool records')
      + ' and this head (the summary is not signed)');
  }
  out.push('Tool records PASS | mission ' + quote(found.missionId) + ' | head ' + found.head);
  out.push(PASS_NOTE);
  return { code: 0, out };
}

async function cmdChain(opts, cwd, fs) {
  if (opts.positional[0].endsWith(TOOL_FILE_SUFFIX)) {
    if (opts.positional.length > 2 || opts.legacy) refuse('a tool record file is checked by itself, with at most its run summary after it');
    return cmdToolRecords(opts, cwd, fs);
  }
  const trust = await loadTrust(opts, cwd, fs);
  const out = [trustLine(trust)];
  const results = [];
  let ok = true;
  for (const name of opts.positional) {
    const bytes = fs.read(resolvePath(cwd, name));
    let r = bytes === null ? { ok: false, reason: 'cannot read file' } : await verifyReceiptBytes(bytes, trust, opts);
    if (r.ok && r.schema !== LINK_SCHEMA) r = { ok: false, reason: 'not a chain link (schema ' + r.schema + ')' };
    out.push(r.ok ? passLine(name, r) : name + ' FAIL | ' + r.reason);
    ok = ok && r.ok;
    results.push(r);
  }
  if (!ok) {
    out.push('Chain FAIL | not every link verified');
    out.push('Verdict FAIL');
    return { code: 1, out };
  }
  const first = results[0].statement;
  const problems = [];
  results.forEach((r, i) => {
    const s = r.statement;
    if (s.chain_id !== first.chain_id) problems.push('link ' + i + ': chain_id differs from link 0');
    if (s.seq !== i) problems.push('link ' + i + ': seq is ' + s.seq + ', expected ' + i);
    if (i === 0 && s.prev !== null) problems.push('link 0: prev must be null');
    if (i > 0 && s.prev !== results[i - 1].digest) {
      problems.push('link ' + i + ': prev does not match the digest of link ' + (i - 1));
    }
  });
  let records = null;
  const notes = [];
  if (first.chain_id.startsWith(MISSION_CHAIN_PREFIX)) records = await missionChainRecords(opts.positional, results, cwd, fs, problems, notes);
  else if (first.chain_id.startsWith(SCAN_CHAIN_PREFIX) && !problems.length) records = await scanChainRecords(opts.positional, results, cwd, fs, problems, notes);
  for (const p of problems) out.push('Chain FAIL | ' + p);
  if (problems.length) {
    out.push('Verdict FAIL');
    return { code: 1, out };
  }
  if (records !== null) {
    out.push('Records PASS | ' + records + (records === 1 ? ' record beside its links' : ' records beside their links') +
      ' match the digests the links signed');
    out.push(...notes);
  }
  out.push('Chain PASS | ' + quote(first.chain_id) + ' | ' + results.length +
    (results.length === 1 ? ' link' : ' links') + ' | head ' + results[results.length - 1].digest);
  out.push(PASS_NOTE);
  return { code: 0, out };
}

function walkJson(fs, dir, rel, acc) {
  const entries = fs.list(dir);
  if (entries === null) return acc;
  for (const { name, dir: isDir } of entries) {
    const relPath = rel ? rel + '/' + name : name;
    if (isDir) walkJson(fs, joinPath(dir, name), relPath, acc);
    else if (name.endsWith('.json')) acc.push(relPath);
  }
  return acc;
}

async function cmdRepo(opts, cwd, fs) {
  const out = [];
  const rootArg = opts.positional[0] ?? '.';
  const root = resolvePath(cwd, rootArg);
  const research = 'docs/research';
  const defaultTrust = joinPath(root, research, 'trusted-keys.json');
  if (opts.trustedKey === undefined && opts.trusted === undefined) {
    opts = { ...opts, trusted: '/' + defaultTrust };
    if (!fs.exists(defaultTrust)) {
      refuse('no trusted keys: pass --trusted or --trusted-key, or add docs/research/trusted-keys.json');
    }
  }
  const trust = await loadTrust(opts, cwd, fs);
  const source = opts.trusted === '/' + defaultTrust ? 'file docs/research/trusted-keys.json' : trust.source;
  out.push('Trusted ' + source + ' (' + trust.keys.length + (trust.keys.length === 1 ? ' key)' : ' keys)'));

  const base = joinPath(root, research);
  if (!fs.isDir(base) || fs.isFile(base)) refuse('no docs/research directory under ' + rootArg);
  const items = walkJson(fs, base, '', []).map(r => ({ rel: research + '/' + r, path: joinPath(base, r) }));
  items.sort((a, b) => compareCodePoints(a.rel, b.rel));

  let passed = 0;
  let skipped = 0;
  let failed = 0;
  for (const item of items) {
    const bytes = fs.read(item.path);
    if (bytes === null) {
      out.push(item.rel + ' FAIL | cannot read file');
      failed += 1;
      continue;
    }
    let value;
    try {
      value = parseLoose(decodeUtf8(bytes));
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      out.push(item.rel + ' FAIL | ' + error.message);
      failed += 1;
      continue;
    }
    if (!looksLikeEnvelope(value)) {
      out.push(item.rel + ' SKIP | not a receipt');
      skipped += 1;
      continue;
    }
    const r = await verifyReceiptBytes(bytes, trust, opts);
    out.push(r.ok ? passLine(item.rel, r) : item.rel + ' FAIL | ' + r.reason);
    if (r.ok) passed += 1;
    else failed += 1;
  }
  const summary = passed + ' verified, ' + failed + ' failed, ' + skipped + ' skipped';
  if (failed > 0 || passed === 0) {
    out.push('Repo FAIL | ' + (failed > 0 ? summary : 'no receipts found'));
    out.push('Verdict FAIL');
    return { code: 1, out };
  }
  out.push('Repo PASS | ' + summary);
  out.push(PASS_NOTE);
  return { code: 0, out };
}

// ---------- BLU4 incident bundle ----------
// docs/research/blu4-incident-bundle-v1.md. One file per response episode: every record of it and a
// receiver-signed seal listing their digests. The timeline is rebuilt from the verified records only:
// no receiver state, no clock, no network. Mirrors the Python shell and the browser page line for line.

const INCIDENT_BUNDLE = 'blu4.incident-bundle/v1';
const INCIDENT_SEAL = 'blu4.incident-seal/v1';
const INCIDENT_BUNDLE_V2 = 'blu4.incident-bundle/v2';
const INCIDENT_SEAL_V2 = 'blu4.incident-seal/v2';
const BUDGET_BREACH = 'blu4.response-budget-breach/v1';
const INCIDENT_SEAL_FIELDS = ['schema', 'signer', 'signer_key_fingerprint', 'bundle_id', 'host_id', 'opened_ms',
  'closed_ms', 'items', 'at_ms'];
const STANDING = 'predator.defense.blu4-standing-capability.v1';
const STANDING_FIELDS = ['schema', 'issuer', 'issuer_key_fingerprint', 'audience', 'standing_id', 'revocation_id',
  'rules', 'targets', 'effect', 'capability', 'max_uses', 'window_ms', 'not_before_ms', 'not_after_ms',
  'effect_max_ms', 'generation'];
const TRANSPORT = 'predator.defense.blu4-transport-event.v1';
const TRANSPORT_FIELDS = ['schema', 'signer', 'signer_key_fingerprint', 'parent', 'generation', 'sensor', 'kind',
  'coverage', 'observation', 'observation_generation', 'expected_generation', 'head', 'resumed',
  'missing_generations', 'blind_from_ms', 'blind_to_ms', 'detected_at_ms', 'reason'];
const TRANSPORT_KINDS = ['replay', 'stale', 'reorder', 'gap', 'break', 'foreign', 'invalid'];
const STEP = 'blu4.response-step/v1';
const STEP_FIELDS = ['kind', 'receiver_id', 'host', 'rule_id', 'step', 'phase', 'effect_id', 'source_ref',
  'profile_digest', 'capability', 'standing', 'evidence', 'not_after_ms', 'reason', 'at_ms', 'prev', 'seq'];
const STEPS = ['slow', 'tarpit', 'swarm', 'jump', 'safe-mode'];
const STEP_EFFECT = { slow: 'slow-source', tarpit: 'tarpit-source', swarm: 'swarm-admission',
  jump: 'jump', 'safe-mode': 'safe-mode' };
const PHASES = ['apply', 'confirm', 'undo', 'would-hold'];
const PROBE = 'blu4.serving-probe/v1';
const PROBE_FIELDS = ['kind', 'probe_id', 'host', 'profile_digest', 'measured_ms', 'health_status', 'denied_status',
  'denied_body_sha256'];
const JUMP = 'scrambler.jump-result/v1';
// Lane 115 (docs/research/blu4-answer-queue-v1.md): the rule digest beside the rule name. v2 bundles only.
const RULE_BINDING = 'blu4.rule-binding/v1';
const RULE_BINDING_FIELDS = ['kind', 'receiver_id', 'host', 'decision', 'rule_id', 'rule_digest', 'source', 'standing',
  'at_ms'];
const INCIDENT_LIMIT = 8388608;
const INCIDENT_MAX_ITEMS = 4096;
const SOURCE_REF = /^ref:[0-9a-f]{32}$/;
const B64STD = /^[A-Za-z0-9+/]{86}==$/;
// Lane 112: docs/research/blu4-effect-cost-v1.md. What one effect cost the traffic around it, signed by the
// measuring sensor; only in a v2 bundle, and only citing a verified apply record in the same bundle.
const COST = 'blu4.effect-cost/v1';
const COST_FIELDS = ['schema', 'signer', 'signer_key_fingerprint', 'host_id', 'effect_id', 'step', 'effect_record',
  'kind', 'at_ms', 'window_from_ms', 'window_to_ms', 'baseline_from_ms', 'baseline_to_ms', 'known_set',
  'excluded_sources', 'measured_by', 'figures'];
const COST_CLASSES = ['all_clients', 'known_clients', 'new_clients'];
const COST_FIGURES = ['requests_served', 'requests_failed', 'latency_p50_ms', 'latency_p95_ms'];
const UNKNOWN = 'unknown';
const COST_LIMIT = 4096;
const INCIDENT_PASS = 'Verdict PASS (incident bundle: every record verifies and the seal lists exactly these records, ' +
  'in this order; the timeline explains the records, not whether the traffic was an attack)';

const ISO_LIMIT_MS = 253402300799999;
const whyTime = ms => (ms > ISO_LIMIT_MS ? String(ms) + ' ms' : new Date(ms).toISOString());

function isAsciiTree(v) {
  if (typeof v === 'string') return /^[\x00-\x7f]*$/.test(v);
  if (Array.isArray(v)) return v.every(isAsciiTree);
  if (isObject(v)) return Object.keys(v).every(k => isAsciiTree(k) && isAsciiTree(v[k]));
  return true;
}

const intOrNull = v => v === null || isTime(v);
const itemDigest = async item => 'sha256:' + await sha256hex(utf8(canonicalJson(item)));

async function edCheck(key, message, sigText) {
  const sig = decodeB64url(sigText, 64, 'Ed25519 signature');
  if (!scalarBelowOrder(sig.subarray(32)) || !await ed25519Verify(key.ed, message, sig)) {
    refuse('Ed25519 signature does not verify');
  }
}

function trusted(trust, signer, role, fingerprint) {
  const key = typeof signer === 'string' ? trust.byId.get(signer) : undefined;
  if (!key) refuse('unknown signer ' + quote(signer));
  if (key.role !== role) refuse('signer role ' + key.role + ' may not sign this record');
  if (fingerprint !== undefined && fingerprint !== key.fingerprint) {
    refuse('signer key fingerprint does not match the trusted key');
  }
  return key;
}

const schemaMessage = (schema, s) => concatBytes([utf8(schema + '\0'), utf8(canonicalJson(s))]);

async function checkSeal(seal, trust, schema) {
  if (!sameMembers(seal, ['signatures', 'statement']) || !isObject(seal.statement)) refuse('seal is not an envelope');
  const s = seal.statement;
  if (!sameMembers(s, INCIDENT_SEAL_FIELDS) || s.schema !== schema) refuse('seal has unexpected or missing members');
  if (!(isId(s.signer) && isId(s.bundle_id) && isId(s.host_id) && isTime(s.opened_ms) && isTime(s.closed_ms) &&
      isTime(s.at_ms) && s.opened_ms <= s.closed_ms && Array.isArray(s.items) &&
      s.items.length <= INCIDENT_MAX_ITEMS && s.items.every(isDigest))) {
    refuse('seal has an invalid member');
  }
  if (!sameMembers(seal.signatures, [ED])) refuse('signatures must be exactly Ed25519');
  const key = trusted(trust, s.signer, 'receiver', s.signer_key_fingerprint);
  await edCheck(key, schemaMessage(schema, s), seal.signatures[ED]);
  return s;
}

function incidentKind(item) {
  if (sameMembers(item, ['signatures', 'statement']) && isObject(item.statement) &&
      typeof item.statement.schema === 'string') return item.statement.schema;
  if (sameMembers(item, ['body', 'signature']) && isObject(item.body) && typeof item.body.kind === 'string') {
    return item.body.kind;
  }
  if (sameMembers(item, ['attachment', 'canonical']) && typeof item.attachment === 'string') return item.attachment;
  return null;
}

async function checkStanding(item, trust, extended) {
  const s = item.statement;
  if (!sameMembers(s, STANDING_FIELDS)) refuse('unexpected or missing statement members');
  const { rules, targets } = s;
  if (!(isId(s.issuer) && isId(s.audience) && isId(s.standing_id) && isId(s.revocation_id) &&
      Object.values(STEP_EFFECT).includes(s.effect) && (extended || s.effect !== 'swarm-admission') && isDigest(s.capability) &&
      Array.isArray(rules) && rules.length >= 1 && rules.length <= 32 &&
      rules.every(r => sameMembers(r, ['rule_id', 'rule_digest']) && isId(r.rule_id) && isDigest(r.rule_digest)) &&
      Array.isArray(targets) && targets.length >= 1 && targets.length <= 32 && targets.every(isId) &&
      ['max_uses', 'window_ms', 'not_before_ms', 'not_after_ms', 'effect_max_ms', 'generation']
        .every(k => isTime(s[k])) && s.not_before_ms < s.not_after_ms)) {
    refuse('standing capability has an invalid member');
  }
  if (!sameMembers(item.signatures, [ED, ML])) refuse('signatures must be exactly Ed25519 and ML-DSA-65');
  const key = trusted(trust, s.issuer, 'owner', s.issuer_key_fingerprint);
  const message = schemaMessage(STANDING, s);
  await edCheck(key, message, item.signatures[ED]);
  const mlSig = decodeB64url(item.signatures[ML], 3309, 'ML-DSA-65 signature');
  if (!verifyMlDsa(key.ders[1], message, utf8(STANDING), mlSig)) {
    refuse('ML-DSA-65 signature does not verify');
  }
}

async function checkTransport(item, trust) {
  const s = item.statement;
  if (!sameMembers(s, TRANSPORT_FIELDS)) refuse('unexpected or missing statement members');
  const missing = s.missing_generations;
  if (!(isId(s.sensor) && TRANSPORT_KINDS.includes(s.kind) && (s.coverage === 'blind' || s.coverage === 'none') &&
      intOrNull(s.blind_from_ms) && intOrNull(s.blind_to_ms) && isTime(s.detected_at_ms) &&
      (missing === null || (Array.isArray(missing) && missing.length === 2 && missing.every(isTime))) &&
      typeof s.reason === 'string')) {
    refuse('transport event has an invalid member');
  }
  if (s.coverage === 'blind' && s.blind_to_ms === null) refuse('a blind span needs an end');
  if (!sameMembers(item.signatures, [ED])) refuse('signatures must be exactly Ed25519');
  const key = trusted(trust, s.signer, 'receiver', s.signer_key_fingerprint);
  await edCheck(key, schemaMessage(TRANSPORT, s), item.signatures[ED]);
}

async function checkBudgetBody(b, seal) {
  const fields = ['kind', 'receiver_id', 'seq', 'prev', 'budget', 'budget_digest', 'limit', 'attempt',
    'counts', 'in_force', 'at_ms'];
  if (!sameMembers(b, fields) || !seal || b.receiver_id !== seal.signer ||
      !isGeneration(b.seq) || !isDigestOrNull(b.prev) || (b.seq === 1) !== (b.prev === null) ||
      !isTime(b.at_ms) || b.at_ms < seal.opened_ms || b.at_ms > seal.closed_ms ||
      !Array.isArray(b.in_force) || !b.in_force.every(isId) ||
      b.in_force.some((id, i) => i > 0 && b.in_force[i - 1] >= id)) {
    refuse('response budget breach has an invalid member');
  }
  const p = b.budget;
  const a = b.attempt;
  const c = b.counts;
  const policy = ['max_source_share_ppm', 'max_hosts_in_safe_mode', 'max_effects_per_hour', 'source_window_ms'];
  if (!sameMembers(p, policy) || !policy.every(k => isGeneration(p[k])) ||
      p.max_source_share_ppm > 1000000 || p.source_window_ms < 60000 || p.source_window_ms > 86400000 ||
      b.budget_digest !== await itemDigest(p) ||
      !sameMembers(a, ['step', 'host', 'effect_id', 'source_ref']) || a.host !== seal.host_id ||
      !STEPS.includes(a.step) || !isId(a.effect_id)) {
    refuse('response budget policy or attempted effect is invalid');
  }
  const source = ['slow', 'tarpit'].includes(a.step);
  const wide = ['swarm', 'safe-mode'].includes(a.step);
  const countFields = ['effects_started_last_hour_after'];
  if (source) countFields.push('recent_sources', 'sources_under_effect_after', 'sources_allowed');
  if (wide) countFields.push('hosts_host_wide_after');
  if (a.step === 'safe-mode') countFields.push('hosts_in_safe_mode_after');
  if ((source ? typeof a.source_ref !== 'string' || !SOURCE_REF.test(a.source_ref) : a.source_ref !== null) ||
      !sameMembers(c, countFields) || !countFields.every(k => isTime(c[k]))) {
    refuse('response budget count or source reference is invalid');
  }
  const allowed = source ? Number(BigInt(c.recent_sources) * BigInt(p.max_source_share_ppm) / 1000000n) : 0;
  if (source && c.sources_allowed !== allowed) refuse('response budget source allowance is inconsistent');
  const first = c.effects_started_last_hour_after > p.max_effects_per_hour ? 'effects_per_hour'
    : source && c.sources_under_effect_after > allowed ? 'source_share'
    : c.hosts_in_safe_mode_after > p.max_hosts_in_safe_mode ? 'hosts_in_safe_mode'
    : c.hosts_host_wide_after > p.max_hosts_in_safe_mode ? 'hosts_host_wide' : null;
  if (first === null || b.limit !== first) refuse('counts do not break the response budget limit it names');
}

function checkSwarm(b) {
  const fields = b.phase === 'apply' ? ['known_set_digest', 'known_clients', 'firing_sources', 'per_source_capacity']
    : b.phase === 'confirm' ? ['known_set_digest', 'unknown_sources', 'unknown_requests', 'unknown_served'] : null;
  if (b.source_ref !== null) refuse('swarm is host-wide');
  if (fields === null) return;
  const a = b.admission;
  if (!sameMembers(a, fields) || !isDigest(a.known_set_digest) || !fields.slice(1).every(k => isTime(a[k])) ||
      (b.phase === 'apply' && (a.known_clients === 0 || a.firing_sources <= a.per_source_capacity)) ||
      (b.phase === 'confirm' && a.unknown_served > a.unknown_requests)) {
    refuse('swarm admission facts are invalid');
  }
}

async function checkStep(item, trust, extended) {
  const b = item.body;
  const swarm = b.step === 'swarm';
  const fields = swarm && ['apply', 'confirm'].includes(b.phase) ? [...STEP_FIELDS, 'admission'] : STEP_FIELDS;
  if (!sameMembers(b, fields) || (swarm && !extended)) refuse('unexpected or missing body members');
  if (swarm) checkSwarm(b);
  if (b.phase === 'adapter' && (b.effect_id === null || !['ADAPTER_ACKNOWLEDGED', 'ADAPTER_REFUSED',
    'OUTCOME_UNKNOWN'].includes(b.reason))) refuse('swarm adapter record has an invalid member');
  if (!(isId(b.receiver_id) && isId(b.host) && isId(b.rule_id) && STEPS.includes(b.step) &&
      (PHASES.includes(b.phase) || swarm && b.phase === 'adapter') && (b.effect_id === null || isId(b.effect_id)) &&
      (b.source_ref === null || (typeof b.source_ref === 'string' && SOURCE_REF.test(b.source_ref))) &&
      isDigestOrNull(b.profile_digest) && isDigest(b.capability) && isDigestOrNull(b.standing) &&
      Array.isArray(b.evidence) && b.evidence.length <= 16 && b.evidence.every(isDigest) &&
      intOrNull(b.not_after_ms) && isId(b.reason) && isTime(b.at_ms) && isDigestOrNull(b.prev) &&
      isGeneration(b.seq))) {
    refuse('response step has an invalid member');
  }
  if (typeof item.signature !== 'string' || !B64STD.test(item.signature)) {
    refuse('invalid base64 or length for Ed25519 signature');
  }
  const key = trusted(trust, b.receiver_id, 'receiver');
  const sig = b64decode(item.signature, B64);
  if (!scalarBelowOrder(sig.subarray(32)) || !await ed25519Verify(key.ed, utf8(canonicalJson(b)), sig)) {
    refuse('Ed25519 signature does not verify');
  }
}

async function checkCost(item, trust) {
  const s = item.statement;
  if (!sameMembers(s, COST_FIELDS) || s.schema !== COST) refuse('unexpected or missing statement members');
  const times = ['at_ms', 'window_from_ms', 'window_to_ms', 'baseline_from_ms', 'baseline_to_ms'];
  if (!(isId(s.signer) && isDigest(s.signer_key_fingerprint) && isId(s.host_id) && isId(s.effect_id) &&
      STEPS.includes(s.step) && isDigest(s.effect_record) && ['interim', 'final'].includes(s.kind) &&
      isId(s.measured_by) && times.every(k => isTime(s[k])) && (s.known_set === UNKNOWN || isDigest(s.known_set)) &&
      isTime(s.excluded_sources))) {
    refuse('effect cost record has an invalid member');
  }
  if (!(s.window_from_ms <= s.window_to_ms && s.window_to_ms <= s.at_ms && s.baseline_to_ms === s.window_from_ms &&
      s.baseline_to_ms - s.baseline_from_ms === s.window_to_ms - s.window_from_ms)) {
    refuse('effect cost spans do not line up: the baseline is the equal span just before the window');
  }
  const f = s.figures;
  if (!sameMembers(f, ['window', 'baseline'])) refuse('effect cost figures must be exactly window and baseline');
  for (const span of ['window', 'baseline']) {
    if (!sameMembers(f[span], COST_CLASSES)) refuse('effect cost figures have the wrong classes');
    for (const c of COST_CLASSES) {
      const x = f[span][c];
      if (!sameMembers(x, COST_FIGURES) || !COST_FIGURES.every(k => x[k] === UNKNOWN || isTime(x[k]))) {
        refuse('an effect cost figure is neither a count nor "unknown"');
      }
      if (x.requests_served === 0 && (x.latency_p50_ms !== UNKNOWN || x.latency_p95_ms !== UNKNOWN)) {
        refuse('effect cost has latency with no served request');
      }
      if (isTime(x.latency_p50_ms) && isTime(x.latency_p95_ms) && x.latency_p50_ms > x.latency_p95_ms) {
        refuse('effect cost median is above its p95');
      }
      if (s.known_set === UNKNOWN && c !== 'all_clients' && COST_FIGURES.some(k => x[k] !== UNKNOWN)) {
        refuse('effect cost splits known and new clients with no known set');
      }
    }
  }
  if (!sameMembers(item.signatures, [ED])) refuse('signatures must be exactly Ed25519');
  if (canonicalJson(item).length > COST_LIMIT) refuse('effect cost record exceeds 4096 bytes');
  const key = trusted(trust, s.signer, 'sensor', s.signer_key_fingerprint);
  await edCheck(key, schemaMessage(COST, s), item.signatures[ED]);
  return s;
}

const costClass = (name, now, before) => name + ' ' + now.requests_served + ' served, ' + now.requests_failed +
  ' failed, p50 ' + now.latency_p50_ms + ' ms (was ' + before.latency_p50_ms + '), p95 ' + now.latency_p95_ms +
  ' ms (was ' + before.latency_p95_ms + ')';

async function checkRuleBinding(item, trust, seal) {
  const b = item.body;
  if (!sameMembers(b, RULE_BINDING_FIELDS) || seal === null || b.receiver_id !== seal.signer ||
      b.host !== seal.host_id || !isDigest(b.decision) || !isId(b.rule_id) || !isDigest(b.rule_digest) ||
      !['decision-binding', 'standing-capability'].includes(b.source) ||
      (b.source === 'decision-binding' ? b.standing !== null : !isDigest(b.standing)) || !isTime(b.at_ms)) {
    refuse('rule binding has an invalid member');
  }
  if (typeof item.signature !== 'string' || !B64STD.test(item.signature)) {
    refuse('invalid base64 or length for Ed25519 signature');
  }
  const key = trusted(trust, b.receiver_id, 'receiver');
  const sig = b64decode(item.signature, B64);
  if (!scalarBelowOrder(sig.subarray(32)) || !await ed25519Verify(key.ed, utf8(canonicalJson(b)), sig)) {
    refuse('Ed25519 signature does not verify');
  }
}

function checkProbe(item) {
  const b = item.body;
  if (!(sameMembers(b, PROBE_FIELDS) && isId(b.probe_id) && isId(b.host) && isDigest(b.profile_digest) &&
      isTime(b.measured_ms) && isTime(b.health_status) && isTime(b.denied_status) &&
      typeof b.denied_body_sha256 === 'string' && typeof item.signature === 'string')) {
    refuse('serving probe has unexpected or invalid members');
  }
}

function jumpInt(text, name) {
  const m = new RegExp('"' + name + '":(0|[1-9][0-9]{0,15})[,}]').exec(text);
  if (!m || Number(m[1]) > Number.MAX_SAFE_INTEGER || text.split('"' + name + '":').length !== 2) return null;
  return Number(m[1]);
}

async function checkJump(item) {
  const text = item.canonical;
  if (typeof text !== 'string' || text.length > BLU4_LIMIT) refuse('jump result text is missing or too long');
  // The text is the receiver's exact digest input and may hold decimal seconds; it is parsed only to
  // read the members the timeline shows, and the two times are read as integer tokens from the text,
  // so every shell reads the same values.
  const j = parseLoose(text);
  const f = isObject(j) ? j.frozen : undefined;
  if (!(isObject(j) && j.kind === JUMP && isId(j.host) && isId(j.effect_id) && isId(j.from_backend) &&
      isId(j.to_backend) && isId(j.restore_id) && isObject(f) && isId(f.backend) && isDigest(f.tree_digest) &&
      ['fired_at_ms', 'freeze_expires_at_ms'].every(k => jumpInt(text, k) !== null))) {
    refuse('jump result lacks a member the timeline needs');
  }
  return [{ ...j, fired_at_ms: jumpInt(text, 'fired_at_ms'), freeze_expires_at_ms: jumpInt(text, 'freeze_expires_at_ms') },
    'sha256:' + await sha256hex(utf8(text))];
}

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const who = b => (b.source_ref ? 'source ' + b.source_ref : 'host ' + b.host);
const sortedSet = values => [...new Set(values)].sort(compareCodePoints);

function incidentText(e, byDigest, present) {
  const { kind, data: s } = e;
  if (kind === CAP) {
    return ['capability', s.not_before_ms, 'owner ' + s.issuer + ' lets receiver ' + s.audience + ' ' +
      sortedSet(s.scope.map(x => x.action)).join(',') + ' on ' + sortedSet(s.scope.map(x => x.host_id)).join(',') +
      ' until ' + whyTime(s.expires_at_ms)];
  }
  if (kind === STANDING) {
    return ['standing', s.not_before_ms, 'owner ' + s.issuer + ' lets ' + s.audience + ' act with no person: ' +
      s.effect + ' on ' + s.targets.join(',') + ' for ' + s.rules.map(r => r.rule_id).join(',') + ', at most ' +
      s.max_uses + ' per ' + Math.floor(s.window_ms / 1000) + ' s, each up to ' + Math.floor(s.effect_max_ms / 1000) +
      ' s, until ' + whyTime(s.not_after_ms)];
  }
  if (kind === OBS) {
    const note = s.parent === null || present.has(s.parent) ? '' : ' (its sensor chain continues from before this bundle)';
    if (s.rule_id === SENSOR_STOP_RULE) {
      return ['sensor stopped', s.at_ms, s.plane + ' sensor ' + s.signer + ' signed a clean stop on ' + s.host_id + note];
    }
    return ['observation', s.at_ms, s.plane + ' sensor ' + s.signer + ' saw ' + s.rule_id + ' ' + s.state + ' on ' +
      s.host_id + note];
  }
  if (kind === LSTOP) {
    const by = {
      owner: 'owner ' + s.by + ' (key ' + s.by_key_fingerprint + ')',
      breaker: 'the response budget breaker (limit ' + s.limit + ', breach ' + s.breach + ')',
      operator: 'operator ' + s.by,
    }[s.set_by];
    const force = s.in_force === null ? 'what was in force is not recorded'
      : plural(s.in_force.length, 'effect', 'effects') + ' in force';
    return ['stop switch', s.at_ms, by + ' pulled the stop switch; ' + force +
      '; every rule reads would-hold until the owner resumes'];
  }
  if (kind === LRES) {
    return ['stop lifted', s.at_ms, 'owner ' + s.issuer + ' resumed (owner record ' + s.owner_resume + '); lifts ' +
      plural(s.lifts.length, 'stop', 'stops')];
  }
  if (kind === HOLD || kind === WOULD) {
    const planes = sortedSet(s.evidence.filter(d => byDigest.has(d)).map(d => byDigest.get(d).data.plane));
    const what = (kind === HOLD ? ' held ' : ' would have held ') + s.host_id + ' for ' + s.rule_id;
    const tail = kind === HOLD ? ' (incident ' + s.incident_id + ')' : ' (no effect)';
    return [kind === HOLD ? 'hold' : 'would-hold', s.at_ms, 'receiver ' + s.signer + what + ' on ' +
      plural(s.evidence.length, 'observation', 'observations') + ' from ' + planes.join(',') + tail];
  }
  if (kind === ACT) {
    return [s.action === 'rotate_route' ? 'safe-mode apply' : 'action', s.at_ms, 'receiver ' + s.signer + ' switched ' +
      s.target.host_id + ' from ' + s.from_state + ' to ' + s.to_state + ' (' + s.action + ', ' + s.trigger + ')'];
  }
  if (kind === REC) {
    return [s.action === 'rotate_route' ? 'safe-mode undo' : 'recovery', s.at_ms, 'receiver ' + s.signer +
      ' switched ' + s.target.host_id + ' back from ' + s.from_state + ' to ' + s.to_state + ' (' + s.trigger + ')'];
  }
  if (kind === BUDGET_BREACH) {
    const a = s.attempt;
    return ['budget breach', s.at_ms, 'blocked ' + a.step + ' before dispatch (effect ' + a.effect_id +
      ', ' + s.limit + '); owner ceiling kept'];
  }
  if (kind === STEP) {
    const b = s;
    if (b.step === 'swarm' && b.phase === 'apply' && b.reason === 'OUTCOME_UNKNOWN') {
      return ['swarm apply', b.at_ms, 'adapter acknowledgement missing for effect ' + b.effect_id];
    }
    if (b.step === 'swarm' && b.reason === 'DISPATCH_PENDING') {
      return ['swarm proposal', b.at_ms, 'budget admitted effect ' + b.effect_id + '; adapter outcome pending'];
    }
    if (b.phase === 'adapter') return ['swarm adapter', b.at_ms, b.effect_id + ' ' + b.reason];
    let text;
    if (b.phase === 'apply') {
      text = b.not_after_ms !== null
        ? 'receiver applied ' + b.step + ' to ' + who(b) + ' until ' + whyTime(b.not_after_ms)
        : 'receiver tried ' + b.step + ' on ' + who(b) + ' and it did not take effect';
    } else if (b.phase === 'confirm') {
      text = 'independent evidence shows ' + b.step + ' in force on ' + who(b);
    } else if (b.phase === 'undo') {
      text = b.step + ' ended on ' + who(b);
    } else {
      text = 'receiver would have applied ' + b.step + ' to ' + who(b) + ' and did not';
    }
    return [b.step + ' ' + b.phase, b.at_ms, text + ' (' + b.reason + ')'];
  }
  if (kind === RULE_BINDING) {
    return ['rule version', s.at_ms, 'rule ' + s.rule_id + ' was version ' + s.rule_digest + ' for decision ' +
      s.decision + ' (from the ' + s.source.replaceAll('-', ' ') + ')'];
  }
  if (kind === PROBE) {
    const serving = s.health_status >= 200 && s.health_status < 400 && s.denied_status === 503;
    return ['safe-mode confirm', s.measured_ms, 'probe ' + s.probe_id + ' saw ' + s.host +
      (serving ? ' serving safe mode' : ' NOT serving safe mode') + ' (health ' + s.health_status + ', denied ' +
      s.denied_status + '); sealed, the prober key is not in the trust file'];
  }
  if (kind === JUMP) {
    return ['jump result', s.fired_at_ms, 'Scrambler moved ' + s.host + ' from ' + s.from_backend + ' to clean ' +
      s.to_backend + ' (restore ' + s.restore_id + '); froze ' + s.frozen.backend + ' as ' + s.frozen.tree_digest +
      ' until ' + whyTime(s.freeze_expires_at_ms) + (s.serving_seen_at_front === true ? '; serving seen at the front' : '')];
  }
  if (kind === COST) {
    const w = s.figures.window;
    const b = s.figures.baseline;
    const parts = s.known_set === UNKNOWN
      ? [costClass('all clients', w.all_clients, b.all_clients), 'known and new clients not told apart (no known-client set)']
      : [costClass('known clients', w.known_clients, b.known_clients), costClass('new clients', w.new_clients, b.new_clients)];
    const secs = Math.floor((s.window_to_ms - s.window_from_ms) / 1000);
    return ['cost ' + s.kind, s.at_ms, 'sensor ' + s.signer + ' measured ' + s.step + ' on ' + s.host_id + ' for ' +
      secs + ' s against the ' + secs + ' s before: ' + parts.join('; ') + '; ' +
      plural(s.excluded_sources, 'source', 'sources') + ' the steps acted on left out'];
  }
  if (kind === TRANSPORT) {
    const start = s.blind_from_ms === null ? 'its chain start' : whyTime(s.blind_from_ms);
    const gens = s.missing_generations === null ? '' : ': generations ' + s.missing_generations[0] + ' to ' +
      s.missing_generations[1] + ' never arrived';
    const text = s.coverage === 'blind'
      ? 'sensor ' + s.sensor + ' was blind from ' + start + ' to ' + whyTime(s.blind_to_ms) + gens
      : 'transport saw a ' + s.kind + ' from sensor ' + s.sensor;
    const at = s.blind_from_ms !== null ? s.blind_from_ms : s.blind_to_ms !== null ? s.blind_to_ms : s.detected_at_ms;
    return [s.coverage === 'blind' ? 'sensor blind' : 'transport', at, text + ' (' + s.kind + ')'];
  }
  return ['record', 0, kind];
}

// A function from a time to the digest of the newest verified stop in force then, or null. A stop is in force
// from its own time until a verified resume in this bundle lifts it.
function stopInForce(okEntries) {
  const stops = okEntries.filter(e => e.kind === LSTOP).map(e => [e.data.at_ms, e.digest])
    .sort((a, b) => (a[0] !== b[0] ? b[0] - a[0] : (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0)));
  const lifted = new Map();
  for (const e of okEntries) {
    if (e.kind !== LRES) continue;
    for (const d of e.data.lifts) lifted.set(d, Math.min(lifted.has(d) ? lifted.get(d) : e.data.at_ms, e.data.at_ms));
  }
  return t => {
    for (const [when, d] of stops) {
      if (when <= t && !(lifted.has(d) && lifted.get(d) <= t)) return d;
    }
    return null;
  };
}

// When an effect ran out on its own, for the records that say one did: a response step undone because it
// expired (at its not-after, if that came before the undo was written) and a safe-mode recovery. Else null.
function ranOutAt(e, entries) {
  const s = e.data;
  if (e.kind === STEP && s.phase === 'undo' && s.reason === 'EXPIRED') {
    const applied = entries.filter(x => x.ok && x.kind === STEP && x.data.phase === 'apply' &&
      x.data.effect_id === s.effect_id && x.data.not_after_ms !== null).map(x => x.data.not_after_ms);
    return Math.min(s.at_ms, ...applied);
  }
  if (e.kind === REC && s.trigger === 'recovery') return s.at_ms;
  return null;
}

export async function incidentLines(bundle, trust, name) {
  if (!sameMembers(bundle, ['schema', 'items', 'seal']) || ![INCIDENT_BUNDLE, INCIDENT_BUNDLE_V2].includes(bundle.schema) ||
      !Array.isArray(bundle.items) || bundle.items.length > INCIDENT_MAX_ITEMS) {
    refuse('not a ' + INCIDENT_BUNDLE + ' (expected exactly schema, items and seal)');
  }
  const out = [];
  const extended = bundle.schema === INCIDENT_BUNDLE_V2;
  const sealSchema = extended ? INCIDENT_SEAL_V2 : INCIDENT_SEAL;
  let seal = null;
  try {
    seal = await checkSeal(bundle.seal, trust, sealSchema);
    out.push('Bundle ' + name + ' | ' + seal.bundle_id + ' | host ' + seal.host_id + ' | opened ' +
      whyTime(seal.opened_ms) + ' | closed ' + whyTime(seal.closed_ms));
    out.push('Seal PASS | ' + sealSchema + ' | ed25519 | receiver ' + seal.signer + ' | sealed ' +
      whyTime(seal.at_ms) + ' | ' + await itemDigest(bundle.seal));
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    out.push('Bundle ' + name);
    out.push('Seal FAIL | ' + error.message);
  }
  const listed = seal ? seal.items : [];
  const itemDigests = [];
  for (const item of bundle.items) itemDigests.push(await itemDigest(item));
  const allDigests = new Set(itemDigests);
  const entries = [];
  const seen = new Map();
  const counts = new Map();
  let lastIndex = -1;
  let prevStep = null;
  for (const [index, item] of bundle.items.entries()) {
    const digest = itemDigests[index];
    const e = { index, digest, kind: incidentKind(item), ok: false, reason: '', data: null };
    entries.push(e);
    counts.set(digest, (counts.get(digest) || 0) + 1);
    try {
      if (e.kind === null) refuse('not a record this command knows');
      if (!isAsciiTree(item)) refuse('record text must be ASCII');
      if (counts.get(digest) > 1) refuse('appears twice in this bundle');
      const k = e.kind;
      if (CONTRACT_KINDS.includes(k)) {
        const r = await verifyBlu4Bytes(utf8(canonicalJson(item)), trust);
        // An observation whose parent is not in this bundle carries on its sensor's chain from
        // before the episode; one whose parent is in the bundle must link to it as usual.
        if (!(k === OBS && r.statement.parent !== null && !allDigests.has(r.statement.parent))) {
          checkBlu4Links(r, seen);
        }
        seen.set(r.digest, r);
        e.data = r.statement;
      } else if (k === STANDING) {
        await checkStanding(item, trust, extended);
        e.data = item.statement;
      } else if (k === TRANSPORT) {
        await checkTransport(item, trust);
        e.data = item.statement;
      } else if (k === STEP) {
        await checkStep(item, trust, extended);
        const b = item.body;
        const broken = prevStep !== null && (b.seq !== prevStep.seq + 1 || b.prev !== await itemDigest(prevStep));
        prevStep = b;
        if (broken) refuse('response-step chain is broken here (a record before it is missing or moved)');
        e.data = b;
      } else if ((k === LSTOP || k === LRES) && extended) {
        const r = await verifyBlu4Bytes(utf8(canonicalJson(item)), trust);
        if (seal !== null && r.signer !== seal.signer) refuse('stop record is from another receiver than the seal');
        // The stop trace may continue from before this bundle; a link inside it must hold.
        if (allDigests.has(r.statement.parent)) checkBlu4Links(r, seen);
        seen.set(r.digest, r);
        e.data = r.statement;
      } else if (k === BUDGET_BREACH && extended) {
      const b = item.body;
      await checkBudgetBody(b, seal);
      if (typeof item.signature !== 'string' || !B64STD.test(item.signature)) {
        refuse('invalid base64 or length for Ed25519 signature');
      }
      const key = trusted(trust, b.receiver_id, 'receiver');
      const sig = b64decode(item.signature, B64);
      if (!scalarBelowOrder(sig.subarray(32)) || !await ed25519Verify(key.ed, utf8(canonicalJson(b)), sig)) refuse('Ed25519 signature does not verify');
      e.data = b;
    } else if (k === RULE_BINDING && extended) {
        await checkRuleBinding(item, trust, seal);
        e.data = item.body;
      } else if (k === PROBE) {
        checkProbe(item);
        if (seal === null) refuse('sealed only, and the seal does not verify');
        e.data = item.body;
      } else if (k === JUMP) {
        [e.data, e.citedAs] = await checkJump(item);
      } else if (k === COST && extended) {
        e.data = await checkCost(item, trust);
      } else {
        refuse('not a record this command knows');
      }
      // The record verified on its own; now the seal must list it, in this place.
      if (seal !== null) {
        if (!listed.includes(digest)) refuse('not listed in the seal');
        const at = listed.indexOf(digest);
        if (at < lastIndex) refuse('out of the order the seal lists');
        lastIndex = at;
      }
      e.ok = true;
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      e.reason = error.message;
      if (e.kind === STEP && e.data === null && prevStep !== item.body) prevStep = null;
    }
  }
  // citations: only records that verified on their own can anchor or be anchored
  const okOf = kind => entries.filter(e => e.ok && e.kind === kind);
  const caps = new Set(okOf(CAP).map(e => e.digest));
  const standing = new Map(okOf(STANDING).map(e => [e.digest, e.data]));
  const jumps = new Set(okOf(JUMP).map(e => e.citedAs));
  const observations = new Set(okOf(OBS).map(e => e.digest));
  const stopRecords = new Set(okOf(LSTOP).map(e => e.digest));
  const verifiedByDigest = new Map(entries.filter(e => e.ok).map(e => [e.digest, e]));
  for (const e of entries) {
    if (!e.ok) continue;
    try {
      if (e.kind === STANDING && !caps.has(e.data.capability)) {
        refuse('rests on a capability that is not a verified record in this bundle');
      }
      if (e.kind === LRES && !e.data.lifts.every(d => stopRecords.has(d))) {
        refuse('lifts a stop that is not a verified record in this bundle');
      }
      if (e.kind === STEP) {
        const b = e.data;
        if (seal !== null && b.host !== seal.host_id) refuse('response step is for another host than the seal');
        if (!caps.has(b.capability)) refuse('cites a capability that is not a verified record in this bundle');
        if (b.standing !== null) {
          const g = standing.get(b.standing);
          if (!g) refuse('cites a standing capability that is not a verified record in this bundle');
          if (g.effect !== STEP_EFFECT[b.step] || !g.targets.includes(b.host) ||
              !g.rules.map(r => r.rule_id).includes(b.rule_id)) {
            refuse('standing capability does not cover this step, host and rule');
          }
        }
        for (const d of b.evidence) {
          if (!observations.has(d) && !jumps.has(d)) refuse('cites evidence that is not a verified record in this bundle');
        }
      }
      if (e.kind === COST) {
        const c = e.data;
        const a = entries.find(x => x.ok && x.digest === c.effect_record);
        if (!a || a.kind !== STEP || a.data.phase !== 'apply' || a.index > e.index) {
          refuse('cites an apply record that is not a verified record earlier in this bundle');
        }
        if ((seal !== null && c.host_id !== seal.host_id) || c.host_id !== a.data.host ||
            c.effect_id !== a.data.effect_id || c.step !== a.data.step || c.window_from_ms !== a.data.at_ms) {
          refuse('does not match the effect it cites');
        }
      }
      if (e.kind === RULE_BINDING) {
        const b = e.data;
        const d = verifiedByDigest.get(b.decision);
        if (!d || d.index > e.index || !(d.kind === HOLD || d.kind === WOULD ||
            (d.kind === STEP && ['apply', 'would-hold'].includes(d.data.phase)))) {
          refuse('names no earlier verified decision in this bundle');
        }
        const [host, rule] = d.kind === STEP ? [d.data.host, d.data.rule_id] : [d.data.host_id, d.data.rule_id];
        if (host !== b.host || rule !== b.rule_id) refuse('names a decision for another host or rule');
        if (b.source === 'standing-capability') {
          const g = standing.get(b.standing);
          if (!g || !g.rules.some(r => r.rule_id === b.rule_id && r.rule_digest === b.rule_digest)) {
            refuse('cites a standing capability that does not list this rule version');
          }
        }
      }
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      e.ok = false;
      e.reason = error.message;
    }
  }
  for (const e of entries) {
    if (e.ok && e.kind === JUMP) {
      const confirmed = entries.some(x => x.ok && x.kind === STEP && x.data.step === 'jump' &&
        x.data.phase === 'confirm' && x.data.evidence.includes(e.citedAs));
      if (!confirmed) {
        e.ok = false;
        e.reason = 'not cited by a verified jump confirm record in this bundle';
      }
    }
  }
  const missing = listed.filter(d => !allDigests.has(d));
  const byDigest = new Map(entries.filter(e => e.ok).map(e => [e.digest, e]));
  out.push('');
  out.push('Timeline (UTC)');
  const underStop = stopInForce(entries.filter(x => x.ok));
  for (const e of entries) {
    if (e.ok) {
      let [label, at, text] = incidentText(e, byDigest, allDigests);
      const ranOut = ranOutAt(e, entries);
      const stop = ranOut === null ? null : underStop(ranOut);
      if (stop !== null) text += ' under the stop switch (stop ' + stop + ')';
      out.push(whyTime(at) + '  ' + label.padEnd(17) + ' ' + text + '  ' + e.digest);
    } else {
      const kind = typeof e.kind === 'string' && isAsciiTree(e.kind) && e.kind.length <= 64 ? e.kind : 'unknown';
      out.push('UNVERIFIED'.padEnd(24) + '  item ' + (e.index + 1) + ' (' + kind + '): ' + e.reason + '  ' + e.digest);
    }
  }
  for (const d of missing) out.push('MISSING'.padEnd(24) + '  listed in the seal, not in this bundle  ' + d);
  out.push('');
  if (seal === null) {
    out.push('Still in force: not worked out, because the seal does not verify and its close time is not trusted');
  } else {
    const close = seal.closed_ms;
    out.push('Still in force at close ' + whyTime(close) + ' (verified records only):');
    const force = [];
    const okEntries = entries.filter(e => e.ok);
    for (const e of okEntries) {
      const s = e.data;
      if (e.kind === STANDING && s.not_after_ms > close) {
        force.push('standing permission ' + s.standing_id + ': ' + s.effect + ' on ' + s.targets.join(',') + ' until ' +
          whyTime(s.not_after_ms));
      } else if (e.kind === CAP && s.expires_at_ms > close) {
        force.push('capability ' + s.revocation_id + ': ' + sortedSet(s.scope.map(x => x.action)).join(',') + ' on ' +
          sortedSet(s.scope.map(x => x.host_id)).join(',') + ' until ' + whyTime(s.expires_at_ms));
      } else if (e.kind === JUMP && s.freeze_expires_at_ms > close) {
        force.push('backend ' + s.frozen.backend + ' frozen as ' + s.frozen.tree_digest + ' until ' +
          whyTime(s.freeze_expires_at_ms));
      } else if (e.kind === STEP && s.phase === 'apply' && s.not_after_ms !== null &&
          !okEntries.some(x => x.kind === STEP && (x.data.phase === 'undo' ||
            extended && x.data.phase === 'adapter' && x.data.reason === 'ADAPTER_REFUSED') &&
            x.data.effect_id === s.effect_id)) {
        force.push(s.step + ' on ' + who(s) + ' (effect ' + s.effect_id + ') has no undo here; its not-after is ' +
          whyTime(s.not_after_ms));
      } else if (e.kind === ACT && !okEntries.some(x => x.kind === REC && x.data.parent === e.digest)) {
        force.push(s.target.host_id + ' is in ' + s.to_state + ' (action ' + e.digest + ') with no recovery here');
      } else if (e.kind === LSTOP && !okEntries.some(x => x.kind === LRES && x.data.lifts.includes(e.digest) &&
          x.data.at_ms <= close)) {
        force.push('stop switch pulled ' + whyTime(s.at_ms) + ' (stop ' + e.digest +
          ') with no resume here; every rule reads would-hold');
      }
    }
    if (force.length) out.push(...force.map(f => '  ' + f));
    else out.push('  nothing');
  }
  let complete = true;
  if (extended) {
    const incomplete = entries.filter(e => e.ok && e.kind === STEP && e.data.step === 'swarm' &&
      e.data.phase === 'apply' && e.data.not_after_ms !== null && !entries.some(x => x.ok && x.kind === STEP &&
        x.data.step === 'swarm' && (x.data.phase === 'undo' ||
          x.data.phase === 'adapter' && x.data.reason === 'ADAPTER_REFUSED') && x.data.effect_id === e.data.effect_id &&
        x.index > e.index));
    for (const e of incomplete) out.push('INCOMPLETE | swarm ' + e.data.effect_id + ' has no verified terminal record');
    complete = incomplete.length === 0;
  }
  const verified = entries.filter(e => e.ok).length;
  out.push('');
  out.push('Lines ' + (entries.length + missing.length) + ' | verified ' + verified + ' | unverified ' +
    (entries.length - verified) + ' | missing ' + missing.length);
  const ok = complete && seal !== null && verified === entries.length && missing.length === 0 && entries.length === listed.length;
  out.push(ok ? INCIDENT_PASS : 'Verdict FAIL');
  return { ok, out };
}

async function cmdBlu4Incident(opts, cwd, fs) {
  const trust = await loadBlu4Trust(opts.trust, cwd, fs);
  const out = ['Trusted BLU4 file ' + opts.trust + ' (' + trust.byId.size + (trust.byId.size === 1 ? ' key)' : ' keys)')];
  const name = opts.positional[0];
  const bytes = fs.read(resolvePath(cwd, name));
  if (bytes === null) refuse('cannot read file');
  if (bytes.length > INCIDENT_LIMIT) refuse('bundle exceeds 8388608 bytes');
  const bundle = parseStrict(decodeUtf8(bytes));
  const r = await incidentLines(bundle, trust, name);
  return { code: r.ok ? 0 : 1, out: [...out, ...r.out] };
}

// ---------- ATL4S delivery package, field check (Lane 160) ----------
// docs/research/atl4s-field-arrival-v1.md. Port of the Node shell's delivery command; same rules, same lines.

const DELIVERY = 'atlas.delivery/v1';
const DELIVERY_POLICY = 'atlas.delivery-local-policy/v1';
const DELIVERY_OPERATION = 'verify-release-zip-sha256/v1';
const DELIVERY_PLAN = 'atlas.delivery-plan/v1';
const DELIVERY_RESULT = 'atlas.delivery-result/v1';
export const DELIVERY_ARRIVAL = 'atlas.delivery-arrival/v1';
const DELIVERY_LIMIT = 65536;
const ARRIVAL_LIMIT = 4096;
const DELIVERY_MAX_ARCHIVE = 2 * 16777216 + 65536;
const DELIVERY_MAX_TIME = 253402300800;
const DELIVERY_MANIFEST = ['schema', 'operation', 'audience', 'evidence_kind', 'capability_id', 'capability_revision',
  'trust_receipt', 'source_verifier', 'expected_files', 'expires_at', 'max_archive_bytes'];
const DELIVERY_POLICY_FIELDS = ['schema', 'audience', 'evidence_kind', 'expires_at', 'max_archive_bytes', 'revoked_revisions'];
const DELIVERY_ORIGINS = ['historical', 'synthetic'];
const ATLAS_ID = /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,159}$/;
const RELEASE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/;
const DEVICE_NAME = /^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$/i;
export const ARRIVAL_FIELDS = ['schema', 'checked_at_ms', 'checker', 'verdict', 'reason', 'site', 'package_digest',
  'trust_digest', 'key_fingerprint', 'capability_revision'];
const ARRIVAL_CHECKER = /^predator-field-check [0-9a-f]{40}(?:\+dirty)?$/;

export const shellQuote = arg => (/^[A-Za-z0-9_./@:=+-]+$/.test(arg) ? arg : "'" + arg.replace(/'/g, "'\\''") + "'");
export const isoSeconds = s => new Date(s * 1000).toISOString().replace(/\.000Z$/, 'Z');
const atlasId = v => typeof v === 'string' && ATLAS_ID.test(v);
const atlasTime = v => Number.isSafeInteger(v) && v > 0 && v < DELIVERY_MAX_TIME;
const archiveLimit = v => Number.isSafeInteger(v) && v >= 1 && v <= DELIVERY_MAX_ARCHIVE;
const asciiBytes = text => utf8(text);
const jsonDigest = async v => 'sha256:' + await sha256hex(asciiBytes(canonicalJson(v)));
const without = (o, k) => Object.fromEntries(Object.entries(o).filter(([key]) => key !== k));

function canonicalRecord(bytes, what) {
  if (!sameBytes(asciiBytes(canonicalJson(parseStrict(decodeUtf8(bytes)))), bytes)) refuse(what + ' is not canonical JSON');
}

function checkReleaseFiles(files) {
  if (!isObject(files) || Object.keys(files).length !== 2) refuse('invalid expected_files');
  for (const [name, pin] of Object.entries(files)) {
    if (!RELEASE_NAME.test(name) || name.endsWith('.') || DEVICE_NAME.test(name.split('.')[0]) || !isDigest(pin)) {
      refuse('invalid expected_files');
    }
  }
  if (new Set(Object.keys(files).map(n => n.toLowerCase())).size !== 2) refuse('invalid expected_files');
}

export function loadDeliveryPackage(bytes) {
  if (bytes.length > DELIVERY_LIMIT) refuse('package is larger than 65536 bytes');
  const record = parseStrict(decodeUtf8(bytes));
  if (!sameMembers(record, ['manifest', 'signature']) || !isObject(record.manifest)) {
    refuse('not an ' + DELIVERY + ' package (expected exactly manifest and signature)');
  }
  const m = record.manifest;
  if (!sameMembers(m, DELIVERY_MANIFEST)) refuse('package manifest has missing or unexpected members');
  if (m.schema !== DELIVERY || m.operation !== DELIVERY_OPERATION) refuse('unsupported package schema or operation');
  for (const member of ['capability_id', 'audience']) if (!atlasId(m[member])) refuse('invalid ' + member);
  if (!DELIVERY_ORIGINS.includes(m.evidence_kind)) refuse('invalid evidence_kind');
  for (const member of ['capability_revision', 'trust_receipt', 'source_verifier']) if (!isDigest(m[member])) refuse('invalid ' + member);
  checkReleaseFiles(m.expected_files);
  if (!atlasTime(m.expires_at)) refuse('invalid expires_at');
  if (!archiveLimit(m.max_archive_bytes)) refuse('invalid max_archive_bytes');
  if (typeof record.signature !== 'string' || !/^[0-9a-f]{128}$/.test(record.signature)) refuse('invalid signature encoding');
  canonicalRecord(bytes, 'package');
  return record;
}

export function loadDeliveryPolicy(bytes) {
  if (bytes.length > DELIVERY_LIMIT) refuse('trust file is larger than 65536 bytes');
  const p = parseStrict(decodeUtf8(bytes));
  if (!sameMembers(p, DELIVERY_POLICY_FIELDS) || p.schema !== DELIVERY_POLICY) refuse('not an ' + DELIVERY_POLICY + ' trust file');
  if (!atlasId(p.audience)) refuse('invalid site in the trust file');
  if (!DELIVERY_ORIGINS.includes(p.evidence_kind)) refuse('invalid evidence_kind in the trust file');
  if (!atlasTime(p.expires_at)) refuse('invalid expires_at in the trust file');
  if (!archiveLimit(p.max_archive_bytes)) refuse('invalid max_archive_bytes in the trust file');
  if (!Array.isArray(p.revoked_revisions) || !p.revoked_revisions.every(isDigest)) refuse('invalid revoked_revisions in the trust file');
  canonicalRecord(bytes, 'trust file');
  return p;
}

async function verifyDelivery(record, policy, key, atMs) {
  const m = record.manifest;
  const sig = hexToBytes(record.signature);
  if (!scalarBelowOrder(sig.subarray(32)) || !await ed25519Verify(key.key, asciiBytes(canonicalJson(m)), sig)) {
    refuse('the package signature does not verify under the trusted key');
  }
  const now = Math.floor(atMs / 1000);
  if (!(now < policy.expires_at)) refuse('the trust file expired at ' + isoSeconds(policy.expires_at));
  if (!(now < m.expires_at)) refuse('the package expired at ' + isoSeconds(m.expires_at));
  if (m.audience !== policy.audience) {
    refuse('the package is for site ' + quote(m.audience) + '; this trust file is for site ' + quote(policy.audience));
  }
  if (m.evidence_kind !== policy.evidence_kind) {
    refuse('the package carries ' + m.evidence_kind + ' evidence; this trust file accepts ' + policy.evidence_kind);
  }
  if (policy.revoked_revisions.includes(m.capability_revision)) refuse("the trust file revokes this package's capability revision");
}

async function checkDeliveryResult(bytes, manifest, packageDigest, policyDigest) {
  if (bytes.length > DELIVERY_LIMIT) refuse('retest record is larger than 65536 bytes');
  const r = parseStrict(decodeUtf8(bytes));
  const fields = ['schema', 'operation', 'capability_revision', 'plan', 'status', 'comparisons', 'result_digest'];
  if (!sameMembers(r, fields) || r.schema !== DELIVERY_RESULT || r.operation !== DELIVERY_OPERATION) {
    refuse('not an ' + DELIVERY_RESULT + ' record');
  }
  const plan = r.plan;
  const planFields = ['schema', 'operation', 'package_digest', 'policy_digest', 'target_digest', 'file_sizes', 'plan_digest'];
  if (!sameMembers(plan, planFields) || plan.schema !== DELIVERY_PLAN || plan.operation !== DELIVERY_OPERATION) {
    refuse('the retest record holds no ' + DELIVERY_PLAN + ' plan');
  }
  const names = Object.keys(manifest.expected_files).sort(compareCodePoints);
  const sizes = plan.file_sizes;
  if (!['package_digest', 'policy_digest', 'target_digest', 'plan_digest'].every(k => isDigest(plan[k])) ||
      !isObject(sizes) || Object.keys(sizes).sort(compareCodePoints).join('\0') !== names.join('\0') ||
      !Object.values(sizes).every(v => Number.isSafeInteger(v) && v >= 0 && v <= 16777216)) {
    refuse('the retest plan is malformed');
  }
  if (plan.plan_digest !== await jsonDigest(without(plan, 'plan_digest'))) refuse('the retest plan digest does not match its contents');
  if (plan.package_digest !== packageDigest) refuse('the retest was run on a different package');
  if (plan.policy_digest !== policyDigest) refuse('the retest was run under a different trust file');
  if (r.capability_revision !== manifest.capability_revision) refuse('the retest names a different capability revision');
  const comparisons = r.comparisons;
  if (!Array.isArray(comparisons) || comparisons.length !== names.length ||
      !comparisons.every((c, i) => isObject(c) && c.file === names[i])) {
    refuse("the retest does not compare exactly the package's files");
  }
  for (const c of comparisons) {
    if (!sameMembers(c, ['file', 'expected', 'observed', 'matches']) || !isDigest(c.observed) ||
        c.expected !== manifest.expected_files[c.file] || c.matches !== (c.observed === c.expected)) {
      refuse('the retest comparison for ' + quote(c.file) + ' is inconsistent');
    }
  }
  if (r.status !== (comparisons.every(c => c.matches) ? 'MATCH' : 'MISMATCH')) refuse('the retest status does not follow from its comparisons');
  if (r.result_digest !== await jsonDigest(without(r, 'result_digest'))) refuse('the retest result digest does not match its contents');
  return r;
}

export function loadArrival(bytes) {
  if (bytes.length > ARRIVAL_LIMIT) refuse('arrival receipt is larger than 4096 bytes');
  const a = parseStrict(decodeUtf8(bytes));
  if (!sameMembers(a, ARRIVAL_FIELDS) || a.schema !== DELIVERY_ARRIVAL) refuse('not an ' + DELIVERY_ARRIVAL + ' receipt');
  let ok = isTime(a.checked_at_ms) && typeof a.checker === 'string' && ARRIVAL_CHECKER.test(a.checker) &&
    (a.verdict === 'accepted' || a.verdict === 'refused') && (a.site === null || atlasId(a.site)) &&
    ['package_digest', 'trust_digest', 'key_fingerprint', 'capability_revision'].every(k => isDigestOrNull(a[k]));
  if (a.verdict === 'accepted') ok = ok && a.reason === null;
  else ok = ok && typeof a.reason === 'string' && /^[\x20-\x7e]{1,512}$/.test(a.reason);
  if (!ok) refuse('arrival receipt has an invalid member');
  canonicalRecord(bytes, 'arrival receipt');
  return a;
}

function deliveryKind(bytes) {
  let doc;
  try {
    doc = parseLoose(decodeUtf8(bytes));
  } catch (error) {
    if (error instanceof Refusal) return null;
    throw error;
  }
  if (isObject(doc) && doc.schema === DELIVERY_ARRIVAL) return 'arrival';
  if (isObject(doc) && doc.schema === DELIVERY_RESULT) return 'result';
  return null;
}

async function cmdDelivery(opts, cwd, fs, nowMs) {
  const [packageName, policyName, keyName] = [opts.positional[0], opts.trust, opts.trustedKey];
  const extras = {};
  for (const name of opts.positional.slice(1)) {
    const data = readBytes(fs, resolvePath(cwd, name), name);
    const kind = deliveryKind(data);
    if (kind === null) refuse(name + ' is neither an arrival receipt nor a retest record');
    if (extras[kind]) refuse('give at most one arrival receipt and one retest record');
    extras[kind] = { name, data };
  }
  let arrival = null;
  if (extras.arrival) {
    try {
      arrival = loadArrival(extras.arrival.data);
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return { code: 1, out: ['Arrival ' + extras.arrival.name + ' FAIL | ' + error.message, 'Verdict FAIL'] };
    }
  }
  const at = opts.at ?? (arrival ? arrival.checked_at_ms : nowMs);
  const seen = { site: null, package_digest: null, trust_digest: null, key_fingerprint: null, capability_revision: null };
  const out = [];
  let reason = null;
  let record = null;
  let policy = null;
  const step = async (fail, body) => {
    try {
      return await body();
    } catch (error) {
      if (error instanceof Refusal) out.push(fail + ' FAIL | ' + error.message);
      throw error;
    }
  };
  try {
    await step('Trust ' + policyName, async () => {
      const data = readBytes(fs, resolvePath(cwd, policyName), 'trust file');
      seen.trust_digest = 'sha256:' + await sha256hex(data);
      policy = loadDeliveryPolicy(data);
      seen.site = policy.audience;
    });
    out.push('Trust ' + policyName + ' | site ' + policy.audience + ' | ' + seen.trust_digest);
    const key = await step('Key ' + keyName, () => keyFromPem(decodeUtf8(readBytes(fs, resolvePath(cwd, keyName), 'trusted key file'))));
    seen.key_fingerprint = key.fingerprint;
    out.push('Key ' + keyName + ' | ' + key.fingerprint);
    await step(packageName, async () => {
      const data = readBytes(fs, resolvePath(cwd, packageName), 'package');
      seen.package_digest = 'sha256:' + await sha256hex(data);
      record = loadDeliveryPackage(data);
      seen.capability_revision = record.manifest.capability_revision;
      await verifyDelivery(record, policy, key, at);
    });
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    reason = error.message;
  }
  let ok = reason === null;
  if (ok) {
    const m = record.manifest;
    out.push(packageName + ' PASS | ' + DELIVERY + ' | ed25519 | site ' + m.audience + ' | capability ' + m.capability_id +
      ' | revision ' + m.capability_revision + ' | ' + seen.package_digest);
    for (const name of Object.keys(m.expected_files).sort(compareCodePoints)) out.push('File ' + name + ' | ' + m.expected_files[name]);
  }
  if (arrival !== null) {
    const mine = { ...seen, verdict: ok ? 'accepted' : 'refused', reason };
    const differ = ARRIVAL_FIELDS.slice(3).filter(k => arrival[k] !== mine[k]);
    if (differ.length) {
      out.push('Arrival ' + extras.arrival.name + ' FAIL | its ' + differ[0] + ' differs from this check');
      ok = false;
    } else {
      out.push('Arrival ' + extras.arrival.name + ' MATCH | ' + arrival.verdict + ' at ' + arrival.checked_at_ms + ' | sha256:' +
        await sha256hex(extras.arrival.data));
    }
  }
  if (extras.result) {
    const name = extras.result.name;
    if (record === null || policy === null || reason !== null) {
      out.push('Retest ' + name + ' FAIL | not checked, because the package was refused');
      ok = false;
    } else {
      try {
        const r = await checkDeliveryResult(extras.result.data, record.manifest, seen.package_digest, seen.trust_digest);
        out.push('Retest ' + name + ' | ' + r.status + ' | bound to this package and trust file | target ' + r.plan.target_digest +
          ' | result ' + r.result_digest);
      } catch (error) {
        if (!(error instanceof Refusal)) throw error;
        out.push('Retest ' + name + ' FAIL | ' + error.message);
        ok = false;
      }
    }
  }
  if (ok) {
    // Only a delivery that passed every check gets the commands that apply it.
    const base = [packageName, '--policy', policyName, '--key', keyName].map(shellQuote).join(' ');
    out.push('Apply 1 | atlas-delivery plan ' + base + ' --target RELEASE_ARCHIVE');
    out.push('Apply 2 | atlas-delivery check ' + base + ' --target RELEASE_ARCHIVE --approve-plan PLAN_DIGEST');
    out.push('Verdict PASS (delivery: genuine under the trusted key and for site ' + policy.audience + ' at ' +
      isoSeconds(Math.floor(at / 1000)) + ')');
  } else {
    out.push('Verdict FAIL');
  }
  return { code: ok ? 0 : 1, out };
}

// ---------- mission report packs (Lane 174) ----------
// docs/research/mission-pack-v1.md. A folder: manifest.json (predator.mission-pack/v1, signed by an operator
// under BLU4 contract v1 byte rules) and exactly the files it lists.

const PACK = 'predator.mission-pack/v1';
const PACK_FIELDS = ['schema', 'signer', 'signer_key_fingerprint', 'mission_id', 'mission_digest', 'task_id', 'files'];
const PACK_FILES = ['approvals.json', 'cost.json', 'coverage.json', 'drivers.json', 'findings.json', 'mission.json',
  'receipts.json', 'scope.json', 'summary.html', 'trust.json'];
const PACK_ITEMS = { 'coverage.json': 'chains', 'findings.json': 'findings', 'receipts.json': 'receipts',
  'approvals.json': 'approvals', 'drivers.json': 'drivers' };
const PACK_MISSION = 'predator.mission/v1';
const PACK_SCHEMAS = { 'coverage.json': 'predator.mission-coverage/v1', 'findings.json': 'predator.mission-pack.findings/v1',
  'receipts.json': 'predator.mission-pack.receipts/v1', 'approvals.json': 'predator.mission-pack.approvals/v1',
  'drivers.json': 'predator.mission-pack.drivers/v1', 'cost.json': 'predator.mission-pack.cost/v1',
  'scope.json': 'predator.mission-pack.scope/v1' };
const PACK_OUTCOMES = ['not_tried', 'tried_nothing', 'hypothesis', 'verified', 'not_applicable'];
const PACK_PROOF = ['verified', 'supported', 'claimed'];
const PACK_EVIDENCE = ['matched', 'missing', 'mismatch'];
const PACK_FILE_LIMIT = 4194304;
const PACK_PASS = "Verdict PASS (mission pack: the operator's signature, every file's digest, the mission record, " +
  "each finding's proof and each approval verify)";

// Lane 172's rule, as the pack states it: never rounded up.
export function packProof(evidence, receipt) {
  if (evidence === 'matched' && receipt) return 'verified';
  return evidence === 'matched' ? 'supported' : 'claimed';
}

function packBytes(fs, base, name) {
  const path = joinPath(base, name);
  if (!fs.isFile(path)) refuse(name + ' is listed in the signed manifest but missing from the folder');
  const data = readBytes(fs, path, name);
  if (data.length > PACK_FILE_LIMIT) refuse(name + ' is larger than 4194304 bytes');
  return data;
}

function packJson(data, name) {
  try {
    return parseStrict(decodeUtf8(data));
  } catch (error) {
    if (error instanceof Refusal) refuse(name + ': ' + error.message);
    throw error;
  }
}

async function packOperatorEnvelope(data, trust, schema, name) {
  const env = packJson(data, name);
  if (!sameMembers(env, ['signatures', 'statement']) || !isObject(env.statement) || !isObject(env.signatures)) {
    refuse(name + ' is not a signed envelope');
  }
  if (!sameBytes(data, utf8(canonicalJson(env)))) refuse(name + ' is not canonical JSON');
  const s = env.statement;
  if (s.schema !== schema) refuse(name + ' is not a ' + schema);
  if (!sameMembers(env.signatures, [ED])) refuse(name + ': signatures must be exactly Ed25519');
  let key;
  try {
    key = trusted(trust, s.signer, 'operator', s.signer_key_fingerprint);
  } catch (error) {
    if (error instanceof Refusal) refuse(name + ': ' + error.message);
    throw error;
  }
  try {
    await edCheck(key, schemaMessage(schema, s), env.signatures[ED]);
  } catch (error) {
    if (error instanceof Refusal) refuse(name + ": the operator's signature does not verify");
    throw error;
  }
  return { s, key };
}

function packChanged(name, data, signed) {
  let reason = name + ' differs from the signed manifest: it was changed after the operator signed the pack';
  let doc;
  try {
    doc = parseStrict(decodeUtf8(data));
  } catch (error) {
    if (error instanceof Refusal) return reason;
    throw error;
  }
  const member = PACK_ITEMS[name];
  if (member && isObject(doc) && Array.isArray(doc[member])) {
    const n = doc[member].length;
    if (signed !== null && n !== signed) {
      reason += ' (it holds ' + n + ' ' + member + ', the operator signed ' + signed + ': one was ' +
        (n < signed ? 'removed' : 'added') + ')';
    }
  }
  return reason;
}

function packCheckCoverage(cov, mission, signedMission) {
  if (!isObject(cov) || cov.schema !== PACK_SCHEMAS['coverage.json']) refuse('coverage.json is not a predator.mission-coverage/v1');
  if (cov.mission_id !== signedMission) {
    refuse('coverage.json is the coverage of mission ' + quote(cov.mission_id ?? null) + ', not ' + quote(signedMission));
  }
  const selected = isObject(mission.what) ? mission.what.chain_ids : undefined;
  if (!Array.isArray(cov.chains)) refuse('coverage.json has no chains list');
  const seen = new Set();
  for (const c of cov.chains) {
    if (!isObject(c) || !isId(c.chain_id) || seen.has(c.chain_id)) refuse('coverage.json has a cell with no chain id or a repeated one');
    seen.add(c.chain_id);
    if (!PACK_OUTCOMES.includes(c.outcome)) refuse('coverage.json: chain ' + c.chain_id + ' has an unknown outcome');
    if (c.outcome === 'not_applicable' && !isNonempty(c.reason)) {
      refuse('coverage.json: chain ' + c.chain_id + ' does not apply but gives no reason');
    }
    if (Array.isArray(selected) && selected.length && !selected.includes(c.chain_id)) {
      refuse('coverage.json: chain ' + c.chain_id + ' was not selected by the signed mission');
    }
  }
  return cov.chains;
}

const PACK_NATIVE = 'predator.native-check/v1';
const PACK_ENDED = ['finished', 'wrapped_up', 'cut_short'];

// Lane 181: coverage.json may carry, for a code mission, the predator.native-check/v1 records that make chains
// verified, each with its link in the mission's chain; receipts.json carries the runner key they verify under.
async function packCheckNative(cov, recDoc, cells, missionId, missionDigest) {
  const items = Object.prototype.hasOwnProperty.call(cov, 'native_checks') ? cov.native_checks : [];
  if (!Array.isArray(items)) refuse('coverage.json: native_checks must be a list');
  if (Object.prototype.hasOwnProperty.call(cov, 'ended') && !PACK_ENDED.includes(cov.ended)) {
    refuse('coverage.json: ended is finished, wrapped_up or cut_short');
  }
  const byCell = new Map(cells.map(c => [c.chain_id, c]));
  let key = null;
  if (items.length && typeof recDoc.runner_key_pem !== 'string') refuse('coverage.json carries native checks but receipts.json carries no runner key');
  if (items.length) key = await keyFromPem(recDoc.runner_key_pem);
  if (key !== null) key.name = 'runner key in receipts.json';
  const proved = new Set();
  for (const item of items) {
    if (!sameMembers(item, ['chain_id', 'record', 'link']) || !byCell.has(item.chain_id) ||
        !isObject(item.record) || !isObject(item.link)) {
      refuse('coverage.json has a native check for a chain this pack does not list');
    }
    const cid = item.chain_id;
    const r = item.record;
    const v = await verifyReceiptBytes(new TextEncoder().encode(canonicalJson(item.link)), { keys: [key] });
    if (!v.ok || v.schema !== LINK_SCHEMA) {
      refuse('the native check for chain ' + cid + ' does not verify under the runner key: ' + (!v.ok ? v.reason : 'not a chain link'));
    }
    const d = 'sha256:' + await sha256hex(new TextEncoder().encode(canonicalJson(r)));
    const st = v.statement;
    if (st.chain_id !== MISSION_CHAIN_PREFIX + missionId || st.payload_digest !== d) {
      refuse('the native check for chain ' + cid + " is not the record its link in the mission's chain signed");
    }
    if (r.schema !== PACK_NATIVE || r.mission_id !== missionId || r.mission_digest !== missionDigest || r.chain_id !== cid) {
      refuse('the native check for chain ' + cid + ' is for another mission or chain');
    }
    if (r.exit_code !== 0) refuse('the native check for chain ' + cid + ' did not pass, so it proves nothing');
    if (!(byCell.get(cid).records || []).includes(d)) {
      refuse('chain ' + cid + ' does not cite the native check this pack carries for it');
    }
    proved.add(cid);
  }
  for (const c of cells) {
    if (Object.prototype.hasOwnProperty.call(c, 'proof')) {
      const want = proved.has(c.chain_id) ? 'verified' : 'claimed';
      if (c.proof !== want) {
        refuse('coverage.json marks chain ' + c.chain_id + ' ' + quote(c.proof ?? null) + ' but its native checks make it ' + want +
          '; proof is never rounded up');
      }
    }
  }
  return { proved, key };
}

async function packCheckFindings(fin, recDoc, cells, proved = new Set()) {
  if (!isObject(fin) || fin.schema !== PACK_SCHEMAS['findings.json'] || !Array.isArray(fin.findings)) {
    refuse('findings.json is not a predator.mission-pack.findings/v1');
  }
  if (!isObject(recDoc) || recDoc.schema !== PACK_SCHEMAS['receipts.json'] || !Array.isArray(recDoc.receipts)) {
    refuse('receipts.json is not a predator.mission-pack.receipts/v1');
  }
  const byId = new Map();
  for (const f of fin.findings) {
    if (!isObject(f) || !isId(f.finding_id) || byId.has(f.finding_id) || !isDigest(f.finding_digest)) {
      refuse('findings.json has a finding with no id, a repeated id or no digest');
    }
    if (!PACK_EVIDENCE.includes(f.evidence) || !PACK_PROOF.includes(f.proof) || typeof f.receipt !== 'boolean') {
      refuse('findings.json: finding ' + f.finding_id + ' has no evidence state, receipt flag or proof word');
    }
    byId.set(f.finding_id, f);
  }
  let key = null;
  if (recDoc.receipts.length) {
    if (typeof recDoc.range_key_pem !== 'string') refuse('receipts.json carries receipts but no range key');
    key = await keyFromPem(recDoc.range_key_pem);
    key.name = 'range key in receipts.json';
  }
  const good = new Set();
  for (const item of recDoc.receipts) {
    if (!sameMembers(item, ['finding_id', 'envelope']) || !byId.has(item.finding_id)) {
      refuse('receipts.json has a receipt for a finding this pack does not list');
    }
    const fid = item.finding_id;
    const r = await verifyReceiptBytes(utf8(canonicalJson(item.envelope)), { keys: [key] });
    if (!r.ok) refuse('the receipt for finding ' + fid + ' does not verify: ' + r.reason);
    const s = r.statement;
    if (s.chain_id !== 'r4d-finding/' + fid || s.seq !== 0 || s.prev !== null ||
        s.payload_digest !== byId.get(fid).finding_digest) {
      refuse('the receipt for finding ' + fid + ' signs a different finding');
    }
    good.add(fid);
  }
  const counts = { verified: 0, supported: 0, claimed: 0 };
  for (const fid of [...byId.keys()].sort(compareCodePoints)) {
    const f = byId.get(fid);
    const has = good.has(fid);
    if (f.receipt !== has) {
      refuse('finding ' + fid + (f.receipt ? ' says it has a signed receipt, but none in this pack verifies for it'
        : ' has a verified receipt the finding does not mention'));
    }
    const want = packProof(f.evidence, has);
    if (f.proof !== want) {
      refuse('finding ' + fid + ' is marked ' + f.proof + ' but its receipt and evidence make it ' + want +
        '; proof is never rounded up');
    }
    counts[f.proof] += 1;
  }
  for (const c of cells) {
    if (c.outcome === 'verified' && (c.unverified_reason === null || c.unverified_reason === undefined) &&
        !proved.has(c.chain_id) && ![...byId.values()].some(f => f.proof === 'verified' && f.chain_id === c.chain_id)) {
      refuse('coverage.json says chain ' + c.chain_id + ' is verified, but no verified finding or passing native check in this pack proves it');
    }
  }
  return { counts, key };
}

async function packCheckApprovals(doc, trust) {
  if (!isObject(doc) || doc.schema !== PACK_SCHEMAS['approvals.json'] || !Array.isArray(doc.approvals)) {
    refuse('approvals.json is not a predator.mission-pack.approvals/v1');
  }
  const seen = new Set();
  for (const a of doc.approvals) {
    if (!isObject(a) || !isObject(a.envelope)) refuse('approvals.json has an approval with no signed record');
    let r;
    try {
      r = await verifyBlu4Bytes(utf8(canonicalJson(a.envelope)), trust);
    } catch (error) {
      if (error instanceof Refusal) refuse('an approval in approvals.json does not verify: ' + error.message);
      throw error;
    }
    const s = r.statement;
    if (s.schema !== APPR) refuse('approvals.json holds a record that is not an operator approval');
    if (seen.has(r.digest)) refuse('approvals.json lists the same approval twice');
    seen.add(r.digest);
    if (a.record_digest !== r.digest || a.card_id !== s.card_id || a.answer !== s.answer || a.signer !== s.signer ||
        a.at_ms !== s.at_ms || a.kind !== s.kind || a.card_digest !== s.card_digest) {
      refuse('approvals.json says something about approval ' + s.card_id + ' that its signed record does not');
    }
  }
  const rules = Array.isArray(doc.standing_rules) ? doc.standing_rules : [];
  return [doc.approvals.length, rules.length];
}

async function cmdMissionPack(opts, cwd, fs) {
  const base = resolvePath(cwd, opts.positional[0]);
  const entries = fs.list(base);
  if (entries === null) refuse('not a folder: ' + opts.positional[0]);
  const names = entries.map(e => e.name).sort(compareCodePoints);
  if (!names.includes('manifest.json')) refuse('no manifest.json: this folder is not a mission pack');
  let trust;
  let basis;
  if (opts.trust !== undefined) {
    trust = await loadBlu4Trust(opts.trust, cwd, fs);
    basis = 'operator keys in your ' + opts.trust;
  } else {
    trust = await loadBlu4Trust(joinPath(base, 'trust.json'), '', fs);
    basis = "operator keys in the pack's own trust.json (pass --trust to rest the check on a key you hold)";
  }
  const manifest = packBytes(fs, base, 'manifest.json');
  if (manifest.length > BLU4_LIMIT) refuse('manifest.json exceeds 32768 bytes');
  const { s: m, key } = await packOperatorEnvelope(manifest, trust, PACK, 'manifest.json');
  if (!sameMembers(m, PACK_FIELDS) || !isId(m.mission_id) || !isDigest(m.mission_digest) ||
      !(m.task_id === null || isId(m.task_id)) || !Array.isArray(m.files)) {
    refuse('manifest.json has unexpected or missing members');
  }
  const listed = new Map();
  for (const f of m.files) {
    if (!sameMembers(f, ['path', 'digest', 'items']) || typeof f.path !== 'string' || !isDigest(f.digest) ||
        !(f.items === null || isTime(f.items))) {
      refuse('manifest.json lists a file it does not describe');
    }
    listed.set(f.path, f);
  }
  const order = m.files.map(f => f.path);
  if ([...listed.keys()].sort(compareCodePoints).join('\n') !== PACK_FILES.join('\n') || order.join('\n') !== PACK_FILES.join('\n')) {
    refuse('manifest.json does not list exactly the files of a mission pack v1');
  }
  for (const name of names) {
    if (name !== 'manifest.json' && !listed.has(name)) refuse(name + ' is in the folder but not in the signed manifest');
  }
  const data = {};
  for (const name of PACK_FILES) {
    data[name] = packBytes(fs, base, name);
    if ('sha256:' + await sha256hex(data[name]) !== listed.get(name).digest) refuse(packChanged(name, data[name], listed.get(name).items));
  }
  if ('sha256:' + await sha256hex(data['mission.json']) !== m.mission_digest) refuse('the manifest names a different mission record');
  const { s: mission } = await packOperatorEnvelope(data['mission.json'], trust, PACK_MISSION, 'mission.json');
  if (mission.mission_id !== m.mission_id) {
    refuse('mission.json is mission ' + quote(mission.mission_id ?? null) + ', the manifest says ' + quote(m.mission_id));
  }
  const docs = {};
  for (const [name, schema] of Object.entries(PACK_SCHEMAS)) {
    docs[name] = packJson(data[name], name);
    if (!isObject(docs[name]) || docs[name].schema !== schema) refuse(name + ' is not a ' + schema);
  }
  const cells = packCheckCoverage(docs['coverage.json'], mission, m.mission_id);
  const { proved, key: runnerKey } = await packCheckNative(docs['coverage.json'], docs['receipts.json'], cells, m.mission_id,
    m.mission_digest);
  const { counts, key: rangeKey } = await packCheckFindings(docs['findings.json'], docs['receipts.json'], cells, proved);
  const [nApprovals, nRules] = await packCheckApprovals(docs['approvals.json'], trust);
  const where = isObject(mission.where) ? mission.where : {};
  const against = where.kind === 'repo' ? String(where.repo) + ' at ' + String(where.commit) : 'owned guest ' + String(where.target);
  const by = o => cells.filter(c => c.outcome === o).length;
  const out = [
    'Mission ' + m.mission_id + ' | ' + against,
    'Signed by operator ' + m.signer + ' key ' + key.fingerprint,
    'Files ' + PACK_FILES.length + ' of ' + PACK_FILES.length + ' match the signed manifest',
    'Coverage ' + cells.length + ' chains | ' + PACK_OUTCOMES.map(o => o + ' ' + by(o)).join(', '),
    'Findings ' + (counts.verified + counts.supported + counts.claimed) + ' | verified ' + counts.verified +
      ', supported ' + counts.supported + ', claimed ' + counts.claimed,
    'Approvals ' + nApprovals + ' signed answers verify | standing rules used ' + nRules,
  ];
  if (Object.prototype.hasOwnProperty.call(docs['coverage.json'], 'ended')) {
    out.push('Mission ' + { finished: 'finished', wrapped_up: 'wrapped up at the reserve (may resume)',
      cut_short: 'CUT SHORT: its chain has no mission end record' }[docs['coverage.json'].ended]);
  }
  if (runnerKey !== null) {
    out.push('Native checks ' + docs['coverage.json'].native_checks.length +
      ' pass on the pinned clone, under the runner key in receipts.json ' + runnerKey.fingerprint);
  }
  if (rangeKey !== null) out.push('Receipts checked under the range key in receipts.json ' + rangeKey.fingerprint);
  out.push('Trust ' + basis);
  out.push(PACK_PASS);
  return { code: 0, out };
}

// ---------- argument parsing, as in the shells ----------

const COMMANDS = ['receipt', 'chain', 'repo', 'blu4', 'blu4-incident', 'delivery', 'mission-pack'];
export const USAGE = [
  'predator-verify ' + CORE_VERSION + ' (browser page)',
  'Usage:',
  '  predator-verify receipt <file> (--trusted-key PEM | --trusted JSON) [--legacy-ed25519]',
  '  predator-verify chain <files...> (--trusted-key PEM | --trusted JSON) [--legacy-ed25519]',
  '  predator-verify repo [path] [--trusted-key PEM | --trusted JSON] [--legacy-ed25519]',
  '  predator-verify blu4 <files...> --trust JSON   (BLU4 contract v1 objects, oldest first)',
  '  predator-verify blu4-incident <bundle> --trust JSON   (check one incident bundle and print its timeline)',
  '  predator-verify delivery <package> [arrival] [retest] --trust POLICY --trusted-key PEM [--at MS]   (ATL4S field check)',
  '  predator-verify mission-pack <folder> [--trust JSON]   (one R4D mission report pack)',
];

function usageError(message) {
  return { code: 2, out: [], err: ['Usage error: ' + message, ...USAGE] };
}

export function parseArgv(argv) {
  const [command, ...rest] = argv;
  const opts = { command, positional: [], legacy: false, offline: false, staged: false };
  const seen = new Set();
  for (let i = 0; i < rest.length; i += 1) {
    const a = rest[i];
    if (a === '--') {
      opts.positional.push(...rest.slice(i + 1));
      break;
    }
    if (!a.startsWith('--')) {
      opts.positional.push(a);
      continue;
    }
    const [flag, inline] = a.includes('=') ? [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)] : [a, undefined];
    if (seen.has(flag)) return { error: flag + ' given more than once' };
    seen.add(flag);
    if (flag === '--trusted-key' || flag === '--trusted' || flag === '--trust') {
      const value = inline ?? rest[++i];
      if (!isNonempty(value)) return { error: flag + ' needs a value' };
      opts[{ '--trusted': 'trusted', '--trusted-key': 'trustedKey', '--trust': 'trust' }[flag]] = value;
    } else if (flag === '--at') {
      const value = inline ?? rest[++i];
      if (typeof value !== 'string' || !/^(?:0|[1-9][0-9]{0,15})$/.test(value) || Number(value) > Number.MAX_SAFE_INTEGER) {
        return { error: flag + ' needs a whole number from 0 to 9007199254740991' };
      }
      opts.at = Number(value);
    } else if (flag === '--legacy-ed25519' || flag === '--offline' || flag === '--staged') {
      if (inline !== undefined) return { error: flag + ' takes no value' };
      opts[{ '--legacy-ed25519': 'legacy', '--offline': 'offline', '--staged': 'staged' }[flag]] = true;
    } else {
      return { error: 'unknown option ' + flag };
    }
  }
  if (opts.trusted !== undefined && opts.trustedKey !== undefined) {
    return { error: 'use --trusted-key or --trusted, not both' };
  }
  return { opts };
}

// run(argv, { fs, cwd }) -> { code, out, err? }, the same contract as the shells' run().
export async function run(argv, { fs, cwd = '' } = {}) {
  if (!SUBTLE) throw new Error('setCrypto was not called');
  if (argv.length === 0) return { code: 2, out: [], err: USAGE };
  if (!COMMANDS.includes(argv[0])) return usageError('unknown command ' + quote(argv[0]));
  const { opts, error } = parseArgv(argv);
  if (error) return usageError(error);
  const c = opts.command;
  const hasTrust = opts.trusted !== undefined || opts.trustedKey !== undefined;
  if (opts.staged) return usageError('--staged reads git, which a browser page cannot; use the command-line verifier');
  if (c === 'receipt' && opts.positional.length !== 1) return usageError('receipt takes exactly one file');
  if (c === 'chain' && opts.positional.length < 1) return usageError('chain takes one or more files, oldest first');
  if (c === 'repo' && opts.positional.length > 1) return usageError('repo takes at most one path');
  if ((c === 'receipt' || c === 'chain') && !hasTrust) return usageError(c + ' needs --trusted-key or --trusted');
  if (c === 'delivery') {
    if (opts.trusted !== undefined || opts.legacy) {
      return usageError('delivery takes --trust and --trusted-key, not --trusted, --legacy-ed25519, --staged or --min-generation');
    }
    if (opts.trust === undefined || opts.trustedKey === undefined || opts.positional.length < 1 || opts.positional.length > 3) {
      return usageError('delivery needs one package, at most an arrival receipt and a retest record, --trust and --trusted-key');
    }
  }
  if (opts.trust !== undefined && c !== 'blu4' && c !== 'blu4-incident' && c !== 'delivery' && c !== 'mission-pack') {
    return usageError('--trust applies to blu4, blu4-incident, delivery and mission-pack only');
  }
  if (c === 'mission-pack' && (hasTrust || opts.legacy || opts.positional.length !== 1)) {
    return usageError('mission-pack takes exactly one folder and at most --trust');
  }
  if (opts.at !== undefined && c !== 'delivery') return usageError('--at applies to delivery only');
  if (c === 'blu4-incident' && (hasTrust || opts.legacy || opts.staged)) {
    return usageError(c + ' takes --trust, not --trusted-key, --trusted, --legacy-ed25519 or --staged');
  }
  if (c === 'blu4-incident' && (opts.trust === undefined || opts.positional.length !== 1)) {
    return usageError(c + ' needs --trust and exactly one bundle file');
  }
  if (c === 'blu4' && (hasTrust || opts.legacy || opts.staged)) {
    return usageError('blu4 takes --trust, not --trusted-key, --trusted, --legacy-ed25519 or --staged');
  }
  if (c === 'blu4' && (opts.trust === undefined || opts.positional.length < 1)) {
    return usageError('blu4 needs --trust and one or more files, oldest first');
  }
  cwd = normalizePath(cwd);
  try {
    if (c === 'receipt') return await cmdReceipt(opts, cwd, fs);
    if (c === 'chain') return await cmdChain(opts, cwd, fs);
    if (c === 'repo') return await cmdRepo(opts, cwd, fs);
    if (c === 'blu4-incident') return await cmdBlu4Incident(opts, cwd, fs);
    if (c === 'delivery') return await cmdDelivery(opts, cwd, fs, Date.now());
    if (c === 'mission-pack') return await cmdMissionPack(opts, cwd, fs);
    return await cmdBlu4(opts, cwd, fs);
  } catch (error) {
    if (error instanceof Refusal) return { code: 1, out: ['Verdict FAIL (' + error.message + ')'] };
    throw error;
  }
}
