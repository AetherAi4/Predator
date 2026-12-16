# ATL4S · Offline repairs and rollback

[Predator overview](../../README.md#atlas-delivery) · [All guides](../README.md#product-guides)

<a id="atlas-delivery"></a><a id="atl4s-deliver-preview"></a>
<a id="atl4s--offline-validation-and-delivery"></a>

[Site authority](#who-decides-what) · [Package checks](#on-arrival) · [Disconnected guest](#on-a-disconnected-linux-guest) · [Recovery](#offline-recovery-tests) · [Repair planning](#repair-planning)

<p align="center">
  <a href="../assets/atl4s-logo.jpg"><img src="../assets/atl4s-logo.jpg" width="320" alt="ATL4S · Offline delivery"></a>
</p>

ATL4S delivers signed repairs to disconnected systems. The operator approves the exact change. A separate reviewer can verify the installation and rollback offline.

<p align="center">
  <a href="../media/atl4s/atl4s-offline-repair.mp4"><img src="../media/atl4s/atl4s-offline-repair.gif" width="960" alt="A 48-second walkthrough. Four cards show who decides what: the publisher signs the fix, the site owns the test, the operator approves the plan and the site signs the outcome. The public verifier checks a delivery package offline and returns PASS for site-a, then shows the two apply steps. Eight altered, expired, revoked or misaddressed deliveries are refused with a reason. A zlib software patch signed with Ed25519 and ML-DSA-65 is applied and re-tested green five times; a patch that does not fix the fault re-tests red and is rolled back, with the tree matching the one before. Sixteen altered repair packages are refused."></a><br>
  <sub>Verifier results are from replaying the published <a href="../../tools/atl4s-field-vectors/cases.json">field</a> and <a href="../../tools/atl4s-repair-vectors/cases.json">repair</a> test packages. The zlib results are the recorded pilot of 12 December 2026. No live site is shown.</sub>
</p>

## Who decides what

- **The publisher signs the fix.** The package names the patch, the repository and commit it applies to, the files it touches and the finding it repairs.
- **The site owns the test.** The package can only name the site’s check by its digest. It cannot send a check or change one.
- **The operator approves the plan** by its digest before anything is written.
- **The site signs the outcome** with its own key pair. If that pair is the publisher’s, the site refuses before applying. [Software-patch repair format](../research/atl4s-software-patch-v1.md)

## On arrival

- **Field check.** With no network, answer one question: is this package genuine, and is it for this site? Only a pass shows the apply steps. [Field check page](../../packages/predator-field-check/field-check.html) · [Arrival checks](../research/atl4s-field-arrival-v1.md)
- **Refusals say why.** A package that was altered, has expired, was revoked or is meant for another site is refused with the reason. All 18 published field cases gave the expected answer when replayed for the demo.

```sh
predator-verify delivery \
  package.json \
  --trust policy.json \
  --trusted-key atlas.pub
```

## Software patches

- **Signed twice, pinned to one commit.** A repair package carries an Ed25519 and an ML-DSA-65 signature. All 17 published package cases gave the expected answer when replayed for the demo.
- **Re-tested by the site.** In the zlib pilot, the upstream fix re-tested green 5 of 5 and its receipt verified. A patch that did not fix the fault re-tested red 5 of 5 and was rolled back, and the tree matched the one taken before the apply.
- **Still pending.** Sealing the package with Protocol-Q is built but not run. The Node and browser verifiers do not check repair packages yet.

## On a disconnected Linux guest

![An operator applies a signed audit-logging repair on a disconnected Linux guest, reboots, and rolls back.](../media/predator-atlas-delivery.gif)

- **Install and restart.** A synthetic audit-logging repair survived reboot on an Aether-owned Linux guest with no network adapter. Repeating the request produced one change. [Qualification report](../research/atlas-delivery-qualification.md)
- **Roll back and revoke.** Rollback restored the original settings. A signed revocation blocked a fresh installation. [Verify the receipts](../research/atlas-receipt-verification.md)
- **Check the signature format.** The trial used Ed25519. The [dual-signature format](../research/atlas-receipt-v2.md) adds ML-DSA-65 and has separate fixture evidence.

## Offline recovery tests

These tests used recorded receipts and simulated customer custody.

- **Installation preflight.** Check the offline repair inputs and replay earlier installation and rollback receipts against the pinned verifier.
- **Effective state.** Compare a separate observation of the audit setting with the approved repair and rollback history. All 22 test cases matched the expected outcome.
- **Customer verification kit.** The offline verifier compares the package with separately held trust records and expected file hashes. In a same-machine simulation, it detected missing evidence in all three omission tests. Independent verification on a second machine is pending.

## Repair planning

Repair planning turns a verified discrepancy into a proposal for owner review.

- **Scope the change.** Prepare a SQL audit correction, Linux software replacement or Windows service repair. Identity and release policy changes remain recommendations.
  - Bind the proposal to the owner, resource version, policy and supporting evidence.
  - Specify when to stop, restart, verify the result or roll back. The planner cannot approve or execute its own proposal.
- **Prevent repeat actions.** The simulated SQL recovery workflow requires independent qualification and signed owner approval.
  - Record each approval’s one-time use across retries and restarts. Rollback requires prior authorization.
- **Follow one incident from detection to rollback.** A synthetic SQL audit incident runs through detection, a repair plan, an independent test, owner approval, one apply, verification and rollback in one journal.
  - The same reviewed plan is carried through every step. A changed plan, a reused approval, a revoked grant, an operator stop, a missing observer or a duplicate delivery each stop the process at a named step.
  - Earlier records stay intact after a stop, and the original fault stays on record after a rollback.
  - This ran on synthetic evidence. No database or repair tool was connected.

## Offline repair tests

These tests use synthetic evidence.

- **SQL auditing.** Verify that a repair enabled SQL Server auditing.
  - Match the signed repair receipt to the approved plan, installation and database.
  - Require an independent observer’s signed before-and-after evidence before confirming the change.
  - The [SQL Server clip](r4d.md#sql-server-clip) shows this check closing one synthetic incident.
  - Confirm that the database and neighboring services remain healthy. Keep the original failure on record even after a successful rollback.
- **Windows recovery.** Check whether an approved change took effect after restart.
  - Review update records and pending reboots, then compare the service’s startup setting with its observed running state.
  - Require a fresh runtime report from the expected application instance before confirming recovery.
- **Software replacement.** Verify updates and rollbacks against signed evidence.
  - Compare Linux file and component hashes before and after an approved replacement.
  - Check a fresh dependency inventory after an update or rollback to verify which versions are present.
  - Compare the running version with the approved build after restart. A signed installation receipt alone leaves recovery unconfirmed.
- **Application recovery.** Retest a complete user task and check the services it relies on.
  - In a local checkout exercise, the verifier rejected an ineffective correction and replayed the recovery and rollback decisions using simulated approval and restart records.
- **Hardware identity.** Match a smart-card configuration repair to the approved plan, enrolled site and resource.
  - Verify that the independent observer’s signed readback covers the exact before-and-after observations for that repair.

## Quantum Oracle and QOTC

<p align="center">
  <a href="../assets/quantum-oracle-logo.jpg"><img src="../assets/quantum-oracle-logo.jpg" width="320" alt="Quantum Oracle’s cyan wireframe globe surrounded by radial nodes and terminal characters."></a>
</p>

- **Prioritize the next check.** Quantum Oracle ranks options for ATL4S, R4D and BLU4. Operators retain approval authority and verify the result.
- **Plan a review.** In a [watchdog pilot](../research/blu3-watchdog-validation.md#blu3-watchdog-terminal-demo), QOTC’s CPU planner used signed test events to order route, endpoint and identity checks.
- **Compare results.** A three-qubit QOTC simulation scored 0.85 versus 0.40 on one toy task and showed no gain on parity. Model 1’s PL1 test used classical search. [Study data](../research/quantum-comm-ops.json)

[Back to ATL4S](../../README.md#atlas-delivery) · [Evidence index](../README.md#gen4-validation-records)
