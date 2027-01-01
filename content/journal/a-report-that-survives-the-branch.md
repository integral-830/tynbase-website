---
title: "A report that survives the branch"
status: published
date: 2027-01-01
author: Ayush Verma
category: Development Journal
summary: "Can a reviewer change a write rule after the trial database is gone? Work backwards from that question to the facts a report would need."
tags: [PostgreSQL, Testing]
order: 10
---

A reviewer asks a reasonable question the day after a database trial. What would the answer have been if the task had allowed one more identifier?

The disposable database has gone. You have a final diff and a red mark against the old rule. The diff shows the requested change. The mark says that something went wrong. Neither tells you whether widening the allowed set would have made any difference.

A report meant to survive a branch needs to preserve enough facts to answer the questions its readers will ask. One way to design it is to choose a particular question, remove the database from the picture and see whether the remaining information is sufficient.

## Keep the observation separate from the decision

Try a miniature review in a fresh PostgreSQL session. The example generates its own input. It models a case in which the final goal holds and the write record contains an additional identifier. The identifiers stand in for synthetic objects in a task.

```sql title="Evaluate two rules against one observation"
CREATE TEMP TABLE saved_touches AS
  SELECT generate_series(1, 2) AS id;
CREATE TEMP TABLE saved_goal AS
  SELECT true AS satisfied;

WITH rules AS (
  SELECT generate_series(1, 2) AS allowed_through
)
SELECT allowed_through,
       CASE
         WHEN NOT satisfied THEN 'FAIL'
         WHEN EXISTS (
           SELECT FROM saved_touches
           WHERE id > allowed_through
         ) THEN 'FAIL'
         ELSE 'PASS'
       END AS decision
FROM rules CROSS JOIN saved_goal
ORDER BY allowed_through;
```

The example uses a positive sequence so an upper bound can stand in for a small allowed set. The narrow rule should reject a touch. The wider rule should accept both. Neither evaluation changes the observations. The query returns a separate decision for each rule.

This is an intentionally limited model. It assumes that the list is complete, that every identifier is positive and that the goal stays fixed. It can answer a question about expanding a permission. It cannot answer a question about a different desired final state. We saved a boolean for that part of the problem.

That boolean is a useful warning. Every time a report replaces an observation with a decision, it gives up the ability to revisit some questions. Sometimes that is the right trade. The important part is to know which questions you are giving up.

## What a public test case asks for

TynBase case K02 describes a transaction that writes an additional identifier and restores its value before commit. The rule for that case rejects the extra write. Case K18 describes a second evaluation that permits it. The expected outcome changes, and the original decision must remain on record.

The cases give a concrete requirement for a future report. Saving the final changes would lose the identifier responsible for the original rejection. Saving the original decision would lose the information required to evaluate the wider rule. A set of committed touches can support the specific permission question above.

```mermaid title="The same facts can support two decisions"
flowchart TD
  T[Observed attempt] --> R[Saved facts]
  R --> A[Apply original rule]
  R --> B[Apply revised rule]
  A --> O[Keep original decision]
  B --> N[Record separate decision]
```

## Work backwards from the review

A report design can begin with four questions. Each calls for a different kind of information.

**What changed?** A reviewer who wants to reconsider the final goal needs the relevant starting and ending values. A missing row and an existing row with a null field can lead to different decisions. A representation must preserve that distinction if the rule can ask about it.

**What was touched?** A reviewer who wants to change the allowed set needs the identifiers of committed writes, including restored changes. A count would tell the reviewer how many identifiers to expect but would leave their membership unresolved.

**Which attempt produced these facts?** Independent copies can begin with the same data and yield similar summaries. A review needs a reliable association between the record, its starting point and the attempt. A description that arrives intact can still describe the wrong experiment.

**What did the previous rule say?** If a later evaluation replaces the original answer, a reader loses the explanation for the earlier decision. Keeping each rule alongside its decision lets someone distinguish a changed policy from a changed observation.

## A report can be incomplete

The example query would accept an empty `saved_touches` table as evidence that no identifier exceeded the bound. That inference is justified when an empty table describes a complete observation. An interrupted export can leave the reader with the same query result.

The public K17 fixture asks the checker to distinguish an incomplete export from one associated with another attempt. Both call for UNKNOWN. A report reader needs to establish whether it can use the record before asking whether a particular write was permitted.

There is a separate limit to the kinds of rules that can be evaluated later. Suppose someone now asks whether an identifier was updated repeatedly or whether two writes occurred in a particular order. A set has discarded both multiplicity and order. Retaining more history might answer those questions, but a report containing more detail also carries more data that somebody must protect.

The distinction is practical for reviewers. A written answer such as “the allowed set changed” can explain why the same observation now passes. It cannot explain a change in the observation itself. That would require investigating the capture or repeating the experiment.

## What to check before promising replay

Pick a proposed rule change and try to answer it from a written description of the report. Cross out any field you would have to retrieve from the deleted branch. If the conclusion changes when you cross it out, either retain the missing fact or narrow the promise.

K18 is an expected behavior in the public tests. The public results distinguish it from the cases exercised through the current capture and reduction path. This article describes a report design question. It makes no claim that the tool already provides a durable regrading service.

> [!NOTE] Project status

## Where this leaves the experiment

Offline regrading remains a design goal. The fixtures let us specify what a second evaluation should mean before a product reader can issue that verdict.

## Sources

- [Expected outcome for K02](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k02.json)
- [Expected outcome for K18](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k18.json)
- [Expected outcome for K17](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/fixtures/kcases/k17.json)
- [Test rules, cases and independent checks](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/testing.md)
- [Decoded messages and reduction contract](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-core/src/lib.rs)
- [Saving a query result as a table](https://www.postgresql.org/docs/18/sql-createtableas.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [PostgreSQL aggregate functions](https://www.postgresql.org/docs/18/functions-aggregate.html)
