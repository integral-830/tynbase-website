// The build steps that make the pages light.
// 1. Sizes are written in px and shipped in rem, so the site grows with large screens and with the reader's own font size.
//    Breakpoints stay in px. "PX" marks units inside drawings, which scale with the drawing instead.
// 2. Every page gets only the rules it can use, inside the page itself. So a page needs one request before it can be shown.
import { readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
export const rem = (css) => css.replace(/@(?:media|container|font-face)[^{]*\{|url\([^)]*\)|(\d*\.?\d+)px/g, (m, n) => n === undefined || +n < 4 ? m : +(n / 16).toFixed(4) + "rem");
export const sizes = () => ({ name: "tyn-sizes", enforce: "pre", transform: (code, id) => /\/src\/styles\/[\w-]+\.css$/.test(id.split("?")[0]) ? { code: rem(code), map: null } : undefined });

const split = (sel) => { const out = []; let d = 0, s = ""; for (const c of sel) { if (c === "(" || c === "[") d++; if (c === ")" || c === "]") d--; if (c === "," && !d) { out.push(s); s = ""; } else s += c; } return [...out, s].map((x) => x.trim()); };
// Can this selector match on a page with these class names and ids? What stands in :not() is left out. Of :is(), :where() and :has(), one choice has to fit.
const fits = (sel, names) => {
  let s = sel, was;
  do { was = s; s = s.replace(/:([\w-]+)\(((?:[^()]|\([^()]*\))*)\)/, (m, name, inner) => /^(is|where|has)$/.test(name) && !split(inner).some((x) => fits(x, names)) ? ".\u0000" : ""); } while (s !== was);
  return !s.includes("\u0000") && [...s.replace(/\[[^\]]*\]/g, "").matchAll(/[.#]((?:[\w-]|\\.)+)/g)].every((m) => names.has(m[1].replace(/\\/g, "")));
};
export const trim = (css, names) => {
  const tree = postcss.parse(css);
  tree.walkRules((r) => { if (/keyframes$/.test(r.parent.name || "")) return; const keep = split(r.selector).filter((s) => fits(s, names)); if (keep.length) r.selector = keep.join(","); else r.remove(); });
  const text = tree.toString(), frames = new Set([...text.matchAll(/animation(?:-name)?:([^;}]+)/g)].flatMap((m) => m[1].match(/[\w-]+/g)));
  tree.walkAtRules(/keyframes$/, (k) => { if (!frames.has(k.params)) k.remove(); });
  for (let n = 1; n;) { n = 0; tree.walkAtRules((a) => { if (a.nodes && !a.nodes.length) { a.remove(); n++; } }); }
  return tree.toString();
};
const words = (t) => t.match(/[A-Za-z_][\w-]*/g) || [];
// The class names and ids that the scripts put on a page.
const made = (t) => [/classList\.\w+\(([^)]*)/g, /className\s*=\s*([^;]+)/g, /class=\\?"((?:[^"$]|\$\{[^}]*\})*)/g, /class: ?["`]([^"`]*)/g, /\bid=\\?"([^"]*)/g, /span\("([^"]*)"/g, /\.id = ["`]([^"`]*)/g].flatMap((r) => [...t.matchAll(r)].flatMap((m) => words(m[1])));
export default () => ({
  name: "tyn-inline",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const out = fileURLToPath(dir), files = await readdir(out, { recursive: true }), read = (f) => readFile(out + f, "utf8"), sheets = new Map(), old = new Set();
      // A class that a script adds counts as used.
      const code = new Set((await Promise.all((await readdir("src/client")).filter((f) => f !== "diagrams.js").map((f) => readFile(`src/client/${f}`, "utf8")))).flatMap(made));
      let most = 0;
      for (const f of files.filter((f) => f.endsWith(".html"))) {
        let html = await read(f), css = "";
        for (const [tag, url] of [...html.matchAll(/<link rel="stylesheet" href="([^"]*\/_astro\/[^"]+\.css)"[^>]*>/g)]) { const p = url.slice(url.indexOf("_astro/")); if (!sheets.has(p)) sheets.set(p, await read(p)); css += sheets.get(p); old.add(p); html = html.replace(tag, ""); }
        if (!css) continue;
        const names = new Set(["js", "early", ...code, ...[...html.matchAll(/\s(?:class|id)="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)), ...[...html.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => words(m[1]))]);
        // Files that the page's scripts bring in are asked for at once, not one after another.
        const seen = new Set(), ahead = []; const follow = async (u) => { for (const m of (await read(u.slice(u.indexOf("_astro/")))).matchAll(/(?:from|import)\s*"(\.\/[^"]+)"/g)) { const v = u.replace(/[^/]+$/, "") + m[1].slice(2); if (!seen.has(v)) { seen.add(v); ahead.push(v); await follow(v); } } };
        for (const [, u] of html.matchAll(/<script type="module" src="([^"]*\/_astro\/[^"]+)"/g)) await follow(u);
        css = trim(css, names); most = Math.max(most, css.length); html = html.replace("</title>", () => `</title><style>${css}</style>${ahead.map((u) => `<link rel="modulepreload" href="${u}">`).join("")}`); await writeFile(out + f, html);
      }
      for (const p of old) await unlink(out + p);
      logger.info(`styles are inside the pages, at most ${Math.round(most / 1024)} KB before compression`);
    },
  },
});
