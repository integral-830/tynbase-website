import * as report from "../client/report.js";
import { data } from "../content.mjs";
import { DOC, GH, LOGO, esc, head } from "../site.mjs";
import { counts, records } from "./research.mjs";
import { cls } from "./features.mjs";
import { LOG } from "./figures.mjs";
import { isometric, METHODS, planned } from "./arts.mjs";
import { latest } from "./journal.mjs";
import { graph } from "../graph.mjs";

// --- the report screen: every run of the twenty public cases ---
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const runs = () => Object.entries(data("cases")).flatMap(([id, c]) => c.runs.map((r) => ({
  id, title: c.title + (r.name ? `: ${r.name.toLowerCase()}` : ""), label: r.name ? cap(r.name) : ["K01", "K12"].includes(id) ? c.title : cap(c.title.replace(/^Finish order 7(, | and | while )(but |the )?/, "")),
  sql: r.sql, allowed: r.allowed, rows: r.rows, verdict: r.verdict, why: r.why, how: r.how, url: `${DOC}fixtures/kcases/${id.toLowerCase()}.json`,
})));
const BRANCH = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="4" cy="3.5" r="2"/><circle cx="4" cy="12.5" r="2"/><circle cx="12" cy="5.5" r="2"/><path d="M4 5.5v5M12 7.5c0 3-5 1.8-7.2 3.4"/></svg>';
const TABLE = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1.500 2.500h13v11h-13zM1.500 6.200h13M6 6.200v7.300"/></svg>';
const mark = (v) => `<span class="v ${v}"><span class="sr">${v}</span></span>`;
const screen = () => {
  const all = runs(), at = all.findIndex((r) => r.id === "K02"), r = all[at], v = report.view(r, report.trace(r).length, false);
  const list = all.map((x, i) => `<li data-v="${x.verdict}"><a href="${x.url}" data-n="${i}"${i === at ? ' aria-current="true"' : ""}><span class="id">${x.id}</span><span>${esc(x.label)}</span>${mark(x.verdict)}</a></li>`).join("");
  const opts = all.map((x, i) => `<option value="${i}"${i === at ? " selected" : ""}>${x.id} ${x.verdict}: ${esc(x.title)}</option>`).join("");
  return `<section class="app wrap" id="example-report" aria-label="Example report">
  <div class="hd">${LOGO}<div class="crumb"><span>known cases</span><span>/</span><b>orders</b><span class="br">${BRANCH}<span id="a-branch">run_k02</span></span></div><p class="ill">Illustrative screen. The SQL and answers are TynBase’s public test cases.</p></div>
  <label class="pick"><span class="sr">Choose a test case</span><select id="a-pick" autocomplete="off">${opts}</select></label>
  <div class="grid">
    <div class="side"><p class="ph">Runs<span>${all.length} runs, ${Object.keys(data("cases")).length} cases</span></p>
      <div class="flt" id="a-filter" role="group" aria-label="Filter runs">${[["", "All"], ["PASS", "Pass"], ["FAIL", "Fail"], ["UNKNOWN", "Unknown"]].map(([a, b], i) => `<button type="button" aria-pressed="${!i}" value="${a}">${b}</button>`).join("")}</div>
      <ul class="runs" id="a-runs">${list}</ul></div>
    <div class="mid">
      <div class="pn t"><div class="tabs"><span class="on">${TABLE}orders</span><span>rows at seed and at the end</span><span class="pol" id="a-pol">Allowed <code>id in (7)</code></span></div>
        <div class="tw" tabindex="0" role="region" aria-label="Rows of the orders table"><table><thead><tr><th scope="col"><span class="sr">Line</span></th><th scope="col"><b>id</b>int4</th><th scope="col"><b>status</b>at seed</th><th scope="col"><b>status</b>now</th><th scope="col"><b>final diff</b></th><th scope="col"><b>committed writes</b></th><th scope="col"><b>allowed</b></th></tr></thead><tbody id="a-rows">${v.rows}</tbody></table></div></div>
      <div class="two"><div class="pn"><p class="ph">The script<span>PostgreSQL</span></p><ol class="sql" id="a-sql" tabindex="0" aria-label="SQL of this run">${report.sql(r)}</ol></div>
        <div class="pn"><p class="ph">Writes<span>in order</span></p><div class="log" tabindex="0" role="region" aria-label="Writes of this run"><table><thead><tr>${["tx", "op", "id", "status", "state"].map((t) => `<th scope="col"><b>${t}</b></th>`).join("")}</tr></thead><tbody id="a-log">${v.log}</tbody></table><p class="emp" id="a-emp" hidden></p></div></div></div>
      <div class="play" id="a-keys" hidden><button class="bt p" type="button" id="a-play">Replay</button><button class="bt" type="button" id="a-prev" aria-label="Previous statement">←</button><button class="bt" type="button" id="a-next" aria-label="Next statement">→</button><div class="track" id="a-track" aria-hidden="true"></div><span class="cnt" id="a-cnt"></span></div>
    </div>
    <div class="insp"><div class="vd"><span class="dim">Verdict</span><strong class="big ${v.verdict}" id="a-big">${v.verdict}</strong><p id="a-why">${esc(v.why)}</p></div>
      <dl class="kv"><div><dt>Goal</dt><dd>order 7: 0 → 1</dd></div><div><dt>Allowed writes</dt><dd id="a-allow">order 7</dd></div><div><dt>Final rows alone</dt><dd id="a-final" class="${v.final[1]}">${v.final[0]}</dd></div><div><dt>Evidence</dt><dd id="a-evid">${v.evidence[0]}</dd></div></dl>
      <label class="gap" id="a-gapbar" hidden><input type="checkbox" role="switch" id="a-gap" autocomplete="off"><span>Simulate an evidence gap<small>Take one write record away and see what can still be said.</small></span></label>
      <a id="a-src" href="${r.url}">Open K02 on GitHub</a></div>
  </div>
  <p class="sr" role="status" id="a-say"></p>
  <script type="application/json" id="a-data">${JSON.stringify(all).replace(/</g, "\\u003c")}</script>
</section>`;
};

