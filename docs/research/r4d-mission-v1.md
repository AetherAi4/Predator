# R4D missions v1

Status: **draft**, Lane 164. Each claim carries one label: **measured**, **built-not-run** or **design**.

An R4D mission is one signed record. It says what will run, against which commit or owned guest, with which models,
under which caps, and where it stops. The operator signs it with their own key through the local signer on their
machine. The engine admits the mission or refuses it with one plain reason. Nothing else starts R4D work.

This note adds two signed formats and two unsigned ones. Lane 182 adds one optional member to each signed format
(below); both are additive, so every record written before them is unchanged and verifies as before. None of them
changes a byte of the
[BLU4 contract v1](blu4-contract-v1.md). The signed records use the contract's byte rules. The signer is an operator
enrolled in the same `blu4.trust/v1` file that already enrols operators for
[console approvals and task starts](console-approvals-v1.md). This note covers formats and behaviour only. Thresholds
and deployment choices stay private.

## Lines that do not move

- A repo mission is analysis of a local clone at a pinned commit. It does not touch the upstream project.
- Chains run against a live host only on Aether-owned guests, and only from the preregistered range set.
- A chain is a research hypothesis. Nothing is `verified` without a native check and that check's receipt.
- Opening an upstream issue or PR is never part of a mission.
- Model keys and tokens never appear in a record. A driver names where its key lives, never the key.

## `predator.driver/v1` (unsigned)

One exact model behind one kind of endpoint.

| Member | Value |
| --- | --- |
| `schema` | `predator.driver/v1` |
| `driver_id` | 1 to 64 letters, digits, `-` or `_`, starting with a letter or digit |
| `kind` | `api`, `local` or `offline` |
| `model_id` | one exact `provider/model` id: provider 1 to 64 of `a-z 0-9 _ . -`, model 1 to 135 of `A-Z a-z 0-9 _ . -`. Not a router (`openrouter/...`) and not an alias (`auto`, `default`, `best`, `fast`, `cheap`, `flash`, `sol`, `master`, `captain`, `router`, `latest`). A driver catalog publishes a local model as `local/<name>` and an offline one as `offline/<name>` (Lane 180); the record does not require that prefix |
| `endpoint_class` | a short name such as `loopback` or `anthropic-api`, same characters as `driver_id` |
| `sends_data_off_machine` | `true` or `false`. An `api` driver is `true`. An `offline` driver is `false` |
| `secret_ref` | `null`, or `env:NAME`, `keychain:NAME` or `file:PATH`. Never set on an `offline` driver. A value that looks like a key itself (a known token prefix, or 40 or more key characters in a row) is refused |

Its digest is SHA-256 over its canonical JSON.

## `predator.mission/v1` (signed by an operator)

Envelope `{"signatures": {"Ed25519": ...}, "statement": ...}`, canonical, at most 32768 bytes. The signed message is
the ASCII schema, a NUL byte, and the canonical JSON of the statement. A mission has no parent and no generation.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | the operator's id and key fingerprint in the trust file |
| `mission_id` | same characters as `driver_id` |
| `where` | `{kind: "repo", repo, commit, paths}`: `repo` is `owner/name`, `commit` is a full 40-character lowercase sha (not a branch, tag or short sha), and `paths` is a sorted list of distinct relative paths, at most 64, with no `..` segment. An empty list means the whole tree. Or `{kind: "target", target}`, where `target` is an owned guest id |
| `what` | `{mode, chain_ids, goal}`. `mode` is `full`, `category`, `picked` or `suggested`. `chain_ids` is sorted and distinct, at most 512. It is empty only for `full`. In `category` mode it holds category names. `goal` is `null` or one line of at most 200 characters |
| `who` | `{roles}`, with a driver list for each of the seven roles `SCOUT`, `TRACE`, `FIXER`, `SKEPTIC`, `CLASSICAL_AUDITOR`, `QUANTUM_PLANNER` and `AQRC`. Each list is the first driver, then up to four distinct fallbacks, in order |
| `limits` | `usd_per_role`, `usd_total` and `wrap_up_reserve_usd` as exact USD text such as `0.50`. The first two are more than zero. `usd_total` is at least seven times `usd_per_role` (one step, every role once) plus the reserve. `fanout_width` and `max_depth` are 1 to 32. `speed` is `step`, `to_finding` or `to_budget`. Optional (Lane 182): `hold_lapse_seconds`, how long each of the mission's gate holds waits for an answer, a whole number from 10 to 604800 (7 days). Left out when unused, never `null`; then every asker keeps its own default |
| `data_leaves_machine` | `true` or `false` |
| `scope_receipt_digest` | the `engagement.scope/v1` receipt that covers the mission |
| `brief` | the one sentence the operator read before signing. It must equal the sentence built from the mission's own members (below) |
| `nonce`, `at_ms` | 32 lowercase hex digits; when it was signed |

