import { ADDRESS } from "../address.mjs";
import { esc } from "./site.mjs";

export const name = "Ayush Verma";
export const role = "Founder & Lead Engineer, TynBase";
export const profile = "author/ayush-verma/";
export const github = "https://github.com/integral-830";
export const absolute = path => new URL(path, ADDRESS).href;
export const byline = author => author === name
  ? `<a class="byline" href="{{root}}${profile}"><b>${name}</b> · ${esc(role)}</a>`
  : esc(author || "");
export const organization = { "@type": "Organization", "@id": absolute("#project"), name: "TynBase", url: ADDRESS.href };
export const person = { "@type": "Person", "@id": absolute(profile+"#author"), name, url: absolute(profile), jobTitle: "Founder & Lead Engineer", worksFor: organization, sameAs: [github] };
export function metadata(p) {
  const url = absolute("blog/"+p.slug+"/");
  return { "@type": "BlogPosting", url, mainEntityOfPage: url, headline: p.title, description: p.summary,
    image: absolute("blog/"+p.slug+"/preview.png"), datePublished: p.date, dateModified: p.updated || p.date,
    author: p.author === name ? person : p.author ? { "@type": "Person", name: p.author } : organization,
    publisher: organization, articleSection: p.category };
}