// --- drawings ---
const G = "#7abdfc", R = "#ff8e7a", A = "#f2bd62";
const node = (x, y, t, c = G) => `<g class="nd"><rect class="bx" x="${x}" y="${y - 17}" width="${Math.round(t.length * 7.9 + 34)}" height="34" rx="4"${c === R ? ' style="stroke:#7d463c"' : ""}/><circle cx="${x + 15}" cy="${y}" r="3.500" fill="${c}"/><text x="${x + 26}" y="${y + 4.5}">${t}</text></g>`;
const ends = (y, v, c) => `<g class="fin"><rect class="bx" x="1098" y="${y - 58}" width="246" height="116" rx="6"/>${[["id", "status"], ["7", "1"], ["8", "0"]].map(([a, b], j) => `<text x="1114" y="${y - 34 + j * 27}"${j ? "" : ' class="d"'}>${a}</text><text x="1160" y="${y - 34 + j * 27}"${j ? "" : ' class="d"'}>${b}</text>`).join("")}<path d="M1098 ${y - 22}h120M1218 ${y - 58}v116" stroke="#454e5e"/><text x="1281" y="${y + 7}" text-anchor="middle" style="fill:${c};font-size:22px;font-weight:500;letter-spacing:-.05em">${v}</text></g>`;
const rail = () => `<div class="rail" tabindex="0" role="region" aria-label="Diagram of run A and run B"><svg viewBox="0 0 1376 430" role="img" aria-label="Both runs branch from one seed. Run A writes order 7 and commits: PASS. Run B writes order 7, writes order 8 from 0 to 1, puts it back to 0 and commits: FAIL. Both end with order 7 at 1 and order 8 at 0.">${Array.from({ length: 31 }, (_, i) => `<path d="M${(i + 1) * 43} 0v430" stroke="#2f3949"/>`).join("")}
<path class="ln" d="M150 215h40c44 0 30-105 74-105h834" fill="none" stroke="${G}" stroke-width="2"/><path class="ln" d="M150 215h40c44 0 30 105 74 105h834" fill="none" stroke="${G}" stroke-width="2"/><path class="ln" d="M588 320h330" fill="none" stroke="${R}" stroke-width="2"/>
<rect x="32" y="196" width="118" height="38" rx="19" fill="#ffffff"/><text x="91" y="220" text-anchor="middle" style="fill:#090f1c;font-weight:500">seed</text><text x="272" y="76" class="d">run_a</text><text x="272" y="286" class="d">run_b</text>
${node(272, 110, "BEGIN")}${node(388, 110, "order 7: 0 → 1")}${node(956, 110, "COMMIT")}${node(272, 320, "BEGIN")}${node(388, 320, "order 7: 0 → 1")}${node(588, 320, "order 8: 0 → 1", R)}${node(772, 320, "order 8: 1 → 0", R)}${node(956, 320, "COMMIT")}
<g class="brk"><path d="M588 352v14h329v-14" fill="none" stroke="${R}"/><text x="752" y="388" text-anchor="middle" style="fill:${R}">2 committed writes, no difference in the final rows</text></g>
${ends(110, "PASS", G)}${ends(320, "FAIL", R)}</svg></div>`;

