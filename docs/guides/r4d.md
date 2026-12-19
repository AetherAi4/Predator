# R4D · Autonomous AI red team for authorized penetration testing

<a id="r4d--authorized-testing-and-enterprise-security"></a>

[Predator overview](../../README.md#security-workflows) · [All guides](../README.md#product-guides)

<p align="center"><img src="../assets/r4d-banner.png" width="960" alt="R4D, Predator’s autonomous AI red team"></p>

R4D coordinates AI agents within an engagement’s signed scope and time limits. Operators can review, take over or stop a session. Each case records the approved environment, checks performed and evidence available for review.

**[Watch the engagement review](../media/predator-console/engagement-review.mp4)** · [Inspect the exploration graph](console.md#engagement-review) · [Coverage definitions](../research/engagement-review.md) · [Compare with ARTEX](../comparisons/artex.md)

**Find a feature**

- **Review and report.** [Console](console.md#r4d-console) · [What the Console shows](console.md#console-features) · [Investigations and reports](console.md#investigations-and-reports) · [Enterprise security](#enterprise-security) · [Evidence tools](#evidence-tools)
- **Run a test.** [Operator tools](#engineering-and-operator-tools) · [UCL](#ucl) · [Agent Browser and HTTP](#agent-browser-and-http) · [P-BOX](p-box.md#p-box)
- **Research.** [Crucible](#crucible-adaptive-quantum-threat-modeling) · [Attack-chain library](#attack-chain-coverage) · [CVE catalog](#cve-research-catalog) · [Nano × R4D](model-and-nano.md#nano-language-and-its-search-mechanics) · [Gen3 and HTB](archive.md#gen3-private-security)

## Enterprise security

R4D checks owner-approved exports and software artifacts offline. Aether tested these checks with synthetic records. Native execution and automatic integration across Predator remain unverified.

The directory, release, database, cloud and smart-card checks each give one of three answers: it matches, it differs, or the check cannot tell. A stale or incomplete export always gives the third and is never reported as healthy.

<p align="center">
  <a href="../media/predator-console/enterprise-checks.mp4"><img src="../media/predator-console/enterprise-checks.gif" width="960" alt="A 52-second walkthrough. Five Console screens on fixture data show the operator, scope and permitted actions, a hold answered with the operator's key, a decision page, the Next runs tab and one system's activity timeline. Then offline checks on synthetic records: Active Directory, smart cards and AWS each show a clean result, drift, and a stale or partial export reading unknown; Azure DevOps, source code and Linux binaries follow one approved revision and locate a changed binary to its section; SQL Server leaves the result open when audit evidence is missing. Evidence tools decode values locally, compare artifacts with a signed manifest and show which guidance is current."></a><br>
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
    <a href="../media/predator-console/sql-audit-watch.mp4"><img src="../media/predator-console/sql-audit-watch.gif" width="960" alt="A 48-second walkthrough on synthetic exports. One sanitized SQL Server export is compared with the owner's baseline with no database connection, login test or query, and ten settings match. Eight kinds of change are each named as drift, and seven kinds of missing, stale or malformed export get no verdict. Then the watchdog sees audit logging switched off and offers one repair limited to auditing. An approval signed with the wrong key is refused, the owner signs, and reusing the approval makes no second change. An independent observer signs the before and after readings, both services are still healthy and the incident closes as confirmed. Ten cases with incomplete proof stay pending."></a><br>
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

### Binary & Diagnostics

The Console groups software and application evidence into 11 sections. Aether tested the workspace with sample records in desktop and mobile browser layouts.

<p align="center">
  <a href="../media/predator-console/binary-diagnostics.mp4"><img src="../media/predator-console/binary-diagnostics.gif" width="960" alt="A 47-second walkthrough on sample records. The Binary and Diagnostics panel lists its 11 sections. One build is described from its records without being run: format, architecture, version and hashes, with headers and advisories marked as not included. Five readings of one application follow in order: a healthy baseline, a first failure where the configuration changed, the same failure again, a corrected version and a restart. The link to the change is marked suspected. A structured record is read field by field with a profile while the original is kept. Then one fix with three endings: verified recovery when an observer sees the fixed version running, and unconfirmed when the old version is still running or two observers disagree. The panel has no authority to close a case."></a><br>
  <sub>Sample records, read through the panel’s own review code on a development build. One frame is the panel itself; the rest redraws its output. No deployed sensors, and nothing was executed.</sub>
</p>

- **Software details.** Review the build, security settings and dependencies alongside the approved release.
  - Use seven profiles to read structured records field by field. Keep the original evidence available for comparison.
- **Application history.** Compare the last healthy observation with the first failure and the state after restart.
  - Trace recurring failures to the affected application version. See where independent observations disagree or where a report is missing.
- **Recovery review.** Open the lab results, proposed correction and supporting evidence together.
  - Check whether the application loaded the approved version and resumed the work users depend on.

### Evidence tools

- **Recorded data.** Inspect JSON and XML, classify text and binary inputs, and normalize Unicode and timestamps.
  - Decode Base64, hexadecimal and URL-encoded values locally. Keep the original evidence intact and raw decoded text out of previews.
- **Integrity checks.** Compare SHA-256 and SHA-512 digests with a signed manifest.
  - Identify missing, changed and duplicate artifacts. Trace each transformation to its input and output digests.
- **Technical references.** Search signed offline guidance by topic and title.
  - See which revisions are current, stale, superseded or in conflict.

<a id="engineering-and-operator-tools"></a>

## Operator tools and coordination

<a id="clean-worktrees-and-unlimited-context"></a>
<a id="predator-rc-browser-views-and-ctf-work"></a>

<a id="the-private-cli-around-it"></a>

- **Predator’s private CLI** ties each task to an approved mission, source revision, workspace and evidence pool.
- **Predator RC** lets an operator watch an approved session, take over and hand it back. RC is in private preview.

<a id="codepro-and-system-2"></a>
<a id="the-operator-workspace"></a>
<a id="predator-features"></a>

- **CodePro** assigns work within the approved scope. UCL gives each model the relevant mission records.
- **System-2** brings workers’ claims, sources and open questions into [one shared record](../research/quantum-comm-ops.md#system2-evidence-accounting).

<a id="agentpool-circuitpool-and-protocol-1"></a><a id="genpool"></a>

- **AgentPool** coordinates workers and collects evidence for the approved mission.
- **CircuitPool** saves verified procedures with their sources and checks that the conditions still hold before replay.
  - Keep successful recoveries alongside failed attempts. Give less weight to procedures that caused regressions.
  - Check that a procedure fits the current application, remains qualified and has current authorization. Each new repair needs its own approval.
- **GenPool** plans training and independent evaluation from approved evidence. Its opt-in [Research Director](../../README.md#genpool-research) turns lab findings into follow-up experiments. [Training Studio](model-and-nano.md#training-studio) handles separately approved local training.
- **Protocol 1** can send a case to JEV for an advisory review. A test on the software determines the result.

<a id="ucl"></a>

<a id="ucl--model-agnostic-context-and-memory"></a>

## Model-agnostic context and memory · UCL

Unlimited Context (UCL) is Aether’s open-source memory system. It saves mission records with their sources so another session or model can continue the investigation. R4D supports multiple providers and self-hosted models. Each run stays within its approved scope.

**Engagement review memory.** A host with an authenticated reviewer and a registry of approved summaries can enable recall in Evidence. The host checks the reviewer’s access and the current approval for every returned summary. Expired, revoked and superseded entries are excluded from subsequent reads. A summary can point a reviewer to the original records. It cannot verify a finding or grant permission. If the host has no authentication provider, recall remains off and the signed records stay available.

[Unlimited Context and local setup](https://github.com/AetherAi4/Unlimited-Context-LLM) · [Memory handling and safety](https://github.com/AetherAi4/Unlimited-Context-LLM/blob/main/SAFETY.md)

## [Agent Browser](https://github.com/AetherAi4/agent-browser) and HTTP

<p align="center">
  <a href="https://github.com/AetherAi4/agent-browser"><img src="../assets/agent-browser-readme-badge.png" height="144" alt="Open the Agent Browser repository"></a>
</p>

- **Shared browser.** Agent Browser is Aether’s open-source, self-hosted tool for sharing a Chrome session. In the [recorded demo](https://github.com/AetherAi4/agent-browser#readme), the operator takes over for two-factor authentication and returns control. [MCP integration](https://github.com/AetherAi4/agent-browser/blob/main/docs/MCP.md)
- **Direct service checks.** HTTP shows how a service responds. In the [route pilot](../research/blu4-route-hold-demo.md), an independent HTTPS check confirmed application health while AntiFlock checked the network route.
- **Publication review.** Compare a page’s recorded HTTP response and rendered browser view with the approved release.
  - Track changes to scripts, assets and third-party integrations. Keep the two observations separate so reviewers can see where they disagree.
- **Application retests.** Compare the same customer task before and after a release.
  - In a local checkout test, a browser followed the order through confirmation while HTTP checks measured service availability separately. This helps explain how a site can respond while checkout still fails.

<a id="the-cli-crucible-and-the-research-loop"></a>
<a id="crucible-adaptive-modeling-and-quantum-depth"></a>

<a id="crucible-adaptive-quantum-threat-modeling"></a>

<a id="crucible--adaptive-quantum-threat-modeling"></a>

## Adaptive quantum threat modeling · Crucible

Crucible helps reviewers decide which check to run next. It records the source revision, the question under review and the tests that must keep passing as new evidence comes in.

<p align="center">
  <img src="../assets/crucible-lockpick.gif" width="960" alt="Illustrative Crucible lockpick diagram. A checkpoint holds verified evidence while candidate chains fan out. Modeled energy ranks tests; a native software receipt is required before a candidate can become a HIT. If configured, JEV gives advisory triage. Supported evidence and open obligations feed the next checkpoint, while the repair is validated separately. The four pins are schematic, not four executed workers."><br>
  <sub>One depth step of the loop, drawn as a lockpick. <a href="../assets/crucible-lockpick.svg">View the static diagram</a>.</sub>
</p>

The four pins illustrate the design. The number of checks varies by run. The [execution and evidence guide](../research/crucible-evidence-contract.md) explains how to distinguish a model recommendation, a manual review and a result verified on the software.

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

### Quantum depth

Each checkpoint records what the team learned and what the next step must address.

**C0 → Q1 → C1 → Q2 → C2 → Q3 → C3**

- **C** marks a saved evidence checkpoint.
- **Q** marks a quantum-method step. Only steps with execution records count toward depth.
- **Quantum depth** counts verified quantum-method steps that depend on earlier results. Circuit depth measures the circuit within a single step.

Crucible keeps earlier successes and failures visible. In the [CharLS study](../research/charls-q3.md), the third step addressed a repair left open at the second checkpoint. Protected tests improved from **16/24 to 24/24** with all earlier passes preserved.

[Product generations, research triggers and sources →](../research/generations.md)

</details>

<details>
<summary><strong>Methods, evidence, and current limits</strong></summary>

- **Ranking.** Quadratic unconstrained binary optimization (QUBO) scores possible checks. Software tests determine the result.
- **Execution.** CharLS and QPACK used circuit simulation. The [joint5 pilot](../research/ibm-fez-pilot.md) ran on hardware.
- **Advisory review.** A [JEV](https://docs.typesafe.ai/introduction) call requires an enabled, qualified stage and a record of its decision, usage and cost. JEV cannot close a case.
- **Custody.** Each continuation needs scope, budget and approval. Signing across multiple stages remains under validation.
- **Open questions.** These studies have yet to establish quantum advantage or a measurable JEV contribution.

</details>

<a id="research-sources"></a>
<a id="attack-chain-coverage"></a>

<a id="mitre-attck-chain-library"></a>

<a id="where-the-pins-come-from-the-attck-chain-library"></a>

## Attack-chain library

- **Current catalog.** V17 covers **426 research chains in 18 categories**. Each hypothesis needs separate verification. Most lack a calibrated scoring model.
- **Earlier map.** The October 2026 V16 figure shows **424** chains. It separates [MITRE ATT&CK tactics](https://attack.mitre.org/tactics/) from AI injection, [MCP](https://owasp.org/www-project-mcp-top-10/) and memory safety.

<p align="center">
  <img src="../assets/attack-buckets-v16.svg" width="960" alt="Predator research map: 424 source-bank chains, 15 MITRE ATT&amp;CK Enterprise tactic labels, 18 routing buckets, and separate Aether areas for AI injection, MCP Top 10, and memory-safety primitives. GX Gemini CLI, GLX GitLab Duo, and AX Anthropic SDK are case-family labels only."><br>
  <sub><a href="../assets/attack-buckets-v16.svg">Open the full-size research map</a> · GX, GLX, and AX are public case-family labels; no exploit steps are shown.</sub>
</p>

<details>
<summary><strong>What a chain contains, research mode, and the AX family</strong></summary>

- **Dependencies** show which earlier conditions each step requires.
- **Sources** let reviewers check the assumptions behind a proposed explanation.
- **Categories** group related cases for review.

<a id="research-mode-start-with-a-chain-follow-the-cves"></a>

**Research mode** uses these sources and CVE records to propose explanations and look for counterexamples. Reviewers must check the source and confirm the behavior on the software before recording a finding.

### AX · Anthropic SDK

The [Anthropic research card](../assets/anthropic-sdk-crucible-private.svg) maps three local hypotheses to one trust boundary. The paths are independent. Vendor confirmation and deployed impact remain unestablished.

</details>

<a id="cve-research-catalog"></a>

## CVE catalog and database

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

[Back to R4D](../../README.md#security-workflows) · [Evidence index](../README.md#gen4-validation-records)
