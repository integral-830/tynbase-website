import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import YAML from "yaml";
import { bare, prepare, render } from "./markdown.mjs";
// Read from the project folder, so the same code runs in Astro and in the tests.
const dir = pathToFileURL(`${process.cwd()}/content/`);
export const data = (n) => JSON.parse(readFileSync(new URL(`data/${n}.json`, dir), "utf8"));
export const CATEGORIES = ["Architecture Decisions", "Research Notes", "Development Journal", "Benchmarks"];

// One file per post: content/journal/<name>.md, or <name>/index.md with its pictures beside it.
// "status: published" is the only way onto the public site.
const front = (slug, text) => {
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"); const m = text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n([\s\S]*))?$/); if (!m) return [{}, text];
  // Plain "key: value" lines work even where YAML would want quotes.
  let meta; try { meta = YAML.parse(m[1]); } catch { meta = Object.fromEntries(m[1].split("\n").filter((l) => l.includes(":")).map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^(["'])(.*)\1$/, "$2")]; })); }
  if (!meta || typeof meta !== "object") throw new Error(`${slug}: the lines between --- can't be read`);
  return [meta, m[2] || ""];
};
export const parse = (slug, text, file = "") => {
  let [meta, body] = front(slug, text); const fail = (why) => { throw new Error(`${slug}: ${why}`); };
  // A plain Markdown file works too: its first heading is the title and its first paragraph the summary.
  const h = body.match(/^\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\n|$)/), clean = (t) => String(t).replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`~=]+/g, "").replace(/\[\^[^\]]*\]/g, "").trim();
  if (h && (!meta.title || clean(h[1]) === clean(meta.title))) { meta.title ||= clean(h[1]); body = body.slice(h[0].length); }
  meta = { status: "draft", category: "Development Journal", ...meta };
  if (!meta.summary && !meta.description) { const p = bare(body).split(/\n{2,}/).map((x) => x.trim()).find((x) => /^[\p{L}\p{N}"“*_[`]/u.test(x) && !/^(\[\[|\[\^|\*\[|\[toc)/i.test(x)); meta.summary = p ? clean(p).replace(/\s+/g, " ").replace(/^(.{0,180}[^\s])(\s.*)?$/, (_, a, b) => b ? a + "…" : a) : ""; }
  meta.summary ||= meta.description; for (const k of ["title", "summary", "category", "date", "updated", "author", "cover"]) if (meta[k] !== undefined && meta[k] !== null) meta[k] = String(meta[k]).trim();
  meta.tags = [].concat(meta.tags ?? []).flatMap((t) => String(t).split(",")).map((t) => t.trim()).filter(Boolean);
  if (!["draft", "queued", "published"].includes(meta.status)) fail("status must be draft, queued or published");
  if (!CATEGORIES.includes(meta.category)) fail(`category must be one of ${CATEGORIES.join(", ")}`);
  if (!meta.title || !meta.summary) fail("a title and a summary are needed. Write them between --- lines, or start with a # heading and a paragraph");
  if (meta.updated && !/^\d{4}-\d\d-\d\d$/.test(meta.updated)) fail("updated needs a date like 2027-01-15");
  if (meta.status === "queued") {
    if (meta.date != null) fail("leave the publication date off a queued post");
    if (meta.order != null && !Number.isSafeInteger(meta.order)) fail("queue order must be an integer");
    if (!/^status:[ \t]*queued[ \t]*$/m.test(text.split(/\r?\n---/)[0])) fail("use a status: queued line");
  }
  if (meta.status === "published") {
    if (!/^\d{4}-\d\d-\d\d$/.test(meta.date || "")) fail("a published post needs a date like 2027-01-15");
  }
  if (meta.status !== "draft" && /\[\[/.test(bare(body))) fail("a [[note]] is still open. Fill it in or remove it before publishing");
  return { ...meta, slug, file, body };
};
// TYN_JOURNAL points the build at another folder of posts. The tests use it for their sample.
export const REAL = new URL("journal/", dir);
const HERE = process.env.TYN_JOURNAL ? pathToFileURL(`${process.cwd()}/${process.env.TYN_JOURNAL}/`) : REAL, isPost = (f) => /\.(md|markdown)$/i.test(f) && !/^(_|readme)/i.test(f);
export const posts = (drafts, J = HERE) => readdirSync(J, { withFileTypes: true }).flatMap((f) => {
  if (f.isFile() && isPost(f.name)) return [[f.name.replace(/\.\w+$/, ""), f.name]];
  const inner = f.isDirectory() && readdirSync(new URL(f.name + "/", J)).find((x) => /^index\.(md|markdown)$/i.test(x)); return inner ? [[f.name, `${f.name}/${inner}`]] : [];
}).map(([name, f]) => { const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); return parse(slug, readFileSync(new URL(encodeURI(f), J), "utf8"), fileURLToPath(J) + f); })
  .filter((p) => drafts || p.status === "published")
  .sort((a, b) => (b.date || "9999").localeCompare(a.date || "9999") || (a.order ?? 0) - (b.order ?? 0));
await prepare(posts(true).map((p) => p.body));
const done = new Map();
// The finished text of a post, with its contents list, its files and what it needs in the browser.
export const text = (p, all) => { const key = p.slug + all.length; if (!done.has(key)) done.set(key, render(p.body, { where: p.slug, file: p.file, posts: all.map((q) => q.slug), base: /^# \S/m.test(bare(p.body)) ? 1 : 0 })); return done.get(key); };
export const when = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
