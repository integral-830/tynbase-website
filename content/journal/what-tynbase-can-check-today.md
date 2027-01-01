---
title: "What TynBase can check today and how to help"
status: published
date: 2027-01-01
author: Ayush Verma
category: Development Journal
summary: "Read a public case, predict the facts and trace the gap between a working capture path and a tool that can judge a change."
tags: [PostgreSQL, Contributing]
order: 12
---

A patch should create a missing entry and leave its optional description blank. After the patch runs, a query for the description gives you null. Has the patch met its goal?

That depends on how you asked. A scalar query can leave you looking at a null result when an entry exists with an unknown description. You can also lose the distinction between a missing entry and a blank field when you compare two tables with an outer join. A checker needs to preserve the difference.

This ambiguity makes a useful exercise for a TynBase contributor. Pick a small ambiguity in a database task, express it in SQL and work out which facts a reviewer needs. You can check the reasoning with PostgreSQL before running any project code.

## Make the missing entry visible

In a fresh PostgreSQL session, create an empty table and a copy of its starting state. Insert an identifier without supplying a description. Compare the two states.

```sql title="Presence and value are separate questions"
CREATE TEMP TABLE items (
  id integer PRIMARY KEY,
  description text
);
CREATE TEMP TABLE initial_items AS TABLE items;
INSERT INTO items (id) SELECT 1;

SELECT count(*) FILTER (
         WHERE a.description IS DISTINCT FROM b.description
       ) AS value_differences,
       count(*) FILTER (
         WHERE a.id IS NULL OR b.id IS NULL
       ) AS presence_differences
FROM initial_items a FULL JOIN items b USING (id);
```

A full join retains entries that have no counterpart on the other side. For a missing counterpart, PostgreSQL supplies nulls in the columns from that side. The description on the inserted entry is also null. The value comparison should therefore find no difference. The identifier comparison should find a change in presence.

The example relies on a detail worth stating in a test. The identifier on the populated side cannot be null because the original table has a primary key. A nullable business field would make an unreliable presence indicator. In this exercise the saved starting table is empty. In a larger test you would want to preserve the assumption about identifiers on both sides.

## Read a case as a specification

The public testing guide describes how to write a known case. Start with the goal. In the example it requires a transition from absence to presence with a null description. Then describe the identifiers the operation may write. Finally describe the script, the committed touches and the changes you expect to observe.

The case format makes a distinction between a missing row, a SQL null and an unknown answer about a whole field of the report. The three have different meanings. An empty list of changes can be a perfectly good observation. An unknown list means the checker cannot state what changed.

Try reading K02 with those questions in mind. The permitted scope is narrower than the set of committed touches. The final changes still match the goal. A test that compares the final changes and ignores the extra identifier would accept a history that the expected rule rejects.

## What the public implementation covers

TynBase prepares a PostgreSQL seed on ZFS and creates a disposable branch for a trial. Its log capture reads changes from PostgreSQL. The reducer turns an ordered history into facts about the affected identifiers and their endpoints. The public results document tests of these pieces on known cases and checks of the reducer against generated histories.

The case checker and the product have different responsibilities today. The tests can apply a rule to the captured facts and compare the answer with a predetermined expectation. The presence of PASS or FAIL in a fixture tells you what the rule calls for. It does not mean that running the tool gives you that decision.

```mermaid title="How to read the public checks"
flowchart TD
  H[Known history] --> T[Capture and reduction where supported]
  H --> E[Expected facts and decision]
  T --> F[Observed facts]
  F --> C[Test code applies the rule]
  C --> R[Compare with expectation]
  E --> R
```

Case K18 illustrates another boundary. It asks what happens when a reviewer grades an existing observation under a revised permission. The public results explicitly separate cases that need further work from those covered by capture and reduction. A test case can describe a useful goal well before the corresponding end-to-end feature exists.

## What remains open

The public status leaves the speed comparison unfinished. It also leaves many simultaneous trials untested. Being able to create and remove individual branches gives useful information about that lifecycle. It does not tell someone how a group of concurrent trials will behave. The project is in early development and is not ready for use.

There is a practical implication for contributors. A reproducible disagreement between two small, well-defined sets can be useful without any timing data. It is also easier to review a claim about a particular history than a broad claim about reliability across arbitrary databases.

## Three ways to help

**Review an expectation.** Choose a public case. Read the script and write down the final changes and committed identifiers before looking at its expected answer. If you disagree, explain which SQL operation makes the difference. Include a link to the PostgreSQL behavior you relied on.

**Suggest a neighboring case.** Change one feature of the example. Supply a description, delete the inserted entry again or roll back the insert. Explain which observation should change and which should remain the same. Use generated data and a self-contained script so someone else can reason through the same history.

**Review a claim against its scope.** When you see a result, ask which revision it describes, which checks actually ran and which component produced the answer. A correction that makes those boundaries clear helps the next reader decide what they can rely on.

The simplest contribution to the opening example is a prediction. If the entry starts absent and ends absent after a committed insert and delete, what should the report retain? Write your answer down before consulting the reducer. That independent expectation is the beginning of a useful test.

> [!NOTE] Project status

## Where this leaves the experiment

The [January measurement record](/research/#measurements) supersedes the December status below. We formally accepted S000 through S005 within the scopes listed there. S000 and S004 cover correctness only. The S006 comparison remains open. No release verdict follows from this milestone.

## Sources

- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [Decoded messages and reduction contract](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-core/src/lib.rs)
- [How the reducer tracks each touched key](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-core/src/reduce.rs)
- [Expected outcome for K02](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k02.json)
- [Expected outcome for K18](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k18.json)
- [Comparing values that may be null](https://www.postgresql.org/docs/18/functions-comparison.html)
- [Combining query results with EXCEPT](https://www.postgresql.org/docs/18/queries-union.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [PostgreSQL joins](https://www.postgresql.org/docs/18/queries-table-expressions.html)
- [Scalar subqueries and nulls](https://www.postgresql.org/docs/18/sql-expressions.html)
- [Primary keys and constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)
