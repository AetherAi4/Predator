# Mission steering v1

Status: **draft**, Lane 167. Every claim carries one label: **measured**, **built-not-run** or **design**.

An R4D mission run can now be steered from its exploration graph in the Predator console: advance a node, branch it
with another chain or another model driver, hold it, prune it, or stop the run. Each of those is one record signed
with the operator's key by the same local signer that signs [approvals and task starts](console-approvals-v1.md).
The page never holds the key, and the run decides what a steer does, at its next step boundary.

This note adds one signed format and one unsigned one, and says what this lane writes in a third. None changes a
byte of the [BLU4 contract v1](blu4-contract-v1.md). The signed record uses the contract's byte rules and is signed
by an operator enrolled in the same `blu4.trust/v1` file.

The mission record itself (`predator.mission/v1`) and the driver record (`predator.driver/v1`) belong to Lane 164
([R4D missions v1](r4d-mission-v1.md)). A steer names a mission by id and by the digest of its signed record.

**Lane 182.** This lane first built its own steer and coverage shapes, before Lane 164 landed. They are gone: the
run reads the mission with Lane 164's verifier and acts on Lane 164's `predator.mission-steer/v1` exactly as
[R4D missions v1](r4d-mission-v1.md) defines it, with its optional `limits` member, and writes Lane 164's
`predator.mission-coverage/v1`. What changed from the shape below: `with` always has both `chain_id` and
`driver_id` (each `null` when unused), a `branch` always names the chain it opens (the same chain with another
driver is that chain named again), `advance` may not change the driver (the run refuses it, on record), `speed` is
present as `null` when unused, money is exact USD text (two places), `fanout_width` is at most 32, and there is no
`shown_at_ms`: it was only checked as `shown_at_ms <= at_ms`, which the signer already made true. The table below is
kept as the record of what Lane 167 first shipped.

## `predator.mission-steer/v1` as Lane 167 first built it (superseded by Lane 182, see above)

Envelope `{"signatures": {"Ed25519": ...}, "statement": ...}`, canonical, at most 32768 bytes. The signed message is
the ASCII schema, a NUL byte, and the canonical JSON of the statement.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | the operator's id and key fingerprint in the trust file |
| `mission_id`, `mission_digest` | the mission and the digest of its signed record. A steer for another version of the mission is refused |
| `node_id` | the node in the run's graph the action applies to (`root` is the mission itself) |
| `action` | `advance`, `branch`, `hold`, `prune` or `stop` |
| `with` | an object. For `branch`, a `chain_id`, a `driver_id` or both, at least one different from the node's. For `advance`, empty: it keeps the node's chain and driver. For the others, empty |
| `speed` | optional: `step`, `to_finding` or `to_budget` |
| `limits` | optional, not empty: any of `usd_total` and `usd_per_role` (decimal dollar strings, at most six places) and `fanout_width` (1 to 64) |
| `nonce` | 32 lowercase hex digits |
| `shown_at_ms`, `at_ms` | when the page showed the graph the operator acted on, and when the steer was signed. `shown_at_ms <= at_ms` |

Money is never a JSON number in these records, so every reader hashes the same bytes.

## What a run does with a steer

The run reads its inbox at step boundaries and nowhere else. A steer written while a step runs waits for the end of
that step.

- A steer acts only if it verifies under an operator key enrolled in the trust file, names this mission and this
  version of it, and was signed recently. A forged one, the same record read a second time, a new record reusing a
  nonce, or an old one is **refused**, and the refusal is written to the run's journal with the reason. Each file is
  read once.
- `advance` and `branch` start the next step from the node. `hold` lets nothing more run from the node until someone
  advances it. `prune` marks the node and everything under it done. `stop` ends the run.
- `limits` may lower or raise the total, the per-role cap and the fan-out width mid-run, never above what the mission
  record signed. The local signer refuses to sign such a steer, and the run refuses it if one arrives anyway.
- `step` pauses after every step. `to_finding` pauses when a fact proves a finding or a role is held. `to_budget`
  runs until the wrap-up reserve.
