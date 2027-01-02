// The architecture page: plays the drawing of one trial, folds a log into rows, and walks through the verdict rules.
// Every picture is a function of the time t, so any step can be shown at once, forwards or backwards.
import { $, $$, calm, element as el } from "./env.js";
const ease = (p) => p < 0 ? 0 : p > 1 ? 1 : p * p * (3 - 2 * p);
const seen = (el, on, off, margin = "0px") => new IntersectionObserver(([e]) => e.isIntersecting ? on() : off(), { threshold: 0.3, rootMargin: margin }).observe(el);

const map = $("one-trial");
if (map) {
  const svg = map.querySelector("svg.am-svg"), view = map.querySelector(".am-view"), li = $$(".am-steps > li", map), N = li.length, LONG = [4.2, 4.6, 6.4, 4.4, 7.6, 4.8, 6.4, 5.2, 4.8];
  const parts = $$("[data-in],[data-out],[data-lit],[data-act]", svg).map((el) => ({ el, in: +(el.dataset.in || 0), out: +(el.dataset.out || 99), lit: el.dataset.lit?.split(" ").map(Number), act: el.dataset.act?.split(" ").map(Number) }));
  const flows = $$(".flow", svg).map((el) => { const [n, a, b] = el.dataset.w.split(" ").map(Number), len = el.getTotalLength(); el.style.strokeDasharray = `${len} ${len + 9}`; return { el, n, a, b, len }; });
  const pk = $$(".pk", svg), scan = svg.querySelector(".scan"), cams = li.map((l) => l.dataset.cam.split(" ").map(Number));
  let t = 1, auto = !calm, hold = 0, inView = false, touched = false, last = 0, raf = 0, step = 0, W = 1240, H = 690;
  const size = () => { const w = view.clientWidth; if (!w) return; const near = w < 1000; W = near ? Math.max(372, Math.min(1240, w * 1.02)) : 1240; H = near ? W * (view.clientHeight / w) : 690; draw(); };
  const draw = () => {
    const n = Math.min(N, Math.floor(t + 1e-6)), p = t - n;
    for (const k of parts) {
      const on = t >= k.in && t < k.out; if (k.on !== on) { k.on = on; k.el.classList.toggle("in", on); }
      if (k.lit) { const l = t >= k.lit[0] && t < k.lit[1]; if (k.l !== l) { k.l = l; k.el.classList.toggle("lit", l); } }
      if (k.act) { const a = k.act.includes(n); if (k.a !== a) { k.a = a; k.el.classList.toggle("act", a); } }
    }
    let dot = null;
    for (const f of flows) {
      const q = n > f.n ? 1 : n < f.n ? 0 : ease((p - f.a) / (f.b - f.a)); if (q !== f.q) { f.q = q; f.el.style.strokeDashoffset = f.len * (1 - q) + (q ? 0 : 4); f.el.classList.toggle("now", n === f.n && q > 0); }
      if (f.now !== (n === f.n)) { f.now = n === f.n; f.el.classList.toggle("now", f.now && q > 0); }
      if (q > 0 && q < 1) dot = f.el.getPointAtLength(f.len * q);
    }
    for (const c of pk) { c.classList.toggle("in", !!dot); if (dot) { c.setAttribute("cx", dot.x); c.setAttribute("cy", dot.y); } }
    scan.setAttribute("x", 328 + 524 * ease((t - 7.02) / 0.38));
    if (W < 1240) { // On a small screen the picture follows the work.
      const c = cams[n - 1], from = n > 1 ? cams[n - 2] : c, lead = ease(p / 0.12), go = ease((p - 0.2) / 0.5);
      const x = from[2] + (c[0] - from[2]) * lead + (c[2] - c[0]) * go, y = from[3] + (c[1] - from[3]) * lead + (c[3] - c[1]) * go, w2 = W / 2, h2 = H / 2;
      svg.setAttribute("viewBox", `${Math.max(0, Math.min(1240 - W, x - w2)).toFixed(1)} ${Math.max(0, Math.min(690 - H, y - h2)).toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}`);
    } else if (svg.getAttribute("viewBox") !== "0 0 1240 690") svg.setAttribute("viewBox", "0 0 1240 690");
    li[n - 1].firstElementChild.firstElementChild.style.transform = `scaleX(${Math.min(1, p)})`;
    if (n !== step) { step = n; li.forEach((l, i) => { const b = l.firstElementChild; l.classList.toggle("on", i === n - 1); i === n - 1 ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); if (i !== n - 1) b.firstElementChild.style.transform = `scaleX(${i < n - 1 ? 1 : 0})`; }); }
  };
  const label = () => { const on = auto || hold; map.classList.toggle("playing", !!on); $("am-play").lastElementChild.textContent = on ? "Pause" : t > N + 0.98 ? "Replay" : "Play"; };
  const tick = (now) => {
    raf = 0; if (!inView || !(auto || hold)) { last = 0; return; }
    const d = last ? Math.min(0.06, (now - last) / 1000) : 0; last = now;
    const n = Math.min(N, Math.floor(t + 1e-6)); let u = t + d / LONG[n - 1];
    if (hold && u >= hold + 0.999) { u = hold + 0.999; hold = 0; label(); } else if (u >= N + 0.999) { u = N + 0.999; auto = false; label(); }
    t = u; draw(); raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf && inView) { last = 0; raf = requestAnimationFrame(tick); } };
  // A pressed step plays by itself and then waits. With less motion it is shown complete.
  const to = (n) => { n = Math.max(1, Math.min(N, n)); touched = true; auto = false; if (calm) { t = n + 0.999; hold = 0; } else { t = n; hold = n; } draw(); label(); run(); $("am-said").textContent = `Step ${n} of ${N}: ${li[n - 1].querySelector("h3").lastChild.textContent}`; };
  li.forEach((l, i) => { const b = l.firstElementChild; b.hidden = false; b.addEventListener("click", () => to(i + 1)); });
  $("am-prev").addEventListener("click", () => to(step - 1)); $("am-next").addEventListener("click", () => to(step + 1));
  $("am-play").addEventListener("click", () => { touched = true; if (auto || hold) { auto = false; hold = 0; } else { if (t > N + 0.98) t = 1; auto = true; } label(); run(); });
  map.querySelector(".am-keys").hidden = false; map.classList.add("live"); if (calm) { t = N + 0.999; $("am-play").hidden = true; }
  new ResizeObserver(size).observe(view); size(); label();
  seen(view, () => { inView = true; run(); }, () => { inView = false; });
}

