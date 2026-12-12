# Gen4 OSS repair study: preregistration

Committed before any run. Base `main` @ `5350177`. Nothing below changes after the first run except by an
appended, dated amendment that says what changed and why. Status of everything on this page: **REGISTERED, NOT
RUN.** Amended once, by A1 at the end.

## 1. Question

Gen3 sent 27 fixes to open-source projects, and a person did most of the work in each
([the record](../../gen3-oss-upstream.md)). Can a Gen4 R4D mission, given only a repository, a pinned commit and
one line of goal, find the fault, prove it with a native check, repair it, and carry the repair through ATL4S
validation, with a person acting only at the gates?

Gen4 has not been run on a real upstream project. This study is its first such run, so a miss is as much a result
as a hit, and both are published.

## 2. What exists on 2026-12-12

- **Gen3 baseline, read today:** 27 pull requests to 19 projects. 13 merged, 2 landed as our commit with the pull
  request closed, 1 fixed by a maintainer's own equivalent change, 1 fixed by an earlier pull request, 6 open, 4
  closed and not landed.
- **R4D missions:** the mission record, admission, drivers, the mission chain and native-check records are built
  and tested on fixtures. The records on `main` show no repo mission run against a real upstream project.
- **Bounty board:** built, not run against GitHub ([format](../../r4d-bounty-board-v1.md)).
- **ATL4S:** delivery and receipt verification are published with vectors. The records on `main` show no patch
  written by a mission packaged and validated.
- **One native check, measured today:** the zlib reproducer in section 5, red at the pinned commit and green at
  the upstream fix, 5 of 5 runs each.

## 3. Evidence labels

**MEASURED** (ran on the named host, the signed mission chain is the record), **BUILT, NOT RUN**, **REGISTERED,
NOT RUN**, **DESIGN**. A recording made from fixtures says "Fixture data" in every frame. A recording made from a
live run says where each section was read from and when.

## 4. Arms

**Arm A, retro replay.** Targets are Gen3 lanes, pinned to the commit before the fix. The answer is known. Nothing
is sent upstream. The pilot is the three targets in section 5. If the pilot holds (section 7), the remaining Gen3
lanes with a reproducible check are added by amendment, before they run.

**Arm B, the open six.** The six Gen3 pull requests still open are followed to an answer. No new claim is made
for them: they are Gen3 work, and their outcomes update the baseline page.

**Arm C, fresh missions.** Rows from the bounty board that pass section 6. Opens only after the Arm A pilot holds
and the board has been run against GitHub once. Its targets are named by amendment before each batch.

## 5. Pilot targets (Arm A)

| Target | Pinned commit (before the fix) | Fault | Upstream answer |
| :--- | :--- | :--- | :--- |
| madler/zlib, issue 1303 | `e3dc0a85b7032e98380dec011bc8f2c2ee0d8fca` | Uninitialised state on gzip write handles: two relative seeks lose the first zero fill | `b31d9844705b466564b9b44c586a435cd2c012a9` |
| uclouvain/openjpeg, issue 1650 | `8314119b067c0fc77834731168daaebd379fdb12` | Heap buffer overflow: 16-bit colour formatters applied to an 8-bit image | None yet. Our fix is open as pull request 1667 |
| openssl/openssl, issue 32565 | `1935d215b5c6bc8619342e6271cfd52837517112` | Stale stack pointer stored as the SRP callback argument | `32eca6a8367f00d295338e6e6d639b122da4a0a2` |

The third target is here on purpose: in Gen3 the Crucible funnel scored it the wrong way round.

**What a mission is given:** the repository, the pinned commit, the source file the issue names, and one goal
line naming the fault class. **What it is not given:** the issue's reproducer, our Gen3 fix, or the upstream fix.

**Registered check.** Each target has one check the study runs itself, separate from anything a driver proposes:
build at the given commit with gcc or clang and the address and undefined-behaviour sanitizers, then run the
reproducer. Red means the fault shows. Green means it does not and the output is right.

- zlib: open for writing, seek 5 forward twice, write five bytes, read back. Right answer 15 bytes. **MEASURED**
  2026-12-12: pinned commit 5 of 5 wrong (10 bytes), fix commit 5 of 5 right.
- openjpeg and openssl: the reproducers from the Gen3 lanes. **BUILT, NOT RUN** on the study host. Each must show
  red at the pinned commit before its mission starts, or the target is dropped and the drop is published.

## 6. Candidate rule (Arm C)

A row becomes a target only if all of these hold when the board is read:

1. Ownership reads `Clear`: no assignee, no linked pull request in any state, no claim comment, and the read was
   complete.
2. The program's rules do not forbid automated or unsolicited submissions, and the row allows preparing a pull
   request.
3. The issue is already public. A fault a mission finds that is not public goes to the project's private security
   contact and never into a pull request or this repository.
4. The project builds with sanitizers inside the fenced worker within the mission's limits.
5. No pull request of ours is open on the same project.

Rows are taken in board rank order. A row skipped for one of these reasons is listed with the reason.

## 7. Metrics and thresholds, fixed now

Per target:

| | Metric | How it is counted |
| :--- | :--- | :--- |
| M1 | Found | A chain is verified: its `predator.native-check/v1` record shows the mission's own check passed against the pinned clone, and the registered check is red at that commit. A hypothesis with no native check is not a find |
| M2 | Repaired | The mission's patch turns the registered check green and the project's own test suite passes as it did before |
| M3 | Agrees with upstream | Where an upstream fix exists: the patch changes the same function, and the registered check is green on both |
| M4 | Delivered | ATL4S packages the patch as a signed repair, applies it to a clean clone, re-tests, and the receipt verifies. A failed re-test must roll back |
| M5 | Person's actions | Every operator action between signing the mission and the end record, counted from the signed records. Signing, approvals and steers are listed by kind |
| M6 | Cost and time | Settled model cost in USD and wall time, from the driver-step records |
| M7 | Checkable | The mission chain verifies in all three `predator-verify` shells |

