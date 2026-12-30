// Header: menus that open on hover, click or keyboard, and a bar that floats once the page scrolls.
import { $, $$, calm, spring } from "./env.js";
const top = $("top"), bar = top.querySelector(".bar"), panels = [];
let open = -1, timer = 0;

const mark = document.createElement("span"); mark.style.cssText = "position:absolute;top:0;height:1px;width:1px"; document.body.prepend(mark);
new IntersectionObserver(([e]) => top.classList.toggle("on", !e.isIntersecting), { rootMargin: "0px" }).observe(mark);

$$(".nl[data-m]", top).forEach((a, i) => {
  const b = document.createElement("button"), p = a.nextElementSibling;
  b.type = "button"; b.className = "nl"; b.append(...a.childNodes);
  if (a.dataset.here) b.dataset.here = 1;
  b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", p.id); a.replaceWith(b); panels.push({ b, p, li: b.parentNode });
  b.addEventListener("click", (e) => { clearTimeout(timer); show(open === i && !(e.detail && b.dataset.hov) ? -1 : i); b.dataset.hov = ""; });
  b.parentNode.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; clearTimeout(timer); timer = setTimeout(() => { if (open !== i) b.dataset.hov = 1; show(i); }, open < 0 ? 90 : 40); });
});
const show = (i) => {
  if (i === open) return; const was = open; open = i;
  panels.forEach(({ b, p }, k) => { b.setAttribute("aria-expanded", k === i); p.hidden = k !== i; });
  top.classList.toggle("open", i >= 0);
  if (i >= 0) { const { p } = panels[i]; spring(p.querySelectorAll(".mcols > div, .mart"), was < 0 ? { opacity: [0, 1], y: [-10, 0] } : { opacity: [0, 1], x: [i > was ? 28 : -28, 0] }, { gap: 0.03, stiffness: 380, damping: 36 }); }
};
top.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(timer); timer = setTimeout(() => show(-1), 160); } });
top.addEventListener("pointerenter", () => clearTimeout(timer));
top.addEventListener("click", (e) => { if (e.target.closest(".mp a")) show(-1); });
top.addEventListener("focusout", (e) => { if (open >= 0 && e.relatedTarget && !panels[open].li.contains(e.relatedTarget)) show(-1); });
document.addEventListener("pointerdown", (e) => { if (open >= 0 && !top.contains(e.target)) show(-1); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open >= 0) { const { b } = panels[open]; show(-1); b.focus(); } });

// Phone menu
const menu = top.querySelector(".menu");
menu.addEventListener("toggle", () => { document.documentElement.classList.toggle("locked", menu.open); if (menu.open) menu.style.setProperty("--mt", Math.max(0, top.getBoundingClientRect().top) + 72 * parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 + "px"); if (menu.open) spring(menu.querySelectorAll(".sgrid > div, .msheet > .btn"), { opacity: [0, 1], y: [14, 0] }, { gap: 0.04 }); });
menu.addEventListener("click", (e) => { if (e.target.closest("a")) menu.open = false; });
menu.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });
matchMedia("(min-width:1061px)").addEventListener("change", (e) => { if (e.matches) menu.open = false; });

// One switch for everything that keeps moving. The choice stays for the visit.
const keep = { get: () => { try { return sessionStorage.getItem("tyn-still"); } catch { return null; } }, set: (v) => { try { sessionStorage.setItem("tyn-still", v); } catch { /* private mode */ } } };
const still = (v) => { document.documentElement.classList.toggle("still", v); for (const b of $$("[data-motion]")) b.textContent = v ? "Play motion" : "Pause motion"; dispatchEvent(new Event("tyn:still")); };
if (!calm) { for (const b of $$("[data-motion]")) { b.hidden = false; b.addEventListener("click", () => { const v = !document.documentElement.classList.contains("still"); keep.set(v ? "1" : ""); still(v); }); } if (keep.get()) still(true); }
