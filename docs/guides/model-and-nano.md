# Model 1 and Nano · Training, selection and replay

[Predator overview](../../README.md#model-1-and-self-improvement-research) · [All guides](../README.md#product-guides)

<a id="gen3-adaptive-training"></a>
<a id="model-1-and-self-improvement-research"></a>

<a id="model-1--training-and-replay"></a>

[Training Studio](#training-studio) · [Nano engines](#three-engines) · [Evidence selection](#choosing-the-next-defensive-check) · [Replay](#3-reconstruction-and-replay) · [Experiments](studies.md#model-1-experiments)

## Training and replay · Model 1

<p align="center">
  <a href="../assets/predator-model-1-logo.jpg"><img src="../assets/predator-model-1-logo.jpg" width="420" alt="Predator Model 1, Aether’s locally hosted 9B security model, depicted in red terminal artwork."></a>
</p>

- **Local model.** Aether runs Qwen3.5-9B locally and trains a small adapter while keeping the base model fixed.
- **Decision accuracy.** In one study, accuracy rose from **49% to 91%** on 400 held-out synthetic cases.
- **Harder cases.** When the model had to follow evidence across functions, an independent checker confirmed **18 of 46** findings. [Training and evaluation](../research/quantum-comm-ops.md#model-1-phase-a)
- **[Research Grounds](p-box.md#research-grounds).** The evaluator preserved 43 first results from offline controls.
  - It accepted five correct repairs, rejected ten incorrect or unchanged submissions and caught one regression.
  - It preserved uncertainty when observations conflicted. Independent model comparisons remain unscored.

## Training Studio

- **Choose how to use a lab.** Practice a task, evaluate a model or separately approve local training. Training is off by default.
- **Control the evidence.** Check signed lab records, permitted use and consent before building a course. Keep evaluation examples separate from training material.
- **Compare models.** Resume from a checkpoint, reload a trained adapter and compare its decisions with the current model. Keep the current model when the candidate shows no verified improvement.

In a local CPU exercise, a small trained adapter matched the current model on six examples and took longer. The exercise tested the workflow. Independent evaluation of Model 1, Model 2 and Nano on these tasks remains open.

<a id="nano-language-and-its-search-mechanics"></a>

<a id="nano--language-runtime-and-verification"></a>

<a id="nano--rules-search-and-replay"></a>

## [Nano × R4D](https://github.com/AetherAi4/Nano) · Search and verification

<p align="center">
  <a href="https://github.com/AetherAi4/Nano"><img src="../assets/nano-x-r4d.png" width="276" alt="Nano × R4D"></a>
</p>

Nano helps R4D choose what to check next. An independent verifier checks the results before the team reuses them.

- **Repeatable comparisons.** Two runs of 19 public examples produced identical records across five approaches to selecting evidence.
- **Candidate checks.** The evaluator rejects incomplete or incompatible selection rules before scoring. The reserved evaluation remains unscored and the current policy stays in place.

<a id="three-engines"></a><a id="the-three-engines-in-plain-words"></a><a id="how-nano-represents-a-stalled-case"></a>

[Engine 1 · Rank](#1-adaptive-energy-tokenizer) · [Engine 2 · Test](#2-classical-brute-force-engine) · [Engine 3 · Replay with Model 1](#3-reconstruction-and-replay)

<a id="1-adaptive-energy-tokenizer"></a>

### Engine 1 · Adaptive energy tokenizer

- Turns a stalled task into a short list of options.
- Ranks options by estimated cost and updates the order after each trial.
- In 260 synthetic cases, a scripted reader needed about **2 attempts** versus **23** at random. Model 1’s results fell within the random range. [Study limits](studies.md#search-order)

<p align="center">
  <a href="../assets/engine-nano-tokenizer.svg"><img src="../assets/engine-nano-tokenizer.gif" width="760" alt="The Nano tokenizer ranks bounded candidates from a saved halt, updates the order from blind trial feedback, and stops at a verified hit. Open the static diagram."></a>
</p>

<a id="2-classical-brute-force-engine"></a>

### Engine 2 · Classical search

- Tests candidates on a CPU until the verifier confirms a result or the budget runs out.
- In a separate test, checked **65,536 combinations** per block of 16 choices and cross-checked the winner. [Search results](studies.md#search-order)

<p align="center">
  <a href="../assets/engine-classical-search.svg"><img src="../assets/engine-classical-search.gif" width="760" alt="Classical search tests a candidate, uses blind feedback to continue within budget, and stops on independent verification or when it runs out of attempts. Open the static diagram."></a>
</p>

### Choosing the next defensive check

- **Evidence selection.** Compare how well each strategy diagnoses an incident with up to four observations.
  - Replay the first decision across 60 synthetic cases covering identity, releases, SQL, Linux and Windows.
  - The candidate diagnosed 50 cases correctly versus 47 for the incumbent, but closed five cases incorrectly versus two. Predator kept the incumbent.
  - A larger replay used 546 cases across 14 fault types in identity, Entra ID, releases, SQL, Linux, Windows and dependencies. Each case took its verdict from the watchdog that would report it.
  - Both strategies diagnosed all 546 cases and closed none incorrectly. Every case kept its evidence within the first four observations, so the replay did not separate the two. Predator kept the incumbent.
- **Independent evaluation.** The evaluator preserves first results and skipped cases for replay. Reserved cases remain unscored.
- **Diagnostic research.** Compare a model’s choice of evidence with a fixed checklist and the current selection method.
  - Track correct diagnoses, cases closed in error and the cost of each observation. The development exercises included hints, so independent testing is still needed before changing the default.

<details>
<summary><strong>How Nano records and verifies a decision</strong></summary>

- The host supplies observations and enforces the owner’s rules.
- Nano records each proposed decision for replay. In the [route pilot](../research/blu3-watchdog-validation.md), Nano proposed a hold and the receiver applied local policy.

```mermaid
flowchart TD
  S["Nano source"]
  C["Compile and check types"]
  R["Run checked instructions"]
  G["Check scope and authority"]
  L["Ordered log and receipt"]
  V["Independent verifier"]
  B["Candidate for replay"]
  H["Record and review"]
  S --> C --> R --> G --> L --> V
  V -->|Supported| B
  V -->|Unknown or refuted| H
```

[Language reference](https://github.com/AetherAi4/Nano/blob/main/docs/language.md) · [Run receipts](https://github.com/AetherAi4/Nano/blob/main/docs/receipts.md)

</details>

<a id="3-reconstruction-and-replay"></a>

## Nano × R4D · Engine 3 · Reconstruction and replay

- **Reconstruct a step.** Test whether a recurring operation inside a trained model can run on its own.
- **Check its behavior.** Compare the replacement with the original and a classical baseline. ATLAS’s AQRC studies used toy networks and simulation. Reconstructing Model 1 remains a research goal.
- **Replay a procedure.** Run previously verified steps on a similar task, then check the result again.

<p align="center">
  <a href="../assets/engine-aqrc-reconstruction.svg"><img src="../assets/engine-aqrc-reconstruction.gif" width="760" alt="AQRC checks internal steps from toy networks, compares reconstruction options with a matched classical baseline, and retains a part when it matches the original behavior. Open the static diagram."></a>
</p>

<details>
<summary><strong>Replay design and early results</strong></summary>

- A hand-written procedure passed **8,400 familiar checks** but made false claims on **5 of 11** unfamiliar inputs.
- Templates built from 400 traces solved **zero unseen cases**. [Replay measurements](studies.md#replay-path) · [Separate IBM Fez compiler pilot](studies.md#joint5-compiler-the-ibm-fez-hardware-result)

<p align="center">
  <a href="../research/quantum-comm-ops.md#self-improvement-loop"><img src="../assets/model1-replay.svg" width="800" alt="Design figure with first measurements: replay at about zero model inference. First time: Model 1 reasons, search and tools find the way, the verifier proves it, AQRC compiles a replayable step, Atlas stores it. Next time: a new pin arrives, it matches a stored step, the step is replayed, the result comes back, with model inference near zero. Measured on fixtures: a hand-written replay skill answered 8,400 of 8,400 pins on its home ground with no model but asserted false things on 5 of 11 unfamiliar code shapes; templates compiled from 400 verified traces of the hand-written walker answered 0 percent of unseen pins; replaying a proven path paid only when it handed over the decision, 27 of 32 findings against 13 to 14."></a>
</p>

</details>

<a id="self-improvement-loop"></a><a id="gen3--gen4-the-self-improvement-loop"></a>

<a id="rsi--recursive-self-improvement-loop"></a>

## Recursive self-improvement loop · RSI

1. **Save the evidence** when Model 1 gets stuck.
2. **Test and replay** a verified sequence of steps.
3. **Train and evaluate** a new adapter on separate examples, then measure performance on fresh cases.

<p align="center">
  <a href="../assets/model1-rsi-loop.svg"><img src="../assets/model1-rsi-loop.gif" width="960" alt="The Model 1 research loop branches at a saved halt into search or training, then sends results through independent verification and the Atlas bank for replay or future training. The diagram labels the evidence for each step. Open the static diagram."></a>
</p>

In a 60-case study, partial replay recovered **13–14 of 32** findings. Replay through the decision recovered **27**. False alarms remained high, and sustained improvement across model generations is unproven. [Results and limitations](studies.md#model-1-experiments)

[Back to Model 1 and Nano](../../README.md#model-1-and-self-improvement-research) · [Evidence index](../README.md#gen4-validation-records)
