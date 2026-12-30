// What the search box knows. It is fetched when the box is first opened.
import { index } from "../search.mjs";
export const GET = () => new Response(JSON.stringify(index(!!process.env.TYN_DRAFTS)));
