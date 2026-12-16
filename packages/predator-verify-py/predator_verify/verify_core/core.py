# SPDX-License-Identifier: MIT
"""predator-verify core (Python shell).

Must produce byte-identical output to tools/verify-core/predator-verify.mjs
on the shared fixture set in tools/verify-fixtures/. Change both together;
see tools/verify-core/SPEC.md. Standard library only, and no network code:
nothing in this package opens a socket or fetches anything.
"""
import base64
import hashlib
import json
import os
import re
import shutil
import stat
import subprocess
import tempfile
import time

from . import ed25519

CORE_VERSION = "0.1.0"
MAX_DEPTH = 64
MAX_SAFE = 2**53 - 1
DIGEST = re.compile(r"sha256:[0-9a-f]{64}")
SIG_HEX = re.compile(r"[0-9a-fA-F]{128}")
SPKI_PREFIX = bytes.fromhex("302a300506032b6570032100")
LEGACY = "legacy-ed25519"
ALG = "ed25519"
ATLAS_SCHEMA = "atlas.delivery-client-receipt/v1"
LINK_SCHEMA = "predator.chain-link/v1"
TRUST_SCHEMA = "predator.trusted-keys/v1"
PASS_NOTE = "Verdict PASS (integrity only: signatures and chain links verify under the trusted keys)"
_MISSING = object()

USAGE = [
    "predator-verify " + CORE_VERSION,
    "Usage:",
    "  predator-verify receipt <file> (--trusted-key PEM | --trusted JSON) [--legacy-ed25519]",
    "  predator-verify chain <files...> (--trusted-key PEM | --trusted JSON) [--legacy-ed25519]",
    "  predator-verify repo [path] [--staged] [--trusted-key PEM | --trusted JSON] [--legacy-ed25519]",
    "  predator-verify fixtures",
    "  predator-verify blu4 <files...> --trust JSON   (BLU4 contract v1 objects, oldest first)",
    "  predator-verify blu4-why <files...> --trust JSON   (explain each hold and would-hold in those objects)",
    "  predator-verify blu4-incident <bundle> --trust JSON   (check one incident bundle and print its timeline)",
    "  predator-verify catalog <file> --trust JSON [--at MS] [--min-generation N]   (ATL4S catalog v1)",
    "  predator-verify delivery <package> [arrival] [retest] --trust POLICY --trusted-key PEM [--at MS]   (ATL4S field check)",
    "  predator-verify mission-pack <folder> [--trust JSON]   (one R4D mission report pack)",
    "  predator-verify repair <package> --trust JSON [--at MS]   (ATL4S software-patch repair package)",
    "Every command also accepts --offline, which asserts what is always true: no network access.",
    "Exit 0 only when every check passes. 1 means a check failed. 2 means the command was malformed.",
    "PASS means signature and chain integrity under the keys you trust.",
    "It is not a claim about severity, exploitability or advantage.",
]


class Refusal(Exception):
    pass


def refuse(reason):
    raise Refusal(reason)


def is_object(v):
    return isinstance(v, dict)


def is_nonempty(v):
    return isinstance(v, str) and len(v) > 0


def is_digest(v):
    return isinstance(v, str) and DIGEST.fullmatch(v) is not None


def is_safe_int(v):
    return type(v) is int and -MAX_SAFE <= v <= MAX_SAFE


def sha256hex(data):
    return hashlib.sha256(data).hexdigest()


def quote(value):
    return json.dumps(value, ensure_ascii=True)


def canonical_json(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


# ---------- strict JSON ----------

def decode_utf8(data):
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        refuse("file is not valid UTF-8")


def check_depth(text):
    depth = 0
    in_string = False
    escaped = False
    for ch in text:
        if in_string:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == '"':
                in_string = False
        elif ch == '"':
            in_string = True
        elif ch in "{[":
            depth += 1
            if depth > MAX_DEPTH:
                refuse("JSON nesting too deep")
        elif ch in "}]":
            depth -= 1


def _bad_constant(_):
    raise ValueError("not JSON")


def parse_loose(text):
    check_depth(text)
    try:
        return json.loads(text, parse_constant=_bad_constant)
    except (ValueError, RecursionError):
        refuse("invalid JSON")


TOKEN = re.compile(r'"(?:[^"\\\n]|\\.)*"|[{}\[\]]|-?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?')
MEMBER_SEP = re.compile(r"[ \t\r\n]*:")
INTEGER = re.compile(r"-?[0-9]+")


def parse_strict(text):
    value = parse_loose(text)
    containers = []
    for token in TOKEN.finditer(text):
        raw = token.group(0)
        c = raw[0]
        if c == "{":
            containers.append(set())
        elif c == "[":
            containers.append(None)
        elif c in "}]":
            containers.pop()
        elif c == '"':
            if MEMBER_SEP.match(text, token.end()) is None:
                continue
            members = containers[-1]
            key = json.loads(raw)
            if key in members:
                refuse("duplicate JSON object key")
            members.add(key)
        else:
            if INTEGER.fullmatch(raw) is None or abs(int(raw)) > MAX_SAFE:
                refuse("JSON numbers must be safe integers")
    return value


# ---------- keys ----------

PEM = re.compile(r"-----BEGIN PUBLIC KEY-----\r?\n([0-9A-Za-z+/=\r\n]+?)\r?\n-----END PUBLIC KEY-----[\r\n]*")
B64 = re.compile(r"[A-Za-z0-9+/]+={0,2}")


def key_from_pem(text):
    m = PEM.fullmatch(text)
    if m is None:
        refuse("trusted key is not an Ed25519 public key PEM")
    b64 = m.group(1).replace("\r", "").replace("\n", "")
    if len(b64) % 4 != 0 or B64.fullmatch(b64) is None:
        refuse("trusted key is not an Ed25519 public key PEM")
    der = base64.b64decode(b64)
    if len(der) != 44 or der[:12] != SPKI_PREFIX:
        refuse("trusted key is not an Ed25519 public key PEM")
    raw = der[12:]
    if not ed25519.is_canonical_point(raw):
        refuse("trusted key is not a canonical Ed25519 point")
    if ed25519.is_small_order(raw):
        refuse("trusted key is a small-order Ed25519 point")
    return {"der": der, "raw": raw, "fingerprint": "sha256:" + sha256hex(der)}


def read_bytes(path, what):
    try:
        with open(path, "rb") as fh:
            return fh.read()
    except OSError:
        refuse("cannot read " + what)


def load_trust(opts, cwd):
    if opts.get("trusted_key") is not None:
        text = decode_utf8(read_bytes(os.path.join(cwd, opts["trusted_key"]), "trusted key file"))
        key = key_from_pem(text)
        key["name"] = "trusted-key"
        return {"source": "key " + opts["trusted_key"], "keys": [key]}
    doc = parse_strict(decode_utf8(read_bytes(os.path.join(cwd, opts["trusted"]), "trusted keys file")))
    if (not is_object(doc) or doc.get("schema") != TRUST_SCHEMA or not isinstance(doc.get("keys"), list)
            or len(doc["keys"]) == 0):
        refuse("trusted keys file must have schema " + TRUST_SCHEMA + " and a nonempty keys array")
    names = set()
    keys = []
    for entry in doc["keys"]:
        if not is_object(entry) or not is_nonempty(entry.get("name")) or not isinstance(entry.get("public_key_pem"), str):
            refuse("each trusted key needs a nonempty name and a public_key_pem")
        if entry["name"] in names:
            refuse("duplicate trusted key name " + quote(entry["name"]))
        names.add(entry["name"])
        k = key_from_pem(entry["public_key_pem"])
        if "fingerprint" in entry and entry["fingerprint"] != k["fingerprint"]:
            refuse("fingerprint mismatch for trusted key " + quote(entry["name"]))
        k["name"] = entry["name"]
        keys.append(k)
    return {"source": "file " + opts["trusted"], "keys": keys}


# ---------- receipts ----------

def check_atlas(s):
    if not is_nonempty(s.get("operation")) or not is_nonempty(s.get("challenge")):
        refuse("expected a nonempty operation and challenge")
    if not is_digest(s.get("plan_digest")) or not is_digest(s.get("package_digest")):
        refuse("expected SHA-256 plan and package digests")
    apply = s.get("apply_generation", _MISSING)
    rollback = s.get("rollback_generation", _MISSING)
    if (not is_safe_int(apply) or apply < 1
            or (rollback is not None and (not is_safe_int(rollback) or rollback <= apply))):
        refuse("invalid apply or rollback generation")
    t = s.get("offline_trust")
    if (not is_object(t) or not is_safe_int(t.get("sequence", _MISSING)) or t["sequence"] < 0
            or not is_digest(t.get("snapshot_digest"))):
        refuse("invalid offline trust snapshot")
    checks = s.get("verified_checks")
    if not isinstance(checks, list) or not all(is_nonempty(c) for c in checks):
        refuse("verified_checks must be an array of nonempty strings")


def check_link(s):
    if not is_nonempty(s.get("chain_id")) or not is_nonempty(s.get("subject")):
        refuse("expected a nonempty chain_id and subject")
    seq = s.get("seq", _MISSING)
    if not is_safe_int(seq) or seq < 0:
        refuse("seq must be a nonnegative safe integer")
    prev = s.get("prev", _MISSING)
    if prev is _MISSING or (prev is not None and not is_digest(prev)):
        refuse("prev must be null or a SHA-256 digest")
    if not is_digest(s.get("payload_digest")):
        refuse("expected a SHA-256 payload_digest")


SCHEMAS = {ATLAS_SCHEMA: check_atlas, LINK_SCHEMA: check_link}


def looks_like_envelope(value):
    if not is_object(value):
        return False
    keys = sorted(value.keys())
    return keys == ["signature", "statement"] or keys == ["alg", "signature", "statement"]


def verify_receipt_bytes(data, trust, legacy=False):
    try:
        envelope = parse_strict(decode_utf8(data))
        if (is_object(envelope) and is_object(envelope.get("statement"))
                and isinstance(envelope["statement"].get("schema"), str)
                and envelope["statement"]["schema"].startswith("blu4.")):
            refuse("BLU4 object: use predator-verify blu4 --trust JSON")
        if (is_object(envelope) and is_object(envelope.get("signatures"))
                and is_object(envelope.get("statement"))):
            refuse("hybrid receipt (Ed25519 + ML-DSA): use the strict v2 verifier, node tools/verify-atlas-receipt.mjs --strict")
        if not looks_like_envelope(envelope) or not is_object(envelope["statement"]):
            refuse("expected a receipt envelope with a statement object and a signature")
        alg = LEGACY
        if "alg" in envelope:
            if envelope["alg"] != ALG:
                refuse("unsupported signature algorithm " + quote(envelope["alg"]))
            alg = ALG
        elif not legacy:
            refuse("legacy Ed25519 receipt without an alg label; pass --legacy-ed25519 to accept it")
        sig_hex = envelope["signature"]
        if not isinstance(sig_hex, str) or SIG_HEX.fullmatch(sig_hex) is None:
            refuse("signature must be 64 bytes in hex")
        s = envelope["statement"]
        schema = s.get("schema")
        if not isinstance(schema, str) or schema not in SCHEMAS:
            refuse("unsupported statement schema")
        SCHEMAS[schema](s)
        message = canonical_json(s).encode("utf-8")
        sig = bytes.fromhex(sig_hex)
        digest = "sha256:" + sha256hex(canonical_json(envelope).encode("utf-8"))
        if ed25519.scalar_below_order(sig[32:]):
            for k in trust["keys"]:
                if ed25519.verify(k["raw"], message, sig):
                    return {"ok": True, "schema": schema, "alg": alg, "fingerprint": k["fingerprint"],
                            "key_name": k["name"], "statement": s, "digest": digest}
        refuse("signature does not verify under any trusted key")
    except Refusal as error:
        return {"ok": False, "reason": str(error)}


def pass_line(name, r):
    return name + " PASS | " + r["schema"] + " | " + r["alg"] + " | key " + r["key_name"] + " " + r["fingerprint"]


def trust_line(source, trust):
    n = len(trust["keys"])
    return "Trusted " + source + " (" + str(n) + (" key)" if n == 1 else " keys)")


# ---------- BLU4 contract v1 ----------
# docs/research/blu4-contract-v1.md. Mirrors the Node shell check for check, so both
# print the same bytes. Byte rules reused from ATL4S v2.

BLU4_TRUST = "blu4.trust/v1"
OBS = "blu4.observation/v1"
HOLD = "blu4.hold/v1"
WOULD = "blu4.would-hold/v1"
CAP = "blu4.capability/v1"
ACT = "blu4.action/v1"
REC = "blu4.recovery/v1"
ANS = "blu4.answer/v1"
# Group answer (docs/research/blu4-answer-queue-v1.md). Additive: an operator's one answer for a group of
# decisions shown together, listing every decision it covers. It has no parent; it names its decisions.
GANS = "blu4.group-answer/v1"
ANSWER_GROUP = "blu4.answer-group/v1"
GROUP_MAX = 256
# Promotion ladder (docs/research/blu4-promotion-ladder-v1.md). Additive: the six objects above are unchanged.
POLICY = "blu4.promotion-policy/v1"
PROMO = "blu4.promotion/v1"
DEMO = "blu4.demotion/v1"
# Signed stop trace (docs/research/blu4-stop-records-v1.md, Lane 113). Additive: nothing above changes.
LSTOP = "blu4.ladder-stop/v1"
LRES = "blu4.ladder-resume/v1"
SET_BY = ["owner", "breaker", "operator"]
MAX_IN_FORCE = 256
SENSOR_STOP_RULE = "blu4.sensor-stop"
# Console approvals and task starts (docs/research/console-approvals-v1.md, Lane 134). Additive: nothing above
# changes. Both are operator-signed with the contract's byte rules and carry no parent or generation. The approval
# card they answer is unsigned; given in the same run, it is hashed and the approval must bind to it.
CARD = "predator.approval-card/v1"
APPR = "predator.operator-approval/v1"
TSTART = "predator.task-start/v1"
# R4D missions (docs/research/r4d-mission-v1.md, Lane 164). Additive: nothing above changes. A mission and a steer
# are operator-signed with the same byte rules; a driver and a coverage record are unsigned and read like cards.
MISSION = "predator.mission/v1"
STEER = "predator.mission-steer/v1"
DRIVER = "predator.driver/v1"
MCOV = "predator.mission-coverage/v1"
CONSOLE = (APPR, TSTART, MISSION, STEER)
MISSION_ROLES = ["SCOUT", "TRACE", "FIXER", "SKEPTIC", "CLASSICAL_AUDITOR", "QUANTUM_PLANNER", "AQRC"]
MISSION_MODES = ["full", "category", "picked", "suggested"]
MISSION_SPEEDS = ["step", "to_finding", "to_budget"]
STEER_ACTIONS = ["advance", "branch", "hold", "prune", "stop"]
DRIVER_KINDS = ["api", "local", "offline"]
MCOV_STATES = ["not_tried", "tried_nothing", "hypothesis", "verified", "not_applicable"]
DRIVER_FIELDS = ["schema", "driver_id", "kind", "model_id", "endpoint_class", "sends_data_off_machine",
                 "secret_ref"]
MCOV_FIELDS = ["schema", "mission_id", "mission_digest", "chains"]
MISSION_SAFE = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}")
MISSION_REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
MISSION_SHA = re.compile(r"[0-9a-f]{40}")
MISSION_USD = re.compile(r"(0|[1-9][0-9]{0,6})\.[0-9]{2}")
MISSION_PATH = re.compile(r"[A-Za-z0-9_.@+-][A-Za-z0-9_.@+/-]{0,255}")
DRIVER_MODEL = re.compile(r"[a-z0-9][a-z0-9_.-]{0,63}/[A-Za-z0-9][A-Za-z0-9_.-]{0,134}")
DRIVER_ALIASES = ["auto", "default", "best", "fast", "cheap", "flash", "sol", "master", "captain", "router",
                  "latest"]
SECRET_REF = re.compile(r"(env|keychain|file):[A-Za-z0-9_.@/-]{1,128}")
SECRET_LIKE = re.compile(r"(sk-|sk_|ghp_|gho_|ghs_|ghu_|github_pat_|xox[abpr]-|AKIA|AIza|glpat-|hf_|eyJ)"
                         r"|[A-Za-z0-9+_-]{40,}")
CARD_FIELDS = ["schema", "card_id", "kind", "asked_by", "action", "argument_digest", "rule", "scope", "asked_at_ms",
               "lapses_at_ms", "subject"]
CARD_KINDS = ["gate-hold", "blu4-answer", "waiver", "promotion", "standing-draft"]
ANSWERED_KINDS = ["gate-hold", "blu4-answer", "waiver", "standing-draft"]
CONSOLE_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._:/@_-]{0,127}")
NONCE = re.compile(r"[0-9a-f]{32}")
MAX_PRODUCED = 256
RUNGS = ["observe", "would-hold", "hold"]
DAY_MS = 86400000
PPM = 1000000
BLU4_HYBRID = (CAP, POLICY, PROMO)
BLU4_LIMIT = 32768
BLU4_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._:/@-]{0,127}")
BLU4_PAIR_DOMAIN = b"blu4.key-pair/v1\x00"
BLU4_PLANES = ["edge", "host", "route", "app"]
ED = "Ed25519"
ML = "ML-DSA-65"
BLU4_ALG = {
    ED: {"der": 44, "sig": 64, "prefix": bytes.fromhex("302a300506032b6570032100")},
    ML: {"der": 1974, "sig": 3309, "prefix": bytes.fromhex("308207b2300b0609608648016503040312038207a100")},
}
ACTION_KIND = {"hold": "operation", "alert": "destination", "revoke_token": "token",
               "isolate_host": "host", "rotate_route": "route_profile"}
MAX_LIFETIME_MS = 604800000
_COMMON = ["schema", "signer", "signer_key_fingerprint", "parent", "generation"]
BLU4_FIELDS = {
    OBS: _COMMON + ["observation_id", "host_id", "plane", "rule_id", "state", "at_ms", "facts_digest"],
    HOLD: _COMMON + ["incident_id", "host_id", "rule_id", "evidence", "at_ms"],
    WOULD: _COMMON + ["incident_id", "host_id", "rule_id", "evidence", "at_ms"],
    CAP: ["schema", "issuer", "issuer_key_fingerprint", "audience", "revocation_id", "not_before_ms",
          "expires_at_ms", "max_distinct_hosts", "max_distinct_tokens", "minimum_independent_planes", "scope",
          "parent", "generation"],
    ACT: _COMMON + ["incident_id", "action", "target", "trigger", "capability", "operator_command",
                    "effect_id", "from_state", "to_state", "at_ms"],
    REC: _COMMON + ["incident_id", "action", "target", "trigger", "capability", "operator_command",
                    "evidence", "effect_id", "from_state", "to_state", "at_ms"],
    ANS: _COMMON + ["incident_id", "host_id", "rule_id", "answer", "at_ms"],
    GANS: ["schema", "signer", "signer_key_fingerprint", "generation", "group", "rule_id", "rule_digest", "decisions",
           "answer", "at_ms"],
    POLICY: ["schema", "issuer", "issuer_key_fingerprint", "audience", "policy_id", "written_at_ms",
             "min_would_hold_days", "min_operator_decided", "min_agreement_ppm", "parent", "generation"],
    PROMO: ["schema", "issuer", "issuer_key_fingerprint", "audience", "rule_id", "rule_digest", "from_rung",
            "to_rung", "policy", "replay_report", "would_hold_report", "would_hold_days", "operator_agreed",
            "operator_disagreed", "parent", "generation", "at_ms"],
    DEMO: _COMMON + ["rule_id", "rule_digest", "from_rung", "to_rung", "reason", "false_hold", "verdict", "at_ms"],
    LSTOP: _COMMON + ["stop", "set_by", "by", "by_key_fingerprint", "limit", "breach", "in_force", "at_ms"],
    LRES: _COMMON + ["owner_resume", "issuer", "issuer_key_fingerprint", "lifts", "in_force", "at_ms"],
    APPR: ["schema", "signer", "signer_key_fingerprint", "card_id", "card_digest", "kind", "argument_digest", "answer",
           "produced", "nonce", "shown_at_ms", "at_ms", "lapses_at_ms"],
    TSTART: ["schema", "signer", "signer_key_fingerprint", "chain_id", "catalog_digest", "target", "action",
             "scope_receipt_digest", "engagement_id", "nonce", "shown_at_ms", "at_ms"],
    MISSION: ["schema", "signer", "signer_key_fingerprint", "mission_id", "where", "what", "who", "limits",
              "data_leaves_machine", "scope_receipt_digest", "brief", "nonce", "at_ms"],
    STEER: ["schema", "signer", "signer_key_fingerprint", "mission_id", "mission_digest", "node_id", "action", "with",
            "speed", "nonce", "at_ms"],
}
# Members a statement may carry or leave out (Lane 182, additive): absent means unused, never null.
BLU4_OPTIONAL = {STEER: ["limits"]}
MISSION_LIMITS = ["usd_per_role", "usd_total", "wrap_up_reserve_usd", "fanout_width", "max_depth", "speed"]
HOLD_LAPSE_MIN, HOLD_LAPSE_MAX = 10, 604800
STEER_LIMITS = ["usd_total", "usd_per_role", "fanout_width"]
BLU4_ROLE = {OBS: "sensor", HOLD: "receiver", WOULD: "receiver", CAP: "owner", ACT: "receiver", REC: "receiver",
             ANS: "operator", GANS: "operator", POLICY: "owner", PROMO: "owner", DEMO: "receiver",
             LSTOP: "receiver", LRES: "receiver", APPR: "operator", TSTART: "operator",
             MISSION: "operator", STEER: "operator"}
BLU4_PARENTS = {OBS: [OBS], HOLD: [OBS], WOULD: [OBS], CAP: [CAP], ACT: [HOLD, REC], REC: [ACT],
                ANS: [HOLD, WOULD], POLICY: [POLICY], PROMO: [PROMO, DEMO], DEMO: [PROMO], LSTOP: [LSTOP, LRES],
                LRES: [LSTOP]}
BLU4_ROLES = ("owner", "receiver", "sensor", "operator")
BLU4_PASS = "Verdict PASS (BLU4: signatures, parents, generations and capability scope verify under the trusted keys)"


def _is_id(v):
    return isinstance(v, str) and BLU4_ID.fullmatch(v) is not None


def _is_time(v):
    return type(v) is int and 0 <= v <= MAX_SAFE


def _is_generation(v):
    return type(v) is int and 1 <= v <= MAX_SAFE


def _is_digest_or_null(v):
    return v is None or is_digest(v)


def _same_members(value, fields):
    return is_object(value) and len(value) == len(fields) and all(f in value for f in fields)


def _is_digest_set(v, minimum):
    if not isinstance(v, list) or len(v) < minimum or len(v) > 16 or not all(is_digest(d) for d in v):
        return False
    return all(i == 0 or v[i - 1] < d for i, d in enumerate(v))


def _is_in_force(v):
    """null (the receiver had no view of its effects), or a sorted list of distinct digests."""
    if v is None:
        return True
    if not isinstance(v, list) or len(v) > MAX_IN_FORCE or not all(is_digest(d) for d in v):
        return False
    return all(i == 0 or v[i - 1] < d for i, d in enumerate(v))


def _is_target(t):
    return (_same_members(t, ["host_id", "resource_kind", "resource_id", "resource_generation"])
            and _is_id(t["host_id"]) and _is_id(t["resource_kind"]) and _is_id(t["resource_id"])
            and _is_generation(t["resource_generation"]))


def _action_kind(action):
    return ACTION_KIND.get(action) if isinstance(action, str) else None


def _decode_b64url(text, length, label):
    if not isinstance(text, str) or re.fullmatch(r"[A-Za-z0-9_-]*", text) is None:
        refuse("invalid base64url or length for " + label)
    try:
        data = base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))
    except ValueError:
        refuse("invalid base64url or length for " + label)
    if len(data) != length or base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii") != text:
        refuse("invalid base64url or length for " + label)
    return data


def blu4_key_fingerprint(ders):
    h = hashlib.sha256(BLU4_PAIR_DOMAIN)
    for der in ders:
        h.update(len(der).to_bytes(4, "big"))
        h.update(der)
    return "sha256:" + h.hexdigest()


def load_blu4_trust(path, cwd):
    doc = parse_strict(decode_utf8(read_bytes(os.path.join(cwd, path), "trust file")))
    if (not _same_members(doc, ["schema", "keys"]) or doc["schema"] != BLU4_TRUST
            or not isinstance(doc["keys"], list) or len(doc["keys"]) == 0):
        refuse("trust file must have exactly schema " + BLU4_TRUST + " and a nonempty keys array")
    by_id = {}
    for entry in doc["keys"]:
        if (not _same_members(entry, ["id", "role", "plane", "public_keys", "key_fingerprint"])
                or not _is_id(entry["id"]) or entry["role"] not in BLU4_ROLES
                or (entry["plane"] not in BLU4_PLANES if entry["role"] == "sensor" else entry["plane"] is not None)):
            refuse("invalid trust key entry")
        if entry["id"] in by_id:
            refuse("duplicate trust key id " + quote(entry["id"]))
        algs = [ED, ML] if entry["role"] == "owner" else [ED]
        if not _same_members(entry["public_keys"], algs):
            refuse("invalid public keys for " + quote(entry["id"]))
        ders = []
        for alg in algs:
            der = _decode_b64url(entry["public_keys"][alg], BLU4_ALG[alg]["der"], alg + " public key")
            if der[:len(BLU4_ALG[alg]["prefix"])] != BLU4_ALG[alg]["prefix"]:
                refuse("invalid public keys for " + quote(entry["id"]))
            ders.append(der)
        if not ed25519.is_canonical_point(ders[0][12:]) or ed25519.is_small_order(ders[0][12:]):
            refuse("invalid public keys for " + quote(entry["id"]))
        fingerprint = blu4_key_fingerprint(ders)
        if entry["key_fingerprint"] != fingerprint:
            refuse("trust key fingerprint mismatch for " + quote(entry["id"]))
        by_id[entry["id"]] = {"id": entry["id"], "role": entry["role"], "plane": entry["plane"], "ders": ders,
                              "fingerprint": fingerprint}
    return {"source": path, "by_id": by_id}


