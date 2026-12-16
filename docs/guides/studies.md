# Public studies · Methods and results

[Predator overview](../../README.md#public-studies-and-results) · [All guides](../README.md#product-guides)

<a id="research-and-results"></a>

<a id="research-and-scientific-studies"></a>

<a id="how-to-read-our-numbers"></a>

A fixture has a known answer. Simulations run on classical hardware. Hardware studies name the device and workload. Modeled costs are estimates.

[Backend timings](#blu4-and-antiflock-backend-benchmarks) · [Software repair](#software-repair-studies) · [Model 1](#model-1-experiments) · [Search order](#search-order) · [Hardware](#joint5-compiler-on-ibm-fez)

## BLU4 and AntiFlock backend benchmarks

BLU4 ordered **4,000 evidence records 31.3× faster** by looking up dependencies in the existing record index. Every run produced the expected order.

**Evidence ordering · median time in milliseconds**

| Records | Before → After | Speedup |
| ---: | ---: | ---: |
| 500 | 5.64 → 1.46 | **3.9×** |
| 2,000 | 94.53 → 6.66 | **14.2×** |
| 4,000 | 408.99 → 13.06 | **31.3×** |

**Reopening a cached view.** The median fell from 1,244.76 µs to 0.84 µs for the same 128 records in memory. This excludes snapshot creation, HTTP and transfer.

**AntiFlock · median time in milliseconds**

| Operation | Before | After |
| --- | ---: | ---: |
| Freeze 256 decisions | 42.04 | 28.22 |
| Evaluate, freeze and write | 549.65 | 528.00 |

Reusing review data cut freeze time by **32.9%** with byte-identical output. The study used one signed capture and 255 declared gaps. Timings for the full command handler overlapped across runs.

**Local benchmark.** Synthetic workloads on a shared Windows workstation running CPython 3.13.5, December 15, 2026. Production latency and live Scrambler switch time were outside the test. [Timing samples and methods](../research/blu4-backend-benchmarks.json)

<a id="gen3-oss"></a>
<a id="what-the-public-research-found"></a>
<a id="banked-scientific-results"></a>

<a id="gen3-oss-banked-scientific-results"></a>

## Software repair studies

- **[CharLS Q3](../research/charls-q3.md).** Repairing an introduced C++ fault raised protected test passes from **16/24 to 24/24**, preserving every earlier pass. [Data](../research/charls-q3.json)
- **[QPACK](../research/gen3-qpack-experiment1.md).** Feedback found **5 of 8** introduced faults versus **2** without it. The incomplete classical comparison leaves the selector’s contribution unresolved. [Data](../research/gen3-qpack-experiment1.json)
- **[Gen3 open-source fixes](../research/gen3-oss-upstream.md).** Of 27 pull requests across 19 projects, 13 merged and 2 more commits landed. Others fixed 2 issues independently, 6 requests remained open and 4 closed without landing. People chose the issues and submitted the fixes. [December 12, 2026 snapshot](../research/gen3-oss-upstream.json)
- **[Gen4 repair study](../research/preregistrations/PREDATOR_GEN4_OSS_REPAIR_V1/PREREG.md).** Registered with fixed targets, checks and thresholds. Execution is pending.

<a id="model-1-experiments"></a><a id="replay-at-0-inference-solve-once-run-again-without-the-model"></a><a id="replay-path"></a>

## Model 1 experiments and replay

- **[Held-out decisions](../research/quantum-comm-ops.md#model-1-phase-a).** Accuracy rose from 49% to 91% on 400 synthetic cases with one training seed.
- **[Synthetic mission](../research/quantum-comm-ops.md#model-1-lane-run-r1).** Model 1 returned 172 of 178 findings with three false alarms. The scripted rule returned 156.
- **[Unfamiliar inputs](../research/quantum-comm-ops.md#model-1-compiled-pathways).** After 8,400 familiar checks passed, the procedure made false claims on 5 of 11 new input types. Templates from 400 traces solved zero unseen cases.
- **[Teacher replay](../research/quantum-comm-ops.md#self-improvement-loop).** Partial paths recovered 13–14 of 32 findings. Full paths recovered 27. False alarms stayed high.
- **[PL1 and D1](../research/quantum-comm-ops.md#self-improvement-loop).** With missing evidence, Nano recovered 15 of 50 cases, within the random range of 11–19. With evidence visible, each hint recovered at most one of 50. D1 will test the decision itself.

[Study data and experiment records](../research/quantum-comm-ops.json)

<a id="how-predator-chooses-the-next-move"></a><a id="search-order"></a>

## Search-order experiments

- **Synthetic search.** Trying each option once before focusing reached 200 of 200 scripted targets versus 136 without that first pass.
- **Historical replay.** In the one eligible Gen3 mission, the candidate reached 12 mechanisms versus 11 for the existing rule. Both studies favored a 90/10 split.
- **Attempt limits.** The tokenizer trial capped each run at 32 attempts and scored misses as 32. Showing the scripted reader all calls also took about two tries.

[Study and comparisons](../research/search-order.md) · [Data](../research/search-order.json) · [Scaling measurements](../research/search-scaling.md)

<a id="status-november-8-2026"></a><a id="measured-on-fixtures-no-quantum-computer-time-what-the-agents-measured"></a><a id="first-compounding-mission"></a>

<a id="quantum-comm-ops--verifiable-mission-briefings"></a><a id="quantum-comm-ops"></a><a id="gen3-quantum-comm-ops"></a>

## Quantum Comm Ops studies

Quantum Comm Ops sends short briefings that point recipients to verifiable evidence.

<p align="center">
  <a href="../research/quantum-comm-ops.md#ibm-hardware-missions"><img src="../assets/quantum-comm-ops-delivery.gif" width="960" alt="Animated Quantum Comm Ops study. A compiler prepares one briefing per scripted recipient; Nano and Atlas pass the batch to an IBM device, and 400 recipients check the briefings. Each of five missions delivered all 400 on the first attempt."></a><br>
  <sub><a href="../assets/quantum-comm-ops-overview.svg">Static overview</a> · <a href="../research/quantum-comm-ops.md#ibm-hardware-missions">IBM hardware results</a></sub>
</p>

- **Delivery.** All 400 scripted recipients verified their briefings on the first attempt in each of five IBM hardware missions. Some earlier trials required a retry.
- **Workload.** Each briefing used three circuits. Each mission used one job, five shots and five billed seconds of quantum processing time.
- **Use by teams.** Separate tests studied how workers used evidence and handled control messages. The mission bus ran in observation mode.

[Hardware delivery study](../research/quantum-comm-ops.md#ibm-hardware-missions) · [Mission bus and agent studies](../research/quantum-comm-ops.md#november-5-8-2026) · [First compounding mission](../research/quantum-comm-ops.md#first-compounding-mission) · [Data](../research/quantum-comm-ops.json)

<a id="joint5-compiler-the-ibm-fez-hardware-result"></a>

## joint5 compiler on IBM Fez

- **Circuit size.** On a six-variable test, joint5 reduced two-qubit gates from 144 to 103 on each of two circuits in one hardware job.
- **Tradeoff.** Both output distributions moved closer to ideal, but expected energy worsened on both. Better minimization remains unproven.

[Hardware measurements and uncertainty](../research/ibm-fez-pilot.md) · [Full-precision data](../research/ibm-pilot.json)

[Back to Public studies](../../README.md#public-studies-and-results) · [Evidence index](../README.md#gen4-validation-records)