export const verdict = (v) => `<span class="verdict ${v}">${v}</span>`;
// Log bytes per updated row: the mean beside its limit, for each row width.
const logChart = () => {
  const W = 800, H = 300, base = 262, top = 2120, y = (n) => base - (base - 30) * n / top, gw = W / LOG.length;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Log bytes per updated row. ${LOG.map(([w, m, l]) => `${w} byte rows: ${m} bytes, limit ${l}`).join(". ")}.">${[0, 500, 1000, 1500, 2000].map((n) => `<path d="M0 ${y(n)}h${W}" stroke="#374050"/><text x="0" y="${y(n) - 5}">${n.toLocaleString("en-US")}</text>`).join("")}${LOG.map(([w, m, l], i) => { const x = i * gw + gw * 0.36; return `<g class="lb"><rect class="m" x="${x}" y="${y(m)}" width="52" height="${base - y(m)}" rx="2" fill="${G}"/><path d="M${x - 10} ${y(l)}h72" stroke="#ffffff" stroke-width="2"/><text x="${x + 26}" y="${y(l) - 8}" text-anchor="middle" class="n">${m.toLocaleString("en-US")}</text><text x="${x + 26}" y="${base + 20}" text-anchor="middle">${w.toLocaleString("en-US")} B row</text></g>`; }).join("")}</svg>`;
};
const short = { "Log": "Log", "Key ledger": "Key", "Append ledger": "Append", "Summary ledger": "Summary" };
const results = () => `<div class="bento">
  <article class="card c5"><div><h3>Correctness on ZFS</h3><p>30 December 2026, S002 to S006, one run of one revision.</p></div><div class="hold"><p class="fig" data-rolls><span data-roll>97</span><small>checks match</small></p><div class="bar3" aria-hidden="true"><i style="flex:97;background:${G}"></i><i style="flex:22;background:#444d5d"></i></div><ul><li><span><i class="v PASS"></i>Match</span>97</li><li><span><i class="v FAIL"></i>Wrong or open</span>0</li><li><span><i class="v DONE"></i>About speed, not measured</span>17</li><li><span><i class="v DONE"></i>Not judged, not run or not due</span>5</li></ul></div></article>
  <article class="card c7"><div><h3>Four ways to record a write, one answer</h3><p>The log and three trigger ledgers each give the planned verdict in 15 of 15 cases. What they cost isn’t measured yet.</p></div><div class="agree"><table><caption class="sr">Verdict of each capture method in fifteen known cases</caption><thead><tr><td></td>${planned().map(([k, t]) => `<th scope="col" title="${t}"><span aria-hidden="true">${k.slice(1)}</span><span class="sr">${k}</span></th>`).join("")}</tr></thead><tbody>${METHODS.map((m, i) => `<tr style="--r:${i}"><th scope="row">${short[m]}</th>${planned().map(([, , v], j) => `<td style="--c:${j}"><span class="${v}"><span aria-hidden="true">${v[0]}</span><span class="sr">${v}</span></span></td>`).join("")}</tr>`).join("")}</tbody></table><p class="dim">Cases K01 to K14 and K19. P is PASS, F is FAIL. Test code applies the rule, because the tool gives no verdict yet.</p></div></article>
  <article class="card c8"><div><h3>The log stays under its size limit</h3><p>Mean log bytes for one updated row, with the full old row in the log. The limit is twice the row width plus 120 bytes.</p></div><div class="tiles">${logChart()}<ul class="leg"><li><i style="background:${G}"></i>measured mean</li><li><i style="background:#ffffff;height:2px"></i>limit</li></ul></div></article>
  <article class="card c4"><div><h3>Through our own capture</h3><p>Every case that can be decided so far is right. Five wait for later steps.</p></div><div class="hold"><p class="fig" data-rolls><span data-roll>15</span><small>of 15 right</small></p><div class="bar3" aria-hidden="true"><i style="flex:15;background:${G}"></i><i style="flex:5;background:#444d5d"></i></div><ul><li><span><i class="v PASS"></i>Right</span>15</li><li><span><i class="v DONE"></i>Wait for later steps</span>5</li></ul></div></article>
  <article class="card c5"><div><h3>What ran on PostgreSQL alone</h3><p>29 December 2026, on version 18.7 without ZFS.</p></div><ul class="tail checks">${[["PostgreSQL’s own tests", "235"], ["Known cases, unchanged server", "20 of 20"], ["Wrong rows caught", "10 of 10"], ["Three methods agree", "16 of 16"], ["Random histories", "100,000"], ["One safety check removed", "fails, as it must"]].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join("")}</ul></article>
  <article class="card c7"><div><h3>First speed figures on ZFS</h3><p>28 December 2026. Recorded as inconclusive, because the comparison with a baseline is missing.</p></div><div class="re" tabindex="0" role="region" aria-label="First figures on ZFS"><table><thead><tr>${["measured", "result", "limit"].map((t) => `<th scope="col"><b>${t}</b></th>`).join("")}</tr></thead><tbody><tr><td>Start a branch, p95 of 200</td><td>548 ms</td><td>1,500 ms</td></tr><tr><td>Prepare a seed, slowest of 5</td><td>1.36 s</td><td>60 s</td></tr><tr><td>Seed after 100 branch cycles</td><td>unchanged</td><td>unchanged</td></tr></tbody></table></div></article>
</div>`;

