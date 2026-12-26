import { listArticles, today } from "../site/lib/release.ts";

const held = listArticles(process.cwd()).filter((a) => a.meta.draft !== "yes" && a.reviewed && a.published > today());
console.log(held.length ? held.map((a) => a.published).sort().at(-1)! : today());
