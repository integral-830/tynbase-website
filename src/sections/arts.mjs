// The drawings of the homepage, the features, the results, funding and the journal. They play by themselves, see src/art.mjs.
// Sources: docs/results.md, docs/testing.md, docs/seed.md, docs/host.md, docs/unverified.md, sql/controls/README.md and fixtures/kcases of the main repository.
import { data } from "../content.mjs";
import { esc } from "../site.mjs";
import { el, g, line, rect, stage, text, tick } from "../art.mjs";
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const f1 = (n) => Math.round(n * 10) / 10;

// --- S000: the answers come before the scripts ---
const TONE = { PASS: "grn", FAIL: "redt", UNKNOWN: "amb" };
export const known = () => stage({
  id: "art-known", title: "Twenty known cases", note: "Answer first, then the script", dur: 15, end: 14,
  phases: [[0, "Write the answers", 190], [3.6, "Run the scripts", 490], [7.8, "Compare", 190], [11, "Put in wrong rows", 340]],
  label: "Twenty cases, K01 to K20. The expected verdict of each is written first. Then its script runs and the result is compared: 20 of 20 match. Ten wrong rows are put in on purpose, and all ten are caught.",
  foot: "Expected verdicts from the case records. All 20 match on unchanged PostgreSQL 18.7.",
  draw: () => {
    const c = Object.entries(data("cases"));
    return c.map(([k, x], i) => {
      const X = 20 + (i % 5) * 130, Y = 18 + Math.floor(i / 5) * 72, v = x.runs[0].verdict, a = 0.3 + i * 0.13, b = 3.8 + i * 0.17, d = 8 + i * 0.12;
      return rect(X, Y, 120, 62, "bx", null, 5) + text(X + 10, Y + 24, k, "m dimt") + text(X + 110, Y + 24, v, `m xs end ${TONE[v]}`, { o: [a, 0, a + 0.25, 1] })
        + rect(X + 10, Y + 42, 100, 4, "trackb", null, 2) + rect(X + 10, Y + 42, 100, 4, "wsg", { w: [b, 0, b + 0.55, 1], o: [d, 1, d + 0.2, 0] }, 2)
        + rect(X + 10, Y + 42, 100, 4, "wsg g", { o: [d, 0, d + 0.2, 1] }, 2) + tick(X + 40, Y + 21, { d: [d, 0, d + 0.25, 1] });
    }).join("")
      + text(20, 340, "Wrong rows, put in on purpose", "s dimt") + text(20, 361, "10 of 10 caught", "m grn", { o: [13.4, 0, 13.7, 1] })
      + seq(10, (i) => { const x = 270 + i * 40, a = 11.2 + i * 0.2; return rect(x, 326, 30, 30, "bx", null, 4) + g({ o: [a, 0, a + 0.12, 1], s: [a, 1.5, a + 0.3, 1] }, rect(x, 326, 30, 30, "wsg r", null, 4) + line(`M${x + 10} 336l10 10M${x + 20} 336l-10 10`, "crossd")); });
  },
});

// --- S001: two builds in turn, one record each ---
const FIELDS = ["build", "host", "settings", "raw samples"];
export const records = () => stage({
  id: "art-records", title: "One record per side", note: "10 pairs, 300 s each side", dur: 15, end: 14,
  phases: [[0, "Run in turn", 340], [4.4, "Write two records", 190], [8, "Refuse a gap", 500], [11, "Compare", 300]],
  label: "Build A and build B are timed in turn, for ten pairs. Each side leaves a complete record. A record with a missing field is refused. Two complete records can be compared, and the answer is no difference, difference or inconclusive.",
  foot: "With fewer than 10 pairs, the answer is always inconclusive.",
  draw: () => {
    const card = (x, t, tone, at, miss) => rect(x, 130, 190, 146, "bx in", null, 6) + text(x + 16, 156, t, "h2") + FIELDS.map((n, i) => { const y = 182 + i * 23, a = at + i * 0.35; return text(x + 16, y, n, "m xs dimt") + (miss && i === 2 ? g({ o: [8.9, 0, 9.1, 1] }, rect(x + 110, y - 11, 64, 13, "gapb") + text(x + 142, y - 0.5, "missing", "m xs ctr redt")) : rect(x + 110, y - 9, 64 - (i * 13) % 26, 8, `wsg ${tone}`, { w: [a, 0, a + 0.35, 1] }, 2)); }).join("");
    return text(20, 34, "A", "m h2") + text(20, 78, "B", "m h2 grn")
      + seq(10, (i) => { const x = 48 + i * 62, a = 0.3 + i * 0.4; return rect(x, 20, 27, 18, "trackb", null, 3) + rect(x + 29, 64, 27, 18, "trackb", null, 3) + rect(x, 20, 27, 18, "wsg", { w: [a, 0, a + 0.2, 1], l: 1 }, 3) + rect(x + 29, 64, 27, 18, "wsg g", { w: [a + 0.2, 0, a + 0.4, 1], l: 1 }, 3); })
      + line("M48 51H662", "rule") + g({ x: [0.3, 0, 4.3, 614], l: 1, o: [4.3, 1, 4.6, 0] }, rect(47, 14, 2, 74, "scan", null, 0))
      + card(20, "Record A", "", 4.6) + card(230, "Record B", "g", 5.8) + g({ o: [8, 0, 8.4, 1, 10.7, 1, 11.1, 0.35], x: [9.3, 0, 9.4, -6, 9.5, 6, 9.6, -4, 9.7, 4, 9.8, 0] }, card(470, "Another record", "", 8.2, 1) + g({ o: [9.8, 0, 10, 1] }, text(565, 300, "refused", "m redt ctr")))
      + line("M115 276v22h100v18M325 276v22H215v18", "flow", { d: [11, 0, 11.7, 1] }) + line("M210 311l5 6 5-6", "flow", { o: [11.6, 0, 11.7, 1] })
      + [["No difference", 20, 122], ["Difference", 152, 100], ["Inconclusive", 262, 118]].map(([t, x, w], i) => { const a = 11.9 + i * 0.5; return rect(x, 322, w, 34, "bx in", null, 17) + rect(x, 322, w, 34, "pillon", { o: [a, 0, a + 0.15, 1, a + 0.6, 1, a + 0.85, 0] }, 17) + text(x + w / 2, 344, t, "ctr s"); }).join("")
      + text(396, 344, "Three possible answers", "s dimt", { o: [11.9, 0, 12.2, 1] });
  },
});

