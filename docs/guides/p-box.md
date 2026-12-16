# P-BOX · Environments, experiments and lessons

[Predator overview](../../README.md#p-box) · [All guides](../README.md#product-guides)

<a id="p-box-htb-training"></a><a id="p-box"></a>
<a id="disposable-pwnbox-for-autonomous-missions"></a>
<a id="p-box-predators-disposable-linux-vm"></a>

<a id="p-box-and-local-p-box--disposable-linux-vms"></a>

## Disposable Linux VMs · P-BOX and Local P-BOX

<p align="center">
  <a href="../assets/predator-pbox-logo.jpg"><img src="../assets/predator-pbox-logo.jpg" width="300" alt="Predator P-BOX"></a>
</p>

**Choose a desktop.** Open a disposable Linux VM on a private server or your workstation. Use it for authorized engagements, training or research. Discard the writable disk when you finish.

[Private server](#external-p-box) · [Ghostlink demo](#ghostlink-p-box) · [Local desktop](#local-p-box) · [Defensive verification](#p-box-verification) · [Training records](archive.md#hack-the-box-modules-and-demos)

[Build a lab](#build-your-own-lab) · [Create a lesson](#creator-studio) · [Package a lab](#portable-labs) · [Research Grounds](#research-grounds)

## Build your own lab

Start with a question your team needs to answer. Can customers still check out after a policy change? Is the supplier’s approved build running after a restart? Can you restore every required record from a backup?

<p align="center">
  <a href="../media/pbox-studio/build-your-own-lab.mp4"><img src="../media/pbox-studio/build-your-own-lab.gif" width="960" alt="A 64-second recording of the Studio on a local workstation. The home screen asks what you need to check. A small online shop is drawn in the Lab Builder as eight parts with their order and limits, then saved as a versioned blueprint. The Templates page shows starting points including a database restore, a supplier update, a restricted site ledger and a disconnected audit-logging repair, plus 36 exercises. Experiment Studio then rehearses three cases after a person approves: a good change passes with a browser checkout and a separate HTTP check agreeing, a bad change fails because checkout is blocked while the site still answers 200, and a run with no independent observer is marked missing evidence. Each lab is confirmed cleaned up and the evidence can be reopened."></a><br>
  <sub>Recorded from the Studio paired with a local fixture manager: a sample shop on loopback with simulated parts. The red outlines and the caption strip were added afterwards.</sub>
</p>

- **Environment Studio.** Choose from 12 templates and 36 defensive exercises, or design a custom lab.
  - Connect components, review permissions and resource needs, then save a versioned blueprint.
  - Reopen a saved setup, restore an earlier configuration or replay an exercise.
- **Experiment Studio.** Define what must keep working and review the checks before a run.
  - Compare the original setup with a proposed change. Check the browser journey, HTTP responses and neighboring services separately.
  - Schedule a repeat check, suppress duplicate requests and reopen signed evidence. An interrupted run stays unresolved until the outcome can be verified.
- **[GenPool Research Director](../../README.md#genpool-research).** Review follow-up questions from signed experiments and approve a bounded campaign in the local checkout lab.
- **Session controls.** Pause at a checkpoint, resume an approved session or cancel the exercise.
  - In simulated sessions, the lab stopped and released its reservation when approval expired, the owner revoked access or the operator stopped the run.

Aether tested these workflows with local applications and simulated resources. Multi-machine setup and independent cleanup verification on customer equipment remain unverified.

## Creator Studio

Turn a saved lab into a private lesson. For example, ask a learner to explain why a website passes its health check while checkout fails, then identify the evidence that supports their answer.

- **Lesson authoring.** Choose from 14 original defensive exercises or write a guided lesson. Preview the learner’s view, recover earlier drafts and freeze a revision for use in a course.
- **Assignments and assessment.** Organize lessons in a private catalog, set practice windows and review scores. The instructor can compare a learner’s first decision with later attempts and the evidence they cited.
- **Offline practice.** Prepare signed lesson exports, offline workbooks and printable PDFs. Sending reviewed practice to [Training Studio](model-and-nano.md#training-studio) requires separate consent.

The local preview uses one operator and simulated participants. Authenticated multi-user classrooms and external learning platform imports remain unverified.

## Portable labs

**In review.** The portable lab preview lets a team move a saved exercise between local workspaces.

- **Package a lab.** Choose from five package profiles. Review the components and intended recipient, then sign and download a `.pbox` file.
  - Prepare a Git directory, an OCI artifact or a restricted container export. Review what each format can preserve.
- **Inspect before import.** Check the publisher, signature, recipient and expected revision before opening the package as a new design. Running, sharing and training each require separate approval.
- **Manage transfers.** Keep packages in a private registry, recover interrupted transfers and revoke future access. Revocation cannot recall copies already downloaded.

Aether tested local transfers with synthetic data. Native VM and container execution and disconnected delivery under customer-controlled keys remain unverified.

<a id="p-box-verification"></a>

## Defensive verification for national security programs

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

- Aether recorded [three live service cutovers in P-BOX](../research/blu3-watchdog-validation.md#live-scrambler-rotation-in-p-box) and a [separate ATL4S offline repair trial](atl4s.md#atlas-delivery).
- P-BOX tests exercised the defensive runner and broker in simulated environments. Native Linux/KVM qualification and independent customer replay remain pending.

[Discuss a defensive evaluation](../../README.md#access-and-participation)

## Research Grounds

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

<a id="external-p-box"></a>

## P-BOX VM · Private server or VPS

<a id="ghostlink-p-box"></a><a id="training-evidence--p-box-in-use"></a>

### HTB Ghostlink · External P-BOX mission

Watch Predator’s Linux desktop on Aether’s private server during a Hack The Box training mission.

*The recording below includes challenge spoilers and visible lab command history.*

[Open the 670-frame guest recording · GIF, 17.8 MB](../htb/machines/ghostlink/Ghostlink-VM-Predator-final-replay.gif) · [Evidence and execution roles](../htb/machines/ghostlink/README.md)

<details>
<summary><strong>About this recording</strong></summary>

- **[Frame provenance](../htb/machines/ghostlink/replay-provenance.json).** The replay contains 670 recorded frames at 1600 × 920. Blank browser loads were removed.
- **[Operator roles](../htb/machines/ghostlink/README.md).** GLM-5.3 assisted with research. The operator completed the final challenge-file reads after recording stopped.
- **[HTB Pwnbox](https://help.hackthebox.com/en/articles/5185608-introduction-to-pwnbox).** The browser experience is similar. This recording shows Predator’s own VM.

</details>

### Manage the external VM

- **Prepare the workspace.** Agree on the approved work, session length and evidence to keep. Configure the private server or VPS.
- **Supervise a session.** Confirm the VM, use the desktop directly or watch an approved mission. Take control, hand it back or stop.
- **End the session.** The service removes the guest disk when the session ends or expires.

<p align="center">
  <a href="../media/pbox-external.png"><img src="../media/pbox-external.png" width="960" alt="Predator's external P-BOX VM showing the Linux desktop, shell tab, guest identity and operator controls."></a><br>
  <sub>External P-BOX on Aether’s private server · Desktop frame from the <a href="../htb/machines/ghostlink/README.md">published training recording</a></sub>
</p>

<a id="local-p-box"></a>

## Local P-BOX VM · Launch from Systems

On a configured Linux/KVM workstation, choose **Systems → Launch P-BOX**. A separate desktop opens. Try an application change, compare behavior or rehearse a repair in a fresh guest.

<p align="center">
  <a href="../media/pbox-local-demo.gif"><img src="../media/pbox-local-demo.gif" width="900" alt="Launch Local P-BOX from Systems, open Shell, list the files, read a sample briefing, then close the viewer and return to the running VM."></a><br>
  <sub>Local P-BOX · Recorded Console and viewer with a simulated guest · 13 seconds · <a href="../media/pbox-systems.png">Systems screenshot</a> · <a href="../media/pbox-local.png">Desktop and evidence panel</a></sub>
</p>

- **Resume your work.** Close the window to disconnect. Choose **Open desktop** to return to the same running VM.
- **Manage the session.** Check time remaining, CPU and memory use. Extend the session from Systems.
- **Start fresh.** Choose **Destroy P-BOX**. The manager verifies cleanup before reusing the workspace.

[Back to P-BOX](../../README.md#p-box) · [Evidence index](../README.md#gen4-validation-records)
