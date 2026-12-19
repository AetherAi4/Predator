# R4D engagement review qualification

The Console brings recorded scope, inventory, exploration history, findings and remediation evidence into a single engagement review. The December 18, 2026 qualification exercised this workflow locally with synthetic records. [R4D engagement overview](../../README.md#r4d-engagement)

## How to read coverage

Each measure reports a count against its own eligible records. Missing, stale and conflicting evidence remains visible in the review.

| Measure | What the Console counts |
| --- | --- |
| Inventory | Scope receipt memberships with exact mission links, out of recorded memberships. An item on two receipts contributes twice. Mission links currently identify repositories. Host ownership requires separate evidence beyond a guest address. |
| Assessment completion | Signed, scope-bound missions with a final stop in the matching journal, out of recorded signed, scope-bound missions. A final stop records that the mission ended. |
| Freshness | Observed sources read at the snapshot cutoff, out of observed sources with comparable read times. The underlying observations may be older than the source reads. |
| Verification | Signed, scope-bound findings with verified check evidence, out of recorded signed, scope-bound findings. |
| Repair | Signed, scope-bound findings with an applicable repair on record, out of recorded signed, scope-bound findings. Rollbacks are excluded. Current effectiveness requires separate evidence. |
| Retest | Eligible signed requests with a verified result from a check that ran, out of exactly bound signed requests. |
| Source visibility | Observed review sections, out of the sections defined by the review. |

History compares signed scope receipts and the observations tied to them. Findings without a matching observation remain unpaired. A verified graph relationship establishes recorded lineage. A modeled finding still needs its own evidence. [Mission pack format and sample verification](mission-pack-v1.md)

## Local qualification results

- 52 Node tests and 21 Python tests passed, including nine asset-serving subtests. Two legacy task fixtures produced identical canonical graph data in Python and JavaScript. A disconnected replay on the same machine kept historical records and marked coverage stale.
- Offline Chromium 149.0.7827.55 used a signed synthetic engagement at widths of 1,440 and 390 CSS pixels. It passed navigation, selection, search, memory fallback and overflow checks. The harness used keyboard events for selected interactions. Automated desktop axe checks found zero critical violations across the five panels exercised.
- A separate headless Chromium check scrolled the paginated graph over 2,470 pixels in three 120-frame sweeps. Animation frame callbacks averaged 59.96–59.98 Hz across the sweeps. Each page mounts up to 12 records and draws up to 96 links between records on that page.

## Scale benchmark

The fixture contained 10,000 inventory items, 100,000 graph nodes, 99,900 edges and 500 pairs of finding observations. The benchmark ran on Windows 10 with an Intel Core i7-8700, 12 logical CPUs, 15.8 GiB of RAM and Node 24.18.0. Each operation had three warmups and 20 timed samples. The table reports nearest-rank p95 elapsed time.

| Operation | p95 (ms) |
| --- | ---: |
| Summary projection | 148.702 |
| Inventory search and first page | 3.633 |
| Inventory selection, page and inspector | 0.287 |
| History projection and initial index | 416.149 |
| Indexed history search and first page | 13.567 |
| Indexed history selection, page and inspector | 0.039 |
| Scope and finding comparison | 50.434 |

The benchmark supplies synthetic inputs in the form the Console uses after validation. Setup, assertions, snapshot parsing, signature checks and browser rendering are outside the timed operations.

## Open qualification

Persisted recall passed locally with version 0.3.1 of the review memory library. The declared 0.5.x series, integration with a customer-authenticated host, the full repository regression suite, independent reproduction on separate hardware and a complete keyboard-only review remain unverified. The results describe local review behavior and benchmark performance. Security outcomes on live targets and comparative effectiveness are outside the qualification.
