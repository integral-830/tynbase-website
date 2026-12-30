// Journal posts: copy code, switch tabs, look closer at a picture and play a video.
import { $$ } from "./env.js";
for (const b of $$("[data-copy-code]")) {
  b.hidden = !navigator.clipboard; const lines = () => $$(".l:not(.del)", b.closest(".code")), all = () => $$(".l", b.closest(".code"));
  // Lines that a change takes out are left out of the copy, except in a plain diff.
  b.addEventListener("click", async () => { const diff = b.previousElementSibling.textContent === "diff", text = (diff ? all() : lines()).map((l) => l.textContent.replace(/^\n$/, "")).join("\n"); try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch { b.textContent = "Press Ctrl+C"; } setTimeout(() => (b.textContent = "Copy"), 1600); });
}
$$("[data-tabs]").forEach((box, n) => {
  const parts = $$(":scope > section", box), bar = document.createElement("div"); bar.setAttribute("role", "tablist"); bar.className = "tbar"; bar.setAttribute("aria-label", "Versions");
  const tabs = parts.map((p, i) => { const b = document.createElement("button"), t = p.querySelector(".tn"); b.type = "button"; b.id = `tb-${n}-${i}`; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", p.id); b.innerHTML = t.innerHTML; t.remove(); p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", b.id); bar.append(b); return b; });
  const show = (i, focus) => { tabs.forEach((b, k) => { b.setAttribute("aria-selected", k === i); b.tabIndex = k === i ? 0 : -1; parts[k].hidden = k !== i; }); if (focus) tabs[i].focus(); };
  bar.addEventListener("click", (e) => { const i = tabs.indexOf(e.target.closest("button")); if (i >= 0) show(i); });
  bar.addEventListener("keydown", (e) => { const i = tabs.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); show((to + tabs.length) % tabs.length, true); } });
  box.prepend(bar); show(0);
});
const pics = $$(".prose .pic img").filter((i) => !i.closest("a"));
if (pics.length && window.HTMLDialogElement) {
  const d = document.createElement("dialog"); d.className = "zoom"; d.setAttribute("aria-label", "Picture"); d.innerHTML = '<form method="dialog"><button class="bt" value="close">Close</button></form><img alt="">'; document.body.append(d); const big = d.querySelector("img");
  d.addEventListener("click", (e) => { if (e.target === d || e.target === big) d.close(); });
  for (const i of pics) { const b = document.createElement("button"); b.type = "button"; b.className = "zin"; b.setAttribute("aria-label", `Enlarge: ${i.alt || "picture"}`); i.replaceWith(b); b.append(i); b.addEventListener("click", () => { big.src = i.currentSrc || i.src; big.alt = i.alt; d.showModal(); }); }
}
for (const a of $$("[data-embed]")) a.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const f = document.createElement("iframe"); f.src = a.dataset.embed + (a.dataset.embed.includes("?") ? "&" : "?") + "autoplay=1"; f.allow = "autoplay; fullscreen; picture-in-picture"; f.allowFullscreen = true; f.title = "Video"; a.replaceWith(f); f.focus(); });
