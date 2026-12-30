// Movement on scroll. Everything is already in place without it.
// Most scenes are tied to the scroll itself, so they play forwards, backwards and at the reader's own pace.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { $$, calm, flow } from "./env.js";
gsap.registerPlugin(ScrollTrigger);
const one = (s) => document.querySelector(s);
// Small parts move inside their panel's own picture (force3D: false), because a layer for each would slow the scroll.
// A scene that the scroll plays. "clamp" keeps every scene reachable at the top and the end of a page.
const scene = (trigger, start = "top 82%", end = "top 34%", scrub = 0.5) => gsap.timeline({ defaults: { ease: "none", force3D: false }, scrollTrigger: { trigger, start: `clamp(${start})`, end: `clamp(${end})`, scrub } });
// A scene that plays once.
const once = (trigger, start = "top 85%") => gsap.timeline({ scrollTrigger: { trigger, start } });
const draws = (tl, els, at = 0, d = 1, gap = 0) => els.forEach((p, i) => { const n = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: `${n} ${n + 4}`, strokeDashoffset: n + 1 }, { strokeDashoffset: 0, duration: d }, at + i * gap); });
const words = (h) => {
  const out = [], walk = (el) => { for (const n of [...el.childNodes]) if (n.nodeType === 1) walk(n); else if (n.nodeType === 3 && n.nodeValue.trim()) { const f = document.createDocumentFragment(); for (const w of n.nodeValue.split(/(\s+)/)) if (w.trim()) { const s = document.createElement("span"); s.className = "w"; s.textContent = w; f.append(s); out.push(s); } else f.append(w); n.replaceWith(f); } };
  walk(h); return out;
};

