# Draft a TynBase journal post

Start with `status: draft`. The website leaves drafts out of the public build, and the daily job skips them.

> **This repository is public.** Anyone can read a file you push, including its notes, screenshots and earlier revisions. Keep private material out of the repository, even while drafting.

## Create the file

Choose a short, unique name in lowercase with hyphens. For example, `content/journal/testing-savepoints.md` becomes `/tynbase/blog/testing-savepoints/` when published. Keep the name stable so links continue to work.

For a post with pictures, use `content/journal/testing-savepoints/index.md` instead. Put the pictures beside it and use relative links such as `![A savepoint separates two updates](savepoint.svg)`.

Copy this template into the file. The lines between the two `---` markers are the post's metadata, called front matter.

````markdown
---
title: "What survives a rollback to a savepoint?"
status: draft
category: Development Journal
summary: "Use a temporary table to see which updates survive when a transaction rolls back to a savepoint."
tags: [PostgreSQL, Transactions]
---

A transaction updates a counter twice. What should the counter hold if we keep the earlier update and undo the later one?

## Try it in PostgreSQL

```sql title="Keep the earlier update"
BEGIN;
CREATE TEMP TABLE counter AS SELECT 0 AS value;
UPDATE counter SET value = value + 1;
SAVEPOINT checkpoint_a;
UPDATE counter SET value = value + 1;
ROLLBACK TO SAVEPOINT checkpoint_a;
SELECT value FROM counter;
ROLLBACK;
```

[[Explain what the SELECT should return and why.]]

## Limits

[[What does this example leave out?]]

## What to try next

[[Suggest one variation the reader can check.]]

## Sources

- [PostgreSQL 18 on rolling back to a savepoint](https://www.postgresql.org/docs/18/sql-rollback-to.html)
````

Replace the example with your topic. Use `[[notes]]` for unfinished sections. Keep the draft undated. The site uses the title as the page heading, so start sections with `##`.

Choose one category exactly as written.

| Category | Use it for |
| --- | --- |
| Architecture Decisions | A design choice, its tradeoffs and what could change the decision |
| Research Notes | A technical question and what the public sources establish |
| Development Journal | An implementation, test or debugging story |
| Benchmarks | Measurement methods, limits and publicly documented results |

Plain Markdown works too. Without front matter, the site treats the file as a draft and uses its opening `#` heading and paragraph for the title and summary. Add explicit front matter before queueing it.

## Preview and revise

Run these commands from the website repository root. See [Quick start](../README.md#quick-start) for setup.

| Command | What to check |
| --- | --- |
| `npm run write` | Open the [local journal](http://localhost:8001/tynbase/blog/). Check the title, summary, code blocks and pictures as you edit. |
| `npm run drafts` | Build the actual journal, including drafts and queued posts, into `dist-drafts/` without starting a server. Keep this output local. |
| `npm test` | Check the public build, sample posts, internal links, diagrams and queue behavior. This command rebuilds `dist-drafts/` with test fixtures. Run `npm run drafts` again to restore your preview. |

If a post is missing, check the directory and filename. The site ignores standalone files beginning with `_` or `README`. A folder post needs an `index.md`. The public build from `npm run build` excludes both drafts and queued posts.

The renderer supports tables, alerts, footnotes, syntax highlighting, Mermaid diagrams, tabs, columns and math. See the [sample post](../tests/journal/sample-published.md) for examples. Under `## Log`, each `###` date starts a timeline entry.

## Review before queueing

- [ ] Write for someone who knows SQL. Open with a small problem, explain the mechanism, state the limits and suggest what to try next. Aim for 900–1,600 words and a summary of at most 155 characters.
- [ ] Include a self-contained SQL example with synthetic data. Use a disposable local database for testing. Distinguish expected behavior from results you observed. Add a diagram when it helps.
- [ ] Link each TynBase claim to a public file at a fixed commit. Distinguish working code, expected test outcomes and design ideas. Check the project's current status before describing it.
- [ ] Open external links yourself. Use primary sources for other projects. Keep unpublished measurements, personal information, credentials, real records and internal plans out of text and images.
- [ ] Resolve every `[[note]]`, check the preview and run `npm test` after changing the status. The build rejects unresolved notes in queued and published articles.

## Queue a daily post

When the article is ready for readers, replace `status: draft` with the following line. Keep the title, summary and category. Leave out `date`.

```yaml
status: queued
```

To set a position, add an optional integer such as `order: 13`. Lower numbers go earlier. Unnumbered posts follow numbered ones. Ties use the post's URL name in alphabetical order.

Once the change reaches `main`, the daily job can select it at 03:30 UTC (09:00 in India). The job prepares one article, sets its UTC date and changes its status to `published`. After tests pass, it commits the change and deploys the tested site. An empty queue or an existing publication dated today in UTC skips the release. A normal push does not advance the queue.

To withdraw a queued article before its turn, change it back to `status: draft` on `main`. For an approved immediate release, use `status: published` and supply the actual publication date in `YYYY-MM-DD` format. See [CI and deployment](deploy.md) for the workflow.
