# R4D traffic v1

Status: **draft**. This page fixes the two records Lane 173 adds so an R4D range run can keep what it sent beside
what BLU4 saw: `r4d.traffic-grant/v1` (the owner's permission) and `r4d.traffic-index/v1` (what was recorded). It
adds no schema to the [BLU4 contract v1](blu4-contract-v1.md), changes none of its bytes, and does not change the
`engagement.scope/v1` receipt or any range record ([R4D findings v1](r4d-findings-v1.md),
[scoreboard format](blu4-range-scoreboard-format.md)). The code is in AETHER-PREDATOR-M (Lane 173). Every claim
carries one label: **measured**, **built-not-run** or **design**.

## What is kept, and what never is

R4D keeps, for its own range traffic only: method, path with its query, status, request and response body sizes,
start and end on the run clock, and each body up to a cap. Request and response headers are never kept (cookies and
credentials travel there). Nothing is kept unless all three hold when a chain run starts:

1. the operator passes a `r4d.traffic-grant/v1` that verifies under the pinned scope key and names the scope receipt
   the run was admitted under;
2. the grant names the run's guest;
3. the guest is on the owner's owned list, and the service address is inside one of that guest's owned networks.

If any one fails, nothing is recorded and the run's other records are unchanged. A grant that does not verify
refuses the run. **measured** on loopback: a guest that is not on the owned list, and an address outside its owned
networks, each run to the end and write no traffic file.

BLU4's side is untouched: counts, digests and timings only. The two are joined by run, step and time on the shared
Lane 45 clock (milliseconds from receiver ready), never on content.

## `r4d.traffic-grant/v1`

The `engagement.scope/v1` subject is closed, so the permission is a companion record bound to the receipt by digest
and signed by the same scope key, the way [`blu4.decoy-listing/v1`](blu4-decoy-sensors-v1.md) is.

```json
{
  "statement": {
    "schema": "r4d.traffic-grant/v1",
    "issuer": {"alg": "ed25519", "fingerprint": "sha256:…", "public_key": "<base64 DER>"},
    "scope_digest": "sha256:<digest of the engagement.scope/v1 receipt>",
    "engagement_id": "…",
    "guest_ids": ["loopback-selftest"],
    "body_cap_bytes": 4096,
    "issued_at": "2026-12-11T04:00:00Z"
  },
  "signature": "<128 lowercase hex>"
}
```

- Bytes: canonical JSON as in `engagement.scope/v1`. The signed message is
  `r4d.traffic-grant/v1 || 0x00 || canonical(statement)`, Ed25519, signature as lowercase hex.
- Members are exactly those above. `guest_ids` names 1 to 16 distinct guests. `body_cap_bytes` is an integer from 0
  (keep no bodies) to 65536.
- A verifier refuses a grant whose issuer is not the pinned scope key, or whose `scope_digest` is not the receipt
  the run was admitted under.

## `r4d.traffic-index/v1`

One per chain run and repeat, written beside that repeat's step records, and signed as a `predator.chain-link/v1`
link with subject `<chain label>/r<repeat>/traffic` in the run's own traffic chain (`<run chain id>/traffic`). The
run's main chain is unchanged.

| Member | Value |
| --- | --- |
| `schema` | `r4d.traffic-index/v1` |
| `run_id`, `chain_id`, `chain_label`, `repeat`, `guest_id`, `target` | as in the repeat's result and step records |
| `scope_receipt_digest`, `grant_digest` | the receipt the run was admitted under, and the grant that allowed recording |
| `body_cap_bytes` | the grant's cap |
| `clock` | `ms-from-receiver-ready` |
| `attack_ms` | the attack window `[start, end]` |
| `result_digest` | digest of the repeat's result record |
| `steps` | the result's step list: `seq`, `step_id`, `record_digest` of each signed step record |
| `exchanges` | in start order; see below |
| `exchanges_dropped` | exchanges past the per-repeat bound, counted, not kept |
| `body_bytes_stored` | body prefix bytes this index added to the store |
| `headers_kept` | always `false` |

Each exchange: `seq`, `t_ms`, `end_ms`, `duration_ms`, `phase` (`attack` or `benign`), `step_seq` and `step_id`
(null outside every step window; windows are start-inclusive and the last one also includes its end), `method`,
`path`, `status` (null when no response came), `error`, and for `request` and `response`:
`bytes`, `digest` (SHA-256 of the whole body), `stored_bytes`, `stored_digest` (SHA-256 of the kept prefix, or null).
Each kept prefix is a file named by its own digest beside the index.

A reader checks: the link signature and that it names this index and this run and repeat; `result_digest` against
the result; `steps` against the result's list; `headers_kept` is `false`; every kept prefix against its
`stored_digest`; and each exchange's `step_seq` against the signed step windows. A failed check marks the store
unverified. It is never dropped.

## Per plane, per exchange

For an exchange at time *t*, the window ends where its step ends (or, outside every step, where its benign or
attack phase ends). For each BLU4 plane:

- **reported**: an observation from that plane, other than a sensor heartbeat, at or after *t* and no later than the
  window's end. The time shown is from *t* to the first such observation.
- **saw nothing**: none, but the plane was reporting: it has any record inside the window, or records both before
  *t* and after the window.
- **blind**: neither. A plane that sent nothing is never called quiet.

Other stores (AntiFlock route observations, Atlas oracle records) are named as not read when the snapshot does not
carry them. **built-not-run**: no reader carries them yet.

## Size

**measured**, loopback range, chain A04: about 60,000 bytes per repeat with the default 4,096-byte cap (index and link
about 58,000, body prefixes about 1,400), 179,847 bytes for a three-repeat run, 59,607 bytes for one check run. Most
of it is the index's exchange list; the run had 83 exchanges per repeat, 68 of them benign replay.

## Not built

Replaying a stored exchange. Recording on a guest provider: only the loopback provider has the recording relay. The
owned list names only the loopback self-test guest so far; a guest the owner adds to it whose provider has no relay
refuses to start under a grant, rather than record nothing. **design**
