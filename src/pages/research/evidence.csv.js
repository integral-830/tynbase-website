import { csv } from "../../sections/research.mjs";
export const GET = () => new Response(csv());
