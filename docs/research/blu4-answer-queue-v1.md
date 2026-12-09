# BLU4 answer queue, group answers and rule bindings (Lane 115)

Status: **draft**. Two additive records: no contract v1 object, vector or byte changes, and every existing vector
verifies as before.

Every learning lane waits on operator answers, and after Lanes 103, 112 and 113 no decision has a complete outcome.
Two things were left: nobody had answered a decision, and incident bundles named a decision's rule but not its
version. This note covers both.

1. **Group answer.** `blu4.group-answer/v1` is one signed agree or disagree that covers a group of decisions the
   answer queue showed together. It lists every decision it covers. Nothing is implied.
2. **Rule binding.** `blu4.rule-binding/v1` is a receiver-signed record in an incident bundle that names a
   decision's rule digest beside its rule.

Each claim below has one label: **measured** (seen in a recorded run), **built-not-run** (the code exists and its
tests pass, but it has not run in the setting named), or **design** (specified only).

## Groups

The queue (AETHER-PREDATOR-M `blu4-answers queue`) lists every verified hold and would-hold with no verified
answer, oldest first. Decisions are grouped where the rule, the rule version and the facts cited are identical.
The group is named by its digest:

```
group = "sha256:" + hex(SHA-256(canonical JSON of
          {"schema": "blu4.answer-group/v1", "rule_id": R, "rule_digest": V or null, "facts": F}))
```

`F` has one entry per observation the decision cites, `{"plane", "state", "facts_digest"}` taken from that
observation, sorted by plane, then state, then facts digest. Canonical JSON is contract v1's: sorted members, no
whitespace, ASCII only. Host, incident and time are not part of the group, so one group can span hosts.

Each group shows one plain-words line, built the way the why view builds its header, and the record digest of
every decision in it. The queue suggests no answer and picks no default.

## Group answer — `blu4.group-answer/v1`

Signed by an operator. Ed25519, the same byte rules as every other contract v1 object: canonical JSON, the ASCII
schema string, one NUL byte, the statement bytes, at most 32,768 bytes.

| Member | Type and bound |
| --- | --- |
| `schema` | `"blu4.group-answer/v1"` |
| `signer`, `signer_key_fingerprint` | the operator |
| `generation` | strictly above every decision it covers |
| `group` | the group digest above |
| `rule_id` | the rule every covered decision names |
| `rule_digest` | the rule version the group was shown with, or `null` when the queue did not know it |
| `decisions` | 1 to 256 envelope digests of holds or would-holds, ascending, no repeats |
| `answer` | `"agree"` or `"disagree"` |
| `at_ms` | time answered; not before any covered decision's `at_ms` |

There is no `parent`: the answer names its decisions in `decisions`. An answer is never a parent, and nothing acts on
one.

A reader checks, for every digest in `decisions`: it is an earlier hold or would-hold in the run, its `rule_id`
matches, the answer's generation is above it and its time is not before it, and the group recomputed from that
decision's cited observations, with the answer's `rule_digest`, equals `group`. If not, the answer is refused with
"group answer names a decision it was not shown". So an answer that slips in a decision from another group fails,
even though its signature holds.

The public shells cannot check `rule_digest` against the decision: contract v1 decisions do not carry one. The
receiver can, wherever it knows the version (a rule binding or its would-hold store); there an answer naming a
different version counts as unverified.

The standing-answer rule of the [why view](blu4-why-v1.md) applies unchanged. For each decision, each operator's
standing answer is the one with the highest generation, then the later `at_ms`, then the higher envelope digest,
across single and group answers alike. A decision that arrives later in the same group is not answered by an
earlier group answer, because it is not in `decisions`.

## Rule binding — `blu4.rule-binding/v1`

An item in a `blu4.incident-bundle/v2` (see [incident bundle v2](blu4-incident-bundle-v2.md)), signed by the
receiver that seals the bundle, the same way a response step is signed: Ed25519 over the canonical body, the 64-byte
signature as padded standard Base64.

| Member | Meaning |
| --- | --- |
| `kind` | `"blu4.rule-binding/v1"` |
| `receiver_id` | the seal's signer |
| `host` | the seal's host |
| `decision` | the item digest of a hold, would-hold, or response step (phase `apply` or `would-hold`) earlier in the bundle |
| `rule_id` | that decision's rule |
| `rule_digest` | the rule version the decision was made under |
| `source` | `decision-binding` (the receiver's Lane 74 binding written with the would-hold) or `standing-capability` (the owner's standing capability the decision acted under) |
| `standing` | for `standing-capability`, the digest of that standing capability in the bundle; otherwise `null` |
| `at_ms` | the decision's time |

