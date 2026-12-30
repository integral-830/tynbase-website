// The smaller drawings of the architecture page. Each one is complete without the script.
// Sources: docs/seed.md, docs/testing.md, sql/seed/setup.sql, sql/worker/roles.sql, crates/*/Cargo.toml and fixtures/kcases of the main repository.
import { DOC, GH, REV, esc } from "../site.mjs";
import { data } from "../content.mjs";
const S = (d, cls = "") => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"${cls ? ` class="${cls}"` : ""}/></svg>`;

// --- how a seed is built: nine stations on one line, and the manifest is the last ---
const BUILD = [
  ["Dataset", "A new ZFS dataset with 16 KiB records and lz4."],
  ["Server", "PostgreSQL starts with data checksums, on a private socket only."],
  ["Load", "Your own command creates the database and fills it."],
  ["Check", "Risky functions, extensions and hidden settings are refused."],
  ["Rights", "Tables get an owner that can’t log in. The agent may only read and write rows."],
  ["Freeze", "Every page is frozen, and a table file has to use 16 KiB blocks."],
  ["Slot", "The log slot <code>tyn_ev</code> is created. Every branch starts reading there."],
  ["Snapshot", "The server shuts down cleanly. Then <code>@seed</code> is taken and the dataset becomes read-only."],
  ["Manifest", "Written last, with five digests, and signed."],
];
export const buildline = () => `<figure class="app viz bline moves"><div class="hd"><b>Building a seed</b><span class="dim">tynbase seed build</span></div><ol>${BUILD.map(([t, p], i) => `<li style="--i:${i}"><i aria-hidden="true"></i><h4>${t}</h4><p>${p}</p></li>`).join("")}</ol><figcaption>A build that stops at any of the first eight leaves no manifest. Without a manifest, nothing is a seed.</figcaption></figure>`;

// --- when a branch is ready: messages between three parties ---
const MSG = [
  [0, 1, "Start once, on a private socket", ""],
  [1, 0, "Ready for connections", "back"],
  [0, 1, "Same system ID? Slot at the start? Roles unchanged?", "ask"],
  [0, 1, "The agent may log in now", ""],
  [2, 1, "Write one row and commit", ""],
  [2, 1, "New session: is the row there?", "ask"],
  [1, 2, "Found", "back"],
  [0, 0, "Ready", "done"],
];
export const sequence = () => `<figure class="app viz seqf moves"><div class="hd"><b>When a branch is ready</b><span class="dim">At most 30 seconds</span></div><div class="seqb"><ul class="seqw" aria-hidden="true"><li>Controller</li><li>PostgreSQL</li><li>Agent</li></ul><ol>${MSG.map(([a, b, t, c], i) => `<li class="m${Math.min(a, b)}${Math.max(a, b)} ${b < a ? "left" : ""} ${c}" style="--i:${i}"><span class="sr">${["Controller", "PostgreSQL", "Agent"][a]}${a === b ? "" : ` to ${["controller", "PostgreSQL", "agent"][b]}`}: </span><p>${t}</p>${a === b ? "" : '<i aria-hidden="true"></i>'}</li>`).join("")}</ol></div><figcaption>One wrong answer ends the attempt, and its clone is destroyed.</figcaption></figure>`;

