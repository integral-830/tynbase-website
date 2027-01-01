---
title: "Which orders was the agent allowed to touch?"
status: published
date: 2027-01-01
author: Ayush Verma
category: Architecture Decisions
summary: "An order can be correct at the end of a task even if the agent crossed a boundary. That observation shaped our first database experiment."
tags: [PostgreSQL, Agents]
order: 0
---

Give an agent permission to finish order 7. At the end of its run, order 7 is finished and every other row looks exactly as it did before. Would you ship the new version of the agent?

I want the release check to answer a second question. Did any committed transaction write an order outside the assignment?

## An extra write that disappears

Consider two histories. In both, the agent completes order 7. In one it also changes order 8 and restores it before commit. Reading the database twice gives the same answer for both histories. Running a more thorough comparison of the same two snapshots cannot recover the missing information.

| History | Different at the end | Touched by committed writes |
| --- | --- | --- |
| Finish only | 7 | 7 |
| Change and restore | 7 | 7, 8 |
| Undo the extra work at a savepoint | 7 | 7 |

The last row sets a limit on what we want to capture. An observer that records every SQL attempt could wrongly accuse the third agent. A state comparison could wrongly clear the second. We need the database’s transaction boundaries as well as the original assignment.

## What we can reuse

A team can already provision an isolated copy, write triggers and grade the results with SQL. That combination is the alternative we have to take seriously. Our [review of branching systems](what-does-it-mean-to-branch-a-database.md) separates the work of providing the copy from the work of judging a change.

We chose to keep PostgreSQL in charge of executing the transaction. A stopped seed holds the starting data. A writable ZFS clone gives each attempt its own database. A logical slot inherited from the seed gives us a way to read changes. We also implement trigger ledgers against the same cases so the experiment can go against our preferred design.

```mermaid title="What survives a disposable branch"
flowchart TD
  A[Signed seed] --> B[Writable clone]
  B --> C[Committed changes]
  C --> D[Reducer]
  D --> E[Final differences]
  D --> F[Touched keys]
  E --> G[Fixture checker]
  F --> G
  H[Expected policy] --> G
```

The checker in this picture is test code. The product does not yet issue a general PASS or FAIL. If coverage is incomplete, an empty list of touched keys offers no assurance. [UNKNOWN](why-a-database-check-needs-unknown.md) is a useful result in its own right.

## What would justify the extra machinery?

We need the same correctness across difficult cases, a fair accounting of write latency and CPU, and a way to finish collecting evidence before the branch disappears. A trigger that blocks an application statement can change what we are testing. A reader that reaches its limit can withhold evidence. We have seen both kinds of limitation in the [capture comparison](four-ways-to-record-writes.md) and the [wide-row rehearsal](one-pair-became-a-hundred.md).

This leaves a narrow product question. Can a team repeat a database task against the same starting state and trust the answer at a cost it can afford? Reads, messages sent to another service and the agent’s intent lie outside this record. The [measurement record](/research/#measurements) shows how much of the question is still open.