def _check_blu4_statement(s):
    def bad(member):
        refuse("invalid " + member)

    schema = s["schema"]
    signer_key = "issuer" if schema in BLU4_HYBRID else "signer"
    if not _is_id(s[signer_key]):
        bad(signer_key)
    if not is_digest(s[signer_key + "_key_fingerprint"]):
        bad(signer_key + "_key_fingerprint")
    if schema in CONSOLE:
        _check_console_statement(s, bad)
        return
    if schema != GANS and not _is_digest_or_null(s["parent"]):
        bad("parent")
    if not _is_generation(s["generation"]):
        bad("generation")
    if schema == GANS:
        if not _is_id(s["rule_id"]):
            bad("rule_id")
        if not is_digest(s["group"]):
            bad("group")
        if not _is_digest_or_null(s["rule_digest"]):
            bad("rule_digest")
        d = s["decisions"]
        if (not isinstance(d, list) or len(d) < 1 or len(d) > GROUP_MAX or not all(is_digest(x) for x in d)
                or not all(i == 0 or d[i - 1] < x for i, x in enumerate(d))):
            bad("decisions")
        if not isinstance(s["answer"], str) or s["answer"] not in ("agree", "disagree"):
            bad("answer")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
    elif schema == OBS:
        for m in ("observation_id", "host_id", "rule_id"):
            if not _is_id(s[m]):
                bad(m)
        if not isinstance(s["plane"], str) or s["plane"] not in BLU4_PLANES:
            bad("plane")
        if not isinstance(s["state"], str) or s["state"] not in ("firing", "quiet", "healthy"):
            bad("state")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
        if not is_digest(s["facts_digest"]):
            bad("facts_digest")
    elif schema in (HOLD, WOULD):
        for m in ("incident_id", "host_id", "rule_id"):
            if not _is_id(s[m]):
                bad(m)
        if not _is_digest_set(s["evidence"], 1):
            bad("evidence")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
    elif schema == ANS:
        for m in ("incident_id", "host_id", "rule_id"):
            if not _is_id(s[m]):
                bad(m)
        if not isinstance(s["answer"], str) or s["answer"] not in ("agree", "disagree"):
            bad("answer")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
    elif schema == CAP:
        for m in ("audience", "revocation_id"):
            if not _is_id(s[m]):
                bad(m)
        nbf, exp = s["not_before_ms"], s["expires_at_ms"]
        if (not _is_time(nbf) or not _is_time(exp) or exp <= nbf or exp - nbf > MAX_LIFETIME_MS):
            refuse("invalid capability validity window")
        scope = s["scope"]
        if not isinstance(scope, list) or len(scope) < 1 or len(scope) > 64:
            bad("scope")
        seen = set()
        for e in scope:
            if (not _same_members(e, ["action", "host_id", "resource_kind", "resource_id", "resource_generation"])
                    or _action_kind(e["action"]) is None or _action_kind(e["action"]) != e["resource_kind"]
                    or not _is_id(e["host_id"]) or not _is_id(e["resource_id"])
                    or not _is_generation(e["resource_generation"])
                    or (e["action"] == "isolate_host" and e["resource_id"] != e["host_id"])):
                bad("scope")
            identity = (e["host_id"], e["resource_kind"], e["resource_id"])
            if identity in seen:
                bad("scope")
            seen.add(identity)
        if sum(1 for e in scope if e["action"] == "isolate_host") > 1:
            bad("scope")
        hosts = len({e["host_id"] for e in scope})
        tokens = sum(1 for e in scope if e["action"] == "revoke_token")
        limits = [("max_distinct_hosts", 1, hosts), ("max_distinct_tokens", 1 if tokens else 0, tokens),
                  ("minimum_independent_planes", 2, len(BLU4_PLANES))]
        for m, lo, hi in limits:
            if not is_safe_int(s[m]) or s[m] < lo or s[m] > hi:
                refuse("invalid capability limit " + m)
    elif schema == POLICY:
        for m in ("audience", "policy_id"):
            if not _is_id(s[m]):
                bad(m)
        if not _is_time(s["written_at_ms"]):
            bad("written_at_ms")
        # Promotion to hold always rests on time in would-hold and on operator decisions.
        if not _is_generation(s["min_would_hold_days"]):
            bad("min_would_hold_days")
        if not _is_generation(s["min_operator_decided"]):
            bad("min_operator_decided")
        if not is_safe_int(s["min_agreement_ppm"]) or not 0 <= s["min_agreement_ppm"] <= PPM:
            bad("min_agreement_ppm")
    elif schema == PROMO:
        for m in ("audience", "rule_id"):
            if not _is_id(s[m]):
                bad(m)
        if not is_digest(s["rule_digest"]):
            bad("rule_digest")
        step = RUNGS.index(s["from_rung"]) if isinstance(s["from_rung"], str) and s["from_rung"] in RUNGS else -1
        if step < 0 or step > 1:
            bad("from_rung")
        if s["to_rung"] != RUNGS[step + 1]:
            bad("to_rung")
        if not is_digest(s["policy"]):
            bad("policy")
        if not is_digest(s["replay_report"]):
            bad("replay_report")
        for m in ("would_hold_days", "operator_agreed", "operator_disagreed"):
            if not _is_time(s[m]):
                bad(m)
        if s["to_rung"] == "would-hold":
            # A rule entering would-hold has no would-hold record yet.
            if s["would_hold_report"] is not None:
                bad("would_hold_report")
            for m in ("would_hold_days", "operator_agreed", "operator_disagreed"):
                if s[m] != 0:
                    bad(m)
        elif not is_digest(s["would_hold_report"]):
            bad("would_hold_report")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
    elif schema in (LSTOP, LRES):
        if (s["parent"] is None) != (s["generation"] == 1):
            bad("parent")
        if not _is_in_force(s["in_force"]):
            bad("in_force")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
        if schema == LSTOP:
            if not is_digest(s["stop"]):
                bad("stop")
            if not isinstance(s["set_by"], str) or s["set_by"] not in SET_BY:
                bad("set_by")
            if not _is_id(s["by"]) or (s["set_by"] == "breaker" and s["by"] != s["signer"]):
                bad("by")
            if (not is_digest(s["by_key_fingerprint"])) if s["set_by"] == "owner" else s["by_key_fingerprint"] is not None:
                bad("by_key_fingerprint")
            breaker = s["set_by"] == "breaker"
            if (not _is_id(s["limit"])) if breaker else s["limit"] is not None:
                bad("limit")
            if (not is_digest(s["breach"])) if breaker else s["breach"] is not None:
                bad("breach")
        else:
            if not is_digest(s["owner_resume"]):
                bad("owner_resume")
            if not _is_id(s["issuer"]):
                bad("issuer")
            if not is_digest(s["issuer_key_fingerprint"]):
                bad("issuer_key_fingerprint")
            if not _is_in_force(s["lifts"]) or not s["lifts"]:
                bad("lifts")
    elif schema == DEMO:
        if not _is_id(s["rule_id"]):
            bad("rule_id")
        if not is_digest(s["rule_digest"]):
            bad("rule_digest")
        if s["from_rung"] != "hold":
            bad("from_rung")
        if s["to_rung"] != "would-hold":
            bad("to_rung")
        if s["reason"] != "FALSE_HOLD":
            bad("reason")
        if not is_digest(s["false_hold"]):
            bad("false_hold")
        if not is_digest(s["verdict"]):
            bad("verdict")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
    else:
        if not _is_id(s["incident_id"]):
            bad("incident_id")
        if _action_kind(s["action"]) is None:
            bad("action")
        if not _is_target(s["target"]) or _action_kind(s["action"]) != s["target"]["resource_kind"]:
            bad("target")
        triggers = ("hold", "operator") if schema == ACT else ("recovery", "operator")
        if not isinstance(s["trigger"], str) or s["trigger"] not in triggers:
            bad("trigger")
        operator = s["trigger"] == "operator"
        if (s["capability"] is not None) if operator else not is_digest(s["capability"]):
            bad("capability")
        if (not is_digest(s["operator_command"])) if operator else s["operator_command"] is not None:
            bad("operator_command")
        if schema == REC and ((not (isinstance(s["evidence"], list) and len(s["evidence"]) == 0)) if operator
                              else not _is_digest_set(s["evidence"], 1)):
            bad("evidence")
        if not is_digest(s["effect_id"]):
            bad("effect_id")
        if not _is_id(s["from_state"]):
            bad("from_state")
        if not _is_id(s["to_state"]) or s["to_state"] == s["from_state"]:
            bad("to_state")
        if not _is_time(s["at_ms"]):
            bad("at_ms")


def _is_console_id(v):
    return isinstance(v, str) and CONSOLE_ID.fullmatch(v) is not None


def _is_console_text(v, limit):
    """1 to limit characters, not only spaces, no C0 or C1 control character."""
    return (isinstance(v, str) and 0 < len(v) <= limit and v.replace(" ", "") != ""
            and not any(ord(c) < 0x20 or 0x7F <= ord(c) <= 0x9F for c in v))


def _is_nonce(v):
    return isinstance(v, str) and NONCE.fullmatch(v) is not None


def _check_console_statement(s, bad):
    if s["schema"] in (MISSION, STEER):
        _check_mission_statement(s, bad)
        return
    if s["schema"] == APPR:
        if not _is_console_id(s["card_id"]):
            bad("card_id")
        if not is_digest(s["card_digest"]):
            bad("card_digest")
        if not isinstance(s["kind"], str) or s["kind"] not in ANSWERED_KINDS:
            bad("kind")
        if not is_digest(s["argument_digest"]):
            bad("argument_digest")
        if not isinstance(s["answer"], str) or s["answer"] not in ("approve", "deny"):
            bad("answer")
        p = s["produced"]
        if (not isinstance(p, list) or len(p) > MAX_PRODUCED or not all(is_digest(x) for x in p)
                or not all(i == 0 or p[i - 1] < x for i, x in enumerate(p))):
            bad("produced")
        if not _is_nonce(s["nonce"]):
            bad("nonce")
        for m in ("shown_at_ms", "at_ms", "lapses_at_ms"):
            if not _is_time(s[m]):
                bad(m)
        if s["shown_at_ms"] > s["at_ms"]:
            refuse("the answer is dated before its card was shown")
        if s["at_ms"] >= s["lapses_at_ms"]:
            refuse("the answer is dated at or after the card lapsed")
        return
    if not _is_console_id(s["chain_id"]):
        bad("chain_id")
    if not is_digest(s["catalog_digest"]):
        bad("catalog_digest")
    if not _is_console_text(s["target"], 253):
        bad("target")
    if s["action"] != "execute_bounded":
        bad("action")
    if not is_digest(s["scope_receipt_digest"]):
        bad("scope_receipt_digest")
    if not _is_console_text(s["engagement_id"], 128):
        bad("engagement_id")
    if not _is_nonce(s["nonce"]):
        bad("nonce")
    for m in ("shown_at_ms", "at_ms"):
        if not _is_time(s[m]):
            bad(m)
    if s["shown_at_ms"] > s["at_ms"]:
        refuse("the start is dated before it was shown")


def _approval_card(data):
    """The approval card in these bytes, or None when they are not one (they are then checked as an envelope)."""
    if len(data) > BLU4_LIMIT:
        return None
    try:
        value = parse_strict(decode_utf8(data))
    except Refusal:
        return None
    if not is_object(value) or value.get("schema") != CARD or "statement" in value:
        return None
    return value


def check_approval_card(card):
    """Shape of an unsigned predator.approval-card/v1. Returns its digest: sha256 over canonical JSON."""
    if not _same_members(card, CARD_FIELDS):
        refuse("not a " + CARD + " (unexpected or missing members)")
    if not _is_console_id(card["card_id"]):
        refuse("invalid card card_id")
    if not isinstance(card["kind"], str) or card["kind"] not in CARD_KINDS:
        refuse("invalid card kind")
    for m, limit in (("asked_by", 128), ("action", 512), ("rule", 256)):
        if not _is_console_text(card[m], limit):
            refuse("invalid card " + m)
    if not is_digest(card["argument_digest"]):
        refuse("invalid card argument_digest")
    scope = card["scope"]
    if scope is not None and (not _same_members(scope, ["engagement_id", "receipt_digest"])
                              or not _is_console_text(scope["engagement_id"], 128)
                              or not is_digest(scope["receipt_digest"])):
        refuse("invalid card scope")
    if not _is_time(card["asked_at_ms"]):
        refuse("invalid card asked_at_ms")
    if not _is_time(card["lapses_at_ms"]) or card["lapses_at_ms"] <= card["asked_at_ms"]:
        refuse("invalid card lapses_at_ms")
    if not is_object(card["subject"]):
        refuse("invalid card subject")
    return "sha256:" + sha256hex(canonical_json(card).encode("ascii"))


def check_console_links(r, cards, used):
    """An approval binds to its card when the card is in this run; no nonce or card is answered twice."""
    s = r["statement"]
    if s["nonce"] in used["nonces"]:
        refuse("nonce already used in this run (replay)")
    if s["schema"] in (MISSION, STEER):
        check_mission_links(r, used)
    if s["schema"] == APPR:
        if s["card_id"] in used["cards"]:
            refuse("card already answered in this run")
        c = cards.get(s["card_id"])
        if c is not None:
            card = c["card"]
            if s["card_digest"] != c["digest"]:
                refuse("card_digest is not the digest of the card in this run")
            if s["argument_digest"] != card["argument_digest"]:
                refuse("argument_digest is not the card's")
            if s["kind"] != card["kind"]:
                refuse("kind is not the card's")
            if s["lapses_at_ms"] != card["lapses_at_ms"]:
                refuse("lapses_at_ms is not the card's")
            if s["shown_at_ms"] < card["asked_at_ms"]:
                refuse("the answer says the card was shown before it was asked")
        used["cards"].add(s["card_id"])
    used["nonces"].add(s["nonce"])


# ---------- R4D missions (Lane 164) ----------
# docs/research/r4d-mission-v1.md. The brief is rebuilt here from the mission's own members, exactly as the
# signer builds it, so what the operator read is what was signed.

def _mission_text(v, limit):
    """Contract v1 text a person reads: printable ASCII, no double quote, no backslash, not only spaces."""
    return (isinstance(v, str) and 0 < len(v) <= limit and v.replace(" ", "") != ""
            and all(0x20 <= ord(c) <= 0x7E for c in v) and '"' not in v and "\\" not in v)


def _mission_safe(v):
    return isinstance(v, str) and MISSION_SAFE.fullmatch(v) is not None


def _cents(v):
    """Exact USD text as integer cents, or None."""
    if not isinstance(v, str) or MISSION_USD.fullmatch(v) is None:
        return None
    whole, frac = v.split(".")
    return int(whole) * 100 + int(frac)


def _sorted_distinct(v, test, limit):
    return (isinstance(v, list) and len(v) <= limit and all(test(x) for x in v)
            and all(i == 0 or v[i - 1] < x for i, x in enumerate(v)))


def _some(items):
    more = len(items) - 6
    return ", ".join(items[:6]) + (" and " + str(more) + " more" if more > 0 else "")


def mission_brief(s):
    where, what, limits = s["where"], s["what"], s["limits"]
    mode, ids = what["mode"], what["chain_ids"]
    if mode == "full":
        chains = ("every preregistered range chain that is not held out" if where["kind"] == "target"
                  else "every chain in the library")
    elif mode == "category":
        chains = "every chain in " + ("category " if len(ids) == 1 else "categories ") + _some(ids)
    else:
        chains = (str(len(ids)) + " " + mode + (" chain" if len(ids) == 1 else " chains") + " (" + _some(ids)
                  + ")")
    groups = []
    for role in MISSION_ROLES:
        ds = s["who"]["roles"][role]
        for g in groups:
            if g[0] == ds:
                g[1].append(role)
                break
        else:
            groups.append((ds, [role]))

    def chain(ds):
        return ds[0] if len(ds) == 1 else ds[0] + " falling back to " + " then ".join(ds[1:])

    if len(groups) == 1:
        drivers = "driver " + chain(groups[0][0]) + " for all seven roles"
    else:
        drivers = "drivers " + ", ".join(chain(ds) + " for " + " and ".join(rs) for ds, rs in groups)
    if where["kind"] == "repo":
        place = ("analyzes a local clone of " + where["repo"] + " at commit " + where["commit"] + ", "
                 + ("the whole tree" if not where["paths"] else "paths " + _some(where["paths"])))
        leaves = ("code may leave this machine for its off-machine drivers" if s["data_leaves_machine"]
                  else "no code leaves this machine")
    else:
        place = "runs against owned guest " + where["target"]
        leaves = ("run data may leave this machine for its off-machine drivers" if s["data_leaves_machine"]
                  else "no run data leaves this machine")
    goal = " toward the goal: " + what["goal"] if what["goal"] else ""
    stops = {"step": "it stops after every step for you to steer",
             "to_finding": "it runs until its first hypothesis, or until only the wrap-up reserve is left",
             "to_budget": "it runs until only the wrap-up reserve is left"}[limits["speed"]]
    caps = ("capped at $" + limits["usd_per_role"] + " per role and $" + limits["usd_total"] + " in all with $"
            + limits["wrap_up_reserve_usd"] + " kept to wrap up, fan-out " + str(limits["fanout_width"])
            + ", depth " + str(limits["max_depth"]))
    return ("Mission " + s["mission_id"] + " " + place + ", with " + chains + goal + "; " + drivers + "; " + caps
            + "; " + stops + "; " + leaves + ".")


def _check_mission_statement(s, bad):
    if s["schema"] == STEER:
        if not _mission_safe(s["mission_id"]):
            bad("mission_id")
        if not is_digest(s["mission_digest"]):
            bad("mission_digest")
        if not _mission_safe(s["node_id"]):
            bad("node_id")
        if not isinstance(s["action"], str) or s["action"] not in STEER_ACTIONS:
            bad("action")
        w = s["with"]
        if (not _same_members(w, ["chain_id", "driver_id"])
                or (w["chain_id"] is not None and not _is_console_id(w["chain_id"]))
                or (w["driver_id"] is not None and not _mission_safe(w["driver_id"]))
                or (s["action"] == "branch") != (w["chain_id"] is not None)
                or (w["driver_id"] is not None and s["action"] not in ("advance", "branch"))):
            bad("with")
        if s["speed"] is not None and (not isinstance(s["speed"], str) or s["speed"] not in MISSION_SPEEDS):
            bad("speed")
        if "limits" in s:
            lim = s["limits"]
            if (not is_object(lim) or len(lim) == 0 or not all(m in STEER_LIMITS for m in lim)
                    or any(m in lim and (_cents(lim[m]) is None or _cents(lim[m]) == 0)
                           for m in ("usd_total", "usd_per_role"))
                    or ("fanout_width" in lim and (type(lim["fanout_width"]) is not int
                                                   or not 1 <= lim["fanout_width"] <= 32))):
                bad("limits")
        if not _is_nonce(s["nonce"]):
            bad("nonce")
        if not _is_time(s["at_ms"]):
            bad("at_ms")
        return
    if not _mission_safe(s["mission_id"]):
        bad("mission_id")
    where = s["where"]
    if not is_object(where) or where.get("kind") not in ("repo", "target"):
        bad("where")
    if where["kind"] == "repo":
        if (not _same_members(where, ["kind", "repo", "commit", "paths"])
                or not isinstance(where["repo"], str) or MISSION_REPO.fullmatch(where["repo"]) is None
                or not isinstance(where["commit"], str) or MISSION_SHA.fullmatch(where["commit"]) is None
                or not _sorted_distinct(where["paths"], lambda p: isinstance(p, str)
                                        and MISSION_PATH.fullmatch(p) is not None and ".." not in p.split("/"), 64)):
            bad("where")
    elif not _same_members(where, ["kind", "target"]) or not _mission_safe(where["target"]):
        bad("where")
    what = s["what"]
    if (not _same_members(what, ["mode", "chain_ids", "goal"]) or not isinstance(what["mode"], str)
            or what["mode"] not in MISSION_MODES or not _sorted_distinct(what["chain_ids"], _is_console_id, 512)
            or (what["mode"] == "full") != (len(what["chain_ids"]) == 0)
            or (what["goal"] is not None and not _mission_text(what["goal"], 200))):
        bad("what")
    who = s["who"]
    if not _same_members(who, ["roles"]) or not _same_members(who["roles"], MISSION_ROLES):
        bad("who")
    for role in MISSION_ROLES:
        ds = who["roles"][role]
        if (not isinstance(ds, list) or not 1 <= len(ds) <= 5 or not all(_mission_safe(d) for d in ds)
                or len(set(ds)) != len(ds)):
            bad("who")
    limits = s["limits"]
    if not _same_members(limits, MISSION_LIMITS + (["hold_lapse_seconds"] if is_object(limits)
                                                   and "hold_lapse_seconds" in limits else [])):
        bad("limits")
    if "hold_lapse_seconds" in limits and (type(limits["hold_lapse_seconds"]) is not int
                                           or not HOLD_LAPSE_MIN <= limits["hold_lapse_seconds"] <= HOLD_LAPSE_MAX):
        bad("limits")
    per_role, total, reserve = (_cents(limits[m]) for m in ("usd_per_role", "usd_total", "wrap_up_reserve_usd"))
    if (per_role is None or total is None or reserve is None or per_role == 0 or total == 0
            or total < 7 * per_role + reserve
            or type(limits["fanout_width"]) is not int or not 1 <= limits["fanout_width"] <= 32
            or type(limits["max_depth"]) is not int or not 1 <= limits["max_depth"] <= 32
            or not isinstance(limits["speed"], str) or limits["speed"] not in MISSION_SPEEDS):
        bad("limits")
    if not isinstance(s["data_leaves_machine"], bool):
        bad("data_leaves_machine")
    if not is_digest(s["scope_receipt_digest"]):
        bad("scope_receipt_digest")
    if not _mission_text(s["brief"], 2048):
        bad("brief")
    if not _is_nonce(s["nonce"]):
        bad("nonce")
    if not _is_time(s["at_ms"]):
        bad("at_ms")
    if s["brief"] != mission_brief(s):
        refuse("the brief is not the sentence this mission makes")


def _mission_unsigned(data):
    """A driver or coverage record in these bytes, or None (they are then checked as an envelope)."""
    if len(data) > BLU4_LIMIT:
        return None
    try:
        value = parse_strict(decode_utf8(data))
    except Refusal:
        return None
    if not is_object(value) or value.get("schema") not in (DRIVER, MCOV) or "statement" in value:
        return None
    return value


def check_driver(d):
    """Shape of an unsigned predator.driver/v1. Returns its digest."""
    if not _same_members(d, DRIVER_FIELDS):
        refuse("not a " + DRIVER + " (unexpected or missing members)")
    if not _mission_safe(d["driver_id"]):
        refuse("invalid driver driver_id")
    if not isinstance(d["kind"], str) or d["kind"] not in DRIVER_KINDS:
        refuse("invalid driver kind")
    m = d["model_id"]
    if (not isinstance(m, str) or DRIVER_MODEL.fullmatch(m) is None or m.split("/")[0] == "openrouter"
            or m.split("/", 1)[1].lower() in DRIVER_ALIASES):
        refuse("invalid driver model_id (one exact provider/model id, not a router or alias)")
    if not _mission_safe(d["endpoint_class"]):
        refuse("invalid driver endpoint_class")
    off = d["sends_data_off_machine"]
    if (not isinstance(off, bool) or (d["kind"] == "api" and not off) or (d["kind"] == "offline" and off)):
        refuse("invalid driver sends_data_off_machine")
    ref = d["secret_ref"]
    if ref is not None and (not isinstance(ref, str) or SECRET_REF.fullmatch(ref) is None
                            or d["kind"] == "offline"):
        refuse("invalid driver secret_ref")
    if ref is not None and SECRET_LIKE.search(ref.split(":", 1)[1]) is not None:
        refuse("driver secret_ref looks like a key itself")
    return "sha256:" + sha256hex(canonical_json(d).encode("ascii"))


def check_mission_coverage(c, missions):
    """Shape of an unsigned predator.mission-coverage/v1, and its tie to a mission given earlier in the run."""
    if not _same_members(c, MCOV_FIELDS):
        refuse("not a " + MCOV + " (unexpected or missing members)")
    if not _mission_safe(c["mission_id"]) or not is_digest(c["mission_digest"]):
        refuse("invalid coverage mission")
    rows = c["chains"]
    if not isinstance(rows, list) or not rows:
        refuse("invalid coverage chains")
    counts = {}
    for i, row in enumerate(rows):
        if (not _same_members(row, ["chain_id", "state", "reason", "records"]) or not _is_console_id(row["chain_id"])
                or not isinstance(row["state"], str) or row["state"] not in MCOV_STATES
                or not _sorted_distinct(row["records"], is_digest, 64)
                or (i > 0 and not rows[i - 1]["chain_id"] < row["chain_id"])):
            refuse("invalid coverage row")
        if (row["state"] == "not_applicable") != (row["reason"] is not None) or (
                row["reason"] is not None and not _mission_text(row["reason"], 256)):
            refuse("invalid coverage reason (only not_applicable carries one)")
        if row["state"] == "verified" and not row["records"]:
            refuse("coverage says verified with no record: verified needs the native check's receipt")
        if row["state"] == "not_tried" and row["records"]:
            refuse("coverage says not_tried but cites records")
        counts[row["state"]] = counts.get(row["state"], 0) + 1
    m = missions.get(c["mission_digest"])
    note = " | mission not given"
    if m is not None:
        if m["mission_id"] != c["mission_id"]:
            refuse("coverage mission_id is not its mission's")
        if m["what"]["mode"] in ("picked", "suggested") and [r["chain_id"] for r in rows] != m["what"]["chain_ids"]:
            refuse("coverage rows are not its mission's chains")
        note = ""
    summary = ", ".join(str(counts[k]) + " " + k for k in MCOV_STATES if k in counts)
    return summary + note


def check_mission_links(r, used):
    """A mission's drivers, and a steer's mission, when they are given earlier in the run."""
    s = r["statement"]
    if s["schema"] == MISSION:
        named = sorted({d for ds in s["who"]["roles"].values() for d in ds})
        given = used["drivers"]
        for d in named:
            if d in given and given[d]["sends_data_off_machine"] and not s["data_leaves_machine"]:
                refuse("driver " + d + " sends data off the machine and the mission says none leaves")
        used["missions"][r["digest"]] = s
        return
    m = used["missions"].get(s["mission_digest"])
    if m is None:
        return
    if m["mission_id"] != s["mission_id"]:
        refuse("steer mission_id is not its mission's")
    w = s["with"]
    if (w["chain_id"] is not None and m["what"]["mode"] in ("picked", "suggested")
            and w["chain_id"] not in m["what"]["chain_ids"]):
        refuse("steer opens a chain outside its mission")
    if w["driver_id"] is not None and not any(w["driver_id"] in ds for ds in m["who"]["roles"].values()):
        refuse("steer names a driver its mission does not")
    for name, value in sorted(s.get("limits", {}).items()):
        signed = m["limits"][name]
        if (_cents(value) > _cents(signed)) if name != "fanout_width" else value > signed:
            refuse("steer raises " + name + " above what its mission signed")


def mission_note(r, used):
    s = r["statement"]
    if s["schema"] == MISSION:
        w = s["where"]
        place = w["repo"] + "@" + w["commit"][:12] if w["kind"] == "repo" else "guest " + w["target"]
        named = sorted({d for ds in s["who"]["roles"].values() for d in ds})
        missing = [d for d in named if d not in used["drivers"]]
        hold = s["limits"].get("hold_lapse_seconds")
        return (" | mission " + s["mission_id"] + " " + place + " " + s["what"]["mode"]
                + (" | holds wait " + str(hold) + "s" if hold is not None else "")
                + (" | drivers not given: " + ", ".join(missing) if missing else " | drivers given"))
    lim = s.get("limits", {})
    return (" | steer " + s["action"] + " " + s["node_id"] + " of " + s["mission_id"]
            + (" | limits " + ", ".join(m + " " + str(lim[m]) for m in STEER_LIMITS if m in lim) if lim else "")
            + ("" if s["mission_digest"] in used["missions"] else " | mission not given"))


def console_note(r, cards, used=None):
    s = r["statement"]
    if s["schema"] in (MISSION, STEER):
        return mission_note(r, used)
    if s["schema"] == APPR:
        return (" | " + s["answer"] + " card " + s["card_id"]
                + ("" if s["card_id"] in cards else " | card not given"))
    return " | start " + s["chain_id"] + " on " + s["target"]


def _verify_ml_dsa(der, message, context, signature):
    try:
        from cryptography.exceptions import InvalidSignature
        from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PublicKey
        from cryptography.hazmat.primitives.serialization import load_der_public_key
    except ImportError:
        MLDSA65PublicKey = None
    if MLDSA65PublicKey is not None:
        key = load_der_public_key(der)
        if not isinstance(key, MLDSA65PublicKey):
            refuse("ML-DSA-65 verification is not available in this runtime")
        try:
            key.verify(signature, message, context)
            return True
        except InvalidSignature:
            return False
    try:
        from dilithium_py.ml_dsa import ML_DSA_65
    except ImportError:
        refuse("ML-DSA-65 verification is not available in this runtime")
    return bool(ML_DSA_65.verify(der[22:], message, signature, ctx=context))


