// The drawings of the guide. They play by themselves, see src/art.mjs.
// Sources: sql/seed/setup.sql, crates/tyn-core, crates/tyn-cli, docs/testing.md, docs/host.md and bench/profiles/P0.json of the main repository.
import { el, g, line, rect, stage, text, tick } from "../art.mjs";
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const cross = (x, y, k) => line(`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`, "crossl", k);

// --- one change, seen by six tools ---

// --- what a seed build lets in ---
const IN = ["Tables with a primary key", "Partitioned tables", "Foreign keys", "The application’s triggers", "Sequences"], OUT = ["Unlogged tables", "dblink and pg_cron", "Foreign data wrappers", "Untrusted languages", "Unsafe definer functions"];
export const gate = () => stage({
  id: "art-gate", title: "What a seed build lets in", note: "Checked before the snapshot", H: 392, dur: 15, end: 14,
  phases: [[0, "Let in", 340], [6.6, "Refused", 340]],
  label: `A seed build checks the database first. It lets in ${IN.join(", ").toLowerCase()}. It refuses ${OUT.join(", ").toLowerCase()}.`,
  foot: "An untrusted language or a definer function could act with someone else’s rights. An unlogged table’s changes never reach the log.",
  draw: () => rect(262, 14, 10, 364, "bk", null, 3) + g({ y: [0.4, 0, 1, -30, 6.4, -30, 7, 0] }, rect(256, 168, 22, 56, "tagb", null, 5)) + rect(470, 14, 196, 176, "bx in", null, 8) + text(486, 38, "The seed", "h2")
    + IN.map((n, i) => { const t = 0.8 + i * 1.1, y = 26 + i * 34; return g({ o: [t - 0.5, 0, t - 0.3, 1], x: [t, 0, t + 0.9, 0] }, rect(20, y, 224, 27, "bx", null, 5) + text(34, y + 18, n, "s")) + line(`M244 ${y + 13}C330 ${y + 13} 380 ${52 + i * 27} 486 ${52 + i * 27}`, "wire", { o: [t, 0, t + 0.2, 1] }) + line(`M244 ${y + 13}C330 ${y + 13} 380 ${52 + i * 27} 486 ${52 + i * 27}`, "flow", { d: [t, 0, t + 0.8, 1] }) + g({ o: [t + 0.75, 0, t + 0.95, 1] }, rect(486, 46 + i * 27, 12, 12, "wsg g", null, 2) + text(508, 57 + i * 27, ["tables", "partitions", "foreign keys", "triggers", "sequences"][i], "m xs")); }).join("")
    + OUT.map((n, i) => { const t = 7.2 + i * 1.15, y = 212 + i * 34; return g({ o: [t - 0.5, 0, t - 0.3, 1] }, rect(20, y, 224, 27, "bx", null, 5) + text(34, y + 18, n, "s")) + el("circle", { cx: 250, cy: y + 13, r: 5, class: "dot r" }, { o: [t, 0, t + 0.1, 1, t + 0.7, 1, t + 0.9, 0], x: [t, -12, t + 0.3, 5, t + 0.7, -14] }) + g({ o: [t + 0.35, 0, t + 0.55, 1] }, cross(298, y + 13) + text(314, y + 18, "stops the build", "s redt")); }).join(""),
});

