# F4CUS · Continuous computer intelligence

[Predator overview](../../README.md#f4cus) · [Control modes](#who-has-control) · [Qualification](#how-the-results-were-measured)

**See continuously. Remember context. Act precisely. Verify outcomes.**

F4CUS is the product name for Predator’s private **System 1** computer operator. The current build runs an opt-in report exercise inside an isolated Chromium window. It uses a sample application with synthetic data and has no access to the user’s other tabs.

## From request to verified draft

In **Work with me**, the Goal field shows the initial request, **Prepare October by region**. The user enters **Use September by team** in Correction. The operator updates the current goal, waits for approval and checks the saved result independently.

**[Watch the report correction](../media/f4cus/f4cus-report.mp4)** · [Review the request before saving](../media/f4cus/f4cus-review.png) · [Inspect the verified result](../media/f4cus/f4cus-verified.png)

<p align="center">
  <a href="../media/f4cus/f4cus-verified.png"><img src="../media/f4cus/f4cus-verified.png" width="960" alt="The Report operator confirms one September team draft, seven rows and $420. No further action is queued."></a>
</p>

| Time | What to look for |
| --- | --- |
| 0:08 | The October report shows eight rows totaling $480. |
| 0:12 | The user changes both the month and the grouping. |
| 0:20 | The corrected report waits for one-time approval. |
| 0:29 | The operator verifies a single saved draft against the application’s records. |

## One draft after an interruption

A separate recovery test starts with the same October request. Before saving, the user changes the month to September and takes over to select **Team**. The test delays the October response and withholds the save acknowledgement. The recording above shows the normal approval flow.

| Moment | What the operator checks |
| --- | --- |
| The user enters “Use September” | The active goal changes. A delayed October result can no longer authorize an action. |
| The user presses Escape and selects Team | New input stops. On return, the operator reads the current controls and asks the user to confirm the change. |
| The user approves the draft | The application saves the draft. The test withholds the acknowledgement. |
| The session restarts | The operator checks the application’s own records before considering another save. |
| The result is verified | Exactly one draft matches September, Team, seven rows and a total of **$420**. |

A success message alone cannot close the task. The verifier also rejected a wrong-month draft and a success message with an empty store. A transfer to a separate local training editor requires its own review and a check at the destination.

## Who has control?

**Show me** highlights the next control. **Work with me** pauses for approval before each action. **Handle it** can apply reversible filters for this exercise. All three modes reserve the save decision for the user.

At any time, the user can press **Escape** or choose **Take control**. An action that already reached the application may have taken effect. F4CUS checks the stored result before repeating an uncertain action.

## How System 1 keeps the task on track

- **Perception.** The local operator observes changes to controls, labels, focus and layout. It can check a specifically approved area of a canvas for visual changes. The report exercise uses local browser events. The [Agent Browser](https://github.com/AetherAi4/agent-browser) integration was tested separately with simulated transport.
- **Continuity.** A local journal preserves the active goal and unresolved changes. Unlimited Context (UCL) can recover supporting evidence within the task’s permitted scope. A recalled observation cannot approve another action.
- **Decisions.** The default path matches known controls locally. The report accepts a limited vocabulary for September or October and team or region. Jev and Gemini adapters were tested with simulated replies. The trial gives no estimate of live model performance.
- **Practice.** Reviewed demonstrations can supply examples for offline experiments. [GenPool](../../README.md#genpool-research) separates training and evaluation examples. Experimental [Nano](../../README.md#model-1-and-self-improvement-research) recommendations cannot operate the application or promote a model.

## How the results were measured

Aether AI LLC ran three separate local evaluations. The Chromium example above is a fourth, smaller integration exercise. These results describe the private Gen4 research build as of December 18, 2026.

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

### Recovery after restart

Each of 100 synthetic sessions contained 5,000 transient events and one randomly timed restart. The journal recovered the goal and pending action in all 100 sessions and refused duplicate reservations. Local UCL recovered the intended verified evidence in **100/100** sessions. No stale or out-of-scope evidence was returned in this test.

### Takeover timing

A local test driver injected **1,000 takeovers** during review, queueing, handoff or acknowledgement. No new actions were admitted after permission was withdrawn. The operator checked all **474** actions that had already been admitted against application state. The trial used simulated interruptions.

## What remains open

Managed Agent Browser sessions, native desktop operation, P-BOX guest interaction and live microphone input remain unqualified. The speech tests supplied simulated events and required the user to review the final text.

[OpenAI’s Skydive introduction](https://openai.com/index/meet-skydive/) describes real-time computer use with spoken and typed directions. F4CUS’s published evidence focuses on retaining a correction and verifying the result after interruption. A fair comparison would give both systems the same applications, interruptions and success criteria. Aether has no head-to-head results.

[Back to F4CUS](../../README.md#f4cus) · [All guides](../README.md#product-guides)