def verify_blu4_bytes(data, trust):
    """Verify one envelope on its own: bytes, shape, signer role, key, signatures."""
    if len(data) > BLU4_LIMIT:
        refuse("object exceeds 32768 bytes")
    envelope = parse_strict(decode_utf8(data))
    if (not _same_members(envelope, ["signatures", "statement"]) or not is_object(envelope["signatures"])
            or not is_object(envelope["statement"])):
        refuse("not a BLU4 envelope (expected exactly signatures and statement)")
    s = envelope["statement"]
    if not isinstance(s.get("schema"), str) or s["schema"] not in BLU4_FIELDS:
        refuse("unsupported BLU4 schema")
    fields = BLU4_FIELDS[s["schema"]] + [m for m in BLU4_OPTIONAL.get(s["schema"], []) if m in s]
    if not _same_members(s, fields):
        refuse("unexpected or missing statement members")
    _check_blu4_statement(s)
    if data != canonical_json(envelope).encode("ascii"):
        refuse("noncanonical JSON")
    hybrid = s["schema"] in BLU4_HYBRID
    algs = [ED, ML] if hybrid else [ED]
    if not _same_members(envelope["signatures"], algs):
        refuse("signatures must be exactly Ed25519 and ML-DSA-65" if hybrid else "signatures must be exactly Ed25519")
    signer_id = s["issuer"] if hybrid else s["signer"]
    key = trust["by_id"].get(signer_id)
    if key is None:
        refuse("unknown signer " + quote(signer_id))
    if key["role"] != BLU4_ROLE[s["schema"]]:
        refuse("signer role " + key["role"] + " may not sign " + s["schema"])
    claimed = s["issuer_key_fingerprint"] if hybrid else s["signer_key_fingerprint"]
    if claimed != key["fingerprint"]:
        refuse("signer key fingerprint does not match the trusted key")
    if s["schema"] == OBS and s["plane"] != key["plane"]:
        refuse("observation plane does not match the enrolled plane")
    message = (s["schema"] + "\x00").encode("ascii") + canonical_json(s).encode("ascii")
    ed_sig = _decode_b64url(envelope["signatures"][ED], 64, "Ed25519 signature")
    if not ed25519.verify(key["ders"][0][12:], message, ed_sig):
        refuse("Ed25519 signature does not verify")
    if hybrid:
        ml_sig = _decode_b64url(envelope["signatures"][ML], 3309, "ML-DSA-65 signature")
        if not _verify_ml_dsa(key["ders"][1], message, s["schema"].encode("ascii"), ml_sig):
            refuse("ML-DSA-65 signature does not verify")
    return {"statement": s, "schema": s["schema"], "role": key["role"], "signer": signer_id,
            "profile": "ed25519+ml-dsa-65" if hybrid else "ed25519",
            "digest": "sha256:" + sha256hex(data)}


def _capability_at(cap, at, label):
    if at < cap["not_before_ms"]:
        refuse("capability is not yet valid at the " + label + " time")
    if at >= cap["expires_at_ms"]:
        refuse("capability expired before the " + label + " time")


def check_blu4_links(r, seen):
    """Check one verified object against the objects already accepted in this run."""
    s = r["statement"]
    schema = s["schema"]
    if r["digest"] in seen:
        refuse("object appears twice in this run")
    if schema in CONSOLE:
        return
    if schema == GANS:
        _check_group_answer_links(s, seen)
        return
    if s["parent"] is None:
        if (schema in (HOLD, WOULD, REC, ANS, DEMO, LRES) or (schema == ACT and s["trigger"] != "operator")
                or (schema == PROMO and s["from_rung"] != "observe")):
            refuse("a root is not allowed for " + schema)
    else:
        parent = seen.get(s["parent"])
        if parent is None:
            refuse("parent is not an earlier object in this run")
        p = parent["statement"]
        if p["schema"] not in BLU4_PARENTS[schema]:
            refuse("parent kind " + p["schema"] + " is not allowed for " + schema)
        if s["generation"] <= p["generation"]:
            refuse("generation does not rise above the parent")
        if schema in (OBS, CAP, POLICY, LSTOP, LRES) and parent["signer"] != r["signer"]:
            refuse("parent has a different signer")
        if schema == POLICY and p["audience"] != s["audience"]:
            refuse("parent has a different audience")
        if schema in (ACT, REC):
            if parent["signer"] != r["signer"]:
                refuse("parent has a different signer")
            if p["incident_id"] != s["incident_id"]:
                refuse("parent has a different incident_id")
        if schema == ANS:
            if (p["incident_id"] != s["incident_id"] or p["host_id"] != s["host_id"]
                    or p["rule_id"] != s["rule_id"]):
                refuse("answer names another incident, host or rule than its decision")
            if s["at_ms"] < p["at_ms"]:
                refuse("answer is dated before its decision")
    if schema in (HOLD, WOULD):
        if s["parent"] not in s["evidence"]:
            refuse("evidence must include the parent")
        for d in s["evidence"]:
            e = seen.get(d)
            if e is None or e["schema"] != OBS:
                refuse("evidence names an object that is not an earlier observation")
            if e["statement"]["host_id"] != s["host_id"] or e["statement"]["rule_id"] != s["rule_id"]:
                refuse("evidence observation is for another host or rule")
            if e["statement"]["at_ms"] > s["at_ms"]:
                refuse("evidence observation is dated after the hold")
    if schema == ACT and s["trigger"] == "hold":
        hold = seen[s["parent"]]
        if hold["schema"] != HOLD:
            refuse("a hold-triggered action needs a hold as its parent")
        capability = seen.get(s["capability"])
        if capability is None or capability["schema"] != CAP:
            refuse("capability is not an earlier capability in this run")
        c = capability["statement"]
        if c["audience"] != r["signer"]:
            refuse("capability is for another receiver")
        _capability_at(c, s["at_ms"], "action")
        t = s["target"]
        in_scope = any(e["action"] == s["action"] and e["host_id"] == t["host_id"]
                       and e["resource_kind"] == t["resource_kind"] and e["resource_id"] == t["resource_id"]
                       and e["resource_generation"] == t["resource_generation"] for e in c["scope"])
        if not in_scope:
            refuse("action and target are outside the capability scope")
        if t["host_id"] != hold["statement"]["host_id"]:
            refuse("target host differs from the hold")
        planes = len({seen[d]["statement"]["plane"] for d in hold["statement"]["evidence"]})
        if planes < c["minimum_independent_planes"]:
            refuse("independent plane count is " + str(planes) + "; the capability requires "
                   + str(c["minimum_independent_planes"]))
    if schema in (PROMO, DEMO):
        _check_ladder_links(r, seen)
    if schema in (LSTOP, LRES) and s["parent"] is not None and s["at_ms"] < seen[s["parent"]]["statement"]["at_ms"]:
        refuse("parent is dated after this record")
    if schema == LRES:
        if s["parent"] not in s["lifts"]:
            refuse("a resume must lift the stop it follows")
        for d in s["lifts"]:
            stop = seen.get(d)
            if stop is None or stop["schema"] != LSTOP or stop["signer"] != r["signer"]:
                refuse("lifts a record that is not an earlier stop by this receiver")
    if schema == REC:
        p = seen[s["parent"]]["statement"]
        if s["action"] != p["action"] or canonical_json(s["target"]) != canonical_json(p["target"]):
            refuse("recovery action or target differs from its parent")
        if s["from_state"] != p["to_state"] or s["to_state"] != p["from_state"]:
            refuse("recovery states are not the parent states swapped")
        if s["trigger"] == "recovery":
            if s["capability"] != p["capability"]:
                refuse("recovery capability differs from its parent")
            capability = seen.get(s["capability"])
            if capability is None:
                refuse("capability is not an earlier capability in this run")
            _capability_at(capability["statement"], s["at_ms"], "recovery")


def answer_group_key(rule_id, rule_digest, observations):
    """The group a decision is shown in: its rule, rule version and the facts its cited observations carry."""
    facts = sorted(({"plane": o["plane"], "state": o["state"], "facts_digest": o["facts_digest"]}
                    for o in observations), key=lambda f: (f["plane"], f["state"], f["facts_digest"]))
    group = {"schema": ANSWER_GROUP, "rule_id": rule_id, "rule_digest": rule_digest, "facts": facts}
    return "sha256:" + sha256hex(canonical_json(group).encode("ascii"))


def _check_group_answer_links(s, seen):
    """Every decision a group answer names is an earlier hold or would-hold in its group. The group is
    recomputed from each decision, so an answer naming a decision it was not shown is refused."""
    for d in s["decisions"]:
        decision = seen.get(d)
        if decision is None or decision["schema"] not in (HOLD, WOULD):
            refuse("group answer names a decision that is not an earlier hold or would-hold in this run")
        p = decision["statement"]
        if p["rule_id"] != s["rule_id"]:
            refuse("group answer names a decision for another rule")
        if s["generation"] <= p["generation"]:
            refuse("generation does not rise above a decision it answers")
        if s["at_ms"] < p["at_ms"]:
            refuse("group answer is dated before a decision it answers")
        cited = [seen[e]["statement"] for e in p["evidence"]]
        if answer_group_key(s["rule_id"], s["rule_digest"], cited) != s["group"]:
            refuse("group answer names a decision it was not shown (its rule or cited facts differ from the group)")


def _check_ladder_links(r, seen):
    """Promotion ladder: one rule moves observe -> would-hold -> hold only on owner-signed evidence,
    and falls back to would-hold on a receiver-signed demotion that names the false hold."""
    s = r["statement"]
    receiver = s["audience"] if s["schema"] == PROMO else r["signer"]
    since = None
    if s["parent"] is not None:
        parent = seen[s["parent"]]
        p = parent["statement"]
        if p["rule_id"] != s["rule_id"] or p["rule_digest"] != s["rule_digest"]:
            refuse("parent is for another rule")
        if (p["audience"] if p["schema"] == PROMO else parent["signer"]) != receiver:
            refuse("parent is for another receiver")
        if p["to_rung"] != s["from_rung"]:
            refuse("from_rung is not the rung the parent left the rule on")
        if p["at_ms"] > s["at_ms"]:
            refuse("parent is dated after this record")
        since = p["at_ms"]
    if s["schema"] == PROMO:
        policy = seen.get(s["policy"])
        if policy is None or policy["schema"] != POLICY:
            refuse("policy is not an earlier promotion policy in this run")
        t = policy["statement"]
        if policy["signer"] != r["signer"] or t["audience"] != s["audience"]:
            refuse("policy is for another owner or receiver")
        if t["written_at_ms"] >= s["at_ms"]:
            refuse("promotion policy was not written before the promotion")
        if s["to_rung"] == "hold":
            decided = s["operator_agreed"] + s["operator_disagreed"]
            if s["would_hold_days"] > (s["at_ms"] - since) // DAY_MS:
                refuse("would_hold_days exceeds the time since the rule entered would-hold")
            if s["would_hold_days"] < t["min_would_hold_days"]:
                refuse("would_hold_days is below the policy threshold")
            if decided < t["min_operator_decided"]:
                refuse("operator decisions are below the policy threshold")
            if s["operator_agreed"] * PPM < t["min_agreement_ppm"] * decided:
                refuse("operator agreement share is below the policy threshold")
    else:
        p = seen[s["parent"]]["statement"]
        if p["schema"] != PROMO or p["to_rung"] != "hold":
            refuse("a demotion needs a promotion to hold as its parent")
        hold = seen.get(s["false_hold"])
        if hold is None or hold["schema"] != HOLD:
            refuse("false_hold is not an earlier hold in this run")
        if hold["signer"] != r["signer"] or hold["statement"]["rule_id"] != s["rule_id"]:
            refuse("false_hold is for another receiver or rule")
        if hold["statement"]["at_ms"] < p["at_ms"] or hold["statement"]["at_ms"] > s["at_ms"]:
            refuse("false_hold was not made while the rule was at hold")


def _blu4_run(opts, cwd):
    """Verify the files oldest first. Returns (ok, out, order, seen)."""
    trust = load_blu4_trust(opts["trust"], cwd)
    n = len(trust["by_id"])
    out = ["Trusted BLU4 file " + opts["trust"] + " (" + str(n) + (" key)" if n == 1 else " keys)")]
    seen = {}
    order = []
    cards = {}
    used = {"nonces": set(), "cards": set(), "drivers": {}, "missions": {}}
    for name in opts["positional"]:
        try:
            try:
                with open(os.path.join(cwd, name), "rb") as fh:
                    data = fh.read()
            except OSError:
                refuse("cannot read file")
            card = _approval_card(data)
            if card is not None:
                digest = check_approval_card(card)
                if card["card_id"] in cards:
                    refuse("card appears twice in this run")
                cards[card["card_id"]] = {"card": card, "digest": digest}
                out.append(name + " CARD | " + CARD + " | " + card["kind"] + " " + card["card_id"] + " | " + digest)
                continue
            extra = _mission_unsigned(data)
            if extra is not None and extra["schema"] == DRIVER:
                digest = check_driver(extra)
                if extra["driver_id"] in used["drivers"]:
                    refuse("driver appears twice in this run")
                used["drivers"][extra["driver_id"]] = extra
                out.append(name + " DRIVER | " + DRIVER + " | " + extra["kind"] + " " + extra["driver_id"] + " "
                           + extra["model_id"] + (" | sends data off the machine" if extra["sends_data_off_machine"]
                                                  else "") + " | " + digest)
                continue
            if extra is not None:
                summary = check_mission_coverage(extra, used["missions"])
                out.append(name + " COVERAGE | " + MCOV + " | " + extra["mission_id"] + " | " + summary + " | sha256:"
                           + sha256hex(canonical_json(extra).encode("ascii")))
                continue
            r = verify_blu4_bytes(data, trust)
            check_blu4_links(r, seen)
            if r["schema"] in CONSOLE:
                check_console_links(r, cards, used)
            r["name"] = name
            seen[r["digest"]] = r
            order.append(r)
            note = (" | sensor stopped cleanly" if r["schema"] == OBS
                    and r["statement"]["rule_id"] == SENSOR_STOP_RULE
                    else console_note(r, cards, used) if r["schema"] in CONSOLE else "")
            out.append(name + " PASS | " + r["schema"] + " | " + r["profile"] + " | " + r["role"] + " "
                       + r["signer"] + " | " + r["digest"] + note)
        except Refusal as error:
            out.append(name + " FAIL | " + str(error))
            out.append("Verdict FAIL")
            return False, out, order, seen
    return True, out, order, seen


def cmd_blu4(opts, cwd):
    ok, out, order, _seen = _blu4_run(opts, cwd)
    if not ok:
        return 1, out
    parents = {r["statement"].get("parent") for r in order}
    out.append("Heads " + " ".join(r["digest"] for r in order if r["digest"] not in parents))
    out.append(BLU4_PASS)
    return 0, out


# ---------- BLU4 why view ----------
# docs/research/blu4-why-v1.md. Rebuilt from verified objects only: no receiver state,
# no clock, no network. Mirrors the Node shell line for line.

WHY_PASS = ("Verdict PASS (why view rebuilt from verified objects only; it explains the records, "
            "not whether the traffic was an attack)")
_ISO_LIMIT_MS = 253402300799999  # 9999-12-31T23:59:59.999Z