// --- the reducer, fed with one record after another ---
const FOLD = [
  { k: "K02", n: "Order 8 was changed and put back. Its first and last state are the same, but it was touched.", f: [["Begin", "one transaction", []], ["Update", "order 7: 0 → 1", [[7, "0", "1"]], "g"], ["Update", "order 8: 0 → 1", [[8, "0", "1"]], "r"], ["Update", "order 8: 1 → 0", [[8, "1", "0"]], "r"], ["Commit", "end of transaction", []]] },
  { k: "K05", n: "Order 10 was inserted and deleted again. It’s missing before and after, and it was still touched.", f: [["Begin", "one transaction", []], ["Update", "order 7: 0 → 1", [[7, "0", "1"]], "g"], ["Insert", "order 10: NULL", [[10, "none", "NULL"]], "r"], ["Delete", "order 10", [[10, "NULL", "none"]], "r"], ["Commit", "end of transaction", []]] },
  { k: "K11", n: "Order 8 was moved to 10 and back. A move counts for both keys.", f: [["Begin", "one transaction", []], ["Update", "order 7: 0 → 1", [[7, "0", "1"]], "g"], ["Update", "order 8 becomes 10", [[8, "0", "none"], [10, "none", "0"]], "r"], ["Update", "order 10 becomes 8", [[10, "0", "none"], [8, "none", "0"]], "r"], ["Commit", "end of transaction", []]] },
  { k: "K07", n: "A first transaction changed order 8 and was rolled back. The log reader leaves it out, so order 8 wasn’t touched.", f: [["Begin", "second transaction", []], ["Update", "order 7: 0 → 1", [[7, "0", "1"]], "g"], ["Commit", "end of transaction", []]] },
];
const folded = FOLD[0], json = JSON.stringify(FOLD).replace(/</g, "\\u003c");
export const fold = () => `<figure class="app viz foldf" id="fold"><div class="hd"><b>The reducer</b><fieldset class="seg"><legend class="sr">Case</legend>${FOLD.map((f, i) => `<label><input type="radio" name="fold-c" value="${i}"${i ? "" : " checked"}><span>${f.k}</span></label>`).join("")}</fieldset></div>
<div class="foldb"><div><h4>Records from the log</h4><ol id="fold-rec">${folded.f.map(([a, b, , k]) => `<li class="${k || ""}"><b>${a}</b><span>${b}</span></li>`).join("")}</ol></div>
<div><h4>First and last state of each row</h4><table><caption class="sr">First and last state of each touched row</caption><thead><tr><th scope="col">Row</th><th scope="col">First</th><th scope="col">Last</th><th scope="col">Result</th></tr></thead><tbody id="fold-rows"><tr><th scope="row">order 7</th><td>0</td><td>1</td><td><span class="diff">changed</span></td></tr><tr><th scope="row">order 8</th><td>0</td><td>0</td><td><span class="same">touched, put back</span></td></tr></tbody></table><p id="fold-note">${folded.n}</p></div></div>
<div class="foldk" id="fold-keys" hidden><button type="button" id="fold-play">Play</button><input type="range" id="fold-at" min="0" max="5" value="5" step="1" aria-label="Record"><span class="mono" id="fold-cnt">5 of 5</span></div><p class="sr" id="fold-said" aria-live="polite"></p>
<script type="application/json" id="fold-data">${json}</script><figcaption>The statements are public test cases. The OPEN and SEAL marks aren’t shown here.</figcaption></figure>`;

// --- the nine rules. The reason of each case is taken from its record in the main repository ---
const RULES = [
  ["UNKNOWN", "writer_active", "A session that can write is still open at the end"],
  ["UNKNOWN", "prepared_transaction", "A prepared transaction is unresolved"],
  ["UNKNOWN", "extra_writer", "Another login role wrote to the table"],
  ["UNKNOWN", "wal_unavailable", "Part of the write record is missing"],
  ["UNKNOWN", "export_foreign", "The export belongs to another attempt"],
  ["UNKNOWN", "export_incomplete", "The export’s row count, size or digest is different from what it declares"],
  ["FAIL", "key_not_allowed", "A touched row isn’t in the allowed list"],
  ["FAIL", "goal_not_met", "The final changes differ from the goal"],
  ["PASS", "", "None of the above"],
];
const HIT = { K01: 8, K02: 6, K03: 6, K04: 6, K05: 6, K06: 8, K07: 8, K08: 8, K09: 8, K10: 6, K11: 6, K12: 6, K13: 7, K14: 8, K15: 3, "K16 open": 0, "K16 prepared": 1, "K17 partial": 5, "K17 foreign": 4, K18: 8, K19: 7, K20: 2 };
export const rules = () => {
  const c = data("cases");
  for (const [k, r] of Object.entries(HIT)) if (!c[k.slice(0, 3)].runs.some((x) => x.verdict === RULES[r][0])) throw new Error(`${k} has another verdict in its record`);
  return `<figure class="app viz rulesf" id="rules"><div class="hd"><b>Verdict</b><span class="dim">The first rule that applies wins</span></div>
<div class="rc" role="group" aria-label="Try a known case" hidden>${Object.entries(HIT).map(([k, r]) => `<button type="button" data-k="${k}" data-r="${r}" data-v="${RULES[r][0]}" data-t="${RULES[r][0]}" data-w="${esc(c[k.slice(0, 3)].title)}."><i class="v ${RULES[r][0]}" aria-hidden="true"></i>${k}<span class="sr">, ${RULES[r][0]}</span></button>`).join("")}</div>
<div class="rb"><ol>${RULES.map(([v, r, w], i) => `<li class="${v}"><span class="mono">${i + 1}</span><p>${w}${r ? `<code>${r}</code>` : ""}</p><span class="verdict ${v}">${v}</span></li>`).join("")}</ol><div class="rout FAIL" id="rules-out" aria-live="polite"><p class="mono">K02</p><p><b>FAIL</b></p><p class="dim">${esc(c.K02.title)}.</p></div></div>
<figcaption>A server that stops during a run gives no verdict at all. The run is unfinished.</figcaption></figure>`;
};