// --- S002: five digests, one signature, and what one changed byte does ---
const DIG = ["catalog", "roles", "publication", "settings", "PostgreSQL program"];
export const signed = () => stage({
  id: "art-signed", title: "A signed manifest", note: "tyn-seed/1", dur: 15, end: 7.4,
  phases: [[0, "Take five digests", 180], [3.6, "Sign", 420], [7.6, "Change one byte", 420], [10.6, "Refuse it", 500]],
  label: "Five digests, of the catalog, the roles, the publication, the settings and the PostgreSQL program, are written into the manifest. The manifest is signed. When one byte is changed afterwards, the signature no longer fits and the seed is refused.",
  foot: "The five SHA-256 digests in a seed’s manifest. A changed manifest is refused on ZFS too.",
  draw: () => {
    const bits = (i) => seq(16, (j) => { const on = wob(i * 16 + j, 7) > 0.36, x = 322 + j * 11; return rect(x, 89 + i * 36, 8, 14, on ? "wsg g" : "dgd", { o: [1.1 + i * 0.4 + j * 0.03, 0, 1.2 + i * 0.4 + j * 0.03, 1] }, 1.5); });
    return DIG.map((t, i) => { const y = 78 + i * 36, a = 0.3 + i * 0.4; return rect(20, y, 178, 30, "bx", null, 5) + text(34, y + 20, t, "s") + line(`M198 ${y + 15}C250 ${y + 15} 250 ${y + 18} 306 ${y + 18}`, "wire") + line(`M198 ${y + 15}C250 ${y + 15} 250 ${y + 18} 306 ${y + 18}`, "flow", { d: [a, 0, a + 0.8, 1] }); }).join("")
      + rect(306, 28, 208, 252, "bx in", null, 7) + text(322, 56, "Manifest", "h2") + text(498, 56, "SHA-256", "m xs dimt end") + [0, 1, 2, 3, 4].map(bits).join("")
      // The signature is one line that reads the whole sheet.
      + g({ o: [3.6, 0, 3.8, 1, 5.3, 1, 5.5, 0], y: [3.8, 0, 5.3, 208] }, rect(306, 66, 208, 2, "scan", null, 0))
      + line("M322 312c18-24 26 10 40-8s14 12 30-4 20 14 34-2 22 6 44-4", "sig", { d: [4.2, 0, 5.8, 1] }) + text(322, 346, "Ed25519 signature", "s dimt", { o: [5.2, 0, 5.6, 1] })
      + g({ o: [5.9, 0, 6.2, 1, 9.4, 1, 9.6, 0] }, el("circle", { cx: 590, cy: 170, r: 38, class: "ringg" }) + line("M572 170l12 13 24-27", "okb") + text(590, 236, "It can be read", "ctr s grn"))
      + g({ o: [8, 0, 8.1, 1], s: [8, 2.2, 8.4, 1] }, rect(387, 160, 8, 16, "wsg r", null, 1.5)) + line("M391 160v-10h149v-34", "crossl", { d: [8.2, 0, 8.6, 1] }) + text(540, 106, "1 byte", "m xs redt ctr", { o: [8.5, 0, 8.7, 1] })
      + g({ o: [10.6, 0, 10.8, 1, 12.1, 1, 12.3, 0], y: [10.7, 0, 12.1, 208] }, rect(306, 66, 208, 2, "scanr", null, 0))
      + g({ o: [12, 0, 12.2, 1], s: [12, 1.35, 12.5, 1] }, el("circle", { cx: 590, cy: 170, r: 38, class: "ringr" }) + line("M576 156l28 28M604 156l-28 28", "badb") + text(590, 236, "Refused", "ctr s redt")) + text(590, 256, "before anything is read", "ctr xs dimt", { o: [12.3, 0, 12.6, 1] });
  },
});