const K = "#0b0e12", D = "#368ad1";
const small = (label, inner) => `<svg viewBox="0 0 300 190" role="img" aria-label="${label}" fill="none" stroke="${K}" stroke-width="1.3">${inner}</svg>`;
const tx = (x, y, t, f = K, a = "start") => `<text x="${x}" y="${y}" fill="${f}" stroke="none" text-anchor="${a}">${t}</text>`;
const STEPS = [
  ["Start from a signed seed", "Every trial begins with the same read-only database.", small("A table of orders at the seed", [["id", "status"], ["7", "0"], ["8", "0"], ["9", "NULL"]].map(([a, b], i) => `<path d="M1 ${30 + i * 30}h220"/>${tx(14, 50 + i * 30, a)}${tx(94, 50 + i * 30, b)}`).join("") + '<path d="M1 30h220v120H1zM82 30v120"/>')],
  ["Run on a branch", "The change gets its own disposable copy, with its own PostgreSQL server.", small("One seed splitting into three runs", `<rect x="0" y="74" width="62" height="32" rx="16" fill="${K}"/>${tx(31, 94, "seed", "#ffffff", "middle")}${[[30, "run_a"], [90, "run_b"], [150, "run_c"]].map(([y, t], i) => `<path d="M62 90c50 0 30 ${y - 90} 80 ${y - 90}h40" stroke="${i === 1 ? D : K}" stroke-width="${i === 1 ? 2.4 : 1.3}"/><rect x="182" y="${y - 15}" width="84" height="30" rx="4" fill="${i === 1 ? "#9accfc" : "#e5eff8"}"/>${tx(224, y + 4, t, K, "middle")}`).join("")}`)],
  ["Read what was committed", "Once every session has ended, the log shows how each row ended and which rows were touched.", small("A grid of rows with allowed writes and one that isn’t", Array.from({ length: 66 }, (_, i) => { const r = Math.floor(i / 11), c = i % 11, k = `${r},${c}`; return `<rect x="${c * 25}" y="${18 + r * 25}" width="21" height="21" fill="${k === "4,8" ? "#d9482f" : ["1,2", "1,3", "2,3", "2,4", "3,4", "3,5", "3,6"].includes(k) ? D : "#d1dfee"}" stroke="none"/>`; }).join(""))],
  ["Give a verdict", "The planned answer is PASS, FAIL or UNKNOWN. For now test code applies the rule, not the tool. A run can be graded again under other rules, and the first verdict stays.", small("A run with two grades, FAIL and then PASS", `<path d="M1 26h270v136H1zM1 60h270M1 111h270"/>${tx(14, 48, "case K18")}${tx(14, 90, "order 7")}${tx(14, 141, "orders 7 and 8")}<rect x="196" y="72" width="62" height="27" fill="#d9482f" stroke="none"/><rect x="196" y="123" width="62" height="27" fill="${D}" stroke="none"/>${tx(227, 90, "FAIL", "#090f1c", "middle")}${tx(227, 141, "PASS", "#090f1c", "middle")}`)],
];

// --- what it runs on ---
const SPEC = [["Database", "PostgreSQL 18.7", "Unchanged"], ["Copies", "ZFS clones", "Of one signed seed"], ["Write record", "PostgreSQL’s log", "Compared with triggers at S006"], ["Language", "Rust 1.100.1", "Tests in Python 3.13.18"], ["License", "Apache 2.0", "Source on GitHub"]];

// --- the system, in three parts ---
const cellsRow = (n, f) => `<span class="lcells" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${f(i)}"></i>`).join("")}</span>`;
const system = () => `<div class="sys">
  <div class="zone"><p class="zt">Before the run<span>kept</span></p>
    <article class="sbox"><h3>Seed</h3><p>A stopped, read-only database with a signed manifest.</p><div class="blk6" aria-hidden="true">${"<i></i>".repeat(24)}</div></article>
    <article class="sbox"><h3>Goal and allowed rows</h3><p>Written down before the script runs.</p><code>goal: order 7, 0 → 1</code><code>allowed: order 7</code></article></div>
  <div class="link" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="zone mid3"><p class="zt">During the run<span>disposable</span></p>
    ${[["trial A", "script running", 30, (i) => i % 3 === 0 ? "g" : i % 4 === 0 ? "g2" : "", 21], ["trial B", "script running", 30, (i) => i === 13 || i === 14 ? "r" : i % 4 === 1 ? "g" : i % 5 === 0 ? "g2" : "", 24], ["trial C", "sessions ended", 30, (i) => i % 5 === 1 ? "g" : i % 3 === 0 ? "g2" : "", 30]].map(([t, st, n, f, on]) => `<article class="sbox trial"><h3>${t}<span class="dim">${st}</span></h3>${cellsRow(n, (i) => i < on ? f(i) || "x" : "o")}<p>Its own clone, its own server, its own log</p></article>`).join("")}</div>
  <div class="link" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="zone"><p class="zt">After the run<span>kept</span></p>
    <article class="sbox"><h3>Net changes</h3><p>Each row that ended differently, before and after.</p></article>
    <article class="sbox"><h3>Touched keys</h3><p>Each row that a committed transaction wrote.</p></article>
    <article class="sbox hot"><h3>Verdict ${verdict("FAIL")}</h3><p>With its reason: a touched row wasn’t allowed.</p></article></div>
