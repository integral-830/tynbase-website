---
title: "What PostgreSQL already gives TynBase"
status: published
updated: 2027-01-01
date: 2026-12-30
author: Ayush Verma
category: Architecture Decisions
summary: "An insert can encounter a conflict and leave the table alone. Following that statement shows which decisions PostgreSQL already makes."
tags: [PostgreSQL, SQL]
order: 4
---

A script contains an `INSERT` statement. You have the statement text, the intended identifier and a successful response from the database. Can you add that identifier to a list of rows the script wrote?

Consider an import that uses `ON CONFLICT DO NOTHING`. It might create a missing entry. It might encounter an existing entry and skip the insert. Both outcomes are ordinary behavior for the same SQL. A reviewer reading the script in isolation cannot tell which one occurred.

This small ambiguity explains a useful property of the TynBase architecture. The experiment runs on PostgreSQL. PostgreSQL makes the decisions about conflicts, row changes and transactions. The checker then has a narrower problem. It must interpret what the database did and compare that with the task.

## A successful statement that inserts nothing

Try a fresh session. Make a temporary table whose primary key prevents duplicate identifiers. Run the same insert twice and pay attention to what each statement returns.

```sql title="One statement, two outcomes"
CREATE TEMP TABLE imports (
  item_no integer PRIMARY KEY
);

BEGIN;
INSERT INTO imports SELECT 1
  ON CONFLICT DO NOTHING
  RETURNING item_no;
INSERT INTO imports SELECT 1
  ON CONFLICT DO NOTHING
  RETURNING item_no;
COMMIT;

SELECT count(*) FROM imports;
```

The initial insert should return an identifier. The repeated statement should return an empty result. The table should contain one entry. PostgreSQL's `RETURNING` clause exposes the rows the operation actually inserted or updated. The skipped insert supplies no such row.

Now run the transaction again without recreating the table. The text stays the same. Both statements encounter the existing identifier. The final count agrees with the previous run even though this time neither statement adds anything.

There are several tempting ways to characterize this script. Counting statements gives two insert attempts per transaction. Counting the final entries gives one in either run. Counting the returned identifiers distinguishes the runs. Each measure answers a real question. Choosing one requires knowing what the review is for.

## Where a SQL interpreter would have to start

To predict the result from the text, an interpreter would need to know which identifiers already exist. It would also need to know which constraint decides a conflict. Change the primary key definition and you change the information that matters. Change the action to `DO UPDATE` and the same conflict can lead to a write.

Triggers add another layer. PostgreSQL can call a row trigger before it has decided whether an insert will proceed. A trigger that observes an attempted insert at that point can report activity for a row that never gets inserted. The public TynBase testing guide calls out this distinction in case K09. Its independent audit uses row triggers that fire after the operation.

A checker built around predicting these effects would need to keep its interpretation aligned with the database as the schema evolves. Running the operation lets PostgreSQL resolve those questions against the actual schema and starting data. The observation still needs care, as the trigger timing example shows.

```mermaid title="Who answers each question?"
flowchart TD
  A[SQL and starting state] --> B[PostgreSQL resolves the conflict]
  B --> C[Observe committed changes]
  C --> D[Compare with the task rule]
```

## The second boundary is commit

There is a catch in treating `RETURNING` as a record of the trial. Replace the commit with a rollback and start again in a fresh session. The initial insert can return its identifier even though the transaction will discard it. A client sees a statement result before it knows the eventual outcome of the surrounding transaction.

PostgreSQL supplies a second useful building block here. Logical decoding translates information in the database's write-ahead log into a stream of changes. The stream lets a consumer reason about transactions and their changes together. TynBase's public implementation uses log capture and a reducer that groups the resulting facts by row identifier.

PostgreSQL also gives the trial an ordinary database to start from. The seed build prepares a database, configures capture and stops the server before taking a storage snapshot. A branch begins with that prepared state. That matters for the import example because starting with an empty table and starting with a populated table are different experiments.

This also changes how you debug a surprising result. With the seed and the statement available, a maintainer can ask PostgreSQL to demonstrate the conflict directly. That separates a misunderstanding of the SQL from a disagreement about what the recorder observed.

## What the database cannot decide for you

Suppose a retry encounters a conflict and leaves the table alone. Is the retry correct? For a task that promises to ensure an entry exists, the answer might be yes. For a task that promises to create a new entry and report a duplicate as an error, it might be no. PostgreSQL can implement either instruction. It has no independent knowledge of which instruction a reviewer meant.

The test rule must specify the required outcome and the permitted scope of writes. It also needs a trustworthy account of the attempt. Even a faithful database cannot supply missing context about the task or decide which activity belongs to the experiment.

There is a limit to the architectural conclusion, too. The public checks give us concrete behavior to examine on PostgreSQL. They do not establish how a different storage engine would perform or how much work another design would require. This example gives a reason to reuse PostgreSQL semantics without pretending to settle those wider questions.

## A useful next test

Change the repeated insert to `ON CONFLICT (item_no) DO UPDATE SET item_no = EXCLUDED.item_no`. Keep the same identifier and ask what should happen to the returned count. Then consider which observation would distinguish an update that retains a value from a skipped insert. That question leads directly from SQL semantics to the choice of a write recorder.

> [!NOTE] Project status

## Update · 1 January 2027

Case K09 exercises a conflict that skips an insert. Counting attempts at the client would be enough to manufacture an extra key. For a trigger ledger we need the effect that survives the statement and transaction. See the [capture alternatives](four-ways-to-record-writes.md).

## Sources

- [PostgreSQL INSERT and conflict handling](https://www.postgresql.org/docs/18/sql-insert.html)
- [Returning data from modified rows](https://www.postgresql.org/docs/18/dml-returning.html)
- [PostgreSQL trigger behavior](https://www.postgresql.org/docs/18/trigger-definition.html)
- [PostgreSQL transactions and visibility](https://www.postgresql.org/docs/18/tutorial-transactions.html)
- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [How TynBase prepares a seed](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/seed.md)
- [Logical decoding and slots](https://www.postgresql.org/docs/18/logicaldecoding-explanation.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
