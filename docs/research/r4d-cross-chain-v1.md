# R4D cross-chain v1: a hit re-offers the chains it shares a technique with

Build 2 of the Langflow campaign plan (AETHER-PREDATOR-M `docs/research/oss-campaign-langflow/README.md`, decision
6). Status: **BUILT, not run live.** The vectors come from fixture runs of the engine's own runner, with the waves
stood in for by the test, because the wave runner (Build 1) is not on main yet. Additive: a mission chain without
these records verifies byte for byte as before, and prints the same lines.

## The two rules, and nothing else

A chain moves on another chain's record in two ways only.

- **(a) After a prior.** A chain whose catalog entry names `requires_prior` is not offered until one of the chains it
  names has a fact in the mission. If none has by the end of the run, it closes as not reached.
- **(b) After a hit.** When a chain gets a passing `predator.native-check/v1` (a hit), every chain that was closed
  negative before that hit, and that shares a MITRE technique with the hit chain, is offered once more. Its only new
  input is the hit's record digest. Each such offer is one `predator.chain-reoffer/v1` in the mission's chain.

The inputs are the catalog's `mitre_techniques` and `requires_prior` for each chain, read and never changed. Two
chains share a technique when the same id is in both lists, exactly: `T1078` and `T1078.004` are different ids. MITRE
ATLAS ids (`AML.T0051`) count the same way. A model never chooses a link.

- **Once.** A chain is re-offered at most once in a mission, however many hits come later.
- **Before the hit.** The record that closed the chain was linked before the hit's native check. A wave writes its
  closures when it ends and its native checks while it runs, so a chain closed in the hit's own wave is not
  re-offered by that hit. Today the closing record is the chain's `predator.chain-result/v1` with outcome
  `tried_nothing` or `not_applicable`.
- **Cited.** A native check on a chain after that chain's re-offer names the re-offer, so a chain that verifies after
  a re-offer cites it.

Rule (a) leaves no record of its own in this version: a chain it holds back is simply not tried, and shows
`not_tried` in coverage. How the not-reached closure is written belongs to the wave runner's end-of-run report.

## The record: `predator.chain-reoffer/v1`

A record in the mission's chain (`predator-mission/<mission_id>`, see [mission records](r4d-mission-records-v1.md)),
canonical JSON beside its link, linked by the mission-runner key with subject `reoffer/<chain_id>`, right after the
native check that caused it.

```
{"schema": "predator.chain-reoffer/v1", "mission_id", "mission_digest", "chain_id", "techniques",
 "hit_chain_id", "hit_techniques", "technique", "hit_digest", "closed_digest", "at_ms"}
```

| Member | Meaning |
| :--- | :--- |
| `chain_id` | The chain offered again |
| `techniques`, `hit_techniques` | The catalog's technique ids for each chain, sorted and distinct, 1 to 64 |
| `hit_chain_id` | The chain the hit was on. Never `chain_id` |
| `technique` | The shared technique: the first id, in sorted order, that both lists hold |
| `hit_digest` | The passing `predator.native-check/v1` on `hit_chain_id` |
| `closed_digest` | The record that closed `chain_id` negative, linked before the hit |

## An added member on `predator.native-check/v1`

`reoffer_digest`: on a native check for a chain that was re-offered, the digest of that re-offer. Absent otherwise,
never `null`, so a native check written before this note is byte for byte what it was.

## What `predator-verify chain` checks

For a `predator-mission/` chain, after the record beside each link matches the digest its link signed:

- a link with subject `reoffer/<id>` must carry a `predator.chain-reoffer/v1` with exactly the members above. Its
  `mission_id` is the chain's and its `mission_digest` is link 0's record digest; its `chain_id` is the subject's
  `<id>` and differs from `hit_chain_id`; both technique lists are sorted, distinct technique ids and `technique` is
  the first id both hold; `hit_digest` names an earlier record linked as `native-check/<hit_chain_id>` whose
  `exit_code` is 0; `closed_digest` names a record linked as `chain-result/<chain_id>` with outcome `tried_nothing`
  or `not_applicable`, no later in the chain than that native check; and no earlier link has the same subject;
- a `predator.chain-reoffer/v1` under any other subject fails;
- a link with subject `native-check/<id>` that carries `reoffer_digest` must name the re-offer of `<id>` earlier in
  the chain, and a native check on `<id>` linked after that re-offer must carry it.

A record that breaks a rule fails the chain with `Chain FAIL | link N: re-offer breaks its format (<the rule>)`, or
with the native check's own line. Records that keep them add lines after `Records PASS`:

```
Reoffer PASS | "<chain_id>" | after a hit on "<hit_chain_id>" | shared <technique>
Reoffer cited PASS | "<chain_id>" | native check exit <code>
```

The shells check the record against the chain, not against the catalog: that the technique lists are the catalog's
is checked by the engine that wrote them, at the catalog commit it ran.

## Vectors

`tools/chain-reoffer-vectors/`, written by AETHER-PREDATOR-M `scripts/chain_reoffer_vectors.py`, never by hand.
`node tools/chain-reoffer-vectors/crosscheck.mjs --check --python python3` runs every case through the Python shell,
the Node shell and the browser core, and fails on any difference.

The fixture mission names eight catalog chains. In wave 1, E05, IA03, IA17 and X01 close negative, IA16 and RC01 get
a fact, and RC02 (requires RC01) and RC05 (requires RC04, not in the mission) wait. In wave 2, IA16's native check
passes, and IA03 and IA17 (both T1190) are re-offered; X01 and E05 share nothing with IA16, and RC01 shares T1190
but was never closed. In wave 3, IA03 verifies, its native check citing its re-offer, and IA17 closes again.

| Case | Expect |
| :--- | :--- |
| `reoffer` | The fixture mission. PASS, with a `Reoffer PASS` line for IA03 and one for IA17 |
| `reoffer-cited` | The same chain. PASS, with `Reoffer cited PASS` for IA03 |
| `no-hit` | IA16's native check fails. PASS, and no re-offer is in the chain |
| `edited-technique` | A re-offer changed after signing. FAIL at that link |
| `resigned-wrong-technique` | Re-signed naming a technique only one chain has. FAIL, format |
| `resigned-closed-after-hit` | Re-signed naming a closure linked after the hit. FAIL, format |
| `resigned-failed-hit` | Re-signed naming a native check that failed. FAIL, format |
| `reoffered-twice` | IA03 re-offered a second time. FAIL, format |
| `uncited-check` | A native check on IA03 after its re-offer, without `reoffer_digest`. FAIL |
| `cites-nothing` | A native check naming a re-offer that is not earlier in the chain. FAIL |
| `wrong-subject` | A re-offer linked as a native check. FAIL |

## The measure

Of the chains re-offered, how many advanced past where they closed (a later `hypothesis` chain result, or a native
check citing the re-offer) against how many closed negative again. Read from the mission's chain alone
(AETHER-PREDATOR-M `crosschain.measure`). On the fixture: 2 re-offered, 1 advanced, 1 closed again. That is a
fixture, not a result.
