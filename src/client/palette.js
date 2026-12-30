// Search box: the index is only fetched when it is first opened.
import { $, $$, spring } from "./env.js";
const box = $("find"), input = $("find-in"), list = $("find-out"), root = document.documentElement.dataset.root || "";
const link = window.tynLink || ((u) => u === "" ? root || "./" : u[0] === "#" ? (root || "./") + u : root + u);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
let at = 0, found = [];
const load = async () => { window.tynSearch ||= await (await fetch(`${root}search.json`)).json(); };
const pick = (i) => {
  at = Math.max(0, Math.min(found.length - 1, i)); const all = $$("[role=option]", list);
  all.forEach((o, k) => o.setAttribute("aria-selected", k === at));
  const o = all[at]; if (o) { input.setAttribute("aria-activedescendant", o.id); o.scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant");
};
const draw = () => {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean), all = window.tynSearch || [];
  if (!words.length) found = all.filter((x) => x[0] === "Pages" || x[0] === "Sections");
  else {
    const score = (x) => { const t = x[1].toLowerCase(), d = `${t} ${x[2]} ${x[0]}`.toLowerCase(); if (!words.every((w) => d.includes(w))) return 0; return 1 + (words.every((w) => t.includes(w)) ? 4 : 0) + (t.startsWith(words[0]) ? 6 : 0) + (x[0] === "Pages" ? 3 : 0); };
    const best = {}; found = all.map((x) => [score(x), x]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 40);
    for (const [s, x] of found) best[x[0]] = Math.max(best[x[0]] || 0, s);
    found = found.sort((a, b) => best[b[1][0]] - best[a[1][0]] || (a[1][0] < b[1][0] ? -1 : a[1][0] > b[1][0] ? 1 : b[0] - a[0])).map((x) => x[1]);
  }
  const hi = (t) => { let h = esc(t); for (const w of words) h = h.replace(new RegExp(`(${esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?![^<]*>)`, "i"), "<mark>$1</mark>"); return h; };
  let g = ""; list.innerHTML = found.map((x, i) => { const h = x[0] === g ? "" : `<li class="mt" role="presentation">${(g = x[0])}</li>`; return `${h}<li role="option" id="fo-${i}" data-i="${i}"><b>${hi(x[1])}</b><span>${esc(x[2])}</span></li>`; }).join("");
  $("find-n").textContent = found.length ? `${found.length} result${found.length === 1 ? "" : "s"}` : "Nothing matches. Try a shorter word.";
  pick(0);
};
const go = (i) => { const x = found[i]; if (!x) return; box.close(); const [u, id] = x[3].split("?"); if (id) window.tynCase ? window.tynCase(id) : sessionStorage.setItem("tyn-case", id); location.href = link(u); if (id) dispatchEvent(new Event("hashchange")); };
const open = async () => { if (box.open) return; input.value = ""; box.showModal(); spring(box, { opacity: [0, 1], y: [-14, 0], scale: [0.98, 1] }); await load().catch(() => {}); draw(); };
for (const b of $$("[data-find]")) { b.hidden = false; b.addEventListener("click", open); }
input.addEventListener("input", draw);
input.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pick(at + d); } else if (e.key === "Enter") { e.preventDefault(); go(at); } });
list.addEventListener("click", (e) => { const o = e.target.closest("[role=option]"); if (o) go(+o.dataset.i); });
list.addEventListener("pointermove", (e) => { const o = e.target.closest("[role=option]"); if (o && +o.dataset.i !== at) { at = +o.dataset.i; $$("[role=option]", list).forEach((x, k) => x.setAttribute("aria-selected", k === at)); } });
box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
document.addEventListener("keydown", (e) => { if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !e.target.closest("input,textarea,select,[contenteditable]"))) { e.preventDefault(); open(); } });
