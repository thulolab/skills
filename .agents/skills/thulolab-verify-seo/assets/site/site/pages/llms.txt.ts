import { llms } from "../lib/pages.ts";

export const GET = () => new Response(llms());