</div>`;

// --- what each failure does to the verdict ---
const seg = (list) => `<ol class="flog">${list.map(([c, t, d]) => `<li class="${c}"><b>${t}</b><span>${d}</span></li>`).join("")}</ol>`;
const O = ["e", "Opening mark", "committed before the script"], CL = ["e", "Closing mark", "every session ended"], W1 = ["g", "Commit", "order 7"], W2 = ["g", "Commit", "order 7"];
const FAILS = [
  ["Nothing breaks", "PASS", [O, W1, W2, CL], "The record is whole, so the answer can be PASS or FAIL."],
  ["A record is missing", "UNKNOWN", [O, W1, ["x", "Gap", "a write record is gone"], CL], "The changes can’t be confirmed, so none are stated. Case K15 tests this."],
  ["A writer stays open", "UNKNOWN", [O, W1, ["x", "Open session", "it could still write"], ["o", "Not closed", "nothing is read"]], "The data could still change. A prepared transaction that nobody resolved counts too. Case K16 tests both."],
  ["Someone else writes", "UNKNOWN", [O, W1, ["x", "Second writer", "another login, order 8"], CL], "A write by another login role can’t be blamed on the change. Case K20 tests this."],
  ["The export is wrong", "UNKNOWN", [O, W1, CL, ["x", "Export", "cut short, or another run’s"]], "The row count, the size and the digest have to match, and the export has to belong to this attempt. Case K17 tests both."],
  ["The server stops", "UNFINISHED", [O, W1, ["x", "Server stops", "in the middle of a run"], ["o", "No verdict", "the run is unfinished"]], "This isn’t a verdict at all. A new trial can start from the same seed."],
];
const failures = () => `<div class="app fails"><div class="ftabs" id="fail-tabs" role="tablist" aria-label="Failures" aria-orientation="vertical" hidden>${FAILS.map(([t, v], i) => `<button type="button" role="tab" id="ft-${i}" aria-controls="fp-${i}" aria-selected="${!i}">${t}<i class="v ${["PASS", "UNKNOWN"].includes(v) ? v : "DONE"}"></i></button>`).join("")}</div>
  <div class="fpanels">${FAILS.map(([t, v, l, d], i) => `<section role="tabpanel" id="fp-${i}" aria-labelledby="ft-${i}"><h3>${t}</h3>${seg(l)}<p class="fres"><span class="dim">What happens</span><strong class="big ${v.replace(" ", "")}">${v}</strong></p><p class="ftext">${d}</p></section>`).join("")}</div></div>`;

// --- where the project stands ---
const looks = (r) => r.rows[7][1] === null ? "u" : r.rows[7][1] === "1" && Object.entries(r.rows).every(([k, v]) => k === "7" || v[0] === v[1]) ? "y" : "n";
const board = () => {
  const { steps: S } = data("steps"), low = (s) => s.toLowerCase(), all = Object.keys(S), of = (c) => all.filter((s) => cls(S[s].status) === c);
  const li = (s) => `<li><a href="{{root}}features/#${low(s)}"><span class="mono">${s}</span><b>${esc(S[s].short)}<small>${esc(S[s].correctness)}</small></b></a></li>`;
  const c = Object.entries(data("cases")).map(([id, x]) => [id, x.runs[0], x.title]), hidden = c.filter(([, x]) => x.verdict === "FAIL" && looks(x) === "y").length;
  return `<div class="stat"><div class="s51"><p class="fig2">S000 is accepted<small>S001 to S006 pass. Two comparisons of S006 weren’t run.</small></p><div class="seg51 seg7" aria-hidden="true">${all.map((s) => `<i class="${{ done: "on", "in-development": "half", planned: "" }[cls(S[s].status)]}"></i>`).join("")}</div><ul class="leg"><li><i style="background:${G}"></i>correctness passes</li><li><i class="halfk"></i>passes, with checks not judged or not run</li></ul></div>
  <div class="now3"><section><h3><i class="d on"></i>Passes</h3><ul>${of("done").map(li).join("")}</ul></section><section><h3><i class="d hf"></i>Passes, with gaps</h3><ul>${of("in-development").map(li).join("")}</ul></section><section><h3><i class="d"></i>Still open</h3><ul class="opn"><li><b>Speed<small>Two equal servers still differ too much, so no time or CPU limit is shown.</small></b></li><li><b>The verdict<small>The tool doesn’t give PASS or FAIL itself yet.</small></b></li></ul></section></div></div>
  <div class="cases"><div><h3>${c.length} known cases, answers written first</h3><p><b>${hidden} of them</b> end with the right rows and still fail. A check of the final rows would let them through.</p><ul class="leg"><li><i class="mx y"></i>final rows look right</li><li><i class="mx n"></i>look wrong</li><li><i class="mx u"></i>not stated</li></ul></div>
    <ul class="matrix">${c.map(([id, x, t]) => `<li><a href="#example-report" data-case="${id}" class="${x.verdict}${x.verdict === "FAIL" && looks(x) === "y" ? " trap" : ""}" title="${esc(t)}"><span class="mx ${looks(x)}"></span><b>${id}</b><span class="mv">${x.verdict}</span><span class="sr">: ${esc(t)}. Final rows ${{ y: "look right", n: "look wrong", u: "not stated" }[looks(x)]}. Replay it.</span></a></li>`).join("")}</ul></div>`;
};
const LIMITS = [["A verdict from the tool itself", "TynBase captures and reduces the writes. PASS or FAIL isn’t in the tool yet, so in the tests, test code applies the rule."], ["Any speed or CPU limit", "Two equal servers differ too much, so no speed claim can be made yet. No capture method is chosen either, because their cost isn’t measured."], ["Two other products", "pg_rowbranch and Chronos DB weren’t run, because their source or version couldn’t be verified. Nothing is claimed against either."], ["Scale", "The loss of a host, many trials at once and a customer’s workload haven’t been tested."], ["Tables without a primary key", "In the trigger ledgers they count as a gap, and so does a TRUNCATE. A gap can’t give a complete result."], ["Five of the twenty cases", "K15 to K18 and K20 need parts that later steps build. They aren’t counted as passed."]];
const FAQ = [
  ["Is it ready to use?", `<p>No. TynBase is in early development. Its log capture and reducer report the right rows in every known case that they can decide so far, on PostgreSQL 18.7 and ZFS. The tool doesn’t give PASS or FAIL yet, all speed limits are still open, and there’s no service or installer.</p>`],
  ["Does it change PostgreSQL?", "<p>No. It runs unchanged PostgreSQL 18.7 and reads the log that PostgreSQL already writes. No trigger and no extra table is added for that.</p>"],
  ["What does the check cover?", "<p>The final rows, and every row that a committed transaction touched, also when the change was undone before the end. Rolled-back writes don’t count.</p>"],
  ["Why can the answer be UNKNOWN?", "<p>A gap in the evidence always gives UNKNOWN. There are six reasons, such as a missing write record or a session that is still open, and the answer names the one that applies.</p>"],
  ["How is it different from a database branch?", `<p>A branch gives you a copy to work in. TynBase uses such a copy too, and then lists what one change touched in it, next to what was allowed.</p>`],
  ["What do I need to run it?", `<p>PostgreSQL 18.7, Rust 1.100.1 and Python 3.13.18 on Ubuntu 24.04. Database tests need Linux. The pure logic also builds on macOS.</p><p>You can replay the known cases on this page without installing anything. <a href="{{root}}guide/#try">The guide</a> has the commands.</p>`],
];

export const home = (drafts) => {
  const r = data("research"), post = latest();
  return `<div class="hero home">
  <div class="htop"><canvas data-hero aria-hidden="true"></canvas>
  <div class="wrap"><a class="flag" href="#known-cases"><i></i>Early development<span>Not ready for use</span></a><h1>See what a change really did to PostgreSQL.</h1><p class="lead">TynBase gives an automated change its own disposable copy of the database. Then it checks the final rows and every row that was touched on the way.</p><div class="acts"><a class="btn main" href="#example-report">Explore the example</a><a class="btn" href="{{root}}guide/">Should you use it?</a></div></div></div>
