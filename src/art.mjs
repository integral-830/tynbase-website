// The frame for a drawing that plays by itself: a picture, the names of its phases and one line below. src/client/art.js plays it.
import { look } from "./client/tween.js";
let rest = 0;
const list = (a) => Object.entries(a).filter(([, v]) => v !== undefined && v !== "").map(([n, v]) => ` ${n}="${v}"`).join("");
// One part of a drawing. k holds its movement, see src/client/tween.js.
export const el = (tag, a, k, inner = "") => {
  const open = `${tag}${list(a)}${k ? ` data-k='${JSON.stringify(k)}' style="${look(k, rest)}"` : ""}`;
  return tag === "g" || tag === "text" || tag === "a" ? `<${open}>${inner}</${tag}>` : `<${open}/>`;
};
export const rect = (x, y, w, h, c, k, r = 3) => el("rect", { x, y, width: w, height: h, rx: r, class: c }, k);
export const line = (d, c, k) => el("path", { d, class: c, pathLength: k?.d ? 1 : undefined }, k);
export const text = (x, y, t, c = "", k) => el("text", { x, y, class: c }, k, t);
export const g = (k, inner, c) => el("g", { class: c }, k, inner);
export const tick = (x, y, k, c = "ok") => line(`M${x} ${y}l4 4 8-9`, c, k);
// phases: [start in seconds, name, middle of the picture on a small screen]
export const stage = ({ id, title, note = "", W = 680, H = 380, dur, end = dur - 0.6, phases = [], label, draw, foot = "", cls = "", seam = false, more = "" }) => {
  rest = end;
  const ph = phases.map((p) => `${p[0]},${p[2] ?? W / 2}`).join(" ");
  return `<figure class="app viz artf ${cls}"${id ? ` id="${id}"` : ""} data-dur="${dur}" data-end="${end}" data-w="${W}" data-h="${H}"${seam ? " data-seam" : ""}${ph ? ` data-ph="${ph}"` : ""}><div class="hd"><b>${title}</b><span class="dim">${note}</span></div><div class="artv"><svg class="am-svg art" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${draw()}</svg></div>${phases.length ? `<ol class="phs">${phases.map((p) => `<li><i aria-hidden="true"></i><span>${p[1]}</span></li>`).join("")}</ol>` : ""}${more}${foot ? `<figcaption>${foot}</figcaption>` : ""}</figure>`;
};
