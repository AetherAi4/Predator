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
| `mission` (seq 0) | `predator.mission/v1`, the operator's signed envelope |
| `driver/<driver_id>` | `predator.driver/v1` (a `secret_ref` is a reference, never a secret) |
| `steer/<n>` | `predator.mission-steer/v1`, signed by the operator |
| `native-check/<chain_id>` | `predator.native-check/v1` ([run records](r4d-mission-records-v1.md), Lane 181) |
| `chain-result/<chain_id>` | `predator.chain-result/v1` (run records) |
| `mission-end` | `predator.mission-end/v1` (run records), the last link |

The run records are defined in [R4D mission run records v1](r4d-mission-records-v1.md). Lane 181 withdrew the two
shapes this note first proposed (`predator.mission-chain-result/v1`, `predator.mission-native-check/v1`); nothing
had written them.

## `predator.mission-coverage/v1` (unsigned)

Built, never trusted: anyone with the records rebuilds it and compares the digest. Per chain: `chain_id`,
`outcome` (`not_tried`, `tried_nothing`, `hypothesis`, `verified`, `not_applicable`), `reason`, `record_check`
(`verified` or `unverified`), `unverified` (which link and why), `driver_id` (the first of the deciding result's
drivers) and `mission_id` of the deciding record, `records` (record digests), `notes`. Plus `counts` and
`drivers`. For one mission it carries `mission_id` and `ended`; for a repository at a commit, `repo`, `commit` and
`missions`, each with `ended`: `finished`, `wrapped_up` (at the reserve, may resume) or `cut_short`.

Rules:

- A selected chain with no result is `not_tried`.
- A result claims `tried_nothing`, `hypothesis` or `not_applicable`. `verified` needs the hypothesis to cite a
  native check in the same mission's chain, on the same chain, with `exit_code` 0. A passing check no result cites
  proves nothing.
- `not_applicable` carries a reason in the record, or the record breaks its shape and decides nothing.
- A mission whose chain does not end in a `predator.mission-end/v1` that verifies was cut short, and is never shown
  as finished.
- A record whose link fails, or that breaks these rules, decides nothing. Every chain it names is `unverified` and
  is not counted as covered.
- Across results for one chain, the strongest verified outcome stands:
  verified > hypothesis > not_applicable > tried_nothing > not_tried.

## Re-checking a coverage summary

1. For each mission: `node packages/predator-verify.mjs chain --trusted trusted-keys.json MISSIONS/<id>/*.link.json`.
   It ends `Chain PASS | "predator-mission/<id>" | <n> links | head <digest>`.
2. In AETHER-PREDATOR-M: `python -m predator.gen4_defense.mission_coverage build --missions MISSIONS --trust
   trusted-keys.json --repo <owner/name> --commit <sha>` prints `coverage <digest>`, which must equal the summary's.

Since Lane 181, step 1 also opens the record beside each link of a `predator-mission/` chain, so a record edited
after signing fails step 1 at that link; step 2 shows the chain unverified as before. **measured** on fixture
records and on a real run's records (one result edited after signing: step 1 FAIL at that link, step 2 unverified).

## Labels

| Claim | Label |
| --- | --- |
| The rules above, on 426 chains of fixture-signed records, including a resumed mission and a tampered record | **measured** (AETHER-PREDATOR-M tests, Claude cloud workspace; hosted CI unavailable) |
| predator-verify `chain` passes every fixture mission chain | **measured** (Node 22, same workspace) |
| Coverage of a real mission | **measured** on one run with a scripted driver (Lane 181, `tests/test_mission_join.py`); no run with a model driver yet |
