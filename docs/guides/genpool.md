# GenPool · Research Director

[Predator overview](../../README.md#genpool-research) · [All guides](../README.md#product-guides)

**GenPool Research Director** groups approved questions into a local P-BOX campaign. It starts in planning mode. Running experiments requires explicit approval.

## Did the change break checkout?

The shop still answered HTTP requests. Could a customer complete an order? GenPool ran **eight follow-up cases** across three questions in a local P-BOX lab.

| Question | What the lab showed |
| --- | --- |
| Was evidence missing? | Restoring browser coverage supplied the missing observation. |
| Was the original shop already broken? | Two runs of the unchanged shop reproduced an existing fault. |
| Did a change break checkout? | In two comparisons, only the changed version failed. HTTP and the neighboring service stayed healthy. |

**Synthetic evaluation.** All 40 recovery checks passed. Resetting the lab preserved the failed checkout in the record. Independent customer verification remains pending.

## Plan a campaign

- **Build a research backlog.** Group repeated reports of the same incident, keep earlier attempts and link new evidence to the original question. Recheck permissions before running a follow-up.
- **Define success criteria.** Record what would support or disprove each hypothesis, which services must stay healthy and when the result should remain inconclusive.
- **Prioritize experiments.** Resolve missing observations and baseline failures before attributing a problem to a change. Compare alternative rankings under the same budget and keep the current order unless a challenger earns adoption.
- **Plan controlled comparisons.** Turn a question into a registered test for missing coverage, baseline instability, a candidate regression or a possible slowdown. Timing studies require a provider that can reverse trial order. The current Studio runs the baseline first, so timing analysis has been tested with synthetic samples only.

## Run, recover and replay

- **Manage the campaign budget.** Track cases, time and compute. Reserve capacity for evaluation and recovery. After an interruption, reopen the original receipts before proceeding. If the outcome is uncertain, hold the reservation and stop.
- **Verify recovery before continuing.** Check service health, the protected neighbor, the restored snapshot, lease release and resource disposal. A successful reset preserves the original experiment’s finding, including a failed checkout.
- **Separate evaluation from experimentation.** Fix the evaluation rules and reserve unseen cases before testing. Independent confirmation requires a separately controlled evaluator. A local replay cannot grant that status.
- **Review and replay.** Open **Environment Studio → Research** to see why a question was selected, compare observations, inspect costs and recovery checks, and see why the campaign stopped. Rebuild the decision offline from signed records and a separately retained trust anchor.

## Earlier evidence-read study

A separate lab experiment temporarily activated candidates and checked rollback. Across three synthetic campaigns, GenPool verified cleanup for all 66 cases. One candidate reduced local evidence reads from 12 to 9 while preserving every expected decision. GenPool rolled back a second candidate and retained the current version when a third showed too little improvement. The read count does not establish a speedup. Persistent deployment remains unverified.

[Environment Studio](p-box.md#build-your-own-lab) · [Training Studio](model-and-nano.md#training-studio) · [Evidence selection](model-and-nano.md#choosing-the-next-defensive-check)

[Back to GenPool](../../README.md#genpool-research) · [Evidence index](../README.md#gen4-validation-records)