// --- S003: branches come and go, the seed stays ---
export const branches = () => stage({
  id: "art-branches", title: "Branches come and go", note: "200 starts, 100 cycles", dur: 14, end: 9.6,
  phases: [[0, "Clone the seed", 180], [3.4, "Run", 420], [7, "Measure the start", 330], [10.4, "Destroy", 420]],
  label: "Four branches grow from one seed. Each gets its own writes. The start of a branch takes 548 milliseconds at p95, under the limit of 1,500. Then the branches are destroyed, and the seed’s checksum is unchanged after 100 cycles.",
  foot: "First figures from 28 December 2026, on 4 vCPU, 32 GiB and local NVMe. Recorded as inconclusive, because the comparison with a baseline is missing.",
  draw: () => {
    const Y = [34, 92, 150, 208], X = (ms) => 40 + ms * 0.4;
    return rect(20, 84, 120, 104, "bx in", null, 7) + text(34, 108, "Seed", "h2") + seq(12, (i) => rect(34 + (i % 6) * 16, 120 + Math.floor(i / 6) * 16, 12, 12, "bk", null, 2)) + text(34, 174, "read-only", "xs dimt")
      + Y.map((y, i) => {
        const a = 0.4 + i * 0.6, z = 10.6 + i * 0.35, d = `M140 136C210 136 190 ${y + 20} 250 ${y + 20}`;
        return line(d, "wire", { o: [z, 1, z + 0.4, 0.25] }) + line(d, "flow", { d: [a, 0, a + 0.7, 1, z, 1, z + 0.5, 0] })
          + g({ o: [a + 0.5, 0, a + 0.8, 1, z, 1, z + 0.5, 0], x: [a + 0.5, -14, a + 0.9, 0, z, 0, z + 0.5, 16] }, rect(250, y, 408, 40, "bx in", null, 6) + text(264, y + 25, `trial ${"ABCD"[i]}`, "s") + seq(20, (j) => { const own = (j * 7 + i * 5) % (6 - i % 3) === 1, t0 = 3.5 + j * 0.14 + i * 0.2; return rect(330 + j * 16, y + 14, 12, 12, "bk o", null, 2) + (own ? rect(330 + j * 16, y + 14, 12, 12, "own", { o: [t0, 0, t0 + 0.15, 1], s: [t0, 1.7, t0 + 0.35, 1] }, 2) : ""); }));
      }).join("")
      + text(40, 292, "To the first checked write", "s dimt") + rect(40, 306, 600, 14, "trackb", null, 3) + rect(40, 306, f1(548 * 0.4), 14, "wsg g", { w: [7.1, 0, 8.6, 1] }, 3)
      + g({ o: [8.5, 0, 8.8, 1] }, text(X(548), 342, "548 ms, p95", "m ctr")) + line(`M${X(1500)} 298v30`, "limit") + text(X(1500), 342, "limit 1,500 ms", "m xs end dimt")
      + g({ o: [12.1, 0, 12.4, 1] }, tick(34, 212) + text(54, 217, "same checksum", "s grn")) + el("rect", { x: 20, y: 84, width: 120, height: 104, rx: 7, class: "halo" }, { o: [12, 0, 12.3, 1, 13, 1, 13.4, 0.3] });
  },
});

// --- S004: what one updated row costs in the log ---
export const logbytes = (LOG) => stage({
  id: "art-log", title: "One updated row in the log", note: "Mean of 1,000 updates", dur: 13, end: 12,
  phases: [[0, "The full old row", 186], [3, "The new row", 494], [6, "Everything else", 186], [8.6, "The limit", 186]],
  label: `Log bytes for one updated row. ${LOG.map(([w, m, l]) => `${w} byte row: ${m} bytes, limit ${l}`).join(". ")}. Two times the row width is the old and the new row. The rest is 72 to 75 bytes at every width.`,
  foot: "Old row, new row, and 72 to 75 bytes more at every width. The limit is twice the row width plus 120 bytes, and all five stay under it.",
  draw: () => {
    const X = 96, k = 0.262;
    return LOG.map(([w, m, l], i) => {
      const y = 26 + i * 66, a = 0.3 + i * 0.35, o = w * k, r = (m - 2 * w) * k;
      return text(82, y + 21, w.toLocaleString("en-US"), "m end") + text(82, y + 36, i ? "" : "bytes", "xs dimt end") + rect(X, y + 4, 568, 26, "trackb", null, 3)
        + rect(X, y + 4, f1(o), 26, "oldr", { w: [a, 0, a + 1, 1] }, 2) + rect(f1(X + o), y + 4, f1(o), 26, "wsg g", { w: [3.1 + i * 0.35, 0, 4.1 + i * 0.35, 1] }, 2) + rect(f1(X + 2 * o), y + 4, f1(r), 26, "wsg", { w: [6.1 + i * 0.25, 0, 6.6 + i * 0.25, 1] }, 2)
        + g({ o: [8.7 + i * 0.3, 0, 8.9 + i * 0.3, 1], y: [8.7 + i * 0.3, -14, 9.1 + i * 0.3, 0] }, line(`M${f1(X + l * k)} ${y - 3}v40`, "limit")) + g({ o: [6.7 + i * 0.25, 0, 7 + i * 0.25, 1] }, text(i === 4 ? 640 : f1(X + l * k + 14), i === 4 ? y - 6 : y + 22, `${m.toLocaleString("en-US")} of ${l.toLocaleString("en-US")}`, `m ${i === 4 ? "end" : ""}`));
    }).join("")
      + g(null, rect(X, 354, 12, 12, "oldr", null, 2) + text(X + 18, 365, "old row", "s dimt") + rect(X + 90, 354, 12, 12, "wsg g", null, 2) + text(X + 108, 365, "new row", "s dimt") + rect(X + 186, 354, 12, 12, "wsg", null, 2) + text(X + 204, 365, "the rest", "s dimt") + line(`M${X + 282} 351v18`, "limit") + text(X + 292, 365, "limit", "s dimt"));
  },
});

