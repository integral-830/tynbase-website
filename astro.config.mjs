import { defineConfig } from "astro/config";
import inline, { sizes } from "./tyn/inline.mjs";
import { ADDRESS } from "./address.mjs";
// A post is read from disk by src/content.mjs, so the writing server has to be told when one changes.
const live = () => ({ name: "tyn-live", apply: "serve", configureServer(s) { s.watcher.add(`${process.cwd()}/content`); s.watcher.on("all", (e, f) => { if (f.includes("/content/")) s.restart().then(() => s.ws.send({ type: "full-reload" })); }); } });
export default defineConfig({
  site: ADDRESS.origin,
  base: ADDRESS.pathname,
  trailingSlash: "ignore",
  // The words and drawings are finished HTML already. Nothing in them is squeezed.
  compressHTML: false,
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "never" },
  integrations: [inline()],
  vite: { plugins: [sizes(), live()], build: { target: "es2022", cssTarget: "chrome111", modulePreload: { polyfill: false }, assetsInlineLimit: 0 } },
});
