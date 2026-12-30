// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as report from "../src/client/report.js";
const __dirname = import.meta.dirname;
const page = readFileSync(join(__dirname, "../dist/index.html"), "utf8");
const cases = JSON.parse(readFileSync(join(__dirname, "../content/data/cases.json"), "utf8"));
const json = (id) => JSON.parse(page.match(new RegExp(`id="${id}">(.*?)</script>`, "s"))[1]);
const runs = json("a-data");

test("the page holds all twenty cases and every one of their runs", () => {
  assert.equal(Object.keys(cases).length, 20);
  assert.equal(runs.length, Object.values(cases).flatMap((c) => c.runs).length);
  for (const [v, n] of [["PASS", 7], ["FAIL", 9], ["UNKNOWN", 4]]) assert.equal(Object.values(cases).filter((c) => c.runs[0].verdict === v).length, n);
});

test("each replay ends with the case's own final rows, committed writes and verdict", () => {
  for (const r of runs) {
    const steps = report.trace(r), end = steps.at(-1), done = new Set(end.log.filter((e) => e.s === "done").flatMap((e) => e.k));
    for (const k of report.KEYS) {
      const [, last, wrote] = r.rows[k];
      if (last !== null) assert.equal(end.rows[k] ?? "none", last, `${r.id} row ${k}`);
      if (wrote !== null) assert.equal(done.has(k), wrote, `${r.id} writes to ${k}`);
    }
    assert.equal(report.view(r, steps.length, false).verdict, r.verdict, r.id);
  }
});

test("a missing record gives UNKNOWN on every run and names no row as written", () => {
  for (const r of runs) {
    const v = report.view(r, report.trace(r).length, true);
    assert.equal(v.verdict, "UNKNOWN");
    assert.equal(v.why, "Evidence incomplete. Cannot verify which rows were written.");
    assert.equal(v.evidence[0], "Incomplete");
    assert.doesNotMatch(v.rows, /class="(hit|ok)"/);
  }
});

test("no verdict is shown before a run has ended", () => {
  for (const r of runs) assert.equal(report.view(r, 0, false).verdict, "");
});

test("the page without scripts states the K02 report in full", () => {
  const r = runs.find((x) => x.id === "K02"), v = report.view(r, report.trace(r).length, false);
  assert.equal(v.verdict, "FAIL");
  assert.match(page, /id="a-big"[^>]*>FAIL</);
  assert.ok(page.includes(v.rows), "final rows");
  assert.ok(page.includes(v.log), "write log");
});

test("the branch timeline runs in order and uses the real answers of its cases", () => {
  const { events, chapters } = json("g-data");
  assert.equal(chapters.length, 6);
  events.forEach((e, i) => assert.ok(!i || e.t >= events[i - 1].t, e.title));
  for (const [title, id] of [["K01 passes", "K01"], ["K03 fails", "K03"], ["K07 passes", "K07"], ["K15 can’t", "K15"]]) assert.ok(events.find((e) => e.title.startsWith(title)).html.includes(`>${cases[id].runs[0].verdict}<`), id);
  assert.match(page, /K15 needs a later step/);
});
