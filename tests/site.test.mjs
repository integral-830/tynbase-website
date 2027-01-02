import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse, posts, data, REAL } from "../src/content.mjs";
import { ADDRESS } from "../address.mjs";
import { STATES } from "../src/sections/features.mjs";
const root = join(import.meta.dirname, "..");
const pages = (d) => readdirSync(join(root, d), { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => [f, readFileSync(join(root, d, f), "utf8")]);

test("the public site holds no draft or open note", () => {
  const drafts = posts(true).filter((p) => p.status === "draft");
  assert.ok(drafts.length, "the sample has a draft");
  const hidden = posts(true, REAL).filter(p => p.status !== "published");
  // dist is what gets published. dist-sample is the public build of the sample, so it has drafts to leave out.
  for (const d of ["dist", "dist-sample"]) {
    for (const [f, h] of pages(d)) assert.doesNotMatch(h.replace(/<(script|style|code)\b[\s\S]*?<\/\1>/gi, " "), /class="todo"|chip draft|\[\[[A-Za-z]|prototype/i, `${d}/${f}`);
    for (const p of d === "dist" ? [...drafts, ...hidden] : drafts) {
      assert.ok(!existsSync(join(root, d, "blog", p.slug)), p.slug);
      for (const f of readdirSync(join(root, d), { recursive: true }).filter((f) => /\.(html|xml|json)$/.test(f))) assert.ok(!readFileSync(join(root, d, f), "utf8").includes(p.slug), `${d}/${f} names the draft ${p.slug}`);
    }
  }
  for (const p of posts(false)) assert.ok(existsSync(join(root, "dist-sample/blog", p.slug, "index.html")), p.slug);
});
test("a journal without posts says so", () => {
  if (!posts(false, REAL).length) assert.match(readFileSync(join(root, "dist/blog/index.html"), "utf8"), /The first entries are being written/);
});
test("the site names no step, plan or number that the documentation doesn't have", () => {
  let docsLinks = 0;
  for (const [f, h] of pages("dist")) {
    const text = h.replace(/<script[^>]*>[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<[^>]+>/g, " ");
    assert.doesNotMatch(text, /S0(0[7-9]|[1-9]\d)\b/, `${f}: a step after S006`);
    assert.doesNotMatch(text, /roadmap|sponsor|\$\d/i, f);
    assert.doesNotMatch(text, /ZFS (part|checks?)[^.]{0,40}(due|open)|Built, not run|491294b/i, `${f}: older than the results of 30 December`);
    for (const [, u] of h.matchAll(/href="https:\/\/github\.com\/tynbasedb\/tynbase\/blob\/([^/]+)\/docs/g)) {
      docsLinks++;
      assert.match(u, /^[0-9a-f]{40}$/, `${f}: a link into docs has to name its revision`);
    }
  }
  assert.ok(docsLinks > 0, "expected pinned links to the database documentation");
});
test("every draft page is labelled and kept from search engines", () => {
  for (const p of posts(true).filter((p) => p.status === "draft")) {
    const h = readFileSync(join(root, "dist-drafts/blog", p.slug, "index.html"), "utf8");
    assert.match(h, /chip draft/); assert.match(h, /content="noindex"/);
  }
});
test("a post with an open note, no date or a wrong category can't be published", () => {
  const post = (x, body = "Text") => `---\ntitle: T\nsummary: S\ncategory: Benchmarks\nstatus: published\n${x}\n---\n${body}`;
  assert.throws(() => parse("a", post("")), /date/);
  assert.throws(() => parse("a", post("date: 2027-01-02", "[[write this]]")), /still open/);
  assert.throws(() => parse("a", post("date: 2027-01-02").replace("Benchmarks", "News")), /category/);
  assert.equal(parse("a", post("date: 2027-01-02")).status, "published");
});
const BASE = ADDRESS.pathname;
test("every internal link and file exists, under the address of the site", () => {
  for (const d of ["dist", "dist-sample", "dist-drafts"]) {
    // Where a link written in the file f leads. A link from the root has to start at the base.
    const check = (f, u) => {
      if (u.startsWith(ADDRESS.href)) u = BASE + u.slice(ADDRESS.href.length);
      else if (/^(https?:|mailto:|data:)/.test(u)) return;
      const [path, id] = u.split("#");
      if (path[0] === "/") assert.ok(path.startsWith(BASE), `${d}/${f}: ${u} leaves out ${BASE}`);
      let file = !path ? join(root, d, f) : path[0] === "/" ? join(root, d, path.slice(BASE.length)) : join(root, d, dirname(f), path);
      if (path.endsWith("/")) file = join(file, "index.html");
      assert.ok(existsSync(file), `${d}/${f}: ${u} leads nowhere`);
      if (id) assert.ok(readFileSync(file, "utf8").includes(`id="${id}"`), `${d}/${f}: no #${id}`);
    };
    for (const [f, h] of pages(d)) {
      const markup = h.replace(/(<script(?![^>]* src=)[^>]*>)[\s\S]*?<\/script>/g, "$1</script>");
      for (const [, u] of markup.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) check(f, u);
      for (const [, set] of markup.matchAll(/\ssrcset="([^"]+)"/g)) for (const u of set.split(",")) check(f, u.trim().split(/\s+/)[0]);
      for (const [, u] of markup.matchAll(/url\(["']?([^"')#]+)["']?\)/g)) check(f, u);
    }
    for (const f of readdirSync(join(root, d), { recursive: true }).filter((f) => f.endsWith(".css"))) for (const [, u] of readFileSync(join(root, d, f), "utf8").matchAll(/url\(["']?([^"')#]+)["']?\)/g)) check(f, u);
    for (const [, u] of readFileSync(join(root, d, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) check("sitemap.xml", u);
    for (const [, u] of readFileSync(join(root, d, "search.json"), "utf8").matchAll(/"((?:[\w-]+\/)+(?:#[\w-]+)?)"/g)) check("search.json", BASE + u);
    // The 404 page is served at any depth.
    for (const [, u] of readFileSync(join(root, d, "404.html"), "utf8").replace(/(<script(?![^>]* src=)[^>]*>)[\s\S]*?<\/script>/g, "$1</script>").matchAll(/\s(?:href|src)="([^"]+)"/g)) assert.match(u, /^(\/|#|https?:|mailto:)/, `${d}/404.html: ${u}`);
  }
});
test("a page can be shown after one request, and names each moving part once", () => {
  for (const d of ["dist", "dist-sample", "dist-drafts"]) for (const [f, h] of pages(d)) {
    assert.match(h, /<\/title><style>[\s\S]{9000,}?<\/style>/, `${f}: its styles are inside it`);
    for (const [, u] of h.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) assert.match(u, /math\/katex\.css$/, f);
    assert.doesNotMatch(h, /\{\{\w+/, `${f}: a placeholder is left`);
    const names = [...h.matchAll(/style="view-transition-name:([\w-]+)/g)].map((m) => m[1]); assert.equal(new Set(names).size, names.length, `${f}: a name for a page change is used twice`);
  }
});
test("statuses, steps and evidence records are valid", () => {
  const { steps } = data("steps"), x = data("research"), f = data("features"), known = (s) => assert.ok(STATES[s], s);
  assert.deepEqual(Object.keys(steps), ["S000", "S001", "S002", "S003", "S004", "S005", "S006"]);
  for (const [id, s] of Object.entries(steps)) { known(s.status); assert.ok(s.text && s.correctness && s.speed && s.due.length, id); }
  assert.deepEqual(f.groups.map((g) => g.step), Object.keys(steps));
  for (const g of f.groups) for (const i of g.items) { known(i.status); assert.ok(i.text, i.name); }
  const ids = (a) => new Set(a.map((i) => i.id)), E = ids(x.evidence);
  assert.equal(E.size, x.evidence.length);
  for (const e of x.evidence) assert.ok(e.limits && e.path, e.id);
  for (const c of x.counts) assert.ok(c.n <= c.of);
});

import { bare, prepare, render } from "../src/markdown.mjs";
const md = (t, o) => render(t, { where: "test", ...o }).html;
test("a plain Markdown file is a post, and stays a draft until it says otherwise", () => {
  const p = parse("x", "# My title\r\n\r\nFirst *paragraph* here.\r\n\r\n## Next\r\n");
  assert.deepEqual([p.title, p.summary, p.status, p.category], ["My title", "First paragraph here.", "draft", "Development Journal"]);
  assert.doesNotMatch(p.body, /My title/);
  assert.equal(parse("x", "---\ntitle: Why: a colon\nsummary: S\ntags: [a, b]\n---\nText").title, "Why: a colon");
  assert.throws(() => parse("x", ""), /title/);
});
test("every Markdown feature renders", async () => {
  await prepare(["```sql\n```", "```rust\n```", "```bash\n```"]);
  const has = (t, ...res) => { const h = md(t); for (const r of res) assert.match(h, r, t); return h; };
  has("| a | b |\n|:-|-:|\n| 1 | 2 |", /<th align="right">b/, /scroller/);
  has("- [x] a\n- [ ] b\n\n  more", /class="task">(<p>)?<input type="checkbox" disabled checked/, /<li class="task">/);
  has("~~a~~ ~b~ ^c^ ==d== ++e++", /<del>a<\/del>/, /<sub>b<\/sub>/, /<sup>c<\/sup>/, /<mark>d<\/mark>/, /<ins>e<\/ins>/);
  has("www.example.com and https://example.com/a_b_c", /href="http:\/\/www.example.com"/, /a_b_c<\/a>/);
  has("a[^1] b[^1]\n\n[^1]: Note\n\n    more", /id="fnref-1-2"/, /<li id="fn-1"><p>Note<\/p>\s*<p>more/);
  has("> [!WARNING]\n> Careful", /alert warning/, /<p>Careful/); has("> [!TIP]+ T\n> x", /<details class="alert tip" open>/);
  has(":::note Hi\n:::details More\n```sh\n:::\n```\n:::\nend\n:::", /alert note/, /class="fold"/, />:::<\/span>/, /<p>end/);
  has(":::tabs\n@tab A\n:::columns\n@col x\n1\n@col y\n2\n:::\n@tab B\nb\n:::", /id="tab-1-2"|id="tab-2-2"/, /class="pcols" style="--n:2"/);
  has("$a^2$ and $$b$$", /katex/); has("$$\n\\frac{1}{2}\n$$", /class="math"/); has("```math\nx\n```", /class="math"/);
  assert.doesNotMatch(md("It costs $5 and $10, or US$20."), /katex/);
  has("```sql title=\"a.sql\" {2} showLineNumbers\nselect 1;\nselect 2; -- [!code ++]\n```", /code num/, />a\.sql</, /class="l hl add"/, /c-keyword/); assert.doesNotMatch(md("```sql\nselect 2; -- [!code ++]\n```"), /!code/);
  has("```mermaid title=\"T\"\nflowchart LR\n A-->B\n```", /data-diagram/, /A--&gt;B/);
  has("Term\n: One\n: Two", /<dt>Term<\/dt><dd>One<\/dd><dd>Two/); has("The WAL.\n\n*[WAL]: Write-ahead log", /<abbr title="Write-ahead log">WAL/);
  has("## A & B {#own}\n\n## Same\n\n## Same\n\n[toc]", /id="own"/, /id="same-2"/, /class="intoc"/);
  has("<details><summary>S</summary>\n\n**b**\n\n</details>", /<strong>b/); has(":rocket: 10:30:45", /🚀/, /10:30:45/);
  has("https://youtu.be/abc123\n", /youtube-nocookie\.com\/embed\/abc123/); has("![a](https://x.y/a.mp4)", /<video/);
  has("```bash\nif [[ -f a ]]; then echo $HOME; fi\n```", /\[\[ <span class="c-keyword">-f/);
});
test("a mistake in a post stops the build with a clear message", () => {
  assert.throws(() => md("a[^x]"), /footnote \[\^x\] has no text/); assert.throws(() => md(":::nope\na\n:::"), /isn't a box/);
  assert.throws(() => md("$$\n\\frac{1\n$$"), /formula/); assert.throws(() => md("[a](gone.md)"), /isn't on this site/);
  assert.throws(() => md("![a](nope.png)", { file: join(root, "content/journal/x.md") }), /nope\.png isn't there/);
  const bash = "---\ntitle: T\nsummary: S\nstatus: published\ndate: 2027-01-02\n---\n```sh\n[[ -f a ]]\n```\nand `[[b]]`";
  assert.equal(parse("a", bash).status, "published"); assert.doesNotMatch(bare(bash), /\[\[/);
});
test("every diagram in a post can be drawn", async () => {
  const mermaid = (await import("mermaid")).default;
  for (const all of [posts(true), posts(true, REAL)]) for (const p of all) for (const d of render(p.body, { where: p.slug, file: p.file, posts: all.map((q) => q.slug) }).diagrams) await mermaid.parse(d).catch((e) => assert.fail(`${p.slug}: ${e.message}`));
});

test("heading anchors decode a literal entity only once", () => {
  const h = md("## Literal `&lt;`");
  assert.match(h, /id="literal-lt"/);
  assert.match(h, /aria-label="Link to Literal &amp;lt;"/);
});
