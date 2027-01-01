import { posts } from "../content.mjs";
import { esc } from "../site.mjs";
import { absolute } from "../publication.mjs";

export function GET() {
  const items = posts(false).map(p => {
    const url = absolute("blog/"+p.slug+"/");
    return `<item><title>${esc(p.title)}</title><link>${url}</link><guid>${url}</guid>
      <pubDate>${new Date(p.date+"T00:00:00Z").toUTCString()}</pubDate><description>${esc(p.summary)}</description>
      <category>${esc(p.category)}</category>${p.author ? `<dc:creator>${esc(p.author)}</dc:creator>` : ""}</item>`;
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<title>TynBase Build Journal</title><link>${absolute("blog/")}</link>
<description>Engineering decisions and database experiments at TynBase.</description>${items.join("\n")}</channel></rss>`);
}
