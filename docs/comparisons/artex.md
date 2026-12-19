# Predator and ARTEX for engagement review

If you need a public, self-hosted operator application with a shared asset graph, start with [BaaRai/ARTEX](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L343-L350). If your reviewer needs to check a signed report on a disconnected machine, try [Predator Verify on a sample mission](../../README.md#verify-a-mission). The Predator Console and operator software are proprietary.

This comparison covers the [AGPL-3.0 community continuation of ARTEX](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L1244-L1262) and Predator Gen4 as reviewed on December 18, 2026. The sources are project documentation, public examples and [Aether’s local Console tests](../research/engagement-review.md). We have no head-to-head results for finding accuracy, speed or cost.

## What a reviewer can inspect

| Review question | ARTEX | Predator Gen4 |
| --- | --- | --- |
| What is in scope? | A company asset graph shared across tasks, with domain, service and endpoint relationships. | Host expressions and repositories listed in signed scope revisions. |
| Where did this observation come from? | Anchors link an asset to intents, facts and findings on a task graph. | The combined exploration view links back to the original task or mission journal. |
| How much was assessed? | The graph distinguishes tested and untested assets within the declared scope. | Seven measures separate inventory links, completion, source read times, verification, repair, retest and visibility. |
| What can a later reviewer recall? | The task retains worker histories for review. | Optional Unlimited Context recall returns approved summaries subject to current access and expiry checks. |
| What happened at retest? | A retest records its outcome and preserves the original evidence. | A reviewer checks whether a passing result can be tied to the installed repair. |

### Where the numbers differ

ARTEX uses [scope rows](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L308-L313) and a [shared inventory](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L343-L350) to report coverage. Its [two graphs](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L146-L160) support review from either the task or the asset. It also documents [worker history](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L227-L232).

Predator counts each appearance of an asset on a scope receipt separately. Today only exact repository references count as mission links. A matching host address alone leaves a gap. The [synthetic engagement](../guides/console.md#engagement-review) shows how that affects the denominator. A percentage from one product cannot be substituted for the other.

### What supports a finding

ARTEX’s [finding and retest rules](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L286-L297) require linked proof and supporting quotations for verified status. Its [evidence guide](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/docs/vulnerability-traffic-evidence.md#L28-L32) describes how changes affect reports.

In Predator, a verified record history can still lead to a modeled finding. In the [repair walkthrough](../guides/console.md#contract-walkthrough), a test passes but the reviewer cannot tie it to the installed repair. The finding stays open.

## What independent verification establishes

**ARTEX** documents findings, evidence and task archive exports. It also publishes release checksums for download integrity and GitHub build attestations for software provenance. Within a finding review, the supporting records are the recorded exchanges and linked evidence. [Reports and exports](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L286-L297) · [Release verification](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/README.md#L606-L615)

**Predator Verify** checks a signed mission pack offline against a reviewer’s trust file, including the manifest, file digests, finding receipts and included approvals. Its public Node coverage reader also checks signed coverage histories against a separately held key and site pins. A passing integrity check establishes that the received pack satisfies the signature and consistency rules under that trust configuration. Establishing remediation requires evidence from the repaired system. [Mission pack checks](https://github.com/AetherAi4/Predator/blob/a3ac98c88b3f1245b0ab3a1021367ba534e51b8f/docs/research/mission-pack-v1.md#L57-L72) · [Portable coverage review](https://github.com/AetherAi4/Predator/blob/a3ac98c88b3f1245b0ab3a1021367ba534e51b8f/packages/coverage/README.md#L18-L29)

For an assessment handoff, the recipient also needs to know which records to expect. In Predator’s documented trial, a re-signed pack passed its integrity check. A separately retained list of required records exposed an omitted approval. [Missing approvals trial](https://github.com/AetherAi4/Predator/blob/a3ac98c88b3f1245b0ab3a1021367ba534e51b8f/docs/guides/console.md#L58-L66)

[Predator security workflows](../../README.md#security-workflows)
