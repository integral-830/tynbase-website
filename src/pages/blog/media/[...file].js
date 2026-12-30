// The pictures and videos of the posts.
import { readFileSync } from "node:fs";
import { articles } from "../../../sections/journal.mjs";
export const getStaticPaths = () => articles(!!process.env.TYN_DRAFTS).flatMap((a) => [...a.assets].map(([to, from]) => ({ params: { file: to.replace("blog/media/", "") }, props: { from } })));
export const GET = ({ props }) => new Response(readFileSync(props.from));
