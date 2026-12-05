# BLU4 incident bundle v1 (Lane 89)

Status: **draft**. A format note for one file the receiver writes when a response episode ends, and for
`predator-verify blu4-incident`, which checks that file and prints its timeline. Everything here is
additive: no contract v1 object, vector or byte changes, and no record defined in another note changes.

Each claim has one label: **measured** (seen in a recorded run, place named), **built-not-run** (code and
tests exist, not run in the setting named) or **design** (specified only).

## Why

An automatic response nobody can reconstruct is not incident response. Lanes 75, 77 and 78 let a receiver
slow a source, tarpit it, jump the host onto a clean backend and put it in safe mode with no person in the
loop. The records of that are spread over the receiver's journal, the response-step chain, the Scrambler's
answers and the transport event log. A bundle puts every record of one episode in one file, so anyone with
the trust file can check what was seen, what was done and when it ended, and read what is still in force.

## The file: `blu4.incident-bundle/v1`

```json
{"schema": "blu4.incident-bundle/v1", "items": [ ...records, oldest first... ], "seal": { ...envelope... }}
```

Exactly these three members. The file is strict JSON (no duplicate members, safe integers only), at most
8,388,608 bytes and 4,096 items. Every record is carried verbatim; the bundle adds nothing to any of them.

### What goes in

| Record | Signed by | Checked with the trust file | Which part of the episode |
| --- | --- | --- | --- |
| `blu4.observation/v1` | sensor | yes, contract v1 | what was seen: every observation a decision or step cites |
| `blu4.would-hold/v1`, `blu4.hold/v1` | receiver | yes, contract v1 | what was decided |
| `blu4.capability/v1` | owner, hybrid | yes, contract v1 | the authority every step and action cites |
| `predator.defense.blu4-standing-capability.v1` | owner, hybrid | yes, Ed25519 and ML-DSA-65 | the standing permission each automatic step acted under (Lane 75) |
| `blu4.response-step/v1` | receiver | yes | apply, confirm, undo or would-hold of slow, tarpit and jump ([graduated response](blu4-graduated-response-v1.md)) |
| `scrambler.jump-result/v1` | Scrambler jump key | by citation (below) | the jump: from and to backend, the frozen backend and its tree digest ([evidence jump](blu4-evidence-jump-v1.md)) |
| `blu4.action/v1` | receiver | yes, contract v1 | safe mode applied |
| `blu4.serving-probe/v1` | prober | by the seal only (below) | safe mode confirmed serving |
| `blu4.recovery/v1` | receiver | yes, contract v1 | safe mode undone |
| `predator.defense.blu4-transport-event.v1` | receiver | yes | every gap or break that left a sensor blind during the episode (Lane 60) |

Records are ordered by time: authority records at their `not_before_ms`, observations and decisions at
`at_ms`, the serving probe at `measured_ms`, a blind span at its start, and a jump result just after the
confirm record that cites it. Within one millisecond, observations come before decisions, decisions before
actions, and response steps keep their own sequence.

**Gaps.** Only gaps the receiver signed are carried: Lane 60 `gap` and `break` events whose blind span
reaches into the episode or the ten minutes before it. A sensor that simply went silent is shown blind by the
coverage map, which works it out from absence; absence is not a record, so it is not in the bundle. **design**

### Two record shapes the shells did not read before

- A **response step** and a **serving probe** use the safe-mode record shape,
  `{"body": {...}, "signature": base64(Ed25519(canonical(body)))}`, standard base64 with padding.
- A **jump result** goes in as an attachment, `{"attachment": "scrambler.jump-result/v1", "canonical": "<text>"}`,
  where `<text>` is exactly the bytes the receiver digested when it confirmed the jump. The Scrambler's result
  carries decimal seconds, which strict JSON does not allow as numbers; as text the citation can be checked
  byte for byte, and the shells read only the members the timeline shows.

Every string in every record is ASCII.

### The seal: `blu4.incident-seal/v1`

A contract-style envelope, `{"signatures": {"Ed25519": ...}, "statement": {...}}`, signed by the receiver with
the contract v1 byte rules: the ASCII schema, one NUL byte, the canonical statement.

| Member | Value |
| --- | --- |
| `schema` | `"blu4.incident-seal/v1"` |
| `signer`, `signer_key_fingerprint` | the receiver, as in its trust entry |
| `bundle_id` | contract id; `incident-` and 24 hex of SHA-256 of `host|opened_ms` |
| `host_id` | the host the episode was on |
| `opened_ms`, `closed_ms` | the first and last record of the episode; `opened_ms <= closed_ms` |
| `items` | the digest of every item, in bundle order: `sha256:` and the hex SHA-256 of the item's canonical JSON |
| `at_ms` | when the bundle was sealed |

For a contract envelope the item digest is the envelope digest everyone already uses.

## Checks (`predator-verify blu4-incident <bundle> --trust <blu4.trust/v1>`)

