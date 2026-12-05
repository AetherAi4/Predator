# BLU4 decoy sensors v1

Status: **draft**. This page fixes what a decoy touch looks like on the wire and the one new record Lane 79 adds,
`blu4.decoy-listing/v1`. It adds no schema to the [BLU4 contract v1](blu4-contract-v1.md) and changes none of its
bytes, and it does not change the `engagement.scope/v1` receipt. The code is in AETHER-PREDATOR-M (Lane 79). Every
claim carries one label: **measured**, **built-not-run** or **design**.

## Why

A swarm spreads thin: each system sees a little, so no single threshold trips. A decoy is something no legitimate
client ever touches. The more a swarm explores, the surer it touches one.

## Decoys

Each install draws its own set and keeps it private (`blu4.decoy-set/v1`, mode 0600, never sent anywhere):

| Kind | What it is | Answer it gets |
| --- | --- | --- |
| path | a path scanners ask for, kept only if nothing the service publishes mentions it and the service refuses it (401, 403, 404, 410) | whatever the service already answers: a refusal |
| credential | one random token in a file the owner names; enrolled nowhere. Its shape is not published here: a decoy that can be told apart by its shape is not a decoy | no authentication anywhere |
| tool | one MCP tool, listed and enrolled on an owned server, granted to no agent | JSON-RPC `-32603 internal error`, no data |

No decoy answers with real data. **built-not-run** on a guest; tested in a container against a real NGINX.

## A touch on the wire

A touch is an ordinary `blu4.observation/v1`:

| Member | Value |
| --- | --- |
| `rule_id` | `decoy.touch` |
| `state` | `firing` |
| `plane` | `edge` (NGINX for paths and the credential; the tool-server side for MCP, as Lane 54 assigns it) |
| `observation_id` | `decoy.<decoy id>.<sequence>`, where a decoy id is `dp-`, `dc-` or `dt-` and 8 hex digits |
| `parent`, `generation` | the next link in that sensor's own chain |
| `facts_digest` | digest of the private facts (`blu4.decoy-touch-facts/v1`: decoy ids, status, time, sequence, and how many touches beyond the per-tick cap were coalesced into this one) |

The decoy id is opaque: it says which decoy without saying what the decoy is. No observation or facts record carries
a request body, a header, a token or an argument value. For paths and the credential, NGINX does the comparison and
logs only `<msec> <status> <path id> <credential id>`.

**What a touch may cause.** `decoy.touch` is never a plane in the safe-mode agreement and never fills a coverage
cell. On its own, at ladder rung `hold` and with the stop switch clear, it may raise the lowest response step: one
receiver alert per decoy, which expires. Safe mode stays with the hold rule's own two-plane gate. **built-not-run**

The rule is written down as a `blu4.rule-definition/v1` document; its digest is the rule digest the promotion ladder
names for `decoy.touch`:

```json
{"alone":"alert","code":"predator.gen4_defense.decoy.response.ceiling","counts_as_safe_mode_plane":false,"kind":"decoy-touch","rule_id":"decoy.touch","schema":"blu4.rule-definition/v1","state":"firing"}
```

Rule digest (SHA-256 of those canonical bytes): `sha256:56dd48c8b01bc60f067c444b60c5a89d405229b076de660ad2a55b03c030511b`.

## `blu4.decoy-listing/v1`

An R4D run must not mistake its own touches for an incident, so the owner lists the decoys a run may touch. The
`engagement.scope/v1` subject is closed, so the list is a companion record bound to the receipt by digest and signed
by the same scope key.

```json
{
  "statement": {
    "schema": "blu4.decoy-listing/v1",
    "issuer": {"alg": "ed25519", "fingerprint": "sha256:…", "public_key": "<base64 DER>"},
    "scope_digest": "sha256:<digest of the engagement.scope/v1 receipt>",
    "engagement_id": "…",
    "host_id": "…",
    "decoys": [{"decoy_id": "dp-1a2b3c4d", "kind": "path", "digest": "sha256:…"}],
    "issued_at": "2026-12-05T19:00:00Z"
  },
  "signature": "<128 lowercase hex>"
}
```

- Bytes: canonical JSON as in `engagement.scope/v1` (sorted keys, no whitespace). The signed message is
  `blu4.decoy-listing/v1 || 0x00 || canonical(statement)`, Ed25519, signature as lowercase hex.
- Members are exactly those above. `decoys` has 1 to 64 entries with distinct ids. Each `digest` is SHA-256 over the
  install's private salt followed by canonical `{"kind", "value"}`, so a leaked listing does not say which common
  paths are decoys.
- A verifier refuses a listing whose issuer is not the pinned scope key or whose `scope_digest` is not the receipt
  the run was admitted under.
- A touch of a listed decoy inside a run's window is `expected`; any other touch is an `incident`.

**built-not-run**: signing, verification and classification are tested; the range harness does not load a listing
yet.

## Metric

Share of preregistered chain runs that touch a decoy before their first real finding. The first real finding of a run
is the start of its first step record with catalog ordinal 2 or more. Fixed before any run in AETHER-PREDATOR-M
`docs/research/blu4-decoy-sensors/PREREG.md`. No chain is changed or added to reach a decoy. **design**
