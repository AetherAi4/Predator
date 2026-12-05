# BLU4 graduated response v1

Status: **draft**. Tested in one Linux container against a real NGINX; nothing has run on a guest.

This note fixes three additive records and one derived digest on top of the
[BLU4 contract v1](blu4-contract-v1.md). None adds a
schema to the contract or changes a byte of it. Code: AETHER-PREDATOR-M
`predator/gen4_defense/safe_mode/graduated.py` and AETHER-SCRAMBLER `scrambler/ghost/proxy/source_response.py`
(Lane 77). Every claim carries one label: **measured**, **built-not-run** or **design**.

## Why additive

A contract v1 capability can authorise `rotate_route` on a `route_profile` resource, but it has no way to say
*which* response step that is. Adding action names (`slow`, `tarpit`) would change what v1 accepts. Instead the
step is named by an owner-signed profile, and the profile's digest is the `resource_id` of the capability's
`rotate_route` scope entry. The frozen contract then authorises each step by exactly the profile the Scrambler
enforces. **design**

All three records use the safe-mode record shape: `{"body": {...}, "signature": base64(Ed25519(canonical(body)))}`,
where canonical is sorted-key compact JSON (UTF-8, no NaN), and a digest is `sha256:` plus the hex SHA-256 of
those bytes.

## `blu4.response-profile/v1` (owner-signed)

| Member | Value |
| --- | --- |
| `kind` | `blu4.response-profile/v1` |
| `owner_id`, `profile_id` | contract ids |
| `version` | 1 to 1 000 000 |
| `step` | `slow` or `tarpit` |
| `params` | `slow`: `rate_per_minute` (1 to 600), `burst` (0 to 100). `tarpit`: `upstream_host` (plain host), `upstream_port`, `hold_s` (10 to 600) |
| `max_sources` | 1 to 4096: most sources on this step at once |
| `max_effect_ms` | 60 000 to 3 600 000: no effect on this step may run longer |

Exactly these members. The receiver and the Scrambler each verify it with the owner's Ed25519 key. Golden vector,
in both test suites: the body in `tests/test_blu4_graduated.py` (`GOLDEN_BODY`) has digest
`sha256:ae1abe6b32a8138c23a6ca907ab97cf1f10a235084079a5d7f2e96e7afede79a`. **measured** in both suites

## `blu4.source-response/v1` (receiver to Scrambler, `POST /blu4/source-response`)

On the existing signed node-request headers (`X-Aether-Node-ID`, `-Timestamp`, `-Nonce`, `-Body-Hash`,
`-Signature` over `{node_id, timestamp, nonce, endpoint, body_hash}`), verified by the handler itself.

| Member | `apply` | `undo` |
| --- | --- | --- |
| `kind` | `blu4.source-response/v1` | same |
| `host` | the enrolled host | same |
| `op` | `apply` | `undo` |
| `effect_id` | `[A-Za-z0-9:_-]{1,128}` | the effect to end |
| `step` | `slow` or `tarpit` | `null` |
| `source` | one IPv4 or IPv6 address in canonical form, never a range | `null` |
| `profile_digest` | digest of the enrolled profile for `step` | `null` |
| `capability_digest` | envelope digest of the authorising `blu4.capability/v1` (required) | `null` |
| `not_after_ms` | after now, at most `max_effect_ms` + 30 s ahead | `null` |

The Scrambler refuses a `source` it must never act on: `400 BAD_SOURCE` for anything that is not one plain
address (a range, a name, an IPv6 zone ID, the unspecified or a multicast address), and `403 SOURCE_PROTECTED` for
an address the owner listed at enrolment, such as the front door's own egress address, the receiver or monitoring.
Behind a front door every request arrives from the door's address, so slowing it would slow everyone.

The Scrambler holds `not_after_ms` as a lease and ends the effect itself when it runs out. Undo of an effect it
already ended answers `200` with `already_ended`; of one it never had, `404 NOT_FOUND`. A receiver treats both as
done. The source address appears only here, on the signed link. **measured** in tests and in the rehearsal

## `blu4.response-step/v1` (receiver-signed, one per phase)

| Member | Value |
| --- | --- |
| `kind` | `blu4.response-step/v1` |
| `receiver_id`, `host`, `rule_id` | who, where, which rule |
| `step` | `slow`, `tarpit`, `jump` or `safe-mode` |
| `phase` | `apply`, `confirm`, `undo` or `would-hold` |
| `effect_id` | the effect, or `null` for a would-hold |
| `source_ref` | `ref:` plus 32 hex of HMAC-SHA256(receiver-local salt, address); `null` for host steps |
| `profile_digest` | the response profile, for per-source steps |
| `capability` | envelope digest of the contract capability |
| `standing` | envelope digest of the standing grant that let the step act |
| `evidence` | sorted digests: the triggering observations (`apply`), the confirming observation or jump result (`confirm`) |
| `not_after_ms` | for `apply` |
| `reason`, `at_ms` | why, when |
| `prev`, `seq` | digest of the previous record's body and its sequence number: a hash chain |

A verifier checks every signature, that `seq` counts from 1 and that each `prev` is the digest of the record
before. Removing or editing any record breaks every later link. **measured** in tests

## Per-step ladder entries

`step_rule_digest(rule_digest, step)` is the digest of `{"schema": "blu4.response-step-rule/v1", "rule_digest":
..., "step": ...}`. Each step of a rule is its own entry on the promotion ladder, with its own
`blu4.promotion-policy/v1` written before its own promotion, so one promotion can never stand for another step.
The owner's standing grant for a step names this digest, and the receiver refuses a grant that names anything
else. **design**, enforced in code and **measured** in tests
