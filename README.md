<h1 align="center"><a href="https://aethersystems.net/"><img src="docs/assets/pr4dator-gen4-banner.png" width="960" alt="PR4DATOR, the Predator Gen4 console by Aether AI, shown as a terminal window with the Predator ASCII figure."></a></h1>

**Predator Gen4** is Aether AI’s self-hosted cybersecurity platform for authorized penetration testing, incident response and offline recovery. Its AI agents work within limits set by the system owner. Reviewers can trace a finding from the first test to the signed record of a repair.

[Watch the Console demo](#r4d-console) · [Try the offline verifier](#try-predator-verify) · [Explore security labs](#build-your-own-lab) · [Read the research](#public-studies-and-results) · [Contribute](CONTRIBUTING.md)

## Try Predator Verify

**Can you tell whether an incident record was changed?** [Check a signed sample in your browser](#checking-a-blu4-record-yourself), then try an altered copy. The original should show 28 verified records and `Verdict PASS`. The altered copy should return `FAIL` and identify the affected record.

You can also run the built-in self-test with Python 3.10+ and [pipx](https://pipx.pypa.io/). After installation the check runs offline.

```sh
pipx install "git+https://github.com/AetherAi4/Predator#subdirectory=packages/predator-verify-py"
predator-verify fixtures
```

Expect `Verdict PASS`. [Browser, Node.js and Python options](packages/README.md) · [Ask a question](https://github.com/AetherAi4/Predator/discussions)

Aether AI LLC publishes the verification tools, sample evidence, demonstrations and research here. The operator software is private.

## Where to start

- **Defense contractors.** Compare a supplier’s software release with the approved build in [Enterprise security](#enterprise-security). Follow changes through retest and prepare a [signed report](#investigations-and-reports) for your customer.
- **National security programs.** Review who can approve work in the [Console](#r4d-console). [Rehearse a repair](#p-box-verification), follow [delivery to a disconnected site](#atlas-delivery) and [verify the incident record offline](#checking-a-blu4-record-yourself).
- **New to Predator.** If your website loads but customers can’t finish checkout, see how [browser checks](#agent-browser-and-http) and a [lab rehearsal](#web-policy-review) help narrow down what changed. The [subsystem map](#predator-subsystem-map) and [glossary](#glossary) explain the tools.
- **Instructors and researchers.** [Build a lab](#build-your-own-lab), turn it into a [private lesson](#creator-studio) or explore how [GenPool tests a proposed improvement](#genpool-research).
- **Security engineers.** Explore [application security testing](#agent-browser-and-http), [software supply chain checks](#enterprise-security) and [CVE and dependency review](#cve-catalog-and-database). See how [BLU4 uses findings to check defenses](#defensive-swarm-and-watchdog).

<a id="how-it-works"></a>

## How it works

1. **The owner signs the scope.** Which systems, which actions and until when. The [Console](#r4d-console) shows that scope to whoever is operating.
2. **Testing stays inside it.** [R4D](#security-workflows) runs authorized tests and keeps a case file of the environment and the checks performed. [P-BOX](#p-box) gives the operator a disposable Linux desktop to work in.
3. **A finding keeps its evidence.** It moves from draft through review, repair and retest, and it needs independent recovery evidence before it can be resolved. [Investigations and reports](#investigations-and-reports)
4. **Defense acts inside the owner’s policy.** [BLU4](#defensive-swarm-and-watchdog) compares signed sensor observations with the owner’s rules. It can pace traffic or switch a service to safe mode, and it records the trigger, the action and the recovery checks.
5. **Repairs travel offline.** [ATL4S](#atlas-delivery) delivers an approved repair to a disconnected site and records each installation, rollback and revocation.
6. **Anyone can check the record.** The [public verifier](packages/README.md) reads reports, incidents and receipts with no network access.

Each section below says what has been tested and what is still pending.

<a id="what-you-get"></a>

## What you get

- **Records anyone can check offline.** Reports, incidents and repair receipts are signed. A reviewer can check them without contacting Aether. [Check an incident](#checking-a-blu4-record-yourself) · [Signed reports](#investigations-and-reports) · [Repair receipts](docs/research/atlas-receipt-verification.md) · [Verifier packages](packages/README.md)
- **Nothing acts without a signed limit.** The owner sets what may run, on which systems and for how long. Console changes need a local signature, and a service-wide hold needs two independent kinds of sensor. [Console](#r4d-console) · [What the Console shows](#console-features) · [BLU4 approval and corroboration](#defensive-swarm-and-watchdog)
- **Defense as well as testing.** One platform tests a system, watches it and responds within the owner’s policy. BLU4 can use R4D findings as regression checks. [Testing](#security-workflows) · [Defense](#defensive-swarm-and-watchdog) · [Enterprise watchdogs](#enterprise-watchdogs)
- **Works disconnected.** Checks read owner-approved exports offline, and approved repairs reach sites with no network. [Enterprise security](#enterprise-security) · [Offline repair delivery](#atlas-delivery) · [Defensive verification](#p-box-verification)

<a id="what-has-been-validated"></a><a id="platform-capabilities"></a><a id="start-here"></a>


[Subsystems](#predator-subsystem-map) · [Testing (R4D)](#security-workflows) · [Defense (BLU4)](#defensive-swarm-and-watchdog) · [Offline repair (ATL4S)](#atlas-delivery) · [Research model (Model 1)](#model-1-and-self-improvement-research) · [Public studies](#research-and-results) · [Gen3 and HTB](#gen3-private-security) · [Access](#access-and-participation)

## Predator subsystem map

Aether AI LLC develops and maintains Predator and its tools, including UCL, Nano, Agent Browser, AntiFlock, Scrambler and Aether Agent. [How Aether counts cybersecurity generations](#cybersecurity-generations)

**Operations**

- **Authorized testing · [R4D](#r4d--authorized-offensive-security)** runs authorized security tests. [UCL](#ucl) keeps the evidence available across sessions and models.
- **Disposable Linux desktop · [P-BOX](#p-box)** gives operators a disposable Linux desktop on a private server or local workstation.
- **[Operator tools](#engineering-and-operator-tools)** let a reviewer follow a browser session or check a service response directly.
- **Defense and incident response · [BLU4](#defensive-swarm-and-watchdog)** checks signed observations against the owner’s rules. AntiFlock checks network routes. Scrambler can redirect traffic.
- **Offline repair delivery · [ATL4S](#atlas-delivery)** delivers approved repairs offline and records each installation, rollback and revocation.

**Evidence and research**

- **Verifiable briefings · [Quantum Comm Ops](#quantum-comm-ops-studies)** sends briefings that link each claim to a record the recipient can verify.
- **Rule search and replay · [Nano](#three-engines)** tests rules within a fixed budget and replays the results.
- **Research model · [Model 1](#model-1-and-self-improvement-research)** is a locally hosted research model. Studies measure its decisions on previously unseen cases.
- **Next-step ranking · [Quantum Oracle and QOTC](#quantum-oracle-and-qotc)** score possible next steps and rank them for review.

In the map below, solid lines show documented handoffs. Dashed lines show proposed or optional connections.

<p align="center">
  <a href="docs/assets/predator-subsystem-map.svg"><img src="docs/assets/predator-subsystem-map.gif" width="960" alt="Predator subsystem map highlights operator tools, mission control, Nano and Atlas research, BLU4 defense, and verification and reuse in sequence."></a><br>
  <sub><a href="docs/assets/predator-subsystem-map.svg">Open the full-size static map</a></sub>
</p>

<a id="how-a-mission-becomes-reusable-evidence"></a>

[Check a signed incident](#checking-a-blu4-record-yourself) · [Verify an offline repair receipt](docs/research/atlas-receipt-verification.md) · [Browse verification tools](packages/README.md) · [Documentation](docs/README.md)

<a id="security-workflows"></a>

<a id="live-predator-red-team"></a><a id="r4d--authorized-offensive-security"></a><a id="r4d--authorized-security-testing-in-p-box-and-htb"></a>

## Authorized security testing · R4D

<p align="center"><img src="docs/assets/r4d-banner.png" width="960" alt=""></p>

R4D is Predator’s red team for authorized security testing. Its private research case files identify the approved environment, the checks performed, and what Aether has disclosed publicly.

**Find a feature**

- **Review and report.** [Console](#r4d-console) · [What the Console shows](#console-features) · [Investigations and reports](#investigations-and-reports) · [Enterprise security](#enterprise-security) · [Evidence tools](#evidence-tools)
- **Run a test.** [Operator tools](#engineering-and-operator-tools) · [UCL](#ucl) · [Agent Browser and HTTP](#agent-browser-and-http) · [P-BOX](#p-box)
- **Research.** [Crucible](#crucible-adaptive-quantum-threat-modeling) · [Attack-chain library](#attack-chain-coverage) · [CVE catalog](#cve-research-catalog) · [Nano × R4D](#nano-language-and-its-search-mechanics) · [Gen3 and HTB](#gen3-private-security)

<a id="r4d-console"></a><a id="contract-walkthrough"></a>

### Console · One case, start to finish

<p align="center">
  <a href="docs/media/predator-console/contract-walkthrough.mp4"><img src="docs/media/predator-console/contract-walkthrough.gif" width="960" alt="A 103-second cut of the Predator console on sample records. It opens on the question “A tool says it is fixed. How do you know?”. A mission is planned against one repository at one commit, with attack chains picked from the library by name and a spending cap for each of the seven roles; the operator signs the one-sentence plan. A hold is answered with the operator's key. The fan-out depth grid shows what every role spent against its cap, with a role over its cap marked in place. The exploration graph shows steps, facts and findings and which receipt or witness proved which finding. A finding is correctly signed but only Claimed. Chain coverage lists every chain selected and its outcome. The asset map shows each system and its sensor planes, with one cell blind. A passing re-test that is not tied to the repair leaves the finding open, and the run leaves as a signed evidence pack."></a><br>
  <sub>A 103-second cut. <a href="docs/media/predator-console/contract-walkthrough.mp4"><b>Watch the full walkthrough</b></a> (7 min 48 s, MP4). Recorded from the console on sample records. No live system is shown, and what is only a preview is labelled on screen.</sub>
</p>

**How can a reviewer tell whether a repair worked?**

- **Check authority.** The walkthrough uses sample cases and a real local signer with temporary keys.
- **Check the repair.** The offline delivery scene uses sample records. The Console keeps the finding open when a passing test cannot be tied to the installed repair. Verified closure is still pending.
- **Check the evidence offline.** [Predator Verify](packages/README.md) accepted the sample [report pack](docs/research/mission-pack-v1.md) with networking disabled. It rejected a one-byte change and a signer outside the trusted set.

<details>
<summary><strong>Browse the nine walkthrough chapters</strong></summary>

- **Scope and approvals.** See the signed plan, who can stop work and how the reviewer grades evidence.

<p align="center">
  <a href="docs/media/predator-console/contract/chapter-1.jpg"><img src="docs/media/predator-console/contract/chapter-1.jpg" width="32%" alt="Chapter 1 of the walkthrough, on sample records: Who allowed this, and on exactly what?"></a>
  <a href="docs/media/predator-console/contract/chapter-2.jpg"><img src="docs/media/predator-console/contract/chapter-2.jpg" width="32%" alt="Chapter 2 of the walkthrough, on sample records: What can act without me, and how do I stop it?"></a>
  <a href="docs/media/predator-console/contract/chapter-3.jpg"><img src="docs/media/predator-console/contract/chapter-3.jpg" width="32%" alt="Chapter 3 of the walkthrough, on sample records: Is this proven, or only signed?"></a>
  <br><sub>1 · 0:06 &nbsp; / &nbsp; 2 · 1:09 &nbsp; / &nbsp; 3 · 1:47</sub>
</p>

- **Decisions and delivery.** Follow the decision log, a route mismatch and the offline repair preview.

<p align="center">
  <a href="docs/media/predator-console/contract/chapter-4.jpg"><img src="docs/media/predator-console/contract/chapter-4.jpg" width="32%" alt="Chapter 4 of the walkthrough, on sample records: What did the machine decide, and under whose rule?"></a>
  <a href="docs/media/predator-console/contract/chapter-5.jpg"><img src="docs/media/predator-console/contract/chapter-5.jpg" width="32%" alt="Chapter 5 of the walkthrough, on sample records: Would you notice if nothing was down?"></a>
  <a href="docs/media/predator-console/contract/chapter-6.jpg"><img src="docs/media/predator-console/contract/chapter-6.jpg" width="32%" alt="Chapter 6 of the walkthrough, on sample records: How does a fix reach a site with no network?"></a>
  <br><sub>4 · 2:37 &nbsp; / &nbsp; 5 · 3:54 &nbsp; / &nbsp; 6 · 4:34</sub>
</p>

- **Retest and verification.** See why a late pass leaves the finding open, then check the evidence offline.

<p align="center">
  <a href="docs/media/predator-console/contract/chapter-7.jpg"><img src="docs/media/predator-console/contract/chapter-7.jpg" width="32%" alt="Chapter 7 of the walkthrough, on sample records: A pass arrives. Does it describe the system now?"></a>
  <a href="docs/media/predator-console/contract/chapter-8.jpg"><img src="docs/media/predator-console/contract/chapter-8.jpg" width="32%" alt="Chapter 8 of the walkthrough, on sample records: Will it tell me the truth when a pass looks good?"></a>
  <a href="docs/media/predator-console/contract/chapter-9.jpg"><img src="docs/media/predator-console/contract/chapter-9.jpg" width="32%" alt="Chapter 9 of the walkthrough, on sample records: Can my own people check this without you?"></a>
  <br><sub>7 · 5:07 &nbsp; / &nbsp; 8 · 5:50 &nbsp; / &nbsp; 9 · 6:39</sub>
</p>

</details>

<a id="one-working-day-on-one-screen"></a><a id="console-features"></a>

#### What the Console shows

- **Operator control.** The Console shows the operator, scope and permitted actions across R4D, BLU4 and ATL4S. Changes require a local signature.
- **Approval checks.** In a scripted trial, only the approved request wrote a file. Denial, timeout and signer failure blocked the write. Live model chat remains untested. [Trial records](docs/research/console-approvals-v1.md) · [Approvals clip](docs/media/predator-console/r4d-approvals.gif)
- **Decision history.** Trace a decision to the signed observation and journal entries available at the time. Later evidence stays visible without changing the original record.
- **Missing approvals.** In a trial, a re-signed [mission pack](docs/research/mission-pack-v1.md) passed its integrity check. Comparing it with a separately retained list of required records exposed the missing approval.
- **Next steps.** The [Next tab](docs/media/predator-console/r4d-next.gif) suggests up to five registered runs and starts none automatically. Its ranking has been tested on samples.
- **Systems timeline.** Review scheduled checks and follow an incident from the first observation through recovery review.
  - Open the supporting record to check its source, scope and freshness. Viewing the timeline grants no approval.
- **Review workbench.** Open the workbench with `Ctrl+K` or `Cmd+K`.
  - Preview a local JSON draft to see counts of findings, evidence references, timeline entries and publication blockers.
  - In the offline review environment, with an authorized session, inspect a recorded observation, attach the result to a case and preview a report.

<a id="investigations-and-reports"></a>

### Investigations and reports

Keep one case from the first note to a signed report that a reviewer can check without Aether. Aether tested these tools with synthetic records.

<p align="center">
  <a href="docs/media/predator-console/r4d-case-notebook.mp4"><img src="docs/media/predator-console/r4d-case-notebook.gif" width="960" alt="A 49-second walkthrough of one synthetic case. Notes, a question and a hypothesis are saved as revisions with their evidence, and a model suggestion stays marked unverified. A finding with a conflicting observation cannot be confirmed. It moves from draft to awaiting retest, is refused resolution without recovery evidence, resolves once independent retest evidence is attached, and is later reopened while revision 20 still reads resolved. A signed archive opens read-only at that revision and flags evidence that has since expired. Twelve report designs are shown, with PDF, HTML, Markdown and JSON exports and the checks that hold a release. The signed report verifies offline, then fails after a byte, the expected revision, the policy, an original or the signer is changed."></a><br>
  <sub>Drawn from the review modules' output on a synthetic case with a lab key. It is not a recording of the Console.</sub>
</p>

- **Case notebook.** Keep notes, questions and hypotheses with the evidence available at each revision.
  - Link supporting and conflicting observations to a finding. Keep model suggestions marked as unverified.
  - Compare revisions or open a signed, read-only archive at an earlier cutoff. Flag evidence that is no longer available.
- **Finding review.** Track a finding from draft through review, remediation and retest.
  - Record the affected asset, expected and observed behavior, impact, severity, owner and recommended action.
  - Require independent recovery evidence before resolution. Reopen a finding without losing the original decision.
  - The states are draft, review, confirmed, proposed, applied, awaiting retest and resolved. A finding with a conflicting observation linked cannot be confirmed.
- **Report drafts.** Choose from 12 designs covering executive summaries, technical assessments, incident response, retests and evidence appendices.
  - Export PDF, DOCX, HTML, Markdown or JSON. Check required sections, duplicate findings, unresolved placeholders and evidence references before release.
  - Verify a signed report offline against the expected case revision, disclosure policy, exported files and retained originals.
  - The check fails if one byte of a file changes, or if the expected revision, the policy, a retained original or the signer differs.
- **Control references.** Each finding and each passed check in a mission report names the NIST SP 800-171 requirement it is evidence for.
  - Requirements use Rev 2 numbers, the revision CMMC Level 2 assesses against, with the Rev 3 number alongside where one exists.
  - An item with no matching requirement is listed as unmapped. The report gives no score and does not state that a requirement is met.
  - Aether drafted the mapping and tested it on synthetic reports. An assessor has not reviewed it.

<a id="enterprise-security"></a>

### Enterprise security

R4D checks owner-approved exports and software artifacts offline. Aether tested these checks with synthetic records. Native execution and automatic integration across Predator remain unverified.

The directory, release, database, cloud and smart-card checks each give one of three answers: it matches, it differs, or the check cannot tell. A stale or incomplete export always gives the third and is never reported as healthy.

<p align="center">
  <a href="docs/media/predator-console/enterprise-checks.mp4"><img src="docs/media/predator-console/enterprise-checks.gif" width="960" alt="A 52-second walkthrough. Five Console screens on fixture data show the operator, scope and permitted actions, a hold answered with the operator's key, a decision page, the Next runs tab and one system's activity timeline. Then offline checks on synthetic records: Active Directory, smart cards and AWS each show a clean result, drift, and a stale or partial export reading unknown; Azure DevOps, source code and Linux binaries follow one approved revision and locate a changed binary to its section; SQL Server leaves the result open when audit evidence is missing. Evidence tools decode values locally, compare artifacts with a signed manifest and show which guidance is current."></a><br>
  <sub>Console screens show fixture data. Check results come from running each check on synthetic records. PowerShell and scheduled reassessment were not run for this recording.</sub>
</p>

- **Active Directory.** Compare directory settings with the owner’s approved baseline.
  - Identify changes to privileged group membership, permissions and delegated access.
  - Check Kerberos policy, domain trusts and Group Policy hashes. Flag incomplete or stale exports.
- **Azure DevOps.** Trace an approved source revision through build and deployment records.
  - Check branch protections, required reviewers and pipeline approvals.
  - Review service account roles, service connection owners and variable protection settings without recording secret values.
- **SQL Server.** Review sanitized configuration exports without connecting to the database.
  - Compare administrator privileges, linked-server relationships and scoped SCCM roles.
  - Check authentication, auditing, database encryption and encrypted connections. Missing audit evidence leaves the result open.

  <p align="center" id="sql-server-clip">
    <a href="docs/media/predator-console/sql-audit-watch.mp4"><img src="docs/media/predator-console/sql-audit-watch.gif" width="960" alt="A 48-second walkthrough on synthetic exports. One sanitized SQL Server export is compared with the owner's baseline with no database connection, login test or query, and ten settings match. Eight kinds of change are each named as drift, and seven kinds of missing, stale or malformed export get no verdict. Then the watchdog sees audit logging switched off and offers one repair limited to auditing. An approval signed with the wrong key is refused, the owner signs, and reusing the approval makes no second change. An independent observer signs the before and after readings, both services are still healthy and the incident closes as confirmed. Ten cases with incomplete proof stay pending."></a><br>
    <sub>Synthetic exports and test keys, run through the review and watchdog code: 24 review cases and 37 watchdog cases. The repair is simulated; no database or repair tool was connected. A settings export cannot show whether data was taken.</sub>
  </p>

- **Linux binaries.** Inspect 32-bit and 64-bit ELF files in either byte order without running them.
  - Identify x86, x86-64, ARM, ARM64, RISC-V, MIPS and PowerPC builds. Read the GNU build ID, declared dependencies and embedded resources.
  - Compare file and section hashes with a signed inventory. Flag changes that weaken the security settings required for an approved release.
  - In the synthetic sample, a changed embedded resource was located to the `.rodata` section.
- **AWS.** Review sanitized cloud inventories one account and region at a time.
  - Compare IAM grants, trust relationships and resource dependencies with owner policy. Review administrative changes alongside CloudTrail coverage.
  - Check storage, encryption, logging and backup settings. Compare S3 public access controls with literal values in Terraform or CloudFormation exports.
- **Source code.** Search an approved repository snapshot at a specific commit.
  - Find files by name or directory and trace Python definitions, calls and imports to individual lines.
  - Compare revisions and flag changes outside the approved set. Reuse analysis for unchanged files.
- **PowerShell.** Inspect a script’s syntax and structure without running it.
  - Review declared functions, parameters and module references. Compare the script hash with the approved revision.
- **Smart cards.** Review signed PIV and CAC observations from an enrolled reader offline.
  - Check certificate validity, trust and revocation. Distinguish proof of key control from the reported origin of the key and evidence of a successful sign-in.
- **Assessment planning.** Choose from 12 profiles and check which tools and environments can support the work.
  - Check signed P-BOX inventories against the requirements for ten container profiles before scheduling a lab.
  - Track completed checks, available evidence and policy compliance separately. A check can finish while proof of a fix is still missing.
- **Scheduled reassessment.** Opt in to periodic checks or repeat an assessment when new evidence arrives, maintenance ends or a repair is recorded.
  - Combine duplicate triggers and resume pending work after restart. If publication is uncertain, check the journal before retrying.
  - Recheck owner authorization before dispatch and honor revocation and operator stop requests.

#### Binary & Diagnostics

The Console groups software and application evidence into 11 sections. Aether tested the workspace with sample records in desktop and mobile browser layouts.

<p align="center">
  <a href="docs/media/predator-console/binary-diagnostics.mp4"><img src="docs/media/predator-console/binary-diagnostics.gif" width="960" alt="A 47-second walkthrough on sample records. The Binary and Diagnostics panel lists its 11 sections. One build is described from its records without being run: format, architecture, version and hashes, with headers and advisories marked as not included. Five readings of one application follow in order: a healthy baseline, a first failure where the configuration changed, the same failure again, a corrected version and a restart. The link to the change is marked suspected. A structured record is read field by field with a profile while the original is kept. Then one fix with three endings: verified recovery when an observer sees the fixed version running, and unconfirmed when the old version is still running or two observers disagree. The panel has no authority to close a case."></a><br>
  <sub>Sample records, read through the panel’s own review code on a development build. One frame is the panel itself; the rest redraws its output. No deployed sensors, and nothing was executed.</sub>
</p>

- **Software details.** Review the build, security settings and dependencies alongside the approved release.
  - Use seven profiles to read structured records field by field. Keep the original evidence available for comparison.
- **Application history.** Compare the last healthy observation with the first failure and the state after restart.
  - Trace recurring failures to the affected application version. See where independent observations disagree or where a report is missing.
- **Recovery review.** Open the lab results, proposed correction and supporting evidence together.
  - Check whether the application loaded the approved version and resumed the work users depend on.

<a id="evidence-tools"></a>

#### Evidence tools

- **Recorded data.** Inspect JSON and XML, classify text and binary inputs, and normalize Unicode and timestamps.
  - Decode Base64, hexadecimal and URL-encoded values locally. Keep the original evidence intact and raw decoded text out of previews.
- **Integrity checks.** Compare SHA-256 and SHA-512 digests with a signed manifest.
  - Identify missing, changed and duplicate artifacts. Trace each transformation to its input and output digests.
- **Technical references.** Search signed offline guidance by topic and title.
  - See which revisions are current, stale, superseded or in conflict.

<a id="engineering-and-operator-tools"></a>

### Operator tools and coordination

<a id="clean-worktrees-and-unlimited-context"></a>
<a id="predator-rc-browser-views-and-ctf-work"></a>

<a id="the-private-cli-around-it"></a>

- **Predator’s private CLI** ties each task to an approved mission, source revision, workspace and evidence pool.
- **Predator RC** lets an operator watch an approved session, take over and hand it back. RC is in private preview.

<a id="codepro-and-system-2"></a>
<a id="the-operator-workspace"></a>
<a id="predator-features"></a>

- **CodePro** assigns work within the approved scope. UCL gives each model the relevant mission records.
- **System-2** brings workers’ claims, sources and open questions into [one shared record](docs/research/quantum-comm-ops.md#system2-evidence-accounting).

<a id="agentpool-circuitpool-and-protocol-1"></a><a id="genpool"></a>

- **AgentPool** coordinates workers and collects evidence for the approved mission.
- **CircuitPool** saves verified procedures with their sources and checks that the conditions still hold before replay.
  - Keep successful recoveries alongside failed attempts. Give less weight to procedures that caused regressions.
  - Check that a procedure fits the current application, remains qualified and has current authorization. Each new repair needs its own approval.
- **GenPool** plans training and independent evaluation from approved evidence. Its opt-in [Research Director](#genpool-research) turns lab findings into follow-up experiments. [Training Studio](#training-studio) handles separately approved local training.
- **Protocol 1** can send a case to JEV for an advisory review. A test on the software determines the result.

<a id="ucl"></a>

<a id="ucl--model-agnostic-context-and-memory"></a>

### Model-agnostic context and memory · UCL

Unlimited Context (UCL) is Aether’s open-source memory system. It saves mission records with their sources so another session or model can continue the investigation. R4D supports multiple providers and self-hosted models. Each run stays within its approved scope.

[Unlimited Context and local setup](https://github.com/AetherAi4/Unlimited-Context-LLM) · [Memory handling and safety](https://github.com/AetherAi4/Unlimited-Context-LLM/blob/main/SAFETY.md)

<a id="agent-browser-and-http"></a>

### [Agent Browser](https://github.com/AetherAi4/agent-browser) and HTTP

<p align="center">
  <a href="https://github.com/AetherAi4/agent-browser"><img src="docs/assets/agent-browser-readme-badge.png" height="144" alt="Open the Agent Browser repository"></a>
</p>

- **Shared browser.** Agent Browser is Aether’s open-source, self-hosted tool for sharing a Chrome session. In the [recorded demo](https://github.com/AetherAi4/agent-browser#readme), the operator takes over for two-factor authentication and returns control. [MCP integration](https://github.com/AetherAi4/agent-browser/blob/main/docs/MCP.md)
- **Direct service checks.** HTTP shows how a service responds. In the [route pilot](docs/research/blu4-route-hold-demo.md), an independent HTTPS check confirmed application health while AntiFlock checked the network route.
- **Publication review.** Compare a page’s recorded HTTP response and rendered browser view with the approved release.
  - Track changes to scripts, assets and third-party integrations. Keep the two observations separate so reviewers can see where they disagree.
- **Application retests.** Compare the same customer task before and after a release.
  - In a local checkout test, a browser followed the order through confirmation while HTTP checks measured service availability separately. This helps explain how a site can respond while checkout still fails.

<a id="p-box-htb-training"></a><a id="p-box"></a>
<a id="disposable-pwnbox-for-autonomous-missions"></a>
<a id="p-box-predators-disposable-linux-vm"></a>

<a id="p-box-and-local-p-box--disposable-linux-vms"></a>

### Disposable Linux VMs · P-BOX and Local P-BOX

<p align="center">
  <a href="docs/assets/predator-pbox-logo.jpg"><img src="docs/assets/predator-pbox-logo.jpg" width="300" alt="Predator P-BOX"></a>
</p>

**Choose where your Linux desktop runs.** Open a disposable VM on a private server or your workstation. Use it for authorized engagements, training or research. Discard the writable disk when you finish.

[Private server](#external-p-box) · [Ghostlink demo](#ghostlink-p-box) · [Local desktop](#local-p-box) · [Defensive verification](#p-box-verification) · [Training records](#hack-the-box-modules-and-demos)

<a id="external-p-box"></a>

#### P-BOX VM · Private server or VPS

<a id="ghostlink-p-box"></a><a id="training-evidence--p-box-in-use"></a>

##### HTB Ghostlink · External P-BOX mission

Watch Predator’s Linux desktop on Aether’s private server during a Hack The Box training mission.

*The recording below includes challenge spoilers and visible lab command history.*

<p align="center">
  <a href="docs/htb/machines/ghostlink/README.md"><img src="docs/htb/machines/ghostlink/Ghostlink-VM-Predator-final-replay.gif" width="960" alt="P-BOX in action: guest recording from Predator's GLM-5.3 Ghostlink mission, with blank browser-loading frames removed."></a><br>
  <sub>External P-BOX · Live session recording · GLM-5.3 · 670 recorded guest frames · <a href="docs/htb/machines/ghostlink/README.md">Ghostlink evidence and execution roles</a></sub>
</p>

<details>
<summary><strong>About this recording</strong></summary>

- **[Frame provenance](docs/htb/machines/ghostlink/replay-provenance.json).** The replay contains 670 recorded frames at 1600 × 920. Blank browser loads were removed.
- **[Operator roles](docs/htb/machines/ghostlink/README.md).** GLM-5.3 assisted with research. The operator completed the final challenge-file reads after recording stopped.
- **[HTB Pwnbox](https://help.hackthebox.com/en/articles/5185608-introduction-to-pwnbox).** The browser experience is similar. This recording shows Predator’s own VM.

</details>

**Manage the external VM**

- **Prepare the workspace.** Agree on the approved work, session length and evidence to keep. Configure the private server or VPS.
- **Supervise a session.** Confirm the VM, use the desktop directly or watch an approved mission. Take control, hand it back or stop.
- **End the session.** The service removes the guest disk when the session ends or expires.

<p align="center">
  <a href="docs/media/pbox-external.png"><img src="docs/media/pbox-external.png" width="960" alt="Predator's external P-BOX VM showing the Linux desktop, shell tab, guest identity and operator controls."></a><br>
  <sub>External P-BOX on Aether’s private server · Desktop frame from the <a href="docs/htb/machines/ghostlink/README.md">published training recording</a></sub>
</p>

<a id="local-p-box"></a>

#### Local P-BOX VM · Launch from Systems

On a configured Linux/KVM workstation, choose **Systems → Launch P-BOX**. A separate desktop opens. Try an application change, compare behavior or rehearse a repair in a fresh guest.

<p align="center">
  <a href="docs/media/pbox-local-demo.gif"><img src="docs/media/pbox-local-demo.gif" width="900" alt="Launch Local P-BOX from Systems, open Shell, list the files, read a sample briefing, then close the viewer and return to the running VM."></a><br>
  <sub>Local P-BOX · Recorded Console and viewer with a simulated guest · 13 seconds · <a href="docs/media/pbox-systems.png">Systems screenshot</a> · <a href="docs/media/pbox-local.png">Desktop and evidence panel</a></sub>
</p>

- **Resume your work.** Close the window to disconnect. Choose **Open desktop** to return to the same running VM.
- **Manage the session.** Check time remaining, CPU and memory use. Extend the session from Systems.
- **Start fresh.** Choose **Destroy P-BOX**. The manager verifies cleanup before reusing the workspace.

#### Build your own lab

Start with a question your team needs to answer. Can customers still check out after a policy change? Is the supplier’s approved build running after a restart? Can you restore every required record from a backup?

<p align="center">
  <a href="docs/media/pbox-studio/build-your-own-lab.mp4"><img src="docs/media/pbox-studio/build-your-own-lab.gif" width="960" alt="A 64-second recording of the Studio on a local workstation. The home screen asks what you need to check. A small online shop is drawn in the Lab Builder as eight parts with their order and limits, then saved as a versioned blueprint. The Templates page shows starting points including a database restore, a supplier update, a restricted site ledger and a disconnected audit-logging repair, plus 36 exercises. Experiment Studio then rehearses three cases after a person approves: a good change passes with a browser checkout and a separate HTTP check agreeing, a bad change fails because checkout is blocked while the site still answers 200, and a run with no independent observer is marked missing evidence. Each lab is confirmed cleaned up and the evidence can be reopened."></a><br>
  <sub>Recorded from the Studio paired with a local fixture manager: a sample shop on loopback with simulated parts. The red outlines and the caption strip were added afterwards.</sub>
</p>

- **Environment Studio.** Choose from 12 templates and 36 defensive exercises, or design a custom lab.
  - Connect components, review permissions and resource needs, then save a versioned blueprint.
  - Reopen a saved setup, restore an earlier configuration or replay an exercise.
- **Experiment Studio.** Define what must keep working and review the checks before a run.
  - Compare the original setup with a proposed change. Check the browser journey, HTTP responses and neighboring services separately.
  - Schedule a repeat check, suppress duplicate requests and reopen signed evidence. An interrupted run stays unresolved until the outcome can be verified.
- **[GenPool Research Director](#genpool-research).** Review follow-up questions from signed experiments and approve a bounded campaign in the local checkout lab.
- **Session controls.** Pause at a checkpoint, resume an approved session or cancel the exercise.
  - In simulated sessions, the lab stopped and released its reservation when approval expired, the owner revoked access or the operator stopped the run.

Aether tested these workflows with local applications and simulated resources. Multi-machine setup and independent cleanup verification on customer equipment remain unverified.

#### Creator Studio

Turn a saved lab into a private lesson. For example, ask a learner to explain why a website passes its health check while checkout fails, then identify the evidence that supports their answer.

- **Lesson authoring.** Choose from 14 original defensive exercises or write a guided lesson. Preview the learner’s view, recover earlier drafts and freeze a revision for use in a course.
- **Assignments and assessment.** Organize lessons in a private catalog, set practice windows and review scores. The instructor can compare a learner’s first decision with later attempts and the evidence they cited.
- **Offline practice.** Prepare signed lesson exports, offline workbooks and printable PDFs. Sending reviewed practice to [Training Studio](#training-studio) requires separate consent.

The local preview uses one operator and simulated participants. Authenticated multi-user classrooms and external learning platform imports remain unverified.

#### Portable labs

**In review.** The portable lab preview lets a team move a saved exercise between local workspaces.

- **Package a lab.** Choose from five package profiles. Review the components and intended recipient, then sign and download a `.pbox` file.
  - Prepare a Git directory, an OCI artifact or a restricted container export. Review what each format can preserve.
- **Inspect before import.** Check the publisher, signature, recipient and expected revision before opening the package as a new design. Running, sharing and training each require separate approval.
- **Manage transfers.** Keep packages in a private registry, recover interrupted transfers and revoke future access. Revocation cannot recall copies already downloaded.

Aether tested local transfers with synthetic data. Native VM and container execution and disconnected delivery under customer-controlled keys remain unverified.

<a id="p-box-verification"></a>

#### Defensive verification for national security programs

A repair at a disconnected site should leave a record that outlasts the VM. Retain the signed approval, a description of the change, independent test results and any rollback record.

- **Signed approvals.** See who authorized the work, which environment they approved and when permission expires.
- **Resource limits.** The environment broker schedules checks within the approved CPU and memory limits.
- **Signed R4D checks.** The defensive runner binds an approved audit-logging check to one environment request. It rechecks permission during the run and requests shutdown if authority expires.
- **Repair tests under owner authority.** The owner signs for the exact repair plan a test environment will exercise. The broker stops the test if that grant is revoked or no independent observer is present.
- **Linux/KVM isolation.** The opt-in provider separates supervision from observation. The broker keeps resources reserved until it can verify disposal of the exact VM.
- **Defensive lab profiles.** Use the [Lab Builder](#build-your-own-lab) to rehearse audit logging, service recovery and rollback before a field exercise.
- **Mission review.** Use R4D and Tasks to compare the approved plan with what ran and where.
- **Decision replay.** In Crucible, replay a decision without one observation. Follow the original evidence in Memory.
- **Offline deployment.** Plan installation and rollback without network access. The customer decides who holds and reviews the evidence.
- **Evidence selection.** Nano and CFC research compares ways to choose the next check. Independent evaluation is pending.
- **Repair rehearsals.** Test SQL audit changes and software replacements in simulated P-BOX sessions.
  - Compare service health before and after each change, test rollback and verify signed cleanup records.
  - Quarantine the test slot when cleanup remains unverified. A rehearsal report grants no delivery authority.

**Evidence and limits**

- Aether recorded [three live service cutovers in P-BOX](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box) and a [separate ATL4S offline repair trial](#atlas-delivery).
- P-BOX tests exercised the defensive runner and broker in simulated environments. Native Linux/KVM qualification and independent customer replay remain pending.

[Discuss a defensive evaluation](#access-and-participation)

#### Research Grounds

- **Eight offline exercises** cover Linux applications, Windows policy records and software behavior.
  - Compare source code with a compiled Python artifact and check configuration consistency across platforms.
  - Each exercise fixes the input files, permitted evidence and time limits so reviewers can repeat the same task.
- **Ten PowerShell and Windows exercises** cover script comprehension, permissions, logging and service recovery.
  - Compare diagnoses under the same evidence budget and check how each reviewer handles conflicting observations.
- **Repair checks** test whether a proposed fix restored the expected behavior.
  - Preserve the first diagnosis and repair proposal, then check the outcome using independent observations and regression tests.
  - Keep the case open when the fault persists. Record uncertainty when observations disagree.
- **Application diagnostics** compare how reviewers interpret the same failure across releases.
  - Examine whether a correction restored checkout, whether a dependent service recovered and whether a rollback brought back the original behavior.

<a id="the-cli-crucible-and-the-research-loop"></a>
<a id="crucible-adaptive-modeling-and-quantum-depth"></a>

<a id="crucible-adaptive-quantum-threat-modeling"></a>

<a id="crucible--adaptive-quantum-threat-modeling"></a>

### Adaptive quantum threat modeling · Crucible

Crucible helps reviewers decide which check to run next. It records the source revision, the question under review and the tests that must keep passing as new evidence comes in.

<p align="center">
  <img src="docs/assets/crucible-lockpick.gif" width="960" alt="Illustrative Crucible lockpick diagram. A checkpoint holds verified evidence while candidate chains fan out. Modeled energy ranks tests; a native software receipt is required before a candidate can become a HIT. If configured, JEV gives advisory triage. Supported evidence and open obligations feed the next checkpoint, while the repair is validated separately. The four pins are schematic, not four executed workers."><br>
  <sub>One depth step of the loop, drawn as a lockpick. <a href="docs/assets/crucible-lockpick.svg">View the static diagram</a>.</sub>
</p>

The four pins illustrate the design. The number of checks varies by run. The [execution and evidence guide](docs/research/crucible-evidence-contract.md) explains how to distinguish a model recommendation, a manual review and a result verified on the software.

- **Investigation replay.** Attach software comparisons, browser observations and diagnostic records to the same case.
  - Reopen a lab investigation after restart and check that the draft still matches the evidence available at the original review.
- **Evidence review.** Follow the same checkpoint across Tasks, Crucible and Memory to see which observation supported a decision and whether a later rollback changed the current state.

<a id="crucible-fan-out-depth"></a>

<details>
<summary><strong>The lock, part by part</strong></summary>

<a id="the-lock-part-by-part"></a>

- **Checkpoint.** The tension wrench represents the evidence already collected, its sources, any signatures, passing tests and open questions. A manual checkpoint can be unsigned.
- **Candidates.** Each pin represents a possible explanation to test. The scoring model ranks the options. JEV can advise only when the run records its participation and cost.
- **Verification.** The click represents a test on the software itself. A confirmed result (HIT) requires a receipt. The record also keeps misses, contradictory evidence and inconclusive results.
- **Repair.** A confirmed issue needs a proposed fix and a regression test. The fix must pass its own check.

</details>

<details>
<summary><strong>What happens in one cycle</strong></summary>

<a id="what-happens-in-one-cycle"></a>

1. **Set the scope.** Fix the source revision, evidence and acceptance criteria.
2. **Propose alternatives.** Identify possible explanations or repairs.
3. **Rank the checks.** Record assumptions and constraints. Use a scoring model where one is available.
4. **Record the method.** Identify the solver used. Keep separate records for classical, simulated and quantum hardware runs.
5. **Verify the result.** Run the approved check on the software and retain its receipt, including negative or inconclusive outcomes.
6. **Update the record.** Carry verified evidence and open questions into the next checkpoint. Test repairs separately.

</details>

<a id="the-compounding-loop"></a>
<a id="the-compounding-loop-quantum-depth-over-ratchet-cycles"></a>

<details>
<summary><strong>Quantum depth: how cycles chain together</strong></summary>

#### Quantum depth

Each checkpoint records what the team learned and what the next step must address.

**C0 → Q1 → C1 → Q2 → C2 → Q3 → C3**

- **C** marks a saved evidence checkpoint.
- **Q** marks a quantum-method step. Only steps with execution records count toward depth.
- **Quantum depth** counts verified quantum-method steps that depend on earlier results. Circuit depth measures the circuit within a single step.

Crucible keeps earlier successes and failures visible. In the [CharLS study](docs/research/charls-q3.md), the third step addressed a repair left open at the second checkpoint. Protected tests improved from **16/24 to 24/24** with all earlier passes preserved.

[Product generations, research triggers and sources →](docs/research/generations.md)

</details>

<details>
<summary><strong>Methods, evidence, and current limits</strong></summary>

- **Ranking.** Quadratic unconstrained binary optimization (QUBO) scores possible checks. Software tests determine the result.
- **Execution.** CharLS and QPACK used circuit simulation. The [joint5 pilot](docs/research/ibm-fez-pilot.md) ran on hardware.
- **Advisory review.** A [JEV](https://docs.typesafe.ai/introduction) call requires an enabled, qualified stage and a record of its decision, usage and cost. JEV cannot close a case.
- **Custody.** Each continuation needs scope, budget and approval. Signing across multiple stages remains under validation.
- **Open questions.** These studies have yet to establish quantum advantage or a measurable JEV contribution.

</details>

<a id="research-sources"></a>
<a id="attack-chain-coverage"></a>

<a id="mitre-attck-chain-library"></a>

<a id="where-the-pins-come-from-the-attck-chain-library"></a>

### Attack-chain library

- **Current catalog.** V17 covers **426 research chains in 18 categories**. Each hypothesis needs separate verification. Most lack a calibrated scoring model.
- **Earlier map.** The October 2026 V16 figure shows **424** chains. It separates [MITRE ATT&CK tactics](https://attack.mitre.org/tactics/) from AI injection, [MCP](https://owasp.org/www-project-mcp-top-10/) and memory safety.

<p align="center">
  <img src="docs/assets/attack-buckets-v16.svg" width="960" alt="Predator research map: 424 source-bank chains, 15 MITRE ATT&amp;CK Enterprise tactic labels, 18 routing buckets, and separate Aether areas for AI injection, MCP Top 10, and memory-safety primitives. GX Gemini CLI, GLX GitLab Duo, and AX Anthropic SDK are case-family labels only."><br>
  <sub><a href="docs/assets/attack-buckets-v16.svg">Open the full-size research map</a> · GX, GLX, and AX are public case-family labels; no exploit steps are shown.</sub>
</p>

<details>
<summary><strong>What a chain contains, research mode, and the AX family</strong></summary>

- **Dependencies** show which earlier conditions each step requires.
- **Sources** let reviewers check the assumptions behind a proposed explanation.
- **Categories** group related cases for review.

<a id="research-mode-start-with-a-chain-follow-the-cves"></a>

**Research mode** uses these sources and CVE records to propose explanations and look for counterexamples. Reviewers must check the source and confirm the behavior on the software before recording a finding.

#### AX · Anthropic SDK

The [Anthropic research card](docs/assets/anthropic-sdk-crucible-private.svg) maps three local hypotheses to one trust boundary. The paths are independent. Vendor confirmation and deployed impact remain unestablished.

</details>

<a id="cve-research-catalog"></a>

### CVE catalog and database

- **Affected products.** Look up a CVE ID to see affected products and advisories from [CVE JSON 5.x](https://github.com/CVEProject/cvelistV5) records.
- **Risk context.** NVD adds technical detail. CISA’s Known Exploited Vulnerabilities catalog flags documented exploitation. FIRST’s EPSS estimates the likelihood of exploitation.
- **Review history.** Predator reads the shortlisted records before ranking them and logs which ones it reviewed.
- **Dependency review.** Compare CycloneDX 1.5 inventories with pinned OSV advisories for PyPI and npm.
  - Flag matching versions for review and retain signed exceptions or conflicting evidence alongside each finding.
  - Java coverage is limited to an offline Log4Shell exercise that distinguishes Log4j Core from API-only inventories.
- **Advisory history.** Reassess an inventory against signed offline vendor, CVE and OSV records.
  - Track revisions, withdrawals and superseded guidance. Flag conflicting assessments of the same advisory and request missing version evidence.
  - Search imported guidance across languages and trace each record to its source. Link relevant findings to MITRE ATT&CK techniques while keeping observed activity separate from research references.
- **Patch status.** Check whether an update applies to the software a team actually runs.
  - On Linux, account for fixes a vendor applied to an older release. On Windows, check whether an installed update took effect after restart.

<a id="cross-reference-in-research-mode-and-drive"></a>

**Drive** uses the evidence saved for the approved mission. Coverage depends on which records were imported and when.

<a id="nano-language-and-its-search-mechanics"></a>

<a id="nano--language-runtime-and-verification"></a>

<a id="nano--rules-search-and-replay"></a>

### [Nano × R4D](https://github.com/AetherAi4/Nano) · Search and verification

<p align="center">
  <a href="https://github.com/AetherAi4/Nano"><img src="docs/assets/nano-x-r4d.png" width="276" alt="Nano × R4D"></a>
</p>

Nano helps R4D choose what to check next. An independent verifier checks the results before the team reuses them.

- **Repeatable comparisons.** Two runs of 19 public examples produced identical records across five approaches to selecting evidence.
- **Candidate checks.** The evaluator rejects incomplete or incompatible selection rules before scoring. The reserved evaluation remains unscored and the current policy stays in place.

<a id="three-engines"></a><a id="the-three-engines-in-plain-words"></a><a id="how-nano-represents-a-stalled-case"></a>

[Engine 1 · Rank](#1-adaptive-energy-tokenizer) · [Engine 2 · Test](#2-classical-brute-force-engine) · [Engine 3 · Replay with Model 1](#3-reconstruction-and-replay)

<a id="1-adaptive-energy-tokenizer"></a>

#### Engine 1 · Adaptive energy tokenizer

- Turns a stalled task into a short list of options.
- Ranks options by estimated cost and updates the order after each trial.
- In 260 synthetic cases, a scripted reader needed about **2 attempts** versus **23** at random. Model 1’s results fell within the random range. [Study limits](#search-order)

<p align="center">
  <a href="docs/assets/engine-nano-tokenizer.svg"><img src="docs/assets/engine-nano-tokenizer.gif" width="760" alt="The Nano tokenizer ranks bounded candidates from a saved halt, updates the order from blind trial feedback, and stops at a verified hit. Open the static diagram."></a>
</p>

<a id="2-classical-brute-force-engine"></a>

#### Engine 2 · Classical search

- Tests candidates on a CPU until the verifier confirms a result or the budget runs out.
- In a separate test, checked **65,536 combinations** per block of 16 choices and cross-checked the winner. [Search results](#search-order)

<p align="center">
  <a href="docs/assets/engine-classical-search.svg"><img src="docs/assets/engine-classical-search.gif" width="760" alt="Classical search tests a candidate, uses blind feedback to continue within budget, and stops on independent verification or when it runs out of attempts. Open the static diagram."></a>
</p>

#### Choosing the next defensive check

- **Evidence selection.** Compare how well each strategy diagnoses an incident with up to four observations.
  - Replay the first decision across 60 synthetic cases covering identity, releases, SQL, Linux and Windows.
  - The candidate diagnosed 50 cases correctly versus 47 for the incumbent, but closed five cases incorrectly versus two. Predator kept the incumbent.
  - A larger replay used 546 cases across 14 fault types in identity, Entra ID, releases, SQL, Linux, Windows and dependencies. Each case took its verdict from the watchdog that would report it.
  - Both strategies diagnosed all 546 cases and closed none incorrectly. Every case kept its evidence within the first four observations, so the replay did not separate the two. Predator kept the incumbent.
- **Independent evaluation.** The evaluator preserves first results and skipped cases for replay. Reserved cases remain unscored.
- **Diagnostic research.** Compare a model’s choice of evidence with a fixed checklist and the current selection method.
  - Track correct diagnoses, cases closed in error and the cost of each observation. The development exercises included hints, so independent testing is still needed before changing the default.

<details>
<summary><strong>How Nano records and verifies a decision</strong></summary>

- The host supplies observations and enforces the owner’s rules.
- Nano records each proposed decision for replay. In the [route pilot](docs/research/blu3-watchdog-validation.md), Nano proposed a hold and the receiver applied local policy.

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

[Language reference](https://github.com/AetherAi4/Nano/blob/main/docs/language.md) · [Run receipts](https://github.com/AetherAi4/Nano/blob/main/docs/receipts.md)

</details>

<a id="defensive-swarm-and-watchdog"></a>
<a id="blu4--autonomous-defense-and-incident-response"></a>
<a id="blu4--defense-and-incident-response"></a>

## Defense and incident response · BLU4

<p align="center"><img src="docs/assets/blu4-banner.png" width="960" alt=""></p>

BLU4 combines signed observations to decide whether an owner-approved response is warranted. Each incident records the trigger, action and recovery checks for offline review.

<p align="center">
  <a href="docs/media/blu4-console/blu4-one-incident.mp4"><img src="docs/media/blu4-console/blu4-one-incident.gif" width="960" alt="A 58-second walkthrough of the published sample incident on web-01. The owner first signs what BLU4 may do alone and for how long. One sensor fires and one source is slowed, then tarpitted, each confirmed by independent evidence, while a route sensor that goes blind for 50 seconds is recorded as a gap. Scrambler moves the service to a clean backend and freezes the old one. The service-wide hold comes only when edge and host sensors both report. Every action expires and the service returns to its original backend. The public offline verifier returns 28 of 28 lines verified and Verdict PASS, and all 15 altered copies fail. Three Console screens on fixture data show lost visibility, what may act without a person, and an unknown status."></a><br>
  <sub>Timeline rows are the public verifier's output on the <a href="tools/blu4-incident-vectors/valid/bundle.json">sample incident</a>, shortened to fit. Console screens show fixture data. The Active Directory watchdog was not run for this recording.</sub>
</p>

<a id="the-blu4-loop"></a>
<a id="how-blu4-makes-a-decision"></a>
<a id="what-blu4-can-watch"></a>

- **Coverage.** [Sensors](docs/research/blu4-sensor-kit-v1.md) report on routes, web traffic, hosts and tool calls. A silent sensor leaves a visible gap.
- **Approval.** New rules start in observation mode. The owner [sets the scope and duration](docs/research/blu4-promotion-ladder-v1.md) of any action. In the [sample incident](tools/blu4-incident-vectors/valid/bundle.json), each standing permission allows at most 20 uses a day, 900 seconds each.
- **Corroboration.** A [service-wide hold](docs/research/blu4-contract-v1.md) requires agreement from two independent types of sensor. In the sample incident, the hold followed reports from an edge sensor and a host sensor.

**Windows security review** uses sanitized records and signed reports offline.

- **Authentication and services.** Review Windows authentication and service records against owner policy.
  - Check legacy NTLM use, DCOM settings and whether an approved exception still applies.
  - Compare WebClient startup and running states with policy. Review WebDAV policy separately.
- **Runtime integrity.** Compare signed application reports with the approved software revision.
  - Check the installed file hash, loaded components and authorized instrumentation for the same application.
  - Flag stale reports and missing observations so reviewers can see which checks remain unresolved.

### Enterprise watchdogs

BLU4 can reassess approved records on a schedule or after an event. Aether tested these opt-in workflows offline with synthetic evidence. A configuration change alone cannot trigger containment.

- **Active Directory.** Trace changes to privileged access and directory policy.
  - Match group membership and delegation changes to approved maintenance and flag expired exceptions.
  - Track changes to Kerberos, Group Policy, domain trusts and certificate authority settings.
- **Microsoft Entra ID and Microsoft 365.** Compare a sanitized tenant export with the baseline the owner approved.
  - Review privileged role assignments, conditional access policies, app registrations, consent grants and guest access.
  - Recognize a change made inside an approved maintenance window and flag it once the window lapses.
  - The reader refuses an export that carries a mail name, a domain or an address. It connects to no tenant.
- **Software supply chain.** Follow an Azure DevOps release from source revision to deployment approval.
  - Flag weaker branch protections and changes to reviewer requirements, service connection owners or variable protections.
  - Check the build against its release manifest and request independent confirmation of its origin.
- **SQL Server.** Track changes to auditing, authentication, encryption and administrative access.
  - Compare role assignments, linked servers and SCCM permissions with approved changes.
  - Request a fresh export when evidence expires. If required auditing is disabled, prepare a restoration proposal for review.
  - [Watch one audit setting go off, get corrected and be confirmed](#sql-server-clip) on synthetic exports.
- **Linux software integrity.** Compare an installed executable with its approved release.
  - Locate changed sections and check the build ID and declared dependencies.
  - Compare the file with signed runtime observations to see which version loaded after restart.
  - Take one read-only export from a host. The check compares the installed program with the binary inside the vendor package the owner confirmed and never runs it.
  - The export leaves out configuration, logs, credentials and addresses. It includes a CycloneDX 1.5 inventory of the Predator install.
  - The signed result verifies offline in the Python, Node and browser verifiers. Aether rehearsed this on a recorded export and on an NGINX package in a container. A run on an owned host is pending.
- **Application health.** Match signed reports to the application and version under review.
  - Flag a pending restart or a mismatch between installed and running versions. Flag conflicting reports for review and reopen the incident if the failure returns.
- **Cloud monitoring.** Schedule AWS export reviews and follow changes within the same account and region.
  - Review administrative events alongside policy differences and request independent confirmation of a correction.
- **Source and release monitoring.** Connect a repository revision to its build, dependency inventory, deployed artifact and publication records.
  - Track redacted scanner findings and check for independent removal and rotation evidence when credentials are affected.
- **Dependency review.** Check a software inventory against pinned vulnerability advisories.
  - Cover Maven and Go modules alongside Python and npm packages. A match is a candidate for review, not a verdict.
  - Keep Log4j Core apart from the API-only package. A version the comparison cannot order stays unknown.
- **Windows policy monitoring.** Compare PowerShell and Windows configuration snapshots after maintenance or restart.
  - Correlate sanitized activity with approved changes and flag unresolved differences in services, permissions and startup settings.
- **Incident history.** Connect related observations across enterprise checks and Windows runtime reports.
  - Match authenticated records to the same asset and revision. Repeated copies count as one source.
  - Keep conflicting observations visible, request missing evidence within budget and reopen recurring incidents.

<a id="web-policy-review"></a>

### Web protection policy review

- **Test changes before rollout.** Check whether a proposed rule blocks legitimate customer activity or disrupts a service that should stay available.
  - Compare browser results with direct service checks. Verify that maintenance restrictions still apply and neighboring pages remain reachable.
- **Review the decision.** In a local P-BOX exercise, the existing policy allowed two of three customer tasks. An incorrect change allowed only one, so BLU4 rejected it.
  - A revised policy allowed all three tasks, including checkout. It remained under review. Restoring the original configuration reproduced the original result.

The exercise used a local website and simulated authorization. Live firewall integration and independent deployment verification remain unverified.

[AntiFlock × BLU4](#antiflock) · [Scrambler × BLU4](#scrambler) · [Recovery demo](#blu4-suite-demonstration) · [Check a record](#checking-a-blu4-record-yourself)

<a id="antiflock"></a><a id="antiflock--signed-route-observations"></a>

<a id="antiflock--blu4--signed-route-observations"></a>

### Signed route observations · AntiFlock × BLU4

<p align="center">
  <a href="https://github.com/AetherAi4/AntiFlock"><img src="docs/assets/antiflock-readme-badge.png" height="144" alt="Open the AntiFlock repository"></a>
</p>

- **Check the route.** AntiFlock records the interface and gateway Linux selected. It can also read Tailscale or Headscale peer information. [Simulated demo](https://github.com/AetherAi4/AntiFlock#run-the-demo)
- **Explain a hold.** BLU4 compares signed route records with owner policy and independent host or edge observations. [Decision rules](docs/research/blu4-contract-v1.md)
- **Verify recovery.** In a [Gen3 test](docs/research/blu4-route-hold-demo.md), HTTPS returned `204` despite a gateway mismatch. The hold survived restart until fresh approval, a matching route and a new HTTPS check arrived. [Separate P-BOX trial](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box)

<a id="scrambler"></a>
<a id="blu4-automatic-response"></a>
<a id="automatic-response-within-limits-the-owner-signs"></a>

<a id="scrambler--moving-target-defense"></a>

<a id="scrambler--blu4--moving-target-defense"></a>

### Moving target defense · Scrambler × BLU4

<p align="center">
  <a href="docs/assets/scrambler-logo.jpg"><img src="docs/assets/scrambler-logo.jpg" width="320" alt="Scrambler’s blue S formed from network nodes and terminal characters."></a>
</p>

- **Move a service.** Scrambler can change the public entry point or switch to an approved replacement backend. The previous backend remains available for review. Clients using a cached address may temporarily lose access. [How movement works](docs/research/blu4-evidence-jump-v1.md)
- **Confirm the destination.** In [three live NGINX switches](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box) on an Aether-owned P-BOX, AntiFlock signed the route and a separate HTTPS check confirmed the backend.
- **Restore service.** BLU4 can request [traffic pacing or safe mode](docs/research/blu4-graduated-response-v1.md) within the owner’s policy. In the [rehearsal](docs/media/blu4-suite/README.md), fresh checks supported a return to the original backend.

<a id="blu4-suite-demonstration"></a>
<a id="recorded-blu3-pilots"></a>
<a id="the-blu4-suite-end-to-end"></a>
<a id="what-has-and-has-not-been-proven"></a>
<a id="what-blu4-does-not-do-yet"></a>

### Recorded response and recovery

[![BLU4 switches a web service to safe mode, records recovery, and verifies the incident.](docs/media/blu4-suite/blu4-suite.gif)](docs/media/blu4-suite/README.md)

- **402 of 402 requests completed** in a Linux container rehearsal. Twenty needed one retry.
- **Test conditions.** NGINX and Scrambler ran with local clients and a simulated route sensor. Production enrollment and rule promotion are pending. [Transcript](docs/media/blu4-suite/README.md)

**BLU4 service recovery tests** used a simulated service and signed client observations.

- **Customer-visible recovery.** A client opens the service, retrieves an item summary and checks the returned value over time. A healthy front page alone cannot establish recovery.
- **Neighbor health.** Paired runs compare the same fault with response enabled and disabled while monitoring a second service.
- **Rollback and recurrence.** All 30 pairs matched the expected outcomes, including a later outage and a failed rollback. Native service qualification is pending.

<a id="what-an-operator-sees"></a>
<a id="the-blu4-console"></a>
<a id="blu4-console"></a>

- **[Read-only Console](docs/media/blu4-console/walkthrough.gif).** Inspect the evidence behind a decision and when the receiver last responded. Signed test records show why a past switch alone cannot confirm the current backend. [Decision explanations](docs/research/blu4-why-v1.md)

<a id="offense-feeds-defense"></a>
<a id="proposed-response-architecture"></a>

- **[Regression checks](docs/research/r4d-findings-v1.md).** BLU4 can use R4D findings to measure detection and false holds on clean traffic. [Range scorecard](docs/research/blu4-range-scoreboard-format.md)

[BLU4 and AntiFlock backend benchmarks](#blu4-and-antiflock-backend-benchmarks) compare evidence ordering, repeated Console reads and decision recording.

### Checking a BLU4 record yourself

1. Download the [offline HTML verifier](packages/predator-verify-web/predator-verify.html) and open it locally.
2. Drop the synthetic [incident bundle](tools/blu4-incident-vectors/valid/bundle.json) and its published [test keys](tools/blu4-incident-vectors/trust.json) onto the page. The expected result is a timeline of 28 verified records and `Verdict PASS`.
3. Replace the bundle with an [altered sample](tools/blu4-incident-vectors/refusals/). The verifier flags the affected record and returns `FAIL`. All 15 published altered samples fail.

From a terminal, after [installing the verifier](packages/README.md):

```sh
predator-verify blu4-incident tools/blu4-incident-vectors/valid/bundle.json --trust tools/blu4-incident-vectors/trust.json
```

A pass verifies the signatures under the supplied keys, the chain of records, and each action's authorization. Classifying the underlying traffic requires independent evidence. [Verifier packages](packages/README.md) · [Incident bundle format](docs/research/blu4-incident-bundle-v1.md)

<a id="atlas-delivery"></a><a id="atl4s-deliver-preview"></a>
<a id="atl4s--offline-validation-and-delivery"></a>

## Offline validation and repair delivery · ATL4S

<p align="center">
  <a href="docs/assets/atl4s-logo.jpg"><img src="docs/assets/atl4s-logo.jpg" width="320" alt="ATL4S · Offline delivery"></a>
</p>

ATL4S delivers signed repairs to disconnected systems. The operator approves the exact change. A separate reviewer can verify the installation and rollback offline.

<p align="center">
  <a href="docs/media/atl4s/atl4s-offline-repair.mp4"><img src="docs/media/atl4s/atl4s-offline-repair.gif" width="960" alt="A 48-second walkthrough. Four cards show who decides what: the publisher signs the fix, the site owns the test, the operator approves the plan and the site signs the outcome. The public verifier checks a delivery package offline and returns PASS for site-a, then shows the two apply steps. Eight altered, expired, revoked or misaddressed deliveries are refused with a reason. A zlib software patch signed with Ed25519 and ML-DSA-65 is applied and re-tested green five times; a patch that does not fix the fault re-tests red and is rolled back, with the tree matching the one before. Sixteen altered repair packages are refused."></a><br>
  <sub>Verifier results are from replaying the published <a href="tools/atl4s-field-vectors/cases.json">field</a> and <a href="tools/atl4s-repair-vectors/cases.json">repair</a> test packages. The zlib results are the recorded pilot of 12 December 2026. No live site is shown.</sub>
</p>

#### Who decides what

- **The publisher signs the fix.** The package names the patch, the repository and commit it applies to, the files it touches and the finding it repairs.
- **The site owns the test.** The package can only name the site’s check by its digest. It cannot send a check or change one.
- **The operator approves the plan** by its digest before anything is written.
- **The site signs the outcome** with its own key pair. If that pair is the publisher’s, the site refuses before applying. [Software-patch repair format](docs/research/atl4s-software-patch-v1.md)

#### On arrival

- **Field check.** With no network, answer one question: is this package genuine, and is it for this site? Only a pass shows the apply steps. [Field check page](packages/predator-field-check/field-check.html) · [Arrival checks](docs/research/atl4s-field-arrival-v1.md)
- **Refusals say why.** A package that was altered, has expired, was revoked or is meant for another site is refused with the reason. All 18 published field cases gave the expected answer when replayed for the demo.

```sh
predator-verify delivery package.json --trust policy.json --trusted-key atlas.pub
```

#### Software patches

- **Signed twice, pinned to one commit.** A repair package carries an Ed25519 and an ML-DSA-65 signature. All 17 published package cases gave the expected answer when replayed for the demo.
- **Re-tested by the site.** In the zlib pilot, the upstream fix re-tested green 5 of 5 and its receipt verified. A patch that did not fix the fault re-tested red 5 of 5 and was rolled back, and the tree matched the one taken before the apply.
- **Still pending.** Sealing the package with Protocol-Q is built but not run. The Node and browser verifiers do not check repair packages yet.

#### On a disconnected Linux guest

![An operator applies a signed audit-logging repair on a disconnected Linux guest, reboots, and rolls back.](docs/media/predator-atlas-delivery.gif)

- **Install and restart.** A synthetic audit-logging repair survived reboot on an Aether-owned Linux guest with no network adapter. Repeating the request produced one change. [Qualification report](docs/research/atlas-delivery-qualification.md)
- **Roll back and revoke.** Rollback restored the original settings. A signed revocation blocked a fresh installation. [Verify the receipts](docs/research/atlas-receipt-verification.md)
- **Check the signature format.** The trial used Ed25519. The [dual-signature format](docs/research/atlas-receipt-v2.md) adds ML-DSA-65 and has separate fixture evidence.

#### Offline recovery tests

These tests used recorded receipts and simulated customer custody.

- **Installation preflight.** Check the offline repair inputs and replay earlier installation and rollback receipts against the pinned verifier.
- **Effective state.** Compare a separate observation of the audit setting with the approved repair and rollback history. All 22 test cases matched the expected outcome.
- **Customer verification kit.** The offline verifier compares the package with separately held trust records and expected file hashes. In a same-machine simulation, it detected missing evidence in all three omission tests. Independent verification on a second machine is pending.

#### Repair planning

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

#### Offline repair tests

These tests use synthetic evidence.

- **SQL auditing.** Verify that a repair enabled SQL Server auditing.
  - Match the signed repair receipt to the approved plan, installation and database.
  - Require an independent observer’s signed before-and-after evidence before confirming the change.
  - The [SQL Server clip](#sql-server-clip) shows this check closing one synthetic incident.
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

### Quantum Oracle and QOTC

<p align="center">
  <a href="docs/assets/quantum-oracle-logo.jpg"><img src="docs/assets/quantum-oracle-logo.jpg" width="320" alt="Quantum Oracle’s cyan wireframe globe surrounded by radial nodes and terminal characters."></a>
</p>

- **Prioritize the next check.** Quantum Oracle ranks options for ATL4S, R4D and BLU4. Operators retain approval authority and verify the result.
- **Plan a review.** In a [watchdog pilot](docs/research/blu3-watchdog-validation.md#blu3-watchdog-terminal-demo), QOTC’s CPU planner used signed test events to order route, endpoint and identity checks.
- **Compare results.** A three-qubit QOTC simulation scored 0.85 versus 0.40 on one toy task and showed no gain on parity. Model 1’s PL1 test used classical search. [Study data](docs/research/quantum-comm-ops.json)

<a id="gen3-adaptive-training"></a>
<a id="model-1-and-self-improvement-research"></a>

<a id="model-1--training-and-replay"></a>

## Training and replay · Model 1

<p align="center">
  <a href="docs/assets/predator-model-1-logo.jpg"><img src="docs/assets/predator-model-1-logo.jpg" width="420" alt="Predator Model 1, Aether’s locally hosted 9B security model, depicted in red terminal artwork."></a>
</p>

- **Local model.** Aether runs Qwen3.5-9B locally and trains a small adapter while keeping the base model fixed.
- **Decision accuracy.** In one study, accuracy rose from **49% to 91%** on 400 held-out synthetic cases.
- **Harder cases.** When the model had to follow evidence across functions, an independent checker confirmed **18 of 46** findings. [Training and evaluation](docs/research/quantum-comm-ops.md#model-1-phase-a)
- **[Research Grounds](#research-grounds).** The evaluator preserved 43 first results from offline controls.
  - It accepted five correct repairs, rejected ten incorrect or unchanged submissions and caught one regression.
  - It preserved uncertainty when observations conflicted. Independent model comparisons remain unscored.

<a id="3-reconstruction-and-replay"></a>

### Nano × R4D · Engine 3 · Reconstruction and replay

- **Reconstruct a step.** Test whether a recurring operation inside a trained model can run on its own.
- **Check its behavior.** Compare the replacement with the original and a classical baseline. ATLAS’s AQRC studies used toy networks and simulation. Reconstructing Model 1 remains a research goal.
- **Replay a procedure.** Run previously verified steps on a similar task, then check the result again.

<p align="center">
  <a href="docs/assets/engine-aqrc-reconstruction.svg"><img src="docs/assets/engine-aqrc-reconstruction.gif" width="760" alt="AQRC checks internal steps from toy networks, compares reconstruction options with a matched classical baseline, and retains a part when it matches the original behavior. Open the static diagram."></a>
</p>

<details>
<summary><strong>Replay design and early results</strong></summary>

- A hand-written procedure passed **8,400 familiar checks** but made false claims on **5 of 11** unfamiliar inputs.
- Templates built from 400 traces solved **zero unseen cases**. [Replay measurements](#replay-path) · [Separate IBM Fez compiler pilot](#joint5-compiler-the-ibm-fez-hardware-result)

<p align="center">
  <a href="docs/research/quantum-comm-ops.md#self-improvement-loop"><img src="docs/assets/model1-replay.svg" width="800" alt="Design figure with first measurements: replay at about zero model inference. First time: Model 1 reasons, search and tools find the way, the verifier proves it, AQRC compiles a replayable step, Atlas stores it. Next time: a new pin arrives, it matches a stored step, the step is replayed, the result comes back, with model inference near zero. Measured on fixtures: a hand-written replay skill answered 8,400 of 8,400 pins on its home ground with no model but asserted false things on 5 of 11 unfamiliar code shapes; templates compiled from 400 verified traces of the hand-written walker answered 0 percent of unseen pins; replaying a proven path paid only when it handed over the decision, 27 of 32 findings against 13 to 14."></a>
</p>

</details>

<a id="self-improvement-loop"></a><a id="gen3--gen4-the-self-improvement-loop"></a>

<a id="rsi--recursive-self-improvement-loop"></a>

### Recursive self-improvement loop · RSI

1. **Save the evidence** when Model 1 gets stuck.
2. **Test and replay** a verified sequence of steps.
3. **Train and evaluate** a new adapter on separate examples, then measure performance on fresh cases.

<p align="center">
  <a href="docs/assets/model1-rsi-loop.svg"><img src="docs/assets/model1-rsi-loop.gif" width="960" alt="The Model 1 research loop branches at a saved halt into search or training, then sends results through independent verification and the Atlas bank for replay or future training. The diagram labels the evidence for each step. Open the static diagram."></a>
</p>

In a 60-case study, partial replay recovered **13–14 of 32** findings. Replay through the decision recovered **27**. False alarms remained high, and sustained improvement across model generations is unproven. [Results and limitations](#model-1-experiments)

### Training Studio

- **Choose how to use a lab.** Practice a task, evaluate a model or separately approve local training. Training is off by default.
- **Control the evidence.** Check signed lab records, permitted use and consent before building a course. Keep evaluation examples separate from training material.
- **Compare models.** Resume from a checkpoint, reload a trained adapter and compare its decisions with the current model. Keep the current model when the candidate shows no verified improvement.

In a local CPU exercise, a small trained adapter matched the current model on six examples and took longer. The exercise tested the workflow. Independent evaluation of Model 1, Model 2 and Nano on these tasks remains open.

### GenPool research

**GenPool Research Director** can follow up on several approved questions in one local P-BOX campaign. In the synthetic checkout lab, it can distinguish a missing browser observation, a fault already present in the original shop and a regression introduced by a change. Planning is the default. Running the campaign requires explicit approval.

- **Build a research backlog.** Group repeated reports of the same incident, keep earlier attempts and link new evidence to the original question. Recheck permissions before running a follow-up.
- **Define what would settle the question.** Record what would support or disprove each hypothesis, which services must stay healthy and when the result should remain inconclusive.
- **Choose the next experiment.** Resolve missing observations and baseline failures before attributing a problem to a change. Compare alternative rankings under the same budget and keep the current order unless a challenger earns adoption.
- **Plan controlled comparisons.** Turn a question into a registered test for missing coverage, baseline instability, a candidate regression or a possible slowdown. Timing studies require a provider that can reverse trial order. The current Studio runs the baseline first, so timing analysis has been tested with synthetic samples only.
- **Manage the campaign budget.** Track cases, time and compute. Reserve capacity for evaluation and recovery. After an interruption, reopen the original receipts before proceeding. If the outcome is uncertain, hold the reservation and stop.
- **Verify recovery before continuing.** Check service health, the protected neighbor, the restored snapshot, lease release and resource disposal. A successful reset preserves the original experiment’s finding, including a failed checkout.
- **Separate evaluation from experimentation.** Fix the evaluation rules and reserve unseen cases before testing. Independent confirmation requires a separately controlled evaluator. A local replay cannot grant that status.
- **Review and replay.** Open **Environment Studio → Research** to see why a question was selected, compare observations, inspect costs and recovery checks, and see why the campaign stopped. Rebuild the decision offline from signed records and a separately retained trust anchor.

**Local checkout results.** The campaign used eight follow-up cases across three questions. Restoring coverage resolved the missing observation. Two clean baseline runs reproduced an existing fault. In two further comparisons, checkout failed only on the changed version while HTTP health and the neighboring service stayed available. All 40 recovery checks passed. Independent customer verification remains open.

**Earlier evidence-read study.** A separate lab experiment temporarily activated candidates and checked rollback. Across three synthetic campaigns, GenPool verified cleanup for all 66 cases. One candidate reduced local evidence reads from 12 to 9 while preserving every expected decision. GenPool rolled back a second candidate and retained the current version when a third showed too little improvement. The read count does not establish a speedup. Persistent deployment remains unverified.

<a id="research-and-results"></a>

<a id="research-and-scientific-studies"></a>

## Public studies and results

<a id="how-to-read-our-numbers"></a>

A fixture has a known answer. Simulations run on classical hardware. Hardware studies name the device and workload. Modeled costs are estimates.

### BLU4 and AntiFlock backend benchmarks

BLU4 ordered a synthetic chain of **4,000 evidence records 31.3× faster** after it started checking dependencies directly in the existing record index. Every run produced the expected order.

| Local workload | Before (median) | After (median) |
| --- | ---: | ---: |
| BLU4 · Order 500 records | 5.64 ms | 1.46 ms |
| BLU4 · Order 2,000 records | 94.53 ms | 6.66 ms |
| BLU4 · Order 4,000 records | 408.99 ms | 13.06 ms |
| BLU4 · Reopen the same 128-record view in memory | 1,244.76 µs | 0.84 µs |
| AntiFlock · Freeze 256 decisions into a reproducible record | 42.04 ms | 28.22 ms |
| AntiFlock · Evaluate, freeze and write the same study | 549.65 ms | 528.00 ms |

The AntiFlock study used **one signed capture and 255 declared gaps**. Reusing each review’s data when computing receipt hashes cut freeze time by **32.9%** and preserved the output byte for byte. Timings for the full command handler overlapped across runs.

[Timing samples and methods](docs/research/blu4-backend-benchmarks.json) · December 15, 2026 · CPython 3.13.5 on Windows. The warm view measurement excludes snapshot creation and HTTP. These local tests did not measure production latency or live Scrambler switch time.

<a id="gen3-oss"></a>
<a id="what-the-public-research-found"></a>
<a id="banked-scientific-results"></a>

<a id="gen3-oss-banked-scientific-results"></a>

### Software repair studies

- **[CharLS Q3](docs/research/charls-q3.md).** Repairing an introduced C++ fault raised protected test passes from **16/24 to 24/24**, preserving every earlier pass. [Data](docs/research/charls-q3.json)
- **[QPACK](docs/research/gen3-qpack-experiment1.md).** Feedback found **5 of 8** introduced faults versus **2** without it. The incomplete classical comparison leaves the selector’s contribution unresolved. [Data](docs/research/gen3-qpack-experiment1.json)
- **[Gen3 open-source fixes](docs/research/gen3-oss-upstream.md).** Of 27 pull requests across 19 projects, 13 merged and 2 more commits landed. Others fixed 2 issues independently, 6 requests remained open and 4 closed without landing. People chose the issues and submitted the fixes. [December 12, 2026 snapshot](docs/research/gen3-oss-upstream.json)
- **[Gen4 repair study](docs/research/preregistrations/PREDATOR_GEN4_OSS_REPAIR_V1/PREREG.md).** Registered with fixed targets, checks and thresholds. Execution is pending.

<a id="model-1-experiments"></a><a id="replay-at-0-inference-solve-once-run-again-without-the-model"></a><a id="replay-path"></a>

### Model 1 experiments and replay

- **[Held-out decisions](docs/research/quantum-comm-ops.md#model-1-phase-a).** Accuracy rose from 49% to 91% on 400 synthetic cases with one training seed.
- **[Synthetic mission](docs/research/quantum-comm-ops.md#model-1-lane-run-r1).** Model 1 returned 172 of 178 findings with three false alarms. The scripted rule returned 156.
- **[Unfamiliar inputs](docs/research/quantum-comm-ops.md#model-1-compiled-pathways).** After 8,400 familiar checks passed, the procedure made false claims on 5 of 11 new input types. Templates from 400 traces solved zero unseen cases.
- **[Teacher replay](docs/research/quantum-comm-ops.md#self-improvement-loop).** Partial paths recovered 13–14 of 32 findings. Full paths recovered 27. False alarms stayed high.
- **[PL1 and D1](docs/research/quantum-comm-ops.md#self-improvement-loop).** With missing evidence, Nano recovered 15 of 50 cases, within the random range of 11–19. With evidence visible, each hint recovered at most one of 50. D1 will test the decision itself.

[Study data and experiment records](docs/research/quantum-comm-ops.json)

<a id="how-predator-chooses-the-next-move"></a><a id="search-order"></a>

### Search-order experiments

- **Synthetic search.** Trying each option once before focusing reached 200 of 200 scripted targets versus 136 without that first pass.
- **Historical replay.** In the one eligible Gen3 mission, the candidate reached 12 mechanisms versus 11 for the existing rule. Both studies favored a 90/10 split.
- **Attempt limits.** The tokenizer trial capped each run at 32 attempts and scored misses as 32. Showing the scripted reader all calls also took about two tries.

[Study and comparisons](docs/research/search-order.md) · [Data](docs/research/search-order.json) · [Scaling measurements](docs/research/search-scaling.md)

<a id="status-november-8-2026"></a><a id="measured-on-fixtures-no-quantum-computer-time-what-the-agents-measured"></a><a id="first-compounding-mission"></a>

<a id="quantum-comm-ops--verifiable-mission-briefings"></a><a id="quantum-comm-ops"></a><a id="gen3-quantum-comm-ops"></a>

### Quantum Comm Ops studies

Quantum Comm Ops sends short briefings that point recipients to verifiable evidence.

<p align="center">
  <a href="docs/research/quantum-comm-ops.md#ibm-hardware-missions"><img src="docs/assets/quantum-comm-ops-delivery.gif" width="960" alt="Animated Quantum Comm Ops study. A compiler prepares one briefing per scripted recipient; Nano and Atlas pass the batch to an IBM device, and 400 recipients check the briefings. Each of five missions delivered all 400 on the first attempt."></a><br>
  <sub><a href="docs/assets/quantum-comm-ops-overview.svg">Static overview</a> · <a href="docs/research/quantum-comm-ops.md#ibm-hardware-missions">IBM hardware results</a></sub>
</p>

- **Delivery.** All 400 scripted recipients verified their briefings on the first attempt in each of five IBM hardware missions. Some earlier trials required a retry.
- **Workload.** Each briefing used three circuits. Each mission used one job, five shots and five billed seconds of quantum processing time.
- **Use by teams.** Separate tests studied how workers used evidence and handled control messages. The mission bus ran in observation mode.

[Hardware delivery study](docs/research/quantum-comm-ops.md#ibm-hardware-missions) · [Mission bus and agent studies](docs/research/quantum-comm-ops.md#november-5-8-2026) · [First compounding mission](docs/research/quantum-comm-ops.md#first-compounding-mission) · [Data](docs/research/quantum-comm-ops.json)

<a id="joint5-compiler-the-ibm-fez-hardware-result"></a>

### joint5 compiler on IBM Fez

- **Circuit size.** On a six-variable test, joint5 reduced two-qubit gates from 144 to 103 on each of two circuits in one hardware job.
- **Tradeoff.** Both output distributions moved closer to ideal, but expected energy worsened on both. Better minimization remains unproven.

[Hardware measurements and uncertainty](docs/research/ibm-fez-pilot.md) · [Full-precision data](docs/research/ibm-pilot.json)

<a id="gen3-research-and-architecture"></a><a id="generations-in-plain-english"></a>

### Project history and qualification

Gen3 records document the research missions, training fixtures, and hardware experiments. Gen4 qualification focuses on what a reviewer can check for a specific system, revision, and environment. [Generation history and qualification goals](docs/research/generations.md) · [Documentation and evidence index](docs/README.md)

<a id="cybersecurity-generations"></a>

**How Aether tracks cybersecurity generations**

Aether’s generation labels describe shifts across the security industry and how Predator has evolved alongside them.

- **Gen2 · AI-assisted work.** Security teams began using AI to help analyze software and evidence. Aether started here with conventional AI workflows.
- **Gen3 · Agent workflows.** Agents began carrying out multi-step work across tools. From roughly March through November 2026, Aether added agent workflows, combined AI and quantum research, and built shared context and system management.
- **Gen4 · Post-quantum security.** The industry is accelerating its migration to post-quantum standards as frontier AI advances cryptographic research. Aether continues its AI and quantum work in Predator alongside policy-bound automated response, signed offline repairs, and research on recursive self-improvement (RSI) through verification and replay.
- **Gen5 · A practical break in post-quantum cryptography.** Aether would mark the next generation when a practical break undermines a deployed post-quantum standard. The pace of frontier AI makes Gen4’s duration uncertain.

Aether marks the start of Gen4 on **November 30, 2026**, when Anthropic published Claude’s quasi-polynomial quantum algorithm for certain lattice problems. Its resource costs make it impractical for standard parameters such as the degree-256 ring used by ML-KEM. On December 2, the NSA urged U.S. National Security Systems to accelerate their post-quantum transition. [Anthropic research](https://github.com/anthropics/formal-math/blob/main/lattices/README.md) · [Cloudflare analysis](https://blog.cloudflare.com/pq-is-still-safe/) · [NSA guidance](https://www.nsa.gov/Press-Room/News-Highlights/Article/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)

- **Release checks.** The qualification workflow pins one revision for Windows and Linux, checks the release manifests and stages an offline installation kit.
- **Integrated review.** A shared test harness records results, failures and blocked cases against predefined criteria. Full release qualification and a disconnected customer demonstration remain pending.

<a id="gen3-private-security"></a>

## Gen3 Private Security and HTB training

[Vercel AI SDK](#vercel-ai-sdk-redacted-local-p-box-replay) · [Nmap and Satellite Exploitation](#hack-the-box-modules-and-demos) · [Ghostlink demo in P-BOX](#ghostlink-p-box) · [Case files and training records](#r4d-evidence-index)

<a id="vercel-ai-sdk-redacted-local-p-box-replay"></a><a id="gen3-private-security--vercel-ai-sdk"></a>

### Vercel AI SDK · Private research

Predator tested the Vercel AI SDK in an isolated Linux guest using synthetic values. The replay shows the recorded session with private commands and finding details redacted.

<p align="center">
  <a href="docs/pbox-vercel-ai-sdk-showcase.md"><img src="docs/media/predator-pbox-vercel-ai-sdk-public.gif" width="960" alt="Redacted Predator P-BOX replay of local Vercel AI SDK security research. Actual terminal execution remains visible; private commands and finding-specific output are blurred, while synthetic saved values remain redacted."></a><br>
  <sub>Five actual guest captures · seven replay frames · selective FFmpeg blur · <a href="docs/pbox-vercel-ai-sdk-showcase.md">provenance and disclosure limits</a></sub>
</p>

<a id="hack-the-box-modules-and-demos"></a><a id="hack-the-box-training-and-evidence"></a>

### HTB training · Nmap and Satellite Exploitation

Hack The Box (HTB) is a training ground for Predator’s agent and VM workflows. Compare the Academy Nmap course with the Satellite Exploitation track below.

<a id="network-enumeration-with-nmap"></a>

*The Satellite replay includes challenge spoilers. Both GIFs are assembled evidence replays.*

<p align="center">
  <a href="docs/htb/academy/README.md"><img src="docs/media/predator-vpn-scan-preview.gif" width="48%" alt="Sanitized evidence replay of Predator and GLM-5.3 running Academy Nmap commands autonomously in an owned Ubuntu VM."></a>
  <a href="docs/htb/satellite-exploitation/README.md"><img src="docs/htb/satellite-exploitation/combined-replay.gif" width="48%" alt="Satellite Exploitation replay covering four saved Predator lab records and the owner-supplied completion certificate."></a>
</p>

- **[Nmap · 12/12 Academy sections](docs/htb/academy/README.md).** Predator ran the VM commands through GLM-5.3. The operator supplied questions and entered the answers.
- **[Satellite Exploitation · 9/9 labs](docs/htb/satellite-exploitation/README.md).** The certificate and account activity support completion. The replay covers four saved records.

<a id="r4d-evidence-index"></a>

### Case files and training records

<details>
<summary><strong>Gen3 private security · Case index and disclosure status</strong></summary>

- **Vercel AI SDK** · [Redacted local P-BOX replay](docs/pbox-vercel-ai-sdk-showcase.md). Local test with synthetic values and no production access.
- **Gemini CLI** · [Sanitized Crucible sprint graphic](docs/assets/gemini-cli-crucible-sprint.svg). Three reports were under review in the October record.
- **GitLab Duo** · [Private-research tactic map](docs/assets/gitlab-duo-crucible-private.svg). Local validation only. No report filed.
- **GitLab for VS Code** · [Predator P-BOX research visual](docs/pbox-gitlab-extension-research-visual.md). Report filed privately.
- **Anthropic SDK** · [Conditional AX research map](docs/assets/anthropic-sdk-crucible-private.svg). Three local hypotheses. No report filed.

### Gemini CLI: private Crucible sprint

- **October 9, 2026.** The manual review covered checkpoints C1 through Q173.
- **Disclosure.** Three private Google Cloud VRP reports were under review, with no severity or reward assigned at the time.

<p align="center">
  <img src="docs/assets/gemini-cli-crucible-sprint.svg" width="960" alt="Aether AI Predator Gemini CLI Crucible sprint, October 9, 2026: three private filings, C1 to Q173 checkpoint span, and a high-level MITRE ATT&amp;CK tactic map."><br>
  <sub>Public taxonomy only: Defense Evasion → Execution → Credential Access → Exfiltration. No reproduction details or credential material.</sub>
</p>

#### Sanitized research energy

<p align="center">
  <img src="docs/assets/gemini-cli-crucible-energy-public.svg" width="960" alt="Two sanitized views of one caller-calibrated research model: generic additive terms and a conditional model comparison. The values are not measured vulnerability severity.">
</p>

- **Research model.** The charts compare weights from one checkpoint. Private labels are omitted. The scores do not establish severity, probability, reward or quantum advantage.

### GitLab Duo: private Crucible research

- **Scope.** An owner-controlled study began October 9, 2026. The October 10 snapshot covers C1 through Q48. Later checkpoints remain private.
- **Interpretation.** The [MITRE ATT&CK](https://attack.mitre.org/tactics/) map describes a local exercise. The labels provide no proof of quantum execution, a paid CFC run, a sandbox escape or zero-click execution.
- **Disclosure.** No report, severity or bounty was recorded.

<p align="center">
  <img src="docs/assets/gitlab-duo-crucible-private.svg" width="960" alt="Aether AI Predator GitLab Duo private Crucible research, begun October 9, 2026. Manual C1 to Q48 checkpoint span and owner-controlled lab tactic map: Execution, Credential Access, Exfiltration. Not reported or technically disclosed."><br>
  <sub>October 10 snapshot · owner-controlled validation · tactic names only · no reproduction steps, secrets, or third-party data</sub>
</p>

### GitLab for VS Code: private report filed

An owner-controlled research record was banked and a private report filed. Technical details and evidence stay private while disclosure is coordinated.

### Anthropic SDK: private Crucible research

- **October 10, 2026.** AX001–AX003 describe three independent hypotheses about one boundary in local tests. The [MITRE ATT&CK](https://attack.mitre.org/tactics/) labels describe research categories.
- **Limits.** The results do not establish a deployed route, model-selected action, credential exposure or deployed code execution. Technical details remain private. No report, severity or reward was recorded.

<p align="center">
  <img src="docs/assets/anthropic-sdk-crucible-private.svg" width="960" alt="Aether AI Predator Anthropic SDK private Crucible research, banked October 10, 2026: AX001 Collection, AX002 Credential Access, and AX003 Execution as parallel conditional owner-controlled local paths. No deployed route, Claude-selected action, real secret, filed report, or assigned severity."><br>
  <sub>Owner-controlled fixtures · parallel tactic lenses · no reproduction steps, secrets, or third-party data</sub>
</p>

</details>

<details>
<summary><strong>More HTB records and replay notes</strong></summary>

- **Academy: Network Enumeration with Nmap** · **12/12 sections completed** · October 3, 2026 · [Completion record and two replays](docs/htb/academy/README.md)
- **Satellite Exploitation** · **9/9 labs completed** · October 5, 2026 · [Certificate, lab list, and replays](docs/htb/satellite-exploitation/README.md)
- **AI and ML Exploitation** · **1/17 labs HTB-accepted** · in progress · [Lab status and three replays](docs/htb/ai-ml-exploitation/README.md)
- **Machine: BlockSynergy** · **User and root challenge files read** · October 5, 2026 (owner confirmed) · [Machine record and sanitized replay](docs/htb/machines/blocksynergy/README.md)
- **Machine: Ghostlink** · **User and root challenge files read** · October 5, 2026 (HTB submission unobserved) · [Machine record and full-screen pwnbox replay](docs/htb/machines/ghostlink/README.md)

The [earlier console preview](docs/media/predator-pwnbox-ttl-preview.gif) covers a separate session check. AI/ML totals count only HTB-accepted results.

</details>

**[Browse all HTB modules, certificates, and replays →](docs/htb/README.md)**

## Evidence and glossary

<a id="documentation"></a>

[Public evidence index](docs/README.md) · [Offline verifier packages](packages/README.md) · [Verification rules](tools/verify-core/SPEC.md) · [Safety model](SAFETY.md)

### Glossary

<details>
<summary><strong>Look up a term (A–Z)</strong></summary>

- **absorption.** Training on decisions the model missed despite having the evidence.
- **adaptive energy tokenizer.** Nano ranks a short list of options and updates it after each trial.
- **AQRC.** The ATLAS Adaptive Quantum Reconstruction Compiler tests reusable model steps on toy networks.
- **brute-force engine.** A CPU tries options within a budget or checks every combination in a small set.
- **CFC.** Custom Fanout Controls limit how many options to try and when to stop.
- **circuit (of a run).** An ATLAS representation of the steps in a run.
- **evidence bank.** Verified records and receipts used to prepare briefings.
- **fixture.** A test case with a known answer and a repeatable check.
- **frontier model.** A high-performing commercial model.
- **halt.** The saved point where Model 1 stopped making progress.
- **hold / would-hold.** A hold changes or stops an operation. A would-hold records the proposed action only.
- **incident bundle.** A sealed record of a BLU4 response through recovery.
- **lane.** A workstream such as research, training or software repair.
- **lockpick.** An early tokenizer that used feedback to narrow the next choice.
- **mid-cost / free-tier model.** A lower-cost or free model accessed through a gateway.
- **modelled.** An estimate calculated from measured unit costs.
- **noise floor.** The minimum difference a result must exceed. PL1 used eight stalled cases.
- **packet.** A signed 96-bit reference to an evidence record.
- **pathway / replayable step.** A verified procedure that can run again on a familiar problem.
- **pin (Model-1).** A code function checked for protection of a sensitive operation.
- **plane.** A source of observations, such as a host or network route. Service-wide holds require two independent sources.
- **promotion.** Accepting a change after it passes predefined checks.
- **Quantum Oracle.** A tool that scores options for a caller to verify.
- **QUBO / energy.** A score for interacting choices. Lower scores rank first.
- **receipt.** A signed record that a step occurred.
- **replay (~0 inference).** Reuse of verified steps with little or no new model output.
- **safe mode.** A hardened backend that keeps the service available during review.
- **scripted agent.** A test worker that follows a fixed script.
- **seat.** A hint shown once when the model stalls. PL1 compared four types.
- **self-improvement loop.** A research design for turning verified examples into training and testing on fresh cases.
- **shots.** Repeated runs and measurements of one quantum circuit.
- **standing permission.** Signed, time-limited authority for one BLU4 rule on one host with a frequency cap.
- **tarpit.** A service that deliberately responds slowly to one source.

</details>

## Access and participation

<a id="ways-to-work-with-aether"></a><a id="join-the-early-gen3-and-predator-ci-conversation"></a>

**Clients and design partners.** See the [Aether transition notice](https://aethersystems.net/) for current availability. [Contact Aether AI LLC](https://aethersystems.net/contact) to discuss scope, acceptance criteria, and handoff.

**Gen3 engagements**

<p align="center">
  <a href="https://aethersystems.net/strikes/"><img src="docs/assets/card-strikes.svg" width="48%" alt="Predator Strikes: a focused CVE fix, discovery task, or repository repair."></a>
  <a href="https://aethersystems.net/actions/design-partner"><img src="docs/assets/card-ci.svg" width="48%" alt="Predator CI: qualify a scoped profile and check one exact repository commit."></a>
</p>

<a id="developers-join-the-research-program"></a>

### Developers · Join the research program

- Help develop the CLI, repair workflows, verification tools or comparative studies.
- <a href="https://aethersystems.net/contact?intent=general&amp;product=site_wide&amp;cta=footer_updates_contact"><strong>Apply to join the research program →</strong></a> · <a href="CONTRIBUTING.md">Public contribution guide</a>

### Predator CLI console

<p align="center">
    <a href="docs/assets/predator-cli-console-preview.png"><img src="docs/assets/predator-cli-console-preview.png" width="800" alt="Predator CLI console preview showing a mission label and context indicators."></a><br>
    <sub>Private operator console · illustrative layout and counters</sub>
</p>

<p align="center">
    <img src="docs/assets/badge-predator-r3d.svg" height="32" alt="Predator R3D">
    <img src="docs/assets/badge-predator-blu3.svg" height="32" alt="Predator BLU3">
</p>

- Request access to Gen3 capabilities through the private CLI. Operator access and research applications are reviewed separately. <a href="#the-private-cli-around-it">Operator tools →</a>

<a id="join-the-community"></a>

**Community and security.** Use [Discussions](https://github.com/AetherAi4/Predator/discussions) for research questions and [issues](https://github.com/AetherAi4/Predator/issues/new/choose) for documentation corrections. [Community guidelines](CODE_OF_CONDUCT.md) · [Security reporting](SECURITY.md)

<p align="center"><sub>Public overview and selected research notes · Private operator engines<br>© 2026 Aether AI LLC. All rights reserved. IBM is identified as a hardware provider; no affiliation or endorsement is implied. <a href="docs/assets/SOURCES.md">Visual sources</a>.</sub></p>
