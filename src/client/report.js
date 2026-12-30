// What the report screen shows, worked out from a case's own SQL.
// The build uses this for the page without scripts, and the browser uses it for the replay.
const KEYS = ["7", "8", "9", "10"], SEED = { 7: "0", 8: "0", 9: "NULL" };
const GAP = "Evidence incomplete. Cannot verify which rows were written.";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const paint = (l) => /^\s*--/.test(l) ? `<span class="c">${esc(l)}</span>` : l.replace(/&|<|>/g, esc).replace(/('[^']*')|\b(BEGIN|COMMIT|ROLLBACK|TO|SAVEPOINT|UPDATE|SET|WHERE|INSERT|INTO|VALUES|DELETE|FROM|ON|CONFLICT|DO|NOTHING|SELECT|PREPARE|TRANSACTION|NULL)\b|\b(\d+)\b/g, (m, s, k, n) => s ? `<span class="s">${s}</span>` : k ? `<span class="k">${k}</span>` : `<span class="n">${n}</span>`);

// A small interpreter for the statements these scripts use.
const trace = (r) => {
  const rows = { ...SEED }, log = [], out = []; let tx = 0, open = false, saves = [], stop = false;
  const get = (k) => rows[k] ?? "none", put = (k, v) => { if (v === "none") delete rows[k]; else rows[k] = v; };
  const write = (op, k, a, b) => log.push({ tx: tx || 1, op, k, a, b, s: open ? "open" : "done" });
  const back = (n) => { for (let i = log.length - 1; i >= n; i--) if (log[i].s === "open") { const e = log[i]; e.s = "back"; if (e.op === "MOVE") put(e.k[1], "none"); put(e.k[0], e.a); } };
  r.sql.split("\n").forEach((text, line) => {
    const s = text.trim(); let m;
    if (!s || s.startsWith("--") || stop) return;
    if (!open && !/^(BEGIN|SELECT|COMMIT|ROLLBACK)/.test(s)) tx++;
    if (s === "BEGIN;") { open = true; tx++; saves = []; }
    else if (s === "COMMIT;") { for (const e of log) if (e.s === "open") e.s = "done"; open = false; }
    else if (s === "ROLLBACK;") { back(0); open = false; }
    else if (/^SAVEPOINT/.test(s)) saves.push(log.length);
    else if (/^ROLLBACK TO/.test(s)) back(saves.pop());
    else if (/^PREPARE/.test(s)) { for (const e of log) if (e.s === "open") e.s = "prep"; }
    else if (/pg_sleep/.test(s)) stop = r.id === "K13"; // the client gives up here
    else if ((m = s.match(/SET status = (\w+) WHERE id = (\d+)/))) { if (rows[m[2]] !== undefined) { const a = get(m[2]), b = m[1] === "status" ? a : m[1]; put(m[2], b); write("UPDATE", [m[2]], a, b); } }
    else if ((m = s.match(/SET id = (\d+) WHERE id = (\d+)/))) { const a = get(m[2]); put(m[2], "none"); put(m[1], a); write("MOVE", [m[2], m[1]], a, a); }
    else if ((m = s.match(/VALUES \((\d+), (\w+)/))) { if (rows[m[1]] === undefined) { put(m[1], m[2]); write("INSERT", [m[1]], "none", m[2]); } }
    else if ((m = s.match(/DELETE FROM orders WHERE id = (\d+)/))) { const a = get(m[1]); put(m[1], "none"); write("DELETE", [m[1]], a, "none"); }
    else throw new Error(`${r.id}: can't replay "${s}"`);
    out.push({ line, rows: { ...rows }, log: log.map((e) => ({ ...e })) });
  });
  return out;
};

const cell = (v) => v === "none" ? "<i>no row</i>" : v === "NULL" ? "<i>NULL</i>" : v;
const WORD = { done: ["committed", "chg"], open: ["open", "maybe"], prep: ["prepared", "maybe"], back: ["rolled back", ""] };
// The screen after step i of run r. gap: one write record is taken away.
const view = (r, i, gap) => {
  const steps = r.steps || (r.steps = trace(r)), end = i === steps.length, st = i ? steps[i - 1] : { rows: SEED, log: [], line: -1 };
  const lost = end && (gap || r.verdict === "UNKNOWN"), cut = end && (gap || r.id === "K15"), unread = end && r.rows[7][1] === null;
  const verdict = !end ? "" : gap ? "UNKNOWN" : r.verdict, ok = (k) => r.allowed.includes(k), out = (e) => e.s === "done" && e.k.some((k) => !ok(k));
  const rows = KEYS.map((k, n) => {
    const a = r.rows[k][0], b = st.rows[k] ?? "none", mine = st.log.filter((e) => e.k.includes(k));
    const done = mine.filter((e) => e.s === "done").length, wait = mine.some((e) => e.s === "open" || e.s === "prep");
    const cls = done && !lost ? (ok(k) ? "ok" : "hit") : "";
    return `<tr class="${cls}"><td class="n">${n + 1}</td><td>${k}</td><td>${cell(a)}</td><td class="cell" data-key="${k}|${b}|${mine.length}">${unread ? "<i>not read</i>" : cell(b)}</td><td>${unread ? "<i>not read</i>" : a === b ? "<i>same as seed</i>" : `<span class="chg">${a} → ${b}</span>`}</td><td class="${lost ? "maybe" : done ? (ok(k) ? "chg" : "out") : wait ? "maybe" : ""}">${lost ? "can’t confirm" : done || (wait ? "open" : 0)}</td><td>${ok(k) ? "allowed" : done && !lost ? '<span class="out">not allowed</span>' : "<i>not allowed</i>"}</td></tr>`;
  }).join("");
  const log = st.log.map((e, n) => cut && n === st.log.length - 1 ? `<tr class="gone"><td>${e.tx}</td><td colspan="4">This record is missing</td></tr>`
    : `<tr class="${e.s === "back" ? "back" : ""}"><td>${e.tx}</td><td>${e.op === "MOVE" ? "UPDATE" : e.op}</td><td>${e.k.join(" → ")}</td><td>${cell(e.a)} → ${cell(e.b)}</td><td class="${lost ? "maybe" : out(e) ? "out" : WORD[e.s][1]}">${WORD[e.s][0]}</td></tr>`).join("");
  const looks = r.rows[7][1] === "1" && KEYS.every((k) => k === "7" || r.rows[k][0] === r.rows[k][1]), last = steps.at(-1).log;
  const track = steps.map((s, n) => {
    const was = n ? steps[n - 1].log.length : 0, add = s.log.length > was ? last[s.log.length - 1] : null;
    return `<i class="${n >= i ? "" : lost && n === steps.length - 1 ? "u" : add && out(add) ? "b" : "d"}"></i>`;
  }).join("");
  return {
    end, verdict, rows, log, track, line: st.line, count: `${i} of ${steps.length}`,
    why: !end ? "The verdict comes after the run has ended and its evidence is read." : gap ? GAP : r.why + (r.how ? " " + r.how : ""),
    final: !end ? ["…", "dim"] : unread ? ["Not read", "dim"] : looks ? ["Looks right", "chg"] : ["Looks wrong", "out"],
    evidence: !end ? ["…", "dim"] : lost ? ["Incomplete", "maybe"] : ["Complete", ""],
  };
};
const sql = (r) => r.sql.split("\n").map((l) => `<li><code>${paint(l) || " "}</code></li>`).join("");
export { trace, view, sql, esc, KEYS, GAP };
