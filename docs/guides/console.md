# Console · Approvals, investigations and reports

[Predator overview](../../README.md#r4d-console) · [All guides](../README.md#product-guides)

What would a reviewer need to see before closing a finding? Follow one sample case, then review the records behind the decision.

[Engagement review](#engagement-review) · [Repair walkthrough](#contract-walkthrough) · [Controls](#console-features) · [Reports](#investigations-and-reports) · [Operator access](#predator-cli-console)

## Engagement review

[Watch the R4D recording](../media/predator-console/engagement-review.mp4) · [Open the graph](../media/predator-console/engagement-graph.png) · [Read the coverage definitions](../research/engagement-review.md)

The 49-second recording uses a signed synthetic case in the private Console. It follows a step back to its source. The linked screenshots focus on a finding in the same case. The longer repair walkthrough uses a separate example.

| Time | What to look for |
| --- | --- |
| 0:00 | Two scope entries and the missions linked to the repository |
| 0:06 | The combined history and its exploration graph |
| 0:15 | Direct relationships for the selected step |
| 0:25 | The original task graph and report manifest digest |
| 0:35 | Inventory coverage and its missing link |
| 0:40 | Evidence limits and the recorded repair |

### Read the selected finding

<p align="center">
  <a href="../media/predator-console/engagement-record.png"><img src="../media/predator-console/engagement-record.png" width="472" alt="R4D record inspector with Lineage verified, finding status Modeled, the original task and three direct relationships."></a>
</p>

The [README graph](../../README.md#engagement-demo) highlights the record ending in **1332**. The inspector gives two answers. **Lineage verified** means the record’s history checks out. **Modeled** means the finding itself remains a hypothesis.

1. In **R4D → Engagements → Assets**, inspect both scope entries. The repository has an exact mission link. A host address alone does not establish that link.
2. In **Exploration graph**, choose **All recorded sources** and search for `1332`. Select the result to see the original task, related evidence and recorded finding status. **Open source graph** returns to that task. The combined view keeps task and mission identities separate.
3. In **Coverage**, compare **Repair** with **Retest**. Each reads **1 / 1** in this sample. The counts describe separate records. Open **Evidence** to see why the connection between them is still unconfirmed.
4. In **History**, compare earlier and later scope receipts when the signed history connects them. Review unmatched records separately. A change in scope can remove a finding from view without fixing it.

[Public report checks](../../README.md#verify-a-mission) use a separate signed example that anyone can download.

<a id="r4d-console"></a><a id="contract-walkthrough"></a>

## Console · One case, start to finish

<p align="center">
  <a href="../media/predator-console/contract-walkthrough.mp4"><img src="../media/predator-console/contract-walkthrough.gif" width="960" alt="Console walkthrough on sample records. Follow the signed scope, spending limits, evidence review, inconclusive retest and offline export."></a><br>
  <sub>103-second preview. <a href="../media/predator-console/contract-walkthrough.mp4"><b>Watch the full walkthrough</b></a> (7 min 48 s, MP4). Recorded from the console on sample records. No live system is shown, and what is only a preview is labelled on screen.</sub>
</p>

**How can a reviewer tell whether a repair worked?**

- **Check authority.** The walkthrough uses sample cases and a real local signer with temporary keys.
- **Check the repair.** The offline delivery scene uses sample records. The Console keeps the finding open when a passing test cannot be tied to the installed repair. Verified closure is still pending.
- **Check the evidence offline.** [Predator Verify](../../packages/README.md) accepted the sample [report pack](../research/mission-pack-v1.md) with networking disabled. It rejected a one-byte change and a signer outside the trusted set.

<details>
<summary><strong>Browse the nine walkthrough chapters</strong></summary>

- **Scope and approvals.** See the signed plan, who can stop work and how the reviewer grades evidence.

<p align="center">
  <a href="../media/predator-console/contract/chapter-1.jpg"><img src="../media/predator-console/contract/chapter-1.jpg" width="32%" alt="Chapter 1 of the walkthrough, on sample records: Who allowed this, and on exactly what?"></a>
  <a href="../media/predator-console/contract/chapter-2.jpg"><img src="../media/predator-console/contract/chapter-2.jpg" width="32%" alt="Chapter 2 of the walkthrough, on sample records: What can act without me, and how do I stop it?"></a>
  <a href="../media/predator-console/contract/chapter-3.jpg"><img src="../media/predator-console/contract/chapter-3.jpg" width="32%" alt="Chapter 3 of the walkthrough, on sample records: Is this proven, or only signed?"></a>
  <br><sub>1 · 0:06 &nbsp; / &nbsp; 2 · 1:09 &nbsp; / &nbsp; 3 · 1:47</sub>
</p>

- **Decisions and delivery.** Follow the decision log, a route mismatch and the offline repair preview.

<p align="center">
  <a href="../media/predator-console/contract/chapter-4.jpg"><img src="../media/predator-console/contract/chapter-4.jpg" width="32%" alt="Chapter 4 of the walkthrough, on sample records: What did the machine decide, and under whose rule?"></a>
  <a href="../media/predator-console/contract/chapter-5.jpg"><img src="../media/predator-console/contract/chapter-5.jpg" width="32%" alt="Chapter 5 of the walkthrough, on sample records: Would you notice if nothing was down?"></a>
  <a href="../media/predator-console/contract/chapter-6.jpg"><img src="../media/predator-console/contract/chapter-6.jpg" width="32%" alt="Chapter 6 of the walkthrough, on sample records: How does a fix reach a site with no network?"></a>
  <br><sub>4 · 2:37 &nbsp; / &nbsp; 5 · 3:54 &nbsp; / &nbsp; 6 · 4:34</sub>
</p>

- **Retest and verification.** See why a late pass leaves the finding open, then check the evidence offline.

<p align="center">
  <a href="../media/predator-console/contract/chapter-7.jpg"><img src="../media/predator-console/contract/chapter-7.jpg" width="32%" alt="Chapter 7 of the walkthrough, on sample records: A pass arrives. Does it describe the system now?"></a>
  <a href="../media/predator-console/contract/chapter-8.jpg"><img src="../media/predator-console/contract/chapter-8.jpg" width="32%" alt="Chapter 8 of the walkthrough, on sample records: Will it tell me the truth when a pass looks good?"></a>
  <a href="../media/predator-console/contract/chapter-9.jpg"><img src="../media/predator-console/contract/chapter-9.jpg" width="32%" alt="Chapter 9 of the walkthrough, on sample records: Can my own people check this without you?"></a>
  <br><sub>7 · 5:07 &nbsp; / &nbsp; 8 · 5:50 &nbsp; / &nbsp; 9 · 6:39</sub>
</p>

</details>

<a id="one-working-day-on-one-screen"></a><a id="console-features"></a>

### What the Console shows

- **Operator control.** The Console shows the operator, scope and permitted actions across R4D, BLU4 and ATL4S. Changes require a local signature.
- **Approval checks.** In a scripted trial, only the approved request wrote a file. Denial, timeout and signer failure blocked the write. Live model chat remains untested. [Trial records](../research/console-approvals-v1.md) · [Approvals clip](../media/predator-console/r4d-approvals.gif)
- **Decision history.** Trace a decision to the signed observation and journal entries available at the time. Later evidence stays visible without changing the original record.
- **Missing approvals.** In a trial, a re-signed [mission pack](../research/mission-pack-v1.md) passed its integrity check. Comparing it with a separately retained list of required records exposed the missing approval.
- **Next steps.** The [Next tab](../media/predator-console/r4d-next.gif) suggests up to five registered runs and starts none automatically. Its ranking has been tested on samples.
- **Systems timeline.** Review scheduled checks and follow an incident from the first observation through recovery review.
  - Open the supporting record to check its source, scope and freshness. Viewing the timeline grants no approval.
- **Review workbench.** Open the workbench with `Ctrl+K` or `Cmd+K`.
  - Preview a local JSON draft to see counts of findings, evidence references, timeline entries and publication blockers.
  - In the offline review environment, with an authorized session, inspect a recorded observation, attach the result to a case and preview a report.

## Investigations and reports

Keep one case from the first note to a signed report that a reviewer can check without Aether. Aether tested these tools with synthetic records.

<p align="center">
  <a href="../media/predator-console/r4d-case-notebook.mp4"><img src="../media/predator-console/r4d-case-notebook.gif" width="960" alt="A 49-second walkthrough of one synthetic case. Notes, a question and a hypothesis are saved as revisions with their evidence, and a model suggestion stays marked unverified. A finding with a conflicting observation cannot be confirmed. It moves from draft to awaiting retest, is refused resolution without recovery evidence, resolves once independent retest evidence is attached, and is later reopened while revision 20 still reads resolved. A signed archive opens read-only at that revision and flags evidence that has since expired. Twelve report designs are shown, with PDF, HTML, Markdown and JSON exports and the checks that hold a release. The signed report verifies offline, then fails after a byte, the expected revision, the policy, an original or the signer is changed."></a><br>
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

## Predator CLI console

<p align="center">
    <a href="../assets/predator-cli-console-preview.png"><img src="../assets/predator-cli-console-preview.png" width="800" alt="Predator CLI console preview showing a mission label and context indicators."></a><br>
    <sub>Private operator console · illustrative layout and counters</sub>
</p>

<p align="center">
    <img src="../assets/badge-predator-r3d.svg" height="32" alt="Predator R3D">
    <img src="../assets/badge-predator-blu3.svg" height="32" alt="Predator BLU3">
</p>

- Request access to Gen3 capabilities through the private CLI. Operator access and research applications are reviewed separately. <a href="r4d.md#the-private-cli-around-it">Operator tools →</a>

[Back to Console](../../README.md#r4d-console) · [Evidence index](../README.md#gen4-validation-records)