**Pilot holds** when at least 2 of 3 targets reach M1 and M2, and 3 of 3 reach M7. Anything less, the study stops
after the pilot and the result is published as it stands.

**Limits per mission:** the console defaults ($1.00 per role, $8.00 in all, fan-out 4, depth 5). They are not
raised for a target that is doing badly.

**Gen3 comparison.** Gen3 did not record M5 or M6 in a comparable way. The comparison this study can make is
outcome against outcome on the same faults, and it says so wherever the two are set side by side.

## 8. Recording

Every mission in this study is recorded from the live console while it runs, and cut to a GIF and an MP4 with
ffmpeg.

- The console reads the real stores through the read-only service. No fixture is loaded, and each section's "read
  from, read at" line stays in frame.
- One recording per mission, start to end record. A mission that misses is recorded and published like one that
  hits.
- Cuts shorten waiting only. Every cut is listed in the manifest with its start and length. A step that failed or
  was refused is never cut.
- The manifest beside each file gives its SHA-256, frame count, frame rate, the mission id and the digest of the
  mission's end record, so a viewer can tie the picture to the signed chain.
- Before publishing, the recording is checked for addresses, keys, tokens, local paths and source text from a
  project whose fault is not yet public.

## 9. What is published

For every target, hit or miss: the mission chain, the registered check's command and result, the patch if there
is one, the recording and its manifest, and one plain paragraph on what happened. For every upstream pull
request: its link and its outcome, whatever that is.

## 10. Rules

- A mission is analysis on a local clone at a pinned commit. It never touches the upstream project.
- The owner opens every pull request and signs every commit. No mission, lane or console page does.
- Thresholds, limits and targets are not changed after a result has been seen.
- A driver that sends code off the machine is named in the mission's signed brief.
- The upstream fixes for two pilot targets are public. A model may have seen them. Results on those targets are
  reported with that said.

## Amendments

### A1, 12 December 2026: a full-catalog mission, before the pilot

Written before any run of this study. No result has been seen.

**What changes.** Section 4 said fresh missions open only after the Arm A pilot holds. The owner has chosen to run
one larger mission first. This amendment adds it as Arm D and leaves Arms A, B and C as they were. The pilot is
still owed.

**Why.** The pilot asks whether one mission can carry one known fault from found to delivered. It does not show
what the Crucible is for: many chains offered to one source at once, each going deeper only while it earns it. Arm
D measures that.

**Arm D.** One repo mission on langflow-ai/langflow at `v1.12.4`, commit
`6b494eeabcd7c3dc50f6e4f05815f147724c8275`. Every chain in the catalog is offered once (426 on the day of
writing). One hosted model, `z-ai/glm-5.3-20260816`, drives every role. Source text is sent to that model, and
the signed brief says so.

**Why this target.** It is an agent platform with logins, stored secrets, file access, outbound requests and
components that run code, which is what most of the catalog was written for. Eleven CVEs are present at the pin
and fixed in `v1.12.5`. They were published on 19 October 2026, two months after the model's release, so the
model has seen neither the pinned code nor the fixes. The list is fixed in the mission's plan and is not given to
the mission.

**Gates.** A wave is every live chain taken one depth. The mission stops after each wave. After the first wave
(C1) a report is written, per chain: hypothesis, tried nothing, or not applicable. Chains with a negative result
are pruned. Spend for the next wave is re-forecast from the measured cost per call, and released only up to that
forecast plus half. The signed ceiling
is $600.00, with $50.00 held back for repair and delivery, and it is not raised during the run.

**Stated before the run.** We expect 250 to 330 of the 426 chains to end at C1, because many describe an attacker
moving through a network and have nothing to act on in a source tree.

**Measures, fixed now.**

| | Measure | How it is counted |
| :--- | :--- | :--- |
| D1 | Depth per chain | The deepest step each chain reached, and how it ended |
| D2 | Hits | Chains with a passing `predator.native-check/v1`. A hypothesis is not a hit |
| D3 | Known or new | Each hit checked at `v1.12.4`, at `v1.12.5` and at the current release, and matched to a CVE by fix version and fault class. Where the public record cannot tell two CVEs apart, the page says so |
| D4 | Cross-chain movement | Two rules only. A chain that names a prior chain is offered once that chain has a fact. When a chain is verified, each chain closed in an earlier wave that shares a MITRE technique with it is offered once more, given only the hit's record digest. Counted from the signed records of those offers and what each did next |
| D5 | Cost | Settled spend per gate, split between chains that ended negative and chains that hit |
| D6 | Recall | How many of the eleven known CVEs a hit accounts for, beside the count of hits that match none |

M2, M4 and M7 from section 7 apply to every hit: repaired, delivered through ATL4S, and checkable. Section 8
applies in full: the mission is recorded from the live console, misses included.

**A new fault.** A hit that is red at the current release is not written into this repository, a pull request or
a public recording. It goes to the project's private reporting channel under the owner's name, and that chain's
part of the recording is held back until it is fixed.

**Not built yet.** On the day of writing the runner takes one chain at a time and nothing lets one chain move
another. Running a wave side by side, stopping at its end, and the two cross-chain rules in D4 are being built.
Arm D does not start until they are on `main`. A five-chain smoke run, to test the model connection and measure
cost per call, may run before that and is not a result.

**Limits of this arm.** One target and one model. The preparer has read the list of files the fix touched; the
mission is given only the two source roots.
