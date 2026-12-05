# BLU4 evidence jump onto a clean backend (Lane 78)

Status: **draft**. A format note for records added in AETHER-SCRAMBLER and AETHER-PREDATOR-M. All of them are
additive and sit beside [BLU4 contract v1](blu4-contract-v1.md); no contract object, vector or byte changes.
None of these records is a contract v1 envelope, and none may be cited as a parent by one.

Each claim has one label: **measured** (seen in a recorded run, place named), **built-not-run** (code and tests
exist, not run in the setting named), or **design** (specified only).

## Why

Moving traffic only helps if the place it lands holds nothing the attacker left behind. Before Lane 78 the
ghost daemon did nothing to the backend it switched to: a health check and an upstream rewrite. A file planted
on a backend came back into service on the next timer jump. A jump now lands on a backend rebuilt from a
known-good image and checked before it serves, and the backend it leaves is frozen with its contents intact for
incident response.

## The request

`POST /blu4/jump` on the Scrambler API, signed on the same header scheme as `/blu4/safe-mode/cutover`
(`X-Aether-Node-ID`, `-Timestamp`, `-Nonce`, `-Body-Hash`, `-Signature` over
`{node_id, timestamp, nonce, endpoint, body_hash}`, Ed25519, 30-second window, nonce never reused).
Body, canonical JSON, exactly these members:

| Member | Meaning |
| --- | --- |
| `kind` | `"blu4.jump/v1"` |
| `host` | the enrolled host |
| `effect_id` | idempotency key; a repeat returns the stored result |
| `capability_digest` | `sha256:` envelope digest of the authorising capability, or `null` |
| `expires_at_ms` | the request is refused after this; at most 5 minutes ahead |

The receiver sends it only for a rule whose ladder holds a valid promotion to `hold`. **built-not-run** on a guest

## Answers

| Status | `error` | `next_step` |
| --- | --- | --- |
| 200 | — | — |
| 202 | `JUMP_OUTCOME_UNKNOWN` | — (reconcile by `effect_id`, never resend) |
| 403 | `JUMP_STOPPED` (stop switch) | — |
| 409 | `SAFE_MODE_ACTIVE`, `CURRENT_BACKEND_UNKNOWN` | `safe-mode` for the latter |
| 409 | `NO_CLEAN_TARGET`, `TARGET_RESTORE_FAILED`, `TARGET_NOT_CLEAN`, attestation errors | `safe-mode` |
| 429 | `JUMP_CAP_REACHED` | `safe-mode` |
| 502 | the proxy error class (prior config restored) | `safe-mode` |

`next_step: "safe-mode"` tells the receiver to run its own safe-mode entry. The Scrambler never enters safe
mode on its own.

## Records

All Ed25519, `{"body": …, "signature": base64}`, signature over the canonical JSON of `body`. Names, digests,
counts and timings only. No file contents, request bodies or credentials.

| Kind | Signed by | Members |
| --- | --- | --- |
| `scrambler.backend-manifest/v1` | owner | `owner_id`, `manifest_id`, `version`, `files` (`{path, sha256, size}`, sorted), `file_count`, `tree_digest` |
| `scrambler.backend-attestation/v1` | backend | `backend_id`, `nonce`, `tree_digest`, `file_count`, `at_ms` |
| `scrambler.backend-identity/v1` | backend | `backend_id`, `restore_id`, `tree_digest`, `manifest_digest`, `restored_at_ms` |
| `scrambler.backend-freeze/v1` | backend | `backend_id`, `effect_id`, `tree_digest`, `file_count`, `frozen_at_ms`, `expires_at_ms` |
| `scrambler.jump-result/v1` | Scrambler jump key | `host`, `effect_id`, `capability_digest`, `from_backend`, `to_backend`, `restore_id`, `manifest_digest`, `target_tree_digest`, `frozen {backend, tree_digest, file_count}`, `freeze_expires_at_ms`, `fired_at_ms`, `switch_seconds`, `serving_seconds`, `serving_seen_at_front` |

`tree_digest` is SHA-256 over canonical `{"entries": [...]}` of the served root, sorted by path, excluding the
identity file. A symlink or special file is listed by type, so it can never match a manifest.

The identity record is served at `/.well-known/aether-backend.json` on the backend. The receiver confirms a
jump by fetching it **through the public front** and checking the new backend's enrolled key, the
`restore_id` and the `tree_digest` from the result. A result whose backend does not answer at the front is
`JUMP_UNCONFIRMED`, however well it is signed.

## Rules

- The target is rebuilt from the owner's image, each file checked against the manifest as it is copied, then
  attests against a fresh nonce. Any mismatch: no switch. **built-not-run** on a guest; **measured** in a
  cloud-container rehearsal.
- The old backend is frozen: no traffic, files untouched, digest recorded. Until `expires_at_ms` it cannot be
  restored, jumped to, or reached by the timer. **measured** (container)
- At most 3 jump attempts per trailing hour, failed attempts included, persisted across restarts. **measured**
  (container, run 1: 18 of 20 triggers answered `JUMP_CAP_REACHED`; unit tests: 20 triggers, 3 executed)
- The stop switch (`BLU4_MODE`, observe-only proxy, or the enrolled stop file) is checked before any work and
  again just before the proxy write. **built-not-run** on a guest
- Expiry and reversal: the freeze ends at `freeze_expires_at_ms`, after which the backend is rebuilt from the
  image before it can serve again; the switch itself is undone by the next jump or timer switch. **design**
  (no owner command to end a freeze early)

## Measured so far

Two runs of the AETHER-SCRAMBLER rehearsal (`scripts/lane78_jump_rehearsal.py`), both in an Anthropic cloud
container with NGINX 1.24, two loopback backends and about 200 GET/s of load. Not an Aether-owned guest; the
acceptance run on a guest has not happened.

| Run | Result | Seconds firing → serving | Failed GETs in window | ConnectionMonitor dropped |
| --- | --- | --- | --- | --- |
| 1 | did not pass: harness used the TLS deploy template, every switch failed validation and nothing moved | — | 0 of 999 | 0 |
| 2 | passed all five preregistered checks | 0.019 | 0 of 1,000 | 0 |

ConnectionMonitor reads NGINX `stub_status` active connections; with a load client that opens a fresh
connection per request this is a weak signal, and the client's own failure count is the one to read.