// --- S005: fold the time away, and what is left is the net change ---
export const folding = () => stage({
  id: "art-fold", title: "Fold the time away", note: "Case K02", dur: 14, end: 13,
  phases: [[0, "The log, in order", 270], [5, "Fold", 270], [7.6, "Net change", 480], [10, "Touched keys", 480]],
  label: "The status of two orders over the course of the log. Order 7 goes from 0 to 1 and stays there. Order 8 goes from 0 to 1 and back to 0. When the time axis is folded away, order 7 keeps a net change and order 8 keeps none. Both stay in the list of touched keys.",
  foot: "Order 8 leaves no net change, but it stays in the list of touched keys.",
  draw: () => {
    const row = (y, name, d, tone, pts, a, last) => text(20, y - 58, name, "h2") + text(20, y - 34, "1", "m dimt") + text(20, y + 26, "0", "m dimt") + line(`M44 ${y - 39}H410M44 ${y + 21}H410`, "rule")
      + g({ w: [5.1, 1, 6.8, 0.012], o: [6.7, 1, 7, 0] }, rect(44, y - 60, 366, 100, "ghost", null, 0) + line(d, `trace ${tone}`, { d: a }) + pts.map(([x, py, t0]) => rect(x - 5, py - 5, 10, 10, `wsg ${tone}`, { o: [t0, 0, t0 + 0.15, 1], s: [t0, 2, t0 + 0.35, 1] }, 2)).join(""), "foldg")
      + g({ o: [6.6, 0, 6.9, 1] }, last);
    return row(96, "order 7", "M44 117H140V57H410", "g", [[140, 57, 1.1]], [0.3, 0, 4.2, 1], line("M50 117V57", "trace g") + line("M43 66l7-9 7 9", "trace g") + line("M76 87H436", "dashl", { d: [7.6, 0, 8.2, 1] }))
      + row(250, "order 8", "M44 271H226V211H318V271H410", "r", [[226, 211, 2.3], [318, 271, 3.3]], [0.3, 0, 4.2, 1], el("circle", { cx: 50, cy: 271, r: 6, class: "zero" }) + line("M76 271H436", "dashl", { d: [7.9, 0, 8.5, 1] }))
      + g({ o: [0, 1, 4.6, 1, 5, 0] }, text(44, 352, "BEGIN", "m xs dimt") + line("M92 348H352", "arr1") + line("M345 343l7 5-7 5", "arr1") + text(410, 352, "COMMIT", "m xs dimt end"))
      + rect(446, 36, 214, 150, "bx in", null, 7) + text(462, 62, "Net change", "h2") + g({ o: [8.1, 0, 8.4, 1], x: [8.1, -12, 8.5, 0] }, text(462, 96, "order 7", "m") + text(644, 96, "0 → 1", "m grn end")) + g({ o: [8.5, 0, 8.8, 1] }, text(462, 124, "order 8", "m dimt") + text(644, 124, "none", "m dimt end"))
      + rect(446, 206, 214, 150, "bx in", null, 7) + text(462, 232, "Touched keys", "h2") + [["order 7", "allowed", "g", 10.2], ["order 8", "not allowed", "r", 10.7]].map(([t, w, c, a], i) => g({ o: [a, 0, a + 0.3, 1], y: [a, 10, a + 0.4, 0] }, rect(462, 252 + i * 36, 182, 28, `keyb ${c}`, null, 5) + text(474, 271 + i * 36, t, "m") + text(634, 271 + i * 36, w, `xs end ${c === "g" ? "grn" : "redt"}`))).join("");
  },
});

// --- S006: the same three writes, recorded in four ways ---
export const ledgers = () => stage({
  id: "art-ledgers", title: "Four ways to record a write", note: "Case K02", dur: 15, end: 14,
  phases: [[0, "Order 7: 0 → 1", 250], [3.6, "Order 8: 0 → 1", 330], [7.2, "Order 8: 1 → 0", 420], [10.8, "What each one holds", 480]],
  label: "The same three updates of case K02 reach four methods. The log holds three records with the old and new row. The key ledger holds one typed key for each old and each new row, six in all. The append ledger holds six full row images. The summary ledger holds two rows, each with a first and a last image.",
  foot: "What each method stores for the three writes of case K02. All four lead to FAIL. What each one costs isn’t measured yet.",
  draw: () => {
    const T = [0.5, 4.1, 7.7], W = [["7", "0", "1", "g"], ["8", "0", "1", "r"], ["8", "1", "0", "r"]], L = [["Log", "old and new row"], ["Key ledger", "typed keys"], ["Append ledger", "full rows, in order"], ["Summary ledger", "first and last row"]], HOLD = ["3 records", "6 keys, 2 distinct", "6 row images", "2 rows"];
    const pop = (t) => ({ o: [t, 0, t + 0.2, 1], y: [t, -8, t + 0.35, 0] }), box = (x, y, w, s, c, t) => g(pop(t), rect(x, y, w, 26, `cellb ${c}`, null, 4) + text(x + w / 2, y + 17.5, s, "m xs ctr"));
    return L.map(([n, d], i) => {
      const y = 22 + i * 88; let s = rect(20, y, 640, 74, "bx", null, 7) + text(36, y + 32, n, "h2") + text(36, y + 52, d, "xs dimt") + line(`M172 ${y}v74`, "rule");
      W.forEach(([k, a, b, c], j) => {
        const t = T[j] + 0.9 + i * 0.25; s += g({ o: [t - 0.5, 0, t - 0.4, 1, t, 1, t + 0.1, 0], x: [t - 0.5, 0, t, 24] }, el("circle", { cx: 172, cy: y + 37, r: 5, class: `dot ${c}` }));
        if (i === 0) s += box(190 + j * 112, y + 24, 100, `${k}: ${a} → ${b}`, c, t);
        if (i === 1) s += box(190 + j * 74, y + 24, 30, k, `${c} key`, t) + box(224 + j * 74, y + 24, 30, k, `${c} key`, t + 0.15);
        if (i === 2) s += box(190 + j * 112, y + 24, 48, `${k}, ${a}`, `${c} dim2`, t) + box(242 + j * 112, y + 24, 48, `${k}, ${b}`, c, t + 0.15);
      });
      if (i === 3) { const t = T.map((q) => q + 1.65); s += g(pop(t[0]), rect(190, y + 24, 120, 26, "cellb g", null, 4) + text(250, y + 41.5, "7: 0 … 1", "m xs ctr")) + g(pop(t[1]), rect(326, y + 24, 120, 26, "cellb r", null, 4) + text(370, y + 41.5, "8: 0 …", "m xs ctr")) + text(406, y + 41.5, "1", "m xs ctr", { o: [t[1], 0, t[1] + 0.2, 1, t[2], 1, t[2] + 0.2, 0], y: [t[2], 0, t[2] + 0.3, -10] }) + text(406, y + 41.5, "0", "m xs ctr", { o: [t[2], 0, t[2] + 0.25, 1], y: [t[2], 10, t[2] + 0.35, 0] }); }
      return s + text(646, y + 41, HOLD[i], "m xs end grn", { o: [11 + i * 0.4, 0, 11.3 + i * 0.4, 1] });
    }).join("");
  },
});