def why_time(ms):
    if ms > _ISO_LIMIT_MS:
        return str(ms) + " ms"
    import datetime
    t = datetime.datetime.fromtimestamp(ms // 1000, datetime.timezone.utc)
    return t.strftime("%Y-%m-%dT%H:%M:%S") + "." + str(ms % 1000).zfill(3) + "Z"


def why_offset(ms, decided):
    d = ms - decided
    if d == 0:
        return "at the decision"
    a = -d if d < 0 else d
    return str(a // 1000) + "." + str(a % 1000).zfill(3) + " s " + ("before" if d < 0 else "after")


def _obs_line(r, decided, note):
    s = r["statement"]
    line = ("    " + s["plane"] + " | " + r["signer"] + " | " + s["state"] + " | " + why_time(s["at_ms"]) + " | "
            + why_offset(s["at_ms"], decided) + " | " + r["digest"])
    return line + (" | " + note if note else "")


def _answer_rank(a):
    return (a["statement"]["generation"], a["statement"]["at_ms"], a["digest"])


def _standing_answers(answers):
    """The latest answer per operator: highest generation, then latest at_ms, then highest digest."""
    standing = {}
    for a in answers:
        prev = standing.get(a["signer"])
        if prev is None or _answer_rank(a) > _answer_rank(prev):
            standing[a["signer"]] = a
    return [standing[k] for k in sorted(standing)]


def answer_verdict(answers):
    values = {a["statement"]["answer"] for a in _standing_answers(answers)}
    if not values:
        return "none"
    return values.pop() if len(values) == 1 else "split"


def why_lines(order):
    """Explain every hold and would-hold in a verified run. Returns (lines, totals)."""
    out = []
    decisions = [r for r in order if r["schema"] in (HOLD, WOULD)]
    totals = {"decisions": len(decisions), "answered": 0, "agree": 0, "disagree": 0, "split": 0}
    for number, d in enumerate(decisions, 1):
        s = d["statement"]
        decided = s["at_ms"]
        kind = "hold" if d["schema"] == HOLD else "would-hold"
        verb = "held" if d["schema"] == HOLD else "would have held"
        out.append("")
        out.append("Decision " + str(number) + " of " + str(len(decisions)) + " | " + kind + " | " + d["digest"])
        out.append("  Receiver " + d["signer"] + " " + verb + " host " + s["host_id"] + " for rule " + s["rule_id"]
                   + " (incident " + s["incident_id"] + ") at " + why_time(decided) + ".")
        evidence = [r for r in order if r["digest"] in s["evidence"]]
        planes = sorted({r["statement"]["plane"] for r in evidence})
        out.append("  Evidence: " + str(len(evidence)) + (" observation" if len(evidence) == 1 else " observations")
                   + " from " + str(len(planes)) + (" plane (" if len(planes) == 1 else " planes (")
                   + ", ".join(planes) + ")")
        for r in evidence:
            out.append(_obs_line(r, decided, "trigger" if r["digest"] == s["parent"] else ""))
        cited_signers = {r["signer"] for r in evidence}
        same = [r for r in order if r["schema"] == OBS and r["statement"]["host_id"] == s["host_id"]
                and r["statement"]["rule_id"] == s["rule_id"]]
        latest = {}
        for r in same:
            if (r["digest"] not in s["evidence"] and r["signer"] not in cited_signers
                    and r["statement"]["at_ms"] <= decided):
                prev = latest.get(r["signer"])
                if prev is None or r["statement"]["generation"] > prev["statement"]["generation"]:
                    latest[r["signer"]] = r
        uncited = [r for r in order if any(r is v for v in latest.values())]
        out.append("  Not cited, same host and rule, up to the decision: " + (str(len(uncited)) if uncited else "none"))
        for r in uncited:
            out.append(_obs_line(r, decided, ""))
        withdrawn = []
        for e in evidence:
            es = e["statement"]
            if es["state"] != "firing":
                continue
            later = [r for r in same if r["signer"] == e["signer"] and r["statement"]["state"] in ("quiet", "healthy")
                     and r["statement"]["generation"] > es["generation"] and r["statement"]["at_ms"] >= es["at_ms"]]
            if later:
                first = min(later, key=lambda r: r["statement"]["generation"])
                if not any(first is w for w in withdrawn):
                    withdrawn.append(first)
        withdrawn = [r for r in order if any(r is w for w in withdrawn)]
        out.append("  Withdrawn later by the same sensor: " + (str(len(withdrawn)) if withdrawn else "none"))
        for r in withdrawn:
            when = "before the decision" if r["statement"]["at_ms"] < decided else "after the decision"
            out.append(_obs_line(r, decided, "withdrew " + when))
        if d["schema"] == HOLD:
            effects = []
            frontier = {d["digest"]}
            for r in order:
                if r["schema"] in (ACT, REC) and r["statement"]["parent"] in frontier:
                    effects.append(r)
                    frontier.add(r["digest"])
            out.append("  Effects: " + (str(len(effects)) if effects else "none"))
            for r in effects:
                es = r["statement"]
                out.append("    " + ("action" if r["schema"] == ACT else "recovery") + " | " + es["action"] + " | "
                           + es["from_state"] + " -> " + es["to_state"] + " | " + why_time(es["at_ms"]) + " | "
                           + why_offset(es["at_ms"], decided) + " | " + r["digest"])
        answers = [r for r in order if (r["schema"] == ANS and r["statement"]["parent"] == d["digest"])
                   or (r["schema"] == GANS and d["digest"] in r["statement"]["decisions"])]
        out.append("  Operator answers: " + (str(len(answers)) if answers else "none"))
        standing = _standing_answers(answers)
        for r in answers:
            a = r["statement"]
            out.append("    " + a["answer"] + " | " + r["signer"] + " | " + why_time(a["at_ms"]) + " | "
                       + why_offset(a["at_ms"], decided) + " | " + r["digest"]
                       + (" | standing" if any(r is x for x in standing) else " | superseded")
                       + (" | group of " + str(len(a["decisions"])) if r["schema"] == GANS else ""))
        verdict = answer_verdict(answers)
        out.append("  Operator verdict: " + verdict)
        if verdict != "none":
            totals["answered"] += 1
            totals[verdict] += 1
    return out, totals


def cmd_blu4_why(opts, cwd):
    ok, out, order, _seen = _blu4_run(opts, cwd)
    if not ok:
        return 1, out
    lines, t = why_lines(order)
    out += lines
    out.append("")
    out.append("Decisions " + str(t["decisions"]) + " | with an operator answer " + str(t["answered"])
               + " | agree " + str(t["agree"]) + " | disagree " + str(t["disagree"]) + " | split " + str(t["split"]))
    out.append(WHY_PASS)
    return 0, out


# ---------- BLU4 incident bundle ----------
# docs/research/blu4-incident-bundle-v1.md. One file per response episode: every record of it and a
# receiver-signed seal listing their digests. The timeline is rebuilt from the verified records only:
# no receiver state, no clock, no network. Mirrors the Node shell and the browser page line for line.

INCIDENT_BUNDLE = "blu4.incident-bundle/v1"
INCIDENT_SEAL = "blu4.incident-seal/v1"
INCIDENT_BUNDLE_V2 = "blu4.incident-bundle/v2"
INCIDENT_SEAL_V2 = "blu4.incident-seal/v2"
BUDGET_BREACH = "blu4.response-budget-breach/v1"
INCIDENT_SEAL_FIELDS = ["schema", "signer", "signer_key_fingerprint", "bundle_id", "host_id", "opened_ms",
                        "closed_ms", "items", "at_ms"]
STANDING = "predator.defense.blu4-standing-capability.v1"
STANDING_FIELDS = ["schema", "issuer", "issuer_key_fingerprint", "audience", "standing_id", "revocation_id",
                   "rules", "targets", "effect", "capability", "max_uses", "window_ms", "not_before_ms",
                   "not_after_ms", "effect_max_ms", "generation"]
TRANSPORT = "predator.defense.blu4-transport-event.v1"
TRANSPORT_FIELDS = ["schema", "signer", "signer_key_fingerprint", "parent", "generation", "sensor", "kind",
                    "coverage", "observation", "observation_generation", "expected_generation", "head", "resumed",
                    "missing_generations", "blind_from_ms", "blind_to_ms", "detected_at_ms", "reason"]
TRANSPORT_KINDS = ["replay", "stale", "reorder", "gap", "break", "foreign", "invalid"]
STEP = "blu4.response-step/v1"
STEP_FIELDS = ["kind", "receiver_id", "host", "rule_id", "step", "phase", "effect_id", "source_ref",
               "profile_digest", "capability", "standing", "evidence", "not_after_ms", "reason", "at_ms", "prev", "seq"]
STEPS = ["slow", "tarpit", "swarm", "jump", "safe-mode"]
STEP_EFFECT = {"slow": "slow-source", "tarpit": "tarpit-source", "swarm": "swarm-admission", "jump": "jump", "safe-mode": "safe-mode"}
PHASES = ["apply", "confirm", "undo", "would-hold"]
PROBE = "blu4.serving-probe/v1"
PROBE_FIELDS = ["kind", "probe_id", "host", "profile_digest", "measured_ms", "health_status", "denied_status",
                "denied_body_sha256"]
JUMP = "scrambler.jump-result/v1"
# Lane 115 (docs/research/blu4-answer-queue-v1.md): the rule digest beside the rule name. v2 bundles only.
RULE_BINDING = "blu4.rule-binding/v1"
RULE_BINDING_FIELDS = ["kind", "receiver_id", "host", "decision", "rule_id", "rule_digest", "source", "standing",
                       "at_ms"]
INCIDENT_LIMIT = 8388608
INCIDENT_MAX_ITEMS = 4096
SOURCE_REF = re.compile(r"ref:[0-9a-f]{32}")
B64STD = re.compile(r"[A-Za-z0-9+/]{86}==")
# Lane 112: docs/research/blu4-effect-cost-v1.md. What one effect cost the traffic around it, signed by the
# measuring sensor; only in a v2 bundle, and only citing a verified apply record in the same bundle.
COST = "blu4.effect-cost/v1"
COST_FIELDS = ["schema", "signer", "signer_key_fingerprint", "host_id", "effect_id", "step", "effect_record", "kind",
               "at_ms", "window_from_ms", "window_to_ms", "baseline_from_ms", "baseline_to_ms", "known_set",
               "excluded_sources", "measured_by", "figures"]
COST_CLASSES = ["all_clients", "known_clients", "new_clients"]
COST_FIGURES = ["requests_served", "requests_failed", "latency_p50_ms", "latency_p95_ms"]
UNKNOWN = "unknown"
COST_LIMIT = 4096
INCIDENT_PASS = ("Verdict PASS (incident bundle: every record verifies and the seal lists exactly these records, "
                 "in this order; the timeline explains the records, not whether the traffic was an attack)")


def _is_ascii_tree(v):
    if isinstance(v, str):
        return all(ord(c) < 128 for c in v)
    if isinstance(v, list):
        return all(_is_ascii_tree(x) for x in v)
    if isinstance(v, dict):
        return all(_is_ascii_tree(k) and _is_ascii_tree(x) for k, x in v.items())
    return True


def _int_or_null(v):
    return v is None or _is_time(v)


def _ed_check(key, message, sig_text):
    sig = _decode_b64url(sig_text, 64, "Ed25519 signature")
    if not ed25519.verify(key["ders"][0][12:], message, sig):
        refuse("Ed25519 signature does not verify")


def _trusted(trust, signer, role, fingerprint=None):
    key = trust["by_id"].get(signer) if isinstance(signer, str) else None
    if key is None:
        refuse("unknown signer " + quote(signer))
    if key["role"] != role:
        refuse("signer role " + key["role"] + " may not sign this record")
    if fingerprint is not None and fingerprint != key["fingerprint"]:
        refuse("signer key fingerprint does not match the trusted key")
    return key


def _check_seal(seal, trust, schema):
    if not _same_members(seal, ["signatures", "statement"]) or not is_object(seal["statement"]):
        refuse("seal is not an envelope")
    s = seal["statement"]
    if not _same_members(s, INCIDENT_SEAL_FIELDS) or s["schema"] != schema:
        refuse("seal has unexpected or missing members")
    if not (_is_id(s["signer"]) and _is_id(s["bundle_id"]) and _is_id(s["host_id"]) and _is_time(s["opened_ms"])
            and _is_time(s["closed_ms"]) and _is_time(s["at_ms"]) and s["opened_ms"] <= s["closed_ms"]
            and isinstance(s["items"], list) and len(s["items"]) <= INCIDENT_MAX_ITEMS
            and all(is_digest(d) for d in s["items"])):
        refuse("seal has an invalid member")
    if not _same_members(seal["signatures"], [ED]):
        refuse("signatures must be exactly Ed25519")
    key = _trusted(trust, s["signer"], "receiver", s["signer_key_fingerprint"])
    _ed_check(key, (schema + "\x00").encode("ascii") + canonical_json(s).encode("ascii"),
              seal["signatures"][ED])
    return s


def _incident_kind(item):
    if _same_members(item, ["signatures", "statement"]) and is_object(item["statement"]) \
            and isinstance(item["statement"].get("schema"), str):
        return item["statement"]["schema"]
    if _same_members(item, ["body", "signature"]) and is_object(item["body"]) and isinstance(item["body"].get("kind"), str):
        return item["body"]["kind"]
    if _same_members(item, ["attachment", "canonical"]) and isinstance(item["attachment"], str):
        return item["attachment"]
    return None


def _check_standing(item, trust, extended):
    s = item["statement"]
    if not _same_members(s, STANDING_FIELDS):
        refuse("unexpected or missing statement members")
    rules, targets = s["rules"], s["targets"]
    if not (_is_id(s["issuer"]) and _is_id(s["audience"]) and _is_id(s["standing_id"])
            and _is_id(s["revocation_id"]) and s["effect"] in STEP_EFFECT.values() and (extended or s["effect"] != "swarm-admission") and is_digest(s["capability"])
            and isinstance(rules, list) and 1 <= len(rules) <= 32
            and all(_same_members(r, ["rule_id", "rule_digest"]) and _is_id(r["rule_id"]) and is_digest(r["rule_digest"])
                    for r in rules)
            and isinstance(targets, list) and 1 <= len(targets) <= 32 and all(_is_id(t) for t in targets)
            and all(_is_time(s[k]) for k in ("max_uses", "window_ms", "not_before_ms", "not_after_ms",
                                             "effect_max_ms", "generation"))
            and s["not_before_ms"] < s["not_after_ms"]):
        refuse("standing capability has an invalid member")
    if not _same_members(item["signatures"], [ED, ML]):
        refuse("signatures must be exactly Ed25519 and ML-DSA-65")
    key = _trusted(trust, s["issuer"], "owner", s["issuer_key_fingerprint"])
    message = (STANDING + "\x00").encode("ascii") + canonical_json(s).encode("ascii")
    _ed_check(key, message, item["signatures"][ED])
    ml_sig = _decode_b64url(item["signatures"][ML], 3309, "ML-DSA-65 signature")
    if not _verify_ml_dsa(key["ders"][1], message, STANDING.encode("ascii"), ml_sig):
        refuse("ML-DSA-65 signature does not verify")


def _check_transport(item, trust):
    s = item["statement"]
    if not _same_members(s, TRANSPORT_FIELDS):
        refuse("unexpected or missing statement members")
    missing = s["missing_generations"]
    if not (_is_id(s["sensor"]) and s["kind"] in TRANSPORT_KINDS and s["coverage"] in ("blind", "none")
            and _int_or_null(s["blind_from_ms"]) and _int_or_null(s["blind_to_ms"]) and _is_time(s["detected_at_ms"])
            and (missing is None or (isinstance(missing, list) and len(missing) == 2 and all(_is_time(m) for m in missing)))
            and isinstance(s["reason"], str)):
        refuse("transport event has an invalid member")
    if s["coverage"] == "blind" and s["blind_to_ms"] is None:
        refuse("a blind span needs an end")
    if not _same_members(item["signatures"], [ED]):
        refuse("signatures must be exactly Ed25519")
    key = _trusted(trust, s["signer"], "receiver", s["signer_key_fingerprint"])
    _ed_check(key, (TRANSPORT + "\x00").encode("ascii") + canonical_json(s).encode("ascii"), item["signatures"][ED])


def _check_budget_breach(item, trust, seal):
    b = item["body"]
    fields = ["kind", "receiver_id", "seq", "prev", "budget", "budget_digest", "limit", "attempt",
              "counts", "in_force", "at_ms"]
    if (not _same_members(b, fields) or seal is None or b["receiver_id"] != seal["signer"]
            or not _is_generation(b["seq"]) or not _is_digest_or_null(b["prev"])
            or (b["seq"] == 1) != (b["prev"] is None) or not _is_time(b["at_ms"])
            or not seal["opened_ms"] <= b["at_ms"] <= seal["closed_ms"]
            or not isinstance(b["in_force"], list) or not all(_is_id(i) for i in b["in_force"])
            or b["in_force"] != sorted(set(b["in_force"]))):
        refuse("response budget breach has an invalid member")
    p, a, c = b["budget"], b["attempt"], b["counts"]
    policy = ["max_source_share_ppm", "max_hosts_in_safe_mode", "max_effects_per_hour", "source_window_ms"]
    if (not _same_members(p, policy) or not all(_is_generation(p[k]) for k in policy)
            or p["max_source_share_ppm"] > 1000000 or not 60000 <= p["source_window_ms"] <= 86400000
            or b["budget_digest"] != "sha256:" + sha256hex(canonical_json(p).encode("ascii"))
            or not _same_members(a, ["step", "host", "effect_id", "source_ref"])
            or a["host"] != seal["host_id"] or a["step"] not in STEPS or not _is_id(a["effect_id"])):
        refuse("response budget policy or attempted effect is invalid")
    source = a["step"] in ("slow", "tarpit")
    count_fields = ["effects_started_last_hour_after"]
    if source:
        count_fields.extend(["recent_sources", "sources_under_effect_after", "sources_allowed"])
    if a["step"] in ("swarm", "safe-mode"):
        count_fields.append("hosts_host_wide_after")
    if a["step"] == "safe-mode":
        count_fields.append("hosts_in_safe_mode_after")
    ref = a["source_ref"]
    valid_ref = isinstance(ref, str) and SOURCE_REF.fullmatch(ref) if source else ref is None
    if not valid_ref or not _same_members(c, count_fields) or not all(_is_time(c[k]) for k in count_fields):
        refuse("response budget count or source reference is invalid")
    allowed = c["recent_sources"] * p["max_source_share_ppm"] // 1000000 if source else 0
    if source and c["sources_allowed"] != allowed:
        refuse("response budget source allowance is inconsistent")
    first = None
    if c["effects_started_last_hour_after"] > p["max_effects_per_hour"]:
        first = "effects_per_hour"
    elif source and c["sources_under_effect_after"] > allowed:
        first = "source_share"
    elif c.get("hosts_in_safe_mode_after", 0) > p["max_hosts_in_safe_mode"]:
        first = "hosts_in_safe_mode"
    elif c.get("hosts_host_wide_after", 0) > p["max_hosts_in_safe_mode"]:
        first = "hosts_host_wide"
    if first is None or b["limit"] != first:
        refuse("counts do not break the response budget limit it names")
    _check_receiver_body_signature(item, trust)


def _check_swarm(b):
    if b["source_ref"] is not None:
        refuse("swarm is host-wide")
    if b["phase"] == "apply":
        fields = ["known_set_digest", "known_clients", "firing_sources", "per_source_capacity"]
    elif b["phase"] == "confirm":
        fields = ["known_set_digest", "unknown_sources", "unknown_requests", "unknown_served"]
    else:
        return
    a = b["admission"]
    if (not _same_members(a, fields) or not is_digest(a["known_set_digest"])
            or not all(_is_time(a[k]) for k in fields[1:])
            or (b["phase"] == "apply" and (a["known_clients"] == 0 or a["firing_sources"] <= a["per_source_capacity"]))
            or (b["phase"] == "confirm" and a["unknown_served"] > a["unknown_requests"])):
        refuse("swarm admission facts are invalid")


def _check_step(item, trust, extended):
    b = item["body"]
    swarm = b.get("step") == "swarm"
    fields = STEP_FIELDS + ["admission"] if swarm and b.get("phase") in ("apply", "confirm") else STEP_FIELDS
    if not _same_members(b, fields) or (swarm and not extended):
        refuse("unexpected or missing body members")
    if swarm:
        _check_swarm(b)
    if not (_is_id(b["receiver_id"]) and _is_id(b["host"]) and _is_id(b["rule_id"]) and b["step"] in STEPS
            and (b["phase"] in PHASES or swarm and b["phase"] == "adapter") and (b["effect_id"] is None or _is_id(b["effect_id"]))
            and (b["source_ref"] is None or (isinstance(b["source_ref"], str) and SOURCE_REF.fullmatch(b["source_ref"])))
            and _is_digest_or_null(b["profile_digest"]) and is_digest(b["capability"])
            and _is_digest_or_null(b["standing"]) and isinstance(b["evidence"], list)
            and len(b["evidence"]) <= 16 and all(is_digest(d) for d in b["evidence"])
            and _int_or_null(b["not_after_ms"]) and _is_id(b["reason"]) and _is_time(b["at_ms"])
            and _is_digest_or_null(b["prev"]) and _is_generation(b["seq"])):
        refuse("response step has an invalid member")
    if b["phase"] == "adapter" and (b["effect_id"] is None or b["reason"] not in (
            "ADAPTER_ACKNOWLEDGED", "ADAPTER_REFUSED", "OUTCOME_UNKNOWN")):
        refuse("swarm adapter record has an invalid member")
    _check_receiver_body_signature(item, trust)


def _check_cost(item, trust):
    s = item["statement"]
    if not _same_members(s, COST_FIELDS) or s["schema"] != COST:
        refuse("unexpected or missing statement members")
    times = ["at_ms", "window_from_ms", "window_to_ms", "baseline_from_ms", "baseline_to_ms"]
    if not (_is_id(s["signer"]) and is_digest(s["signer_key_fingerprint"]) and _is_id(s["host_id"])
            and _is_id(s["effect_id"]) and s["step"] in STEPS and is_digest(s["effect_record"])
            and s["kind"] in ("interim", "final") and _is_id(s["measured_by"])
            and all(_is_time(s[k]) for k in times) and (s["known_set"] == UNKNOWN or is_digest(s["known_set"]))
            and _is_time(s["excluded_sources"])):
        refuse("effect cost record has an invalid member")
    if not (s["window_from_ms"] <= s["window_to_ms"] <= s["at_ms"] and s["baseline_to_ms"] == s["window_from_ms"]
            and s["baseline_to_ms"] - s["baseline_from_ms"] == s["window_to_ms"] - s["window_from_ms"]):
        refuse("effect cost spans do not line up: the baseline is the equal span just before the window")
    f = s["figures"]
    if not _same_members(f, ["window", "baseline"]):
        refuse("effect cost figures must be exactly window and baseline")
    for span in ("window", "baseline"):
        if not _same_members(f[span], COST_CLASSES):
            refuse("effect cost figures have the wrong classes")
        for c in COST_CLASSES:
            x = f[span][c]
            if not _same_members(x, COST_FIGURES) or not all(x[k] == UNKNOWN or _is_time(x[k]) for k in COST_FIGURES):
                refuse("an effect cost figure is neither a count nor \"unknown\"")
            if x["requests_served"] == 0 and (x["latency_p50_ms"] != UNKNOWN or x["latency_p95_ms"] != UNKNOWN):
                refuse("effect cost has latency with no served request")
            if _is_time(x["latency_p50_ms"]) and _is_time(x["latency_p95_ms"]) and x["latency_p50_ms"] > x["latency_p95_ms"]:
                refuse("effect cost median is above its p95")
            if s["known_set"] == UNKNOWN and c != "all_clients" and any(x[k] != UNKNOWN for k in COST_FIGURES):
                refuse("effect cost splits known and new clients with no known set")
    if not _same_members(item["signatures"], [ED]):
        refuse("signatures must be exactly Ed25519")
    if len(canonical_json(item)) > COST_LIMIT:
        refuse("effect cost record exceeds 4096 bytes")
    key = _trusted(trust, s["signer"], "sensor", s["signer_key_fingerprint"])
    _ed_check(key, (COST + "\x00").encode("ascii") + canonical_json(s).encode("ascii"), item["signatures"][ED])
    return s


def _cost_figure(v):
    return v if v == UNKNOWN else str(v)


def _cost_class(name, now, before):
    return (name + " " + _cost_figure(now["requests_served"]) + " served, " + _cost_figure(now["requests_failed"])
            + " failed, p50 " + _cost_figure(now["latency_p50_ms"]) + " ms (was " + _cost_figure(before["latency_p50_ms"])
            + "), p95 " + _cost_figure(now["latency_p95_ms"]) + " ms (was " + _cost_figure(before["latency_p95_ms"]) + ")")


def _check_receiver_body_signature(item, trust):
    b = item["body"]
    if not isinstance(item["signature"], str) or B64STD.fullmatch(item["signature"]) is None:
        refuse("invalid base64 or length for Ed25519 signature")
    key = _trusted(trust, b["receiver_id"], "receiver")
    sig = base64.b64decode(item["signature"])
    if not ed25519.verify(key["ders"][0][12:], canonical_json(b).encode("ascii"), sig):
        refuse("Ed25519 signature does not verify")


def _check_rule_binding(item, trust, seal):
    b = item["body"]
    if (not _same_members(b, RULE_BINDING_FIELDS) or seal is None or b["receiver_id"] != seal["signer"]
            or b["host"] != seal["host_id"] or not is_digest(b["decision"]) or not _is_id(b["rule_id"])
            or not is_digest(b["rule_digest"]) or b["source"] not in ("decision-binding", "standing-capability")
            or (b["standing"] is not None if b["source"] == "decision-binding" else not is_digest(b["standing"]))
            or not _is_time(b["at_ms"])):
        refuse("rule binding has an invalid member")
    _check_receiver_body_signature(item, trust)


def _check_probe(item):
    b = item["body"]
    if not (_same_members(b, PROBE_FIELDS) and _is_id(b["probe_id"]) and _is_id(b["host"])
            and is_digest(b["profile_digest"]) and _is_time(b["measured_ms"]) and _is_time(b["health_status"])
            and _is_time(b["denied_status"]) and isinstance(b["denied_body_sha256"], str)
            and isinstance(item["signature"], str)):
        refuse("serving probe has unexpected or invalid members")


def _jump_int(text, name):
    m = re.search('"' + name + '":(0|[1-9][0-9]{0,15})[,}]', text)
    return int(m.group(1)) if m and int(m.group(1)) <= MAX_SAFE and text.count('"' + name + '":') == 1 else None


def _check_jump(item):
    text = item["canonical"]
    if not isinstance(text, str) or len(text) > BLU4_LIMIT:
        refuse("jump result text is missing or too long")
    # The text is the receiver's exact digest input and may hold decimal seconds; it is parsed only to
    # read the members the timeline shows, and the two times are read as integer tokens from the text,
    # so every shell reads the same values.
    j = parse_loose(text)
    f = j.get("frozen") if is_object(j) else None
    if not (is_object(j) and j.get("kind") == JUMP and _is_id(j.get("host")) and _is_id(j.get("effect_id"))
            and _is_id(j.get("from_backend")) and _is_id(j.get("to_backend")) and _is_id(j.get("restore_id"))
            and is_object(f) and _is_id(f.get("backend")) and is_digest(f.get("tree_digest"))
            and all(_jump_int(text, k) is not None for k in ("fired_at_ms", "freeze_expires_at_ms"))):
        refuse("jump result lacks a member the timeline needs")
    j = dict(j, fired_at_ms=_jump_int(text, "fired_at_ms"), freeze_expires_at_ms=_jump_int(text, "freeze_expires_at_ms"))
    return j, "sha256:" + sha256hex(text.encode("ascii"))


def _plural(n, one, many):
    return str(n) + " " + (one if n == 1 else many)


def _who(b):
    return "source " + b["source_ref"] if b["source_ref"] else "host " + b["host"]


def _incident_text(e, by_digest, present):
    kind, s = e["kind"], e["data"]
    if kind == CAP:
        actions = ",".join(sorted({x["action"] for x in s["scope"]}))
        hosts = ",".join(sorted({x["host_id"] for x in s["scope"]}))
        return ("capability", s["not_before_ms"], "owner " + s["issuer"] + " lets receiver " + s["audience"] + " "
                + actions + " on " + hosts + " until " + why_time(s["expires_at_ms"]))
    if kind == STANDING:
        return ("standing", s["not_before_ms"], "owner " + s["issuer"] + " lets " + s["audience"]
                + " act with no person: " + s["effect"] + " on " + ",".join(s["targets"]) + " for "
                + ",".join(r["rule_id"] for r in s["rules"]) + ", at most " + str(s["max_uses"]) + " per "
                + str(s["window_ms"] // 1000) + " s, each up to " + str(s["effect_max_ms"] // 1000) + " s, until "
                + why_time(s["not_after_ms"]))
    if kind == OBS:
        note = "" if s["parent"] is None or s["parent"] in present else " (its sensor chain continues from before this bundle)"
        if s["rule_id"] == SENSOR_STOP_RULE:
            return ("sensor stopped", s["at_ms"], s["plane"] + " sensor " + s["signer"] + " signed a clean stop on "
                    + s["host_id"] + note)
        return ("observation", s["at_ms"], s["plane"] + " sensor " + s["signer"] + " saw " + s["rule_id"] + " "
                + s["state"] + " on " + s["host_id"] + note)
    if kind == LSTOP:
        who = {"owner": "owner " + s["by"] + " (key " + str(s["by_key_fingerprint"]) + ")",
               "breaker": "the response budget breaker (limit " + str(s["limit"]) + ", breach " + str(s["breach"]) + ")",
               "operator": "operator " + s["by"]}[s["set_by"]]
        force = ("what was in force is not recorded" if s["in_force"] is None
                 else _plural(len(s["in_force"]), "effect", "effects") + " in force")
        return ("stop switch", s["at_ms"], who + " pulled the stop switch; " + force
                + "; every rule reads would-hold until the owner resumes")
    if kind == LRES:
        return ("stop lifted", s["at_ms"], "owner " + s["issuer"] + " resumed (owner record " + s["owner_resume"]
                + "); lifts " + _plural(len(s["lifts"]), "stop", "stops"))
    if kind in (HOLD, WOULD):
        planes = sorted({by_digest[d]["data"]["plane"] for d in s["evidence"] if d in by_digest})
        what = (" held " if kind == HOLD else " would have held ") + s["host_id"] + " for " + s["rule_id"]
        tail = " (incident " + s["incident_id"] + ")" if kind == HOLD else " (no effect)"
        return ("hold" if kind == HOLD else "would-hold", s["at_ms"], "receiver " + s["signer"] + what + " on "
                + _plural(len(s["evidence"]), "observation", "observations") + " from "
                + ",".join(planes) + tail)
    if kind == ACT:
        return ("safe-mode apply" if s["action"] == "rotate_route" else "action", s["at_ms"], "receiver " + s["signer"]
                + " switched " + s["target"]["host_id"] + " from " + s["from_state"] + " to " + s["to_state"]
                + " (" + s["action"] + ", " + s["trigger"] + ")")
    if kind == REC:
        return ("safe-mode undo" if s["action"] == "rotate_route" else "recovery", s["at_ms"], "receiver "
                + s["signer"] + " switched " + s["target"]["host_id"] + " back from " + s["from_state"] + " to "
                + s["to_state"] + " (" + s["trigger"] + ")")
    if kind == BUDGET_BREACH:
        a = s["attempt"]
        return ("budget breach", s["at_ms"], "blocked " + a["step"] + " before dispatch (effect " + a["effect_id"]
                + ", " + s["limit"] + "); owner ceiling kept")
    if kind == STEP:
        b = s
        if b["step"] == "swarm" and b["phase"] == "apply" and b["reason"] == "OUTCOME_UNKNOWN":
            return ("swarm apply", b["at_ms"], "adapter acknowledgement missing for effect " + b["effect_id"])
        if b["step"] == "swarm" and b["reason"] == "DISPATCH_PENDING":
            return ("swarm proposal", b["at_ms"], "budget admitted effect " + b["effect_id"]
                    + "; adapter outcome pending")
        if b["phase"] == "adapter":
            return ("swarm adapter", b["at_ms"], b["effect_id"] + " " + b["reason"])
        label = b["step"] + " " + b["phase"]
        if b["phase"] == "apply":
            text = ("receiver applied " + b["step"] + " to " + _who(b) + " until " + why_time(b["not_after_ms"])
                    if b["not_after_ms"] is not None else "receiver tried " + b["step"] + " on " + _who(b)
                    + " and it did not take effect")
        elif b["phase"] == "confirm":
            text = "independent evidence shows " + b["step"] + " in force on " + _who(b)
        elif b["phase"] == "undo":
            text = b["step"] + " ended on " + _who(b)
        else:
            text = "receiver would have applied " + b["step"] + " to " + _who(b) + " and did not"
        return (label, b["at_ms"], text + " (" + b["reason"] + ")")
    if kind == RULE_BINDING:
        return ("rule version", s["at_ms"], "rule " + s["rule_id"] + " was version " + s["rule_digest"]
                + " for decision " + s["decision"] + " (from the " + s["source"].replace("-", " ") + ")")
    if kind == PROBE:
        b = s
        serving = 200 <= b["health_status"] < 400 and b["denied_status"] == 503
        return ("safe-mode confirm", b["measured_ms"], "probe " + b["probe_id"] + " saw " + b["host"]
                + (" serving safe mode" if serving else " NOT serving safe mode") + " (health "
                + str(b["health_status"]) + ", denied " + str(b["denied_status"])
                + "); sealed, the prober key is not in the trust file")
    if kind == JUMP:
        j = s
        return ("jump result", j["fired_at_ms"], "Scrambler moved " + j["host"] + " from " + j["from_backend"]
                + " to clean " + j["to_backend"] + " (restore " + j["restore_id"] + "); froze " + j["frozen"]["backend"]
                + " as " + j["frozen"]["tree_digest"] + " until " + why_time(j["freeze_expires_at_ms"])
                + ("; serving seen at the front" if j.get("serving_seen_at_front") is True else ""))
    if kind == COST:
        w, b = s["figures"]["window"], s["figures"]["baseline"]
        if s["known_set"] == UNKNOWN:
            parts = [_cost_class("all clients", w["all_clients"], b["all_clients"]),
                     "known and new clients not told apart (no known-client set)"]
        else:
            parts = [_cost_class("known clients", w["known_clients"], b["known_clients"]),
                     _cost_class("new clients", w["new_clients"], b["new_clients"])]
        secs = (s["window_to_ms"] - s["window_from_ms"]) // 1000
        return ("cost " + s["kind"], s["at_ms"], "sensor " + s["signer"] + " measured " + s["step"] + " on "
                + s["host_id"] + " for " + str(secs) + " s against the " + str(secs) + " s before: "
                + "; ".join(parts) + "; " + _plural(s["excluded_sources"], "source", "sources")
                + " the steps acted on left out")
    if kind == TRANSPORT:
        start = "its chain start" if s["blind_from_ms"] is None else why_time(s["blind_from_ms"])
        gens = "" if s["missing_generations"] is None else (": generations " + str(s["missing_generations"][0])
                                                            + " to " + str(s["missing_generations"][1]) + " never arrived")
        if s["coverage"] == "blind":
            text = "sensor " + s["sensor"] + " was blind from " + start + " to " + why_time(s["blind_to_ms"]) + gens
        else:
            text = "transport saw a " + s["kind"] + " from sensor " + s["sensor"]
        return ("sensor blind" if s["coverage"] == "blind" else "transport", s["blind_from_ms"]
                if s["blind_from_ms"] is not None else s["blind_to_ms"] if s["blind_to_ms"] is not None
                else s["detected_at_ms"], text + " (" + s["kind"] + ")")
    return ("record", 0, kind)


def _stop_in_force(ok_entries):
    """A function from a time to the digest of the newest verified stop in force then, or None. A stop is in force
    from its own time until a verified resume in this bundle lifts it."""
    stops = sorted(((e["data"]["at_ms"], e["digest"]) for e in ok_entries if e["kind"] == LSTOP), reverse=True)
    lifted = {}
    for e in ok_entries:
        if e["kind"] == LRES:
            for d in e["data"]["lifts"]:
                lifted[d] = min(lifted.get(d, e["data"]["at_ms"]), e["data"]["at_ms"])

    def at(t):
        for when, d in stops:
            if when <= t and not (d in lifted and lifted[d] <= t):
                return d
        return None
    return at


def _ran_out_at(e, entries):
    """When an effect ran out on its own, for the records that say one did: a response step undone because it
    expired (at its not-after, if that came before the undo was written) and a safe-mode recovery. Else None."""
    s = e["data"]
    if e["kind"] == STEP and s["phase"] == "undo" and s["reason"] == "EXPIRED":
        applied = [x["data"]["not_after_ms"] for x in entries if x["ok"] and x["kind"] == STEP
                   and x["data"]["phase"] == "apply" and x["data"]["effect_id"] == s["effect_id"]
                   and x["data"]["not_after_ms"] is not None]
        return min([s["at_ms"], *applied])
    if e["kind"] == REC and s["trigger"] == "recovery":
        return s["at_ms"]
    return None


def incident_lines(bundle, trust, name):
    """Verify one bundle and explain it. Returns (ok, lines)."""
    if (not _same_members(bundle, ["schema", "items", "seal"]) or bundle["schema"] not in (INCIDENT_BUNDLE, INCIDENT_BUNDLE_V2)
            or not isinstance(bundle["items"], list) or len(bundle["items"]) > INCIDENT_MAX_ITEMS):
        refuse("not a " + INCIDENT_BUNDLE + " (expected exactly schema, items and seal)")
    out = []
    extended = bundle["schema"] == INCIDENT_BUNDLE_V2
    seal_schema = INCIDENT_SEAL_V2 if extended else INCIDENT_SEAL
    seal = None
    try:
        seal = _check_seal(bundle["seal"], trust, seal_schema)
        out.append("Bundle " + name + " | " + seal["bundle_id"] + " | host " + seal["host_id"] + " | opened "
                   + why_time(seal["opened_ms"]) + " | closed " + why_time(seal["closed_ms"]))
        out.append("Seal PASS | " + seal_schema + " | ed25519 | receiver " + seal["signer"] + " | sealed "
                   + why_time(seal["at_ms"]) + " | sha256:" + sha256hex(canonical_json(bundle["seal"]).encode("ascii")))
    except Refusal as error:
        out.append("Bundle " + name)
        out.append("Seal FAIL | " + str(error))
    listed = seal["items"] if seal else []
    all_digests = {"sha256:" + sha256hex(canonical_json(i).encode("ascii")) for i in bundle["items"]}
    entries = []
    seen = {}
    counts = {}
    last_index = -1
    prev_step = None
    for index, item in enumerate(bundle["items"]):
        digest = "sha256:" + sha256hex(canonical_json(item).encode("ascii"))
        e = {"index": index, "digest": digest, "kind": _incident_kind(item), "ok": False, "reason": "", "data": None}
        entries.append(e)
        counts[digest] = counts.get(digest, 0) + 1
        try:
            if e["kind"] is None:
                refuse("not a record this command knows")
            if not _is_ascii_tree(item):
                refuse("record text must be ASCII")
            if counts[digest] > 1:
                refuse("appears twice in this bundle")
            k = e["kind"]
            if k in (OBS, HOLD, WOULD, CAP, ACT, REC):
                r = verify_blu4_bytes(canonical_json(item).encode("ascii"), trust)
                # An observation whose parent is not in this bundle carries on its sensor's chain from
                # before the episode; one whose parent is in the bundle must link to it as usual.
                if not (k == OBS and r["statement"]["parent"] is not None
                        and r["statement"]["parent"] not in all_digests):
                    check_blu4_links(r, seen)
                seen[r["digest"]] = r
                e["data"] = r["statement"]
                e["signer"] = r["signer"]
            elif k == STANDING:
                _check_standing(item, trust, extended)
                e["data"] = item["statement"]
            elif k == TRANSPORT:
                _check_transport(item, trust)
                e["data"] = item["statement"]
            elif k == STEP:
                _check_step(item, trust, extended)
                b = item["body"]
                broken = prev_step is not None and (
                    b["seq"] != prev_step["seq"] + 1
                    or b["prev"] != "sha256:" + sha256hex(canonical_json(prev_step).encode("ascii")))
                prev_step = b
                if broken:
                    refuse("response-step chain is broken here (a record before it is missing or moved)")
                e["data"] = b
            elif k == BUDGET_BREACH and extended:
                _check_budget_breach(item, trust, seal)
                e["data"] = item["body"]
            elif k in (LSTOP, LRES) and extended:
                r = verify_blu4_bytes(canonical_json(item).encode("ascii"), trust)
                if seal is not None and r["signer"] != seal["signer"]:
                    refuse("stop record is from another receiver than the seal")
                # The stop trace may continue from before this bundle; a link inside it must hold.
                if r["statement"]["parent"] in all_digests:
                    check_blu4_links(r, seen)
                seen[r["digest"]] = r
                e["data"] = r["statement"]
            elif k == RULE_BINDING and extended:
                _check_rule_binding(item, trust, seal)
                e["data"] = item["body"]
            elif k == PROBE:
                _check_probe(item)
                if seal is None:
                    refuse("sealed only, and the seal does not verify")
                e["data"] = item["body"]
            elif k == JUMP:
                e["data"], e["cited_as"] = _check_jump(item)
            elif k == COST and extended:
                e["data"] = _check_cost(item, trust)
            else:
                refuse("not a record this command knows")
            # The record verified on its own; now the seal must list it, in this place.
            if seal is not None:
                if digest not in listed:
                    refuse("not listed in the seal")
                at = listed.index(digest)
                if at < last_index:
                    refuse("out of the order the seal lists")
                last_index = at
            e["ok"] = True
        except Refusal as error:
            e["reason"] = str(error)
            if e["kind"] == STEP and e["data"] is None and prev_step is not item.get("body"):
                prev_step = None  # a step that fails on its own says nothing about the link after it
    # citations: only records that verified on their own can anchor or be anchored
    by_digest = {e["digest"]: e for e in entries if e["ok"]}
    caps = {e["digest"] for e in entries if e["ok"] and e["kind"] == CAP}
    standing = {e["digest"]: e["data"] for e in entries if e["ok"] and e["kind"] == STANDING}
    jumps = {e["cited_as"]: e for e in entries if e["ok"] and e["kind"] == JUMP}
    observations = {e["digest"] for e in entries if e["ok"] and e["kind"] == OBS}
    stop_records = {e["digest"] for e in entries if e["ok"] and e["kind"] == LSTOP}
    cited_by_steps = set()
    for e in entries:
        if not e["ok"]:
            continue
        try:
            if e["kind"] == STANDING and e["data"]["capability"] not in caps:
                refuse("rests on a capability that is not a verified record in this bundle")
            if e["kind"] == LRES and not all(d in stop_records for d in e["data"]["lifts"]):
                refuse("lifts a stop that is not a verified record in this bundle")
            if e["kind"] == STEP:
                b = e["data"]
                if seal is not None and b["host"] != seal["host_id"]:
                    refuse("response step is for another host than the seal")
                if b["capability"] not in caps:
                    refuse("cites a capability that is not a verified record in this bundle")
                if b["standing"] is not None:
                    g = standing.get(b["standing"])
                    if g is None:
                        refuse("cites a standing capability that is not a verified record in this bundle")
                    if (g["effect"] != STEP_EFFECT[b["step"]] or b["host"] not in g["targets"]
                            or b["rule_id"] not in [r["rule_id"] for r in g["rules"]]):
                        refuse("standing capability does not cover this step, host and rule")
                for d in b["evidence"]:
                    if d not in observations and d not in jumps:
                        refuse("cites evidence that is not a verified record in this bundle")
                cited_by_steps.update(b["evidence"])
            if e["kind"] == COST:
                c = e["data"]
                a = by_digest.get(c["effect_record"])
                if (a is None or not a["ok"] or a["kind"] != STEP or a["data"]["phase"] != "apply"
                        or a["index"] > e["index"]):
                    refuse("cites an apply record that is not a verified record earlier in this bundle")
                if (seal is not None and c["host_id"] != seal["host_id"]) or c["host_id"] != a["data"]["host"] \
                        or c["effect_id"] != a["data"]["effect_id"] or c["step"] != a["data"]["step"] \
                        or c["window_from_ms"] != a["data"]["at_ms"]:
                    refuse("does not match the effect it cites")
            if e["kind"] == RULE_BINDING:
                b = e["data"]
                d = by_digest.get(b["decision"])
                if d is None or d["index"] > e["index"] or not (
                        d["kind"] in (HOLD, WOULD) or d["kind"] == STEP and d["data"]["phase"] in ("apply", "would-hold")):
                    refuse("names no earlier verified decision in this bundle")
                host, rule = ((d["data"]["host_id"], d["data"]["rule_id"]) if d["kind"] in (HOLD, WOULD)
                              else (d["data"]["host"], d["data"]["rule_id"]))
                if (host, rule) != (b["host"], b["rule_id"]):
                    refuse("names a decision for another host or rule")
                if b["source"] == "standing-capability":
                    g = standing.get(b["standing"])
                    if g is None or {"rule_id": b["rule_id"], "rule_digest": b["rule_digest"]} not in g["rules"]:
                        refuse("cites a standing capability that does not list this rule version")
        except Refusal as error:
            e["ok"], e["reason"] = False, str(error)
    for e in entries:
        if e["ok"] and e["kind"] == JUMP:
            confirms = [x for x in entries if x["ok"] and x["kind"] == STEP and x["data"]["step"] == "jump"
                        and x["data"]["phase"] == "confirm" and e["cited_as"] in x["data"]["evidence"]]
            if not confirms:
                e["ok"], e["reason"] = False, "not cited by a verified jump confirm record in this bundle"
    present = {e["digest"] for e in entries}
    missing = [d for d in listed if d not in present]
    by_digest = {e["digest"]: e for e in entries if e["ok"]}
    under_stop = _stop_in_force([e for e in entries if e["ok"]])
    out.append("")
    out.append("Timeline (UTC)")
    for e in entries:
        if e["ok"]:
            label, at, text = _incident_text(e, by_digest, present)
            ran_out = _ran_out_at(e, entries)
            stop = under_stop(ran_out) if ran_out is not None else None
            if stop is not None:
                text += " under the stop switch (stop " + stop + ")"
            out.append(why_time(at) + "  " + label.ljust(17) + " " + text + "  " + e["digest"])
        else:
            out.append("UNVERIFIED".ljust(24) + "  item " + str(e["index"] + 1) + " ("
                       + (e["kind"] if isinstance(e["kind"], str) and _is_ascii_tree(e["kind"]) and len(e["kind"]) <= 64
                          else "unknown") + "): " + e["reason"] + "  " + e["digest"])
    for d in missing:
        out.append("MISSING".ljust(24) + "  listed in the seal, not in this bundle  " + d)
    out.append("")
    if seal is None:
        out.append("Still in force: not worked out, because the seal does not verify and its close time is not trusted")
    else:
        close = seal["closed_ms"]
        out.append("Still in force at close " + why_time(close) + " (verified records only):")
        force = []
        ok_entries = [e for e in entries if e["ok"]]
        for e in ok_entries:
            s = e["data"]
            if e["kind"] == STANDING and s["not_after_ms"] > close:
                force.append("standing permission " + s["standing_id"] + ": " + s["effect"] + " on "
                             + ",".join(s["targets"]) + " until " + why_time(s["not_after_ms"]))
            elif e["kind"] == CAP and s["expires_at_ms"] > close:
                force.append("capability " + s["revocation_id"] + ": "
                             + ",".join(sorted({x["action"] for x in s["scope"]})) + " on "
                             + ",".join(sorted({x["host_id"] for x in s["scope"]})) + " until "
                             + why_time(s["expires_at_ms"]))
            elif e["kind"] == JUMP and s["freeze_expires_at_ms"] > close:
                force.append("backend " + s["frozen"]["backend"] + " frozen as " + s["frozen"]["tree_digest"]
                             + " until " + why_time(s["freeze_expires_at_ms"]))
            elif e["kind"] == STEP and s["phase"] == "apply" and s["not_after_ms"] is not None and not any(
                    x["kind"] == STEP and (x["data"]["phase"] == "undo" or
                            extended and x["data"]["phase"] == "adapter" and x["data"]["reason"] == "ADAPTER_REFUSED") and x["data"]["effect_id"] == s["effect_id"]
                    for x in ok_entries):
                force.append(s["step"] + " on " + _who(s) + " (effect " + s["effect_id"] + ") has no undo here; "
                             + "its not-after is " + why_time(s["not_after_ms"]))
            elif e["kind"] == ACT and not any(x["kind"] == REC and x["data"]["parent"] == e["digest"]
                                              for x in ok_entries):
                force.append(s["target"]["host_id"] + " is in " + s["to_state"] + " (action " + e["digest"]
                             + ") with no recovery here")
            elif e["kind"] == LSTOP and not any(x["kind"] == LRES and e["digest"] in x["data"]["lifts"]
                                                and x["data"]["at_ms"] <= close for x in ok_entries):
                force.append("stop switch pulled " + why_time(s["at_ms"]) + " (stop " + e["digest"]
                             + ") with no resume here; every rule reads would-hold")
        out += ["  " + f for f in force] if force else ["  nothing"]
    complete = True
    if extended:
        for e in entries:
            b = e["data"]
            if (e["ok"] and e["kind"] == STEP and b["step"] == "swarm" and b["phase"] == "apply"
                    and b["not_after_ms"] is not None and not any(
                        x["ok"] and x["kind"] == STEP and x["data"]["step"] == "swarm"
                        and (x["data"]["phase"] == "undo" or
                             x["data"]["phase"] == "adapter" and x["data"]["reason"] == "ADAPTER_REFUSED")
                        and x["data"]["effect_id"] == b["effect_id"] and x["index"] > e["index"] for x in entries)):
                out.append("INCOMPLETE | swarm " + b["effect_id"] + " has no verified terminal record")
                complete = False
    verified = sum(1 for e in entries if e["ok"])
    out.append("")
    out.append("Lines " + str(len(entries) + len(missing)) + " | verified " + str(verified) + " | unverified "
               + str(len(entries) - verified) + " | missing " + str(len(missing)))
    ok = complete and seal is not None and verified == len(entries) and not missing and len(entries) == len(listed)
    out.append(INCIDENT_PASS if ok else "Verdict FAIL")
    return ok, out


def cmd_blu4_incident(opts, cwd):
    trust = load_blu4_trust(opts["trust"], cwd)
    n = len(trust["by_id"])
    out = ["Trusted BLU4 file " + opts["trust"] + " (" + str(n) + (" key)" if n == 1 else " keys)")]
    name = opts["positional"][0]
    try:
        with open(os.path.join(cwd, name), "rb") as fh:
            data = fh.read(INCIDENT_LIMIT + 1)
    except OSError:
        refuse("cannot read file")
    if len(data) > INCIDENT_LIMIT:
        refuse("bundle exceeds 8388608 bytes")
    bundle = parse_strict(decode_utf8(data))
    ok, lines = incident_lines(bundle, trust, name)
    return (0 if ok else 1), out + lines


# ---------- ATL4S catalog v1 ----------
# docs/research/atl4s-catalog-v1.md. Mirrors the Node shell check for check. Byte rules reused
# from ATL4S v2; the BLU4 helpers above already implement them.

CATALOG = "atlas.delivery-catalog/v1"
CATALOG_TRUST = "atlas.delivery-catalog-trust/v1"
CATALOG_PAIR_DOMAIN = (CATALOG + "/key-pair\x00").encode("ascii")
CATALOG_FIELDS = ["schema", "issuer", "issuer_key_fingerprint", "audience", "generation", "issued_at_ms",
                  "expires_at_ms", "packages"]
CATALOG_PACKAGE = ["name", "path", "package_digest", "size", "suite", "generation", "sender_sha256",
                   "recipient_sha256"]
CATALOG_SUITES = ["v1", "cnsa2", "slh192"]
CATALOG_PATH = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,63}(?:/[A-Za-z0-9][A-Za-z0-9._-]{0,63}){0,7}")
CATALOG_MAX_SIZE = 16777216


def catalog_pair_fingerprint(ders):
    h = hashlib.sha256(CATALOG_PAIR_DOMAIN)
    for der in ders:
        h.update(len(der).to_bytes(4, "big"))
        h.update(der)
    return "sha256:" + h.hexdigest()


def load_catalog_trust(path, cwd):
    data = read_bytes(os.path.join(cwd, path), "trust file")
    doc = parse_strict(decode_utf8(data))
    if (not _same_members(doc, ["schema", "issuer", "audience", "public_keys", "key_pair_fingerprint"])
            or doc["schema"] != CATALOG_TRUST or not _is_id(doc["issuer"]) or not _is_id(doc["audience"])
            or not _same_members(doc["public_keys"], [ED, ML])):
        refuse("trust file must be exactly an " + CATALOG_TRUST + " record")
    if data != canonical_json(doc).encode("ascii"):
        refuse("trust file is not canonical JSON")
    ders = []
    for alg in (ED, ML):
        der = _decode_b64url(doc["public_keys"][alg], BLU4_ALG[alg]["der"], alg + " public key")
        if der[:len(BLU4_ALG[alg]["prefix"])] != BLU4_ALG[alg]["prefix"]:
            refuse("invalid " + alg + " public key")
        ders.append(der)
    if not ed25519.is_canonical_point(ders[0][12:]) or ed25519.is_small_order(ders[0][12:]):
        refuse("invalid Ed25519 public key")
    fingerprint = catalog_pair_fingerprint(ders)
    if doc["key_pair_fingerprint"] != fingerprint:
        refuse("trust key-pair fingerprint mismatch")
    return {"issuer": doc["issuer"], "audience": doc["audience"], "ders": ders, "fingerprint": fingerprint}


def _check_catalog_statement(s):
    for member in ("issuer", "audience"):
        if not _is_id(s[member]):
            refuse("invalid " + member)
    if not is_digest(s["issuer_key_fingerprint"]):
        refuse("invalid issuer_key_fingerprint")
    if not _is_generation(s["generation"]):
        refuse("invalid generation")
    if (not _is_time(s["issued_at_ms"]) or not _is_time(s["expires_at_ms"])
            or not 0 < s["expires_at_ms"] - s["issued_at_ms"] <= MAX_LIFETIME_MS):
        refuse("invalid validity window")
    packages = s["packages"]
    if not isinstance(packages, list) or not 1 <= len(packages) <= 32:
        refuse("invalid packages")
    names = set()
    for p in packages:
        if not _same_members(p, CATALOG_PACKAGE):
            refuse("invalid package members")
        if not _is_id(p["name"]):
            refuse("invalid package name")
        if p["name"] in names:
            refuse("duplicate package name " + quote(p["name"]))
        names.add(p["name"])
        if not isinstance(p["path"], str) or CATALOG_PATH.fullmatch(p["path"]) is None:
            refuse("invalid package path")
        if type(p["size"]) is not int or not 1 <= p["size"] <= CATALOG_MAX_SIZE:
            refuse("invalid package size")
        if not isinstance(p["suite"], str) or p["suite"] not in CATALOG_SUITES:
            refuse("invalid package suite")
        if not _is_generation(p["generation"]):
            refuse("invalid package generation")
        for member in ("package_digest", "sender_sha256", "recipient_sha256"):
            if not is_digest(p[member]):
                refuse("invalid package " + member)


def verify_catalog_bytes(data, trust, at, min_generation):
    """Rules 1-5 of the catalog contract: bytes, shape, keys, both signatures, audience, time."""
    if len(data) > BLU4_LIMIT:
        refuse("catalog exceeds 32768 bytes")
    envelope = parse_strict(decode_utf8(data))
    if (not _same_members(envelope, ["signatures", "statement"]) or not is_object(envelope["signatures"])
            or not is_object(envelope["statement"])):
        refuse("not a catalog envelope (expected exactly signatures and statement)")
    s = envelope["statement"]
    if s.get("schema") != CATALOG:
        refuse("unsupported catalog schema")
    if not _same_members(s, CATALOG_FIELDS):
        refuse("unexpected or missing statement members")
    _check_catalog_statement(s)
    if data != canonical_json(envelope).encode("ascii"):
        refuse("noncanonical JSON")
    if not _same_members(envelope["signatures"], [ED, ML]):
        refuse("signatures must be exactly Ed25519 and ML-DSA-65")
    if s["issuer"] != trust["issuer"]:
        refuse("catalog issuer does not match the trust record")
    if s["issuer_key_fingerprint"] != trust["fingerprint"]:
        refuse("issuer key fingerprint does not match the trusted pair")
    message = (CATALOG + "\x00").encode("ascii") + canonical_json(s).encode("ascii")
    ed_sig = _decode_b64url(envelope["signatures"][ED], 64, "Ed25519 signature")
    if not ed25519.verify(trust["ders"][0][12:], message, ed_sig):
        refuse("Ed25519 signature does not verify")
    ml_sig = _decode_b64url(envelope["signatures"][ML], 3309, "ML-DSA-65 signature")
    if not _verify_ml_dsa(trust["ders"][1], message, CATALOG.encode("ascii"), ml_sig):
        refuse("ML-DSA-65 signature does not verify")
    if s["audience"] != trust["audience"]:
        refuse("catalog audience does not match the trust record")
    if at < s["issued_at_ms"]:
        refuse("catalog is not yet valid at the given time")
    if at >= s["expires_at_ms"]:
        refuse("catalog expired before the given time")
    if min_generation is not None and s["generation"] < min_generation:
        refuse("generation " + str(s["generation"]) + " is lower than " + str(min_generation))
    return s, "sha256:" + sha256hex(data)


def cmd_catalog(opts, cwd, now_ms):
    trust = load_catalog_trust(opts["trust"], cwd)
    out = ["Trusted catalog issuer " + trust["issuer"] + " " + trust["fingerprint"] + " from " + opts["trust"]]
    name = opts["positional"][0]
    at = opts["at"] if opts["at"] is not None else now_ms
    try:
        try:
            with open(os.path.join(cwd, name), "rb") as fh:
                data = fh.read()
        except OSError:
            refuse("cannot read file")
        s, snapshot = verify_catalog_bytes(data, trust, at, opts["min_generation"])
    except Refusal as error:
        return 1, out + [name + " FAIL | " + str(error), "Verdict FAIL"]
    count = len(s["packages"])
    out.append(name + " PASS | " + CATALOG + " | ed25519+ml-dsa-65 | issuer " + s["issuer"] + " | generation "
               + str(s["generation"]) + " | " + str(count) + (" package" if count == 1 else " packages")
               + " | " + snapshot)
    for p in s["packages"]:
        out.append("Package " + p["name"] + " | " + p["suite"] + " | generation " + str(p["generation"]) + " | "
                   + str(p["size"]) + " bytes | " + p["package_digest"])
    when = "at " + str(opts["at"]) if opts["at"] is not None else "now"
    out.append("Verdict PASS (catalog: both signatures verify under the trusted pair and it is valid " + when + ")")
    return 0, out


# ---------- ATL4S software-patch repair v1 ----------
# docs/research/atl4s-software-patch-v1.md. Same byte rules as the catalog, under this schema's own
# message domain and ML-DSA-65 context. Checks the signed package only: the receiving operator's
# check, the clone and the apply are the receiver's, and the outcome is a client receipt v2.

# Named apart from Lane 187's REPAIR ("predator.repair/v1", a mission chain record) further down this module.
ATL4S_REPAIR = "atlas.repair-package/v1"
ATL4S_REPAIR_TRUST = "atlas.repair-package-trust/v1"
ATL4S_REPAIR_PAIR_DOMAIN = (ATL4S_REPAIR + "/key-pair\x00").encode("ascii")
ATL4S_REPAIR_FIELDS = ["schema", "kind", "issuer", "issuer_key_fingerprint", "audience", "generation", "issued_at_ms",
                 "expires_at_ms", "finding_digest", "target", "patch", "check_digest"]
ATL4S_REPAIR_KINDS = ["software-patch"]
ATL4S_REPAIR_MAX_PATCH = 1048576
ATL4S_REPAIR_LIMIT = 2 * ATL4S_REPAIR_MAX_PATCH
ATL4S_REPAIR_MAX_LIFETIME_MS = 30 * 86400000
ATL4S_REPAIR_COMMIT = re.compile(r"[0-9a-f]{40}|[0-9a-f]{64}")
ATL4S_REPAIR_SEGMENT = re.compile(r"[A-Za-z0-9._+@=,~-]{1,128}")


def _repair_path(v):
    if not isinstance(v, str) or not 1 <= len(v) <= 1024:
        return False
    parts = v.split("/")
    return (all(ATL4S_REPAIR_SEGMENT.fullmatch(p) is not None and p not in (".", "..") for p in parts)
            and parts[0].lower() != ".git" and parts[0] != ".atlas-check")


def repair_pair_fingerprint(ders):
    h = hashlib.sha256(ATL4S_REPAIR_PAIR_DOMAIN)
    for der in ders:
        h.update(len(der).to_bytes(4, "big"))
        h.update(der)
    return "sha256:" + h.hexdigest()


def load_repair_trust(path, cwd):
    data = read_bytes(os.path.join(cwd, path), "trust file")
    doc = parse_strict(decode_utf8(data))
    if (not _same_members(doc, ["schema", "issuer", "audience", "sequence", "public_keys", "key_pair_fingerprint"])
            or doc["schema"] != ATL4S_REPAIR_TRUST or not _is_id(doc["issuer"]) or not _is_id(doc["audience"])
            or type(doc["sequence"]) is not int or not 0 <= doc["sequence"] <= MAX_SAFE
            or not _same_members(doc["public_keys"], [ED, ML])):
        refuse("trust file must be exactly an " + ATL4S_REPAIR_TRUST + " record")
    if data != canonical_json(doc).encode("ascii"):
        refuse("trust file is not canonical JSON")
    ders = []
    for alg in (ED, ML):
        der = _decode_b64url(doc["public_keys"][alg], BLU4_ALG[alg]["der"], alg + " public key")
        if der[:len(BLU4_ALG[alg]["prefix"])] != BLU4_ALG[alg]["prefix"]:
            refuse("invalid " + alg + " public key")
        ders.append(der)
    if not ed25519.is_canonical_point(ders[0][12:]) or ed25519.is_small_order(ders[0][12:]):
        refuse("invalid Ed25519 public key")
    fingerprint = repair_pair_fingerprint(ders)
    if doc["key_pair_fingerprint"] != fingerprint:
        refuse("trust key-pair fingerprint mismatch")
    return {"issuer": doc["issuer"], "audience": doc["audience"], "ders": ders, "fingerprint": fingerprint}


def _check_repair_statement(s):
    if s["kind"] not in ATL4S_REPAIR_KINDS:
        refuse("unsupported repair kind")
    for member in ("issuer", "audience"):
        if not _is_id(s[member]):
            refuse("invalid " + member)
    for member in ("issuer_key_fingerprint", "finding_digest", "check_digest"):
        if not is_digest(s[member]):
            refuse("invalid " + member)
    if not _is_generation(s["generation"]):
        refuse("invalid generation")
    if (not _is_time(s["issued_at_ms"]) or not _is_time(s["expires_at_ms"])
            or not 0 < s["expires_at_ms"] - s["issued_at_ms"] <= ATL4S_REPAIR_MAX_LIFETIME_MS):
        refuse("invalid validity window")
    t = s["target"]
    if (not _same_members(t, ["repository", "commit"]) or not _is_id(t["repository"])
            or not isinstance(t["commit"], str) or ATL4S_REPAIR_COMMIT.fullmatch(t["commit"]) is None):
        refuse("invalid target")
    p = s["patch"]
    if not _same_members(p, ["digest", "size", "files"]) or not is_digest(p["digest"]):
        refuse("invalid patch")
    if type(p["size"]) is not int or not 1 <= p["size"] <= ATL4S_REPAIR_MAX_PATCH:
        refuse("invalid patch size")
    files = p["files"]
    if (not isinstance(files, list) or not 1 <= len(files) <= 64 or not all(_repair_path(f) for f in files)
            or files != sorted(set(files))):
        refuse("invalid patch files")


def verify_repair_bytes(data, trust, at):
    """Bytes, shape, canonical form, issuer pin, both signatures, patch digest, audience, time."""
    if len(data) > ATL4S_REPAIR_LIMIT:
        refuse("repair package exceeds " + str(ATL4S_REPAIR_LIMIT) + " bytes")
    envelope = parse_strict(decode_utf8(data))
    if (not _same_members(envelope, ["patch", "signatures", "statement"]) or not is_object(envelope["signatures"])
            or not is_object(envelope["statement"]) or not isinstance(envelope["patch"], str)):
        refuse("not a repair package (expected exactly patch, signatures and statement)")
    s = envelope["statement"]
    if s.get("schema") != ATL4S_REPAIR:
        refuse("unsupported repair package schema")
    if not _same_members(s, ATL4S_REPAIR_FIELDS):
        refuse("unexpected or missing statement members")
    _check_repair_statement(s)
    if data != canonical_json(envelope).encode("ascii"):
        refuse("noncanonical JSON")
    if not _same_members(envelope["signatures"], [ED, ML]):
        refuse("signatures must be exactly Ed25519 and ML-DSA-65")
    if s["issuer"] != trust["issuer"]:
        refuse("repair issuer does not match the trust record")
    if s["issuer_key_fingerprint"] != trust["fingerprint"]:
        refuse("issuer key fingerprint does not match the trusted pair")
    message = (ATL4S_REPAIR + "\x00").encode("ascii") + canonical_json(s).encode("ascii")
    ed_sig = _decode_b64url(envelope["signatures"][ED], 64, "Ed25519 signature")
    if not ed25519.verify(trust["ders"][0][12:], message, ed_sig):
        refuse("Ed25519 signature does not verify")
    ml_sig = _decode_b64url(envelope["signatures"][ML], 3309, "ML-DSA-65 signature")
    if not _verify_ml_dsa(trust["ders"][1], message, ATL4S_REPAIR.encode("ascii"), ml_sig):
        refuse("ML-DSA-65 signature does not verify")
    try:
        patch = _decode_b64url(envelope["patch"], s["patch"]["size"], "patch")
    except Refusal:
        refuse("patch bytes do not match the signed digest")
    if "sha256:" + sha256hex(patch) != s["patch"]["digest"]:
        refuse("patch bytes do not match the signed digest")
    if s["audience"] != trust["audience"]:
        refuse("repair audience does not match the trust record")
    if at < s["issued_at_ms"]:
        refuse("repair package is not yet valid at the given time")
    if at >= s["expires_at_ms"]:
        refuse("repair package expired before the given time")
    return s, "sha256:" + sha256hex(data)


def cmd_repair(opts, cwd, now_ms):
    trust = load_repair_trust(opts["trust"], cwd)
    out = ["Trusted repair publisher " + trust["issuer"] + " " + trust["fingerprint"] + " from " + opts["trust"]]
    name = opts["positional"][0]
    at = opts["at"] if opts["at"] is not None else now_ms
    try:
        try:
            with open(os.path.join(cwd, name), "rb") as fh:
                data = fh.read()
        except OSError:
            refuse("cannot read file")
        s, digest = verify_repair_bytes(data, trust, at)
    except Refusal as error:
        return 1, out + [name + " FAIL | " + str(error), "Verdict FAIL"]
    out.append(name + " PASS | " + ATL4S_REPAIR + " | " + s["kind"] + " | ed25519+ml-dsa-65 | issuer " + s["issuer"]
               + " | generation " + str(s["generation"]) + " | " + digest)
    out.append("Target " + s["target"]["repository"] + " @ " + s["target"]["commit"] + " | patch "
               + str(s["patch"]["size"]) + " bytes " + s["patch"]["digest"] + " | files " + ", ".join(s["patch"]["files"]))
    out.append("Finding " + s["finding_digest"] + " | check " + s["check_digest"])
    when = "at " + str(opts["at"]) if opts["at"] is not None else "now"
    out.append("Verdict PASS (repair package: both signatures verify under the trusted pair, the patch matches"
               " its signed digest and it is valid " + when + ")")
    return 0, out


# ---------- ATL4S delivery package, field check (Lane 160) ----------
# docs/research/atl4s-field-arrival-v1.md. The package and trust file are the merged AETHER-ATLAS
# formats (aether_atlas/delivery/package.py); the rules below follow verify_package() in its order.

DELIVERY = "atlas.delivery/v1"
DELIVERY_POLICY = "atlas.delivery-local-policy/v1"
DELIVERY_OPERATION = "verify-release-zip-sha256/v1"
DELIVERY_PLAN = "atlas.delivery-plan/v1"
DELIVERY_RESULT = "atlas.delivery-result/v1"
DELIVERY_ARRIVAL = "atlas.delivery-arrival/v1"
DELIVERY_LIMIT = 65536
ARRIVAL_LIMIT = 4096
DELIVERY_MAX_ARCHIVE = 2 * 16777216 + 65536
DELIVERY_MAX_TIME = 253402300800
DELIVERY_MANIFEST = ["schema", "operation", "audience", "evidence_kind", "capability_id", "capability_revision",
                     "trust_receipt", "source_verifier", "expected_files", "expires_at", "max_archive_bytes"]
DELIVERY_POLICY_FIELDS = ["schema", "audience", "evidence_kind", "expires_at", "max_archive_bytes", "revoked_revisions"]
DELIVERY_ORIGINS = ["historical", "synthetic"]
ATLAS_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._:@/-]{0,159}")
RELEASE_NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,95}")
DEVICE_NAME = re.compile(r"(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])", re.IGNORECASE)
ARRIVAL_FIELDS = ["schema", "checked_at_ms", "checker", "verdict", "reason", "site", "package_digest",
                  "trust_digest", "key_fingerprint", "capability_revision"]
