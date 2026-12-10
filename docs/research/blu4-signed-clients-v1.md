# BLU4 signed clients (Lane 116)

Status: **draft**. Additive records only: no contract v1 object, vector or byte changes. The code lives in
AETHER-SCRAMBLER (`scrambler/ghost/proxy/signed_clients.py`, the front tier, the swarm step) and AETHER-PREDATOR-M (the
tempo sensor and the graduated response). Each claim has one label: **measured**, **built-not-run** or **design**.

## Why

Swarm mode paces every client a host has not seen in two benign windows. That is right for a stranger and costly for
a trusted agent, service or monitor that is new to the host. Pacing strangers less would weaken the defence, so a
trusted client is given a way to stop being a stranger: it signs each request with a key the owner enrolled.

## Enrolment — `blu4.client-key/v1`

`{"body": {...}, "signature": base64}`; the signature is Ed25519 by the owner key over the body's canonical JSON
(sorted members, no whitespace). The client never signs its own enrolment; the edge refuses one that does not verify
against the enrolled owner.

| Member | Value |
| --- | --- |
| `kind` | `blu4.client-key/v1` |
| `owner_id` | the enrolled owner |
| `key_id` | 1–64 of `A-Za-z0-9._:-`, starting with a letter or digit |
| `role` | `agent`, `service` or `monitor` |
| `alg` | `ed25519` |
| `public_key` | 64 lowercase hex: the raw Ed25519 public key |
| `hosts` | 1–64 distinct host ids the key may be recognised on |
| `not_before_ms`, `not_after_ms` | integers; the window is at most 366 days |

Two enrolments of one key id with different public keys make that key id unusable until the owner removes one.

## Revocation — `blu4.client-key-revocation/v1`

Same envelope and signer. Members: `kind`, `owner_id`, `key_id`, `revoked_ms`. Permanent for that key id. An expired
or revoked key is a stranger again from its next request. **measured** on real NGINX

## The signature a client sends (RFC 9421)

`Signature-Input` and `Signature`, one signature each, in canonical form. Accepted:

- `alg="ed25519"`; `created`, `keyid` and `nonce` (16–128 characters) required; `expires` optional; no other parameter;
- covered components include `@method`, `@authority` (or `@target-uri`) and the path (`@path`, `@target-uri` or
  `@request-target`), and the query when the request has one; no component parameters; never the signature fields.

Example input: `sig1=("@method" "@authority" "@path" "@query");created=1800000000;keyid="agent-1";alg="ed25519";nonce="…"`.
The RFC's Appendix B.2.6 example verifies under the edge's code. **measured**

The edge refuses nothing. An unsigned, malformed, stale or future, replayed, unknown, expired, revoked or wrongly
signed request is a stranger, and swarm mode paces it as before. The freshness window and per-key limits are host
settings and stay out of public notes.

## What leaves the verifier

A keyed reference, never the key id: `kr1:` followed by the first 32 hex digits of HMAC-SHA256(ref key, key id). The
ref key is held by the host (fleet-wide if refs should match across hosts).

**Counts — `blu4.signed-client-counts/v1`** (a 0600 file on the host, read by the tempo sensor): `host`, `since_ms`,
`at_ms`, `keys_enrolled`, `keys_live`, `keys_revoked`, `invalid_records`, `store_digest` (SHA-256 over the sorted
record digests), `by_ref` (per ref: `verified`, `stale`, `replay`, `bad_signature`, `malformed`, `expired`, `revoked`,
`not_yet_valid`, `rate_limited`, `conflict`; cumulative since `since_ms`), `unattributed` (`unsigned`, `malformed`,
`unknown_key`).

**Signed log** (inner proxy): one line per signed request, `$msec $remote_addr $status $http_x_aether_client_ref`.

## What the tempo sensor adds to its private facts

Only when configured, so older facts are unchanged byte for byte. They stay on the sensor; only their digest is
signed (as in the [tempo rule](blu4-tempo-v1.md)).

- `admission.signed_requests`: requests in the window that were signed; they are not counted as unknown.
- `per_source.listed[].admitted`: the swarm step does not pace this source (known set, or a signed request from it).
  A firing admitted source is listed first.
- `signed_clients`: `refs_seen`, `requests`, `by_ref` (per ref `requests`, `served`), and `verifier` (the counts
  above, when the counts file is readable).

## What the receiver does differently

One thing. While a swarm step is in force the receiver starts no per-source step for a firing source the swarm step
already paces; a firing source marked `admitted` is slowed like anyone else. **measured** in AETHER-PREDATOR-M tests

## Out of scope

Third-party identity providers, client-side challenges, and trusting any header that is not signed.
