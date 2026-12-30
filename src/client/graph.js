// The branch timeline. Scrolling moves one GSAP timeline, and a camera follows the point it has reached.
// With reduced motion, or without scripts, the whole drawing is simply there.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { $, $$, calm, spring } from "./env.js";
gsap.registerPlugin(ScrollTrigger);
const box = $("g");
if (box) {
  const { events: E, chapters: C } = JSON.parse($("g-data").textContent), svg = $("g-svg"), view = $("g-view"), END = +box.dataset.end;
  const L = +svg.dataset.left, P = +svg.dataset.step, { width: W, height: H } = svg.viewBox.baseVal, nodes = $$(".ge", svg), chs = $$("button", $("g-ch"));
  const S = { t: END, sel: -1, ch: -1 }, laneY = nodes.map((g) => +g.parentNode.getAttribute("transform").match(/ ([\d.]+)\)/)[1]);
  let tl = null, st = null;

  const open = (i, say) => {
    if (i === S.sel) return; S.sel = i;
    nodes.forEach((g) => { const on = +g.dataset.i === i; g.classList.toggle("on", on); g.setAttribute("tabindex", on ? 0 : -1); });
    const p = $("g-panel"); p.innerHTML = E[i].html.replaceAll("{{root}}", document.documentElement.dataset.root || ""); p.scrollTop = 0;
    spring(p.children, { opacity: [0, 1], y: [8, 0] }, { gap: 0.03 }); spring(p.querySelectorAll(".ck li"), { opacity: [0, 1], x: [-10, 0] }, { gap: 0.08, wait: 0.06 });
    $("g-cnt").textContent = `${i + 1} of ${E.length}`; $("g-prev").disabled = !i; $("g-next").disabled = i === E.length - 1;
    chapter(E[i].c); if (say) $("g-say").textContent = E[i].title;
  };
  const chapter = (c) => {
    if (c === S.ch) return; S.ch = c; const l = tl && C[c].l;
    chs.forEach((b, k) => b.setAttribute("aria-pressed", k === c));
    svg.classList.toggle("focus", !!l); for (const x of $$("[data-l]", svg)) x.classList.toggle("in", !l || l.includes(Math.floor(+x.dataset.l)));
    const r = $("g-ch"), b = chs[c]; if (r.scrollWidth > r.clientWidth + 2) r.scrollTo({ left: b.offsetLeft - 16, behavior: calm ? "auto" : "smooth" });
  };

  // --- camera: the drawing keeps a readable size and moves behind the frame ---
  const cam = { s: 1, w: 0, h: 0, x: 0, y: 0 };
  let putX, putY;
  const measure = () => {
    cam.w = view.clientWidth; cam.h = view.clientHeight; if (!cam.w) return;
    const root = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    cam.s = Math.max((cam.w < 560 ? 0.86 : 0.94) * root, Math.min(1.3 * root, cam.h / H)); svg.style.width = W * cam.s + "px"; svg.style.height = H * cam.s + "px"; shoot(true);
  };
  const shoot = (now) => {
    const { s, w, h } = cam, x = -Math.max(0, Math.min(W * s - w, (L + S.t * P) * s - w * 0.6)), free = h - H * s;
    const i = Math.max(0, S.sel), y = free >= 0 ? free / 2 : -Math.max(0, Math.min(-free, laneY[i] * s - h * 0.5));
    putX(x); if (now) gsap.set(svg, { y }); else putY(y);
  };

  if (!calm) {
    box.classList.add("live"); view.removeAttribute("tabindex");
    putX = gsap.quickSetter(svg, "x", "px"); putY = gsap.quickTo(svg, "y", { duration: 0.6, ease: "power2.out" });
    tl = gsap.timeline({ paused: true });
    for (const p of $$(".gl", svg)) {
      const a = +p.dataset.a, b = +p.dataset.b, n = p.getTotalLength();
      if (p.dataset.dash) { // a dashed line keeps its dashes, so the list of dashes grows
        const o = { v: 0 }, grow = () => { let s = "", x = 0; while (x + 9 <= o.v) { s += "3 6 "; x += 9; } p.setAttribute("stroke-dasharray", s + `0 ${n * 2}`); };
        tl.fromTo(o, { v: 0 }, { v: n, duration: b - a, ease: "none", onUpdate: grow }, a); grow();
      } else tl.fromTo(p, { strokeDasharray: `${n} ${n + 20}`, strokeDashoffset: n + 2 }, { strokeDashoffset: 0, duration: b - a, ease: "none" }, a);
    }
    for (const g of nodes) tl.fromTo(g.querySelector(".gs"), { scale: 0, autoAlpha: 0, svgOrigin: "0 0" }, { scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(2.2)" }, Math.max(0, +g.dataset.t - 0.15));
    for (const x of $$(".gn", svg)) tl.fromTo(x, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, +x.dataset.t);
    tl.set({}, {}, END);
    $("g-head").removeAttribute("hidden");
    const head = $("g-head"), bar = $("g-bar");
    tl.eventCallback("onUpdate", () => {
      S.t = tl.time(); let k = 0; for (let i = 0; i < E.length && E[i].t <= S.t + 0.001; i++) k = i;
      head.setAttribute("transform", `translate(${L + S.t * P} 0)`); bar.style.clipPath = `inset(0 ${(100 - 100 * S.t / END).toFixed(2)}% 0 0)`;
      open(k); shoot();
    });
    const tall = () => innerHeight >= 560, gap = () => box.parentNode.getBoundingClientRect() && Math.max(8, ($("top").offsetHeight || 64) + 12);
    // Holding the timeline makes the page longer. A reader who is already past it keeps their place.
    const here = $$("main > *").find((e) => e.getBoundingClientRect().bottom > innerHeight * 0.2), was = here?.getBoundingClientRect().top, past = here && box.compareDocumentPosition(here) & 4;
    st = ScrollTrigger.create({
      trigger: box, animation: tl, scrub: 0.35, pin: tall() ? box.parentNode : false, anticipatePin: 1, invalidateOnRefresh: false,
      start: () => tall() ? `top ${gap()}` : "top 70%", end: () => tall() ? `+=${Math.round(Math.max(2600, Math.min(4200, innerHeight * 4.2)))}` : "bottom 40%",
      onRefresh: measure,
    });
    measure(); open(0);
    if (past) { const stay = () => { const d = here.getBoundingClientRect().top - was; if (d > 40) scrollBy({ top: d, behavior: "instant" }); }; stay(); requestAnimationFrame(stay); }
    addEventListener("resize", () => measure());
  } else { S.sel = -1; open(C[2].e); $("g-skip").hidden = true; }

  // Buttons, chapters and points move the page, because the page is what moves the timeline.
  const go = (i) => {
    if (!st) return open(i, true);
    const t = Math.min(END, E[i].t + 0.32); $("g-say").textContent = E[i].title;
    scrollTo({ top: st.start + (st.end - st.start) * t / END + 1, behavior: "smooth" });
  };
  const next = (d) => { const i = Math.max(0, Math.min(E.length - 1, (S.aim ?? S.sel) + d)); S.aim = i; clearTimeout(S.wait); S.wait = setTimeout(() => (S.aim = undefined), 900); go(i); };
  chs.forEach((b, i) => { b.disabled = false; b.addEventListener("click", () => go(E.findIndex((e) => e.c === i))); });
  $("g-prev").addEventListener("click", () => next(-1)); $("g-next").addEventListener("click", () => next(1));
  svg.addEventListener("click", (e) => { const g = e.target.closest(".ge"); if (g) go(+g.dataset.i); });
  svg.addEventListener("keydown", (e) => {
    const g = e.target.closest(".ge"); if (!g) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = +g.dataset.i;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(i); } else if (d) { e.preventDefault(); const k = Math.max(0, Math.min(E.length - 1, i + d)); go(k); nodes.find((x) => +x.dataset.i === k).focus({ preventScroll: true }); }
  });
  $("g-keys").hidden = false;
  window.tynTimeline = () => st && { start: st.start, end: st.end };
}
