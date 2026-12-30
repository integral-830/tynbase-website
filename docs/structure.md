# Structure

| Folder or file | What it holds |
|---|---|
| `src/pages/` | One small file per address. A post gets its page from `blog/[slug].astro` |
| `src/layouts/Base.astro`, `src/components/` | What every page shares: header with menus, search box, "Next" links and footer |
| `src/sections/` | The content of each page. `guide.mjs` and `guidearts.mjs` are the guide and its drawings, `archmap.mjs` the animated trial with its nine steps, `archfigs.mjs` the other figures of the architecture page, `arts.mjs` the self-playing drawings of all other pages, built with the helpers in `src/art.mjs` |
| `src/site.mjs` | Addresses, icons and the entries of the menus |
| `src/search.mjs` | What the site search finds |
| `src/graph.mjs` | The branch timeline: seeds, branches and events |
| `src/styles/site.css` | All styles, written in pixels. The build turns them into units that grow on very large screens |
| `src/styles/transitions.css` | How one page leads into the next |
| `src/markdown.mjs` | Everything a journal post can contain |
| `src/client/` | Browser scripts. `main.js` decides what a page loads and when, `edge.js` runs the section marks at the edge of the window |
| `tyn/inline.mjs` | The build step that puts into each page only the styles it uses |
| `public/` | Fonts, icon, licences |
| `address.mjs` | The address of the public site, in one place |
| `deploy/publish.sh` | Lays the built site into the repository that serves it |
| `tests/` | The checks that `npm test` runs, and two sample posts |