Each item is checked on its own first, then against the others. A failing item is printed as `UNVERIFIED`
with its reason and digest, in its place; it is never dropped. **built-not-run** on a guest; **measured** on
the vectors (below)

1. **Seal.** Exact members, a trusted receiver, the fingerprint, the signature. If it fails, every item is
   still checked and printed, nothing is sealed-only trusted, and "still in force" is not worked out.
2. **On its own.** Contract objects: the full contract v1 check, links included, against earlier verified
   items; an observation whose parent is not in the bundle continues its sensor's chain from before the
   episode and is said to. Standing capabilities: exact members, the owner key, both signatures. Response
   steps: exact members, the receiver key, the signature, and the chain: each step's `seq` is one above the
   step before it in the bundle and its `prev` is that step's body digest. A step that fails on its own does
   not also fail the one after it. Transport events: exact members, the receiver key, the signature.
3. **Seal listing.** Every item must be listed in the seal, in the seal's order. A seal digest with no item
   prints a `MISSING` line.
4. **Citations.** A standing capability must rest on a verified capability in the bundle. A response step must
   cite a verified capability, a verified standing capability for its own step, host and rule, and only
   evidence that is a verified observation or jump result in the bundle. A jump result must be cited by a
   verified jump confirm record: that receiver signature is what vouches for it, because the Scrambler's key is
   not in a `blu4.trust/v1` file.
5. **Sealed only.** The serving probe's signer is the independent prober, whose key is not in the trust file.
   It is vouched for by the seal alone, and its line says so.

PASS needs a verified seal, every item verified, no `MISSING` line and as many items as the seal lists.

## The timeline

Built from the verified records alone: no receiver state, no clock, no network. One line per item:
time (UTC), a short label, a plain sentence, the item digest. Then **still in force at close**, worked out
from verified records only: standing permissions and capabilities that outlive `closed_ms`, the frozen
backend until its freeze ends, any applied step with no undo in the bundle, and safe mode with no recovery.
It explains the records. It does not say whether the traffic was an attack and adds no advice.

## No address, no key

A bundle holds names, digests, counts and times. A per-source step names its source by the receiver's keyed
reference (`ref:` and 32 hex), never the address. Records carry key fingerprints, never keys. The writer refuses
a bundle in which any string reads as an IPv4 or IPv6 address, holds a trusted public key in any common
encoding, or holds a long mixed-case base64 run outside a signature or digest. **measured** in the
AETHER-PREDATOR-M tests; the vector cross-check scans every vector for an IPv4 address or a trusted key.

## Producer and vectors

AETHER-PREDATOR-M `predator/gen4_defense/safe_mode/incident.py` writes bundles: `episodes()` finds them (an
episode opens at the first decision while nothing is in force and closes once nothing is in force and ten
minutes pass with no new decision), `build_bundle()` and `write_bundle()` write one, and `EpisodeBundler`
writes each closed episode once, remembered in the journal across restarts. **built-not-run** in a receiver
loop; nothing ran on a guest.

`tools/blu4-incident-vectors/` holds one CONTROLLED synthetic episode written by that code
(`scripts/blu4_lane89_vectors.py`, Predator's published fixture keys, stand-ins for the Scrambler endpoints,
the jump link and the ladder): slow, tarpit, jump and safe mode on one host, each with apply, confirm and undo,
plus one route-sensor gap. Fifteen refusal cases each change the valid bundle once after sealing: eight alter
one record, four remove one, one reorders two, one removes a record and its seal entry, one re-seals with a key
the trust file lacks. `expected/` is what every shell must print. `crosscheck.mjs` checks the Python shell
against `expected/`, and the Node shell against it byte for byte on Node.js 24.18+.

| Shell | Where it ran | Result |
| --- | --- | --- |
| Python (`tools/verify_core`) | Linux cloud container, Python 3.13, cryptography 50.0.1 | 16 of 16 as expected |
| Node (`tools/verify-core`) | same container, Node.js 22.23; ML-DSA-65 calls routed to the page's vendored noble bundle by a test-only preload, because Node 22 has none | 16 of 16 byte-identical |
| Browser page (`predator-verify.html`) | same container, headless Google Chrome 158, `test/browser.test.mjs --browsers chromium` | 16 of 16 byte-identical; a dropped bundle plus trust file passes, a bundle with its action removed fails naming the record |

The Node shell's own `node:crypto` ML-DSA-65 path and the page in Firefox run in the workflow
(`predator-verify.yml`); hosted CI has not run them for this change.

## Metric

Seconds for a first-time reader, given the bundle and the trust file, to say what happened and what is still
in force. **Not measured yet.** Protocol, written before any timing: one person who has not seen BLU4 before
gets `valid/bundle.json`, `trust.json` and the one command; the clock runs from the command finishing until
they have said, in their own words, the four steps taken, when the last one ended, and the three kinds of thing
still in force. One attempt, no coaching, the time reported as measured.

## Out of scope

Advice the records do not support; uploading a bundle anywhere. The bundle is written to the receiver's own
disk and goes nowhere on its own.