// --- the reducer: one record at a time, for four public cases ---
const fold = $("fold");
if (fold) {
  const DATA = JSON.parse($("fold-data").textContent), rec = $("fold-rec"), body = $("fold-rows"), range = $("fold-at"), said = $("fold-said"); let c = 0, i = 0, timer = 0;
  const cell = (v, was) => el("td", was !== undefined && was !== v ? { class: "fl" } : {}, v);
  const show = () => {
    const d = DATA[c], keys = {}; let before = {};
    d.f.slice(0, i).forEach((f, n) => { if (n === i - 1) before = structuredClone(keys); for (const [k, a, z] of f[2] || []) (keys[k] ||= [a, z])[1] = z; });
    [...rec.children].forEach((l, n) => { l.classList.toggle("on", n === i - 1); l.classList.toggle("todo", n >= i); });
    const ks = Object.keys(keys).sort((a, b) => a - b), end = i === d.f.length;
    const rows = ks.map((k) => {
      const [a, z] = keys[k], b = before[k];
      const result = a === z ? el("span", { class: "same" }, "touched, put back") : el("span", { class: "diff" }, "changed");
      return el("tr", b ? {} : { class: "new" }, el("th", { scope: "row" }, "order " + k),
        cell(a, b?.[0]), cell(z, b?.[1]), el("td", {}, end ? result : ""));
    });
    if (!rows.length) rows.push(el("tr", {}, el("td", { colspan: 4, class: "none" }, "No row touched yet")));
    body.replaceChildren(...rows);
    range.max = d.f.length; range.value = i; range.setAttribute("aria-valuetext", i ? `Record ${i} of ${d.f.length}: ${d.f[i - 1][0]}` : "Before the first record"); $("fold-cnt").textContent = `${i} of ${d.f.length}`;
    $("fold-play").textContent = timer ? "Pause" : end ? "Replay" : "Play";
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const play = () => { stop(); if (i >= DATA[c].f.length) i = 0; timer = setInterval(() => { i++; if (i >= DATA[c].f.length) stop(); show(); }, 900); show(); };
  const load = (n, go) => {
    stop(); c = n; $("fold-note").textContent = DATA[n].n;
    rec.replaceChildren(...DATA[n].f.map(([a, b, , k]) =>
      el("li", { class: k || "" }, el("b", {}, a), el("span", {}, b))));
    i = DATA[n].f.length;
    if (go && !calm) { i = 0; play(); } else show();
  };
  fold.querySelector("fieldset").addEventListener("change", (e) => { load(+e.target.value, true); if (calm) said.textContent = DATA[c].n; });
  range.addEventListener("input", () => { stop(); i = +range.value; show(); });
  $("fold-play").addEventListener("click", () => timer ? (stop(), show()) : play());
  $("fold-keys").hidden = false; if (calm) $("fold-play").hidden = true; load(0);
  if (!calm) { let once = false; seen(fold, () => { if (!once) { once = true; if (!fold.matches(":focus-within")) load(c, true); } }, () => { if (timer) { stop(); show(); } }); }
}

// --- the verdict rules: a case falls through them until one applies ---
const rules = $("rules");
if (rules) {
  const rows = $$("ol > li", rules), chips = $$(".rc button", rules), out = $("rules-out"); let timer = 0;
  const pick = (b, play) => {
    clearInterval(timer); const at = +b.dataset.r; let k = play && !calm ? -1 : at;
    chips.forEach((x) => x.setAttribute("aria-pressed", x === b));
    const paint = () => { rows.forEach((r, i) => { r.classList.toggle("past", i < k || (i === k && k < at)); r.classList.toggle("hit", i === at && k >= at); r.classList.toggle("at", i === k); }); out.classList.toggle("wait", k < at); };
    out.replaceChildren(el("p", { class: "mono" }, b.dataset.k), el("p", {}, el("b", {}, b.dataset.t)), el("p", { class: "dim" }, b.dataset.w));
    out.className = "rout " + b.dataset.v; paint();
    if (k < at) timer = setInterval(() => { k++; paint(); if (k >= at) clearInterval(timer); }, 190);
  };
  rules.addEventListener("click", (e) => { const b = e.target.closest(".rc button"); if (b) pick(b, true); });
  const first = chips.find((b) => b.dataset.k === "K02"); rules.classList.add("live"); rules.querySelector(".rc").hidden = false; pick(first);
  if (!calm) { let once = false; seen(rules, () => { if (!once) { once = true; pick(first, true); } }, () => {}); }
}
// Drawings that only move while someone can see them.
for (const el of $$(".moves")) new IntersectionObserver(([e]) => el.classList.toggle("run", e.isIntersecting), { threshold: 0.15 }).observe(el);