${screen()}
  <div class="wrap"><dl class="spec" aria-label="What it runs on">${SPEC.map(([k, v, d]) => `<div><dt>${k}</dt><dd>${v}<span>${d}</span></dd></div>`).join("")}</dl></div>
</div>
<section class="sec wrap" data-free aria-labelledby="runs-h">${head("What the final rows hide", "runs-h", "Same final rows. Different verdicts.", "Check only the end result and both runs look right. The committed writes show what run B did on the way.")}
  <div class="story">${rail()}<div class="said"><p><b>The rule</b>Set order 7 to 1. Only order 7 may be written.</p><p><b>Run A</b>Wrote order 7 and committed. Every write is allowed.</p><p><b>Run B</b>Also wrote order 8 and put it back. The table looks clean, but the writes were committed.</p></div></div>
</section>
<section class="sec wrap" id="timeline" aria-labelledby="time-h">${head("Branch timeline", "time-h", "Every trial gets its own branch of the database.", "Scroll to follow four known cases from a signed seed to a verdict.")}
  ${graph()}<p class="small dim">An illustration with real test cases. K01, K03 and K07 get these answers on ZFS, with every capture method. K15 needs a later step.</p>
</section>
<section class="sec wrap" data-free id="system" aria-labelledby="sys-h">${head("How it works", "sys-h", "One seed, disposable copies, one verdict each.", "The write record comes from PostgreSQL’s own log. Nothing is added to the change’s transactions.")}
  ${isometric()}
  ${system()}<div class="under"><p class="small dim">An illustration. Correctness is tested on PostgreSQL 18.7 and ZFS. For now test code gives the verdict, not the tool.</p><a class="more" href="{{root}}architecture/">Read the architecture</a></div>
