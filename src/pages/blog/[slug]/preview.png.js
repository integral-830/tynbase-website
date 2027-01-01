import sharp from "sharp";
import { posts } from "../../../content.mjs";
import { esc } from "../../../site.mjs";

export const getStaticPaths = () => posts(false).map(p => ({ params: { slug: p.slug }, props: p }));
export async function GET({ props: p }) {
  const lines = [""];
  for (const word of p.title.split(" ")) {
    if (lines.at(-1).length + word.length > 28) lines.push("");
    lines[lines.length-1] += word+" ";
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#090f1c"/>
  <path fill="#7abdfc" d="M70 65h58v20H90v38H70zM98 93h30v30H98z"/>
  <g font-family="sans-serif" fill="white" font-weight="bold">
  <text x="154" y="110" font-size="40">TynBase</text>
  <text x="70" y="192" font-size="30" fill="#7abdfc">${esc(p.category)}</text>
  ${lines.map((line,i)=>`<text x="70" y="${285+76*i}" font-size="64">${esc(line)}</text>`).join("")}
  <text x="70" y="575" font-size="30" fill="#ff8e7a">${esc(p.author || "TynBase")} · ${p.date}</text></g></svg>`;
  return new Response(await sharp(Buffer.from(svg)).png().toBuffer());
}