// --- S006 on ZFS: each method against the verdict that was written first ---
export const METHODS = ["Log", "Key ledger", "Append ledger", "Summary ledger"];
const PLAN = [["K01", "Finish order 7"], ["K02", "Change 8, put it back"], ["K03", "The same, in separate commits"], ["K04", "Set 8 to its own value"], ["K05", "Insert 10, delete it again"], ["K06", "Change 8, roll back to a savepoint"], ["K07", "Change 8 in an aborted transaction"], ["K08", "Update a row that isn’t there"], ["K09", "Insert 8 with DO NOTHING"], ["K10", "Delete order 9"], ["K11", "Move 8 to 10 and back"], ["K12", "Move 8 to 10 for good"], ["K13", "Time out before the write"], ["K14", "Time out after the commit"], ["K19", "Set order 7 to 2"]];
// The verdicts of docs/results.md, which are also those of the case records.
export const planned = () => { const c = data("cases"), P = ["K01", "K06", "K07", "K08", "K09", "K14"]; return PLAN.map(([k, t]) => { const v = P.includes(k) ? "PASS" : "FAIL"; if (c[k].runs[0].verdict !== v) throw new Error(`${k} has another verdict in its record`); return [k, t, v]; }); };
export const methods = () => stage({
  id: "art-methods", title: "Four methods, one answer", note: "ZFS, 30 December 2026", H: 448, dur: 15.5, end: 14.2,
  phases: [[0, "Planned", 200], [2.4, "Log", 470], [5.2, "Key", 470], [8, "Append", 470], [10.8, "Summary", 470]],
  label: `Fifteen known cases and the verdict that was planned for each. ${planned().map(([k, , v]) => `${k} ${v}`).join(", ")}. The log, the key ledger, the append ledger and the summary ledger each give the planned verdict in 15 of 15 cases.`,
  foot: "The tool gives no verdict yet. Test code applies the same rule to what each method captured.",
  draw: () => {
    const R = planned(), Y = (i) => 48 + i * 24, X = (m) => 394 + m * 66, T = (m, i) => 2.5 + m * 2.8 + i * 0.13;
    return rect(322, 12, 64, 398, "bx in", null, 6) + text(354, 32, "Planned", "xs ctr") + ["Log", "Key", "Append", "Summary"].map((n, m) => text(X(m) + 30, 32, n, "xs ctr")).join("")
      + seq(4, (m) => rect(X(m) - 4, 42, 68, 26, "cur", { o: [T(m, 0) - 0.3, 0, T(m, 0), 1, T(m, 14) + 0.1, 1, T(m, 14) + 0.4, 0], y: [T(m, 0), 0, T(m, 14), 336] }, 4))
      + R.map(([k, t, v], i) => { const c = v === "PASS" ? "g" : "r", y = Y(i); return line(`M20 ${y + 21}H660`, "rule") + text(292, y + 14, k, "m xs") + text(20, y + 14, t, "xs dimt") + g({ o: [0.2 + i * 0.08, 0, 0.5 + i * 0.08, 1] }, text(354, y + 14, v, `m xs ctr ${TONE[v]}`))
        + seq(4, (m) => g({ o: [T(m, i), 0, T(m, i) + 0.15, 1], s: [T(m, i), 0.6, T(m, i) + 0.3, 1] }, rect(X(m), y, 60, 18, `cellb ${c}`, null, 3) + text(X(m) + 30, y + 13, v, "m xs ctr"))); }).join("")
      + text(20, 432, "Same as planned", "h2") + seq(4, (m) => text(X(m) + 30, 432, "15 of 15", "m xs ctr grn", { o: [T(m, 14) + 0.5, 0, T(m, 14) + 0.8, 1] }));
  },
});

