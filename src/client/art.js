// Plays the drawings of src/art.mjs while they are on screen, and rolls the figures of a result once with Motion.
import { animate } from "motion/mini";
import { spring as physics } from "motion";
import { $$, calm } from "./env.js";
import { at, look } from "./tween.js";

const held = () => document.documentElement.classList.contains("still");
for (const f of $$(".artf")) {
  const svg = f.querySelector("svg.art"), D = +f.dataset.dur, W = +f.dataset.w, H = +f.dataset.h, seam = "seam" in f.dataset;
  const parts = $$("[data-k]", svg).map((el) => ({ el, k: JSON.parse(el.dataset.k), s: "" }));
  const ph = (f.dataset.ph || "").split(" ").filter(Boolean).map((p) => p.split(",").map(Number)), li = $$(".phs > li", f), bars = li.map((l) => l.firstElementChild);
  let t = 0, last = 0, raf = 0, seen = false, V = W, now = -1;
  const phase = () => { let i = 0; while (i + 1 < ph.length && t >= ph[i + 1][0]) i++; return i; };
  const draw = () => {
    for (const p of parts) { const s = look(p.k, t); if (s !== p.s) { p.s = s; p.el.style.cssText = s; } }
    // Each round starts and ends in a short fade, so nothing jumps back.
    if (!seam && !calm) svg.style.opacity = Math.max(0.02, Math.min(1, t / 0.35 + 0.02, (D - t) / 0.45));
    if (!ph.length) return;
    const i = phase();
    if (V < W) { const c = i ? ph[i - 1][1] + (ph[i][1] - ph[i - 1][1]) * at([0, 0, 0.7, 1], t - ph[i][0]) : ph[0][1]; svg.setAttribute("viewBox", `${Math.max(0, Math.min(W - V, c - V / 2)).toFixed(1)} 0 ${V} ${H}`); }
    const end = ph[i + 1]?.[0] ?? D; bars[i].style.transform = `scaleX(${calm ? 1 : Math.min(1, (t - ph[i][0]) / (end - ph[i][0]))})`;
    if (i !== now) { now = i; li.forEach((l, j) => { l.classList.toggle("on", j === i && !calm); if (j !== i) bars[j].style.transform = `scaleX(${j < i || calm ? 1 : 0})`; }); }
  };
  const loop = (n) => { raf = 0; if (!seen || document.hidden || held()) { last = 0; return; } if (last) t += Math.min(0.06, (n - last) / 1000); last = n; if (t >= D) t -= D; draw(); raf = requestAnimationFrame(loop); };
  const kick = () => { if (calm || raf) return; if (held()) { if (!t) t = +f.dataset.end; draw(); } else if (seen) { last = 0; raf = requestAnimationFrame(loop); } };
  const size = () => {
    const w = svg.parentNode.clientWidth; if (!w) return;
    // On a small screen the picture shows a part and follows the work.
    V = ph.length && w < W * 0.72 ? Math.min(W, Math.max(340, Math.round(w * 1.04))) : W; svg.classList.toggle("cut", V < W); if (V === W) svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    if (calm) t = +f.dataset.end; draw();
  };
  // A press on a phase plays the drawing from there.
  if (!calm) li.forEach((l, i) => { const b = document.createElement("button"); b.type = "button"; b.append(...l.childNodes); l.append(b); b.addEventListener("click", () => { t = ph[i][0] + 0.01; draw(); kick(); }); });
  f.addEventListener("tyn:at", (e) => { t = e.detail; draw(); });
  f.classList.add("live"); new ResizeObserver(size).observe(svg.parentNode); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }, { threshold: 0.15 }).observe(svg.parentNode);
  addEventListener("tyn:still", kick); addEventListener("tyn:view", kick); document.addEventListener("visibilitychange", kick);
}

// --- figures: every digit turns like a counter wheel and stops on its own value. They start on that value too, so no wrong number is ever at rest ---
const span = (c, t = "") => { const s = document.createElement("span"); s.className = c; s.textContent = t; return s; };
const roll = (el) => {
  if (el.rolling) return;
  const say = el.textContent, out = document.createDocumentFragment(), runs = []; out.append(span("sr", say)); el.rolling = true;
  for (const c of say) {
    const d = span("dg", c); d.setAttribute("aria-hidden", "true"); out.append(d); if (!/\d/.test(c)) continue;
    const turns = 10 * (1 + (runs.length >> 1)), strip = span("ds"); for (let i = 0; i < turns + 2; i++) strip.append(span("", String((+c + i) % 10)));
    d.textContent = ""; d.append(span("dk", c), strip); runs.push([strip, turns, runs.length]);
  }
  el.replaceChildren(out);
  const all = runs.map(([s, n, i]) => animate(s, { transform: ["translateY(0%)", `translateY(-${(100 * n / (n + 2)).toFixed(4)}%)`] }, { type: physics, stiffness: 46 - i * 3, damping: 13, delay: i * 0.07 }).finished);
  Promise.all(all).catch(() => {}).then(() => { el.textContent = say; el.rolling = false; });
};
if (!calm) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); if (held()) continue; $$("[data-roll]", e.target).forEach((n, i) => setTimeout(roll, i * 90, n)); e.target.classList.add("rolled"); } }, { threshold: 0.35 });
  for (const b of $$("[data-rolls]")) {
    io.observe(b);
    // Moving the pointer onto a figure turns it once more. A page that scrolls under a resting pointer doesn't.
    if (b.matches("dl")) for (const d of b.children) {
      let did = false; d.addEventListener("pointerleave", () => (did = false));
      d.addEventListener("pointermove", (e) => { if (did || e.pointerType !== "mouse" || !(e.movementX || e.movementY)) return; did = true; if (!held()) roll(d.querySelector("[data-roll]")); });
    }
  }
}

