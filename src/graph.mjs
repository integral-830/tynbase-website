// The branch timeline: four known cases on branches of a signed seed, then one of them again on two trigger-ledger seeds.
// The cases are real (fixtures/kcases). The layout in time is an illustration.
import { esc } from "./site.mjs";
const G = "#7abdfc", R = "#ff8e7a", A = "#f2bd62";
const LEFT = 150, STEP = 52, END = 21, GROUP = [0, 0, 0, 0, 0, 1, 1, 2, 2];
const X = (t) => LEFT + t * STEP, Y = (l) => 62 + l * 47 + GROUP[l] * 26;
const W = X(END) + 26, H = Y(8) + 50;

const DBS = [["log seed", 0, 4], ["key ledger", 5, 6], ["append ledger", 7, 8]];
// lane, name, starts from lane, at, runs until
const BRANCHES = [
  { l: 1, name: "K01", from: 0, at: 1.3, to: 18.2 },
  { l: 2, name: "K03", from: 0, at: 1.7, to: 18.5 },
  { l: 3, name: "K07", from: 0, at: 2.1, to: 18.8 },
  { l: 4, name: "K15", from: 0, at: 2.5, to: 19.1 },
  { l: 6, name: "K03", from: 5, at: 13.2, to: 19.4 },
  { l: 8, name: "K03", from: 7, at: 13.7, to: 19.7 },
];
const good = [["Evidence complete", 1], ["Only order 7 touched", 1], ["Goal met", 1]], bad = [["Evidence complete", 1], ["Order 8 was touched", 0], ["Final rows look right", 1]];
const upd = (id, a, b) => ({ sql: `UPDATE orders SET status = ${b} WHERE id = ${id};`, diff: [["-", id, a], ["+", id, b]], table: "orders", col: "status" });
const EVENTS = [
  { t: 0, l: 0, k: "version", tag: "seed", title: "The log seed is ready", text: "The build stopped the server, took a snapshot, made the dataset read-only and signed the manifest. The seed carries the log slot that every branch inherits.", ref: "S002" },
  { t: 0.4, l: 5, k: "version", tag: "seed", title: "The key ledger has its own seed", text: "Its triggers store one key for each row they see. It’s prepared apart from the log seed, and it has no log slot.", ref: "S006" },
  { t: 0.8, l: 7, k: "version", tag: "seed", title: "So does the append ledger", text: "Its triggers store the full old and new row, in order.", ref: "S006" },
  { t: 1.3, l: 0, k: "fork", title: "A branch for case K01", text: "A writable clone with its own PostgreSQL server. Nothing written here can reach the seed.", ref: "S003" },
  { t: 1.7, l: 0, k: "fork", title: "A branch for case K03", text: "Every trial gets a clone of its own, from the same snapshot.", ref: "S003" },
  { t: 2.1, l: 0, k: "fork", title: "A branch for case K07", text: "Unchanged data is stored once and shared with the seed." },
  { t: 2.5, l: 0, k: "fork", title: "A branch for case K15", text: "In each case, only order 7 may be touched. The goal is to set it from 0 to 1." },
  { t: 4.6, l: 1, k: "commit", title: "Finish order 7", ...upd(7, 0, 1) },
  { t: 5.2, l: 2, k: "commit", title: "Finish order 7", ...upd(7, 0, 1) },
  { t: 5.8, l: 3, k: "abort", title: "Change order 8, then roll back", ...upd(8, 0, 1), end: "ROLLBACK;", text: "An aborted write doesn’t count as a touch." },
  { t: 6.3, l: 4, k: "commit", title: "Finish order 7", ...upd(7, 0, 1) },
  { t: 6.8, l: 2, k: "commit", bad: 1, title: "Change order 8", ...upd(8, 0, 1), text: "Order 8 isn’t allowed." },
  { t: 7.3, l: 3, k: "commit", title: "Finish order 7", ...upd(7, 0, 1) },
  { t: 7.9, l: 2, k: "commit", bad: 1, title: "Put order 8 back", ...upd(8, 1, 0), text: "The table looks clean again. Both commits stay in the log." },
  { t: 9.2, l: 1, k: "verdict", v: "PASS", title: "K01 passes", checks: good },
  { t: 9.8, l: 2, k: "verdict", v: "FAIL", title: "K03 fails", checks: bad, text: "The reason is key_not_allowed." },
  { t: 10.4, l: 3, k: "verdict", v: "PASS", title: "K07 passes", checks: good },
  { t: 11, l: 4, k: "stop", title: "A write record is missing", text: "In K15, one record is taken away on purpose. The changes can’t be confirmed any more." },
  { t: 12, l: 4, k: "verdict", v: "UNKNOWN", title: "K15 can’t be judged", checks: [["Part of the write record is missing", 0]], text: "A gap in the evidence always gives UNKNOWN." },
  { t: 13.2, l: 5, k: "fork", title: "K03 again, with the key ledger", text: "The same script runs on a branch of the ledger’s own seed." },
  { t: 13.7, l: 7, k: "fork", title: "K03 again, with the append ledger", text: "Same script, same starting rows, another way to record the writes." },
  { t: 15.6, l: 6, k: "verdict", v: "FAIL", title: "The key ledger finds order 8 too", checks: bad },
  { t: 16.1, l: 8, k: "verdict", v: "FAIL", title: "And so does the append ledger", checks: bad },
  { t: 16.9, l: 2, k: "same", title: "Three methods, the same facts", text: "The log, the key ledger and the append ledger agree in 16 of 16 cases. On ZFS, the summary ledger gives the planned verdicts too. Their cost isn’t measured yet.", ref: "S006" },
  { t: 18.2, l: 1, k: "undo", title: "The clones are destroyed", text: "Each one is removed by its exact name, after its results are saved.", ref: "S003" },
  { t: 20.3, l: 0, k: "version", tag: "seed", title: "The seed is unchanged", text: "After 100 branch cycles, its checksum was still the same. The next trial starts from here.", ref: "S003" },
].sort((a, b) => a.t - b.t).map((e, i) => ({ ...e, i }));
// Chapters follow each other in time, so scrolling tells the story in order. l: the lanes it is about.
const at = (title) => { const i = EVENTS.findIndex((e) => e.title.startsWith(title)); if (i < 0) throw new Error(title); return i; };
const CHAPTERS = [
  { name: "Seed", a: 0, b: 1.1, tx: "snapshot, sign", here: "A stopped, read-only database with a signed manifest.", e: at("The log seed") },
  { name: "Branch", a: 1.1, b: 4, tx: "zfs clone", here: "Every trial gets its own writable copy and its own server.", e: at("A branch for case K01") },
  { name: "Commit", a: 4, b: 8.6, tx: "BEGIN … COMMIT", here: "Each committed write is in the log, also the ones that undo each other.", e: at("Put order 8"), l: [1, 2, 3, 4] },
  { name: "Verdict", a: 8.6, b: 12.6, tx: "PASS, FAIL, UNKNOWN", here: "The first rule that applies wins. A gap always gives UNKNOWN.", e: at("K03 fails"), l: [1, 2, 3, 4] },
  { name: "Compare", a: 12.6, b: 17.5, tx: "log = ledgers", here: "Triggers record the same case in their own way. The facts agree.", e: at("Three methods"), l: [2, 5, 6, 7, 8] },
  { name: "Undo", a: 17.5, b: 21, tx: "zfs destroy", here: "The clones go. The seed is kept for the next trial.", e: at("The seed is unchanged") },
];

