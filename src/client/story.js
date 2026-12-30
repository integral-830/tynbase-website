// The two runs play once when the drawing comes into view: both move through time together and end in the same rows, then their verdicts part.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { $$, calm } from "./env.js";
gsap.registerPlugin(ScrollTrigger);
const box = document.querySelector(".story"), svg = box?.querySelector("svg");
if (svg && !calm) {
  const NS = "http://www.w3.org/2000/svg", rail = box.querySelector(".rail"), [a, b, red] = $$(".ln", svg), size = a.getTotalLength(), said = $$(".said p", box), nodes = $$(".nd", svg);
  const make = (tag, o) => { const e = document.createElementNS(NS, tag); for (const k in o) e.setAttribute(k, o[k]); e.setAttribute("aria-hidden", "true"); return e; };
  // How far along a run has to be to stand at x.
  const reach = (x) => { let lo = 0, hi = size; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (a.getPointAtLength(m).x < x) lo = m; else hi = m; } return lo / size; };
  const now = make("g", { class: "now" }), line = make("path", { d: "M0 40v352", stroke: "#ffffff", "stroke-opacity": ".22", "stroke-dasharray": "3 5" }), da = make("circle", { r: 6, fill: "#f4f9ff" }), db = make("circle", { r: 6, fill: "#f4f9ff" }), ha = make("circle", { r: 14, fill: "#7abdfc", "fill-opacity": ".22" }), hb = make("circle", { r: 14, fill: "#7abdfc", "fill-opacity": ".22" });
  // The way ahead shows faintly from the start.
  for (const p of [a, b]) { const g = make("path", { d: p.getAttribute("d"), stroke: "#464f5f", "stroke-width": 2, fill: "none" }); svg.insertBefore(g, a); }
  now.append(line, ha, hb, da, db); svg.insertBefore(now, nodes[0]); box.classList.add("live");
  const RUN = 6.4, at = (x) => 0.6 + reach(x) * RUN, o = { v: 0 }, redLen = red.getTotalLength();
  const move = () => {
    const p = a.getPointAtLength(o.v * size), q = b.getPointAtLength(o.v * size); line.setAttribute("transform", `translate(${p.x} 0)`);
    for (const [c, z] of [[da, p], [ha, p], [db, q], [hb, q]]) { c.setAttribute("cx", z.x); c.setAttribute("cy", z.y); }
    const hot = p.x > 588 && p.x < 918; hb.setAttribute("fill", hot ? "#ff8e7a" : "#7abdfc");
    // On a narrow screen the drawing slides along with the runs.
    const over = rail.scrollWidth - rail.clientWidth; if (over > 4) rail.scrollLeft = Math.max(0, Math.min(over, p.x / 1376 * rail.scrollWidth - rail.clientWidth * 0.62)) + (o.v > 0.985 ? over : 0);
  };
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  tl.fromTo([a, b], { strokeDasharray: `${size} ${size}`, strokeDashoffset: size }, { strokeDashoffset: 0, duration: RUN }, 0.6)
    .fromTo(o, { v: 0 }, { v: 1, duration: RUN, onUpdate: move }, 0.6)
    .fromTo(red, { strokeDasharray: `${redLen} ${redLen}`, strokeDashoffset: redLen }, { strokeDashoffset: 0, duration: at(918) - at(588) }, at(588))
    .fromTo(now, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.5).to(now, { autoAlpha: 0, duration: 0.3 }, 7);
  for (const g of nodes) { const x = +g.querySelector("rect").getAttribute("x"); tl.fromTo(g, { autoAlpha: 0, scale: 0.7, transformOrigin: "0% 50%" }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, at(x) - 0.05); }
  tl.fromTo(svg.querySelector(".brk path"), { strokeDasharray: 360, strokeDashoffset: 360 }, { strokeDashoffset: 0, duration: 0.6 }, at(900)).fromTo(svg.querySelector(".brk text"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, at(900) + 0.4);
  for (const f of $$(".fin", svg)) {
    const v = f.lastElementChild, rows = [...f.children].slice(0, -1);
    tl.fromTo(rows, { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: "power2.out" }, 6.9).fromTo(v, { autoAlpha: 0, scale: 2.2, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "power3.in" }, 7.9);
  }
  [[0, 0], [1, at(388)], [2, at(588)]].forEach(([i, t]) => tl.fromTo(said[i], { opacity: 0.3 }, { opacity: 1, duration: 0.5 }, t).fromTo(said[i], { "--on": 0 }, { "--on": 1, duration: i === 0 ? 1.4 : 8.3 - t }, t));
  tl.set({}, {}, 8.6).pause(); tl.timeScale(1.25); move();
  // It runs by itself, never with the scroll. "Pause motion" holds it, and a paused page shows the finished drawing.
  const still = () => document.documentElement.classList.contains("still"); let begun = false;
  ScrollTrigger.create({ trigger: rail, start: "top 72%", once: true, onEnter: () => { begun = true; if (still()) tl.progress(1); else tl.play(); } });
  addEventListener("tyn:still", () => { if (begun && tl.progress() < 1) tl.paused(still()); });
  window.tynStory = () => tl.progress();
}
