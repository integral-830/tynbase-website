import { DOC, esc } from "../site.mjs";
// What the report screen shows, worked out from a case's own SQL.
// The build uses this for the page without scripts, and the browser uses it for the replay.
const KEYS = ["7", "8", "9", "10"], SEED = { 7: "0", 8: "0", 9: "NULL" };
const GAP = "Evidence incomplete. Cannot verify which rows were written.";

export function caseUrl(id) {
  if (typeof id !== "string" || !/^K[0-9]{2}$/.test(id)) throw new Error("Invalid case ID");
  return DOC + "fixtures/kcases/" + id.toLowerCase() + ".json";
}

// The build serializes only elements constructed here. The browser supplies
// document-backed elements instead, so it never parses strings as HTML.
class Markup {
  constructor(html) { this.html = html; }
}
const serialize = (child) => child instanceof Markup ? child.html : esc(child);
const html = (tag, attrs, ...children) => {
  const attributes = Object.entries(attrs).map(([name, value]) => ` ${name}="${esc(value)}"`).join("");
  return new Markup(`<${tag}${attributes}>${children.map(serialize).join("")}</${tag}>`);
};
const output = (nodes, el) => el === html ? nodes.map(serialize).join("") : nodes;

const paint = (line, el) => {
  if (/^\s*--/.test(line)) return [el("span", { class: "c" }, line)];
  const tokens = /('[^']*')|\b(BEGIN|COMMIT|ROLLBACK|TO|SAVEPOINT|UPDATE|SET|WHERE|INSERT|INTO|VALUES|DELETE|FROM|ON|CONFLICT|DO|NOTHING|SELECT|PREPARE|TRANSACTION|NULL)\b|\b(\d+)\b/g;
  const nodes = [];
  let pos = 0;
  for (const token of line.matchAll(tokens)) {
    nodes.push(line.slice(pos, token.index), el("span", { class: token[1] ? "s" : token[2] ? "k" : "n" }, token[0]));
    pos = token.index + token[0].length;
  }
  nodes.push(line.slice(pos));
  return nodes;
};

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

const WORD = { done: ["committed", "chg"], open: ["open", "maybe"], prep: ["prepared", "maybe"], back: ["rolled back", ""] };
// The screen after step i of run r. gap: one write record is taken away.
const view = (r, i, gap, el = html) => {
  const note = (text) => el("i", {}, text);
  const cell = (v) => v === "none" ? note("no row") : v === "NULL" ? note("NULL") : v;
  const td = (...children) => el("td", {}, ...children);
  const steps = r.steps || (r.steps = trace(r)), end = i === steps.length, st = i ? steps[i - 1] : { rows: SEED, log: [], line: -1 };
  const lost = end && (gap || r.verdict === "UNKNOWN"), cut = end && (gap || r.id === "K15"), unread = end && r.rows[7][1] === null;
  const verdict = !end ? "" : gap ? "UNKNOWN" : r.verdict, ok = (k) => r.allowed.includes(k), out = (e) => e.s === "done" && e.k.some((k) => !ok(k));
  const rows = KEYS.map((k, n) => {
    const a = r.rows[k][0], b = st.rows[k] ?? "none", mine = st.log.filter((e) => e.k.includes(k));
    const done = mine.filter((e) => e.s === "done").length, wait = mine.some((e) => e.s === "open" || e.s === "prep");
    const cls = done && !lost ? (ok(k) ? "ok" : "hit") : "";
    const change = unread ? note("not read") : a === b ? note("same as seed") : el("span", { class: "chg" }, a, " → ", b);
    const writes = lost ? "maybe" : done ? (ok(k) ? "chg" : "out") : wait ? "maybe" : "";
    return el("tr", { class: cls },
      el("td", { class: "n" }, n + 1), td(k), td(cell(a)),
      el("td", { class: "cell", "data-key": `${k}|${b}|${mine.length}` }, unread ? note("not read") : cell(b)),
      td(change), el("td", { class: writes }, lost ? "can’t confirm" : done || (wait ? "open" : 0)),
      td(ok(k) ? "allowed" : done && !lost ? el("span", { class: "out" }, "not allowed") : note("not allowed")));
  });
  const log = st.log.map((e, n) => {
    if (cut && n === st.log.length - 1)
      return el("tr", { class: "gone" }, td(e.tx), el("td", { colspan: 4 }, "This record is missing"));
    return el("tr", { class: e.s === "back" ? "back" : "" },
      td(e.tx), td(e.op === "MOVE" ? "UPDATE" : e.op), td(e.k.join(" → ")),
      td(cell(e.a), " → ", cell(e.b)),
      el("td", { class: lost ? "maybe" : out(e) ? "out" : WORD[e.s][1] }, WORD[e.s][0]));
  });
  const looks = r.rows[7][1] === "1" && KEYS.every((k) => k === "7" || r.rows[k][0] === r.rows[k][1]), last = steps.at(-1).log;
  const track = steps.map((s, n) => {
    const was = n ? steps[n - 1].log.length : 0, add = s.log.length > was ? last[s.log.length - 1] : null;
    return el("i", { class: n >= i ? "" : lost && n === steps.length - 1 ? "u" : add && out(add) ? "b" : "d" });
  });
  return {
    end, verdict, rows: output(rows, el), log: output(log, el), track: output(track, el), line: st.line, count: `${i} of ${steps.length}`,
    why: !end ? "The verdict comes after the run has ended and its evidence is read." : gap ? GAP : r.why + (r.how ? " " + r.how : ""),
    final: !end ? ["…", "dim"] : unread ? ["Not read", "dim"] : looks ? ["Looks right", "chg"] : ["Looks wrong", "out"],
    evidence: !end ? ["…", "dim"] : lost ? ["Incomplete", "maybe"] : ["Complete", ""],
  };
};
const sql = (r, el = html) => output(r.sql.split("\n").map(line =>
  el("li", {}, el("code", {}, ...paint(line || " ", el)))), el);
export { trace, view, sql, esc, KEYS, GAP };