The goal and the brief are contract strings: printable ASCII with no double quote and no backslash. A goal that
breaks that rule is refused at signing. It is never rewritten.

### The brief

The brief is a pure function of the mission. The same mission always gives the same sentence. The signer and every
verifier build it the same way:

`Mission <id> <place>, with <chains>[ toward the goal: <goal>]; <drivers>; capped at $<usd_per_role> per role and
$<usd_total> in all with $<reserve> kept to wrap up, fan-out <n>, depth <n>; <stop>; <leaves>.`

- place: `analyzes a local clone of <repo> at commit <full sha>, ` followed by `the whole tree` or `paths <list>`;
  or `runs against owned guest <id>`.
- chains: `every chain in the library`, or for a target `every preregistered range chain that is not held out`;
  `every chain in category X` or `categories X, Y`; `<n> picked chains (<ids>)` or `<n> suggested chains (...)`.
  A list shows at most six items, then `and <n> more`.
- drivers: `driver <d> for all seven roles` when every role has the same list, otherwise
  `drivers <list> for <ROLE and ROLE>, ...`, grouped in role order. A list reads `a falling back to b then c`.
- stop: `it stops after every step for you to steer`,
  `it runs until its first hypothesis, or until only the wrap-up reserve is left`, or
  `it runs until only the wrap-up reserve is left`.
- leaves: `no code leaves this machine` or `code may leave this machine for its off-machine drivers`. For a target
  mission it says `run data` instead of `code`.

The brief names chain ids only, never step text. It does not mention `hold_lapse_seconds`, so a mission's sentence is
the same with or without it; the approval card shows the hold length beside the brief.

## `predator.mission-steer/v1` (signed by an operator)

Same envelope and byte rules. One step of control over a running mission's exploration graph.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | as above |
| `mission_id`, `mission_digest` | the mission steered, and the digest of its signed record |
| `node_id` | the node acted on, same characters as `mission_id` |
| `action` | `advance`, `branch`, `hold`, `prune` or `stop` |
| `with` | `{chain_id, driver_id}`, each `null` when unused. A `branch` names the chain it opens, and no other action does. Only `advance` or `branch` may name a driver |
| `speed` | `null`, or a new `step`, `to_finding` or `to_budget` |
| `limits` | optional (Lane 182), left out when unused, never `null`: one to three of `usd_total` and `usd_per_role` (exact USD text, more than zero) and `fanout_width` (1 to 32), for the rest of the run. The run refuses any above what the mission signed |
| `nonce`, `at_ms` | as above |

## `predator.mission-coverage/v1` (unsigned)

What a mission has done for each of its chains.

| Member | Value |
| --- | --- |
| `schema` | `predator.mission-coverage/v1` |
| `mission_id`, `mission_digest` | the mission |
| `chains` | one row per chain, sorted by `chain_id`: `{chain_id, state, reason, records}` |

`state` is `not_tried`, `tried_nothing`, `hypothesis`, `verified` or `not_applicable`. Only `not_applicable` carries a
`reason`. `records` is a sorted list of distinct digests. A `not_tried` row has none. A `verified` row needs at least
one, the receipt of the native check that verified it.

## What admission checks

These are the engine's rules (AETHER-PREDATOR-M `missions.admit`). The verifiers do not apply them, because they need
the scope receipt, the driver set and the chain library. Admission refuses with one reason, in this order:

1. the envelope, byte rules and operator signature;
2. the members above, including a full commit sha;
3. the brief is the sentence the mission makes;
4. the scope receipt. It must verify under the pinned scope key and be the receipt the mission names. At that moment
   it must admit the work. For a repo mission that means the repo, the commit as a ref, each path, and `analyze`. For
   a target mission it means the owned guest's address and `execute_bounded`. The time must be inside a window, and
   nothing may be excluded. A whole-tree mission on a repo whose scope excludes paths there is refused;