- **Wrap-up reserve.** When the budget left reaches the mission's reserve, or the next step's cap would reach into
  it, the run starts no more steps and writes its coverage and findings. A later steer that raises the total back
  within the signed amount can resume it.
- A step that settles over its cap still lands. If the total is then over, the run stops for good and still writes
  its coverage and findings.
- A finding is **verified** only when the step that found it carries a native check's receipt digest. Otherwise it
  is a hypothesis.

## `predator.mission-run/v1` (unsigned journal)

One canonical JSON object per line. Each line is `{schema, mission_id, seq, prev, at_ms, kind, body}`, where `seq`
counts from 0 and `prev` is the `sha256:` digest of the previous line's bytes (`null` on the first). A journal whose
chain breaks is refused whole.

| `kind` | `body` |
| --- | --- |
| `opened` | the mission's digest, brief, place (`repo` + `commit`, or `target`), chain ids, roles with their drivers in order, limits in micro-dollars, speed, `data_leaves_machine` |
| `steer` | the file name, the record digest, `applied` or `refused` and the reason; for a record that verified, its nonce, action, node, signer and time; for an applied one, the chain and driver it resolved to and any limits it set |
| `step` | the new node, its parent and depth, its chain and driver override, each role's driver, cap and settled cost in micro-dollars and outcome (`nothing`, `fact`, `held`), and the facts it yielded, each with a digest and any finding it proves (with a check receipt digest or `null`) |
| `pause` | why, in words, and what one click would do next: an action, a node, a chain, a driver and the most it may cost |
| `stopped` | why, whether it is final, the next click if any, the coverage record and its digest, and the findings |

No line carries a model key, a token, a prompt or a model's output. Drivers are named by id only.

The graph is a fold of these lines. The engine (`missions/steer.py`) and the console (`src/missiongraph.js`) each
fold the same journal to the same canonical JSON, and both refuse a broken chain.

## `predator.mission-coverage/v1` (unsigned, written at stop)

Lane 164's shape, checked by its `check_coverage` before it is written (Lane 182): `{schema, mission_id,
mission_digest, chains}`, each row `{chain_id, state, reason, records}`, sorted by chain id. `records` are the journal
lines and fact digests behind the state, plus a native check's receipt digest for a `verified` row. This lane never
writes `not_applicable`, so `reason` is `null`. The `stopped` line carries the coverage digest, so a coverage file
that changed after the run stopped no longer matches its journal.

## What does not move

- A repo mission is analysis on a local clone at a pinned commit. It never touches the upstream project.
- Chains run against a live host only on Aether-owned guests and only from the preregistered set. Steering adds no
  chain and no technique.
- The console shows a chain's id and never its step text. No lane and no console opens an upstream issue or PR.

## What `predator-verify` checks

A steer is Lane 164's record, so `predator-verify blu4` checks it as [R4D missions v1](r4d-mission-v1.md) says,
including its `limits` against the mission when the mission is in the same run. The run journal is not read by the
verifiers. **measured** on the mission vectors.

## Status

| Piece | Label |
| --- | --- |
| Steers verified, refused and recorded; limits, speeds, the wrap-up reserve and an over-budget stop that still writes coverage | **measured** in AETHER-PREDATOR-M tests (`tests/test_mission_steer.py`), Python 3.13, in a Claude cloud workspace |
| The console's fold equal to the engine's on the same journals, and both refusing a broken chain | **measured**, Node 22.23 and Python 3.13, same workspace |
| A run with a scripted model stepped three times, branched once with a second driver, pruned once and stopped, all from the browser, then replayed from its records to the same graph the page drew | **measured**, headless Chromium on loopback (`tests/test_predator_console_missions.py`) |
| With any real model driver | **built-not-run**: Lane 165 adds drivers |
| On a real operator machine with a person steering | **built-not-run** |
| Hosted CI | Did not run |

AI assistance: Claude (Anthropic) wrote this note with Brandon Barrante as owner.
