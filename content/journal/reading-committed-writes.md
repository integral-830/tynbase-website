---
title: "How PostgreSQL turns the write-ahead log into row changes"
status: published
updated: 2027-01-01
date: 2026-12-30
author: Ayush Verma
category: Research Notes
summary: "Follow an update from SQL to a logical change message. See why transaction boundaries matter as much as the values in the message."
tags: [PostgreSQL, WAL]
order: 5
---

A client issues an update and receives the new value. It then rolls back the transaction. A second client performs the same update and commits. If you kept the two statement responses, they could look identical. Which one belongs in a record of committed writes?

PostgreSQL already has to keep track of work that can survive a restart. It also offers a way to translate information from that record into changes a program can interpret. The translation is called logical decoding. Understanding what it gives a reader starts with separating a statement result from a transaction result.

## One response can have two endings

Run these statements in a fresh PostgreSQL session. The temporary table lets you explore SQL visibility without setting up replication. It is deliberately outside the decoding demonstration. You will be looking at what a client sees.

```sql title="Inspect the response before the transaction ends"
CREATE TEMP TABLE gauge AS SELECT 0 AS reading;

BEGIN;
UPDATE gauge SET reading = reading + 1
  RETURNING reading;
ROLLBACK;
SELECT sum(reading) FROM gauge;

BEGIN;
UPDATE gauge SET reading = reading + 1
  RETURNING reading;
COMMIT;
SELECT sum(reading) FROM gauge;
```

The update expressions start from the same value. Each `RETURNING` should therefore report the same incremented reading. The sums after the transactions should disagree. A program collecting statement responses needs another piece of information to distinguish these histories.

There is a further problem with relying on responses. An application can omit `RETURNING` entirely. Adding the clause makes the example easier to inspect, but a database recorder should have a source of information independent of whether the application requested a result.

## Why there is a log

A PostgreSQL server changes data in memory and eventually writes modified pages to storage. Write-ahead logging imposes an order. The server must write the log records describing changes to durable storage before the corresponding data pages reach durable storage. Recovery can use the log to redo changes that the pages did not yet reflect.

The write-ahead log, commonly called WAL, serves that recovery purpose. It records information at a level below a SQL reviewer's usual questions. A reviewer would like to ask which table changed, what kind of operation took place and where the transaction ended. Reading a sequence of physical storage changes as if it were a list of SQL statements would confuse those levels.

Logical decoding uses the log to reconstruct changes to database tables. An output plugin determines how to present the decoded changes. One format, `pgoutput`, is the format the public TynBase decoder understands. It gives the consumer structured messages with meanings defined by PostgreSQL.

```mermaid title="From the server log to a consumer"
flowchart TD
  W[Write-ahead log] --> D[Logical decoding]
  D --> P[Output plugin]
  P --> M[Relation and change messages]
  M --> C[Consumer checks transaction boundaries]
```

## How to read a change message

Start with a relation message. A relation is a database object such as a table. This message describes the relation and its columns so later messages can refer to it by an identifier. A consumer needs that description to associate the values in a change with the right columns.

An update message supplies a new tuple, PostgreSQL's term here for a row of values. Depending on the table's replica identity and the change, a message may carry information about the old key or old tuple. Replica identity determines what information PostgreSQL makes available to identify a row for replication. Assuming that every update arrives with a complete copy of its previous contents would be a mistake.

Begin and commit messages provide context for the changes. In the ordinary transaction callbacks described by PostgreSQL, the decoder presents committed transactions in commit order. Changes discarded by a rollback do not appear as committed work. A successful savepoint contributes its surviving work to the surrounding transaction.

That last detail resolves the opening question. Two identical statement responses can collapse to a single committed change in the history we care about. Conversely, two updates that restore the original value can both belong to that history.

## Where a reader starts and stops

A logical replication slot tracks progress for a consumer. PostgreSQL keeps information the consumer may still need. That creates an operational responsibility. A consumer that stops making progress can cause retained information to accumulate. The PostgreSQL documentation also warns that a crash can cause a slot to deliver recent changes again.

A consumer therefore needs a policy for boundaries and repeated delivery. Which position belongs to the start of this job? Which transaction marks its end? How will the reader know whether it has already accounted for a change? A log position identifies a location in the log. It cannot answer the task questions on its own.

The public TynBase capture interface describes a slot inherited from a prepared seed. It records a starting position and an ending position associated with a committed closing marker. The capture contains decoded messages. The separate reduction step interprets them. Neither a position nor a list of messages is a policy verdict.

## Limits and the next experiment

The example above exercises PostgreSQL transaction behavior. It never creates a slot or reads WAL. A real decoding experiment requires a suitably configured database, appropriate privileges and a table whose changes can be published. Streaming large transactions and handling prepared transactions also introduce callbacks beyond the ordinary example.

A useful exercise before building a consumer is to sketch a transaction that updates the same row twice. Put a savepoint between the updates. Trace the messages you expect when the transaction keeps both updates, then trace them again when it rolls back to the savepoint. That sketch tells you what the next stage must preserve when it reduces a stream to a small set of facts.

> [!NOTE] Project status

## Update · 1 January 2027

The temporary table models visibility. A real branch inherits a logical slot and we check the committed opening and closing markers around the attempt. If the reader reaches a limit before it can establish coverage, a partial list cannot serve as a complete answer. We saw this in the [wide-row rehearsal](one-pair-became-a-hundred.md).

## Sources

- [Write-ahead logging](https://www.postgresql.org/docs/18/wal-intro.html)
- [Logical decoding and slots](https://www.postgresql.org/docs/18/logicaldecoding-explanation.html)
- [Transaction callbacks and rollbacks](https://www.postgresql.org/docs/18/logicaldecoding-output-plugin.html)
- [Logical replication messages](https://www.postgresql.org/docs/18/protocol-logicalrep-message-formats.html)
- [Capture boundaries and inherited slot](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-cell/src/lib.rs)
- [Decoded messages and reduction contract](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/crates/tyn-core/src/lib.rs)
- [Returning data from modified rows](https://www.postgresql.org/docs/18/dml-returning.html)
- [Project scope at the December revision](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/README.md)
- [Checks reported on 30 December 2026](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md)
- [PostgreSQL transactions and visibility](https://www.postgresql.org/docs/18/tutorial-transactions.html)
