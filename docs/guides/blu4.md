# BLU4 · Incident response and recovery

[Predator overview](../../README.md#defensive-swarm-and-watchdog) · [All guides](../README.md#product-guides)

<a id="defensive-swarm-and-watchdog"></a>
<a id="blu4--autonomous-defense-and-incident-response"></a>
<a id="blu4--defense-and-incident-response"></a>

[Watchdogs](#enterprise-watchdogs) · [Web policy](#web-policy-review) · [AntiFlock](#antiflock) · [Scrambler](#scrambler) · [Verify a record](#checking-a-blu4-record-yourself)

<p align="center"><img src="../assets/blu4-banner.png" width="960" alt="BLU4, Predator’s defense and incident response system"></p>

BLU4 combines signed observations to decide whether an owner-approved response is warranted. Each incident records the trigger, action and recovery checks for offline review.

<p align="center">
  <a href="../media/blu4-console/blu4-one-incident.mp4"><img src="../media/blu4-console/blu4-one-incident.gif" width="960" alt="A 58-second walkthrough of the published sample incident on web-01. The owner first signs what BLU4 may do alone and for how long. One sensor fires and one source is slowed, then tarpitted, each confirmed by independent evidence, while a route sensor that goes blind for 50 seconds is recorded as a gap. Scrambler moves the service to a clean backend and freezes the old one. The service-wide hold comes only when edge and host sensors both report. Every action expires and the service returns to its original backend. The public offline verifier returns 28 of 28 lines verified and Verdict PASS, and all 15 altered copies fail. Three Console screens on fixture data show lost visibility, what may act without a person, and an unknown status."></a><br>
  <sub>Timeline rows are the public verifier's output on the <a href="../../tools/blu4-incident-vectors/valid/bundle.json">sample incident</a>, shortened to fit. Console screens show fixture data. The Active Directory watchdog was not run for this recording.</sub>
</p>

<a id="the-blu4-loop"></a>
<a id="how-blu4-makes-a-decision"></a>
<a id="what-blu4-can-watch"></a>

- **Coverage.** [Sensors](../research/blu4-sensor-kit-v1.md) report on routes, web traffic, hosts and tool calls. A silent sensor leaves a visible gap.
- **Approval.** New rules start in observation mode. The owner [sets the scope and duration](../research/blu4-promotion-ladder-v1.md) of any action. In the [sample incident](../../tools/blu4-incident-vectors/valid/bundle.json), each standing permission allows at most 20 uses a day, 900 seconds each.
- **Corroboration.** A [service-wide hold](../research/blu4-contract-v1.md) requires agreement from two independent types of sensor. In the sample incident, the hold followed reports from an edge sensor and a host sensor.

**Windows security review** uses sanitized records and signed reports offline.

- **Authentication and services.** Review Windows authentication and service records against owner policy.
  - Check legacy NTLM use, DCOM settings and whether an approved exception still applies.
  - Compare WebClient startup and running states with policy. Review WebDAV policy separately.
- **Runtime integrity.** Compare signed application reports with the approved software revision.
  - Check the installed file hash, loaded components and authorized instrumentation for the same application.
  - Flag stale reports and missing observations so reviewers can see which checks remain unresolved.

## Enterprise watchdogs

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
  - [Watch one audit setting go off, get corrected and be confirmed](r4d.md#sql-server-clip) on synthetic exports.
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

## Web protection policy review

- **Test changes before rollout.** Check whether a proposed rule blocks legitimate customer activity or disrupts a service that should stay available.
  - Compare browser results with direct service checks. Verify that maintenance restrictions still apply and neighboring pages remain reachable.
- **Review the decision.** In a local P-BOX exercise, the existing policy allowed two of three customer tasks. An incorrect change allowed only one, so BLU4 rejected it.
  - A revised policy allowed all three tasks, including checkout. It remained under review. Restoring the original configuration reproduced the original result.

The exercise used a local website and simulated authorization. Live firewall integration and independent deployment verification remain unverified.

[AntiFlock × BLU4](#antiflock) · [Scrambler × BLU4](#scrambler) · [Recovery demo](#blu4-suite-demonstration) · [Check a record](#checking-a-blu4-record-yourself)

<a id="antiflock"></a><a id="antiflock--signed-route-observations"></a>

<a id="antiflock--blu4--signed-route-observations"></a>

## Signed route observations · AntiFlock × BLU4

<p align="center">
  <a href="https://github.com/AetherAi4/AntiFlock"><img src="../assets/antiflock-readme-badge.png" height="144" alt="Open the AntiFlock repository"></a>
</p>

- **Check the route.** AntiFlock records the interface and gateway Linux selected. It can also read Tailscale or Headscale peer information. [Simulated demo](https://github.com/AetherAi4/AntiFlock#run-the-demo)
- **Explain a hold.** BLU4 compares signed route records with owner policy and independent host or edge observations. [Decision rules](../research/blu4-contract-v1.md)
- **Verify recovery.** In a [Gen3 test](../research/blu4-route-hold-demo.md), HTTPS returned `204` despite a gateway mismatch. The hold survived restart until fresh approval, a matching route and a new HTTPS check arrived. [Separate P-BOX trial](../research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box)

<a id="scrambler"></a>
<a id="blu4-automatic-response"></a>
<a id="automatic-response-within-limits-the-owner-signs"></a>

<a id="scrambler--moving-target-defense"></a>

<a id="scrambler--blu4--moving-target-defense"></a>

## Moving target defense · Scrambler × BLU4

<p align="center">
  <a href="../assets/scrambler-logo.jpg"><img src="../assets/scrambler-logo.jpg" width="320" alt="Scrambler’s blue S formed from network nodes and terminal characters."></a>
</p>

- **Move a service.** Scrambler can change the public entry point or switch to an approved replacement backend. The previous backend remains available for review. Clients using a cached address may temporarily lose access. [How movement works](../research/blu4-evidence-jump-v1.md)
- **Confirm the destination.** In [three live NGINX switches](../research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box) on an Aether-owned P-BOX, AntiFlock signed the route and a separate HTTPS check confirmed the backend.
- **Restore service.** BLU4 can request [traffic pacing or safe mode](../research/blu4-graduated-response-v1.md) within the owner’s policy. In the [rehearsal](../media/blu4-suite/README.md), fresh checks supported a return to the original backend.

<a id="blu4-suite-demonstration"></a>
<a id="recorded-blu3-pilots"></a>
<a id="the-blu4-suite-end-to-end"></a>
<a id="what-has-and-has-not-been-proven"></a>
<a id="what-blu4-does-not-do-yet"></a>

## Recorded response and recovery

[![BLU4 switches a web service to safe mode, records recovery, and verifies the incident.](../media/blu4-suite/blu4-suite.gif)](../media/blu4-suite/README.md)

- **402 of 402 requests completed** in a Linux container rehearsal. Twenty needed one retry.
- **Test conditions.** NGINX and Scrambler ran with local clients and a simulated route sensor. Production enrollment and rule promotion are pending. [Transcript](../media/blu4-suite/README.md)

**BLU4 service recovery tests** used a simulated service and signed client observations.

- **Customer-visible recovery.** A client opens the service, retrieves an item summary and checks the returned value over time. A healthy front page alone cannot establish recovery.
- **Neighbor health.** Paired runs compare the same fault with response enabled and disabled while monitoring a second service.
- **Rollback and recurrence.** All 30 pairs matched the expected outcomes, including a later outage and a failed rollback. Native service qualification is pending.

<a id="what-an-operator-sees"></a>
<a id="the-blu4-console"></a>
<a id="blu4-console"></a>

- **[Read-only Console](../media/blu4-console/walkthrough.gif).** Inspect the evidence behind a decision and when the receiver last responded. Signed test records show why a past switch alone cannot confirm the current backend. [Decision explanations](../research/blu4-why-v1.md)

<a id="offense-feeds-defense"></a>
<a id="proposed-response-architecture"></a>

- **[Regression checks](../research/r4d-findings-v1.md).** BLU4 can use R4D findings to measure detection and false holds on clean traffic. [Range scorecard](../research/blu4-range-scoreboard-format.md)

[BLU4 and AntiFlock backend benchmarks](studies.md#blu4-and-antiflock-backend-benchmarks) compare evidence ordering, repeated Console reads and decision recording.

## Checking a BLU4 record yourself

1. Use GitHub’s **Download raw file** for the [HTML verifier](../../packages/predator-verify-web/predator-verify.html), [signed sample](../../tools/blu4-incident-vectors/valid/bundle.json), [test keys](../../tools/blu4-incident-vectors/trust.json) and [altered copy](../../tools/blu4-incident-vectors/refusals/altered-observation.json).
2. Open the HTML file offline. Select `bundle.json` and `trust.json` together. Expect **28 verified records** and `PASS`.
3. Select `altered-observation.json` **with `trust.json` again**. Expect `FAIL` and `UNVERIFIED item 6`.

[All 15 altered samples](../../tools/blu4-incident-vectors/refusals/) fail verification.

From the repository root, after [installing the verifier](../../packages/README.md), run the same signed example in your terminal.

```sh
cd tools/blu4-incident-vectors
predator-verify blu4-incident \
  valid/bundle.json \
  --trust trust.json
```

A pass verifies the signatures under the supplied keys, the chain of records, and each action's authorization. Classifying the underlying traffic requires independent evidence. [Verifier packages](../../packages/README.md) · [Incident bundle format](../research/blu4-incident-bundle-v1.md)

[Back to BLU4](../../README.md#defensive-swarm-and-watchdog) · [Evidence index](../README.md#gen4-validation-records)
