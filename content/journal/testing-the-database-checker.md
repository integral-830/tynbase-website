---
title: "How to test a database checker"
status: published
date: 2027-01-01
author: Ayush Verma
category: Development Journal
summary: "Make a plausible checker miss a restored write, then build an independent observation that exposes the mistake."
tags: [PostgreSQL, Testing]
order: 8
---

A test compares a checker's output with a file of expected results. Both say the patch changed one identifier. The test passes. Later you learn that the expected file came from the same checker.

You have learned something useful about repeatability. You have learned very little about correctness. If the program consistently drops a particular kind of write, the file will faithfully preserve that mistake.

One way out is to work backwards. Choose a small history whose answer you can explain without using the program. Record the expected result. Then find another way to observe the history. Software testing calls that source of expected answers an **oracle**. It can be as simple as a set you work out on paper.

## Give a plausible bug a witness

Consider a checker that treats the identifiers in a final diff as the complete set of writes. It works on a wide range of ordinary updates. To expose its mistake you need an identifier that appears in the write history and disappears from the diff.

Write down your prediction before running this example. One update will survive as a changed value. Another identifier will return to its starting value. A row trigger will observe the updates independently of the final comparison.

```sql title="Compare a proposed answer with an audit"
CREATE TEMP TABLE sample AS
  SELECT n AS id, 0 AS value FROM generate_series(1, 2) s(n);
CREATE TEMP TABLE original AS TABLE sample;
CREATE TEMP TABLE observed (id integer);

CREATE FUNCTION pg_temp.observe_update() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO pg_temp.observed SELECT NEW.id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER observe AFTER UPDATE ON sample
FOR EACH ROW EXECUTE FUNCTION pg_temp.observe_update();

BEGIN;
UPDATE sample SET value = 1;
UPDATE sample SET value = 0 WHERE id = 2;
COMMIT;

WITH proposed AS (
  SELECT id FROM sample JOIN original USING (id)
  WHERE sample.value IS DISTINCT FROM original.value
)
SELECT count(*) AS missed FROM (
  SELECT id FROM observed
  EXCEPT
  SELECT id FROM proposed
) AS difference;
```

PostgreSQL's `EXCEPT` returns distinct entries in the left query that are absent from the right query. The count should reveal a missed identifier. The proposed answer used the endpoints. The trigger observed each update as it happened. This is a disagreement you can explain by reading the script.

Now reverse the inputs to `EXCEPT`. That asks whether the proposed set contains an identifier the audit never saw. Both directions matter. A checker that reports every identifier in the database will never miss a touched one. It can still accuse a patch of writing a great deal of unrelated data.

## Change the history without changing the ending

Insert a savepoint after updating the intended identifier and before touching the other one. Roll back to that savepoint instead of restoring the second value with another update. To make this variation, split the broad update into two statements with separate predicates.

The audit entries after the savepoint should disappear with the updates that produced them. The proposed set and the audit can now agree. Keeping this case alongside the previous one protects against a different bug, counting every attempted statement even when the transaction discarded its work.

The public TynBase cases K02 and K06 encode this distinction. The testing guide specifies an expected record in advance. It separates what the script should write from what the available evidence permits the checker to report. That matters when the test deliberately creates a situation where a complete answer is impossible.

```mermaid title="Keep the observations independent"
flowchart TD
  H[Chosen SQL history] --> E[Expected facts written in advance]
  H --> A[Independent audit and final comparison]
  H --> C[Checker under test]
  E --> D[Investigate disagreements]
  A --> D
  C --> D
```

## Check the test itself

A fault injection test introduces a controlled mistake and asks whether the observer detects it. For the miniature example, substitute a query that always returns the empty set for `proposed`. Predict how the missed count changes. Then substitute a query over all identifiers and add an untouched entry to the seed. The reverse comparison should expose the extra identifier.

This sort of exercise tests the assertion as much as the implementation. If the test stays green after you deliberately change the answer, inspect the comparison. It may be looking at the wrong field, comparing counts instead of sets or reading a stale expected file.

The public results describe checks with deliberately wrong rows and a separate comparison of random histories against a full-table model. A model can maintain complete state after each operation even when the implementation under test keeps a compact representation. The difference in representation gives the comparison a chance to catch distinct mistakes.

There is a useful way to review the test on paper. Make a grid with one column for each mistake you care about and one line for each input history. Mark a cell when the history should expose the mistake. A restored update and a rollback might look redundant if you sort examples by their final state. In this grid they serve different purposes.

An empty column means that your examples give the implementation room to make that mistake undetected. An entirely empty line deserves a question too. Which property did you intend that input to check, and where is the assertion for it?

## Where independence ends

The temporary audit shares a database with the script. It covers updates on a particular table and assumes a fixed identifier. It does not observe inserts, deletes or key moves. Both observations also rely on PostgreSQL. Agreement cannot certify every behavior of the database underneath them.

An audit can affect the workload too. The TynBase test guide describes a counter that the audit updates transactionally. Writers can wait on that shared counter. The guide keeps the audit out of timed tests. An instrument that helps establish correctness can change the behavior you wanted to measure.

## A next case worth writing

Start with a transaction that changes a primary key. Before writing any SQL, decide whether your write rule covers the old identifier, the new identifier or both. Write an expected set and choose an observation that can see both sides. If the team cannot agree on an expectation, the test has already found a gap in the specification.

> [!NOTE] Project status

## Where this leaves the experiment

A checker can reject a correct implementation, too. We [counted an application trigger as a capture trigger](the-extra-trigger.md). Replaying the same fixture against another method helped locate the mistake in the expectation they shared.

## Sources

- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [Expected outcome for K02](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k02.json)
- [Expected outcome for K06](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k06.json)
- [PostgreSQL trigger behavior](https://www.postgresql.org/docs/18/trigger-definition.html)
- [PostgreSQL trigger functions](https://www.postgresql.org/docs/18/plpgsql-trigger.html)
- [Combining query results with EXCEPT](https://www.postgresql.org/docs/18/queries-union.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [Rolling back to a savepoint](https://www.postgresql.org/docs/18/sql-rollback-to.html)
- [Comparing values that may be null](https://www.postgresql.org/docs/18/functions-comparison.html)