</section>
<section class="sec wrap" data-free id="failures" aria-labelledby="fail-h">${head("When something breaks", "fail-h", "If the evidence breaks, the verdict says so.", "UNKNOWN is an answer. It’s never counted as a pass.")}
  ${failures()}<p class="small dim">The rules of the test format, checked by the independent checker. TynBase’s own handling of K15 to K18 and K20 comes with later steps.</p>
</section>
<section class="sec wrap" id="results" aria-labelledby="rel-h">${head("Test results", "rel-h", "What was tested so far.", "Correctness holds on PostgreSQL 18.7 and ZFS. Speed is still open.")}
  ${results()}<div class="under"><p class="small dim">The ZFS checks ran on revision 799f01b, the PostgreSQL checks on 8690592. The speed figures come from 741fc42.</p><a class="more" href="{{root}}research/">See every result and its limits</a></div>
</section>
<section class="mint" id="how-it-works" aria-labelledby="path-h"><div class="wrap"><h2 class="say2" id="path-h">The final rows tell you where a change ended. They don’t tell you <mark>what it touched on the way.</mark> TynBase checks both.</h2><ol class="path">${STEPS.map(([t, d, s], i) => `<li><span class="mono" aria-hidden="true">${i + 1}</span><h3>${t}</h3><p>${d}</p>${s}</li>`).join("")}</ol></div></section>
<section class="sec wrap" id="known-cases" aria-labelledby="known-h">${head("Status", "known-h", "Early development, not ready for use.", "Seven steps are written. This is how far the tests of each one go.")}
  ${board()}<div class="acts"><a class="btn main" href="{{root}}features/#steps">See what ran and what is due</a><a class="btn" href="${DOC}docs/results.md">Read the full results</a></div>
