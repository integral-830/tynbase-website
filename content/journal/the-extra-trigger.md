---
title: "Why three ledgers failed the same trigger check"
status: published
date: 2027-01-01
author: Ayush Verma
category: Development Journal
summary: "One wrong expectation made three different ledgers look broken. We kept the failed run and repeated the checks after correcting the judge."
tags: [Failure analysis, Triggers]
order: 13
---

On 30 December 2026 our ZFS run stopped with a mismatch. The check was supposed to establish that the triggers responsible for tracking writes were accounted for. The missing record belonged to a trigger called `n23_bump`.

## An inventory with two owners

An application can use triggers to implement its own behavior. A capture method adds triggers to record that behavior. Both appear in the database catalog. Only the latter belong in an inventory of capture machinery.

The checker at `5295dbf` expected a record for the application trigger as well. The key, append and summary ledgers each failed that expectation. Three failures can look like independent confirmation. Here they all depended on the same predicate.

| Question | Include the application trigger? |
| --- | --- |
| Can it cause a write the grader should see? | Yes |
| Did the capture implementation install it? | No |

Removing the effects of application triggers from the history would have introduced a real blind spot. We changed only which triggers the inventory check expected.

## Replay the failure before counting the fix

The correction at [2e9b244](https://github.com/integral-830/tynbase/commit/2e9b244a2351c9d57b20973f097355b10ff03ae6) narrowed the expectation to capture triggers. We repeated the full check at `799f01b` with unchanged product code. The three controls matched. The [December record](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md) reports 97 matches, 19 unmeasured items, two comparisons not run and one deferred.

That result answers the inventory question on the tested configuration. It says nothing about the cost of the triggers or how well they handle every possible application schema.

## Keep a witness for each side

When auditing a catalog check, put an application-owned object and a tracker-owned object in the same fixture. Ask what the checker would say if one disappeared. The expected answers should differ. A fixture containing only objects owned by the tracker would let the original mistake survive.

[Testing the checker](testing-the-database-checker.md) covers the complementary failure, where a permissive expectation silently accepts a wrong row.