ARRIVAL_CHECKER = re.compile(r"predator-field-check [0-9a-f]{40}(?:\+dirty)?")
SHELL_SAFE = re.compile(r"[A-Za-z0-9_./@:=+-]+")


def shell_quote(arg):
    return arg if SHELL_SAFE.fullmatch(arg) else "'" + arg.replace("'", "'\\''") + "'"


def iso_seconds(s):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(s))


def _atlas_id(v):
    return isinstance(v, str) and ATLAS_ID.fullmatch(v) is not None


def _atlas_time(v):
    return type(v) is int and 0 < v < DELIVERY_MAX_TIME


def _archive_limit(v):
    return type(v) is int and 1 <= v <= DELIVERY_MAX_ARCHIVE


def _canonical_record(data, what):
    if data != canonical_json(parse_strict(decode_utf8(data))).encode("ascii"):
        refuse(what + " is not canonical JSON")


def _check_release_files(files):
    if not is_object(files) or len(files) != 2:
        refuse("invalid expected_files")
    for name, pin in files.items():
        if (RELEASE_NAME.fullmatch(name) is None or name.endswith(".")
                or DEVICE_NAME.fullmatch(name.split(".")[0]) is not None or not is_digest(pin)):
            refuse("invalid expected_files")
    if len({name.lower() for name in files}) != len(files):
        refuse("invalid expected_files")


