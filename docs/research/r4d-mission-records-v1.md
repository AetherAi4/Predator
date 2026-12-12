# R4D mission run records v1

Status: **draft**, Lane 181. Every claim carries one label: **measured**, **built-not-run** or **design**.

A mission run writes three records nobody wrote before: what it claims for each chain, each native check that ran
against the pinned clone, and how the mission ended. This note gives their bytes, where they sit, and what a
reader may conclude from them. It covers formats and behaviour only. The code that writes them is in
AETHER-PREDATOR-M (`predator/gen4_defense/missions/records.py` for the shapes, `chain.py` and `steer.py` for the
run); the coverage and pack rules that read them are in [mission coverage](r4d-mission-coverage-v1.md) and
[mission report pack](mission-pack-v1.md).

The change is additive. No existing record changes its bytes. Two shapes Lane 168 proposed and nothing ever wrote,
`predator.mission-chain-result/v1` and `predator.mission-native-check/v1`, are withdrawn in favour of these.

## Byte rules

Canonical JSON: members sorted, no insignificant whitespace, ASCII only, integers only (0 to 2^53 − 1). Text a
person reads is printable ASCII without a double quote or backslash. Digests are `sha256:` and lowercase hex of the
canonical bytes. None of the three is signed directly.

## Where they sit: the mission's chain

Each mission has one chain, `chain_id` = `predator-mission/<mission_id>`, of `predator.chain-link/v1` links signed
by the **mission-runner key** (Ed25519). The mission folder keeps each record as `NNNN.json` beside its link
`NNNN.link.json`, `NNNN` being the link's `seq`.

| Subject | Record |
| --- | --- |
| `mission` (seq 0) | the signed `predator.mission/v1` envelope, byte for byte as the operator signed it, so its digest is the mission digest |
| `native-check/<chain_id>` | `predator.native-check/v1`, written when the check has run, whatever its exit |
| `chain-result/<chain_id>` | `predator.chain-result/v1`, one per tried chain at each wrap-up |
| `mission-end` | `predator.mission-end/v1`, the last link |

A run with no runner key keeps no chain; then nothing it does can be verified.

## `predator.chain-result/v1`

What the run claims for one chain of one mission.

| Member | Value |
| --- | --- |
| `schema`, `mission_id`, `mission_digest`, `chain_id` | the record, its mission and its digest, the catalog chain |
| `outcome` | `tried_nothing`, `hypothesis` or `not_applicable`. Never `verified`: a result cannot claim it |
| `reason` | for `not_applicable`, why, at most 256 characters; otherwise null |
| `steps` | the step records behind it: sorted, distinct digests of the run's journal lines (`predator.mission-run/v1`) for the steps that ran this chain; at least one |
| `drivers` | sorted, distinct ids of the drivers that ran those steps; at least one |
| `native_checks` | sorted, distinct digests of the `predator.native-check/v1` records the run made for findings on this chain; only a `hypothesis` cites any |
| `at_ms` | when it was written |

The journal is hash-chained and its head is in the mission end, so the steps a result names are bound into the
chain through that record.

## `predator.native-check/v1`

A check that actually ran against the clone pinned at the mission's commit.

| Member | Value |
| --- | --- |
| `schema`, `mission_id`, `mission_digest`, `chain_id` | as above |
| `node_id`, `finding_id` | the step and the finding it checks |
| `repo`, `commit` | the mission's repository and full commit; the clone's HEAD was that commit and its tree clean, before and after |
| `command_digest` | digest of the canonical JSON argument list it ran (no shell) |
| `exit_code` | its exit status, 0 to 255 |
| `output_digest` | SHA-256 of the exact bytes it wrote, standard output then standard error |
| `files` | the files it names, each `{"path", "digest"}`, the digest of the file's bytes at the pinned commit; sorted by path, no `..` |
| `drive_receipt_digest` | the digest of the Drive native check receipt (`predator.drive.native-verifier-receipt.v1`) when one exists; otherwise null |
| `at_ms` | when it ran |

The check **passed** when `exit_code` is 0. A passing native check is the only thing that can make a chain
verified, and only when the chain's result cites it. A driver saying it has a receipt counts for nothing.

The runner runs a check only when the operator allowed its program (`argv[0]`, matched exactly; none by default),
with an empty environment but `PATH` and a time limit.

## `predator.mission-end/v1`

The last record of a mission's chain.

| Member | Value |
| --- | --- |
| `schema`, `mission_id`, `mission_digest` | as above |
| `ended` | `operator_stop`, `over_budget` or `wrap_up_reserve` |
| `final` | false only for `wrap_up_reserve`, which an operator may resume by raising the total; a resumed run writes new results and another mission end |
| `journal_head` | the digest of the run's last journal line |
| `spent_usd` | exact USD text, such as `0.17` |
| `counts` | `chains` and one count per coverage state (`not_tried`, `tried_nothing`, `hypothesis`, `verified`, `not_applicable`), which add up to `chains`; `steps`; `native_checks` and `native_checks_passed` |
| `at_ms` | when it was written |

A mission whose chain does not end in a mission end that verifies was **cut short**. Coverage says so and never
shows it as finished. Wrap-up always writes one.

## Checking a mission's chain

`predator-verify chain --trusted runner-keys.json MISSION/*.link.json` checks every link, and for a chain whose
`chain_id` starts with `predator-mission/` it also opens the record `NNNN.json` beside each `NNNN.link.json` and
checks it against the digest the link signed. A missing record or one edited after signing fails at that link:

```
Chain FAIL | link 5: record MISSION/0005.json does not match the digest its link signed (changed after signing)
```

On a pass it prints `Records PASS | <n> records beside their links match the digests the links signed` before the
`Chain PASS` line. It does not judge the records; a chain cut short still passes. The coverage rules do that.

Other chains are unchanged: their records are not opened.

## Vectors

`tools/mission-chain-vectors/` comes from one run, written by AETHER-PREDATOR-M `scripts/mission_chain_vectors.py`
with fixed seeds and a fixed clock: the run's chain, the same chain under a stranger's key, with a chain result
edited after signing, with a record missing, a mission cut short after one step, and the pack built from the run.
`node tools/mission-chain-vectors/crosscheck.mjs --check` runs them through the Python shell, the Node shell and
the browser core and fails on any difference.

## Labels

| Claim | Label |
| --- | --- |
| A run of a Lane 164-admitted mission with a scripted driver writes the three records; Lane 164 coverage, Lane 168 coverage and a Lane 174 pack are built from them | **measured** (AETHER-PREDATOR-M `tests/test_mission_join.py`, Claude cloud workspace; hosted CI unavailable) |
| Native checks ran (`git grep`) in a local clone pinned at the mission's commit; one passed, one failed | **measured**, same place; the clone is a small test repository, not an upstream project |
| A mission killed mid-run (SIGKILL) reads as cut short | **measured**, same place |
| `predator-verify chain` fails a chain result edited after signing, in Python, Node and the browser core | **measured** (vectors above) |
| A run with a hosted or local model driver | **built-not-run**: drivers here are scripted |
| A Drive native check receipt digest in a native check | **built-not-run**: the member is there; no run has produced one |
