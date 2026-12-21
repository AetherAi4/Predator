# R4D mission waves v1: every live chain one depth, side by side, one report per wave

Lane "waves". Status: **BUILT**, with vectors from real runs (below). Additive: a mission that does not sign
`limits.chains_at_once` is the same record, makes the same brief, runs the same way and has the same chain as
before, and every shell prints the same lines for it.

The runner on main took one chain one depth per step, one after another, and paused after every step when asked
to. For a mission over the whole catalog that is hundreds of pauses for the first depth alone, and no way to see
the depth as one thing. A wave is that depth: every live chain taken one step deeper, side by side, with one pause
and one report at the end.

## The mission: `limits.chains_at_once`

One optional member in `predator.mission/v1` `limits`, beside Lane 182's `hold_lapse_seconds`:

| Member | Meaning |
| :--- | :--- |
| `chains_at_once` | A whole number from 1 to 32. Present, the mission runs in waves, at most this many chains at a time. Absent (never `null`), the mission runs one step at a time as before |

No steer carries it, so no steer can raise it. The role width (`fanout_width`) and the working total
(`usd_total`, `usd_per_role`) stay steerable as before, and only between waves.

The brief names it. For a wave mission the clause that says when the run stops is, in place of the speed's clause:

```
it takes every live chain one depth per wave, up to <chains_at_once> chains at once, and stops at the end of each wave for you to steer
```

`predator-verify blu4` rebuilds the brief from the members and refuses a mission whose brief differs, as it does for
every mission. Its mission line adds ` | waves, <n> chains at once`.

## How a wave runs

- A chain is **live** when it has not been tried, or its deepest step is open and above the mission's `max_depth`.
- `advance` on the root releases the next wave. Nothing else starts a step: a wave mission never branches.
- The chains run side by side, at most `chains_at_once` at a time. Each chain's step asks its roles in order (the
  first `fanout_width` of them) and is its own step in the journal, with its own spend.
- A chain starts only while what is spent, plus the full cap of every chain still in flight, plus its own full cap
  (`fanout_width` times `usd_per_role`), leaves the wrap-up reserve. So the working total is never passed with every
  chain in flight. A driver that settles over its cap is recorded at what it said, and the run then stops over
  budget.
- A role whose driver fails is held, and the chain with it. The other chains go on and the wave still ends.
- Steers are read only between waves.

At the end of the wave the run writes one report, links it into the mission's chain, and pauses once. When the
run went over its total it stops instead, and when the money left cannot start another chain it wraps up at the
reserve (resumable with a raised total), each as before. In the report:

- a chain whose step ended `tried_nothing` or `not_applicable` is **closed**, and is in no later wave;
- a chain a driver failed on is **held**, until an operator puts it back (`advance` on that step);
- every other chain stays live.

## The record: `predator.wave-report/v1`

Canonical JSON, never signed directly. It is linked into the mission's chain as `wave-report/<wave>` (the wave
number in decimal, no leading zero), signed by the mission-runner key like every run record, and written beside
the journal as `waves/<wave as four digits>.json`.

| Member | Meaning |
| :--- | :--- |
| `schema` | `predator.wave-report/v1` |
| `mission_id`, `mission_digest` | The mission of link 0 |
| `wave` | 1 for the first wave (C1), then 2, 3 and on |
| `ended` | `complete` (every chain the wave planned ran), `budget` (the money left could not start every chain), `over_budget` (a step settled over its cap) |
| `journal_head` | Digest of the journal line the report was written after. The mission end binds the journal's last head |
| `limits` | The wave's `fanout_width`, `usd_per_role`, `usd_total` (exact USD text) and `chains_at_once` |
| `chains` | One row per chain the wave planned, sorted by `chain_id` |
| `families` | Per family counts, sorted by family |
| `cost` | `calls`, `answered`, `spent_usd`, `usd_per_call` |
| `started_at_ms`, `at_ms` | When the wave started and when the report was written; their difference is the wave's wall time |

A row: `{"chain_id", "family", "node_id", "depth", "outcome", "reason", "closed", "calls", "used_usd"}`.

- `outcome` is `hypothesis` (a role saw a way the chain applies), `tried_nothing`, `not_applicable`, `held` (a
  role's driver failed; this wins over the others) or `not_reached` (the wave ended before the chain started).
- `reason` is the plain line a role gave for `not_applicable`, and `null` for every other outcome.
- `closed` is true exactly when the outcome is `tried_nothing` or `not_applicable`.
- A chain the wave reached names its step's `node_id` and has `calls` above 0. A chain it did not reach has
  `node_id` `null`, `calls` 0 and `used_usd` `0.00`.
- `family` is the chain's category in the chain library (or the admission's), `unknown` when it has none.

A family entry: `{"family", "chains", "closed", "hypothesis", "tried_nothing", "not_applicable", "held",
"not_reached"}`, each the count of rows for that family.

`cost.calls` is the sum of the rows' `calls`, `cost.spent_usd` the sum of their `used_usd`, `cost.answered` the
calls a driver answered (fewer than `calls` whenever a row is held), and `cost.usd_per_call` is `spent_usd` over
`answered`, rounded down to the millionth, or `null` when no call was answered.

USD text in this record is exact: at least two decimals, at most six, never rounded (`0.035`, `1.33`, `25.00`).

The engine builds the report from the run's journal alone, and its replay builds it again from the journal lines
before the report and refuses a journal whose report differs.

## The journal: two more events

`predator.mission-run/v1` gains two event kinds, each additive:

- `wave`: `{"wave", "plan", "limits"}`. The plan is one `{"chain_id", "family", "from", "node_id", "depth"}` per
  live chain, sorted by chain id, the step ids given out in that order. A run reopened in the middle of a wave
  runs only the chains of its plan that have no step yet.
- `wave_end`: `{"wave", "report_digest", "report"}`. Its fold sets each closed chain's step to `closed` and each held
  chain's step to `held`.

## What `predator-verify chain` checks

For a link whose subject starts with `wave-report/`, after the record matches the digest its link signed:

1. the members are exactly the ones above, and the mission is link 0's;
2. `wave` is the number in the subject, and the wave reports in the chain come in order from 1;
3. every row keeps the rules above, and the rows are sorted with no repeats;
4. `families` and `cost` are exactly what the rows add up to, `usd_per_call` included;
5. a record with this schema under any other subject fails.

A passing report prints one line:

```
Wave report PASS | wave 1 | 40 chains: 6 hypothesis, 32 closed, 2 held, 0 not reached | $1.33, $0.035 per call | complete
```

So a report re-signed by the runner key with a claim its own rows do not support fails, as well as one changed
after signing. The shells do not have the journal, so they do not rebuild the rows themselves; the engine's replay
does.

## Vectors

`tools/wave-vectors/`, written by `scripts/wave_vectors.py` in AETHER-PREDATOR-M from real runs of the engine's own
runner (a scripted driver, no network, fixed keys and clock): the mission record, a forty-chain C1 wave with a
second wave and a stop, and copies changed one way each. `crosscheck.mjs` runs every case through the Python shell,
the Node shell and the web core and requires identical output.

Regenerate and check:

```
python scripts/wave_vectors.py --out ../predator/tools/wave-vectors      # in AETHER-PREDATOR-M
node tools/wave-vectors/crosscheck.mjs --check --python python3          # here
```