5. every driver named exists in the driver set;
6. no driver sends data off the machine unless the mission says `data_leaves_machine: true`;
7. the caps;
8. the chains exist for the mode. A target mission uses only preregistered chains that are not held out.

## What `predator-verify blu4` checks

Missions and steers are BLU4 objects to `predator-verify blu4`, in the Python shell, the Node shell and the browser
page. For each one it checks the envelope and byte rules, the members above (including the caps and the brief), a
signer enrolled with the role `operator`, the key fingerprint, and the Ed25519 signature. A receiver, sensor or
owner key is refused.

Drivers and coverage records given in the same run are read like approval cards. A driver's members are checked and
it gets a `DRIVER` line. A coverage record's rows are checked and it gets a `COVERAGE` line with counts by state.
Then:

- if a driver given earlier in the run sends data off the machine, and a mission names it while saying
  `data_leaves_machine: false`, the mission is refused. A mission whose drivers are not all in the run still
  verifies, and its line names the ones not given;
- a steer whose mission is in the run must carry that mission's id. A `branch` in a `picked` or `suggested` mission
  may open only one of its chains. A named driver must be one the mission names. A steer's `limits` may not raise
  any of the three above what the mission signed. A steer whose mission is not in the run still verifies, and its
  line says `mission not given`;
- coverage whose mission is in the run must carry its id, and in `picked` or `suggested` mode it must have exactly
  the mission's chains;
- in one run, no record appears twice and no nonce is used twice. Missions, steers, approvals and starts share the
  nonce check.

The browser page reads drivers first, then each record after the mission it names.

It does not decide whether a scope admitted the mission, whether a driver set is the one the engine holds, or whether
a chain exists in the library. Those are admission's rules.

## Vectors

`tools/mission-vectors` is written by AETHER-PREDATOR-M `scripts/mission_vectors.py` using the Lane 164 code. It uses
fixture keys from fixed seeds and fixed times, commits and nonces, so a rerun writes the same bytes. There are nine
valid runs and eighteen refused ones. Valid: the six from Lane 164, plus a mission with a 300-second hold, a steer
whose limits stay within its mission, and a steer with limits whose mission is not in the run. Refused:

- a mission changed after signing;
- a short commit;
- a brief that is not the mission's sentence;
- a total that does not cover one step and the reserve;
- an off-machine driver in a mission that says nothing leaves;
- an unenrolled key, and a receiver key;
- the same mission twice, and a reused nonce;
- a steer onto a chain outside its mission, and a steer naming a driver outside its mission;
- coverage that says `verified` with no record;
- a driver with a key in its `secret_ref`, and a driver that names a router;
- (Lane 182) a hold of 5 seconds, a `null` hold, a steer raising `usd_total` above its mission, and a steer with
  empty `limits`.

`node tools/mission-vectors/crosscheck.mjs --check` runs every case through the three verifiers. It fails on any
difference in output or exit code, or on a stale `manifest.json`.

## Status

| Piece | Label |
| --- | --- |
| The three verifiers on the 27 pinned cases | **measured**: identical output and exit codes, Python 3.13 and Node 22, in a Claude cloud workspace (Lane 182: rerun on all 27 with Python 3.13.18, Node 24.24.0) |
| Lane 182's two members in the engine: a mission signed with a 300-second hold admitted and its holds waiting 300 seconds; steer limits refused above the mission | **measured** in AETHER-PREDATOR-M `tests/test_mission_join.py`, same kind of workspace |
| Records, brief, admission, translation to the engine's team profile, the local signer's mission route, the scope draft | **measured** in AETHER-PREDATOR-M tests in the same workspace, including a mission signed from a page in Chromium |
| One mission end to end with a scripted model on a small local repo | **measured**, in the same workspace, on loopback |
| A real model driving a mission, a real operator machine, a target mission on a guest | **built-not-run** |
| The New mission screen, steering from the graph, coverage in the console | **design** (Lanes 165-170) |
| Hosted CI | Did not run |

AI assistance: Claude (Anthropic) wrote this note with Brandon Barrante as owner.
