<h1 id="predator-gen4" align="center"><a href="https://aethersystems.net/"><img src="docs/assets/pr4dator-gen4-banner.png" width="960" alt="Predator Gen4 by Aether AI"></a></h1>

**Predator Gen4** is Aether AI’s self-hosted platform for authorized penetration testing, incident response and offline recovery. **[R4D](#security-workflows)**, its autonomous AI red team, works within limits signed by the system owner. Reviewers can trace a finding back to its source and check whether a retest covered the installed repair.

**[Watch the 49-second R4D review](docs/media/predator-console/engagement-review.mp4)** · [Verify a signed sample](#try-predator-verify) · [Explore Predator](#explore-predator) · [Access](#access-and-participation)

<a id="engagement-demo"></a>

<p align="center">
  <a href="docs/media/predator-console/engagement-review.mp4"><img src="docs/media/predator-console/engagement-graph.png" width="960" alt="R4D exploration graph. A highlighted finding has verified lineage and a modeled status. Dashed outlines identify unverified records."></a><br>
  <sub>Private Console · Synthetic engagement · <a href="docs/media/predator-console/engagement-review.mp4">Watch the review (MP4)</a> · <a href="docs/media/predator-console/engagement-graph.png">Full-size graph</a> · <a href="docs/media/predator-console/engagement-record.png">Inspect the selected record</a></sub>
</p>

**Why does the highlighted finding still say “Modeled”?** The Console can verify how the finding entered the record. Confirming the finding requires separate evidence. [Follow this case](docs/guides/console.md#engagement-review) or [compare Predator with ARTEX](docs/comparisons/artex.md).

**Aether AI LLC** maintains Predator and all of its open-source tools. The Console and operator software are private. This repository includes [public verification tools](packages/README.md), [sample evidence](tools/mission-pack-vectors/valid) and [research](docs/README.md#gen4-validation-records).

**Demos** · [R4D](#engagement-demo) · [Console](#console-demo) · [T4LON](#t4lon-demo) · [DNS → R4D](#t4lon-dns-demo) · [P-BOX](#ghostlink-p-box) · [BLU4](#blu4-demo) · [Satellite → BLU4](#satellite-demo) · [ATL4S](#atl4s-demo)

<a id="how-it-works"></a><a id="how-a-mission-becomes-reusable-evidence"></a>
<a id="predator-subsystem-map"></a>

## How an engagement works

The owner signs the scope, permitted actions and expiration time. R4D records the assessment against that scope. A reviewer can start with an asset to check coverage or follow a finding back through the exploration graph.

```mermaid
flowchart LR
    A["Signed scope"] --> B["Authorized assets"]
    A --> C["R4D mission records"]
    C --> D["Exploration history"]
    B --> E["Coverage review"]
    C --> E
    D --> G["Engagement review"]
    E --> G
    G --> H["Repair and retest"]
    G --> I["Signed report"]
```

Anyone can [check the signature and files in a report](#verify-a-mission) without the Console. A finding stays open until independent evidence shows the repair worked.

Each part has one job:

- **[R4D](#security-workflows)** tests what the owner approved and records every step.
- **[T4LON](#t4lon)** shows what outsiders can see. [R4D starts from it](#t4lon-r4d), and BLU4 learns its blind spots. Its control part, [F4CUS](#t4lon-control), works inside software the way a person does and checks each result.
- **[P-BOX](#p-box)** gives you a throwaway Linux machine to rehearse a change.
- **[BLU4](#defensive-swarm-and-watchdog)** checks what the sensors report against the owner’s response policy.
- **[ATL4S](#atlas-delivery)** delivers approved repairs to sites with no internet connection.

[Open the subsystem map](docs/assets/predator-subsystem-map.svg) · [Find a workflow by role](docs/guides/reference.md#where-to-start) · [Glossary](docs/guides/reference.md#glossary)

<a id="where-to-start"></a><a id="what-you-get"></a>
<a id="what-has-been-validated"></a><a id="platform-capabilities"></a>
<a id="start-here"></a>

## Explore Predator

| I want to… | Start here |
| --- | --- |
| Trace a finding or inspect coverage | [R4D engagement review](#r4d-engagement) · [Console](#r4d-console) |
| Run an authorized penetration test | [R4D · Autonomous AI red team](#security-workflows) |
| Find what outsiders can learn about your systems | [T4LON · Recon and map](#t4lon) |
| See what your DNS tells an attacker | [T4LON · DNS layer](#t4lon-dns) |
| Spot wireless attacks near you | [T4LON · Wireless attacks](#radio-check) |
| Start a test from what outsiders can see | [T4LON → R4D](#t4lon-r4d) |
| Trace duplicate receipts to a single payment | [T4LON · F4CUS control](#t4lon-control) |
| Open a desktop or build a lab | [P-BOX](#p-box) |
| Investigate an incident | [BLU4](#defensive-swarm-and-watchdog) |
| Check a satellite link and its record | [BLU4 · Satellite link](#satellite) |
| Deliver a repair offline | [ATL4S](#atlas-delivery) |
| Verify an assessment offline | [Predator Verify](#try-predator-verify) |
| Compare experiments | [GenPool](#genpool-research) |
| Train and replay | [Model 1 and Nano](#model-1-and-self-improvement-research) · [Model 2](#model-2) |

[Benchmarks](#public-studies-and-results) · [Research archive](#gen3-private-security) · [All guides](docs/README.md#product-guides)

<a id="security-workflows"></a><a id="live-predator-red-team"></a>
<a id="r4d--authorized-offensive-security"></a><a id="r4d--authorized-security-testing-in-p-box-and-htb"></a>
<a id="authorized-security-testing--r4d"></a>

<a id="r4d--test-applications-and-review-releases"></a>

## R4D · Autonomous AI red team for authorized penetration testing

<p align="center"><img src="docs/assets/r4d-banner.png" width="960" alt="R4D · Aether AI red team"></p>

R4D coordinates AI agents on an authorized engagement. The owner specifies the systems, permitted actions and time limits. Operators can review decisions, take control of a session or stop the work.

- **Scope.** Tie each assessment to the approved environment, source revision and evidence budget.
- **Analysis.** Keep model suggestions separate from observations that a reviewer can verify.
- **Reporting.** Trace each finding to its source, record conflicting evidence and follow the repair through retest in the [Console](#investigations-and-reports).

[T4LON](#t4lon) · [Wireless attacks](#radio-check) · [Enterprise security](#enterprise-security) · [Diagnostics](#diagnostics-and-evidence) · [Operator tools](#engineering-and-operator-tools) · [Crucible](#crucible-adaptive-quantum-threat-modeling) · [Attack-chain map](#attack-chain-library) · [CVE catalog](#cve-catalog-and-database) · [Nano × R4D](#nano-language-and-its-search-mechanics)

<a id="r4d-engagement"></a>

### Assets and exploration history

In **R4D → Engagements**, open a case and switch between the approved inventory and the records behind each finding.

- **Assets.** Inspect the host expressions and repositories in each signed scope revision. An exact repository reference connects a mission to an inventory entry. A matching address alone leaves the relationship unresolved.
- **Exploration graph.** Search task records and mission journals together. Select a step, fact or finding to see its direct relationships and open its original graph.
- **Evidence.** Check which records agree, which conflict and which are missing. Crucible preserves the reasoning behind a decision.
- **History.** Compare related scope revisions. If a finding disappears after a scope change, the Console flags the missing comparison. Disappearance alone cannot establish a repair.

[Review the selected record](docs/guides/console.md#engagement-review) · [Compare with ARTEX](docs/comparisons/artex.md) · [Watch the repair walkthrough](#console-demo)

### What coverage measures

In the [recorded example](#engagement-demo), the signed scope lists **two entries**. One has an explicit link to a mission. The Console reports **1 of 2** and leaves the other entry unresolved.

| Measure | Question it answers |
| --- | --- |
| Inventory coverage | Which entries on each scope receipt have an explicit assessment link? |
| Assessment completion | Which signed missions have a final stop in their own journals? |
| Freshness | Which sources with comparable timestamps were read at the snapshot cutoff? |
| Verification | Which signed findings have verified check evidence? |
| Repair | Which findings have a recorded, applicable repair without a rollback? |
| Retest | Which eligible retest requests produced a verified result? |
| Source visibility | Which review sources were available in the snapshot? |

A repair and a retest can both be recorded while their relationship remains unknown. Check the [evidence behind the decision](#investigations-and-reports) before closing a finding.

<a id="t4lon"></a>

### T4LON · See your systems the way an outsider does

<p align="center">
  <a href="docs/assets/t4lon-logo.jpg"><img src="docs/assets/t4lon-logo.jpg" width="260" alt="T4LON. A black and red claw above the word T4LON in white pixel letters, with the 4 in red."></a>
</p>

**What can a stranger on the internet learn about your systems?** T4LON, Predator’s open-source intelligence (OSINT) layer, helps you find out first. It reads what is already public about your own assets, puts it on a map and lets Predator act on it inside software, with your approval.

<a id="t4lon-demo"></a>

<p align="center">
  <a href="docs/media/t4lon/t4lon-demo.mp4"><img src="docs/media/t4lon/t4lon-demo.gif" width="960" alt="T4LON runs Recon on a synthetic domain and maps its names and servers at an office in Lakewood Ranch, Florida and the DigitalOcean NYC1 region. F4CUS then finds the server no sensor watches, flags a dangling DNS name and files a fix that Predator Verify checks."></a><br>
  <sub>Scripted local demo · Synthetic names, hosts and findings · Map view in development · <a href="docs/media/t4lon/t4lon-demo.mp4">Watch with playback controls (57 seconds)</a></sub>
</p>

<a id="t4lon-recon"></a><a id="t4lon-map"></a>

<p align="center">
  <a href="docs/guides/t4lon.md#recon"><img src="docs/assets/card-t4lon-recon.svg" width="32%" alt="Recon: what outsiders can see. Nine checks on names, DNS, mail, certificates, code and servers. Your assets only, signed evidence."></a>
  <a href="docs/guides/t4lon.md#map"><img src="docs/assets/card-t4lon-map.svg" width="32%" alt="Map: where your systems are. Every proven name on your sites, with each site's sensor coverage. In development, nothing guessed."></a>
  <a href="#t4lon-control"><img src="docs/assets/card-t4lon-control.svg" width="32%" alt="Control, F4CUS: Predator at the keyboard. Works in software like a person, checks each result, stops on cue. You approve, it verifies."></a><br>
  <sub>Recon is built and tested on test data · The map is in development · F4CUS is a private Studio prototype</sub>
</p>

**Also in T4LON**

- **Services outsiders can see.** T4LON can record what a public scanner lists on addresses you’ve proven are yours, then show what appeared, disappeared or changed. Tested on sample data; it hasn’t used the live scanner yet.
- **Fewer false certificate alerts.** The daily countdown to a certificate’s end date no longer counts as a change. A certificate that was replaced, has ended or is newly close to its end still does.
- **Beyond the internet.** Spot [wireless attacks](#radio-check) near you. T4LON also draws the page BLU4 uses to check a [satellite link](#satellite).

<a id="t4lon-red-and-blue"></a>

```mermaid
flowchart LR
    S["Your signed scope"] --> R
    A["Your approval"] --> C
    subgraph T4LON["T4LON"]
        R["Recon · OSINT<br/>what outsiders can see"] --> M["Map<br/>where your systems are"]
        C["Control · F4CUS<br/>works in software for you"]
    end
    R --> RED["R4D · red<br/>tests start from outside evidence"]
    R --> BLUE["BLU4 · blue<br/>blind spots and outside changes"]
    M --> BLUE
    C --> RED
    C --> BLUE
    C --> X["Other work<br/>investigations, checks and reports"]
    classDef part fill:#161616,stroke:#e11d2a,color:#ffffff
    classDef input fill:#111827,stroke:#9ca3af,stroke-dasharray:4 3,color:#ffffff
    classDef other fill:#1f2430,stroke:#9ca3af,color:#ffffff
    classDef red fill:#7f1d1d,stroke:#f87171,color:#ffffff
    classDef blue fill:#1e3a8a,stroke:#60a5fa,color:#ffffff
    class R,M,C part
    class S,A input
    class X other
    class RED red
    class BLUE blue
    style T4LON fill:#0b0b0b,stroke:#e11d2a,color:#ffffff
    linkStyle default stroke:#9ca3af,stroke-width:1.6px
```

<a id="t4lon-dns"></a>

#### The DNS layer · The internet’s phone book

**What does your DNS tell an attacker?** Every name you publish is a listing in the internet’s phone book. It gives the address a computer should call, or forwards to another name, an alias. Anyone can read those listings, and attacks usually start there. T4LON reads them first. It takes your names from the public certificate logs, never guesses one, looks each one up once through a single resolver, and checks every answer against your signed scope.

<a id="t4lon-dns-demo"></a>

<p align="center">
  <a href="docs/media/t4lon/t4lon-dns-r4d.mp4"><img src="docs/media/t4lon/t4lon-dns-r4d.gif" width="960" alt="T4LON reads the DNS phone book for a synthetic domain: seven names are proven, one alias dangles, one name answers from outside the signed ranges and the mail policy weakened. The evidence goes to R4D engagement ENG-07, which matches each change to attack chains, leaves the out-of-scope name alone and drafts a verified finding for the dangling alias."></a><br>
  <sub>Scripted local demo · Synthetic names, addresses and findings · Screens drawn for the demo · <a href="docs/media/t4lon/t4lon-dns-r4d.mp4">Watch with playback controls (45 seconds)</a></sub>
</p>

A synthetic example for `aether-demo.test`:

| Listing | Points to | What T4LON sees |
| --- | --- | --- |
| `api` | `203.0.113.21` | **Proven yours.** The address is inside your signed ranges. |
| `status` | `203.0.113.13` | **New** since your last accepted look. Did your team add it? |
| `promo` | `192.0.2.44` | **Not proven.** The address is outside your signed ranges, so nothing contacts it. |
| `legacy-cdn` | an alias to `aether-demo.cdn-old.example`, which no longer exists | **Dangling alias.** Whoever registers that name could answer as yours. T4LON flags it and claims nothing. |
| Mail records | DMARC `none`, changed from `quarantine` | **Mail changed.** Mail that fakes your domain is no longer held back. |

Names in a certificate that aren’t under your domains are counted and dropped, never looked up. Every answer is recorded once and replays offline. [More on the DNS layer](docs/guides/t4lon.md#the-dns-layer)

<a id="radio-check"></a>

#### Wireless attacks · What the ESP32 hears

**Is someone using Wi-Fi or Bluetooth against you?** A small ESP32 sensor listens to the signals around you. R4D compares a day of those signals with a normal day you approved and points out what changed.

| Attack | What happens | What the sensor picks up |
| --- | --- | --- |
| **Fake Wi-Fi network** | Someone knocks your devices off Wi-Fi so they join a fake network with the same name, where passwords can be stolen. | A burst of disconnect messages |
| **Planted device** | Someone leaves a small gadget at your site as a way into your network. | An unknown Bluetooth device that stays for 20 minutes or more |
| **Hidden tracker** | Someone hides a tracking tag in your bag or car to follow you. | The same tag in several places while you carry the sensor |
| **Camera surveillance** | Roadside cameras record where you go along your usual routes. | A signal like a known camera’s |
| **Sensor tampering** | Someone blocks, removes or copies the sensor so it misses everything else. | The sensor goes silent, stops hearing signals or shows up twice |

- **A clue, not proof.** A faulty router can also cause disconnects, and an unknown device may belong to a neighbor.
- **Silence isn’t an all-clear.** If the sensor was off or missed too much, R4D tells you.
- **Daily brief.** One short page shows what changed, what to check next and what’s still unknown.
- **You stay in control.** The sensor never connects to the devices it hears. Any follow-up step on one of your systems needs your signed approval.

**Early version.** Aether has tested this only on synthetic data, and you run it by hand. It can’t identify the fake network itself yet, only the disconnects, and it can’t confirm some tracker tags. None of these attack patterns has been verified in real use.

[Radio sensor and phone alerts](#radio-sensor) · [Attack-chain library](#attack-chain-library)

<a id="t4lon-r4d"></a>

#### Red · How T4LON feeds R4D

**Where does an attack start?** With what anyone can see, so R4D starts there too. T4LON’s evidence opens an authorized engagement. It adds evidence, never permission. The [DNS demo](#t4lon-dns-demo) shows it happening.

<p align="center">
  <a href="docs/guides/t4lon.md#red"><img src="docs/assets/t4lon-r4d-path.svg" width="960" alt="From T4LON to R4D in five steps. 1, Seal: what T4LON saw, as signed evidence. 2, Admit: into an authorized R4D engagement, with your approval. 3, Match: each change leads to attack chains. 4, Test: only inside your signed scope. 5, Trace: every finding back to the outside fact."></a><br>
  <sub>Built and tested on synthetic data in the private Gen4 build · No live engagement has used T4LON evidence yet · <a href="docs/guides/t4lon.md#red">The whole path</a></sub>
</p>

R4D’s scanner sorts every change into one of thirteen kinds, and most kinds lead to the attack chains that use them. The newest, a change in a listed service, doesn’t lead to one yet. A dangling alias leads to chains about taking over a DNS name. A weakened mail policy leads to spoofed-sender phishing. The model pinned to each chain sees outside text only as quoted data, a step that touches a host needs your approval, and a name outside your scope is left alone.

<a id="t4lon-blue"></a>

#### Blue · How T4LON helps BLU4

T4LON shows your defenders what they can’t see from inside: names with no sensor behind them, and outside changes nobody on your team made. It only informs. It never starts, raises or extends a BLU4 response; BLU4’s own response policy decides that.

**T4LON’s ground rules.** Its internet checks look only at assets your signed scope proves are yours and keep nothing about people. T4LON never touches anyone else’s systems. Every answer is recorded once and replayed offline. Nothing runs without your approval, and a model never picks the target.

<a id="t4lon-control"></a><a id="f4cus"></a><a id="what-f4cus-can-review"></a>

#### Control · F4CUS

**Your computer. Your context. Your control.** F4CUS works in software the way a person does: it reads the screen, takes a step and checks the result before going on. That lets Predator take on red missions, blue investigations and everyday tasks outside security. The aim is any software you can see on a screen. Today it runs in browsers in the private Gen4 research build, where you can describe a task, correct it as the screen changes and take control at any step.

<a id="f4cus-demo"></a>

<p align="center">
  <a href="docs/media/f4cus/f4cus-one-order.mp4"><img src="docs/media/f4cus/f4cus-one-order.gif" width="960" alt="F4CUS, T4LON’s control part, traces two receipts to one $128 payment, checks guest checkout and reopens the report attached to case NS-042."></a><br>
  <sub>Scripted local demo · Synthetic orders · <a href="docs/media/f4cus/f4cus-one-order.mp4">Watch with playback controls (53 seconds)</a></sub>
</p>

**One order, two receipts.** Did the customer pay twice? F4CUS reproduces the checkout in a local lab and follows the order into the payment ledger. A retry sent a second receipt, and the ledger shows **one $128 charge**.

| Mode | Who controls the next step? |
| --- | --- |
| **Show me** | F4CUS highlights the control. You make the change. |
| **Work with me** | Review each proposed action before it runs. |
| **Handle it** | Delegate approved, reversible actions. Other changes still require review. |

**What F4CUS can do now**

- **Count what you mean.** Ask for a word count that leaves out blank lines, and it asks which passage to count instead of guessing.
- **Answer during slow moments.** Simple commands, such as a word count or a CSV check, still work while the model loads. This was tested with a simulated load, not a real model.
- **Compare spreadsheets.** Find real changes in dates, times, true/false values and formulas. Many differences that come only from how a file was saved are ignored.
- **Edit one passage in a Word document.** You approve the change, and the rest of the document keeps its formatting.
- **Check slides and charts.** It spots hidden slides and refuses a chart scale that would hide the bars.
- **Read tables in PDFs.** Before it reads a scanned page, it checks that English text recognition (OCR) is installed and tells you if it’s missing.
- **Review web pages and forms.** Compare saved pages and preview a form change. Nothing is submitted.
- **Find duplicate files with less work.** Only files of the same size get the full check.
- **Stop when you speak.** Talking cancels the reply it was preparing. This was tested with generated audio, not a live microphone.
- **Show Chinese and Japanese replies sentence by sentence** as they are written.
- **Ignore out-of-date answers.** If you change the draft or pick another file, a late result can’t replace your newer work.
- **Recover saved work.** It checks each exported file again, tells you if the check fails and can restore earlier versions after a restart.
- **Keep edits and their sources together.** When a suggested edit comes with citations, you accept or reject them as one choice.

| Test on sample files · December 26, 2026 | Result |
| --- | --- |
| Browser reviews, all on the same build | **75 of 75** passed (74 with an older version of the test tool) |
| Developer tasks, in Node.js and again in the Studio app | **12** of 50 planned tasks run, all passed both times |
| Documents and slides in LibreOffice | **4** of 75 planned tasks run, all passed |
| Spreadsheets in LibreOffice | **3** of 75 planned tasks run, all passed |

The full 500-task test isn’t finished. Word, Excel and PowerPoint files were tested in LibreOffice, not yet in the Microsoft apps.

In earlier offline tests, F4CUS verified **800 of 800** drafts where the previous controller managed 400, refused all **200** revoked attempts, recovered its evidence after **100 of 100** restarts and took no new action in **1,000** takeovers. Its median review in local Chromium tests was **30% faster**. The draft simulation used one sample app and made no model calls. Live model accuracy and desktop control are still being evaluated.

[T4LON guide](docs/guides/t4lon.md) · [F4CUS guide](docs/guides/f4cus.md) · [How F4CUS was measured](docs/guides/f4cus.md#how-the-results-were-measured) · [Outside-view format note](docs/research/blu4-outside-view-v1.md) · [↑ Explore](#explore-predator)

<a id="the-cli-crucible-and-the-research-loop"></a><a id="crucible-adaptive-modeling-and-quantum-depth"></a>
<a id="crucible-adaptive-quantum-threat-modeling"></a><a id="crucible--adaptive-quantum-threat-modeling"></a>
<a id="adaptive-quantum-threat-modeling--crucible"></a>

<a id="crucible-adaptive-lockpick"></a><a id="crucible--review-a-decision"></a>

### Crucible · Adaptive lockpick

**How does R4D choose what to try next?** The way a lockpick works a lock. Crucible holds on to what is already proven, tries the most promising pin first and adapts after every click or miss.

<a id="crucible-fan-out-depth"></a><a id="the-lock-part-by-part"></a>

<p align="center">
  <a href="docs/assets/crucible-lockpick.svg"><img src="docs/assets/crucible-lockpick.gif" width="960" alt="Crucible lockpick diagram. Each pin represents a proposed explanation. A verified result needs a software receipt. Unresolved questions carry forward."></a><br>
  <sub>Four illustrative pins · The number of checks varies by run · <a href="docs/assets/crucible-lockpick.svg">Open the full-size static diagram</a></sub>
</p>

<a id="what-happens-in-one-cycle"></a><a id="the-compounding-loop"></a>
<a id="the-compounding-loop-quantum-depth-over-ratchet-cycles"></a><a id="quantum-depth"></a>

- **Tension wrench · evidence gathered, tests that pass and questions still open. It holds the lock steady between rounds.
- **Pins · Each pin is one candidate the models idea from the checkpoint: a possible explanation of an attack, failure, or a possible repair.
- **Choosing the next pin · the ranking.** When a scoring model is available, Crucible turns the candidates into one scoring problem, a QUBO (quadratic unconstrained binary optimization), and tries the best-scoring pin first. The problem can be solved classically, in a quantum circuit simulator or on IBM quantum hardware, and every run records which method it used. The score only sets the order.
- **The click · the proof.** A pin sets only when a check on the real software returns a receipt. Misses, conflicts and inconclusive results are kept too.
- **Ratchet · the next round.** Each result becomes the next checkpoint (C0 → Q1 → C1 → Q2 → …), so every round starts from verified evidence instead of from scratch. Quantum depth counts how many quantum-method steps build on each other this way.
- **Working the set pin · the repair.** A proposed fix gets its own regression test. Reopen the original decision to see what was known before a change or rollback.
the result produces an attack and repair chain to pinned fixes.
In the [CharLS study](docs/research/charls-q3.md), on real image-codec source with faults put in on purpose, the third round closed a repair left open at the second checkpoint. Protected tests went from 16 of 24 to 24 of 24, with every earlier pass kept. None of these studies has shown a quantum advantage yet.

[How one round works](docs/guides/r4d.md#what-happens-in-one-cycle) · [Quantum depth](docs/guides/r4d.md#quantum-depth) · [Crucible evidence rules](docs/research/crucible-evidence-contract.md)

<a id="engineering-and-operator-tools"></a><a id="clean-worktrees-and-unlimited-context"></a>
<a id="predator-rc-browser-views-and-ctf-work"></a><a id="the-private-cli-around-it"></a>
<a id="codepro-and-system-2"></a><a id="the-operator-workspace"></a>
<a id="predator-features"></a><a id="operator-tools-and-coordination"></a>

### Operator tools and shared context

- **Predator CLI.** Every task runs against an approved mission, a pinned source revision, its own workspace and its own evidence pool.
- **Predator RC.** Watch a live session, take the controls and hand them back. Private preview.
- **CodePro.** Hands out work inside the approved scope and gives each model the mission records it needs.
- **System-2.** Keeps [one shared record](docs/research/quantum-comm-ops.md#system2-evidence-accounting) of what each worker claimed, the sources behind it and what is still open.
- **Protocol 1.** Ask JEV for a second opinion. It only advises; a check on the real software decides.

<a id="ucl"></a><a id="ucl--model-agnostic-context-and-memory"></a>
<a id="model-agnostic-context-and-memory--ucl"></a><a id="agentpool-circuitpool-and-protocol-1"></a>

#### Memory and coordination

- **[Unlimited Context (UCL)](docs/guides/r4d.md#ucl).** Keeps mission records and their sources across sessions. When a host turns on recall of approved summaries, every recall checks access, expiry and revocation again. A summary never counts as proof of a finding.
- **AgentPool.** [Coordinates the workers](docs/guides/r4d.md#engineering-and-operator-tools) on a mission and collects their evidence.
- **CircuitPool.** Keeps procedures that worked next to the attempts that failed. Before one is reused, it checks compatibility, current evidence and authorization. Every new repair needs its own approval.
- **[GenPool](#genpool-research).** Turns open findings into proposed follow-up experiments. Training on them locally needs separate consent in [Training Studio](#training-studio).

<a id="agent-browser-and-http"></a>

### Browser and service checks

<p align="center"><a href="https://github.com/AetherAi4/agent-browser"><img src="docs/assets/agent-browser-readme-badge.png" width="120" alt="Agent Browser"></a></p>

- **[Agent Browser](https://github.com/AetherAi4/agent-browser).** Share a self-hosted Chrome session with an operator. In the [recorded demo](https://github.com/AetherAi4/agent-browser#readme), the operator takes over for two-factor authentication and hands control back.
- **HTTP checks.** Compare a service response with the rendered page. Keep both observations when they disagree.
- **Publication review.** Check scripts, assets and third-party integrations against the approved release.
- **Application retests.** Repeat a customer journey before and after a change. In a local trial, the browser followed an order through confirmation while HTTP checks measured availability. [Browser and HTTP evidence](docs/guides/r4d.md#agent-browser-and-http)

### Enterprise security

Review owner-approved exports and software artifacts offline. A check can report a match, a difference or insufficient evidence. Stale and incomplete exports stay unresolved.

#### Identity, cloud and data

- **Active Directory.** Compare privileged groups, delegated access and permissions with the approved baseline.
  - Review Kerberos policy, domain trusts and Group Policy hashes.
- **Smart cards.** Check signed PIV and CAC observations from an enrolled reader.
  - Review certificate validity, trust and revocation. Distinguish control of a key from a successful sign-in.
- **AWS.** Review one account and region at a time. Compare IAM grants, trust relationships and administrative changes with CloudTrail coverage.
  - Check storage, encryption, logging and backups. Compare S3 access settings with Terraform or CloudFormation exports.
- **SQL Server.** Review authentication, auditing, database encryption and encrypted connections from sanitized exports.
  - Compare administrator privileges, linked servers and scoped SCCM roles. Missing audit evidence leaves the result open.

<a id="sql-server-clip"></a>

**Synthetic evaluation.** The [SQL walkthrough](docs/media/predator-console/sql-audit-watch.mp4) covers 24 review cases and 37 watchdog cases. The repair was simulated. Native execution and automatic integration across the enterprise checks remain unverified.

#### Source, builds and assessment planning

- **Azure DevOps.** Follow a source revision through its build and deployment approvals.
  - Check branch protections, required reviewers, service connection owners and variable protection without recording secret values.
- **Source code.** Search a repository snapshot at a specific commit. Trace Python definitions, calls and imports to individual lines.
  - Compare revisions, flag changes outside the approved set and reuse analysis for unchanged files.
- **PowerShell.** Inspect functions, parameters and module references without running the script. Compare its hash with the approved revision.
- **Assessment planning.** Choose from 12 profiles and compare tool requirements with signed P-BOX inventories.
  - Track completion, supporting evidence and policy compliance separately.
- **Scheduled reassessment.** Repeat checks when new evidence arrives, maintenance ends or a repair is recorded.
  - Combine duplicate triggers, recheck authorization and consult the journal before retrying an uncertain publication.

[Enterprise checks](docs/guides/r4d.md#enterprise-security) · [Assessment walkthrough](docs/media/predator-console/enterprise-checks.mp4)

<a id="binary--diagnostics"></a>

### Diagnostics and evidence

- **Linux binaries.** Inspect 32-bit and 64-bit ELF files in either byte order without running them.
  - Identify x86, x86-64, ARM, ARM64, RISC-V, MIPS and PowerPC builds. Read the GNU build ID, dependencies and embedded resources.
  - Compare file and section hashes with a signed inventory. In a synthetic example, the comparison traced a changed resource to `.rodata`.
- **Application history.** Compare the last healthy observation, first failure and state after restart. Flag conflicts between installed and running versions.
- **Recovery review.** Check whether the application loaded the approved build and resumed the task users depend on.

#### Evidence tools

- **Data inspection.** Read JSON and XML, normalize Unicode and timestamps, and decode Base64, hexadecimal and URL-encoded values locally. Preserve the originals.
- **Integrity checks.** Compare SHA-256 and SHA-512 digests with a signed manifest. Identify missing, changed or duplicate files and trace each transformation.
- **Offline references.** Search signed guidance by title or topic. Identify stale, superseded or conflicting revisions.

[Binary & Diagnostics](docs/guides/r4d.md#binary--diagnostics) · [Watch the sample analysis](docs/media/predator-console/binary-diagnostics.mp4) · [Evidence tools](docs/guides/r4d.md#evidence-tools)

<a id="research-sources"></a><a id="attack-chain-coverage"></a>
<a id="mitre-attck-chain-library"></a><a id="where-the-pins-come-from-the-attck-chain-library"></a>

### Attack-chain library

The **V17 catalog covers 426 research chains in 18 categories**. Each chain describes a hypothesis that needs separate verification. Most chains lack a calibrated scoring model.

<p align="center">
  <a href="docs/assets/attack-buckets-v16.svg"><img src="docs/assets/attack-buckets-v16.svg" width="960" alt="V16 attack-chain research map with 424 chains, 15 MITRE ATT&amp;CK tactic labels and three additional categories for AI injection, MCP and memory safety."></a><br>
  <sub>October 2026 · V16 snapshot · 424 chains · <a href="docs/assets/attack-buckets-v16.svg">Open the full-size map</a></sub>
</p>

<a id="research-mode-start-with-a-chain-follow-the-cves"></a><a id="ax--anthropic-sdk"></a>

- **Recorded results.** 13 of the 426 chains now have at least one recorded test result, misses included. The rest are marked unmeasured. Predator doesn’t use these results to choose chains yet. Another 12 radio chains are research only and sit outside the catalog.
- **Categories.** The map separates [MITRE ATT&CK tactics](https://attack.mitre.org/tactics/) from AI injection, [MCP](https://owasp.org/www-project-mcp-top-10/) and memory safety.
- **Dependencies and sources.** Review the conditions a hypothesis assumes and trace each assumption back to the supporting record.
- **Research mode.** Compare explanations with CVE records and look for contrary evidence. Confirm the behavior on the software before recording a finding.

[Catalog and case families](docs/guides/r4d.md#attack-chain-coverage)

<a id="cve-research-catalog"></a>

### CVE catalog and database

**Does an advisory apply to the installed build?** R4D compares the software inventory with imported advisories and checks whether a fix took effect.

- **Affected products.** Look up a CVE ID in [CVE JSON 5.x records](https://github.com/CVEProject/cvelistV5) to review affected products and linked advisories.
- **Risk context.** NVD adds technical details. CISA’s Known Exploited Vulnerabilities catalog records documented exploitation. FIRST’s EPSS estimates its likelihood.
- **Dependency review.** Compare CycloneDX 1.5 inventories with pinned OSV advisories for PyPI and npm. Retain signed exceptions and conflicting evidence.
  - R4D’s Java coverage is limited to an offline Log4Shell exercise that distinguishes Log4j Core from API-only inventories.
- **Review history.** Log which shortlisted records Predator read before ranking them. Search guidance across languages and trace each record to its source.
- **Advisory history.** Reassess inventory against signed vendor, CVE and OSV records. Track revisions, withdrawals and superseded guidance.
  - Flag conflicts, request missing version evidence and distinguish ATT&CK references from observed activity.
- **Patch status.** Account for fixes backported to older Linux releases. On Windows, check whether an installed update took effect after restart.

<a id="cross-reference-in-research-mode-and-drive"></a>

**Coverage limits.** Drive uses evidence saved for the approved mission. Coverage depends on which records were imported and when. A matching version calls for review. [CVE and dependency checks](docs/guides/r4d.md#cve-catalog-and-database)

<a id="nano-language-and-its-search-mechanics"></a><a id="nano--language-runtime-and-verification"></a>
<a id="nano--rules-search-and-replay"></a>

### [Nano × R4D](https://github.com/AetherAi4/Nano) · Search and verification

<p align="center">
  <a href="https://github.com/AetherAi4/Nano"><img src="docs/assets/nano-x-r4d.png" width="276" alt="Nano × R4D"></a>
</p>

- **Evidence selection.** Nano helps R4D choose the next check. An independent verifier reviews the result before reuse.
- **Repeatability.** Two runs of 19 public examples produced identical records across five selection methods.
- **Evaluation.** The evaluator rejects incomplete or incompatible rules before scoring. Reserved cases remain unscored. The current policy stays in place.

[Three Nano engines](#three-engines) · [Selection experiments](docs/guides/model-and-nano.md#choosing-the-next-defensive-check) · [R4D guide](docs/guides/r4d.md) · [↑ Explore](#explore-predator)

<a id="r4d-console"></a><a id="contract-walkthrough"></a>
<a id="console--one-case-start-to-finish"></a>

## Console · Follow a case from approval to retest

**A test passed. Did it run against the installed repair?** In the walkthrough, the reviewer cannot connect the two records. The Console keeps the finding open.

<a id="console-demo"></a>

<p align="center">
  <a href="docs/media/predator-console/contract-walkthrough.mp4"><img src="docs/media/predator-console/contract-walkthrough.gif" width="960" alt="Console walkthrough showing the signed scope, evidence review, inconclusive retest and offline report check."></a><br>
  <sub>1:43 preview · Sample case with temporary keys · <a href="docs/media/predator-console/contract-walkthrough.mp4">Full walkthrough (7:48, MP4)</a></sub>
</p>

<a id="one-working-day-on-one-screen"></a><a id="console-features"></a>

### What the Console shows

- **Authority.** See who signed the plan, which systems it covers and when permission expires.
- **Decision history.** Reopen the evidence available when someone made a decision. Later observations stay visible without rewriting the original record.
- **Review workbench.** Inspect a finding, compare revisions and preview a report before publishing it.

### Investigations and reports

- **Case notebook.** Keep notes, hypotheses and conflicting observations with the case revision that produced them.
- **Finding review.** Follow a finding through review, repair and retest. Independent recovery evidence is required for closure.
- **Signed reports.** Choose from 12 designs and export PDF, DOCX, HTML, Markdown or JSON. Check the revision, files and signer offline.
- **Control references.** Map report items to NIST SP 800-171 requirements and flag unmapped items. The mapping uses synthetic examples and awaits assessor review.

[Nine Console chapters](docs/guides/console.md) · [Approval trial](docs/research/console-approvals-v1.md) · [Report formats](docs/guides/console.md#investigations-and-reports) · [↑ Explore](#explore-predator)

<a id="p-box-htb-training"></a><a id="p-box"></a>
<a id="disposable-pwnbox-for-autonomous-missions"></a><a id="p-box-predators-disposable-linux-vm"></a>
<a id="p-box-and-local-p-box--disposable-linux-vms"></a><a id="disposable-linux-vms--p-box-and-local-p-box"></a>

<a id="p-box--build-a-lab-and-compare-changes"></a>

## P-BOX · Linux desktops and labs

<p align="center">
  <a href="docs/assets/predator-pbox-logo.jpg"><img src="docs/assets/predator-pbox-logo.jpg" width="300" alt="Predator P-BOX"></a>
</p>

Open a disposable Linux desktop on a private server or a local workstation. Watch a session, take control or use a saved lab to compare two versions of an application.

[Ghostlink replay](#ghostlink-p-box) · [Desktop screenshot](#external-p-box) · [Local demo](#local-p-box) · [Build a lab](#build-your-own-lab)

<a id="ghostlink-p-box"></a><a id="training-evidence--p-box-in-use"></a>
<a id="htb-ghostlink--external-p-box-mission"></a>

### Ghostlink · Recorded P-BOX session

**Training replay · 17.8 MB.** This Hack The Box recording contains challenge spoilers and visible lab command history.

<p align="center">
  <a href="docs/htb/machines/ghostlink/README.md"><img src="docs/htb/machines/ghostlink/Ghostlink-VM-Predator-final-replay.gif" width="960" alt="Recorded Ghostlink training session on Predator’s private-server Linux desktop."></a><br>
  <sub>670 recorded guest frames · Blank browser loads removed · <a href="docs/htb/machines/ghostlink/Ghostlink-VM-Predator-final-replay.gif">Full-size replay</a> · <a href="docs/htb/machines/ghostlink/replay-provenance.json">Frame provenance</a></sub>
</p>

GLM-5.3 assisted with research. The operator completed the final challenge-file reads after recording stopped. [Evidence and operator roles](docs/htb/machines/ghostlink/README.md)

<a id="external-p-box"></a><a id="p-box-vm--private-server-or-vps"></a>

### Private server · Desktop and controls

<p align="center">
  <a href="docs/media/pbox-external.png"><img src="docs/media/pbox-external.png" width="960" alt="Predator's external P-BOX VM showing the Linux desktop, shell tab, guest identity and operator controls."></a><br>
  <sub>External P-BOX on Aether’s private server · Desktop frame from the <a href="docs/htb/machines/ghostlink/README.md">published training recording</a></sub>
</p>

- **Prepare a workspace.** Set the approved scope, session length and evidence to retain.
- **Supervise a session.** Confirm the guest identity, take control of the desktop, hand it back or stop the session.
- **End a session.** The service removes the guest disk when the session ends or expires.

<a id="local-p-box"></a><a id="local-p-box-vm--launch-from-systems"></a>

### Local P-BOX · Launch from Systems

Choose **Systems → Launch P-BOX** on a configured Linux/KVM workstation. The 13-second recording shows the Console and viewer with a simulated guest.

<p align="center">
  <a href="docs/media/pbox-local-demo.gif"><img src="docs/media/pbox-local-demo.gif" width="900" alt="Launch Local P-BOX from Systems, open Shell, list the files, read a sample briefing, then close the viewer and return to the running VM."></a><br>
  <sub><a href="docs/media/pbox-systems.png">Systems screenshot</a> · <a href="docs/media/pbox-local.png">Desktop and evidence panel</a></sub>
</p>

- **Resume your work.** Close the window to disconnect. Choose **Open desktop** to return to the same running VM.
- **Manage the session.** Check time remaining, CPU and memory use. Extend the session from Systems.
- **Start fresh.** Choose **Destroy P-BOX**. The manager verifies cleanup before reusing the workspace.

### Build your own lab

**Will a new policy break checkout?** Save a working copy of your shop, change one rule, then run the same customer journey on both versions and see exactly what changed. [Watch the simulated shop demo](docs/media/pbox-studio/build-your-own-lab.mp4)

- **Environment Studio · build the lab.** Start from one of 12 templates or 36 defensive exercises, or plug in your own components. Check what the lab needs before it runs, save it as a blueprint and go back to an earlier version whenever you like.
- **Experiment Studio · test a change.** List what must keep working, then compare browser results, HTTP responses and nearby services before and after. Repeat checks run on a schedule, duplicates are folded together, and signed evidence can be reopened after an interruption.
- **Research Director · chase an open question.** Turn it into a [GenPool experiment](#genpool-research). You review the proposed checks before anything runs.
- **You stay in control.** Pause at a checkpoint, resume or cancel. In simulated runs, the lab gave back its resources as soon as approval expired or the owner revoked access.

<a id="creator-studio"></a><a id="research-grounds"></a>

### Teach and practice

- **[Creator Studio](docs/guides/p-box.md#creator-studio) · write a course.** Start from 14 original exercises or write your own private lesson, see it the way a learner will and freeze a version.
- **[Research Grounds](docs/guides/p-box.md#research-grounds) · see how people solve it.** Keeps each learner’s first decision and the evidence behind it, so you can compare later attempts and check whether a fix really brought back the expected behavior.
- **Offline practice.** Export signed lessons, workbooks and printable PDFs. Sending practice to [Training Studio](#training-studio) needs separate consent.

### Portable labs

- **Package it.** Pick one of five profiles, choose who receives it and sign it as a `.pbox` file.
- **Check it before you open it.** Confirm who published it, its signature and its version first. Running, sharing and training on it each need their own approval.
- **Share it safely.** An interrupted transfer picks up where it stopped, and you can revoke future access. Copies already downloaded stay with the people who have them.

<a id="p-box-verification"></a><a id="defensive-verification-for-national-security-programs"></a>

**Where this stands.** Aether has tested the studios on local apps with simulated resources, and the transfer preview on synthetic data. Still to come: qualification on native Linux/KVM, independent cleanup checks on customer hardware and offline transfers under a customer’s own keys.

[P-BOX guide](docs/guides/p-box.md) · [Defensive verification](docs/guides/p-box.md#p-box-verification) · [Package formats](docs/guides/p-box.md#portable-labs) · [↑ Explore](#explore-predator)

<a id="defensive-swarm-and-watchdog"></a><a id="blu4--autonomous-defense-and-incident-response"></a>
<a id="blu4--defense-and-incident-response"></a><a id="defense-and-incident-response--blu4"></a>

## BLU4 · Investigate an incident and verify recovery

<p align="center"><img src="docs/assets/blu4-banner.png" width="960" alt="BLU4 · Aether AI defensive blue team"></p>

**What justified the hold, and when was it safe to lift?** Follow the signed observations, owner policy and recovery checks for one sample incident.

[Radio sensor](#radio-sensor) · [Satellite link](#satellite) · [Windows review](#windows-security-review) · [Enterprise watchdogs](#enterprise-watchdogs) · [Web policy](#web-policy-review) · [AntiFlock](#antiflock) · [Scrambler](#scrambler)

<a id="blu4-demo"></a>

<p align="center">
  <a href="docs/media/blu4-console/blu4-one-incident.mp4"><img src="docs/media/blu4-console/blu4-one-incident.gif" width="960" alt="BLU4 follows a sample incident from a sensor alert through a service hold, recovery and offline verification."></a><br>
  <sub>0:58 · Console preview and verifier output from the <a href="tools/blu4-incident-vectors/valid/bundle.json">sample incident</a> · <a href="docs/media/blu4-console/blu4-one-incident.mp4">Watch with playback controls (MP4)</a></sub>
</p>

<a id="the-blu4-loop"></a><a id="how-blu4-makes-a-decision"></a><a id="what-blu4-can-watch"></a>

### Incident analysis

- **Sensor coverage.** [Sensors](docs/research/blu4-sensor-kit-v1.md) report on routes, web traffic, hosts and tool calls. A silent sensor leaves a visible gap.
- **Response authority.** New rules start in observation mode. The owner [limits each action](docs/research/blu4-promotion-ladder-v1.md) by scope and duration.
- **Corroboration.** A [service-wide hold](docs/research/blu4-contract-v1.md) requires two independent types of sensor. In the [sample incident](tools/blu4-incident-vectors/valid/bundle.json), an edge sensor and a host sensor agreed.
- **Incident history.** Match observations to the same asset and revision. Count repeated copies once, preserve disagreements and reopen recurring incidents.

<a id="radio-sensor"></a>

### Radio sensor · ESP32 × BLU4

BLU4 can read a small ESP32 sensor that only listens to nearby Wi-Fi and Bluetooth signals.

- **Coverage.** See when the sensor was listening and when data is missing.
- **Phone alerts.** A strong match sends an encrypted alert to your iPhone, and repeats are grouped.
- **Drive map.** After a drive, see known cameras, what the sensor heard and where it wasn’t listening.

**Still untested.** Alerts and maps in Safari, online map tiles and a real drive. If your phone loses its location for a while, a spot on the map can look more exact than it is. The sensor’s own software is a separate project.

[Wireless attacks in T4LON](#radio-check)

<a id="satellite"></a>

### Satellite link · Health, attacks and defense

**Is your satellite link working, and can you trust the record that says so?** For a remote site, that link may be the only way to reach the outside world. Give BLU4 a file of readings from your own equipment. It shows when the link was up, when it was down and when nobody knows, and it checks that the record hasn’t been changed.

<a id="satellite-demo"></a>

<p align="center">
  <a href="docs/media/t4lon/t4lon-satellite.mp4"><img src="docs/media/t4lon/t4lon-satellite.gif" width="960" alt="T4LON’s satellite page replays one synthetic hour. Solar X-rays pass the warning level, then link readings stop and the status turns unknown. Later the link reports down for five minutes, comes back, and the equipment runs hot. An edited copy of the file is then refused, and a replay gives the same history."></a><br>
  <sub>T4LON’s own satellite page, replayed minute by minute · Captions added · Synthetic readings · No real satellite shown · <a href="docs/media/t4lon/t4lon-satellite.mp4">Watch with playback controls (44 seconds)</a></sub>
</p>

**What it watches**

| Signal | What it tells you | When it stands out |
| --- | --- | --- |
| **Satellite link** | Whether you’re connected | It reports down |
| **Ground station** | Whether the equipment on the ground is working | It reports a fault |
| **Solar activity** | Whether the Sun is giving off strong X-rays, which can disrupt some radio signals | X-rays reach the level of a medium (M-class) solar flare |
| **Equipment temperature** | Whether an ESP32 sensor reads too hot or too cold | Above 60 °C or below −20 °C |

**What you get**

- **One clear status.** Healthy, degraded, outage or unknown. It only says healthy when the link and the ground station both have fresh, good readings.
- **Honest uptime.** Missing time isn’t counted as up or down. In the demo, the link was down for 5 minutes and unknown for about 4, and Predator shows both.
- **BLU4 judges it.** Each signal is marked normal, warning, down or unknown, with the reason and the time.
- **T4LON shows it.** One offline page has the last hour of readings and the latest changes.
- **ATL4S replays it.** It records when each outage began and how it ended. The same file always gives the same history, so someone else can check it offline.

**Attacks and defenses**

| Attack | What happens | What Predator does |
| --- | --- | --- |
| **Jamming** | Someone drowns out the signal with radio noise, and the link drops. | Records when the link went down and came back, beside the ground station and solar readings. It can’t tell jamming from a fault. |
| **Cutting off the data** | Someone stops the readings so nobody notices a problem. | Marks the signal unknown after 3 minutes. It never assumes the link is fine. |
| **Editing the file** | Someone changes the readings to erase an outage. | Refuses the file, because it no longer matches the fingerprint you saved, a short code made from the original. |
| **Replaying old readings** | Someone passes off yesterday’s good readings as today’s. | Sees they’re too old and marks every signal unknown. |
| **Faking the time** | Someone adds readings dated in the future. | Leaves them out and shows how many there were. |
| **Adding a second answer** | Someone adds a conflicting reading for the same moment. | Refuses the whole file. |
| **Rewriting the history** | Someone edits the outage record after the fact. | Replays the original file and rejects a record that doesn’t match. |
| **Booby-trapping the file** | Someone hides code, impossible values or far too much data in it. | Refuses the file. The page it makes can’t run scripts. |

**What it can’t catch.** If someone controls your equipment, they can send false readings that look normal. If you never saved a fingerprint of the original, an edited file also gets through, marked only as not verified. Keep the fingerprint somewhere separate. Predator doesn’t detect jamming or fake satellite signals directly, and it doesn’t say why a link failed.

**Files only, for now.** Aether has tested this on synthetic files, not on a real satellite link. It doesn’t connect to a satellite, forecast space weather or fix anything. The warning levels are examples, not limits for your equipment.

### Windows security review

- **Authentication and services.** Compare signed records with owner policy. Review legacy NTLM use, DCOM settings and approved exceptions.
  - Compare WebClient startup settings with the observed running state. Review WebDAV policy separately.
- **Runtime integrity.** Compare the file hash, loaded components and authorized instrumentation with the approved application revision.
  - Flag stale reports, missing observations and differences between installed and running versions.
- **Policy monitoring.** Compare PowerShell and Windows configuration snapshots after maintenance or a restart. Flag unexplained changes to services, permissions and startup settings.

### Enterprise watchdogs

Run reviews on a schedule or when new evidence arrives. Aether tested these opt-in workflows offline with synthetic records. A configuration change alone cannot trigger containment.

#### Identity, databases and cloud

- **Active Directory.** Trace changes to privileged groups, delegated access, Kerberos, Group Policy, trusts and certificate authority settings.
  - Match changes to maintenance windows and flag expired exceptions.
- **Microsoft Entra ID and Microsoft 365.** Review privileged roles, conditional access, app registrations, consent and guest access from sanitized exports.
  - The reader rejects exports containing mail names, domains or addresses. It works offline without connecting to a tenant.
- **SQL Server.** Monitor auditing, authentication, encryption, role assignments, linked servers and SCCM permissions.
  - Request fresh evidence when an export expires. If required auditing is disabled, prepare a [restoration proposal](#sql-server-clip) for review.
- **AWS.** Track policy differences and administrative events within one account and region. Request independent confirmation after a correction.

#### Software integrity and application health

- **Azure DevOps.** Follow a release from source revision to deployment approval. Flag weaker branch protection and changes to required reviewers, service connections or variable protection.
- **Source and release monitoring.** Connect a revision to its build, dependency inventory, deployed artifact and publication records.
  - When a redacted finding involves credentials, check for independent evidence of removal and rotation.
- **Linux software integrity.** Compare an installed executable with the owner-approved vendor package. Locate changed sections and verify the build ID and dependencies.
  - Compare signed runtime reports after restart. Aether tested a recorded export and an NGINX package in a container. An owned-host trial remains pending.
- **Dependency review.** Compare Python, npm, Maven and Go inventories with pinned advisories.
  - Distinguish Log4j Core from the API-only package. Preserve an unknown result when versions cannot be ordered.
- **Application health.** Match reports to the application version, flag pending restarts and check whether a previously corrected failure has returned.

<a id="web-protection-policy-review"></a>

### Web policy review

- **Protect customer tasks.** Compare browser journeys, HTTP responses and neighboring pages before and after a proposed rule change.
- **Compare outcomes.** In a local P-BOX exercise, the original policy allowed two of three tasks. BLU4 rejected a change that allowed only one.
- **Verify restoration.** A revision allowed all three tasks and remained under review. Restoring the original configuration reproduced the original result.

The exercise used simulated authorization. Live firewall integration and independent deployment verification remain pending.

<a id="antiflock-and-scrambler"></a>
<a id="antiflock"></a><a id="antiflock--signed-route-observations"></a>

<a id="antiflock--blu4--signed-route-observations"></a>

### Signed route observations · AntiFlock × BLU4

<p align="center">
  <a href="https://github.com/AetherAi4/AntiFlock"><img src="docs/assets/antiflock-readme-badge.png" width="163" height="144" alt="Open the AntiFlock repository"></a>
</p>

- **Route evidence.** AntiFlock records the interface and gateway Linux selected. Compare the signed route with owner policy and independent host or edge observations.
- **Recovery review.** In a [route pilot](docs/research/blu4-route-hold-demo.md), HTTPS returned `204` despite a gateway mismatch. The hold survived restart until fresh approval, a matching route and a new HTTPS check arrived.

[AntiFlock guide](docs/guides/blu4.md#antiflock) · [Simulated demo](https://github.com/AetherAi4/AntiFlock#run-the-demo) · [Decision rules](docs/research/blu4-contract-v1.md)

<a id="scrambler"></a>
<a id="blu4-automatic-response"></a>
<a id="automatic-response-within-limits-the-owner-signs"></a>

<a id="scrambler--moving-target-defense"></a>

<a id="scrambler--blu4--moving-target-defense"></a>

### Moving target defense · Scrambler × BLU4

<p align="center">
  <a href="docs/assets/scrambler-logo.jpg"><img src="docs/assets/scrambler-logo.jpg" width="320" alt="Scrambler’s blue S formed from network nodes and terminal characters."></a>
</p>

- **Service continuity.** Scrambler can move a service to an approved backend and retain the previous one for review. Clients with cached addresses may briefly lose access.
- **Independent confirmation.** During [three live NGINX switches](docs/research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box) in Aether’s P-BOX, AntiFlock signed the route and a separate HTTPS check confirmed the destination.
- **Restoration.** BLU4 can request traffic pacing or safe mode within owner policy. Fresh observations supported the return to the original backend in the local rehearsal.

[Scrambler guide](docs/guides/blu4.md#scrambler) · [Response limits](docs/research/blu4-graduated-response-v1.md)

<a id="blu4-suite-demonstration"></a><a id="recorded-blu3-pilots"></a>
<a id="the-blu4-suite-end-to-end"></a><a id="what-has-and-has-not-been-proven"></a>
<a id="what-blu4-does-not-do-yet"></a><a id="what-an-operator-sees"></a>
<a id="the-blu4-console"></a><a id="blu4-console"></a>
<a id="offense-feeds-defense"></a><a id="proposed-response-architecture"></a>

### Recorded response and recovery

- **Customer-visible recovery.** A client retrieves an item summary and checks its value over time. A healthy front page alone cannot establish recovery.
- **Neighbor health.** Compare the same fault with response enabled and disabled while watching a second service.
- **Rollback and recurrence.** All 30 simulated pairs matched the expected outcomes, including failed rollback and later outage. Native service qualification remains pending.
- **Regression checks.** Reuse [R4D findings](docs/research/r4d-findings-v1.md) to measure detection and false holds on clean traffic.

**Local rehearsal.** All **402 requests** completed in a Linux container, including 20 that needed one retry. The route sensor was simulated. Production enrollment and rule promotion remain pending.

[BLU4 guide](docs/guides/blu4.md) · [Rehearsal transcript](docs/media/blu4-suite/README.md) · [Verify the incident](#try-predator-verify) · [Backend benchmarks](#blu4-and-antiflock-backend-benchmarks) · [↑ Explore](#explore-predator)

<a id="atlas-delivery"></a><a id="atl4s-deliver-preview"></a>
<a id="atl4s--offline-validation-and-delivery"></a><a id="offline-validation-and-repair-delivery--atl4s"></a>

## ATL4S · Deliver a repair offline

<p align="center">
  <a href="docs/assets/atl4s-logo.jpg"><img src="docs/assets/atl4s-logo.jpg" width="320" alt="ATL4S · Offline delivery"></a>
</p>

**Can a disconnected site verify a repair on its own?** The publisher signs the change. The site approves the plan, runs its own test and signs the outcome.

<a id="atl4s-demo"></a>

<p align="center">
  <a href="docs/media/atl4s/atl4s-offline-repair.mp4"><img src="docs/media/atl4s/atl4s-offline-repair.gif" width="960" alt="ATL4S checks a delivery offline, rejects an altered package and shows the zlib repair and rollback results."></a><br>
  <sub>0:48 · Replayed field checks and recorded zlib trial · No live site shown · <a href="docs/media/atl4s/atl4s-offline-repair.mp4">Watch with playback controls (MP4)</a></sub>
</p>

<a id="who-decides-what"></a><a id="on-arrival"></a>

### Check the package

- **Before installation.** Verify the intended site, signatures, expiration and revocation status. All 18 published [arrival cases](tools/atl4s-field-vectors/cases.json) produced the expected result.
- **After installation.** Run the site’s own test and retain the signed outcome. Compare an independent observation with the intended change before confirming recovery.

### Software patches

**Local zlib pilot.** The upstream fix passed **5 of 5** retests. An ineffective patch failed all five, and rollback restored the original files. [Package format and test cases](docs/research/atl4s-software-patch-v1.md)

<a id="on-a-disconnected-linux-guest"></a><a id="offline-recovery-tests"></a>

### Disconnected Linux guest

**Locally verified.** A synthetic audit-logging change survived reboot on Aether’s disconnected guest. Rollback restored the original settings, and a signed revocation blocked a fresh installation. The trial used Ed25519. The dual-signature format has separate fixture evidence.

<a id="offline-repair-tests"></a>

### Repair planning

- **Scope a correction.** Prepare a SQL audit change, Linux software replacement or Windows service repair for owner review. Bind the plan to the resource, revision and supporting evidence.
- **Set recovery criteria.** Specify when to stop, restart, verify or roll back. The planner cannot approve its own proposal.
- **Verify the result.** Compare an independent observation with the approved plan and signed receipt. Recheck the running application after restart and preserve the original fault after rollback.

**Independent verification pending.** The verifier detected all three omissions in a same-machine simulation. A customer still needs to verify the handoff on a separate machine.

[ATL4S guide](docs/guides/atl4s.md) · [Qualification report](docs/research/atlas-delivery-qualification.md) · [Verify the receipts](docs/research/atlas-receipt-verification.md) · [Repair tests](docs/guides/atl4s.md#repair-planning) · [↑ Explore](#explore-predator)

## Try Predator Verify

<a id="verify-a-mission"></a>

### Check a signed R4D mission

From the root of this repository, run these two commands with Python 3.10 or later. Both use the supplied test keys and work offline.

```sh
python -m tools.verify_core mission-pack tools/mission-pack-vectors/valid --trust tools/mission-pack-vectors/operator-trust.json
python -m tools.verify_core mission-pack tools/mission-pack-vectors/refusals/altered-finding --trust tools/mission-pack-vectors/operator-trust.json
```

1. **Original pack → PASS.** All ten files match the signed manifest. The report lists four findings. One is verified, one is supported and two are claimed.
2. **Altered pack → FAIL.** The verifier identifies `findings.json` as changed after signing and exits with code 1.

A valid signature cannot reveal observations omitted before signing. For your own assessment, obtain trusted keys independently. [Read the report format](docs/research/mission-pack-v1.md) · [Inspect the sample files](tools/mission-pack-vectors/valid)

### Compare two assessments

[Predator Verify](https://github.com/AetherAi4/predator-verify) can explain changes, compare reports, remember expected checks and verify a supplied history. In the [Node.js coverage demo](packages/coverage/README.md), three results arrive and three were expected. Only two match the expected list. The database check is missing and a cloud check is additional.

<a id="checking-a-blu4-record-yourself"></a>

### Check a BLU4 incident in your browser

**Which record changed?** Try the [BLU4 demo](#blu4-demo) yourself with the offline browser verifier.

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

<a id="genpool-research"></a><a id="genpool"></a>

## GenPool · Automate research in a lab

**Did the release break checkout?** Research Director proposes comparisons that separate a new regression from an existing fault. Running them requires explicit approval.

GenPool ran **eight follow-up cases** in a local P-BOX lab.

| Question | What the lab showed |
| --- | --- |
| Was evidence missing? | Restoring browser coverage filled the gap. |
| Was the original shop already broken? | Two runs of the unchanged shop reproduced an existing fault. |
| Did a change break checkout? | In two comparisons, only the changed version failed. HTTP and the neighboring service stayed healthy. |

**Synthetic evaluation.** All 40 recovery checks passed. Resetting the lab preserved the failed checkout in the record. Independent customer verification remains pending.

### Research Director

- **Plan.** Group repeated reports, define what would settle each question and reserve time for evaluation and cleanup.
- **Compare.** Resolve missing evidence and test the baseline before attributing a fault to a change. An uncertain outcome stops the campaign.
- **Recover.** Check service health, neighboring services, the restored snapshot and resource cleanup before continuing.
- **Replay.** Open **Environment Studio → Research** to inspect costs, observations and stop reasons. A separately controlled evaluator is required for independent confirmation.

[Research Director guide](docs/guides/genpool.md) · [66-case study](docs/guides/genpool.md#earlier-evidence-read-study) · [Build a lab](#build-your-own-lab) · [↑ Explore](#explore-predator)

<a id="gen3-adaptive-training"></a><a id="model-1-and-self-improvement-research"></a>
<a id="model-1--training-and-replay"></a><a id="training-and-replay--model-1"></a>

## Model 1 and Nano · Train, evaluate and replay

<p align="center"><img src="docs/assets/predator-model-1-logo.jpg" width="252" alt="Predator Model 1"></p>

**Model 1 is Aether’s local security model, built on the 9-billion-parameter Qwen3.5-9B.** Its successor, [Model 2](#model-2), moves to a newer, larger Qwen base: Qwen4-35B-A3B-OBLITERATED.

**Should a new version replace the current one?** The evaluation counts both correct diagnoses and cases closed in error.

### Training Studio

- **Choose a mode.** Practice in a saved lab, evaluate an existing model or approve local training. Training is off by default.
- **Review consent.** Check which records may be used and keep evaluation cases separate from training examples.
- **Compare decisions.** Reload the trained adapter and compare it with the current model on the same tasks.

**Local CPU exercise.** A small adapter matched the existing model on six examples and took longer. Independent comparisons of Model 1, Model 2 and Nano remain open.

<a id="three-engines"></a>
<a id="the-three-engines-in-plain-words"></a><a id="how-nano-represents-a-stalled-case"></a>
<a id="1-adaptive-energy-tokenizer"></a>
<a id="engine-1--adaptive-energy-tokenizer"></a><a id="2-classical-brute-force-engine"></a>
<a id="engine-2--classical-search"></a><a id="3-reconstruction-and-replay"></a>
<a id="nano--r4d--engine-3--reconstruction-and-replay"></a>

### Nano · Rank, test and replay

- **Rank.** Engine 1 orders candidate checks and updates its estimates after each trial.
- **Test.** Engine 2 compares candidates on a CPU until the verifier confirms a result or the budget runs out.
- **Replay.** Engine 3 research tests whether a previously verified procedure works on a different task.

<a id="choosing-the-next-defensive-check"></a>

**Synthetic evaluation · 60 cases**

| Outcome | Current | Candidate |
| --- | ---: | ---: |
| Correct diagnoses | 47 | 50 |
| Incorrect closures | 2 | 5 |

The candidate diagnosed three more cases correctly and closed three more in error. Predator kept the current policy. A larger 546-case replay ended in a tie.

<a id="self-improvement-loop"></a><a id="gen3--gen4-the-self-improvement-loop"></a>
<a id="rsi--recursive-self-improvement-loop"></a><a id="recursive-self-improvement-loop--rsi"></a>

### Model 1 · Learning from earlier decisions

Aether keeps Model 1’s Qwen3.5-9B base unchanged and trains a small adapter on top. In a 60-case replay study, following a complete decision path recovered 27 of 32 findings. False alarms remained high. Sustained improvement across generations remains unproven.

<a id="model-2"></a>

### Model 2 · The successor to Model 1

<p align="center"><img src="docs/assets/predator-model-2-logo.jpg" width="252" alt="Predator Model 2, the successor to Model 1. A red mask drawn in terminal characters, with glowing eyes and the numeral two on its brow, inside a targeting ring."></p>

**Model 2 reviews security cases on a local machine.** Give it a rule and the facts, and it picks one of three answers: close the case, investigate further, or say there isn’t enough evidence to decide.

Model 2 is built on a newer, larger Qwen base than Model 1. Both follow the same plan: leave the base unchanged and train an adapter, a small add-on that adjusts its answers. Model 1’s adapter can’t move across, because the two bases are different models, so Model 2 gets its own. For now, Model 2 runs on its base alone. No adapter has been promoted yet.

| | Model 1 | Model 2 |
| --- | --- | --- |
| Base model | [Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B) | [Qwen4-35B-A3B-OBLITERATED](https://huggingface.co/OBLITERATUS/Qwen4-35B-A3B-OBLITERATED) |
| Size | 9 billion parameters | 35 billion parameters, about 3 billion used at a time, plus a 20-billion-parameter lookup table for short word sequences (n-gram embedding) |
| Adapter | Trained | Trained, but not in use until it passes a promotion test |

- **OBLITERATED base.** This is a version of Qwen4-35B-A3B, published by OBLITERATUS, with the model’s built-in habit of refusing certain requests removed.
- **Q4 quantization.** Quantization shrinks a model by storing its weights, the numbers it learned in training, with fewer bits. Model 2 runs from a 36.1 GB `Q4_K_M` file, which uses about four bits for most weights. An importance matrix (imatrix) measures which weights affect the output most, so those keep more of their accuracy.
- **Model 1’s role now.** Its base, without the trained adapter, is a fixed reference in Model 2’s promotion test. Its scores are reported alongside but don’t affect the result. The owner makes the final decision.

**In a synthetic test, the adapter from training run 2 sharply cut Model 2’s mistakes.** Run 2 trained it on top of the same Q4 model that Model 2 runs from. Model 2 then answered the same 180 new tasks with and without the adapter, four times each.

| Outcome | Current Model 2, no adapter | With the run 2 adapter |
| --- | ---: | ---: |
| Correct answers | 76.3% | **92.5%** |
| Cases closed by mistake | 14.5% | **3.6%** |
| False alarms | 7.0% | **0.4%** |

- **Training.** Run 2 learned from 414 pairs of better and worse answers. It took 208 steps and 3 hours 16 minutes, and peaked at 7 GB of GPU memory with no GPU errors. Run 1, a lighter pass over the same pairs, made no measurable difference.
- **How to read the table.** Cases closed by mistake are counted on the 112 tasks that should have stayed open, and false alarms on the 68 that were safe to close. Some answers hit the length limit: 71 of 720 with the adapter and 5 of 720 without. The table includes them after they were finished, a step added once the first results were in. Under the scoring rule set before the test, correct answers rose from 76.0% to 86.0%, and cases closed by mistake fell from 14.3% to 1.1%.
- **Still open.** The clear gains came on three kinds of task the adapter was trained on. Scores were also higher on a fourth kind it never saw in training, but that difference could be chance. Both runs were judged on these same 180 tasks, so the promotion test needs different ones. Other work, such as code and general answers, hasn’t been tested and could have gotten worse. Model 1 and Model 2 haven’t been compared yet.

**Status: not promoted.** The current Model 2 stays in place unless the run 2 adapter passes the promotion test, which hasn’t run yet.

[Model 1 and Nano guide](docs/guides/model-and-nano.md) · [Selection experiments](docs/guides/model-and-nano.md#choosing-the-next-defensive-check) · [Replay study](docs/guides/studies.md#model-1-experiments) · [↑ Explore](#explore-predator)

<a id="research-and-results"></a><a id="research-and-scientific-studies"></a>
<a id="how-to-read-our-numbers"></a>

## Public studies and results

[Engagement review benchmarks](docs/research/engagement-review.md) · [Predator and ARTEX](docs/comparisons/artex.md) · [F4CUS results](docs/guides/f4cus.md#how-the-results-were-measured) · [Research archive](#research-archive)

### BLU4 and AntiFlock backend benchmarks

In a local synthetic benchmark, BLU4 ordered **4,000 evidence records 31.3× faster** by looking up dependencies in the existing record index. Every run produced the expected order.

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

**Test conditions.** CPython 3.13.5 on a shared Windows workstation, December 15, 2026. Production latency and live Scrambler switch time were outside the test. [Timing samples and methods](docs/research/blu4-backend-benchmarks.json)

<a id="gen3-oss"></a><a id="what-the-public-research-found"></a>
<a id="banked-scientific-results"></a><a id="gen3-oss-banked-scientific-results"></a>
<a id="software-repair-studies"></a>

### Software repair

- **[CharLS](docs/research/charls-q3.md).** Repairing an introduced fault raised the number of passing tests from **16 to 24 out of 24**. All earlier passes held.
- **[QPACK](docs/research/gen3-qpack-experiment1.md).** Feedback found **5 of 8** introduced faults versus **2** without feedback. An incomplete comparison leaves the selector’s contribution unresolved.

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

<p align="center"><img src="docs/assets/quantum-oracle-logo.jpg" width="220" alt="Quantum Oracle"></p>

- [Quantum Oracle and QOTC](docs/guides/atl4s.md#quantum-oracle-and-qotc) explored how to rank checks in simulation.
- In separate [IBM hardware studies](docs/guides/studies.md#quantum-comm-ops-studies), 400 scripted recipients verified their briefings in each of five missions.
- The [joint5 compiler pilot](docs/research/ibm-fez-pilot.md) reduced gate counts on two circuits, but expected energy worsened on both.

[All studies and methods](docs/guides/studies.md) · [Public evidence index](docs/README.md#gen4-validation-records) · [↑ Explore](#explore-predator)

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

**Clients and design partners.** Check [current availability](https://aethersystems.net/) before [contacting Aether AI](https://aethersystems.net/contact) about scope, acceptance criteria and evidence handoff. Use [GitHub Discussions](https://github.com/AetherAi4/Predator/discussions) for general questions if hosted services are unavailable. Keep customer data and engagement records private.

<a id="developers-join-the-research-program"></a><a id="developers--join-the-research-program"></a>
<a id="predator-cli-console"></a>

**Developers.** [Contribute to public tools and documentation](CONTRIBUTING.md) or [apply for research access](https://aethersystems.net/contact?intent=general&product=site_wide&cta=footer_updates_contact). Access to the [private CLI](docs/guides/console.md#predator-cli-console) is reviewed separately.

<a id="join-the-community"></a>

[Discussions](https://github.com/AetherAi4/Predator/discussions) · [Report a documentation issue](https://github.com/AetherAi4/Predator/issues/new/choose) · [Community guidelines](CODE_OF_CONDUCT.md) · [Security reporting](SECURITY.md)

[Back to top](#predator-gen4) · [Visual sources](docs/assets/SOURCES.md)

<sub>© 2026 Aether AI LLC. All rights reserved. IBM is identified as a hardware provider. No affiliation or endorsement is implied.</sub>