// Set up one group at a time, so a tap or a scroll never waits for all of them.
function* groups() {
  addEventListener("tyn:view", () => ScrollTrigger.refresh());
  if (document.fonts.status !== "loaded") document.fonts.ready.then(() => ScrollTrigger.refresh());

  // --- every page: headings read themselves in, their number fills, light sections open up ---
  for (const h of $$("main :is(.head h2,.say2,.end h2)")) {
    // Three homepage sections play by themselves once instead of following the scroll.
    const free = h.closest("[data-free]"), head = h.closest(".head"), tl = free ? once(h, "top 84%") : scene(h, "top 90%", "top 52%"), list = words(h), o = { n: 0 }, long = free ? 0.9 : list.length * 0.35 + 1; let lit = 0;
    // Words only change colour, which costs far less than a see-through layer for each of them.
    for (const w of list) w.classList.add("off");
    tl.fromTo(o, { n: 0 }, { n: list.length, duration: long, ease: "none", onUpdate: () => { const n = Math.round(o.n); while (lit < n) list[lit++].classList.remove("off"); while (lit > n) list[--lit].classList.add("off"); } }, 0);
    if (head) tl.fromTo(head, { "--p": 0 }, { "--p": 1, duration: long, ease: "steps(14)" }, 0);
    const m = h.querySelector("mark"); if (m) tl.fromTo(m, { "--m": "0%" }, { "--m": "100%", duration: 3.4 }, long * 0.42);
  }
  yield;
  for (const m of $$("main .mint")) scene(m, "top bottom", "top 38%", true).fromTo(m, { clipPath: "inset(0% 2% 0% 2% round 32px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)" });
  for (const h of $$(".chap header")) { const tl = scene(h, "top 92%", "top 58%"); tl.from(h.querySelector("h2"), { x: innerWidth > 760 ? -30 : -8, opacity: 0.2, duration: 1 }, 0); const pc = $$(".pc i", h); if (pc.length) tl.from(pc, { scale: 0, duration: 0.5, stagger: 0.09 }, 0.3); }
  yield;

  // --- the top of each page moves back as the next part comes forward ---
  const top = one("main > .hero"), say = top?.querySelector(".htop > .wrap, .say"), panel = top?.querySelector("#example-report, figure.app");
  if (say) {
    const home = top.classList.contains("home"), base = home ? top.querySelector(".htop") : say, tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: base, start: 0, end: "bottom 12%", scrub: true } });
    tl.to(say, { y: () => innerHeight * 0.09, opacity: 0.12, duration: 1 }, 0);
    if (home) tl.to(flow, { p: 1, duration: 1 }, 0); else tl.to(top.querySelector("canvas"), { yPercent: 24, opacity: 0.1, duration: 1 }, 0);
    // The panel stands up from the page while it arrives.
    if (panel && innerWidth > 700 && panel.getBoundingClientRect().top + scrollY > innerHeight * 0.55) gsap.timeline({ scrollTrigger: { trigger: panel, start: 0, end: "top 22%", scrub: true } }).fromTo(panel, { rotationX: 13, scale: 0.955, transformPerspective: 1500, transformOrigin: "50% 0%" }, { rotationX: 0, scale: 1, ease: "none" });
  }
  yield;

  // --- homepage ---
  const app = document.getElementById("example-report");
  if (app) {
    // The example plays by itself once, unless the reader has already pressed something in it.
    let auto = true, begun = false; app.addEventListener("click", () => (auto = false), true);
    ScrollTrigger.create({ trigger: app, start: "top 60%", onEnter: () => { if (begun) return; begun = true; setTimeout(() => auto && window.tynReplay?.(), 700); } });
    once(".spec", "top 92%").from(".spec > div", { autoAlpha: 0, y: 22, duration: 0.55, stagger: 0.07, ease: "power3.out", clearProps: "all" });
    yield;
    // From a seed to a report: the parts wake up in the order the work reaches them.
    const sys = one(".sys"), [z1, z2, z3] = $$(".zone", sys), [l1, l2] = $$(".link", sys), tl = once(sys, "top 72%").timeScale(1.7), wide = innerWidth > 1000;
    new IntersectionObserver(([e]) => sys.classList.toggle("run", e.isIntersecting)).observe(sys);
    const grow = wide ? { scaleX: 0, transformOrigin: "0% 50%" } : { scaleY: 0, transformOrigin: "50% 0%" };
    tl.from($$(".blk6 i", z1), { opacity: 0.12, duration: 0.2, stagger: 0.035 }, 0).from($$("code", z1), { clipPath: "inset(0 100% 0 0)", duration: 0.7, stagger: 0.35 }, 0.3)
      .from($$("i", l1), { ...grow, duration: 0.6, stagger: 0.12 }, 1).from($$(".trial", z2), { opacity: 0.2, x: wide ? -14 : 0, duration: 0.5, stagger: 0.14 }, 1.3)
      .from($$(".lcells", z2), { clipPath: "inset(0 100% 0 0)", duration: 1.9, stagger: 0.16, ease: "steps(30)" }, 1.6)
      .from($$("i", l2), { ...grow, duration: 0.6, stagger: 0.12 }, 3.3).from($$(".sbox", z3), { opacity: 0.2, x: wide ? -14 : 0, duration: 0.5, stagger: 0.4 }, 3.6).from($$(".verdict", z3), { scale: 1.9, autoAlpha: 0, duration: 0.35 }, 4.7);
    yield;
    once(".fails").from(".ftabs button", { opacity: 0, x: -16, duration: 0.4, stagger: 0.05, ease: "power2.out", clearProps: "all" }); once(".fails", "top 74%").from("#fp-0 .flog li", { clipPath: "inset(0 100% 0 0)", duration: 0.45, stagger: 0.32, ease: "none", clearProps: "clipPath" });
    yield;
    // The bars grow to their mean, one width after another, and stop under their limit.
    const chart = scene(".tiles", "top 86%", "bottom 80%", 0.4); $$(".lb", one(".tiles svg")).forEach((g, i) => { chart.from(g.querySelector("rect"), { scaleY: 0, transformOrigin: "50% 100%", duration: 1 }, i * 0.5).from(g.querySelector(".n"), { opacity: 0, duration: 0.3 }, i * 0.5 + 0.8); });
    scene(".bar3", "top 92%", "top 62%").from(".bar3 i", { scaleX: 0, transformOrigin: "0% 50%", duration: 1, stagger: 0.8 });
    scene(".tail", "top 92%", "bottom 82%").from(".tail li", { opacity: 0.08, x: -22, duration: 0.6, stagger: 0.4 });
    scene(".re", "top 88%", "bottom 74%").from(".re tbody tr", { opacity: 0.08, y: 16, duration: 0.8, stagger: 1 });
    yield;
    // The four drawings are drawn one after another, under one line that runs across them.
    const path = one("#how-it-works .path"), stack = path.children[0].offsetTop !== path.children[1].offsetTop, side = stack ? null : scene(path, "top 78%", "bottom 84%");
    if (side) side.fromTo(path, { "--run": 0 }, { "--run": 1, duration: 4.6 }, 0);
    [...path.children].forEach((li, i) => { const tl = side || scene(li, "top 80%", "bottom 84%"), at = side ? i : 0; draws(tl, $$("path", li), at + 0.1, 0.8, 0.06); tl.from($$("rect,text", li), { opacity: 0, duration: 0.25, stagger: { amount: 0.6 } }, at + 0.2).from($$("h3", li), { opacity: 0.25, duration: 0.4 }, at); });
    yield;
    scene(".seg51", "top 92%", "top 55%").from(".seg51 i", { scaleY: 0.08, transformOrigin: "50% 100%", duration: 0.5, stagger: 0.05 });
    // The known cases turn over like cards.
    scene(".matrix", "top 90%", "bottom 72%").from(".matrix li", { rotationX: -88, opacity: 0, transformPerspective: 420, transformOrigin: "50% 0%", duration: 0.7, stagger: 0.09 });
  }
  yield;

  // --- features ---
  if (one(".progress")) gsap.from(".progress tbody tr", { autoAlpha: 0, y: 10, duration: 0.4, ease: "power2.out", stagger: 0.07, clearProps: "all" });
  for (const f of $$(".chapgrid > .viz")) {
    // Each picture swings in from its own side, then tells its part while the list beside it is read.
    const g = f.parentNode, flip = !!f.closest(".flip");
    scene(g, "top 96%", "top 58%").fromTo(f, { x: innerWidth > 1000 ? (flip ? 70 : -70) : 0, y: innerWidth > 1000 ? 0 : 40, rotationY: innerWidth > 1000 ? (flip ? -9 : 9) : 0, opacity: 0.15, transformPerspective: 1300 }, { x: 0, y: 0, rotationY: 0, opacity: 1 });
    const li = $$(".ft", g); if (li.length) scene(g, "top 88%", "bottom 90%").from(li, { opacity: 0.1, x: flip ? -24 : 24, duration: 0.8, stagger: 0.45 });
  }
  yield;

  // --- architecture ---
  if (one(".store3")) {
    const tl = scene(".s3", "top 80%", "top 26%"); tl.from(".seedb .blk i", { scale: 0, duration: 0.3, stagger: 0.03 }).from(".branches i", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.6 }, 0.9).from(".s3 ul .blk i:not(.own)", { opacity: 0, duration: 0.3, stagger: 0.012 }, 1.3).from(".s3 .own", { scale: 0, rotation: 90, duration: 0.5, stagger: 0.25 }, 2.2);
    const z = scene(".sizes", "top 96%", "top 62%"); z.from(".sizes i", { scaleX: 0, transformOrigin: "0% 50%", duration: 1 }, 0);
  }
  yield;
  if (one(".parts")) {
    const wide = innerWidth > 1000, [out, back] = $$(".parts .plink"), clip = wide ? ["inset(-9px 100% -9px 0)", "inset(-9px 0 -9px 100%)"] : ["inset(0 0 100% -9px)", "inset(100% 0 0 -9px)"], tl = scene(".parts", "top 78%", "bottom 86%");
    tl.from(".agent", { opacity: 0.15, x: wide ? -30 : 0, duration: 0.7 }).fromTo(out, { clipPath: clip[0] }, { clipPath: "inset(-9px -9px -9px -9px)", duration: 0.7 }, 0.6).from(".phost:not(.ctl) .pbox", { opacity: 0.12, y: 18, duration: 0.7, stagger: 0.3 }, 1.1).from(".trow i", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.5, stagger: 0.15 }, 1.6).from(".ctl .pbox", { opacity: 0.12, y: 18, duration: 0.7, stagger: 0.3 }, 1.5).fromTo(back, { clipPath: clip[0] }, { clipPath: "inset(-9px -9px -9px -9px)", duration: 0.7 }, 2.3);
  }
  if (one(".logfig")) {
    // The log is read from left to right, and each check lights up when the reader reaches its part.
    const seg = $$(".logline li"), pr = $$(".proof li"), tl = scene(".logfig", "top 70%", "bottom 84%", 0.4), down = getComputedStyle(one(".logline")).gridTemplateColumns.split(" ").length < 3;
    seg.forEach((s, i) => tl.from(s, { clipPath: down ? "inset(0 0 100% 0)" : "inset(0 100% 0 0)", duration: 1 }, i)); [0, 1.6, 4].forEach((t, i) => tl.from(pr[i], { opacity: 0.18, duration: 0.7 }, t).fromTo(pr[i], { "--on": 0 }, { "--on": 1, duration: i === 1 ? 2.2 : 0.9 }, t)); tl.from(".outs > div", { opacity: 0.1, y: 14, duration: 0.7, stagger: 0.3 }, 4.6);
  }
  yield;
  if (one(".revw")) scene(".revw", "top 88%", "top 40%").fromTo(".sheet2", { clipPath: "inset(0 0 88% 0 round 12px)", y: 46 }, { clipPath: "inset(0 0 0% 0 round 12px)", y: 0, duration: 1.4 }).from(".revw .grades li", { opacity: 0.1, x: 34, duration: 0.7, stagger: 0.6 }, 0.8).from(".revw .verdict", { scale: 1.9, autoAlpha: 0, duration: 0.4, stagger: 0.6 }, 1.3);
  yield;

  // --- funding ---
  if (one(".need")) scene(".need", "top 82%", "bottom 80%").from(".need li", { opacity: 0.1, x: -26, duration: 0.8, stagger: 0.5 });
  yield;

  // --- plain lists arrive together, once. They stay reachable by keyboard while they wait ---
  const plain = $$("main :is(.facts3 > div,.limits > li,.doors > *,.now3 > section,.guard > li,.trade > *,.faq > details,.fund li,.ways3 > article,.stands > li,.nextup a,.touch li,.aims > li,.skipit > li,.kinds2 > div,.adrs,.tally > span,.kindly,.free,.callout)");
  if (plain.length) { gsap.set(plain, { opacity: 0, y: 26 }); ScrollTrigger.batch(plain, { start: "clamp(top 94%)", once: true, interval: 0.08, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.06, overwrite: true, clearProps: "opacity,transform" }) }); }
}
if (!calm) { const g = groups(), next = () => { if (!g.next().done) setTimeout(next); else ready(); };
  const ready = () => {
    ScrollTrigger.refresh();
    // A held scene makes the page longer, so a link to a section below one is followed again.
    const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), pin = one(".pin-spacer");
    if (to && pin && pin.compareDocumentPosition(to) & 4 && performance.getEntriesByType("navigation")[0]?.type === "navigate") to.scrollIntoView({ behavior: "instant" });
  };
  next();
}
