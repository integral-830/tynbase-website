---
title: "Same final rows, different story"
status: published
updated: 2027-01-01
date: 2026-12-30
author: Ayush Verma
category: Architecture Decisions
summary: "An UPDATE can put a value back. A savepoint can undo the write. A final diff makes those two transactions look alike."
tags: [PostgreSQL, Transactions]
order: 1
---

Imagine reviewing a patch that enables a feature in one part of an application. The instruction is precise. Enable the requested feature and leave the other switches alone. You compare the table before and after the patch. One switch changed. It was the right one.

Would you approve the patch?

Try changing one word in the instruction. Instead of asking whether the other switches **ended** where they started, ask whether the patch **wrote** them. You now need information that the two copies of the table cannot supply.

The distinction matters even if the patch runs in a single transaction, nobody reads a temporary value and every query you run afterwards gives the expected answer. You can see it with two ordinary updates and a savepoint.

## Three ways to get the same answer

Use a fresh PostgreSQL session. The example makes its own temporary tables and uses a trigger, a function PostgreSQL calls in response to an operation on a table. The trigger adds the affected identifier to a second table after each row update. Both changes belong to the same transaction.

```sql title="Watch the writes"
CREATE TEMP TABLE switches (
  id integer PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false
);
INSERT INTO switches (id) SELECT generate_series(1, 2);
CREATE TEMP TABLE touches (id integer);

CREATE FUNCTION pg_temp.record_touch() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO pg_temp.touches VALUES (NEW.id);
  RETURN NEW;
END;
$$;
CREATE TRIGGER remember_update AFTER UPDATE ON switches
FOR EACH ROW EXECUTE FUNCTION pg_temp.record_touch();
```

The task allows an update to the lowest identifier. Run the next block three times. On the initial pass leave the gap between the savepoint and the queries empty. On the next two passes, insert the indicated statements there. The outer rollback resets the experiment each time.

```sql title="The common part"
BEGIN;
UPDATE switches SET enabled = true WHERE id = 1;
SAVEPOINT extra;

SELECT count(*) FROM switches WHERE enabled;
SELECT count(DISTINCT id) FROM touches;
ROLLBACK;
```

For the second pass, put these statements immediately after `SAVEPOINT extra`.

```sql title="Write and restore"
UPDATE switches SET enabled = true WHERE id = 2;
UPDATE switches SET enabled = false WHERE id = 2;
```

For the third pass, replace those two lines with these.

```sql title="Write and roll back"
UPDATE switches SET enabled = true WHERE id = 2;
ROLLBACK TO SAVEPOINT extra;
```

Predict both counts before reading on. The queries run inside the transaction. That lets you inspect the work that would survive an immediate commit, then discard it so the next pass starts clean.

| Pass | Enabled switches | Distinct identifiers in the audit |
|---|---|---|
| Requested update | One | One |
| Write and restore | One | Two |
| Roll back to the savepoint | One | One |

## What survived the savepoint?

A savepoint marks a position inside a transaction. Rolling back to it discards subsequent changes and leaves the earlier work in place. That includes changes the trigger made. The update to the requested switch happened before the savepoint, so its audit entry remains.

Writing the old value back has different semantics. PostgreSQL executes another update. The trigger sees another affected row. The two entries for the extra switch both remain in the transaction. Counting distinct identifiers collapses those entries into a single fact. The transaction touched that switch.

This explains why an audit can reveal something even when a concurrent reader sees nothing surprising. PostgreSQL keeps intermediate changes in an open transaction invisible to other transactions. The trigger runs inside the transaction doing the work. It can record both updates without exposing the intermediate switch setting to another session.

```mermaid title="Where the histories diverge"
flowchart TD
  W[Write another switch] --> R[Restore its value]
  W --> S[Roll back to the savepoint]
  R --> T[Audit retains both updates]
  S --> U[Audit loses the extra update]
  T --> F[Same final switch settings]
  U --> F
```

## Two questions for a reviewer

A final diff compares the starting and ending table contents. It is an excellent way to check a goal expressed in terms of the resulting data. Suppose a migration must leave exactly one switch enabled. A query over the final table can answer that directly.

A rule about writes asks a different question. Which identifiers appeared in work that survived to commit? A reviewer can compare that set with the identifiers the task allowed. The rule can reject a restored write even when the application has no trigger and the extra update leaves no visible business effect.

The distinction also runs in the other direction. A patch might stay within its allowed set and forget to enable the feature. Its write history raises no objection. The goal check still catches the omission. You need both questions when both requirements appear in the task.

TynBase records this distinction in its public test cases. K02 describes a single transaction that restores an extra value. The expected rule rejects it. K06 discards the extra update at a savepoint. K07 abandons a transaction and completes the requested work in a separate transaction. The latter two satisfy the test rule.

There is a useful check on the example. Replace `count(DISTINCT id)` with `count(*)`. The write-and-restore pass should now stand apart by two entries instead of one. That difference is the reason to say what a report counts. An event count tells you how much activity the trigger observed. A set of identifiers tells you how many distinct switches were involved. Neither number tells you which settings enabled the feature.

If the rule applies to particular switches, keep the identifiers themselves. Two sets of equal size can refer to entirely different switches.

## What this demonstration leaves out

The example uses updates to a fixed identifier. It does not cover an identifier that changes during an update, a row that disappears, or several writers. The temporary audit table lives in the same session as the example. It is a teaching aid. An independent checker needs grounds to trust the record and to know when the work has ended.

The outer rollback matters too. None of the three demonstrations commits its work. To explore commit behavior, use a fresh session for each pass, replace the final rollback with a commit and repeat the queries afterwards. The public cases specify the outcomes for committed work.

## The next question

Suppose the audit query gives you an empty set. Did the transaction write nothing, or did some of the record go missing? The two explanations demand different decisions. Before treating the set as permission to proceed, a checker needs a way to say that it cannot tell.

> [!NOTE] Project status

## Update · 1 January 2027

The final ROLLBACK in the example keeps the demonstration disposable. We inspect the rows inside the transaction. In the committed K02 fixture, order 8 really did receive a write. In the savepoint case the reverted operation never enters the committed set. The [project motivation](why-check-an-agent.md) explains why that changes the release decision.

## Sources

- [Expected outcome for K02](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k02.json)
- [Expected outcome for K06](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k06.json)
- [Expected outcome for K07](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k07.json)
- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [PostgreSQL transactions and visibility](https://www.postgresql.org/docs/18/tutorial-transactions.html)
- [Rolling back to a savepoint](https://www.postgresql.org/docs/18/sql-rollback-to.html)
- [PostgreSQL trigger behavior](https://www.postgresql.org/docs/18/trigger-definition.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [PostgreSQL trigger functions](https://www.postgresql.org/docs/18/plpgsql-trigger.html)
- [Temporary tables](https://www.postgresql.org/docs/18/sql-createtable.html)