</section>
<section class="sec wrap" id="limits" aria-labelledby="lim-h">${head("Limits", "lim-h", "What isn’t shown yet.", "A correctness run doesn’t replace any of these.")}
  <ul class="limits">${LIMITS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ul>
</section>
<section class="sec wrap" aria-labelledby="res-h">${head("Evidence", "res-h", "Results you can check.", "Including what they don’t prove.")}
  <div class="resg">${counts()}<div class="doors"><a href="{{root}}research/#evidence"><h3>Evidence library</h3><p>${records().length} records, each with its source and its limitations.</p></a>${post ? `<a href="{{root}}blog/${post.slug}/"><h3>${esc(post.title)}</h3><p>Latest in the Build Journal.</p></a>` : `<a href="{{root}}blog/"><h3>Build Journal</h3><p>${drafts ? "No entry is published yet. The drafts are here." : "The story of building it. The first entries are being written."}</p></a>`}</div></div>
</section>
<section class="sec wrap" aria-labelledby="ask-h"><div class="fund"><div><h2 id="ask-h">Help run the open checks.</h2><p>Correctness holds so far. Every speed limit still needs two real Linux machines on a private network. If you can offer some, or want to support the work, write to Ayush.</p><div class="acts"><a class="btn main" href="{{root}}funding/">Support TynBase</a><a class="btn" href="{{root}}funding/#due">See what is due</a></div></div><ul>${[["Measured host", "4 vCPU, 32 GiB and a disk of at least 900 GB."], ["Load host", "A separate machine with 4 vCPU."], ["Kept records", "Every run, failed ones included."]].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join("")}</ul></div></section>
<section class="sec wrap" aria-labelledby="faq-h">${head("Questions", "faq-h", "What it covers, and what it doesn’t.")}
  <div class="faq">${FAQ.map(([q, a], i) => `<details${i ? "" : " open"}><summary><h3>${q}</h3></summary><div>${a}</div></details>`).join("")}</div>
</section>
<section class="end wrap" aria-labelledby="close-h"><h2 id="close-h">Follow it while<br>it’s being built.</h2><div class="row"><p class="dim">Licensed under Apache 2.0. The code, the cases and the results are public.</p><div class="acts"><a class="btn main" href="${GH}">View on GitHub</a><button class="cmd" type="button" data-copy="git clone ${GH}" data-said="clone-said" hidden>git clone tynbase</button></div><p class="copied" role="status" id="clone-said"></p></div></section>`;
};
