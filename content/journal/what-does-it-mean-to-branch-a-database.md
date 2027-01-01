---
title: "What does it mean to branch a database?"
status: published
date: 2027-01-01
author: Ayush Verma
category: Research Notes
summary: "Neon, DBLab and TynBase all talk about branches. Compare where a branch starts, what a developer can do with it and what survives it."
tags: [PostgreSQL, Branching]
order: 9
---

You want to try a schema migration before merging a patch. A colleague wants a preview database for each change to an application. Someone reviewing automated edits wants to know which rows a script wrote before its test database disappeared.

All three requests can start with the same sentence. Give me a database branch.

The useful follow-up question is what you expect to do after you get one. A preview needs an independent place to run the application. A migration rehearsal needs a representative starting point. A review of committed writes needs observations that a copy of the final database might never contain.

## What does a branch inherit?

Use PostgreSQL to model a starting point and two descendants. This exercise uses temporary tables to make the question visible in a single session. It does not implement any of the storage systems discussed below.

```sql title="A copy has a point in time"
CREATE TEMP TABLE parent_data AS
  SELECT n AS id, false AS marked
  FROM generate_series(1, 4) s(n);

CREATE TEMP TABLE earlier AS TABLE parent_data;
UPDATE parent_data SET marked = true WHERE id = 1;
CREATE TEMP TABLE later_copy AS TABLE parent_data;

UPDATE earlier SET marked = true WHERE id = 2;

SELECT count(*) FROM (
  SELECT id FROM earlier WHERE marked
  EXCEPT
  SELECT id FROM later_copy WHERE marked
) AS earlier_specific;
SELECT count(*) FROM (
  SELECT id FROM later_copy WHERE marked
  EXCEPT
  SELECT id FROM parent_data WHERE marked
) AS later_specific;
```

The earlier copy starts before the parent update. Its own update marks another identifier. The later copy starts after the parent update and inherits that change. Compare the counts of marked entries across all three tables and you could miss the distinction entirely. The set comparisons make it visible.

Now ask which update the author of the later copy performed. There was no update on that copy. A comparison against the original unmarked state would attribute inherited work to the wrong place. The baseline for a branch needs to describe the moment it started.

```mermaid title="Inheritance depends on the branch point"
flowchart TD
  S[Initial state] --> E[Earlier copy]
  S --> P[Parent update]
  E --> W[Independent edit]
  P --> L[Later copy]
```

## Neon and the developer workflow

Neon's branching documentation describes an isolated copy-on-write branch created from a current or past state. Copy-on-write means the branch can share existing data and keep its own changes as it diverges. The parent and the branch can continue independently.

This fits a development workflow in which an application needs its own database environment. A developer can use a branch to test a query, try a schema change or reproduce behavior against a selected starting point. The ability to choose a state from the available history is particularly relevant when the state you need predates the current contents.

If the goal is an isolated preview integrated with a Neon project, Neon's documented workflow directly addresses it. The practical questions are which state to select, what data the preview should contain and how long the branch should exist. An additional grading rule for every committed row may be unnecessary for that job.

## DBLab and a prepared database copy

PostgresAI's DBLab Engine documentation describes thin clones for tasks including SQL optimization and migration testing. A thin clone shares storage with a prepared source. DBLab documents ZFS and LVM as storage options for its stable engine. Consider the ZFS case here.

OpenZFS distinguishes the snapshot, an immutable view, from the clone, a writable file system or volume created from a snapshot. Creating independent writable data directories is one part of turning that storage primitive into a useful PostgreSQL environment. Preparing the source database and managing the clone lifecycle are part of the surrounding tool's job.

For a team rehearsing migrations against a prepared PostgreSQL copy on infrastructure it manages, DBLab is a practical place to start. Its documentation speaks directly to creating and using such environments. Someone planning that workflow should check the engine version and storage backend together because the available options depend on the version.

## Where TynBase puts the question

TynBase also prepares a seed and creates a writable ZFS clone for a trial. Its public test cases give the trial a further purpose. They ask whether the resulting changes meet a specified goal and which identifiers committed transactions touched.

Return to the earlier copy in the SQL example. Imagine restoring the marked identifier before the trial ends. The database copy has served its job perfectly well. You could inspect it and find that it matches its starting state. A rule about the scope of writes still needs another observation. The public TynBase work on log capture and reduction addresses that observation.

This is an early development project. Someone who needs a working preview environment today should evaluate a tool that already documents and supports that workflow. The TynBase test cases are more useful to someone investigating how to describe an automated database edit.

A migration rehearsal and a write review can also belong to the same project. A developer might want to inspect a query plan interactively and later ask a reviewer to check the committed scope. Specify both jobs explicitly when choosing the environment.

## What the comparison leaves open

A description of branching semantics cannot establish relative performance. It also cannot establish that another system lacks a feature just because its introductory guide emphasizes a different problem. The examples here compare documented workflows. They do not constitute a head-to-head test.

A branch also raises a data access question independent of the storage technology. Which data should the environment contain? An isolated place to write can still expose the starting contents to readers. For this exercise, generated inputs are sufficient to study inheritance without bringing any real records into the experiment.

## What to ask next

Write down the starting point, the operations the branch must support and what a reviewer needs after deletion. If the answer ends with a working preview, concentrate on the branch workflow. If it ends with a claim about past writes, design the observation and its lifetime alongside the copy.

> [!NOTE] Project status

## Where this leaves the experiment

The [branch measurements](/research/#measurements) compare neither Neon nor DBLab. A different starting image, endpoint or storage system would change the question. The external descriptions below concern documented workflows only.

## Sources

- [Neon branching workflows](https://neon.com/docs/introduction/branching)
- [DBLab Engine and thin clones](https://postgres.ai/docs/database-lab)
- [OpenZFS snapshots and clones](https://openzfs.github.io/openzfs-docs/man/v2.4/7/zfsconcepts.7.html)
- [How TynBase prepares a seed](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/seed.md)
- [Creating and removing trial clones](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-cell/src/zfs.rs)
- [Saving a query result as a table](https://www.postgresql.org/docs/18/sql-createtableas.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [Combining query results with EXCEPT](https://www.postgresql.org/docs/18/queries-union.html)
