# BLU4 fleet tier v1: fleet summaries and campaign notices

Status: **draft**. This page fixes two additive records that receivers in one Aether fleet exchange: a per-cycle
fleet summary and a campaign notice. Neither is a [BLU4 contract v1](blu4-contract-v1.md) schema, and no published
contract byte changes. They reuse the contract's byte rules (canonical JSON, the signed message
`schema || NUL || canonical statement`, base64url without padding) and each receiver's existing Ed25519 key. The
code lives in AETHER-PREDATOR-M (Lane 80, `predator/gen4_defense/blu4_fleet.py`). Every claim carries one label:
**measured**, **built-not-run** or **design**.

## Why

A swarm shares what it learns across targets. A single receiver sees one host, so a source that probes many hosts
lightly looks like many unrelated quiet events. The fleet tier lets receivers compare what they saw without sending
each other raw addresses.

## Keys

`key = HMAC-SHA256(fleet secret, "blu4.fleet-key/v1" || 0x00 || kind || 0x00 || value)`, lowercase hex.

| Kind | Value |
| --- | --- |
| `source` | a client address from a fired per-source entry of a [`edge.tempo`](blu4-tempo-v1.md) facts record, one spelling per address (IPv4-mapped IPv6 folded to IPv4) |
| `decoy-family` | what a [decoy](blu4-decoy-sensors-v1.md) is an instance of: `path:<scanner-list path>`, `tool:<name>`, `credential`, or `credential-endpoint` |

Every receiver in the fleet holds the same 32-byte secret; nothing outside the fleet does. A record names the key it
used by `fleet_key_id = SHA-256("blu4.fleet-key-id/v1" || 0x00 || secret)`. A key is only taken from a facts record
on the receiver's host whose SHA-256 equals the signed observation's `facts_digest`. A firing observation whose facts
are on another host is counted `unkeyed`, never guessed. Anyone with the secret can test a guessed address against a
key; the secret does not leave the fleet. **design**, implemented and **measured** in AETHER-PREDATOR-M tests

## `predator.defense.blu4-fleet-summary.v1`

One per receiver per cycle, signed by that receiver, chained by `parent` (envelope digest of its previous summary)
and `generation`. A cycle with nothing in it is still sealed: silence is reported, never skipped.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint`, `parent`, `generation` | as for every BLU4 receiver record |
| `fleet_id`, `fleet_key_id` | which fleet, which key |
| `cycle_start_ms`, `cycle_end_ms` | the receiver's clock |
| `admitted` | observations admitted in the cycle |
| `firing` | `[{rule_id, count}]`, firing observations by rule |
| `keys`, `keys_dropped` | `[{kind, key, rule_id, count}]` from firing observations, capped; the excess is counted |
| `unkeyed` | firing observations whose facts were not on this host |
| `sensors` | sensors this receiver pulls |
| `blind`, `blind_dropped` | `[{sensor, kind, from_ms, to_ms, missing}]` from the receiver's own transport `gap` and `break` events |
| `silent`, `silent_dropped` | sensors that sent nothing this cycle |
| `transport_events_head` | digest of the last transport event read, binding the summary to the full event log |
| `at_ms` | when it was sealed |

No address, path, token or facts record is in a summary. **measured** in AETHER-PREDATOR-M tests

## `predator.defense.blu4-fleet-notice.v1`

Signed by the campaign receiver when enough distinct member receivers report the same key, of the same kind,
inside a window. Both numbers are fixed in the private preregistration; a published threshold is a target to stay
under. One notice per key until it expires.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint`, `parent`, `generation` | the campaign receiver's own notice chain |
| `fleet_id`, `fleet_key_id` | as in the summaries it rests on |
| `rule_id` | `fleet.campaign` |
| `key_kind`, `key` | the shared key |
| `systems` | member receiver ids that reported it |
| `threshold_k`, `window_ms` | the rule as applied |
| `first_seen_ms`, `last_seen_ms` | from the summaries' cycle windows |
| `evidence` | sorted envelope digests of those summaries |
| `blind` | `[{system, reason, from_ms, to_ms}]`: members with a missing summary generation, blind sensors, or no summary in the window |
| `expires_at_ms` | after this the notice is no longer evidence |
| `disposition` | always `evidence` |
| `at_ms` | when it was sealed |

## What a notice may cause

Nothing by itself. A member keeps a verified notice as evidence for the [why view](blu4-why-v1.md) and its own
record. It cannot start, raise or extend a response, and it is not a plane for the safe-mode agreement or the
two-plane floor. Whether a campaign notice should ever count toward a response is an owner decision for a later
version, through the [promotion ladder](blu4-promotion-ladder-v1.md). **design**, the evidence-only boundary
**measured** in AETHER-PREDATOR-M tests

## Transport

Summaries go up and notices come down over the same pull-only mutual-TLS spool transport as observations. A receiver
serving its fleet records uses a server certificate named `urn:blu4:fleet:<id>`, and its spool server lets only the
record type it serves leave. **measured** in AETHER-PREDATOR-M tests over loopback

## Verifying

A verifier checks, for each record: exact members; canonical bytes; the Ed25519 signature over
`schema || NUL || canonical statement` under the signer's enrolled receiver key; and that `parent` / `generation`
continue the signer's chain. A missing generation in a member's summary chain is a blind span for that member. A
notice's `evidence` digests must name summaries the verifier holds. No public verifier shell checks these records
yet. **design**

## What it cannot see

- **Keys from facts it does not hold.** A sensor whose facts stay on another host contributes counts, not keys.
- **A swarm that touches fewer systems than the threshold inside the window.**
- **Load.** Throughput and latency at fleet scale are measured in AETHER-PREDATOR-M (Lane 80) with a labelled load
  harness, not here, and not as detection evidence.

AI assistance: Claude (Anthropic) wrote this page with Brandon Barrante as owner.