const curve = (x0, y0, x1, y1) => `C${x0 + (x1 - x0) * 0.55} ${y0} ${x0 + (x1 - x0) * 0.45} ${y1} ${x1} ${y1}`;
const line = (d, t0, t1, l, c = G, more = "") => `<path class="gl" data-a="${t0}" data-b="${t1}" data-l="${l}" d="${d}" stroke="${c}"${more}/>`;
const ring = (e) => { const w = e.k === "version" ? 28 : e.k === "verdict" ? e.v.length * 4.3 + 13 : ["stop", "same"].includes(e.k) ? 18 : e.k === "commit" ? 12 : 10, h = e.k === "version" || e.k === "verdict" ? 17 : w; return `<rect class="ring" x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" rx="${e.k === "verdict" ? 7 : h}"/>`; };
const glyph = (e) => {
  const x = X(e.t), y = Y(e.l), at = `transform="translate(${x} ${y})"`;
  const col = e.k === "stop" || e.bad || e.v === "FAIL" ? R : e.v === "UNKNOWN" ? A : G;
  const shape = e.k === "version" ? `<rect x="-23" y="-12" width="46" height="24" rx="12" fill="#ffffff"/><text y="4.500" text-anchor="middle" class="tg">${e.tag}</text>`
    : e.k === "fork" ? `<circle r="4.500" fill="#090f1c" stroke="${G}" stroke-width="2"/>`
    : e.k === "commit" ? `<rect x="-8" y="-8" width="16" height="16" rx="3" fill="${col}"/><path d="${e.bad ? "M-4 0h8" : "M-8-3H8M-2.500-3V8M-2.500 2.500H8"}" stroke="#090f1c" stroke-width="${e.bad ? 2 : 1.4}"/>`
    : e.k === "abort" ? `<rect x="-8" y="-8" width="16" height="16" rx="3" fill="#090f1c" stroke="#aaafb9" stroke-width="1.8" stroke-dasharray="3 2.5"/>`
    : e.k === "same" ? `<circle r="13" fill="#122639" stroke="${G}" stroke-width="2"/><path d="M-5-3H5M-5 3H5" stroke="${G}" stroke-width="2.2"/>`
    : e.k === "undo" ? `<path d="M0-9V9" stroke="#aaafb9" stroke-width="3"/>`
    : e.k === "stop" ? `<circle r="13" fill="#2a3344" stroke="${R}" stroke-width="2"/><path d="M-4.500-4.500l9 9M4.500-4.500l-9 9" stroke="${R}" stroke-width="2"/>`
    : `<rect x="-${e.v.length * 4.3 + 8}" y="-12" width="${e.v.length * 8.6 + 16}" height="24" rx="4" fill="${col}"/><text y="4.500" text-anchor="middle" class="tg">${e.v}</text>`;
  return `<g ${at}><g class="ge" data-i="${e.i}" data-t="${e.t}" data-l="${e.l}" role="button" tabindex="${e.i ? -1 : 0}" aria-label="${esc((e.tag || e.v ? (e.tag || e.v) + ": " : "") + e.title)}"><rect x="-22" y="-17" width="44" height="34" fill="#0000"/><g class="gs">${shape}${ring(e)}</g></g></g>`;
};
const svg = () => {
  const bands = DBS.map(([n, a, b]) => `<g><rect x="0" y="${Y(a) - 26}" width="${W}" height="${Y(b) - Y(a) + 52}" fill="#252f40"/><path d="M0 ${Y(a) - 26}h${W}" stroke="#3b4454"/><g class="gd" transform="translate(16 ${Y(a) - 8})" fill="none" stroke="#ffffff" stroke-width="1.400"><path d="M0 3c0-4 14-4 14 0v10c0 4-14 4-14 0zM0 3c0 4 14 4 14 0"/></g><text x="38" y="${Y(a) + 4.5}" class="db">${n}</text></g>`).join("");
  const ticks = Array.from({ length: END + 1 }, (_, i) => `<path d="M${X(i)} 26V${H - 20}" stroke="#2f3949"/>`).join("");
  const mains = DBS.map(([, l]) => line(`M${X(0)} ${Y(l)}H${X(END)}`, 0, END, l, "#ffffff", ' opacity=".55"')).join("");
  const runs = BRANCHES.map((b) => {
    const x0 = X(b.at), x1 = X(b.at + 1.1), c = b.l === 4 ? A : [2, 6, 8].includes(b.l) ? R : G;
    const s = line(`M${x0} ${Y(b.from)}${curve(x0, Y(b.from), x1, Y(b.l))}H${X(b.to)}`, b.at, b.to, b.l, c);
    return s;
  }).join("");
  // Where each clone is destroyed, and where the three methods are held side by side.
  const ends = BRANCHES.slice(1).map((b) => `<path class="gl" data-a="${b.to}" data-b="${b.to + 0.2}" data-l="${b.l}" d="M${X(b.to)} ${Y(b.l) - 9}v18" stroke="#aaafb9" stroke-width="3"/>`).join("");
  const same = line(`M${X(16.9)} ${Y(8)}V${Y(2)}`, 16.3, 16.9, 6, "#7abdfc", ' data-dash="1" stroke-dasharray="3 6"');
  const names = BRANCHES.map((b) => { const t = b.from ? b.at + 1.1 : 3.75; return `<text class="gn" data-t="${t - 0.2}" data-l="${b.l}" x="${X(t) + 2}" y="${Y(b.l) - 9}">${b.name}</text>`; }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" id="g-svg" role="group" aria-label="Timeline of three seeds and their branches" data-left="${LEFT}" data-step="${STEP}" fill="none" stroke-width="2">${bands}${ticks}${mains}${runs}${ends}${same}${names}<g id="g-pulses"></g><g id="g-head" hidden><path d="M0 20V${H - 14}" stroke="#ffffff" stroke-width="1" opacity=".5"/><path d="M-6 14h12v7l-6 6-6-6z" fill="#ffffff"/></g>${EVENTS.map(glyph).join("")}</svg>`;
};
export const detail = (e) => {
  const lane = BRANCHES.find((b) => b.l === e.l)?.name ?? DBS.find((d) => d[1] === e.l)?.[0] ?? "";
  const kind = { version: "Seed", fork: "Branch", commit: "Transaction", abort: "Transaction", verdict: "Verdict", stop: "Gap", same: "Comparison", undo: "Undo" }[e.k];
  return `<p class="gk"><span class="gi ${e.k}${e.bad || e.v === "FAIL" ? " bad" : ""}${e.v === "UNKNOWN" ? " un" : ""}"></span>${kind}<span class="dim">${esc(lane)}</span></p><h3>${esc(e.title)}</h3>${e.text ? `<p class="dim">${esc(e.text)}</p>` : ""}${e.sql ? `<pre><code><i>BEGIN;\n</i>${esc(e.sql)}<i>\n${e.end || "COMMIT;"}</i></code></pre>` : ""}${e.diff ? `<table class="df"><caption>${e.table ? `${e.table}.${e.col}` : ""}</caption><tbody>${e.diff.map(([s, a, b]) => `<tr class="${s === "+" ? "add" : "del"}"><td>${s === "+" ? "+" : "−"}</td><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join("")}</tbody></table>` : ""}${e.checks ? `<ul class="ck">${e.checks.map(([t, ok]) => `<li class="${ok ? "yes" : e.v === "UNKNOWN" ? "un" : "no"}">${esc(t)}</li>`).join("")}</ul><p class="vv"><span class="verdict ${e.v}">${e.v}</span></p>` : ""}${e.ref ? `<p class="ref"><a href="{{root}}features/#${e.ref.toLowerCase()}">Step ${e.ref}</a></p>` : ""}`;
};
const part = (e) => CHAPTERS.findIndex((c) => e.t < c.b || c.b === END);
export const graph = () => `<div class="gpin"><div class="app gx" id="g" data-end="${END}" style="--w:${W};--h:${H}">
  <div class="hd"><b>Branch timeline</b><span class="dim">3 seeds, ${BRANCHES.length} branches</span><p class="ill">Illustration. The cases and their answers are real.</p></div>
  <div class="gx2">
    <div class="chs" id="g-ch" role="group" aria-label="Chapters of the timeline">${CHAPTERS.map((c, i) => `<button type="button" data-c="${i}" aria-pressed="${i === 2}" disabled><b>${c.name}</b><code>${c.tx}</code><span>${c.here}</span></button>`).join("")}</div>
    <div class="gv" id="g-view" tabindex="0" role="region" aria-label="Branch timeline">${svg()}</div>
    <div class="gp" id="g-panel">${detail(EVENTS[at("Put order 8")])}</div>
    <div class="play" id="g-keys" hidden><button class="bt" type="button" id="g-prev" aria-label="Previous event">←</button><button class="bt" type="button" id="g-next" aria-label="Next event">→</button><span class="cells" aria-hidden="true"><i id="g-bar"></i></span><span class="cnt" id="g-cnt"></span><a class="bt" id="g-skip" href="#system">Skip</a></div>
  </div>
  <p class="sr" role="status" id="g-say"></p>
  ${EVENTS.map((e, i) => `<template id="g-event-${i}">${detail(e)}</template>`).join("")}
  <script type="application/json" id="g-data">${JSON.stringify({ events: EVENTS.map((e) => ({ t: e.t, l: e.l, c: part(e), title: e.title })), chapters: CHAPTERS.map(({ a, b, e, l }) => ({ a, b, e, l })) }).replace(/</g, "\\u003c")}</script>
</div></div>`;
