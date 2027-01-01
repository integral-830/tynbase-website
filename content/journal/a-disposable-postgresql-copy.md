---
title: "A disposable PostgreSQL copy for every change"
status: published
updated: 2027-01-01
date: 2026-12-30
author: Ayush Verma
category: Architecture Decisions
summary: "Follow a PostgreSQL seed from a fixed ZFS snapshot to two writable copies, and see what each trial can change."
tags: [PostgreSQL, ZFS]
order: 3
---

A migration works on a clean database. You try a second version and it fails because a column already exists. Did the second migration introduce the problem, or did the earlier run leave the column behind?

If the two runs shared a database, the question can take longer to settle than the SQL takes to read. One way to avoid it is to give each version a fresh copy of the same starting state. Both migrations can commit. Both can change the schema. Neither has to know how to undo the other.

TynBase calls the prepared starting database a **seed**. Each trial gets a writable branch of its own. The distinction between the seed and the branch is easiest to see before getting into the storage behind them.

## Start with a table you can throw away

In a fresh PostgreSQL session, make a small table with a generated sequence of positions. Create two temporary tables from that query result. Add a column to one and remove some entries from the other.

```sql title="Independent starting points in one session"
CREATE TEMP TABLE baseline AS
  SELECT generate_series(1, 10) AS position_id;
CREATE TEMP TABLE trial_a AS TABLE baseline;
CREATE TEMP TABLE trial_b AS TABLE baseline;

ALTER TABLE trial_a ADD COLUMN checked boolean DEFAULT false;
DELETE FROM trial_b WHERE position_id % 2 = 0;

SELECT (SELECT count(*) FROM baseline) AS original,
       (SELECT count(*) FROM trial_a) AS a,
       (SELECT count(*) FROM trial_b) AS b;
SELECT count(checked) FROM trial_a;
```

The original and the altered table should have equal counts. The table that received the delete should have half as many entries. The new column belongs to the altered table. To repeat the exercise from scratch, close the session and start another.

This is the behavior we want at the scale of a database. The mechanism in the example has substantial limits. `CREATE TABLE AS` runs a query and stores its result. It does not reproduce the surrounding database, its roles or the rest of the schema. All three tables also live under one connection. That makes a useful illustration and a poor substitute for independent database servers.

## Move the copy below PostgreSQL

ZFS manages storage in units called datasets. For this discussion, think of a dataset as a file system that can hold the files of a PostgreSQL installation. ZFS offers two related operations on that file system.

A **snapshot** preserves a point-in-time view that you cannot modify. You can refer back to that point even as the live file system changes. A **clone** is a writable file system created from a snapshot. It starts with the contents visible at that point.

```mermaid title="One starting point for two trials"
flowchart TD
  P[Prepared PostgreSQL files] --> S[Fixed seed snapshot]
  S --> A[Writable clone A]
  S --> B[Writable clone B]
  A --> X[Run migration A]
  B --> Y[Run migration B]
```

How can two writable file systems refer to the same starting files? ZFS can share the underlying blocks that hold unchanged data. When a writer changes data, the file system can keep the previous blocks reachable through the snapshot and use separate storage for the new contents. This arrangement is called copy-on-write.

Consider a block that neither migration touches. Both branches can continue to refer to its original contents. If one branch changes it, the other still sees its own view. A database page and a file system block belong to different layers, so translating a count of SQL updates into an exact amount of new storage would require measurements.

## How a seed becomes a trial

The public seed guide describes a deliberate sequence. TynBase creates a dataset, initializes PostgreSQL and runs the load command. It prepares database roles and the PostgreSQL objects that capture will use. It then stops PostgreSQL before taking the seed snapshot.

That order gives the snapshot a clear meaning. The load has finished. The database has stopped. The capture setup is already part of the files that future branches inherit. Taking an arbitrary snapshot halfway through preparing the database would answer a different question about the starting state.

The build also writes a manifest, a description of the seed. It records digests of inputs such as the database catalog, the configuration and the PostgreSQL program. A digest is a compact value computed from some bytes. Comparing it with an expected value helps identify differences in the inputs. The seed guide treats a build without a completed manifest as incomplete.

The branch implementation creates a writable clone from the seed snapshot. It checks that the mounted file system has the expected origin and belongs to the trial. Cleanup also needs a precise identity. When two branches start with the same contents, looking at the files inside them is a poor way to tell which branch has finished.

## What disposable means for storage

A branch can be temporary and still consume space. Blocks retained by a snapshot remain relevant while that view exists. A clone also depends on its origin. In the ordinary OpenZFS relationship the origin snapshot cannot be destroyed while dependent clones remain. Cleanup therefore has to consider the family of copies.

There is a second limit. A successful clone tells you where a trial began. It says nothing about whether the migration met its goal. Comparing the resulting schema can answer the column question from the opening example. Checking every committed write requires an additional record of what happened inside the trial.

## What to check next

Try two changes that produce identical row counts but different schemas. Decide which catalog query would distinguish them. Then try a change that restores its starting data before it commits. The storage arrangement gives each experiment a clean beginning. The question you ask afterwards determines which observations you need to keep.

TynBase's public results describe branch creation and cleanup checks with an unchanged seed. They leave concurrent trials open. A diagram with two branches shows how the copies relate to the snapshot and makes no claim about how many trials can run together.

> [!NOTE] Project status

## Update · 1 January 2027

On 1 January we recorded 200 fresh starts, timing all the way to a verified control write. The [sample distribution](/research/#measurements) includes connection setup. It cannot tell you how many branches the host could run at once.

## Sources

- [How TynBase prepares a seed](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/seed.md)
- [Creating and removing trial clones](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-cell/src/zfs.rs)
- [OpenZFS snapshots and clones](https://openzfs.github.io/openzfs-docs/man/v2.4/7/zfsconcepts.7.html)
- [Saving a query result as a table](https://www.postgresql.org/docs/18/sql-createtableas.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [Temporary tables](https://www.postgresql.org/docs/18/sql-createtable.html)
- [Generating a series in SQL](https://www.postgresql.org/docs/18/functions-srf.html)
