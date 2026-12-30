import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { parse, posts } from "../src/content.mjs";
import { publishNext } from "../deploy/queue.mjs";

test("release one queued post per day, in order, leaving drafts untouched", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "journal-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const journal = pathToFileURL(dir + "/");
  const add = (name, meta) => writeFileSync(join(dir, name + ".md"),
    `---\ntitle: ${name}\n${meta}\nsummary: Example\n---\nBody\n`);
  add("draft", "status: draft");
  add("later", "status: queued");
  add("next", "status: queued\norder: 3");
  assert.deepEqual(posts(false, journal), []);
  publishNext(journal, "2026-12-31");
  assert.deepEqual(posts(false, journal).map(p => p.slug), ["next"]);
  assert.match(readFileSync(join(dir, "next.md"), "utf8"), /date: 2026-12-31/);
  publishNext(journal, "2026-12-31");
  assert.equal(posts(false, journal).length, 1);
  publishNext(journal, "2027-01-01");
  publishNext(journal, "2027-01-02");
  assert.deepEqual(posts(false, journal).map(p => p.slug), ["later", "next"]);
  assert.equal(posts(true, journal).find(p => p.slug === "draft").status, "draft");
});

test("a queued article must be finished and undated", () => {
  const queued = "---\ntitle: Entry\nstatus: queued\nsummary: Example\n";
  assert.throws(() => parse("note", queued + "---\n[[unfinished]]"), /still open/);
  assert.throws(() => parse("date", queued + "date: 2027-01-01\n---\nBody"), /date/);
  assert.throws(() => parse("order", queued + "order: high\n---\nBody"), /integer/);
});
