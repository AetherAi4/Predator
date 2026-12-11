# R4D mission coverage v1

Status: **draft**, Lane 168. Every claim carries one label: **measured**, **built-not-run** or **design**.

An R4D mission analyses one repository at one pinned commit, on a local clone. It never touches the upstream
project. This note says how a mission's records are kept, how the coverage of a repository at a commit is built
from them, and how a third party re-checks it. It covers formats and behaviour only. The code lives in
AETHER-PREDATOR-M (`predator/gen4_defense/mission_coverage`).

A chain from the catalog is a research hypothesis. Nothing here is "verified" without a native check and its
record.

## Byte rules

Canonical JSON as for range results: members sorted, no insignificant whitespace, ASCII only, integers only.
Digests are `sha256:` and lowercase hex of the canonical bytes. No record is signed directly. Its digest goes
into a `predator.chain-link/v1` statement signed with Ed25519, so `predator-verify chain` checks every signature
and the chain order offline. predator-verify does not know these schemas.

## A mission's chain

One chain per mission, `chain_id` = `predator-mission/<mission_id>`, stored as `NNNN.json` (the record) beside
`NNNN.link.json` (its link), `NNNN` = the link's `seq`.

| Subject | Record |
| --- | --- |
| `mission` (seq 0) | `predator.mission/v1`, signed by the operator |
| `driver/<driver_id>` | `predator.driver/v1` (a `secret_ref` is a reference, never a secret) |
| `steer/<n>` | `predator.mission-steer/v1`, signed by the operator |
| `result/<chain_id>` | `predator.mission-chain-result/v1` |
| `native-check/<chain_id>` | `predator.mission-native-check/v1` |

### `predator.mission-chain-result/v1`

| Member | Value |
| --- | --- |
| `mission_id`, `chain_id` | the mission and the catalog chain |
| `driver_id` | a driver the mission's roles name |
| `node_id` | the exploration graph node |
| `outcome` | `tried_nothing`, `hypothesis`, `not_applicable`, or `verified` (a claim, see below) |
| `reason` | for `not_applicable`, why, at most 300 characters; otherwise null |
| `hypothesis_digest` | digest of the hypothesis the engine keeps; null if none |
| `at` | UTC, `YYYY-MM-DDTHH:MM:SSZ` |

### `predator.mission-native-check/v1`

| Member | Value |
| --- | --- |
| `mission_id`, `chain_id` | as above |
| `result_digest` | the digest of the result record it checks |
| `command_digest` | digest of the exact native command |
| `status` | `PASS`, `FAIL` or `NOT_RUN` |
| `at` | UTC |

## `predator.mission-coverage/v1` (unsigned)

Built, never trusted: anyone with the records rebuilds it and compares the digest. Per chain: `chain_id`,
`outcome` (`not_tried`, `tried_nothing`, `hypothesis`, `verified`, `not_applicable`), `reason`, `record_check`
(`verified` or `unverified`), `unverified` (which link and why), `driver_id` and `mission_id` of the deciding
record, `records` (record digests), `notes`. Plus `counts` and `drivers`. For one mission it carries
`mission_id`; for a repository at a commit, `repo`, `commit` and `missions`.

Rules:

- A selected chain with no result is `not_tried`.
- `verified` needs a `PASS` native check naming the result's digest. A result that claims `verified` without one
  is `hypothesis`.
- `not_applicable` needs a reason in the record; without one it is `tried_nothing`.
- A record whose link fails, or that breaks these rules, decides nothing. Every chain it names is `unverified` and
  is not counted as covered.
- Across results for one chain, the strongest verified outcome stands:
  verified > hypothesis > not_applicable > tried_nothing > not_tried.

## Re-checking a coverage summary

1. For each mission: `node packages/predator-verify.mjs chain --trusted trusted-keys.json MISSIONS/<id>/*.link.json`.
   It ends `Chain PASS | "predator-mission/<id>" | <n> links | head <digest>`.
2. In AETHER-PREDATOR-M: `python -m predator.gen4_defense.mission_coverage build --missions MISSIONS --trust
   trusted-keys.json --repo <owner/name> --commit <sha>` prints `coverage <digest>`, which must equal the summary's.

Step 1 checks the links only and does not open the record files, so a record edited after signing passes it.
Step 2 catches that. **measured** on fixture records (one result edited after signing: step 1 PASS, step 2 shows
the chain unverified).

## Labels

| Claim | Label |
| --- | --- |
| The rules above, on 426 chains of fixture-signed records, including a resumed mission and a tampered record | **measured** (AETHER-PREDATOR-M tests, Claude cloud workspace; hosted CI unavailable) |
| predator-verify `chain` passes every fixture mission chain | **measured** (Node 22, same workspace) |
| Coverage of a real mission | **built-not-run**: no mission producer has landed |
