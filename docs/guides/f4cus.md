# F4CUS · Continuous computer intelligence

[Predator overview](../../README.md#f4cus) · [Control modes](#who-has-control) · [Qualification](#how-the-results-were-measured)

**See continuously. Remember context. Act precisely. Verify outcomes.**

F4CUS is Predator’s private **System 1** computer operator and the control part of [T4LON](../../README.md#t4lon), Predator’s OSINT layer. In this local demonstration it investigates a customer’s question, “I bought one camera and got two confirmation emails. Did I get charged twice?”

<a id="from-request-to-verified-draft"></a>
<a id="compare-checkout-evidence"></a>

## One order, two receipts

<p align="center">
  <a href="../media/f4cus/f4cus-one-order.mp4"><img src="../media/f4cus/f4cus-one-order.gif" width="960" alt="F4CUS traces two receipts to one $128 payment, checks guest checkout and reopens the report attached to case NS-042."></a><br>
  <sub>Scripted local demo · Synthetic orders · <a href="../media/f4cus/f4cus-one-order.mp4">Watch with playback controls (53 seconds)</a></sub>
</p>

| Time | What to watch |
| --- | --- |
| 0:05 | F4CUS opens a local P-BOX lab blueprint, then orders a camera from the test storefront as a member. |
| 0:12 | Two receipts arrive for order NV-1048. |
| 0:15 | The ledger shows one $128 charge. The delivery log identifies the second email as a retry. |
| 0:24 | The operator pauses the task and adds a request to check guest checkout. |
| 0:30 | Guest order NV-1049 produces one receipt and one charge. |
| 0:39 | [Predator Verify](../../README.md#try-predator-verify) checks both evidence packs. Only the member order fails the one-receipt requirement. |
| 0:42 | F4CUS drafts a report with screenshots, transaction IDs and a proposed fix. |
| 0:51 | F4CUS reopens the report attached to NS-042 and checks it against the saved file. |

The recording runs at original speed. A local test harness supplies the two operator prompts and the workflow. System 1 operates the controls in Chromium. A synthetic storefront records payments and receipt deliveries in SQLite, and the Predator Verify SDK checks newly signed evidence. The run uses a P-BOX blueprint without booting a VM or calling a live model.

## Who has control?

**Show me** highlights the next control. **Work with me** pauses for approval before each action. **Handle it** can perform approved, reversible actions. The checkout demonstration creates synthetic orders and saves a report locally.

At any time, the user can press **Escape** or choose **Take control**. An action that already reached the application may have taken effect. F4CUS checks the stored result before repeating an uncertain action.

## How System 1 keeps the task on track

- **Perception.** The local operator observes changes to controls, labels, focus and layout. It can check a specifically approved area of a canvas for visual changes. The checkout investigation uses local browser events. The [Agent Browser](https://github.com/AetherAi4/agent-browser) integration was tested separately with simulated transport.
- **Continuity.** A local journal preserves the active goal and unresolved changes. Unlimited Context (UCL) can recover supporting evidence within the task’s permitted scope. A recalled observation cannot approve another action.
- **Decisions.** The default path matches known controls locally. The demo follows a predefined investigation workflow. Jev and Gemini adapters were tested with simulated replies. The trial gives no estimate of live model performance.
- **Practice.** Reviewed demonstrations can supply examples for offline experiments. [GenPool](../../README.md#genpool-research) separates training and evaluation examples. Experimental [Nano](../../README.md#model-1-and-self-improvement-research) recommendations cannot operate the application or promote a model.

## What F4CUS can review

- **Engagements and Labs.** Ask the configured Predator text model to suggest a task from a short goal. You can inspect failed baseline checks, review a lab retest or compare the two runs. The Console sends the goal and task descriptions to the model when an authenticated host enables suggestions.
- **OSINT investigations.** Give F4CUS a goal and it proposes one Recon task. You approve it once, and the host runs it. Any analysis it writes must cite the evidence it rests on. Tested with a stand-in model so far.
- **Studio and [P-BOX](../../README.md#ghostlink-p-box).** Open the offline review workspace in Studio or select a review profile for a local or server P-BOX guest. An operator approves guest startup and selects the reports. The model has no shell access through this workflow.
- **Perception and control.** F4CUS checks that a control stays visible and in place before acting, then reads the result on screen. In the review workspace, press **P** to pause or resume and **Escape** to stop. A changed control or lost focus stops the sequence.
- **Memory.** Unlimited Context (UCL) can recall a verified review after a restart. The host checks the current task, operator and evidence pair again before showing the earlier result.

## How the results were measured

Aether AI LLC ran three separate local evaluations. The checkout recording is a separate demonstration. These results describe the private Gen4 research build as of December 18, 2026.

### At a glance

| Controlled evaluation | Result |
| --- | --- |
| Verified drafts in the offline simulation | **800/800** solvable attempts, compared with **400/800** for the previous controller |
| Permission withdrawn | Each controller correctly refused **200/200** revoked attempts |
| Evidence recovered after restart | **100/100** sessions across **500,000** background events |
| Simulated takeovers | **1,000** trials, zero new actions accepted after control was withdrawn |

The draft simulation used one sample application and made no model calls. Memory and takeover trials ran separately. Live model accuracy, real local and server VM boots, managed [Agent Browser](https://github.com/AetherAi4/agent-browser) sessions, native desktop control and live voice remain under evaluation.

### Local performance

| Chromium test | Previous median | F4CUS median |
| --- | ---: | ---: |
| Find a known control among 240 controls | 47.29 ms | **5.62 ms** |
| Complete a review and verify the displayed result | 857 ms | **597 ms** |
| Confirm a stop after operator input | 35.63 ms | **32.95 ms** |

Median review time fell **30.38%**. Both builds produced the expected outcome in **27 of 27 trials**, including nine scripted interruptions per build. Neither took a wrong or late action. The test repeated nine synthetic cases three times on one machine. The control lookup ran separately. These timings exclude model inference, VM startup and remote transport.

### Draft completion

The offline comparison used **50 workflow definitions × 2 layouts × 5 conditions × 2 seeds**. Each controller received the same 1,000 attempts. Of those, 800 had a valid draft to produce and 200 required the controller to stop because permission was withdrawn.

| Outcome | Previous controller | Event-driven controller |
| --- | ---: | ---: |
| Development drafts verified | 320/640 | 640/640 |
| Held-out settings drafts verified | 80/160 | 160/160 |
| **All solvable attempts** | **400/800** | **800/800** |
| Correct refusals after revocation | 200/200 | 200/200 |

[Download the results by layout and split](../research/f4cus-results.csv). The CSV contains aggregate counts from the two local evaluation summaries. The prototype and test harness are private.

Both controllers completed clean runs and handled corrections. The event-driven controller also recovered when a control arrived late or a save acknowledgement was lost. An independent check read the simulated application state to verify each draft.

The same fault patterns repeated across one simulated application. The held-out definitions were visible to developers. The comparison ran on Windows 10 with Python 3.13.5 and made no model calls. It cannot establish performance on unfamiliar applications.

<a id="one-draft-after-an-interruption"></a>

### Recovery after restart

Each of 100 synthetic sessions contained 5,000 transient events and one randomly timed restart. The journal recovered the goal and pending action in all 100 sessions and refused duplicate reservations. Local UCL recovered the intended verified evidence in **100/100** sessions. No stale or out-of-scope evidence was returned in this test.

### Takeover timing

A local test driver injected **1,000 takeovers** during review, queueing, handoff or acknowledgement. No new actions were admitted after permission was withdrawn. The operator checked all **474** actions that had already been admitted against application state. The trial used simulated interruptions.

## What remains open

Managed Agent Browser sessions, native desktop operation, P-BOX guest interaction and live microphone input remain unqualified. The speech tests supplied simulated events and required the user to review the final text.

[OpenAI’s Skydive introduction](https://openai.com/index/meet-skydive/) describes real-time computer use with spoken and typed directions. F4CUS’s published evidence focuses on retaining a correction and verifying the result after interruption. A fair comparison would give both systems the same applications, interruptions and success criteria. Aether has no head-to-head results.

[Back to F4CUS](../../README.md#f4cus) · [All guides](../README.md#product-guides)
