import { byline, profile, metadata } from "../publication.mjs";
import { esc, head, ico, I } from "../site.mjs";
import { GLYPHS } from "./arts.mjs";
import { posts, text, when, CATEGORIES } from "../content.mjs";
const slugged = (c) => c.toLowerCase().replace(/ /g, "-");
const stamp = (p) => p.date ? `<time datetime="${p.date}">${when(p.date)}</time>` : "<span>No date yet</span>";
// A small picture for each entry, made from its name, in the same cells as the rest of the site.
const ORDER = posts(true).map((p) => p.slug);
let made = 0;
const cover = (slug, W = 44, H = 15) => {
  let h = 7; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0; const kind = (ORDER.indexOf(slug) + 2) % 4, seed = h % 7, rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296), P = { a: "", b: "", c: "", d: "", e: "", f: "" };
  const at = (x, y) => kind === 0 ? (y + Math.floor(x / 5)) % 3 === 0 : kind === 1 ? y >= Math.round(H * (0.25 + 0.6 * Math.abs(Math.sin(x * 0.16 + seed)))) : kind === 2 ? x % 7 < 6 && y % 5 < 4 : Math.abs(y - H / 2 - (H * 0.36) * Math.sin(x * 0.19 + 0.4) * (y < H / 2 ? 1 : -1)) < 1.6;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { const r = rnd(), on = at(x, y), own = kind === 2 && x > 6 && r > 0.9; if (on) P[r > 0.988 ? "c" : kind === 2 ? (own ? "adef"[(x * 7 + y * 3) % 4] : "b") : r > 0.6 ? "adef"[(x + y * 5) % 4] : "b"] += `M${x * 10} ${y * 10}h8v8h-8z`; }
  return `<svg class="moves" viewBox="0 0 ${W * 10 - 2} ${H * 10 - 2}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="pt${++made}" width="10" height="10" patternUnits="userSpaceOnUse"><path fill="#293243" d="M0 0h8v8H0z"/></pattern></defs><path fill="url(#pt${made})" d="M0 0h${W * 10}v${H * 10}H0z"/><path fill="#7abdfc" d="${P.a}"/>${["d", "e", "f"].map((q, i) => `<path class="tw" style="--i:${i}" fill="#7abdfc" d="${P[q]}"/>`).join("")}<path fill="#29557c" d="${P.b}"/><path fill="#ff8e7a" d="${P.c}"/></svg>`;
};
// The same name on a card and on the page it opens lets the browser grow one into the other, see src/styles/transitions.css.
const vt = (kind, p) => ` style="view-transition-name:${kind}-${p.slug};view-transition-class:entry ${kind}"`;
const minutes = (t) => Math.max(1, Math.round(t.words / 220));
const SORTS = [["Architecture Decisions", "What was chosen, what it cost and what would change it."], ["Research Notes", "What a source supports, and where it stops."], ["Development Journal", "What was built, and what went wrong on the way."], ["Benchmarks", "How something was measured, with the runs that missed."]];
const tags = (p) => p.tags.length ? `<ul class="ptags" aria-label="Tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
export const latest = () => posts(false)[0];
export const journal = (drafts) => {
  const all = posts(drafts), used = CATEGORIES.filter((c) => all.some((p) => p.category === c));
  return {
    title: "Build Journal | TynBase",
    description: "How TynBase is being built: decisions, research notes, development logs and benchmarks, with the setbacks left in.",
    body: `<section class="hero lite"><canvas data-pixels="log" aria-hidden="true"></canvas><div class="wrap"><div class="say"><p class="tag">Build Journal</p>
    <h1>Building TynBase</h1>
    <p class="lead">How do you check a database change that leaves no trace in the final rows? Follow the work from the first SQL examples to measurements on disposable branches.</p>
    <div class="acts"><a class="btn main" href="#series">Read in order</a><a class="btn" href="{{root}}research/">Experiments</a><a class="btn" href="{{root}}${profile}">Ayush Verma</a><a class="btn" href="{{root}}rss.xml">RSS</a></div></div></div></section>
<section class="sec wrap feedband" aria-labelledby="feed-h"><h2 class="sr" id="feed-h">Entries</h2>
  ${all.length ? `${used.length > 1 ? `<fieldset class="filters" id="feed-filter" hidden><legend class="sr">Filter by category</legend>${["All", ...used].map((c, i) => `<label><input type="radio" name="feed" id="feed-${i}" value="${i ? slugged(c) : ""}"${i ? "" : " checked"}><span>${esc(c)}</span></label>`).join("")}</fieldset>` : ""}
  <ol class="feed" id="feed">${all.map((p, i) => `<li data-cat="${slugged(p.category)}"><div class="cover"${vt("cover", p)}>${cover(p.slug, i ? 30 : 48, i ? 15 : 26)}</div><div class="fbody"><div class="fmeta">${p.status !== "published" ? '<span class="chip draft">Draft</span>' : ""}${stamp(p)}<span class="muted">${esc(p.category)}</span></div>
      <h3${vt("name", p)}><a href="{{root}}blog/${p.slug}/">${esc(p.title)}</a></h3><p>${esc(p.summary)}</p>${tags(p)}</div></li>`).join("\n    ")}</ol>
  <p class="sr" role="status" id="feed-said"></p>`
    : `<div class="empty"><div><h3>The first entries are being written.</h3><p>Until then, the work itself is public.</p></div>
    <ul class="doors"><li><a href="https://github.com/integral-830/tynbase/commits/main/"><h3>Commits</h3><p>Every change to the test data, the cases and the checker.</p></a></li><li><a href="{{root}}#example-report"><h3>Example report</h3><p>Twenty public cases, replayed write by write.</p></a></li></ul></div>`}
