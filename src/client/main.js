// Controls first, then what moves, one part at a time and only the parts this page has.
import "./site.js";
import "./nav.js";
import "./palette.js";
import { $$, calm } from "./env.js";
const has = (s) => document.querySelector(s), turn = () => new Promise((r) => setTimeout(r));
// GSAP is the largest part, so it waits until the page is loaded and quiet, or until the reader does something.
const quiet = () => new Promise((go) => {
  const on = ["scroll", "pointerdown", "touchstart", "keydown", "wheel"], done = () => { for (const e of on) removeEventListener(e, done, true); go(); };
  for (const e of on) addEventListener(e, done, { capture: true, passive: true });
  const idle = () => window.requestIdleCallback ? requestIdleCallback(done, { timeout: 400 }) : setTimeout(done, 60);
  if (scrollY > 40 || location.hash.length > 1) done(); else if (document.readyState === "complete") idle(); else addEventListener("load", idle, { once: true });
});
(async () => {
  if (has(".wayside")) import("./edge.js");
  if (has(".prose")) import("./post.js");
  if (has("[data-diagram]")) import("./diagrams.js");
  if (has("#one-trial,#fold,#rules,.moves")) { await import("./arch.js"); await turn(); }
  if (has(".artf,[data-rolls]")) { await import("./art.js"); await turn(); }
  await quiet();
  const story = has(".story");
  if (story && !calm) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); import("./story.js"); } }, { rootMargin: "900px 0px" }).observe(story);
  if (has("#g")) { await import("./graph.js"); await turn(); }
  if (!calm) await import("./animate.js");
})();
// Chrome and Edge prepare the next page by the rules in the head. Elsewhere, a link that is pointed at or touched is fetched ahead.
if (!HTMLScriptElement.supports?.("speculationrules")) {
  const got = new Set([location.pathname]);
  const ahead = (e) => { const a = e.target.closest?.("a[href]"); if (!a || a.origin !== location.origin || got.has(a.pathname) || navigator.connection?.saveData) return; got.add(a.pathname); if (document.createElement("link").relList.supports("prefetch")) { const l = document.createElement("link"); l.rel = "prefetch"; l.href = a.pathname; document.head.append(l); } else fetch(a.pathname, { priority: "low" }).catch(() => {}); };
  for (const e of ["pointerover", "touchstart", "focusin"]) document.addEventListener(e, ahead, { passive: true });
}
