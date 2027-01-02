// Markdown for journal posts: CommonMark and GitHub's additions, plus footnotes, alerts, math, diagrams,
// highlighted code, tabs, columns, steps, definition lists and more.
// Everything is rendered while the site is built. Only diagrams are drawn in the browser.
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, relative } from "node:path";
import { Marked } from "marked";
import { bundledLanguages, bundledLanguagesAlias, createCssVariablesTheme, createHighlighter } from "shiki";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import katex from "katex";
import { get as emoji } from "node-emoji";
import { imageSize } from "image-size";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (h) => h.replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/<[^>]+>/g, "").replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" })[entity]).trim();
const slug = (s) => plain(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "section";
const VIDEO = /\.(mp4|webm|mov|m4v)(#.*)?$/i, AUDIO = /\.(mp3|ogg|wav|m4a|flac)$/i;
const ALERTS = { note: "Note", tip: "Tip", important: "Important", warning: "Warning", caution: "Caution" };
const LIKE = { info: "note", hint: "tip", success: "tip", danger: "caution", error: "caution" };

// --- code: coloured while building, so a reader loads no highlighter ---
const theme = createCssVariablesTheme({ name: "tyn", variablePrefix: "--s-", fontStyle: true });
const shiki = await createHighlighter({ themes: [theme], langs: [], engine: createJavaScriptRegexEngine({ forgiving: true }) });
// Load the languages that a set of texts uses. Call it before render.
export const prepare = async (texts) => {
  const want = new Set(); for (const t of texts) for (const [, l] of t.matchAll(/^[ \t>]*(?:`{3,}|~{3,})[ \t]*([\w+#.-]+)/gm)) want.add(l.toLowerCase());
  for (const l of want) if (l in bundledLanguages || l in bundledLanguagesAlias) await shiki.loadLanguage(l);
};
const info = (s = "") => {
  const m = s.match(/^\s*([\w+#.-]*)\s*([\s\S]*)$/), rest = m[2], lines = new Set();
  for (const p of (rest.match(/\{([\d,\s-]+)\}/)?.[1] || "").split(",").filter(Boolean)) { const [a, b = a] = p.trim().split("-").map(Number); for (let i = a; i <= b; i++) lines.add(i); }
  return { lang: m[1].toLowerCase(), lines, title: rest.match(/(?:title|file|filename)=(?:"([^"]*)"|'([^']*)'|(\S+))/)?.slice(1).find(Boolean) || "", numbers: /\b(showLineNumbers|numbers|line-numbers)\b/i.test(rest), wrap: /\bwrap\b/.test(rest) };
};
const code = (text, meta) => {
  const o = info(meta), known = o.lang && shiki.getLoadedLanguages().includes(o.lang), src = text.replace(/\n$/, "");
  const rows = known ? shiki.codeToTokensBase(src, { lang: o.lang, theme: "tyn" }) : src.split("\n").map((l) => [{ content: l }]);
  const clean = [];
  const out = rows.map((row, i) => {
    let cls = o.lines.has(i + 1) ? " hl" : "", raw = row.map((t) => t.content).join("");
    // A closing comment such as "// [!code ++]" marks the line and is then taken out.
    const mark = raw.match(/\s*(?:\/\/|#|--|;|%|\/\*|<!--)\s*\[!code (\+\+|--|hl|highlight|focus|warning|error)\]\s*(?:\*\/|-->)?\s*$/);
    let keep = raw.length; if (mark) { keep = mark.index; cls += { "++": " add", "--": " del", hl: " hl", highlight: " hl", focus: " focus", warning: " warn", error: " bad" }[mark[1]]; }
    if (o.lang === "diff") cls += /^\+(?!\+\+)/.test(raw) ? " add" : /^-(?!--)/.test(raw) ? " del" : /^@@/.test(raw) ? " at" : "";
    raw = raw.slice(0, keep); clean.push(raw); let used = 0;
    const body = row.map((t) => { const c = t.content.slice(0, Math.max(0, keep - used)); used += t.content.length; if (!c) return ""; const k = t.color?.match(/--s-token-([\w-]+)/)?.[1]; return k ? `<span class="c-${k}">${esc(c)}</span>` : esc(c); }).join("");
    return `<span class="l${cls}">${body || "\n"}</span>`;
  }).join("\n");
  const name = o.title || (o.lang && !["text", "txt", "plain"].includes(o.lang) ? o.lang : ""), focus = /class="l[^"]* focus/.test(out);
  return `<figure class="code${o.numbers ? " num" : ""}${o.wrap ? " wrap" : ""}${focus ? " dim" : ""}"><figcaption${o.title ? ' class="file"' : ""}><span>${esc(name)}</span><button type="button" data-copy-code hidden>Copy</button></figcaption><pre tabindex="0" role="region" aria-label="${esc(name ? `Code: ${name}` : "Code")}"><code>${out}</code></pre></figure>`;
};
const math = (tex, block, where) => {
  try { return katex.renderToString(tex, { displayMode: block, throwOnError: true, strict: "ignore", output: "htmlAndMathml" }); }
  catch (e) { throw new Error(`${where}: this formula can't be read: ${tex}\n  ${e.message}`); }
};
// The lines of a ":::" box, up to the ":::" that closes it. Boxes can hold boxes, and code keeps its own colons.
const boxed = (src) => {
  const open = src.match(/^ {0,3}(:{3,})[ \t]*([a-z][\w-]*)[ \t]*([^\n]*)(?:\n|$)/i); if (!open) return;
  const lines = src.slice(open[0].length).split("\n"); let depth = 1, fence = "", used = open[0].length; const body = [];
  for (const line of lines) {
    used += line.length + 1; const f = line.match(/^\s*(`{3,}|~{3,})/);
    if (f) fence = fence ? (f[1].startsWith(fence) ? "" : fence) : f[1]; else if (!fence) { if (/^\s*:{3,}[ \t]*[a-z]/i.test(line)) depth++; else if (/^\s*:{3,}\s*$/.test(line) && !--depth) return { raw: src.slice(0, used), name: open[2].toLowerCase(), title: open[3].trim(), text: body.join("\n") }; }
    body.push(line);
  }
};
const parts = (text) => {
  const out = []; let fence = "", depth = 0;
  for (const line of text.split("\n")) {
    const f = line.match(/^\s*(`{3,}|~{3,})/), m = !fence && !depth && line.match(/^@(?:tab|col|item)\b[ \t]*(.*)$/);
    if (f) fence = fence ? (f[1].startsWith(fence) ? "" : fence) : f[1]; else if (!fence) { if (/^\s*:{3,}[ \t]*[a-z]/i.test(line)) depth++; else if (/^\s*:{3,}\s*$/.test(line)) depth--; }
    if (m) out.push({ title: m[1].trim(), text: "" }); else if (out.length) out.at(-1).text += line + "\n";
  }
  return out;
};

// file: the post's own path, for pictures beside it. posts: the names that ".md" links may point to.
export const render = (text, { where = "post", file = "", posts = [], base = 0 } = {}) => {
  const m = new Marked({ gfm: true }), toc = [], used = {}, notes = new Map(), order = [], abbr = new Map(), uses = { math: false, diagram: false }, assets = new Map(), diagrams = []; let tabs = 0, dated = false;
  const id = (t) => { const s = slug(t); used[s] = (used[s] || 0) + 1; return used[s] > 1 ? `${s}-${used[s]}` : s; };
  // Abbreviations are collected first, because a word may be used before it is explained.
  text = text.replace(/\r\n?/g, "\n"); for (const [, a, b] of bare(text).matchAll(/^\*\[([^\]\n]+)\]:[ \t]*(.+)$/gm)) abbr.set(a, b.trim());
  const short = (h) => { if (!abbr.size) return h; const r = new RegExp(`(?<![\\w-])(${[...abbr.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\w-])`, "g"); return h.replace(r, (k) => `<abbr title="${esc(abbr.get(k))}">${k}</abbr>`); };
  const pair = (name, re, hint, tag) => ({ name, level: "inline", start: (s) => { const i = s.indexOf(hint); return i < 0 ? undefined : i; }, tokenizer(s) { const x = s.match(re); if (x) return { type: name, raw: x[0], tokens: this.lexer.inlineTokens(x[1]) }; }, renderer(t) { return `<${tag}>${this.parser.parseInline(t.tokens)}</${tag}>`; } });
  const block = (name, re, make, show, start) => ({ name, level: "block", start, tokenizer(s) { const x = typeof re === "function" ? re(s) : s.match(re); if (x) return { type: name, raw: x.raw ?? x[0], ...make.call(this, x) }; }, renderer(t) { return show.call(this, t) + "\n"; } });
  const at = (re) => (s) => { const i = s.search(re); return i < 0 ? undefined : i; };
  const alert = function (kind, title, inner, fold) { const head = title || ALERTS[kind]; return fold ? `<details class="alert ${kind}"${fold === "+" ? " open" : ""}><summary>${head}</summary><div>${inner}</div></details>` : `<aside class="alert ${kind}" aria-label="${ALERTS[kind]}"><p class="at">${head}</p>${inner}</aside>`; };

  m.use({ extensions: [
    block("box", boxed, function (x) {
      if (x.name === "tabs" || x.name === "columns") return { box: x.name, title: x.title, items: parts(x.text).map((p) => ({ title: p.title, tokens: this.lexer.blockTokens(p.text, []) })) };
      return { box: x.name, title: x.title, tokens: this.lexer.blockTokens(x.text, []) };
    }, function (t) {
      const kind = LIKE[t.box] || t.box, title = t.title && m.parseInline(t.title);
      if (ALERTS[kind]) return alert(kind, title, this.parser.parse(t.tokens));
      if (t.box === "details") return `<details class="fold"><summary>${title || "Details"}</summary><div>${this.parser.parse(t.tokens)}</div></details>`;
      if (t.box === "steps") return `<div class="psteps">${this.parser.parse(t.tokens)}</div>`;
      if (t.box === "columns") return `<div class="pcols" style="--n:${t.items.length}">${t.items.map((i) => `<div>${i.title ? `<p class="ct">${m.parseInline(i.title)}</p>` : ""}${this.parser.parse(i.tokens)}</div>`).join("")}</div>`;
      if (t.box === "tabs" || t.box === "code-group") {
        const items = t.items ? t.items.map((i) => [i.title, this.parser.parse(i.tokens)]) : t.tokens.filter((k) => k.type === "code").map((k) => [info(k.lang).title || info(k.lang).lang || "Code", code(k.text, k.lang)]), n = ++tabs;
        if (!items.length) throw new Error(`${where}: ":::${t.box}" is empty. Start each part with "@tab Name"`);
        return `<div class="ptabs" data-tabs>${items.map(([name, h], i) => `<section id="tab-${n}-${i + 1}"><p class="tn">${m.parseInline(name || `Part ${i + 1}`)}</p>${h}</section>`).join("")}</div>`;
      }
      throw new Error(`${where}: ":::${t.box}" isn't a box this site knows. Use note, tip, important, warning, caution, details, tabs, code-group, columns or steps`);
    }, at(/^ {0,3}:{3,}[ \t]*[a-z]/im)),
    block("alert", /^ {0,3}>[ \t]*\[!(\w+)\]([+-]?)[ \t]*([^\n]*)(?:\n {0,3}>[^\n]*)*(?:\n|$)/, function (x) {
      const kind = LIKE[x[1].toLowerCase()] || x[1].toLowerCase(); return { kind: ALERTS[kind] ? kind : "note", fold: x[2], title: x[3] || (ALERTS[kind] ? "" : x[1]), tokens: this.lexer.blockTokens(x[0].split("\n").slice(1).map((l) => l.replace(/^ {0,3}> ?/, "")).join("\n"), []) };
    }, function (t) { return alert(t.kind, t.title && m.parseInline(t.title), this.parser.parse(t.tokens), t.fold); }, at(/^ {0,3}>[ \t]*\[!\w+\]/m)),
    block("mathblock", /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/, (x) => ({ tex: x[1].trim() }), (t) => { uses.math = true; return `<div class="math" tabindex="0" role="group" aria-label="Formula">${math(t.tex, true, where)}</div>`; }, at(/^ {0,3}\$\$/m)),
    block("footdef", /^\[\^([^\]\s]+)\]:[ \t]*([^\n]*(?:\n(?:[ \t]*\n)*(?: {2,}|\t)[^\n]+)*)(?:\n|$)/, function (x) { notes.set(x[1], this.lexer.blockTokens(x[2].replace(/\n(?: {2,4}|\t)/g, "\n"), [])); return {}; }, () => "", at(/^\[\^[^\]\s]+\]:/m)),
    block("deflist", /^(?:(?![ \t]|[-*+>#|:]|\d+[.)]|`{3}|~{3})[^\n]+\n(?:\n?:[ \t]+[^\n]+(?:\n(?: {2,}|\t)[^\n]+)*(?:\n|$))+\n*)+/, function (x) {
      const items = []; for (const l of x[0].split("\n")) if (/^:[ \t]/.test(l)) items.at(-1).dd.push(l.replace(/^:[ \t]+/, "")); else if (/^(?: {2,}|\t)\S/.test(l) && items.at(-1)?.dd.length) items.at(-1).dd[items.at(-1).dd.length - 1] += "\n" + l.trim(); else if (l.trim()) items.push({ dt: l, dd: [] });
      return { items: items.map((i) => ({ dt: this.lexer.inlineTokens(i.dt), dd: i.dd.map((d) => this.lexer.inlineTokens(d)) })) };
    }, function (t) { return `<dl class="defs">${t.items.map((i) => `<dt>${this.parser.parseInline(i.dt)}</dt>${i.dd.map((d) => `<dd>${this.parser.parseInline(d)}</dd>`).join("")}`).join("")}</dl>`; }),
    block("abbrdef", /^(?:\*\[[^\]\n]+\]:[^\n]*(?:\n|$))+/, () => ({}), () => "", at(/^\*\[[^\]\n]+\]:/m)),
    block("toc", /^\[(?:toc|TOC|\[toc\])\][ \t]*(?:\n|$)/, () => ({}), () => "\u0000toc\u0000", at(/^\[(?:toc|TOC)\]/m)),
    block("embed", /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|vimeo\.com\/)([\w-]+)\S*[ \t]*(?:\n|$)/, (x) => ({ url: x[0].trim(), vid: x[1] }), (t) => { const v = t.url.includes("vimeo"); return `<figure class="embed"><a href="${esc(t.url)}" data-embed="${v ? `https://player.vimeo.com/video/${t.vid}?dnt=1` : `https://www.youtube-nocookie.com/embed/${t.vid}`}"><i aria-hidden="true"></i><span><b>Play the video</b>It loads from ${v ? "Vimeo" : "YouTube"} when you press play</span></a></figure>`; }, at(/^https:\/\/(?:www\.)?(?:youtu|vimeo)/m)),
    // Open notes, as in [[say why]]. A post with one can't be published.
    { name: "todo", level: "inline", start: (s) => { const i = s.indexOf("[["); return i < 0 ? undefined : i; }, tokenizer(s) { const x = s.match(/^\[\[([\s\S]+?)\]\]/); if (x) return { type: "todo", raw: x[0], text: x[1] }; }, renderer: (t) => `<span class="todo">To write: ${esc(t.text)}</span>` },
    { name: "math", level: "inline", start: (s) => { const i = s.indexOf("$"); return i < 0 ? undefined : i; }, tokenizer(s) { const x = s.match(/^\$\$([^\n]+?)\$\$/) || s.match(/^\$(?![\s\d.,]*\$)((?:\\.|[^\\\n$`])*?[^\s\\$`])\$(?!\d)/); if (x && !/^\s/.test(x[1])) return { type: "math", raw: x[0], tex: x[1] }; }, renderer: (t) => { uses.math = true; return math(t.tex, false, where); } },
    { name: "footref", level: "inline", start: (s) => { const i = s.search(/\[\^|\^\[/); return i < 0 ? undefined : i; }, tokenizer(s) { let x = s.match(/^\[\^([^\]\s]+)\]/); if (x) return { type: "footref", raw: x[0], key: x[1] }; x = s.match(/^\^\[((?:[^[\]]|\[[^\]]*\])+)\]/); if (x) { const key = `inline ${notes.size + 1}`; notes.set(key, [{ type: "paragraph", raw: x[1], text: x[1], tokens: this.lexer.inlineTokens(x[1]) }]); return { type: "footref", raw: x[0], key }; } },
      renderer(t) { let n = order.findIndex((o) => o.key === t.key); if (n < 0) n = order.push({ key: t.key, refs: 0 }) - 1; const k = ++order[n].refs; return `<sup class="fr"><a href="#fn-${n + 1}" id="fnref-${n + 1}${k > 1 ? `-${k}` : ""}" aria-label="Note ${n + 1}">${n + 1}</a></sup>`; } },
    { name: "emoji", level: "inline", start: (s) => { const i = s.search(/:[a-z0-9_+-]+:/i); return i < 0 ? undefined : i; }, tokenizer(s) { const x = s.match(/^:([a-z0-9_+-]+):/i), e = x && emoji(x[1]); if (e) return { type: "emoji", raw: x[0], e, name: x[1].replace(/_/g, " ") }; }, renderer: (t) => `<span role="img" aria-label="${esc(t.name)}">${t.e}</span>` },
    pair("mark", /^==(?=\S)([\s\S]*?\S)==(?!=)/, "==", "mark"), pair("ins", /^\+\+(?=\S)([\s\S]*?\S)\+\+(?!\+)/, "++", "ins"),
    pair("sub", /^~(?![~\s])((?:[^~\\\n])*[^~\s])~(?!~)/, "~", "sub"), pair("sup", /^\^(?![\^\s[])([^^\n]*?[^\s^])\^(?!\^)/, "^", "sup"),
    // ![text](file){width=400 .wide}
    { name: "sized", level: "inline", start: (s) => { const i = s.search(/!\[[^\]]*\]\([^)]*\)\{/); return i < 0 ? undefined : i; }, tokenizer(s) { const x = s.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)\{([^}\n]+)\}/); if (x) return { type: "image", raw: x[0], text: x[1], href: x[2], title: x[3], attrs: x[4] }; } },
  ],
  renderer: {
    code: ({ text: t, lang }) => {
      const o = info(lang);
      if (o.lang === "math" || o.lang === "latex-math") { uses.math = true; return `<div class="math" tabindex="0" role="group" aria-label="Formula">${math(t, true, where)}</div>`; }
      if (o.lang === "mermaid") { uses.diagram = true; diagrams.push(t); return `<figure class="diagram"><div data-diagram role="img" aria-label="${esc(o.title || "Diagram")}"></div>${o.title ? `<figcaption>${esc(o.title)}</figcaption>` : ""}<details><summary>Diagram source</summary><pre tabindex="0"><code>${esc(t)}</code></pre></details></figure>\n`; }
      return code(t, lang) + "\n";
    },
    heading({ tokens, depth }) {
      let h = this.parser.parseInline(tokens); const own = h.match(/\s*\{#([\w-]+)\}\s*$/); if (own) h = h.slice(0, own.index); const d = Math.min(6, Math.max(2, depth + base)), key = own ? own[1] : id(h);
      if (d === 2) dated = key === "log"; if (d < 4 && !(dated && d > 2)) toc.push({ id: key, text: h.replace(/<\/?a\b[^>]*>/g, "").replace(/<sup class="fr">.*?<\/sup>/g, ""), depth: d });
      return `<h${d} id="${key}">${h}<a class="anchor" href="#${key}" aria-label="Link to ${esc(plain(h))}">#</a></h${d}>\n`;
    },
    image({ href, title, text: t, attrs = "" }) {
      if (VIDEO.test(href)) return `<video controls playsinline preload="metadata" src="${esc(href)}" aria-label="${esc(t)}"></video>`; if (AUDIO.test(href)) return `<audio controls preload="metadata" src="${esc(href)}" aria-label="${esc(t)}"></audio>`;
      const w = attrs.match(/width=["']?([\d.]+%?)/)?.[1], h = attrs.match(/height=["']?(\d+)/)?.[1], cls = [...attrs.matchAll(/\.([\w-]+)/g)].filter((c) => !/^\d/.test(c[1])).map((c) => c[1]).join(" ");
      return `<img src="${esc(href)}" alt="${esc(t)}"${title ? ` data-cap="${esc(title)}"` : ""}${w ? ` ${/%$/.test(w) ? `style="width:${w}"` : `data-w="${w}"`}` : ""}${h ? ` data-h="${h}"` : ""}${cls ? ` class="${cls}"` : ""} loading="lazy" decoding="async">`;
    },
    paragraph({ tokens }) {
      const h = this.parser.parseInline(tokens), only = tokens.filter((t) => !(t.type === "text" && !t.text.trim()) && t.type !== "br");
      if (only.length && only.every((t) => t.type === "image" || (t.type === "link" && t.tokens?.length === 1 && t.tokens[0].type === "image"))) { const cap = only.map((t) => t.title || t.tokens?.[0]?.title).filter(Boolean).map((c) => m.parseInline(c)).join(" "); return `<figure class="pic${only.length > 1 ? " many" : ""}${/class="[^"]*wide/.test(h) ? " wide" : ""}">${only.length > 1 ? `<div>${h.replace(/\n/g, "")}</div>` : h}${cap ? `<figcaption>${cap}</figcaption>` : ""}</figure>\n`; }
      return `<p>${h}</p>\n`;
    },
    link({ href, title, tokens }) {
      const t = this.parser.parseInline(tokens), md = href.match(/^(?:\.{0,2}\/)*([\w-]+)(?:\/index)?\.(?:md|markdown)(#.*)?$/i); let u = href;
      if (md) { if (!posts.includes(md[1])) throw new Error(`${where}: the link to ${href} leads to a post that isn't on this site`); u = `{{root}}blog/${md[1]}/${md[2] || ""}`; } else if (/^\/(?!\/)/.test(href)) u = "{{root}}" + href.slice(1);
      return `<a href="${esc(u)}"${title ? ` title="${esc(title)}"` : ""}${/^https?:/.test(href) ? ' rel="noopener"' : ""}>${t}</a>`;
    },
    text(t) { return t.tokens ? this.parser.parseInline(t.tokens) : short(t.escaped ? t.text : esc(t.text).replace(/&amp;(#?\w+;)/g, "&$1")); },
    checkbox: ({ checked }) => `<input type="checkbox" disabled${checked ? " checked" : ""} aria-label="${checked ? "Done" : "Not done"}"> `,
    listitem(t) { const h = this.parser.parse(t.tokens, !!t.loose); return `<li${t.task ? ' class="task"' : ""}>${t.task && !/<input/.test(h) ? this.checkbox({ checked: t.checked }) : ""}${h}</li>\n`; },
  } });
  let h = m.parse(text, { async: false }).replaceAll("%7B%7Broot%7D%7D", "{{root}}");
  for (const o of order) if (!notes.has(o.key)) throw new Error(`${where}: the footnote [^${o.key}] has no text. Add a line that starts with [^${o.key}]:`);
  if (order.length) {
    let list = ""; for (let i = 0; i < order.length; i++) { const o = order[i], body = m.parser(notes.get(o.key)).trim(), back = Array.from({ length: o.refs }, (_, k) => `<a class="fb" href="#fnref-${i + 1}${k ? `-${k + 1}` : ""}" aria-label="Back to the text${o.refs > 1 ? `, place ${k + 1}` : ""}">↩</a>`).join(" "); list += `<li id="fn-${i + 1}">${/<\/p>$/.test(body) ? body.replace(/<\/p>$/, ` ${back}</p>`) : body + back}</li>`; }
    h += `<section class="notes" aria-label="Notes"><h2 class="sr" id="notes-h">Notes</h2><ol>${list}</ol></section>`;
  }
  h = h.replace(/<table>/g, '<div class="scroller" tabindex="0" role="region" aria-label="Table"><table>').replace(/<\/table>/g, "</table></div>")
    .replaceAll("\u0000toc\u0000", () => `<nav class="intoc" aria-label="Contents"><ul>${toc.map((t) => `<li class="d${t.depth}"><a href="#${t.id}">${t.text}</a></li>`).join("")}</ul></nav>`)
    // "## Log" with one "### date" for each entry becomes a timeline.
    .replace(/(<h2 id="log">[\s\S]*?<\/h2>)([\s\S]*?)(?=<h2|<section class="notes"|$)/, (_, head, log) => { const [intro, ...days] = log.split(/(?=<h3)/); return `${head}${intro}<ol class="log">${days.map((d) => `<li>${d.replace(/<a class="anchor"[^>]*>#<\/a>/, "")}</li>`).join("")}</ol>`; });
  // Pictures and other files beside the post travel with it. A missing one stops the build.
  h = h.replace(/(<(?:img|video|audio|source|iframe)\b[^>]*?\s)(src)="([^"]+)"|(<video\b[^>]*?\s)(poster)="([^"]+)"/g, (all, a, s, u, a2, s2, u2) => {
    const url = u || u2, tag = a || a2; if (/^(?:https?:|data:|\/\/|\{\{root)/.test(url) || !file) return all; const [path] = url.split("#"), from = join(dirname(file), decodeURIComponent(path));
    if (!existsSync(from)) throw new Error(`${where}: the file ${url} isn't there. Paths start at ${relative(process.cwd(), dirname(file)) || "."}/`);
    const to = `blog/media/${where}/${basename(from).replace(/[^\w.-]+/g, "-")}`; assets.set(to, from); let size = "";
    if (tag.startsWith("<img") && !/\swidth=/.test(all)) try { const d = imageSize(readFileSync(from)); size = `width="${d.width}" height="${d.height}" `; } catch { /* a picture without a size still shows */ }
    return `${tag}${size}${s || s2}="{{root}}${to}${url.slice(path.length)}"`;
  }).replace(/<img ([^>]*?)data-w="(\d+)"/g, (_, x, w) => `<img ${x}style="max-width:${w / 16}rem"`).replace(/ data-h="\d+"/g, "").replace(/<img ([^>]*?) data-cap="[^"]*"/g, "<img $1");
  return { html: h, toc, uses, assets, diagrams, words: plain(h.replace(/<span class="todo">[\s\S]*?<\/span>|<svg[\s\S]*?<\/svg>|<annotation[\s\S]*?<\/annotation>/g, "").replace(/></g, "> <")).split(/\s+/).length };
};
// The same text without code, for checks that must not trip over an example.
export const bare = (text) => text.replace(/^([ \t>]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[ \t]*$/gm, "").replace(/(`+)(?!`)[^\n]*?[^`]\1(?!`)/g, "");
