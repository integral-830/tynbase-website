// Should you use it: fit, comparison, compatibility, safety, first run and timing setup.
// Sources, 30 December 2026: README.md, docs/, versions.toml, sql/, crates/, ci/, tools/oracle and bench/profiles of the main repository.
// The other tools are described from their own documentation, linked beside each one.
import { DOC, GH, esc, head, edge } from "../site.mjs";
import { verdict } from "./figures.mjs";
import { gate, layers, timing } from "./guidearts.mjs";
const doc = (p, t) => `<a href="${DOC}${p}">${t}</a>`, code = (t) => `<code>${t}</code>`;
const TOC = [["fit", "Fit"], ["compatibility", "Compatibility"], ["safety", "Safety"], ["try", "Try it"], ["timing", "Timing setup"]];
const sec = (id, title, lead, body) => `<section class="chap" id="${id}" aria-labelledby="${id}-h"><div class="wrap"><header><h2 id="${id}-h">${title}</h2><p>${lead}</p></header>
${body}</div></section>`;
const table = (cap, cols, rows, cls = "") => `<table class="stack ways ${cls}"><caption class="sr">${cap}</caption><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map(([a, ...r]) => `<tr><th scope="row">${a}</th>${r.map((c, i) => `<td data-l="${cols[i + 1]}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

// --- fit: five questions. The answers are shown by the stylesheet, so they work without a script ---
const ASK = [
  ["Do you want to check one automated change at a time?", "TynBase runs one change in a disposable copy. It doesn’t watch a live database."],
  ["Does it matter what the change touched on the way?", "If only the end result matters, a comparison of the final rows is simpler."],
  ["Do you run PostgreSQL 18.7 on Linux?", "That’s the only version that was tested. The copies also need ZFS."],
  ["Is test data enough for now?", "Every run so far used generated data. No document covers a customer’s workload."],
  ["Can you do without a verdict from the tool itself?", "For now, test code gives PASS or FAIL. The tool doesn’t yet."],
];
const fit = () => `<form class="app fitq" aria-label="Five questions"><div class="hd"><b>Is it a fit?</b><button class="bt" type="reset">Clear</button></div>
<ol>${ASK.map(([q, no], i) => `<li><fieldset><legend><span class="mono">${i + 1}</span>${q}</legend><div class="yn"><label><input type="radio" name="q${i}" value="yes" class="y"><span>Yes</span></label><label><input type="radio" name="q${i}" value="no" class="n"><span>No</span></label></div></fieldset><p class="why">${no}</p></li>`).join("")}</ol>
<div class="fitr" role="status"><p class="r0"><b>Five short questions</b>Answer them to see where TynBase stands today.</p><p class="r1"><b>Worth a try</b>Start with the twenty known cases, on a spare machine. It isn’t ready for real use. <a href="#try">Go to the commands</a></p><p class="r2"><b>Not yet</b>The reason is under each question you answered with no.</p></div></form>`;
const list = (t, cls, rows) => `<div class="${cls}"><h3>${t}</h3><ul>${rows.map((r) => `<li><span>${r}</span></li>`).join("")}</ul></div>`;

const step = (n, t, d, c, id) => `<li><div class="tn"><span class="mono">${n}</span><h3>${t}</h3><p>${d}</p></div><div class="tcmd"><pre><code>${esc(c)}</code></pre><button class="bt" type="button" data-copy="${esc(c)}" data-said="${id}" aria-label="Copy: ${t}" hidden>Copy</button><span class="sr" role="status" id="${id}"></span></div></li>`;
const CASES = Array.from({ length: 20 }, (_, i) => `k${String(i + 1).padStart(2, "0")}`);

export const guide = () => ({
  title: "Should you use TynBase? | Fit and compatibility",
  description: "When TynBase fits and when it doesn’t, what it runs on, what it assumes, and how to try it.",
  body: `<section class="hero lite"><canvas data-pixels="gate" aria-hidden="true"></canvas><div class="wrap">
  <div class="say"><p class="tag">Guide</p><h1>Should you use it? Find out in five minutes.</h1>
    <p class="lead">What TynBase is for, what it runs on, and how to try it. It’s in early development and not ready for real use.</p>
    <div class="acts"><a class="btn main" href="#try">Try it yourself</a><a class="btn" href="#compatibility">What it works with</a></div></div>
</div></section>
<div class="withnav">
${edge(TOC)}
${sec("fit", "When to use it, and when not", "TynBase answers one question: what did this change really do to the database?", `<div class="fitw">${fit()}
<div class="touch fitl">${list("A good fit", "yes", ["A script or an agent changes data, and only some rows may be touched", "A change that was undone before the end still counts for you", "You can run it on a copy first", "You want UNKNOWN, not a guess, when part of the evidence is missing"])}${list("Not a fit", "no", ["You want to block a bad write. A plain trigger can do that", "You want to watch a live database", "You want a hosted service. There’s no service and no installer", "You need many trials at once, or a proven speed. Neither is tested"])}</div></div>`)}
${sec("compatibility", "What it works with", "One version of everything, so that a result can be repeated.", `<div class="half cpw">${gate()}
<div><dl class="spec2">${[["Database", "PostgreSQL 18.7, unchanged"], ["System", "Ubuntu 24.04 on amd64. The pure logic also builds on macOS"], ["Copies", "ZFS 2.4.5. The twenty cases don’t need it"], ["Tools", "Rust 1.100.1 and Python 3.13.18"], ["Tables", "Each one needs a primary key"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl><p class="after">${doc("versions.toml", "Every version, with its checksum")}.</p></div></div>
<h3 class="mid">What stops a result</h3>
${table("What stops a result", ["When this happens", "TynBase does this"], [["A row changes in a table without a primary key", "It returns no facts at all"], [`${code("TRUNCATE")}`, "It returns no facts at all"], ["A table’s columns change during the run", "It returns no facts at all"], ["The script stops with an SQL error", "The run is unfinished. There’s no verdict"], ["A session or a prepared transaction stays open", "It doesn’t write the closing mark"]], "two2")}
<h3 class="mid">Limits in today’s code</h3>
<ul class="lims">${[["64 MiB", "of log output in one read"], ["1,000,000", "log messages in one read"], ["512 MiB", "of memory counted by the reducer"], ["50", "connections for the agent"], ["30 s", "for a branch to start"]].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ul>
<p class="after">Above a limit, the read is incomplete and gives no result. The first three come from <a href="${GH}/blob/799f01b5ad925dde690e5bcf6f767a1caced08ce/crates/tyn-cli/src/cell.rs">the capture command</a> and <a href="${GH}/blob/799f01b5ad925dde690e5bcf6f767a1caced08ce/crates/tyn-core/src/lib.rs">the reducer</a>.</p>`)}
${sec("safety", "What it protects, and what it trusts", "Every check stands on something. Here is what that is.", `<div class="half">${layers()}
<div class="touch">${list("Kept away from the agent", "yes", ["The seed. It’s read-only, and the agent only gets a copy", "The two marks. It can’t write one, or see their secret number", "The tables themselves. It may change rows, not columns or triggers", "Other databases, large objects and network connections"])}${list("Not covered", "no", ["A broken host, or an administrator who means harm", "A leaked signing key", "Reads. A change that only looks at data leaves no trace in the log", "The loss of a host. It hasn’t been tested"])}</div></div>
<div class="facts3"><div><h3>Is your live database touched?</h3><p>TynBase builds its own copy from data that you load. Nothing in it connects to a live database, and every run so far used generated data.</p></div><div><h3>The evidence holds real rows</h3><p>The log keeps the full old and new row of each change. Guard the saved evidence as well as you guard the database.</p></div><div><h3>Test hosts aren’t hardened</h3><p>The connection between the two timing machines isn’t encrypted. The documentation allows only generated data there.</p></div></div>
<p class="after"><a href="{{root}}architecture/#security">What the agent can reach, right by right</a>, and ${doc("docs/seed.md", "what a seed build refuses")}.</p>`)}
${sec("try", "Try it yourself", "Run the twenty known cases on a new, empty PostgreSQL server. You need a spare Ubuntu 24.04 machine, but no ZFS.", `<div class="tryw"><ol class="trys">
${step(1, "Get the tested version", "The revision that the results of 30 December come from.", `git clone ${GH}\ncd tynbase\ngit checkout 799f01b`, "say-1")}
${step(2, "Install the fixed versions", "It uses sudo to install PostgreSQL 18.7, and checks every download first. So use a machine that you can throw away.", `python3 ci/install_pins.py\nexport PATH="$PWD/target/pins/python/bin:$PATH"`, "say-2")}
${step(3, "Run one case", "It starts a server, runs the case and removes the server again.", "python3 ci/with_postgres.py python3 tools/oracle/check.py k02", "say-3")}
${step(4, "Run all twenty", "Each case is compared with the answer that was written first.", "python3 ci/with_postgres.py python3 tools/oracle/check.py all", "say-4")}
${step(5, "Give it a damaged script", "Both writes to order 8 are missing. The check has to refuse it, with exit code 1.", "python3 ci/with_postgres.py python3 tools/oracle/check.py audit k02 --script fixtures/kcases/broken/k02.sql", "say-5")}</ol>
<figure class="app term moves"><div class="hd"><b>What you should see</b><span class="dim">Steps 3 and 4, shortened</span></div><div class="tb"><p class="c">check.py k02</p><p style="--i:0">with_postgres: PostgreSQL 18.7</p><p class="j" style="--i:2">{"tool": "tyn-oracle/1", "case": "K02", <b>"status": "match"</b>, "runs": [{"id": "main", <b class="f">"verdict": "FAIL"</b>, "reason": "key_not_allowed"}], …}</p><p class="c" style="--i:5">check.py all</p><ol>${CASES.map((c, i) => `<li style="--i:${7 + i}">${c} <b>match</b></li>`).join("")}</ol><p class="j" style="--i:29">{"tool": "tyn-oracle/1", "case": "all", <b>"status": "match"</b>, …}</p></div><figcaption>${verdict("FAIL")} is right for K02, because order 8 wasn’t allowed. ${code("match")} means that the checker saw what the record says.</figcaption></figure></div>
<p class="after">These commands test the cases and the independent checker. Copies, the log and the reducer need Linux with ZFS. ${doc("docs/testing.md#commands", "Every command and option")}, and ${doc("docs/host.md", "how to set up the machines")}.</p>`)}
${sec("timing", "Repeat the timing", "This is the December calibration setup. January branch measurements used a different host and disposable clones with sync disabled.", `<div class="half">${timing()}
<div>${table("The machines", ["Part", "Setup"], [["Measured host", "At least 4 vCPU and 32 GiB, with a data disk of 900 GB or more"], ["Load host", "A second machine with 4 vCPU, on the same private network"], ["Data", "One table of 1 GiB, always made from seed number 20260926"], ["Load", "500 requests a second. One that’s a second late is skipped and counted"], ["Kept", "Raw samples, settings and host facts of every run, failed ones too"]], "two2")}</div></div>
<div class="half mid2"><div><h3 class="mid">PostgreSQL and ZFS settings</h3>${table("PostgreSQL and ZFS settings", ["Setting", "Value"], [["PostgreSQL", "Stock settings, with <code>max_prepared_transactions=4</code>"], ["With " + code("--tuned"), "<code>shared_buffers=2GB</code>, <code>huge_pages=on</code>, <code>max_wal_size=16GB</code>, <code>checkpoint_timeout=1h</code>"], ["Never changed", "<code>fsync</code>, <code>synchronous_commit</code>, <code>full_page_writes</code> and data checksums"], ["ZFS dataset", "<code>recordsize=16K</code>, <code>compression=lz4</code>, <code>sync=standard</code>"], ["CPU", "Sleep states held off on both machines"]], "two2")}</div>
<div><h3 class="mid">A fair benchmark, checked against our own</h3><ul class="fair">${[["y", "Hardware, versions and settings are published"], ["y", "The source, the data and the queries are public"], ["y", "Results are checked for correctness before they’re timed"], ["y", "Intervals are given, not only averages"], ["h", "Selected January samples are public. Raw logs remain private."], ["n", "Repeatability of tail latency is still open"], ["n", "Other systems, tuned with equal care. None was timed"]].map(([k, t]) => `<li class="${k}"><i aria-hidden="true"></i><span><span class="sr">${{ y: "Done: ", h: "Partly: ", n: "Open: " }[k]}</span>${t}</span></li>`).join("")}</ul><p class="after">The list follows <a href="https://ir.cwi.nl/pub/27862">Fair Benchmarking Considered Difficult</a>, a paper by Raasveldt and others.</p></div></div>
<p class="after">${doc("docs/host.md", "Every setting and why it’s there")}, and <a href="{{root}}research/#measurements">January results and downloadable samples</a>.</p>`)}
</div>
<section class="end wrap" aria-labelledby="gc-h"><h2 id="gc-h">Still unsure?<br>Watch one run.</h2><div class="row"><p class="dim">Replay a known case in the browser. Nothing to install.</p><div class="acts"><a class="btn main" href="{{root}}#example-report">Explore the example</a><a class="btn" href="{{root}}research/">See the results</a></div></div></section>`,
});