// --- what is checked, and what has to be trusted ---
const LAYERS = [["The agent and its script", "not trusted", "limited login, own branch", 0], ["The record of the writes", "checked", "both marks, order, no gap", 1], ["The seed", "checked", "signature and five digests", 1], ["The control role", "trusted", "superuser of the branch", 2], ["The signing key", "trusted", "readable by its owner only", 2], ["The host, PostgreSQL and ZFS", "trusted", "fixed versions and checksums", 2]];
export const layers = () => stage({
  id: "art-layers", title: "What a verdict stands on", note: "From the top down", H: 390, dur: 13, end: 12,
  phases: [[0, "Not trusted", 330], [2.4, "Checked", 330], [5.8, "Trusted", 330]],
  label: LAYERS.map(([a, b, c]) => `${a}: ${b}, ${c}.`).join(" "),
  foot: "If a trusted layer is broken, TynBase may not notice it. So keep those parts away from the agent.",
  draw: () => LAYERS.map(([n, state, how, k], i) => {
    const y = 14 + i * 62, inset = 0, t = [0.5, 2.7, 4.1, 6.1, 7.5, 8.9][i], c = ["r", "g", "a"][k];
    return rect(20 + inset, y, 640 - 2 * inset, 52, `lay ${c}`, null, 7) + rect(20 + inset, y, 640 - 2 * inset, 52, `lay on ${c}`, { o: [t, 0, t + 0.4, 1] }, 7) + rect(20, y, 5, 52, `lbar ${c}`, { h: [t, 0, t + 0.5, 1] }, 2)
      + text(42, y + 31, n, "h2") + text(300, y + 31, how, "s dimt", { o: [t + 0.3, 0, t + 0.7, 1] }) + g({ o: [t + 0.4, 0, t + 0.6, 1], s: [t + 0.4, 1.3, t + 0.8, 1] }, (k === 1 ? tick(560, y + 31) : k === 0 ? cross(565, y + 26) : el("circle", { cx: 565, cy: y + 26, r: 5, class: "ringa" })) + text(580, y + 31, state, `s ${["redt", "grn", "amb"][k]}`))
      + (i < 5 ? line(`M340 ${y + 52}v10`, "wire") : "");
  }).join(""),
});

// --- one timed run ---
export const timing = () => stage({
  id: "art-timing", title: "One full timing run", note: "10 pairs", H: 330, dur: 14, end: 13,
  phases: [[0, "Ten pairs, in turn", 340], [5.4, "One side, up close", 340]],
  label: "A full run has ten pairs. In each pair, side A and side B are timed one after the other. Each side warms up for 60 seconds and is then measured for 300 seconds. A checkpoint is forced halfway. Requests arrive at a fixed rate of 500 a second.",
  foot: "From the timing profile P0. A shortened run never counts as evidence for a limit.",
  draw: () => seq(10, (i) => { const x = 20 + i * 64.6, t = 0.3 + i * 0.48, ab = i % 2 ? ["B", "A"] : ["A", "B"]; return ab.map((s, j) => rect(x + j * 29, 44, 27, 40, `cellb ${s === "A" ? "dim2" : ""}`, null, 3) + rect(x + j * 29, 44, 27, 40, s === "A" ? "bk" : "own", { w: [t + j * 0.22, 0, t + j * 0.22 + 0.22, 1], l: 1 }, 3) + text(x + j * 29 + 13.5, 69, s, `m xs ctr ${s === "B" ? "ink" : ""}`)).join("") + text(x + 28, 32, i + 1, "m xs dimt ctr"); })
    + line("M49 92L20 150M76 92L660 150", "dashl", { o: [5.4, 0, 5.9, 1] })
    + g({ o: [5.6, 0, 6, 1] }, rect(20, 156, 107, 60, "cellb dim2", null, 5) + rect(131, 156, 529, 60, "cellb", null, 5) + text(73, 183, "warm-up", "s ctr") + text(73, 201, "60 s", "m xs ctr dimt") + text(290, 183, "measured", "s ctr") + text(290, 201, "300 s", "m xs ctr dimt"))
    + seq(48, (i) => { const x = 136 + i * 10.9, t = 7.4 + i * 0.085; return line(`M${x} 224v14`, i === 24 ? "limit" : "keep", { o: [t, 0, t + 0.1, 1] }); }) + g({ x: [6, 0, 11.6, 640], l: 1, o: [6, 1, 11.6, 1, 11.9, 0] }, rect(19, 150, 2, 92, "scan", null, 0))
    + g({ o: [9.5, 0, 9.8, 1] }, line("M395.500 156v104", "limit") + text(395, 278, "forced checkpoint, halfway", "s ctr"))
    + text(136, 262, "500 requests a second", "s dimt", { o: [7.6, 0, 8, 1] }) + text(20, 312, "Every request’s time is kept, and its file gets a checksum.", "s dimt", { o: [11.4, 0, 11.8, 1] }),
});
