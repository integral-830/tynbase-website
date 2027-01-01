---
title: "The fifth run missed a delay we put there"
status: published
date: 2027-01-01
author: Ayush Verma
category: Benchmarks
summary: "A median interval excluded equality and still missed our detection threshold. Here is how to read the failed calibration alongside the earlier tuning experiments."
tags: [Failure analysis, Statistics]
order: 15
---

The lower end of the median latency ratio was 1.00523. We had asked the benchmark to identify an injected 10% delay. If the entire interval was above one, why did we stop?

## What counted as detection

BM-00.b asks whether our harness can find a known slowdown. In the 1 January experiment at [2cd3af8](https://github.com/integral-830/tynbase/blob/2cd3af8f4341df36f350d231af02675c2afcb000/crates/tyn-bench/src/stats.rs), each run used ten pairs. Each side warmed up for 60 seconds and measured for 30 seconds at 500 requests per second in the P0 workload. An AWS i7i.xlarge ran the database and a separate c7i.xlarge generated load.

We needed the lower bound of at least one watched latency ratio to exceed its threshold. The direction is delayed side B divided by reference side A. The required margins are larger than zero because we want to distinguish an actionable change from a small difference.

| Run 5 metric | Lower | Upper | Lower bound must exceed |
| --- | ---: | ---: | ---: |
| Median | 1.00523 | 1.23011 | 1.01 |
| Mean | 0.97842 | 1.37743 | 1.01 |
| p99 | 0.98016 | 2.16587 | 1.03 |

The median clears equality but misses 1.01. Neither of the other intervals clears equality. Runs 1 through 4 detected the delay. Run 5 missed it with 300,000 commits and zero skipped requests. The protocol required all ten successes, so we stopped. Runs 6 through 10 have no observations. [Download the run outcomes](/research/delay.csv).

## Correction to the December chronology

The [December results](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md) report six detections in seven full runs. Our earlier site described the seventh as inconclusive. Checking the timestamps on 1 January put the inconclusive run first. It exceeded the skipped-request allowance. The next six detected the delay. That correction changes the order, not the total. Those sides lasted 30 seconds each. The separate equal-build calibration used 300 seconds per side.

## Where the uncertainty came from

In the fifth run one pair had a median ratio near 0.925 and another near 1.321. The direction actually reversed in one pair. No skipped work is a useful check on load delivery. It does not identify the source of the slow periods. We have no verified attribution to a storage device, scheduler or database setting.

An earlier tuning experiment illustrates the danger of picking a configuration on a single metric. On 29 December at `bf58983` we ran four shortened comparisons of a build against itself. Each used four pairs of 120 seconds per side. The figures below are medians across the eight sides of each run.

| Settings in run order | Median latency, µs | Mean latency, µs | p99, ms |
| --- | ---: | ---: | ---: |
| Existing | 273 | 409 | 2.8 |
| Tuned | 220 | 824 | 1.9 |
| Tuned | 241 | 1,280 | 10.9 |
| Existing | 288 | 430 | 2.5 |

Both tuned medians look attractive. Both means got worse. Several settings moved together, so the screen cannot isolate one causal knob. We kept the existing configuration. These shortened runs could never qualify a build. They are a separate experiment from the injected-delay test.

## What remains open

We accepted the run-record machinery with this sensitivity check explicitly outstanding. The miss remains a miss. Repeating only the fifth run and appending five successes would change the experiment. A new attempt needs a declared sequence and a fresh record of every outcome.

The [paired benchmark guide](designing-a-paired-database-benchmark.md) explains the design. The [measurement record](/research/#measurements) separates this failure from the absolute limits tested on other workloads.
