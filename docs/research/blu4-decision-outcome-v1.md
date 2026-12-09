# BLU4 decision outcomes (Lane 103)

Status: **draft**. One additive record set: no contract v1 object, vector or byte changes.

A decision outcome says what happened after one BLU4 decision: what was decided, what the operator answered, what
the effect cost benign users, whether firing stopped and how the effect ended. It is built only from signed records
that already exist: replays of recordings, incident bundles, the receiver's would-hold decision records and signed
operator answers. It acts on nothing and scores nothing. Later lanes read it to learn from past decisions.

Each claim below has one label: **measured** (seen in a recorded run), **built-not-run** (the code exists and its
tests pass, but it has not run in the setting named), or **design** (specified only).

## The store — `blu4.decision-outcomes/v1`

One file of JSON lines, each line canonical JSON (sorted members, no whitespace, ASCII only, integers only):

| Line | Schema | Members |
| --- | --- | --- |
| first | `blu4.decision-outcomes/v1` | `sources` (each `kind`, `digest`, `verified`, `reason`, `decisions`, sorted by kind then digest), `answers` (`digest` over the sorted answer file digests, `verified`, `unverified`), `duplicate_decisions` |
| one per decision | `blu4.decision-outcome/v1` | below; sorted by `decided_at_ms` (unverified first), then `decision` |
| last | `blu4.decision-outcomes-end/v1` | `count`, `lines` (SHA-256 of every byte before this line) |

The store is not signed. It is a pure function of its sources, so a reader checks it by rebuilding it from the same
sources and comparing bytes. **measured** in one container: two builds from the same sources gave the same bytes.

Source kinds: `recording` (a `blu4.replay-recording/v1`, replayed with the network shut), `incident-bundle`
(`blu4.incident-bundle/v1` or `/v2`, every item checked as `predator-verify blu4-incident` checks it),
`would-hold-store` (receiver-signed `predator.defense.blu4-would-hold-decision.v1` records, each checked against the
receiver key in the trust record). Signed answers (`blu4.answer/v1`) are read as late evidence only.

## One outcome — `blu4.decision-outcome/v1`

| Member | Meaning |
| --- | --- |
| `decision` | digest of the decision record: the envelope digest for a contract hold or would-hold, the seal item digest for a response step, the record digest for a store decision |
| `decision_kind` | the decision record's schema |
| `source` | `kind` and `digest` of the source it came from |
| `verified` | false when the decision record failed its check |
| `host_id`, `decided_at_ms` | from the decision record; `null` when it is unverified |
| `at_decision` | `rule`, `rule_version`, `mode`: known when the decision was made |
| `after` | `answer`, `benign_cost`, `firing`, `ended`: known only afterwards |

Every field is `{"state", "value", "at_ms", "from"}`. `from` lists the digests of the records the value came from.
`at_ms` is the time of the newest of those records, so late evidence carries its own time. Nothing outside a
decision record can change `at_decision`.

States: `known`; `unknown` (no source record for it; never estimated); `unverified` (a record for it failed its
check); and for `answer` only, `no answer yet`. When the decision record itself fails, every field is `unverified`
and the outcome is kept, never dropped.

| Field | Known value |
| --- | --- |
| `rule` | the rule id |
| `rule_version` | the rule digest; only store decisions name one today |
| `mode` | `would-hold` or `hold` |
| `answer` | `agree`, `disagree` or `split`, by the standing-answer rule of [why view and operator answers](blu4-why-v1.md). An answer dated before its decision, or one that fails its check, makes the field `unverified` |
| `benign_cost` | one entry per effect: `effect_id`, `step`, `requests_failed`, `added_latency_ms` with `known_clients` and `new_clients`. A would-hold has no effect: `[]`, `known`. With no signed cost record the numbers are `null` and the state is `unknown`. With a verified final [effect cost](blu4-effect-cost-v1.md) record the entry also names `cost_record`, `requests_failed` and `added_latency_ms` give per-class numbers, and the state is `known` when all of them are numbers |
| `firing` | `stopped`, `cycles_later`, `plane`: the plane is that of the decision's trigger observation; a cycle is one later observation from that plane for the same host and rule; firing stopped at the first one in state `quiet` |
| `ended` | one entry per effect: `effect_id`, `how`, `at_ms`. `how` is `expiry`, `undo`, `breaker` (ended after a signed budget breach that lists the effect as in force), `recovery` (the receiver's own recovery), `adapter-refused`, `stop-switch` (ran out while the receiver's signed `blu4.ladder-stop/v1` was in force and not yet lifted; see [stop records](blu4-stop-records-v1.md)), or `no-effect` for a would-hold |

A decision's outcome is **complete** when every field is `known`.

## What is not covered yet

- **Benign cost** for safe-mode effects started by a contract hold: no cost record is written for them yet. Response
  steps (slow, tarpit, swarm, jump) have one from Lane 112: [effect cost](blu4-effect-cost-v1.md).
- **Rule version** for recordings and incident bundles: their decision records name the rule, not its digest.
- ~~**Stop switch** endings~~: covered by [signed stop records v1](blu4-stop-records-v1.md) (Lane 113). A bundle
  written before Lane 113 has no stop record, so its endings still read `expiry`.
- **Response-step chain.** A changed response step makes every later step in the same bundle fail the chain check,
  so their outcomes read `unverified` too.

AI assistance: Claude (Anthropic) wrote this note with Brandon Barrante as owner.
