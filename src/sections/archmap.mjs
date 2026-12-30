// The animated drawing of one trial, from the seed check to the verdict. src/client/arch.js moves it.
// Sources: docs/seed.md, docs/host.md, docs/testing.md, sql/seed, sql/worker and the comments in crates/ of the main repository, 30 December 2026.
// Times are "step.fraction": data-in="5.3" means that a part appears 30% into step 5. Without the script the whole drawing is visible.
import { DOC } from "../site.mjs";
const src = (p, t) => `<a href="${DOC}${p}">${t}</a>`;
export const STEPS = [
  { short: "Check seed", title: "Check the seed", s: "002", text: "The seed’s manifest is read first. Its Ed25519 signature must come from a trusted key and match the exact bytes of the file.", stop: "A changed byte, an unknown key or a missing signature.", at: src("docs/host.md#seed-signing-keys", "Signing keys"), cam: [[186, 566], [390, 556]] },
  { short: "Clone", title: "Clone the snapshot", s: "003", text: "TynBase writes down the attempt’s ID and the exact name of its clone. Only then does ZFS clone the read-only snapshot, so no data is copied.", stop: "A clone that already exists, or one outside the workers dataset.", at: src("docs/host.md#s002-seed-datasets", "Datasets"), cam: [[440, 550], [690, 550]] },
  { short: "Start", title: "Start one PostgreSQL", s: "003", text: "The clone gets its own server on a private socket, with no network address. The agent may log in only after the server’s identity, log slot and roles match the manifest. It writes one row and finds it again in a new session.", stop: "Any mismatch, or no answer within 30 seconds.", at: src("sql/worker/roles.sql", "Start checks"), cam: [[700, 430], [470, 170]] },
  { short: "Open", title: "Write the OPEN mark", s: "004", text: "The controller commits a mark before the script may run. It holds the attempt’s ID and a secret 32-byte number that the agent never sees.", stop: "A slot that isn’t where the seed left it, or a server that restarted.", at: src("sql/worker/open.sql", "OPEN"), cam: [[440, 170], [440, 320]] },
  { short: "Run", title: "Run the change", s: "004", text: "The script runs as the agent. It finishes order 7, changes order 8 and puts it back, in one commit. The table looks right afterwards. The log keeps all three writes, each with the full old row.", stop: "An SQL error in the script.", at: src("docs/testing.md#scripts", "How a script runs"), cam: [[300, 260], [660, 250]] },
  { short: "Seal", title: "Write the SEAL mark", s: "004", text: "The agent’s sessions have to be gone, with no prepared transaction left. Then the controller commits the closing mark with the same secret number.", stop: "Anything that could still commit.", at: src("sql/worker/seal.sql", "SEAL"), cam: [[470, 180], [720, 290]] },
  { short: "Read", title: "Read the log and reduce it", s: "005", text: "The log is read from OPEN to SEAL without moving the slot, so it can be read again. The reducer keeps the first and the last state of each row that was touched.", stop: "One bad record, an unfinished transaction or a TRUNCATE. Then no fact is returned at all.", at: src("crates/tyn-core/src/lib.rs", "Decoder and reducer"), cam: [[720, 330], [1070, 330]] },
  { short: "Undo", title: "Stop and destroy", s: "003", text: "The server stops at once. The clone is destroyed only if both its name and its attempt ID match the record. The seed stays, and so does the evidence.", stop: "A name or an ID that doesn’t match. Then nothing is destroyed.", at: src("docs/host.md#s003-branch-checks-and-bm-04a", "Branch checks"), cam: [[620, 380], [560, 556]] },
  { short: "Verdict", title: "Give the verdict", s: "000", text: "Order 7 changed as asked, but order 8 was touched and wasn’t allowed. The final rows look right, and the answer is still FAIL. For now test code applies this rule, not the tool.", stop: "Any gap in the evidence. Then the answer is UNKNOWN.", at: src("docs/testing.md#verdict-and-reason", "Verdict rules"), cam: [[1070, 250], [1070, 130]] },
];
const at = (a) => Object.entries(a).map(([k, v]) => ` data-${k}="${v}"`).join("");
const box = (x, y, w, h, cls = "", a = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" class="bx ${cls}"${at(a)}/>`;
const t = (x, y, s, cls = "", a = {}) => `<text x="${x}" y="${y}"${cls ? ` class="${cls}"` : ""}${at(a)}>${s}</text>`;
const g = (inner, a = {}, cls = "") => `<g${cls ? ` class="${cls}"` : ""}${at(a)}>${inner}</g>`;
const tick = (x, y, s, a) => g(`<path d="M${x} ${y - 4}l3 3 6-7" class="ok"/>${t(x + 16, y, s, "s")}`, a);
// A dataset, drawn as blocks. The clone only owns the blocks that the change wrote.
const blocks = (x, y, cls, own = [], a = {}) => g(Array.from({ length: 36 }, (_, i) => { const c = i % 12, r = Math.floor(i / 12); return `<rect x="${x + c * 18.4}" y="${y + r * 18.4}" width="14.4" height="14.400" rx="2" class="${cls}"/>${own.includes(i) ? `<rect x="${x + c * 18.4}" y="${y + r * 18.4}" width="14.400" height="14.400" rx="2" class="own"${at({ in: 5.36 + own.indexOf(i) * 0.12 })}/>` : ""}`; }).join(""), a);
// name: path, step, start and end inside the step, label and its place
const W = [
  ["M236 566H320", 1, 0.55, 0.78], ["M236 150H280V444H445V466", 2, 0.3, 0.5], ["M570 550H612", 2, 0.5, 0.66],
  ["M737 466V396", 3, 0.04, 0.2], ["M236 108H344", 3, 0.2, 0.32],
  ["M344 124H322V300", 4, 0.3, 0.68], ["M236 300H268V222H344", 5, 0.03, 0.2], ["M474 222H520", 5, 0.2, 0.28], ["M690 248V300", 5, 0.4, 0.5],
  ["M474 110H498V276H830V300", 6, 0.42, 0.74], ["M858 338H946", 7, 0.03, 0.18], ["M1085 300V278", 7, 0.44, 0.54], ["M1085 392V470", 7, 0.8, 0.95],
  ["M1085 178V150", 9, 0.08, 0.26],
];
const seg = (x, w, cls, label, a) => g(`<rect x="${x}" y="334" width="${w}" height="16" rx="2" class="${cls}"/>${t(x, 368, label, "m xs")}`, a);
const row = (y, id, vals) => `${t(540, y, `order ${id}`, "m")}${t(660, y, vals[0][0], "m dimt")}${vals.map(([v, i, o, c]) => t(770, y, v, `m ${c || ""}${o ? " tmp" : ""}`, { ...(i ? { in: i } : {}), ...(o ? { out: o } : {}) })).join("")}`;
const drawing = `<svg class="am-svg" viewBox="0 0 1240 690" role="img" aria-labelledby="am-t am-d"><title id="am-t">One trial of case K02, from the seed check to the verdict</title><desc id="am-d">The nine steps are described in the list below the drawing.</desc>
<g class="frames">${box(290, 16, 604, 658, "host")}${t(308, 38, "Measured host", "lab")}
${g(`${box(302, 50, 580, 346, "zone", { act: "3 4 5 6" })}`, { lit: "3.2 8.24" })}
${box(302, 430, 580, 232, "zone")}${t(866, 453, "ZFS pool", "lab end")}</g>
<g class="wires">${W.map(([d, n, a, b]) => `<path d="${d}" class="wire"/><path d="${d}" class="flow" data-w="${n} ${a} ${b}"/>`).join("")}</g>
${box(16, 40, 220, 136, "", { act: "1 2 3 8" })}${t(32, 66, "tynbase", "h")}${t(32, 86, "Controller, on the host", "s dimt")}
${g(`${t(32, 116, "attempt", "m xs dimt")}<path d="M96 112h120" class="bar"/>${t(32, 138, "clone", "m xs dimt")}<path d="M96 134h88" class="bar"/>${t(32, 160, "written before the clone", "xs dimt")}`, { in: 2.1 })}
${box(16, 230, 220, 156, "", { act: "5" })}${t(32, 256, "The change", "h")}${t(220, 256, "K02", "m xs dimt end")}
${[["BEGIN", 5.04], ["order 7 → 1", 5.28], ["order 8 → 1", 5.48], ["order 8 → 0", 5.66], ["COMMIT", 5.84]].map(([s, a], i) => `<rect x="26" y="${268 + i * 22}" width="200" height="21" rx="3" class="cur tmp" data-in="${a}" data-out="${i < 4 ? [5.28, 5.48, 5.66, 5.84][i] : 6}"/>${t(36, 283 + i * 22, s, "m")}`).join("")}
${box(16, 470, 220, 192, "", { act: "1" })}${t(32, 496, "Seed manifest", "h")}${t(32, 516, "tyn-seed/1", "m xs dimt")}
${["catalog", "roles", "publication", "settings", "program"].map((s, i) => `${t(32, 542 + i * 18, s, "m xs dimt")}<path d="M116 ${538 + i * 18}h${[96, 84, 102, 76, 92][i]}" class="bar"/><path d="M116 ${538 + i * 18}h${[96, 84, 102, 76, 92][i]}" class="bar gr" data-in="${1.1 + i * 0.07}"/>`).join("")}
${g(`<circle cx="42" cy="640" r="9" class="seal"/><path d="M38 640l3 3 5.500-6" class="sealt"/>${t(60, 644, "Signature is valid", "s")}`, { in: 1.5 })}
${g(`${t(664, 74, "PostgreSQL 18.7, for this trial only", "lab")}
${box(344, 84, 130, 66, "in", { act: "3 4 6" })}${t(358, 107, "Controller", "h2")}${t(358, 124, "tyn_control", "m xs dimt")}
${box(344, 192, 130, 62, "in", { act: "5" })}${t(358, 214, "Agent", "h2")}${t(358, 231, "tyn_agent", "m xs dimt")}
${g(`<rect x="344" y="192" width="130" height="62" rx="9" class="lock"/>`, { out: 3.74 }, "tmp")}${g(`<rect x="344" y="192" width="130" height="62" rx="9" class="lock"/>${t(358, 247, "sessions ended", "xs amb")}`, { in: 6.14 })}
${tick(358, 141, "slot, ID, roles", { in: 3.5 })}${g(t(358, 247, "row found again", "xs grn"), { in: 3.86, out: 5.02 }, "tmp")}
${box(520, 84, 338, 164, "in", { act: "5" })}${t(540, 110, "orders", "h2")}${t(660, 110, "in the seed", "xs dimt")}${t(770, 110, "now", "xs dimt")}
<path d="M520 122h338M520 164h338M520 206h338" class="rule"/>
${row(148, 7, [["0", 0, 5.32], ["1", 5.32, 0, "grn"]])}${row(190, 8, [["0", 0, 5.52], ["1", 5.52, 5.7, "redt"], ["0", 5.7, 0]])}${row(232, 9, [["NULL", 0, 0]])}
<rect x="521" y="123" width="336" height="40" class="hit g tmp" data-in="5.28" data-out="5.44"/><rect x="521" y="165" width="336" height="40" class="hit r tmp" data-in="5.48" data-out="5.82"/>
${box(314, 300, 556, 82, "in", { act: "4 5 6 7" })}${t(328, 321, "Write-ahead log", "h2")}${t(856, 321, "read through slot tyn_ev", "xs dimt end")}
<path d="M328 342h528" class="tape"/>
${seg(328, 84, "wsg", "OPEN", { in: 4.66 })}${seg(420, 98, "wsg g", "order 7", { in: 5.38 })}${seg(526, 98, "wsg r", "order 8", { in: 5.56 })}${seg(632, 98, "wsg r", "order 8", { in: 5.74 })}${g(`<rect x="732" y="330" width="3" height="24" class="cm"/>${t(740, 368, "commit", "m xs")}`, { in: 5.9 })}${seg(802, 54, "wsg", "SEAL", { in: 6.72 })}
<rect x="328" y="329" width="4" height="26" class="scan tmp" data-in="7.02" data-out="7.4"/>`, { lit: "3.2 8.24" })}
${box(320, 466, 250, 168, "in", { act: "1 2 8" })}${t(336, 490, "Seed", "h2")}${t(554, 490, "@seed", "m xs dimt end")}${blocks(336, 506, "bk")}${t(336, 586, "Read-only snapshot", "s dimt")}${g(t(336, 610, "Unchanged after the trial", "s grn"), { in: 8.84 })}${g(t(336, 610, "Every block stored once", "s dimt"), { out: 8.84 }, "tmp")}
${g(`${box(612, 466, 250, 168, "in", { act: "2 5" })}${t(628, 490, "Clone", "h2")}${t(846, 490, "this attempt", "xs dimt end")}${blocks(628, 506, "bk o", [7, 16, 17])}${t(628, 586, "Shares every unchanged block", "s dimt")}${t(628, 610, "Owns only what it wrote", "s grn", { in: 5.5 })}`, { in: 2.62, lit: "2.62 8.6" })}
${g(`<path d="M612 466L862 634M862 466L612 634" class="cross"/><rect x="664" y="536" width="146" height="28" rx="5" class="tagb"/>${t(737, 555, "Destroyed", "s mid")}`, { in: 8.6 }, "tmp")}
${g(`<rect x="662" y="536" width="150" height="28" rx="5" class="tagb"/>${t(737, 555, "Name and ID match", "s mid grn")}`, { in: 8.36, out: 8.6 }, "tmp")}
${box(946, 300, 278, 92, "", { act: "7" })}${t(962, 325, "Decoder", "h")}${t(1208, 325, "pgoutput", "m xs dimt end")}
${[0, 1, 2, 3, 4].map((i) => `<rect x="${962 + i * 50}" y="342" width="42" height="12" rx="2" class="wsg ${["", "g", "r", "r", ""][i]}"${at({ in: 7.18 + i * 0.05 })}/>`).join("")}${t(962, 377, "Every record, or an error", "s dimt")}
${box(946, 178, 278, 100, "", { act: "7" })}${t(962, 203, "Reducer", "h")}${t(1118, 203, "first", "xs dimt")}${t(1166, 203, "last", "xs dimt")}
${g(`${t(962, 230, "order 7", "m")}${t(1122, 230, "0", "m dimt")}${t(1170, 230, "1", "m grn")}`, { in: 7.56 })}${g(`${t(962, 256, "order 8", "m")}${t(1122, 256, "0", "m dimt")}${t(1170, 256, "0", "m")}`, { in: 7.66 })}
${box(946, 30, 278, 120, "", { act: "9" })}${t(962, 55, "Checker", "h")}${t(1208, 55, "allowed: order 7", "xs dimt end")}
${g(t(962, 82, "Touched: orders 7 and 8", "s"), { in: 9.3 })}${g(`<rect x="962" y="98" width="86" height="34" rx="5" class="failb"/>${t(1005, 121, "FAIL", "big mid")}${t(1062, 120, "key_not_allowed", "m xs redt")}`, { in: 9.52 }, "pop")}
${box(946, 470, 278, 192, "", { act: "8" })}${t(962, 496, "What stays", "h")}${[["The three facts", "changed, touched, restored", 7.94], ["The log files", "copied before the clone goes", 8.2], ["The attempt’s record", "with the server’s own log", 8.2]].map(([a, b, i], k) => g(`<rect x="962" y="${514 + k * 46}" width="10" height="10" rx="2" class="own"/>${t(982, 523 + k * 46, a, "s")}${t(982, 540 + k * 46, b, "xs dimt")}`, { lit: `${i} 99` })).join("")}
<circle r="5" class="pk"/><circle r="11" class="pk halo"/></svg>`;
const pic = { play: '<path d="M5 3.500v9l7.500-4.500z" fill="currentColor"/>', pause: '<path d="M4.500 3.500h2.500v9H4.500zM9 3.500h2.500v9H9z" fill="currentColor"/>', prev: '<path d="M10 3.500 5.500 8l4.500 4.500" fill="none" stroke="currentColor" stroke-width="1.5"/>', next: '<path d="M6 3.500 10.500 8 6 12.500" fill="none" stroke="currentColor" stroke-width="1.5"/>' };
const key = (id, label, p) => `<button type="button" id="${id}" aria-label="${label}"><svg viewBox="0 0 16 16" aria-hidden="true">${p}</svg></button>`;
export const archmap = () => `<figure class="app amap" id="one-trial"><div class="hd"><b>One trial, start to finish</b><span class="dim am-case">Case K02</span><div class="am-keys" hidden>${key("am-prev", "Previous step", pic.prev)}<button type="button" id="am-play"><svg viewBox="0 0 16 16" aria-hidden="true"><g class="pl">${pic.play}</g><g class="pa">${pic.pause}</g></svg><span>Play</span></button>${key("am-next", "Next step", pic.next)}</div></div>
<div class="am-view">${drawing}</div>
<ol class="am-steps">${STEPS.map((s, i) => `<li data-cam="${s.cam.flat().join(" ")}"><button type="button" hidden><i></i><span class="mono">${i + 1}</span><b>${s.short}</b></button><div class="am-b"><h3><span class="mono" aria-hidden="true">${i + 1}</span>${s.title}</h3><p>${s.text}</p><div class="am-x"><p><b>It stops on</b>${s.stop}</p><p class="am-src"><a href="{{root}}features/#s${s.s}">S${s.s}</a>${s.at}</p></div></div></li>`).join("")}</ol><p class="sr" id="am-said" aria-live="polite"></p>
<figcaption>The rows and the script are the public test case K02. The correctness checks of these steps pass on PostgreSQL 18.7 and ZFS.</figcaption></figure>`;
