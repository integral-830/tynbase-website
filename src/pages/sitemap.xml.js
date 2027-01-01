import { profile } from "../publication.mjs";
import { posts } from "../content.mjs";
import { ADDRESS } from "../../address.mjs";
export const GET = () => {
  const pages = ["", "guide/", "features/", "architecture/", "research/", "blog/", "funding/", profile, ...posts(false).map((p) => `blog/${p.slug}/`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${new URL(p, ADDRESS)}</loc></url>`).join("")}</urlset>\n`);
};
