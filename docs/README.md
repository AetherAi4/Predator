# Predator docs and public evidence

Start with the [Predator overview](../README.md), browse the [HTB demo collection](htb/README.md), or inspect a published research result below.

## Product guides

| Guide | What you can review |
| --- | --- |
| [Console](guides/console.md) | Walkthrough chapters, evidence, approvals and reports |
| [R4D](guides/r4d.md) | Autonomous AI red team for authorized penetration testing, analysis and retesting |
| [T4LON](guides/t4lon.md) | Open-source intelligence on your own assets, the DNS layer, the geospatial map, and how they feed R4D and BLU4 |
| [F4CUS](guides/f4cus.md) | T4LON’s control part: System 1 computer operation, checkout investigation and takeover |
| [P-BOX](guides/p-box.md) | Linux desktops, lab design, experiments, lessons and portability |
| [BLU4](guides/blu4.md) | Incident records, enterprise watchdogs, AntiFlock and Scrambler |
| [ATL4S](guides/atl4s.md) | Offline delivery, installation, rollback and recovery tests |
| [GenPool](guides/genpool.md) | Checkout comparisons, research plans and independent evaluation |
| [Model 1 and Nano](guides/model-and-nano.md) | Training consent, evidence selection and replay |
| [Studies](guides/studies.md) | Benchmarks, experimental methods and limitations |
| [Archive](guides/archive.md) | Gen3 studies, training records and disclosure status |
| [Reference](guides/reference.md) | Workflows by role, subsystem map and glossary |

### Recorded examples

