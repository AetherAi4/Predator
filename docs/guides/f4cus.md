# F4CUS · Continuous computer intelligence

[Predator overview](../../README.md#f4cus) · [Control modes](#who-has-control) · [Qualification](#how-the-results-were-measured)

**See continuously. Remember context. Act precisely. Verify outcomes.**

F4CUS is the product name for Predator’s private **System 1** computer operator. In this demonstration it uses the [Predator Verify](../../README.md#try-predator-verify) interface to compare two sets of checkout evidence.

<a id="from-request-to-verified-draft"></a>

## Compare checkout evidence

<p align="center">
  <a href="../media/f4cus/f4cus-verify.mp4"><img src="../media/f4cus/f4cus-verify.gif" width="840" alt="F4CUS opens a failed checkout requirement, sets a baseline and compares it with the passing retest in Predator Verify."></a><br>
  <sub><a href="../media/f4cus/f4cus-verify.mp4">Watch the 37-second recording with playback controls</a> · <a href="../media/f4cus/f4cus-verify.gif">Open the GIF</a></sub>
</p>

| Time | What to look for |
| --- | --- |
| 0:08 | **Reject** appears. Four of the five required checks are satisfied. |
| 0:15 | F4CUS opens the failed checkout requirement and inspects the observation. |
| 0:20 | F4CUS sets the first result as the baseline and loads the retest. |
| 0:27 | **Ready for review** appears. All five requirements are satisfied. |
| 0:33 | The comparison shows which requirement changed and how that changed the decision. |

The recording uses synthetic evidence and a local Chromium session. A test harness supplies the two folders in order. F4CUS operates the viewer controls, and Predator Verify checks the evidence. Both results were checked against the SDK for the same subject, policy and trust settings. The comparison does not approve deployment.

## Who has control?

**Show me** highlights the next control. **Work with me** pauses for approval before each action. **Handle it** can perform approved, reversible actions. The checkout demonstration is read-only.

At any time, the user can press **Escape** or choose **Take control**. An action that already reached the application may have taken effect. F4CUS checks the stored result before repeating an uncertain action.

## How System 1 keeps the task on track

- **Perception.** The local operator observes changes to controls, labels, focus and layout. It can check a specifically approved area of a canvas for visual changes. The checkout comparison uses local browser events. The [Agent Browser](https://github.com/AetherAi4/agent-browser) integration was tested separately with simulated transport.
- **Continuity.** A local journal preserves the active goal and unresolved changes. Unlimited Context (UCL) can recover supporting evidence within the task’s permitted scope. A recalled observation cannot approve another action.
- **Decisions.** The default path matches known controls locally. The demo follows a predefined comparison task. Jev and Gemini adapters were tested with simulated replies. The trial gives no estimate of live model performance.
- **Practice.** Reviewed demonstrations can supply examples for offline experiments. [GenPool](../../README.md#genpool-research) separates training and evaluation examples. Experimental [Nano](../../README.md#model-1-and-self-improvement-research) recommendations cannot operate the application or promote a model.

## How the results were measured

Aether AI LLC ran three separate local evaluations. The checkout recording is a separate demonstration. These results describe the private Gen4 research build as of December 18, 2026.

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
