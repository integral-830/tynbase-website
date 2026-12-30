// The marks at the edge: where the reader is, and a way to every section. A mouse opens them by pointing, a finger by a tap, the keyboard by focus.
import { $, $$ } from "./env.js";
for (const nav of $$(".wayside")) {
  const S = $$("a", nav).map((a) => ({ a, el: $(a.hash.slice(1)), marks: 0, full: -1 })), light = $$(".mint", nav.closest("main"));
  let at = -1, raf = 0, timer = 0, touch = false;
  const draw = () => {
    raf = 0; if (nav.closest("[hidden]")) return;
    const box = S.map((s) => s.el.getBoundingClientRect()), line = innerHeight * 0.36, end = box.at(-1).bottom;
    nav.classList.toggle("on", box[0].top < innerHeight * 0.55 && end > innerHeight * 0.3);
    nav.classList.toggle("lt", light.some((m) => { const r = m.getBoundingClientRect(); return r.top < innerHeight / 2 && r.bottom > innerHeight / 2; }));
    let now = 0; box.forEach((r, i) => { if (r.top <= line) now = i; });
    S.forEach((s, i) => {
      // A long section gets more marks, up to seven.
      const h = (box[i + 1]?.top ?? end) - box[i].top, n = Math.max(2, Math.min(7, Math.round(h / 340)));
      if (n !== s.marks) { s.marks = n; s.a.lastElementChild.innerHTML = "<u></u>".repeat(n); s.full = -1; }
      const full = i < now ? n : i > now ? 0 : Math.max(1, Math.min(n, Math.ceil((line - box[i].top) / h * n)));
      if (full !== s.full) { s.full = full; [...s.a.lastElementChild.children].forEach((u, k) => u.classList.toggle("f", k < full)); }
    });
    if (now === at) return;
    const first = at < 0; at = now;
    S.forEach((s, i) => i === now ? s.a.setAttribute("aria-current", "true") : s.a.removeAttribute("aria-current"));
    if (first && !nav.classList.contains("on")) return;
    nav.classList.add("say"); clearTimeout(timer); timer = setTimeout(() => nav.classList.remove("say"), 1400);
  };
  const kick = () => { raf ||= requestAnimationFrame(draw); }, shut = () => nav.classList.remove("open");
  addEventListener("scroll", kick, { passive: true });
  for (const e of ["resize", "load", "tyn:view"]) addEventListener(e, kick);
  // The first tap shows the names, the next one chooses. A tap anywhere else closes them.
  nav.addEventListener("pointerdown", (e) => { touch = e.pointerType !== "mouse"; });
  nav.addEventListener("click", (e) => { if (touch && e.detail && !nav.classList.contains("open")) { e.preventDefault(); nav.classList.add("open"); } else shut(); });
  document.addEventListener("pointerdown", (e) => { if (!nav.contains(e.target)) shut(); });
  nav.addEventListener("keydown", (e) => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], i = S.findIndex((s) => s.a === document.activeElement);
    if (d && i >= 0) { e.preventDefault(); S[(i + d + S.length) % S.length].a.focus(); } else if (e.key === "Escape") { shut(); document.activeElement.blur(); }
  });
  draw();
}
