---
title: "How to keep the writes that disappear from a final diff"
status: published
updated: 2027-01-01
date: 2026-12-31
author: Ayush Verma
category: Development Journal
summary: "Fold a sequence of updates into a starting value, an ending value and a set of touched keys, including the keys that end unchanged."
tags: [PostgreSQL, Transactions]
order: 6
---

An update increments a counter. Another update decrements it. The transaction commits. If you reduce the two operations to a net increment, the answer is zero. If you are checking whether the transaction wrote the counter, the answer is yes.

It is easy to lose that second answer while calculating the net change. Imagine storing a map from each identifier to its outstanding change. Every time a change returns to zero, delete the entry. The map looks tidy and the final changes are right. The entry you just removed was also the record that the transaction touched the counter.

The TynBase reducer keeps enough information to answer both questions. A reducer is a piece of code that reads a sequence of inputs and accumulates a smaller result. The important design choice is what it keeps when the current value matches the starting value again.

## A small reduction in SQL

Build a sequence of synthetic updates using ordinary PostgreSQL expressions. The sequence number gives their order. All updates in this exercise have already survived commit. The example assumes a stable identifier and a non-null integer value so we can concentrate on the reduction.

```sql title="Compare the endpoints without losing the group"
WITH events AS (
  SELECT n AS step,
         CASE WHEN n < 3 THEN 1 ELSE 2 END AS id,
         CASE WHEN n = 2 THEN 1 ELSE 0 END AS before_value,
         CASE WHEN n = 2 THEN 0 ELSE 1 END AS after_value
  FROM generate_series(1, 3) AS s(n)
), bounds AS (
  SELECT id, min(step) AS lo, max(step) AS hi
  FROM events GROUP BY id
), endpoints AS (
  SELECT b.id, a.before_value, z.after_value
  FROM bounds b
  JOIN events a ON a.step = b.lo
  JOIN events z ON z.step = b.hi
)
SELECT count(*) AS touched,
       count(*) FILTER (
         WHERE before_value IS DISTINCT FROM after_value
       ) AS changed
FROM endpoints;
```

Read the query from the middle. Each group in `bounds` represents an identifier that appeared in the stream. The lowest sequence number points to the change that supplies the starting value. The highest points to the ending value. An identifier with a single update uses the same event for both.

The second count should be smaller than the total. One group contains the increment and decrement. Its endpoints agree. Leave the group intact and you can find it again by asking which endpoints agree. Remove it and the query cannot distinguish the restored counter from one the transaction never visited.

## Why the order of operations matters

A tempting shortcut is to calculate the minimum and maximum **values** in each group. Try it on the restored counter. Those values describe a range the counter visited. They do not tell you which value the counter held at either end. The example uses minimum and maximum positions precisely because a value can move in either direction.

The public implementation processes ordered messages and keeps state per key. A key identifies a row within its table. The reducer tracks the starting image and the latest image, where an image describes the row at a particular point. As another change arrives, it can update the latest image while preserving the starting one.

```mermaid title="Keep the key even when its endpoints match"
flowchart TD
  C[Committed change] --> K[Find the table and key]
  K --> I[Keep starting image and update latest image]
  I --> T[Include key in touched set]
  T --> Q{Do the endpoints differ?}
  Q -->|Yes| D[Include in final changes]
  Q -->|No| U[Record as touched and unchanged]
```

## Put the transaction boundary upstream

A savepoint complicates this example if you allow arbitrary statement attempts into the input. Suppose the decrement gets rolled back to a savepoint taken after the increment. The transaction then commits. The ending counter should include the increment. A reducer that blindly consumed both statements would report a restoration instead.

PostgreSQL's ordinary logical decoding callbacks supply surviving changes for committed transactions. The TynBase reduction contract also requires a verified input window. It checks transaction structure and commit order. The public K06 and K07 cases illustrate work discarded inside a transaction and work lost with an entire transaction.

These are different jobs. The decoder needs to supply the right changes. The reducer needs to preserve their meaning as it combines them. A beautifully implemented grouping algorithm cannot recover a change that never reached it.

## A check on the reduction

For this example, every touched key belongs to exactly one of two groups. Its endpoints agree or they differ. Add the sizes of those groups and you should get the size of the touched set. The equality gives you a useful assertion for a test, although it cannot catch a key missing from all three sets.

For a stronger check, compare membership against a separately observed history. If the total stays constant but the reducer substitutes one identifier for another, a count comparison will miss the error. An assertion about the members of each group can expose it. This is especially useful for histories in which several counters follow the same sequence of values.

## Beyond integer counters

A deleted row has no ending image. A newly inserted row has no starting image. A row containing a SQL null still exists. Representing all three situations with a nullable business column would throw away information before the comparison even begins.

A change of primary key raises a related question. The old identifier disappears and a new identifier appears. The public reducer resolves the row information it needs before splitting the move across keys. A review of the affected identifiers needs to account for both sides of that move.

Some update messages also leave out information that the reducer needs. The public interface permits a lookup in the initial data when a key has yet to be seen. After the trial has changed that key, going back to the untouched seed could substitute an obsolete image for the current one. The contract refuses an unresolved history instead of returning a partial reduction.

## What to test next

Try inserting an identifier and deleting it in the same transaction. Both endpoints are absent. The touched set should still include the identifier. Then repeat the experiment with the insert and delete inside an abandoned transaction. This time the committed input should omit them. Those two tests put pressure on different parts of the pipeline even though the final table looks identical.

> [!NOTE] Project status

## Update · 1 January 2027

Our [component samples](/research/#measurements) separate repeated writes to the same key from a million distinct keys. The distinction matters because the reducer holds state per key. The component test bypasses the log reader and cannot establish memory use along the entire capture path.

## Sources

- [Decoded messages and reduction contract](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-core/src/lib.rs)
- [How the reducer tracks each touched key](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-core/src/reduce.rs)
- [Expected outcome for K06](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k06.json)
- [Expected outcome for K07](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k07.json)
- [Rolling back to a savepoint](https://www.postgresql.org/docs/18/sql-rollback-to.html)
- [Comparing values that may be null](https://www.postgresql.org/docs/18/functions-comparison.html)
- [Transaction callbacks and rollbacks](https://www.postgresql.org/docs/18/logicaldecoding-output-plugin.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [PostgreSQL aggregate functions](https://www.postgresql.org/docs/18/functions-aggregate.html)
