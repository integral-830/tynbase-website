# TynBase website

The source of the website of TynBase, which checks what an automated change really did to a PostgreSQL database.

[![CI](https://github.com/integral-830/tynbase-website/actions/workflows/ci.yml/badge.svg)](https://github.com/integral-830/tynbase-website/actions/workflows/ci.yml)

![The start page of the site](docs/images/start.png)

[TynBase](https://github.com/integral-830/tynbase) gives an automated change to a PostgreSQL database its own disposable copy, then checks the final rows and every row that a committed transaction touched. It is in early development and not ready for use: the tool does not give PASS or FAIL yet, and there is no release. S006 remains open. The [January notebook](https://integral-830.github.io/tynbase/research/#measurements) reports absolute measurements. The [December results](https://github.com/integral-830/tynbase/blob/c83987647a58e3911f46426564816456996f5d1d/docs/results.md) say what was tested.

The site is at https://integral-830.github.io/tynbase/.

## Quick start

You need Node 22.23.4 or newer.

```sh
npm ci               # install
npm run dev          # edit at http://localhost:4321/tynbase/
npm run build        # dist/ is what visitors see
npm test             # builds the site and its sample posts, and checks them
npm run serve        # shows dist/ at http://localhost:8000/tynbase/
```

## Folders

| Folder | What it holds |
|---|---|
| `src/` | Pages, sections, styles and browser scripts |
| `content/` | The data behind the pages, and the journal posts |
| `public/` | Fonts, icons and licence notes |
| `tests/` | What `npm test` checks |
| `deploy/` | The publishing script |
| `docs/` | How the site is built |

## Add a journal post

Put a Markdown file in `content/journal/` and run `npm run write` to see it. Use `status: queued` without a date for the next available daily slot. Use `status: draft` for unfinished writing or `status: published` with a date for immediate release. See [the journal guide](docs/journal.md).

## CI and deployment

GitHub Actions installs, builds and tests every push and pull request. A push to `main` also publishes the tested pages, once that is switched on: they go to a small public repository that only serves them. See [CI and deployment](docs/deploy.md).

## More

- [Structure](docs/structure.md)
- [Content data](docs/content.md)
- [Page changes](docs/page-changes.md)
- [Speed and movement](docs/speed.md)
- [Contributing](CONTRIBUTING.md)

The fonts Inter and Geist Mono come with their [licence notes](public/assets/fonts), and so does [Motion](public/assets/vendor/LICENSE-motion.txt).