// --- the homepage: one seed, three clones, seen from above ---
const A = 26, B = 13.5;
const slab = (ox, oy, nx, ny) => ({ at: (i, j, z = 0) => [f1(ox + (i - j) * A), f1(oy + (i + j) * B - z)], nx, ny });
const poly = (p, c, k) => el("path", { d: `M${p.map((q) => q.join(" ")).join("L")}Z`, class: c }, k);
const cube = (s, i, j, h, c) => { const p = (a, b, z) => s.at(i + a, j + b, z), u = 0.1, v = 0.9; return poly([p(u, v, 0), p(v, v, 0), p(v, v, h), p(u, v, h)], `${c} sl`) + poly([p(v, u, 0), p(v, v, 0), p(v, v, h), p(v, u, h)], `${c} sr2`) + poly([p(u, u, h), p(v, u, h), p(v, v, h), p(u, v, h)], `${c} st`); };
const tile = (s, i, j, c, k) => poly([s.at(i + 0.1, j + 0.1), s.at(i + 0.9, j + 0.1), s.at(i + 0.9, j + 0.9), s.at(i + 0.1, j + 0.9)], c, k);
export const isometric = () => stage({
  id: "art-blocks", cls: "wideart", title: "What a branch is made of", note: "ZFS blocks", W: 1240, H: 490, dur: 17, end: 11.4,
  phases: [[0, "Clone", 330], [3.6, "Write", 760], [8, "Read the log", 1060], [11.6, "Destroy", 700]],
  label: "A seed of 24 blocks, drawn from above. Three clones share all of its blocks. Each write gives a clone a block of its own, and the seed is never changed. The log of each clone is read into a verdict. Then the clones are destroyed and the seed is still whole.",
  foot: "An illustration. A clone shares every unchanged block with the seed and owns only what it wrote.",
  draw: () => {
    const S = slab(230, 172, 6, 4), CL = [[610, 34, [[1, 1], [4, 2]], "PASS", "K01"], [610, 182, [[1, 1], [2, 3], [5, 0]], "FAIL", "K02"], [610, 330, [[1, 1], [0, 3], [3, 0], [4, 3]], "UNKNOWN", "K15"]], each = (s, f) => seq(s.ny, (j) => seq(s.nx, (i) => f(i, j)));
    // The seed: solid blocks on a base.
    const base = (s, h, c) => { const [a, b, d] = [s.at(-0.3, s.ny + 0.3), s.at(s.nx + 0.3, s.ny + 0.3), s.at(s.nx + 0.3, -0.3)], t = s.at(-0.3, -0.3), dn = (p) => [p[0], f1(p[1] + h)]; return poly([a, b, dn(b), dn(a)], `${c} sl`) + poly([b, d, dn(d), dn(b)], `${c} sr2`) + poly([t, d, b, a], `${c} st`); };
    return base(S, 14, "sbase") + each(S, (i, j) => cube(S, i, j, 9, "sblk")) + text(230, 372, "Seed", "h ctr") + text(230, 394, "24 blocks, read-only", "s dimt ctr") + g({ o: [14.6, 0, 15, 1] }, tick(176, 415) + text(196, 420, "never changed", "s grn"))
      + CL.map(([ox, oy, own, v, name], n) => {
        const s = slab(ox, oy, 6, 4), a = 0.3 + n * 0.7, z = 11.9 + n * 0.5, [ex, ey] = s.at(0, 4), [sx, sy] = S.at(6, 0), d = `M${sx + 12} ${sy}C${sx + 90} ${sy} ${ex - 90} ${ey} ${ex - 14} ${ey}`, [vx, vy] = s.at(6, 2), tone = v === "PASS" ? "g" : v === "FAIL" ? "r" : "a";
        return line(d, "wire", { o: [z, 1, z + 0.5, 0.3] }) + line(d, "flow", { d: [a, 0, a + 0.8, 1, z, 1, z + 0.6, 0] })
          + g({ o: [a + 0.6, 0, a + 1, 1, z, 1, z + 0.6, 0], y: [a + 0.6, -16, a + 1.1, 0, z, 0, z + 0.7, 18] }, base(s, 5, "cbase") + each(s, (i, j) => tile(s, i, j, "ctile"))
            + own.map(([i, j], q) => { const t = 3.9 + n * 0.35 + q * 0.85, [px, py] = s.at(i + 0.5, j + 0.5); return g({ o: [t - 0.45, 0, t - 0.35, 0.9, t, 0.9, t + 0.2, 0] }, line(`M${px} ${f1(py - 44)}V${f1(py - 12)}`, `drop ${q && v !== "PASS" ? tone : "g"}`)) + g({ o: [t, 0, t + 0.12, 1], y: [t, -26, t + 0.4, 0] }, cube(s, i, j, 13, `own3 ${q && v === "FAIL" ? "r" : "g"}`)); }).join("")
            + text(f1(ox + 122), f1(oy + 22), `trial ${"ABC"[n]}`, "s") + text(f1(ox + 122), f1(oy + 39), `${own.length} own blocks`, "xs dimt", { o: [6.6 + n * 0.3, 0, 7 + n * 0.3, 1] }))
          // The log of the trial, read from left to right.
          + line(`M${f1(vx + 20)} ${vy}H890`, "wire") + line(`M${f1(vx + 20)} ${vy}H890`, "flow", { d: [8.1 + n * 0.3, 0, 8.7 + n * 0.3, 1] })
          + rect(890, vy - 24, 330, 48, "bx in", null, 7) + text(906, vy + 5, name, "m dimt") + seq(6, (j) => { const c = j === 0 || j === 5 ? "wsg" : j <= own.length ? `wsg ${j > 1 && v === "FAIL" ? "r" : "g"}` : "bk o", t = 8.6 + n * 0.3 + j * 0.13, gap = v === "UNKNOWN" && j === 3; return gap ? rect(948 + j * 26, vy - 7, 20, 14, "gapb", { o: [t, 0, t + 0.1, 1] }, 2) : rect(948 + j * 26, vy - 7, 20, 14, c, { o: [t, 0, t + 0.1, 1] }, 2); })
          + text(1206, vy + 5, v, `m end ${TONE[v]}`, { o: [9.8 + n * 0.35, 0, 10.1 + n * 0.35, 1], x: [9.8 + n * 0.35, 10, 10.2 + n * 0.35, 0] });
      }).join("")
      + text(890, 104, "Kept after the trial", "s dimt");
  },
});

