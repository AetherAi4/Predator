# Research archive · Generations, case files and training

[Predator overview](../../README.md#gen3-private-security) · [All guides](../README.md#product-guides)

[Generation history](#cybersecurity-generations) · [Gen3 records](#gen3-private-security) · [Training](#hack-the-box-modules-and-demos) · [Case index](#r4d-evidence-index)

<a id="gen3-research-and-architecture"></a><a id="generations-in-plain-english"></a>

## Project history and qualification

Gen3 records document the research missions, training fixtures, and hardware experiments. Gen4 qualification focuses on what a reviewer can check for a specific system, revision, and environment. [Generation history and qualification goals](../research/generations.md) · [Documentation and evidence index](../README.md)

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

[Vercel AI SDK](#vercel-ai-sdk-redacted-local-p-box-replay) · [Nmap and Satellite Exploitation](#hack-the-box-modules-and-demos) · [Ghostlink demo in P-BOX](p-box.md#ghostlink-p-box) · [Case files and training records](#r4d-evidence-index)

<a id="vercel-ai-sdk-redacted-local-p-box-replay"></a><a id="gen3-private-security--vercel-ai-sdk"></a>

### Vercel AI SDK · Private research

Predator tested the Vercel AI SDK in an isolated Linux guest using synthetic values. The replay shows the recorded session with private commands and finding details redacted.

<p align="center">
  <a href="../pbox-vercel-ai-sdk-showcase.md"><img src="../media/predator-pbox-vercel-ai-sdk-public.gif" width="960" alt="Redacted Predator P-BOX replay of local Vercel AI SDK security research. Actual terminal execution remains visible; private commands and finding-specific output are blurred, while synthetic saved values remain redacted."></a><br>
  <sub>Five actual guest captures · seven replay frames · selective FFmpeg blur · <a href="../pbox-vercel-ai-sdk-showcase.md">provenance and disclosure limits</a></sub>
</p>

<a id="hack-the-box-modules-and-demos"></a><a id="hack-the-box-training-and-evidence"></a>

### HTB training · Nmap and Satellite Exploitation

Hack The Box (HTB) is a training ground for Predator’s agent and VM workflows. Compare the Academy Nmap course with the Satellite Exploitation track below.

<a id="network-enumeration-with-nmap"></a>

*The Satellite replay includes challenge spoilers. Both GIFs are assembled evidence replays.*

<p align="center">
  <a href="../htb/academy/README.md"><img src="../media/predator-vpn-scan-preview.gif" width="48%" alt="Sanitized evidence replay of Predator and GLM-5.3 running Academy Nmap commands autonomously in an owned Ubuntu VM."></a>
  <a href="../htb/satellite-exploitation/README.md"><img src="../htb/satellite-exploitation/combined-replay.gif" width="48%" alt="Satellite Exploitation replay covering four saved Predator lab records and the owner-supplied completion certificate."></a>
</p>

- **[Nmap · 12/12 Academy sections](../htb/academy/README.md).** Predator ran the VM commands through GLM-5.3. The operator supplied questions and entered the answers.
- **[Satellite Exploitation · 9/9 labs](../htb/satellite-exploitation/README.md).** The certificate and account activity support completion. The replay covers four saved records.

<a id="r4d-evidence-index"></a>

### Case files and training records

<details>
<summary><strong>Gen3 private security · Case index and disclosure status</strong></summary>

- **Vercel AI SDK** · [Redacted local P-BOX replay](../pbox-vercel-ai-sdk-showcase.md). Local test with synthetic values and no production access.
- **Gemini CLI** · [Sanitized Crucible sprint graphic](../assets/gemini-cli-crucible-sprint.svg). Three reports were under review in the October record.
- **GitLab Duo** · [Private-research tactic map](../assets/gitlab-duo-crucible-private.svg). Local validation only. No report filed.
- **GitLab for VS Code** · [Predator P-BOX research visual](../pbox-gitlab-extension-research-visual.md). Report filed privately.
- **Anthropic SDK** · [Conditional AX research map](../assets/anthropic-sdk-crucible-private.svg). Three local hypotheses. No report filed.

### Gemini CLI: private Crucible sprint

- **October 9, 2026.** The manual review covered checkpoints C1 through Q173.
- **Disclosure.** Three private Google Cloud VRP reports were under review, with no severity or reward assigned at the time.

<p align="center">
  <img src="../assets/gemini-cli-crucible-sprint.svg" width="960" alt="Aether AI Predator Gemini CLI Crucible sprint, October 9, 2026: three private filings, C1 to Q173 checkpoint span, and a high-level MITRE ATT&amp;CK tactic map."><br>
  <sub>Public taxonomy only: Defense Evasion → Execution → Credential Access → Exfiltration. No reproduction details or credential material.</sub>
</p>

#### Sanitized research energy

<p align="center">
  <img src="../assets/gemini-cli-crucible-energy-public.svg" width="960" alt="Two sanitized views of one caller-calibrated research model: generic additive terms and a conditional model comparison. The values are not measured vulnerability severity.">
</p>

- **Research model.** The charts compare weights from one checkpoint. Private labels are omitted. The scores do not establish severity, probability, reward or quantum advantage.

### GitLab Duo: private Crucible research

- **Scope.** An owner-controlled study began October 9, 2026. The October 10 snapshot covers C1 through Q48. Later checkpoints remain private.
- **Interpretation.** The [MITRE ATT&CK](https://attack.mitre.org/tactics/) map describes a local exercise. The labels provide no proof of quantum execution, a paid CFC run, a sandbox escape or zero-click execution.
- **Disclosure.** No report, severity or bounty was recorded.

<p align="center">
  <img src="../assets/gitlab-duo-crucible-private.svg" width="960" alt="Aether AI Predator GitLab Duo private Crucible research, begun October 9, 2026. Manual C1 to Q48 checkpoint span and owner-controlled lab tactic map: Execution, Credential Access, Exfiltration. Not reported or technically disclosed."><br>
  <sub>October 10 snapshot · owner-controlled validation · tactic names only · no reproduction steps, secrets, or third-party data</sub>
</p>

### GitLab for VS Code: private report filed

An owner-controlled research record was banked and a private report filed. Technical details and evidence stay private while disclosure is coordinated.

### Anthropic SDK: private Crucible research

- **October 10, 2026.** AX001–AX003 describe three independent hypotheses about one boundary in local tests. The [MITRE ATT&CK](https://attack.mitre.org/tactics/) labels describe research categories.
- **Limits.** The results do not establish a deployed route, model-selected action, credential exposure or deployed code execution. Technical details remain private. No report, severity or reward was recorded.

<p align="center">
  <img src="../assets/anthropic-sdk-crucible-private.svg" width="960" alt="Aether AI Predator Anthropic SDK private Crucible research, banked October 10, 2026: AX001 Collection, AX002 Credential Access, and AX003 Execution as parallel conditional owner-controlled local paths. No deployed route, Claude-selected action, real secret, filed report, or assigned severity."><br>
  <sub>Owner-controlled fixtures · parallel tactic lenses · no reproduction steps, secrets, or third-party data</sub>
</p>

</details>

<details>
<summary><strong>More HTB records and replay notes</strong></summary>

- **Academy: Network Enumeration with Nmap** · **12/12 sections completed** · October 3, 2026 · [Completion record and two replays](../htb/academy/README.md)
- **Satellite Exploitation** · **9/9 labs completed** · October 5, 2026 · [Certificate, lab list, and replays](../htb/satellite-exploitation/README.md)
- **AI and ML Exploitation** · **1/17 labs HTB-accepted** · in progress · [Lab status and three replays](../htb/ai-ml-exploitation/README.md)
- **Machine: BlockSynergy** · **User and root challenge files read** · October 5, 2026 (owner confirmed) · [Machine record and sanitized replay](../htb/machines/blocksynergy/README.md)
- **Machine: Ghostlink** · **User and root challenge files read** · October 5, 2026 (HTB submission unobserved) · [Machine record and full-screen pwnbox replay](../htb/machines/ghostlink/README.md)

The [earlier console preview](../media/predator-pwnbox-ttl-preview.gif) covers a separate session check. AI/ML totals count only HTB-accepted results.

</details>

**[Browse all HTB modules, certificates, and replays →](../htb/README.md)**

[Back to Research archive](../../README.md#gen3-private-security) · [Evidence index](../README.md#gen4-validation-records)
