// The formula styles, only when a post has a formula. Only that post's readers load them.
import { readFileSync } from "node:fs";
import { articles } from "../../../sections/journal.mjs";
const K = `${process.cwd()}/node_modules/katex/dist/`, css = readFileSync(`${K}katex.min.css`, "utf8").replace(/,url\(fonts\/[\w-]+\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, "");
export const getStaticPaths = () => articles(!!process.env.TYN_DRAFTS).some((a) => a.uses.math) ? ["katex.css", ...new Set([...css.matchAll(/url\((fonts\/[\w-]+\.woff2)\)/g)].map((m) => m[1]))].map((file) => ({ params: { file } })) : [];
export const GET = ({ params }) => new Response(params.file === "katex.css" ? css : readFileSync(K + params.file));