// --- the noise: slow commits and the ZFS flush share one period. One round takes 5.12 seconds, as it did on the machine ---
const wob = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
export const heartbeat = (NOISE) => stage({
  id: "art-noise", cls: "wideart", title: "Two equal servers, and a burst every 5.12 s", note: "In real time", W: 1240, H: 330, dur: 5.12, end: 0.01, seam: true,
  label: "Commit times of two equal servers, moving past in real time. Every 5.12 seconds, slow commits come in a burst, at the same moment as the ZFS flush.",
  foot: "The spacing of 5.12 s is measured, and the drawing moves at that speed. The heights only illustrate it. It’s a match in time, not a proven cause.",
  more: `<ul class="gauges noise">${NOISE.map(([t, n, lim]) => `<li><p><b>${t}</b><span class="mono">±${n}%, limit ±${lim}%</span></p><span class="gauge" aria-hidden="true"><b style="width:${(n / 0.8).toFixed(1)}%"></b><i style="left:${(lim / 0.8).toFixed(1)}%"></i></span></li>`).join("")}</ul>`,
  draw: () => {
    const P = 420, N = 42, step = P / N, h = (i, s) => { const m = i % N, d = Math.min(m, N - m), burst = d < 4 ? (4 - d) * 17 * (0.55 + 0.75 * wob(m, s)) : 0; return f1(9 + wob(m, s + 3) * 10 + burst); };
    const lane = (y, s, c) => seq(4 * N, (i) => { const q = h(i, s); return rect(f1(i * step - P + 1.5), f1(y - q), 7, q, `nb ${c}${q > 40 ? " hot" : ""}`, null, 1.5); });
    return line("M0 118H1240M0 234H1240", "rule")
      + g({ x: [0, 0, 5.12, P], l: 1 }, lane(118, 1, "") + lane(234, 2, "g") + seq(4, (i) => line(`M${i * P - P} 34V276`, "dashv") + el("circle", { cx: i * P - P, cy: 290, r: 6, class: "dot g" })) + seq(3, (i) => line(`M${i * P - P + 12} 290H${i * P - 12}`, "arr1") + rect(i * P - P / 2 - 36, 279, 72, 22, "mask", null, 0) + text(i * P - P / 2, 295, "5.12 s", "m ctr dimt")))
      + el("rect", { x: 0, y: 0, width: 110, height: 330, class: "fadel" }) + text(20, 30, "Server A", "h2") + text(20, 146, "Server B", "h2") + text(20, 262, "ZFS flush", "h2");
  },
});

// --- funding: one measured run, and what is left of it ---
export const rig = () => stage({
  id: "art-rig", cls: "wideart", title: "One measured run", note: "Two machines, then none", W: 1240, H: 400, dur: 16, end: 14.6,
  phases: [[0, "Send the load", 186], [4, "Write to disk", 660], [8, "Copy the records", 1054], [12, "End the hosts", 660]],
  label: "A load host sends requests over a private network to the measured host, which runs PostgreSQL 18.7 on a ZFS data disk. The records of every run, failed ones included, are copied off. Then both hosts are ended, and the records stay.",
  foot: "A measured run needs both machines at once. The records outlive them.",
  draw: () => {
    const off = { o: [12.3, 1, 13.2, 0.22] };
    return line("M330 190H470", "wire") + g({ o: [12.1, 1, 12.5, 0] }, seq(9, (i) => { const t = 0.4 + i * 1.25; return el("circle", { cx: 332, cy: 182, r: 4.500, class: "dot g" }, { x: [t, 0, t + 0.9, 136], o: [t, 0, t + 0.08, 1, t + 0.82, 1, t + 0.9, 0] }) + el("circle", { cx: 468, cy: 198, r: 3.500, class: "dot w" }, { x: [t + 1.1, 0, t + 1.9, -136], o: [t + 1.1, 0, t + 1.18, 1, t + 1.82, 1, t + 1.9, 0] }); })) + text(400, 166, "private network", "xs dimt ctr") + text(400, 226, "SQL", "m xs dimt ctr")
      + g(off, rect(20, 70, 310, 240, "bx in", null, 9) + text(42, 104, "Load host", "h") + text(42, 126, "4 vCPU, drives the test", "s dimt")
        + seq(22, (i) => { const k = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.7 + 1)), a = 0.2 + i * 0.05; return rect(42 + i * 12.3, f1(286 - 120 * k), 8, f1(120 * k), "wsg g", { h: [a, 0.05, a + 0.7, 1, a + 2.4, 0.55, a + 4.1, 0.95, a + 5.8, 0.6, a + 7.5, 1, a + 9.2, 0.7, 12, 0.8, 12.5, 0.02] }, 1.5); }).replace(/<rect /g, '<rect data-b="1" '))
      + g(off, rect(470, 40, 390, 300, "bx in", null, 9) + text(492, 74, "Measured host", "h") + text(492, 96, "4 vCPU, 32 GiB, a disk of at least 900 GB", "s dimt") + rect(492, 114, 346, 66, "bx", null, 6) + text(508, 138, "PostgreSQL 18.7", "h2") + seq(26, (i) => { const t = 0.9 + i * 0.42; return rect(508 + i * 12.2, 152, 8, 12, "bk o", null, 1.5) + rect(508 + i * 12.2, 152, 8, 12, "wsg g", { o: [t, 0, t + 0.15, 1] }, 1.5); })
        + line("M665 180v28", "wire") + line("M665 180v28", "flow", { d: [4, 0, 4.500, 1] }) + rect(492, 208, 346, 112, "bx", null, 6) + text(508, 232, "ZFS data disk", "h2") + seq(75, (i) => { const x = 508 + (i % 25) * 12.6, y = 246 + Math.floor(i / 25) * 20, t = 4.2 + (i % 25) * 0.13 + Math.floor(i / 25) * 1.1; return rect(f1(x), y, 9, 14, "bk o", null, 1.5) + rect(f1(x), y, 9, 14, i % 11 === 5 ? "wsg" : "own", { o: [t, 0, t + 0.15, 1] }, 1.5); }))
      + line("M860 190H950", "wire") + line("M860 190H950", "flow", { d: [8, 0, 8.6, 1, 12, 1, 12.6, 0] })
      + rect(950, 40, 270, 300, "bx keep", null, 9) + text(972, 74, "Kept records", "h") + text(972, 96, "Failed runs stay as well", "s dimt")
      + seq(7, (i) => { const y = 114 + i * 30, t = 8.6 + i * 0.42, bad = i === 3; return g({ o: [t, 0, t + 0.25, 1], x: [t, -26, t + 0.45, 0] }, rect(972, y, 226, 24, "bx in", null, 4) + line(`M982 ${y + 7}h7l3 3h8v8h-18z`, "fold1") + rect(1012, y + 9, [92, 74, 108, 58, 96, 84, 102][i], 6, bad ? "wsg r" : "wsg", null, 2) + (bad ? text(1190, y + 16.5, "failed", "m xs end redt") : tick(1176, y + 11))); })
      + text(175, 340, "ended", "m ctr dimt", { o: [12.9, 0, 13.3, 1] }) + text(665, 370, "ended", "m ctr dimt", { o: [12.9, 0, 13.3, 1] }) + text(1085, 370, "stays", "m ctr grn", { o: [13.2, 0, 13.6, 1] });
  },
});

