# R4D mission outcome v1: what a mission produced and what it cost

Lane 200. Status: **BUILT**, with vectors from real runs (below). Additive: a new record beside a mission's chain.
No existing record, link or line changes, and a mission chain verifies byte for byte as before. It builds on the
[mission records](r4d-mission-records-v1.md) (Lane 181), [registered check v1](r4d-registered-check-v1.md)
(Lane 186) and [repair v1](r4d-repair-v1.md) (Lane 187).

A mission leaves a chain of signed records. Reading them to answer two plain questions, what did it find and what
did it cost, took a reader through every link. `predator.mission-outcome/v1` is that answer in one record, built
only from the mission's own signed records, so it can be checked against them.

## The file

`outcome.json` in the mission folder: the envelope a chain link uses, `{"alg": "ed25519", "signature": <hex>,
"statement": {...}}`, an Ed25519 signature over the canonical JSON of the statement (sorted keys, no spaces, ASCII),
one newline after. It is signed by the **mission-runner key**, the key that signs the mission's chain. It is **not** a
link: the chain must still end in its `predator.mission-end/v1`, or the mission was cut short.

The run writes it once, when the mission ends with a final mission end. A command rebuilds it for any mission that is
no longer running (wrapped up or cut short too), and refuses, naming the record, when any source does not verify.
Same records, same bytes: there is no clock in it, Ed25519 signing is deterministic, every list is sorted.

## What it holds

Counts, digests, identifiers, enumerated words and timings. Never a prompt, a completion, a path, a reason a driver
wrote, a patch, an address or a key. A chain's id appears only in its own mission's outcome.

| Member | What it says | Comes from |
| :--- | :--- | :--- |
| `mission_id`, `mission_digest` | the mission | link 0 |
| `ended` | `finished` (final end), `wrapped_up` (end at the reserve, may resume) or `cut_short` (no mission end); the end's reason and record digest, both null when cut short | the last link |
| `chains` | `offered`, `answered`, `closed_negative`, `hit`, `open`, `not_tried`, and one row per chain with its state and the records behind it | the mission record, chain results, native checks |
| `native_checks` | each check's chain, record digest and exit code; `ran`, `passed` | native-check records |
| `registered` | the target, its check's verdict before (at the pinned commit) and after (the last repair attempt whose patch applied), each with its record; null when the mission has none | registered-check and repair records |
| `repairs` | each attempt's chain, record, outcome and reason; `tried`, `repaired` | repair records |
| `holds` | gate holds asked for this mission and who decided each: `operator`, `standing rule`, `lapse`, or `undecided` (no answer, and not lapsed when the mission ended) | the approvals inbox (below) |
| `cost` | `spent_usd` (as the mission end signed), and per driver and exact model: calls, settled USD, calls with no settled cost, and the digest of the driver-step records behind the row | the journal and driver-step records (below) |
| `wall` | when the run opened, when it ended, and the milliseconds between | the journal's first line, the mission end |
| `sources` | the chain's length and head, the journal's lines and head and whether a mission end binds it, each driver run's record count and head, the inbox's counts | |

A chain's state is the one [mission coverage](r4d-mission-coverage-v1.md) decides for a cell, from these records
alone: `verified` only when its hypothesis cites a native check on the same chain that exited 0; across several
results the strongest stands. `hit` counts verified chains; `closed_negative` counts `tried_nothing` and
`not_applicable`; `open` counts hypotheses with no passing check. `answered` is their sum.

### Unknown is null, never zero

* `offered` and `not_tried` are null when the mission chose its chains at admission (`full`, `category`) and no
  signed record binds the journal that lists them.
* Without a mission end nothing binds the journal, so `spent_usd`, `settled_usd`, every row's `settled_usd` and
  the wall time are null, and `cost.unknown` says why. Calls still count from driver-step records.
* With no approvals inbox in the mission folder, every hold count is null and `holds.read` is false. An inbox with
  no cards is `asked: 0`.

A reader shows null as "not read" and never as `0` or `$0.00`. A mission with no verified result shows its cost
and "no verified result"; nothing divides by zero, and there is no score or ranking of anyone in it.

## Sources other than the chain

These are counted only after they check out; any that does not refuses the whole outcome and names the file.

* **Journal** (`journal.jsonl`, `predator.mission-run/v1`): hash-chained lines. Counted only when its head is the
  `journal_head` a verified mission end signed, and refused when it stops short of that head or goes on past it.
  Each `step` line's role entries give the driver that answered and the cost it settled.
* **Driver-step records** (`driver-runs/<NNN>/steps.jsonl`, `predator.driver-step/v1`): each run's chain under the
  run key its `run.json` names, every record naming this mission. Joined to the journal by node and role; a record
  and a journal entry that disagree on who answered refuse the outcome. They give the exact model of each call.
* **Approvals inbox** (`approvals/`): `gate-hold` cards; `predator.operator-approval/v1` answers that verify under
  an operator in the mission's `blu4.trust/v1`; withdrawals; and `predator.standing-approval-use/v2` records
  (`approvals/standing/uses/`) that verify under an enrolled mission runner and name this mission. An answer counts
  when it binds the card's digest and was signed before the card lapsed. A card is the inbox's own unsigned record
  (as Lane 134 has it), so a lapse rests on a card and the absence of a verified answer.

## What `predator-verify outcome` checks

```
predator-verify outcome <outcome.json> [NNNN.link.json ...] (--trusted-key PEM | --trusted JSON)
```

In this order: the file's size, strict JSON, the envelope, every rule above for the statement's members (types,
null-not-zero, counts that add up, sorted rows), the signature under a trusted key. A PASS prints the file's line,
then `Outcome PASS | <mission> | <ended> | <hit> hit, <open> open, <closed> closed negative of <offered> offered |
<passed> of <ran> native checks passed | <repaired> of <tried> repairs repaired | holds <asked> | spent $<usd>`.

Given the mission's chain links (oldest first, each `NNNN.json` beside), it then runs `chain` on them (every line but
its trust line and verdict is printed) and checks every figure the outcome takes from the chain against the
chain's own records: the mission, the chain's length and head, how it ended, every chain row and its records, the
native checks, the registered check before and after, the repairs, and the spent amount. A PASS adds `Agrees PASS`.
Figures from the journal, driver-step records and inbox are bound by digest only; this command does not open them.
The Python shell, the Node shell and the browser page print the same lines.

## Vectors

`tools/mission-outcome-vectors/`, written from AETHER-PREDATOR-M `fixtures/mission_outcome/` by
`scripts/mission_outcome_vectors.py --predator`. Every case is a real run with public test seeds:

| Case | What it is | Expected |
| :--- | :--- | :--- |
| `hit-repair` | a verified hit, a repair from red to green, three holds (operator, standing rule, lapse) | PASS |
| `all-negative` | every chain closed negative; an empty inbox | PASS, `0 hit`, `holds 0` |
| `cut-short` | two steps, no mission end; rebuilt by the command | PASS, `cut_short`, `spent not read` |
| `two-drivers` | a fallback answers after the first driver dies; one role has no one left | PASS |
| `tampered` | a chain result edited after the runner signed it | FAIL at that link |
| `edited-after-signing` | the outcome's cost edited after signing | FAIL, signature |
| `resigned-claims-hit` | re-signed by the runner key with a hit its chain does not hold | FAIL, `Agrees FAIL` |

`node tools/mission-outcome-vectors/crosscheck.mjs` runs all three shells on every case and fails on any
difference. Constants are named `MISSION_OUTCOME*` in every shell, apart from `REPAIR*` (Lane 187) and
`ATL4S_REPAIR*` (the ATL4S package).
