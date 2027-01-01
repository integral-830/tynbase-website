---
title: "Can your database benchmark tell two builds apart?"
status: published
date: 2027-01-01
author: Ayush Verma
category: Benchmarks
summary: "Use paired runs, an A/A comparison and a decision rule written in advance to find out what a database benchmark can tell you."
tags: [PostgreSQL, Measurement]
order: 11
---

You change one line in a database client and run a benchmark. The second run takes less time. Before attributing the difference to the patch, imagine running exactly the same program twice. How large a difference would you see then?

That question is worth asking before the comparison that matters. A measurement includes the behavior of the program, the work it received and the circumstances of its run. If the comparison cannot distinguish two copies of the same build from a meaningful change, interpreting a small difference between builds becomes a guessing exercise.

Here is a way to plan the experiment. It starts with matching units of work and ends with an explicit place for an inconclusive answer. There are no benchmark results in this example.

## Design the pairing before timing anything

Suppose each trial processes a batch of requests generated from a seed. A seed is an input that lets you reproduce a particular workload. Give both builds the same batch for a pair, then choose another batch for the next pair. A pair now has a reason to exist. It links observations made on corresponding work.

Use PostgreSQL to sketch a schedule. The small sequence below is for inspecting the query. Its length carries no recommendation about sample size.

```sql title="Generate a schedule without timing a workload"
WITH pairs AS (
  SELECT n AS pair_no,
         CASE WHEN n % 2 = 1 THEN 'AB' ELSE 'BA' END AS run_order
  FROM generate_series(1, 6) s(n)
), schedule AS (
  SELECT pair_no, position_in_pair,
         substr(run_order, position_in_pair, 1) AS side
  FROM pairs
  CROSS JOIN generate_series(1, 2) p(position_in_pair)
)
SELECT pair_no, position_in_pair, side
FROM schedule
ORDER BY pair_no, position_in_pair;
```

Read down the schedule. Each pair contains both labels. Each label takes a turn running earlier. In an A/A experiment both labels refer to the same build. In an A/B experiment one refers to the reference and the other to the candidate.

Why vary the order? Suppose an earlier run reads data that the later run can find in memory. Keeping the candidate in the later position throughout the experiment makes the advantage of that position difficult to separate from the code change. Alternating positions spreads that particular opportunity across the two labels.

Alternation has limits. A periodic background task can line up with a fixed schedule. Depending on the workload, a randomized order balanced across pairs may be more appropriate. Record the order you actually used so someone can examine whether it affected the comparison.

## Decide what a measurement means

A client can measure the time until a commit returns. A reviewer can measure the time until a complete record is available. A machine can report CPU time for the work. All three describe the same experiment from different perspectives. They can move in different directions.

Choose the measurement that answers your question. Define where it starts, where it ends and what happens to a request that never finishes. A timeout is information about the experiment. Removing every request that took too long can make a troubled run look deceptively ordinary.

Define the comparison within a pair too. For elapsed time, subtracting the reference from the candidate gives a difference in the original units. Dividing one positive time by the other gives a ratio. A fixed delay has a different relative effect on a short operation and a long one. Choose the interpretation before inspecting the observations.

The NIST guidance on paired observations describes analyzing differences within natural pairs. That pairing is a property of the experiment. Sorting two unrelated lists of measurements and matching entries by rank would create associations that the workload never supplied.

## Give A/A a decision rule

Write down the smallest discrepancy that matters for the question. Then specify how you will express uncertainty about the measured difference. An interval gives a range of estimates under a stated statistical procedure and its assumptions. The procedure, the number of planned looks at the data and the conditions for stopping belong in the plan.

```mermaid title="Check the measurement before interpreting a patch"
flowchart TD
  D[Define workload and decision limits] --> A[Compare identical builds]
  A --> Q{Precise enough for the question?}
  Q -->|No| I[Investigate the measurement]
  Q -->|Yes| B[Compare reference and candidate]
  B --> R[Report estimate and uncertainty]
```

An interval that contains zero can still include differences large enough to matter. Saying that you could not distinguish the builds tells a reader very little if the interval is wide. For an A/A check, look for both compatibility with zero and precision within the limits you chose. The public TynBase comparison guide spells out a rule of this kind.

A narrow interval away from zero in an identical-build comparison deserves investigation as well. Look at the two positions, the inputs, the way measurements are collected and the state carried between trials. A stable discrepancy between identical builds can be a clue about the experiment itself.

## What pairing cannot repair

If one build skips work, matching the inputs will not make the outputs equivalent. Check that both sides reached the required result. If an entire pair is interrupted, keep the failure visible. Decide in advance how an interruption affects the conclusion.

Repeated measurements also need not be independent. Several pairs can share a changing machine state. A long series of requests inside a single trial does not automatically give an equally long series of independent comparisons. The unit you resample or analyze should reflect how you ran the experiment.

A comparison should also say what would change your mind. If the interval crosses a decision boundary, record that fact. Resist the temptation to move the boundary until the result has a convenient label. A new question deserves a separately planned experiment.

## A useful rehearsal

Before collecting timings, deliberately omit one side from the schedule query and write a check that identifies the incomplete pair. Then decide what the report should say if that happened during measurement. A benchmark is easier to trust when its behavior on missing information is as explicit as its behavior on a successful run.

> [!NOTE] Project status

## Where this leaves the experiment

The six pairs above illustrate ordering. Our [delay experiment](when-a-delay-goes-missing.md) used ten pairs per run. A change can look convincing and still miss the detection rule.

## Sources

- [NIST on paired observations](https://www.itl.nist.gov/div898/handbook/prc/section3/prc311.htm)
- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [Generating a series in SQL](https://www.postgresql.org/docs/18/functions-srf.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [NIST on randomized block designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm)
- [NIST on confidence intervals](https://www.itl.nist.gov/div898/handbook/prc/section1/prc14.htm)