def load_delivery_package(data):
    if len(data) > DELIVERY_LIMIT:
        refuse("package is larger than 65536 bytes")
    record = parse_strict(decode_utf8(data))
    if not _same_members(record, ["manifest", "signature"]) or not is_object(record["manifest"]):
        refuse("not an " + DELIVERY + " package (expected exactly manifest and signature)")
    m = record["manifest"]
    if not _same_members(m, DELIVERY_MANIFEST):
        refuse("package manifest has missing or unexpected members")
    if m["schema"] != DELIVERY or m["operation"] != DELIVERY_OPERATION:
        refuse("unsupported package schema or operation")
    for member in ("capability_id", "audience"):
        if not _atlas_id(m[member]):
            refuse("invalid " + member)
    if m["evidence_kind"] not in DELIVERY_ORIGINS:
        refuse("invalid evidence_kind")
    for member in ("capability_revision", "trust_receipt", "source_verifier"):
        if not is_digest(m[member]):
            refuse("invalid " + member)
    _check_release_files(m["expected_files"])
    if not _atlas_time(m["expires_at"]):
        refuse("invalid expires_at")
    if not _archive_limit(m["max_archive_bytes"]):
        refuse("invalid max_archive_bytes")
    if not isinstance(record["signature"], str) or re.fullmatch(r"[0-9a-f]{128}", record["signature"]) is None:
        refuse("invalid signature encoding")
    _canonical_record(data, "package")
    return record


def load_delivery_policy(data):
    if len(data) > DELIVERY_LIMIT:
        refuse("trust file is larger than 65536 bytes")
    p = parse_strict(decode_utf8(data))
    if not _same_members(p, DELIVERY_POLICY_FIELDS) or p["schema"] != DELIVERY_POLICY:
        refuse("not an " + DELIVERY_POLICY + " trust file")
    if not _atlas_id(p["audience"]):
        refuse("invalid site in the trust file")
    if p["evidence_kind"] not in DELIVERY_ORIGINS:
        refuse("invalid evidence_kind in the trust file")
    if not _atlas_time(p["expires_at"]):
        refuse("invalid expires_at in the trust file")
    if not _archive_limit(p["max_archive_bytes"]):
        refuse("invalid max_archive_bytes in the trust file")
    if not isinstance(p["revoked_revisions"], list) or not all(is_digest(r) for r in p["revoked_revisions"]):
        refuse("invalid revoked_revisions in the trust file")
    _canonical_record(data, "trust file")
    return p


def verify_delivery(record, policy, key, at_ms):
    """verify_package() in AETHER-ATLAS, rule for rule and in its order."""
    m = record["manifest"]
    message = canonical_json(m).encode("ascii")
    if not ed25519.verify(key["raw"], message, bytes.fromhex(record["signature"])):
        refuse("the package signature does not verify under the trusted key")
    now = at_ms // 1000
    if not now < policy["expires_at"]:
        refuse("the trust file expired at " + iso_seconds(policy["expires_at"]))
    if not now < m["expires_at"]:
        refuse("the package expired at " + iso_seconds(m["expires_at"]))
    if m["audience"] != policy["audience"]:
        refuse("the package is for site " + quote(m["audience"]) + "; this trust file is for site "
               + quote(policy["audience"]))
    if m["evidence_kind"] != policy["evidence_kind"]:
        refuse("the package carries " + m["evidence_kind"] + " evidence; this trust file accepts "
               + policy["evidence_kind"])
    if m["capability_revision"] in policy["revoked_revisions"]:
        refuse("the trust file revokes this package's capability revision")


def _json_digest(value):
    return "sha256:" + sha256hex(canonical_json(value).encode("ascii"))


def check_delivery_result(data, manifest, package_digest, policy_digest):
    if len(data) > DELIVERY_LIMIT:
        refuse("retest record is larger than 65536 bytes")
    r = parse_strict(decode_utf8(data))
    fields = ["schema", "operation", "capability_revision", "plan", "status", "comparisons", "result_digest"]
    if not _same_members(r, fields) or r["schema"] != DELIVERY_RESULT or r["operation"] != DELIVERY_OPERATION:
        refuse("not an " + DELIVERY_RESULT + " record")
    plan = r["plan"]
    plan_fields = ["schema", "operation", "package_digest", "policy_digest", "target_digest", "file_sizes", "plan_digest"]
    if not _same_members(plan, plan_fields) or plan["schema"] != DELIVERY_PLAN or plan["operation"] != DELIVERY_OPERATION:
        refuse("the retest record holds no " + DELIVERY_PLAN + " plan")
    names = sorted(manifest["expected_files"])
    sizes = plan["file_sizes"]
    if (not all(is_digest(plan[k]) for k in ("package_digest", "policy_digest", "target_digest", "plan_digest"))
            or not is_object(sizes) or sorted(sizes) != names
            or not all(type(v) is int and 0 <= v <= 16777216 for v in sizes.values())):
        refuse("the retest plan is malformed")
    if plan["plan_digest"] != _json_digest({k: v for k, v in plan.items() if k != "plan_digest"}):
        refuse("the retest plan digest does not match its contents")
    if plan["package_digest"] != package_digest:
        refuse("the retest was run on a different package")
    if plan["policy_digest"] != policy_digest:
        refuse("the retest was run under a different trust file")
    if r["capability_revision"] != manifest["capability_revision"]:
        refuse("the retest names a different capability revision")
    comparisons = r["comparisons"]
    if not isinstance(comparisons, list) or [c.get("file") if is_object(c) else None for c in comparisons] != names:
        refuse("the retest does not compare exactly the package's files")
    for c in comparisons:
        if (not _same_members(c, ["file", "expected", "observed", "matches"]) or not is_digest(c["observed"])
                or c["expected"] != manifest["expected_files"][c["file"]]
                or c["matches"] is not (c["observed"] == c["expected"])):
            refuse("the retest comparison for " + quote(c["file"]) + " is inconsistent")
    if r["status"] != ("MATCH" if all(c["matches"] for c in comparisons) else "MISMATCH"):
        refuse("the retest status does not follow from its comparisons")
    if r["result_digest"] != _json_digest({k: v for k, v in r.items() if k != "result_digest"}):
        refuse("the retest result digest does not match its contents")
    return r


def load_arrival(data):
    if len(data) > ARRIVAL_LIMIT:
        refuse("arrival receipt is larger than 4096 bytes")
    a = parse_strict(decode_utf8(data))
    if not _same_members(a, ARRIVAL_FIELDS) or a["schema"] != DELIVERY_ARRIVAL:
        refuse("not an " + DELIVERY_ARRIVAL + " receipt")
    ok = (_is_time(a["checked_at_ms"]) and isinstance(a["checker"], str)
          and ARRIVAL_CHECKER.fullmatch(a["checker"]) is not None and a["verdict"] in ("accepted", "refused")
          and (a["site"] is None or _atlas_id(a["site"]))
          and all(_is_digest_or_null(a[k]) for k in ("package_digest", "trust_digest", "key_fingerprint",
                                                    "capability_revision")))
    if a["verdict"] == "accepted":
        ok = ok and a["reason"] is None
    else:
        ok = ok and isinstance(a["reason"], str) and 0 < len(a["reason"]) <= 512 and all(" " <= ch <= "~" for ch in a["reason"])
    if not ok:
        refuse("arrival receipt has an invalid member")
    _canonical_record(data, "arrival receipt")
    return a


def _delivery_kind(data):
    try:
        doc = parse_loose(decode_utf8(data))
    except Refusal:
        return None
    if is_object(doc) and doc.get("schema") == DELIVERY_ARRIVAL:
        return "arrival"
    if is_object(doc) and doc.get("schema") == DELIVERY_RESULT:
        return "result"
    return None


def cmd_delivery(opts, cwd, now_ms):
    package_name, policy_name, key_name = opts["positional"][0], opts["trust"], opts["trusted_key"]
    extras = {}
    for name in opts["positional"][1:]:
        data = read_bytes(os.path.join(cwd, name), name)
        kind = _delivery_kind(data)
        if kind is None:
            refuse(name + " is neither an arrival receipt nor a retest record")
        if kind in extras:
            refuse("give at most one arrival receipt and one retest record")
        extras[kind] = (name, data)
    arrival = None
    if "arrival" in extras:
        try:
            arrival = load_arrival(extras["arrival"][1])
        except Refusal as error:
            return 1, ["Arrival " + extras["arrival"][0] + " FAIL | " + str(error), "Verdict FAIL"]
    at = opts["at"] if opts["at"] is not None else arrival["checked_at_ms"] if arrival else now_ms
    seen = {"site": None, "package_digest": None, "trust_digest": None, "key_fingerprint": None,
            "capability_revision": None}
    out = []
    reason = None
    record = policy = None
    try:
        try:
            policy_data = read_bytes(os.path.join(cwd, policy_name), "trust file")
            seen["trust_digest"] = "sha256:" + sha256hex(policy_data)
            policy = load_delivery_policy(policy_data)
            seen["site"] = policy["audience"]
        except Refusal as error:
            out.append("Trust " + policy_name + " FAIL | " + str(error))
            raise
        out.append("Trust " + policy_name + " | site " + policy["audience"] + " | " + seen["trust_digest"])
        try:
            key = key_from_pem(decode_utf8(read_bytes(os.path.join(cwd, key_name), "trusted key file")))
            seen["key_fingerprint"] = key["fingerprint"]
        except Refusal as error:
            out.append("Key " + key_name + " FAIL | " + str(error))
            raise
        out.append("Key " + key_name + " | " + key["fingerprint"])
        try:
            data = read_bytes(os.path.join(cwd, package_name), "package")
            seen["package_digest"] = "sha256:" + sha256hex(data)
            record = load_delivery_package(data)
            seen["capability_revision"] = record["manifest"]["capability_revision"]
            verify_delivery(record, policy, key, at)
        except Refusal as error:
            out.append(package_name + " FAIL | " + str(error))
            raise
    except Refusal as error:
        reason = str(error)
    ok = reason is None
    if ok:
        m = record["manifest"]
        out.append(package_name + " PASS | " + DELIVERY + " | ed25519 | site " + m["audience"] + " | capability "
                   + m["capability_id"] + " | revision " + m["capability_revision"] + " | " + seen["package_digest"])
        for name in sorted(m["expected_files"]):
            out.append("File " + name + " | " + m["expected_files"][name])
    if arrival is not None:
        mine = dict(seen, verdict="accepted" if ok else "refused", reason=reason)
        differ = [k for k in ARRIVAL_FIELDS[3:] if arrival[k] != mine[k]]
        name = extras["arrival"][0]
        if differ:
            out.append("Arrival " + name + " FAIL | its " + differ[0] + " differs from this check")
            ok = False
        else:
            out.append("Arrival " + name + " MATCH | " + arrival["verdict"] + " at " + str(arrival["checked_at_ms"])
                       + " | sha256:" + sha256hex(extras["arrival"][1]))
    if "result" in extras:
        name = extras["result"][0]
        if record is None or policy is None or reason is not None:
            out.append("Retest " + name + " FAIL | not checked, because the package was refused")
            ok = False
        else:
            try:
                r = check_delivery_result(extras["result"][1], record["manifest"], seen["package_digest"],
                                          seen["trust_digest"])
                out.append("Retest " + name + " | " + r["status"] + " | bound to this package and trust file | target "
                           + r["plan"]["target_digest"] + " | result " + r["result_digest"])
            except Refusal as error:
                out.append("Retest " + name + " FAIL | " + str(error))
                ok = False
    if ok:
        # Only a delivery that passed every check gets the commands that apply it.
        base = " ".join(shell_quote(a) for a in [package_name, "--policy", policy_name, "--key", key_name])
        out.append("Apply 1 | atlas-delivery plan " + base + " --target RELEASE_ARCHIVE")
        out.append("Apply 2 | atlas-delivery check " + base + " --target RELEASE_ARCHIVE --approve-plan PLAN_DIGEST")
        out.append("Verdict PASS (delivery: genuine under the trusted key and for site " + policy["audience"]
                   + " at " + iso_seconds(at // 1000) + ")")
    else:
        out.append("Verdict FAIL")
    return (0 if ok else 1), out


# ---------- commands ----------

def cmd_receipt(opts, cwd):
    trust = load_trust(opts, cwd)
    out = [trust_line(trust["source"], trust)]
    name = opts["positional"][0]
    try:
        with open(os.path.join(cwd, name), "rb") as fh:
            data = fh.read()
    except OSError:
        out += [name + " FAIL | cannot read file", "Verdict FAIL"]
        return 1, out
    r = verify_receipt_bytes(data, trust, opts["legacy"])
    out.append(pass_line(name, r) if r["ok"] else name + " FAIL | " + r["reason"])
    out.append(PASS_NOTE if r["ok"] else "Verdict FAIL")
    return (0 if r["ok"] else 1), out


# A mission's chain (Lane 181, docs/research/r4d-mission-records-v1.md) keeps each record beside its link:
# NNNN.json next to NNNN.link.json. For those chains the record files are opened and checked against the digest
# each link signed, so a record edited after signing fails here, not only when coverage is rebuilt.
MISSION_CHAIN_PREFIX = "predator-mission/"
LINK_SUFFIX = ".link.json"


def mission_chain_records(names, results, cwd, problems, notes):
    checked = 0
    seen = []   # (subject, record, digest) of every earlier link whose record matched its digest
    for i, (name, r) in enumerate(zip(names, results)):
        if not name.endswith(LINK_SUFFIX):
            problems.append("link %d: a mission chain link is named NNNN.link.json, beside its record NNNN.json" % i)
            continue
        record = name[:-len(LINK_SUFFIX)] + ".json"
        try:
            with open(os.path.join(cwd, record), "rb") as fh:
                data = fh.read()
        except OSError:
            problems.append("link %d: record %s is missing" % (i, record))
            continue
        try:
            value = parse_strict(decode_utf8(data))
        except Refusal as error:
            problems.append("link %d: record %s cannot be read (%s)" % (i, record, error))
            continue
        if "sha256:" + sha256hex(canonical_json(value).encode("utf-8")) != r["statement"]["payload_digest"]:
            problems.append("link %d: record %s does not match the digest its link signed (changed after signing)"
                            % (i, record))
            continue
        checked += 1
        study_record(i, r["statement"], value, results, problems, notes, seen)
        seen.append((r["statement"].get("subject"), value, r["statement"]["payload_digest"]))
    return checked


# The OSS repair study's records (docs/research/r4d-registered-check-v1.md). A link whose subject names one of them
# has its record's shape checked here, and the records it rests on, so a record re-signed with a claim its own
# members do not support fails, as well as one changed after signing.
STUDY_DIGEST = re.compile(r"sha256:[0-9a-f]{64}\Z")
STUDY_SHA = re.compile(r"[0-9a-f]{40}\Z")
STUDY_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}\Z")
STUDY_REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+\Z")
REGISTERED_CHECK = "predator.registered-check/v1"
REGISTERED_FIELDS = sorted(["at_ms", "commit", "mission_digest", "mission_id", "repo", "result", "schema",
                            "target_digest", "target_id", "tree"])
CHECK_RESULT_FIELDS = ["build_digest", "build_exits", "build_output_digest", "program_digest", "runs",
                       "source_digest", "verdict"]
CHECK_VERDICTS = ["red", "green", "broken", "unbuilt"]


def study_int(v, hi):
    return type(v) is int and 0 <= v <= hi


def study_digest(v):
    return type(v) is str and STUDY_DIGEST.fullmatch(v) is not None


def check_result_problem(r):
    """None when a registered check's result keeps its rules; otherwise the first rule it breaks."""
    if type(r) is not dict or sorted(r) != CHECK_RESULT_FIELDS:
        return "a check result has " + ", ".join(CHECK_RESULT_FIELDS)
    for k in ("source_digest", "build_digest", "build_output_digest"):
        if not study_digest(r[k]):
            return k + " is a digest"
    be = r["build_exits"]
    if (type(be) is not list or not be or len(be) > 16 or not all(study_int(x, 255) for x in be)
            or any(x != 0 for x in be[:-1])):
        return "build_exits are the steps that ran; only the last may be non-zero"
    if r["program_digest"] is not None and not study_digest(r["program_digest"]):
        return "program_digest is null or a digest"
    runs = r["runs"]
    if (type(runs) is not list or len(runs) > 32
            or not all(type(x) is dict and sorted(x) == ["exit_code", "output_digest"] and study_int(x["exit_code"], 255)
                       and study_digest(x["output_digest"]) for x in runs)):
        return "runs is a list of {exit_code, output_digest}"
    if r["verdict"] not in CHECK_VERDICTS:
        return "verdict is red, green, broken or unbuilt"
    built = be[-1] == 0 and r["program_digest"] is not None
    if (r["verdict"] == "unbuilt") != (not built):
        return "unbuilt exactly when a build step failed or no program was built"
    if (r["verdict"] == "unbuilt") != (not runs):
        return "a built check runs at least once, and an unbuilt one never"
    return None


def registered_check_problem(st, value, results):
    mission_id = st["chain_id"][len(MISSION_CHAIN_PREFIX):]
    if type(value) is not dict or value.get("schema") != REGISTERED_CHECK or sorted(value) != REGISTERED_FIELDS:
        return "not a " + REGISTERED_CHECK + " with " + ", ".join(REGISTERED_FIELDS)
    if value["mission_id"] != mission_id or value["mission_digest"] != results[0]["statement"]["payload_digest"]:
        return "names another mission than link 0"
    if value["target_id"] != st["subject"][len("registered-check/"):] or not STUDY_ID.fullmatch(str(value["target_id"])):
        return "target_id differs from its link's subject"
    if not study_digest(value["target_digest"]):
        return "target_digest is a digest"
    if (type(value["repo"]) is not str or not STUDY_REPO.fullmatch(value["repo"])
            or type(value["commit"]) is not str or not STUDY_SHA.fullmatch(value["commit"])
            or type(value["tree"]) is not str or not STUDY_SHA.fullmatch(value["tree"])):
        return "names the repo, the full commit and that commit's tree"
    if not study_int(value["at_ms"], 2 ** 53 - 1):
        return "at_ms is a whole number"
    return check_result_problem(value["result"])


REPAIR = "predator.repair/v1"
REPAIR_FIELDS = sorted(["at_ms", "chain_id", "check_after", "check_before", "commit", "files", "finding_id",
                        "functions", "mission_digest", "mission_id", "native_check_digest", "node_id", "outcome",
                        "patch_digest", "reason", "registered_check_digest", "repo", "schema", "suite_after",
                        "suite_before", "target_digest", "target_id"])
STUDY_PATH = re.compile(r"[A-Za-z0-9_.@+-][A-Za-z0-9_.@+/-]{0,255}\Z")
STUDY_NAME = re.compile(r"[A-Za-z_][A-Za-z0-9_]{0,127}\Z")


def suite_problem(u, what):
    if (type(u) is not dict or sorted(u) != ["command_digest", "exits", "output_digest"]
            or not study_digest(u["command_digest"]) or not study_digest(u["output_digest"])
            or type(u["exits"]) is not list or not u["exits"] or len(u["exits"]) > 16
            or not all(study_int(x, 255) for x in u["exits"])):
        return what + " is {command_digest, exits, output_digest}"
    return None


def repair_outcome(v):
    """(outcome, reason) as the record's own checks and suite give it (docs/research/r4d-repair-v1.md)."""
    if v["check_before"]["verdict"] != "red":
        return "failed", "not_red_before"
    if v["check_after"] is None:
        return "failed", "not_applied"
    after = v["check_after"]["verdict"]
    if after != "green":
        return "failed", {"unbuilt": "unbuilt_after", "red": "still_red", "broken": "broken_after"}[after]
    if v["suite_before"] is None:
        return "failed", "no_suite"
    if [x == 0 for x in v["suite_before"]["exits"]] != [x == 0 for x in v["suite_after"]["exits"]]:
        return "failed", "suite_changed"
    return "repaired", None


def repair_problem(st, v, results, seen):
    mission_id = st["chain_id"][len(MISSION_CHAIN_PREFIX):]
    if type(v) is not dict or v.get("schema") != REPAIR or sorted(v) != REPAIR_FIELDS:
        return "not a " + REPAIR + " with " + ", ".join(REPAIR_FIELDS)
    if v["mission_id"] != mission_id or v["mission_digest"] != results[0]["statement"]["payload_digest"]:
        return "names another mission than link 0"
    if v["chain_id"] != st["subject"][len("repair/"):]:
        return "chain_id differs from its link's subject"
    if not all(type(v[k]) is str and STUDY_ID.fullmatch(v[k]) for k in ("node_id", "finding_id", "target_id")):
        return "names the node, the finding and the target"
    if not all(study_digest(v[k]) for k in ("native_check_digest", "registered_check_digest", "target_digest",
                                            "patch_digest")):
        return "native_check_digest, registered_check_digest, target_digest and patch_digest are digests"
    if (type(v["repo"]) is not str or not STUDY_REPO.fullmatch(v["repo"])
            or type(v["commit"]) is not str or not STUDY_SHA.fullmatch(v["commit"])):
        return "names the repo and the full pinned commit"
    if not study_int(v["at_ms"], 2 ** 53 - 1):
        return "at_ms is a whole number"
    native = [x for x in seen if x[2] == v["native_check_digest"]]
    if (not native or native[0][0] != "native-check/" + v["chain_id"] or type(native[0][1]) is not dict
            or not (type(native[0][1].get("exit_code")) is int and native[0][1]["exit_code"] == 0)
            or native[0][1].get("node_id") != v["node_id"]
            or native[0][1].get("finding_id") != v["finding_id"]):
        return "does not rest on a passing native check for its chain, node and finding earlier in this chain"
    regd = [x for x in seen if x[2] == v["registered_check_digest"]]
    if (not regd or type(regd[0][0]) is not str or not regd[0][0].startswith("registered-check/")
            or type(regd[0][1]) is not dict or regd[0][1].get("target_id") != v["target_id"]
            or regd[0][1].get("target_digest") != v["target_digest"] or regd[0][1].get("commit") != v["commit"]
            or not isinstance(regd[0][1].get("result"), dict) or regd[0][1]["result"].get("verdict") != "red"):
        return "does not rest on the red registered check of its target earlier in this chain"
    files = v["files"]
    if (type(files) is not list or len(files) > 64
            or not all(type(f) is dict and sorted(f) == ["after", "before", "path"] and type(f["path"]) is str
                       and STUDY_PATH.fullmatch(f["path"]) and ".." not in f["path"].split("/")
                       and all(f[k] is None or study_digest(f[k]) for k in ("before", "after"))
                       and (f["before"] is not None or f["after"] is not None) for f in files)
            or [f["path"] for f in files] != sorted(set(f["path"] for f in files))):
        return "files is a list of {path, before, after}, sorted by path"
    paths = set(f["path"] for f in files)
    fn = v["functions"]
    if (type(fn) is not list or len(fn) > 128
            or not all(type(f) is dict and sorted(f) == ["name", "path"] and f["path"] in paths
                       and type(f["name"]) is str and STUDY_NAME.fullmatch(f["name"]) for f in fn)
            or [(f["path"], f["name"]) for f in fn] != sorted(set((f["path"], f["name"]) for f in fn))):
        return "functions is a sorted list of {path, name} in the files changed"
    why = check_result_problem(v["check_before"])
    if why:
        return "check_before: " + why
    applied = v["check_after"] is not None
    if applied:
        why = check_result_problem(v["check_after"])
        if why:
            return "check_after: " + why
    if applied != bool(files):
        return "a patch that applied names the files it changed, and one that did not names none"
    for k in ("suite_before", "suite_after"):
        if v[k] is not None:
            why = suite_problem(v[k], k)
            if why:
                return why
    if (v["suite_after"] is not None) != (applied and v["suite_before"] is not None):
        return "the suite runs after the patch exactly when it ran before and the patch applied"
    if v["suite_after"] is not None and (len(v["suite_after"]["exits"]) != len(v["suite_before"]["exits"])
                                         or v["suite_after"]["command_digest"] != v["suite_before"]["command_digest"]):
        return "the suite after is the suite before"
    if [v["outcome"], v["reason"]] != list(repair_outcome(v)):
        return "the outcome is not the one the record's checks and suite give"
    return None


def study_record(i, st, value, results, problems, notes, seen):
    subject = st.get("subject")
    if type(subject) is not str:
        return
    if subject.startswith("repair/"):
        why = repair_problem(st, value, results, seen)
        if why:
            problems.append("link %d: repair breaks its format (%s)" % (i, why))
            return
        said = ("repaired: check red to green, suite as before" if value["outcome"] == "repaired"
                else "failed attempt: " + value["reason"])
        notes.append("Repair PASS | %s | %s | patch %s" % (quote(value["chain_id"]), said, value["patch_digest"][:19]))
        return
    if type(value) is dict and value.get("schema") == REPAIR:
        problems.append("link %d: a repair is linked as repair/<chain_id>" % i)
        return
    if subject.startswith("registered-check/"):
        why = registered_check_problem(st, value, results)
        if why:
            problems.append("link %d: registered check breaks its format (%s)" % (i, why))
            return
        n = len(value["result"]["runs"])
        notes.append("Registered check PASS | %s | %s at %s | %d run%s"
                     % (quote(value["target_id"]), value["result"]["verdict"], value["commit"][:12], n,
                        "" if n == 1 else "s"))
    elif type(value) is dict and value.get("schema") == REGISTERED_CHECK:
        problems.append("link %d: a registered check is linked as registered-check/<target_id>" % i)


# R4D-P1 scan chains (docs/research/r4d-scan-records-v1.md). A chain whose id starts with predator-scan/ holds the
# pre-engagement scanner's records: link 0 is the signed mission record, every later link carries one
# predator.scan-result/v1 or the predator.scan-sweep/v1 that closes a sweep. Each record is opened beside its link,
# held to its format, and the chain must end in a sweep record, so a record that was changed, removed, re-signed
# with a claim its own members do not support, or cut off the end fails here.
SCAN_CHAIN_PREFIX = "predator-scan/"
SCAN_RESULT = "predator.scan-result/v1"
SCAN_SWEEP = "predator.scan-sweep/v1"
SCAN_CORE = ["check_id", "check_version", "system", "asset_id", "inputs", "baseline_digest", "answer",
             "differences", "reason", "settle", "fresh_until_ms"]
SCAN_RESULT_FIELDS = sorted(SCAN_CORE + ["schema", "mission_id", "mission_digest", "as_of_ms", "result_digest",
                                         "cached_from"])
SCAN_SWEEP_FIELDS = sorted(["schema", "mission_id", "mission_digest", "sweep", "pool_digest", "registry_digest",
                            "authorization_digest", "as_of_ms", "ended", "results", "skipped", "uncovered",
                            "counts"])
SCAN_COUNTS = sorted(["checks", "ran", "cached", "skipped", "matches", "differs", "cannot_tell", "artifacts",
                      "artifacts_covered"])
SCAN_ANSWERS = ["matches", "differs", "cannot_tell"]
SCAN_SKIPS = ["no_artifact_of_its_kinds", "stopped"]
SCAN_MAX = 2 ** 53 - 1
SCAN_CHECK = re.compile(r"r4d\.[a-z][a-z0-9-]{0,47}\Z")
SCAN_KIND = re.compile(r"[a-z][a-z0-9]{0,31}\.[a-z][a-z0-9-]{0,31}\Z")
SCAN_WORD = re.compile(r"[a-z][a-z0-9_.-]{0,63}\Z")
SCAN_NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}\Z")
SCAN_SUBJECT = re.compile(r"(component|file|account-class):[a-z][a-z0-9-]{0,63}\Z")
SCAN_REF = re.compile(r"[A-Za-z0-9_.:-]{1,128}\Z")
SCAN_FIELD = re.compile(r"[a-z][a-z0-9.:\[\]{}_-]{0,95}\Z")
SCAN_QUOTED = re.compile(r"(?:[ !#$&-\[\]-~]|%[0-9A-F]{2}){0,96}\Z")
SCAN_TAGS = [("capec", re.compile(r"CAPEC-[0-9]{1,5}\Z")), ("cwe", re.compile(r"CWE-[0-9]{1,5}\Z")),
             ("mitre", re.compile(r"(?:AML\.)?T[0-9]{4}(?:\.[0-9]{3})?\Z"))]


