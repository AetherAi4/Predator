# BLU4 replay comparison v1 ("Show what mattered")

Status: **draft**, prototype for one rule. A replay comparison answers one question about one BLU4 decision:
would the rule have reached the same result without one cited report? This page fixes the decision binding a
receiver writes, the rule version, and the comparison document. The code lives in AETHER-PREDATOR-M (Lane 74,
`predator/gen4_defense/blu4_replay/what_mattered.py`). Every claim carries one label: **measured**,
**built-not-run** or **design**.

## Rules that never bend

- A comparison reproduces the recorded decision before it compares anything. If it cannot, it says
  "Replay unavailable" and shows no comparison.
- A comparison is not a receiver record. It holds no signed contract object, and `predator-verify blu4` refuses
  it (**measured**: Python and Node shells, "not a BLU4 envelope").
- A comparison says what the rule would have decided from the stored inputs. It says nothing about traffic. The
  recorded service effect comes only from the receiver chain.
- Nothing that arrived after the decision time enters either run.
- The same request on the same stored inputs gives the same bytes (**measured**).
- A comparison writes nothing and opens no socket (**measured**: journal bytes, chain, state and events identical
  before and after; an audit hook saw no socket event).

## Rule version

A rule version is `sha256:` and lowercase hex SHA-256 of the canonical JSON of the rule definition. v1 supports
one rule, the safe-mode two-plane agreement rule:

```json
{"code":"predator.gen4_defense.safe_mode.observations.ObservationVerifier.agreement","decides":"would-hold","kind":"two-plane-agreement","max_origins":16,"min_planes":2,"requires":{"and_any_of":["host","route"],"plane":"edge"},"schema":"blu4.rule-definition/v1","state":"firing","vote":"newest-report-per-origin"}
```

Version: `sha256:51e8868d564c9895589760ea3d90cc7175df168c08cce365603f256af0e8e4d7`.

The definition pins the rule's parameters. The code is pinned by the reproduce step: a decision the current code
cannot reproduce gets no comparison.

## Decision binding — `blu4.decision-binding/v1`

Written by the receiver as a local journal event in the same transaction as each new hold or would-hold. It is not
a wire object and changes no contract bytes. Decisions made before a receiver writes bindings stay unbound.

| Member | Value |
| --- | --- |
| `decision` | envelope digest of the hold or would-hold |
| `decided_at_ms` | the decision's `at_ms` |
| `rule` | `{"id": <rule_id>, "version": <rule version>}` |
| `receiver_config` | exactly `receiver_id`, `host_id`, `rule_id`, `freshness_ms`, `plane_floor`, `trust_digest` (digest of the sensor trust file bytes) |
| `receiver_config_digest` | digest of the canonical `receiver_config` |
| `inputs` | every observation envelope the receiver had admitted for that host and rule at that instant, cited or not, in arrival order, repeat deliveries included |
| `inputs_digest` | digest of the canonical `inputs` array |

## Comparison — `blu4.replay-comparison/v1`

Canonical JSON plus one line feed. Unsigned.

| Member | Value |
| --- | --- |
| `hypothetical` | always `true` |
| `decision`, `system`, `rule`, `decided_at_ms`, `inputs_digest` | copied from the decision and its binding |
| `evidence` | where the case came from: `OBSERVED`, `REHEARSAL`, `CONTROLLED`, or `null` |
| `recorded` | `outcome` (`matched`), `planes`, `evidence` |
| `set_aside` | `signer`, `observation_id`, `plane`, `state`, `at_ms`, and `deliveries` (every envelope digest removed), or `null` |
| `replay` | `outcome` (`matched` or `not matched`), the rule's `reason`, `planes`, `evidence`, or `null` |
| `label` | the report actually tested, e.g. `Replay with the route report set aside (bt-route, reported 08:00:00 UTC)` |
| `selection` | the fixed selection rule, as text |
| `result` | `changed`, `unchanged` or `unavailable` |
| `reason` | `null`, or one of the reasons below |
| `reproduced_recorded_result` | `true` only when step 3 reproduced the record exactly |
| `after_decision` | digests of bound inputs dated after the decision, used by neither run |

## Procedure

1. Verify the decision and every bound input under the trust. Failure: `evidence_unverified`.
2. Assemble. No binding or no rule version: `rule_version_missing`. Unknown version: `rule_not_supported`.
   Config absent, malformed, or not matching its digest or the decision: `config_missing`. A cited report not
   among the inputs: `inputs_incomplete`.
3. Reproduce with the clock at `decided_at_ms`. The result must be matched, with the same cited evidence, the same
   parent and the parent's generation plus one. Otherwise: `recorded_result_not_reproduced`.
4. Set aside one logical observation (signer and `observation_id`), every delivery of it. A report the decision
   does not cite: `set_aside_not_cited`. Default when none is named: the first cited report, in evidence order,
   whose removal changes the result; if none does, the first cited report.
5. Rerun with nothing else changed.
6. `changed` when the two outcomes differ, otherwise `unchanged`.

## Enablement

A rule's action is shown only when a behaviour test passes (matched cases where setting one report aside changes
the result in one and leaves it unchanged in the other; **measured** for the v1 rule), a usability test passes
(**design**, not run), and the owner turns it on (**design**, off).

## Labels

| Claim | Label |
| --- | --- |
| Changed, unchanged and unavailable on fixtures and one REHEARSAL recording | measured |
| Web pack binds new would-holds | measured, NGINX calls stubbed |
| Lane 28 shadow pass binds new would-holds | built-not-run |
| A live receiver read API serving comparisons | design |
| A comparison from a real guest decision | design: needs a guest decision made after binding shipped |

All results ran in one Claude cloud container (Python 3.13.18, Node 22). Hosted CI is unavailable.
