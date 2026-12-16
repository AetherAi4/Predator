<h1 id="predator-gen4" align="center"><a href="https://aethersystems.net/"><img src="docs/assets/pr4dator-gen4-banner.png" width="960" alt="Predator Gen4 by Aether AI"></a></h1>

**Predator Gen4** is a self-hosted platform for authorized security testing, incident response and offline recovery. Owners set limits for AI agents. Reviewers can trace a finding from the first test to the signed repair record.

**Public resources** include verification tools, samples, demos and research. The operator software, including the Console, is private.

[Verify a sample](#try-predator-verify) · [Watch demo (1:43)](docs/media/predator-console/contract-walkthrough.gif) · [Access](#access-and-participation)

<a id="checking-a-blu4-record-yourself"></a>

## Try Predator Verify

**Which record changed?** Verify a synthetic incident offline in your browser.

1. Use GitHub’s **Download raw file** for the [HTML verifier](packages/predator-verify-web/predator-verify.html), [signed sample](tools/blu4-incident-vectors/valid/bundle.json), [test keys](tools/blu4-incident-vectors/trust.json) and [altered copy](tools/blu4-incident-vectors/refusals/altered-observation.json).
2. Open the HTML file locally. Select `bundle.json` and `trust.json` together. Expect **28 verified records** and `PASS`.
3. Select `altered-observation.json` **with `trust.json` again**. Expect `FAIL` and `UNVERIFIED item 6`.

A pass verifies the signatures, record chain and action approvals under the test keys. Classifying the traffic requires separate evidence.

<details>
<summary>Command-line self-test</summary>

[Install the Python verifier](packages/README.md#python) with Python 3.10+ and [pipx](https://pipx.pypa.io/). The self-test runs offline.

```sh
predator-verify fixtures
```

Expect `Verdict PASS`. To check the same incident from a repository checkout, follow the [BLU4 example](docs/guides/blu4.md#checking-a-blu4-record-yourself).

[Browser, Node.js and Python packages](packages/README.md) · [Verification rules](tools/verify-core/SPEC.md)

</details>

<a id="where-to-start"></a><a id="what-you-get"></a>
<a id="what-has-been-validated"></a><a id="platform-capabilities"></a>
<a id="start-here"></a>

## Explore Predator

| I want to… | Start here |
| --- | --- |
| Review a case | [Console](#r4d-console) |
| Test a release | [R4D](#security-workflows) |
| Build a lab | [P-BOX](#p-box) |
| Investigate an incident | [BLU4](#defensive-swarm-and-watchdog) |
| Deliver a repair offline | [ATL4S](#atlas-delivery) |
| Compare experiments | [GenPool](#genpool-research) |
| Train and replay | [Model 1 and Nano](#model-1-and-self-improvement-research) |

[Benchmarks](#public-studies-and-results) · [Research archive](#gen3-private-security) · [All guides](docs/README.md#product-guides)

<a id="how-it-works"></a><a id="how-a-mission-becomes-reusable-evidence"></a>
<a id="predator-subsystem-map"></a>

<details>
<summary>How the systems work together</summary>

1. The owner signs the scope, permitted actions and expiration time in the Console.
2. R4D records what it tested. P-BOX provides a disposable environment for rehearsing a change.
3. BLU4 checks signed observations against the owner’s response policy. ATL4S delivers approved repairs to disconnected sites.
4. A reviewer can verify the records offline. Closing a finding requires independent evidence that the repair worked.

[Open the subsystem map](docs/assets/predator-subsystem-map.svg) · [Find a workflow by role](docs/guides/reference.md#where-to-start) · [Glossary](docs/guides/reference.md#glossary)

</details>

<a id="r4d-console"></a><a id="contract-walkthrough"></a>
<a id="console--one-case-start-to-finish"></a>

## Console · Follow a case from approval to retest

**A test passed. Did it run against the installed repair?** In the walkthrough, the reviewer cannot connect the two records. The Console keeps the finding open.

<p align="center">
  <a href="docs/media/predator-console/contract-walkthrough.gif"><img src="docs/media/predator-console/contract/chapter-8.jpg" width="860" alt="The case remains open because the passing retest lacks a link to the installed repair."></a><br>
  <sub>Sample case · <a href="docs/media/predator-console/contract-walkthrough.gif">Watch the 103-second preview</a> · <a href="docs/media/predator-console/contract-walkthrough.mp4">Full walkthrough, 7 min 48 s</a></sub>
</p>

<a id="one-working-day-on-one-screen"></a><a id="console-features"></a>

### What the Console shows

- **Authority.** See who signed the plan, which systems it covers and when permission expires.
- **Decision history.** Reopen the evidence available when someone made a decision. Later observations stay visible without rewriting the original record.
- **Review workbench.** Inspect a finding, compare revisions and preview a report before publishing it.

### Investigations and reports

Attach supporting and conflicting observations to the same finding. Export a signed report and check it offline against the expected revision, files and signer.

**Locally verified.** Predator Verify accepted a [sample report pack](docs/research/mission-pack-v1.md) offline. It rejected a one-byte change and a signer outside the trusted set. The walkthrough uses temporary keys. The repair still awaits independent confirmation.

[Console guide and nine chapters](docs/guides/console.md) · [Approval trial](docs/research/console-approvals-v1.md) · [Report formats](docs/guides/console.md#investigations-and-reports)

<a id="security-workflows"></a><a id="live-predator-red-team"></a>
<a id="r4d--authorized-offensive-security"></a><a id="r4d--authorized-security-testing-in-p-box-and-htb"></a>
<a id="authorized-security-testing--r4d"></a>

## R4D · Test applications and review releases

**The site responds, but can a customer finish checkout?** R4D records what a browser can do separately from how a service answers an HTTP request.

<a id="agent-browser-and-http"></a>

### Browser and service checks

- **Follow the customer journey.** Compare the same task before and after a release. In a local trial, the browser followed an order through confirmation while HTTP checks measured service availability.
- **Review a published page.** Compare rendered content, scripts and third-party assets with the approved revision.
- **Share a session.** An operator can take control of [Agent Browser](https://github.com/AetherAi4/agent-browser) for a sign-in step and hand it back.

<a id="sql-server-clip"></a>

### Enterprise security

Review owner-approved exports and artifacts offline. A stale or incomplete export leaves the result unresolved.

- **Identity and permissions.** Compare Active Directory groups, delegated access and policy. Check signed smart-card observations against enrolled readers.
- **Builds and releases.** Trace Azure DevOps approvals from source to deployment. Compare Linux binaries with a signed inventory without running them.
- **Databases and cloud.** Review SQL Server roles, auditing and encryption. Compare AWS permissions, storage and backups with owner policy.

**Synthetic evaluation.** The SQL exercise covered 24 review cases and 37 watchdog cases. The repair was simulated. Native execution and automatic integration across the enterprise checks remain unverified.

[Enterprise checks](docs/guides/r4d.md#enterprise-security) · [Watch the SQL example](docs/media/predator-console/sql-audit-watch.mp4) · [Assessment walkthrough](docs/media/predator-console/enterprise-checks.mp4)

<a id="evidence-tools"></a><a id="binary--diagnostics"></a>

### Diagnostics and evidence

Compare an installed build with its signed inventory, trace a failure across restarts and check whether the running application loaded the approved version. [Binary & Diagnostics](docs/guides/r4d.md#binary--diagnostics) · [Evidence tools](docs/guides/r4d.md#evidence-tools)

<a id="engineering-and-operator-tools"></a><a id="clean-worktrees-and-unlimited-context"></a>
<a id="predator-rc-browser-views-and-ctf-work"></a><a id="the-private-cli-around-it"></a>
<a id="codepro-and-system-2"></a><a id="the-operator-workspace"></a>
<a id="predator-features"></a><a id="agentpool-circuitpool-and-protocol-1"></a>
<a id="ucl"></a>
<a id="ucl--model-agnostic-context-and-memory"></a><a id="operator-tools-and-coordination"></a>
<a id="model-agnostic-context-and-memory--ucl"></a>

### Operator tools and shared context

[UCL](docs/guides/r4d.md#ucl) keeps source records available across sessions and models. AgentPool coordinates approved work. CircuitPool checks that a saved procedure still fits the current system and has fresh authorization.

<a id="the-cli-crucible-and-the-research-loop"></a><a id="crucible-adaptive-modeling-and-quantum-depth"></a>
<a id="crucible-adaptive-quantum-threat-modeling"></a><a id="crucible--adaptive-quantum-threat-modeling"></a>
<a id="crucible-fan-out-depth"></a><a id="the-lock-part-by-part"></a>
<a id="what-happens-in-one-cycle"></a><a id="the-compounding-loop"></a>
<a id="the-compounding-loop-quantum-depth-over-ratchet-cycles"></a><a id="adaptive-quantum-threat-modeling--crucible"></a>
<a id="quantum-depth"></a>

### Crucible · Review a decision

Reopen a checkpoint and trace a conclusion to the observations available at that time. Compare a model suggestion with the result of a check on the software. [Crucible evidence rules](docs/research/crucible-evidence-contract.md)

<a id="research-sources"></a><a id="attack-chain-coverage"></a>
<a id="mitre-attck-chain-library"></a><a id="where-the-pins-come-from-the-attck-chain-library"></a>
<a id="research-mode-start-with-a-chain-follow-the-cves"></a><a id="attack-chain-library"></a>
<a id="ax--anthropic-sdk"></a>

- **Research library.** The [catalog](docs/guides/r4d.md#attack-chain-coverage) groups 426 research chains into 18 categories. Each hypothesis needs its own verification.

<a id="cve-research-catalog"></a><a id="cross-reference-in-research-mode-and-drive"></a>
<a id="cve-catalog-and-database"></a>

- **Advisories and patch status.** Match software inventories to [published advisories](docs/guides/r4d.md#cve-catalog-and-database), including revisions and withdrawals. Confirm whether an update actually took effect.

[Full R4D guide](docs/guides/r4d.md) · [Operator coordination](docs/guides/r4d.md#engineering-and-operator-tools) · [Browser and HTTP evidence](docs/guides/r4d.md#agent-browser-and-http)

<a id="p-box-htb-training"></a><a id="p-box"></a>
<a id="disposable-pwnbox-for-autonomous-missions"></a><a id="p-box-predators-disposable-linux-vm"></a>
<a id="p-box-and-local-p-box--disposable-linux-vms"></a><a id="disposable-linux-vms--p-box-and-local-p-box"></a>

## P-BOX · Build a lab and compare changes

**Will a new policy break checkout?** Save a working shop as a baseline, change one rule and compare the same customer journey in both versions.

<p align="center">
  <a href="docs/media/pbox-studio/build-your-own-lab.mp4"><img src="docs/media/pbox-external.png" width="860" alt="P-BOX Linux desktop on Aether’s private server, with session controls and remaining time."></a><br>
  <sub>Private server desktop · <a href="docs/media/pbox-studio/build-your-own-lab.mp4">Watch Environment Studio build a sample shop with simulated services</a></sub>
</p>

### Build your own lab

- **Environment Studio.** Choose from 12 templates and 36 defensive exercises, or connect your own components. Review permissions and resources before saving a version.
- **Experiment Studio.** Specify what must keep working. Compare browser results, HTTP checks and neighboring services. Reopen the signed evidence if a run stops unexpectedly.
- **Research Director.** Turn an unresolved question into a [GenPool experiment](#genpool-research). Review the proposed checks before authorizing the campaign.

<a id="external-p-box"></a><a id="ghostlink-p-box"></a>
<a id="training-evidence--p-box-in-use"></a><a id="local-p-box"></a>
<a id="p-box-vm--private-server-or-vps"></a><a id="htb-ghostlink--external-p-box-mission"></a>
<a id="local-p-box-vm--launch-from-systems"></a>

**Choose a desktop.** Open a [local Linux desktop](docs/guides/p-box.md#local-p-box) on a configured KVM workstation or use a [private server](docs/guides/p-box.md#external-p-box). Pause, resume or end a session within the approved limits.

<a id="creator-studio"></a><a id="research-grounds"></a>

### Teach and practice

[Creator Studio](docs/guides/p-box.md#creator-studio) turns a saved lab into a private lesson. Choose from 14 exercises or write your own. [Research Grounds](docs/guides/p-box.md#research-grounds) preserves the learner’s first decision and the observations they used. Sending practice records to [Training Studio](#training-studio) requires separate consent.

### Portable labs

Review a signed `.pbox` package before importing it as a new design. Running, sharing and training each require their own approval. Aether tested local transfers with synthetic data.

<a id="p-box-verification"></a><a id="defensive-verification-for-national-security-programs"></a>

**Local evaluation.** Aether tested the studios with local applications and simulated resources. Native Linux/KVM qualification, independent cleanup on customer hardware and disconnected transfers under customer keys remain pending.

[P-BOX guide](docs/guides/p-box.md) · [Defensive verification](docs/guides/p-box.md#p-box-verification) · [Package formats](docs/guides/p-box.md#portable-labs)

<a id="defensive-swarm-and-watchdog"></a><a id="blu4--autonomous-defense-and-incident-response"></a>
<a id="blu4--defense-and-incident-response"></a><a id="the-blu4-loop"></a>
<a id="how-blu4-makes-a-decision"></a><a id="what-blu4-can-watch"></a>
<a id="defense-and-incident-response--blu4"></a>

## BLU4 · Investigate an incident and verify recovery

**Should an alert trigger a service-wide hold?** BLU4 needs agreement from two independent types of sensor and permission under the owner’s policy. A silent sensor leaves a gap in the record.

<p align="center">
  <a href="docs/media/blu4-console/blu4-one-incident.mp4"><img src="docs/media/blu4-console/decision-verified.jpg" width="680" alt="BLU4 shows why the safe-mode rule matched in a preview and how to verify the decision offline."></a><br>
  <sub>Sample records · No traffic switched in this preview · <a href="docs/media/blu4-console/blu4-one-incident.mp4">Follow one incident</a></sub>
</p>

### Enterprise watchdogs

- **Identity and policy.** Compare approved exports from Active Directory, Entra ID and Microsoft 365. Distinguish authorized maintenance from unexplained changes.
- **Applications and releases.** Follow a revision through deployment. Compare installed software with what actually loaded after a restart.
- **Database and cloud.** Review SQL Server audit settings and AWS configuration. Request fresh evidence when an observation expires.

Aether tested these opt-in reviews offline on synthetic records. A configuration change alone cannot trigger containment.

<a id="web-protection-policy-review"></a>

### Web policy review

In a local checkout exercise, the original policy allowed **two of three** customer tasks. BLU4 rejected a change that allowed only one. A revision allowed all three and remained under review. The exercise used simulated authorization.

<a id="antiflock"></a><a id="antiflock--signed-route-observations"></a>
<a id="antiflock--blu4--signed-route-observations"></a><a id="signed-route-observations--antiflock--blu4"></a>
<a id="scrambler"></a><a id="blu4-automatic-response"></a>
<a id="automatic-response-within-limits-the-owner-signs"></a><a id="scrambler--moving-target-defense"></a>
<a id="scrambler--blu4--moving-target-defense"></a><a id="moving-target-defense--scrambler--blu4"></a>

### AntiFlock and Scrambler

[AntiFlock](docs/guides/blu4.md#antiflock) records the network route. [Scrambler](docs/guides/blu4.md#scrambler) can move a service to an approved backend. During [three live NGINX switches](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box) in Aether’s P-BOX, a separate HTTPS check confirmed the destination.

<a id="blu4-suite-demonstration"></a><a id="recorded-blu3-pilots"></a>
<a id="the-blu4-suite-end-to-end"></a><a id="what-has-and-has-not-been-proven"></a>
<a id="what-blu4-does-not-do-yet"></a><a id="what-an-operator-sees"></a>
<a id="the-blu4-console"></a><a id="blu4-console"></a>
<a id="offense-feeds-defense"></a><a id="proposed-response-architecture"></a>

### Recorded response and recovery

**Local rehearsal.** All **402 requests** completed in a Linux container, including 20 that needed one retry. The route sensor was simulated. Production enrollment and rule promotion remain pending.

[BLU4 guide](docs/guides/blu4.md) · [Rehearsal transcript](docs/media/blu4-suite/README.md) · [Verify the sample incident](#try-predator-verify) · [Backend benchmarks](#blu4-and-antiflock-backend-benchmarks)

<a id="atlas-delivery"></a><a id="atl4s-deliver-preview"></a>
<a id="atl4s--offline-validation-and-delivery"></a><a id="offline-validation-and-repair-delivery--atl4s"></a>

## ATL4S · Deliver a repair offline

**How can a disconnected site check a repair?** The publisher signs the change. The receiving site controls the test, approves the exact plan and signs the outcome with its own keys.

<p align="center">
  <a href="docs/media/atl4s/atl4s-offline-repair.mp4"><img src="docs/media/predator-console/contract/chapter-6.jpg" width="860" alt="Console preview for signed repair delivery, from package preparation to the site’s retest."></a><br>
  <sub>Sample delivery · <a href="docs/media/atl4s/atl4s-offline-repair.mp4">Watch the field checks and recorded zlib pilot</a></sub>
</p>

<a id="who-decides-what"></a><a id="on-arrival"></a>

### Check the package

- **Before installation.** Verify the intended site, signatures, expiration and revocation status. All 18 published [arrival cases](tools/atl4s-field-vectors/cases.json) produced the expected result.
- **After installation.** Run the site’s own test and retain the signed outcome. Compare an independent observation with the intended change before confirming recovery.

### Software patches

**Local pilot.** In the zlib trial, the upstream fix passed all five retests. An ineffective patch failed all five. Rollback restored the original files. [Package format and test cases](docs/research/atl4s-software-patch-v1.md)

<a id="on-a-disconnected-linux-guest"></a><a id="offline-recovery-tests"></a>

### Disconnected Linux guest

**Locally verified.** A synthetic audit-logging change survived reboot on Aether’s disconnected guest. Rollback restored the original settings, and a signed revocation blocked a fresh installation. The trial used Ed25519. The dual-signature format has separate fixture evidence.

<a id="repair-planning"></a><a id="offline-repair-tests"></a>

**Independent verification pending.** A same-machine simulation detected three missing-evidence cases. A second customer-controlled machine still needs to verify the handoff.

[ATL4S guide](docs/guides/atl4s.md) · [Qualification report](docs/research/atlas-delivery-qualification.md) · [Verify the receipts](docs/research/atlas-receipt-verification.md) · [Repair planning](docs/guides/atl4s.md#repair-planning)

<a id="genpool-research"></a><a id="genpool"></a>

## GenPool · Automate research in a lab

**Did the release break checkout?** Research Director proposes tests to separate a new regression from a pre-existing fault. Running them requires explicit approval.

GenPool ran **eight follow-up cases** in a local P-BOX lab.

| Question | What the lab showed |
| --- | --- |
| Was evidence missing? | Restoring browser coverage supplied the missing observation. |
| Was the original shop already broken? | Two runs of the unchanged shop reproduced an existing fault. |
| Did a change break checkout? | In two comparisons, only the changed version failed. HTTP and the neighboring service stayed healthy. |

**Synthetic evaluation.** All 40 recovery checks passed. Resetting the lab preserved the failed checkout in the record. Independent customer verification remains pending.

### Research Director

- **Plan.** Group repeated reports, define what would settle each question and reserve time for evaluation and cleanup.
- **Compare.** Resolve missing evidence and test the baseline before attributing a fault to a change. An uncertain outcome stops the campaign.
- **Recover.** Check service health, neighboring services, the restored snapshot and resource cleanup before continuing.
- **Replay.** Open **Environment Studio → Research** to inspect costs, observations and stop reasons. A separately controlled evaluator is required for independent confirmation.

[Research Director guide](docs/guides/genpool.md) · [Earlier 66-case study](docs/guides/genpool.md#earlier-evidence-read-study) · [Build a lab](#build-your-own-lab)

<a id="gen3-adaptive-training"></a><a id="model-1-and-self-improvement-research"></a>
<a id="model-1--training-and-replay"></a><a id="training-and-replay--model-1"></a>

## Model 1 and Nano · Train, evaluate and replay

**Does a better score justify changing the default?** An evaluation can find more correct diagnoses while also closing more cases in error. Predator records both outcomes.

### Training Studio

Practice in a saved lab, evaluate an existing model or approve local training separately. Training is off by default. Review consent, separate training examples from evaluation cases and compare the new adapter with the current model.

**Local CPU exercise.** A small adapter matched the existing model on six examples and took longer. Independent comparisons of Model 1, Model 2 and Nano remain open.

<a id="nano-language-and-its-search-mechanics"></a><a id="nano--language-runtime-and-verification"></a>
<a id="nano--rules-search-and-replay"></a><a id="three-engines"></a>
<a id="the-three-engines-in-plain-words"></a><a id="how-nano-represents-a-stalled-case"></a>
<a id="nano--r4d--search-and-verification"></a><a id="1-adaptive-energy-tokenizer"></a>
<a id="engine-1--adaptive-energy-tokenizer"></a><a id="2-classical-brute-force-engine"></a>
<a id="engine-2--classical-search"></a><a id="3-reconstruction-and-replay"></a>
<a id="nano--r4d--engine-3--reconstruction-and-replay"></a>

### Nano · Rank, test and replay

- **Rank.** Engine 1 orders candidate checks and updates its estimates after each trial.
- **Test.** Engine 2 compares candidates on a CPU until the verifier confirms a result or the budget runs out.
- **Replay.** Engine 3 research tests whether a previously verified procedure works on a different task.

<a id="choosing-the-next-defensive-check"></a>

**Synthetic evaluation.** On 60 cases, a candidate diagnosed 50 correctly versus 47 for the current policy. It also closed five cases incorrectly versus two. Predator retained the current policy. A larger 546-case replay produced a tie.

<a id="self-improvement-loop"></a><a id="gen3--gen4-the-self-improvement-loop"></a>
<a id="rsi--recursive-self-improvement-loop"></a><a id="recursive-self-improvement-loop--rsi"></a>

### Model 1 · Learning from earlier decisions

Aether trains a small adapter with the Qwen3.5-9B base model held fixed. In a 60-case replay study, following a complete decision path recovered 27 of 32 findings. False alarms remained high. Sustained improvement across generations remains unproven.

[Model 1 and Nano guide](docs/guides/model-and-nano.md) · [Selection experiments](docs/guides/model-and-nano.md#choosing-the-next-defensive-check) · [Replay study](docs/guides/studies.md#model-1-experiments)

<a id="research-and-results"></a><a id="research-and-scientific-studies"></a>
<a id="how-to-read-our-numbers"></a>

## Public studies and results

### BLU4 and AntiFlock backend benchmarks

BLU4 ordered **4,000 evidence records 31.3× faster** by looking up dependencies in the existing record index. Every run produced the expected order.

**Evidence ordering · median time in milliseconds**

| Records | Before → After | Speedup |
| ---: | ---: | ---: |
| 500 | 5.64 → 1.46 | **3.9×** |
| 2,000 | 94.53 → 6.66 | **14.2×** |
| 4,000 | 408.99 → 13.06 | **31.3×** |

**Reopening a cached view.** The median fell from 1,244.76 µs to 0.84 µs for the same 128 records in memory. This excludes snapshot creation, HTTP and transfer.

**AntiFlock · median time in milliseconds**

| Operation | Before | After |
| --- | ---: | ---: |
| Freeze 256 decisions | 42.04 | 28.22 |
| Evaluate, freeze and write | 549.65 | 528.00 |

Reusing review data cut freeze time by **32.9%** with byte-identical output. The study used one signed capture and 255 declared gaps. Timings for the full command handler overlapped across runs.

**Local benchmark.** Synthetic workloads on a shared Windows workstation running CPython 3.13.5, December 15, 2026. Production latency and live Scrambler switch time were outside the test. [Timing samples and methods](docs/research/blu4-backend-benchmarks.json)

<a id="gen3-oss"></a><a id="what-the-public-research-found"></a>
<a id="banked-scientific-results"></a><a id="gen3-oss-banked-scientific-results"></a>
<a id="software-repair-studies"></a>

### Software repair

[CharLS](docs/research/charls-q3.md) went from **16 to 24 passing tests out of 24** after a repair to an introduced fault. In [QPACK](docs/research/gen3-qpack-experiment1.md), feedback found five of eight introduced faults versus two without it. An incomplete comparison leaves the selector’s contribution unresolved.

<a id="model-1-experiments"></a><a id="replay-at-0-inference-solve-once-run-again-without-the-model"></a>
<a id="replay-path"></a><a id="model-1-experiments-and-replay"></a>
<a id="how-predator-chooses-the-next-move"></a><a id="search-order"></a>
<a id="search-order-experiments"></a>

### Model accuracy and transfer

On 400 held-out synthetic examples with one training seed, [Model 1 accuracy](docs/research/quantum-comm-ops.md#model-1-phase-a) rose from **49% to 91%**. In a harder study that required following evidence across functions, an independent checker confirmed **18 of 46 findings**. The studies measured different tasks.

[Model 1 experiments](docs/guides/studies.md#model-1-experiments) · [Search-order comparisons](docs/guides/studies.md#search-order)

<a id="quantum-oracle-and-qotc"></a><a id="status-november-8-2026"></a>
<a id="measured-on-fixtures-no-quantum-computer-time-what-the-agents-measured"></a><a id="first-compounding-mission"></a>
<a id="quantum-comm-ops--verifiable-mission-briefings"></a><a id="quantum-comm-ops"></a>
<a id="gen3-quantum-comm-ops"></a><a id="quantum-comm-ops-studies"></a>
<a id="joint5-compiler-the-ibm-fez-hardware-result"></a><a id="joint5-compiler-on-ibm-fez"></a>

### Simulation and hardware

[Quantum Oracle and QOTC](docs/guides/atl4s.md#quantum-oracle-and-qotc) explored how to rank checks in simulation. In separate [IBM hardware studies](docs/guides/studies.md#quantum-comm-ops-studies), 400 scripted recipients verified their briefings in each of five missions. The [joint5 compiler pilot](docs/research/ibm-fez-pilot.md) reduced gate counts on two circuits, but expected energy worsened on both.

[All studies and methods](docs/guides/studies.md) · [Public evidence index](docs/README.md#gen4-validation-records)

<a id="gen3-research-and-architecture"></a><a id="generations-in-plain-english"></a>
<a id="cybersecurity-generations"></a><a id="project-history-and-qualification"></a>
<a id="gen3-private-security"></a><a id="gen3-private-security-and-htb-training"></a>

## Research archive

Gen3 records cover earlier research missions and training. Gen4 qualification asks what a reviewer can verify for a particular release and environment. Full release qualification and a disconnected customer demonstration remain pending.

<a id="vercel-ai-sdk-redacted-local-p-box-replay"></a><a id="gen3-private-security--vercel-ai-sdk"></a>
<a id="vercel-ai-sdk--private-research"></a><a id="r4d-evidence-index"></a>
<a id="case-files-and-training-records"></a><a id="gemini-cli-private-crucible-sprint"></a>
<a id="sanitized-research-energy"></a><a id="gitlab-duo-private-crucible-research"></a>
<a id="gitlab-for-vs-code-private-report-filed"></a><a id="anthropic-sdk-private-crucible-research"></a>

- **[Private research summaries](docs/guides/archive.md#r4d-evidence-index).** Review the evidence, disclosure status and limitations for Vercel, Gemini CLI, GitLab and Anthropic SDK studies.

<a id="hack-the-box-modules-and-demos"></a><a id="hack-the-box-training-and-evidence"></a>
<a id="network-enumeration-with-nmap"></a><a id="htb-training--nmap-and-satellite-exploitation"></a>

- **[Hack The Box training](docs/htb/README.md).** Check completion records, operator roles and the scope of each replay. Some recordings contain challenge spoilers.

[Gen3 archive](docs/guides/archive.md) · [Project history](docs/research/generations.md) · [Open-source repairs](docs/research/gen3-oss-upstream.md)

<a id="documentation"></a><a id="glossary"></a>

## Evidence and glossary

- **[Reproduce a result](packages/README.md)** with the published examples, verification tools and [safety model](SAFETY.md).
- **[Check the evidence](docs/README.md)** for the workload, test environment, measured outcome and open questions.
- **[Look up a term](docs/guides/reference.md#glossary)** or open the [subsystem map](docs/assets/predator-subsystem-map.svg).

<a id="ways-to-work-with-aether"></a><a id="join-the-early-gen3-and-predator-ci-conversation"></a>

## Access and participation

**Clients and design partners.** Review [current availability](https://aethersystems.net/) or [contact Aether AI](https://aethersystems.net/contact) about scope, acceptance criteria and evidence handoff.

<a id="developers-join-the-research-program"></a><a id="developers--join-the-research-program"></a>
<a id="predator-cli-console"></a>

**Developers.** [Contribute to public tools and documentation](CONTRIBUTING.md) or [apply for research access](https://aethersystems.net/contact?intent=general&product=site_wide&cta=footer_updates_contact). Access to the [private CLI](docs/guides/console.md#predator-cli-console) is reviewed separately.

<a id="join-the-community"></a>

[Discussions](https://github.com/AetherAi4/Predator/discussions) · [Report a documentation issue](https://github.com/AetherAi4/Predator/issues/new/choose) · [Community guidelines](CODE_OF_CONDUCT.md) · [Security reporting](SECURITY.md)

[Back to top](#predator-gen4) · [Visual sources](docs/assets/SOURCES.md)

<sub>© 2026 Aether AI LLC. All rights reserved. IBM is identified as a hardware provider. No affiliation or endorsement is implied.</sub>