def scan_keys(v, keys):
    return type(v) is dict and sorted(v) == keys


def scan_str(v, pattern):
    return type(v) is str and pattern.match(v) is not None


def scan_text(v, limit):
    return (type(v) is str and 0 < len(v) <= limit and v.strip(" ") != ""
            and all(0x20 <= ord(c) <= 0x7E and c not in '"\\' for c in v))


def scan_rising(values):
    return all(a < b for a, b in zip(values, values[1:]))


def scan_digest(value):
    return "sha256:" + sha256hex(canonical_json(value).encode("utf-8"))


def scan_where(w):
    if not scan_keys(w, ["at", "index", "name", "quoted"]) or not scan_str(w["at"], SCAN_WORD):
        return False
    if w["index"] is not None and not study_int(w["index"], SCAN_MAX):
        return False
    if w["name"] is not None and not scan_str(w["name"], SCAN_NAME):
        return False
    q = w["quoted"]
    return q is None or (scan_keys(q, ["source_field", "text", "text_digest", "truncated"])
                         and scan_str(q["source_field"], SCAN_FIELD) and type(q["text"]) is str
                         and len(q["text"]) <= 96 and SCAN_QUOTED.match(q["text"]) is not None
                         and study_digest(q["text_digest"]) and type(q["truncated"]) is bool)


def scan_difference(d):
    if (not scan_keys(d, ["kind", "more", "subject", "tags", "where"]) or not scan_str(d["kind"], SCAN_WORD)
            or not scan_str(d["subject"], SCAN_SUBJECT) or not study_int(d["more"], SCAN_MAX)
            or type(d["where"]) is not list or len(d["where"]) > 16 or not all(scan_where(w) for w in d["where"])
            or not scan_keys(d["tags"], ["capec", "cwe", "mitre"])):
        return False
    for name, pattern in SCAN_TAGS:
        ids = d["tags"][name]
        if (type(ids) is not list or len(ids) > 32 or not all(scan_str(x, pattern) for x in ids)
                or not scan_rising(ids)):
            return False
    return True


def scan_result_problem(st, v, mission_id, mission_digest, ran):
    """None when a scan result keeps its rules; otherwise the first rule it breaks."""
    if not scan_keys(v, SCAN_RESULT_FIELDS) or v["schema"] != SCAN_RESULT:
        return "not a " + SCAN_RESULT + " with " + ", ".join(SCAN_RESULT_FIELDS)
    if v["mission_id"] != mission_id or v["mission_digest"] != mission_digest:
        return "names another mission than link 0"
    if (not scan_str(v["check_id"], SCAN_CHECK) or not scan_str(v["asset_id"], STUDY_ID)
            or st["subject"] != "scan-result/" + v["check_id"] + "/" + v["asset_id"]):
        return "check_id and asset_id differ from its link's subject"
    if not study_int(v["check_version"], 65535) or v["check_version"] < 1 or not scan_str(v["system"], SCAN_WORD):
        return "names its check version and system"
    inputs = v["inputs"]
    if (type(inputs) is not list or len(inputs) > 16
            or not all(scan_keys(x, ["digest", "id", "kind", "role"]) and scan_str(x["kind"], SCAN_KIND)
                       and x["role"] in ("export", "baseline") and scan_str(x["id"], SCAN_REF)
                       and study_digest(x["digest"]) for x in inputs)
            or not scan_rising([x["kind"] for x in inputs])):
        return "inputs is a list of {kind, role, id, digest}, sorted by kind"
    if v["answer"] not in SCAN_ANSWERS:
        return "answer is matches, differs or cannot_tell"
    diffs = v["differences"]
    if (type(diffs) is not list or len(diffs) > 64 or not all(scan_difference(d) for d in diffs)
            or not scan_rising([d["kind"] for d in diffs])):
        return "differences is a list of {kind, subject, where, more, tags}, sorted by kind"
    if (v["answer"] == "differs") != bool(diffs):
        return "differs names at least one difference, and no other answer names any"
    if v["answer"] == "cannot_tell":
        if not scan_str(v["reason"], SCAN_WORD) or not scan_text(v["settle"], 256):
            return "cannot_tell carries a reason and a settle line, and no other answer does"
    elif v["reason"] is not None or v["settle"] is not None:
        return "cannot_tell carries a reason and a settle line, and no other answer does"
    fresh = v["fresh_until_ms"]
    if (not study_int(v["as_of_ms"], SCAN_MAX) or (fresh is not None and not study_int(fresh, SCAN_MAX))
            or (v["answer"] != "cannot_tell" and (not inputs or fresh is None or not v["as_of_ms"] < fresh))):
        return "matches and differs rest on inputs that were read and lapse after as_of_ms"
    if v["cached_from"] is not None and not study_digest(v["cached_from"]):
        return "cached_from is null or a digest"
    pairs = [[x["kind"], x["digest"]] for x in inputs if x["role"] == "baseline"]
    if v["baseline_digest"] != (scan_digest(pairs) if pairs else None):
        return "baseline_digest is not the digest of the baseline inputs"
    if v["result_digest"] != scan_digest(dict((k, v[k]) for k in SCAN_CORE)):
        return "result_digest is not the digest of this record's result"
    if v["cached_from"] is not None and ran.get(v["cached_from"]) != v["result_digest"]:
        return "cached_from names an earlier result of this chain that ran, with the same result digest"
    return None


def scan_sweep_problem(v, mission_id, mission_digest, since, sweeps):
    """None when a sweep record keeps its rules; otherwise the first rule it breaks."""
    if not scan_keys(v, SCAN_SWEEP_FIELDS) or v["schema"] != SCAN_SWEEP:
        return "not a " + SCAN_SWEEP + " with " + ", ".join(SCAN_SWEEP_FIELDS)
    if v["mission_id"] != mission_id or v["mission_digest"] != mission_digest:
        return "names another mission than link 0"
    if (not study_int(v["sweep"], SCAN_MAX) or not study_int(v["as_of_ms"], SCAN_MAX)
            or not all(study_digest(v[k]) for k in ("pool_digest", "registry_digest", "authorization_digest"))
            or v["ended"] not in ("complete", "stopped")):
        return "a sweep record carries its number, three digests, as_of_ms and how it ended"
    results, skipped, uncovered = v["results"], v["skipped"], v["uncovered"]
    if (type(results) is not list or len(results) > 4096
            or not all(scan_keys(x, ["answer", "asset_id", "cached", "check_id", "record_digest"])
                       and scan_str(x["check_id"], SCAN_CHECK) and scan_str(x["asset_id"], STUDY_ID)
                       and study_digest(x["record_digest"]) and x["answer"] in SCAN_ANSWERS
                       and type(x["cached"]) is bool for x in results)
            or len(set(x["check_id"] + "/" + x["asset_id"] for x in results)) != len(results)
            or type(skipped) is not list or len(skipped) > 64
            or not all(scan_keys(x, ["check_id", "reason"]) and scan_str(x["check_id"], SCAN_CHECK)
                       and x["reason"] in SCAN_SKIPS for x in skipped)
            or not scan_rising([x["check_id"] for x in skipped])
            or type(uncovered) is not list or len(uncovered) > 512
            or not all(scan_keys(x, ["digest", "id"]) and scan_str(x["id"], SCAN_REF) and study_digest(x["digest"])
                       for x in uncovered)
            or not scan_rising([x["id"] for x in uncovered])):
        return "results, skipped and uncovered are lists in their written shapes"
    if v["ended"] == "complete" and any(x["reason"] == "stopped" for x in skipped):
        return "only a stopped sweep skips a check because it stopped"
    c = v["counts"]
    if not scan_keys(c, SCAN_COUNTS) or not all(study_int(c[k], SCAN_MAX) for k in SCAN_COUNTS):
        return "counts do not add up"
    cached = len([x for x in results if x["cached"]])
    if (c["ran"] + c["cached"] != len(results) or c["cached"] != cached or c["skipped"] != len(skipped)
            or any(c[a] != len([x for x in results if x["answer"] == a]) for a in SCAN_ANSWERS)
            or c["artifacts_covered"] + len(uncovered) != c["artifacts"]):
        return "counts do not add up"
    if v["sweep"] != sweeps or results != since:
        return "a sweep record lists exactly the results linked since the sweep before it, and counts sweeps from 0"
    return None


def scan_chain_records(names, results, cwd, problems, notes):
    checked = 0
    first = results[0]["statement"]
    mission_id = first["chain_id"][len(SCAN_CHAIN_PREFIX):]
    ran = {}     # digest of every result that ran (not cached) -> its result digest
    since = []   # the results linked since the last sweep record, as a sweep record lists them
    sweeps = 0
    closed = False
    for i, (name, r) in enumerate(zip(names, results)):
        if not name.endswith(LINK_SUFFIX):
            problems.append("link %d: a scan chain link is named NNNN.link.json, beside its record NNNN.json" % i)
            continue
        record = name[:-len(LINK_SUFFIX)] + ".json"
        try:
            with open(os.path.join(cwd, record), "rb") as fh:
                data = fh.read()
        except OSError:
            problems.append("link %d: record %s is missing" % (i, record))
            continue
        try:
            value = parse_strict(decode_utf8(data))
        except Refusal as error:
            problems.append("link %d: record %s cannot be read (%s)" % (i, record, error))
            continue
        st = r["statement"]
        if scan_digest(value) != st["payload_digest"]:
            problems.append("link %d: record %s does not match the digest its link signed (changed after signing)"
                            % (i, record))
            continue
        checked += 1
        if problems:
            continue     # one format problem is enough; later links are still opened and matched to their digests
        subject = st.get("subject")
        if i == 0:
            if (subject != "mission" or not scan_keys(value, ["signatures", "statement"])
                    or type(value["statement"]) is not dict or value["statement"].get("mission_id") != mission_id):
                problems.append("link 0: a scan chain starts with the signed mission record of its mission")
            continue
        closed = subject == "scan-sweep"
        if closed:
            why = scan_sweep_problem(value, mission_id, first["payload_digest"], since, sweeps)
        elif type(subject) is str and subject.startswith("scan-result/"):
            why = scan_result_problem(st, value, mission_id, first["payload_digest"], ran)
        else:
            why = "a scan chain links scan-result/<check_id>/<asset_id> and scan-sweep"
        if why:
            problems.append("link %d: scan record breaks its format (%s)" % (i, why))
            continue
        if closed:
            c = value["counts"]
            notes.append("Scan sweep PASS | sweep %d | %s | %d result%s (%d from cache), %d skipped | matches %d, "
                         "differs %d, cannot tell %d"
                         % (value["sweep"], value["ended"], len(since), "" if len(since) == 1 else "s", c["cached"],
                            c["skipped"], c["matches"], c["differs"], c["cannot_tell"]))
            sweeps += 1
            since = []
        else:
            if value["cached_from"] is None:
                ran[st["payload_digest"]] = value["result_digest"]
            since.append({"check_id": value["check_id"], "asset_id": value["asset_id"],
                          "record_digest": st["payload_digest"], "answer": value["answer"],
                          "cached": value["cached_from"] is not None})
    if not problems and not closed:
        problems.append("the scan chain was cut short: it does not end in a sweep record")
    return checked


# ---------- R4D-P5 tool records ----------
# docs/research/r4d-tool-records-v1.md. One file, one signed predator.driver-tool/v1 per line: every tool call a
# model's reply asked for in one driver run, run or refused. Mirrors the Node shell check for check.

TOOL_RECORD = "predator.driver-tool/v1"
TOOL_FILE_SUFFIX = ".jsonl"
TOOL_FILE_LIMIT = 8388608
TOOL_FIELDS = sorted(["schema", "signer", "signer_key_fingerprint", "mission_id", "mission_digest", "node_id",
                      "chain_id", "role", "seq", "prev", "turn", "call", "step_record_digest", "request_digest",
                      "tool", "tool_digest", "arguments_digest", "inputs", "status", "refusal", "result_digest",
                      "result_bytes", "budget_bytes", "cache", "in_slice", "at_ms"])
TOOL_REFUSALS = ["malformed", "unknown_tool", "tool_unavailable", "outside_pool", "outside_focus", "not_authorized",
                 "input_refused", "not_cannot_tell", "duplicate", "too_many", "no_turns_left", "over_budget",
                 "over_cap"]
TOOL_NAME = re.compile(r"[a-z][a-z0-9_]{0,23}(?:\.[a-z][a-z0-9_]{0,23}){0,2}\Z")
TOOL_DIGEST = re.compile(r"sha256:[0-9a-f]{64}\Z")
TOOL_MAX_CALLS = 4
TOOL_MAX_TURNS = 3
TOOL_MAX_LINES = 64
TOOL_MAX_INPUTS = 16
TOOL_MAX_COUNT = 2 ** 31 - 1


def tool_digest(v):
    return isinstance(v, str) and TOOL_DIGEST.match(v) is not None


def tool_count(v, top):
    return is_safe_int(v) and 0 <= v <= top


def tool_record_problem(s):
    """The first rule of the format note one statement breaks, or None."""
    if sorted(s) != TOOL_FIELDS or s["schema"] != TOOL_RECORD:
        return "it is not a " + TOOL_RECORD + " with exactly its members"
    for name in ("signer", "mission_id", "node_id", "chain_id", "role"):
        if not is_nonempty(s[name]):
            return name + " is a nonempty string"
    if (not tool_count(s["seq"], MAX_SAFE) or not tool_count(s["at_ms"], MAX_SAFE)
            or not tool_count(s["turn"], TOOL_MAX_TURNS) or not tool_count(s["call"], TOOL_MAX_LINES - 1)
            or not tool_count(s["result_bytes"], TOOL_MAX_COUNT) or not tool_count(s["budget_bytes"], TOOL_MAX_COUNT)):
        return "seq, turn, call, result_bytes, budget_bytes and at_ms are counts within their bounds"
    for name in ("signer_key_fingerprint", "mission_digest", "step_record_digest", "request_digest", "tool_digest",
                 "arguments_digest"):
        if not tool_digest(s[name]):
            return name + " is a sha256 digest"
    if s["prev"] is not None and not tool_digest(s["prev"]):
        return "prev is null or a sha256 digest"
    if s["tool"] is not None and not (isinstance(s["tool"], str) and TOOL_NAME.match(s["tool"])):
        return "tool is null or a plain tool name"
    inputs = s["inputs"]
    if (not isinstance(inputs, list) or len(inputs) > TOOL_MAX_INPUTS or not all(tool_digest(d) for d in inputs)
            or any(inputs[i] >= inputs[i + 1] for i in range(len(inputs) - 1))):
        return "inputs is a sorted list of at most %d distinct digests" % TOOL_MAX_INPUTS
    if s["status"] not in ("ok", "refused") or not isinstance(s["in_slice"], bool):
        return "status is ok or refused, and in_slice is true or false"
    if s["status"] == "ok":
        if (s["refusal"] is not None or s["cache"] not in ("hit", "miss") or s["tool"] is None
                or not tool_digest(s["result_digest"]) or not 0 < s["result_bytes"] <= s["budget_bytes"]
                or s["turn"] >= TOOL_MAX_TURNS or s["call"] >= TOOL_MAX_CALLS):
            return ("a call that ran names its tool, its result digest and size within the budget, and cache hit "
                    "or miss, inside the turn and call bounds")
    elif (s["refusal"] not in TOOL_REFUSALS or s["cache"] is not None or s["result_digest"] is not None
          or s["result_bytes"] != 0 or s["in_slice"]):
        return "a refused call carries one fixed reason and no result"
    if (s["turn"] == TOOL_MAX_TURNS) != (s["refusal"] == "no_turns_left"):
        return "only a call refused no_turns_left sits past the last tool turn"
    if s["refusal"] == "too_many" and s["call"] < TOOL_MAX_CALLS:
        return "too_many is past the last call a reply may make"
    if s["tool"] is None and s["refusal"] not in ("malformed", "unknown_tool"):
        return "only an unreadable or unknown tool name is recorded as null"
    return None


def tool_records_problem(data, trust, found):
    """The first problem of a tool record file, or None. ``found`` collects what a PASS line prints."""
    if len(data) > TOOL_FILE_LIMIT:
        return "larger than %d bytes" % TOOL_FILE_LIMIT
    lines = data.split(b"\n")
    if lines and lines[-1] == b"":
        lines.pop()
    if not lines:
        return "no tool records"
    by_fingerprint = {blu4_key_fingerprint([k["der"]]): k for k in trust["keys"]}
    prev = None
    before = None
    for i, raw in enumerate(lines):
        where = "record %d: " % i
        try:
            envelope = parse_strict(decode_utf8(raw))
        except Refusal:
            return where + "not strict JSON"
        if (not is_object(envelope) or sorted(envelope) != ["signatures", "statement"]
                or not is_object(envelope["signatures"]) or sorted(envelope["signatures"]) != ["Ed25519"]
                or not isinstance(envelope["signatures"]["Ed25519"], str) or not is_object(envelope["statement"])):
            return where + "not a signed envelope with one Ed25519 signature"
        if canonical_json(envelope).encode("utf-8") != raw:
            return where + "not canonical JSON"
        s = envelope["statement"]
        problem = tool_record_problem(s)
        if problem is not None:
            return where + "breaks its format (" + problem + ")"
        if s["seq"] != i or s["prev"] != prev:
            return where + "does not link to the record before it"
        key = by_fingerprint.get(s["signer_key_fingerprint"])
        if key is None:
            return where + "signer key is not a trusted key"
        try:
            sig = _decode_b64url(envelope["signatures"]["Ed25519"], 64, "Ed25519 signature")
        except Refusal:
            sig = None
        message = s["schema"].encode("ascii") + b"\x00" + canonical_json(s).encode("utf-8")
        if sig is None or not ed25519.scalar_below_order(sig[32:]) or not ed25519.verify(key["raw"], message, sig):
            return where + "signature does not verify under the trusted key"
        same = before is not None and before["step_record_digest"] == s["step_record_digest"]
        if s["call"] != (before["call"] + 1 if same and s["call"] else 0):
            return where + "out of order: the calls of one reply count from 0"
        if same and [before[k] for k in ("turn", "node_id", "chain_id", "role", "request_digest")] != [
                s[k] for k in ("turn", "node_id", "chain_id", "role", "request_digest")]:
            return where + "names the reply of the record before it and another call"
        if before is not None and [before[k] for k in ("signer", "mission_id", "mission_digest")] != [
                s[k] for k in ("signer", "mission_id", "mission_digest")]:
            return where + "names another mission or signer than record 0"
        if before is None:
            found.update(mission_id=s["mission_id"], key=key)
        found["ran"] = found.get("ran", 0) + (1 if s["status"] == "ok" else 0)
        prev = "sha256:" + sha256hex(raw)
        before = s
    found.update(count=len(lines), head=prev)
    return None


def cmd_tool_records(opts, cwd):
    trust = load_trust(opts, cwd)
    out = [trust_line(trust["source"], trust)]
    name = opts["positional"][0]
    found = {}
    try:
        with open(os.path.join(cwd, name), "rb") as fh:
            problem = tool_records_problem(fh.read(), trust, found)
    except OSError:
        problem = "cannot read file"
    if problem is not None:
        return 1, out + [name + " FAIL | " + problem, "Verdict FAIL"]
    n = found["count"]
    refused = n - found["ran"]
    out.append(name + " PASS | " + TOOL_RECORD + " | ed25519 | key " + found["key"]["name"] + " "
               + found["key"]["fingerprint"] + " | " + str(n) + (" record" if n == 1 else " records") + " | "
               + str(found["ran"]) + " ran | " + str(refused) + " refused")
    if len(opts["positional"]) == 2:
        summary = opts["positional"][1]
        try:
            with open(os.path.join(cwd, summary), "rb") as fh:
                doc = parse_strict(decode_utf8(fh.read()))
        except (OSError, Refusal):
            doc = None
        if not is_object(doc) or doc.get("tool_records") != n or doc.get("tools_head") != found["head"]:
            return 1, out + [summary + " FAIL | the records do not end at the head the run summary names: the "
                             "chain was cut or extended", "Verdict FAIL"]
        out.append(summary + " MATCH | the run summary names " + str(n) + (" tool record" if n == 1 else " tool records")
                   + " and this head (the summary is not signed)")
    out.append("Tool records PASS | mission " + quote(found["mission_id"]) + " | head " + found["head"])
    out.append(PASS_NOTE)
    return 0, out


def cmd_chain(opts, cwd):
    if opts["positional"][0].endswith(TOOL_FILE_SUFFIX):
        if len(opts["positional"]) > 2 or opts["legacy"]:
            refuse("a tool record file is checked by itself, with at most its run summary after it")
        return cmd_tool_records(opts, cwd)
    trust = load_trust(opts, cwd)
    out = [trust_line(trust["source"], trust)]
    results = []
    ok = True
    for name in opts["positional"]:
        try:
            with open(os.path.join(cwd, name), "rb") as fh:
                r = verify_receipt_bytes(fh.read(), trust, opts["legacy"])
        except OSError:
            r = {"ok": False, "reason": "cannot read file"}
        if r["ok"] and r["schema"] != LINK_SCHEMA:
            r = {"ok": False, "reason": "not a chain link (schema " + r["schema"] + ")"}
        out.append(pass_line(name, r) if r["ok"] else name + " FAIL | " + r["reason"])
        ok = ok and r["ok"]
        results.append(r)
    if not ok:
        out += ["Chain FAIL | not every link verified", "Verdict FAIL"]
        return 1, out
    first = results[0]["statement"]
    problems = []
    for i, r in enumerate(results):
        s = r["statement"]
        if s["chain_id"] != first["chain_id"]:
            problems.append("link %d: chain_id differs from link 0" % i)
        if s["seq"] != i:
            problems.append("link %d: seq is %d, expected %d" % (i, s["seq"], i))
        if i == 0 and s["prev"] is not None:
            problems.append("link 0: prev must be null")
        if i > 0 and s["prev"] != results[i - 1]["digest"]:
            problems.append("link %d: prev does not match the digest of link %d" % (i, i - 1))
    records = None
    notes = []
    if first["chain_id"].startswith(MISSION_CHAIN_PREFIX):
        records = mission_chain_records(opts["positional"], results, cwd, problems, notes)
    elif first["chain_id"].startswith(SCAN_CHAIN_PREFIX) and not problems:
        records = scan_chain_records(opts["positional"], results, cwd, problems, notes)
    out += ["Chain FAIL | " + p for p in problems]
    if problems:
        out.append("Verdict FAIL")
        return 1, out
    n = len(results)
    if records is not None:
        out.append("Records PASS | %d record%s beside %s links match the digests the links signed"
                   % (records, "" if records == 1 else "s", "its" if records == 1 else "their"))
        out += notes
    out.append("Chain PASS | " + quote(first["chain_id"]) + " | " + str(n) + (" link" if n == 1 else " links")
               + " | head " + results[-1]["digest"])
    out.append(PASS_NOTE)
    return 0, out


def walk_json(directory, rel, acc):
    try:
        names = os.listdir(directory)
    except OSError:
        return acc
    for name in names:
        full = os.path.join(directory, name)
        rel_path = rel + "/" + name if rel else name
        st = os.lstat(full)
        if stat.S_ISLNK(st.st_mode):
            continue
        if stat.S_ISDIR(st.st_mode):
            walk_json(full, rel_path, acc)
        elif stat.S_ISREG(st.st_mode) and name.endswith(".json"):
            acc.append(rel_path)
    return acc


def git(root, args):
    try:
        r = subprocess.run(["git", "-C", root] + args, capture_output=True)
    except OSError:
        refuse("git " + args[0] + " failed in " + root)
    if r.returncode != 0:
        refuse("git " + args[0] + " failed in " + root)
    return r.stdout


def cmd_repo(opts, cwd):
    root_arg = opts["positional"][0] if opts["positional"] else "."
    root = os.path.normpath(os.path.join(cwd, root_arg))
    research = "docs/research"
    default_trust = os.path.join(root, "docs", "research", "trusted-keys.json")
    if opts.get("trusted_key") is None and opts.get("trusted") is None:
        if not os.path.lexists(default_trust):
            refuse("no trusted keys: pass --trusted or --trusted-key, or add docs/research/trusted-keys.json")
        opts = dict(opts, trusted=default_trust)
    trust = load_trust(opts, cwd)
    source = "file docs/research/trusted-keys.json" if opts.get("trusted") == default_trust else trust["source"]
    out = [trust_line(source, trust)]

    if opts["staged"]:
        prefix = git(root, ["rev-parse", "--show-prefix"]).decode("utf-8").strip()
        want = prefix + research + "/"
        names = git(root, ["diff", "--cached", "--name-only", "-z", "--diff-filter=ACMR"]).decode("utf-8").split("\0")
        items = [(p[len(prefix):], (lambda p=p: git(root, ["show", ":" + p])))
                 for p in names if p.startswith(want) and p.endswith(".json")]
    else:
        research_dir = os.path.join(root, "docs", "research")
        try:
            is_dir = stat.S_ISDIR(os.lstat(research_dir).st_mode)
        except OSError:
            is_dir = False
        if not is_dir:
            refuse("no docs/research directory under " + root_arg)

        def reader(r):
            def read():
                with open(os.path.join(research_dir, *r.split("/")), "rb") as fh:
                    return fh.read()
            return read

        items = [(research + "/" + r, reader(r)) for r in walk_json(research_dir, "", [])]
    items.sort(key=lambda item: item[0])

    passed = skipped = failed = 0
    for rel, read in items:
        try:
            data = read()
        except OSError:
            out.append(rel + " FAIL | cannot read file")
            failed += 1
            continue
        try:
            value = parse_loose(decode_utf8(data))
        except Refusal as error:
            out.append(rel + " FAIL | " + str(error))
            failed += 1
            continue
        if not looks_like_envelope(value):
            out.append(rel + " SKIP | not a receipt")
            skipped += 1
            continue
        r = verify_receipt_bytes(data, trust, opts["legacy"])
        out.append(pass_line(rel, r) if r["ok"] else rel + " FAIL | " + r["reason"])
        if r["ok"]:
            passed += 1
        else:
            failed += 1
    summary = "%d verified, %d failed, %d skipped" % (passed, failed, skipped)
    if failed > 0 or (passed == 0 and not opts["staged"]):
        out += ["Repo FAIL | " + (summary if failed > 0 else "no receipts found"), "Verdict FAIL"]
        return 1, out
    out.append("Repo PASS | " + ("no staged receipts under docs/research" if passed == 0 else summary))
    out.append(PASS_NOTE)
    return 0, out


