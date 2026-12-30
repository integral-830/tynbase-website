# Content data

| File | What it holds |
|---|---|
| `content/journal/*.md` | Posts, each `draft` or `published` |
| `content/data/steps.json` | S000 to S006: status, what ran and what is due, from `docs/results.md` and `docs/unverified.md` |
| `content/data/features.json` | What each step does, from `docs/` |
| `content/data/research.json` | Test results and evidence records |
| `content/data/cases.json` | The twenty known cases, from `fixtures/kcases` in the main repository |

Outside the journal, the site says only what the documentation of the main repository says. It was read at revision `c839876` (30 December 2026). The documentation isn't on `main` yet, so links to it name that revision: change `REV` in `src/site.mjs` after a merge. When `docs/results.md` changes, update `steps.json`, `features.json` and `research.json`. The figures in `src/sections/figures.mjs` (noise, log size, branch starts) and the results cards in `src/sections/home.mjs` come from the same page. `npm test` fails if a page names a step after S006.

A fact belongs on the site only if the main repository holds it. No number is rounded up or made up. Where one is missing, the page says what is due.