</section>
<section class="sec wrap" id="series"><h2>Engineering series</h2>
  <details class="experiment"><summary>Development timeline · December 2026 to January 2027</summary>
    <p>27 December · We began with fixture expectations and an independent PostgreSQL checker.</p>
    <p>28–29 December · We measured preparation and startup, then rejected a tuning change when its mean latency deteriorated.</p>
    <p>30 December · We corrected the trigger inventory and repeated the ZFS checks.</p>
    <p>31 December · A schedule expanded unexpectedly. A second rehearsal exposed explicit reader limits.</p>
    <p>1 January · We accepted scoped results through S005. The injected-delay test missed on its fifth run. <a href="{{root}}research/#measurements">Inspect the measurements</a>.</p>
  </details>
  <ol class="archive">${[...all].sort((a,b)=>a.order-b.order).map(p=>`<li><time>${p.date ? when(p.date) : "Preview"}</time><a href="{{root}}blog/${p.slug}/">${esc(p.title)}</a></li>`).join("")}</ol></section>
<section class="sec wrap" aria-labelledby="sorts-h">${head("What goes in", "sorts-h", "Four kinds of entry.", "Publication dates are shown on each article. Experiment dates appear in the reports.")}
  <dl class="facts3 four moves">${SORTS.map(([t, d], i) => `<div><dt>${GLYPHS[["fork", "note", "days", "bars"][i]]}${t}</dt><dd>${d}</dd></div>`).join("")}</dl>
</section>`,
  };
};
export const articles = (drafts) => posts(drafts).map((p, _, all) => {
  const t = text(p, all), parts = p.toc === false ? [] : t.toc;
  const series = [...all].sort((a,b)=>a.order-b.order), index = series.indexOf(p);
  const near = [series[index-1],series[index+1]].filter(Boolean);
  const related = all.find(q => q !== p && !near.includes(q) && q.category === p.category);
  return {
    schema: metadata(p), slug: p.slug, assets: t.assets, uses: t.uses, title: `${p.title} | Build Journal`, description: p.summary, preview: p.status !== "published",
    body: `<article class="wrap post">
    <header class="post-title">
      <p class="crumbs"><a href="{{root}}blog/">${ico("M17 10H3m6-6-6 6 6 6")}Build Journal</a><span aria-hidden="true">/</span>${esc(p.category)}</p>
      <h1${vt("name", p)}>${esc(p.title)}</h1>
      <p class="lead">${esc(p.summary)}</p>
      <div class="fmeta">
        ${p.status !== "published" ? '<span class="chip draft">Draft</span>' : ""}
        ${byline(p.author)}
        ${stamp(p)}
        ${p.updated ? `<span>Updated ${when(p.updated)}</span>` : ""}
        <span class="read-time">${ico("M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 5v5l3 2")}${minutes(t)} min read</span>
        ${tags(p)}
      </div>
      <div class="banner"${vt("cover", p)}>${cover(p.slug, 52, 26)}</div>
    </header>
    ${parts.length > 1 ? `<nav class="ptoc" aria-label="On this page">
      <details>
        <summary>${ico(I.list)}On this page</summary>
        ${parts.map((x) => `<a class="d${x.depth}" href="#${x.id}">${x.text}</a>`).join("")}
      </details>
    </nav>` : ""}
    <div class="prose">${t.html}
    <p class="series-links"><a href="{{root}}blog/#series">All articles</a>${related ? ` · Also in ${esc(p.category)} · <a href="{{root}}blog/${related.slug}/">${esc(related.title)}</a>` : ""}</p></div>
  </article>
  ${near.length ? `<section class="wrap others" aria-label="More entries"><h2>In this series</h2><ol class="feed two">${near.map((q) => `<li><div class="cover"${vt("cover", q)}>${cover(q.slug, 48, 12)}</div><div class="fbody"><div class="fmeta">${q === series[index-1] ? "Previous" : "Next"} · ${stamp(q)}<span class="muted">${esc(q.category)}</span></div><h3${vt("name", q)}><a href="{{root}}blog/${q.slug}/">${esc(q.title)}</a></h3></div></li>`).join("")}</ol></section>` : ""}`,
  };
});