# ---------- vendoring and fixtures ----------

HERE = os.path.dirname(os.path.abspath(__file__))


def _first(candidates):
    for c in candidates:
        if os.path.lexists(c):
            return c
    return None


def vendor_status():
    vendor_path = _first([os.path.join(HERE, "..", "vendor.json"), os.path.join(HERE, "vendor.json")])
    if vendor_path is None:
        return "working tree (not vendored)", "NOT VENDORED"
    try:
        with open(vendor_path, "rb") as fh:
            record = json.loads(fh.read().decode("utf-8"))
    except (OSError, ValueError):
        return "unknown", "MISMATCH"
    base = os.path.dirname(vendor_path)
    files = record.get("files") if isinstance(record, dict) else None
    ok = isinstance(files, dict) and len(files) > 0
    for rel, digest in (files or {}).items():
        try:
            with open(os.path.join(base, *rel.split("/")), "rb") as fh:
                if sha256hex(fh.read()) != digest:
                    ok = False
        except OSError:
            ok = False
    return str(record.get("source_commit")), ("MATCH" if ok else "MISMATCH")


def fixture_dir():
    d = _first([os.path.join(HERE, "..", "fixtures"), os.path.join(HERE, "..", "verify-fixtures", "set")])
    if d is None:
        refuse("fixture set not found next to the core")
    return d


def cmd_fixtures():
    d = fixture_dir()
    with open(os.path.join(d, "cases.json"), "rb") as fh:
        cases = parse_strict(decode_utf8(fh.read()))["cases"]
    out = []
    passed = 0
    for c in cases:
        code, lines, _ = run(c["argv"], cwd=d)
        if code == c["exit"] and lines == c["out"]:
            passed += 1
            out.append("ok " + c["name"])
        else:
            out.append("MISMATCH %s (exit %d, expected %d)" % (c["name"], code, c["exit"]))
            at = next((i for i, (a, b) in enumerate(zip(lines, c["out"])) if a != b), min(len(lines), len(c["out"])))
            out.append("  expected: " + (c["out"][at] if at < len(c["out"]) else "<end>"))
            out.append("  actual:   " + (lines[at] if at < len(lines) else "<end>"))
    commit, state = vendor_status()
    out.append("Fixtures %d/%d" % (passed, len(cases)))
    out.append("Core source " + commit)
    out.append("Core digest " + state)
    ok = passed == len(cases) and state != "MISMATCH"
    out.append("Verdict PASS (fixture self-test)" if ok else "Verdict FAIL")
    return (0 if ok else 1), out


# ---------- mission report packs (Lane 174) ----------
# docs/research/mission-pack-v1.md. A folder: manifest.json (predator.mission-pack/v1, signed by an operator
# under BLU4 contract v1 byte rules) and exactly the files it lists.

PACK = "predator.mission-pack/v1"
PACK_FIELDS = ["schema", "signer", "signer_key_fingerprint", "mission_id", "mission_digest", "task_id", "files"]
PACK_FILES = ["approvals.json", "cost.json", "coverage.json", "drivers.json", "findings.json", "mission.json",
              "receipts.json", "scope.json", "summary.html", "trust.json"]
PACK_ITEMS = {"coverage.json": ("chains", "chains"), "findings.json": ("findings", "findings"),
              "receipts.json": ("receipts", "receipts"), "approvals.json": ("approvals", "approvals"),
              "drivers.json": ("drivers", "drivers")}
PACK_MISSION = "predator.mission/v1"
PACK_SCHEMAS = {"coverage.json": "predator.mission-coverage/v1", "findings.json": "predator.mission-pack.findings/v1",
                "receipts.json": "predator.mission-pack.receipts/v1", "approvals.json": "predator.mission-pack.approvals/v1",
                "drivers.json": "predator.mission-pack.drivers/v1", "cost.json": "predator.mission-pack.cost/v1",
                "scope.json": "predator.mission-pack.scope/v1"}
PACK_OUTCOMES = ["not_tried", "tried_nothing", "hypothesis", "verified", "not_applicable"]
PACK_PROOF = ["verified", "supported", "claimed"]
PACK_EVIDENCE = ["matched", "missing", "mismatch"]
PACK_FILE_LIMIT = 4194304
PACK_PASS = ("Verdict PASS (mission pack: the operator's signature, every file's digest, the mission record, "
             "each finding's proof and each approval verify)")


def pack_proof(evidence, receipt):
    """Lane 172's rule, as the pack states it: never rounded up."""
    if evidence == "matched" and receipt:
        return "verified"
    return "supported" if evidence == "matched" else "claimed"


def _pack_bytes(base, name):
    path = os.path.join(base, name)
    if os.path.islink(path) or not os.path.isfile(path):
        refuse(name + " is listed in the signed manifest but missing from the folder")
    data = read_bytes(path, name)
    if len(data) > PACK_FILE_LIMIT:
        refuse(name + " is larger than 4194304 bytes")
    return data


def _pack_json(data, name):
    try:
        return parse_strict(decode_utf8(data))
    except Refusal as error:
        refuse(name + ": " + str(error))


def _pack_operator_envelope(data, trust, schema, name):
    env = _pack_json(data, name)
    if (not _same_members(env, ["signatures", "statement"]) or not is_object(env["statement"])
            or not is_object(env["signatures"])):
        refuse(name + " is not a signed envelope")
    if data != canonical_json(env).encode("ascii"):
        refuse(name + " is not canonical JSON")
    s = env["statement"]
    if s.get("schema") != schema:
        refuse(name + " is not a " + schema)
    if not _same_members(env["signatures"], [ED]):
        refuse(name + ": signatures must be exactly Ed25519")
    try:
        key = _trusted(trust, s.get("signer"), "operator", s.get("signer_key_fingerprint"))
    except Refusal as error:
        refuse(name + ": " + str(error))
    try:
        _ed_check(key, (schema + "\x00").encode("ascii") + canonical_json(s).encode("ascii"), env["signatures"][ED])
    except Refusal:
        refuse(name + ": the operator's signature does not verify")
    return s, key


def _pack_changed(name, data, signed):
    reason = name + " differs from the signed manifest: it was changed after the operator signed the pack"
    try:
        doc = parse_strict(decode_utf8(data))
    except Refusal:
        return reason
    if name in PACK_ITEMS and is_object(doc) and isinstance(doc.get(PACK_ITEMS[name][0]), list):
        n = len(doc[PACK_ITEMS[name][0]])
        if signed is not None and n != signed:
            word = "removed" if n < signed else "added"
            reason += " (it holds %d %s, the operator signed %d: one was %s)" % (n, PACK_ITEMS[name][1], signed, word)
    return reason


def _pack_check_coverage(cov, mission, signed_mission):
    if not is_object(cov) or cov.get("schema") != PACK_SCHEMAS["coverage.json"]:
        refuse("coverage.json is not a predator.mission-coverage/v1")
    if cov.get("mission_id") != signed_mission:
        refuse("coverage.json is the coverage of mission " + quote(cov.get("mission_id")) + ", not "
               + quote(signed_mission))
    selected = (mission.get("what") or {}).get("chain_ids") if is_object(mission.get("what")) else None
    seen = set()
    for c in cov["chains"] if isinstance(cov.get("chains"), list) else refuse("coverage.json has no chains list"):
        if not is_object(c) or not _is_id(c.get("chain_id")) or c["chain_id"] in seen:
            refuse("coverage.json has a cell with no chain id or a repeated one")
        seen.add(c["chain_id"])
        if c.get("outcome") not in PACK_OUTCOMES:
            refuse("coverage.json: chain " + c["chain_id"] + " has an unknown outcome")
        if c["outcome"] == "not_applicable" and not is_nonempty(c.get("reason")):
            refuse("coverage.json: chain " + c["chain_id"] + " does not apply but gives no reason")
        if isinstance(selected, list) and selected and c["chain_id"] not in selected:
            refuse("coverage.json: chain " + c["chain_id"] + " was not selected by the signed mission")
    return cov["chains"]


PACK_NATIVE = "predator.native-check/v1"
PACK_ENDED = ["finished", "wrapped_up", "cut_short"]


def _pack_check_native(cov, rec_doc, cells, mission_id, mission_digest):
    """Lane 181: coverage.json may carry, for a code mission, the predator.native-check/v1 records that make chains
    verified, each with its link in the mission's chain; receipts.json carries the runner key they verify under.
    Returns the chains a passing native check proves, and the key (or None)."""
    items = cov.get("native_checks", [])
    if not isinstance(items, list):
        refuse("coverage.json: native_checks must be a list")
    if "ended" in cov and cov["ended"] not in PACK_ENDED:
        refuse("coverage.json: ended is finished, wrapped_up or cut_short")
    by_cell = {c["chain_id"]: c for c in cells}
    proved, key = set(), None
    if items:
        if not isinstance(rec_doc.get("runner_key_pem"), str):
            refuse("coverage.json carries native checks but receipts.json carries no runner key")
        key = key_from_pem(rec_doc["runner_key_pem"])
        key["name"] = "runner key in receipts.json"
    for item in items:
        if not _same_members(item, ["chain_id", "record", "link"]) or item["chain_id"] not in by_cell \
                or not is_object(item["record"]) or not is_object(item["link"]):
            refuse("coverage.json has a native check for a chain this pack does not list")
        cid, r = item["chain_id"], item["record"]
        v = verify_receipt_bytes(canonical_json(item["link"]).encode("ascii"), {"keys": [key]})
        if not v["ok"] or v["schema"] != LINK_SCHEMA:
            refuse("the native check for chain " + cid + " does not verify under the runner key: "
                   + (v["reason"] if not v["ok"] else "not a chain link"))
        d = "sha256:" + sha256hex(canonical_json(r).encode("utf-8"))
        st = v["statement"]
        if st["chain_id"] != MISSION_CHAIN_PREFIX + mission_id or st["payload_digest"] != d:
            refuse("the native check for chain " + cid + " is not the record its link in the mission's chain signed")
        if (r.get("schema") != PACK_NATIVE or r.get("mission_id") != mission_id
                or r.get("mission_digest") != mission_digest or r.get("chain_id") != cid):
            refuse("the native check for chain " + cid + " is for another mission or chain")
        if r.get("exit_code") != 0 or type(r.get("exit_code")) is not int:
            refuse("the native check for chain " + cid + " did not pass, so it proves nothing")
        if d not in (by_cell[cid].get("records") or []):
            refuse("chain " + cid + " does not cite the native check this pack carries for it")
        proved.add(cid)
    for c in cells:
        if "proof" in c:
            want = "verified" if c["chain_id"] in proved else "claimed"
            if c["proof"] != want:
                refuse("coverage.json marks chain " + c["chain_id"] + " " + quote(c["proof"])
                       + " but its native checks make it " + want + "; proof is never rounded up")
    return proved, key


def _pack_check_findings(fin, rec_doc, cells, proved=frozenset()):
    if not is_object(fin) or fin.get("schema") != PACK_SCHEMAS["findings.json"] or not isinstance(fin.get("findings"), list):
        refuse("findings.json is not a predator.mission-pack.findings/v1")
    if not is_object(rec_doc) or rec_doc.get("schema") != PACK_SCHEMAS["receipts.json"] or not isinstance(rec_doc.get("receipts"), list):
        refuse("receipts.json is not a predator.mission-pack.receipts/v1")
    by_id = {}
    for f in fin["findings"]:
        if not is_object(f) or not _is_id(f.get("finding_id")) or f["finding_id"] in by_id or not is_digest(f.get("finding_digest")):
            refuse("findings.json has a finding with no id, a repeated id or no digest")
        if f.get("evidence") not in PACK_EVIDENCE or f.get("proof") not in PACK_PROOF or not isinstance(f.get("receipt"), bool):
            refuse("findings.json: finding " + f["finding_id"] + " has no evidence state, receipt flag or proof word")
        by_id[f["finding_id"]] = f
    key = None
    if rec_doc["receipts"]:
        if not isinstance(rec_doc.get("range_key_pem"), str):
            refuse("receipts.json carries receipts but no range key")
        key = key_from_pem(rec_doc["range_key_pem"])
        key["name"] = "range key in receipts.json"
    good = set()
    for item in rec_doc["receipts"]:
        if not _same_members(item, ["finding_id", "envelope"]) or item["finding_id"] not in by_id:
            refuse("receipts.json has a receipt for a finding this pack does not list")
        fid = item["finding_id"]
        r = verify_receipt_bytes(canonical_json(item["envelope"]).encode("ascii"), {"keys": [key]})
        if not r["ok"]:
            refuse("the receipt for finding " + fid + " does not verify: " + r["reason"])
        s = r["statement"]
        if (s.get("chain_id") != "r4d-finding/" + fid or s.get("seq") != 0 or s.get("prev") is not None
                or s.get("payload_digest") != by_id[fid]["finding_digest"]):
            refuse("the receipt for finding " + fid + " signs a different finding")
        good.add(fid)
    counts = {p: 0 for p in PACK_PROOF}
    for fid, f in sorted(by_id.items()):
        has = fid in good
        if f["receipt"] != has:
            refuse("finding " + fid + (" says it has a signed receipt, but none in this pack verifies for it" if f["receipt"]
                                       else " has a verified receipt the finding does not mention"))
        want = pack_proof(f["evidence"], has)
        if f["proof"] != want:
            refuse("finding " + fid + " is marked " + f["proof"] + " but its receipt and evidence make it " + want
                   + "; proof is never rounded up")
        counts[f["proof"]] += 1
    for c in cells:
        if c["outcome"] == "verified" and c.get("unverified_reason") is None and c["chain_id"] not in proved and not any(
                f["proof"] == "verified" and f.get("chain_id") == c["chain_id"] for f in by_id.values()):
            refuse("coverage.json says chain " + c["chain_id"] + " is verified, but no verified finding or passing "
                   "native check in this pack proves it")
    return counts, key


def _pack_check_approvals(doc, trust):
    if not is_object(doc) or doc.get("schema") != PACK_SCHEMAS["approvals.json"] or not isinstance(doc.get("approvals"), list):
        refuse("approvals.json is not a predator.mission-pack.approvals/v1")
    seen = set()
    for a in doc["approvals"]:
        if not is_object(a) or not is_object(a.get("envelope")):
            refuse("approvals.json has an approval with no signed record")
        try:
            r = verify_blu4_bytes(canonical_json(a["envelope"]).encode("ascii"), trust)
        except Refusal as error:
            refuse("an approval in approvals.json does not verify: " + str(error))
        s = r["statement"]
        if s["schema"] != APPR:
            refuse("approvals.json holds a record that is not an operator approval")
        if r["digest"] in seen:
            refuse("approvals.json lists the same approval twice")
        seen.add(r["digest"])
        if (a.get("record_digest") != r["digest"] or a.get("card_id") != s["card_id"] or a.get("answer") != s["answer"]
                or a.get("signer") != s["signer"] or a.get("at_ms") != s["at_ms"] or a.get("kind") != s["kind"]
                or a.get("card_digest") != s["card_digest"]):
            refuse("approvals.json says something about approval " + s["card_id"] + " that its signed record does not")
    rules = doc.get("standing_rules") if isinstance(doc.get("standing_rules"), list) else []
    return len(doc["approvals"]), len(rules)


def cmd_mission_pack(opts, cwd):
    base = os.path.join(cwd, opts["positional"][0])
    if not os.path.isdir(base):
        refuse("not a folder: " + opts["positional"][0])
    names = sorted(os.listdir(base))
    if "manifest.json" not in names:
        refuse("no manifest.json: this folder is not a mission pack")
    if opts["trust"] is not None:
        trust = load_blu4_trust(opts["trust"], cwd)
        basis = "operator keys in your " + opts["trust"]
    else:
        trust = load_blu4_trust(os.path.join(base, "trust.json"), cwd)
        basis = "operator keys in the pack's own trust.json (pass --trust to rest the check on a key you hold)"
    manifest = _pack_bytes(base, "manifest.json")
    if len(manifest) > BLU4_LIMIT:
        refuse("manifest.json exceeds 32768 bytes")
    m, key = _pack_operator_envelope(manifest, trust, PACK, "manifest.json")
    if not _same_members(m, PACK_FIELDS) or not _is_id(m["mission_id"]) or not is_digest(m["mission_digest"]) \
            or not (m["task_id"] is None or _is_id(m["task_id"])) or not isinstance(m["files"], list):
        refuse("manifest.json has unexpected or missing members")
    listed = {}
    for f in m["files"]:
        if (not _same_members(f, ["path", "digest", "items"]) or not isinstance(f["path"], str)
                or not is_digest(f["digest"]) or not (f["items"] is None or _is_time(f["items"]))):
            refuse("manifest.json lists a file it does not describe")
        listed[f["path"]] = f
    if sorted(listed) != PACK_FILES or [f["path"] for f in m["files"]] != PACK_FILES:
        refuse("manifest.json does not list exactly the files of a mission pack v1")
    for name in names:
        if name != "manifest.json" and name not in listed:
            refuse(name + " is in the folder but not in the signed manifest")
    data = {}
    for name in PACK_FILES:
        data[name] = _pack_bytes(base, name)
        if "sha256:" + sha256hex(data[name]) != listed[name]["digest"]:
            refuse(_pack_changed(name, data[name], listed[name]["items"]))
    if "sha256:" + sha256hex(data["mission.json"]) != m["mission_digest"]:
        refuse("the manifest names a different mission record")
    mission, _k = _pack_operator_envelope(data["mission.json"], trust, PACK_MISSION, "mission.json")
    if mission.get("mission_id") != m["mission_id"]:
        refuse("mission.json is mission " + quote(mission.get("mission_id")) + ", the manifest says " + quote(m["mission_id"]))
    docs = {}
    for name, schema in PACK_SCHEMAS.items():
        docs[name] = _pack_json(data[name], name)
        if not is_object(docs[name]) or docs[name].get("schema") != schema:
            refuse(name + " is not a " + schema)
    cells = _pack_check_coverage(docs["coverage.json"], mission, m["mission_id"])
    proved, runner_key = _pack_check_native(docs["coverage.json"], docs["receipts.json"], cells, m["mission_id"],
                                            m["mission_digest"])
    counts, range_key = _pack_check_findings(docs["findings.json"], docs["receipts.json"], cells, proved)
    n_approvals, n_rules = _pack_check_approvals(docs["approvals.json"], trust)
    where = mission.get("where") if is_object(mission.get("where")) else {}
    against = (str(where.get("repo")) + " at " + str(where.get("commit"))) if where.get("kind") == "repo" \
        else "owned guest " + str(where.get("target"))
    by_outcome = {o: sum(1 for c in cells if c["outcome"] == o) for o in PACK_OUTCOMES}
    out = [
        "Mission " + m["mission_id"] + " | " + against,
        "Signed by operator " + m["signer"] + " key " + key["fingerprint"],
        "Files %d of %d match the signed manifest" % (len(PACK_FILES), len(PACK_FILES)),
        "Coverage %d chains | " % len(cells) + ", ".join("%s %d" % (o, by_outcome[o]) for o in PACK_OUTCOMES),
        "Findings %d | verified %d, supported %d, claimed %d" % (sum(counts.values()), counts["verified"],
                                                                 counts["supported"], counts["claimed"]),
        "Approvals %d signed answers verify | standing rules used %d" % (n_approvals, n_rules),
    ]
    if "ended" in docs["coverage.json"]:
        out.append("Mission " + {"finished": "finished", "wrapped_up": "wrapped up at the reserve (may resume)",
                                 "cut_short": "CUT SHORT: its chain has no mission end record"}[docs["coverage.json"]["ended"]])
    if runner_key is not None:
        out.append("Native checks %d pass on the pinned clone, under the runner key in receipts.json %s"
                   % (len(docs["coverage.json"]["native_checks"]), runner_key["fingerprint"]))
    if range_key is not None:
        out.append("Receipts checked under the range key in receipts.json " + range_key["fingerprint"])
    out.append("Trust " + basis)
    out.append(PACK_PASS)
    return 0, out


# ---------- argument parsing ----------

COMMANDS = ["receipt", "chain", "repo", "fixtures", "blu4", "blu4-why", "blu4-incident", "catalog", "delivery",
            "mission-pack", "repair"]


def usage_error(message):
    return 2, [], ["Usage error: " + message] + USAGE


def parse_argv(argv):
    command, rest = argv[0], argv[1:]
    opts = {"command": command, "positional": [], "legacy": False, "offline": False, "staged": False,
            "trusted": None, "trusted_key": None, "trust": None, "at": None, "min_generation": None}
    seen = set()
    i = 0
    while i < len(rest):
        a = rest[i]
        if a == "--":
            opts["positional"] += rest[i + 1:]
            break
        if not a.startswith("--"):
            opts["positional"].append(a)
            i += 1
            continue
        if "=" in a:
            flag, inline = a[:a.index("=")], a[a.index("=") + 1:]
        else:
            flag, inline = a, None
        if flag in seen:
            return None, flag + " given more than once"
        seen.add(flag)
        if flag in ("--trusted-key", "--trusted", "--trust"):
            if inline is None:
                i += 1
                value = rest[i] if i < len(rest) else None
            else:
                value = inline
            if not is_nonempty(value):
                return None, flag + " needs a value"
            opts[{"--trusted": "trusted", "--trusted-key": "trusted_key", "--trust": "trust"}[flag]] = value
        elif flag in ("--at", "--min-generation"):
            if inline is None:
                i += 1
                value = rest[i] if i < len(rest) else None
            else:
                value = inline
            if not isinstance(value, str) or re.fullmatch(r"0|[1-9][0-9]{0,15}", value) is None or int(value) > MAX_SAFE:
                return None, flag + " needs a whole number from 0 to 9007199254740991"
            opts["at" if flag == "--at" else "min_generation"] = int(value)
        elif flag in ("--legacy-ed25519", "--offline", "--staged"):
            if inline is not None:
                return None, flag + " takes no value"
            opts[{"--legacy-ed25519": "legacy", "--offline": "offline", "--staged": "staged"}[flag]] = True
        else:
            return None, "unknown option " + flag
        i += 1
    if opts["trusted"] is not None and opts["trusted_key"] is not None:
        return None, "use --trusted-key or --trusted, not both"
    return opts, None


def run(argv, cwd=None):
    """Return (exit_code, stdout_lines, stderr_lines)."""
    cwd = os.getcwd() if cwd is None else cwd
    if len(argv) == 0:
        return 2, [], list(USAGE)
    if argv[0] in ("--help", "-h", "help"):
        return (0, list(USAGE), []) if len(argv) == 1 else usage_error("help takes no arguments")
    if argv[0] == "--version":
        return (0, ["predator-verify " + CORE_VERSION], []) if len(argv) == 1 else usage_error("--version takes no arguments")
    if argv[0] not in COMMANDS:
        return usage_error("unknown command " + quote(argv[0]))
    opts, error = parse_argv(argv)
    if error:
        return usage_error(error)
    c = opts["command"]
    has_trust = opts["trusted"] is not None or opts["trusted_key"] is not None
    if opts["staged"] and c != "repo":
        return usage_error("--staged applies to repo only")
    if c == "receipt" and len(opts["positional"]) != 1:
        return usage_error("receipt takes exactly one file")
    if c == "chain" and len(opts["positional"]) < 1:
        return usage_error("chain takes one or more files, oldest first")
    if c == "repo" and len(opts["positional"]) > 1:
        return usage_error("repo takes at most one path")
    if c == "fixtures" and (opts["positional"] or has_trust or opts["legacy"] or opts["staged"]):
        return usage_error("fixtures takes no arguments")
    if c == "delivery":
        if opts["trusted"] is not None or opts["legacy"] or opts["staged"] or opts["min_generation"] is not None:
            return usage_error("delivery takes --trust and --trusted-key, not --trusted, --legacy-ed25519, --staged or --min-generation")
        if opts["trust"] is None or opts["trusted_key"] is None or not 1 <= len(opts["positional"]) <= 3:
            return usage_error("delivery needs one package, at most an arrival receipt and a retest record, --trust and --trusted-key")
    if c in ("receipt", "chain") and not has_trust:
        return usage_error(c + " needs --trusted-key or --trusted")
    if opts["trust"] is not None and c not in ("blu4", "blu4-why", "blu4-incident", "catalog", "delivery", "mission-pack",
                                               "repair"):
        return usage_error("--trust applies to blu4, blu4-why, blu4-incident, catalog, delivery, mission-pack and repair only")
    if c == "mission-pack" and (has_trust or opts["legacy"] or opts["staged"] or len(opts["positional"]) != 1):
        return usage_error("mission-pack takes exactly one folder and at most --trust")
    if opts["at"] is not None and c not in ("catalog", "delivery", "repair"):
        return usage_error("--at applies to catalog, delivery and repair only")
    if opts["min_generation"] is not None and c != "catalog":
        return usage_error("--min-generation applies to catalog only")
    if c == "catalog" and (has_trust or opts["legacy"] or opts["staged"]):
        return usage_error("catalog takes --trust, not --trusted-key, --trusted, --legacy-ed25519 or --staged")
    if c == "catalog" and (opts["trust"] is None or len(opts["positional"]) != 1):
        return usage_error("catalog needs --trust and exactly one file")
    if c == "repair" and (has_trust or opts["legacy"] or opts["staged"]):
        return usage_error("repair takes --trust, not --trusted-key, --trusted, --legacy-ed25519 or --staged")
    if c == "repair" and (opts["trust"] is None or len(opts["positional"]) != 1):
        return usage_error("repair needs --trust and exactly one package file")
    if c in ("blu4", "blu4-why") and (has_trust or opts["legacy"] or opts["staged"]):
        return usage_error(c + " takes --trust, not --trusted-key, --trusted, --legacy-ed25519 or --staged")
    if c in ("blu4", "blu4-why") and (opts["trust"] is None or len(opts["positional"]) < 1):
        return usage_error(c + " needs --trust and one or more files, oldest first")
    if c == "blu4-incident" and (has_trust or opts["legacy"] or opts["staged"]):
        return usage_error(c + " takes --trust, not --trusted-key, --trusted, --legacy-ed25519 or --staged")
    if c == "blu4-incident" and (opts["trust"] is None or len(opts["positional"]) != 1):
        return usage_error(c + " needs --trust and exactly one bundle file")
    try:
        if c == "receipt":
            code, out = cmd_receipt(opts, cwd)
        elif c == "chain":
            code, out = cmd_chain(opts, cwd)
        elif c == "repo":
            code, out = cmd_repo(opts, cwd)
        elif c == "blu4":
            code, out = cmd_blu4(opts, cwd)
        elif c == "blu4-why":
            code, out = cmd_blu4_why(opts, cwd)
        elif c == "blu4-incident":
            code, out = cmd_blu4_incident(opts, cwd)
        elif c == "catalog":
            code, out = cmd_catalog(opts, cwd, int(time.time() * 1000))
        elif c == "delivery":
            code, out = cmd_delivery(opts, cwd, int(time.time() * 1000))
        elif c == "mission-pack":
            code, out = cmd_mission_pack(opts, cwd)
        elif c == "repair":
            code, out = cmd_repair(opts, cwd, int(time.time() * 1000))
        else:
            code, out = cmd_fixtures()
    except Refusal as error:
        return 1, ["Verdict FAIL (" + str(error) + ")"], []
    return code, out, []
