---
title: "Four ways to record what a transaction wrote"
status: published
updated: 2027-01-01
date: 2027-01-01
author: Ayush Verma
category: Research Notes
summary: "Compare log capture and three trigger ledgers by asking what survives a repeated update, what needs a lookup and what can affect the statement."
tags: [PostgreSQL, Triggers]
order: 7
---

Suppose a batch job updates the same counter repeatedly. A reviewer wants to know which counters the job touched and which ones ended at a new value. How much information should you record while the job runs?

You could keep every change. You could remember each identifier and look up its values later. You could fold the changes together as they happen. PostgreSQL also has a write-ahead log that a consumer can decode. Each approach leaves a different amount of work for whoever answers the reviewer's question.

The most interesting difference appears when the recording mechanism affects the job. Before comparing measurements, we need to know whether the job still means the same thing under each recorder.

## Count the events and the identifiers

Try a deliberately simple ledger, a table that records writes. The trigger below copies an identifier and a pair of values whenever PostgreSQL updates a row. The example uses temporary objects in a fresh session.

```sql title="An illustrative append ledger"
CREATE TEMP TABLE counters AS
  SELECT n AS id, 0 AS value FROM generate_series(1, 3) s(n);
CREATE TEMP TABLE history (
  id integer, previous integer, current_value integer
);
CREATE FUNCTION pg_temp.log_counter() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO pg_temp.history
    SELECT NEW.id, OLD.value, NEW.value;
  RETURN NEW;
END;
$$;
CREATE TRIGGER log_change AFTER UPDATE ON counters
FOR EACH ROW EXECUTE FUNCTION pg_temp.log_counter();

BEGIN;
UPDATE counters SET value = value + 1;
UPDATE counters SET value = value - 1 WHERE id = 1;
COMMIT;

SELECT count(*) AS events, count(DISTINCT id) AS touched
FROM history;
SELECT count(*) AS changed FROM counters WHERE value <> 0;
```

The event count should exceed the distinct count because one identifier occurs twice. The distinct count should exceed the changed count because the second update restores an earlier value. All three questions are easy to ask here. The starting value happens to be zero everywhere, and we still have the final table.

Remove those conveniences. Imagine the starting values vary and the trial database will disappear. What must the recorder retain so that someone can reproduce the comparison?

## Four places to do the work

**Log capture.** PostgreSQL can turn its write-ahead log into logical change messages. TynBase currently uses this route. A consumer reads a bounded sequence of messages and reduces them to facts about the affected keys. It needs enough context to interpret each message and handle information that the server omitted.

**A key ledger.** A trigger records identifiers. The reader can use those identifiers to look up rows in the starting and ending databases. That separates the question of membership from the question of values. It also creates a dependency. If the starting copy disappears before the reader has fetched the old values, the list of identifiers cannot reconstruct them.

**An append ledger.** A trigger stores old and new row images with ordering information. The public append design reads them in sequence and needs no seed lookup. The miniature SQL example above leaves out that ordering information. A table has no guaranteed reading order without an explicit ordering rule. The example can count events, but it cannot reliably tell you which of two events came earlier.

**A summary ledger.** The recorder maintains the starting and latest images for each identifier as changes arrive. Repeated updates revisit an existing summary. The public design records whether the row existed at each end, which lets the reader distinguish an absent row from a present row containing nulls.

```mermaid title="What the reader receives"
flowchart TD
  W[Database writes] --> L[Logical messages]
  W --> K[Recorded identifiers]
  W --> A[Ordered images]
  W --> S[Endpoint summaries]
  K --> R[Look up endpoint values]
  L --> F[Reduce changes]
  A --> F
  R --> V[Compare facts]
  F --> V
  S --> V
```

## When agreement on a verdict hides disagreement

The public results describe a case in which a delete affects another row through two foreign keys. Each relationship calls for setting a reference to null. The summary method encounters a repeated change to the same row within a statement and the statement rolls back. The other methods record the change.

The rule used in that test rejects both outcomes, for different reasons. In one case the requested change did not happen. In the others the recorded change fell outside the permitted scope. A table of verdicts alone could make these methods look interchangeable.

A useful comparison therefore starts earlier. Did the application statement complete? Did the transaction commit? Did the resulting tables agree? Did the recorders describe the same touched identifiers and endpoints? Ask those questions before counting how often the rule returned the same answer.

## Keep the comparison fair

Use equivalent starting databases and the same workload. Give each recorder the configuration it needs and document what changes between runs. The public ledger notes distinguish a seed configured for triggers from a seed configured for logical capture. That difference matters when defining a baseline with recording switched off.

Also decide when the work ends. A measurement that stops at commit can leave out the key ledger's lookups or a log consumer's remaining decoding work. A measurement that ends when the facts are available includes that work but answers a different question about the caller's wait. Both boundaries can be informative if you name them.

One more control is worth including. Give each recorder a transaction that updates a counter without changing its value. Check that the operation succeeds and ask for the touched set before you ask for the final diff. The diff should be empty even though the update affected a row. It is a compact way to find a reader that silently filters out matching endpoints. Then change the predicate so the statement affects no rows. The two histories should now disagree on membership.

## What to try next

Repeat the SQL example with a rollback instead of a commit. Check both the counters and the history. Then try a transaction that touches every counter once and another that repeatedly touches a single counter. Predict which quantities change for each representation before measuring anything.

The published comparison establishes behavior on specific cases. Choosing a recorder for a workload still requires checking its semantics and completing the measurements. No winning method follows from the event counts in this example.

> [!NOTE] Project status

## Update · 1 January 2027

Case N21 exposed two routes to the same test verdict. The log, key and append methods recorded a forbidden write. The summary ledger encountered SQLSTATE 21000 and the statement rolled back. The fixture scored all four FAIL. Only the first three supplied the write history. The summary design is experimental and nested triggers can upset its first and last images.

## Sources

- [Typed key ledger design](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/bench/rivals/r2_trigger_ledger/README.md)
- [Append ledger design](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/bench/rivals/r2_append_ledger/README.md)
- [Summary ledger design](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/bench/rivals/r2_summary_ledger/README.md)
- [PostgreSQL trigger behavior](https://www.postgresql.org/docs/18/trigger-definition.html)
- [Logical decoding and slots](https://www.postgresql.org/docs/18/logicaldecoding-explanation.html)
- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [PostgreSQL trigger functions](https://www.postgresql.org/docs/18/plpgsql-trigger.html)
- [PostgreSQL query ordering](https://www.postgresql.org/docs/18/queries-order.html)
