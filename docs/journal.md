# Write a journal post

```sh
npm run write          # http://localhost:8001/tynbase/blog/, drafts included, reloads whenever you save
```

1. Put a Markdown file in `content/journal/`. The file name is its address: `/tynbase/blog/<file name>/`. A post with pictures can be a folder: `content/journal/<name>/index.md`.
2. Write. A plain Markdown file is enough: its first `#` heading becomes the title and its first paragraph the summary. It is a draft until you say otherwise.
3. To publish it immediately, start the file with these lines, using the real date, then run `npm test` and `npm run build`:

```yaml
---
title: The title
status: published
date: 2027-01-15
category: Development Journal
summary: One or two sentences for the list.
---
```

`category` is Architecture Decisions, Research Notes, Development Journal or Benchmarks. `tags`, `author`, `updated` and `toc: false` are optional.

A post can use GitHub's Markdown (tables, task lists, alerts, footnotes), highlighted code with titles, line numbers, marked lines and changes, LaTeX math, Mermaid diagrams, tabs, columns, steps, definition lists, abbreviations, emoji, pictures, video and plain HTML.

The build stops, and says why, if a published post has no date or an open `[[note]]`, and if any post has a wrong category, a missing picture or footnote, a broken link to another post or a formula that can't be read. Under `## Log`, each `### date` becomes one entry on a timeline.

`tests/journal/` holds two made-up posts that the tests build. They never reach the public site.

## Queue a daily post

Push a finished article to main with these lines in its front matter. Keep the title, summary and category. Omit the date.

```yaml
status: queued
order: 13
```

The daily run at 03:30 UTC (09:00 in India) releases one queued post. Lower integer orders go earlier. Posts without an order go after numbered posts. Equal orders use the filename slug. Use `status: draft` to keep a post out of the queue. Every file pushed here is public on GitHub even before the website lists it.

The job adds the UTC date and changes the status to published. If a post already has today's publication date or the queue is empty, the job leaves the journal alone. A normal push does not advance the queue.
