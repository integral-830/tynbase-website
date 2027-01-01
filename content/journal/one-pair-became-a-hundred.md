---
title: "How a one-pair rehearsal ran 100 pairs"
status: published
date: 2027-01-01
author: Ayush Verma
category: Development Journal
summary: "A stage name bypassed the rehearsal limit. The recovery also taught us why a later full disk cannot explain an earlier failure on its own."
tags: [Failure analysis, Benchmarking]
order: 14
---

We wanted one group from each stage of the capture comparison. The command requested one. The saved schedule for a single-branch seal contained 100.

## A prefix made a scheduling decision

The write workload was called `P1`. A different stage, `P1D-1`, measured the work required to finish a branch and collect its evidence. Both passed a test for names beginning with `P1`. That test allowed the seal stage to keep its full schedule.

Here is the distinction stripped down to the input that caused it.

```python
stage = "P1D-1"
assert stage.startswith("P1")
assert stage != "P1"
```

The mistake was visible before the first database operation. We had been reading the requested count. The next thing to inspect was the schedule the runner actually produced.

## Three observations, two unresolved questions

On 31 December a wide-row case also stopped during a key-ledger operation. Later, the system disk filled during the join. We know when the disk problem became visible. We do not know whether it was already responsible for the earlier failure.

| Observation | Evidence needed to diagnose it |
| --- | --- |
| Excess seal work | Requested count and expanded schedule |
| Key-ledger failure | A specific refusal or failure at that operation |
| Join ran out of storage | Capacity at the destination during the join |

A large schedule can increase storage pressure. That is a plausible mechanism. It does not prove why the first operation stopped or how much space each stage would have needed in isolation.

## What changed in the repeat

The [runner correction](https://github.com/integral-830/tynbase/commit/01c5d9686ff406c6810e5ec242d9128ab9a27388) honored the rehearsal count and distinguished reader limits from generic failures. The next schedule contained one group for each seal workload. All four capture methods completed the single-branch group. On wide rows, the log reader and all three ledgers recorded explicit limits. Those refusals describe the new run. They cannot diagnose the old one retroactively.

The join rejected the short sample count as expected. We kept that outcome. A rehearsal that establishes whether the code can stop and explain a refusal cannot establish which method is faster.

The practical change for the next operator is cheap. Print the expanded schedule, check the count for each stage and budget space for intermediate files as well as the final archive. Keep the failure record separate from the operation that tries to package it.
