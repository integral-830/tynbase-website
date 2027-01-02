// Every page is complete and readable without this file. It adds the replay, the filters and the menus.
import * as tynReport from "./report.js";
import { $, calm, spring, element } from "./env.js";
{
  // --- the report screen: replays a known case, one statement at a time ---
  if ($("a-data")) {
    const R = tynReport, RUNS = JSON.parse($("a-data").textContent), S = { r: null, i: 0, gap: false, timer: 0, seen: {} };
    const items = [...$("a-runs").children].map((li) => {
      const a = li.firstElementChild, b = document.createElement("button");
      b.type = "button"; b.append(...a.childNodes); b.dataset.n = a.dataset.n; a.replaceWith(b); return { li, b };
    });
    const put = (id, [text, cls]) => { $(id).textContent = text; $(id).className = cls; };
    const draw = (say) => {
      const { r, i } = S, v = R.view(r, i, S.gap, element), was = $("a-big").textContent;
      $("a-rows").replaceChildren(...v.rows); $("a-log").replaceChildren(...v.log); $("a-track").replaceChildren(...v.track); $("a-cnt").textContent = v.count;
      for (const c of $("a-rows").querySelectorAll(".cell")) { const [k] = c.dataset.key.split("|"); if (S.seen[k] !== undefined && S.seen[k] !== c.dataset.key) c.classList.add("fl"); S.seen[k] = c.dataset.key; }
      $("a-emp").hidden = v.log.length > 0; $("a-emp").textContent = v.end ? "Nothing was written." : "Nothing written yet.";
      [...$("a-sql").children].forEach((l, n) => l.classList.toggle("on", n === v.line));
      const on = $("a-sql").querySelector(".on"); if (on) $("a-sql").scrollTop = Math.max(0, on.offsetTop - $("a-sql").offsetTop - 90);
      const word = v.verdict || (i ? "Running" : "Ready");
      $("a-big").textContent = word; $("a-big").className = "big " + (v.verdict || "RUN"); $("a-why").textContent = v.why;
      if (v.verdict && word !== was) spring($("a-big"), { opacity: [0, 1], scale: [1.18, 1] });
      put("a-final", v.final); put("a-evid", v.evidence);
      $("a-prev").disabled = !i; $("a-next").disabled = v.end; $("a-play").textContent = S.timer ? "Pause" : v.end ? "Replay" : "Play";
      $("a-gap").disabled = !v.end || r.verdict === "UNKNOWN";
      if (v.end && say) $("a-say").textContent = `${r.id}: ${v.verdict}. ${v.why}`;
    };
    const stop = () => { clearInterval(S.timer); S.timer = 0; }, whole = () => ($("a-gap").checked = S.gap = false);
    const go = () => {
      stop(); if (S.i === S.r.steps.length) S.i = 0; whole();
      if (calm) { S.i = S.r.steps.length; return draw(true); }
      S.timer = setInterval(() => { S.i++; const end = S.i >= S.r.steps.length; if (end) stop(); draw(end); }, 950); draw();
    };
    const load = (n, play) => {
      stop(); const r = (S.r = RUNS[n]); r.steps ||= R.trace(r); whole(); S.seen = {}; S.i = r.steps.length;
      for (const { b } of items) +b.dataset.n === n ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current");
      $("a-pick").value = n; $("a-sql").replaceChildren(...R.sql(r, element)); $("a-branch").textContent = "run_" + r.id.toLowerCase();
      $("a-pol").querySelector("code").textContent = `id in (${r.allowed.join(", ")})`; $("a-allow").textContent = r.allowed.map((k) => "order " + k).join(", ");
      $("a-src").href = R.caseUrl(r.id); $("a-src").textContent = `Open ${r.id} on GitHub`;
      if (play) { S.i = 0; go(); } else draw();
    };
    for (const { b } of items) b.addEventListener("click", () => load(+b.dataset.n, true));
    $("a-pick").addEventListener("change", (e) => load(+e.target.value, true));
    $("a-filter").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; for (const x of $("a-filter").children) x.setAttribute("aria-pressed", x === b); for (const { li } of items) li.hidden = !!b.value && li.dataset.v !== b.value; });
    $("a-play").addEventListener("click", () => { if (S.timer) { stop(); draw(); } else go(); });
    // Move focus on when the pressed button becomes disabled, so the keyboard isn't left nowhere.
    const step = (d) => { stop(); whole(); S.i += d; draw(true); if ($(d < 0 ? "a-prev" : "a-next").disabled) $(d < 0 ? "a-next" : "a-prev").focus(); };
    $("a-next").addEventListener("click", () => step(1)); $("a-prev").addEventListener("click", () => step(-1));
    $("a-gap").addEventListener("change", () => { S.gap = $("a-gap").checked; draw(true); });
    $("a-keys").hidden = $("a-gapbar").hidden = false;
    load(RUNS.findIndex((r) => r.id === "K02"));
    window.tynReplay = go;
    window.tynCase = (id) => { const n = RUNS.findIndex((r) => r.id === id); if (n >= 0) load(n, true); };
    try { const id = sessionStorage.getItem("tyn-case"); if (id) { sessionStorage.removeItem("tyn-case"); window.tynCase(id); } } catch { /* private mode */ }
  }

  // --- a link to a step or a record opens it ---
  const unfold = (hash) => {
    const el = hash.length > 1 && $(decodeURIComponent(hash.slice(1)));
    for (let d = el; d; d = d.parentElement?.closest("details")) if (d.matches("details")) d.open = true;
  };
  unfold(location.hash);
  addEventListener("hashchange", () => unfold(location.hash));
  document.addEventListener("click", (e) => { const a = e.target.closest("a[href*='#']"); if (a) unfold(a.hash); });

  // --- journal: mark the part being read ---
  const toc = [...document.querySelectorAll(".ptoc a")];
  if (toc.length) {
    const contents = toc[0].closest("details");
    const narrow = matchMedia("(max-width: 1000px)");
    const fitContents = () => { contents.open = !narrow.matches; };
    narrow.addEventListener("change", fitContents);
    fitContents();

    const sections = toc.map((link) => $(link.hash.slice(1)));
    let current;
    const markSection = () => {
      const index = sections.findLastIndex((section) => section.getBoundingClientRect().top <= Math.max(120, innerHeight * 0.25));
      if (current === toc[index]) return;
      current?.removeAttribute("aria-current");
      current = toc[index];
      current?.setAttribute("aria-current", "location");
    };
    addEventListener("scroll", markSection, { passive: true });
    addEventListener("resize", markSection);
    markSection();
  }

  // --- evidence library: search and filters ---
  const finder = $("finder");
  if (finder) {
    const items = [...$("library").children].map((li) => ({ li, text: li.textContent.toLowerCase() }));
    const read = () => ({ words: $("find-q").value.toLowerCase().split(/\s+/).filter(Boolean), topic: $("find-topic").value, kind: $("find-kind").value });
    const sift = () => {
      const f = read(); let n = 0;
      for (const { li, text } of items) {
        li.hidden = !((!f.topic || li.dataset.topic === f.topic) && (!f.kind || li.dataset.kind === f.kind) && f.words.every((w) => text.includes(w)));
        n += !li.hidden;
      }
      $("nohit").hidden = n > 0;
      $("find-said").textContent = `${n} of ${items.length} records`;
    };
    finder.addEventListener("input", sift);
    finder.addEventListener("submit", (e) => e.preventDefault());
    finder.addEventListener("reset", () => setTimeout(sift));
    // A link to a record that the filters hide clears them first.
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href*='#e']"), el = a && $(a.hash.slice(1));
      if (el && el.closest("#library > li")?.hidden) { finder.reset(); sift(); }
    });
    finder.hidden = false;
    sift();
  }

  // --- journal: filter by category ---
  const cats = $("feed-filter");
  if (cats) {
    const items = [...$("feed").children];
    cats.addEventListener("change", () => {
      const c = cats.querySelector("input:checked").value; let n = 0;
      for (const li of items) n += !(li.hidden = !!c && li.dataset.cat !== c);
      $("feed-said").textContent = `${n} ${n === 1 ? "entry" : "entries"} shown`;
    });
    cats.hidden = false;
  }

  // --- copy buttons ---
  for (const b of navigator.clipboard ? document.querySelectorAll("[data-copy]") : []) {
    b.hidden = false;
    b.addEventListener("click", async () => {
      const said = $(b.dataset.said);
      try { await navigator.clipboard.writeText(b.dataset.copy); said.textContent = "Copied."; }
      catch { said.textContent = "Couldn’t copy. Select the text instead."; }
    });
  }

  // --- when something breaks: one failure at a time ---
  const fails = $("fail-tabs");
  if (fails) {
    const tabs = [...fails.children], panels = tabs.map((t) => $(t.getAttribute("aria-controls")));
    const pickTab = (i, focus) => { tabs.forEach((t, k) => { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; }); if (focus) tabs[i].focus(); spring(panels[i].querySelectorAll(".flog li"), { opacity: [0, 1], x: [-10, 0] }, { gap: 0.05 }); spring(panels[i].querySelector(".big"), { opacity: [0, 1], scale: [1.12, 1] }, { wait: 0.25 }); };
    fails.addEventListener("click", (e) => { const t = e.target.closest("button"); if (t) pickTab(tabs.indexOf(t)); });
    fails.addEventListener("keydown", (e) => { const i = tabs.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { e.preventDefault(); pickTab((i + d + tabs.length) % tabs.length, true); } });
    fails.hidden = false; tabs.forEach((t, k) => { t.tabIndex = k ? -1 : 0; panels[k].hidden = k > 0; });
  }

  // --- a case in the status board loads in the report screen ---
  for (const a of document.querySelectorAll("[data-case]")) a.addEventListener("click", () => window.tynCase?.(a.dataset.case));

  // --- a step that opens slides its text in ---
  for (const d of document.querySelectorAll("details.step")) d.addEventListener("toggle", () => { if (d.open) spring(d.lastElementChild, { opacity: [0, 1], y: [-8, 0] }); });
}