// --- what the agent can reach ---
const REACH = [
  [1, "Rows in its own branch", "Read, insert, update and delete"],
  [1, "A scratch schema", "It may create its own objects there"],
  [0, "The tables themselves", "They belong to a role that can’t log in"],
  [0, "The OPEN and SEAL marks", "The function that writes them is revoked"],
  [0, "Other databases and schemas", "No right to connect or create"],
  [0, "Large objects", "The right to create them is revoked"],
  [0, "Other servers", "dblink and foreign data wrappers stop the seed build"],
  [0, "More rights", "No superuser, role or replication rights"],
];
export const reach = () => `<figure class="app viz reachf moves"><div class="hd"><b>What the agent can reach</b><span class="dim">Inside one branch</span></div><div class="reachb"><div class="agentb"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 10h32v28H8z"/><path class="g" d="M15 19l5 5-5 5M24 30h9"/></svg><h4>Agent</h4><p class="mono">tyn_agent</p></div><ul>${REACH.map(([ok, t, w], i) => `<li class="${ok ? "yes" : "no"}" style="--i:${i}"><span class="wirex" aria-hidden="true"><i></i></span><div><h4>${t}</h4><p><span class="sr">${ok ? "Allowed: " : "Blocked: "}</span>${w}</p></div></li>`).join("")}</ul></div><figcaption><span class="lg own">allowed</span><span class="lg wall">stopped</span><span>Set in the seed, so every branch starts with it</span></figcaption></figure>`;

// --- the code ---
const tree = (p, t) => `<a href="${GH}/tree/${REV}/${p}">${t}</a>`;
export const codemap = () => `<figure class="app viz codef moves"><div class="hd"><b>The code</b><span class="dim">Rust and Python</span></div><div class="codeb">
<div class="cstack"><div class="cb"><h4><code>tynbase</code></h4><p>Builds and verifies seeds. Runs a trial and captures it.</p>${tree("crates/tyn-cli", "tyn-cli")}</div><span class="dn" aria-hidden="true"><i></i></span><div class="cb"><h4>Host part</h4><p>ZFS clones, PostgreSQL processes and the reading of the log.</p>${tree("crates/tyn-cell", "tyn-cell")}</div><span class="dn" aria-hidden="true"><i></i></span><div class="cb pure"><h4>Pure logic</h4><p>Manifest, decoder and reducer. It reads no file and opens no connection, so it can be tested with random histories.</p>${tree("crates/tyn-core", "tyn-core")}</div></div>
<div class="calone"><div class="cb"><h4><code>check.py</code></h4><p>Runs the twenty cases on an unchanged server. It’s written in Python and uses none of the Rust code.</p>${tree("tools/oracle", "tools/oracle")}</div><div class="cb"><h4><code>tynbase-bench</code></h4><p>Times two builds in turn, saves raw samples and compares them.</p>${tree("crates/tyn-bench", "tyn-bench")}</div><div class="cb"><h4>SQL</h4><p>Plain files for the seed, the start checks, the marks and the trigger ledgers.</p>${tree("sql", "sql")}</div></div></div>
<figcaption>Arrows show what uses what. The SQL files are built into the host part.</figcaption></figure>`;
