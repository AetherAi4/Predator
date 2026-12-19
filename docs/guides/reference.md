# Reference · Workflows, subsystem map and glossary

[Predator overview](../../README.md#glossary) · [All guides](../README.md#product-guides)

[Who uses Predator](#where-to-start) · [How it works](#how-it-works) · [Subsystems](#predator-subsystem-map) · [Glossary](#glossary)

## Where to start

- **Defense contractors.** Compare a supplier’s software release with the approved build in [Enterprise security](r4d.md#enterprise-security). Follow changes through retest and prepare a [signed report](console.md#investigations-and-reports) for your customer.
- **National security programs.** Review who can approve work in the [Console](console.md#r4d-console). [Rehearse a repair](p-box.md#p-box-verification), follow [delivery to a disconnected site](atl4s.md#atlas-delivery) and [verify the incident record offline](blu4.md#checking-a-blu4-record-yourself).
- **New to Predator.** If your website loads but customers can’t finish checkout, see how [browser checks](r4d.md#agent-browser-and-http) and a [lab rehearsal](blu4.md#web-policy-review) help narrow down what changed. The [subsystem map](#predator-subsystem-map) and [glossary](#glossary) explain the tools.
- **Instructors and researchers.** [Build a lab](p-box.md#build-your-own-lab), turn it into a [private lesson](p-box.md#creator-studio) or explore how [GenPool tests a proposed improvement](../../README.md#genpool-research).
- **Computer operators.** See how [F4CUS](f4cus.md#compare-checkout-evidence) compares checkout evidence before and after a retest in Predator Verify. [Compare the control modes](f4cus.md#who-has-control).
- **Security engineers.** Explore [application security testing](r4d.md#agent-browser-and-http), [software supply chain checks](r4d.md#enterprise-security) and [CVE and dependency review](r4d.md#cve-catalog-and-database). See how [BLU4 uses findings to check defenses](blu4.md#defensive-swarm-and-watchdog).

## How it works

1. **The owner signs the scope.** Specify the systems, permitted actions and expiration time. The [Console](console.md#r4d-console) shows that scope to whoever is operating.
2. **Run the approved tests.** [R4D](r4d.md) records the environment and checks in the case file. [P-BOX](p-box.md#p-box) gives the operator a disposable Linux desktop to work in.
3. **A finding keeps its evidence.** It moves from draft through review, repair and retest, and it needs independent recovery evidence before it can be resolved. [Investigations and reports](console.md#investigations-and-reports)
4. **Defense acts inside the owner’s policy.** [BLU4](blu4.md#defensive-swarm-and-watchdog) compares signed sensor observations with the owner’s rules. It can pace traffic or switch a service to safe mode, and it records the trigger, the action and the recovery checks.
5. **Repairs travel offline.** [ATL4S](atl4s.md#atlas-delivery) delivers an approved repair to a disconnected site and records each installation, rollback and revocation.
6. **Anyone can check the record.** The [public verifier](../../packages/README.md) reads reports, incidents and receipts with no network access.

The [study reports](studies.md) distinguish simulation, hardware trials and results that still need independent review.

## Predator subsystem map

Aether AI LLC develops and maintains Predator and its tools, including UCL, Nano, Agent Browser, AntiFlock, Scrambler and Aether Agent. [How Aether counts cybersecurity generations](archive.md#cybersecurity-generations)

**Operations**

- **[R4D](../../README.md#r4d--authorized-offensive-security)** is Predator’s autonomous AI red team for authorized penetration testing. [UCL](r4d.md#ucl) keeps the evidence available across sessions and models.
- **[P-BOX](p-box.md#p-box)** opens a disposable Linux desktop locally or on a private server.
- **[Operator tools](r4d.md#engineering-and-operator-tools)** let a reviewer follow a browser session or check a service response directly.
- **[BLU4](blu4.md#defensive-swarm-and-watchdog)** checks signed observations against the owner’s rules. AntiFlock checks network routes. Scrambler can redirect traffic.
- **[ATL4S](atl4s.md#atlas-delivery)** delivers approved repairs to disconnected sites and records each installation, rollback and revocation.

**Evidence and research**

- **[GenPool](genpool.md)** turns approved questions into controlled lab comparisons and preserves each decision for replay.
- **[Quantum Comm Ops](studies.md#quantum-comm-ops-studies)** sends briefings that link each claim to a record the recipient can verify.
- **[Nano](model-and-nano.md#three-engines)** tests rules within a fixed budget and replays the results.
- **[Model 1](model-and-nano.md#model-1-and-self-improvement-research)** is a locally hosted research model. Studies measure its decisions on previously unseen cases.
- **[Quantum Oracle and QOTC](atl4s.md#quantum-oracle-and-qotc)** score possible next steps and rank them for review.

In the map below, solid lines show documented handoffs. Dashed lines show proposed or optional connections.

<p align="center">
  <a href="../assets/predator-subsystem-map.svg"><img src="../assets/predator-subsystem-map.svg" width="960" alt="Predator subsystem map highlights operator tools, mission control, Nano and Atlas research, BLU4 defense, and verification and reuse in sequence."></a><br>
  <sub><a href="../assets/predator-subsystem-map.svg">Open the full-size map</a></sub>
</p>

<a id="how-a-mission-becomes-reusable-evidence"></a>

[Check a signed incident](blu4.md#checking-a-blu4-record-yourself) · [Verify an offline repair receipt](../research/atlas-receipt-verification.md) · [Browse verification tools](../../packages/README.md) · [Documentation](../README.md)

[Watch the animated map](../assets/predator-subsystem-map.gif)

## Evidence and glossary

<a id="documentation"></a>

[Public evidence index](../README.md) · [Offline verifier packages](../../packages/README.md) · [Verification rules](../../tools/verify-core/SPEC.md) · [Safety model](../../SAFETY.md)

### Glossary

- **absorption.** Training on decisions the model missed despite having the evidence.
- **adaptive energy tokenizer.** Nano ranks a short list of options and updates it after each trial.
- **AQRC.** The ATLAS Adaptive Quantum Reconstruction Compiler tests reusable model steps on toy networks.
- **brute-force engine.** A CPU tries options within a budget or checks every combination in a small set.
- **CFC.** Custom Fanout Controls limit how many options to try and when to stop.
- **circuit (of a run).** An ATLAS representation of the steps in a run.
- **evidence bank.** Verified records and receipts used to prepare briefings.
- **F4CUS.** Predator’s private [computer operator](f4cus.md), the control part of T4LON. It can guide a user, request approval or handle approved, reversible actions.
- **fixture.** A test case with a known answer and a repeatable check.
- **frontier model.** A high-performing commercial model.
- **halt.** The saved point where Model 1 stopped making progress.
- **hold / would-hold.** A hold changes or stops an operation. A would-hold records the proposed action only.
- **incident bundle.** A sealed record of a BLU4 response through recovery.
- **lane.** A workstream such as research, training or software repair.
- **lockpick.** An early tokenizer that used feedback to narrow the next choice.
- **mid-cost / free-tier model.** A lower-cost or free model accessed through a gateway.
- **modelled.** An estimate calculated from measured unit costs.
- **OSINT.** Open-source intelligence: information anyone can find in public, such as domain names, certificates, mail settings and public code.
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
- **System 1.** The architecture behind [F4CUS](f4cus.md#how-system-1-keeps-the-task-on-track). It follows interface changes, tracks unfinished actions and checks the saved result.
- **T4LON.** Predator’s [OSINT layer](../../README.md#t4lon). Recon shows what anyone outside can see about the owner’s assets, the map places them on the owner’s sites, and F4CUS is its control part.
- **tarpit.** A service that deliberately responds slowly to one source.

## Gen3 engagements

<p align="center">
  <a href="https://aethersystems.net/strikes/"><img src="../assets/card-strikes.svg" width="48%" alt="Predator Strikes: a focused CVE fix, discovery task, or repository repair."></a>
  <a href="https://aethersystems.net/actions/design-partner"><img src="../assets/card-ci.svg" width="48%" alt="Predator CI: qualify a scoped profile and check one exact repository commit."></a>
</p>

[Back to Reference](../../README.md#glossary) · [Evidence index](../README.md#gen4-validation-records)