[Review a synthetic R4D engagement](guides/console.md#engagement-review) from its signed inventory to a modeled finding. See [the recording](media/predator-console/engagement-review.mp4), [the seven coverage measures](research/engagement-review.md) and [the ARTEX comparison](comparisons/artex.md).

[Watch F4CUS investigate two receipts for one order](guides/f4cus.md#one-order-two-receipts). It checks the payment ledger, compares member and guest checkout, then saves and reopens a report.

The [redacted P-BOX replay](pbox-vercel-ai-sdk-showcase.md) shows the actual terminal during a local Vercel AI SDK security test while blurring private commands and finding details.

The [GitLab for VS Code P-BOX research visual](pbox-gitlab-extension-research-visual.md) uses the red VPS3 guest desktop to mark a private report. It contains no finding details or reproduction footage.

[Operator and research access](../README.md#access-and-participation) follow separate review processes.

## Gen4 validation records

- [R4D engagement review](research/engagement-review.md) documents the coverage definitions, synthetic 100,000-node benchmark, local test results and open qualification work.
- [F4CUS qualification](guides/f4cus.md#how-the-results-were-measured) explains the [offline controller results](research/f4cus-results.csv), context recovery and simulated takeovers.
- [Check a signed mission report](../README.md#verify-a-mission) offline, then repeat the check with an altered finding.
- [ATL4S offline delivery qualification](research/atlas-delivery-qualification.md) covers the original Atlas Delivery test, signed receipts, rollback, and revocation.
- [ATL4S receipt v2](research/atlas-receipt-v2.md) defines the hybrid Ed25519 and ML-DSA-65 client receipt and its strict offline verifier. Fixture evidence only so far.
- [predator-verify](../tools/verify-core/SPEC.md) checks every receipt in this repository with one offline command, in Node or Python.
- [predator-verify in a browser](../packages/predator-verify-web/README.md) is the same check as one HTML file: drop a receipt on it, no install, no network.
- [Engagement scope tools](../tools/predator-scope/README.md) let a client sign the scope Aether may work inside and verify results against it. Client side only; the service gate is not live yet.
- [BLU4 contract v1](research/blu4-contract-v1.md) is the one wire format for BLU4 observations, holds, capabilities, actions and recoveries, with pinned test vectors and an [end-to-end chain](research/blu4-contract-v1-e2e/README.md) both verifier shells accept. Draft; the capability check needs Node.js 24.
- [ATL4S catalog v1](research/atl4s-catalog-v1.md) is the signed list a pull receiver polls over HTTPS: package digest, size, suite, generation and expiry under both Ed25519 and ML-DSA-65, with pinned vectors and `predator-verify catalog`. Draft; both shells agree on all 23 vectors on Linux.
- [ATL4S software-patch repair v1](research/atl4s-software-patch-v1.md) delivers a signed patch to a pinned clone, re-tests it with the receiving operator's own check and rolls it back by itself when the re-test fails, with a client receipt v2 either way. Draft; measured on the zlib pilot, 17 pinned vectors, Python shell only.
- [ATL4S field check and arrival receipt v1](research/atl4s-field-arrival-v1.md) checks a delivery package on site with no network (genuine, and for this site), records an arrival receipt the operator re-checks, and prints a one-page evidence sheet. Draft; Python, Node and the browser core agree on all 18 vectors.
- [The BLU4 suite, end to end](media/blu4-suite/README.md) is one recorded web pack run from install to undo, with the read adapter and both verifiers. Rehearsal in a development container; every terminal line is captured output.
- [Earlier route-hold pilots](research/blu3-watchdog-validation.md) covers the two watchdog demonstrations that came before BLU4 and their test environments.
- [BLU4 purple range scoreboard format](research/blu4-range-scoreboard-format.md) explains how attack runs against a BLU4-watched guest will be scored and checked. No runs yet.
- [BLU4 replay recording v1](research/blu4-replay-recording-v1.md) is the file format for recording the observations a run delivered and replaying them offline. Draft; two rehearsal recordings so far, none from a guest.
- [BLU4 replay comparison v1](research/blu4-replay-comparison-v1.md) ("Show what mattered") replays one decision with one cited report set aside and says whether the rule result changes. Draft; one rule, fixtures and one rehearsal recording so far, none from a guest.
- [BLU4 promotion ladder v1](research/blu4-promotion-ladder-v1.md) adds the owner-signed records that move a rule from observe to would-hold to hold, and the receiver-signed demotion that drops it back after one false hold. Draft; 14 refusal vectors, checked in the Python shell on Linux.
- [BLU4 evidence jump v1](research/blu4-evidence-jump-v1.md) is the signed jump request and the Scrambler records behind it: a known-good manifest, the restored backend's attestation and identity, the frozen backend's digest, and the jump result. Draft; two cloud-container rehearsals, none from a guest.
- [R4D findings v1](research/r4d-findings-v1.md) covers the finding record, the regression set, the pre-deploy gate verdict and gate waivers R4D uses day to day. Draft; loopback runs only, none from a guest.
- [R4D bounty board v1](research/r4d-bounty-board-v1.md) is the signed, dated list of public upstream issues a mission could look at: who already owns each one, why it ranks where it does, and what the program's rules allow. It submits nothing. Draft; built on fixtures, not yet run against GitHub.
- [R4D mission coverage v1](research/r4d-mission-coverage-v1.md) covers how an R4D mission's records are kept and how the chain coverage of a repository at a commit is rebuilt and re-checked. Draft; fixture records only.
- [R4D traffic v1](research/r4d-traffic-v1.md) is what R4D keeps of its own range traffic on owned guests (method, path, status, sizes, timing, bodies up to a cap, never headers), the owner's `r4d.traffic-grant/v1` that allows it, and how the console joins it to BLU4 by run, step and time, never on content. Draft; loopback runs only.
- [BLU4 sensor kit and coverage map v1](research/blu4-sensor-kit-v1.md) is the heartbeat every kit-built sensor sends and the per-asset map of which planes have a live sensor, where a silent sensor shows as blind. Draft; no map of a real host yet.
- [BLU4 decoy sensors v1](research/blu4-decoy-sensors-v1.md) is what a decoy touch looks like on the wire (`decoy.touch`) and the owner's `blu4.decoy-listing/v1`, which tells a range run which decoy touches are its own. Draft; tested in a container against a real NGINX, not on a guest.
- [BLU4 tempo rule v1](research/blu4-tempo-v1.md) is what the tempo sensor signs (`edge.tempo`): how fast and how often, never what. Thresholds stay in the private preregistration. Draft; benign control measured in a container, not on a guest.
- [BLU4 signed clients v1](research/blu4-signed-clients-v1.md) is how an owner-enrolled client signs requests (RFC 9421, Ed25519) so swarm mode stops treating it as a stranger: enrolment and revocation records, the accepted signature profile, keyed refs and counts. Draft; measured on real NGINX in a container.
- [BLU4 fleet tier v1](research/blu4-fleet-v1.md) is what receivers in one Aether fleet exchange: a signed per-cycle summary with keyed hashes instead of addresses, and a `fleet.campaign` notice that is evidence, never an order. Additive records, no contract change. Draft; tested in a container, not on a guest.
- [BLU4 graduated response v1](research/blu4-graduated-response-v1.md) is the three additive records behind a stepped response: the owner-signed profile for a step, the receiver's signed request to slow or tarpit one address, and the receiver's chained record of each step. Draft; tested in a container against a real NGINX, not on a guest.
- [BLU4 incident bundle v1](research/blu4-incident-bundle-v1.md) is one sealed file per response episode: what was seen, each step's apply, confirm and undo, the standing permission, the jump and the frozen backend, and every gap where a sensor was blind. `predator-verify blu4-incident` checks it with the trust file alone and prints the timeline. Draft; checked on synthetic vectors, nothing from a guest.
- [BLU4 incident bundle v2](research/blu4-incident-bundle-v2.md) is the bundle a receiver writes when an episode holds a swarm step or a response budget breach: a second seal domain, the swarm apply, adapter and confirm records, and the signed breach record. v1 bundles keep their own rules. Draft; 15 pinned cases agree in both shells and the offline page, no bundle from a real host yet.
- [BLU4 outside view v1](research/blu4-outside-view-v1.md) is what the passive outside view records: which of an owner's public names are proven theirs, what changed between two looks, and a gap report that joins those names to the coverage map and says which ones no two sensor planes are watching. Evidence only, not a plane; it runs under an owner-signed scope receipt and keeps no foreign name and no mailbox address. Draft; tested on fixtures in a container, not run against a real domain.
- [T4LON map v1](research/t4lon-map-v1.md) is the owner's private sites file and the sealed map built from it: the public names the outside view proved are the owner's, placed at the sites their hosts sit under, with each site's sensor coverage in the coverage graph's own words. No address on the map. Draft; tested on fixtures in a container, no map from a real site.
- [Authorized security testing](research/htb-academy-nmap.md) records the roles of the operator and the Predator agent in the Academy lab.
- [Earlier platform overview](https://github.com/AetherAi4/Predator/blob/e0ceff1026b29409602b1763b7cf98d22367324f/README.md) preserves the previous README, including the subsystem map, experiment timeline, glossary, and historical names.

## Research results

**[Gen3 Quantum Comm Ops](research/quantum-comm-ops.md)** explains agent mailboxes, adaptive CFC, the D → E → F communication hillclimb, and the **400-agent message mission on IBM hardware in one five-second job**. Its [public aggregate data](research/quantum-comm-ops.json) carries the simulator baseline and the hardware missions with their billed QPU seconds, failed attempts and source pins.

| Study | Result and data |
| --- | --- |
| [CharLS Q3](research/charls-q3.md) | Protected tests rose from 16/24 to 24/24, preserving every prior pass. [Results](research/charls-q3.json) |
| [Gen3 repairs](research/gen3-oss-upstream.md) | Of 27 pull requests across 19 projects, 13 merged, two commits landed separately, six stayed open, four closed without landing and others fixed two issues independently. [Data](research/gen3-oss-upstream.json) |
| [Gen4 study](research/preregistrations/PREDATOR_GEN4_OSS_REPAIR_V1/PREREG.md) | Registered. Execution is pending. |
| [QPACK](research/gen3-qpack-experiment1.md) | Feedback found 5/8 introduced faults versus 2/8 without it. The adaptive classical comparison is incomplete. [Episodes](research/gen3-qpack-experiment1.json) |
| [IBM Fez](research/ibm-fez-pilot.md) | Fewer two-qubit gates and closer output agreement came with worse expected energy. [Measurements](research/ibm-pilot.json) |
| [Search order](research/search-order.md) | 17 preregistered steps on the Gen2 swarm, 200 of 200 scripted targets reached and one IBM hardware run. [Steps](research/search-order.json) |
| [Roadmap](research/generations.md) | How Aether defines each generation and tracks progress. |
| [Crucible](research/crucible-evidence-contract.md) | What selection, native checks, repair and reporting each establish. |

The studies use controlled fixtures or deliberately introduced faults. Quantum advantage remains an active research objective. Each result page explains its evidence and reproduction limits.

[View the public research site →](https://aetherai3.github.io/Predator/)

## Hack The Box training

| Guide | Recorded result |
| :--- | :--- |
| [All HTB modules and replays](htb/README.md) | Collection guide and complete replay index |
| [Satellite Exploitation](htb/satellite-exploitation/README.md) | 9/9 labs completed; certificate and saved Predator work for four labs |
| [AI and ML Exploitation](htb/ai-ml-exploitation/README.md) | 1/17 labs HTB-accepted; track in progress |
| [HTB Academy](htb/academy/README.md) | Nmap module: 12/12 sections; autonomous GLM-5.3 VM commands and owner answer entry |
| [HTB machines](htb/machines/README.md) | BlockSynergy and Ghostlink: saved work, observed results, and execution roles |
| [Academy completion record](research/htb-academy-nmap.md) | Detailed attribution, provenance, and replay limits |

The collection includes assembled evidence replays and a recorded pwnbox capture. Each guide explains the media provenance, HTB acceptance, and model/operator roles.

## Safety and participation

- [Predator safety model](../SAFETY.md): required boundaries and implementation status.
- [When shared state becomes authority](papers/when-shared-state-becomes-authority.md): the research note behind the long-running agent threat model.
- [Contributing guide](../CONTRIBUTING.md): documentation corrections, evidence updates, and research feedback.
- [Security reporting](../SECURITY.md): private reporting for sensitive concerns.
- [Community guidelines](../CODE_OF_CONDUCT.md): expectations for public participation.

<details>
<summary><strong>Media and publication notes</strong></summary>

[Visual sources and attribution](assets/SOURCES.md) · [HTB media manifest](htb/media-manifest.json)

The [Q3 publication review](readme-consistency-review.md) and [its checks](readme-consistency-checks.json) describe their dated publication snapshot. Use the current result pages for current public claims.

</details>

[Back to Predator →](../README.md)