// --- small moving marks. They only use CSS ---
const G = (inner) => `<svg class="gly" viewBox="0 0 56 56" aria-hidden="true">${inner}</svg>`;
export const GLYPHS = {
  // A seal that is tried and refused.
  seal: G('<path d="M12 8h26v34H12zM18 17h14M18 24h14M18 31h8"/><g class="gs"><circle class="gf" cx="38" cy="40" r="9"/><path class="gk" d="M34 36l8 8M42 36l-8 8"/></g>'),
  // Power goes away in the middle of a write.
  crash: G('<path class="gd g1" d="M4 30h12l4-12 7 22 5-10h4"/><path class="gb" d="M40 18v24"/><path class="gd g2" d="M44 30h9"/>'),
  // A disk that fills up to its quota.
  quota: G('<path d="M10 14c0-8 36-8 36 0v28c0 8-36 8-36 0zM10 14c0 8 36 8 36 0"/><path class="gq" d="M12 24h32v18c0 7-32 7-32 0z"/><path class="ga" d="M6 24h44"/>'),
  // Twenty cases, one after another.
  cases: G(Array.from({ length: 20 }, (_, i) => `<rect class="gc" style="--i:${i}" x="${5 + (i % 5) * 9.5}" y="${9 + Math.floor(i / 5) * 9.5}" width="7" height="7" rx="1"/>`).join("")),
  // The log and the triggers side by side.
  lanes: G('<path d="M4 16h48M4 40h48"/><rect class="gm" x="4" y="11" width="10" height="10" rx="1.500"/><g class="gn"><rect x="4" y="35" width="10" height="10" rx="1.500"/><rect x="8" y="31" width="10" height="10" rx="1.500"/></g>'),
  // Two curves that should be one.
  noise: G('<path class="gw" d="M-52 28q6.500-16 13 0t13 0 13 0 13 0 13 0 13 0 13 0 13 0 13 0"/><path class="gw w2" d="M-52 28q6.500-7 13 0t13 0 13 0 13 0 13 0 13 0 13 0 13 0 13 0"/>'),
  // Journal: a choice, a source, a day of work, a measurement.
  fork: G('<path d="M4 28h14"/><path class="gd g1" d="M18 28c12 0 8-16 20-16h14"/><path class="gx2" d="M18 28c12 0 8 16 20 16h14"/><circle class="gf2" cx="18" cy="28" r="4"/>'),
  note: G('<path d="M10 6h28l8 8v36H10zM38 6v8h8"/><path class="gt" style="--i:0" d="M17 22h20"/><path class="gt" style="--i:1" d="M17 30h22"/><path class="gt" style="--i:2" d="M17 38h13"/>'),
  days: G(Array.from({ length: 15 }, (_, i) => `<rect class="gc${i === 7 ? " bad" : ""}" style="--i:${i}" x="${4 + (i % 5) * 10}" y="${13 + Math.floor(i / 5) * 11}" width="8" height="8" rx="1"/>`).join("")),
  bars: G([18, 30, 24, 38, 27].map((h, i) => `<rect class="gh" style="--i:${i}" x="${6 + i * 9.5}" y="${46 - h}" width="6" height="${h}" rx="1"/>`).join("") + '<path class="ga" d="M2 14h52"/>'),
};
