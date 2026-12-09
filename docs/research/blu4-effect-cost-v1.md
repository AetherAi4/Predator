# BLU4 effect cost (Lane 112)

Status: **draft**. One additive record: no contract v1 object, vector or byte changes, and no v1 incident bundle
changes.

An automatic BLU4 effect (slow, tarpit, swarm, jump) costs the traffic around it something. Until this record, nothing
signed said what, so every decision outcome read its benign cost as `unknown` ([decision outcomes](blu4-decision-outcome-v1.md)).
`blu4.effect-cost/v1` says it: for one effect, how many requests were served and failed, and how long served requests
took, during the effect and during the equal span just before it, for clients the host already knew and for clients it
had never seen.

Each claim below has one label: **measured** (seen in a recorded run), **built-not-run** (the code exists and its
tests pass, but it has not run in the setting named), or **design** (specified only).

## Who writes it

The measuring sensor signs it, with its own enrolled key (role `sensor` in the trust file). The receiver that acted
does not sign it: the same independence rule as confirmation. The receiver asks for a record at each confirmation while
the effect is in force (`interim`) and once when the effect ends (`final`), and keeps a record only if it verifies
under the enrolled sensor key and answers exactly the effect and span it asked for. A receiver without a cost link
asks for nothing and writes exactly what it wrote before. **built-not-run** outside the rehearsals named in
AETHER-PREDATOR-M `docs/research/blu4-decision-outcomes/README.md`.

The figures come from the Scrambler's `ConnectionMonitor`: its own access log beside the tempo log (time, client,
status, request time) and the host's Lane 86 known-client include. stub_status has no per-client split and no latency,
so it is not the source. Addresses are read on the host only.

## The record

An envelope `{"signatures": {"Ed25519": ...}, "statement": {...}}`, with the byte rules of contract v1: the signed
message is `blu4.effect-cost/v1`, a NUL byte, and the canonical JSON of the statement (sorted members, no whitespace,
ASCII, integers only). The signature is base64url without padding. At most 4096 bytes.

| Member | Meaning |
| --- | --- |
| `schema` | `blu4.effect-cost/v1` |
| `signer`, `signer_key_fingerprint` | the measuring sensor, as in the trust file |
| `host_id`, `effect_id`, `step` | the effect measured; `step` is one of `slow`, `tarpit`, `swarm`, `jump`, `safe-mode` |
| `effect_record` | the item digest of the effect's `blu4.response-step/v1` apply record |
| `kind` | `interim` (at a confirmation) or `final` (when the effect ended) |
| `at_ms` | when the sensor measured |
| `window_from_ms`, `window_to_ms` | the effect's span: from its apply record to the confirmation, or to its end |
| `baseline_from_ms`, `baseline_to_ms` | the equal span just before: `baseline_to_ms` = `window_from_ms`, same length |
| `known_set` | the SHA-256 of the known-client include the split used, or `"unknown"` when the host has none |
| `excluded_sources` | how many addresses a per-source step acted on in either span; they are left out of every class |
| `measured_by` | which counter produced the figures, for example `scrambler.connection-monitor/v1` |
| `figures` | `window` and `baseline`, each with `all_clients`, `known_clients` and `new_clients`, each with `requests_served`, `requests_failed`, `latency_p50_ms`, `latency_p95_ms` |

Every figure is a non-negative integer or the string `"unknown"`. Nothing is estimated:

- no cost log, or one that cannot be read: every figure is `"unknown"`;
- no known-client set: `known_clients` and `new_clients` are `"unknown"` throughout, `all_clients` is given;
- a class with no served request in a span: its latencies are `"unknown"`.

Definitions, written before any run that reports them:

- **Failed**: the answer was 5xx, 429 (a step refused it), 444 (closed with no answer) or 499 (the client gave up).
  Anything else was served, a 404 included.
- **Latency**: NGINX `$request_time` in whole milliseconds, of served requests only. It includes any delay a
  `limit_req` step added.
- **p50, p95**: nearest rank. Sort the values; take the one at position ceil(q × n), counting from 1.
- **Known**: the client's address is in the known-client include when the sensor measures. The include is not
  rewritten while any effect is in force (Lane 86).

Counts and timings only: no address, no path, no content.

## Checks a reader makes

A verifier refuses a record unless: its members are exactly those above; every member has its type; the spans line
up (`window_from_ms` ≤ `window_to_ms` ≤ `at_ms`, the baseline ends where the window starts and has its length); no
class has latency with nothing served; no p50 is above its p95; with `known_set` `"unknown"` the split is
`"unknown"`; the signer is a `sensor` in the trust file with that fingerprint; and the signature verifies.

## In an incident bundle

A cost record makes the bundle `blu4.incident-bundle/v2` (seal `blu4.incident-seal/v2`), as a swarm step or a budget
breach does; a v1 bundle with one is refused. It is ordered by `at_ms`, after the response step of the same time.
Inside the bundle it must also cite a verified apply record that comes before it, for the same host as the seal, with
the same `effect_id` and `step`, and `window_from_ms` equal to the apply record's `at_ms`.

`predator-verify blu4-incident` (Python, Node and the browser page) prints one line per cost record:

```
2027-01-15T08:00:35.000Z  cost interim      sensor fixture-edge measured slow on web-01 for 35 s against the 35 s before: known clients 70 served, 0 failed, p50 14 ms (was 12), p95 22 ms (was 18); new clients 35 served, 1 failed, p50 31 ms (was 20), p95 40 ms (was 30); 1 source the steps acted on left out  sha256:...
```

A changed, re-signed or misplaced cost record shows `UNVERIFIED` where it sits; a removed one shows `MISSING`. It is
never dropped. Vectors: [tools/blu4-effect-cost-vectors](../../tools/blu4-effect-cost-vectors/), two valid bundles and
six refusals; all eight print the same bytes in the Python shell and the web core, and match `expected/`. **measured**
in one Linux container. The Node shell runs them only on Node.js 24.18+ (ML-DSA-65); see the vectors' crosscheck.

## In a decision outcome

For an effect started by a response step, the outcome's `benign_cost` reads the `final` cost record that cites its
apply record:

- `known` when that record verifies and every figure it needs is a number. The value per effect is `effect_id`, `step`,
  `cost_record` (the record's digest), `requests_failed` for `known_clients` and `new_clients` in the window, and
  `added_latency_ms`: window minus baseline, `p50` and `p95`, for each class;
- `unknown` when there is no record, only `interim` records (the effect was in force when the bundle was sealed), or
  a figure it needs is `"unknown"`; the value keeps every number the record does give and `null` for the rest;
- `unverified` when any cost record citing the effect fails its check. The outcome is kept.

A safe-mode effect started by a contract hold has no cost record yet; its cost stays `unknown`.

## Not in this record

- Any decision. The cost is recorded, never used to choose or change an effect.
- Per-client records. A record is per effect, per class.
- Thresholds. What cost is acceptable is not written here.

AI assistance: Claude (Anthropic) wrote this note with Brandon Barrante as owner.
