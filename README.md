<h1 align="center"><a href="https://aethersystems.net/"><img src="docs/assets/predator-gen4-banner.png" width="960" alt="Predator Gen4 by Aether AI"></a></h1>

Predator is Aether AI LLC’s cybersecurity platform for authorized testing, incident response, and offline repair delivery. This repository publishes the architecture, recorded demonstrations, and verification tools.

Aether AI LLC develops and maintains Predator and its tools, including UCL, Nano, Agent Browser, AntiFlock, Scrambler, and Aether Agent. Aether maintains the operator software privately.

<a id="what-has-been-validated"></a><a id="platform-capabilities"></a><a id="start-here"></a>

[Systems](#predator-subsystem-map) · [Security workflows](#security-workflows) · [Scientific studies](#research-and-results) · [Documentation](docs/README.md) · [Access](#access-and-participation)

## Predator subsystem map

| System | Role |
| :--- | :--- |
| [R4D](#r4d--authorized-offensive-security) | Runs authorized security investigations. [UCL](#ucl) carries source-backed context across sessions and models. |
| [Operator tools](#engineering-and-operator-tools) | P-BOX provides a disposable guest. Agent Browser and HTTP expose browser and service observations. |
| [Nano](#nano-language-and-its-search-mechanics) | Represents rules, searches bounded candidates, and replays results. |
| [Quantum Comm Ops](#quantum-comm-ops) | Delivers verifiable briefings that point workers to records in a shared evidence bank. |
| [BLU4](#defensive-swarm-and-watchdog) | Evaluates signed observations against owner policy. AntiFlock observes network routes and Scrambler provides moving target defense. |
| [ATL4S](#atlas-delivery) | Delivers approved repairs offline and records application, rollback, and revocation. |
| [Model 1](#model-1-and-self-improvement-research) | Studies how training and replay affect decisions on held-out cases. |
| [Quantum Oracle and QOTC](#quantum-oracle-and-qotc) | Support candidate evaluation and next-step selection across Predator workflows. |

The map follows operator tools, mission control, compute, defense, and verification. Solid lines show documented handoffs. Dashed lines mark proposed or optional paths.

<p align="center">
  <a href="docs/assets/predator-subsystem-map.svg"><img src="docs/assets/predator-subsystem-map.gif" width="960" alt="Predator subsystem map highlights operator tools, mission control, Nano and Atlas research, BLU4 defense, and verification and reuse in sequence."></a><br>
  <sub><a href="docs/assets/predator-subsystem-map.svg">Open the full-size static map</a></sub>
</p>

<a id="how-a-mission-becomes-reusable-evidence"></a>

[Check a signed incident](#checking-a-blu4-record-yourself) · [Verify an offline repair receipt](docs/research/atlas-receipt-verification.md) · [Browse verification tools](packages/README.md)

## Security workflows

<a id="live-predator-red-team"></a><a id="r4d--authorized-offensive-security"></a><a id="r4d--authorized-security-testing-in-p-box-and-htb"></a>

### R4D · Authorized offensive security

<p align="center"><img src="docs/assets/r4d-banner.png" width="960" alt=""></p>

R4D is Predator’s red team for authorized security testing. Its private research case files identify the approved environment, the checks performed, and what Aether has disclosed publicly.

[Console](#r4d-console) · [Operator tools](#engineering-and-operator-tools) · [UCL](#ucl) · [Agent Browser and HTTP](#agent-browser-and-http) · [P-BOX](#p-box) · [Crucible](#crucible-adaptive-quantum-threat-modeling) · [Gen3 and HTB](#gen3-private-security)

<a id="r4d-console"></a><a id="contract-walkthrough"></a>

#### Console · One case, start to finish

<p align="center">
  <a href="docs/media/predator-console/contract-walkthrough.mp4"><img src="docs/media/predator-console/contract-walkthrough.gif" width="960" alt="A 70-second preview of the Predator console walkthrough on sample records. It opens on the question “A tool says it is fixed. How do you know?”, then shows a mission's one-sentence plan being signed, a hold answered with the operator's key, a finding that is signed but only Claimed, the fan-out depth of a run, a route that differs while every sensor reports, a repair package followed stage by stage as a preview, a passing re-test that is not tied to the repair and so does not close the finding, and the evidence pack passing the public verifier with networking removed, then failing after one byte is changed."></a><br>
  <sub>A 70-second preview. <a href="docs/media/predator-console/contract-walkthrough.mp4"><b>Watch the full walkthrough</b></a> (7 min 48 s, MP4). Recorded from the console on sample records. No live system is shown, and what is only a preview is labelled on screen.</sub>
</p>

> **A tool says it is fixed. How do you know?**

The walkthrough follows the order a reviewer asks in: who authorised the work, what is proven and what is only signed, what the machine did and under whose rule, what the defence saw, how a repair reaches a disconnected site, and whether “fixed” can be trusted. It ends outside the console, with the evidence checked by [`predator-verify`](packages/README.md) in a process that has no network. [Report pack format](docs/research/mission-pack-v1.md)

<table>
  <tr>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-1.jpg" width="100%" alt="Chapter 1 of the walkthrough, on sample records: Who allowed this, and on exactly what?"><br><sub>1 · 0:06</sub><br><b>Who allowed this, and on exactly what?</b><br>A signed scope receipt names the targets and when it ends. The test is pinned to one commit, and the operator signs one sentence saying what will run.</td>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-2.jpg" width="100%" alt="Chapter 2 of the walkthrough, on sample records: What can act without me, and how do I stop it?"><br><sub>2 · 1:09</sub><br><b>What can act without me, and how do I stop it?</b><br>A hold waits for a person and lapses closed. One page lists what may act alone, beside the record that allowed it, with one stop switch.</td>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-3.jpg" width="100%" alt="Chapter 3 of the walkthrough, on sample records: Is this proven, or only signed?"><br><sub>3 · 1:47</sub><br><b>Is this proven, or only signed?</b><br>A valid signature says who wrote a record. Proof is graded separately as Claimed, Supported or Verified, and never rounded up.</td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-4.jpg" width="100%" alt="Chapter 4 of the walkthrough, on sample records: What did the machine decide, and under whose rule?"><br><sub>4 · 2:37</sub><br><b>What did the machine decide, and under whose rule?</b><br>The run rebuilt from its own records: who decided each hold, what each role cost, which checks were assigned and what came of them.</td>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-5.jpg" width="100%" alt="Chapter 5 of the walkthrough, on sample records: Would you notice if nothing was down?"><br><sub>5 · 3:54</sub><br><b>Would you notice if nothing was down?</b><br>Every sensor is reporting, and traffic is still on a route that differs from the approved one. The page says what would close it.</td>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-6.jpg" width="100%" alt="Chapter 6 of the walkthrough, on sample records: How does a fix reach a site with no network?"><br><sub>6 · 4:34</sub><br><b>How does a fix reach a site with no network?</b><br>A repair travels as a signed package, stage by stage. <b>Preview on sample stage records: built, not run.</b></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-7.jpg" width="100%" alt="Chapter 7 of the walkthrough, on sample records: A pass arrives. Does it describe the system now?"><br><sub>7 · 5:07</sub><br><b>A pass arrives. Does it describe the system now?</b><br>A passing re-test that is not tied to the repair, or to this generation of the target, could describe the system before the change.</td>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-8.jpg" width="100%" alt="Chapter 8 of the walkthrough, on sample records: Will it tell me the truth when a pass looks good?"><br><sub>8 · 5:50</sub><br><b>Will it tell me the truth when a pass looks good?</b><br>The finding is not closed. It reads “Pass recorded, apply link unverified” and names the evidence that is missing.</td>
    <td width="33%" valign="top"><img src="docs/media/predator-console/contract/chapter-9.jpg" width="100%" alt="Chapter 9 of the walkthrough, on sample records: Can my own people check this without you?"><br><sub>9 · 6:39</sub><br><b>Can my own people check this without you?</b><br>The evidence pack is checked by the public verifier with networking removed. One changed byte fails it, and so do keys that do not trust the signer.</td>
  </tr>
</table>

What is measured in this recording, and what is not yet:

- **Run for the recording.** The two signing scenes use a real local signer with keys made for the run. The last scene runs `predator-verify mission-pack` under `unshare -n` on this repository's own sample pack: it passes, fails after one byte is changed, and fails under keys that do not trust the signer.
- **Preview.** The offline repair in chapter 6 is drawn from sample stage records. No real package has been followed to a site yet.
- **Not built yet.** The signed re-test tied to a repair, which is what lets a finding close. Today the console can decline to close; it cannot yet show a correct close.
- **Sample records throughout.** The chapters draw on several sample cases, not one case end to end, and the late result in chapter 7 is already in the sample read.

##### One working day, on one screen

<p align="center">
  <img src="docs/media/predator-console/console-working-day.gif" width="960" alt="One working day in the Predator console on sample records: the morning review puts what needs a person first and shows a sensor gone quiet as Blind; an authorized test is planned and its one-sentence plan signed; a run is rebuilt from its records; a finding shows its history and a rolled-back repair is not called fixed; a release gate names what to fix first; and the day ends with a record search and an export auditors can verify offline."><br>
  <sub>Recorded from the console on sample records. No live system is shown.</sub>
</p>

One console covers R4D, BLU4 and ATL4S. Defend the systems you run, test them under signed authority, repair what the tests find, and keep the proof. A strip on every page says who the operator is, which scope is in force and what may act. Reading needs nothing else. Every change is one record signed on the operator's own machine, and when that signer is stopped the console shows no control that writes.

A typed "yes" in chat approves nothing, and a hold nobody answers lapses closed. In a trial with a scripted model, the approved hold let one file write through, and the denied, lapsed and signer-down holds wrote nothing. Live chat over a model has not been run yet. The Next tab suggests up to five preregistered runs and starts none of them; its ranking has only been measured on sample runs. [Approval and task-start records](docs/research/console-approvals-v1.md) · [Next tab on sample records](docs/media/predator-console/r4d-next.gif)

<a id="engineering-and-operator-tools"></a>

#### Operator tools and coordination

<a id="clean-worktrees-and-unlimited-context"></a>
<a id="predator-rc-browser-views-and-ctf-work"></a>

<a id="the-private-cli-around-it"></a>

**Predator CLI and RC.** The private CLI binds work to a mission, source revision, worktree, and memory pool. RC lets an operator observe an approved session, take control, and hand it back. RC is in controlled private preview.

<a id="codepro-and-system-2"></a>
<a id="the-operator-workspace"></a>
<a id="predator-features"></a>

**CodePro and System-2.** CodePro dispatches scoped work. System-2 brings the returned claims, source references, and open questions into a shared record. UCL supplies the relevant mission context to each model. [Evidence accounting](docs/research/quantum-comm-ops.md#system2-evidence-accounting)

<a id="agentpool-circuitpool-and-protocol-1"></a><a id="genpool"></a>

| Component | Responsibility |
| :--- | :--- |
| **AgentPool** | Coordinates scoped workers and collects their evidence under the owner’s approved mission. |
| **CircuitPool** | Retains verified procedures with their provenance and rechecks preconditions before admitting a replay. |
| **GenPool** | Plans learning cycles from pinned evidence and reserves independent evaluation in the plan. The published v0 runs in opt-in, plan-only mode. |
| **Protocol 1** | Defines an optional advisory handoff to JEV for structured triage. Native verification supplies the result. |

<a id="ucl"></a>

#### UCL · Model-agnostic context and memory

R4D supports multiple model providers and self-hosted models. Unlimited Context (UCL), Aether AI LLC’s open-source context and memory layer, keeps source-backed mission evidence in named pools. A later session or a different model can retrieve the relevant records and continue from the same investigation. The operator binds each run to its approved scope.

[Unlimited Context and local setup](https://github.com/AetherAi4/Unlimited-Context-LLM) · [Memory handling and safety](https://github.com/AetherAi4/Unlimited-Context-LLM/blob/main/SAFETY.md)

<a id="agent-browser-and-http"></a>

#### [Agent Browser](https://github.com/AetherAi4/agent-browser) and HTTP

<p align="center">
  <a href="https://github.com/AetherAi4/agent-browser"><img src="docs/assets/agent-browser-readme-badge.png" height="144" alt="Open the Agent Browser repository"></a>
</p>

Agent Browser is an open-source, self-hosted browser tool maintained by Aether AI LLC. In Predator, it gives the operator and agent a shared view of the same Chrome session during an authorized workflow. Predator’s HTTP integration checks service responses directly.

| Integration | When to use it | Public reference |
| :--- | :--- | :--- |
| **Agent Browser** | In the recorded demo, the operator takes over at a two-factor prompt, completes it in the shared session, and hands control back. | [Repository and recorded demo](https://github.com/AetherAi4/agent-browser#readme) · [MCP integration](https://github.com/AetherAi4/agent-browser/blob/main/docs/MCP.md) |
| **HTTP** | Read a status code or service response directly. In the recorded route pilot, an independent HTTPS probe checked application health while AntiFlock checked the route. | [HTTPS health-check walkthrough](docs/research/blu4-route-hold-demo.md) |

<a id="p-box-htb-training"></a>

#### P-BOX and Local P-BOX · Disposable Linux VMs

<a id="p-box"></a>
<a id="disposable-pwnbox-for-autonomous-missions"></a>
<a id="p-box-predators-disposable-linux-vm"></a>

**Choose where your Linux desktop runs.** Open a disposable VM in the browser for everyday research, team training or an authorized customer engagement. Use a private server for a dedicated workspace, or launch Local P-BOX from Predator's **Systems** page.

[Private server](#external-p-box) · [Local desktop](#local-p-box) · [Defensive verification](#p-box-verification) · [Training records](#hack-the-box-modules-and-demos)

<a id="external-p-box"></a>

##### P-BOX VM · Private server or VPS

Configure a private server or virtual private server (VPS) for the engagement. Agree with the customer on the permitted work, session duration and evidence to retain. Confirm the VM, then use its desktop and terminal directly or supervise an approved Predator mission. You can watch, take control, hand it back or stop. The guest's disposable disk is removed when the session ends or expires.

<p align="center">
  <a href="docs/media/pbox-external.png"><img src="docs/media/pbox-external.png" width="960" alt="Predator's external P-BOX VM showing the Linux desktop, shell tab, guest identity and operator controls."></a><br>
  <sub>External P-BOX on Aether’s private server · Desktop frame from the <a href="docs/htb/machines/ghostlink/README.md">published training recording</a></sub>
</p>

<a id="local-p-box"></a>

##### Local P-BOX VM · Launch from Systems

On a configured Linux/KVM workstation, choose **Systems → Launch P-BOX**. A separate desktop opens. Try an application change, compare behavior or rehearse a repair in a fresh guest.

<p align="center">
  <a href="docs/media/pbox-local-demo.gif"><img src="docs/media/pbox-local-demo.gif" width="900" alt="Launch Local P-BOX from Systems, open Shell, list the files, read a sample briefing, then close the viewer and return to the running VM."></a><br>
  <sub>Local P-BOX · Recorded Console and viewer with a simulated guest · 13 seconds · <a href="docs/media/pbox-systems.png">Systems screenshot</a> · <a href="docs/media/pbox-local.png">Desktop and evidence panel</a></sub>
</p>

- **Resume your work.** Close the window to disconnect. Choose **Open desktop** to return to the same running VM.
- **Manage the session.** Check time remaining, CPU and memory use. Extend the session from Systems.
- **Start fresh.** Choose **Destroy P-BOX**. The manager verifies cleanup before reusing the workspace.

<a id="p-box-verification"></a>

##### Defensive verification for national security programs

For a repair at a disconnected site, a customer needs to know who approved the work, what changed, how the result was independently checked and whether rollback succeeded. Predator separates these questions so a reviewer can follow the evidence after the VM is gone.

| Feature | What it supports |
| :--- | :--- |
| **Signed authorization and environment broker** | Define the approved environment, schedule defensive checks and account for total CPU and memory use. |
| **12 defensive lab profiles** | Rehearse tasks such as audit logging, service recovery and rollback. |
| **R4D and Tasks** | Compare the mission plan with the recorded environment and work performed. |
| **Crucible and Memory** | Revisit a decision checkpoint, test whether one observation changed the conclusion and trace the original records. |
| **Nano and CFC research** | Benchmark which evidence to collect next and evaluate candidate policies independently. |
| **Disconnected deployment** | Plan offline installation, verification, rollback and evidence handoff under customer control. |

**Public evidence.** Review [three live service cutovers in an Aether-owned P-BOX](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box) and the [separate ATL4S offline repair and rollback trial](#atlas-delivery). The integrated automated workflow has been tested with simulated environments. Real-guest qualification and independent customer replay remain pending. [Discuss a defensive evaluation](#access-and-participation).

<a id="the-cli-crucible-and-the-research-loop"></a>
<a id="crucible-adaptive-modeling-and-quantum-depth"></a>

#### Crucible: adaptive quantum threat modeling

**Think of a lockpick. Hold tension, test one pin at a time, keep every pin that sets.** Crucible starts from a pinned source revision, a defined question and fixed acceptance checks; nothing already verified can slip while the next candidate is tested.

<p align="center">
  <img src="docs/assets/crucible-lockpick.gif" width="960" alt="Illustrative Crucible lockpick diagram. A checkpoint holds verified evidence while candidate chains fan out. Modeled energy ranks tests; a native software receipt is required before a candidate can become a HIT. If configured, JEV gives advisory triage. Supported evidence and open obligations feed the next checkpoint, while the repair is validated separately. The four pins are schematic, not four executed workers."><br>
  <sub>One depth step of the loop, drawn as a lockpick. <a href="docs/assets/crucible-lockpick.svg">View the static diagram</a>.</sub>
</p>

The four pins show a **research design**, not four measured workers or native checks in every run. The [execution and evidence guide](docs/research/crucible-evidence-contract.md) separates the CFC selector, an admitted exploit ratchet and manual research, and defines the minimum candidate record and the native effect a zero-click claim needs. A model score, a worker proposal and a native result are different records.

<a id="crucible-fan-out-depth"></a>
![A task page in the console: the Crucible fan-out depth grid with one column per admitted step and seven roles in each, then the exploration graph of steps, facts and findings, with an unverified record drawn dashed.](docs/media/predator-console/r4d-crucible.gif)

The console rebuilds two graphs from a task's own records. **Fan-out depth** has one column per admitted step and one cell per role, with the settled cost against its cap; held and over-budget roles are named at the top. **Exploration** links each step to the facts it yielded and the findings those facts prove. A record that fails verification is drawn dashed and listed, never dropped. The clip uses sample records: no task on the public record has been drawn this way yet.

<details>
<summary><strong>The lock, part by part</strong></summary>

##### The lock, part by part

| In the lock | In Crucible | What it does |
| :--- | :--- | :--- |
| **Tension wrench** | **Master checkpoint (C)** | Holds verified evidence with provenance, signatures where present, passes that must not be lost, and open obligations. A manual checkpoint is not signed merely because it has a C label. |
| **Pins** | **Candidate chains** | Fanout proposes alternatives from a checkpoint. A proposal and its QUBO ranking do not imply a native check ran. |
| **The click** | **Native check** | The software itself says whether a pin set. No native receipt, no click. |
| **A set pin** | **HIT** | Banked only with a native receipt. Misses, refutations and inconclusive results stay in the record with their limits. |
| **Choosing the next pin** | **QUBO selection and evidence gate** | Modeled energy ranks a test; native outcomes decide. JEV participates only when an admitted stage records a typed call and its usage; its decision is advisory. |
| **Working the set pin** | **Repair lane** | Pair a supported attack observation with a repair hypothesis and regression plan. A fix counts only after its own check. |

</details>

<details>
<summary><strong>What happens in one cycle</strong></summary>

##### What happens in one cycle

| Step | What happens |
| :--- | :--- |
| **Pin** | Freeze the source revision, scope, evidence and acceptance checks. The tension. |
| **Fan out** | Open several small candidate chains; each proposes a threat path or repair. |
| **Model** | State target facts, choices, constraints and provenance. A bounded QUBO can rank tests; not every library chain has a populated energy profile. |
| **Search** | Record the solver actually used. A classical minimum is valid; a simulator or quantum device is a separate, evidenced run. |
| **Validate** | Run the admitted native check and keep its receipt. A proposal without that check remains a hypothesis. Record HIT, miss, refutation or inconclusive accurately. |
| **Select and carry** | Carry supported evidence and open obligations into the next checkpoint. Verify any repair separately. |

</details>

<a id="the-compounding-loop"></a>
<a id="the-compounding-loop-quantum-depth-over-ratchet-cycles"></a>

<details>
<summary><strong>Quantum depth: how cycles chain together</strong></summary>

##### Quantum depth

Each cycle leaves a checkpoint; each checkpoint seeds the next intervention. A failed check can reveal a missing constraint or a repair obligation that shapes the next pin.

**C0 → Q1 → C1 → Q2 → C2 → Q3 → C3**

| Label | Meaning |
| :--- | :--- |
| **C** | A saved evidence checkpoint. The tension at that depth. |
| **Q** | A dependent quantum-method intervention when one actually ran. Manual C/Q shorthand can label research stages; the label alone is not an execution receipt. |
| **Quantum depth** | How many evidenced, dependent quantum-method interventions ran in one chain. Circuit depth is a different number: the size of the circuit inside one intervention. |

The **ratchet** keeps verified earlier results and negative evidence visible while the next candidate is checked; it does not guarantee the next candidate passes. In the [CharLS case](docs/research/charls-q3.md), Q3 used C2's remaining repair obligation to move from **16/24 to 24/24** protected test passes, keeping all 16 earlier passes.

[Product generations, research triggers and sources →](docs/research/generations.md)

</details>

<details>
<summary><strong>Methods, evidence, and current limits</strong></summary>

QUBO stands for quadratic unconstrained binary optimization; its energy is the modeled cost to minimize. Low energy is a reason to test a candidate, not proof it works; only the native check sets a pin.

The public CharLS and QPACK studies used quantum-circuit simulation; the [joint5 pilot](docs/research/ibm-fez-pilot.md) is a separate hardware record. [Jev](https://docs.typesafe.ai/introduction) can provide structured triage only after the stage path is enabled, qualified and deployed; a `NOT_CONFIGURED` field, an adapter in source, or an offline preflight is not a provider call. A participating run records its typed decision, call count and spend; JEV never terminates a chain on its own.

Where issued, signed custody binds research stages to source and artifacts. Manual notes and C/Q labels are not signed receipts. Live signed acceptance, server-side stage minting and variable-depth custody remain under validation. Each continuation needs its own scope, budget and admission.

Gen3 seeks attributable quantum advantage over credible AI-only and classical alternatives, with matched resources and independent replication. Quantum advantage and a measured Jev contribution remain unestablished. The lockpick figure shows control structure, not a measurement, a severity or a claim of advantage.

</details>

<a id="research-sources"></a>
<a id="attack-chain-coverage"></a>

<a id="mitre-attck-chain-library"></a>

<a id="where-the-pins-come-from-the-attck-chain-library"></a>

#### Attack-chain library

V17 catalogs **426 research chains in 18 categories**. Each entry records a hypothesis, its prerequisites, and its sources. A finding requires separate verification. The October 2026 V16 figure shows the earlier count of **424** and distinguishes [MITRE ATT&CK Enterprise tactics](https://attack.mitre.org/tactics/) from Aether’s AI injection, [MCP](https://owasp.org/www-project-mcp-top-10/) and memory-safety research areas. Most entries have no calibrated energy model.

<p align="center">
  <img src="docs/assets/attack-buckets-v16.svg" width="960" alt="Predator research map: 424 source-bank chains, 15 MITRE ATT&amp;CK Enterprise tactic labels, 18 routing buckets, and separate Aether areas for AI injection, MCP Top 10, and memory-safety primitives. GX Gemini CLI, GLX GitLab Duo, and AX Anthropic SDK are case-family labels only."><br>
  <sub><a href="docs/assets/attack-buckets-v16.svg">Open the full-size research map</a> · GX, GLX, and AX are public case-family labels; no exploit steps are shown.</sub>
</p>

<details>
<summary><strong>What a chain contains, research mode, and the AX family</strong></summary>

| What a chain contains | Why it helps |
| :--- | :--- |
| **Connected steps** | Show how a proposed path depends on earlier conditions. |
| **Prerequisites and references** | Keep the model tied to stated assumptions and cited sources. |
| **Routing category** | Organize the review around the relevant research surface. |

<a id="research-mode-start-with-a-chain-follow-the-cves"></a>

**Research mode** follows chain and CVE references to develop cited hypotheses, counterexamples and proposed extensions; it is the c-stage of a pin. Source review and checks on the software must establish observed behavior before a modeled path becomes a finding.

##### AX · Anthropic SDK

AX001, AX002 and AX003 mark conditional local research paths with **Collection**, **Credential Access** and **Execution** tactic lenses. They share one trust boundary and are shown separately in the [Anthropic research card](docs/assets/anthropic-sdk-crucible-private.svg). The map does not claim a sequential exploit, a deployed integration or a vendor-confirmed finding.

</details>

<a id="cve-research-catalog"></a>

#### CVE catalog and database

The CVE library connects chain references to vulnerability records by CVE ID. The source record describes affected products and links to advisories. Enrichment adds context for review.

| Part of the catalog | What it contributes |
| :--- | :--- |
| **CVE source records** | [CVE JSON 5.x](https://github.com/CVEProject/cvelistV5) imports and affected-product information. |
| **Enrichment** | NVD adds vulnerability information. CISA’s Known Exploited Vulnerabilities (KEV) catalog flags documented exploitation. FIRST EPSS estimates the probability of exploitation. |
| **Research review** | Deep-cycle integration reads shortlisted full CVE cards before ranking and records what was reviewed. |

<a id="cross-reference-in-research-mode-and-drive"></a>

**Drive** uses the approved mission's pinned evidence for investigation and validation. Coverage and freshness depend on completed imports and pinned snapshots.

<a id="gen3-private-security"></a>

#### Gen3 Private Security and HTB training

[Vercel AI SDK](#vercel-ai-sdk-redacted-local-p-box-replay) · [Nmap and Satellite Exploitation](#hack-the-box-modules-and-demos) · [Ghostlink](#ghostlink-p-box) · [Case files and training records](#r4d-evidence-index)

<a id="vercel-ai-sdk-redacted-local-p-box-replay"></a><a id="gen3-private-security--vercel-ai-sdk"></a>

##### Vercel AI SDK · Private research

Predator tested the Vercel AI SDK in an isolated Linux guest using synthetic values. The replay shows the recorded session with private commands and finding details redacted.

<p align="center">
  <a href="docs/pbox-vercel-ai-sdk-showcase.md"><img src="docs/media/predator-pbox-vercel-ai-sdk-public.gif" width="960" alt="Redacted Predator P-BOX replay of local Vercel AI SDK security research. Actual terminal execution remains visible; private commands and finding-specific output are blurred, while synthetic saved values remain redacted."></a><br>
  <sub>Five actual guest captures · seven replay frames · selective FFmpeg blur · <a href="docs/pbox-vercel-ai-sdk-showcase.md">provenance and disclosure limits</a></sub>
</p>

<a id="hack-the-box-modules-and-demos"></a><a id="hack-the-box-training-and-evidence"></a>

##### HTB training · Nmap and Satellite Exploitation

Hack The Box (HTB) is a training ground for Predator’s agent and VM workflows. Compare the Academy Nmap course with the Satellite Exploitation track below.

<a id="network-enumeration-with-nmap"></a>

*The Satellite replay includes challenge spoilers. Both GIFs are assembled evidence replays.*

<table>
  <tr>
    <th width="50%">Nmap course · autonomous VM work</th>
    <th width="50%">Satellite Exploitation · recorded lab work</th>
  </tr>
  <tr>
    <td width="50%" valign="top"><a href="docs/htb/academy/README.md"><img src="docs/media/predator-vpn-scan-preview.gif" width="100%" alt="Sanitized evidence replay of Predator and GLM-5.3 running Academy Nmap commands autonomously in an owned Ubuntu VM."></a></td>
    <td width="50%" valign="top"><a href="docs/htb/satellite-exploitation/README.md"><img src="docs/htb/satellite-exploitation/combined-replay.gif" width="100%" alt="Satellite Exploitation replay covering four saved Predator lab records and the owner-supplied completion certificate."></a></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><strong>12/12 Academy sections completed.</strong> Predator through GLM-5.3 ran the VM commands autonomously; the owner supplied prompts and exercise questions and entered the answers.<br><a href="docs/htb/academy/README.md">Course record and replays →</a></td>
    <td width="50%" valign="top"><strong>9/9 labs completed.</strong> Certificate and account activity support completion; the replay covers four saved lab records.<br><a href="docs/htb/satellite-exploitation/README.md">Certificate, lab list, and replays →</a></td>
  </tr>
</table>

<a id="ghostlink-p-box"></a><a id="training-evidence--p-box-in-use"></a>

##### HTB Ghostlink · External P-BOX mission

The browser desktop will feel familiar to [Hack The Box Pwnbox](https://help.hackthebox.com/en/articles/5185608-introduction-to-pwnbox) users. This recording shows Predator’s own external P-BOX VM during the Ghostlink lab.

*The recording below includes challenge spoilers and visible lab command history.*

<p align="center">
  <a href="docs/htb/machines/ghostlink/README.md"><img src="docs/htb/machines/ghostlink/Ghostlink-VM-Predator-final-replay.gif" width="960" alt="P-BOX in action: guest recording from Predator's GLM-5.3 Ghostlink mission, with blank browser-loading frames removed."></a><br>
  <sub>P-BOX in action · Predator / GLM-5.3 · 670 recorded guest frames · <a href="docs/htb/machines/ghostlink/README.md">Ghostlink evidence and execution roles</a></sub>
</p>

<details>
<summary><strong>About this GLM-5.3 replay</strong></summary>

The GIF is from **Predator's GLM-5.3 Ghostlink mission in P-BOX**: 670 recorded guest frames at 1600 × 920, blank browser-loading frames removed. The [frame provenance](docs/htb/machines/ghostlink/replay-provenance.json) records the retained source-frame hashes and GIF hash. The [machine guide](docs/htb/machines/ghostlink/README.md) separates GLM-5.3's research from the operator's later actions; the recorder stopped before the final user and root challenge-file reads, which are documented separately.

</details>

<a id="r4d-evidence-index"></a>

##### Case files and training records

<details>
<summary><strong>Gen3 private security · Case index and disclosure status</strong></summary>

| Target | Public material | Status |
| :--- | :--- | :--- |
| **Vercel AI SDK** | [Redacted local P-BOX replay](docs/pbox-vercel-ai-sdk-showcase.md) | Verified local result with synthetic values; no production access. |
| **Gemini CLI** | [Sanitized Crucible sprint graphic](docs/assets/gemini-cli-crucible-sprint.svg) | Three private Google Cloud VRP reports were under triage at the time of the October record. |
| **GitLab Duo** | [Private-research tactic map](docs/assets/gitlab-duo-crucible-private.svg) | Owner-controlled local validation; no vulnerability report filed. |
| **GitLab for VS Code** | [Predator P-BOX research visual](docs/pbox-gitlab-extension-research-visual.md) | Private report filed; technical record private. |
| **Anthropic SDK** | [Conditional AX research map](docs/assets/anthropic-sdk-crucible-private.svg) | Three owner-controlled local paths from one shared boundary; no report filed. |

##### Gemini CLI: private Crucible sprint

On **October 9, 2026** Predator's manual research workflow ran a deep Gemini CLI Crucible sprint across the **C1 → Q173 checkpoint span**. Three reports were filed privately with Google Cloud VRP that day; they remain under triage with no severity or reward assigned.

<p align="center">
  <img src="docs/assets/gemini-cli-crucible-sprint.svg" width="960" alt="Aether AI Predator Gemini CLI Crucible sprint, October 9, 2026: three private filings, C1 to Q173 checkpoint span, and a high-level MITRE ATT&amp;CK tactic map."><br>
  <sub>Public taxonomy only: Defense Evasion → Execution → Credential Access → Exfiltration. No reproduction details or credential material.</sub>
</p>

###### Sanitized research energy

<p align="center">
  <img src="docs/assets/gemini-cli-crucible-energy-public.svg" width="960" alt="Two sanitized views of one caller-calibrated research model: generic additive terms and a conditional model comparison. The values are not measured vulnerability severity.">
</p>

Two views of **one caller-calibrated model checkpoint**, private attack-condition labels removed. Its weights are research bookkeeping: they do not verify a finding, measure exploit probability, establish quantum advantage, or set a Google bounty tier. Validation evidence stays in the private reports while triage is pending.

##### GitLab Duo: private Crucible research

An owner-controlled GitLab Duo sprint began **October 9, 2026**; the graphic is a **C1 → Q48 snapshot from October 10**; later manual checkpoints remain private. Labels mark research checkpoints, not executed quantum interventions or a paid CFC run. The local result maps at the [MITRE ATT&CK](https://attack.mitre.org/tactics/) tactic level to **Execution → Credential Access → Exfiltration**: a research map of an owned test, not a claim about an attack on another user.

**Private findings: technical details not disclosed, no vulnerability report filed, no severity or bounty assigned.** The saved evidence does not establish zero-click execution or a sandbox escape.

<p align="center">
  <img src="docs/assets/gitlab-duo-crucible-private.svg" width="960" alt="Aether AI Predator GitLab Duo private Crucible research, begun October 9, 2026. Manual C1 to Q48 checkpoint span and owner-controlled lab tactic map: Execution, Credential Access, Exfiltration. Not reported or technically disclosed."><br>
  <sub>October 10 snapshot · owner-controlled validation · tactic names only · no reproduction steps, secrets, or third-party data</sub>
</p>

##### GitLab for VS Code: private report filed

An owner-controlled research record was banked and a private report filed. Technical details and evidence stay private while disclosure is coordinated.

##### Anthropic SDK: private Crucible research

On **October 10, 2026** Predator banked **AX001–AX003**: three conditional outcomes of one shared trust boundary in owner-controlled local fixtures, with public [MITRE ATT&CK](https://attack.mitre.org/tactics/) lenses **Collection**, **Credential Access** and **Execution**. Parallel research paths, not one attack sequence or three confirmed vulnerabilities. The evidence does not establish a deployed lower-trust writer route, Claude-selected tool action, real credential exposure, or deployed code execution. **No vulnerability report filed; no severity or bounty assigned.** Reproduction details private.

<p align="center">
  <img src="docs/assets/anthropic-sdk-crucible-private.svg" width="960" alt="Aether AI Predator Anthropic SDK private Crucible research, banked October 10, 2026: AX001 Collection, AX002 Credential Access, and AX003 Execution as parallel conditional owner-controlled local paths. No deployed route, Claude-selected action, real secret, filed report, or assigned severity."><br>
  <sub>Owner-controlled fixtures · parallel tactic lenses · no reproduction steps, secrets, or third-party data</sub>
</p>

</details>

<details>
<summary><strong>More HTB records and replay notes</strong></summary>

| Module or track | Recorded progress | Open the guide |
| :--- | :--- | :--- |
| **Academy: Network Enumeration with Nmap** | **12/12 sections completed** · October 3, 2026 | [Completion record and two replays](docs/htb/academy/README.md) |
| **Satellite Exploitation** | **9/9 labs completed** · October 5, 2026 | [Certificate, lab list, and replays](docs/htb/satellite-exploitation/README.md) |
| **AI and ML Exploitation** | **1/17 labs HTB-accepted** · in progress | [Lab status and three replays](docs/htb/ai-ml-exploitation/README.md) |
| **Machine: BlockSynergy** | **User and root challenge files read** · October 5, 2026; owner confirmed | [Machine record and sanitized replay](docs/htb/machines/blocksynergy/README.md) |
| **Machine: Ghostlink** | **User and root challenge files read** · October 5, 2026; HTB submission unobserved | [Machine record and full-screen pwnbox replay](docs/htb/machines/ghostlink/README.md) |

The [earlier Pwnbox console preview](docs/media/predator-pwnbox-ttl-preview.gif) shows a separate reviewed guest-session check. AI/ML counts only HTB-accepted results. The machine guides separate Predator research from operator execution and say what each recording contains.

</details>

**[Browse all HTB modules, certificates, and replays →](docs/htb/README.md)**

---

<a id="nano-language-and-its-search-mechanics"></a>

<a id="nano--language-runtime-and-verification"></a>

<a id="nano--rules-search-and-replay"></a>

### [Nano · Rules, search, and replay](https://github.com/AetherAi4/Nano)

<p align="center">
  <a href="https://github.com/AetherAi4/Nano"><img src="docs/assets/nano-readme-badge.png" height="144" alt="Open the Nano repository"></a>
</p>

Nano is an open-source language and runtime maintained by Aether AI LLC. Predator uses it to evaluate watchdog rules against observations supplied by the host and record each proposed decision for replay. In an [earlier route-hold pilot](docs/research/blu3-watchdog-validation.md), Nano proposed a hold when the observed route differed from the approved path, and the receiver applied local policy. The research engines below study how to rank, verify, and reuse candidates.

[Language reference](https://github.com/AetherAi4/Nano/blob/main/docs/language.md) · [Run receipts](https://github.com/AetherAi4/Nano/blob/main/docs/receipts.md) · [Search and replay engines](#three-engines)

```mermaid
flowchart LR
    S[".nano source"] --> C["Compiler<br/>lexer → parser → type checks"]
    C --> IR["Validated IR"]
    IR --> R["Deterministic runtime<br/>host-injected inputs"]
    R --> G["Host gate<br/>scope + local authority"]
    G --> L["Ordered run log + receipt"]
    L --> V["Independent verifier"]
    V -->|supported| B["Evidence / replay candidate"]
    V -->|unknown or refuted| H["Record, halt, or review"]
```

<a id="three-engines"></a><a id="the-three-engines-in-plain-words"></a><a id="how-nano-represents-a-stalled-case"></a>

#### 1. Adaptive energy tokenizer

The experimental tokenizer turns a saved checkpoint into a short list of candidates. It ranks them by estimated cost and adjusts the order after each trial.

<p align="center">
  <a href="docs/assets/engine-nano-tokenizer.svg"><img src="docs/assets/engine-nano-tokenizer.gif" width="960" alt="The Nano tokenizer ranks bounded candidates from a saved halt, updates the order from blind trial feedback, and stops at a verified hit. Open the static diagram."></a>
</p>

Across 260 synthetic cases, the scripted reader took about 2 tries with the hand-written score, compared with 23 for random search and about 2 when given all calls. Misses counted as 32 tries. With Model 1 reading the hints, 15 verified cases fell within the random range of 11–19. [Search-order evidence](#search-order)

#### 2. Classical brute-force engine

The CPU engine tests candidates until the independent verifier confirms a hit or the search reaches its limit. The tokenizer experiment capped each run at 32 attempts.

<p align="center">
  <a href="docs/assets/engine-classical-search.svg"><img src="docs/assets/engine-classical-search.gif" width="960" alt="Classical search tests a candidate, uses blind feedback to continue within budget, and stops on independent verification or when it runs out of attempts. Open the static diagram."></a>
</p>

A separate CPU experiment checked all 65,536 combinations in each block of 16 and cross-checked the winner. The Gen2 experiment and a historical Gen3 mission replay each favored a 90/10 exploration split. [Search-order results](#search-order)

#### 3. Reconstruction and replay

Atlas’s AQRC research asks whether internal steps from a trained network can be rebuilt as standalone parts. A step must recur after retraining, serve the same function, and affect the output when interrupted.

<p align="center">
  <a href="docs/assets/engine-aqrc-reconstruction.svg"><img src="docs/assets/engine-aqrc-reconstruction.gif" width="960" alt="AQRC checks internal steps from toy networks, compares reconstruction options with a matched classical baseline, and retains a part when it matches the original behavior. Open the static diagram."></a>
</p>

On toy networks, AQRC compared direct, linear, low-rank, and simulated three-qubit replacements with matched classical baselines. The results cover simulation. Reconstructing Model 1’s steps remains a research goal. [IBM Fez compiler pilot](#joint5-compiler-the-ibm-fez-hardware-result)

**Recorded replay.** Predator also tested a hand-written procedure and a recorded teacher path on synthetic cases.

<p align="center">
  <a href="docs/research/quantum-comm-ops.md#self-improvement-loop"><img src="docs/assets/model1-replay.svg" width="960" alt="Design figure with first measurements: replay at about zero model inference. First time: Model 1 reasons, search and tools find the way, the verifier proves it, AQRC compiles a replayable step, Atlas stores it. Next time: a new pin arrives, it matches a stored step, the step is replayed, the result comes back, with model inference near zero. Measured on fixtures: a hand-written replay skill answered 8,400 of 8,400 pins on its home ground with no model but asserted false things on 5 of 11 unfamiliar code shapes; templates compiled from 400 verified traces of the hand-written walker answered 0 percent of unseen pins; replaying a proven path paid only when it handed over the decision, 27 of 32 findings against 13 to 14."></a>
</p>

A hand-written procedure passed 8,400 checks on familiar inputs and made false assertions on five of 11 unfamiliar shapes. Templates from 400 traces solved 0% of unseen cases. The figure shows the longer-term design for storing verified steps. [Measured teacher-path replay](#replay-path)

<a id="quantum-comm-ops"></a><a id="gen3-quantum-comm-ops"></a>

### Quantum Comm Ops · Verifiable mission briefings

Quantum Comm Ops delivers short briefings that point recipients to records in Predator’s evidence bank. In five Gen3 missions on IBM hardware, all 400 scripted recipients verified their briefings on the first attempt in each mission. Separate fixture studies examined how workers used the briefings. The mission bus ran in shadow mode.

<p align="center">
  <a href="docs/research/quantum-comm-ops.md#ibm-hardware-missions"><img src="docs/assets/quantum-comm-ops-delivery.gif" width="960" alt="Animated Quantum Comm Ops study. A compiler prepares one briefing per scripted recipient; Nano and Atlas pass the batch to an IBM device, and 400 recipients check the briefings. Each of five missions delivered all 400 on the first attempt."></a><br>
  <sub><a href="docs/assets/quantum-comm-ops-overview.svg">Static overview</a> · <a href="docs/research/quantum-comm-ops.md#ibm-hardware-missions">IBM hardware results</a></sub>
</p>

[Hardware delivery study](docs/research/quantum-comm-ops.md#ibm-hardware-missions) · [Mission bus and agent studies](docs/research/quantum-comm-ops.md#november-5-8-2026) · [Measurements](#quantum-comm-ops-studies)

<a id="defensive-swarm-and-watchdog"></a>
<a id="blu4--autonomous-defense-and-incident-response"></a>
<a id="blu4--defense-and-incident-response"></a>

### BLU4 · Defense and incident response

<p align="center"><img src="docs/assets/blu4-banner.png" width="960" alt=""></p>

BLU4 uses signed sensor observations to decide whether an owner-authorized response is warranted. Its receiver records what triggered each decision, what changed, and what evidence confirmed recovery. A reviewer can verify the resulting incident offline.

<a id="the-blu4-loop"></a>
<a id="how-blu4-makes-a-decision"></a>
<a id="what-blu4-can-watch"></a>

Sensors cover the network route, web edge, host, and agent tool calls. A silent sensor appears as a gap in coverage. A service-wide hold needs agreement across two independent sensor planes. A rule begins in observation, and the owner controls its promotion and the permitted scope and duration of each action. [Sensor kit](docs/research/blu4-sensor-kit-v1.md) · [Decision contract](docs/research/blu4-contract-v1.md) · [Promotion ladder](docs/research/blu4-promotion-ladder-v1.md)

<a id="antiflock"></a>

#### AntiFlock · Signed route observations

<p align="center">
  <a href="https://github.com/AetherAi4/AntiFlock"><img src="docs/assets/antiflock-readme-badge.png" height="144" alt="Open the AntiFlock repository"></a>
</p>

AntiFlock is Aether AI LLC’s open-source tool for understanding how devices on an owner-controlled network reach their destinations. Its Linux agent observes the interface and gateway selected by the kernel. AntiFlock can also read mesh peer information from Tailscale or Headscale. Its local audit log keeps signed, hash-linked records so an operator can review what was observed and why a policy allowed or held a sensitive action. [AntiFlock project and simulated demo](https://github.com/AetherAi4/AntiFlock#run-the-demo)

**What it contributes to BLU4.** An HTTPS probe can confirm that an application answered. AntiFlock checks whether the host selected the route the owner approved. BLU4 uses the signed route observation alongside independent edge or host evidence when evaluating a service-wide hold. Scrambler carries out an authorized traffic change. A fresh route observation and an independent application check let the receiver assess recovery. [BLU4 decision contract](docs/research/blu4-contract-v1.md)

**What a route mismatch looks like.** In a recorded Gen3 BLU3 walkthrough, HTTPS still returned `204` while a signed test observation named a different gateway from the one the owner approved. The receiver held the protected operation across a restart. It released the hold after fresh owner intent, matching route evidence, and a new HTTPS check. A separate P-BOX pilot exercised the Linux observation path during three live Scrambler cutovers on an Aether-owned guest. [Signed-fixture walkthrough](docs/research/blu4-route-hold-demo.md) · [Recorded P-BOX cutovers](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box)

<a id="scrambler"></a>
<a id="blu4-automatic-response"></a>
<a id="automatic-response-within-limits-the-owner-signs"></a>

#### Scrambler · Moving target defense

<p align="center">
  <a href="docs/assets/scrambler-logo.jpg"><img src="docs/assets/scrambler-logo.jpg" width="320" alt="Scrambler’s blue S formed from network nodes and terminal characters."></a>
</p>

Scrambler is Aether AI LLC's moving target defense (MTD) system. It can move a service's public entry point while keeping origin access restricted to the approved front tier. It can also shift traffic to a backend rebuilt from an owner-approved image and preserve the previous backend for investigation. Clients that have cached the previous address can lose access until their cache expires. [Backend movement and verification](docs/research/blu4-evidence-jump-v1.md)

In an Aether-owned P-BOX guest, Scrambler completed three live NGINX cutovers between two canary backends. AntiFlock signed the observed route and a separate HTTPS probe checked the selected backend. [Recorded Scrambler rotation](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box)

Scrambler also carries out reversible traffic responses. Under the owner's policy, BLU4 can request pacing for one source or a switch to a hardened safe-mode backend. The receiver checks the effect independently. In the recorded safe-mode rehearsal, fresh recovery observations allowed traffic to return to the original backend. [Graduated response](docs/research/blu4-graduated-response-v1.md) · [Safe-mode rehearsal](docs/media/blu4-suite/README.md)

<a id="blu4-suite-demonstration"></a>
<a id="recorded-blu3-pilots"></a>
<a id="the-blu4-suite-end-to-end"></a>
<a id="what-has-and-has-not-been-proven"></a>
<a id="what-blu4-does-not-do-yet"></a>

#### Recorded response and recovery

[![BLU4 switches a web service to safe mode, records recovery, and verifies the incident.](docs/media/blu4-suite/blu4-suite.gif)](docs/media/blu4-suite/README.md)

One Linux-container rehearsal used NGINX, the Scrambler API, local clients, and a stand-in for the AntiFlock route sensor. All 402 requests completed during the switch, including 20 that required one retry. Production enrollment and a production rule promotion remain open qualification steps. [Run conditions and transcript](docs/media/blu4-suite/README.md)

<a id="what-an-operator-sees"></a>
<a id="the-blu4-console"></a>
<a id="blu4-console"></a>

The read-only console shows the observations behind a decision and when the receiver was last reachable. Its public walkthrough uses signed test data and shows how a recorded cutover can still leave the current backend unconfirmed. [Console walkthrough](docs/media/blu4-console/walkthrough.gif) · [Decision explanations](docs/research/blu4-why-v1.md)

<a id="offense-feeds-defense"></a>
<a id="proposed-response-architecture"></a>

R4D findings can supply regression checks, and BLU4 evaluation records detections alongside false holds on clean traffic. The public range specification defines how to score that comparison. [Finding and regression records](docs/research/r4d-findings-v1.md) · [Range scorecard](docs/research/blu4-range-scoreboard-format.md)

#### Checking a BLU4 record yourself

1. Download the [offline HTML verifier](packages/predator-verify-web/predator-verify.html) and open it locally.
2. Drop the synthetic [incident bundle](tools/blu4-incident-vectors/valid/bundle.json) and its published [test keys](tools/blu4-incident-vectors/trust.json) onto the page. The expected result is a timeline of 28 verified records and `Verdict PASS`.
3. Replace the bundle with an [altered sample](tools/blu4-incident-vectors/refusals/). The verifier flags the affected record and returns `FAIL`.

A pass verifies the signatures under the supplied keys, the chain of records, and each action's authorization. Classifying the underlying traffic requires independent evidence. [Verifier packages](packages/README.md) · [Incident bundle format](docs/research/blu4-incident-bundle-v1.md)

<a id="atlas-delivery"></a>
<a id="atl4s--offline-validation-and-delivery"></a>

### ATL4S · Offline validation and delivery

ATL4S delivers signed repairs to disconnected machines. The operator approves the exact change before applying it. A separate reviewer can verify the apply and rollback receipts offline.

![An operator applies a signed audit-logging repair on a disconnected Linux guest, reboots, and rolls back.](docs/media/predator-atlas-delivery.gif)

Aether qualified one synthetic audit-logging repair on an owned Linux guest with no network adapter. The repair survived reboot, repeating the request produced one commit, and rollback restored the original settings. A signed revocation blocked a fresh apply. The published receipts use Ed25519. The newer dual-signature format adds ML-DSA-65 and has separate fixture evidence. [Qualification report](docs/research/atlas-delivery-qualification.md) · [Verify the receipts](docs/research/atlas-receipt-verification.md) · [Dual-signature format](docs/research/atlas-receipt-v2.md)

<a id="atl4s-deliver-preview"></a>
**Design preview: the Deliver workspace.** The console follows each repair package through Built, Signed, Carried, Verified on arrival, Applied and Retested, and shows a rollback when the retest fails. Each stage is a signed record checked in the page, and the first stage that fails stops the line.

![Design preview on sample records: a software patch is followed stage by stage to a low-bandwidth site, its retest fails, and the site rolls it back.](docs/media/predator-console/atl4s-deliver.gif)

This is a preview on sample records. No real package has been followed through the Deliver workspace yet, and its record shapes are assumed from the integration plan. The page checks each stage's Ed25519 record; it does not check the package's own Ed25519 and ML-DSA-87 signatures or its ML-KEM-1024 seal, which are checked at the site. [A package altered after signing](docs/media/predator-console/atl4s-tampered.gif) · [Field check and arrival receipt](docs/research/atl4s-field-arrival-v1.md)

<a id="gen3-adaptive-training"></a>
<a id="self-improvement-loop"></a>

<a id="model-1-and-self-improvement-research"></a>

<a id="gen3--gen4-the-self-improvement-loop"></a>

### Model 1 · Training and replay

<p align="center">
  <a href="docs/assets/predator-model-1-logo.jpg"><img src="docs/assets/predator-model-1-logo.jpg" width="420" alt="Predator Model 1, Aether’s locally hosted 9B security model, depicted in red terminal artwork."></a>
</p>

**Predator Model 1** is Aether AI LLC’s locally hosted language model for authorized security research. It uses Qwen3.5-9B, an open-weight model with nine billion parameters. Aether fine-tunes it with a small LoRA adapter that learns from examples while the base model’s weights stay fixed.

In the first published study, Model 1 read a short piece of synthetic code, judged whether a risky value reached a sensitive operation, and identified the relevant line. An independent checker scored its answer. On 400 held-out cases, fine-tuning raised decision accuracy from 49% to 91%. On a harder task that required following evidence across functions, the checker confirmed 18 of 46 findings. [Training setup and held-out evaluation](docs/research/quantum-comm-ops.md#model-1-phase-a)

**How this fits the RSI loop.** When the model stalls, Predator can save the evidence it had at that point and replay a verified sequence of steps. The research goal is to use those records as training examples, then evaluate the next adapter on fresh cases. Sustained improvement across model generations remains an open question.

<p align="center">
  <a href="docs/assets/model1-rsi-loop.svg"><img src="docs/assets/model1-rsi-loop.gif" width="960" alt="The Model 1 research loop branches at a saved halt into search or training, then sends results through independent verification and the Atlas bank for replay or future training. The diagram labels the evidence for each step. Open the static diagram."></a>
</p>

In a 60-case replay test, an independent verifier confirmed 13–14 of 32 findings when the model started from partial teacher paths and 27 from the full path. False alarms stayed high at every depth. The next registered experiment, D1, tests whether training helps the model decide correctly when the evidence is already visible. [Model 1 experiments, figures, and limitations](#model-1-experiments)

### Quantum Oracle and QOTC

<p align="center">
  <a href="docs/assets/quantum-oracle-logo.jpg"><img src="docs/assets/quantum-oracle-logo.jpg" width="320" alt="Quantum Oracle’s cyan wireframe globe surrounded by radial nodes and terminal characters."></a>
</p>

The Quantum Oracle is Aether AI LLC’s shared tool for evaluating candidate choices within a bounded search. A caller supplies a question and candidate states, then uses the returned scores or rankings to choose what to check next. Predator uses the Oracle across live R4D investigations and BLU4 reviews, as well as AgentPool, CircuitPool, GenPool, ATL4S, and recursive self-improvement workflows. The calling system retains responsibility for verification and owner authorization. Each study identifies the backend it exercised.

**QOTC** orders candidate next steps. In the recorded Gen3 watchdog pilot, its CPU planner ordered route, endpoint, and identity checks. AgentPool read the evidence in parallel and CircuitPool admitted one owner-authorized alert. The pilot used signed synthetic events on Windows loopback. A separate three-qubit QOTC simulation found no gain on parity and reported 0.85 versus 0.40 on a composed toy task. The published Model 1 PL1 run used classical search.

[Watchdog pilot and component roles](docs/research/blu3-watchdog-validation.md#blu3-watchdog-terminal-demo) · [Model 1 and quantum research data](docs/research/quantum-comm-ops.json)

<a id="research-and-results"></a>

## Research and scientific studies

The studies below identify the workload, comparison, and observation that support each result. The accompanying records include adverse outcomes, run conditions, and data for independent review.

<a id="how-to-read-our-numbers"></a>

**Reading the results.** A fixture has a known answer. A simulation runs on classical hardware. IBM hardware studies identify the device workload and billed quantum time. Modelled costs are estimates. Each study reports its own acceptance criteria.

<a id="gen3-oss"></a>
<a id="what-the-public-research-found"></a>
<a id="banked-scientific-results"></a>

<a id="gen3-oss-banked-scientific-results"></a>

### Software repair studies

| Study | Result | Scope |
| :--- | :--- | :--- |
| [CharLS Q3](docs/research/charls-q3.md) | Sixteen of 24 protected tests passed before the repair. All 24 passed afterward. | A dependent repair on real C++ source resolved a deliberately introduced fault and preserved every earlier pass. [Data](docs/research/charls-q3.json) |
| [QPACK](docs/research/gen3-qpack-experiment1.md) | Feedback found five of eight introduced faults. The comparison without feedback found two. | The adaptive classical comparison was incomplete. The selector’s independent contribution remains unresolved. [Data](docs/research/gen3-qpack-experiment1.json) |
| [Gen3 open-source fixes](docs/research/gen3-oss-upstream.md) | Of 27 pull requests to 19 projects, 13 merged and 2 more landed as our commit. Six are open and four were closed without landing. | Fixes to faults other people had reported. A person chose each issue and opened each pull request. Read on 12 December 2026. [Data](docs/research/gen3-oss-upstream.json) |
| [Gen4 OSS repair study](docs/research/preregistrations/PREDATOR_GEN4_OSS_REPAIR_V1/PREREG.md) | Registered, not run. | Whether a Gen4 mission can find, prove, repair and deliver a fix with a person acting only at the gates. Targets, checks and thresholds are fixed before the first run. |

<a id="model-1-experiments"></a><a id="replay-at-0-inference-solve-once-run-again-without-the-model"></a><a id="replay-path"></a>

### Model 1 experiments and replay

| Study | Observation |
| :--- | :--- |
| [Held-out decision study](docs/research/quantum-comm-ops.md#model-1-phase-a) | Accuracy rose from 49% to 91% on 400 synthetic cases. The training result used one seed. |
| [Synthetic mission](docs/research/quantum-comm-ops.md#model-1-lane-run-r1) | The model returned 172 of 178 findings with three false alarms. The scripted rule returned 156 findings. |
| [Replay across new inputs](docs/research/quantum-comm-ops.md#model-1-compiled-pathways) | A hand-written procedure passed 8,400 familiar checks and made false assertions on five of 11 unfamiliar shapes. Templates compiled from 400 traces solved zero unseen cases. |
| [Teacher-path replay](docs/research/quantum-comm-ops.md#self-improvement-loop) | Replaying a partial teacher path yielded 13–14 of 32 findings. Replaying through the decision yielded 27. False alarms remained high at every depth. |
| [PL1 search and D1 registration](docs/research/quantum-comm-ops.md#self-improvement-loop) | On 50 cases missing evidence, the Nano hint recovered 15, within the seeded random range of 11–19. On a separate 50 with the evidence visible, every hint recovered at most one. D1 registered a test of the decision itself. |

[Study data and experiment records](docs/research/quantum-comm-ops.json)

<a id="how-predator-chooses-the-next-move"></a><a id="search-order"></a>

### Search-order experiments

On 200 fresh scripted targets, trying each mechanism once before focusing reached 200 targets against 136 without that first pass. In a replay of the one Gen3 mission large enough to score, the candidate reached 12 mechanisms and the existing rule reached 11. The difference came from one mechanism. The study reports scripted trials, historical replay, and an IBM probe-carriage run separately. [Study and comparisons](docs/research/search-order.md) · [Data](docs/research/search-order.json) · [Scaling measurements](docs/research/search-scaling.md)

<a id="status-november-8-2026"></a><a id="measured-on-fixtures-no-quantum-computer-time-what-the-agents-measured"></a><a id="first-compounding-mission"></a>

### Quantum Comm Ops studies

In the five one-job, five-shot missions, each of the 400 briefings used three circuits. IBM billed five seconds of QPU time per mission. Earlier trials used different job sizes and some required a second delivery attempt. The recorded fixture experiments cover how workers received and used evidence, how control packets were handled, and what the shadow mission bus recorded. [IBM hardware missions](docs/research/quantum-comm-ops.md#ibm-hardware-missions) · [First compounding mission](docs/research/quantum-comm-ops.md#first-compounding-mission) · [Mission bus experiments](docs/research/quantum-comm-ops.md#november-5-8-2026) · [Data](docs/research/quantum-comm-ops.json)

<a id="joint5-compiler-the-ibm-fez-hardware-result"></a>

### joint5 compiler on IBM Fez

In one hardware job on a six-variable fixture, joint5 reduced native two-qubit gates from 144 to 103 on each of two circuits compared with the ordinary compiler. Both output distributions moved closer to the ideal distribution, while expected energy worsened on both poles. The study records a circuit-size reduction and leaves improved minimization open. [Hardware measurements and uncertainty](docs/research/ibm-fez-pilot.md) · [Full-precision data](docs/research/ibm-pilot.json)

<a id="gen3-research-and-architecture"></a><a id="generations-in-plain-english"></a>

### Project history and qualification

Gen3 records document the research missions, training fixtures, and hardware experiments. Gen4 qualification focuses on what a reviewer can check for a specific system, revision, and environment. [Generation history and qualification goals](docs/research/generations.md) · [Documentation and evidence index](docs/README.md)

## Evidence and glossary

<a id="documentation"></a>

[Public evidence index](docs/README.md) · [Offline verifier packages](packages/README.md) · [Verification rules](tools/verify-core/SPEC.md) · [Safety model](SAFETY.md)

### Glossary

<details>
<summary><strong>Look up a term (A–Z)</strong></summary>

| Term | Plain English |
| :--- | :--- |
| **absorption** | Training the model on decisions it got wrong while the evidence was on screen. |
| **adaptive energy tokenizer** | Part of Nano: writes a stuck point as a small search, a few choices each with an energy score, and narrows it after every try. |
| **AQRC** | Adaptive Quantum Reconstruction Compiler, part of ATLAS: rebuilds a trained network's checked steps as small parts and picks how each part runs, classical or quantum; toy networks so far. |
| **brute-force engine** | Classical search that does not reason: it tries candidates one after another (PL1's search) or, when the problem is small, checks every option (the mission's selection step); two pieces of code, one idea. |
| **CFC** | Custom Fanout Controls: how many candidates to open, how long to look, when to stop. |
| **circuit (of a run)** | What the ATLAS compiler builds from the graph of a run's steps: the run's shape, not a reading of the model's weights. |
| **evidence bank** | The shared store of verified records, each with its receipt, that briefings are built from. |
| **fixture** | A task with a known answer, scored by a deterministic checker; measures agents without quantum-computer time. |
| **frontier model** | One of the strongest commercial models available; this page never names the product. |
| **halt** | The exact point where Model 1 got stuck on a pin, saved so the system can work from it. |
| **hold / would-hold** | In BLU4, a hold stops or moves an operation under the owner's capability. A would-hold is the record of what BLU4 would have done, with nothing changed. |
| **incident bundle** | One sealed file holding every record of one BLU4 response, from the first report to the last undo. |
| **lane** | One stream of Predator work: bounty, open-source (OSS), mission or training. |
| **lockpick** | The tokenizer's first version: tries a choice, hears miss, colder, warmer or hit, and narrows where to look next. |
| **mid-cost / free-tier model** | Cheaper models called through a model gateway; mid-cost is well below the frontier price, free-tier costs almost nothing. |
| **modelled** | Arithmetic from measured per-unit costs; not a run. |
| **noise floor** | The smallest difference a comparison must beat to count; in PL1, 8 stuck points. |
| **packet** | A short signed message (96 bits) telling an agent which record to use; a reference, never the record. |
| **pathway / replayable step** | A proven procedure the system can run again on a known kind of problem without the model; see replay. |
| **pin (Model-1)** | One code function Predator is asked to judge: is the risky value protected before it reaches the sink? |
| **plane** | Where a BLU4 sensor reports from: edge, host, route or app. A hold needs two different planes to agree. |
| **promotion** | Accepting a change, such as a weight patch, because it passed the judge's preregistered gates. |
| **Quantum Oracle** | A shared tool for scoring or ranking candidates within a bounded search. The caller checks the result against its evidence. |
| **QUBO / energy** | A scorecard for yes/no choices that interact; energy is the score, lower is better. |
| **receipt** | A signed record that a step happened (an IBM job, a verdict, a message), kept so it can be re-checked. |
| **replay (~0 inference)** | Running proven steps again from the record, so the model writes nothing for them; Model 1 then carries on from there. |
| **safe mode** | In BLU4, a hardened backend that keeps answering while a problem is looked at. |
| **scripted agent** | A stand-in that follows a fixed script; not a reasoning model. |
| **seat** | A hint state built at a halt for Model 1 to read from once; PL1 compared four kinds. |
| **self-improvement loop** | Failure → search → verify → remember → replay → train → a stronger model; design, not shown. |
| **shots** | How many times one quantum circuit is run and read out; a majority vote over the readings gives the answer. |
| **standing permission** | The owner's signed consent for one BLU4 step, on one host, for one rule, to run with no person present, with a cap on how often and for how long. |
| **tarpit** | A listener that answers one source very slowly. |

</details>

## Access and participation

<a id="ways-to-work-with-aether"></a><a id="join-the-early-gen3-and-predator-ci-conversation"></a>

**Clients and design partners.** See the [Aether transition notice](https://aethersystems.net/) for current availability. [Contact Aether AI LLC](https://aethersystems.net/contact) to discuss scope, acceptance criteria, and handoff.

**Gen3 engagements**

<table>
  <tr>
    <td width="50%" valign="top"><a href="https://aethersystems.net/strikes/"><img src="docs/assets/card-strikes.svg" width="100%" alt="Predator Strikes: a focused CVE fix, discovery task, or repository repair."></a></td>
    <td width="50%" valign="top"><a href="https://aethersystems.net/actions/design-partner"><img src="docs/assets/card-ci.svg" width="100%" alt="Predator CI: qualify a scoped profile and check one exact repository commit."></a></td>
  </tr>
</table>

<a id="developers-join-the-research-program"></a>

### Developers · Join the research program

<table>
  <tr><td>
    <strong>Build with Aether AI LLC</strong><br>
    Help develop the Predator CLI, repair workflows, verification tools, or classical and quantum comparisons. Tell us what you’ve built and where you’d like to contribute.<br><br>
    <a href="https://aethersystems.net/contact?intent=general&amp;product=site_wide&amp;cta=footer_updates_contact"><strong>Apply to join the research program →</strong></a> · <a href="CONTRIBUTING.md">Public contribution guide</a>
  </td></tr>
</table>

### Predator CLI console

<table>
  <tr><td align="center">
    <a href="docs/assets/predator-cli-console-preview.png"><img src="docs/assets/predator-cli-console-preview.png" width="800" alt="Predator CLI console preview showing a mission label and context indicators."></a><br>
    <sub>Private operator console · illustrative layout and counters</sub>
  </td></tr>
  <tr><td>
    <img src="docs/assets/badge-predator-r3d.svg" height="32" alt="Predator R3D">
    <img src="docs/assets/badge-predator-blu3.svg" height="32" alt="Predator BLU3"><br>
    Operators request access to these Gen3 capabilities from the private CLI. Aether reviews each request separately from research-program applications. <a href="#the-private-cli-around-it">Read about the operator tools →</a>
  </td></tr>
</table>

<a id="join-the-community"></a>

**Community and security.** Use [Discussions](https://github.com/AetherAi4/Predator/discussions) for research questions and [issues](https://github.com/AetherAi4/Predator/issues/new/choose) for documentation corrections. [Community guidelines](CODE_OF_CONDUCT.md) · [Security reporting](SECURITY.md)

<p align="center"><sub>Public overview and selected research notes · Private operator engines<br>© 2026 Aether AI LLC. All rights reserved. IBM is identified as a hardware provider; no affiliation or endorsement is implied. <a href="docs/assets/SOURCES.md">Visual sources</a>.</sub></p>
