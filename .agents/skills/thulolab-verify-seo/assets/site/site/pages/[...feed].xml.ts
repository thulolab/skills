import { atom, rss } from "../lib/pages.ts";

const FEEDS: Record<string, string> = { rss: rss("en"), atom: atom("en"), "es/rss": rss("es"), "es/atom": atom("es") };
export const getStaticPaths = () => Object.entries(FEEDS).map(([feed, text]) => ({ params: { feed }, props: { text } }));
export const GET = ({ props }: { props: { text: string } }) => new Response(props.text);