The receiver writes one only from a record it already holds for that decision, never from the rules in force when
the bundle is written. A decision with no such record has no binding, and its rule version stays unknown.

A reader checks the members, the signature, that `decision` is an earlier verified decision for the same host and
rule, and, for `standing-capability`, that the cited standing capability is verified in the bundle and lists
exactly `{rule_id, rule_digest}`. The timeline shows it as `rule version`. A bundle carrying a rule binding is a v2
bundle. A v1 bundle never carries one, so v1 bundles are byte-identical to before.

## Commands

```sh
# the shells, on the vectors
node tools/verify-core/predator-verify.mjs blu4-why --trust tools/blu4-answer-queue-vectors/trust.json $(cat tools/blu4-answer-queue-vectors/chain.txt)
python -m tools.verify_core blu4-incident tools/blu4-answer-queue-vectors/bundles/web-01.json --trust tools/blu4-answer-queue-vectors/trust.json

# the receiver (AETHER-PREDATOR-M)
python -m predator.gen4_defense blu4-answers queue --trust TRUST --chain FILES... [--bundles DIR] [--answers DIR]
python -m predator.gen4_defense blu4-answers answer --group G --answer agree|disagree --key SEED --operator ID --out DIR <same sources>
```

`answer` refuses a `--decision` the queue did not show in that group. The daily digest (`blu4-digest`) now ends with
`Waiting for you: N decisions in M groups` and the one command that opens the queue on the same files.

## Vectors

[`tools/blu4-answer-queue-vectors/`](../../tools/blu4-answer-queue-vectors/) holds one run of 16 contract objects
(three would-holds on web-01 citing the same facts, one on web-02, later quiet reports) and the two group answers
the queue's `answer` command signed for it, five refusals, and the web-01 episode as a v2 bundle with three rule
bindings plus one copy with a changed binding. AETHER-PREDATOR-M `scripts/blu4_lane115_vectors.py` writes them through
the real receiver code (journal, decision binding, bundle writer, queue). Every key is Ed25519 and derived from a
fixed label, so a rerun writes the same bytes. The keys are disposable fixtures. Never enroll them.

`crosscheck.mjs` runs the Python package, the Node single file and the web core on every case, requires identical
output and the expected exit code, and compares with `expected/`. The why view runs in Python and Node only; the web
page has no why view.

## Status

| Piece | Label |
| --- | --- |
| Python shell, Node shell and web core on the 9 vector cases | **measured**: identical output and exit codes, Linux container, Python 3.13, Node.js 22.23 |
| A rule binding resting on a standing capability (the Lane 89 episode, whose owner records are ML-DSA-65) | Python shell **measured** (verifies); Node shell **built-not-run**: needs Node.js 24.18 |
| The web page in a browser | **built-not-run**: the page was rebuilt; the Playwright test was not run here |
| Group answers on real decisions | **design** until an operator answers one |
| Hosted CI | did not run |

## What the first run showed

On the decisions on AETHER-PREDATOR-M main (the replay corpus and the Lane 28 guest chain), **measured**:

- The guest chain's would-hold and hold cite the same two reports, so they form one group a person can answer with
  one signature.
- The three Lane 28 would-holds in the replay corpus read the same in words but cite different facts digests, so
  each is a group of one. Sensors put per-cycle values into their facts, so identical facts are rare. Grouping by
  identical facts is the rule as asked; whether to group on something coarser is a decision for the owner, and is
  not made here.

## Not covered

- Response steps and tool-call would-holds carry no contract decision an answer can name, so the queue counts them
  but cannot queue them.
- The Lane 29 would-hold report sets group answers aside (it names them as unmatched) and does not count them. It
  feeds the promotion ladder and cannot recompute a group from store records, which do not keep the cited
  observations.

## Metric

- Decisions with an answer: **0** on main before this lane (no operator answer exists).
- Complete outcomes: **0**. In the receiver's test run, answering one group of ten would-holds made all ten complete.
- Seconds for a person to clear ten waiting decisions: **UNMEASURED**. The tool's share is two commands (`queue`,
  then one `answer` for a group of ten) and well under a second. Nobody has been timed.

AI assistance: Claude (Anthropic) wrote this note and the code behind it from the owner's Lane 115 brief, with
Brandon Barrante as owner.
