---
title: "Why a database check needs UNKNOWN"
status: published
updated: 2027-01-01
date: 2026-12-30
author: Ayush Verma
category: Architecture Decisions
summary: "A clean final table can accompany an incomplete record of writes. How should a checker answer when it cannot reconstruct the attempt?"
tags: [PostgreSQL, Testing]
order: 2
---

A SQL query returns zero disallowed writes. The requested change is visible. The test looks green until you notice that the query read an empty table.

Maybe the change was already in place. Maybe the transaction did nothing. Maybe the query ran against a perfectly formed report from a different attempt. A count of zero fits all three explanations.

Consider the decision you would make with that result. Approving the change would claim you had checked its writes. Rejecting the change for an unauthorized write would claim you had found one. Neither claim follows from the count.

That is the job of UNKNOWN in the TynBase test rules. It gives the checker a way to say precisely where its knowledge ends.

## Give an empty set some context

Imagine a review that expects a complete list of writes. The producer supplies a count. The consumer compares it with the number of entries it can read. A separate query says whether the desired final state holds.

Try this small model in PostgreSQL. The numbers are inputs to a thought experiment. Change the expressions in the common table expression named `observation` to explore the choices.

```sql title="A rule for a small teaching example"
WITH observation AS (
  SELECT 1 AS expected_count, true AS goal_met
), received AS (
  SELECT 1 AS id WHERE false
), audit AS (
  SELECT count(*) AS seen,
         count(*) FILTER (WHERE id <> 1) AS forbidden
  FROM received
)
SELECT CASE
  WHEN expected_count IS NULL OR seen <> expected_count
    THEN 'UNKNOWN'
  WHEN goal_met IS NULL THEN 'UNKNOWN'
  WHEN forbidden > 0 OR NOT goal_met THEN 'FAIL'
  ELSE 'PASS'
END AS decision
FROM observation CROSS JOIN audit;
```

The `WHERE false` clause supplies an empty input. PostgreSQL's `count(*)` counts rows, so the filtered count and the overall count both come back zero. The expected count says there should be an entry. The decision should be UNKNOWN.

Remove `WHERE false` and read the query again. Now the counts agree, the identifier satisfies the rule and the goal holds. Change the goal to false. That gives you a failure you can explain without guessing anything about a missing write.

Try one more variation. Leave the input empty, keep the expected count positive and set the goal to false. The example still gives UNKNOWN. That ordering deserves a closer look.

## Why order matters

A checker could report a known mismatch and separately flag gaps. That can be useful in a diagnostic interface. A single verdict has a harder job. Readers may treat it as a statement about the entire attempt.

The public TynBase case format gives uncertainty precedence. It asks whether the evidence supports a decision before it tests the permitted identifiers or the final changes. A diagnosis can still carry a reason. For example, finding an additional writer tells a reviewer something concrete about attribution even when the checker cannot assign every write to the requested change.

```mermaid title="The planned rule in the public tests"
flowchart TD
  A{Can the record support a decision?}
  A -->|No| U[UNKNOWN]
  A -->|Yes| B{Are all writes allowed?}
  B -->|No| F[FAIL]
  B -->|Yes| C{Does the result meet the goal?}
  C -->|No| F
  C -->|Yes| P[PASS]
```

## Three questions about the record

**Has the work ended?** A connection that can still write leaves the end of the attempt uncertain. A prepared transaction presents a subtler example. PostgreSQL can hold a transaction after preparation until a later command commits or rolls it back. The session that prepared the transaction can leave before that decision. Case K16 covers both situations.

**Whose work is this?** A final diff can be accurate while saying nothing about who performed the writes. If an additional login contributed to the same table, assigning every change to the operation under review would take an extra assumption. K20 gives the test checker this attribution problem.

**Did the right record arrive intact?** A report can have the right size and describe another attempt. It can also describe the right attempt and arrive incomplete. K17 treats these as separate reasons for uncertainty. The distinction tells the person investigating whether to check the association or the contents.

There is another distinction in the test guide. An interrupted test can end as `unfinished`. That describes the execution of the test. UNKNOWN describes a decision the checker reaches after observing a particular reason it cannot grade the work. Counting both as ordinary task failures would hide whether the checker ever got to ask its questions.

## The limit of a count

Equal counts do not establish equal contents. Two lists can have the same length and disagree on every entry. The SQL model also assumes that the expected count is trustworthy and that the goal query examined the right database. It demonstrates how to order decisions. It cannot establish those premises.

In a review, ask what each check establishes. A count addresses quantity. A digest, a compact value computed from the contents, can help compare a received file with a trusted description. An association with an attempt addresses provenance. Each answers a different question, and none can decide whether the task itself was sensible.

This also changes how to read a dashboard. Suppose it lists completed checks and groups them by decision. A drop in failures might look encouraging until you see the same number of additional unknowns. A reviewer should be able to inspect those reasons separately. Mixing unknowns into passes would reward missing information. Mixing them into failures could send someone looking for a faulty patch when they should be looking for an incomplete observation.

## What to try next

Write expected answers for three reports before implementing a checker. Give one a complete list with an extra write. Give another a complete list that respects the rule but misses the goal. Give the last one an incomplete list. Ask someone reading the answers which problem they would investigate in each case.

The public test fixtures describe expected behavior. The capture and reduction checks cover a narrower set of cases. An expected UNKNOWN in a fixture should never be read as a claim that the current tool handles that situation end to end.

> [!NOTE] Project status

## Update · 1 January 2027

An expected UNKNOWN in a fixture can be a successful check. A missing record in a real attempt leaves the question unanswered. The distinction matters when reading the [January results](/research/#measurements), where a matching fixture and an inconclusive run coexist.

## Sources

- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [Expected outcome for K16](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k16.json)
- [Expected outcome for K17](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k17.json)
- [Expected outcome for K20](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k20.json)
- [PostgreSQL aggregate functions](https://www.postgresql.org/docs/18/functions-aggregate.html)
- [Prepared transactions](https://www.postgresql.org/docs/18/sql-prepare-transaction.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [PostgreSQL conditional expressions](https://www.postgresql.org/docs/18/functions-conditional.html)
